// THE ODDS, BEFORE A PAYMENT. Decision of the owner (27/12/2026): they are not written on the cards, in the opening, in the deposit or in any tooltip; they are one touch away, on the button «Informazioni e probabilità» of every product with random prizes, and they
// come before every such payment (billing-service.js buy() waits for the answer of this panel before it opens the store). The numbers of the wheel are in data/wheel.js; the ones of the chests are a QUOTE of the service for this account
// (worker-chest-quotes.js): valid for some minutes, checked again when the player goes on, and shown again if something changed in the meantime. `discloseOdds()` answers true when the player goes on, false when they leave, null when the odds
// could not be read: then nothing is bought.
import { WHEEL, WHEEL_TOTAL } from '../data/wheel.js?v=20261228-2';
import { getLanguage, localeOf } from '../core/i18n.js?v=20261228-2';
import { amountOf, esc, loadHubStyle, resourceArt, resourceName } from './hub-kit.js?v=20261228-2';
const share = value => `${new Intl.NumberFormat(localeOf(), { maximumFractionDigits: value < 1 ? 2 : 1 }).format(value)}${getLanguage() === 'en' ? '%' : '\u00a0%'}`;
const percent = weight => share(weight / WHEEL_TOTAL * 100);
export const oddsList = kind => `<ul class="wo-list">${['funds', 'treasury', 'capital', 'prep'].map(type => `<li>${resourceArt(type, 48)}<b>${esc(resourceName(type))}</b><dl>${WHEEL[kind].filter(item => item.type === type).sort((a, b) => a.amount - b.amount).map(item => `<div><dt data-no-translate>${esc(amountOf(item))}</dt><dd data-no-translate>${percent(item.weight)}</dd></div>`).join('')}</dl></li>`).join('')}</ul>`;
// The odds of one chest, as the service says them for this account: what is always inside (a range: every value has the same chance), the chance that each object is in the chest, the resources that may or may not be there.
export const chestOdds = async told => {
  const [{ prizeName, prizeKind, prizeText }, { CHEST_KINDS }, { chestSvg }] = await Promise.all([import('./prize-view.js?v=20261228-2'), import('../data/chests.js?v=20261228-2'), import('./prize-art.js?v=20261228-2')]);
  const line = (value, body) => `<li><b data-no-translate>${value}</b><span>${body}</span></li>`, amount = prize => `<span>${esc(amountOf(prize))}</span> <span>${esc(resourceName(prize.type))}</span>`;
  const certain = told.certain.map(prize => line(share(100), prize.kind === 'oggetto' ? `<span>${esc(prizeKind(prize))}</span> «<span>${esc(prizeName(prize))}</span>»` : `${amount(prize)}${prize.min === undefined ? '' : `<small><span>Ogni valore ha la stessa probabilità:</span> <span data-no-translate>${share(100 / ((prize.max - prize.min) / prize.step + 1))}</span></small>`}${prize.compensation ? `<small>${esc(prizeText(prize))}</small>` : ''}`));
  const n = told.count.filter(row => row.percent > 0), many = n.length > 1 ? n.map(row => `<span>${row.n === 0 ? 'Nessun oggetto' : row.n === 1 ? 'Un oggetto' : 'Due oggetti diversi'}</span> <b data-no-translate>${share(row.percent)}</b>`).join(' · ') : n[0]?.n === 2 ? '<span>Due oggetti diversi in ogni cassa</span>' : '<span>Un oggetto in ogni cassa</span>';
  const objects = told.objects.map(row => line(share(row.percent), `<span>${esc(prizeKind(row.prize))}</span> «<span>${esc(prizeName(row.prize))}</span>»`)), others = told.others.map(row => line(share(row.percent), amount(row.prize)));
  return `<section class="wo-chest"><header>${chestSvg(told.chest, { size: 58 })}<h3>${esc(CHEST_KINDS[told.chest].name)}</h3></header>${told.ahead ? '<p class="wo-sure">Hai già altre casse uguali ancora chiuse: queste probabilità ne tengono conto.</p>' : ''}
    ${certain.length ? `<h4>Sempre</h4><ul class="wo-draw">${certain.join('')}</ul>` : ''}${objects.length ? `<h4>Probabilità di trovare ciascun oggetto</h4><p class="wo-sure">${many}</p><ul class="wo-draw">${objects.join('')}</ul>` : ''}${others.length ? `<h4>${told.chest === 'argento' ? 'L’altro premio, quando non è un oggetto' : 'Se non resta un oggetto da trovare'}</h4><ul class="wo-draw">${others.join('')}</ul>` : ''}</section>`;
};
// The panel: all the odds in sight, then the price and the button of the payment right under them. Answers true when the player goes on. `action` null: only to be read.
export async function openPrizeOdds({ title = 'Informazioni e probabilità', lead = '', body, price = null, per = 'una tantum', action = null, note = '', translate = () => {}, doc = document }) {
  await loadHubStyle(doc); doc.querySelector('dialog.wo')?.remove();
  return new Promise(resolve => {
    const box = doc.createElement('dialog'), before = doc.activeElement; box.className = 'hb-scope wo'; box.setAttribute('aria-labelledby', 'wo-h');
    box.innerHTML = `<header><h2 id="wo-h">${esc(title)}</h2><button type="button" class="hb-close" data-wo="no" aria-label="Chiudi">×</button></header><div class="wo-body" tabindex="0" role="group" aria-label="Probabilità dei premi casuali">${lead ? `<p class="wo-lead">${lead}</p>` : ''}${body}</div><footer${action ? '' : ' class="is-read"'}>${price && action ? `<p class="wh-price"><b data-no-translate>${esc(price)}</b> <small>${esc(per)}</small></p>` : ''}${note ? `<small>${esc(note)}</small>` : ''}<button type="button" class="hb-button is-quiet" data-wo="no">Torna indietro</button>${action ? `<button type="button" class="primary-button is-hero wh-go" data-wo="yes">${esc(action)}</button>` : ''}</footer>`;
    const end = answer => { if (!box.isConnected) return; box.close?.(); box.remove(); before?.focus?.({ preventScroll: true }); resolve(answer); };
    box.addEventListener('click', event => { event.stopPropagation(); const pressed = event.target.closest('[data-wo]'); if (pressed) end(pressed.dataset.wo === 'yes'); else if (event.target === box) end(false); });
    box.addEventListener('cancel', event => { event.preventDefault(); end(false); }); box.addEventListener('keydown', event => event.stopPropagation());
    doc.body.append(box); translate(box); if (box.showModal) box.showModal(); else box.setAttribute('open', ''); box.querySelector('.wo-body').scrollTop = 0; box.querySelector('header [data-wo]').focus({ preventScroll: true });
  });
}
const PREMIUM_DAY = () => `<section class="wo-chest"><header><h3>Giornata di Ruota Premium</h3></header><p class="wo-sure">Quattro giri: a ogni giro esce uno di questi premi. Le probabilità sono uguali per tutti e non cambiano da un giro all’altro.</p>${oddsList('premium')}</section>`;
const LEAD = Object.freeze({
  chest: 'Queste sono le probabilità valide adesso per il tuo account. Un oggetto che hai già non esce più. L’estrazione avviene quando l’acquisto è verificato; se nel frattempo ricevi altrove uno di questi oggetti, al suo posto ne esce un altro che ti manca o, a collezione completa, una risorsa.',
  'mega-bundle': 'Questi sono i premi casuali di «Compra tutto», con le probabilità valide adesso per il tuo account. Tutto il resto è certo.',
  pass: 'Tutti i premi del Pass sono certi, tranne due della Cassa Argento del livello 18. Queste sono le probabilità con gli oggetti che ti mancano adesso: quando la aprirai conteranno quelli che ti mancheranno allora.',
  'wheel-day': 'Quattro giri Premium in una giornata. Quelli non usati scadono a mezzanotte.'
});
// `product`: { id, effect } of the catalogue, or { effect: { type: 'pass' } } for the Premium of the Pass. `api`: the call of the account. `read`: the same panel from «Informazioni e probabilità» while the product cannot be bought: no button to go on.
export async function discloseOdds(product, { api = null, price = null, test = false, read = false, translate = () => {}, doc = document } = {}) {
  const type = product.effect?.type === 'pass' || product.effect?.pass === true && product.effect.type !== 'mega-bundle' ? 'pass' : product.effect?.type, quoted = ['chest', 'mega-bundle'].includes(type), post = (path, body) => api(`/api/account/deposit/chest/${path}`, { method: 'POST', body });
  let told = [], quote = null, changed = false;
  try { if (quoted) quote = (await post('quote', { product: product.id })).quote; else if (type === 'pass') told = (await api('/api/account/deposit/chest/odds')).chests.filter(item => item.chest === 'argento'); } catch { return null; }
  if (quoted && !quote) return null;
  for (;;) {
    const parts = await Promise.all((quote?.chests ?? told).map(chestOdds));
    const lead = `${changed ? '<strong class="wo-new" role="status">Il tuo account è cambiato: queste sono le probabilità aggiornate.</strong> ' : ''}${LEAD[type] ?? ''}`;
    const on = await openPrizeOdds({ lead, body: `${parts.join('')}${['mega-bundle', 'wheel-day'].includes(type) ? PREMIUM_DAY() : ''}`, price: test ? null : price, per: type === 'chest' ? 'una cassa' : type === 'wheel-day' ? 'una giornata' : 'una tantum', action: read ? null : /*<test>*/test ? 'Prova senza pagare' : /*</test>*/'Prosegui all’acquisto', note: /*<test>*/test && !read ? 'Solo su questo sito di TEST: nessun pagamento.' : /*</test>*/'', translate, doc });
    if (on !== true || !quoted) return on;
    try { const out = await post('quote/confirm', { id: quote.id }); if (!out.changed) return quote.id;   /* (the number of the intent of this payment) */ quote = out.quote; changed = true; } catch { return null; }
    if (!quote) return null;
  }
}
