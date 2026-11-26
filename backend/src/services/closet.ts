import { all, one, run, tx, nowIso } from '../db.ts';
import { config } from '../config.ts';
import { HttpError, v, type AuthUser } from '../http.ts';
import { productDto } from './catalog.ts';
import { pointsFor } from '../rules.ts';

const DAY = 86_400_000;

export { pointsFor };

function itemDto(r: Record<string, any>) {
  const totalDays = Math.max(1, Math.round((Date.parse(r.service_life_end) - Date.parse(r.acquired_at)) / DAY));
  const msLeft = Date.parse(r.service_life_end) - Date.now();
  const daysRemaining = Math.max(0, Math.ceil(msLeft / DAY));
  const eligibleFrom = new Date(Date.parse(r.service_life_end) - totalDays * config.returnWindowRatio * DAY).toISOString();
  const pts = pointsFor(r.price);
  return {
    id: r.id, orderId: r.order_id, status: r.status, weightKg: r.weight_kg, acquiredAt: r.acquired_at, serviceLifeEnd: r.service_life_end,
    totalDays, daysRemaining, expired: msLeft <= 0, returnEligible: r.status === 'active' && new Date().toISOString() >= eligibleFrom, returnEligibleFrom: eligibleFrom,
    pointsEarnable: pts.net, processingFee: pts.fee, pointsEarned: r.points_earned, returnedAt: r.returned_at,
    product: productDto(r.product_row),
  };
}

export function listCloset(user: AuthUser) {
  const rows = all(`SELECT c.*, p.price FROM closet_items c JOIN products p ON p.id = c.product_id WHERE c.user_id = ? ORDER BY c.acquired_at DESC`, user.id);
  const items = rows.map((r) => itemDto({ ...r, product_row: one('SELECT p.*, v.business_name, v.location, v.is_pro FROM products p JOIN vendors v ON v.user_id = p.vendor_id WHERE p.id = ?', r.product_id)! }));
  const bal = one('SELECT points_balance FROM users WHERE id = ?', user.id)!.points_balance;
  const returned = rows.filter((r) => r.status === 'returned');
  return {
    pointsBalance: bal, // 1 point = KES 1
    stats: { wasteDivertedKg: Math.round(returned.reduce((s, r) => s + r.weight_kg, 0) * 100) / 100, itemsReturned: returned.length, activeItems: items.filter((i) => i.status === 'active').length },
    items,
  };
}

export function returnItem(user: AuthUser, itemId: string, body: any) {
  const point = v.str(body.collectionPoint, 'collectionPoint', { max: 100, optional: true }) || 'GDM Hub, Gikomba';
  return tx(() => {
    const r = one('SELECT c.*, p.price FROM closet_items c JOIN products p ON p.id = c.product_id WHERE c.id = ?', itemId);
    if (!r || r.user_id !== user.id) throw new HttpError(404, 'not_found', 'Closet item not found');
    if (r.status !== 'active') throw new HttpError(409, 'already_returned', 'This item has already been returned');
    const dto = itemDto({ ...r, product_row: one('SELECT p.*, NULL business_name, NULL location FROM products p WHERE p.id = ?', r.product_id)! });
    if (!dto.returnEligible) throw new HttpError(409, 'not_yet_eligible', `Items become returnable for points from ${dto.returnEligibleFrom.slice(0, 10)}`);
    const { net } = pointsFor(r.price);
    run("UPDATE closet_items SET status = 'returned', returned_at = ?, collection_point = ?, points_earned = ? WHERE id = ?", nowIso(), point, net, itemId);
    run('UPDATE users SET points_balance = points_balance + ? WHERE id = ?', net, user.id);
    run('INSERT INTO points_transactions (user_id, delta, reason, ref) VALUES (?,?,?,?)', user.id, net, 'garment_returned', itemId);
    return { returned: true, pointsEarned: net, pointsBalance: one('SELECT points_balance b FROM users WHERE id = ?', user.id)!.b, collectionPoint: point };
  });
}

export const pointsHistory = (user: AuthUser) =>
  all('SELECT delta, reason, ref, created_at createdAt FROM points_transactions WHERE user_id = ? ORDER BY id DESC LIMIT 100', user.id);
