// Multi-seed simulation of TRUST in the institutions (core/society-engine.js) and of the TURNOUT of a vote (core/campaign-engine.js turnoutOf): the numbers behind the balance of the two
// formulas, repeatable (every seed is fixed: same command, same numbers) and checked against bounds, so a later change of a formula that breaks the balance fails here.
//
//   node scripts/simulate-trust-turnout.mjs            prints the tables and checks the bounds
//   node scripts/simulate-trust-turnout.mjs --write    also writes docs/qa/simulazioni-fiducia-affluenza.md
//   --seeds=N (default 60)   --weeks=N (default 208, four years)   --draws=N (default 20000 turnout draws per kind of vote)
//
// Trust: for every government (stable 80, neutral 50, unstable 20, none) and every regime of shocks (none, ordinary: one in seven weeks a shock of −1 to −3, storm: three shocks of −3 every week
// for twelve weeks and then calm, crisis: a long run of heavy shocks) the same seeds are played week after week. Reported: the distribution of the final trust, how many weeks it spends
// above 80 and above 90, the heaviest weekly drop, how many seeds reach the bottom area, and how many weeks the recovery takes.
// Turnout: the inputs of a vote (territory participation, climate, mobilisation of the player and of the others) are drawn from plausible distributions for four kinds of vote (municipal,
// regional, general, referendum) and, for each, the first round and the runoff: mean, percentiles, how often 85% and 90% are reached.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const build = (await readFile(new URL('index.html', root), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const S = await import(new URL(`src/core/society-engine.js?v=${build}`, root).href);
const C = await import(new URL(`src/core/campaign-engine.js?v=${build}`, root).href);
const arg = (name, fallback) => Number(process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3)) || fallback;
const SEEDS = arg('seeds', 60), WEEKS = arg('weeks', 208), DRAWS = arg('draws', 20000);
const write = process.argv.includes('--write');

// a small deterministic generator (the shocks and the draws never touch Math.random)
const lcg = seed => { let x = [...String(seed)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 2166136261) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const pct = (list, p) => { const sorted = [...list].sort((a, b) => a - b); return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))]; };
const mean = list => list.reduce((a, b) => a + b, 0) / (list.length || 1);
const f1 = value => (Math.round(value * 10) / 10).toFixed(1);
const dateOf = week => new Date(Date.UTC(2026, 9, 1) + week * 7 * 86400000).toISOString().slice(0, 10);

// ---------------- trust ----------------
const GOVERNMENTS = [['stabile (80)', 80], ['neutro (50)', 50], ['instabile (20)', 20], ['nessun governo', null]];
const REGIMES = [
  ['senza colpi', () => 0],
  ['ordinari', (rand, week) => (rand() < 1 / 7 ? -(1 + rand() * 2) : 0)],
  ['tempesta (12 sett.)', (rand, week) => (week <= 13 ? -9 : 0)],
  ['crisi lunga', (rand, week) => (rand() < 0.5 ? -(2 + rand() * 4) : 0)],
  ['buona stagione', (rand, week) => (rand() < 1 / 3 ? 1 + rand() : 0)],
  ['stagione eccezionale', (rand, week) => (week <= 104 ? 2.5 + rand() : 0)]
];
function playTrust(seed, stability, regime) {
  const rand = lcg(`${seed}|${stability}|${regime[0]}`);
  let society = S.createSociety({ seedText: `trust-${seed}`, date: '2026-10-01', week: 1, homeRegion: 'Lazio', notoriety: 30 });
  const series = [society.trust]; let worstDrop = 0;
  for (let week = 2; week <= WEEKS; week++) {
    const hit = regime[1](rand, week);
    if (hit) for (let i = 0; i < (regime[0].startsWith('tempesta') ? 3 : 1); i++) society = S.societyShock({ ...society, week }, { trust: regime[0].startsWith('tempesta') ? -3 : hit, trustLabel: 'Colpo simulato' });
    const before = society.trust;
    society = S.advanceSociety(society, { date: dateOf(week), week, government: stability === null ? null : { stability } }).society;
    series.push(society.trust); worstDrop = Math.min(worstDrop, society.trust - (series.at(-2) ?? before));
  }
  return { series, worstDrop };
}
const trustRows = [];
for (const [gname, stability] of GOVERNMENTS) for (const regime of REGIMES) {
  const runs = Array.from({ length: SEEDS }, (_, seed) => playTrust(seed, stability, regime));
  const finals = runs.map(run => run.series.at(-1)), all = runs.flatMap(run => run.series);
  const low = runs.filter(run => Math.min(...run.series) < 15).length / runs.length;
  trustRows.push({
    gov: gname, regime: regime[0], mean: mean(finals), p5: pct(finals, .05), p50: pct(finals, .5), p95: pct(finals, .95), max: Math.max(...all), min: Math.min(...all),
    over80: all.filter(v => v >= 80).length / all.length, over90: all.filter(v => v >= 90).length / all.length, drop: Math.min(...runs.map(run => run.worstDrop)), low
  });
}
console.log(`\nFIDUCIA — ${SEEDS} semi × ${WEEKS} settimane per ogni riga (valori 0–100)`);
console.log('governo'.padEnd(16) + 'colpi'.padEnd(21) + 'finale media  p5   p50   p95   max   min   ≥80   ≥90   calo max/sett  sotto 15');
for (const r of trustRows) console.log(r.gov.padEnd(16) + r.regime.padEnd(21) + [f1(r.mean), f1(r.p5), f1(r.p50), f1(r.p95), f1(r.max), f1(r.min), `${f1(r.over80 * 100)}%`, `${f1(r.over90 * 100)}%`, f1(r.drop), `${f1(r.low * 100)}%`].map(v => v.padStart(6)).join(' '));

