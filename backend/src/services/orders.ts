import { randomUUID, randomInt } from 'node:crypto';
import { all, one, run, tx, nowIso, addMinutes, addHours, addMonths } from '../db.ts';
import { config } from '../config.ts';
import { HttpError, bad, v, type AuthUser } from '../http.ts';
import { initiateStk, setStkCompletionHandler, type StkResult } from '../drivers.ts';
import { normalizePhone, rateLimit } from '../security.ts';
import { pointsFor, impactFor, estimateWeightKg as _w } from '../rules.ts';
import { createRefund, processPayout } from './payouts.ts';

type Order = Record<string, any>;

const PAID_STATES = ['in_escrow', 'dispatched', 'delivered', 'confirmed', 'released', 'disputed'];
export const estimateWeightKg = _w;

function event(orderId: string, status: string, note: string | null, actorId: string | null) {
  run('INSERT INTO order_events (order_id, status, note, actor_id) VALUES (?,?,?,?)', orderId, status, note, actorId);
}
const newOrderId = () => {
  for (let i = 0; i < 10; i++) {
    const id = `GDM-${nowIso().slice(0, 10).replace(/-/g, '')}-${String(randomInt(1000, 10000))}`;
    if (!one('SELECT 1 AS x FROM orders WHERE id = ?', id)) return id;
  }
  return `GDM-${Date.now()}`;
};

export function orderDto(o: Order, withEvents = false) {
  const prod = one('SELECT name, image, category, grade, service_life_months FROM products WHERE id = ?', o.product_id)!;
  const vendor = one('SELECT business_name, location FROM vendors WHERE user_id = ?', o.vendor_id)!;
  return {
    id: o.id, status: o.status, price: o.price, commission: o.commission, vendorAmount: o.vendor_amount, pointsRedeemed: o.points_redeemed, amountDue: o.amount_due,
    createdAt: o.created_at, expiresAt: o.expires_at, paidAt: o.paid_at, dispatchedAt: o.dispatched_at, deliveredAt: o.delivered_at, confirmedAt: o.confirmed_at, releaseAt: o.release_at, releasedAt: o.released_at,
    disputeReason: o.dispute_reason, resolution: o.resolution,
    impact: impactFor(`${prod.category} ${prod.name}`), escrowReleaseHours: config.escrowReleaseHours, returnPointsEstimate: pointsFor(o.price).net, serviceLifeMonths: prod.service_life_months,
    payment: one("SELECT status, mpesa_receipt receipt FROM payments WHERE order_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1", o.id) ?? null,
    product: { id: o.product_id, name: prod.name, image: prod.image, category: prod.category, grade: prod.grade }, seller: { id: o.vendor_id, name: vendor.business_name, location: vendor.location },
    ...(withEvents ? { events: all('SELECT status, note, created_at createdAt FROM order_events WHERE order_id = ? ORDER BY id', o.id) } : {}),
  };
}

function loadOrderFor(user: AuthUser, id: string): Order {
  const o = one('SELECT * FROM orders WHERE id = ?', id);
  const allowed = o && (user.role === 'admin' || o.buyer_id === user.id || o.vendor_id === user.id);
  if (!allowed) throw new HttpError(404, 'not_found', 'Order not found'); // 404 (not 403) so IDs can't be probed
  return o;
}

export function getOrder(user: AuthUser, id: string) { return orderDto(loadOrderFor(user, id), true); }
export const listMyOrders = (user: AuthUser) =>
  all('SELECT * FROM orders WHERE buyer_id = ? ORDER BY created_at DESC LIMIT 100', user.id).map((o) => orderDto(o));

