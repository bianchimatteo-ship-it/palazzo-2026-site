// Pages on what lives around the player («Persone e liste» has its own module, people-roster.js): «Attuazione delle leggi» is a pipeline board (each law on its four stations, from promulgation to the verdict); «Vita personale» is a quiet home page (optional: a switch, four gauges, the evening
// choices and the life events). Nothing here computes: it draws peopleView / lawCycleView / personalView.
export { BOND_BANDS, peopleFilters, renderPeoplePage } from './people-roster.js?v=20261226-3';
import { resText } from './visuals.js?v=20261226-3';
import { esc } from './charts.js?v=20261226-3';
import { donut, radar, rangeChart, stackedBar } from './chart-kit.js?v=20261226-3';
import { LAW_CYCLE_ACTIONS, STAGES } from '../core/law-cycle-engine.js?v=20261226-3';
import { priceOf, priceText } from '../core/price.js?v=20261226-3';
import { POLICY_AREAS } from '../data/simulation/policy-rules.js?v=20261226-3';

const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
const gauge = (value, tone = '') => `<span class="pp-gauge ${tone}" role="img" aria-label="${Math.round(value)}/100"><i data-grow style="width:${clamp(value)}%"></i></span>`;
// every button says what it costs (or «Gratuita») and, when blocked, why — the same price the store charges
// The actions of a card: those possible now as buttons (each with its price); those blocked are not a column of grey buttons but one short line that still says why each is blocked.
const actionBlock = (attr, id, actions) => {
  const open = actions.filter(action => action.available), shut = actions.filter(action => !action.available);
  return `<div class="pp-actions">${open.map(action => button(attr, `${id}|${action.id}`, action)).join('')}</div>${shut.length ? `<p class="pp-blocked"><i>Non ora</i>${shut.map(action => `<span><b>${esc(action.label)}</b> <small>${esc(action.reason ?? '')}</small></span>`).join('')}</p>` : ''}`;
};
const button = (attr, value, action) => { const tag = action.priceText ?? (action.cost ? `${action.cost} capitale politico` : 'Gratuita'); return `<button type="button" class="pp-act${tag === 'Gratuita' ? ' is-free' : ''}" ${attr}="${esc(value)}"${action.available ? '' : ' disabled'}${action.reason ? ` title="${esc(action.reason)}"` : ''}><span>${esc(action.label)}</span><small>${action.available ? resText(tag) : esc(action.reason)}</small></button>`; };

