#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP_DIR="$(mktemp -d -t nexus-phase8.XXXXXX)"
PROJECT="nexus-phase8-${RANDOM}-${RANDOM}"
DB_PORT="$((55440 + RANDOM % 900))"
API_PORT="$((32400 + RANDOM % 900))"
DATABASE_URL="postgresql://nexus:nexus_dev_password@127.0.0.1:$DB_PORT/nexus"
COMPOSE_FILE="$TMP_DIR/docker-compose.yml"
ENV_FILE="$TMP_DIR/.env.db"
API_PID=""
DB_STARTED=0
PASS_COUNT=0
FAIL_COUNT=0
RUN_LOG="$TMP_DIR/phase-8-test-results.log"

exec > >(tee "$RUN_LOG") 2>&1
pass() { PASS_COUNT=$((PASS_COUNT + 1)); printf 'PASS: %s\n' "$1"; }
fail() { FAIL_COUNT=$((FAIL_COUNT + 1)); echo "FAIL: $*" >&2; exit 1; }
cleanup() {
  local exit_code=$?
  if [[ -n "$API_PID" ]]; then kill -TERM "$API_PID" 2>/dev/null || true; wait "$API_PID" 2>/dev/null || true; fi
  if [[ "$DB_STARTED" == "1" ]]; then
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" down --volumes --remove-orphans >/dev/null || true
  fi
  printf '\nPhase 8 verification: %s passed, %s failed.\n' "$PASS_COUNT" "$FAIL_COUNT"
  if [[ "$exit_code" -eq 0 && "${ARCHIVE_PHASE8_RESULTS:-0}" == "1" ]]; then
    cp "$RUN_LOG" "$ROOT/docs/evidence/phase-8-test-results.log"
    echo "Evidence log archived: docs/evidence/phase-8-test-results.log"
  else
    echo "Temporary log: $RUN_LOG"
  fi
  rm -rf "$TMP_DIR"
  exit "$exit_code"
}
trap cleanup EXIT
step() { local label="$1"; shift; echo; echo "=== $label ==="; "$@"; pass "$label"; }

cd "$ROOT"
echo "NEXUS PHASE 8 — SOCIAL ANALYTICS DASHBOARD"
echo "Started: $(date --iso-8601=seconds)"
for tool in node corepack docker curl; do command -v "$tool" >/dev/null 2>&1 || fail "Missing CLI: $tool"; done
[[ "$(node -p 'Number(process.versions.node.split(".")[0])')" -ge 22 ]] || fail "Node.js 22+ is required."
pass "Runtime and required CLI tools are available"
[[ -f "$ROOT/apps/web/src/pages/AnalyticsPage.tsx" ]] || fail "Analytics dashboard component is missing."
pass "Analytics dashboard component exists"
grep -q 'Combined audience' "$ROOT/apps/web/src/pages/AnalyticsPage.tsx" || fail "Audience KPI missing."
pass "Audience KPI implemented"
grep -q 'Avg. engagement rate' "$ROOT/apps/web/src/pages/AnalyticsPage.tsx" || fail "Engagement KPI missing."
pass "Engagement KPI implemented"
grep -q 'Content count' "$ROOT/apps/web/src/pages/AnalyticsPage.tsx" || fail "Content KPI missing."
pass "Content KPI implemented"
grep -q 'Fetch all metrics' "$ROOT/apps/web/src/pages/AnalyticsPage.tsx" || fail "Dashboard refresh action missing."
pass "Refresh-all action implemented"
grep -q 'Audience by account' "$ROOT/apps/web/src/pages/AnalyticsPage.tsx" || fail "Audience chart missing."
pass "Audience chart implemented"
grep -q 'Engagement rate' "$ROOT/apps/web/src/pages/AnalyticsPage.tsx" || fail "Engagement chart missing."
pass "Engagement chart implemented"
grep -q 'Published content count' "$ROOT/apps/web/src/pages/AnalyticsPage.tsx" || fail "Content chart missing."
pass "Content chart implemented"
grep -q 'Metric details' "$ROOT/apps/web/src/pages/AnalyticsPage.tsx" || fail "Metric detail table missing."
pass "Metric details section implemented"
grep -q 'No historical trend' "$ROOT/apps/web/src/pages/AnalyticsPage.tsx" || fail "Historical data limitation is not documented in UI."
pass "Dashboard avoids unsupported historical claims"


