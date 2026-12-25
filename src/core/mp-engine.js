// THE ENGINE OF A MULTIPLAYER CAREER, on the server. It is the engine of the career itself (core/store.js), opened on the state of one player at a time: same rules, same activities, same institutions.
//   · nothing of it waits while a career is open: a career is put in, its commands run, it is taken out, in one synchronous step (or over modules already in memory), so two requests never mix;
//   · every command runs SEALED (sealed-run.js): the browser can repeat it and see the same result at once, but what counts is the state that comes out here;
//   · what makes time pass runs with dice mixed with the SECRET of the match: the browser cannot foresee a week.
// The data come from the files of the game through `read(file)` (the assets of the Worker, the disk in the tests).
import { matchPicture, store } from './store.js?v=20261225-9';
import { ensureEngines } from './late-engines.js?v=20261225-9';
import { argsProblem, classOf, weekOptions } from './mp-commands.js?v=20261225-9';
import { publicCard } from './match-metrics.js?v=20261225-9';
import { commandSeed, commandTime, fingerprint, hash32, sealed } from './sealed-run.js?v=20261225-9';
import { loadOptionalRealDocument, loadRealCollections, loadRealDocument, realDatabase, setDataReader } from '../data/repositories/real-data.js?v=20261225-9';
import { PARTY_LINK_COLLECTIONS, governingEntityIds, politicalForces } from '../data/repositories/party-links.js?v=20261225-9';
import { referenceGovernmentSpec } from '../data/repositories/government-reference.js?v=20261225-9';
import { deputiesByRegion } from '../data/repositories/deputies.js?v=20261225-9';
import { setModeRights } from '../data/mode-access.js?v=20261225-9';
import './activity-scenes.js?v=20261225-9';
import './merger-dissolution.js?v=20261225-9';

export const ENGINE_COLLECTIONS = [...new Set(['parties', 'politicalMovements', 'coalitions', 'twoPerThousand', 'realPolls', 'government', 'politicians', 'politicalFigures', 'parliamentaryGroups', ...PARTY_LINK_COLLECTIONS, 'offices', 'territorialUnits', 'municipalities'])];
export const reference = governingIds => ({ twoPerThousand: realDatabase.twoPerThousand ?? [], parties: realDatabase.parties ?? [], movements: realDatabase.politicalMovements ?? [], coalitions: realDatabase.coalitions ?? [], polls: realDatabase.realPolls ?? [], electoralLists: realDatabase.electoralLists ?? [], governingIds, startDate: realDatabase.manifest?.scenarioDate ?? realDatabase.manifest?.snapshotDate });
let ready = false;
export const engineReady = () => ready;
export async function openEngine(read) {
  if (ready) return;
  setDataReader(read);
  await ensureEngines();
  await loadRealCollections(ENGINE_COLLECTIONS);
  const [geography, calendar, population] = [await loadRealDocument('electoralGeography'), await loadRealDocument('localElections'), await loadOptionalRealDocument('municipalPopulation')];
  setModeRights(() => true);   // in a match the scenario belongs to the rules chosen by its players: nobody needs a purchase to accept a challenge, and nobody gains anything from one
  store.setHeadlessVoter?.(false);
  store.setMunicipalPopulation(population); store.setElectoralGeography(geography); store.setLocalCalendar(calendar);
  store.setRealReference(reference(governingEntityIds())); store.setReferenceGovernment(referenceGovernmentSpec()); store.setParliamentaryGroups(realDatabase.parliamentaryGroups ?? []);
  ready = true;
}
// what the pages hand to the engine as they are opened, all at once and always in this order
const PROVIDE = {
  setRealReference: () => store.setRealReference(reference(governingEntityIds())), setReferenceGovernment: () => store.setReferenceGovernment(referenceGovernmentSpec()), setParliamentaryGroups: () => store.setParliamentaryGroups(realDatabase.parliamentaryGroups ?? []),
  initializeParliament: () => store.initializeParliament(realDatabase.parliamentaryGroups ?? []), initializeCommittees: () => store.initializeCommittees(realDatabase.territorialUnits ?? []),
  setTerritorialData: () => store.setTerritorialData({ units: realDatabase.territorialUnits ?? [], municipalities: realDatabase.municipalities ?? [], parties: politicalForces(realDatabase) }),
  syncRealContacts: () => store.syncRealContacts({ politicians: realDatabase.politicians ?? [], groups: realDatabase.parliamentaryGroups ?? [], offices: realDatabase.offices ?? [] }), calibrateSociety: () => store.calibrateSociety(deputiesByRegion(realDatabase.politicians ?? [])),
  setMunicipalPopulation: () => {}, setLocalCalendar: () => {}, setElectoralGeography: () => {}
};
const provideAll = () => { for (const name of ['setReferenceGovernment', 'initializeParliament', 'initializeCommittees', 'setTerritorialData', 'syncRealContacts', 'calibrateSociety']) PROVIDE[name](); };
const cleanMemory = () => { try { globalThis.localStorage?.clear?.(); } catch { /* a storage without clear */ } };
function takeOut() { const state = { ...store.getState(), ui: { activePage: 'panoramica', toast: null }, saveMeta: null }; delete state.exportedAt; return JSON.parse(JSON.stringify(state)); }

