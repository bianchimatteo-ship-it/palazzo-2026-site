// In-app purchase catalogue (Google Play Billing and Apple StoreKit 2: one logical catalogue, the ids of each store are mapped below). The ONLY place where the products, their type and their effects are defined.
// Plain data and pure functions, no imports and no browser or Worker API: the game and the Cloudflare Worker can both import it.
//
// Prices are NOT here and must never be: the price shown to the player is always read from the store (Google Play ProductDetails). The catalogue says what a product IS and what it GIVES.
// Rules kept by the data below:
//   · purchases need a signed-in account (`requiresAccount`);
//   · a funds purchase carries a unique ledger id (fundsLedgerId) so that the credit is idempotent;
//   · permanent products and the subscription are entitlements; a refund or a revoke NEVER deletes existing saves (see `onRevoke` of archive_plus);
//   · the bundle grants BOTH avatar entitlements, and every right is derived from the valid purchases that grant it;
//   · wardrobe and accessories add ONLY new content: everything already in the editor stays free;
//   · nothing sold here gives an advantage in competitive multiplayer (`competitiveAdvantage` is false for every product).
export const STORE_GOOGLE = 'google';
export const STORE_APPLE = 'apple';
export const APPLE_BUNDLE_ID = 'it.politicando2026.app';
export const KIND = Object.freeze({ SUBSCRIPTION: 'subscription', CONSUMABLE: 'consumable', PERMANENT: 'permanent' });
export const BILLING_VERSION = 1;

const freeze = value => Object.freeze(value);
const product = definition => freeze({ requiresAccount: true, competitiveAdvantage: false, ...definition });
const pack = (amount) => freeze({ type: 'personal-funds', amount, expires: false, transferableToPartyTreasury: true });

export const AD_FREE = freeze({
  id: 'politicando_adfree',
  entitlement: 'adfree',
  // Base plans of the subscription in the Play Console (ids and billing periods; the price of each is read from Google Play).
  basePlans: freeze([
    freeze({ id: 'weekly', period: 'P1W' }),
    freeze({ id: 'monthly', period: 'P1M' }),
    freeze({ id: 'six-months', period: 'P6M' }),
    freeze({ id: 'yearly', period: 'P1Y' })
  ])
});

// Google Play ids of the base plans when they differ from the logical ids of the game: the old "weekly" plan is deactivated in the Play Console and replaced by "weekly-vs". The game, the ledger and the server keep the logical id.
export const GOOGLE_BASE_PLAN_ALIASES = freeze({ 'weekly-vs': 'weekly' });
export const logicalBasePlan = id => (id == null ? null : GOOGLE_BASE_PLAN_ALIASES[String(id)] ?? String(id));

export const PRODUCTS = freeze([
  product({
    id: AD_FREE.id, kind: KIND.SUBSCRIPTION, entitlement: AD_FREE.entitlement, basePlans: AD_FREE.basePlans,
    // Turns off every automatic ad (banner, interstitial, MREC). The voluntary rewarded videos stay available.
    effect: freeze({ type: 'ad-free', disables: freeze(['banner', 'interstitial', 'mrec']), keeps: freeze(['rewarded']) })
  }),
  product({ id: 'politicando_funds_6000', kind: KIND.CONSUMABLE, effect: pack(6000) }),
  product({ id: 'politicando_funds_15000', kind: KIND.CONSUMABLE, effect: pack(15000) }),
  product({ id: 'politicando_funds_40000', kind: KIND.CONSUMABLE, effect: pack(40000) }),
  product({ id: 'politicando_funds_100000', kind: KIND.CONSUMABLE, effect: pack(100000) }),
  product({
    id: 'politicando_archive_plus', kind: KIND.PERMANENT, entitlement: 'archive_plus',
    // +5 MANUAL LOCAL slots. The online limit is NOT changed (to be decided after checking account-sync.js).
    effect: freeze({ type: 'save-slots', manualLocal: 5, online: 0 }),
    // After a refund or a revoke: existing saves stay and can be read and loaded; only NEW slots beyond the free limit are refused.
    onRevoke: freeze({ deleteSaves: false, existingSavesReadable: true, blockNewSlotsBeyondFreeLimit: true })
  }),
  product({
    id: 'politicando_wardrobe_presidential', kind: KIND.PERMANENT, entitlement: 'wardrobe_presidential',
    effect: freeze({ type: 'avatar-content', category: 'wardrobe', newContentOnly: true })
  }),
  product({
    id: 'politicando_accessories', kind: KIND.PERMANENT, entitlement: 'accessories',
    effect: freeze({ type: 'avatar-content', category: 'accessories', newContentOnly: true })
  }),
  // The two avatar packs in ONE purchase: it grants BOTH entitlements (`entitlements`); `entitlement` stays the first one only for the code that still reads a single key. The two single packs stay on sale
  // with their own ids. A right is kept while ANY valid purchase grants it (the Worker works it out from the purchases, never from the last one): refunding the bundle never takes away a pack still owned
  // through its single purchase, and the other way round. The price is the one set in the stores (never here).
  product({
    id: 'politicando_presidential_bundle', kind: KIND.PERMANENT, entitlement: 'wardrobe_presidential', entitlements: freeze(['wardrobe_presidential', 'accessories']),
    effect: freeze({ type: 'avatar-content', category: 'bundle', includes: freeze(['wardrobe', 'accessories']), newContentOnly: true })
  })
]);
// The entitlements a product grants (one, or several for the bundle).
export const entitlementsOfProduct = item => item ? freeze(item.entitlements ? [...item.entitlements] : item.entitlement ? [item.entitlement] : []) : freeze([]);

