// Amending or repealing a law in force: the approved amendment replaces the effects of the SAME row of the register (no duplicate), the history keeps what it said before, a repeal keeps the row as «abrogata».
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const E = await import(new URL(`../src/core/lawmaking-engine.js?v=${build}`, import.meta.url).href);

const statute = { id: 'statuto-l1', lawId: 'l1', number: 1, title: 'Più medici', area: 'sanita', status: 'vigente', approvedAt: '2026-01-10', policy: { area: 'sanita', instrument: 'assunzioni', intensity: 1, financing: 'deficit' }, amendments: [] };
const base = { statutes: [statute], laws: [], legislature: { number: 1 }, log: [] };
const amend = { id: 'l2', title: 'Modifica di «Più medici»', stage: 'approved', kind: 'ddl', summary: 'Si amplia la portata.', policy: { area: 'sanita', instrument: 'assunzioni', intensity: 3, financing: 'deficit', amends: 'statuto-l1' } };
let next = E.registerStatutes({ ...base, laws: [amend] }, '2026-03-01');
assert.equal(next.statutes.length, 1, 'Nessun duplicato: la legge modificata resta una sola riga.');
const row = next.statutes[0];
assert.equal(row.status, 'vigente'); assert.equal(row.policy.intensity, 3, 'La norma vigente ha ora gli effetti della versione approvata.');
assert.ok(!('amends' in row.policy), 'Il collegamento al procedimento non resta nella norma.');
assert.deepEqual([row.amendments.length, row.amendments[0].before.intensity, row.amendments[0].after.intensity, row.amendments[0].lawId], [1, 1, 3, 'l2'], 'Lo storico conserva il valore di prima, quello di dopo e la legge che ha modificato.');
assert.equal(row.policy.financing, 'deficit', 'Ciò che non cambia resta.');
assert.ok(E.statuteContent(row).length > 0, 'La scheda della legge si legge ancora.');
// a second amendment adds to the history
next = E.registerStatutes({ ...next, laws: [...next.laws, { ...amend, id: 'l3', policy: { ...amend.policy, intensity: 2 } }] }, '2026-06-01');
assert.deepEqual([next.statutes.length, next.statutes[0].policy.intensity, next.statutes[0].amendments.length], [1, 2, 2], 'Seconda modifica: stessa riga, storico di due voci.');
// repeal: the row stays, abrogated, with its history
next = E.registerStatutes({ ...next, laws: [...next.laws, { id: 'l4', title: 'Abrogazione', stage: 'approved', kind: 'ddl', policy: { area: 'sanita', repeals: 'statuto-l1' } }] }, '2026-09-01');
assert.deepEqual([next.statutes.length, next.statutes[0].status, next.statutes[0].amendments.length], [1, 'abrogata', 2], 'Abrogazione: la riga resta, abrogata, con lo storico.');
console.log('Modifica e abrogazione delle leggi in vigore: una riga sola, effetti aggiornati, storico delle versioni, abrogazione che conserva la storia.');
