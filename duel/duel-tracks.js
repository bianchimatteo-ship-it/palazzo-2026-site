// POLITICANDO 2026 — MULTIPLAYER 2.0: the PERSONAL TRACKS of a match. PURE (no clock, no network, no storage): the same (seed, decisions) always give the same track, in Node tests and in the Worker.
//
// The problem it solves: until now two players shared ONE world and ONE week, so each of them had to wait for the other to close every week. A track is the world of ONE player: he advances alone, at his own
// pace, while the other one is offline, and the server keeps the clock of the match (its deadline), not of the week. Two players of a match have two tracks that start from the SAME numbers.
//   · Corsa a Palazzo Chigi : same party, same start; the public events and the dice of every track are DIFFERENT (derived from the seed of the match and of the seat: reproducible, never shared).
//   · Partito contro partito: same scenario, same start AND the same calendar of public events (the world seed is the seed of the match): the two parties meet in the same political year, each plays its own.
// In a track the player is always the seat 'A' of the engine and the other seat ('B') is the FIELD: the other party of the scenario, moved by the same automatic player of the engine at a fixed level that is
// the same for both tracks (it is not an opponent chosen by anybody and it never gets resources the player has not). The direct comparison between the two humans is done by `compareTracks`.
import { createDuel, jsonClone, normalizeDecisions, objectiveStatus, proposeDeal, resolveWeek, respondDeal, rngFor, scheduleEvents, seatsOfPoll, stableHash } from './duel-engine.js';
import { aiDecide, aiPlayerSetup, aiProposals, aiRespond } from './duel-ai.js';
import { GHOST_LEVEL, OBJECTIVES, TIEBREAKS } from './duel-rules.js';
import { ENDLESS, endlessMetrics, nationalWeek, termOf } from './duel-endless.js';

export const TRACK_VERSION = 1;
export const PLAYER = 'A';        // the seat of the player inside his own track
export const FIELD = 'B';         // the seat of the field inside a track
const r1 = value => Math.round(Number(value) * 10) / 10;
export const isTrackConfig = config => Boolean(config) && config.v === 2 && config.resolution === 'tracks';
export const isSharedLive = config => Boolean(config) && config.v === 2 && config.resolution === 'shared';

// The field's setup: for Corsa a neutral party generated from the seed (the same for both tracks); for Partito contro partito the public face of the other player (name, mark, colour, leader) over
// a generated programme, so that the opponent's PRIVATE choices (priorities, profile, staff) never enter the track of the other one.
export function fieldSetup(seed, game, mine, rival = null) {
  const base = aiPlayerSetup(seed, GHOST_LEVEL, mine?.party ?? null);
  if (game !== 'partito' || !rival?.party) return { ...base, kind: 'ai', level: GHOST_LEVEL };
  return { ...base, kind: 'ai', level: GHOST_LEVEL, party: { name: rival.party.name, abbr: rival.party.abbr, color: rival.party.color, ...(rival.party.baselineId ? { baselineId: rival.party.baselineId } : {}) },
    leader: { firstName: rival.leader?.firstName ?? base.leader.firstName, lastName: rival.leader?.lastName ?? '', gender: rival.leader?.gender ?? base.leader.gender, avatar: rival.leader?.avatar ?? null }, lean: rival.party.baselineId ? rival.lean ?? base.lean : base.lean };
}

// The track of the participant `seat` ('A' or 'B' of the match). `setups` are the two normalized setups of the match by participant seat.
export function createTrack({ seed, config, seat, setups }) {
  const rivalSeat = seat === 'A' ? 'B' : 'A';
  const mine = { ...setups[seat], kind: 'human' };
  const world = createDuel({ seed, config: jsonClone(config), players: { [PLAYER]: mine, [FIELD]: fieldSetup(seed, config.game, mine, setups[rivalSeat]) } });
  if (config.game === 'corsa') { world.seed = `${seed}|corsa|${seat}`; if (!world.endless) world.events = scheduleEvents(world); }   // the same start, a different year
  // in «Partito contro partito» the party that stands for the rival inside this world must never end MY track by reaching the goal: only the goal of the participant counts (see stepTrack)
  if (config.game === 'partito') world.config.mode = 'deadline';
  world.track = { v: TRACK_VERSION, game: config.game, seat };
  return world;
}

