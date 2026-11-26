import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { privateDecrypt, constants } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { boot, shutdown, api, login, buy, sleep, run, one, all, config, sentSms, realFetch, base, resetRateLimits } from './helpers.ts';
const { reconciliationReport, reconcilePendingPayments } = await import('../src/services/reconcile.ts');
const { buildSecurityCredential } = await import('../src/drivers.ts');

let buyer: any, vendor: any, admin: any, admin2: any;
before(async () => {
  await boot();
  buyer = await login('254712345678', { name: 'Amina Otieno', role: 'buyer' });
  vendor = await login('254700000101'); admin = await login('254711000001'); admin2 = await login('254711000002');
});
after(() => shutdown());
const waitPayout = async (id: string, want: string[]) => { for (let i = 0; i < 60; i++) { if (want.includes(one('SELECT status FROM payouts WHERE id = ?', id)!.status)) return; await sleep(25); } };

test('refund: dispute -> admin refund -> B2C payout to the paying number -> reconciliation clean; no double refund', async () => {
  const id = await buy('prod-001', buyer.token, admin.token, 'delivered');
  await api('POST', `/api/orders/${id}/dispute`, { reason: 'Item not as described' }, buyer.token);
  const r = await api('POST', `/api/admin/orders/${id}/resolve`, { resolution: 'refund' }, admin.token);
  assert.equal(r.json.status, 'refunded');
  const p = one("SELECT * FROM payouts WHERE order_id = ? AND kind = 'refund'", id)!;
  assert.equal(p.amount, 850); assert.equal(p.phone, '254712345678');
  await waitPayout(p.id, ['success']);
  assert.equal(one('SELECT status, mpesa_receipt FROM payouts WHERE id = ?', p.id)!.status, 'success');
  assert.equal((await api('POST', `/api/admin/orders/${id}/resolve`, { resolution: 'refund' }, admin.token)).status, 409, 'cannot resolve twice');
  assert.equal(reconciliationReport().refundsOwed.length, 0);
});

test('vendor payout: balance rules, four-eyes approval, B2C success and failure, minimums', async () => {
  const id = await buy('prod-003', buyer.token, admin.token, 'released'); // prod-003 belongs to v1
  const sum = (await api('GET', '/api/vendor/summary', undefined, vendor.token)).json;
  assert.ok(sum.availableBalance > 0);
  const avail = sum.availableBalance;
  assert.equal((await api('POST', '/api/vendor/payouts', { amount: 10 }, vendor.token)).json.error.code, 'below_minimum');
  assert.equal((await api('POST', '/api/vendor/payouts', { amount: avail + 1 }, vendor.token)).json.error.code, 'insufficient_balance');
  assert.equal((await api('POST', '/api/vendor/payouts', { amount: 200 }, buyer.token)).status, 403);
  const req = await api('POST', '/api/vendor/payouts', { amount: 200 }, vendor.token);
  assert.equal(req.status, 201); assert.equal(req.json.status, 'pending_approval');
  assert.equal((await api('GET', '/api/vendor/summary', undefined, vendor.token)).json.availableBalance, avail - 200, 'funds are reserved immediately');
  assert.equal((await api('POST', `/api/admin/payouts/${req.json.id}/approve`, {}, vendor.token)).status, 403, 'vendor cannot approve');
  const ok = await api('POST', `/api/admin/payouts/${req.json.id}/approve`, {}, admin.token);
  assert.equal(ok.json.status, 'queued');
  await waitPayout(req.json.id, ['success']);
  assert.equal(one('SELECT status FROM payouts WHERE id = ?', req.json.id)!.status, 'success');
  assert.match((await api('GET', '/api/vendor/ledger/export', undefined, vendor.token)).json as string, /M-Pesa withdrawal,payout,-200/);
  // a rejected request frees the money again
  const r2 = await api('POST', '/api/vendor/payouts', { amount: 150 }, vendor.token);
  await api('POST', `/api/admin/payouts/${r2.json.id}/reject`, { note: 'Name mismatch' }, admin.token);
  assert.equal((await api('GET', '/api/vendor/summary', undefined, vendor.token)).json.availableBalance, avail - 200);
  // provider failure returns the money to the wallet and can be retried
  run("UPDATE users SET phone = '254700000000' WHERE id = 'v1'");
  const v2 = await login('254700000000'); // same vendor, simulator treats this number as declining
  const r3 = await api('POST', '/api/vendor/payouts', { amount: 150 }, v2.token);
  await api('POST', `/api/admin/payouts/${r3.json.id}/approve`, {}, admin.token);
  await waitPayout(r3.json.id, ['failed']);
  assert.equal(one('SELECT status FROM payouts WHERE id = ?', r3.json.id)!.status, 'failed');
  assert.equal((await api('GET', '/api/vendor/summary', undefined, v2.token)).json.availableBalance, avail - 200, 'failed payout does not consume balance');
  assert.equal(reconciliationReport().payoutsFailed.length, 1);
  run("UPDATE users SET phone = '254700000101' WHERE id = 'v1'"); vendor = await login('254700000101');
});

