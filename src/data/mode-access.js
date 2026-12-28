// THE TWO SPECIAL MODES («Monarchia assoluta», «Crisi di regime e colpo di Stato») as products of their own, apart from the Pass. A NEW career in one of them starts ONLY with its entitlement, granted by the Worker
// (worker-billing.js, GET /api/billing/entitlements). The products are in the catalogue (`sku`) but not yet created in the stores, the Worker sells nothing without MODES_SALES_ENABLED and MODES_SALE_AUTHORIZED is false, so today nobody can
// buy them: without the right they are closed and the game says so, with no button that promises a purchase. The rules:
//   · a career ALREADY started in one of the modes is always opened, whatever is owned (`legacy`): loading a save never passes from here;
//   · every way of creating a career ends in store.createCareer(), which asks here (setModeRights): closing the cards alone would not be enough;
//   · the bundle is offered only to who owns neither mode, and only once the sale is authorised; who owns one is offered the other;
//   · the 10 % with the Premium Pass is shown only if the store really applies it (an offer returned by the store), never worked out here.
export const MODES_SALE_AUTHORIZED = false;
export const MODE_PRODUCTS = Object.freeze([
  Object.freeze({ id: 'monarchia', entitlement: 'mode_monarchia', sku: 'politicando_mode_monarchia', icon: 'crown', title: 'Monarchia assoluta', text: 'Regna con pieni poteri: la corte, il consiglio della Corona, la successione.', points: Object.freeze(['Carriera e obiettivi propri', 'Decreti, udienze e grandi opere del regno']) }),
  Object.freeze({ id: 'crisi', entitlement: 'mode_crisi', sku: 'politicando_mode_crisi', icon: 'alert', title: 'Crisi di regime e colpo di Stato', text: 'Un Paese che vacilla: istituzioni sotto assedio, scelte senza ritorno.', points: Object.freeze(['Più ruoli tra cui scegliere', 'La forma di Stato può cambiare durante la carriera']) })
]);
export const MODE_BUNDLE = Object.freeze({ id: 'modalita-insieme', sku: 'politicando_modes_bundle', includes: Object.freeze(['monarchia', 'crisi']) });
// The scenario of the wizard behind each product.
const SCENARIOS = Object.freeze({ 'monarchia-assoluta': 'monarchia', 'crisi-di-regime': 'crisi' });
export const modeOfScenario = scenario => SCENARIOS[scenario] ?? null;
const has = (entitlements, key) => { const value = entitlements?.[key]; return value === true || value?.active === true; };
export function modeAccess(mode, { entitlements = {}, legacy = false, authorized = MODES_SALE_AUTHORIZED } = {}) {
  const product = MODE_PRODUCTS.find(item => item.id === (SCENARIOS[mode] ?? mode));
  if (!product || legacy || has(entitlements, product.entitlement)) return { ok: true };
  return { ok: false, reason: authorized && product.sku ? 'da-acquistare' : 'non-in-vendita', product: product.id, message: `«${product.title}» è bloccata: serve lo sblocco della modalità, ${authorized && product.sku ? 'che trovi nel Negozio' : 'che non è ancora in vendita'}. Le carriere già iniziate restano apribili.` };
}
export function modeOffer({ entitlements = {}, authorized = MODES_SALE_AUTHORIZED } = {}) {
  const owned = MODE_PRODUCTS.filter(item => has(entitlements, item.entitlement)).map(item => item.id), missing = MODE_PRODUCTS.map(item => item.id).filter(id => !owned.includes(id));
  return { onSale: authorized && MODE_PRODUCTS.every(item => item.sku), owned, single: missing, bundle: authorized && Boolean(MODE_BUNDLE.sku) && owned.length === 0 };
}
// Who answers for the rights of the account: the app plugs core/entitlements.js in; until then (and for whoever has no account) every right is missing. The tests that play these scenarios plug their own.
let rights = () => false;
export const setModeRights = fn => { rights = typeof fn === 'function' ? fn : () => false; };
export const modeRights = () => Object.fromEntries(MODE_PRODUCTS.map(item => [item.entitlement, Boolean(rights(item.entitlement))]));
export const canStartMode = scenario => modeAccess(scenario, { entitlements: modeRights() });
