// The shop («Negozio»): pure rendering from a snapshot of the billing service (data/repositories/billing-service.js). A category at a time, each product with its real picture (the clothes on the character), what it is
// (once, subscription, funds), its state and one action: «Acquista» only when the service says it can be bought, «Già tuo», «Anteprima», «Non disponibile» with the reason. The prices are the ones the store returned: none
// is written here, and nothing is invented (no discount, no previous price, no timer).
import { assetUrl } from '../data/assets.js?v=20261228-2';
import { AD_FREE, KIND, PRODUCTS, getProduct } from '../data/billing-catalog.js?v=20261228-2';
import { paidItems } from '../core/avatar.js?v=20261228-2';
import { glyph } from './visuals.js?v=20261228-2';
import { passHero, passPage } from './shop-pass.js?v=20261228-2';
import { chestSection, chestTiles } from './shop-chests.js?v=20261228-2';
import { megaCard, megaPage } from './shop-mega.js?v=20261228-2';
import { modesHighlight, modesSection } from './shop-modes.js?v=20261228-2';
import { detailSection, personalizationSection } from './shop-avatar.js?v=20261228-2';
import { reactionsSection } from './shop-reactions.js?v=20261228-2';
import { reactionSvg } from './prize-art.js?v=20261228-2';
import { BUNDLE, BUNDLE_LOOK, COMPLETE, setShopRights, packOwned, PACK, CHECK, LOCK, PERMANENT, RECOMMENDED, SAMPLE, bundleWhy, buyButton, dateText, euro, facts, planOffers, priceBlock, priceOf, stage, type, whyLine } from './shop-kit.js?v=20261228-2';
import { esc } from './charts.js?v=20261228-2';

export const SHOP_TABS = Object.freeze([['evidenza', 'Consigliato', 'star'], ['pass', 'Pass', 'route'], ['tutto', 'Compra tutto', 'layers'], ['casse', 'Casse', 'bag'], ['personalizzazione', 'Avatar', 'user'], ['reazioni', 'Reazioni', 'megaphone'], ['adfree', 'Ad-Free', 'shield'], ['fondi', 'Fondi', 'res:funds'], ['archivio', 'Archivio', 'book'], ['modalita', 'Modalità', 'crown'], ['acquisti', 'Acquisti', 'trophy']]);
const PLAN_TEXT = Object.freeze({ weekly: ['Settimanale', 'ogni settimana'], monthly: ['Mensile', 'ogni mese'], 'six-months': ['Semestrale', 'ogni 6 mesi'], yearly: ['Annuale', 'ogni anno'] });
const PLAN_NOTE = Object.freeze({ weekly: 'Sette giorni alla volta: per provare.', monthly: 'Un mese alla volta.', 'six-months': 'Sei mesi di gioco senza pubblicità automatica.', yearly: 'Dodici mesi di gioco senza pubblicità automatica.' });

