// POLITICANDO 2026 — MULTIPLAYER: the services of the territories. PURE like the engine. A party does not run a town, but it lives there: it can bring the town a solution (it costs a day and money, the service gets better and people know who
// to thank) or make a failing service a public question (a day; it is worth something only where the service really fails, and who governs pays for it). The state of the services is one for the two parties of a shared match.
import { SCENARIOS } from './duel-rules.js';
export const SERVICES = Object.freeze({ trasporti: 'Trasporti', asili: 'Asili e scuole', rifiuti: 'Rifiuti e decoro', assistenza: 'Assistenza agli anziani' });
export const SERVICE_RULES = Object.freeze({ weak: 45, solve: Object.freeze({ ap: 1, treasury: 350, gain: 12, bonus: 0.022, weeks: 3 }), expose: Object.freeze({ ap: 1, treasury: 0 }), decay: 0.6, rest: 40, credit: 1, fade: 0.9 });
export const SERVICE_OPS = Object.freeze({ proponi: SERVICE_RULES.solve, denuncia: SERVICE_RULES.expose });
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value)), r1 = value => Math.round(value * 10) / 10;
// Where a match starts from: some services work and some do not, the same for both parties; a match older than this rule finds them here the first time it asks.
export function servicesOf(world, rngFor) {
  if (world.services) return world.services;
  return Object.fromEntries(world.territories.map(t => { const rand = rngFor(world.seed, 'servizi', t.id); return [t.id, Object.fromEntries(Object.keys(SERVICES).map(id => [id, Math.round(34 + rand() * 32)]))]; }));
}
export const serviceCost = (world, op) => ({ ap: SERVICE_OPS[op].ap, funds: 0, capital: 0, treasury: Math.round(SERVICE_OPS[op].treasury * SCENARIOS[world.config.scenario].scale) });
export function serviceBlock(world, step, rngFor) {
  if (!SERVICE_OPS[step?.op] || !SERVICES[step.service] || !world.territories.some(item => item.id === step.territory)) return 'Intervento sui servizi non valido.';
  const now = servicesOf(world, rngFor)[step.territory][step.service];
  return step.op === 'denuncia' && now >= SERVICE_RULES.weak ? 'Il servizio funziona: non c’è un disservizio da denunciare.' : step.op === 'proponi' && now >= 85 ? 'Il servizio funziona già bene.' : null;
}
export const needOf = value => clamp(1.5 - value / 60, 0.3, 1.2);
export function settleServices(world, week, applied, whole, report, { gain, rngFor, governing }) {
  world.services = servicesOf(world, rngFor);
  const before = JSON.parse(JSON.stringify(world.services));   // both parties acted on what they saw at the start of the week
  for (const seat of ['A', 'B']) {
    const step = whole[seat].service, party = world.parties[seat]; if (!step) continue;
    if (applied[seat].service) party.res.treasury -= serviceCost(world, step.op).treasury;
    const value = before[step.territory]?.[step.service], place = world.territories.find(item => item.id === step.territory)?.label; if (value === undefined) continue;
    const need = needOf(value), name = SERVICES[step.service].toLowerCase();
    if (step.op === 'proponi') {
      world.services[step.territory][step.service] = r1(clamp(world.services[step.territory][step.service] + SERVICE_RULES.solve.gain * need));
      party.heat.push({ territories: [step.territory], bonus: Math.round(SERVICE_RULES.solve.bonus * need * 1000) / 1000, until: week + SERVICE_RULES.solve.weeks }); gain(party, 'reputation', 0.5 * need);
      party.credit = { ...(party.credit ?? {}), [step.territory]: r1((party.credit?.[step.territory] ?? 0) + SERVICE_RULES.credit * need) };
      report.public.push({ kind: 'territorio', seat, text: `${party.name} porta una soluzione per ${name} in ${place}.` }); report.private[seat].push(`${SERVICES[step.service]} in ${place}: il servizio migliora e il partito è più ascoltato in quel territorio.`);
    } else if (value < SERVICE_RULES.weak) {
      gain(party, 'notoriety', 0.9 * need); gain(party, 'consensus', 0.3 * need);
      const rival = seat === 'A' ? 'B' : 'A', blamed = governing(rival); if (blamed) world.parties[rival].afflictions.push({ territory: step.territory, factor: 0.98, until: week + 1, from: seat });
      report.public.push({ kind: 'territorio', seat, text: `${party.name} denuncia il disservizio in ${place}: ${name}.${blamed ? ` ${world.parties[rival].name} è al Governo e ne risponde.` : ''}` }); report.private[seat].push(`Disservizio denunciato in ${place}: cresce la notorietà${blamed ? ', e chi governa ne risponde' : ''}.`);
    }
  }
  // without care a service slides slowly towards mediocrity; the merit fades too
  for (const list of Object.values(world.services)) for (const id of Object.keys(list)) list[id] = r1(list[id] > SERVICE_RULES.rest ? Math.max(SERVICE_RULES.rest, list[id] - SERVICE_RULES.decay) : list[id]);
  for (const seat of ['A', 'B']) { const credit = world.parties[seat].credit; if (credit) world.parties[seat].credit = Object.fromEntries(Object.entries(credit).map(([id, value]) => [id, r1(value * SERVICE_RULES.fade)]).filter(([, value]) => value > 0.05)); }
}
export const creditOf = party => Object.values(party.credit ?? {}).reduce((sum, value) => sum + value, 0);
export const serviceOptions = (world, rngFor) => ({ labels: SERVICES, weak: SERVICE_RULES.weak, costs: { proponi: serviceCost(world, 'proponi'), denuncia: serviceCost(world, 'denuncia') }, list: Object.entries(servicesOf(world, rngFor)).flatMap(([territory, items]) => Object.entries(items).map(([service, value]) => ({ territory, service, value: Math.round(value), solve: !serviceBlock(world, { op: 'proponi', territory, service }, rngFor), expose: !serviceBlock(world, { op: 'denuncia', territory, service }, rngFor) }))) });
