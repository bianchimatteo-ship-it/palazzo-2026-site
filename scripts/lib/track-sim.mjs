// Deterministic simulation of whole personal tracks (duel/duel-tracks.js), shared by the checks of Multiplayer 2.0: a strategy plays a track with the same validator as the server (worker-mp-tracks.js).
import { normalizeConfig, normalizePlayer, prudentDecisions, validateDecisions } from '../../duel/duel-engine.js';
import { aiPlayerSetup } from '../../duel/duel-ai.js';
import { proposeDeal, respondDeal } from '../../duel/duel-engine.js';
import { aiProposals, aiRespond } from '../../duel/duel-ai.js';
import { createTrack, fieldNegotiate, stepTrack, trackEnd, trackMetrics, weeksPlayed } from '../../duel/duel-tracks.js';
import { STRATEGIES } from './duel-sim.mjs';

export const cfgOf = (game, format, extra = {}) => { const c = normalizeConfig({ game, format, scenario: 'regionale', objective: 'primo-partito', weeks: 12, ...extra }); if (!c.ok) throw new Error(c.errors.join(' ')); return c.config; };
// two human-like setups (generated, validated by the same normalizer as the API)
export function setupsOf(seed, game = 'partito') {
  const mk = (tag, name, abbr) => normalizePlayer({ party: { name, abbr, color: '#2e6b3a' }, profile: tag === 'a' ? 'organizzatore' : 'comunicatore', priorities: ['economia', 'lavoro', 'sanita'], leader: { firstName: tag === 'a' ? 'Anna' : 'Bruno', lastName: 'Prova', gender: tag === 'a' ? 'donna' : 'uomo' }, staff: [] }, 'Prova');
  const a = mk('a', 'Lista Civica Alfa', 'LCA'), b = mk('b', 'Patto Beta Nord', 'PBN');
  if (!a.ok || !b.ok) throw new Error([...a.errors, ...b.errors].join(' '));
  void seed;
  return game === 'corsa' ? { A: a.player, B: { ...a.player, leader: b.player.leader } } : { A: a.player, B: b.player };
}
export const playOf = (strategy, world) => { const raw = STRATEGIES[strategy](world, 'A'); const check = validateDecisions(world, 'A', raw); return check.ok ? check.decisions : prudentDecisions(world, 'A'); };
// plays a track to its end (or to `maxWeeks`), recording the metrics of every week as the server does
// a person who negotiates like the automatic player: answers what the field proposed and proposes what a good plan would (the field answers at once)
export function negotiateAs(world, strategy) {
  const level = ['base', 'medio', 'difficile'].includes(strategy) ? strategy : 'medio';
  let w = world;
  for (const deal of w.negotiations.filter(item => item.status === 'proposta' && item.to === 'A')) { const a = aiRespond(w, 'A', deal, level); const r = respondDeal(w, 'A', deal.id, a.action === 'accetta' ? 'accetta' : 'rifiuta'); if (r.ok) w = r.world; }
  for (const offer of aiProposals(w, 'A', level)) { const r = proposeDeal(w, 'A', offer); if (r.ok) w = r.world; }
  return fieldNegotiate(w);
}
export function playTrack({ seed, config, seat = 'A', setups, strategy = 'medio', maxWeeks = 40, negotiate = false }) {
  let world = createTrack({ seed, config, seat, setups: setups ?? setupsOf(seed, config.game) });
  const history = [];
  if (negotiate) world = negotiateAs(fieldNegotiate(world, { own: true }), strategy);
  for (let i = 0; i < maxWeeks && world.status === 'running'; i++) {
    world = stepTrack(world, playOf(strategy, world)).world;
    if (negotiate && world.status === 'running') world = negotiateAs(fieldNegotiate(world, { own: true }), strategy);
    history.push(trackMetrics(world));
  }
  return { world, history, end: trackEnd(world), played: weeksPlayed(world) };
}
export { aiPlayerSetup };
