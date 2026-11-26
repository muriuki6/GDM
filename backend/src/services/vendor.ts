import { all, one } from '../db.ts';
import { type AuthUser } from '../http.ts';
import { productDto } from './catalog.ts';
import { orderDto, releaseDueEscrow } from './orders.ts';
import { vendorAvailable, vendorReserved } from './payouts.ts';

const SOLD_STATES = "('in_escrow','dispatched','delivered','confirmed','released','disputed')";
const HELD_STATES = "('in_escrow','dispatched','delivered','confirmed')";

export function vendorSummary(user: AuthUser) {
  releaseDueEscrow(); // lazily settle anything due so the numbers are never stale
  const vendor = one('SELECT * FROM vendors WHERE user_id = ?', user.id)!;
  const q = (sql: string) => one(sql, user.id)!;
  const sold = q(`SELECT COUNT(*) n, COALESCE(SUM(price),0) gross FROM orders WHERE vendor_id = ? AND status IN ${SOLD_STATES}`);
  const held = q(`SELECT COALESCE(SUM(vendor_amount),0) s FROM orders WHERE vendor_id = ? AND status IN ${HELD_STATES}`).s;
  const released = q("SELECT COALESCE(SUM(vendor_amount),0) s FROM orders WHERE vendor_id = ? AND status = 'released'").s;
  const commission = q(`SELECT COALESCE(SUM(commission),0) s FROM orders WHERE vendor_id = ? AND status IN ${SOLD_STATES}`).s;
  const disputes = q("SELECT COUNT(*) n FROM orders WHERE vendor_id = ? AND (status = 'disputed' OR status = 'refunded')").n;
  const prod = q("SELECT COUNT(*) n, COALESCE(SUM(kebs_certified),0) k FROM products WHERE vendor_id = ? AND status IN ('active','reserved','sold')");

  // v0 heuristic (0-100), NOT a bank-grade score: sales volume + settled revenue + low dispute rate.
  const disputeRate = sold.n ? disputes / sold.n : 0;
  const creditScore = Math.min(100, Math.round(40 + Math.min(30, sold.n / 5) + Math.min(15, released / 50_000) + (1 - disputeRate) * 15));
  const user_ = one('SELECT name, avatar FROM users WHERE id = ?', user.id)!;
  return {
    name: user_.name, avatar: user_.avatar, businessName: vendor.business_name, location: vendor.location, isPro: !!vendor.is_pro,
    totalSales: sold.gross, itemsSold: sold.n, escrowPending: held, availableBalance: vendorAvailable(user.id), releasedTotal: released, withdrawnOrPending: vendorReserved(user.id), commissionPaid: commission, netEarnings: sold.gross - commission,
    creditScore, complianceRating: prod.n ? Math.round((prod.k / prod.n) * 100) : 0, openDisputes: disputes,
  };
}

export const vendorProducts = (user: AuthUser) =>
  all('SELECT p.*, v.business_name, v.location, v.is_pro FROM products p JOIN vendors v ON v.user_id = p.vendor_id WHERE p.vendor_id = ? ORDER BY p.created_at DESC', user.id).map(productDto);

export const vendorOrders = (user: AuthUser) =>
  all('SELECT * FROM orders WHERE vendor_id = ? ORDER BY created_at DESC LIMIT 200', user.id).map((o) => orderDto(o));

export const vendorLedger = (user: AuthUser, limit = 200) =>
  all(`SELECT l.id, l.order_id orderId, l.kind, l.amount, l.created_at createdAt, p.name product FROM ledger_entries l
       JOIN orders o ON o.id = l.order_id JOIN products p ON p.id = o.product_id WHERE l.vendor_id = ? ORDER BY l.id DESC LIMIT ?`, user.id, limit);

/** Bank-ready CSV statement (spec: "export this data to Equity/KCB as proof of revenue"). */
export function ledgerCsv(user: AuthUser): string {
  const esc = (s: unknown) => `"${String(s).replace(/"/g, '""')}"`;
  const s = vendorSummary(user);
  const rows = vendorLedger(user, 5000).reverse();
  const head = [`GDM Digital Financial Ledger`, `Vendor,${esc(s.businessName)}`, `Generated,${new Date().toISOString()}`, `Total sales (KES),${s.totalSales}`, `Net earnings after commission (KES),${s.netEarnings}`, ''];
  const pays = all("SELECT created_at createdAt, id, amount FROM payouts WHERE user_id = ? AND kind = 'vendor_payout' AND status = 'success' ORDER BY created_at", user.id);
  return [...head, 'Date,Order,Item,Type,Amount (KES)', ...rows.map((r) => [r.createdAt, r.orderId, esc(r.product), r.kind, r.amount].join(',')), ...pays.map((p) => [p.createdAt, p.id, 'M-Pesa withdrawal', 'payout', -p.amount].join(','))].join('\n') + '\n';
}
