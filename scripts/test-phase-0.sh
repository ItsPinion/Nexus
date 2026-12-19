#!/usr/bin/env bash
set -Eeuo pipefail

SOURCE_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
EVIDENCE_DIR="$SOURCE_ROOT/docs/evidence"
mkdir -p "$EVIDENCE_DIR"
LOG_FILE="$EVIDENCE_DIR/phase-0-test-results.log"
TMP_DIR="$(mktemp -d -t nexus-phase0.XXXXXX)"
RUN_LOG="$TMP_DIR/phase-0-test-results.log"
CLEAN_DIR="$TMP_DIR/checkout"
COMPOSE_PROJECT="nexus-phase0-$RANDOM-$RANDOM"
POSTGRES_HOST_PORT=55432
DATABASE_URL="postgresql://nexus:nexus_dev_password@127.0.0.1:$POSTGRES_HOST_PORT/nexus"
API_PORT=3107
API_PID=""
DB_STARTED=0
PASS_COUNT=0
FAIL_COUNT=0

exec > >(tee "$RUN_LOG") 2>&1

cleanup() {
  local exit_code=$?
  if [[ "$exit_code" -ne 0 && "$FAIL_COUNT" -eq 0 ]]; then
    FAIL_COUNT=1
  fi
  if [[ -n "$API_PID" ]]; then
    kill "$API_PID" 2>/dev/null || true
    wait "$API_PID" 2>/dev/null || true
  fi
  if [[ "$DB_STARTED" == "1" ]]; then
    (cd "$CLEAN_DIR" && POSTGRES_HOST_PORT="$POSTGRES_HOST_PORT" docker compose -p "$COMPOSE_PROJECT" down -v --remove-orphans) || true
  fi
  echo
  echo "Phase 0 test summary: $PASS_COUNT passed, $FAIL_COUNT failed."
  if [[ "${ARCHIVE_PHASE0_RESULTS:-0}" == "1" ]]; then
    echo "Evidence log archived: $LOG_FILE"
    cp "$RUN_LOG" "$LOG_FILE"
  else
    echo "Temporary run log: $RUN_LOG (set ARCHIVE_PHASE0_RESULTS=1 to archive)"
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
  printf '\n'
  PASS_COUNT=$((PASS_COUNT + 1))
  echo "PASS: $description"
}

fail() {
  FAIL_COUNT=$((FAIL_COUNT + 1))
  echo "FAIL: $*"
  exit 1
}

echo "NEXUS PHASE 0 VERIFICATION"
echo "Started: $(date --iso-8601=seconds)"
echo "Source: $SOURCE_ROOT"

for tool in git node corepack docker curl; do
  command -v "$tool" >/dev/null 2>&1 || fail "Required tool is missing: $tool"
done
step "Required command-line tools are available" true

NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
[[ "$NODE_MAJOR" -ge 22 ]] || fail "Node.js 22 or newer is required; found $(node --version)"
step "Node.js runtime requirement" true

PNPM_VERSION="$(corepack pnpm --version)"
[[ "$PNPM_VERSION" == 10.* ]] || fail "Expected pnpm 10.x from the repository packageManager field; found $PNPM_VERSION"
step "pnpm workspace toolchain" true

if [[ -n "$(git -C "$SOURCE_ROOT" status --porcelain)" ]]; then
  fail "Source working tree must be clean before running the clean-checkout test."
fi
step "Source Git working tree is clean" true

HEAD_SHA="$(git -C "$SOURCE_ROOT" rev-parse HEAD)"
REMOTE_URL="$(git -C "$SOURCE_ROOT" remote get-url origin)"
[[ -n "$REMOTE_URL" ]] || fail "Git origin remote is not configured."
REMOTE_SHA="$(git ls-remote "$REMOTE_URL" refs/heads/main | awk 'NR==1 {print $1}')"
[[ -n "$REMOTE_SHA" ]] || fail "Could not read origin/main from the configured remote."
[[ "$REMOTE_SHA" == "$HEAD_SHA" ]] || fail "origin/main ($REMOTE_SHA) is not synchronized with local HEAD ($HEAD_SHA)."
PASS_COUNT=$((PASS_COUNT + 1))
echo "PASS: GitHub origin/main is synchronized at $HEAD_SHA"

echo
echo "=== Clone a clean checkout from GitHub ==="
git clone --quiet --depth 1 --branch main "$REMOTE_URL" "$CLEAN_DIR"
[[ -z "$(git -C "$CLEAN_DIR" status --porcelain)" ]] || fail "Fresh clone is not clean."
[[ "$(git -C "$CLEAN_DIR" rev-parse HEAD)" == "$HEAD_SHA" ]] || fail "Fresh clone does not match the source commit."
PASS_COUNT=$((PASS_COUNT + 1))
echo "PASS: Clean GitHub checkout at $HEAD_SHA"

cd "$CLEAN_DIR"

cp "$CLEAN_DIR/packages/db/.env.example" "$CLEAN_DIR/packages/db/.env"
cp "$CLEAN_DIR/apps/api/.env.example" "$CLEAN_DIR/apps/api/.env"
chmod 600 "$CLEAN_DIR/packages/db/.env" "$CLEAN_DIR/apps/api/.env"

step "Install dependencies from the frozen lockfile" corepack pnpm install --frozen-lockfile
step "Workspace TypeScript checks" corepack pnpm -r typecheck
step "Frontend production build" corepack pnpm --filter @nexus/web build
step "API production build" corepack pnpm --filter @nexus/api build

