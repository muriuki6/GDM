import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { readFileSync } from 'node:fs';

process.env.NODE_ENV = 'test';
process.env.MPESA_SIM_DELAY_MS = '30';
const { openDb, migrate, run, one } = await import('../src/db.ts');
const { createApp } = await import('../src/http.ts');
const { registerRoutes } = await import('../src/routes.ts');
const { sentSms } = await import('../src/drivers.ts');
const { releaseDueEscrow, expirePendingOrders } = await import('../src/services/orders.ts');
const { resetRateLimits } = await import('../src/security.ts');
const { config } = await import('../src/config.ts');

let server: Server, base = '';
const api = async (method: string, path: string, body?: unknown, token?: string) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json: any; try { json = JSON.parse(text); } catch { json = text; }
  return { status: r.status, json };
};
async function login(phone: string, extra: Record<string, unknown> = {}) {
  const req = await api('POST', '/api/auth/otp/request', { phone });
  assert.equal(req.status, 200);
  const code = sentSms.at(-1)!.message.match(/\d{6}/)![0];
  const v = await api('POST', '/api/auth/verify', { phone, code, ...extra });
  assert.equal(v.status, 200, JSON.stringify(v.json));
  return v.json as { token: string; user: any };
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

before(async () => {
  openDb(':memory:'); migrate(); registerRoutes();
  // seed
  run("INSERT INTO users (id, phone, name, role) VALUES ('v1','254700000101','Jane','vendor')");
  run("INSERT INTO vendors (user_id, business_name, kebs_verified) VALUES ('v1','Wanjiru Traders',1)");
  const products = JSON.parse(readFileSync(new URL('../seed/products.json', import.meta.url), 'utf8'));
  for (const p of products) run(`INSERT INTO products (id, vendor_id, name, category, price, image, grade, service_life_months, is_eco_certified, fabric_type, origin, importer_id, kebs_certified, measurements, defects, transparency_score, status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'active')`,
    p.id, 'v1', p.name, p.category, p.price, p.image, p.grade, p.serviceLife, p.isEcoCertified ? 1 : 0, p.fabricType, p.origin, p.importerId, p.kebsCertified ? 1 : 0, JSON.stringify(p.measurements), JSON.stringify(p.defects), p.transparencyScore);
  run("INSERT INTO users (id, phone, name, role) VALUES ('admin1','254711000001','Ops Admin','admin')");
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
});
after(() => server.close());

test('catalog: list, filter, search, detail, passport', async () => {
  const all = await api('GET', '/api/products');
  assert.equal(all.json.total, 22);
  assert.equal((await api('GET', '/api/products?category=Denim')).json.items.every((p: any) => p.category === 'Denim'), true);
  assert.ok((await api('GET', '/api/products?q=jacket')).json.items.length > 0);
  assert.equal((await api('GET', '/api/products?q=_')).json.total, 0, 'LIKE wildcards are escaped');
  assert.equal((await api('GET', '/api/products?grade=Z')).status, 400);
  const d = await api('GET', '/api/products/prod-001');
  assert.equal(d.json.name, 'Vintage Denim Jacket');
  assert.equal(d.json.serviceLife, 18);
  assert.equal((await api('GET', '/api/products/prod-001/passport')).json.originBale, 'UK Bale #2847');
  assert.equal((await api('GET', '/api/products/nope')).status, 404);
});

test('auth: OTP flow, registration rules, brute-force lock, admin cannot self-register', async () => {
  assert.equal((await api('POST', '/api/auth/otp/request', { phone: '12345' })).status, 400);
  const buyer = await login('0712 345 678', { name: 'Amina Otieno', role: 'buyer' });
  assert.equal(buyer.user.phone, '254712345678');
  assert.equal((await api('GET', '/api/me', undefined, buyer.token)).json.name, 'Amina Otieno');
  assert.equal((await api('GET', '/api/me')).status, 401);
  assert.equal((await api('GET', '/api/me', undefined, buyer.token + 'x')).status, 401);
  // existing user logs in without name/role
  assert.equal((await login('254712345678')).user.id, buyer.user.id);
  // role escalation attempt
  await api('POST', '/api/auth/otp/request', { phone: '254722000111' });
  const code = sentSms.at(-1)!.message.match(/\d{6}/)![0];
  assert.equal((await api('POST', '/api/auth/verify', { phone: '254722000111', code, name: 'Eve', role: 'admin' })).status, 400);
  // wrong code x5 locks the code
  await api('POST', '/api/auth/otp/request', { phone: '254733000222' });
  for (let i = 0; i < 5; i++) assert.equal((await api('POST', '/api/auth/verify', { phone: '254733000222', code: '000000', name: 'X Y', role: 'buyer' })).status, 401);
  const real = sentSms.at(-1)!.message.match(/\d{6}/)![0];
  assert.equal((await api('POST', '/api/auth/verify', { phone: '254733000222', code: real, name: 'X Y', role: 'buyer' })).json.error.code, 'otp_locked');
  resetRateLimits();
});

test('full escrow lifecycle: order -> M-Pesa -> deliver -> confirm -> release -> ledger; closet + points loop', async () => {
  const buyer = await login('254712345678');
  const vendor = await login('254700000101');
  assert.equal(vendor.user.role, 'vendor');
  const admin = await login('254711000001');

  // protections
  assert.equal((await api('POST', '/api/orders', { productId: 'prod-001' })).status, 401);
  assert.equal((await api('POST', '/api/orders', { productId: 'prod-001' }, vendor.token)).json.error.code, 'own_listing');

  const o = await api('POST', '/api/orders', { productId: 'prod-001' }, buyer.token);
  assert.equal(o.status, 201);
  assert.equal(o.json.price, 850);
  assert.equal(o.json.commission, 85, '10% commission');
  assert.equal(o.json.vendorAmount, 765);
  assert.equal(o.json.status, 'pending_payment');
  // item is reserved: nobody else can buy it
  assert.equal((await api('POST', '/api/orders', { productId: 'prod-001' }, buyer.token)).status, 409);
  assert.equal((await api('GET', '/api/products?q=Vintage Denim Jacket')).json.total, 0);

  // another user cannot see/pay this order
  const stranger = await login('254733000222', { name: 'Stranger Danger', role: 'buyer' });
  assert.equal((await api('GET', `/api/orders/${o.json.id}`, undefined, stranger.token)).status, 404);
  assert.equal((await api('POST', `/api/orders/${o.json.id}/pay`, { phone: '0712345678' }, stranger.token)).status, 404);

  // pay (simulator STK push)
  assert.equal((await api('POST', `/api/orders/${o.json.id}/pay`, { phone: 'abc' }, buyer.token)).status, 400);
  const pay = await api('POST', `/api/orders/${o.json.id}/pay`, { phone: '0712345678' }, buyer.token);
  assert.equal(pay.json.status, 'pending');
  await sleep(150);
  const st = await api('GET', `/api/orders/${o.json.id}/payment`, undefined, buyer.token);
  assert.equal(st.json.paymentStatus, 'success');
  assert.equal(st.json.orderStatus, 'in_escrow');
  assert.match(st.json.receipt, /^SIM/);

  // vendor summary: money is held, not paid out
  let sum = (await api('GET', '/api/vendor/summary', undefined, vendor.token)).json;
  assert.equal(sum.totalSales, 850); assert.equal(sum.escrowPending, 765); assert.equal(sum.availableBalance, 0);

  // fulfilment permissions
  assert.equal((await api('PATCH', `/api/orders/${o.json.id}/status`, { status: 'delivered' }, vendor.token)).status, 403, 'vendor cannot mark delivered');
  assert.equal((await api('PATCH', `/api/orders/${o.json.id}/status`, { status: 'dispatched' }, buyer.token)).status, 403);
  assert.equal((await api('PATCH', `/api/orders/${o.json.id}/status`, { status: 'dispatched' }, vendor.token)).json.status, 'dispatched');
  assert.equal((await api('POST', `/api/orders/${o.json.id}/confirm`, {}, buyer.token)).status, 409, 'cannot confirm before delivery');
  assert.equal((await api('PATCH', `/api/orders/${o.json.id}/status`, { status: 'delivered' }, admin.token)).json.status, 'delivered');

  config.returnWindowRatio = 0.25; // exercise the optional restriction (default is spec-literal: returnable any time)
  // delivery creates the closet item with service life = 18 months
  const closet = (await api('GET', '/api/closet', undefined, buyer.token)).json;
  assert.equal(closet.items.length, 1);
  assert.ok(closet.items[0].daysRemaining > 500);
  assert.equal(closet.items[0].returnEligible, false);

  // confirm -> 24h hold, then release
  const conf = await api('POST', `/api/orders/${o.json.id}/confirm`, {}, buyer.token);
  assert.equal(conf.json.status, 'confirmed');
  assert.equal(releaseDueEscrow(), 0, 'not released before 24h');
  run("UPDATE orders SET release_at = ? WHERE id = ?", new Date(Date.now() - 1000).toISOString(), o.json.id);
  assert.equal(releaseDueEscrow(), 1);
  sum = (await api('GET', '/api/vendor/summary', undefined, vendor.token)).json;
  assert.equal(sum.escrowPending, 0); assert.equal(sum.availableBalance, 765); assert.equal(sum.commissionPaid, 85);
  const ledger = (await api('GET', '/api/vendor/ledger', undefined, vendor.token)).json;
  assert.deepEqual(ledger.map((l: any) => l.kind).sort(), ['commission', 'escrow_release', 'sale']);
  const csvRes = await fetch(base + '/api/vendor/ledger/export', { headers: { Authorization: `Bearer ${vendor.token}` } });
  assert.match(await csvRes.text(), /Total sales \(KES\),850/);

  // admin overview reflects real money
  const ov = (await api('GET', '/api/admin/overview', undefined, admin.token)).json;
  assert.equal(ov.gmv, 850); assert.equal(ov.commissionEarned, 85);
  assert.equal((await api('GET', '/api/admin/overview', undefined, buyer.token)).status, 403);

  // circular loop: not returnable yet, then time-travel to near expiry and return for points
  const item = closet.items[0];
  assert.equal((await api('POST', `/api/closet/${item.id}/return`, {}, buyer.token)).json.error.code, 'not_yet_eligible');
  run('UPDATE closet_items SET acquired_at = ?, service_life_end = ? WHERE id = ?', new Date(Date.now() - 540 * 86400000).toISOString(), new Date(Date.now() + 5 * 86400000).toISOString(), item.id);
  const ret = await api('POST', `/api/closet/${item.id}/return`, { collectionPoint: 'GDM Hub, Gikomba' }, buyer.token);
  assert.equal(ret.json.pointsEarned, 383, '850*0.5=425 gross, 10% fee 42 => 383');
  assert.equal((await api('POST', `/api/closet/${item.id}/return`, {}, buyer.token)).status, 409, 'no double claim');
  assert.equal((await api('GET', '/api/me', undefined, buyer.token)).json.pointsBalance, 383);
  assert.ok((await api('GET', '/api/admin/overview', undefined, admin.token)).json.impact.wasteDivertedKg > 0);

  // redeem points at next checkout: pay only the difference
  const o2 = await api('POST', '/api/orders', { productId: 'prod-002', redeemPoints: 300 }, buyer.token);
  assert.equal(o2.json.pointsRedeemed, 300); assert.equal(o2.json.amountDue, 350);
  assert.equal((await api('GET', '/api/me', undefined, buyer.token)).json.pointsBalance, 83);
  // let it lapse: points restored and item returned to the shop
  run("UPDATE orders SET expires_at = ? WHERE id = ?", new Date(Date.now() - 600000).toISOString(), o2.json.id);
  assert.equal(expirePendingOrders(), 1);
  assert.equal((await api('GET', '/api/me', undefined, buyer.token)).json.pointsBalance, 383);
  assert.equal((await api('GET', '/api/products/prod-002')).json.status, 'active');
  config.returnWindowRatio = 1;
  assert.equal(config.returnWindowRatio, 1);
});

test('payments: declined STK leaves item reserved but unpaid; callback secret enforced; dispute->refund path', async () => {
  const buyer = await login('254744000333', { name: 'Brian Kip', role: 'buyer' });
  const admin = await login('254711000001');
  const o = await api('POST', '/api/orders', { productId: 'prod-003' }, buyer.token);
  await api('POST', `/api/orders/${o.json.id}/pay`, { phone: '254700000000' }, buyer.token); // simulator: insufficient funds
  await sleep(120);
  const st = (await api('GET', `/api/orders/${o.json.id}/payment`, undefined, buyer.token)).json;
  assert.equal(st.paymentStatus, 'failed'); assert.equal(st.orderStatus, 'pending_payment');
  // forged webhook is rejected (simulator mode has no public callback)
  assert.equal((await api('POST', '/api/payments/mpesa/callback/guess', { Body: { stkCallback: { CheckoutRequestID: 'x', ResultCode: 0 } } })).status, 404);
  // retry succeeds
  await sleep(1); run("UPDATE payments SET created_at = '2000-01-01T00:00:00.000Z'");
  await api('POST', `/api/orders/${o.json.id}/pay`, { phone: '0744000333' }, buyer.token);
  await sleep(120);
  assert.equal((await api('GET', `/api/orders/${o.json.id}`, undefined, buyer.token)).json.status, 'in_escrow');
  await api('PATCH', `/api/orders/${o.json.id}/status`, { status: 'delivered' }, admin.token);
  assert.equal((await api('POST', `/api/orders/${o.json.id}/dispute`, { reason: 'x' }, buyer.token)).status, 400);
  assert.equal((await api('POST', `/api/orders/${o.json.id}/dispute`, { reason: 'Stain not shown in photos' }, buyer.token)).json.status, 'disputed');
  assert.equal((await api('POST', `/api/admin/orders/${o.json.id}/resolve`, { resolution: 'refund' }, buyer.token)).status, 403);
  const res = await api('POST', `/api/admin/orders/${o.json.id}/resolve`, { resolution: 'refund' }, admin.token);
  assert.equal(res.json.status, 'refunded');
  assert.match(res.json.events.at(-1).note, /queued to the paying M-Pesa number/);
  const sum = (await api('GET', '/api/vendor/summary', undefined, (await login('254700000101')).token)).json;
  assert.equal(sum.openDisputes >= 1, true);
});

test('vendor listing -> QC approval -> visible; fit estimator; validation', async () => {
  const vendor = await login('254700000101');
  const buyer = await login('254744000333');
  assert.equal((await api('POST', '/api/vendor/products', { name: 'x' }, buyer.token)).status, 403);
  const listing = await api('POST', '/api/vendor/products', { name: 'Kitenge Dress', category: 'Dresses', price: 700, image: 'https://example.com/a.jpg', grade: 'A', serviceLife: 12, fabricType: 'Cotton', origin: 'UK Bale #1', importerId: 'IMP-1', measurements: { chest: 90, length: 100 } }, vendor.token);
  assert.equal(listing.status, 201); assert.equal(listing.json.status, 'pending_qc');
  assert.equal((await api('GET', `/api/products/${listing.json.id}`)).status, 404, 'hidden from public until QC');
  assert.equal((await api('POST', '/api/vendor/products', { name: 'Bad', category: 'X', price: -5, image: 'u', grade: 'A', serviceLife: 1, fabricType: 'c', origin: 'o', importerId: 'i' }, vendor.token)).status, 400);
  const admin = await login('254711000001');
  assert.equal((await api('POST', `/api/admin/products/${listing.json.id}/review`, { decision: 'approve', transparencyScore: 90, kebsCertified: true }, vendor.token)).status, 403);
  assert.equal((await api('POST', `/api/admin/products/${listing.json.id}/review`, { decision: 'approve', transparencyScore: 90, kebsCertified: true }, admin.token)).json.status, 'active');
  assert.equal((await api('GET', `/api/products/${listing.json.id}`)).json.transparencyScore, 90);
  const fit = (await api('POST', '/api/fit', { productId: 'prod-001', heightCm: 175, weightKg: 72 })).json;
  assert.ok(fit.matchScore >= 0 && fit.matchScore <= 100); assert.equal(fit.method, 'heuristic-v0');
  assert.equal((await api('POST', '/api/fit', { productId: 'prod-001', heightCm: 10, weightKg: 72 })).status, 400);
  assert.equal((await api('POST', '/api/orders', { productId: 'prod-001' }, 'garbage')).status, 401);
});
