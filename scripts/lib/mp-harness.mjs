// A Cloudflare D1 stand-in on node:sqlite and a driver for worker-multiplayer.js: the same SQL the Worker sends to D1 runs here, with a clock the test controls.
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { numberedToPlain } from './d1-params.mjs';
import { nameLikeLogin } from './local-worker.mjs';
import { PROFILE_SCHEMA } from '../../worker-profile.js';
import { BILLING_SCHEMA } from '../../worker-billing.js';
import { LEDGER_COLUMNS, REWARDS_SCHEMA } from '../../worker-rewards.js';
import { CHESTS_SCHEMA } from '../../worker-chests.js';
import { handleMultiplayer, resetMpSchemaCache } from '../../worker-multiplayer.js';

// the data files of the game, as the ASSETS binding of the Worker gives them (the Multiplayer career reads them)
export const localAssets = { fetch: async request => { try { return new Response(await readFile(new URL(`../../${decodeURIComponent(new URL(request.url).pathname).slice(1)}`, import.meta.url)), { status: 200 }); } catch { return new Response('not found', { status: 404 }); } } };
export function createD1() {
  const sqlite = new DatabaseSync(':memory:');
  const prepared = [];   // the text that really reaches SQLite (a suite can look at it)
  const statement = (sql, args = []) => {
    const ready = () => { const [text, values] = numberedToPlain(sql, args); prepared.push(text); return [sqlite.prepare(text), values]; };
    return {
      bind: (...values) => statement(sql, values),
      run: async () => { const [stmt, values] = ready(), r = stmt.run(...values); return { success: true, meta: { changes: Number(r.changes) } }; },
      first: async () => { const [stmt, values] = ready(); return stmt.get(...values) ?? null; },
      all: async () => { const [stmt, values] = ready(); return { results: stmt.all(...values) }; },
      _exec: () => { const [stmt, values] = ready(); if (/^\s*(SELECT|WITH)/i.test(sql)) return { results: stmt.all(...values), meta: { changes: 0 } }; const r = stmt.run(...values); return { results: [], meta: { changes: Number(r.changes) } }; }
    };
  };
  return {
    sqlite, prepared, prepare: sql => statement(sql),
    batch: async list => { sqlite.exec('BEGIN'); try { const out = list.map(item => item._exec()); sqlite.exec('COMMIT'); return out; } catch (error) { sqlite.exec('ROLLBACK'); throw error; } },
    exec: sql => sqlite.exec(sql)
  };
}
const json = (request, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
// the tables that worker.js makes before the Multiplayer is asked anything
export function accountTables(db) {
  for (const sql of [...PROFILE_SCHEMA, ...BILLING_SCHEMA, ...REWARDS_SCHEMA, ...CHESTS_SCHEMA]) db.exec(sql);   // the tables worker.js makes first
  for (const [name, ddl] of LEDGER_COLUMNS.credit_ledger) db.exec(`ALTER TABLE credit_ledger ADD COLUMN ${name} ${ddl}`);
}
export function createHarness({ start = '2027-01-10T08:00:00.000Z', enabled = true } = {}) {
  resetMpSchemaCache();
  const db = createD1();
  let time = Date.parse(start);
  const clock = () => new Date(time);
  db.exec('CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, hash TEXT NOT NULL, iterations INTEGER NOT NULL, created_at TEXT NOT NULL)');
  accountTables(db);
  nameLikeLogin(db.sqlite);   // (the names of these suites are the public ones: scripts/check-profile.mjs has the real behaviour)
  const addUsers = (...names) => { for (const name of names) db.sqlite.prepare('INSERT OR IGNORE INTO users (id, username, salt, hash, iterations, created_at) VALUES (?, ?, ?, ?, 1, ?)').run(`u-${name}`, name, 'salt', 'hash', '2027-01-01T00:00:00.000Z'); };
  const env = { ACCOUNTS: db, MULTIPLAYER_ENABLED: enabled ? '1' : '0', ASSETS: localAssets };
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
