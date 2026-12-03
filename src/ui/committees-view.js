// The territorial committees of the party (Partito → Territorio): the player's own chain Region → Province → Comune,
// every committee with state, strength, members, volunteers, local consensus, loyalty and leader, the actions that
// change them, and new committees to found on the ISTAT map.
import { humanLabel } from '../core/identity.js?v=20261126-3';
import { COMMITTEE_ACTIONS, COMMITTEE_LEVELS, COMMITTEE_STATES, committeeActionCost, committeeProfile, committeeStrength, committeeSummary, ensureStructure, leaderStance, PARTY_SCALES, SEAT_TIERS, territorialControl } from '../core/committee-engine.js?v=20261126-3';
import { costProblem } from '../core/career-engine.js?v=20261126-3';
import { isPartyLeader } from '../core/organization-engine.js?v=20261126-3';
import { glyph, territoryTile, territoryVisual } from './visuals.js?v=20261126-3';
import { planAddButton } from './plan-view.js?v=20261126-3';
import { arrow, badge, bar, card, esc, euro, kpi, num } from './sections-kit.js?v=20261126-3';

const STATE_ORDER = ['fondazione', 'crescita', 'consolidamento', 'crisi', 'perdita-controllo', 'dissoluzione'];
// One filter for each state the engine defines (COMMITTEE_STATES), plus «Tutti»; the dissolved ones are «Sciolti». The id of a filter is the state itself.
export const ALL_REGIONS = 'tutte';
export const COMMITTEE_FILTERS = Object.freeze([['tutti', 'Tutti'], ...STATE_ORDER.map(status => [status, status === 'dissoluzione' ? 'Sciolti' : COMMITTEE_STATES[status].label])]);
// A filter saved by an older version («attivi», «problemi», «sciolti») or an unknown value reads as the closest one.
export const normalizeCommitteeFilter = filter => STATE_ORDER.includes(filter) ? filter : filter === 'sciolti' ? 'dissoluzione' : filter === 'problemi' ? 'crisi' : 'tutti';
const costLabel = cost => [cost.ap ? `${cost.ap} ${cost.ap === 1 ? 'giorno' : 'giorni'}` : '', cost.capital ? `${cost.capital} cap.` : '', cost.funds ? euro(cost.funds) : '', cost.treasury ? `${euro(cost.treasury)} dalla tesoreria` : ''].filter(Boolean).join(' · ');
// One person per committee: the one recruited in the internal life (his name), «Tu», or nobody for a committee still without a manager.
export const leaderName = committee => committee.leader?.player ? 'Tu' : committee.leader?.vacant ? 'Nessun responsabile' : committee.leader?.person?.displayName ? committee.leader.person.displayName : committee.leader?.label ? humanLabel(committee.leader.label, `${committee.id}|responsabile`, { region: committee.region }) : '—';
const toneOf = status => COMMITTEE_STATES[status]?.tone ?? 'neutral';