// Attuazione as an operations dashboard: what is in each phase, who answers for it, what is due and when, what it costs, how far it has got and what it is late on.
function implementationDashboard(view) {
  const items = view.items;
  if (!items.length) return '';
  const avg = key => Math.round(items.reduce((sum, item) => sum + (item[key] ?? 0), 0) / items.length);
  const late = items.filter(item => item.issue), mine = items.filter(item => item.player);
  const phases = [['Promulgazione', '#8EC3D6'], ['Decreti attuativi', '#6F8F78'], ['Attuazione', '#C4A66A'], ['Risultati', '#6FAE8A']];
  const counts = phases.map(([label, color], index) => ({ label, color, value: items.filter(item => item.step === index + 1).length }));
  const kpi = (label, value, note = '', tone = '') => `<div class="pp-dash-kpi ${tone}"><small>${esc(label)}</small><b>${value}</b>${note ? `<span>${esc(note)}</span>` : ''}</div>`;
  const rows = [...items].sort((a, b) => (b.issue ? 1 : 0) - (a.issue ? 1 : 0) || (a.weeksLeft ?? 99) - (b.weeksLeft ?? 99)).slice(0, 8).map(item => `<tr class="${item.issue ? 'is-late' : ''}"><th scope="row"><b>${esc(item.title)}</b><small>${esc(item.category)}${item.player ? ' · tua' : ''}</small></th><td>${esc(item.ministry ?? '—')}</td><td><span class="pp-phase p${item.step}">${esc(item.stageLabel.split(' · ')[0] ?? '')}</span></td><td class="num">${item.weeksLeft == null ? '—' : item.weeksLeft === 0 ? 'questa sett.' : `${item.weeksLeft} sett.`}</td><td>${gauge(item.efficacy, 'is-progress')}<b class="pp-mini">${item.efficacy}%</b></td><td class="num">${item.cost ? `${(item.cost / 100).toFixed(2).replace('.', ',')} pt` : '—'}</td><td>${item.issue ? `<span class="tone-bad">${esc(item.obstacles[0] ?? 'in ritardo')}</span>` : item.promise ? `<span>${esc(String(item.promise.title ?? item.promise.label ?? 'promessa'))}</span>` : '<span class="pp-quiet">—</span>'}</td></tr>`).join('');
  return `<section class="pp-dash" aria-label="Quadro operativo"><div class="pp-dash-kpis">${kpi('In attuazione', items.length, `${mine.length} tue`)}${kpi('In ritardo o bloccate', late.length, late.length ? 'da sbloccare' : 'nessuna', late.length ? 'is-alert' : '')}${kpi('Efficacia attesa', `${avg('efficacy')}%`, 'media')}${kpi('Copertura del territorio', `${avg('coverage')}%`, 'media')}</div>
    <div class="pp-dash-phases"><h3>Le leggi per fase</h3>${stackedBar(counts, { label: 'Leggi per fase di attuazione', unit: '', height: 18 })}</div>
    <div class="pp-table-wrap"><table class="pp-table pp-dash-table"><thead><tr><th scope="col">Legge</th><th scope="col">Responsabile</th><th scope="col">Fase</th><th scope="col" class="num">Scadenza</th><th scope="col">Progresso</th><th scope="col" class="num">Costo</th><th scope="col">Ostacoli e promessa</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}


// ---------- Attuazione: the operations room (always full: with no law in implementation it still shows the pipeline, the times, who answers, the tools and what is coming from Parliament) ----------
const PHASES = [
  { id: 'promulgazione', label: 'Promulgazione', who: 'Capo dello Stato', does: 'Firma e pubblicazione della legge.', can: 'Niente da fare: si attende.' },
  { id: 'decreti', label: 'Decreti', who: 'Ministero competente', does: 'I ministeri scrivono le norme attuative.', can: 'Sollecita i ministeri, sblocca i decreti fermi, rivedi il testo.' },
  { id: 'attuazione', label: 'Attuazione', who: 'Amministrazione e territori', does: 'Uffici e territori applicano la legge.', can: 'Rivedi il testo con gli uffici.' },
  { id: 'risultati', label: 'Risultati', who: 'Dati del Paese', does: 'Si misura se la legge ha funzionato.', can: 'Leggi il verdetto.' }
];
const PARLIAMENT_STAGE = { proposal: 'Presentata', commission: 'In commissione', amendments: 'Emendamenti in corso', 'final-vote': 'Verso il voto finale' };
const weeksText = n => n === 0 ? '<span>questa settimana</span>' : `<b>${n}</b> <span>${n === 1 ? 'settimana' : 'settimane'}</span>`;
function pipelineBoard(view) {
  const lane = (phase, index) => {
    const here = index === 3 ? view.done : view.items.filter(item => item.step === index + 1);
    const span = STAGES[phase.id]?.weeks ?? [0, 0];
    const chips = here.slice(0, 5).map(item => `<li class="${item.issue || item.obstacles?.length ? 'is-late' : ''}${item.outcome ? ` is-${esc(item.outcome.verdict)}` : ''}"><b>${esc(item.title)}</b><small>${item.player ? '<span>Tua</span>' : `<span>${esc(item.category)}</span>`}${item.weeksLeft != null ? ` <i aria-hidden="true">·</i> ${weeksText(item.weeksLeft)}` : ''}</small></li>`).join('');
    return `<li class="pp-lane" data-lane="${esc(phase.id)}"><header><span class="pp-lane-n">${index + 1}</span><h3>${esc(phase.label)}</h3><b class="pp-lane-count">${here.length}</b></header>
      <p class="pp-lane-who"><span>Responsabile</span> ${esc(phase.who)}</p><p class="pp-lane-does">${esc(phase.does)}</p>${span[1] ? `<p class="pp-lane-time"><span>Tempi tipici</span> <b>${span[0]}–${span[1]}</b> <span>settimane</span></p>` : ''}
      ${chips ? `<ul class="pp-lane-list">${chips}</ul>${here.length > 5 ? `<p class="pp-quiet"><b>+${here.length - 5}</b> <span>altre</span></p>` : ''}` : '<p class="pp-lane-empty">Nessuna legge in questa fase.</p>'}<p class="pp-lane-can"><span>Che cosa puoi fare</span> ${esc(phase.can)}</p></li>`;
  };
  return `<ol class="pp-lanes" aria-label="Le leggi sulle quattro fasi">${PHASES.map(lane).join('')}</ol>`;
}
function phaseTimes() {
  const rows = PHASES.filter(phase => STAGES[phase.id]?.weeks?.[1]).map(phase => ({ label: phase.label, low: STAGES[phase.id].weeks[0], high: STAGES[phase.id].weeks[1], mid: (STAGES[phase.id].weeks[0] + STAGES[phase.id].weeks[1]) / 2 }));
  return rangeChart(rows, { label: 'Quanto dura ogni fase, in settimane', min: 0, max: 16, digits: 0, unit: '' });
}
function deadlinesPanel(view) {
  const rows = [...view.items].sort((a, b) => (b.issue || b.obstacles?.length ? 1 : 0) - (a.issue || a.obstacles?.length ? 1 : 0) || (a.weeksLeft ?? 99) - (b.weeksLeft ?? 99)).map(item => {
    const late = item.issue || item.obstacles?.length;
    return `<tr class="${late ? 'is-late' : ''}"><th scope="row"><b>${esc(item.title)}</b><small>${esc(item.ministry ?? item.category)}</small></th><td>${esc(item.stageLabel.split(' · ')[0])}</td><td class="num">${item.weeksLeft != null ? weeksText(item.weeksLeft) : '—'}</td><td>${late ? `<span class="pp-state is-late">In ritardo</span><small>${esc(item.obstacles?.[0] ?? '')}</small>` : '<span class="pp-state">Regolare</span>'}</td></tr>`;
  }).join('');
  if (!rows) return `<div class="pp-two"><div><p class="pp-quiet">Nessuna scadenza in calendario. La prima compare quando il Parlamento approva una legge e questa viene promulgata: da quel giorno ogni fase ha un termine e un responsabile.</p><p class="pp-quiet">Un ritardo compare qui quando i decreti restano fermi nei ministeri, quando i tempi saltano o quando l’efficacia attesa scende sotto la soglia.</p></div><div>${phaseTimes()}</div></div>`;
  return `<div class="pp-table-wrap"><table class="pp-table pp-dash-table"><thead><tr><th scope="col">Legge</th><th scope="col">Fase</th><th scope="col" class="num">Prossimo termine</th><th scope="col">Stato</th></tr></thead><tbody>${rows}</tbody></table></div>${phaseTimes()}`;
}
function ministriesPanel(view) {
  const by = new Map();
  for (const item of view.items) { const key = item.ministry ?? 'Da assegnare'; const row = by.get(key) ?? { n: 0, late: 0, eff: 0 }; row.n += 1; row.late += item.issue || item.obstacles?.length ? 1 : 0; row.eff += item.efficacy ?? 0; by.set(key, row); }
  const rows = [...by].sort((a, b) => b[1].late - a[1].late || b[1].n - a[1].n).map(([name, row]) => `<tr class="${row.late ? 'is-late' : ''}"><th scope="row">${esc(name)}</th><td class="num">${row.n}</td><td class="num">${row.late}</td><td>${gauge(row.eff / row.n, 'is-progress')}<b>${Math.round(row.eff / row.n)}%</b></td></tr>`).join('');
  const map = new Map(); for (const area of POLICY_AREAS) if (area.portfolio) (map.get(area.portfolio) ?? map.set(area.portfolio, []).get(area.portfolio)).push(area.label);
  const who = `<details class="pp-more"><summary>Chi risponde di che cosa</summary><dl class="pp-facts pp-owner-map">${[...map].map(([ministry, areas]) => `<div><dt>${esc(ministry)}</dt><dd>${areas.map(esc).join(', ')}</dd></div>`).join('')}</dl></details>`;
  return `${rows ? `<div class="pp-table-wrap"><table class="pp-table pp-dash-table"><thead><tr><th scope="col">Ministero</th><th scope="col" class="num">Leggi</th><th scope="col" class="num">In ritardo</th><th scope="col">Efficacia media attesa</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="pp-quiet">Nessun ministero ha ancora una legge da attuare: il responsabile di ogni legge è il ministero del suo settore.</p>'}${who}`;
}
function parliamentPipeline(state) {
  const laws = (state?.parliament?.laws ?? []).filter(law => PARLIAMENT_STAGE[law.stage ?? law.status]);
  if (!laws.length) return '<p class="pp-quiet">Nessun testo in corso in Parlamento: quando ne viene presentato uno lo trovi qui, con la fase in cui si trova, prima che arrivi all’attuazione.</p><button type="button" class="pp-act" data-nav="leggi">Vai alle leggi in Parlamento</button>';
  const rows = laws.slice(0, 8).map(law => `<tr><th scope="row"><b>${esc(law.title)}</b><small>${esc(law.category ?? '')}</small></th><td>${esc(PARLIAMENT_STAGE[law.stage ?? law.status])}</td><td>${esc(law.sponsor?.label ?? '—')}</td></tr>`).join('');
  return `<div class="pp-table-wrap"><table class="pp-table pp-dash-table"><thead><tr><th scope="col">Testo</th><th scope="col">Fase in Parlamento</th><th scope="col">Presentato da</th></tr></thead><tbody>${rows}</tbody></table></div><button type="button" class="pp-act" data-nav="leggi">Vai alle leggi in Parlamento</button>`;
}
function toolsPanel() {
  const when = { sollecita: 'Solo mentre i decreti sono in corso.', sblocca: 'Solo se i decreti sono fermi.', revisione: 'Solo prima dei risultati.' };
  const rows = LAW_CYCLE_ACTIONS.map(action => `<tr><th scope="row">${esc(action.label)}</th><td>${esc(priceText(priceOf(action)))}</td><td>${esc(when[action.id] ?? '')}</td></tr>`).join('');
  return `<div class="pp-table-wrap"><table class="pp-table pp-dash-table"><thead><tr><th scope="col">Intervento</th><th scope="col">Costo</th><th scope="col">Quando</th></tr></thead><tbody>${rows}</tbody></table></div><p class="pp-quiet">Valgono per le leggi tue o del tuo Governo, una volta a settimana per legge.</p>`;
}
function verdictsPanel(view) {
  const counts = [['riuscita', 'Ha funzionato', '#6FAE8A'], ['mista', 'Risultati misti', '#C4A66A'], ['fallita', 'Non ha funzionato', '#B86F52']].map(([id, label, color]) => ({ label, color, value: view.done.filter(item => item.outcome.verdict === id).length }));
  const verdictText = verdict => verdict === 'riuscita' ? 'Ha funzionato' : verdict === 'mista' ? 'Risultati misti' : 'Non ha funzionato';
  const list = view.done.length ? `<ul class="pp-verdicts">${view.done.map(item => `<li class="is-${esc(item.outcome.verdict)}"><b>${esc(item.title)}</b><span>${verdictText(item.outcome.verdict)}</span><small>Punteggio ${item.outcome.score}</small></li>`).join('')}</ul>` : '';
  const chart = view.done.length ? donut(counts, { size: 150, thickness: 20, label: 'Verdetti delle leggi', unit: '', center: { value: String(view.done.length), label: 'leggi' } }) : '';
  const guide = `<ul class="pp-verdict-guide"><li class="is-riuscita"><b>Ha funzionato</b><span>L’indicatore della legge è migliorato rispetto al giorno del voto.</span></li><li class="is-mista"><b>Risultati misti</b><span>Qualcosa è migliorato, qualcosa no.</span></li><li class="is-fallita"><b>Non ha funzionato</b><span>L’indicatore non si è mosso o è peggiorato.</span></li></ul>`;
  return `${view.done.length ? `<div class="pp-two"><div>${chart}</div><div>${list}</div></div>` : '<p class="pp-quiet">Nessun verdetto ancora: arriva a fine attuazione, misurando l’indicatore della legge rispetto al giorno del voto.</p>'}${guide}`;
}

export function renderLawCyclePage(state, view) {
  return renderLawCycleBody(state, view);
}
function renderLawCycleBody(state, view) {
  // first the laws of the player and of the player's Government (they can act on them), then the others
  view = { ...view, items: [...view.items].sort((a, b) => Number(b.player) - Number(a.player)) };
  const PROMISE_STATUS = { 'non-avviata': 'non avviata', 'in-corso': 'in corso', 'in-ritardo': 'in ritardo', mantenuta: 'mantenuta', 'parzialmente-mantenuta': 'parzialmente mantenuta', 'non-mantenuta': 'non mantenuta' };
  const effectsText = item => item.effects ? `${item.effects.verdict === 'riuscita' ? 'Ha funzionato' : item.effects.verdict === 'mista' ? 'Risultati misti' : 'Non ha funzionato'}: ${esc(item.effects.focus)} ${item.effects.measured > 0 ? 'migliorata' : item.effects.measured < 0 ? 'peggiorata' : 'invariata'} rispetto al giorno del voto (punteggio ${item.effects.score}).` : 'Non ancora: gli effetti si misurano alla fine, confrontando il Paese con il giorno del voto.';
  const board = view.items.length ? view.items.map(item => `<article class="pp-law pp-pipeline${item.issue ? ' has-issue' : ''}" data-law-cycle="${esc(item.lawId)}"><header><span class="pp-role">${esc(item.category)}</span><h3>${esc(item.title)}</h3><span class="pp-badge${item.player ? '' : ' is-other'}">${esc(item.ownerLabel ?? (item.player ? 'La tua legge' : 'Altra legge'))}</span>${item.ministry ? `<p class="pp-ministry">Ministero: ${esc(item.ministry)}</p>` : ''}</header>
    <ol class="pp-track" aria-label="Fasi della legge">${['Promulgazione', 'Decreti', 'Attuazione', 'Risultati'].map((label, index) => `<li class="${index + 1 < item.step ? 'is-done' : index + 1 === item.step ? 'is-now' : ''}"><i></i><span>${label}</span></li>`).join('')}</ol>
    <p class="pp-stage"><span>${esc(item.stageLabel)}</span>${item.weeksLeft != null ? ` · prossimo passo entro ${item.weeksLeft === 0 ? 'questa settimana' : `${item.weeksLeft} ${item.weeksLeft === 1 ? 'settimana' : 'settimane'}`}` : ''}</p>
    <dl class="pp-meters"><div><dt>Efficacia attesa</dt><dd>${gauge(item.efficacy, 'is-progress')}<b>${item.efficacy}%</b></dd></div><div><dt>Copertura sul territorio</dt><dd>${gauge(item.coverage)}<b>${item.coverage}%</b></dd></div></dl>
    <dl class="pp-facts"><div><dt>Costo finora</dt><dd>${item.cost ? `${(item.cost / 100).toFixed(2)} punti di deficit` : 'nessuno ancora'}</dd></div><div><dt>Ostacoli</dt><dd>${item.obstacles.length ? `<ul>${item.obstacles.map(text => `<li>${esc(text)}</li>`).join('')}</ul>` : 'nessuno per ora'}</dd></div><div><dt>Effetti osservati</dt><dd>${effectsText(item)}</dd></div><div><dt>Promessa collegata</dt><dd>${item.promise ? `<button type="button" class="pp-link" data-nav="elezioni" data-section-tab="elezioni" data-section-tab-value="programma">${esc(item.promise.label)}</button> · ${esc(PROMISE_STATUS[item.promise.status] ?? item.promise.status)}${item.promise.verdict ? ` · ${esc(item.promise.verdict)}` : ''}` : 'nessuna promessa su questo tema'}</dd></div></dl>
    ${item.log.length ? `<details class="pp-more"><summary>Che cosa è successo</summary><ul class="pp-memory">${item.log.map(entry => `<li>${esc(entry.text)}</li>`).join('')}</ul></details>` : ''}
    ${actionBlock('data-lawcycle-act', item.lawId, item.actions)}</article>`).join('') : `<div class="pp-law-empty"><ol class="pp-track is-guide" aria-label="Il percorso di una legge dopo il voto">${[['Promulgazione', 'il Capo dello Stato firma'], ['Decreti', 'i ministeri scrivono le norme attuative'], ['Attuazione', 'uffici e territori la applicano'], ['Risultati', 'il Paese misura se funziona']].map(([label, hint]) => `<li><i></i><span>${label}</span><small>${hint}</small></li>`).join('')}</ol><p class="pp-quiet">Nessuna legge in attuazione: quando il Parlamento ne approva una, la segui qui fase per fase fino ai risultati.</p><button type="button" class="pp-act" data-nav="leggi">Vai alle leggi in Parlamento</button></div>`;
  const done = view.done.length ? `<ul class="pp-verdicts">${view.done.map(item => `<li class="is-${esc(item.outcome.verdict)}"><b>${esc(item.title)}</b><span>${item.outcome.verdict === 'riuscita' ? 'Ha funzionato' : item.outcome.verdict === 'mista' ? 'Risultati misti' : 'Non ha funzionato'}</span><small>Punteggio ${item.outcome.score}</small></li>`).join('')}</ul>` : '<p class="pp-quiet">Nessun verdetto ancora.</p>';
  const panel = (kicker, title, body, id) => `<section class="pp-section" aria-labelledby="${id}"><div class="pp-section-head"><span class="section-kicker">${kicker}</span><h2 id="${id}">${title}</h2></div>${body}</section>`;
  const cards = view.items.length ? `<section class="pp-section" aria-labelledby="pp-imp-cards"><div class="pp-section-head"><span class="section-kicker">LE SCHEDE</span><h2 id="pp-imp-cards">Ogni legge, passo dopo passo</h2></div><div class="pp-grid pp-laws">${board}</div></section>` : '';
  return `<div class="pp-page">${panel('DALL’APPROVAZIONE AI RISULTATI', 'Leggi in attuazione', `${implementationDashboard(view)}${pipelineBoard(view)}`, 'pp-imp-pipe')}
  ${panel('CALENDARIO', 'Scadenze e ritardi', deadlinesPanel(view), 'pp-imp-dead')}
  ${panel('RESPONSABILI', 'Chi risponde di ogni legge', ministriesPanel(view), 'pp-imp-min')}
  ${panel('IN ARRIVO', 'Che cosa sta per arrivare dal Parlamento', parliamentPipeline(state), 'pp-imp-parl')}
  ${panel('STRUMENTI', 'Come si interviene', toolsPanel(), 'pp-imp-tools')}
  ${cards}
  ${panel('VERDETTI', 'Che cosa hanno prodotto', verdictsPanel(view), 'pp-imp-verd')}</div>`;
}

// An evening choice as a card whose parts never run into one another: the name, then cost, duration and availability each with its own label, and the reason when it is not possible.
const lifeAction = action => {
  const funds = action.price?.funds ?? 0, ap = action.ap ?? 0;
  return `<button type="button" class="pp-act pp-life-act${action.available ? '' : ' is-off'}" data-life-act="${esc(action.id)}"${action.available ? '' : ' disabled'}${action.reason ? ` title="${esc(action.reason)}"` : ''}>
    <span class="pa-name">${esc(action.label)}</span>
    <span class="pa-facts"><span class="pa-fact"><i>Costo</i><b>${funds ? `${funds} €` : 'Gratuita'}</b></span><span class="pa-fact"><i>Durata</i><b>${ap ? `${ap} ${ap === 1 ? 'giorno' : 'giorni'}` : 'Poche ore'}</b></span></span>
    ${action.reason ? `<small class="pa-reason">${esc(action.reason)}</small>` : ''}</button>`;
};
// What each evening choice restores (read from the effects of the action in the engine: the meters it moves), so the page can say what helps and group the choices by what they are for.
const LIFE_HELPS = Object.freeze({ telefonata: ['family', 'stress'], passeggiata: ['stress'], famiglia: ['family', 'stress'], amici: ['friends', 'stress'], riposo: ['health', 'stress'], visita: ['health'], figli: ['family'], 'amico-stampa': ['friends'], cura: ['health'], vacanza: ['stress', 'family', 'health'], terapia: ['stress', 'health'], corsa: ['health', 'stress'], genitori: ['family'], coppia: ['family', 'stress'], calcetto: ['friends', 'health']});
const LIFE_GROUPS = Object.freeze([['stress', 'Per scaricare la tensione'], ['health', 'Per la salute'], ['family', 'Per la famiglia'], ['friends', 'Per gli amici']]);
const LIFE_METER_NAMES = Object.freeze({ health: 'la salute', stress: 'lo stress', family: 'la famiglia', friends: 'gli amici' });
// The balance between work and life: the mean of what is good (health, family, friends, calm = 100 − stress), the weakest of the four and what helps it now.
function lifeBalance(view) {
  const get = id => view.meters.find(meter => meter.id === id)?.value;
  const parts = { health: get('health'), stress: Number.isFinite(get('stress')) ? 100 - get('stress') : null, family: get('family'), friends: get('friends') };
  const known = Object.entries(parts).filter(([, value]) => Number.isFinite(value));
  if (known.length < 2) return '';
  const score = Math.round(known.reduce((sum, [, value]) => sum + value, 0) / known.length);
  const weakest = [...known].sort((a, b) => a[1] - b[1])[0][0];
  const verdict = score >= 65 ? ['In equilibrio', 'good'] : score >= 45 ? ['Da tenere d’occhio', 'warn'] : ['In sofferenza', 'bad'];
  const helps = view.actions.filter(action => action.available && (LIFE_HELPS[action.id] ?? []).includes(weakest)).slice(0, 2);
  return `<section class="pp-balance tone-${verdict[1]}" aria-label="Equilibrio tra lavoro e vita"><div class="pp-ring" style="--v:${score}" role="img" aria-label="${score}/100"><b>${score}</b></div><div><span class="section-kicker">EQUILIBRIO TRA LAVORO E VITA</span><h2>${verdict[0]}</h2><p><span>Il punto più fragile è</span> <b>${LIFE_METER_NAMES[weakest]}</b>.${helps.length ? '' : ' <span>Per ora nessuna scelta a portata lo migliora: il tempo o i fondi non bastano.</span>'}</p>${helps.length ? `<div class="pp-balance-help"><small>Ti aiuta adesso</small>${helps.map(action => `<button type="button" class="pp-act" data-life-act="${esc(action.id)}">${esc(action.label)}</button>`).join('')}</div>` : ''}</div></section>`;
}
// The evening choices grouped by what they are for (an action that helps several things sits under the first of the groups it serves).
function lifeGroups(view) {
  const placed = new Set();
  return LIFE_GROUPS.map(([meter, label]) => {
    const items = view.actions.filter(action => !placed.has(action.id) && (LIFE_HELPS[action.id] ?? [])[0] === meter);
    items.forEach(action => placed.add(action.id));
    return items.length ? `<div class="pp-life-group"><h3>${label}</h3><div class="pp-actions">${items.map(lifeAction).join('')}</div></div>` : '';
  }).join('') + (() => { const rest = view.actions.filter(action => !placed.has(action.id)); return rest.length ? `<div class="pp-life-group"><h3>Altro</h3><div class="pp-actions">${rest.map(lifeAction).join('')}</div></div>` : ''; })();
}
const ROLE_ACTIONS = Object.freeze({ partner: ['coppia', 'famiglia', 'telefonata'], figlio: ['figli', 'famiglia'], genitore: ['genitori', 'telefonata', 'visita'], amico: ['calcetto', 'amici', 'amico-stampa'] });
const MOOD_TONE = Object.freeze({ vicino: 'good', sereno: 'good', teso: 'warn', distante: 'bad' });
const initials = name => String(name ?? '?').trim().slice(0, 1).toUpperCase();
const kindLabel = kind => ({ anniversario: 'Anniversario', compleanno: 'Compleanno', recita: 'Recita', controllo: 'Controllo medico' })[kind] ?? 'Impegno';
// One person of the personal life: who it is, how the relationship stands, where it is going and what the player can do about it now.
function personCard(person, view) {
  const spark = (person.history ?? []).length >= 3 ? `<svg class="pp-spark" viewBox="0 0 80 24" width="80" height="24" role="img" aria-label="Andamento del legame"><polyline fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" points="${person.history.map((value, i) => `${(i / (person.history.length - 1) * 78 + 1).toFixed(1)},${(23 - clamp(value) / 100 * 22).toFixed(1)}`).join(' ')}"/></svg>` : '';
  const trend = person.trend > 0.5 ? `<span class="tone-good">in crescita</span>` : person.trend < -0.5 ? `<span class="tone-bad">in calo</span>` : '<span>stabile</span>';
  const acts = (ROLE_ACTIONS[person.role] ?? []).map(id => view.actions.find(action => action.id === id)).filter(Boolean).filter(action => person.role !== 'amico' || action.id !== 'amico-stampa' || person.kind === 'giornalista').slice(0, 2);
  const last = person.lastWeeks == null ? '' : person.lastWeeks === 0 ? 'visto questa settimana' : `ultimo contatto ${person.lastWeeks} ${person.lastWeeks === 1 ? 'settimana' : 'settimane'} fa`;
  return `<article class="pp-person is-${esc(person.role)} mood-${esc(person.mood)}"><header><span class="pp-avatar" aria-hidden="true">${esc(initials(person.name))}</span><div><h3>${esc(person.name)}</h3><small>${esc(person.label)}${person.age ? ` · ${person.age} anni` : ''}${person.note ? ` · ${esc(person.note)}` : ''}</small></div><span class="pp-mood tone-${MOOD_TONE[person.mood] ?? 'neutral'}">${esc(person.moodLabel)}</span></header>
    <div class="pp-person-bond"><b>${person.bond}</b>${gauge(person.bond)}${spark}</div><p class="pp-person-meta">${trend}${last ? ` · <span>${esc(last)}</span>` : ''}</p>
    ${acts.length ? `<div class="pp-actions">${acts.map(action => `<button type="button" class="pp-act" data-life-act="${esc(action.id)}" ${action.available ? '' : `disabled title="${esc(action.reason)}"`}>${esc(action.label)}</button>`).join('')}</div>` : ''}</article>`;
}
export function renderLifePage(state, view) {
  if (!view || !view.enabled) return `<div class="pp-page pp-life"><section class="pp-life-off"><span class="section-kicker">FACOLTATIVA</span><h2>La vita personale è spenta</h2><p>Se la accendi, la carriera ha anche una famiglia, la salute, lo stress e gli amici: il lavoro li consuma, il tempo che dedichi loro li restituisce, e ogni tanto la vita chiede una scelta. Puoi spegnerla quando vuoi.</p><ul><li><b>Famiglia</b><small>tempo e scelte di casa</small></li><li><b>Salute</b><small>il fisico regge il ritmo?</small></li><li><b>Stress</b><small>sale con il lavoro</small></li><li><b>Amici</b><small>chi c’è fuori dalla politica</small></li></ul><button type="button" class="pp-act is-primary" data-life-toggle="on">Accendi la vita personale</button></section></div>`;
  const pending = view.pending ? `<section class="cv-dispatch pp-life-event" aria-labelledby="pp-ev"><span class="section-kicker">UNA SCELTA</span><h3 id="pp-ev">${esc(view.pending.title)}</h3><p>${esc(view.pending.body)}</p><div class="pp-actions">${view.pending.choices.map(choice => `<button type="button" class="pp-act" data-life-decide="${esc(choice.id)}">${esc(choice.label)}</button>`).join('')}</div></section>` : '';
  const get = id => view.meters.find(meter => meter.id === id)?.value ?? 0;
  const shape = radar([{ label: 'Salute', value: get('health') }, { label: 'Calma', value: 100 - get('stress') }, { label: 'Famiglia', value: get('family') }, { label: 'Amici', value: get('friends') }], { size: 220, label: 'Equilibrio' });
  const meters = `<div class="pp-life-meters">${view.meters.map(meter => `<div class="pp-life-meter is-${esc(meter.id)}"><span>${esc(meter.label)}</span><b>${meter.value}</b>${gauge(meter.value, meter.good === 'low' ? 'is-bad' : '')}</div>`).join('')}</div>`;
  const conditions = `${view.condition ? `<span class="pp-flag is-bad"><b>${esc(view.condition.label)}</b> · cure ${view.condition.treated ?? 0} su 3</span>` : ''}${view.burnout ? '<span class="pp-flag is-bad"><b>Stress al massimo</b> · tre settimane così e arriva l’esaurimento</span>' : ''}`;
  const people = (view.people ?? []).length ? `<section class="pp-section"><div class="pp-section-head"><span class="section-kicker">LE PERSONE DELLA TUA VITA</span><h2>Chi ti sta accanto</h2></div><div class="pp-people-grid">${view.people.map(person => personCard(person, view)).join('')}</div></section>` : '';
  const calendar = `<section class="pp-section pp-calendar"><div class="pp-section-head"><span class="section-kicker">CALENDARIO PERSONALE</span><h2>Gli impegni che non sono politica</h2></div>${(view.calendar ?? []).length ? `<ol class="pp-cal">${view.calendar.map(item => `<li class="${item.weeksLeft <= 1 ? 'is-soon' : ''}"><span class="pp-when"><b>${item.weeksLeft <= 0 ? 'ora' : item.weeksLeft}</b><small>${item.weeksLeft <= 0 ? 'questa settimana' : item.weeksLeft === 1 ? 'settimana' : 'settimane'}</small></span><span><strong>${esc(item.title)}</strong><small>${esc(kindLabel(item.kind))}${item.whoName ? ` · ${esc(item.whoName)}` : ''} · se lo salti il legame cala di ${item.penalty}</small></span></li>`).join('')}</ol>` : '<p class="pp-quiet">Nessun impegno nelle prossime settimane.</p>'}</section>`;
  const incoming = (view.incoming ?? []).length ? `<section class="pp-section pp-incoming"><div class="pp-section-head"><span class="section-kicker">CONSEGUENZE IN ARRIVO</span><h2>Ciò che hai scelto sta per presentare il conto</h2></div><ul>${view.incoming.map(item => `<li><b>${item.weeksLeft === 0 ? 'questa settimana' : `tra ${item.weeksLeft} ${item.weeksLeft === 1 ? 'settimana' : 'settimane'}`}</b><span>${esc(item.text)}</span>${item.from ? `<small>${esc(item.from)}</small>` : ''}</li>`).join('')}</ul></section>` : '';
  return `<div class="pp-page pp-life">${pending}
  <section class="pp-life-hero"><div class="pp-life-hero-main">${lifeBalance(view)}${meters}<p class="pp-quiet">${view.partner.has ? 'Hai accanto una persona.' : 'Vivi da solo.'}${view.children ? ` ${view.children} ${view.children === 1 ? 'figlio' : 'figli'}.` : ''}</p>${conditions ? `<div class="pp-flags">${conditions}</div>` : ''}</div><div class="pp-life-hero-chart">${shape}</div></section>
  ${people}
  <div class="pp-two">${calendar}${incoming || '<section class="pp-section pp-incoming"><div class="pp-section-head"><span class="section-kicker">CONSEGUENZE IN ARRIVO</span><h2>Niente in sospeso</h2></div><p class="pp-quiet">Le scelte importanti della vita possono avere conseguenze settimane dopo: quando ce ne sono, le vedi qui prima che arrivino.</p></section>'}</div>
  <section class="pp-section"><div class="pp-section-head"><span class="section-kicker">IL TEMPO CHE TI RESTA</span><h2>Che cosa puoi fare questa settimana</h2></div>${lifeGroups(view)}</section>
  ${view.log.length ? `<section class="pp-section"><div class="pp-section-head"><span class="section-kicker">DIARIO</span><h2>Le ultime settimane</h2></div><ul class="pp-log">${view.log.map(item => `<li>${esc(item.text)}</li>`).join('')}</ul></section>` : ''}
  <section><button type="button" class="pp-act" data-life-toggle="off">Spegni la vita personale</button></section></div>`;
}
