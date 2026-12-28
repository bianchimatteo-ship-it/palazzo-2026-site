// THE PROMOTION OF THE DAY on the opening page: what to propose (a pure choice) and its window. When it may appear and the note of the server are in ui/pass-promo.js: one a day for each account, one system for the
// window and for the quiet bar of the game. The Pass comes first, always near its end; the other products only when the store really sells them, with the price the store gave. Nothing here invents a price or a deadline.
import { AD_FREE } from '../data/billing-catalog.js?v=20261228-1';
import { FREE, PREMIUM } from '../data/pass-season.js?v=20261228-1';
import { trapFocus } from './focus-trap.js?v=20261228-1';
import { amountOf, esc, glyph, loadHubStyle, resourceName } from './hub-kit.js?v=20261228-1';
import { chestSvg } from './prize-art.js?v=20261228-1';
import { prizeArt } from './prize-view.js?v=20261228-1';
import { niche } from './profile-art.js?v=20261228-1';
import { leftText, romeMoment, seasonNowOf } from './season-text.js?v=20261228-1';
import { avatarFullSvg } from './stage-art.js?v=20261228-1';

const DAY = 86_400_000;
export const NEAR_END_DAYS = 10, REST_DAYS = 6;   // the last days of a season; how long a product answered «Non ora» is left alone
// The products of the shop that may be proposed: `why` is the answer of the billing service, so that nothing that cannot be bought now is ever shown.
const PRODUCTS = Object.freeze([
  { kind: 'pacchetto', id: 'politicando_presidential_bundle', tab: 'personalizzazione', title: 'Pacchetto Avatar', text: 'Il Guardaroba Presidenziale e gli Accessori Politici insieme: tutti i capi e gli accessori premium per il tuo avatar.', look: { outfit: 'presidenziale', trousers: 'gessato', shoes: 'oxford-lucide', accessory: 'spilla-tricolore', wrist: 'orologio-oro' } },
  { kind: 'guardaroba', id: 'politicando_wardrobe_presidential', tab: 'personalizzazione', title: 'Guardaroba Presidenziale', text: 'Giacche, pantaloni e scarpe premium, coordinati tra loro.', look: { outfit: 'doppiopetto', trousers: 'gessato', shoes: 'oxford-lucide' } },
  { kind: 'accessori', id: 'politicando_accessories', tab: 'personalizzazione', title: 'Accessori Politici', text: 'Spille, medaglie, orologi, cappelli e gioielli per completare lo stile del tuo politico.', look: { accessory: 'medaglia-merito', wrist: 'orologio-oro' } },
  { kind: 'adfree', id: AD_FREE.id, tab: 'adfree', title: 'Ad-Free', text: 'Niente banner, riquadri e annunci a schermo intero. I video con premio restano una tua scelta.' },
  { kind: 'archivio', id: 'politicando_archive_plus', tab: 'archivio', title: 'Archivio Plus', text: 'Cinque slot manuali in più sul dispositivo.' }
]);
// Ad-Free has several plans: the price said is the one of the monthly plan, with its period
const priceOf = (snap, id) => { const item = snap?.products?.[id]; if (id !== AD_FREE.id) return item?.formattedPrice ? { price: item.formattedPrice, per: '' } : null; const plan = (item?.offers ?? []).find(offer => offer.basePlanId === 'monthly'); return plan?.formattedPrice ? { price: plan.formattedPrice, per: 'al mese' } : null; };

// The choice. `pass`: the answer of the Pass; `recent`: what the server says was proposed, newest first; `service`: the billing service. Returns { kind, … } or null.
export function choosePromo({ pass = null, passAt = 0, recent = [], service = null, now = Date.now() }) {
  const lastOf = test => { const row = recent.find(item => test(item.kind)); return row ? now - Date.parse(row.at) : Infinity; }, refused = kind => recent.find(item => item.kind === kind)?.answer === 'non-ora';
  const isPass = kind => kind.startsWith('pass'), open = pass?.season?.state === 'in-corso' && !pass.premium?.active, left = open ? Date.parse(pass.season.endsAt) - (passAt ? seasonNowOf(pass.season.now, passAt) : now) : 0;
  const free = open ? (pass.claimable ?? []).filter(item => item.track !== 'premium').length : 0;
  const own = open && left > 0 ? { kind: left <= NEAR_END_DAYS * DAY ? 'pass-fine' : free ? 'pass-premi' : 'pass', left, free } : null;
  const snap = service?.snapshot?.() ?? null;
  const shop = PRODUCTS.filter(item => service?.reason?.(item.id) === 'available' && priceOf(snap, item.id)).filter(item => !(item.kind === 'pacchetto' && ['politicando_wardrobe_presidential', 'politicando_accessories'].some(id => service.reason(id) === 'owned')))
    .map(item => ({ ...item, ...priceOf(snap, item.id), since: lastOf(kind => kind === item.kind) })).filter(item => item.since > (refused(item.kind) ? REST_DAYS * 2 : REST_DAYS) * DAY).sort((a, b) => b.since - a.since);
  if (own && (own.kind === 'pass-fine' || own.free)) return own;            // something of the player's, or the last days: first
  if (own && !(shop.length && recent[0] && isPass(recent[0].kind))) {       // otherwise the Pass and the products take turns
    if (shop.length || !refused(own.kind) || lastOf(isPass) > 2 * DAY) return own;   // alone, and just refused: it waits a couple of days
  }
  return shop[0] ?? null;
}

