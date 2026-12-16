// POLITICANDO 2026 — PARTITO CONTRO PARTITO: the AI opponent. It plays by the SAME rules and the SAME validator as a person: it gets the same action points, funds, treasury and political capital, the same
// weekly limits and the same public information (the published poll, the public events, the deals). It never reads the other party's private plan or resources: `redactedWorld` replaces everything private
// of the rival with what is public, and scripts/check-duel-ai.mjs proves that changing the rival's secrets changes nothing. The levels only change the QUALITY of the decisions, never the resources.
import { CATALOG, SEATS, meetsMinStats, activityCost, candidatePool, clamp, eventOf, jsonClone, nationalShares, normalizeDecisions, optionsFor, other, prudentDecisions, resolveWeek, rngFor, validateDecisions, blocFor, proposeDeal, respondDeal, normalizeTerms, dealCost, seatsOfPoll, stableHash } from './duel-engine.js';
import { SCENARIOS, WEEKLY_AP, DEAL_TYPES, REFORMS } from './duel-rules.js';

const NAMES = ['Nuova Alleanza Civica', 'Primavera Italiana', 'Orizzonte Democratico', 'Patto per il Territorio', 'Italia Concreta', 'Rete dei Comuni'];
const FIRST = ['Marco', 'Giulia', 'Luca', 'Elena', 'Paolo', 'Sara'], LAST = ['Rinaldi', 'Moretti', 'Bellini', 'Ferraro', 'Colombo', 'Greco'];
const THEMES = ['economia', 'lavoro', 'sanita', 'scuola', 'ambiente', 'sicurezza', 'infrastrutture', 'fisco'];
export function aiPlayerSetup(seed, level = 'medio') {
  const rand = rngFor(seed, 'ai-setup');
  const name = NAMES[Math.floor(rand() * NAMES.length)];
  const priorities = [...THEMES].sort(() => rand() - 0.5).slice(0, 3);
  return { kind: 'ai', level, party: { name, abbr: name.split(' ').map(w => w[0]).join('').slice(0, 4).toUpperCase(), color: '#6b4aa8' }, leader: { firstName: FIRST[Math.floor(rand() * 6)], lastName: LAST[Math.floor(rand() * 6)], gender: rand() < 0.5 ? 'uomo' : 'donna', avatar: null }, profile: ['organizzatore', 'comunicatore', 'negoziatore'][Math.floor(rand() * 3)], priorities, staff: ['portavoce', 'tesoriere'], lean: Math.round((rand() * 1.2 - 0.6) * 100) / 100 };
}

// The world as the party `seat` is allowed to know it: its own state in full, the other party's public face and estimates, the published polls instead of the true shares.
export function redactedWorld(world, seat) {
  const w = jsonClone(world);
  const rival = other(seat);
  const scenario = SCENARIOS[w.config.scenario];
  const p = w.parties[rival];
  p.stats = { consensus: 40, popularity: 40, notoriety: p.stats.notoriety, reputation: p.stats.reputation, influence: 30, experience: 30 };
  p.res = { funds: scenario.funds, treasury: scenario.treasury, capital: 6, prep: 10 };
  p.org = { ...p.org, members: p.org.members0, militants: p.org.militants0, cohesion: 60, discipline: 55, communication: 40, conflicts: 20 };
  p.closeness = {}; p.heat = []; p.afflictions = []; p.uses = {}; p.supportBonus = 0;
  for (const t of w.territories) { w.latent[t.id] = { ...w.poll.territorial[t.id] }; }
  w.private = { A: {}, B: {} };
  return w;
}

