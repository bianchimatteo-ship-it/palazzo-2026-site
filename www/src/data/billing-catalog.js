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
  }),
  // The complete bundle: the avatar bundle above and Archivio Plus, nothing else (Ad-Free, the Pass, the funds and the chests stay apart). NOT yet created in the stores (`toCreate`, to be removed when the owner has created it): until a store returns it, no page offers it as buyable, and the web preview does not send anybody to the app for it.
  product({
    id: 'politicando_complete_bundle', kind: KIND.PERMANENT, toCreate: true, entitlement: 'wardrobe_presidential', entitlements: freeze(['wardrobe_presidential', 'accessories', 'archive_plus']),
    effect: freeze({ type: 'bundle', includes: freeze(['politicando_presidential_bundle', 'politicando_archive_plus']), manualLocal: 5 }),
    onRevoke: freeze({ deleteSaves: false, existingSavesReadable: true, blockNewSlotsBeyondFreeLimit: true })
  }),
  // The fifteen reactions of the Multiplayer (data/reactions.js, `pack`): pictures to send, no effect on a match. NOT yet created in the stores either.
  product({
    id: 'politicando_reactions_pack', kind: KIND.PERMANENT, toCreate: true, entitlement: 'reactions_pack',
    effect: freeze({ type: 'reactions', count: 15 })
  }),
  // THE PASS OF THE SEASON: one purchase = the Premium road of ONE season (31 days), bought again in the seasons after it. Google Play: a consumable (consumed once the Worker has written the right). App Store: a non-renewing
  // subscription. The right is a row of the season (worker-pass.js, pass_rights), never an entitlement that lasts. NOT yet created in the stores.
  product({ id: 'politicando_pass_premium', kind: KIND.CONSUMABLE, toCreate: true, effect: freeze({ type: 'pass', scope: 'season' }) }),
  // The two special modes (data/mode-access.js): permanent rights, each with its own product, and the two together. NOT yet created in the stores.
  product({ id: 'politicando_mode_monarchia', kind: KIND.PERMANENT, toCreate: true, entitlement: 'mode_monarchia', effect: freeze({ type: 'game-mode', modes: freeze(['monarchia']) }) }),
  product({ id: 'politicando_mode_crisi', kind: KIND.PERMANENT, toCreate: true, entitlement: 'mode_crisi', effect: freeze({ type: 'game-mode', modes: freeze(['crisi']) }) }),
  product({ id: 'politicando_modes_bundle', kind: KIND.PERMANENT, toCreate: true, entitlement: 'mode_monarchia', entitlements: freeze(['mode_monarchia', 'mode_crisi']), effect: freeze({ type: 'game-mode', modes: freeze(['monarchia', 'crisi']) }) }),
  // The Premium day of the wheel (data/wheel.js, worker-wheel.js): four more spins on the same day, once a day for each account. The same product from the shop and from the page of the prizes. NOT yet created in the stores.
  product({
    id: 'politicando_wheel_day', kind: KIND.CONSUMABLE, toCreate: true,
    effect: freeze({ type: 'wheel-day', spins: 4 })
  })
]);
// The entitlements a product grants (one, or several for the bundle).
export const entitlementsOfProduct = item => item ? freeze(item.entitlements ? [...item.entitlements] : item.entitlement ? [item.entitlement] : []) : freeze([]);

// NOBODY PAYS TWICE for the same right: for who already owns a part of a bundle, the products that give exactly what is missing (one when it exists, else one for each right). Null when nothing is owned, or everything.
export function missingInstead(item, has) {
  const keys = entitlementsOfProduct(item), missing = keys.filter(key => !has(key)); if (keys.length < 2 || !missing.length || missing.length === keys.length) return null;
  const exact = PRODUCTS.find(other => { const own = entitlementsOfProduct(other); return own.length === missing.length && own.every(key => missing.includes(key)); });
  return exact ? [exact.id] : missing.map(key => PRODUCTS.find(other => { const own = entitlementsOfProduct(other); return own.length === 1 && own[0] === key; })?.id).filter(Boolean);
}

// THE CHESTS OF THE SHOP: three consumables, one purchase = ONE chest in the deposit of the account (worker-billing.js writes it, worker-chests.js opens it), never funds. Known here (id, kind, effect) but kept apart from PRODUCTS.
//   argento        5.000 € of funds and two more prizes, one of them a Silver object still missing     tricolore  three resources in a declared range and one object     presidenziale  four resources in a declared range and two objects
// All three have a part left to chance. Decision of the owner (27/12/2026): they can be bought, and their odds are not shown around the game but only in the panel «Informazioni e probabilità» before the payment (ui/wheel-odds.js), told by the service
// for that account (worker-chest-quotes.js). WHAT OPENS THE SALE is not here: the products created in the stores (without a price from the store nothing can be bought) and the switch of the Worker, CHEST_SALES_ENABLED, closed unless it is "1"
// (docs/qa/casse-negozio.md says what is needed first). On the private TEST site they are tried without paying (CHEST_TEST_PURCHASES).
const chest = (kind, edition, draw) => product({ id: `politicando_chest_${kind}`, kind: KIND.CONSUMABLE, chest: kind, edition, draw, effect: freeze({ type: 'chest', chest: kind, edition }) });
export const CHEST_PRODUCTS = freeze([chest('argento', null, true), chest('tricolore', 'bandiera', true), chest('presidenziale', 'colle', true)]);
export const chestProduct = id => CHEST_PRODUCTS.find(item => item.id === id) ?? null;

