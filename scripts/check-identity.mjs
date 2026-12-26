// The shared generator of identities (core/identity.js): complete names, varied, deterministic, region and country aware, with no technical placeholder; old saves' placeholders are repaired from the stable id and
// real politicians are never touched; the generated people of the engines (committee leaders, assessors, race candidates, members of the European Parliament) have real-looking names.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const build = (await readFile(new URL('index.html', root), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const I = await import(new URL(`src/core/identity.js?v=${build}`, root).href);
const R = await import(new URL(`src/core/seat-roster.js?v=${build}`, root).href);
const L = await import(new URL(`src/core/local-engine.js?v=${build}`, root).href);
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };
const full = text => /^\S{2,}(\s+\S{2,})+$/.test(text) && !I.isPlaceholderName(text) && !/simulat/i.test(text);

const ids = Array.from({ length: 600 }, (_, k) => I.identityOf(`persona-${k}`));
assert.ok(ids.every(item => full(item.displayName) && item.firstName && item.lastName), 'Nome e cognome completi, mai segnaposto.');
assert.ok(new Set(ids.map(item => item.displayName)).size > 420, `Nomi vari (${new Set(ids.map(item => item.displayName)).size} diversi su 600).`);
assert.deepEqual(ids.slice(0, 50), Array.from({ length: 50 }, (_, k) => I.identityOf(`persona-${k}`)), 'Deterministico: lo stesso seme, la stessa identità.');
assert.ok(ids.some(item => item.gender === 'donna') && ids.some(item => item.gender === 'uomo'), 'Uomini e donne.');
const women = Array.from({ length: 80 }, (_, k) => I.identityOf(`d-${k}`, { gender: 'donna' })), men = Array.from({ length: 80 }, (_, k) => I.identityOf(`u-${k}`, { gender: 'uomo' }));
assert.ok(women.every(item => item.gender === 'donna') && men.every(item => item.gender === 'uomo'), 'Il genere richiesto è rispettato.');
assert.equal(new Set(women.map(item => item.firstName)).size > 20 && women.every(item => !men.some(m => m.firstName === item.firstName)), true, 'Nomi femminili e maschili distinti.');
ok('nomi completi, vari, deterministici, con genere');

const sardi = Array.from({ length: 300 }, (_, k) => I.identityOf(`sarda-${k}`, { region: 'Sardegna' }));
assert.ok(sardi.some(item => ['Cabras', 'Murgia', 'Pinna', 'Mulas', 'Cossu'].includes(item.lastName)), 'Un’assemblea sarda ha anche cognomi sardi.');
const eu = Array.from({ length: 400 }, (_, k) => I.identityOf(`eu-${k}`, { eu: true }));
assert.ok(new Set(eu.map(item => item.country)).size >= 8, `Eurodeputati di molti Paesi (${[...new Set(eu.map(item => item.country))].join(', ')}).`);
assert.ok(eu.every(item => full(item.displayName)), 'Nomi completi anche per gli europei.');
ok('cognomi regionali per le assemblee italiane, nazionalità europee per il Parlamento europeo');

const taken = new Set(); const names = []; for (let k = 0; k < 40; k++) { const who = I.uniqueIdentity(`org-${k % 3}`, taken); taken.add(who.displayName); names.push(who.displayName); }
assert.equal(new Set(names).size, 40, 'Nessun duplicato nella stessa organizzazione.');
ok('nessun duplicato nella stessa organizzazione');

// placeholders of old saves
for (const text of ['Candidato simulato n. 3 · Siena', 'Assessore (figura simulata) · Lista civica', 'Coordinamento regionale (figura simulata)', 'Responsabile simulato', 'Persona simulata', 'Figura simulata']) assert.ok(I.isPlaceholderName(text), `«${text}» è un segnaposto.`);
for (const text of ['Maria Rossi', 'Giorgia Meloni', 'Anna Maria De Luca', 'Coordinamento Giovani Europei']) assert.ok(!I.isPlaceholderName(text), `«${text}» non è un segnaposto.`);
const repaired = R.normalizeSeatPerson({ id: 'persona-gara-xyz', displayName: 'Candidato simulato n. 3 · Siena', firstName: 'Figura', lastName: 'simulata', source: 'simulation', region: 'Toscana' });
assert.ok(full(repaired.displayName) && repaired.displayName === I.identityOf('persona-gara-xyz', { region: 'Toscana' }).displayName, 'Il segnaposto è sostituito da una identità stabile (dal suo id).');
const real = { id: 'p-real', displayName: 'Mario Rossi', firstName: 'Mario', lastName: 'Rossi', source: 'real' };
assert.deepEqual(R.normalizeSeatPerson(real), real, 'Un politico reale non si tocca.');
const own = { id: 'p-sim', displayName: 'Laura Bianchi', firstName: 'Laura', lastName: 'Bianchi', source: 'simulation' };
assert.deepEqual(R.normalizeSeatPerson(own), own, 'Un nome già buono, anche di una persona simulata, non cambia.');
assert.equal(I.humanLabel('Assessore (figura simulata) · Lista civica', 'k').endsWith('Assessore · Lista civica'), true);
ok('i segnaposto dei vecchi salvataggi diventano identità stabili; reali e nomi già buoni intatti');

// the engines
const groups = [{ id: 'a', label: 'Lista A', axis: 0, seats: 8, side: 'maggioranza' }, { id: 'b', label: 'Lista B', axis: 1, seats: 4, side: 'opposizione' }];
const inst = L.createInstitution({ kind: 'comune', name: 'Comune di Prova', date: '2026-10-01', role: 'consigliere', side: 'maggioranza', playerGroupId: 'a', groups, region: 'Puglia' });
assert.ok(inst.executive.members.every(item => /^\S+(\s+\S+)+ · Assessore · /.test(item.label)) && !/simulat/i.test(inst.executive.label), 'La giunta ha nomi e cognomi.');
assert.deepEqual(L.createInstitution({ kind: 'comune', name: 'Comune di Prova', date: '2026-10-01', role: 'consigliere', side: 'maggioranza', playerGroupId: 'a', groups, region: 'Puglia' }).executive.members.map(item => item.label), inst.executive.members.map(item => item.label), 'Stessa giunta ogni volta.');
const europe = R.placeholderPerson({ chamber: 'camera', groupId: 'g', index: 1 }); assert.ok(full(europe.displayName));
ok('giunte e assemblee generate dal motore: nomi e cognomi, stabili');
console.log(`identity: ${n} checks passed`);
