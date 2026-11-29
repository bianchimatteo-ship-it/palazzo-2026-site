// The shop's engine: products and LOCALIZED prices from Google Play (through the native plugin), purchases, restore, delivery of the funds credit and the entitlements of the account.
// It never grants anything by itself: a purchase counts only after the Worker verified it with Google Play (worker-billing.js). Prices are never written in the game: no price is shown for a product
// that Google Play did not return (the shop says «Disponibile prossimamente»).
// Funds, in order: (1) the Worker verifies the purchase and writes the credit in its ledger (`pending`); (2) the player chooses to apply it to the career that is open; (3) the credit is booked in the career
// and saved; (4) the Worker is told it was delivered; (5) ONLY THEN the purchase is consumed (so it can be bought again). An interruption at any point is safe: the id of the credit is kept in the
// save and on the device, the next attempt recognises it and goes on from the step it was at.
import { PRODUCTS, KIND, PRODUCT_IDS, getProduct, AD_FREE } from '../billing-catalog.js?v=20261126-3';

const DELIVERY_KEY = 'politicando.funds-delivery.v1';
const typeOf = product => (product.kind === KIND.SUBSCRIPTION ? 'subs' : 'inapp');
const readMap = () => { try { const value = JSON.parse(globalThis.localStorage?.getItem(DELIVERY_KEY) ?? 'null'); return value && typeof value === 'object' ? value : {}; } catch { return {}; } };
const writeMap = value => { try { globalThis.localStorage?.setItem(DELIVERY_KEY, JSON.stringify(value)); } catch { /* memory only */ } };
// The same formula as worker-billing.js (tokenHash): the id of a credit is derived from the purchase token without ever storing or sending the token for it.
export async function purchaseHash(token) {
  const bytes = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(`play|${token}`)));
  return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
export const ledgerIdOf = async token => `iap-funds-${await purchaseHash(token)}`;

const MESSAGES = {
  login: 'Accedi o crea un account per acquistare: gli acquisti restano legati al tuo account.',
  soon: 'Disponibile prossimamente.',
  pending: 'Pagamento in attesa di conferma da Google Play. Non ti viene concesso nulla finché non è completato: lo vedrai qui appena confermato.',
  canceled: 'Acquisto annullato: nessun addebito.',
  unverified: 'Google Play ha registrato l’acquisto ma la verifica non è ancora riuscita. Riprova tra poco: non viene concesso nulla finché non è verificato e non perdi nulla.',
  failed: 'L’acquisto non è andato a buon fine.',
  busy: 'C’è già un acquisto in corso.',
  noCareer: 'Apri una carriera per ricevere i fondi: restano al sicuro nel tuo account finché non li accrediti.',
  delivered: 'Fondi accreditati al conto personale del tuo politico.',
  granted: 'Acquisto completato.'
};

