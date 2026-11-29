// The shop («Negozio») and the Ad-Free offer: pure rendering from a snapshot of the billing service (data/repositories/billing-service.js). Prices are the ones Google Play returned (formattedPrice, localized):
// none is written here, and a product Google Play did not return shows «Disponibile prossimamente» with the button disabled. Nothing is invented: no discount, no previous price, no timer.
import { AD_FREE, KIND, PRODUCTS, getProduct } from '../data/billing-catalog.js?v=20261126-3';
import { PREMIUM_LABELS, PREMIUM_OPTIONS, DEFAULT_AVATAR } from '../core/avatar.js?v=20261126-3';
import { avatarSvg } from './avatar-svg.js?v=20261126-3';
import { glyph } from './visuals.js?v=20261126-3';
import { esc } from './charts.js?v=20261126-3';

export const SHOP_TABS = Object.freeze([['adfree', 'Ad-Free', 'shield'], ['fondi', 'Fondi', 'wallet'], ['archivio', 'Archivio', 'book'], ['personalizzazione', 'Personalizzazione', 'user'], ['acquisti', 'I miei acquisti', 'trophy']]);
// the product recommended in each category (a choice of the game, not a claim about savings)
export const RECOMMENDED = Object.freeze({ adfree: 'six-months', fondi: 'politicando_funds_40000', archivio: 'politicando_archive_plus', personalizzazione: 'politicando_wardrobe_presidential' });
const PLAN_FINE = Object.freeze({ weekly: 'Rinnovo automatico ogni settimana. Annulli quando vuoi da Google Play.', monthly: 'Rinnovo automatico ogni mese. Annulli quando vuoi da Google Play.', 'six-months': 'Rinnovo automatico ogni 6 mesi. Annulli quando vuoi da Google Play.', yearly: 'Rinnovo automatico ogni anno. Annulli quando vuoi da Google Play.' });
const PLAN_TEXT = Object.freeze({ weekly: ['Settimanale', 'ogni settimana'], monthly: ['Mensile', 'ogni mese'], 'six-months': ['Semestrale', 'ogni 6 mesi'], yearly: ['Annuale', 'ogni anno'] });
const euro = value => `${String(Math.round(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`;
const dateText = ms => Number.isFinite(ms) ? new Intl.DateTimeFormat(/^en/i.test(globalThis.document?.documentElement?.lang ?? '') ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms)) : '';
const badge = '<span class="shop-badge" aria-label="Consigliato">CONSIGLIATO</span>';
const SAMPLE = { ...DEFAULT_AVATAR, face: 'maschile', skin: 'chiara', hair: 'castano', jacket: 'blu' };

const buyButton = (id, state, { offer = null, label = 'Acquista', price = '' } = {}) => state === 'owned'
  ? '<span class="shop-owned">✓ Già tuo</span>'
  : state === 'soon'
    ? '<button type="button" class="shop-buy" disabled aria-disabled="true">Disponibile prossimamente</button>'
    : `<button type="button" class="shop-buy" data-shop-buy="${esc(id)}"${offer ? ` data-shop-offer="${esc(offer)}"` : ''}>${esc(label)}${price ? ` · ${esc(price)}` : ''}</button>`;

function adFreeSection(snap, service) {
  const product = snap.products[AD_FREE.id];
  const owned = snap.entitlements?.adfree?.active;
  const plans = AD_FREE.basePlans.map(plan => {
    const offer = (product?.offers ?? []).find(item => item.basePlanId === plan.id) ?? null;
    const state = !offer ? 'soon' : service.availability(AD_FREE.id);
    const [name, every] = PLAN_TEXT[plan.id];
    const recommended = RECOMMENDED.adfree === plan.id;
    return `<article class="shop-card shop-plan${recommended ? ' is-recommended' : ''}" data-shop-plan="${plan.id}">${recommended ? badge : ''}
      <h3>${name}</h3><p class="shop-price">${offer ? esc(offer.formattedPrice) : '<span class="shop-na">—</span>'}<small>${esc(every)}</small></p>
      <p class="shop-fine">${esc(PLAN_FINE[plan.id])}</p>
      ${buyButton(AD_FREE.id, state === 'owned' ? 'soon' : state, { offer: offer?.offerToken ?? null, label: owned ? 'Cambia piano' : 'Scegli' })}</article>`;
  }).join('');
  return `<section class="shop-section" aria-labelledby="shop-adfree-h"><div class="shop-hero-card"><span class="shop-crown">${glyph('shield', 30)}</span><div><h3 id="shop-adfree-h">Ad-Free</h3><p>Gioca senza banner e senza interstitial. I video con premio restano disponibili, a tua scelta, per i bonus e i fondi.</p>
    <ul class="shop-list"><li>Niente banner durante la partita</li><li>Niente annunci a schermo intero tra una settimana e l’altra</li><li>Video con premio sempre facoltativi</li><li>Vale su tutti i tuoi dispositivi Android con lo stesso account</li></ul></div></div>
    ${owned ? `<p class="shop-status">${snap.entitlements.adfree.expiresAt ? `<span>Ad-Free attivo fino al ${esc(dateText(snap.entitlements.adfree.expiresAt))}.</span>` : '<span>Ad-Free attivo.</span>'} <button type="button" class="shop-link" data-shop-manage>Gestisci l’abbonamento</button></p>` : ''}
    <div class="shop-grid shop-plans">${plans}</div></section>`;
}

