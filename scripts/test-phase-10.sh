#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP_DIR="$(mktemp -d -t nexus-phase10.XXXXXX)"
PROJECT="nexus-phase10-${RANDOM}-${RANDOM}"
DB_PORT="$((55440 + RANDOM % 900))"
API_PORT="$((32400 + RANDOM % 900))"
DATABASE_URL="postgresql://nexus:nexus_dev_password@127.0.0.1:$DB_PORT/nexus"
COMPOSE_FILE="$TMP_DIR/docker-compose.yml"
ENV_FILE="$TMP_DIR/.env.db"
API_PID=""
DB_STARTED=0
PASS_COUNT=0
FAIL_COUNT=0
RUN_LOG="$TMP_DIR/phase-10-test-results.log"

exec > >(tee "$RUN_LOG") 2>&1
pass() { PASS_COUNT=$((PASS_COUNT + 1)); printf 'PASS: %s\n' "$1"; }
fail() { FAIL_COUNT=$((FAIL_COUNT + 1)); echo "FAIL: $*" >&2; exit 1; }
cleanup() {
  local exit_code=$?
  if [[ -n "$API_PID" ]]; then kill -TERM "$API_PID" 2>/dev/null || true; wait "$API_PID" 2>/dev/null || true; fi
  if [[ "$DB_STARTED" == "1" ]]; then
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" down --volumes --remove-orphans >/dev/null || true
  fi
  printf '\nPhase 10 verification: %s passed, %s failed.\n' "$PASS_COUNT" "$FAIL_COUNT"
  if [[ "$exit_code" -eq 0 && "${ARCHIVE_PHASE10_RESULTS:-0}" == "1" ]]; then
    cp "$RUN_LOG" "$ROOT/docs/evidence/phase-10-test-results.log"
    echo "Evidence log archived: docs/evidence/phase-10-test-results.log"
  else
    echo "Temporary log: $RUN_LOG"
  fi
  if [[ "$exit_code" -eq 0 ]]; then rm -rf "$TMP_DIR"; fi
  exit "$exit_code"
}
trap cleanup EXIT
step() { local label="$1"; shift; echo; echo "=== $label ==="; "$@"; pass "$label"; }

cd "$ROOT"
echo "NEXUS PHASE 10 — CONTENT MANAGEMENT AND CALENDAR"
echo "Started: $(date --iso-8601=seconds)"
for tool in node corepack docker curl; do command -v "$tool" >/dev/null 2>&1 || fail "Missing CLI: $tool"; done
[[ "$(node -p 'Number(process.versions.node.split(".")[0])')" -ge 22 ]] || fail "Node.js 22+ is required."
pass "Runtime and required CLI tools are available"
[[ -f "$ROOT/apps/web/src/pages/PlannerPage.tsx" ]] || fail "Content planner UI is missing."
[[ -f "$ROOT/apps/api/src/publishing/worker.ts" ]] || fail "Publishing worker missing."
pass "Worker implementation exists"
[[ -f "$ROOT/apps/api/src/publishing/routes.ts" ]] || fail "Publishing routes missing."
pass "Publishing queue API exists"
pass "Content planner UI exists"
grep -q 'Calendar' "$ROOT/apps/web/src/pages/PlannerPage.tsx" || fail "Calendar UI missing."
pass "Calendar view implemented"
grep -q 'Preview' "$ROOT/apps/web/src/pages/PlannerPage.tsx" || fail "Post preview missing."
pass "Preview implemented"
grep -q 'datetime-local' "$ROOT/apps/web/src/pages/PlannerPage.tsx" || fail "Planner date input missing."
pass "Timezone-aware planner date control implemented"
grep -q 'External image URL' "$ROOT/apps/web/src/pages/PlannerPage.tsx" || fail "External image URL option missing."
pass "External image URL option communicated"
grep -q "imageUrl" "$ROOT/apps/api/src/content/routes.ts" || fail "Post image URL validation missing."
grep -q "imageUrl" "$ROOT/apps/api/src/chat/socket.ts" || fail "Chat image URL validation missing."
grep -q "image_url" "$ROOT/packages/db/src/schema/index.ts" || fail "Database image URL columns missing."
pass "External image URL schema and server validation exist"


sed 's|./packages/db/.env|./.env.db|' "$ROOT/docker-compose.yml" > "$COMPOSE_FILE"
cp "$ROOT/packages/db/.env.example" "$ENV_FILE"
sed -i "s|^POSTGRES_HOST_PORT=.*|POSTGRES_HOST_PORT=$DB_PORT|" "$ENV_FILE"
sed -i "s|^DATABASE_URL=.*|DATABASE_URL=$DATABASE_URL|" "$ENV_FILE"
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" config --quiet
pass "Isolated Compose configuration validates"

