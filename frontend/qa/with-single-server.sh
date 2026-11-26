#!/usr/bin/env bash
# One-server check: ONLY the API runs (port 8787) and it serves the built web app itself. usage: qa/with-single-server.sh <test.py>
set -u
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export DATABASE_PATH=${DATABASE_PATH:-/tmp/gdm-qa.sqlite} MPESA_SIM_DELAY_MS=800 NODE_NO_WARNINGS=1 STATIC_DIR="$ROOT/frontend/qa/dist" BASE_URL=http://localhost:8787
rm -f "$DATABASE_PATH"*
(cd "$ROOT/backend" && node scripts/migrate.ts >/dev/null && node scripts/seed.ts >/dev/null)
(cd "$ROOT/backend" && exec node src/server.ts >/tmp/api.log 2>&1) & API=$!
sleep 1.5
python3 "$@"; RC=$?
kill $API 2>/dev/null; wait 2>/dev/null; exit $RC
