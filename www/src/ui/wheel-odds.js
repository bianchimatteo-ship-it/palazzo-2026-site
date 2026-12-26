// THE ODDS, BEFORE A PAYMENT. Both stores ask that the odds of the random prizes are told before the purchase and next to it: this panel opens from the button of every such purchase (billing-service.js buy() waits for its answer before it
// opens the store) and is the only place of the game where they are written. The numbers of the wheel are in data/wheel.js. THE ODDS OF THE CHESTS are not published (CHEST_ODDS_PUBLIC of
// data/billing-catalog.js): until they are, whatever holds a chest cannot be paid for, and a trial on TEST, where nothing is paid, goes on without them. `discloseOdds()` answers true when the player goes on, false when they leave, null when
// the odds of this account could not be read: then nothing is bought.
import { WHEEL, WHEEL_TOTAL } from '../data/wheel.js?v=20261226-3';
import { CHEST_ODDS_PUBLIC } from '../data/billing-catalog.js?v=20261226-3';
import { amountOf, esc, loadHubStyle, resourceArt, resourceName } from './hub-kit.js?v=20261226-3';
const percent = weight => `${(weight / WHEEL_TOTAL * 100).toFixed(1).replace('.', ',')} %`;
export const oddsList = kind => `<ul class="wo-list">${['funds', 'treasury', 'capital', 'prep'].map(type => `<li>${resourceArt(type, 48)}<b>${esc(resourceName(type))}</b><dl>${WHEEL[kind].filter(item => item.type === type).sort((a, b) => a.amount - b.amount).map(item => `<div><dt data-no-translate>${esc(amountOf(item))}</dt><dd data-no-translate>${percent(item.weight)}</dd></div>`).join('')}</dl></li>`).join('')}</ul>`;
// The odds of one chest for this account, as the Worker says them (GET /api/account/deposit/chest/odds): the certain part said in a line, every draw with all its outcomes.
const share = value => `${String(value).replace('.', ',')}%`;
export const chestOdds = async (kind, told) => {
  const [{ prizeName, prizeKind }, { CHEST_KINDS }, { chestSvg }] = await Promise.all([import('./prize-view.js?v=20261226-3'), import('../data/chests.js?v=20261226-3'), import('./prize-art.js?v=20261226-3')]);
  const outcome = row => (row.left ? '<span>Un oggetto Argento che non hai</span>' : row.prize.kind === 'oggetto' ? `<span>${esc(prizeKind(row.prize))}</span> «<span>${esc(prizeName(row.prize))}</span>»` : `<span>${esc(amountOf(row.prize))}</span> <span>${esc(resourceName(row.prize.type))}</span>`);
  return `<section class="wo-chest"><header>${chestSvg(kind, { size: 58 })}<h3>${esc(CHEST_KINDS[kind].name)}</h3></header><p class="wo-sure"><b>Sempre</b> ${told.certain.map(item => `<span>${esc(prizeName(item))}</span>`).join(', ')}</p>${told.draws.map(draw => `<h4>${esc(draw.title)}</h4><ul class="wo-draw">${draw.odds.map(row => `<li><b data-no-translate>${share(row.percent)}</b><span>${outcome(row)}</span></li>`).join('')}</ul>`).join('')}</section>`;
};
// The panel: all the odds in sight, then the price and the button of the payment right under them. Answers true when the player goes on.
export async function openPrizeOdds({ lead = '', body, price = null, per = 'una tantum', action, note = '', translate = () => {}, doc = document }) {
  await loadHubStyle(doc); doc.querySelector('dialog.wo')?.remove();
  return new Promise(resolve => {
    const box = doc.createElement('dialog'), before = doc.activeElement; box.className = 'hb-scope wo'; box.setAttribute('aria-labelledby', 'wo-h');
    box.innerHTML = `<header><h2 id="wo-h">Prima di continuare</h2><button type="button" class="hb-close" data-wo="no" aria-label="Chiudi">×</button></header><div class="wo-body" tabindex="0" role="group" aria-label="Probabilità dei premi casuali">${lead ? `<p class="wo-lead">${lead}</p>` : ''}${body}</div><footer>${price ? `<p class="wh-price"><b data-no-translate>${esc(price)}</b> <small>${esc(per)}</small></p>` : ''}${note ? `<small>${esc(note)}</small>` : ''}<button type="button" class="hb-button is-quiet" data-wo="no">Annulla</button><button type="button" class="primary-button is-hero wh-go" data-wo="yes">${esc(action)}</button></footer>`;
    const end = answer => { if (!box.isConnected) return; box.close?.(); box.remove(); before?.focus?.({ preventScroll: true }); resolve(answer); };
    box.addEventListener('click', event => { event.stopPropagation(); const pressed = event.target.closest('[data-wo]'); if (pressed) end(pressed.dataset.wo === 'yes'); else if (event.target === box) end(false); });
    box.addEventListener('cancel', event => { event.preventDefault(); end(false); }); box.addEventListener('keydown', event => event.stopPropagation());
    doc.body.append(box); translate(box); if (box.showModal) box.showModal(); else box.setAttribute('open', ''); box.querySelector('.wo-body').scrollTop = 0; box.querySelector('header [data-wo]').focus({ preventScroll: true });
  });
}
const PREMIUM_DAY = () => `<section class="wo-chest"><header><h3>Giornata di Ruota Premium</h3></header><p class="wo-sure">Quattro giri: a ogni giro esce uno di questi premi. Le probabilità sono uguali per tutti e non cambiano da un giro all’altro.</p>${oddsList('premium')}</section>`;
// `product`: { effect } of the catalogue, or { effect: { type: 'pass' } } for the Premium of the Pass. `api`: the call of the account, for the odds of the chests, which depend on what the account already has.
export async function discloseOdds(product, { api = null, price = null, test = false, translate = () => {}, doc = document } = {}) {
  const type = product.effect?.type, chests = type === 'chest' ? [product.id] : type === 'mega-bundle' ? CHESTS : type === 'pass' ? [CHESTS[0]] : [];
  if (chests.length && !CHEST_ODDS_PUBLIC) { if (!test) return null; if (type !== 'mega-bundle') return true; }
  const wanted = CHEST_ODDS_PUBLIC ? chests : [], told = wanted.length ? await api('/api/account/deposit/chest/odds').then(out => out.chests, () => null) : {};
  if (wanted.length && !told) return null;
  const parts = await Promise.all(wanted.map(id => chestOdds(id.slice('politicando_chest_'.length), told[id])));
  const lead = type === 'chest' ? 'Questi sono i premi della cassa, con le probabilità valide adesso per il tuo account.' : type === 'mega-bundle' ? (CHEST_ODDS_PUBLIC ? 'Questi sono i premi casuali di «Compra tutto». Tutto il resto è certo.' : 'In «Compra tutto» c’è anche una giornata di Ruota Premium: ecco che cosa può uscire.') : type === 'pass' ? 'Tutti i premi del Pass sono certi, tranne due della Cassa Argento del livello 18: ecco che cosa può uscire.' : 'Quattro giri Premium in una giornata. Quelli non usati scadono a mezzanotte.';
  return openPrizeOdds({ lead, body: `${parts.join('')}${['mega-bundle', 'wheel-day'].includes(type) ? PREMIUM_DAY() : ''}`, price: test ? null : price, per: type === 'chest' ? 'una cassa' : type === 'wheel-day' ? 'una giornata' : 'una tantum', action: test ? 'Prova senza pagare' : 'Continua con lo store', note: test ? 'Solo su questo sito di TEST: nessun pagamento.' : '', translate, doc });
}
const CHESTS = Object.freeze(['argento', 'tricolore', 'presidenziale'].map(kind => `politicando_chest_${kind}`));
