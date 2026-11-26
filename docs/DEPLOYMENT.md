# Deployment requirements

## Runtime
- Node >= 22.18 (API uses built-in `node:sqlite`; no npm packages). Frontend: pnpm, Vite (`pnpm install && pnpm build`).
- **Database:** SQLite (WAL) on a persistent disk, single API instance. For multiple instances or higher scale, port `backend/src/db.ts` + `migrations/` to PostgreSQL. Rate limiting is also in-memory (move to Redis with the DB).
- Back up `DATABASE_PATH` (and its `-wal` file) regularly. Run `npm run migrate` on every deploy (the server also migrates on boot).
- **Single server (recommended):** run `pnpm build` in `frontend/`, then start the API; it serves the web app and `/api` on one port (`STATIC_DIR`, default `frontend/dist`). Put HTTPS (nginx/Caddy) in front of that one port. `CORS_ORIGINS` is then irrelevant for the site itself. Hashed assets under `/assets` are cached for a year; `index.html` is never cached.

## Required production configuration (the API refuses to boot otherwise)
| Variable | Notes |
|---|---|
| `NODE_ENV=production` | disables simulators and dev OTP echo |
| `JWT_SECRET` | >= 32 random chars (`openssl rand -hex 32`) |
| `SMS_DRIVER=africastalking`, `AT_USERNAME`, `AT_API_KEY`, `AT_SENDER_ID` | OTP delivery. Sender ID must be approved by AT/Safaricom |
| `MPESA_DRIVER=daraja`, `MPESA_ENV=production`, `MPESA_CONSUMER_KEY/SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY` | STK push |
| `MPESA_CALLBACK_SECRET` | >= 24 random chars; becomes part of the callback URLs |
| `PUBLIC_BASE_URL` | public https URL Safaricom can reach |
| `MPESA_B2C_SHORTCODE`, `MPESA_B2C_INITIATOR`, `MPESA_B2C_PASSWORD`, `MPESA_CERT_PATH` | B2C payouts/refunds; cert = Safaricom public certificate (PEM) |
| `MPESA_CALLBACK_IPS` (optional) | pin webhook source IPs to Safaricom's published list |
| `APPROVED_RULES` / `ACK_UNAPPROVED_RULES` | see BUSINESS_RULES.md |
| `CORS_ORIGINS` | never `*` |

Register with Safaricom Daraja: C2B STK callback `POST {PUBLIC_BASE_URL}/api/payments/mpesa/callback/{MPESA_CALLBACK_SECRET}`, B2C result `.../api/payments/mpesa/b2c/result/{secret}`, timeout `.../b2c/timeout/{secret}`.
Create the first admin: `npm run create-admin -- 07XXXXXXXX "Name"` (admins cannot self-register). Do **not** run `npm run seed` in production.

## Must be completed against the real services before go-live (cannot be tested offline)
1. Daraja sandbox then production: STK push, callback, STK query, B2C request/result, with Safaricom's real field names and the B2C API version (`MPESA_B2C_PATH`, default `/mpesa/b2c/v3/paymentrequest`).
2. Africa's Talking: real OTP delivery on Safaricom/Airtel numbers; check delivery reports and sender-ID approval.
3. Load test the reservation/payment path; set up log shipping (JSON logs on stdout) and alerting on `level:error`, failed payouts and the reconciliation report (`GET /api/admin/reconciliation`).
4. Legal: terms/privacy text, data-protection registration (Kenya DPA), KEBS claims shown in UI.
