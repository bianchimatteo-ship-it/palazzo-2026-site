// The operations of the PARTY TREASURY (data/simulation/party-ops-rules.js): the national leadership spends the party's money (org.treasury) on a membership drive, a fundraising dinner, a festival, an office,
// training, communication, support to the committees or staff, and the result arrives weeks later. They never touch the personal funds of the player (see TREASURY_OPERATIONS in the finance engine, a different
// thing). Everything is kept in org.treasury.ops: nothing here is a second ledger — the money moves with `treasuryBook` like every other entry of the treasury, so the history, the yearly totals and the
// outlook of the treasury already show it.
import { PARTY_OPS, PARTY_OPS_KEPT, partyOp, partyOpEn } from '../data/simulation/party-ops-rules.js?v=20261214-20';
import { addMembers, applyOrgEffects, isPartyLeader, treasuryBook } from './organization-engine.js?v=20261214-20';

const SIM = 'simulation';
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const between = ([low, high], rand) => Math.round(low + (high - low) * rand());
const opsOf = org => org?.treasury?.ops ?? [];
export const isRunning = (org, id) => opsOf(org).some(item => item.opId === id && item.status === 'in-corso');
const lastStart = (org, id) => opsOf(org).filter(item => item.opId === id).reduce((latest, item) => Math.max(latest, item.startWeek), -Infinity);

// What the player can do with an operation now, and why not: the same answer for the screen and for the engine (so the button and the refusal always agree).
// A balance that could not carry the cost and the first weeks of upkeep is refused: the treasury is never taken below zero by a decision of the leader.
export function partyOpProblem(game, spec) {
  if (!spec) return 'Operazione non disponibile.';
  if (game?.status === 'ended') return 'Carriera conclusa.';
  const party = game?.party, org = party?.org;
  if (!org) return 'Serve un partito con una tesoreria.';
  if (!isPartyLeader(party)) return 'Solo chi guida il partito decide sulla tesoreria del partito.';
  if (isRunning(org, spec.id)) return 'È già in corso: aspetta l’esito.';
  const week = game.week?.index ?? 0;
  const since = week - lastStart(org, spec.id);
  if (Number.isFinite(since) && since < spec.cooldown) return `Di nuovo dalla settimana ${lastStart(org, spec.id) + spec.cooldown}.`;
  if ((game.week?.ap ?? 0) < spec.cost.ap) return `Servono ${spec.cost.ap} ${spec.cost.ap === 1 ? 'giorno' : 'giorni'}: questa settimana ne restano ${game.week?.ap ?? 0}.`;
  const reserve = spec.upkeep ? spec.upkeep * 4 : 0;
  if (org.treasury.balance < spec.cost.treasury + reserve) return `La tesoreria del partito ha ${Math.round(org.treasury.balance).toLocaleString('it-IT')} €: ne servono ${(spec.cost.treasury + reserve).toLocaleString('it-IT')}${reserve ? ` (con le prime settimane di gestione)` : ''}.`;
  return null;
}
// The range of what an operation may bring in now (for the card: the figures are the game's own, never a promise).
export function partyOpRange(spec, org) {
  const members = org?.members ?? 0;
  const money = spec.outcomes.flatMap(item => item.income ?? []).filter(Number.isFinite);
  const perMember = spec.outcomes.some(item => item.perMember) ? spec.outcomes.flatMap(item => item.perMember ? item.perMember.map(value => Math.min(item.cap ?? Infinity, Math.round(value * members))) : []) : [];
  const all = [...money, ...perMember];
  const fee = spec.outcomes.some(item => item.feeIncome);
  const newMembers = spec.outcomes.flatMap(item => item.members ?? []);
  return { income: all.length ? [Math.min(...all), Math.max(...all)] : null, members: newMembers.length ? [Math.min(...newMembers), Math.max(...newMembers)] : null, fee, rise: spec.outcomes.some(item => item.support) ? Math.max(...spec.outcomes.map(item => item.support ?? 0)) : 0 };
}

// Starts it: the days and the money leave now (the money from the treasury of the party), and the result is due in `weeks`.
export function startPartyOp(game, id, { week, date = null } = {}) {
  const spec = partyOp(id);
  const problem = partyOpProblem(game, spec);
  if (problem) throw new Error(problem);
  const org = game.party.org;
  game.week.ap -= spec.cost.ap;
  treasuryBook(org, -spec.cost.treasury, spec.category, `${spec.label}`);
  const startWeek = week ?? game.week.index;
  org.treasury.ops = [{ opId: spec.id, label: spec.label, group: spec.group, startWeek, dueWeek: startWeek + spec.weeks, startDate: date, cost: spec.cost.treasury, status: 'in-corso', result: null, source: SIM }, ...opsOf(org)].slice(0, PARTY_OPS_KEPT);
  return { spec, entry: org.treasury.ops[0] };
}

