// The electoral centre: next vote, calendar, context, candidacy, campaign, polls and rivals, results and history.
import { renderProgram } from './program-view.js?v=20261228-2';
import { isSecretary, upcomingElections, upcomingRounds } from '../core/career-engine.js?v=20261228-2';
import { campaignScope, campaignSummary, strategyOf } from '../core/campaign-engine.js?v=20261228-2';
import { CAMPAIGN_PHASES, ELECTION_MODELS, SEAT_RULES } from '../data/simulation/campaign-rules.js?v=20261228-2';
import { PARTY_RANKS } from '../data/simulation/career-rules.js?v=20261228-2';
import { formatDate } from '../core/time.js?v=20261228-2';
import { PROFILE_LABELS } from '../core/race-engine.js?v=20261228-2';
import { societyMood } from '../core/society-engine.js?v=20261228-2';
import { candidacyAccess, renderCampaignPage } from './campaign-mode.js?v=20261228-2';
import { rewardOffer } from './funds-ad.js?v=20261228-2';
import { politicalPhase } from './game-mode.js?v=20261228-2';
import { lineChart, SERIES } from './charts.js?v=20261228-2';
import { glyph } from './visuals.js?v=20261228-2';
import { faceOf, playerOf } from './candidacy-cards.js?v=20261228-2';
import { arrow, badge, bar, card, empty, esc, euro, kpi, num, pct, sectionHero, sectionTabs, signed, table, weeksLabel, foldPanel } from './sections-kit.js?v=20261228-2';
import { mandatePlace, renderElectionReport } from './election-report.js?v=20261228-2';
import { renderNationalView } from './national-view.js?v=20261228-2';
import { renderQuirinale } from './presidency-view.js?v=20261228-2';
import { renderCampaignObservatory } from './observatory-view.js?v=20261228-2';
import { renderActionFirst } from './action-first.js?v=20261228-2';
import { donut } from './chart-kit.js?v=20261228-2';
import { FORMS, electoralModeOf, formHasPresident, formOf } from '../core/game-modes.js?v=20261228-2';
import { ballotPanel } from './regime-view.js?v=20261228-2';
import { ballotStage } from '../core/regime-course.js?v=20261228-2';
export { renderElectionReport };

