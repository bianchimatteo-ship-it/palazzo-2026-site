// POLITICANDO 2026 — PARTITO CONTRO PARTITO: the deterministic engine of a duel. PURE: no clock, no network, no storage. The same (seed, decisions) always give the same world, in the browser tests,
// in Node and in the Worker, which is the only place that RESOLVES a week for real. It reads the weekly activities of the single-player catalog (duel/catalog.generated.js: same costs, effects, risks and
// weekly limits) and the same seat-allocation method as election-engine.js (D'Hondt, with the majority bonus), checked against it by scripts/check-duel-engine.mjs.
import { DUEL_CATALOG } from './catalog.generated.js';
import { DUEL_BASELINE } from './baseline.generated.js';
import { DUEL_PARTY_CATALOG, DUEL_PARTY_SOURCE } from './party-catalog.generated.js';
import { ENDLESS, ENDLESS_CRITERIA, endlessCloseWeek, endlessEvent, endlessFinances, endlessOpenWeek, endlessView, isEndless, endlessHabits, endlessFade, memberGrowth, openEndless, tiredEffects, tiredness, usualOf } from './duel-endless.js';
import { LOGO_SECONDARY_PALETTE, LOGO_SHAPES, LOGO_SYMBOLS } from '../src/ui/party-logo.js';
import {
  AI_LEVELS, AREAS, ASYNC_HOURS, EXPERTISE_MAX, LISTS_WEEKS, TARGET_LABELS, BASE_WEEKLY_INCOME, CONFIG_VERSION, CORSA, PARTITO, CORSA_DURATIONS, objectiveFor, DEAL_LIMITS, FORMATS, GAMES, LIVE_SECONDS, LIVE_WEEKS, DEAL_TYPES, DURATIONS, EVENTS, MODES, OBJECTIVES, PROFILES, REFORMS, SCENARIOS, STAFF, STAFF_COST, STAFF_FREE, THEMES, TIEBREAKS, TIMEOUT_RULES, TURN_HOURS, WEEKLY_AP, GOVT_LIMITS, GOVT_PHASES, BILLS, BILL_RULES
} from './duel-rules.js';

// the logo of a party of one's own, built with the shapes, symbols and second colours of the career (src/ui/party-logo.js, the same module): only a look, no effect on any number
// the lengths of the career (ui/career-wizard.js): the form of the Multiplayer and this check read the same numbers
export const PARTY_LIMITS = Object.freeze({ name: 60, abbreviation: 8, description: 240, firstName: 40, lastName: 50 });
const cleanLogo = raw => raw && LOGO_SHAPES[raw.shape] && LOGO_SYMBOLS[raw.symbol] ? { shape: raw.shape, symbol: raw.symbol, secondary: LOGO_SECONDARY_PALETTE.includes(raw.secondary) ? raw.secondary : LOGO_SECONDARY_PALETTE[0], ...(typeof raw.image === 'string' && /^[a-f0-9]{32}$/.test(raw.image) ? { image: raw.image } : {}) } : null;   // `image`: the name of an uploaded picture (worker-mp-logos.js), always beside the drawn logo
// the parties and movements of the archive that can be chosen (P3-MP-4), by id
const PARTY_CATALOG = new Map(DUEL_PARTY_CATALOG.map(item => [item.id, item]));
export const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
export const r1 = value => Math.round(value * 10) / 10;
const r2 = value => Math.round(value * 100) / 100;
export const CATALOG = Object.freeze(Object.fromEntries(DUEL_CATALOG.map(item => [item.id, item])));
export const SEATS = Object.freeze(['A', 'B']);
export const other = seat => seat === 'A' ? 'B' : 'A';
export const jsonClone = value => JSON.parse(JSON.stringify(value));

// ---------- seeded randomness ----------
function hash32(text) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}
const mulberry32 = a => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const rngFor = (seed, ...tags) => mulberry32(hash32(`${seed}|${tags.join('|')}`));
const gauss = rand => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
export const stableHash = value => hash32(JSON.stringify(value)).toString(16).padStart(8, '0');

const FIRST = ['Marco', 'Giulia', 'Luca', 'Elena', 'Paolo', 'Sara', 'Andrea', 'Chiara', 'Matteo', 'Francesca', 'Davide', 'Valentina', 'Stefano', 'Marta', 'Giorgio', 'Anna', 'Riccardo', 'Silvia', 'Fabio', 'Laura'];
const LAST = ['Rinaldi', 'Moretti', 'Bellini', 'Ferraro', 'Colombo', 'Greco', 'Marini', 'Longo', 'Gallo', 'Costa', 'Fontana', 'Barbieri', 'Rizzo', 'Leone', 'Sala', 'Vitale', 'Orlando', 'Caputo', 'De Angelis', 'Pellegrini'];
const personName = rand => `${FIRST[Math.floor(rand() * FIRST.length)]} ${LAST[Math.floor(rand() * LAST.length)]}`;

// ---------- configuration ----------
export function normalizeConfig(raw = {}) {
  const errors = [];
  // Multiplayer 2.0: a configuration that names a game or a format is of the second version; without them it is a match of the first one (turns, one shared world) and nothing below changes for it.
  const second = raw.v === CONFIG_VERSION || raw.game !== undefined || raw.format !== undefined;
  const game = second ? (GAMES[raw.game] ? raw.game : null) : null;
  const format = second ? (FORMATS[raw.format] ? raw.format : null) : null;
  if (second && !game) errors.push('Modalità di gioco non valida.');
  if (second && !format) errors.push('Formato di partita non valido.');
  // the second version always plays «first to the objective»: the comparison at the deadline is the fallback of that same race, never a different game
  const canonical = second && game === 'partito' && raw.scenario === undefined;
  const input = second ? { ...raw, mode: 'race', ...(game === 'corsa' ? CORSA : canonical ? PARTITO : {}), ...(format === 'live' ? { weeks: LIVE_WEEKS[game] ?? 6 } : {}) } : raw;
  const scenario = SCENARIOS[input.scenario] ? input.scenario : null;
  if (!scenario) errors.push('Scenario non valido.');
  // the objective of a NEW match (second version) is the server's decision from game and scenario: whatever the client sent is ignored; a first-version match keeps the objective it asked for
  const objective = second ? (canonical ? PARTITO.objective : scenario ? objectiveFor(game, scenario) : null) : (OBJECTIVES[input.objective] ? input.objective : null);
  if (!objective) errors.push(second ? 'Obiettivo non determinabile per questo livello elettorale.' : 'Obiettivo non valido.');
  else if (scenario && !OBJECTIVES[objective].scenarios.includes(scenario)) errors.push('Questo obiettivo non è disponibile per il livello elettorale scelto.');
  const mode = MODES[input.mode] ? input.mode : null;
  if (!mode) errors.push('Modalità non valida.');
  const allowed = game === 'corsa' ? CORSA_DURATIONS : DURATIONS;
  // «Illimitata» is one of the lengths of an asynchronous match of the second version (weeks: 0): the same game without a last week (duel-endless.js). A live session keeps its fixed length.
  const endless = Boolean(second) && input.weeks !== null && input.weeks !== '' && Number(input.weeks) === ENDLESS.weeks;
  if (endless && format !== 'async') errors.push('La durata illimitata vale per le partite asincrone: una sessione in diretta ha sempre una fine.');
  const weeks = endless ? ENDLESS.weeks : allowed.includes(Number(input.weeks)) ? Number(input.weeks) : null;
  if (weeks === null) errors.push(`La durata deve essere una tra ${allowed.join(', ')} settimane.`);
  const turnHours = TURN_HOURS.includes(Number(input.turnHours)) ? Number(input.turnHours) : 48;
  const timeout = TIMEOUT_RULES[input.timeout] ? input.timeout : 'forfeit';
  const reform = objective === 'riforma' ? (REFORMS.find(item => item.id === input.reform)?.id ?? REFORMS[0].id) : null;
  const aiLevel = AI_LEVELS[input.aiLevel] ? input.aiLevel : 'medio';
  const config = { scenario, objective, mode, weeks, turnHours, timeout, reform, aiLevel, ...(endless ? { endless: true } : {}), rules: { rewards: false, ranked: false } };
  if (second) {
    // how the two careers are settled: independent «tracks» (every player has his own world and advances alone) or, for a live Partito contro partito, one shared world with a short clock
    const tracks = format === 'async' || game === 'corsa';
    Object.assign(config, {
      v: CONFIG_VERSION, game, format, resolution: tracks ? 'tracks' : 'shared', pace: format === 'async' ? 'free' : tracks ? 'lockstep' : 'turns',
      ...(format === 'async' ? { clock: 'turn' } : {}),
      asyncHours: format === 'async' ? (ASYNC_HOURS.includes(Number(input.asyncHours)) ? Number(input.asyncHours) : 72) : null,
      liveSeconds: format === 'live' ? (LIVE_SECONDS.includes(Number(input.liveSeconds)) ? Number(input.liveSeconds) : 90) : null,
      place: cleanPlace(input.place)
    });
  }
  return { ok: errors.length === 0, errors, config };
}
// The rules of a match that is being CREATED now (invitation, challenge, open match, quick match, training, tournament, rematch). In the second version nobody chooses a scenario, a town or a goal: whatever a
// client sends for them (an old page still open, a request written by hand) is dropped, and the server gives both players its own. Matches already stored are never passed through here.
export function newMatchConfig(raw = {}) {
  if (!(raw?.v === CONFIG_VERSION || raw?.game !== undefined || raw?.format !== undefined)) return normalizeConfig(raw ?? {});
  const { scenario, objective, place, reform, ...rest } = raw;
  const checked = normalizeConfig(rest);
  // a clock nobody offers is a mistake of the request, not something to correct in silence
  const wrong = rest.format === 'async' && rest.asyncHours != null && !ASYNC_HOURS.includes(Number(rest.asyncHours)) ? `Il tempo massimo per turno deve essere uno tra ${ASYNC_HOURS.map(hours => hours / 24).join(', ')} giorni.`
    : rest.format === 'live' && rest.liveSeconds != null && !LIVE_SECONDS.includes(Number(rest.liveSeconds)) ? `L’orologio del turno deve essere uno tra ${LIVE_SECONDS.join(', ')} secondi.` : null;
  return wrong ? { ...checked, ok: false, errors: [...checked.errors, wrong] } : checked;
}
// The town the match starts from: a LABEL of the scenario (the numbers of a scenario are the same for everybody, so that the size of a town can never be an advantage).
const cleanPlace = raw => {
  const name = cleanText(raw?.name, 48);
  if (!name) return null;
  return { name, province: cleanText(raw?.province, 4).toUpperCase().replace(/[^A-Z]/g, '') || null, region: cleanText(raw?.region, 32) || null, code: /^\d{6}$/.test(String(raw?.code ?? '')) ? String(raw.code) : null };
};
export const electionWeekOf = config => isEndless(config) ? ENDLESS.term : OBJECTIVES[config.objective].phase === 'poll' ? null : OBJECTIVES[config.objective].phase === 'election' ? config.weeks : Math.max(3, Math.round(config.weeks * 0.5));

