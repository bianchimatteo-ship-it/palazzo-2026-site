// In-app purchases on the Cloudflare Worker (Google Play Billing). Routes (all under /api/billing):
//   POST /verify            the signed-in account sends a purchase token: the Worker asks Google Play, records it and grants it (never a PENDING one)
//   GET  /entitlements      what the account owns, the funds credits waiting to be delivered and the purchases (for «I miei acquisti»)
//   POST /credits/ack       the game confirms that a funds credit was applied and saved in a career: the credit becomes «delivered» (once)
//   POST /restore           the app sends the purchases Google Play still lists for the account: each one is verified like /verify
//   POST /rtdn              Google Play real-time developer notifications (Pub/Sub push): authenticated here, with the OIDC token of Pub/Sub, not with an account session
//
// Configuration (never in the repository):
//   BILLING_PURCHASES_ENABLED  variable, FAIL CLOSED: purchases are possible only when it is exactly "true". Server side only: the client cannot change it.
//   PLAY_VERIFIER_URL          variable: https address of the Cloud Run verifier (billing-verifier/). PLAY_VERIFIER_SECRET  SECRET: the HMAC secret shared with it (32+ characters). No Google key anywhere.
//   GOOGLE_PLAY_PACKAGE        variable: the package name the RTDN messages must carry (default it.matteobianchi.politicando2026). The verifier has its own PLAY_PACKAGE, never taken from a request.
//   RTDN_AUDIENCE, RTDN_SERVICE_ACCOUNT  variables: audience and e-mail of the Pub/Sub push subscription (its OIDC token is checked against both).
// Tokens: a purchase token is NEVER stored or logged: only its SHA-256 hash is (it identifies the purchase and cannot be used to call Google). A token belongs to ONE account.
// Funds: the credit is written to credit_ledger (one row per purchase, UNIQUE token_hash) as `pending`; the game applies it to a career, saves, and only then confirms (`delivered`). A refund of a
// credit not yet delivered cancels it; a refund of one already delivered subtracts nothing (the funds may have been spent or transferred): it is only flagged (refunded_at).
import { adFreeDays, applyPassPurchase, passTarget, seasonPassOwned, currentSeason } from './worker-pass.js';
import { roadOf } from './src/data/pass-season.js';
import { buyWheelDay, purchasedWheelDay, refundWheelDay } from './worker-wheel.js';
import { deliverMega, megaDelivered, megaSalesOpen, refundMega } from './worker-bundle.js';
import { buyChest, chestCountryClosed, chestSalesOpen, purchasedChest, refundChest } from './worker-chests.js';
import { PRODUCTS, KIND, getProduct, entitlementsOfProduct, fundsLedgerId, APPLE_BUNDLE_ID, STORE_APPLE, resolveStoreProduct, knownStoreProduct, logicalBasePlan, MEGA_PRODUCT } from './src/data/billing-catalog.js';
import { signRequest } from './billing-verifier/signature.js';
import { APPLE_APP_ID, appleAccountToken, appleHash, appleKeyOf, appleConfigured, authoritative, checkTransaction, normalizeApple, verifyAppleJws } from './worker-billing-apple.js';

const STORE = 'google';
const DEFAULT_PACKAGE = 'it.matteobianchi.politicando2026';   // the ANDROID applicationId (android/app/build.gradle); the iOS bundle id is another one
const TOKEN_RE = /^[\w.\-~:=\/+]{20,2048}$/;
const SKU_RE = /^[a-z0-9_]{3,80}$/;
const DAY_MS = 86_400_000;
const encoder = new TextEncoder();

export const BILLING_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS purchases (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, product_id TEXT NOT NULL, kind TEXT NOT NULL, store TEXT NOT NULL DEFAULT \'google\', order_id TEXT, state TEXT NOT NULL, acknowledged INTEGER NOT NULL DEFAULT 0, consumed INTEGER NOT NULL DEFAULT 0, expires_at INTEGER, auto_renewing INTEGER, base_plan TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS purchases_user ON purchases (user_id, product_id)',
  'CREATE TABLE IF NOT EXISTS entitlements (user_id TEXT NOT NULL, entitlement TEXT NOT NULL, active INTEGER NOT NULL, source_token_hash TEXT, expires_at INTEGER, state TEXT, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, entitlement))',
  'CREATE TABLE IF NOT EXISTS credit_ledger (ledger_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, product_id TEXT NOT NULL, amount INTEGER NOT NULL, state TEXT NOT NULL, career_id TEXT, device_id TEXT, created_at TEXT NOT NULL, delivered_at TEXT, refunded_at TEXT)',
  'CREATE INDEX IF NOT EXISTS credit_ledger_user ON credit_ledger (user_id, state)',
  'CREATE TABLE IF NOT EXISTS billing_events (message_id TEXT PRIMARY KEY, received_at TEXT NOT NULL, kind TEXT, token_hash TEXT, result TEXT)',
  // 0012 (migrations/0012_billing_apple.sql, same text): what the Apple side adds to a purchase (its row in `purchases` has store = 'apple'): the transaction ids, the environment and the signing time of the last
  // event applied (so that a notification that arrives late or out of order never overwrites a newer state).
  'CREATE TABLE IF NOT EXISTS purchase_apple (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, original_transaction_id TEXT NOT NULL, transaction_id TEXT NOT NULL, environment TEXT NOT NULL, product_id TEXT NOT NULL, last_signed_at INTEGER, updated_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS purchase_apple_user ON purchase_apple (user_id)'
];

