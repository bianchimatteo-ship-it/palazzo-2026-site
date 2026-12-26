import { renderIndependentPath } from './independent-view.js?v=20261226-3';
import { FORMS, homePlaceOf, partyRoleBlock, electoralModeOf, formAllows, formOf, isScenarioStart, modeProfile, positionOf } from '../core/game-modes.js?v=20261226-3';
import { renderConsequencesSummary } from './civic-view.js?v=20261226-3';
import { regimeView as regimeViewOf } from '../core/regime-engine.js?v=20261226-3';
import { renderPowerHome } from './power-home.js?v=20261226-3';
import { ringRow, ringTone } from './rings.js?v=20261226-3';
import { invitedShows } from '../core/scene-engine.js?v=20261226-3';
import { voteCatalog } from '../core/vote-engine.js?v=20261226-3';
import { openVotesOf } from '../core/lawmaking-engine.js?v=20261226-3';
import { floorBand } from './floor-view.js?v=20261226-3';
import { endedHeadline } from './hall-view.js?v=20261226-3';
import { activityFor, activityForMyRole, activityProblem, activityRelevant, CANDIDACY_RULES, costProblem, describeChoice, describeEffects, nextPartyRank, objectiveProgress, partyAdvancementOdds, situation, upcomingElections } from '../core/career-engine.js?v=20261226-3';
import { playerRoles } from '../core/roles.js?v=20261226-3';
import { activeMinisters, CHAMBERS, parliamentGroupFacts } from '../core/parliament-engine.js?v=20261226-3';
import { ACTIVITY_CATEGORIES, COMMUNICATION_STYLES, CURRENT_AREAS, currentObjectiveLabel, PARTY_INVESTMENTS, PARTY_LINES, PARTY_RANKS, STAT_LABELS, WEEKLY_ACTIVITIES } from '../data/simulation/career-rules.js?v=20261226-3';
import { AREA_BY_ID, AREA_GROUPS, POLICY_AREAS } from '../data/simulation/policy-rules.js?v=20261226-3';
import { memoryBalance, MEMORY_KINDS } from '../core/career-engine.js?v=20261226-3';
import { careerLevelLabel } from '../data/regions.js?v=20261226-3';
import { advanceDays, formatDate } from '../core/time.js?v=20261226-3';
import { renderBarometerPanel } from './polls-mode.js?v=20261226-3';
import { PRESIDENT_ACTIVITIES } from '../data/simulation/presidency-rules.js?v=20261226-3';
import { politicalCrisis } from '../core/presidency-engine.js?v=20261226-3';
import { candidacyAccess } from './campaign-mode.js?v=20261226-3';
import { foldTools, phoneFold } from './sections-kit.js?v=20261226-3';
import { artTile, CATEGORY_VISUALS, EVENT_ICONS, glyph, officeIcon, resText } from './visuals.js?v=20261226-3';
import { ITALIAN_REGIONS } from '../data/regions.js?v=20261226-3';
import { societyMood } from '../core/society-engine.js?v=20261226-3';
import { financeOutlook } from '../core/finance-engine.js?v=20261226-3';
import { isPartyLeader, organOf } from '../core/organization-engine.js?v=20261226-3';
import { renderCountryCard, renderTerritoryCard } from './society-mode.js?v=20261226-3';
import { activeInstitutions, institutionLabel } from './local-mode.js?v=20261226-3';
import { renderFinanceCard } from './finance-mode.js?v=20261226-3';
import { renderStaffBand } from './staff-view.js?v=20261226-3';
import { planAddButton } from './plan-view.js?v=20261226-3';
import { renderContactsPanel, renderPartyCard } from './organization-mode.js?v=20261226-3';
import { stateBadge, statusChip } from './charts.js?v=20261226-3';
import { articleHtml, newsMedia, noticesHtml, renderNewsroomTabs } from './news-view.js?v=20261226-3';
import { relevantArticles } from '../core/news-engine.js?v=20261226-3';
import { identityMark, kindChip } from './party-identity.js?v=20261226-3';
import { illustration } from './illustrations.js?v=20261226-3';
import { SEGMENTS } from '../data/simulation/society-rules.js?v=20261226-3';
import { avatarOf } from '../core/avatar.js?v=20261226-3';
import { avatarSvg, playerPortrait } from './avatar-svg.js?v=20261226-3';
import { candidacyCards, candidacyItems } from './candidacy-cards.js?v=20261226-3';
import { regionPriorities } from '../core/society-engine.js?v=20261226-3';
import { fundsOffer } from './funds-ad.js?v=20261226-3';

