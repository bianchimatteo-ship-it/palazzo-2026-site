// The chart of a territory (core/territory-model.js): the real figures add up as in the releases, every real entry has its source, every estimate its method, a comune never passes off the figure of its region as its own.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)[1], v = `?v=${build}`;
const F = await import(`../src/data/territory-facts.js${v}`), M = await import(`../src/core/territory-model.js${v}`), R = await import(`../src/core/municipal-rules.js${v}`), G = await import(`../src/data/regions.js${v}`);
let done = 0; const ok = (value, text) => { assert.ok(value, text); done++; };
const index = R.indexMunicipalPopulation(JSON.parse(await readFile(new URL('../src/data/real/municipal-population.json', import.meta.url), 'utf8')));
ok(Object.keys(F.REGION_FACTS).sort().join() === [...G.ITALIAN_REGIONS].sort().join(), 'le venti regioni ci sono tutte, con lo stesso nome del gioco');
for (const at of [0, 1, 2]) ok(Object.values(F.REGION_FACTS).reduce((sum, item) => sum + item.firms[at], 0) === F.ITALY.firms[at], `le imprese delle regioni fanno il totale italiano (colonna ${at})`);
for (const key of Object.keys(F.ITALY.flows)) ok(Math.abs(Object.values(F.AREAS).reduce((sum, area) => sum + area.flows[key], 0) - F.ITALY.flows[key]) <= 2, `le ripartizioni fanno l’Italia (${key})`);
ok(Object.values(F.REGION_FACTS).every(item => F.AREAS[item.area]), 'ogni regione ha la sua ripartizione');
ok(Object.values(F.TERRITORY_SOURCES).every(item => /^https:\/\//.test(item.url) && item.year), 'ogni fonte ha indirizzo e anno');
const place = { municipality: 'Siena', region: 'Toscana', provinceName: 'Siena', provinceCode: '052' };
for (const level of ['comune', 'provincia', 'regione', 'nazionale']) {
  const chart = M.territoryChart({ level, place, index, weeks: 52 });
  ok(chart.rows.every(item => M.FACT_KINDS[item.kind] && M.FACT_GROUPS[item.group]), `${level}: ogni voce ha tipo e gruppo`);
  ok(chart.rows.filter(item => item.kind === 'reale').every(item => item.source?.url), `${level}: ogni dato reale ha la fonte`);
  ok(chart.rows.filter(item => item.kind === 'stima').every(item => item.how), `${level}: ogni stima dice come è fatta`);
  ok(chart.rows.filter(item => item.kind === 'assente').every(item => item.value === null && item.why), `${level}: quello che manca è vuoto e dice perché`);
  ok(chart.rows.every(item => item.kind === 'assente' || (item.value !== null && item.value !== undefined && !Number.isNaN(item.value))), `${level}: nessun valore vuoto spacciato per dato`);
  ok(new Set(chart.rows.map(item => item.id)).size === chart.rows.length, `${level}: nessuna voce doppia`);
}
const comune = M.territoryChart({ level: 'comune', place, index }), of = (chart, id) => chart.rows.find(item => item.id === id);
ok(of(comune, 'residenti').value === index.get('052032').populationResident, 'i residenti sono quelli del comune, trovato per nome');
for (const id of ['eta', 'reddito', 'pil', 'imprese', 'figli', 'interne', 'vita']) ok(of(comune, id).scope, `il comune dice che «${id}» è di un territorio più grande`);
ok(of(comune, 'nati').kind === 'stima' && of(comune, 'imprese-luogo').kind === 'assente', 'i nati del comune sono una stima, le sue imprese non sono pubblicate');
const calabria = M.territoryChart({ level: 'regione', place: { region: 'Calabria' }, index });
ok(of(calabria, 'reddito').value === 16800 && !of(calabria, 'reddito').scope && of(calabria, 'eta').scope === 'Mezzogiorno', 'il dato stampato per la regione è suo, gli altri dicono di chi sono');
const later = M.territoryChart({ level: 'regione', place: { region: 'Basilicata' }, index, weeks: 520 });
ok(of(later, 'oggi').value < of(later, 'residenti').value * 0.93 && of(later, 'oggi').kind === 'stima', 'dopo dieci anni la stima si muove e il dato reale no');
const torino = M.territoryChart({ level: 'provincia', place: { municipality: 'Torino', region: 'Piemonte', provinceName: 'Torino', provinceCode: '001' }, index });
ok(of(torino, 'residenti').value > 2e6, 'le città metropolitane hanno la loro popolazione');
ok(M.territoryChart({ level: 'comune', place: { region: 'Toscana' }, index: null }).rows.some(item => item.id === 'residenti' && item.kind === 'assente'), 'senza dati lo dice');
console.log(`check-territory-chart: ${done} superati, 0 falliti`);
