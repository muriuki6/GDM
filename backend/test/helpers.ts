import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { readFileSync } from 'node:fs';
process.env.NODE_ENV = 'test';
process.env.MPESA_SIM_DELAY_MS = '25';
export const { openDb, migrate, run, one, all } = await import('../src/db.ts');
export const { createApp } = await import('../src/http.ts');
export const { registerRoutes } = await import('../src/routes.ts');
export const { sentSms } = await import('../src/drivers.ts');
export const { config } = await import('../src/config.ts');
export const { resetRateLimits } = await import('../src/security.ts');
export const realFetch = globalThis.fetch;
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export let base = '';
let server: Server;
export async function boot() {
  openDb(':memory:'); migrate(); registerRoutes();
  run("INSERT INTO users (id, phone, name, role) VALUES ('v1','254700000101','Jane','vendor')");
  run("INSERT INTO vendors (user_id, business_name, kebs_verified) VALUES ('v1','Wanjiru Traders',1)");
  run("INSERT INTO users (id, phone, name, role) VALUES ('v2','254700000102','Peter','vendor')");
  run("INSERT INTO vendors (user_id, business_name) VALUES ('v2','Kamau Mitumba')");
  const products = JSON.parse(readFileSync(new URL('../seed/products.json', import.meta.url), 'utf8'));
  products.forEach((p: any, i: number) => run(`INSERT INTO products (id, vendor_id, name, category, price, image, grade, service_life_months, is_eco_certified, fabric_type, origin, importer_id, kebs_certified, measurements, defects, transparency_score, status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'active')`,
    p.id, i % 2 ? 'v2' : 'v1', p.name, p.category, p.price, p.image, p.grade, p.serviceLife, p.isEcoCertified ? 1 : 0, p.fabricType, p.origin, p.importerId, p.kebsCertified ? 1 : 0, JSON.stringify(p.measurements), JSON.stringify(p.defects), p.transparencyScore));
  run("INSERT INTO users (id, phone, name, role) VALUES ('admin1','254711000001','Ops Admin','admin')");
  run("INSERT INTO users (id, phone, name, role) VALUES ('admin2','254711000002','Second Admin','admin')");
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
}
export const shutdown = () => server.close();

export const api = async (method: string, path: string, body?: unknown, token?: string, headers: Record<string, string> = {}) => {
  const r = await realFetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json: any; try { json = JSON.parse(text); } catch { json = text; }
  return { status: r.status, json, headers: r.headers };
};
export async function login(phone: string, extra: Record<string, unknown> = {}) {
  resetRateLimits();
  assert.equal((await api('POST', '/api/auth/otp/request', { phone })).status, 200);
  const code = sentSms.at(-1)!.message.match(/\d{6}/)![0];
  const v = await api('POST', '/api/auth/verify', { phone, code, ...extra });
  assert.equal(v.status, 200, JSON.stringify(v.json));
  return v.json as { token: string; user: any };
}
/** Buy a product end-to-end up to a given stage using the simulator rail. */
export async function buy(productId: string, buyerToken: string, adminToken: string, stage: 'paid' | 'delivered' | 'confirmed' | 'released', phone = '254712345678', redeemPoints?: number) {
  const o = await api('POST', '/api/orders', { productId, redeemPoints }, buyerToken);
  assert.equal(o.status, 201, JSON.stringify(o.json));
  if (o.json.amountDue > 0) {
    assert.equal((await api('POST', `/api/orders/${o.json.id}/pay`, { phone }, buyerToken)).status, 200);
    for (let i = 0; i < 40 && (await api('GET', `/api/orders/${o.json.id}`, undefined, buyerToken)).json.status === 'pending_payment'; i++) await sleep(25);
  }
  if (stage === 'paid') return o.json.id as string;
  assert.equal((await api('PATCH', `/api/orders/${o.json.id}/status`, { status: 'delivered' }, adminToken)).status, 200);
  if (stage === 'delivered') return o.json.id as string;
  assert.equal((await api('POST', `/api/orders/${o.json.id}/confirm`, {}, buyerToken)).status, 200);
  if (stage === 'confirmed') return o.json.id as string;
  run('UPDATE orders SET release_at = ? WHERE id = ?', new Date(Date.now() - 1000).toISOString(), o.json.id);
  const { releaseDueEscrow } = await import('../src/services/orders.ts'); releaseDueEscrow();
  return o.json.id as string;
}
