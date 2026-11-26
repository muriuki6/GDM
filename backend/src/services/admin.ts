import { all, one, run, tx, nowIso, addMinutes } from '../db.ts';
import { HttpError, v } from '../http.ts';
import { config } from '../config.ts';
import { orderDto, releaseDueEscrow } from './orders.ts';
import { productDto } from './catalog.ts';

export function overview() {
  releaseDueEscrow();
  const c = (sql: string) => one(sql)!;
  const paid = "status IN ('in_escrow','dispatched','delivered','confirmed','released','disputed')";
  const byStatus = Object.fromEntries(all('SELECT status, COUNT(*) n FROM orders GROUP BY status').map((r) => [r.status, r.n]));
  return {
    vendors: c('SELECT COUNT(*) n FROM vendors').n,
    pendingQcItems: c("SELECT COUNT(*) n FROM products WHERE status = 'pending_qc'").n,
    gmv: c(`SELECT COALESCE(SUM(price),0) s FROM orders WHERE ${paid}`).s,
    commissionEarned: c("SELECT COALESCE(SUM(commission),0) s FROM orders WHERE status IN ('released','confirmed','delivered','dispatched','in_escrow')").s,
    escrowHeld: c("SELECT COALESCE(SUM(vendor_amount),0) s FROM orders WHERE status IN ('in_escrow','dispatched','delivered','confirmed')").s,
    pendingPayouts: c("SELECT COUNT(*) n FROM payouts WHERE status IN ('pending_approval','failed')").n,
    openDisputes: c("SELECT COUNT(*) n FROM orders WHERE status = 'disputed'").n,
    ordersByStatus: byStatus,
    impact: {
      wasteDivertedKg: Math.round(c("SELECT COALESCE(SUM(weight_kg),0) s FROM closet_items WHERE status = 'returned'").s * 100) / 100,
      itemsReturned: c("SELECT COUNT(*) n FROM closet_items WHERE status = 'returned'").n,
      pointsIssued: c('SELECT COALESCE(SUM(points_earned),0) s FROM closet_items').s,
      pointsOutstanding: c('SELECT COALESCE(SUM(points_balance),0) s FROM users').s,
    },
    circular: {
      nearExpiry30d: c(`SELECT COUNT(*) n FROM closet_items WHERE status = 'active' AND service_life_end <= '${addMinutes(nowIso(), 30 * 1440)}'`).n,
      closetItems: c('SELECT COUNT(*) n FROM closet_items').n,
      returnRatePct: (() => { const t = c('SELECT COUNT(*) n FROM closet_items').n; return t ? Math.round((c("SELECT COUNT(*) n FROM closet_items WHERE status = 'returned'").n / t) * 100) : 0; })(),
    },
    users: c("SELECT COUNT(*) n FROM users WHERE role != 'admin'").n,
    wasteByMonth: all(`SELECT substr(returned_at,1,7) month, ROUND(SUM(weight_kg),2) kg FROM closet_items WHERE status='returned' GROUP BY month ORDER BY month DESC LIMIT 6`).reverse(),
    qcQueue: all(`SELECT v.user_id vendorId, v.business_name vendor, COUNT(*) items, MIN(p.created_at) oldest FROM products p JOIN vendors v ON v.user_id = p.vendor_id WHERE p.status = 'pending_qc' GROUP BY v.user_id ORDER BY oldest`),
  };
}

export const qcItems = () =>
  all("SELECT p.*, v.business_name, v.location, v.is_pro FROM products p JOIN vendors v ON v.user_id = p.vendor_id WHERE p.status = 'pending_qc' ORDER BY p.created_at").map(productDto);

export function listOrders(q: URLSearchParams) {
  const status = q.get('status');
  const rows = status ? all('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC LIMIT 200', status) : all('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200');
  return rows.map((o) => orderDto(o));
}

export function updateVendor(vendorId: string, b: any) {
  return tx(() => {
    if (!one('SELECT 1 AS x FROM vendors WHERE user_id = ?', vendorId)) throw new HttpError(404, 'not_found', 'Vendor not found');
    if (b.isPro !== undefined) run('UPDATE vendors SET is_pro = ? WHERE user_id = ?', b.isPro ? 1 : 0, vendorId);
    if (b.kebsVerified !== undefined) run('UPDATE vendors SET kebs_verified = ? WHERE user_id = ?', b.kebsVerified ? 1 : 0, vendorId);
    return one('SELECT user_id id, business_name businessName, location, is_pro isPro, kebs_verified kebsVerified FROM vendors WHERE user_id = ?', vendorId);
  });
}

/** Public aggregate shown on the order-confirmation screen: real returns only, factors only if configured. */
export function publicImpact() {
  const kg = one("SELECT COALESCE(SUM(weight_kg),0) s FROM closet_items WHERE status = 'returned'")!.s;
  const f = config.impact;
  return {
    wasteDivertedKg: Math.round(kg * 100) / 100,
    itemsReturned: one("SELECT COUNT(*) n FROM closet_items WHERE status = 'returned'")!.n,
    waterLitresSaved: f.waterLitresPerKg === null ? null : Math.round(kg * f.waterLitresPerKg),
    co2KgAvoided: f.co2KgPerKg === null ? null : Math.round(kg * f.co2KgPerKg * 10) / 10,
  };
}
