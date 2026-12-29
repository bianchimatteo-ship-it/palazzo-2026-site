// The game side of the purchases: the billing service (fake Google Play plugin, fake Worker API, the real store), the delivery of the funds credit (idempotent, interruptible, restored careers),
// Ad-Free (no automatic ads, rewarded kept), Archive Plus (slot limits), the new avatar items and the old avatars, the shop (no price written in the game, «Disponibile prossimamente», recommended badges) and the top bar.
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
const { createBillingService, ledgerIdOf } = await mod('src/data/repositories/billing-service.js');
const { entitlements } = await mod('src/core/entitlements.js');
const { createAdsManager } = await mod('src/data/repositories/ads-manager.js');
const { slotLimit, setSlotBonus, MAX_SLOTS } = await mod('src/core/storage.js');
const avatar = await mod('src/core/avatar.js');
const { avatarSvg } = await mod('src/ui/avatar-svg.js');
const { renderShop, SHOP_TABS } = await mod('src/ui/shop-view.js'), { RECOMMENDED } = await mod('src/ui/shop-kit.js');
const { PRODUCTS, AD_FREE, KIND } = await mod('src/data/billing-catalog.js');
const { tokenHash } = await import('../worker-billing.js');
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };

// ---- fakes ----
const account = { username: 'prova.acquisti', token: 'x' };
const run = await startCareer({ seed: 'acquisti', level: 'comunale' });
const store = run.store;
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });   // (the harness of the long runs replaces it with a seeded stand-in)
const server = { enabled: true, entitlements: {}, credits: [], deliveries: [], purchases: [], verified: [], acks: [], failAck: false, ref: 'ref123' };
const api = {
  async billingOverview() { return { ok: true, purchasesEnabled: server.enabled, accountRef: server.ref, entitlements: server.entitlements, credits: server.credits.filter(c => c.state === 'pending'), deliveries: server.deliveries, purchases: server.purchases }; },
  async billingVerify(productId, token) {
    server.verified.push([productId, token]);
    const product = PRODUCTS.find(p => p.id === productId);
    if (product.kind === KIND.CONSUMABLE) {
      const ledgerId = await ledgerIdOf(token);
      if (!server.credits.some(c => c.ledgerId === ledgerId)) server.credits.push({ ledgerId, productId, amount: product.effect.amount, state: 'pending' });
      return { ok: true, granted: true, credit: { ledgerId, state: 'pending' }, acknowledged: true };
    }
    server.entitlements[product.entitlement] = { active: true, expiresAt: product.kind === KIND.SUBSCRIPTION ? Date.now() + 86400000 : null, state: 'PURCHASED' };
    return { ok: true, granted: true, acknowledged: false };
  },
  async billingRestore(list) { return { ok: true, results: list.map(item => ({ productId: item.productId, http: 200, status: 'granted', credit: server.credits.find(c => c.productId === item.productId && c.state === 'delivered') ? { state: 'delivered' } : null })) }; },
  async billingReserve(ledgerId, careerId) { if (server.claimedBy && server.claimedBy !== careerId) throw Object.assign(new Error('Questi fondi sono già stati assegnati a un’altra carriera.'), { status: 409 }); if (server.offline) throw Object.assign(new Error('offline'), { code: 'offline' }); return { ok: true, careerId }; },
  async billingAck(ledgerId, careerId) {
    if (server.failAck) throw Object.assign(new Error('offline'), { code: 'offline' });
    const credit = server.credits.find(c => c.ledgerId === ledgerId);
    server.acks.push([ledgerId, careerId]);
    if (credit.state === 'pending') { credit.state = 'delivered'; server.deliveries.push({ ledgerId, amount: credit.amount, careerId }); }
    return { ok: true, delivered: true };
  }
};
const plugin = {
  calls: [], tokens: 0, listed: [], next: 'PURCHASED', ids: {},
  async connect() { return { ok: true }; },
  async queryProducts({ products }) {
    const found = products.filter(p => !plugin.missing?.includes(p.id)).map(p => p.type === 'subs'
      ? { id: p.id, type: 'subs', title: 't', description: 'd', offers: AD_FREE.basePlans.map(b => ({ basePlanId: b.id, offerToken: `offer-${b.id}`, formattedPrice: `FP-${b.id}`, billingPeriod: b.period, autoRenewing: true })) }
      : { id: p.id, type: 'inapp', title: 't', description: 'd', formattedPrice: `FP-${p.id}` });
    return { products: found, unavailable: products.filter(p => plugin.missing?.includes(p.id)).map(p => p.id) };
  },
  async purchase(options) {
    plugin.calls.push(['purchase', options.productId, options.accountRef, options.offerToken ?? null]);
    if (plugin.next !== 'PURCHASED') return { state: plugin.next, purchases: plugin.next === 'PENDING' ? [{ productId: options.productId, purchaseToken: `tok-${++plugin.tokens}-aaaaaaaaaaaaaaaaaaaa`, state: 'PENDING' }] : [] };
    const purchase = { productId: options.productId, purchaseToken: `tok-${++plugin.tokens}-bbbbbbbbbbbbbbbbbbbb`, state: 'PURCHASED', acknowledged: false };
    plugin.listed.push(purchase);
    return { state: 'PURCHASED', purchases: [purchase] };
  },
  async queryPurchases() { return { purchases: plugin.listed.map(p => ({ ...p })) }; },
  async acknowledge({ purchaseToken }) { plugin.calls.push(['ack', purchaseToken]); return { ok: true }; },
  async consume({ purchaseToken }) { plugin.calls.push(['consume', purchaseToken]); plugin.listed = plugin.listed.filter(p => p.purchaseToken !== purchaseToken); return { ok: true }; },
  listeners: {}, async addListener(name, fn) { plugin.listeners[name] = fn; return { remove() {} }; },
  async openSubscriptions() { plugin.calls.push(['manage']); return { ok: true }; }
};
let signedIn = account;
const service = createBillingService({ plugin, api, entitlements, store, account: () => signedIn, native: true, device: () => 'dev1' });
await service.start();
const money = () => store.getState().game.resources.funds;
const adsOf = () => plugin.calls.filter(c => c[0] === 'consume').length;