const toHex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
export const sha256Hex = async text => toHex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
export const tokenHash = token => sha256Hex(`play|${token}`);
// The reference the app gives Google Play as obfuscated account id: derived from the account, not reversible, never the account id itself.
export const accountRef = async userId => (await sha256Hex(`billing-account|${userId}`)).slice(0, 32);
export const purchasesEnabled = env => String(env?.BILLING_PURCHASES_ENABLED ?? '') === 'true';
// TESTER PHASE (optional, fail closed): while BILLING_TESTER_ACCOUNTS (comma-separated user names) is not empty, purchases are open ONLY to those accounts and ONLY for Google Play test purchases (license testers):
// every other account sees «Acquisti non ancora attivi» (every app version, old ones included, follows the answer of the server) and a real, paid purchase is refused before anything is granted or acknowledged.
// Empty or unset = open to everybody (the final state).
export const testerAccounts = env => { const list = String(env?.BILLING_TESTER_ACCOUNTS ?? '').split(',').map(item => item.trim().toLowerCase()).filter(Boolean); return list.length ? new Set(list) : null; };
export const purchasesOpenFor = (env, account) => purchasesEnabled(env) && (testerAccounts(env)?.has(String(account?.username ?? '').toLowerCase()) ?? true);
const b64url = input => { const bytes = typeof input === 'string' ? encoder.encode(input) : new Uint8Array(input); let text = ''; for (const byte of bytes) text += String.fromCharCode(byte); return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fromB64url = text => Uint8Array.from(atob(String(text).replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(String(text).length / 4) * 4, '=')), char => char.charCodeAt(0));

// ---------- Google Play Developer API (a hook, env.PLAY_API, replaces it in tests: a string variable can never be a function in production) ----------
// The Worker holds NO Google credential. Every question about a purchase goes to the Cloud Run verifier (billing-verifier/), which reaches Google with its own service account (no key file anywhere).
// Each request is signed (HMAC, timestamp, nonce: billing-verifier/signature.js). The verifier answers what Google says; this Worker decides, credits and records. A timeout or an outage is an error
// ("not verified"): nothing is credited, the purchase stays unacknowledged at Google and the app asks again (restore / verify), so no transaction is lost.
const VERIFIER_RETRIES = 1;
const verifierTimeout = env => Math.min(30_000, Math.max(50, Number(env.PLAY_VERIFIER_TIMEOUT_MS) || 10_000));
const verifierBase = env => { const url = String(env.PLAY_VERIFIER_URL ?? ''); return /^https:\/\/[a-z0-9.-]+$/i.test(url.replace(/\/+$/, '')) && String(env.PLAY_VERIFIER_SECRET ?? '').length >= 32 ? url.replace(/\/+$/, '') : null; };
async function verifierCall(env, path, payload) {
  const base = verifierBase(env);
  if (!base) throw Object.assign(new Error('Verificatore non configurato.'), { code: 'not-configured' });
  const bodyText = JSON.stringify(payload);
  for (let attempt = 0; ; attempt += 1) {
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), verifierTimeout(env));
    try {
      const headers = { 'content-type': 'application/json', ...(await signRequest(env.PLAY_VERIFIER_SECRET, { method: 'POST', path, bodyText })) };   // a fresh nonce on every attempt
      const response = await fetch(`${base}${path}`, { method: 'POST', headers, body: bodyText, signal: controller.signal, redirect: 'manual' });
      if (response.status === 404) throw Object.assign(new Error('Acquisto non trovato.'), { code: 'not-found' });
      if (response.status === 503 && attempt < VERIFIER_RETRIES) continue;
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.ok !== true) throw Object.assign(new Error('Google Play non ha risposto.'), { code: response.status === 401 ? 'verifier-auth' : 'google-error' });
      return data.data ?? {};
    } catch (error) {
      if (error?.code) throw error;
      if (attempt < VERIFIER_RETRIES) continue;
      throw Object.assign(new Error('Verificatore non raggiungibile.'), { code: 'google-error' });
    } finally { clearTimeout(timer); }
  }
}
const realApi = env => ({
  product: (sku, token) => verifierCall(env, '/v1/product', { sku, token }),
  subscription: token => verifierCall(env, '/v1/subscription', { token }),
  acknowledgeProduct: (sku, token) => verifierCall(env, '/v1/ack-product', { sku, token }),
  acknowledgeSubscription: (sku, token) => verifierCall(env, '/v1/ack-subscription', { sku, token })
});
export { realApi as verifierApi };
export const playApi = env => env.PLAY_API ?? realApi(env);

