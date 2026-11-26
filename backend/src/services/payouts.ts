import { randomUUID } from 'node:crypto';
import { all, one, run, tx, nowIso } from '../db.ts';
import { config } from '../config.ts';
import { HttpError, v, type AuthUser } from '../http.ts';
import { initiateB2c, setB2cCompletionHandler, type B2cResult } from '../drivers.ts';

const RESERVING = "('pending_approval','queued','processing','success')"; // money that has left, or is about to leave, the vendor wallet

export const vendorReleased = (vendorId: string): number =>
  one("SELECT COALESCE(SUM(vendor_amount),0) s FROM orders WHERE vendor_id = ? AND status = 'released'", vendorId)!.s;
export const vendorReserved = (vendorId: string): number =>
  one(`SELECT COALESCE(SUM(amount),0) s FROM payouts WHERE kind = 'vendor_payout' AND user_id = ? AND status IN ${RESERVING}`, vendorId)!.s;
export const vendorAvailable = (vendorId: string): number => vendorReleased(vendorId) - vendorReserved(vendorId);

const dto = (p: Record<string, any>) => ({
  id: p.id, kind: p.kind, orderId: p.order_id, phone: p.phone.slice(0, 5) + '****' + p.phone.slice(-3), amount: p.amount, status: p.status,
  receipt: p.mpesa_receipt, resultDesc: p.result_desc, attempts: p.attempts, createdAt: p.created_at, completedAt: p.completed_at,
});

/** Vendor asks to withdraw from their released balance. Always paid to the number they registered with. */
export function requestVendorPayout(user: AuthUser, body: any) {
  const available = vendorAvailable(user.id);
  const amount = Number.isNaN(v.int(body.amount, 'amount', { optional: true })) ? available : v.int(body.amount, 'amount', { min: 1 });
  const id = tx(() => {
    const avail = vendorAvailable(user.id); // re-check under the write lock
    if (amount < config.payoutMinKes) throw new HttpError(400, 'below_minimum', `Minimum withdrawal is KES ${config.payoutMinKes}`);
    if (amount > avail) throw new HttpError(409, 'insufficient_balance', `Available balance is KES ${avail}`);
    const pid = randomUUID();
    run('INSERT INTO payouts (id, kind, user_id, phone, amount, status) VALUES (?,?,?,?,?,?)', pid, 'vendor_payout', user.id, user.phone, amount, config.payoutRequiresApproval ? 'pending_approval' : 'queued');
    return pid;
  });
  if (!config.payoutRequiresApproval) setImmediate(() => processPayout(id));
  return dto(one('SELECT * FROM payouts WHERE id = ?', id)!);
}

export const listPayouts = (user: AuthUser, status?: string | null) => {
  if (user.role === 'admin') {
    return (status ? all('SELECT * FROM payouts WHERE status = ? ORDER BY created_at DESC LIMIT 200', status) : all('SELECT * FROM payouts ORDER BY created_at DESC LIMIT 200'))
      .map((p) => ({ ...dto(p), userId: p.user_id, fullPhone: p.phone }));
  }
  return all('SELECT * FROM payouts WHERE user_id = ? ORDER BY created_at DESC LIMIT 100', user.id).map(dto);
};

export function approvePayout(admin: AuthUser, id: string) {
  tx(() => {
    const p = one('SELECT * FROM payouts WHERE id = ?', id);
    if (!p) throw new HttpError(404, 'not_found', 'Payout not found');
    if (p.status !== 'pending_approval') throw new HttpError(409, 'invalid_state', 'Only payouts awaiting approval can be approved');
    if (p.user_id === admin.id) throw new HttpError(403, 'forbidden', 'You cannot approve your own payout'); // four-eyes principle
    run("UPDATE payouts SET status = 'queued', approved_by = ?, updated_at = ? WHERE id = ?", admin.id, nowIso(), id);
  });
  setImmediate(() => processPayout(id));
  return dto(one('SELECT * FROM payouts WHERE id = ?', id)!);
}

export function rejectPayout(admin: AuthUser, id: string, body: any) {
  const note = v.str(body.note, 'note', { min: 3, max: 200 });
  return tx(() => {
    const p = one('SELECT * FROM payouts WHERE id = ?', id);
    if (!p) throw new HttpError(404, 'not_found', 'Payout not found');
    if (p.status !== 'pending_approval') throw new HttpError(409, 'invalid_state', 'Only payouts awaiting approval can be rejected');
    run("UPDATE payouts SET status = 'rejected', approved_by = ?, result_desc = ?, updated_at = ? WHERE id = ?", admin.id, note, nowIso(), id); // frees the reserved balance
    return dto(one('SELECT * FROM payouts WHERE id = ?', id)!);
  });
}

