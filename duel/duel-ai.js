// POLITICANDO 2026 — PARTITO CONTRO PARTITO: the AI opponent. It plays by the SAME rules and the SAME validator as a person: it gets the same action points, funds, treasury and political capital, the same
// weekly limits and the same public information (the published poll, the public events, the deals). It never reads the other party's private plan or resources: `redactedWorld` replaces everything private
// of the rival with what is public, and scripts/check-duel-ai.mjs proves that changing the rival's secrets changes nothing. The levels only change the QUALITY of the decisions, never the resources (every level has the same 6 action points every week: scripts/check-duel-balance.mjs proves it).
import { staffCandidates, partyClash, activityBlock, activityTargets, PROGRAM_COST, programOpen, CATALOG, SEATS, meetsMinStats, activityCost, candidatePool, clamp, eventOf, jsonClone, nationalShares, normalizeDecisions, optionsFor, other, prudentDecisions, resolveWeek, rngFor, validateDecisions, blocFor, proposeDeal, respondDeal, normalizeTerms, dealCost, seatsOfPoll, stableHash, billBlock, billSupport } from './duel-engine.js';
import { ENDLESS, tiredness } from './duel-endless.js';
import { SCENARIOS, WEEKLY_AP, DEAL_TYPES, REFORMS, GOVT_LIMITS, STAFF, STAFF_COST, BILLS } from './duel-rules.js';
import { BILL_RULES, billOptions, LAW_OPS } from './duel-laws.js';
import { serviceCost, servicesOf, serviceBlock } from './duel-services.js';

const NAMES = ['Nuova Alleanza Civica', 'Primavera Italiana', 'Orizzonte Democratico', 'Patto per il Territorio', 'Italia Concreta', 'Rete dei Comuni'];
const FIRST = ['Marco', 'Giulia', 'Luca', 'Elena', 'Paolo', 'Sara'], LAST = ['Rinaldi', 'Moretti', 'Bellini', 'Ferraro', 'Colombo', 'Greco'];
const THEMES = ['economia', 'lavoro', 'sanita', 'scuola', 'ambiente', 'sicurezza', 'infrastrutture', 'fisco'];
export function aiPlayerSetup(seed, level = 'medio', avoid = null) {
  const rand = rngFor(seed, 'ai-setup');
  // never the name or the mark of the human party it plays against (nor of an established party): the next free name of the list is taken
  const start = Math.floor(rand() * NAMES.length);
  let name = NAMES[start];
  for (let i = 0; i < NAMES.length; i++) { const pick = NAMES[(start + i) % NAMES.length]; const abbr = pick.split(' ').map(w => w[0]).join('').slice(0, 4).toUpperCase(); if (!partyClash(pick, abbr, avoid ? [avoid] : [])) { name = pick; break; } }
  const priorities = [...THEMES].sort(() => rand() - 0.5).slice(0, 3);
  const first = Math.floor(rand() * 6), last = Math.floor(rand() * 6);
  rand();   // one draw kept in the sequence: the setups of the seeds already played stay the same
  const leader = { firstName: FIRST[first], lastName: LAST[last], gender: first % 2 ? 'donna' : 'uomo', avatar: null };   // the names of the list alternate: the gender is the one of the name
  return { kind: 'ai', level, party: { name, abbr: name.split(' ').map(w => w[0]).join('').slice(0, 4).toUpperCase(), color: '#6b4aa8' }, leader, profile: ['organizzatore', 'comunicatore', 'negoziatore'][Math.floor(rand() * 3)], priorities, staff: ['portavoce', 'tesoriere'], lean: Math.round((rand() * 1.2 - 0.6) * 100) / 100 };
}