const weeks = count => `${count} ${count === 1 ? 'settimana' : 'settimane'}`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (value, digits = 1) => Number(value ?? 0).toLocaleString('it-IT', { maximumFractionDigits: digits });
const euro = value => `${Number(value ?? 0).toLocaleString('it-IT', { maximumFractionDigits: 0 })} €`;
const signed = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${num(Math.abs(value))}`;
const shortDate = date => formatDate(date, { day: 'numeric', month: 'short' });
const arrow = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const weeksUntil = (from, to) => Math.max(0, Math.ceil((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 604800000));
const STAT_ORDER = ['popularity', 'reputation', 'notoriety', 'influence', 'experience'];

export function gameContext(state) {
  const player = state.dataset.politicians.find(item => item.id === state.career.playerId) ?? null;
  const stats = Object.fromEntries(state.dataset.statistics.filter(item => item.subjectId === player?.id).map(item => [item.metric, item.value]));
  const units = Object.fromEntries(state.dataset.statistics.filter(item => item.subjectId === player?.id).map(item => [item.metric, item.unit]));
  const ctx = { game: state.game, stats, parliament: state.parliament };
  const env = { career: state.career, regime: state.regime ?? null, offices: state.dataset.offices, campaign: state.campaign, player, currentDate: state.clock.currentDate, institutions: state.local?.institutions ?? [], presidency: state.presidency?.incumbent ? { kind: state.presidency.incumbent.kind, credit: state.presidency.incumbent.credit ?? 0 } : null };
  return { player, stats, units, ctx, env, sit: situation(ctx, env) };
}
function costChips(cost = {}) {
  const chip = (icon, text, label) => `<span title="${esc(label)}"><i aria-hidden="true">${glyph(icon, 13)}</i>${esc(text)}</span>`;
  const chips = [];
  if (cost.ap) chips.push(chip('clock', `${cost.ap} ${cost.ap === 1 ? 'giorno' : 'giorni'}`, 'Giorni della settimana'));
  if (cost.funds) chips.push(chip('res:funds', euro(cost.funds), 'Fondi'));
  if (cost.capital) chips.push(chip('res:capital', `${cost.capital} cap.`, 'Capitale politico'));
  if (cost.treasury) chips.push(chip('res:treasury', `${euro(cost.treasury)} dal partito`, 'Dalla cassa del partito'));
  return chips.length ? chips.join('') : '<span class="is-free">Gratuita</span>';
}
function meter(value, tone = '') {
  return `<b class="hq-bar ${tone}"><i style="width:${Math.max(0, Math.min(100, Number(value) || 0))}%"></i></b>`;
}

// ---------- Home: the command centre ----------
// Who the player is, as a compact identity: avatar and party logo, name, office, territory and status.
// The councils (and the European Parliament) where the player holds a seat: one tap from the Home.
const institutionLinks = state => { const active = activeInstitutions(state); return active.length ? `<p class="hq-institutions">${active.map(inst => `<button class="text-link" data-nav="territori" data-scroll="istituzione-${esc(inst.id)}">${glyph(inst.kind === 'europa' ? 'globe' : inst.kind === 'regione' || inst.kind === 'provincia' ? 'map' : 'town', 14)} ${esc(institutionLabel(inst, active))} →</button>`).join('')}</p>` : ''; };
function identity(state, gc, options) {
  const { player, stats } = gc;
  const game = state.game;
  const roleOffice = state.dataset.offices.find(item => item.id === player?.roleId);
  // an office that ended with nothing open after it (a resignation, a plain member) is no office: «Nessun incarico»
  const office = roleOffice?.endDate && !state.dataset.offices.some(item => item.politicianId === player?.id && !item.endDate && item.level !== 'partito') && state.game?.status !== 'ended' ? null : roleOffice;
  const position = positionOf(state);
  const territory = isScenarioStart(state.career) ? homePlaceOf(state.career) : state.dataset.territories.find(item => item.id === player?.territoryId)?.name ?? player?.region ?? 'Italia';
  const status = game.flags?.comebackFrom ? ['Traversata nel deserto', 'danger'] : (stats.reputation ?? 50) < 20 || (game.party && game.party.support < 25) ? ['Carriera in pericolo', 'danger'] : ['Carriera attiva', 'ok'];
  // What each chip speaks of, with the glyph of its kind: the party (in the colour of the career), the parliamentary group, the institution. The party is the one of the game, with its
  // logo or its mark; an independent has the neutral one.
  const mine = options.identity ?? null;
  const partyLabel = game.party ? `${options.partyName || game.party.label || 'Partito'} · ${game.party.rankTitle}${game.party.org ? ` · ${organOf(game.party).label}` : ''}` : 'Indipendente';
  const seat = state.parliament?.player;
  const group = seat ? state.parliament.chambers?.[seat.chamber]?.groups.find(item => item.groupId === seat.groupId) : null;
  // Three groups, in the order of what matters: the party (or «Indipendente»), then the career (path, difficulty, status), then the group and the institution. On a computer they run on as
  // one row of chips, as they always did; on a phone each group has its own row.
  const partyChip = !game.party && isScenarioStart(state.career) ? kindChip('scenario', position ?? modeProfile(state.career).label) : kindChip(game.party ? 'partito' : 'indipendente', partyLabel);
  const linkChips = [group ? kindChip('gruppo', group.officialName) : '', seat ? kindChip('istituzione', CHAMBERS[seat.chamber].label) : ''].filter(Boolean).join('');
  const logo = options.partyLogo ? `<img class="hero-party-logo" src="${esc(options.partyLogo)}" alt="${esc(`Logo di ${options.partyName ?? 'partito'}`)}" />` : (mine?.kind === 'partito' ? identityMark(mine, 'lg') : '');
  return `<div class="hq-identity"><span class="section-kicker">IL TUO POLITICO · SETTIMANA ${game.week.index}</span><div class="hq-identity-row"><div class="hero-avatar has-avatar">${player ? playerPortrait(player, { size: 64, label: '' }) : 'P'}</div>${logo}<div><h1>${player ? esc(player.displayName) : 'Nessun politico'}</h1><p class="hq-role">${office ? `<span class="hq-office">${glyph(officeIcon(office), 15)}</span>${esc(office.endDate ? `${office.title} · concluso` : office.title)}` : position ? `<span class="hq-office">${glyph('crown', 15)}</span>${esc(position)}` : 'Nessun incarico'} <span>·</span> ${esc(territory)}</p><div class="hq-chips"><div class="hq-chip-group hq-chip-party">${partyChip}</div><div class="hq-chip-group hq-chip-career"><span>${esc(position ? modeProfile(state.career).label : office || state.career.startedWithoutOffice === false ? (careerLevelLabel(state.career.currentLevel ?? state.career.initialLevel) ?? 'Percorso') : 'Percorso senza incarico')}</span><span title="Difficoltà scelta all’inizio">Difficoltà: ${esc(({ facile: 'Facile', normale: 'Normale', difficile: 'Difficile' })[game.difficulty] ?? 'Normale')}</span><span class="hq-status ${status[1]}">${status[0]}</span></div>${linkChips ? `<div class="hq-chip-group hq-chip-links">${linkChips}</div>` : ''}</div>${institutionLinks(state)}</div></div></div>`;
}
// The personal indicators, with their change this week.
function statMeters(state, gc) {
  const { stats } = gc;
  const game = state.game;
  const deltas = game.lastReport?.deltas ?? {};
  const live = Object.fromEntries(Object.keys(STAT_LABELS).map(metric => [metric, (stats[metric] ?? 0) - (game.weekStartStats?.[metric] ?? stats[metric] ?? 0)]));
  const delta = metric => live[metric] || deltas[metric] || 0;
  return `<div class="hq-meters">${STAT_ORDER.map(metric => `<div class="hq-meter"><span>${STAT_LABELS[metric]}</span><strong>${num(stats[metric] ?? 0)}</strong>${meter(stats[metric])}<em class="${delta(metric) > 0 ? 'up' : delta(metric) < 0 ? 'down' : ''}">${delta(metric) ? `${signed(delta(metric))} in settimana` : 'stabile'}</em></div>`).join('')}</div>`;
}
// The consensus shown on the Home: the player's own, or the party's when the career only tracks that one.
function consensusOf(state, gc) {
  const { player, stats, units } = gc;
  const game = state.game;
  const partyConsensus = !('consensus' in stats) ? state.dataset.statistics.find(item => item.metric === 'consensus' && item.subjectId === (player?.partyId ?? state.career.partyId)) : null;
  const change = (stats.consensus ?? 0) - (game.weekStartStats?.consensus ?? stats.consensus ?? 0) || game.lastReport?.deltas?.consensus || 0;
  return { value: partyConsensus?.value ?? stats.consensus ?? 0, unit: partyConsensus?.unit ?? units.consensus, note: partyConsensus ? 'consenso del partito' : change ? `${signed(change)} questa settimana` : 'stabile questa settimana' };
}
// the day of the week a decision falls on
const dayLabel = (item, game) => Number.isInteger(item.day) && game.week?.startedAt ? new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'short' }).format(new Date(`${advanceDays(game.week.startedAt, item.day)}T12:00:00`)) : '';
// The main action of the moment: the one thing to do first, with the reason, and closing the week always at hand.
function mainAction(state) {
  const game = state.game;
  const advance = primary => `<button class="${primary ? 'primary-button' : 'secondary-button'} hq-close-week" data-action="advance" ${game.status === 'ended' ? 'disabled' : ''}>${state.campaign?.status === 'active' ? 'Avanza la campagna' : 'Chiudi la settimana'} ${arrow}</button>`;
  const button = (attrs, label) => `<button class="primary-button" ${attrs}>${label} ${arrow}</button>`;
  const urgent = game.inbox.filter(item => ['urgente', 'situazione'].includes(item.kind));
  const open = upcomingElections(game).find(item => item.status === 'open');
  let next;
  if (game.status === 'ended') next = endedHeadline(state) ?? ['CARRIERA CONCLUSA', 'La partita è ferma', 'Dal menu principale puoi caricare un salvataggio o iniziare una nuova carriera.', ''];
  else if (state.campaign?.status === 'active') next = ['CAMPAGNA IN CORSO', state.campaign.electionLabel ?? 'Campagna elettorale', 'Ogni giorno di campagna conta: attività, alleanze ed eventi si decidono nella centrale elettorale.', button('data-nav="elezioni"', 'Vai alla campagna')];
  else if (urgent.length) next = ['DA DECIDERE SUBITO', urgent[0].title, urgent.length > 1 ? `${urgent.length === 2 ? 'Un’altra decisione urgente' : `E altre ${urgent.length - 1} decisioni urgenti`}: se non scegli entro fine settimana si applica la scelta più passiva.` : 'Se non scegli entro fine settimana si applica la scelta più passiva.', button('data-scroll="hq-inbox"', 'Decidi ora')];
  else if (open) next = ['CANDIDATURE APERTE', open.label, `La finestra si chiude il ${shortDate(open.windowClosesAt)}: fondi, preparazione e sostegno del partito entrano nella campagna.`, button('data-nav="elezioni"', 'Candidati')];
  else if (game.inbox.length) next = ['DECISIONI DELLA SETTIMANA', `${game.inbox.length} ${game.inbox.length === 1 ? 'decisione' : 'decisioni'} da prendere`, 'Ogni scelta ha costi ed effetti diversi; senza scelta vale quella indicata sotto ciascuna.', button('data-scroll="hq-inbox"', 'Rivedi le decisioni')];
  else if (game.week.ap > 0) next = ['GIORNI DA USARE', `Hai ancora ${game.week.ap} ${game.week.ap === 1 ? 'giorno' : 'giorni'} questa settimana`, 'Territorio, media, partito e Parlamento: ogni attività costa giorni e fondi e muove i tuoi numeri.', button('data-scroll="hq-planner"', 'Pianifica la settimana')];
  else next = ['SETTIMANA COMPLETA', 'Hai usato tutti i giorni', 'Chiudi la settimana per vedere cosa è cambiato: sondaggi, eventi e conseguenze arrivano con la nuova settimana.', ''];
  const [kicker, title, why, primary] = next;
  // what waits, by name (on a computer: on a phone the decisions themselves come right below)
  const waiting = game.status === 'ended' || state.campaign?.status === 'active' ? [] : game.inbox.filter(item => item.title !== title).slice(0, 3);
  return `<div class="hqc-action">${seatFigure(state)}<span class="section-kicker">${glyph('target', 14)} ${esc(kicker)}</span><strong>${esc(title)}</strong><p>${esc(why)}</p>${waiting.length ? `<ul class="hqc-waiting">${waiting.map(item => `<li>${glyph(EVENT_ICONS[item.templateId] ?? CATEGORY_VISUALS[item.category]?.icon ?? 'star', 15)}<span>${esc(item.title)}</span>${dayLabel(item, game) ? `<em>${esc(dayLabel(item, game))}</em>` : ''}</li>`).join('')}</ul>` : ''}<div class="hqc-action-buttons">${primary}${game.status === 'ended' ? '' : advance(!primary)}</div></div>`;
}
// The building the career works in, by the highest office held today: the Quirinale, Palazzo Chigi, the Chamber, Strasbourg, the Region, the Province; the town hall of the own comune for everybody else.
export function seatOf(state) {
  const seat = state.parliament?.player, active = activeInstitutions(state), of = kind => active.find(inst => inst.kind === kind);
  if (state.game?.flags?.president) return ['quirinale', 'Palazzo del Quirinale'];
  if (state.parliament?.government?.primeMinister === 'player' && ['active', 'crisis', 'caretaker'].includes(state.parliament.government.status)) return ['governo', 'Palazzo Chigi'];
  if (seat) return seat.chamber === 'senato' ? ['senato', 'Palazzo Madama'] : ['camera', 'Palazzo Montecitorio'];
  const [kind, inst] = ['europa', 'regione', 'provincia', 'comune'].map(item => [item, of(item)]).find(([, item]) => item) ?? ['comune', null];
  return [kind, inst ? institutionLabel(inst, active) : state.game?.place?.municipality ?? ''];
}
const seatFigure = state => { const label = seatOf(state)[1]; return label ? `<span class="hqc-place">${glyph('town', 15)}<span>${esc(label)}</span></span>` : ''; };
// 1. Where you are: the politician, the country this week and the main action.
function commandHeader(state, gc, options) {
  return `<section class="hqc-head" aria-label="La tua situazione">
    <div class="hqc-who">${identity(state, gc, options)}${situationBar(state)}</div>
    ${mainAction(state)}
  </section>`;
}
// 2. The resources of the week, at a glance: days, funds, political capital and consensus (the preparation for the next vote is with the elections).
function resourcesBar(state, gc) {
  const game = state.game;
  const dots = Array.from({ length: game.week.maxAp }, (_, index) => `<i class="${index < game.week.ap ? 'on' : ''}"></i>`).join('');
  const outlook = game.finance ? financeOutlook(game) : null;
  const consensus = consensusOf(state, gc);
  const tile = (label, value, note, extra = '', page = '') => `<div class="hqc-resource">${page ? `<button class="hqc-resource-link" data-nav="${page}" aria-label="Apri ${esc(label.toLowerCase())}">` : '<div class="hqc-resource-link">'}<small>${resText(label, 15)}</small><strong>${value}</strong>${extra}<em>${note}</em>${page ? '</button>' : '</div>'}</div>`;
  return `<section class="hqc-resources" aria-label="Risorse della settimana">
    ${tile('Giorni disponibili', `${game.week.ap}<i>/${game.week.maxAp}</i>`, 'le attività impegnative ne usano', `<span class="hq-dots" aria-label="${game.week.ap} giorni su ${game.week.maxAp}">${dots}</span>`, 'calendario')}
    ${tile('Fondi', euro(game.resources.funds), outlook ? `<b class="${outlook.net < 0 ? 'down' : 'up'}">${outlook.net >= 0 ? '+' : '−'}${euro(Math.abs(outlook.net))}/sett.</b>` : 'per attività e campagne', '', 'finanze')}
    ${tile('Capitale politico', `${num(game.resources.politicalCapital, 0)}<i>/100</i>`, 'per trattative, incarichi e decisioni', meter(game.resources.politicalCapital, 'gold'), 'carriera')}
    ${tile('Consenso', `${num(consensus.value)}${consensus.unit === '%' ? '%' : ''}`, esc(consensus.note), '', 'sondaggi')}
  </section>`;
}
// A block of the Home with its heading: what it is and, in one line, what the player can do there.
function band(kicker, title, lead, body, { id = '', className = '', extra = '' } = {}) {
  return `<section class="hqc-band ${className}" ${id ? `id="${id}"` : ''}><header class="hqc-band-head"><div><span class="section-kicker">${esc(kicker)}</span><h2>${esc(title)}</h2>${lead ? `<p>${esc(lead)}</p>` : ''}</div>${extra}</header>${body}</section>`;
}
// On phones the longest lists show their first items; “Mostra tutte” opens the rest (the choice is remembered).
// Computers always show everything. fold: the list's opening tag gets the classes, the button follows the list.
function folded(html, listClass, key, count, limit, noun, expanded = {}) {
  if (count <= limit) return html;
  const open = Boolean(expanded[key]);
  return html.replace(`class="${listClass}"`, `class="${listClass} hqc-fold fold-${limit}${open ? '' : ' is-folded'}"`) + `<button type="button" class="hqc-more" data-home-expand="${esc(key)}" aria-expanded="${open}">${open ? 'Mostra meno' : `Mostra ${noun} (${count})`}</button>`;
}
// On a phone the secondary blocks of the Home are panels that open and close (the same <details data-remember> the drawers use: the choice is kept by the interface and survives every
// redraw); on a computer they are the blocks they always were, whole and open, with no control to hide them. `html` is the block as it is drawn for a computer: one markup, never two copies.
function homeFold(id, { kicker, title, icon, summary = '', start = 'closed' }, html, { className = '' } = {}) {
  if (!html) return '';
  return `<section class="hqc-foldwrap ${className}"><details class="hqc-fold-band" data-remember="home-fold-${esc(id)}" data-fold-responsive data-fold-start="${start === 'open' ? 'open' : 'closed'}"><summary class="hqc-fold-head" aria-expanded="${start === 'open'}"><span class="fold-icon">${glyph(icon, 18)}</span><span class="fold-title"><span class="section-kicker">${esc(kicker)}</span><strong>${esc(title)}</strong>${summary ? `<small>${esc(summary)}</small>` : ''}</span><span class="fold-chevron" aria-hidden="true"></span></summary><div class="hqc-fold-inner">${html}</div></details></section>`;
}
// 2b. The staff's priorities, right under the resources: the few things that matter most this week, with the place to act.
function prioritiesBand(state, gc, expanded) {
  const priorities = briefing(state, gc, { bare: true });
  const count = (priorities.match(/class="briefing-item /g) ?? []).length;
  return band('PRIORITÀ DELLO STAFF', 'Cosa conta di più', 'Le questioni più urgenti della settimana, in ordine di importanza, con il posto dove agire.', priorities ? folded(priorities, 'briefing-grid', 'priorita', count, 2, 'tutte le priorità', expanded) : '<p class="quiet-copy">Nessuna emergenza: puoi dedicare la settimana a costruire consenso e rapporti.</p>', { className: 'hqc-priorities' });
}
// 2c. For the Prime Minister: the themes in crisis of the country, the national ones first and then the regions that suffer most, each with where to act (the Government page).
function crisisTopicsBand(state) {
  if (state.parliament?.government?.primeMinister !== 'player' || !['active', 'crisis'].includes(state.parliament.government.status)) return '';
  const issues = (state.society?.issues ?? []).slice(0, 12);
  const byTopic = new Map();
  for (const issue of issues) { const row = byTopic.get(issue.topic) ?? { topic: issue.topic, severity: 0, national: false, regions: [] }; row.severity = Math.max(row.severity, issue.severity); if (issue.scope === 'nazionale') row.national = true; else if (issue.region && !row.regions.includes(issue.region)) row.regions.push(issue.region); byTopic.set(issue.topic, row); }
  const rows = [...byTopic.values()].sort((a, b) => b.severity - a.severity).slice(0, 5);
  const body = rows.length ? `<ul class="crisis-topics" data-crisis-topics>${rows.map(row => `<li data-crisis-topic="${esc(row.topic)}"><strong>${esc(row.topic)}</strong> <small>${row.national ? 'problema nazionale' : `in ${row.regions.slice(0, 3).map(esc).join(', ')}${row.regions.length > 3 ? ` e in altre ${row.regions.length - 3} Regioni` : ''}`} · gravità ${row.severity}</small></li>`).join('')}</ul><a class="secondary-button compact" href="#governo">Vai al Governo</a>` : '<p class="quiet-copy">Nessun tema in crisi: i principali indicatori del Paese sono sopra la soglia di allarme.</p>';
  return band('PRESIDENTE DEL CONSIGLIO', 'Temi in crisi nel Paese', 'I problemi più gravi che ti chiedono una risposta: quelli nazionali e le Regioni che soffrono di più.', body, { id: 'crisis-topics' });
}
// 3. What to do, side by side: the decisions of the week and the activities that use the days that are left (the same planner that was a folded detail).
function decisionsBand(state, expanded) {
  const game = state.game;
  return band('DECISIONI DELLA SETTIMANA', 'Da decidere', 'Ogni scelta mostra costo ed effetti; entro fine settimana, senza scelta, si applica quella indicata.', folded(renderInbox(state), 'hq-inbox-list', 'decisioni', game.inbox.length, 2, 'tutte le decisioni', expanded), { id: 'hq-inbox', className: 'hqc-decisions', extra: `<span class="hq-count" title="Decisioni in attesa">${game.inbox.length}</span>` });
}
// The situation of the player, worked out once for a drawing (gc is made anew for every drawing) and shared by every activity that asks whether it is available.
const sitOf = gc => (gc.sit ??= situation(gc.ctx, gc.env));
function activitiesBand(state, gc) {
  const game = state.game;
  const available = game.flags?.president ? PRESIDENT_ACTIVITIES.length : WEEKLY_ACTIVITIES.filter(activity => !activityProblem(gc.ctx, gc.env, activity, sitOf(gc))).length;
  return band('ATTIVITÀ DELLA SETTIMANA', 'Come usi i giorni', 'Territorio, media, partito, Parlamento: le attività impegnative costano giorni, fondi o capitale, quelle leggere sono gratuite una volta a settimana. Ognuna ha effetti che restano e un rischio dichiarato.', planner(state, gc, { openLimit: 1 }), { id: 'hq-planner', className: 'hqc-activities', extra: `<span class="hq-count" title="Giorni e attività disponibili">${game.week.ap} giorni · ${available} attività</span>` });
}
// 4. What is coming: the elections in the calendar (the first is the one that matters most), deadlines, next goal.
// 2b. The deadlines: congresses, promises made, laws in the Chamber, consequences on their way (with the way to the agenda).
// 4. What is coming: the elections in the calendar (the first is the one that matters most), the next goal.
function comingParts(state, gc, expanded) {
  const game = state.game;
  const rows = [];
  const party = game.party;
  if (party?.org && !party.org.founder) rows.push(['crown', 'Congresso del partito', `tra ${weeks(Math.max(0, party.org.congress.nextWeek - game.week.index))}`, 'partito']);
  for (const promise of (game.promises ?? []).filter(item => item.status === 'open').slice(0, 2)) rows.push(['target', `Promessa: ${promise.topic} in ${promise.region}`, `verifica tra ${weeks(Math.max(0, promise.dueWeek - game.week.index))}`, 'territori']);
  for (const law of (state.parliament?.laws ?? []).filter(item => !['approved', 'rejected', 'lapsed'].includes(item.stage)).slice(0, 2)) rows.push(['law', law.title, 'iter parlamentare in corso', 'leggi']);
  const pending = (game.pending ?? []).length;
  if (pending) rows.push(['clock', `${pending} ${pending === 1 ? 'conseguenza' : 'conseguenze'} in arrivo`, 'effetti ritardati di scelte passate', '']);
  const deadlines = rows.length ? folded(`<ul class="hqc-deadlines">${rows.map(([icon, title, when, page]) => `<li>${glyph(icon, 16)}<span><strong>${esc(title)}</strong><small>${esc(when)}</small></span>${page ? `<button class="text-link" data-nav="${page}" aria-label="Apri ${esc(title)}">${arrow}</button>` : `<button class="text-link" data-scroll="hq-consequences" aria-label="Vedi le conseguenze">${arrow}</button>`}</li>`).join('')}</ul>`, 'hqc-deadlines', 'scadenze', rows.length, 2, 'tutte le scadenze', expanded) : '<p class="quiet-copy">Nessun congresso, promessa o legge in scadenza.</p>';
  const goals = objectiveProgress(gc.ctx, gc.env).filter(item => item.available);
  const done = goals.filter(item => item.done).length;
  const next = nextGoal(goals);
  const goal = `<div class="hqc-goal"><div class="hq-objective-head"><strong>${done} / ${goals.length}</strong>${meter(goals.length ? done / goals.length * 100 : 0, 'gold')}</div>${next ? goalLine(next) : '<p class="hq-next-goal"><strong>Tutti i traguardi raggiunti.</strong></p>'}<button class="text-link" data-nav="carriera" data-section-tab="carriera" data-section-tab-value="obiettivi">Tutti gli obiettivi ${arrow}</button></div>`;
  const electionsBand = band('ELEZIONI IN CALENDARIO', 'Le tue candidature', 'Dove sei candidato, dove puoi candidarti e che cosa fare adesso.', folded(candidacyCards(state), 'cc-list', 'elezioni', candidacyItems(state).length, 3, 'tutte le candidature', expanded), { className: 'hqc-elections', extra: '<button class="text-link" data-nav="elezioni">Centrale elettorale</button>' });
  const deadlineBand = band('SCADENZE', 'In arrivo', 'Congressi, promesse fatte ai cittadini, leggi in Aula e conseguenze delle scelte passate.', deadlines, { className: 'hqc-deadline-band', extra: '<button class="text-link" data-nav="calendario">Agenda</button>' });
  const goalsBand = band('TRAGUARDI', 'Obiettivi della carriera', 'Le tappe che misurano la tua crescita politica.', goal, { className: 'hqc-goals' });
  return { deadlineBand, electionsBand, goalsBand };
}
// 5. The whole picture: one card per area, a few numbers each, and the way into the section with every detail.
function summaryCard({ kicker, title, icon, color, lead, body, page, cta, more = '' }) {
  return `<article class="dash-card hqc-card" style="--dash:${color}"><header>${artTile(icon, color, 'sm')}<div><span class="section-kicker">${esc(kicker)}</span><h3>${title}</h3></div></header><p class="hqc-card-lead">${esc(lead)}</p><div class="hqc-card-body">${body}</div><footer>${page ? `<button class="secondary-button" data-nav="${page}">${esc(cta)} ${arrow}</button>` : ''}${more}</footer></article>`;
}
// The area cards, by name: the Home puts the ones that say where the player stands first (consensus, relations, offices, majority, party, resources) and the secondary ones last.
function summaryCards(state, gc) {
  const game = state.game;
  const parliament = state.parliament;
  const seat = parliament?.player;
  const government = parliament?.government;
  const governing = ['active', 'crisis'].includes(government?.status);
  const openLaws = (parliament?.laws ?? []).filter(law => !['approved', 'rejected', 'lapsed'].includes(law.stage)).length;
  const group = seat ? parliament.chambers?.[seat.chamber]?.groups.find(item => item.groupId === seat.groupId) : null;
  const facts = rows => `<dl class="hqc-facts">${rows.filter(Boolean).map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
  const parliamentBody = facts([
    ['Governo', governing ? `${government.status === 'crisis' ? 'In crisi' : 'In carica'} · stabilità ${num(government.stability ?? 50, 0)}` : government?.status === 'awaiting-confidence' ? 'In attesa della fiducia' : government?.status === 'caretaker' ? 'Affari correnti' : government?.status === 'fallen' ? 'Caduto' : 'Nessun governo'],
    ['Il tuo seggio', seat ? esc(`${CHAMBERS[seat.chamber].shortLabel} · ${group?.officialName ?? 'gruppo da scegliere'}`) : 'Non siedi in Parlamento'],
    ['Leggi in corso', String(openLaws)]
  ]);
  const poll = state.world?.polls?.at(-1);
  const mine = state.world?.parties?.find(item => item.isPlayer);
  const share = mine ? poll?.results?.find(item => item.partyId === mine.id) : null;
  const election = upcomingElections(game)[0];
  const electionsBody = facts([
    share ? ['Il tuo partito', `${num(share.share, 1)}% <b class="${share.delta >= 0 ? 'up' : 'down'}">${share.delta >= 0 ? '+' : '−'}${num(Math.abs(share.delta), 1)}</b>`] : ['Sondaggi', poll ? `${esc(poll.institute)} · ${esc(shortDate(poll.date))}` : 'Nessun sondaggio'],
    election ? ['Prossimo voto', esc(`${election.label} · ${formatDate(election.electionDate)}`)] : ['Prossimo voto', 'Nessuna elezione in calendario'],
    ['Campagna', state.campaign?.status === 'active' ? 'In corso' : 'Nessuna campagna aperta']
  ]);
  const { roles, powers } = playerRoles(state);
  const goals = objectiveProgress(gc.ctx, gc.env).filter(item => item.available);
  const careerBody = `<div class="role-chips">${roles.slice(0, 3).map(([, label]) => `<span class="role-chip">${esc(label)}</span>`).join('')}</div>${facts([['Poteri disponibili', `${powers.filter(power => power.enabled).length} su ${powers.length}`], ['Traguardi', `${goals.filter(item => item.done).length} su ${goals.length}`]])}`;
  const media = state.society?.media;
  const headline = media?.coverage?.[0];
  const mediaBody = media ? facts([['Visibilità', `${num(media.visibility, 0)}/100`], ['Tono della stampa', `${media.sentiment > 5 ? 'Favorevole' : media.sentiment < -5 ? 'Ostile' : 'Neutro'} (${signed(media.sentiment)})`], headline ? ['Ultimo titolo', esc(headline.headline)] : null]) : '<p class="quiet-copy">Nessuna copertura.</p>';
  const relations = [...game.relations].sort((a, b) => a.value - b.value).slice(0, 3);
  const relationsBody = `<div class="hq-relations">${relations.map(item => `<div class="hq-relation"><span><strong>${esc(item.label)}</strong><small>${esc(item.kind)}</small></span><b>${num(item.value, 0)}</b>${meter(item.value, item.value < 30 ? 'danger' : item.value >= 65 ? 'good' : '')}</div>`).join('')}</div>`;
  const memory = memoryBalance(game);
  const memoryBody = memory.highlights.length ? facts([['Bilancio', `<b class="${memory.net >= 0 ? 'up' : 'down'}">${memory.net >= 0 ? '+' : '−'}${num(Math.abs(memory.net), 1)}</b> ${memory.net >= 0 ? 'a tuo favore' : 'contro di te'}`], ['Ricordo più pesante', esc(memory.highlights[0].text)]]) : '<p class="quiet-copy">Ancora nessun ricordo: leggi, promesse, crisi e rotture resteranno qui per anni.</p>';
  const cards = {
    paese: summaryCard({ kicker: 'PAESE', title: 'Cittadini ed economia', icon: 'globe', color: '#3C7C95', lead: 'Umore, fiducia ed economia: cambiano con leggi, eventi e governo.', body: renderCountryCard(state), page: 'paese', cta: 'Cittadini e paese' }),
    parlamento: summaryCard({ kicker: 'PARLAMENTO E GOVERNO', title: seat ? 'La tua posizione in Aula' : 'Le Camere', icon: 'dome', color: '#8e6cf0', lead: seat ? 'Voti, leggi, trattative e fiducia al governo.' : 'Osserva gruppi, governo e leggi; con un seggio puoi votare e proporre.', body: parliamentBody, page: 'parlamento', cta: 'Apri il Parlamento', more: governing || government ? '<button class="text-link" data-nav="governo">Governo</button>' : '' }),
    partito: summaryCard({ kicker: 'PARTITO', title: game.party ? esc(game.party.label) : 'Indipendente', icon: 'flag', color: 'var(--party-accent)', lead: game.party ? 'Sostegno interno, correnti, sezioni e tesoreria.' : 'Aderisci a un partito per candidature di lista e incarichi interni.', body: renderPartyCard(state), page: 'partito', cta: 'Apri il partito' }),
    elezioni: summaryCard({ kicker: 'ELEZIONI E SONDAGGI', title: 'Voto e consenso', icon: 'ballot', color: '#D6853F', lead: 'Candidature, campagne, risultati e l’andamento dei partiti.', body: electionsBody, page: 'elezioni', cta: 'Centrale elettorale', more: '<button class="text-link" data-nav="sondaggi">Sondaggi</button>' }),
    carriera: summaryCard({ kicker: 'CARRIERA', title: 'Ruoli e traguardi', icon: 'route', color: '#C4A66A', lead: 'I tuoi incarichi, cosa ti permettono e il prossimo passo.', body: careerBody, page: 'carriera', cta: 'Apri la carriera' }),
    territorio: summaryCard({ kicker: 'TERRITORIO', title: esc(game.place.region || 'Territorio'), icon: 'map', color: '#4C8F6B', lead: 'Servizi, problemi e soddisfazione nella tua regione.', body: renderTerritoryCard(state), page: 'paese', cta: 'Apri il territorio' }),
    media: summaryCard({ kicker: 'MEDIA', title: 'Stampa e visibilità', icon: 'news', color: '#C4574A', lead: 'Come ti raccontano: pesa su reputazione e notorietà ogni settimana.', body: mediaBody, page: 'sondaggi', cta: 'Media e sondaggi', more: '<button class="text-link" data-scroll="hq-news">Notizie</button>' }),
    finanze: summaryCard({ kicker: 'FINANZE', title: 'Il tuo comitato', icon: 'res:funds', color: '#D6A54C', lead: 'Entrate, spese fisse, investimenti e fondo elettorale.', body: renderFinanceCard(state), page: 'finanze', cta: 'Apri le finanze' }),
    relazioni: summaryCard({ kicker: 'RELAZIONI', title: 'Chi conta per te', icon: 'users', color: '#2fa39a', lead: 'I rapporti più fragili: pesano su candidature, incarichi e voti.', body: relationsBody, page: '', cta: '', more: '<button class="secondary-button" data-scroll="hq-relations">Tutte le relazioni ' + arrow + '</button>' }),
    memoria: summaryCard({ kicker: 'MEMORIA POLITICA', title: 'Quello che non si dimentica', icon: 'book', color: '#9aa7a1', lead: 'Scelte che pesano ancora su elezioni, alleanze e rapporti.', body: memoryBody, page: 'carriera', cta: 'Memoria e cronologia' })
  };
  return cards;
}
// A group of area cards in the board's columns; on phones only the first ones show, “Mostra …” opens the rest (the choice is remembered).
function cardGroup(cards, { key, limit, kicker, title, lead, noun, className, expanded }) {
  const open = Boolean(expanded[key]);
  return `<header class="hqc-overview hqc-band-head ${className}"><div><span class="section-kicker">${esc(kicker)}</span><h2>${esc(title)}</h2><p>${esc(lead)}</p></div></header>${cards.map((card, index) => index >= limit && !open ? card.replace('class="dash-card hqc-card"', 'class="dash-card hqc-card is-folded-card"') : card).join('')}${cards.length > limit ? `<button type="button" class="hqc-more hqc-more-cards" data-home-expand="${esc(key)}" aria-expanded="${open}">${open ? `Mostra meno ${noun}` : `Mostra ${noun} (${cards.length})`}</button>` : ''}`;
}
// Details of the week kept on the Home, folded: open one to read or act without leaving the page.
function drawer(id, kicker, title, lead, body, { badge = '', wide = false, open = false } = {}) {
  return `<details class="hqc-drawer ${wide ? 'is-wide' : ''}" id="${id}" data-remember="home-${id}" ${open ? 'open' : ''}><summary><span class="hqc-drawer-title"><span class="section-kicker">${esc(kicker)}</span><strong>${esc(title)}</strong><small>${esc(lead)}</small></span>${badge ? `<span class="hq-count">${esc(badge)}</span>` : ''}<span class="hqc-drawer-toggle" aria-hidden="true">${arrow}</span></summary><div class="hqc-drawer-body">${body}</div></details>`;
}
function detailsBlock(state, gc, options) {
  const game = state.game;
  const drawers = [
    drawer('hq-status', 'DOVE SEI', 'Consenso, relazioni, cariche, maggioranza e partito', 'Gli indicatori personali e un riepilogo per area: apri la sezione per i dettagli e per agire.', `<section class="hqc-indicators" aria-label="Indicatori personali">${statMeters(state, gc)}</section><div class="hqc-board hqc-board-status">${options.status ?? ''}</div>`, { wide: true, open: true }),
    drawer('hq-secondary', 'ALTRE AREE', 'Paese, territorio, stampa e memoria', 'Il contesto in cui si svolge la carriera.', `<div class="hqc-board hqc-board-secondary">${options.secondary ?? ''}</div>`, { wide: true }),
    drawer('hq-news', 'REDAZIONE · SIMULATA', 'Notizie della settimana', 'Cronaca politica, titoli dei giornali e il tuo diario, con filtri.', renderNewsroom(state, options.newsFilter, options), { wide: true }),
    drawer('hq-consequences', 'CAUSE ED EFFETTI', 'Le conseguenze delle scelte', 'Catene di eventi, conseguenze in arrivo e bilancio della settimana.', consequencesPanel(state)),
    drawer('hq-why', 'PERCHÉ È CAMBIATO', 'Da dove vengono i tuoi numeri', 'Le cause di ogni variazione di consenso e indicatori.', renderWhyPanel(state)),
    drawer('hq-roles', 'RUOLI E POTERI', 'Cosa puoi fare adesso', 'Ogni potere sbloccato dai tuoi incarichi e cosa serve per gli altri.', renderRolesPanel(state)),
    state.world ? drawer('hq-polls', 'SONDAGGI · SIMULATI', 'Barometro e cronaca', 'L’ultimo sondaggio del tuo partito e i fatti della settimana.', `${renderBarometerPanel(state)}<button class="text-link" data-nav="sondaggi">Tutti i sondaggi ${arrow}</button>`) : '',
    drawer('hq-parliament', 'PARLAMENTO E GOVERNO', gc.sit.seat ? 'La tua posizione in Aula' : 'Le Camere', 'Gruppo, posizione, sostegno, governo e leggi in corso.', parliamentPanel(state)),
    drawer('hq-deadlines', 'SCADENZE E OBIETTIVI', 'Elezioni, congressi, promesse', 'Il calendario elettorale completo, le scadenze e tutti i traguardi.', `${deadlinesPanel(state, gc)}<button class="text-link" data-nav="calendario">Apri l’agenda ${arrow}</button>`),
    drawer('hq-memory', 'MEMORIA POLITICA', 'Quello che non si dimentica', 'I ricordi che pesano ancora e quanto a lungo.', renderMemoryPanel(state)),
    drawer('hq-relations', 'RELAZIONI', 'Chi conta per te', 'Rapporti con leadership, rivali, alleati e parlamentari reali.', relationsPanel(state) + `<div class="home-section-heading hq-sub-heading"><div><span class="section-kicker">PARLAMENTARI REALI</span></div><button class="text-link" data-nav="parlamento">Tutti</button></div>${renderContactsPanel(state, { compact: true })}`)
  ].filter(Boolean);
  return band('APPROFONDIMENTI', 'Dettagli della settimana', 'Aprili quando ti servono: restano aperti come li lasci.', `<div class="hqc-drawers">${drawers.join('')}</div>`, { className: 'hqc-details' });
}

