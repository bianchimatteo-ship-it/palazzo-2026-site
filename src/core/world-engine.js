import { jsonClone } from './json-clone.js?v=20261228-2';
import { uniqueId } from './ids.js?v=20261228-2';
import { identityOf } from './identity.js?v=20261228-2';
import { HARD_GAP, THEMES, THEME_BY_ID, compare as compareProgram, compromise as compromiseOn, positionOf as programPositionOf, refusalBlock, refusalKey, recordRefusal, coalitionBlock, coalitionDeadline, registrationsOf, pairKey as programPairKey } from './alliance-rules.js?v=20261228-2';
import { NEGOTIATION_RULES, TALK_KINDS, negotiate as negotiateTalk, stakesOf } from './negotiation-engine.js?v=20261228-2';
import { AD_REWARD } from '../data/simulation/reward-rules.js?v=20261228-2';
import { ITALIAN_REGIONS } from '../data/regions.js?v=20261228-2';
import { APPROVAL_NEUTRAL, CHART_SLOTS, POLL_EXTENSIONS, CIVIC_FIGURE_LABEL, POLL_INSTITUTES, STRATEGIES, WORLD_CHAIN_STAGES, WORLD_EVENTS, WORLD_FOLLOWUPS, WORLD_PARTY_EVENTS } from '../data/simulation/polling-rules.js?v=20261228-2';
import { AREA_BY_ID, CAMP_PRIORITIES } from '../data/simulation/policy-rules.js?v=20261228-2';
import { advanceDays, nextMunicipalVote, nextRegionalVote, sundayOnOrBeforeDate } from './time.js?v=20261228-2';
import { advanceObservatory, houseEffect, lawSurveys, normalizeObservatory, observatoryView, recordApproval, recordRegional, seedObservatory, settleReading, stanceOf, unit } from './poll-observatory.js?v=20261228-2';
export { houseEffect };

// The political world: real parties whose poll figures, strategies, alliances and reactions are simulated.
// A party enters with its real identity only (id, name, abbreviation, documented collocazione); its starting weight
// is the latest real poll available at the start of the career (or, without one, the real 2x1000 share), after
// which everything evolves inside the game. Congresses, splits, mergers and new forces are simulation only.
const SIM = 'simulation';
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;
const round2 = value => Math.round(value * 100) / 100;
// The share written in the evidence of a move: kept to the hundred-thousandth, so that «under 0,6» is still under 0,6 when it is read again (0,597 rounded to two decimals would say 0,60).
const exact = value => Math.round(value * 100_000) / 100_000;
// Forces outside the polls move by hundredths of a point: rounding them to 0.01 would erase the slow returns.
const round4 = value => Math.round(value * 10000) / 10000;
const copy = value => value == null ? value : jsonClone(value);
const hash = value => [...String(value)].reduce((n, char) => (n * 31 + char.charCodeAt(0)) >>> 0, 2166136261) || 1;
const HISTORY = 52;
// Collocazione → left–right axis (−3 … +3): the documented classification of every real entity.
export const POSITIONS = Object.freeze(['estrema sinistra', 'sinistra', 'centro-sinistra', 'centro', 'centro-destra', 'destra', 'estrema destra']);
export const axisOf = position => { const index = POSITIONS.indexOf(position); return index < 0 ? null : index - 3; };
const positionOf = axis => Number.isFinite(axis) ? POSITIONS[clamp(Math.round(axis), -3, 3) + 3] : null;
const distance = (a, b) => Number.isFinite(a?.axis) && Number.isFinite(b?.axis) ? Math.abs(a.axis - b.axis) : 2;
const shortName = label => String(label ?? '').replace(/\s*\(.*\)\s*$/, '');
// New forces are born more rarely the more the new ones already crowd the field (no fixed ceiling).
const crowding = world => 1 / (1 + world.parties.filter(item => item.active && item.origin === 'evoluzione').length / 3);
// Worlds saved before real parties only (invented forces, demo parties, old splinters) are rebuilt; from version 3
// splits and new forces are the simulated evolution of the world and are kept.
const LEGACY_ORIGINS = ['scenario', 'demo', 'scissione'];

// ---------- presence in the polls (simulation) ----------
// A force goes from not surveyed to emerging, surveyed and consolidated, and can later drop out of the survey.
// Moving up depends on a sustained simulated consensus, its trend, visibility (events, elections, crises of close
// forces, broken alliances) and size: thresholds, minimum permanence and cooldowns decide, never a weekly coin toss.
export const PRESENCE = Object.freeze({ NONE: 'non-rilevato', EMERGING: 'emergente', SURVEYED: 'rilevato', CONSOLIDATED: 'consolidato' });
export const PRESENCE_LABELS = Object.freeze({ 'non-rilevato': 'Non rilevato', emergente: 'Emergente', rilevato: 'Rilevato', consolidato: 'Consolidato' });
export const PRESENCE_RULES = Object.freeze({
  emerge: { share: 0.6, weeks: 3, trend: 0.1, visibility: 50, size: 1.5 },
  enter: { share: 1, weeks: 4, minWeeks: 3, visibility: 30 },
  fade: { share: 0.45, weeks: 6, minWeeks: 8, maxWeeks: 26, cooldown: 16 },
  consolidate: { share: 3, weeks: 12 },
  weaken: { share: 2.2, weeks: 8 },
  exit: { share: 0.6, weeks: 8, minWeeks: 12, cooldown: 16 }
});
// A merger is another way out of the polls and answers to the same rules: the force must have been in its state for the minimum permanence, not in a cooldown, not consolidated (a force
// above the consolidation share goes through the weaker state first) and the world has had no merger in the last `cooldown` weeks.
export const MERGE_RULES = Object.freeze({ minWeeks: PRESENCE_RULES.exit.minWeeks, cooldown: 16, maxShare: PRESENCE_RULES.consolidate.share });
// Why a merger is or is not allowed (null: allowed). `shares` are the simulated consensus of the forces.
export function mergeProblem(world, force, shares = null) {
  const presence = force?.presence;
  if (!force?.active || force.isPlayer) return 'forza non disponibile';
  if (presence?.status === PRESENCE.CONSOLIDATED) return 'consolidata: prima deve scendere sotto la soglia di consolidamento';
  if (presence && world.week - (presence.since ?? world.week) < MERGE_RULES.minWeeks) return 'permanenza minima non raggiunta';
  if (presence && (presence.cooldownUntil ?? -1) > world.week) return 'in cooldown';
  if (shares && (shares.get(force.id) ?? force.baseline) >= MERGE_RULES.maxShare) return 'consenso sopra la soglia di consolidamento';
  return null;
}
// Small forces move less in absolute terms: 1 at `full` points and above, down to 0.3 for the smallest.
const sizeFactor = (share, full) => clamp(Math.sqrt(Math.max(0, share) / full), 0.3, 1);
// The smallest consensus a force of the polls holds is 0,3%. A force that is born below it (the party the player founds) keeps its own size
// (`floor` on the force), and what is measured in absolute points (regional offsets, local pull) scales with it: a force at 0,05% is not at 2% in a region.
const FLOOR = 0.3;
const floorOf = party => Number.isFinite(party?.floor) ? party.floor : FLOOR;
const tinyScale = share => share >= FLOOR ? 1 : clamp(share / FLOOR, 0.05, 1);
// Where a force starts when no poll has ever measured it: deterministic (no draw), never the 1–3% a fresh force used to get. A force the player
// founds or the game creates has no consensus yet (0–0,1%); a real force that the opening poll does not measure starts between 0,1 and 0,8%
// according to what is documented of its size (its share of the 2x1000 choices, in percent) and to its identity.
export function initialConsensus({ id, kind = 'new', weight = 0 }) {
  if (kind !== 'real') return round2(0.01 + unit(id, 'nuova') * 0.09);
  return round2(clamp(0.1 + 0.7 * clamp(0.55 * clamp(Number(weight) / 2, 0, 1) + 0.45 * unit(id, 'reale'), 0, 1), 0.1, 0.8));
}
const surveyedStatus = status => status === PRESENCE.SURVEYED || status === PRESENCE.CONSOLIDATED;
// Worlds saved before the presence model had every force in the polls.
export const isSurveyed = party => !party?.presence || surveyedStatus(party.presence.status);
const inResults = party => party.active && (party.isPlayer || isSurveyed(party));
const presenceFor = (status, week) => ({ status, since: week, above: 0, below: 0, cooldownUntil: null, entries: surveyedStatus(status) ? 1 : 0, exits: 0, recent: [], log: [] });
const initialPresence = (share, week) => presenceFor(share >= PRESENCE_RULES.consolidate.share ? PRESENCE.CONSOLIDATED : PRESENCE.SURVEYED, week);

function draw(world) {
  world.rngState = (Math.imul(world.rngState, 1664525) + 1013904223) >>> 0;
  return world.rngState / 4294967296;
}
const gaussian = world => draw(world) + draw(world) + draw(world) - 1.5;
const fill = (text, place) => String(text).replace('{region}', place.region || 'regione').replace('{municipality}', place.municipality || 'il tuo comune');
const tieKey = (a, b) => [a, b].sort().join('|');
const addDays = (date, days) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
// the name of an accord led by a force: an alliance of the player's kind (it carries the list of its coalitions) is an «Alleanza», the accords of the simulation and of old saves are a «Coalizione» as before
const ledName = (alliance, label) => `${Array.isArray(alliance?.coalitions) ? 'Alleanza' : 'Coalizione'} guidata da ${label}`;
const LED = /^(?:Coalizione|Alleanza) guidata da /;
const LED_NAME = /^(?:Coalizione|Alleanza) guidata da (.+)$/;