// What Google says about a purchase, reduced to what the Worker decides on. state: PURCHASED | PENDING | CANCELED (voided / refunded) | ACTIVE-like states for subscriptions are mapped to
// PURCHASED (entitled), and EXPIRED | ON_HOLD | PAUSED (not entitled, no refund).
export function readProduct(data) {
  const state = data?.purchaseState === 0 ? 'PURCHASED' : data?.purchaseState === 2 ? 'PENDING' : 'CANCELED';
  return { purchasedAt: Number(data?.purchaseTimeMillis) || null, state, entitled: state === 'PURCHASED', acknowledged: data?.acknowledgementState === 1, consumed: data?.consumptionState === 1, orderId: String(data?.orderId ?? '').slice(0, 64) || null, test: data?.purchaseType === 0, accountRef: data?.obfuscatedExternalAccountId ?? null, expiresAt: null, autoRenewing: null, basePlan: null, sku: null };
}
export function readSubscription(data) {
  const line = data?.lineItems?.[0] ?? {};
  const code = String(data?.subscriptionState ?? '').replace('SUBSCRIPTION_STATE_', '');
  const expiresAt = Date.parse(line.expiryTime ?? '') || null;
  const entitled = ['ACTIVE', 'IN_GRACE_PERIOD'].includes(code) || (code === 'CANCELED' && expiresAt !== null && expiresAt > Date.now());
  const state = code === 'PENDING' ? 'PENDING' : entitled ? 'PURCHASED' : code === 'PENDING_PURCHASE_CANCELED' ? 'CANCELED' : ['ON_HOLD', 'PAUSED'].includes(code) ? code : 'EXPIRED';
  return { state, entitled, grace: code === 'IN_GRACE_PERIOD', acknowledged: data?.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED', consumed: false, orderId: String(data?.latestOrderId ?? '').slice(0, 64) || null, test: data?.testPurchase != null, accountRef: data?.externalAccountIdentifiers?.obfuscatedExternalAccountId ?? null, expiresAt, autoRenewing: line.autoRenewingPlan?.autoRenewEnabled === true, basePlan: logicalBasePlan(line.offerDetails?.basePlanId ?? null), sku: line.productId ?? null };
}
async function readFromGoogle(env, product, token) {
  const api = playApi(env);
  return product.kind === KIND.SUBSCRIPTION ? readSubscription(await api.subscription(token)) : readProduct(await api.product(product.id, token));
}

// ---------- recording and granting (idempotent) ----------
async function setEntitlement(db, userId, key, { active, tokenHashValue, expiresAt, state }, now) {
  await db.prepare('INSERT INTO entitlements (user_id, entitlement, active, source_token_hash, expires_at, state, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, entitlement) DO UPDATE SET active = excluded.active, source_token_hash = excluded.source_token_hash, expires_at = excluded.expires_at, state = excluded.state, updated_at = excluded.updated_at')
    .bind(userId, key, active ? 1 : 0, tokenHashValue, expiresAt ?? null, state, now).run();
}
// The rights of a product (one, or two for the bundle) are applied one by one. A right is ON while ANY valid purchase of the account grants it: when a purchase stops being valid (refund, revoke, expiry) the
// right is switched off only if no OTHER valid purchase still grants it (a bundle and a single pack that overlap never take each other's right away). The same call twice changes nothing.
async function syncEntitlements(db, userId, product, hash, { entitled, grace, expiresAt, state }, at, now) {
  for (const key of entitlementsOfProduct(product)) {
    if (entitled) { await setEntitlement(db, userId, key, { active: true, tokenHashValue: hash, expiresAt, state: grace ? 'IN_GRACE_PERIOD' : state }, at); continue; }
    const others = (await db.prepare('SELECT token_hash AS hash, product_id AS productId, expires_at AS expiresAt FROM purchases WHERE user_id = ? AND token_hash != ? AND state = \'PURCHASED\'').bind(userId, hash).all()).results ?? [];
    const keeper = others.find(row => entitlementsOfProduct(getProduct(row.productId)).includes(key) && (row.expiresAt == null || row.expiresAt > now));
    if (keeper) await setEntitlement(db, userId, key, { active: true, tokenHashValue: keeper.hash, expiresAt: keeper.expiresAt ?? null, state: 'PURCHASED' }, at);
    else await setEntitlement(db, userId, key, { active: false, tokenHashValue: hash, expiresAt, state }, at);
  }
}
// Two purchases that give the same right, verified in the same moment: the row of the single product is written only if no «Compra tutto» of this account already gave ALL of its rights, and «Compra tutto» only if no such row is there
// (eligible, worker-bundle.js). Each is one statement, so one of the two always sees the other. The one that loses is never confirmed to its store.
const OVERLAP = product => { const keys = entitlementsOfProduct(product), mega = entitlementsOfProduct(MEGA_PRODUCT); return product.kind === KIND.PERMANENT && keys.length && keys.every(key => mega.includes(key)) ? "SELECT 1 FROM bundle_deliveries WHERE user_id = ? AND state = 'consegnato'" : null; };
// Is an entitlement still valid? (one that has an expiry and is past it is not, whatever a late notification says)
export const entitlementLive = (row, now = Date.now()) => Boolean(row?.active) && (row.expires_at == null || row.expires_at > now || row.state === 'IN_GRACE_PERIOD');

// The Pass and the two modes have switches of their own, closed unless "1". The Pass is sold only where the Pass itself is on.
export const passSalesOpen = env => env?.PASS_SALES_ENABLED === '1' && env?.PASS_ENABLED === '1';
export const modeSalesOpen = env => env?.MODES_SALES_ENABLED === '1';
// MAY THIS PRODUCT BE GRANTED NOW? Two locks, both needed, the same for the two stores: the list of what can be sold written in the catalogue (resolveStoreProduct knows nothing else) and, for the
// chests and «Compra tutto», the switch of the server. Asked before anything is written, by every road that can grant (verify, restore, notifications). What was ALREADY delivered passes: a closed sale takes nothing back and stops no refund.
export function saleOpen(env, store, product) {
  if (product.id !== PRODUCTS[0].id && !resolveStoreProduct(store, product.id)) return false;
  return product.effect.type === 'chest' ? chestSalesOpen(env) : product.effect.type === 'mega-bundle' ? megaSalesOpen(env) : product.effect.type === 'pass' ? passSalesOpen(env) : product.effect.type === 'game-mode' ? modeSalesOpen(env) : true;
}
const deliveredBefore = async (db, userId, product, hash) => (product.effect.type === 'chest' ? Boolean(await purchasedChest(db, userId, hash)) : product.effect.type === 'mega-bundle' ? megaDelivered(db, userId, hash) : ['pass', 'game-mode'].includes(product.effect.type) ? Boolean(await db.prepare('SELECT 1 AS yes FROM purchases WHERE token_hash = ? AND user_id = ? AND state = \'PURCHASED\'').bind(hash, userId).first()) : false);
const mayGrant = async (env, db, store, userId, product, hash) => saleOpen(env, store, product) || deliveredBefore(db, userId, product, hash);

// Records what Google says and applies it: purchases row, entitlement or funds credit. Called by /verify, /restore and the notifications. Returns { status, ... }.
export async function applyPurchase(env, db, userId, product, token, hash, google, { now = Date.now(), store = STORE, intent = null } = {}) {
  const at = new Date(now).toISOString();
  const existing = await db.prepare('SELECT user_id AS userId, state, acknowledged, consumed FROM purchases WHERE token_hash = ?').bind(hash).first();
  if (existing && existing.userId !== userId) return { status: 'owned-by-other' };
  const ref = store === STORE_APPLE ? await appleAccountToken(userId) : await accountRef(userId);
  if (google.accountRef && google.accountRef !== ref) return { status: 'account-mismatch' };
  const state = google.state;
  const expiresAt = google.expiresAt ?? null;
  if ((google.entitled || state === 'PENDING') && !(await mayGrant(env, db, store, userId, product, hash))) return { status: 'sale-closed', state };
  // a Pass is taken only if there is a season, with its prizes, to give it to: refused, nothing is written and nothing is acknowledged
  if (product.effect.type === 'pass' && google.entitled && !existing && !await passTarget(db, userId, google.purchasedAt ?? now)) return { status: 'pass-closed', state };
  const mega = product.effect.type === 'mega-bundle';
  let bundle = null;
  if (mega && google.entitled) {
    // «Compra tutto»: the purchase, everything it holds and the permanent rights are ONE transaction (worker-bundle.js): there is no moment in which the purchase is written and a part is missing. Refused, nothing is written.
    bundle = await deliverMega(env, db, userId, hash, { source: 'negozio', now, purchase: { store, orderId: google.orderId, acknowledged: Boolean(google.acknowledged || existing?.acknowledged) }, intent });
    if (!bundle.ok) return { status: bundle.code === 'partial' ? 'already-owned' : 'bundle-closed', state, owned: bundle.owned ?? [] };
  } else if (!existing) {
    // INSERT OR IGNORE: two requests with the same token record one row; the account that got there first owns the token. A single product whose rights «Compra tutto» has already given to this account is not written (see OVERLAP).
    const twice = google.entitled ? OVERLAP(product) : null;
    await db.prepare(`INSERT OR IGNORE INTO purchases (token_hash, user_id, product_id, kind, store, order_id, state, acknowledged, consumed, expires_at, auto_renewing, base_plan, created_at, updated_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${twice ? ` WHERE NOT EXISTS (${twice})` : ''}`)
      .bind(hash, userId, product.id, product.kind, store, google.orderId, state, google.acknowledged ? 1 : 0, google.consumed ? 1 : 0, expiresAt, google.autoRenewing == null ? null : google.autoRenewing ? 1 : 0, google.basePlan, at, at, ...(twice ? [userId] : [])).run();
    const owner = await db.prepare('SELECT user_id AS userId FROM purchases WHERE token_hash = ?').bind(hash).first();
    if (!owner && twice) return { status: 'already-owned', state, owned: [...entitlementsOfProduct(product)] };
    if (owner?.userId !== userId) return { status: 'owned-by-other' };
  } else {
    await db.prepare('UPDATE purchases SET state = ?, acknowledged = ?, consumed = ?, expires_at = ?, auto_renewing = ?, base_plan = COALESCE(?, base_plan), order_id = COALESCE(?, order_id), updated_at = ? WHERE token_hash = ? AND user_id = ?')
      .bind(state, google.acknowledged || existing.acknowledged ? 1 : 0, google.consumed || existing.consumed ? 1 : 0, expiresAt, google.autoRenewing == null ? null : google.autoRenewing ? 1 : 0, google.basePlan, google.orderId, at, hash, userId).run();
  }
  if (state === 'PENDING') return { status: 'pending' };
  let credit = null, chest = null, wheel = null, pass = null;
  if (product.kind === KIND.CONSUMABLE) {
    if (product.effect.type === 'pass') {
      // the Pass of one season: the right is written before the app may consume the purchase; a refund closes it, what was claimed stays
      pass = await applyPassPurchase(db, userId, hash, { entitled: google.entitled, canceled: state === 'CANCELED', purchasedAt: google.purchasedAt ?? null }, now);
    } else if (product.effect.type === 'chest') {
      // a chest: one row for this purchase, written before the app may consume it; a refund closes it only if nobody has opened it
      if (google.entitled) chest = await buyChest(db, userId, product, hash, at, { intent });
      else { if (state === 'CANCELED') await refundChest(db, userId, hash, at); chest = await purchasedChest(db, userId, hash); }
    } else if (product.effect.type === 'wheel-day') {
      // the Premium day of the wheel: it starts now if this is the first time the purchase is seen (the player has just bought it), otherwise (a payment confirmed later) it waits as a token; refunded, it is closed
      if (google.entitled) wheel = await buyWheelDay(db, userId, hash, { live: !existing, now });
      else { if (state === 'CANCELED') await refundWheelDay(db, userId, 'negozio', hash, at); wheel = await purchasedWheelDay(db, userId, hash); }
    } else if (google.entitled) {
      const ledgerId = fundsLedgerId(hash);
      await db.prepare('INSERT OR IGNORE INTO credit_ledger (ledger_id, user_id, token_hash, product_id, amount, state, created_at) VALUES (?, ?, ?, ?, ?, \'pending\', ?)').bind(ledgerId, userId, hash, product.id, product.effect.amount, at).run();
    } else if (state === 'CANCELED') {
      // refunded: a credit not yet delivered is cancelled; one already delivered is only flagged (nothing is taken back from funds that may be spent or transferred)
      await db.prepare('UPDATE credit_ledger SET state = CASE WHEN state = \'pending\' THEN \'refunded\' ELSE state END, refunded_at = ? WHERE token_hash = ? AND user_id = ?').bind(at, hash, userId).run();
    }
    const row = await db.prepare('SELECT ledger_id AS ledgerId, amount, state FROM credit_ledger WHERE token_hash = ? AND user_id = ?').bind(hash, userId).first();
    credit = row ?? null;
  } else {
    if (mega && state === 'CANCELED') bundle = await refundMega(db, userId, hash, now);
    if (!(mega && google.entitled)) await syncEntitlements(db, userId, product, hash, { entitled: google.entitled, grace: google.grace, expiresAt, state }, at, now);
  }
  // Acknowledge (within 3 days or Google refunds it): done here, after the grant is recorded. The game consumes a funds purchase only after the credit is delivered.
  let acknowledged = Boolean(google.acknowledged || existing?.acknowledged);
  if (store === STORE && google.entitled && !acknowledged) {   // (Apple: the app finishes the transaction after this answer)
    try {
      const api = playApi(env);
      if (product.kind === KIND.SUBSCRIPTION) await api.acknowledgeSubscription(product.id, token); else await api.acknowledgeProduct(product.id, token);
      acknowledged = true;
      await db.prepare('UPDATE purchases SET acknowledged = 1 WHERE token_hash = ?').bind(hash).run();
    } catch { /* the app can acknowledge it as well; the next verification retries */ }
  }
  return { status: google.entitled ? 'granted' : state.toLowerCase(), state, credit, ...(chest ? { chest } : {}), ...(wheel ? { wheel } : {}), ...(pass ? { pass } : {}), ...(bundle ? { bundle } : {}), acknowledged };
}

export async function entitlementsOf(db, userId, now = Date.now()) {
  const rows = (await db.prepare('SELECT entitlement, active, expires_at, state, source_token_hash FROM entitlements WHERE user_id = ?').bind(userId).all()).results ?? [];
  const out = {};
  for (const row of rows) out[row.entitlement] = { active: entitlementLive(row, now), expiresAt: row.expires_at ?? null, state: row.state ?? null };
  // the days of Ad-Free given by the Pass: they run when no subscription does (worker-pass.js)
  const given = await adFreeDays(db, userId, Boolean(out.adfree?.active), now).catch(() => null);
  if (given?.active && !out.adfree?.active) out.adfree = { active: true, expiresAt: given.expiresAt, state: 'PASS' };
  return out;
}
// The pieces of the wardrobe given one by one (the Pass): permanent, account-wide. Only the ones the editor of the avatar must open.
const grantsOf = async (db, userId) => ((await db.prepare("SELECT item_id AS id FROM cosmetic_grants WHERE user_id = ? AND item_id LIKE 'avatar-%'").bind(userId).all().catch(() => null))?.results ?? []).map(row => row.id);
async function overview(env, db, userId, now = Date.now(), open = purchasesEnabled(env), country = null) {
  const ref = await accountRef(userId);
  const [credits, delivered, purchases] = await Promise.all([
    db.prepare('SELECT ledger_id AS ledgerId, product_id AS productId, amount, created_at AS createdAt FROM credit_ledger WHERE user_id = ? AND state = \'pending\' AND source = \'iap\' ORDER BY created_at').bind(userId).all(),
    db.prepare('SELECT ledger_id AS ledgerId, amount, career_id AS careerId FROM credit_ledger WHERE user_id = ? AND state = \'delivered\' AND source = \'iap\' AND career_id IS NOT NULL ORDER BY delivered_at DESC LIMIT 200').bind(userId).all(),
    db.prepare('SELECT product_id AS productId, kind, state, expires_at AS expiresAt, auto_renewing AS autoRenewing, base_plan AS basePlan, created_at AS at FROM purchases WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').bind(userId).all()
  ]);
  return { ok: true, purchasesEnabled: open, sales: { chests: open && chestSalesOpen(env) && !chestCountryClosed(env, country), mega: open && megaSalesOpen(env) && !chestCountryClosed(env, country), pass: open && passSalesOpen(env) && Boolean(await passTargetOpen(env)) && !chestCountryClosed(env, country), modes: open && modeSalesOpen(env), ...(chestCountryClosed(env, country) ? { country: true } : {}) }, accountRef: ref, appleAccountToken: await appleAccountToken(userId), entitlements: await entitlementsOf(db, userId, now), items: await grantsOf(db, userId), pass: env.PASS_ENABLED === '1', ...(env.PASS_ENABLED === '1' ? { passSeason: await passSeasonOf(env, db, userId, now) } : {}), credits: credits.results ?? [], deliveries: delivered.results ?? [], purchases: (purchases.results ?? []).map(row => ({ ...row, autoRenewing: row.autoRenewing == null ? null : Boolean(row.autoRenewing) })) };
}

// ---------- RTDN: the OIDC token of the Pub/Sub push subscription ----------
let certCache = null;
async function googleCerts() {
  if (certCache && certCache.until > Date.now()) return certCache.keys;
  const response = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!response.ok) throw new Error('certs');
  const keys = (await response.json()).keys ?? [];
  certCache = { keys, until: Date.now() + 3_600_000 };
  return keys;
}
export async function verifyPushToken(request, env, now = Date.now()) {
  if (!env.RTDN_AUDIENCE || !env.RTDN_SERVICE_ACCOUNT) return false;   // not configured: nothing is accepted
  const jwt = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const [h, p, s] = jwt.split('.');
  if (!h || !p || !s) return false;
  try {
    const head = JSON.parse(new TextDecoder().decode(fromB64url(h))), claims = JSON.parse(new TextDecoder().decode(fromB64url(p)));
    if (head.alg !== 'RS256') return false;
    const jwk = (typeof env.RTDN_CERTS === 'string' && env.RTDN_CERTS ? JSON.parse(env.RTDN_CERTS) : await googleCerts()).find(key => key.kid === head.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, fromB64url(s), encoder.encode(`${h}.${p}`)))) return false;
    const sec = Math.floor(now / 1000);
    return (claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com') && claims.aud === env.RTDN_AUDIENCE && claims.email === env.RTDN_SERVICE_ACCOUNT && claims.email_verified === true && Number(claims.exp) > sec && Number(claims.iat ?? 0) <= sec + 300;
  } catch { return false; }
}
// What a notification says, in one shape. `void` = a refund or a revoke of the purchase.
export function readNotification(message) {
  const sub = message?.subscriptionNotification, one = message?.oneTimeProductNotification, voided = message?.voidedPurchaseNotification;
  if (sub?.purchaseToken) return { kind: 'subscription', token: sub.purchaseToken, sku: sub.subscriptionId, type: sub.notificationType, void: false };
  if (one?.purchaseToken) return { kind: 'product', token: one.purchaseToken, sku: one.sku, type: one.notificationType, void: one.notificationType === 2 };
  if (voided?.purchaseToken) return { kind: 'void', token: voided.purchaseToken, sku: null, type: 'voided', void: true };
  return null;
}
// A notification is processed once, but one that FAILED must be processable again when the store retries it: the id is recorded first (so two deliveries at the same time do not both run), a failed one is
// re-claimed atomically (`error:*`, or `received` left behind by a run that never finished for more than two minutes), a finished one stays a duplicate. Returns true when this delivery must be processed.
async function claimEvent(db, messageId, kind, at) {
  const fresh = await db.prepare('INSERT OR IGNORE INTO billing_events (message_id, received_at, kind, token_hash, result) VALUES (?, ?, ?, ?, ?)').bind(messageId, at, kind, null, 'received').run();
  if (fresh?.meta?.changes > 0) return true;
  const stale = new Date(Date.parse(at) - 120_000).toISOString();
  const again = await db.prepare("UPDATE billing_events SET result = 'received', received_at = ? WHERE message_id = ? AND (result LIKE 'error:%' OR (result = 'received' AND received_at < ?))").bind(at, messageId, stale).run();
  return again?.meta?.changes > 0;
}
async function handleRtdn(request, env, db, json) {
  if (!(await verifyPushToken(request, env))) return json(request, { error: 'Non autorizzato.' }, 401);
  let body = null; try { body = await request.json(); } catch { return json(request, { error: 'Richiesta non valida.' }, 400); }
  const messageId = String(body?.message?.messageId ?? '').slice(0, 80);
  if (!messageId) return json(request, { error: 'Messaggio non valido.' }, 400);
  let message = null;
  try { message = JSON.parse(new TextDecoder().decode(fromB64url(body.message.data))); } catch { return json(request, { error: 'Messaggio non valido.' }, 400); }
  if (message?.packageName && message.packageName !== (env.GOOGLE_PLAY_PACKAGE || DEFAULT_PACKAGE)) return json(request, { error: 'Pacchetto non valido.' }, 400);
  const event = readNotification(message);
  const at = new Date().toISOString();
  if (!(await claimEvent(db, messageId, event?.kind ?? 'other', at))) return json(request, { ok: true, duplicate: true });   // Pub/Sub delivers at least once
  if (!event || !TOKEN_RE.test(String(event.token))) { await db.prepare('UPDATE billing_events SET result = ? WHERE message_id = ?').bind('ignored', messageId).run(); return json(request, { ok: true, ignored: true }); }
  const hash = await tokenHash(event.token);
  const row = await db.prepare('SELECT user_id AS userId, product_id AS productId FROM purchases WHERE token_hash = ?').bind(hash).first();
  if (!row) { await db.prepare('UPDATE billing_events SET token_hash = ?, result = ? WHERE message_id = ?').bind(hash, 'unknown-purchase', messageId).run(); return json(request, { ok: true }); }   // not verified by an account yet: the app will send it
  const product = getProduct(row.productId);
  let result = 'ok';
  try {
    const google = event.void ? { ...(product.kind === KIND.SUBSCRIPTION ? readSubscription({}) : readProduct({})), state: 'CANCELED', entitled: false } : await readFromGoogle(env, product, event.token);
    const applied = await applyPurchase(env, db, row.userId, product, event.token, hash, google);
    result = applied.status;
  } catch (error) { result = `error:${error?.code ?? 'unknown'}`; await db.prepare('UPDATE billing_events SET token_hash = ?, result = ? WHERE message_id = ?').bind(hash, result, messageId).run(); return json(request, { error: 'Elaborazione non riuscita.' }, 500); }   // 5xx: Pub/Sub retries
  await db.prepare('UPDATE billing_events SET token_hash = ?, result = ? WHERE message_id = ?').bind(hash, result, messageId).run();
  return json(request, { ok: true });
}

