#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TMP_DIR="$(mktemp -d -t nexus-phase11-e2e.XXXXXX)"
PROJECT="nexus-phase11-e2e-${RANDOM}-${RANDOM}"
DB_PORT="$((55440 + RANDOM % 900))"
API_PORT="$((32400 + RANDOM % 900))"
WEB_PORT="$((33400 + RANDOM % 900))"
DATABASE_URL="postgresql://nexus:nexus_dev_password@127.0.0.1:$DB_PORT/nexus"
COMPOSE_FILE="$TMP_DIR/docker-compose.yml"
ENV_FILE="$TMP_DIR/.env.db"
DB_STARTED=0
API_PID=""
WEB_PID=""
RUN_LOG="$TMP_DIR/phase-11-e2e.log"
exec > >(tee "$RUN_LOG") 2>&1
fail() { echo "FAIL: $*" >&2; exit 1; }

cleanup() {
  local code=$?
  [[ -z "$WEB_PID" ]] || { kill -TERM "$WEB_PID" 2>/dev/null || true; wait "$WEB_PID" 2>/dev/null || true; }
  [[ -z "$API_PID" ]] || { kill -TERM "$API_PID" 2>/dev/null || true; wait "$API_PID" 2>/dev/null || true; }
  if [[ "$DB_STARTED" == 1 ]]; then
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" down --volumes --remove-orphans >/dev/null || true
  fi
  if [[ "$code" -eq 0 ]]; then
    if [[ "${ARCHIVE_PHASE11_E2E_LOG:-0}" == 1 ]]; then
      EVIDENCE_PATH="${E2E_EVIDENCE_PATH:-$ROOT/docs/evidence/phase-11-e2e-results.log}"
      mkdir -p "$(dirname "$EVIDENCE_PATH")"
      cp "$RUN_LOG" "$EVIDENCE_PATH"
      echo "Browser evidence archived: ${EVIDENCE_PATH#"$ROOT/"}"
    fi
    echo "Disposable E2E infrastructure cleaned up."
  else
    echo "E2E failure logs retained at $TMP_DIR"
  fi
  echo "Phase 11 E2E exit: $code"
}
trap cleanup EXIT

start_api() {
  (
    cd "$ROOT/apps/api"
    exec env DATABASE_URL="$DATABASE_URL" API_PORT="$API_PORT" WEB_ORIGIN="http://127.0.0.1:$WEB_PORT" NODE_ENV=test node --import tsx src/index.ts
  ) > "$TMP_DIR/api.log" 2>&1 &
  API_PID=$!
  local ready=0
  for _ in $(seq 1 30); do
    if curl --silent --fail "http://127.0.0.1:$API_PORT/health/ready" >/dev/null; then ready=1; break; fi
    sleep 1
  done
  [[ "$ready" == 1 ]] || { cat "$TMP_DIR/api.log"; fail "API did not become ready."; }
}

stop_api() {
  [[ -z "$API_PID" ]] && return 0
  kill -TERM "$API_PID" 2>/dev/null || true
  wait "$API_PID" 2>/dev/null || true
  API_PID=""
}

cd "$ROOT"
for tool in node corepack docker curl; do command -v "$tool" >/dev/null 2>&1 || fail "Missing CLI: $tool"; done
[[ "$(node -p 'Number(process.versions.node.split(".")[0])')" -ge 22 ]] || fail "Node.js 22+ required."
BROWSER="${PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH:-/opt/brave.com/brave/brave}"
[[ -x "$BROWSER" ]] || fail "Set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to Chromium-compatible browser."

sed 's|./packages/db/.env|./.env.db|' "$ROOT/docker-compose.yml" > "$COMPOSE_FILE"
cp "$ROOT/packages/db/.env.example" "$ENV_FILE"
sed -i "s|^POSTGRES_HOST_PORT=.*|POSTGRES_HOST_PORT=$DB_PORT|" "$ENV_FILE"
sed -i "s|^DATABASE_URL=.*|DATABASE_URL=$DATABASE_URL|" "$ENV_FILE"
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" config --quiet
DB_STARTED=1
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" -p "$PROJECT" up -d --wait --wait-timeout 90 db
export DATABASE_URL
export MIGRATION_DATABASE_URL="$DATABASE_URL"
corepack pnpm db:migrate

start_api
(
  cd "$ROOT/apps/web"
  exec env VITE_API_URL="http://127.0.0.1:$API_PORT" corepack pnpm --filter @nexus/web exec vite --host 127.0.0.1 --port "$WEB_PORT"
) > "$TMP_DIR/web.log" 2>&1 &
WEB_PID=$!

READY=0
for _ in $(seq 1 45); do
  if curl --silent --fail "http://127.0.0.1:$WEB_PORT/" >/dev/null; then READY=1; break; fi
  sleep 1
done
[[ "$READY" == 1 ]] || { cat "$TMP_DIR/web.log"; fail "Vite did not become ready."; }

export E2E_EXTERNAL_SERVERS=1
export E2E_BASE_URL="http://127.0.0.1:$WEB_PORT"
export E2E_API_URL="http://127.0.0.1:$API_PORT"
export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="$BROWSER"
mkdir -p "$ROOT/docs/evidence/screenshots"

run_browser_project() {
  local project="$1"
  local first=1
  echo "Running $project journeys by spec file..."
  for spec in "$ROOT"/e2e/*.spec.ts; do
    [[ -f "$spec" ]] || continue
    if [[ "$first" == 0 ]]; then
      echo "Restarting isolated API between specs to reset only in-memory test rate-limit buckets..."
      stop_api
      start_api
    fi
    first=0
    corepack pnpm exec playwright test --project="$project" "$spec"
  done
}

run_browser_project chromium
echo "Restarting API between browser projects..."
stop_api
start_api
run_browser_project firefox

if [[ "${ARCHIVE_PHASE11_E2E_LOG:-0}" == 1 ]]; then
  echo "Successful screenshots: docs/evidence/screenshots/"
fi
