// Depth of the 100 weekly activities: each one is a real choice. A card has a description that says what it is (not one line of slogan), a cost, effects, and — when it costs a lot, or exposes you — a risk
// and/or a consequence that arrives weeks later, written in both languages. Thresholds are the ones written here and are not tuned to the data.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const { WEEKLY_ACTIVITIES } = await import(`../src/data/simulation/career-rules.js?v=${build}`);
const { ACTIVITY_DEPTH } = await import(`../src/data/simulation/activity-depth.js?v=${build}`);
const A = [...WEEKLY_ACTIVITIES];
assert.equal(A.length, 100, 'Le attività sono 100.');
const problems = [];
const effectCount = effects => Object.values(effects ?? {}).reduce((sum, value) => sum + (value && typeof value === 'object' ? Object.keys(value).length : 1), 0);
for (const a of A) {
  if ((a.detail ?? '').length < 60) problems.push(`${a.id}: descrizione troppo breve (${(a.detail ?? '').length}).`);
  if (!a.cost || typeof a.cost !== 'object') problems.push(`${a.id}: costo assente.`);
  if (effectCount(a.effects) < 1) problems.push(`${a.id}: nessun effetto.`);
  const heavy = (a.cost?.funds ?? 0) >= 300 || (a.cost?.capital ?? 0) >= 2 || (a.cost?.ap ?? 0) >= 2 && effectCount(a.effects) >= 3;
  if (heavy && !a.risk && !a.later) problems.push(`${a.id}: costa molto e non ha né rischio né conseguenza.`);
  if (a.risk) {
    if (!(a.risk.chance > 0 && a.risk.chance <= 0.5)) problems.push(`${a.id}: probabilità di rischio fuori scala (${a.risk.chance}).`);
    if (!a.risk.label || effectCount(a.risk.effects) < 1) problems.push(`${a.id}: rischio senza etichetta o senza effetti.`);
  }
  if (a.later) {
    if (!(a.later.weeks >= 2 && a.later.weeks <= 12) || !a.later.label || (effectCount(a.later.effects) < 1 && !(a.later.outcomes?.length >= 2))) problems.push(`${a.id}: conseguenza ritardata incompleta.`);
    if (a.later.chance !== undefined && !(a.later.chance > 0 && a.later.chance <= 1)) problems.push(`${a.id}: probabilità della conseguenza fuori scala.`);
  }
}
for (const id of Object.keys(ACTIVITY_DEPTH)) if (!A.some(a => a.id === id)) problems.push(`${id}: presente nello strato di approfondimento ma non tra le attività.`);
assert.deepEqual(problems, [], `Attività superficiali o incomplete (${problems.length}):\n${problems.join('\n')}`);
const withRisk = A.filter(a => a.risk).length, withLater = A.filter(a => a.later).length, withEither = A.filter(a => a.risk || a.later).length;
assert.ok(withEither >= 70, `Almeno 70 attività su 100 hanno rischio o conseguenza (${withEither}).`);
console.log(`Attività approfondite: 100 schede complete; ${withRisk} con rischio, ${withLater} con conseguenza ritardata, ${withEither} con almeno uno dei due; nessuna descrizione sotto i 60 caratteri.`);