// ---------- App Store Server Notifications V2 ----------
// Authenticated by the signature itself (JWS with Apple's certificate chain), not by an account: a payload that does not verify is refused. Duplicates (same notificationUUID) are processed once; an event older than
// the last applied one for the same purchase is recorded and ignored (out of order). Processing errors answer 5xx so that Apple retries.
async function handleAppleNotification(request, env, db, json) {
  let body = null; try { body = await request.json(); } catch { return json(request, { error: 'Richiesta non valida.' }, 400); }
  let payload;
  try { payload = await verifyAppleJws(body?.signedPayload, env); } catch { return json(request, { error: 'Non autorizzato.' }, 401); }
  const data = payload.data ?? {};
  if (data.bundleId !== (env.APPLE_BUNDLE_ID || APPLE_BUNDLE_ID) || (data.appAppleId && String(data.appAppleId) !== String(env.APPLE_APP_ID || APPLE_APP_ID))) return json(request, { error: 'Applicazione non valida.' }, 400);
  const uuid = String(payload.notificationUUID ?? '').slice(0, 80);
  if (!uuid) return json(request, { error: 'Notifica non valida.' }, 400);
  const at = new Date().toISOString(), id = `apple:${uuid}`;
  if (!(await claimEvent(db, id, 'apple', at))) return json(request, { ok: true, duplicate: true });
  const done = async (result, hash = null) => { await db.prepare('UPDATE billing_events SET token_hash = ?, result = ? WHERE message_id = ?').bind(hash, result, id).run(); return json(request, { ok: true }); };
  if (!data.signedTransactionInfo) return done('ignored');   // TEST and notifications without a transaction
  try {
    let tx;
    try { tx = await checkTransaction(env, data.signedTransactionInfo); } catch { return done('ignored'); }   // not one of our products
    const renewal = data.signedRenewalInfo ? await verifyAppleJws(data.signedRenewalInfo, env) : null;
    const hash = await appleHash(appleKeyOf(tx));
    const row = await db.prepare('SELECT user_id AS userId FROM purchases WHERE token_hash = ? AND store = ?').bind(hash, STORE_APPLE).first();
    if (!row) return done('unknown-purchase', hash);   // not verified by an account yet: the app will send it
    const meta = await db.prepare('SELECT last_signed_at AS last FROM purchase_apple WHERE token_hash = ?').bind(hash).first();
    const signedAt = Number(payload.signedDate) || Date.now();
    if (meta?.last && signedAt < meta.last) return done('stale', hash);
    let google = normalizeApple(tx, { renewal, notificationType: payload.notificationType, subtype: payload.subtype });
    const refund = payload.notificationType === 'REFUND' || payload.notificationType === 'REVOKE';
    if (!refund && appleConfigured(env) && knownStoreProduct(STORE_APPLE, tx.productId).product.kind === KIND.SUBSCRIPTION) {
      try { const auth = await authoritative(env, tx); google = normalizeApple(auth.tx, { renewal: auth.renewal, status: auth.status, notificationType: payload.notificationType, subtype: payload.subtype }); } catch { /* the signed notification is itself authoritative */ }
    }
    const { product } = knownStoreProduct(STORE_APPLE, tx.productId);
    const applied = await applyPurchase(env, db, row.userId, product, null, hash, google, { store: STORE_APPLE });
    await saveAppleMeta(db, row.userId, hash, tx, signedAt);
    return done(applied.status, hash);
  } catch (error) {
    await db.prepare('UPDATE billing_events SET result = ? WHERE message_id = ?').bind(`error:${error?.code ?? 'unknown'}`, id).run();
    return json(request, { error: 'Elaborazione non riuscita.' }, 500);
  }
}