// The world as the party `seat` is allowed to know it: its own state in full, the other party's public face and estimates, the published polls instead of the true shares.
export function redactedWorld(world, seat) {
  const w = jsonClone(world);
  w.seed = `ai-${stableHash(`${world.seed}|${seat}`)}`;   // the real seed decides the elections: the AI gets only a one-way derivative, good for its own habits
  if (world.endless) w.events = [eventOf(world, world.week), eventOf(world, world.week + 1)];   // the public events of this week and of the next one, as every player sees them
  w.services = servicesOf(world, rngFor);   // the services of the territories are public
  const rival = other(seat);
  const scenario = SCENARIOS[w.config.scenario];
  const p = w.parties[rival];
  p.stats = { consensus: 40, popularity: 40, notoriety: p.stats.notoriety, reputation: p.stats.reputation, influence: 30, experience: 30 };
  p.res = { funds: scenario.funds, treasury: scenario.treasury, capital: 6, prep: 10 };
  p.org = { ...p.org, members: p.org.members0, militants: p.org.militants0, cohesion: 60, discipline: 55, communication: 40, conflicts: 20 };
  if (p.done) { p.stats.notoriety = p.done.face.stats.notoriety; p.stats.reputation = p.done.face.stats.reputation; p.done = undefined; }   // what the other party did this week is not known yet
  p.areas = undefined; p.expertise = undefined; p.pending = undefined; p.setback = undefined; p.credit = undefined;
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
  // a contact with a group is worth the seats it can bring: much while a majority is missing, little otherwise; a course pays when its subject comes back
  if (e.contacts) v += level !== 'base' && world.config.objective === 'governo' && !(world.govt && blocFor(world, party.seat, 'government').majority) ? 1.1 : 0.2;
  if (e.sector) v += 0.35;
  if (e.groups || e.government) v += 0.3; if (e.group) v += e.group.support * 0.05;
  if (activity.later) v += 0.15;
  if (world.endless && v > 0) v *= tiredness(party, activity.id);
  const c = activityCost(world, activity);
  v -= (c.funds + c.treasury) / scale * 0.0007 + c.capital * 0.45;
  const noise = level === 'base' ? 1.6 : level === 'medio' ? 0.12 : 0.04;
  return v * (1 + (rand() - 0.5) * 2 * noise);
}

// Who or what an activity is aimed at: the area that feels most left out, the group that thinks alike and has seats, the subject of the next event or the first priority not learnt yet.
function aiTarget(world, seat, activity, nth = 0) {
  const party = world.parties[seat], list = activityTargets(world, seat, activity);
  if (activity.target === 'area') return [...list].sort((a, b) => a.value - b.value || (a.id < b.id ? -1 : 1))[nth % list.length].id;
  if (activity.target === 'theme') { const next = eventOf(world, world.week + 1)?.theme; return next && party.priorities.includes(next) ? next : [...party.priorities].sort((a, b) => (party.expertise?.[a] ?? 0) - (party.expertise?.[b] ?? 0))[0]; }
  const seats = world.election?.seats ?? seatsOfPoll(world), worth = id => { const group = world.ai.find(item => item.id === id), near = 1.2 - Math.min(1.1, Math.abs(group.lean - party.lean)); return near * (seats[id] ?? 0) * ((party.closeness[id] ?? 0) < 3.5 ? 1 : 0.1); };
  return [...list].sort((a, b) => worth(b.id) - worth(a.id) || (a.id < b.id ? -1 : 1))[nth % list.length].id;
}
const GROUP_RESERVE = 5;   // the capital a party keeps for the programme, the ministers and the contacts between leaders before it spends on single meetings
function planActivities(world, seat, level, rand, reserveAp = 0) {
  const party = world.parties[seat];
  const scale = SCENARIOS[world.config.scenario].scale;
  const left = { funds: party.res.funds, treasury: party.res.treasury, capital: party.res.capital, ap: WEEKLY_AP - reserveAp };
  const ranked = Object.values(CATALOG).filter(a => meetsMinStats(party, a) && !activityBlock(world, seat, a)).map(a => ({ a, v: valueOf(world, party, a, level, rand) })).filter(x => x.v > 0).sort((x, y) => (y.v / Math.max(1, y.a.cost.ap ?? 0)) - (x.v / Math.max(1, x.a.cost.ap ?? 0)));
  const chosen = []; const used = {};
  const keepFunds = level === 'base' ? 0 : 150 * scale;
  for (let pass = 0; pass < 3; pass++) {
    for (const { a } of ranked) {
      const c = activityCost(world, a);
      if (chosen.length >= 10) break;
      if (a.weekly && (used[a.id] ?? 0) >= a.weekly) continue;
      if (!a.weekly && (used[a.id] ?? 0) >= 2 && level !== 'base') continue;
      if (a.target === 'group' && left.capital - c.capital < GROUP_RESERVE) continue;
      if (c.ap > left.ap || c.funds > left.funds - keepFunds || c.treasury > left.treasury - 300 * scale || c.capital > left.capital - (level === 'base' ? 0 : 1)) continue;
      chosen.push(a.target ? { id: a.id, target: aiTarget(world, seat, a, used[a.id] ?? 0) } : { id: a.id }); used[a.id] = (used[a.id] ?? 0) + 1;
      left.ap -= c.ap; left.funds -= c.funds; left.treasury -= c.treasury; left.capital -= c.capital;
    }
  }
  return { chosen, left };
}

