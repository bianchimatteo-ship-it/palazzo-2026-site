// THE TWO SPECIAL MODES («Monarchia assoluta», «Crisi di regime e colpo di Stato») as products of their own, apart from the Pass. Prices, store ids and offers are NOT approved: `sku` is null, nothing can be bought, and
// MODES_SALE_AUTHORIZED is false, so that every player starts them freely as today. When the owner authorises the sale it takes this constant, the store ids and the entitlements granted by the Worker: the rules are below.
//   · a career ALREADY started in one of the modes is always opened, whatever is owned (`legacy`);
//   · a NEW career asks for the entitlement only once the sale is authorised;
//   · the bundle is offered only to who owns neither mode; who owns one is offered the other;
//   · the 10 % with the Premium Pass is shown only if the store really applies it (an offer returned by the store), never worked out here.
export const MODES_SALE_AUTHORIZED = false;
export const MODE_PRODUCTS = Object.freeze([
  Object.freeze({ id: 'monarchia', entitlement: 'mode_monarchia', sku: null, icon: 'crown', title: 'Monarchia assoluta', text: 'Regna con pieni poteri: la corte, il consiglio della Corona, la successione.', points: Object.freeze(['Carriera e obiettivi propri', 'Decreti, udienze e grandi opere del regno']) }),
  Object.freeze({ id: 'crisi', entitlement: 'mode_crisi', sku: null, icon: 'alert', title: 'Crisi di regime e colpo di Stato', text: 'Un Paese che vacilla: istituzioni sotto assedio, scelte senza ritorno.', points: Object.freeze(['Più ruoli tra cui scegliere', 'La forma di Stato può cambiare durante la carriera']) })
]);
export const MODE_BUNDLE = Object.freeze({ id: 'modalita-insieme', sku: null, includes: Object.freeze(['monarchia', 'crisi']) });
// The scenario of the wizard behind each product.
const SCENARIOS = Object.freeze({ 'monarchia-assoluta': 'monarchia', 'crisi-di-regime': 'crisi' });
const has = (entitlements, key) => { const value = entitlements?.[key]; return value === true || value?.active === true; };
export function modeAccess(mode, { entitlements = {}, legacy = false, authorized = MODES_SALE_AUTHORIZED } = {}) {
  const product = MODE_PRODUCTS.find(item => item.id === (SCENARIOS[mode] ?? mode));
  if (!product || legacy || !authorized || has(entitlements, product.entitlement)) return { ok: true };
  return { ok: false, reason: 'modalita-da-sbloccare', product: product.id };
}
export function modeOffer({ entitlements = {}, authorized = MODES_SALE_AUTHORIZED } = {}) {
  const owned = MODE_PRODUCTS.filter(item => has(entitlements, item.entitlement)).map(item => item.id), missing = MODE_PRODUCTS.map(item => item.id).filter(id => !owned.includes(id));
  return { gated: authorized, owned, single: missing, bundle: authorized && owned.length === 0 };
}