test('idempotency: same key replays, different body is rejected, one reservation only', async () => {
  const h = { 'Idempotency-Key': 'key-order-00000001' };
  const a = await api('POST', '/api/orders', { productId: 'prod-005' }, buyer.token, h);
  const b = await api('POST', '/api/orders', { productId: 'prod-005' }, buyer.token, h);
  assert.equal(a.status, 201); assert.equal(b.status, 201); assert.equal(a.json.id, b.json.id);
  assert.equal(b.headers.get('idempotent-replay'), 'true');
  assert.equal(all("SELECT 1 FROM orders WHERE product_id = 'prod-005'").length, 1);
  assert.equal((await api('POST', '/api/orders', { productId: 'prod-006' }, buyer.token, h)).status, 422);
  // without a key a second attempt is a genuine conflict
  assert.equal((await api('POST', '/api/orders', { productId: 'prod-005' }, buyer.token)).status, 409);
  // failed requests do not poison the key
  const h2 = { 'Idempotency-Key': 'key-order-00000002' };
  assert.equal((await api('POST', '/api/orders', { productId: 'nope' }, buyer.token, h2)).status, 404);
  assert.equal((await api('POST', '/api/orders', { productId: 'nope' }, buyer.token, h2)).status, 404);
});

test('concurrency: two buyers racing for one item -> exactly one wins', async () => {
  const b2 = await login('254722000999', { name: 'Race Two', role: 'buyer' });
  const res = await Promise.all([api('POST', '/api/orders', { productId: 'prod-007' }, buyer.token), api('POST', '/api/orders', { productId: 'prod-007' }, b2.token)]);
  assert.deepEqual(res.map((r) => r.status).sort(), [201, 409]);
});

test('reversal handling: before delivery cancels + re-lists; after delivery freezes; after release flags recovery', async () => {
  const id1 = await buy('prod-008', buyer.token, admin.token, 'paid');
  assert.equal((await api('POST', `/api/admin/orders/${id1}/reverse-payment`, { reason: 'x' }, admin.token)).status, 400);
  assert.equal((await api('POST', `/api/admin/orders/${id1}/reverse-payment`, { reason: 'Safaricom reversal ref 123' }, buyer.token)).status, 403);
  assert.equal((await api('POST', `/api/admin/orders/${id1}/reverse-payment`, { reason: 'Safaricom reversal ref 123' }, admin.token)).json.outcome, 'cancelled');
  assert.equal((await api('GET', '/api/products/prod-008')).json.status, 'active');
  assert.equal((await api('POST', `/api/admin/orders/${id1}/reverse-payment`, { reason: 'again again' }, admin.token)).status, 409);
  const id2 = await buy('prod-009', buyer.token, admin.token, 'confirmed');
  assert.equal((await api('POST', `/api/admin/orders/${id2}/reverse-payment`, { reason: 'Reversed after delivery' }, admin.token)).json.outcome, 'frozen');
  assert.equal(one('SELECT status FROM orders WHERE id = ?', id2)!.status, 'disputed');
  const id3 = await buy('prod-010', buyer.token, admin.token, 'released');
  assert.equal((await api('POST', `/api/admin/orders/${id3}/reverse-payment`, { reason: 'Reversed after release' }, admin.token)).json.outcome, 'recovery_required');
});