// ---- login, prices, availability ----
let snap = service.snapshot();
assert.equal(snap.purchasesEnabled, true); assert.equal(snap.products.politicando_funds_6000.formattedPrice, 'FP-politicando_funds_6000'); ok('the prices are the ones Google Play returned (formattedPrice)');
assert.equal(service.availability('politicando_funds_6000'), 'available');
signedIn = null; let r = await service.buy('politicando_funds_6000'); assert.deepEqual([r.ok, r.needLogin], [false, true]); assert.equal(plugin.calls.length, 0); signedIn = account; ok('no purchase without a signed-in account');
plugin.missing = ['politicando_funds_15000']; await service.refresh();
assert.equal(service.availability('politicando_funds_15000'), 'soon'); r = await service.buy('politicando_funds_15000'); assert.equal(r.soon, true); assert.equal(plugin.calls.length, 0); plugin.missing = []; await service.refresh(); ok('a product Google Play does not return is «soon» and cannot be bought');
// a product returned WITHOUT a formatted price, or a plan without offer token / price, is never buyable (price must come from the store)
{ const original = plugin.queryProducts; plugin.calls.length = 0;
  plugin.queryProducts = async args => { const out = await original(args); out.products = out.products.map(p => p.id === 'politicando_funds_15000' ? { ...p, formattedPrice: '' } : p.id === 'politicando_adfree' ? { ...p, offers: p.offers.map(o => o.basePlanId === 'weekly' ? { ...o, offerToken: '' } : o.basePlanId === 'monthly' ? { ...o, formattedPrice: undefined } : o) } : p); return out; };
  await service.refresh();
  assert.equal(service.availability('politicando_funds_15000'), 'soon'); r = await service.buy('politicando_funds_15000'); assert.equal(r.soon, true); assert.equal(plugin.calls.length, 0);
  assert.equal(service.availability('politicando_funds_6000'), 'available');
  assert.deepEqual(service.snapshot().products.politicando_adfree.offers.map(o => o.basePlanId), ['six-months', 'yearly']);
  r = await service.buy('politicando_adfree', 'offer-weekly'); assert.equal(r.soon, true); r = await service.buy('politicando_adfree', 'offer-monthly'); assert.equal(r.soon, true); assert.equal(plugin.calls.length, 0);
  plugin.queryProducts = original; await service.refresh(); ok('no store price (or no plan / offer token) = «soon», the buy button stays disabled and nothing is purchased'); }
server.enabled = false; await service.refresh(); assert.equal(service.availability('politicando_funds_6000'), 'soon'); server.enabled = true; await service.refresh(); ok('purchases closed on the server (BILLING_PURCHASES_ENABLED) = «soon»');

// ---- PENDING grants nothing ----
plugin.next = 'PENDING'; r = await service.buy('politicando_funds_6000'); assert.equal(r.pending, true); assert.equal(server.verified.length, 0); assert.equal(server.credits.length, 0); plugin.next = 'PURCHASED'; ok('PENDING: nothing verified, nothing granted');
plugin.next = 'CANCELED'; r = await service.buy('politicando_funds_6000'); assert.equal(r.canceled, true); plugin.next = 'PURCHASED';