// ---------- the first page: what the shop holds, the characters dressed with it, and what is free ----------
function featured(snap, service, view) {
  const why = bundleWhy(snap, service), adfree = snap.entitlements?.adfree, monthly = planOffers(snap).find(item => item.plan.id === 'monthly')?.offer;
  const tile = (key, icon, kind, title, text, foot, target) => `<article class="shop-tile is-${key}"${key === 'ruota' ? ' data-shop-product="politicando_wheel_day"' : ''}>${type(kind)}<span class="shop-tile-art">${icon}</span><h3>${esc(title)}</h3><p>${esc(text)}</p>${foot}<button type="button" class="shop-buy ghost" ${target}</button></article>`;
  const count = fields => fields.reduce((sum, field) => sum + paidItems(field).length, 0);
  // why it is the advice: said in the card, from what it holds and what the account already owns, never from a price that cannot be compared
  const advice = `<div class="shop-hero is-advice">${stage({ ...SAMPLE, ...(view.avatar ?? {}), ...BUNDLE_LOOK }, { size: 330, wide: true, label: 'Il tuo politico con il Guardaroba Presidenziale e gli Accessori Politici' })}
      <div class="shop-hero-text">${why === 'owned' ? type('once') : '<span class="shop-type is-advice">Il nostro consiglio per l’avatar</span>'}<h3 id="shop-top-h">Pacchetto Avatar</h3><p>${count(['outfit', 'trousers', 'shoes'])} capi singoli e ${count(['accessory', 'wrist', 'earring', 'piercing', 'headwear'])} accessori. Lo consigliamo perché comprende tutti e due i pacchetti dell’avatar in un acquisto solo.</p>${priceBlock(priceOf(snap, BUNDLE), 'una tantum')}<div class="shop-cta">${buyButton(BUNDLE, why)}<button type="button" class="shop-buy ghost" data-shop-detail="bundle">Provalo sulla figura</button></div>${whyLine(why)}</div></div>`;
  // the complete bundle: the avatar bundle and Archivio Plus, each part with its own state; who has one part is led to the other
  const whole = bundleWhy(snap, service, COMPLETE), part = (own, title, text) => `<li class="${own ? 'is-owned' : ''}"><span class="shop-tag is-${own ? 'owned' : 'locked'}">${own ? `${CHECK}<span>Posseduto</span>` : `${LOCK}<span>Incluso</span>`}</span><b>${esc(title)}</b><small>${esc(text)}</small></li>`;
  const complete = `<article class="shop-complete" data-shop-product="${COMPLETE}"><div>${type('once')}<h3>Pacchetto Completo</h3><p>Tutti i pezzi premium dell’avatar e più spazio per le tue partite, in un acquisto solo.</p>${priceBlock(priceOf(snap, COMPLETE), 'una tantum')}<div class="shop-cta">${buyButton(COMPLETE, whole)}</div>${whyLine(whole)}</div>
      <ul>${part(packOwned(snap, 'wardrobe_presidential'), PACK.wardrobe_presidential.title, `${count(['outfit', 'trousers', 'shoes'])} capi singoli`)}${part(packOwned(snap, 'accessories'), PACK.accessories.title, `${count(['accessory', 'wrist', 'earring', 'piercing', 'headwear'])} accessori`)}${part(Boolean(snap.entitlements?.archive_plus?.active), 'Archivio Plus', '5 slot manuali in più')}</ul></article>`;
  return `<section class="shop-section" aria-label="Consigliato">${view.pass ? passHero(view.passState, { ...SAMPLE, ...(view.avatar ?? {}) }, { loggedIn: snap.loggedIn }) : advice}
    <div class="shop-block"><header class="shop-block-h"><h3>Casse</h3><button type="button" class="shop-link" data-shop-tab="casse">Vedi che cosa contengono</button></header>${chestTiles(view)}</div>${view.pass ? advice : ''}${modesHighlight(snap, service)}${complete}${megaCard(snap, service, view)}
    <div class="shop-tiles">
      ${tile('reazioni', reactionSvg('react-esultanza', 74), 'once', 'Reazioni', 'Quindici personaggi animati per la chat e per le partite Multiplayer. Provale tutte prima di scegliere.', '', 'data-shop-tab="reazioni">Provale')}
      ${tile('adfree', glyph('shield', 30), 'sub', 'Ad-Free', 'Niente banner, riquadri e annunci a schermo intero. I video con premio restano una tua scelta.', adfree?.active ? `<p class="shop-tile-state">${glyph('shield', 14)}<span>Attivo${adfree.expiresAt ? ` fino al ${esc(dateText(adfree.expiresAt))}` : ''}</span></p>` : monthly?.formattedPrice ? `<p class="shop-tile-price">${esc(monthly.formattedPrice)} <small>al mese</small></p>` : '', 'data-shop-tab="adfree">Vedi i piani')}
      ${tile('fondi', money('risorsa-fondi', 48, 48), 'funds', 'Fondi personali', 'Soldi per il conto del tuo politico. Non scadono e non danno vantaggi nelle partite Multiplayer.', (snap.credits ?? []).length ? `<p class="shop-tile-state">${glyph('res:funds', 14)}<span>${snap.credits.length === 1 ? '1 acquisto da accreditare' : `${snap.credits.length} acquisti da accreditare`}</span></p>` : '', 'data-shop-tab="fondi">Vedi gli importi')}
      ${tile('modalita', glyph('crown', 30), 'mode', 'Modalità alternative', 'La Monarchia assoluta e la Crisi di regime: due carriere con regole e finali propri.', '', 'data-shop-tab="modalita">Scoprile')}
      ${!view.mega?.wheel ? `<article class="shop-tile is-ruota" data-shop-product="politicando_wheel_day">${type('day')}<span class="shop-tile-art">${glyph('star', 30)}</span><h3>Ruota Premium</h3><p>Quattro giri in più nella stessa giornata, oltre a quello gratuito. Una giornata al giorno, i giri scadono a mezzanotte.</p><p class="shop-tile-state">${LOCK}<span>Non ancora disponibile</span></p></article>` : tile('ruota', glyph('star', 30), 'day', 'Ruota Premium', 'Quattro giri in più nella stessa giornata, oltre a quello gratuito. Una giornata al giorno, i giri scadono a mezzanotte.', priceOf(snap, 'politicando_wheel_day') ? `<p class="shop-tile-price">${esc(priceOf(snap, 'politicando_wheel_day'))} <small>una giornata</small></p>` : '', 'data-shop-hub="ricompense">Vai alla ruota')}
      ${tile('gratis', glyph('trophy', 30), 'free', 'Premi gratuiti', 'Il premio del giorno, i traguardi e il tempo di gioco: sono tuoi senza comprare nulla.', '', 'data-shop-hub="premi">Apri il deposito')}
    </div></section>`;
}
// the money of the game, with the same picture as everywhere else (data/assets.js): the small one beside a word, the large one on a card
const money = (id, w, h) => `<img class="shop-money" src="${assetUrl(id)}" width="${w}" height="${h}" alt="" decoding="async">`;
const amount = value => euro(value).replace(/ €$/, '');

