// The endless length of a match, played for WEEKS weeks (default 220) on several seeds, both games: nobody wins by calendar, the votes come back, governments form, fall and are formed again, money, members, stats and the
// size of the save stay within bounds, the events do not repeat close together, no week is without something to do. Prints a table; the assertions are in scripts/check-mp-endless.mjs, which uses `playEndless`.
import { normalizeConfig, normalizePlayer, newMatchConfig, eventOf, optionsFor, validateDecisions, nationalShares } from '../duel/duel-engine.js';
import { aiDecide, aiPlayerSetup } from '../duel/duel-ai.js';
import { PLAYER, aiTrackDecisions, createTrack, fieldNegotiate, stepTrack, trackMetrics } from '../duel/duel-tracks.js';
import { thinHistory } from '../duel/duel-endless.js';
export function playEndless({ seed = 's1', game = 'partito', weeks = 220, level = 'medio' } = {}) {
  const config = newMatchConfig({ game, format: 'async', weeks: 0, asyncHours: 72 }).config, setups = { A: aiPlayerSetup(`${seed}-a`, level, null), B: aiPlayerSetup(`${seed}-b`, level, null) };
  let world = createTrack({ seed, config, seat: 'A', setups }), history = []; const rows = [], events = [], idle = [];
  for (let week = 1; week <= weeks; week++) {
    events.push(eventOf(world, world.week).id);
    const options = optionsFor(world, PLAYER), possible = options.activities.filter(item => !item.blocked).length; if (possible < 10) idle.push(week);
    const plan = aiTrackDecisions(world, level), check = validateDecisions(world, PLAYER, plan); if (!check.ok) throw new Error(`${seed} ${game} settimana ${week}: ${check.errors[0]}`);
    const stepped = stepTrack(world, plan); world = stepped.world; if (world.status !== 'running') throw new Error(`Finita da sola alla settimana ${week}`);
    world = fieldNegotiate(world, { own: true }); history = thinHistory([...history, trackMetrics(world)]);
    const p = world.parties[PLAYER]; rows.push({ week, share: nationalShares(world).A, field: nationalShares(world).B, funds: p.res.funds, treasury: p.res.treasury, capital: p.res.capital, members: p.org.members / p.org.members0, cohesion: p.org.cohesion, conflicts: p.org.conflicts, appeal: 0.3 * p.stats.consensus + 0.3 * p.stats.popularity + 0.2 * p.stats.notoriety + 0.2 * p.stats.reputation, activities: plan.activities.length, bytes: JSON.stringify(world).length });
  }
  return { world, history, rows, events, idle, config };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const weeks = Number(process.env.WEEKS ?? 220);
  for (const game of ['partito', 'corsa']) for (const seed of ['s1', 's2', 's3']) {
    const run = playEndless({ seed, game, weeks }), t = run.world.endless.tally, at = week => run.rows[week - 1];
    console.log(game, seed, 'voti', run.world.endless.votes, 'A', JSON.stringify(t.A), 'B', JSON.stringify(t.B));
    for (const week of [1, 20, 50, 100, 200].filter(item => item <= weeks)) { const r = at(week); console.log('  ', String(week).padStart(3), `quota ${r.share} / ${r.field}`, `fondi ${Math.round(r.funds / 1000)}k tesoreria ${Math.round(r.treasury / 1000)}k capitale ${r.capital}`, `iscritti ×${r.members.toFixed(2)}`, `coesione ${Math.round(r.cohesion)} conflitti ${Math.round(r.conflicts)} attrattiva ${Math.round(r.appeal)}`, `attività ${r.activities}`, `${Math.round(r.bytes / 1024)} KB`); }
  }
}
void normalizeConfig; void normalizePlayer; void aiDecide;
