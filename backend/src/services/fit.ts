import { one } from '../db.ts';
import { HttpError, v } from '../http.ts';

/**
 * Transparent size-matching HEURISTIC (not machine learning).
 * Estimates the wearer's chest/waist/shoulders from height + weight with a simple anthropometric
 * approximation, then compares to the garment measurements recorded at the QC Hub.
 * Replace with a trained model once GDM has real fit/return data.
 */
export function estimateFit(body: any) {
  const p = one('SELECT * FROM products WHERE id = ?', v.str(body.productId, 'productId'));
  if (!p) throw new HttpError(404, 'not_found', 'Product not found');
  const h = v.int(body.heightCm, 'heightCm', { min: 120, max: 220 });
  const w = v.int(body.weightKg, 'weightKg', { min: 30, max: 200 });
  const bmi = w / (h / 100) ** 2;
  const body_ = { chest: 0.55 * h + 2.2 * (bmi - 22) + 8, waist: 0.4 * h + 2.6 * (bmi - 22) + 8, shoulders: 0.235 * h + 0.2 * (bmi - 22) + 4.5, length: 0.4 * h };
  const garment: Record<string, number> = JSON.parse(p.measurements);
  // Comfort allowance a garment needs over body measurement (cm)
  const ease: Record<string, [number, number]> = { chest: [6, 16], waist: [2, 10], shoulders: [0, 4], length: [-6, 14] };
  const rows = Object.entries(garment).filter(([k]) => k in ease).map(([k, g]) => {
    const [lo, hi] = ease[k];
    // garment waist is often recorded in inches for trousers/skirts
    const gv = k === 'waist' && g < 60 ? g * 2.54 : g;
    const diff = gv - (body_ as any)[k];
    const score = diff >= lo && diff <= hi ? 100 : Math.max(0, 100 - Math.abs(diff < lo ? diff - lo : diff - hi) * 6);
    return { measurement: k, garmentCm: Math.round(gv), estimatedBodyCm: Math.round((body_ as any)[k]), differenceCm: Math.round(diff), score: Math.round(score) };
  });
  const matchScore = rows.length ? Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length) : 0;
  const verdict = matchScore >= 90 ? 'Excellent fit' : matchScore >= 75 ? 'Good fit' : matchScore >= 55 ? 'Loose or snug in places' : 'Probably not your size';
  return { productId: p.id, matchScore, verdict, method: 'heuristic-v0', comparison: rows };
}
