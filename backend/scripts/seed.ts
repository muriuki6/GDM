// Dev/demo seed: the prototype's 22 sample garments + 4 sample vendors. NOT for production data.
// usage: npm run seed            (refuses in production unless --force)
import { readFileSync } from 'node:fs';
import { config } from '../src/config.ts';
import { openDb, migrate, run, one } from '../src/db.ts';

if (config.isProd && !process.argv.includes('--force')) { console.error('Refusing to seed a production database (use --force to override).'); process.exit(1); }
openDb(config.dbPath); migrate();

const vendors = [
  ['seed-vendor-jane', '254700000101', 'Jane Wanjiru', 'Wanjiru Traders', 'Gikomba Section A', 1],
  ['seed-vendor-peter', '254700000102', 'Peter Kamau', 'Kamau Mitumba', 'Gikomba Section C', 0],
  ['seed-vendor-mary', '254700000103', 'Mary Njeri', 'Njeri Fashions', 'Gikomba Section B', 0],
  ['seed-vendor-john', '254700000104', 'John Mwangi', 'Mwangi Collections', 'Gikomba Section D', 0],
] as const;
for (const [id, phone, name, biz, loc, pro] of vendors) {
  run("INSERT OR IGNORE INTO users (id, phone, name, role) VALUES (?,?,?, 'vendor')", id, phone, name);
  run('INSERT OR IGNORE INTO vendors (user_id, business_name, location, is_pro, kebs_verified) VALUES (?,?,?,?,1)', id, biz, loc, pro);
}
const products = JSON.parse(readFileSync(new URL('../seed/products.json', import.meta.url), 'utf8'));
products.forEach((p: any, i: number) => {
  run(`INSERT OR IGNORE INTO products (id, vendor_id, name, category, price, image, grade, service_life_months, is_eco_certified, fabric_type, origin, importer_id, kebs_certified, measurements, defects, transparency_score, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'active')`,
    p.id, vendors[i % vendors.length][0], p.name, p.category, p.price, p.image, p.grade, p.serviceLife, p.isEcoCertified ? 1 : 0, p.fabricType, p.origin, p.importerId,
    p.kebsCertified ? 1 : 0, JSON.stringify(p.measurements), JSON.stringify(p.defects), p.transparencyScore);
});
console.log(`Seeded ${products.length} products, ${vendors.length} vendors. Count now: ${one('SELECT COUNT(*) c FROM products')!.c}`);
