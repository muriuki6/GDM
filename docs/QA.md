# QA report

## How it was verified
- **Backend:** `cd backend && npm test`: 17 integration tests (real HTTP server, in-memory SQLite; Daraja and Africa's Talking exercised against *mocked* HTTP; persistence test restarts a real server on a file DB).
- **Frontend + backend together, in a real browser (Chromium via Playwright):** the actual frontend source is bundled with esbuild and Tailwind v4 and served against the real API (`frontend/qa/`, QA tooling only, not part of the product build). Run: `cd frontend/qa && node build.mjs && ./with-servers.sh e2e_buyer.py phone|tablet|desktop`, `./with-servers.sh e2e_roles.py`, `./with-servers.sh responsive.py`.
  - The QA bundle stubs three packages that were not installable offline: **lucide-react (icons render as circles), recharts (charts are empty boxes), qrcode.react**, plus three Radix primitives (slot/progress/tabs). Icons, charts and QR codes were therefore **not** visually verified, and stock photos (Unsplash) do not load offline.
  - Type-checking (`tsc`) was **not** possible (no `@types/react` offline). Run `pnpm install && pnpm build` and `tsc --noEmit` on your machine first.

## One-server mode
Verified with only the API running on :8787 serving the built app: desktop, tablet and phone purchase journeys pass; SPA routes fall back to index.html; `/api/*` is never shadowed (JSON 404); missing assets return 404; path traversal blocked (unit test).

## Results
| Area | Result |
|---|---|
| Frontend compiles/bundles (all imports resolve) | Pass (esbuild); full type-check pending |
| Buyer journey: browse, fit estimate, guest -> OTP sign-up, M-Pesa STK (simulator), order confirmation, tracking | Pass at phone (390), tablet (820) and desktop (1920) |
| Eco-Points redemption at checkout (UI) | Pass |
| Return request + return success (UI), points credited | Pass |
| Vendor: dispatch, new listing -> hidden until QC, withdrawal API/UI | Pass (withdrawal UI not browser-driven; API fully tested) |
| Admin: QC approve, mark delivered, dispute -> refund (B2C), payouts, finance/reconciliation | Pass |
| Roles/permissions matrix (guest/buyer/vendor/admin on 12 endpoints, order isolation, admin cannot buy) | Pass (API) |
| Inventory reservation, 15-min expiry, restore of points, concurrent buyers (exactly one wins) | Pass (API) |
| Payment/escrow consistency, ledger, duplicate/late/mismatched webhooks, lost-webhook reconciliation, reversals | Pass (API, mocked Daraja) |
| DB persistence + migrations (restart on file DB) | Pass |
| Responsive: no page-level horizontal overflow at 390 / 820 / 1280 / 1920 | Pass |

## Bugs found and fixed during QA
OTP lockout counter was rolled back (no brute-force protection); confirmation screen blank after payment because the sold item left the catalog; admins could not reach the Admin screen (and vendors saw an admin shortcut); Dashboard, product page, confirmation, return and impact screens showed invented numbers (names, points, water/CO2, partners, revenue claims); "AI" and "Flutter/Entra ID" claims that did not match the implementation.

## Responsive design
- **Phone (< 768px): the original mobile design, unchanged** (phone frame, bottom navigation).
- **Tablet (768-1023px): the same mobile design covering the full screen**: full-width frame, bottom bar and buy bar; 3-column shop grid; two-column product page and dashboard. Only data and logic were wired to the API. One visible addition: an account button next to the bell on the Dashboard (the original had no way to sign in or out).
- **Desktop (>= 1024px): a new, purpose-built experience** (`frontend/src/app/desktop/`): full-width header with search, EcoPoints chip and account menu; hero home page; category tiles; filterable shop with sidebar; product page with gallery and sticky purchase card; footer. Other flows (return, tracking, confirmation, seller, admin) reuse the shared screens inside a centred panel.
- Verified: no horizontal overflow at 1280 / 1440 / 1920 on home, shop, product, Eco-Loop, tracking and admin; full buyer journey passes at 390, 820 and 1440.
- No Figma reference exists for desktop; it is new design work and needs your review.

## Outstanding issues
1. Real-service verification (Daraja STK/B2C, Africa's Talking) not possible offline; see DEPLOYMENT.md.
2. Type-check, real icons/charts/QR, and a visual pass on real devices.
3. Unreachable legacy prototype components still contain mock data and are not used by the app: `HomePage`, `ProductDetailPage`, `SustainableCloset`, `VendorDashboard`, `ImpactVision` (the Impact screen is still mostly prototype copy/figures: review before launch), `DigitalProductPassport` (check the data it shows).
4. Remaining prototype copy to review: "help@gdm.co.ke", SDG/marketing claims, "Nairobi River" mission text, Landing-page stats ("2M+ livelihoods", "180K+ verified items", "Ksh 200 avg price").
5. Buyer order list, vendor product editing/withdrawing, photo upload (listings take an image URL), points history screen, notifications, courier tracking.
6. SQLite single instance; in-memory rate limiter.
7. Business rules still assumptions: see BUSINESS_RULES.md.