test('reconciliation report catches inconsistencies and is clean when consistent', async () => {
  const clean = reconciliationReport();
  // The two orders whose payments were reversed AFTER delivery/release (previous test) must be surfaced for ops; nothing else may be.
  assert.equal(clean.moneyWithoutOrder.length + clean.duplicates.length, 0, JSON.stringify(clean));
  assert.equal(clean.orderWithoutPayment.length, 2, 'reversed-after-delivery orders are flagged');
  assert.equal(clean.ok, false);
  // simulate a late success on an order that expired: money in, order dead
  const o = await api('POST', '/api/orders', { productId: 'prod-011' }, buyer.token, { 'Idempotency-Key': 'key-order-00000011' });
  run("UPDATE payments SET status = 'success' WHERE 0");
  run("INSERT INTO payments (id, order_id, phone, amount, checkout_request_id, status, completed_at) VALUES ('px', ?, '254712345678', ?, 'SIM-X', 'success', ?)", o.json.id, o.json.amountDue, new Date().toISOString());
  run("UPDATE orders SET status = 'expired' WHERE id = ?", o.json.id);
  const bad = (await api('GET', '/api/admin/reconciliation', undefined, admin.token)).json;
  assert.equal(bad.ok, false); assert.equal(bad.moneyWithoutOrder.length, 1); assert.equal(bad.orderWithoutPayment.length, 2);
  assert.equal((await api('GET', '/api/admin/reconciliation', undefined, buyer.token)).status, 403);
  run("DELETE FROM payments WHERE id = 'px'"); run("UPDATE orders SET status = 'cancelled' WHERE id = ?", o.json.id); run("UPDATE products SET status = 'active' WHERE id = 'prod-011'");
});

// ------------------------------------------------------------------ Daraja / Africa's Talking against mocked HTTP (real endpoints are NOT reachable from CI)
function mockFetch(handler: (url: string, init: any) => any) {
  globalThis.fetch = (async (url: any, init: any) => {
    if (String(url).startsWith(base)) return realFetch(url, init);
    const out = handler(String(url), init ?? {});
    return new Response(JSON.stringify(out.body), { status: out.status ?? 200, headers: { 'Content-Type': 'application/json' } });
  }) as any;
}
const restore = () => { globalThis.fetch = realFetch; config.mpesa.driver = 'simulator'; config.sms.driver = 'console'; };

