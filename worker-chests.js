// THE CHESTS on the Worker (catalogue, odds and rules: src/data/chests.js). A chest is a row with its own id; it belongs to the account, is given once for each reason (UNIQUE id made from the reason) and is opened once.
//   POST /api/account/deposit/chest/open   { id }   decides the contents (secure generator), WRITES them, gives the prizes, answers with them. Asked again — a second click, another device, a lost answer — it gives the same contents
//   POST /api/account/deposit/chest/seen   { id }   the player has watched the opening to the end (until then the page offers to go on from there)
// The list of the chests is in GET /api/account/deposit. States: disponibile → avviata (contents written) → consegnata (prizes given) → aperta (seen). A stop at any point is resumed by the next request, never drawn again:
//   · the contents are written with a compare-and-swap on «contents IS NULL»: of two devices that open together the first decides and the other reads;
//   · vouchers and objects have ids made from the chest and the place of the prize: giving them twice writes nothing;
//   · an object that the account received in the meantime from somewhere else becomes the voucher of compensation, in the same transaction that would have given it.
// Economic prizes are vouchers of the Reward Center (credit_ledger, source «cassa»), objects are cosmetic_grants: there is no other wallet and no other inventory.
// THE SHOP (CHEST_PRODUCTS of src/data/billing-catalog.js). One verified purchase = one chest, source «negozio», reason = the hash of the purchase: the same purchase verified again, from two devices or after a lost answer, writes nothing. It is there BEFORE the
// app may consume the purchase. A refund closes it only while it is still closed («rimborsata»: it can no longer be opened); what was opened stays. On the private TEST site only (CHEST_TEST_PURCHASES) the same chest is given without a
// purchase, source «prova»: nothing is written in `purchases` nor in the ledger.
//   GET  /api/account/deposit/chest/shop       what each chest would give THIS account now, and whether it still makes sense to buy it
//   POST /api/account/deposit/chest/test-buy   { product, requestId }   TEST only
import { CHEST_PRODUCTS, chestProduct } from './src/data/billing-catalog.js';
import { chestLevels, SEASON } from './src/data/pass-season.js';
import { CHEST_KINDS, compensationOf, WEEK_FROM, WEEK_NEED, contentsOf, mondayOf, newItemsOf, plusDays, promiseOf, voucherPayload } from './src/data/chests.js';

export const CHESTS_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS reward_chests (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, edition TEXT, source TEXT NOT NULL, source_id TEXT NOT NULL, season_id TEXT, state TEXT NOT NULL DEFAULT 'disponibile', contents TEXT, created_at TEXT NOT NULL, opened_at TEXT, delivered_at TEXT, seen_at TEXT)",
  'CREATE INDEX IF NOT EXISTS reward_chests_user ON reward_chests (user_id, state, created_at)'
];
export const CHESTS_TABLES = ['reward_chests'];
export const weeklyChestEnabled = env => env?.WEEKLY_CHEST_ENABLED === '1';
const ID = /^cs-[0-9a-f]{40}$/;
const parse = text => { try { return JSON.parse(text ?? 'null'); } catch { return null; } };
const all = async statement => (await statement.all()).results ?? [];
const sha = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(byte => byte.toString(16).padStart(2, '0')).join('');
// An integer from 0 to n - 1, every one as likely as the others (the values that would favour the first ones are drawn again).
export function secureRandom(n) { const limit = Math.floor(0x1_0000_0000 / n) * n; for (;;) { const value = crypto.getRandomValues(new Uint32Array(1))[0]; if (value < limit) return value % n; } }

export const chestId = async (userId, { source, sourceId, seasonId = '', index = 1 }) => `cs-${(await sha(`${userId}|cassa|${source}|${sourceId}|${seasonId ?? ''}|${index}`)).slice(0, 40)}`;
// The statement that gives a chest, for the batch of what earned it; `when` ({ sql, params }) as in issueStatements (worker-rewards.js).
export async function chestStatement(db, userId, spec, { at = new Date().toISOString(), when = null } = {}) {
  const { kind, edition = null, source, sourceId, seasonId = null } = spec;
  if (!CHEST_KINDS[kind]) throw new Error(`cassa sconosciuta: ${kind}`);
  return db.prepare(`INSERT OR IGNORE INTO reward_chests (id, user_id, kind, edition, source, source_id, season_id, created_at) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE 1 = 1${when ? ` AND ${when.sql}` : ''}`).bind(await chestId(userId, spec), userId, kind, edition, source, String(sourceId), seasonId, at, ...(when?.params ?? []));
}