const COOLDOWN_REASON = { iniziativa: ['lastInitiativeWeek', 3, 'Un’iniziativa c’è già stata da poco.'], forma: ['trainedWeek', 6, 'I volontari sono stati formati da poco.'], raccolta: ['lastFundraiserWeek', 4, 'Una raccolta fondi c’è già stata da poco.'] };
function actionButton(game, committee, actionId, { leader = false } = {}) {
  const spec = { ...COMMITTEE_ACTIONS[actionId], cost: committeeActionCost(committee, actionId) };
  const [field, weeks, why] = COOLDOWN_REASON[actionId] ?? [];
  const extra = (field && committee[field] !== undefined && game.week.index - committee[field] < weeks ? why : '')
    || (actionId === 'recluta' && committee.recruitUntil >= game.week.index ? 'La campagna di tesseramento è già in corso.' : '')
    || (actionId === 'sede' && (committee.seat ?? 0) >= SEAT_TIERS.length - 1 ? 'La sede è già di proprietà.' : '')
    || (actionId === 'delega' && !leader ? 'Solo chi guida il partito.' : '')
    || (actionId === 'delega' && committee.leader?.player ? 'Guidi tu questo comitato.' : '');
  const weekGap = extra || (actionId === 'rilancia' && committee.lastVisitWeek !== null && game.week.index - committee.lastVisitWeek < 2 ? 'Ci sei stato da poco.' : '');
  const problem = weekGap || (actionId === 'commissaria' && !leader ? 'Solo chi guida il partito.' : '') || (actionId === 'commissaria' && !['crisi', 'perdita-controllo'].includes(committee.status) ? 'Solo per comitati in crisi o fuori controllo.' : '') || (actionId === 'responsabile' && committee.leader?.player ? 'Guidi tu questo comitato.' : '') || costProblem(game, spec.cost) || (game.status === 'ended' ? 'Carriera conclusa.' : '');
  const button = `<button type="button" class="secondary-button" data-committee-action="${actionId}" data-committee-id="${esc(committee.id)}" ${problem ? `disabled title="${esc(problem)}"` : `title="${esc(spec.detail)}"`}>${esc(spec.label)} <small>${esc(costLabel(spec.cost))}</small></button>`;
  // The four operations that make sense in a series (rally the volunteers, fund the activities, recruit, relaunch) can also be added to the plan of the week.
  return !problem && ['rilancia', 'mobilita', 'finanzia', 'recluta'].includes(actionId) ? `<span class="plan-pair">${button}${planAddButton({ kind: 'committee', action: actionId, id: committee.id }, '+ Piano')}</span>` : button;
}

