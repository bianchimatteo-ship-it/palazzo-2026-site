// The shop («Negozio») and the Ad-Free offer: pure rendering from a snapshot of the billing service (data/repositories/billing-service.js). Prices are the ones Google Play returned (formattedPrice, localized):
// none is written here, and a product Google Play did not return shows «Disponibile prossimamente» with the button disabled. Nothing is invented: no discount, no previous price, no timer.
import { AD_FREE, KIND, PRODUCTS, getProduct } from '../data/billing-catalog.js?v=20261126-3';
import { PREMIUM_LABELS, PREMIUM_OPTIONS, PREMIUM_PACKS, DEFAULT_AVATAR, paidItems } from '../core/avatar.js?v=20261126-3';
import { avatarSvg } from './avatar-svg.js?v=20261126-3';
import { avatarFullSvg } from './stage-art.js?v=20261126-3';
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
// small illustrations (plain SVG, game colours): a stack of coins for the funds, numbered slots for the archive
const coins = n => `<svg class="shop-coins" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<ellipse cx="22" cy="${36 - k * 7}" rx="14" ry="5" fill="var(--panel)" stroke="var(--gold)" stroke-width="1.4"/>`).join('')}</svg>`;
const COIN_STACK = Object.freeze({ politicando_funds_6000: 1, politicando_funds_15000: 2, politicando_funds_40000: 3, politicando_funds_100000: 4 });
const SAMPLE = { ...DEFAULT_AVATAR, face: 'maschile', skin: 'chiara', hair: 'castano', jacket: 'blu' };

const REASON_LABEL = Object.freeze({ web: 'Acquista', closed: 'Acquisti non ancora attivi', soon: 'Disponibile prossimamente' });
// the line under a button that cannot be pressed: why, and what to expect (the price above stays visible: it is the store's)
const WHY_TEXT = Object.freeze({ closed: 'Il prezzo è quello dello store. Potrai acquistare appena gli acquisti saranno attivi.', soon: 'Questo prodotto non è ancora disponibile sullo store.' });
const whyLine = why => (WHY_TEXT[why] ? `<p class="shop-why">${esc(WHY_TEXT[why])}</p>` : '');
// the button follows WHY the product can or cannot be bought (service.reason): never an invented price, never a buy button for a product the service does not offer
const buyButton = (id, why, { offer = null, label = 'Acquista' } = {}) => why === 'owned'
  ? '<span class="shop-owned">✓ Già tuo</span>'
  : why === 'login'
    ? '<button type="button" class="shop-buy" data-shop-login>Accedi per acquistare</button>'
    : why === 'available'
      ? `<button type="button" class="shop-buy" data-shop-buy="${esc(id)}"${offer ? ` data-shop-offer="${esc(offer)}"` : ''}>${esc(label)}</button>`
      : `<button type="button" class="shop-buy" disabled aria-disabled="true">${esc(REASON_LABEL[why] ?? REASON_LABEL.soon)}</button>`;
// the price Google Play returned, or — when there is none — a quiet line that says why (no dash, no number)
const priceBlock = (price, why, per = '') => price
  ? `<p class="shop-price">${esc(price)}${per ? `<small>${esc(per)}</small>` : ''}</p>`
  : why === 'web' ? '' : `<p class="shop-state">${esc(REASON_LABEL.soon)}</p>`;   // (no price returned: said, never invented)   // (the web preview says it once, in the note above)


const PLAN_NOTE = Object.freeze({ weekly: 'Sette giorni alla volta: per provare.', monthly: 'Un mese alla volta.', 'six-months': 'Sei mesi di gioco senza pubblicità automatica.', yearly: 'Dodici mesi di gioco senza pubblicità automatica.' });
function adFreeSection(snap, service) {
  const product = snap.products[AD_FREE.id];
  const owned = snap.entitlements?.adfree?.active;
  const plans = AD_FREE.basePlans.map(plan => {
    const offer = (product?.offers ?? []).find(item => item.basePlanId === plan.id) ?? null;
    const why = service.reason(AD_FREE.id) === 'available' && !offer ? 'soon' : service.reason(AD_FREE.id);
    const [name, every] = PLAN_TEXT[plan.id];
    const recommended = RECOMMENDED.adfree === plan.id;
    return `<article class="shop-card shop-plan${recommended ? ' is-recommended' : ''}" data-shop-plan="${plan.id}">${recommended ? badge : ''}
      <div class="shop-plan-name"><h3>${name}</h3><span class="shop-every">${esc(every)}</span></div>
      ${priceBlock(offer?.formattedPrice, why)}
      <p class="shop-desc">${esc(PLAN_NOTE[plan.id])}</p>
      ${buyButton(AD_FREE.id, why, { offer: offer?.offerToken ?? null, label: owned ? 'Cambia piano' : 'Scegli' })}${whyLine(why)}</article>`;
  }).join('');
  return `<section class="shop-section" aria-labelledby="shop-adfree-h"><div class="shop-hero-card"><span class="shop-crown">${glyph('shield', 26)}</span><div><h3 id="shop-adfree-h">Ad-Free</h3><p>Gioca senza pubblicità automatica. I video con premio restano disponibili, se vuoi, per i bonus e i fondi.</p></div></div>
    <div class="shop-facts"><div><h4>Cosa comprende</h4><ul class="shop-list"><li>Niente banner durante la partita</li><li>Niente annunci a schermo intero tra una settimana e l’altra</li><li>Niente riquadri pubblicitari nelle pagine di lettura</li></ul></div>
      <div><h4>Cosa non cambia</h4><ul class="shop-list"><li>I video con premio restano facoltativi: li guardi solo se vuoi</li><li>Il gioco, i premi e le regole sono gli stessi per tutti</li></ul></div>
      <div><h4>Durata e limiti</h4><ul class="shop-list"><li>Abbonamento con rinnovo automatico: dura finché non lo annulli</li><li>Vale sul tuo account su tutti i dispositivi</li><li>Un solo piano alla volta</li></ul></div></div>
    ${owned ? `<p class="shop-status">${snap.entitlements.adfree.expiresAt ? `<span>Ad-Free attivo fino al ${esc(dateText(snap.entitlements.adfree.expiresAt))}.</span>` : '<span>Ad-Free attivo.</span>'} <button type="button" class="shop-link" data-shop-manage>Gestisci l’abbonamento</button></p>` : ''}
    <div class="shop-grid shop-plans">${plans}</div>
    <p class="shop-fine shop-fine-center">${snap.store === 'apple' ? 'Rinnovo automatico. Annulli quando vuoi dalle impostazioni dell’App Store.' : 'Rinnovo automatico. Annulli quando vuoi da Google Play.'}</p></section>`;
}

function fundsSection(snap, service, careerLabel) {
  const credits = (snap.credits ?? []).map(credit => `<div class="shop-credit"><div><strong>${euro(credit.amount)}</strong> <span>da accreditare</span></div><button type="button" class="shop-buy" data-shop-deliver="${esc(credit.ledgerId)}"${snap.busy === credit.ledgerId ? ' disabled aria-busy="true"' : ''}>${careerLabel ? `Accredita a ${esc(careerLabel)}` : 'Apri una carriera per accreditare'}</button></div>`).join('');
  const cards = PRODUCTS.filter(item => item.kind === KIND.CONSUMABLE).map(item => {
    const details = snap.products[item.id];
    const why = service.reason(item.id);
    const recommended = RECOMMENDED.fondi === item.id;
    return `<article class="shop-card shop-fund${recommended ? ' is-recommended' : ''}" data-shop-product="${item.id}">${recommended ? badge : ''}
      ${coins(COIN_STACK[item.id] ?? 1)}<h3 class="shop-amount">${euro(item.effect.amount)}</h3><p class="shop-sub">Fondi personali</p>
      ${priceBlock(details?.formattedPrice, why)}
      <p class="shop-desc">Accreditati al conto personale del tuo politico.</p>
      ${buyButton(item.id, why)}${whyLine(why)}</article>`;
  }).join('');
  return `<section class="shop-section" aria-labelledby="shop-funds-h"><h3 id="shop-funds-h" class="shop-h">Fondi personali</h3><p class="shop-lead">Soldi in più per il tuo politico, da usare come i fondi che già guadagni giocando.</p>${credits}
    <div class="shop-grid shop-funds">${cards}</div>
    <div class="shop-facts"><div><h4>Cosa cambia</h4><ul class="shop-list"><li>Aumentano il conto personale del tuo politico</li><li>Puoi trasferirli alla tesoreria del partito con le funzioni già nel gioco</li></ul></div>
      <div><h4>Durata</h4><ul class="shop-list"><li>Non scadono</li><li>Un acquisto vale un solo accredito, alla carriera che scegli tu</li></ul></div>
      <div><h4>Limiti</h4><ul class="shop-list"><li>Se lo store rimborsa un acquisto, i fondi già spesi o trasferiti non vengono sottratti</li><li>Non danno vantaggi elettorali: contano come ogni altra entrata</li></ul></div></div></section>`;
}

function archiveSection(snap, service) {
  const item = getProduct('politicando_archive_plus');
  const details = snap.products[item.id];
  const why = service.reason(item.id);
  const slots = Array.from({ length: 10 }, (_, k) => `<span class="shop-slot${k >= 5 ? ' is-plus' : ''}">${k + 1}</span>`).join('');
  return `<section class="shop-section" aria-labelledby="shop-arch-h"><article class="shop-card shop-wide is-recommended">${badge}
    <h3 id="shop-arch-h">Archivio Plus</h3><p class="shop-lead">Cinque slot manuali in più sul dispositivo, per conservare più partite tue. Le copie automatiche del gioco restano com’erano.</p>
    <div class="shop-slots" role="img" aria-label="Da 5 a 10 slot manuali">${slots}</div>
    <p class="shop-slots-key"><span><i class="shop-key"></i>Gratuiti: 5</span><span><i class="shop-key is-plus"></i>Con Archivio Plus: 10</span></p>
    <div class="shop-facts"><div><h4>Cosa comprende</h4><ul class="shop-list"><li>Cinque slot di salvataggio manuale in più sul dispositivo</li></ul></div><div><h4>Durata</h4><ul class="shop-list"><li>Permanente: resta tuo e lo ritrovi con «Ripristina acquisti»</li></ul></div>
      <div><h4>Limiti</h4><ul class="shop-list"><li>Non cambia le copie automatiche né i salvataggi online</li><li>Se l’acquisto fosse rimborsato, i salvataggi restano tutti e consultabili: si blocca soltanto la creazione di nuovi slot oltre i gratuiti</li></ul></div></div>
    ${priceBlock(details?.formattedPrice, why, 'una tantum')}${buyButton(item.id, why)}${whyLine(why)}</article></section>`;
}

// ---- the two packs of cosmetics: a showcase (the whole figure, updated when a piece is chosen) and the exact list of what they unlock ----
const SHOWCASE = Object.freeze({
  wardrobe_presidential: { outfit: 'doppiopetto', trousers: 'gessato', shoes: 'oxford-lucide' },
  accessories: { outfit: 'doppiopetto', accessory: 'medaglia-merito', wrist: 'orologio-oro', earring: 'perla', piercing: 'helix' }
});
const PACK = Object.freeze({
  wardrobe_presidential: { id: 'politicando_wardrobe_presidential', title: 'Guardaroba Presidenziale', text: 'Giacche, pantaloni e scarpe premium, coordinati tra loro: dal doppiopetto istituzionale allo smoking, dalle scarpe oxford a quelle di vernice da cerimonia.', duration: 'Permanente: resta tuo e lo ritrovi con «Ripristina acquisti».', limit: 'Solo estetica, nessun vantaggio nel gioco. Gli abiti, i pantaloni e le scarpe gratuiti restano gratuiti.' },
  accessories: { id: 'politicando_accessories', title: 'Accessori Politici', text: 'Spille, medaglie, cravatte e pochette, più orologi e bracciali da polso, orecchini e piercing per completare lo stile del tuo politico.', duration: 'Permanente: resta tuo e lo ritrovi con «Ripristina acquisti».', limit: 'Solo estetica, nessun vantaggio nel gioco. Gli accessori gratuiti restano gratuiti.' }
});
const FULL_CROP = Object.freeze({ trousers: '-62 -124 124 134', shoes: '-62 -28 124 36', wrist: '-78 -140 72 56' });
const thumb = (look, field, id) => (FULL_CROP[field]
  ? avatarFullSvg({ ...look, [field]: id }, { size: 64, label: '', preview: true, crop: FULL_CROP[field] })
  : avatarSvg({ ...look, [field]: id }, { size: 64, label: '', focus: true, preview: true, crop: field === 'accessory' ? '24 78 72 46' : field === 'outfit' ? '12 34 96 90' : null }));
function packBlock(snap, service, pack, view) {
  const spec = PACK[pack], item = getProduct(spec.id), details = snap.products[item.id], why = service.reason(item.id);
  const recommended = RECOMMENDED.personalizzazione === item.id;
  const look = { ...SAMPLE, ...SHOWCASE[pack], ...(view.looks?.[pack] ?? {}) };
  const fields = PREMIUM_PACKS[pack];
  const counts = fields.map(field => `<li><strong>${paidItems(field).length}</strong> <span>${esc(PREMIUM_LABELS[field])}</span></li>`).join('');
  const gallery = fields.map(field => `<div class="shop-row"><h4>${esc(PREMIUM_LABELS[field])}</h4><div class="shop-thumbs" role="group" aria-label="${esc(PREMIUM_LABELS[field])}">${paidItems(field).map(option => `<button type="button" class="shop-thumb${look[field] === option.id ? ' is-on' : ''}" data-shop-look="${pack}:${field}:${option.id}" aria-pressed="${look[field] === option.id}" aria-label="${esc(option.label)}">${thumb(look, field, option.id)}<span>${esc(option.label)}</span></button>`).join('')}</div></div>`).join('');
  return `<article class="shop-card shop-wide shop-pack${recommended ? ' is-recommended' : ''}">${recommended ? badge : ''}
    <div class="shop-pack-top"><div class="shop-showcase">${avatarFullSvg(look, { size: 300, label: '', preview: true })}</div>
      <div class="shop-pack-info"><h3>${esc(spec.title)}</h3><p class="shop-lead">${esc(spec.text)}</p><h4>Cosa comprende</h4><ul class="shop-counts">${counts}</ul>
        <p class="shop-fine"><b>Durata.</b> ${esc(spec.duration)}</p><p class="shop-fine"><b>Limiti.</b> ${esc(spec.limit)}</p>
        ${priceBlock(details?.formattedPrice, why, 'una tantum')}${buyButton(item.id, why)}${whyLine(why)}</div></div>
    <div class="shop-gallery">${gallery}</div></article>`;
}
function personalizationSection(snap, service, view) {
  return `<section class="shop-section" aria-label="Personalizzazione"><p class="shop-lead">Contenuti nuovi per il tuo avatar. Tutte le personalizzazioni che già conosci restano gratuite, e ogni categoria ha anche opzioni gratuite: qui trovi quelle premium. Tocca un pezzo per vederlo indosso.</p>
    ${packBlock(snap, service, 'wardrobe_presidential', view)}${packBlock(snap, service, 'accessories', view)}</section>`;
}

// «Attivo · piano semestrale · si rinnova il 5 maggio 2027»: one phrase for each combination, so that it can be translated as a whole
const adDetail = (ad, sub) => { const plan = sub?.basePlan && PLAN_TEXT[sub.basePlan] ? PLAN_TEXT[sub.basePlan][0].toLowerCase() : null; const date = ad.expiresAt ? dateText(ad.expiresAt) : null; const renews = Boolean(sub?.autoRenewing);
  return plan ? (date ? `Attivo · piano ${plan} · ${renews ? 'si rinnova il' : 'fino al'} ${date}` : `Attivo · piano ${plan}`) : (date ? `Attivo · ${renews ? 'si rinnova il' : 'fino al'} ${date}` : 'Attivo'); };
function purchasesSection(snap) {
  const e = snap.entitlements ?? {};
  const ad = e.adfree;
  const sub = (snap.purchases ?? []).find(item => item.productId === AD_FREE.id && item.state === 'PURCHASED');
  const bought = (snap.purchases ?? []).filter(item => item.kind === KIND.CONSUMABLE && item.state === 'PURCHASED').length;
  const items = [
    ad?.active && ['shield', 'Ad-Free', adDetail(ad, sub), 'Abbonamento'],
    e.archive_plus?.active && ['book', 'Archivio Plus', '10 slot manuali', 'Permanente'],
    e.wardrobe_presidential?.active && ['user', 'Guardaroba Presidenziale', 'Abiti, pantaloni e scarpe sbloccati nell’editor dell’avatar', 'Permanente'],
    e.accessories?.active && ['trophy', 'Accessori Politici', 'Accessori, orologi, orecchini e piercing sbloccati nell’editor dell’avatar', 'Permanente'],
    bought > 0 && ['wallet', 'Pacchetti di fondi', bought === 1 ? '1 acquisto registrato' : `${bought} acquisti registrati`, 'Fondi']
  ].filter(Boolean);
  const stores = snap.store === 'apple' ? 'App Store' : 'Google Play';
  if (!items.length) return `<section class="shop-section" aria-labelledby="shop-mine-h"><div class="shop-empty"><span class="shop-empty-ico">${glyph('bag', 30)}</span><h3 id="shop-mine-h">Non hai ancora acquisti</h3><p>Quando acquisti qualcosa lo ritrovi qui, con il suo stato.</p>
    <button type="button" class="shop-buy" data-shop-tab="adfree">Esplora il negozio</button><button type="button" class="shop-link" data-shop-restore>Ripristina acquisti</button></div></section>`;
  return `<section class="shop-section" aria-labelledby="shop-mine-h"><h3 id="shop-mine-h" class="shop-h">I miei acquisti</h3><ul class="shop-owned-list">${items.map(([ico, title, text, chip]) => `<li class="is-on"><span class="shop-owned-ico">${glyph(ico, 20)}</span><div><strong>${esc(title)}</strong><small>${esc(text)}</small></div><em class="shop-chipline">${esc(chip)}</em></li>`).join('')}</ul>
    <div class="shop-actions"><button type="button" class="shop-buy ghost" data-shop-restore>Ripristina acquisti</button>${ad?.active ? '<button type="button" class="shop-buy ghost" data-shop-manage>Gestisci l’abbonamento</button>' : ''}</div>
    <p class="shop-fine">${stores === 'App Store' ? 'Gli acquisti sono legati al tuo account e vengono verificati con l’App Store.' : 'Gli acquisti sono legati al tuo account e vengono verificati con Google Play.'}</p></section>`;
}

// `view`: { tab, careerLabel }. Returns the inside of the overlay.
export function renderShop(snap, service, view = {}) {
  const tab = SHOP_TABS.some(([id]) => id === view.tab) ? view.tab : 'adfree';
  const body = { adfree: () => adFreeSection(snap, service), fondi: () => fundsSection(snap, service, view.careerLabel), archivio: () => archiveSection(snap, service), personalizzazione: () => personalizationSection(snap, service, view), acquisti: () => purchasesSection(snap) }[tab]();
  const gate = snap.native && !snap.loggedIn ? '<div class="shop-gate" role="note"><p>Per acquistare serve un account: gli acquisti restano legati a te e li ritrovi su ogni dispositivo.</p><button type="button" class="shop-buy" data-shop-login>Accedi o crea un account</button></div>' : '';
  const soon = !snap.native ? '<p class="shop-banner">Prezzi e acquisti disponibili nell’app</p>' : snap.loggedIn && !snap.purchasesEnabled ? '<p class="shop-banner">Acquisti non ancora attivi.</p>' : '';
  const note = snap.message ? `<p class="shop-notice is-${esc(snap.message.kind)}" role="status">${esc(snap.message.text)}</p>` : '';
  return `<div class="shop-sheet" role="dialog" aria-modal="true" aria-labelledby="shop-title" tabindex="-1">
    <header class="shop-head"><span class="shop-emblem">${glyph('bag', 24)}</span><div class="shop-head-text"><span class="shop-kicker">NEGOZIO</span><h2 id="shop-title">Politicando Store</h2></div><button type="button" class="shop-close" data-shop-close aria-label="Chiudi il negozio">×</button></header>
    <nav class="shop-tabs" role="tablist" aria-label="Categorie">${SHOP_TABS.map(([id, label, ico]) => `<button type="button" role="tab" class="shop-tab${id === tab ? ' is-on' : ''}" aria-selected="${id === tab}" data-shop-tab="${id}">${glyph(ico, 16)}<span>${esc(label)}</span></button>`).join('')}</nav>
    <div class="shop-body">${gate}${soon}${note}${body}</div></div>`;
}