// ---------- the week ----------// The same chests, many accounts at once (the end of a season): one statement for the whole list, the same ids and the same rule «one for each reason».
export async function chestsStatement(db, list, { at = new Date().toISOString(), when } = {}) {
  for (const spec of list) if (!CHEST_KINDS[spec.kind]) throw new Error(`cassa sconosciuta: ${spec.kind}`);
  const ready = await Promise.all(list.map(async spec => [await chestId(spec.userId, spec), spec.userId, spec.kind, spec.source, String(spec.sourceId), spec.seasonId ?? null]));
  return db.prepare(`INSERT OR IGNORE INTO reward_chests (id, user_id, kind, edition, source, source_id, season_id, created_at) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), NULL, json_extract(value, '$[3]'), json_extract(value, '$[4]'), json_extract(value, '$[5]'), ? FROM json_each(?) WHERE ${when.sql}`).bind(at, JSON.stringify(ready), ...when.params);
}

// Five daily prizes from Monday to Sunday, whatever the days: the claims are the rows the daily prize already writes (reward_claims, one for each day of the account). The chest is given by the fifth claim, and again (nothing changes)
// whenever the deposit is read, for this week and the one before: a chest earned on Sunday night is there on Monday.
export async function weeklyChests(env, db, userId, day, at = new Date().toISOString()) {
  const monday = mondayOf(day), from = plusDays(monday, -7);
  const rows = await all(db.prepare('SELECT day FROM reward_claims WHERE user_id = ? AND day >= ? AND day <= ?').bind(userId, from, plusDays(monday, 6)));
  const claims = start => rows.filter(row => mondayOf(row.day) === start).length;
  if (weeklyChestEnabled(env)) for (const start of [from, monday]) if (start >= WEEK_FROM && claims(start) >= WEEK_NEED) await (await chestStatement(db, userId, { kind: 'argento', source: 'settimana', sourceId: start }, { at })).run();
  return { enabled: weeklyChestEnabled(env), monday, sunday: plusDays(monday, 6), days: rows.filter(row => mondayOf(row.day) === monday).map(row => row.day).sort(), claims: claims(monday), need: WEEK_NEED, done: claims(monday) >= WEEK_NEED };
}

// ---------- the levels of the Pass claimed before their chest existed ----------
// Levels 18 and 24 had a voucher or an object only: who claimed them then receives the chest that was added, once, and nothing else of that level again (same id as a chest claimed today).
const CHEST_LEVELS = ['free', 'premium'].flatMap(track => chestLevels(track).map(row => ({ track, row })));
export async function passChestsDue(db, userId, at = new Date().toISOString()) {
  const rows = await all(db.prepare("SELECT track, level, season_id AS seasonId FROM pass_claims p WHERE user_id = ? AND season_id = ? AND track IN ('free', 'premium') AND NOT EXISTS (SELECT 1 FROM reward_chests c WHERE c.user_id = p.user_id AND c.source = 'pass' AND c.season_id = p.season_id AND c.source_id = p.track || ':' || p.level)").bind(userId, SEASON.id)).catch(() => []);
  const due = CHEST_LEVELS.filter(({ track, row }) => rows.some(item => item.track === track && Number(item.level) === row.level));
  if (due.length) await db.batch(await Promise.all(due.map(({ track, row }) => chestStatement(db, userId, { kind: row.chest, edition: row.edition ?? null, source: 'pass', sourceId: `${track}:${row.level}`, seasonId: SEASON.id }, { at }))));
  return due.length;
}

// ---------- the opening ----------
const view = (row, owned) => ({ id: row.id, kind: row.kind, edition: row.edition ?? null, source: row.source, seasonId: row.season_id ?? null, sourceId: row.source_id, state: row.state, createdAt: row.created_at, openedAt: row.opened_at ?? null, contents: row.state === 'disponibile' ? null : parse(row.contents), ...(row.state === 'disponibile' ? { promise: promiseOf(row.kind, { owned, edition: row.edition }) } : {}) });
const read = (db, userId, id) => db.prepare('SELECT * FROM reward_chests WHERE id = ? AND user_id = ?').bind(id, userId).first();
const ownedOf = async (db, userId) => new Set((await all(db.prepare('SELECT item_id AS id FROM cosmetic_grants WHERE user_id = ?').bind(userId))).map(row => row.id));
const grantMark = id => `cassa:${id.slice(3, 19)}`;