test('Daraja STK: request shape, webhook secret, query-confirmation before crediting, duplicate callbacks, amount mismatch', async () => {
  Object.assign(config.mpesa, { driver: 'daraja', consumerKey: 'k', consumerSecret: 's', shortcode: '174379', passkey: 'pk', callbackSecret: 'a'.repeat(32) });
  let queryState: any = { ResultCode: '0', ResultDesc: 'ok' }; const calls: any[] = [];
  mockFetch((url, init) => {
    calls.push({ url, body: init.body ? JSON.parse(init.body) : null, auth: init.headers?.Authorization });
    if (url.includes('oauth')) return { body: { access_token: 'TKN', expires_in: '3599' } };
    if (url.includes('stkpushquery')) return typeof queryState === 'function' ? queryState() : { body: queryState };
    if (url.includes('stkpush')) return { body: { MerchantRequestID: 'M1', CheckoutRequestID: 'ws_CO_1', ResponseCode: '0' } };
    throw new Error('unexpected ' + url);
  });
  try {
    const o = await api('POST', '/api/orders', { productId: 'prod-012' }, buyer.token);
    const pay = await api('POST', `/api/orders/${o.json.id}/pay`, { phone: '0712345678' }, buyer.token);
    assert.equal(pay.status, 200);
    const push = calls.find((c) => c.url.endsWith('/stkpush/v1/processrequest'));
    assert.equal(push.auth, 'Bearer TKN'); assert.equal(push.body.Amount, o.json.amountDue); assert.equal(push.body.PhoneNumber, '254712345678');
    assert.equal(push.body.TransactionType, 'CustomerPayBillOnline'); assert.match(push.body.CallBackURL, /\/api\/payments\/mpesa\/callback\/a{32}$/);
    const expectedPw = Buffer.from('174379' + 'pk' + push.body.Timestamp).toString('base64'); assert.equal(push.body.Password, expectedPw);

    const cb = (amount: number, code = 0, secret = 'a'.repeat(32)) => api('POST', `/api/payments/mpesa/callback/${secret}`, { Body: { stkCallback: { MerchantRequestID: 'M1', CheckoutRequestID: 'ws_CO_1', ResultCode: code, ResultDesc: 'd', CallbackMetadata: { Item: [{ Name: 'Amount', Value: amount }, { Name: 'MpesaReceiptNumber', Value: 'QWE123' }, { Name: 'PhoneNumber', Value: 254712345678 }] } } } });
    assert.equal((await cb(o.json.amountDue, 0, 'wrong-secret')).status, 404);
    // Safaricom says "still processing" -> a forged "success" webhook must not credit the order
    queryState = { errorMessage: 'The transaction is being processed' };
    assert.equal((await cb(o.json.amountDue)).status, 200);
    assert.equal(one('SELECT status FROM orders WHERE id = ?', o.json.id)!.status, 'pending_payment');
    // genuine: query confirms
    queryState = { ResultCode: '0', ResultDesc: 'ok' };
    await cb(o.json.amountDue); await cb(o.json.amountDue); // duplicate delivery
    assert.equal(one('SELECT status FROM orders WHERE id = ?', o.json.id)!.status, 'in_escrow');
    assert.equal(all("SELECT 1 FROM ledger_entries WHERE order_id = ?", o.json.id).length, 2, 'ledger written once');
    assert.equal(one('SELECT mpesa_receipt r FROM payments WHERE order_id = ?', o.json.id)!.r, 'QWE123');

    // amount mismatch is never credited
    const o2 = await api('POST', '/api/orders', { productId: 'prod-013' }, buyer.token);
    mockFetch((url) => url.includes('oauth') ? { body: { access_token: 'T', expires_in: '3599' } } : url.includes('stkpushquery') ? { body: { ResultCode: '0' } } : { body: { CheckoutRequestID: 'ws_CO_2', MerchantRequestID: 'M2', ResponseCode: '0' } });
    await api('POST', `/api/orders/${o2.json.id}/pay`, { phone: '0712345678' }, buyer.token);
    await api('POST', `/api/payments/mpesa/callback/${'a'.repeat(32)}`, { Body: { stkCallback: { CheckoutRequestID: 'ws_CO_2', ResultCode: 0, ResultDesc: 'ok', CallbackMetadata: { Item: [{ Name: 'Amount', Value: 1 }, { Name: 'MpesaReceiptNumber', Value: 'LOW1' }] } } } });
    assert.equal(one('SELECT status FROM orders WHERE id = ?', o2.json.id)!.status, 'pending_payment');
    assert.match(one('SELECT result_desc d FROM payments WHERE checkout_request_id = ?', 'ws_CO_2')!.d, /mismatch/i);

    // lost webhook: reconciliation asks Safaricom and settles it
    const o3 = await api('POST', '/api/orders', { productId: 'prod-014' }, buyer.token);
    mockFetch((url) => url.includes('oauth') ? { body: { access_token: 'T', expires_in: '3599' } } : url.includes('stkpushquery') ? { body: { ResultCode: '0', ResultDesc: 'ok' } } : { body: { CheckoutRequestID: 'ws_CO_3', MerchantRequestID: 'M3', ResponseCode: '0' } });
    await api('POST', `/api/orders/${o3.json.id}/pay`, { phone: '0712345678' }, buyer.token);
    run("UPDATE payments SET created_at = '2000-01-01T00:00:00.000Z' WHERE checkout_request_id = 'ws_CO_3'");
    assert.equal(await reconcilePendingPayments(), 1);
    assert.equal(one('SELECT status FROM orders WHERE id = ?', o3.json.id)!.status, 'in_escrow');
    // and a customer who cancelled the prompt is marked failed
    const o4 = await api('POST', '/api/orders', { productId: 'prod-015' }, buyer.token);
    mockFetch((url) => url.includes('oauth') ? { body: { access_token: 'T', expires_in: '3599' } } : url.includes('stkpushquery') ? { body: { ResultCode: '1032', ResultDesc: 'Request cancelled by user' } } : { body: { CheckoutRequestID: 'ws_CO_4', MerchantRequestID: 'M4', ResponseCode: '0' } });
    await api('POST', `/api/orders/${o4.json.id}/pay`, { phone: '0712345678' }, buyer.token);
    run("UPDATE payments SET created_at = '2000-01-01T00:00:00.000Z' WHERE checkout_request_id = 'ws_CO_4'");
    await reconcilePendingPayments();
    assert.equal(one('SELECT status FROM payments WHERE checkout_request_id = ?', 'ws_CO_4')!.status, 'failed');
    assert.equal(one('SELECT status FROM orders WHERE id = ?', o4.json.id)!.status, 'pending_payment', 'order stays open for retry until the hold expires');
  } finally { restore(); }
});

