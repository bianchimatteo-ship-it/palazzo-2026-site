// iOS: the billing service on StoreKit 2 (a scripted StoreKit plugin with the same contract as plugins/politicando-billing/ios, a scripted Worker API, the real store) and the sources of the Swift plugin.
// Checked: the four Apple Ad-Free products become the four plans of the one logical product with the prices StoreKit returned; the purchase carries the appAccountToken; PENDING / unverified / cancelled grant nothing;
// the transaction is finished only after the server recorded it (funds: after delivery); restore (AppStore.sync) and recovery of funds from the ledger after a reinstall; ledger ids per store; the Swift source rules.
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { readFile } from 'node:fs/promises';
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k), clear: () => mem.clear(), key: i => [...mem.keys()][i] ?? null, get length() { return mem.size; } };
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const build = (await read('index.html')).match(/main\.js\?v=([^"']+)/)?.[1];
const mod = path => import(new URL(`../${path}?v=${build}`, import.meta.url).href);
const { startCareer } = await import('./lib/long-run.mjs');
const { createBillingService, ledgerIdOfPurchase, ledgerIdOf } = await mod('src/data/repositories/billing-service.js');
const { entitlements } = await mod('src/core/entitlements.js');
const { renderShop } = await mod('src/ui/shop-view.js');
const { APPLE_ADFREE, PRODUCTS, KIND } = await mod('src/data/billing-catalog.js');
const { appleHash } = await import('../worker-billing-apple.js');
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };

const run = await startCareer({ seed: 'storekit', level: 'comunale' }); const store = run.store;
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
const account = { username: 'prova.ios', token: 'x' };
const TOKEN = '8f14e45f-ceea-467f-a0e6-1a2b3c4d5e6f';
const server = { enabled: true, entitlements: {}, credits: [], deliveries: [], verified: [], acks: [] };
const api = {
  async billingOverview() { return { ok: true, purchasesEnabled: server.enabled, accountRef: 'g', appleAccountToken: TOKEN, entitlements: server.entitlements, credits: server.credits.filter(c => c.state === 'pending'), deliveries: server.deliveries, purchases: [] }; },
  async billingVerify(productId, token, storeName) {
    server.verified.push([productId, token, storeName]);
    const hit = (await import('../src/data/billing-catalog.js')).resolveStoreProduct('apple', productId); const product = hit.product;
    if (product.kind === KIND.CONSUMABLE) { const ledgerId = await ledgerIdOfPurchase({ transactionId: token.split(':')[1] }, 'apple'); if (!server.credits.some(c => c.ledgerId === ledgerId)) server.credits.push({ ledgerId, productId, amount: product.effect.amount, state: 'pending' }); return { ok: true, granted: true, credit: { ledgerId, state: 'pending' }, acknowledged: true }; }
    server.entitlements[product.entitlement] = { active: true, expiresAt: product.kind === KIND.SUBSCRIPTION ? Date.now() + 86400000 : null, state: 'PURCHASED' };
    return { ok: true, granted: true, acknowledged: true };
  },
  async billingRestore(list) { server.restored = list; return { ok: true, results: list.map(item => ({ productId: item.productId, status: 'granted', credit: server.credits.find(c => c.productId === item.productId && c.state === 'delivered') ? { state: 'delivered' } : null })) }; },
  async billingAck(ledgerId, careerId) { const c = server.credits.find(x => x.ledgerId === ledgerId); if (c.state === 'pending') { c.state = 'delivered'; server.deliveries.push({ ledgerId, amount: c.amount, careerId }); } return { ok: true, delivered: true }; }
};
const plugin = {
  calls: [], tx: 100, listed: [], next: 'PURCHASED', missing: [],
  async connect() { return { ok: true }; },
  async queryProducts({ products }) { plugin.queried = products; return { products: products.filter(p => !plugin.missing.includes(p.id)).map(p => ({ id: p.id, type: p.type, title: 't', description: 'd', formattedPrice: `SK-${p.id}`, priceMicros: 1, currency: 'EUR', ...(p.type === 'subs' ? { billingPeriod: 'P1M', autoRenewing: true } : {}) })), unavailable: [] }; },
  async purchase(o) {
    plugin.calls.push(['purchase', o.productId, o.accountRef, o.offerToken ?? null]);
    if (plugin.next !== 'PURCHASED') return { state: plugin.next, purchases: [], code: plugin.next.toLowerCase() };
    const id = String(++plugin.tx); const p = { productId: o.productId, purchaseToken: `jws:${id}`, transactionId: id, originalTransactionId: id, state: 'PURCHASED', acknowledged: true, store: 'apple' };
    plugin.listed.push(p); return { state: 'PURCHASED', purchases: [p] };
  },
  async queryPurchases() { return { purchases: plugin.listed.map(p => ({ ...p })) }; },
  async acknowledge() { plugin.calls.push(['ack']); return { ok: true }; },
  async consume(o) { plugin.calls.push(['finish', o.transactionId ?? null, o.purchaseToken ?? null]); plugin.listed = plugin.listed.filter(p => p.transactionId !== o.transactionId); return { ok: true }; },
  async sync() { plugin.calls.push(['sync']); return { ok: true }; },
  async openSubscriptions() { plugin.calls.push(['manage']); return { ok: true }; }
};
let signedIn = account;
const service = createBillingService({ plugin, api, entitlements, store, account: () => signedIn, native: true, storeName: 'apple', device: () => 'iphone' });
await service.start();
const money = () => store.getState().game.resources.funds;
const finishes = () => plugin.calls.filter(c => c[0] === 'finish');

// products and prices
let snap = service.snapshot();
assert.equal(snap.store, 'apple'); assert.equal(plugin.queried.length, 19); assert.deepEqual(plugin.queried.map(p => p.id).filter(id => /chest|complete/.test(id)).sort(), ['politicando_chest_argento', 'politicando_chest_presidenziale', 'politicando_chest_tricolore', 'politicando_complete_bundle']); assert.ok(plugin.queried.filter(p => p.type === 'subs').length === 4 && plugin.queried.every(p => p.id !== 'politicando_adfree')); ok('the service asks StoreKit for its products (the shared ids, the three chests and «Compra tutto» whose price must come from the store too, the four Ad-Free subscriptions)');
const offers = snap.products.politicando_adfree.offers; assert.deepEqual(offers.map(o => o.basePlanId), ['weekly', 'monthly', 'six-months', 'yearly']); assert.deepEqual(offers.map(o => o.offerToken), Object.values(APPLE_ADFREE)); assert.equal(offers[2].formattedPrice, 'SK-politicando_adfree_six_months'); ok('the four Ad-Free products become the four plans of ONE logical product, with the StoreKit displayPrice');
assert.equal(snap.products.politicando_funds_6000.formattedPrice, 'SK-politicando_funds_6000'); assert.equal(service.availability('politicando_adfree'), 'available'); assert.equal(service.reason('politicando_funds_6000'), 'available'); ok('prices of the seven shared products come from StoreKit; iOS is not the web preview');
plugin.missing = Object.values(APPLE_ADFREE).slice(0, 2); await service.refresh(); assert.deepEqual(service.snapshot().products.politicando_adfree.offers.length, 2); plugin.missing = []; await service.refresh(); ok('a plan StoreKit does not return is simply not offered');
const html = renderShop(service.snapshot(), service, { tab: 'adfree' }); assert.match(html, /SK-politicando_adfree_six_months/); assert.match(html, /impostazioni dell’App Store/); assert.ok(!/Google Play/.test(html)); ok('the shop shows the App Store prices and wording');

// purchases
plugin.next = 'PENDING'; let r = await service.buy('politicando_funds_6000'); assert.equal(r.pending, true); assert.equal(server.verified.length, 0); plugin.next = 'CANCELED'; r = await service.buy('politicando_funds_6000'); assert.equal(r.canceled, true); plugin.next = 'ERROR'; r = await service.buy('politicando_funds_6000'); assert.equal(r.ok, false); assert.equal(server.verified.length, 0); plugin.next = 'PURCHASED'; ok('PENDING (Ask to Buy), cancelled and unverified/error: nothing is sent to be granted, nothing is granted');
signedIn = null; r = await service.buy('politicando_funds_6000'); assert.equal(r.needLogin, true); signedIn = account; plugin.calls.length = 0;
const before = money();
r = await service.buy('politicando_funds_15000'); assert.equal(r.ok, true);
assert.deepEqual(plugin.calls[0], ['purchase', 'politicando_funds_15000', TOKEN, null]); assert.deepEqual(server.verified[0].slice(2), ['apple']); assert.match(server.verified[0][1], /^jws:/); ok('the purchase carries the appAccountToken of the account; the signed transaction goes to the Worker with store = apple');
assert.equal(finishes().length, 0); assert.equal(money(), before); ok('verified but NOT credited and NOT finished until the player delivers the funds');
const ledger = service.snapshot().credits[0].ledgerId; assert.equal(ledger, `iap-funds-${await appleHash('101')}`); ok('the ledger id of an Apple credit comes from the transaction id (the Worker\'s formula, different from Google\'s)');
assert.notEqual(await ledgerIdOfPurchase({ transactionId: '101', purchaseToken: 'jws:101' }, 'apple'), await ledgerIdOfPurchase({ transactionId: '101', purchaseToken: 'jws:101' }, 'google'));
let d = await service.deliver(ledger); assert.equal(d.ok, true); assert.equal(money(), before + 15000); assert.deepEqual(finishes()[0], ['finish', '101', null]); ok('delivery: +15.000 € on the personal funds, server told, THEN the transaction is finished');
assert.equal((await service.deliver(ledger)).ok, false); assert.equal(money(), before + 15000);
// non-consumable and subscription: finished after the grant
plugin.calls.length = 0;
r = await service.buy('politicando_archive_plus'); assert.equal(r.ok, true); assert.equal(entitlements.slotBonus(), 5); assert.equal(finishes().length, 1); ok('a permanent purchase is granted by the Worker, then finished');
plugin.calls.length = 0; r = await service.buy('politicando_adfree', APPLE_ADFREE.yearly); assert.equal(r.ok, true); assert.equal(plugin.calls[0][1], 'politicando_adfree_yearly'); assert.equal(plugin.calls[0][3], null); assert.equal(entitlements.isAdFree(), true); ok('Ad-Free yearly: the App Store product id is bought, the one entitlement `adfree` is granted');
r = await service.buy('politicando_adfree'); assert.equal(r.soon, true); ok('Ad-Free without a plan is not buyable');
await service.manageSubscription(); assert.ok(plugin.calls.some(c => c[0] === 'manage')); ok('subscription management opens the system page');

// interruption and reinstall
plugin.calls.length = 0; await service.buy('politicando_funds_6000'); const second = service.snapshot().credits[0].ledgerId;
server.credits.find(c => c.ledgerId === second).state = 'delivered'; server.deliveries.push({ ledgerId: second, amount: 6000, careerId: store.getState().career.id });   // delivered, but the app stopped before finishing
await service.restore({ quiet: true }); assert.ok(finishes().some(c => c[1] === String(plugin.tx))); ok('an interrupted delivery: the transaction is finished at the next start, never credited twice');
const lost = `iap-funds-${'c'.repeat(64)}`; server.deliveries.push({ ledgerId: lost, amount: 40000, careerId: store.getState().career.id }); await service.refresh();
const m0 = money(); assert.equal(await service.reconcileCareer(), 2); assert.equal(money(), m0 + 46000);   // (the interrupted 6.000 € credit above and the lost 40.000 € one)
 assert.equal(await service.reconcileCareer(), 0); ok('after a reinstall or on another device the funds come back from the ledger of the account (a finished consumable is not restored by Apple)');
plugin.calls.length = 0; plugin.listed.push({ productId: 'politicando_archive_plus', purchaseToken: 'jws:900', transactionId: '900', originalTransactionId: '900', state: 'PURCHASED', store: 'apple' });
await service.restore(); assert.ok(plugin.calls.some(c => c[0] === 'sync')); assert.deepEqual(Object.keys(server.restored[0]).sort(), ['productId', 'signedTransaction', 'store']); assert.equal(server.restored[0].store, 'apple'); ok('«Ripristina acquisti»: AppStore.sync, then the entitlements are sent to the Worker to be verified');
await service.restore({ quiet: true }); assert.equal(plugin.calls.filter(c => c[0] === 'sync').length, 1); ok('the silent restore at start never asks for the Apple ID (no sync)');

// Ad-Free everywhere
const { createAdsManager } = await mod('src/data/repositories/ads-manager.js');
const a = { ids: { banner: { enabled: true }, interstitial: { enabled: true } }, shown: 0, banners: 0, async showInterstitial() { this.shown++; return true; }, async showBanner() { this.banners++; return true; }, async hideBanner() { return true; }, isBannerShown: () => false };
const manager = createAdsManager({ adapter: a, policy: { everyWeeks: 1, minGapMs: 0, perDay: 9 }, pages: ['panoramica'], storage: null, autoAdsSuppressed: () => entitlements.isAdFree() });
await manager.onWeekClosed({ game: { status: 'active' } }); await manager.syncBanner({ page: 'panoramica' }); assert.equal(a.shown + a.banners, 0); ok('the same entitlement check silences banner and interstitial on iOS (rewarded untouched)');
const app = await read('src/ui/app.js'); assert.match(app, /native: androidApp \|\| nativePlatform === 'ios', storeName: nativePlatform === 'ios' \? 'apple' : 'google'/); ok('the app picks the store from the native platform: iOS is no longer a web preview');

// the Swift plugin and the iOS wiring
const swift = await read('plugins/politicando-billing/ios/Sources/PoliticandoBillingPlugin/PoliticandoBillingPlugin.swift'), pkg = await read('plugins/politicando-billing/Package.swift'), cap = JSON.parse(await read('capacitor.config.json'));
for (const needle of ['import StoreKit', 'Product.products(for:', 'displayPrice', 'product.purchase(options', '.appAccountToken', 'Transaction.updates', 'Transaction.currentEntitlements', 'Transaction.unfinished', 'AppStore.sync()', 'AppStore.showManageSubscriptions', 'jwsRepresentation', 'revocationDate']) assert.ok(swift.includes(needle), needle);
assert.equal((swift.match(/\.finish\(\)/g) ?? []).length, 2, 'finish() only in consume');
assert.ok(/case \.unverified:\s*\n\s*call\.resolve\(\["state": "ERROR"/.test(swift)); assert.ok(!/case \.unverified\(.*\)\s*:\s*\n\s*call\.resolve\(\["state": "PURCHASED"/.test(swift)); assert.ok(/case \.pending:\s*\n\s*call\.resolve\(\["state": "PENDING"/.test(swift)); assert.ok(!/NSLog|print\(/.test(swift)); ok('Swift: verified transactions only, unverified never granted, PENDING reported, finish() only in consume, no logging');
assert.ok(pkg.includes('.iOS(.v15)') && pkg.includes('PoliticandoBillingPlugin') && pkg.includes('capacitor-swift-pm')); assert.ok(cap.ios.includePlugins.includes('politicando-billing') && cap.android.includePlugins.includes('politicando-billing')); ok('Package.swift (iOS 15, Capacitor) and capacitor.config.json include the plugin on iOS');
const spm = await read('ios/App/CapApp-SPM/Package.swift'); assert.ok(spm.includes('PoliticandoBilling')); ok('cap:sync:ios registered the plugin in CapApp-SPM');
console.log(`billing storekit: ${n} checks passed`);
