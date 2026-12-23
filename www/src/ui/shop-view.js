// The shop («Negozio»): pure rendering from a snapshot of the billing service (data/repositories/billing-service.js). A category at a time, each product with its real picture (the clothes on the character), what it is
// (once, subscription, funds), its state and one action: «Acquista» only when the service says it can be bought, «Già tuo», «Anteprima», «Non disponibile» with the reason. The prices are the ones the store returned: none
// is written here, and nothing is invented (no discount, no previous price, no timer).
import { AD_FREE, KIND, PRODUCTS, getProduct } from '../data/billing-catalog.js?v=20261223-2';
import { MODE_PRODUCTS, modeOffer } from '../data/mode-access.js?v=20261223-2';
import { PREMIUM_LABELS, PREMIUM_OPTIONS, PREMIUM_PACKS, PREMIUM_PACK_TITLES, PREMIUM_ENTITLEMENT, DEFAULT_AVATAR, isFreeItem, isPassItem, paidItems } from '../core/avatar.js?v=20261223-2';
import { avatarSvg } from './avatar-svg.js?v=20261223-2';
import { avatarFullSvg } from './stage-art.js?v=20261223-2';
import { niche } from './profile-art.js?v=20261223-2';
import { glyph } from './visuals.js?v=20261223-2';
import { esc } from './charts.js?v=20261223-2';

export const SHOP_TABS = Object.freeze([['evidenza', 'In evidenza', 'star'], ['pass', 'Pass', 'route'], ['personalizzazione', 'Avatar', 'user'], ['adfree', 'Ad-Free', 'shield'], ['fondi', 'Fondi', 'wallet'], ['archivio', 'Archivio', 'book'], ['modalita', 'Modalità', 'crown'], ['acquisti', 'Acquisti', 'trophy']]);
// the product recommended in each category (a choice of the game, not a claim about savings)
export const RECOMMENDED = Object.freeze({ adfree: 'six-months', fondi: 'politicando_funds_40000', archivio: 'politicando_archive_plus', personalizzazione: 'politicando_wardrobe_presidential' });
const PLAN_TEXT = Object.freeze({ weekly: ['Settimanale', 'ogni settimana'], monthly: ['Mensile', 'ogni mese'], 'six-months': ['Semestrale', 'ogni 6 mesi'], yearly: ['Annuale', 'ogni anno'] });
const PLAN_NOTE = Object.freeze({ weekly: 'Sette giorni alla volta: per provare.', monthly: 'Un mese alla volta.', 'six-months': 'Sei mesi di gioco senza pubblicità automatica.', yearly: 'Dodici mesi di gioco senza pubblicità automatica.' });
const euro = value => `${String(Math.round(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`;
const dateText = ms => Number.isFinite(ms) ? new Intl.DateTimeFormat(/^en/i.test(globalThis.document?.documentElement?.lang ?? '') ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms)) : '';
const SAMPLE = { ...DEFAULT_AVATAR, face: 'maschile', skin: 'chiara', hair: 'castano', jacket: 'blu' };
// what kind of purchase it is, said on every product
const TYPE = Object.freeze({ once: ['Una tantum', 'shop-type is-once'], sub: ['Abbonamento', 'shop-type is-sub'], funds: ['Fondi personali', 'shop-type is-funds'], free: ['Gratis', 'shop-type is-free'], mode: ['Modalità', 'shop-type is-mode'], season: ['Stagione', 'shop-type is-season'] });
const type = key => `<span class="${TYPE[key][1]}">${TYPE[key][0]}</span>`;
// the line under a button that cannot be pressed: why, and what to expect (the price above stays visible: it is the store's)
const WHY_TEXT = Object.freeze({ closed: 'Acquisti non ancora attivi. Il prezzo è quello dello store.', soon: 'Questo prodotto non è ancora disponibile sullo store.', web: 'Si acquista dall’app per Android e iPhone.', partial: 'Possiedi già uno dei due pacchetti: ti basta l’altro.' });
const whyLine = why => (WHY_TEXT[why] ? `<p class="shop-why">${esc(WHY_TEXT[why])}</p>` : '');
const owned = id => `<span class="shop-owned" data-shop-product="${esc(id)}">${glyph('shield', 16)}<span>Posseduto</span></span>`;
// the button follows WHY the product can or cannot be bought (service.reason): never a buy button for a product the service does not offer
const buyButton = (id, why, { offer = null, label = 'Acquista' } = {}) => why === 'owned' ? owned(id)
  : why === 'login' ? `<button type="button" class="shop-buy" data-shop-login data-shop-product="${esc(id)}">Accedi per acquistare</button>`
  : why === 'available' ? `<button type="button" class="shop-buy" data-shop-buy="${esc(id)}" data-shop-product="${esc(id)}"${offer ? ` data-shop-offer="${esc(offer)}"` : ''}>${esc(label)}</button>`
  : `<button type="button" class="shop-buy" disabled aria-disabled="true" data-shop-product="${esc(id)}">Non disponibile</button>`;
