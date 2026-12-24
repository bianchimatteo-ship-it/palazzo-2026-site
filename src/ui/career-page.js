// CARRIERA — the path and the progression: four tracks (institutions, party, Parliament, Government), the odds of
// every next step with the factors that decide them, offices and powers, the timeline and the goals.
import { renderIndependentPath } from './independent-view.js?v=20261224-13';
import { goalsPanel } from './regime-view.js?v=20261224-13';
import { goalsOf } from '../core/regime-course.js?v=20261224-13';
import { FORMS, REGIME_ROLES, formAllows, homePlaceOf, formOf, isScenarioStart, modeProfile, positionOf, startTitleOf } from '../core/game-modes.js?v=20261224-13';
import { careerOverview } from '../core/career-overview.js?v=20261224-13';
import { ADVANCEMENT_OUTCOMES } from '../core/progression-engine.js?v=20261224-13';
import { STAT_LABELS } from '../data/simulation/career-rules.js?v=20261224-13';
import { careerLevelLabel } from '../data/regions.js?v=20261224-13';
import { formatDate } from '../core/time.js?v=20261224-13';
import { startOverview } from '../core/start-engine.js?v=20261224-13';
import { renderCommitmentAgenda } from './commitments-view.js?v=20261224-13';
import { commitmentAgenda } from '../core/commitments.js?v=20261224-13';
import { renderGoals } from './goals-view.js?v=20261224-13';
import { renderChallenges } from './challenge-view.js?v=20261224-13';
import { renderRetirement, resignationsPanel } from './hall-view.js?v=20261224-13';
import { glyph, officeIcon } from './visuals.js?v=20261224-13';
import { REPUTATIONS, REPUTATION_IDS } from '../data/simulation/standing-rules.js?v=20261224-13';
import { renderCareerTimeline, renderMemoryPanel, renderRolesPanel, renderWhyPanel } from './game-mode.js?v=20261224-13';
import { donut, radar } from './chart-kit.js?v=20261224-13';
import { objectiveProgress } from '../core/career-engine.js?v=20261224-13';
import { gameContext } from './game-mode.js?v=20261224-13';
import { mandatesPanel } from './mandates-view.js?v=20261224-13';
import { arrow, badge, bar, card, empty, esc, num, sectionHero, sectionTabs, signed, table } from './sections-kit.js?v=20261224-13';

export const CAREER_TABS = Object.freeze([['percorso', 'Percorso'], ['progressione', 'Progressione'], ['incarichi', 'Incarichi e poteri'], ['impegni', 'Impegni'], ['cronologia', 'Cronologia'], ['obiettivi', 'Obiettivi']]);
const STAT_ORDER = ['popularity', 'reputation', 'influence', 'experience', 'notoriety'];
const OUTCOME_TONES = { promosso: 'good', 'incarico-inferiore': 'warn', stallo: 'neutral', 'sconfitta-interna': 'bad', retrocessione: 'bad' };
const OUTCOME_HELP = {
  promosso: 'Ottieni l’incarico a cui puntavi.',
  'incarico-inferiore': 'Ti riconoscono qualcosa, ma meno di quanto chiedevi.',
  stallo: 'La decisione slitta: riprovi più avanti, senza grossi danni.',
  'sconfitta-interna': 'Passa un altro nome: sostegno e rapporti ne risentono.',
  retrocessione: 'Se sei molto sotto la soglia, la sfida può costarti l’incarico che hai.'
};
const pctOf = chance => `${Math.round((chance ?? 0) * 100)}%`;
const chanceTone = chance => chance >= .6 ? 'good' : chance >= .35 ? 'warn' : 'bad';

// The button of a track's action: the same controls used everywhere else in the game.
function actionButton(action, blocker, primary = true) {
  if (!action) return '';
  const cls = primary ? 'primary-button' : 'secondary-button';
  const disabled = blocker ? `disabled title="${esc(blocker)}"` : '';
  if (action.type === 'party-contest') return `<button class="${cls}" data-party-action="contest" ${disabled}>${esc(action.label)}</button>`;
  if (action.type === 'parliament-contest') return `<button class="${cls}" data-parliament-action="contest-role" ${disabled}>${esc(action.label)}</button>`;
  if (action.type === 'tab') return `<button class="secondary-button" data-section-tab="${esc(action.section)}" data-section-tab-value="${esc(action.tab)}">${esc(action.label)} ${arrow}</button>`;
  return `<button class="secondary-button" data-nav="${esc(action.page)}">${esc(action.label)} ${arrow}</button>`;
}

function stepper(steps, id = '') {
  if (!steps.length) return '';
  // the road in three stops (the last one done, where the player is, the next one); the whole of it opens under them when it is longer than that
  const item = step => `<li class="${step.current ? 'is-current' : step.done ? 'is-done' : ''}"><i aria-hidden="true">${step.done ? '✓' : step.current ? '●' : ''}</i><span>${esc(step.label)}${step.threshold ? `<small>soglia ${step.threshold}</small>` : ''}</span>${step.current ? '<em>ora</em>' : ''}</li>`;
  if (steps.length < 4) return `<ol class="cp-steps cp-rail">${steps.map(item).join('')}</ol>`;
  const here = steps.findIndex(step => step.current), from = here < 0 ? 0 : Math.min(Math.max(0, here - 1), steps.length - 3);
  return `<ol class="cp-steps cp-rail">${steps.slice(from, from + 3).map(item).join('')}</ol><details class="cp-road" data-remember="percorso-${esc(id)}"><summary>Tutto il percorso (${steps.length})</summary><ol class="cp-steps">${steps.map(item).join('')}</ol></details>`;
}