// ---------- setup of a party ----------
const cleanText = (value, max, fallback = '') => String(value ?? fallback).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
// A party of the player must not be confused with one of the established parties of the poll (same name, same mark: accents, case, punctuation and spaces do not count).
const fold = text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+]/g, '');
// Two parties of the same match told apart (the opponent, another entrant of a tournament, a queue candidate): the same id of the archive or of the field, the same name or the same mark.
// Only the two parties are compared: an established party chosen by one player is not a clash with the field it leaves (partyClash would always find it there).
export function partiesClash(mine, theirs) {
  if (!mine || !theirs) return false;
  if ((mine.catalogId && mine.catalogId === theirs.catalogId) || (mine.baselineId && mine.baselineId === theirs.baselineId)) return true;
  return (fold(mine.name) && fold(mine.name) === fold(theirs.name)) || (fold(mine.abbr) && fold(mine.abbr) === fold(theirs.abbr));
}
export function partyClash(name, abbr, others = []) {
  for (const item of [...DUEL_BASELINE.parties, ...others]) {
    if (fold(name) && fold(name) === fold(item.name)) return { field: 'nome', party: item.name };
    if (fold(abbr) && fold(abbr) === fold(item.abbr)) return { field: 'sigla', party: item.name };
  }
  return null;
}
// The positions of a party (the career's four: economia, welfare, ambiente, europa; 1 = left / 5 = right of the axis, 3 = centre): identity shown in the summary and to the rival, with no effect on the numbers.
export const POSITION_KEYS = Object.freeze(['economia', 'welfare', 'ambiente', 'europa']);
const cleanPositions = raw => Object.fromEntries(POSITION_KEYS.map(key => { const value = Math.round(Number(raw?.[key])); return [key, value >= 1 && value <= 5 ? value : 3]; }));
// The general orientation of a party made by the player (the same list of the career): a label of its identity, no effect on the numbers.
export const ORIENTATIONS = Object.freeze(['Centrismo civico', 'Progressista', 'Conservatore', 'Liberale', 'Socialdemocratico', 'Ecologista', 'Popolare', 'Autonomista', 'Altro']);
// `second`: the player of a NEW (second-version) match: three or four priorities and the four positions of the career. A first-version match keeps exactly three priorities and no positions: nothing changes for it.
export function normalizePlayer(raw = {}, fallbackName = 'Giocatore', { second = false } = {}) {
  const errors = [];
  // an ESTABLISHED party of the game can be chosen: its name, mark and colour are the real ones; its strength is NOT (every party of a match starts as a challenger with the same numbers, so that nobody
  // starts ahead because of the party he picked). The same party leaves the field of the established parties of that match.
  // a party or movement of the archive (P3-MP-4) is accepted by its stable id only, and its identity is rebuilt from the server's own copy (duel/party-catalog.generated.js): a name
  // typed by hand never passes for a registered party. Same numbers as any other party: choosing a real one gives no advantage. A record that IS an established party plays as it.
  const catalogId = typeof raw.party?.catalogId === 'string' ? raw.party.catalogId : null;
  const catalog = catalogId ? PARTY_CATALOG.get(catalogId) ?? null : null;
  if (catalogId && !catalog) errors.push('Il partito scelto non è nel registro dei partiti del gioco: cercalo di nuovo nel catalogo o crea un partito tuo.');
  const existing = DUEL_BASELINE.parties.find(item => item.id === (catalog?.baselineId ?? raw.party?.baselineId)) ?? null;
  const name = catalog && !existing ? catalog.name : existing ? existing.name : cleanText(raw.party?.name, PARTY_LIMITS.name);
  if (name.length < 3) errors.push('Il nome del partito deve avere almeno 3 caratteri.');
  const abbr = catalog && !existing ? catalog.abbr : existing ? existing.abbr : cleanText(raw.party?.abbr, PARTY_LIMITS.abbreviation).toUpperCase().replace(/[^A-Z0-9+]/g, '') || name.slice(0, 3).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const color = catalog && !existing ? catalog.color : existing ? existing.color : /^#[0-9a-fA-F]{6}$/.test(raw.party?.color ?? '') ? raw.party.color : '#2e6b3a';
  const profile = PROFILES[raw.profile] ? raw.profile : 'organizzatore';
  const maxPriorities = second ? 4 : 3;
  const priorities = [...new Set((Array.isArray(raw.priorities) ? raw.priorities : []).filter(item => THEMES[item]))].slice(0, maxPriorities);
  if (second ? priorities.length < 3 : priorities.length !== 3) errors.push(second ? 'Il programma deve avere tre o quattro priorità diverse.' : 'Il programma deve avere tre priorità diverse.');
  const clash = existing || catalog ? null : partyClash(name, abbr);
  if (clash) errors.push(`${clash.field === 'nome' ? 'Il nome' : 'La sigla'} «${clash.field === 'nome' ? name : abbr}» è già di un partito del quadro politico (${clash.party}): scegline uno diverso, così nessuno li confonde.`);
  const staff = [...new Set((Array.isArray(raw.staff) ? raw.staff : []).filter(item => STAFF[item]))].slice(0, STAFF_FREE);
  const lean = existing ? existing.lean : catalog ? catalog.lean : Math.max(-1, Math.min(1, Number(raw.lean) || 0));
  const leader = { firstName: cleanText(raw.leader?.firstName, PARTY_LIMITS.firstName, fallbackName), lastName: cleanText(raw.leader?.lastName, PARTY_LIMITS.lastName), gender: ['uomo', 'donna'].includes(raw.leader?.gender) ? raw.leader.gender : 'donna', avatar: null };
  if (!leader.firstName) errors.push('Serve il nome del leader.');
  try { const text = JSON.stringify(raw.leader?.avatar ?? null); if (text.length <= 4000) leader.avatar = JSON.parse(text); } catch { /* no avatar */ }
  return { ok: errors.length === 0, errors, player: { party: { name, abbr, color, ...(!existing && !catalog && cleanLogo(raw.party?.logo) ? { logo: cleanLogo(raw.party.logo) } : {}), ...(existing ? { baselineId: existing.id } : {}), ...(catalog ? { catalogId: catalog.id, source: DUEL_PARTY_SOURCE, snapshot: { name: catalog.name, abbr: catalog.abbr, color: catalog.color, kind: catalog.kind, position: catalog.position } } : {}) , ...(second && cleanText(raw.party?.description, PARTY_LIMITS.description) ? { description: cleanText(raw.party.description, PARTY_LIMITS.description) } : {}), ...(second && !existing && !catalog && ORIENTATIONS.includes(raw.party?.orientation) ? { orientation: raw.party.orientation } : {}) }, leader, profile, priorities, staff, lean, ...(second ? { positions: cleanPositions(raw.positions) } : {}) } };
}

function allocateSeats(total, weights) {
  const raw = weights.map(weight => total * weight);
  const base = raw.map(value => Math.max(1, Math.floor(value)));
  let left = total - base.reduce((a, b) => a + b, 0);
  const order = raw.map((value, index) => ({ index, rest: value - Math.floor(value) })).sort((a, b) => b.rest - a.rest || a.index - b.index);
  for (let i = 0; left > 0; i = (i + 1) % order.length, left--) base[order[i].index]++;
  for (let i = order.length - 1; left < 0; i = (i - 1 + order.length) % order.length) if (base[order[i].index] > 1) { base[order[i].index]--; left++; }
  return base;
}

const profileOf = party => PROFILES[party.profile] ?? PROFILES.organizzatore;
const staffQuality = (party, role) => party.staff?.[role]?.quality ?? 0;
const staffMult = (party, role, key) => { const base = STAFF[role]?.effect?.[key]; return base && party.staff?.[role] ? 1 + (base - 1) * party.staff[role].quality : 1; };
export function staffCandidates(world, seat, role) {
  const rand = rngFor(world.seed, 'staff', seat, role, world.week >= 1 ? Math.floor((world.week - 1) / 4) : 0);
  return [0, 1, 2].map(index => ({ id: `s-${seat}-${role}-${Math.floor(((world.week ?? 1) - 1) / 4)}-${index}`, name: personName(rand), quality: r2(0.7 + rand() * 0.6), role }));
}
export function candidatePool(world, seat, tid) {
  const scenario = SCENARIOS[world.config.scenario];
  const term = world.endless ? world.endless.term : 1, rand = term > 1 ? rngFor(world.seed, 'cand', seat, tid, term) : rngFor(world.seed, 'cand', seat, tid);   // a new legislature brings new names (only in a match without a length)
  return [0, 1, 2].map(index => {
    const strength = Math.round(46 + rand() * 30);
    const type = ['locale', 'esperto', 'civico'][index];
    return { id: `c-${seat}-${tid}-${index}${term > 1 ? `-${term}` : ''}`, name: personName(rand), strength, type, cost: Math.round(Math.max(0, strength - 50) * 14 * scenario.scale) };
  });
}

// ---------- creation of a duel ----------
// Points between the strongest established party and each of the two challengers at the start (published in the rules: the objective «primo partito» is a real climb).
export const START_GAP = Object.freeze({ 0: 14, 6: 6.5, 12: 11, 20: 14 });
function startShare(flat, aiTotal, others, gap) {
  const leader = flat.reduce((best, item) => Math.max(best, item.weight), 0);
  let low = 4, high = 25;
  for (let i = 0; i < 40; i++) { const mid = (low + high) / 2; const lead = leader / aiTotal * (100 - 2 * mid - others); if (lead - mid > gap) low = mid; else high = mid; }
  return Math.round((low + high) / 2 * 100) / 100;
}
export function createDuel({ seed, config, players }) {
  const scenario = SCENARIOS[config.scenario];
  const seats = allocateSeats(scenario.seats, scenario.territories.map(item => item.weight));
  const territories = scenario.territories.map((item, index) => ({ ...item, seats: seats[index] }));
  // The two parties start as challengers: `startShare` fixes their share so that the gap from the strongest established party is the one declared for the duration (a short match starts from a tighter field:
  // there is no time to climb). The established parties keep the order of the real poll, flattened by `flatten` (local lists are more fragmented than the national ones).
  const OTHERS = 4;
  const taken = new Set(SEATS.map(seat => players[seat]?.party?.baselineId).filter(Boolean));
  const flat = DUEL_BASELINE.parties.filter(item => !taken.has(item.id)).map(item => ({ ...item, weight: item.share ** (scenario.flatten ?? 1) }));
  const aiTotal = flat.reduce((sum, item) => sum + item.weight, 0);
  const HUMAN = startShare(flat, aiTotal, OTHERS, (START_GAP[config.weeks] ?? 8) * (scenario.gapScale ?? 1));
  const ai = flat.map(({ weight, ...item }) => ({ ...item, share: r2(weight / aiTotal * (100 - 2 * HUMAN - OTHERS)), appeal: 45, appeal0: 45, closeTo: null }));
  const world = {
    v: 1, seed, config, week: 1, status: 'running', electionWeek: electionWeekOf(config), territories,
    parties: {}, ai, latent: {}, base: {}, poll: { history: [], national: {} }, events: [], deals: [], negotiations: [], election: null, govt: null, post: { attempts: {}, outcome: {} },
    log: [], reports: [], private: { A: {}, B: {} }, winner: null, baselineSource: DUEL_BASELINE.source
  };
  for (const seat of SEATS) world.parties[seat] = makeParty(world, seat, players[seat], scenario);
  // the share of every party in every territory: the same national figure for both human parties, but different strongholds (mirrored tilts)
  const tiltOf = (pid, tid) => { const rand = rngFor(seed, 'tilt', pid, tid); return rand() * 0.4 - 0.2; };
  const humanTilt = Object.fromEntries(territories.map(t => [t.id, rngFor(seed, 'human-tilt', t.id)() * 0.5 - 0.25]));
  const norm = sign => territories.reduce((sum, t) => sum + t.weight * (1 + sign * humanTilt[t.id]), 0);
  for (const t of territories) {
    const shares = { altri: OTHERS };
    shares.A = HUMAN * (1 + humanTilt[t.id]) / norm(1);
    shares.B = HUMAN * (1 - humanTilt[t.id]) / norm(-1);
    for (const party of ai) shares[party.id] = party.share * (1 + tiltOf(party.id, t.id));
    const sum = Object.values(shares).reduce((a, b) => a + b, 0);
    for (const key of Object.keys(shares)) shares[key] = r2(shares[key] / sum * 100);
    world.latent[t.id] = shares;
    world.base[t.id] = { ...shares };
  }
  if (isEndless(config)) openEndless(world); else world.events = scheduleEvents(world);
  const national = nationalShares(world);
  world.poll.national = publishPoll(world, national);
  world.poll.territorial = territorialPoll(world, 0);
  world.poll.history.push({ week: 0, shares: world.poll.national });
  world.log.push({ week: 0, kind: 'inizio', text: `Inizia la sfida: ${scenario.label}. Obiettivo: ${OBJECTIVES[config.objective].label}.` });
  return world;
}

function makeParty(world, seat, raw, scenario) {
  const rand = rngFor(world.seed, 'party', seat);
  const party = {
    seat, kind: raw.kind ?? 'human', name: raw.party.name, abbr: raw.party.abbr, color: raw.party.color, baselineId: raw.party.baselineId ?? null, catalogId: raw.party.catalogId ?? null, logo: raw.party.logo ?? null, leader: raw.leader, profile: raw.profile, priorities: raw.priorities, ...(raw.positions ? { positions: raw.positions } : {}), ...(raw.party.description ? { description: raw.party.description } : {}), ...(raw.party.orientation ? { orientation: raw.party.orientation } : {}),
    lean: r2(raw.lean ?? 0), level: raw.level ?? null,
    stats: { consensus: 40, popularity: 40, notoriety: 35, reputation: 50, influence: 30, experience: 30 },
    res: { funds: scenario.funds, treasury: scenario.treasury, capital: 6, prep: 10 },
    org: { members: scenario.members, members0: scenario.members, militants: Math.round(scenario.members * 0.12), militants0: Math.round(scenario.members * 0.12), sections: Math.max(1, world.territories.length), cohesion: 60, discipline: 55, communication: 40, conflicts: 20, fee: 40 },
    staff: {}, slate: {}, closeness: {}, network: 10, supportBonus: 0, heat: [], afflictions: [], uses: {}, missed: 0, extensionUsed: false, appeal0: 0
  };
  const profile = profileOf(party);
  if (profile.bonus.capital) party.res.capital = Math.round(party.res.capital * profile.bonus.capital);
  for (const role of raw.staff ?? []) party.staff[role] = { ...staffCandidates({ ...world, week: 1 }, seat, role)[0], role };
  for (const t of world.territories) { const pool = candidatePool(world, seat, t.id); party.slate[t.id] = pool.find(item => item.cost === 0) ?? pool[0]; }
  party.appeal0 = appealOf(party);
  void rand;
  return party;
}
const appealOf = party => 0.3 * party.stats.consensus + 0.3 * party.stats.popularity + 0.2 * party.stats.notoriety + 0.2 * party.stats.reputation;

// ---------- the public events of the weeks ----------
export function scheduleEvents(world) {
  const out = [];
  const pool = [...EVENTS];
  const rand = rngFor(world.seed, 'events');
  for (let week = 1; week <= world.config.weeks; week++) {
    const index = Math.floor(rand() * pool.length);
    const [event] = pool.splice(index, 1);
    if (!pool.length) pool.push(...EVENTS);
    const picks = [...world.territories].sort(() => rand() - 0.5).slice(0, Math.min(event.hit, world.territories.length)).map(item => item.id);
    out.push({ week, id: event.id, territories: picks });
  }
  return out;
}
export const eventOf = (world, week) => { if (world.endless) return world.events.find(entry => entry.week === week) ?? endlessEvent(world, week, rngFor); const item = world.events.find(entry => entry.week === week); return item ? { ...EVENTS.find(event => event.id === item.id), ...item } : null; };