// ---------- a new career ----------
// `draft` is the one of the creator of careers: the engine checks it with the same rules. `id` is the public identity of the career in the match.
// `terms` (matchTerms): what is the same for everybody in the match. Every player gets the same seed, the same identity of the career (the dice are drawn from both), the same place, the same role in a party of the same strength: with
// the same decisions two players get the same results, whatever their names, their parties and the seat they took.
export const matchTerms = ({ seed, parties }) => ({ seed, ...matchPicture(parties.map(id => id || 'nuovo')) });
export const matchPrint = ({ state, card }) => fingerprint({ date: state.clock.currentDate, week: state.game.week.index, resources: state.game.resources, stats: card.stats, rank: card.partyRank, support: card.partySupport, committees: card.committees, poll: card.poll, office: card.office?.value ?? null, funds: state.game.party?.org?.treasury ?? null, members: state.game.party?.org?.members ?? null, actions: state.game.week.actions ?? state.game.actions ?? null });
export function createMatchCareer({ draft, id, salt, startedAt, config, terms = null }) {
  if (!ready) throw new Error('Motore non pronto.');
  cleanMemory();
  return sealed(commandSeed(salt, 0, 'inizio'), Date.parse(startedAt), () => {
    store.createCareer({ ...draft, legacyId: null, ...(config.scenario === 'repubblica' ? { modeFamily: 'classica', scenario: null } : { modeFamily: 'alternativa', scenario: config.scenario }), gameMode: 'realistica', difficulty: config.difficulty, pollScenario: null, matchStart: terms }, politicalForces(realDatabase), realDatabase.parliamentaryGroups ?? []);
    provideAll();
    const fresh = store.getState(), from = fresh.career.id;
    let state = JSON.parse(JSON.stringify(takeOut()).split(from).join(id));
    // a career that has just been born and the same one opened again must be identical: what the opening adds (empty lists, defaults) is added now
    for (let i = 0, before = ''; i < 4 && before !== fingerprint(state); i++) { before = fingerprint(state); store.openMatch(state); state = takeOut(); }
    return { state, print: fingerprint(state), card: publicCard(state) };
  });
}