const WEIGHTS = { popularity: 0.5, consensus: 0.6, notoriety: 0.34, reputation: 0.32, influence: 0.08, experience: 0.05 };
function valueOf(world, party, activity, level, rand) {
  const e = activity.effects; const scale = SCENARIOS[world.config.scenario].scale;
  let v = 0;
  for (const [k, n] of Object.entries(e.stats ?? {})) v += (WEIGHTS[k] ?? 0) * n * (1 - party.stats[k] / 130);
  const toElection = world.electionWeek ? world.electionWeek - world.week : 99;
  v += (e.prep ?? 0) * (toElection <= 8 ? 0.1 : 0.04);
  v += (e.party?.support ?? 0) * 0.25;
  const o = e.org ?? {};
  v += (o.members ?? 0) * 0.28 + (o.militants ?? 0) * 0.12 + (o.cohesion ?? 0) * 0.05 + (o.section ? 0.5 : 0) + (o.communication ? 0.4 : 0) + (o.discipline ?? 0) * 0.02 - (o.conflicts ?? 0) * 0.004;
  v += (e.capital ?? 0) * 0.5;
  const moneyNeed = party.res.treasury < 1500 * scale ? 2 : 1;
  v += ((e.funds ?? 0) + (o.treasury ?? 0)) / scale * 0.0006 * moneyNeed + (e.fundsFrom ? 0.5 : 0);
  v += Object.values(e.relations ?? {}).reduce((s, n) => s + Math.abs(n), 0) * 0.02;
  const c = activityCost(world, activity);
  v -= (c.funds + c.treasury) / scale * 0.0007 + c.capital * 0.45;
  const noise = level === 'base' ? 1.6 : level === 'medio' ? 0.12 : 0.04;
  return v * (1 + (rand() - 0.5) * 2 * noise);
}

function planActivities(world, seat, level, rand, reserveAp = 0) {
  const party = world.parties[seat];
  const scale = SCENARIOS[world.config.scenario].scale;
  const left = { funds: party.res.funds, treasury: party.res.treasury, capital: party.res.capital, ap: (level === 'base' ? 4 : WEEKLY_AP) - reserveAp };
  const ranked = Object.values(CATALOG).filter(a => meetsMinStats(party, a)).map(a => ({ a, v: valueOf(world, party, a, level, rand) })).filter(x => x.v > 0).sort((x, y) => (y.v / Math.max(1, y.a.cost.ap ?? 0)) - (x.v / Math.max(1, x.a.cost.ap ?? 0)));
  const chosen = []; const used = {};
  const keepFunds = level === 'base' ? 0 : 150 * scale;
  for (let pass = 0; pass < 3; pass++) {
    for (const { a } of ranked) {
      const c = activityCost(world, a);
      if (chosen.length >= 10) break;
      if (a.weekly && (used[a.id] ?? 0) >= a.weekly) continue;
      if (!a.weekly && (used[a.id] ?? 0) >= 2 && level !== 'base') continue;
      if (c.ap > left.ap || c.funds > left.funds - keepFunds || c.treasury > left.treasury - 300 * scale || c.capital > left.capital - (level === 'base' ? 0 : 1)) continue;
      chosen.push({ id: a.id }); used[a.id] = (used[a.id] ?? 0) + 1;
      left.ap -= c.ap; left.funds -= c.funds; left.treasury -= c.treasury; left.capital -= c.capital;
    }
  }
  return { chosen, left };
}

// One week of the AI. `level` changes the quality of the choices. The result is validated like any other plan.
export function aiDecide(world, seat, level = 'medio') {
  const w = redactedWorld(world, seat);
  const rand = rngFor(world.seed, 'ai-plan', world.week, seat, level);
  const base = buildPlan(w, seat, level, rand);
  let plan = base;
  if (level === 'difficile') {
    let best = null;
    for (let i = 0; i < 18; i++) {
      const r = rngFor(world.seed, 'ai-plan-sample', world.week, seat, i);
      const candidate = i === 0 ? base : buildPlan(w, seat, 'medio', r, i);
      const check = validateDecisions(w, seat, candidate);
      if (!check.ok) continue;
      const rivalPlan = buildPlan(w, other(seat), 'medio', rngFor(world.seed, 'ai-rival', world.week, i));
      const rivalCheck = validateDecisions(w, other(seat), rivalPlan);
      let outcome;
      try { outcome = resolveWeek(w, { [seat]: check.decisions, [other(seat)]: rivalCheck.ok ? rivalCheck.decisions : prudentDecisions(w, other(seat)) }).world; } catch { continue; }
      const nat = outcome.poll.national;
      const me = outcome.parties[seat];
      const score = (nat[seat] ?? 0) - (nat[other(seat)] ?? 0) * 0.6 + me.res.prep * 0.01 + Math.min(0, me.res.treasury) * 0.001 + me.res.capital * 0.03;
      if (!best || score > best.score) best = { score, plan: check.decisions };
    }
    if (best) plan = best.plan;
  }
  const check = validateDecisions(world, seat, plan);
  return check.ok ? check.decisions : validateDecisions(world, seat, prudentDecisions(world, seat)).decisions;
}