// ---------- shares, polls, seats ----------
export function nationalShares(world, latent = world.latent) {
  const out = {};
  for (const t of world.territories) for (const [pid, share] of Object.entries(latent[t.id])) out[pid] = (out[pid] ?? 0) + t.weight * share;
  return Object.fromEntries(Object.entries(out).map(([pid, value]) => [pid, r2(value)]));
}
function publishPoll(world, national) {
  const rand = rngFor(world.seed, 'poll', world.week);
  const noisy = {};
  for (const [pid, value] of Object.entries(national)) noisy[pid] = Math.max(0.1, value + (pid === 'altri' ? 0 : gauss(rand) * 0.55));
  const sum = Object.values(noisy).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(noisy).map(([pid, value]) => [pid, r1(value / sum * 100)]));
}
// The published poll by territory (noisy like the national one): the only territorial figure a player or the AI ever sees.
export function territorialPoll(world, week = world.week) {
  const out = {};
  for (const t of world.territories) {
    const rand = rngFor(world.seed, 'tpoll', week, t.id);
    const noisy = {}; for (const [pid, value] of Object.entries(world.latent[t.id])) noisy[pid] = Math.max(0.1, value + (pid === 'altri' ? 0 : gauss(rand) * 1.1));
    const sum = Object.values(noisy).reduce((a, b) => a + b, 0);
    out[t.id] = Object.fromEntries(Object.entries(noisy).map(([pid, value]) => [pid, r1(value / sum * 100)]));
  }
  return out;
}
// The method of election-engine.js (allocateDHondt / allocateWithBonus), restated without the browser imports.
export function allocateDHondt(votes, seatCount, threshold = 0) {
  const total = Object.values(votes).reduce((a, b) => a + b, 0) || 1;
  const eligible = Object.entries(votes).filter(([, value]) => value / total * 100 >= threshold);
  const seats = Object.fromEntries(Object.keys(votes).map(key => [key, 0]));
  for (let i = 0; i < seatCount; i++) {
    let best = null;
    for (const [key, value] of eligible) { const quotient = value / (seats[key] + 1); if (!best || quotient > best.quotient + 1e-12 || (Math.abs(quotient - best.quotient) <= 1e-12 && key < best.key)) best = { key, quotient }; }
    if (best) seats[best.key]++;
  }
  return seats;
}
export function allocateWithBonus(votes, seatCount, winner, bonus, threshold = 0) {
  const reserved = Math.ceil(seatCount * bonus);
  const plain = allocateDHondt(votes, seatCount, threshold);
  const total = Object.values(votes).reduce((a, b) => a + b, 0) || 1;
  if (!winner || (votes[winner] ?? 0) / total * 100 < threshold || (plain[winner] ?? 0) >= reserved) return plain;
  const rest = { ...votes, [winner]: 0 };   // the threshold keeps counting on the whole of the votes, as in election-engine.js
  const others = allocateDHondt(rest, seatCount - reserved, threshold);
  return { ...Object.fromEntries(Object.keys(votes).map(key => [key, 0])), ...others, [winner]: reserved };
}
const contenders = world => ['A', 'B', ...world.ai.map(item => item.id)];
export function allocateAssembly(world, shares) {
  const scenario = SCENARIOS[world.config.scenario];
  const list = contenders(world);
  const national = {}; for (const pid of list) national[pid] = nationalShares(world, shares)[pid] ?? 0;
  if (scenario.bonus > 0) {
    const winner = Object.entries(national).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
    const useBonus = winner[1] >= scenario.bonusFrom;
    return allocateWithBonus(national, scenario.seats, useBonus ? winner[0] : null, scenario.bonus, scenario.threshold);
  }
  const natTotal = Object.values(national).reduce((a, b) => a + b, 0) || 1;
  const out = Object.fromEntries(list.map(pid => [pid, 0]));
  for (const t of world.territories) {
    const votes = {}; for (const pid of list) if (national[pid] / natTotal * 100 >= scenario.threshold) votes[pid] = shares[t.id][pid] ?? 0;
    const seats = allocateDHondt(votes, t.seats, 0);
    for (const [pid, count] of Object.entries(seats)) out[pid] = (out[pid] ?? 0) + count;
  }
  return out;
}
export const seatsOfPoll = world => { const poll = world.poll.national; const shares = {}; for (const t of world.territories) shares[t.id] = { ...poll, altri: poll.altri ?? 0 }; return allocateAssembly(world, shares); };

// ---------- applying the decisions of one party ----------
const scaleOf = world => SCENARIOS[world.config.scenario].scale;
export const meetsMinStats = (party, activity) => Object.entries(activity.minStats ?? {}).every(([stat, minimum]) => (party.stats[stat] ?? 0) >= minimum);
export const activityCost = (world, activity) => ({ ap: activity.cost.ap ?? 0, funds: Math.round((activity.cost.funds ?? 0) * scaleOf(world)), treasury: Math.round((activity.cost.treasury ?? 0) * scaleOf(world)), capital: activity.cost.capital ?? 0 });
// ---------- the activities that need somebody or something in front ----------
export const areaOf = (party, id) => party.areas?.[id] ?? 50;
export const expertiseOf = (party, theme) => party.expertise?.[theme] ?? 0;
// what can be picked as the target of an activity: an area of one's own party, a parliamentary group of the field, a subject of politics (null: the activity has no target)
export function activityTargets(world, seat, activity) {
  const party = world.parties[seat];
  if (activity.target === 'area') return Object.entries(AREAS).map(([id, label]) => ({ id, label, value: Math.round(areaOf(party, id)) }));
  if (activity.target === 'group') return world.ai.map(item => ({ id: item.id, label: item.name, value: r1(party.closeness[item.id] ?? 0) }));
  if (activity.target === 'theme') return Object.entries(THEMES).map(([id, label]) => ({ id, label, value: r1(expertiseOf(party, id)) }));
  return null;
}
// Who leads the Government now (null: nobody has the confidence of the assembly).
export const governingSeat = world => world.govt?.phase === 'formato' ? world.govt.formed?.seat ?? null : null;
// Why an activity cannot be done this week (null: it can). The conditions are those of the career, read from what a match really has.
export function activityBlock(world, seat, activity) {
  const party = world.parties[seat];
  if (activity.needs === 'staff' && !Object.keys(party.staff ?? {}).length) return 'Serve almeno un incarico coperto nel partito.';
  if ((activity.needs === 'election' || activity.needs === 'lists') && (!world.electionWeek || (world.election && !world.endless))) return 'Serve un’elezione in calendario: si è già votato.';
  if (['seats', 'opposition', 'government'].includes(activity.needs)) {
    const mine = world.election?.seats?.[seat] ?? 0, lead = governingSeat(world);
    if (activity.needs === 'government') { if (lead !== seat) return 'Serve la guida del Governo.'; }
    else if (!world.election) return 'Serve un gruppo in Parlamento: arriva con le elezioni politiche.';
    else if (!mine) return 'Alle ultime elezioni politiche non hai ottenuto seggi.';
    else if (activity.needs === 'opposition' && lead === null) return 'Serve un Governo in carica guidato da altri.';
    else if (activity.needs === 'opposition' && lead === seat) return 'Guidi tu il Governo: le domande le ricevi.';
  }
  if (activity.needs === 'lists' && world.electionWeek - world.week >= LISTS_WEEKS) return `Le liste si aprono ${LISTS_WEEKS} settimane prima del voto.`;
  if (activity.needs === 'controversy') {
    const history = world.poll.history, last = history.at(-1)?.shares?.[seat] ?? 0, before = history.at(-2)?.shares?.[seat] ?? last;
    const attacked = (party.afflictions ?? []).some(item => item.from !== seat && item.until >= world.week), slipped = party.setback !== undefined && world.week - party.setback <= 1;
    if (!(attacked || slipped || before - last >= 0.5)) return 'Serve una polemica da chiudere: un imprevisto della settimana scorsa, una campagna contro di te o sondaggi in netto calo.';
  }
  return null;
}
const respFor = (event, id) => event?.responses?.find(item => item.id === id) ?? null;
const costOfResponse = (world, response) => ({ ap: response.cost?.ap ?? 0, funds: 0, treasury: Math.round((response.cost?.treasury ?? 0) * scaleOf(world)), capital: response.cost?.capital ?? 0 });

const emptyDecisions = () => ({ activities: [], respond: null, focus: null, slate: {}, appoint: null, contrast: null, court: [], reform: false, govt: null, fee: null, program: null, bill: null });
export function normalizeDecisions(raw = {}) {
  const out = emptyDecisions();
  out.activities = (Array.isArray(raw.activities) ? raw.activities : []).slice(0, 12).map(item => ({ id: String(item?.id ?? item).slice(0, 40), ...(item?.target ? { target: String(item.target).slice(0, 40) } : {}) }));
  if (raw.respond && typeof raw.respond === 'object') out.respond = { eventId: String(raw.respond.eventId ?? '').slice(0, 40), responseId: String(raw.respond.responseId ?? '').slice(0, 40) };
  if (raw.focus && typeof raw.focus === 'object') out.focus = { territory: String(raw.focus.territory ?? '').slice(0, 40), theme: String(raw.focus.theme ?? '').slice(0, 20) };
  if (raw.slate && typeof raw.slate === 'object') for (const [tid, id] of Object.entries(raw.slate).slice(0, 12)) out.slate[String(tid).slice(0, 40)] = String(id).slice(0, 40);
  if (raw.appoint && typeof raw.appoint === 'object') out.appoint = { role: String(raw.appoint.role ?? '').slice(0, 20), candidateId: String(raw.appoint.candidateId ?? '').slice(0, 60) };
  if (raw.contrast && typeof raw.contrast === 'object') out.contrast = { territory: String(raw.contrast.territory ?? '').slice(0, 40) };
  out.court = [...new Set((Array.isArray(raw.court) ? raw.court : []).map(item => String(item).slice(0, 20)))].slice(0, 2);
  out.reform = raw.reform === true;
  if (raw.bill) out.bill = String(raw.bill).slice(0, 40);
  if (raw.govt && typeof raw.govt === 'object' && (raw.govt.program === true || raw.govt.nominate === true)) out.govt = { program: raw.govt.program === true, nominate: raw.govt.nominate === true };
  if (Array.isArray(raw.program)) out.program = [...new Set(raw.program.map(item => String(item).slice(0, 20)))].slice(0, 6);
  out.fee = Number.isFinite(Number(raw.fee)) && raw.fee !== null && raw.fee !== '' ? Math.round(Number(raw.fee)) : null;
  return out;
}

// ---------- what a player has already done this week ----------
// Every decision is applied the moment it is taken (applyNow): `party.done` keeps what the week already holds, so that the points left, the weekly limits and the close of the week all read the same record.
export const doneOf = (world, seat) => { const done = world.parties[seat].done; return done && done.week === world.week ? done : null; };
// the turns missed in a row if this week closes by the clock: a week in which the player acted is a week played, even without the last tap
export const missedNext = (world, seat) => doneOf(world, seat) ? 0 : (world.parties[seat].missed ?? 0) + 1;
export const apLeft = (world, seat) => WEEKLY_AP - (doneOf(world, seat)?.ap ?? 0);
export const usesDone = done => { const uses = {}; for (const item of done?.plan.activities ?? []) uses[item.id] = (uses[item.id] ?? 0) + 1; return uses; };

// The only function that decides whether a plan is legal. The server calls it before it stores a plan and again before it resolves; the interface calls it to show costs.
export function validateDecisions(world, seat, input) {
  const d = normalizeDecisions(input);
  const party = world.parties[seat];
  const errors = [];
  const done = doneOf(world, seat), before = done?.plan ?? null;
  const total = { ap: 0, funds: 0, treasury: 0, capital: 0 };
  const add = cost => { for (const key of Object.keys(total)) total[key] += cost[key] ?? 0; };
  const uses = usesDone(done);
  for (const item of d.activities) {
    const activity = CATALOG[item.id];
    if (!activity) { errors.push(`Attività sconosciuta: ${item.id}.`); continue; }
    uses[item.id] = (uses[item.id] ?? 0) + 1;
    for (const [stat, minimum] of Object.entries(activity.minStats ?? {})) if ((party.stats[stat] ?? 0) < minimum) errors.push(`«${activity.label}»: serve ${stat === 'notoriety' ? 'una notorietà' : stat} di almeno ${minimum} (ora ${Math.floor(party.stats[stat] ?? 0)}).`);
    const blocked = activityBlock(world, seat, activity), targets = activityTargets(world, seat, activity);
    if (blocked) errors.push(`«${activity.label}»: ${blocked}`);
    if (targets && !targets.some(entry => entry.id === item.target)) errors.push(`«${activity.label}»: scegli ${TARGET_LABELS[activity.target].toLowerCase()}.`);
    if (activity.weekly && uses[item.id] > activity.weekly) errors.push(`«${activity.label}»: già fatta ${activity.weekly} ${activity.weekly === 1 ? 'volta' : 'volte'} questa settimana.`);
    add(activityCost(world, activity));
  }
  const event = eventOf(world, world.week);
  if (d.respond && before?.respond) errors.push('Hai già risposto all’evento di questa settimana.');
  else if (d.respond) {
    const response = event && d.respond.eventId === event.id ? respFor(event, d.respond.responseId) : null;
    if (!response) errors.push('Risposta all’evento non valida per questa settimana.'); else add(costOfResponse(world, response));
  }
  if (d.focus) {
    if (d.focus.territory && !world.territories.some(item => item.id === d.focus.territory)) errors.push('Territorio di campagna non valido.');
    if (d.focus.theme && !THEMES[d.focus.theme]) errors.push('Tema di campagna non valido.');
  }
  for (const [tid, id] of Object.entries(d.slate)) {
    if (!world.territories.some(item => item.id === tid)) { errors.push('Territorio della lista non valido.'); continue; }
    const pick = candidatePool(world, seat, tid).find(item => item.id === id);
    if (!pick) { errors.push('Candidato non valido.'); continue; }
    if (party.slate[tid]?.id !== pick.id) total.treasury += pick.cost;
  }
  if (d.appoint && before?.appoint) errors.push('Una sola nomina a settimana.');
  else if (d.appoint) {
    const candidate = STAFF[d.appoint.role] ? staffCandidates(world, seat, d.appoint.role).find(item => item.id === d.appoint.candidateId) : null;
    if (!candidate) errors.push('Nomina non valida.'); else if (party.staff[d.appoint.role]?.id !== candidate.id) { total.treasury += Math.round(STAFF_COST.treasury * scaleOf(world)); total.capital += STAFF_COST.capital; }
    else d.appoint = null;
  }
  if (d.contrast && before?.contrast) errors.push('Una sola campagna di contrasto a settimana.');
  else if (d.contrast) {
    if (!world.territories.some(item => item.id === d.contrast.territory)) errors.push('Territorio della campagna di contrasto non valido.');
    else { total.ap += 1; total.treasury += Math.round(500 * scaleOf(world)); }
  }
  if (before && d.court.length && (before.court.length + d.court.length > 2 || d.court.some(id => before.court.includes(id)))) errors.push('Al massimo due partiti diversi da avvicinare ogni settimana.');
  for (const id of d.court) { if (!world.ai.some(item => item.id === id)) errors.push('Partito da avvicinare non valido.'); else { total.ap += 1; total.capital += 1; } }
  if (d.reform && before?.reform) errors.push('Hai già presentato la riforma questa settimana.');
  else if (d.reform) {
    if (world.config.objective !== 'riforma' || !world.electionWeek || world.week <= world.electionWeek) errors.push('La riforma si può presentare dopo le elezioni, solo se è l’obiettivo della partita.');
    else { total.ap += 2; total.capital += 3; }
  }
  if (d.bill) {
    const why = before?.bill ? 'Hai già presentato una proposta di legge questa settimana.' : billBlock(world, seat, d.bill);
    if (why) errors.push(why); else { total.ap += BILL_RULES.ap; total.capital += BILL_RULES.capital; }
  }
  if (d.govt) {
    const g = world.govt;
    if (!g || g.phase !== 'incarico' || g.holder !== seat) errors.push('Il programma e la nomina del Governo spettano a chi ha ricevuto l’incarico.');
    else {
      if (d.govt.nominate && !(g.program || d.govt.program || before?.govt?.program)) errors.push('Prima di nominare il Governo serve presentare il programma.');
      if (d.govt.program && (g.program || before?.govt?.program)) errors.push('Il programma è già stato presentato.');
      if (d.govt.nominate && before?.govt?.nominate) errors.push('I ministri sono già stati nominati.');
      if (d.govt.program && !g.program) { total.ap += GOVT_LIMITS.program.ap; total.capital += GOVT_LIMITS.program.capital; }
      if (d.govt.nominate) { total.ap += GOVT_LIMITS.nominate.ap; total.capital += GOVT_LIMITS.nominate.capital; }
    }
  }
  if (d.program) {
    if (!programOpen(world, party) || before?.program) errors.push('Il programma del partito si rinnova una volta per legislatura.');
    else if (d.program.some(id => !THEMES[id]) || d.program.length < 3 || d.program.length > 4) errors.push('Il programma ha da tre a quattro priorità.');
    else { total.ap += PROGRAM_COST.ap; total.capital += PROGRAM_COST.capital; }
  }
  if (d.fee !== null && before && before.fee !== null) errors.push('La quota di iscrizione si cambia una volta a settimana.');
  if (d.fee !== null && (d.fee < 10 || d.fee > 100)) errors.push('La quota di iscrizione deve stare tra 10 e 100 €.');
  const points = apLeft(world, seat);
  if (total.ap > points) errors.push(`Servono ${total.ap} punti azione: ne hai ${points}.`);
  if (total.funds > party.res.funds) errors.push(`Servono ${total.funds} € di fondi personali: ne hai ${Math.floor(party.res.funds)}.`);
  if (total.treasury > party.res.treasury) errors.push(`Servono ${total.treasury} € dalla tesoreria: ne ha ${Math.floor(party.res.treasury)}.`);
  if (total.capital > party.res.capital) errors.push(`Servono ${total.capital} punti di capitale politico: ne hai ${Math.floor(party.res.capital)}.`);
  return { ok: errors.length === 0, errors, decisions: d, cost: total };
}