const SEAT_UPKEEP_LEVEL = { regione: 0, provincia: 1.6, comune: 1 };
function committeeCard(game, committee, { leader, expanded = false, currents = [], party = null } = {}) {
  ensureStructure(committee);
  const stance = party && !committee.leader?.player ? leaderStance(committee, { party, cadre: (party.life?.cadres ?? []).find(item => item.committeeId === committee.id && item.status !== 'uscito') ?? null }) : null;
  const profile = committeeProfile(committee);
  const seat = SEAT_TIERS[committee.seat] ?? SEAT_TIERS[0];
  const upkeep = Math.round(seat.upkeep * (SEAT_UPKEEP_LEVEL[committee.level] ?? 1));
  const strength = committeeStrength(committee);
  const area = currents.find(item => item.id === committee.leader?.currentId);
  const dissolved = committee.status === 'dissoluzione';
  const actions = dissolved
    ? `<button type="button" class="secondary-button" data-committee-action="fonda" data-committee-level="${esc(committee.level)}" data-committee-name="${esc(committee.name)}" data-committee-region="${esc(committee.region)}" data-committee-unit="${esc(committee.unitCode ?? '')}" data-committee-unit-type="${esc(committee.unitType ?? '')}" data-committee-municipality="${esc(committee.municipalityCode ?? '')}" ${costProblem(game, COMMITTEE_ACTIONS.fonda.cost) || committee.level === 'regione' ? 'disabled' : ''}>Rifonda <small>${esc(costLabel(COMMITTEE_ACTIONS.fonda.cost))}</small></button>`
    : '';
  const last = committee.history?.[0];
  const visual = territoryVisual(committee.level);
  const main = dissolved ? actions : ['rilancia', 'mobilita', 'finanzia', 'recluta'].map(id => actionButton(game, committee, id, { leader })).join('');
  const more = dissolved ? '' : `<div class="cm-actions">${['iniziativa', 'forma', 'raccolta', 'sede', ...(leader ? ['delega'] : []), ...(committee.leader?.player ? [] : ['responsabile']), ...(leader && ['crisi', 'perdita-controllo'].includes(committee.status) ? ['commissaria'] : [])].map(id => actionButton(game, committee, id, { leader })).join('')}</div>`;
  const facts = `<dl class="cm-facts">
      <div><dt>Iscritti</dt><dd>${num(committee.members, 0)}</dd></div>
      <div><dt>Volontari attivi</dt><dd>${num(committee.activists, 0)}${committee.mobilizedUntil && committee.mobilizedUntil >= game.week.index ? ' · mobilitati' : ''}</dd></div>
      <div><dt>Organizzazione</dt><dd>${num(committee.organization, 0)}/100${committee.fundedUntil && committee.fundedUntil >= game.week.index ? ' · finanziata' : ''}</dd></div>
      <div><dt>Consenso locale</dt><dd title="Indice 0–100: 50 è in linea con la media nazionale del partito">${num(committee.consensus, 0)}/100</dd></div>
      <div><dt>Volontari: qualità</dt><dd>${num(committee.quality, 0)}/100<small>stanchezza ${num(committee.fatigue, 0)}/100</small></dd></div>
      <div><dt>Attività locale</dt><dd>${num(committee.activity, 0)}/100${committee.recruitUntil && committee.recruitUntil >= game.week.index ? ' · tesseramento aperto' : ''}</dd></div>
      <div><dt>Sede</dt><dd>${esc(seat.label)}${upkeep ? `<small>${euro(upkeep)}/sett. dalla tesoreria</small>` : ''}</dd></div>
      <div><dt>Fedeltà a te</dt><dd>${num(committee.loyalty, 0)}/100<small>autonomia ${num(committee.autonomy, 0)}/100</small></dd></div>
      <div><dt>Raccolti finora</dt><dd>${euro(committee.raised ?? 0)}</dd></div>
      <div><dt>Responsabile</dt><dd>${esc(leaderName(committee))}${area ? `<small>area: ${esc(area.label)}</small>` : ''}${stance && !dissolved ? `<small class="cm-stance tone-${stance.tone}" title="${esc(stance.reasons.join(' · '))}">${esc(stance.label)} · peso politico ${Math.round(stance.weight * 100)}/100</small>` : ''}</dd></div>
    </dl>
    ${expanded ? `<p class="sx-note">${esc(COMMITTEE_STATES[committee.status].detail)}${last ? ` Ultimo fatto (S${last.week}): ${esc(last.text.toLowerCase())}.` : ''}</p>` : last ? `<p class="sx-note">S${last.week}: ${esc(last.text)}</p>` : ''}`;
  // Compact by default: name, level, territory, state, the person in charge and the main actions on the first line; the figures, the history and the other actions fold under «Dettagli».
  return `<article class="cm-card cm-compact tone-${toneOf(committee.status)} ${committee.leader?.player ? 'is-mine' : ''}" style="--lv:${esc(visual.color)}" data-level="${esc(committee.level)}" data-status="${esc(committee.status)}" data-region="${esc(committee.region)}">
    <header>${territoryTile(committee.level, 'sm')}<div><span class="section-kicker">${esc(COMMITTEE_LEVELS[committee.level].label.toUpperCase())}${committee.unitType && committee.level === 'provincia' ? ` · ${esc(committee.unitType.toUpperCase())}` : ''} · ${esc(committee.region)}</span><h4>${esc(committee.name)}</h4><small class="cm-lead">${dissolved ? 'Comitato sciolto' : `Responsabile: ${esc(leaderName(committee))}${stance ? ` · ${esc(stance.label)}` : ''}`}</small></div><span class="cm-badges">${badge(COMMITTEE_STATES[committee.status].label, toneOf(committee.status))}${dissolved ? '' : badge(`${profile.tier}${profile.trend === 'stabile' ? '' : ` · ${profile.trend}`}`, profile.trend === 'declino' || profile.tier === 'fragile' ? 'warn' : profile.trend === 'crescita' || profile.tier === 'forte' ? 'good' : 'neutral')}</span></header>
    <div class="cm-strength" style="--p:${dissolved ? 0 : strength}"><span class="cm-ring" role="img" aria-label="${esc(`Forza organizzativa ${dissolved ? 0 : strength} su 100`)}"><b>${dissolved ? '—' : strength}</b></span><div><span>Forza organizzativa</span>${bar(strength, strength >= 60 ? 'good' : strength < 35 ? 'bad' : 'warn')}</div></div>
    ${dissolved ? '' : `<ul class="cm-mini" aria-label="Indicatori principali"><li><small>Iscritti</small><b>${num(committee.members, 0)}</b></li><li><small>Volontari</small><b>${num(committee.activists, 0)}</b></li><li><small>Organizzazione</small><b>${num(committee.organization, 0)}</b></li><li><small>Consenso</small><b>${num(committee.consensus, 0)}</b></li><li class="cm-mini-lead"><small>Responsabile</small><b>${esc(leaderName(committee))}</b></li></ul>`}
    <div class="cm-actions">${main}</div>
    <details class="cm-details" data-remember="committee-details-${expanded ? "chain" : "list"}-${esc(committee.id)}"><summary>Dettagli e altre azioni</summary>${facts}${more}</details>
  </article>`;
}

