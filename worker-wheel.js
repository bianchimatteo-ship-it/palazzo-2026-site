// THE WHEEL OF POLITICANDO on the Worker (tables and odds: src/data/wheel.js). One free spin a day for each account, four more on the day a Premium day is active. The day is the one of Italy (Europe/Rome).
//   GET  /api/account/wheel            the day, the spins made and left, the instant of the next midnight, the tokens waiting, the last results
//   POST /api/account/wheel/spin       { kind: 'free' | 'premium', requestId }   decides, writes and answers. The same requestId (a retry, a refresh, a lost answer) gives the same result, never a second draw
//   POST /api/account/wheel/activate   { requestId }   turns a token into the Premium day of today: the same requestId, even asked again tomorrow, never uses a second one
//   POST /api/account/wheel/can-buy    { requestId }   may this account buy a Premium day now? One purchase a day
//   POST /api/account/wheel/campaign   { action: 'seen' | 'claim' }   the thank-you of an update (CAMPAIGN): two extra spins, once for each account and only on the day it was first shown
//   POST /api/account/wheel/test-buy   { requestId }   private TEST site only: a Premium day without a purchase
// What makes a spin happen once: a row of wheel_spins is unique for (account, day, kind, number) and for (account, requestId). Two devices that ask for the same free spin write one row: the first wins, the other is told it was used. The
// prize is a voucher of the ledger that already exists (credit_ledger, source «ruota»), written by the same transaction as the spin, with an id made from the day and the number of the spin: there is no other balance.
// A Premium day is a row of wheel_days: bought (id = the hash of the verified purchase) or given by a bundle. It is born as a token without a day; only one can be active on a day. What is not used by midnight is lost, a token never activated is not.
import { CAMPAIGN, drawPrize, nextMidnight, PREMIUM_SPINS, WHEEL_VERSION, wheelDay, wheelOf, wheelPayload } from './src/data/wheel.js';
import { secureRandom } from './worker-chests.js';

