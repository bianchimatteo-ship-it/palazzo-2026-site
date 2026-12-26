// Pagina di competizione delle primarie interne (organizzazione del partito): identità dei candidati, area, fattori, sostegni, timeline delle fasi, campagna e spese,
// affluenza, primo turno e ballottaggio. Tutto letto dallo stato del motore (core/primaries-engine.js): nessun numero calcolato qui che il motore non abbia già deciso,
// salvo la stima della spinta all'affluenza, dichiarata come tale. Stessi componenti della pagina Alleanze (al-kpi, al-chip) e i colori di Politicando.
import { resText } from './visuals.js?v=20261226-2';
import { PRIMARIES_RULES } from '../core/primaries-engine.js?v=20261226-2';
import { primariesActionBlock, primariesPhase } from '../core/primaries-view.js?v=20261226-2';
import { esc } from './charts.js?v=20261226-2';
import { playerPortrait } from './avatar-svg.js?v=20261226-2';

const FACTORS = [['consensus', 'Consenso interno'], ['preparation', 'Preparazione'], ['quality', 'Qualità'], ['activity', 'Attività recenti'], ['relations', 'Rapporti con le aree']];
// Stessi pesi del motore (strengthOf): la forza mostrata è quella che entra nel voto, senza lo scarto di giornata.
const WEIGHTS = { consensus: 0.34, preparation: 0.2, quality: 0.2, activity: 0.14, relations: 0.12 };
const strength = candidate => Math.round(Object.entries(WEIGHTS).reduce((sum, [key, weight]) => sum + (candidate.factors?.[key] ?? 0) * weight, 0));
const pct = value => `${String(Math.round(value * 10) / 10).replace('.', ',')}%`;
const n = value => Math.round(value ?? 0).toLocaleString('it-IT');
const initials = text => String(text ?? '?').replace(/^Candidato di /, '').split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase() || '?';
const weeksText = count => `${count} ${count === 1 ? 'settimana' : 'settimane'}`;

function timeline(primaries, week) {
  const phase = primariesPhase(primaries, week);
  const result = primaries.result;
  const steps = [
    { id: 'sostegni', label: 'Sostegni', when: `S${primaries.openedWeek}`, done: true },
    { id: 'campagna', label: 'Campagna interna', when: `S${primaries.openedWeek}–S${primaries.voteWeek - 1}`, done: phase !== 'campagna', current: phase === 'campagna' },
    { id: 'voto', label: 'Voto', when: `S${primaries.voteWeek}`, done: phase === 'chiuse', current: phase === 'voto' },
    ...(result?.runoff ? [{ id: 'ballottaggio', label: 'Ballottaggio', when: `S${primaries.voteWeek}`, done: true }] : []),
    { id: 'proclamazione', label: 'Proclamazione', when: result ? `S${result.closedWeek ?? primaries.voteWeek}` : 'dopo il voto', done: Boolean(result) }
  ];
  return `<ol class="pr-timeline" data-primaries-timeline aria-label="Fasi delle primarie">${steps.map(step => `<li class="${step.done ? 'is-done' : ''} ${step.current ? 'is-current' : ''}" data-step="${step.id}"${step.current ? ' aria-current="step"' : ''}><span class="pr-dot" aria-hidden="true"></span><strong>${esc(step.label)}</strong><small>${esc(step.when)}</small></li>`).join('')}</ol>`;
}

function candidateCard(candidate, { winnerId = null, required = 0, player = null } = {}) {
  const sig = candidate.signatures;
  const bars = FACTORS.map(([key, label]) => { const value = Math.round(candidate.factors?.[key] ?? 0); return `<li><span>${esc(label)}</span><span class="pr-bar" role="img" aria-label="${esc(label)}: ${value} su 100"><i style="width:${Math.max(2, Math.min(100, value))}%"></i></span><b>${value}</b></li>`; }).join('');
  const chips = [candidate.isPlayer ? '<span class="al-chip al-tone-warn">Tu</span>' : '<span class="al-chip">Simulato</span>', winnerId === candidate.id ? '<span class="al-chip al-tone-good">Vincitore</span>' : ''].join('');
  return `<article class="pr-card ${candidate.isPlayer ? 'is-player' : ''} ${winnerId === candidate.id ? 'is-winner' : ''}" data-primaries-candidate="${esc(candidate.id)}">
    <header><span class="pr-crest ${candidate.isPlayer && player ? 'has-portrait' : ''}" aria-hidden="true">${candidate.isPlayer && player ? playerPortrait(player, { size: 44 }) : esc(initials(candidate.isPlayer ? candidate.label : candidate.name))}</span><div><strong>${esc(candidate.isPlayer ? 'Tu' : candidate.name)}</strong><small>${esc(candidate.label)}</small></div><span class="pr-chips">${chips}</span></header>
    <div class="pr-strength"><span>Forza nel voto</span><strong>${strength(candidate)}<small>/100</small></strong></div>
    <ul class="pr-factors">${bars}</ul>
    <p class="pr-profile"><span>Punti di forza: <b>${esc(candidate.profile?.strengths?.join(', ') ?? '—')}</b></span><span>Debolezza: <b>${esc(candidate.profile?.weaknesses?.join(', ') ?? '—')}</b></span></p>
    ${sig ? `<p class="pr-sign ${sig.ok ? 'is-ok' : 'is-short'}" data-primaries-signatures><span>Sostegni validi</span><b>${n(sig.valid)} validi · ne servono ${n(required || sig.required)}</b><small>${n(sig.collected)} raccolti · ${n(sig.invalid)} annullati</small></p>` : ''}
  </article>`;
}