// the next prizes of the season, as they are
const nextPrizes = pass => pass.season?.road === false ? [] : [...FREE.map(row => ({ ...row, track: 'free' })), ...PREMIUM.map(row => ({ ...row, track: 'premium' }))].filter(row => row.level > pass.level || (pass.claimable ?? []).some(item => item.track === row.track && item.level === row.level)).sort((a, b) => (a.track === b.track ? 0 : a.track === 'free' ? -1 : 1) || a.level - b.level);
function prizeRow(pass, avatar) {
  const all = nextPrizes(pass), free = all.filter(row => row.track === 'free').slice(0, 2), premium = all.filter(row => row.track === 'premium' && (row.items || row.chest)).slice(0, 1), rows = [...free, ...premium];
  const art = row => (row.chest ? chestSvg(row.chest, { size: 84, edition: row.edition }) : row.items ? prizeArt({ kind: 'oggetto', id: row.items[0] }, avatar, 84) : prizeArt({ kind: 'buono', ...row.voucher }, avatar, 84));
  const name = row => (row.voucher && !row.chest ? `${amountOf(row.voucher)} ${resourceName(row.voucher.type)}` : row.name);
  return `<ul class="pday-prizes">${rows.map(row => `<li class="is-${row.track}"><span class="pday-pic" aria-hidden="true">${art(row)}</span><b>${esc(name(row))}</b><small>${row.track === 'free' ? `Livello ${row.level} · Gratis` : `Livello ${row.level} · Premium`}</small></li>`).join('')}</ul>`;
}
export function promoContent(choice, { pass = null, passAt = 0, avatar = {} } = {}) {
  if (!choice.kind.startsWith('pass')) return { title: choice.title, text: choice.text, art: `<div class="pday-stage" aria-hidden="true">${choice.look ? niche({ wide: true }) + avatarFullSvg({ ...avatar, ...choice.look }, { size: 250, label: '', preview: true }) : `<span class="pday-mark">${glyph(choice.kind === 'adfree' ? 'shield' : 'book', 72)}</span>`}</div>`, price: choice.price, per: choice.per, go: 'Vedi nel Negozio', open: { shop: choice.tab, product: choice.id } };
  const end = Date.parse(pass.season.endsAt), left = end - (passAt ? seasonNowOf(pass.season.now, passAt) : Date.now()), level = `Sei al livello ${pass.level} di 30.`;
  const title = choice.free ? (choice.free === 1 ? 'Hai un premio da riscattare' : `Hai ${choice.free} premi da riscattare`) : choice.kind === 'pass-fine' ? 'Ultimi giorni di Stagione' : pass.level ? 'Il prossimo premio ti aspetta' : 'Comincia il Politicando Pass';
  return { title, text: `${level} Sali giocando le tue carriere: il percorso gratuito è già tuo.`, art: prizeRow(pass, avatar), left: `Finisce fra ${leftText(left)}`, until: romeMoment(end, true), go: choice.free ? 'Riscatta' : 'Guarda i premi', open: { hub: 'pass' } };
}
// The window. Resolves with 'aperta', 'non-ora' or 'spenta'.
export async function openPromo(choice, context, { translate = () => {}, doc = document } = {}) {
  await loadHubStyle(doc); const view = promoContent(choice, context), pass = choice.kind.startsWith('pass');
  return new Promise(resolve => {
    const root = doc.createElement('div'); root.className = 'pday-overlay hb-scope'; root.dataset.dailyPromo = choice.kind;
    root.innerHTML = `<section class="pday-card${pass ? ' is-pass' : ''}" role="dialog" aria-modal="true" aria-labelledby="pday-h" aria-describedby="pday-t"><button type="button" class="pday-x" data-pday="non-ora" aria-label="Chiudi"><span aria-hidden="true">×</span></button>
      <div class="pday-art">${view.art}</div><div class="pday-text"><p class="pday-name">${pass ? 'Politicando Pass' : 'Negozio'}</p><h2 id="pday-h">${esc(view.title)}</h2><p id="pday-t">${esc(view.text)}</p>
      ${view.left ? `<p class="pday-left">${glyph('clock', 16)}<span><b>${esc(view.left)}</b> <small>${esc(view.until)}</small></span></p>` : ''}${view.price ? `<p class="pday-price"><b>${esc(view.price)}</b>${view.per ? ` <small>${esc(view.per)}</small>` : ''}</p>` : ''}
      <div class="pday-do"><button type="button" class="hb-button is-main" data-pday="aperta">${esc(view.go)}</button><button type="button" class="hb-button is-quiet" data-pday="non-ora">Non ora</button></div><button type="button" class="pday-off" data-pday="spenta">Non mostrare più promozioni</button></div></section>`;
    let release = null;
    const finish = answer => { if (!root.isConnected) return; release?.(); root.remove(); resolve({ answer, open: answer === 'aperta' ? view.open : null }); };
    root.addEventListener('click', event => { const what = event.target.closest('[data-pday]')?.dataset.pday; if (what) finish(what); else if (event.target === root) finish('non-ora'); });
    root.addEventListener('pday-drop', () => finish('non-ora'));
    doc.body.append(root); translate(root); release = trapFocus(root, { onEscape: () => finish('non-ora'), initial: '[data-pday="aperta"]', doc });
  });
}