function chain(game, committees, home, options) {
  const regional = committees.find(item => item.level === 'regione' && item.region === home.region);
  const comune = committees.find(item => item.level === 'comune' && item.region === home.region && item.name === home.municipality);
  const provinceCode = home.provinceCode ?? comune?.unitCode ?? null;
  const province = committees.find(item => item.level === 'provincia' && item.region === home.region && item.unitCode === provinceCode);
  home = { ...home, provinceCode, provinceName: home.provinceName ?? province?.name ?? null };
  const steps = [[regional, 'regione', home.region], [province, 'provincia', home.provinceName], [comune, 'comune', home.municipality]].filter(([, , name]) => name);
  return `<div class="cm-chain">${steps.map(([committee, level, name]) => committee ? committeeCard(game, committee, { ...options, expanded: true }) : `<article class="cm-card cm-compact is-missing" style="--lv:${esc(territoryVisual(level).color)}"><header>${territoryTile(level, 'sm')}<div><span class="section-kicker">${esc(COMMITTEE_LEVELS[level].label.toUpperCase())}</span><h4>${esc(name)}</h4></div>${badge('Nessun comitato')}</header><p class="sx-note">Il partito non ha un comitato qui: fondarlo porta volontari e radicamento alla prossima campagna.</p><div class="cm-actions">${level === 'regione' ? '<small>Le federazioni regionali nascono dalle sezioni del partito (attività “Apri o rilancia una sezione”).</small>' : `<button type="button" class="secondary-button" data-committee-action="fonda" data-committee-level="${level}" data-committee-name="${esc(name)}" data-committee-region="${esc(home.region)}" data-committee-unit="${esc(home.provinceCode ?? '')}" data-committee-unit-type="" data-committee-municipality="${esc(level === 'comune' ? home.municipalityCode ?? '' : '')}" ${costProblem(game, COMMITTEE_ACTIONS.fonda.cost) ? 'disabled' : ''}>${esc(COMMITTEE_ACTIONS.fonda.label)} <small>${esc(costLabel(COMMITTEE_ACTIONS.fonda.cost))}</small></button>`}</div></article>`).join('')}</div>`;
}