function resultBlock(primaries) {
  const result = primaries.result;
  const rounds = result.rounds.map(round => `<section class="pr-round" data-primaries-round="${round.round}"><h5>${round.round === 1 ? 'Primo turno' : 'Ballottaggio'} <small>affluenza ${pct(round.turnoutPct)} · ${n(round.voters)} votanti</small></h5>
    <ul>${round.results.map(row => `<li class="${row.id === result.winnerId ? 'is-winner' : ''} ${row.isPlayer ? 'is-player' : ''}"><span>${esc(row.isPlayer ? `Tu (${row.label})` : row.name)}</span><span class="pr-bar pr-bar-wide" role="img" aria-label="${esc(row.name)}: ${pct(row.share)}"><i style="width:${Math.max(1, Math.min(100, row.share))}%"></i></span><b>${pct(row.share)}</b><small>${n(row.votes)} voti</small></li>`).join('')}</ul>
    ${round.round === 1 && result.runoff ? `<p class="parliament-note">Nessuno ha superato il ${PRIMARIES_RULES.runoffThreshold}% + 1: vanno al ballottaggio i primi due. I voti degli esclusi passano ai finalisti in proporzione alla vicinanza di consenso interno (nessun trasferimento casuale); al secondo turno vota il 90% di chi ha votato al primo.</p>` : ''}
  </section>`).join('');
  return `<div class="pr-outcome ${result.playerWon ? 'is-won' : 'is-lost'}" data-primaries-outcome><strong>${result.playerWon ? 'Hai vinto le primarie: la candidatura è tua' : `Ha vinto ${esc(result.winnerName)}`}</strong><small>${(result.reasons ?? []).map(reason => `<span>${esc(reason)}</span>`).join(' ')}</small></div>${rounds}`;
}

function movesBlock(state, primaries) {
  const week = state.game.week.index;
  const funds = state.game.resources.funds ?? 0, capital = state.game.resources.politicalCapital ?? 0;
  const rivals = primaries.candidates.filter(c => !c.isPlayer);
  const rows = Object.entries(PRIMARIES_RULES.actions).map(([id, action]) => {
    const why = primariesActionBlock(primaries, id, { funds, politicalCapital: capital, week });
    const cost = [action.cost.funds ? `${action.cost.funds} €` : '', action.cost.politicalCapital ? `${action.cost.politicalCapital} capitale politico` : ''].filter(Boolean).map(text => resText(text)).join(' · ') || 'gratis';
    const effect = [`preparazione +${action.prep}`, action.turnout ? `affluenza +${action.turnout} punti` : ''].filter(Boolean).join(' · ');
    const target = id === 'endorsement' && rivals.length ? `<label class="pr-target"><span>Area a cui chiederlo</span><select data-primaries-target ${why ? 'disabled' : ''}>${rivals.map(c => `<option value="${esc(c.id)}">${esc(c.label)} · rapporti ${Math.round(c.factors.relations ?? 0)}</option>`).join('')}</select></label>` : '';
    return `<li class="${why ? 'is-blocked' : ''}"><div><strong>${esc(action.label)}</strong><small>${esc(action.hint)}</small><small class="pr-cost">Costo: ${cost} · Effetto: ${esc(effect)}</small>${target}</div><button type="button" class="secondary-button compact" data-primaries-action="${esc(primaries.id)}|${esc(id)}" ${why ? 'disabled aria-disabled="true"' : ''} ${why ? `title="${esc(why)}"` : ''}>${why ? 'Non disponibile' : 'Fai'}</button>${why ? `<small class="pr-why" data-primaries-why>${esc(why)}</small>` : ''}</li>`;
  }).join('');
  return `<ul class="pr-moves" data-primaries-moves>${rows}</ul>`;
}