function adFreeSection(snap, service) {
  const active = snap.entitlements?.adfree?.active, base = service.reason(AD_FREE.id), apple = snap.store === 'apple';
  const plans = planOffers(snap).map(({ plan, offer }) => {
    const why = base === 'available' && !offer ? 'soon' : base, [name, every] = PLAN_TEXT[plan.id], best = RECOMMENDED.adfree === plan.id;
    return `<article class="shop-card shop-plan${best ? ' is-recommended' : ''}" data-shop-plan="${plan.id}">${best ? '<span class="shop-badge">Consigliato</span>' : ''}<div class="shop-plan-name"><h3>${name}</h3><span class="shop-every">${esc(every)}</span></div>
      ${priceBlock(offer?.formattedPrice)}<p class="shop-desc">${esc(PLAN_NOTE[plan.id])}</p>${buyButton(AD_FREE.id, why, { offer: offer?.offerToken ?? null, label: active ? 'Cambia piano' : 'Acquista' })}</article>`;
  }).join('');
  return `<section class="shop-section" aria-labelledby="shop-adfree-h"><header class="shop-lede"><div>${type('sub')}<h3 id="shop-adfree-h">Ad-Free</h3><p>Gioca senza pubblicità automatica. I video con premio restano disponibili, se vuoi, per i bonus e i fondi.</p></div><span class="shop-lede-art">${glyph('shield', 40)}</span></header>
    ${active ? `<p class="shop-status">${glyph('shield', 16)}<span>${snap.entitlements.adfree.expiresAt ? `Ad-Free attivo fino al ${esc(dateText(snap.entitlements.adfree.expiresAt))}.` : 'Ad-Free attivo.'}</span> <button type="button" class="shop-link" data-shop-manage>Gestisci l’abbonamento</button></p>` : ''}
    <div class="shop-grid shop-plans">${plans}</div>${whyLine(base)}
    ${facts([['Che cosa cambia', ['Niente banner durante la partita', 'Niente annunci a schermo intero tra una settimana e l’altra', 'Niente riquadri pubblicitari nelle pagine di lettura']], ['Che cosa resta', ['I video con premio, solo se vuoi', 'Il gioco, i premi e le regole sono gli stessi per tutti']], ['Durata', ['Si rinnova da solo finché non lo annulli', apple ? 'Annulli quando vuoi dalle impostazioni dell’App Store' : 'Annulli quando vuoi da Google Play', 'Vale sul tuo account, su ogni dispositivo']]])}</section>`;
}
function fundsSection(snap, service, careerLabel) {
  const credits = (snap.credits ?? []).map(credit => `<div class="shop-credit"><div><strong>${amount(credit.amount)} fondi personali</strong> <span>già pagati, da accreditare</span></div><button type="button" class="shop-buy cta-main" data-shop-deliver="${esc(credit.ledgerId)}"${snap.busy === credit.ledgerId ? ' disabled aria-busy="true"' : ''}>${careerLabel ? `Accredita a ${esc(careerLabel)}` : 'Apri una carriera per accreditare'}</button></div>`).join('');
  const first = PRODUCTS.find(item => item.effect.type === 'personal-funds'), base = service.reason(first.id);
  // what one receives in the game and what one pays are two separate blocks, each with its own words; the price is only the one Google Play (or the App Store) returned
  const cards = PRODUCTS.filter(item => item.effect.type === 'personal-funds').map(item => { const why = service.reason(item.id), best = RECOMMENDED.fondi === item.id, price = priceOf(snap, item.id); return `<article class="shop-card shop-fund${best ? ' is-recommended' : ''}" data-shop-product="${item.id}">${best ? '<span class="shop-badge">Consigliato</span>' : ''}${money(`fondi-${item.effect.amount}`, 140, 88)}<div class="shop-get"><span>Ricevi</span><h3 class="shop-amount">${amount(item.effect.amount)}</h3><span>fondi personali</span></div><div class="shop-pay"><span>Prezzo di acquisto</span><p class="shop-price">${price ? esc(price) : '<small>Non disponibile</small>'}</p></div>${buyButton(item.id, why)}${why === base ? '' : whyLine(why)}</article>`; }).join('');
  return `<section class="shop-section" aria-labelledby="shop-funds-h"><header class="shop-lede"><div>${type('funds')}<h3 id="shop-funds-h">Fondi personali</h3><p>Sono soldi del gioco: servono al tuo politico per le spese della carriera, come i fondi che guadagni giocando. Vengono accreditati sul conto personale del politico della carriera che scegli tu. Il prezzo di acquisto è invece denaro vero, pagato allo store.</p></div></header>${credits}
    <div class="shop-grid shop-funds">${cards}</div>${whyLine(base)}
    ${facts([['A che cosa servono', ['Pagare attività, campagne e spese personali del tuo politico', 'Li puoi trasferire alla tesoreria del partito', 'Non danno vantaggi nelle partite Multiplayer']], ['Dove arrivano', ['Sul conto personale del politico della carriera che scegli', 'Se non hai una carriera aperta restano nel tuo account, in attesa']], ['Durata', ['I fondi non scadono', 'Se lo store rimborsa un acquisto, i fondi già usati restano nel gioco']]])}</section>`;
}
function archiveSection(snap, service) {
  const id = 'politicando_archive_plus', why = service.reason(id);
  return `<section class="shop-section" aria-labelledby="shop-arch-h"><header class="shop-lede" data-shop-product="${id}"><div>${type('once')}<h3 id="shop-arch-h">Archivio Plus</h3><p>Cinque slot manuali in più sul dispositivo, per conservare più partite tue. Le copie automatiche del gioco restano com’erano.</p>${priceBlock(priceOf(snap, id), 'una tantum')}<div class="shop-cta">${buyButton(id, why)}</div>${whyLine(why)}</div>
      <div class="shop-shelf"><div class="shop-slots" role="img" aria-label="Da 5 a 10 slot manuali">${Array.from({ length: 10 }, (_, k) => `<span class="shop-slot${k >= 5 ? ' is-plus' : ''}">${k + 1}</span>`).join('')}</div><p class="shop-slots-key"><span><i class="shop-key"></i>Gratuiti: 5</span><span><i class="shop-key is-plus"></i>Con Archivio Plus: 10</span></p></div></header>
    ${facts([['Come funziona', ['Gli slot si trovano sul dispositivo, accanto a quelli gratuiti', 'Le copie automatiche e i salvataggi online restano com’erano']], ['Durata', PERMANENT], ['Se viene rimborsato', ['I salvataggi già fatti restano tutti consultabili', 'I nuovi slot oltre ai cinque gratuiti tornano con un nuovo acquisto']]])}</section>`;
}
// «Attivo · piano semestrale · si rinnova il 5 maggio 2027»: one phrase for each combination, so that it can be translated as a whole
const adDetail = (ad, sub) => { const plan = sub?.basePlan && PLAN_TEXT[sub.basePlan] ? PLAN_TEXT[sub.basePlan][0].toLowerCase() : null; const date = ad.expiresAt ? dateText(ad.expiresAt) : null; const renews = Boolean(sub?.autoRenewing);
  return plan ? (date ? `Attivo · piano ${plan} · ${renews ? 'si rinnova il' : 'fino al'} ${date}` : `Attivo · piano ${plan}`) : (date ? `Attivo · ${renews ? 'si rinnova il' : 'fino al'} ${date}` : 'Attivo'); };