// Gives what is written in the chest. `tools`: { grantStatement, issueStatements } of worker-rewards.js (passed in: the two files would import each other).
async function deliver(db, row, { grantStatement, issueStatements }, at) {
  const contents = parse(row.contents) ?? [], mark = grantMark(row.id), statements = [];
  for (const [index, prize] of contents.entries()) {
    const voucher = async (money, when = null) => statements.push(...(await issueStatements(db, row.user_id, { source: 'cassa', sourceId: `${row.id}:${index}`, seasonId: row.season_id, payload: voucherPayload(money) }, { at, when })).statements);
    if (prize.kind === 'buono') { await voucher(prize); continue; }
    for (const id of [prize.id, ...(prize.with ?? [])]) statements.push(grantStatement(db, row.user_id, id, mark, row.season_id, at));
    await voucher(compensationOf(row.kind, prize.id), { sql: 'EXISTS (SELECT 1 FROM cosmetic_grants WHERE user_id = ? AND item_id = ? AND source <> ?)', params: [row.user_id, prize.id, mark] });
  }
  if (statements.length) await db.batch(statements);
  // what was really given: an object that came from elsewhere between the draw and here is written as its compensation
  const mine = new Map((await all(db.prepare('SELECT item_id AS id, source FROM cosmetic_grants WHERE user_id = ?').bind(row.user_id))).map(item => [item.id, item.source]));
  const given = contents.map(prize => (prize.kind === 'oggetto' && mine.has(prize.id) && mine.get(prize.id) !== mark ? { ...compensationOf(row.kind, prize.id), instead: prize.id, compensation: true } : prize));
  await db.prepare("UPDATE reward_chests SET state = 'consegnata', contents = ?, delivered_at = ? WHERE id = ? AND state = 'avviata'").bind(JSON.stringify(given), at, row.id).run();
}
export async function openChest(db, userId, id, tools, { random = secureRandom, now = Date.now() } = {}) {
  if (!ID.test(String(id ?? ''))) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  let row = await read(db, userId, id), first = false; const at = new Date(now).toISOString();
  if (!row) return [404, { error: 'Cassa non trovata.', code: 'not-found' }];
  if (row.state === 'rimborsata') return [409, { error: 'Questa cassa è stata rimborsata e non si può più aprire.', code: 'refunded' }];
  if (row.state === 'disponibile') {
    const contents = contentsOf(row.kind, { owned: await ownedOf(db, userId), random, edition: row.edition });
    first = (await db.prepare("UPDATE reward_chests SET state = 'avviata', contents = ?, opened_at = ? WHERE id = ? AND user_id = ? AND state = 'disponibile' AND contents IS NULL").bind(JSON.stringify(contents), at, id, userId).run())?.meta?.changes > 0;
    row = await read(db, userId, id);
  }
  if (row.state === 'avviata') { await deliver(db, row, tools, at); row = await read(db, userId, id); }
  return [200, { ok: true, first, chest: view(row, null) }];
}
export async function seenChest(db, userId, id, now = Date.now()) {
  if (!ID.test(String(id ?? ''))) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  await db.prepare("UPDATE reward_chests SET state = 'aperta', seen_at = ? WHERE id = ? AND user_id = ? AND state = 'consegnata'").bind(new Date(now).toISOString(), id, userId).run();
  const row = await read(db, userId, id);
  return row ? [200, { ok: true, chest: view(row, row.state === 'disponibile' ? await ownedOf(db, userId) : null) }] : [404, { error: 'Cassa non trovata.', code: 'not-found' }];
}
// The chests of the page: every one still to open or to finish, and the last ones opened. An opening that stopped half way (contents written, prizes not given) is finished here, before anybody asks.
export async function chestsOf(db, userId, tools, now = Date.now()) {
  for (const row of await all(db.prepare("SELECT * FROM reward_chests WHERE user_id = ? AND state = 'avviata' LIMIT 20").bind(userId))) await deliver(db, row, tools, new Date(now).toISOString());
  const rows = [...await all(db.prepare("SELECT * FROM reward_chests WHERE user_id = ? AND state NOT IN ('aperta', 'rimborsata') ORDER BY created_at DESC, id LIMIT 60").bind(userId)), ...await all(db.prepare("SELECT * FROM reward_chests WHERE user_id = ? AND state = 'aperta' ORDER BY opened_at DESC, id LIMIT 30").bind(userId))];
  if (!rows.length) return [];
  const owned = await ownedOf(db, userId);
  return rows.map(row => view(row, owned));
}

