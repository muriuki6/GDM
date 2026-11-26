#!/usr/bin/env bash
# usage: qa/with-servers.sh <python-test.py>   (fresh seeded DB, API :8787, web :5173)
set -u
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export DATABASE_PATH=${DATABASE_PATH:-/tmp/gdm-qa.sqlite} MPESA_SIM_DELAY_MS=${MPESA_SIM_DELAY_MS:-800} NODE_NO_WARNINGS=1
[ "${KEEP_DB:-0}" = "1" ] || rm -f "$DATABASE_PATH"*
(cd "$ROOT/backend" && node scripts/migrate.ts >/dev/null && node scripts/seed.ts >/dev/null)
(cd "$ROOT/backend" && exec node src/server.ts >/tmp/api.log 2>&1) & API=$!
(cd "$ROOT/frontend/qa" && exec node server.mjs >/tmp/web.log 2>&1) & WEB=$!
sleep 1.5
python3 "$@"; RC=$?
kill $API $WEB 2>/dev/null; wait 2>/dev/null
exit $RC
