#!/usr/bin/env bash
set -Eeuo pipefail

cat <<'MESSAGE'
Nexus development seed strategy: no demo rows or default accounts are inserted.
Create accounts through the registration flow; do not ship shared/default credentials.
This command is intentionally empty, idempotent, and non-destructive.
MESSAGE