function fundsSection(snap, service, careerLabel) {
  const credits = (snap.credits ?? []).map(credit => `<div class="shop-credit"><div><strong>${euro(credit.amount)}</strong> <span>da accreditare</span></div><button type="button" class="shop-buy" data-shop-deliver="${esc(credit.ledgerId)}"${snap.busy === credit.ledgerId ? ' disabled aria-busy="true"' : ''}>${careerLabel ? `Accredita a ${esc(careerLabel)}` : 'Apri una carriera per accreditare'}</button></div>`).join('');
  const cards = PRODUCTS.filter(item => item.kind === KIND.CONSUMABLE).map(item => {
    const details = snap.products[item.id];
    const state = service.availability(item.id);
    const recommended = RECOMMENDED.fondi === item.id;
    return `<article class="shop-card shop-fund${recommended ? ' is-recommended' : ''}" data-shop-product="${item.id}">${recommended ? badge : ''}
      <span class="shop-fund-ico">${glyph('wallet', 26)}</span><h3 class="shop-amount">${euro(item.effect.amount)}</h3><p class="shop-sub">Fondi personali</p>
      <p class="shop-price">${details?.formattedPrice ? esc(details.formattedPrice) : '<span class="shop-na">—</span>'}</p>
      ${buyButton(item.id, state)}</article>`;
  }).join('');
  return `<section class="shop-section" aria-labelledby="shop-funds-h"><h3 id="shop-funds-h" class="shop-h">Fondi personali</h3><p class="shop-lead">Vanno al conto personale del tuo politico, non scadono e puoi trasferirli alla tesoreria del partito con le funzioni già presenti. Dopo l’acquisto scegli tu a quale carriera accreditarli.</p>${credits}<div class="shop-grid shop-funds">${cards}</div></section>`;
}

function archiveSection(snap, service) {
  const item = getProduct('politicando_archive_plus');
  const details = snap.products[item.id];
  const state = service.availability(item.id);
  return `<section class="shop-section" aria-labelledby="shop-arch-h"><article class="shop-card shop-wide is-recommended">${badge}
    <h3 id="shop-arch-h">Archivio Plus</h3><p class="shop-lead">+5 slot di salvataggio manuali sul dispositivo: da 5 a 10 partite tue da conservare. Le copie automatiche del gioco restano com’erano.</p>
    <ul class="shop-list"><li>5 slot manuali gratuiti → 10 con Archivio Plus</li><li>Se un giorno l’acquisto fosse rimborsato, i tuoi salvataggi restano tutti e consultabili: si blocca soltanto la creazione di nuovi slot oltre i 5 gratuiti</li></ul>
    <p class="shop-price">${details?.formattedPrice ? esc(details.formattedPrice) : '<span class="shop-na">—</span>'}<small>una tantum</small></p>${buyButton(item.id, state)}</article></section>`;
}

function personalizationSection(snap, service) {
  const block = (id, field, title, text) => {
    const item = getProduct(id), details = snap.products[id], state = service.availability(id), recommended = RECOMMENDED.personalizzazione === id;
    const previews = PREMIUM_OPTIONS[field].filter(option => option.id !== 'nessuno').map(option => `<figure class="shop-preview">${avatarSvg({ ...SAMPLE, [field]: option.id }, { size: 92, label: '', focus: true, preview: true, crop: '12 34 96 90' })}<figcaption>${esc(option.label)}</figcaption></figure>`).join('');
    return `<article class="shop-card shop-wide${recommended ? ' is-recommended' : ''}">${recommended ? badge : ''}<h3>${esc(title)}</h3><p class="shop-lead">${esc(text)}</p><div class="shop-previews">${previews}</div>
      <p class="shop-price">${details?.formattedPrice ? esc(details.formattedPrice) : '<span class="shop-na">—</span>'}<small>una tantum</small></p>${buyButton(item.id, state)}</article>`;
  };
  return `<section class="shop-section" aria-label="Personalizzazione"><p class="shop-lead">Contenuti nuovi per il tuo avatar. Tutte le personalizzazioni che già conosci restano gratuite.</p>
    ${block('politicando_wardrobe_presidential', 'outfit', PREMIUM_LABELS.outfit, 'Completi e abiti istituzionali: doppiopetto, gessato, abito presidenziale, tight di cerimonia e giacca con fascia tricolore.')}
    ${block('politicando_accessories', 'accessory', PREMIUM_LABELS.accessory, 'Spille, medaglie, cravatte e pochette per completare il tuo stile.')}</section>`;
}