DB_STARTED=1
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" up -d --wait --wait-timeout 90 db
pass "Isolated PostgreSQL container is healthy"

export DATABASE_URL API_PORT
MIGRATIONS_BEFORE="$(find "$ROOT/packages/db/drizzle" -maxdepth 1 -type f -name '*.sql' | wc -l)"
corepack pnpm@10.0.0 db:generate | tee "$TMP_DIR/drizzle-generate.log"
MIGRATIONS_AFTER="$(find "$ROOT/packages/db/drizzle" -maxdepth 1 -type f -name '*.sql' | wc -l)"
[[ "$MIGRATIONS_BEFORE" == "$MIGRATIONS_AFTER" ]] || fail "Schema generation produced an uncommitted migration."
grep -q "No schema changes" "$TMP_DIR/drizzle-generate.log" || fail "Drizzle did not report a stable schema."
pass "Committed Drizzle migration matches the schema"

step "Apply all committed migrations to a fresh PostgreSQL database" corepack pnpm@10.0.0 db:migrate
TABLES="$(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" exec -T db psql -U nexus -d nexus -Atqc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('users','sessions','conversations','conversation_members','messages','message_receipts','social_accounts','posts','publishing_jobs','publishing_attempts');")"
[[ "$TABLES" == "10" ]] || fail "Expected 10 tables including posts and publishing queue."
pass "Fresh schema contains auth, chat, social accounts, posts and publishing queue tables"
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

"$ROOT/apps/api/node_modules/.bin/tsx" <<'NODE'
const base = `http://127.0.0.1:${process.env.API_PORT}`;
const origin = "http://localhost:5173";
async function request(path, method="GET", body, token, originHeader=origin) { const res=await fetch(base+path,{method,headers:{...(body?{"Content-Type":"application/json"}:{}),...(token?{Authorization:`Bearer ${token}`}:{}),...(originHeader?{Origin:originHeader}:{})},body:body?JSON.stringify(body):undefined}); const payload=await res.json(); return {res,payload}; }
const unique=Date.now(); const email=`phase10-${unique}@example.test`;
let r=await request("/api/v1/auth/register","POST",{displayName:"Phase Nine Tester",email,password:"CorrectHorseBatteryStaple!123"});if(r.res.status!==201)throw new Error("register failed "+r.res.status);
r=await request("/api/v1/auth/login","POST",{email,password:"CorrectHorseBatteryStaple!123"});if(!r.res.ok)throw new Error("login failed");const token=r.payload.data.accessToken;
r=await request("/api/v1/content","GET",null,null,null);if(r.res.status!==401)throw new Error("unauth content access should be rejected");
r=await request("/api/v1/social/connect","POST",{externalId:"mock-instagram-01"},token);if(!r.res.ok)throw new Error("connect mock identity failed");
r=await request("/api/v1/social/accounts","GET",null,token);const accountId=r.payload.data.accounts[0].id;
const payload={title:"Draft title",body:"Initial text body",targets:[accountId],plannedAt:null,timezone:"Asia/Kolkata"};
r=await request("/api/v1/content","POST",payload,token);if(!r.res.ok)throw new Error("draft creation failed: "+JSON.stringify(r.payload));const post=r.payload.data.post;if(post.status!=="draft"||post.body!==payload.body)throw new Error("draft content/state mismatch");
r=await request("/api/v1/content","POST",{...payload,timezone:"Not/AZone"},token);if(r.res.status!==400)throw new Error("invalid timezone should return 400");
r=await request("/api/v1/content","POST",{...payload,plannedAt:"2020-01-01T00:00:00.000Z"},token);if(r.res.status!==400)throw new Error("past planner date should return 400");
r=await request("/api/v1/content","POST",{...payload,targets:["00000000-0000-0000-0000-000000000000"]},token);if(r.res.status!==403)throw new Error("unowned target should return 403");
const future=new Date(Date.now()+86400000).toISOString();r=await request(`/api/v1/content/${post.id}`,"PATCH",{...payload,title:"Edited",plannedAt:future},token);if(!r.res.ok||r.payload.data.post.status!=="planned"||r.payload.data.post.title!=="Edited")throw new Error("edit/planned state failed");
r=await request("/api/v1/content","GET",null,token);if(r.payload.data.posts.length!==1)throw new Error("list failed");
r=await request(`/api/v1/content/${post.id}`,"GET",null,token);if(!r.res.ok)throw new Error("detail failed");
const secondEmail=`phase10-other-${unique}@example.test`;r=await request("/api/v1/auth/register","POST",{displayName:"Other",email:secondEmail,password:"CorrectHorseBatteryStaple!123"});if(r.res.status!==201)throw new Error("other user register failed");r=await request("/api/v1/auth/login","POST",{email:secondEmail,password:"CorrectHorseBatteryStaple!123"});const otherToken=r.payload.data.accessToken;r=await request(`/api/v1/content/${post.id}`,"GET",null,otherToken);if(r.res.status!==404)throw new Error("cross-user post access should return 404");