// What each kind of decision is, as a functional state (urgent, to watch, an appointment is information, an event can be an opportunity).
const STATUS_OF_INBOX = Object.freeze({ urgente: 'urgente', situazione: 'attenzione', appuntamento: 'informazione', evento: 'opportunita' });
export function renderInbox(state, { compact = false } = {}) {
  const game = state.game;
  if (!game.inbox.length) return `<p class="quiet-copy">Nessuna decisione in sospeso. Usa i giorni della settimana oppure chiudila.</p>`;
  const kinds = { evento: 'EVENTO', appuntamento: 'APPUNTAMENTO', urgente: 'URGENTE', situazione: 'DALLA SITUAZIONE' };
  // The decisions of the situation come first; appointments and events follow in the order of the days of the week.
  const ordered = game.inbox.map((item, index) => ({ item, index })).sort((a, b) => (a.item.day ?? -1) - (b.item.day ?? -1) || a.index - b.index).map(entry => entry.item);
  return `<div class="hq-inbox-list">${ordered.map(item => {
    const fallback = item.choices.find(choice => choice.id === item.defaultChoice)?.label ?? '';
    const mainId = (item.choices.find(choice => choice.id !== item.defaultChoice && !costProblem(game, choice.cost ?? {})) ?? item.choices[0])?.id;   // the one to take if you act: the first answer that is not the «do nothing» default
    const choices = item.choices.map(choice => {
      const info = describeChoice(item, choice.id);
      const problem = costProblem(game, choice.cost ?? {}) || (choice.requires === 'seat' && !state.parliament?.player?.groupId ? 'Serve un seggio con un gruppo parlamentare.' : choice.requires === 'party' && !game.party ? 'Serve un partito.' : null);
      return `<button class="hq-choice${choice.id === mainId ? ' is-main' : ''}" data-agenda-item="${esc(item.id)}" data-agenda-choice="${esc(choice.id)}" ${problem || game.status === 'ended' ? `disabled title="${esc(problem)}"` : ''}><strong>${esc(choice.label)}</strong><span class="hq-cost">${costChips(choice.cost ?? {})}</span>${info.effects || info.risk ? `<small>${esc([info.effects, info.risk].filter(Boolean).join(' · '))}</small>` : ''}${problem ? `<em>${esc(problem)}</em>` : ''}</button>`;
    }).join('');
    const tone = item.kind === 'urgente' ? '#C4574A' : item.kind === 'situazione' ? '#D6853F' : item.kind === 'evento' ? '#C4A66A' : '#4C8F6B';
    return `<article class="hq-card kind-${esc(item.kind)}"><div class="hq-card-head">${artTile(EVENT_ICONS[item.templateId] ?? CATEGORY_VISUALS[item.category]?.icon ?? 'star', tone)}<div><header>${statusChip(STATUS_OF_INBOX[item.kind] ?? 'informazione', kinds[item.kind] ?? 'DECISIONE', 'hq-tag')}${dayLabel(item, game) ? `<span class="hq-day">${esc(dayLabel(item, game))}</span>` : ''}<small>Entro fine settimana · senza scelta: “${esc(fallback)}”</small></header><h3>${esc(item.title)}</h3>${compact ? '' : `<p>${esc(item.body)}</p>`}</div></div><div class="hq-choices">${choices}</div></article>`;
  }).join('')}</div>`;
}

