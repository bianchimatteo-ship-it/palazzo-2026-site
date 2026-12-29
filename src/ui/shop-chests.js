// «Casse» in the shop: three products, each with what it gives BEFORE the price is accepted: the certain part (with its range, when the amount is drawn), the kinds of prize that the service chooses, how the collections of this account stand (GET
// /api/account/deposit/chest/shop; without an account the ones of a new account; the odds are one touch away, on «Informazioni e probabilità», ui/wheel-odds.js) and all the objects that can come out, each with its sheet and its animation. No price is written here: the store's, or on the private TEST site the trial one.
import { CHEST_PRODUCTS } from '../data/billing-catalog.js?v=20261228-2';
import { ALTERNATIVE, CHEST_KINDS, COLLECTIONS, PRESIDENTIAL_INSTEAD, RARITY, newItemsOf, promiseOf } from '../data/chests.js?v=20261228-2';
import { ITEM_BY_ID } from '../data/cosmetics.js?v=20261228-2';
import { chestSvg } from './prize-art.js?v=20261228-2';
import { collectionsHtml, itemPicture, kindsHtml, natureOf, prizeArt, prizeKind, prizeName, prizeText } from './prize-view.js?v=20261228-2';
import { pieceKind, pieceName } from './item-where.js?v=20261228-2';
import { amountOf, esc, glyph, resourceName } from './hub-kit.js?v=20261228-2';
import { LOCK } from './shop-kit.js?v=20261228-2';