// A brand colour is only reused in charts when it is saturated and mid-light enough to read.
function usableColor(hex) {
  if (!/^#[\da-f]{6}$/i.test(hex ?? '')) return false;
  const [r, g, b] = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const saturation = max === min ? 0 : (max - min) / (1 - Math.abs(2 * lightness - 1));
  return lightness > 0.32 && lightness < 0.72 && saturation > 0.35;
}
function nextSlot(world, preferred = null) {
  const used = new Set(world.parties.map(party => party.color));
  if (preferred && usableColor(preferred) && !used.has(preferred)) return preferred;
  return CHART_SLOTS.find(color => !used.has(color)) ?? CHART_SLOTS[world.parties.length % CHART_SLOTS.length];
}
function addParty(world, spec, week) {
  const axis = Number.isFinite(spec.axis) ? spec.axis : axisOf(spec.position);
  const party = {
    id: spec.id, label: spec.label, abbreviation: spec.abbreviation ?? null, officialName: spec.officialName ?? null,
    color: nextSlot(world, spec.brandColor ? readableOnDark(spec.brandColor) : null), brandColor: spec.brandColor ?? null, refSource: spec.refSource ?? 'real', origin: spec.origin ?? 'real',
    reference: spec.reference ?? null, pollReference: spec.pollReference ?? null, position: spec.position ?? positionOf(axis), axis, governing: Boolean(spec.governing),
    isPlayer: Boolean(spec.isPlayer), baseline: round2(spec.baseline), anchor: round2(spec.baseline), ...(spec.isPlayer && spec.baseline < FLOOR ? { floor: 0.01 } : {}),
    regional: Object.fromEntries(ITALIAN_REGIONS.map(region => [region, round2((draw(world) - 0.5) * 5 + (spec.isPlayer && region === world.place.region ? 2 : 0))])),
    strategy: spec.strategy ?? initialStrategy(spec, axis), strategySince: week, playerRelation: 0, cohesion: 62, crisis: null, active: true, createdWeek: week,
    // Simulated internal life: congress calendar and the weight of the internal minority (no real person involved).
    life: { nextCongress: week + 40 + Math.floor(draw(world) * 160), minority: round1(18 + draw(world) * 16), leadership: 'uscente', congresses: 0 },
    presence: spec.presence ?? initialPresence(spec.baseline, week),
    source: SIM
  };
  world.parties.push(party);
  return party;
}

// Where a party starts: the parties of the real majority back the executive, the far ends oppose it, the centre waits.
function initialStrategy(spec, axis) {
  if (spec.isPlayer) return 'autonoma';
  if (spec.governing) return 'governista';
  // The large forces outside the real majority lead the opposition; so do the far ends.
  if ((Number.isFinite(axis) && Math.abs(axis) >= 2) || (spec.baseline ?? 0) >= 10) return 'opposizione';
  return Number.isFinite(axis) && Math.abs(axis) <= 0 ? 'autonoma' : 'coalizione';
}
// Starting relations between two forces: close collocazione and a shared majority draw them together.
function initialTie(world, a, b) {
  const ideology = Number.isFinite(a.axis) && Number.isFinite(b.axis) ? 26 - 12 * Math.abs(a.axis - b.axis) : 0;
  const majority = a.governing && b.governing ? 18 : a.governing !== b.governing && (a.governing || b.governing) ? -6 : 0;
  return Math.round(clamp(ideology + majority + (draw(world) - 0.5) * 12, -100, 100));
}

// ---------- forces outside the polls ----------
// The forces of the database that the polls do not list share most of "Altri" (the rest are minor lists): each has a
// small simulated consensus weighted by its documented size (2x1000 choices, regional presence) and a visibility.
function latentEntry(spec, support, week) {
  const axis = Number.isFinite(spec.axis) ? spec.axis : axisOf(spec.position);
  const visibility = round1(clamp(12 + Math.min(1, Math.max(0, spec.weight ?? 0)) * 10 + (spec.regionalPresence ? 4 : 0), 5, 45));
  return {
    id: spec.id, label: spec.label, officialName: spec.officialName ?? spec.label, abbreviation: spec.abbreviation ?? null, brandColor: spec.brandColor ?? null,
    position: spec.position ?? positionOf(axis), axis, refSource: spec.refSource ?? 'real', origin: spec.origin ?? 'real', regional: Boolean(spec.regional), regionId: spec.regionId ?? null, reference: spec.reference ?? null,
    support: round4(support), anchor: round4(support), base: round4(support), weight: round4(Math.max(0, spec.weight ?? 0)), visibility, baseVisibility: visibility, presence: presenceFor(PRESENCE.NONE, week), source: SIM
  };
}
function seedLatent(world, candidates = []) {
  world.latent ??= [];
  const taken = new Set([...world.parties.map(party => party.id), ...world.latent.map(item => item.id)]);
  const fresh = [];
  for (const item of candidates) if (item?.id && item.label && !taken.has(item.id)) { taken.add(item.id); fresh.push(item); }
  if (!fresh.length) return world;
  const residual = world.residual ?? world.others;
  // The first seeding shares 70% of "Altri"; forces added later (a party added by the owner) start from a trace.
  const pool = world.latentSeeded ? Math.min(residual * 0.3, fresh.length * 0.08) : residual * 0.7;
  // Documented size counts, up to a cap: 2x1000 choices are not votes, and a dormant party can still collect them.
  const weights = fresh.map(item => (0.1 + Math.min(1, Math.max(0, item.weight ?? 0))) * (item.regional ? 0.6 : 1));
  const total = weights.reduce((sum, value) => sum + value, 0) || 1;
  let used = 0;
  for (const [index, item] of fresh.entries()) {
    const entry = latentEntry(item, Math.max(0.02, pool * weights[index] / total), world.week);
    used += entry.support;
    world.latent.push(entry);
  }
  world.residual = round2(Math.max(0.3, residual - used));
  world.latentSeeded = true;
  world.others = othersOf(world);
  return world;
}
// ---------- one force per party in the polls ----------
// A force recorded under another name of the same party (a MEF alias) or as a component of a list the polls
// measure as one force (Sinistra Italiana and Europa Verde inside Alleanza Verdi e Sinistra) becomes that single
// force. Nothing of the history is lost: in every poll the rows of the components are summed into its row.
// map: { fromId: toId }; identities: { toId: { label, officialName, abbreviation, position } }.
export function withCanonicalForces(input, map = {}, identities = {}) {
  if (!input?.parties?.some(party => map[party.id])) return input;
  const world = copy(input);
  const into = id => map[id] ?? id;
  for (const party of [...world.parties].filter(item => map[item.id])) {
    const target = into(party.id);
    const host = world.parties.find(item => item.id === target);
    if (host) {
      host.baseline = round2(host.baseline + party.baseline);
      host.anchor = round2((host.anchor ?? host.baseline) + (party.anchor ?? party.baseline));
      host.isPlayer = host.isPlayer || party.isPlayer;
      host.active = host.active || party.active;
    } else {
      const identity = identities[target] ?? {};
      const axis = identity.position ? axisOf(identity.position) : party.axis;
      world.parties.push({ ...party, id: target, label: identity.label ?? party.label, officialName: identity.officialName ?? party.officialName ?? null, abbreviation: identity.abbreviation ?? null, position: identity.position ?? party.position, axis: axis ?? party.axis, reference: null, pollReference: party.pollReference ?? null, mergedFrom: [party.id] });
    }
    const merged = world.parties.find(item => item.id === target);
    merged.mergedFrom = [...new Set([...(merged.mergedFrom ?? []), party.id])];
    world.parties = world.parties.filter(item => item !== party);
  }
  // Poll history: one row per force, components summed.
  world.polls = world.polls.map(poll => {
    const rows = new Map();
    for (const row of poll.results) {
      const id = into(row.partyId);
      const current = rows.get(id);
      rows.set(id, current ? { ...current, share: round1(current.share + row.share), delta: round1((current.delta ?? 0) + (row.delta ?? 0)) } : { ...row, partyId: id });
    }
    return { ...poll, results: [...rows.values()], emerging: (poll.emerging ?? []).filter(item => !map[item.partyId]), moves: (poll.moves ?? []).map(move => ({ ...move, id: into(move.id) })) };
  });
  const pair = key => key.split('|').map(into);
  const ties = {};
  for (const [key, value] of Object.entries(world.ties ?? {})) {
    const [a, b] = pair(key);
    if (a === b) continue;
    const merged = tieKey(a, b);
    ties[merged] = merged in ties ? round1((ties[merged] + value) / 2) : value;
  }
  world.ties = ties;
  for (const bag of ['grudges', 'cooldowns']) world[bag] = Object.fromEntries(Object.entries(world[bag] ?? {}).map(([key, value]) => [key.includes('|') ? key.split('|').map(into).join('|') : key, value]));
  world.effects = (world.effects ?? []).map(effect => effect.partyId ? { ...effect, partyId: into(effect.partyId) } : effect);
  world.events = (world.events ?? []).map(event => event.partyId ? { ...event, partyId: into(event.partyId) } : event);
  world.presenceMoves = (world.presenceMoves ?? []).map(move => ({ ...move, id: into(move.id) }));
  world.alliances = (world.alliances ?? []).map(alliance => {
    const partyIds = [...new Set(alliance.partyIds.map(into))];
    const leaderId = alliance.leaderId ? into(alliance.leaderId) : alliance.leaderId;
    return partyIds.length < 2 && alliance.status === 'active' ? { ...alliance, partyIds, leaderId, status: 'broken', brokenAt: alliance.brokenAt ?? world.createdAt } : { ...alliance, partyIds, leaderId };
  });
  world.latent = (world.latent ?? []).filter(item => !map[item.id]);
  if (world.playerPartyId) world.playerPartyId = into(world.playerPartyId);
  world.others = othersOf(world);
  return world;
}
// The owner's corrections to a party (colour, abbreviation, official name, collocazione) reach the forces of the
// world. A colour too dark or too light for the dark game surface keeps its hue and gets a readable lightness.
export function readableOnDark(hex) {
  if (!/^#[\da-f]{6}$/i.test(hex ?? '')) return null;
  const [r, g, b] = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0; const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  const light = clamp(l, 0.46, 0.7), sat = clamp(s, 0.4, 0.95);
  const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat, p = 2 * light - q;
  const channel = t => { t = (t + 1) % 1; const v = t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; return Math.round(v * 255).toString(16).padStart(2, '0'); };
  return `#${channel(h + 1 / 3)}${channel(h)}${channel(h - 1 / 3)}`;
}
export function withPartyIdentities(input, identities = {}) {
  if (!input?.parties) return input;
  const changes = input.parties.filter(party => {
    const identity = identities[party.id];
    if (!identity) return false;
    const color = identity.color ? readableOnDark(identity.color) : null;
    return (identity.abbreviation && identity.abbreviation !== party.abbreviation) || (identity.officialName && identity.officialName !== party.officialName) || (color && color !== party.color) || (identity.position && identity.position !== party.position);
  });
  if (!changes.length) return input;
  const world = copy(input);
  for (const party of world.parties) {
    const identity = identities[party.id];
    if (!identity) continue;
    if (identity.abbreviation) party.abbreviation = identity.abbreviation;
    if (identity.officialName) party.officialName = identity.officialName;
    if (identity.position && identity.position !== party.position) { party.position = identity.position; party.axis = axisOf(identity.position); }
    const color = identity.color ? readableOnDark(identity.color) : null;
    if (color) { party.brandColor = identity.color; party.color = color; }
  }
  return world;
}
// Saves made before the presence model: every force they list was in the polls; the forces of the database that
// were not are added outside the polls, and the ones no longer available (hidden by the owner) leave the pool.
export function withLatentForces(input, candidates = []) {
  if (!input || !candidates.length) return input;
  const world = copy(input);
  world.latent ??= [];
  world.residual ??= world.others;
  const available = new Set(candidates.map(item => item.id));
  // The region of a regional force, and the size documented of every force, reach the entries a save already had.
  const known = new Map(candidates.map(item => [item.id, item]));
  for (const item of world.latent) { const spec = known.get(item.id); if (spec) { item.regionId = spec.regionId ?? null; item.weight ??= round4(Math.max(0, spec.weight ?? 0)); } }
  const gone = world.latent.filter(item => !available.has(item.id));
  if (gone.length) {
    world.latent = world.latent.filter(item => available.has(item.id));
    world.residual = round2(world.residual + gone.reduce((sum, item) => sum + item.support, 0));
  }
  seedLatent(world, candidates);
  world.others = othersOf(world);
  return world;
}
const outsideForces = world => [...(world.latent ?? []), ...world.parties.filter(party => party.active && !party.isPlayer && !isSurveyed(party))];
const isLatent = force => Object.hasOwn(force, 'support');
// Moves the consensus of a force, whether it is a party of the world or a latent force; `anchor` is the share that stays.
function bump(force, delta, anchor = 0) {
  const key = isLatent(force) ? 'support' : 'baseline';
  const floor = isLatent(force) ? 0.02 : floorOf(force);
  force[key] = round4(Math.max(floor, force[key] + delta));
  if (anchor) force.anchor = round4(Math.max(floor, (force.anchor ?? force[key]) + delta * anchor));
}
const notice = (force, delta) => { force.visibility = round1(clamp((force.visibility ?? 20) + delta, 0, 100)); };
// Voters of forces in trouble look around: close forces outside the polls get noticed.
function stirOutside(world, partyIds, delta) {
  const sources = partyIds.map(id => world.parties.find(item => item.id === id)).filter(Boolean);
  for (const force of outsideForces(world)) if (sources.some(source => distance(force, source) <= 1)) notice(force, delta);
}

// forces: [{ id, label, abbreviation, share, position, governing, reference, pollReference }] — real entities chosen by the caller.
// realPoll: the real poll the career opens with ({ id, label, publishedAt, sourceUrl, sourceName, results: [{ partyId, share, delta }] }).
// latent: the other forces of the database, not measured by the opening poll ({ id, label, abbreviation, position, weight, regional }):
// they start outside the polls and can enter them later (see PRESENCE).
export function createWorld({ seedText, date, week = 1, place = {}, playerParty = null, forces = [], stats = {}, realPoll = null, pollNoise = 1, latent = [], equalShare = null }) {
  const seed = hash(`${seedText}|mondo`);
  const world = {
    version: 3, source: SIM, seed, rngState: seed, createdAt: date, week, place, playerPartyId: playerParty?.id ?? null, pollNoise,
    parties: [], others: 8, undecided: 27, effects: [], adTransfers: [], adClaims: [], alliances: [], figures: [], events: [], polls: [], ties: {}, grudges: {}, cooldowns: {}, lastEventId: null,
    latent: [], residual: null, presenceMoves: [], observatory: normalizeObservatory(null)
  };
  const included = forces.reduce((sum, force) => sum + force.share, 0);
  world.others = round2(Math.max(realPoll ? 1 : 4, 100 - included));
  for (const force of forces) addParty(world, { id: force.id, label: force.label, officialName: force.officialName, abbreviation: force.abbreviation, baseline: force.share, reference: force.reference, pollReference: force.pollReference, position: force.position, governing: force.governing, brandColor: force.brandColor ?? null, refSource: force.refSource ?? 'real' }, week);
  if (playerParty) attachPlayerParty(world, playerParty, week);
  // `equalShare` (a Multiplayer match): the party of the player starts from this figure whatever it is in reality, measured by the polls and without a region of its own; the same for every player of the match
  const own = equalShare == null ? null : world.parties.find(item => item.isPlayer);
  if (own) { own.baseline = own.anchor = round2(equalShare); delete own.floor; own.presence = presenceFor(PRESENCE.CONSOLIDATED, week); own.regional = Object.fromEntries(ITALIAN_REGIONS.map(region => [region, 0])); world.others = round2(Math.max(1, 100 - world.parties.reduce((sum, party) => sum + party.baseline, 0))); }
  for (let i = 0; i < world.parties.length; i++) for (let j = i + 1; j < world.parties.length; j++) world.ties[tieKey(world.parties[i].id, world.parties[j].id)] = initialTie(world, world.parties[i], world.parties[j]);
  world.residual = world.others;
  seedLatent(world, latent);
  carvePlayerShare(world);
  if (realPoll?.results?.length) publishRealPoll(world, realPoll, { date, stats });
  else publishPoll(world, { date, stats, parliament: null, game: null });
  return world;
}

// The simulated polls start from the last real one: a player's party that the source does not measure takes its
// initial consensus first from “Altri” (minor lists and forces outside the polls): half of it, up to 60% of “Altri”; the rest evenly
// from the other forces, so that the real forces keep their figures in the first simulated weeks.
function carvePlayerShare(world) {
  const player = playerParty(world);
  if (!player || isSurveyed(player) || !(player.baseline > 0)) return;
  const others = othersOf(world);
  const fromOthers = Math.min(player.baseline * 0.5, others * 0.6);
  if (others > 0 && Array.isArray(world.latent)) {
    const factor = (others - fromOthers) / others;
    world.residual = round4((world.residual ?? others) * factor);
    for (const force of world.latent) for (const key of ['support', 'anchor', 'base']) if (Number.isFinite(force[key])) force[key] = round4(Math.max(0.01, force[key] * factor));
  }
  const rest = player.baseline - fromOthers;
  const forces = world.parties.filter(party => party.active && !party.isPlayer && isSurveyed(party));
  const total = forces.reduce((sum, party) => sum + party.baseline, 0);
  if (rest > 0 && total > 0) for (const party of forces) { const share = rest * party.baseline / total; party.baseline = round4(party.baseline - share); party.anchor = round4((party.anchor ?? party.baseline) - share); }
  // Where the new party's starting consensus comes from, kept for the explanations.
  world.playerStart = { fromOthers: round2(fromOthers), fromForces: round2(Math.max(0, rest)), source: SIM };
  world.others = othersOf(world);
}
// The player's party always appears; a real party keeps only its real identity.
export function setPlayerParty(input, party) {
  return attachPlayerParty(copy(input), party, input?.week ?? 1);
}
function attachPlayerParty(world, party, week) {
  for (const item of world.parties) item.isPlayer = false;
  world.playerPartyId = party?.id ?? null;
  // The player's own party when the polls measure it inside a list (e.g. Sinistra Italiana inside AVS).
  world.playerComponent = party?.component ?? null;
  if (!party) return world;
  let entry = world.parties.find(item => item.id === party.id);
  if (!entry) {
    // A force of the database still outside the polls brings its simulated consensus and its presence with it.
    const latent = world.latent?.find(item => item.id === party.id) ?? null;
    if (latent) world.latent = world.latent.filter(item => item !== latent);
    // No poll has measured the force yet: a real force starts from what is documented of it (0,1–0,8%), a new one from nothing (0–0,1%).
    const real = (latent?.refSource ?? party.refSource) === 'real';
    // (a new force has a random identifier: its start follows the seed of the world and its name, so the same career starts the same way. The draw the old start
    // took is still taken, unused: the random sequence of the world, and with it the course of every other force, stays as it was.)
    if (!latent && party.initialShare == null) draw(world);
    const baseline = initialConsensus({ id: real ? party.id : `${world.seed}|${party.label ?? party.id}`, kind: real ? 'real' : 'new', weight: latent?.weight ?? party.initialShare ?? 0 });
    entry = addParty(world, { id: party.id, label: party.label || 'Il tuo partito', abbreviation: party.abbreviation, brandColor: party.brandColor, refSource: party.refSource, origin: 'player', isPlayer: true, baseline, reference: party.reference ?? null, position: party.position ?? latent?.position ?? null, presence: latent?.presence ?? presenceFor(PRESENCE.NONE, week) }, week);
    if (latent) entry.visibility = latent.visibility;
    for (const other of world.parties) if (other !== entry) world.ties[tieKey(entry.id, other.id)] ??= initialTie(world, entry, other);
  }
  if (party.position && !entry.position) { entry.position = party.position; entry.axis = axisOf(party.position); }
  // The player's relations with the other forces start from ideology: close forces are warmer, distant ones colder.
  for (const other of world.parties) if (other !== entry && !other.playerRelation && Number.isFinite(entry.axis) && Number.isFinite(other.axis)) other.playerRelation = round1(clamp(12 - 8 * Math.abs(entry.axis - other.axis), -30, 20));
  entry.isPlayer = true;
  entry.active = true;
  return world;
}

// A world saved before the observatory gets one that starts from its latest poll (the series continues, no past is invented).
function withObservatory(world) {
  const obs = normalizeObservatory(world.observatory);
  const last = world.polls?.at(-1);
  if (!world.observatory && last) return seedObservatory(obs, { week: last.week, date: last.date, rows: last.results.filter(row => !row.outsideSource), others: last.others ?? 0, label: null });
  return obs;
}
export function isLegacyWorld(world) {
  return (world?.version ?? 2) < 3 && Boolean(world?.parties?.some(party => LEGACY_ORIGINS.includes(party.origin)));
}
export function normalizeWorld(world) {
  if (!world || typeof world !== 'object' || !Array.isArray(world.parties)) return null;
  const week = world.week ?? 1;
  // Before the presence model every force of the world was in the polls: it keeps its place there.
  return { effects: [], adTransfers: [], adClaims: [], alliances: [], figures: [], events: [], polls: [], others: 4, undecided: 27, place: {}, ties: {}, grudges: {}, cooldowns: {}, pollNoise: 1, presenceMoves: [], ...world, observatory: withObservatory(world), latent: Array.isArray(world.latent) ? world.latent : [], residual: world.residual ?? world.others ?? 4, parties: world.parties.map(party => ({ strategy: 'autonoma', strategySince: week, playerRelation: 0, axis: axisOf(party.position), life: { nextCongress: week + 60 + (hash(party.id) % 120), minority: 22, leadership: 'uscente', congresses: 0 }, ...party, presence: party.presence ?? initialPresence(party.baseline ?? 0, week) })) };
}
// The world knows the collocazione of the real entities: older saves get it without being rebuilt.
export function withPositions(input, positions = {}) {
  if (!input) return input;
  const world = copy(input);
  for (const party of world.parties) if (!party.position && positions[party.id]) { party.position = positions[party.id]; party.axis = axisOf(party.position); }
  return world;
}

// ---------- shares ----------
// An effect moves a force in proportion to its size (−0.5 is a lot for a 1% party, little for a 27% one) and comes
// in and goes out over two weeks instead of in a single step. Effects of one week (recomputed every week) count whole.
function effectWeight(effect) {
  const total = effect.total ?? effect.remaining;
  if (!Number.isFinite(total) || total <= 1) return 1;
  return Math.min(1, (total - effect.remaining + 1) / 2, effect.remaining / 2 + 0.5);
}
// The effects in force add up, but never without limit: many together (activities, lines, events, weekly updates) bend towards a ceiling, so that a party is not carried by ten overlapping pushes
// while a single strong one still counts almost in full (an exceptional result stays possible, an ordinary one stops at a few points).
export const EFFECT_CEILING = 7;
const bend = (sum, ceiling = EFFECT_CEILING) => ceiling * Math.tanh(sum / ceiling);
function effectSum(world, party, scope, region = null) {
  const scale = sizeFactor(party.baseline, 8);
  const sum = world.effects.filter(effect => effect.scope === scope && (effect.partyId === party.id || (effect.strategy && effect.strategy === party.strategy && !party.isPlayer)) && (!region || effect.region === region))
    .reduce((total, effect) => total + effect.delta * effectWeight(effect) * (effect.unscaled ? 1 : Math.min(1, scale)), 0);
  return scope === 'national' && !region ? bend(sum) : sum;
}
function normalize(rows, others) {
  const total = rows.reduce((sum, row) => sum + row.raw, 0) + others;
  return rows.map(row => ({ partyId: row.partyId, share: round2(row.raw / total * 100) }));
}
const rawOf = (world, party) => Math.max(floorOf(party), party.baseline + effectSum(world, party, 'national'));
// "Altri": minor lists plus every force outside the polls (latent forces of the database, forces that left the survey).
function othersOf(world) {
  if (!Array.isArray(world.latent)) return world.others;
  const latent = world.latent.reduce((sum, item) => sum + item.support, 0);
  const outside = world.parties.filter(party => party.active && !party.isPlayer && !isSurveyed(party)).reduce((sum, party) => sum + rawOf(world, party), 0);
  return round2(Math.max(0.5, (world.residual ?? world.others) + latent + outside));
}
// The true (unsampled) share of every force the world knows, in the polls or not.
function trueShares(world) {
  const rows = [...world.parties.filter(party => party.active).map(party => [party.id, rawOf(world, party)]), ...(world.latent ?? []).map(item => [item.id, item.support])];
  const total = rows.reduce((sum, [, raw]) => sum + raw, 0) + (Array.isArray(world.latent) ? world.residual ?? world.others : world.others);
  return new Map(rows.map(([id, raw]) => [id, raw / (total || 1) * 100]));
}
// Only the forces in the survey (and the player's party, always estimated) have a row; the others are in "Altri".
export function nationalShares(world) {
  return normalize(world.parties.filter(inResults).map(party => ({ partyId: party.id, raw: rawOf(world, party) })), othersOf(world));
}
export function regionalShares(world, region, boost = 0) {
  const national = nationalShares(world);
  return normalize(national.map(row => {
    const party = world.parties.find(item => item.id === row.partyId);
    const tiny = tinyScale(row.share);
    return { partyId: row.partyId, raw: Math.max(Math.min(floorOf(party), row.share), row.share + ((party.regional?.[region] ?? 0) + effectSum(world, party, 'region', region) + (party.isPlayer && region === world.place.region ? boost : 0)) * tiny) };
  }), othersOf(world));
}
export function localShares(world, regionalBoost = 0, localBoost = 0) {
  const regional = regionalShares(world, world.place.region, regionalBoost);
  return normalize(regional.map(row => {
    const party = world.parties.find(item => item.id === row.partyId);
    return { partyId: row.partyId, raw: Math.max(Math.min(floorOf(party), row.share), row.share + (effectSum(world, party, 'local') + (party.isPlayer ? localBoost : 0)) * tinyScale(row.share)) };
  }), othersOf(world));
}
// Personal standing turns into territorial pull for the player's party.
export function personalBoosts(stats = {}, relations = []) {
  const civic = relations.find(item => item.id === 'civic')?.value ?? 45;
  return {
    regional: clamp(((stats.popularity ?? 45) - 45) * 0.03 + ((stats.notoriety ?? 30) - 30) * 0.02, -2, 3),
    local: clamp(((stats.popularity ?? 45) - 45) * 0.08 + (civic - 45) * 0.05, -3, 5)
  };
}

// ---------- polls ----------
// A poll is not a fresh random draw every week: institutes weight their panels, so the error persists from one
// week to the next (AR 0.7) and each institute has a small, stable house effect. Consecutive polls therefore move by
// tenths of a point, not by whole points, while the level can still differ from the true share within the margin.
const POLL_ERROR_MEMORY = 0.7;
// The house effect of each institute lives in the observatory (poll-observatory.js), with the rest of what an institute measures.
function sampleShares(world, shares, sample, instituteId = 'x') {
  world.pollErrors ??= {};
  const noisy = shares.map(row => {
    const p = row.share / 100;
    const sigma = Math.sqrt(Math.max(0.0004, p * (1 - p)) / sample) * 100;
    const error = round4((world.pollErrors[row.partyId] ?? 0) * POLL_ERROR_MEMORY + gaussian(world) * 2 * 0.25 * sigma * (world.pollNoise ?? 1));
    world.pollErrors[row.partyId] = error;
    // A force that weighs less than the floor of the survey keeps its own size: a tiny new force is not lifted to 0,2%.
    return { partyId: row.partyId, raw: Math.max(Math.min(0.2, row.share), row.share + error + houseEffect(instituteId, row.partyId, row.share)) };
  });
  return normalize(noisy, 100 - shares.reduce((sum, row) => sum + row.share, 0));
}
// No force moves by more than a credible amount between two consecutive polls (settleReading): large changes (a split, a crisis)
// show up over a few weeks, as in real series.
function publishPoll(world, { date, stats = {}, parliament = null, game = null, observatory = null }) {
  const institute = POLL_INSTITUTES[Math.floor(draw(world) * POLL_INSTITUTES.length)];
  const sample = Math.round((institute.sample[0] + draw(world) * (institute.sample[1] - institute.sample[0])) / 10) * 10;
  const margin = round1(1.96 * Math.sqrt(0.25 / sample) * 100);
  const previous = world.polls.at(-1);
  const boosts = personalBoosts(stats, game?.relations ?? []);
  const player = world.playerPartyId;
  const playerSurveyed = isSurveyed(world.parties.find(item => item.id === player));
  // The shares of the population (the simulated electorate): every institute sees them through its own sample.
  const trueRows = nationalShares(world);
  // A force that has just entered the survey has no previous figure: its change starts from the next poll. The first simulated
  // poll starts from the real one: it may move less than an ordinary week. A force entering the survey takes only the room the
  // others leave, and the total is brought back to 100 within the weekly change of each force (settleReading).
  // (the reading is settled against the previous poll WITHOUT the shift of the videos, so that the shift never feeds the next reading: what the videos add is exactly what they add)
  const reference = previous ? withoutAdShift(world, previous) : previous?.results;
  const results = settleReading(sampleShares(world, trueRows, sample, institute.id), reference, { damp: previous?.source === 'real' || previous?.scenario ? 0.6 : 1 })
    .map(row => ({ ...row, ...(row.partyId === player && !playerSurveyed ? { internal: true } : {}) }));
  // The rewarded videos move the published figures (see applyAdTransfers): nothing else of the world, and nothing is said about it.
  const shifted = applyAdTransfers(world, results, previous?.results, reference);
  const regional = player ? Object.fromEntries(ITALIAN_REGIONS.map(region => [region, round1(regionalShares(world, region, boosts.regional).find(row => row.partyId === player)?.share ?? 0)])) : {};
  const local = player ? round1(localShares(world, boosts.regional, boosts.local).find(row => row.partyId === player)?.share ?? 0) : null;
  const mood = world.society?.mood ?? 50;
  const government = parliament?.government && ['active', 'crisis'].includes(parliament.government.status) ? round1(clamp(22 + (parliament.government.stability ?? 50) * 0.3 + (mood - 50) * 0.35 + 7 + gaussian(world) * 2, 5, 75)) : null;
  const undecidedTarget = 27 + (48 - (world.society?.trust ?? 48)) * 0.3;
  world.undecided = round1(clamp(world.undecided + gaussian(world) + (parliament?.government?.status === 'crisis' ? 0.8 : 0) - (world.undecided - undecidedTarget) * 0.1, 15, 42));
  const why = player ? explainShare(world, results.find(row => row.partyId === player)) : [];
  const poll = {
    why,
    id: uniqueId(world.polls, `sondaggio-${world.week}-${world.polls.length}-${sample}`), week: world.week, date, institute: institute.name, sample, margin, undecided: world.undecided, results, regional, local,
    regionalHome: player ? regional[world.place.region] ?? null : null,
    personal: { approval: round1(clamp((stats.popularity ?? 45) * 0.55 + (stats.reputation ?? 50) * 0.45 + gaussian(world) * 2.4, 0, 100)), popularity: stats.popularity ?? null, notoriety: stats.notoriety ?? null },
    government: government === null ? null : { approval: government },
    executive: government === null && world.society?.executive ? { label: world.society.executive.label, approval: round1(clamp(world.society.executive.approval + gaussian(world) * 1.5, 5, 80)) } : null,
    mood: world.society ? { satisfaction: world.society.mood, trust: world.society.trust } : null,
    ...presenceSnapshot(world, results),
    source: SIM
  };
  // The full regional map is kept for the latest poll only; the home region stays in every entry.
  world.polls = [...world.polls.map(item => item.regional ? { ...item, regional: null } : item), poll].slice(-HISTORY);
  // Every institute publishes its own reading of the same population; the average and the segments of the week are kept (observatory).
  // (the institutes of the observatory read the same population: the published shift is part of what they read, so that the views of the survey agree)
  const seen = shifted.length ? trueRows.map(row => ({ ...row, share: round2(row.share + shifted.reduce((sum, item) => sum + (row.partyId === item.partyId ? item.amount : row.partyId === item.donorId ? -item.amount : 0), 0)) })) : trueRows;
  const entries = results.map(row => world.parties.find(item => item.id === row.partyId)).filter(Boolean).map(party => ({ id: party.id, share: seen.find(row => row.partyId === party.id)?.share ?? party.baseline, agenda: agendaOf(party), stance: stanceOf(party) }));
  world.observatory = advanceObservatory(world.observatory, { week: world.week, date, seed: world.seed, trueRows: seen, headline: { instituteId: institute.id, results, sample, margin }, previous, noise: world.pollNoise ?? 1, society: observatory?.society ?? null, entries, undecided: world.undecided });
  // Approval of the Government and of the leader (not the vote), the regional picture, and the laws in force that are due a survey: all measurements, none moves the world here.
  world.observatory = recordApproval(world.observatory, { week: world.week, date, government: poll.government?.approval ?? null, executive: poll.executive?.approval ?? null, leader: poll.personal?.approval ?? null, margin });
  if (world.week % POLL_EXTENSIONS.regional.every === 0) {
    const leading = results.slice().sort((a, b) => b.share - a.share).slice(0, POLL_EXTENSIONS.regional.forces).map(row => row.partyId);
    world.observatory = recordRegional(world.observatory, { week: world.week, date, regional: Object.fromEntries(ITALIAN_REGIONS.map(region => [region, regionalShares(world, region)])), partyIds: player && !leading.includes(player) ? [...leading, player] : leading });
  }
  world.observatory = lawSurveys(world.observatory, { week: world.week, date, seed: world.seed, lawsApplied: observatory?.lawsApplied ?? [], society: observatory?.society ?? null, entries, undecided: world.undecided });
  poll.instituteId = institute.id;
  // what the videos added to this poll is kept apart (by poll and party), only so that the world can read the series without it (trendOf, the next reading): the poll itself carries no trace
  const kept = Object.fromEntries(Object.entries(world.adShifts ?? {}).filter(([id]) => world.polls.some(item => item.id === id)));
  if (shifted.length) { const map = {}; for (const item of shifted) { map[item.partyId] = round2((map[item.partyId] ?? 0) + item.amount); if (item.donorId) map[item.donorId] = round2((map[item.donorId] ?? 0) - item.amount); } kept[poll.id] = map; }
  if (Object.keys(kept).length) world.adShifts = kept; else delete world.adShifts;
  return poll;
}
// ---------- rewarded videos: a few points of the published poll, handed over from another component ----------
// A completed video gives the player's party AD_REWARD.points on the published national poll (the figure the player reads, not the base consensus of any party, which is never touched), for exactly
// AD_REWARD.polls weekly polls: the transfer is counted in polls (not in the weeks of the effects, which fade in and out and are decremented before the poll is made), applied after the poll is
// sampled and settled, and ended after the last. The same quantity is taken from one component that can give it (another force of the survey or «Altri», chosen at random, never the player's party,
// never below the least a force or «Altri» keeps), so that the total stays 100. It is an independent record (id, beneficiary, donor, amount, polls left) and leaves no trace: no event, no chronicle, no
// effect of the world, and when it ends the figures just return to the ordinary reading.
const adRoom = (rows, donorId, amount, player) => donorId === 'altri'
  ? round2(100 - rows.reduce((sum, row) => sum + row.share, 0)) - amount >= AD_REWARD.minOthers - 1e-9
  : rows.some(row => row.partyId === donorId && row.partyId !== player && row.share - amount >= AD_REWARD.minShare - 1e-9);
const adDonors = (rows, amount, player, world) => [...rows.filter(row => row.partyId !== player && world.parties.some(party => party.id === row.partyId && party.active) && adRoom(rows, row.partyId, amount, player)).map(row => row.partyId), ...(adRoom(rows, 'altri', amount, player) ? ['altri'] : [])];
// The donor is picked with a generator of its own, seeded by the world and the transfer (never draw(world)): handing out a bonus must not move world.rngState, or the rest of the simulation would change.
function adPick(world, key, list) {
  let h = 2166136261;
  for (const char of `${world.seed}|${key}`) h = Math.imul(h ^ char.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; h = (h ^ (h >>> 16)) >>> 0;
  return list[Math.min(list.length - 1, Math.floor(h / 4294967296 * list.length))];
}
// Who gives the bonus on these rows: one force (or «Altri») that can give the whole amount, the one already chosen when it still can; when no single one can, the amount is shared among the
// components with room above their minimum, largest first. null when the whole amount cannot be found: the transfer then waits (never applied in part, never consumed without being applied).
function adPlan(world, results, amount, player, preferred, key) {
  const donors = adDonors(results, amount, player, world);
  if (donors.length) return [{ donorId: preferred && donors.includes(preferred) ? preferred : adPick(world, key, donors), amount }];
  const listed = round2(results.reduce((sum, row) => sum + row.share, 0));
  const room = [...results.filter(row => row.partyId !== player && world.parties.some(party => party.id === row.partyId && party.active)).map(row => ({ donorId: row.partyId, room: round2(row.share - AD_REWARD.minShare) })),
    { donorId: 'altri', room: round2(100 - listed - AD_REWARD.minOthers) }].filter(item => item.room > 0).sort((a, b) => b.room - a.room || String(a.donorId).localeCompare(String(b.donorId)));
  const plan = []; let left = amount;
  for (const item of room) { if (left <= 1e-9) break; const take = round2(Math.min(left, item.room)); if (take > 0) { plan.push({ donorId: item.donorId, amount: take }); left = round2(left - take); } }
  return left <= 1e-9 ? plan : null;
}
// A completed video always becomes a transfer (an id is paid once): with no party yet, or no room on the last poll, it is recorded and waits; it is applied to the next polls that can take it.
export function addAdTransfer(input, { id }) {
  const world = copy(input);
  const player = playerParty(world);
  world.adTransfers ??= []; world.adClaims ??= [];
  if (!id) return { world: input, transfer: null, reason: 'senza-id' };
  if (world.adClaims.includes(id)) return { world: input, transfer: null, reason: 'duplicato' };
  const rows = latestPoll(world)?.results ?? [];
  const plan = player ? adPlan(world, rows, AD_REWARD.points, player.id, null, `${id}|${world.week}`) : null;
  const donorId = plan?.length === 1 ? plan[0].donorId : null;
  const transfer = { id, partyId: player?.id ?? null, donorId, amount: AD_REWARD.points, polls: AD_REWARD.polls, applied: 0, createdWeek: world.week, ...(player ? {} : { waiting: 'senza-partito' }) };
  world.adTransfers.push(transfer);
  world.adClaims = [...world.adClaims, id].slice(-AD_REWARD.keep);
  return { world, transfer: { ...transfer } };
}
// Applies every active transfer to the rows of the poll that is being published (the beneficiary follows the player's party if it changed; a donor that is gone, has merged or can no longer give is
// replaced; when no single component can give, the amount is shared). A poll counts for a transfer ONLY when the bonus was really added to it: with no party or no room the transfer waits.
function applyAdTransfers(world, results, previous = null, reference = null) {
  const list = world.adTransfers ?? [];
  const applied = [];
  if (!list.length) return applied;
  const player = world.playerPartyId ?? playerParty(world)?.id ?? null;
  const row = id => results.find(item => item.partyId === id);
  for (const transfer of list) {
    // world.adHold (set by the store): the form of State has no free parties, so the poll of the player's party is not a real contest; the advantage waits like a player without a party
    const beneficiary = player && !world.adHold ? row(player) : null;
    const plan = beneficiary ? adPlan(world, results, transfer.amount, player, transfer.donorId, `${transfer.id}|${world.week}|${world.polls?.length ?? 0}`) : null;
    if (!plan) {
      transfer.waiting = world.adHold ? 'forma-di-stato' : beneficiary ? 'senza-spazio' : 'senza-partito';
      transfer.waitingSince ??= world.week ?? 0;
      // never blocked for ever: after maxWaitWeeks of waiting the advantage is closed (the page of the rewards says which and why)
      if ((world.week ?? 0) - transfer.waitingSince >= AD_REWARD.maxWaitWeeks) { transfer.polls = 0; world.adExpired = [...(world.adExpired ?? []), { id: transfer.id, week: world.week ?? 0, reason: transfer.waiting, applied: transfer.applied ?? 0 }].slice(-20); }
      continue;
    }
    delete transfer.waitingSince;
    beneficiary.share = round2(beneficiary.share + transfer.amount); if (Number.isFinite(beneficiary.delta)) beneficiary.delta = round2(beneficiary.delta + transfer.amount);
    for (const part of plan) {
      const donor = part.donorId === 'altri' ? null : row(part.donorId);
      if (donor) { donor.share = round2(donor.share - part.amount); if (Number.isFinite(donor.delta)) donor.delta = round2(donor.delta - part.amount); }
      applied.push({ partyId: player, donorId: donor ? part.donorId : null, amount: part.amount });
    }
    transfer.donorId = plan.length === 1 ? plan[0].donorId : transfer.donorId; transfer.partyId = player; delete transfer.waiting;
    transfer.polls -= 1; transfer.applied = (transfer.applied ?? 0) + 1;
  }
  world.adTransfers = list.filter(item => item.polls > 0);
  // The change from the previous published poll is what the player reads: with the shift in either poll it is recomputed against the published figures (the same rounding as the reading).
  if (previous && (applied.length || reference !== previous)) {
    const touched = new Set(applied.flatMap(item => [item.partyId, item.donorId]));
    for (const row of results) { const was = previous.find(item => item.partyId === row.partyId)?.share; if (Number.isFinite(was) && (touched.has(row.partyId) || (reference && reference !== previous))) row.delta = touched.has(row.partyId) ? round2(row.share - was) : round1(row.share - was); }
  }
  return applied;
}
// The rewarded videos still working on the polls, for the page of the rewards: how many polls each still has, and why one waits.
export function adTransfersView(world) {
  return (world?.adTransfers ?? []).map(item => ({ id: item.id, amount: item.amount, pollsLeft: item.polls, applied: item.applied ?? (AD_REWARD.polls - item.polls), waiting: item.waiting ?? null, weeksLeft: item.waiting ? Math.max(0, AD_REWARD.maxWaitWeeks - ((world.week ?? 0) - (item.waitingSince ?? world.week ?? 0))) : null }));
}
// The advantages closed after waiting too long (the most recent first), for the page of the rewards.
export function adExpiredView(world) {
  return [...(world?.adExpired ?? [])].reverse();
}
// What a force stands for in the polls' segments: its agenda, or the priorities of its camp while it has none yet.
function agendaOf(party) {
  if (party.agenda?.length) return party.agenda;
  return CAMP_PRIORITIES[(party.axis ?? 0) >= 1 ? 'destra' : (party.axis ?? 0) <= -1 ? 'sinistra' : 'centro'].slice(0, 3);
}
// What a poll says besides its rows: "Altri", the forces under observation (emerging, still inside "Altri") and the
// forces that entered or left the survey this week.
function presenceSnapshot(world, results) {
  const shares = trueShares(world);
  const emerging = outsideForces(world).filter(force => force.presence?.status === PRESENCE.EMERGING)
    .map(force => ({ partyId: force.id, label: force.label, abbreviation: force.abbreviation ?? null, share: round1(shares.get(force.id) ?? 0) }))
    .sort((a, b) => b.share - a.share).slice(0, 6);
  return { others: round1(Math.max(0, 100 - results.reduce((sum, row) => sum + row.share, 0))), emerging, moves: (world.presenceMoves ?? []).filter(move => move.week === world.week) };
}
// The career opens with a snapshot of the real source: only the forces it measures, with its figures, and "Altri" as
// the source leaves it. No other force of the database gets a figure. The player's party, when the source does not
// measure it, is a simulated estimate outside the real total, marked as such.
// A career that chose a scenario in the wizard (real.scenario: { mode, seed, label, basedOn }) opens with an invented picture over the same forces, marked as a simulation: it never
// passes for the source's figures (source 'simulation', no `real` block) and says which real poll it started from.
function publishRealPoll(world, real, { date, stats = {} }) {
  const player = world.playerPartyId;
  const scenario = real.scenario ?? null;
  const measured = new Set(real.results.map(row => row.partyId));
  // The variations are the ones the source published (zero where it published none): the game invents no change for the first poll.
  const results = real.results.filter(row => world.parties.some(party => party.id === row.partyId)).map(row => ({ partyId: row.partyId, share: row.share, delta: Number.isFinite(row.delta) ? row.delta : 0, ...(scenario ? { scenario: true } : { real: true }) }));
  const others = round1(Math.max(0, 100 - results.reduce((sum, row) => sum + row.share, 0)));
  if (player && !measured.has(player)) results.push({ partyId: player, share: round1(nationalShares(world).find(row => row.partyId === player)?.share ?? 0), delta: 0, simulated: true, outsideSource: true });
  const regional = player ? Object.fromEntries(ITALIAN_REGIONS.map(region => [region, round1(regionalShares(world, region).find(row => row.partyId === player)?.share ?? 0)])) : {};
  const poll = {
    id: scenario ? `sondaggio-scenario-${scenario.mode}-${scenario.seed}` : `sondaggio-reale-${real.id}`, week: world.week, date: scenario ? date : real.referenceDate ?? real.publishedAt ?? date, institute: scenario ? `Quadro iniziale · scenario ${scenario.label.toLowerCase()}` : real.label, sample: null, margin: null, undecided: world.undecided, results, regional,
    local: player ? round1(localShares(world).find(row => row.partyId === player)?.share ?? 0) : null, regionalHome: player ? regional[world.place.region] ?? null : null,
    personal: { approval: round1(clamp((stats.popularity ?? 45) * 0.55 + (stats.reputation ?? 50) * 0.45, 0, 100)), popularity: stats.popularity ?? null, notoriety: stats.notoriety ?? null },
    government: null, executive: null, mood: null, why: [], others, othersSource: scenario ? 'scenario' : 'real', emerging: [], moves: [],
    ...(scenario
      ? { source: SIM, scenario }
      : { source: 'real', real: { id: real.id, label: real.label, publishedAt: real.publishedAt, verificationStatus: real.verificationStatus ?? 'verificato', verifiedAt: real.verifiedAt ?? null, transcribedAt: real.transcribedAt ?? null, referenceDate: real.referenceDate ?? null, deltaNote: real.deltaNote ?? null, fieldworkFrom: real.fieldworkFrom ?? null, fieldworkTo: real.fieldworkTo ?? null, sourceUrl: real.sourceUrl, sourceName: real.sourceName, method: real.method ?? null } })
  };
  world.polls = [...world.polls, poll].slice(-HISTORY);
  // The average of the observatory starts from the real one; the institutes begin to publish from the first simulated week.
  world.observatory = seedObservatory(world.observatory, { week: world.week, date: poll.date, rows: results.filter(row => !row.outsideSource), others, label: scenario ? poll.institute : real.label, scenario: Boolean(scenario) });
  return poll;
}
// Why the player's party moved: its own drivers, the effects in force (by cause), and the rest (rivals and sampling).
const EFFECT_LABELS = { 'crisi-interna': 'Crisi interna del partito', alleanza: 'Effetto dell’alleanza', rottura: 'Rottura di un’alleanza', carriera: 'Iniziative e risultati del politico', fiducia: 'Sfiducia nelle istituzioni' };
function explainShare(world, row) {
  const player = playerParty(world);
  if (!player || !row) return [];
  const total = world.parties.filter(inResults).reduce((sum, party) => sum + rawOf(world, party), 0) + othersOf(world);
  const factor = 100 / (total || 100);
  const byCause = {};
  for (const effect of world.effects.filter(item => item.scope === 'national' && (item.partyId === player.id || (item.strategy && item.strategy === player.strategy)))) {
    const label = effect.label ?? EFFECT_LABELS[effect.cause] ?? 'Altri fattori';
    byCause[label] = round2((byCause[label] ?? 0) + effect.delta);
  }
  const previous = player.lastEffects ?? {};
  player.lastEffects = byCause;
  const causes = [];
  for (const [label, value] of Object.entries(player.components ?? {})) if (Math.abs(value * factor) >= 0.05) causes.push({ label, delta: round1(value * factor) });
  for (const label of new Set([...Object.keys(byCause), ...Object.keys(previous)])) {
    const change = (byCause[label] ?? 0) - (previous[label] ?? 0);
    if (Math.abs(change * factor) >= 0.05) causes.push({ label: change > 0 || byCause[label] ? label : `Si esaurisce: ${label.toLowerCase()}`, delta: round1(change * factor) });
  }
  player.components = {};
  const explained = causes.reduce((sum, item) => sum + item.delta, 0);
  const rest = round1(row.delta - explained);
  if (Math.abs(rest) >= 0.1) causes.push({ label: 'Mosse degli altri partiti e oscillazione del campione', delta: rest });
  return causes.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 6);
}
export const latestPoll = world => world?.polls?.at(-1) ?? null;
export function playerPollShare(world, scope = 'national') {
  const poll = latestPoll(world);
  if (!poll || !world.playerPartyId) return null;
  if (scope === 'local') return poll.local;
  if (scope === 'regional') return poll.regionalHome ?? null;
  return poll.results.find(row => row.partyId === world.playerPartyId)?.share ?? null;
}
// The rows of a published poll as they were before the shift of the rewarded videos (see addAdTransfer): the world reads its own series without it.
function withoutAdShift(world, poll) {
  const shift = world.adShifts?.[poll?.id];
  return shift ? poll.results.map(row => shift[row.partyId] ? { ...row, share: round2(row.share - shift[row.partyId]) } : row) : poll?.results;
}
function trendOf(world, partyId, weeks = 4) {
  const rowOf = poll => poll ? withoutAdShift(world, poll)?.find(row => row.partyId === partyId)?.share : undefined;
  const now = rowOf(world.polls.at(-1));
  const then = rowOf(world.polls.at(-1 - weeks)) ?? rowOf(world.polls[0]);
  return Number.isFinite(now) && Number.isFinite(then) ? now - then : 0;
}

// ---------- events & dynamics ----------
function logEvent(world, date, entry) {
  world.events = [{ id: uniqueId(world.events, `cronaca-${world.week}-${world.events.length}-${world.rngState % 9973}`), week: world.week, date, tone: 'neutral', lines: [], source: SIM, ...entry }, ...world.events].slice(0, 40);
  return world.events[0];
}
function addEffect(world, effect) {
  if (!effect.delta) return;
  const entry = { id: uniqueId(world.effects, `effetto-${world.week}-${world.effects.length}-${world.rngState % 997}`), scope: 'national', remaining: 4, source: SIM, ...effect };
  world.effects.push({ ...entry, total: entry.remaining });
}
// The weight a clear reading of the opinion gives the parties that back (or fight) the executive for a few weeks: an effect like any other of the world, with its cause, that fades by itself.
export function opinionEffect(input, { delta, weeks, cause }) {
  const world = copy(input);
  addEffect(world, { strategy: 'governista', delta, remaining: weeks, cause });
  return world;
}
function playerParty(world) { return world.parties.find(item => item.isPlayer) ?? null; }
function applyWorldEvent(world, event, date, parliament) {
  const lines = [];
  if (event.executive) addEffect(world, { strategy: 'governista', delta: event.executive, remaining: event.duration, cause: event.id });
  if (event.challengers) addEffect(world, { strategy: 'opposizione', delta: event.challengers, remaining: event.duration, cause: event.id });
  if (event.small) {
    for (const party of world.parties.filter(item => !item.isPlayer && item.baseline < 5)) addEffect(world, { partyId: party.id, delta: event.small, remaining: event.duration, cause: event.id });
    // What helps or hurts the small forces also changes how much the ones outside the polls are noticed.
    for (const force of (world.latent ?? []).filter(item => item.support >= 0.3)) notice(force, Math.sign(event.small) * 3);
  }
  // The player's party is not moved by the events of the world: only by what the player does about them (reactions,
  // stances) and by the player's own standing.
  if (event.stability && parliament?.government && ['active', 'crisis'].includes(parliament.government.status)) {
    parliament.government.stability = clamp(Math.round((parliament.government.stability ?? 50) + event.stability), 0, 100);
    lines.push(`Stabilità del governo ${event.stability > 0 ? '+' : ''}${event.stability}`);
  }
  const moved = world.parties.filter(item => !item.isPlayer && inResults(item) && ((event.executive && item.strategy === 'governista') || (event.challengers && item.strategy === 'opposizione'))).map(item => item.label);
  if (moved.length) lines.push(`Effetti su chi ${event.executive && event.challengers ? 'sostiene o contrasta' : event.executive ? 'sostiene' : 'contrasta'} l’esecutivo: ${moved.slice(0, 3).join(', ')}`);
  return logEvent(world, date, { kind: 'evento', eventId: event.id, icon: event.icon, scope: event.scope, title: fill(event.title, world.place), body: fill(event.body, world.place), lines, tone: (event.stability ?? 0) < 0 || (event.majority ?? 0) < 0 ? 'bad' : 'neutral', reactable: Boolean(event.reactable) });
}

// ---------- chains of events ----------
// An event of the country sets other things in motion: weeks later a decree or a protest, a resignation or a motion of
// no confidence, a party that splits or makes peace, allies who distance themselves. The chains live in world.chains
// (a few at a time); what they do to the country (indicators, economy, trust) is handed to the society as shocks.
const CHAIN_LIMIT = 6;
function chainConditions(world, parliament) {
  const government = parliament?.government;
  const stability = government && ['active', 'crisis'].includes(government.status) ? government.stability ?? 50 : world.society?.executive?.approval ?? 48;
  const trust = world.society?.trust ?? 48;
  return { governoStabile: stability >= 50, governoDebole: stability < 50, fiduciaBassa: trust < 45, fiduciaAlta: trust >= 50 };
}
// Two chains of the same kind started the same day for the same force would get the same id: the id stays unique.
export function uniqueChainId(chains, base) {
  let id = base;
  for (let n = 2; (chains ?? []).some(item => item.id === id); n++) id = `${base}-${n}`;
  return id;
}
function scheduleNext(world, options, ctx, date, conditions) {
  const pool = (options ?? []).filter(option => !option.when || conditions[option.when]);
  if (!pool.length || (world.chains ?? []).length >= CHAIN_LIMIT) return null;
  let pick = draw(world) * pool.reduce((sum, option) => sum + option.weight, 0);
  const choice = pool.find(option => (pick -= option.weight) < 0) ?? pool[0];
  if (!choice.id || !WORLD_CHAIN_STAGES[choice.id]) return null;
  const [low, high] = choice.weeks ?? [2, 3];
  const weeks = low + Math.floor(draw(world) * (high - low + 1));
  const chain = { id: uniqueChainId(world.chains, `catena-${world.week}-${hash(`${choice.id}|${date}|${ctx.partyId ?? ''}`) % 99991}`), stageId: choice.id, due: advanceDays(date, weeks * 7), step: (ctx.step ?? 0) + 1, root: ctx.root, rootTitle: ctx.rootTitle, partyId: ctx.partyId ?? null, source: SIM };
  world.chains = [...(world.chains ?? []), chain];
  return chain;
}
const fillParty = (text, party) => String(text).replace(/\{party\}/g, party?.label ?? 'un partito');
function pushShock(world, shock) {
  if (!shock) return;
  world.pendingShocks = [...(world.pendingShocks ?? []), { ...shock, region: shock.region === 'home' ? world.place?.region ?? null : shock.region ?? null }];
}
// One stage of a chain (or the start of a party event): the effects of a world event, plus the force it concerns.
function applyStage(world, stage, id, ctx, date, parliament) {
  const party = ctx.partyId ? world.parties.find(item => item.id === ctx.partyId && item.active) : null;
  if (ctx.partyId && !party) return null;
  const title = fillParty(stage.title, party);
  const entry = applyWorldEvent(world, { ...stage, id, title, body: fillParty(stage.body, party) }, date, parliament);
  if (party) {
    if (stage.partyDelta) addEffect(world, { partyId: party.id, delta: stage.partyDelta, remaining: stage.duration ?? 3, cause: id, label: fill(title, world.place) });
    if (stage.partyCohesion) party.cohesion = clamp(Math.round((party.cohesion ?? 60) + stage.partyCohesion), 0, 100);
    const alliance = world.alliances.find(item => item.status === 'active' && item.partyIds.includes(party.id) && item.partyIds.length >= 2);
    if (alliance && stage.alliance) alliance.cohesion = clamp(Math.round(alliance.cohesion + stage.alliance), 0, 100);
    if (alliance && stage.alliesDelta) for (const other of alliance.partyIds.filter(item => item !== party.id && item !== world.playerPartyId)) addEffect(world, { partyId: other, delta: stage.alliesDelta, remaining: stage.duration ?? 3, cause: id });
    if (stage.partyDelta) entry.lines = [...entry.lines, `${party.label} ${stage.partyDelta > 0 ? '+' : ''}${stage.partyDelta}`];
    if (alliance && stage.alliance) entry.lines = [...entry.lines, `Coesione di ${alliance.label}: ${alliance.cohesion}`];
  }
  pushShock(world, stage.shock);
  Object.assign(entry, { chain: { root: ctx.root, rootTitle: ctx.rootTitle, step: ctx.step ?? 0 }, partyId: party?.id ?? null });
  return entry;
}
// The force a party event concerns: inquiries only for forces born in the game; divisions or choices for any force.
function eventTarget(world, event) {
  const pool = world.parties.filter(item => item.active && !item.isPlayer && inResults(item) && item.baseline >= 1.5 && (event.target !== 'simulated' || item.refSource === SIM));
  if (!pool.length) return null;
  let pick = draw(world) * pool.reduce((sum, item) => sum + Math.sqrt(item.baseline), 0);
  return pool.find(item => (pick -= Math.sqrt(item.baseline)) < 0) ?? pool[0];
}
function advanceChains(world, date, parliament, reactions, lines) {
  const conditions = chainConditions(world, parliament);
  const due = (world.chains ?? []).filter(chain => chain.due <= date).slice(0, 2);
  world.chains = (world.chains ?? []).filter(chain => !due.includes(chain));
  for (const chain of due) {
    const stage = WORLD_CHAIN_STAGES[chain.stageId];
    if (!stage) continue;
    const entry = applyStage(world, stage, chain.stageId, chain, date, parliament);
    if (!entry) continue;
    lines.push(`Sviluppi: ${entry.title}`);
    if (stage.reactable) reactions.push({ eventId: chain.stageId, title: entry.title, body: entry.body, scope: entry.scope ?? stage.scope ?? 'nazionale' });
    scheduleNext(world, stage.next, chain, date, conditions);
  }
}

// An alliance found pays as much as a search without partners costs, in the AVERAGE: the payment is relative to the share of the forces that look for partners and have found them, so that the strategy
// moves the forces among themselves (who is allied gains on who is not) without a net flow in favour of the forces that happen to be allied most of the time (a stream on the level without the anchor
// would raise them for good: the small forces in a coalition drifted +6% in ten years in a neutral country).
function coalitionPay(world, party) {
  const looking = world.parties.filter(item => item.active && item.strategy === 'coalizione');
  const allied = item => world.alliances.some(alliance => alliance.status === 'active' && alliance.partyIds.includes(item.id));
  const rate = looking.length ? looking.filter(allied).length / looking.length : 0;
  return allied(party) ? 0.01 * (1 - rate) * 2 : -0.01 * rate * 2;
}
// A party in crisis loses voters for good: close forces outside the polls pick up part of them, and get noticed.
function bleed(world, party) {
  const loss = round2(clamp(party.baseline * 0.03, 0.02, 0.08));
  bump(party, -loss, 0.5);
  const receivers = outsideForces(world).filter(force => distance(force, party) <= 1);
  const weights = receivers.map(force => ((force.visibility ?? 20) + 10) * ((isLatent(force) ? force.support : force.baseline) + 0.1));
  const total = weights.reduce((sum, value) => sum + value, 0);
  if (!total) return;
  receivers.forEach((force, index) => { bump(force, loss * 0.6 * weights[index] / total, 0.5); notice(force, 1.5); });
}
// ---------- goals and agendas of the parties (simulation) ----------
const GOALS = Object.freeze({
  soglia: { label: 'superare la soglia di sbarramento', strategy: 'coalizione' },
  governare: { label: 'restare al governo', strategy: 'governista' },
  guidare: { label: 'guidare il proprio schieramento', strategy: 'opposizione' },
  ricompattare: { label: 'ricompattarsi dopo le divisioni', strategy: 'autonoma' },
  crescere: { label: 'crescere nei consensi', strategy: null }
});
function goalOf(world, party) {
  const share = trueShares(world).get(party.id) ?? party.baseline;
  if (share < 3.5) return 'soglia';
  if (party.crisis || trendOf(world, party.id, 8) < -0.6) return 'ricompattare';
  if (party.governing) return 'governare';
  const camp = world.parties.filter(item => item.active && Math.sign(item.axis ?? 0) === Math.sign(party.axis ?? 0) && (item.axis ?? 0) !== 0);
  if ((party.axis ?? 0) !== 0 && camp.every(item => item.baseline <= party.baseline)) return 'guidare';
  return 'crescere';
}
// A force's priorities: areas of its camp, reshuffled every year (a new leadership, a new season, a new electorate).
function refreshAgenda(world, party, date) {
  const camp = (party.axis ?? 0) >= 1 ? 'destra' : (party.axis ?? 0) <= -1 ? 'sinistra' : 'centro';
  const pool = [...CAMP_PRIORITIES[camp]];
  // (an area promised to the player's party in an accord stays on the agenda while the term is open)
  const promised = world.alliances.filter(item => item.status === 'active' && item.partyIds.includes(party.id)).flatMap(item => item.terms ?? []).filter(term => term.kind === 'programma' && term.status === 'aperto' && term.partyId !== party.id).map(term => term.area).filter(Boolean).slice(0, 2);
  const agenda = [...promised];
  for (const area of promised) { const at = pool.indexOf(area); if (at >= 0) pool.splice(at, 1); }
  while (agenda.length < 3 && pool.length) agenda.push(pool.splice(Math.floor(draw(world) * pool.length), 1)[0]);
  const before = party.agenda;
  party.agenda = agenda;
  party.agendaSince = world.week - Math.floor(draw(world) * 6);
  if (before?.length && party.baseline >= 5) logEvent(world, date, { kind: 'strategia', icon: 'route', scope: 'nazionale', title: `${party.label} cambia priorità`, body: `Nello scenario al centro dell’agenda del partito ora ci sono ${agenda.map(id => AREA_BY_ID[id]?.label.toLowerCase() ?? id).join(', ')} (simulazione).`, tone: 'neutral', partyId: party.id });
}
// Every party pursues its own strategy and changes it when it stops paying off.
function partyAgents(world, date, { approval, player, playerIsLeader, playerStrategy }) {
  const offers = [];
  for (const party of world.parties.filter(item => item.active && !item.isPlayer && isSurveyed(item))) {
    party.cohesion = clamp(Math.round(party.cohesion + (draw(world) - 0.52) * 6 + (62 - party.cohesion) * 0.04), 0, 100);
    if (!party.crisis && party.cohesion < 30) {
      party.crisis = { since: world.week, source: SIM };
      addEffect(world, { partyId: party.id, delta: -0.8, remaining: 4, cause: 'crisi-interna' });
      logEvent(world, date, { kind: 'crisi', icon: 'alert', scope: 'nazionale', title: `Tensioni interne in ${party.label}`, body: 'Nello scenario il partito perde compattezza: dichiarazioni in ordine sparso e organi divisi (simulazione).', tone: 'bad', partyId: party.id });
    } else if (party.crisis && world.week - party.crisis.since >= 3 && party.cohesion >= 45) {
      party.crisis = null;
      logEvent(world, date, { kind: 'crisi', icon: 'link', scope: 'nazionale', title: `${party.label} ricompone le divisioni`, body: 'Nello scenario la crisi interna rientra (simulazione).', tone: 'neutral', partyId: party.id });
    }
    if (party.crisis) bleed(world, party);
    // What the party wants now (every quarter) and what it cares about (every year): both change with its situation.
    // Each party on its own calendar (not all in the same week).
    party.goalSince ??= world.week - Math.floor(draw(world) * 13);
    party.agendaSince ??= party.agenda ? world.week : world.week - 52 + Math.floor(draw(world) * 8);
    if (world.week - party.goalSince >= 13) { const goal = goalOf(world, party); if (goal !== party.goal && party.goal && party.baseline >= 5) logEvent(world, date, { kind: 'strategia', icon: 'route', scope: 'nazionale', title: `${party.label}: nuovo obiettivo`, body: `Nello scenario il partito punta ora a ${GOALS[goal].label} (simulazione).`, tone: 'neutral', partyId: party.id }); party.goal = goal; party.goalSince = world.week; }
    if (world.week - party.agendaSince >= 52) refreshAgenda(world, party, date);
    // What the strategy yields this week: backing or fighting the executive pays with the approval of the government
    // (around its neutral level); an alliance found pays as much as a search without partners costs.
    const effect = party.strategy === 'governista' ? (approval - APPROVAL_NEUTRAL) / 500 : party.strategy === 'opposizione' ? (APPROVAL_NEUTRAL - approval) / 500 : party.strategy === 'coalizione' ? coalitionPay(world, party) : 0;
    party.baseline = round2(Math.max(0.3, party.baseline + effect * sizeFactor(party.baseline, 6)));
    // Re-thinking the strategy: losing ground, or the climate turned.
    const trend = trendOf(world, party.id);
    if (world.week - party.strategySince >= 6 && (trend < -0.4 || draw(world) < 0.08)) {
      const options = (approval < APPROVAL_NEUTRAL - 6 ? ['opposizione', 'coalizione'] : approval > APPROVAL_NEUTRAL + 6 ? ['governista', 'coalizione'] : ['autonoma', 'coalizione', 'opposizione', 'governista']).filter(item => item !== party.strategy);
      // The goal of the moment points to a strategy; the climate and chance decide among the others.
      const preferred = GOALS[party.goal]?.strategy;
      const choice = preferred && preferred !== party.strategy && draw(world) < 0.6 ? preferred : options[Math.floor(draw(world) * options.length)] ?? party.strategy;
      if (choice !== party.strategy) {
        party.strategy = choice;
        party.strategySince = world.week;
        logEvent(world, date, { kind: 'strategia', icon: 'route', scope: 'nazionale', title: `${party.label} cambia strategia: ${STRATEGIES[choice].label.toLowerCase()}`, body: trend < -0.4 ? 'Dopo settimane in calo nei sondaggi, nello scenario il partito sceglie una nuova linea (simulazione).' : 'Nello scenario il partito sceglie una nuova linea (simulazione).', tone: 'neutral', partyId: party.id });
      }
    }
    // Relationship with the player's party: it fades, and conflicting lines wear it down.
    if (player) {
      const clash = (party.strategy === 'opposizione' && playerStrategy === 'governista') || (party.strategy === 'governista' && playerStrategy === 'opposizione');
      // Collocazione keeps pulling: close forces warm up over time, distant ones cool down.
      const ideology = (1.5 - distance(party, player)) * 0.15;
      party.playerRelation = round1(clamp(party.playerRelation * 0.97 + (clash ? -1.5 : party.strategy === playerStrategy ? 0.5 : 0) + ideology, -100, 100));
      const cooldown = key => world.week - (world.cooldowns[`${key}|${party.id}`] ?? -99);
      const allied = world.alliances.some(item => item.status === 'active' && item.partyIds.includes(player.id));
      if (playerIsLeader && party.strategy === 'coalizione' && party.playerRelation >= 15 && distance(party, player) <= 2 && !world.grudges?.[tieKey(party.id, player.id)] && !allied && cooldown('alleanza') >= 10 && draw(world) < 0.35) {
        world.cooldowns[`alleanza|${party.id}`] = world.week;
        offers.push({ templateId: 'proposta-alleanza', partyId: party.id, label: party.label, strategy: STRATEGIES[party.strategy].label });
      } else if (party.strategy === 'opposizione' && party.playerRelation <= -15 && cooldown('attacco') >= 8 && draw(world) < 0.3) {
        world.cooldowns[`attacco|${party.id}`] = world.week;
        offers.push({ templateId: 'attacco-avversario', partyId: party.id, label: party.label });
      }
    }
  }
  return offers;
}
// Why two forces can agree: collocazione, shared majority, common interest. An agreement across distant camps is
// only possible as a motivated tactical exception (both small and under the threshold, or both in crisis).
function agreementMotive(a, b) {
  const gap = distance(a, b);
  if (gap <= 1) return `affinità di collocazione (${a.position ?? 'n.d.'} e ${b.position ?? 'n.d.'})`;
  if (a.governing && b.governing) return 'stessa maggioranza di governo';
  if (gap === 2) return 'programmi compatibili su alcuni temi';
  if (a.baseline < 3 && b.baseline < 3) return 'accordo tattico per superare la soglia di sbarramento (eccezione motivata)';
  if (a.crisis && b.crisis) return 'accordo di sopravvivenza tra due forze in crisi (eccezione motivata)';
  return null;
}
function breakWithGrudge(world, alliance, date, reason) {
  alliance.status = 'broken';
  alliance.brokenAt = date;
  for (let i = 0; i < alliance.partyIds.length; i++) for (let j = i + 1; j < alliance.partyIds.length; j++) {
    const key = tieKey(alliance.partyIds[i], alliance.partyIds[j]);
    world.grudges[key] = 40;
    world.ties[key] = round1(clamp((world.ties[key] ?? 0) - 25, -100, 100));
  }
  // The forces of the world pay the break; the player's party only for its own moves (breakAlliance).
  for (const id of alliance.partyIds.filter(id => id !== world.playerPartyId)) addEffect(world, { partyId: id, delta: -0.3, remaining: 3, cause: 'rottura' });
  stirOutside(world, alliance.partyIds, 4);
  logEvent(world, date, { kind: 'rottura', icon: 'unlink', scope: 'nazionale', title: `Si rompe ${withArticle(alliance.label)}`, body: `${reason} Il rancore resterà: per molto tempo sarà difficile ritrovare un accordo (simulazione).`, tone: 'bad' });
}
// “l’intesa…”, “la coalizione…”: alliances are feminine nouns in Italian.
const withArticle = label => { const text = String(label ?? '').charAt(0).toLocaleLowerCase('it-IT') + String(label ?? '').slice(1); return /^[aeiouàèéìòù]/i.test(text) ? `l’${text}` : `la ${text}`; };

// ---------- coalitions: more forces, negotiations, vetoes, concessions, ruptures ----------
// An alliance can grow into a coalition of several forces. A force that wants to join negotiates: it asks for
// something (candidacies in the single-member colleges, a point of the programme, the leadership when it weighs
// almost as much as the leader), or puts a veto on a member it has a grudge with. The members decide: they concede,
// or the talks fail. Coalitions live on the relations among their members and lose first their most distant member.
// Before a general election everything accelerates: the electoral law rewards whoever runs together.
const COALITION_SEASON_WEEKS = 52;
const camps = world => world.alliances.filter(item => item.status === 'active').map(alliance => ({ alliance, members: alliance.partyIds.map(id => world.parties.find(party => party.id === id && party.active)).filter(Boolean) })).filter(item => item.members.length);
const leaderOf = members => [...members].sort((a, b) => b.baseline - a.baseline)[0];
function campFit(world, party, camp) {
  const leader = leaderOf(camp.members);
  const ties = camp.members.reduce((sum, member) => sum + (world.ties[tieKey(party.id, member.id)] ?? 0), 0) / camp.members.length;
  const gap = distance(party, leader);
  const size = trueShares(world).get(party.id) ?? party.baseline;
  const governing = camp.members.every(member => member.governing) && party.governing;
  return ties / 45 - gap * 0.85 + (party.strategy === 'coalizione' ? 0.7 : party.strategy === 'autonoma' ? -0.7 : 0) + (party.goal === 'soglia' ? 0.6 : 0) + (size < 3 ? 0.4 : size > 15 ? -0.3 : 0) + (party.crisis ? 0.2 : 0) + (governing ? 0.8 : 0);
}
// What a force asks to join, and whether the members concede it. Returns { accepted, term, excluded }.
function negotiate(world, party, camp) {
  const leader = leaderOf(camp.members);
  const shares = trueShares(world);
  const own = shares.get(party.id) ?? party.baseline, lead = shares.get(leader.id) ?? leader.baseline;
  const enemy = camp.members.find(member => world.grudges?.[tieKey(party.id, member.id)] || (world.ties[tieKey(party.id, member.id)] ?? 0) < -30);
  const term = enemy ? { kind: 'veto', partyId: party.id, target: enemy.id, text: `${party.label} pone il veto su ${enemy.label}` }
    : own >= lead * 0.75 ? { kind: 'guida', partyId: party.id, text: `${party.label} chiede la guida della coalizione` }
    : party.agenda?.length && draw(world) < 0.5 ? { kind: 'programma', partyId: party.id, area: party.agenda[0], text: `${party.label} chiede di mettere ${AREA_BY_ID[party.agenda[0]]?.label.toLowerCase() ?? 'un suo tema'} al centro del programma` }
    : { kind: 'collegi', partyId: party.id, text: `${party.label} chiede più collegi di quanto pesa` };
  // What the force brings against what it costs: its votes, the relations with the members, the price of the request.
  const value = Math.sqrt(Math.max(0.3, own)) / 3 + camp.members.reduce((sum, member) => sum + (world.ties[tieKey(party.id, member.id)] ?? 0), 0) / camp.members.length / 120;
  const cost = { veto: enemy ? Math.sqrt(Math.max(0.3, shares.get(enemy.id) ?? enemy.baseline)) / 2.5 : 0, guida: 0.9, programma: 0.15, collegi: 0.3 }[term.kind];
  const accepted = draw(world) < clamp(0.45 + value - cost, 0.05, 0.9);
  return { accepted, term, excluded: accepted && term.kind === 'veto' ? enemy : null };
}
// Whether a force can come into a camp with its own partners: close enough to the leader and not at odds with the members (the same rule when a camp is joined and when a force is invited).
const campCompatible = (world, party, camp) => campFit(world, party, camp) > -0.4 && distance(party, leaderOf(camp.members)) <= 2;
// `mode`: 'merge' (the default: a force bound to another accord brings its compatible partners along) or 'individual' (only that force moves; every partner stays in the accord they were in, which keeps its terms,
// leader and registrations). `joined` collects who moved, so that nobody changes accord without the caller and the chronicle knowing it.
function joinCamp(world, camp, party, date, reason, { terms = null, due = null, mode = 'merge', consent = null } = {}) {
  const alliance = camp.alliance;
  // A force already bound to another accord brings its partners along when they are all compatible (the accords merge, the conditions go with them). When some partner is not, the accord stays
  // with the ones that stay: it loses members only through a recorded decision (chronicle and history), and ends only when fewer than two remain.
  const previous = world.alliances.find(item => item !== alliance && item.status === 'active' && item.partyIds.includes(party.id));
  const newcomers = [party.id];
  let stays = [];
  if (previous) {
    const partners = previous.partyIds.filter(item => item !== party.id && !alliance.partyIds.includes(item)).map(id => world.parties.find(item => item.id === id && item.active)).filter(Boolean);
    const coming = mode === 'individual' ? [] : partners.filter(partner => campCompatible(world, partner, camp) && (!consent || consent(partner)));
    stays = partners.filter(partner => !coming.includes(partner));
    newcomers.push(...coming.map(item => item.id));
    if (!stays.length) {
      previous.status = 'merged'; previous.mergedInto = alliance.id; previous.brokenAt = date;
      // The accords of the alliance that merges are not lost: its conditions still stand (and are checked at the vote) and its cohesion weighs on the new one.
      alliance.terms = [...(alliance.terms ?? []), ...(previous.terms ?? [])].slice(-8);
      alliance.cohesion = clamp(Math.round((alliance.cohesion + (previous.cohesion ?? alliance.cohesion)) / 2), 0, 100);
      // The electoral registrations of the accord that merges are not lost either: each one (the approved, the rejected, the legacy ones) passes to the new accord, unless it already has one for the same election and type.
      // A registration is never rewritten: the ones of concluded elections stay exactly as they were; the composition (`members`) of the accord that made it travels with it, so that an approval is checked
      // again for an open election when the members are no longer the ones it was granted to (see coalitionApproval).
      if (Array.isArray(previous.coalitions) && previous.coalitions.length) {
        const own = Array.isArray(alliance.coalitions) ? alliance.coalitions : (alliance.coalitions = []);
        for (const record of previous.coalitions) {
          if (own.some(item => item.electionId === record.electionId && item.type === record.type)) continue;
          own.push({ ...record, mergedFrom: previous.id, members: record.members ?? [...previous.partyIds] });
        }
        alliance.history = [...(alliance.history ?? []), { date, text: `Le registrazioni elettorali di «${previous.label}» passano all’accordo (${previous.coalitions.length})` }].slice(-12);
      }
    } else {
      previous.partyIds = previous.partyIds.filter(id => !newcomers.includes(id));
      settleLeader(world, previous);
      previous.cohesion = clamp(previous.cohesion - 6, 0, 100);
      if (previous.withPlayer && !previous.partyIds.includes(world.playerPartyId)) previous.withPlayer = false;
      const text = `${newcomers.map(id => world.parties.find(item => item.id === id)?.label ?? id).join(' e ')} ${newcomers.length > 1 ? 'passano' : 'passa'} a «${alliance.label}»`;
      previous.history = [...(previous.history ?? []), { date, text }].slice(-12);
      if (previous.partyIds.length < 2) { previous.status = 'broken'; previous.brokenAt = date; }
      else if (previous.withPlayer) settleKind(world, previous);
      logEvent(world, date, { kind: 'rottura', icon: 'unlink', scope: 'nazionale', title: `${previous.label}: ${text.charAt(0).toLocaleLowerCase('it-IT') + text.slice(1)}`, body: `${previous.partyIds.length < 2 ? 'L’accordo si scioglie perché non resta più un partner' : `Restano insieme ${previous.partyIds.map(id => world.parties.find(item => item.id === id)?.label ?? id).join(', ')}`}: ${stays.map(item => item.label).join(' e ')} non ${stays.length > 1 ? 'sono compatibili' : 'è compatibile'} con la nuova coalizione e non ${stays.length > 1 ? 'vengono' : 'viene'} trascinat${stays.length > 1 ? 'i' : 'o'} via (simulazione).`, tone: 'bad' });
    }
  }
  alliance.partyIds = [...new Set([...alliance.partyIds, ...newcomers])];
  alliance.kind = 'coalizione';
  // A term obtained entering the coalition is a commitment of the allies: it has a state and a term (the vote), and it changes the world — the leadership passes, the area goes on the agenda of
  // the others — so that it can be checked at the vote (settleElectoralTerms).
  // (the requests the other forces make among themselves stay what they were: a story of the world, not a commitment of the game)
  const mine = Boolean(party.isPlayer);
  if (terms) alliance.terms = [...(alliance.terms ?? []), mine ? { ...terms, id: `${alliance.id}|${terms.kind}|${(alliance.terms ?? []).length + 1}`, date, due, status: 'aperto', evidence: null } : { ...terms, date }].slice(-8);
  if (mine && terms?.kind === 'guida') alliance.leaderId = party.id;
  if (mine && terms?.kind === 'programma' && terms.area) for (const other of alliance.partyIds.map(id => world.parties.find(item => item.id === id)).filter(item => item && item.id !== party.id)) other.agenda = [terms.area, ...(other.agenda ?? []).filter(id => id !== terms.area)].slice(0, 3);
  alliance.cohesion = clamp(Math.round(alliance.cohesion - 2 - (terms ? 3 : 0)), 0, 100);
  alliance.history = [...(alliance.history ?? []), { date, text: `${newcomers.map(id => world.parties.find(item => item.id === id)?.label ?? id).join(' e ')} ${newcomers.length > 1 ? 'entrano' : 'entra'} nella coalizione${previous ? ` ${previous && !stays.length ? `(confluisce l’accordo «${previous.label}»)` : ''}` : ''}` }].slice(-12);
  for (const id of newcomers) for (const member of alliance.partyIds.filter(item => item !== id)) world.ties[tieKey(id, member)] = round1(clamp((world.ties[tieKey(id, member)] ?? 0) + 6, -100, 100));
  const members = alliance.partyIds.map(id => world.parties.find(item => item.id === id)).filter(Boolean);
  const leader = leaderOf(members);
  // An intesa that takes a third force becomes a coalition: its name, its leader (the largest force, unless a condition gave it to another) and its kind follow.
  if (alliance.partyIds.length >= 3 && !alliance.leaderId && leader) alliance.leaderId = leader.id;
  if (alliance.partyIds.length >= 3 && /^(?:Intesa|Alleanza) /.test(alliance.label) && !LED.test(alliance.label)) alliance.label = ledName(alliance, leader.label);
  if (mine && terms?.kind === 'guida' && alliance.partyIds.length >= 3) alliance.label = ledName(alliance, party.label);
  const names = newcomers.map(id => world.parties.find(item => item.id === id)?.label ?? id);
  logEvent(world, date, { kind: 'alleanza', icon: 'link', scope: 'nazionale', title: `${names.join(' e ')} ${newcomers.length > 1 ? 'entrano' : 'entra'} nella coalizione di ${leader?.label ?? 'un’altra forza'}`, body: `${reason === 'soglia' ? 'Da soli il rischio è restare sotto la soglia di sbarramento' : reason === 'invito' ? 'L’invito del partito più grande è stato accolto' : 'Programmi e rapporti abbastanza vicini'}${terms ? `; accordo raggiunto: ${terms.text}, gli alleati concedono` : ''}${previous && !stays.length ? `. L’accordo «${previous.label}» confluisce nella coalizione con i suoi impegni` : ''} (simulazione).`, tone: 'neutral' });
}
// The player's party joins a coalition (an invitation accepted), with or without asking for conditions.
function joinCoalitionCore(input, allianceId, date, { terms = false, due = null } = {}) {
  const world = copy(input);
  const player = playerParty(world);
  const alliance = world.alliances.find(item => item.id === allianceId && item.status === 'active');
  if (!player || !alliance) throw new Error('La coalizione non è più disponibile.');
  // Already inside: nothing happens twice (no new terms, no new ties, no second boost).
  if (alliance.partyIds.includes(player.id)) return { world: input, joined: true, term: null, already: true };
  const members = alliance.partyIds.map(id => world.parties.find(item => item.id === id)).filter(Boolean);
  // a request already refused cannot be repeated for seven days; heavy programme conflicts with a member are conditions to negotiate first
  const asked = refusalKey(player.id, alliance.id);
  const cooldown = refusalBlock(world, asked, date);
  if (cooldown) throw new Error(`${withArticle(alliance.label)}: ${cooldown}`);
  const clashes = members.map(member => ({ member, program: compareProgram(world, player, member) })).filter(item => item.program.hard.length);
  if (terms && clashes.length) {
    const why = `programmi incompatibili con ${clashes.map(item => item.member.label).join(' e ')} su ${[...new Set(clashes.flatMap(item => item.program.hard.map(row => row.label.toLowerCase())))].join(', ')}`;
    recordRefusal(world, asked, date, why);
    logEvent(world, date, { kind: 'rottura', icon: 'unlink', scope: 'nazionale', title: `${withArticle(alliance.label)} respinge la richiesta di adesione`, body: `Motivo: ${why}. Serve un compromesso sul tema; la richiesta potrà essere ripresentata fra sette giorni (simulazione).`, tone: 'bad', partyId: player.id });
    return { world, joined: false, term: { kind: 'incompatibilita', text: why }, blocked: why, retryAfter: world.refusals[asked].until };
  }
  if (terms) {
    const talks = negotiate(world, player, { alliance, members });
    if (!talks.accepted) {
      recordRefusal(world, asked, date, talks.term.text);
      for (const member of members) world.ties[tieKey(player.id, member.id)] = round1(clamp((world.ties[tieKey(player.id, member.id)] ?? 0) - 6, -100, 100));
      logEvent(world, date, { kind: 'rottura', icon: 'unlink', scope: 'nazionale', title: `Nessun accordo con ${withArticle(alliance.label)}`, body: `${talks.term.text}: gli alleati non concedono, il tuo partito resta fuori (simulazione).`, tone: 'bad' });
      return { world, joined: false, term: talks.term };
    }
    if (talks.excluded) leaveCoalition(world, alliance, talks.excluded, date, `escluso dal veto di ${player.label}`);
    joinCamp(world, { alliance, members: alliance.partyIds.map(id => world.parties.find(item => item.id === id)).filter(Boolean) }, player, date, 'invito', { terms: talks.term, due });
  } else joinCamp(world, { alliance, members }, player, date, 'invito');
  alliance.withPlayer = true;
  addEffect(world, { partyId: player.id, delta: 0.3, remaining: 4, cause: 'alleanza' });
  return { world, joined: true, term: null };
}
// A coalition whose leading force walks out is led by the largest force still in it (and named after it).
function settleLeader(world, alliance) {
  const members = alliance.partyIds.map(id => world.parties.find(item => item.id === id)).filter(Boolean);
  const named = LED_NAME.exec(alliance.label ?? '')?.[1] ?? null;
  const coalition = alliance.kind === 'coalizione' || alliance.partyIds.length >= 3;
  if (!alliance.leaderId && !coalition) return;
  if (alliance.leaderId && alliance.partyIds.includes(alliance.leaderId)) { if (named && named !== world.parties.find(item => item.id === alliance.leaderId)?.label && !members.some(item => item.label === named)) alliance.label = ledName(alliance, world.parties.find(item => item.id === alliance.leaderId).label); return; }
  const leader = leaderOf(members);
  const before = alliance.leaderId;
  alliance.leaderId = leader?.id ?? alliance.partyIds[0] ?? null;
  if (leader && LED.test(alliance.label ?? '')) alliance.label = ledName(alliance, leader.label);
  if (leader && before && before !== leader.id) alliance.history = [...(alliance.history ?? []), { text: `La guida passa a ${leader.label}` }].slice(-12);
}
function leaveCoalition(world, alliance, member, date, reason) {
  alliance.partyIds = alliance.partyIds.filter(id => id !== member.id);
  settleLeader(world, alliance);
  alliance.cohesion = clamp(alliance.cohesion - 6, 0, 100);
  if (member.isPlayer) alliance.withPlayer = false;
  alliance.history = [...(alliance.history ?? []), { date, text: `${member.label} lascia l’accordo: ${reason}` }].slice(-12);
  if (alliance.withPlayer) settleKind(world, alliance);
  for (const id of alliance.partyIds) world.ties[tieKey(member.id, id)] = round1(clamp((world.ties[tieKey(member.id, id)] ?? 0) - 15, -100, 100));
  world.grudges[tieKey(member.id, leaderOf(alliance.partyIds.map(id => world.parties.find(item => item.id === id)).filter(Boolean))?.id ?? '')] = 30;
  logEvent(world, date, { kind: 'rottura', icon: 'unlink', scope: 'nazionale', title: `${member.label} lascia ${withArticle(alliance.label)}`, body: `${reason.charAt(0).toLocaleUpperCase('it-IT') + reason.slice(1)}: gli altri restano insieme, ma la coalizione è più debole (simulazione).`, tone: 'bad', partyId: member.id });
  // When the one who goes is the player's party the break touches its polls and its relations with the others too (as when the player walks out himself).
  if (member.isPlayer) {
    addEffect(world, { partyId: member.id, delta: -0.3, remaining: 3, cause: 'rottura' });
    for (const id of alliance.partyIds) { const party = world.parties.find(item => item.id === id && !item.isPlayer); if (party) party.playerRelation = round1(clamp(party.playerRelation - 10, -100, 100)); world.grudges[tieKey(member.id, id)] = 30; }
  }
  if (alliance.partyIds.length < 2) { alliance.status = 'broken'; alliance.brokenAt = date; }
}
function allianceDynamics(world, date, { nationalVoteIn = null, player = null, playerIsLeader = false } = {}) {
  const offers = [];
  // Every coalition is led by one of its members (also for saves where the leader had walked out).
  for (const alliance of world.alliances) settleLeader(world, alliance);
  world.grudges ??= {};
  for (const key of Object.keys(world.grudges)) { world.grudges[key] = round1(world.grudges[key] - 0.4); if (world.grudges[key] <= 0) delete world.grudges[key]; }
  for (const [key, value] of Object.entries(world.ties)) {
    const [a, b] = key.split('|').map(id => world.parties.find(item => item.id === id));
    if (!a || !b) continue;
    // Strategies, collocazione and old wounds pull relations every week.
    const ideology = (2 - distance(a, b)) * 0.25;
    const majority = a.strategy === 'governista' && b.strategy === 'governista' ? 0.3 : 0;
    world.ties[key] = round1(clamp(value * 0.99 + (a.strategy === b.strategy ? 0.8 : -0.4) + ideology + majority - (world.grudges[key] ?? 0) / 100, -100, 100));
  }
  const season = Number.isFinite(nationalVoteIn) && nationalVoteIn >= 0 && nationalVoteIn <= COALITION_SEASON_WEEKS;
  // A pole nobody joined dissolves once the electoral season is over.
  for (const alliance of world.alliances.filter(item => item.status === 'active' && item.partyIds.length < 2 && !season)) { alliance.status = 'closed'; alliance.brokenAt = date; }
  // Alliances and coalitions live on the relations among their members and on the distance from the leader.
  for (const camp of camps(world).filter(item => item.alliance.partyIds.length >= 2)) {
    const { alliance, members } = camp;
    if (members.length < 2) { alliance.status = 'broken'; alliance.brokenAt = date; continue; }
    const pairs = members.flatMap((first, index) => members.slice(index + 1).map(second => world.ties[tieKey(first.id, second.id)] ?? 0));
    const tie = pairs.reduce((sum, value) => sum + value, 0) / (pairs.length || 1);
    const leader = leaderOf(members);
    const farthest = members.filter(item => item !== leader).sort((a, b) => distance(b, leader) - distance(a, leader))[0];
    const strain = farthest ? Math.max(0, distance(farthest, leader) - 1) * 1.2 : 0;
    alliance.cohesion = clamp(Math.round(alliance.cohesion + (draw(world) - 0.53) * 7 + (62 - alliance.cohesion) * 0.05 + tie / 50 - strain - (members.length >= 4 ? 0.5 : 0)), 0, 100);
    if (alliance.cohesion >= 25) continue;
    // A coalition of three or more in crisis loses its farthest member and only him: when that member is the player's party it is its own exit (explained in the chronicle and in the accord), not the end of the whole accord.
    if (members.length >= 3 && farthest) leaveCoalition(world, alliance, farthest, date, farthest.isPlayer ? `i partner non reggono più la distanza dal tuo partito (${strain > 1 ? 'troppa distanza sui programmi' : 'veti incrociati e accuse reciproche'})` : strain > 1 ? 'troppa distanza sui programmi' : 'veti incrociati e accuse reciproche');
    else breakWithGrudge(world, alliance, date, strain > 1 ? 'Troppa distanza sui programmi: l’accordo non regge.' : 'Veti incrociati e accuse reciproche: gli alleati vanno ognuno per la propria strada.');
  }
  // New agreements between two free forces.
  const allied = new Set(world.alliances.filter(item => item.status === 'active').flatMap(item => item.partyIds));
  if (draw(world) < 0.07) {
    const free = world.parties.filter(item => item.active && !item.isPlayer && isSurveyed(item) && !allied.has(item.id));
    const pairs = free.flatMap((first, index) => free.slice(index + 1).map(second => [first, second, world.ties[tieKey(first.id, second.id)] ?? 0]))
      .filter(([first, second, tie]) => !world.grudges[tieKey(first.id, second.id)] && agreementMotive(first, second) && (distance(first, second) <= 2 ? tie >= 15 : tie >= 35 && draw(world) < 0.2) && (first.strategy === 'coalizione' || second.strategy === 'coalizione' || first.strategy === second.strategy))
      .sort((x, y) => y[2] - x[2]);
    if (pairs.length) {
      const [first, second] = pairs[0];
      const motive = agreementMotive(first, second);
      world.alliances.push({ id: `alleanza-${world.week}-${hash(first.id + second.id) % 9973}`, label: `Intesa simulata ${first.label} – ${second.label}`, partyIds: [first.id, second.id], cohesion: 64, since: date, status: 'active', motive, source: SIM });
      logEvent(world, date, { kind: 'alleanza', icon: 'link', scope: 'nazionale', title: `Intesa tra ${first.label} e ${second.label}`, body: `Motivo: ${motive}. Nello scenario le due forze annunciano un percorso comune (simulazione, non un accordo reale).`, tone: 'neutral' });
    }
  }
  // Coalitions grow: all year round slowly, fast in the year before a general election (poles first).
  const urgency = Number.isFinite(nationalVoteIn) && nationalVoteIn >= 0 && nationalVoteIn <= COALITION_SEASON_WEEKS ? clamp(1 - nationalVoteIn / COALITION_SEASON_WEEKS, 0.15, 1) : 0.08;
  if (urgency > 0.1) for (const party of world.parties.filter(item => item.active && !item.isPlayer && isSurveyed(item) && (trueShares(world).get(item.id) ?? 0) >= 12 && !camps(world).some(camp => camp.alliance.partyIds.includes(item.id)))) {
    if (party.strategy === 'autonoma' && draw(world) < 0.5) continue;
    world.alliances.push({ id: `coalizione-${world.week}-${hash(party.id) % 9973}`, label: `Coalizione guidata da ${party.label}`, partyIds: [party.id], leaderId: party.id, kind: 'coalizione', cohesion: 64, since: date, status: 'active', electoral: true, motive: 'polo del proprio schieramento', source: SIM });
  }
  const current = camps(world);
  for (const party of world.parties.filter(item => item.active && !item.isPlayer && isSurveyed(item) && !current.some(camp => camp.members.length >= 2 && camp.alliance.partyIds.includes(item.id)))) {
    const own = current.find(camp => camp.alliance.partyIds.includes(party.id));
    const options = current.filter(camp => camp !== own && !camp.alliance.partyIds.includes(party.id) && distance(party, leaderOf(camp.members)) <= 2).map(camp => ({ camp, fit: campFit(world, party, camp) })).sort((a, b) => b.fit - a.fit);
    const best = options[0];
    if (!best || best.fit < -0.6) continue;
    // A pole alone joins another pole only when they are close.
    if (own && own.members.length === 1 && (trueShares(world).get(party.id) ?? 0) >= 12 && best.fit < 0.4) continue;
    if (draw(world) >= clamp(0.02 + urgency * 0.2 * (1 / (1 + Math.exp(-best.fit * 1.6))), 0.01, 0.3)) continue;
    // A force that already counts, or holds a grudge, negotiates before joining.
    const small = (trueShares(world).get(party.id) ?? 0) < 3;
    const talks = small && !best.camp.members.some(member => world.grudges?.[tieKey(party.id, member.id)]) ? null : negotiate(world, party, best.camp);
    if (talks && !talks.accepted) {
      for (const member of best.camp.members) world.ties[tieKey(party.id, member.id)] = round1(clamp((world.ties[tieKey(party.id, member.id)] ?? 0) - 8, -100, 100));
      logEvent(world, date, { kind: 'rottura', icon: 'unlink', scope: 'nazionale', title: `Trattativa fallita tra ${party.label} e ${withArticle(best.camp.alliance.label)}`, body: `${talks.term.text}: gli alleati non concedono (simulazione).`, tone: 'neutral', partyId: party.id });
      continue;
    }
    if (talks?.excluded) leaveCoalition(world, best.camp.alliance, talks.excluded, date, `escluso dal veto di ${party.label}`);
    joinCamp(world, { alliance: best.camp.alliance, members: best.camp.alliance.partyIds.map(id => world.parties.find(item => item.id === id)).filter(Boolean) }, party, date, small ? 'soglia' : best.fit > 1 ? 'affinita' : 'invito', { terms: talks?.term ?? null });
  }
  // The player's party: the coalition closest to it invites it (the secretary decides; otherwise the party decides).
  if (player && urgency > 0.1 && !camps(world).some(camp => camp.members.length >= 2 && camp.alliance.partyIds.includes(player.id))) {
    const best = camps(world).filter(camp => camp.members.length && !camp.alliance.partyIds.includes(player.id) && distance(player, leaderOf(camp.members)) <= 2).map(camp => ({ camp, fit: campFit(world, { ...player, strategy: player.strategy ?? 'coalizione' }, camp) })).sort((a, b) => b.fit - a.fit)[0];
    const leader = best ? leaderOf(best.camp.members) : null;
    if (best && leader && best.fit > -0.5 && world.week - (world.cooldowns[`coalizione|${leader.id}`] ?? -99) >= 12 && draw(world) < 0.1 + urgency * 0.3) {
      world.cooldowns[`coalizione|${leader.id}`] = world.week;
      if (playerIsLeader) offers.push({ templateId: 'proposta-coalizione', partyId: leader.id, label: leader.label, allianceId: best.camp.alliance.id, coalition: best.camp.alliance.label, members: String(best.camp.members.length) });
    }
  }
  if (draw(world) < 0.03) {
    const count = world.figures.length + 1;
    const figure = { id: `figura-${count}-${world.rngState % 9973}`, name: identityOf(`figura-civica|${count}|${world.rngState % 9973}`).displayName, role: 'Volto civico', partyId: null, since: date, status: 'active', simulated: true, source: SIM };
    world.figures.push(figure);
    logEvent(world, date, { kind: 'figura', icon: 'user', scope: 'locale', title: 'Emerge un nuovo volto civico', body: `${figure.name}: un amministratore civico di ${world.place.region || 'una regione'} guadagna visibilità (figura simulata, non una persona reale).`, tone: 'neutral' });
  }
  return offers;
}

// ---------- evolution of the parties (simulation only) ----------
// Congresses, leadership changes, internal minorities, splits, mergers, reorganisations and new forces.
// Nothing here is attributed to real people: new leaders are "nuova segreteria (simulata)", new forces carry explicit labels.
function congress(world, party, date, force = null) {
  const trend = trendOf(world, party.id, 8);
  const change = force ?? draw(world) < (party.cohesion < 40 || trend < -0.6 ? 0.55 : 0.18);
  party.life.congresses += 1;
  party.life.nextCongress = world.week + 150 + Math.floor(draw(world) * 70);
  if (change) {
    party.life.leadership = 'nuova';
    party.cohesion = clamp(party.cohesion + 12, 0, 100);
    party.life.minority = round1(clamp(party.life.minority - 8, 8, 60));
    addEffect(world, { partyId: party.id, delta: round2(0.2 + draw(world) * 0.4), remaining: 8, cause: 'congresso', label: 'Nuova segreteria' });
    const options = ['autonoma', 'coalizione', 'opposizione', 'governista'].filter(item => item !== party.strategy);
    if (draw(world) < 0.5) { party.strategy = options[Math.floor(draw(world) * options.length)]; party.strategySince = world.week; }
    logEvent(world, date, { kind: 'congresso', icon: 'crown', scope: 'nazionale', title: `Congresso di ${party.label}: cambia la leadership`, body: `Nello scenario una nuova segreteria (simulata, nessuna persona reale) guida il partito${party.strategySince === world.week ? ` e sceglie una nuova linea: ${STRATEGIES[party.strategy].label.toLowerCase()}` : ''}.`, tone: 'neutral', partyId: party.id });
  } else {
    party.life.leadership = 'confermata';
    party.cohesion = clamp(party.cohesion + 5, 0, 100);
    logEvent(world, date, { kind: 'congresso', icon: 'crown', scope: 'nazionale', title: `Congresso di ${party.label}: confermata la linea`, body: 'Nello scenario la maggioranza interna vince il congresso; la minoranza resta in campo (simulazione).', tone: 'neutral', partyId: party.id });
  }
}
function split(world, parent, date) {
  const direction = Number.isFinite(parent.axis) ? (parent.axis === 0 ? (draw(world) < 0.5 ? -1 : 1) : Math.sign(parent.axis)) : 1;
  const share = round2(parent.baseline * (0.14 + draw(world) * 0.1));
  parent.baseline = round2(Math.max(0.3, parent.baseline - share * 0.85));
  parent.anchor = round2(Math.max(0.3, parent.anchor - share * 0.6));
  parent.life.minority = round1(clamp(parent.life.minority - 15, 8, 60));
  parent.cohesion = clamp(parent.cohesion + 10, 0, 100);
  const count = world.parties.filter(item => item.origin === 'evoluzione').length + 1;
  const force = addParty(world, { id: `evoluzione-scissione-${world.week}-${hash(parent.id) % 997}`, label: `Scissione da ${shortName(parent.label)} (forza simulata n.${count})`, baseline: share, refSource: 'simulation', origin: 'evoluzione', axis: clamp((parent.axis ?? 0) + direction, -3, 3), strategy: 'opposizione', parentId: parent.id, presence: presenceFor(PRESENCE.EMERGING, world.week) }, world.week);
  force.parentId = parent.id;
  force.visibility = 45;
  for (const other of world.parties) if (other !== force) world.ties[tieKey(force.id, other.id)] = other === parent ? -35 : initialTie(world, force, other);
  logEvent(world, date, { kind: 'scissione', icon: 'unlink', scope: 'nazionale', title: `Scissione in ${parent.label}`, body: `Nello scenario la minoranza interna lascia il partito e fonda una nuova forza (${force.label}). Nessun dirigente reale è coinvolto: è un’evoluzione simulata. Per ora il suo consenso è dentro “Altri”: gli istituti la rileveranno se regge.`, tone: 'bad', partyId: parent.id });
}
// A congress or a split that HAPPENS NOW (a starting situation of a new career, the Test Lab): the same evolution the weeks produce on their own, with its news, ties and effects.
// kind: 'leadership' (a congress that changes the leadership), 'congresso' (a congress, outcome by the dice of the world), 'scissione' (the internal minority leaves).
export function forcePartyEvent(input, { partyId, kind, date }) {
  const world = structuredClone(input);
  const party = world.parties.find(item => item.id === partyId && item.active !== false);
  if (!party) throw new Error('Partito non trovato nel mondo politico.');
  party.life ??= { nextCongress: world.week + 80, minority: 22, leadership: 'uscente', congresses: 0 };
  if (kind === 'scissione') { if ((party.baseline ?? 0) < 1.5) throw new Error(`${party.label} è troppo piccolo per una scissione.`); party.life.minority = Math.max(party.life.minority ?? 22, 30); split(world, party, date); }
  else congress(world, party, date, kind === 'leadership' ? true : null);
  return world;
}
// the largest force (by consensus in the scenario) that is not the player's: the party a starting situation acts on
export function largestOtherParty(world) {
  return [...(world?.parties ?? [])].filter(item => item.active !== false && !item.isPlayer).sort((a, b) => (b.baseline ?? 0) - (a.baseline ?? 0))[0] ?? null;
}
function merge(world, absorber, absorbed, date) {
  // What justifies the merger, kept with the force: its state and permanence, the simulated consensus of both and the published figure of the latest poll.
  const shares = trueShares(world);
  const evidence = { rule: 'fusione', from: absorbed.presence?.status ?? PRESENCE.SURVEYED, to: 'fusa', week: world.week, date, into: absorber.id, intoLabel: absorber.label, share: round2(shares.get(absorbed.id) ?? absorbed.baseline), intoShare: round2(shares.get(absorber.id) ?? absorber.baseline), weeksIn: world.week - (absorbed.presence?.since ?? world.week), minWeeks: MERGE_RULES.minWeeks, maxShare: MERGE_RULES.maxShare, published: publishedOf(world, absorbed.id) };
  absorbed.mergedEvidence = evidence;
  world.cooldowns.fusione = world.week;
  world.presenceMoves = [...(world.presenceMoves ?? []), { week: world.week, date, id: absorbed.id, label: absorbed.label, from: evidence.from, to: PRESENCE.NONE, merged: true, player: false, evidence }].slice(-40);
  absorbed.active = false;
  absorbed.governing = false;   // a force that is no longer there supports no Government
  absorbed.mergedInto = absorber.id;
  absorber.baseline = round2(absorber.baseline + absorbed.baseline * 0.8);
  absorber.anchor = round2(absorber.anchor + absorbed.anchor * 0.6);
  // The accords of the absorbed force: it leaves them, they do not all end. A coalition of three or more goes on without it; an intesa of two ends (closed, not broken, when its partner is the absorber itself).
  for (const alliance of world.alliances.filter(item => item.status === 'active' && item.partyIds.includes(absorbed.id))) {
    const rest = alliance.partyIds.filter(id => id !== absorbed.id);
    if (rest.length >= 2) {
      alliance.partyIds = rest; settleLeader(world, alliance); alliance.cohesion = clamp(alliance.cohesion - 3, 0, 100);
      if (alliance.withPlayer && !rest.includes(world.playerPartyId)) alliance.withPlayer = false;
      if (alliance.withPlayer) settleKind(world, alliance);
      alliance.history = [...(alliance.history ?? []), { date, text: `${absorbed.label} confluisce in ${absorber.label} e lascia l’accordo` }].slice(-12);
    } else {
      alliance.status = rest.includes(absorber.id) ? 'closed' : 'broken'; alliance.brokenAt = date;
      alliance.history = [...(alliance.history ?? []), { date, text: `${absorbed.label} confluisce in ${absorber.label}: ${rest.includes(absorber.id) ? 'l’accordo si chiude con la fusione' : 'l’accordo si scioglie'}` }].slice(-12);
    }
  }
  logEvent(world, date, { kind: 'fusione', icon: 'link', scope: 'nazionale', title: `${absorbed.label} confluisce in ${absorber.label}`, body: `Nello scenario due forze vicine (${absorber.position ?? 'collocazione n.d.'}) uniscono liste e organizzazione per contare di più (simulazione, non un accordo reale).`, tone: 'neutral' });
}
function partyLife(world, date, trust = 48) {
  for (const party of world.parties.filter(item => item.active && !item.isPlayer && isSurveyed(item))) {
    party.life ??= { nextCongress: world.week + 80, minority: 22, leadership: 'uscente', congresses: 0 };
    // The internal minority grows when the party is divided and losing ground.
    party.life.minority = round1(clamp(party.life.minority + (party.cohesion < 40 ? 0.6 : -0.2) + (trendOf(world, party.id, 6) < -0.5 ? 0.4 : 0), 8, 60));
    if (world.week >= party.life.nextCongress) congress(world, party, date);
    else if (party.cohesion < 32 && party.life.minority > 40 && party.baseline >= 3 && draw(world) < 0.06 * crowding(world)) split(world, party, date);
    else if (party.cohesion < 35 && !party.crisis && draw(world) < 0.02) {
      party.cohesion = clamp(party.cohesion + 8, 0, 100);
      logEvent(world, date, { kind: 'organizzazione', icon: 'route', scope: 'nazionale', title: `${party.label} si riorganizza`, body: 'Nello scenario nuovi dipartimenti e coordinatori territoriali provano a ricompattare il partito (simulazione).', tone: 'neutral', partyId: party.id });
    }
  }
  // Two close forces with good relations can merge: the small ones more easily, a federation of larger ones rarely.
  if (draw(world) < 0.03) {
    // a merger answers to the rules of the survey: permanence, cooldown (of the force and of the world), not consolidated
    const shares = trueShares(world);
    const pool = world.week - (world.cooldowns.fusione ?? -99) < MERGE_RULES.cooldown ? [] : world.parties.filter(item => item.active && !item.isPlayer && isSurveyed(item) && item.baseline < 8 && !mergeProblem(world, item, shares));
    const pairs = pool.flatMap((a, index) => pool.slice(index + 1).map(b => [a, b])).filter(([a, b]) => distance(a, b) <= 1 && (world.ties[tieKey(a.id, b.id)] ?? 0) >= (a.baseline + b.baseline < 5 ? 40 : 60) && !world.grudges?.[tieKey(a.id, b.id)]);
    if (pairs.length) { const [a, b] = pairs[Math.floor(draw(world) * pairs.length)]; if (a.baseline >= b.baseline) merge(world, a, b, date); else merge(world, b, a, date); }
  }
  // A split that did not take off goes back home when the wounds have healed (a ricomposizione).
  for (const force of world.parties.filter(item => item.active && item.origin === 'evoluzione' && item.parentId && item.baseline < 1.5 && world.week - (item.createdWeek ?? world.week) >= 52)) {
    const parent = world.parties.find(item => item.id === force.parentId && item.active);
    if (parent && !world.grudges?.[tieKey(force.id, parent.id)] && (world.ties[tieKey(force.id, parent.id)] ?? -100) >= 10 && !mergeProblem(world, force) && world.week - (world.cooldowns.fusione ?? -99) >= MERGE_RULES.cooldown && draw(world) < 0.05) { merge(world, parent, force, date); break; }
  }
  // New forces: a civic list now and then; a protest movement when trust in the institutions is low. Rarer when many
  // new forces already crowd the field.
  const born = (kind, label, axis, baseline, strategy, body, masculine = false) => {
    const count = world.parties.filter(item => item.origin === 'evoluzione').length + 1;
    const force = addParty(world, { id: `evoluzione-${kind}-${world.week}-${world.rngState % 997}`, label: `${label} (${masculine ? 'simulato' : 'simulata'} n.${count})`, baseline, refSource: 'simulation', origin: 'evoluzione', axis, strategy, presence: presenceFor(PRESENCE.EMERGING, world.week) }, world.week);
    for (const other of world.parties) if (other !== force) world.ties[tieKey(force.id, other.id)] = initialTie(world, force, other);
    force.visibility = 35;
    // a new force knows from its first day what it wants and what it cares about (it used to wait for the first round of the calendar, up to thirteen weeks)
    force.goal = goalOf(world, force); force.agenda = agendaOf(force);
    logEvent(world, date, { kind: 'nuova-forza', icon: 'spark', scope: 'nazionale', title: kind === 'protesta' ? 'Nasce un movimento di protesta' : 'Nasce una nuova forza civica', body: `${force.label}: ${body} (forza simulata, non un partito reale). Entrerà nei sondaggi solo se il consenso regge.`, tone: 'neutral' });
  };
  if (draw(world) < 0.004 * crowding(world)) born('civica', 'Nuova forza civica', Math.round((draw(world) - 0.5) * 2), round2(0.8 + draw(world) * 0.9), 'autonoma', 'amministratori locali e associazioni si presentano insieme');
  if (trust < 40 && draw(world) < (40 - trust) * 0.0008 * crowding(world)) born('protesta', 'Movimento di protesta', draw(world) < 0.5 ? 0 : (draw(world) < 0.5 ? -3 : 3), round2(0.6 + draw(world) * 0.8), 'opposizione', 'la sfiducia nelle istituzioni porta in piazza cittadini senza partito', true);
}

// ---------- presence in the polls: the weekly step (simulation) ----------
const SPOTLIGHT_COOLDOWN = 6;
// Between the start of two rises (of different forces) at least this many weeks.
const RISE_COOLDOWN = 12;
const levelOf = force => isLatent(force) ? force.support : force.baseline;
// What a rising force gains comes from the voters of the close forces in the polls (all of them if none is close).
function takeFrom(world, force, amount) {
  const surveyed = world.parties.filter(party => party.active && !party.isPlayer && isSurveyed(party));
  const close = surveyed.filter(party => distance(party, force) <= 1);
  const donors = close.length ? close : surveyed;
  const total = donors.reduce((sum, party) => sum + party.baseline, 0);
  if (total > 0) for (const party of donors) bump(party, -amount * party.baseline / total, 0.5);
}
// A rise is the only way a force outside the polls gains ground for good: it starts from a condition (voters leaving a
// close party in trouble, distrust for the forces at the far ends, the European campaign, media attention), lasts a
// few months, then the force keeps part of what it gained. One at a time, and never two in a row.
function startRise(world, force, date, reason) {
  // A regional force grows at home: its weight in a national poll moves far less.
  force.rise = { since: world.week, until: world.week + 12 + Math.floor(draw(world) * 18), rate: round4((0.03 + draw(world) * 0.04) * (force.regional ? 0.35 : 1)), reason };
  world.cooldowns.rise = world.week;
  notice(force, 20);
  logEvent(world, date, { kind: 'visibilita', icon: 'trendUp', scope: 'nazionale', title: `${force.label} guadagna consensi`, body: `Nello scenario ${force.label} cresce (${reason}): per ora il suo consenso è dentro “Altri”; se regge per settimane, gli istituti potrebbero iniziare a rilevarla (simulazione, nessuna dichiarazione o iniziativa reale).`, tone: 'neutral', partyId: force.id });
}
function outsideDynamics(world, date, trust = 48) {
  const year = Number(String(date).slice(0, 4));
  const month = Number(String(date).slice(5, 7));
  const euroYear = year >= 2029 && (year - 2029) % 5 === 0;
  // Forces outside the polls go back towards their own level, which returns over the years to their original size;
  // during a rise they grow, taking voters from the close forces in the polls.
  for (const force of outsideForces(world)) {
    notice(force, ((force.baseVisibility ?? 20) - (force.visibility ?? 20)) * 0.06);
    if (force.rise && world.week > force.rise.until) force.rise = null;
    if (force.rise) {
      const gain = round4(force.rise.rate * Math.max(0.2, 1 - levelOf(force) / 2.5));
      bump(force, gain, 0.5);
      force.visibility = Math.max(force.visibility ?? 20, (force.baseVisibility ?? 20) + 20);
      takeFrom(world, force, gain * 0.9);
    } else if (isLatent(force)) {
      force.support = round4(Math.max(0.02, force.support + (force.anchor - force.support) * 0.05 + (draw(world) - 0.5) * 0.01 * (0.3 + force.support)));
      force.anchor = round4(Math.max(0.02, force.anchor + ((force.base ?? force.anchor) - force.anchor) * 0.01));
    }
  }
  // Low trust in the institutions feeds the forces at the far ends: a small shared pool, not a gift to each of them.
  if (trust < 42) {
    const extremes = outsideForces(world).filter(force => Math.abs(force.axis ?? 0) >= 3);
    const weights = extremes.map(force => (levelOf(force) + 0.05) * ((force.visibility ?? 20) + 10));
    const total = weights.reduce((sum, value) => sum + value, 0);
    if (total > 0) extremes.forEach((force, index) => { const gain = (42 - trust) * 0.0005 * weights[index] / total; bump(force, gain, 0.5); takeFrom(world, force, gain); });
  }
  // Media attention for a force outside the polls: a chance to be noticed, not an entry. It turns into a rise only
  // when a condition backs it. Rooted forces, anti-system forces when trust is low, neighbours of parties in trouble
  // get it more often; the same force not twice within five months.
  if (world.week - (world.cooldowns.spotlight ?? -99) >= SPOTLIGHT_COOLDOWN && draw(world) < 0.2) {
    const surveyed = world.parties.filter(item => item.active && !item.isPlayer && isSurveyed(item));
    const troubleOf = force => surveyed.find(party => distance(party, force) <= 1 && (party.crisis || trendOf(world, party.id, 8) < -0.5)) ?? null;
    const pool = outsideForces(world).filter(force => !force.rise && (force.presence?.cooldownUntil ?? -1) <= world.week && world.week - (force.spotlightWeek ?? -99) >= 20);
    const weights = pool.map(force => (levelOf(force) + 0.1) * ((force.baseVisibility ?? 20) + 10) * (Math.abs(force.axis ?? 0) >= 3 && trust < 45 ? 2 : 1) * (troubleOf(force) ? 1.6 : 1));
    const total = weights.reduce((sum, value) => sum + value, 0);
    if (total > 0) {
      let pick = draw(world) * total;
      const force = pool.find((item, index) => (pick -= weights[index]) < 0) ?? pool[0];
      force.spotlightWeek = world.week;
      world.cooldowns.spotlight = world.week;
      notice(force, 16 + draw(world) * 10);
      const trouble = troubleOf(force);
      const distrust = Math.abs(force.axis ?? 0) >= 3 && trust < 42;
      const euro = euroYear && month >= 2 && month <= 5;
      const chance = 0.1 + (trouble ? 0.25 : 0) + (distrust ? 0.15 : 0) + (euro ? 0.15 : 0) + (levelOf(force) >= 0.3 ? 0.1 : 0);
      const reason = trouble ? `elettori delusi da ${trouble.label} guardano altrove` : distrust ? 'cresce la sfiducia nelle istituzioni' : euro ? 'la campagna per le europee dà spazio alle liste minori' : 'più attenzione dei media';
      // Several forces can grow at the same time, each rarer than the one before (attention and voters are limited).
      const rising = outsideForces(world).filter(item => item.rise).length;
      if (world.week - (world.cooldowns.rise ?? -99) >= RISE_COOLDOWN && draw(world) < chance * Math.pow(0.4, rising)) startRise(world, force, date, reason);
      // Attention for a tiny force changes little and makes no news.
      else if (levelOf(force) >= 0.1) logEvent(world, date, { kind: 'visibilita', icon: 'megaphone', scope: 'nazionale', title: `Più attenzione per ${force.label}`, body: 'Nello scenario i media parlano di più di questa forza, che è fuori dai sondaggi nazionali: senza un consenso che cresce e regge per settimane, gli istituti non la rileveranno (simulazione, nessuna dichiarazione o iniziativa reale).', tone: 'neutral', partyId: force.id });
    }
  }
  // Attention is limited: when the latent forces not in a rise grow together beyond their usual weight, they compete
  // for the same voters.
  const settled = (world.latent ?? []).filter(item => !item.rise);
  const pool = settled.reduce((sum, item) => sum + item.support, 0);
  const usual = settled.reduce((sum, item) => sum + (item.base ?? item.support), 0) * 1.6;
  if (pool > usual && usual > 0) for (const force of settled) { force.support = round4(Math.max(0.02, force.support * usual / pool)); force.anchor = round4(Math.max(0.02, force.anchor * usual / pool)); }
  // European elections (every five years from 2029, proportional with a 4% threshold): the minor lists get a stage.
  if (month === 5 && euroYear && world.euroVote !== year && outsideForces(world).length) {
    world.euroVote = year;
    for (const force of outsideForces(world).filter(item => levelOf(item) >= 0.25)) notice(force, 10);
    logEvent(world, date, { kind: 'visibilita', icon: 'ballot', scope: 'nazionale', title: 'Campagna per le europee: spazio alle liste minori', body: 'Nello scenario il voto proporzionale con soglia al 4% dà visibilità anche alle forze fuori dai sondaggi nazionali (simulazione).', tone: 'neutral' });
  }
  // Spring local elections: the minor lists measure their weight on the ground, the rooted ones get noticed.
  if (month === 6 && world.localVote !== year && outsideForces(world).length) {
    world.localVote = year;
    for (const force of outsideForces(world)) if (force.regional || levelOf(force) >= 0.4) notice(force, force.regional ? 8 : 4);
    logEvent(world, date, { kind: 'visibilita', icon: 'ballot', scope: 'locale', title: 'Amministrative: le liste minori si misurano sul territorio', body: 'Nello scenario le forze fuori dai sondaggi nazionali si presentano nei comuni al voto: chi è radicato guadagna visibilità (simulazione, nessun risultato reale).', tone: 'neutral' });
  }
}
function presenceText(force, from, to, reason) {
  const name = force.isPlayer ? `il tuo partito (${force.label})` : force.label;
  const own = force.isPlayer;
  if (to === PRESENCE.EMERGING) return { title: `${force.label}: forza emergente`, body: `Nello scenario ${name} resta sopra lo 0,6% stimato da settimane (${reason}): gli istituti iniziano a tenerne conto, ma il dato resta dentro “Altri” (simulazione).`, tone: own ? 'good' : 'neutral' };
  if (to === PRESENCE.SURVEYED && from === PRESENCE.EMERGING) return { title: `${force.label} entra nei sondaggi`, body: `Stabilmente sopra l’1% da un mese: da questa settimana gli istituti rilevano ${force.label} con una propria voce. Colore, serie e storico da qui in avanti sono simulati.`, tone: own ? 'good' : 'neutral' };
  if (to === PRESENCE.CONSOLIDATED) return { title: `${force.label} si consolida nei sondaggi`, body: 'Sopra il 3% da tre mesi: è ormai una presenza stabile delle rilevazioni (simulazione).', tone: own ? 'good' : 'neutral' };
  if (to === PRESENCE.SURVEYED) return { title: `${force.label} perde terreno nei sondaggi`, body: 'Sotto il 2,2% da due mesi: resta rilevata, ma non è più una forza consolidata (simulazione).', tone: own ? 'bad' : 'neutral' };
  if (from === PRESENCE.EMERGING) return { title: `${force.label} non sfonda`, body: 'Il consenso stimato non supera la soglia della rilevazione: gli istituti smettono di tenerne conto (simulazione).', tone: own ? 'bad' : 'neutral' };
  return { title: `${force.label} esce dai sondaggi`, body: `Sotto lo 0,6% da due mesi: gli istituti non rilevano più ${force.label} e il suo consenso torna tra “Altri”. La sua storia nei sondaggi resta (simulazione).`, tone: own ? 'bad' : 'neutral' };
}
// A force of the database that enters the survey becomes a full force of the world: colour, logo, series, relations.
function promote(world, entry) {
  world.latent = world.latent.filter(item => item !== entry);
  const party = addParty(world, { id: entry.id, label: entry.label, officialName: entry.officialName, abbreviation: entry.abbreviation, brandColor: entry.brandColor, refSource: entry.refSource, origin: entry.origin, baseline: entry.support, position: entry.position, axis: entry.axis, presence: entry.presence, reference: entry.reference ?? null }, world.week);
  party.anchor = round2(Math.max(0.3, entry.anchor));
  party.visibility = entry.visibility;
  for (const other of world.parties) if (other !== party) world.ties[tieKey(party.id, other.id)] ??= initialTie(world, party, other);
  const player = playerParty(world);
  if (player && Number.isFinite(player.axis) && Number.isFinite(party.axis)) party.playerRelation = round1(clamp(12 - 8 * Math.abs(player.axis - party.axis), -30, 20));
  return party;
}
// The published figure of a force in the latest poll (an institute's number, rounded, with its noise), told apart from the simulated consensus the thresholds read.
function publishedOf(world, id) {
  const poll = world.polls?.at(-1);
  const row = poll?.results?.find(item => item.partyId === id);
  return row && Number.isFinite(row.share) ? { share: round1(row.share), date: poll.date ?? null, institute: poll.institute ?? null } : null;
}
function movePresence(world, force, to, date, reason = null, evidence = null) {
  const presence = force.presence;
  const from = presence.status;
  const proof = evidence ? { ...evidence, from, to, week: world.week, date, published: publishedOf(world, force.id) } : null;
  Object.assign(presence, { status: to, since: world.week, above: 0, below: 0 });
  if (to === PRESENCE.SURVEYED && from === PRESENCE.EMERGING) presence.entries = (presence.entries ?? 0) + 1;
  if (to === PRESENCE.NONE) {
    presence.cooldownUntil = world.week + (from === PRESENCE.EMERGING ? PRESENCE_RULES.fade.cooldown : PRESENCE_RULES.exit.cooldown);
    if (surveyedStatus(from)) {
      presence.exits = (presence.exits ?? 0) + 1;
      // What is left becomes the new floor: no bounce back only because the old level was higher.
      if (!isLatent(force)) { force.anchor = round2(Math.min(force.anchor ?? force.baseline, force.baseline + 0.1)); force.visibility = 20; force.exitedWeek = world.week; }
    }
  }
  presence.log = [...(presence.log ?? []), { week: world.week, date, from, to, ...(proof ? { evidence: proof } : {}) }].slice(-6);
  if (to === PRESENCE.NONE && proof) presence.lastExit = { ...proof, cooldownUntil: presence.cooldownUntil };
  const party = to === PRESENCE.SURVEYED && isLatent(force) ? promote(world, force) : force;
  if (to === PRESENCE.SURVEYED && from === PRESENCE.EMERGING) party.enteredWeek = world.week;
  world.presenceMoves = [...(world.presenceMoves ?? []), { week: world.week, date, id: force.id, label: force.label, from, to, player: Boolean(force.isPlayer), ...(proof ? { evidence: { ...proof, ...(to === PRESENCE.NONE ? { cooldownUntil: presence.cooldownUntil } : {}) } } : {}) }].slice(-40);
  const text = presenceText(force, from, to, reason);
  logEvent(world, date, { kind: 'sondaggi', icon: 'chart', scope: 'nazionale', title: text.title, body: text.body, tone: text.tone, partyId: force.id });
}
// Every week, every force is measured against the thresholds: how long it has held them decides, and nothing moves
// during a cooldown or before the minimum permanence.
function presenceStep(world, date, stats = {}) {
  const shares = trueShares(world);
  const rules = PRESENCE_RULES;
  for (const force of [...world.parties.filter(item => item.active), ...(world.latent ?? [])]) {
    const share = shares.get(force.id) ?? 0;
    const presence = force.presence ??= initialPresence(share, world.week);
    presence.recent = [...(presence.recent ?? []), round2(share)].slice(-8);
    const trend = presence.recent.length >= 6 ? share - presence.recent.at(-6) : 0;
    // The player's party is noticed through its leader's notoriety and its own size.
    const visibility = clamp(force.isPlayer ? (stats.notoriety ?? 30) * 0.6 + share * 12 : (force.visibility ?? 20) + share * 8, 0, 100);
    const held = (condition, key) => (presence[key] = condition ? (presence[key] ?? 0) + 1 : 0);
    const weeksIn = world.week - (presence.since ?? world.week);
    if (presence.status === PRESENCE.NONE) {
      const ready = (presence.cooldownUntil ?? -1) <= world.week && share >= rules.emerge.share && (trend >= rules.emerge.trend || visibility >= rules.emerge.visibility || share >= rules.emerge.size);
      if (held(ready, 'above') >= rules.emerge.weeks) movePresence(world, force, PRESENCE.EMERGING, date, trend >= rules.emerge.trend ? 'in crescita' : share >= rules.emerge.size ? 'per il suo peso' : 'sempre più visibile');
    } else if (presence.status === PRESENCE.EMERGING) {
      const up = held(share >= rules.enter.share && visibility >= rules.enter.visibility, 'above');
      const down = held(share < rules.fade.share, 'below');
      if (up >= rules.enter.weeks && weeksIn >= rules.enter.minWeeks) movePresence(world, force, PRESENCE.SURVEYED, date);
      // Half a year under observation without breaking through: the institutes stop watching.
      else if ((down >= rules.fade.weeks && weeksIn >= rules.fade.minWeeks) || weeksIn >= rules.fade.maxWeeks) movePresence(world, force, PRESENCE.NONE, date, null, down >= rules.fade.weeks && weeksIn >= rules.fade.minWeeks ? { rule: 'soglia', share: exact(share), threshold: rules.fade.share, weeksBelow: down, weeksRequired: rules.fade.weeks, weeksIn, minWeeks: rules.fade.minWeeks } : { rule: 'osservazione', share: exact(share), threshold: rules.enter.share, weeksIn, maxWeeks: rules.fade.maxWeeks });
    } else if (presence.status === PRESENCE.SURVEYED) {
      const up = held(share >= rules.consolidate.share, 'above');
      const threshold = rules.exit.share;
      const down = held(share < threshold, 'below');
      if (up >= rules.consolidate.weeks) movePresence(world, force, PRESENCE.CONSOLIDATED, date);
      else if (down >= rules.exit.weeks && weeksIn >= rules.exit.minWeeks) movePresence(world, force, PRESENCE.NONE, date, null, { rule: 'soglia', share: exact(share), threshold, weeksBelow: down, weeksRequired: rules.exit.weeks, weeksIn, minWeeks: rules.exit.minWeeks });
    } else if (presence.status === PRESENCE.CONSOLIDATED) {
      presence.above = 0;
      if (held(share < rules.weaken.share, 'below') >= rules.weaken.weeks) movePresence(world, force, PRESENCE.SURVEYED, date);
    }
  }
  world.others = othersOf(world);
}
// ---------- who stands in an election (simulation) ----------
// The forces that run in a general or a European election, drawn from the world and never from chance: the forces the polls measure (and the
// player's own), the ones under observation (emerging), the real forces that stood at the last national vote and are still active (`precedent`:
// their ids), and the regional forces of the region of the race (`regionId`). Nothing enters or leaves by a draw: a force enters when its
// presence in the polls says so, or because it stood last time, and leaves with the world (a merger, an exit from the polls). A real force
// that stands without being measured has the simulated consensus the polls give it (never below the 0,1–0,8% of initialConsensus); what the
// unmeasured participants hold comes out of "Altri" of the poll, never from the measured forces.
// Returns { participants: [{ id, label, abbreviation, refSource, origin, share, surveyed, reason, regional, regionId, position, axis, isPlayer }], others }.
// The recent national polls of a force, weighted (the latest counts most): the average the opening of a general or European campaign leans on. One poll is the truth plus the error of its sample;
// the error of an institute persists from week to week (POLL_ERROR_MEMORY), so an average of the last readings is steadier than the last one, and the opening takes only HALF of it (the other half is
// what the model holds underneath): the noise of one sample never becomes the stable consensus of the campaign.
export const OPENING_POLL_WEIGHTS = Object.freeze([0.4, 0.3, 0.2, 0.1]);
export const OPENING_POLL_BLEND = 0.5;
export function recentPollAverage(world, partyId, weights = OPENING_POLL_WEIGHTS) {
  const polls = [...(world?.polls ?? [])].reverse().filter(poll => poll.results?.some(row => row.partyId === partyId)).slice(0, weights.length);
  if (!polls.length) return null;
  const used = weights.slice(0, polls.length), total = used.reduce((sum, weight) => sum + weight, 0);
  const value = polls.reduce((sum, poll, index) => sum + (poll.results.find(row => row.partyId === partyId)?.share ?? 0) * used[index], 0) / total;
  const last = polls[0];
  return { share: round2(value), polls: polls.length, last: { share: last.results.find(row => row.partyId === partyId)?.share ?? null, date: last.date ?? null, institute: last.institute ?? null, sample: last.sample ?? null, margin: last.margin ?? null } };
}
export function electionRoster(world, { type = 'politiche', regionId = null, precedent = [], limit = 28 } = {}) {
  if (!world?.parties) return null;
  const shares = trueShares(world);
  const prior = new Set(precedent);
  const rows = [];
  const seen = new Set();
  const push = (force, reason, share) => {
    if (seen.has(force.id)) return;
    seen.add(force.id);
    const latent = isLatent(force);
    rows.push({ id: force.id, label: force.label, abbreviation: force.abbreviation ?? null, officialName: force.officialName ?? null, refSource: force.refSource ?? 'real', origin: force.origin ?? 'real', share: round2(share), surveyed: !latent && isSurveyed(force), reason, regional: Boolean(force.regional), regionId: force.regionId ?? null, position: force.position ?? null, axis: Number.isFinite(force.axis) ? force.axis : null, isPlayer: Boolean(force.isPlayer), color: force.color ?? null, brandColor: force.brandColor ?? null });
  };
  for (const party of world.parties.filter(item => item.active && inResults(item))) push(party, party.isPlayer ? 'giocatore' : 'rilevata', shares.get(party.id) ?? party.baseline);
  // A general or European campaign opens on the polls: the surveyed forces take half of the average of the recent readings (see recentPollAverage) and half of what the model holds, and are brought back
  // to the same total (the opening does not create or remove votes: it only moves them towards what the institutes saw). Each row keeps the trace of its three numbers.
  if (['politiche', 'europee'].includes(type)) {
    const surveyed = rows.filter(row => row.surveyed || row.isPlayer);
    const before = surveyed.reduce((sum, row) => sum + row.share, 0);
    for (const row of surveyed) {
      const average = recentPollAverage(world, row.id);
      row.underlying = row.share;
      row.pollAverage = average?.share ?? null;
      row.poll = average?.last ?? null;
      if (average) row.share = round2(row.share * (1 - OPENING_POLL_BLEND) + average.share * OPENING_POLL_BLEND);
    }
    const after = surveyed.reduce((sum, row) => sum + row.share, 0);
    if (after > 0 && before > 0) for (const row of surveyed) row.share = round2(row.share * before / after);
  }
  const own = new Set(rows.map(row => row.id));
  const outside = outsideForces(world).filter(force => force.active !== false && !own.has(force.id) && !force.mergedInto);
  for (const force of outside) {
    const state = force.presence?.status;
    const away = Boolean(force.regionId) && Boolean(regionId) && force.regionId !== regionId;
    const regionalOnly = Boolean(force.regional || force.regionId) && (!regionId || force.regionId !== regionId);
    const reason = state === PRESENCE.EMERGING ? 'emergente' : prior.has(force.id) && !regionalOnly ? 'lista-precedente' : force.regionId && !away && regionId && force.regionId === regionId ? 'presenza-regionale' : null;
    if (!reason) continue;
    const kind = (force.refSource ?? 'real') === 'real' ? 'real' : 'new';
    const floor = initialConsensus({ id: kind === 'real' ? force.id : `${world.seed}|${force.label}`, kind, weight: force.weight ?? 0 });
    push(force, reason, Math.max(shares.get(force.id) ?? 0, floor));
  }
  // The unmeasured participants share what "Altri" can hold, keeping a remainder for the lists nobody names.
  const room = Math.max(0.3, othersOf(world) - 0.3);
  const extra = rows.filter(row => !row.surveyed && !row.isPlayer);
  const total = extra.reduce((sum, row) => sum + row.share, 0);
  if (total > room) for (const row of extra) row.share = round2(Math.max(0.05, row.share * room / total));
  rows.sort((a, b) => b.share - a.share || a.id.localeCompare(b.id));
  const kept = rows.slice(0, limit);
  const others = round2(Math.max(0.3, othersOf(world) - kept.filter(row => !row.surveyed && !row.isPlayer).reduce((sum, row) => sum + row.share, 0)));
  return { type, regionId, participants: kept, others, source: SIM };
}
// For the polls page: who is where, who is being watched, who came and went (simulation).
export function presenceOverview(world) {
  if (!world?.parties) return null;
  const shares = trueShares(world);
  const forces = [...world.parties.filter(party => party.active), ...(world.latent ?? [])];
  const of = status => forces.filter(force => (force.presence?.status ?? PRESENCE.SURVEYED) === status);
  const row = force => ({ id: force.id, label: force.label, abbreviation: force.abbreviation ?? null, share: round1(shares.get(force.id) ?? 0), since: force.presence?.since ?? null, isPlayer: Boolean(force.isPlayer), latent: isLatent(force), refSource: force.refSource ?? null });
  return {
    consolidated: of(PRESENCE.CONSOLIDATED).map(row), surveyed: of(PRESENCE.SURVEYED).map(row), emerging: of(PRESENCE.EMERGING).map(row).sort((a, b) => b.share - a.share),
    outside: of(PRESENCE.NONE).filter(force => !force.isPlayer).length,
    exited: world.parties.filter(party => party.active && !party.isPlayer && party.presence?.status === PRESENCE.NONE && party.presence.exits > 0).map(party => ({ ...row(party), week: party.exitedWeek ?? party.presence.since, evidence: party.presence.lastExit ?? null })),
    merged: world.parties.filter(party => !party.active && party.mergedEvidence).map(party => ({ ...row(party), week: party.mergedEvidence.week, evidence: party.mergedEvidence })).slice(-6),
    moves: (world.presenceMoves ?? []).slice(-8).reverse(), rules: PRESENCE_RULES
  };
}

// What the forces of the world stand for, by id: their agenda (or the priorities of their camp), their collocazione, their strategy and whether they govern.
// The campaigns read it so that a candidacy of a force speaks to the segments of the electorate as the force does in the polls.
export function forceProfiles(world) {
  return Object.fromEntries((world?.parties ?? []).filter(party => party.active).map(party => [party.id, { agenda: agendaOf(party), axis: Number.isFinite(party.axis) ? party.axis : null, strategy: party.strategy ?? null, governing: Boolean(party.governing) }]));
}
// The observatory of the polls for the page: the readings of every institute, the average, the segments, the flows, the insights
// (poll-observatory.js), for the forces the polls measure. society: the compact society the weekly step receives.
export function observatoryReport(world, society = null) {
  if (!world?.parties) return null;
  const forces = world.parties.filter(party => party.active && inResults(party)).map(party => ({
    id: party.id, label: party.label, abbreviation: party.abbreviation ?? null, color: party.color, share: party.baseline, axis: party.axis, agenda: agendaOf(party), strategy: party.strategy,
    governing: Boolean(party.governing), isPlayer: Boolean(party.isPlayer), crisis: Boolean(party.crisis), cohesion: party.cohesion ?? 62, refSource: party.refSource ?? null, position: party.position ?? null
  }));
  const regional = Object.fromEntries(ITALIAN_REGIONS.map(region => [region, regionalShares(world, region)]));
  return { ...observatoryView(world, { forces, society, regional }), forces, regional };
}

// One simulated week of the political world. Returns reactions and offers the career can respond to.
export function advanceWorld(input, { date, week, stats = {}, deltas = {}, game = null, parliament: parliamentInput = null, majorityShift = null, society = null, playerIsLeader = false, playerStrategy = null, nationalVoteIn = null, observatory = null }) {
  const world = copy(input);
  let parliament = copy(parliamentInput);
  world.week = week;
  const lines = [];
  const reactions = [];
  world.effects = world.effects.map(effect => ({ ...effect, remaining: effect.remaining - 1 })).filter(effect => effect.remaining > 0);
  // Weekly drift: small forces move less in absolute terms than large ones.
  // The player's party moves only with the player's actions and standing: no random drift, a slow return to its level.
  for (const party of world.parties.filter(item => item.active)) {
    const noise = party.isPlayer ? 0 : (draw(world) - 0.5) * 0.3 * sizeFactor(party.baseline, 8);
    party.baseline = round2(Math.max(floorOf(party), party.baseline + noise + (party.anchor - party.baseline) * (party.isPlayer ? 0.01 : 0.03)));
  }
  const player = playerParty(world);
  if (player) {
    const weight = 0.3 + (stats.notoriety ?? 30) / 100 + (game?.party?.affiliation === 'founder' || (game?.party?.rank ?? 0) >= 5 ? 0.5 : (game?.party?.rank ?? 0) >= 3 ? 0.2 : 0);
    const personal = clamp(((deltas.popularity ?? 0) * 0.03 + (deltas.reputation ?? 0) * 0.04 + (deltas.notoriety ?? 0) * 0.015) * weight, -0.5, 0.5);
    const unity = game?.party && game.party.support < 25 ? -0.08 : 0;
    // How the media tell the player's story (their coverage of the player's own moves).
    const media = society ? clamp((society.sentiment ?? 0) / 100 * 0.05, -0.05, 0.05) : 0;
    // A force under 1% moves in proportion to its size: it grows more slowly than a force of the polls with the same image (the sqrt of its
    // size) and cannot lose more than 6% of what it has in a week (a fresh party of 0,02% is not wiped out by one idle week).
    const raw = personal + unity + media;
    const change = player.baseline >= 1 ? raw : raw < 0 ? Math.max(raw, -Math.max(0.005, player.baseline * 0.06)) : raw * clamp(Math.sqrt(player.baseline), 0.3, 1);
    const k = raw && player.baseline < 1 ? change / raw : 1;
    player.baseline = round2(Math.max(floorOf(player), player.baseline + change));
    // What moved the party this week, before the poll's sampling: kept to explain the change.
    player.components = { 'Immagine del tuo politico': round2(personal * k), 'Divisioni nel partito': round2(unity * k), 'Come ti raccontano i media': round2(media * k) };
    player.cohesion = Math.round(game?.party?.org?.cohesion ?? game?.party?.support ?? player.cohesion);
    player.crisis = game?.party && game.party.support < 25 ? (player.crisis ?? { since: week, source: SIM }) : null;
    if (playerStrategy) player.strategy = playerStrategy;
  }
  // Low institutional trust feeds the parties in hard opposition and the undecided.
  if (society) {
    addEffect(world, { strategy: 'opposizione', delta: round2(clamp((48 - society.trust) * 0.02, -0.2, 0.4)), remaining: 1, cause: 'fiducia' });
    world.society = { mood: society.mood, trust: society.trust, executive: society.executive ?? null, source: SIM };
  }
  const approval = world.polls.at(-1)?.government?.approval ?? world.polls.at(-1)?.executive?.approval ?? society?.executive?.approval ?? APPROVAL_NEUTRAL;
  const offers = partyAgents(world, date, { approval, player, playerIsLeader, playerStrategy: player?.strategy ?? null });
  offers.push(...allianceDynamics(world, date, { nationalVoteIn, player, playerIsLeader }));
  for (const offer of offers.filter(item => ['proposta-alleanza', 'proposta-coalizione'].includes(item.templateId))) if (!(world.requests ?? []).some(item => item.direction === 'ricevuta' && item.partyId === offer.partyId && item.status === 'in-attesa' && item.date >= addDays(date, -28))) logRequest(world, date, { kind: offer.templateId === 'proposta-coalizione' ? 'coalizione' : 'alleanza', direction: 'ricevuta', partyId: offer.partyId, label: offer.label, status: 'in-attesa', reason: null });
  partyLife(world, date, society?.trust ?? world.society?.trust ?? 48);
  // What the events of the previous weeks set in motion comes due; then (often) something new happens.
  advanceChains(world, date, parliament, reactions, lines);
  if (draw(world) < 0.55) {
    const running = new Set((world.chains ?? []).map(chain => chain.root));
    const pool = [...WORLD_EVENTS, ...WORLD_PARTY_EVENTS].filter(event => event.id !== world.lastEventId && !running.has(event.id) && (!event.months || event.months.includes(Number(String(date).slice(5, 7)))));   // (a heat wave does not come in December)
    const total = pool.reduce((sum, event) => sum + event.weight, 0);
    let pick = draw(world) * total;
    const event = pool.find(item => (pick -= item.weight) < 0) ?? pool[0];
    const target = event.target ? eventTarget(world, event) : null;
    if (!event.target || target) {
      world.lastEventId = event.id;
      const ctx = { root: event.id, rootTitle: null, partyId: target?.id ?? null, step: 0 };
      const entry = event.target ? applyStage(world, event, event.id, ctx, date, parliament) : applyWorldEvent(world, event, date, parliament);
      ctx.rootTitle = entry.title;
      if (!event.target) { pushShock(world, WORLD_FOLLOWUPS[event.id]?.shock); entry.chain = { root: event.id, rootTitle: entry.title, step: 0 }; }
      lines.push(`Cronaca: ${entry.title}`);
      if (event.reactable) reactions.push({ eventId: event.id, title: entry.title, body: entry.body, scope: entry.scope ?? event.scope ?? 'nazionale' });
      scheduleNext(world, event.next ?? WORLD_FOLLOWUPS[event.id]?.next, ctx, date, chainConditions(world, parliament));
    }
  }
  // A shaky majority can lose pieces on its own.
  if (majorityShift && parliament?.government?.status === 'active' && (parliament.government.stability ?? 50) < 32 && draw(world) < 0.3) {
    parliament = majorityShift(parliament, date);
    const entry = parliament.history.at(-1);
    logEvent(world, date, { kind: 'maggioranza', icon: 'dome', scope: 'nazionale', title: 'Cambio di maggioranza', body: entry?.text ?? 'La maggioranza perde un pezzo.', tone: 'bad' });
    lines.push(`Parlamento: ${entry?.text ?? 'cambio di maggioranza'}`);
  }
  // Somewhere in the country the citizens vote: regions and comuni on their own calendar.
  localVotes(world, date);
  // Forces outside the polls move too; then every force is measured against the thresholds of the survey.
  outsideDynamics(world, date, society?.trust ?? world.society?.trust ?? 48);
  presenceStep(world, date, stats);
  const poll = publishPoll(world, { date, stats, parliament, game, observatory });
  if (player) {
    const row = poll.results.find(item => item.partyId === player.id);
    lines.unshift(`Sondaggio ${poll.institute}: ${player.label} ${String(row.share).replace('.', ',')}% (${row.delta >= 0 ? '+' : ''}${String(row.delta).replace('.', ',')})`);
  }
  const shocks = world.pendingShocks ?? [];
  delete world.pendingShocks;
  return { world, parliament, lines, reactions, offers, shocks };
}

// How much the party's national standing reads in the result of one election of its candidate, by level.
const ELECTION_PARTY_SCALE = Object.freeze({ comunale: 0.15, provinciale: 0.25, regionale: 0.5, politiche: 1, europee: 1 });
// Career and institutional moves ripple into polls.
export function applyWorldSignals(input, signals = [], date) {
  if (!input || !signals.length) return input;
  const world = copy(input);
  const player = playerParty(world);
  const push = (delta, remaining, title, body, tone = delta >= 0 ? 'good' : 'bad', icon = 'chart', permanent = 0) => {
    if (player) {
      addEffect(world, { partyId: player.id, delta, remaining, cause: 'carriera', label: title });
      if (permanent) { player.baseline = round2(Math.max(floorOf(player), player.baseline + permanent)); player.anchor = round2(Math.max(floorOf(player), player.anchor + permanent * 0.6)); }
    }
    logEvent(world, date, { kind: 'carriera', icon, scope: 'nazionale', title, body, tone, lines: player ? [`${player.label} ${delta >= 0 ? '+' : ''}${delta} nei sondaggi${permanent ? `, ${permanent >= 0 ? '+' : ''}${permanent} di fondo` : ''}`] : [] });
  };
  for (const signal of signals) {
    if (signal.type === 'law-approved') push(0.6, 6, `Approvata la legge “${signal.title}”`, 'Il provvedimento diventa legge nello scenario.', 'good', 'law');
    else if (signal.type === 'law-rejected') push(-0.3, 3, `Respinta la proposta “${signal.title}”`, 'L’Aula boccia l’iniziativa: una battuta d’arresto visibile.', 'bad', 'law');
    else if (signal.type === 'government-formed') push(signal.inMajority ? 0.5 : -0.2, 4, 'Nasce un nuovo governo', signal.inMajority ? 'Il tuo gruppo fa parte della maggioranza che ha ottenuto la fiducia.' : 'Una nuova maggioranza ottiene la fiducia: il tuo gruppo resta fuori.', signal.inMajority ? 'good' : 'neutral', 'dome');
    else if (signal.type === 'government-fallen') push(signal.inMajority ? -0.8 : 0.4, 5, 'Il governo cade', signal.inMajority ? 'La maggioranza di cui fai parte perde la fiducia.' : 'La maggioranza perde la fiducia: l’opposizione guadagna terreno.', signal.inMajority ? 'bad' : 'good', 'dome');
    else if (signal.type === 'crisis') push(signal.inMajority ? -0.4 : 0.2, 3, 'Crisi di governo', 'La maggioranza deve verificare la fiducia in entrambe le Camere.', signal.inMajority ? 'bad' : 'neutral', 'alert');
    else if (signal.type === 'minister') push(0.4, 5, `Ministro: ${signal.portfolio}`, 'Il tuo ingresso al governo dà visibilità al partito.', 'good', 'star');
    else if (signal.type === 'congress') push(signal.won ? 0.4 : -0.5, 4, `Congresso: vince ${signal.winner}`, signal.won ? 'La tua area guida il partito: unità ritrovata.' : 'La nuova leadership ti è ostile: il partito appare diviso.', signal.won ? 'good' : 'bad', 'crown');
    else if (signal.type === 'stance') {
      push(signal.delta, 3, `Presa di posizione: ${signal.title}`, 'La tua reazione pubblica sposta l’attenzione sul partito.', signal.delta >= 0 ? 'good' : 'bad', 'megaphone');
      if (signal.attack) for (const party of world.parties.filter(item => !item.isPlayer)) party.playerRelation = round1(clamp(party.playerRelation - (party.strategy === 'opposizione' ? 1 : 3), -100, 100));
    } else if (signal.type === 'relation') {
      const party = world.parties.find(item => item.id === signal.partyId);
      if (party) party.playerRelation = round1(clamp(party.playerRelation + signal.delta, -100, 100));
    } else if (signal.type === 'territorial' && player) {
      // Measures and citizens' mood move the party region by region: that is where local elections are decided.
      for (const [region, delta] of Object.entries(signal.regions ?? {})) addEffect(world, { partyId: player.id, scope: 'region', region, delta: round2(delta), remaining: 12, cause: 'territori' });
    } else if (signal.type === 'memory' && player) {
      // What voters remember of the player's past weighs on the party, week after week, for years.
      addEffect(world, { partyId: player.id, delta: signal.delta, remaining: 1, cause: 'memoria', label: 'Ciò che gli elettori ricordano' });
    } else if (signal.type === 'seek-alliance' && player) {
      // The closest free force (collocazione first, then relations) is sounded out.
      const candidates = world.parties.filter(item => item.active && !item.isPlayer && isSurveyed(item) && !allianceOf(world, item.id) && distance(item, player) <= 2 && !world.grudges?.[tieKey(item.id, player.id)]).sort((a, b) => distance(a, player) - distance(b, player) || b.playerRelation - a.playerRelation);
      const target = candidates[0];
      if (target) { target.playerRelation = round1(clamp(target.playerRelation + 10, -100, 100)); logEvent(world, date, { kind: 'alleanza', icon: 'link', scope: 'nazionale', title: `Contatti tra ${player.label} e ${target.label}`, body: `Si parla di una lista comune: stessa area (${target.position ?? 'collocazione n.d.'}), interesse a superare la soglia (simulazione).`, tone: 'neutral' }); }
    } else if (signal.type === 'lean' && player) {
      for (const party of world.parties.filter(item => !item.isPlayer && Number.isFinite(item.axis))) party.playerRelation = round1(clamp(party.playerRelation + (Math.sign(party.axis) === signal.direction ? 8 : Math.sign(party.axis) === -signal.direction ? -6 : 0), -100, 100));
      if (player.refSource !== 'real') { player.axis = clamp((player.axis ?? 0) + signal.direction * 0.5, -3, 3); player.position = positionOf(player.axis); }
    } else if (signal.type === 'chronicle') logEvent(world, date, { kind: signal.kind ?? 'cronaca', icon: signal.icon ?? 'pin', scope: signal.scope ?? 'nazionale', title: signal.title, body: signal.body ?? '', tone: signal.tone ?? 'neutral', chain: signal.chain ?? null });
    else if (signal.type === 'election') {
      // What the vote says about the party depends on the level (a council is not the country) and on how it did against its own polls: a personal defeat above the polls is not a defeat of the party.
      const scale = ELECTION_PARTY_SCALE[signal.electionType] ?? 0.25;
      const gap = signal.pollShare === null ? 0 : clamp((signal.share - signal.pollShare) * 0.15, -2, 2) * scale;
      const beat = signal.pollShare !== null && signal.share >= signal.pollShare;
      push(round2((signal.mandate ? 1 : beat ? 0 : -0.4) * scale), 4, `${signal.label}: ${String(Math.round(signal.share * 10) / 10).replace('.', ',')}%`, signal.mandate ? 'Il risultato elettorale dà slancio al partito.' : beat ? 'Il candidato non è eletto ma fa meglio dei sondaggi: il partito non ne risente.' : 'Il voto ridimensiona le ambizioni del partito.', signal.mandate ? 'good' : beat ? 'neutral' : 'bad', 'ballot', round2(gap));
      // Elections give the forces outside the polls a stage: national votes the larger ones, local votes the rooted ones.
      const national = ['politiche', 'europee'].includes(signal.electionType);
      for (const force of outsideForces(world)) if (national ? (isLatent(force) ? force.support : force.baseline) >= 0.3 : force.regional) notice(force, national ? 8 : 6);
    }
  }
  return world;
}

// ---------- local and regional votes around the country (the real calendar, simulated results) ----------
// Every region votes five years after its last real election, every comune in its spring round: each year somewhere
// the country votes. The results are simulated from the regional polls of the game; the winners gain momentum there.
// A regional government can also fall and bring the vote forward. The player's own region votes in the career.
const CAMP_LABELS = Object.freeze({ destra: 'centrodestra', sinistra: 'centrosinistra', centro: 'centro' });
const campOfForce = force => (force?.axis ?? 0) >= 1 ? 'destra' : (force?.axis ?? 0) <= -1 ? 'sinistra' : 'centro';
// summary: { regions: [{ region, lastElection }], municipalities: { 'YYYY-MM-DD': count } } (the last vote of the comuni).
export function withLocalCalendar(input, summary, date) {
  if (!input || !summary?.regions?.length || input.localCalendar?.version === 1) return input;
  const world = copy(input);
  const rounds = {};
  for (const [last, count] of Object.entries(summary.municipalities ?? {})) { const next = nextMunicipalVote(last, date); rounds[next] = (rounds[next] ?? 0) + count; }
  world.localCalendar = { version: 1, regions: Object.fromEntries(summary.regions.map(item => [item.region, { last: item.lastElection, next: nextRegionalVote(item.lastElection, date), camp: null }])), rounds, source: SIM };
  return world;
}
// How each region leans compared with the country, camp by camp (points): from the real vote of 2022 (store).
export function withRegionalLeans(input, leans) {
  if (!input?.localCalendar || !leans || input.localCalendar.leans) return input;
  const world = copy(input);
  world.localCalendar.leans = leans;
  return world;
}
function regionalVote(world, region, date) {
  const shares = regionalShares(world, region);
  const byCamp = { destra: 0, sinistra: 0, centro: 0 };
  for (const row of shares) byCamp[campOfForce(world.parties.find(item => item.id === row.partyId))] += row.share;
  // The region's own political history (the 2022 vote compared with the country) and the incumbent's advantage.
  const lean = world.localCalendar.leans?.[region] ?? {};
  // Regional votes follow the national mood less than general elections: the region's history weighs more, the outgoing
  // president has an advantage, and the candidates make a difference of several points.
  for (const camp of Object.keys(byCamp)) byCamp[camp] += (lean[camp] ?? 0) * 1.6 + (world.localCalendar.regions[region]?.camp === camp ? 4 : 0);
  for (const camp of Object.keys(byCamp)) byCamp[camp] = Math.max(0, byCamp[camp] + gaussian(world) * 5);
  const ranking = Object.entries(byCamp).sort((a, b) => b[1] - a[1]);
  const [winner] = ranking[0];
  const total = ranking.reduce((sum, [, value]) => sum + value, 0) || 1;
  const entry = world.localCalendar.regions[region];
  const change = entry.camp && entry.camp !== winner;
  entry.camp = winner;
  for (const party of world.parties.filter(item => item.active && !item.isPlayer && campOfForce(item) === winner && item.baseline >= 1)) {
    addEffect(world, { partyId: party.id, scope: 'region', region, delta: 0.8, remaining: 26, cause: 'territori' });
    addEffect(world, { partyId: party.id, delta: 0.12, remaining: 3, cause: 'elezioni-locali', label: `Regionali in ${region}` });
  }
  logEvent(world, date, { kind: 'elezioni', icon: 'ballot', scope: 'regionale', title: `Regionali in ${region}: vince il ${CAMP_LABELS[winner]}`, body: `${ranking.map(([camp, value]) => `${CAMP_LABELS[camp]} ${round1(value * 100 / total)}%`).join(', ')}${change ? '. La regione cambia colore' : ''} (risultato simulato; la data segue il calendario reale).`, tone: 'neutral' });
}
function localVotes(world, date) {
  const calendar = world.localCalendar;
  // under a form of State without free votes the country holds none (the store sets the flag from the form); when they come back, the dates gone by are planned again
  if (!calendar || world.votesHeld === false) return;
  if (world.votesHeld === 'riprese') { for (const entry of Object.values(calendar.regions)) if (entry.next <= date) { entry.next = nextRegionalVote(entry.last ?? date, date); entry.early = false; } delete world.votesHeld; }
  const weekAgo = advanceDays(date, -7);
  for (const [region, entry] of Object.entries(calendar.regions)) {
    if (region === world.place?.region) continue;
    // A regional government falls now and then: the vote comes forward.
    if (!entry.early && entry.next > advanceDays(date, 120) && draw(world) < 0.0004) {
      entry.next = sundayOnOrBeforeDate(advanceDays(date, 70));
      entry.early = true;
      logEvent(world, date, { kind: 'elezioni', icon: 'alert', scope: 'regionale', title: `Crisi in Regione ${region}: si torna al voto`, body: `Il presidente della Regione si dimette e il consiglio si scioglie: elezioni anticipate il ${entry.next} (simulazione).`, tone: 'bad' });
    }
    if (entry.next > weekAgo && entry.next <= date) {
      regionalVote(world, region, date);
      entry.last = entry.next;
      entry.next = nextRegionalVote(entry.last, date);
      entry.early = false;
    }
  }
  for (const [day, count] of Object.entries(calendar.rounds ?? {})) {
    if (!(day > weekAgo && day <= date)) continue;
    delete calendar.rounds[day];
    const next = nextMunicipalVote(day, day);
    calendar.rounds[next] = (calendar.rounds[next] ?? 0) + count;
    const national = nationalShares(world);
    const byCamp = { destra: 0, sinistra: 0, centro: 0 };
    for (const row of national) byCamp[campOfForce(world.parties.find(item => item.id === row.partyId))] += row.share;
    const total = Object.values(byCamp).reduce((sum, value) => sum + value, 0) || 1;
    const won = Object.fromEntries(Object.entries(byCamp).map(([camp, value]) => [camp, Math.round(count * clamp(value / total + gaussian(world) * 0.04, 0, 1) * 0.8)]));
    const lead = Object.entries(won).sort((a, b) => b[1] - a[1])[0][0];
    for (const party of world.parties.filter(item => item.active && !item.isPlayer && campOfForce(item) === lead && item.baseline >= 1)) addEffect(world, { partyId: party.id, delta: 0.08, remaining: 2, cause: 'elezioni-locali', label: 'Amministrative' });
    logEvent(world, date, { kind: 'elezioni', icon: 'ballot', scope: 'locale', title: `Amministrative: si vota in ${count} comuni`, body: `Il ${CAMP_LABELS[lead]} conquista più comuni: ${['destra', 'sinistra', 'centro'].map(camp => `${CAMP_LABELS[camp]} ${won[camp] ?? 0}`).join(', ')}. Gli altri vanno a liste civiche. Risultati simulati, calendario reale dei comuni al voto.`, tone: 'neutral' });
  }
}

// ---------- the national cycle (legislature-engine) ----------
// A general election resets the level of every force to the vote: the next simulated poll starts from the result.
export function alignWorldToVote(input, shares = [], date, { title = 'Risultati delle elezioni', body = '' } = {}) {
  if (!input || !shares.length) return input;
  const world = copy(input);
  const byId = new Map(shares.map(row => [row.partyId, row.share]));
  for (const party of world.parties.filter(item => item.active && byId.has(item.id))) {
    const share = Math.max(floorOf(party), byId.get(party.id));
    party.baseline = round2(share);
    party.anchor = round2(share);
  }
  world.effects = world.effects.filter(effect => effect.cause === 'territori');
  world.pollErrors = {};
  logEvent(world, date, { kind: 'elezioni', icon: 'ballot', scope: 'nazionale', title, body, tone: 'neutral' });
  return world;
}
// The forces of the parliamentary majority support the Government; the others go back to their own line.
export function setGoverningForces(input, partyIds = [], date, { label = 'un nuovo governo', log = true } = {}) {
  if (!input) return input;
  const world = copy(input);
  const majority = new Set(partyIds);
  for (const party of world.parties.filter(item => item.active)) {
    const was = party.governing;
    party.governing = majority.has(party.id);
    if (party.isPlayer) continue;
    if (party.governing && party.strategy !== 'governista') { party.strategy = 'governista'; party.strategySince = world.week; }
    else if (!party.governing && was && party.strategy === 'governista') { party.strategy = Math.abs(party.axis ?? 0) >= 2 || party.baseline >= 10 ? 'opposizione' : 'coalizione'; party.strategySince = world.week; }
  }
  if (log) logEvent(world, date, { kind: 'governo', icon: 'dome', scope: 'nazionale', title: `Nasce ${label}`, body: `Lo sostengono ${world.parties.filter(item => majority.has(item.id)).map(item => item.label).join(', ') || 'forze diverse'} (simulazione).`, tone: 'neutral' });
  return world;
}
// Effects of a national campaign on several forces at once (coalitions, useful vote, the player's party line).
export function addWorldEffects(input, effects = [], date, entry = null) {
  if (!input || (!effects.length && !entry)) return input;
  const world = copy(input);
  for (const effect of effects) if (world.parties.some(party => party.id === effect.partyId && party.active)) addEffect(world, { remaining: 2, cause: 'campagna-nazionale', ...effect });
  if (entry) logEvent(world, date, { kind: 'elezioni', icon: 'megaphone', scope: 'nazionale', tone: 'neutral', ...entry });
  return world;
}

// ---------- alliances with the player ----------
export function allianceOf(world, partyId) {
  return world?.alliances.find(item => item.status === 'active' && item.partyIds.length >= 2 && item.partyIds.includes(partyId)) ?? null;
}
function sealAlliance(world, player, force, date, motive = null) {
  // An accord that already stands loses neither members nor conditions here: the callers stop before (allianceBlock); this is the last guard.
  const partnerAllied = allianceOf(world, force.id);
  if (partnerAllied) throw new Error(`${force.label} fa già parte dell’accordo «${partnerAllied.label}»: non si porta via un membro da un accordo esistente.`);
  world.alliances.push({ id: `alleanza-giocatore-${world.week}-${hash(force.id) % 9973}`, label: `Alleanza ${player.label} – ${force.label}`, kind: 'alleanza', coalitions: [], partyIds: [player.id, force.id], cohesion: 66, since: date, status: 'active', withPlayer: true, motive: motive ?? agreementMotive(player, force), source: SIM });
  force.playerRelation = round1(clamp(force.playerRelation + 15, -100, 100));
  addEffect(world, { partyId: player.id, delta: 0.3, remaining: 4, cause: 'alleanza' });
}
// The chance that a force accepts an intesa, and why: collocazione, programme, previous relations and wounds,
// interests (thresholds, weight in the polls), majorities and the situation. Shown to the player before proposing.
export function allianceOdds(world, forceId, { partySupport = 50, influence = 50, memory = { good: 0, bad: 0 }, difficulty = 0, programOverlap = null } = {}) {
  const player = playerParty(world);
  const force = world.parties.find(item => item.id === forceId && item.active && !item.isPlayer);
  if (!player || !force) return null;
  const shares = latestPoll(world)?.results ?? [];
  const shareOf = party => shares.find(row => row.partyId === party.id)?.share ?? party.baseline;
  const reasons = [];
  const add = (label, delta) => { if (Math.abs(delta) >= 0.005) reasons.push({ label, delta: round2(delta) }); };
  const gap = distance(player, force);
  add(`Collocazione (${player.position ?? 'non definita'} / ${force.position ?? 'non documentata'})`, [0.12, 0.05, -0.08, -0.22, -0.4, -0.5, -0.55][Math.round(gap)] ?? -0.55);
  add('Rapporti tra i due partiti', force.playerRelation / 200);
  add(`Strategia di ${force.label}`, force.strategy === 'coalizione' ? 0.2 : force.strategy === player.strategy ? 0.1 : -0.05);
  if (programOverlap !== null) add('Temi dell’agenda in comune', (programOverlap - 0.5) * 0.2);
  // the programme theme by theme (alliance-rules.js): the overall compatibility moves the odds, a hard conflict on a theme that divides most is a condition that no score washes out
  const program = compareProgram(world, player, force);
  add(`Compatibilità dei programmi (${Math.round(program.score * 100)}%)`, (program.score - 0.55) * 0.5);
  for (const row of program.hard) add(`Incompatibilità su ${row.label.toLowerCase()}: ${row.aText} contro ${row.bText}`, -0.3);
  if ((force.strategy === 'governista' && player.strategy === 'opposizione') || (force.strategy === 'opposizione' && player.strategy === 'governista')) add('Uno sostiene il governo, l’altro è all’opposizione', -0.12);
  const own = shareOf(player), theirs = shareOf(force);
  if (own < 4 && theirs < 4) add('Interesse comune a superare la soglia di sbarramento', 0.08);
  else if (theirs > own * 5 && own < 3) add(`${force.label} pesa molto di più nei sondaggi`, -0.08);
  add('Memoria di alleanze e rotture passate', clamp((memory?.good ?? 0) * 0.05 - (memory?.bad ?? 0) * 0.1, -0.35, 0.15));
  const grudge = world.grudges?.[tieKey(player.id, force.id)];
  if (grudge) add('Rancore per una rottura recente', -grudge / 200);
  add('Sostegno interno al tuo partito', (partySupport - 50) / 200);
  add('La tua influenza', (influence - 50) / 250);
  if (allianceOf(world, force.id)) add(`${force.label} è già in un’altra intesa`, -0.25);
  if (force.crisis) add(`${force.label} è in crisi e cerca sponde`, 0.1);
  // The difficulty of the career is not a reason a party gives for accepting or refusing: the decision rests on the programmes, the relations, the consensus, the interests, the strategy, the precedents and the convenience above (the `difficulty` option only shifts the odds below, silently).
  // the level of the career still sets how exacting the allies are, as a plain shift of the odds: it is never given as the reason of an acceptance or of a refusal
  const chance = clamp(0.22 + reasons.reduce((sum, item) => sum + item.delta, 0) + (difficulty || 0), 0.03, 0.9);
  // Very distant forces only agree as a motivated exception: two small forces, or a force in crisis.
  const exception = gap >= 4 && !(own < 3 && theirs < 3) && !force.crisis;
  const blocked = program.hard.length ? `Programmi incompatibili su ${program.hard.map(row => row.label.toLowerCase()).join(', ')}: senza un compromesso negoziato sul tema l’alleanza non è possibile.` : null;
  return { chance: blocked ? 0 : exception ? 0.03 : round2(chance), reasons: reasons.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)), exception, program, blocked };
}
function proposeAllianceCore(input, forceId, { partySupport = 50, influence = 50, date, memory, difficulty = 0, programOverlap = null }) {
  const world = copy(input);
  const player = playerParty(world);
  const force = world.parties.find(item => item.id === forceId && item.active && !item.isPlayer);
  if (!player) throw new Error('Serve un partito per stringere un’alleanza.');
  if (!force) throw new Error('Forza politica non disponibile.');
  if (allianceOf(world, player.id)) throw new Error('Il tuo partito fa già parte di un’alleanza: rompila prima di cercarne un’altra.');
  const blocked = allianceBlock(world, forceId);
  if (blocked) throw new Error(blocked);
  const cooldown = refusalBlock(world, refusalKey(player.id, force.id), date);
  if (cooldown) throw new Error(`${force.label}: ${cooldown}`);
  const odds = allianceOdds(world, forceId, { partySupport, influence, memory, difficulty, programOverlap });
  const success = odds.blocked ? false : draw(world) < odds.chance;
  if (!success) recordRefusal(world, refusalKey(player.id, force.id), date, odds.blocked ?? odds.reasons.filter(item => item.delta < 0)[0]?.label ?? null);
  const motive = agreementMotive(player, force) ?? 'scelta politica del segretario';
  if (success) sealAlliance(world, player, force, date, motive);
  else force.playerRelation = round1(clamp(force.playerRelation - 5, -100, 100));
  const obstacles = odds.reasons.filter(item => item.delta < 0).slice(0, 2).map(item => item.label.toLowerCase());
  logEvent(world, date, { kind: success ? 'alleanza' : 'rottura', icon: success ? 'link' : 'unlink', scope: 'nazionale', title: success ? `Alleanza tra ${player.label} e ${force.label}` : `${force.label} respinge l’alleanza`, body: success ? `Motivo: ${motive}. Nello scenario l’accordo porta voti e visibilità alle prossime elezioni (simulazione).` : `Nello scenario i dirigenti dicono no${obstacles.length ? `: pesano ${obstacles.join(' e ')}` : ''} (simulazione).`, tone: success ? 'good' : 'bad' });
  return { world, success, chance: odds.chance, reasons: odds.reasons };
}
// Why an intesa cannot be made now (an offer that arrived some weeks ago may no longer stand): null when it can.
export function allianceBlock(world, forceId) {
  const player = playerParty(world);
  const force = world?.parties?.find(item => item.id === forceId && item.active && !item.isPlayer);
  if (!player) return 'Serve un partito per stringere un’alleanza.';
  if (!force) return 'La forza che aveva proposto l’intesa non è più in campo.';
  if (allianceOf(world, player.id)) return 'Il tuo partito fa già parte di un’intesa: rompila prima di cercarne un’altra.';
  const other = allianceOf(world, force.id);
  if (other) return `${force.label} fa già parte dell’accordo «${other.label}»: un’intesa non si costruisce portandolo via dai suoi alleati (non si rompono accordi altrui). Aspetta che sia lui a cercarti o che l’accordo finisca.`;
  return null;
}
// ---------- inviting more forces into the player's intesa or coalition ----------
// Once the player's party is in an accord it can invite a third force, then a fourth, with no ceiling: each invitation has its odds (the same reasons as an intesa, plus how the force stands with
// the members and with the leader), may need talks (the conditions of the existing negotiation) and, when the force already belongs to another accord, brings it along or is stopped:
// nobody is pulled out of an accord in silence.
export function playerAlliance(world) { const player = playerParty(world); return player ? allianceOf(world, player.id) : null; }
function inviteCamp(world, alliance) { return { alliance, members: alliance.partyIds.map(id => world.parties.find(item => item.id === id && item.active)).filter(Boolean) }; }
// The partners of the force in its own accord that would come along, and the ones that could not (the invitation is then blocked).
function inviteMerge(world, force, camp) {
  const other = allianceOf(world, force.id);
  if (!other || other === camp.alliance) return null;
  const partners = other.partyIds.filter(id => id !== force.id).map(id => world.parties.find(item => item.id === id && item.active)).filter(Boolean);
  return { alliance: other, partners, incompatible: partners.filter(partner => !campCompatible(world, partner, camp)) };
}
// What inviting this force would do to the accord it already belongs to: who could follow it (compatible partners), who would stay, and that by default only the force itself moves. Null when it is in no accord.
export function inviteImpact(world, forceId) {
  const player = playerParty(world), force = world.parties.find(item => item.id === forceId);
  const own = player && allianceOf(world, player.id);
  if (!force || !own) return null;
  const merge = inviteMerge(world, force, inviteCamp(world, own));
  if (!merge) return null;
  const label = id => world.parties.find(item => item.id === id)?.label ?? id;
  const regs = Array.isArray(merge.alliance.coalitions) ? merge.alliance.coalitions : [];
  const mergeBlock = inviteBlock(world, forceId, 'merge');
  return { alliance: merge.alliance.label, individual: true, partners: merge.partners.map(p => ({ id: p.id, label: p.label, compatible: !merge.incompatible.includes(p) })), terms: (merge.alliance.terms ?? []).length, registrations: { approved: regs.filter(r => r.status === 'approvata').length, total: regs.length }, mergeBlock, leader: merge.alliance.leaderId ? (label(merge.alliance.leaderId)) : null, followers: merge.partners.filter(p => !merge.incompatible.includes(p)).map(p => ({ id: p.id, label: p.label })), staying: merge.incompatible.map(p => ({ id: p.id, label: p.label })), note: merge.partners.length ? `Per impostazione predefinita passa solo ${force.label}: ${merge.partners.map(p => p.label).join(', ')} restano nell’accordo «${merge.alliance.label}» con le sue condizioni e registrazioni.` : `Per impostazione predefinita passa solo ${force.label}: nessun altro partner.`, label };
}
// Why a force cannot be invited now, or null.
export function inviteBlock(world, forceId, mode = 'individual') {
  const player = playerParty(world);
  if (!player) return 'Serve un partito per stringere un’alleanza.';
  const own = allianceOf(world, player.id);
  if (!own) return 'Prima concludi un’intesa: solo da alleato puoi invitare altri partiti nella coalizione.';
  const force = world.parties.find(item => item.id === forceId && item.active && !item.isPlayer && isSurveyed(item));
  if (!force) return 'Questa forza non è in campo.';
  if (own.partyIds.includes(force.id)) return `${force.label} è già nella tua coalizione.`;
  const camp = inviteCamp(world, own);
  const merge = inviteMerge(world, force, camp);
  // An individual invitation moves ONLY the invited force: what the partners it leaves behind are like is not the invited force's problem (its own fit with the coalition is judged by inviteOdds). Only the
  // merge of the whole accords needs every partner to fit.
  if (mode === 'merge' && merge?.incompatible.length) return `${force.label} fa già parte dell’accordo «${merge.alliance.label}»: ${merge.incompatible.map(item => item.label).join(' e ')} ${merge.incompatible.length > 1 ? 'non sono compatibili' : 'non è compatibile'} con la tua coalizione, e un accordo preesistente non si spezza né si svuota in silenzio: l’invito è bloccato.`;
  return null;
}
// Odds of an invitation and why: the reasons of an intesa with the player's party (collocazione, relations, strategy, programmes, memory, rancour) without the penalty for an existing accord (it is
// handled by the merge), plus the relations with the members, the distance from the leader and the rancours inside the coalition.
export function inviteOdds(world, forceId, context = {}) {
  const player = playerParty(world);
  const own = playerAlliance(world);
  const force = world.parties.find(item => item.id === forceId && item.active && !item.isPlayer);
  if (!player || !own || !force) return null;
  const base = allianceOdds(world, forceId, context);
  if (!base) return null;
  const camp = inviteCamp(world, own);
  const others = camp.members.filter(member => !member.isPlayer);
  const reasons = base.reasons.filter(item => !/è già in un’altra intesa/.test(item.label));
  const add = (label, delta) => { if (Math.abs(delta) >= 0.005) reasons.push({ label, delta: round2(delta) }); };
  if (others.length) add(`Rapporti con gli altri membri (${others.map(item => item.abbreviation || item.label).join(', ')})`, clamp(others.reduce((sum, member) => sum + (world.ties[tieKey(force.id, member.id)] ?? 0), 0) / others.length / 250, -0.35, 0.3));
  const leader = leaderOf(camp.members);
  if (leader && !leader.isPlayer) add(`Distanza dal capofila (${leader.label})`, [0.06, 0.02, -0.06, -0.18, -0.3][Math.round(distance(force, leader))] ?? -0.3);
  const rancour = others.filter(member => world.grudges?.[tieKey(force.id, member.id)]);
  if (rancour.length) add(`Rancori con ${rancour.map(item => item.label).join(' e ')}`, -Math.min(0.3, 0.12 * rancour.length));
  const merge = inviteMerge(world, force, camp);
  // a heavy conflict with ANY member of the coalition (not only with the player's party) is a condition too
  const clashes = others.map(member => ({ member, program: compareProgram(world, force, member) })).filter(item => item.program.hard.length);
  for (const item of clashes) add(`Incompatibilità con ${item.member.label} su ${item.program.hard.map(row => row.label.toLowerCase()).join(', ')}`, -0.25);
  const blocked = base.blocked ?? (clashes.length ? `Programmi incompatibili con ${clashes.map(item => item.member.label).join(' e ')}: serve un compromesso sul tema prima dell’adesione.` : null);
  const chance = clamp(0.22 + reasons.reduce((sum, item) => sum + item.delta, 0), 0.03, 0.9);
  return { blocked, program: base.program, chance: blocked ? 0 : base.exception ? 0.03 : round2(chance), reasons: reasons.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)), exception: base.exception, merge: merge ? { allianceId: merge.alliance.id, label: merge.alliance.label, partners: merge.partners.map(item => item.label), incompatible: merge.incompatible.map(item => item.label) } : null };
}
// The player's party invites a force into its accord. Returns { world, success, stage, chance, reasons, term, joined, merged }.
//   stage: 'rifiuto' (the force says no), 'trattativa' (it would join, the talks on its conditions fail), 'adesione'.
function inviteToAllianceCore(input, forceId, { partySupport = 50, influence = 50, date, memory, difficulty = 0, programOverlap = null, mode: askedMode = 'individual' } = {}) {
  const world = copy(input);
  const askedMode0 = askedMode === 'merge' ? 'merge' : 'individual';
  const blocked = inviteBlock(world, forceId, askedMode0);
  if (blocked) throw new Error(blocked);
  const player = playerParty(world);
  const alliance = playerAlliance(world);
  const force = world.parties.find(item => item.id === forceId);
  const cooldown = refusalBlock(world, refusalKey(player.id, force.id), date);
  if (cooldown) throw new Error(`${force.label}: ${cooldown}`);
  const odds = inviteOdds(world, forceId, { partySupport, influence, memory, difficulty, programOverlap });
  const camp = inviteCamp(world, alliance);
  const members = camp.members.filter(member => !member.isPlayer);
  const obstacles = odds.reasons.filter(item => item.delta < 0).slice(0, 2).map(item => item.label.toLowerCase());
  const refuse = (stage, title, body) => {
    force.playerRelation = round1(clamp(force.playerRelation - (stage === 'rifiuto' ? 5 : 3), -100, 100));
    logEvent(world, date, { kind: 'rottura', icon: 'unlink', scope: 'nazionale', title, body, tone: 'bad', partyId: force.id });
  };
  if (odds.blocked || !(draw(world) < odds.chance)) {
    recordRefusal(world, refusalKey(player.id, force.id), date, odds.blocked ?? obstacles[0] ?? null);
    refuse('rifiuto', `${force.label} respinge l’invito nell’accordo «${alliance.label}»`, `Nello scenario i dirigenti dicono no${odds.blocked ? `: ${odds.blocked}` : obstacles.length ? `: pesano ${obstacles.join(' e ')}` : ''} (simulazione). La richiesta potrà essere ripresentata fra sette giorni.`);
    return { world, success: false, stage: 'rifiuto', chance: odds.chance, reasons: odds.reasons, term: null };
  }
  // A force that counts (or holds a grudge against a member) asks for conditions before joining: the talks of the existing negotiation. A veto would push a member out of the accord: the invitation
  // stops there rather than breaking it.
  const small = (trueShares(world).get(force.id) ?? 0) < 3;
  const talks = small && !members.some(member => world.grudges?.[tieKey(force.id, member.id)]) ? null : negotiate(world, force, camp);
  if (talks && (!talks.accepted || talks.term.kind === 'veto')) {
    for (const member of camp.members) world.ties[tieKey(force.id, member.id)] = round1(clamp((world.ties[tieKey(force.id, member.id)] ?? 0) - 6, -100, 100));
    refuse('trattativa', `Trattativa fallita: ${force.label} non entra nell’accordo «${alliance.label}»`, `${talks.term.text}: ${talks.term.kind === 'veto' ? 'nessun membro viene escluso per fargli posto' : 'gli alleati non concedono'}, l’invito non si conclude (simulazione).`);
    return { world, success: false, stage: 'trattativa', chance: odds.chance, reasons: odds.reasons, term: talks.term };
  }
  const merge = inviteMerge(world, force, camp);
  // One force invited, not its accord: by default ONLY that force moves ('individual'); its partners stay where they were with the original accord intact. The caller asks for 'merge' to bring the compatible
  // partners along (inviteImpact tells beforehand who would follow and who would stay).
  const mode = askedMode === 'merge' ? 'merge' : 'individual';
  const before = [...alliance.partyIds];
  // In a merge every partner of the invited force has to agree to follow it (the relations with the coalition decide; a partner that says no stays in the original accord, which stays intact for it).
  const declined = [];
  const consent = partner => { const ties = camp.members.reduce((sum, member) => sum + (world.ties[tieKey(partner.id, member.id)] ?? 0), 0) / Math.max(1, camp.members.length); const yes = draw(world) < clamp(0.62 + ties / 250, 0.15, 0.92); if (!yes) declined.push(partner.label); return yes; };
  joinCamp(world, camp, force, date, 'invito', { terms: talks?.term ?? null, mode, consent: mode === 'merge' ? consent : null });
  if (talks?.term.kind === 'guida') {
    alliance.leaderId = force.id;
    if (alliance.partyIds.length >= 3) alliance.label = ledName(alliance, force.label);
  }
  alliance.withPlayer = true;
  addEffect(world, { partyId: player.id, delta: 0.3, remaining: 4, cause: 'alleanza' });
  addEffect(world, { partyId: force.id, delta: 0.2, remaining: 4, cause: 'alleanza' });
  force.playerRelation = round1(clamp(force.playerRelation + 10, -100, 100));
  // who really moved (not who might have): the force and the partners that are now in this accord; the others stayed
  const joined = alliance.partyIds.filter(id => !before.includes(id));
  const stayed = (merge?.partners ?? []).filter(item => !joined.includes(item.id)).map(item => item.id);
  // The composition changed: the approvals for an OPEN election are verified again (coalitionApproval compares the members); the registrations of concluded elections are never rewritten.
  const open = (alliance.coalitions ?? []).filter(item => item.status === 'approvata' && item.electionId);
  if (open.length) alliance.history = [...(alliance.history ?? []), { date, text: open.length === 1 ? 'Cambia la composizione: la registrazione per un’elezione aperta va riapprovata' : `Cambia la composizione: le ${open.length} registrazioni per elezioni aperte vanno riapprovate` }].slice(-12);
  return { world, success: true, stage: 'adesione', chance: odds.chance, reasons: odds.reasons, term: talks?.term ?? null, joined, stayed, declined, mode, merged: merge && joined.length > 1 ? merge.alliance.label : null, impact: merge ? { alliance: merge.alliance.label, followers: merge.partners.filter(p => !merge.incompatible.includes(p)).map(p => p.id), staying: merge.incompatible.map(p => p.id) } : null, reapprovals: open.map(item => item.electionId), allianceId: alliance.id };
}
// What kind of agreement an alliance of the world is: an intesa of two forces or a coalition of several, and whether it joins the forces of the government.
export function allianceKind(world, alliance) {
  const members = (alliance?.partyIds ?? []).map(id => world?.parties?.find(item => item.id === id)).filter(Boolean);
  const government = members.length >= 2 && members.every(item => item.governing);
  // An alliance made by the player (it carries a list of coalitions) is a political agreement; it is a COALITION only for the elections it is registered for. The accords of saves written before this rule
  // and the poles built for a vote keep the old reading (three or more forces, or an electoral pole, are a coalition).
  const registered = registrationsOf(alliance);
  if (Array.isArray(alliance?.coalitions)) {
    return { kind: registered.length ? 'coalizione' : 'alleanza', label: registered.length ? `Coalizione elettorale · ${registered.map(item => item.label).join(', ')}` : 'Alleanza politica (non è una coalizione elettorale)', government, governmentLabel: government ? 'Tutte forze della maggioranza di governo' : null, registrations: registered };
  }
  const coalition = alliance?.kind === 'coalizione' || (alliance?.partyIds?.length ?? 0) >= 3;
  return { kind: coalition ? 'coalizione' : 'intesa', label: coalition ? 'Coalizione elettorale' : 'Intesa elettorale', government, governmentLabel: government ? 'Tutte forze della maggioranza di governo' : null, registrations: [] };
}
// The programme of the player's party against another force, theme by theme (alliance-rules.js), with the compromises already reached.
export function programAnalysis(world, forceId, otherId = null) {
  const player = playerParty(world);
  const a = otherId ? world.parties.find(item => item.id === forceId) : player;
  const b = world.parties.find(item => item.id === (otherId ?? forceId));
  return a && b ? compareProgram(world, a, b) : null;
}
// Until when a request of the player to a force (or to a coalition) cannot be repeated, or null.
export function refusedUntil(world, targetId, date) {
  const player = playerParty(world);
  const entry = player ? world.refusals?.[refusalKey(player.id, targetId)] : null;
  return entry && date < entry.until ? entry.until : null;
}
// A compromise on one theme between two forces (the player's party and a force, or two members of a coalition the player wants a force to join): both move to the middle if the other side agrees.
// Costs the player's party some points in the polls for six weeks when it is the one that gives way (the voters and members who do not follow), improves the relations when it works and worsens them
// a little when it does not.
export function negotiateCompromise(input, partyAId, partyBId, themeId, date) {
  const world = copy(input);
  const a = world.parties.find(item => item.id === partyAId && item.active), b = world.parties.find(item => item.id === partyBId && item.active);
  if (!a || !b || a.id === b.id) throw new Error('Forze politiche non disponibili.');
  if (!THEMES.some(theme => theme.id === themeId)) throw new Error('Tema non riconosciuto.');
  const player = playerParty(world);
  const ties = world.ties[tieKey(a.id, b.id)] ?? 0;
  const relation = (player && (a.id === player.id ? b : b.id === player.id ? a : null))?.playerRelation ?? 0;
  const result = compromiseOn(world, a, b, themeId, { roll: draw(world), ties, relation });
  const theme = THEMES.find(item => item.id === themeId);
  if (result.agreed && !result.trivial) {
    world.programPositions ??= {}; world.compromises ??= {};
    world.programPositions[a.id] = { ...(world.programPositions[a.id] ?? {}), [themeId]: result.value };
    world.programPositions[b.id] = { ...(world.programPositions[b.id] ?? {}), [themeId]: result.value };
    world.compromises[programPairKey(a.id, b.id)] = { ...(world.compromises[programPairKey(a.id, b.id)] ?? {}), [themeId]: { value: result.value, date, moves: result.moves } };
    world.ties[tieKey(a.id, b.id)] = round1(clamp(ties + 4, -100, 100));
    const other = player && a.id === player.id ? b : player && b.id === player.id ? a : null;
    if (other) other.playerRelation = round1(clamp(other.playerRelation + 6, -100, 100));
    const mine = player && a.id === player.id ? result.moves.a : player && b.id === player.id ? result.moves.b : 0;
    if (player && result.cost && mine > 0) addEffect(world, { partyId: player.id, delta: -result.cost, remaining: 6, cause: 'compromesso' });
    logEvent(world, date, { kind: 'alleanza', icon: 'link', scope: 'nazionale', title: `Compromesso su ${theme.label.toLowerCase()}: ${a.label} e ${b.label}`, body: `Le due forze si avvicinano a metà strada (${result.value > 0 ? '+' : ''}${result.value}) (simulazione).`, tone: 'neutral', partyId: player?.id });
  } else if (!result.agreed) {
    world.ties[tieKey(a.id, b.id)] = round1(clamp(ties - 3, -100, 100));
    const other = player && a.id === player.id ? b : player && b.id === player.id ? a : null;
    if (other) other.playerRelation = round1(clamp(other.playerRelation - 3, -100, 100));
    logEvent(world, date, { kind: 'rottura', icon: 'unlink', scope: 'nazionale', title: `Nessun compromesso su ${theme.label.toLowerCase()}: ${a.label} e ${b.label}`, body: 'Le due forze restano distanti sul tema (simulazione).', tone: 'bad', partyId: player?.id });
  }
  return { world, ...result, theme: theme.label };
}
// The alliance of the player becomes a COALITION for one election by an explicit approval of the members, and only until the filing of the lists (alliance-rules.js): not by itself, not afterwards.
// The approval is refused (and says why) when two members clash on a theme that divides most and no compromise was reached, or when the cohesion of the accord is too low.
export function registerCoalition(input, allianceId, election, date, { partyIds = null } = {}) {
  const world = copy(input);
  const alliance = world.alliances.find(item => item.id === allianceId && item.status === 'active');
  if (!alliance) throw new Error('Alleanza non disponibile.');
  const closed = coalitionBlock(election, date);
  if (closed) throw new Error(closed);
  if (!Array.isArray(alliance.coalitions)) alliance.coalitions = alliance.partyIds.length >= 3 || alliance.kind === 'coalizione' ? [{ electionId: null, type: 'politiche', label: 'elezioni politiche', status: 'approvata', approvedAt: alliance.since ?? date, legacy: true }] : [];
  const player = playerParty(world);
  // the composition of THIS coalition: chosen by the player for this election (the player's party is always in it; the partners may or may not belong to the permanent alliance), else the members of the alliance
  const custom = Array.isArray(partyIds) && partyIds.length > 0;
  const chosen = custom ? [...new Set([player?.id, ...partyIds].filter(Boolean))] : [...alliance.partyIds];
  const members = chosen.map(id => world.parties.find(item => item.id === id && item.active !== false)).filter(Boolean);
  if (members.length < 2) throw new Error('Una coalizione ha bisogno di almeno due partiti.');
  // an approval stands only for the composition it was granted to; one granted to the same members, or a legacy one without the composition, stands as it was
  const sameSet = item => Array.isArray(item.members) && item.members.length === chosen.length && item.members.every(id => chosen.includes(id));
  const sameMembers = item => item.custom || !Array.isArray(item.members) || (item.members.length === alliance.partyIds.length && item.members.every(id => alliance.partyIds.includes(id)));
  const already = alliance.coalitions.find(item => item.electionId === election.id && item.status === 'approvata' && (custom ? sameSet(item) : sameMembers(item)));
  if (already) return { world: input, approved: true, already: true, reasons: [] };
  if (custom && alliance.coalitions.some(item => item.electionId === election.id && item.status === 'approvata' && item.custom)) throw new Error('Per questa elezione c’è già una coalizione registrata: ritirala prima di cambiarne la composizione.');
  const reasons = [];
  const clashOf = new Map();
  for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) {
    const clash = compareProgram(world, members[i], members[j]).hard;
    if (clash.length) { reasons.push(`${members[i].label} e ${members[j].label} sono incompatibili su ${clash.map(row => row.label.toLowerCase()).join(', ')}`); clashOf.set(members[i].id, true); clashOf.set(members[j].id, true); }
  }
  // a partner of the permanent alliance answers through its cohesion; a partner from outside the alliance also through its relation with the player (it has no accord with the player yet)
  const inAlliance = id => alliance.partyIds.includes(id);
  if (members.every(item => inAlliance(item.id)) && (alliance.cohesion ?? 60) < 35) reasons.push('la coesione dell’alleanza è troppo bassa per presentarsi insieme');
  for (const member of members.filter(item => !item.isPlayer && !inAlliance(item.id))) if ((member.playerRelation ?? 0) < -30) { reasons.push(`${member.label} non è disposto a presentarsi con te (rapporti troppo freddi)`); clashOf.set(member.id, true); }
  const approvals = members.map(item => ({ id: item.id, label: item.label, approved: item.isPlayer || !clashOf.get(item.id), inAlliance: inAlliance(item.id) }));
  const record = { electionId: election.id, type: election.type, label: election.label, electionDate: election.electionDate ?? null, status: reasons.length ? 'respinta' : 'approvata', approvedAt: date, reasons, members: [...chosen], custom, approvals, leaderId: alliance.leaders?.[election.id] ?? null };
  alliance.coalitions.push(record);
  const names = members.map(item => item.abbreviation || item.label).join(' + ');
  alliance.history = [...(alliance.history ?? []), { date, text: reasons.length ? `Coalizione per ${election.label} non approvata: ${reasons.join('; ')}` : `Approvata la coalizione per ${election.label}: ${names}` }].slice(-12);
  logEvent(world, date, { kind: reasons.length ? 'rottura' : 'alleanza', icon: reasons.length ? 'unlink' : 'link', scope: 'nazionale', title: reasons.length ? `Coalizione per ${election.label} non approvata` : `Coalizione per ${election.label}: ${names}`, body: reasons.length ? `${reasons.join('; ')} (simulazione).` : `Le forze indicate si presentano insieme a questa elezione (simulazione).`, tone: reasons.length ? 'bad' : 'good', partyId: player?.id });
  if (!reasons.length && members.every(item => inAlliance(item.id))) alliance.cohesion = clamp((alliance.cohesion ?? 60) + 4, 0, 100);
  return { world, approved: !reasons.length, reasons, record };
}
// Withdraw the coalition registered for ONE election, until the lists are filed (then the composition is frozen): only that registration is withdrawn; the permanent alliance and the coalitions of other elections stay.
export function withdrawCoalition(input, allianceId, election, date) {
  const world = copy(input);
  const alliance = world.alliances.find(item => item.id === allianceId && item.status === 'active');
  if (!alliance) throw new Error('Alleanza non disponibile.');
  const closed = coalitionBlock(election, date);
  if (closed) throw new Error(closed);
  const record = [...(alliance.coalitions ?? [])].reverse().find(item => item.electionId === election.id && item.status === 'approvata');
  if (!record) throw new Error('Per questa elezione non c’è una coalizione registrata.');
  record.status = 'ritirata'; record.withdrawnAt = date;
  alliance.history = [...(alliance.history ?? []), { date, text: `Ritirata la coalizione per ${election.label}: l’alleanza politica resta, le altre elezioni non cambiano` }].slice(-12);
  logEvent(world, date, { kind: 'rottura', icon: 'unlink', scope: 'nazionale', title: `Coalizione per ${election.label} ritirata`, body: 'Solo la registrazione per questa elezione: l’alleanza politica e le altre coalizioni restano (simulazione).', tone: 'neutral', partyId: playerParty(world)?.id });
  return { world, withdrawn: true, record };
}