export const ELECTION_TABS = Object.freeze([['panoramica', 'Panoramica'], ['nazionali', 'Nazionali'], ['quirinale', 'Quirinale'], ['candidatura', 'Candidatura'], ['campagna', 'Campagna'], ['programma', 'Programma'], ['avversari', 'Sondaggi e avversari'], ['risultati', 'Risultati'], ['storico', 'Storico']]);
const TYPE_ICONS = { comunale: 'town', provinciale: 'map', regionale: 'map', politiche: 'dome', europee: 'globe' };
const STATUS = { upcoming: ['In calendario', 'neutral'], open: ['Candidature aperte', 'good'], running: ['Campagna in corso', 'warn'], missed: ['Candidature chiuse', 'bad'], held: ['Concluse', 'neutral'] };
const daysUntil = (from, to) => Math.max(0, Math.round((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 86400000));
const weeksUntil = (from, to) => Math.max(0, Math.ceil(daysUntil(from, to) / 7));
const shortDate = date => formatDate(date, { day: 'numeric', month: 'short' });
const toneOf = value => value > 0 ? 'good' : value < 0 ? 'bad' : 'neutral';

export function defaultElectionTab(state) {
  if (state.campaign?.status === 'active') return 'campagna';
  if (state.campaign?.status === 'finished') return 'risultati';
  return 'panoramica';
}

function playerPoll(state) {
  const world = state.world;
  const player = world?.parties?.find(item => item.isPlayer);
  if (!player) return null;
  const polls = world.polls ?? [];
  const row = polls.at(-1)?.results?.find(item => item.partyId === player.id);
  const history = polls.slice(-16).map(poll => poll.results?.find(item => item.partyId === player.id)?.share ?? null);
  return { party: player, share: row?.share ?? null, delta: row?.delta ?? 0, history };
}

function hero(state, summary, active = '') {
  const game = state.game;
  const campaign = state.campaign;
  const today = state.clock.currentDate;
  if (campaign?.status === 'active') {
    const phase = CAMPAIGN_PHASES[summary.phase];
    const strategy = strategyOf(campaign);
    const rivals = summary.standings?.length ?? 0;
    return sectionHero({
      kicker: `CAMPAGNA IN CORSO · ${campaign.electionLabel.toUpperCase()}`, icon: TYPE_ICONS[campaign.electionType] ?? 'ballot', tone: 'campaign',
      title: `${summary.daysRemaining} giorni al voto`, lead: `${phase?.label ?? ''}: ${phase?.detail ?? ''} Voto il ${formatDate(campaign.electionDate)}.`,
      kpis: [
        { label: 'Proiezione', value: pct(summary.consensus), note: summary.expectation !== null ? `attesa ${pct(summary.expectation)}` : '' },
        { label: 'Posizione', value: summary.playerPosition ? `${summary.playerPosition}ª su ${rivals}` : '—', tone: summary.playerPosition === 1 ? 'good' : summary.playerPosition && summary.playerPosition > 2 ? 'bad' : '' },
        { label: 'Candidatura', value: campaign.nomination.status === 'approved' ? 'Confermata' : campaign.nomination.status === 'excluded' ? 'Esclusa' : 'Da conquistare', tone: campaign.nomination.status === 'approved' ? 'good' : campaign.nomination.status === 'excluded' ? 'bad' : 'warn' },
        { label: 'Strategia', value: esc(strategy.short ?? 'Libera') },
        { label: 'Fondi', value: euro(campaign.candidates.find(item => item.isPlayer)?.resources.money ?? 0) }
      ],
      actions: `<button class="primary-button is-hero" data-section-tab="elezioni" data-section-tab-value="campagna">Guida la campagna ${arrow}</button>`
    });
  }
  const next = upcomingElections(game).find(item => item.status !== 'missed') ?? upcomingElections(game)[0];
  const poll = playerPoll(state);
  const mood = state.society ? societyMood(state.society) : null;
  const last = state.career.lastElectionReport;
  const open = next?.status === 'open';
  const actions = next ? (open ? candidateButton(state, next, { label: 'Candidati ora', hero: true }) : next.status === 'upcoming' && game.status !== 'ended' ? `<button class="primary-button is-hero" data-game-fastforward="${esc(next.type)}" data-fastforward-label="${esc(next.label)}" data-fastforward-date="${esc(next.windowOpensAt)}" data-fastforward-weeks="${weeksUntil(today, next.windowOpensAt)}">Avanza fino alle candidature ${arrow}</button>` : '') : '';
  return sectionHero({
    kicker: 'CENTRALE ELETTORALE · SIMULAZIONE', icon: next ? TYPE_ICONS[next.type] ?? 'ballot' : 'ballot', tone: open ? 'open' : 'default',
    title: next ? `Prossimo voto: ${next.label}` : 'Nessuna elezione in calendario',
    lead: next ? (open ? `Candidature aperte fino al ${formatDate(next.windowClosesAt)}: il voto è il ${formatDate(next.electionDate)}.` : `Candidature dal ${formatDate(next.windowOpensAt)} (tra ${weeksLabel(weeksUntil(today, next.windowOpensAt))}), voto il ${formatDate(next.electionDate)}.`) : 'Il calendario si aggiornerà con i prossimi turni.',
    actions,
    // «Nazionali» has its own frame with these figures, and «Programma» its own: here they would only be said twice
    kpis: ['nazionali', 'programma'].includes(active) ? [] : [
      { label: 'Il tuo partito nei sondaggi', value: poll?.share !== null && poll ? pct(poll.share) : '—', note: poll ? `${signed(poll.delta)} nell’ultima rilevazione` : 'nessun partito', tone: poll ? toneOf(poll.delta) : '' },
      { label: 'Preparazione', value: `${num(game.prep, 0)}%`, ring: true, bar: game.prep, tone: game.prep >= 40 ? 'good' : '' },
      { label: 'Fondo elettorale', value: euro(game.finance?.electionFund ?? 0), note: '+15% dai donatori all’avvio' },
      { label: 'Sostegno nel partito', value: game.party ? `${num(game.party.support, 0)}/100` : 'Nessun partito', ring: true, bar: game.party ? game.party.support : null, tone: game.party && game.party.support < 35 ? 'bad' : '' },
      { label: 'Clima nel Paese', value: mood === null ? '—' : `${num(mood, 0)}/100`, tone: mood !== null && mood < 45 ? 'bad' : mood !== null && mood >= 58 ? 'good' : '' },
      { label: 'Ultimo risultato', value: last ? pct(last.playerShare) : '—', note: last ? esc(last.outcome?.label ?? '') : 'nessuna elezione ancora' }
    ]
  });
}

// «Candidati» goes straight to the procedure of that vote (its type already chosen in the campaign setup) when the player can stand, and when not it says exactly why, on the spot.
function candidateButton(state, entry, { primary = true, label = 'Candidati', hero = false } = {}) {
  const access = candidacyAccess(state, entry);
  // «Candidati ora» of the electoral centre is one of the main actions of the game: the design of «Nuova partita» (theme.css .cta-hero)
  const cls = primary ? `primary-button${hero ? ' cta-hero' : ''}` : 'secondary-button';
  if (!access.ok) return `<span class="eh-blocked"><button type="button" class="${cls}" disabled aria-disabled="true" title="${esc(access.reason)}">${esc(label)}</button><small class="eh-block-reason" role="status">Non puoi candidarti: ${esc(access.reason)}</small></span>`;
  return `<button type="button" class="${cls}" data-campaign-goto="${esc(entry.type)}" data-campaign-goto-id="${esc(entry.id)}">${esc(label)}</button>${access.partial ? `<small class="eh-block-reason">Ruoli disponibili: ${esc(access.available.map(item => item.label).join(', '))}.</small>` : ''}`;
}

// The calendar as a timeline: every vote with its window, status and what can be done now.
function calendar(state) {
  const game = state.game;
  const today = state.clock.currentDate;
  const rows = upcomingElections(game).slice(0, 8).map(entry => {
    const [label, tone] = STATUS[entry.status] ?? STATUS.upcoming;
    const action = entry.status === 'open' && state.campaign?.status !== 'active' ? candidateButton(state, entry)
      : entry.status === 'running' ? `<button class="secondary-button" data-section-tab="elezioni" data-section-tab-value="campagna">Vai alla campagna</button>`
      : entry.status === 'upcoming' && state.campaign?.status !== 'active' && game.status !== 'ended' ? `<button class="text-link" data-game-fastforward="${esc(entry.type)}" data-fastforward-label="${esc(entry.label)}" data-fastforward-date="${esc(entry.windowOpensAt)}" data-fastforward-weeks="${weeksUntil(today, entry.windowOpensAt)}">Avanza fino alle candidature ${arrow}</button>` : '';
    const when = entry.status === 'upcoming' ? `tra ${weeksLabel(weeksUntil(today, entry.windowOpensAt))}` : entry.status === 'open' ? `chiude tra ${Math.max(0, daysUntil(today, entry.windowClosesAt))} giorni` : '';
    return { date: entry.windowOpensAt, html: `<li class="eh-cal-item status-${esc(entry.status)}"><span class="eh-cal-icon">${glyph(TYPE_ICONS[entry.type] ?? 'ballot', 18)}</span><div class="eh-cal-body"><div class="eh-cal-title"><strong>${esc(entry.label)}${entry.early ? ' · anticipate' : ''}</strong>${badge(label, tone)}</div><small>Candidature ${esc(shortDate(entry.windowOpensAt))} – ${esc(shortDate(entry.windowClosesAt))} · voto ${esc(formatDate(entry.electionDate))}${when ? ` · ${esc(when)}` : ''}</small></div><div class="eh-cal-action">${action}</div></li>` };
  });
  // The yearly round: in a year without a vote of the player's own, the amministrative where the party measures itself.
  const rounds = upcomingRounds(game).slice(0, 2).map(round => ({ date: round.windowOpensAt, html: `<li class="eh-cal-item status-${round.status === 'open' ? 'running' : 'upcoming'}"><span class="eh-cal-icon">${glyph('megaphone', 18)}</span><div class="eh-cal-body"><div class="eh-cal-title"><strong>${esc(round.label)} · tornata nei comuni</strong>${badge(round.status === 'open' ? 'Campagna per il partito' : 'In calendario', round.status === 'open' ? 'warn' : 'neutral')}</div><small>Voto ${esc(formatDate(round.electionDate))}${round.comuni ? ` in ${num(round.comuni, 0)} comuni` : ''} · non sei candidato: ${esc(game.party ? 'il partito' : 'le liste civiche')} ti chiede${game.party ? '' : 'no'} di fare campagna dal ${esc(shortDate(round.windowOpensAt))}</small></div><div class="eh-cal-action">${round.status === 'open' ? `<button class="text-link" data-section-tab="agenda" data-section-tab-value="settimana">Decidi in agenda ${arrow}</button>` : ''}</div></li>` }));
  const items = [...rows, ...rounds].sort((a, b) => a.date.localeCompare(b.date)).map(item => item.html).join('');
  return `<ol class="eh-calendar">${items || '<li class="sx-empty">Nessuna elezione in calendario.</li>'}</ol><details class="eh-how"><summary>Come funziona il calendario</summary><p class="sx-note">Politiche ed europee seguono il calendario reale (fine della legislatura, europee del 2029 e poi ogni cinque anni); comunali e regionali seguono il calendario reale del tuo comune e della tua regione (ultimo voto da Eligendo, cinque anni di mandato), le provinciali (secondo livello: votano sindaci e consiglieri) un ciclo semplificato di quattro anni, e ogni anno qualche regione o comune va al voto. Nessun anno passa senza un voto: quando non ce n’è uno tuo, le amministrative di primavera diventano la tua tornata. Se non ti candidi, un mandato dello stesso tipo si conclude. <button class="text-link" data-section-tab="elezioni" data-section-tab-value="nazionali">Ciclo nazionale ${arrow}</button></p></details>`;
}

function context(state) {
  const [, phaseLabel, phaseIcon] = politicalPhase(state);
  const government = state.parliament?.government;
  const governing = ['active', 'crisis'].includes(government?.status);
  const seat = state.parliament?.player?.groupId;
  const inMajority = governing && seat && [...government.coalitionGroupIds, ...government.supportingGroupIds].includes(seat);
  const poll = playerPoll(state);
  const world = state.world;
  const alliances = poll ? (world?.alliances ?? []).filter(item => item.status === 'active' && item.partyIds.includes(poll.party.id)) : [];
  const allyNames = alliances.flatMap(item => item.partyIds.filter(id => id !== poll.party.id)).map(id => world.parties.find(party => party.id === id)?.label ?? id);
  const mood = state.society ? societyMood(state.society) : null;
  const chart = poll && poll.history.filter(value => value !== null).length > 2 ? lineChart({ series: [{ label: poll.party.label, color: SERIES[0], values: poll.history, emphasis: true }], labels: poll.history.map((_, index) => `${index + 1}`), unit: '%', height: 150, ariaLabel: 'Il tuo partito negli ultimi sondaggi' }) : '';
  return `<ul class="eh-facts">
      <li>${glyph(phaseIcon, 16)}<span><small>Fase politica</small><strong>${esc(phaseLabel)}</strong></span></li>
      <li>${glyph('ministry', 16)}<span><small>Governo</small><strong>${governing ? `${government.status === 'crisis' ? 'In crisi' : 'In carica'}${seat ? ` · ${inMajority ? 'sei in maggioranza' : 'sei all’opposizione'}` : ' · non siedi in Parlamento'}` : government?.status === 'fallen' ? 'Caduto: verso un nuovo governo' : government?.status === 'caretaker' ? 'Dimissionario: affari correnti fino al nuovo governo' : government?.status === 'awaiting-confidence' ? 'In attesa della fiducia' : esc(state.society?.executive?.label ?? 'Esecutivo di scenario in carica')}</strong></span></li>
      <li>${glyph('users', 16)}<span><small>Umore dei cittadini</small><strong>${mood === null ? '—' : `${num(mood, 0)}/100 · ${mood < 45 ? 'chi governa rischia' : mood >= 58 ? 'premia chi governa' : 'neutro'}`}</strong></span></li>
      <li>${glyph('link', 16)}<span><small>Alleanze del partito</small><strong>${allyNames.length ? esc(allyNames.join(', ')) : poll ? 'Nessuna intesa attiva' : 'Nessun partito'}</strong></span></li>
    </ul>${chart ? `<div class="eh-chart"><span class="section-kicker">IL TUO PARTITO NEI SONDAGGI · SIMULATI</span>${chart}</div>` : ''}`;
}

function readiness(state) {
  const game = state.game;
  const party = game.party;
  const next = upcomingElections(game).find(item => ['upcoming', 'open'].includes(item.status));
  const selection = next ? party?.org?.selections?.[next.id] : null;
  const expectedPlace = party?.affiliation === 'member' ? Math.max(1, Math.min(6, 6 - party.rank - (party.support >= 70 ? 1 : 0))) : null;
  const rows = [
    ['Preparazione accumulata', `${num(game.prep, 0)}%`, game.prep >= 40 ? 'good' : game.prep >= 15 ? 'warn' : 'bad', 'Più preparazione, più risorse e sostegno alla partenza.'],
    ['Fondi personali', euro(game.resources.funds), game.resources.funds >= 3000 ? 'good' : 'warn', 'Il 60% passa alla campagna.'],
    ['Sostegno interno', party ? `${num(party.support, 0)}/100` : 'Nessun partito', !party ? 'neutral' : party.support >= 60 ? 'good' : party.support >= 40 ? 'warn' : 'bad', 'Pesa sulla candidatura e sulla posizione in lista.'],
    ['Posizione in lista attesa', expectedPlace ? `${expectedPlace}ª` : party?.affiliation === 'founder' ? 'Capolista (fondatore)' : 'Lista civica', expectedPlace && expectedPlace <= 2 ? 'good' : 'warn', 'Nelle liste bloccate conta il posto; con le preferenze conta il tuo seguito.'],
    ['Selezione dei candidati', selection ? `${selection.method} · ${signed(selection.bonus, 0)}` : party?.affiliation === 'member' ? 'Non ancora aperta' : '—', selection ? toneOf(selection.bonus) : 'neutral', 'Si apre tre settimane prima delle candidature.']
  ];
  return `<ul class="eh-checklist">${rows.map(([label, value, tone, note]) => `<li class="tone-${tone}"><span><strong>${esc(label)}</strong><small>${esc(note)}</small></span><b>${value}</b></li>`).join('')}</ul><div class="sx-actions"><button class="secondary-button" data-game-activity="preparazione" ${state.campaign?.status === 'active' ? 'disabled' : ''}>Prepara la candidatura</button><button class="text-link" data-nav="finanze">Fondo elettorale ${arrow}</button><button class="text-link" data-nav="partito">Rapporti nel partito ${arrow}</button></div>`;
}

function rules(state) {
  const types = ['comunale', 'provinciale', 'regionale', 'politiche', 'europee'];
  return `<ul class="eh-rules">${types.map(type => `<li>${glyph(TYPE_ICONS[type], 16)}<span><strong>${esc(ELECTION_MODELS[type].label)}</strong><small>${esc(SEAT_RULES[type]?.note ?? ELECTION_MODELS[type].strategy)} <a href="${esc(ELECTION_MODELS[type].referenceUrl)}" target="_blank" rel="noopener noreferrer">Fonte ↗</a></small></span></li>`).join('')}</ul>`;
}

// ---------- the races of the territorial votes: the candidate of the party in each ----------
// The leader decides who runs in every regional, provincial and municipal race of the round: a quick choice and a confirmation, with no days and no money. Where he runs himself he
// plays the campaign; for the others the party runs it week by week and the result comes at the vote.
const RACE_ICONS = { regionale: 'map', provinciale: 'map', comunale: 'town' };
const KIND_LABELS = { player: 'Tu', cadre: 'Quadro del partito', politician: 'Politico', simulation: 'Nuovo candidato' };
const rootingWord = points => points >= 2.5 ? 'radicato' : points >= 1 ? 'conosciuto' : points > -0.8 ? 'poco noto' : 'estraneo';
const signedOne = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${String(Math.abs(Math.round(value * 10) / 10)).replace('.', ',')}`;
function optionRow(option, selected) {
  const hint = `${rootingWord(option.rooting.points)}, radicamento ${signedOne(option.rooting.points)}`;
  const value = option.kind === 'simulation' ? 'simulation' : `${option.kind}:${option.id}`;
  return `<option value="${esc(value)}" ${selected ? 'selected' : ''} ${option.available ? '' : 'disabled'}>${esc(option.label)} · ${esc(hint)}${option.available ? '' : ` — non disponibile: ${esc(option.reason ?? '')}`}</option>`;
}
// The roster: every person the leader can field as a card, side by side, with the same figures for all (simulated, deterministic: only name, party and region are data), so that they can be compared. A card is a
// choice (the select below it, kept for the keyboard and the screen reader, follows the card; «Conferma» is still the one action that decides). The cards keep one size whatever happens: choosing only marks one.
const CARD_FIELDS = ['experience', 'popularity', 'rooting', 'organisation', 'charisma', 'loyalty'];
const fitTone = value => value >= 62 ? 'good' : value >= 45 ? 'warn' : 'bad';
function candidateCard(state, race, option, current) {
  const value = option.kind === 'simulation' ? 'simulation' : `${option.kind}:${option.id}`;
  const profile = option.profile; const on = current === value;
  const stat = field => `<li><span>${esc(PROFILE_LABELS[field])}</span><b>${profile[field]}</b><i style="--v:${profile[field]}" aria-hidden="true"></i></li>`;
  const tags = [...profile.strengths.map(item => `<span class="eh-tag is-good">${esc(item)}</span>`), ...profile.weaknesses.map(item => `<span class="eh-tag is-warn">${esc(item)}</span>`), profile.controversy ? `<span class="eh-tag is-bad">Controversia: ${esc(profile.controversy)}</span>` : ''].join('');
  const availability = option.available ? (on ? 'Scelto' : 'Disponibile') : 'Non disponibile';
  return `<li class="eh-cand-item"><button type="button" class="eh-cand${on ? ' is-on' : ''}${option.available ? '' : ' is-off'}" data-cand-race="${esc(race.id)}" data-cand-value="${esc(value)}" aria-pressed="${on}" ${option.available ? '' : 'aria-disabled="true"'}>
    <span class="eh-cand-head"><span class="eh-cand-avatar" aria-hidden="true">${option.kind === 'simulation' ? glyph('users', 18) : faceOf(state, option.kind === 'player' ? { player: true } : { id: option.personId ?? option.id, name: option.label }, 38)}</span><span class="eh-cand-name"><strong>${esc(option.label)}</strong><small>${esc(KIND_LABELS[option.kind] ?? '')}${option.region ? ` · ${esc(option.region)}` : ''}</small></span><span class="eh-cand-fit tone-${fitTone(profile.fit)}" title="Idoneità per questa corsa (valore simulato)"><b>${profile.fit}</b><small>idoneità</small></span></span>
    <ul class="eh-cand-stats">${CARD_FIELDS.map(stat).join('')}</ul>
    <span class="eh-cand-tags">${tags || '<span class="eh-tag">Nessun punto di forza o debolezza marcato</span>'}</span>
    ${option.notes?.length ? `<span class="eh-cand-notes">${option.notes.map(note => `<small>${esc(note)}</small>`).join('')}</span>` : ''}<span class="eh-cand-foot"><em class="eh-cand-state is-${option.available ? (on ? 'on' : 'ok') : 'off'}">${esc(availability)}</em><small>${profile.verified.length ? `Dati verificati: ${esc(profile.verified.join(', '))} · valori simulati` : 'Valori simulati'}</small>${option.available ? '' : `<small class="eh-cand-why">${esc(option.reason ?? '')}</small>`}</span></button></li>`;
}
// What the party draws to its roster (popularity, organisation, funds, roots here and the type of vote): a short reading above the cards, nothing invented
function qualityLine(quality) {
  if (!quality?.known) return '';
  const label = quality.shift >= 5 ? 'Rosa più forte della media.' : quality.shift <= -5 ? 'Rosa più limitata della media.' : 'Rosa nella media.';
  const party = quality.party ?? {};
  const bit = (name, value) => `<span class="eh-q"><span>${name}</span><b>${Math.round(value ?? 0)}</b></span>`;
  return `<p class="eh-roster-quality" data-roster-quality="${quality.shift >= 5 ? 'alta' : quality.shift <= -5 ? 'bassa' : 'media'}"><strong>${label}</strong> ${bit('Popolarità del partito', party.popularity)} ${bit('Organizzazione', party.organisation)} ${bit('Fondi', party.resources)} ${bit('Radici qui', party.territory)}</p>`;
}
function roster(state, race, options, current) {
  const all = [options.player, ...options.cadres, ...options.politicians, options.simulation].filter(item => item?.profile);
  if (!all.length) return '';
  const ranked = [...all].sort((a, b) => Number(b.available) - Number(a.available) || b.profile.fit - a.profile.fit);
  const value = item => item.kind === 'simulation' ? 'simulation' : `${item.kind}:${item.id}`;
  // a short list first (the best six and, always, the person already chosen); the rest one tap away
  const shown = ranked.filter((item, index) => index < 6 || value(item) === current), hidden = ranked.filter(item => !shown.includes(item));
  const row = (item, field) => `<td>${field === 'fit' ? `<b class="tone-${fitTone(item.profile.fit)}">${item.profile.fit}</b>` : item.profile[field]}</td>`;
  const table = `<details class="eh-compare"><summary>Confronta in tabella</summary><div class="eh-compare-scroll"><table><thead><tr><th scope="col">Candidato</th>${[...Object.keys(PROFILE_LABELS), 'fit'].map(field => `<th scope="col">${esc(field === 'fit' ? 'Idoneità' : PROFILE_LABELS[field])}</th>`).join('')}</tr></thead><tbody>${ranked.map(item => `<tr${value(item) === current ? ' class="is-on"' : ''}><th scope="row">${esc(item.label)}</th>${[...Object.keys(PROFILE_LABELS), 'fit'].map(field => row(item, field)).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  return `<div class="eh-roster" data-race-roster="${esc(race.id)}"><div class="eh-roster-head"><strong>Rosa dei candidati</strong><small>Confronta i profili e scegli: i valori sono simulati dal gioco (sono gli stessi ogni volta); sono dati verificati solo nome, partito e regione. Il radicamento e il profilo pesano sul risultato.</small>${qualityLine(options.quality)}</div>
    <ul class="eh-cands">${shown.map(item => candidateCard(state, race, item, current)).join('')}</ul>${hidden.length ? `<details class="eh-more-cands"><summary>Altri ${hidden.length} candidati</summary><ul class="eh-cands">${hidden.map(item => candidateCard(state, race, item, current)).join('')}</ul></details>` : ''}${table}
    <button type="button" class="ghost-button compact eh-cand-none${current === 'none' ? ' is-on' : ''}" data-cand-race="${esc(race.id)}" data-cand-value="none" aria-pressed="${current === 'none'}">Nessun candidato</button></div>`;
}
function raceRow(race, { state, leader, options }) {
  const today = state.clock.currentDate;
  const [statusLabel, tone] = { planned: ['Da decidere', 'warn'], confirmed: [race.candidacy?.kind === 'player' && today > race.windowClosesAt ? 'Candidatura presentata' : 'Candidato scelto', 'good'], running: ['Campagna in corso', 'warn'], held: ['Conclusa', 'neutral'], missed: ['Senza candidato', 'bad'] }[race.status] ?? ['', 'neutral'];
  const open = today >= race.windowOpensAt && today <= race.windowClosesAt;
  const choosing = leader && ['planned', 'confirmed'].includes(race.status) && today <= race.windowClosesAt;
  const candidacyOf = race.candidacy;
  const current = candidacyOf ? `${candidacyOf.kind === 'simulation' ? 'simulation' : `${candidacyOf.kind}:${candidacyOf.cadreId ?? candidacyOf.personId}`}` : 'none';
  const groups = options ? [
    options.player ? `<optgroup label="Tu">${optionRow(options.player, current === `player:${options.player.id}`)}</optgroup>` : '',
    options.cadres.length ? `<optgroup label="Quadri del partito">${options.cadres.map(item => optionRow(item, current === `cadre:${item.id}`)).join('')}</optgroup>` : '',
    options.politicians.length ? `<optgroup label="Politici del partito">${options.politicians.map(item => optionRow(item, current === `politician:${item.id}`)).join('')}</optgroup>` : '',
    `<optgroup label="Una figura nuova">${optionRow(options.simulation, current === 'simulation')}</optgroup>`
  ].join('') : '';
  const stand = !leader && race.round && ['planned', 'confirmed'].includes(race.status) && today <= race.windowClosesAt && options?.player
    ? (candidacyOf?.kind === 'player'
      ? `<button type="button" class="secondary-button" data-race-action="withdraw" data-race-id="${esc(race.id)}">Ritira la candidatura</button>`
      : options.player.available ? `<button type="button" class="primary-button is-hero cta-main" data-race-action="stand" data-race-id="${esc(race.id)}">Mi candido</button>` : `<small class="sx-note">Non puoi candidarti: ${esc(options.player.reason ?? '')}</small>`) : '';
  const picker = choosing && options ? `${roster(state, race, options, current)}<div class="eh-race-pick"><label><span>Candidato scelto</span><select data-race-pick="${esc(race.id)}" aria-label="Candidato per ${esc(race.label)}"><option value="none" ${current === 'none' ? 'selected' : ''}>Nessun candidato</option>${groups}</select></label><button type="button" class="primary-button" data-race-action="confirm" data-race-id="${esc(race.id)}">Conferma</button></div>` : '';
  const play = race.status === 'confirmed' && candidacyOf?.kind === 'player' && open && state.campaign?.status !== 'active' ? `<button type="button" class="secondary-button" data-race-action="play" data-race-id="${esc(race.id)}" data-race-level="${esc(race.level)}">Guida la campagna ${arrow}</button>` : '';
  // the candidacy of the player stays valid after the candidacies close: until the vote it is filed, and the party runs the campaign he does not lead
  const filed = race.status === 'confirmed' && candidacyOf?.kind === 'player'
    ? `<p class="sx-note">${today <= race.windowClosesAt ? `Candidatura presentata. Per guidare tu la campagna premi «Guida la campagna» entro il ${esc(formatDate(race.windowClosesAt))}: altrimenti la condurrà il partito per te e il risultato arriverà al voto del ${esc(formatDate(race.electionDate))}.` : `Candidature chiuse: la tua candidatura è presentata e resta valida. La campagna la conduce il partito per te e il risultato arriva al voto del ${esc(formatDate(race.electionDate))}.`}</p>` : '';
  const who = candidacyOf ? `<span class="eh-race-who"><span class="eh-race-face" aria-hidden="true">${faceOf(state, candidacyOf.kind === 'player' ? { player: true } : { id: candidacyOf.personId, name: candidacyOf.label }, 32)}</span><strong>${esc(candidacyOf.label)}</strong> ${badge(KIND_LABELS[candidacyOf.kind] ?? '', candidacyOf.kind === 'player' ? 'good' : 'neutral')} <small>${esc(rootingWord(candidacyOf.rooting))} · radicamento ${signedOne(candidacyOf.rooting)}</small></span>` : '<span class="eh-race-who"><small>Nessun candidato scelto</small></span>';
  const result = race.result ? `<p class="sx-note">${race.result.won ? 'Vince il candidato del partito' : race.result.mandate ? 'Il candidato del partito entra in consiglio all’opposizione' : 'Il candidato del partito non è eletto'} (${num(race.result.share, 1)}%${race.result.position ? `, ${race.result.position}º` : ''}).${race.result.winner && !race.result.won ? ` Primo: ${esc(race.result.winner.label)} (${num(race.result.winner.percent, 1)}%).` : ''}${race.office ? ` ${esc(race.office.title)}.` : ''}</p>` : '';
  return `<li class="eh-race status-${esc(race.status)}"><div class="eh-race-head"><span class="eh-cal-icon">${glyph(RACE_ICONS[race.level] ?? 'ballot', 18)}</span><div><strong>${esc(race.label)}</strong><small>Voto ${esc(formatDate(race.electionDate))} · candidature ${esc(shortDate(race.windowOpensAt))} – ${esc(shortDate(race.windowClosesAt))}${open ? ' · aperte ora' : ''}</small></div>${badge(statusLabel, tone)}</div>${who}${filed}${picker}${stand || play ? `<div class="sx-actions">${stand}${play}</div>` : ''}${result}</li>`;
}
function raceSection(state, { races = [], archive = [], raceOptions = () => null } = {}) {
  const game = state.game;
  const leader = Boolean(game?.party) && isSecretary(game.party);
  const mine = race => leader || race.round || race.candidacy?.kind === 'player';
  const today = state.clock.currentDate;
  const shown = races.filter(race => mine(race) && ['planned', 'confirmed', 'running'].includes(race.status)).slice(0, 16);
  const closed = races.filter(race => mine(race) && ['held', 'missed'].includes(race.status)).slice(-4).reverse();
  if (!game?.party && !shown.length && !closed.length && !archive.length) return '';
  const intro = leader
    ? 'Da segretario decidi tu chi corre per il partito in ogni corsa: una scelta rapida, che non costa né giorni né soldi. Dove ti candidi tu, la campagna la giochi; per gli altri la porta avanti il partito, settimana per settimana, e il risultato arriva al voto. Il radicamento (il legame con il territorio e i comitati del partito) pesa sul risultato, non impedisce nessuna candidatura.'
    : 'Solo il segretario o il fondatore decide i candidati del partito nelle corse territoriali. Ma ogni anno c’è una tornata di amministrative in cui puoi candidarti tu, in un comune della tua regione che vota quel giorno: la campagna la giochi con gli stessi strumenti delle altre elezioni.';
  const rows = shown.map(race => raceRow(race, { state, leader, options: leader && ['planned', 'confirmed'].includes(race.status) && today <= race.windowClosesAt ? raceOptions(race.id) : leader ? null : (['planned', 'confirmed'].includes(race.status) && race.round && today <= race.windowClosesAt ? raceOptions(race.id) : null) })).join('');
  const past = closed.map(race => raceRow(race, { state, leader: false, options: null })).join('');
  const archived = [...archive].reverse().map(race => raceRow(race, { state, leader: false, options: null })).join('');
  const body = `<p class="sx-note">${esc(intro)}</p>${rows ? `<ol class="eh-races">${rows}</ol>` : '<p class="sx-empty">Nessuna corsa territoriale in calendario nei prossimi mesi: il calendario reale dei voti si carica con la pagina.</p>'}${past ? `<details class="eh-races-past"><summary>Ultime corse concluse</summary><ol class="eh-races">${past}</ol></details>` : ''}${archived ? `<details class="eh-races-past"><summary>Storico completo candidature (${archive.length})</summary><ol class="eh-races">${archived}</ol></details>` : ''}<p class="poll-footnote">Le date seguono il calendario reale dei voti (regioni, capoluoghi di provincia; per le province, un ciclo simulato). Candidati e risultati sono simulati: un politico reale resta quello dei dati, la sua candidatura no. Un candidato “figura simulata” non è mai una persona reale. Non puoi giocare due campagne che si sovrappongono (dall’apertura delle candidature al voto): il calendario tiene comunque lontani i turni distinti.</p>`;
  return card({ kicker: 'CANDIDATI DEL PARTITO · CORSE TERRITORIALI · SIMULAZIONE', title: 'Regionali, provinciali e comunali', body });
}

// When a candidacy is open the action to run is the first thing on the page, with the vote, its window and how long is left.
function candidateNow(state) {
  if (!state.game || state.campaign?.status === 'active' || state.game.status === 'ended') return '';
  const open = upcomingElections(state.game).filter(entry => entry.status === 'open');
  if (!open.length) return '';
  const today = state.clock.currentDate;
  const rows = open.map(entry => {
    const left = Math.max(0, daysUntil(today, entry.windowClosesAt));
    return `<li class="eh-now-item"><span class="eh-cal-icon">${glyph(TYPE_ICONS[entry.type] ?? 'ballot', 18)}</span><div><strong>${esc(entry.label)}</strong><small>Voto il ${esc(shortDate(entry.electionDate))} · candidature fino al ${esc(shortDate(entry.windowClosesAt))}</small><span class="eh-now-left ${left <= 7 ? 'is-urgent' : ''}">${glyph('clock', 13)} chiudono tra ${left} ${left === 1 ? 'giorno' : 'giorni'}</span></div><div class="eh-now-action">${candidateButton(state, entry, { primary: true, label: 'Candidati' })}</div></li>`;
  }).join('');
  return `<section class="eh-candidate-now" data-candidate-now aria-label="Candidature aperte"><span class="section-kicker">${glyph('target', 14)} CANDIDATURE APERTE ORA</span><ul>${rows}</ul></section>`;
}
function candidacy(state, options = {}) {
  return `${candidateNow(state)}${candidacyCard(state)}${standingCard(state)}${raceSection(state, options.races ?? {})}`;
}
// Every vote of the calendar in order: when it is, when the lists close, for which roles the player passes the same checks the start of a campaign makes, and what is missing when they do not.
function standingCard(state) {
  if (!state.game || state.campaign?.status === 'active' || state.game.status === 'ended') return '';
  const today = state.clock.currentDate;
  const votes = upcomingElections(state.game).filter(entry => ['open', 'upcoming'].includes(entry.status)).slice(0, 6);
  if (!votes.length) return '';
  const rows = votes.map(entry => {
    const access = candidacyAccess(state, entry);
    const open = entry.status === 'open';
    const when = open ? `chiudono tra ${weeksLabel(weeksUntil(today, entry.windowClosesAt))}` : `si aprono tra ${weeksLabel(weeksUntil(today, entry.windowOpensAt))}`;
    const verdict = !access.ok ? ['Non puoi', 'bad'] : access.partial ? ['In parte', 'warn'] : ['Puoi candidarti', 'good'];
    return `<li class="is-${verdict[1]}"><span class="eh-cal-icon">${glyph(TYPE_ICONS[entry.type] ?? 'ballot', 18)}</span><div><strong>${esc(entry.label)}</strong><small>Voto il ${esc(formatDate(entry.electionDate))} · candidature dal ${esc(shortDate(entry.windowOpensAt))} al ${esc(shortDate(entry.windowClosesAt))}, ${when}</small>${access.ok ? `<small class="eh-roles">Ruoli: ${esc(access.available.map(item => item.label).join(', '))}</small>` : `<small class="eh-why">${esc(access.reason)}</small>`}</div>${badge(verdict[0], verdict[1])}</li>`;
  }).join('');
  return foldPanel({ id: 'candidatura-voti', icon: 'ballot', title: 'A quali voti puoi candidarti', summary: `${votes.length} in calendario`, body: `<ul class="eh-standing">${rows}</ul>`, open: 'always' });
}
// Who stands: the face of the career, the party with its colour, the next vote and how much the party is on their side.
function standing(state, support = null, share = 0) {
  const me = playerOf(state); if (!me) return '';
  const party = state.game?.party, vote = upcomingElections(state.game ?? {}).find(entry => ['open', 'upcoming'].includes(entry.status));
  const next = state.campaign?.status === 'active' ? state.campaign.electionLabel : vote ? `${vote.label} · ${shortDate(vote.electionDate)}` : '';
  return `<div class="eh-poster"><span class="eh-poster-face" aria-hidden="true">${faceOf(state, { player: true }, 104)}</span><div><strong data-no-translate>${esc(me.displayName)}</strong><small>${esc(party ? party.label ?? 'Partito' : 'Indipendente')}</small>${next ? `<em>${glyph('ballot', 14)} ${esc(next)}</em>` : ''}</div>${support ? `<span class="eh-poster-support"><b>${support}</b><small>Sostegno interno</small>${bar(share, share >= 60 ? 'good' : share < 35 ? 'bad' : 'warn')}</span>` : ''}</div>`;
}
function candidacyCard(state) {
  const campaign = state.campaign;
  const game = state.game;
  if (campaign?.status === 'active' || campaign?.status === 'finished') {
    const nomination = campaign.nomination;
    const strongest = Math.max(0, ...(campaign.internalCandidates ?? []).map(item => item.internalSupport));
    const odds = nomination.decision?.odds ?? Math.max(.01, Math.min(.95, .5 + (nomination.internalSupport - nomination.requiredSupport) * .09 + (nomination.internalSupport - strongest) * .12));
    const status = nomination.status === 'approved' ? ['Candidatura confermata', 'good'] : nomination.status === 'excluded' ? ['Esclusa dalla candidatura', 'bad'] : ['Da conquistare entro il giorno ' + nomination.deadlineDay, 'warn'];
    const rivals = (campaign.internalCandidates ?? []).map(item => `<li><span class="eh-rival"><i class="eh-rival-face" aria-hidden="true">${faceOf(state, { role: 'rivale', id: item.id, name: item.displayName, gender: item.gender }, 34)}</i><span><strong>${esc(item.displayName)}</strong><small>${esc(item.lastAction ?? '')}</small></span></span><b>${num(item.internalSupport, 1)}/10</b>${bar(item.internalSupport * 10, 'bad')}</li>`).join('');
    const body = `<div class="eh-nomination">${standing(state, `${num(nomination.internalSupport, 1)}/10`, nomination.internalSupport * 10)}<div class="eh-nomination-head">${badge(status[0], status[1])}${nomination.incumbent ? badge('Uscente: ricandidatura da negoziare', 'warn') : ''}</div>
      <ul class="eh-bars"><li class="is-player"><span><strong>Il tuo sostegno interno</strong><small>soglia richiesta ${nomination.requiredSupport}/10</small></span><b>${num(nomination.internalSupport, 1)}/10</b>${bar(nomination.internalSupport * 10, 'good')}</li>${rivals}</ul>
      <div class="eh-odds">${kpi({ label: nomination.status === 'pending' ? 'Probabilità stimata di candidatura' : 'Probabilità al momento della decisione', value: `${Math.round(odds * 100)}%`, bar: odds * 100, tone: odds >= .6 ? 'good' : odds >= .35 ? 'warn' : 'bad', note: 'Superare la soglia non basta: conta anche il distacco dai concorrenti interni.' })}${campaign.candidacy.role === 'uninominale' ? kpi({ label: 'Collegio uninominale', value: 'Nessuna lista', note: 'si vince il collegio: non c’è un posto in lista' }) : kpi({ label: 'Posizione in lista', value: `${campaign.candidacy.listPosition}ª`, note: nomination.decision?.lowerPlace ? 'più bassa di quella attesa' : 'si migliora con riunioni e costruzione della lista' })}</div>
      ${nomination.memoryNote ? `<p class="sx-note">${esc(nomination.memoryNote)}</p>` : ''}${nomination.incumbencyNote ? `<p class="sx-note">${esc(nomination.incumbencyNote)}</p>` : ''}
      ${nomination.status === 'pending' ? `<div class="sx-actions"><button class="secondary-button" data-campaign-activity="party_meeting">Riunione del partito</button><button class="secondary-button" data-campaign-activity="list_building">Costruzione della lista</button></div>` : ''}</div>`;
    return card({ kicker: 'CANDIDATURA INTERNA · SIMULAZIONE', title: campaign.electionLabel, body });
  }
  const party = game.party;
  if (!party) return card({ kicker: 'CANDIDATURA', title: 'Corri da indipendente', body: `${standing(state)}<p class="sx-note">Senza partito la candidatura è tua, ma parti senza la struttura, i fondi e i voti di lista di un partito. Puoi aderire a un partito dalla sezione Partito.</p>` });
  const rank = PARTY_RANKS[party.rank]?.title ?? party.rankTitle;
  const poll = playerPoll(state);
  const founder = party.affiliation === 'founder';
  const area = party.currents?.find(item => item.id === party.alignedCurrentId)?.label ?? 'nessuna';
  const facts = [
    kpi({ label: 'Il tuo grado', value: esc(rank), note: founder ? 'decidi tu le liste' : 'più sali, più pesi nelle liste' }),
    kpi({ label: 'La tua area interna', value: esc(area), note: 'se guida il partito, ti sostiene' }),
    kpi({ label: 'Il partito nei sondaggi', value: poll && poll.share !== null ? pct(poll.share) : '—', note: 'più voti, più posti in lista' }),
    kpi({ label: 'Fondo elettorale', value: euro(game.finance?.electionFund ?? 0), note: 'si usa in campagna' }),
    kpi({ label: 'Capitale politico', value: num(game.resources?.politicalCapital ?? 0, 0), note: 'il 60% passa alla campagna' })
  ].join('');
  const how = founder ? 'Da fondatore sei candidato di diritto, ma il partito ha pochi voti di lista: coalizioni e territorio contano di più.' : `Oggi sei ${esc(rank.toLowerCase())}. All’avvio della campagna il partito valuta il tuo sostegno interno contro quello dei concorrenti: superare la soglia rende la candidatura probabile, non certa, e un margine stretto può costarti posti in lista.`;
  return card({ kicker: 'CANDIDATURA', title: founder ? 'Da fondatore decidi tu le liste' : 'La candidatura si conquista nel partito', body: `${standing(state, `${num(party.support, 0)}/100`, party.support)}<div class="sx-kpis eh-candidacy-kpis">${facts}</div><details class="eh-how" data-remember="candidatura-come"><summary>Come sceglie il partito</summary><p class="sx-note">${how}</p></details>` });
}

function rivals(state, parties, logoFor) {
  const campaign = state.campaign;
  if (campaign && campaign.status !== 'idle') {
    const summary = campaign.status === 'active' ? campaignSummary(campaign) : null;
    const standings = summary?.standings ?? (campaign.result?.groups ?? []).map((row, index) => ({ id: row.id, leaderCandidateId: row.candidateId, share: row.percent, position: index + 1, members: row.memberCandidateIds }));
    const rows = standings.map(group => {
      const candidate = campaign.candidates.find(item => item.id === group.leaderCandidateId);
      const party = parties.find(item => item.id === candidate?.partyId);
      const logo = party ? logoFor(party) : null;
      const name = candidate?.isPlayer ? 'La tua candidatura' : candidate?.realReference?.fullName ?? candidate?.displayName ?? 'Candidato';
      const label = candidate?.isPlayer ? (party?.officialName ?? party?.name ?? 'Indipendente') : candidate?.realReference ? `Deputato in carica${candidate.realReference.groupName ? ` · ${candidate.realReference.groupName}` : ''}` : party?.officialName ?? party?.name ?? 'Lista simulata';
      return { _class: candidate?.isPlayer ? 'is-player' : '', pos: `${group.position}ª`, name: `<span class="eh-rival"><span class="eh-rival-face" aria-hidden="true">${faceOf(state, candidate?.isPlayer ? { player: true } : { role: 'rivale', id: candidate?.id, name, gender: candidate?.gender ?? null }, 38)}${logo ? `<img src="${esc(logo)}" alt="" loading="lazy">` : ''}</span><span><strong>${esc(name)}</strong><small>${esc(label)}${(group.members?.length ?? 1) > 1 ? ` · coalizione di ${group.members.length}` : ''}</small></span></span>`, share: `<span class="eh-share"><b>${pct(group.share)}</b>${bar(group.share, candidate?.isPlayer ? 'good' : '')}</span>`, action: candidate?.isPlayer ? '' : esc(candidate?.lastAction ?? '') };
    });
    const trend = campaign.consensusHistory ?? [];
    const chart = trend.length > 1 ? lineChart({ series: [{ label: 'Proiezione', color: SERIES[0], values: trend.map(item => item.value), emphasis: true }, ...(campaign.expectation ? [{ label: 'Attesa iniziale', color: SERIES[3], values: trend.map(() => campaign.expectation.share) }] : [])], labels: trend.map(item => `G${item.day}`), unit: '%', height: 170, ariaLabel: 'Andamento della proiezione della campagna' }) : '';
    const latestPoll=campaign.polls?.at(-1);
    const playerPoll=latestPoll?.results?.find(item=>item.candidateId===campaign.playerCandidateId);
    const pollNote=latestPoll&&playerPoll?`${latestPoll.institutes>1?'Media dei sondaggi simulati':'Ultimo sondaggio simulato'} (${esc(formatDate(latestPoll.date))}): tua candidatura ${pct(playerPoll.share)} ±${latestPoll.margin.toFixed(1).replace('.',',')} · ${num(latestPoll.sample)} interviste${latestPoll.institutes>1?` in ${latestPoll.institutes} istituti`:''}. Sono le stesse rilevazioni dell’Osservatorio.`:'Nessun sondaggio di campagna disponibile.';
    return card({ kicker: campaign.status === 'active' ? 'CORSA IN TEMPO REALE · CONSENSO SIMULATO' : 'CLASSIFICA FINALE · SIMULAZIONE', title: 'Chi è in corsa', body: `${table([['pos', 'Pos.'], ['name', 'Candidatura'], ['share', 'Consenso', 'num'], ['action', 'Ultima mossa']], rows)}${chart ? `<div class="eh-chart">${chart}</div>` : ''}<p class="sx-note">La tabella e il grafico mostrano la base di consenso; il sondaggio è una stima rumorosa della stessa base. ${pollNote} Le persone reali mostrano solo dati verificati, i numeri sono simulati.</p><p class="sx-note" data-campaign-scope>${esc(campaignScope(campaign).poll)}</p>` });
  }
  const poll = state.world?.polls?.at(-1);
  if (!poll) return card({ kicker: 'SONDAGGI', title: 'Nessun sondaggio', body: '<p class="sx-note">I sondaggi si aggiornano ogni settimana.</p>' });
  const rows = [...poll.results].sort((a, b) => b.share - a.share).slice(0, 10).map((row, index) => {
    const force = state.world.parties.find(item => item.id === row.partyId);
    return { _class: force?.isPlayer ? 'is-player' : '', pos: `${index + 1}ª`, name: `<strong>${esc(force?.label ?? row.partyId)}</strong>`, share: `<span class="eh-share"><b>${pct(row.share)}</b>${bar(row.share * 3, force?.isPlayer ? 'good' : '')}</span>`, delta: `<span class="tone-${toneOf(row.delta)}">${signed(row.delta)}</span>` };
  });
  return card({ kicker: `SONDAGGIO · ${poll.source === 'real' ? 'DATO REALE' : 'SIMULATO'} · ${esc(formatDate(poll.date ?? state.clock.currentDate))}`, title: 'Le forze nazionali', body: `${table([['pos', 'Pos.'], ['name', 'Forza'], ['share', 'Consenso', 'num'], ['delta', 'Variazione', 'num']], rows)}<p class="sx-note">Gli avversari diretti si conoscono all’avvio della campagna.</p><button class="text-link" data-nav="sondaggi">Tutti i sondaggi ${arrow}</button>` });
}

function history(state) {
  const entries = [...(state.career.electionHistory ?? [])].reverse();
  const rows = entries.map(item => ({ date: esc(formatDate(item.date)), type: esc(item.electionLabel ?? item.electionType), share: pct(item.percent), position: item.position ? `${item.position}ª` : '—', outcome: `${badge(item.outcomeLabel ?? (item.personalMandate ? 'Mandato' : 'Nessun mandato'), item.personalMandate ? 'good' : 'bad')}`, expectation: item.expectation === 'sopra' ? '<span class="tone-good">sopra</span>' : item.expectation === 'sotto' ? '<span class="tone-bad">sotto</span>' : item.expectation ? 'in linea' : '—', seats: num(item.seats, 0) }));
  const wins = entries.filter(item => item.personalMandate).length;
  const outcomes = [{ label: 'Con mandato', value: wins, color: '#6FAE8A' }, { label: 'Senza mandato', value: entries.length - wins, color: '#B86F52' }];
  const shares = [...entries].reverse().map(item => Number(item.percent)).filter(Number.isFinite);
  const trend = shares.length > 1 ? lineChart({ series: [{ label: 'Quota ottenuta', color: SERIES[1], values: shares, emphasis: true }], labels: [...entries].reverse().map(item => String(item.date ?? '').slice(0, 4)), unit: '%', height: 150, ariaLabel: 'Quota ottenuta nelle elezioni' }) : '';
  const charts = entries.length ? `<div class="pp-cols pp-history-top"><div>${card({ kicker: 'ESITI', title: 'Mandati ottenuti', body: donut(outcomes, { size: 150, thickness: 20, label: 'Elezioni con e senza mandato', center: { value: String(entries.length), label: entries.length === 1 ? 'elezione' : 'elezioni' }, unit: '' }) })}</div><div>${card({ kicker: 'ANDAMENTO · SIMULAZIONE', title: 'La tua quota nel tempo', body: trend || '<p class="quiet-copy">Il grafico compare dalla seconda elezione.</p>' })}</div></div>` : '';
  return charts + card({ kicker: 'STORICO ELETTORALE · SIMULAZIONE', title: `${entries.length} ${entries.length === 1 ? 'elezione' : 'elezioni'} · ${wins} con mandato`, body: table([['date', 'Data'], ['type', 'Elezione'], ['share', '%', 'num'], ['position', 'Pos.', 'num'], ['outcome', 'Esito'], ['expectation', 'Attese'], ['seats', 'Seggi lista', 'num']], rows, { empty: 'Nessuna elezione ancora disputata.' }) });
}

// Where the State does not hold free elections the page is another page: no calendar, no candidacy and no campaign of the classic game. It says how (and if) the country votes, shows the
// consultations of the regime and keeps the history of what was annulled when the form changed.
function regimeVotes(state, mode) {
  const form = formOf(state), label = FORMS[form]?.label ?? form, regime = state.regime, week = state.game.week.index;
  const ballot = regime.ballot ? { ...regime.ballot, stage: ballotStage(regime.ballot, week), weeksLeft: Math.max(0, regime.ballot.week - week) } : null;
  const gone = [...(state.game.suspendedElections ?? [])].reverse().slice(0, 8);
  const controlled = mode === 'controllate';
  const last = regime.ballots?.[0] ?? null;
  return `<div class="elections-hub" data-electoral-mode="${esc(mode)}">${sectionHero({ kicker: `${label.toUpperCase()} · SIMULAZIONE`, icon: 'ballot', title: controlled ? 'Consultazioni del regime' : 'In questo ordinamento non si vota', lead: controlled ? 'Il regime convoca il voto, decide chi può presentarsi e come si contano le schede: non sono elezioni democratiche, ma possono andare storte.' : 'Nessuna candidatura, nessuna campagna: il potere si conquista a corte, nell’apparato, nelle piazze o con una transizione. Le elezioni torneranno se la forma di Stato cambierà.', actions: `<button class="primary-button" data-nav="regime">Vai al Regime ${arrow}</button>`, kpis: controlled ? [{ label: 'Prossima consultazione', value: `${ballot?.weeksLeft ?? 0} settimane` }, { label: 'Ultimo risultato del regime', value: last ? pct(last.regime) : '—', note: last ? `affluenza ${pct(last.turnout)}` : 'nessuna consultazione ancora' }, { label: 'Opposizione', value: ballot?.admitted === true ? 'Ammessa' : ballot?.admitted === false ? 'Esclusa' : 'Da decidere' }] : [] })}
    <div class="sx-body">${controlled ? card({ kicker: 'CONSULTAZIONE', title: 'A che punto siamo', body: ballotPanel({ ballot, ballots: regime.ballots ?? [], assembly: regime.assembly ?? null }) }) : ''}${gone.length ? card({ kicker: 'STORIA DEL VOTO', title: 'Elezioni annullate', body: `<ul class="rg-log">${gone.map(item => `<li><time>${esc(formatDate(item.electionDate))}</time><span>${esc(item.label)} <em>annullate: ${esc(item.reason)}</em></span></li>`).join('')}</ul>` }) : ''}${(state.career.electionHistory ?? []).length ? history(state) : ''}</div></div>`;
}
export function renderElectionsHub(state, { parties = [], logoFor = () => null, tab = null, national = null, geography = null, nationalView = null, nationalMap = null, campaignPicks = {}, program = null, presidency = null, polls = {}, races = {}, filters = {} } = {}) {
  if (!state.game) return empty('Crea prima un politico per entrare nella centrale elettorale.', '<button class="primary-button" data-action="new-career">Crea il politico</button>');
  const mode = electoralModeOf(formOf(state));
  if (mode !== 'libere') return regimeVotes(state, mode);
  // no President to elect under a Crown: the tab of the Quirinale is not offered
  const tabs = ELECTION_TABS.filter(([id]) => id !== 'quirinale' || formHasPresident(formOf(state))), active = tabs.some(([id]) => id === tab) ? tab : defaultElectionTab(state);
  const summary = state.campaign?.status === 'active' ? campaignSummary(state.campaign) : null;
  const formation = state.national?.formation;
  const counts = { quirinale: state.presidency?.election || state.presidency?.incumbent?.kind === 'giocatore' ? '●' : '', campagna: state.campaign?.status === 'active' ? '●' : '', nazionali: state.national?.campaign || (formation && !['completata', 'fallita'].includes(formation.phase)) ? '●' : '', storico: (state.career.electionHistory ?? []).length || '' };
  let body = '';
  if (active === 'panoramica') body = `<div class="sx-grid two eh-overview">${card({ kicker: 'CALENDARIO ELETTORALE', title: 'Quando si vota', body: calendar(state) })}<div class="eh-side">${card({ kicker: 'PREPARAZIONE', title: 'Quanto sei pronto', body: readiness(state) })}${card({ kicker: 'CONTESTO POLITICO', title: 'Il clima del voto', body: context(state) })}</div></div>${foldPanel({ id: 'elezioni-regole', icon: 'scales', title: 'Come si assegnano i seggi', summary: 'Le regole di ogni voto, con le fonti', open: 'closed', className: 'eh-rules-fold', body: rules(state) })}`;
  else if (active === 'candidatura') body = candidacy(state, { races: { races: state.races?.items ?? [], archive: state.races?.archive ?? [], raceOptions: races.raceOptions } });
  else if (active === 'campagna') body = `<div class="eh-campaign">${rewardOffer('preparazione', 'elezioni', state.game)}${renderCampaignPage(state, parties, logoFor, campaignPicks)}</div>`;
  else if (active === 'programma') body = renderProgram(state, program ?? { promises: [], accord: [], partyAreas: [], credibility: { score: 68, live: 0, kept: 0, broken: 0, cost: 0, room: 20, notes: [] }, suggestion: [], campaign: null }, filters);
  else if (active === 'avversari') body = renderCampaignObservatory(state, polls);
  else if (active === 'risultati') body = renderElectionReport(state.career.lastElectionReport, { place: mandatePlace(state, state.career.lastElectionReport) });
  else if (active === 'quirinale') body = presidency ? `<p class="sx-note quirinale-pointer">Il Quirinale ha una sezione propria: <button type="button" class="text-link" data-nav="quirinale">Istituzioni → Quirinale</button>. Qui resta la scheda dell’elezione del Presidente, con i suoi passaggi.</p>${renderQuirinale(state, presidency())}` : empty('Il Quirinale si apre con i dati della partita.');
  else if (active === 'nazionali') body = national ? renderNationalView(state, national(), { geography, view: nationalView, map: nationalMap, logoFor, parties }) : empty('Il ciclo nazionale si apre con i dati della partita: calendario, coalizioni e proiezione dei seggi.');
  else body = history(state);
  return `<div class="elections-hub">${hero(state, summary, active)}${renderActionFirst(state, 'elezioni')}${sectionTabs('elezioni', tabs.map(([id, label]) => [id, label, counts[id]]), active)}<div class="sx-body" role="tabpanel">${body}</div></div>`;
}
