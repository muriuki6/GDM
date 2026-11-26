// usage: node scripts/create-admin.ts 0712345678 "Full Name"
import { randomUUID } from 'node:crypto';
import { config } from '../src/config.ts';
import { openDb, migrate, one, run } from '../src/db.ts';
import { normalizePhone } from '../src/security.ts';
const phone = normalizePhone(process.argv[2]);
const name = process.argv[3];
if (!phone || !name) { console.error('usage: node scripts/create-admin.ts <phone> "<name>"'); process.exit(1); }
openDb(config.dbPath); migrate();
const u = one('SELECT id FROM users WHERE phone = ?', phone);
if (u) run("UPDATE users SET role = 'admin' WHERE id = ?", u.id);
else run("INSERT INTO users (id, phone, name, role) VALUES (?,?,?, 'admin')", randomUUID(), phone, name);
console.log(`Admin ready: ${phone}. Log in with an SMS code.`);