// ---- funds: verify, deliver, consume ----
plugin.calls.length = 0;
const before = money();
r = await service.buy('politicando_funds_15000'); assert.equal(r.ok, true);
assert.equal(plugin.calls.find(c => c[0] === 'purchase')[2], 'ref123'); ok('the purchase carries the obfuscated account reference from the Worker');
assert.equal(money(), before); assert.equal(adsOf(), 0); ok('verified but NOT credited and NOT consumed until the player delivers it');
snap = service.snapshot(); assert.equal(snap.credits.length, 1); assert.equal(snap.credits[0].amount, 15000);
const ledger = snap.credits[0].ledgerId;
const treasuryBefore = store.getState().game.party?.org?.treasury?.balance ?? null;
{ const b0 = money(); server.claimedBy = 'altra-carriera'; let no = await service.deliver(ledger); assert.deepEqual([no.ok, no.reason, money()], [false, 'claimed', b0]); server.claimedBy = null; server.offline = true; no = await service.deliver(ledger); assert.deepEqual([no.ok, no.reason, money()], [false, 'offline', b0]); server.offline = false; ok('the Worker says which career first: taken by another device or offline, nothing is credited'); }
let d = await service.deliver(ledger);
assert.equal(d.ok, true); assert.equal(money(), before + 15000); assert.deepEqual(server.acks.at(-1), [ledger, store.getState().career.id]);
assert.equal(adsOf(), 1); ok('delivery: personal funds +15.000 €, server told, THEN consumed');
assert.equal(store.getState().game.party?.org?.treasury?.balance ?? null, treasuryBefore); ok('the credit goes to the personal funds, never to the treasury of the party');
d = await service.deliver(ledger); assert.equal(d.ok, false); assert.equal(money(), before + 15000); ok('delivering again changes nothing');
// the ledger of the entry is in the books
assert.ok(store.getState().game.finance.ledger.some(e => e.label === 'Acquisto: fondi personali' && e.amount === 15000)); ok('the books show «Acquisto: fondi personali»');

// ---- interruption: applied locally, the confirmation to the server fails; next attempt only confirms ----
server.failAck = true; await service.buy('politicando_funds_6000');
const second = service.snapshot().credits[0].ledgerId, m0 = money();
d = await service.deliver(second); assert.equal(d.confirmed, false); assert.equal(money(), m0 + 6000); assert.equal(adsOf(), 1);   // not consumed yet
server.failAck = false;
d = await service.deliver(second); assert.equal(d.ok, true); assert.equal(money(), m0 + 6000); assert.equal(adsOf(), 2); ok('interruption: no duplicate, confirmed and consumed on the next attempt');
// the same ledger id on the other side of a "reinstall": Worker says delivered, the app consumes without crediting
const stale = { productId: 'politicando_funds_40000', purchaseToken: 'tok-zz-cccccccccccccccccccc', state: 'PURCHASED' }; plugin.listed.push(stale);
server.credits.push({ ledgerId: await ledgerIdOf(stale.purchaseToken), productId: 'politicando_funds_40000', amount: 40000, state: 'delivered' });
await service.restore({ quiet: true }); assert.ok(plugin.calls.some(c => c[0] === 'consume' && c[1] === stale.purchaseToken)); ok('restore: a delivered credit that was not consumed yet is consumed, never credited again');

// ---- restored career: the Worker delivered a credit to THIS career that the restored save lacks ----
const careerId = store.getState().career.id;
const lost = `iap-funds-${'a'.repeat(64)}`; server.deliveries.push({ ledgerId: lost, amount: 6000, careerId }); await service.refresh();
const m1 = money(); assert.equal(await service.reconcileCareer(), 1); assert.equal(money(), m1 + 6000); assert.equal(await service.reconcileCareer(), 0); assert.equal(money(), m1 + 6000); ok('a restored career gets back the credit delivered to it, once');
server.deliveries.push({ ledgerId: `iap-funds-${'b'.repeat(64)}`, amount: 6000, careerId: 'another-career' }); await service.refresh(); assert.equal(await service.reconcileCareer(), 0); ok('credits delivered to another career are not applied here');
// a second device (empty journal) opening the same career: the id is in the save
assert.ok(store.getState().game.rewards.purchases.includes(ledger)); ok('the ledger ids are kept in the save of the career');

// ---- subscription and permanent products ----
r = await service.buy('politicando_adfree', 'offer-six-months'); assert.equal(r.ok, true);
assert.deepEqual(plugin.calls.filter(c => c[0] === 'purchase').at(-1).slice(1, 2), ['politicando_adfree']); assert.equal(plugin.calls.filter(c => c[0] === 'purchase').at(-1)[3], 'offer-six-months');
assert.equal(entitlements.isAdFree(), true); assert.ok(plugin.calls.some(c => c[0] === 'ack')); ok('Ad-Free: bought with the chosen base plan, granted by the Worker; the app acknowledges what the server could not');
await service.buy('politicando_archive_plus'); assert.equal(entitlements.slotBonus(), 5); assert.equal(service.availability('politicando_archive_plus'), 'owned'); ok('Archive Plus owned');
await service.manageSubscription(); assert.ok(plugin.calls.some(c => c[0] === 'manage')); ok('subscription management opens Google Play');