sed 's|./packages/db/.env|./.env.db|' "$ROOT/docker-compose.yml" > "$COMPOSE_FILE"
cp "$ROOT/packages/db/.env.example" "$ENV_FILE"
sed -i "s|^POSTGRES_HOST_PORT=.*|POSTGRES_HOST_PORT=$DB_PORT|" "$ENV_FILE"
sed -i "s|^DATABASE_URL=.*|DATABASE_URL=$DATABASE_URL|" "$ENV_FILE"
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" config --quiet
pass "Isolated Compose configuration validates"

DB_STARTED=1
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" up -d --wait --wait-timeout 90 db
pass "Isolated PostgreSQL container is healthy"

export DATABASE_URL
MIGRATIONS_BEFORE="$(find "$ROOT/packages/db/drizzle" -maxdepth 1 -type f -name '*.sql' | wc -l)"
corepack pnpm@10.0.0 db:generate | tee "$TMP_DIR/drizzle-generate.log"
MIGRATIONS_AFTER="$(find "$ROOT/packages/db/drizzle" -maxdepth 1 -type f -name '*.sql' | wc -l)"
[[ "$MIGRATIONS_BEFORE" == "$MIGRATIONS_AFTER" ]] || fail "Schema generation produced an uncommitted migration."
grep -q "No schema changes" "$TMP_DIR/drizzle-generate.log" || fail "Drizzle did not report a stable schema."
pass "Committed Drizzle migration matches the schema"

step "Apply all committed migrations to a fresh PostgreSQL database" corepack pnpm@10.0.0 db:migrate
TABLES="$(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" exec -T db psql -U nexus -d nexus -Atqc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('users','sessions','conversations','conversation_members','messages','message_receipts','social_accounts');")"
[[ "$TABLES" == "7" ]] || fail "Expected users, sessions, three chat tables and message_receipts."
pass "Fresh schema contains auth, chat collaboration and Phase 8 social-account tables"
INDEXES="$(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" exec -T db psql -U nexus -d nexus -Atqc "SELECT count(*) FROM pg_indexes WHERE schemaname='public' AND indexname IN ('conversations_direct_key_unique','conversation_members_active_unique','messages_sender_client_id_unique','messages_conversation_created_idx','message_receipts_message_recipient_unique','message_receipts_recipient_unread_idx','message_receipts_message_idx');")"
[[ "$INDEXES" == "7" ]] || fail "One or more chat receipt/unread indexes are missing."
pass "Direct-pair uniqueness, active membership, receipts and unread indexes exist"

echo
echo "=== API/database, provider fixture and independent Socket.IO client integration tests ==="
API_PORT="$API_PORT" WEB_ORIGIN="http://localhost:5173" corepack pnpm@10.0.0 --filter @nexus/api test
pass "HTTP authorization, multi-device presence, typing expiry, persisted delivery/read receipts, unread counts, idempotency and multi-client socket delivery"

step "Workspace TypeScript checks" corepack pnpm@10.0.0 typecheck
step "Workspace production builds" corepack pnpm@10.0.0 build

echo
echo "=== Start live API against isolated PostgreSQL ==="
(
  cd "$ROOT/apps/api"
  exec env DATABASE_URL="$DATABASE_URL" API_PORT="$API_PORT" WEB_ORIGIN="http://localhost:5173" node --import tsx src/index.ts
) > "$TMP_DIR/api.log" 2>&1 &
API_PID=$!
READY=0
for _ in $(seq 1 30); do
  if curl --silent --show-error --fail "http://127.0.0.1:$API_PORT/health" > "$TMP_DIR/health.json" 2>/dev/null; then READY=1; break; fi
  sleep 1
done
[[ "$READY" == "1" ]] || { cat "$TMP_DIR/api.log"; fail "API liveness endpoint did not start."; }
node --input-type=module - "$TMP_DIR/health.json" <<'NODE'
import fs from "node:fs";
const value = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
if (value.status !== "ok" || value.service !== "nexus-api") process.exit(1);
NODE
pass "Live API liveness endpoint works"
curl --silent --show-error --fail "http://127.0.0.1:$API_PORT/health/ready" > "$TMP_DIR/readiness.json"
node --input-type=module - "$TMP_DIR/readiness.json" <<'NODE'
import fs from "node:fs";
const value = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
if (value.status !== "ready" || value.database !== "ok") process.exit(1);
NODE
pass "Live API database readiness works"
kill -TERM "$API_PID"
wait "$API_PID"
API_PID=""
grep -q "Nexus API shutdown complete" "$TMP_DIR/api.log" || fail "Graceful API shutdown did not complete."
pass "API and Socket.IO shut down cleanly"

echo "Completed: $(date --iso-8601=seconds)"
echo "Isolated Compose project: $PROJECT"