function purchasesSection(snap) {
  const e = snap.entitlements ?? {};
  const ad = e.adfree;
  const sub = (snap.purchases ?? []).find(item => item.productId === AD_FREE.id && item.state === 'PURCHASED');
  const consumed = (snap.purchases ?? []).filter(item => item.kind === KIND.CONSUMABLE && item.state === 'PURCHASED'), many = kind => consumed.filter(item => getProduct(item.productId)?.effect.type === kind).length, chests = many('chest'), days = many('wheel-day'), bought = consumed.length - chests - days;
  const items = [
    ad?.active && ['shield', 'Ad-Free', adDetail(ad, sub), 'Abbonamento'],
    e.archive_plus?.active && ['book', 'Archivio Plus', '10 slot manuali', 'Permanente'],
    e.wardrobe_presidential?.active && ['user', 'Guardaroba Presidenziale', 'Abiti, pantaloni e scarpe sbloccati nell’editor dell’avatar', 'Permanente'],
    e.accessories?.active && ['trophy', 'Accessori Politici', 'Accessori, orologi, orecchini, piercing e copricapi sbloccati nell’editor dell’avatar', 'Permanente'],
    e.reactions_pack?.active && ['megaphone', 'Pacchetto Reazioni', '15 reazioni per la chat e le partite Multiplayer', 'Permanente'],
    bought > 0 && ['wallet', 'Pacchetti di fondi', bought === 1 ? '1 acquisto registrato' : `${bought} acquisti registrati`, 'Fondi'],
    days > 0 && ['star', 'Ruota Premium', days === 1 ? '1 giornata acquistata' : `${days} giornate acquistate`, 'Ricompense'],
    chests > 0 && ['bag', 'Casse', chests === 1 ? '1 cassa acquistata' : `${chests} casse acquistate`, 'Nel deposito']
  ].filter(Boolean);
  const stores = snap.store === 'apple' ? 'App Store' : 'Google Play';
  if (!items.length) return `<section class="shop-section" aria-labelledby="shop-mine-h"><div class="shop-empty"><span class="shop-empty-ico">${glyph('bag', 30)}</span><h3 id="shop-mine-h">Non hai ancora acquisti</h3><p>Quando acquisti qualcosa lo ritrovi qui, con il suo stato.</p>
    <button type="button" class="shop-buy" data-shop-tab="evidenza">Esplora il negozio</button><button type="button" class="shop-link" data-shop-restore>Ripristina acquisti</button></div></section>`;
  return `<section class="shop-section" aria-labelledby="shop-mine-h"><h3 id="shop-mine-h" class="shop-h">I miei acquisti</h3><ul class="shop-owned-list">${items.map(([ico, title, text, chip]) => `<li class="is-on"><span class="shop-owned-ico">${glyph(ico, 20)}</span><div><strong>${esc(title)}</strong><small>${esc(text)}</small></div><em class="shop-chipline">${esc(chip)}</em></li>`).join('')}</ul>
    <div class="shop-actions"><button type="button" class="shop-buy ghost" data-shop-restore>Ripristina acquisti</button>${ad?.active ? '<button type="button" class="shop-buy ghost" data-shop-manage>Gestisci l’abbonamento</button>' : ''}</div>
    <p class="shop-fine">${stores === 'App Store' ? 'Gli acquisti sono legati al tuo account e vengono verificati con l’App Store.' : 'Gli acquisti sono legati al tuo account e vengono verificati con Google Play.'}</p></section>`;
}

