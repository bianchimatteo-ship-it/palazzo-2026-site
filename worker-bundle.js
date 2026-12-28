// «COMPRA TUTTO» on the Worker (what it holds: MEGA_PRODUCT in src/data/billing-catalog.js).
//   GET  /api/account/bundle            whether this account can take it, what it already owns, and the delivery (content by content) once it has it
//   POST /api/account/bundle/test-buy   { requestId }   private TEST site only: the whole delivery without a purchase
// One verified purchase = one delivery. Everything is written by ONE transaction (a batch of D1): either all of it is there or nothing is. Every row has an id made from the purchase, so a second verification, a restore or two devices together
// write nothing more. The row of `bundle_deliveries` is the receipt; the contents are the ones the game already has: the right to the Pass (pass_rights), a token of the wheel (wheel_days), a voucher of 100.000 € (credit_ledger), the days of
// Ad-Free (adfree_grants: they queue, they never overlap a subscription or other days), three chests (reward_chests), the permanent rights (entitlements) and the row of the purchase itself: all in the SAME transaction.
// WHO MAY HAVE IT: who owns none of its parts. A part is: one of the permanent rights, the Pass of the season (or a running subscription to it), and Ad-Free not used up yet: a subscription, days that are running, or days still in the queue (they
// were already earned or paid). It is asked twice: to answer the page (ownedOf) and again by the very statement that writes the receipt (eligible), so that a single part bought in the same moment on another device is seen.
// CLOSED unless MEGA_SALES_ENABLED="1": a switch of its own, that opens neither the chests nor the modes. A purchase that arrives while it is closed, or outside the season, is refused and never acknowledged: the store gives the money back.
import { AD_FREE, MEGA_PRODUCT, PRODUCTS, entitlementsOfProduct } from './src/data/billing-catalog.js';
import { adFreeStatement, passRightStatement, seasonPassOwned } from './worker-pass.js';
import { chestId, chestStatement, drawBundle } from './worker-chests.js';
import { issueStatements } from './worker-rewards.js';
import { testSite, wheelDayId, wheelEnabled, wheelTokenStatement } from './worker-wheel.js';

export const BUNDLE_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS bundle_deliveries (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, product_id TEXT NOT NULL, source TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'consegnato', season_id TEXT, contents TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)",
  'CREATE INDEX IF NOT EXISTS bundle_deliveries_user ON bundle_deliveries (user_id, state)'
];
export const BUNDLE_TABLES = ['bundle_deliveries'];
// What it holds was approved for the first season only: the seasons that follow it do not reopen the sale.
const megaSeason = season => season.number === 1 && season.state === 'in-corso';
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
  const quiet = rows.some(row => row.id === 'adfree' && row.active && (row.expiresAt == null || row.expiresAt > now)) || Boolean(await db.prepare(`SELECT 1 AS yes FROM adfree_grants WHERE user_id = ? AND ${DAYS_LEFT}`).bind(userId, now).first());
  return { season: pass.season, owned: [...rights, ...(pass.owned ? ['pass'] : []), ...(quiet ? ['adfree'] : [])] };
}
const DAYS_LEFT = "(state = 'in-coda' OR (state = 'attivo' AND ends_at > ?))";
// The products that give one of its parts: a purchase of theirs may be written before its right is.
const PARTS = [...PRODUCTS.filter(item => entitlementsOfProduct(item).some(key => RIGHTS.includes(key))).map(item => item.id), AD_FREE.id], marks = list => list.map(() => '?').join(', ');
// The same question as ownedOf, as a condition of the INSERT. `ref`: what this very purchase wrote does not count.
const eligible = (userId, ref, seasonId, now) => ({
  sql: [`NOT EXISTS (SELECT 1 FROM entitlements WHERE user_id = ? AND active = 1 AND (expires_at IS NULL OR expires_at > ?) AND COALESCE(source_token_hash, '') <> ? AND entitlement IN (${marks([...RIGHTS, 'adfree'])}))`,
    `NOT EXISTS (SELECT 1 FROM purchases WHERE user_id = ? AND state = 'PURCHASED' AND token_hash <> ? AND (expires_at IS NULL OR expires_at > ?) AND product_id IN (${marks(PARTS)}))`,
    "NOT EXISTS (SELECT 1 FROM pass_rights WHERE user_id = ? AND state = 'attivo' AND ((kind <> 'abbonamento' AND season_id = ?) OR (kind = 'abbonamento' AND starts_at <= ? AND ends_at > ?)))",
    `NOT EXISTS (SELECT 1 FROM adfree_grants WHERE user_id = ? AND ${DAYS_LEFT})`, "NOT EXISTS (SELECT 1 FROM bundle_deliveries WHERE user_id = ? AND state = 'consegnato')"].join(' AND '),
  params: [userId, now, ref, ...RIGHTS, 'adfree', userId, ref, now, ...PARTS, userId, seasonId, now, now, userId, now, userId]
});
const delivered = (userId, ref) => ({ sql: "EXISTS (SELECT 1 FROM bundle_deliveries WHERE id = ? AND user_id = ? AND state = 'consegnato')", params: [ref, userId] });
// The permanent rights and the row of the purchase: written with the delivery, and written again, changing nothing that is right, whenever the same purchase comes back or the page reads it.
function closing(db, userId, ref, { source, purchase }, at) {
  const when = delivered(userId, ref), out = RIGHTS.map(key => db.prepare(`INSERT INTO entitlements (user_id, entitlement, active, source_token_hash, expires_at, state, updated_at) SELECT ?, ?, 1, ?, NULL, ?, ? WHERE ${when.sql} ON CONFLICT(user_id, entitlement) DO UPDATE SET active = 1, source_token_hash = excluded.source_token_hash, expires_at = NULL, state = excluded.state, updated_at = excluded.updated_at WHERE entitlements.active = 0 OR entitlements.expires_at IS NOT NULL`).bind(userId, key, ref, source === 'prova' ? 'PROVA' : 'PURCHASED', at, ...when.params));
  if (purchase) out.push(db.prepare(`INSERT INTO purchases (token_hash, user_id, product_id, kind, store, order_id, state, acknowledged, consumed, expires_at, auto_renewing, base_plan, created_at, updated_at) SELECT ?, ?, ?, ?, ?, ?, 'PURCHASED', ?, 0, NULL, NULL, NULL, ?, ? WHERE ${when.sql} ON CONFLICT(token_hash) DO UPDATE SET state = 'PURCHASED', acknowledged = MAX(purchases.acknowledged, excluded.acknowledged), order_id = COALESCE(excluded.order_id, purchases.order_id), updated_at = excluded.updated_at WHERE purchases.user_id = excluded.user_id`).bind(ref, userId, MEGA_PRODUCT.id, MEGA_PRODUCT.kind, purchase.store, purchase.orderId ?? null, purchase.acknowledged ? 1 : 0, at, at, ...when.params));
  return out;
}
export const megaDelivered = async (db, userId, ref) => Boolean(await db.prepare("SELECT 1 AS yes FROM bundle_deliveries WHERE id = ? AND user_id = ? AND state = 'consegnato'").bind(ref, userId).first());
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
  // a delivery written by an older version could have stopped before its last rights: whoever reads it finishes it, and only a delivery with every part in place is called delivered
  let contents = row ? await verified(db, row) : null;
  if (had && contents.some(item => !item.ok)) { await db.batch(closing(db, userId, row.id, { source: row.source }, new Date(now).toISOString())); contents = await verified(db, row); }
  const reason = had ? 'owned' : owned.length ? 'partial' : !megaSeason(season) && !test ? 'season' : !megaSalesOpen(env) && !test ? 'closed' : 'available';
  return { ok: true, product: MEGA_PRODUCT.id, reason, owned, test, season: { id: season.id, state: season.state }, delivery: row ? { state: had && contents.some(item => !item.ok) ? 'in-corso' : row.state, at: row.created_at, source: row.source, contents } : null };
}