// One week of the AI. `level` changes the quality of the choices. The result is validated like any other plan.
export function aiDecide(world, seat, level = 'medio') {
  const w = redactedWorld(world, seat);
  // Base repeats its habits: its choices come from a generator that does not change from week to week (predictable, never reacting to the moment); the others re-plan every week.
  const rand = level === 'base' ? rngFor(world.seed, 'ai-habit', seat) : rngFor(world.seed, 'ai-plan', world.week, seat, level);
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
  // a bill, in a match without a length: presented when it has the votes, the one closest to the programme first
  if (world.endless && level !== 'base' && left.capital >= 5 && reserve + 1 <= WEEKLY_AP - 3 && !billBlock(world, seat)) {
    const ready = BILLS.filter(item => !billBlock(world, seat, item.id)).map(item => ({ item, count: billSupport(world, seat, item) })).filter(x => x.count.votes > x.count.total / 2).sort((a, b) => Number(party.priorities.includes(b.item.theme)) - Number(party.priorities.includes(a.item.theme)) || b.count.votes - a.count.votes)[0];
    if (ready) { plan.bill = ready.item.id; reserve += BILL_RULES.ap; left.capital -= BILL_RULES.capital; }
  }
  // the text in committee: an amendment taken in when the count is short, one of its own against the other party's when the committee would pass it, the implementation followed when nobody else does it
  if (world.endless && level !== 'base' && reserve + 1 <= WEEKLY_AP - 3) {
    const moves = billOptions(world, seat).moves, short = id => { const bill = (world.bills ?? []).find(item => item.id === id), count = billSupport(world, seat, bill); return count.votes <= count.total / 2; };
    const step = moves.find(item => item.op === 'accogli' && short(item.id) && item.votes > billSupport(world, seat, world.bills.find(x => x.id === item.id)).votes) ?? moves.find(item => item.op === 'emenda' && item.votes > item.total / 2) ?? (rand() < 0.6 ? moves.find(item => item.op === 'segui') : null);
    if (step && left.capital >= LAW_OPS[step.op].capital + 2) { plan.law = { op: step.op, id: step.id, ...(step.group ? { group: step.group } : {}) }; reserve += LAW_OPS[step.op].ap; left.capital -= LAW_OPS[step.op].capital; }
  }
  // the territory: where the published poll leaves the most to gain
  if (level !== 'base') {
    let pick = null;
    for (const t of world.territories) {
      const mine = world.poll.territorial?.[t.id]?.[seat] ?? 0, theirs = world.poll.territorial?.[t.id]?.[other(seat)] ?? 0;
      const gain = t.weight * (1 + Math.max(0, theirs - mine) * 0.05 + (level === 'difficile' ? (variant % 3) * 0.02 * (rand() - 0.2) : 0));
      if (!pick || gain > pick.gain) pick = { t, gain };
    }
    const theme = event?.theme && party.priorities.includes(event.theme) ? event.theme : party.priorities[Math.floor(rand() * party.priorities.length)];
    plan.focus = { territory: pick.t.id, theme };
  }
  // contacts with the AI parties that stand closest (the ones that can make a majority)
  const bloc = blocFor(world, seat, world.govt ? 'government' : 'election');
  if (level !== 'base' && left.capital >= 3 && reserve + 2 <= WEEKLY_AP - 3) {
    // the parties whose seats would make the difference: the biggest ones that stand close enough, leaving aside those already won over (closeness 5+) and, for the top level, those the rival is far ahead on
    const seatsNow = world.election?.seats ?? seatsOfPoll(world);
    const rivalClose = id => world.parties[other(seat)].closeness?.[id] ?? 0;
    const reformAim = world.config.objective === 'riforma' && world.election && REFORMS.find(item => item.id === world.config.reform);
    const near = item => reformAim ? Math.abs(item.lean - reformAim.lean) <= 1.05 : Math.abs(item.lean - party.lean) <= 1.1;   // after the election the reform decides who is worth courting
    const pool = world.ai.filter(item => near(item) && (party.closeness[item.id] ?? 0) < (world.endless ? 3.4 : 5) && (level !== 'difficile' || rivalClose(item.id) < (party.closeness[item.id] ?? 0) + 6));
    const ranked = world.endless ? pool.sort((x, y) => (seatsNow[y.id] ?? 0) * (1.3 - Math.abs(y.lean - party.lean)) - (seatsNow[x.id] ?? 0) * (1.3 - Math.abs(x.lean - party.lean)) || (x.id < y.id ? -1 : 1)) : level === 'difficile' ? pool.sort((x, y) => (seatsNow[y.id] ?? 0) - (seatsNow[x.id] ?? 0) || (x.id < y.id ? -1 : 1)) : pool.sort((x, y) => Math.abs(x.lean - party.lean) - Math.abs(y.lean - party.lean) || (x.id < y.id ? -1 : 1));
    const count = bloc.majority && !reformAim && !world.endless ? 0 : world.endless ? (world.election && !bloc.majority && ['consultazioni', 'incarico'].includes(world.govt?.phase) ? 2 : world.endless.executive?.seat === seat || (world.week - 1) % ENDLESS.term >= 13 ? 2 : 0) : level === 'difficile' || (reformAim && level !== 'base' && SCENARIOS[world.config.scenario].seats >= 50) ? 2 : 1;   // a big assembly has more parties to win over
    for (const item of ranked.slice(0, count)) { plan.court.push(item.id); reserve += 1; left.capital -= 1; }
  }
  // a contrast campaign when behind and rich enough
  if (level === 'difficile' && left.treasury > 4000 * scale && (world.poll.national[other(seat)] ?? 0) > (world.poll.national[seat] ?? 0) && world.week % 3 === 0 && reserve < 4) {
    plan.contrast = { territory: world.territories.slice().sort((a, b) => b.weight - a.weight)[0].id }; reserve += 1; left.treasury -= 500 * scale;
  }
  // the services: a solution where the campaign is, when the service is failing and the treasury can bear it
  if (level !== 'base' && world.week % 3 === 1 && reserve + 1 <= WEEKLY_AP - 3 && left.treasury > 2500 * scale) {
    const weak = Object.entries(servicesOf(world, rngFor)[plan.focus.territory]).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1))[0], step = { op: 'proponi', territory: plan.focus.territory, service: weak[0] };
    if (weak[1] < 45 && !serviceBlock(world, step, rngFor)) { plan.service = step; reserve += 1; left.treasury -= serviceCost(world, 'proponi').treasury; }
  }
  // the candidates: improve the list in the heaviest territory while the treasury can bear it
  if (level !== 'base' && (world.week <= 3 || (world.endless && (world.week - 1) % ENDLESS.term >= 11))) {
    const t = world.endless ? world.territories[world.week % world.territories.length] : world.territories.slice().sort((a, b) => b.weight - a.weight)[0];
    const pool = candidatePool(world, seat, t.id).filter(item => item.cost <= left.treasury - 3000 * scale).sort((a, b) => b.strength - a.strength);
    if (pool[0] && pool[0].strength > (party.slate[t.id]?.strength ?? 0) + 4) { plan.slate[t.id] = pool[0].id; left.treasury -= pool[0].cost; }
  }
  // a post left empty by a congress is filled (only in a match without a length: elsewhere the staff is chosen at the start)
  if (world.endless && level !== 'base' && left.capital >= STAFF_COST.capital + 4 && left.treasury > STAFF_COST.treasury * scale + 3000 * scale) {
    const role = Object.keys(STAFF).find(id => !party.staff[id]);
    if (role && Object.keys(party.staff).length < 3) { plan.appoint = { role, candidateId: staffCandidates(world, seat, role).sort((a, b) => b.quality - a.quality)[0].id }; left.capital -= STAFF_COST.capital; left.treasury -= STAFF_COST.treasury * scale; }
  }
  if (level !== 'base' && programOpen(world, party) && left.capital >= PROGRAM_COST.capital + 3) { plan.program = [...party.priorities]; left.capital -= PROGRAM_COST.capital; reserve += PROGRAM_COST.ap; }   // a new legislature: the programme is confirmed
  // the Government: the party that holds the mandate presents the programme and names the ministers only when the numbers are there (the lowest level rushes, whatever the numbers)
  const g = world.govt;
  if (g?.phase === 'incarico' && g.holder === seat) {
    const need = Math.floor(SCENARIOS[world.config.scenario].seats / 2) + 1;
    const ready = bloc.seats >= need || level === 'base' || (level === 'medio' && bloc.seats >= need - 4 && g.attempts[seat] > 0);
    const cost = (g.program ? 0 : GOVT_LIMITS.program.ap) + GOVT_LIMITS.nominate.ap, capital = (g.program ? 0 : GOVT_LIMITS.program.capital) + GOVT_LIMITS.nominate.capital;
    if (ready && left.capital >= capital && reserve + cost <= WEEKLY_AP) { plan.govt = { program: !g.program, nominate: true }; reserve += cost; left.capital -= capital; }
  }
  // the reform, when it is the aim and the election is over
  const reformTry = () => {
    if (level === 'base') return true;   // the lowest level tries at once, numbers or not
    const aim = REFORMS.find(item => item.id === world.config.reform); if (!aim) return true;
    const total = SCENARIOS[world.config.scenario].seats; const seatsNow = world.election.seats;
    let votes = seatsNow[seat] ?? 0;
    for (const item of world.ai) if ((party.closeness[item.id] ?? 0) >= 2 && Math.abs(item.lean - aim.lean) <= 1.1) votes += seatsNow[item.id] ?? 0;
    for (const deal of world.deals.filter(item => item.status === 'accettata' && item.until >= world.week && [item.from, item.to].includes(seat) && [item.from, item.to].includes(other(seat)))) { votes += seatsNow[other(seat)] ?? 0; break; }
    return votes > total / 2 - (level === 'difficile' ? 0 : 6) || (!world.endless && world.week >= world.config.weeks - 1);   // medium risks a close one; the last weeks are for trying
  };
  if (world.config.objective === 'riforma' && world.election && world.week > world.electionWeek && left.capital >= 3 && reserve + 2 <= WEEKLY_AP && reformTry()) { plan.reform = true; reserve += 2; left.capital -= 3; }
  const { chosen } = planActivities(world, seat, level, rand, reserve);
  plan.activities = chosen;
  return plan;
}