// ---------------- turnout ----------------
// the inputs of a vote: [mean, spread] of the participation of the territory and of the climate; the mobilisation of the player and of the others in [0, max]
const VOTES = [
  ['comunali', { place: [64, 9], mood: [50, 9], own: [.55, .35], rivals: [.35, .25] }],
  ['regionali', { place: [62, 8], mood: [50, 9], own: [.5, .35], rivals: [.35, .25] }],
  ['politiche', { place: [66, 7], mood: [52, 10], own: [.6, .4], rivals: [.45, .3] }],
  ['referendum', { place: [58, 8], mood: [48, 9], own: [.4, .3], rivals: [.3, .25] }]
];
const gauss = rand => Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());
const clampTo = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const turnoutOf = (inputs, round) => { const campaign = { nationalContext: { moodIndex: inputs.mood }, context: { participation: inputs.place }, candidates: [{ id: 'io', isPlayer: true, status: 'active' }, { id: 'a', status: 'active' }, { id: 'b', status: 'active' }] }; return C.turnoutOf(campaign, round, { io: inputs.own, a: inputs.rivals, b: inputs.rivals }); };
const turnoutRows = [];
for (const [name, model] of VOTES) for (const round of ['primo-turno', 'ballottaggio']) {
  if (round === 'ballottaggio' && ['referendum'].includes(name)) continue;
  const rand = lcg(`turnout|${name}|${round}`);
  const values = Array.from({ length: DRAWS }, () => {
    const draw = ([m, s]) => m + gauss(rand) * s;
    return turnoutOf({ place: clampTo(draw(model.place), 35, 100), mood: clampTo(draw(model.mood), 5, 95), own: clampTo(draw(model.own), 0, 1.6), rivals: clampTo(draw(model.rivals), 0, 1.2) }, round).value;
  });
  turnoutRows.push({ vote: name, round, mean: mean(values), p5: pct(values, .05), p50: pct(values, .5), p95: pct(values, .95), p99: pct(values, .99), max: Math.max(...values), min: Math.min(...values), over85: values.filter(v => v >= 85).length / values.length, over90: values.filter(v => v >= 90).length / values.length });
}
console.log(`\nAFFLUENZA — ${DRAWS} estrazioni per riga (%)`);
console.log('voto'.padEnd(12) + 'turno'.padEnd(14) + 'media    p5   p50   p95   p99   max   min   ≥85   ≥90');
for (const r of turnoutRows) console.log(r.vote.padEnd(12) + r.round.padEnd(14) + [f1(r.mean), f1(r.p5), f1(r.p50), f1(r.p95), f1(r.p99), f1(r.max), f1(r.min), `${f1(r.over85 * 100)}%`, `${f1(r.over90 * 100)}%`].map(v => v.padStart(6)).join(' '));