// The weekly activities of the President of the Republic: the ones of the office (the party ones do not fit it), with what each asks and why it may be blocked now.
function presidentPlanner(state, gc) {
  const game = state.game, incumbent = state.presidency?.incumbent ?? {}, week = game.week.index, ap = game.week.ap;
  const crisis = politicalCrisis(state.parliament);
  const rows = PRESIDENT_ACTIVITIES.map(activity => {
    const last = incumbent.actions?.[activity.id];
    const wait = last !== undefined && week - last < (activity.cooldownWeeks ?? 0) ? `dalla settimana ${last + activity.cooldownWeeks}` : null;
    const why = wait ? `Si può ripetere ${wait}.` : activity.requires === 'crisis' && !crisis ? 'Serve una crisi politica aperta o un governo in difficoltà.' : ap < (activity.cost.ap ?? 0) ? `Servono ${activity.cost.ap} giorni.` : (game.resources.politicalCapital ?? 0) < (activity.cost.capital ?? 0) ? `Servono ${activity.cost.capital} di capitale politico.` : '';
    const region = activity.target === 'region' ? `<select data-presidency-field="region" aria-label="Regione">${ITALIAN_REGIONS.map(item => `<option value="${esc(item)}"${item === game.place?.region ? ' selected' : ''}>${esc(item)}</option>`).join('')}</select>` : '';
    const chip = text => `<i>${esc(text)}</i>`;
    const effects = [activity.credit ? chip(`credito ${signed(activity.credit)}`) : '', activity.stability ? chip(`stabilità del governo ${signed(activity.stability)}`) : '', activity.mood ? chip(`clima ${signed(activity.mood)}`) : ''].filter(Boolean).join(' · ');
    const costs = [activity.cost.ap ? chip(`${activity.cost.ap} ${activity.cost.ap === 1 ? 'giorno' : 'giorni'}`) : (activity.cost.capital ? '' : chip('Gratuita')), activity.cost.capital ? chip(`${activity.cost.capital} capitale`) : '', activity.cooldownWeeks ? chip(`non prima di ${activity.cooldownWeeks} ${activity.cooldownWeeks === 1 ? 'settimana' : 'settimane'} dalla precedente`) : ''].filter(Boolean).join(' · ');
    return { why, html: `<div class="hq-activity ${why ? 'is-blocked' : ''}"><div class="hq-activity-copy"><strong>${esc(activity.label)}</strong><small>${esc(activity.detail)}</small><span><b>Effetti</b> ${effects || chip('solo rappresentanza')}</span><span class="hq-req"><b>Costo</b> ${costs}</span></div><div class="hq-activity-action">${region}<button class="primary-button" data-presidency-action="activity" data-activity="${esc(activity.id)}" ${why ? 'disabled' : ''}>Fai</button>${why ? `<em>${esc(why)}</em>` : ''}</div></div>` };
  });
  // the activities of the weekly catalogue that belong to the President
  for (const activity of gc ? WEEKLY_ACTIVITIES.filter(item => item.meta?.caps?.includes('president')) : []) {
    const why = activityProblem(gc.ctx, gc.env, activity, sitOf(gc));
    rows.push({ why, html: `<div class="hq-activity ${why ? 'is-blocked' : ''}"><div class="hq-activity-copy"><strong>${esc(activity.label)}</strong><small>${esc(activity.detail)}</small><span><b>Effetti</b> ${esc(describeEffects(activity.effects))}</span><span class="hq-req"><b>Costo</b> <i>${activity.cost.ap} ${activity.cost.ap === 1 ? 'giorno' : 'giorni'}</i></span></div><div class="hq-activity-action"><button class="primary-button" data-game-activity="${esc(activity.id)}" ${why ? 'disabled' : ''}>Fai</button>${why ? `<em>${esc(why)}</em>` : ''}</div></div>` });
  }
  const open = rows.filter(row => !row.why).map(row => row.html).join('');
  const closed = rows.filter(row => row.why);
  return `<div class="hq-note">Sei Presidente della Repubblica: le attività di partito non sono disponibili. Queste sono le attività del Quirinale; i poteri formali (consultazioni, rinvio delle leggi, scioglimento) sono nella sezione Elezioni → Quirinale.</div><div class="hq-planner"><details class="hq-category" data-remember="attivita-quirinale" open><summary><span class="cat-icon">${glyph('dome', 16)}</span><span>Quirinale</span></summary>${open || '<p class="quiet-copy hq-none">Nessuna attività disponibile adesso.</p>'}${closed.length ? `<details class="hq-blocked" data-remember="attivita-bloccate-quirinale"><summary>${glyph('clock', 14)} Non disponibili ora (${closed.length})</summary>${closed.map(row => row.html).join('')}</details>` : ''}</details></div>`;
}
// Filters of the weekly activities: availability, the office they belong to, and the aim they serve (read from what they change, never from a label).
const ACTIVITY_AIMS = Object.freeze([['consenso', 'Consenso'], ['partito', 'Partito'], ['territorio', 'Territorio e rapporti'], ['potere', 'Potere e istituzioni']]);
function activityAim(activity) {
  const e = activity.effects ?? {};
  const aims = new Set();
  if (e.stats?.popularity || e.stats?.notoriety || e.prep) aims.add('consenso');
  if (e.org || e.party) aims.add('partito');
  if (e.local || e.relations || e.groups) aims.add('territorio');
  if (e.stats?.influence || e.stats?.reputation || e.government || e.standing || e.regime) aims.add('potere');
  return [...aims];
}
function activityFilterBar(state, groups = []) {
  const f = state.ui?.activityFilter ?? {};
  const sel = (kind, label, options, value) => `<label class="hq-select"><span>${esc(label)}</span><select data-activity-filter-select="${kind}" aria-label="${esc(label)}">${options.map(([id, text]) => `<option value="${esc(id)}"${(value ?? '') === id ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
  const categories = [['', 'Tutte le categorie'], ...Object.entries(ACTIVITY_CATEGORIES)];
  return `<div class="hq-filters" role="group" aria-label="Filtri delle attività">${sel('avail', 'Mostra', [['', 'Tutte'], ['now', 'Disponibili ora']], f.avail)}${sel('role', 'Incarico', [['', 'Tutti'], ['mine', 'Del mio incarico']], f.role)}${sel('aim', 'Obiettivo', [['', 'Qualsiasi'], ...ACTIVITY_AIMS], f.aim)}${sel('cat', 'Categoria', categories, f.cat)}${f.avail || f.role || f.aim || f.cat ? '<button type="button" class="text-link" data-activity-filter="reset|all">Azzera i filtri</button>' : ''}</div>`;
}
// What each group of weekly activities is for, in one line, and the figures that tell the player what to expect from it before opening it (computed from the real catalog: how many, the days and the money they ask, the risks).
const CATEGORY_BRIEF = Object.freeze({
  territorio: { short: 'Incontri e presenza sul territorio', goal: 'Popolarità e radicamento locale' },
  media: { short: 'Interviste, social e presenza pubblica', goal: 'Notorietà e consenso' },
  partito: { short: 'Organizzazione, quadri e tesseramento', goal: 'Un partito più forte e unito' },
  parlamento: { short: 'Lavoro in Aula e nelle commissioni', goal: 'Influenza e leggi' },
  relazioni: { short: 'Alleati, contatti e rapporti', goal: 'Rapporti e sostegni' },
  risorse: { short: 'Fondi e raccolte', goal: 'Risorse per agire' },
  elezioni: { short: 'Preparazione delle campagne', goal: 'Arrivare pronti al voto' }
});
const rangeText = (values, unit, plural = unit) => { const list = values.filter(value => value > 0); if (!list.length) return 'nessuno'; const low = Math.min(...list), high = Math.max(...list); return low === high ? `${num(low, 0)} ${low === 1 ? unit : plural}` : `${num(low, 0)}–${num(high, 0)} ${plural}`; };
function categoryBrief(category) {
  const items = WEEKLY_ACTIVITIES.filter(activity => activity.category === category);
  if (!items.length) return '';
  const risky = items.filter(activity => (activity.risk?.chance ?? 0) >= 0.15).length;
  const limited = items.filter(activity => activity.weekly).length;
  const brief = CATEGORY_BRIEF[category] ?? {};
  return `<dl class="hq-cat-brief"><div><dt>Obiettivo</dt><dd>${esc(brief.goal ?? '')}</dd></div><div><dt>Attività</dt><dd>${items.length}</dd></div><div><dt>Giorni</dt><dd>${esc(rangeText(items.map(a => a.cost?.ap ?? 0), 'giorno', 'giorni'))}</dd></div><div><dt>Costo</dt><dd>${esc(rangeText(items.map(a => a.cost?.funds ?? 0), '€', '€'))}${items.some(a => a.cost?.capital) ? ' + capitale' : ''}</dd></div><div><dt>Rischio</dt><dd>${risky ? `${risky} con rischio alto` : 'basso'}</dd></div><div><dt>Limite</dt><dd>${limited ? `${limited} a limite settimanale` : 'nessuno'}</dd></div></dl>`;
}
// A deterministic reading of how much an activity is worth now: what it gains (stats, organisation, relations, local effects), less its risk and its cost in days, money and capital.
// (money is brought to the scale of the points: a thousand euros weigh as one point)
function leafSum(value, key = '') { if (typeof value === 'number') return /^(funds|treasury|amount|income|money)$/.test(key) ? value / 1000 : value; if (value && typeof value === 'object') return Object.entries(value).reduce((sum, [name, item]) => sum + leafSum(item, name), 0); return 0; }
function activityScore(activity) {
  const gain = leafSum(activity.effects), cost = activity.cost ?? {};
  return gain - (activity.risk?.chance ?? 0) * 3 - (cost.ap ?? 0) * 0.4 - (cost.funds ?? 0) / 2000 - (cost.capital ?? 0) * 0.8 - (cost.treasury ?? 0) / 2000;
}
// Recommendations: what the player needs now (low stats, an election coming, empty cash, a divided party, a hostile press, an open problem in the region, the next goal), against what each
// activity changes, what it costs in days/money/capital, its risk and how often it was already done this week. Returns the best few with one sentence on why.
const NEED_TEXT = Object.freeze({
  consenso: 'Il consenso è la tua priorità', elezioni: 'Si avvicina il voto', risorse: 'La cassa è bassa', partito: 'Il partito ha bisogno di attenzione', territorio: 'Il territorio chiede presenza',
  potere: 'Serve più peso nelle istituzioni', media: 'La stampa è ostile'
});
function needsOf(state, gc) {
  const game = state.game, stats = gc.stats ?? {}, needs = {}, why = {};
  const bump = (key, value, text) => { if (value > (needs[key] ?? 0)) { needs[key] = value; why[key] = text; } };
  const low = (value, text, key) => { if (Number.isFinite(value) && value < 55) bump(key, (55 - value) / 25, text); };
  low(stats.popularity, `Popolarità a ${num(stats.popularity ?? 0, 0)}`, 'consenso');
  low(stats.notoriety, `Notorietà a ${num(stats.notoriety ?? 0, 0)}`, 'consenso');
  low(stats.influence, `Influenza a ${num(stats.influence ?? 0, 0)}`, 'potere');
  low(stats.reputation, `Reputazione a ${num(stats.reputation ?? 0, 0)}`, 'potere');
  const election = upcomingElections(game).find(item => item.status === 'open' || item.status === 'running' || (item.status === 'upcoming' && weeksUntil(state.clock.currentDate, item.windowOpensAt) <= 8));
  if (election) { const wk = election.status === 'upcoming' ? weeksUntil(state.clock.currentDate, election.windowOpensAt) : 0; bump('elezioni', 1.2 - wk * 0.05, election.status === 'upcoming' ? `${election.label} tra ${wk} settimane` : `${election.label}: candidature aperte`); }
  const funds = game.resources?.funds ?? 0;
  if (funds < 4000) bump('risorse', (4000 - funds) / 4000 + .3, `Cassa a ${euro(funds)}`);
  const party = game.party;
  if (party?.affiliation === 'member' && party.support < 50) bump('partito', (50 - party.support) / 25 + .2, `Sostegno interno a ${num(party.support, 0)}`);
  if (party?.org && party.org.cohesion < 50) bump('partito', (50 - party.org.cohesion) / 25 + .2, `Coesione del partito a ${num(party.org.cohesion, 0)}`);
  const congress = party?.org && !party.org.founder ? party.org.congress.nextWeek - game.week.index : null;
  if (congress !== null && congress >= 0 && congress <= 6) bump('partito', 1, `Congresso tra ${congress} settimane`);
  if ((state.society?.media?.sentiment ?? 0) < -10) bump('media', .9, 'La stampa ti è ostile');
  const region = game.place?.region;
  if (state.society?.issues?.some(item => item.region === region)) bump('territorio', .8, `Problema aperto in ${region}`);
  if (state.parliament?.player && (state.parliament.laws ?? []).some(item => !['approved', 'rejected', 'lapsed'].includes(item.stage))) bump('potere', .6, 'Una legge è in Aula');
  return { needs, why };
}
function activityNeedKeys(activity) {
  const keys = new Set(activityAim(activity));
  if (activity.category === 'media') keys.add('media'), keys.add('consenso');
  if (activity.category === 'elezioni') keys.add('elezioni');
  if (activity.category === 'risorse') keys.add('risorse');
  if (activity.category === 'partito') keys.add('partito');
  if (activity.category === 'territorio') keys.add('territorio');
  if (activity.category === 'parlamento') keys.add('potere');
  return [...keys];
}
function recommend(state, gc, pool, limit = 4) {
  const game = state.game, ap = game.week?.ap ?? 0, { needs, why } = needsOf(state, gc);
  const funds = game.resources?.funds ?? 0;
  const scored = pool.map(entry => {
    const activity = entry.activity, cost = activity.cost ?? {};
    if ((cost.ap ?? 0) > ap) return null;
    const keys = activityNeedKeys(activity);
    let fit = 0, topKey = null;
    for (const key of keys) { const need = needs[key] ?? 0; if (need > fit) { fit = need; topKey = key; } }
    const gain = Math.min(6, Math.max(0, leafSum(activity.effects)));
    const used = game.week?.activityUses?.[activity.id] ?? 0;
    const affordable = (cost.funds ?? 0) <= Math.max(0, funds) ? 0 : 1;
    const score = (fit * 6 + 0.35 * gain) - (activity.risk?.chance ?? 0) * 3 - (cost.ap ?? 0) * 0.35 - (cost.funds ?? 0) / 3000 - (cost.capital ?? 0) * 0.6 - used * 3 - affordable * 4 + (activity.later ? 0.2 : 0);
    const reason = topKey ? `${why[topKey] ?? NEED_TEXT[topKey]}: ci lavora direttamente.` : (cost.ap ?? 0) === 0 ? (activity.risk ? 'Rende bene senza usare giorni e un rischio contenuto.' : 'Rende bene senza usare giorni e senza rischi rilevanti.') : `Rende bene con ${cost.ap} ${cost.ap === 1 ? 'giorno' : 'giorni'}${activity.risk ? ' e un rischio contenuto' : ' e senza rischi rilevanti'}.`;
    return { ...entry, score, reason, topKey };
  }).filter(Boolean).sort((a, b) => b.score - a.score || a.activity.label.localeCompare(b.activity.label, 'it'));
  // one per need at first, so the four suggestions do not all say the same thing
  const out = [], seen = new Set();
  for (const item of scored) { if (out.length >= limit) break; const key = item.topKey ?? item.activity.category; if (seen.has(key)) continue; seen.add(key); out.push(item); }
  for (const item of scored) { if (out.length >= limit) break; if (!out.includes(item)) out.push(item); }
  return out;
}
const AIM_ICONS = Object.freeze({ consenso: 'users', partito: 'flag', territorio: 'pin', potere: 'dome' });
const activityIcon = activity => AIM_ICONS[activityAim(activity)[0]] && activity.category !== 'media' && activity.category !== 'risorse' ? AIM_ICONS[activityAim(activity)[0]] : (CATEGORY_VISUALS[activity.category]?.icon ?? 'target');
function planner(state, gc, { openLimit = Infinity } = {}) {
  if (state.game?.flags?.president) return presidentPlanner(state, gc);
  const { ctx, env } = gc;
  const game = state.game;
  const parliament = state.parliament;
  const targets = {
    current: (game.party?.currents ?? []).map(item => [item.id, `${item.label} · ${num(item.value ?? item.relation, 0)}`]),
    character: game.relations.map(item => [item.id, `${item.label} · ${num(item.value, 0)}`]),
    group: parliament?.player ? (parliament.chambers[parliament.player.chamber]?.groups ?? []).filter(group => group.groupId !== parliament.player.groupId).map(group => [group.groupId, `${group.officialName} · ${num(parliament.relations?.[group.groupId]?.value ?? 50, 0)}`]) : [],
    region: [...ITALIAN_REGIONS].sort((a, b) => (b === game.place.region) - (a === game.place.region)).map(name => [name, `${name}${game.party?.org?.sections.some(section => section.region === name) ? ' · rilancia la sezione' : ' · nuova sezione'}`]),
    contact: (game.contacts ?? []).map(item => [item.person.id, `${item.person.fullName} · ${num(item.relation, 0)}`]),
    // A visit to a region that is not the player's: how much that region trusts the institutions now, so the visit goes where it is needed.
    'region-away': [...ITALIAN_REGIONS].filter(name => name !== game.place.region).map(name => [name, `${name} · fiducia ${num(state.society?.regions?.[name]?.trust ?? 50, 0)}`]),
    show: invitedShows(`${state.career.id ?? ''}|${game.week?.index ?? 0}`, gc.stats.notoriety ?? 0).map(show => [show.id, `${show.name} · ${show.slot}`]),
    segment: SEGMENTS.map(segment => [segment.id, `${segment.label} · soddisfazione ${num(state.society?.segments.find(item => item.id === segment.id)?.satisfaction ?? 50, 0)}`])
  };
  let opened = 0;
  let pool = [];
  const buildGroups = exclude => { opened = 0; if (!exclude) pool = []; return Object.entries(ACTIVITY_CATEGORIES).filter(([category]) => !(state.ui?.activityFilter?.cat) || state.ui.activityFilter.cat === category).map(([category, label]) => {
    // The activities of the local offices appear only to those who hold one (the others would see a long list of blocked ones).
    const filters = state.ui?.activityFilter ?? {};
    const entries = WEEKLY_ACTIVITIES.filter(activity => activity.category === category && activityRelevant(activity, sitOf(gc)) && !(activity.local && activityProblem(ctx, env, activity, sitOf(gc))) && (!filters.role || activityForMyRole(activity, sitOf(gc))) && (!filters.aim || activityAim(activity).includes(filters.aim))).map(base => {
      const activity = activityFor(base, ctx.game);
      const problem = activityProblem(ctx, env, activity, sitOf(gc));
      const target = activity.target && targets[activity.target]?.length ? `<select data-activity-target="${esc(activity.id)}" aria-label="Destinatario">${targets[activity.target].map(([id, text]) => `<option value="${esc(id)}">${esc(text)}</option>`).join('')}</select>` : '';
      const detailBlock = `<details class="hq-more"><summary>Dettagli</summary><small>${esc(activity.detail)}</small><span><b>Effetti</b> ${esc(describeEffects(activity.effects) || 'vedi descrizione')}</span>${activity.requiresLabel ? `<span class="hq-req"><b>Serve</b> ${esc(activity.requiresLabel)}${activity.weekly === 1 ? ' Una volta a settimana.' : ''}</span>` : activity.weekly === 1 ? '<span class="hq-req"><b>Serve</b> Una volta a settimana.</span>' : ''}${activity.risk || activity.later ? `<span class="hq-risk"><b>Rischio</b> ${activity.risk ? `${Math.round(activity.risk.chance * 100)}%: ${esc(activity.risk.label.toLowerCase())}` : ''}${activity.later ? `${activity.risk ? ' · ' : ''}${esc((activity.later.hint ?? activity.later.label ?? 'conseguenze in arrivo').toLowerCase())}` : ''}</span>` : ''}</details>`;
      const effectLine = esc((describeEffects(activity.effects) || '').split(' · ').slice(0, 2).join(' · '));
      const riskChip = activity.risk ? `<i class="hq-chip-risk" title="Rischio ${Math.round(activity.risk.chance * 100)}%">${glyph('alert', 12)} ${Math.round(activity.risk.chance * 100)}%</i>` : '';
      return { problem, activity, html: `<div class="hq-activity ${problem ? 'is-blocked' : ''}" data-activity-row="${esc(activity.id)}"><div class="hq-activity-copy"><strong><span class="hq-act-icon" aria-hidden="true">${glyph(activityIcon(activity), 15)}</span>${esc(activity.label)}</strong>${effectLine ? `<small class="hq-effect-line">${effectLine}</small>` : ''}${detailBlock}</div><div class="hq-cost">${costChips(activity.cost)}${riskChip}</div><div class="hq-activity-action">${target}${activity.scene ? `<button class="primary-button${activity.scene === 'attivita' ? ' scene-take' : ''}" data-scene-start-kind="${esc(activity.scene)}"${activity.scene === 'attivita' ? ` data-scene-activity="${esc(activity.id)}"` : ''} ${problem ? 'disabled' : ''}>${esc(activity.button)}</button>` : ''}<button class="secondary-button" data-game-activity="${esc(activity.id)}" ${problem ? 'disabled' : ''}${activity.scene ? ' data-quick-scene' : ''}>${activity.scene ? esc(activity.quickButton) : 'Fai'}</button>${problem ? '' : planAddButton({ kind: 'activity', id: activity.id })}${problem ? `<em>${esc(problem)}</em>` : ''}</div></div>` };
    });
    // The ones that can be done now come first; the others, with what they ask for, are folded under them (they stay one tap away: they say what to become or wait for).
    if (!exclude) pool.push(...entries.filter(entry => !entry.problem));
    const open = entries.filter(entry => !entry.problem && !exclude?.has(entry.activity.id)).map(entry => entry.html).join('');
    const closed = filters.avail === 'now' ? [] : entries.filter(entry => entry.problem);
    const rows = `${category === 'risorse' ? fundsOffer('attivita') : ''}${open || '<p class="quiet-copy hq-none">Nessuna attività disponibile in questa categoria adesso.</p>'}${closed.length ? `<details class="hq-blocked" data-remember="attivita-bloccate-${category}"><summary>${glyph('clock', 14)} Non disponibili ora (${closed.length}) <small>servono un ruolo, una finestra o altri giorni</small></summary>${closed.map(entry => entry.html).join('')}</details>` : ''}`;
    const visual = CATEGORY_VISUALS[category];
    return `<details class="hq-category" data-remember="attivita-${category}" style="--cat:${visual.color}" ${(['territorio', 'media', 'partito'].includes(category) || (category === 'parlamento' && gc.sit.seat) || (category === 'elezioni' && game.elections.some(item => item.status === 'open'))) && opened++ < openLimit ? 'open' : ''}><summary><span class="cat-icon">${glyph(visual.icon, 16)}</span><span class="cat-name"><strong>${esc(label)}</strong><em>${esc(CATEGORY_BRIEF[category]?.short ?? '')}</em></span><small>${WEEKLY_ACTIVITIES.filter(activity => activity.category === category && !activityProblem(ctx, env, activity, sitOf(gc))).length} disponibili su ${WEEKLY_ACTIVITIES.filter(activity => activity.category === category).length}</small></summary>${categoryBrief(category)}<div class="hq-rows">${rows}</div></details>`;
  }).join(''); };
  let groups = buildGroups(null);
  const campaignNote = state.campaign?.status === 'active' ? '<div class="hq-note">Sei in campagna elettorale: le attività sul territorio e sui media si decidono nella sezione Elezioni. Parlamento e decisioni restano disponibili.</div>' : '';
  // On the Home the player sees the few activities that serve him best now (scored from what they change, what they cost and their risk) and the whole catalog one tap away; elsewhere the catalog is open as before.
  if (Number.isFinite(openLimit)) {
    const recommended = recommend(state, gc, pool);
    groups = buildGroups(new Set(recommended.map(entry => entry.activity.id)));
    const total = WEEKLY_ACTIVITIES.length;
    return `${campaignNote}<section class="hq-recommended" data-hq-recommended aria-label="Attività consigliate"><div class="hq-reco-head"><strong>Consigliate adesso</strong><small>scelte in base a indicatori, ruolo, elezioni, cassa e giorni che hai</small></div>${recommended.map(entry => entry.html.replace('<div class="hq-activity-copy">', `<div class="hq-activity-copy"><span class="hq-reason">${glyph('target', 12)} ${esc(entry.reason)}</span>`)).join('') || '<p class="quiet-copy">Nessuna attività disponibile adesso: apri il catalogo per vedere cosa serve.</p>'}</section>
      <details class="hq-full-catalog" data-remember="catalogo-attivita"><summary><span>Catalogo completo delle attività</span><small>${total} attività in ${Object.keys(ACTIVITY_CATEGORIES).length} categorie</small></summary>${activityFilterBar(state)}<div class="hq-planner">${groups}</div></details>`;
  }
  return `${campaignNote}${activityFilterBar(state)}<div class="hq-planner">${groups}</div>`;
}

function reportPanel(state) {
  const game = state.game;
  const report = game.lastReport;
  const log = game.log.slice(0, 6).map(entry => `<article class="hq-log tone-${esc(entry.tone)}"><time>S${entry.week}</time><div><strong>${esc(entry.title)}</strong>${entry.lines?.length ? `<small>${esc(entry.lines.join(' · '))}</small>` : ''}</div></article>`).join('');
  return `${report ? `<div class="hq-report"><strong>Bilancio della settimana ${report.week}</strong>${report.lines.map(line => `<span>${esc(line)}</span>`).join('')}${Object.keys(report.deltas ?? {}).length ? `<span>${Object.entries(report.deltas).map(([metric, value]) => `${STAT_LABELS[metric]} ${signed(value)}`).join(' · ')}</span>` : ''}</div>` : ''}<div class="hq-log-list">${log || '<p class="quiet-copy">Il diario si riempirà con le tue scelte.</p>'}</div>`;
}

// The goal closest to being reached (among those whose predecessors are done), with how far each measure is.
function nextGoal(items) {
  const open = items.filter(item => !item.done);
  return [...open.filter(item => !item.waiting.length)].sort((a, b) => b.progress - a.progress)[0] ?? open[0] ?? null;
}
const goalLine = item => `<p class="hq-next-goal"><small>PROSSIMO TRAGUARDO${item.ambitionActive ? ' · DICHIARATO' : ''}</small><strong>${esc(item.label)}</strong><span>${esc(item.detail)}</span><small>${esc(item.rows.map(row => row.target === 0 ? `${row.label}: ${signed(row.value)}` : `${row.label} ${num(Math.min(row.value, row.target), row.target % 1 || row.value % 1 ? 1 : 0)}/${num(row.target, row.target % 1 ? 1 : 0)}`).join(' · '))}</small></p>`;
function objectivesPanel(gc) {
  const items = objectiveProgress(gc.ctx, gc.env).filter(item => item.available);
  const done = items.filter(item => item.done).length;
  const next = nextGoal(items);
  return `<div class="hq-objective-head"><strong>${done} / ${items.length}</strong>${meter(items.length ? done / items.length * 100 : 0, 'gold')}</div>${next ? goalLine(next) : '<p class="hq-next-goal"><strong>Tutti i traguardi raggiunti.</strong></p>'}<ol class="hq-objectives">${items.map(item => `<li class="${item.done ? 'done' : ''}"><i>${item.done ? '✓' : ''}</i><span>${esc(item.label)}</span>${item.completedAt ? `<small>${esc(shortDate(item.completedAt))}</small>` : item.progress > 0 ? `<small>${Math.round(item.progress * 100)}%</small>` : ''}</li>`).join('')}</ol>`;
}

export function renderElectionCalendar(state, { detailed = false } = {}) {
  const game = state.game;
  const today = state.clock.currentDate;
  const rows = upcomingElections(game).slice(0, detailed ? 6 : 3).map(entry => {
    const status = entry.status === 'open' ? statusChip('opportunita', `Candidature aperte fino al ${shortDate(entry.windowClosesAt)}`, 'hq-open') : entry.status === 'running' ? statusChip('attenzione', 'Campagna in corso', 'hq-open') : entry.status === 'missed' ? statusChip('attenzione', `Candidature chiuse · voto il ${shortDate(entry.electionDate)}`, 'hq-missed') : `<span>Candidature dal ${esc(shortDate(entry.windowOpensAt))} · tra ${weeks(weeksUntil(today, entry.windowOpensAt))}</span>`;
    const action = entry.status === 'open' && state.campaign?.status !== 'active' ? candidateLink(state, entry) : entry.status === 'upcoming' && state.campaign?.status !== 'active' && game.status !== 'ended' ? `<button class="text-link" data-game-fastforward="${esc(entry.type)}" data-fastforward-label="${esc(entry.label)}" data-fastforward-date="${esc(entry.windowOpensAt)}" data-fastforward-weeks="${weeksUntil(today, entry.windowOpensAt)}">Avanza fino alle candidature ${arrow}</button>` : '';
    return `<div class="hq-election ${entry.status}"><div><strong>${esc(entry.label)}${entry.early ? ' · anticipate' : ''}</strong>${status}<small>Voto il ${esc(formatDate(entry.electionDate))}</small></div>${action}</div>`;
  }).join('');
  const note = detailed ? `<p class="parliament-note">Politiche ed europee seguono il calendario reale (fine della legislatura, europee 2029 e poi ogni cinque anni); comunali e regionali seguono il calendario reale del tuo comune e della tua regione (cinque anni dall’ultimo voto); le provinciali, di secondo livello, un ciclo semplificato di quattro anni. Quando si aprono le candidature puoi avviare la campagna; se non ti candidi, un mandato dello stesso tipo si conclude. La preparazione accumulata (${num(game.prep, 0)}%), i fondi e il sostegno nel partito entrano nella campagna.</p>` : '';
  return `<div class="hq-elections">${rows || '<p class="quiet-copy">Nessuna elezione in calendario.</p>'}</div>${note}`;
}

function parliamentPanel(state) {
  const parliament = state.parliament;
  const seat = parliament?.player;
  if (!seat) return `<p class="quiet-copy">${state.career.pastParliamentContexts?.length ? 'Il tuo mandato parlamentare si è concluso.' : 'Non siedi in Parlamento.'} Vinci un seggio alle politiche per entrare in Aula.</p><button class="text-link" data-nav="parlamento">Osserva le Camere ${arrow}</button>`;
  const group = parliament.chambers[seat.chamber]?.groups.find(item => item.groupId === seat.groupId);
  const government = parliament.government;
  const governing = ['active', 'crisis'].includes(government?.status);
  const inMajority = governing && [...government.coalitionGroupIds, ...government.supportingGroupIds].includes(seat.groupId);
  const openLaws = (parliament.laws ?? []).filter(law => !['approved', 'rejected', 'lapsed'].includes(law.stage)).length;
  const minister = activeMinisters(government).find(item => item.playerAppointed);
  const facts = parliamentGroupFacts(parliament, seat.chamber);
  return `<dl class="hq-facts"><div><dt>${esc(CHAMBERS[seat.chamber].shortLabel)}</dt><dd>${esc(group?.officialName ?? 'Gruppo da scegliere')}</dd></div><div><dt>Posizione</dt><dd>${esc(parliament.careerStanding?.committeeRole?.title ?? 'Componente del gruppo')}</dd></div><div><dt>Sostegno nel gruppo</dt><dd>${num(parliament.careerStanding?.partySupport ?? 50, 0)}/100</dd></div><div><dt>Governo</dt><dd>${governing ? `${government.status === 'crisis' ? 'In crisi' : 'In carica'} · ${inMajority ? 'sei in maggioranza' : 'sei all’opposizione'}` : government?.status === 'awaiting-confidence' ? 'In attesa della fiducia' : government?.status === 'fallen' ? 'Caduto' : 'Nessun governo'}</dd></div>${governing ? `<div><dt>Stabilità</dt><dd>${num(government.stability ?? 50, 0)}/100 ${meter(government.stability ?? 50, (government.stability ?? 50) < 35 ? 'danger' : '')}</dd></div>` : ''}${minister ? `<div><dt>Ministero</dt><dd>${esc(minister.portfolio)}</dd></div>` : ''}<div><dt>Leggi in corso</dt><dd>${openLaws} · maggioranza a ${facts.majority}</dd></div></dl>${!seat.groupId ? '<button class="primary-button" data-nav="parlamento">Scegli il gruppo</button>' : `<div class="hq-links"><button class="text-link" data-nav="parlamento">Aula ${arrow}</button><button class="text-link" data-nav="leggi">Leggi ${arrow}</button><button class="text-link" data-nav="governo">Governo ${arrow}</button></div>`}`;
}

function relationsPanel(state) {
  return `<div class="hq-relations">${state.game.relations.map(item => `<div class="hq-relation"><span><strong>${esc(item.label)}</strong><small>${esc(item.kind)}</small></span><b>${num(item.value, 0)}</b>${meter(item.value, item.value < 30 ? 'danger' : item.value >= 65 ? 'good' : '')}</div>`).join('')}</div><p class="parliament-note">Rapporti simulati: pesano su candidature, incarichi, trattative e votazioni.</p>`;
}

// The career never ends: after a fall the headquarters shows the climb back, not a final screen.
function endedBanner(state, gc) {
  const game = state.game;
  const fall = (game.setbacks ?? []).at(-1);
  if (!fall || !game.flags?.comebackFrom || game.week.index - fall.week > 26) return '';
  const offices = state.dataset.offices.filter(item => item.politicianId === gc.player?.id && !item.endDate).length;
  return `<section class="hq-setback"><span class="section-kicker">TRAVERSATA NEL DESERTO · DA ${esc(formatDate(fall.date))}</span><h2>La carriera continua: si riparte dal basso.</h2><p>${esc(fall.reason)}. Settimane da allora: ${game.week.index - fall.week} · incarichi in corso: ${offices}. Ricostruisci reputazione e rapporti: quando tornerai credibile, il ritorno resterà nella tua memoria politica.</p></section>`;
}

// The phase of national politics, read from government, calendar, campaign and citizens.
export function politicalPhase(state) {
  const game = state.game;
  const government = state.parliament?.government;
  const date = state.clock.currentDate;
  if (state.campaign?.status === 'active') return ['campagna', 'Campagna elettorale in corso', 'ballot'];
  if (government?.status === 'crisis') return ['crisi', 'Crisi di governo', 'alert'];
  if (government?.status === 'awaiting-confidence') return ['trattativa', 'Trattative per il nuovo governo', 'link'];
  if (government?.status === 'fallen') return ['crisi', state.national?.formation?.crisis && state.national.formation.phase !== 'fallita' ? 'Governo caduto: consultazioni in corso' : 'Governo caduto: verso il voto', 'alert'];
  // After the vote: new Chambers, consultations, confidence (national cycle).
  if (government?.status === 'caretaker' || (state.national?.formation && !['completata', 'fallita'].includes(state.national.formation.phase))) return ['trattativa', 'Dopo il voto: si forma il nuovo governo', 'link'];
  const politiche = game.elections.find(item => item.type === 'politiche' && item.status !== 'held');
  if (politiche && (politiche.status === 'open' || weeksUntil(date, politiche.windowOpensAt) <= 10)) return ['preelettorale', 'Fine legislatura: clima pre-elettorale', 'ballot'];
  if (game.legislature?.since && weeksUntil(game.legislature.since, date) <= 12) return ['inizio', 'Inizio di legislatura', 'flag'];
  if (state.society && societyMood(state.society) < 42) return ['tensione', 'Malcontento nel Paese', 'megaphone'];
  return ['ordinaria', 'Legislatura in corso', 'dome'];
}

// Where the country stands this week: legislature, phase, government, citizens' mood.
function situationBar(state) {
  const game = state.game;
  const legislature = game.legislature ?? { label: 'XIX legislatura', reference: 'real' };
  const government = state.parliament?.government;
  const poll = state.world?.polls?.at(-1);
  const governing = ['active', 'crisis'].includes(government?.status);
  const executive = governing
    ? `${government.status === 'crisis' ? 'Governo in crisi' : 'Governo in carica'} · stabilità ${num(government.stability ?? 50, 0)}${poll?.government ? ` · gradimento ${num(poll.government.approval, 0)}%` : ''}`
    : government?.status === 'awaiting-confidence' ? 'Governo in attesa della fiducia' : government?.status === 'caretaker' ? `${government.name}: affari correnti` : `${state.society?.executive?.label ?? 'Esecutivo di scenario'}${poll?.executive ? ` · gradimento ${num(poll.executive.approval, 0)}%` : ''}`;
  const mood = state.society ? societyMood(state.society) : null;
  const moodState = mood === null ? null : mood < 40 ? ['crisi', 'Malcontento'] : mood < 47 ? ['rischio', 'Clima teso'] : mood >= 58 ? ['crescita', 'Clima positivo'] : ['stabile', 'Clima stabile'];
  const [phaseKind, phaseLabel, phaseIcon] = politicalPhase(state);
  // a form of State without the Chambers has no legislature in progress: the tile names the form and what became of them
  const form = formOf(state), noChambers = Boolean(form) && !formAllows(form, 'parliament');
  const country = noChambers
    ? `<div>${glyph('flag', 16)}<span><small>FORMA DI STATO · SIMULAZIONE</small><strong>${esc(FORMS[form]?.label ?? form)}</strong><em>${glyph('alert', 12)} ${electoralModeOf(form) === 'controllate' ? 'Assemblea nominata dal regime' : 'Camere sciolte'}</em></span></div>`
    : `<div>${glyph('flag', 16)}<span><small>ITALIA · ${legislature.reference === 'real' ? 'DATO REALE' : 'SIMULAZIONE'}</small><strong>${esc(legislature.label)}</strong><em>${glyph(phaseIcon, 12)} ${esc(phaseLabel)}</em></span></div>`;
  return `<section class="situation-bar phase-${noChambers ? 'regime' : phaseKind}">
    ${country}
    <div>${glyph(governing ? 'ministry' : 'dome', 16)}<span><small>ESECUTIVO</small><strong>${esc(executive)}</strong><em>${governing ? (government.primeMinister === 'player' ? 'guidato da te · simulazione' : government.formedBy === 'reference' ? 'in carica dall’avvio della carriera · simulazione' : 'nato in Parlamento nella simulazione') : 'scenario, non il governo reale'}</em></span></div>
    ${mood === null ? '' : `<div>${glyph('users', 16)}<span><small>UMORE DEL PAESE</small><strong>${num(mood, 0)}/100 ${stateBadge(moodState[0], moodState[1])}</strong></span></div>`}
    <div>${glyph('clock', 16)}<span><small>SETTIMANA ${game.week.index}</small><strong>${esc(formatDate(state.clock.currentDate))}</strong></span></div>
  </section>`;
}

// The staff briefing: what matters most this week, why, and where to act.
function briefing(state, gc, { bare = false } = {}) {
  const game = state.game;
  if (game.status === 'ended') return '';
  const items = [];
  const add = (priority, kind, icon, title, why, action) => items.push({ priority, kind, icon, title, why, action });
  const go = (page, label) => `<button class="secondary-button" data-nav="${page}">${label} ${arrow}</button>`;
  const act = (id, label) => `<button class="secondary-button" data-game-activity="${id}">${label}</button>`;
  const urgent = game.inbox.filter(item => ['urgente', 'situazione'].includes(item.kind));
  if (urgent.length) add(100, 'crisi', 'alert', urgent[0].title, urgent.length > 1 ? urgent.length === 2 ? 'E un’altra decisione che non può aspettare.' : `E altre ${urgent.length - 1} decisioni che non possono aspettare.` : 'Se non decidi entro fine settimana, si applica la scelta più passiva.', `<button class="secondary-button" data-scroll="hq-inbox">Decidi ${arrow}</button>`);
  const finance = game.finance ? financeOutlook(game) : null;
  // the same notices of risk and debt, with the optional video of 1.000 € when one is ready (ui/funds-ad.js): the player can ignore it
  if (finance?.status === 'crisi') add(95, 'crisi', 'wallet', `Debito a ${euro(finance.debt)}`, 'Gli interessi mangiano la cassa e i fornitori chiedono garanzie.', go('finanze', 'Finanze') + fundsOffer('alert'));
  else if (finance?.status === 'rischio') add(70, 'rischio', 'res:funds', finance.debt ? `Debito aperto: ${euro(finance.debt)}` : `Cassa per ${weeks(finance.runway ?? 0)}`, 'Riduci le spese fisse o raccogli fondi prima che scatti una crisi.', go('finanze', 'Finanze') + fundsOffer('alert'));
  const region = game.place.region;
  const issue = state.society?.issues.find(item => item.region === region);
  const priorities = regionPriorities(state.society, region, 1);
  if (issue) add(80, 'rischio', 'pin', `${region}: problema aperto`, `I cittadini guardano a te per ${priorities[0]?.label.toLowerCase() ?? 'i servizi'}.`, go('paese', 'Territorio'));
  for (const promise of (game.promises ?? []).filter(item => item.status === 'open' && item.dueWeek - game.week.index <= 4)) add(85, 'rischio', 'target', `Promessa in ${promise.region} in scadenza`, `Tra ${weeks(Math.max(0, promise.dueWeek - game.week.index))} i cittadini verificheranno: una legge su ${promise.topic.toLowerCase()} o un miglioramento reale.`, go('territori', 'Verifica'));
  const election = upcomingElections(game).find(item => item.status === 'open' || (item.status === 'upcoming' && weeksUntil(state.clock.currentDate, item.windowOpensAt) <= 4));
  if (election?.status === 'open' && state.campaign?.status !== 'active') add(90, 'crescita', 'ballot', `Candidature aperte: ${election.label}`, 'La finestra si chiude presto: fondi, preparazione e sostegno del partito entrano nella campagna.', go('elezioni', 'Candidati'));
  else if (election?.status === 'upcoming') add(60, 'stabile', 'ballot', `${election.label} tra ${weeks(weeksUntil(state.clock.currentDate, election.windowOpensAt))}`, `Preparazione al ${num(game.prep, 0)}%: più è alta, più forte parte la campagna.`, act('preparazione', 'Prepara la candidatura'));
  const party = game.party;
  if (party?.org && party.org.treasury.balance < 0 && isPartyLeader(party)) add(88, 'crisi', 'res:treasury', 'Tesoreria del partito in rosso', 'Le sezioni chiudono e la coesione cala finché i conti non tornano in ordine.', go('finanze', 'Tesoreria'));
  if (party?.affiliation === 'member' && party.support < 35) add(75, 'rischio', 'flag', `Sostegno interno a ${num(party.support, 0)}`, 'Sotto quota 20 il partito può espellerti; sotto 30 rischi gli incarichi.', act('riunione', 'Riunione di partito'));
  const congress = party?.org && !party.org.founder ? party.org.congress.nextWeek - game.week.index : null;
  if (congress !== null && congress >= 0 && congress <= 4) add(65, 'stabile', 'crown', `Congresso tra ${weeks(congress)}`, party.alignedCurrentId ? 'La tua area si gioca la guida del partito.' : 'Schierati con un’area prima del voto: chi resta neutrale conta meno.', go('partito', 'Partito'));
  if ((state.society?.media.sentiment ?? 0) < -15) add(68, 'calo', 'news', 'La stampa ti è ostile', 'Il tono della copertura pesa sulla reputazione ogni settimana.', act('conferenza', 'Conferenza stampa'));
  if ((gc.stats.popularity ?? 50) < 35) add(62, 'calo', 'users', `Popolarità a ${num(gc.stats.popularity, 0)}`, 'Senza presenza sul territorio la popolarità scende ogni settimana.', act('ascolto', 'Giro di ascolto'));
  const law = (state.parliament?.laws ?? []).find(item => !['approved', 'rejected', 'lapsed'].includes(item.stage));
  if (law && gc.sit.seat) add(58, 'stabile', 'law', `In Aula: “${law.title}”`, 'Ogni passaggio costa un giorno: trattative e compromessi cambiano il voto.', go('leggi', 'Leggi'));
  if (finance && game.resources.funds > 8000 && !(game.finance.assets ?? []).length) add(40, 'crescita', 'res:funds', `${euro(game.resources.funds)} fermi in cassa`, 'Un investimento o un fondo elettorale ti renderebbero più forte alle prossime elezioni.', go('finanze', 'Investi'));
  if (game.week.ap === game.week.maxAp) add(30, 'stabile', 'clock', `Hai ancora ${game.week.ap} giorni questa settimana`, 'Territorio, media e partito aspettano: ogni giorno non usato è un’occasione persa.', `<button class="secondary-button" data-scroll="hq-planner">Pianifica ${arrow}</button>`);
  const top = items.sort((a, b) => b.priority - a.priority).slice(0, 4);
  if (!top.length) return '';
  // On the Home the priorities sit in their own block, which already has the heading.
  if (bare) return `<div class="briefing briefing-bare"><div class="briefing-grid">${top.map(item => `<article class="briefing-item state-${item.kind}"><span class="briefing-icon">${glyph(item.icon, 18)}</span><div><strong>${esc(item.title)}</strong><small>${esc(item.why)}</small></div>${item.action}</article>`).join('')}</div></div>`;
  return `<section class="briefing"><header>${glyph('target', 18)}<div><span class="section-kicker">BRIEFING DELLO STAFF · SETTIMANA ${game.week.index}</span><h2>Le priorità di questa settimana</h2></div></header><div class="briefing-grid">${top.map(item => `<article class="briefing-item state-${item.kind}"><span class="briefing-icon">${glyph(item.icon, 18)}</span><div><strong>${esc(item.title)}</strong><small>${esc(item.why)}</small></div>${item.action}</article>`).join('')}</div></section>`;
}

// Cause-and-effect chains of recent weeks, and the consequences still to come.
function consequencesPanel(state) {
  const game = state.game;
  const recent = game.week.index - 6;
  const chains = (state.world?.events ?? []).filter(event => event.chain?.length && event.week >= recent).slice(0, 3);
  const resolved = game.log.filter(entry => entry.kind === 'conseguenza' && entry.week >= recent).slice(0, 3);
  const chainHtml = chains.map(event => `<article class="chain tone-${esc(event.tone)}"><header>${glyph(event.icon ?? 'law', 16)}<strong>${esc(event.title)}</strong><time>S${event.week}</time></header><ol>${event.chain.map(step => `<li>${glyph(step.icon, 14)}<span>${esc(step.text)}</span></li>`).join('')}</ol></article>`).join('');
  const resolvedHtml = resolved.map(entry => `<article class="hq-log tone-${esc(entry.tone)}"><time>S${entry.week}</time><div><strong>${esc(entry.title)}</strong>${entry.lines?.length ? `<small>${esc(entry.lines.join(' · '))}</small>` : ''}</div></article>`).join('');
  const pending = (game.pending ?? []).map(item => `<li>${glyph('clock', 14)}<span><strong>${esc(item.hint)}</strong><small>Da “${esc(item.origin)}” · ${item.dueWeek - game.week.index > 0 ? `tra ${weeks(item.dueWeek - game.week.index)}` : 'a fine settimana'}</small></span></li>`).join('');
  return `${chainHtml ? `<div class="chain-list">${chainHtml}</div>` : ''}${pending ? `<div class="pending"><span class="section-kicker">CONSEGUENZE IN ARRIVO</span><ul>${pending}</ul></div>` : ''}${resolvedHtml ? `<div class="hq-log-list">${resolvedHtml}</div>` : ''}${reportPanel(state)}`;
}

// What the player's offices allow: every locked power says what it takes.
// The icon of every role the game can give: the Quirinale and the party leadership are crowns, the councils a town.
const ROLE_ICONS = Object.freeze({ premier: 'crown', segretario: 'crown', fondatore: 'crown', presidente: 'crown', 'ex-presidente': 'crown', ministro: 'ministry', vicepremier: 'crown', sottosegretario: 'ministry', assessore: 'town', capogruppo: 'dome', parlamentare: 'dome', commissione: 'dome', 'esecutivo-locale': 'town', consigliere: 'town', 'commissione-ue': 'globe', concluso: 'flag' });
export function renderRolesPanel(state) {
  const { roles, powers, offices } = playerRoles(state);
  // What each office held asks of the player and what it risks (office-rules): the same word, “consigliere” or “assessore”, is not the same job in a comune, a province and a region.
  const sheets = offices.filter(office => office.duties.length || office.risks.length).map(office => `<details class="office-sheet"><summary>${esc(office.label)}</summary><div class="office-sheet-body">${office.duties.length ? `<strong>Cosa comporta</strong><ul>${office.duties.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}${office.risks.length ? `<strong>Rischi</strong><ul>${office.risks.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}</div></details>`).join('');
  return `<div class="role-chips">${roles.map(([id, label]) => `<span class="role-chip role-${esc(id)}">${glyph(ROLE_ICONS[id] ?? 'user', 14)}${esc(label)}</span>`).join('')}</div>
    ${(() => { const item = power => `<li class="${power.enabled ? 'on' : 'off'}">${glyph(power.enabled ? 'shield' : 'clock', 14)}<span><strong>${esc(power.label)}</strong>${power.enabled ? '' : `<small>${esc(power.reason)}</small>`}</span></li>`; const on = powers.filter(power => power.enabled), off = powers.filter(power => !power.enabled); return `<ul class="power-list">${on.map(item).join('') || '<li class="off"><span><strong>Nessun potere speciale ancora</strong></span></li>'}</ul>${off.length ? `<details class="power-locked"><summary>Poteri non ancora a portata (${off.length})</summary><ul class="power-list">${off.map(item).join('')}</ul></details>` : ''}`; })()}${sheets ? `<div class="office-sheets">${sheets}</div>` : ''}`;
}

// Why the indicators moved: the attributed causes of this week and of the last one.
// Why the party's consensus moved in the last poll, and why the country's mood changed.
export function renderConsensusWhy(state) {
  const poll = state.world?.polls?.at(-1);
  const player = state.world?.parties?.find(item => item.isPlayer);
  const row = player ? poll?.results?.find(item => item.partyId === player.id) : null;
  const mood = state.society?.lastWhy?.causes ?? [];
  const rows = list => `<ul>${list.map(item => `<li><span>${esc(item.label)}</span><b class="${item.delta >= 0 ? 'up' : 'down'}">${item.delta >= 0 ? '+' : '−'}${num(Math.abs(item.delta), 1)}</b></li>`).join('')}</ul>`;
  const consensus = row ? `<article class="why-row"><header><strong>Consenso di ${esc(player.label)}: ${num(row.share, 1)}%</strong><b class="${row.delta >= 0 ? 'up' : 'down'}">${row.delta >= 0 ? '+' : '−'}${num(Math.abs(row.delta), 1)}</b></header>${poll.why?.length ? rows(poll.why) : '<ul><li><span>Nessuna causa rilevante: variazione dentro il margine d’errore</span></li></ul>'}</article>` : '';
  const country = mood.length ? `<article class="why-row"><header><strong>Umore del Paese</strong></header>${rows(mood)}</article>` : '';
  return consensus || country ? `<div class="why-block"><span class="section-kicker">SONDAGGIO E PAESE · ULTIMA SETTIMANA</span>${consensus}${country}</div>` : '';
}
// The political memory of the career: what voters, allies and rivals still remember.
export function renderMemoryPanel(state) {
  const game = state.game;
  const balance = memoryBalance(game);
  if (!balance.highlights.length) return '<p class="quiet-copy">Le scelte importanti (leggi, promesse, crisi, rotture, scandali) resteranno qui e peseranno su elezioni, alleanze e rapporti anche anni dopo.</p>';
  return `<div class="memory-balance"><span>Bilancio della memoria: <b class="${balance.net >= 0 ? 'up' : 'down'}">${balance.net >= 0 ? '+' : '−'}${num(Math.abs(balance.net), 1)}</b></span><small>Alle prossime elezioni, nelle candidature, nelle alleanze e nei sondaggi pesa ${balance.net >= 0 ? 'a favore' : 'contro'} di te; ogni ricordo perde metà del peso in circa ${num(2 * ({ facile: 0.85, difficile: 1.3 }[game.difficulty] ?? 1), 1)} anni e le scelte più gravi restano per molti anni.</small></div><ul class="memory-list">${balance.highlights.map(item => `<li class="tone-${esc(item.tone)}">${glyph(item.tone === 'good' ? 'shield' : 'alert', 14)}<span><strong>${esc(item.text)}</strong><small>${esc(MEMORY_KINDS[item.kind]?.label ?? item.kind)} · settimana ${item.week} · peso attuale ${num(item.current, 2)}</small></span></li>`).join('')}</ul>`;
}
export function renderWhyPanel(state) {
  const game = state.game;
  const block = (journal, label) => {
    const entries = journal?.entries ?? [];
    if (!entries.length) return '';
    const metrics = [...new Set(entries.map(entry => entry.metric))];
    return `<div class="why-block"><span class="section-kicker">${label}</span>${metrics.map(metric => {
      const rows = entries.filter(entry => entry.metric === metric).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
      const total = rows.reduce((sum, entry) => sum + entry.delta, 0);
      return `<article class="why-row"><header><strong>${esc(STAT_LABELS[metric])}</strong><b class="${total >= 0 ? 'up' : 'down'}">${total >= 0 ? '+' : '−'}${num(Math.abs(total), 1)}</b></header><ul>${rows.slice(0, 4).map(entry => `<li><span>${esc(entry.source)}</span><b class="${entry.delta >= 0 ? 'up' : 'down'}">${entry.delta >= 0 ? '+' : '−'}${num(Math.abs(entry.delta), 1)}</b></li>`).join('')}</ul></article>`;
    }).join('')}</div>`;
  };
  const html = renderConsensusWhy(state) + block(game.why, `SETTIMANA ${game.week.index} · FINORA`) + block(game.whyLast, `SETTIMANA ${game.whyLast?.week ?? game.week.index - 1} · CHIUSA`);
  return html || '<p class="quiet-copy">Ogni variazione di popolarità, reputazione, influenza e degli altri indicatori comparirà qui con la sua causa.</p>';
}

// The newsroom: political chronicle, headlines and the career diary in one feed.
const NEWS_FILTERS = [['giornale', 'Prima pagina'], ['articoli', 'Articoli'], ['storie', 'Vicende'], ['cronaca', 'Cronaca'], ['radio', 'Radio'], ['testate', 'Testate'], ['diario', 'Il tuo diario'], ['avvisi', 'Avvisi']];
// What of this career makes an article relevant (news-engine.js, whyRelevant): read from the save, never guessed.
export function newsContext(state) {
  const party = (state.dataset?.parties ?? []).find(item => item.id === state.career?.partyId), force = state.world?.parties?.find(item => item.isPlayer), player = state.dataset?.politicians?.find(item => item.id === state.career?.playerId);
  const roles = state.game ? playerRoles(state).roles.map(([id]) => id) : [];
  return { week: state.game?.week.index ?? 0, name: player?.lastName ?? null, partyNames: [...new Set([party?.name, force?.label].filter(Boolean))], region: state.game?.place?.region ?? null, seat: Boolean(state.parliament?.player?.groupId), inGovernment: roles.some(id => ['premier', 'vicepremier', 'ministro', 'sottosegretario'].includes(id)) };
}
export function renderNewsroom(state, wanted = 'giornale', extras = {}) {
  const game = state.game;
  const media = newsMedia(state);
  // (the choices of earlier versions: «Tutto» is the front page, the headlines are part of the chronicle)
  const known = wanted === 'media' ? 'cronaca' : NEWS_FILTERS.some(([id]) => id === wanted) ? wanted : 'giornale', filter = media || ['cronaca', 'diario', 'avvisi'].includes(known) ? known : 'cronaca';
  const ctx = newsContext(state), notices = extras.notices ?? [], waiting = notices.filter(item => item.critical && !item.read).length;
  const tabs = `<div class="segmented news-filter" role="group" aria-label="Sezioni di Informazione">${NEWS_FILTERS.map(([id, label]) => `<button data-news-filter="${id}" class="${filter === id ? 'active' : ''}" aria-pressed="${filter === id}">${label}${id === 'avvisi' && waiting ? ` <b class="news-count">${waiting}</b>` : ''}</button>`).join('')}</div>`;
  if (filter === 'avvisi') return `${tabs}${noticesHtml(notices)}`;
  if (media && ['giornale', 'radio', 'articoli', 'storie', 'testate'].includes(filter)) return `${tabs}${renderNewsroomTabs(state, { filter, category: extras.newsCategory, outlet: extras.newsOutlet, filters: extras.filters ?? {}, ctx })}${filter === 'giornale' ? '' : '<p class="poll-footnote">Articoli, storie e testate sono simulati dai fatti della partita: nessuna dichiarazione o fatto è attribuito a persone reali.</p>'}`;
  // The world events that already have a full article are not repeated in the chronicle, and a headline is listed once.
  const written = new Set(media?.seen ?? []), printed = new Set((media?.articles ?? []).map(item => item.headline.toLowerCase()));
  const items = [
    ...(state.world?.events ?? []).filter(event => !written.has(`mondo:${event.id}`) && !printed.has(String(event.title).toLowerCase())).map(event => ({ kind: 'cronaca', week: event.week, icon: event.icon ?? 'news', tone: event.tone, title: event.title, body: event.body, label: event.chain?.step ? `Sviluppi · ${event.chain.rootTitle ?? 'vicenda in corso'}` : 'Cronaca politica' })),
    ...(state.society?.media?.coverage ?? []).filter(item => !printed.has(String(item.headline).toLowerCase())).map(item => ({ kind: 'cronaca', week: item.week, icon: 'news', tone: item.tone, title: item.headline, body: '', label: item.outlet })),
    ...game.log.map(entry => ({ kind: 'diario', week: entry.week, icon: entry.kind === 'partito' ? 'flag' : entry.kind === 'conseguenza' ? 'route' : 'pin', tone: entry.tone, title: entry.title, body: (entry.lines ?? []).slice(0, 3).join(' · '), label: 'Diario' }))
  ].filter((item, index, list) => item.kind === filter && list.findIndex(other => other.kind === item.kind && other.week === item.week && other.title === item.title) === index).sort((a, b) => b.week - a.week).slice(0, 24);
  // Stories still open: something will follow, the outcome is not known in advance.
  const open = [...new Map((state.world?.chains ?? []).map(chain => [chain.root, chain])).values()].filter(chain => chain.rootTitle);
  const threads = open.length && filter === 'cronaca' ? `<p class="news-threads">${glyph('route', 14)} Vicende aperte: ${open.slice(0, 4).map(chain => `<b>${esc(chain.rootTitle)}</b>`).join(' · ')} — gli sviluppi arrivano nelle prossime settimane.</p>` : '';
  const weeks = [...new Set(items.map(item => item.week))];
  const row = item => `<article class="news-item tone-${esc(item.tone ?? 'neutral')}">${glyph(item.icon, 16)}<div><span class="news-meta">${esc(item.label)}</span><strong>${esc(item.title)}</strong>${item.body ? `<small>${esc(item.body)}</small>` : ''}</div></article>`;
  return `${tabs}<p class="news-lede">${filter === 'diario' ? 'Le tue scelte e i loro effetti, settimana per settimana.' : 'I fatti brevi e i titoli delle testate che non hanno un articolo intero.'}</p>${threads}<div class="newsroom">${weeks.map(week => `<h4 class="news-subhead">Settimana ${week}</h4>${items.filter(item => item.week === week).map(row).join('')}`).join('') || '<p class="quiet-copy">Nessuna notizia per questo filtro.</p>'}</div>${filter === 'diario' ? '' : '<p class="poll-footnote">Cronaca, titoli e testate sono simulati: nessuna dichiarazione o fatto è attribuito a persone reali.</p>'}`;
}

// The career timeline: every milestone, week by week; what happened before shapes what comes next.
const TIMELINE_KINDS = { inizio: ['flag', 'Inizio'], partito: ['flag', 'Partito'], incarico: ['star', 'Incarico'], governo: ['ministry', 'Governo'], legge: ['law', 'Legge'], elezione: ['ballot', 'Elezioni'], decisione: ['target', 'Decisione'], promessa: ['pin', 'Promessa'], sondaggi: ['chart', 'Sondaggi'], fine: ['alert', 'Fine'] };
export function renderCareerTimeline(state, filter = 'tutto') {
  const game = state.game;
  const all = [...(game.timeline ?? [])];
  const count = kind => all.filter(item => item.kind === kind).length;
  const record = [
    ['Settimane', game.week.index], ['Anni di carriera', num(game.week.index / 52, 1)],
    ['Incarichi', all.filter(item => item.kind === 'incarico' && item.tone === 'good').length], ['Elezioni', count('elezione')],
    ['Leggi', all.filter(item => item.kind === 'legge' && item.tone === 'good').length], ['Decisioni chiave', count('decisione')],
    ['Promesse mantenute', all.filter(item => item.kind === 'promessa' && item.tone === 'good').length], ['Partiti cambiati', (game.pastParties ?? []).length]
  ];
  const kinds = ['tutto', ...Object.keys(TIMELINE_KINDS).filter(kind => all.some(item => item.kind === kind))];
  // Newest first by the date of the event (then by the order it was recorded in): the order never depends on when the entry happened to be written.
  const items = all.map((item, index) => ({ item, index })).filter(({ item }) => filter === 'tutto' || item.kind === filter).sort((a, b) => String(b.item.date ?? '').localeCompare(String(a.item.date ?? '')) || b.index - a.index).map(({ item }) => item);
  const years = new Map();
  for (const item of items) { const year = String(item.date ?? '').slice(0, 4) || '—'; years.set(year, [...(years.get(year) ?? []), item]); }
  const body = [...years.entries()].map(([year, entries]) => `<section class="timeline-year"><h3>${esc(year)}</h3><ol>${entries.map(item => { const [icon, label] = TIMELINE_KINDS[item.kind] ?? ['pin', 'Evento']; return `<li class="timeline-entry tone-${esc(item.tone)}"><span class="timeline-icon">${glyph(icon, 15)}</span><div><span class="news-meta">${esc(label)} · S${item.week} · ${esc(formatDate(item.date))}</span><strong>${esc(item.title)}</strong>${item.detail ? `<small>${esc(item.detail)}</small>` : ''}</div></li>`; }).join('')}</ol></section>`).join('');
  // Three different things, kept apart: what is held now (offices in progress), what is expected (election dates already in the calendar, not yet happened) and what happened (the list below).
  const player = state.dataset?.politicians?.find?.(item => item.id === state.career?.playerId);
  const held = (state.dataset?.offices ?? []).filter(item => item.politicianId === player?.id && !item.endDate);
  const expected = upcomingElections(game).slice(0, 3);
  const now = `<div class="timeline-now" data-timeline-now>
      <section aria-label="Incarichi in corso"><h3>In corso adesso</h3>${held.length ? `<ul>${held.map(item => `<li><b>${esc(item.title)}</b><small>${esc(item.institution ?? '')} · dal ${esc(formatDate(item.startDate))}</small></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessun incarico in corso.</p>'}</section>
      <section aria-label="Prossime scadenze"><h3>Previsto</h3>${expected.length ? `<ul>${expected.map(item => `<li><b>${esc(item.label)}${item.early ? ' · anticipate' : ''}</b><small>voto il ${esc(formatDate(item.electionDate))} · non ancora avvenuto</small></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessuna elezione in calendario.</p>'}</section>
    </div><h3 class="timeline-past-title">Accaduto</h3>`;
  return `<div class="track-record">${record.map(([label, value]) => `<div><small>${esc(label)}</small><strong>${esc(value)}</strong></div>`).join('')}</div>
    ${now}
    <div class="segmented timeline-filter" role="group" aria-label="Filtra la cronologia">${kinds.map(kind => `<button data-timeline-filter="${kind}" class="${filter === kind ? 'active' : ''}" aria-pressed="${filter === kind}">${kind === 'tutto' ? 'Tutto' : esc(TIMELINE_KINDS[kind][1])}</button>`).join('')}</div>
    <div class="career-timeline">${body || '<p class="quiet-copy">Nessuna tappa per questo filtro.</p>'}</div>
    <p class="parliament-note">Le tappe restano: partiti lasciati, promesse tradite e cadute di governo pesano su fiducia, sostegno e rapporti negli anni successivi.</p>`;
}

function deadlinesPanel(state, gc) {
  const game = state.game;
  const rows = [];
  const party = game.party;
  if (party?.org && !party.org.founder) rows.push(['crown', 'Congresso ordinario', `tra ${weeks(Math.max(0, party.org.congress.nextWeek - game.week.index))}`]);
  for (const promise of (game.promises ?? []).filter(item => item.status === 'open')) rows.push(['target', `Promessa: ${promise.topic} in ${promise.region}`, `verifica alla settimana ${promise.dueWeek}`]);
  for (const law of (state.parliament?.laws ?? []).filter(item => !['approved', 'rejected', 'lapsed'].includes(item.stage)).slice(0, 2)) rows.push(['law', law.title, 'iter in corso']);
  const extra = rows.length ? `<div class="deadline-list">${rows.map(([icon, title, when]) => `<div>${glyph(icon, 16)}<span><strong>${esc(title)}</strong><small>${esc(when)}</small></span></div>`).join('')}</div>` : '';
  return `${renderElectionCalendar(state)}${extra}<div class="home-section-heading hq-sub-heading"><div><span class="section-kicker">TRAGUARDI</span></div></div>${objectivesPanel(gc)}`;
}

// The Home is the command centre: 1. where you are and the main action; 2. the resources of the week; 3. priorities
// and decisions; 4. what is coming; 5. every area in brief (each card opens its section); then the details, folded.
// 5. The news that concern the career: the last articles and the stories still open, as the newsroom wrote them from the facts of the game. Nothing here when there are none.
// The news that are new and about the career: recent, not read yet, the heaviest first, never the same event twice (closing the summary marks them as read; the archive keeps them).
function newsBand(state) {
  const media = newsMedia(state);
  if (!media) return '';
  const articles = relevantArticles(media, { week: state.game.week.index, region: state.game.place?.region ?? null, seat: Boolean(state.parliament?.player?.groupId), limit: 3 });
  if (!articles.length) return '';
  const stories = media.stories.filter(item => item.status === 'aperta').slice(0, 2);
  const open = stories.length ? `<p class="news-threads">${glyph('route', 14)} Vicende aperte: ${stories.map(item => `<b>${esc(item.title)}</b>`).join(' · ')}</p>` : '';
  const breaking = articles.some(item => item.breaking);
  return band('LA POLITICA 24 · SIMULATA', breaking ? 'Ultima ora' : 'Dalla redazione', 'Le notizie nuove che riguardano la tua carriera o il tuo partito. Quando le hai lette chiudi il riepilogo: non tornano.', `${open}<div class="newsroom articles">${articles.map(item => articleHtml(item, media, { ctx: newsContext(state) })).join('')}</div>`, { className: 'hqc-news', id: 'hq-news-band', extra: `<span class="hqc-news-actions"><button type="button" class="text-link" data-home-news-dismiss="${esc(articles.map(item => item.id).join(','))}">Segna come lette</button><button type="button" class="text-link" data-nav="notizie">Tutte le notizie</button></span>` });
}
// The Home reads from the top, in this order (the first four blocks are what a player needs on a phone):
//   1. who you are and where: role, party (logo and colour), territory, institution, date, and the main action of the moment;
//   2. what to do now: the staff's priorities, the decisions of the week and the deadlines;
//   3. where you stand: the resources, the personal indicators, then consensus, relations, offices, majority and opposition, party and finances;
//   4. what is coming: the elections in the calendar and the next goal;
//   5. the news that concern the career;
//   6. the secondary areas (the country, the territory, the press, memory) and the details, folded.
// A vote the game has already decided, held in the last two weeks in the Chamber of the player and not followed yet: Home offers to follow it live in the Aula (the plain label only: the result is NOT told here,
// it comes out seat by seat in the Aula). Followed (or skipped) once, it is not offered again.
const LOCAL_ASSEMBLIES = Object.freeze({ comune: 'Consiglio comunale', provincia: 'Consiglio provinciale', regione: 'Consiglio regionale', europa: 'Parlamento europeo' });
export function liveVoteOffer(state) {
  if (!state.game) return null;
  const seen = new Set(state.game.flags?.aulaSeen ?? []);
  const today = state.clock?.currentDate ?? '';
  const limit = today ? advanceDays(today, -14) : '';
  const left = state.game.flags?.aulaProgress;
  const resumeOf = id => left?.voteId === id ? { shown: left.shown, total: left.total } : null;
  // A vote the player cast on an open floor is offered again only as a live sitting left half way (the count goes on from where it was); a simulated one has already told its result.
  const liveId = state.game.flags?.aulaLive ?? null;
  const offered = (vote, id) => !vote.floorKey || liveId === id || left?.voteId === id;
  // the chamber of the player (Camera or Senato): a vote the game already decided, held in the last two weeks
  const parliament = state.parliament;
  if (parliament?.player) {
    const chamber = parliament.player.chamber;
    const vote = voteCatalog(parliament).find(item => item.chamber === chamber && item.id && !seen.has(item.id) && offered(item, item.id) && (!item.date || !today || item.date <= today) && (!item.date || !limit || item.date >= limit) && (item.byGroup?.length ?? 0) > 0);
    if (vote) return { id: vote.id, kind: 'nazionale', chamber, assembly: chamber, label: vote.label ?? vote.title ?? 'Votazione in Aula', date: vote.date ?? null, secret: Boolean(vote.secret), resume: resumeOf(vote.id), cast: Boolean(vote.floorKey || liveId === vote.id) };
  }
  // the council, the provincial or regional council, the European Parliament of the institutions of the player: an act closed with a vote of the groups (the giunta does not vote in an Aula)
  for (const inst of state.local?.institutions ?? []) {
    if (inst.status && inst.status !== 'active') continue;
    for (const act of [...(inst.acts ?? [])].reverse()) {
      const vote = act.votes?.at(-1);
      const key = `local:${inst.id}|${act.id}`;
      if (!vote?.byGroup?.length || vote.organ === 'giunta' || !act.closedAt || seen.has(key) || !offered(vote, key)) continue;
      if (today && (act.closedAt > today || (limit && act.closedAt < limit))) continue;
      return { id: key, kind: 'locale', local: `${inst.id}|${act.id}`, chamber: null, assembly: inst.kind, institution: LOCAL_ASSEMBLIES[inst.kind] ?? 'Assemblea', place: inst.name ?? '', label: act.title ?? 'Votazione in Aula', date: act.closedAt, secret: false, resume: resumeOf(key), cast: Boolean(vote.floorKey) };
    }
  }
  return null;
}
function liveVoteBand(state) {
  const offer = liveVoteOffer(state);
  if (!offer) return '';
  const where = offer.kind === 'locale' ? `${offer.institution}${offer.place ? ` · ${offer.place}` : ''}` : 'VOTAZIONE IN AULA';
  const control = offer.kind === 'locale' ? `data-aula-local="${esc(offer.local)}"` : `data-aula-open="${esc(offer.id)}" data-aula-chamber="${esc(offer.chamber)}"`;
  return `<section class="aula-live" data-aula-live data-aula-kind="${esc(offer.kind)}" aria-label="Votazione in Aula"><div><span class="section-kicker">${esc(offer.kind === 'locale' ? where.toUpperCase() : where)}${offer.date ? ` · ${esc(formatDate(offer.date).toUpperCase())}` : ''}</span><strong>${esc(offer.label)}</strong><small>${offer.secret ? 'Voto segreto: ' : ''}${offer.cast ? 'Hai già votato: i seggi votano uno dopo l’altro e l’esito si saprà solo alla fine.' : 'Il presidente di turno aprirà la seduta e i seggi voteranno uno dopo l’altro. L’esito si saprà solo alla fine.'}</small>${offer.resume ? `<small data-aula-resume>Ripresa dal punto in cui l’hai lasciata: ${offer.resume.shown} seggi su ${offer.resume.total}.</small>` : ''}</div><div class="aula-live-actions"><button type="button" class="primary-button aula-follow" ${control} data-aula-live-key="${esc(offer.id)}" data-aula-follow="${esc(offer.id)}">${offer.cast ? 'RIPRENDI LA DIRETTA' : 'SEGUI LA VOTAZIONE IN AULA'}</button><button type="button" class="secondary-button aula-skip" data-aula-dismiss="${esc(offer.id)}">Non seguire</button></div></section>`;
}
export function renderHeadquarters(state, options = {}) {
  const gc = gameContext(state);
  const expanded = options.expanded ?? {};
  const { deadlineBand, electionsBand, goalsBand } = comingParts(state, gc, expanded);
  const cards = summaryCards(state, gc);
  // Read from the top: who you are and what to do first; the days, money, capital and consensus you have; the staff's priorities; the decisions and the activities of the week, side by side;
  // what is coming (deadlines, the next vote, the goals); the news; then the details, folded: where you stand (consensus, relations, offices, majority, party, money) and the other areas.
  // (an area the form of State does not have is not summed up on the Home)
  const form = formOf(state), exists = need => !form || formAllows(form, need);
  const status = cardGroup([exists('elections') || electoralModeOf(form) === 'controllate' ? cards.elezioni : '', cards.relazioni, cards.carriera, exists('parliament') ? cards.parlamento : '', exists('parties') && !(partyRoleBlock(state) && !state.game.party) ? cards.partito : '', cards.finanze].filter(Boolean), { key: 'aree', limit: 99, kicker: 'DOVE SEI', title: 'Consenso, relazioni e cariche', lead: 'Un riepilogo per area: apri la sezione per vedere i dettagli e agire.', noun: 'tutte le aree', className: 'hqc-status-head', expanded });
  const secondary = cardGroup([cards.paese, cards.territorio, cards.media, cards.memoria], { key: 'altre', limit: 99, kicker: 'ALTRE AREE', title: 'Paese, territorio, stampa e memoria', lead: 'Il contesto in cui si svolge la carriera.', noun: 'le altre aree', className: 'hqc-secondary-head', expanded });
  const game = state.game;
  const free = game.flags?.president ? PRESIDENT_ACTIVITIES.length : WEEKLY_ACTIVITIES.filter(activity => !activityProblem(gc.ctx, gc.env, activity, sitOf(gc))).length;
  const articles = newsBand(state);
  const goalsList = objectiveProgress(gc.ctx, gc.env).filter(item => item.available);
  // an alternative career opens on the desk of its role (power-home.js); a classic one keeps the classic command centre. Where the regime abolished the free competition the
  // electoral calendar is not a block of the Home.
  const power = state.regime && !state.regime.ended ? renderPowerHome(state, regimeViewOf({ ...state.regime, week: game.week.index }, { capital: game.resources?.politicalCapital ?? 0, ap: game.week.ap, funds: game.resources?.funds ?? 0 }), { playerName: state.dataset?.politicians?.find(item => item.id === state.career?.playerId)?.displayName ?? '' }) : '';
  const noCompetition = ['monarchia-assoluta', 'dittatura', 'giunta-militare'].includes(state.regime && !state.regime.ended ? state.regime.form : null);
  return `<div class="hq hqc${power ? ' hqc-power' : ''}">${endedBanner(state, gc)}
    ${commandHeader(state, gc, options)}
    ${power}
    ${floorBand(openVotesOf(state), id => state.game.flags?.floorMode?.id === id ? state.game.flags.floorMode.mode : null)}
    ${liveVoteBand(state)}
    ${resourcesBar(state, gc)}
    ${power ? '' : regimeBand(state)}
    ${renderIndependentPath(state, { compact: true })}
    ${prioritiesBand(state, gc, expanded)}
    ${crisisTopicsBand(state)}
    <div class="hqc-board hqc-board-act">
      ${decisionsBand(state, expanded)}
      ${homeFold('attivita', { kicker: 'ATTIVITÀ DELLA SETTIMANA', title: 'Come usi i giorni', icon: 'clock', summary: `${game.week.ap} giorni · ${free} attività` }, activitiesBand(state, gc), { className: 'hqc-foldwrap-act' })}
    </div>
    ${homeFold('conseguenze', { kicker: 'CAUSE ED EFFETTI', title: 'Conseguenze delle tue decisioni', icon: 'target', summary: '' }, renderConsequencesSummary(state, state.civic ?? null), { className: 'hqc-foldwrap-consequences' })}
    ${homeFold('staff', { kicker: 'STAFF · SIMULATO', title: 'Cosa fa il tuo staff', icon: 'users' }, renderStaffBand(state))}
    ${noCompetition ? '' : homeFold('elezioni', { kicker: 'ELEZIONI IN CALENDARIO', title: 'Le tue candidature', icon: 'ballot', summary: candidacyItems(state)[0]?.title ?? '', start: candidacyItems(state)[0]?.live ? 'open' : 'closed' }, electionsBand, { className: 'hqc-foldwrap-elections' })}
    <div class="hqc-board hqc-board-next">
      ${homeFold('scadenze', { kicker: 'SCADENZE', title: 'In arrivo', icon: 'calendar' }, deadlineBand)}
      ${homeFold('traguardi', { kicker: 'TRAGUARDI', title: 'Obiettivi della carriera', icon: 'target', summary: `${goalsList.filter(item => item.done).length} / ${goalsList.length}` }, goalsBand)}
    </div>
    ${homeFold('notizie', { kicker: 'LA POLITICA 24 · SIMULATA', title: 'Dalla redazione', icon: 'news' }, articles)}
    ${detailsBlock(state, gc, { ...options, status, secondary })}
    <footer class="home-footer"><span>POLITICANDO 2026</span><span>Persone e dati istituzionali reali restano in sola lettura (dati verificati); carriera, cittadini, territori, economia, media e relazioni sono simulati.</span></footer></div>`;
}

// The Home of an alternative career: the regime is the setting, so its state, the open decision and the next move come first (the classic modes have none of this).
function regimeBand(state) {
  if (!state.regime) return '';
  const view = regimeViewOf(state.regime, { capital: state.game?.resources?.politicalCapital ?? 0 });
  if (!view) return '';
  const meter = id => view.meters.find(item => item.id === id);
  const bar = item => item ? `<li class="rgh-meter" data-good="${item.good}"><span>${esc(item.label)}</span><i style="--w:${Math.max(0, Math.min(100, item.value))}%"></i><b>${item.value}</b></li>` : '';
  const next = (view.actions ?? []).find(item => item.available);
  const alert = view.coup ? `<p class="rgh-alert" role="status">${glyph('alert', 16)}<span>Si prepara un colpo di Stato: gli appoggi ai congiurati sono al <b>${view.coup.support}</b>%.</span></p>` : view.decision ? `<p class="rgh-alert" role="status">${glyph('alert', 16)}<span><b>${esc(view.decision.title)}</b>: <b>${view.decision.weeksLeft}</b> settimane per decidere.</span></p>` : '';
  const body = `<div class="rgh"><p class="rgh-head"><strong>${esc(view.scenario ?? view.form)}</strong>${view.head ? ` <span>·</span> <span>${esc(view.head.title)}</span> <b>${esc(view.head.name)}</b>` : ''}</p>${alert}<ul class="rgh-meters">${['legitimacy', 'stability', 'loyalty', 'dissent'].map(id => bar(meter(id))).join('')}</ul><p class="rgh-next">${next ? `Prossima mossa possibile: <b>${esc(next.label)}</b>.` : 'Nessuna mossa del regime disponibile ora.'} <button class="secondary-button" data-nav="regime">Apri il Regime ${arrow}</button></p></div>`;
  return homeFold('regime', { kicker: `${esc(view.scenario ?? 'REGIME').toUpperCase()}`, title: 'Il regime questa settimana', icon: 'crown', summary: view.ended ? 'concluso' : '', start: 'open' }, body, { className: 'hqc-foldwrap-regime' });
}

// Pieces of the headquarters reused by the redesigned sections (Carriera, Partito, Agenda).
export function renderPlanner(state) { return planner(state, gameContext(state)); }
export function renderObjectivesPanel(state) { return objectivesPanel(gameContext(state)); }
export function renderSecretaryDesk(state) { return state.game?.party ? secretaryPanel(state) : ''; }
export function renderRelationsPanel(state) { return relationsPanel(state); }
export function renderConsequencesPanel(state) { return consequencesPanel(state); }

export function renderPartyPosition(state, options = {}) {
  const game = state.game;
  const gc = gameContext(state);
  if (!game.party && game.flags?.president) {
    return `<section class="party-position"><div class="home-section-heading"><div><span class="section-kicker">POSIZIONE NEL PARTITO · SIMULAZIONE</span><h2>Sopra le parti</h2></div></div><p class="parliament-note">Durante il mandato il Presidente della Repubblica non può aderire a un partito. L’adesione sarà di nuovo possibile dopo la fine del mandato.</p></section>`;
  }
  if (!game.party && partyRoleBlock(state)) return '';
  if (!game.party) {
    const choices = (options.parties ?? []).map(party => `<option value="${esc(party.id)}">${esc(party.officialName ?? party.name)}${party.source === 'real' ? ' · dato reale verificato' : party.source === 'user' ? ' · creato da te' : ' · simulazione'}</option>`).join('');
    return `<section class="party-position"><div class="home-section-heading"><div><span class="section-kicker">POSIZIONE NEL PARTITO · SIMULAZIONE</span><h2>Sei indipendente</h2></div></div><p class="parliament-note">Aderire a un partito apre candidature di lista, incarichi interni e correnti, ma ti lega a una leadership da convincere. Il partito reale resta un riferimento: la tua posizione interna è simulata.</p><div class="party-join"><label>Partito<select data-party-join>${choices}</select></label><button class="primary-button" data-party-action="join" ${costProblem(game, { ap: 1 }) ? 'disabled' : ''}>Aderisci · 1 giorno</button></div></section>`;
  }
  const party = game.party;
  const leadership = game.relations.find(item => item.id === 'leadership');
  const next = nextPartyRank(game);
  const odds = party.affiliation === 'member' ? partyAdvancementOdds(gc.ctx) : null;
  const cooldown = party.lastRankContestWeek && game.week.index - party.lastRankContestWeek < 3 ? `Nuovo tentativo dalla settimana ${party.lastRankContestWeek + 3}.` : '';
  const blocker = !next ? '' : cooldown || costProblem(game, { ap: 2, capital: 4 });
  const ladder = party.affiliation === 'founder'
    ? `<ol class="party-ladder"><li class="current"><span>${esc(party.rankTitle)}</span></li></ol>`
    : `<ol class="party-ladder">${PARTY_RANKS.map(rank => `<li class="${rank.level < party.rank ? 'done' : rank.level === party.rank ? 'current' : ''}"><span>${esc(rank.title)}</span>${rank.threshold ? `<small>soglia ${rank.threshold}</small>` : ''}</li>`).join('')}</ol>`;
  const currents = [...party.currents].sort((a, b) => b.strength - a.strength).map(current => { const request = current.profile?.requests?.at(-1); return `<div class="party-current ${party.alignedCurrentId === current.id ? 'aligned' : ''}"><div><strong>${esc(current.label)}${party.leaderCurrentId === current.id ? ' <em>guida il partito</em>' : ''}</strong><small>Peso interno ${num(current.strength, 1)}% · rapporto ${num(current.value ?? current.relation, 0)}/100</small><small>${esc(current.profile?.objective ? currentObjectiveLabel(current.profile.objective) : 'Obiettivo in definizione')} · ${esc(current.lastAction ?? 'In attesa di iniziativa')}${request?.status === 'open' ? ` · richiesta: ${esc(request.title)}` : ''}</small>${meter(current.value ?? current.relation)}</div>${party.alignedCurrentId === current.id ? '<span class="hq-tag">LA TUA AREA</span>' : `<button class="secondary-button" data-party-current="${esc(current.id)}" ${costProblem(game, { ap: 1 }) ? 'disabled' : ''}>Schierati · 1 giorno</button>`}</div>`; }).join('');
  const log = game.log.filter(entry => entry.kind === 'partito' || /congresso|partito/i.test(entry.title)).slice(0, 5).map(entry => `<article class="hq-log tone-${esc(entry.tone)}"><time>S${entry.week}</time><div><strong>${esc(entry.title)}</strong>${entry.lines?.length ? `<small>${esc(entry.lines.join(' · '))}</small>` : ''}</div></article>`).join('');
  return `<section class="party-position"><div class="home-section-heading"><div><span class="section-kicker">POSIZIONE NEL PARTITO · SIMULAZIONE</span><h2>${esc(party.rankTitle)}</h2></div><button class="text-link" data-party-action="leave">Lascia il partito</button></div>
    <div class="party-metrics"><div><small>SOSTEGNO INTERNO</small><strong>${num(party.support, 0)}</strong>${meter(party.support, party.support < 25 ? 'danger' : '')}</div>${leadership ? `<div><small>RAPPORTO CON LA LEADERSHIP</small><strong>${num(leadership.value, 0)}</strong>${meter(leadership.value)}</div>` : ''}<div><small>AREA DI RIFERIMENTO</small><strong class="small">${esc(party.currents.find(item => item.id === party.alignedCurrentId)?.label ?? 'Nessuna')}</strong></div></div>
    ${ladder}
    ${next?.threshold ? `<div class="party-contest"><div><strong>Prossimo incarico: ${esc(next.title)} · probabilità stimata ${Math.round((odds?.chance ?? 0) * 100)}%</strong><small>Punteggio ${num(odds?.score ?? 0, 0)} su soglia ${next.threshold}: superarla rende la nomina probabile, non certa. Contano sostegno, leadership, la tua area, influenza, risultati, territorio e salute del partito; l’esito può essere anche un incarico minore, un rinvio o una sconfitta interna.</small></div><button class="primary-button is-hero" data-party-action="contest" ${blocker ? 'disabled' : ''}>Candidati · 2 giorni · 4 cap.</button>${blocker ? `<em>${esc(blocker)}</em>` : ''}</div>` : ''}
    ${party.affiliation === 'member' && next && !next.threshold ? '<div class="hq-note">Sei in direzione nazionale: la segreteria si conquista solo al congresso, candidandoti quando viene convocato.</div>' : ''}
    ${party.support < 25 && party.affiliation === 'member' ? '<div class="hq-note danger">Il sostegno interno è molto basso: sotto quota 20 il partito può avviare un procedimento di espulsione.</div>' : ''}
    <div class="home-section-heading"><div><span class="section-kicker">CORRENTI INTERNE · SIMULATE</span><h3>Equilibri del partito</h3></div></div><div class="party-currents">${currents}</div>
    ${log ? `<div class="hq-log-list">${log}</div>` : ''}
    <p class="parliament-note">Correnti, leadership e incarichi interni sono ruoli di gioco: non rappresentano persone o organi reali del partito.</p></section>
    ${options.withSecretary !== false && playerRoles(state).secretary ? secretaryPanel(state) : ''}`;
}

// The secretary's desk: every control calls a decision the store checks again, with costs and cooldowns.
const secBand = (id, no, title, hint) => `<div class="org-band" data-org-band="${id}"><span class="org-band-no">${no}</span><div><strong>${title}</strong><small>${hint}</small></div></div>`;
function secretaryPanel(state) {
  const game = state.game;
  const party = game.party;
  const org = party.org;
  const week = game.week.index;
  const wait = (key, weeksNeeded) => { const since = party.decisions?.[key]; return since !== undefined && week - since < weeksNeeded ? `di nuovo dalla settimana ${since + weeksNeeded}` : ''; };
  const block = (cost, key, weeksNeeded) => costProblem(game, cost) || (key ? wait(key, weeksNeeded) : '');
  const button = (attrs, label, problem, primary = false) => `<button class="${primary ? 'primary-button' : 'secondary-button'}" ${attrs} ${problem ? `disabled title="${esc(problem)}"` : ''}>${label}</button>${problem ? `<em class="decision-block">${esc(problem)}</em>` : ''}`;
  const current = party.line ?? 'autonoma';
  const lines = Object.entries(PARTY_LINES).map(([id, item]) => `<button class="line-option ${current === id ? 'active' : ''}" data-secretary="line" data-secretary-value="${id}" ${current === id || block({ ap: 1, capital: 3 }, 'line', 8) ? 'disabled' : ''} aria-pressed="${current === id}"><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small></button>`).join('');
  const organs = party.currents.map(item => `<option value="${esc(item.id)}" ${party.organsCurrentId === item.id ? 'selected' : ''}>${esc(item.label)} · peso ${num(item.strength, 1)}%</option>`).join('');
  const rule = party.candidacyRule ?? 'segreteria';
  const rules = Object.entries(CANDIDACY_RULES).map(([id, item]) => `<option value="${id}" ${rule === id ? 'selected' : ''}>${esc(item.label)}</option>`).join('');
  const isActive = id => (org?.investments ?? []).some(entry => entry.id === id && (!entry.untilWeek || entry.untilWeek >= week));
  const investments = PARTY_INVESTMENTS.map(item => {
    const active = isActive(item.id);
    const base = item.requires ? PARTY_INVESTMENTS.find(entry => entry.id === item.requires) : null;
    const missing = base && !isActive(item.requires) ? `Serve prima: ${base.label}` : '';
    const entry = (org?.investments ?? []).find(candidate => candidate.id === item.id && (!candidate.untilWeek || candidate.untilWeek >= week));
    const meta = [item.upkeep ? `${euro(item.upkeep)}/sett. di mantenimento` : '', item.weeks ? `${item.weeks} settimane` : item.oneOff ? 'una tantum' : 'permanente', base ? `potenzia: ${base.label}` : '', item.risk ? 'con un rischio' : ''].filter(Boolean).join(' · ');
    return `<div class="secretary-investment"><div><strong>${esc(item.label)}</strong><small>${esc(item.effect)}</small><small class="invest-note">${esc(meta)}</small></div>${active ? `<span class="hq-tag">IN CORSO${entry?.untilWeek ? ` · fino alla ${entry.untilWeek}` : ''}</span>` : button(`data-secretary="investment" data-secretary-value="${esc(item.id)}"`, `${euro(item.cost)} dalla tesoreria`, missing || costProblem(game, { treasury: item.cost }))}</div>`;
  }).join('');
  const congressIn = org && !org.founder ? org.congress.nextWeek - week : null;
  // what can be decided now, what is waiting, and the register of the decisions already taken (the same cooldowns the store checks)
  const DECISIONS = [['line', 'Linea politica', 8], ['organs', 'Organi e incarichi', 8], ['candidacy', 'Regola delle candidature', 12], ['discipline', 'Disciplina dei parlamentari', 6], ['expel', 'Espulsione dei dissidenti', 16], ['program', 'Programma del partito', 12], ['communication', 'Comunicazione', 6]];
  const readyNow = DECISIONS.filter(([key, , weeksNeeded]) => !wait(key, weeksNeeded));
  const waiting = DECISIONS.filter(([key, , weeksNeeded]) => wait(key, weeksNeeded));
  const taken = DECISIONS.filter(([key]) => party.decisions?.[key] !== undefined).sort((x, y) => party.decisions[y[0]] - party.decisions[x[0]]);
  const agenda = `<div class="secretary-agenda" data-secretary-agenda><div><span class="pp-label">Puoi decidere ora</span><div class="hq-chips">${readyNow.length ? readyNow.map(([, label]) => `<span class="hq-tag">${esc(label)}</span>`).join('') : '<small>Nessuna decisione strategica disponibile: sono tutte in attesa.</small>'}</div></div>${waiting.length ? `<div><span class="pp-label">In attesa</span><div class="hq-chips">${waiting.map(([key, label, weeksNeeded]) => `<span class="hq-chip" title="${esc(wait(key, weeksNeeded))}">${esc(label)} · ${esc(wait(key, weeksNeeded))}</span>`).join('')}</div></div>` : ''}</div>`;
  const register = `<details class="pp-fold secretary-register" data-remember="segreteria-registro"><summary>Registro delle decisioni (${taken.length})</summary>${taken.length ? `<ul class="secretary-history">${taken.map(([key, label, weeksNeeded]) => `<li><span><strong>${esc(label)}</strong><small>decisa alla settimana ${party.decisions[key]}</small></span><em>${wait(key, weeksNeeded) ? esc(wait(key, weeksNeeded)) : 'di nuovo possibile'}</em></li>`).join('')}</ul>` : '<p class="parliament-note">Nessuna decisione presa finora in questa legislatura di partito.</p>'}</details>`;
  const fold = (id, title, hint, inner, icon) => phoneFold(`segreteria-${id}`, { title, hint, icon, wide: 'closed', className: 'secretary-fold' }, inner);
  return `<section class="party-position secretary-desk" data-fold-group><div class="home-section-heading"><div><span class="section-kicker">SEGRETERIA NAZIONALE · SIMULAZIONE</span><h2>Le decisioni del segretario</h2></div><span class="hq-tag">${esc(party.rankTitle)}</span></div>
    <p class="parliament-note">Ogni scelta costa giorni, capitale politico o fondi, cambia i rapporti con le aree interne e si ripercuote su sondaggi, iscritti e coesione. Le decisioni strategiche hanno un intervallo minimo prima di poter essere cambiate.</p>
    ${secBand('riepilogo', '1', 'Riepilogo', 'lo stato del partito prima di decidere')}${ringRow([Number.isFinite(party.support) ? { value: party.support, label: 'Sostegno', sub: 'interno', tone: ringTone(party.support) } : null, org && Number.isFinite(org.cohesion) ? { value: org.cohesion, label: 'Coesione', tone: ringTone(org.cohesion, { good: 65, bad: 45 }) } : null, org && Number.isFinite(org.discipline) ? { value: org.discipline, label: 'Disciplina', tone: ringTone(org.discipline, { good: 60, bad: 35 }) } : null, { value: Math.min(100, Math.max(0, Number(game.resources?.politicalCapital ?? 0))), label: 'Capitale', sub: 'politico', display: String(Math.round(game.resources?.politicalCapital ?? 0)), tone: ringTone(Math.min(100, game.resources?.politicalCapital ?? 0), { good: 40, bad: 10 }) }], { label: 'Stato del partito' })}
    ${agenda}
    ${foldTools('Decisioni del segretario')}
    ${phoneFold('segreteria-linea', { title: 'Linea politica', hint: PARTY_LINES[current]?.label ?? '', icon: 'route', wide: 'open', lead: secBand('strategia', '2', 'Linea politica', 'la decisione strategica: come ti leggono gli altri partiti') }, `<div class="secretary-block"><h3>${glyph('route', 16)} Linea politica</h3><small>1 giorno · 3 capitale · ogni 8 settimane. Gli altri partiti la leggono come la tua strategia; ogni area interna ne preferisce una.</small><div class="line-options">${lines}</div>${wait('line', 8) ? `<em class="decision-block">Linea cambiata di recente: ${esc(wait('line', 8))}</em>` : ''}</div>`)}
    ${fold('organi', 'Organi, candidature e disciplina', 'chi guida, chi si candida, quanto è compatto il gruppo', `
    <div class="secretary-grid">
      <div class="secretary-block"><h3>${glyph('crown', 16)} Organi e incarichi</h3><small>La scelta indica la guida, ma i portafogli vengono distribuiti considerando peso, lealtà, memoria e richieste delle correnti. 1 giorno · 2 capitale · ogni 8 settimane.</small><div class="secretary-row"><select data-secretary-select="organs">${organs}</select>${button('data-secretary="organs"', 'Assegna', block({ ap: 1, capital: 2 }, 'organs', 8))}</div>${org.currentPortfolios ? `<small>Portafogli: ${Object.entries(org.currentPortfolios.portfolios ?? {}).map(([role, id]) => `${esc(role)} → ${esc(party.currents.find(item => item.id === id)?.label ?? id)}`).join(' · ')}</small>` : ''}</div>
      <div class="secretary-block"><h3>${glyph('ballot', 16)} Candidature</h3><small>${esc(CANDIDACY_RULES[rule].detail)} 2 capitale · ogni 12 settimane.</small><div class="secretary-row"><select data-secretary-select="candidacy">${rules}</select>${button('data-secretary="candidacy"', 'Applica', block({ capital: 2 }, 'candidacy', 12))}</div></div>
      <div class="secretary-block"><h3>${glyph('dome', 16)} Disciplina dei parlamentari</h3><small>Il gruppo si compatta (+6 sostegno, +4 coesione), i contatti personali si raffreddano. 1 giorno · 3 capitale · ogni 6 settimane.</small>${button('data-secretary="discipline"', 'Richiama alla disciplina', block({ ap: 1, capital: 3 }, 'discipline', 6))}</div>
      <div class="secretary-block"><h3>${glyph('split', 16)} Dissidenti</h3><small>Coesione +10, ma il 2% degli iscritti se ne va, l’area rivale ti è ostile e la stampa ne parla. 4 capitale · ogni 16 settimane.</small>${button('data-secretary="expel"', 'Espelli i dissidenti', block({ capital: 4 }, 'expel', 16))}</div>
      ${congressIn !== null ? `<div class="secretary-block"><h3>${glyph('users', 16)} Congresso</h3><small>Prossimo congresso tra ${weeks(Math.max(0, congressIn))}. Anticiparlo mette subito la tua segreteria al voto degli iscritti. 4 capitale.</small>${button('data-secretary="congress"', 'Convoca un congresso anticipato', congressIn <= 2 ? 'Il congresso è già alle porte' : costProblem(game, { capital: 4 }))}</div>` : ''}
    </div>
    `, 'crown')}
    ${fold('programma', 'Programma e comunicazione', 'che cosa propone il partito e come lo racconta', `
    <div class="secretary-grid">
      <form class="secretary-block" data-party-program-form><h3>${glyph('target', 16)} Programma del partito</h3><small>Fino a quattro priorità. Ogni area interna le confronta con i suoi temi (${party.currents.map(current => `${esc(current.label)}: ${(CURRENT_AREAS[current.id] ?? []).map(id => esc(AREA_BY_ID[id]?.label.toLowerCase())).join(', ')}`).join(' · ')}). Governare sui temi del programma tiene unito il partito. 1 giorno · 2 capitale · ogni 12 settimane.</small>
        <div class="program-options">${POLICY_AREAS.map(item => `<label class="agenda-option"><input type="checkbox" name="program" value="${item.id}" ${party.program?.areas?.includes(item.id) ? 'checked' : ''} /><span>${esc(item.label)}</span></label>`).join('')}</div>
        <button class="secondary-button" type="submit" ${wait('program', 12) ? 'disabled' : ''}>Approva il programma</button>${wait('program', 12) ? `<em class="decision-block">Programma cambiato di recente: ${esc(wait('program', 12))}</em>` : ''}</form>
      <div class="secretary-block"><h3>${glyph('megaphone', 16)} Comunicazione</h3><small>Lo stile agisce ogni settimana su reputazione, notorietà e tono della stampa. 1 capitale · ogni 6 settimane.</small><div class="line-options">${Object.entries(COMMUNICATION_STYLES).map(([id, item]) => `<button class="line-option ${party.communication === id ? 'active' : ''}" data-communication="${id}" ${party.communication === id || wait('communication', 6) ? 'disabled' : ''} aria-pressed="${party.communication === id}"><strong>${esc(item.label)}</strong><small>${esc(item.detail)}</small></button>`).join('')}</div></div>
    </div>
    `, 'target')}
    ${org ? fold('investimenti', 'Investimenti', 'attività operative a carico della tesoreria', `<div class="secretary-block"><h3>${glyph('res:treasury', 16)} Investimenti del partito</h3><small>Tesoreria disponibile: ${euro(org.treasury.balance)}.</small><div class="secretary-investments">${investments}</div></div>`, 'money') : ''}
    ${register}
    <div class="hq-links"><button class="text-link" data-nav="sondaggi" data-obs-view="alleanze">Alleanze con gli altri partiti ${arrow}</button><button class="text-link" data-nav="finanze">Bilancio e priorità della tesoreria ${arrow}</button><button class="text-link" data-nav="territori">Territori e sezioni ${arrow}</button></div>
  </section>`;
}

// «Candidati» in the calendar: straight to the procedure of that vote, or the exact reason why the player cannot stand.
function candidateLink(state, entry) {
  const access = candidacyAccess(state, entry);
  return access.ok ? `<button class="text-link" data-campaign-goto="${esc(entry.type)}" data-campaign-goto-id="${esc(entry.id)}">Candidati ${arrow}</button>` : `<span class="eh-blocked"><button class="text-link" disabled aria-disabled="true" title="${esc(access.reason)}">Candidati</button><small class="eh-block-reason" role="status">Non puoi candidarti: ${esc(access.reason)}</small></span>`;
}