// ---------- the talks inside the player's alliance: leadership, candidacies, offices, common programme ----------
// Once in an alliance the player's party can ask its partners for something specific for an election, and each partner answers by its own interests: weight in the polls, ties, wounds, cohesion and what
// the request costs it. A request accepted becomes a condition of the alliance («terms», kept or betrayed at the vote: settleElectoralTerms); one refused is told with the reasons, costs some cohesion
// and the ties with who refused, and cannot be repeated for seven days.
export const ALLIANCE_OFFICES = Object.freeze({
  nazionale: [
    { id: 'economia', label: 'Ministero dell’Economia', value: 3 }, { id: 'interno', label: 'Ministero dell’Interno', value: 3 }, { id: 'giustizia', label: 'Ministero della Giustizia', value: 3 },
    { id: 'esteri', label: 'Ministero degli Esteri', value: 3 }, { id: 'lavoro', label: 'Ministero del Lavoro', value: 2 }, { id: 'sanita', label: 'Ministero della Salute', value: 2 },
    { id: 'ambiente', label: 'Ministero dell’Ambiente', value: 1 }, { id: 'cultura', label: 'Ministero della Cultura', value: 1 }, { id: 'difesa', label: 'Ministero della Difesa', value: 2 }
  ],
  locale: [
    { id: 'vice', label: 'Vicesindaco o vicepresidente', value: 3 }, { id: 'bilancio', label: 'Assessorato al bilancio', value: 3 }, { id: 'servizi', label: 'Assessorato ai servizi sociali', value: 2 },
    { id: 'urbanistica', label: 'Assessorato all’urbanistica', value: 2 }, { id: 'cultura', label: 'Assessorato alla cultura', value: 1 }
  ]
});
const OFFICE_SCOPE = type => ['politiche', 'europee'].includes(type) ? 'nazionale' : 'locale';
// The ministry each national office of an accord corresponds to in the Government of the game (legislature-engine: ministers with portfolio and group): the accord is kept only when
// that portfolio is really given to the promised party. Local giunte do not record the party of each assessore, so a local office cannot be verified (P2-ALL-3).
export const OFFICE_PORTFOLIO = Object.freeze({ economia: 'Economia e finanze', interno: 'Interno', esteri: 'Esteri', lavoro: 'Lavoro', sanita: 'Salute', ambiente: 'Ambiente', cultura: 'Cultura', giustizia: 'Giustizia', difesa: 'Difesa' });
export const OFFICE_WAIT_WEEKS = Object.freeze({ nazionale: 26, locale: 8 });
const talkRefusalKey = (allianceId, kind, electionId, partyId) => `talk|${allianceId}|${kind}|${electionId ?? '-'}|${partyId ?? '-'}`;
const talkMembers = (world, alliance) => alliance.partyIds.map(id => world.parties.find(item => item.id === id && item.active)).filter(Boolean);
// How reliable the player's party has been with a partner: the commitments of the accords they shared, kept or betrayed (closed terms), read by the partner at every new request.
export function accordRecord(world, partnerId, playerId) {
  let kept = 0, betrayed = 0;
  for (const alliance of world.alliances ?? []) {
    const ids = alliance.partyIds ?? [];
    if (!ids.includes(partnerId) || !(ids.includes(playerId) || alliance.withPlayer)) continue;
    for (const term of alliance.terms ?? []) if ([partnerId, playerId].includes(term.partyId)) { if (term.status === 'mantenuto') kept++; else if (term.status === 'tradito') betrayed++; }
  }
  return { kept, betrayed };
}
// The context of one request: members, weights, the beneficiary, who has to approve it, and for each approver the figures it judges by (negotiation-engine.js decides).
function talkContext(world, alliance, player, proposal, election) {
  const kind = proposal?.kind;
  if (!TALK_KINDS[kind]) throw new Error('Tipo di richiesta non valido.');
  const members = talkMembers(world, alliance);
  const others = members.filter(item => item.id !== player.id);
  if (!others.length) throw new Error('Nell’alleanza non ci sono altri partiti con cui trattare.');
  const electionId = election?.id ?? proposal.electionId ?? null;
  const beneficiary = members.find(item => item.id === (proposal.partyId ?? player.id));
  if (!beneficiary) throw new Error('Il beneficiario non fa parte dell’alleanza.');
  const shares = trueShares(world);
  const share = item => shares.get(item.id) ?? item.baseline ?? 0;
  const total = members.reduce((sum, item) => sum + share(item), 0) || 1;
  const strongest = [...members].sort((a, b) => share(b) - share(a))[0];
  const scope = OFFICE_SCOPE(election?.type ?? proposal.type ?? 'politiche');
  const terms = alliance.terms ?? [];
  const openHere = item => item.status === 'aperto' && (item.electionId ?? null) === electionId;
  const takenOffices = () => new Set(terms.filter(item => item.kind === 'incarico' && openHere(item)).map(item => item.office));
  let office = null, held = 0, slots = 1, row = null, extra = null;
  if (kind === 'incarico') {
    office = ALLIANCE_OFFICES[scope].find(item => item.id === proposal.office);
    if (!office) throw new Error('Incarico non valido.');
    if (takenOffices().has(office.id)) throw new Error(`«${office.label}» è già stato assegnato in questa trattativa.`);
    slots = Math.max(1, Math.round(ALLIANCE_OFFICES[scope].length * share(beneficiary) / total));
    held = terms.filter(item => item.kind === 'incarico' && openHere(item) && item.partyId === beneficiary.id).length;
  }
  if (kind === 'collegi') extra = [3, 6, 10].includes(Number(proposal.extra)) ? Number(proposal.extra) : 3;
  if (kind === 'punto-comune') {
    const theme = THEME_BY_ID[proposal.theme];
    if (!theme) throw new Error('Tema non valido.');
    row = commonProgramOf(world, alliance).find(item => item.id === theme.id);
    if (row.state === 'concordato') throw new Error(`Sul tema «${theme.label}» c’è già un punto comune.`);
  }
  if (kind === 'coordinamento' && !election) throw new Error('Il coordinamento elettorale si concorda per una elezione precisa.');
  if (kind === 'coordinamento' && terms.some(item => item.kind === 'coordinamento' && openHere(item))) throw new Error('Il coordinamento per questa elezione è già concordato.');
  const freeOffice = (maxValue, _exclude = null, skip = null) => { const taken = takenOffices(); return ALLIANCE_OFFICES[scope].filter(item => item.value <= maxValue && !taken.has(item.id) && item.id !== skip && item.id !== proposal.office).sort((a, b) => b.value - a.value)[0] ?? null; };
  const median = themeId => { const values = members.map(item => programPositionOf(world, item, themeId)).filter(Number.isFinite).sort((x, y) => x - y); if (!values.length) return null; const mid = values.length / 2; return round1(values.length % 2 ? values[Math.floor(mid)] : (values[mid - 1] + values[mid]) / 2); };
  const stakes = stakesOf(election?.type ?? proposal.type ?? 'politiche');
  // who has to approve: for what favours one force, the others; for the programme and the campaign, every partner; a point already shared needs nobody
  const approvers = kind === 'punto-comune' && row.state === 'condiviso' ? [] : ['punto-comune', 'coordinamento'].includes(kind) ? others : others.filter(item => item.id !== beneficiary.id);
  const playerProgram = item => { try { return compareProgram(world, player, item).score; } catch { return null; } };
  const ctxFor = partner => ({
    kind, partner, player, beneficiary, strongest, share, total, proposal: { ...proposal, extra }, office, held, slots, row, freeOffice, median, stakes,
    ties: world.ties?.[tieKey(player.id, partner.id)] ?? 0, relation: Number(partner.playerRelation ?? 0), grudge: world.grudges?.[tieKey(player.id, partner.id)] ?? 0,
    cohesion: alliance.cohesion ?? 60, compatibility: playerProgram(partner), distance: Math.abs((partner.axis ?? 0) - (player.axis ?? 0)), record: accordRecord(world, partner.id, player.id), leaderId: alliance.leaderId ?? null
  });
  const textOf = () => kind === 'guida' ? `${beneficiary.label} guida la lista comune` : kind === 'collegi' ? `${beneficiary.label} ottiene il ${Math.round(share(beneficiary) * 100 / total) + extra}% delle candidature (il suo peso è ${Math.round(share(beneficiary) * 100 / total)}%)` : kind === 'incarico' ? `${beneficiary.label} ottiene: ${office.label}` : kind === 'punto-comune' ? `Punto comune su ${row.label.toLowerCase()}` : `Coordinamento elettorale e territoriale per ${election.label}`;
  const term = { kind, partyId: kind === 'punto-comune' || kind === 'coordinamento' ? player.id : beneficiary.id, text: textOf(), electionId, ...(election?.type ? { electionType: election.type } : {}), ...(kind === 'collegi' ? { extra } : {}), ...(kind === 'incarico' ? { office: office.id } : {}), ...(kind === 'punto-comune' ? { theme: row.id } : {}) };
  const key = talkRefusalKey(alliance.id, kind, electionId, kind === 'incarico' ? `${beneficiary.id}:${proposal.office}` : kind === 'punto-comune' ? proposal.theme : beneficiary.id);
  return { kind, members, others, beneficiary, electionId, approvers, ctxFor, term, key, strongest };
}
export function allianceTerms(alliance) { return (alliance?.terms ?? []).filter(item => item.electionId !== undefined || item.kind); }
export function termOptions(input, allianceId, election = null) {
  const world = input;
  const alliance = world.alliances.find(item => item.id === allianceId && item.status === 'active');
  const player = playerParty(world);
  if (!alliance || !player) return null;
  const members = talkMembers(world, alliance);
  const shares = trueShares(world);
  const total = members.reduce((sum, item) => sum + (shares.get(item.id) ?? item.baseline ?? 0), 0) || 1;
  const rows = members.map(item => ({ id: item.id, label: item.label, share: round1(shares.get(item.id) ?? item.baseline ?? 0), fair: Math.round((shares.get(item.id) ?? item.baseline ?? 0) * 100 / total) }));
  const scope = OFFICE_SCOPE(election?.type ?? 'politiche');
  const taken = new Set((alliance.terms ?? []).filter(item => item.kind === 'incarico' && item.status === 'aperto' && item.electionId === (election?.id ?? null)).map(item => item.office));
  const leader = [...rows].sort((a, b) => b.share - a.share)[0] ?? null;
  const themes = commonProgramOf(world, alliance);
  const open = (alliance.terms ?? []).filter(item => item.status === 'aperto' && (item.electionId ?? null) === (election?.id ?? null));
  return { members: rows, leaderId: alliance.leaderId ?? leader?.id ?? null, strongestId: leader?.id ?? null, offices: ALLIANCE_OFFICES[scope].map(item => ({ ...item, taken: taken.has(item.id) })), scope, themes, open, extras: [3, 6, 10] };
}
// The common programme: theme by theme where the members agree, where they can negotiate and where they clash for good (the compromises already reached are counted).
export function commonProgramOf(world, alliance) {
  const members = talkMembers(world, alliance);
  return THEMES.map(theme => {
    const values = members.map(member => { const at = programPositionOf(world, member, theme.id); return { id: member.id, label: member.label, value: Number.isFinite(at) ? round1(at) : null }; });
    const known = values.filter(item => item.value !== null);
    const gap = known.length ? Math.max(...known.map(item => item.value)) - Math.min(...known.map(item => item.value)) : 0;
    const agreed = Boolean(world.compromises?.[`${[...alliance.partyIds].sort().join('+')}|${theme.id}`]) || (alliance.terms ?? []).some(item => item.kind === 'punto-comune' && item.theme === theme.id && item.status === 'aperto');
    const state = agreed ? 'concordato' : gap >= HARD_GAP && theme.veto ? 'in conflitto' : gap >= 2 ? 'da negoziare' : 'condiviso';
    return { id: theme.id, label: theme.label, gap: round1(gap), state, values };
  });
}
// Before sending: how each partner would answer, with its factors (the same deterministic judgement the request will meet). Nothing changes in the world.
export function previewTerm(world, allianceId, proposal, date, { election = null } = {}) {
  const alliance = world.alliances.find(item => item.id === allianceId && item.status === 'active');
  const player = playerParty(world);
  if (!alliance || !player || !alliance.partyIds.includes(player.id)) return null;
  const blocked = election ? coalitionBlock(election, date) : null;
  try {
    const ctx = talkContext(world, alliance, player, proposal, election);
    const round = negotiateTalk(ctx.ctxFor, ctx.approvers);
    return { kind: ctx.kind, term: ctx.term, beneficiary: { id: ctx.beneficiary.id, label: ctx.beneficiary.label }, approvers: ctx.approvers.map(item => ({ id: item.id, label: item.label })), ...round, cooldown: refusalBlock(world, ctx.key, date), blocked };
  } catch (error) { return { error: error.message, blocked }; }
}
// A term the alliance agreed: written with its election, date, deadline (the vote) and its state, and what it does at once (the leadership changes, the common point is settled, the campaign is shared).
function sealTerm(world, alliance, members, player, term, date, election) {
  alliance.terms.push({ ...term, id: `${alliance.id}|${term.kind}|${alliance.terms.length + 1}|${date}`, date, status: 'aperto', evidence: null, due: election?.electionDate ?? null, ...(election?.label ? { electionLabel: election.label } : {}) });
  if (term.kind === 'guida') {
    const lead = members.find(item => item.id === term.partyId); alliance.leaderId = term.partyId; if (alliance.partyIds.length >= 3 && lead) alliance.label = ledName(alliance, lead.label);
    // the leadership agreed for ONE election belongs to that election and to its coalition: a later accord for another vote moves the alliance's banner, not this commitment (P2-ALL-1)
    if (term.electionId) { alliance.leaders = { ...(alliance.leaders ?? {}), [term.electionId]: term.partyId }; for (const record of alliance.coalitions ?? []) if (record.electionId === term.electionId && record.status === 'approvata') record.leaderId = term.partyId; }
  }
  if (term.kind === 'punto-comune') {
    for (const a of members) for (const b of members) if (a.id < b.id) { const gap = Math.abs((programPositionOf(world, a, term.theme) ?? NaN) - (programPositionOf(world, b, term.theme) ?? NaN)); if (gap >= 2) world.compromises = { ...(world.compromises ?? {}), [`${programPairKey(a.id, b.id)}|${term.theme}`]: { date, theme: term.theme } }; }
    world.compromises = { ...(world.compromises ?? {}), [`${[...alliance.partyIds].sort().join('+')}|${term.theme}`]: { date, theme: term.theme } };
  }
  return alliance.terms.at(-1);
}
function logNegotiation(alliance, entry) { alliance.negotiations = [entry, ...(alliance.negotiations ?? [])].slice(0, NEGOTIATION_RULES.logSize); return entry; }
export function proposeTerm(input, allianceId, proposal, date, { election = null } = {}) {
  const world = copy(input);
  const alliance = world.alliances.find(item => item.id === allianceId && item.status === 'active');
  const player = playerParty(world);
  if (!alliance || !player || !alliance.partyIds.includes(player.id)) throw new Error('Puoi trattare solo dentro la tua alleanza.');
  if (!Array.isArray(alliance.terms)) alliance.terms = [];
  if (election) { const closed = coalitionBlock(election, date); if (closed) throw new Error(closed.replace('le coalizioni', 'le trattative').replace('Le coalizioni', 'Le trattative')); }
  const ctx = talkContext(world, alliance, player, proposal, election);
  const { kind, members, others, beneficiary, term, key } = ctx;
  const cooldown = refusalBlock(world, key, date);
  if (cooldown) throw new Error(`Richiesta già respinta: ${cooldown}`);
  if ((alliance.negotiations ?? []).some(item => item.status === 'controproposta' && item.key === key)) throw new Error('Su questa richiesta c’è già una controproposta in attesa della tua risposta.');
  const round = negotiateTalk(ctx.ctxFor, ctx.approvers);
  const { answers, outcome } = round;
  const refusing = answers.filter(item => item.stance === 'rifiuta');
  const accepted = outcome === 'accettata';
  let sealed = null, cohesionGain = 0;
  const expires = (() => { const until = addDays(date, NEGOTIATION_RULES.counterDays); const close = election ? coalitionDeadline(election) : null; return close && close < until ? close : until; })();
  const entry = { id: `neg|${alliance.id}|${(alliance.negotiations ?? []).length + 1}|${date}|${kind}`, key, kind, electionId: ctx.electionId, electionLabel: election?.label ?? null, proposerId: player.id, beneficiaryId: beneficiary.id, request: term, date, expires: outcome === 'controproposta' ? expires : null, status: outcome, answers: answers.map(item => ({ partyId: item.partyId, label: item.label, score: item.score, stance: item.stance, why: item.why, factors: item.factors })), counter: round.counter, counters: round.counters ?? (round.counter ? [{ ...round.counter, status: 'in-attesa' }] : []), termIds: [], log: [{ date, text: `Proposta: ${term.text}` }] };
  if (accepted) {
    sealed = sealTerm(world, alliance, members, player, term, date, election);
    entry.termIds.push(sealed.id);
    entry.log.push({ date, text: answers.length ? `Accettata da ${answers.map(item => item.label).join(', ')}` : 'Accettata: il tema era già condiviso' });
    cohesionGain = kind === 'punto-comune' ? 3 : kind === 'coordinamento' ? 2 : -1;
    if (CONCEDES(kind)) for (const partner of others.filter(item => item.id !== beneficiary.id)) world.ties[tieKey(beneficiary.id, partner.id)] = round1(clamp((world.ties[tieKey(beneficiary.id, partner.id)] ?? 0) - 1.5, -100, 100));
  } else if (outcome === 'controproposta') {
    for (const counter of entry.counters) entry.log.push({ date, text: `Controproposta di ${counter.byLabel}: ${counter.text}` });
  } else {
    for (const item of refusing) world.ties[tieKey(player.id, item.partyId)] = round1(clamp((world.ties[tieKey(player.id, item.partyId)] ?? 0) - 3, -100, 100));
    cohesionGain = -2;
    recordRefusal(world, key, date, refusing.map(item => item.why).join('; '));
    entry.log.push({ date, text: `Respinta: ${refusing.map(item => `${item.label}: ${item.why}`).join('; ')}` });
  }
  logNegotiation(alliance, entry);
  alliance.cohesion = clamp(Math.round((alliance.cohesion ?? 60) + cohesionGain), 0, 100);
  const text = accepted ? `Accordo: ${term.text}` : outcome === 'controproposta' ? `Controproposta su «${term.text}»: ${round.counter.text}` : `Richiesta respinta (${term.text}): ${refusing.map(item => `${item.label}: ${item.why}`).join('; ')}`;
  alliance.history = [...(alliance.history ?? []), { date, text }].slice(-12);
  logEvent(world, date, { kind: accepted ? 'alleanza' : outcome === 'controproposta' ? 'alleanza' : 'rottura', icon: accepted ? 'link' : outcome === 'controproposta' ? 'law' : 'unlink', scope: 'nazionale', title: accepted ? `${alliance.label}: ${term.text}` : outcome === 'controproposta' ? `${alliance.label}: controproposta` : `${alliance.label}: richiesta respinta`, body: `${text} (simulazione).`, tone: accepted ? 'good' : outcome === 'controproposta' ? 'neutral' : 'bad', partyId: player.id });
  return { world, accepted, countered: outcome === 'controproposta', outcome, negotiation: entry, counter: round.counter, term: accepted ? sealed : term, answers, reasons: outcome === 'controproposta' ? [round.counter.text] : refusing.map(item => item.why), retryAfter: outcome === 'respinta' ? world.refusals?.[key]?.until ?? null : null };
}
const CONCEDES = kind => kind === 'guida' || kind === 'collegi' || kind === 'incarico';
// The player answers a counter-proposal: accepting it writes its terms (and the concession it asked: a position moved, an office given), refusing it closes the negotiation (the partner remembers it).
// A counter-proposal not answered by its deadline (seven days, never beyond the closing of the lists) expires: expireNegotiations.
export function answerCounter(input, allianceId, negotiationId, accept, date, { election = null, by = null } = {}) {
  const world = copy(input);
  const alliance = world.alliances.find(item => item.id === allianceId && item.status === 'active');
  const player = playerParty(world);
  const entry = alliance?.negotiations?.find(item => item.id === negotiationId);
  if (!alliance || !player || !entry) throw new Error('Trattativa non trovata.');
  if (entry.status !== 'controproposta') throw new Error('Questa trattativa è già chiusa.');
  if ((entry.expires && date > entry.expires) || (election && coalitionBlock(election, date))) { entry.status = 'scaduta'; entry.log.push({ date, text: 'Scaduta: la controproposta non è più sul tavolo' }); throw new Error('La controproposta è scaduta.'); }
  // one counter-proposal per partner (P2-ALL-2); a negotiation saved before keeps its single one
  if (!Array.isArray(entry.counters) || !entry.counters.length) entry.counters = entry.counter ? [{ ...entry.counter, status: 'in-attesa' }] : [];
  const pending = entry.counters.filter(item => item.status === 'in-attesa');
  const counter = by ? entry.counters.find(item => item.by === by) : pending.length === 1 ? pending[0] : null;
  if (!counter && accept) throw new Error('Più partner hanno fatto una controproposta: rispondi a ciascuno.');
  if (counter && counter.status !== 'in-attesa') throw new Error(`Alla controproposta di ${counter.byLabel} hai già risposto.`);
  const members = talkMembers(world, alliance);
  if (accept) {
    const accepted = entry.counters.filter(item => item.status === 'accettata');
    // a counter-proposal that contradicts one already accepted (another leader, the same office to someone else) cannot be accepted on top of it: nothing is accepted implicitly
    const clash = accepted.find(other => counter.terms.some(term => other.terms.some(prev => (term.kind === 'guida' && prev.kind === 'guida' && term.partyId !== prev.partyId) || (term.kind === 'incarico' && prev.kind === 'incarico' && term.office === prev.office && term.partyId !== prev.partyId))));
    if (clash) throw new Error(`La controproposta di ${counter.byLabel} contraddice quella già accettata di ${clash.byLabel}: respingila oppure lascia scadere la trattativa.`);
    counter.status = 'accettata'; counter.answeredAt = date;
    const by_ = world.parties.find(item => item.id === counter.by);
    if (by_) world.ties[tieKey(player.id, by_.id)] = round1(clamp((world.ties[tieKey(player.id, by_.id)] ?? 0) + 1.5, -100, 100));
    entry.log.push({ date, text: `Controproposta di ${counter.byLabel} accettata: ${counter.text}` });
    const still = entry.counters.filter(item => item.status === 'in-attesa');
    if (still.length) {
      // the other partners have to agree again on the modified terms: their counter-proposals stay open, marked to be confirmed
      for (const item of still) item.recheck = true;
      entry.log.push({ date, text: `In attesa della tua risposta a ${still.map(item => item.byLabel).join(', ')}: le condizioni sono cambiate, serve anche il loro consenso` });
      logEvent(world, date, { kind: 'alleanza', icon: 'law', scope: 'nazionale', title: `${alliance.label}: controproposta di ${counter.byLabel} accettata`, body: `Restano da approvare le condizioni di ${still.map(item => item.byLabel).join(', ')} (simulazione).`, tone: 'neutral', partyId: player.id });
      return { world, accepted: true, concluded: false, negotiation: entry };
    }
    // every partner agreed: the terms of all the accepted counter-proposals are written (the same term once)
    const seen = new Set();
    const all = entry.counters.filter(item => item.status === 'accettata');
    for (const item of all) for (const term of item.terms) {
      const key = `${term.kind}|${term.partyId}|${term.office ?? ''}|${term.theme ?? ''}|${term.extra ?? ''}`;
      if (seen.has(key)) continue; seen.add(key);
      if (term.kind === 'incarico' && alliance.terms.some(prev => prev.kind === 'incarico' && prev.status === 'aperto' && prev.office === term.office && (prev.electionId ?? null) === entry.electionId)) continue;
      const sealed = sealTerm(world, alliance, members, player, { ...term, electionId: entry.electionId, ...(election?.type ? { electionType: election.type } : {}), counterOf: entry.id, counterBy: item.by }, date, election);
      entry.termIds.push(sealed.id);
    }
    for (const item of all.filter(entry_ => entry_.move)) {
      world.programPositions = { ...(world.programPositions ?? {}), [player.id]: { ...(world.programPositions?.[player.id] ?? {}), [item.move.themeId]: item.move.value } };
      addEffect(world, { partyId: player.id, delta: -0.2, remaining: 3, cause: 'compromesso', label: 'Compromesso sul programma comune' });
    }
    alliance.cohesion = clamp(Math.round((alliance.cohesion ?? 60) + 1), 0, 100);
    entry.status = 'conclusa'; entry.closedAt = date;
    entry.log.push({ date, text: `Accordo concluso con il consenso di ${all.map(item => item.byLabel).join(', ')}` });
    alliance.history = [...(alliance.history ?? []), { date, text: `Accordo dopo ${all.length > 1 ? 'le controproposte' : 'una controproposta'} di ${all.map(item => item.byLabel).join(', ')}: ${all.flatMap(item => item.terms.map(term => term.text)).join(' · ')}` }].slice(-12);
    logEvent(world, date, { kind: 'alleanza', icon: 'link', scope: 'nazionale', title: `${alliance.label}: controproposta accettata`, body: `${all.map(item => item.text).join(' ')} (simulazione).`, tone: 'good', partyId: player.id });
    return { world, accepted: true, concluded: true, negotiation: entry };
  }
  // refusing one partner's counter-proposal closes the negotiation: the others lapse with it
  const refused = counter ?? pending[0];
  const byParty = world.parties.find(item => item.id === refused?.by);
  if (byParty) world.ties[tieKey(player.id, byParty.id)] = round1(clamp((world.ties[tieKey(player.id, byParty.id)] ?? 0) - 2, -100, 100));
  recordRefusal(world, entry.key, date, `controproposta di ${refused?.byLabel ?? 'un partner'} respinta`);
  for (const item of entry.counters) if (item.status === 'in-attesa') item.status = item === refused ? 'respinta' : 'decaduta';
  entry.status = 'respinta'; entry.closedAt = date;
  entry.log.push({ date, text: `Controproposta di ${refused?.byLabel ?? 'un partner'} respinta dal tuo partito` });
  alliance.history = [...(alliance.history ?? []), { date, text: `Respinta la controproposta di ${refused?.byLabel ?? 'un partner'} («${entry.request.text}»)` }].slice(-12);
  logEvent(world, date, { kind: 'alleanza', icon: 'unlink', scope: 'nazionale', title: `${alliance.label}: controproposta respinta`, body: `${refused?.text ?? ''} (simulazione).`, tone: 'neutral', partyId: player.id });
  return { world, accepted: false, concluded: true, negotiation: entry };
}
// The counter-proposals nobody answered in time expire (their deadline, or the closing of the lists of their election): the partner that made it cools a little.
export function expireNegotiations(input, date, elections = []) {
  let world = input, changed = false;
  for (const alliance of input.alliances ?? []) for (const entry of alliance.negotiations ?? []) {
    if (entry.status !== 'controproposta') continue;
    const election = elections.find(item => item.id === entry.electionId);
    const closed = election ? coalitionBlock(election, date) : null;
    if (!(entry.expires && date > entry.expires) && !closed) continue;
    if (!changed) { world = copy(input); changed = true; }
    const own = world.alliances.find(item => item.id === alliance.id);
    const mine = own.negotiations.find(item => item.id === entry.id);
    mine.status = 'scaduta'; mine.closedAt = date; mine.log.push({ date, text: closed ? 'Scaduta: le liste sono state depositate' : 'Scaduta: nessuna risposta entro il termine' });
    for (const item of mine.counters ?? []) if (item.status === 'in-attesa') item.status = 'scaduta';
    const player = playerParty(world);
    if (player && mine.counter?.by) world.ties[tieKey(player.id, mine.counter.by)] = round1(clamp((world.ties[tieKey(player.id, mine.counter.by)] ?? 0) - 1, -100, 100));
    own.history = [...(own.history ?? []), { date, text: `Scaduta la controproposta di ${mine.counter?.byLabel ?? 'un partner'} su «${mine.request.text}»` }].slice(-12);
  }
  return world;
}
// The commitments of an election other than the general one are checked when that vote has passed, against the coalition really registered for it: kept if the beneficiary ran in it (with the
// leadership, for a leadership term), betrayed if the coalition was withdrawn or left the beneficiary out, lapsed if no coalition was formed. (The general election checks its own at the vote: settleElectoralTerms.)
export function settleDueTerms(input, { elections = [], date }) {
  let world = input, changed = false;
  const settled = [];
  for (const alliance of input.alliances ?? []) {
    for (const term of alliance.terms ?? []) {
      if (term.status !== 'aperto' || !term.electionId) continue;
      const election = elections.find(item => item.id === term.electionId);
      const past = election ? (election.status === 'held' || (election.electionDate && election.electionDate < date)) : (term.due && term.due < date);
      if (!past) continue;
      if (!changed) { world = copy(input); changed = true; }
      const own = world.alliances.find(item => item.id === alliance.id);
      const mine = own.terms.find(item => item.id === term.id) ?? own.terms.find(item => item === term);
      const records = (own.coalitions ?? []).filter(item => item.electionId === term.electionId);
      const approved = [...records].reverse().find(item => item.status === 'approvata') ?? null;
      const withdrawn = !approved && records.some(item => item.status === 'ritirata');
      const runners = approved ? (approved.members?.length ? approved.members : own.partyIds) : [];
      let outcome = 'decaduto';
      // the leadership is read on the coalition of THIS election (its record, else the leadership agreed for it), never on the banner of the alliance that another vote may have moved
      const leaderHere = approved?.leaderId ?? own.leaders?.[mine.electionId] ?? own.leaderId;
      if (approved && runners.length > 1) outcome = !runners.includes(mine.partyId) ? 'tradito' : mine.kind === 'guida' ? (leaderHere === mine.partyId ? 'mantenuto' : 'tradito') : mine.kind === 'incarico' ? 'nomina-attesa' : 'mantenuto';
      else if (withdrawn) outcome = 'tradito';
      mine.status = outcome; mine.closedAt = date; mine.evidence = { registered: Boolean(approved), withdrawn, members: runners, ...(mine.kind === 'guida' ? { leaderId: leaderHere } : {}), ...(outcome === 'nomina-attesa' ? { office: mine.office, since: date, scope: 'locale' } : {}) };
      // a promised office is not kept by the vote alone: it waits for the appointment (settleOfficeTerms)
      if (outcome === 'nomina-attesa') { own.history = [...(own.history ?? []), { date, text: `${own.label}: «${mine.text}» attende la nomina${election ? ` (${election.label})` : ''}.` }].slice(-12); continue; }
      const player = playerParty(world);
      const promisor = own.leaderId && own.leaderId !== mine.partyId ? own.leaderId : own.partyIds.find(id => id !== mine.partyId) ?? null;
      const text = `${own.label}: ${outcome === 'mantenuto' ? 'mantenuto' : outcome === 'tradito' ? 'non rispettato' : 'decaduto'} l’impegno «${mine.text}»${election ? ` (${election.label})` : ''}.`;
      if (outcome !== 'decaduto') { own.cohesion = clamp((own.cohesion ?? 60) + (outcome === 'mantenuto' ? 3 : -8), 0, 100); if (promisor) applyAccordOutcome(world, { fromPartyId: promisor, toPartyId: mine.partyId, outcome, weight: 1, text }, date); }
      else own.cohesion = clamp((own.cohesion ?? 60) - 1, 0, 100);
      own.history = [...(own.history ?? []), { date, text }].slice(-12);
      settled.push({ term: mine, outcome, allianceId: own.id, promisorId: promisor, playerInvolved: Boolean(player && (mine.partyId === player.id || promisor === player.id)), text });
    }
  }
  return { world, settled };
}
// The promised offices waiting for their appointment (state «nomina-attesa», after the vote): kept when the Government formed after that vote gives the portfolio to the promised party,
// betrayed when it gives it to another party while the promised one governs, lapsed when the promised party does not govern or no Government is formed in time. A local office lapses after
// a few weeks with the reason (the giunte of the game do not record the party of each assessore). `government`: { id, proposedAt, majorityPartyIds, ministers: [{ portfolio, partyId, label, endedAt }] }.
export function settleOfficeTerms(input, { date, government = null }) {
  let world = input, changed = false;
  const settled = [];
  for (const alliance of input.alliances ?? []) for (const term of alliance.terms ?? []) {
    if (term.status !== 'nomina-attesa') continue;
    const since = term.evidence?.since ?? term.closedAt ?? date;
    const scope = term.evidence?.scope ?? (OFFICE_PORTFOLIO[term.office] ? 'nazionale' : 'locale');
    const waited = Math.floor((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${since}T12:00:00Z`)) / (7 * 86400000));
    let outcome = null, evidence = { ...(term.evidence ?? {}) };
    if (scope === 'nazionale') {
      const portfolio = OFFICE_PORTFOLIO[term.office] ?? null;
      const fresh = government && government.proposedAt && government.proposedAt >= since;
      if (!portfolio) { outcome = 'decaduto'; evidence.reason = 'Incarico non presente nel Governo del gioco: la nomina non è verificabile.'; }
      else if (fresh) {
        const holder = (government.ministers ?? []).find(item => item.portfolio === portfolio && !item.endedAt) ?? null;
        const governs = (government.majorityPartyIds ?? []).includes(term.partyId) || (government.ministers ?? []).some(item => item.partyId === term.partyId);
        if (holder?.partyId === term.partyId) { outcome = 'mantenuto'; evidence = { ...evidence, appointed: holder.label ?? null, portfolio, governmentId: government.id }; }
        else if (governs) { outcome = 'tradito'; evidence = { ...evidence, portfolio, governmentId: government.id, givenTo: holder?.partyId ?? null, reason: `Il ministero (${portfolio}) è andato ad altri.` }; }
        else { outcome = 'decaduto'; evidence = { ...evidence, portfolio, governmentId: government.id, reason: 'Il partito beneficiario non è nella maggioranza di Governo.' }; }
      } else if (waited >= OFFICE_WAIT_WEEKS.nazionale) { outcome = 'decaduto'; evidence.reason = 'Nessun Governo formato in tempo dopo il voto.'; }
    } else if (waited >= OFFICE_WAIT_WEEKS.locale) { outcome = 'decaduto'; evidence.reason = 'Le giunte locali del gioco non registrano il partito di ogni assessore: la nomina non è verificabile, quindi l’impegno non viene dichiarato mantenuto.'; }
    if (!outcome) continue;
    if (!changed) { world = copy(input); changed = true; }
    const own = world.alliances.find(item => item.id === alliance.id);
    const mine = own.terms.find(item => item.id === term.id);
    mine.status = outcome; mine.settledAt = date; mine.evidence = evidence;
    const promisor = own.leaderId && own.leaderId !== mine.partyId ? own.leaderId : own.partyIds.find(id => id !== mine.partyId) ?? null;
    const text = `${own.label}: ${outcome === 'mantenuto' ? `nomina effettuata, «${mine.text}»` : outcome === 'tradito' ? `non rispettato l’impegno «${mine.text}»` : `decaduto l’impegno «${mine.text}»`}${evidence.reason ? ` (${evidence.reason})` : ''}.`;
    if (outcome !== 'decaduto') { own.cohesion = clamp((own.cohesion ?? 60) + (outcome === 'mantenuto' ? 3 : -8), 0, 100); if (promisor) applyAccordOutcome(world, { fromPartyId: promisor, toPartyId: mine.partyId, outcome, weight: 2, text }, date); }
    own.history = [...(own.history ?? []), { date, text }].slice(-12);
    settled.push({ term: mine, outcome, allianceId: own.id, promisorId: promisor, text });
  }
  return { world, settled };
}
// The register of the negotiations of the player's alliance, newest first, with the terms each produced and their state now.
export function negotiationsOf(world, allianceId) {
  const alliance = world?.alliances?.find(item => item.id === allianceId);
  if (!alliance) return [];
  return (alliance.negotiations ?? []).map(entry => ({ ...entry, terms: entry.termIds.map(id => alliance.terms?.find(term => term.id === id)).filter(Boolean).map(term => ({ id: term.id, text: term.text, status: term.status, due: term.due ?? null, evidence: term.evidence ?? null })) }));
}
// The terms of an alliance a UI shows: open, kept, betrayed.
export const termsOfAlliance = alliance => (alliance?.terms ?? []).map(item => ({ ...item }));

// ---------- the requests of the player and of the others: a history of what was asked, to whom, and how it ended ----------
// Every request that reached an answer (an alliance proposed, a force invited, a request to join a coalition, an offer received and accepted) is written once in world.requests (the last 40).
export function logRequest(world, date, entry) {
  world.requests = [{ id: `${date}|${entry.direction}|${entry.kind}|${entry.partyId ?? '-'}|${(world.requests ?? []).length + 1}`, date, ...entry }, ...(world.requests ?? [])].slice(0, 40);
  return world;
}
const reasonOf = out => out?.blocked ?? out?.reasons?.filter?.(item => item.delta < 0)?.[0]?.label ?? out?.term?.text ?? null;
export function proposeAlliance(input, forceId, options) {
  const out = proposeAllianceCore(input, forceId, options);
  const force = out.world.parties.find(item => item.id === forceId);
  logRequest(out.world, options.date, { kind: 'alleanza', direction: 'inviata', partyId: forceId, label: force?.label ?? forceId, status: out.success ? 'accettata' : 'respinta', reason: out.success ? null : reasonOf(out), chance: out.chance ?? null });
  return out;
}
export function inviteToAlliance(input, forceId, options = {}) {
  const out = inviteToAllianceCore(input, forceId, options);
  if (out?.world) { const force = out.world.parties.find(item => item.id === forceId); logRequest(out.world, options.date, { kind: 'invito', direction: 'inviata', partyId: forceId, label: force?.label ?? forceId, status: out.success ? 'accettata' : 'respinta', reason: out.success ? null : reasonOf(out) ?? out.reason ?? null }); }
  return out;
}
export function joinCoalition(input, allianceId, date, options = {}) {
  const out = joinCoalitionCore(input, allianceId, date, options);
  if (out?.world && !out.already) { const alliance = out.world.alliances.find(item => item.id === allianceId); logRequest(out.world, date, { kind: 'adesione', direction: 'inviata', partyId: allianceId, label: alliance?.label ?? allianceId, status: out.joined ? 'accettata' : 'respinta', reason: out.joined ? null : out.term?.text ?? out.blocked ?? null }); }
  return out;
}
// An offer from another party, accepted by the player.
export function acceptAlliance(input, forceId, date) {
  const world = copy(input);
  const player = playerParty(world);
  const force = world.parties.find(item => item.id === forceId && item.active && !item.isPlayer);
  if (!player || !force || allianceOf(world, player.id) || allianceOf(world, force.id)) return world;
  sealAlliance(world, player, force, date);
  { const pending = (world.requests ?? []).find(item => item.direction === 'ricevuta' && item.partyId === force.id && item.status === 'in-attesa'); if (pending) { pending.status = 'accettata'; pending.answeredAt = date; } else logRequest(world, date, { kind: 'alleanza', direction: 'ricevuta', partyId: force.id, label: force.label, status: 'accettata', reason: null }); }
  logEvent(world, date, { kind: 'alleanza', icon: 'link', scope: 'nazionale', title: `Intesa tra ${player.label} e ${force.label}`, body: 'Accetti la proposta: nello scenario le due forze si presentano insieme (simulazione).', tone: 'good' });
  return world;
}
export function breakAlliance(input, allianceId, date) {
  const world = copy(input);
  const alliance = world.alliances.find(item => item.id === allianceId && item.status === 'active');
  if (!alliance) throw new Error('Alleanza non disponibile.');
  const player = playerParty(world);
  // The player breaks only the intese of the own party: the agreements among the other forces are theirs.
  if (!player || !alliance.partyIds.includes(player.id)) throw new Error('Puoi rompere solo le intese del tuo partito.');
  const label = alliance.label;
  const others = alliance.partyIds.filter(id => id !== player.id);
  // From a coalition of several forces the player's party walks out alone; the others stay together (with the leadership and the name that follow). An intesa of two simply ends.
  if (alliance.partyIds.length >= 3) {
    alliance.partyIds = others; alliance.withPlayer = false;
    settleLeader(world, alliance);
    alliance.cohesion = clamp(alliance.cohesion - 6, 0, 100);
    settleKind(world, alliance);
    alliance.history = [...(alliance.history ?? []), { date, text: `${player.label} esce dall’accordo: gli altri restano insieme` }].slice(-12);
  } else {
    alliance.status = 'broken'; alliance.brokenAt = date;
    alliance.history = [...(alliance.history ?? []), { date, text: `${player.label} rompe l’intesa` }].slice(-12);
  }
  world.grudges ??= {};
  for (const id of others) world.grudges[tieKey(player.id, id)] = 50;
  addEffect(world, { partyId: player.id, delta: -0.3, remaining: 3, cause: 'rottura' });
  for (const id of others) { const party = world.parties.find(item => item.id === id && !item.isPlayer); if (party) party.playerRelation = round1(clamp(party.playerRelation - 20, -100, 100)); }
  stirOutside(world, alliance.partyIds.length ? alliance.partyIds : others, 3);
  logEvent(world, date, { kind: 'rottura', icon: 'unlink', scope: 'nazionale', title: `Rottura: ${label}`, body: alliance.status === 'active' ? `${player.label} esce dall’accordo: ${alliance.partyIds.length >= 3 ? 'gli altri restano insieme' : 'gli altri due restano insieme'}${alliance.leaderId ? `, guida ${world.parties.find(item => item.id === alliance.leaderId)?.label ?? ''}` : ''}; rapporti più freddi e un rancore che durerà (simulazione).` : 'Esci dall’accordo: più autonomia, meno voti in comune.', tone: 'bad' });
  return world;
}
// A coalition left with two forces is an intesa again (unless it is a pole built for the vote): the kind and the name follow, the leadership stays with the largest.
function settleKind(world, alliance) {
  if (alliance.partyIds.length >= 3 || alliance.electoral || alliance.kind !== 'coalizione') return;
  alliance.kind = 'intesa';
  if (LED.test(alliance.label ?? '')) alliance.label = `${Array.isArray(alliance.coalitions) ? 'Alleanza' : 'Intesa'} ${alliance.partyIds.map(id => world.parties.find(item => item.id === id)?.label ?? id).join(' – ')}`;
}

// What keeping or breaking a commitment of an accord does between the two forces: their ties move, a betrayal leaves a grudge (which the later coalitions, electoral and of Government,
// weigh: affinity, odds of an intesa), and the relation of the player's party with the other follows. outcome: mantenuto | rinviato | tradito; weight 1–3.
export function recordAccordOutcome(input, args, date) {
  if (!input || !args.fromPartyId || !args.toPartyId || args.fromPartyId === args.toPartyId) return input;
  const world = copy(input);
  if (!world.parties.some(item => item.id === args.fromPartyId) || !world.parties.some(item => item.id === args.toPartyId)) return input;
  applyAccordOutcome(world, args, date);
  return world;
}
function applyAccordOutcome(world, { fromPartyId, toPartyId, outcome, weight = 1, text = null }, date) {
  const key = tieKey(fromPartyId, toPartyId);
  const delta = outcome === 'mantenuto' ? 2 * weight : outcome === 'rinviato' ? -1 - weight : -(6 + 3 * weight);
  world.ties[key] = round1(clamp((world.ties[key] ?? 0) + delta, -100, 100));
  if (outcome === 'tradito') { world.grudges ??= {}; world.grudges[key] = Math.max(world.grudges[key] ?? 0, 20 + 10 * weight); }
  const player = playerParty(world);
  const other = player?.id === fromPartyId ? toPartyId : player?.id === toPartyId ? fromPartyId : null;
  const party = other ? world.parties.find(item => item.id === other) : null;
  if (party) party.playerRelation = round1(clamp(party.playerRelation + delta, -100, 100));
  const ally = world.parties.find(item => item.id === toPartyId);
  if (outcome !== 'rinviato' && text) logEvent(world, date, { kind: outcome === 'tradito' ? 'rottura' : 'alleanza', icon: outcome === 'tradito' ? 'unlink' : 'link', scope: 'nazionale', title: `${outcome === 'tradito' ? 'Impegno di governo tradito' : 'Impegno di governo mantenuto'}${ally ? ` con ${ally.label}` : ''}`, body: text, tone: outcome === 'tradito' ? 'bad' : 'good' });
}
// At the general election the terms the player's party obtained entering a coalition are read against what really happened: the veto (the target is not in the coalition), the leadership
// (the party leads it), the programme (the area is on the agenda of the leader), the candidacies (more districts than its weight gives). quotas: { [partyId]: { base, boosted } } of the Camera.
// Kept or betrayed, the ties between the forces, the cohesion of the alliance and the grudges move.
export function settleElectoralTerms(input, { coalitions = [], quotas = {}, date, election = null }) {
  const world = copy(input);
  const settled = [];
  // with the vote known, only its own commitments (and the old ones written without an election) are checked here: those of a municipal or regional vote wait for theirs (settleDueTerms)
  const ofThisVote = term => !election || !term.electionId || term.electionId === election.id;
  for (const alliance of world.alliances.filter(item => item.status !== 'merged' && (item.terms ?? []).some(term => term.status === 'aperto' && ofThisVote(term)))) {
    for (const term of alliance.terms.filter(item => item.status === 'aperto' && ofThisVote(item))) {
      const coalition = coalitions.find(item => item.partyIds.includes(term.partyId));
      let outcome = 'decaduto', evidence = {};
      if (coalition) {
        if (term.kind === 'veto') { outcome = coalition.partyIds.includes(term.target) ? 'tradito' : 'mantenuto'; evidence = { target: term.target }; }
        else if (term.kind === 'guida') { outcome = coalition.leaderId === term.partyId ? 'mantenuto' : 'tradito'; evidence = { leaderId: coalition.leaderId }; }
        else if (term.kind === 'programma') { const leader = world.parties.find(item => item.id === coalition.leaderId); outcome = leader?.id === term.partyId || leader?.agenda?.includes(term.area) ? 'mantenuto' : 'tradito'; evidence = { leaderId: leader?.id ?? null, agenda: leader?.agenda ?? [] }; }
        else if (term.kind === 'punto-comune') { outcome = coalition.partyIds.length > 1 && coalition.partyIds.includes(term.partyId) ? 'mantenuto' : 'tradito'; evidence = { theme: term.theme }; }
        else if (term.kind === 'incarico') { outcome = coalition.partyIds.includes(term.partyId) && coalition.partyIds.length > 1 ? 'nomina-attesa' : 'tradito'; evidence = { office: term.office, portfolio: OFFICE_PORTFOLIO[term.office] ?? null, since: date, scope: 'nazionale' }; }
        else if (term.kind === 'collegi') { const q = quotas[term.partyId]; outcome = q && q.boosted > q.base ? 'mantenuto' : 'tradito'; evidence = q ?? {}; }
        else if (term.kind === 'coordinamento') { outcome = coalition.partyIds.length > 1 && coalition.partyIds.includes(term.partyId) ? 'mantenuto' : 'tradito'; evidence = { members: coalition.partyIds }; }
      }
      term.status = outcome; term.closedAt = date; term.evidence = evidence;
      if (!coalition) { settled.push({ term, outcome, allianceId: alliance.id, withPartyIds: [] }); continue; }
      if (outcome === 'nomina-attesa') { alliance.history = [...(alliance.history ?? []), { date, text: `${alliance.label}: «${term.text}» attende la nomina del nuovo Governo.` }].slice(-12); continue; }
      const promisor = coalition.leaderId !== term.partyId ? coalition.leaderId : coalition.partyIds.find(id => id !== term.partyId);
      alliance.cohesion = clamp(alliance.cohesion + (outcome === 'mantenuto' ? 3 : -8), 0, 100);
      const text = `${alliance.label}: ${outcome === 'mantenuto' ? 'mantenuto' : 'non rispettato'} l’impegno elettorale «${term.text}».`;
      if (promisor) applyAccordOutcome(world, { fromPartyId: promisor, toPartyId: term.partyId, outcome, weight: 2, text }, date);
      settled.push({ term, outcome, allianceId: alliance.id, promisorId: promisor ?? null, withPartyIds: coalition.partyIds.filter(id => id !== term.partyId), text });
    }
  }
  return { world, settled };
}

// Polls and allies shape the opening of a campaign.
// region: the region of a race that is not the one of the player (a regional, provincial or municipal race elsewhere reads the polls of that region).
export const COORDINATION_BOOST = 1.25;
export function campaignPollBonus(world, electionType, stats = {}, relations = [], { region = null } = {}) {
  if (!world) return { bonus: 0, share: null, allies: 0 };
  const player = playerParty(world);
  const boosts = personalBoosts(stats, relations);
  if (!player) {
    const approval = latestPoll(world)?.personal?.approval ?? 50;
    return { bonus: round2(clamp((approval - 50) * 0.05, -2, 2)), share: null, allies: 0 };
  }
  const elsewhere = region && region !== world.place.region;
  const shares = elsewhere && ['comunale', 'regionale'].includes(electionType) ? regionalShares(world, region) : electionType === 'comunale' ? localShares(world, boosts.regional, boosts.local) : electionType === 'regionale' ? regionalShares(world, world.place.region, boosts.regional) : nationalShares(world);
  const share = shares.find(row => row.partyId === player.id)?.share ?? 0;
  const alliance = allianceOf(world, player.id);
  const allies = alliance ? alliance.partyIds.filter(id => id !== player.id).reduce((sum, id) => sum + (shares.find(row => row.partyId === id)?.share ?? 0), 0) : 0;
  // `partyTerm` is what the weight of the party in the polls gives, `alliesTerm` what its allies add: a campaign that already starts from the weight of the party (an anchor in the polls, the pull of the party
  // on its candidate) takes only the second (store.startCampaign), so that the same weight is not counted twice.
  // a campaign coordinated with the allies for a vote of this kind (an open «coordinamento» term of the alliance) makes their votes count a quarter more
  const coordinated = Boolean(alliance && (alliance.terms ?? []).some(term => term.kind === 'coordinamento' && term.status === 'aperto' && (!term.electionType || String(term.electionType).slice(0, 6) === String(electionType).slice(0, 6) || (term.electionType === 'politiche' && electionType === 'politica'))));
  const partyTerm = (share - 6) * 0.2, alliesTerm = allies * 0.08 * (coordinated ? COORDINATION_BOOST : 1);
  return { bonus: round2(clamp(partyTerm + alliesTerm, -2, 4)), share: round1(share), allies: round1(allies), partyTerm: round2(partyTerm), alliesTerm: round2(alliesTerm), coordinated };
}
export { STRATEGIES };

// ---------- the player's party in the political world: split, merger, new name ----------
// A group leaves the player's party: a share of its consensus goes with it. The new force is a simulated one (a splinter
// of the world) or, when the player follows it, the player's own party (the caller then attaches it with setPlayerParty).
export function splitPlayerForce(input, { id, label, abbreviation = null, fraction, date, asPlayer = false }) {
  const world = copy(input);
  const parent = world.parties.find(item => item.id === world.playerPartyId) ?? world.parties.find(item => item.isPlayer);
  if (!parent || world.parties.some(item => item.id === id)) return world;
  const share = round2(Math.max(0.2, parent.baseline * clamp(fraction, 0.03, 0.6)));
  parent.baseline = round2(Math.max(0.3, parent.baseline - share * 0.9));
  parent.anchor = round2(Math.max(0.3, parent.anchor - share * 0.7));
  parent.cohesion = clamp((parent.cohesion ?? 60) + 6, 0, 100);
  const direction = Number.isFinite(parent.axis) ? (Math.sign(parent.axis) || (draw(world) < 0.5 ? -1 : 1)) : 1;
  const force = addParty(world, { id, label, abbreviation, baseline: share, refSource: asPlayer ? 'user' : 'simulation', origin: asPlayer ? 'player' : 'evoluzione', axis: clamp((parent.axis ?? 0) + (asPlayer ? 0 : direction), -3, 3), strategy: 'opposizione', parentId: parent.id, presence: presenceFor(PRESENCE.EMERGING, world.week) }, world.week);
  force.parentId = parent.id;
  force.visibility = 45;
  for (const other of world.parties) if (other !== force) world.ties[tieKey(force.id, other.id)] = other === parent ? -35 : initialTie(world, force, other);
  addEffect(world, { partyId: parent.id, delta: -round2(share * 0.25), remaining: 8, cause: 'scissione', label: 'Scissione nel partito', unscaled: true });
  logEvent(world, date, { kind: 'scissione', icon: 'unlink', scope: 'nazionale', title: `Scissione in ${parent.label}`, body: `${label} lascia ${parent.label} con una parte del consenso (${share.toLocaleString('it-IT')} punti nello scenario). Nessun dirigente reale è coinvolto: è un’evoluzione simulata della tua partita.`, tone: 'neutral', partyId: parent.id });
  return world;
}
// Another force joins the player's party (the same fusion the world makes between simulated forces).
export function mergeIntoPlayerForce(input, { forceId, label = null, abbreviation = null, color = null, date }) {
  const world = copy(input);
  const absorber = world.parties.find(item => item.id === world.playerPartyId) ?? world.parties.find(item => item.isPlayer);
  const absorbed = world.parties.find(item => item.id === forceId && item.active && item !== absorber);
  if (!absorber || !absorbed) return world;
  merge(world, absorber, absorbed, date);
  absorber.cohesion = clamp((absorber.cohesion ?? 60) - 6, 0, 100);
  if (label) absorber.label = label;
  if (abbreviation) absorber.abbreviation = abbreviation;
  if (color && /^#[\da-f]{6}$/i.test(color)) { absorber.brandColor = color; absorber.color = readableOnDark(color); }
  addEffect(world, { partyId: absorber.id, delta: round2(Math.min(1.2, absorbed.baseline * 0.12)), remaining: 12, cause: 'fusione', label: 'Fusione tra partiti', unscaled: true });
  return world;
}
// The programme of the player's party is the agenda the polls' segments and the campaigns read for its force (the other forces draw theirs from their camp).
export function setPlayerAgenda(input, areas = []) {
  const world = copy(input);
  const force = world.parties.find(item => item.id === world.playerPartyId) ?? world.parties.find(item => item.isPlayer);
  const chosen = [...new Set(areas)].filter(id => AREA_BY_ID[id]).slice(0, 4);
  if (!force || !chosen.length) return world;
  force.agenda = chosen;
  force.agendaSince = world.week;
  return world;
}
// A new name: a shock on the polls now (people do not recognise it), a slow renewal later.
export function renamePlayerForce(input, { label, abbreviation = null, shock = 0.45, renewal = 0.35, date }) {
  const world = copy(input);
  const force = world.parties.find(item => item.id === world.playerPartyId) ?? world.parties.find(item => item.isPlayer);
  if (!force) return world;
  const previous = force.label;
  force.label = label;
  if (abbreviation) force.abbreviation = abbreviation;
  addEffect(world, { partyId: force.id, delta: -round2(0.8 * shock), remaining: 10, cause: 'cambio-nome', label: 'Cambio di nome', unscaled: true });
  addEffect(world, { partyId: force.id, delta: round2(0.35 * renewal), remaining: 26, cause: 'cambio-nome-rilancio', label: 'Rilancio del nuovo nome', unscaled: true });
  logEvent(world, date, { kind: 'identita', icon: 'spark', scope: 'nazionale', title: `${previous} diventa ${label}`, body: 'Il partito cambia nome e simbolo: nello scenario gli elettori impiegano un po’ a riconoscerlo.', tone: 'neutral', partyId: force.id });
  return world;
}
// The forces close enough to the player's party to talk about a merger: friendly ties, near on the left-right axis,
// not far apart in size (the player's own force and the ones outside the polls are left out).
export function mergeCandidates(input, { minTie = 25, maxAxisGap = 1.6 } = {}) {
  const own = input?.parties?.find(item => item.isPlayer);
  if (!own || own.active === false) return [];
  return input.parties.filter(item => item.active && !item.isPlayer && isSurveyed(item) && !item.mergedInto)
    .map(item => ({ id: item.id, label: item.label, share: round1(item.baseline), tie: Math.round(input.ties?.[tieKey(own.id, item.id)] ?? 0), axisGap: Math.abs((own.axis ?? 0) - (item.axis ?? 0)), real: item.refSource === 'real' }))
    .filter(item => item.tie >= minTie && item.axisGap <= maxAxisGap && item.share >= Math.max(0.5, own.baseline * 0.3) && item.share <= own.baseline * 1.8 + 1)
    .sort((a, b) => b.tie - a.tie).slice(0, 4);
}

// What the page of the requests shows: sent, received (waiting ones first, the old ones expire after four weeks) and the history.
export function requestsView(world, date) {
  const rows = (world?.requests ?? []).map(item => item.status === 'in-attesa' && date && item.date < addDays(date, -28) ? { ...item, status: 'scaduta' } : item);
  return { sent: rows.filter(item => item.direction === 'inviata'), received: rows.filter(item => item.direction === 'ricevuta'), waiting: rows.filter(item => item.direction === 'ricevuta' && item.status === 'in-attesa'), history: rows.filter(item => item.status !== 'in-attesa') };
}
