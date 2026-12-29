// The wider range of the finance page: the activities of the politician and of the party (membership drives and renewals, events on the territory, supporters, publications and training, communication
// and digital campaigns, simulated contributions with conditions), the new lasting investments (premises, structures, staff, tools), the recurring lines, the extraordinary expenses, the forecast and the
// advice built on the real numbers. Every activity has a cost, a time, requirements, a chance, an economic and a political result and a risk; nothing creates unlimited money.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '?';
const F = await import(`../src/core/finance-engine.js${v}`);
const R = await import(`../src/data/simulation/finance-rules.js${v}`);
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };
const seeded = seed => { let s = [...seed].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 2654435761) >>> 0, 7); return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const newGame = (funds = 6000, extra = {}) => { const game = { resources: { funds, politicalCapital: 5 }, week: { index: 5 }, status: 'active', party: { org: { treasury: { balance: 9000 } } }, ...extra }; game.finance = F.createFinance({ week: 5, date: '2027-02-01', funds }); return game; };

// ---------- 1. the catalogue ----------
{
  const ops = R.TREASURY_OPERATIONS;
  assert.ok(ops.length >= 22, `almeno ventidue attività (${ops.length})`);
  assert.equal(new Set(ops.map(item => item.id)).size, ops.length, 'identificatori unici');
  for (const spec of ops) {
    assert.ok(spec.cost.funds > 0 && spec.cost.ap >= 1 && spec.weeks >= 1, `${spec.id}: costo e tempi`);
    const chance = spec.outcomes.reduce((sum, item) => sum + item.chance, 0);
    assert.ok(Math.abs(chance - 1) < 0.001, `${spec.id}: le probabilità degli esiti sommano a 1 (${chance})`);
    assert.ok(spec.outcomes.length >= 3 && spec.outcomes.some(item => item.tone === 'warn'), `${spec.id}: c’è anche l’esito debole`);
    assert.ok((spec.group ?? R.OPERATION_GROUP_OF[spec.id]) in R.OPERATION_GROUPS, `${spec.id}: ha una famiglia`);
  }
  for (const group of Object.keys(R.OPERATION_GROUPS)) assert.ok(ops.some(spec => (spec.group ?? R.OPERATION_GROUP_OF[spec.id]) === group), `famiglia ${group} popolata`);
  // nothing creates money out of nothing: the average return of an activity is bounded against what it costs
  for (const spec of ops) { const key = spec.outcomes.some(item => item.income) ? 'income' : 'members'; const mean = spec.outcomes.reduce((sum, item) => sum + item.chance * ((item[key]?.[0] ?? 0) + (item[key]?.[1] ?? 0)) / 2, 0) * (spec.incomePerMember ?? 1); assert.ok(mean <= spec.cost.funds * 14, `${spec.id}: il ritorno medio resta proporzionato (${Math.round(mean)} contro ${spec.cost.funds})`); }
  assert.ok(R.INVESTMENTS.length >= 17 && R.INVESTMENTS.filter(item => item.group).length >= 7, 'nuovi investimenti in sedi, strutture, personale, strumenti');
  assert.ok(R.BUDGET_LINES.length >= 11 && ['eventi', 'consulenze', 'volontari'].every(id => R.BUDGET_LINES.some(line => line.id === id)), 'nuove spese ricorrenti');
  assert.ok(R.FINANCE_SHOCKS.length >= 7, 'nuove spese straordinarie');
  ok(`catalogue: ${ops.length} activities in ${Object.keys(R.OPERATION_GROUPS).length} families, ${R.INVESTMENTS.length} investments, ${R.BUDGET_LINES.length} recurring lines, ${R.FINANCE_SHOCKS.length} shocks`);
}

// ---------- 2. requirements ----------
{
  const game = newGame();
  const byId = id => F.treasuryOperation(id);
  assert.match(F.operationProblem(game, byId('colazione-imprese'), { notoriety: 10 }) ?? '', /notorietà di almeno 25/, 'serve una notorietà minima');
  assert.equal(F.operationProblem(game, byId('colazione-imprese'), { notoriety: 40 }), null);
  assert.match(F.operationProblem(game, byId('newsletter-donatori'), { notoriety: 50 }) ?? '', /Serve prima: Piattaforma/, 'serve un bene che non possiedi');
  assert.match(F.operationProblem(game, byId('contributo-sede'), { notoriety: 50 }) ?? '', /Serve prima: Acquisto della sede/, 'il contributo per la sede richiede la sede');
  const noParty = newGame(6000, { party: null });
  assert.match(F.operationProblem(noParty, byId('rinnovo-tessere'), { notoriety: 50 }) ?? '', /partito/, 'il rinnovo delle iscrizioni è del partito');
  assert.throws(() => F.beginOperation(game, 'colazione-imprese', { week: 5, date: '2027-02-01', notoriety: 5 }), /notorietà/, 'non si può avviare senza i requisiti');
  const owned = newGame(); owned.finance.assets.push({ id: 'piattaforma', boughtWeek: 1, value: 1200 });
  assert.equal(F.operationProblem(owned, byId('newsletter-donatori'), { notoriety: 50 }), null, 'con il bene la newsletter è possibile');
  ok('requirements: notoriety, assets, a party');
}

