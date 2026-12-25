// «COMPRA TUTTO» on the Worker (what it holds: MEGA_PRODUCT in src/data/billing-catalog.js).
//   GET  /api/account/bundle            whether this account can take it, what it already owns, and the delivery (content by content) once it has it
//   POST /api/account/bundle/test-buy   { requestId }   private TEST site only: the whole delivery without a purchase
// One verified purchase = one delivery. Everything is written by ONE transaction (a batch of D1): either all of it is there or nothing is. Every row has an id made from the purchase, so a second verification, a restore or two devices together
// write nothing more. The row of `bundle_deliveries` is the receipt; the contents are the ones the game already has: the right to the Pass (pass_rights), a token of the wheel (wheel_days), a voucher of 100.000 € (credit_ledger), the days of
// Ad-Free (adfree_grants: they queue, they never overlap a subscription or other days), three chests (reward_chests). The permanent rights are entitlements like any other product's (worker-billing.js writes them from the purchase).
// CLOSED unless MEGA_SALES_ENABLED="1": a switch of its own, that opens neither the chests nor the modes. A purchase that arrives while it is closed, or outside the season, is refused and never acknowledged: the store gives the money back.
import { MEGA_PRODUCT, entitlementsOfProduct } from './src/data/billing-catalog.js';
import { adFreeStatement, passRightStatement, seasonPassOwned } from './worker-pass.js';
import { chestId, chestStatement } from './worker-chests.js';
import { issueStatements } from './worker-rewards.js';
import { testSite, wheelDayId, wheelEnabled, wheelTokenStatement } from './worker-wheel.js';

export const BUNDLE_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS bundle_deliveries (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, product_id TEXT NOT NULL, source TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'consegnato', season_id TEXT, contents TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)",
  'CREATE INDEX IF NOT EXISTS bundle_deliveries_user ON bundle_deliveries (user_id, state)'
];
export const BUNDLE_TABLES = ['bundle_deliveries'];
export const megaSalesOpen = env => env?.MEGA_SALES_ENABLED === '1';
const RIGHTS = entitlementsOfProduct(MEGA_PRODUCT), FX = MEGA_PRODUCT.effect;
const parse = text => { try { return JSON.parse(text ?? 'null'); } catch { return null; } };
const all = async statement => (await statement.all()).results ?? [];
const FUNDS = ref => ({ source: 'bundle', sourceId: ref, payload: { options: [{ type: 'funds', amount: FX.funds }] } });
const CHESTS = ref => FX.chests.map(item => ({ kind: item.chest, edition: item.edition, source: 'negozio', sourceId: `${ref}:${item.chest}` }));

// What of the bundle the account already owns (permanent rights and the Pass of the season): with even one, it is not offered.
async function ownedOf(env, db, userId, now) {
  const rows = await all(db.prepare('SELECT entitlement AS id, active, expires_at AS expiresAt FROM entitlements WHERE user_id = ?').bind(userId));
  const pass = await seasonPassOwned(env, db, userId, now), rights = RIGHTS.filter(key => rows.some(row => row.id === key && row.active && (row.expiresAt == null || row.expiresAt > now)));
  return { season: pass.season, owned: [...rights, ...(pass.owned ? ['pass'] : [])] };
}
const latest = (db, userId) => db.prepare("SELECT * FROM bundle_deliveries WHERE user_id = ? ORDER BY (state = 'consegnato') DESC, created_at DESC LIMIT 1").bind(userId).first();

// Reads back, one by one, what the delivery wrote: the proof shown to the owner of the TEST site and used by the tests.
async function verified(db, row) {
  const ref = row.id, id = row.user_id, contents = parse(row.contents) ?? {}, has = async (sql, ...params) => Boolean(await db.prepare(sql).bind(...params).first()), chests = [];
  for (const spec of CHESTS(ref)) chests.push({ kind: spec.kind, ok: await has('SELECT 1 AS yes FROM reward_chests WHERE id = ?', await chestId(id, spec)) });
  return [
    { id: 'pass', ok: await has('SELECT 1 AS yes FROM pass_rights WHERE id = ?', `stagione:mega:${ref}`) }, { id: 'wheel', ok: await has('SELECT 1 AS yes FROM wheel_days WHERE id = ?', wheelDayId('bundle', ref)) },
    { id: 'funds', amount: FX.funds, ok: await has('SELECT 1 AS yes FROM credit_ledger WHERE ledger_id = ? AND user_id = ?', contents.ledgerId ?? '', id) }, { id: 'adfree', days: FX.adFreeDays, ok: await has('SELECT 1 AS yes FROM adfree_grants WHERE id = ?', `${id}:mega:${ref}`) },
    ...chests.map(item => ({ id: `chest-${item.kind}`, ok: item.ok })), ...(await Promise.all(RIGHTS.map(async key => ({ id: key, ok: await has('SELECT 1 AS yes FROM entitlements WHERE user_id = ? AND entitlement = ? AND active = 1', id, key) }))))
  ];
}
export async function megaState(env, db, userId, now = Date.now()) {
  const { season, owned } = await ownedOf(env, db, userId, now), row = await latest(db, userId), had = row?.state === 'consegnato', test = testSite(env, 'MEGA_TEST_PURCHASES');
  const reason = had ? 'owned' : owned.length ? 'partial' : season.state !== 'in-corso' && !test ? 'season' : !megaSalesOpen(env) && !test ? 'closed' : 'available';
  return { ok: true, product: MEGA_PRODUCT.id, reason, owned, test, season: { id: season.id, state: season.state }, delivery: row ? { state: row.state, at: row.created_at, source: row.source, contents: await verified(db, row) } : null };
}

