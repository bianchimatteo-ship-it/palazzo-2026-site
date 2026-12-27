// THE QUOTE OF A CHEST BEFORE ITS PAYMENT, and the draw that keeps its word. The odds depend on what the account already owns, so they are the service's to say, for a given account and a given moment:
//   POST /api/account/deposit/chest/quote          { product }   a quote: the exact odds of that product for this account now, valid for QUOTE_MINUTES. The client sends only the name of the product: what the account owns is read here
//   POST /api/account/deposit/chest/quote/confirm  { id }        right before the store opens. Nothing changed: the quote is confirmed. Something did (an object received in the meantime, another chest, new rules, too much time): { changed: true } with a
//                                                                NEW quote, that has to be shown and confirmed in its turn
// A chest that was PAID FOR is drawn when the purchase is verified, not when it is opened: the pool is the one of the quote, the result is written in chest_draws and never drawn again; the player sees it only by opening. If the payment is confirmed later and
// the account has changed, objects already owned are out of the draw (told in the panel) and the row says so (`aligned` = 0). A chest without a quote (an old app, a purchase restored elsewhere) is drawn all the same: nobody loses what was paid.
// Everything already waiting is drawn first: of two closed chests of the same kind the second knows what the first holds, so no object comes out twice; the odds told for the second weigh what the first may hold, without revealing it.
import { MEGA_PRODUCT, chestProduct } from './src/data/billing-catalog.js';
import { givenBy } from './src/data/chests.js';
import { RULES, contentsOf, oddsOf } from './worker-chest-odds.js';

export const QUOTES_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS chest_quotes (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, product_id TEXT NOT NULL, fingerprint TEXT NOT NULL, odds TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'aperto', created_at TEXT NOT NULL, expires_at TEXT NOT NULL, confirmed_at TEXT, used_by TEXT)",
  'CREATE INDEX IF NOT EXISTS chest_quotes_user ON chest_quotes (user_id, product_id, state, created_at)',
  'CREATE TABLE IF NOT EXISTS chest_draws (chest_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, contents TEXT NOT NULL, quote_id TEXT, aligned INTEGER, created_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS chest_draws_user ON chest_draws (user_id, kind)'
];
export const QUOTES_TABLES = ['chest_quotes', 'chest_draws'];
export const QUOTE_MINUTES = 15;
const QUOTE_ID = /^cq-[0-9a-f-]{36}$/;
const parse = text => { try { return JSON.parse(text ?? 'null'); } catch { return null; } };
const all = async statement => (await statement.all()).results ?? [];
const sha = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(byte => byte.toString(16).padStart(2, '0')).join('');
// the chests that a product holds: one, or the three of «Compra tutto»
export const chestsOfProduct = id => { const one = chestProduct(id); return one ? [{ chest: one.chest, edition: one.edition }] : id === MEGA_PRODUCT.id ? MEGA_PRODUCT.effect.chests.map(item => ({ ...item })) : []; };

const ownedOf = async (db, userId) => new Set((await all(db.prepare('SELECT item_id AS id FROM cosmetic_grants WHERE user_id = ?').bind(userId))).map(row => row.id));
const closedOf = (db, userId) => all(db.prepare("SELECT c.id, c.kind, c.edition, d.contents AS drawn FROM reward_chests c LEFT JOIN chest_draws d ON d.chest_id = c.id WHERE c.user_id = ? AND c.state = 'disponibile' ORDER BY c.created_at, c.id").bind(userId));
const inside = rows => rows.flatMap(row => (parse(row.drawn) ?? []).flatMap(givenBy));
// The objects that closed chests already drawn will give (`but`: not this one).
export async function reservedOf(db, userId, but = null) { return new Set(inside((await closedOf(db, userId)).filter(row => row.id !== but))); }
export const drawnFor = async (db, userId, chestId) => parse((await db.prepare('SELECT contents FROM chest_draws WHERE chest_id = ? AND user_id = ?').bind(chestId, userId).first())?.contents);

// Draws, once and for all, one closed chest. INSERT OR IGNORE: of two requests together one draws, the other finds it done.
async function draw(db, userId, row, { random, at, quote = null, aligned = null }) {
  const contents = contentsOf(row.kind, { owned: new Set([...await ownedOf(db, userId), ...await reservedOf(db, userId, row.id)]), random, edition: row.edition });
  await db.prepare("INSERT OR IGNORE INTO chest_draws (chest_id, user_id, kind, contents, quote_id, aligned, created_at) SELECT ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM reward_chests WHERE id = ? AND user_id = ? AND state = 'disponibile')").bind(row.id, userId, row.kind, JSON.stringify(contents), quote, aligned, at, row.id, userId).run();
}
async function drawWaiting(db, userId, kinds, { random, at, but = [] }) { for (const row of await closedOf(db, userId)) if (!row.drawn && kinds.includes(row.kind) && !but.includes(row.id)) await draw(db, userId, row, { random, at }); }

// The state the odds of a product depend on, and its fingerprint. `but`: the chests of this very purchase, that do not count as already there.
async function standing(db, userId, parts, but = []) {
  const owned = await ownedOf(db, userId), waiting = (await closedOf(db, userId)).filter(row => !but.includes(row.id)), rows = [];
  for (const { chest, edition } of parts) {
    const ahead = waiting.filter(row => row.kind === chest && !(chest === 'tricolore' && ['onori', 'picchetto'].includes(row.edition))).length, odds = oddsOf(chest, { owned, edition, ahead }), pool = [...odds.objects.map(row => row.prize.id)].sort();
    rows.push({ chest, edition, ahead, odds, print: [chest, edition ?? '', ahead, pool, odds.count] });
  }
  return { rows, fingerprint: await sha(JSON.stringify([RULES, rows.map(row => row.print)])) };
}
const shown = row => ({ id: row.id, product: row.product_id, expiresAt: row.expires_at, chests: parse(row.odds) });