// ------------------------------------------------------------------ create
export function createOrder(user: AuthUser, body: any) {
  if (user.role === 'admin') throw new HttpError(403, 'forbidden', 'Admin accounts cannot place orders');
  const productId = v.str(body.productId, 'productId', { max: 64 });
  const redeemReq = Number.isNaN(v.int(body.redeemPoints, 'redeemPoints', { optional: true })) ? 0 : v.int(body.redeemPoints, 'redeemPoints');
  const order = tx(() => {
    const p = one('SELECT * FROM products WHERE id = ?', productId);
    if (!p) throw new HttpError(404, 'not_found', 'Product not found');
    if (p.vendor_id === user.id) throw bad('You cannot buy your own listing', 'own_listing');
    if (p.status !== 'active') throw new HttpError(409, 'unavailable', 'This item is no longer available');
    const buyer = one('SELECT points_balance FROM users WHERE id = ?', user.id)!;
    const redeem = Math.min(redeemReq, buyer.points_balance, p.price);
    const commission = Math.round(p.price * config.commissionRate);
    const id = newOrderId();
    const now = nowIso();
    run(`INSERT INTO orders (id, buyer_id, product_id, vendor_id, price, commission, vendor_amount, points_redeemed, amount_due, status, expires_at)
         VALUES (?,?,?,?,?,?,?,?,?, 'pending_payment', ?)`, id, user.id, p.id, p.vendor_id, p.price, commission, p.price - commission, redeem, p.price - redeem, addMinutes(now, config.orderHoldMinutes));
    run("UPDATE products SET status = 'reserved' WHERE id = ?", p.id);
    if (redeem > 0) {
      run('UPDATE users SET points_balance = points_balance - ? WHERE id = ?', redeem, user.id);
      run('INSERT INTO points_transactions (user_id, delta, reason, ref) VALUES (?,?,?,?)', user.id, -redeem, 'redeemed_at_checkout', id);
    }
    event(id, 'pending_payment', 'Order created; item reserved', user.id);
    return one('SELECT * FROM orders WHERE id = ?', id)!;
  });
  if (order.amount_due === 0) tx(() => markPaid(order.id, null)); // fully covered by Eco-Points
  return orderDto(one('SELECT * FROM orders WHERE id = ?', order.id)!, true);
}

// ------------------------------------------------------------------ payment
export async function startPayment(user: AuthUser, orderId: string, body: any) {
  const o = loadOrderFor(user, orderId);
  if (o.buyer_id !== user.id) throw new HttpError(403, 'forbidden', 'Only the buyer can pay for this order');
  if (o.status !== 'pending_payment') throw new HttpError(409, 'invalid_state', 'This order is not awaiting payment');
  if (o.expires_at < nowIso()) throw new HttpError(409, 'expired', 'Order hold expired. Please start again.');
  if (o.amount_due <= 0) throw new HttpError(409, 'invalid_state', 'Nothing to pay');
  const phone = normalizePhone(body.phone);
  if (!phone) throw bad('Enter a valid M-Pesa number', 'invalid_phone');
  if (!rateLimit(`stk:${orderId}`, 5, 10 * 60_000)) throw new HttpError(429, 'rate_limited', 'Too many payment attempts for this order');
  const inflight = one("SELECT 1 AS x FROM payments WHERE order_id = ? AND status = 'pending' AND created_at > ?", orderId, addMinutes(nowIso(), -1));
  if (inflight) throw new HttpError(409, 'payment_in_progress', 'A payment prompt was just sent. Check your phone.');

  let init;
  try { init = await initiateStk(phone, o.amount_due, orderId, 'GDM order'); }
  catch (err) {
    console.error(JSON.stringify({ level: 'error', msg: 'stk_initiate_failed', order: orderId, err: (err as Error).message }));
    throw new HttpError(502, 'payment_provider_error', 'Could not reach M-Pesa. Please try again shortly.');
  }
  const id = randomUUID();
  run('INSERT INTO payments (id, order_id, phone, amount, merchant_request_id, checkout_request_id) VALUES (?,?,?,?,?,?)', id, orderId, phone, o.amount_due, init.merchantRequestId, init.checkoutRequestId);
  return { paymentId: id, status: 'pending', checkoutRequestId: init.checkoutRequestId, message: 'Enter your M-Pesa PIN on your phone to complete payment' };
}