test('Daraja B2C: request shape, security credential, result webhook (success and failure)', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cert-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', join(dir, 'k.pem'), '-out', join(dir, 'c.pem'), '-days', '2', '-subj', '/CN=test'], { stdio: 'ignore' });
  const cred = buildSecurityCredential('Init-Pass-1', join(dir, 'c.pem'));
  assert.equal(privateDecrypt({ key: readFileSync(join(dir, 'k.pem')), padding: constants.RSA_PKCS1_PADDING }, Buffer.from(cred, 'base64')).toString(), 'Init-Pass-1');

  Object.assign(config.mpesa, { driver: 'daraja', consumerKey: 'k', consumerSecret: 's', b2cShortcode: '600000', b2cInitiator: 'gdmapi', b2cPassword: 'Init-Pass-1', certPath: join(dir, 'c.pem'), callbackSecret: 'b'.repeat(32) });
  let sent: any = null;
  mockFetch((url, init) => url.includes('oauth') ? { body: { access_token: 'T', expires_in: '3599' } } : (sent = JSON.parse(init.body), { body: { ConversationID: 'AG_1', OriginatorConversationID: sent.OriginatorConversationID, ResponseCode: '0' } }));
  try {
    const avail = (await api('GET', '/api/vendor/summary', undefined, vendor.token)).json.availableBalance;
    const q = await api('POST', '/api/vendor/payouts', { amount: 120 }, vendor.token);
    await api('POST', `/api/admin/payouts/${q.json.id}/approve`, {}, admin.token);
    await sleep(100);
    assert.equal(sent.CommandID, 'BusinessPayment'); assert.equal(sent.Amount, 120); assert.equal(sent.PartyB, '254700000101'); assert.equal(sent.OriginatorConversationID, q.json.id);
    assert.equal(sent.InitiatorName, 'gdmapi'); assert.ok(sent.SecurityCredential.length > 100); assert.match(sent.ResultURL, /b2c\/result\/b{32}$/);
    assert.equal(one('SELECT status FROM payouts WHERE id = ?', q.json.id)!.status, 'processing');
    const result = (code: number, amt = 120) => api('POST', `/api/payments/mpesa/b2c/result/${'b'.repeat(32)}`, { Result: { ResultCode: code, ResultDesc: code ? 'Insufficient float' : 'ok', OriginatorConversationID: q.json.id, ConversationID: 'AG_1', ResultParameters: { ResultParameter: [{ Key: 'TransactionReceipt', Value: 'RCPT9' }, { Key: 'TransactionAmount', Value: amt }] } } });
    assert.equal((await api('POST', `/api/payments/mpesa/b2c/result/wrong`, {})).status, 404);
    await result(0, 119); assert.equal(one('SELECT status FROM payouts WHERE id = ?', q.json.id)!.status, 'failed', 'amount mismatch is not trusted');
    const retried = await api('POST', `/api/admin/payouts/${q.json.id}/retry`, {}, admin.token); assert.equal(retried.json.status, 'queued'); await sleep(100);
    await result(0); await result(0);
    assert.equal(one('SELECT status, mpesa_receipt r FROM payouts WHERE id = ?', q.json.id)!.r, 'RCPT9');
    assert.equal((await api('GET', '/api/vendor/summary', undefined, vendor.token)).json.availableBalance, avail - 120);
  } finally { restore(); }
});