// `view`: { tab, careerLabel, detail, looks, pass }. Returns the inside of the overlay. `view.pass` (ui/shop-pass.js) draws what concerns the Pass.
export function renderShop(snap, service, view = {}) {
  const tab = SHOP_TABS.some(([id]) => id === view.tab && (id !== 'pass' || view.pass)) ? view.tab : 'evidenza', detail = tab === 'personalizzazione' && ['bundle', 'wardrobe_presidential', 'accessories'].includes(view.detail) ? view.detail : null;
  setShopRights(snap);
  const body = { tutto: () => megaPage(snap, service, view), reazioni: () => reactionsSection(snap, service, view), evidenza: () => featured(snap, service, view), pass: () => passPage(view.passState, { ...SAMPLE, ...(view.avatar ?? {}) }, { loggedIn: snap.loggedIn }), casse: () => chestSection(snap, { ...view, avatar: { ...SAMPLE, ...(view.avatar ?? {}) } }, { buy: id => { const why = service.reason(id); return `${buyButton(id, why).replace('class="shop-buy cta-main" data-shop-buy', 'class="primary-button is-hero sc-cta cta-main" data-shop-buy')}${whyLine(why)}`; } }), adfree: () => adFreeSection(snap, service), fondi: () => fundsSection(snap, service, view.careerLabel), archivio: () => archiveSection(snap, service), modalita: () => modesSection(snap, service), acquisti: () => purchasesSection(snap),
    personalizzazione: () => (detail ? detailSection(snap, service, { ...view, detail }) : personalizationSection(snap, service, { ...view, detail: null })) }[tab]();
  const gate = snap.native && !snap.loggedIn ? '<div class="shop-gate" role="note"><p>Per acquistare serve un account: gli acquisti restano legati a te e li ritrovi su ogni dispositivo.</p><button type="button" class="shop-buy cta-main" data-shop-login>Accedi o crea un account</button></div>' : '';
  const soon = !snap.native ? '<p class="shop-banner">Prezzi e acquisti disponibili nell’app</p>' : snap.loggedIn && !snap.purchasesEnabled ? '<p class="shop-banner">Acquisti non ancora attivi.</p>' : '';   // said once, beside the title
  const note = snap.message ? `<p class="shop-notice is-${esc(snap.message.kind)}" role="status">${esc(snap.message.text)}</p>` : '';
  return `<div class="shop-sheet" role="dialog" aria-modal="true" aria-labelledby="shop-title" tabindex="-1">
    <header class="shop-head"><div class="shop-head-text"><span class="shop-kicker">POLITICANDO 2026</span><h2 id="shop-title">Negozio</h2></div>${soon}<button type="button" class="shop-close" data-shop-close aria-label="Chiudi il negozio">×</button></header>
    <nav class="shop-tabs" role="tablist" aria-label="Categorie">${SHOP_TABS.filter(([id]) => id !== 'pass' || view.pass).map(([id, label, ico]) => `<button type="button" role="tab" class="shop-tab${id === tab ? ' is-on' : ''}" aria-selected="${id === tab}" data-shop-tab="${id}">${glyph(ico, 18)}<span>${esc(label)}</span></button>`).join('')}</nav>
    <div class="shop-body" data-tab="${tab}">${gate}${note}${body}</div></div>`;
}