const passTargetOpen = async env => roadOf(currentSeason(env).number);   // the Pass of a season is offered only when its prizes exist
const passSeasonOf = async (env, db, userId, now) => { const { season, owned } = await seasonPassOwned(env, db, userId, now); return { id: season.id, number: season.number, state: season.state, endsAt: season.endsAt, owned }; };
// ---------- routes ----------
// Refused and never confirmed to the store. Google gives back by itself what is not confirmed within three days; Apple does not: there the refund has to be asked.
const FAIL = { 'pass-closed': [409, 'Il Pass di questa stagione non è in vendita. L’acquisto non è stato confermato: Google Play restituisce l’importo entro tre giorni, su App Store va chiesto il rimborso.'], 'bundle-closed': [409, 'Il pacchetto non è disponibile in questo momento. L’acquisto non è stato confermato: Google Play restituisce l’importo entro tre giorni, su App Store va chiesto il rimborso.'], 'already-owned': [409, 'Hai già una parte di ciò che contiene: non è stato consegnato nulla. L’acquisto non è stato confermato: Google Play restituisce l’importo entro tre giorni, su App Store va chiesto il rimborso.'],
  'sale-closed': [503, 'Questo prodotto non è ancora in vendita.'], 'owned-by-other': [409, 'Questo acquisto appartiene a un altro account.'], 'account-mismatch': [409, 'Questo acquisto è stato fatto con un altro account.'] };