test("Africa's Talking: sends the documented request and refuses to pretend a rejected SMS was delivered", async () => {
  Object.assign(config.sms, { driver: 'africastalking', username: 'gdm', apiKey: 'KEY', senderId: 'GDM' });
  let seen: any = null; let status = 'Success';
  mockFetch((url, init) => (seen = { url, headers: init.headers, form: new URLSearchParams(String(init.body)) }, { status: 201, body: { SMSMessageData: { Message: 'Sent', Recipients: [{ number: '+254733111222', status, statusCode: status === 'Success' ? 101 : 403 }] } } }));
  try {
    resetRateLimits();
    assert.equal((await api('POST', '/api/auth/otp/request', { phone: '0733111222' })).status, 200);
    assert.equal(seen.url, 'https://api.africastalking.com/version1/messaging'); assert.equal(seen.headers.apiKey, 'KEY');
    assert.equal(seen.form.get('to'), '+254733111222'); assert.equal(seen.form.get('username'), 'gdm'); assert.match(seen.form.get('message'), /GDM verification code is \d{6}/);
    const code = seen.form.get('message').match(/\d{6}/)[0];
    status = 'InvalidPhoneNumber'; resetRateLimits();
    const bad = await api('POST', '/api/auth/otp/request', { phone: '0733111222' });
    assert.equal(bad.status, 502); assert.equal(bad.json.error.code, 'sms_failed');
    // the earlier (valid) code was invalidated by the new request, and no devCode leaks in this mode
    assert.equal((await api('POST', '/api/auth/verify', { phone: '254733111222', code, name: 'Test User', role: 'buyer' })).status, 401);
    status = 'Success'; resetRateLimits();
    const ok = await api('POST', '/api/auth/otp/request', { phone: '0733111222' }); assert.equal(ok.json.devCode, undefined);
  } finally { restore(); }
});

test('role permission matrix', async () => {
  const guest = undefined;
  const cases: [string, string, any, string[]][] = [ // method, path, allowed-roles
    ['GET', '/api/vendor/summary', 'x', ['vendor']], ['GET', '/api/vendor/payouts', 'x', ['vendor']], ['POST', '/api/vendor/payouts', { amount: 99999 }, ['vendor']], ['POST', '/api/vendor/products', {}, ['vendor']],
    ['GET', '/api/admin/overview', 'x', ['admin']], ['GET', '/api/admin/payouts', 'x', ['admin']], ['GET', '/api/admin/reconciliation', 'x', ['admin']], ['GET', '/api/admin/rules', 'x', ['admin']], ['GET', '/api/admin/qc', 'x', ['admin']], ['GET', '/api/admin/orders', 'x', ['admin']],
    ['GET', '/api/closet', 'x', ['buyer', 'vendor', 'admin']], ['GET', '/api/me', 'x', ['buyer', 'vendor', 'admin']],
  ];
  const tokens: Record<string, string | undefined> = { guest, buyer: buyer.token, vendor: vendor.token, admin: admin.token };
  for (const [method, path, body, allowed] of cases) for (const [role, tok] of Object.entries(tokens)) {
    const r = await api(method, path, body === 'x' ? undefined : body, tok);
    const should = allowed.includes(role);
    if (should) assert.ok(![401, 403].includes(r.status), `${role} should reach ${path}, got ${r.status}`);
    else assert.equal(r.status, role === 'guest' ? 401 : 403, `${role} on ${path}`);
  }
  // one user's order and closet are invisible to others; admin can see all
  const id = await buy('prod-016', buyer.token, admin.token, 'delivered');
  const other = await login('254744000333', { name: 'Brian Kip', role: 'buyer' });
  assert.equal((await api('GET', `/api/orders/${id}`, undefined, other.token)).status, 404);
  assert.equal((await api('POST', `/api/orders/${id}/confirm`, {}, other.token)).status, 404);
  assert.equal((await api('GET', `/api/orders/${id}`, undefined, admin.token)).status, 200);
  assert.equal((await api('POST', '/api/orders', { productId: 'prod-017' }, admin.token)).status, 403, 'admins cannot buy');
});

