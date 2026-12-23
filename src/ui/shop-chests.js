// «Casse» in the shop: three products, each with what it gives BEFORE the price is accepted. The objects are the ones the Worker would give this account now (GET /api/account/deposit/chest/shop); without an account the ones of a new
// account. The only draw is the one of the silver chest, and its odds stand beside the price with the rule for what is already owned. No price is written here: the store's, or on the private TEST site the trial one of the server.
import { CHEST_PRODUCTS, CHEST_SALE_AUTHORIZED } from '../data/billing-catalog.js?v=20261223-8';
import { CHEST_KINDS, COMPENSATION, COLLECTIONS, RARITY, promiseOf } from '../data/chests.js?v=20261223-8';
import { ITEM_BY_ID } from '../data/cosmetics.js?v=20261223-8';
import { chestSvg } from './prize-art.js?v=20261223-8';
import { itemPicture, prizeArt, prizeKind, prizeName, prizeText } from './prize-view.js?v=20261223-8';
import { pieceName } from './item-where.js?v=20261223-8';
import { amountOf, esc, glyph, resourceName } from './hub-kit.js?v=20261223-8';

const PLAY = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M4.500 2.800V13.200L13 8Z" fill="currentColor"/></svg>';
const NATURE = Object.freeze({ true: ['Un premio certo e uno a sorte', 'is-draw'], false: ['Contenuto certo, nessuna estrazione', 'is-certain'] });
const DUPLICATE = Object.freeze({
  argento: 'Un oggetto che hai già non esce di nuovo: l’estrazione sceglie solo fra quelli che ti mancano. Se li hai tutti, al posto dell’oggetto ricevi un buono di fondi.',
  tricolore: 'Ricevi i primi tre oggetti della collezione che non hai ancora. Quando te ne mancano meno di tre, ogni posto rimasto diventa un buono di fondi.',
  presidenziale: 'Se possiedi già uno dei tre pezzi, al suo posto ricevi un buono di fondi. Con tutti e tre non serve ricomprarla.'
});
export const offerOf = (view, product) => view.chests?.offers?.find(item => item.id === product.id) ?? { id: product.id, promise: promiseOf(product.chest, { edition: product.edition }), complete: false };
const card = (prize, avatar, edition) => { const move = prize.kind === 'oggetto' && ITEM_BY_ID[prize.id]?.animated, body = `<span class="sc-pic">${prizeArt(prize, avatar, 132)}</span><b>${esc(prizeName(prize))}</b><small>${esc(prizeKind(prize))}</small>${prize.compensation ? `<small class="sc-instead">${esc(prizeText(prize))}</small>` : ''}${move ? `<em class="sc-move">${PLAY}<span>Guarda animazione</span></em>` : ''}`; return prize.kind === 'oggetto' ? `<li class="sc-item"><button type="button" data-shop-sheet="cassa:${edition ?? 'argento'}:${esc(prize.id)}"${move ? ' data-shop-play' : ''} aria-label="${esc(`${prizeName(prize)}, ${prizeKind(prize)}: ${move ? 'guarda animazione' : 'vedi la scheda'}`)}">${body}</button></li>` : `<li class="sc-item"><div>${body}</div></li>`; };
const odds = (promise, avatar) => `<div class="sc-odds"><h4>Il secondo premio, a sorte</h4><ul>${promise.odds.map(row => `<li><b>${row.percent}%</b><span class="sc-bar" aria-hidden="true"><i style="width:${row.percent}%"></i></span><span>${row.prize.kind === 'oggetto' ? (row.left.length ? 'Un oggetto Argento che non hai' : `${esc(amountOf(COMPENSATION.argento))}, perché hai già tutti gli oggetti`) : `${esc(amountOf(row.prize))} · ${esc(resourceName(row.prize.type))}`}</span></li>`).join('')}</ul>${(() => { const left = promise.odds.find(row => row.left)?.left ?? []; return left.length ? `<div class="sc-pool"><small>Gli oggetti possibili, tutti con la stessa probabilità</small><ul>${left.map(id => `<li><button type="button" data-shop-sheet="cassa:argento:${esc(id)}"><span>${itemPicture(id, avatar, 84)}</span><small>${esc(pieceName(id))}</small></button></li>`).join('')}</ul></div>` : ''; })()}</div>`;
// price and button of a chest: bought from the store when its sale is open, tried without paying on the private TEST site, otherwise not on sale, with the ways to win one
function action(product, offer, snap, view, buy) {
  const price = snap.products?.[product.id]?.formattedPrice ?? null, busy = view.chestBusy === product.id;
  if (offer.complete) return `<span class="shop-owned">${glyph('shield', 16)}<span>Hai già tutti gli oggetti</span></span>`;
  if (view.chests?.test) return `${offer.trialPrice ? `<p class="shop-price">${esc(offer.trialPrice)}<small>prezzo di prova</small></p>` : ''}<button type="button" class="shop-buy" data-shop-chest-try="${product.id}"${view.chestBusy ? ' disabled aria-busy="true"' : ''}>${busy ? 'Registro la cassa…' : 'Prova l’acquisto'}</button><p class="shop-why">Ambiente di prova: nessun pagamento, prezzo non definitivo.</p>`;
  if (!CHEST_SALE_AUTHORIZED) return `<button type="button" class="shop-buy" disabled aria-disabled="true" data-shop-product="${product.id}">Non ancora in vendita</button>`;
  return `${price ? `<p class="shop-price">${esc(price)}<small>una cassa</small></p>` : ''}${buy(product.id)}`;
}
const TITLES = Object.freeze({ argento: 'Raro', tricolore: 'Prestigioso', presidenziale: 'Esclusivo' });
export function chestSection(snap, view, { buy }) {
  const avatar = view.avatar ?? {}, won = view.chestWon;
  const panels = CHEST_PRODUCTS.map(product => {
    const kind = CHEST_KINDS[product.chest], offer = offerOf(view, product), [nature, tone] = NATURE[product.draw], left = product.edition === 'bandiera' ? COLLECTIONS.bandiera.items.length : 0;
    return `<article class="sc-panel is-${product.chest}" data-shop-chest="${product.id}" aria-labelledby="sc-${product.chest}"><div class="sc-side"><div class="sc-art">${chestSvg(product.chest, { size: 216 })}</div><span class="sc-rarity">${esc(RARITY[kind.rarity] ?? TITLES[product.chest])}</span><h3 id="sc-${product.chest}">${esc(kind.name)}</h3><p>${esc(kind.text)}</p></div>
      <div class="sc-main"><p class="sc-nature ${tone}">${glyph(product.draw ? 'split' : 'shield', 16)}<span>${nature}</span></p><h4>${product.draw ? 'Il primo premio, sempre' : left ? 'Che cosa ricevi adesso' : 'I tre premi, sempre questi'}</h4><ul class="sc-items">${offer.promise.certain.map(prize => card(prize, avatar, product.edition)).join('')}</ul>${product.draw ? odds(offer.promise, avatar) : ''}${left ? `<p class="shop-fine">Collezione «${esc(COLLECTIONS.bandiera.name)}», ${left} oggetti: due casse per averli tutti.</p>` : ''}
      <div class="sc-buy">${action(product, offer, snap, view, buy)}</div><p class="sc-rule"><b>Se hai già qualcosa</b> <span>${DUPLICATE[product.chest]} <em>Ogni buono vale ${esc(amountOf(COMPENSATION[product.chest]))}.</em></span></p></div></article>`;
  }).join('');
  return `<section class="shop-section" aria-labelledby="shop-chests-h"><header class="shop-lede"><div><h3 id="shop-chests-h">Casse</h3><p>Ogni acquisto è una cassa nel tuo Deposito premi: la apri quando vuoi. Qui sotto c’è tutto quello che può contenere, prima di scegliere.</p></div></header>
    ${won ? `<div class="shop-credit" role="status"><div><strong>${esc(CHEST_KINDS[won.kind].name)}</strong> <span>è nel tuo Deposito premi</span></div><button type="button" class="shop-buy" data-shop-chest-open="${esc(won.id)}">Apri ora</button></div>` : ''}${view.chestError ? `<p class="shop-notice is-error" role="alert">${esc(view.chestError)}</p>` : ''}${panels}
    <p class="shop-fine">Le casse si vincono anche giocando: con cinque premi del giorno in una settimana, con il Politicando Pass e con la classifica di stagione. I buoni valgono per una carriera sola, che scegli tu. Nessuna cassa dà punti, azioni o vantaggi nel Multiplayer.</p></section>`;
}
// the three chests on the first page: the way to the section, with the nature of the contents already said
export const chestTiles = view => `<div class="sc-tiles">${CHEST_PRODUCTS.map(product => { const kind = CHEST_KINDS[product.chest]; return `<button type="button" class="sc-tile is-${product.chest}" data-shop-tab="casse"><span>${chestSvg(product.chest, { size: 132 })}</span><b>${esc(kind.name)}</b><small>${NATURE[product.draw][0]}</small>${offerOf(view, product).complete ? '<em>Hai già tutti gli oggetti</em>' : ''}</button>`; }).join('')}</div>`;
