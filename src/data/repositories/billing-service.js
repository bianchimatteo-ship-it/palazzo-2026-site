// The shop's engine for BOTH stores (Google Play Billing on Android, StoreKit 2 on iOS, through the same native plugin contract): products and LOCALIZED prices from the store, purchases, restore, delivery of the funds credit and the entitlements of the account.
// It never grants anything by itself: a purchase counts only after the Worker verified it with the store (worker-billing.js, worker-billing-apple.js). Prices are never written in the game: no price is shown for a product
// that the store did not return (the shop says «Disponibile prossimamente»). Both stores are reduced to the same model: the logical catalogue (billing-catalog.js) and the same entitlements; only the store ids differ
// (Apple sells Ad-Free as four products of one group, Google as one product with four base plans: here they become the same four plans).
// Funds, in order: (1) the Worker verifies the purchase and writes the credit in its ledger (`pending`); (2) the player chooses to apply it to the career that is open; (3) the credit is booked in the career
// and saved; (4) the Worker is told it was delivered; (5) ONLY THEN the purchase is consumed (so it can be bought again). An interruption at any point is safe: the id of the credit is kept in the
// save and on the device, the next attempt recognises it and goes on from the step it was at.
import { KIND, PRODUCT_IDS, getProduct, entitlementsOfProduct, missingInstead, AD_FREE, logicalBasePlan, STORE_APPLE, STORE_GOOGLE, hasRandomPrizes, resolveStoreProduct, storeProductIds, storeType } from '../billing-catalog.js?v=20261228-2';

const DELIVERY_KEY = 'politicando.funds-delivery.v1';
const readMap = () => { try { const value = JSON.parse(globalThis.localStorage?.getItem(DELIVERY_KEY) ?? 'null'); return value && typeof value === 'object' ? value : {}; } catch { return {}; } };
const writeMap = value => { try { globalThis.localStorage?.setItem(DELIVERY_KEY, JSON.stringify(value)); } catch { /* memory only */ } };
// The same formula as worker-billing.js (tokenHash): the id of a credit is derived from the purchase token without ever storing or sending the token for it.
export async function purchaseHash(token) {
  const bytes = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(`play|${token}`)));
  return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
export const ledgerIdOf = async token => `iap-funds-${await purchaseHash(token)}`;
// The id of the credit of a funds purchase, per store: Google from the purchase token, Apple from the transaction id (every consumable transaction is its own purchase). Same formulas as the Worker.
async function sha256Hex(text) { const bytes = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))); return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join(''); }
export const ledgerIdOfPurchase = async (item, store = STORE_GOOGLE) => (store === STORE_APPLE ? `iap-funds-${await sha256Hex(`apple|${item.transactionId}`)}` : ledgerIdOf(item.purchaseToken));

const MESSAGES = {
  login: 'Accedi o crea un account per acquistare: gli acquisti restano legati al tuo account.',
  soon: 'Disponibile prossimamente.',
  pending: 'Pagamento in attesa di conferma da Google Play. Non ti viene concesso nulla finché non è completato: lo vedrai qui appena confermato.',
  canceled: 'Acquisto annullato: nessun addebito.',
  noOdds: 'Non riusciamo a mostrarti le probabilità dei premi: lo store non è stato aperto e non hai pagato nulla. Riprova quando sei online.',
  unverified: 'Google Play ha registrato l’acquisto ma la verifica non è ancora riuscita. Riprova tra poco: non viene concesso nulla finché non è verificato e non perdi nulla.',
  failed: 'L’acquisto non è andato a buon fine.',
  restoreFailed: 'Ripristino non riuscito: non abbiamo avuto conferma dal server. Riprova tra poco: non perdi nulla.',
  restorePartial: 'Alcuni acquisti sono stati ripristinati, altri non ancora confermati dal server. Riprova tra poco.',
  busy: 'C’è già un acquisto in corso.',
  noCareer: 'Apri una carriera per ricevere i fondi: restano al sicuro nel tuo account finché non li accrediti.',
  delivered: 'Fondi accreditati al conto personale del tuo politico.',
  granted: 'Acquisto completato.'
};