const priceBlock = (price, per = '') => (price ? `<p class="shop-price">${esc(price)}${per ? `<small>${esc(per)}</small>` : ''}</p>` : '');
const preview = (target, label = 'Anteprima') => `<button type="button" class="shop-buy ghost" data-shop-detail="${esc(target)}">${label}</button>`;
const list = items => `<ul class="shop-list">${items.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
const facts = rows => `<div class="shop-facts">${rows.map(([title, items]) => `<section><h4>${esc(title)}</h4>${list(items)}</section>`).join('')}</div>`;
// the character on its stage: a niche of the palace, drawn here; the clothes are the ones of the game
const stage = (look, { size = 260, label = '', wide = false } = {}) => `<div class="shop-stage"${label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true"'}>${niche({ wide })}${avatarFullSvg(look, { size, label: '', preview: true })}</div>`;

const FULL_CROP = Object.freeze({ trousers: '-62 -124 124 134', shoes: '-62 -28 124 36', wrist: '-78 -140 72 56' });
const thumb = (look, field, id) => (FULL_CROP[field]
  ? avatarFullSvg({ ...look, [field]: id }, { size: 64, label: '', preview: true, crop: FULL_CROP[field] })
  : avatarSvg({ ...look, [field]: id }, { size: 64, label: '', focus: true, preview: true, crop: field === 'accessory' ? '24 78 72 46' : field === 'outfit' ? '12 34 96 90' : field === 'earring' ? '22 36 76 50' : field === 'piercing' ? '26 30 68 56' : field === 'headwear' ? '22 0 76 52' : null }));
// the four states of a piece: free (everybody), premium and owned (the pack is bought), premium and still to unlock
const LOCK = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false"><rect x="3" y="7" width="10" height="7" rx="1.8" fill="currentColor"/><path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
const CHECK = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false"><path d="M3 8.4l3.2 3.2L13 4.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const STAR = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false"><path d="M8 1.6l1.9 4 4.4.5-3.3 3 .9 4.3L8 11.1 4.1 13.4 5 9.1 1.7 6.1l4.4-.5Z" fill="currentColor"/></svg>';
// the four states of a piece: Gratis (everybody), Posseduto (premium and the pack is owned), Nel pacchetto (premium, NOT owned: it comes with the purchase of the pack named above, it is not unlocked by playing)
const TAGS = Object.freeze({ free: ['Gratis', ''], owned: ['Posseduto', CHECK], locked: ['Nel pacchetto', LOCK] });
function rail(pack, field, look, owned) {
  const options = PREMIUM_OPTIONS[field].filter(item => !isPassItem(field, item.id));
  const free = options.filter(item => isFreeItem(field, item.id)).length, premium = options.length - free;
  const items = options.map(option => {
    const state = isFreeItem(field, option.id) ? 'free' : owned ? 'owned' : 'locked';
    const [tag, icon] = TAGS[state];
    const on = look[field] === option.id;
    return `<button type="button" class="shop-thumb is-${state}${on ? ' is-on' : ''}" data-shop-look="${pack}:${field}:${option.id}" aria-pressed="${on}" aria-label="${esc(`${option.label} — ${state === 'free' ? 'gratuito' : state === 'owned' ? 'premium, già tuo' : `premium, incluso nel pacchetto ${PREMIUM_PACK_TITLES[pack]} da acquistare`}`)}" title="${esc(state === 'locked' ? `Premium: incluso nel pacchetto ${PREMIUM_PACK_TITLES[pack]}` : option.label)}">
      <span class="shop-thumb-art">${thumb(look, field, option.id)}${state === 'free' ? '' : `<i class="shop-thumb-star" aria-hidden="true">${STAR}</i>`}</span>
      <span class="shop-thumb-name">${esc(option.label)}</span><span class="shop-tag is-${state}">${icon}${esc(tag)}</span></button>`;
  }).join('');
  const arrow = (dir, d) => `<button type="button" class="shop-rail-btn is-${dir < 0 ? 'prev' : 'next'}" data-shop-rail-go="${dir}" aria-label="${dir < 0 ? 'Elementi precedenti' : 'Elementi successivi'}: ${esc(PREMIUM_LABELS[field])}"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  return `<div class="shop-row"><div class="shop-row-head"><h4>${esc(PREMIUM_LABELS[field])}</h4><span class="shop-row-count">${free} gratis · ${premium} premium</span></div>
    <div class="shop-rail" data-shop-rail="${pack}:${field}" data-start="1">${arrow(-1, 'M10 3L5 8l5 5')}<div class="shop-thumbs" role="group" aria-label="${esc(PREMIUM_LABELS[field])}" tabindex="-1">${items}</div>${arrow(1, 'M6 3l5 5-5 5')}<div class="shop-rail-bar" aria-hidden="true"><i></i></div></div></div>`;
}
const legend = '<ul class="shop-legend" aria-label="Legenda"><li><span class="shop-tag is-free">Gratis</span> per tutti</li><li><span class="shop-tag is-owned">' + CHECK + 'Posseduto</span></li><li><span class="shop-tag is-locked">' + LOCK + 'Nel pacchetto</span> premium, si ottiene con l’acquisto del pacchetto</li></ul>';
const SHOWCASE = Object.freeze({
  wardrobe_presidential: { outfit: 'doppiopetto', trousers: 'gessato', shoes: 'oxford-lucide' },
  accessories: { outfit: 'nessuno', accessory: 'medaglia-merito', wrist: 'orologio-oro', earring: 'perla', piercing: 'helix' }
});
const BUNDLE_LOOK = Object.freeze({ outfit: 'presidenziale', trousers: 'gessato', shoes: 'oxford-lucide', accessory: 'spilla-tricolore', wrist: 'orologio-oro' });
const PACK = Object.freeze({
  wardrobe_presidential: { id: 'politicando_wardrobe_presidential', title: 'Guardaroba Presidenziale', text: 'Giacche, pantaloni e scarpe premium, coordinati tra loro: dal doppiopetto istituzionale allo smoking, dalle scarpe oxford a quelle di vernice da cerimonia, fino all’alta uniforme militare, al manto del sovrano e all’abito di corte della sovrana.', buy: () => [`${countOf('wardrobe_presidential')} capi singoli, non un solo completo: giacche e abiti, pantaloni, scarpe`, 'Giacca, pantaloni e scarpe si scelgono uno per uno e si combinano con i capi gratuiti', 'Vestono il volto maschile e quello femminile'], how: ['Tocca un pezzo per vederlo subito indosso: puoi provarlo prima di acquistare', 'Dopo l’acquisto lo scegli dall’editor dell’avatar', 'Cambia solo l’aspetto: gli abiti, i pantaloni e le scarpe gratuiti restano gratuiti'] },
  accessories: { id: 'politicando_accessories', title: 'Accessori Politici', text: 'Spille, medaglie, cravatte e pochette, più orologi e bracciali da polso, orecchini e piercing, cappelli, berretti militari, feluche, diademi e corone per completare lo stile del tuo politico.', buy: () => [`${countOf('accessories')} accessori singoli: niente abiti in questo pacchetto`, 'Si indossano sopra qualunque abito, anche gratuito', 'Uno per tipo alla volta: petto, polso, orecchini, piercing, copricapo'], how: ['Tocca un accessorio per vederlo subito indosso: puoi provarlo prima di acquistare', 'Dopo l’acquisto lo scegli dall’editor dell’avatar', 'Cambia solo l’aspetto: gli accessori gratuiti restano gratuiti'] }
});
const countOf = pack => PREMIUM_PACKS[pack].reduce((sum, field) => sum + paidItems(field).length, 0);
const PERMANENT = ['Acquisto permanente: resta tuo', 'Lo ritrovi con «Ripristina acquisti»'];
const BUNDLE = 'politicando_presidential_bundle';
const priceOf = (snap, id) => snap.products[id]?.formattedPrice ?? null;
const packOwned = (snap, pack) => Boolean(snap.entitlements?.[PREMIUM_ENTITLEMENT[PREMIUM_PACKS[pack][0]]]?.active);
// The bundle is not sold to who already owns one of its two packs: they would pay again for what they have. The other pack alone stays on sale.
const bundleWhy = (snap, service) => { const have = Object.keys(PACK).filter(pack => packOwned(snap, pack)).length, why = service.reason(BUNDLE); return why === 'available' && have === 1 ? 'partial' : why; };
const planOffers = snap => AD_FREE.basePlans.map(plan => ({ plan, offer: (snap.products[AD_FREE.id]?.offers ?? []).find(item => item.basePlanId === plan.id) ?? null }));

// ---------- the first page: what the shop holds, the characters dressed with it, and what is free ----------
function featured(snap, service, view) {
  const why = bundleWhy(snap, service), adfree = snap.entitlements?.adfree, monthly = planOffers(snap).find(item => item.plan.id === 'monthly')?.offer;
  const tile = (key, icon, kind, title, text, foot, target) => `<article class="shop-tile is-${key}">${type(kind)}<span class="shop-tile-art">${icon}</span><h3>${esc(title)}</h3><p>${esc(text)}</p>${foot}<button type="button" class="shop-buy ghost" ${target}</button></article>`;
  return `<section class="shop-section" aria-labelledby="shop-top-h"><div class="shop-hero">${stage({ ...SAMPLE, ...BUNDLE_LOOK }, { size: 330, wide: true, label: 'Il tuo politico con il Guardaroba Presidenziale e gli Accessori Politici' })}
      <div class="shop-hero-text">${type('once')}<h3 id="shop-top-h">Pacchetto completo</h3><p>Guardaroba Presidenziale e Accessori Politici insieme: ${paidItems('outfit').length + paidItems('trousers').length + paidItems('shoes').length} capi e ${['accessory', 'wrist', 'earring', 'piercing', 'headwear'].reduce((sum, field) => sum + paidItems(field).length, 0)} accessori premium per il tuo politico.</p>${priceBlock(priceOf(snap, BUNDLE), 'una tantum')}<div class="shop-cta">${buyButton(BUNDLE, why)}${preview('bundle')}</div>${whyLine(why)}</div></div>
    <div class="shop-tiles">
      ${view.pass ? tile('pass', glyph('route', 30), 'season', 'Politicando Pass', 'Trenta livelli in sessanta giorni: quindici ricompense gratuite per tutti, trenta con Premium.', '', 'data-shop-tab="pass">Vedi il Pass') : ''}
      ${tile('adfree', glyph('shield', 30), 'sub', 'Ad-Free', 'Niente banner, riquadri e annunci a schermo intero. I video con premio restano una tua scelta.', adfree?.active ? `<p class="shop-tile-state">${glyph('shield', 14)}<span>Attivo${adfree.expiresAt ? ` fino al ${esc(dateText(adfree.expiresAt))}` : ''}</span></p>` : monthly?.formattedPrice ? `<p class="shop-tile-price">${esc(monthly.formattedPrice)} <small>al mese</small></p>` : '', 'data-shop-tab="adfree">Vedi i piani')}
      ${tile('fondi', coins(3), 'funds', 'Fondi personali', 'Soldi per il conto del tuo politico. Non scadono e non danno vantaggi nelle partite Multiplayer.', (snap.credits ?? []).length ? `<p class="shop-tile-state">${glyph('wallet', 14)}<span>${snap.credits.length === 1 ? '1 acquisto da accreditare' : `${snap.credits.length} acquisti da accreditare`}</span></p>` : '', 'data-shop-tab="fondi">Vedi gli importi')}
      ${tile('gratis', glyph('trophy', 30), 'free', 'Premi gratuiti', 'Il premio del giorno, i traguardi e il tempo di gioco: sono tuoi senza comprare nulla.', '', 'data-shop-hub="premi">Apri il deposito')}
    </div></section>`;
}
const coins = n => `<svg class="shop-coins" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<path d="M8 ${36 - k * 7}v-4c0-2.8 6.3-5 14-5s14 2.2 14 5v4c0 2.8-6.3 5-14 5s-14-2.2-14-5z"/><ellipse cx="22" cy="${32 - k * 7}" rx="14" ry="5"/>`).join('')}</svg>`;
const COIN_STACK = Object.freeze({ politicando_funds_6000: 1, politicando_funds_15000: 2, politicando_funds_40000: 3, politicando_funds_100000: 4 });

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
  const credits = (snap.credits ?? []).map(credit => `<div class="shop-credit"><div><strong>${euro(credit.amount)}</strong> <span>da accreditare</span></div><button type="button" class="shop-buy" data-shop-deliver="${esc(credit.ledgerId)}"${snap.busy === credit.ledgerId ? ' disabled aria-busy="true"' : ''}>${careerLabel ? `Accredita a ${esc(careerLabel)}` : 'Apri una carriera per accreditare'}</button></div>`).join('');
  const first = PRODUCTS.find(item => item.kind === KIND.CONSUMABLE), base = service.reason(first.id);
  const cards = PRODUCTS.filter(item => item.kind === KIND.CONSUMABLE).map(item => { const why = service.reason(item.id), best = RECOMMENDED.fondi === item.id; return `<article class="shop-card shop-fund${best ? ' is-recommended' : ''}" data-shop-product="${item.id}">${best ? '<span class="shop-badge">Consigliato</span>' : ''}${coins(COIN_STACK[item.id] ?? 1)}<h3 class="shop-amount">${euro(item.effect.amount)}</h3>${priceBlock(priceOf(snap, item.id))}${buyButton(item.id, why)}${why === base ? '' : whyLine(why)}</article>`; }).join('');
  return `<section class="shop-section" aria-labelledby="shop-funds-h"><header class="shop-lede"><div>${type('funds')}<h3 id="shop-funds-h">Fondi personali</h3><p>Soldi in più per il tuo politico, da usare come i fondi che già guadagni giocando.</p></div></header>${credits}
    <div class="shop-grid shop-funds">${cards}</div>${whyLine(base)}
    ${facts([['Che cosa comprende', ['Un importo per il conto personale del tuo politico', 'Lo puoi trasferire alla tesoreria del partito']], ['Come funziona', ['Un acquisto vale un accredito, alla carriera che scegli tu', 'Se non hai una carriera aperta resta nel Deposito premi']], ['Durata', ['I fondi non scadono', 'Se lo store rimborsa un acquisto, i fondi già usati restano nel gioco']]])}</section>`;
}
function archiveSection(snap, service) {
  const id = 'politicando_archive_plus', why = service.reason(id);
  return `<section class="shop-section" aria-labelledby="shop-arch-h"><header class="shop-lede" data-shop-product="${id}"><div>${type('once')}<h3 id="shop-arch-h">Archivio Plus</h3><p>Cinque slot manuali in più sul dispositivo, per conservare più partite tue. Le copie automatiche del gioco restano com’erano.</p>${priceBlock(priceOf(snap, id), 'una tantum')}<div class="shop-cta">${buyButton(id, why)}</div>${whyLine(why)}</div>
      <div class="shop-shelf"><div class="shop-slots" role="img" aria-label="Da 5 a 10 slot manuali">${Array.from({ length: 10 }, (_, k) => `<span class="shop-slot${k >= 5 ? ' is-plus' : ''}">${k + 1}</span>`).join('')}</div><p class="shop-slots-key"><span><i class="shop-key"></i>Gratuiti: 5</span><span><i class="shop-key is-plus"></i>Con Archivio Plus: 10</span></p></div></header>
    ${facts([['Come funziona', ['Gli slot si trovano sul dispositivo, accanto a quelli gratuiti', 'Le copie automatiche e i salvataggi online restano com’erano']], ['Durata', PERMANENT], ['Se viene rimborsato', ['I salvataggi già fatti restano tutti consultabili', 'I nuovi slot oltre ai cinque gratuiti tornano con un nuovo acquisto']]])}</section>`;
}
// ---------- the clothes: three products on the character, and the detail of each with every piece to try ----------
function personalizationSection(snap, service) {
  const card = (key, id, title, text, look, why, extra = '') => `<article class="shop-look" data-shop-product="${id}"${key === 'bundle' ? ' data-shop-bundle' : ''}>${stage({ ...SAMPLE, ...look }, { size: 230, wide: true })}<div class="shop-look-text">${type('once')}<h3>${esc(title)}</h3><p>${esc(text)}</p>${extra}${priceBlock(priceOf(snap, id), 'una tantum')}<div class="shop-cta">${buyButton(id, why)}${preview(key)}</div>${whyLine(why)}</div></article>`;
  const rights = `<ul class="shop-bundle-rights">${Object.keys(PACK).map(pack => `<li><span class="shop-tag is-${packOwned(snap, pack) ? 'owned' : 'locked'}">${packOwned(snap, pack) ? `${CHECK}Posseduto` : `${LOCK}Incluso`}</span> ${esc(PACK[pack].title)}</li>`).join('')}</ul>`;
  return `<section class="shop-section" aria-labelledby="shop-looks-h"><header class="shop-lede"><div><h3 id="shop-looks-h">Personalizzazione</h3><p>Contenuti nuovi per il tuo avatar. Tutto quello che già conosci resta gratuito, e ogni categoria ha anche opzioni gratuite.</p></div></header>
    <div class="shop-looks">${card('bundle', BUNDLE, 'Pacchetto completo', 'I due pacchetti in un unico acquisto.', BUNDLE_LOOK, bundleWhy(snap, service), rights)}${card('wardrobe_presidential', PACK.wardrobe_presidential.id, PACK.wardrobe_presidential.title, `${paidItems('outfit').length} giacche e abiti, ${paidItems('trousers').length} pantaloni, ${paidItems('shoes').length} scarpe.`, SHOWCASE.wardrobe_presidential, service.reason(PACK.wardrobe_presidential.id))}${card('accessories', PACK.accessories.id, PACK.accessories.title, `${['accessory', 'wrist', 'earring', 'piercing', 'headwear'].reduce((sum, field) => sum + paidItems(field).length, 0)} pezzi tra spille, orologi, gioielli e copricapi.`, SHOWCASE.accessories, service.reason(PACK.accessories.id))}</div>
    <p class="shop-fine">Con «Ripristina acquisti» ritrovi tutto. I prezzi sono quelli indicati dallo store.</p></section>`;
}
const back = '<button type="button" class="shop-back" data-shop-detail="">' + glyph('steady', 18) + '<span>Torna alla personalizzazione</span></button>';
// the piece being tried, named: what it is, of which kind, and whether it is free, owned or part of the pack
function trying(pack, look, view, have) {
  const field = view.last?.pack === pack ? view.last.field : PREMIUM_PACKS[pack][0], id = look[field], option = PREMIUM_OPTIONS[field].find(item => item.id === id); if (!option) return '';
  const state = isFreeItem(field, id) ? 'free' : have ? 'owned' : 'locked', [tag, icon] = TAGS[state];
  return `<div class="shop-trying" aria-live="polite"><div><small>Stai provando · ${esc(PREMIUM_LABELS[field])}</small><b>${esc(option.label)}</b><span class="shop-tag is-${state}">${icon}${esc(tag)}</span></div><button type="button" class="shop-buy ghost" data-shop-sheet="${pack}:${field}:${id}">Vedi la scheda</button></div>`;
}
// the same person without the pack and with it: what the money changes, on the whole figure
const compare = view => `<div class="shop-compare" role="group" aria-label="Confronto">${[['1', 'Prima'], ['', 'Dopo']].map(([value, label]) => `<button type="button" data-shop-before="${value}" aria-pressed="${Boolean(view.before) === Boolean(value)}">${label}</button>`).join('')}</div>`;
// what the picture shows, piece by piece: nothing in the image is outside the list
const wearing = (fields, look, have) => { const rows = fields.map(field => [field, PREMIUM_OPTIONS[field].find(item => item.id === look[field])]).filter(([, item]) => item && item.id !== 'nessuno'); return rows.length ? `<p class="shop-wearing"><b>Nell’immagine</b> ${rows.map(([field, item]) => `<span class="${isFreeItem(field, item.id) ? 'is-free' : have ? 'is-owned' : ''}">${esc(item.label)}</span>`).join('')}</p>` : ''; };
function packDetail(snap, service, pack, view) {
  const spec = PACK[pack], why = service.reason(spec.id), look = { ...(view.avatar ?? SAMPLE), ...SHOWCASE[pack], ...(view.looks?.[pack] ?? {}) }, fields = PREMIUM_PACKS[pack], have = packOwned(snap, pack);
  return `<section class="shop-section shop-detail" aria-labelledby="shop-detail-h">${back}<div class="shop-detail-top"><div class="shop-fitting">${stage(view.before ? { ...(view.avatar ?? SAMPLE), ...Object.fromEntries(fields.map(field => [field, 'nessuno'])) } : look, { size: 340, label: `Anteprima: ${spec.title}` })}${compare(view)}${view.before ? '' : wearing(fields, look, have)}${trying(pack, look, view, have)}</div><div class="shop-detail-text" data-shop-product="${spec.id}">${type('once')}<h3 id="shop-detail-h">${esc(spec.title)}</h3><p>${esc(spec.text)}</p>${priceBlock(priceOf(snap, spec.id), 'una tantum')}<div class="shop-cta">${buyButton(spec.id, why)}</div>${whyLine(why)}
      ${facts([['Che cosa compri', spec.buy()], ['Come funziona', spec.how], ['Durata', PERMANENT]])}${contents([pack])}</div></div><div class="shop-gallery">${legend}${fields.map(field => rail(pack, field, look, have)).join('')}</div></section>`;
}
// every piece of a pack by name: who buys knows exactly what arrives
const pieces = pack => PREMIUM_PACKS[pack].map(field => `<div><dt>${esc(PREMIUM_LABELS[field])} <b>${paidItems(field).length}</b></dt><dd>${paidItems(field).map(id => esc(PREMIUM_OPTIONS[field].find(item => item.id === (id.id ?? id))?.label ?? '')).filter(Boolean).join(', ')}</dd></div>`).join('');
const contents = (packs, open = false) => packs.map(pack => `<details class="shop-contents"${open ? ' open' : ''}><summary>${esc(PREMIUM_PACK_TITLES[pack])}: tutti i pezzi</summary><p>Ogni capo è un pezzo singolo: lo combini come vuoi con gli altri.</p><dl>${pieces(pack)}</dl></details>`).join('');
function bundleDetail(snap, service) {
  const why = bundleWhy(snap, service);
  return `<section class="shop-section shop-detail" aria-labelledby="shop-detail-h">${back}<div class="shop-detail-top">${stage({ ...SAMPLE, ...BUNDLE_LOOK }, { size: 340, label: 'Anteprima: Pacchetto completo' })}<div class="shop-detail-text" data-shop-product="${BUNDLE}">${type('once')}<h3 id="shop-detail-h">Pacchetto completo</h3><p>Guardaroba Presidenziale e Accessori Politici in un unico acquisto: tutti i pezzi premium dei due pacchetti per l’avatar del tuo politico.</p>${priceBlock(priceOf(snap, BUNDLE), 'una tantum')}<div class="shop-cta">${buyButton(BUNDLE, why)}</div>${whyLine(why)}
      ${facts([['Che cosa comprende', Object.values(PREMIUM_PACKS).flat().map(field => `${PREMIUM_LABELS[field]}: ${paidItems(field).length} pezzi premium`)], ['Durata', PERMANENT]])}${contents(Object.keys(PACK))}<div class="shop-cta">${preview('wardrobe_presidential', 'Prova il guardaroba')}${preview('accessories', 'Prova gli accessori')}</div></div></div></section>`;
}
// ---------- the season: what it holds, on the figure; level, claims and missions are in the profile. No store product exists for Premium: said, never a buy button ----------
const SEASON_LOOK = Object.freeze({ outfit: 'legislatura', trousers: 'legislatura', shoes: 'legislatura', wrist: 'cronografo-aula' });
function passSection() {
  return `<section class="shop-section" aria-labelledby="shop-pass-h"><div class="shop-hero">${stage({ ...SAMPLE, ...SEASON_LOOK }, { size: 330, wide: true, label: 'Il look «Legislatura», premio del livello 30 Premium' })}
      <div class="shop-hero-text">${type('season')}<h3 id="shop-pass-h">Politicando Pass</h3><p>Giocando guadagni XP e sali di livello. Ogni ricompensa riscattata resta tua anche a stagione finita.</p><div class="shop-cta"><button type="button" class="shop-buy" data-shop-hub="pass">Apri il Pass</button><button type="button" class="shop-buy ghost" data-shop-sheet="pass:premium:30">Vedi il look completo</button></div></div></div>
    <div class="shop-tiles"><article class="shop-tile">${type('free')}<h3>Percorso gratuito</h3>${list(['15 ricompense, una ogni due livelli', 'Buoni per le tue carriere, un titolo, una cornice', 'Al livello 30 il trofeo della Prima Legislatura'])}</article><article class="shop-tile">${type('season')}<h3>Percorso Premium</h3>${list(['Una ricompensa a ogni livello, oltre a quelle gratuite', 'Abiti, cornici, ambienti e animazioni che non si trovano nel Negozio', 'Al livello 30 il look Legislatura e 30 giorni di Ad-Free'])}<p class="shop-tile-state">${glyph('shield', 14)}<span>Premium non è ancora in vendita</span></p></article></div>
    <p class="shop-fine">Il Pass non vende livelli né XP e non dà vantaggi nelle partite Multiplayer.</p></section>`;
}
// ---------- the special modes: what they are, owned or closed. No product exists for them in the stores: nothing to buy, nothing promised, and without the right a new career does not start (data/mode-access.js) ----------
function modesSection(snap) {
  const offer = modeOffer({ entitlements: snap.entitlements });
  return `<section class="shop-section" aria-labelledby="shop-modes-h"><header class="shop-lede"><div>${type('mode')}<h3 id="shop-modes-h">Modalità alternative</h3><p>Due carriere fuori dalla Repubblica di oggi. Non fanno parte del Politicando Pass.</p></div></header>
    <div class="shop-modes">${MODE_PRODUCTS.map(item => `<article class="shop-mode is-${item.id}"><span class="shop-mode-art">${glyph(item.icon, 38)}</span><div><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p>${list(item.points)}</div><p class="shop-tile-state${offer.owned.includes(item.id) ? ' is-owned' : ' is-locked'}">${offer.owned.includes(item.id) ? CHECK : LOCK}<span>${offer.owned.includes(item.id) ? 'Posseduta: la scegli da «Nuova partita»' : 'Bloccata · non ancora disponibile all’acquisto'}</span></p></article>`).join('')}</div>
    <p class="shop-fine">Le carriere già iniziate restano sempre apribili, qualunque cosa cambi in futuro.</p></section>`;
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
    e.accessories?.active && ['trophy', 'Accessori Politici', 'Accessori, orologi, orecchini, piercing e copricapi sbloccati nell’editor dell’avatar', 'Permanente'],
    bought > 0 && ['wallet', 'Pacchetti di fondi', bought === 1 ? '1 acquisto registrato' : `${bought} acquisti registrati`, 'Fondi']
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
  const tab = SHOP_TABS.some(([id]) => id === view.tab && (id !== 'pass' || view.pass)) ? view.tab : 'evidenza', detail = tab === 'personalizzazione' ? view.detail : null;
  const body = { evidenza: () => featured(snap, service, view), pass: passSection, adfree: () => adFreeSection(snap, service), fondi: () => fundsSection(snap, service, view.careerLabel), archivio: () => archiveSection(snap, service), modalita: () => modesSection(snap), acquisti: () => purchasesSection(snap),
    personalizzazione: () => (detail === 'bundle' ? bundleDetail(snap, service) : PACK[detail] ? packDetail(snap, service, detail, view) : personalizationSection(snap, service)) }[tab]();
  const gate = snap.native && !snap.loggedIn ? '<div class="shop-gate" role="note"><p>Per acquistare serve un account: gli acquisti restano legati a te e li ritrovi su ogni dispositivo.</p><button type="button" class="shop-buy" data-shop-login>Accedi o crea un account</button></div>' : '';
  const soon = !snap.native ? '<p class="shop-banner">Prezzi e acquisti disponibili nell’app</p>' : snap.loggedIn && !snap.purchasesEnabled ? '<p class="shop-banner">Acquisti non ancora attivi.</p>' : '';
  const note = snap.message ? `<p class="shop-notice is-${esc(snap.message.kind)}" role="status">${esc(snap.message.text)}</p>` : '';
  return `<div class="shop-sheet" role="dialog" aria-modal="true" aria-labelledby="shop-title" tabindex="-1">
    <header class="shop-head"><div class="shop-head-text"><span class="shop-kicker">POLITICANDO 2026</span><h2 id="shop-title">Negozio</h2></div><button type="button" class="shop-close" data-shop-close aria-label="Chiudi il negozio">×</button></header>
    <nav class="shop-tabs" role="tablist" aria-label="Categorie">${SHOP_TABS.filter(([id]) => id !== 'pass' || view.pass).map(([id, label, ico]) => `<button type="button" role="tab" class="shop-tab${id === tab ? ' is-on' : ''}" aria-selected="${id === tab}" data-shop-tab="${id}">${glyph(ico, 18)}<span>${esc(label)}</span></button>`).join('')}</nav>
    <div class="shop-body" data-tab="${tab}">${gate}${soon}${note}${body}</div></div>`;
}
