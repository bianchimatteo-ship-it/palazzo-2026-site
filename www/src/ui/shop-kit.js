// What the pages of the shop share: the state of a product and its one action, the price returned by the store, the character on its stage, the two packs of the avatar.
import { AD_FREE, getProduct, missingInstead } from '../data/billing-catalog.js?v=20261228-2';
import { DEFAULT_AVATAR, PREMIUM_ENTITLEMENT, PREMIUM_PACKS, paidItems } from '../core/avatar.js?v=20261228-2';
import { avatarFullSvg } from './stage-art.js?v=20261228-2';
import { niche } from './profile-art.js?v=20261228-2';
import { glyph } from './visuals.js?v=20261228-2';
import { esc } from './charts.js?v=20261228-2';

export const RECOMMENDED = Object.freeze({ adfree: 'six-months', fondi: 'politicando_funds_40000', archivio: 'politicando_archive_plus', personalizzazione: 'politicando_wardrobe_presidential' });
export const euro = value => `${String(Math.round(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`;
export const dateText = ms => Number.isFinite(ms) ? new Intl.DateTimeFormat(/^en/i.test(globalThis.document?.documentElement?.lang ?? '') ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms)) : '';
export const SAMPLE = { ...DEFAULT_AVATAR, face: 'maschile', skin: 'chiara', hair: 'castano', jacket: 'blu' };
// what kind of purchase it is, said on every product
export const TYPE = Object.freeze({ once: ['Una tantum', 'shop-type is-once'], sub: ['Abbonamento', 'shop-type is-sub'], funds: ['Fondi personali', 'shop-type is-funds'], free: ['Gratis', 'shop-type is-free'], mode: ['Modalità', 'shop-type is-mode'], day: ['Una giornata', 'shop-type is-free'], season: ['Stagione', 'shop-type is-season'] });
export const type = key => `<span class="${TYPE[key][1]}">${TYPE[key][0]}</span>`;
// the line under a button that cannot be pressed: why, and what to expect (the price above stays visible: it is the store's)
export const WHY_TEXT = Object.freeze({ closed: 'Acquisti non ancora attivi. Il prezzo è quello dello store.', soon: 'Questo prodotto non è ancora disponibile sullo store.', web: 'Si acquista dall’app per Android e iPhone.', offline: 'Il servizio non ha risposto: controlla la rete e riapri il Negozio.', partial: 'Ne possiedi già una parte: ti basta quello che manca.' });
// the word on a button that cannot be pressed: what is missing, when it is known
const NOT_NOW = Object.freeze({ web: 'Nell’app', closed: 'Non ancora attivo', offline: 'Non raggiungibile' });
export const whyLine = why => (WHY_TEXT[why] ? `<p class="shop-why">${esc(WHY_TEXT[why])}</p>` : '');
export const owned = id => `<span class="shop-owned" data-shop-product="${esc(id)}">${glyph('shield', 16)}<span>Posseduto</span></span>`;
// the button follows WHY the product can or cannot be bought (service.reason): never a buy button for a product the service does not offer
export const buyButton = (id, why, { offer = null, label = 'Acquista' } = {}) => why === 'owned' ? owned(id)
  : why === 'partial' ? partialButton(id)
  : why === 'login' ? `<button type="button" class="shop-buy cta-main" data-shop-login data-shop-product="${esc(id)}">Accedi per acquistare</button>`
  : why === 'available' ? `<button type="button" class="shop-buy cta-main" data-shop-buy="${esc(id)}" data-shop-product="${esc(id)}"${offer ? ` data-shop-offer="${esc(offer)}"` : ''}>${esc(label)}</button>`
  : `<button type="button" class="shop-buy cta-main" disabled aria-disabled="true" data-shop-product="${esc(id)}">${NOT_NOW[why] ?? 'Non disponibile'}</button>`;