// ---- Ad-Free: automatic ads off, rewarded untouched ----
const adapter = { ids: { banner: { enabled: true }, interstitial: { enabled: true }, rewarded: { enabled: true } }, shown: 0, banners: 0, async showInterstitial() { this.shown++; return true; }, async showBanner() { this.banners++; return true; }, async hideBanner() { return true; }, isBannerShown: () => false };
const policy = { everyWeeks: 1, minGapMs: 0, perDay: 99 };
for (const adFree of [false, true]) {
  const a = { ...adapter, shown: 0, banners: 0 };
  const manager = createAdsManager({ adapter: a, policy, pages: ['panoramica'], storage: null, autoAdsSuppressed: () => adFree });
  const interrupted = await manager.onWeekClosed({ game: { status: 'active' } }); await manager.syncBanner({ page: 'panoramica' });
  if (adFree) { assert.equal(a.shown, 0); assert.equal(a.banners, 0); assert.equal(interrupted, false); } else { assert.equal(a.shown, 1); assert.equal(a.banners, 1); }
}
ok('Ad-Free: no automatic interstitial and no banner; without it both appear'); assert.equal(adapter.ids.rewarded.enabled, true);
const adsConfig = await mod('src/data/ads-config.js'); assert.ok(!/native/i.test(Object.keys(adsConfig).join(' '))); assert.ok(!/NativeAd/i.test(await read('src/data/repositories/appodeal-adapter.js') + await read('plugins/appodeal-ads/android/src/main/java/it/matteobianchi/politicando/appodeal/AppodealAdsPlugin.kt'))); ok('no Native ads anywhere (the MREC is a separate, Ad-Free-silenced format)');
assert.ok(/autoAdsSuppressed/.test(await read('src/ui/app.js')) && /entitlements\.isAdFree\(\)/.test(await read('src/ui/app.js'))); ok('the app wires the single entitlement check into the ads manager');

// ---- Archive Plus: slots ----
setSlotBonus(() => entitlements.slotBonus()); assert.equal(slotLimit(), MAX_SLOTS + 5);
entitlements.set(account.username, {}); assert.equal(slotLimit(), MAX_SLOTS); ok('slots: 5 free, 10 with Archive Plus, back to 5 after a refund (existing saves are never removed)');
const stor = await read('src/core/storage.js'); assert.ok(!/deleteSlot\([^)]*slotLimit|removeItem\(SLOT_PREFIX[^)]*slotLimit/.test(stor));
assert.equal((await mod('src/core/storage.js')).MAX_AUTO_SLOTS, 5); ok('the 5 automatic copies are unchanged');
entitlements.set(account.username, server.entitlements);