export function paymentStatus(user: AuthUser, orderId: string) {
  const o = loadOrderFor(user, orderId);
  const p = one('SELECT status, result_desc, mpesa_receipt FROM payments WHERE order_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1', orderId);
  return { orderStatus: o.status, paymentStatus: p?.status ?? 'none', message: p?.result_desc ?? null, receipt: p?.mpesa_receipt ?? null };
}

/** Called by the M-Pesa webhook (or the dev simulator). Idempotent. */
export function handleStkResult(r: StkResult): void {
  tx(() => {
    const pay = one('SELECT * FROM payments WHERE checkout_request_id = ?', r.checkoutRequestId);
    if (!pay) { console.warn(JSON.stringify({ level: 'warn', msg: 'callback_for_unknown_checkout', id: r.checkoutRequestId })); return; }
    if (pay.status !== 'pending') return; // duplicate callback
    const now = nowIso();
    if (!r.success) {
      run("UPDATE payments SET status = 'failed', result_desc = ?, completed_at = ? WHERE id = ?", r.resultDesc, now, pay.id);
      return;
    }
    if (r.amount !== undefined && r.amount !== pay.amount) {
      run("UPDATE payments SET status = 'failed', result_desc = ?, completed_at = ? WHERE id = ?", `Amount mismatch (expected ${pay.amount}, got ${r.amount})`, now, pay.id);
      event(pay.order_id, 'payment_flagged', `M-Pesa receipt ${r.receipt} amount mismatch: needs manual review`, null);
      return;
    }
    run("UPDATE payments SET status = 'success', mpesa_receipt = ?, result_desc = ?, completed_at = ? WHERE id = ?", r.receipt ?? null, r.resultDesc, now, pay.id);
    markPaid(pay.order_id, r.receipt ?? null);
  });
}
setStkCompletionHandler(handleStkResult);

/** Must run inside tx(). Moves funds into escrow: 90% held for the vendor, commission to GDM wallet. */
function markPaid(orderId: string, receipt: string | null) {
  const o = one('SELECT * FROM orders WHERE id = ?', orderId)!;
  const p = one('SELECT * FROM products WHERE id = ?', o.product_id)!;
  if (o.status === 'pending_payment') {
    // normal path
  } else if (['expired', 'cancelled'].includes(o.status) && p.status === 'active') {
    // payment landed after the hold lapsed but the item is still free: honour it
  } else {
    event(orderId, 'payment_flagged', `Duplicate/late payment ${receipt ?? ''} received while order is ${o.status}: refund required`, null);
    return;
  }
  const now = nowIso();
  run("UPDATE orders SET status = 'in_escrow', paid_at = ? WHERE id = ?", now, orderId);
  run("UPDATE products SET status = 'sold' WHERE id = ?", o.product_id);
  run("INSERT INTO ledger_entries (vendor_id, order_id, kind, amount) VALUES (?,?, 'sale', ?)", o.vendor_id, orderId, o.price);
  run("INSERT INTO ledger_entries (vendor_id, order_id, kind, amount) VALUES (?,?, 'commission', ?)", o.vendor_id, orderId, -o.commission);
  event(orderId, 'in_escrow', receipt ? `Payment received (M-Pesa ${receipt}); funds held in escrow` : 'Paid with Eco-Points; held in escrow', null);
}

