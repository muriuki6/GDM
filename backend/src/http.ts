import { createServer, type IncomingMessage, type ServerResponse, type Server } from 'node:http';
import { config } from './config.ts';
import { verifyJwt } from './security.ts';
import { one, run } from './db.ts';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';

export class HttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const bad = (msg: string, code = 'bad_request') => new HttpError(400, code, msg);

export interface AuthUser { id: string; phone: string; name: string; role: 'buyer' | 'vendor' | 'admin' }
export interface Ctx {
  req: IncomingMessage; res: ServerResponse; params: Record<string, string>;
  query: URLSearchParams; body: any; user: AuthUser | null; ip: string;
}
type Handler = (ctx: Ctx) => unknown | Promise<unknown>;
interface Route { method: string; re: RegExp; keys: string[]; handler: Handler; raw?: boolean; idempotent?: boolean }
const routes: Route[] = [];

export function route(method: string, path: string, handler: Handler, opts: { raw?: boolean; idempotent?: boolean } = {}): void {
  const keys: string[] = [];
  const re = new RegExp('^' + path.replace(/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ method, re, keys, handler, raw: opts.raw, idempotent: opts.idempotent });
}

export const requireAuth = (ctx: Ctx): AuthUser => {
  if (!ctx.user) throw new HttpError(401, 'unauthorized', 'Authentication required');
  return ctx.user;
};
export function requireRole(ctx: Ctx, ...roles: AuthUser['role'][]): AuthUser {
  const u = requireAuth(ctx);
  if (!roles.includes(u.role)) throw new HttpError(403, 'forbidden', 'You do not have access to this resource');
  return u;
}

// --- tiny validators (server-side validation; never trust the client) ---
export const v = {
  str(x: unknown, name: string, { min = 1, max = 200, optional = false } = {}): string {
    if (x === undefined || x === null || x === '') { if (optional) return ''; throw bad(`${name} is required`); }
    if (typeof x !== 'string') throw bad(`${name} must be a string`);
    const s = x.trim();
    if (s.length < min || s.length > max) throw bad(`${name} must be ${min}-${max} characters`);
    return s;
  },
  int(x: unknown, name: string, { min = 0, max = 1_000_000_000, optional = false } = {}): number {
    if (x === undefined || x === null || x === '') { if (optional) return NaN; throw bad(`${name} is required`); }
    const n = Number(x);
    if (!Number.isInteger(n) || n < min || n > max) throw bad(`${name} must be an integer between ${min} and ${max}`);
    return n;
  },
  oneOf<T extends string>(x: unknown, name: string, opts: readonly T[]): T {
    if (typeof x !== 'string' || !opts.includes(x as T)) throw bad(`${name} must be one of: ${opts.join(', ')}`);
    return x as T;
  },
};

function cors(req: IncomingMessage, res: ServerResponse) {
  const origin = req.headers.origin;
  if (origin && config.corsOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Max-Age', '600');
  }
}

async function readJson(req: IncomingMessage, limit = 1_000_000): Promise<any> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > limit) throw new HttpError(413, 'payload_too_large', 'Request body too large');
    chunks.push(c as Buffer);
  }
  if (!size) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw bad('Invalid JSON body', 'invalid_json'); }
}

function send(res: ServerResponse, status: number, payload: unknown, headers: Record<string, string> = {}) {
  const isText = typeof payload === 'string';
  const body = isText ? payload : JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': isText ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(body);
}

const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.map': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };

/** Serves the built web app (STATIC_DIR) with SPA fallback to index.html. Returns false if the request is not for a static file. */
function serveStatic(req: IncomingMessage, res: ServerResponse, pathname: string): boolean {
  if (!config.staticDir || (req.method !== 'GET' && req.method !== 'HEAD') || pathname === '/api' || pathname.startsWith('/api/')) return false;
  const root = resolve(config.staticDir);
  let rel: string;
  try { rel = decodeURIComponent(pathname); } catch { return false; }
  if (rel.includes('\0')) return false;
  let file = resolve(root, '.' + rel);
  if (file !== root && !file.startsWith(root + sep)) return false; // path traversal
  let st; try { st = statSync(file); } catch { st = null; }
  if (!st || st.isDirectory()) {
    if (extname(rel)) return false;                // a missing asset is a real 404, not index.html
    file = join(root, 'index.html');               // client-side route: let the app handle it
    try { st = statSync(file); } catch { return false; }
  }
  const ext = extname(file).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] ?? 'application/octet-stream', 'Content-Length': st.size,
    'Cache-Control': file.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache', // hashed build assets are immutable; index.html is never cached
  });
  res.end(req.method === 'HEAD' ? undefined : readFileSync(file));
  return true;
}