// In a match without a length the programme of the party is written again once in each legislature after the first: confirming it holds the party together, changing it costs credibility.
export const PROGRAM_COST = Object.freeze({ ap: 1, capital: 2 });
export const programOpen = (world, party) => Boolean(world.endless) && world.endless.term > (party.programTerm ?? 1);
// A prudent plan that costs almost nothing: what runs when a turn is not confirmed in time and no draft exists (declared before the match: «turno automatico»).
export function prudentDecisions(world, seat) {
  const party = world.parties[seat];
  const plan = emptyDecisions();
  if (doneOf(world, seat)) return plan;   // who has already acted this week closes it with what he did: nothing is added in his name
  let ap = 0, funds = party.res.funds;
  for (const id of ['cittadini', 'diretta-domande', 'ascolto', 'intervista']) {
    const activity = CATALOG[id]; const cost = activityCost(world, activity);
    if (!meetsMinStats(party, activity)) continue;
    if (ap + cost.ap <= WEEKLY_AP && cost.funds <= funds && cost.treasury === 0 && cost.capital === 0 && plan.activities.filter(x => x.id === id).length < (activity.weekly ?? 99)) { plan.activities.push({ id }); ap += cost.ap; funds -= cost.funds; }
  }
  return plan;
}

function gainStat(party, key, amount, mult = 1) {
  const room = 1 - party.stats[key] / 130;
  party.stats[key] = clamp(party.stats[key] + amount * Math.max(0.15, room) * mult);
}
function applyActivity(world, party, activity, rand, lines, target = null) {
  const scale = scaleOf(world);
  const profile = profileOf(party);
  const cost = activityCost(world, activity);
  party.res.funds -= cost.funds; party.res.treasury -= cost.treasury; party.res.capital -= cost.capital;
  const e = world.endless ? tiredEffects(party, activity) : activity.effects;
  const media = activity.category === 'media';
  for (const [key, amount] of Object.entries(e.stats ?? {})) {
    let mult = 1;
    mult *= (profile.bonus[key] ?? 1) * (profile.malus[key] ?? 1);
    if (key === 'notoriety') mult *= (media ? staffMult(party, 'portavoce', 'notoriety') : 1);
    gainStat(party, key, amount, mult);
  }
  if (e.funds) party.res.funds += e.funds * scale;
  if (e.fundsFrom) party.res.funds += Math.max(e.fundsFrom.min ?? 0, party.stats[e.fundsFrom.stat] * e.fundsFrom.factor) * scale;
  if (e.capital) party.res.capital = Math.min(20, party.res.capital + e.capital);
  if (e.prep) party.res.prep = clamp(party.res.prep + e.prep * (profile.malus.prep ?? 1));
  if (e.world) gainStat(party, 'notoriety', e.world * 2.5);
  if (e.party?.support) party.supportBonus += e.party.support * 0.3;
  const o = e.org ?? {};
  if (o.members) party.org.members += Math.round(Math.max(6, party.org.members0 * 0.012) * o.members * (profile.bonus.members ?? 1) * staffMult(party, 'organizzatore', 'members'));
  if (o.militants) party.org.militants += Math.round(Math.max(2, party.org.members0 * 0.004) * o.militants * (profile.bonus.militants ?? 1) * 10) / 10;
  if (o.cohesion) party.org.cohesion = clamp(party.org.cohesion + o.cohesion * (profile.malus.cohesion ?? 1));
  if (o.discipline) party.org.discipline = clamp(party.org.discipline + o.discipline);
  if (o.conflicts) party.org.conflicts = clamp(party.org.conflicts + o.conflicts * 0.4);
  if (o.section) { party.org.sections += 1; party.org.members += Math.round(party.org.members0 * 0.03); }
  if (o.treasury) party.res.treasury += o.treasury * scale;
  if (o.communication) party.org.communication = clamp(party.org.communication + 6);
  if (activity.target === 'area') {
    party.areas = Object.fromEntries(Object.keys(AREAS).map(id => [id, clamp(areaOf(party, id) + (id === target ? e.relations?.target ?? 0 : e.relations?.otherCurrents ?? 0))]));
  } else {
    const network = Object.values(e.relations ?? {}).reduce((sum, value) => sum + Math.abs(value), 0);
    if (network) party.network = clamp(party.network + network * 0.25);
  }
  if (activity.target === 'group') meetGroup(world, party, target, e.contacts?.target ?? e.groups?.target ?? 0);
  applyOffice(world, party, e);
  if (activity.target === 'theme') (party.expertise ??= {})[target] = r2(Math.min(EXPERTISE_MAX, expertiseOf(party, target) + Object.values(e.sector ?? {}).reduce((sum, value) => sum + value, 0)));
  if (activity.later) (party.pending ??= []).push({ id: activity.id, since: world.week, due: activity.needs === 'lists' ? Math.min(world.week + activity.later.weeks, world.electionWeek) : world.week + activity.later.weeks });
  if (activity.needs === 'controversy') party.setback = undefined;
  if (activity.risk && rand() < activity.risk.chance) {
    applyOffice(world, party, activity.risk.effects ?? {}); applyRisk(party, activity.risk.effects ?? {}, scale); if ((activity.risk.effects?.stats?.reputation ?? 0) < 0) party.setback = world.week;   // a blow to the name is a controversy one can answer the week after
    if (activity.target === 'group') meetGroup(world, party, target, activity.risk.effects?.contacts?.target ?? 0);
    lines.push(`Imprevisto con «${activity.label}»: ${activity.risk.label}.`);
  }
}
// A meeting with a member of another group moves the closeness the majorities are made of: fourteen points of a contact of the career are one point of closeness, more with a group that thinks alike (a direct contact between leaders, which costs the same, moves twice as much).
function meetGroup(world, party, id, points) {
  const group = world.ai.find(item => item.id === id); if (!group || !points) return;
  party.closeness[id] = r2(Math.max(0, (party.closeness[id] ?? 0) + points / 14 * (1.2 - Math.min(1, Math.abs(group.lean - party.lean)) * 0.6)));
}
// The effects of the career that speak of a group in Parliament and of a majority, with what a match has: the cohesion of the party, and the closeness of the groups that hold (or could hold) a Government up. A question to
// the Government of the others does not lower a number of the career that a match lacks: it loosens the groups that support it.
function applyOffice(world, party, e) {
  if (e.group?.support) party.org.cohesion = clamp(party.org.cohesion + e.group.support * 0.5);
  const lead = governingSeat(world), hold = e.government?.stability ?? 0, mine = (e.groups?.coalition ?? 0) + (lead === party.seat || hold > 0 ? hold : 0);
  const move = (to, points) => { for (const id of blocOf(world, to.seat, 'government').supporters) to.closeness[id] = r2(Math.max(0, (to.closeness[id] ?? 0) + points / 14)); };
  if (mine) move(party, mine);
  if (hold < 0 && lead !== null && lead !== party.seat && world.parties[lead]) move(world.parties[lead], hold);
}
// What an activity left behind comes to an end weeks later, once, with the dice of that activity (the same for the same match and the same choices).
function settlePending(world, seat, week, lines) {
  const party = world.parties[seat]; if (!party.pending?.length) return;
  for (const item of party.pending.filter(entry => entry.due <= week)) {
    const later = CATALOG[item.id]?.later; if (!later) continue;
    const roll = rngFor(world.seed, 'later', seat, item.id, item.since)(); let sum = 0;
    const outcome = later.outcomes ? later.outcomes.find(entry => (sum += entry.chance) > roll) ?? later.outcomes.at(-1) : roll < later.chance ? later : null;
    if (outcome) { applyOffice(world, party, outcome.effects ?? {}); applyRisk(party, outcome.effects ?? {}, scaleOf(world)); lines.push(`Sviluppo di «${CATALOG[item.id].label}»: ${outcome.label}.`); }
  }
  party.pending = party.pending.filter(entry => entry.due > week);
}
// The setback of an activity costs what it costs in the career (core/career-engine.js applyEffects applies the whole `risk.effects` block, not only the stats): the stats directly (a loss is never softened by
// the room left at the top), the support of the party, the cohesion and the conflicts of the organisation, the relations (as the network), funds, capital and preparation. Applied with the same weights as the gains.
function applyRisk(party, e, scale) {
  for (const [key, amount] of Object.entries(e.stats ?? {})) if (key in party.stats) party.stats[key] = clamp(party.stats[key] + amount);
  if (e.funds) party.res.funds += e.funds * scale;
  if (e.capital) party.res.capital = Math.max(0, Math.min(20, party.res.capital + e.capital));
  if (e.prep) party.res.prep = clamp(party.res.prep + e.prep);
  if (e.party?.support) party.supportBonus += e.party.support * 0.3;
  const o = e.org ?? {};
  if (o.members) party.org.members = Math.max(0, party.org.members + Math.round(Math.max(6, party.org.members0 * 0.012) * o.members));
  if (o.cohesion) party.org.cohesion = clamp(party.org.cohesion + o.cohesion);
  if (o.discipline) party.org.discipline = clamp(party.org.discipline + o.discipline);
  if (o.conflicts) party.org.conflicts = clamp(party.org.conflicts + o.conflicts * 0.4);
  if (o.treasury) party.res.treasury += o.treasury * scale;
  const network = Object.values(e.relations ?? {}).reduce((sum, value) => sum + value, 0);
  if (network) party.network = clamp(party.network + network * 0.25);
}

// The decisions that touch only the party that takes them: the same lines whether they are applied at once (applyNow) or with the close of the week (resolveWeek).
function applyPlan(world, seat, plan, { rand, lines, event, say }) {
  const party = world.parties[seat], scenario = SCENARIOS[world.config.scenario], week = world.week;
  for (const item of plan.activities) {
    const activity = CATALOG[item.id];
    applyActivity(world, party, activity, rand, lines, item.target ?? null);
    const aim = activity.target ? activityTargets(world, seat, activity).find(entry => entry.id === item.target)?.label : null;
    lines.push(aim ? `${activity.label} (${aim}): eseguita.` : `${activity.label}: eseguita.`);
  }
  if (plan.respond && event) {
    const response = respFor(event, plan.respond.responseId); const cost = costOfResponse(world, response);
    party.res.treasury -= cost.treasury; party.res.capital -= cost.capital;
    for (const [key, amount] of Object.entries(response.stats ?? {})) gainStat(party, key, amount, key === 'notoriety' ? staffMult(party, 'portavoce', 'notoriety') : 1);
    if (response.org?.militants) party.org.militants += Math.round(party.org.members0 * 0.004 * response.org.militants * 10) / 10;
    if (response.theme) party.heat.push({ territories: event.territories, bonus: 0.035 * response.theme * (party.priorities.includes(event.theme) ? 1.4 : 1) * (1 + 0.06 * expertiseOf(party, event.theme)), until: week + 3 });
    lines.push(`Risposta all’evento: «${response.label}».`);
    say.push({ kind: 'evento', seat, text: `${party.name} risponde a «${event.label}»: ${response.label.toLowerCase()}.` });
  }
  for (const [tid, id] of Object.entries(plan.slate)) {
    const pick = candidatePool(world, seat, tid).find(item => item.id === id);
    if (pick && party.slate[tid]?.id !== pick.id) { party.res.treasury -= pick.cost; party.slate[tid] = pick; lines.push(`Candidato ${scenario.unit === 'circoscrizione' ? 'in' : 'a'} ${world.territories.find(t => t.id === tid).label}: ${pick.name} (forza ${pick.strength}).`); }
  }
  if (plan.appoint) {
    const candidate = staffCandidates(world, seat, plan.appoint.role).find(item => item.id === plan.appoint.candidateId);
    party.res.treasury -= Math.round(STAFF_COST.treasury * scaleOf(world)); party.res.capital -= STAFF_COST.capital;
    party.staff[plan.appoint.role] = world.endless ? { ...candidate, since: week } : candidate;
    lines.push(`Nomina: ${candidate.name} come ${STAFF[plan.appoint.role].label.toLowerCase()} (competenza ${Math.round(candidate.quality * 100)}%).`);
    say.push({ kind: 'nomina', seat, text: `${party.name} nomina ${candidate.name} come ${STAFF[plan.appoint.role].label.toLowerCase()}.` });
  }
  if (plan.program) {
    const added = plan.program.filter(id => !party.priorities.includes(id)); party.res.capital -= PROGRAM_COST.capital; party.programTerm = world.endless.term; party.priorities = [...plan.program];
    if (added.length) party.stats.reputation = clamp(party.stats.reputation - 0.5 * added.length); else { party.stats.reputation = clamp(party.stats.reputation + 0.6); party.org.cohesion = clamp(party.org.cohesion + 2); }
    const names = plan.program.map(id => THEMES[id].toLowerCase()).join(', '); lines.push(added.length ? `Programma del partito cambiato: ${names}. Le nuove priorità costano credibilità.` : `Programma del partito confermato: ${names}.`);
    say.push({ kind: 'programma', seat, text: `${party.name} ${added.length ? 'cambia il programma' : 'conferma il programma'}: ${names}.` });
  }
  if (plan.fee !== null && plan.fee !== party.org.fee) {
    const delta = plan.fee - party.org.fee;
    if (delta > 0) party.org.members = Math.round(party.org.members * (1 - Math.min(0.08, delta / 400)));
    else party.org.members = Math.round(party.org.members * (1 + Math.min(0.05, -delta / 600)));
    party.org.fee = plan.fee; lines.push(`Quota di iscrizione: ${plan.fee} €.`);
  }
  for (const id of plan.court) {
    const target = world.ai.find(item => item.id === id);
    const gain = (1 + party.network * 0.02) * (1 + (profileOf(party).bonus.deals ?? 0)) * (1.2 - Math.min(1, Math.abs(target.lean - party.lean)) * 0.6);
    party.closeness[id] = r2((party.closeness[id] ?? 0) + gain);
    lines.push(`Contatti con ${target.name}: vicinanza ${r1(party.closeness[id])}.`);
  }
}

