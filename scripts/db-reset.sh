#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

EXPECTED_CONFIRMATION="DELETE_LOCAL_NEXUS_DATA"
if [[ "${NEXUS_DB_RESET_CONFIRM:-}" != "$EXPECTED_CONFIRMATION" ]]; then
  echo "Refusing to reset the database: explicit confirmation is required." >&2
  echo "To delete this local Compose project's database volume, run:" >&2
  echo "NEXUS_DB_RESET_CONFIRM=$EXPECTED_CONFIRMATION corepack pnpm db:reset" >&2
  exit 2
fi

DB_ENV="$ROOT/packages/db/.env"
API_ENV="$ROOT/apps/api/.env"
if [[ ! -f "$DB_ENV" ]]; then
  echo "Refusing to reset: packages/db/.env is missing." >&2
  exit 2
fi

if grep -Eiq '^(NEXUS_ENV|APP_ENV|NODE_ENV)=production$' "$DB_ENV" "$API_ENV" 2>/dev/null; then
  echo "Refusing to reset: a production environment marker was found." >&2
  exit 3
fi

if ! grep -q '^NEXUS_ENV=development$' "$DB_ENV"; then
  echo "Refusing to reset: NEXUS_ENV must be explicitly set to development." >&2
  exit 3
fi

SERVICES="$(docker compose --env-file "$DB_ENV" -p nexus config --services)"
if [[ "$SERVICES" != "db" ]]; then
  echo "Refusing to reset: expected only the Nexus db Compose service." >&2
  exit 4
fi

echo "Removing the local Nexus Compose project and its database volume."
docker compose --env-file "$DB_ENV" -p nexus down --volumes --remove-orphans
