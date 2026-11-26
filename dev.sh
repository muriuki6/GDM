#!/usr/bin/env bash
# One command to run GDM locally: API on :8787 + web app on :5173.  usage: ./dev.sh
set -e
cd "$(dirname "$0")"
[ -f backend/.env ] || cp backend/.env.example backend/.env
(cd backend && npm run -s migrate && npm run -s seed)
(cd backend && npm start) &
API=$!
trap 'kill $API 2>/dev/null' EXIT
sleep 1
curl -fsS http://localhost:8787/api/health >/dev/null && echo "API OK -> http://localhost:8787/api/health" || { echo "API did not start"; exit 1; }
cd frontend && { [ -d node_modules ] || pnpm install; } && pnpm dev
