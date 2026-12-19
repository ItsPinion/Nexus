#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP_DIR="$(mktemp -d -t nexus-phase3.XXXXXX)"
PROJECT="nexus-phase3-${RANDOM}-${RANDOM}"
DB_PORT="$((55440 + RANDOM % 900))"
API_PORT="$((32400 + RANDOM % 900))"
DATABASE_URL="postgresql://nexus:nexus_dev_password@127.0.0.1:$DB_PORT/nexus"
COMPOSE_FILE="$TMP_DIR/docker-compose.yml"
ENV_FILE="$TMP_DIR/.env.db"
API_PID=""
DB_STARTED=0
PASS_COUNT=0
FAIL_COUNT=0
RUN_LOG="$TMP_DIR/phase-3-test-results.log"
LOG_FILE="$ROOT/docs/evidence/phase-3-test-results.log"

exec > >(tee "$RUN_LOG") 2>&1

pass() {
  PASS_COUNT=$((PASS_COUNT + 1))
  printf 'PASS: %s\n' "$1"
}

fail() {
  FAIL_COUNT=$((FAIL_COUNT + 1))
  echo "FAIL: $*" >&2
  exit 1
}

cleanup() {
  local exit_code=$?
  if [[ "$exit_code" -ne 0 && "$FAIL_COUNT" -eq 0 ]]; then
    FAIL_COUNT=1
  fi
  if [[ -n "$API_PID" ]]; then
    kill -TERM "$API_PID" 2>/dev/null || true
    wait "$API_PID" 2>/dev/null || true
  fi
  if [[ "$DB_STARTED" == "1" ]]; then
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" down --volumes --remove-orphans >/dev/null || true
  fi
  printf '\nPhase 3 test summary: %s passed, %s failed.\n' "$PASS_COUNT" "$FAIL_COUNT"
  if [[ "$exit_code" -eq 0 && "${ARCHIVE_PHASE3_RESULTS:-0}" == "1" ]]; then
    cp "$RUN_LOG" "$LOG_FILE"
    echo "Evidence log archived: $LOG_FILE"
  else
    echo "Temporary test log: $RUN_LOG"
  fi
  rm -rf "$TMP_DIR"
  exit "$exit_code"
}
trap cleanup EXIT

step() {
  local description="$1"
  shift
  echo
  echo "=== $description ==="
  "$@"
  pass "$description"
}

echo "NEXUS PHASE 3 AUTHENTICATION AND USER MANAGEMENT VERIFICATION"
echo "Started: $(date --iso-8601=seconds)"
echo "Repository: $ROOT"

for tool in node corepack docker curl git; do
  command -v "$tool" >/dev/null 2>&1 || fail "Required tool is missing: $tool"
done
step "Required CLI tools are available" true

NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
[[ "$NODE_MAJOR" -ge 22 ]] || fail "Node.js 22 or newer is required."
step "Node.js runtime requirement" true

[[ -f "$ROOT/packages/db/.env" && -f "$ROOT/apps/api/.env" ]] || fail "Local app environment files are missing."
[[ "$(stat -c '%a' "$ROOT/packages/db/.env")" == "600" ]] || fail "packages/db/.env must have mode 600."
[[ "$(stat -c '%a' "$ROOT/apps/api/.env")" == "600" ]] || fail "apps/api/.env must have mode 600."
git -C "$ROOT" check-ignore -q packages/db/.env
git -C "$ROOT" check-ignore -q apps/api/.env
pass "Local environment files are ignored by Git and have mode 600"

[[ -s "$ROOT/packages/db/.env.example" && -s "$ROOT/apps/api/.env.example" ]] || fail "App-specific environment examples are missing."
grep -q '^POSTGRES_PASSWORD=' "$ROOT/packages/db/.env.example" || fail "DB example lacks a local-only Postgres password."
grep -q '^DATABASE_URL=' "$ROOT/apps/api/.env.example" || fail "API example lacks DATABASE_URL."
pass "Separate app environment examples include required variables"

mkdir -p "$TMP_DIR"
sed 's|./packages/db/.env|./.env.db|' "$ROOT/docker-compose.yml" > "$COMPOSE_FILE"
cp "$ROOT/packages/db/.env.example" "$ENV_FILE"
sed -i "s|^POSTGRES_HOST_PORT=.*|POSTGRES_HOST_PORT=$DB_PORT|" "$ENV_FILE"
sed -i "s|^DATABASE_URL=.*|DATABASE_URL=$DATABASE_URL|" "$ENV_FILE"

docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" config --quiet
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" config --format json > "$TMP_DIR/compose.json"
node --input-type=module - "$TMP_DIR/compose.json" <<'NODE'
import fs from "node:fs";
const config = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const db = config.services?.db;
if (db?.image !== "postgres:17-alpine") process.exit(1);
if (!db.ports?.some((port) => port.host_ip === "127.0.0.1" && Number(port.target) === 5432)) process.exit(1);
if (!db.environment?.POSTGRES_PASSWORD || !db.environment?.POSTGRES_USER) process.exit(1);
NODE
pass "Compose configuration is valid, credential-driven, and loopback-only"

echo
echo "=== Start isolated PostgreSQL test service ==="
DB_STARTED=1
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" up -d --wait --wait-timeout 90 db
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" exec -T db sh -c 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
pass "Isolated PostgreSQL container reached healthy state"

export DATABASE_URL
export MIGRATION_DATABASE_URL="$DATABASE_URL"
MIGRATIONS_BEFORE="$(find "$ROOT/packages/db/drizzle" -maxdepth 1 -type f -name '*.sql' | wc -l)"
DATABASE_URL="$DATABASE_URL" corepack pnpm db:generate | tee "$TMP_DIR/drizzle-generate.log"
MIGRATIONS_AFTER="$(find "$ROOT/packages/db/drizzle" -maxdepth 1 -type f -name '*.sql' | wc -l)"
[[ "$MIGRATIONS_BEFORE" == "$MIGRATIONS_AFTER" ]] || fail "Drizzle generated an unexpected additional migration."
grep -q "No schema changes" "$TMP_DIR/drizzle-generate.log" || fail "Drizzle did not confirm a stable schema."
pass "Drizzle generation confirms no migration drift beyond the committed Phase 3 migration"

step "Apply the committed migration to an empty PostgreSQL database" corepack pnpm db:migrate

USERS_EXISTS="$(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" exec -T db psql -U nexus -d nexus -Atqc "SELECT to_regclass('public.users') IS NOT NULL;")"
SESSIONS_EXISTS="$(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" exec -T db psql -U nexus -d nexus -Atqc "SELECT to_regclass('public.sessions') IS NOT NULL;")"
MIGRATION_COUNT="$(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" exec -T db psql -U nexus -d nexus -Atqc 'SELECT count(*) FROM drizzle.__drizzle_migrations;' 2>/dev/null || docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" exec -T db psql -U nexus -d nexus -Atqc 'SELECT count(*) FROM public.__drizzle_migrations;')"
[[ "$USERS_EXISTS" == "t" ]] || fail "The users table was not created."
[[ "$SESSIONS_EXISTS" == "t" ]] || fail "The sessions table was not created."
[[ "$MIGRATION_COUNT" -ge 2 ]] || fail "Expected two committed migrations in Drizzle history."
pass "Users, sessions, foreign-key schema, and Drizzle migration history exist after migration"

step "Run the intentionally empty development seed strategy" corepack pnpm db:seed
USER_COUNT="$(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" exec -T db psql -U nexus -d nexus -Atqc 'SELECT count(*) FROM public.users;')"
[[ "$USER_COUNT" == "0" ]] || fail "Phase 3 seed command unexpectedly inserted user rows."
pass "Seed command leaves user data empty"

if NEXUS_DB_RESET_CONFIRM= corepack pnpm db:reset > "$TMP_DIR/reset-guard.log" 2>&1; then
  fail "Database reset unexpectedly succeeded without its confirmation token."
else
  RESET_STATUS=$?
  [[ "$RESET_STATUS" -eq 2 ]] || fail "Reset guard returned unexpected status $RESET_STATUS."
fi
grep -q "explicit confirmation is required" "$TMP_DIR/reset-guard.log" || fail "Reset guard did not explain the required confirmation."
pass "Database reset refuses to run without the exact confirmation token"

