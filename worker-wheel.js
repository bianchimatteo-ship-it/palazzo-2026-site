// THE WHEEL OF POLITICANDO on the Worker (tables and odds: src/data/wheel.js). One free spin a day for each account, four more on the day a Premium day is active. The day is the one of Italy (Europe/Rome).
//   GET  /api/account/wheel            the day, the spins made and left, the instant of the next midnight, the tokens waiting, the last results
//   POST /api/account/wheel/spin       { kind: 'free' | 'premium', requestId }   decides, writes and answers. The same requestId (a retry, a refresh, a lost answer) gives the same result, never a second draw
//   POST /api/account/wheel/activate   { requestId }   turns a token into the Premium day of today
//   POST /api/account/wheel/test-buy   { requestId }   private TEST site only: a Premium day without a purchase
// What makes a spin happen once: a row of wheel_spins is unique for (account, day, kind, number) and for (account, requestId). Two devices that ask for the same free spin write one row: the first wins, the other is told it was used. The
// prize is a voucher of the ledger that already exists (credit_ledger, source «ruota»), written by the same transaction as the spin, with an id made from the day and the number of the spin: there is no other balance.
// A Premium day is a row of wheel_days: bought (id = the hash of the verified purchase) or given by a bundle. It is born as a token without a day; only one can be active on a day. What is not used by midnight is lost, a token never activated is not.
import { drawPrize, nextMidnight, PREMIUM_SPINS, WHEEL_VERSION, wheelDay, wheelOf, wheelPayload } from './src/data/wheel.js';
import { secureRandom } from './worker-chests.js';

export const WHEEL_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS wheel_spins (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, request_id TEXT NOT NULL, prize_id TEXT NOT NULL, prize_index INTEGER NOT NULL, type TEXT NOT NULL, amount INTEGER NOT NULL, table_version INTEGER NOT NULL, ledger_id TEXT NOT NULL, created_at TEXT NOT NULL)',
  'CREATE UNIQUE INDEX IF NOT EXISTS wheel_spins_once ON wheel_spins (user_id, day, kind, n)',
  'CREATE UNIQUE INDEX IF NOT EXISTS wheel_spins_request ON wheel_spins (user_id, request_id)',
  "CREATE TABLE IF NOT EXISTS wheel_days (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, source TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'gettone', day TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)",
  "CREATE UNIQUE INDEX IF NOT EXISTS wheel_days_once ON wheel_days (user_id, day) WHERE state = 'attivo'",
  'CREATE INDEX IF NOT EXISTS wheel_days_user ON wheel_days (user_id, state, created_at)'
];
export const WHEEL_TABLES = ['wheel_spins', 'wheel_days'];
export const wheelEnabled = env => env?.WHEEL_ENABLED === '1';
// TEST only: the private site (password gate on) at an address named «test», with its own flag. Production has none of the three.
export function testSite(env, flag) {
  if (env?.TEST_ACCESS_ENABLED !== '1' || env?.[flag] !== '1') return false;
  try { return /(^|[.-])test([.-]|$)/.test(new URL(env.PUBLIC_BASE_URL).hostname); } catch { return false; }
}
const REQUEST = /^[\w-]{12,64}$/;
const all = async statement => (await statement.all()).results ?? [];
const spinView = (row, doubled = null) => ({ id: row.id, day: row.day, kind: row.kind, n: row.n, prize: { id: row.prize_id, index: row.prize_index, type: row.type, amount: row.amount }, ledgerId: row.ledger_id, at: row.created_at, ...(doubled ? { doubled: doubled.has(row.ledger_id) } : {}) });