export function createBillingService({ plugin, api, entitlements, store, account, native = true, device = () => null, now = () => Date.now() }) {
  const listeners = new Set();
  let state = { native, loggedIn: false, loaded: false, loading: false, purchasesEnabled: false, accountRef: null, products: {}, unavailable: [], credits: [], deliveries: [], purchases: [], busy: null, message: null };
  const emit = () => { for (const fn of listeners) { try { fn(snapshot()); } catch { /* a view never breaks the service */ } } };
  const patch = next => { state = { ...state, ...next }; emit(); };
  const say = (kind, text) => patch({ message: text ? { kind, text, at: now() } : null });
  const snapshot = () => ({ ...state, entitlements: entitlements.snapshot().entitlements });
  const loggedIn = () => Boolean(account());

  async function loadProducts() {
    if (!native) return;
    const connected = await plugin.connect().catch(() => ({ ok: false }));
    if (!connected?.ok) { patch({ products: {}, unavailable: [...PRODUCT_IDS] }); return; }
    const out = await plugin.queryProducts({ products: PRODUCTS.map(item => ({ id: item.id, type: typeOf(item) })) }).catch(() => null);
    patch({ products: Object.fromEntries((out?.products ?? []).map(item => [item.id, item])), unavailable: out?.unavailable ?? [...PRODUCT_IDS] });
  }
  async function loadOverview() {
    if (!loggedIn()) { entitlements.clear(); patch({ loggedIn: false, credits: [], deliveries: [], purchases: [], purchasesEnabled: false }); return false; }
    try {
      const overview = await api.billingOverview();
      entitlements.set(account().username, overview.entitlements);
      patch({ loggedIn: true, purchasesEnabled: overview.purchasesEnabled === true, accountRef: overview.accountRef ?? null, credits: overview.credits ?? [], deliveries: overview.deliveries ?? [], purchases: overview.purchases ?? [] });
      return true;
    } catch { patch({ loggedIn: true }); return false; }   // offline: what is cached stays
  }
  async function refresh() {
    if (state.loading) return snapshot();
    patch({ loading: true });
    try { await Promise.all([loadOverview(), loadProducts()]); } finally { patch({ loading: false, loaded: true }); }
    return snapshot();
  }
  // 'available' | 'soon' (not on sale: purchases closed on the server, no store, or a product Google Play did not return) | 'owned'
  function availability(id) {
    const product = getProduct(id);
    if (!product) return 'soon';
    if (product.kind === KIND.PERMANENT && entitlements.has(product.entitlement)) return 'owned';
    if (!native || !state.purchasesEnabled || !state.products[id]) return 'soon';
    if (product.kind === KIND.SUBSCRIPTION && !(state.products[id].offers ?? []).length) return 'soon';
    return 'available';
  }

  // WHY a product can or cannot be bought, for the shop: 'owned' | 'web' (no native Billing: the web preview) | 'login' | 'closed' (purchases not active on the server) | 'soon' (Google Play does not return it) | 'available'.
  function reason(id) {
    const product = getProduct(id);
    if (!product) return 'soon';
    if (product.kind === KIND.PERMANENT && entitlements.has(product.entitlement)) return 'owned';
    if (!native) return 'web';
    if (!loggedIn()) return 'login';
    if (!state.purchasesEnabled) return 'closed';
    return availability(id) === 'available' ? 'available' : 'soon';
  }

  // ---- verification, funds delivery ----
  async function verifyPurchases(list) {
    let granted = 0, pending = 0, failed = 0;
    for (const item of list) {
      if (!getProduct(item.productId)) continue;
      if (item.state === 'PENDING') { pending++; continue; }
      if (item.state !== 'PURCHASED') continue;
      try {
        const out = await api.billingVerify(item.productId, item.purchaseToken);
        if (out.pending) pending++; else if (out.granted) {
          granted++;
          // a permanent product or subscription the server could not acknowledge: the app does it (within three days or Google Play refunds it)
          if (out.acknowledged === false && getProduct(item.productId).kind !== KIND.CONSUMABLE) await plugin.acknowledge({ purchaseToken: item.purchaseToken }).catch(() => null);
        }
      } catch (error) { failed++; if (error?.status === 409) say('error', error.message); }
    }
    return { granted, pending, failed };
  }

  async function consumeDelivered(ledgerId) {
    if (!native) return false;
    const listed = await plugin.queryPurchases().catch(() => ({ purchases: [] }));
    for (const item of listed.purchases ?? []) {
      if (getProduct(item.productId)?.kind !== KIND.CONSUMABLE || item.state !== 'PURCHASED') continue;
      if (await ledgerIdOf(item.purchaseToken) === ledgerId) return Boolean((await plugin.consume({ purchaseToken: item.purchaseToken }).catch(() => null))?.ok);
    }
    return false;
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
    if (availability(id) !== 'available') { say('warn', MESSAGES.soon); return { ok: false, soon: true }; }
    patch({ busy: id }); say('info', null);
    try {
      const result = await plugin.purchase({ productId: id, type: typeOf(product), offerToken: offerToken ?? undefined, accountRef: state.accountRef ?? '' });
      if (result.state === 'CANCELED') { say('info', MESSAGES.canceled); return { ok: false, canceled: true }; }
      if (result.state === 'PENDING') { say('warn', MESSAGES.pending); return { ok: false, pending: true }; }
      if (result.state !== 'PURCHASED') { say('error', result.code === 'already-owned' ? 'Possiedi già questo prodotto: usa «Ripristina acquisti».' : MESSAGES.failed); return { ok: false }; }
      const verified = await verifyPurchases((result.purchases ?? []).filter(item => item.productId === id));
      await loadOverview();
      if (verified.pending) { say('warn', MESSAGES.pending); return { ok: false, pending: true }; }
      if (!verified.granted) { say('warn', MESSAGES.unverified); return { ok: false, unverified: true }; }
      say('ok', product.kind === KIND.CONSUMABLE ? 'Acquisto verificato. Scegli quando accreditare i fondi alla tua carriera.' : MESSAGES.granted);
      return { ok: true };
    } catch { say('error', MESSAGES.failed); return { ok: false }; }
    finally { patch({ busy: null }); }
  }

  // The purchases Google Play still lists for the account, sent to the Worker (idempotent): at start, after a sign-in, from «Ripristina acquisti».
  async function restore({ quiet = false } = {}) {
    if (!native || !loggedIn()) return { ok: false };
    if (!quiet) patch({ busy: 'restore' });
    try {
      const connected = await plugin.connect().catch(() => ({ ok: false }));
      if (!connected?.ok) { if (!quiet) say('warn', MESSAGES.soon); return { ok: false }; }
      const listed = (await plugin.queryPurchases().catch(() => ({ purchases: [] }))).purchases ?? [];
      const sendable = listed.filter(item => getProduct(item.productId) && item.state === 'PURCHASED');
      if (sendable.length) {
        const out = await api.billingRestore(sendable.map(({ productId, purchaseToken }) => ({ productId, purchaseToken }))).catch(() => null);
        // a funds purchase whose credit was already delivered (the app stopped before consuming it): it is consumed now
        for (const [index, item] of sendable.entries()) if (getProduct(item.productId).kind === KIND.CONSUMABLE && out?.results?.[index]?.credit?.state === 'delivered') await plugin.consume({ purchaseToken: item.purchaseToken }).catch(() => null);
      }
      await loadOverview();
      if (!quiet) say('ok', sendable.length ? 'Acquisti ripristinati.' : 'Nessun acquisto da ripristinare su questo account Google Play.');
      return { ok: true };
    } finally { if (!quiet) patch({ busy: null }); }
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
    async start() { await refresh(); if (loggedIn()) { await restore({ quiet: true }); await reconcileCareer(); } return snapshot(); },
    MESSAGES
  };
}