// { ok, contents } | { ok: false, code: 'season' | 'partial' (with `owned`) | 'closed' }. `purchase` ({ store, orderId, acknowledged }): the row of the purchase, written by the same transaction.
export async function deliverMega(env, db, userId, ref, { source = 'negozio', now = Date.now(), purchase = null, intent = null } = {}) {
  const at = new Date(now).toISOString(), before = await db.prepare('SELECT * FROM bundle_deliveries WHERE id = ?').bind(ref).first();
  const answer = async (row, repeated) => { await drawBundle(db, userId, MEGA_PRODUCT.id, CHESTS(ref), ref, at, { intent }); const contents = await verified(db, row); if (contents.some(item => !item.ok)) throw Object.assign(new Error('Consegna incompleta.'), { code: 'bundle-incomplete' }); return { ok: true, repeated, contents }; };   // never said to be delivered while a part is missing: the store is not answered, and the next request finishes it
  if (before) { if (before.user_id !== userId || before.state !== 'consegnato') return { ok: false, code: 'closed' }; await db.batch(closing(db, userId, ref, { source, purchase }, at)); return answer(before, true); }
  const { season, owned } = await ownedOf(env, db, userId, now), when = delivered(userId, ref), may = eligible(userId, ref, season.id, now);
  if (source === 'negozio' && !megaSeason(season)) return { ok: false, code: 'season' };
  if (owned.length) return { ok: false, code: 'partial', owned };
  const funds = await issueStatements(db, userId, FUNDS(ref), { at, when });
  // the receipt is written only if the account still owns none of the parts; everything after it only if the receipt is there
  await db.batch([
    db.prepare(`INSERT OR IGNORE INTO bundle_deliveries (id, user_id, product_id, source, state, season_id, contents, created_at, updated_at) SELECT ?, ?, ?, ?, 'consegnato', ?, ?, ?, ? WHERE ${may.sql}`).bind(ref, userId, MEGA_PRODUCT.id, source, season.id, JSON.stringify({ ledgerId: funds.ledgerId }), at, at, ...may.params),
    passRightStatement(db, userId, season.id, { id: `stagione:mega:${ref}`, kind: 'stagione', source: source === 'negozio' ? 'negozio' : 'prova' }, now, when),
    wheelTokenStatement(db, userId, { source: 'bundle', ref }, { at, when }), ...funds.statements,
    adFreeStatement(db, userId, `mega:${ref}`, FX.adFreeDays, 'bundle', at, when),
    ...await Promise.all(CHESTS(ref).map(spec => chestStatement(db, userId, spec, { at, when }))),
    ...closing(db, userId, ref, { source, purchase }, at)
  ]);
  const row = await db.prepare('SELECT * FROM bundle_deliveries WHERE id = ?').bind(ref).first();
  if (row) return row.user_id === userId ? answer(row, false) : { ok: false, code: 'closed' };
  return { ok: false, code: 'partial', owned: (await ownedOf(env, db, userId, now)).owned };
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
    if (!out.ok) return json(request, { error: 'Il pacchetto non è disponibile.', code: out.code, ...(out.owned ? { owned: out.owned } : {}) }, 409);
    return json(request, await megaState(env, db, account.id));
  }
  return json(request, { error: 'Non trovato.' }, 404);
}
