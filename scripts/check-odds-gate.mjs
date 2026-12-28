// NO PAYMENT WITHOUT THE ODDS. The client function that opens the store (billing-service.js buy()) with a stand-in store and the sales opened only in memory (lib/open-sale.mjs): every product with random prizes waits for its panel, on
// Google Play and on the App Store; leaving, a panel that fails, no panel at all, a retry, a return from the payment window and a double tap never open the store without it.     node scripts/check-odds-gate.mjs
import assert from 'node:assert/strict';
const { createBillingService } = await import('../src/data/repositories/billing-service.js'), { PRODUCTS, CHEST_PRODUCTS, MEGA_PRODUCT, getProduct, hasRandomPrizes } = await import('../src/data/billing-catalog.js');
let n = 0; const eq = (a, b, label) => { assert.deepEqual(a, b, label); n++; };
const SWITCHED = ['politicando_pass_premium', 'politicando_mode_monarchia', 'politicando_mode_crisi', 'politicando_modes_bundle'];
const RANDOM = [...CHEST_PRODUCTS.map(item => item.id), 'politicando_pass_premium', 'politicando_wheel_day', MEGA_PRODUCT.id];
eq([...PRODUCTS, ...CHEST_PRODUCTS, MEGA_PRODUCT].filter(hasRandomPrizes).map(item => item.id).sort(), [...RANDOM].sort(), 'Il catalogo dice quali prodotti hanno premi casuali: tre casse, la giornata della ruota, «Compra tutto».');
eq(hasRandomPrizes({ effect: { type: 'pass' } }), true, 'Un futuro prodotto del Pass Premium, che contiene una Cassa Argento, è già compreso.');
function world(storeName, disclose, next = () => ({ state: 'PURCHASED' }), sales = { chests: true, mega: true, pass: true, modes: true }) {
  const log = [], plugin = { connect: async () => ({ ok: true }), queryProducts: async ({ products }) => ({ products: products.map(p => ({ id: p.id, type: p.type, title: 't', formattedPrice: `prezzo-${p.id}` })) }), queryPurchases: async () => ({ purchases: [] }), consume: async () => ({ ok: true }), acknowledge: async () => ({ ok: true }), sync: async () => ({ ok: true }), addListener: async () => ({ remove() {} }),
    purchase: async ({ productId }) => { log.push(`store:${productId}`); const out = next(); return { ...out, purchases: out.state === 'PURCHASED' ? [{ productId, purchaseToken: `gettone-${log.length}-aaaaaaaaaaaaaaaa`, transactionId: String(log.length), state: 'PURCHASED' }] : [] }; } };
  const api = { billingOverview: async () => ({ ok: true, purchasesEnabled: true, sales, accountRef: 'r', appleAccountToken: 'a', passSeason: { id: 's1-istituzioni', number: 1, state: 'in-corso', owned: false }, entitlements: {}, credits: [], deliveries: [], purchases: [] }), billingVerify: async () => ({ ok: true, granted: true, chest: { id: 'c' }, wheel: { state: 'attivo' }, acknowledged: true }) };
  const service = createBillingService({ plugin, api, storeName, native: true, account: () => ({ username: 'prova', token: 'x' }), store: { getState: () => ({}) }, entitlements: { snapshot: () => ({ entitlements: {} }), has: () => false, set() {}, clear() {}, hasItem: () => false }, ...(disclose ? { disclose: (product, options) => { log.push(`probabilità:${product.id}:${options.price}`); return disclose(product); } } : {}) });
  return { service, log };
}
for (const storeName of ['google', 'apple']) for (const id of RANDOM) {
  const say = text => `${storeName} · ${id}: ${text}`, panel = `probabilità:${id}:prezzo-${id}`;
  { const { service, log } = world(storeName, async () => true); await service.refresh(); eq([(await service.buy(id)).ok, log], [true, [panel, `store:${id}`]], say('prima le probabilità con il prezzo dello store, poi lo store')); }
  { const { service, log } = world(storeName, async () => false); await service.refresh(); const out = await service.buy(id); eq([out.ok, out.canceled, log, service.snapshot().busy], [false, true, [panel], null], say('chi chiude il pannello non apre lo store')); }
  { const { service, log } = world(storeName, null); await service.refresh(); const out = await service.buy(id); eq([out.ok, log, /non hai pagato nulla/.test(service.snapshot().message.text)], [false, [], true], say('senza pannello niente store')); }
  { const { service, log } = world(storeName, async () => { throw new Error('rete'); }); await service.refresh(); eq([(await service.buy(id)).ok, log], [false, [panel]], say('se le probabilità non si leggono niente store')); }
  { const { service, log } = world(storeName, async () => null); await service.refresh(); eq([(await service.buy(id)).ok, log], [false, [panel]], say('una risposta incerta non è una conferma')); }
  // back from the payment window without paying, then again: the panel is there every time
  { let k = 0; const { service, log } = world(storeName, async () => true, () => ({ state: k++ ? 'PURCHASED' : 'CANCELED' })); await service.refresh(); await service.buy(id); await service.buy(id); eq(log, [panel, `store:${id}`, panel, `store:${id}`], say('ritorno dal pagamento e nuovo tentativo: di nuovo il pannello')); }
  // two taps in the same instant, and a third while the panel is open
  { let go; const wait = new Promise(resolve => { go = resolve; }), { service, log } = world(storeName, () => wait); await service.refresh(); const a = service.buy(id), b = service.buy(id); eq((await b).ok, false, say('il secondo tocco non fa partire niente')); eq(log, [panel], say('un pannello solo')); go(true); eq([(await a).ok, log], [true, [panel, `store:${id}`]], say('un acquisto solo')); }
}
for (const sales of [undefined, { chests: false, mega: false }]) for (const id of ['politicando_chest_argento', MEGA_PRODUCT.id]) { const { service, log } = world('google', async () => true, undefined, sales ?? null); await service.refresh(); eq([(await service.buy(id)).ok, service.reason(id), log], [false, 'closed', []], `${id}: con la vendita chiusa sul server non si apre lo store, anche se il prodotto esiste.`); }
{ const { service, log } = world('google', async () => { throw new Error('mai'); }); await service.refresh(); eq([(await service.buy('politicando_archive_plus')).ok, log], [true, ['store:politicando_archive_plus']], 'Un prodotto senza premi casuali si compra come prima.'); void getProduct; }
console.log(`check-odds-gate: ${n} controlli superati.`);
