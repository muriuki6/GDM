import { randomUUID } from 'node:crypto';
import { all, one, run, nowIso } from '../db.ts';
import { HttpError, bad, v } from '../http.ts';
import { pointsFor } from '../rules.ts';

export function productDto(r: Record<string, any>) {
  return {
    id: r.id, name: r.name, category: r.category, price: r.price, image: r.image, grade: r.grade,
    serviceLife: r.service_life_months, isEcoCertified: !!r.is_eco_certified, fabricType: r.fabric_type,
    origin: r.origin, importerId: r.importer_id, kebsCertified: !!r.kebs_certified,
    measurements: JSON.parse(r.measurements), defects: JSON.parse(r.defects), transparencyScore: r.transparency_score,
    returnPointsEstimate: pointsFor(r.price).net, status: r.status, createdAt: r.created_at, vendor: r.business_name ? { id: r.vendor_id, name: r.business_name, location: r.location, isPro: !!r.is_pro } : undefined,
  };
}

const SORTS: Record<string, string> = {
  newest: 'p.created_at DESC', price_asc: 'p.price ASC', price_desc: 'p.price DESC', transparency: 'p.transparency_score DESC',
};

export function listProducts(q: URLSearchParams) {
  const where = ["p.status = 'active'"];
  const args: any[] = [];
  const search = (q.get('q') ?? '').trim().slice(0, 80);
  if (search) { where.push('(p.name LIKE ? ESCAPE \'\\\' OR p.category LIKE ? ESCAPE \'\\\' OR p.fabric_type LIKE ? ESCAPE \'\\\')'); const s = `%${search.replace(/[%_\\]/g, '\\$&')}%`; args.push(s, s, s); }
  const category = q.get('category'); if (category && category !== 'All') { where.push('p.category = ?'); args.push(category); }
  const grade = q.get('grade'); if (grade) { if (!['A', 'B', 'C'].includes(grade)) throw bad('grade must be A, B or C'); where.push('p.grade = ?'); args.push(grade); }
  if (q.get('eco') === 'true') where.push('p.is_eco_certified = 1');
  const min = q.get('minPrice'), max = q.get('maxPrice');
  if (min) { where.push('p.price >= ?'); args.push(v.int(min, 'minPrice')); }
  if (max) { where.push('p.price <= ?'); args.push(v.int(max, 'maxPrice')); }
  // GDM Pro vendors get priority placement (spec: "items appear first in search results")
  const order = `v.is_pro DESC, ${SORTS[q.get('sort') ?? 'newest'] ?? SORTS.newest}`;
  const limit = Math.min(Number(q.get('limit') ?? 50) || 50, 100), offset = Math.max(Number(q.get('offset') ?? 0) || 0, 0);
  const base = `FROM products p JOIN vendors v ON v.user_id = p.vendor_id WHERE ${where.join(' AND ')}`;
  const total = one(`SELECT COUNT(*) c ${base}`, ...args)!.c;
  const rows = all(`SELECT p.*, v.business_name, v.location, v.is_pro ${base} ORDER BY ${order} LIMIT ? OFFSET ?`, ...args, limit, offset);
  return { total, items: rows.map(productDto) };
}

export const listCategories = () => all("SELECT category name, COUNT(*) count FROM products WHERE status = 'active' GROUP BY category ORDER BY category");

export function getProduct(id: string, viewer?: { id: string; role: string } | null) {
  const r = one('SELECT p.*, v.business_name, v.location, v.is_pro FROM products p JOIN vendors v ON v.user_id = p.vendor_id WHERE p.id = ?', id);
  if (!r) throw new HttpError(404, 'not_found', 'Product not found');
  const owner = viewer && (viewer.role === 'admin' || viewer.id === r.vendor_id);
  if (!['active', 'reserved', 'sold'].includes(r.status) && !owner) throw new HttpError(404, 'not_found', 'Product not found');
  return productDto(r);
}

/** Digital Product Passport payload (what the QR code encodes / links to). */
export function passport(id: string) {
  const p = getProduct(id);
  return {
    passportId: `DPP-${p.id}`, productId: p.id, name: p.name, fabricType: p.fabricType, originBale: p.origin, importerId: p.importerId,
    grade: p.grade, predictedServiceLifeMonths: p.serviceLife, kebsCertified: p.kebsCertified, transparencyScore: p.transparencyScore,
    defects: p.defects, measurementsCm: p.measurements, vendor: p.vendor,
  };
}

export function createListing(vendorId: string, b: any) {
  const id = 'prod-' + randomUUID().slice(0, 8);
  const meas: Record<string, number> = {};
  for (const k of ['chest', 'length', 'shoulders', 'waist']) if (b.measurements?.[k] !== undefined) meas[k] = v.int(b.measurements[k], k, { min: 1, max: 300 });
  const defects = Array.isArray(b.defects) ? b.defects.slice(0, 10).map((d: unknown) => v.str(d, 'defect', { max: 120 })) : [];
  run(`INSERT INTO products (id, vendor_id, name, category, price, image, grade, service_life_months, is_eco_certified, fabric_type, origin, importer_id, kebs_certified, measurements, defects, transparency_score, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'pending_qc')`,
    id, vendorId, v.str(b.name, 'name', { max: 100 }), v.str(b.category, 'category', { max: 50 }), v.int(b.price, 'price', { min: 50, max: 500000 }),
    v.str(b.image, 'image', { max: 500 }), v.oneOf(b.grade, 'grade', ['A', 'B', 'C'] as const), v.int(b.serviceLife, 'serviceLife', { min: 1, max: 120 }),
    b.isEcoCertified ? 1 : 0, v.str(b.fabricType, 'fabricType', { max: 80 }), v.str(b.origin, 'origin', { max: 80 }), v.str(b.importerId, 'importerId', { max: 40 }),
    0, JSON.stringify(meas), JSON.stringify(defects), 0);
  return getProduct(id, { id: vendorId, role: 'vendor' });
}

/** QC Hub decision: only an admin/hub specialist can activate a listing and issue its passport. */
export function reviewListing(id: string, b: any) {
  const p = one('SELECT * FROM products WHERE id = ?', id);
  if (!p) throw new HttpError(404, 'not_found', 'Product not found');
  if (p.status !== 'pending_qc') throw bad('Only listings awaiting QC can be reviewed', 'invalid_state');
  const decision = v.oneOf(b.decision, 'decision', ['approve', 'reject'] as const);
  if (decision === 'approve') {
    const score = v.int(b.transparencyScore, 'transparencyScore', { min: 0, max: 100 });
    const life = Number.isNaN(v.int(b.serviceLifeMonths, 'serviceLifeMonths', { min: 1, max: 120, optional: true })) ? p.service_life_months : v.int(b.serviceLifeMonths, 'serviceLifeMonths', { min: 1, max: 120 });
    run("UPDATE products SET status = 'active', kebs_certified = ?, transparency_score = ?, qc_note = ?, service_life_months = ? WHERE id = ?", b.kebsCertified ? 1 : 0, score, b.note ?? null, life, id);
  } else {
    run("UPDATE products SET status = 'rejected', qc_note = ? WHERE id = ?", v.str(b.note, 'note', { max: 300 }), id);
  }
  return getProduct(id, { id: 'admin', role: 'admin' });
}
