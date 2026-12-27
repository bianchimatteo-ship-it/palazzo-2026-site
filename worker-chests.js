// THE CHESTS on the Worker (catalogue and rules: src/data/chests.js; the draw: worker-chest-odds.js, which the game never receives). A chest is a row with its own id; it belongs to the account, is given once for each reason (UNIQUE id made from the reason) and is opened once.
//   POST /api/account/deposit/chest/open   { id }   decides the contents (secure generator), WRITES them, gives the prizes, answers with them. Asked again — a second click, another device, a lost answer — it gives the same contents
//   POST /api/account/deposit/chest/seen   { id }   the player has watched the opening to the end (until then the page offers to go on from there)
// The list of the chests is in GET /api/account/deposit. States: disponibile → avviata (contents written) → consegnata (prizes given) → aperta (seen). A stop at any point is resumed by the next request, never drawn again:
//   · the contents are written with a compare-and-swap on «contents IS NULL»: of two devices that open together the first decides and the other reads;
//   · vouchers and objects have ids made from the chest and the place of the prize: giving them twice writes nothing;
//   · every part of an outfit is checked by itself. An object, or a part of it, that the account received in the meantime from somewhere else leaves its place to another one still missing, and only with nothing missing to a resource: the new contents
//     are written with a compare-and-swap on the old ones BEFORE anything is given, and the chest is «consegnata» only if at that very moment nothing of it belongs to somebody else's gift; otherwise it starts again from what is there now.
// Economic prizes are vouchers of the Reward Center (credit_ledger, source «cassa»), objects are cosmetic_grants: there is no other wallet and no other inventory.
// THE SHOP (CHEST_PRODUCTS of src/data/billing-catalog.js). One verified purchase = one chest, source «negozio», reason = the hash of the purchase: the same purchase verified again, from two devices or after a lost answer, writes nothing. It is there BEFORE the
// app may consume the purchase. A refund closes it only while it is still closed («rimborsata»: it can no longer be opened); what was opened stays. On the private TEST site only (CHEST_TEST_PURCHASES) the same chest is given without a
// purchase, source «prova»: nothing is written in `purchases` nor in the ledger. A chest of the shop is drawn when the purchase is verified, on the quote that the player accepted (worker-chest-quotes.js); the opening only shows it.
//   GET  /api/account/deposit/chest/shop       what each chest would give THIS account now, and whether it still makes sense to buy it
//   POST /api/account/deposit/chest/test-buy   { product, requestId }   TEST only
import { CHEST_PRODUCTS, chestProduct } from './src/data/billing-catalog.js';
import { chestLevels, SEASON } from './src/data/pass-season.js';
import { CHEST_KINDS, WEEK_FROM, WEEK_NEED, givenBy, mondayOf, plusDays, promiseOf, voucherPayload } from './src/data/chests.js';
import { contentsOf, insteadOf, oddsOf } from './worker-chest-odds.js';
import { QUOTES_SCHEMA, QUOTES_TABLES, chestsOfProduct, confirmQuote, drawPurchased, drawnFor, makeQuote, reservedOf } from './worker-chest-quotes.js';

export const CHESTS_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS reward_chests (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, edition TEXT, source TEXT NOT NULL, source_id TEXT NOT NULL, season_id TEXT, state TEXT NOT NULL DEFAULT 'disponibile', contents TEXT, created_at TEXT NOT NULL, opened_at TEXT, delivered_at TEXT, seen_at TEXT)",
  'CREATE INDEX IF NOT EXISTS reward_chests_user ON reward_chests (user_id, state, created_at)', ...QUOTES_SCHEMA
];
export const CHESTS_TABLES = ['reward_chests', ...QUOTES_TABLES];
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

// The same chests, many accounts at once (the end of a season): one statement for the whole list, the same ids and the same rule «one for each reason».
export async function chestsStatement(db, list, { at = new Date().toISOString(), when } = {}) {
  for (const spec of list) if (!CHEST_KINDS[spec.kind]) throw new Error(`cassa sconosciuta: ${spec.kind}`);
  const ready = await Promise.all(list.map(async spec => [await chestId(spec.userId, spec), spec.userId, spec.kind, spec.source, String(spec.sourceId), spec.seasonId ?? null]));
  return db.prepare(`INSERT OR IGNORE INTO reward_chests (id, user_id, kind, edition, source, source_id, season_id, created_at) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), NULL, json_extract(value, '$[3]'), json_extract(value, '$[4]'), json_extract(value, '$[5]'), ? FROM json_each(?) WHERE ${when.sql}`).bind(at, JSON.stringify(ready), ...when.params);
}

// ---------- the week ----------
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

