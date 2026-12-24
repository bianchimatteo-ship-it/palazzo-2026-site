// The chain of a promise, step by step: said, written, decided, law, carried out, result. Each step is read from the acts of the game (the programme, the bills, the laws in force, the indicator of the area) and the
// first one that is missing carries the button that does it, so nobody has to look for it in another page. A promise that is only announced stays at the first step.
import { AREA_BY_ID, BILL_STAGE_TEXT, INSTRUMENT_KINDS } from '../data/simulation/policy-rules.js?v=20261224-12';
import { canManageParliament } from '../core/parliament-engine.js?v=20261224-12';
import { isPrimeMinister } from '../core/roles.js?v=20261224-12';
import { pertinent } from '../core/program-engine.js?v=20261224-12';
import { glyph } from './visuals.js?v=20261224-12';
import { arrow, esc, num } from './sections-kit.js?v=20261224-12';

const CHAMBER = { camera: 'Camera dei deputati', senato: 'Senato della Repubblica' };
const REFUSED = ['rejected', 'lapsed'], PASSED = ['approved', 'law', 'signed', 'promulgated', 'in-force'];
const go = (label, attrs, main = false) => ({ label, attrs, main });
export function promiseChain(promise, { state, view, week }) {
  const parliament = state.parliament, laws = [...(parliament?.laws ?? []), ...(parliament?.lawArchive ?? [])];
  const mine = laws.filter(law => law.id === promise.billId || (pertinent(law, promise) && (law.introducedAt ?? '') >= (promise.madeDate ?? '')));
  const bill = mine.find(law => law.id === promise.billId && !REFUSED.includes(law.stage)) ?? mine.find(law => PASSED.includes(law.stage)) ?? mine.find(law => !REFUSED.includes(law.stage)) ?? mine[0] ?? null;
  const dead = bill && REFUSED.includes(bill.stage), page = (view.proposals?.list ?? []).find(item => item.linkedPromiseId === promise.id) ?? null;
  const force = (state.society?.lawsApplied ?? []).find(item => pertinent(item, promise) && (item.week ?? 0) >= promise.madeWeek) ?? null;
  const seat = canManageParliament(parliament), premier = isPrimeMinister(parliament), power = view.power ?? {}, room = view.credibility?.room ?? null;
  const stage = id => (promise.stages ?? []).find(item => item.id === id)?.done ?? false, measure = promise.pledge === 'misura' || ['proposta', 'sostegno'].includes(promise.commitment);
  const program = go('Scrivi la proposta', 'data-view-filter="programPart" data-view-filter-value="programma"'), present = go(premier ? 'Porta il testo in Consiglio dei ministri' : 'Presenta il disegno di legge', `data-office="promise-bill" data-office-value="${esc(promise.id)}"`, true);
  const seatless = go('Prepara una candidatura', 'data-section-tab="elezioni" data-section-tab-value="candidatura"'), follow = go('Segui la legge in Parlamento', 'data-nav="leggi"', true);
  const where = bill && !force ? (PASSED.includes(bill.stage) ? 'Governo e ministeri: attuano la legge' : CHAMBER[bill.currentChamber] ?? 'Parlamento') : premier ? 'Consiglio dei ministri, poi Camera e Senato' : 'Camera dei deputati e Senato della Repubblica';
  const steps = [
    { id: 'promessa', label: 'Promessa', done: true, text: `Fatta alla settimana ${promise.madeWeek}${(promise.announced ?? []).length ? ', presentata in campagna' : ''}` },
    { id: 'proposta', label: 'Proposta', done: Boolean(page?.status === 'pubblicata' || (bill && !dead) || force), text: page ? `«${page.title}», ${page.status === 'pubblicata' ? 'pubblicata nel programma' : 'ancora in bozza'}` : bill ? 'Scritta direttamente come disegno di legge' : 'Manca un testo con misure, costo e copertura', act: program },
    { id: 'decisione', label: 'Decisione', done: Boolean(force || (bill && !dead && bill.stage !== 'proposal')), text: dead ? `«${bill.title}» è stata ${BILL_STAGE_TEXT[bill.stage]}: serve un nuovo testo` : bill ? `«${bill.title}»: ${BILL_STAGE_TEXT[bill.stage] ?? 'in corso'}` : 'Nessuno la sta ancora discutendo', act: bill && !dead ? follow : seat ? present : seatless },
    { id: 'legge', label: 'Legge', done: Boolean(force || (bill && PASSED.includes(bill.stage))), text: bill && PASSED.includes(bill.stage) ? 'Approvata' : 'Deve passare in entrambe le Camere', act: follow },
    { id: 'attuazione', label: 'Attuazione', done: Boolean(force) && stage('attuazione'), text: force ? `«${force.title}» è in vigore` : 'Comincia quando la legge entra in vigore', act: go('Guarda gli effetti nel Paese', 'data-nav="paese"') },
    { id: 'risultato', label: 'Risultato', done: measure ? promise.status === 'mantenuta' : stage('risultato'), text: measure ? 'Hai promesso la misura: vale quando è in vigore' : promise.baseline !== null && Number.isFinite(promise.indicator ?? promise.baseline) ? `${AREA_BY_ID[promise.area]?.label ?? 'Indicatore'}: da ${num(promise.baseline, 0)} a ${num(promise.indicator ?? promise.baseline, 0)} su 100` : 'Si misura sull’indicatore dell’area', act: go('Guarda gli effetti nel Paese', 'data-nav="paese"') }
  ];
  const left = promise.dueWeek - week, needs = force ? [] : [
    { ok: seat, text: 'Un seggio con un gruppo in Parlamento', act: seatless },
    { ok: Boolean(power.majority || premier || power.allies), text: 'Una maggioranza o alleati che la votino', act: go('Cerca alleati', 'data-nav="sondaggi" data-obs-view="alleanze"') },
    { ok: room === null || room >= (promise.cost ?? 0), text: `Margine di bilancio: servono ${num(promise.cost, 1)} mld${room === null ? '' : `, ce ne sono ${num(room, 1)}`}`, act: null },
    { ok: left >= 10 || Boolean(bill && !dead), text: left > 0 ? `Tempo: una legge chiede circa 10 settimane, ne restano ${left}` : 'Il tempo è scaduto: chiedi una proroga con «Modifica»', act: null }
  ];
  return { steps, next: steps.find(item => !item.done) ?? null, needs, where, bill, premier, seat };
}
export function chainBlock(promise, context, { agenda = null, settled = false } = {}) {
  const chain = promiseChain(promise, context), next = settled ? null : chain.next, button = item => item ? `<button type="button" class="${item.main ? 'primary-button' : 'secondary-button'}" ${item.attrs}>${item.label} ${arrow}</button>` : '';
  const recipients = promise.region ? `Chi vive in ${promise.region}` : AREA_BY_ID[promise.area]?.label ? `Chi si occupa di ${AREA_BY_ID[promise.area].label.toLowerCase()} in tutto il Paese` : 'Tutti gli elettori';
  const late = (promise.impediments ?? [])[0];
  return `<div class="pch" data-promise-chain="${esc(promise.id)}">
    <ol class="pch-steps">${chain.steps.map((item, index) => `<li class="${item.done ? 'is-done' : next === item ? 'is-next' : ''}"><i aria-hidden="true">${item.done ? '✓' : index + 1}</i><strong>${item.label}</strong><small>${esc(item.text)}</small></li>`).join('')}</ol>
    ${next ? `<div class="pch-next" data-promise-agenda="${esc(promise.id)}"><p><b>Prossimo passo: ${next.label.toLowerCase()}</b><span>${esc(chain.bill || next.id !== 'proposta' ? next.text : agenda?.next?.text ?? next.text)}</span></p>${button(next.act)}</div>` : ''}
    <dl class="pch-facts"><div><dt>Destinatari</dt><dd>${esc(recipients)}</dd></div><div><dt>Chi decide</dt><dd>${chain.where}</dd></div><div><dt>Strumento</dt><dd>${esc(INSTRUMENT_KINDS[promise.instrument]?.label ?? promise.instrument)}</dd></div><div><dt>Costo</dt><dd>${num(promise.cost, 1)} mld di bilancio, più il tempo per seguirla in Aula</dd></div>${late && !settled ? `<div class="is-late"><dt>Che cosa la frena</dt><dd>${esc(late)}</dd></div>` : ''}</dl>
    ${!settled && chain.needs.length ? `<ul class="pch-needs" aria-label="Che cosa serve">${chain.needs.map(item => `<li class="${item.ok ? 'is-ok' : ''}">${glyph(item.ok ? 'shield' : 'alert', 15)}<span>${esc(item.text)}</span>${!item.ok && item.act ? `<button type="button" class="text-link" ${item.act.attrs}>${item.act.label} ${arrow}</button>` : ''}</li>`).join('')}</ul>` : ''}</div>`;
}
