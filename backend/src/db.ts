import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Row = Record<string, any>;
let db: DatabaseSync | null = null;

export function openDb(path: string): DatabaseSync {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const d = new DatabaseSync(path);
  d.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db = d;
  return d;
}

export function getDb(): DatabaseSync {
  if (!db) throw new Error('Database not opened');
  return db;
}

export function migrate(d: DatabaseSync = getDb()): string[] {
  d.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
  const applied = new Set((d.prepare('SELECT name FROM schema_migrations').all() as Row[]).map((r) => r.name));
  const ran: string[] = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.sql')).sort()) {
    if (applied.has(f)) continue;
    d.exec('BEGIN');
    try {
      d.exec(readFileSync(join(dir, f), 'utf8'));
      d.prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)').run(f, new Date().toISOString());
      d.exec('COMMIT');
      ran.push(f);
    } catch (err) {
      d.exec('ROLLBACK');
      throw err;
    }
  }
  return ran;
}

export const one = (sql: string, ...p: any[]): Row | undefined => getDb().prepare(sql).get(...p) as Row | undefined;
export const all = (sql: string, ...p: any[]): Row[] => getDb().prepare(sql).all(...p) as Row[];
export const run = (sql: string, ...p: any[]) => getDb().prepare(sql).run(...p);

/** Run fn inside an IMMEDIATE transaction (write lock up-front => no lost updates). */
export function tx<T>(fn: () => T): T {
  const d = getDb();
  d.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    d.exec('COMMIT');
    return r;
  } catch (err) {
    d.exec('ROLLBACK');
    throw err;
  }
}

export const nowIso = () => new Date().toISOString();
export const addMinutes = (iso: string, m: number) => new Date(Date.parse(iso) + m * 60_000).toISOString();
export const addHours = (iso: string, h: number) => addMinutes(iso, h * 60);
export function addMonths(iso: string, m: number): string {
  const d = new Date(iso);
  d.setUTCMonth(d.getUTCMonth() + m);
  return d.toISOString();
}