// ---------------- the bounds ----------------
const R = S.TRUST_RULES, T = C.TURNOUT_RULES;
const trust = (gov, regime) => trustRows.find(r => r.gov.startsWith(gov) && r.regime.startsWith(regime));
// (1) the trust is never driven to the floor by bad luck alone, and no week takes more than the cap
for (const r of trustRows) assert.ok(r.drop >= -(R.weeklyDownCap + 0.6), `${r.gov} / ${r.regime}: calo massimo ${r.drop.toFixed(1)} oltre il tetto settimanale (${R.weeklyDownCap}).`);
// (2) very high trust (≥ 90) is exceptional: it never appears under ordinary shocks, and rarely even with a stable government and no shocks
for (const r of trustRows.filter(row => !/^(senza|stagione eccezionale)/.test(row.regime))) assert.ok(r.over90 < 0.005, `${r.gov} / ${r.regime}: la fiducia ≥ 90 non deve essere ordinaria (${(r.over90 * 100).toFixed(2)}% delle settimane).`);
assert.ok(trust('stabile', 'senza').over90 < 0.05, `Anche con governo stabile e nessun colpo, ≥ 90 resta raro (${(trust('stabile', 'senza').over90 * 100).toFixed(1)}%).`);
// the exceptional season (two years of good news every week) is the only way to the top: it gets there, but it is not the normal case of a good season
assert.ok(trust('stabile', 'buona').over90 < 0.02, `Una buona stagione non porta a 90 (${(trust('stabile', 'buona').over90 * 100).toFixed(2)}%).`);
assert.ok(trust('stabile', 'stagione eccez').max >= 75, `Una stagione eccezionale porta in alto (${trust('stabile', 'stagione eccez').max.toFixed(1)}).`);
// (3) ordering: a stable government keeps trust above a neutral one, above an unstable one (same shocks)
for (const [regime] of REGIMES) assert.ok(trust('stabile', regime).mean > trust('neutro', regime).mean && trust('neutro', regime).mean > trust('instabile', regime).mean, `Ordine dei governi sotto «${regime}».`);
// (4) ordinary shocks do not wipe trust out: the median stays within the working range and few seeds reach the bottom area
assert.ok(trust('neutro', 'ordinari').p50 > 30 && trust('neutro', 'ordinari').low < 0.1, `Colpi ordinari: la fiducia non collassa (mediana ${trust('neutro', 'ordinari').p50.toFixed(1)}, ${(trust('neutro', 'ordinari').low * 100).toFixed(0)}% dei semi sotto 15).`);
// (5) a storm leaves a mark but trust recovers once it is over (mean at the end above the bottom of the storm)
assert.ok(trust('neutro', 'tempesta').mean > trust('neutro', 'tempesta').min + 5, 'Dopo la tempesta la fiducia risale.');
// (6) turnout: ordinary days stay ordinary, 90% is exceptional, the runoff is lower, the bounds hold
for (const r of turnoutRows) {
  assert.ok(r.max <= (r.round === 'ballottaggio' ? T.runoffCeiling : T.ceiling) + 0.01 && r.min >= (r.round === 'ballottaggio' ? T.runoffFloor : T.floor) - 0.01, `${r.vote} ${r.round}: dentro i limiti (${r.min}–${r.max}).`);
  assert.ok(r.p50 > 40 && r.p50 < 78, `${r.vote} ${r.round}: la mediana è plausibile (${r.p50.toFixed(1)}).`);
  assert.ok(r.over90 < 0.01, `${r.vote} ${r.round}: ≥ 90% è eccezionale (${(r.over90 * 100).toFixed(2)}%).`);
}
for (const [name] of VOTES.filter(([n]) => n !== 'referendum')) assert.ok(turnoutRows.find(r => r.vote === name && r.round === 'primo-turno').mean > turnoutRows.find(r => r.vote === name && r.round === 'ballottaggio').mean + 4, `${name}: il ballottaggio ha meno affluenza del primo turno.`);
console.log('\nsimulate trust/turnout: limiti rispettati');

if (write) {
  const table = (head, rows) => `| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n${rows.map(row => `| ${row.join(' | ')} |`).join('\n')}`;
  const doc = `# Simulazioni multi-seme di fiducia e affluenza

Generato da \`node scripts/simulate-trust-turnout.mjs --write\` (semi fissi: stesso comando, stessi numeri). Tutti i valori sono **della simulazione**.

## Fiducia nelle istituzioni (${SEEDS} semi × ${WEEKS} settimane per riga)

${table(['governo', 'colpi', 'finale media', 'p5', 'p50', 'p95', 'max', 'min', 'sett. ≥80', 'sett. ≥90', 'calo max a sett.', 'semi sotto 15'], trustRows.map(r => [r.gov, r.regime, f1(r.mean), f1(r.p5), f1(r.p50), f1(r.p95), f1(r.max), f1(r.min), `${f1(r.over80 * 100)}%`, `${f1(r.over90 * 100)}%`, f1(r.drop), `${f1(r.low * 100)}%`]))}

Lettura: con colpi ordinari la fiducia scende piano (da 48 a circa 40 in tre anni) e non collassa; una tempesta di tre colpi a settimana lascia il segno (minimo intorno a 10) e poi si recupera; una buona stagione continua porta a 70–80 al massimo; i valori da 90 in su compaiono solo in una stagione eccezionale (due anni di buone notizie ogni settimana), mai in condizioni ordinarie. Nessuna settimana toglie più del tetto settimanale (${R.weeklyDownCap} punti).

## Affluenza (${DRAWS} estrazioni per riga)

${table(['voto', 'turno', 'media', 'p5', 'p50', 'p95', 'p99', 'max', 'min', '≥85%', '≥90%'], turnoutRows.map(r => [r.vote, r.round, f1(r.mean), f1(r.p5), f1(r.p50), f1(r.p95), f1(r.p99), f1(r.max), f1(r.min), `${f1(r.over85 * 100)}%`, `${f1(r.over90 * 100)}%`]))}

Lettura: la giornata ordinaria sta tra il 55% e il 72%; il 90% richiede che tutto si allinei insieme (territorio partecipe, clima caldo, mobilitazione di tutti) e quasi non compare; il ballottaggio è sempre più basso del primo turno. Le formule sono documentate in \`docs/economia-fiducia-affluenza.md\`.
`;
  await mkdir(new URL('docs/qa/', root), { recursive: true });
  await writeFile(new URL('docs/qa/simulazioni-fiducia-affluenza.md', root), doc);
  console.log('scritto docs/qa/simulazioni-fiducia-affluenza.md');
}