// fail closed: a chest bought before the sale is open is never granted and never acknowledged (the store gives the money back)
const CHESTS_CLOSED = Object.freeze({ http: 503, body: Object.freeze({ error: 'Le casse non sono ancora in vendita.', code: 'disabled' }) });
const closedOf = product => (product.effect.type === 'chest' ? CHESTS_CLOSED : product.effect.type === 'mega-bundle' ? MEGA_CLOSED : { http: 503, body: { error: FAIL['sale-closed'][1], code: 'disabled' } });
const MEGA_CLOSED = Object.freeze({ http: 503, body: Object.freeze({ error: 'Il pacchetto non è ancora in vendita.', code: 'disabled' }) });
async function verifyApple(env, db, account, item) {
  const productId = String(item?.productId ?? '');
  if (!appleConfigured(env)) return { http: 502, body: { error: 'Verifica dell’acquisto non disponibile: riprova più tardi.', code: 'not-configured' } };   // fail closed: no authoritative answer, no grant
  let tx, fresh;
  try { tx = await checkTransaction(env, item?.signedTransaction, { productId }); } catch { return { http: 400, body: { error: 'Acquisto non valido.', code: 'invalid' } }; }
  try { fresh = await authoritative(env, tx); }
  catch (error) { return error?.code === 'not-found' ? { http: 404, body: { error: 'Acquisto non trovato su App Store.', code: 'not-found' } } : { http: 502, body: { error: 'Verifica dell’acquisto non disponibile: riprova più tardi.', code: 'unavailable' } }; }
  if (fresh.tx.productId !== tx.productId || fresh.tx.originalTransactionId !== tx.originalTransactionId) return { http: 400, body: { error: 'Acquisto non valido.', code: 'invalid' } };
  const { product } = knownStoreProduct(STORE_APPLE, tx.productId), hash = await appleHash(appleKeyOf(fresh.tx));
  if (!(await mayGrant(env, db, STORE_APPLE, account.id, product, hash))) return closedOf(product);
  const applied = await applyPurchase(env, db, account.id, product, null, hash, normalizeApple(fresh.tx, { renewal: fresh.renewal, status: fresh.status }), { store: STORE_APPLE, intent: item?.intent });
  if (FAIL[applied.status]) return { http: FAIL[applied.status][0], body: { error: FAIL[applied.status][1], code: applied.status, ...(applied.owned?.length ? { owned: applied.owned } : {}) } };
  await saveAppleMeta(db, account.id, hash, fresh.tx, Number(fresh.tx.signedDate) || Date.now());
  return { http: 200, body: { ok: true, productId, status: applied.status, state: applied.state, granted: applied.status === 'granted', pending: false, credit: applied.credit, ...(applied.chest ? { chest: applied.chest } : {}), ...(applied.wheel ? { wheel: applied.wheel } : {}), ...(applied.pass ? { pass: applied.pass } : {}), ...(applied.bundle ? { bundle: applied.bundle } : {}), acknowledged: true } };
}
async function saveAppleMeta(db, userId, hash, tx, signedAt) {
  await db.prepare('INSERT INTO purchase_apple (token_hash, user_id, original_transaction_id, transaction_id, environment, product_id, last_signed_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(token_hash) DO UPDATE SET transaction_id = excluded.transaction_id, last_signed_at = MAX(COALESCE(purchase_apple.last_signed_at, 0), COALESCE(excluded.last_signed_at, 0)), updated_at = excluded.updated_at WHERE purchase_apple.user_id = excluded.user_id')
    .bind(hash, userId, String(tx.originalTransactionId), String(tx.transactionId), tx.environment, tx.productId, signedAt, new Date().toISOString()).run();
}
async function verifyOne(request, env, db, account, json, item) {
  if (item?.store === STORE_APPLE) return verifyApple(env, db, account, item);
  const productId = String(item?.productId ?? ''), token = String(item?.purchaseToken ?? '');
  const product = SKU_RE.test(productId) ? getProduct(productId) : null;
  if (!product || !TOKEN_RE.test(token)) return { http: 400, body: { error: 'Acquisto non valido.', code: 'invalid' } };
  const hash = await tokenHash(token);
  if (!(await mayGrant(env, db, STORE, account.id, product, hash))) return closedOf(product);
  let google;
  try { google = await readFromGoogle(env, product, token); }
  catch (error) { return error?.code === 'not-found' ? { http: 404, body: { error: 'Acquisto non trovato su Google Play.', code: 'not-found' } } : { http: 502, body: { error: 'Verifica dell’acquisto non disponibile: riprova più tardi.', code: error?.code === 'not-configured' ? 'not-configured' : 'unavailable' } }; }
  if (google.sku && google.sku !== product.id) return { http: 400, body: { error: 'Acquisto non valido.', code: 'invalid' } };
  if (testerAccounts(env) && !google.test) return { http: 403, body: { error: 'Acquisti reali non ancora attivi: in questa fase si accettano solo acquisti di prova.', code: 'test-only' } };   // tester phase: a paid purchase is never granted nor acknowledged (Google refunds an unacknowledged one)
  const applied = await applyPurchase(env, db, account.id, product, token, hash, google, { intent: item?.intent });
  if (FAIL[applied.status]) return { http: FAIL[applied.status][0], body: { error: FAIL[applied.status][1], code: applied.status, ...(applied.owned?.length ? { owned: applied.owned } : {}) } };
  return { http: 200, body: { ok: true, productId, status: applied.status, state: applied.state, granted: applied.status === 'granted', pending: applied.status === 'pending', credit: applied.credit, ...(applied.chest ? { chest: applied.chest } : {}), ...(applied.wheel ? { wheel: applied.wheel } : {}), ...(applied.pass ? { pass: applied.pass } : {}), ...(applied.bundle ? { bundle: applied.bundle } : {}), acknowledged: applied.acknowledged, test: google.test === true } };
}

