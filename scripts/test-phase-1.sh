#!/usr/bin/env bash
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DOCS="$ROOT/docs/phase-1"
EVIDENCE="$ROOT/docs/evidence"
LOG_FILE="$EVIDENCE/phase-1-design-test-results.log"
TMP_DIR="$(mktemp -d -t nexus-phase1.XXXXXX)"
RUN_LOG="$TMP_DIR/phase-1-test-results.log"
PASS_COUNT=0
FAIL_COUNT=0

mkdir -p "$EVIDENCE"
exec > >(tee "$RUN_LOG") 2>&1

pass() {
  PASS_COUNT=$((PASS_COUNT + 1))
  printf 'PASS: %s\n' "$1"
}

fail() {
  FAIL_COUNT=$((FAIL_COUNT + 1))
  printf 'FAIL: %s\n' "$1"
}

check_file() {
  local path="$1"
  if [[ -s "$path" ]]; then pass "Required artifact exists: ${path#"$ROOT"/}"; else fail "Required artifact missing/empty: ${path#"$ROOT"/}"; fi
}

check_contains() {
  local file="$1" needle="$2" description="$3"
  if grep -Fq -- "$needle" "$file"; then pass "$description"; else fail "$description (missing: $needle)"; fi
}

check_regex() {
  local file="$1" pattern="$2" description="$3"
  if grep -Eq -- "$pattern" "$file"; then pass "$description"; else fail "$description"; fi
}

cleanup() {
  local exit_code=$?
  printf '\nPhase 1 design test summary: %s passed, %s failed.\n' "$PASS_COUNT" "$FAIL_COUNT"
  printf 'Tested repository commit: %s\n' "$(git -C "$ROOT" rev-parse HEAD 2>/dev/null || echo unknown)"
  if [[ "${ARCHIVE_PHASE1_RESULTS:-0}" == "1" ]]; then
    cp "$RUN_LOG" "$LOG_FILE"
    printf 'Evidence log archived: %s\n' "$LOG_FILE"
  else
    printf 'Temporary run log: %s (set ARCHIVE_PHASE1_RESULTS=1 to archive)\n' "$RUN_LOG"
  fi
  rm -rf "$TMP_DIR"
  exit "$exit_code"
}
trap cleanup EXIT

printf 'NEXUS PHASE 1 DESIGN VALIDATION\n'
printf 'Started: %s\n' "$(date --iso-8601=seconds)"
printf 'Repository: %s\n\n' "$ROOT"

# Required Phase 1 artifacts.
for file in \
  "$DOCS/README.md" \
  "$DOCS/proposed-scope.md" \
  "$DOCS/acceptance-criteria.md" \
  "$DOCS/roles-permissions.md" \
  "$DOCS/api-contract.md" \
  "$DOCS/socket-contract.md" \
  "$DOCS/data-model.md" \
  "$DOCS/architecture.mmd" \
  "$DOCS/use-cases.mmd" \
  "$DOCS/risk-register.md" \
  "$DOCS/open-decisions.md"; do
  check_file "$file"
done

# Coverage: every functional requirement from the master requirements file.
for n in $(seq -w 1 14); do
  fr="FR-$n"
  check_regex "$ROOT/docs/requirements.md" "^[| ]*$fr[ |]" "Master requirement $fr is declared"
  check_regex "$DOCS/acceptance-criteria.md" "^### $fr —" "Acceptance section exists for $fr"
  check_contains "$DOCS/acceptance-criteria.md" "**AC-$fr-A:**" "At least one test scenario exists for $fr"
done

# Coverage: all proposed non-functional requirements have measurable/provable criteria.
for i in $(seq 1 8); do
  n="$(printf '%02d' "$i")"
  nfr="NFR-$n"
  check_contains "$ROOT/docs/requirements.md" "| $nfr |" "Master non-functional requirement $nfr is declared"
  check_contains "$DOCS/acceptance-criteria.md" "| $nfr |" "Acceptance criterion exists for $nfr"
done

# Scope, boundaries and outstanding decisions must be explicit.
check_contains "$DOCS/proposed-scope.md" "P0" "Scope proposal defines priority levels"
check_contains "$DOCS/proposed-scope.md" "approval remains pending" "Proposed scope is not misrepresented as approved"
check_contains "$DOCS/proposed-scope.md" "No dedicated media/object-storage service" "No-media-storage constraint is explicit"
check_contains "$DOCS/proposed-scope.md" "provider-neutral adapter" "Social MVP uses a provider-neutral mock strategy"
check_contains "$DOCS/proposed-scope.md" "E2EE" "Encryption claims are bounded"
check_contains "$DOCS/proposed-scope.md" "Text-only" "Text-only media policy is explicit"
check_contains "$DOCS/proposed-scope.md" "TLS in transit" "MVP transport-encryption baseline is explicit"
check_contains "$ROOT/docs/internship-report-preparation.md" "Nexus: Design and Development of a Unified Social Media Management" "Working project/report title is recorded"
check_contains "$ROOT/docs/internship-report-preparation.md" "Codec Technologies" "Internship organization is recorded"
check_contains "$ROOT/docs/internship-report-preparation.md" "01 July 2026 to 01 September 2026" "Internship dates are recorded"
check_contains "$ROOT/docs/internship-report-preparation.md" "Web Developer Intern" "Internship designation is recorded"
check_contains "$DOCS/open-decisions.md" "Department report template" "Department format is tracked as an open decision"
check_contains "$DOCS/open-decisions.md" "Internship organization and role" "Internship metadata is tracked as an open decision"
check_contains "$DOCS/open-decisions.md" "Target social platforms" "Provider selection is tracked as an open decision"
check_contains "$DOCS/open-decisions.md" "Chat encryption guarantee" "Encryption policy is tracked as an open decision"

