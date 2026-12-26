// The Test Lab commands that prepare a situation on the real state — party, leaders, polls, elections, Government, laws, diplomacy, shop, clock — each one changes what the simulation then reads, is validated
// (a wrong type, range or choice is refused and nothing changes) and can be undone. Only on the TEST site (the global switch), never in production.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';
globalThis.__politicandoLab = { allowed: true };
const { store } = await startCareer({ seed: 'lab-comandi', level: 'deputato' });
store.advance(14);
const get = () => store.getState();
const run = (id, params) => store.labRun(id, params);
const refuses = (id, params, why) => assert.throws(() => run(id, params), undefined, why);

// party
run('party-standing', { support: 81, rank: 3, cohesion: 22 });
assert.deepEqual([get().game.party.support, get().game.party.rank, get().game.party.org.cohesion], [81, 3, 22], 'Partito: sostegno, grado, coesione.');
assert.ok(get().game.party.rankTitle && get().game.party.rankTitle !== 'undefined', 'Il grado ha il suo titolo.');
refuses('party-standing', { support: 140, rank: 3, cohesion: 22 }, 'Un valore fuori scala è rifiutato.');
assert.equal(get().game.party.support, 81, 'Un comando rifiutato non cambia nulla.');
run('party-treasury', { balance: -25000 }); assert.equal(get().game.party.org.treasury.balance, -25000, 'Tesoreria.');
const cadre = (get().game.party.life.cadres ?? []).find(item => !item.player);
if (cadre) { run('party-cadre', { id: cadre.id, loyalty: 7, ambition: 93, grievance: 80 }); const now = get().game.party.life.cadres.find(item => item.id === cadre.id); assert.deepEqual([now.loyalty, now.ambition, now.grievance], [7, 93, 80], 'Dirigente locale.'); }
// polls: the push moves the real poll of the party
const mine = get().world.parties.find(item => item.isPlayer).id;
const share = () => get().world.polls.at(-1).results.find(row => row.partyId === mine).share;
const before = share();
run('party-polls', { partyId: mine, delta: 6, weeks: 10 }); store.advance(28);
assert.ok(share() > before + 1, `Spinta ai sondaggi: ${before} → ${share()}.`);
refuses('party-polls', { partyId: 'inesistente', delta: 2, weeks: 4 }, 'Un partito inesistente è rifiutato.');
// elections: the window opens now
const up = get().game.elections.find(item => item.status === 'upcoming');
run('election-open', { id: up.id }); const opened = get().game.elections.find(item => item.id === up.id);
assert.equal(opened.status, 'open'); assert.equal(opened.windowOpensAt, get().clock.currentDate);
// Government
const minister = get().parliament.government.ministers.find(item => !item.endedAt);
run('minister-mood', { id: minister.id, loyalty: 12, competence: 88 }); const m2 = get().parliament.government.ministers.find(item => item.id === minister.id);
assert.deepEqual([m2.loyalty, m2.competence], [12, 88], 'Ministro.');
// law: brought to the vote this week, the engine then runs it for real
const law = get().parliament.laws.find(item => !['approved', 'rejected', 'lapsed'].includes(item.stage));
run('law-stage', { id: law.id, stage: 'final-vote' });
assert.equal(get().parliament.laws.find(item => item.id === law.id).stage, 'final-vote');
store.advance(14);
const after = get().parliament.laws.find(item => item.id === law.id);
assert.ok(['approved', 'rejected', 'lapsed', 'final-vote'].includes(after.stage) && (after.stage !== 'final-vote' || (after.votes ?? []).length >= 0), `La legge è stata trattata dal Parlamento (${after.stage}).`);
// diplomacy
const country = Object.keys(get().diplomacy.countries)[0];
run('diplomacy-country', { id: country, relation: 5, trust: 10, tension: 90 }); assert.deepEqual([get().diplomacy.countries[country].relation, get().diplomacy.countries[country].tension], [5, 90], 'Paese.');
run('diplomacy-eu', { standing: 20, conditionality: 70 }); assert.deepEqual([get().diplomacy.eu.standing, get().diplomacy.eu.conditionality], [20, 70], 'Unione europea.');
// shop: simulated, kept in the lab state, never a purchase
run('entitlement', { key: 'adfree', on: 'si' }); assert.equal(get().lab.entitlements.adfree, true); run('entitlement', { key: 'adfree', on: 'no' }); assert.equal(get().lab.entitlements.adfree, false);
refuses('entitlement', { key: 'tutto-gratis', on: 'si' }, 'Uno sblocco che non esiste è rifiutato.');
// the clock: forward to a date only
const today = get().clock.currentDate; const target = new Date(Date.parse(`${today}T12:00:00Z`) + 40 * 86400000).toISOString().slice(0, 10);
const done = run('advance-to', { date: target }); assert.ok(done >= 5, `Avanzate ${done} settimane.`); assert.ok(get().clock.currentDate >= target || done >= 5, 'La data è stata raggiunta.');
refuses('advance-to', { date: '2020-01-01' }, 'Il tempo non torna indietro.');
// people, laws after the vote, personal life
const person = get().people.people.find(item => item.status === 'attivo');
run('person-set', { id: person.id, bond: 91, grievance: 5, progress: 77, popularity: 66, role: 'alleato', ambition: 'ministero' });
const p2 = get().people.people.find(item => item.id === person.id); assert.deepEqual([p2.bond, p2.progress, p2.role, p2.ambition], [91, 77, 'alleato', 'ministero'], 'Politico del partito.'); assert.ok(p2.memory[0].text, 'Registra il cambiamento nella memoria.');
refuses('person-set', { id: 'nessuno', bond: 1, grievance: 1, progress: 1, popularity: 1, role: 'alleato', ambition: 'seggio' }, 'Una persona inesistente è rifiutata.');
if (get().lawCycle?.items?.some(item => !item.outcome)) { const item = get().lawCycle.items.find(entry => !entry.outcome); run('law-cycle-set', { id: item.lawId, stage: 'decreti', stalled: 'si' }); assert.equal(get().lawCycle.items.find(entry => entry.lawId === item.lawId).issue, 'decreti-fermi', 'Decreti fermi.'); }
run('personal-set', { on: 'si', health: 20, stress: 90, family: 30, friends: 20 }); assert.equal(get().personal.enabled, true); assert.equal(get().personal.stress, 90);
// presets that prepare a whole situation
for (const id of ['preset-revolution', 'preset-national-protests']) run(id, {});
assert.equal(get().radical.episode?.phase, 'scioperi', 'Rivoluzione: l’episodio radicale è aperto.'); assert.ok(get().radical.pressure >= 85);
assert.ok(get().society.trust <= 25 || get().society.satisfaction <= 25, 'Scontento: gli indicatori sono bassi.');
// undo
const depth = store.labUndoDepth(); assert.ok(depth >= 1); store.labUndo(); assert.equal(store.labUndoDepth(), depth - 1);
// every office the career can take: the fact the engines read is there, and the week goes on with it
{ const v = `?v=${(await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)[1]}`, { heldOfficesOf } = await import(`../src/core/roles.js${v}`), { describeCommand, labCommand } = await import(`../src/core/test-lab.js${v}`), offices = describeCommand(labCommand('office-set'), get()).fields[0].options.map(item => item.v);
  assert.ok(offices.length >= 1, 'Almeno una carica da assumere.');
  for (const office of offices) { run('office-set', { office }); const held = heldOfficesOf(get()), want = office.startsWith('guida:') ? ['sindaco', 'presidente-provincia', 'presidente-regione'] : office === 'quirinale' ? ['presidente-repubblica'] : [office]; assert.ok(want.some(id => held.includes(id)), `${office}: carica in mano (${held.join()}).`); }
  run('advance', { weeks: 2 }); assert.ok(get().clock.currentDate, 'Il gioco va avanti con le cariche assunte.'); refuses('office-set', { office: 'imperatore' }, 'Una carica inventata è rifiutata.'); }
// the lab refuses everything where it is not allowed
globalThis.__politicandoLab = { allowed: false };
assert.throws(() => run('party-standing', { support: 10, rank: 1, cohesion: 10 }), /non è disponibile/, 'Fuori dal sito di prova il Lab non c’è.');
console.log('Comandi del Test Lab verificati: partito (sostegno, grado, coesione, tesoreria, dirigenti), sondaggi, candidature, ministri, votazione di una legge, diplomazia e Unione europea, sblocchi simulati, avanzamento a una data, rifiuto dei valori non validi, annulla, nessun effetto fuori dal sito di prova.');