const PLAY = '<svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M4.500 2.800V13.200L13 8Z" fill="currentColor"/></svg>';
const CERTAIN = Object.freeze({ argento: 'Il primo premio, sempre', tricolore: 'Tre risorse, sempre', presidenziale: 'Quattro risorse, sempre' });
const SET = Object.freeze({ argento: ['argento', 'La collezione Argento'], tricolore: ['bandiera', 'La collezione «Bandiera»'], presidenziale: ['colle', 'La collezione «Colle»'] });
const RULE = Object.freeze({
  argento: 'Finché ti manca un oggetto Argento, ne ricevi sempre uno che non hai. Con la collezione completa, al suo posto c’è una risorsa.',
  tricolore: 'Finché ti manca un oggetto «Bandiera», ne ricevi sempre uno che non hai. Con la collezione completa, al suo posto c’è una risorsa.',
  presidenziale: 'Finché ti mancano oggetti «Colle» ne ricevi due diversi, mai uno che hai già. Se te ne manca uno solo ricevi quello e una risorsa; con la collezione completa, due risorse.'
});
// the one we suggest: three certain resources, useful in every career, and an object
const ADVISED = 'tricolore', ADVICE = '<span class="sc-advice">Consigliata</span>';
export const offerOf = (view, product) => view.chests?.offers?.find(item => item.id === product.id) ?? { id: product.id, promise: promiseOf(product.chest, { edition: product.edition }), complete: false };
const moves = id => ITEM_BY_ID[id]?.animated || id === 'win-argento';
const card = (prize, avatar, kind) => { const move = prize.kind === 'oggetto' && moves(prize.id), body = `<span class="sc-pic">${prizeArt(prize, avatar, 132)}</span><b${prize.kind === 'buono' ? ' class="is-amount"' : ''}>${esc(prizeName(prize))}</b><small>${esc(prizeKind(prize))}</small>${prize.compensation ? `<small class="sc-instead">${esc(prizeText(prize))}</small>` : ''}${move ? `<em class="sc-move">${PLAY}<span>Guarda animazione</span></em>` : ''}`; return prize.kind === 'oggetto' ? `<li class="sc-item"><button type="button" data-shop-sheet="cassa:${kind}:${esc(prize.id)}"${move ? ' data-shop-play' : ''} aria-label="${esc(`${prizeName(prize)}, ${prizeKind(prize)}: ${move ? 'guarda animazione' : 'vedi la scheda'}`)}">${body}</button></li>` : `<li class="sc-item is-${prize.type}"><div>${body}</div></li>`; };
// the certain part: the objects first, then the resources, each group in a row of its own when there are both
const row = (prizes, avatar, kind) => `<ul class="sc-items is-${prizes.length}">${prizes.map(prize => card(prize, avatar, kind)).join('')}</ul>`;
const lists = (certain, avatar, kind) => (certain.length > 4 ? `${row(certain.slice(0, 4), avatar, kind)}<h4>Al posto degli oggetti</h4>${row(certain.slice(4), avatar, kind)}` : row(certain, avatar, kind));
const insteadText = kind => (kind === 'presidenziale' ? `<em class="sc-swaps">${PRESIDENTIAL_INSTEAD.map(prize => `${esc(amountOf(prize))} <span>${esc(resourceName(prize.type))}</span>`).join(' · ')}</em>` : `<em>${esc(amountOf(ALTERNATIVE[kind]))}</em>`);
// every object of the collection, the ones that can come out now first: each opens its sheet, where it moves
function pool(product, promise, avatar) {
  const [collection, title] = SET[product.chest], now = new Set(newItemsOf(promise)), all = COLLECTIONS[collection].items, list = [...all.filter(id => now.has(id)), ...all.filter(id => !now.has(id))];
  return `<div class="sc-pool"><h4>${esc(title)}</h4><ul>${list.map(id => `<li><button type="button" data-shop-sheet="cassa:${product.chest}:${esc(id)}"${moves(id) ? ' data-shop-play' : ''} aria-label="${esc(`${pieceName(id)}, ${pieceKind(id)}`)}"><span>${itemPicture(id, avatar, 84)}${moves(id) ? `<i>${PLAY}</i>` : ''}</span><b>${esc(pieceName(id))}</b><small>${esc(pieceKind(id))}</small></button></li>`).join('')}</ul></div>`;
}
// price and button of a chest: bought from the store when its sale is open, tried without paying on the private TEST site, otherwise not on sale, with the ways to win one
const cta = (label, extra = '', tone = '') => `<button type="button" class="primary-button is-hero sc-cta cta-main${tone}"${extra}>${label}</button>`;
function action(product, offer, snap, view, buy) {
  // a chest of this kind already waits in the deposit: opening it comes first, whatever its origin
  const mine = (view.chestsWaiting ?? []).filter(item => item.kind === product.chest), own = mine.length ? `<div class="sc-own">${cta(mine[0].state === 'disponibile' ? 'Apri la tua cassa' : 'Guarda i premi', ` data-shop-chest-open="${esc(mine[0].id)}"`)}<p class="shop-why">${mine.length === 1 ? 'Ne hai una nel Deposito premi.' : `Ne hai ${mine.length} nel Deposito premi.`}</p></div>` : '';
  return `${own}${sale(product, offer, snap, view, buy)}<button type="button" class="shop-link sc-odds" data-shop-odds="${product.id}" aria-haspopup="dialog">Informazioni e probabilità</button>`;
}
function sale(product, offer, snap, view, buy) {
  const price = snap.products?.[product.id]?.formattedPrice ?? null, busy = view.chestBusy === product.id;
  const full = offer.complete ? '<p class="shop-why">Hai già tutti gli oggetti di questa cassa: riceveresti solo risorse.</p>' : '';
/*<test>*/  if (view.chests?.test) return `${offer.trialPrice ? `<p class="shop-price">${esc(offer.trialPrice)}<small>prezzo di prova</small></p>` : ''}${cta(busy ? 'Registro la cassa…' : 'Prova l’acquisto', ` data-shop-chest-try="${product.id}"${view.chestBusy ? ' disabled aria-busy="true"' : ''}`, busy ? ' is-busy' : '')}<p class="shop-why">Ambiente di prova: nessun pagamento, prezzo non definitivo.</p>${full}`;/*</test>*/
  if (snap.loggedIn && snap.native && !snap.sales?.chests) return `${cta(`${LOCK}<span>Non ancora in vendita</span>`, ` disabled aria-disabled="true" data-shop-product="${product.id}"`, ' is-closed')}<p class="shop-why">${snap.sales?.country ? 'Nel tuo Paese le casse non si possono comprare: si vincono giocando.' : 'Le casse si vincono già giocando: la vendita non è attiva.'}</p>`;
  return `${price ? `<p class="shop-price">${esc(price)}<small>una cassa</small></p>` : ''}${buy(product.id)}${full}`;
}
export function chestSection(snap, view, { buy }) {
  const avatar = view.avatar ?? {}, won = view.chestWon;
  const panels = CHEST_PRODUCTS.map(product => {
    const kind = CHEST_KINDS[product.chest], offer = offerOf(view, product), { certain, draws } = offer.promise;
    return `<article class="sc-panel is-${product.chest}${product.chest === ADVISED ? ' is-advised' : ''}" data-shop-chest="${product.id}" aria-labelledby="sc-${product.chest}"><div class="sc-side">${product.chest === ADVISED ? ADVICE : ''}<div class="sc-art">${chestSvg(product.chest, { size: 216 })}</div><span class="sc-rarity">${esc(RARITY[kind.rarity])}</span><h3 id="sc-${product.chest}">${esc(kind.name)}</h3><p>${esc(kind.text)}</p></div>
      <div class="sc-main">${collectionsHtml(offer.promise)}<h4>${certain.length === (product.chest === 'argento' ? 2 : 4) && product.chest !== 'presidenziale' ? 'Tutto questo, sempre' : CERTAIN[product.chest]}</h4>${lists(certain, avatar, product.chest)}<div class="sc-draws">${draws.map(kindsHtml).join('')}</div>${pool(product, offer.promise, avatar)}
      <div class="sc-buy">${action(product, offer, snap, view, buy)}</div><p class="sc-rule"><b>Se hai già qualcosa</b> <span>${RULE[product.chest]} ${insteadText(product.chest)}</span></p></div></article>`;
  }).join('');
  return `<section class="shop-section" aria-labelledby="shop-chests-h"><header class="shop-lede"><div><h3 id="shop-chests-h">Casse</h3><p>Una cassa comprata arriva chiusa nel tuo Deposito premi: la apri tu, subito o quando vuoi.</p></div></header>
    ${won ? `<div class="shop-credit" role="status"><div><strong>${esc(CHEST_KINDS[won.kind].name)}</strong> <span>è nel tuo Deposito premi</span></div>${cta('Apri ora', ` data-shop-chest-open="${esc(won.id)}"`)}</div>` : ''}${view.chestError ? `<p class="shop-notice is-error" role="alert">${esc(view.chestError)}</p>` : ''}${panels}
    <p class="shop-fine">Le casse si vincono anche giocando: con cinque premi del giorno in una settimana, con il Politicando Pass e con la classifica di stagione. Le due Casse Tricolore del Pass contengono i tre oggetti scritti nel loro livello. I buoni valgono per una carriera sola, che scegli tu. Nessuna cassa dà punti, azioni o vantaggi nel Multiplayer.</p></section>`;
}
// the three chests on the first page: the way to the section, with the nature of the contents already said
export const chestTiles = view => `<div class="sc-tiles">${CHEST_PRODUCTS.map(product => { const kind = CHEST_KINDS[product.chest]; return `<button type="button" class="sc-tile is-${product.chest}${product.chest === ADVISED ? ' is-advised' : ''}" data-shop-tab="casse">${product.chest === ADVISED ? ADVICE : ''}<span class="sc-tile-art">${chestSvg(product.chest, { size: 132 })}</span><b>${esc(kind.name)}</b><small>${natureOf(product.chest)}</small>${offerOf(view, product).complete ? '<em>Hai già tutti gli oggetti</em>' : ''}</button>`; }).join('')}</div>`;