function trackCard(track) {
  const odds = track.odds ? `<div class="cp-odds tone-${chanceTone(track.odds.chance)}"><strong>${pctOf(track.odds.chance)}</strong><span>probabilità stimata${track.odds.score !== null && track.odds.threshold ? ` · punteggio ${num(track.odds.score, 0)} su soglia ${track.odds.threshold}` : ''}</span>${bar(track.odds.chance * 100, chanceTone(track.odds.chance))}</div>` : '';
  const next = track.next ? `<div class="cp-next"><small>PROSSIMO PASSO</small><strong>${esc(track.next.title)}</strong><span>${esc(track.next.when)}</span></div>` : '<div class="cp-next"><small>PROSSIMO PASSO</small><strong>Nessun passo ulteriore su questo percorso</strong></div>';
  return `<article class="cp-track track-${esc(track.id)}" data-track="${esc(track.id)}">
    <header><span class="cp-track-icon">${glyph(track.icon, 18)}</span><div><span class="section-kicker">${esc(track.label.toUpperCase())}</span><h3>${esc(track.position)}</h3></div></header>
    ${stepper(track.steps, track.id)}
    ${next}${odds}
    <p class="sx-note">${esc(track.requirement)}</p>
    ${track.problems?.length > 1 ? `<ul class="cp-problems">${track.problems.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}
    <div class="sx-actions">${actionButton(track.action, ['party-contest', 'parliament-contest'].includes(track.action?.type) ? track.blocker : null)}${track.blocker && !(track.problems?.length > 1) ? `<em class="cp-blocker">${esc(track.blocker)}</em>` : ''}</div>
  </article>`;
}

// The goal that is closest and what stands in its way: the track with the best odds (or, failing that, the first one with a next step), its weakest factors and its blockers, read from the odds and never invented.
function nextGoalStrip(overview) {
  const candidates = overview.tracks.filter(track => track.next);
  if (!candidates.length) return '';
  const best = [...candidates].sort((a, b) => (b.odds?.chance ?? -1) - (a.odds?.chance ?? -1))[0];
  const weak = [...(best.odds?.factors ?? [])].sort((a, b) => a.value - b.value).slice(0, 3);
  const obstacles = [...(best.problems ?? []), ...(best.blocker && !(best.problems ?? []).includes(best.blocker) ? [best.blocker] : [])].slice(0, 3);
  const chance = best.odds ? pctOf(best.odds.chance) : null;
  return `<section class="cp-goal" aria-label="Il prossimo traguardo"><div class="cp-goal-main"><span class="section-kicker">IL PROSSIMO TRAGUARDO · ${esc(best.label.toUpperCase())}</span><h3>${esc(best.next.title)}</h3><p>${esc(best.next.when)}</p>${chance ? `<div class="cp-odds tone-${chanceTone(best.odds.chance)}"><strong>${chance}</strong><span>probabilità stimata</span>${bar(best.odds.chance * 100, chanceTone(best.odds.chance))}</div>` : ''}</div><div class="cp-goal-side"><h4>Che cosa pesa di meno</h4>${weak.length ? `<ul class="cp-weak">${weak.map(item => `<li><span>${esc(item.label)}</span>${bar(item.value, item.value >= 60 ? 'good' : item.value < 40 ? 'bad' : '')}<b>${num(item.value, 0)}</b></li>`).join('')}</ul>` : '<p class="sx-note">I fattori si calcolano quando il passo è a portata.</p>'}<h4>Che cosa lo ostacola</h4>${obstacles.length ? `<ul class="cp-problems">${obstacles.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : '<p class="sx-note">Nessun ostacolo formale in questo momento.</p>'}</div></section>`;
}

// The last milestones of the career on a line, newest first, from the same timeline of the «Cronologia» tab (nothing written twice).
function recentMilestones(state) {
  const items = [...(state.game?.timeline ?? [])].map((item, index) => ({ item, index })).sort((a, b) => String(b.item.date ?? '').localeCompare(String(a.item.date ?? '')) || b.index - a.index).slice(0, 5).map(entry => entry.item);
  if (!items.length) return '';
  return `<section class="cp-recent" aria-label="Ultime tappe"><div class="cp-recent-head"><span class="section-kicker">ULTIME TAPPE</span><button type="button" class="text-link" data-section-tab="carriera" data-section-tab-value="cronologia">Tutta la cronologia ${arrow}</button></div><ol>${items.map(item => `<li class="tone-${esc(item.tone ?? 'neutral')}"><time>${esc(formatDate(item.date))}</time><strong>${esc(item.title)}</strong></li>`).join('')}</ol></section>`;
}

// Where the career started and the chapter it is in.
function origin(state, player) {
  const territory = state.dataset.territories.find(item => item.id === state.career.territoryId)?.name ?? player?.region ?? 'Italia';
  const start = (state.game.timeline ?? [])[0];
  const directPresidency = state.career.startingOffice === 'presidenteRepubblica';
  const rows = [
    ...(isScenarioStart(state.career) ? [['Carica iniziale', esc(startTitleOf(state.career.scenario, state.career.alternativeStart?.role ?? state.career.regimeRole))], ['Carica attuale', esc(positionOf(state) ?? 'Istituzioni ordinarie')]] : [[directPresidency || state.career.startingOffice === 'iscritto' ? 'Percorso iniziale' : 'Livello iniziale', esc(directPresidency ? 'Presidente della Repubblica' : state.career.startingOffice === 'iscritto' ? 'Semplice iscritto · nessun incarico' : careerLevelLabel(state.career.initialLevel) ?? 'Da definire')]]),
    ['Territorio', esc(isScenarioStart(state.career) ? homePlaceOf(state.career) : territory)],
    ['Professione precedente', esc(player?.previousProfession ?? '—')],
    ['Inizio della carriera', start?.date ? esc(formatDate(start.date)) : '—'],
    ['Settimane di carriera', num(state.game.week.index, 0)],
    ['Partiti cambiati', num((state.game.pastParties ?? []).length, 0)]
  ];
  return `<dl class="cp-facts">${rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>${startConditions(state)}`;
}

// The conditions the career started with, and how they stand now: debts to repay, an outsider's integration, a divided
// party, enemies, the past, expectations. They keep producing consequences, so they stay on the page.
const DEBT_STATUS = { aperto: 'da onorare', saldato: 'saldato', tradito: 'tradito: è diventato un nemico' };
function startConditions(state) {
  const view = startOverview(state.game);
  if (!view) return '';
  const rows = view.conditions.map(item => `<div class="cp-start-row"><strong>${esc(item.label)} · ${item.now}/3${item.now !== item.level ? ` <small>(alla partenza ${item.level}/3)</small>` : ''}</strong>${item.status ? `<small class="${item.id === 'debiti' && /aperti/.test(item.status) && !/^0 aperti/.test(item.status) ? 'tone-bad' : ''}">${esc(item.status)}</small>` : ''}<small>${esc(item.lines.join(' · '))}</small></div>`).join('');
  const debts = view.debts.length ? `<h4 class="cp-sub">Debiti politici</h4>${view.debts.map(item => `<div class="cp-start-row"><strong>${esc(item.favor.charAt(0).toUpperCase() + item.favor.slice(1))}</strong><small>${esc(item.creditor)} · ${esc(DEBT_STATUS[item.status] ?? item.status)}${item.status === 'aperto' ? ` · ${item.weeksLeft > 0 ? `scade tra ${item.weeksLeft} settimane` : item.weeksLeft === 0 ? 'scade questa settimana' : `scaduto da ${-item.weeksLeft} settimane`}${item.deferred ? ` · rinviato ${item.deferred} ${item.deferred === 1 ? 'volta' : 'volte'}` : ''}` : ''}</small></div>`).join('')}` : '';
  const history = view.history.length > 1 ? `<h4 class="cp-sub">Cosa è successo</h4><ul class="cp-start-history">${view.history.map(item => `<li><small>settimana ${item.week}</small> ${esc(item.text)}</li>`).join('')}</ul>` : '';
  const heir = view.legacy ? `<p class="sx-note">Hai raccolto l’eredità politica di <b>${esc(view.legacy.name)}</b> (${esc(view.legacy.tier)}, ${view.legacy.score}/100): le condizioni qui sotto vengono anche da lì.</p>` : '';
  return `<div class="cp-start"><h4 class="cp-sub">${esc(view.label)}${view.custom ? ' · scenario personalizzato' : ''}</h4>${heir}${rows}${debts}${history}<p class="sx-note">Le condizioni di partenza sono simulate: cambiano rapporti, risorse e promozioni, e producono nuove decisioni nell’agenda.</p></div>`;
}

function factorTable(odds) {
  // a compact list instead of one card per factor: name and value bar on the left, weight and points on the right, the moment and the bonus below the line
  const row = (name, bodyHtml, weight, points) => `<li><span class="cpf-name"><strong>${name}</strong>${bodyHtml}</span><span class="cpf-w">${weight}</span><span class="cpf-p">${points}</span></li>`;
  const rows = odds.factors.map(item => row(esc(item.label), `<span class="cp-factor"><b>${num(item.value, 0)}</b>${bar(item.value, item.value >= 60 ? 'good' : item.value < 40 ? 'bad' : '')}</span>`, `${Math.round(item.weight * 100)}%`, num(item.contribution, 1)));
  const moment = (odds.moment ?? []).map(item => row(esc(item.label), '', 'momento', `<span class="tone-${item.value >= 0 ? 'good' : 'bad'}">${signed(item.value, 0)}</span>`));
  if (odds.bonus) moment.push(row('Proposta della segreteria', '', 'bonus', `<span class="tone-good">${signed(odds.bonus, 0)}</span>`));
  return `<div class="cp-factors" role="table" aria-label="Fattori della probabilità"><div class="cpf-head" role="row"><span>Fattore e valore (0–100)</span><span>Peso</span><span>Punti</span></div><ul>${rows.join('')}${moment.length ? `<li class="cpf-sep" aria-hidden="true"></li>${moment.join('')}` : ''}</ul></div>`;
}

export function renderOddsCard(track) {
  if (!track.odds) return '';
  const factors = track.odds.factors?.length ? factorTable(track.odds) : '';
  const outcomes = `<ul class="cp-outcomes">${Object.entries(ADVANCEMENT_OUTCOMES).map(([id, item]) => `<li>${badge(item.label, OUTCOME_TONES[id])}<small>${esc(OUTCOME_HELP[id])}</small></li>`).join('')}</ul>`;
  const body = `<div class="cp-odds-big tone-${chanceTone(track.odds.chance)}"><strong>${pctOf(track.odds.chance)}</strong><span>${track.odds.threshold ? `Punteggio <b>${num(track.odds.score, 1)}</b> su soglia <b>${track.odds.threshold}</b>: ${track.odds.score >= track.odds.threshold ? 'sei sopra la soglia, ma la nomina resta incerta' : 'sei sotto la soglia: servono fortuna o più sostegno'}.` : 'Stima del Presidente del Consiglio (simulato): influenza, reputazione, sostegno nel gruppo e stabilità del governo.'}</span>${bar(track.odds.chance * 100, chanceTone(track.odds.chance))}</div>
    ${factors}
    <h4 class="cp-sub">Come può finire</h4>${outcomes}
    <div class="sx-actions">${actionButton(track.action, ['party-contest', 'parliament-contest'].includes(track.action?.type) ? track.blocker : null)}${track.blocker ? `<em class="cp-blocker">${esc(track.blocker)}</em>` : ''}</div>`;
  return card({ kicker: `${track.label.toUpperCase()} · PROBABILITÀ SIMULATA`, title: track.next?.title ?? track.position, body, tone: chanceTone(track.odds.chance) === 'good' ? 'good' : '', className: `cp-odds-card track-${track.id}` });
}

// How the player stands: the capital, the notoriety and the influence, the four reputations (and what each is made of) and the
// influence in each sector of public policy. Nothing here is granted: it is what the promotions weigh.
export function renderStandingPanel(view) {
  if (!view) return '';
  const tone = value => value >= 60 ? 'good' : value < 40 ? 'bad' : '';
  const reps = REPUTATION_IDS.map(id => {
    const item = view.reputation[id];
    const meta = REPUTATIONS[id];
    if (item.value === null) return `<li class="cp-rep is-none"><span><strong>${esc(meta.label)}</strong><small>${esc(meta.detail)}</small></span><b>—</b></li>`;
    const parts = item.parts.map(part => `<li><span>${esc(part.label)}</span><b class="${part.label === 'Reputazione generale' ? '' : part.value >= 0 ? 'tone-good' : 'tone-bad'}">${part.label === 'Reputazione generale' ? num(part.value, 0) : signed(part.value, 1)}</b></li>`).join('');
    return `<li class="cp-rep"><span><strong>${esc(meta.label)}</strong><small>${esc(meta.drivers)}</small></span><b>${num(item.value, 0)}</b>${bar(item.value, tone(item.value))}<details><summary>Da cosa dipende</summary><ul class="cp-rep-parts">${parts}</ul></details></li>`;
  }).join('');
  const sectors = view.sectors.map(item => `<li class="cp-sector"><span>${esc(item.label)}</span><b>${num(item.value, 0)}</b>${bar(item.value, item.value >= 50 ? 'good' : '')}${item.floor > item.earned ? '<small>dall’incarico</small>' : ''}</li>`).join('');
  const recent = (view.log ?? []).slice(0, 5).map(item => `<li><small>sett. ${item.week}</small> ${item.kind === 'settore' ? `Influenza ${esc((view.sectors.find(row => row.id === item.target)?.label ?? item.target).toLowerCase())}` : esc(REPUTATIONS[item.target]?.label ?? item.target)} <b class="tone-${item.delta >= 0 ? 'good' : 'bad'}">${signed(item.delta, 1)}</b>${item.cause ? ` · ${esc(item.cause)}` : ''}</li>`).join('');
  return `<div class="cp-profile">
    <dl class="cp-capital"><div><dt>Capitale politico</dt><dd>${num(view.capital, 0)}</dd></div><div><dt>Notorietà</dt><dd>${num(view.notoriety, 0)}</dd></div><div><dt>Influenza</dt><dd>${num(view.influence, 0)}</dd></div><div><dt>Reputazione generale</dt><dd>${num(view.base, 0)}</dd></div></dl>
    <h4 class="cp-sub">Le quattro reputazioni</h4><ul class="cp-reps">${reps}</ul>
    <h4 class="cp-sub">Influenza per settore</h4><ul class="cp-sectors">${sectors}</ul>
    ${recent ? `<h4 class="cp-sub">Cosa l’ha mossa di recente</h4><ul class="cp-start-history">${recent}</ul>` : ''}
    <p class="sx-note">La reputazione generale è una; le altre dicono chi ti stima: il partito, i cittadini, le redazioni, le istituzioni. L’influenza in un settore nasce da atti, leggi e deleghe su quei temi e svanisce se non la mantieni: pesa sulla competenza che ti riconoscono per ministeri ed emendamenti.</p>
  </div>`;
}

function contestsTable(contests) {
  const rows = contests.map(item => ({
    date: item.date ? esc(formatDate(item.date, { day: 'numeric', month: 'short', year: 'numeric' })) : item.week ? `S${item.week}` : '—',
    track: esc(item.trackLabel ?? item.track ?? ''),
    target: `<strong>${esc(item.target ?? '')}</strong>${item.kind === 'proposta' ? '<small> · proposta della segreteria</small>' : ''}`,
    chance: item.chance !== null && item.chance !== undefined ? pctOf(item.chance) : '—',
    outcome: badge(item.label ?? ADVANCEMENT_OUTCOMES[item.outcome]?.label ?? item.outcome, OUTCOME_TONES[item.outcome] ?? 'neutral')
  }));
  return table([['date', 'Data'], ['track', 'Percorso'], ['target', 'Obiettivo'], ['chance', 'Probabilità', 'num'], ['outcome', 'Esito']], rows, { empty: 'Nessun tentativo ancora: quando proverai a salire, qui resteranno probabilità ed esito.' });
}

function officesCard(state, player) {
  const offices = state.dataset.offices.filter(item => item.politicianId === player?.id).sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)));
  const current = offices.filter(item => !item.endDate);
  const past = offices.filter(item => item.endDate);
  const row = item => `<li><span class="cp-office-icon">${glyph(officeIcon(item), 16)}</span><span><strong>${esc(item.title)}</strong><small>${esc(item.institution ?? '')} · dal ${esc(formatDate(item.startDate, { day: 'numeric', month: 'short', year: 'numeric' }))}${item.endDate ? ` al ${esc(formatDate(item.endDate, { day: 'numeric', month: 'short', year: 'numeric' }))}${item.endReason ? ` · ${esc(String(item.endReason).replace('altra-causa', 'altra causa'))}` : ''}` : ''}</small></span>${item.endDate ? badge('Concluso', 'neutral') : badge('In corso', 'good')}</li>`;
  const minor = state.game.party?.minorRoles ?? [];
  return `${current.length ? `<ul class="cp-offices">${current.map(row).join('')}</ul>` : positionOf(state) ? `<ul class="cp-offices"><li><span class="cp-office-icon">${glyph('crown', 16)}</span><span><strong>${esc(positionOf(state))}</strong><small>${esc(modeProfile(state.career).label)} · carica nello scenario</small></span></li></ul>` : '<p class="sx-empty">Nessun incarico in corso: si conquistano alle elezioni, nel partito e in Parlamento.</p>'}
    ${minor.length ? `<h4 class="cp-sub">Incarichi minori ottenuti</h4><ul class="cp-offices is-minor">${minor.map(item => `<li><span class="cp-office-icon">${glyph('flag', 16)}</span><span><strong>${esc(item.title)}</strong><small>settimana ${item.week} · simulazione</small></span></li>`).join('')}</ul>` : ''}
    ${past.length ? `<details class="cp-past"><summary>Incarichi conclusi (${past.length})</summary><ul class="cp-offices">${past.map(row).join('')}</ul></details>` : ''}
    <p class="sx-note">Incarichi della partita: sono simulazioni e non modificano i dati reali delle istituzioni.</p>`;
}

