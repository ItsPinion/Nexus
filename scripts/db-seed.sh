#!/usr/bin/env bash
set -Eeuo pipefail

cat <<'MESSAGE'
Nexus Phase 2 seed strategy: no demo rows are inserted.
The initial schema is intentionally left empty until Phase 3 defines password hashing,
account lifecycle, and safe authentication fixtures. This command is idempotent and non-destructive.
MESSAGE