// What is written in the chest against what the account owns now, part by part: `mine` is a Map id → source. A part already there from somewhere else is taken away from the prize; a prize with no part left is replaced. null: nothing to change.
function settled(contents, row, mine, mark, random) {
  const foreign = id => mine.has(id) && mine.get(id) !== mark; if (!contents.some(prize => givenBy(prize).some(foreign))) return null;
  const next = contents.map(prize => { const parts = givenBy(prize); if (!parts.some(foreign)) return prize; const [id, ...rest] = parts.filter(part => !foreign(part)); if (!id) return null; const { with: _, ...plain } = prize; return { ...plain, id, ...(rest.length ? { with: rest } : {}) }; });
  for (const [index, prize] of next.entries()) if (!prize) next[index] = insteadOf(contents[index], { chest: row.kind, taken: new Set([...mine.keys(), ...next.filter(Boolean).flatMap(givenBy)]), random, place: next.filter(item => item?.compensation).length });
  return next;
}
// Gives what is written in the chest. `tools`: { grantStatement, issueStatements } of worker-rewards.js (passed in: the two files would import each other).
async function deliver(db, first, { grantStatement, issueStatements }, at, random = secureRandom) {
  const mark = grantMark(first.id);
  for (let row = first, attempt = 0; row?.state === 'avviata' && attempt < 25; row = await read(db, first.user_id, first.id), attempt++) {
    const contents = parse(row.contents) ?? [], mine = new Map((await all(db.prepare('SELECT item_id AS id, source FROM cosmetic_grants WHERE user_id = ?').bind(row.user_id))).map(item => [item.id, item.source])), next = settled(contents, row, mine, mark, random);
    if (next) { await db.prepare("UPDATE reward_chests SET contents = ? WHERE id = ? AND state = 'avviata' AND contents = ?").bind(JSON.stringify(next), row.id, row.contents).run(); continue; }
    const objects = contents.flatMap(givenBy), clear = { sql: "EXISTS (SELECT 1 FROM reward_chests WHERE id = ? AND contents = ?)", params: [row.id, row.contents] }, statements = objects.map(id => grantStatement(db, row.user_id, id, mark, row.season_id, at));
    for (const [index, prize] of contents.entries()) if (prize.kind === 'buono') statements.push(...(await issueStatements(db, row.user_id, { source: 'cassa', sourceId: `${row.id}:${index}`, seasonId: row.season_id, payload: voucherPayload(prize) }, { at, when: clear })).statements);
    statements.push(db.prepare("UPDATE reward_chests SET state = 'consegnata', delivered_at = ? WHERE id = ? AND state = 'avviata' AND contents = ? AND NOT EXISTS (SELECT 1 FROM cosmetic_grants WHERE user_id = ? AND source <> ? AND item_id IN (SELECT value FROM json_each(?)))").bind(at, row.id, row.contents, row.user_id, mark, JSON.stringify(objects)));
    await db.batch(statements);
  }
}
export async function openChest(db, userId, id, tools, { random = secureRandom, now = Date.now() } = {}) {
  if (!ID.test(String(id ?? ''))) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  let row = await read(db, userId, id), first = false; const at = new Date(now).toISOString();
  if (!row) return [404, { error: 'Cassa non trovata.', code: 'not-found' }];
  if (row.state === 'rimborsata') return [409, { error: 'Questa cassa è stata rimborsata e non si può più aprire.', code: 'refunded' }];
  if (row.state === 'disponibile') {
    const contents = await drawnFor(db, userId, id) ?? contentsOf(row.kind, { owned: new Set([...await ownedOf(db, userId), ...await reservedOf(db, userId, id)]), random, edition: row.edition });
    first = (await db.prepare("UPDATE reward_chests SET state = 'avviata', contents = ?, opened_at = ? WHERE id = ? AND user_id = ? AND state = 'disponibile' AND contents IS NULL").bind(JSON.stringify(contents), at, id, userId).run())?.meta?.changes > 0;
    row = await read(db, userId, id);
  }
  if (row.state === 'avviata') { await deliver(db, row, tools, at, random); row = await read(db, userId, id); }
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
// The sale is one switch of the Worker (CHEST_SALES_ENABLED), closed unless it is "1"; the odds are always told before the payment. The products must exist in the stores: docs/qa/casse-negozio.md.
export const chestSalesOpen = env => env?.CHEST_SALES_ENABLED === '1';
// WHERE A PAID CHEST IS NOT OFFERED: Brazil forbids loot boxes in games that minors can reach (Digital ECA, told by Google Play among the requirements by country); in Belgium the gaming authority holds the paid ones to be gambling. The country is the one Cloudflare sees for the
// request, never sent by the client and never kept. CHEST_CLOSED_COUNTRIES changes the list. The first protection stays the availability by country of the product in the two stores; what was already paid is always delivered.
export const chestCountryClosed = (env, country) => String(env?.CHEST_CLOSED_COUNTRIES ?? 'BR,BE').toUpperCase().split(/[\s,;]+/).includes(String(country ?? '?').toUpperCase());
// TEST only: the private site (password gate on) at an address named «test», with its own flag. Production has none of the three.
export function chestTestOpen(env) {
  if (env?.TEST_ACCESS_ENABLED !== '1' || env?.CHEST_TEST_PURCHASES !== '1') return false;
  try { return /(^|[.-])test([.-]|$)/.test(new URL(env.PUBLIC_BASE_URL).hostname); } catch { return false; }
}
// What the account will certainly own once every chest it has not opened yet is opened: a second chest shows what would really be new. What is left to chance is not counted.
async function comingOf(db, userId) {
  const owned = await ownedOf(db, userId);
  for (const row of await all(db.prepare("SELECT kind, edition FROM reward_chests WHERE user_id = ? AND state = 'disponibile' AND kind <> 'argento' ORDER BY created_at, id").bind(userId))) for (const id of promiseOf(row.kind, { owned, edition: row.edition }).certain.flatMap(givenBy)) owned.add(id);
  return owned;
}
export async function chestShop(env, db, userId) {
  const owned = await comingOf(db, userId), test = chestTestOpen(env), prices = parse(env.CHEST_TEST_PRICES) ?? {};
  return { ok: true, test, open: chestSalesOpen(env), offers: CHEST_PRODUCTS.map(product => { const promise = promiseOf(product.chest, { owned, edition: product.edition }); return { id: product.id, promise, complete: !promise.collections.some(item => item.missing.length), ...(test && typeof prices[product.chest] === 'string' ? { trialPrice: prices[product.chest].slice(0, 20) } : {}) }; }) };
}
// The odds of the three chests for this account as they are now, without a quote: only to be read (the Argento of level 18 in the panel of the Pass). Nothing is written.
export async function chestOdds(db, userId) { const owned = await ownedOf(db, userId); return [200, { ok: true, chests: CHEST_PRODUCTS.map(product => ({ chest: product.chest, edition: product.edition, ahead: 0, ...oddsOf(product.chest, { owned, edition: product.edition }) })) }]; }
export async function quoteChest(env, db, userId, body, { random = secureRandom, now = Date.now(), country = null } = {}) {
  if (!chestTestOpen(env) && chestCountryClosed(env, country)) return [403, { error: 'Nel tuo Paese le casse non si possono comprare: si vincono giocando.', code: 'country' }];
  const product = String(body?.product ?? ''); if (!chestsOfProduct(product).length) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  return [200, { ok: true, quote: await makeQuote(db, userId, product, { random, now }) }];
}
export const confirmChestQuote = (db, userId, body, { random = secureRandom, now = Date.now() } = {}) => confirmQuote(db, userId, body?.id, { random, now });
// The chest of a verified purchase (worker-billing.js). `hash` is the hash of the purchase token, never the token.
export async function buyChest(db, userId, product, hash, at, { random = secureRandom, intent = null } = {}) {
  const spec = { kind: product.effect.chest, edition: product.effect.edition, source: 'negozio', sourceId: hash };
  await (await chestStatement(db, userId, spec, { at })).run(); await drawPurchased(db, userId, product.id, [await chestId(userId, spec)], hash, { random, at, intent });
  return purchasedChest(db, userId, hash);
}
// The chests of «Compra tutto», after the transaction that wrote them (worker-bundle.js). Asked again it draws only what is not drawn yet.
export const drawBundle = async (db, userId, productId, specs, ref, at, { random = secureRandom, intent = null } = {}) => drawPurchased(db, userId, productId, await Promise.all(specs.map(spec => chestId(userId, spec))), ref, { random, at, intent });
export async function purchasedChest(db, userId, hash) { const row = await read(db, userId, await chestId(userId, { source: 'negozio', sourceId: hash })); return row ? { id: row.id, kind: row.kind, state: row.state } : null; }
export const refundChest = (db, userId, hash, at) => db.prepare("UPDATE reward_chests SET state = 'rimborsata', seen_at = ? WHERE user_id = ? AND source = 'negozio' AND source_id = ? AND state = 'disponibile'").bind(at, userId, hash).run();
export async function testBuyChest(env, db, userId, body, now = Date.now(), { random = secureRandom } = {}) {
  if (!chestTestOpen(env)) return [404, { error: 'Servizio non trovato.' }];
  const product = chestProduct(String(body?.product ?? '')), requestId = String(body?.requestId ?? '');
  if (!product || !/^[\w-]{12,64}$/.test(requestId)) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  const spec = { kind: product.chest, edition: product.edition, source: 'prova', sourceId: requestId }, id = await chestId(userId, spec), at = new Date(now).toISOString();
  if (!await read(db, userId, id)) await (await chestStatement(db, userId, spec, { at })).run();
  await drawPurchased(db, userId, product.id, [id], `prova-${requestId}`, { random, at });
  return [200, { ok: true, chest: view(await read(db, userId, id), await ownedOf(db, userId)) }];
}