// ------------------------------------------------------------------ fulfilment
export function advanceOrder(user: AuthUser, orderId: string, body: any) {
  const next = v.oneOf(body.status, 'status', ['dispatched', 'delivered'] as const);
  return tx(() => {
    const o = loadOrderFor(user, orderId);
    if (user.role === 'buyer') throw new HttpError(403, 'forbidden', 'Not allowed');
    if (next === 'dispatched') {
      if (user.role === 'vendor' && o.vendor_id !== user.id) throw new HttpError(403, 'forbidden', 'Not your order');
      if (o.status !== 'in_escrow') throw new HttpError(409, 'invalid_state', 'Only paid orders can be dispatched');
      run("UPDATE orders SET status = 'dispatched', dispatched_at = ? WHERE id = ?", nowIso(), orderId);
      event(orderId, 'dispatched', body.note ?? 'Handed to GDM hub for delivery', user.id);
    } else {
      if (user.role !== 'admin') throw new HttpError(403, 'forbidden', 'Delivery is confirmed by GDM operations');
      if (!['in_escrow', 'dispatched'].includes(o.status)) throw new HttpError(409, 'invalid_state', 'Order cannot be marked delivered from its current status');
      const now = nowIso();
      run("UPDATE orders SET status = 'delivered', delivered_at = ? WHERE id = ?", now, orderId);
      event(orderId, 'delivered', body.note ?? 'Delivered to buyer', user.id);
      // Service life starts at delivery: the item enters the buyer's Sustainable Closet.
      const p = one('SELECT * FROM products WHERE id = ?', o.product_id)!;
      run(`INSERT OR IGNORE INTO closet_items (id, user_id, order_id, product_id, acquired_at, service_life_end, weight_kg) VALUES (?,?,?,?,?,?,?)`,
        randomUUID(), o.buyer_id, orderId, o.product_id, now, addMonths(now, p.service_life_months), estimateWeightKg(`${p.category} ${p.name}`));
    }
    return orderDto(one('SELECT * FROM orders WHERE id = ?', orderId)!, true);
  });
}

export function confirmOrder(user: AuthUser, orderId: string) {
  return tx(() => {
    const o = loadOrderFor(user, orderId);
    if (o.buyer_id !== user.id) throw new HttpError(403, 'forbidden', 'Only the buyer can confirm');
    if (o.status !== 'delivered') throw new HttpError(409, 'invalid_state', 'You can confirm once the order is delivered');
    const now = nowIso();
    run("UPDATE orders SET status = 'confirmed', confirmed_at = ?, release_at = ? WHERE id = ?", now, addHours(now, config.escrowReleaseHours), orderId);
    event(orderId, 'confirmed', `Buyer confirmed "Order Satisfactory"; escrow releases in ${config.escrowReleaseHours}h`, user.id);
    return orderDto(one('SELECT * FROM orders WHERE id = ?', orderId)!, true);
  });
}

export function disputeOrder(user: AuthUser, orderId: string, body: any) {
  const reason = v.str(body.reason, 'reason', { min: 5, max: 500 });
  return tx(() => {
    const o = loadOrderFor(user, orderId);
    if (o.buyer_id !== user.id) throw new HttpError(403, 'forbidden', 'Only the buyer can dispute');
    if (!['delivered', 'confirmed'].includes(o.status)) throw new HttpError(409, 'invalid_state', 'Disputes can be opened after delivery and before escrow release');
    run("UPDATE orders SET status = 'disputed', dispute_reason = ? WHERE id = ?", reason, orderId);
    event(orderId, 'disputed', reason, user.id);
    return orderDto(one('SELECT * FROM orders WHERE id = ?', orderId)!, true);
  });
}