function hero(state, player, overview) {
  const game = state.game;
  const stats = overview.stats;
  const office = state.dataset.offices.find(item => item.id === player?.roleId && !item.endDate) ?? state.dataset.offices.find(item => item.politicianId === player?.id && !item.endDate);
  const position = positionOf(state);
  const territory = isScenarioStart(state.career) ? homePlaceOf(state.career) : state.dataset.territories.find(item => item.id === player?.territoryId)?.name ?? player?.region ?? 'Italia';
  const delta = metric => (stats[metric] ?? 0) - (game.weekStartStats?.[metric] ?? stats[metric] ?? 0) || game.lastReport?.deltas?.[metric] || 0;
  const status = game.flags?.comebackFrom ? ['Traversata nel deserto', 'bad'] : (stats.reputation ?? 50) < 20 || (game.party && game.party.support < 25) ? ['Carriera in pericolo', 'bad'] : ['Carriera attiva', 'good'];
  const focusTrack = overview.focus ? overview.tracks.find(track => track.id === overview.focus.track) : null;
  const focusAction = focusTrack ? actionButton(focusTrack.action, ['party-contest', 'parliament-contest'].includes(focusTrack.action?.type) ? focusTrack.blocker : null) : `<button class="primary-button" data-section-tab="carriera" data-section-tab-value="progressione">Valuta i prossimi passi ${arrow}</button>`;
  const capitalNow = Math.max(0, Math.min(100, Math.round(Number(game.resources?.politicalCapital) || 0)));   // the capital actually available, 0–100, drawn like the other indicators
  return sectionHero({
    kicker: `IL TUO PERCORSO · ${position ? position.toUpperCase() : (!state.career.currentLevel && state.career.startingOffice === 'iscritto' ? 'SEMPLICE ISCRITTO' : (careerLevelLabel(state.career.currentLevel ?? state.career.initialLevel) ?? 'CARRIERA').toUpperCase())} · SIMULAZIONE`, icon: 'route',
    title: player?.displayName ?? 'Il tuo politico',
    lead: `${position ?? (office ? office.title : 'Nessun incarico')} · ${territory}${game.party ? ` · ${game.party.rankTitle}` : isScenarioStart(state.career) ? '' : ' · indipendente'}. ${overview.focus ? overview.focus.text : 'Nessun passo è automatico: ogni promozione dipende da numeri, rapporti e momento politico.'}`,
    actions: `${focusAction}<button class="secondary-button" data-action="new-career">Nuova carriera</button>`,
    aside: badge(status[0], status[1]),
    kpis: [...STAT_ORDER.map(metric => ({ label: STAT_LABELS[metric], value: num(stats[metric] ?? 0, 0), ring: true, bar: stats[metric] ?? 0, note: delta(metric) ? `<span class="tone-${delta(metric) > 0 ? 'good' : 'bad'}">${signed(delta(metric))}</span> in settimana` : 'stabile', tone: (stats[metric] ?? 0) < 25 ? 'bad' : '' })), { label: 'Capitale politico', value: num(capitalNow, 0), ring: true, bar: capitalNow, note: 'serve per sfide e trattative', tone: capitalNow < 25 ? 'bad' : capitalNow < 50 ? 'warn' : 'good' }]
  });
}