// The decisions of an AI seat for ITS OWN track: the track of the AI is a world like any other (the AI is the «player» of it, the ghost field is its rival), decided on the server by the same function the
// field uses, at the level of the training. Nothing of this ever reaches the browser: the second track of a match against the computer is never simulated on the client.
export const aiTrackDecisions = (world, level) => aiDecide(world, PLAYER, level);

// A match without a length needs somebody in front who changes his plans and looks for a majority: the field plays at the middle level there (the same for both players), at the usual one in every other match.
const fieldLevel = world => world.endless ? 'medio' : GHOST_LEVEL;
// One week of the player's track: the field decides from the public state at the start of the week (the same function it always uses), then the engine closes the week.
export function stepTrack(world, decisions) {
  if (world.status !== 'running') throw new Error('Il tuo percorso è concluso.');
  const field = aiDecide(world, FIELD, fieldLevel(world));
  const resolved = resolveWeek(world, { [PLAYER]: normalizeDecisions(decisions), [FIELD]: field });
  const next = resolved.world;
  if (next.track?.game === 'partito' && !next.track.reachedWeek && !next.endless) {
    // the goal of the participant, checked after the week as the engine does for the government (the election has to be over)
    const week = weeksPlayed(next), status = objectiveStatus(next, PLAYER);
    const phaseOpen = next.config.objective !== 'governo' || (next.election && week > next.election.week);
    if (status.reached && phaseOpen) {
      next.track.reachedWeek = week;
      next.status = 'finished';
      next.winner = { seat: PLAYER, reason: 'obiettivo', week, objective: status.detail, tiebreak: null };
    } else if (next.status === 'finished') {
      next.winner = { seat: PLAYER, reason: 'scadenza', week, objective: status.detail, tiebreak: null };   // the weeks are over: the comparison with the other track is the match's, not this world's
    }
  }
  return { world: next, report: resolved.report };
}

// The field answers the proposals the player made to it (at once, like any automatic party) and, only when `own` is true, makes its own at the start of a week. The same functions of the engine that an
// automatic player always uses; the answer never reads anything private of the player.
export function fieldNegotiate(world, { own = false } = {}) {
  let w = world;
  for (const deal of w.negotiations.filter(item => item.status === 'proposta' && item.to === FIELD)) {
    const answer = aiRespond(w, FIELD, deal, fieldLevel(w));
    const r = respondDeal(w, FIELD, deal.id, answer.action === 'accetta' ? 'accetta' : 'rifiuta');
    if (r.ok) w = r.world;
  }
  if (own) for (const offer of aiProposals(w, FIELD, fieldLevel(w))) { const r = proposeDeal(w, FIELD, offer); if (r.ok) w = r.world; }
  return w;
}
export const weeksPlayed = world => world.status === 'running' ? world.week - 1 : world.week;
// How the track stands, in the values the comparison uses (the same order of criteria as a duel: value of the objective, votes, seats, reputation).
export function trackMetrics(world) {
  const status = objectiveStatus(world, PLAYER);
  const national = world.election?.national ?? world.poll.national;
  const seats = world.election?.seats ?? seatsOfPoll(world);
  return { week: weeksPlayed(world), value: r1(status.value ?? 0), target: status.target ?? null, reached: Boolean(status.reached), share: r1(national[PLAYER] ?? 0), seats: seats[PLAYER] ?? 0, rep: r1(world.parties[PLAYER].stats.reputation ?? 0), phase: world.govt?.phase ?? null, ...(world.endless ? endlessMetrics(world, PLAYER) : {}) };
}
// what the other player may see of a track: how far, how close to the goal, never the resources, the plans or the exact numbers of a party
export function trackProgress(world) {
  const status = objectiveStatus(world, PLAYER);
  if (world.endless) { const inTerm = (world.week - 1) % ENDLESS.term + 1; return { pct: Math.round(100 * inTerm / ENDLESS.term), phase: world.govt?.phase ?? null, week: weeksPlayed(world), weeks: 0, reached: false, objective: world.config.objective, term: termOf(world.week), nextVote: nationalWeek(world.week), tally: world.endless.tally[PLAYER], governing: world.endless.executive?.seat === PLAYER }; }
  const need = status.target ?? 1;
  const g = world.govt;
  const reached = Boolean(status.reached) || Boolean(world.track?.reachedWeek);
  let pct = Math.round(100 * Math.min(1, (status.value ?? 0) / need));
  if (reached) pct = 100;
  else if (world.config.objective === 'governo') {
    if (!g) pct = Math.round(35 * Math.min(1, (status.value ?? 0) / need));
    else if (g.phase === 'consultazioni') pct = 40;
    else if (g.phase === 'incarico') pct = g.holder === PLAYER ? 50 + (g.program ? 20 : 0) + (g.nominated ? 20 : 0) : 30;
    else pct = 0;
  } else if (world.config.objective === 'primo-partito') {
    const poll = world.poll.national, leader = Math.max(1, ...Object.entries(poll).filter(([id]) => id !== PLAYER).map(([, v]) => v));
    pct = (status.streak ?? 0) >= 1 ? 75 : Math.round(Math.min(70, 70 * Math.min(1, (poll[PLAYER] ?? 0) / leader) ** 2));
  } else pct = Math.min(95, pct);
  return { pct: Math.max(0, Math.min(100, pct)), phase: g?.phase ?? null, week: weeksPlayed(world), weeks: world.config.weeks, reached, objective: world.config.objective };
}