// ---------- a decision taken now ----------
// applyNow(world, seat, step) → { ok, world, act } | { ok: false, errors }. The step is a plan with only what the player does in this moment; it is validated by the same function as a whole plan, paid at once,
// applied at once to a COPY of the world and written in `party.done`. The dice of a step depend on the match, the week and its number in the week: asking again never rolls them twice.
// What the week settles for both (contrast campaigns, the mandate to govern, a reform in the assembly, the campaign in a territory) is decided and paid here, and has its outcome when the week closes.
const FACTS = [['consensus', 'Consenso', p => p.stats.consensus], ['popularity', 'Popolarità', p => p.stats.popularity], ['notoriety', 'Notorietà', p => p.stats.notoriety], ['reputation', 'Reputazione', p => p.stats.reputation], ['influence', 'Influenza', p => p.stats.influence], ['experience', 'Esperienza', p => p.stats.experience],
  ['funds', 'Fondi personali', p => p.res.funds], ['treasury', 'Tesoreria', p => p.res.treasury], ['capital', 'Capitale politico', p => p.res.capital], ['prep', 'Preparazione', p => p.res.prep],
  ['members', 'Iscritti', p => p.org.members], ['militants', 'Militanti', p => p.org.militants], ['cohesion', 'Coesione', p => p.org.cohesion], ['discipline', 'Disciplina', p => p.org.discipline], ['conflicts', 'Conflitti', p => p.org.conflicts], ['sections', 'Sezioni', p => p.org.sections], ['support', 'Slancio nei sondaggi', p => p.supportBonus], ['network', 'Rete di relazioni', p => p.network]];
const factsOf = party => Object.fromEntries(FACTS.map(([key, , read]) => [key, read(party) ?? 0]));
const changesOf = (from, to) => FACTS.map(([key, label]) => ({ key, label, from: r1(from[key]), to: r1(to[key]) })).filter(item => item.from !== item.to);
const isEmpty = d => !d.activities.length && !d.respond && !d.focus && !Object.keys(d.slate).length && !d.appoint && !d.contrast && !d.court.length && !d.reform && !d.govt && d.fee === null && !d.program && !d.bill;
function titleOf(world, seat, d) {
  const place = id => world.territories.find(item => item.id === id)?.label ?? '';
  if (d.activities.length) return d.activities.map(item => CATALOG[item.id].label).join(', ');
  if (d.respond) return `Risposta: ${respFor(eventOf(world, world.week), d.respond.responseId).label}`;
  if (d.appoint) return `Nomina: ${STAFF[d.appoint.role].label}`;
  if (Object.keys(d.slate).length) return `Lista: ${Object.keys(d.slate).map(place).join(', ')}`;
  if (d.contrast) return `Campagna di contrasto: ${place(d.contrast.territory)}`;
  if (d.court.length) return `Contatti con ${d.court.map(id => world.ai.find(item => item.id === id)?.name ?? '').join(' e ')}`;
  if (d.reform) return 'Riforma presentata in Assemblea';
  if (d.bill) return `Proposta di legge: ${BILLS.find(item => item.id === d.bill).label}`;
  if (d.govt) return d.govt.program ? 'Programma di Governo' : 'Nomina dei ministri';
  if (d.program) return 'Programma del partito';
  if (d.fee !== null) return `Quota di iscrizione: ${d.fee} €`;
  return `Campagna della settimana${d.focus?.territory ? `: ${place(d.focus.territory)}` : ''}`;
}
export const mergeDecisions = (first, second) => {
  if (!first) return second;
  return { activities: [...first.activities, ...second.activities], respond: second.respond ?? first.respond, focus: second.focus ?? first.focus, slate: { ...first.slate, ...second.slate }, appoint: second.appoint ?? first.appoint, contrast: second.contrast ?? first.contrast, court: [...new Set([...first.court, ...second.court])], reform: first.reform || second.reform,
    govt: first.govt || second.govt ? { program: Boolean(first.govt?.program || second.govt?.program), nominate: Boolean(first.govt?.nominate || second.govt?.nominate) } : null, fee: second.fee ?? first.fee, program: second.program ?? first.program, bill: second.bill ?? first.bill };
};
export function applyNow(input, seat, step) {
  if (input.status !== 'running') return { ok: false, errors: ['La partita è conclusa.'], cost: null };
  const check = validateDecisions(input, seat, step), d = check.decisions;
  if (!check.ok) return { ok: false, errors: check.errors, cost: check.cost };
  if (isEmpty(d)) return { ok: false, errors: ['Nessuna decisione da eseguire.'], cost: check.cost };
  const world = jsonClone(input), party = world.parties[seat], week = world.week, before = factsOf(party);
  const done = doneOf(world, seat) ?? { week, ap: 0, plan: emptyDecisions(), items: [], public: [], face: publicParty(input, seat) };
  const title = titleOf(world, seat, d), lines = [];
  applyPlan(world, seat, d, { rand: rngFor(world.seed, 'atto', week, seat, done.count ?? 0), lines, event: eventOf(world, week), say: done.public });
  if (d.contrast) { party.res.treasury -= Math.round(500 * scaleOf(world)); lines.push('Campagna di contrasto decisa: l’effetto arriva con la chiusura della settimana.'); }
  if (d.reform) { party.res.capital -= 3; lines.push('Riforma presentata: l’Assemblea vota alla chiusura della settimana.'); }
  if (d.bill) { const count = billSupport(world, seat, BILLS.find(item => item.id === d.bill)); party.res.capital -= BILL_RULES.capital; lines.push(`Proposta depositata: oggi avrebbe ${count.votes} voti su ${count.total}. L’Assemblea vota alla chiusura della settimana.`); }
  if (d.govt?.program) { party.res.capital -= GOVT_LIMITS.program.capital; lines.push('Programma di Governo depositato.'); }
  if (d.govt?.nominate) { party.res.capital -= GOVT_LIMITS.nominate.capital; lines.push('Ministri scelti: il voto di fiducia arriva alla chiusura della settimana.'); }
  if (d.focus) lines.push(`Campagna della settimana: ${world.territories.find(item => item.id === d.focus.territory)?.label ?? 'nessun territorio'}${d.focus.theme ? `, tema «${THEMES[d.focus.theme]}»` : ''}.`);
  done.plan = mergeDecisions(done.plan, d); done.ap += check.cost.ap;
  const changes = changesOf(before, factsOf(party));
  const item = { n: done.items.length + 1, title, ap: check.cost.ap, lines, changes };
  // a campaign can be moved until the week closes: the last choice is the one that counts, and the list keeps one line for it
  if (d.focus && !check.cost.ap && !d.activities.length) done.items = done.items.filter(entry => entry.kind !== 'focus');
  done.items.push(d.focus && !d.activities.length ? { ...item, kind: 'focus' } : item);
  done.count = (done.count ?? 0) + 1;
  party.done = done;
  return { ok: true, world, act: item, cost: check.cost, errors: [] };
}