export const WHEEL_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS wheel_spins (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, request_id TEXT NOT NULL, prize_id TEXT NOT NULL, prize_index INTEGER NOT NULL, type TEXT NOT NULL, amount INTEGER NOT NULL, table_version INTEGER NOT NULL, ledger_id TEXT NOT NULL, created_at TEXT NOT NULL)',
  'CREATE UNIQUE INDEX IF NOT EXISTS wheel_spins_once ON wheel_spins (user_id, day, kind, n)',
  'CREATE UNIQUE INDEX IF NOT EXISTS wheel_spins_request ON wheel_spins (user_id, request_id)',
  "CREATE TABLE IF NOT EXISTS wheel_days (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, source TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'gettone', day TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)",
  "CREATE UNIQUE INDEX IF NOT EXISTS wheel_days_once ON wheel_days (user_id, day) WHERE state = 'attivo'",
  'CREATE INDEX IF NOT EXISTS wheel_days_user ON wheel_days (user_id, state, created_at)',
  // (migrations/0033_recovery_and_jobs.sql has the same text) which request used which token on which day, and the one purchase each account may make in a day
  'CREATE TABLE IF NOT EXISTS wheel_activations (user_id TEXT NOT NULL, request_id TEXT NOT NULL, day TEXT NOT NULL, token_id TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (user_id, request_id))',
  'CREATE TABLE IF NOT EXISTS wheel_purchase_days (user_id TEXT NOT NULL, day TEXT NOT NULL, token_id TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, PRIMARY KEY (user_id, day))',
  // (migrations/0034_campaigns.sql has the same text) the campaign of an update: one row for each account, whatever the devices
  'CREATE TABLE IF NOT EXISTS campaign_claims (campaign_id TEXT NOT NULL, user_id TEXT NOT NULL, day TEXT NOT NULL, shown_at TEXT NOT NULL, claimed_at TEXT, request_id TEXT, PRIMARY KEY (campaign_id, user_id))'
];
export const WHEEL_TABLES = ['wheel_spins', 'wheel_days', 'wheel_activations', 'wheel_purchase_days', 'campaign_claims'];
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
  const [today, before, days, doubled, bought, waiting, offer] = await Promise.all([
    all(db.prepare('SELECT * FROM wheel_spins WHERE user_id = ? AND day = ? ORDER BY id').bind(userId, day)),
    all(db.prepare('SELECT * FROM wheel_spins WHERE user_id = ? AND day < ? ORDER BY id DESC LIMIT 30').bind(userId, day)),
    all(db.prepare("SELECT id, source, state, day FROM wheel_days WHERE user_id = ? AND (state = 'gettone' OR (state = 'attivo' AND day = ?)) ORDER BY created_at, id").bind(userId, day)),
    all(db.prepare("SELECT source_id AS id FROM credit_ledger WHERE user_id = ? AND source = 'raddoppio' ORDER BY created_at DESC LIMIT 60").bind(userId)),
    db.prepare('SELECT 1 AS yes FROM wheel_purchase_days WHERE user_id = ? AND day = ?').bind(userId, day).first(),
    // what waits in the deposit (vouchers still to be given to a career, chests still closed): the home says it without opening the deposit
    db.prepare("SELECT (SELECT COUNT(*) FROM credit_ledger WHERE user_id = ?1 AND state = 'pending' AND (expires_at IS NULL OR expires_at >= ?2)) + (SELECT COUNT(*) FROM reward_chests WHERE user_id = ?1 AND state = 'disponibile') AS n").bind(userId, new Date(now).toISOString()).first(),
    campaignRow(db, userId)
  ]);
  const twice = new Set(doubled.map(row => row.id)), free = today.find(row => row.kind === 'free') ?? null, used = today.filter(row => row.kind === 'premium').length, active = days.some(row => row.state === 'attivo'), tokens = days.filter(row => row.state === 'gettone').length, extra = today.filter(row => row.kind === 'bonus'), campaign = campaignView(offer, day);
  return {
    ok: true, enabled: true, version: WHEEL_VERSION, day, now, resetAt: nextMidnight(now), waiting: Number(waiting?.n) || 0,
    free: { left: free ? 0 : 1, spin: free ? spinView(free, twice) : null },
    bonus: { spins: CAMPAIGN.spins, used: extra.length, left: campaign.state === 'riscattata' ? Math.max(0, CAMPAIGN.spins - extra.length) : 0 }, campaign,
    premium: { active, spins: PREMIUM_SPINS, used, left: active ? Math.max(0, PREMIUM_SPINS - used) : 0, tokens, canBuy: !active && !tokens && !bought, bought: Boolean(bought), test: testSite(env, 'WHEEL_TEST_PURCHASES') },
    today: today.map(row => spinView(row, twice)).reverse(), history: before.map(row => spinView(row, twice))
  };
}

// ---------- the campaign of an update ----------
// 'nuova': never shown to this account; 'aperta': shown today, still to claim; 'riscattata': claimed today, its spins are of today; 'finita': another day, nothing more to say.
const campaignRow = (db, userId) => db.prepare('SELECT day, claimed_at AS claimed FROM campaign_claims WHERE campaign_id = ? AND user_id = ?').bind(CAMPAIGN.id, userId).first();
const campaignView = (row, day) => ({ id: CAMPAIGN.id, spins: CAMPAIGN.spins, state: !row ? 'nuova' : row.day !== day ? 'finita' : row.claimed ? 'riscattata' : 'aperta' });
// `seen` is written before the window is drawn and only the request that wrote it is told to draw (two devices, one window). `claim` is one statement: the row is born claimed, or it becomes so once, and only on its own day.
export async function campaignAct(env, db, userId, action, requestId, now = Date.now()) {
  const day = wheelDay(now), at = new Date(now).toISOString();
  if (action === 'seen') {
    const out = await db.prepare('INSERT OR IGNORE INTO campaign_claims (campaign_id, user_id, day, shown_at) VALUES (?, ?, ?, ?)').bind(CAMPAIGN.id, userId, day, at).run();
    return [200, { ok: true, show: out?.meta?.changes > 0, wheel: await wheelState(env, db, userId, now) }];
  }
  if (action !== 'claim') return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  const out = await db.prepare('INSERT INTO campaign_claims (campaign_id, user_id, day, shown_at, claimed_at, request_id) VALUES (?1, ?2, ?3, ?4, ?4, ?5) ON CONFLICT (campaign_id, user_id) DO UPDATE SET claimed_at = excluded.claimed_at, request_id = excluded.request_id WHERE campaign_claims.claimed_at IS NULL AND campaign_claims.day = excluded.day').bind(CAMPAIGN.id, userId, day, at, requestId).run();
  const wheel = await wheelState(env, db, userId, now), claimed = out?.meta?.changes > 0;
  if (wheel.campaign.state === 'riscattata') return [200, { ok: true, repeated: !claimed, wheel }];
  return [409, { error: 'I giri extra di questo aggiornamento si riscattavano solo nel giorno in cui sono comparsi.', code: 'expired', wheel }];
}