export function createApp(): Server {
  return createServer(async (req, res) => {
    const started = Date.now();
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    cors(req, res);
    let status = 500;
    const url = new URL(req.url ?? '/', 'http://x');
    try {
      if (serveStatic(req, res, url.pathname)) { status = 200; return; }
      if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); status = 204; return; }
      const r = routes.find((rt) => rt.method === req.method && rt.re.test(url.pathname));
      if (!r) throw new HttpError(404, 'not_found', 'Route not found');
      const m = r.re.exec(url.pathname)!;
      const params: Record<string, string> = {};
      r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      let user: AuthUser | null = null;
      const auth = req.headers.authorization;
      if (auth?.startsWith('Bearer ')) {
        const p = verifyJwt(auth.slice(7));
        if (p?.sub) {
          const row = one('SELECT id, phone, name, role FROM users WHERE id = ?', p.sub);
          if (row) user = row as AuthUser; // role always re-read from DB, never trusted from the token
        }
      }
      const body = req.method === 'GET' || req.method === 'DELETE' ? {} : await readJson(req);
      const ip = (req.socket.remoteAddress ?? 'unknown');

      // Idempotency: a retried money-moving POST with the same Idempotency-Key gets the original response, never a second effect.
      let idemKey: string | null = null;
      const hdr = req.headers['idempotency-key'];
      if (r.idempotent && user && typeof hdr === 'string' && hdr.length >= 8 && hdr.length <= 100) {
        const key = `${user.id}:${req.method}:${url.pathname}:${hdr}`;
        const hash = createHash('sha256').update(JSON.stringify(body)).digest('hex');
        if (run('INSERT OR IGNORE INTO idempotency_keys (key, request_hash) VALUES (?,?)', key, hash).changes === 0) {
          const row = one('SELECT * FROM idempotency_keys WHERE key = ?', key)!;
          if (row.request_hash !== hash) throw new HttpError(422, 'idempotency_mismatch', 'This Idempotency-Key was already used with a different request');
          if (row.status === 0) throw new HttpError(409, 'request_in_progress', 'The original request is still being processed');
          status = row.status; send(res, row.status, JSON.parse(row.body), { 'Idempotent-Replay': 'true' }); return;
        }
        idemKey = key;
      }
      let out: unknown;
      try { out = await r.handler({ req, res, params, query: url.searchParams, body, user, ip }); }
      catch (e) { if (idemKey) run('DELETE FROM idempotency_keys WHERE key = ?', idemKey); throw e; }
      let st = 200, payload: unknown = out ?? { ok: true }, headers: Record<string, string> = {};
      if (out && typeof out === 'object' && '__status' in (out as any)) { const o = out as any; st = o.__status; payload = o.body; headers = o.headers ?? {}; }
      if (idemKey) run('UPDATE idempotency_keys SET status = ?, body = ? WHERE key = ?', st, JSON.stringify(payload), idemKey);
      status = st; send(res, st, payload, headers);
    } catch (err) {
      if (err instanceof HttpError) { status = err.status; send(res, status, { error: { code: err.code, message: err.message } }); }
      else {
        console.error(JSON.stringify({ level: 'error', msg: (err as Error).message, stack: (err as Error).stack }));
        status = 500; send(res, 500, { error: { code: 'internal', message: 'Something went wrong' } });
      }
    } finally {
      if (config.env !== 'test') console.log(JSON.stringify({ level: 'info', method: req.method, path: url.pathname, status, ms: Date.now() - started }));
    }
  });
}
export const created = (body: unknown) => ({ __status: 201, body });
export const csv = (text: string, filename: string) => ({ __status: 200, body: text, headers: { 'Content-Disposition': `attachment; filename="${filename}"` } });