export function primariesPanel(state, primaries) {
  const week = state.game.week.index;
  const phase = primariesPhase(primaries, week);
  const mine = primaries.candidates.find(item => item.isPlayer);
  const player = state.dataset?.politicians?.find?.(item => item.id === state.career?.playerId) ?? null;
  const e = primaries.eligible ?? {};
  const left = Math.max(0, primaries.voteWeek - week);
  const spent = primaries.spent ?? (primaries.actions ?? []).reduce((sum, entry) => ({ funds: sum.funds + (PRIMARIES_RULES.actions[entry.kind]?.cost.funds ?? 0), politicalCapital: sum.politicalCapital + (PRIMARIES_RULES.actions[entry.kind]?.cost.politicalCapital ?? 0) }), { funds: 0, politicalCapital: 0 });
  const statusChip = phase === 'campagna' ? `<span class="al-chip al-tone-warn">Campagna · voto tra ${weeksText(left)}</span>` : phase === 'voto' ? '<span class="al-chip al-tone-warn">Si vota questa settimana</span>' : '<span class="al-chip al-tone-good">Concluse</span>';
  const kpis = `<div class="al-kpis pr-kpis" data-primaries-kpis>
    <div class="al-kpi ${e.ok !== false ? 'is-good' : 'is-bad'}"><span>Sostegni validi</span><strong>${n(e.valid ?? e.signatures)}</strong><small>ne servono ${n(e.signatures)}${e.eligibleMembers != null ? ` · ${n(e.eligibleMembers)} iscritti possono firmare` : ''}</small></div>
    <div class="al-kpi"><span>In gara</span><strong>${primaries.candidates.length}</strong><small>${primaries.excluded?.length ? `${primaries.excluded.length} ${primaries.excluded.length === 1 ? 'escluso' : 'esclusi'} per sostegni` : 'tutti i candidati ammessi'}</small></div>
    <div class="al-kpi ${phase === 'chiuse' ? '' : 'is-warn'}"><span>Tua preparazione</span><strong>${Math.round(mine?.factors.preparation ?? 0)}<small>/100</small></strong><small>forza nel voto ${mine ? strength(mine) : '—'}</small></div>
    <div class="al-kpi"><span>Spesa di campagna</span><strong>${n(spent.funds)} €</strong><small>${spent.politicalCapital ? `${spent.politicalCapital} capitale politico · ` : ''}${(primaries.actions ?? []).length} ${(primaries.actions ?? []).length === 1 ? 'azione' : 'azioni'}</small></div>
    <div class="al-kpi"><span>${primaries.result ? 'Affluenza' : 'Spinta all’affluenza'}</span><strong>${primaries.result ? pct(primaries.result.rounds[0].turnoutPct) : `+${primaries.turnoutBoost ?? 0}`}${primaries.result ? '' : '<small>punti</small>'}</strong><small>${primaries.result ? `${n(primaries.result.rounds[0].voters)} votanti` : `tra il ${PRIMARIES_RULES.minTurnout}% e il ${PRIMARIES_RULES.maxTurnout}% degli iscritti`}</small></div>
  </div>`;
  const excluded = primaries.excluded?.length ? `<p class="parliament-note" data-primaries-excluded>Non ammessi: ${primaries.excluded.map(item => `${esc(item.label)} (${esc(item.reason)})`).join(' · ')}.</p>` : '';
  const body = primaries.result ? resultBlock(primaries) : `<h5 class="pr-sub">Campagna interna ${phase === 'voto' ? '— chiusa: si vota questa settimana' : ''}</h5>${movesBlock(state, primaries)}`;
  const log = (primaries.actions ?? []).length ? `<details class="pr-log"><summary>Registro della campagna (${primaries.actions.length})</summary><ul>${primaries.actions.map(entry => `<li><time>S${entry.week}</time><span>${esc(PRIMARIES_RULES.actions[entry.kind]?.label ?? entry.kind)}${entry.targetLabel ? ` · ${esc(entry.targetLabel)}` : ''} · preparazione +${entry.gain}</span></li>`).join('')}</ul></details>` : '';
  return `<section class="org-primaries pr-panel" data-primaries="${esc(primaries.id)}" data-primaries-status="${esc(primaries.status)}" data-primaries-phase="${phase}">
    <header class="pr-head"><div><small class="pr-kicker">Primarie del partito · simulazione di gioco</small><h4>Primarie per ${esc(primaries.election)}</h4></div>${statusChip}</header>
    ${timeline(primaries, week)}
    ${kpis}
    <p class="pr-rules">Per correre: ${esc(primaries.rules?.eligibility ?? '')} Per vincere: più del ${PRIMARIES_RULES.runoffThreshold}% dei voti validi, altrimenti ballottaggio tra i primi due. Raccolta dei sostegni simulata ma tracciata (il gioco non ha un registro nominativo degli iscritti).</p>
    <div class="pr-grid" data-primaries-candidates>${primaries.candidates.map(candidate => candidateCard(candidate, { winnerId: primaries.result?.winnerId ?? null, required: e.signatures, player })).join('')}</div>
    ${excluded}
    ${body}
    ${log}
  </section>`;
}
