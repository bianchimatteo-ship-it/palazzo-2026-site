// «Compra tutto»: a card on the first page of the shop and a page of its own (view.tab «tutto»). What it holds, thing by thing, how long it lasts, how the chests work, and the ONE reason why it can or cannot be bought now, as the
// Worker says it (GET /api/account/bundle). What the stores ask to tell about its random prizes comes right before the payment (wheel-odds.js discloseOdds). No price unless the store gave one, no comparison with the sum of the parts, no crossed-out price.
import { MEGA_PRODUCT } from '../data/billing-catalog.js?v=20261228-2';
import { chestSvg, reactionSvg } from './prize-art.js?v=20261228-2';
import { glyph } from './visuals.js?v=20261228-2';
import { esc } from './charts.js?v=20261228-2';
import { seasonNow } from '../data/pass-season.js?v=20261228-2';
import { CHECK, LOCK, buyButton, dateText, euro, priceBlock, priceOf, type, whyLine } from './shop-kit.js?v=20261228-2';
const FX = MEGA_PRODUCT.effect, token = `<img src="${new URL('../art/gettone-ruota.webp?v=20261228-2', import.meta.url).href}" width="34" height="34" alt="">`;
const REASON = Object.freeze({ partial: 'Possiedi già una parte di questi contenuti: non te lo vendiamo una seconda volta. Quello che ti manca lo trovi nelle altre sezioni.', season: 'Contiene il Pass della Stagione 1: si potrà avere solo mentre la stagione è in corso.', closed: 'Non è ancora in vendita.' });
// one row for each content; `key` is the one of the delivery the Worker reads back
const ROWS = [
  ['pass', () => glyph('route', 24), 'Politicando Pass Premium', 'Tutta la Stagione 1, solo quella'], ['wheel', () => token, 'Una giornata di Ruota Premium', 'Quattro giri in più, nel giorno che scegli tu'],
  ['funds', () => glyph('res:funds', 26), `${euro(FX.funds)} di fondi personali`, 'Nel Deposito premi, per una carriera a scelta'], ['adfree', () => glyph('shield', 24), 'Un anno di Ad-Free', 'Niente pubblicità automatica per 365 giorni'],
  ['wardrobe_presidential', () => glyph('user', 24), 'Guardaroba Presidenziale', 'Giacche, pantaloni e scarpe premium'], ['accessories', () => glyph('trophy', 24), 'Accessori Politici', 'Spille, medaglie, orologi, copricapi'],
  ['reactions_pack', () => reactionSvg('react-esultanza', 36), 'Pacchetto Reazioni', '15 reazioni animate'], ['chests', () => chestSvg('tricolore', { size: 40 }), 'Tre casse', 'Una Argento, una Tricolore, una Presidenziale'],
  ['archive_plus', () => glyph('book', 24), 'Archivio Plus', '5 slot manuali in più'], ['mode_monarchia', () => glyph('crown', 24), 'Monarchia assoluta', 'Modalità alternativa'], ['mode_crisi', () => glyph('alert', 24), 'Crisi di regime e colpo di Stato', 'Modalità alternativa']
];
// what this account has of it, and the state of the purchase, for the card and for the page
function stateOf(snap, service, view) {
  const mega = view.mega ?? null, delivery = mega?.delivery?.state === 'consegnato' ? mega.delivery : null, reason = !snap.loggedIn ? 'login' : mega?.reason ?? 'closed', store = service.reason(MEGA_PRODUCT.id);
  const had = key => Boolean(delivery ? (key === 'chests' ? delivery.contents.filter(item => item.id.startsWith('chest-')).every(item => item.ok) : delivery.contents.find(item => item.id === key)?.ok) : mega?.owned?.includes(key));
  return { mega, delivery, reason, store, had, price: priceOf(snap, MEGA_PRODUCT.id), test: /*<test>*/Boolean(mega?.test && reason === 'available') || /*</test>*/false };
}
const tag = (own, delivery) => (own ? `<span class="shop-tag is-owned">${CHECK}<span>${delivery ? 'Consegnato' : 'Posseduto'}</span></span>` : '');
// the card: what it is, in a line, and the way to the page
export function megaCard(snap, service, view) {
  const { delivery, had, price } = stateOf(snap, service, view), first = ['pass', 'wheel', 'funds', 'adfree', 'chests', 'mode_monarchia'];
  return `<article class="shop-complete is-mega" data-shop-product="${MEGA_PRODUCT.id}"><div>${type('once')}<h3>Compra tutto</h3><p>Il Pass della stagione, le due modalità, l’avatar completo, le reazioni, le casse e un anno senza pubblicità, in un acquisto solo.</p>${priceBlock(price, 'una tantum')}${delivery ? `<p class="shop-tile-state">${CHECK}<span>Consegnato il ${esc(dateText(Date.parse(delivery.at)))}</span></p>` : ''}<div class="shop-cta"><button type="button" class="primary-button is-hero sp-open" data-shop-tab="tutto">Vedi che cosa contiene</button></div></div>
      <ul>${ROWS.filter(([key]) => first.includes(key)).map(([key, art, title, text]) => `<li class="${had(key) ? 'is-owned' : ''}"><span class="sg-art" aria-hidden="true">${art()}</span><b>${esc(title)}</b><small>${esc(text)}</small>${tag(had(key), delivery)}</li>`).join('')}</ul></article>`;
}
// how each content is delivered and how long it lasts: only what the server does (worker-billing.js deliverMega)
const day = at => new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' }).format(new Date(at));
const GROUPS = [
  ['Subito attivo', ['adfree', 'wardrobe_presidential', 'accessories', 'reactions_pack', 'archive_plus', 'mode_monarchia', 'mode_crisi']],
  ['Per questa stagione', ['pass']], ['Da usare quando vuoi', ['wheel', 'funds', 'chests']]
];
const LONG = () => ({
  pass: `Tutti i premi dei 30 livelli della Stagione 1, che finisce il ${day(seasonNow().endsAt)}. Non vale per le stagioni successive.`, wheel: 'Un gettone nella pagina Ricompense. Il giorno in cui lo usi hai quattro giri Premium oltre a quello gratuito; quelli non usati scadono a mezzanotte.',
  funds: 'Un buono nel Deposito premi: lo assegni a una carriera sola, scelta da te.', adfree: '365 giorni senza banner, riquadri e annunci a schermo intero. Se Ad-Free è già attivo si aggiungono in fondo. Non si rinnova.',
  wardrobe_presidential: 'Giacche, pantaloni e scarpe premium per il tuo politico. Per sempre.', accessories: 'Spille, medaglie, orologi, copricapi e gli altri accessori. Per sempre.', reactions_pack: 'Quindici reazioni animate per la chat e il Multiplayer. Per sempre.',
  chests: 'Arrivano chiuse nel Deposito premi: una Argento, una Tricolore, una Presidenziale. Le apri tu, una alla volta.', archive_plus: 'Cinque slot manuali in più per le tue partite. Per sempre.', mode_monarchia: 'La carriera nel Regno, con le sue regole e i suoi finali. Per sempre.', mode_crisi: 'La carriera della crisi della Repubblica e del colpo di Stato. Per sempre.'
});
export function megaPage(snap, service, view) {
  const { delivery, reason, store, had, price, test } = stateOf(snap, service, view), busy = Boolean(view.megaBusy), text = LONG(), byKey = Object.fromEntries(ROWS.map(row => [row[0], row]));
  const closed = store !== 'available' && !test, sale = !delivery && reason === 'available' && !closed;
  const hero = (label, extra) => `<button type="button" class="primary-button is-hero sc-cta" ${extra}>${label}</button>`;
  const act = delivery ? `${hero('Apri il Deposito premi', 'data-shop-hub="premi"')}<p class="shop-why">Consegnato il ${esc(dateText(Date.parse(delivery.at)))}.</p>`
    : reason === 'login' ? `${buyButton(MEGA_PRODUCT.id, 'login').replace(' cta-main', '')}`
      : test || sale ? `${hero(busy ? 'Consegna in corso…' : /*<test>*/test ? 'Prova senza pagare' : /*</test>*/'Acquista', `data-shop-mega-ask${busy ? ' disabled aria-busy="true"' : ''}`)}<p class="shop-why">${test ? 'Solo su questo sito di TEST: consegna tutto davvero, senza pagamento e senza registrare un acquisto.' : 'Prima del pagamento vedi il riepilogo dei premi casuali.'}</p>`
        : `<button type="button" class="primary-button is-hero sc-cta is-closed" disabled aria-disabled="true">${LOCK}<span>Non ancora disponibile</span></button><p class="shop-why">${esc(REASON[reason] ?? REASON.closed)}</p>`;
  const row = key => { const [, art, title] = byKey[key], own = had(key); return `<li class="${own ? 'is-owned' : ''}"><span class="sg-art" aria-hidden="true">${art()}</span><div><b>${esc(title)}</b><p>${esc(text[key])}</p></div>${tag(own, delivery)}</li>`; };
  return `<section class="shop-section mg" aria-labelledby="mg-h" data-shop-product="${MEGA_PRODUCT.id}"><button type="button" class="shop-back shop-link" data-shop-tab="evidenza">‹ Consigliato</button>
    <header class="mg-hero"><div class="mg-text">${type('once')}<h3 id="mg-h">Compra tutto</h3><p>Undici contenuti in un acquisto solo: le due modalità, l’avatar completo, il Pass della stagione, le casse e un anno senza pubblicità.</p>${priceBlock(price, 'una tantum')}<div class="mg-act">${act}</div>${delivery || reason === 'login' ? '' : `<button type="button" class="shop-link sc-odds" data-shop-odds="${MEGA_PRODUCT.id}" aria-haspopup="dialog">Informazioni e probabilità</button>`}${view.megaError ? `<p class="shop-notice is-warn" role="alert">${esc(view.megaError)}</p>` : ''}</div>
      <div class="mg-art" aria-hidden="true"><span class="is-a">${chestSvg('argento', { size: 150 })}</span><span class="is-b">${chestSvg('presidenziale', { size: 150 })}</span><span class="is-c">${chestSvg('tricolore', { size: 210 })}</span></div></header>
    ${GROUPS.map(([title, keys]) => `<section class="mg-group"><h4>${title}</h4><ul>${keys.map(row).join('')}</ul></section>`).join('')}
    <section class="mg-group mg-rules"><h4>Prima di comprare</h4><ul class="shop-list"><li>Si può comprare solo se non possiedi già una delle sue parti permanenti, il Pass Premium di questa stagione o un altro «Compra tutto»: così non paghi due volte la stessa cosa.</li><li>Casse e Ruota danno anche premi casuali: che cosa può uscire è in «Informazioni e probabilità». Dalle casse non esce mai un oggetto che hai già.</li><li>In caso di rimborso dello store le parti non ancora usate vengono ritirate.</li><li>Niente di quello che contiene dà punti, azioni o vantaggi nelle partite Multiplayer.</li></ul></section></section>`;
}