export function retryPayout(admin: AuthUser, id: string) {
  tx(() => {
    const p = one('SELECT * FROM payouts WHERE id = ?', id);
    if (!p) throw new HttpError(404, 'not_found', 'Payout not found');
    if (p.status !== 'failed') throw new HttpError(409, 'invalid_state', 'Only failed payouts can be retried');
    if (p.attempts >= 5) throw new HttpError(409, 'too_many_attempts', 'Retry limit reached: pay out manually and record it');
    if (p.kind === 'vendor_payout' && p.amount > vendorAvailable(p.user_id)) throw new HttpError(409, 'insufficient_balance', 'Vendor balance no longer covers this payout');
    run("UPDATE payouts SET status = 'queued', approved_by = ?, updated_at = ? WHERE id = ?", admin.id, nowIso(), id);
  });
  setImmediate(() => processPayout(id));
  return dto(one('SELECT * FROM payouts WHERE id = ?', id)!);
}

/** Sends the B2C request. Safe to call twice: only 'queued' rows are claimed, and the row id is the provider-side idempotency key. */
export async function processPayout(id: string): Promise<void> {
  const claimed = tx(() => {
    const p = one("SELECT * FROM payouts WHERE id = ? AND status = 'queued'", id);
    if (!p) return null;
    run("UPDATE payouts SET status = 'processing', attempts = attempts + 1, updated_at = ? WHERE id = ?", nowIso(), id);
    return p;
  });
  if (!claimed) return;
  try {
    const r = await initiateB2c(claimed.phone, claimed.amount, claimed.id, claimed.kind === 'refund' ? `GDM refund ${claimed.order_id}` : 'GDM vendor payout');
    run('UPDATE payouts SET conversation_id = ?, updated_at = ? WHERE id = ?', r.conversationId, nowIso(), id);
  } catch (err) {
    console.error(JSON.stringify({ level: 'error', msg: 'b2c_initiate_failed', payout: id, err: (err as Error).message }));
    run("UPDATE payouts SET status = 'failed', result_desc = ?, updated_at = ?, completed_at = ? WHERE id = ? AND status = 'processing'", (err as Error).message.slice(0, 200), nowIso(), nowIso(), id);
  }
}

/** Result webhook (or simulator). Idempotent. */
export function handleB2cResult(r: B2cResult): void {
  tx(() => {
    const p = one('SELECT * FROM payouts WHERE id = ?', r.originatorConversationId);
    if (!p) { console.warn(JSON.stringify({ level: 'warn', msg: 'b2c_result_for_unknown_payout', id: r.originatorConversationId })); return; }
    if (p.status !== 'processing') return; // duplicate or late result
    const now = nowIso();
    if (r.success && r.amount !== undefined && r.amount !== p.amount) {
      run("UPDATE payouts SET status = 'failed', result_desc = ?, updated_at = ?, completed_at = ? WHERE id = ?", `Amount mismatch: expected ${p.amount}, provider reports ${r.amount}. Verify manually before retrying.`, now, now, p.id);
      return;
    }
    if (r.success) run("UPDATE payouts SET status = 'success', mpesa_receipt = ?, conversation_id = COALESCE(?, conversation_id), result_desc = ?, updated_at = ?, completed_at = ? WHERE id = ?", r.receipt ?? null, r.conversationId ?? null, r.resultDesc, now, now, p.id);
    else run("UPDATE payouts SET status = 'failed', result_desc = ?, updated_at = ?, completed_at = ? WHERE id = ?", r.resultDesc, now, now, p.id);
  });
}
setB2cCompletionHandler(handleB2cResult);

/** Called inside the dispute-resolution transaction: records the refund owed; money moves after commit. */
export function createRefund(orderId: string, buyerId: string, amount: number): string | null {
  if (amount <= 0) return null;
  // refund goes back to the M-Pesa number that actually paid
  const pay = one("SELECT phone FROM payments WHERE order_id = ? AND status = 'success' AND reversed_at IS NULL ORDER BY completed_at DESC LIMIT 1", orderId);
  if (!pay) return null;
  const id = randomUUID();
  run("INSERT INTO payouts (id, kind, user_id, order_id, phone, amount, status) VALUES (?, 'refund', ?, ?, ?, ?, 'queued')", id, buyerId, orderId, pay.phone, amount);
  return id;
}