export function resolveDispute(admin: AuthUser, orderId: string, body: any) {
  const resolution = v.oneOf(body.resolution, 'resolution', ['refund', 'release'] as const);
  let refundId: string | null = null;
  const result = tx(() => {
    const o = one('SELECT * FROM orders WHERE id = ?', orderId);
    if (!o) throw new HttpError(404, 'not_found', 'Order not found');
    if (o.status !== 'disputed') throw new HttpError(409, 'invalid_state', 'Order is not disputed');
    if (resolution === 'refund') {
      run("UPDATE orders SET status = 'refunded', resolution = 'refund' WHERE id = ?", orderId);
      run("INSERT INTO ledger_entries (vendor_id, order_id, kind, amount) VALUES (?,?, 'refund', ?)", o.vendor_id, orderId, -o.vendor_amount);
      if (o.points_redeemed > 0) {
        run('UPDATE users SET points_balance = points_balance + ? WHERE id = ?', o.points_redeemed, o.buyer_id);
        run('INSERT INTO points_transactions (user_id, delta, reason, ref) VALUES (?,?,?,?)', o.buyer_id, o.points_redeemed, 'refund_points_restored', orderId);
      }
      run("UPDATE closet_items SET status = 'returned', returned_at = ?, points_earned = 0 WHERE order_id = ? AND status = 'active'", nowIso(), orderId);
      refundId = createRefund(orderId, o.buyer_id, o.amount_due); // paid via Daraja B2C after this transaction commits
      event(orderId, 'refunded', (refundId ? `Refund of KES ${o.amount_due} queued to the paying M-Pesa number. ` : o.amount_due > 0 ? 'No settled M-Pesa payment found: refund must be handled manually. ' : 'Order was paid entirely with Eco-Points (restored). ') + (body.note ?? ''), admin.id);
    } else {
      run("UPDATE orders SET status = 'confirmed', resolution = 'release', confirmed_at = ?, release_at = ? WHERE id = ?", nowIso(), nowIso(), orderId);
      event(orderId, 'confirmed', `Dispute resolved in vendor's favour. ${body.note ?? ''}`.trim(), admin.id);
      releaseOne(orderId);
    }
    return orderDto(one('SELECT * FROM orders WHERE id = ?', orderId)!, true);
  });
  if (refundId) setImmediate(() => processPayout(refundId!));
  return result;
}

// ------------------------------------------------------------------ background jobs
function releaseOne(orderId: string) {
  const o = one("SELECT * FROM orders WHERE id = ? AND status = 'confirmed'", orderId);
  if (!o) return;
  run("UPDATE orders SET status = 'released', released_at = ? WHERE id = ?", nowIso(), orderId);
  run("INSERT INTO ledger_entries (vendor_id, order_id, kind, amount) VALUES (?,?, 'escrow_release', ?)", o.vendor_id, orderId, o.vendor_amount);
  event(orderId, 'released', `KES ${o.vendor_amount} released to vendor wallet`, null);
}

export function releaseDueEscrow(): number {
  return tx(() => {
    const due = all("SELECT id FROM orders WHERE status = 'confirmed' AND release_at <= ?", nowIso());
    due.forEach((d) => releaseOne(d.id));
    return due.length;
  });
}

export function expirePendingOrders(): number {
  return tx(() => {
    const now = nowIso();
    const stale = all(`SELECT * FROM orders o WHERE status = 'pending_payment' AND expires_at <= ?
      AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.id AND p.status = 'pending' AND p.created_at > ?)`, now, addMinutes(now, -3));
    for (const o of stale) {
      run("UPDATE orders SET status = 'expired' WHERE id = ?", o.id);
      run("UPDATE products SET status = 'active' WHERE id = ? AND status = 'reserved'", o.product_id);
      if (o.points_redeemed > 0) {
        run('UPDATE users SET points_balance = points_balance + ? WHERE id = ?', o.points_redeemed, o.buyer_id);
        run('INSERT INTO points_transactions (user_id, delta, reason, ref) VALUES (?,?,?,?)', o.buyer_id, o.points_redeemed, 'order_expired_points_restored', o.id);
      }
      event(o.id, 'expired', 'Payment not completed in time; item released back to the shop', null);
    }
    return stale.length;
  });
}

/** Optional rule: confirm on the buyer's behalf if they stay silent (disabled unless AUTO_CONFIRM_HOURS > 0). */
export function autoConfirmDelivered(): number {
  if (config.autoConfirmHours <= 0) return 0;
  return tx(() => {
    const now = nowIso();
    const due = all("SELECT id FROM orders WHERE status = 'delivered' AND delivered_at <= ?", addHours(now, -config.autoConfirmHours));
    for (const d of due) {
      run("UPDATE orders SET status = 'confirmed', confirmed_at = ?, release_at = ? WHERE id = ?", now, addHours(now, config.escrowReleaseHours), d.id);
      event(d.id, 'confirmed', `Auto-confirmed after ${config.autoConfirmHours}h without a response; escrow releases in ${config.escrowReleaseHours}h`, null);
    }
    return due.length;
  });
}
export { PAID_STATES };
