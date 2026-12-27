// THE SWITCHES OF A SALE, on the real Worker code and the real catalogue: a chest or «Compra tutto» is granted only with ITS switch of the server at "1" (CHEST_SALES_ENABLED, MEGA_SALES_ENABLED). Without it no road grants anything: verify, restore,
// a purchase left waiting, a notification of the store. Each switch opens only its own. What was already delivered is still found again and still refunded. Scripted Google Play: no network, no payment. (The same for Apple: check-billing-apple.mjs.)
import './lib/strict-sqlite.mjs';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
const { startLocalWorker } = await import('./lib/local-worker.mjs'), B = await import('../src/data/billing-catalog.js'), { accountRef, tokenHash, applyPurchase, saleOpen } = await import('../worker-billing.js'), M = await import('../src/data/mode-access.js'), C = await import('../worker-chests.js');
let checks = 0; const eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; }, ok = (v, label) => { assert.ok(v, label); checks++; };
const DAY = 86_400_000, local = await startLocalWorker({ port: 8893 }), env = local.env, db = env.ACCOUNTS, google = {}, acks = [];
Object.assign(env, { WHEEL_ENABLED: '1', PASS_ENABLED: '1', PASS_TEST_PURCHASES: '1', PASS_STARTS_AT: new Date(Date.now() - 5 * DAY).toISOString(), BILLING_PURCHASES_ENABLED: 'true', 
  PLAY_API: { async product(sku, token) { return google[token]; }, async subscription() { throw new Error('x'); }, async acknowledgeProduct(sku) { acks.push(sku); }, async acknowledgeSubscription() {} } });
const call = async (token, path, body) => { const r = await local.worker.fetch(new Request(`${local.origin}${path}`, { method: body ? 'POST' : 'GET', headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.8' }, ...(body ? { body: JSON.stringify(body) } : {}) }), env, {}); return { ...(await r.json().catch(() => ({}))), status: r.status }; };
const { token } = await call(null, '/api/account/register', { username: 'chiuso.prova', proof: 'c'.repeat(64) }), id = local.sqlite.prepare('SELECT id FROM users').get().id, ref = await accountRef(id), sold = (state = 0) => ({ purchaseState: state, orderId: 'GPA.7', acknowledgementState: 0, consumptionState: 0, obfuscatedExternalAccountId: ref });
const TABLES = ['purchases', 'pass_rights', 'wheel_days', 'credit_ledger', 'adfree_grants', 'reward_chests', 'entitlements', 'bundle_deliveries'], all = () => TABLES.map(t => local.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n), NOTHING = TABLES.map(() => 0);
try {
  eq(M.MODES_SALE_AUTHORIZED, false, 'Le due modalità alternative non sono in vendita da sole.'); { const product = B.chestProduct('politicando_chest_argento'), open = (extra, item) => saleOpen({ ...env, ...extra }, 'google', item); eq([open({}, product), open({ CHEST_SALES_ENABLED: 'true' }, product), open({ MEGA_SALES_ENABLED: '1' }, product), open({ CHEST_SALES_ENABLED: '1' }, product), open({ CHEST_SALES_ENABLED: '1' }, B.MEGA_PRODUCT), open({ MEGA_SALES_ENABLED: '1' }, B.MEGA_PRODUCT)], [false, false, false, true, false, true], 'Ogni interruttore apre soltanto la sua vendita.'); const told = await call(token, '/api/billing/entitlements'); eq(told.sales, { chests: false, mega: false }, 'E l’app lo sa prima di mostrare il pulsante.'); }
  const LOCKED = [...B.CHEST_PRODUCTS, B.MEGA_PRODUCT];
  for (const product of LOCKED) {
    ok(B.STORE_PRODUCT_IDS.google.includes(product.id) && B.STORE_PRODUCT_IDS.apple.includes(product.id) && !B.PRODUCT_IDS.includes(product.id), `${product.id}: gli store lo conoscono con il suo ID, a parte dagli altri prodotti.`);
    eq(['google', 'apple'].map(store => saleOpen(env, store, product)), [false, false], `${product.id}: senza il suo interruttore resta chiuso.`);
    const t = `token-${product.id}-AAAAAAAAAA`; google[t] = sold(); const out = await call(token, '/api/billing/verify', { productId: product.id, purchaseToken: t });
    eq([out.status, out.code, acks.length, all()], [503, 'disabled', 0, NOTHING], `${product.id}: ricevuta valida, nessuna consegna e nessuna conferma.`);
    eq([(await call(token, '/api/billing/restore', { purchases: [{ productId: product.id, purchaseToken: t }] })).results[0].status, all()], ['disabled', NOTHING], `${product.id}: nemmeno dal ripristino.`);
    google[t] = sold(2); await call(token, '/api/billing/verify', { productId: product.id, purchaseToken: t }); eq(all(), NOTHING, `${product.id}: un pagamento in attesa non lascia un appiglio.`);
    // the road of the notifications: straight into the function that records and grants
    eq([(await applyPurchase(env, db, id, product, t, await tokenHash(t), { state: 'PURCHASED', entitled: true, acknowledged: false, consumed: false, orderId: null, basePlan: null, autoRenewing: null, expiresAt: null })).status, acks.length, all()], ['sale-closed', 0, NOTHING], `${product.id}: nemmeno da una notifica dello store.`);
  }
  eq(['google', 'apple'].map(store => B.PRODUCTS.filter(p => !saleOpen(env, store, p)).map(p => p.id)), [[], []], 'Gli altri prodotti non cambiano.');
  // delivered while the sale was open, then closed: found again, and refunded
  { const product = B.chestProduct('politicando_chest_argento'), t = 'token-di-prima-AAAAAAAAAAAA', hash = await tokenHash(t), at = new Date().toISOString();
    local.sqlite.prepare("INSERT INTO purchases (token_hash, user_id, product_id, kind, store, state, acknowledged, created_at, updated_at) VALUES (?, ?, ?, 'consumable', 'google', 'PURCHASED', 1, ?, ?)").run(hash, id, product.id, at, at); await C.buyChest(db, id, product, hash, at); google[t] = sold();
    const again = await call(token, '/api/billing/restore', { purchases: [{ productId: product.id, purchaseToken: t }] }); eq([again.results[0].chest?.state, all()[5]], ['disponibile', 1], 'A vendita chiusa chi aveva comprato ritrova la sua cassa, una sola.');
    google[t] = sold(1); await applyPurchase(env, db, id, product, t, hash, { state: 'CANCELED', entitled: false, acknowledged: true, consumed: false, orderId: null, basePlan: null, autoRenewing: null, expiresAt: null }); eq((await C.purchasedChest(db, id, hash)).state, 'rimborsata', 'E un rimborso si applica anche a vendita chiusa.'); }
  console.log(`check-sale-locks: ${checks} controlli superati.`);
} finally { await local.close?.(); }
