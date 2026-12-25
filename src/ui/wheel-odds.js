// Before a Premium day is paid (and only there): what is bought, when it expires, and the odds of every prize. Both stores ask that the odds of a random prize are told before the purchase and next to it; the page of the wheel does not carry them.
// The numbers are the ones the Worker draws from (data/wheel.js). `openWheelOdds()` answers true when the player goes on.
import { WHEEL, WHEEL_TOTAL } from '../data/wheel.js?v=20261225-6';
import { amountOf, esc, glyph, loadHubStyle, resourceArt, resourceName } from './hub-kit.js?v=20261225-6';
const percent = weight => `${(weight / WHEEL_TOTAL * 100).toFixed(1).replace('.', ',')} %`;
export const oddsList = kind => `<ul class="wo-list">${['funds', 'treasury', 'capital', 'prep'].map(type => `<li>${resourceArt(type, 48)}<b>${esc(resourceName(type))}</b><dl>${WHEEL[kind].filter(item => item.type === type).sort((a, b) => a.amount - b.amount).map(item => `<div><dt data-no-translate>${esc(amountOf(item))}</dt><dd data-no-translate>${percent(item.weight)}</dd></div>`).join('')}</dl></li>`).join('')}</ul>`;
// The odds of one chest for this account (data/chests.js promiseOf): the certain part said in a line, every draw with all its outcomes.
export const chestOdds = async (kind, promise) => {
  const [{ outcomeHtml, percent: share, prizeName }, { CHEST_KINDS }, { chestSvg }] = await Promise.all([import('./prize-view.js?v=20261225-6'), import('../data/chests.js?v=20261225-6'), import('./prize-art.js?v=20261225-6')]);
  return `<section class="wo-chest"><header>${chestSvg(kind, { size: 58 })}<h3>${esc(CHEST_KINDS[kind].name)}</h3></header><p class="wo-sure"><b>Sempre</b> ${promise.certain.map(item => `<span>${esc(prizeName(item))}</span>`).join(', ')}</p>${promise.draws.map(draw => `<h4>${esc(draw.title)}</h4><ul class="wo-draw">${draw.odds.map(row => `<li><b data-no-translate>${share(row.percent)}</b><span>${outcomeHtml(row)}</span></li>`).join('')}</ul>`).join('')}</section>`;
};
// Any purchase with random prizes inside: all the odds in sight, then the button of the payment right under them. Answers true when the player goes on.
export async function openPrizeOdds({ title = 'Probabilità dei premi casuali', lead = '', body, price = null, action = '', note = '', translate = () => {}, doc = document }) {
  await loadHubStyle(doc);
  return new Promise(resolve => {
    const box = doc.createElement('dialog'), before = doc.activeElement; box.className = 'hb-scope wo'; box.setAttribute('aria-labelledby', 'wo-h');
    box.innerHTML = `<header><h2 id="wo-h">${action ? 'Prima di continuare' : title}</h2><button type="button" class="hb-close" data-wo="no" aria-label="Chiudi">×</button></header><div class="wo-body">${lead ? `<p class="wo-lead">${lead}</p>` : ''}${body}</div><footer>${price ? `<p class="wh-price"><b data-no-translate>${esc(price)}</b> <small>una tantum</small></p>` : ''}${note ? `<small>${esc(note)}</small>` : ''}${action ? `<button type="button" class="hb-button is-quiet" data-wo="no">Annulla</button><button type="button" class="primary-button is-hero wh-go" data-wo="yes">${esc(action)}</button>` : '<button type="button" class="hb-button wo-alone" data-wo="no">Ho capito</button>'}</footer>`;
    const end = answer => { if (!box.isConnected) return; box.close?.(); box.remove(); before?.focus?.({ preventScroll: true }); resolve(answer); };
    box.addEventListener('click', event => { event.stopPropagation(); const pressed = event.target.closest('[data-wo]'); if (pressed) end(pressed.dataset.wo === 'yes'); else if (event.target === box) end(false); });
    box.addEventListener('cancel', event => { event.preventDefault(); end(false); }); box.addEventListener('keydown', event => event.stopPropagation());
    doc.body.append(box); translate(box); if (box.showModal) box.showModal(); else box.setAttribute('open', ''); box.querySelector('.wo-body').scrollTop = 0; box.querySelector('header [data-wo]').focus({ preventScroll: true });
  });
}
export async function openWheelOdds({ price = null, action = '', note = '', translate = () => {}, doc = document }) {
  await loadHubStyle(doc);
  return new Promise(resolve => {
    const box = doc.createElement('dialog'), before = doc.activeElement; box.className = 'hb-scope wo'; box.setAttribute('aria-labelledby', 'wo-h');
    box.innerHTML = `<header><h2 id="wo-h">${action ? 'Prima di continuare' : 'Probabilità della Ruota Premium'}</h2><button type="button" class="hb-close" data-wo="no" aria-label="Chiudi">×</button></header><div class="wo-body">${action ? `<ul class="wo-facts"><li>${glyph('star', 18)}<span><b>Quattro giri Premium</b>, da usare oggi</span></li><li>${glyph('clock', 18)}<span>I giri non usati <b>scadono a mezzanotte</b></span></li><li>${glyph('bag', 18)}<span>Ogni giro dà un premio, tra questi</span></li></ul>` : ''}<h3>Probabilità di ogni premio, a ogni giro</h3>${oddsList('premium')}<p class="wh-fine">Sono le stesse per tutti e non cambiano da un giro all’altro. I premi valgono solo nel gioco.</p></div>${action ? `<footer>${price ? `<p class="wh-price"><b data-no-translate>${esc(price)}</b></p>` : ''}<button type="button" class="hb-button is-quiet" data-wo="no">Annulla</button><button type="button" class="hb-button" data-wo="yes">${esc(action)}</button>${note ? `<small>${esc(note)}</small>` : ''}</footer>` : ''}`;
    const end = answer => { if (!box.isConnected) return; box.close?.(); box.remove(); before?.focus?.({ preventScroll: true }); resolve(answer); };
    box.addEventListener('click', event => { event.stopPropagation(); const pressed = event.target.closest('[data-wo]'); if (pressed) end(pressed.dataset.wo === 'yes'); else if (event.target === box) end(false); });
    box.addEventListener('cancel', event => { event.preventDefault(); end(false); }); box.addEventListener('keydown', event => event.stopPropagation());
    doc.body.append(box); translate(box); if (box.showModal) box.showModal(); else box.setAttribute('open', ''); box.querySelector('.wo-body').scrollTop = 0; box.querySelector('[data-wo="yes"], [data-wo="no"]').focus({ preventScroll: true });
  });
}