// ---------- one opening panel for each of the six sections: what the section is for, and ONE picture of it (nothing the hero or another section already says) ----------
const intro = (kicker, title, text, visual) => `<section class="cp-intro" aria-label="${esc(title)}"><div class="cp-intro-text"><span class="section-kicker">${esc(kicker)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></div><div class="cp-intro-visual">${visual}</div></section>`;
const MONTHS = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
// Percorso: the four roads, each one a rail with the step reached out of the steps it has.
function roadsMap(overview) {
  const rails = overview.tracks.map(track => { const done = track.steps.filter(step => step.done || step.current).length, total = track.steps.length || 1; return `<li><span><b>${esc(track.label)}</b><small>${esc(track.position)}</small></span>${bar(done / total * 100, track.odds && track.odds.chance >= 0.5 ? 'good' : '')}<em>${done}/${total}</em></li>`; }).join('');
  return `<ul class="cp-rails">${rails}</ul>`;
}
// Progressione: the odds of each road, side by side, and the four reputations on a polygon.
function oddsPicture(overview) {
  const rows = overview.tracks.filter(track => track.odds).sort((a, b) => b.odds.chance - a.odds.chance);
  const reps = overview.standing ? REPUTATION_IDS.map(id => ({ label: REPUTATIONS[id].label.replace(/^Reputazione /i, ''), value: overview.standing.reputation[id]?.value })).filter(item => Number.isFinite(item.value)) : [];
  const bars = rows.length ? `<ul class="cp-oddsbars">${rows.map(track => `<li><span>${esc(track.label)}</span>${bar(track.odds.chance * 100, chanceTone(track.odds.chance))}<b>${pctOf(track.odds.chance)}</b></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessun percorso è a portata: sotto trovi che cosa manca.</p>';
  return `${bars}${reps.length >= 3 ? radar(reps, { size: 210, label: 'Come ti vedono' }) : ''}`;
}
// Incarichi: when each office was held, on one time scale.
function officeTimeline(state, player) {
  const offices = state.dataset.offices.filter(item => item.politicianId === player?.id && item.startDate).sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
  if (!offices.length) return '<p class="quiet-copy">Nessun incarico ricoperto: la scala compare con il primo.</p>';
  const now = Date.parse(state.clock?.currentDate ?? new Date().toISOString().slice(0, 10)), t0 = Math.min(...offices.map(item => Date.parse(item.startDate))), span = Math.max(1, now - t0);
  const rows = offices.slice(-6).map(item => { const a = Date.parse(item.startDate), b = item.endDate ? Date.parse(item.endDate) : now; return `<li><span title="${esc(item.title)}">${esc(item.title)}</span><div class="cp-gantt-track"><i class="${item.endDate ? '' : 'is-now'}" style="left:${((a - t0) / span * 100).toFixed(2)}%;width:${Math.max(2, (b - a) / span * 100).toFixed(2)}%"></i></div></li>`; }).join('');
  return `<ul class="cp-gantt" role="img" aria-label="Durata degli incarichi">${rows}</ul><div class="cp-gantt-axis"><small>${esc(formatDate(offices[0].startDate, { month: 'short', year: 'numeric' }))}</small><small>oggi</small></div>`;
}
// Incarichi: the time spent in each kind of office (a ring of days, from the start of each office to its end or today).
function officeShare(state, player) {
  const offices = state.dataset.offices.filter(item => item.politicianId === player?.id && item.startDate);
  const now = Date.parse(state.clock?.currentDate ?? new Date().toISOString().slice(0, 10));
  const by = new Map();
  for (const item of offices) { const days = Math.max(1, Math.round(((item.endDate ? Date.parse(item.endDate) : now) - Date.parse(item.startDate)) / 86400000)); const label = String(item.title ?? item.level).replace(/\s*\(.*\)\s*$/, ''); by.set(label, (by.get(label) ?? 0) + days); }
  const parts = [...by].map(([label, value]) => ({ label, value }));
  return parts.length ? donut(parts, { size: 150, thickness: 20, unit: ' g', label: 'Giorni passati in ogni tipo di incarico', center: { value: String(parts.length), label: parts.length === 1 ? 'tipo' : 'tipi' } }) : '';
}
// Cronologia: the career by kind of milestone.
function timelineKinds(state) {
  const by = new Map();
  for (const item of state.game.timeline ?? []) by.set(item.kind ?? 'altro', (by.get(item.kind ?? 'altro') ?? 0) + 1);
  const parts = [...by].map(([label, value]) => ({ label: label.charAt(0).toUpperCase() + label.slice(1), value }));
  return parts.length ? donut(parts, { size: 150, thickness: 20, unit: '', label: 'Tappe della carriera per tipo', center: { value: String(parts.reduce((sum, item) => sum + item.value, 0)), label: 'tappe' } }) : '';
}
// Impegni: what is open, late, kept and broken, as a ring.
function commitmentRing(state) {
  const agenda = commitmentAgenda(state);
  const closed = agenda.closed ?? [], count = kind => closed.filter(item => item.state === kind).length;
  const parts = [{ label: 'Aperti nei tempi', value: Math.max(0, agenda.open.length - agenda.late), color: '#8EC3D6' }, { label: 'In ritardo', value: agenda.late, color: '#B86F52' }, { label: 'Mantenuti', value: count('mantenuta') + count('parziale'), color: '#6FAE8A' }, { label: 'Non mantenuti', value: closed.length - count('mantenuta') - count('parziale'), color: '#8a5a52' }];
  return parts.some(item => item.value > 0) ? donut(parts, { size: 150, thickness: 20, unit: '', label: 'Stato degli impegni', center: { value: String(agenda.open.length), label: 'aperti' } }) : '<p class="quiet-copy">Nessun impegno ancora: nascono dagli incontri, dalle alleanze e dalle promesse.</p>';
}
// Cronologia: what the career did month by month, good and bad news in two colours.
function monthlyPulse(state) {
  const items = (state.game.timeline ?? []).filter(item => item.date);
  if (!items.length) return '<p class="quiet-copy">La cronologia si riempie con le prime settimane.</p>';
  const by = new Map();
  for (const item of items) { const key = String(item.date).slice(0, 7); const entry = by.get(key) ?? { good: 0, bad: 0, other: 0 }; entry[item.tone === 'good' ? 'good' : item.tone === 'bad' ? 'bad' : 'other'] += 1; by.set(key, entry); }
  const months = [...by.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-12), max = Math.max(...months.map(([, v]) => v.good + v.bad + v.other), 1);
  return `<div class="cp-pulse" role="img" aria-label="Tappe della carriera per mese">${months.map(([key, v]) => `<div class="cp-pulse-col" title="${esc(`${v.good} buone, ${v.bad} cattive, ${v.other} altre`)}"><span class="cp-pulse-stack" style="height:${((v.good + v.bad + v.other) / max * 100).toFixed(1)}%"><i class="bad" style="flex:${v.bad}"></i><i class="other" style="flex:${v.other}"></i><i class="good" style="flex:${v.good}"></i></span><small>${MONTHS[Number(key.slice(5)) - 1]}</small></div>`).join('')}</div><p class="cp-pulse-key"><i class="good"></i> buone <i class="other"></i> neutre <i class="bad"></i> cattive</p>`;
}
// Obiettivi: reached, on the way and not yet started.
function goalsRing(state) {
  const gc = gameContext(state);
  const items = objectiveProgress(gc.ctx, gc.env).filter(item => item.available);
  if (!items.length) return '<p class="quiet-copy">Nessun obiettivo disponibile in questo momento.</p>';
  const done = items.filter(item => item.done).length, started = items.filter(item => !item.done && (item.ratio ?? 0) > 0).length;
  return donut([{ label: 'Raggiunti', value: done, color: '#6FAE8A' }, { label: 'In corso', value: started, color: '#C4A66A' }, { label: 'Da cominciare', value: items.length - done - started, color: '#5C584E' }], { size: 150, thickness: 20, unit: '', label: 'Obiettivi', center: { value: `${done}/${items.length}`, label: 'raggiunti' } });
}

