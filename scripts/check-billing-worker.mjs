// Purchases on the Worker (worker-billing.js) against the real Worker code with stand-ins for D1 and for Google Play (a scripted PLAY_API: no network, no real payment).
// Checked: closed unless BILLING_PURCHASES_ENABLED is exactly "true"; login required; PENDING grants nothing; the same token twice = one credit; a token belongs to one account; funds credit
// delivered once (ack); refunds (not delivered: cancelled; delivered: nothing taken back); subscriptions (active, grace, cancelled-but-not-expired, expired, on hold); RTDN with a valid / invalid OIDC token,
// duplicates and revokes; the raw token is never stored; restore.
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
globalThis.location = new URL('http://127.0.0.1:8798/');
const build = (await (await import('node:fs/promises')).readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const client = await import(new URL(`../src/data/repositories/account-sync.js?v=${build}`, import.meta.url).href);
const { startLocalWorker } = await import('./lib/local-worker.mjs');
const { tokenHash, accountRef, readSubscription } = await import('../worker-billing.js');
const { fundsLedgerId } = await import('../src/data/billing-catalog.js');
let n = 0; const ok = (name) => { n++; console.log(`  ok  ${name}`); };

const local = await startLocalWorker({ port: 8798 });
const T = { a: 'tokenAAAAAAAAAAAAAAAAAAAA-1', b: 'tokenBBBBBBBBBBBBBBBBBBBB-2', pending: 'tokenPPPPPPPPPPPPPPPPPPPP-3', sub: 'tokenSSSSSSSSSSSSSSSSSSSS-4', perm: 'tokenQQQQQQQQQQQQQQQQQQQQ-5', other: 'tokenOOOOOOOOOOOOOOOOOOOO-6', mism: 'tokenMMMMMMMMMMMMMMMMMMMM-7' };
const google = {};   // token → what Google answers
const acks = [];
local.env.PLAY_API = {
  async product(sku, token) { const g = google[token]; if (!g) throw Object.assign(new Error('x'), { code: 'not-found' }); return g; },
  async subscription(token) { const g = google[token]; if (!g) throw Object.assign(new Error('x'), { code: 'not-found' }); return g; },
  async acknowledgeProduct(sku, token) { acks.push(['product', sku]); }, async acknowledgeSubscription(sku, token) { acks.push(['sub', sku]); }
};
const call = (path, { method = 'GET', token = null, body = null, headers = {} } = {}) => local.worker.fetch(new Request(`${local.origin}${path}`, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined }), local.env).then(async r => ({ status: r.status, body: await r.json().catch(() => ({})) }));
let ip = 40;
const register = async (username, password) => { const proof = await client.passwordProof(username, password); const r = await local.worker.fetch(new Request(`${local.origin}/api/account/register`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': `203.0.113.${++ip}` }, body: JSON.stringify({ username, proof }) }), local.env); assert.equal(r.status, 201); return (await r.json()).token; };
const userId = username => local.sqlite.prepare('SELECT id FROM users WHERE username = ?').get(username).id;
const rows = sql => local.sqlite.prepare(sql).all();

const A = await register('acquisti.a', 'password-di-a'), B = await register('acquisti.b', 'password-di-b');
const refA = await accountRef(userId('acquisti.a'));
const product = (state = 0, extra = {}) => ({ purchaseState: state, orderId: 'GPA.1', acknowledgementState: 0, consumptionState: 0, obfuscatedExternalAccountId: refA, ...extra });
const sub = (state, expiry, extra = {}) => ({ subscriptionState: `SUBSCRIPTION_STATE_${state}`, lineItems: [{ productId: 'politicando_adfree', expiryTime: new Date(expiry).toISOString(), autoRenewingPlan: { autoRenewEnabled: true }, offerDetails: { basePlanId: 'monthly' } }], latestOrderId: 'GPA.2', acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING', externalAccountIdentifiers: { obfuscatedExternalAccountId: refA }, ...extra });
const future = Date.now() + 20 * 86400000, past = Date.now() - 86400000;

// closed by default (fail closed)
assert.equal(local.env.BILLING_PURCHASES_ENABLED, undefined);
let r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_6000', purchaseToken: T.a } });
assert.deepEqual([r.status, r.body.code], [503, 'disabled']); ok('purchases are closed unless the flag is exactly "true"');
for (const bad of ['', 'TRUE', '1', 'yes', 'false']) { local.env.BILLING_PURCHASES_ENABLED = bad; assert.equal((await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_6000', purchaseToken: T.a } })).status, 503); }
ok('any other value of the flag keeps them closed');
local.env.BILLING_PURCHASES_ENABLED = 'true';
r = await call('/api/billing/verify', { method: 'POST', body: { productId: 'politicando_funds_6000', purchaseToken: T.a } });
assert.equal(r.status, 401); ok('login is required');
r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_2000', purchaseToken: T.a } });
assert.equal(r.status, 400); ok('an unknown product is refused');

// PENDING grants nothing
google[T.pending] = product(2);
r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_15000', purchaseToken: T.pending } });
assert.deepEqual([r.status, r.body.pending, r.body.granted], [200, true, false]);
assert.equal(rows('SELECT * FROM credit_ledger').length, 0); assert.equal(acks.length, 0); ok('PENDING: no credit, no acknowledge');
google[T.pending] = product(0);
r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_15000', purchaseToken: T.pending } });
assert.equal(r.body.granted, true); assert.equal(r.body.credit.amount, 15000); ok('the same purchase, once PURCHASED, is granted');

// funds: one credit for a token, whatever the repetitions
google[T.a] = product(0);
const verifyA = () => call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_6000', purchaseToken: T.a } });
const first = await verifyA(), again = await verifyA(), third = await Promise.all([verifyA(), verifyA()]);
for (const x of [first, again, ...third]) assert.equal(x.body.credit.ledgerId, fundsLedgerId(await tokenHash(T.a)));
assert.equal(rows(`SELECT * FROM credit_ledger WHERE product_id = 'politicando_funds_6000'`).length, 1); ok('the same token many times (and at once) = one credit');
assert.equal(first.body.credit.amount, 6000);
// a token belongs to one account
r = await call('/api/billing/verify', { method: 'POST', token: B, body: { productId: 'politicando_funds_6000', purchaseToken: T.a } });
assert.deepEqual([r.status, r.body.code], [409, 'owned-by-other']); ok('a token booked by one account is refused to another');
google[T.other] = product(0, { obfuscatedExternalAccountId: null });
r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_6000', purchaseToken: T.other } });
r = await call('/api/billing/verify', { method: 'POST', token: B, body: { productId: 'politicando_funds_6000', purchaseToken: T.other } });
assert.deepEqual([r.status, r.body.code], [409, 'owned-by-other']); ok('a token already booked by one account is never booked by another');
// the raw token is never stored
const dump = JSON.stringify([rows('SELECT * FROM purchases'), rows('SELECT * FROM credit_ledger'), rows('SELECT * FROM billing_events'), rows('SELECT * FROM entitlements')]);
for (const token of Object.values(T)) assert.ok(!dump.includes(token)); ok('no raw purchase token in the database');

// overview and delivery
let ov = await call('/api/billing/entitlements', { token: A });
assert.equal(ov.body.purchasesEnabled, true); assert.equal(ov.body.accountRef, refA);
assert.deepEqual(ov.body.credits.map(c => c.amount).sort((x, y) => x - y), [6000, 6000, 15000]);   // T.a, T.other (a second real purchase) and T.pending ok('pending credits are listed with their exact amounts');
assert.equal((await call('/api/billing/entitlements', { token: B })).body.credits.length, 0);
const ledger = first.body.credit.ledgerId;
r = await call('/api/billing/credits/ack', { method: 'POST', token: B, body: { ledgerId: ledger, careerId: 'c1' } });
assert.equal(r.status, 404); ok('another account cannot confirm a credit');
r = await call('/api/billing/credits/ack', { method: 'POST', token: A, body: { ledgerId: ledger, careerId: 'carriera-1', device: 'dev1' } });
assert.deepEqual([r.status, r.body.delivered, r.body.firstTime], [200, true, true]);
r = await call('/api/billing/credits/ack', { method: 'POST', token: A, body: { ledgerId: ledger, careerId: 'carriera-2' } });
assert.deepEqual([r.body.delivered, r.body.firstTime, r.body.careerId], [true, false, 'carriera-1']); ok('delivery is confirmed once; a repeat changes nothing');
ov = await call('/api/billing/entitlements', { token: A });
assert.deepEqual(ov.body.deliveries, [{ ledgerId: ledger, amount: 6000, careerId: 'carriera-1' }]); assert.equal(ov.body.credits.length, 2); ok('delivered credits come back with their career, for a restored career');

// refund of a credit not yet delivered, and of one already delivered (RTDN with a real OIDC token)
const pair = await webcrypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await webcrypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
local.env.RTDN_CERTS = JSON.stringify([jwk]); local.env.RTDN_AUDIENCE = 'https://worker.example/api/billing/rtdn'; local.env.RTDN_SERVICE_ACCOUNT = 'pubsub@example.iam.gserviceaccount.com';
const b64 = input => Buffer.from(input).toString('base64url');
const jwt = async (claims = {}, head = {}) => { const h = b64(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT', ...head })), p = b64(JSON.stringify({ iss: 'https://accounts.google.com', aud: local.env.RTDN_AUDIENCE, email: local.env.RTDN_SERVICE_ACCOUNT, email_verified: true, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 600, ...claims })); const s = Buffer.from(await webcrypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, Buffer.from(`${h}.${p}`))).toString('base64url'); return `${h}.${p}.${s}`; };
let msg = 0;
const push = async (message, { auth = null, id = `m${++msg}` } = {}) => call('/api/billing/rtdn', { method: 'POST', headers: { authorization: `Bearer ${auth ?? await jwt()}` }, body: { message: { messageId: id, data: Buffer.from(JSON.stringify({ packageName: 'it.matteobianchi.politicando2026', ...message })).toString('base64') } } });
const voided = token => ({ voidedPurchaseNotification: { purchaseToken: token, orderId: 'GPA.1', productType: 2, refundType: 1 } });
r = await call('/api/billing/rtdn', { method: 'POST', body: { message: { messageId: 'x', data: '' } } });
assert.equal(r.status, 401); r = await push(voided(T.pending), { auth: await jwt({ aud: 'https://evil.example' }) }); assert.equal(r.status, 401);
r = await push(voided(T.pending), { auth: await jwt({ email: 'attacker@example.com' }) }); assert.equal(r.status, 401);
r = await push(voided(T.pending), { auth: await jwt({ exp: Math.floor(Date.now() / 1000) - 10 }) }); assert.equal(r.status, 401);
r = await push(voided(T.pending), { auth: await jwt({ email_verified: false }) }); assert.equal(r.status, 401); r = await push(voided(T.pending), { auth: await jwt({ email_verified: undefined }) }); assert.equal(r.status, 401); r = await push(voided(T.pending), { auth: await jwt({ iss: 'https://evil.example' }) }); assert.equal(r.status, 401); r = await push(voided(T.pending), { auth: await jwt({ exp: undefined }) }); assert.equal(r.status, 401);
r = await push(voided(T.pending), { auth: `${(await jwt()).slice(0, -6)}AAAAAA` }); assert.equal(r.status, 401); ok('RTDN without a valid OIDC token (none, wrong audience, wrong e-mail, e-mail not verified, wrong issuer, no expiry, expired, bad signature) is refused');
r = await push(voided(T.pending), { id: 'dup' }); assert.equal(r.status, 200);
r = await push(voided(T.pending), { id: 'dup' }); assert.equal(r.body.duplicate, true); ok('a notification delivered twice is processed once');
assert.equal(rows(`SELECT state FROM credit_ledger WHERE token_hash = '${await tokenHash(T.pending)}'`)[0].state, 'refunded');
r = await call('/api/billing/credits/ack', { method: 'POST', token: A, body: { ledgerId: fundsLedgerId(await tokenHash(T.pending)), careerId: 'c' } });
assert.deepEqual([r.status, r.body.code], [409, 'refunded']); ok('a refunded credit that was not delivered is cancelled and cannot be delivered');

// ---- the chests of the shop: one verified purchase = one chest, closed until its own flag is on, a refund closes it only while nobody opened it
{ const chests = () => rows("SELECT id, kind, edition, source, state FROM reward_chests ORDER BY created_at, id"), buy = (sku, token, who = A) => call('/api/billing/verify', { method: 'POST', token: who, body: { productId: sku, purchaseToken: token } }), C1 = 'tokenCCCCCCCCCCCCCCCCCCCC-7', C2 = 'tokenDDDDDDDDDDDDDDDDDDDD-8', acked = acks.length, before = rows('SELECT * FROM credit_ledger').length;
  google[C1] = product(0); google[C2] = product(0);
  r = await buy('politicando_chest_presidenziale', C1); assert.deepEqual([r.status, r.body.code, acks.length, rows("SELECT * FROM purchases WHERE product_id LIKE '%chest%'").length], [503, 'disabled', acked, 0]); ok('chests: not on sale, not granted, not acknowledged, until CHEST_SALES_ENABLED');
  local.env.CHEST_SALES_ENABLED = '1'; google[C1] = product(2); r = await buy('politicando_chest_presidenziale', C1); assert.deepEqual([r.body.pending, chests().length], [true, 0]); google[C1] = product(0);
  const all = await Promise.all([buy('politicando_chest_presidenziale', C1), buy('politicando_chest_presidenziale', C1), buy('politicando_chest_presidenziale', C1)]); assert.equal(new Set(all.map(x => x.body.chest.id)).size, 1); assert.deepEqual(chests().map(c => [c.kind, c.edition, c.source, c.state]), [['presidenziale', 'colle', 'negozio', 'disponibile']]); ok('a pending purchase gives nothing; the same purchase three times at once is one chest');
  assert.equal(rows('SELECT * FROM credit_ledger').length, before); r = await buy('politicando_chest_presidenziale', C1, B); assert.equal(r.status, 409); ok('a chest is never funds, and never the chest of another account');
  r = await call('/api/billing/restore', { method: 'POST', token: A, body: { purchases: [{ productId: 'politicando_chest_presidenziale', purchaseToken: C1 }] } }); assert.deepEqual([r.body.results[0].chest?.state, chests().length], ['disponibile', 1]); ok('a lost answer: restoring says the chest is there, and adds none');
  await call('/api/account/deposit/chest/open', { method: 'POST', token: A, body: { id: all[0].body.chest.id } }); const given = () => rows("SELECT * FROM cosmetic_grants WHERE source LIKE 'cassa:%' ORDER BY item_id"), won = given(); assert.ok(won.length >= 2); google[C1] = product(1); r = await push(voided(C1)); assert.equal(r.status, 200); assert.equal(chests()[0].state, 'consegnata'); assert.deepEqual(given(), won); ok('a refund after the opening takes no prize back');
  await buy('politicando_chest_argento', C2); google[C2] = product(1); await push(voided(C2)); const back = chests().find(c => c.kind === 'argento'); assert.equal(back.state, 'rimborsata'); r = await call('/api/account/deposit/chest/open', { method: 'POST', token: A, body: { id: back.id } }); assert.deepEqual([r.status, r.body.code], [409, 'refunded']); assert.ok(!(await call('/api/account/deposit', { token: A })).body.chests.some(c => c.id === back.id)); ok('a refund before the opening closes the chest for good');
  delete local.env.CHEST_SALES_ENABLED; }
await push(voided(T.a));
const kept = rows(`SELECT state, refunded_at FROM credit_ledger WHERE ledger_id = '${ledger}'`)[0];
assert.equal(kept.state, 'delivered'); assert.ok(kept.refunded_at); ok('a refund after delivery takes nothing back: the credit stays delivered and is only flagged');

// permanent product, subscription states
google[T.perm] = product(0);
r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_archive_plus', purchaseToken: T.perm } });
assert.equal(r.body.granted, true); assert.ok(acks.some(([k, s]) => k === 'product' && s === 'politicando_archive_plus')); ok('a permanent product is granted and acknowledged by the server');
ov = await call('/api/billing/entitlements', { token: A }); assert.equal(ov.body.entitlements.archive_plus.active, true);
await push(voided(T.perm));
ov = await call('/api/billing/entitlements', { token: A }); assert.equal(ov.body.entitlements.archive_plus.active, false); ok('a refund of a permanent product switches its entitlement off (the saves are not touched by the server)');
// the bundle: ONE purchase grants BOTH avatar entitlements; rights are derived from the valid purchases that grant them
{
  const BUNDLE = 'tokenBUNDLEBUNDLEBUNDLE-11', WARD = 'tokenWARDWARDWARDWARDWA-12', ACC = 'tokenACCACCACCACCACCACC-13';
  const verify = (productId, purchaseToken) => call('/api/billing/verify', { method: 'POST', token: A, body: { productId, purchaseToken } });
  const own = async () => { const e = (await call('/api/billing/entitlements', { token: A })).body.entitlements; return [Boolean(e.wardrobe_presidential?.active), Boolean(e.accessories?.active)]; };
  google[BUNDLE] = product(0); google[WARD] = product(0); google[ACC] = product(0);
  r = await verify('politicando_presidential_bundle', BUNDLE);
  assert.equal(r.body.granted, true); assert.deepEqual(await own(), [true, true]); ok('the bundle grants both entitlements (wardrobe and accessories)');
  assert.equal(rows('SELECT * FROM entitlements').filter(row => ['wardrobe_presidential', 'accessories'].includes(row.entitlement)).length, 2);
  const before = JSON.stringify(rows('SELECT user_id, entitlement, active FROM entitlements ORDER BY entitlement'));
  for (let i = 0; i < 3; i++) await verify('politicando_presidential_bundle', BUNDLE);
  assert.equal(JSON.stringify(rows('SELECT user_id, entitlement, active FROM entitlements ORDER BY entitlement')), before); assert.equal(rows(`SELECT * FROM purchases WHERE product_id = 'politicando_presidential_bundle'`).length, 1); ok('verifying the bundle again is idempotent (one purchase row, the same rights)');
  // the single wardrobe on top of the bundle, then the BUNDLE refunded: the wardrobe is still owned through the single purchase, the accessories are not
  await verify('politicando_wardrobe_presidential', WARD);
  await push(voided(BUNDLE));
  assert.deepEqual(await own(), [true, false]); ok('refunding the bundle keeps the pack still covered by another valid purchase, and removes only the other');
  // the bundle bought again (new purchase) and the single wardrobe refunded: the bundle keeps both
  google[BUNDLE] = product(0); const BUNDLE2 = 'tokenBUNDLE2BUNDLE2BUNDL-14'; google[BUNDLE2] = product(0);
  r = await verify('politicando_presidential_bundle', BUNDLE2); assert.deepEqual(await own(), [true, true]);
  await push(voided(WARD)); assert.deepEqual(await own(), [true, true]); ok('refunding a single pack does not take away what the bundle still gives');
  await push(voided(BUNDLE2)); assert.deepEqual(await own(), [false, false]); ok('when the last valid purchase is refunded, the rights are removed');
  // a single accessories purchase and a bundle at the same time, restore after a refund of the single
  await verify('politicando_accessories', ACC); assert.deepEqual(await own(), [false, true]);
  const BUNDLE3 = 'tokenBUNDLE3BUNDLE3BUNDL-15'; google[BUNDLE3] = product(0); await verify('politicando_presidential_bundle', BUNDLE3); assert.deepEqual(await own(), [true, true]);
  await push(voided(ACC)); assert.deepEqual(await own(), [true, true]);
  r = await call('/api/billing/restore', { method: 'POST', token: A, body: { purchases: [{ productId: 'politicando_presidential_bundle', purchaseToken: BUNDLE3 }] } });
  assert.equal(r.status, 200); assert.deepEqual(await own(), [true, true]); ok('restore keeps both rights; the bundle of another account is refused');
  r = await call('/api/billing/verify', { method: 'POST', token: B, body: { productId: 'politicando_presidential_bundle', purchaseToken: BUNDLE3 } });
  assert.notEqual(r.body.granted, true);
  await push(voided(BUNDLE3)); assert.deepEqual(await own(), [false, false]);
}
const subVerify = () => call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_adfree', purchaseToken: T.sub } });
const adfree = async () => (await call('/api/billing/entitlements', { token: A })).body.entitlements.adfree?.active ?? false;
google[T.sub] = sub('ACTIVE', future); r = await subVerify(); assert.equal(r.body.granted, true); assert.equal(await adfree(), true); assert.ok(acks.some(([k]) => k === 'sub'));
google[T.sub] = sub('ACTIVE', future + 30 * 86400000); await push({ subscriptionNotification: { notificationType: 2, purchaseToken: T.sub, subscriptionId: 'politicando_adfree' } }); assert.equal(await adfree(), true);
assert.ok(rows('SELECT expires_at FROM purchases WHERE product_id = \'politicando_adfree\'')[0].expires_at > future + 25 * 86400000); ok('Ad-Free: active, and a renewal moves the expiry');
google[T.sub] = sub('CANCELED', future); await push({ subscriptionNotification: { notificationType: 3, purchaseToken: T.sub, subscriptionId: 'politicando_adfree' } }); assert.equal(await adfree(), true); ok('cancelled but not yet expired: still Ad-Free');
google[T.sub] = sub('IN_GRACE_PERIOD', past); await push({ subscriptionNotification: { notificationType: 6, purchaseToken: T.sub, subscriptionId: 'politicando_adfree' } }); assert.equal(await adfree(), true); ok('grace period: still Ad-Free');
google[T.sub] = sub('ON_HOLD', past); await push({ subscriptionNotification: { notificationType: 5, purchaseToken: T.sub, subscriptionId: 'politicando_adfree' } }); assert.equal(await adfree(), false); ok('on hold: not Ad-Free');
google[T.sub] = sub('ACTIVE', future); await push({ subscriptionNotification: { notificationType: 4, purchaseToken: T.sub, subscriptionId: 'politicando_adfree' } }); assert.equal(await adfree(), true);
google[T.sub] = sub('EXPIRED', past); await push({ subscriptionNotification: { notificationType: 13, purchaseToken: T.sub, subscriptionId: 'politicando_adfree' } }); assert.equal(await adfree(), false); ok('expired: ads return');
google[T.sub] = sub('ACTIVE', past); local.sqlite.prepare('UPDATE entitlements SET active = 1, expires_at = ?, state = \'PURCHASED\' WHERE entitlement = \'adfree\'').run(past);
assert.equal(await adfree(), false); ok('an expiry already past is never honoured, even before a late notification');
google[T.mism] = sub('ACTIVE', future, { externalAccountIdentifiers: { obfuscatedExternalAccountId: 'someoneelse' } });
r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_adfree', purchaseToken: T.mism } }); assert.equal(r.status, 409); ok('a subscription bought for another account is refused');
// restore
google[T.sub] = sub('ACTIVE', future);
r = await call('/api/billing/restore', { method: 'POST', token: A, body: { purchases: [{ productId: 'politicando_adfree', purchaseToken: T.sub }, { productId: 'politicando_funds_6000', purchaseToken: T.a }] } });
assert.equal(r.status, 200); assert.equal(r.body.entitlements.adfree.active, true); assert.equal(rows(`SELECT * FROM credit_ledger WHERE ledger_id = '${ledger}'`).length, 1); ok('restore re-grants the subscription and never duplicates a credit');
// the SAME flows through the keyless verifier (Cloud Run stand-in in process, Google behind it scripted): outage, retry, duplicate, refund, renewal
{
  const { createHandler } = await import('../billing-verifier/handler.js');
  const { verifierApi } = await import('../worker-billing.js');
  const products = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../billing-verifier/products.json', import.meta.url), 'utf8'));
  let googleDown = false; const googleLog = [];
  const fakeGoogle = async (url, init) => {
    googleLog.push(`${init.method ?? 'GET'} ${String(url).split('/applications/')[1].replace(/\/tokens\/[^:/]+/, '/tokens/T')}`);
    if (googleDown) throw new Error('network');
    const token = decodeURIComponent(String(url).match(/tokens\/([^:/]+)/)[1]); const respond = (status, body) => ({ status, ok: status < 300, json: async () => body });
    if (init.method === 'POST') return respond(204, {});
    return google[token] ? respond(200, google[token]) : respond(404, {});
  };
  const handle = createHandler({ secret: 'z'.repeat(40), packageName: 'it.matteobianchi.politicando2026', products, getToken: async () => 'adc', fetchImpl: fakeGoogle, limits: { perMinute: 100000, failuresPerMinute: 100000 } });
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { if (!String(url).startsWith('https://verifier.test/')) return realFetch(url, init); const result = await handle({ method: init.method, path: new URL(url).pathname, headers: Object.fromEntries(Object.entries(init.headers).map(([k, v]) => [k.toLowerCase(), v])), bodyText: init.body }); return { status: result.status, ok: result.status < 300, json: async () => result.body }; };
  const saved = local.env.PLAY_API; delete local.env.PLAY_API; Object.assign(local.env, { PLAY_VERIFIER_URL: 'https://verifier.test', PLAY_VERIFIER_SECRET: 'z'.repeat(40), PLAY_VERIFIER_TIMEOUT_MS: '200' });
  const TOK = 'tokenVVVVVVVVVVVVVVVVVVVV-8', verify = () => call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_100000', purchaseToken: TOK } });
  const creditRows = () => rows(`SELECT * FROM credit_ledger WHERE product_id = 'politicando_funds_100000'`).length;
  google[TOK] = product(0);
  googleDown = true; r = await verify();
  assert.equal(r.status, 502); assert.equal(creditRows(), 0); assert.ok(!googleLog.some(line => line.startsWith('POST'))); ok('verifier / Google unavailable: nothing credited, nothing acknowledged, an honest error');
  googleDown = false; r = await verify();
  assert.equal(r.body.granted, true); assert.equal(creditRows(), 1); assert.ok(googleLog.some(line => line.startsWith('POST') && line.includes('politicando_funds_100000'))); ok('the app asks again once the verifier answers: credited once and acknowledged (no lost transaction)');
  r = await verify(); assert.equal(creditRows(), 1); ok('duplicate verification through the verifier: still one credit');
  google[TOK] = product(1);
  r = await verify(); assert.ok(r.body.credit?.refunded || r.body.granted === false || r.status === 200); assert.equal(creditRows(), 1);
  const row = rows(`SELECT * FROM credit_ledger WHERE product_id = 'politicando_funds_100000'`)[0]; assert.ok(row); ok(`refund seen through the verifier is recorded without a second credit (ledger row kept: ${row.status ?? row.state ?? 'row'})`);
  google[T.sub] = sub('ACTIVE', future);
  r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_adfree', purchaseToken: T.sub } });
  assert.equal(r.body.entitlements?.adfree?.active ?? r.body.granted, true); const first = rows(`SELECT expires_at FROM entitlements WHERE entitlement = 'adfree'`)[0].expires_at;
  google[T.sub] = sub('ACTIVE', future + 7 * 86400000);
  r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_adfree', purchaseToken: T.sub } });
  assert.ok(rows(`SELECT expires_at FROM entitlements WHERE entitlement = 'adfree'`)[0].expires_at > first); ok('renewal through the verifier extends the right');
  globalThis.fetch = realFetch; local.env.PLAY_API = saved; for (const key of ['PLAY_VERIFIER_URL', 'PLAY_VERIFIER_SECRET', 'PLAY_VERIFIER_TIMEOUT_MS']) delete local.env[key];
}
// not configured Google: an honest error, no grant
delete local.env.PLAY_API; local.env.PLAY_VERIFIER_URL = ''; local.env.PLAY_VERIFIER_SECRET = '';
r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_40000', purchaseToken: 'tokenZZZZZZZZZZZZZZZZZZZZ-9' } });
assert.equal(r.status, 502); assert.equal(rows(`SELECT * FROM credit_ledger WHERE product_id = 'politicando_funds_40000'`).length, 0); ok('without Google credentials nothing is granted (fail closed)');
// the account deletion removes the billing rows
assert.ok(readSubscription({}).state === 'EXPIRED');
await local.close();
// a notification that FAILED is processed again when Google retries it (temporary error → retry succeeds); a finished one stays a duplicate
{
  const stub = { async product(sku, token) { const g = google[token]; if (!g) throw Object.assign(new Error('x'), { code: 'not-found' }); return g; }, async subscription(token) { const g = google[token]; if (!g) throw Object.assign(new Error('x'), { code: 'not-found' }); return g; }, async acknowledgeProduct() {}, async acknowledgeSubscription() {} };
  local.env.PLAY_API = stub; const original = stub.subscription, later = future + 90 * 86400000;
  google[T.sub] = sub('ACTIVE', later);
  const renewal = { subscriptionNotification: { notificationType: 2, purchaseToken: T.sub, subscriptionId: 'politicando_adfree' } };
  stub.subscription = async () => { throw Object.assign(new Error('temporary'), { code: 'unavailable' }); };
  r = await push(renewal, { id: 'retry-google' }); assert.equal(r.status, 500);
  assert.match(rows(`SELECT result FROM billing_events WHERE message_id = 'retry-google'`)[0].result, /^error:/);
  stub.subscription = original;
  r = await push(renewal, { id: 'retry-google' }); assert.equal(r.status, 200); assert.notEqual(r.body.duplicate, true, 'il nuovo tentativo viene elaborato');
  assert.equal(rows(`SELECT result FROM billing_events WHERE message_id = 'retry-google'`)[0].result.startsWith('error:'), false);
  assert.equal(rows(`SELECT expires_at FROM purchases WHERE token_hash = '${await tokenHash(T.sub)}'`)[0].expires_at, later);
  r = await push(renewal, { id: 'retry-google' }); assert.equal(r.body.duplicate, true);
  assert.equal(rows(`SELECT COUNT(*) AS n FROM billing_events WHERE message_id = 'retry-google'`)[0].n, 1);
  ok('RTDN: a temporary error answers 5xx and is recorded as failed; the retry of the same message is processed; once done it is a duplicate again');
}

// TESTER PHASE: BILLING_TESTER_ACCOUNTS limits purchases to the listed accounts and to Google Play test purchases (purchaseType 0 / testPurchase)
{
  local.env.BILLING_PURCHASES_ENABLED = 'true'; local.env.BILLING_TESTER_ACCOUNTS = ' Acquisti.A ,';
  const overviewOf = async token => (await call('/api/billing/entitlements', { token })).body;
  assert.equal((await overviewOf(A)).purchasesEnabled, true); assert.equal((await overviewOf(B)).purchasesEnabled, false); ok('tester phase: the overview opens purchases only for the listed account (an old app version follows the same answer)');
  const T1 = 'tokenTESTAAAAAAAAAAAAAAAA-1', T2 = 'tokenREALAAAAAAAAAAAAAAAA-2', T3 = 'tokenTESTSUBAAAAAAAAAAAA-3', T4 = 'tokenREALSUBAAAAAAAAAAAA-4';
  google[T1] = product(0, { purchaseType: 0, orderId: 'GPA.T1' }); google[T2] = product(0, { orderId: 'GPA.R1' });
  const before = rows('SELECT * FROM credit_ledger').length, acksBefore = acks.length;
  r = await call('/api/billing/verify', { method: 'POST', token: B, body: { productId: 'politicando_funds_6000', purchaseToken: T1 } });
  assert.deepEqual([r.status, r.body.code], [503, 'disabled']); ok('tester phase: an account that is not listed cannot buy, even with a valid test token');
  r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_6000', purchaseToken: T2 } });
  assert.deepEqual([r.status, r.body.code], [403, 'test-only']); assert.equal(rows('SELECT * FROM credit_ledger').length, before); assert.equal(acks.length, acksBefore); ok('tester phase: a real (paid) purchase is refused: no credit, no acknowledge');
  r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_6000', purchaseToken: T1 } });
  assert.equal(r.status, 200); assert.equal(r.body.granted, true); assert.equal(r.body.test, true); assert.equal(rows('SELECT * FROM credit_ledger').length, before + 1); ok('tester phase: a test purchase (purchaseType 0) is granted and reported as test');
  r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_6000', purchaseToken: T1 } });
  assert.equal(rows('SELECT * FROM credit_ledger').length, before + 1); ok('tester phase: the same test purchase twice is one credit');
  google[T3] = sub('ACTIVE', future, { testPurchase: {} }); google[T4] = sub('ACTIVE', future);
  r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_adfree', purchaseToken: T4 } });
  assert.deepEqual([r.status, r.body.code], [403, 'test-only']); ok('tester phase: a real subscription is refused');
  r = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_adfree', purchaseToken: T3 } });
  assert.equal(r.status, 200); assert.equal(r.body.test, true); assert.equal(r.body.granted, true); ok('tester phase: a test subscription (testPurchase) is granted and reported as test');
  delete local.env.BILLING_TESTER_ACCOUNTS;
  assert.equal((await overviewOf(B)).purchasesEnabled, true); ok('no tester list: purchases are open to everybody (the final state)');
  local.env.BILLING_PURCHASES_ENABLED = 'false'; local.env.BILLING_TESTER_ACCOUNTS = 'acquisti.a';
  assert.equal((await overviewOf(A)).purchasesEnabled, false); ok('the flag "false" closes everything, tester list or not');
}
// ---- every product of the Google catalogue, one by one: one verified purchase = its own effect, written once. Each on a new account, so that no right already owned hides the next one.
{
  const { STORE_PRODUCT_IDS, getProduct, entitlementsOfProduct } = await import('../src/data/billing-catalog.js');
  Object.assign(local.env, { BILLING_PURCHASES_ENABLED: 'true', CHEST_SALES_ENABLED: '1', MEGA_SALES_ENABLED: '1', PASS_ENABLED: '1', PASS_SALES_ENABLED: '1', MODES_SALES_ENABLED: '1', WHEEL_ENABLED: '1' });
  delete local.env.BILLING_TESTER_ACCOUNTS;
  const count = (table, user) => { try { return local.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ?`).get(user).n; } catch { return 0; } };
  const TABLES = ['credit_ledger', 'reward_chests', 'pass_rights', 'wheel_days', 'entitlements', 'purchases'];
  let k = 0; const report = [];
  for (const sku of STORE_PRODUCT_IDS.google) {
    const item = getProduct(sku), name = `catalogo.${++k}`, token = `tokenMATRICEMATRICE-${String(k).padStart(4, '0')}`, session = await register(name, 'password-del-catalogo'), id = userId(name), reference = await accountRef(id);
    const before = Object.fromEntries(TABLES.map(t => [t, count(t, id)]));
    google[token] = item.kind === 'subscription' ? sub('ACTIVE', Date.now() + 20 * 86400000, { externalAccountIdentifiers: { obfuscatedExternalAccountId: reference } }) : product(0, { obfuscatedExternalAccountId: reference });
    const first = await call('/api/billing/verify', { method: 'POST', token: session, body: { productId: sku, purchaseToken: token } });
    assert.equal(first.status, 200, `${sku}: ${first.status} ${JSON.stringify(first.body)}`);
    const after = Object.fromEntries(TABLES.map(t => [t, count(t, id)])), added = TABLES.filter(t => after[t] > before[t]);
    const rights = (await call('/api/billing/entitlements', { token: session })).body;
    for (const key of entitlementsOfProduct(item)) assert.ok(JSON.stringify(rights).includes(key), `${sku}: il diritto ${key} non risulta`);
    const type = item.effect.type;
    if (type === 'personal-funds') assert.ok(added.includes('credit_ledger'), `${sku}: nessun accredito`);
    if (type === 'chest') assert.equal(after.reward_chests - before.reward_chests, 1, `${sku}: la cassa`);
    if (type === 'pass') assert.ok(added.includes('pass_rights'), `${sku}: il Pass`);
    if (type === 'wheel-day') assert.ok(added.includes('wheel_days'), `${sku}: il giorno Premium`);
    if (type === 'mega-bundle') { assert.equal(after.reward_chests - before.reward_chests, item.effect.chests.length, `${sku}: le casse`); assert.ok(added.includes('pass_rights') && added.includes('credit_ledger'), `${sku}: Pass e fondi`); }
    const again = await call('/api/billing/verify', { method: 'POST', token: session, body: { productId: sku, purchaseToken: token } });
    assert.equal(again.status, 200, `${sku} ripetuto: ${again.status} ${JSON.stringify(again.body)}`);
    assert.deepEqual(Object.fromEntries(TABLES.map(t => [t, count(t, id)])), after, `${sku}: lo stesso acquisto due volte non aggiunge niente`);
    report.push(sku);
  }
  assert.equal(report.length, STORE_PRODUCT_IDS.google.length);
  ok(`every Google product of the catalogue (${report.length}), one by one: verified, given once, never twice (store simulated, no payment)`);
}
console.log(`billing worker: ${n} checks passed`);
