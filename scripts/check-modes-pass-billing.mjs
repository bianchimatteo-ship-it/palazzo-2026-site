// THE PASS OF THE SEASON AND THE TWO MODES AS PURCHASES, on the real Worker code and a local database: each switch closed by default, one Pass for each season and bought again in the next, a second payment never lost, refunds,
// the two modes permanent, the bundle and the partial owner, and the client that never lets anybody pay twice. Stores are stand-ins: nothing here is a real payment.     node scripts/check-modes-pass-billing.mjs
import './lib/strict-sqlite.mjs';
import assert from 'node:assert/strict';
const { startLocalWorker } = await import('./lib/local-worker.mjs'), B = await import('../src/data/billing-catalog.js'), { applyPurchase, entitlementsOf, saleOpen, tokenHash } = await import('../worker-billing.js');
const P = await import('../worker-pass.js'), { seasonStart } = await import('../src/data/season-clock.js'), { normalizeApple, appleKeyOf } = await import('../worker-billing-apple.js'), { createBillingService } = await import('../src/data/repositories/billing-service.js');
let n = 0; const eq = (a, b, label) => { assert.deepEqual(a, b, label); n++; };
const local = await startLocalWorker({ port: 8894 }), env = local.env, db = env.ACCOUNTS;
const { BILLING_SCHEMA } = await import('../worker-billing.js'), { REWARDS_SCHEMA } = await import('../worker-rewards.js'); for (const sql of [...BILLING_SCHEMA, ...REWARDS_SCHEMA, ...P.PASS_SCHEMA, ...(await import('../worker-bundle.js')).BUNDLE_SCHEMA]) local.sqlite.exec(sql);
const q = (sql, ...p) => local.sqlite.prepare(sql).all(...p).map(row => ({ ...row }));
const [PASS, MON, CRI, BOTH] = ['politicando_pass_premium', 'politicando_mode_monarchia', 'politicando_mode_crisi', 'politicando_modes_bundle'].map(B.getProduct);
const one = (seasonNumber, offset = 3_600_000) => seasonStart(seasonNumber) + offset;
const paid = (extra = {}) => ({ state: 'PURCHASED', entitled: true, acknowledged: true, consumed: false, orderId: null, basePlan: null, autoRenewing: null, expiresAt: null, ...extra });
const buy = async (user, product, token, at, extra = {}, store = 'google') => applyPurchase(env, db, user, product, token, await tokenHash(token), paid({ purchasedAt: at, ...extra }), { now: at, store });
const refund = async (user, product, token, at, store = 'google') => applyPurchase(env, db, user, product, token, await tokenHash(token), paid({ state: 'CANCELED', entitled: false }), { now: at, store });
// ---------- closed unless the owner opens them ----------
for (const product of [PASS, MON, CRI, BOTH]) { eq(saleOpen({}, 'google', product), false, `${product.id}: chiuso senza interruttore`); eq((await buy('u0', product, `chiuso-${product.id}`, one(1))).status, 'sale-closed', `${product.id}: un acquisto a vendita chiusa non è consegnato`); }
eq(saleOpen({ PASS_SALES_ENABLED: '1' }, 'google', PASS), false, 'Il Pass si vende solo dove il Pass è acceso.'); eq(q('SELECT COUNT(*) AS n FROM purchases')[0].n + q('SELECT COUNT(*) AS n FROM pass_rights')[0].n, 0, 'Niente è stato scritto.');
Object.assign(env, { PASS_ENABLED: '1', PASS_SALES_ENABLED: '1', MODES_SALES_ENABLED: '1' });
// ---------- the Pass: one a season ----------
const premium = (user, at) => P.hasPremium(env, db, user, at);
let out = await buy('u1', PASS, 'pass-uno-aaaaaaaaaaaaaaaa', one(1)); eq([out.status, out.pass], ['granted', { seasonId: 's1-istituzioni', state: 'attivo' }], 'Il Pass vale la Stagione in corso.');
eq([await premium('u1', one(1)), await premium('u1', seasonStart(2) - 1), await premium('u1', seasonStart(2))], [true, true, false], 'Scade con la Stagione, al millisecondo.');
eq((await buy('u1', PASS, 'pass-uno-aaaaaaaaaaaaaaaa', one(1))).pass.seasonId, 's1-istituzioni', 'Lo stesso acquisto ripetuto non aggiunge nulla.'); eq(q("SELECT COUNT(*) AS n FROM pass_rights WHERE user_id = 'u1'")[0].n, 1, 'Un diritto solo.');
// Season 2 has no prizes yet: nothing of it is sold, written or acknowledged (the store gives the money back), also a second payment inside Season 1, which would have to go to it
for (const [token, at] of [['pass-due-bbbbbbbbbbbbbbbb', one(2)], ['pass-tre-cccccccccccccccc', one(1)]]) eq((await buy('u1', PASS, token, at)).status, 'pass-closed', `${token}: nessuna stagione a cui darlo`);
eq([q("SELECT COUNT(*) AS n FROM pass_rights WHERE user_id = 'u1'")[0].n, q("SELECT COUNT(*) AS n FROM purchases WHERE user_id = 'u1'")[0].n, await premium('u1', one(2))], [1, 1, false], 'Nessun diritto e nessun acquisto scritto.');
await refund('u1', PASS, 'pass-uno-aaaaaaaaaaaaaaaa', one(1)); eq(await premium('u1', one(1)), false, 'Il rimborso chiude il diritto.');
eq((await buy('u1', PASS, 'pass-uno-aaaaaaaaaaaaaaaa', one(1))).pass.state, 'rimborsato', 'Un ripristino non riapre un Pass rimborsato.');
eq((await buy('u2', PASS, 'pass-uno-aaaaaaaaaaaaaaaa', one(1))).status, 'owned-by-other', 'Il Pass di un account non passa a un altro.');
eq((await buy('u3', PASS, 'pass-prima-dddddddddddddd', seasonStart(1) - 60_000)).pass.seasonId, 's1-istituzioni', 'Pagato prima dell’apertura: vale la Stagione 1.');
// Apple: a non-renewing subscription, each transaction is its own purchase
const tx = id => ({ type: 'Non-Renewing Subscription', transactionId: id, originalTransactionId: 'originale', productId: PASS.id, purchaseDate: one(1) });
eq([appleKeyOf(tx('t1')), appleKeyOf(tx('t2'))], ['t1', 't2'], 'Ogni transazione Apple del Pass è un acquisto a sé.'); eq(normalizeApple(tx('t1')).purchasedAt, one(1), 'La data dell’acquisto decide la stagione.');
// ---------- the two modes ----------
const rights = async user => { const all = await entitlementsOf(db, user); return ['mode_monarchia', 'mode_crisi'].filter(key => all[key]?.active); };
await buy('m1', MON, 'mon-aaaaaaaaaaaaaaaaaaaa', one(1)); eq(await rights('m1'), ['mode_monarchia'], 'La monarchia da sola.'); await buy('m1', CRI, 'cri-aaaaaaaaaaaaaaaaaaaa', one(1)); eq(await rights('m1'), ['mode_monarchia', 'mode_crisi'], 'Poi la crisi.');
await refund('m1', CRI, 'cri-aaaaaaaaaaaaaaaaaaaa', one(1)); eq(await rights('m1'), ['mode_monarchia'], 'Il rimborso di una modalità non tocca l’altra.');
await buy('m2', BOTH, 'due-aaaaaaaaaaaaaaaaaaaa', one(1)); eq(await rights('m2'), ['mode_monarchia', 'mode_crisi'], 'Il pacchetto dà entrambe.'); eq((await entitlementsOf(db, 'm2', one(30))).mode_crisi.active, true, 'Sono permanenti.');
await buy('m2', MON, 'mon-bbbbbbbbbbbbbbbbbbbb', one(1)); await refund('m2', BOTH, 'due-aaaaaaaaaaaaaaaaaaaa', one(1)); eq(await rights('m2'), ['mode_monarchia'], 'Rimborsato il pacchetto, resta ciò che è stato comprato anche da solo.');
env.MODES_SALES_ENABLED = '0'; eq((await buy('m1', MON, 'mon-aaaaaaaaaaaaaaaaaaaa', one(1))).status, 'granted', 'A vendita richiusa un ripristino continua a valere.'); eq((await refund('m1', MON, 'mon-aaaaaaaaaaaaaaaaaaaa', one(1))).state, 'CANCELED', 'e un rimborso continua a togliere.'); eq(await rights('m1'), [], 'Diritto tolto.'); env.MODES_SALES_ENABLED = '1';
// ---------- the client: nobody pays twice ----------
function world({ owned = [], passOwned = false, state = 'in-corso', sales = { chests: false, mega: false, pass: true, modes: true }, storeName = 'google' } = {}) {
  const log = [], has = key => owned.includes(key);
  const plugin = { connect: async () => ({ ok: true }), queryProducts: async ({ products }) => ({ products: products.map(p => ({ id: p.id, type: p.type, title: 't', formattedPrice: `prezzo-${p.id}` })) }), queryPurchases: async () => ({ purchases: [] }), consume: async () => { log.push('consume'); return { ok: true }; }, acknowledge: async () => ({ ok: true }), sync: async () => ({ ok: true }),
    purchase: async ({ productId }) => { log.push(`store:${productId}`); return { state: 'PURCHASED', purchases: [{ productId, purchaseToken: 'gettone-aaaaaaaaaaaaaaaa', transactionId: '1', state: 'PURCHASED' }] }; } };
  const api = { billingOverview: async () => ({ ok: true, purchasesEnabled: true, sales, passSeason: { id: 's1-istituzioni', number: 1, state, owned: passOwned }, accountRef: 'r', appleAccountToken: 'a', entitlements: {}, credits: [], deliveries: [], purchases: [] }), billingVerify: async () => ({ ok: true, granted: true, pass: { seasonId: 's1-istituzioni' }, acknowledged: true }) };
  const service = createBillingService({ plugin, api, storeName, native: true, disclose: async () => true, account: () => ({ username: 'prova', token: 'x' }), store: { getState: () => ({}) }, entitlements: { snapshot: () => ({ entitlements: {} }), has, set() {}, clear() {}, hasItem: () => false } });
  return { service, log };
}
for (const storeName of ['google', 'apple']) {
  { const { service, log } = world({ storeName }); await service.refresh(); eq([(await service.buy(PASS.id)).ok, log], [true, [`store:${PASS.id}`, 'consume']], `${storeName}: il Pass si paga, si registra e si consuma per poterlo ricomprare`); }
  { const { service, log } = world({ storeName, passOwned: true }); await service.refresh(); eq([service.availability(PASS.id), (await service.buy(PASS.id)).ok, log], ['owned', false, []], `${storeName}: chi ha il Pass della stagione non lo ripaga`); }
  { const { service } = world({ storeName, state: 'futura' }); await service.refresh(); eq(service.availability(PASS.id), 'soon', `${storeName}: prima dell’apertura non si vende`); }
  { const { service, log } = world({ storeName, owned: ['mode_monarchia'] }); await service.refresh(); eq([service.availability(MON.id), service.availability(BOTH.id), service.availability(CRI.id)], ['owned', 'partial', 'available'], `${storeName}: chi ha una modalità vede solo quella che manca`); eq([(await service.buy(BOTH.id)).ok, (await service.buy(MON.id)).ok, log], [false, false, []], `${storeName}: niente doppio pagamento`); }
  { const { service } = world({ storeName, owned: ['mode_monarchia', 'mode_crisi'] }); await service.refresh(); eq([MON, CRI, BOTH].map(p => service.availability(p.id)), ['owned', 'owned', 'owned'], `${storeName}: chi le ha tutte non compra nulla`); }
  { const { service, log } = world({ storeName, sales: { chests: false, mega: false, pass: false, modes: false } }); await service.refresh(); eq([PASS, MON, CRI, BOTH].map(p => service.availability(p.id)), ['soon', 'soon', 'soon', 'soon'], `${storeName}: vendite chiuse, nessun pulsante di acquisto`); eq(log, [], 'niente store'); }
}
eq(B.missingInstead(BOTH, key => key === 'mode_crisi'), [MON.id], 'Il pacchetto parziale porta alla modalità mancante.');
await local.close?.();
console.log(`Pass e modalità: ${n} controlli superati (store simulati, nessun pagamento reale).`);
process.exit(0);
