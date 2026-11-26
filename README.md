# GDM: Gikomba Digital Marketplace

Monorepo: `frontend/` (the original Figma Make React app, UI preserved) + `backend/` (new API).

## Run it as ONE server (website + API on the same port)
```bash
./start.sh          # builds the frontend, then serves everything at http://localhost:8787
```
The API serves the built web app itself (from `frontend/dist`, or `STATIC_DIR`), with the same origin for pages and `/api`: no second localhost, no proxy, no CORS. Use `./dev.sh` only when you want hot-reload while editing the frontend (that mode uses two ports: 8787 API, 5173 Vite).

## Run locally (shortcut: `./dev.sh` starts everything)
```bash
# 1. API  (Node >= 22.18, no npm install needed: zero runtime dependencies)
cd backend
cp .env.example .env            # dev defaults work as-is
npm run migrate && npm run seed # creates SQLite DB + the prototype's 22 sample garments / 4 sample vendors
npm start                       # http://localhost:8787
npm test                        # 5 integration tests

# 2. Web app
cd ../frontend
pnpm install && pnpm dev        # http://localhost:5173  (Vite proxies /api -> :8787)
```
Dev OTP: with `SMS_DRIVER=console` the 6-digit code is printed in the API log **and shown in the sign-in screen**. Test vendor login: `0700000101` (Jane, seeded). Create an ops admin: `npm run create-admin -- 0712345678 "Your Name"`.
Dev M-Pesa: `MPESA_DRIVER=simulator` auto-approves after ~1.5s; pay from `254700000000` to simulate a decline.

## Docs
- `docs/BUSINESS_RULES.md`: which rules are confirmed by the spec vs. assumptions (all configurable, exposed at `/api/rules`)
- `docs/DEPLOYMENT.md`: production configuration, Daraja/Africa's Talking setup, go-live checklist
- `docs/QA.md`: what was tested and how, results, bugs fixed, outstanding issues

## Status
All eight originally connected screens plus Order Confirmation, Return flow + Return Success, Vendor listings/dispatch/withdrawals, Admin deliveries/disputes/payouts/reconciliation, Eco-Points redemption and the Fit estimator are wired to the API. The UI is responsive from phone to desktop.
Payments: STK push, webhook verification (secret + optional IP pin + STK-query confirmation), idempotency keys, reconciliation, reversal handling, B2C payouts and refunds are implemented and tested against **mocked** Daraja; they must be run against Safaricom's sandbox before launch.

## Run the QA harness
`cd frontend/qa && node build.mjs && ./with-servers.sh e2e_buyer.py phone` (see docs/QA.md; QA-only tooling, uses stubs for icons/charts).