export async function handleBilling(request, env, url, { json, accountOf, ensureSchema }) {
  const db = env.ACCOUNTS;
  if (!db) return json(request, { error: 'Il servizio acquisti non è configurato.' }, 503);
  await ensureSchema(db);
  const path = url.pathname.replace(/\/+$/, '');
  if (path === '/api/billing/rtdn' && request.method === 'POST') return handleRtdn(request, env, db, json);
  if (path === '/api/billing/apple/notifications' && request.method === 'POST') return handleAppleNotification(request, env, db, json);
  const account = await accountOf(db, request);
  if (!account) return json(request, { error: 'Accedi al tuo account per gli acquisti.', code: 'login' }, 401);
  if (path === '/api/billing/entitlements' && request.method === 'GET') return json(request, await overview(env, db, account.id, Date.now(), purchasesOpenFor(env, account), request.cf?.country));
  let body = null;
  if (request.method === 'POST') { try { body = await request.json(); } catch { return json(request, { error: 'Richiesta non valida.' }, 400); } }
  // One career, decided before the game touches its accounts: two devices that credit the same purchase at the same moment ask here first, and only one is told yes.
  if (path === '/api/billing/credits/reserve' && request.method === 'POST') {
    const ledgerId = String(body?.ledgerId ?? ''), careerId = String(body?.careerId ?? '');
    if (!/^iap-funds-[0-9a-f]{16,128}$/.test(ledgerId) || !/^[\w-]{1,80}$/.test(careerId)) return json(request, { error: 'Accredito non valido.' }, 400);
    await db.prepare('UPDATE credit_ledger SET state = \'assigned\', career_id = ? WHERE ledger_id = ? AND user_id = ? AND state = \'pending\'').bind(careerId, ledgerId, account.id).run();
    const row = await db.prepare('SELECT state, career_id AS careerId FROM credit_ledger WHERE ledger_id = ? AND user_id = ?').bind(ledgerId, account.id).first();
    if (!row) return json(request, { error: 'Accredito non trovato.', code: 'not-found' }, 404);
    if (row.state === 'refunded') return json(request, { error: 'Questo acquisto è stato rimborsato: i fondi non sono più accreditabili.', code: 'refunded' }, 409);
    if (row.state !== 'assigned' || row.careerId !== careerId) return json(request, { error: 'Questi fondi sono già stati assegnati a un’altra carriera.', code: 'claimed' }, 409);
    return json(request, { ok: true, careerId });
  }
  if (path === '/api/billing/credits/ack' && request.method === 'POST') {
    const ledgerId = String(body?.ledgerId ?? '');
    if (!/^iap-funds-[0-9a-f]{16,128}$/.test(ledgerId)) return json(request, { error: 'Accredito non valido.' }, 400);
    const careerId = typeof body?.careerId === 'string' && /^[\w-]{1,80}$/.test(body.careerId) ? body.careerId : null;
    const device = typeof body?.device === 'string' && /^[\w-]{1,80}$/.test(body.device) ? body.device : null;
    const done = await db.prepare('UPDATE credit_ledger SET state = \'delivered\', career_id = ?, device_id = ?, delivered_at = ? WHERE ledger_id = ? AND user_id = ? AND (state = \'pending\' OR (state = \'assigned\' AND career_id = ?))').bind(careerId, device, new Date().toISOString(), ledgerId, account.id, careerId).run();
    const row = await db.prepare('SELECT state, career_id AS careerId FROM credit_ledger WHERE ledger_id = ? AND user_id = ?').bind(ledgerId, account.id).first();
    if (!row) return json(request, { error: 'Accredito non trovato.', code: 'not-found' }, 404);
    if (row.state === 'refunded') return json(request, { error: 'Questo acquisto è stato rimborsato: i fondi non sono più accreditabili.', code: 'refunded' }, 409);
    return json(request, { ok: true, delivered: true, firstTime: done?.meta?.changes > 0, careerId: row.careerId });
  }
  // everything below grants something: closed unless the owner has switched purchases on, on the server
  if (!purchasesOpenFor(env, account)) return json(request, { error: 'Gli acquisti non sono ancora disponibili.', code: 'disabled' }, 503);
  if (path === '/api/billing/verify' && request.method === 'POST') {
    const out = await verifyOne(request, env, db, account, json, body);
    return json(request, out.body, out.http);
  }
  if (path === '/api/billing/restore' && request.method === 'POST') {
    const list = Array.isArray(body?.purchases) ? body.purchases.slice(0, 30) : [];
    const results = [];
    for (const item of list) { const out = await verifyOne(request, env, db, account, json, item); results.push({ productId: String(item?.productId ?? ''), http: out.http, status: out.body.status ?? out.body.code ?? 'error', credit: out.body.credit ? { ledgerId: out.body.credit.ledgerId, state: out.body.credit.state } : null, ...(out.body.chest ? { chest: out.body.chest } : {}), ...(out.body.wheel ? { wheel: out.body.wheel } : {}), ...(out.body.pass ? { pass: out.body.pass } : {}), ...(out.body.bundle ? { bundle: out.body.bundle } : {}), acknowledged: out.body.acknowledged ?? null }); }
    return json(request, { ok: true, results, ...(await overview(env, db, account.id, Date.now(), purchasesOpenFor(env, account), request.cf?.country)) });
  }
  return json(request, { error: 'Non trovato.' }, 404);
}
export { PRODUCTS };
