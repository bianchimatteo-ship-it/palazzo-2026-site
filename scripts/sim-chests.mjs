// WHAT THE CHESTS ARE WORTH over six seasons, for three kinds of player, on the REAL draw of the Worker (worker-chest-odds.js): how many objects, how many funds, how many times an object already owned, and what share of the income of the career
// they are (incomes and weeks played: docs/qa/pass-simulazione.json). Nothing here touches a database, a price or a sale.
//   node scripts/sim-chests.mjs [--runs=400] [--before=<an older src/data/chests.js, with its own contentsOf>]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as O from '../worker-chest-odds.js';
import { CHEST_ITEMS, SILVER_ITEMS, COLLECTIONS, SETS } from '../src/data/chests.js';
const arg = (name, fallback) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback, RUNS = Number(arg('runs', 400)), SEASONS = 6;
const pass = JSON.parse(readFileSync(new URL('../docs/qa/pass-simulazione.json', import.meta.url), 'utf8')), random = n => Math.floor(Math.random() * n);
// the chests of one season without paying anything: weeks with five daily prizes (nine days, eighteen, twenty-nine out of thirty-one) and the chests of the free Pass (levels 18 and 28)
const FREE = { occasionale: { weekly: 0, pass: 1 }, regolare: { weekly: 2, pass: 2 }, moltoattivo: { weekly: 4, pass: 2 } };
const incomes = { comunale: pass.economy.comunale.entrateLordePerSettimana, deputato: pass.economy.deputato.entrateLordePerSettimana };
const parts = prize => (prize.kind === 'oggetto' ? [prize.id, ...(prize.with ?? [])] : []);
function many(draw, list) {
  const total = { objects: 0, again: 0, funds: 0, other: 0, last: 0, firstDone: 0, full: 0 };
  for (let run = 0; run < RUNS; run++) { const owned = new Set(); let opened = 0, done = 0;
    for (let s = 1; s <= SEASONS; s++) for (const chest of list) { opened++; const before = owned.size; let funds = 0; for (const prize of draw(chest, { owned: new Set(owned), random })) { const ids = parts(prize); if (ids.length) { if (ids.every(id => owned.has(id))) total.again++; ids.forEach(id => owned.add(id)); total.objects++; } else if (prize.type === 'funds') funds += prize.amount; else total.other++; } total.funds += funds; if (s === SEASONS) total.last += funds;
      if (!done && (chest === 'argento' ? SILVER_ITEMS : chest === 'tricolore' ? COLLECTIONS.bandiera.items : COLLECTIONS.colle.items).every(id => owned.has(id))) done = opened; if (before === owned.size && done && !total.any) total.any = opened; }
    if (done) { total.firstDone += done; total.full++; } }
  const n = key => total[key] / RUNS; return { objects: n('objects'), again: n('again'), funds: n('funds'), last: n('last'), done: total.full ? total.firstDone / total.full : null, full: total.full / RUNS };
}
const it = n => Math.round(n).toLocaleString('it-IT'), one = n => (n === null ? '—' : n.toLocaleString('it-IT', { maximumFractionDigits: 1 })), versions = [['adesso', O.contentsOf]];
if (arg('before')) versions.unshift(['prima', (await import(pathToFileURL(arg('before')).href)).contentsOf]);
console.log('| Giocatore | Regole | Casse Argento a stagione | Oggetti in sei stagioni | Doppioni | Collezione completa alla cassa n. | Fondi in sei stagioni | Fondi nell’ultima stagione | Sulle entrate di una carriera comunale | di un deputato |\n| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const [player, k] of Object.entries(FREE)) for (const [label, draw] of versions) { const list = Array(k.weekly + k.pass).fill('argento'), r = many(draw, list), weeks = pass.seasons[player].settimaneDiGioco, quota = level => `${one(r.funds / SEASONS / (incomes[level] * weeks) * 100)}%`; console.log(`| ${pass.assumptions.players[player].label} | ${label} | ${list.length} | ${one(r.objects)} | ${one(r.again)} | ${one(r.done)} | ${it(r.funds)} € | ${it(r.last)} € | ${quota('comunale')} | ${quota('deputato')} |`); }
console.log('\n| Cassa | Regole | Oggetti nella prima | Fondi medi, collezione da finire | Collezione completa alla cassa n. (media) | Fondi medi, collezione completa |\n| --- | --- | ---: | ---: | ---: | ---: |');
for (const chest of ['argento', 'tricolore', 'presidenziale']) for (const [label, draw] of versions) { let objects = 0, fresh = 0, full = 0; const all = new Set([...CHEST_ITEMS, ...Object.values(SETS).flat()]), funds = list => list.filter(p => p.type === 'funds').reduce((a, p) => a + p.amount, 0), N = 20_000; for (let i = 0; i < N; i++) { const a = draw(chest, { owned: new Set(), random }); objects += a.filter(p => p.kind === 'oggetto').length; fresh += funds(a); full += funds(draw(chest, { owned: new Set(all), random })); }
  const r = many(draw, Array(4).fill(chest)); console.log(`| ${chest} | ${label} | ${one(objects / N)} | ${it(fresh / N)} € | ${one(r.done)} | ${it(full / N)} € |`); }
