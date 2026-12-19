#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP_DIR="$(mktemp -d -t nexus-phase12.XXXXXX)"
PROJECT="nexus-phase12-${RANDOM}-${RANDOM}"
DB_PORT="$((55440 + RANDOM % 900))"
API_PORT="$((32400 + RANDOM % 900))"
DATABASE_URL="postgresql://nexus:nexus_dev_password@127.0.0.1:$DB_PORT/nexus"
COMPOSE_FILE="$TMP_DIR/docker-compose.yml"
ENV_FILE="$TMP_DIR/.env.db"
API_PID=""
DB_STARTED=0
PASS_COUNT=0
FAIL_COUNT=0
RUN_LOG="$TMP_DIR/phase-12-test-results.log"
exec > >(tee "$RUN_LOG") 2>&1
pass() { PASS_COUNT=$((PASS_COUNT + 1)); printf 'PASS: %s\n' "$1"; }
fail() { FAIL_COUNT=$((FAIL_COUNT + 1)); echo "FAIL: $*" >&2; exit 1; }
cleanup() {
  local code=$?
  if [[ -n "$API_PID" ]]; then kill -TERM "$API_PID" 2>/dev/null || true; wait "$API_PID" 2>/dev/null || true; fi
  if [[ "$DB_STARTED" == 1 ]]; then docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" down --volumes --remove-orphans >/dev/null || true; fi
  printf '\nPhase 12 load verification: %s passed, %s failed.\n' "$PASS_COUNT" "$FAIL_COUNT"
  if [[ "$code" -eq 0 && "${ARCHIVE_PHASE12_RESULTS:-0}" == 1 ]]; then
    cp "$RUN_LOG" "$ROOT/docs/evidence/phase-12-load-results.log"
    echo "Evidence log archived: docs/evidence/phase-12-load-results.log"
  else
    echo "Temporary log: $RUN_LOG"
  fi
  if [[ "$code" -eq 0 ]]; then rm -rf "$TMP_DIR"; else echo "Failure logs retained at $TMP_DIR"; fi
  exit "$code"
}
trap cleanup EXIT

cd "$ROOT"
for tool in node corepack docker curl; do command -v "$tool" >/dev/null 2>&1 || fail "Missing CLI: $tool"; done
[[ "$(node -p 'Number(process.versions.node.split(".")[0])')" -ge 22 ]] || fail "Node.js 22+ required."
pass "Node.js and required test tools available"

sed 's|./packages/db/.env|./.env.db|' "$ROOT/docker-compose.yml" > "$COMPOSE_FILE"
cp "$ROOT/packages/db/.env.example" "$ENV_FILE"
sed -i "s|^POSTGRES_HOST_PORT=.*|POSTGRES_HOST_PORT=$DB_PORT|" "$ENV_FILE"
sed -i "s|^DATABASE_URL=.*|DATABASE_URL=$DATABASE_URL|" "$ENV_FILE"
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" config --quiet
DB_STARTED=1
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" up -d --wait --wait-timeout 90 db
pass "Isolated PostgreSQL is healthy"

export DATABASE_URL API_PORT
export MIGRATION_DATABASE_URL="$DATABASE_URL"
corepack pnpm db:generate | tee "$TMP_DIR/drizzle-generate.log"
grep -q "No schema changes" "$TMP_DIR/drizzle-generate.log" || fail "Drizzle schema drift detected."
pass "Database schema matches committed migrations"
corepack pnpm db:migrate
pass "Fresh isolated database migrations applied"

(
  cd "$ROOT/apps/api"
  exec env DATABASE_URL="$DATABASE_URL" API_PORT="$API_PORT" WEB_ORIGIN="http://127.0.0.1:4173" NODE_ENV=test node --import tsx src/index.ts
) > "$TMP_DIR/api.log" 2>&1 &
API_PID=$!
READY=0
for _ in $(seq 1 45); do
  if curl --silent --fail "http://127.0.0.1:$API_PORT/health/ready" >/dev/null; then READY=1; break; fi
  sleep 1
done
[[ "$READY" == 1 ]] || { cat "$TMP_DIR/api.log"; fail "API did not become ready."; }
pass "Live API liveness/readiness startup verified"

PHASE12_API_URL="http://127.0.0.1:$API_PORT" node "$ROOT/scripts/phase12-load-smoke.mjs"
pass "Concurrent HTTP load/reliability smoke test"

kill -TERM "$API_PID"
wait "$API_PID"
API_PID=""
grep -q "Nexus API shutdown complete" "$TMP_DIR/api.log" || fail "API graceful shutdown was not logged."
pass "API graceful shutdown verified"
echo "Completed: $(date --iso-8601=seconds)"
echo "Isolated Compose project: $PROJECT"
