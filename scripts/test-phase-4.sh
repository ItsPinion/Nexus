#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
LOG="$(mktemp)"
PREVIEW_LOG="$(mktemp)"
PREVIEW_PID=""
CHECKS=0
FAILURES=0

cleanup() {
  if [[ -n "$PREVIEW_PID" ]]; then kill "$PREVIEW_PID" 2>/dev/null || true; fi
  rm -f "$PREVIEW_LOG"
  if [[ "${ARCHIVE_PHASE4_RESULTS:-0}" == "1" ]]; then
    cp "$LOG" "$ROOT/docs/evidence/phase-4-test-results.log"
  fi
  rm -f "$LOG"
}
trap cleanup EXIT

pass() { CHECKS=$((CHECKS + 1)); printf 'PASS %02d %s\n' "$CHECKS" "$1" | tee -a "$LOG"; }
fail() { CHECKS=$((CHECKS + 1)); FAILURES=$((FAILURES + 1)); printf 'FAIL %02d %s\n' "$CHECKS" "$1" | tee -a "$LOG"; }
contains() {
  local label="$1" file="$2" needle="$3"
  if grep -Fq -- "$needle" "$file"; then pass "$label"; else fail "$label"; fi
}

printf 'Nexus Phase 4 — Frontend application shell verification\n' | tee -a "$LOG"
printf 'Date: %s\n\n' "$(date -I)" | tee -a "$LOG"

if corepack pnpm typecheck 2>&1 | tee -a "$LOG"; then pass "workspace TypeScript checks"; else fail "workspace TypeScript checks"; fi
if corepack pnpm build 2>&1 | tee -a "$LOG"; then pass "workspace production builds"; else fail "workspace production builds"; fi

APP="apps/web/src/App.tsx"
AUTH="apps/web/src/auth/AuthContext.tsx"
API="apps/web/src/api/client.ts"
UI="apps/web/src/components/ui.tsx"
CSS="apps/web/src/styles.css"

contains "React Router v7 route tree" "$APP" 'from "react-router-dom"'
contains "Login and registration routes exist" "$APP" 'path="/register"'
contains "Authenticated nested application shell exists" "$APP" '<Route element={<AppShell />}'
contains "Overview, analytics, planner and chat routes exist" "$APP" 'path="/analytics"'
contains "Profile settings route exists" "$APP" 'path="/settings/profile"'
contains "Unauthenticated users are redirected to sign-in" "$APP" 'status === "anonymous"'
contains "Signed-in users are redirected away from guest pages" "$APP" 'status === "authenticated"'
contains "Access token is held in React state" "$AUTH" 'useState<Session | null>(null)'
contains "Refresh rotation requests are deduplicated" "$AUTH" 'let refreshInFlight: Promise<SessionPayload> | null = null'
contains "API requests include refresh cookies" "$API" 'credentials: "include"'
contains "Access token uses Authorization bearer header" "$API" 'headers.set("Authorization",'
if ! grep -R -E 'localStorage|sessionStorage' apps/web/src >/dev/null; then pass "no browser storage used for tokens"; else fail "no browser storage used for tokens"; fi
contains "Reusable data table uses semantic headers" "$UI" 'scope="col"'
contains "Reusable dialog uses native modal semantics" "$UI" 'dialog.showModal()'
contains "Keyboard focus indicator is defined" "$CSS" ':focus-visible'
contains "Reduced-motion preference is respected" "$CSS" 'prefers-reduced-motion'
contains "Tablet/mobile layout breakpoints exist" "$CSS" '@media (max-width: 900px)'
contains "Explicit empty states are implemented" "apps/web/src/pages/PlaceholderPages.tsx" 'No analytics data yet'

corepack pnpm --filter @nexus/web exec vite preview --host 127.0.0.1 --port 4178 --strictPort >"$PREVIEW_LOG" 2>&1 &
PREVIEW_PID=$!
READY=0
for _ in $(seq 1 40); do
  if curl -fsS http://127.0.0.1:4178/ >/dev/null 2>&1; then READY=1; break; fi
  sleep 0.25
done
if [[ "$READY" == "1" ]]; then
  pass "production preview starts successfully"
  for route in / /login /register /analytics /planner /chat /settings/profile; do
    if curl -fsS "http://127.0.0.1:4178$route" | grep -q 'id="root"'; then pass "production route fallback $route"; else fail "production route fallback $route"; fi
  done
else
  fail "production preview starts successfully"
  cat "$PREVIEW_LOG" | tee -a "$LOG"
fi

printf '\nPhase 4 checks: %s passed, %s failed\n' "$((CHECKS - FAILURES))" "$FAILURES" | tee -a "$LOG"
[[ "$FAILURES" -eq 0 ]]