export async function makeQuote(db, userId, productId, { random, now = Date.now() }) {
  const parts = chestsOfProduct(String(productId ?? '')); if (!parts.length) return null;
  const at = new Date(now).toISOString(); await drawWaiting(db, userId, parts.map(item => item.chest), { random, at });
  const { rows, fingerprint } = await standing(db, userId, parts);
  // the same question asked again within a few minutes has the same answer, not another row
  const same = await db.prepare("SELECT * FROM chest_quotes WHERE user_id = ? AND product_id = ? AND state = 'aperto' AND fingerprint = ? AND expires_at > ? ORDER BY created_at DESC LIMIT 1").bind(userId, productId, fingerprint, new Date(now + QUOTE_MINUTES * 30_000).toISOString()).first();
  if (same) return shown(same);
  const row = { id: `cq-${crypto.randomUUID()}`, product_id: productId, expires_at: new Date(now + QUOTE_MINUTES * 60_000).toISOString(), odds: JSON.stringify(rows.map(({ chest, edition, ahead, odds }) => ({ chest, edition, ahead, ...odds }))) };
  await db.batch([
    db.prepare("UPDATE chest_quotes SET state = 'superato' WHERE user_id = ? AND product_id = ? AND state = 'aperto'").bind(userId, productId),
    db.prepare("DELETE FROM chest_quotes WHERE user_id = ? AND state IN ('aperto', 'superato') AND created_at < ?").bind(userId, new Date(now - 30 * 86_400_000).toISOString()),
    db.prepare('INSERT INTO chest_quotes (id, user_id, product_id, fingerprint, odds, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(row.id, userId, productId, fingerprint, row.odds, at, row.expires_at)
  ]);
  return shown(row);
}
export async function confirmQuote(db, userId, id, { random, now = Date.now() }) {
  if (!QUOTE_ID.test(String(id ?? ''))) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  const row = await db.prepare('SELECT * FROM chest_quotes WHERE id = ? AND user_id = ?').bind(id, userId).first(); if (!row) return [404, { error: 'Preventivo non trovato.', code: 'not-found' }];
  const at = new Date(now).toISOString(), { fingerprint } = await standing(db, userId, chestsOfProduct(row.product_id));
  if (['aperto', 'confermato'].includes(row.state) && row.expires_at > at && row.fingerprint === fingerprint) {
    // THE INTENT OF ONE PAYMENT: its number is the one of the quote, and there is one open intent for each account and product (an older one that was confirmed and not paid is set aside)
    await db.batch([
      db.prepare("UPDATE chest_quotes SET state = 'superato' WHERE user_id = ? AND product_id = ? AND state = 'confermato' AND id <> ?").bind(userId, row.product_id, id),
      db.prepare("UPDATE chest_quotes SET state = 'confermato', confirmed_at = ? WHERE id = ? AND user_id = ? AND state IN ('aperto', 'confermato')").bind(at, id, userId)
    ]);
    return [200, { ok: true, changed: false, quote: shown(row) }];
  }
  await db.prepare("UPDATE chest_quotes SET state = 'superato' WHERE id = ? AND user_id = ? AND state IN ('aperto', 'confermato')").bind(id, userId).run();
  return [200, { ok: true, changed: true, quote: await makeQuote(db, userId, row.product_id, { random, now }) }];
}
// Which quote a purchase was made on. `intent` is the number the app kept from the confirmation: it counts only if it is a confirmed quote of THIS account and product that no other purchase has taken (the server decides, the app only points).
// Without it (a restore, an older app) the open intent of the product counts, if recent. A quote serves one purchase: it is taken by one UPDATE, and a repeated verification of the same purchase finds it again.
const INTENT_DAYS = 30;
async function claimIntent(db, userId, productId, ref, intent, now) {
  const taken = () => db.prepare("SELECT * FROM chest_quotes WHERE user_id = ? AND product_id = ? AND used_by = ?").bind(userId, productId, ref).first();
  const before = await taken(); if (before) return before;
  const take = "UPDATE chest_quotes SET state = 'usato', used_by = ? WHERE user_id = ? AND product_id = ? AND used_by IS NULL AND confirmed_at IS NOT NULL AND ";
  if (QUOTE_ID.test(String(intent ?? ''))) await db.prepare(`${take}id = ?`).bind(ref, userId, productId, intent).run();
  else await db.prepare(`${take}id = (SELECT id FROM chest_quotes WHERE user_id = ? AND product_id = ? AND state = 'confermato' AND confirmed_at > ? ORDER BY confirmed_at DESC LIMIT 1)`).bind(ref, userId, productId, userId, productId, new Date(now - INTENT_DAYS * 86_400_000).toISOString()).run();
  return taken();
}
// The chests of a verified purchase (`ids`), already written in the deposit: drawn now, on the last confirmed quote of that product. Asked again it changes nothing. `ref`: what the purchase is called here (its hash), so that a quote serves one purchase only.
export async function drawPurchased(db, userId, productId, ids, ref, { random, at, intent = null }) {
  const rows = (await closedOf(db, userId)).filter(row => ids.includes(row.id) && !row.drawn); if (!rows.length) return;
  await drawWaiting(db, userId, rows.map(row => row.kind), { random, at, but: ids });
  const quote = await claimIntent(db, userId, productId, ref, intent, Date.parse(at));
  const aligned = quote ? Number(quote.fingerprint === (await standing(db, userId, chestsOfProduct(productId), ids)).fingerprint) : null;
  for (const row of rows) await draw(db, userId, row, { random, at, quote: quote?.id ?? null, aligned });
}