// ---------- one week ----------
// resolveWeek(world, {A, B}) → { world, report }. Both plans are validated again and applied to a COPY of the world, each only to its own party and in a fixed order (A then B), so the result never
// depends on who confirmed first. The few effects that cross over (contrast campaigns, the courting of the same party) are computed from the state at the start of the week.
export function resolveWeek(input, plans) {
  const world = jsonClone(input);
  if (world.status !== 'running') throw new Error('La partita è conclusa.');
  const week = world.week;
  const scenario = SCENARIOS[world.config.scenario];
  const start = jsonClone(world.parties);
  const report = { week, public: [], private: { A: [], B: [] }, decisions: {} };
  const applied = {}, whole = {};
  for (const seat of SEATS) {
    const check = validateDecisions(world, seat, plans?.[seat] ?? prudentDecisions(world, seat));
    const plan = check.ok ? check.decisions : validateDecisions(world, seat, prudentDecisions(world, seat)).decisions;
    if (!check.ok) report.private[seat].push(`Piano non valido, applicata la linea prudente: ${check.errors[0]}`);
    // `applied` is what is left to apply, `whole` the week as the player lived it: what he already did and paid is never done nor paid twice
    const done = doneOf(world, seat);
    applied[seat] = plan; whole[seat] = mergeDecisions(done?.plan ?? null, plan);
    report.decisions[seat] = { activities: whole[seat].activities.length };
    report.public.push(...(done?.public ?? []));
  }
  if (world.endless) endlessOpenWeek(world, week, report, rngFor, appealOf);
  const event = eventOf(world, week);
  const nat0 = nationalShares(world);
  for (const seat of SEATS) {
    const party = world.parties[seat]; const plan = applied[seat];
    const rand = rngFor(world.seed, 'week', week, seat);
    const lines = report.private[seat];
    applyPlan(world, seat, plan, { rand, lines, event, say: report.public });
    const uses = usesDone({ plan: whole[seat] });
    party.uses = uses;
    if (world.endless) { endlessHabits(party, uses); endlessFade(party); }
  }
  // contrast campaigns (from the state at the start of the week; announced afterwards)
  for (const seat of SEATS) {
    const plan = whole[seat]; if (!plan.contrast) continue;
    const party = world.parties[seat]; const rival = world.parties[other(seat)];
    const rand = rngFor(world.seed, 'contrast', week, seat);
    if (applied[seat].contrast) party.res.treasury -= Math.round(500 * scaleOf(world));
    rival.afflictions.push({ territory: plan.contrast.territory, factor: 0.95, until: week + 2, from: seat });
    const backlash = start[other(seat)].stats.reputation > start[seat].stats.reputation + 10 && rand() < 0.35;
    if (backlash) party.stats.reputation = clamp(party.stats.reputation - 1.2);
    const label = world.territories.find(t => t.id === plan.contrast.territory).label;
    report.public.push({ kind: 'contrasto', seat, text: `${party.name} lancia una campagna di contrasto contro ${rival.name} (${label}).${backlash ? ' Ma la polemica si ritorce contro: reputazione in calo.' : ''}` });
    report.private[seat].push(`Campagna di contrasto in ${label}${backlash ? ': contraccolpo sulla reputazione' : ''}.`);
  }
  // the focus of the week and the courting that competes for the same party
  const focusOf = {};
  for (const seat of SEATS) {
    const plan = whole[seat]; const party = world.parties[seat];
    if (plan.focus?.territory) {
      const align = plan.focus.theme ? (party.priorities.includes(plan.focus.theme) ? 1 : 0.6) : 0.7;
      const heat = event && event.theme === plan.focus.theme ? 1.5 : 1;
      focusOf[seat] = { territory: plan.focus.territory, bonus: 0.045 * align * heat * staffMult(party, 'programma', 'message') * (1 + 0.06 * expertiseOf(party, plan.focus.theme)) };
      report.private[seat].push(`Campagna mirata: ${world.territories.find(t => t.id === plan.focus.territory).label}${plan.focus.theme ? ` sul tema «${THEMES[plan.focus.theme]}»` : ''}.`);
    }
  }
  // finances and organisation of the week
  for (const seat of SEATS) {
    const party = world.parties[seat]; const scale = scaleOf(world);
    const income = party.org.members * party.org.fee / 52 * 0.9 * staffMult(party, 'tesoriere', 'treasury') + party.stats.popularity * 0.6 * scale;
    const expenses = (170 * scale + party.org.sections * 45 * scale) / staffMult(party, 'tesoriere', 'treasury');
    party.res.treasury = Math.round(party.res.treasury + income - expenses);
    party.res.funds += BASE_WEEKLY_INCOME * scale;
    if (world.endless) endlessFinances(world, party, { income, expenses, week, lines: report.private[seat] });
    party.res.capital = r1(Math.min(20, party.res.capital + (0.5 + (party.stats.reputation - 50) / 120) * (profileOf(party).bonus.capital ?? 1)));
    party.res.prep = clamp(party.res.prep * 0.985);
    settlePending(world, seat, week, report.private[seat]);
    if (party.areas) {
      // the areas: a party whose areas feel heard holds together, one that is left out makes noise; both fade towards indifference
      const values = Object.values(party.areas), lowest = Math.min(...values);
      party.org.cohesion = clamp(party.org.cohesion + (values.reduce((sum, value) => sum + value, 0) / values.length - 50) * 0.12);
      if (lowest < 42) party.org.conflicts = clamp(party.org.conflicts + (42 - lowest) * 0.15);
      for (const id of Object.keys(party.areas)) party.areas[id] = r2(party.areas[id] + (50 - party.areas[id]) * 0.05);
    }
    party.supportBonus *= 0.88;
    const mood = party.org.cohesion;
    const pace = (appealOf(party) - 38) / 900 + (mood - 55) / 4000 + (party.org.communication - 40) / 8000, growth = world.endless ? memberGrowth(party, pace) : pace;
    party.org.members = Math.max(20, Math.round(party.org.members * (1 + growth) * 1));
    party.org.militants = r1(Math.max(2, party.org.militants * (1 + growth * 0.8)));
    party.org.cohesion = clamp(party.org.cohesion + (60 - party.org.cohesion) * 0.04 - party.org.conflicts * 0.01);
    party.org.discipline = clamp(party.org.discipline + (55 - party.org.discipline) * 0.03);
    party.org.conflicts = clamp(party.org.conflicts + (20 - party.org.conflicts) * 0.05 + (party.res.treasury < 0 ? 4 : 0));
    for (const key of ['popularity', 'notoriety']) party.stats[key] = clamp(party.stats[key] + (40 - party.stats[key]) * 0.025);
    party.stats.reputation = clamp(party.stats.reputation + (50 - party.stats.reputation) * 0.015);
    party.stats.consensus = clamp(party.stats.consensus + (40 - party.stats.consensus) * 0.02);
    if (party.res.treasury < 0) { gainStat(party, 'reputation', -1.5); report.private[seat].push('Tesoreria in rosso: la reputazione ne risente.'); }
    party.heat = party.heat.filter(item => item.until >= week); party.afflictions = party.afflictions.filter(item => item.until >= week);
    for (const id of Object.keys(party.closeness)) party.closeness[id] = r2(party.closeness[id] * 0.93);
  }
  // the AI parties of the scenario drift (same for every duel with this seed)
  for (const party of world.ai) {
    const rand = rngFor(world.seed, 'ai-drift', week, party.id);
    party.appeal = clamp(party.appeal + (party.appeal0 - party.appeal) * 0.1 + gauss(rand) * 0.9);
  }
  // supporters of a deal of 'alleanza': territories left to the ally
  const desisting = {};   // territory → { seat → heir seat }
  for (const deal of world.deals.filter(item => item.status === 'accettata' && item.type === 'alleanza' && item.until >= week)) {
    for (const tid of deal.terms.give ?? []) (desisting[tid] ??= {})[deal.from] = deal.to;
    for (const tid of deal.terms.take ?? []) (desisting[tid] ??= {})[deal.to] = deal.from;
  }
  // new shares
  const K_APP = 0.02;
  for (const t of world.territories) {
    const base = world.base[t.id]; const shares = world.latent[t.id];
    const target = {};
    for (const pid of ['A', 'B']) {
      const party = world.parties[pid];
      const usual = world.endless ? usualOf(party) : { appeal: party.appeal0, members: party.org.members0, militants: party.org.militants0 };   // in a match without a length voters get used to what they already know (duel-endless.js)
      const ground = clamp(1 + 0.25 * (party.org.members / usual.members - 1) + 0.12 * (party.org.militants / usual.militants - 1), 0.8, 1.5);
      let factor = (1 + K_APP * (appealOf(party) - usual.appeal)) * ground * (0.92 + 0.16 * party.org.cohesion / 100) * (1 + 0.1 * (party.res.prep - 10) / 100);
      factor *= 1 + party.supportBonus / Math.max(4, nat0[pid] ?? 8);
      factor *= 1 + 0.0035 * ((party.slate[t.id]?.strength ?? 50) - 50);
      for (const item of party.heat) if (item.territories.includes(t.id)) factor *= 1 + item.bonus;
      if (focusOf[pid]?.territory === t.id) factor *= 1 + focusOf[pid].bonus;
      for (const item of party.afflictions) if (item.territory === t.id) factor *= item.factor;
      target[pid] = base[pid] * factor;
    }
    for (const party of world.ai) {
      let factor = 1 + K_APP * (party.appeal - party.appeal0);
      if (event && event.territories.includes(t.id) && event.theme) factor *= 1 + 0.02 * (hash32(`${party.id}|${event.theme}`) % 3 - 1);
      target[party.id] = base[party.id] * factor;
    }
    target.altri = base.altri;
    for (const key of Object.keys(target)) shares[key] = shares[key] + 0.38 * (target[key] - shares[key]);
    for (const [seat, heir] of Object.entries(desisting[t.id] ?? {})) { shares[heir] += shares[seat] * 0.6; shares[seat] = 0.05; }
    const sum = Object.values(shares).reduce((a, b) => a + b, 0);
    for (const key of Object.keys(shares)) shares[key] = r2(shares[key] / sum * 100);
  }
  const national = nationalShares(world);
  const published = publishPoll(world, national);
  world.poll.territorial = territorialPoll(world, week);
  world.poll.history.push({ week, shares: published });
  world.poll.history = world.poll.history.slice(-30);
  world.poll.national = published;
  report.public.push({ kind: 'sondaggio', text: `Sondaggio della settimana: ${['A', 'B'].map(seat => `${world.parties[seat].abbr} ${published[seat]}%`).join(', ')}.` });
  if (event) report.public.push({ kind: 'evento', text: `${event.label}: ${event.detail}` });
  report.event = event ? { id: event.id, label: event.label, detail: event.detail, theme: event.theme, territories: event.territories } : null;
  report.poll = published; report.national = national;
  const deals = settleDeals(world, week, report);
  report.deals = deals;
  // election and objective
  if (world.electionWeek === week) runElection(world, report);
  settleReform(world, week, applied, whole, report);
  settleBills(world, week, applied, whole, report);
  settleGovt(world, week, applied, whole, report);
  if (world.endless) endlessCloseWeek(world, week, report, { rngFor, blocOf });
  evaluateWeek(world, week, report);
  for (const seat of SEATS) { world.private[seat] = { report: { week, lines: [...(world.parties[seat].done?.week === week ? world.parties[seat].done.items.filter(item => item.kind !== 'focus').flatMap(item => item.lines) : []), ...report.private[seat]] } }; delete world.parties[seat].done; }
  world.reports.push({ week, public: report.public, poll: published, event: report.event });
  world.reports = world.reports.slice(-12);
  for (const item of report.public) world.log.push({ week, kind: item.kind, text: item.text });
  world.log = world.log.slice(-120);
  if (world.status === 'running') {
    world.week = week + 1;
  }
  return { world, report };
}

// ---------- election, coalitions, reform ----------
export const SUPPORT_CLOSENESS = 2;   // closeness a party must have with an AI party before its seats count in the bloc
function blocOf(world, seat, kind = 'election') {
  const seats = world.election?.seats ?? seatsOfPoll(world);
  const week = world.week;
  const total = SCENARIOS[world.config.scenario].seats;
  const members = new Set([seat]);
  const partner = other(seat);
  const live = world.deals.filter(item => item.status === 'accettata' && item.until >= week);
  const between = types => live.some(item => types.includes(item.type) && [item.from, item.to].includes(seat) && [item.from, item.to].includes(partner));
  if (kind === 'government') { if (between(['governo'])) members.add(partner); }
  else if (between(['alleanza', 'governo'])) members.add(partner);
  // external support: the OTHER party gives its seats to this one
  if (live.some(item => item.type === 'sostegno' && item.from === partner && item.to === seat)) members.add(partner);
  let count = [...members].reduce((sum, key) => sum + (seats[key] ?? 0), 0);
  const supporters = [];
  for (const party of world.ai) {
    const mine = world.parties[seat].closeness[party.id] ?? 0, theirs = world.parties[partner].closeness[party.id] ?? 0;
    const near = Math.abs(party.lean - world.parties[seat].lean) <= 1.1;
    if (mine >= SUPPORT_CLOSENESS && near && mine > theirs) { supporters.push(party.id); count += seats[party.id] ?? 0; }
  }
  return { members: [...members], supporters, seats: count, total, majority: count > total / 2 };
}
export const blocFor = blocOf;
function runElection(world, report) {
  const scenario = SCENARIOS[world.config.scenario];
  const shares = jsonClone(world.latent);
  const seats = allocateAssembly(world, shares);
  const national = nationalShares(world, shares);
  const votes = Math.round(100000 * scenario.scale);
  if (world.config.objective === 'governo' || world.endless) world.govt = { phase: 'consultazioni', since: world.week, holder: null, mandateWeek: null, program: false, nominated: false, attempts: { A: 0, B: 0 }, formed: null, history: [] };
  world.election = { week: world.week, national, seats, turnout: scenario.turnout, votes, byTerritory: Object.fromEntries(world.territories.map(t => [t.id, Object.fromEntries(contenders(world).map(pid => [pid, r1(shares[t.id][pid] ?? 0)]))])) };
  const label = pid => pid === 'A' || pid === 'B' ? world.parties[pid].name : world.ai.find(item => item.id === pid).name;
  const ranking = Object.entries(seats).sort((a, b) => b[1] - a[1] || (national[b[0]] ?? 0) - (national[a[0]] ?? 0));
  report.public.push({ kind: 'elezioni', text: `Elezioni: ${ranking.slice(0, 4).map(([pid, count]) => `${label(pid)} ${count} seggi`).join(', ')}.` });
}
function reformOf(world) { return REFORMS.find(item => item.id === world.config.reform) ?? null; }
// ---------- the bills ----------
// Who would vote for a text today: the seats of who presents it, the other party when an agreement binds the two, and every group near enough to it. A group that has been met forgives some distance: the way to a majority is
// made of the text one picks and of the people one meets before. The same count is shown before presenting and made at the vote.
export function billSupport(world, seat, bill) {
  const seats = world.election?.seats ?? {}, total = SCENARIOS[world.config.scenario].seats, partner = other(seat), party = world.parties[seat];
  const tied = world.deals.some(item => item.status === 'accettata' && item.until >= world.week && [item.from, item.to].includes(seat) && [item.from, item.to].includes(partner) && ['alleanza', 'governo', 'sostegno'].includes(item.type) && (item.type !== 'sostegno' || item.from === partner));
  const groups = world.ai.map(item => ({ id: item.id, name: item.name, seats: seats[item.id] ?? 0, yes: Math.abs(item.lean - bill.lean) <= 0.32 + Math.min(0.55, (party.closeness[item.id] ?? 0) * 0.12) })).filter(item => item.seats > 0);
  const rival = world.parties[partner], near = tied || Math.abs((rival.lean ?? 0) - bill.lean) <= 0.12;
  return { votes: (seats[seat] ?? 0) + (near ? seats[partner] ?? 0 : 0) + groups.filter(item => item.yes).reduce((sum, item) => sum + item.seats, 0), total, groups: [...((seats[partner] ?? 0) ? [{ id: partner, name: rival.name, seats: seats[partner], yes: near }] : []), ...groups] };
}
export const billsOpen = world => world.config.v === 2 && Boolean(world.election);
// Why a bill cannot be presented now (null: it can). Without `id`: whether any can.
export function billBlock(world, seat, id = null) {
  if (!billsOpen(world)) return 'Le proposte di legge si presentano dopo le elezioni politiche.';
  if (!(world.election.seats?.[seat] > 0)) return 'Alle ultime elezioni politiche non hai ottenuto seggi.';
  const mine = (world.laws ?? []).filter(item => item.seat === seat), last = mine.at(-1);
  if (last && world.week - last.week < BILL_RULES.every) return `Il calendario dell’Assemblea riapre alla settimana ${last.week + BILL_RULES.every}.`;
  if (id === null) return null;
  if (!BILLS.some(item => item.id === id)) return 'Proposta di legge non valida.';
  if ((world.laws ?? []).some(item => item.id === id && item.passed && world.week - item.week < ENDLESS.term * 2)) return 'È già legge: serve un altro testo.';
  if (mine.some(item => item.id === id && world.week - item.week < BILL_RULES.again)) return 'Respinta da poco: l’Assemblea non la riprende ancora.';
  return null;
}
function settleBills(world, week, applied, whole, report) {
  for (const seat of SEATS) {
    const bill = BILLS.find(item => item.id === whole[seat].bill); if (!bill || !billsOpen(world)) continue;
    const party = world.parties[seat], count = billSupport(world, seat, bill), passed = count.votes > count.total / 2, own = party.priorities.includes(bill.theme);
    if (applied[seat].bill) party.res.capital -= BILL_RULES.capital;
    if (passed) { gainStat(party, 'reputation', own ? 2 : 1.4); gainStat(party, 'consensus', 0.8); gainStat(party, 'influence', 1); party.heat.push({ territories: world.territories.map(item => item.id), bonus: own ? 0.03 : 0.02, until: week + 4 }); }
    else { party.stats.reputation = clamp(party.stats.reputation - 0.8); if (own) gainStat(party, 'notoriety', 0.4); }
    world.laws = [...(world.laws ?? []), { seat, id: bill.id, label: bill.label, theme: bill.theme, week, votes: count.votes, total: count.total, passed }].slice(-BILL_RULES.kept);
    report.public.push({ kind: 'legge', seat, text: `${party.name} porta in Assemblea «${bill.label}»: ${count.votes} voti favorevoli su ${count.total}, ${passed ? 'è legge' : 'respinta'}.` });
    report.private[seat].push(`Proposta di legge «${bill.label}»: ${passed ? `approvata con ${count.votes} voti. Crescono reputazione e influenza.` : `respinta, ${count.votes} voti su ${count.total}. ${count.groups.filter(item => !item.yes).sort((a, b) => b.seats - a.seats)[0]?.name ?? 'L’opposizione'} ha votato contro.`}`);
  }
}
function settleReform(world, week, applied, whole, report) {
  if (world.config.objective !== 'riforma' || !world.election || week <= world.election.week) return;
  const reform = reformOf(world);
  for (const seat of SEATS) {
    if (!whole[seat].reform) continue;
    const party = world.parties[seat]; const total = SCENARIOS[world.config.scenario].seats; const seats = world.election.seats;
    if (applied[seat].reform) party.res.capital -= 3;
    let votes = seats[seat] ?? 0;
    const partner = other(seat);
    const live = world.deals.filter(item => item.status === 'accettata' && item.until >= week);
    for (const deal of live) {
      const involved = [deal.from, deal.to].includes(seat) && [deal.from, deal.to].includes(partner);
      if (involved && (deal.type === 'alleanza' || deal.type === 'governo' || (deal.type === 'sostegno' && deal.from === partner) || (deal.type === 'voto' && deal.terms.reform === reform.id && deal.from === partner))) { votes += seats[partner] ?? 0; break; }
    }
    for (const ai of world.ai) {
      const mine = party.closeness[ai.id] ?? 0; const theirs = world.parties[partner].closeness[ai.id] ?? 0;
      if (mine >= 2 && mine >= theirs && Math.abs(ai.lean - reform.lean) <= 1.1) votes += seats[ai.id] ?? 0;
    }
    const passed = votes > total / 2;
    world.post.attempts[seat] = (world.post.attempts[seat] ?? 0) + 1;
    world.post.outcome[seat] = { week, votes, total, passed };
    report.public.push({ kind: 'riforma', seat, text: `${party.name} presenta «${reform.label}»: ${votes} voti favorevoli su ${total} seggi — ${passed ? 'approvata' : 'respinta'}.` });
  }
}