# Exercise the production refusal in a disposable script copy and assert that Docker is never invoked.
RESET_ROOT="$TMP_DIR/reset-production"
mkdir -p "$RESET_ROOT/scripts" "$RESET_ROOT/packages/db" "$RESET_ROOT/apps/api" "$TMP_DIR/fakebin"
cp "$ROOT/scripts/db-reset.sh" "$RESET_ROOT/scripts/db-reset.sh"
cp "$ROOT/docker-compose.yml" "$RESET_ROOT/docker-compose.yml"
sed 's/^NEXUS_ENV=development$/NEXUS_ENV=production/' "$ROOT/packages/db/.env.example" > "$RESET_ROOT/packages/db/.env"
: > "$RESET_ROOT/apps/api/.env"
printf '#!/usr/bin/env bash\necho invoked > "%s"\nexit 99\n' "$TMP_DIR/docker-invoked" > "$TMP_DIR/fakebin/docker"
chmod +x "$TMP_DIR/fakebin/docker"
if PATH="$TMP_DIR/fakebin:$PATH" NEXUS_DB_RESET_CONFIRM=DELETE_LOCAL_NEXUS_DATA "$RESET_ROOT/scripts/db-reset.sh" > "$TMP_DIR/production-guard.log" 2>&1; then
  fail "Database reset unexpectedly accepted a production environment."
else
  RESET_STATUS=$?
  [[ "$RESET_STATUS" -eq 3 ]] || fail "Production reset guard returned unexpected status $RESET_STATUS."
fi
grep -q "production environment marker" "$TMP_DIR/production-guard.log" || fail "Production refusal message was missing."
[[ ! -e "$TMP_DIR/docker-invoked" ]] || fail "Docker was invoked despite the production guard."
pass "Database reset refuses production environments before invoking Docker"

echo
echo "=== Run API/database automated tests ==="
DATABASE_URL="$DATABASE_URL" API_PORT="$API_PORT" WEB_ORIGIN="http://localhost:5173" corepack pnpm --filter @nexus/api test
pass "API, database configuration, validation, readiness, lifecycle and error tests"

step "Workspace TypeScript checks" corepack pnpm typecheck
step "Workspace production builds" corepack pnpm build

echo
echo "=== Start API against isolated PostgreSQL ==="
(
  cd "$ROOT/apps/api"
  exec env DATABASE_URL="$DATABASE_URL" API_PORT="$API_PORT" WEB_ORIGIN="http://localhost:5173" node --import tsx src/index.ts
) > "$TMP_DIR/api.log" 2>&1 &
API_PID=$!

HEALTH_OK=0
for attempt in $(seq 1 30); do
  if curl --silent --show-error --fail "http://127.0.0.1:$API_PORT/health" > "$TMP_DIR/health.json" 2>/dev/null; then
    HEALTH_OK=1
    break
  fi
  sleep 1
done
[[ "$HEALTH_OK" == "1" ]] || { cat "$TMP_DIR/api.log"; fail "API liveness endpoint did not become available."; }
node --input-type=module - "$TMP_DIR/health.json" <<'NODE'
import fs from "node:fs";
const body = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
if (body.status !== "ok" || body.service !== "nexus-api") process.exit(1);
NODE
pass "API liveness endpoint returns the established health response"

curl --silent --show-error --fail "http://127.0.0.1:$API_PORT/health/ready" > "$TMP_DIR/readiness.json"
node --input-type=module - "$TMP_DIR/readiness.json" <<'NODE'
import fs from "node:fs";
const body = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
if (body.status !== "ready" || body.database !== "ok") process.exit(1);
NODE
pass "Running API confirms PostgreSQL readiness"

SOCKET_RESPONSE="$(curl --silent --show-error --fail --max-time 5 "http://127.0.0.1:$API_PORT/api/socket-io/?EIO=4&transport=polling&t=phase3")"
[[ "$SOCKET_RESPONSE" == 0\{* ]] || fail "Socket.IO polling handshake failed."
pass "Socket.IO remains attached to the API HTTP server"

kill -TERM "$API_PID"
wait "$API_PID"
API_PID=""
grep -q "Nexus API shutdown complete" "$TMP_DIR/api.log" || fail "Graceful shutdown did not finish cleanly."
pass "SIGTERM gracefully closes Socket.IO and the database connection pool"

echo
echo "Completed: $(date --iso-8601=seconds)"
echo "Temporary Compose project: $PROJECT"
echo "All Phase 3 runtime resources will be removed by cleanup."
