// In-app purchase catalogue (Google Play Billing; the Apple store can reuse it later). The ONLY place where the products, their type and their effects are defined.
// Plain data and pure functions, no imports and no browser or Worker API: the game and the Cloudflare Worker can both import it.
//
// Prices are NOT here and must never be: the price shown to the player is always read from the store (Google Play ProductDetails). The catalogue says what a product IS and what it GIVES.
// Rules kept by the data below:
//   · purchases need a signed-in account (`requiresAccount`);
//   · a funds purchase carries a unique ledger id (fundsLedgerId) so that the credit is idempotent;
//   · permanent products and the subscription are entitlements; a refund or a revoke NEVER deletes existing saves (see `onRevoke` of archive_plus);
//   · wardrobe and accessories add ONLY new content: everything already in the editor stays free;
//   · nothing sold here gives an advantage in competitive multiplayer (`competitiveAdvantage` is false for every product).
export const STORE_GOOGLE = 'google';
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

export const PRODUCTS = freeze([
  product({
    id: AD_FREE.id, kind: KIND.SUBSCRIPTION, entitlement: AD_FREE.entitlement, basePlans: AD_FREE.basePlans,
    // Turns off the automatic ads (banner, interstitial). The voluntary rewarded videos stay available.
    effect: freeze({ type: 'ad-free', disables: freeze(['banner', 'interstitial']), keeps: freeze(['rewarded']) })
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
  })
]);

const BY_ID = new Map(PRODUCTS.map(item => [item.id, item]));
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