function pollLeaderStreak(world, seat) {
  let streak = 0;
  for (let i = world.poll.history.length - 1; i >= 0; i--) {
    const entry = world.poll.history[i]; if (entry.week < 1) break;
    const top = Object.entries(entry.shares).filter(([pid]) => pid !== 'altri').sort((a, b) => b[1] - a[1])[0];
    if (top[0] === seat) streak++; else break;
  }
  return streak;
}
// The value of the objective for a party: what is checked and what the tie-break compares. Everything here is a number the engine holds, nothing arbitrary.
export function objectiveStatus(world, seat) {
  const objective = OBJECTIVES[world.config.objective];
  const poll = world.poll.national; const total = SCENARIOS[world.config.scenario].seats;
  const out = { seat, objective: objective.id, value: 0, target: null, reached: false, label: objective.metric, detail: '' };
  if (objective.id === 'primo-partito') {
    const streak = pollLeaderStreak(world, seat);
    Object.assign(out, { value: poll[seat] ?? 0, target: 2, streak, reached: streak >= 2, detail: `Primo nel sondaggio da ${streak} settimane su 2 richieste. Quota ${poll[seat] ?? 0}%.` });
  } else if (objective.id === 'vincere-elezioni') {
    const seats = (world.endless ? null : world.election?.seats) ?? seatsOfPoll(world);
    const top = Math.max(...Object.entries(seats).filter(([pid]) => pid !== seat).map(([, count]) => count));
    Object.assign(out, { value: seats[seat] ?? 0, target: top + 1, reached: Boolean(world.election) && !world.endless && (seats[seat] ?? 0) > top, detail: world.election && !world.endless ? `${seats[seat] ?? 0} seggi alle elezioni.` : `Proiezione ${seats[seat] ?? 0} seggi (le elezioni sono alla settimana ${world.electionWeek}).` });
  } else if (objective.id === 'maggioranza') {
    const bloc = blocOf(world, seat);
    Object.assign(out, { value: bloc.seats, target: Math.floor(total / 2) + 1, reached: Boolean(world.election) && bloc.majority, detail: `Blocco: ${bloc.seats} seggi su ${total} (servono ${Math.floor(total / 2) + 1}).`, bloc });
  } else if (objective.id === 'governo') {
    const bloc = blocOf(world, seat, 'government');
    const g = world.govt;
    const formed = Boolean(g) && g.phase === 'formato' && g.formed?.seat === seat;
    Object.assign(out, { value: bloc.seats, target: Math.floor(total / 2) + 1, reached: formed, detail: govtDetail(world, seat, bloc, total), bloc, govt: g ? { phase: g.phase, holder: g.holder } : null });
  } else if (objective.id === 'riforma') {
    const outcome = world.post.outcome[seat];
    Object.assign(out, { value: outcome?.votes ?? 0, target: Math.floor(total / 2) + 1, reached: Boolean(outcome?.passed), detail: outcome ? `Ultimo voto: ${outcome.votes} favorevoli su ${total}.` : 'Riforma non ancora presentata.' });
  }
  return out;
}
function govtDetail(world, seat, bloc, total) {
  const g = world.govt; const need = Math.floor(total / 2) + 1; const me = world.parties[seat].abbr;
  if (!g) return `Dopo le elezioni: maggioranza di governo ${bloc.seats} seggi su ${need} necessari.`;
  if (g.phase === 'consultazioni') return `Consultazioni in corso: il tuo blocco ha ${bloc.seats} seggi su ${need} necessari.`;
  if (g.phase === 'formato') return g.formed.seat === seat ? `Governo ${me} in carica: fiducia con ${g.formed.votes} voti su ${total}.` : `Il Governo è stato formato dall’avversario (${g.formed.votes} voti).`;
  if (g.phase === 'fallito') return 'Nessun Governo ha ottenuto la fiducia.';
  const step = g.program ? 'programma presentato, manca la nomina' : 'manca il programma';
  return g.holder === seat ? `Hai l’incarico: blocco ${bloc.seats} seggi su ${need}; ${step}.` : `L’incarico è dell’avversario; il tuo blocco ha ${bloc.seats} seggi su ${need}.`;
}
// Consultations → mandate → programme → nomination → vote of confidence. Every step is an event of the engine: a majority of seats alone never makes a Government.
function settleGovt(world, week, applied, whole, report) {
  const g = world.govt;
  if (!g || ['formato', 'fallito'].includes(g.phase) || week <= g.since) return;
  const total = SCENARIOS[world.config.scenario].seats; const need = Math.floor(total / 2) + 1;
  const name = seat => world.parties[seat].name;
  const say = (kind, text) => { report.public.push({ kind, text }); g.history.push({ week, text }); };
  if (g.phase === 'consultazioni') {
    const seats = world.election.seats;
    const rows = SEATS.map(seat => ({ seat, bloc: blocOf(world, seat, 'government') }));
    rows.sort((a, b) => b.bloc.seats - a.bloc.seats || (seats[b.seat] ?? 0) - (seats[a.seat] ?? 0) || (world.election.national[b.seat] ?? 0) - (world.election.national[a.seat] ?? 0) || (hash32(`${world.seed}|incarico`) % 2 ? 1 : -1));
    g.holder = rows[0].seat; g.phase = 'incarico'; g.mandateWeek = week;
    say('governo', `Consultazioni concluse: il Presidente affida l’incarico a ${name(g.holder)} (blocco di ${rows[0].bloc.seats} seggi su ${total}; ne servono ${need}).`);
    return;
  }
  const holder = g.holder; const plan = whole[holder]?.govt, fresh = applied[holder]?.govt; const party = world.parties[holder];
  if (plan?.program && !g.program) { if (fresh?.program) party.res.capital -= GOVT_LIMITS.program.capital; g.program = true; say('governo', `${name(holder)} presenta il programma di Governo.`); }
  if (plan?.nominate && g.program && !g.nominated) { if (fresh?.nominate) party.res.capital -= GOVT_LIMITS.nominate.capital; g.nominated = true; say('governo', `${name(holder)} scioglie la riserva e nomina i ministri.`); }
  if (g.nominated) {
    const bloc = blocOf(world, holder, 'government');
    const passed = bloc.seats >= need;
    if (passed) {
      g.phase = 'formato'; g.formed = { seat: holder, week, votes: bloc.seats, total };
      say('governo', `Voto di fiducia: ${bloc.seats} favorevoli su ${total} seggi. Il Governo di ${name(holder)} ottiene la fiducia.`);
    } else {
      g.attempts[holder] += 1; g.program = false; g.nominated = false;
      say('governo', `Voto di fiducia: solo ${bloc.seats} favorevoli su ${total} (ne servono ${need}). Il Governo di ${name(holder)} non ottiene la fiducia.`);
      passMandate(world, week, report, say, name);
    }
    return;
  }
  if (week - g.mandateWeek + 1 >= GOVT_LIMITS.mandateWeeks + 1) {
    g.attempts[holder] += 1; g.program = false;
    say('governo', `L’incarico a ${name(holder)} scade senza che sia stato nominato un Governo.`);
    passMandate(world, week, report, say, name);
  }
}
function passMandate(world, week, report, say, name) {
  const g = world.govt; const next = other(g.holder);
  if (g.attempts[next] < GOVT_LIMITS.attempts && g.attempts[next] <= g.attempts[g.holder]) { g.holder = next; g.mandateWeek = week; say('governo', `Il Presidente affida l’incarico a ${name(next)}.`); }
  else if (g.attempts[g.holder] < GOVT_LIMITS.attempts) { g.mandateWeek = week; say('governo', `Il Presidente rinnova l’incarico a ${name(g.holder)}.`); }
  else { g.phase = 'fallito'; say('governo', 'Nessun Governo ha ottenuto la fiducia: il Paese resta senza esecutivo.'); }
}
function evaluateWeek(world, week, report) {
  const status = Object.fromEntries(SEATS.map(seat => [seat, objectiveStatus(world, seat)]));
  report.objective = status;
  if (world.endless) return;   // no week ends a match without a length: only the two players (an agreement, a withdrawal)
  // after a week has been played, `world.week` is still that week: «government» and «reform» need the election to be over
  const phaseOpen = !(['governo'].includes(world.config.objective)) || (world.election && week > world.election.week);
  const reached = SEATS.filter(seat => status[seat].reached && phaseOpen);
  const last = week >= world.config.weeks;
  if (world.config.mode === 'race' && reached.length) { decide(world, reached, status, 'obiettivo', report); return; }
  if (world.config.mode === 'deadline' && last) { decide(world, reached.length ? reached : SEATS, status, reached.length ? 'obiettivo' : 'scadenza', report); return; }
  if (world.config.mode === 'race' && last) decide(world, SEATS, status, 'scadenza', report);
}
function decide(world, candidates, status, why, report) {
  const national = world.election?.national ?? world.poll.national;
  const seats = world.election?.seats ?? seatsOfPoll(world);
  const keys = seat => [status[seat].value, national[seat] ?? 0, seats[seat] ?? 0, world.parties[seat].stats.reputation];
  const sorted = [...candidates].sort((a, b) => { const ka = keys(a), kb = keys(b); for (let i = 0; i < ka.length; i++) if (kb[i] !== ka[i]) return kb[i] - ka[i]; return 0; });
  let winner = sorted[0]; let tiebreak = null;
  if (sorted.length > 1) {
    const ka = keys(sorted[0]), kb = keys(sorted[1]);
    const index = ka.findIndex((value, i) => value !== kb[i]);
    if (candidates.length > 1) tiebreak = index >= 0 ? TIEBREAKS[index] : TIEBREAKS[4];
    if (index < 0) { winner = hash32(`${world.seed}|tiebreak|${world.week}`) % 2 === 0 ? 'A' : 'B'; }
  }
  world.status = 'finished';
  world.winner = { seat: winner, reason: why, week: world.week, tiebreak, objective: status[winner].detail, values: { A: status.A.value, B: status.B.value } };
  report.public.push({ kind: 'fine', text: `La partita è conclusa: vince ${world.parties[winner].name} (${why === 'obiettivo' ? 'obiettivo raggiunto' : 'miglior risultato alla scadenza'}${tiebreak ? `, spareggio: ${tiebreak.toLowerCase()}` : ''}).` });
}
// Where the starting shares of the established parties come from, and how old they are: shown in the standings, never presented as today's poll.
export function baselineNote(world) {
  const source = String(world.baselineSource ?? ''); const date = /(\d{4}-\d{2}-\d{2})$/.exec(source)?.[1] ?? null;
  return { source, date, dateLabel: date ? date.split('-').reverse().join('/') : null, label: 'Supermedia nazionale dei sondaggi (Youtrend/Agi)' };
}
export function forfeit(world, loserSeat, why = 'forfait') {
  const w = jsonClone(world);
  if (w.status !== 'running') return w;
  const winner = other(loserSeat);
  w.status = 'finished';
  w.winner = { seat: winner, reason: why, week: w.week, tiebreak: null, objective: why === 'abbandono' ? 'L’avversario ha abbandonato la partita.' : 'L’avversario ha perso per forfait.', values: { A: 0, B: 0 } };
  w.log.push({ week: w.week, kind: 'fine', text: `${w.parties[loserSeat].name} ${why === 'abbandono' ? 'abbandona' : 'perde per forfait'}: vince ${w.parties[winner].name}.` });
  return w;
}

