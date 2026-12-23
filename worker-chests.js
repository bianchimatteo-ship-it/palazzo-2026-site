// THE CHESTS on the Worker (catalogue, odds and rules: src/data/chests.js). A chest is a row with its own id; it belongs to the account, is given once for each reason (UNIQUE id made from the reason) and is opened once.
//   POST /api/account/deposit/chest/open   { id }   decides the contents (secure generator), WRITES them, gives the prizes, answers with them. Asked again — a second click, another device, a lost answer — it gives the same contents
//   POST /api/account/deposit/chest/seen   { id }   the player has watched the opening to the end (until then the page offers to go on from there)
// The list of the chests is in GET /api/account/deposit. States: disponibile → avviata (contents written) → consegnata (prizes given) → aperta (seen). A stop at any point is resumed by the next request, never drawn again:
//   · the contents are written with a compare-and-swap on «contents IS NULL»: of two devices that open together the first decides and the other reads;
//   · vouchers and objects have ids made from the chest and the place of the prize: giving them twice writes nothing;
//   · an object that the account received in the meantime from somewhere else becomes the voucher of compensation, in the same transaction that would have given it.
// Economic prizes are vouchers of the Reward Center (credit_ledger, source «cassa»), objects are cosmetic_grants: there is no other wallet and no other inventory. No chest can be bought.
import { CHEST_KINDS, COMPENSATION, WEEK_FROM, WEEK_NEED, contentsOf, mondayOf, plusDays, promiseOf, voucherPayload } from './src/data/chests.js';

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
    statements.push(grantStatement(db, row.user_id, prize.id, mark, row.season_id, at));
    await voucher(COMPENSATION[row.kind], { sql: 'EXISTS (SELECT 1 FROM cosmetic_grants WHERE user_id = ? AND item_id = ? AND source <> ?)', params: [row.user_id, prize.id, mark] });
  }
  if (statements.length) await db.batch(statements);
  // what was really given: an object that came from elsewhere between the draw and here is written as its compensation
  const mine = new Map((await all(db.prepare('SELECT item_id AS id, source FROM cosmetic_grants WHERE user_id = ?').bind(row.user_id))).map(item => [item.id, item.source]));
  const given = contents.map(prize => (prize.kind === 'oggetto' && mine.has(prize.id) && mine.get(prize.id) !== mark ? { ...COMPENSATION[row.kind], instead: prize.id, compensation: true } : prize));
  await db.prepare("UPDATE reward_chests SET state = 'consegnata', contents = ?, delivered_at = ? WHERE id = ? AND state = 'avviata'").bind(JSON.stringify(given), at, row.id).run();
}
export async function openChest(db, userId, id, tools, { random = secureRandom, now = Date.now() } = {}) {
  if (!ID.test(String(id ?? ''))) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  let row = await read(db, userId, id), first = false; const at = new Date(now).toISOString();
  if (!row) return [404, { error: 'Cassa non trovata.', code: 'not-found' }];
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
  const rows = [...await all(db.prepare("SELECT * FROM reward_chests WHERE user_id = ? AND state <> 'aperta' ORDER BY created_at DESC, id LIMIT 60").bind(userId)), ...await all(db.prepare("SELECT * FROM reward_chests WHERE user_id = ? AND state = 'aperta' ORDER BY opened_at DESC, id LIMIT 30").bind(userId))];
  if (!rows.length) return [];
  const owned = await ownedOf(db, userId);
  return rows.map(row => view(row, owned));
}