export async function wheelState(env, db, userId, now = Date.now()) {
  const day = wheelDay(now);
  const [today, before, days, doubled] = await Promise.all([
    all(db.prepare('SELECT * FROM wheel_spins WHERE user_id = ? AND day = ? ORDER BY id').bind(userId, day)),
    all(db.prepare('SELECT * FROM wheel_spins WHERE user_id = ? AND day < ? ORDER BY id DESC LIMIT 30').bind(userId, day)),
    all(db.prepare("SELECT id, source, state, day FROM wheel_days WHERE user_id = ? AND (state = 'gettone' OR (state = 'attivo' AND day = ?)) ORDER BY created_at, id").bind(userId, day)),
    all(db.prepare("SELECT source_id AS id FROM credit_ledger WHERE user_id = ? AND source = 'raddoppio' ORDER BY created_at DESC LIMIT 60").bind(userId))
  ]);
  const twice = new Set(doubled.map(row => row.id)), free = today.find(row => row.kind === 'free') ?? null, used = today.filter(row => row.kind === 'premium').length, active = days.some(row => row.state === 'attivo'), tokens = days.filter(row => row.state === 'gettone').length;
  return {
    ok: true, enabled: true, version: WHEEL_VERSION, day, now, resetAt: nextMidnight(now),
    free: { left: free ? 0 : 1, spin: free ? spinView(free, twice) : null },
    premium: { active, spins: PREMIUM_SPINS, used, left: active ? Math.max(0, PREMIUM_SPINS - used) : 0, tokens, test: testSite(env, 'WHEEL_TEST_PURCHASES') },
    today: today.map(row => spinView(row, twice)).reverse(), history: before.map(row => spinView(row, twice))
  };
}

// ---------- a spin ----------
const spinOf = (db, userId, requestId) => db.prepare('SELECT * FROM wheel_spins WHERE user_id = ? AND request_id = ?').bind(userId, requestId).first();
export async function spinWheel(env, db, userId, body, { issueStatements }, { random = secureRandom, now = Date.now() } = {}) {
  const requestId = String(body?.requestId ?? ''), kind = body?.kind;
  if (!REQUEST.test(requestId) || !wheelOf(kind)) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  const answer = async (row, repeated) => [200, { ok: true, repeated, spin: spinView(row), wheel: await wheelState(env, db, userId, now) }];
  const before = await spinOf(db, userId, requestId);
  if (before) return before.kind === kind ? answer(before, true) : [409, { error: 'Richiesta già usata.', code: 'invalid' }];
  const day = wheelDay(now), at = new Date(now).toISOString(), spins = kind === 'free' ? 1 : PREMIUM_SPINS;
  if (kind === 'premium' && !await db.prepare("SELECT 1 AS yes FROM wheel_days WHERE user_id = ? AND day = ? AND state = 'attivo'").bind(userId, day).first()) return [409, { error: 'Per questi giri serve la giornata Premium della ruota.', code: 'no-premium', wheel: await wheelState(env, db, userId, now) }];
  const item = drawPrize(kind, random);   // drawn once for this request, whatever the number of the spin that is still free
  for (let n = Number((await db.prepare('SELECT COUNT(*) AS n FROM wheel_spins WHERE user_id = ? AND day = ? AND kind = ?').bind(userId, day, kind).first())?.n ?? 0); n < spins; n++) {
    const when = { sql: 'EXISTS (SELECT 1 FROM wheel_spins WHERE user_id = ? AND request_id = ? AND day = ? AND kind = ? AND n = ?)', params: [userId, requestId, day, kind, n] };
    const voucher = await issueStatements(db, userId, { source: 'ruota', sourceId: `${day}:${kind}:${n}`, payload: wheelPayload(item) }, { at, when });
    // the active day is asked again by the very statement that writes: a refund between the two lines stops the spin
    const paid = kind === 'premium' ? " WHERE EXISTS (SELECT 1 FROM wheel_days WHERE user_id = ? AND day = ? AND state = 'attivo')" : '';
    await db.batch([db.prepare(`INSERT OR IGNORE INTO wheel_spins (user_id, day, kind, n, request_id, prize_id, prize_index, type, amount, table_version, ledger_id, created_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${paid}`).bind(userId, day, kind, n, requestId, item.id, item.index, item.type, item.amount, WHEEL_VERSION, voucher.ledgerId, at, ...(paid ? [userId, day] : [])), ...voucher.statements]);
    const row = await spinOf(db, userId, requestId);
    if (row) return answer(row, false);
  }
  return [409, { error: kind === 'free' ? 'Il giro gratuito di oggi è già stato usato.' : 'I giri Premium di oggi sono finiti.', code: 'used', wheel: await wheelState(env, db, userId, now) }];
}

