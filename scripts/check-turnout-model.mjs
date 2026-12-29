// The turnout of a vote (core/campaign-engine.js turnoutOf): no more a wall at 82%. An ordinary good day ends around 70%, 90% exists only when everything lines up at once (a participating territory, a warm
// climate, the player and the others mobilising), a cold climate with nobody mobilising brings low turnouts, the runoff is always lower (and lower still when the machines are weak), the numbers are
// deterministic, increase with each driver and the whole is built from named parts that sum to the raw value.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const build = (await readFile(new URL('index.html', root), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const engine = await import(new URL(`src/core/campaign-engine.js?v=${build}`, root).href);
const { turnoutOf, TURNOUT_RULES: R } = engine;
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };

const field = ({ participation = 60, mood = 50, own = 0, rivals = 0 } = {}) => {
  const campaign = { nationalContext: { moodIndex: mood }, context: participation === null ? {} : { participation }, candidates: [{ id: 'io', isPlayer: true, status: 'active' }, { id: 'a', status: 'active' }, { id: 'b', status: 'active' }] };
  return { campaign, mobilization: { io: own, a: rivals, b: rivals } };
};
const turnout = (args, round = 'primo-turno') => { const { campaign, mobilization } = field(args); return turnoutOf(campaign, round, mobilization); };

// ---- the structure ----
assert.ok(R.ceiling > 82 && R.ceiling >= 90, 'Il tetto non è più 82%.');
const mid = turnout({ participation: 62, mood: 52, own: .2, rivals: .1 });
assert.deepEqual(Object.keys(mid.parts), ['base', 'place', 'climate', 'mobilization', 'apathy', 'exceptional', 'runoff']);
assert.ok(Math.abs(Object.values(mid.parts).reduce((a, b) => a + b, 0) - mid.raw) < 0.02, 'Le parti sommano al valore grezzo.');
assert.equal(mid.value, mid.raw, 'Sotto il ginocchio l’affluenza è la somma delle parti (come prima).');
assert.deepEqual(turnout({ participation: 62, mood: 52, own: .2, rivals: .1 }), mid, 'Deterministico.');
ok('struttura: parti con nome, somma, deterministico, tetto oltre l’82%');

// ---- ordinary days stay ordinary; 90% needs everything ----
const ordinary = [[60, 50, .2, .1], [66, 55, .6, .3], [70, 58, .8, .4], [72, 60, 1, .5]].map(([participation, mood, own, rivals]) => turnout({ participation, mood, own, rivals }));
assert.ok(ordinary.every(item => item.value < 80), `Giornate buone ma ordinarie: sotto l’80% (${ordinary.map(item => item.value)}).`);
const best = turnout({ participation: 100, mood: 95, own: 1.6, rivals: .9 });
assert.ok(best.value >= 88 && best.value <= R.ceiling, `Tutto allineato: oltre l’88%, mai oltre il tetto (${best.value}).`);
assert.ok(best.parts.exceptional > 5, 'Con tutto allineato la parte eccezionale c’è.');
const missingOne = [turnout({ participation: 100, mood: 95, own: 0, rivals: .9 }), turnout({ participation: 100, mood: 95, own: 1.6, rivals: 0 }), turnout({ participation: 70, mood: 95, own: 1.6, rivals: .9 }), turnout({ participation: 100, mood: 50, own: 1.6, rivals: .9 })];
for (const item of missingOne) assert.ok(item.value < 88 && item.parts.exceptional === 0, `Basta che manchi un elemento e il 90% non c’è (${item.value}, eccezionale ${item.parts.exceptional}).`);
const ninety = turnout({ participation: 100, mood: 100, own: 1.6, rivals: .9 }).value; assert.ok(ninety >= 90, `Il 90% è raggiungibile in circostanze eccezionali (${ninety}).`);
const worse = turnout({ participation: 85, mood: 70, own: 1, rivals: .6 }); assert.ok(worse.value < best.value && worse.value < 88, 'Un contesto molto buono ma non perfetto resta sotto.');
ok('85%+ solo con tutto allineato; il 90% è eccezionale ma possibile; mai oltre il tetto');