function buildPlan(world, seat, level, rand, variant = 0) {
  const party = world.parties[seat];
  const scale = SCENARIOS[world.config.scenario].scale;
  const plan = normalizeDecisions({});
  const event = eventOf(world, world.week);
  let reserve = 0;
  const left = { treasury: party.res.treasury, capital: party.res.capital };
  // the public event: the best answer, unless the level is too low to care
  if (event && (level !== 'base' || rand() < 0.5)) {
    let best = null;
    for (const r of event.responses) {
      const cost = { ap: r.cost?.ap ?? 0, treasury: Math.round((r.cost?.treasury ?? 0) * scale), capital: r.cost?.capital ?? 0 };
      if (cost.treasury > left.treasury - 300 * scale || cost.capital > left.capital) continue;
      const v = Object.entries(r.stats ?? {}).reduce((s, [k, n]) => s + (WEIGHTS[k] ?? 0) * n, 0) * (party.priorities.includes(event.theme) ? 1.4 : 1) - cost.treasury / scale * 0.001 - cost.capital * 0.4 - cost.ap * 0.25 + variant * 0.01 * (rand() - 0.5);
      if (!best || v > best.v) best = { r, v, cost };
    }
    if (best && best.v > 0) { plan.respond = { eventId: event.id, responseId: best.r.id }; reserve += best.cost.ap; left.treasury -= best.cost.treasury; left.capital -= best.cost.capital; }
  }
  // the territory: where the published poll leaves the most to gain
  if (level !== 'base') {
    let pick = null;
    for (const t of world.territories) {
      const mine = world.poll.territorial?.[t.id]?.[seat] ?? 0, theirs = world.poll.territorial?.[t.id]?.[other(seat)] ?? 0;
      const gain = t.weight * (1 + Math.max(0, theirs - mine) * 0.05 + (level === 'difficile' ? (variant % 3) * 0.02 * (rand() - 0.2) : 0));
      if (!pick || gain > pick.gain) pick = { t, gain };
    }
    const theme = event?.theme && party.priorities.includes(event.theme) ? event.theme : party.priorities[Math.floor(rand() * 3)];
    plan.focus = { territory: pick.t.id, theme };
  }
  // contacts with the AI parties that stand closest (the ones that can make a majority)
  const bloc = blocFor(world, seat);
  if (level !== 'base' && left.capital >= 3 && reserve + 2 <= WEEKLY_AP - 3) {
    const nearest = [...world.ai].filter(item => Math.abs(item.lean - party.lean) <= 1.1).sort((a, b) => Math.abs(a.lean - party.lean) - Math.abs(b.lean - party.lean) || (a.id < b.id ? -1 : 1));
    const count = bloc.majority ? 0 : level === 'difficile' ? 2 : 1;
    for (const item of nearest.slice(0, count)) if ((world.parties[other(seat)].closeness?.[item.id] ?? 0) < (party.closeness[item.id] ?? 0) + 6) { plan.court.push(item.id); reserve += 1; left.capital -= 1; }
  }
  // a contrast campaign when behind and rich enough
  if (level === 'difficile' && left.treasury > 4000 * scale && (world.poll.national[other(seat)] ?? 0) > (world.poll.national[seat] ?? 0) && world.week % 3 === 0 && reserve < 4) {
    plan.contrast = { territory: world.territories.slice().sort((a, b) => b.weight - a.weight)[0].id }; reserve += 1; left.treasury -= 500 * scale;
  }
  // the candidates: improve the list in the heaviest territory while the treasury can bear it
  if (level !== 'base' && world.week <= 3) {
    const t = world.territories.slice().sort((a, b) => b.weight - a.weight)[0];
    const pool = candidatePool(world, seat, t.id).filter(item => item.cost <= left.treasury - 3000 * scale).sort((a, b) => b.strength - a.strength);
    if (pool[0] && pool[0].strength > (party.slate[t.id]?.strength ?? 0) + 4) { plan.slate[t.id] = pool[0].id; left.treasury -= pool[0].cost; }
  }
  // the reform, when it is the aim and the election is over
  if (world.config.objective === 'riforma' && world.election && world.week > world.electionWeek && left.capital >= 3 && reserve + 2 <= WEEKLY_AP) { plan.reform = true; reserve += 2; left.capital -= 3; }
  const { chosen } = planActivities(world, seat, level, rand, reserve);
  plan.activities = chosen;
  return plan;
}