// The weekly step: the upkeep of what is running (an office, staff) and the result of what falls due. `rand` is the game's own generator: the same game always gets the same results. Returns the lines for the
// weekly report and the change of support that the caller applies to the party (the one thing the organisation does not own).
export function settlePartyOps(org, { week, date = null, rand }) {
  const out = { lines: [], support: 0 };
  if (!org?.treasury) return out;
  for (const entry of opsOf(org)) {
    const spec = partyOp(entry.opId);
    if (!spec) continue;
    if (entry.status === 'concluso' && spec.upkeep && entry.runsUntil && week <= entry.runsUntil && !entry.stopped) treasuryBook(org, -spec.upkeep, spec.category, `Gestione: ${spec.label}`);
    if (entry.status !== 'in-corso' || entry.dueWeek > week) continue;
    const draw = rand();
    let sum = 0;
    const outcome = spec.outcomes.find(item => (sum += item.chance) >= draw) ?? spec.outcomes.at(-1);
    const result = { outcome: outcome.id, label: outcome.label, income: 0, members: 0, extraCost: 0, cohesion: 0, support: 0, notes: [] };
    const members = org.members ?? 0;
    if (outcome.income) result.income += between(outcome.income, rand);
    if (outcome.perMember) result.income += Math.min(outcome.cap ?? Infinity, Math.round(between(outcome.perMember.map(value => value * 1000), rand) / 1000 * members * (0.7 + clamp(org.cohesion ?? 55) / 180)));
    if (outcome.members) {
      // the scale of the party: a drive brings more in a large party than in a small one, and less than it promised in one that is falling apart
      const scale = clamp(0.6 + Math.sqrt(members) / 60, 0.6, 1.6) * (0.75 + clamp(org.cohesion ?? 55) / 220);
      result.members = Math.max(3, Math.round(between(outcome.members, rand) * scale));
      addMembers(org, result.members);
      if (outcome.feeIncome) result.income += Math.round(result.members * (org.membership?.fee ?? 20) * 0.8);
    }
    if (result.income) treasuryBook(org, result.income, outcome.feeIncome || spec.category === 'quote' ? 'quote' : 'donazioni', `${spec.label}: incasso`);
    if (outcome.cohesion) { org.cohesion = Math.round(clamp((org.cohesion ?? 55) + outcome.cohesion)); result.cohesion += outcome.cohesion; }
    if (outcome.cadres) { org.cadres = (org.cadres ?? 0) + outcome.cadres; result.notes.push(`quadri +${outcome.cadres}`); }
    if (outcome.section) {
      const weakest = [...org.sections].sort((a, b) => a.vitality - b.vitality)[0];
      if (weakest) { applyOrgEffects(org, { section: true, week }, [], weakest.region); result.notes.push(`sede in ${weakest.region}`); }
    }
    if (outcome.committees) {
      const pool = (org.committees ?? []).filter(item => item.status !== 'dissoluzione').sort((a, b) => (a.organization + a.activity) - (b.organization + b.activity)).slice(0, outcome.committees.count);
      for (const committee of pool) {
        for (const key of ['organization', 'activity', 'quality', 'loyalty']) if (outcome.committees[key]) committee[key] = Math.round(clamp((committee[key] ?? 50) + outcome.committees[key]));
        committee.history = [{ week, text: `${spec.label}: ${outcome.label.toLowerCase()}`, source: SIM }, ...(committee.history ?? [])].slice(0, 8);
      }
      if (pool.length) result.notes.push(`${pool.length} ${pool.length === 1 ? 'comitato' : 'comitati'} rafforzat${pool.length === 1 ? 'o' : 'i'}`);
    }
    if (outcome.training) { org.training = { week, untilWeek: week + (spec.trains ?? 26), bonus: outcome.training, label: spec.label, source: SIM }; result.notes.push(`candidati più preparati per ${spec.trains ?? 26} settimane`); }
    if (outcome.support) { out.support += outcome.support; result.support += outcome.support; }
    // the risk: it comes on its own, whatever the outcome, and it costs
    if (spec.risk && rand() < spec.risk.chance) {
      if (spec.risk.treasuryCost) { treasuryBook(org, -spec.risk.treasuryCost, spec.category, spec.risk.label); result.extraCost += spec.risk.treasuryCost; }
      if (spec.risk.cohesion) { org.cohesion = Math.round(clamp((org.cohesion ?? 55) + spec.risk.cohesion)); result.cohesion += spec.risk.cohesion; }
      if (spec.risk.support) { out.support += spec.risk.support; result.support += spec.risk.support; }
      result.risk = spec.risk.label;
    }
    result.text = `${spec.label}: ${outcome.label.toLowerCase()}${result.income ? ` · incassati ${result.income.toLocaleString('it-IT')} €` : ''}${result.members ? ` · ${result.members} nuovi iscritti` : ''}${result.notes.length ? ` · ${result.notes.join(', ')}` : ''}${result.risk ? ` · imprevisto: ${result.risk}${result.extraCost ? ` (−${result.extraCost.toLocaleString('it-IT')} €)` : ''}` : ''}.`;
    // the same sentence in English, next to the Italian one (the page remembers the pair, so a language change still reads the same result)
    const en = partyOpEn(spec.id);
    if (en) {
      const notesEn = result.notes.map(note => note.replace(/^quadri \+(\d+)$/, 'cadres +$1').replace(/^sede in (.+)$/, 'office in $1').replace(/^(\d+) comitati? rafforzat[oi]$/, '$1 committees strengthened').replace(/^candidati più preparati per (\d+) settimane$/, 'candidates better prepared for $1 weeks'));
      result.textEn = `${en.label}: ${(en.outcomes[outcome.id] ?? outcome.label).toLowerCase()}${result.income ? ` · takings ${result.income.toLocaleString('en-GB')} €` : ''}${result.members ? ` · ${result.members} new members` : ''}${notesEn.length ? ` · ${notesEn.join(', ')}` : ''}${result.risk ? ` · setback: ${en.risk}${result.extraCost ? ` (−${result.extraCost.toLocaleString('en-GB')} €)` : ''}` : ''}.`;
    }
    entry.status = 'concluso'; entry.result = result; entry.endWeek = week;
    if (spec.upkeep) entry.runsUntil = week + (spec.runs ?? 26);
    out.lines.push(result.text);
  }
  return out;
}
// The weight the training of the candidates adds to the cadres and the new figures the party fields: nothing after it ends.
export const trainingBonus = (org, week) => org?.training && org.training.untilWeek >= week ? org.training.bonus : 0;
export { PARTY_OPS };