test('persistence: data survives a server restart on a file database', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gdm-'));
  const env = { ...process.env, NODE_ENV: 'development', DATABASE_PATH: join(dir, 'p.sqlite'), PORT: '8899', CORS_ORIGINS: 'http://localhost:5173' };
  const start = () => { const { spawn } = require_child(); return spawn(process.execPath, ['src/server.ts'], { env, cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' }); };
  const reg = async () => { await sleep(900); const r = await realFetch('http://127.0.0.1:8899/api/auth/otp/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: '0755000111' }) }); return (await r.json()) as any; };
  let p = start();
  try {
    const first = await reg(); assert.equal(first.isNewUser, true);
    const v = await (await realFetch('http://127.0.0.1:8899/api/auth/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: '0755000111', code: first.devCode, name: 'Persist Me', role: 'buyer' }) })).json() as any;
    assert.equal(v.user.name, 'Persist Me');
    p.kill(); await sleep(400); p = start();
    const second = await reg(); assert.equal(second.isNewUser, false, 'user still exists after restart');
    const me = await (await realFetch('http://127.0.0.1:8899/api/me', { headers: { Authorization: `Bearer ${v.token}` } })).json() as any;
    assert.equal(me.name, 'Persist Me', 'old JWT still valid after restart (same secret)');
  } finally { p.kill(); }
});
import { spawn } from 'node:child_process';
function require_child() { return { spawn }; }

test('business rules: public registry flags assumptions; production refuses unapproved rules unless acknowledged', async () => {
  const rules = (await api('GET', '/api/rules')).json as any[];
  const by = Object.fromEntries(rules.map((r) => [r.key, r]));
  assert.equal(by.escrowReleaseHours.approved, true); assert.equal(by.escrowReleaseHours.source, 'spec');
  assert.equal(by.returnPointsRate.approved, false); assert.equal(by.commissionRate.approved, false);
  const { validateConfig, unapprovedRules } = await import('../src/config.ts');
  const prev = { isProd: config.isProd, jwt: config.jwtSecret, sms: config.sms.driver, mp: config.mpesa.driver, ack: config.ackUnapprovedRules, cors: config.corsOrigins };
  try {
    Object.assign(config, { isProd: true, jwtSecret: 'x'.repeat(40), ackUnapprovedRules: false, corsOrigins: ['https://gdm.example'] });
    config.sms.driver = 'africastalking'; config.mpesa.driver = 'daraja'; config.mpesa.callbackSecret = 'c'.repeat(30); Object.assign(config.mpesa, { b2cInitiator: 'i', b2cPassword: 'p', certPath: '/x' });
    assert.throws(() => validateConfig(), /Unapproved business rules/);
    config.ackUnapprovedRules = true; validateConfig(); // knowingly launching is allowed
    config.mpesa.driver = 'simulator'; assert.throws(() => validateConfig(), /simulator is not allowed in production/);
    config.mpesa.driver = 'daraja'; config.sms.driver = 'console'; assert.throws(() => validateConfig(), /console is not allowed in production/);
    assert.ok(unapprovedRules().includes('returnPointsRate'));
  } finally { Object.assign(config, { isProd: prev.isProd, jwtSecret: prev.jwt, ackUnapprovedRules: prev.ack, corsOrigins: prev.cors }); config.sms.driver = prev.sms; config.mpesa.driver = prev.mp; }
  // simulator paths are unreachable in production even if validateConfig were bypassed: devCode is never returned
  config.isProd = true; resetRateLimits();
  const r = await api('POST', '/api/auth/otp/request', { phone: '0766000111' }); config.isProd = false;
  assert.equal(r.json.devCode, undefined);
});

test('one-server mode: serves the built web app and SPA routes, never shadows /api, blocks traversal', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync } = await import('node:fs');
  const dir = mkdtempSync(join(tmpdir(), 'dist-')); mkdirSync(join(dir, 'assets'));
  writeFileSync(join(dir, 'index.html'), '<!doctype html><title>GDM</title><div id="root"></div>'); writeFileSync(join(dir, 'assets', 'app-abc123.js'), 'console.log(1)');
  const prev = config.staticDir; config.staticDir = dir;
  try {
    const get = (p: string) => realFetch(base + p);
    const home = await get('/'); assert.equal(home.status, 200); assert.match(home.headers.get('content-type')!, /text\/html/); assert.equal(home.headers.get('cache-control'), 'no-cache');
    const js = await get('/assets/app-abc123.js'); assert.match(js.headers.get('content-type')!, /javascript/); assert.match(js.headers.get('cache-control')!, /immutable/);
    assert.match(await (await get('/shop/some-client-route')).text(), /id="root"/, 'SPA fallback');
    assert.equal((await get('/assets/missing.js')).status, 404, 'missing asset is a real 404');
    const apiMiss = await get('/api/nope'); assert.equal(apiMiss.status, 404); assert.match(apiMiss.headers.get('content-type')!, /json/);
    assert.equal((await get('/api/health')).status, 200);
    for (const evil of ['/..%2f..%2f..%2fetc/passwd', '/%2e%2e/%2e%2e/etc/passwd', '/..%5c..%5cwindows']) { const r = await get(evil); assert.ok(!/root:/.test(await r.text()), evil); }
    assert.equal((await realFetch(base + '/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 404, 'POST to a page is not served');
  } finally { config.staticDir = prev; }
});
