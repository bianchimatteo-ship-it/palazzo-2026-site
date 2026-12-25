// «Compra tutto» in the first page of the shop, in the same card as «Pacchetto Completo» (which stays what it is): what it holds, thing by thing, and the ONE reason why it can or cannot be bought now, as the Worker says it
// (GET /api/account/bundle). No price unless the store gave one, no comparison with the sum of the parts, no crossed-out price.
import { MEGA_PRODUCT } from '../data/billing-catalog.js?v=20261225-5';
import { chestSvg, reactionSvg } from './prize-art.js?v=20261225-5';
import { glyph } from './visuals.js?v=20261225-5';
import { esc } from './charts.js?v=20261225-5';
import { CHECK, buyButton, dateText, euro, priceBlock, priceOf, type, whyLine } from './shop-kit.js?v=20261225-5';
const FX = MEGA_PRODUCT.effect, token = `<img src="${new URL('../art/gettone-ruota.webp?v=20261225-5', import.meta.url).href}" width="34" height="34" alt="">`;
const REASON = Object.freeze({ partial: 'Possiedi già una parte di questi contenuti: non te lo vendiamo una seconda volta. Quello che ti manca lo trovi nelle altre sezioni.', season: 'Contiene il Pass della Stagione 1: si potrà avere solo mentre la stagione è in corso.', closed: 'Non è ancora in vendita.' });
// one row for each content; `key` is the one of the delivery the Worker reads back
const ROWS = [
  ['pass', () => glyph('route', 24), 'Politicando Pass Premium', 'Tutta la Stagione 1, solo quella'], ['wheel', () => token, 'Una giornata di Ruota Premium', 'Quattro giri in più, nel giorno che scegli tu'],
  ['funds', () => glyph('wallet', 24), `${euro(FX.funds)} di fondi personali`, 'Nel Deposito premi, per una carriera a scelta'], ['adfree', () => glyph('shield', 24), 'Un anno di Ad-Free', 'Niente pubblicità automatica per 365 giorni'],
  ['wardrobe_presidential', () => glyph('user', 24), 'Guardaroba Presidenziale', 'Giacche, pantaloni e scarpe premium'], ['accessories', () => glyph('trophy', 24), 'Accessori Politici', 'Spille, medaglie, orologi, copricapi'],
  ['reactions_pack', () => reactionSvg('react-esultanza', 36), 'Pacchetto Reazioni', '15 reazioni animate'], ['chests', () => chestSvg('tricolore', { size: 40 }), 'Tre casse', 'Una Argento, una Tricolore, una Presidenziale'],
  ['archive_plus', () => glyph('book', 24), 'Archivio Plus', '5 slot manuali in più'], ['mode_monarchia', () => glyph('crown', 24), 'Monarchia assoluta', 'Modalità alternativa'], ['mode_crisi', () => glyph('alert', 24), 'Crisi di regime e colpo di Stato', 'Modalità alternativa']
];
export function megaCard(snap, service, view) {
  const mega = view.mega ?? null, delivery = mega?.delivery?.state === 'consegnato' ? mega.delivery : null, had = key => (delivery ? (key === 'chests' ? delivery.contents.filter(item => item.id.startsWith('chest-')).every(item => item.ok) : delivery.contents.find(item => item.id === key)?.ok) : mega?.owned?.includes(key));
  const reason = !snap.loggedIn ? 'login' : mega?.reason ?? 'closed', store = service.reason(MEGA_PRODUCT.id), price = priceOf(snap, MEGA_PRODUCT.id), canTry = mega?.test && reason === 'available';
  const act = delivery ? `<p class="shop-tile-state">${CHECK}<span>Consegnato il ${esc(dateText(Date.parse(delivery.at)))}</span></p><div class="shop-cta"><button type="button" class="shop-buy" data-shop-hub="premi">Apri il deposito</button></div>`
    : canTry ? `<div class="shop-cta"><button type="button" class="shop-buy" data-shop-mega-try${view.megaBusy ? ' disabled aria-busy="true"' : ''}>${view.megaBusy ? 'Consegna in corso…' : 'Prova senza pagare'}</button></div><p class="shop-why">Solo su questo sito di TEST: consegna tutto davvero, senza pagamento e senza registrare un acquisto.</p>`
      : reason === 'login' ? `<div class="shop-cta">${buyButton(MEGA_PRODUCT.id, 'login')}</div>` : reason === 'available' ? `<div class="shop-cta">${buyButton(MEGA_PRODUCT.id, store)}</div>${whyLine(store)}` : `<div class="shop-cta"><button type="button" class="shop-buy" disabled aria-disabled="true">Non disponibile</button></div><p class="shop-why">${esc(REASON[reason] ?? REASON.closed)}</p>`;
  return `<article class="shop-complete is-mega" data-shop-product="${MEGA_PRODUCT.id}"><div>${type('once')}<h3>Compra tutto</h3><p>Il Pass della stagione, le due modalità, l’avatar completo, le reazioni, le casse e un anno senza pubblicità, in un acquisto solo.</p>${priceBlock(price, 'una tantum')}${act}${delivery ? '' : '<p class="shop-odds"><span>Le casse e la Ruota danno premi casuali.</span> <button type="button" class="shop-link" data-shop-tab="casse">Probabilità delle casse</button> <button type="button" class="shop-link" data-shop-odds="ruota">Probabilità della Ruota</button></p>'}${view.megaError ? `<p class="shop-notice is-warn" role="alert">${esc(view.megaError)}</p>` : ''}</div>
      <ul>${ROWS.map(([key, art, title, text]) => { const own = Boolean(had(key)); return `<li class="${own ? 'is-owned' : ''}"><span class="sg-art" aria-hidden="true">${art()}</span><b>${esc(title)}</b><small>${esc(text)}</small>${own ? `<span class="shop-tag is-owned">${CHECK}<span>${delivery ? 'Consegnato' : 'Posseduto'}</span></span>` : ''}</li>`; }).join('')}</ul></article>`;
}