// How a finished engine world ends a personal track: the player reached the goal (he wins the match at once), the field got there first (the track is over without a win), or the weeks are over.
export function trackEnd(world) {
  if (world.status !== 'finished') return { state: 'running' };
  const w = world.winner;
  if (w?.seat === PLAYER && w.reason === 'obiettivo') return { state: 'reached', week: w.week, detail: w.objective };
  if (w?.seat === FIELD && w.reason === 'obiettivo' && world.track?.game === 'corsa') return { state: 'lost-race', week: w.week, detail: w.objective };
  return { state: 'completed', week: w?.week ?? world.week, detail: w?.objective ?? '' };
}

// ---------- the comparison of two tracks ----------
// Used when nobody has reached the goal at the deadline (or both tracks are over). The weeks played are NEVER a criterion: the two tracks are compared at the same point, the most advanced week that BOTH have
// played (a player who ran ahead keeps no advantage from it, a player who is behind does not lose for it), with the criteria of the engine in the same order. Only an absolute tie goes to the
// deterministic draw of the seed of the match, which is published when the match ends and can be recomputed by anyone (`tiebreakDraw`).
export const tiebreakDraw = seed => rngFor(seed, 'mp-tiebreak')() < 0.5 ? 'A' : 'B';
const KEYS = ['value', 'share', 'seats', 'rep'];
const entryAt = (history, week) => [...history].reverse().find(item => item.week <= week) ?? null;
export function compareTracks({ seed, tracks }) {
  const played = { A: tracks.A.played ?? 0, B: tracks.B.played ?? 0 };
  if (played.A === 0 && played.B === 0) return { winner: null, reason: 'annullata', referenceWeek: 0, played, metrics: { A: null, B: null }, deciding: null, tiebreak: null };
  if (played.A === 0 || played.B === 0) {
    const winner = played.A === 0 ? 'B' : 'A';
    return { winner, reason: 'inattivita', referenceWeek: 0, played, metrics: { A: null, B: null }, deciding: null, tiebreak: null };
  }
  const referenceWeek = Math.min(played.A, played.B);
  const metrics = { A: entryAt(tracks.A.history, referenceWeek), B: entryAt(tracks.B.history, referenceWeek) };
  let deciding = null;
  for (let i = 0; i < KEYS.length && deciding === null; i++) if (metrics.A[KEYS[i]] !== metrics.B[KEYS[i]]) deciding = i;
  if (deciding !== null) {
    const key = KEYS[deciding];
    return { winner: metrics.A[key] > metrics.B[key] ? 'A' : 'B', reason: 'punti', referenceWeek, played, metrics, deciding, tiebreak: TIEBREAKS[deciding] };
  }
  return { winner: tiebreakDraw(seed), reason: 'punti', referenceWeek, played, metrics, deciding: 4, tiebreak: TIEBREAKS[4], drawnFrom: stableHash({ seed, t: 'mp-tiebreak' }) };
}
export const CRITERIA = Object.freeze(KEYS);
export { OBJECTIVES };