for doc in README.md docs/README.md docs/plan.md docs/project-charter.md docs/requirements.md docs/architecture.md docs/decision-log.md docs/development-log.md docs/test-log.md docs/feature-status.md docs/internship-report-preparation.md docs/evidence/README.md; do
  [[ -s "$CLEAN_DIR/$doc" ]] || fail "Required project document is missing or empty: $doc"
done
step "Project documentation baseline exists" true

[[ -s "$CLEAN_DIR/pnpm-lock.yaml" ]] || fail "pnpm lockfile is missing."
[[ -s "$CLEAN_DIR/docker-compose.yml" ]] || fail "Docker Compose definition is missing."
step "Workspace lockfile and Docker Compose definition exist" true

export POSTGRES_HOST_PORT
COMPOSE_SERVICES="$(docker compose -f "$CLEAN_DIR/docker-compose.yml" --env-file "$CLEAN_DIR/packages/db/.env" -p "$COMPOSE_PROJECT" config --services)"
[[ "$COMPOSE_SERVICES" == "db" ]] || fail "Expected only the PostgreSQL service in Compose; found: $COMPOSE_SERVICES"
docker compose -f "$CLEAN_DIR/docker-compose.yml" --env-file "$CLEAN_DIR/packages/db/.env" -p "$COMPOSE_PROJECT" config --quiet
PASS_COUNT=$((PASS_COUNT + 1))
echo "PASS: Docker Compose configuration (services: $COMPOSE_SERVICES)"

echo
echo "=== Start isolated PostgreSQL test service ==="
DB_STARTED=1
docker compose -f "$CLEAN_DIR/docker-compose.yml" --env-file "$CLEAN_DIR/packages/db/.env" -p "$COMPOSE_PROJECT" up -d --wait --wait-timeout 90 db
docker compose -f "$CLEAN_DIR/docker-compose.yml" --env-file "$CLEAN_DIR/packages/db/.env" -p "$COMPOSE_PROJECT" exec -T db pg_isready -U nexus -d nexus
PASS_COUNT=$((PASS_COUNT + 1))
echo "PASS: PostgreSQL container reached healthy state"

export DATABASE_URL
export MIGRATION_DATABASE_URL="$DATABASE_URL"

step "Generate Drizzle migration without schema drift" corepack pnpm db:generate
step "Apply database migrations" corepack pnpm db:migrate

USERS_EXISTS="$(docker compose -f "$CLEAN_DIR/docker-compose.yml" --env-file "$CLEAN_DIR/packages/db/.env" -p "$COMPOSE_PROJECT" exec -T db psql -U nexus -d nexus -Atc "SELECT to_regclass('public.users') IS NOT NULL;")"
[[ "$USERS_EXISTS" == "t" ]] || fail "Expected public.users table after migration."
MIGRATION_TABLES="$(docker compose -f "$CLEAN_DIR/docker-compose.yml" --env-file "$CLEAN_DIR/packages/db/.env" -p "$COMPOSE_PROJECT" exec -T db psql -U nexus -d nexus -Atc "SELECT count(*) FROM information_schema.tables WHERE table_name = '__drizzle_migrations';")"
[[ "$MIGRATION_TABLES" -ge 1 ]] || fail "Drizzle migration metadata table was not created."
PASS_COUNT=$((PASS_COUNT + 1))
echo "PASS: PostgreSQL schema contains users and Drizzle migration metadata"

echo
echo "=== Start Hono API and verify HTTP + Socket.IO ==="
(
  cd "$CLEAN_DIR/apps/api"
  DATABASE_URL="$DATABASE_URL" API_PORT="$API_PORT" WEB_ORIGIN="http://localhost:5173" node --import tsx src/index.ts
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
[[ "$HEALTH_OK" == "1" ]] || {
  cat "$TMP_DIR/api.log" || true
  fail "Hono health endpoint did not become ready."
}
node -e 'const x=require(process.argv[1]); if(x.status!=="ok" || x.service!=="nexus-api") process.exit(1)' "$TMP_DIR/health.json"
PASS_COUNT=$((PASS_COUNT + 1))
echo "PASS: Hono health endpoint returned the expected JSON"

SOCKET_RESPONSE="$(curl --silent --show-error --fail --max-time 5 "http://127.0.0.1:$API_PORT/api/socket-io/?EIO=4&transport=polling&t=phase0")"
[[ "$SOCKET_RESPONSE" == 0\{* ]] || fail "Socket.IO polling handshake did not return an Engine.IO open packet."
PASS_COUNT=$((PASS_COUNT + 1))
echo "PASS: Socket.IO polling handshake returned an Engine.IO session"

kill "$API_PID" 2>/dev/null || true
wait "$API_PID" 2>/dev/null || true
API_PID=""

[[ -z "$(git -C "$CLEAN_DIR" status --porcelain)" ]] || {
  git -C "$CLEAN_DIR" status --short
  fail "Clean-checkout verification modified tracked or unignored files."
}
PASS_COUNT=$((PASS_COUNT + 1))
echo "PASS: Clean checkout remains free of uncommitted files"

echo
echo "Completed: $(date --iso-8601=seconds)"
echo "Verified commit: $HEAD_SHA"
echo "Remote configured: $REMOTE_URL"
