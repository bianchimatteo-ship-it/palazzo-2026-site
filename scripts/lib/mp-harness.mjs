// A Cloudflare D1 stand-in on node:sqlite and a driver for worker-multiplayer.js: the same SQL the Worker sends to D1 runs here, with a clock the test controls.
import { DatabaseSync } from 'node:sqlite';
import { nameLikeLogin } from './local-worker.mjs';
import { PROFILE_SCHEMA } from '../../worker-profile.js';
import { handleMultiplayer, resetMpSchemaCache } from '../../worker-multiplayer.js';

export function createD1() {
  const sqlite = new DatabaseSync(':memory:');
  const statement = (sql, args = []) => ({
    bind: (...values) => statement(sql, values),
    run: async () => { const r = sqlite.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes) } }; },
    first: async () => sqlite.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
    _exec: () => { const stmt = sqlite.prepare(sql); if (/^\s*(SELECT|WITH)/i.test(sql)) return { results: stmt.all(...args), meta: { changes: 0 } }; const r = stmt.run(...args); return { results: [], meta: { changes: Number(r.changes) } }; }
  });
  return {
    sqlite, prepare: sql => statement(sql),
    batch: async list => { sqlite.exec('BEGIN'); try { const out = list.map(item => item._exec()); sqlite.exec('COMMIT'); return out; } catch (error) { sqlite.exec('ROLLBACK'); throw error; } },
    exec: sql => sqlite.exec(sql)
  };
}
const json = (request, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
export function createHarness({ start = '2027-01-10T08:00:00.000Z', enabled = true } = {}) {
  resetMpSchemaCache();
  const db = createD1();
  let time = Date.parse(start);
  const clock = () => new Date(time);
  db.exec('CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, hash TEXT NOT NULL, iterations INTEGER NOT NULL, created_at TEXT NOT NULL)');
  for (const sql of PROFILE_SCHEMA) db.exec(sql);
  nameLikeLogin(db.sqlite);   // (the names of these suites are the public ones: scripts/check-profile.mjs has the real behaviour)
  const addUsers = (...names) => { for (const name of names) db.sqlite.prepare('INSERT OR IGNORE INTO users (id, username, salt, hash, iterations, created_at) VALUES (?, ?, ?, ?, 1, ?)').run(`u-${name}`, name, 'salt', 'hash', '2027-01-01T00:00:00.000Z'); };
  const env = { ACCOUNTS: db, MULTIPLAYER_ENABLED: enabled ? '1' : '0' };
  const accountOf = async (_db, request) => { const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''); return token ? { id: `u-${token}`, username: token } : null; };
  async function call(user, method, path, body = undefined, headers = {}) {
    const url = new URL(`https://test.local${path}`);
    const request = new Request(url, { method, headers: { ...(user ? { authorization: `Bearer ${user}` } : {}), 'content-type': 'application/json', ...headers }, body: body === undefined || method === 'GET' ? undefined : JSON.stringify(body) });
    const response = await handleMultiplayer(request, env, url, { json, accountOf, ensureSchema: async () => {}, clock });
    const text = await response.text();
    let data = null; try { data = JSON.parse(text); } catch { /* not json */ }
    return { status: response.status, data, text };
  }
  return { db, env, call, addUsers, advanceHours: hours => { time += hours * 3600000; }, advanceSeconds: seconds => { time += seconds * 1000; }, now: () => new Date(time).toISOString() };
}
export const samplePlayer = (name = 'Partito Uno', extra = {}) => ({ party: { name, abbr: `${name[0]}${name.split(' ').pop().slice(0, 2)}`.toUpperCase(), color: '#2e6b3a' }, leader: { firstName: 'Anna', lastName: 'Rossi', gender: 'donna', avatar: { skin: 2 } }, profile: 'organizzatore', priorities: ['sanita', 'lavoro', 'scuola'], staff: ['portavoce', 'tesoriere'], lean: 0, ...extra });
export const sampleConfig = (extra = {}) => ({ scenario: 'comunale', objective: 'vincere-elezioni', mode: 'deadline', weeks: 6, turnHours: 24, timeout: 'forfeit', ...extra });