// ---------- 3. outcomes: economic and political ----------
{
  const outcomes = {};
  for (const id of ['campagna-social', 'contributo-civico', 'gazebo-territorio', 'rinnovo-tessere', 'sponsor-locale']) {
    const seen = new Set(), stats = [], incomes = [];
    for (let k = 0; k < 120; k++) {
      const game = newGame(9000); F.beginOperation(game, id, { week: 5, date: '2027-02-01', notoriety: 60 });
      game.resources.funds -= F.treasuryOperation(id).cost.funds;
      const out = F.settleOperations(game, { week: 5 + F.treasuryOperation(id).weeks, date: '2027-03-01', rand: seeded(`${id}${k}`), notoriety: 60 });
      for (const result of out.results) { seen.add(result.entry.result.outcome); incomes.push(result.entry.result.income); stats.push(JSON.stringify(out.effects.stats)); }
    }
    outcomes[id] = { seen: seen.size, incomes, stats: new Set(stats).size };
    assert.ok(seen.size >= 3, `${id}: tutti gli esiti possibili compaiono (${seen.size})`);
  }
  assert.ok(outcomes['campagna-social'].stats >= 3, 'una campagna sui social ha effetti politici diversi a seconda dell’esito');
  assert.ok(outcomes['contributo-civico'].incomes.includes(0) && Math.max(...outcomes['contributo-civico'].incomes) >= 2800, 'un contributo può essere respinto o pieno');
  // the political result moves the standing when the outcome is good, and a risk can cost more
  const game = newGame(9000); F.beginOperation(game, 'campagna-social', { week: 5, date: '2027-02-01', notoriety: 60 });
  const out = F.settleOperations(game, { week: 9, date: '2027-03-01', rand: () => 0.4, notoriety: 60 });
  assert.ok(out.effects.stats.notoriety >= 1, 'una buona campagna aumenta la notorietà');
  ok('outcomes: different economic and political results, from a failure to a full success');
}

// ---------- 4. the forecast and the advice ----------
{
  const game = newGame(3000);
  game.finance.history = Array.from({ length: 8 }, (_, i) => ({ week: i + 1, income: 400, expense: 900, net: -500, balance: 3000 + (8 - i) * 500, debt: 0 }));
  const forecast = F.financeForecast(game, 12, { notoriety: 40 });
  assert.equal(forecast.points.length, 13);
  assert.ok(forecast.points[12].balance < forecast.points[0].balance && forecast.floor < 0, 'con uscite maggiori delle entrate la previsione scende sotto zero');
  const advice = F.financeAdvice(game, { notoriety: 40 });
  assert.ok(advice.some(item => item.kind === 'cassa' && /settimane/.test(item.text)), 'il consiglio parla della cassa e di quanto regge');
  const indebted = newGame(3000); indebted.finance.debt = 1200; indebted.finance.history = [{ week: 1, income: 800, expense: 600, net: 200, balance: 3000, debt: 1200 }];
  assert.ok(F.financeAdvice(indebted, { notoriety: 40 }).some(item => item.kind === 'debito' && /12 €/.test(item.text)), 'il debito e i suoi interessi sono nei consigli');
  const rich = newGame(8000); rich.finance.history = Array.from({ length: 6 }, (_, i) => ({ week: i + 1, income: 700, expense: 300, net: 400, balance: 8000, debt: 0 }));
  const good = F.financeAdvice(rich, { notoriety: 60 });
  assert.ok(good.some(item => item.kind === 'attivita' && item.id) || good.some(item => item.kind === 'investimento'), 'con conti sani si suggerisce un’attività o un investimento');
  // an operation in progress is counted in the forecast when it falls due
  const pending = newGame(4000); pending.finance.history = [{ week: 1, income: 300, expense: 300, net: 0, balance: 4000, debt: 0 }];
  F.beginOperation(pending, 'cena-raccolta', { week: 5, date: '2027-02-01', notoriety: 40 });
  const withOp = F.financeForecast(pending, 6, { notoriety: 40 });
  assert.ok(withOp.points.some(item => item.expected > 0), 'l’incasso atteso di un’operazione in corso entra nella previsione');
  ok('forecast and advice: from the cash, the debt, the pending activities');
}
console.log(`${n} gruppi di controlli sulle attività finanziarie superati.`);
