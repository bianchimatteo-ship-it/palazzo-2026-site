// Honest history: a line chart needs two real observations; with one it says the current value instead of drawing a trend out of nothing; with none, that there is no data.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const { lineChart } = await import(new URL(`../src/ui/charts.js${build ? `?v=${build}` : ''}`, import.meta.url).href);
const one = lineChart({ series: [{ label: 'Cassa', color: '#fff', values: [null, 1200] }], labels: ['S1', 'S2'], unit: ' €' });
assert.ok(/Una sola osservazione/.test(one) && /1200/.test(one) && !/<svg/.test(one), 'Un solo dato: nessun grafico, il valore di oggi.');
const none = lineChart({ series: [{ label: 'Cassa', color: '#fff', values: [null, null] }], labels: ['S1', 'S2'] });
assert.ok(/Nessun dato/.test(none) && !/<svg/.test(none), 'Nessun dato: lo dice.');
const two = lineChart({ series: [{ label: 'Cassa', color: '#fff', values: [1100, 1200] }], labels: ['S1', 'S2'] });
assert.ok(/<svg/.test(two), 'Due osservazioni: il grafico c’è.');
assert.ok(/dalla seconda settimana/.test(lineChart({ series: [{ label: 'x', color: '#fff', values: [5] }], labels: ['S1'] })), 'Una sola settimana: lo dice.');
console.log('Storico onesto verificato: un grafico solo con almeno due osservazioni reali; con una si dice il valore attuale, con nessuna che non ci sono dati.');
// The potential of a result: a range per force, always floor ≤ share ≤ ceiling, nothing invented for a force without data.
const { resultPotential } = await import(new URL(`../src/core/poll-observatory.js${build ? `?v=${build}` : ''}`, import.meta.url).href);
const report = { forces: [{ id: 'a', share: 30 }, { id: 'b', share: 20 }, { id: 'c', share: 5 }], latestAverage: { rows: [{ partyId: 'a', share: 30 }, { partyId: 'b', share: 20 }, { partyId: 'c', share: 5 }] }, loyalty: { a: 90, b: 80, c: 70 }, secondChoice: { a: [{ id: 'b', share: 60 }, { id: 'astensione', share: 40 }], b: [{ id: 'a', share: 50 }, { id: 'c', share: 30 }], c: [{ id: 'b', share: 100 }] } };
const rows = resultPotential(report, { undecided: 20 });
assert.deepEqual(rows.map(row => row.id), ['a', 'b', 'c'], 'Ordinati per quota.');
for (const row of rows) assert.ok(row.floor <= row.share && row.share <= row.ceiling, `${row.id}: minimo ≤ oggi ≤ tetto.`);
assert.ok(rows[0].floor === 27 && rows[1].gain > 0, 'Il minimo è la lealtà degli elettori; chi riceve seconde scelte ha un potenziale.');
assert.deepEqual(resultPotential(null), [], 'Senza dati non si inventa nulla.');
console.log('Potenziale di risultato verificato: minimo = lealtà, tetto = seconde scelte e indecisi, sempre minimo ≤ oggi ≤ tetto.');
