// The fiscal margin of the public budget (core/society-engine.js): every movement is kept with its reason and the reasons add up to the real change — in the week's refill, in a measure, in a budget law, in a
// shock, in a spending review. The margin is told apart from the party treasury and the personal funds; the fight against evasion has numbers that ARE the ones the budget law uses; the arithmetic was not
// touched (the ledger only writes down what the old formulas did); old saves without a ledger run.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const build = (await readFile(new URL('index.html', root), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const S = await import(new URL(`src/core/society-engine.js?v=${build}`, root).href);
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };
const dateOf = week => new Date(Date.UTC(2026, 9, 1) + week * 7 * 86400000).toISOString().slice(0, 10);
const make = seed => S.createSociety({ seedText: seed, date: '2026-10-01', week: 1, homeRegion: 'Lazio', notoriety: 30 });
const sumWeek = (society, week) => (society.publicFinance.ledger ?? []).filter(item => item.week === week).reduce((sum, item) => sum + item.delta, 0);

// ---- the weeks ----
{
  let society = make('margine'); const results = [];
  for (let week = 2; week <= 30; week++) {
    const before = society.publicFinance.headroom;
    society = S.advanceSociety(society, { date: dateOf(week), week, government: { stability: 55 } }).society;
    const real = Math.round((society.publicFinance.headroom - before) * 100) / 100;
    results.push([real, Math.round(sumWeek(society, week) * 100) / 100]);
  }
  assert.ok(results.every(([real, logged]) => Math.abs(real - logged) <= 0.08), `Ogni settimana i motivi sommano alla variazione (${JSON.stringify(results.filter(([a, b]) => Math.abs(a - b) > 0.08).slice(0, 3))}).`);
  assert.ok(society.publicFinance.ledger.length <= 40, 'Il registro è limitato.');
  const labels = new Set(society.publicFinance.ledger.map(item => item.label)); for (const label of ['Ritorno verso un margine normale', 'Crescita dell’economia']) assert.ok(labels.has(label), `Tra i motivi c’è «${label}».`);
  ok('settimane: i motivi sommano alla variazione, registro limitato');
}
// ---- a measure, a budget law, a shock, a review ----
{
  let society = make('misure');
  const design = S.measureDesign({ area: 'sanita', instrument: 'investimento', intensity: 1, financing: 'deficit' });
  const before = society.publicFinance.headroom;
  const impact = S.measureImpact(society, design);
  const out = S.applyMeasure(society, design, { title: 'Piano sanità', date: dateOf(2), week: 2 }); society = out.society;
  assert.ok(Math.abs((before - society.publicFinance.headroom) - impact.marginUse) < 0.11, 'La misura consuma esattamente il margine che dichiarava.');
  const entry = society.publicFinance.ledger.find(item => item.label === 'Misura: Piano sanità'); assert.ok(entry && Math.abs(entry.delta + impact.marginUse) < 0.11, 'Il registro dice quanto ne ha usato la misura.');
  const plan = { allocations: {}, sectors: { sanita: 1 }, levers: { sanzioni: 2 }, taxes: 0 };
  const b0 = society.publicFinance.headroom, bi = S.budgetImpact(society, plan);
  society = S.applyBudgetPlan(society, plan, { date: dateOf(3), week: 3, title: 'Manovra di prova' });
  const parts = society.publicFinance.ledger.filter(item => item.week === 3 && /Manovra di prova/.test(item.label));
  assert.equal(parts.length >= 2, true, 'La legge di bilancio ha le sue parti (spesa, gettito, nuovo anno).');
  assert.ok(Math.abs(parts.reduce((sum, item) => sum + item.delta, 0) - (society.publicFinance.headroom - b0)) <= 0.12, 'Le parti della manovra sommano al cambiamento.');
  assert.ok(Math.abs(society.publicFinance.headroom - bi.headroomAfter) < 0.06, 'Il margine dopo la manovra è quello annunciato dall’anteprima.');
  const s0 = society.publicFinance.headroom; society = S.societyShock({ ...society, week: 4 }, { headroom: -7 });
  assert.ok(Math.abs((society.publicFinance.headroom - s0) + 7) < 0.11 && society.publicFinance.ledger.some(item => item.week === 4 && item.delta < -6.5), 'Un fatto di cronaca che toglie margine è nel registro.');
  const r0 = society.publicFinance.headroom; const rev = S.applySpendingReview(society, { level: 'media', date: dateOf(5), week: 5 }); society = rev.society;
  assert.ok(society.publicFinance.ledger.some(item => item.label === 'Revisione della spesa' && item.delta > 0) && Math.abs((society.publicFinance.headroom - r0) - rev.summary.headroom) < 0.11, 'La revisione della spesa è nel registro e coincide con il suo riepilogo.');
  ok('una misura, una manovra, un colpo, una revisione della spesa: ognuno nel registro, con la sua cifra');
}
// ---- the report ----
{
  const society = make('rapporto'); society.economy.deficit = 5; society.publicFinance.spread = 260;
  const report = S.marginReport(society);
  assert.equal(report.value, society.publicFinance.headroom); assert.ok(report.next.some(item => item.label === 'Deficit sopra il 4%' && item.delta < 0) && report.next.some(item => item.label === 'Spread alto sui titoli di Stato' && item.delta < 0), 'Il rapporto dice cosa lo spingerà giù da solo.');
  assert.equal(report.docs.initial, 60); assert.equal(report.docs.normal, 55); assert.equal(report.docs.shareByFinancing.evasione, 0.45); assert.equal(report.euLimit, 3);
  assert.ok(Math.abs(report.nextTotal - report.next.reduce((sum, item) => sum + item.delta, 0)) < 0.011);
  ok('rapporto sul margine: valore, impegnato, deficit, spread, cosa lo muove da solo, valori e soglie documentati');
}
// ---- evasion: the numbers are the engine's ----
{
  const society = make('evasione'); society.publicFinance.headroom = 40; society.economy.deficit = 3;
  let last = null;
  for (const level of [0, 1, 2, 3]) {
    const r = S.evasionReport(society, level);
    const withLever = S.budgetImpact(society, { levers: { sanzioni: level } }), without = S.budgetImpact(society, { levers: { sanzioni: 0 } });
    assert.ok(Math.abs(withLever.revenue - without.revenue - r.revenue) < 0.011, `Livello ${level}: il gettito dichiarato è quello della manovra.`);
    assert.ok(Math.abs((withLever.headroomAfter - without.headroomAfter) - r.marginGain) < 0.11, `Livello ${level}: il margine dichiarato è quello della manovra.`);
    assert.ok(Math.abs((withLever.economy.growth - without.economy.growth) - r.growth) < 0.006, `Livello ${level}: la crescita dichiarata è quella della manovra.`);
    if (last) { assert.ok(r.revenue > last.revenue && r.shortfallCost > last.shortfallCost && r.growth < last.growth, 'Più rigore, più gettito, più rischio, meno crescita.'); }
    last = r;
  }
  const r2 = S.evasionReport(society, 2); assert.equal(r2.shortfallChance, 0.4); assert.ok(r2.expectedDeficit < 0, 'Il gettito atteso supera il rischio.'); assert.equal(r2.phaseInWeeks, 6); assert.ok(r2.moods.imprese < 0 && r2.moods.fragili > 0);
  assert.equal(S.evasionReport(society, 99).level, 3); assert.equal(S.evasionReport(society, -4).level, 0);
  ok('evasione: gettito, margine e crescita coincidono con la manovra; più rigore = più gettito e più rischio');
}
// ---- old saves ----
{ const old = make('vecchio'); delete old.publicFinance.ledger; const next = S.advanceSociety(old, { date: dateOf(2), week: 2, government: null }).society; assert.ok(Array.isArray(next.publicFinance.ledger) && next.publicFinance.ledger.length >= 1); assert.equal(S.marginReport(S.normalizeSociety(JSON.parse(JSON.stringify(old)))).ledger.length, 0); ok('vecchi salvataggi: il registro riparte da qui'); }
console.log(`margin ledger: ${n} checks passed`);
