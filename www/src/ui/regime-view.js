// The page of the regime (alternative scenarios), composed as a palace: the seal with the form of State and who holds the power, the balance of powers (legitimacy against dissent, the apparatus against the
// opposition, stability against resentment), the institutions as an organisation chart under the head, the decision the regime asks for as a dispatch, the coup that matures, the changes of regime and the log.
// Everything shown comes from core/regime-engine.js (regimeView); the buttons only call the store.
import { resText } from './visuals.js?v=20261228-1';
import { ringTone } from './rings.js?v=20261228-1';
import { esc } from './charts.js?v=20261228-1';
import { sectionHero } from './sections-kit.js?v=20261228-1';
import { playerOf } from './candidacy-cards.js?v=20261228-1';
import { face, facePlate, titleFor } from './regime-faces.js?v=20261228-1';
import { FORM_INSTITUTIONS, electoralModeOf, modeProfile } from '../core/game-modes.js?v=20261228-1';

const tone = item => ringTone(item.value, { invert: item.good === 'low', good: item.good === 'low' ? 45 : 60, bad: item.good === 'low' ? 65 : 35 });
const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
const bar = value => `<span class="rg-bar" role="img" aria-label="${Math.round(value)} su 100"><i data-grow style="width:${clamp(value)}%"></i></span>`;
// The balance: the two forces pull from the centre, each towards its side; the longer arm is the one that prevails.
const DUELS = Object.freeze([['legitimacy', 'dissent'], ['loyalty', 'opposition'], ['stability', 'resentment']]);
const duel = (a, b) => `<li class="rg-duel" data-pair="${esc(a.id)}-${esc(b.id)}"><span class="rg-duel-name">${esc(a.label)}</span><div class="rg-duel-track" role="img" aria-label="${esc(a.label)} ${a.value}, ${esc(b.label)} ${b.value}"><i class="rg-arm is-left" style="width:${clamp(a.value) / 2}%"></i><i class="rg-arm is-right" style="width:${clamp(b.value) / 2}%"></i></div><span class="rg-duel-name is-right">${esc(b.label)}</span><b class="rg-duel-num">${a.value}</b><b class="rg-duel-num is-right">${b.value}</b></li>`;
// What the form of State in force allows (the same table the engine obeys: core/game-modes.js FORM_INSTITUTIONS): an assembly, a government, free parties, free elections.
const FORM_RULES = [['parliament', 'Parlamento', 'le Camere votano le leggi', 'nessuna assemblea elettiva'], ['government', 'Governo', 'un esecutivo con fiducia', 'decide il vertice'], ['parties', 'Partiti liberi', 'si fondano e competono', 'nessun partito libero'], ['elections', 'Elezioni', 'si vota e ci si candida', 'nessuna elezione libera']];
// (a «regime autoritario» does vote, but not freely: the row says which vote it is)
const CONTROLLED = 'solo consultazioni controllate';
function formRules(form) {
  const rules = FORM_INSTITUTIONS[form];
  if (!rules) return '';
  return `<ul class="rg-rules" aria-label="Che cosa permette questa forma di Stato">${FORM_RULES.map(([id, label, yes, no]) => `<li class="${rules[id] && !(id === 'elections' && electoralModeOf(form) === 'controllate') ? 'is-yes' : 'is-no'}"><i aria-hidden="true">${id === 'elections' && electoralModeOf(form) === 'controllate' ? '!' : rules[id] ? '✓' : '✕'}</i><b>${label}</b><small>${id === 'elections' && electoralModeOf(form) === 'controllate' ? CONTROLLED : rules[id] ? yes : no}</small></li>`).join('')}</ul>`;
}
// The decision of the regime: the head chooses; who is not the head makes the own line known, once, and then waits for the answer.
export const decisionText = d => d.canDecide ? 'Se non rispondi, lo staff sceglie per te l’opzione prudente.' : d.push ? 'Hai fatto sapere la tua linea: la risposta spetta al vertice.' : `La decisione spetta al vertice: puoi spingere per una linea (${d.pushCost} capitale politico), il tuo peso dipende dalla carica.`;
export const decisionPrice = (d, option) => d.canDecide ? `${option.cost ? `Costo: ${option.cost} capitale politico${option.affordable ? '' : ' (non basta)'}` : 'Nessun costo'}${option.default ? ' · scelta dello staff' : ''}` : d.push === option.id ? 'La tua linea' : 'Spingi per questa linea';
export const decisionAttrs = (d, option) => d.canDecide ? `data-regime-decide="${esc(option.id)}"${option.affordable ? '' : ' disabled'}` : `data-regime-push="${esc(option.id)}"${d.canPush ? '' : ' disabled'}${d.push === option.id ? ' aria-pressed="true"' : ''}`;
const pct = value => `${String(value).replace('.', ',')}%`;
const weeksText = n => `${n} ${n === 1 ? 'settimana' : 'settimane'}`;
const STAGES = [['calendario', 'In calendario'], ['liste', 'Deposito delle liste'], ['verdetto', 'Liste decise, campagna']];
// The consultations of a «regime autoritario»: where the next one is, who is admitted, how the votes will be counted, and every one already held.
export function ballotPanel({ ballot, ballots = [], assembly = null }) {
  if (!ballot) return '';
  const at = STAGES.findIndex(([id]) => id === ballot.stage);
  const facts = [['Lista dell’opposizione', ballot.admitted === true ? 'ammessa' : ballot.admitted === false ? 'esclusa' : ballot.filed ? 'depositata, in attesa' : 'non ancora depositata'], ['Conteggio', ballot.mode === 'gestita' ? 'controllato dal vertice' : ballot.mode === 'libera' ? 'reale' : 'da decidere'], ['Lavoro sulle liste del regime', `${ballot.push}/4`], ['Campagna contraria', ballot.admitted === false ? `astensione ${ballot.boycott}/4` : `${ballot.against}/4`]];
  const seats = assembly ? `<p class="rg-lone"><span>Assemblea in carica</span><b>${assembly.regime} regime · ${assembly.opposition} opposizione · ${assembly.others} altri</b></p>` : '';
  const past = ballots.length ? `<ul class="rg-log">${ballots.map(item => `<li data-kind="consultazione"><time>${esc(item.date)}</time><span>${esc(`Consultazione ${item.mode}: regime ${pct(item.regime)}, opposizione ${item.admitted ? pct(item.opposition) : 'esclusa'}, affluenza ${pct(item.turnout)}.`)}</span></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessuna consultazione ancora tenuta.</p>';
  return `<div class="rg-ballot"><p class="rg-ballot-when"><b>${ballot.weeksLeft}</b> <span>${ballot.weeksLeft === 1 ? 'settimana' : 'settimane'} alla prossima consultazione</span></p><ol class="rg-ballot-steps">${STAGES.map(([id, label], i) => `<li class="${i < at ? 'is-done' : i === at ? 'is-now' : ''}"${i === at ? ' aria-current="step"' : ''}>${esc(label)}</li>`).join('')}</ol><dl class="rg-ballot-facts">${facts.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl><p class="rg-note">Non è un’elezione democratica: il regime fissa la data, un consiglio di vigilanza ammette o esclude le liste, il vertice decide come si conta.</p>${seats}${past}</div>`;
}
// What the role has to reach, and what already happened to it.
export function goalsPanel({ goals = [], outcomes = [] }) {
  if (!goals.length && !outcomes.length) return '';
  return `<section class="rg-goals"><span class="section-kicker">I TUOI OBIETTIVI</span>${goals.length ? `<ul>${goals.map(goal => `<li class="${goal.done ? 'is-done' : ''}"><span>${esc(goal.label)}</span>${bar(goal.progress)}<b>${goal.done ? 'Raggiunto' : goal.weeks ? `${goal.weeks.done}/${goal.weeks.need} settimane` : `${goal.progress}%`}</b></li>`).join('')}</ul>` : ''}${outcomes.length ? `<ol class="rg-timeline">${outcomes.slice().reverse().map(item => `<li data-kind="${esc(item.kind)}"><time>${esc(item.date)}</time><span>${esc(item.text)}</span></li>`).join('')}</ol>` : ''}</section>`;
}
// The indicator that only this form of State has (core/regime-forms.js), under the page title.
const ownPanel = own => own ? `<section class="rg-own" data-tone="${ringTone(own.value)}"><div><h3>${esc(own.label)}</h3><p>${esc(own.hint)}</p></div><b>${own.value}</b>${bar(own.value)}</section>` : '';
// Where a plot has arrived: the steps with what each one asks, the sides, and the chance the engine would give it today.
export const roadPanel = road => road ? `<section class="rg-road"><ol>${road.steps.map(step => `<li class="${step.ok ? 'is-ok' : ''}"><i aria-hidden="true"></i><b>${esc(step.label)}</b><small>${esc(step.need)}</small></li>`).join('')}</ol><ul class="rg-sides">${road.sides.map(side => `<li data-side="${esc(side.id)}"><span>${esc(side.label)}</span>${bar(side.value)}<b>${side.value}</b><small>${esc(side.note)}</small></li>`).join('')}</ul>${road.chance === null ? '' : `<p class="rg-chance">Se tentassero oggi riuscirebbero ${road.chance} volte su 100. Sono in moto da ${weeksText(road.weeks)}.</p>`}</section>` : '';
const priceLine = price => [price.funds ? `${price.funds} fondi` : '', price.capital ? `${price.capital} capitale politico` : '', price.ap ? `${price.ap} ${price.ap === 1 ? 'giorno' : 'giorni'}` : ''].filter(Boolean).join(' · ');
const moveButton = (attr, item, chance = null) => `<button type="button" class="rg-action${item.available ? '' : ' is-wait'}" ${attr}${item.available ? '' : ' disabled'}><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small>${chance === null ? '' : `<small>Riesce ${chance} volte su 100</small>`}<em>${item.available ? resText(priceLine(item.price)) : esc(item.reason)}</em></button>`;
// A classic career before either special mode: the two roads, the monarchist project when it has started, and what is needed to open them.
export function risePanel(rise) {
  if (!rise) return '<section class="hq-panel"><p class="quiet-copy">Questa carriera appartiene alla famiglia Classica: non ha un regime alternativo.</p></section>';
  const locked = '<p class="rg-note">Si apre con la modalità acquistata nel Negozio.</p><button type="button" class="secondary-button" data-action="shop">Vai al Negozio</button>';
  const road = (scenario, kind, title, text, label) => `<article class="rg-way" data-way="${kind}" data-locked="${rise.access[scenario].ok ? 'false' : 'true'}"><h3>${title}</h3><p>${text}</p>${rise.access[scenario].ok ? `<button type="button" class="primary-button" data-rise-start="${kind}">${label}</button>` : locked}</article>`;
  const project = rise.project;
  if (project) {
    const parts = project.parts.map(part => `<li class="rg-way-part${part.value >= part.absolute ? ' is-ready' : ''}"><span>${esc(part.label)}</span><b>${part.value}</b>${bar(part.value)}<small>Monarchia assoluta ${part.absolute} · costituzionale ${part.constitutional}</small></li>`).join('');
    return `<section class="rg-page rg-rise"><section class="rg-dossier" data-area="appoggi"><header><h3>Il progetto monarchico</h3><p class="rg-intro">Gli appoggi si costruiscono settimana dopo settimana e, se trascurati, si consumano.</p></header><ul class="rg-way-parts">${parts}</ul><div class="rg-actions">${project.moves.map(item => moveButton(`data-rise-act="${esc(item.id)}"`, item)).join('')}</div></section>
      <section class="rg-dossier" data-area="proclama"><header><h3>La proclamazione</h3><p class="rg-intro">È un passo senza ritorno. Se fallisce, gli appoggi si dimezzano e per un periodo non si può ritentare.</p></header><div class="rg-actions">${project.proclaim.map(item => moveButton(`data-rise-act="${esc(item.id)}"`, item, item.chance)).join('')}</div></section>
      ${project.log.length ? `<section class="rg-dossier"><header><h3>Che cosa è accaduto</h3></header><ul class="rg-log">${project.log.slice(0, 8).map(item => `<li><time>${esc(item.date ?? '')}</time><span>${esc(item.text)}</span></li>`).join('')}</ul></section>` : ''}
      <button type="button" class="secondary-button" data-rise-abandon>Abbandona il progetto</button></section>`;
  }
  return `<section class="rg-page rg-rise"><div class="rg-ways">${road('monarchia-assoluta', 'monarchia', 'Verso la monarchia', 'Costruisci gli appoggi e proclama il Regno. Cambiano istituzioni, ruoli, leggi, successione e obiettivi: partiti ed elezioni possono sparire.', 'Avvia il progetto monarchico')}${road('crisi-di-regime', 'crisi', 'Crisi di regime', 'Le istituzioni entrano in conflitto. Puoi difenderle, o guidare una congiura fino al colpo di Stato. La crisi non si richiude a comando.', 'Apri la crisi')}</div></section>`;
}
// The player's own plot: the four sides, the support they add up to, the chance today and how much of it is already suspected.
export const plotPanel = plot => plot ? `<ul class="rg-sides">${plot.factions.map(item => `<li data-side="${esc(item.id)}"><span>${esc(item.label)}</span>${bar(item.value)}<b>${item.value}</b></li>`).join('')}<li data-side="sospetti"><span>Sospetti</span>${bar(plot.exposure)}<b>${plot.exposure}</b></li></ul><p class="rg-chance">Appoggio complessivo ${plot.support} su 100. Se agissi oggi riusciresti ${plot.chance} volte su 100.</p>` : '';
const inForce = list => list.length ? `<ul class="rg-log">${list.map(item => `<li><time>In vigore</time><span><b>${esc(item.label)}</b> — ${esc(item.detail)}</span></li>`).join('')}</ul>` : '';
// The regions: the map coloured by how much each one holds to the power, the region picked with who governs it and the moves of the office held, the list from the farthest to the nearest.
const HOLDS = [[60, 'salda', '#2f8a5f'], [45, 'tiepida', '#8f9a4c'], [32, 'incerta', '#c08a35'], [20, 'lontana', '#b8563a'], [-1, 'perduta', '#7d2430']];
const holdOf = value => HOLDS.find(([min]) => value >= min);
export function landsPanel(view, picked, boundaries) {
  if (!view) return '<p class="quiet-copy">Le istituzioni ordinarie sono tornate: le regioni si governano con il voto.</p>';
  const land = view.rows.find(item => item.name === picked) ?? view.rows.find(item => item.home) ?? view.rows[0], [, word] = holdOf(land.hold), byName = new Map(view.rows.map(item => [item.name, item]));
  const [, , w, h] = boundaries?.viewBox ?? [0, 0, 1, 1];
  const map = boundaries?.regions?.length ? `<svg class="rl-map" viewBox="-6 -6 ${w + 12} ${h + 12}" role="group" aria-label="Le regioni e la loro vicinanza al potere">${boundaries.regions.map(item => { const row = byName.get(item.name); return row ? `<path d="${item.d}" fill="${holdOf(row.hold)[2]}" class="${row === land ? 'is-on' : ''}${row.home ? ' is-home' : ''}" data-view-filter="regime-land" data-view-filter-value="${esc(item.name)}" role="button" tabindex="0" aria-label="${esc(item.name)}, tenuta ${row.hold} su 100"><title>${esc(item.name)}: ${row.hold}</title></path>` : ''; }).join('')}</svg>` : '';
  const moves = land.moves.map(move => `<button type="button" class="rg-action${move.available ? '' : ' is-wait'}" data-office="regime-land" data-office-from="regime" data-office-value="${esc(`${land.name}|${move.id}`)}"${move.available ? '' : ' disabled'}><strong>${esc(move.label)}</strong><small>${esc(move.detail)}</small><em>${move.available ? `Tenuta ${move.gain > 0 ? '+' : '−'}${Math.abs(move.gain)} · ${[move.ap ? `${move.ap} ${move.ap === 1 ? 'giorno' : 'giorni'}` : '', move.cost ? resText(`${move.cost} capitale politico`) : ''].filter(Boolean).join(' · ') || 'gratis'}` : esc(move.reason)}</em></button>`).join('');
  return `<section class="rl-page"><p class="rl-sum"><b>${view.firm}</b> ${view.firm === 1 ? 'regione salda' : 'regioni salde'}, <b>${view.lost}</b> ${view.lost === 1 ? 'fuori controllo' : 'fuori controllo'}, tenuta media <b>${view.average}</b> su 100.${view.home ? ` Vieni da ${esc([view.home.municipality, view.home.region].filter(Boolean).join(', '))}: lì ogni tua mossa vale una volta e mezza.` : ''}</p>
    <div class="rl-cols">${map ? `<figure>${map}<figcaption>${HOLDS.map(([, label, color]) => `<span><i style="background:${color}"></i>${label}</span>`).join('')}</figcaption></figure>` : ''}
    <article class="rl-land"><header><div><h3>${esc(land.name)}</h3><p>${land.home ? 'La tua regione. ' : ''}${land.revolt ? 'Non obbedisce più.' : `Regione ${word}.`}</p></div><b data-tone="${ringTone(land.hold)}">${land.hold}</b></header>${bar(land.hold)}${facePlate(land.governor, { size: 64, note: `Fedeltà al potere ${Math.round(land.governor.loyal)} su 100` })}<div class="rg-actions">${moves || '<p class="quiet-copy">La tua carica non ha mosse nelle regioni.</p>'}</div></article></div>
    <ul class="rl-list">${view.rows.slice().sort((a, b) => a.hold - b.hold).map(row => `<li><button type="button" class="${row === land ? 'is-on' : ''}" data-view-filter="regime-land" data-view-filter-value="${esc(row.name)}"><span>${esc(row.name)}${row.home ? ' (tua)' : ''}</span>${bar(row.hold)}<b>${row.hold}</b></button></li>`).join('')}</ul></section>`;
}
export function officeAct(button, { store }) {
  const [region, move] = button.dataset.officeValue.split('|');
  if (button.dataset.office === 'regime-land') return store.regimeLand(region, move);
  return null;
}
export function renderRegimePage(state, view, { lands = null, boundaries = null, views = {}, rise = null } = {}) {
  if (!state?.game) return '<section class="hq-panel"><p class="quiet-copy">Crea una carriera per vedere il regime.</p></section>';
  if (!view) return risePanel(rise);
  const profile = modeProfile(state.career);
  const byId = Object.fromEntries(view.meters.map(item => [item.id, item]));
  const pairs = DUELS.filter(([a, b]) => byId[a] && byId[b]);
  const used = new Set(pairs.flat());
  const balance = `<section class="rg-balance"><span class="section-kicker">BILANCIA DEI POTERI</span><ul class="rg-duels">${pairs.map(([a, b]) => duel(byId[a], byId[b])).join('')}</ul>${view.meters.filter(item => !used.has(item.id)).map(item => `<p class="rg-lone" data-tone="${tone(item)}"><span>${esc(item.label)}</span>${bar(item.value)}<b>${item.value}</b></p>`).join('')}</section>`;
  const ended = view.ended ? `<p class="rg-ended" role="status">Il regime è finito: ${esc(view.form)}. Gli indicatori restano consultabili, ma non cambiano più.</p>` : '';
  const decision = view.decision ? `<section class="cv-dispatch rg-decision" aria-labelledby="rg-dec-title"><span class="section-kicker">DECISIONE · ${esc(weeksText(view.decision.weeksLeft).toUpperCase())}</span><h3 id="rg-dec-title">${esc(view.decision.title)}</h3><p>${esc(view.decision.text)}</p><p class="rg-note">${esc(decisionText(view.decision))}</p><div class="rg-options">${view.decision.options.map(option => `<button type="button" class="rg-option${option.default ? ' is-default' : ''}" ${decisionAttrs(view.decision, option)}><strong>${esc(option.label)}</strong><small>${esc(option.detail)}</small><em>${resText(decisionPrice(view.decision, option))}</em></button>`).join('')}</div></section>` : '';
  const coup = view.coup ? `<section class="rg-alert rg-coup"><span class="section-kicker">COLPO DI STATO</span><h3>${esc(view.coup.leader ?? 'Un gruppo di ufficiali')} prepara una svolta</h3><p>${esc(`Appoggi ai congiurati: ${view.coup.support}%.`)}</p>${bar(view.coup.support)}</section>` : '';
  const tiles = view.institutions.map(item => `<li class="rg-org-tile" data-tone="${ringTone(item.value)}"><strong>${esc(item.label)}</strong>${bar(item.value)}<b class="rg-org-num" data-count="${item.value}">${item.value}</b><small>${esc(item.note)}</small></li>`).join('');
  const chart = `<section class="rg-org"><span class="section-kicker">POTERI E ISTITUZIONI</span><ul class="rg-org-tree">${tiles}</ul></section>`;
  const transitions = view.transitions.length ? `<ol class="rg-timeline">${view.transitions.slice().reverse().map(item => `<li><time>${esc(item.date)}</time><span>${esc(item.why)}</span></li>`).join('')}</ol>` : '<p class="quiet-copy">Il regime non ha ancora cambiato forma.</p>';
  const log = view.log.length ? `<ul class="rg-log">${view.log.map(item => `<li data-kind="${esc(item.kind)}"><time>${esc(item.date ?? '')}</time><span>${esc(item.text)}</span></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessun episodio per ora.</p>';
  const replay = view.lastScene ? `<button type="button" class="rg-replay" data-regime-scene>Rivedi la scena: ${esc(view.lastScene.title)}</button>` : '';
  const hints = `<details class="rg-hints"><summary>Che cosa significano gli indicatori</summary><dl>${view.meters.map(item => `<dt>${esc(item.label)}</dt><dd>${esc(item.hint)}</dd>`).join('')}</dl></details>`;
  // The page changes with the scenario: each form of State has its own dossiers (a crown is not a junta and not a coup in progress), made of the same engine data — the tiles of the institutions, the balances of the meters, the actions the
  // player can take there, the decision that is open, the transitions and the log.
  const instById = Object.fromEntries(view.institutions.map(item => [item.id, item]));
  const tilesOf = ids => { const list = ids.map(id => instById[id]).filter(Boolean); return list.length ? `<ul class="rg-org-tree">${list.map(item => `<li class="rg-org-tile" data-tone="${ringTone(item.value)}" data-inst="${esc(item.id)}"><strong>${esc(item.label)}</strong>${bar(item.value)}<b class="rg-org-num" data-count="${item.value}">${item.value}</b><small>${esc(item.note)}</small></li>`).join('')}</ul>` : ''; };
  const duelsOf = list => { const rows = list.filter(([a, b]) => byId[a] && byId[b]).map(([a, b]) => duel(byId[a], byId[b])); return rows.length ? `<ul class="rg-duels">${rows.join('')}</ul>` : ''; };
  const metersOf = ids => ids.filter(id => byId[id]).map(id => `<p class="rg-lone" data-tone="${tone(byId[id])}"><span>${esc(byId[id].label)}</span>${bar(byId[id].value)}<b>${byId[id].value}</b></p>`).join('');
  const actionsOf = area => { const list = (view.actions ?? []).filter(item => item.area === area); return list.length ? `<div class="rg-actions" data-area="${esc(area)}">${list.map(item => `<button type="button" class="rg-action${item.available ? '' : ' is-wait'}" data-regime-act="${esc(item.id)}"${item.available ? '' : ' disabled'}><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small><em>${item.available ? resText(item.priceText ?? `${item.cost} capitale politico`) : esc(item.reason)}</em></button>`).join('')}</div>` : ''; };
  const dynasty = () => view.heir ? `<p class="rg-dyn"><b>${esc(view.house ?? 'La dinastia')}</b> · <span>Erede</span> ${esc(view.heir.name)} · ${Math.floor(view.heir.age)} <span>anni</span> · <span>Gradimento</span> ${Math.round(view.heir.approval)}%${view.republicanism != null ? ` · <span>Consenso repubblicano</span> ${Math.round(view.republicanism)}%` : ''}</p>` : '';
  const coupBlock = () => lensKey !== 'crisi' ? '' : view.coup ? (view.road ? '' : coup) : '<p class="quiet-copy">Nessuna congiura attiva: gli appoggi dei congiurati sono sotto controllo.</p>';
  const BLOCKS = { ballot: () => ballotPanel(view), decision: () => lensKey === 'crisi' ? decision : '', transitions: () => transitions, log: () => log, coup: coupBlock, dynasty, replay: () => replay,
    plot: () => plotPanel(view.plot), laws: () => inForce(view.laws?.edicts ?? []), succession: () => inForce(view.laws?.succession ? [view.laws.succession] : []) };
  const LENSES = {
    'monarchia-costituzionale': [
      ['corona', 'Corona e Sovrano', 'Chi regna, quanto è amato e che cosa può fare la Corona senza uscire dal suo ruolo.', ['inst:corona', 'act:corona']],
      ['dinastia', 'Famiglia reale e successione', 'L’erede, i rami della dinastia e le regole della successione.', ['dynasty', 'inst:erede', 'act:dinastia']],
      ['parlamento', 'Parlamento e Governo', 'La Corona regna, il Governo governa: la stabilità dipende dal loro raccordo.', ['inst:governo', 'duel:stability:resentment', 'act:parlamento']],
      ['consiglio', 'Consiglio e istituzioni della Corona', 'Corte, consiglieri e fazioni che orbitano attorno al trono.', ['inst:corte', 'act:consiglio']],
      ['consenso', 'Consenso e legittimità', 'Quanto il Paese riconosce la monarchia e quanto cresce il fronte repubblicano.', ['duel:legitimacy:dissent', 'inst:repubblicani']],
      ['rapporti', 'Rapporti tra Sovrano, cittadini e forze politiche', 'Il dialogo con i partiti, con i cittadini e con chi vuole cambiare l’istituzione.', ['inst:opposizione', 'act:rapporti', 'decision']]
    ],
    'monarchia-assoluta': [
      ['corona', 'Sovrano e potere della Corona', 'Il Sovrano decide: il suo gradimento è la base del regime.', ['inst:corona', 'act:corona']],
      ['corte', 'Corte e Consiglio reale', 'Consiglieri e cortigiani che orientano le decisioni.', ['inst:corte', 'inst:governo', 'act:consiglio']],
      ['nomine', 'Nomine e decreti', 'Con i decreti e le nomine il Sovrano tiene l’apparato fedele.', ['inst:apparato', 'act:nomine']],
      ['fazioni', 'Fazioni e successione', 'Le fazioni di corte si contendono l’erede e il futuro della dinastia.', ['dynasty', 'inst:erede', 'act:dinastia', 'act:fazioni']],
      ['leggi', 'Editti del Regno', 'Le leggi le firma il Sovrano: ogni editto in vigore pesa sul Paese e sulla cassa, settimana dopo settimana.', ['laws', 'act:leggi']],
      ['successione', 'Legge di successione', 'Chi erediterà la Corona, e quanto la corte si agita per deciderlo.', ['succession', 'act:successione']],
      ['dissenso', 'Dissenso e stabilità', 'Il dissenso, i repubblicani e la richiesta di una Costituzione.', ['duel:legitimacy:dissent', 'duel:stability:resentment', 'inst:repubblicani', 'inst:opposizione', 'decision', 'act:rapporti']]
    ],
    dittatura: [
      ['capo', 'Il Capo e il suo mito', 'Tutto passa da una persona: quanto è creduta, quanto è temuta.', ['inst:capo', 'act:capo']],
      ['apparati', 'Apparato, milizia e piani', 'Chi esegue, chi controlla chi esegue e i piani che devono riuscire.', ['inst:governo', 'inst:apparato', 'duel:loyalty:opposition', 'act:apparati']],
      ['clandestini', 'Clandestini e repressione', 'Nessun partito, nessuna lista: chi si oppone lo fa di nascosto e rischia tutto.', ['inst:opposizione', 'meter:repression', 'act:opposizione', 'decision']],
      ['tenuta', 'Paura e consenso', 'Quanto regge un potere che nessuno può cambiare con il voto.', ['duel:legitimacy:dissent', 'duel:stability:resentment', 'coup']],
      ['istituzioni', 'Propaganda e mondo esterno', 'Una sola voce dentro, pochi amici fuori.', ['inst:stampa', 'act:istituzioni']]
    ],
    autoritario: [
      ['capo', 'Capo del regime', 'Chi comanda e quanto regge il suo prestigio.', ['inst:capo']],
      ['apparati', 'Governo e apparati', 'Forze armate, polizia e amministrazione: la fedeltà dell’apparato è la base del potere.', ['inst:governo', 'inst:apparato', 'duel:loyalty:opposition', 'act:apparati']],
      ...(view.ballot ? [['consultazioni', 'Consultazioni del regime', 'Il voto che il regime concede: chi può presentarsi, chi conta le schede e che cosa cambia dopo.', ['ballot', 'act:consultazioni']]] : []),
      ['opposizione', 'Opposizione e dissenso', 'Chi si oppone, quanto è organizzato e quanto rancore si accumula.', ['inst:opposizione', 'meter:repression', 'act:opposizione', 'decision']],
      ['legittimita', 'Legittimità e stabilità', 'Il consenso che il regime riesce a ottenere e quanto reggono le istituzioni.', ['duel:legitimacy:dissent', 'duel:stability:resentment', 'coup']],
      ['istituzioni', 'Controllo istituzionale e rapporti internazionali', 'Informazione, controllo delle istituzioni e riconoscimento degli altri Paesi.', ['inst:stampa', 'act:istituzioni']]
    ],
    crisi: [
      ['congiura', 'La tua congiura', 'Quattro appoggi da costruire senza farsi scoprire; poi si decide se agire.', ['plot', 'act:congiura']],
      ['stato', 'Stato della crisi', 'Quanto è grave la crisi e quanto è vicina una svolta.', ['duel:stability:resentment', 'duel:legitimacy:dissent', 'coup']],
      ['attori', 'Attori e istituzioni coinvolte', 'Chi può fermare o spingere la svolta: Governo, apparato militare, opposizione.', ['inst:capo', 'inst:governo', 'inst:apparato', 'inst:opposizione', 'act:attori']],
      ['tentativi', 'Tentativi, fallimenti e transizioni', 'Che cosa è stato tentato e come è andata; cosa puoi fare adesso.', ['act:tentativi']],
      ['decisioni', 'Decisioni disponibili', 'La decisione che aspetta una risposta e le mosse a tua disposizione.', ['decision', 'act:esiti', 'replay']]
    ]
  };
  const lensKey = view.formId === 'monarchia-costituzionale' || view.formId === 'monarchia-assoluta' ? view.formId : view.formId === 'repubblica-in-crisi' || view.formId === 'ordine-ripristinato' ? 'crisi' : view.formId === 'dittatura' ? 'dittatura' : 'autoritario';
  const renderBlock = block => {
    const [kind, a, b] = block.split(':');
    if (kind === 'inst') return tilesOf([a]);
    if (kind === 'act') return actionsOf(a);
    if (kind === 'duel') return duelsOf([[a, b]]);
    if (kind === 'meter') return metersOf([a]);
    return BLOCKS[kind]?.() ?? '';
  };
  const dossiers = LENSES[lensKey].map(([id, title, intro, blocks]) => {
    // consecutive tiles share one tree, so the institutions of a section read as an organisation chart
    const tiles = blocks.filter(item => item.startsWith('inst:')).map(item => item.slice(5)); const rest = blocks.filter(item => !item.startsWith('inst:'));
    const body = `${tilesOf(tiles)}${rest.map(renderBlock).join('')}`;
    if (!body.trim()) return '';   // nothing to read and nothing to do here now: no empty card
    return `<section class="rg-dossier" data-area="${esc(id)}" aria-labelledby="rg-d-${esc(id)}"><header><h3 id="rg-d-${esc(id)}">${esc(title)}</h3><p class="rg-intro">${esc(intro)}</p></header>${body}</section>`;
  }).join('');
  const topDecision = lensKey === 'crisi' ? '' : (view.decision ? decision : '');
  const tab = ['potere', 'regioni', 'registro'].includes(views.filters?.['regime-tab']) ? views.filters['regime-tab'] : 'potere', me = playerOf(state), reigning = lensKey.startsWith('monarchia');
  const headNow = view.head ? { ...view.head, gender: view.head.gender ?? (view.head.player ? me?.gender : null) } : null, heirNow = view.heir ? { ...view.heir, title: 'Principe ereditario', gender: view.heir.gender ?? (view.heir.player ? me?.gender : null) } : null;
  const seat = (who, extra) => face(who, { size: 104, ...extra, player: who.player ? me : null });
  const cast = view.head ? `<div class="rg-cast"><figure>${seat({ ...headNow, id: `vertice|${view.head.name}` }, { crown: reigning })}<figcaption><b data-no-translate>${esc(view.head.name)}</b><small>${esc(titleFor(headNow))}</small></figcaption></figure>${view.heir && reigning ? `<figure>${seat({ ...heirNow, id: `erede|${view.heir.name}` })}<figcaption><b data-no-translate>${esc(view.heir.name)}</b><small>${esc(titleFor(heirNow))}</small></figcaption></figure>` : ''}${view.coup?.leader ? `<figure>${seat({ id: `congiura|${view.coup.leader}`, name: view.coup.leader.replace(/^Gen(?:erale|\.) /, ''), title: 'Generale', age: 56 })}<figcaption><b data-no-translate>${esc(view.coup.leader)}</b><small>Guida la congiura</small></figcaption></figure>` : ''}${me && !view.head.player && !view.heir?.player ? `<figure>${seat({ id: me.id, name: me.displayName, player: true })}<figcaption><b data-no-translate>${esc(me.displayName)}</b><small>Tu: ${esc((view.roleLabel ?? '').toLowerCase())}</small></figcaption></figure>` : ''}</div>` : '';
  const hero = sectionHero({ kicker: view.scenario && view.scenario !== view.form ? view.scenario : 'Ordinamento', title: view.form, lead: view.ended ? 'Le istituzioni ordinarie sono tornate.' : view.roleLabel ? `La tua carica: ${titleFor({ title: view.roleLabel, gender: me?.gender, name: me ? `${me.firstName ?? ''} ${me.lastName ?? ''}` : '' })}.` : '', icon: reigning ? 'crown' : 'shield', tone: reigning ? 'default' : 'alert', aside: cast,
    kpis: ['legitimacy', 'stability', 'loyalty', 'dissent'].filter(id => byId[id]).map(id => ({ label: byId[id].label, value: String(byId[id].value), bar: byId[id].value, tone: tone(byId[id]) })), actions: lensKey === 'crisi' ? '' : replay });
  const tabs = view.ended ? '' : `<nav class="so2-tabs rg-tabs" role="tablist" aria-label="Pagine del regime">${[['potere', 'Il potere'], ['regioni', 'Le regioni'], ['registro', 'Registro e svolte']].map(([id, label]) => `<button type="button" role="tab" class="${id === tab ? 'is-on' : ''}" aria-selected="${id === tab}" data-view-filter="regime-tab" data-view-filter-value="${id}">${label}</button>`).join('')}</nav>`;
  const body = tab === 'regioni' && !view.ended ? landsPanel(lands, views.filters?.['regime-land'], boundaries)
    : tab === 'registro' && !view.ended ? `<section class="rg-dossier"><header><h3>Che cosa è accaduto</h3></header>${log}</section><section class="rg-dossier"><header><h3>Cambi di forma</h3></header>${transitions}</section>`
      : `${ended}${topDecision}${ownPanel(view.own)}${view.ended ? '' : roadPanel(view.coup || lensKey === 'crisi' ? view.road : null)}${goalsPanel(view)}<div class="rg-dossiers">${dossiers}</div>${formRules(state.regime?.form)}${hints}`;
  return `<section class="rg-page" data-regime-form="${esc(state.regime?.form ?? '')}" data-regime-lens="${esc(lensKey)}">${hero}${tabs}${body}</section>`;
}
