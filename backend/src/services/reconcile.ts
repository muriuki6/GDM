import { all, one, run, tx, nowIso, addMinutes } from '../db.ts';
import { config } from '../config.ts';
import { HttpError, v, type AuthUser } from '../http.ts';
import { queryStk } from '../drivers.ts';
import { handleStkResult } from './orders.ts';

const PAID = "('in_escrow','dispatched','delivered','confirmed','released','disputed')";

/** Resolves payments stuck in 'pending' (lost/late webhook) by asking Safaricom directly. */
export async function reconcilePendingPayments(): Promise<number> {
  if (config.mpesa.driver !== 'daraja') return 0;
  const stale = all("SELECT * FROM payments WHERE status = 'pending' AND created_at < ? ORDER BY created_at LIMIT 25", addMinutes(nowIso(), -2));
  let resolved = 0;
  for (const p of stale) {
    try {
      const q = await queryStk(p.checkout_request_id);
      run('UPDATE payments SET queried_at = ? WHERE id = ?', nowIso(), p.id);
      if (q.state === 'pending') continue;
      handleStkResult({ checkoutRequestId: p.checkout_request_id, success: q.state === 'success', resultDesc: q.resultDesc, amount: p.amount, phone: p.phone });
      resolved++;
    } catch (e) { console.error(JSON.stringify({ level: 'error', msg: 'reconcile_query_failed', payment: p.id, err: (e as Error).message })); }
  }
  return resolved;
}

/** Everything finance should look at. `ok` is true only when every list is empty and the totals agree. */
export function reconciliationReport() {
  const stalePending = all("SELECT id, order_id orderId, amount, created_at createdAt FROM payments WHERE status = 'pending' AND created_at < ?", addMinutes(nowIso(), -10));
  const moneyWithoutOrder = all(`SELECT p.id, p.order_id orderId, p.amount, p.mpesa_receipt receipt, o.status orderStatus FROM payments p JOIN orders o ON o.id = p.order_id
    WHERE p.status = 'success' AND p.reversed_at IS NULL AND o.status IN ('pending_payment','expired','cancelled')`);
  const orderWithoutPayment = all(`SELECT o.id orderId, o.amount_due amount, o.status FROM orders o WHERE o.status IN ${PAID} AND o.amount_due > 0
    AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.id AND p.status = 'success' AND p.reversed_at IS NULL)`);
  const duplicates = all(`SELECT order_id orderId, COUNT(*) n, SUM(amount) amount FROM payments WHERE status = 'success' AND reversed_at IS NULL GROUP BY order_id HAVING n > 1`);
  const refundsOwed = all(`SELECT o.id orderId, o.amount_due amount FROM orders o WHERE o.status = 'refunded' AND o.amount_due > 0
    AND NOT EXISTS (SELECT 1 FROM payouts r WHERE r.order_id = o.id AND r.kind = 'refund' AND r.status = 'success')`);
  const payoutsStuck = all("SELECT id, kind, amount, status, updated_at updatedAt FROM payouts WHERE status = 'processing' AND updated_at < ?", addMinutes(nowIso(), -30));
  const payoutsFailed = all("SELECT id, kind, amount, result_desc reason, attempts FROM payouts WHERE status = 'failed'");
  const received = one("SELECT COALESCE(SUM(amount),0) s FROM payments WHERE status = 'success' AND reversed_at IS NULL")!.s;
  const expected = one(`SELECT COALESCE(SUM(amount_due),0) s FROM orders WHERE status IN ${PAID} OR status = 'refunded'`)!.s;
  const paidOut = one("SELECT COALESCE(SUM(amount),0) s FROM payouts WHERE status = 'success'")!.s;
  const report = {
    generatedAt: nowIso(),
    totals: { receivedKes: received, expectedKes: expected, differenceKes: received - expected, paidOutKes: paidOut },
    stalePending, moneyWithoutOrder, orderWithoutPayment, duplicates, refundsOwed, payoutsStuck, payoutsFailed,
  };
  const lists = [stalePending, moneyWithoutOrder, orderWithoutPayment, duplicates, refundsOwed, payoutsStuck, payoutsFailed];
  return { ...report, ok: lists.every((l) => l.length === 0) && received === expected };
}

/**
 * Ops records that Safaricom reversed a customer's payment (reversals do not reach us as webhooks).
 * Before delivery the order is cancelled and the item re-listed; after delivery/confirmation the order is frozen as a dispute;
 * after escrow release the vendor has already been credited, so it is flagged for manual recovery.
 */
export function reversePayment(admin: AuthUser, orderId: string, body: any) {
  const reason = v.str(body.reason, 'reason', { min: 5, max: 300 });
  return tx(() => {
    const o = one('SELECT * FROM orders WHERE id = ?', orderId);
    if (!o) throw new HttpError(404, 'not_found', 'Order not found');
    const pay = one("SELECT * FROM payments WHERE order_id = ? AND status = 'success' AND reversed_at IS NULL ORDER BY completed_at DESC LIMIT 1", orderId);
    if (!pay) throw new HttpError(409, 'no_payment', 'No settled payment to reverse on this order');
    const now = nowIso();
    run('UPDATE payments SET reversed_at = ?, reversal_reason = ? WHERE id = ?', now, reason, pay.id);
    const ev = (status: string, note: string) => run('INSERT INTO order_events (order_id, status, note, actor_id) VALUES (?,?,?,?)', orderId, status, note, admin.id);
    let outcome: string;
    if (['in_escrow', 'dispatched'].includes(o.status)) {
      run("UPDATE orders SET status = 'cancelled' WHERE id = ?", orderId);
      run("UPDATE products SET status = 'active' WHERE id = ?", o.product_id);
      run("INSERT INTO ledger_entries (vendor_id, order_id, kind, amount) VALUES (?,?, 'refund', ?)", o.vendor_id, orderId, -o.vendor_amount);
      if (o.points_redeemed > 0) {
        run('UPDATE users SET points_balance = points_balance + ? WHERE id = ?', o.points_redeemed, o.buyer_id);
        run('INSERT INTO points_transactions (user_id, delta, reason, ref) VALUES (?,?,?,?)', o.buyer_id, o.points_redeemed, 'payment_reversed_points_restored', orderId);
      }
      ev('cancelled', `Payment reversed by M-Pesa: ${reason}. Order cancelled, item re-listed.`); outcome = 'cancelled';
    } else if (['delivered', 'confirmed'].includes(o.status)) {
      run("UPDATE orders SET status = 'disputed', dispute_reason = ? WHERE id = ?", `Payment reversed after delivery: ${reason}`, orderId);
      ev('disputed', `Payment reversed after delivery: ${reason}. Escrow frozen for review.`); outcome = 'frozen';
    } else {
      ev('payment_flagged', `Payment reversed after escrow release: ${reason}. Vendor recovery required.`); outcome = 'recovery_required';
    }
    return { orderId, outcome };
  });
}
