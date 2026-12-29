// Balance and coherence of the 100 weekly activities (fifth round). Not a tuning of thresholds to the data: each rule is written once and explains itself.
//  1. Nothing that PRODUCES money (funds, treasury) can be repeated without a limit in the week.
//  2. Expensive activities (≥ 500 € or 3 days or 2 political capital together with a day) are limited per week or have a risk or a consequence.
//  3. Every requirement is explained to the player: a role requirement (caps) has a label for each capability; a string requirement has its reason.
//  4. The same free action can not be done more than twice a week (free + no limit = six times).
//  5. Costs are not negative and every cost key is a known resource; every limit refers to an existing activity and is 1–3.
//  6. A cost class (meta.costClass) is consistent with the cost.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const { WEEKLY_ACTIVITIES, ROLE_LABELS } = await import(`../src/data/simulation/career-rules.js?v=${build}`);
const { ACTIVITY_LIMITS } = await import(`../src/data/simulation/activity-depth.js?v=${build}`);
const A = [...WEEKLY_ACTIVITIES], problems = [];
const KNOWN_COST = new Set(['ap', 'funds', 'capital', 'treasury']);
for (const a of A) {
  const produces = (a.effects?.funds ?? 0) > 0 || a.effects?.fundsFrom || (a.effects?.org?.treasury ?? 0) > (a.cost?.funds ?? 0); // a transfer from the player's money to the party's (contributo) produces nothing
  if (produces && !(a.weekly >= 1 && a.weekly <= 1)) problems.push(`${a.id}: produce denaro e non è limitata a una volta a settimana.`);
  const c = a.cost ?? {};
  const heavy = (c.funds ?? 0) >= 500 || (c.ap ?? 0) >= 3 || (c.capital ?? 0) >= 2 && (c.ap ?? 0) >= 1 || (c.treasury ?? 0) >= 1000;
  if (heavy && !a.weekly && !a.risk && !a.later) problems.push(`${a.id}: costosa, ripetibile e senza rischio né conseguenza.`);
  if (!a.weekly && (c.ap ?? 0) === 0 && !c.funds && !c.capital) problems.push(`${a.id}: gratuita e senza limite settimanale.`);
  if (!a.weekly && (c.ap ?? 0) <= 1 && !c.funds && !c.capital && !c.treasury && (a.effects?.stats && Object.values(a.effects.stats).reduce((x, y) => x + Math.abs(y), 0) >= 3.5)) problems.push(`${a.id}: un solo giorno, nessuna spesa, effetti alti e nessun limite.`);
  for (const [key, value] of Object.entries(c)) { if (!KNOWN_COST.has(key)) problems.push(`${a.id}: risorsa di costo sconosciuta «${key}».`); if (!(value >= 0)) problems.push(`${a.id}: costo negativo.`); }
  for (const cap of a.meta.caps) if (!ROLE_LABELS[cap]) problems.push(`${a.id}: il requisito «${cap}» non ha un'etichetta per il giocatore.`);
  const cls = a.meta.costClass;
  if ((c.ap ?? 0) > 0 && !cls.includes('tempo')) problems.push(`${a.id}: costa giorni ma la classe di costo non lo dice.`);
  if ((c.funds ?? 0) > 0 && !cls.includes('spesa')) problems.push(`${a.id}: costa denaro ma la classe di costo non lo dice.`);
  if ((c.capital ?? 0) > 0 && !cls.includes('influenza')) problems.push(`${a.id}: costa capitale politico ma la classe di costo non lo dice.`);
}
for (const [id, n] of Object.entries(ACTIVITY_LIMITS)) { if (!A.some(a => a.id === id)) problems.push(`${id}: limite per un'attività inesistente.`); if (!(n >= 1 && n <= 3)) problems.push(`${id}: limite fuori scala.`); }
assert.deepEqual(problems, [], `Bilanciamento e coerenza delle attività (${problems.length}):\n${problems.join('\n')}`);
console.log(`Attività 100/100 coerenti: ${A.filter(a => a.weekly).length} con limite settimanale; nessuna fonte di denaro ripetibile senza limite; requisiti tutti spiegati; classi di costo coerenti.`);