// ---- avatar: new items, old avatars ----
const old = { face: 'maschile', skin: 'chiara', hair: 'castano', hairstyle: 'corto', beard: 'nessuna', glasses: 'nessuno', jacket: 'blu', eyes: 'marroni', expression: 'serena', moustache: 'nessuno' };
assert.equal(avatar.isValidAvatar(old), true); assert.deepEqual(avatar.normalizeAvatar(old), old);
const plain = avatarSvg(old, { label: '' });
assert.equal(avatarSvg({ ...old, outfit: 'nessuno', accessory: 'nessuno' }, { label: '' }).replace(/ data-avatar="[^"]*"/, ''), plain.replace(/ data-avatar="[^"]*"/, '')); ok('an avatar made before the new items is valid and drawn exactly as before');
assert.ok(avatar.PREMIUM_OPTIONS.outfit.filter(o => o.id !== 'nessuno').length >= 10 && avatar.PREMIUM_OPTIONS.accessory.filter(o => o.id !== 'nessuno').length >= 12); ok('at least 10 outfits and 12 accessories');
avatar.setPremiumGate(key => entitlements.has(key));
const drawn = new Set();
// the items of the Politicando Pass are never opened by a pack of the shop: they need their own grant
await (await mod('src/ui/avatar-svg.js')).loadSeasonArt();   // (their drawings come in a module of their own)
const bare = svg => svg.replace(/ data-avatar="[^"]*"| id="[^"]*"|url\(#[^)]*\)/g, '');
for (const field of ['outfit', 'accessory']) for (const o of avatar.PREMIUM_OPTIONS[field].filter(x => x.pass)) {
  entitlements.set(account.username, { wardrobe_presidential: { active: true }, accessories: { active: true } });
  avatar.setGrantGate(() => false); assert.equal(bare(avatarSvg({ ...old, [field]: o.id }, { label: '' })), bare(plain), `${o.id}: un pacchetto del Negozio non apre un oggetto del Pass`);
  avatar.setGrantGate(() => true); const svg = avatarSvg({ ...old, [field]: o.id }, { label: '' }); assert.notEqual(bare(svg), bare(plain), `${o.id}: con il suo diritto si vede`); drawn.add(svg);
}
avatar.setGrantGate(null); ok('the items of the Pass are closed to the packs of the shop and drawn with their own grant');
// the free items need no right at all
for (const field of ['outfit', 'accessory']) for (const o of avatar.PREMIUM_OPTIONS[field].filter(x => x.id !== 'nessuno' && !x.pass && avatar.isFreeItem(field, x.id))) { entitlements.set(account.username, {}); const svg = avatarSvg({ ...old, [field]: o.id }, { label: '' }); assert.notEqual(bare(svg), bare(plain), `${o.id}: gratuito, si vede senza diritti`); drawn.add(svg); }
for (const o of avatar.paidItems('outfit')) { entitlements.set(account.username, { wardrobe_presidential: { active: true } }); const svg = avatarSvg({ ...old, outfit: o.id }, { label: '' }); assert.notEqual(svg.replace(/ data-avatar="[^"]*"| id="[^"]*"|url\(#[^)]*\)/g, ''), plain.replace(/ data-avatar="[^"]*"| id="[^"]*"|url\(#[^)]*\)/g, '')); drawn.add(svg); }
for (const o of avatar.paidItems('accessory')) { entitlements.set(account.username, { accessories: { active: true } }); const svg = avatarSvg({ ...old, accessory: o.id }, { label: '' }); assert.notEqual(svg.replace(/ data-avatar="[^"]*"| id="[^"]*"|url\(#[^)]*\)/g, ''), plain.replace(/ data-avatar="[^"]*"| id="[^"]*"|url\(#[^)]*\)/g, '')); drawn.add(svg); }
// every item of the catalogue (it grows: the outfits of the ceremonies, December 2026) has a drawing of its own, different from all the others
assert.equal(drawn.size, avatar.PREMIUM_OPTIONS.outfit.filter(x => x.id !== 'nessuno').length + avatar.PREMIUM_OPTIONS.accessory.filter(x => x.id !== 'nessuno').length); ok('every outfit and accessory has its own drawing');
entitlements.set(account.username, {}); const locked = avatarSvg({ ...old, outfit: 'doppiopetto', accessory: 'pochette' }, { label: '' });
assert.equal(locked.replace(/ data-avatar="[^"]*"| id="[^"]*"|url\(#[^)]*\)/g, ''), plain.replace(/ data-avatar="[^"]*"| id="[^"]*"|url\(#[^)]*\)/g, '')); ok('without the entitlement the new items are not drawn (the avatar chosen stays saved)');
assert.ok(avatarSvg({ ...old, outfit: 'doppiopetto' }, { label: '', preview: true }).includes('M49 91L60 119')); ok('the shop previews draw the items for sale');
assert.equal(avatar.normalizeAvatar({ ...old, outfit: 'inesistente', accessory: 'x' }).outfit, undefined); ok('an unknown item is dropped');
for (const field of avatar.AVATAR_FIELDS) assert.ok(avatar.AVATAR_OPTIONS[field].length > 0);
const wiz = await read('src/ui/career-wizard.js'); assert.ok(/premiumAllowed\(field\)/.test(wiz) && /data-shop-open/.test(wiz)); ok('the avatar editor shows the new items, locked with a way to the shop');

// ---- the shop ----
entitlements.set(account.username, {});
const view = tab => renderShop(service.snapshot(), service, { tab, careerLabel: 'Mario Rossi' });
for (const [tab] of SHOP_TABS) assert.ok(view(tab).length > 200);
assert.match(view('adfree'), /Semestrale/); assert.equal((view('adfree').match(/data-shop-plan=/g) ?? []).length, 4); assert.match(view('adfree'), /FP-six-months/); ok('Ad-Free: four plans with the Google Play prices');
const fondi = view('fondi'); for (const a of ['6.000', '15.000', '40.000', '100.000']) { assert.ok(fondi.includes(`<span>Ricevi</span><h3 class="shop-amount">${a}</h3><span>fondi personali</span>`), a); assert.ok(!fondi.includes(`${a} €`), 'the money of the game is never written like a price'); } assert.match(fondi, /<span>Prezzo di acquisto<\/span><p class="shop-price">FP-politicando_funds_40000<\/p>/); ok('Funds: the four packs, what is received apart from the price of the store');
for (const tab of ['adfree', 'fondi']) assert.equal((view(tab).match(/shop-badge/g) ?? []).length, 1, tab);
assert.ok(/is-recommended[^>]*data-shop-plan="six-months"|data-shop-plan="six-months"[^>]*>.*?shop-badge/s.test(view('adfree')) || /shop-plan is-recommended" data-shop-plan="six-months"/.test(view('adfree'))); assert.equal(RECOMMENDED.fondi, 'politicando_funds_40000'); ok('one «CONSIGLIATO» badge for category on the right product');
assert.match(view('archivio'), /Archivio Plus/); assert.match(view('personalizzazione'), /Guardaroba Presidenziale/); assert.match(view('personalizzazione'), /Accessori Politici/); { for (const [id, fields] of Object.entries(avatar.PREMIUM_PACKS)) for (const cat of fields) {   // the fitting room shows one category at a time: every piece of the pack is there, drawn
    const detail = ['wardrobe_presidential', 'accessories'].find(name => id.includes(name) || name.includes(id)), page = renderShop(service.snapshot(), service, { tab: 'personalizzazione', detail, cat }), ids = avatar.PREMIUM_OPTIONS[cat].filter(item => !item.pass && item.id !== 'nessuno').map(item => item.id);
    assert.ok(detail, id); for (const piece of ids) assert.ok(page.includes(`data-shop-look="${cat}:${piece}"`), `${id}: manca ${cat} ${piece}`); assert.ok((page.match(/<svg class="avatar-(?:svg|full)/g) ?? []).length > ids.length, `${id} ${cat}: un disegno per ogni pezzo, più la figura intera`); } } ok('Personalization: real previews of every item');
server.entitlements = {}; plugin.missing = [...PRODUCTS.map(p => p.id)]; await service.refresh();
for (const tab of ['adfree', 'fondi']) { const h = view(tab); assert.ok(/Non disponibile/.test(h), tab); assert.ok(!/data-shop-buy=/.test(h), tab); assert.ok(!/FP-/.test(h), tab); }
// the bundle card (both packs in one purchase): present in Personalizzazione only, no price of its own, and the locked pieces are labelled as part of a pack to buy (never «da sbloccare»)
{ const h = view('personalizzazione') + renderShop(service.snapshot(), service, { tab: 'personalizzazione', detail: 'wardrobe_presidential' }); assert.match(h, /data-shop-bundle/); assert.match(h, /Pacchetto Avatar/); assert.ok(!/Da sbloccare|da sbloccare/.test(h), 'Nessuna etichetta «Da sbloccare»: i pezzi premium sono «Nel pacchetto»'); assert.match(h, /Nel pacchetto/); assert.match(h, /shop-thumb is-pack[^>]*data-shop-look="outfit:(?:(?!<\/button>).)*Nel pacchetto(?:(?!<\/button>).)*<\/button>/s, 'Ogni capo chiuso lo dice nel suo pulsante');
  assert.ok(!/data-shop-bundle/.test(view('fondi')) && !/data-shop-bundle/.test(view('adfree')), 'Il pacchetto compare solo in Personalizzazione'); }
ok('without Play Console products: «Non disponibile», no price, no buy button'); plugin.missing = []; await service.refresh();
signedIn = null; await service.refresh(); assert.match(view('fondi'), /data-shop-login/); signedIn = account; ok('signed out: the shop asks to sign in');
const shopSources = await read('src/ui/shop-view.js') + await read('src/data/repositories/billing-service.js') + await read('src/data/billing-catalog.js');
assert.ok(!/\b\d+[.,]\d{2}\s*€|€\s*\d+[.,]\d{2}|\b0[.,]69\b|\b1[.,]49\b|\b4[.,]99\b|\b8[.,]99\b|\b0[.,]99\b|\b1[.,]99\b|\b3[.,]99\b|\b6[.,]99\b/.test(shopSources)); ok('no price written in the shop sources');
assert.ok(!/sconto|risparmi|offerta lampo|scade tra|solo oggi|(^|\W)prima:/i.test(shopSources)); ok('no invented discount, urgency or timer');

// ---- top bar and menu ----
const app = await read('src/ui/app.js'), menu = await read('src/ui/menu.js'), css = await read('src/shop.css'), idx = await read('index.html');
assert.match(app, /data-action="shop"[^>]*>\$\{icon\('bag'/); assert.ok(!/data-action="adfree"/.test(app) && !/action === 'adfree'/.test(app)); assert.match(app, /action === 'shop'\) shop\.open\('evidenza'\)/); ok('top bar: only «Negozio» (shopping bag, opens the first section); Ad-Free lives in the shop');
assert.ok(!/\['negozio'/.test(menu)); assert.equal((menu.match(/data-menu="negozio"/g) ?? []).length, 1); assert.match(menu, /<strong>Negozio( Politicando)?<\/strong>/); assert.match(app, /data\.menu === 'negozio'/); ok('home: one compact shop card, no duplicate menu entry');
assert.match(css, /\.shop-chip span \{ display: none; \}/); assert.match(css, /--touch-min/); assert.match(idx, /shop\.css/); ok('mobile: compact icon buttons with a touch target; stylesheet linked');
// the formula of the ledger id is the Worker's
assert.equal(await ledgerIdOf('tok-check-0123456789abcdef'), `iap-funds-${await tokenHash('tok-check-0123456789abcdef')}`); ok('client and Worker derive the same ledger id from a token');
// ---- redesign: tokens, fonts, states, home and top bar ----
{
  const shopCss = await read('src/shop.css'), views = await read('src/ui/shop-view.js');
  for (const token of ['--font-ui', '--font-head', '--font-display']) assert.ok(shopCss.includes(`var(${token}`), token);
  assert.ok(!/Playfair/i.test(shopCss + views) && !/@font-face|fonts\.googleapis/.test(shopCss)); ok('the shop uses the three fonts of the game (no Playfair, no new font)');
  for (const v of ['#c4a66a', '#1a1815', '#3f7458']) assert.ok(shopCss.toLowerCase().includes(v), `the shop uses ${v}`);
  assert.ok(!/#f0cf85/i.test(shopCss)); assert.match(shopCss, /\.shop-sheet::before[^}]*#3f7458[^}]*#ece5d5[^}]*#a94a3c/); ok('warm charcoal surfaces, the gold of the game and the tricolour line');
  assert.ok(!/#f8e2a6|#fff2c6|#e0b960|#f6dc9a|#d9b45f|#e3c06a|#ffe|#ff0|#0ff|#00ffff|#39ff|#7fff00|lime|cyan|neon/i.test(shopCss), 'no lemon yellow, neon or cyan'); ok('no lemon yellow, neon or cyan in the shop styles');
  assert.ok(!/(#[0-9a-f]{6})[^;]*,\s*(#[0-9a-f]{6})[^;]*,\s*(#[0-9a-f]{6})[^;]*,\s*(#[0-9a-f]{6})[^;]*,\s*(#[0-9a-f]{6})/i.test(shopCss.replace(/linear-gradient\(90deg[^)]*\)/g, ''))); ok('no gradient piled on gradient');
  assert.ok(!/backdrop-filter|box-shadow:[^;]*\b0 0 (?:[6-9]|\d\d)\d*px/.test(shopCss)); ok('no blur and no permanent glow');
  assert.ok(!/<span class="shop-na">|—<\/span>/.test(views)); ok('no dash where a price is missing');
  entitlements.set(account.username, {});
  const web = createBillingService({ plugin, api, entitlements, store, account: () => account, native: false });
  await web.refresh(); const w = renderShop(web.snapshot(), web, { tab: 'fondi' });
  assert.equal((w.match(/Prezzi e acquisti disponibili nell’app/g) ?? []).length, 1); assert.match(w, /class="shop-buy cta-main" disabled aria-disabled="true"[^>]*>Nell’app<\//); assert.ok(!/data-shop-buy=/.test(w) && !/FP-/.test(w)); assert.equal((renderShop(web.snapshot(), web, { tab: 'adfree' }).match(/Prezzi e acquisti disponibili/g) ?? []).length, 1);
  ok('web preview: no prices, no buy button, says that purchases are in the Android app');
  server.enabled = false; await service.refresh(); const closed = renderShop(service.snapshot(), service, { tab: 'fondi' });
  assert.match(closed, /Acquisti non ancora attivi/); assert.ok(!/data-shop-buy=/.test(closed)); assert.match(closed, /FP-politicando_funds_6000/); server.enabled = true; await service.refresh(); ok('purchases closed on the server: quiet note, prices shown, nothing buyable');
  signedIn = null; await service.refresh(); assert.match(renderShop(service.snapshot(), service, { tab: 'archivio' }), /Accedi per acquistare/); signedIn = account; await service.refresh();
  for (const tab of ['adfree', 'fondi', 'archivio', 'personalizzazione', 'acquisti']) assert.ok(renderShop(service.snapshot(), service, { tab }).includes(`data-shop-tab="${tab}"`) && renderShop(service.snapshot(), service, { tab }).includes('aria-selected="true"')); ok('every category opens');
  assert.ok(!/shop\.open\('fondi'\)/.test(app)); assert.ok(/action === 'shop'\) shop\.open\('evidenza'\)/.test(app)); ok('top bar: Negozio opens the shop at its first section');
}
{
  const shopCss = await read('src/shop.css');
  const empty = renderShop(service.snapshot(), service, { tab: 'acquisti' });
  assert.match(empty, /Non hai ancora acquisti/); assert.match(empty, /data-shop-tab="evidenza">Esplora il negozio/); assert.match(empty, /data-shop-restore/); assert.ok(!/Non acquistato/.test(empty)); ok('«I miei acquisti» with nothing bought: a real empty state, no list of «Non acquistato»');
  server.entitlements = { archive_plus: { active: true, expiresAt: null, state: 'PURCHASED' } }; await service.refresh();
  const mine = renderShop(service.snapshot(), service, { tab: 'acquisti' });
  assert.match(mine, /Archivio Plus/); assert.ok(!/Guardaroba Presidenziale|Accessori Politici|Ad-Free<\/strong>/.test(mine) && !/Non acquistato/.test(mine)); ok('«I miei acquisti» lists only what is owned'); server.entitlements = {}; await service.refresh();
  assert.match(shopCss, /max-width: 820px[\s\S]*\.shop-tabs \{ display: grid; grid-template-columns: repeat\(auto-fit/); ok('mobile categories: a grid that wraps, nothing cut, no sideways scroll');
  { const have = { ...service.snapshot(), entitlements: { wardrobe_presidential: { active: true } } }, h = renderShop(have, service, { tab: 'personalizzazione' }); assert.ok(!/data-shop-buy="politicando_presidential_bundle"/.test(h)); assert.match(h, /ti basta quello che manca/); ok('the pair of packs is not sold to who already owns one of them'); }
  const arch = renderShop(service.snapshot(), service, { tab: 'archivio' }); assert.equal((arch.match(/<span class="shop-slot[ "]/g) ?? []).length, 10); assert.equal((arch.match(/shop-slot is-plus/g) ?? []).length, 5); ok('Archive: ten slots, five of them the Plus ones');
  const coins = renderShop(service.snapshot(), service, { tab: 'fondi' }); for (const amount of [6000, 15000, 40000, 100000]) assert.match(coins, new RegExp(`data-shop-product="politicando_funds_${amount}">(?:<span class="shop-badge">[^<]*</span>)?<img class="shop-money" src="[^"]*fondi-${amount}\\.webp`)); ok('each funds pack shows its own pile of coins');
}
{ // Google Play answers the weekly plan as "weekly-vs": the shop shows it as the logical "weekly", with the store price and offer token
  const original = plugin.queryProducts;
  plugin.queryProducts = async args => { const out = await original(args); out.products = out.products.map(p => p.id === 'politicando_adfree' ? { ...p, offers: p.offers.map(o => o.basePlanId === 'weekly' ? { ...o, basePlanId: 'weekly-vs' } : o) } : p); return out; };
  await service.refresh();
  const offers = service.snapshot().products.politicando_adfree.offers;
  assert.deepEqual(offers.map(o => o.basePlanId), ['weekly', 'monthly', 'six-months', 'yearly']); assert.ok(offers[0].offerToken && offers[0].formattedPrice);
  plugin.queryProducts = original; await service.refresh(); ok('Google «weekly-vs» is shown as the logical weekly plan with the store price and offer token');
}

// ---- restore: «Acquisti ripristinati» only with the Worker's confirmation ----
{ const origRestore = api.billingRestore, origQuery = plugin.queryPurchases;
  const held = { productId: 'politicando_funds_6000', purchaseToken: 'tok-rr-dddddddddddddddddddd', state: 'PURCHASED' }; plugin.listed.push(held);
  api.billingRestore = async () => { throw Object.assign(new Error('offline'), { code: 'offline' }); };
  r = await service.restore(); assert.equal(r.ok, false); assert.equal(service.snapshot().message.kind, 'error'); assert.ok(!/ripristinati\./.test(service.snapshot().message.text) || /non riuscito/.test(service.snapshot().message.text)); assert.ok(!/^Acquisti ripristinati/.test(service.snapshot().message.text));
  api.billingRestore = async list => ({ ok: true, results: list.map(item => ({ productId: item.productId, http: 500, status: 'error' })) });
  r = await service.restore(); assert.equal(r.ok, false); assert.equal(service.snapshot().message.kind, 'error'); assert.ok(!/^Acquisti ripristinati/.test(service.snapshot().message.text));
  api.billingRestore = async () => ({ ok: true, results: [] });
  r = await service.restore(); assert.equal(r.ok, false); assert.ok(!/^Acquisti ripristinati/.test(service.snapshot().message.text));
  plugin.listed.push({ productId: 'politicando_funds_15000', purchaseToken: 'tok-rr-eeeeeeeeeeeeeeeeeeee', state: 'PURCHASED' });
  api.billingRestore = async list => ({ ok: true, results: list.map((item, i) => ({ productId: item.productId, http: i === 0 ? 200 : 502, status: i === 0 ? 'granted' : 'error' })) });
  r = await service.restore(); assert.equal(r.ok, false); assert.equal(r.partial, true); assert.equal(service.snapshot().message.kind, 'warn'); assert.equal(service.snapshot().message.text, service.MESSAGES.restorePartial);
  api.billingRestore = origRestore;
  plugin.queryPurchases = async () => { throw new Error('store down'); };
  r = await service.restore(); assert.equal(r.ok, false); assert.equal(service.snapshot().message.text, service.MESSAGES.restoreFailed);
  plugin.queryPurchases = origQuery;
  r = await service.restore(); assert.equal(r.ok, true); assert.match(service.snapshot().message.text, /^Acquisti ripristinati\./);
  plugin.listed = plugin.listed.filter(p => !p.purchaseToken.startsWith('tok-rr-'));
  ok('restore: an error, a refused purchase, a missing result or a partial answer never shows «Acquisti ripristinati»; the store read failing is not «nothing to restore»'); }

// ---- StoreKit / store updates outside a purchase flow: purchasesUpdated is wired, verified once ----
{ assert.equal(typeof plugin.listeners.purchasesUpdated, 'function'); ok('the native purchasesUpdated event is subscribed by the service');
  const verifiedBefore = server.verified.length;
  const late = { productId: 'politicando_funds_6000', purchaseToken: 'tok-up-ffffffffffffffffffff', state: 'PURCHASED' };
  const out1 = await plugin.listeners.purchasesUpdated({ state: 'PURCHASED', purchases: [late] }); assert.equal(out1.ok, true);
  const out2 = await plugin.listeners.purchasesUpdated({ state: 'PURCHASED', purchases: [late] }); assert.equal(out2.skipped, true);
  assert.equal(server.verified.length, verifiedBefore + 1); ok('a purchase approved later is verified once; the same event again does not verify or credit twice');
  const pend = await plugin.listeners.purchasesUpdated({ state: 'PURCHASED', purchases: [{ productId: 'politicando_funds_6000', purchaseToken: 'tok-up-gggggggggggggggggggg', state: 'PENDING' }] }); assert.equal(pend.skipped, true); assert.equal(server.verified.length, verifiedBefore + 1);
  const foreign = await plugin.listeners.purchasesUpdated({ state: 'PURCHASED', purchases: [{ productId: 'unknown_product', purchaseToken: 'tok-up-hhhhhhhhhhhhhhhhhhhh', state: 'PURCHASED' }] }); assert.equal(foreign.skipped, true);
  const origVerify = api.billingVerify; let fail = true; api.billingVerify = async (...a) => { if (fail) throw Object.assign(new Error('offline'), { status: 503 }); return origVerify(...a); };
  const retry = { productId: 'politicando_funds_6000', purchaseToken: 'tok-up-iiiiiiiiiiiiiiiiiiii', state: 'PURCHASED' };
  const bad = await plugin.listeners.purchasesUpdated({ state: 'PURCHASED', purchases: [retry] }); assert.equal(bad.ok, false); fail = false;
  const good = await plugin.listeners.purchasesUpdated({ state: 'PURCHASED', purchases: [retry] }); assert.equal(good.ok, true); api.billingVerify = origVerify;
  ok('a failed verification of an update is retried by the next event, a pending or unknown purchase is ignored'); }
console.log(`billing client: ${n} checks passed`);