# Roles and authorization model.
check_contains "$DOCS/roles-permissions.md" "User" "User role is documented"
check_contains "$DOCS/roles-permissions.md" "Admin" "Admin role is documented"
check_contains "$DOCS/roles-permissions.md" "Default deny" "Authorization defaults to deny"
check_contains "$DOCS/roles-permissions.md" "Conversation membership" "Conversation membership authorization is defined"
check_contains "$DOCS/roles-permissions.md" "Token secrecy" "Provider-token secrecy is specified"

# API contract.
check_contains "$DOCS/api-contract.md" "Base path:" "API base path is documented"
check_contains "$DOCS/api-contract.md" "/auth/register" "Registration endpoint is specified"
check_contains "$DOCS/api-contract.md" "/auth/login" "Login endpoint is specified"
check_contains "$DOCS/api-contract.md" "/users/me" "Current-user profile endpoint is specified"
check_contains "$DOCS/api-contract.md" "/conversations/:id/messages" "Message history endpoint is specified"
check_contains "$DOCS/api-contract.md" "401" "Unauthenticated response convention is documented"
check_contains "$DOCS/api-contract.md" "403" "Forbidden response convention is documented"
check_contains "$DOCS/api-contract.md" "409" "Conflict response convention is documented"
check_contains "$DOCS/api-contract.md" "requestId" "Request correlation ID is part of response envelope"
check_contains "$DOCS/api-contract.md" "Idempotency" "Idempotency/concurrency policy is documented"

# Realtime event contract.
for event in \
  "conversation:join" "message:send" "messages:delivered" "message:read" "typing:start" "typing:stop" \
  "message:new" "message:receipt" "presence:sync" "presence:changed" "conversation:typing" "conversation:unread"; do
  check_contains "$DOCS/socket-contract.md" "$event" "Socket.IO event documented: $event"
done
check_contains "$DOCS/socket-contract.md" "Connection and authentication" "Socket handshake authentication is specified"
check_contains "$DOCS/socket-contract.md" "The sender is acknowledged only after commit" "Messages must persist before success acknowledgement"
check_contains "$DOCS/socket-contract.md" "Authorize every event independently" "Every socket event requires server-side authorization"

# Data model and ERD coverage.
check_contains "$DOCS/data-model.md" "erDiagram" "ER diagram is included"
for entity in USERS SESSIONS SOCIAL_ACCOUNTS METRIC_SNAPSHOTS POSTS POST_TARGETS SCHEDULED_JOBS CONVERSATIONS CONVERSATION_MEMBERS MESSAGES MESSAGE_RECEIPTS NOTIFICATIONS; do
  check_regex "$DOCS/data-model.md" "^    $entity \\{" "ER diagram defines $entity"
done
check_contains "$DOCS/data-model.md" "Unique message idempotency key" "Message deduplication constraint is documented"
check_contains "$DOCS/data-model.md" "Deletion/retention" "Deletion/retention concerns are documented"
check_contains "$DOCS/data-model.md" "Do not implement this ERD as a migration" "Conceptual model is not misrepresented as an implemented schema"

# Use cases, risks and documentary integrity.
check_contains "$DOCS/architecture.mmd" "flowchart LR" "Architecture diagram source exists"
check_contains "$DOCS/architecture.mmd" "Hono HTTP API" "Architecture identifies Hono as HTTP framework"
check_contains "$DOCS/architecture.mmd" "Socket.IO realtime gateway" "Architecture identifies Socket.IO realtime gateway"
check_contains "$DOCS/architecture.mmd" "PostgreSQL" "Architecture identifies PostgreSQL"
check_contains "$DOCS/use-cases.mmd" "flowchart LR" "Use-case flowchart source exists"
for n in $(seq -w 1 16); do
  check_regex "$DOCS/risk-register.md" "^\\| R-$n \\|" "Risk entry R-$n exists"
done
check_contains "$DOCS/risk-register.md" "Proposed owner" "Risk ownership is assigned by role"
check_contains "$DOCS/README.md" "not proof that application features have been implemented" "Documentation distinguishes design from implementation"

printf '\n'
if [[ "$FAIL_COUNT" -gt 0 ]]; then
  printf 'Phase 1 design validation failed. Resolve the failures above.\n'
  exit 1
fi
printf 'All Phase 1 design-artifact checks passed. This is not a runtime feature test.\n'


[executed on device: prottoy-pc (e2d79a0a-6a9d-46e8-bde9-bb02e51fa3f3)]