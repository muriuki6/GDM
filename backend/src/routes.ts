import { timingSafeEqual } from 'node:crypto';
import { route, requireAuth, requireRole, created, csv, HttpError } from './http.ts';
import { config } from './config.ts';
import { one } from './db.ts';
import * as auth from './services/auth.ts';
import * as catalog from './services/catalog.ts';
import * as orders from './services/orders.ts';
import * as closet from './services/closet.ts';
import * as vendor from './services/vendor.ts';
import * as admin from './services/admin.ts';
import { estimateFit } from './services/fit.ts';
import * as payouts from './services/payouts.ts';
import * as recon from './services/reconcile.ts';
import { describeRules } from './rules.ts';
import { all } from './db.ts';
import { parseDarajaCallback, parseB2cResult, queryStk } from './drivers.ts';

let registered = false;
export function registerRoutes(): void {
  if (registered) return;
  registered = true;

  route('GET', '/api/health', () => ({ ok: true, time: new Date().toISOString(), db: one('SELECT 1 AS x')?.x === 1 }));

  // ---- auth
  route('POST', '/api/auth/otp/request', (c) => auth.requestOtp(c.body.phone, c.ip));
  route('POST', '/api/auth/verify', (c) => auth.verifyOtp(c.body));
  route('GET', '/api/me', (c) => auth.me(requireAuth(c).id));

  // ---- catalog (public)
  route('GET', '/api/products', (c) => catalog.listProducts(c.query));
  route('GET', '/api/categories', () => catalog.listCategories());
  route('GET', '/api/products/:id', (c) => catalog.getProduct(c.params.id, c.user));
  route('GET', '/api/products/:id/passport', (c) => catalog.passport(c.params.id));
  route('POST', '/api/fit', (c) => estimateFit(c.body));

  // ---- orders & payments
  route('POST', '/api/orders', (c) => created(orders.createOrder(requireAuth(c), c.body)), { idempotent: true });
  route('GET', '/api/orders', (c) => orders.listMyOrders(requireAuth(c)));
  route('GET', '/api/orders/:id', (c) => orders.getOrder(requireAuth(c), c.params.id));
  route('POST', '/api/orders/:id/pay', (c) => orders.startPayment(requireAuth(c), c.params.id, c.body), { idempotent: true });
  route('GET', '/api/orders/:id/payment', (c) => orders.paymentStatus(requireAuth(c), c.params.id));
  route('POST', '/api/orders/:id/confirm', (c) => orders.confirmOrder(requireAuth(c), c.params.id));
  route('POST', '/api/orders/:id/dispute', (c) => orders.disputeOrder(requireAuth(c), c.params.id, c.body));
  route('PATCH', '/api/orders/:id/status', (c) => orders.advanceOrder(requireRole(c, 'vendor', 'admin'), c.params.id, c.body));

  // ---- Safaricom webhooks. Daraja does not sign callbacks, so we (1) put a secret in the URL, (2) optionally pin source IPs,
  // and (3) for STK success, confirm with Safaricom (STK query) before crediting anything.
  const webhookGuard = (c: any) => {
    const expected = Buffer.from(config.mpesa.callbackSecret), given = Buffer.from(c.params.secret);
    if (config.mpesa.driver !== 'daraja' || !expected.length || expected.length !== given.length || !timingSafeEqual(expected, given)) throw new HttpError(404, 'not_found', 'Route not found');
    const allow = config.mpesa.callbackIpAllowlist;
    const ip = String(c.req.headers['x-forwarded-for'] ?? c.ip).split(',')[0].trim().replace('::ffff:', '');
    if (allow.length && !allow.includes(ip)) throw new HttpError(404, 'not_found', 'Route not found');
  };
  route('POST', '/api/payments/mpesa/callback/:secret', async (c) => {
    webhookGuard(c);
    const r = parseDarajaCallback(c.body);
    if (r) {
      if (r.success) {
        try { if ((await queryStk(r.checkoutRequestId)).state !== 'success') { console.warn(JSON.stringify({ level: 'warn', msg: 'callback_not_confirmed_by_query', id: r.checkoutRequestId })); return { ResultCode: 0, ResultDesc: 'Accepted' }; } }
        catch { return { ResultCode: 0, ResultDesc: 'Accepted' }; } // cannot confirm now: the reconciliation job will settle it
      }
      orders.handleStkResult(r);
    }
    return { ResultCode: 0, ResultDesc: 'Accepted' };
  });
  route('POST', '/api/payments/mpesa/b2c/result/:secret', (c) => { webhookGuard(c); const r = parseB2cResult(c.body); if (r) payouts.handleB2cResult(r); return { ResultCode: 0, ResultDesc: 'Accepted' }; });
  route('POST', '/api/payments/mpesa/b2c/timeout/:secret', (c) => { webhookGuard(c); console.warn(JSON.stringify({ level: 'warn', msg: 'b2c_timeout', body: c.body?.Result?.OriginatorConversationID })); return { ResultCode: 0, ResultDesc: 'Accepted' }; });

  // ---- public: business rules + aggregate impact (never invented)
  route('GET', '/api/rules', () => describeRules());
  route('GET', '/api/impact', () => admin.publicImpact());

  // ---- sustainable closet / eco-points
  route('GET', '/api/closet', (c) => closet.listCloset(requireAuth(c)));
  route('POST', '/api/closet/:id/return', (c) => closet.returnItem(requireAuth(c), c.params.id, c.body));
  route('GET', '/api/points', (c) => closet.pointsHistory(requireAuth(c)));

  // ---- vendor
  route('GET', '/api/vendor/summary', (c) => vendor.vendorSummary(requireRole(c, 'vendor')));
  route('GET', '/api/vendor/products', (c) => vendor.vendorProducts(requireRole(c, 'vendor')));
  route('POST', '/api/vendor/products', (c) => created(catalog.createListing(requireRole(c, 'vendor').id, c.body)));
  route('GET', '/api/vendor/orders', (c) => vendor.vendorOrders(requireRole(c, 'vendor')));
  route('GET', '/api/vendor/ledger', (c) => vendor.vendorLedger(requireRole(c, 'vendor')));
  route('GET', '/api/vendor/payouts', (c) => payouts.listPayouts(requireRole(c, 'vendor'), null));
  route('POST', '/api/vendor/payouts', (c) => created(payouts.requestVendorPayout(requireRole(c, 'vendor'), c.body)), { idempotent: true });
  route('GET', '/api/vendor/ledger/export', (c) => csv(vendor.ledgerCsv(requireRole(c, 'vendor')), 'gdm-ledger.csv'));

  // ---- admin / QC hub
  route('GET', '/api/admin/overview', (c) => { requireRole(c, 'admin'); return admin.overview(); });
  route('GET', '/api/admin/qc', (c) => { requireRole(c, 'admin'); return admin.qcItems(); });
  route('POST', '/api/admin/products/:id/review', (c) => { requireRole(c, 'admin'); return catalog.reviewListing(c.params.id, c.body); });
  route('GET', '/api/admin/orders', (c) => { requireRole(c, 'admin'); return admin.listOrders(c.query); });
  route('POST', '/api/admin/orders/:id/resolve', (c) => orders.resolveDispute(requireRole(c, 'admin'), c.params.id, c.body));
  route('GET', '/api/admin/payouts', (c) => payouts.listPayouts(requireRole(c, 'admin'), c.query.get('status')));
  route('POST', '/api/admin/payouts/:id/approve', (c) => payouts.approvePayout(requireRole(c, 'admin'), c.params.id));
  route('POST', '/api/admin/payouts/:id/reject', (c) => payouts.rejectPayout(requireRole(c, 'admin'), c.params.id, c.body));
  route('POST', '/api/admin/payouts/:id/retry', (c) => payouts.retryPayout(requireRole(c, 'admin'), c.params.id));
  route('GET', '/api/admin/reconciliation', (c) => { requireRole(c, 'admin'); return recon.reconciliationReport(); });
  route('POST', '/api/admin/reconciliation/run', async (c) => { requireRole(c, 'admin'); const resolved = await recon.reconcilePendingPayments(); return { resolved, report: recon.reconciliationReport() }; });
  route('POST', '/api/admin/orders/:id/reverse-payment', (c) => recon.reversePayment(requireRole(c, 'admin'), c.params.id, c.body));
  route('GET', '/api/admin/rules', (c) => { requireRole(c, 'admin'); return describeRules(); });
  route('PATCH', '/api/admin/vendors/:id', (c) => { requireRole(c, 'admin'); return admin.updateVendor(c.params.id, c.body); });
}