// THE CHESTS OF THE SHOP: three consumables, one purchase = ONE chest in the deposit of the account (worker-billing.js writes it, worker-chests.js opens it), never funds. Known here (id, kind, effect) but kept apart from PRODUCTS.
//   argento        a fixed voucher and one prize DRAWN with the odds of data/chests.js: the only one with a draw, so the odds stand beside the price
//   tricolore      three pieces of the collection «Bandiera», the first three the account does not own: known before paying, no draw
//   presidenziale  the three pieces of the collection «Palazzo», found nowhere else: always the same, no draw
// CHEST_SALE_AUTHORIZED stays false until the owner authorises the sale and the list in docs/qa/casse-negozio.md is settled (products created in the stores, age rating, countries, target, review of the texts). Until then the stores are
// never asked for these ids and the Worker refuses them (CHEST_SALES_ENABLED, fail closed). On the private TEST site they are tried without paying (CHEST_TEST_PURCHASES).
export const CHEST_SALE_AUTHORIZED = false;
const chest = (kind, edition, draw) => product({ id: `politicando_chest_${kind}`, kind: KIND.CONSUMABLE, chest: kind, edition, draw, effect: freeze({ type: 'chest', chest: kind, edition }) });
export const CHEST_PRODUCTS = freeze([chest('argento', null, true), chest('tricolore', 'bandiera', false), chest('presidenziale', 'palazzo', false)]);
export const chestProduct = id => CHEST_PRODUCTS.find(item => item.id === id) ?? null;
const BY_ID = new Map([...PRODUCTS, ...CHEST_PRODUCTS].map(item => [item.id, item]));
export const PRODUCT_IDS = freeze(PRODUCTS.map(item => item.id));
export const FUNDS_PRODUCT_IDS = freeze(PRODUCTS.filter(item => item.effect.type === 'personal-funds').map(item => item.id));

export const getProduct = id => BY_ID.get(String(id)) ?? null;
export const isKnownProduct = id => BY_ID.has(String(id));
export const productsOfKind = kind => PRODUCTS.filter(item => item.kind === kind);
export const fundsAmount = id => { const item = getProduct(id); return item?.effect.type === 'personal-funds' ? item.effect.amount : 0; };
// The single id of a funds credit, derived from the hash of the purchase token (never the token itself): the same purchase always gives the same id, so the credit can be applied only once.
export const fundsLedgerId = purchaseTokenHash => {
  const hash = String(purchaseTokenHash ?? '');
  if (!/^[0-9a-f]{16,128}$/.test(hash)) throw new RangeError('invalid purchaseTokenHash');
  return `iap-funds-${hash}`;
};

// ---------- the ids of each store, mapped to the SAME logical products and entitlements ----------
// Google Play: the seven single purchases have the ids above and Ad-Free is ONE subscription (`politicando_adfree`) with four base plans. Apple: the seven single purchases have the SAME ids, while Ad-Free
// is FOUR subscription products of ONE group («Politicando Ad-Free», same level), each of which grants the one entitlement `adfree`. The price of every id is always read from its store.
export const APPLE_ADFREE = freeze({ weekly: 'politicando_adfree_weekly', monthly: 'politicando_adfree_monthly', 'six-months': 'politicando_adfree_six_months', yearly: 'politicando_adfree_yearly' });
export const APPLE_SUBSCRIPTION_GROUP = 'Politicando Ad-Free';
const ON_SALE = CHEST_SALE_AUTHORIZED ? CHEST_PRODUCTS.map(item => item.id) : [];
const SINGLES = [...PRODUCTS.filter(item => item.id !== AD_FREE.id).map(item => item.id), ...ON_SALE];
export const STORE_PRODUCT_IDS = freeze({ [STORE_GOOGLE]: freeze([...PRODUCT_IDS, ...ON_SALE]), [STORE_APPLE]: freeze([...SINGLES, ...Object.values(APPLE_ADFREE)]) });
const APPLE_ADFREE_BY_ID = new Map(Object.entries(APPLE_ADFREE).map(([plan, id]) => [id, plan]));
export const storeProductIds = store => STORE_PRODUCT_IDS[store] ?? freeze([]);
// A store id → { product (the logical one), basePlan (Ad-Free only) }, or null when the store id is not one of ours.
export function resolveStoreProduct(store, storeId) {
  const id = String(storeId ?? '');
  if (store === STORE_APPLE && APPLE_ADFREE_BY_ID.has(id)) return { product: getProduct(AD_FREE.id), basePlan: APPLE_ADFREE_BY_ID.get(id) };
  if (!STORE_PRODUCT_IDS[store]?.includes(id)) return null;
  return { product: getProduct(id), basePlan: null };
}
// The id to ask a store for: Ad-Free needs the plan on Apple (a product of its own), a base plan on Google (the same product).
export function storeIdFor(store, productId, basePlanId = null) {
  if (productId === AD_FREE.id && store === STORE_APPLE) return APPLE_ADFREE[basePlanId] ?? null;
  return getProduct(productId) ? productId : null;
}
export const storeType = (store, storeId) => { const hit = resolveStoreProduct(store, storeId); return hit?.product.kind === KIND.SUBSCRIPTION ? 'subs' : 'inapp'; };
