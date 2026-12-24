// The page of the regime (alternative scenarios), composed as a palace: the seal with the form of State and who holds the power, the balance of powers (legitimacy against dissent, the apparatus against the
// opposition, stability against resentment), the institutions as an organisation chart under the head, the decision the regime asks for as a dispatch, the coup that matures, the changes of regime and the log.
// Everything shown comes from core/regime-engine.js (regimeView); the buttons only call the store.
import { ringTone } from './rings.js?v=20261224-11';
import { esc } from './charts.js?v=20261224-11';
import { FORM_INSTITUTIONS, electoralModeOf, modeProfile } from '../core/game-modes.js?v=20261224-11';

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
export function renderRegimePage(state, view) {
  if (!state?.game) return '<section class="hq-panel"><p class="quiet-copy">Crea una carriera per vedere il regime.</p></section>';
  if (!view) return '<section class="hq-panel"><p class="quiet-copy">Questa carriera appartiene alla famiglia Classica: non ha un regime alternativo.</p></section>';
  const profile = modeProfile(state.career);
  const byId = Object.fromEntries(view.meters.map(item => [item.id, item]));
  const pairs = DUELS.filter(([a, b]) => byId[a] && byId[b]);
  const used = new Set(pairs.flat());
  const balance = `<section class="rg-balance"><span class="section-kicker">BILANCIA DEI POTERI</span><ul class="rg-duels">${pairs.map(([a, b]) => duel(byId[a], byId[b])).join('')}</ul>${view.meters.filter(item => !used.has(item.id)).map(item => `<p class="rg-lone" data-tone="${tone(item)}"><span>${esc(item.label)}</span>${bar(item.value)}<b>${item.value}</b></p>`).join('')}</section>`;
  const head = view.head ? `${esc(view.head.title)} <strong>${esc(view.head.name)}</strong>` : '';
  const ended = view.ended ? `<p class="rg-ended" role="status">Il regime è finito: ${esc(view.form)}. Gli indicatori restano consultabili, ma non cambiano più.</p>` : '';
  const decision = view.decision ? `<section class="cv-dispatch rg-decision" aria-labelledby="rg-dec-title"><span class="section-kicker">DECISIONE · ${esc(weeksText(view.decision.weeksLeft).toUpperCase())}</span><h3 id="rg-dec-title">${esc(view.decision.title)}</h3><p>${esc(view.decision.text)}</p><p class="rg-note">${esc(decisionText(view.decision))}</p><div class="rg-options">${view.decision.options.map(option => `<button type="button" class="rg-option${option.default ? ' is-default' : ''}" ${decisionAttrs(view.decision, option)}><strong>${esc(option.label)}</strong><small>${esc(option.detail)}</small><em>${esc(decisionPrice(view.decision, option))}</em></button>`).join('')}</div></section>` : '';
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
  const actionsOf = area => { const list = (view.actions ?? []).filter(item => item.area === area); return list.length ? `<div class="rg-actions" data-area="${esc(area)}">${list.map(item => `<button type="button" class="rg-action${item.available ? '' : ' is-wait'}" data-regime-act="${esc(item.id)}"${item.available ? '' : ' disabled'}><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small><em>${item.available ? esc(item.priceText ?? `${item.cost} capitale politico`) : esc(item.reason)}</em></button>`).join('')}</div>` : ''; };
  const dynasty = () => view.heir ? `<p class="rg-dyn"><b>${esc(view.house ?? 'La dinastia')}</b> · <span>Erede</span> ${esc(view.heir.name)} · ${Math.floor(view.heir.age)} <span>anni</span> · <span>Gradimento</span> ${Math.round(view.heir.approval)}%${view.republicanism != null ? ` · <span>Consenso repubblicano</span> ${Math.round(view.republicanism)}%` : ''}</p>` : '';
  const coupBlock = () => lensKey !== 'crisi' ? '' : view.coup ? coup : '<p class="quiet-copy">Nessuna congiura attiva: gli appoggi dei congiurati sono sotto controllo.</p>';
  const BLOCKS = { ballot: () => ballotPanel(view), decision: () => lensKey === 'crisi' ? (decision || '<p class="quiet-copy">Nessuna decisione urgente: le scelte arrivano quando la situazione lo richiede.</p>') : '', transitions: () => transitions, log: () => log, coup: coupBlock, dynasty, replay: () => replay };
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
      ['dissenso', 'Dissenso e stabilità', 'Il dissenso, i repubblicani e la richiesta di una Costituzione.', ['duel:legitimacy:dissent', 'duel:stability:resentment', 'inst:repubblicani', 'inst:opposizione', 'decision', 'act:rapporti']]
    ],
    autoritario: [
      ['capo', 'Capo del regime', 'Chi comanda e quanto regge il suo prestigio.', ['inst:capo']],
      ['apparati', 'Governo e apparati', 'Forze armate, polizia e amministrazione: la fedeltà dell’apparato è la base del potere.', ['inst:governo', 'inst:apparato', 'duel:loyalty:opposition', 'act:apparati']],
      ...(view.ballot ? [['consultazioni', 'Consultazioni del regime', 'Il voto che il regime concede: chi può presentarsi, chi conta le schede e che cosa cambia dopo.', ['ballot', 'act:consultazioni']]] : []),
      ['opposizione', 'Opposizione e dissenso', 'Chi si oppone, quanto è organizzato e quanto rancore si accumula.', ['inst:opposizione', 'meter:repression', 'act:opposizione', 'decision']],
      ['legittimita', 'Legittimità e stabilità', 'Il consenso che il regime riesce a ottenere e quanto reggono le istituzioni.', ['duel:legitimacy:dissent', 'duel:stability:resentment', 'coup']],
      ['istituzioni', 'Controllo istituzionale e rapporti internazionali', 'Informazione, controllo delle istituzioni e riconoscimento degli altri Paesi.', ['inst:stampa', 'act:istituzioni', 'transitions']]
    ],
    crisi: [
      ['stato', 'Stato della crisi', 'Quanto è grave la crisi e quanto è vicina una svolta.', ['duel:stability:resentment', 'duel:legitimacy:dissent', 'coup']],
      ['attori', 'Attori e istituzioni coinvolte', 'Chi può fermare o spingere la svolta: Governo, apparato militare, opposizione.', ['inst:capo', 'inst:governo', 'inst:apparato', 'inst:opposizione', 'act:attori']],
      ['tentativi', 'Tentativi, fallimenti e transizioni', 'Che cosa è stato tentato e come è andata; cosa puoi fare adesso.', ['act:tentativi', 'transitions']],
      ['decisioni', 'Decisioni disponibili', 'La decisione che aspetta una risposta e le mosse a tua disposizione.', ['decision', 'act:esiti']],
      ['esiti', 'Esiti e conseguenze', 'Il registro di ciò che è accaduto e le scene da rivedere.', ['log', 'replay']]
    ]
  };
  const lensKey = view.formId === 'monarchia-costituzionale' || view.formId === 'monarchia-assoluta' ? view.formId : view.formId === 'repubblica-in-crisi' || view.formId === 'ordine-ripristinato' ? 'crisi' : 'autoritario';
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
    return `<section class="rg-dossier" data-area="${esc(id)}" aria-labelledby="rg-d-${esc(id)}"><header><span class="section-kicker">${esc(title.toUpperCase())}</span><h3 id="rg-d-${esc(id)}">${esc(title)}</h3><p class="rg-intro">${esc(intro)}</p></header>${body}</section>`;
  }).join('');
  const topDecision = lensKey === 'crisi' ? '' : (view.decision ? decision : '');
  const topCoup = lensKey === 'crisi' ? '' : (view.coup ? coup : '');
  return `<section class="rg-page" data-regime-form="${esc(state.regime?.form ?? '')}" data-regime-lens="${esc(lensKey)}"><header class="rg-palace"><div class="rg-crest" aria-hidden="true"><b>${esc((view.head?.name ?? view.form).slice(0, 1))}</b></div><div class="rg-palace-body"><span class="section-kicker">${esc(profile.familyLabel.toUpperCase())} · ${esc(view.scenario ?? '')}</span><h2>${esc(view.form)}</h2><p>${head}</p></div>${lensKey === 'crisi' ? '' : replay}</header>${formRules(state.regime?.form)}${ended}${goalsPanel(view)}${topDecision}${topCoup}<div class="rg-dossiers">${dossiers}</div>${hints}</section>`;
}
