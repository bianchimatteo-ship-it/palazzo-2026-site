// The list of the candidates offered for a race must contain every person of the party who can stand (not a cut of the first sixteen): the real parliamentarians of the party's groups are there too, and when one holds an
// office that would lapse if elected (a deputy who runs for the regional council), the page SAYS it before the choice (the rule of the game, from office-engine), without hiding the person and without bypassing the rule.
import assert from 'node:assert/strict';
import { startCareer } from './lib/long-run.mjs';
let checks = 0; const ok = (v, l) => { assert.ok(v, l); checks++; };
const run = await startCareer({ seed: 'tornata-gare', level: 'deputato', region: 'Toscana' });
const store = run.store;
const real = await import('../src/data/repositories/real-data.js');
await real.loadRealDatabase();
await real.loadRealCollections(['territorialUnits', 'municipalities', 'politicians', 'parliamentaryGroups', 'parties', 'politicalMovements']);
const { RACE_RULES } = await import('../src/data/simulation/race-rules.js');
const db = real.realDatabase;
store.setLocalCalendar(await real.loadRealDocument('localElections'));
store.initializeCommittees(db.territorialUnits);
store.getState().game.party.affiliation = 'founder'; store.getState().game.party.rank = 5;
store.advance(7);
store.setTerritorialData({ units: db.territorialUnits, municipalities: db.municipalities, parties: [...db.parties, ...db.politicalMovements] });
const people = { politicians: db.politicians, groups: db.parliamentaryGroups };
const races = store.races().filter(race => ['regionale', 'provinciale', 'comunale'].includes(race.level));
ok(races.length > 0, 'Ci sono gare territoriali.');
ok(RACE_RULES.maxPoliticians >= 100, 'Il tetto ai politici offerti non taglia più la rosa a sedici.');
let seenReal = 0, withNotes = 0, most = 0;
for (const race of races.slice(0, 6)) {
  const options = store.raceCandidates(race.id, people);
  if (!options) continue;
  most = Math.max(most, options.politicians.length);
  for (const item of options.politicians) {
    ok(item.id && item.label && typeof item.available === 'boolean', 'Ogni voce ha nome e disponibilità.');
    if (item.source === 'real') seenReal++;
    if (item.notes?.length) { withNotes++; ok(/lascia|incompatib|Se eletto/i.test(item.notes[0]), 'La nota dice cosa si lascia.'); }
  }
}
ok(most > 0, `Fino a ${most} politici offerti in una corsa.`);
console.log(`Candidature: ${checks} controlli superati (politici reali visti: ${seenReal}, con avviso di incompatibilità: ${withNotes}, massimo in una corsa: ${most}).`);