// ---------- negotiations (structured proposals between the two parties) ----------
const openDeals = (world, seat) => world.negotiations.filter(item => item.status === 'proposta' && [item.from, item.to].includes(seat));
export function dealCost(type, terms = {}) {
  const base = { alleanza: { capital: 1 }, sostegno: { capital: 2 }, governo: { capital: 2 }, voto: { capital: 1 } }[type] ?? {};
  return { capital: base.capital ?? 0, treasury: Math.max(0, Math.round(Number(terms.payment ?? 0))) };
}
export function normalizeTerms(world, type, terms = {}) {
  const spec = DEAL_TYPES[type];
  const errors = [];
  if (!spec) return { ok: false, errors: ['Tipo di accordo non valido.'], terms: {} };
  const out = { weeks: 0, give: [], take: [], reform: null, payment: 0, note: cleanText(terms.note, 140) };
  if (spec.needsWeeks) { out.weeks = Math.round(Number(terms.weeks)); if (!(out.weeks >= DEAL_LIMITS.minWeeks && out.weeks <= DEAL_LIMITS.maxWeeks)) errors.push(`La durata deve stare tra ${DEAL_LIMITS.minWeeks} e ${DEAL_LIMITS.maxWeeks} settimane.`); }
  const ids = world.territories.map(item => item.id);
  if (spec.needsTerritories) {
    out.give = [...new Set((terms.give ?? []).filter(id => ids.includes(id)))].slice(0, DEAL_LIMITS.maxTerritories);
    out.take = [...new Set((terms.take ?? []).filter(id => ids.includes(id)))].slice(0, DEAL_LIMITS.maxTerritories);
    if (!out.give.length && !out.take.length) errors.push('Indica almeno un territorio in cui una delle due parti rinuncia alla lista.');
    if (out.give.some(id => out.take.includes(id))) errors.push('Un territorio non può essere ceduto da entrambe le parti.');
  }
  if (spec.needsReform) { out.reform = REFORMS.find(item => item.id === terms.reform)?.id ?? null; if (!out.reform) errors.push('Indica la riforma su cui impegnare il voto.'); }
  out.payment = Math.max(0, Math.min(100000 * scaleOf(world), Math.round(Number(terms.payment ?? 0)) || 0));
  return { ok: errors.length === 0, errors, terms: out };
}
export function proposeDeal(input, seat, { type, terms, replyTo = null }) {
  const world = jsonClone(input);
  if (world.status !== 'running') return { ok: false, errors: ['La partita è conclusa.'] };
  const checked = normalizeTerms(world, type, terms);
  if (!checked.ok) return checked;
  if (openDeals(world, seat).length >= DEAL_LIMITS.maxOpen) return { ok: false, errors: ['Troppe trattative aperte: rispondi o ritira quelle in corso.'] };
  const cost = dealCost(type, checked.terms);
  const party = world.parties[seat];
  if (party.res.capital < cost.capital) return { ok: false, errors: [`Servono ${cost.capital} punti di capitale politico per proporre questo accordo.`] };
  world.negSeq = (world.negSeq ?? world.negotiations.length) + 1;
  const entry = { id: `n${world.negSeq}`, type, from: seat, to: other(seat), terms: checked.terms, status: 'proposta', week: world.week, expires: world.week + DEAL_LIMITS.proposalTtl, parent: replyTo, until: null, history: [{ week: world.week, seat, action: replyTo ? 'controproposta' : 'proposta' }] };
  world.negotiations.push(entry);
  world.log.push({ week: world.week, kind: 'trattativa', text: `${party.name} propone: ${DEAL_TYPES[type].label.toLowerCase()} a ${world.parties[other(seat)].name}.` });
  return { ok: true, world, deal: entry };
}
export function respondDeal(input, seat, id, action, counter = null) {
  const world = jsonClone(input);
  const entry = world.negotiations.find(item => item.id === id);
  if (!entry || entry.status !== 'proposta') return { ok: false, errors: ['Proposta non trovata o già conclusa.'] };
  if (world.status !== 'running') return { ok: false, errors: ['La partita è conclusa.'] };
  if (action === 'ritira') {
    if (entry.from !== seat) return { ok: false, errors: ['Solo chi propone può ritirare la proposta.'] };
    entry.status = 'ritirata'; entry.history.push({ week: world.week, seat, action: 'ritirata' });
    return { ok: true, world, deal: entry };
  }
  if (entry.to !== seat) return { ok: false, errors: ['Solo il destinatario può rispondere.'] };
  if (action === 'rifiuta') { entry.status = 'rifiutata'; entry.history.push({ week: world.week, seat, action: 'rifiutata' }); world.log.push({ week: world.week, kind: 'trattativa', text: `${world.parties[seat].name} rifiuta la proposta di ${world.parties[entry.from].name}.` }); return { ok: true, world, deal: entry }; }
  if (action === 'controproposta') {
    entry.status = 'controproposta'; entry.history.push({ week: world.week, seat, action: 'controproposta' });
    const made = proposeDeal(world, seat, { type: counter?.type ?? entry.type, terms: counter?.terms ?? entry.terms, replyTo: entry.id });
    if (!made.ok) { entry.status = 'proposta'; entry.history.pop(); return made; }
    return { ok: true, world: made.world, deal: made.deal };
  }
  if (action !== 'accetta') return { ok: false, errors: ['Azione non valida.'] };
  // acceptance: both pay their costs; everything is checked here, on the server
  const proposer = world.parties[entry.from], me = world.parties[seat];
  const cost = dealCost(entry.type, entry.terms);
  if (proposer.res.capital < cost.capital) return { ok: false, errors: ['Chi propone non ha più il capitale politico necessario.'] };
  if (me.res.capital < Math.min(1, cost.capital)) return { ok: false, errors: ['Non hai il capitale politico necessario per accettare.'] };
  if (cost.treasury > proposer.res.treasury) return { ok: false, errors: ['La tesoreria di chi propone non copre il compenso.'] };
  proposer.res.capital -= cost.capital; proposer.res.treasury -= cost.treasury; me.res.treasury += cost.treasury;
  if (cost.capital) me.res.capital = Math.max(0, me.res.capital - Math.min(1, cost.capital));
  entry.status = 'accettata'; entry.acceptedWeek = world.week;
  entry.until = DEAL_TYPES[entry.type].needsWeeks ? world.week + entry.terms.weeks - 1 : (world.endless ? world.electionWeek : world.config.weeks) + 1;
  entry.history.push({ week: world.week, seat, action: 'accettata' });
  world.deals.push({ id: entry.id, type: entry.type, from: entry.from, to: entry.to, terms: entry.terms, status: 'accettata', until: entry.until, since: world.week, status0: 'accettata' });
  world.log.push({ week: world.week, kind: 'accordo', text: `Accordo firmato: ${DEAL_TYPES[entry.type].label.toLowerCase()} tra ${proposer.name} e ${me.name}${DEAL_TYPES[entry.type].needsWeeks ? `, per ${entry.terms.weeks} settimane` : ''}.` });
  return { ok: true, world, deal: entry };
}
export function revokeDeal(input, seat, id) {
  const world = jsonClone(input);
  const deal = world.deals.find(item => item.id === id && item.status === 'accettata');
  if (!deal || ![deal.from, deal.to].includes(seat)) return { ok: false, errors: ['Accordo non trovato.'] };
  if (world.status !== 'running') return { ok: false, errors: ['La partita è conclusa.'] };
  deal.status = 'revocata'; deal.revokedBy = seat; deal.revokedWeek = world.week;
  const entry = world.negotiations.find(item => item.id === id); if (entry) { entry.status = 'revocata'; entry.history.push({ week: world.week, seat, action: 'revocata' }); }
  const party = world.parties[seat];
  party.stats.reputation = clamp(party.stats.reputation - DEAL_LIMITS.breakReputation);
  party.res.capital = Math.max(0, party.res.capital - DEAL_LIMITS.breakCapital);
  world.parties[other(seat)].stats.reputation = clamp(world.parties[other(seat)].stats.reputation + 1);
  world.log.push({ week: world.week, kind: 'accordo', text: `${party.name} ritira il sostegno: ${DEAL_TYPES[deal.type].label.toLowerCase()} revocato (reputazione −${DEAL_LIMITS.breakReputation}, capitale −${DEAL_LIMITS.breakCapital}).` });
  return { ok: true, world, deal };
}
function settleDeals(world, week, report) {
  const closed = [];
  for (const entry of world.negotiations.filter(item => item.status === 'proposta' && item.expires < week)) { entry.status = 'scaduta'; entry.history.push({ week, seat: null, action: 'scaduta' }); closed.push(entry.id); }
  for (const deal of world.deals.filter(item => item.status === 'accettata' && item.until < week)) {
    deal.status = 'conclusa'; const entry = world.negotiations.find(item => item.id === deal.id); if (entry) { entry.status = 'conclusa'; entry.history.push({ week, seat: null, action: 'conclusa' }); }
    report.public.push({ kind: 'accordo', text: `L’accordo «${DEAL_TYPES[deal.type].label.toLowerCase()}» è scaduto alla fine della sua durata.` }); closed.push(deal.id);
  }
  return closed;
}

// ---------- the views ----------
const publicParty = (world, seat) => {
  const p = world.parties[seat];
  return { seat, kind: p.kind, name: p.name, abbr: p.abbr, color: p.color, logo: p.logo ?? null, leader: p.leader, profile: p.profile, priorities: p.priorities, ...(p.positions ? { positions: p.positions } : {}), ...(p.description ? { description: p.description } : {}), ...(p.orientation ? { orientation: p.orientation } : {}), stats: { reputation: r1(p.stats.reputation), notoriety: r1(p.stats.notoriety) }, org: { members: Math.round(p.org.members / 10) * 10, sections: p.org.sections }, staff: Object.fromEntries(Object.entries(p.staff).map(([role, person]) => [role, { name: person.name }])), slate: Object.fromEntries(Object.entries(p.slate).map(([tid, c]) => [tid, { name: c.name, type: c.type }])), level: p.level, lean: p.lean };
};
const doneView = (world, seat) => { const done = doneOf(world, seat); return { ap: done?.ap ?? 0, left: apLeft(world, seat), count: done?.count ?? 0, items: done?.items ?? [], plan: done?.plan ?? emptyDecisions() }; };
const privateParty = (world, seat) => { const p = world.parties[seat]; return { ...publicParty(world, seat), stats: Object.fromEntries(Object.entries(p.stats).map(([k, v]) => [k, r1(v)])), res: { funds: Math.round(p.res.funds), treasury: Math.round(p.res.treasury), capital: r1(p.res.capital), prep: r1(p.res.prep) }, org: { ...p.org, militants: r1(p.org.militants), members: Math.round(p.org.members) }, slate: p.slate, staff: p.staff, closeness: p.closeness, network: r1(p.network), uses: p.uses, done: doneView(world, seat), missed: p.missed ?? 0, areas: Object.fromEntries(Object.keys(AREAS).map(id => [id, Math.round(areaOf(p, id))])), expertise: p.expertise ?? {}, pending: (p.pending ?? []).map(item => ({ id: item.id, since: item.since, due: item.due, hint: CATALOG[item.id]?.later?.hint ?? '' })) }; };
// What a player may see: everything public (both parties, the published poll, the projection in seats, events, deals, chronicle) and ONLY their own private data. The other plan, the other resources and
// the true shares never leave the server.
export function viewFor(world, seat) {
  const scenario = SCENARIOS[world.config.scenario];
  const seatsProjection = world.election?.seats ?? seatsOfPoll(world);
  const event = world.status === 'running' ? eventOf(world, world.week) : null;
  const next = world.status === 'running' ? eventOf(world, world.week + 1) : null;
  const status = Object.fromEntries(SEATS.map(item => [item, (() => { const s = objectiveStatus(world, item); return { reached: s.reached, value: s.value, target: s.target, detail: s.detail, streak: s.streak ?? null }; })()]));
  return {
    seat, status: world.status, week: world.week, weeks: world.config.weeks, config: world.config, scenario: { id: scenario.id, label: scenario.label, unit: scenario.unit, seats: scenario.seats, bonus: scenario.bonus, threshold: scenario.threshold },
    objective: { ...OBJECTIVES[world.config.objective], reform: world.config.reform ? REFORMS.find(item => item.id === world.config.reform) : null }, mode: MODES[world.config.mode], electionWeek: world.electionWeek,
    territories: world.territories, parties: Object.fromEntries(SEATS.map(item => [item, item === seat ? publicParty(world, item) : doneOf(world, item)?.face ?? publicParty(world, item)])), me: privateParty(world, seat),   // what the other one has done this week is seen when the week closes
    ai: world.ai.map(item => ({ id: item.id, name: item.name, abbr: item.abbr, color: item.color, lean: item.lean })),
    poll: { latest: world.poll.national, territorial: world.poll.territorial, history: world.poll.history.slice(-30) }, seats: seatsProjection, election: world.election, post: world.post, ...(world.laws?.length ? { laws: world.laws } : {}),
    event, nextEvent: next ? { id: next.id, label: next.label, week: next.week } : null, status_by_seat: status, deals: world.deals, negotiations: world.negotiations, govt: world.govt ? { ...world.govt, label: GOVT_PHASES[world.govt.phase]?.label, detail: GOVT_PHASES[world.govt.phase]?.detail, limits: GOVT_LIMITS, need: Math.floor(SCENARIOS[world.config.scenario].seats / 2) + 1 } : null,
    log: world.log.slice(-30), reports: world.reports.slice(-6), myReport: world.private?.[seat]?.report ?? null, winner: world.winner, tiebreaks: world.endless ? ENDLESS_CRITERIA : TIEBREAKS, ...(world.endless ? { endless: endlessView(world), projection: seatsOfPoll(world) } : {}), baseline: baselineNote(world), stateHash: stableHash({ w: world.week, s: world.status, p: world.poll.national })
  };
}
export function optionsFor(world, seat) {
  const party = world.parties[seat];
  const scale = scaleOf(world);
  const event = eventOf(world, world.week);
  const used = usesDone(doneOf(world, seat));
  return {
    ...(world.endless ? { program: { open: programOpen(world, party), cost: PROGRAM_COST } } : {}),
    // (the work of an elected group is offered where a match goes on after a national vote; the Government's own only to a party that has seats)
    activities: DUEL_CATALOG.filter(item => !['seats', 'opposition', 'government'].includes(item.needs) || ((world.endless || world.config.game === 'corsa' || world.election) && (item.needs === 'seats' || world.election?.seats?.[seat]))).map(item => ({ id: item.id, label: item.label, detail: item.detail, category: item.category, cost: activityCost(world, item), effects: item.effects, risk: item.risk, weekly: item.weekly, used: used[item.id] ?? 0, minStats: item.minStats ?? null, blocked: activityBlock(world, seat, item), target: item.target ?? null, targetLabel: item.target ? TARGET_LABELS[item.target] : null, targets: activityTargets(world, seat, item), later: item.later ? { weeks: item.later.weeks, hint: item.later.hint } : null, scale, ...(world.endless ? { tired: Math.round(100 * (1 - tiredness(party, item.id))) } : {}) })),
    event: event ? { id: event.id, label: event.label, detail: event.detail, theme: event.theme, territories: event.territories, responses: event.responses.map(item => ({ id: item.id, label: item.label, cost: costOfResponse(world, item), stats: item.stats })) } : null,
    slate: Object.fromEntries(world.territories.map(t => [t.id, candidatePool(world, seat, t.id)])),
    staff: Object.fromEntries(Object.keys(STAFF).map(role => [role, staffCandidates(world, seat, role)])),
    staffCost: { treasury: Math.round(STAFF_COST.treasury * scale), capital: STAFF_COST.capital },
    ...(world.config.v === 2 ? { bills: { blocked: billBlock(world, seat), cost: { ap: BILL_RULES.ap, capital: BILL_RULES.capital }, list: billBlock(world, seat) ? [] : BILLS.map(item => { const blocked = billBlock(world, seat, item.id); return { id: item.id, label: item.label, theme: item.theme, blocked, ...(blocked ? {} : billSupport(world, seat, item)) }; }) } } : {}),
    courting: world.ai.map(item => ({ id: item.id, name: item.name, lean: item.lean, closeness: party.closeness[item.id] ?? 0, rival: world.parties[other(seat)].closeness[item.id] !== undefined ? 'contattato' : null })),
    contrastCost: Math.round(500 * scale), reformOpen: world.config.objective === 'riforma' && Boolean(world.election) && world.week > world.electionWeek
  };
}
export const rules = Object.freeze({ catalogSize: DUEL_CATALOG.length, WEEKLY_AP });
