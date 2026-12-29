// Deterministic simulation of whole duels, shared by the balance checks: two strategies play the same rules and the same validator as the server (worker-multiplayer.js settleWeeks / aiNegotiate).
import { activityBlock, activityTargets, createDuel, normalizeConfig, objectiveStatus, proposeDeal, prudentDecisions, resolveWeek, respondDeal, rngFor, validateDecisions, SEATS, CATALOG, activityCost, meetsMinStats, normalizeDecisions } from '../../duel/duel-engine.js';
import { aiDecide, aiPlayerSetup, aiProposals, aiRespond } from '../../duel/duel-ai.js';
import { OBJECTIVES, SCENARIOS, DURATIONS, WEEKLY_AP } from '../../duel/duel-rules.js';

// A «random» player: picks affordable activities at random until the points run out (a person clicking without a plan).
function randomDecisions(world, seat, tag) {
  const rand = rngFor(world.seed, 'random', world.week, seat, tag);
  const party = world.parties[seat];
  const left = { ...party.res, ap: WEEKLY_AP }; const plan = normalizeDecisions({}); const used = {};
  const ids = Object.keys(CATALOG).sort(() => rand() - 0.5);
  for (const id of ids) {
    const a = CATALOG[id]; const c = activityCost(world, a);
    if (activityBlock(world, seat, a) || !meetsMinStats(party, a) || (a.weekly && (used[id] ?? 0) >= a.weekly)) continue;
    if (c.ap > left.ap || c.funds > left.funds || c.treasury > left.treasury - 300 || c.capital > left.capital) continue;
    const targets = activityTargets(world, seat, a); plan.activities.push(targets ? { id, target: targets[Math.floor(rand() * targets.length)].id } : { id }); used[id] = (used[id] ?? 0) + 1; left.ap -= c.ap; left.funds -= c.funds; left.treasury -= c.treasury; left.capital -= c.capital;
  }
  return plan;
}
export const STRATEGIES = {
  base: (w, s) => aiDecide(w, s, 'base'), medio: (w, s) => aiDecide(w, s, 'medio'), difficile: (w, s) => aiDecide(w, s, 'difficile'),
  prudente: (w, s) => prudentDecisions(w, s), casuale: (w, s) => randomDecisions(w, s, 'r')
};
const levelOf = strategy => ['base', 'medio', 'difficile'].includes(strategy) ? strategy : 'medio';

export function negotiate(world, strategies) {
  let w = world;
  for (const seat of SEATS) {
    const level = levelOf(strategies[seat]);
    for (const deal of w.negotiations.filter(item => item.status === 'proposta' && item.to === seat)) {
      const answer = aiRespond(w, seat, deal, level);
      const r = respondDeal(w, seat, deal.id, answer.action === 'accetta' ? 'accetta' : 'rifiuta'); if (r.ok) w = r.world;
    }
    for (const offer of aiProposals(w, seat, level)) { const r = proposeDeal(w, seat, offer); if (r.ok) w = r.world; }
  }
  return w;
}

export function playMatch({ seed, scenario, objective, weeks, mode = 'race', strategies, reform = 'sanita-territoriale' }) {
  const cfg = normalizeConfig({ scenario, objective, mode, weeks, turnHours: 24, reform });
  if (!cfg.ok) throw new Error(cfg.errors.join(' '));
  const setups = { A: aiPlayerSetup(`${seed}a`, levelOf(strategies.A)), B: aiPlayerSetup(`${seed}b`, levelOf(strategies.B)) };
  let w = negotiate(createDuel({ seed, config: cfg.config, players: setups }), strategies);
  const trace = []; let guard = 0;
  while (w.status === 'running' && guard++ < 40) {
    const plans = {}; for (const seat of SEATS) { const raw = STRATEGIES[strategies[seat]](w, seat); const check = validateDecisions(w, seat, raw); plans[seat] = check.ok ? check.decisions : prudentDecisions(w, seat); }
    w = resolveWeek(w, plans).world;
    trace.push({ week: w.week, A: objectiveStatus(w, 'A').value, B: objectiveStatus(w, 'B').value });
    if (w.status === 'running') w = negotiate(w, strategies);
  }
  const final = { A: objectiveStatus(w, 'A'), B: objectiveStatus(w, 'B') };
  return { world: w, winner: w.winner, final, trace, reached: SEATS.filter(seat => final[seat].reached) };
}

export const compatible = scenario => Object.values(OBJECTIVES).filter(item => item.scenarios.includes(scenario)).map(item => item.id);
export { OBJECTIVES, SCENARIOS, DURATIONS, SEATS };