export const priceBlock = (price, per = '') => (price ? `<p class="shop-price">${esc(price)}${per ? `<small>${esc(per)}</small>` : ''}</p>` : '');
export const list = items => `<ul class="shop-list">${items.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
export const facts = rows => `<div class="shop-facts">${rows.map(([title, items]) => `<section><h4>${esc(title)}</h4>${list(items)}</section>`).join('')}</div>`;
// the character on its stage: a niche of the palace, drawn here; the clothes are the ones of the game
export const stage = (look, { size = 260, label = '', wide = false } = {}) => `<div class="shop-stage"${label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true"'}>${niche({ wide })}${avatarFullSvg(look, { size, label: '', preview: true })}</div>`;

export const LOCK = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false"><rect x="3" y="7" width="10" height="7" rx="1.8" fill="currentColor"/><path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
export const CHECK = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false"><path d="M3 8.4l3.2 3.2L13 4.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const SHOWCASE = Object.freeze({
  wardrobe_presidential: { outfit: 'doppiopetto', trousers: 'gessato', shoes: 'oxford-lucide' },
  accessories: { outfit: 'nessuno', accessory: 'medaglia-merito', wrist: 'orologio-oro', earring: 'perla', piercing: 'helix' }
});
export const BUNDLE_LOOK = Object.freeze({ outfit: 'presidenziale', trousers: 'gessato', shoes: 'oxford-lucide', accessory: 'spilla-tricolore', wrist: 'orologio-oro' });
export const PACK = Object.freeze({
  wardrobe_presidential: { id: 'politicando_wardrobe_presidential', title: 'Guardaroba Presidenziale', text: 'Giacche, pantaloni e scarpe premium, coordinati tra loro: dal doppiopetto istituzionale allo smoking, dalle scarpe oxford a quelle di vernice da cerimonia, fino all’alta uniforme militare, al manto del sovrano e all’abito di corte della sovrana.', buy: () => [`${countOf('wardrobe_presidential')} capi singoli, non un solo completo: giacche e abiti, pantaloni, scarpe`, 'Giacca, pantaloni e scarpe si scelgono uno per uno e si combinano con i capi gratuiti', 'Vestono il volto maschile e quello femminile'], how: ['Tocca un pezzo per vederlo subito indosso: puoi provarlo prima di acquistare', 'Dopo l’acquisto lo scegli dall’editor dell’avatar: si indossa un pezzo per tipo', 'Cambia solo l’aspetto: gli abiti, i pantaloni e le scarpe gratuiti restano gratuiti'], not: ['Spille, medaglie, orologi, gioielli e copricapi: sono negli Accessori Politici', 'I completi del Politicando Pass e delle casse'] },
  accessories: { id: 'politicando_accessories', title: 'Accessori Politici', text: 'Spille, medaglie, cravatte e pochette, più orologi e bracciali da polso, orecchini e piercing, cappelli, berretti militari, feluche, diademi e corone per completare lo stile del tuo politico.', buy: () => [`${countOf('accessories')} accessori singoli: niente abiti in questo pacchetto`, 'Si indossano sopra qualunque abito, anche gratuito', 'Uno per tipo alla volta: petto, polso, orecchini, piercing, copricapo'], how: ['Tocca un accessorio per vederlo subito indosso: puoi provarlo prima di acquistare', 'Dopo l’acquisto lo scegli dall’editor dell’avatar', 'Cambia solo l’aspetto: gli accessori gratuiti restano gratuiti'], not: ['Giacche, abiti, pantaloni e scarpe: sono nel Guardaroba Presidenziale', 'Gli accessori del Politicando Pass e delle casse'] }
});
export const countOf = pack => PREMIUM_PACKS[pack].reduce((sum, field) => sum + paidItems(field).length, 0);
export const FITS = ['Volti maschili e femminili, tutte le carriere, il profilo e il Multiplayer', 'Serve un account Politicando: l’acquisto resta legato a quello'];
export const PERMANENT = ['Acquisto permanente: resta tuo', 'Lo ritrovi con «Ripristina acquisti»'];
export const BUNDLE = 'politicando_presidential_bundle', COMPLETE = 'politicando_complete_bundle', REACTIONS_PACK = 'politicando_reactions_pack';
// who already owns a part of a bundle is led to the product that holds what is missing (data/billing-catalog.js missingInstead), with its own page and its own price from the store
const PAGE_OF = Object.freeze({ politicando_wardrobe_presidential: ['data-shop-detail="wardrobe_presidential"', 'Vedi il Guardaroba'], politicando_accessories: ['data-shop-detail="accessories"', 'Vedi gli Accessori'], politicando_mode_monarchia: ['data-shop-tab="modalita"', 'Vedi la Monarchia assoluta'], politicando_mode_crisi: ['data-shop-tab="modalita"', 'Vedi la Crisi di regime'], politicando_presidential_bundle: ['data-shop-detail="bundle"', 'Vedi il Pacchetto Avatar'], politicando_archive_plus: ['data-shop-tab="archivio"', 'Vedi Archivio Plus'] });
let rightsNow = () => false;
const partialButton = id => { const next = missingInstead(getProduct(id), rightsNow) ?? []; return next.map(item => `<button type="button" class="shop-buy cta-main" ${PAGE_OF[item][0]} data-shop-missing="${item}">${PAGE_OF[item][1]}</button>`).join(''); };
export const setShopRights = snap => { rightsNow = key => Boolean(snap.entitlements?.[key]?.active); };
export const priceOf = (snap, id) => snap.products[id]?.formattedPrice ?? null;
export const packOwned = (snap, pack) => Boolean(snap.entitlements?.[PREMIUM_ENTITLEMENT[PREMIUM_PACKS[pack][0]]]?.active);
// A bundle is not sold to who already owns a part of it: they would pay again for what they have (service.reason says «partial»).
export const bundleWhy = (snap, service, id = BUNDLE) => (missingInstead(getProduct(id), key => Boolean(snap.entitlements?.[key]?.active)) ? 'partial' : service.reason(id));
export const planOffers = snap => AD_FREE.basePlans.map(plan => ({ plan, offer: (snap.products[AD_FREE.id]?.offers ?? []).find(item => item.basePlanId === plan.id) ?? null }));