export async function deliverMega(env, db, userId, ref, { source = 'negozio', now = Date.now() } = {}) {
  const at = new Date(now).toISOString(), before = await db.prepare('SELECT * FROM bundle_deliveries WHERE id = ?').bind(ref).first();
  if (before) return before.user_id === userId && before.state === 'consegnato' ? { ok: true, repeated: true, contents: await verified(db, before) } : { ok: false, code: 'closed' };
  const { season } = await ownedOf(env, db, userId, now), funds = await issueStatements(db, userId, FUNDS(ref), { at });
  if (source === 'negozio' && season.state !== 'in-corso') return { ok: false, code: 'season' };
  await db.batch([
    db.prepare("INSERT INTO bundle_deliveries (id, user_id, product_id, source, state, season_id, contents, created_at, updated_at) VALUES (?, ?, ?, ?, 'consegnato', ?, ?, ?, ?)").bind(ref, userId, MEGA_PRODUCT.id, source, season.id, JSON.stringify({ ledgerId: funds.ledgerId }), at, at),   // a plain INSERT: of two at once the second fails whole, and is answered with what the first wrote
    passRightStatement(db, userId, season.id, { id: `stagione:mega:${ref}`, kind: 'stagione', source: source === 'negozio' ? 'negozio' : 'prova' }, now),
    wheelTokenStatement(db, userId, { source: 'bundle', ref }, { at }), ...funds.statements,
    adFreeStatement(db, userId, `mega:${ref}`, FX.adFreeDays, 'bundle', at),
    ...await Promise.all(CHESTS(ref).map(spec => chestStatement(db, userId, spec, { at })))
  ]).catch(async error => { if (!await db.prepare('SELECT 1 AS yes FROM bundle_deliveries WHERE id = ?').bind(ref).first()) throw error; });
  const row = await db.prepare('SELECT * FROM bundle_deliveries WHERE id = ?').bind(ref).first();
  return row?.user_id === userId ? { ok: true, contents: await verified(db, row) } : { ok: false, code: 'closed' };
}
// Refunded: what was not used goes back (the voucher still in the deposit, the chests still closed, the wheel, the days not yet enjoyed, the Pass); what was spent, opened or claimed stays. The permanent rights follow the purchase (syncEntitlements).
export async function refundMega(db, userId, ref, now = Date.now()) {
  const at = new Date(now).toISOString(), row = await db.prepare("SELECT * FROM bundle_deliveries WHERE id = ? AND user_id = ? AND state = 'consegnato'").bind(ref, userId).first();
  if (!row) return { ok: false };
  const one = (sql, ...params) => db.prepare(sql).bind(...params), statements = [one("UPDATE bundle_deliveries SET state = 'rimborsato', updated_at = ? WHERE id = ?", at, ref),
    one("UPDATE pass_rights SET state = 'rimborsato', updated_at = ? WHERE id = ?", at, `stagione:mega:${ref}`), one("UPDATE wheel_days SET state = 'rimborsato', updated_at = ? WHERE id = ? AND state IN ('gettone', 'attivo')", at, wheelDayId('bundle', ref)),
    one("UPDATE credit_ledger SET state = 'refunded', refunded_at = ? WHERE ledger_id = ? AND user_id = ? AND state = 'pending'", at, parse(row.contents)?.ledgerId ?? '', userId), one("UPDATE adfree_grants SET state = 'rimborsato', updated_at = ? WHERE id = ?", at, `${userId}:mega:${ref}`)];
  for (const spec of CHESTS(ref)) statements.push(one("UPDATE reward_chests SET state = 'rimborsata', seen_at = ? WHERE id = ? AND state = 'disponibile'", at, await chestId(userId, spec)));
  await db.batch(statements);
  return { ok: true, refunded: true };
}

export async function handleBundle(request, env, path, { json, account, db }) {
  if (path === '/api/account/bundle' && request.method === 'GET') return json(request, { ...await megaState(env, db, account.id), wheel: wheelEnabled(env) });
  if (path === '/api/account/bundle/test-buy' && request.method === 'POST') {
    if (!testSite(env, 'MEGA_TEST_PURCHASES')) return json(request, { error: 'Servizio non trovato.' }, 404);
    const requestId = String((await request.json().catch(() => null))?.requestId ?? ''), ref = `prova-${requestId}`;
    if (!/^[\w-]{12,64}$/.test(requestId)) return json(request, { error: 'Richiesta non valida.', code: 'invalid' }, 400);
    const state = await megaState(env, db, account.id), mine = await db.prepare('SELECT 1 AS yes FROM bundle_deliveries WHERE id = ? AND user_id = ?').bind(ref, account.id).first();
    if (!mine && state.reason !== 'available') return json(request, { error: state.reason === 'owned' ? 'Hai già questo pacchetto.' : 'Possiedi già una parte del pacchetto: non è disponibile per il tuo account.', code: state.reason, owned: state.owned }, 409);
    const out = await deliverMega(env, db, account.id, ref, { source: 'prova' });
    if (!out.ok) return json(request, { error: 'Il pacchetto non è disponibile.', code: out.code }, 409);
    // the permanent rights a real purchase would bring, marked as a trial
    const at = new Date().toISOString();
    await db.batch(RIGHTS.map(key => db.prepare("INSERT INTO entitlements (user_id, entitlement, active, source_token_hash, expires_at, state, updated_at) VALUES (?, ?, 1, ?, NULL, 'PROVA', ?) ON CONFLICT(user_id, entitlement) DO UPDATE SET active = 1, source_token_hash = excluded.source_token_hash, expires_at = NULL, state = 'PROVA', updated_at = excluded.updated_at WHERE entitlements.active = 0").bind(account.id, key, ref, at)));
    return json(request, await megaState(env, db, account.id));
  }
  return json(request, { error: 'Non trovato.' }, 404);
}