// «COMPRA TUTTO»: one purchase, everything below, delivered all together or not at all (worker-bundle.js). Another product than `politicando_complete_bundle`, which stays what it is. Bought once; never offered to who already owns one of its
// permanent parts or the Pass of the season (nobody pays twice), nor outside the season whose Pass it holds. Its sale has a switch OF ITS OWN: opening it does not open the chests nor the modes one by one, and theirs do not open this one.
// The Worker refuses it unless MEGA_SALES_ENABLED is "1" (fail closed), and the shop does not offer it until then. On the private TEST site the whole delivery is tried without paying (MEGA_TEST_PURCHASES).
export const MEGA_PRODUCT = product({
  id: 'politicando_mega_bundle', kind: KIND.PERMANENT, toCreate: true, entitlement: 'wardrobe_presidential', entitlements: freeze(['wardrobe_presidential', 'accessories', 'reactions_pack', 'archive_plus', 'mode_monarchia', 'mode_crisi']),
  effect: freeze({ type: 'mega-bundle', pass: true, wheelDays: 1, funds: 100000, adFreeDays: 365, chests: freeze([freeze({ chest: 'argento', edition: null }), freeze({ chest: 'tricolore', edition: 'bandiera' }), freeze({ chest: 'presidenziale', edition: 'colle' })]) }),
  onRevoke: freeze({ deleteSaves: false, existingSavesReadable: true, blockNewSlotsBeyondFreeLimit: true })
});
const BY_ID = new Map([...PRODUCTS, ...CHEST_PRODUCTS, MEGA_PRODUCT].map(item => [item.id, item]));
export const PRODUCT_IDS = freeze(PRODUCTS.map(item => item.id));
export const FUNDS_PRODUCT_IDS = freeze(PRODUCTS.filter(item => item.effect.type === 'personal-funds').map(item => item.id));

// Does this product hold prizes left to chance? Then nobody pays for it without having seen their odds first (repositories/billing-service.js buy(), ui/wheel-odds.js discloseOdds).
export const hasRandomPrizes = item => ['chest', 'wheel-day', 'mega-bundle', 'pass'].includes(item?.effect?.type) || Boolean(item?.effect?.pass);
export const getProduct = id => BY_ID.get(String(id)) ?? null;
export const isKnownProduct = id => BY_ID.has(String(id));
export const productsOfKind = kind => PRODUCTS.filter(item => item.kind === kind);
export const PASS_PRODUCT_ID = 'politicando_pass_premium';
export const MODES_BUNDLE_ID = 'politicando_modes_bundle';
export const fundsAmount = id => { const item = getProduct(id); return item?.effect.type === 'personal-funds' ? item.effect.amount : 0; };
// The single id of a funds credit, derived from the hash of the purchase token (never the token itself): the same purchase always gives the same id, so the credit can be applied only once.
export const fundsLedgerId = purchaseTokenHash => {
  const hash = String(purchaseTokenHash ?? '');
  if (!/^[0-9a-f]{16,128}$/.test(hash)) throw new RangeError('invalid purchaseTokenHash');
  return `iap-funds-${hash}`;
};

// ---------- the ids of each store, mapped to the SAME logical products and entitlements ----------
// Google Play: the single purchases have the ids above and Ad-Free is ONE subscription (`politicando_adfree`) with four base plans. Apple: the single purchases have the SAME ids, while Ad-Free
// is FOUR subscription products of ONE group («Politicando Ad-Free», same level), each of which grants the one entitlement `adfree`. The price of every id is always read from its store.
export const APPLE_ADFREE = freeze({ weekly: 'politicando_adfree_weekly', monthly: 'politicando_adfree_monthly', 'six-months': 'politicando_adfree_six_months', yearly: 'politicando_adfree_yearly' });
export const APPLE_SUBSCRIPTION_GROUP = 'Politicando Ad-Free';
const ON_SALE = [...CHEST_PRODUCTS.map(item => item.id), MEGA_PRODUCT.id];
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
// The same, whether the product may be sold today or not: ONLY to recognise a purchase that was already made (a refund, a revoke, a restore), never to decide a sale.
export function knownStoreProduct(store, storeId) { const hit = resolveStoreProduct(store, storeId); if (hit) return hit; const item = getProduct(storeId); return item && (store !== STORE_APPLE || item.id !== AD_FREE.id) ? { product: item, basePlan: null } : null; }
// The id to ask a store for: Ad-Free needs the plan on Apple (a product of its own), a base plan on Google (the same product).
export function storeIdFor(store, productId, basePlanId = null) {
  if (productId === AD_FREE.id && store === STORE_APPLE) return APPLE_ADFREE[basePlanId] ?? null;
  return getProduct(productId) ? productId : null;
}
export const storeType = (store, storeId) => { const hit = resolveStoreProduct(store, storeId); return hit?.product.kind === KIND.SUBSCRIPTION ? 'subs' : 'inapp'; };