// These two are not behind a sale switch of the server: a server that does not tell its switches («sales») is an older one that does not know them, and a payment made for them could not be verified.
const NEWER_THAN_OLD_SERVER = new Set(['politicando_complete_bundle', 'politicando_reactions_pack']);

export function createBillingService({ plugin, api, entitlements, store, account, native = true, storeName = STORE_GOOGLE, device = () => null, now = () => Date.now(), disclose = null }) {
  const apple = storeName === STORE_APPLE;
  const words = text => (apple ? text.replace('questo account Google Play', 'questo Apple ID').replace('Google Play', 'App Store') : text);
  const listeners = new Set();
  let state = { passSeason: null, native, store: storeName, appleAccountToken: null, loggedIn: false, loaded: false, loading: false, purchasesEnabled: false, sales: {}, serverSales: false, overviewRead: false, overviewFailed: false, accountRef: null, products: {}, unavailable: [], credits: [], deliveries: [], purchases: [], busy: null, message: null };
  const emit = () => { for (const fn of listeners) { try { fn(snapshot()); } catch { /* a view never breaks the service */ } } };
  const patch = next => { state = { ...state, ...next }; emit(); };
  const say = (kind, text) => patch({ message: text ? { kind, text: words(text), at: now() } : null });
  const snapshot = () => ({ ...state, entitlements: entitlements.snapshot().entitlements });
  const loggedIn = () => Boolean(account());

  // The store answers with ITS products; the game keeps the logical ones. On Apple the four Ad-Free products become the four plans (offers) of the one logical product, the offerToken being the App Store product id.
  // A price is valid only when the STORE returned a non-empty formatted (localized) string; a number alone, or nothing, is not a price. Nothing in the game fills the gap.
  const hasPrice = item => typeof item?.formattedPrice === 'string' && item.formattedPrice.trim().length > 0 && !(Number(item.priceMicros) <= 0);
  // A subscription plan is buyable only with its base plan, its offer token (Google Play) and a store price.
  const validOffer = offer => Boolean(offer?.basePlanId) && typeof offer.offerToken === 'string' && offer.offerToken.length > 0 && hasPrice(offer);
  function toLogical(items) {
    const out = {};
    const plans = [];
    for (const item of items ?? []) {
      const hit = resolveStoreProduct(storeName, item.id);
      if (!hit) continue;
      if (hit.product.kind !== KIND.SUBSCRIPTION && !hasPrice(item)) continue;   // a one-off product without a store price is not on sale
      if (hit.product.kind === KIND.SUBSCRIPTION && !apple) { const offers = (item.offers ?? []).map(offer => ({ ...offer, storeBasePlanId: offer?.basePlanId, basePlanId: logicalBasePlan(offer?.basePlanId) })).filter(validOffer).filter((offer, index, all) => !all.some((other, at) => at !== index && other.basePlanId === offer.basePlanId && other.storeBasePlanId !== other.basePlanId && offer.storeBasePlanId === offer.basePlanId)); if (!offers.length) continue; out[hit.product.id] = { ...item, offers }; continue; }
      if (apple && hit.basePlan && !hasPrice(item)) continue;
      if (apple && hit.basePlan) plans.push({ basePlanId: hit.basePlan, offerToken: item.id, formattedPrice: item.formattedPrice, priceMicros: item.priceMicros, currency: item.currency, billingPeriod: item.billingPeriod, autoRenewing: true });
      else out[hit.product.id] = item;
    }
    if (plans.length) out[AD_FREE.id] = { id: AD_FREE.id, type: 'subs', title: 'Ad-Free', description: '', offers: AD_FREE.basePlans.map(plan => plans.find(item => item.basePlanId === plan.id)).filter(Boolean) };
    return out;
  }
  async function loadProducts() {
    if (!native) return;
    const connected = await plugin.connect().catch(() => ({ ok: false }));
    if (!connected?.ok) { patch({ products: {}, unavailable: [...PRODUCT_IDS] }); return; }
    const out = await plugin.queryProducts({ products: storeProductIds(storeName).map(id => ({ id, type: storeType(storeName, id) })) }).catch(() => null);
    const products = toLogical(out?.products);
    patch({ products, unavailable: PRODUCT_IDS.filter(id => !products[id]) });
  }
  async function loadOverview() {
    if (!loggedIn()) { entitlements.clear(); patch({ loggedIn: false, passSeason: null, credits: [], deliveries: [], purchases: [], purchasesEnabled: false, sales: {}, serverSales: false, overviewRead: false, overviewFailed: false }); return false; }
    try {
      const overview = await api.billingOverview();
      entitlements.set(account().username, overview.entitlements, Date.now(), overview.items ?? null, overview.pass === true);
      patch({ loggedIn: true, purchasesEnabled: overview.purchasesEnabled === true, sales: overview.sales ?? {}, serverSales: Boolean(overview.sales), overviewRead: true, overviewFailed: false, accountRef: overview.accountRef ?? null, appleAccountToken: overview.appleAccountToken ?? null, passSeason: overview.passSeason ?? null, credits: overview.credits ?? [], deliveries: overview.deliveries ?? [], purchases: overview.purchases ?? [] });
      return true;
    } catch { patch({ loggedIn: true, overviewFailed: true }); return false; }   // offline: what is cached stays
  }
  async function refresh() {
    if (state.loading) return snapshot();
    patch({ loading: true });
    try { await Promise.all([loadOverview(), loadProducts()]); } finally { patch({ loading: false, loaded: true }); }
    return snapshot();
  }
  // The chests and «Compra tutto» have a switch of their own on the server: closed, or not told by an older server, nobody can pay for them (the Worker would refuse the purchase).
  const saleOn = product => (product.effect?.type === 'chest' ? state.sales.chests === true : product.effect?.type === 'mega-bundle' ? state.sales.mega === true : product.effect?.type === 'pass' ? state.sales.pass === true && state.passSeason?.state === 'in-corso' : product.effect?.type === 'game-mode' ? state.sales.modes === true : true);
  // Already owned: every right of a permanent product; for the Pass, the season running now (the next one can be bought when it opens).
  const ownedAlready = product => (product.effect?.type === 'pass' ? state.passSeason?.owned === true : product.kind === KIND.PERMANENT && entitlementsOfProduct(product).length > 0 && entitlementsOfProduct(product).every(key => entitlements.has(key)));
  // 'available' | 'soon' (not on sale: purchases closed on the server, no store, or a product Google Play did not return) | 'owned'
  function availability(id) {
    const product = getProduct(id);
    if (!product) return 'soon';
    if (ownedAlready(product)) return 'owned';
    if (missingInstead(product, key => entitlements.has(key))) return 'partial';
    if (!native || !state.purchasesEnabled || !saleOn(product) || !state.products[id] || (NEWER_THAN_OLD_SERVER.has(id) && !state.serverSales)) return 'soon';
    if (product.kind === KIND.SUBSCRIPTION) return (state.products[id].offers ?? []).some(validOffer) ? 'available' : 'soon';
    return hasPrice(state.products[id]) ? 'available' : 'soon';
  }

  // WHY a product can or cannot be bought, for the shop: 'owned' | 'web' (no native Billing: the web preview) | 'login' | 'closed' (purchases not active on the server) | 'soon' (Google Play does not return it) | 'available'.
  function reason(id) {
    const product = getProduct(id);
    if (!product) return 'soon';
    if (ownedAlready(product)) return 'owned';
    if (missingInstead(product, key => entitlements.has(key))) return 'partial';   // a part is already owned: the shop leads to what is missing, never to the whole again
    if (!native) return product.toCreate ? 'soon' : 'web';
    if (!loggedIn()) return 'login';
    // the server has never answered: not «sales closed», just not known yet
    if (state.overviewFailed && !state.overviewRead) return 'offline';
    if (!state.purchasesEnabled || !saleOn(product) || (NEWER_THAN_OLD_SERVER.has(id) && !state.serverSales)) return 'closed';
    return availability(id) === 'available' ? 'available' : 'soon';
  }

  // ---- verification, funds delivery ----
  const logical = item => resolveStoreProduct(storeName, item.productId)?.product ?? null;
  async function verifyPurchases(list) {
    let granted = 0, pending = 0, failed = 0, chest = null, wheel = null, pass = null;
    for (const item of list) {
      const product = logical(item);
      if (!product) continue;
      if (item.state === 'PENDING') { pending++; continue; }
      if (item.state !== 'PURCHASED') continue;
      try {
        const out = apple ? await api.billingVerify(item.productId, item.purchaseToken, STORE_APPLE, item.intent ?? null) : await api.billingVerify(item.productId, item.purchaseToken, null, item.intent ?? null);
        if (out.pending) pending++; else if (out.granted) {
          granted++;
          // a chest is consumed as soon as the Worker says it is in the deposit: the opening comes later, whenever the player wants
          if (product.effect?.type === 'chest') { chest = out.chest ?? null; if (chest) await plugin.consume(apple ? { transactionId: item.transactionId } : { purchaseToken: item.purchaseToken }).catch(() => null); }
          // the Pass: consumed (Google) / finished (Apple) as soon as the Worker has written the right of the season, so that it can be bought again in a later one
          else if (product.effect?.type === 'pass') { pass = out.pass ?? null; if (pass) await plugin.consume(apple ? { transactionId: item.transactionId } : { purchaseToken: item.purchaseToken }).catch(() => null); }
          else if (product.effect?.type === 'wheel-day') { wheel = out.wheel ?? null; if (wheel) await plugin.consume(apple ? { transactionId: item.transactionId } : { purchaseToken: item.purchaseToken }).catch(() => null); }   // in the account of the player: it can be bought again another day
          else if (product.kind !== KIND.CONSUMABLE) {
            // Google: a permanent product or subscription the server could not acknowledge — the app does it (within three days or Google Play refunds it).
            // Apple: the transaction is finished only NOW that the Worker has durably recorded the entitlement (a funds purchase is finished after its delivery).
            if (apple) await plugin.consume({ transactionId: item.transactionId }).catch(() => null);
            else if (out.acknowledged === false) await plugin.acknowledge({ purchaseToken: item.purchaseToken }).catch(() => null);
          }
        }
      } catch (error) { failed++; if (error?.status === 409) say('error', error.message); }
    }
    return { granted, pending, failed, chest, wheel, pass };
  }

  async function consumeDelivered(ledgerId) {
    if (!native) return false;
    const listed = await plugin.queryPurchases().catch(() => ({ purchases: [] }));
    for (const item of listed.purchases ?? []) {
      if (logical(item)?.kind !== KIND.CONSUMABLE || item.state !== 'PURCHASED') continue;
      if (await ledgerIdOfPurchase(item, storeName) === ledgerId) return Boolean((await plugin.consume(apple ? { transactionId: item.transactionId } : { purchaseToken: item.purchaseToken }).catch(() => null))?.ok);
    }
    return false;   // (Apple: a transaction already finished is not listed any more: the credit stays in the ledger of the account)
  }

  async function deliver(ledgerId) {
    const credit = state.credits.find(item => item.ledgerId === ledgerId);
    if (!credit) return { ok: false };
    const career = store.getState().career;
    const known = readMap()[ledgerId];
    if (!known && !career?.id) { say('warn', MESSAGES.noCareer); return { ok: false, reason: 'senza-carriera' }; }
    patch({ busy: ledgerId });
    try {
      let careerId = known ?? null;
      if (!careerId) {
        // the Worker says to WHICH career first (two devices never credit the same purchase twice); a Worker without the route answers 404: the credit goes on as before
        try { await api.billingReserve?.(ledgerId, career.id); }
        catch (error) { if (error?.status !== 404) { say(error?.status === 409 ? 'warn' : 'error', error?.status === 409 ? error.message : 'Il servizio non ha risposto: i fondi restano nel tuo account. Riprova quando sei online.'); if (error?.status === 409) await loadOverview().catch(() => null); return { ok: false, reason: error?.status === 409 ? 'claimed' : 'offline' }; } }
        const applied = await store.claimPurchasedFunds(ledgerId, credit.amount);
        if (!applied.ok && !store.purchasedFundsApplied(ledgerId)) { say('warn', applied.reason === 'senza-carriera' ? MESSAGES.noCareer : MESSAGES.failed); return { ok: false, reason: applied.reason }; }
        careerId = applied.careerId ?? career.id;
        writeMap({ ...readMap(), [ledgerId]: careerId });   // before the confirmation: if the app stops here the next attempt only confirms
      }
      try { await api.billingAck(ledgerId, careerId, device()); }
      catch { say('warn', 'Fondi accreditati alla carriera. La conferma al servizio non è arrivata: verrà ritentata alla prossima apertura, senza duplicare nulla.'); await refresh(); return { ok: true, confirmed: false }; }
      await consumeDelivered(ledgerId);
      await loadOverview();
      say('ok', MESSAGES.delivered);
      return { ok: true, confirmed: true };
    } finally { patch({ busy: null }); }
  }

  // ---- purchase ----
  async function buy(id, offerToken = null) {
    const product = getProduct(id);
    if (!product) return { ok: false };
    if (!loggedIn()) { say('warn', MESSAGES.login); return { ok: false, needLogin: true }; }
    if (state.busy) { say('warn', MESSAGES.busy); return { ok: false }; }
    if (availability(id) === 'owned') { say('warn', 'Possiedi già questo prodotto: non c’è nulla da pagare.'); return { ok: false, owned: true }; }
    if (availability(id) === 'partial') { say('warn', 'Possiedi già una parte di questo pacchetto: ti basta quello che manca.'); return { ok: false, partial: true }; }
    if (availability(id) !== 'available') { say('warn', MESSAGES.soon); return { ok: false, soon: true }; }
    const storeId = apple ? (id === AD_FREE.id ? offerToken : id) : id;   // (Apple: the offer of Ad-Free IS the id of the App Store product)
    if (!storeId) { say('warn', MESSAGES.soon); return { ok: false, soon: true }; }
    if (!apple && product.kind === KIND.SUBSCRIPTION && !(state.products[id]?.offers ?? []).some(offer => validOffer(offer) && offer.offerToken === offerToken)) { say('warn', MESSAGES.soon); return { ok: false, soon: true }; }   // Google Play: plan, offer token and price must all come from the store
    patch({ busy: id }); say('info', null);
    try {
      // the odds of the random prizes come before EVERY payment and next to it: here, in the one function that opens the store, so that no button, retry or double tap can go around them. No panel, or no answer: no store
      let intent = null;
      if (hasRandomPrizes(product)) {
        const seen = disclose ? await Promise.resolve(disclose(product, { price: state.products[id]?.formattedPrice ?? null })).catch(() => null) : null;
        if (seen !== true && !(typeof seen === 'string' && seen)) { if (seen !== false) say('warn', MESSAGES.noOdds); return { ok: false, canceled: seen === false, undisclosed: true }; }
        if (typeof seen === 'string') intent = seen;
      }
      const result = await plugin.purchase({ productId: storeId, type: storeType(storeName, storeId), offerToken: apple ? undefined : offerToken ?? undefined, accountRef: (apple ? state.appleAccountToken : state.accountRef) ?? '' });
      if (result.state === 'CANCELED') { say('info', MESSAGES.canceled); return { ok: false, canceled: true }; }
      if (result.state === 'PENDING') { say('warn', MESSAGES.pending); return { ok: false, pending: true }; }
      if (result.state !== 'PURCHASED') { say('error', result.code === 'already-owned' ? 'Possiedi già questo prodotto: usa «Ripristina acquisti».' : MESSAGES.failed); return { ok: false }; }
      const verified = await verifyPurchases((result.purchases ?? []).filter(item => item.productId === storeId).map(item => (intent ? { ...item, intent } : item)));
      await loadOverview();
      if (verified.pending) { say('warn', MESSAGES.pending); return { ok: false, pending: true }; }
      if (!verified.granted) { say('warn', MESSAGES.unverified); return { ok: false, unverified: true }; }
      if (product.effect?.type === 'chest') { say('ok', 'Acquisto verificato: la cassa è nel tuo Deposito premi.'); return { ok: true, chest: verified.chest }; }
      if (product.effect?.type === 'wheel-day') { say('ok', verified.wheel?.state === 'attivo' ? 'Acquisto verificato: hai quattro giri Premium fino a mezzanotte.' : 'Acquisto verificato: la giornata Premium è nella pagina della ruota. Attivala quando vuoi.'); return { ok: true, wheel: verified.wheel }; }
      if (product.effect?.type === 'pass') { say('ok', 'Acquisto verificato: il Pass Premium di questa stagione è attivo.'); return { ok: true, pass: verified.pass }; }
      if (product.effect?.type === 'mega-bundle') { say('ok', 'Acquisto verificato: tutti i contenuti sono nel tuo account.'); return { ok: true, bundle: true }; }
      say('ok', product.kind === KIND.CONSUMABLE ? 'Acquisto verificato. Scegli quando accreditare i fondi alla tua carriera.' : MESSAGES.granted);
      return { ok: true };
    } catch { say('error', MESSAGES.failed); return { ok: false }; }
    finally { patch({ busy: null }); }
  }

  // The purchases the store still lists for the account, sent to the Worker (idempotent): at start, after a sign-in, from «Ripristina acquisti». On Apple the entitlements are refreshed first (AppStore.sync) —
  // only from the button: it may ask the player for the Apple ID password.
  async function restore({ quiet = false } = {}) {
    if (!native || !loggedIn()) return { ok: false };
    if (!quiet) patch({ busy: 'restore' });
    let restored = 0, failed = 0;
    try {
      const connected = await plugin.connect().catch(() => ({ ok: false }));
      if (!connected?.ok) { if (!quiet) say('warn', MESSAGES.soon); return { ok: false }; }
      if (apple && !quiet) await plugin.sync?.().catch(() => null);
      const queried = await plugin.queryPurchases().catch(() => null);
      if (!queried) { if (!quiet) say('error', MESSAGES.restoreFailed); return { ok: false }; }   // the store could not be read: never «nothing to restore»
      const listed = queried.purchases ?? [];
      const sendable = listed.filter(item => logical(item) && item.state === 'PURCHASED');
      if (sendable.length) {
        const wire = item => (apple ? { store: STORE_APPLE, productId: item.productId, signedTransaction: item.purchaseToken } : { productId: item.productId, purchaseToken: item.purchaseToken });
        const out = await api.billingRestore(sendable.map(wire)).catch(() => null);
        // «Restored» only on the Worker's confirmation, purchase by purchase: no answer, an answer without a result for a purchase, or a refused one is not a success
        const confirmed = sendable.map((_, index) => { const r = out?.results?.[index]; return Boolean(out?.ok) && r?.http === 200 && !['owned-by-other', 'account-mismatch', 'pending', 'invalid', 'error'].includes(r.status); });
        restored = confirmed.filter(Boolean).length; failed = sendable.length - restored;
        for (const [index, item] of sendable.entries()) {
          const result = out?.results?.[index];
          const kind = logical(item).kind;
          // a funds purchase whose credit was already delivered (the app stopped before consuming it): it is consumed now; on Apple a permanent purchase the Worker granted is finished
          if (kind === KIND.CONSUMABLE && (result?.credit?.state === 'delivered' || result?.chest || result?.wheel || result?.pass)) await plugin.consume(apple ? { transactionId: item.transactionId } : { purchaseToken: item.purchaseToken }).catch(() => null);
          else if (apple && kind !== KIND.CONSUMABLE && result?.status === 'granted') await plugin.consume({ transactionId: item.transactionId }).catch(() => null);
        }
      }
      await loadOverview();
      if (failed > 0) { if (!quiet) say(restored > 0 ? 'warn' : 'error', restored > 0 ? MESSAGES.restorePartial : MESSAGES.restoreFailed); return { ok: false, partial: restored > 0, restored, failed }; }
      if (!quiet) say('ok', sendable.length ? 'Acquisti ripristinati.' : 'Nessun acquisto da ripristinare su questo account Google Play.');
      return { ok: true };
    } finally { if (!quiet) patch({ busy: null }); }
  }

  // Purchases the store reports OUTSIDE a purchase flow (StoreKit Transaction.updates: Ask to Buy approved later, renewal, another device). They go through the same verification as a purchase,
  // once per transaction (the Worker is idempotent anyway): the ones already seen, and every event while buy()/restore() is working, are skipped.
  let listening = false;
  const seenUpdates = new Set();
  async function onPurchasesUpdated(event) {
    if (!native || !loggedIn() || event?.state === 'CANCELED') return { ok: false, skipped: true };
    const key = item => item.transactionId ?? item.purchaseToken;
    const fresh = (event?.purchases ?? []).filter(item => item?.state === 'PURCHASED' && logical(item) && !seenUpdates.has(key(item)));
    if (!fresh.length || state.busy) return { ok: false, skipped: true };   // busy: buy()/restore() verifies the same purchases itself
    for (const item of fresh) seenUpdates.add(key(item));
    const verified = await verifyPurchases(fresh);
    if (verified.failed > 0) for (const item of fresh) seenUpdates.delete(key(item));   // not confirmed: a later event or the restore tries again
    await loadOverview();
    if (verified.granted) say('ok', MESSAGES.granted);
    return { ok: verified.failed === 0, ...verified };
  }

  // A restored career that does not hold a credit the Worker delivered to it gets it back (never twice: the id is kept in the career).
  async function reconcileCareer() {
    const career = store.getState().career;
    if (!career?.id || !store.getState().game) return 0;
    let applied = 0;
    for (const item of state.deliveries) {
      if (item.careerId !== career.id || store.purchasedFundsApplied(item.ledgerId)) continue;
      const out = await store.claimPurchasedFunds(item.ledgerId, item.amount, { force: true });
      if (out.ok) applied++;
    }
    return applied;
  }

  return {
    snapshot, refresh, availability, reason, buy, restore, deliver, reconcileCareer,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    manageSubscription: () => plugin.openSubscriptions({ productId: AD_FREE.id }).catch(() => ({ ok: false })),
    dismissMessage: () => say('info', null),
    async start() {
      if (native && !listening && typeof plugin.addListener === 'function') { listening = true; try { await plugin.addListener('purchasesUpdated', onPurchasesUpdated); } catch { listening = false; } }
      await refresh(); if (loggedIn()) { await restore({ quiet: true }); await reconcileCareer(); } return snapshot();
    },
    onPurchasesUpdated,
    MESSAGES
  };
}