// The offices held in the scenario, from the first one to the one of today, each with the form of State it belonged to.
function roleSteps(state) {
  const regime = state.regime, career = state.career, history = regime?.roleHistory ?? [];
  const label = (form, role) => REGIME_ROLES[role]?.label ?? role;
  const first = history[0]?.from ?? regime?.playerRole ?? career.alternativeStart?.role;
  return [{ date: state.game.timeline?.[0]?.date, label: startTitleOf(career.scenario, career.alternativeStart?.role ?? first), form: modeProfile(career).label }, ...history.map(item => ({ date: item.date, label: label(item.form, item.to), form: FORMS[item.form]?.label ?? item.form }))];
}
export function renderCareerPage(state, { tab = null, timelineFilter = 'tutto', challenges = null } = {}) {
  const player = state.dataset?.politicians?.find(item => item.id === state.career?.playerId) ?? null;
  if (!state.game || !player) return empty('Crea il tuo politico per iniziare il percorso.', '<button class="primary-button" data-action="new-career">Crea il tuo politico</button>');
  const overview = careerOverview(state);
  const active = CAREER_TABS.some(([id]) => id === tab) ? tab : 'percorso';
  const counts = { progressione: overview.tracks.filter(track => track.odds && !track.blocker).length || '', cronologia: (state.game.timeline ?? []).length || '', impegni: commitmentAgenda(state).open.length || '' };
  let body = '';
  // Where there are no free parties, no Chambers and no Government with confidence, the four roads of the republic do not exist: the path is the one of the office held in the regime.
  const inRegime = formOf(state) && !formAllows(formOf(state), 'parties');
  if (inRegime && ['percorso', 'progressione'].includes(active)) {
    body = `${intro(active === 'percorso' ? 'PERCORSO' : 'PROGRESSIONE', 'La tua strada nel regime', 'Niente mandati elettivi, correnti o fiducia delle Camere: si sale, si cade o si cambia il Paese con le mosse e le decisioni dell’ordinamento.', '')}${goalsPanel({ goals: goalsOf(state.regime), outcomes: state.regime.outcomes ?? [] })}
      ${card({ kicker: 'CARICHE NELLO SCENARIO', title: 'Che cosa sei stato e che cosa sei', body: `<ol class="rg-timeline">${roleSteps(state).map(item => `<li><time>${esc(item.date ? formatDate(item.date) : '')}</time><span><strong>${esc(item.label)}</strong> · ${esc(item.form)}</span></li>`).join('')}</ol>`, action: `<button class="text-link" data-nav="regime">Vai al Regime ${arrow}</button>` })}
      ${active === 'percorso' ? `${recentMilestones(state)}<div class="sx-grid two">${card({ kicker: 'PUNTO DI PARTENZA', title: 'Da dove sei partito', body: origin(state, player) })}${card({ kicker: state.game.status === 'ended' ? 'CARRIERA CONCLUSA' : 'FINE DELLA CARRIERA', title: 'Eredità politica', body: renderRetirement(state) })}</div>` : card({ kicker: 'PROFILO POLITICO · SIMULAZIONE', title: 'Come ti vedono', body: renderStandingPanel(overview.standing) })}`;
  } else if (active === 'percorso') {
    body = `${renderIndependentPath(state)}${intro('PERCORSO', 'Le strade che puoi percorrere', 'Quattro strade parallele: istituzioni elette, partito, Parlamento e Governo. Qui vedi dove sei su ciascuna e che cosa viene dopo.', roadsMap(overview))}${nextGoalStrip(overview)}${recentMilestones(state)}<div class="cp-tracks">${overview.tracks.map(trackCard).join('')}</div>
      <div class="sx-grid two">${card({ kicker: 'PUNTO DI PARTENZA', title: 'Da dove sei partito', body: origin(state, player) })}${card({ kicker: 'TENTATIVI RECENTI', title: 'Promozioni tentate', body: contestsTable(overview.contests.slice(0, 5)), action: overview.contests.length ? `<button class="text-link" data-section-tab="carriera" data-section-tab-value="progressione">Tutti ${arrow}</button>` : '' })}</div>
      ${card({ kicker: state.game.status === 'ended' ? 'CARRIERA CONCLUSA' : 'FINE DELLA CARRIERA', title: 'Eredità politica', body: renderRetirement(state) })}`;
  } else if (active === 'progressione') {
    const withOdds = overview.tracks.filter(track => track.odds);
    const blocked = overview.tracks.filter(track => !track.odds && track.next);
    body = `${intro('PROGRESSIONE', 'Quanto è probabile il prossimo passo', 'Nessun incarico arriva da solo: confronta le probabilità delle strade e guarda da quali reputazioni dipendono.', oddsPicture(overview))}${card({ kicker: 'PROFILO POLITICO · SIMULAZIONE', title: 'Come ti vedono', body: renderStandingPanel(overview.standing) })}<div class="sx-card cp-explainer"><span class="section-kicker">COME FUNZIONA</span><p>Nessun incarico arriva da solo. Ogni tentativo pesa <b>consenso, reputazione, esperienza, influenza, risultati elettorali, rapporti interni, forza della tua area, salute del partito, territorio, risorse e momento politico</b>. Superare la soglia rende la promozione probabile, mai certa: puoi ottenere l’incarico, uno minore, un rinvio, perdere contro un altro nome o, se sei molto sotto, perdere quello che hai.</p></div>
      ${withOdds.length ? `<div class="sx-grid two">${withOdds.map(renderOddsCard).join('')}</div>` : ''}
      ${blocked.length ? card({ kicker: 'NON ANCORA A PORTATA', title: 'Cosa manca', body: `<ul class="cp-blocked">${blocked.map(track => `<li><span class="cp-track-icon">${glyph(track.icon, 16)}</span><span><strong>${esc(track.label)}: ${esc(track.next.title)}</strong><small>${esc(track.problems?.length ? track.problems.join(' ') : track.blocker ?? track.requirement)}</small></span>${actionButton(track.action, null, false)}</li>`).join('')}</ul>` }) : ''}
      ${card({ kicker: 'STORICO DEI TENTATIVI · SIMULAZIONE', title: `${overview.contests.length} ${overview.contests.length === 1 ? 'tentativo' : 'tentativi'}`, body: contestsTable(overview.contests) })}`;
  } else if (active === 'incarichi') {
    body = `${intro('INCARICHI E POTERI', 'Che cosa hai ricoperto e per quanto', 'Gli incarichi in corso con i poteri che danno, e la scala di quelli passati sulla stessa linea del tempo.', officeTimeline(state, player))}${mandatesPanel(state) ? card({ kicker: 'MANDATI E RISULTATI', title: 'Che cosa è successo in ogni incarico', body: mandatesPanel(state) }) : ''}${officeShare(state, player) ? card({ kicker: 'TEMPO', title: 'Dove hai passato il tempo', body: `<div class="cp-share">${officeShare(state, player)}</div>` }) : ''}<div class="sx-grid two">${card({ kicker: 'INCARICHI', title: 'Cosa ricopri', body: officesCard(state, player) })}${card({ kicker: 'RUOLI E POTERI', title: 'Cosa puoi fare adesso', body: renderRolesPanel(state) })}</div>${state.game.status === 'ended' ? '' : card({ kicker: 'DIMISSIONI', title: 'Lascia un incarico', body: resignationsPanel(state) })}`;
  } else if (active === 'impegni') {
    body = `${intro('IMPEGNI', 'Ciò che hai promesso e a chi', 'Incontri, alleati e programma: ogni impegno ha una scadenza e qualcuno che aspetta. Gli impegni mancati si ricordano.', commitmentRing(state))}${renderCommitmentAgenda(state)}`;
  } else if (active === 'cronologia') {
    body = `${intro('CRONOLOGIA', 'La storia della tua carriera', 'Ogni tappa, settimana dopo settimana. L’andamento mensile dice quando la carriera ha accelerato e quando ha inciampato.', monthlyPulse(state))}${timelineKinds(state) ? card({ kicker: 'TAPPE', title: 'Di che cosa è fatta la carriera', body: `<div class="cp-share">${timelineKinds(state)}</div>` }) : ''}<div class="cp-two-col">${card({ kicker: 'CRONOLOGIA · SIMULAZIONE', title: 'La tua carriera, tappa per tappa', body: renderCareerTimeline(state, timelineFilter), className: 'career-timeline-panel' })}${card({ kicker: 'MEMORIA POLITICA', title: 'Quello che non si dimentica', body: renderMemoryPanel(state) })}</div>`;
  } else {
    body = `${intro('OBIETTIVI', 'Dove vuoi arrivare', 'Gli obiettivi misurano ciò che fai, non ciò che dichiari: ognuno paga qualcosa e ne sblocca altri.', goalsRing(state))}${renderChallenges(challenges)}${renderGoals(state)}${card({ kicker: 'PERCHÉ È CAMBIATO', title: 'Da dove vengono i tuoi numeri', body: renderWhyPanel(state) })}`;
  }
  return `<div class="career-page">${hero(state, player, overview)}${sectionTabs('carriera', CAREER_TABS.map(([id, label]) => [id, label, counts[id]]), active)}<div class="sx-body" role="tabpanel">${body}</div></div>`;
}
