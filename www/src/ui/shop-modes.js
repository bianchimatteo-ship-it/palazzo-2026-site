// The two special modes in the shop: the bundle of the two first (the one advised, to who owns neither), then a page for each with its scene and what changes. Prices are the store's (never written here); a button buys only
// when the service says the product can be bought (the Worker's switch is closed today, so none can).
import { MODE_BUNDLE, MODE_PRODUCTS, modeOffer } from '../data/mode-access.js?v=20261228-1';
import { glyph } from './visuals.js?v=20261228-1';
import { esc } from './charts.js?v=20261228-1';
import { photoOver } from '../data/assets.js?v=20261228-1';
import { buyButton, priceBlock, priceOf, whyLine } from './shop-kit.js?v=20261228-1';

const wrap = (id, body) => `<svg class="sm-scene is-${id}" viewBox="0 0 480 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${photoOver(`modo-${id}`, 0, 0, 480, 265, body)}</svg>`;
const column = (x, fill, dark) => `<path d="M${x} 52h30v8h-30zM${x + 3} 60h24v142h-24zM${x - 2} 202h34v10h-34z" fill="${fill}"/><path d="M${x + 9} 62v138M${x + 16} 62v138" stroke="${dark}" stroke-width="2" opacity=".5"/>`;
const SCENE = {
  // the throne room: the canopy, the throne on three steps, the banners of the crown
  monarchia: () => wrap('monarchia', `<path d="M0 0h480v260H0z" fill="#26161c"/><path d="M0 0h480v212H0z" fill="#3a2028"/><g fill="none" stroke="#6b3d47" stroke-width="1.5"><path d="M24 212V96a40 40 0 0 1 80 0v116M376 212V96a40 40 0 0 1 80 0v116"/></g><path d="M36 212V98a28 28 0 0 1 56 0v114zM388 212V98a28 28 0 0 1 56 0v114z" fill="#1d1118"/>
    ${column(118, '#8d7450', '#5a4726')}${column(332, '#8d7450', '#5a4726')}<path d="M170 34h140l-10 18H180z" fill="#c4a66a"/><path d="M180 52h120v14c-10 8-20 8-30 0-10 8-20 8-30 0-10 8-20 8-30 0-10 8-20 8-30 0z" fill="#8f2f35"/><path d="M182 62c14 40 10 90-6 140h-8V62zM298 62c-14 40-10 90 6 140h8V62z" fill="#7a262d"/><path d="M182 62c10 40 6 90-2 140M298 62c-10 40-6 90 2 140" fill="none" stroke="#c4a66a" stroke-width="2"/>
    <path d="M214 92c0-14 12-22 26-22s26 8 26 22v74h-52z" fill="#c4a66a"/><path d="M220 96c0-12 10-18 20-18s20 6 20 18v52h-40z" fill="#8f2f35"/><path d="M206 146h10v36h-10zM264 146h10v36h-10zM212 158h56v14h-56z" fill="#a3834b"/><path d="M216 150h48v10h-48z" fill="#a43b40"/><path d="M226 62l-3-14 9 6 8-11 8 11 9-6-3 14z" fill="#e0c68f"/><circle cx="240" cy="41" r="3" fill="#e0c68f"/>
    <path d="M196 182h88v10h-88zM182 192h116v10H182zM168 202h144v10H168z" fill="#b59a66"/><path d="M0 212h480v48H0z" fill="#1c1216"/><path d="M206 182h68l46 78H160z" fill="#8f2f35"/><path d="M206 182l-46 78M274 182l46 78" stroke="#c4a66a" stroke-width="2.5"/>
    <g class="sm-flag"><path d="M52 88h24v66l-12-10-12 10z" fill="#8f2f35"/><path d="M59 108h10M64 103v10" stroke="#e0c68f" stroke-width="2.4"/></g><g class="sm-flag"><path d="M404 88h24v66l-12-10-12 10z" fill="#8f2f35"/><path d="M411 108h10M416 103v10" stroke="#e0c68f" stroke-width="2.4"/></g>`),
  // the palace on the night the institutions shake: the searchlights, the barrier, the guards, the windows still lit
  crisi: () => wrap('crisi', `<path d="M0 0h480v260H0z" fill="#141a22"/><path d="M0 120c60-26 110-30 170-14s120 8 180-10 90-10 130 2v162H0z" fill="#1c2430"/><g class="sm-beam"><path d="M58 212L20 0h54z" fill="#9db4c8" opacity=".16"/></g><g class="sm-beam is-b"><path d="M424 212L392 0h58z" fill="#9db4c8" opacity=".16"/></g>
    <path d="M120 96h240v116H120z" fill="#4c4a4a"/><path d="M110 88h260v10H110zM140 74h200v14H140z" fill="#5f5b57"/><path d="M200 74l40-28 40 28z" fill="#6d6862"/><path d="M238 46V18" stroke="#9aa0a6" stroke-width="2.5"/><g class="sm-flag"><path d="M240 18h10v18h-10z" fill="#3f7458"/><path d="M250 18h10v18h-10z" fill="#ece5d5"/><path d="M260 18h10v18h-10z" fill="#a94a3c"/></g>
    <g fill="#22262c">${[134, 164, 194, 262, 292, 322].map(x => `<path d="M${x} 112h16v26h-16zM${x} 156h16v28h-16z"/>`).join('')}</g><g class="sm-lit" fill="#e3b566"><path d="M164 112h16v26h-16zM292 156h16v28h-16zM322 112h16v26h-16z"/></g><path d="M222 150a18 18 0 0 1 36 0v62h-36z" fill="#171a1f"/><path d="M240 134v78" stroke="#4c4a4a" stroke-width="2"/>
    <path d="M0 212h480v48H0z" fill="#101318"/><g fill="none" stroke="#c0654f" stroke-width="5"><path d="M92 226h96M292 226h96"/></g><g stroke="#ece5d5" stroke-width="5" stroke-dasharray="12 12"><path d="M92 226h96M292 226h96"/></g><g stroke="#8a8f96" stroke-width="4"><path d="M100 216v30M180 216v30M300 216v30M380 216v30"/></g>
    ${[208, 272].map(x => `<g transform="translate(${x} 188)"><circle cy="-6" r="5.5" fill="#c99a78"/><path d="M-7-9h14l-2-5H-5z" fill="#2b3a33"/><path d="M-8 2h16l2 24H-10z" fill="#33463c"/><path d="M-7 26h6v20h-6zM1 26h6v20H1z" fill="#222b27"/></g>`).join('')}`)
};
const PEDESTAL = () => wrap('insieme', '<path d="M0 0h480v260H0z" fill="#10271e"/><ellipse cx="240" cy="222" rx="196" ry="34" fill="#e4dac2"/><ellipse cx="240" cy="222" rx="196" ry="34" fill="none" stroke="#c4a66a" stroke-width="3"/><path d="M120 150l12 34h46l12-34-22 16-13-26-13 26z" fill="#c4a66a"/><path d="M300 168h96v10h-96zM300 188h96v10h-96zM310 160v60M386 160v60" stroke="#ece5d5" stroke-width="6" fill="none"/><circle cx="348" cy="156" r="7" fill="#c0392b"/><path d="M238 54v130" stroke="#c4a66a" stroke-width="3"/><path d="M240 58h18v30h-18z" fill="#2f7d5a"/><path d="M258 58h18v30h-18z" fill="#efe9d8"/><path d="M276 58h18v30h-18z" fill="#a63a32"/>');
function bundleCard(snap, service) {
  const why = service.reason(MODE_BUNDLE.sku);
  return `<article class="shop-bundle-modes is-recommended" data-shop-product="${MODE_BUNDLE.sku}"><span class="shop-badge">Consigliato</span><div class="sm-art">${PEDESTAL()}</div><div class="sm-text"><h3>Le due modalità insieme</h3><p>Monarchia assoluta e Crisi di regime e colpo di Stato, con un acquisto solo. Restano tue per sempre.</p>${priceBlock(priceOf(snap, MODE_BUNDLE.sku), 'una tantum')}<div class="shop-cta">${buyButton(MODE_BUNDLE.sku, why)}</div>${whyLine(why)}</div></article>`;
}
const MORE = Object.freeze({
  monarchia: { role: ['Sei la persona sovrana di un regno', 'La corte e il consiglio della Corona ti consigliano', 'La successione si prepara: il regno continua dopo di te'], play: ['Udienze, decreti e grandi opere, con costi e conseguenze', 'Scene proprie: incoronazione, successione, discorso dal balcone', 'Obiettivi e finali diversi dalla Repubblica'] },
  crisi: { role: ['Scegli da che parte stare: istituzioni, opposizione, apparati', 'Ogni ruolo ha compiti e rischi suoi'], play: ['Le istituzioni reggono o cadono secondo le tue scelte', 'La forma di Stato può cambiare durante la carriera', 'Scene proprie: il colpo di Stato, le proteste di massa, il ripristino dell’ordine'] }
});
const LOCK = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.8" fill="currentColor"/><path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
const list = items => `<ul class="shop-list">${items.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
// The same offer on the first page of the shop: the bundle to who owns neither mode, the missing one to who owns the other, nothing to who has both.
export function modesHighlight(snap, service) {
  const offer = modeOffer({ entitlements: snap.entitlements });
  if (!offer.owned.length) return `<div class="shop-block"><header class="shop-block-h"><h3>Modalità alternative</h3><button type="button" class="shop-link" data-shop-tab="modalita">Che cosa cambia</button></header>${bundleCard(snap, service)}</div>`;
  const item = MODE_PRODUCTS.find(entry => !offer.owned.includes(entry.id)); if (!item) return '';
  const why = service.reason(item.sku);
  return `<div class="shop-block"><header class="shop-block-h"><h3>Modalità alternative</h3><button type="button" class="shop-link" data-shop-tab="modalita">Che cosa cambia</button></header><article class="shop-bundle-modes is-missing" data-shop-product="${item.sku}"><div class="sm-art">${SCENE[item.id]()}</div><div class="sm-text"><h3>Ti manca solo una modalità</h3><p>${esc(item.title)}</p>${priceBlock(priceOf(snap, item.sku), 'una tantum')}<div class="shop-cta">${buyButton(item.sku, why)}</div>${whyLine(why)}</div></article></div>`;
}
export function modesSection(snap, service) {
  const offer = modeOffer({ entitlements: snap.entitlements });
  return `<section class="shop-section" aria-labelledby="shop-modes-h"><header class="shop-lede"><div><h3 id="shop-modes-h">Modalità alternative</h3><p>Due carriere fuori dalla Repubblica di oggi, ognuna con regole, scene e finali suoi. Sono separate dal Politicando Pass.</p></div></header>
    ${offer.owned.length ? '' : bundleCard(snap, service)}
    ${MODE_PRODUCTS.map(item => { const have = offer.owned.includes(item.id); return `<article class="shop-mode is-${item.id}${have ? ' is-owned' : ''}"><div class="sm-art">${SCENE[item.id]()}<span class="sm-state">${have ? glyph('shield', 14) : LOCK}<span>${have ? 'Posseduta' : 'Bloccata'}</span></span></div><div class="sm-text"><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p><div class="sm-cols"><section><h4>Chi sei</h4>${list(MORE[item.id].role)}</section><section><h4>Che cosa cambia</h4>${list(MORE[item.id].play)}</section></div>${have ? '' : `${priceBlock(priceOf(snap, item.sku), 'una tantum')}<div class="shop-cta">${buyButton(item.sku, service.reason(item.sku))}</div>${whyLine(service.reason(item.sku))}`}<p class="sm-how">${have ? 'La scegli da «Nuova partita», o apri la trasformazione dalla pagina Ordinamento di una carriera.' : 'Con lo sblocco puoi iniziare una carriera in questa modalità o trasformare quella che hai dalla pagina Ordinamento.'}</p></div></article>`; }).join('')}
    <p class="shop-fine">Le carriere già iniziate restano sempre apribili, qualunque cosa cambi in futuro.</p></section>`;
}
