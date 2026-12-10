#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export E2E_EVIDENCE_PATH="${E2E_EVIDENCE_PATH:-$ROOT/docs/evidence/phase-12-e2e-results.log}"
export ARCHIVE_PHASE11_E2E_LOG=1
exec bash "$ROOT/scripts/test-phase-11-e2e.sh"