// «Attivo · piano semestrale · si rinnova il 5 maggio 2027»: one phrase for each combination, so that it can be translated as a whole
const adDetail = (ad, sub) => { const plan = sub?.basePlan && PLAN_TEXT[sub.basePlan] ? PLAN_TEXT[sub.basePlan][0].toLowerCase() : null; const date = ad.expiresAt ? dateText(ad.expiresAt) : null; const renews = Boolean(sub?.autoRenewing);
  return plan ? (date ? `Attivo · piano ${plan} · ${renews ? 'si rinnova il' : 'fino al'} ${date}` : `Attivo · piano ${plan}`) : (date ? `Attivo · ${renews ? 'si rinnova il' : 'fino al'} ${date}` : 'Attivo'); };
function purchasesSection(snap) {
  const e = snap.entitlements ?? {};
  const row = (ok, title, text) => `<li class="${ok ? 'is-on' : ''}"><span>${ok ? '✓' : '·'}</span><div><strong>${esc(title)}</strong><small>${esc(text)}</small></div></li>`;
  const ad = e.adfree;
  const sub = (snap.purchases ?? []).find(item => item.productId === AD_FREE.id && item.state === 'PURCHASED');
  const bought = (snap.purchases ?? []).filter(item => item.kind === KIND.CONSUMABLE && item.state === 'PURCHASED').length;
  return `<section class="shop-section" aria-labelledby="shop-mine-h"><h3 id="shop-mine-h" class="shop-h">I miei acquisti</h3><ul class="shop-owned-list">
    ${row(Boolean(ad?.active), 'Ad-Free', ad?.active ? adDetail(ad, sub) : 'Non attivo')}
    ${row(Boolean(e.archive_plus?.active), 'Archivio Plus', e.archive_plus?.active ? '10 slot manuali' : 'Non acquistato')}
    ${row(Boolean(e.wardrobe_presidential?.active), 'Guardaroba Presidenziale', e.wardrobe_presidential?.active ? 'Completi sbloccati nell’editor dell’avatar' : 'Non acquistato')}
    ${row(Boolean(e.accessories?.active), 'Accessori Politici', e.accessories?.active ? 'Accessori sbloccati nell’editor dell’avatar' : 'Non acquistato')}
    ${row(bought > 0, 'Pacchetti di fondi', bought ? (bought === 1 ? '1 acquisto registrato' : `${bought} acquisti registrati`) : 'Nessun acquisto')}</ul>
    <div class="shop-actions"><button type="button" class="shop-buy ghost" data-shop-restore>Ripristina acquisti</button>${ad?.active ? '<button type="button" class="shop-buy ghost" data-shop-manage>Gestisci l’abbonamento</button>' : ''}</div>
    <p class="shop-fine">Gli acquisti sono legati al tuo account e vengono verificati con Google Play.</p></section>`;
}

// `view`: { tab, careerLabel }. Returns the inside of the overlay.
export function renderShop(snap, service, view = {}) {
  const tab = SHOP_TABS.some(([id]) => id === view.tab) ? view.tab : 'adfree';
  const body = { adfree: () => adFreeSection(snap, service), fondi: () => fundsSection(snap, service, view.careerLabel), archivio: () => archiveSection(snap, service), personalizzazione: () => personalizationSection(snap, service), acquisti: () => purchasesSection(snap) }[tab]();
  const gate = !snap.loggedIn ? '<div class="shop-gate" role="note"><p>Per acquistare serve un account: gli acquisti restano legati a te e li ritrovi su ogni dispositivo.</p><button type="button" class="shop-buy" data-shop-login>Accedi o crea un account</button></div>' : '';
  const soon = snap.loggedIn && !snap.purchasesEnabled ? '<p class="shop-banner">Gli acquisti saranno disponibili a breve. Intanto puoi vedere tutto quello che arriva.</p>' : '';
  const note = snap.message ? `<p class="shop-notice is-${esc(snap.message.kind)}" role="status">${esc(snap.message.text)}</p>` : '';
  return `<div class="shop-sheet" role="dialog" aria-modal="true" aria-labelledby="shop-title" tabindex="-1">
    <header class="shop-head"><div><span class="shop-kicker">${glyph('wallet', 14)} NEGOZIO</span><h2 id="shop-title">Politicando Store</h2></div><button type="button" class="shop-close" data-shop-close aria-label="Chiudi il negozio">×</button></header>
    <nav class="shop-tabs" role="tablist" aria-label="Categorie">${SHOP_TABS.map(([id, label, ico]) => `<button type="button" role="tab" class="shop-tab${id === tab ? ' is-on' : ''}" aria-selected="${id === tab}" data-shop-tab="${id}">${glyph(ico, 16)}<span>${esc(label)}</span></button>`).join('')}</nav>
    <div class="shop-body">${gate}${soon}${note}${body}</div></div>`;
}