// ---------- deals ----------
export function aiProposals(world, seat, level) {
  if (level === 'base' || world.status !== 'running') return [];
  const bloc = blocFor(world, seat);
  const out = [];
  const phase = world.config.objective;
  const openMine = world.negotiations.filter(item => item.status === 'proposta' && [item.from, item.to].includes(seat));
  if (openMine.length) return [];
  if (['governo', 'maggioranza'].includes(phase) && !bloc.majority && (world.week % 2 === 0)) {
    const seats = world.election?.seats ?? seatsOfPoll(world);
    if ((seats[other(seat)] ?? 0) > 0) out.push({ type: phase === 'governo' ? 'governo' : 'alleanza', terms: { weeks: 6, give: [world.territories[0].id], take: [], payment: 0, note: 'Proposta del partito controllato dall’AI' } });
  }
  if (phase === 'riforma' && world.election && world.week > world.electionWeek) out.push({ type: 'voto', terms: { reform: world.config.reform, payment: Math.round(1000 * SCENARIOS[world.config.scenario].scale), weeks: 0 } });
  return out.slice(0, 1);
}
// The answer of the AI to a proposal: a number the engine can verify (how much the accord adds to its bloc against what it costs), softened or hardened by the level.
export function aiRespond(world, seat, deal, level) {
  const party = world.parties[seat];
  const seats = world.election?.seats ?? seatsOfPoll(world);
  const mine = seats[seat] ?? 0, theirs = seats[other(seat)] ?? 0;
  const rand = rngFor(world.seed, 'ai-deal', world.week, deal.id);
  const cost = dealCost(deal.type, deal.terms);
  if (cost.capital > party.res.capital) return { action: 'rifiuta', why: 'Capitale politico insufficiente.' };
  let value = 0;
  if (deal.type === 'alleanza') value = (theirs / Math.max(1, mine + theirs)) * 2 - 0.9 + (deal.terms.take.length - deal.terms.give.length) * 0.15;
  if (deal.type === 'sostegno') value = deal.to === seat ? 0.6 : -0.4;
  if (deal.type === 'governo') value = mine >= theirs ? 0.5 : 0.15;
  if (deal.type === 'voto') value = (deal.terms.payment / Math.max(1, party.res.treasury)) * 3 - 0.2;
  value += (party.stats.reputation - 50) * 0.004;
  if (level === 'base') value += (rand() - 0.5) * 1.2;
  if (level === 'difficile') value -= 0.1;
  return value > 0.05 ? { action: 'accetta', why: 'Condizioni vantaggiose.' } : { action: 'rifiuta', why: 'Condizioni non vantaggiose.' };
}
export const aiStamp = world => stableHash({ w: world.week, s: world.seed });