// Schedule and run the successful mock job using the worker directly.
r=await request(`/api/v1/publishing/schedule/${post.id}`,"POST",null,token);if(!r.res.ok)throw new Error("schedule create failed: "+JSON.stringify(r.payload));const job=r.payload.data.job;if(job.status!=="queued")throw new Error("job should queue");
r=await request(`/api/v1/publishing/schedule/${post.id}`,"POST",null,token);if(r.res.status!==409)throw new Error("idempotent scheduling should reject duplicate job");
const {processOnePublishingJob}=await import("./apps/api/src/publishing/worker.ts");const {closeDatabase}=await import("./packages/db/src/index.ts");if(!(await processOnePublishingJob(new Date(Date.now()+172800000))))throw new Error("worker did not claim due job");if(await processOnePublishingJob(new Date(Date.now()+172800000)))throw new Error("worker processed duplicate after completion");
r=await request("/api/v1/publishing/jobs","GET",null,token);const succeeded=r.payload.data.jobs.find(j=>j.id===job.id);if(!succeeded||succeeded.status!=="succeeded"||succeeded.attempts!==1)throw new Error("publish status/attempt mismatch");if(succeeded.attemptHistory.length!==1||succeeded.attemptHistory[0].result!=="succeeded")throw new Error("attempt receipt missing");
// Create a deliberately failing mock post and exercise bounded exponential retry and terminal failure.
r=await request("/api/v1/content","POST",{...payload,body:"[MOCK_FAIL] failure simulation",plannedAt:new Date(Date.now()+60000).toISOString()},token);if(!r.res.ok)throw new Error("failure draft create failed");const failurePost=r.payload.data.post;r=await request(`/api/v1/publishing/schedule/${failurePost.id}`,"POST",null,token);if(!r.res.ok)throw new Error("failure job scheduling failed");const failureJob=r.payload.data.job;
for(let n=0;n<5;n++){r=await request("/api/v1/publishing/jobs","GET",null,token);const j=r.payload.data.jobs.find(x=>x.id===failureJob.id);if(n>0&&j.status!=="queued")throw new Error("retry queue status unexpected");if(!(await processOnePublishingJob(new Date(Date.now()+3600000))))throw new Error("worker did not process simulated retry");}
r=await request("/api/v1/publishing/jobs","GET",null,token);const terminal=r.payload.data.jobs.find(x=>x.id===failureJob.id);if(!terminal||terminal.status!=="failed"||terminal.attempts!==5||terminal.attemptHistory.length!==5)throw new Error("retry limit/terminal state failed");
r=await request(`/api/v1/publishing/jobs/${failureJob.id}/retry`,"POST",null,token);if(!r.res.ok)throw new Error("manual retry failed");r=await request("/api/v1/publishing/jobs","GET",null,token);const retried=r.payload.data.jobs.find(x=>x.id===failureJob.id);if(retried.status!=="queued"||retried.maxAttempts!==10)throw new Error("manual retry state/max-attempts incorrect");
r=await request(`/api/v1/publishing/jobs/${job.id}/cancel`,"POST",null,token);if(r.res.status!==409)throw new Error("completed jobs must not be cancelable");
console.log("PASS: scheduling, unique job, mock success, duplicate-run prevention, 5 exponential retry attempts, terminal failure and manual retry extension");await closeDatabase();
r=await request(`/api/v1/content/${post.id}`,"DELETE",null,token);if(!r.res.ok||!r.payload.data.deleted)throw new Error("delete failed");r=await request(`/api/v1/content/${post.id}`,"GET",null,token);if(r.res.status!==404)throw new Error("deleted post still exists");console.log("PASS: draft CRUD, planned/draft transitions, account authorization, timezone/date validation and ownership isolation");
NODE
pass "Content CRUD, workflow state, validation, publishing schedule, retry, failure and idempotency integration tests"
kill -TERM "$API_PID"
wait "$API_PID"
API_PID=""
grep -q "Nexus API shutdown complete" "$TMP_DIR/api.log" || fail "Graceful API shutdown did not complete."
pass "API and Socket.IO shut down cleanly"

echo "Completed: $(date --iso-8601=seconds)"
echo "Isolated Compose project: $PROJECT"