// ---------- deals ----------
export function aiProposals(world, seat, level) {
  if (level === 'base' || world.status !== 'running') return [];
  const bloc = blocFor(world, seat, world.govt ? 'government' : 'election');
  const out = [];
  const phase = world.endless ? 'governo' : world.config.objective;
  const openMine = world.negotiations.filter(item => item.status === 'proposta' && [item.from, item.to].includes(seat));
  if (openMine.length) return [];
  const govtOpen = phase === 'governo' ? world.govt?.phase === 'incarico' : phase === 'maggioranza';
  if (govtOpen && !bloc.majority && (world.week % 2 === 0 || phase === 'governo')) {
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
  // a party that plays to win does not hand the rival the objective for nothing: when the accord would give the proposer the majority (or the reform) and not itself, it asks for far more than the usual price
  if (level !== 'base' && handsTheWin(world, seat, deal)) value -= deal.type === 'voto' ? 0.9 - (deal.terms.payment / Math.max(1, party.res.treasury)) * 2 : 1.4;
  if (level === 'base') value += (rand() - 0.5) * 1.2;
  if (level === 'difficile') value -= 0.1;
  return value > 0.05 ? { action: 'accetta', why: 'Condizioni vantaggiose.' } : { action: 'rifiuta', why: 'Condizioni non vantaggiose.' };
}
// Would signing give the proposer the objective that depends on seats (a majority bloc, a government, a reform vote) without giving it to the party that answers?
function handsTheWin(world, seat, deal) {
  const objective = world.config.objective;
  if (!['maggioranza', 'governo', 'riforma'].includes(objective)) return false;
  const total = SCENARIOS[world.config.scenario].seats;
  const seats = world.election?.seats ?? seatsOfPoll(world);
  const kind = objective === 'governo' ? 'government' : 'election';
  const proposer = deal.from;
  const theirs = blocFor(world, proposer, kind).seats, mine = blocFor(world, seat, kind).seats;
  const together = theirs + (seats[seat] ?? 0);
  if (deal.type === 'voto') return objective === 'riforma' && theirs + (seats[seat] ?? 0) > total / 2 && theirs <= total / 2;
  return together > total / 2 && theirs <= total / 2 && mine <= total / 2;
}
export const aiStamp = world => stableHash({ w: world.week, s: world.seed });