// ---------- the commands ----------
const STREAMS = ['game', 'world', 'society', 'campaign'];
const stir = (state, secret, step) => { const next = { ...state }; for (const key of STREAMS) if (Number.isFinite(next[key]?.rngState)) next[key] = { ...next[key], rngState: (hash32(`${secret}|${step}|${key}|${next[key].rngState}`) || 1) >>> 0 }; return next; };
const messageOf = error => String(error?.message ?? 'Comando non riuscito.').slice(0, 300);
// commands: [{ name, args, step }]. `weeks`: how many weeks the clock of the match still allows. Stops at the first command that is not possible: what came before counts.
export async function runMatchCommands({ state, commands, salt, secret, startedAt, weeks = 0, events = [] }) {
  if (!ready) throw new Error('Motore non pronto.');
  cleanMemory();
  const id = state.career.id, hidden = `m-${hash32(`${secret}|${id}`).toString(36)}`, results = [];
  let left = weeks, usedEvents = false;
  store.openMatch(state);
  for (const { name, args = [], step } of commands) {
    const kind = classOf(name), seed = commandSeed(salt, step, name), now = commandTime(startedAt, step);
    const refuse = (code, message) => results.push({ step, name, ok: false, code, message });
    if (kind === null || kind === 'barred' || kind === 'screen') { refuse('vietato', 'Questa azione non esiste in una partita.'); break; }
    if (kind !== 'world' && argsProblem(args)) { refuse('argomenti', 'I dati dell’azione non sono validi.'); break; }
    const before = store.getState();
    try {
      if (kind === 'world') sealed(seed, now, () => PROVIDE[name]());
      else if (kind === 'week') {
        if (left <= 0) { refuse('calendario', 'Il calendario della partita non permette altre settimane adesso.'); break; }
        const from = before.game?.week?.index ?? 0;
        // what the other players did in the meantime comes in now, when the week closes (once: if the week does not pass, it waits for the next try)
        if (events.length && !usedEvents) events.forEach((item, i) => sealed(commandSeed(salt, `${step}-${i}`, 'evento'), now, () => store.matchEvent(item)));
        const ready = store.getState();
        // the identity the dice are drawn from is another one while time passes, and the generators are stirred with the secret
        const dark = JSON.parse(JSON.stringify(stir(ready, secret, step)).split(id).join(hidden));
        store.openMatch(dark);
        const out = sealed(`${secret}|${seed}`, now, () => name === 'advanceTurn' ? store.advanceTurn(1, weekOptions(args[1] ?? args[0])) : name === 'advanceToDate' ? store.advanceToDate(String(args[0]), { delegate: args[1]?.delegate === true, maxWeeks: Math.min(left, 26) }) : store.fastForwardToElection(String(args[0])));
        const text = JSON.stringify(store.getState()).split(hidden).join(id), after = JSON.parse(text);
        const passed = (after.game?.week?.index ?? from) - from;
        if (passed > left) { store.openMatch(before); refuse('calendario', 'La partita finisce prima di quella data: avanza una settimana alla volta.'); break; }
        left -= passed;
        if (events.length && !usedEvents) { if (passed > 0) usedEvents = true; else { store.openMatch(before); if (out?.blocked || out?.reason) { results.push({ step, name, ok: true, weeks: 0, out: plain(out) }); continue; } } }
        store.openMatch(after);
        results.push({ step, name, ok: true, weeks: passed, out: plain(out) });
        continue;
      } else {
        const done = sealed(seed, now, () => store[name](...args));
        // (the few commands that load a module: it is already in memory, so they end before anything else of the Worker may run)
        if (typeof done?.then === 'function') { store.openMatch(before); await runLoaded(seed, now, () => store[name](...args)); }
      }
      results.push({ step, name, ok: true });
    } catch (error) { store.openMatch(before); refuse('rifiutato', messageOf(error)); break; }
  }
  const after = takeOut();
  return { state: after, print: fingerprint(after), card: publicCard(after), results, weeks: weeks - left, usedEvents };
}
const plain = value => { try { return value === undefined ? null : JSON.parse(JSON.stringify(value)); } catch { return null; } };
// an asynchronous command stays sealed until its last step
async function runLoaded(seed, now, work) { let open; const gate = new Promise(resolve => { open = resolve; }); let out; sealedAsync(seed, now, work).then(value => { out = { value }; open(); }, error => { out = { error }; open(); }); await gate; if (out.error) throw out.error; return out.value; }
async function sealedAsync(seed, now, work) { const { sealOpen } = await import('./sealed-run.js?v=20261225-9'); const close = sealOpen(seed, now); try { return await work(); } finally { close(); } }