// ---------- a spin ----------
const spinOf = (db, userId, requestId) => db.prepare('SELECT * FROM wheel_spins WHERE user_id = ? AND request_id = ?').bind(userId, requestId).first();
export async function spinWheel(env, db, userId, body, { issueStatements }, { random = secureRandom, now = Date.now() } = {}) {
  const requestId = String(body?.requestId ?? ''), kind = body?.kind;
  if (!REQUEST.test(requestId) || !wheelOf(kind)) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  const answer = async (row, repeated) => [200, { ok: true, repeated, spin: spinView(row), wheel: await wheelState(env, db, userId, now) }];
  const before = await spinOf(db, userId, requestId);
  if (before) return before.kind === kind ? answer(before, true) : [409, { error: 'Richiesta già usata.', code: 'invalid' }];
  const day = wheelDay(now), at = new Date(now).toISOString(), spins = kind === 'free' ? 1 : kind === 'bonus' ? CAMPAIGN.spins : PREMIUM_SPINS;
  if (kind === 'premium' && !await db.prepare("SELECT 1 AS yes FROM wheel_days WHERE user_id = ? AND day = ? AND state = 'attivo'").bind(userId, day).first()) return [409, { error: 'Per questi giri serve la giornata Premium della ruota.', code: 'no-premium', wheel: await wheelState(env, db, userId, now) }];
  if (kind === 'bonus' && campaignView(await campaignRow(db, userId), day).state !== 'riscattata') return [409, { error: 'I giri extra non sono attivi oggi.', code: 'no-bonus', wheel: await wheelState(env, db, userId, now) }];
  const item = drawPrize(kind, random);   // drawn once for this request, whatever the number of the spin that is still free
  for (let n = Number((await db.prepare('SELECT COUNT(*) AS n FROM wheel_spins WHERE user_id = ? AND day = ? AND kind = ?').bind(userId, day, kind).first())?.n ?? 0); n < spins; n++) {
    const when = { sql: 'EXISTS (SELECT 1 FROM wheel_spins WHERE user_id = ? AND request_id = ? AND day = ? AND kind = ? AND n = ?)', params: [userId, requestId, day, kind, n] };
    const voucher = await issueStatements(db, userId, { source: 'ruota', sourceId: `${day}:${kind}:${n}`, payload: wheelPayload(item) }, { at, when });
    // the active day is asked again by the very statement that writes: a refund between the two lines stops the spin
    const paid = kind === 'premium' ? " WHERE EXISTS (SELECT 1 FROM wheel_days WHERE user_id = ? AND day = ? AND state = 'attivo')" : kind === 'bonus' ? ' WHERE EXISTS (SELECT 1 FROM campaign_claims WHERE campaign_id = ? AND user_id = ? AND day = ? AND claimed_at IS NOT NULL)' : '', proof = kind === 'premium' ? [userId, day] : kind === 'bonus' ? [CAMPAIGN.id, userId, day] : [];
    await db.batch([db.prepare(`INSERT OR IGNORE INTO wheel_spins (user_id, day, kind, n, request_id, prize_id, prize_index, type, amount, table_version, ledger_id, created_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${paid}`).bind(userId, day, kind, n, requestId, item.id, item.index, item.type, item.amount, WHEEL_VERSION, voucher.ledgerId, at, ...proof), ...voucher.statements]);
    const row = await spinOf(db, userId, requestId);
    if (row) return answer(row, false);
  }
  return [409, { error: kind === 'free' ? 'Il giro gratuito di oggi è già stato usato.' : kind === 'bonus' ? 'I giri extra sono finiti.' : 'I giri Premium di oggi sono finiti.', code: 'used', wheel: await wheelState(env, db, userId, now) }];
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
// The same, for a request of the page: the request, the account, the day, the token and what came of it are ONE row, written together with the change of the token. The same request asked again (an answer lost on the way, a page
// reloaded, midnight in the middle) finds its row and changes nothing: it can never use a second token. A day already active is also written, so that the retry of the next day does not start another.
export async function activateForRequest(db, userId, requestId, { now = Date.now() } = {}) {
  const day = wheelDay(now), at = new Date(now).toISOString(), row = () => db.prepare('SELECT day, token_id AS token FROM wheel_activations WHERE user_id = ? AND request_id = ?').bind(userId, requestId).first();
  const before = await row(); if (before) return { ...before, repeated: true };
  const running = "SELECT id FROM wheel_days WHERE user_id = ? AND day = ? AND state = 'attivo'", waiting = "SELECT id FROM wheel_days WHERE user_id = ? AND state = 'gettone' ORDER BY created_at, id LIMIT 1";
  const out = await db.batch([
    db.prepare(`INSERT OR IGNORE INTO wheel_activations (user_id, request_id, day, token_id, created_at) SELECT ?, ?, ?, x.id, ? FROM (SELECT COALESCE((${running}), (${waiting})) AS id) x WHERE x.id IS NOT NULL`).bind(userId, requestId, day, at, userId, day, userId),
    db.prepare("UPDATE wheel_days SET state = 'attivo', day = ?, updated_at = ? WHERE state = 'gettone' AND id = (SELECT token_id FROM wheel_activations WHERE user_id = ? AND request_id = ? AND day = ?)").bind(day, at, userId, requestId, day)
  ]);
  const done = await row(); return done ? { ...done, repeated: !(out[1]?.meta?.changes > 0) } : null;
}
// ONE PURCHASE A DAY for each account: a row of wheel_purchase_days, unique for (account, day). The page asks before it opens the store (premium.canBuy, POST …/wheel/can-buy), but a payment may arrive all the same: two devices, a store that
// answers late, a purchase that was waiting. What was paid is never lost and never given twice: its token takes the first free day after, and waits. A refund frees the day it had taken.
async function reserveDay(db, userId, id, now) {
  const [y, m, d] = wheelDay(now).split('-').map(Number), at = new Date(now).toISOString();
  for (let i = 0; i < 60; i++) {
    const day = new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10);
    await db.prepare('INSERT OR IGNORE INTO wheel_purchase_days (user_id, day, token_id, created_at) VALUES (?, ?, ?, ?)').bind(userId, day, id, at).run();
    const mine = await db.prepare('SELECT day FROM wheel_purchase_days WHERE token_id = ?').bind(id).first(); if (mine) return mine.day;
  }
  return null;
}
// A verified purchase (worker-billing.js). `live`: the player is there, in the shop or at the wheel, so the day starts now; a payment confirmed later by the store waits as a token instead of being lost in the night.
export async function buyWheelDay(db, userId, hash, { live = true, now = Date.now() } = {}) {
  const id = wheelDayId('negozio', hash), fresh = (await wheelTokenStatement(db, userId, { source: 'negozio', ref: hash }, { at: new Date(now).toISOString() }).run())?.meta?.changes > 0;
  if (fresh) { const day = await reserveDay(db, userId, id, now); if (live && day === wheelDay(now)) await activateWheelDay(db, userId, { id, now }); }
  return purchasedWheelDay(db, userId, hash);
}
export async function purchasedWheelDay(db, userId, hash) { const row = await db.prepare('SELECT state, day FROM wheel_days WHERE id = ? AND user_id = ?').bind(wheelDayId('negozio', hash), userId).first(); return row ? { state: row.state, day: row.day ?? null } : null; }
// Refunded: a token is closed, a day that is running stops. What the spins already gave stays.
export const refundWheelDay = (db, userId, source, ref, at) => db.batch([
  db.prepare("UPDATE wheel_days SET state = 'rimborsato', updated_at = ? WHERE id = ? AND user_id = ? AND state IN ('gettone', 'attivo')").bind(at, wheelDayId(source, ref), userId),
  db.prepare('DELETE FROM wheel_purchase_days WHERE user_id = ? AND token_id = ?').bind(userId, wheelDayId(source, ref))
]);

