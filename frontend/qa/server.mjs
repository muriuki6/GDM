// QA static server: serves qa/dist and proxies /api to the backend (mirrors Vite's dev proxy).
import { createServer, request } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const dist = join(dirname(fileURLToPath(import.meta.url)), 'dist');
const API = Number(process.env.API_PORT ?? 8787), PORT = Number(process.env.PORT ?? 5173);
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.map': 'application/json' };
createServer((req, res) => {
  if (req.url.startsWith('/api')) {
    const p = request({ host: '127.0.0.1', port: API, path: req.url, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    p.on('error', () => { res.writeHead(502); res.end('{"error":{"code":"bad_gateway","message":"API down"}}'); });
    req.pipe(p); return;
  }
  let f = join(dist, req.url.split('?')[0]);
  if (!existsSync(f) || req.url === '/') f = join(dist, 'index.html');
  res.writeHead(200, { 'Content-Type': types[extname(f)] ?? 'text/html' }); res.end(readFileSync(f));
}).listen(PORT, () => console.log('qa server on', PORT));
