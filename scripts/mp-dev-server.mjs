// A LOCAL stand-in of the TEST site for looking at the multiplayer screens and for end-to-end checks: static files + the REAL handler of worker-multiplayer.js on an in-memory SQLite D1 stand-in.
// Accounts are fake on purpose (the bearer token IS the user name) and exist only here. Usage: node scripts/mp-dev-server.mjs [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { accountTables, createD1, localAssets } from './lib/mp-harness.mjs';
import { nameLikeLogin } from './lib/local-worker.mjs';
import { handleProfile } from '../worker-profile.js';
import { handleMultiplayer } from '../worker-multiplayer.js';
const port = Number(process.argv[2] || 8790);
const root = new URL('../', import.meta.url).pathname;
export const db = createD1();   // a check that runs this file inside itself can prepare its rows
export const time = { at: null };   // the instant of the Multiplayer, for a check that has to look at another day
const env = { ACCOUNTS: db, MULTIPLAYER_ENABLED: '1', ASSETS: localAssets };
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const json = (request, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
db.exec('CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, hash TEXT NOT NULL, iterations INTEGER NOT NULL, created_at TEXT NOT NULL)');
accountTables(db);
nameLikeLogin(db.sqlite);   // the public name of these accounts is their token
// any token is a user name; the account exists in the fake `users` table from its first request (like a registered account), so friends can search it
const accountOf = async (_db, request) => { const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''); if (!token) return null; db.sqlite.prepare('INSERT OR IGNORE INTO users (id, username, salt, hash, iterations, created_at) VALUES (?, ?, ?, ?, 1, ?)').run(`u-${token}`, token, 'salt', 'hash', new Date().toISOString()); return { id: `u-${token}`, username: token }; };
createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  try {
    if (url.pathname.startsWith('/api/mp/')) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
      const response = await handleMultiplayer(request, env, url, { json, accountOf, ensureSchema: async () => {}, clock: () => new Date(time.at ?? Date.now()) });
      res.writeHead(response.status, Object.fromEntries(response.headers)); res.end(Buffer.from(await response.arrayBuffer())); return;
    }
    if (url.pathname === '/api/account/profile') {
      const chunks = []; for await (const c of req) chunks.push(c);
      const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }), account = await accountOf(db, request);
      const response = account ? await handleProfile(request, env, url, { json, account, db, guard: async () => ({ blocked: false, record: async () => {} }), levels: null }) : json(request, { error: 'Accedi.' }, 401);
      res.writeHead(response.status, Object.fromEntries(response.headers)); res.end(Buffer.from(await response.arrayBuffer())); return;
    }
    if (url.pathname.startsWith('/api/')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(url.pathname === '/api/account/status' ? { ok: true, service: 'accounts', features: [], email: false } : { ok: false })); return; }
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, ''); if (path.endsWith('/')) path += 'index.html';
    const file = join(root, path); await stat(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); res.end(await readFile(file));
  } catch { res.writeHead(404); res.end('not found'); }
}).listen(port, '127.0.0.1', () => console.log(`mp dev server on http://127.0.0.1:${port}`));