// ---------- the Premium day ----------
export const wheelDayId = (source, ref) => `wd-${source}-${String(ref).replace(/[^\w-]/g, '').slice(0, 80)}`;
export const wheelTokenStatement = (db, userId, { source, ref }, { at, when = null }) => db.prepare(`INSERT OR IGNORE INTO wheel_days (id, user_id, source, state, day, created_at, updated_at) SELECT ?, ?, ?, 'gettone', NULL, ?, ? WHERE 1 = 1${when ? ` AND ${when.sql}` : ''}`).bind(wheelDayId(source, ref), userId, source, at, at, ...(when?.params ?? []));
// Turns one token into today's Premium day. `id`: that token and no other (the purchase just verified). Asked twice, or with a day already active, it uses nothing.
export async function activateWheelDay(db, userId, { id = null, now = Date.now() } = {}) {
  const day = wheelDay(now), at = new Date(now).toISOString();
  const out = await db.prepare(`UPDATE wheel_days SET state = 'attivo', day = ?, updated_at = ? WHERE id = (SELECT id FROM wheel_days WHERE user_id = ? AND state = 'gettone'${id ? ' AND id = ?' : ''} ORDER BY created_at, id LIMIT 1) AND NOT EXISTS (SELECT 1 FROM wheel_days WHERE user_id = ? AND day = ? AND state = 'attivo')`).bind(day, at, userId, ...(id ? [id] : []), userId, day).run().catch(() => null);   // (two at once: the unique index stops the second)
  return out?.meta?.changes > 0;
}
// A verified purchase (worker-billing.js). `live`: the player is there, in the shop or at the wheel, so the day starts now; a payment confirmed later by the store waits as a token instead of being lost in the night.
export async function buyWheelDay(db, userId, hash, { live = true, now = Date.now() } = {}) {
  const id = wheelDayId('negozio', hash), fresh = (await wheelTokenStatement(db, userId, { source: 'negozio', ref: hash }, { at: new Date(now).toISOString() }).run())?.meta?.changes > 0;
  if (fresh && live) await activateWheelDay(db, userId, { id, now });
  return purchasedWheelDay(db, userId, hash);
}
export async function purchasedWheelDay(db, userId, hash) { const row = await db.prepare('SELECT state, day FROM wheel_days WHERE id = ? AND user_id = ?').bind(wheelDayId('negozio', hash), userId).first(); return row ? { state: row.state, day: row.day ?? null } : null; }
// Refunded: a token is closed, a day that is running stops. What the spins already gave stays.
export const refundWheelDay = (db, userId, source, ref, at) => db.prepare("UPDATE wheel_days SET state = 'rimborsato', updated_at = ? WHERE id = ? AND user_id = ? AND state IN ('gettone', 'attivo')").bind(at, wheelDayId(source, ref), userId).run();

export async function handleWheel(request, env, path, { json, account, db, tools }) {
  if (!wheelEnabled(env)) return json(request, { error: 'La ruota non è attiva.', code: 'disabled' }, 404);
  if (path === '/api/account/wheel' && request.method === 'GET') return json(request, await wheelState(env, db, account.id));
  if (request.method !== 'POST') return json(request, { error: 'Metodo non consentito.' }, 405);
  const body = await request.json().catch(() => null), requestId = String(body?.requestId ?? '');
  if (path === '/api/account/wheel/spin') { const [status, out] = await spinWheel(env, db, account.id, body, tools); return json(request, out, status); }
  if (!REQUEST.test(requestId)) return json(request, { error: 'Richiesta non valida.', code: 'invalid' }, 400);
  if (path === '/api/account/wheel/activate') {
    const done = await activateWheelDay(db, account.id), wheel = await wheelState(env, db, account.id);
    return done || wheel.premium.active ? json(request, { ok: true, repeated: !done, wheel }) : json(request, { error: 'Non hai gettoni da usare.', code: 'no-token', wheel }, 409);
  }
  if (path === '/api/account/wheel/test-buy') {
    if (!testSite(env, 'WHEEL_TEST_PURCHASES')) return json(request, { error: 'Servizio non trovato.' }, 404);
    if ((await wheelState(env, db, account.id)).premium.active) return json(request, { error: 'La giornata Premium di oggi è già attiva.', code: 'active' }, 409);
    await wheelTokenStatement(db, account.id, { source: 'prova', ref: requestId }, { at: new Date().toISOString() }).run();
    await activateWheelDay(db, account.id, { id: wheelDayId('prova', requestId) });
    return json(request, { ok: true, wheel: await wheelState(env, db, account.id) });
  }
  return json(request, { error: 'Non trovato.' }, 404);
}
