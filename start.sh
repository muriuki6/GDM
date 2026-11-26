#!/usr/bin/env bash
# ONE SERVER: builds the web app, then the API serves both the website and /api on a single port.
#   ./start.sh            -> http://localhost:8787
#   PORT=3000 ./start.sh  -> http://localhost:3000
# (Use ./dev.sh instead when you want hot-reload while editing the frontend: that one uses two ports.)
set -e
cd "$(dirname "$0")"
[ -f backend/.env ] || cp backend/.env.example backend/.env
echo "→ building the web app…"
(cd frontend && { [ -d node_modules ] || pnpm install; } && pnpm build)
echo "→ preparing the database…"
(cd backend && npm run -s migrate)
# sample garments/vendors are for local demos only, never for production
[ "${NODE_ENV:-}" = "production" ] || (cd backend && npm run -s seed)
PORT="${PORT:-8787}"
echo "→ GDM is starting on http://localhost:${PORT}  (website + API on the same port)"
cd backend && PORT="$PORT" npm start