// ---- low turnouts exist ----
const low = turnout({ participation: 30, mood: 15, own: -.5, rivals: -.4 });
assert.ok(low.value <= 34, `Contesto sfavorevole: affluenza bassa (${low.value}).`);
assert.ok(turnout({ participation: 40, mood: 30, own: 0, rivals: 0 }).value < 45, 'Un contesto freddo: sotto il 45%.');
assert.ok(low.parts.apathy < -3, 'Il clima freddo senza macchine che mobilitano pesa (apatia).');
const coldButMobilised = turnout({ participation: 30, mood: 15, own: 1, rivals: .7 }); assert.ok(coldButMobilised.value > low.value + 8 && coldButMobilised.parts.apathy > -1.5, 'Chi mobilita attenua l’apatia.');
assert.ok(low.value >= R.floor, 'Mai sotto il minimo.');
assert.ok(turnout({ participation: null, mood: 50 }).value > 50, 'Senza il dato del territorio un valore ragionevole.');
ok('affluenze basse con clima freddo e nessuna mobilitazione; chi mobilita le solleva');

// ---- monotonic in each driver ----
const grid = [0, .3, .6, .9, 1.2, 1.6];
for (const key of ['own', 'rivals']) { let last = -1; for (const value of grid) { const v = turnout({ participation: 70, mood: 60, own: key === 'own' ? value : .4, rivals: key === 'rivals' ? value : .3 }).value; assert.ok(v >= last, `Cresce con ${key}`); last = v; } }
{ let last = -1; for (const p of [30, 45, 60, 75, 90, 100]) { const v = turnout({ participation: p, mood: 55, own: .5, rivals: .3 }).value; assert.ok(v >= last, 'Cresce con la partecipazione del territorio'); last = v; } }
{ let last = -1; for (const m of [10, 30, 50, 70, 90]) { const v = turnout({ participation: 65, mood: m, own: .5, rivals: .3 }).value; assert.ok(v >= last, 'Cresce con il clima'); last = v; } }
ok('cresce con la partecipazione del territorio, il clima, la mobilitazione propria e degli avversari');

// ---- runoff ----
for (const args of [{ participation: 65, mood: 55, own: .7, rivals: .5 }, { participation: 80, mood: 70, own: 1.2, rivals: .8 }, { participation: 50, mood: 40, own: 0, rivals: 0 }]) {
  const first = turnout(args), second = turnout(args, 'ballottaggio');
  assert.ok(second.value <= first.value - 8, `Al ballottaggio si vota molto meno (${first.value} → ${second.value}).`);
}
const strong = turnout({ participation: 65, mood: 55, own: 1, rivals: 1 }, 'ballottaggio').parts.runoff, weak = turnout({ participation: 65, mood: 55, own: 0, rivals: 0 }, 'ballottaggio').parts.runoff;
assert.ok(strong > weak && weak <= -14.9 && strong >= -9.1, `Il calo è minore con macchine forti (${strong}) e maggiore con macchine deboli (${weak}).`);
assert.ok(turnout({ participation: 100, mood: 100, own: 1.6, rivals: .9 }, 'ballottaggio').value <= R.runoffCeiling, 'Il ballottaggio ha il suo tetto, più basso.');
assert.ok(turnout({ participation: 30, mood: 20, own: -.5, rivals: -.5 }, 'ballottaggio').value >= R.runoffFloor, 'E il suo minimo.');
ok('ballottaggio: più basso del primo turno, calo che dipende dalle macchine, tetto e minimo propri');

// ---- ordinary values are unchanged below the knee: no one is forced above ----
const sample = []; for (const p of [50, 60, 70]) for (const m of [40, 50, 60]) for (const o of [0, .4, .8]) sample.push(turnout({ participation: p, mood: m, own: o, rivals: .3 }).value);
assert.ok(Math.max(...sample) < 82 && Math.min(...sample) > 40, `Il campione ordinario resta tra 40 e 82 (${Math.min(...sample)}–${Math.max(...sample)}).`);
ok('il campo ordinario resta dov’era');
console.log(`turnout model: ${n} checks passed`);
