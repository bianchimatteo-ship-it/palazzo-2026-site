// Profilo di comuneWins() (Fase 2.7): la prima elaborazione dei comuni vinti da un partito su tutta Italia (nessuna Regione né Provincia), sui comuni ISTAT reali e il voto 2022 ricalcolato.
// Node (tempo puro del motore) e Chrome headless con CPU 1× e 4× (un telefono modesto): mediana e p95 di 5 prove a cache fredda, più la chiamata con cache. Misura e stampa; con --check
// verifica soltanto che la chiamata con cache resti sotto 5 ms e che a CPU 4× la prima elaborazione non superi i 1.000 ms (oltre, va spostata fuori dal percorso del clic).
//   node scripts/probe-comune-wins.mjs [--json] [--check]
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromeAvailable, withBrowser } from './lib/browser.mjs';

const version = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
// the same code in Node and in the page: real comuni, the 2022 vote recomputed, comuneWins for the first list, five cold runs (a new seed each) and one cached
const MEASURE = base => `(async () => {
  const v = '?v=${version}';
  const realData = await import('${base}/src/data/repositories/real-data.js' + v);
  await realData.loadRealDatabase();
  await realData.loadRealCollections(['parties', 'coalitions', 'municipalities']);
  const geography = await realData.loadRealDocument('electoralGeography');
  const population = await realData.loadOptionalRealDocument('municipalPopulation');
  const db = realData.realDatabase;
  const L = await import('${base}/src/core/legislature-engine.js' + v);
  const W = await import('${base}/src/core/world-engine.js' + v);
  const R = await import('${base}/src/core/municipal-rules.js' + v);
  const TR = await import('${base}/src/core/territory-results.js' + v);
  const C = await import('${base}/src/ui/territory-results-card.js' + v);
  const T = await import('${base}/src/ui/territory-page.js' + v);
  const ids = { FDI: 'party-registro-p1-2014-04-ir', PD: 'party-registro-p1-2015-29-ir', M5S: 'party-registro-p1-2022-63-ir', LEGA: 'party-registro-p1-2017-41-ir', FI: 'party-registro-p1-2015-20-ir' };
  const world = W.createWorld({ seedText: 'profilo', date: '2026-09-24', forces: [['FDI', 26], ['PD', 19], ['M5S', 15.4], ['LEGA', 8.8], ['FI', 8.1]].map(([key, share]) => ({ id: ids[key], label: key, share })), realPoll: null });
  const coalitions = [{ id: 'cdx', label: 'Centrodestra', leaderId: ids.FDI, camp: 'destra', partyIds: [ids.FDI, ids.LEGA, ids.FI] }, { id: 'csx', label: 'Centrosinistra', leaderId: ids.PD, camp: 'sinistra', partyIds: [ids.PD] }];
  const vote = L.compactResult(L.runNationalVote({ geography, world, coalitions, date: '2022-09-25', noise: false }));
  const last = { ...vote, id: 'politiche-2022-09-25', date: '2022-09-25' };
  R.setMunicipalPopulationIndex(R.indexMunicipalPopulation(population));
  const hierarchy = TR.buildHierarchy(R.municipalPopulationIndex(), db.municipalities);
  const { totals, lean } = C.territoryInputs(last, geography);
  const partyId = Object.entries(totals).sort((a, b) => b[1] - a[1])[0][0];
  const cold = [];
  for (let n = 0; n < 5; n++) { const t = performance.now(); T.comuneWins({ totals, hierarchy, seed: 'profilo|' + n + '|' + Math.random(), lean, partyId }); cold.push(performance.now() - t); }
  const t = performance.now(); const result = T.comuneWins({ totals, hierarchy, seed: 'profilo|fisso', lean, partyId }); T.comuneWins({ totals, hierarchy, seed: 'profilo|fisso', lean, partyId }); const both = performance.now() - t;
  const t2 = performance.now(); T.comuneWins({ totals, hierarchy, seed: 'profilo|fisso', lean, partyId }); const warm = performance.now() - t2;
  return JSON.stringify({ cold, warm, comuni: result.total, wins: result.wins.length });
})()`;
const stats = list => { const s = [...list].sort((x, y) => x - y); return { mediana_ms: +s[Math.floor(s.length / 2)].toFixed(1), p95_ms: +s[Math.min(s.length - 1, Math.ceil(s.length * 0.95) - 1)].toFixed(1) }; };
const out = {};
{
  const mem = new Map();
  globalThis.localStorage = { getItem: key => mem.get(key) ?? null, setItem: (key, value) => mem.set(key, String(value)), removeItem: key => mem.delete(key) };
  globalThis.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async url => { const body = await readFile(fileURLToPath(new URL(url)), 'utf8'); return { ok: true, status: 200, json: async () => JSON.parse(body) }; };
  const result = JSON.parse(await eval(MEASURE(new URL('..', import.meta.url).href.replace(/\/$/, ''))));
  out.Node = { ...stats(result.cold), cache_ms: +result.warm.toFixed(3), comuni: result.comuni, vinti: result.wins };
  globalThis.fetch = realFetch;   // the browser helper needs the real fetch to reach its local server
}
if (chromeAvailable) await withBrowser(async ({ evaluate, goto, send, waitFor }) => {
  await goto(''); await waitFor(() => evaluate('document.readyState === "complete"'));
  for (const rate of [1, 4]) {
    await send('Emulation.setCPUThrottlingRate', { rate });
    const result = JSON.parse(await evaluate(MEASURE('')));
    out[`Chrome CPU ${rate}×`] = { ...stats(result.cold), cache_ms: +result.warm.toFixed(3), comuni: result.comuni, vinti: result.wins };
  }
  await send('Emulation.setCPUThrottlingRate', { rate: 1 });
});
else out.Chrome = 'NON VERIFICATO (Chrome assente)';
if (process.argv.includes('--json')) console.log(JSON.stringify(out)); else console.table(out);
if (process.argv.includes('--check')) {
  for (const [where, row] of Object.entries(out)) if (typeof row === 'object') assert.ok(row.cache_ms < 5, `${where}: la chiamata con cache resta sotto 5 ms (${row.cache_ms}).`);
  if (out['Chrome CPU 4×']) assert.ok(out['Chrome CPU 4×'].p95_ms <= 1000, `CPU 4×: la prima elaborazione su tutta Italia entro 1.000 ms (p95 ${out['Chrome CPU 4×'].p95_ms}).`);
}