export async function handleWheel(request, env, path, { json, account, db, tools }) {
  if (!wheelEnabled(env)) return json(request, { error: 'La ruota non è attiva.', code: 'disabled' }, 404);
  if (path === '/api/account/wheel' && request.method === 'GET') return json(request, await wheelState(env, db, account.id));
  if (request.method !== 'POST') return json(request, { error: 'Metodo non consentito.' }, 405);
  const body = await request.json().catch(() => null), requestId = String(body?.requestId ?? '');
  if (path === '/api/account/wheel/spin') { const [status, out] = await spinWheel(env, db, account.id, body, tools); return json(request, out, status); }
  if (!REQUEST.test(requestId)) return json(request, { error: 'Richiesta non valida.', code: 'invalid' }, 400);
  if (path === '/api/account/wheel/campaign') { const [status, out] = await campaignAct(env, db, account.id, body?.action, requestId); return json(request, out, status); }
  if (path === '/api/account/wheel/activate') {
    const done = await activateForRequest(db, account.id, requestId), wheel = await wheelState(env, db, account.id);
    return done ? json(request, { ok: true, repeated: done.repeated, day: done.day, wheel }) : json(request, { error: 'Non hai gettoni da usare.', code: 'no-token', wheel }, 409);
  }
  // asked right before the store opens: one purchase a day, and none while a token waits or a day is running
  if (path === '/api/account/wheel/can-buy') {
    const wheel = await wheelState(env, db, account.id), p = wheel.premium;
    return p.canBuy ? json(request, { ok: true, wheel }) : json(request, p.active ? { error: 'La giornata Premium di oggi è già attiva.', code: 'active', wheel } : p.tokens ? { error: 'Hai già un gettone: usalo prima di comprarne un altro.', code: 'token', wheel } : { error: 'Oggi hai già comprato una giornata Premium: puoi comprarne un’altra domani.', code: 'bought', wheel }, 409);
  }
  if (path === '/api/account/wheel/test-buy') {
    if (!testSite(env, 'WHEEL_TEST_PURCHASES')) return json(request, { error: 'Servizio non trovato.' }, 404);
    const id = wheelDayId('prova', requestId), known = await db.prepare('SELECT 1 AS yes FROM wheel_days WHERE id = ? AND user_id = ?').bind(id, account.id).first();
    if (!known) {
      const { premium } = await wheelState(env, db, account.id);
      if (premium.active) return json(request, { error: 'La giornata Premium di oggi è già attiva.', code: 'active' }, 409);
      if (premium.bought) return json(request, { error: 'Oggi hai già comprato una giornata Premium: puoi comprarne un’altra domani.', code: 'bought' }, 409);
      const at = new Date().toISOString(), day = wheelDay();   // the day is taken and the token born in one write: two calls together make one
      await db.batch([db.prepare('INSERT OR IGNORE INTO wheel_purchase_days (user_id, day, token_id, created_at) VALUES (?, ?, ?, ?)').bind(account.id, day, id, at), wheelTokenStatement(db, account.id, { source: 'prova', ref: requestId }, { at, when: { sql: 'EXISTS (SELECT 1 FROM wheel_purchase_days WHERE user_id = ? AND day = ? AND token_id = ?)', params: [account.id, day, id] } })]);
      await activateWheelDay(db, account.id, { id });
    }
    return json(request, { ok: true, wheel: await wheelState(env, db, account.id) });
  }
  return json(request, { error: 'Non trovato.' }, 404);
}