// Founding a committee anywhere in Italy: Region → Province → Comune, from the ISTAT lists (the region of a comune is the one of its province). The level founded is the lowest one chosen;
// the cost is paid once and a new committee has no manager until one is recruited.
// What the party already has, told apart by the ISTAT codes: a dissolved committee does not count (its place is free again at once). A comune is told by its code; the name is the fallback ONLY for the records of before the
// codes were kept (and only inside the same province), so two comuni with the same name in different provinces are never confused.
const liveOf = committees => committees.filter(item => item.status !== 'dissoluzione');
const hasRegional = (live, region) => live.some(item => item.level === 'regione' && item.region === region);
const hasProvincial = (live, region, unit) => live.some(item => item.level === 'provincia' && item.region === region && item.unitCode === unit.code);
const hasComunal = (live, region, unit, place) => live.some(item => item.level === 'comune' && item.region === region && (item.municipalityCode ? item.municipalityCode === place.code : item.name === place.name && item.unitCode === unit.code));
function foundingPanel(game, { committees, units, municipalities, home, found }) {
  if (!units.length) return '';
  const live = liveOf(committees);
  // The comuni of every province that the party has not got yet (nothing is listed that cannot be founded), counted once.
  const freePlaces = new Map();
  const freeIn = unit => { if (!freePlaces.has(unit.code)) freePlaces.set(unit.code, municipalities ? municipalities.filter(item => item.unit === unit.code && !hasComunal(live, unit.gameRegion, unit, item)).sort((a, b) => a.name.localeCompare(b.name, 'it')) : []); return freePlaces.get(unit.code); };
  // A province is listed while something can still be founded in it: its own committee, or a comune.
  const unitFoundable = unit => !hasProvincial(live, unit.gameRegion, unit) || (municipalities ? freeIn(unit).length > 0 : false);
  const regionFoundable = name => !hasRegional(live, name) || units.some(unit => unit.gameRegion === name && unitFoundable(unit));
  const regions = [...new Set(units.map(unit => unit.gameRegion))].filter(regionFoundable).sort((a, b) => (b === home.region) - (a === home.region) || a.localeCompare(b, 'it'));
  if (!regions.length) return `<section class="cm-found" aria-label="Fonda un nuovo comitato"><strong class="cm-found-title">Fonda un nuovo comitato</strong><small class="cm-found-note" data-found-complete>Il partito ha già un comitato in ogni territorio.</small></section>`;
  const region = regions.includes(found.region) ? found.region : regions.includes(home.region) ? home.region : regions[0];
  const regionUnits = units.filter(unit => unit.gameRegion === region && unitFoundable(unit)).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  const canFoundRegional = !hasRegional(live, region);
  const homeUnit = region === home.region ? regionUnits.find(unit => unit.code === home.provinceCode) ?? null : null;
  // The choice of the player when it can still be made; otherwise the first thing that can be founded (never a state with nothing to found and a disabled button).
  const wanted = found.unit !== undefined ? found.unit : homeUnit?.code ?? '';
  const unitChosen = regionUnits.find(item => item.code === wanted) ?? (canFoundRegional ? null : regionUnits[0] ?? null);
  const places = unitChosen ? freeIn(unitChosen) : [];
  const provinceFree = unitChosen ? !hasProvincial(live, region, unitChosen) : false;
  const place = unitChosen ? places.find(item => item.code === found.municipality) ?? (provinceFree ? null : places[0] ?? null) : null;
  const level = place ? 'comune' : unitChosen ? 'provincia' : 'regione';
  const name = place?.name ?? unitChosen?.name ?? region;
  const exists = level === 'regione' ? !canFoundRegional : level === 'provincia' ? !provinceFree : false;
  const problem = exists ? `Il partito ha già il comitato ${COMMITTEE_LEVELS[level].label.toLowerCase().replace('comitato ', '')} di ${name}.` : costProblem(game, COMMITTEE_ACTIONS.fonda.cost) || (game.status === 'ended' ? 'Carriera conclusa.' : '');
  const unitSelect = `<label>Provincia<select data-view-filter-select="found-unit">${canFoundRegional ? `<option value="" ${unitChosen ? '' : 'selected'}>Nessuna: comitato regionale</option>` : ''}${regionUnits.map(item => `<option value="${esc(item.code)}" ${unitChosen?.code === item.code ? 'selected' : ''}>${esc(item.name)} · ${esc(item.type)}</option>`).join('')}</select></label>`;
  const placeSelect = !unitChosen ? '' : municipalities ? `<label>Comune<select data-view-filter-select="found-municipality">${provinceFree ? `<option value="" ${place ? '' : 'selected'}>Nessuno: comitato provinciale</option>` : ''}${places.map(item => `<option value="${esc(item.code)}" ${place?.code === item.code ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select></label>` : `<button type="button" class="secondary-button" data-committee-load="municipalities">Carica i comuni ISTAT</button>`;
  return `<section class="cm-found" aria-label="Fonda un nuovo comitato"><strong class="cm-found-title">Fonda un nuovo comitato</strong>
    <label>Regione<select data-view-filter-select="found-region">${regions.map(item => `<option value="${esc(item)}" ${item === region ? 'selected' : ''}>${esc(item)}${item === home.region ? ' · casa tua' : ''}</option>`).join('')}</select></label>${unitSelect}${placeSelect}
    <button type="button" class="primary-button" data-committee-found="nuovo" data-committee-level="${esc(level)}" data-committee-name="${esc(name)}" data-committee-region="${esc(region)}" data-committee-unit="${esc(unitChosen?.code ?? '')}" data-committee-unit-type="${esc(unitChosen?.type ?? '')}" data-committee-unit-name="${esc(unitChosen?.name ?? '')}" data-committee-municipality="${esc(place?.code ?? '')}" ${problem ? `disabled title="${esc(problem)}"` : ''}>Fonda il ${esc(COMMITTEE_LEVELS[level].label.toLowerCase())} di ${esc(name)} <small>${esc(costLabel(committeeActionCost({ level }, 'fonda')))}</small></button>
    <small class="cm-found-note">${problem ? esc(problem) : 'Il nuovo comitato nasce senza responsabile: ne recluti uno dalla Vita interna.'}</small></section>`;
}

export function renderCommitteesPanel(state, { units = [], municipalities = null, home = {}, filter: filterInput = 'tutti', region = '', found = {} } = {}) {
  const filter = normalizeCommitteeFilter(filterInput);
  const game = state.game;
  const party = game?.party;
  const org = party?.org;
  if (!org) return '<p class="sx-empty">Sei indipendente: nessun comitato alle spalle. Aderendo a un partito entri nella sua rete territoriale.</p>';
  const committees = org.committees ?? [];
  if (!committees.length) return `<div class="sx-empty-block"><p>${units.length ? 'Preparo i comitati sul territorio…' : 'Carico i territori ISTAT per costruire i comitati del partito…'}</p></div>`;
  const leader = isPartyLeader(party);
  const summary = committeeSummary(org);
  const currents = party.currents ?? [];
  const options = { leader, currents, party };
  const control = territorialControl(party, { region: home.region });
  const regions = [...new Set(committees.map(item => item.region))].sort((a, b) => (b === home.region) - (a === home.region) || a.localeCompare(b, 'it'));
  // «Tutte le regioni» (the value ALL_REGIONS): the network of every committee of the party in Italy, which a click on a state pill of the summary turns on.
  const allRegions = region === ALL_REGIONS;
  const selectedRegion = allRegions ? ALL_REGIONS : regions.includes(region) ? region : home.region ?? regions[0];
  const regionLabel = allRegions ? 'Tutte le regioni' : selectedRegion;
  const matches = committee => filter === 'tutti' || committee.status === filter;
  // The count of each filter is the one of the region shown: it follows the region that is selected.
  const ofRegion = allRegions ? committees : committees.filter(item => item.region === selectedRegion);
  const countOf = id => id === 'tutti' ? ofRegion.length : ofRegion.filter(item => item.status === id).length;
  const inRegion = ofRegion.filter(matches).sort((a, b) => (allRegions ? a.region.localeCompare(b.region, 'it') : 0) || ['regione', 'provincia', 'comune'].indexOf(a.level) - ['regione', 'provincia', 'comune'].indexOf(b.level) || committeeStrength(b) - committeeStrength(a));
  // New committees: the provinces of the selected region still without one, and the comuni of the player's province.
  const foundPanel = foundingPanel(game, { committees, units, municipalities, home, found });
  // The pills of the summary count the committees of all Italy and are filters: a click shows every committee of that state in the network (all the regions); «Tutti» takes the whole network back.
  const pill = (id, label, count, tone) => `<button type="button" class="cm-chip tone-${tone}${filter === id && allRegions ? ' active' : ''}" data-view-filter="comitati" data-view-filter-value="${id}" data-view-filter-also="comitati-regione=${ALL_REGIONS}" data-chip-count="${count}" aria-pressed="${filter === id && allRegions}"><b>${count}</b>${esc(label)}</button>`;
  const statusChips = [pill('tutti', 'Tutti', committees.length, 'neutral'), ...STATE_ORDER.map(status => pill(status, status === 'dissoluzione' ? 'Sciolti' : COMMITTEE_STATES[status].label, committees.filter(item => item.status === status).length, toneOf(status)))].join('');
  return `<div class="cm-panel">
    <div class="cm-kpis">${kpi({ label: 'Comitati attivi', value: `${summary.active}<small>/${summary.total}</small>` })}${kpi({ label: 'Forza media', value: `${summary.strength}/100`, bar: summary.strength, tone: summary.strength >= 60 ? 'good' : summary.strength < 35 ? 'bad' : '' })}${kpi({ label: 'Iscritti nei comitati locali', value: num(summary.members, 0) })}${kpi({ label: 'Volontari attivi', value: `${num(summary.activists, 0)}<small> · qualità ${summary.quality}/100</small>` })}${kpi({ label: 'Sedi e raccolta', value: `${summary.seats}<small> sedi · ${euro(summary.upkeep)}/sett. di costi · ${euro(summary.raised)}/sett. raccolti</small>` })}${kpi({ label: 'Rete', value: `${summary.strong}<small> forti · ${summary.growing} in crescita · ${summary.declining} in declino · ${summary.fragile} fragili</small>` })}${control ? kpi({ label: 'Controllo del territorio', value: `${control.index}<small>/100 · ${control.byStance.tuo + control.byStance['con-te']} con te · ${control.byStance.distante + control.byStance.contro} distanti o contro</small>`, bar: control.index, tone: control.index >= 65 ? 'good' : control.index < 40 ? 'bad' : '' }) : ''}</div>
    <div class="cm-chips">${statusChips}</div>
    ${foundPanel}
    ${card({ kicker: 'IL TUO TERRITORIO · SIMULAZIONE', title: `${home.municipality ?? ''}${home.provinceName ? `, ${home.provinceName}` : ''} · ${home.region ?? ''}`, body: `${chain(game, committees, home, options)}<p class="sx-note">Alle elezioni i comitati del territorio del voto portano volontari, organizzazione, peso nella scelta dei candidati e consenso locale; un comitato fuori controllo lavora contro di te. Ogni responsabile segue un’area del partito (o te): se è con te porta volontari, preferenze e candidature, se è distante o contro no. Il controllo del territorio conta alle candidature, al congresso, nei rapporti con le aree e nelle promozioni.</p>` })}
    ${card({ kicker: 'RETE DEI COMITATI', title: regionLabel, action: '', body: `<div class="cm-filters"><label>Regione<select data-view-filter-select="comitati-regione"><option value="${ALL_REGIONS}" ${allRegions ? 'selected' : ''}>Tutte le regioni · ${committees.length}</option>${regions.map(name => `<option value="${esc(name)}" ${name === selectedRegion ? 'selected' : ''}>${esc(name)}${name === home.region ? ' · casa tua' : ''}</option>`).join('')}</select></label><div class="cm-filter-buttons" role="group" aria-label="Filtra i comitati">${COMMITTEE_FILTERS.map(([id, label]) => `<button type="button" data-view-filter="comitati" data-view-filter-value="${id}" data-count="${countOf(id)}" class="${filter === id ? 'active' : ''}" aria-pressed="${filter === id}">${esc(label)} <b class="cm-filter-count">${countOf(id)}</b></button>`).join('')}</div></div>
      <div class="cm-grid">${inRegion.map(item => committeeCard(game, item, options)).join('') || '<p class="sx-empty">Nessun comitato per questo filtro.</p>'}</div>` })}
    ${summary.scale ? `<p class="sx-note">${esc(PARTY_SCALES[summary.scale].label)}: ${esc(PARTY_SCALES[summary.scale].detail)} ${summary.autonomous ? `${summary.autonomous} comitati decidono in buona parte da soli.` : ''}</p>` : ''}
    <p class="sx-note">${glyph('map', 14)} Territori e nomi sono quelli ISTAT (elenco dei comuni al 21 febbraio 2026); iscritti, responsabili, forza e stati dei comitati sono simulati e non descrivono l’organizzazione reale del partito. I responsabili sono figure simulate, mai persone reali.</p>
  </div>`;
}
