// Trust in the institutions (core/society-engine.js): shocks and the weekly drift go through ONE place that keeps the reasons. A shock that lowers trust counts less the lower trust already is, all the shocks of
// one week together are capped, recovery from the bottom is a little faster, nothing positive is touched, and every week says why trust moved (the parts add up to the change). Governments of different
// stability and length are simulated: a stable one keeps trust up, an unstable one lets it drift down slowly, none collapses in a few weeks, and the same inputs always give the same numbers.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const build = (await readFile(new URL('index.html', root), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const S = await import(new URL(`src/core/society-engine.js?v=${build}`, root).href);
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };
const make = seed => S.createSociety({ seedText: seed, date: '2026-10-01', week: 1, homeRegion: 'Lazio', notoriety: 30 });
const dateOf = week => new Date(Date.UTC(2026, 9, 1) + week * 7 * 86400000).toISOString().slice(0, 10);

// ---- a storm of shocks ----
const R = S.TRUST_RULES;
{
  // three shocks of −3 every week for 24 weeks (the old model took all of it: nine points a week, the floor in five weeks)
  let society = make('tempesta'); society.trust = 48; const series = [];
  for (let week = 2; week <= 25; week++) {
    for (let i = 0; i < 3; i++) society = S.societyShock({ ...society, week }, { trust: -3, trustLabel: 'Scandalo di prova' });
    society = S.advanceSociety(society, { date: dateOf(week), week, government: { stability: 50 } }).society;
    series.push(society.trust);
  }
  const drops = series.map((value, index) => index ? value - series[index - 1] : value - 48);
  assert.ok(Math.min(...drops) >= -(R.weeklyDownCap + 0.5), `Mai più di ${R.weeklyDownCap} punti in una settimana (peggiore ${Math.min(...drops).toFixed(1)}).`);
  assert.ok(series[4] > R.floor + 8, `Dopo cinque settimane di tempesta non è al minimo (${series[4]}): con il vecchio modello lo era.`);
  assert.ok(series.at(-1) < 30, `Le conseguenze restano: dopo 24 settimane di tempesta la fiducia è bassa (${series.at(-1)}).`);
  const slowing = drops.slice(8).reduce((a, b) => a + b, 0) / 16, early = drops.slice(0, 4).reduce((a, b) => a + b, 0) / 4;
  assert.ok(slowing > early, `Più la fiducia è bassa, più lenta la discesa (${early.toFixed(2)} → ${slowing.toFixed(2)} a settimana).`);
  ok('tempesta di shock: tetto settimanale, discesa che rallenta, conseguenze comunque pesanti');
}
// ---- a positive change is never reduced; a single mild shock counts in full at normal trust ----
{
  let society = make('positivo'); society.trust = 20; society.week = 3;
  const up = S.societyShock(society, { trust: +4 }); assert.equal(up.trust, 24, 'Un guadagno non si riduce.');
  society = make('lieve'); society.trust = 48; society.week = 3;
  const one = S.societyShock(society, { trust: -1.5 }); assert.equal(one.trust, 46.5, 'Un colpo lieve a fiducia normale pesa per intero.');
  const low = make('bassa'); low.trust = 15; low.week = 3; const hit = S.societyShock(low, { trust: -3 }); assert.ok(15 - hit.trust < 3 && 15 - hit.trust >= 3 * R.minResilience - 0.11, `A fiducia bassa lo stesso colpo pesa meno (${(15 - hit.trust).toFixed(1)} invece di 3).`);
  const floor = make('minimo'); floor.trust = 5.5; floor.week = 3; assert.ok(S.societyShock(floor, { trust: -30 }).trust >= R.floor, 'Mai sotto il minimo.');
  ok('i guadagni non si riducono, un colpo lieve pesa per intero, a fiducia bassa pesa meno, minimo rispettato');
}
// ---- the reasons ----
{
  let society = make('motivi'); society.trust = 58; const first = society;
  society = S.societyShock({ ...society, week: 2 }, { trust: -2, trustLabel: 'Una polemica' });
  society = S.advanceSociety(society, { date: dateOf(2), week: 2, government: { stability: 70 } }).society;
  const entry = society.trustHistory.at(-1);
  assert.equal(entry.week, 2); assert.ok(entry.parts.some(part => part.label === 'Una polemica' && part.delta < 0), 'Il colpo è tra i motivi, con il suo nome.');
  for (const label of ['Stabilità del governo', 'Ritorno verso la media']) assert.ok(entry.parts.some(part => part.label === label), `Tra i motivi c’è «${label}».`);
  assert.ok(Math.abs(entry.parts.reduce((sum, part) => sum + part.delta, 0) - entry.delta) <= 0.15, `I motivi sommano alla variazione (${entry.parts.map(p => p.delta).join(' + ')} = ${entry.delta}).`);
  assert.ok(entry.to === society.trust && Math.abs(entry.to - entry.from - entry.delta) < 0.06, 'Da, a e variazione coincidono.');
  for (let week = 3; week < 30; week++) society = S.advanceSociety(society, { date: dateOf(week), week, government: null }).society;
  assert.ok(society.trustHistory.length <= R.kept, 'La cronologia è limitata.');
  ok('ogni settimana dice perché la fiducia è cambiata: motivi con nome che sommano alla variazione');
}
// ---- governments of different stability and length ----
const run = (stability, weeks, seed = 'governi') => { let society = make(seed); const series = [society.trust]; for (let week = 2; week <= weeks; week++) { society = S.advanceSociety(society, { date: dateOf(week), week, government: stability === null ? null : { stability } }).society; series.push(society.trust); } return { society, series }; };
{
  const stable = run(80, 104), neutral = run(50, 104), unstable = run(15, 104), none = run(null, 104);
  const end = result => result.series.at(-1);
  assert.ok(end(stable) > end(neutral) && end(neutral) > end(unstable), `Un governo stabile tiene la fiducia più in alto di uno instabile (${end(stable)} > ${end(neutral)} > ${end(unstable)}).`);
  assert.ok(end(unstable) >= 25 && end(unstable) < end(neutral) - 1, `L’instabilità pesa ma la fiducia non crolla in due anni (${end(unstable)}).`);
  for (const [name, result] of [['stabile', stable], ['neutro', neutral], ['instabile', unstable]]) { const drops = result.series.map((v, i) => i ? v - result.series[i - 1] : 0); assert.ok(Math.min(...drops) > -1.5, `${name}: nessuna caduta brusca (${Math.min(...drops).toFixed(2)} a settimana).`); }
  const short = run(15, 26), long = run(15, 104); assert.ok(short.series.at(-1) > long.series.at(-1) - 0.01, 'Più dura l’instabilità, più la fiducia scende (ma sempre più piano).');
  const tail = unstable.series.slice(-26), head = unstable.series.slice(0, 27); assert.ok((tail[0] - tail.at(-1)) < (head[0] - head.at(-1)) + 0.5, 'La discesa rallenta man mano che la fiducia è bassa.');
  assert.deepEqual(run(50, 40).series, run(50, 40).series, 'Stessi dati, stessi numeri.');
  console.log(`      (due anni: stabile ${end(stable)}, neutro ${end(neutral)}, instabile ${end(unstable)}, senza governo ${end(none)})`);
  ok('governi di stabilità e durata diverse: ordinati, nessun crollo, discesa che rallenta, deterministico');
}
// ---- old saves ----
{ const old = make('vecchio'); delete old.trustHistory; delete old.trustParts; delete old.trustMark; delete old.trustWeek; const next = S.advanceSociety(old, { date: dateOf(2), week: 2, government: null }).society; assert.ok(Array.isArray(next.trustHistory) && next.trustHistory.length === 1, 'Un salvataggio senza cronologia riparte da qui.'); ok('vecchi salvataggi: la cronologia riparte da zero senza errori'); }
console.log(`trust model: ${n} checks passed`);
