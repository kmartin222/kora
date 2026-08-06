#!/usr/bin/env bash
# Regenerates src/types/database.ts from a fully-migrated database, the same
# way `supabase gen types typescript` introspects a live project. Not a
# product script — for local dev only.
#
# Usage: ./supabase/local-dev/regenerate-types.sh <psql-connection-args...>
# Example against the local test DB used to verify this schema:
#   ./supabase/local-dev/regenerate-types.sh -h localhost -U postgres -d fleetguard_test
set -euo pipefail
cd "$(dirname "$0")"

TMP_TABLES=$(mktemp)
TMP_ENUMS=$(mktemp)
trap 'rm -f "$TMP_TABLES" "$TMP_ENUMS"' EXIT

psql "$@" -t -A -f gen_types.sql > "$TMP_TABLES"
psql "$@" -t -A -f gen_enums.sql > "$TMP_ENUMS"

node emit_types.mjs "$TMP_TABLES" "$TMP_ENUMS" ../../src/types/database.ts
echo "Wrote src/types/database.ts"