// ---------- the shop ----------
export const chestSalesOpen = env => env?.CHEST_SALES_ENABLED === '1';
// TEST only: the private site (password gate on) at an address named «test», with its own flag. Production has none of the three.
export function chestTestOpen(env) {
  if (env?.TEST_ACCESS_ENABLED !== '1' || env?.CHEST_TEST_PURCHASES !== '1') return false;
  try { return /(^|[.-])test([.-]|$)/.test(new URL(env.PUBLIC_BASE_URL).hostname); } catch { return false; }
}
// What the account will certainly own once every chest it has not opened yet is opened: a second chest is offered for what would really be new. What is left to chance (a bonus, a Silver object) is not counted.
async function comingOf(db, userId) {
  const owned = await ownedOf(db, userId);
  for (const row of await all(db.prepare("SELECT kind, edition FROM reward_chests WHERE user_id = ? AND state = 'disponibile' AND kind <> 'argento' ORDER BY created_at, id").bind(userId))) for (const prize of promiseOf(row.kind, { owned, edition: row.edition }).certain) if (prize.kind === 'oggetto') owned.add(prize.id);
  return owned;
}
// Who already owns every object of the Presidenziale is not sold another: its price is for the objects. The Argento and the Tricolore are bought for their resources.
const spent = (product, promise) => product.chest === 'presidenziale' && !newItemsOf(promise).length;
export async function chestShop(env, db, userId) {
  const owned = await comingOf(db, userId), test = chestTestOpen(env), prices = parse(env.CHEST_TEST_PRICES) ?? {};
  return { ok: true, test, open: chestSalesOpen(env), offers: CHEST_PRODUCTS.map(product => { const promise = promiseOf(product.chest, { owned, edition: product.edition }); return { id: product.id, promise, complete: spent(product, promise), ...(test && typeof prices[product.chest] === 'string' ? { trialPrice: prices[product.chest].slice(0, 20) } : {}) }; }) };
}
// The chest of a verified purchase (worker-billing.js). `hash` is the hash of the purchase token, never the token.
export async function buyChest(db, userId, product, hash, at) {
  const spec = { kind: product.effect.chest, edition: product.effect.edition, source: 'negozio', sourceId: hash };
  await (await chestStatement(db, userId, spec, { at })).run();
  return purchasedChest(db, userId, hash);
}
export async function purchasedChest(db, userId, hash) { const row = await read(db, userId, await chestId(userId, { source: 'negozio', sourceId: hash })); return row ? { id: row.id, kind: row.kind, state: row.state } : null; }
export const refundChest = (db, userId, hash, at) => db.prepare("UPDATE reward_chests SET state = 'rimborsata', seen_at = ? WHERE user_id = ? AND source = 'negozio' AND source_id = ? AND state = 'disponibile'").bind(at, userId, hash).run();
export async function testBuyChest(env, db, userId, body, now = Date.now()) {
  if (!chestTestOpen(env)) return [404, { error: 'Servizio non trovato.' }];
  const product = chestProduct(String(body?.product ?? '')), requestId = String(body?.requestId ?? '');
  if (!product || !/^[\w-]{12,64}$/.test(requestId)) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  const spec = { kind: product.chest, edition: product.edition, source: 'prova', sourceId: requestId }, id = await chestId(userId, spec);
  if (!await read(db, userId, id)) {
    if (spent(product, promiseOf(product.chest, { owned: await comingOf(db, userId), edition: product.edition }))) return [409, { error: 'Hai già tutti gli oggetti di questa cassa.', code: 'complete' }];
    await (await chestStatement(db, userId, spec, { at: new Date(now).toISOString() })).run();
  }
  return [200, { ok: true, chest: view(await read(db, userId, id), await ownedOf(db, userId)) }];
}