// Live matches begin after many weeks entrusted to the staff, and in those weeks two careers of the same strength go two different ways (one party answers a crisis, the other does not). Before the first week played by the players they
// are brought back to the same numbers: the statistics, the money, the party, the relations, the mood of the country, the dice and the weight of every force are the ones of ONE run (the first by name of the party, whatever the seat),
// the weight of the chosen parties the mean of all. Who each one is, his place in the institutions and his own story stay his. The desk is empty for everybody.
const OWN = ['timeline', 'log', 'social', 'party'];
export function equalStart(list) {
  const states = list.map(item => item.state), first = [...states].sort((a, b) => String(a.world.playerPartyId).localeCompare(String(b.world.playerPartyId)) || JSON.stringify(a.game.resources).localeCompare(JSON.stringify(b.game.resources)))[0], copy = value => JSON.parse(JSON.stringify(value));
  const r2 = value => Math.round(value * 100) / 100, chosen = new Set(states.map(s => s.world.playerPartyId)), force = (s, id) => s.world.parties.find(item => item.id === id), share = r2(states.reduce((sum, s) => sum + force(s, s.world.playerPartyId).baseline, 0) / states.length);
  const statsOf = s => new Map(s.dataset.statistics.filter(item => item.subjectId === s.career.playerId).map(item => [item.metric, item.value])), stats = statsOf(first), from = copy(first);
  return states.map(state => {
    const s = copy(state), own = Object.fromEntries(OWN.map(key => [key, s.game[key]]));
    s.game = { ...copy(from.game), ...own, inbox: [], party: { ...copy(from.game.party), partyId: own.party.partyId, label: own.party.label } };
    s.society = copy(from.society);
    for (const item of s.dataset.statistics) if (item.subjectId === s.career.playerId && stats.has(item.metric)) item.value = stats.get(item.metric);
    for (const party of s.world.parties) { const like = chosen.has(party.id) ? null : force(from, party.id); if (chosen.has(party.id)) party.baseline = party.anchor = share; else if (like) Object.assign(party, { baseline: like.baseline, anchor: like.anchor, regional: copy(like.regional), active: like.active, presence: copy(like.presence) }); if (party.isPlayer) party.regional = Object.fromEntries(Object.keys(party.regional).map(region => [region, 0])); }
    Object.assign(s.world, { rngState: from.world.rngState, effects: [], residual: r2(Math.max(0.5, 100 - s.world.parties.filter(item => item.active).reduce((sum, item) => sum + item.baseline, 0) - (s.world.latent ?? []).reduce((sum, item) => sum + (item.support ?? 0), 0))) });
    // The picture always adds up to 100. In a country where the other forces have grown too much, the room comes from them in proportion: without this the same share of a player's party would be shown as 15,4 in one career and 15,3 in the other.
    const others = s.world.parties.filter(item => item.active && !chosen.has(item.id)), latent = s.world.latent ?? [], sum = list => list.reduce((total, item) => total + (item.baseline ?? item.support ?? 0), 0);
    const mine = sum(s.world.parties.filter(item => item.active && chosen.has(item.id))), rest = sum(others) + sum(latent), room = 100 - mine - s.world.residual;
    if (rest > room && room > 0) { const k = room / rest; for (const item of others) { item.baseline *= k; if (Number.isFinite(item.anchor)) item.anchor *= k; item.floor = Math.min(item.floor ?? 0.1, item.baseline); } for (const item of latent) item.support *= k; }
    // the last poll shows the same picture
    const poll = s.world.polls.at(-1), shown = from.world.polls.at(-1); if (poll && shown) { for (const row of poll.results) row.share = chosen.has(row.partyId) ? Math.round(share * 10) / 10 : shown.results.find(item => item.partyId === row.partyId)?.share ?? row.share; poll.others = Math.round(Math.max(0, 100 - poll.results.reduce((sum, row) => sum + row.share, 0)) * 10) / 10; }
    cleanMemory(); store.openMatch(s); const after = takeOut(); return { state: after, print: fingerprint(after), card: publicCard(after) };
  });
}
// The eve of a vote (live matches): the weeks run entrusted to the staff until the candidacies for that vote open, or for a year at most. A blocked calendar leaves the career where it is.
const EVES = 6;
export function reachElection({ state, type, salt, secret, startedAt }) {
  if (!ready) throw new Error('Motore non pronto.');
  // (one date for the whole country: the vote written in the calendar on the first day. If in this country the legislature ends early, its eve is played again with another draw of the server: everybody starts from the same day)
  const next = at => (at.game.elections ?? []).filter(item => item.type === type && item.status !== 'held' && item.electionDate >= at.clock.currentDate).sort((a, b) => a.electionDate.localeCompare(b.electionDate))[0];
  let made = null;
  for (let attempt = 0; attempt < EVES; attempt++) {
    cleanMemory(); store.openMatch(attempt ? stir(state, `${secret}|vigilia`, attempt) : state);
    const planned = next(store.getState())?.electionDate ?? null;
    made = sealed(commandSeed(`${salt}|${secret}${attempt ? `|${attempt}` : ''}`, 0, 'vigilia'), Date.parse(startedAt), () => {
      for (let week = 0; week < 60; week++) {
        const now = store.getState(), vote = next(now);
        if (!vote || now.game.status === 'ended' || vote.windowOpensAt <= now.clock.currentDate) break;
        const out = store.advanceTurn(1, { mode: 'delega', delegate: true }); if (!out.weeks) break;
      }
      const after = takeOut(); return { state: after, print: fingerprint(after), card: publicCard(after), planned: (next(after)?.electionDate ?? null) === planned };
    });
    if (made.planned) break;
  }
  const { planned: _, ...rest } = made; return rest;
}

// ---------- what other players do ----------
export function applyMatchEvents({ state, events, salt, startedAt, step }) {
  if (!ready) throw new Error('Motore non pronto.');
  cleanMemory(); store.openMatch(state);
  events.forEach((event, index) => sealed(commandSeed(salt, `${step}-${index}`, 'evento'), commandTime(startedAt, step), () => store.matchEvent(event)));
  const after = takeOut();
  return { state: after, print: fingerprint(after), card: publicCard(after) };
}
