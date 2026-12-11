// The people of the career, the lists of the party, the life of a law after the vote and the optional personal life: they exist on the real state, change over the weeks, answer to the player's actions
// (cost, pause, memory), keep what they must (an optional layer changes nothing while off) and survive a save. Simulated people only.
import assert from 'node:assert/strict';
import { startCareer } from './lib/long-run.mjs';
const { store } = await startCareer({ seed: 'persone-vita', level: 'deputato' });
const get = () => store.getState();
store.advance(21);

// people
assert.ok(get().people?.people?.length >= 12, 'Le persone della carriera esistono.');
const view = store.peopleView(); assert.ok(view.people.length >= 12 && view.people.every(p => p.name && p.ambition && p.actions.length === 5));
const ally = view.people.find(p => p.role === 'alleato');
const capital0 = get().game.resources.politicalCapital;
store.personAct(ally.id, 'sostieni');
const after = store.peopleView().people.find(p => p.id === ally.id);
assert.ok(after.bond > ally.bond && after.memory[0].text.includes('sostenuto'), 'Sostenere una persona ne alza il legame e resta nella sua memoria.');
assert.ok(get().game.resources.politicalCapital <= capital0 - 1 + 0.001, 'Costa capitale politico.');
assert.throws(() => store.personAct(ally.id, 'sostieni'), /Di nuovo possibile/, 'C’è una pausa di settimane.');
assert.throws(() => store.personAct('persona-inesistente', 'ascolta'), /sconosciuta/);
const rival = view.people.find(p => p.role === 'rivale');
store.personAct(rival.id, 'frena');
assert.ok(store.peopleView().people.find(p => p.id === rival.id).grievance > rival.grievance, 'Frenare un rivale ne alza il rancore.');
// the weeks change them
const names = JSON.stringify(get().people.people.map(p => [p.id, Math.round(p.progress)]));
store.advance(70);
assert.notEqual(JSON.stringify(get().people.people.map(p => [p.id, Math.round(p.progress)])), names, 'Le ambizioni avanzano di settimana in settimana.');
assert.ok(get().people.people.filter(p => p.status === 'attivo').length >= 12, 'Chi esce di scena viene sostituito.');

// lists
const election = get().game.elections.find(item => ['upcoming', 'open'].includes(item.status));
if (election) {
  const list = store.composeList(election.id);
  assert.ok(list.entries.length >= 5 && list.entries.every((e, i) => e.position === i + 1), 'La lista è ordinata e numerata.');
  assert.ok(get().game.party.lists[list.electionType], 'La lista è salvata nel partito.');
}

// law cycle: simulated Parliament approves laws; the cycle follows them
const cycle = store.lawCycleView(); assert.ok(Array.isArray(cycle.items) && Array.isArray(cycle.done));
store.advance(120);
const later = store.lawCycleView();
assert.ok(later.items.length + later.done.length > 0, 'Le leggi approvate entrano nel ciclo di attuazione.');
for (const row of [...later.items, ...later.done]) assert.ok(row.stageLabel && row.actions.length === 3);
assert.throws(() => store.lawCycleAct('legge-che-non-esiste', 'sollecita'), /sconosciut/);

// personal life: off = nothing; on = lives; off again = stops
const statsBefore = JSON.stringify(get().personal ?? null);
assert.equal(statsBefore, 'null', 'Spenta (mai accesa), la vita personale non esiste.');
assert.throws(() => store.personalAct('riposo'), /spenta/);
store.personalToggle(true); assert.equal(store.personalView().enabled, true);
const ap = get().game.week.ap;
if (ap >= 1) { const stress = store.personalView().meters.find(m => m.id === 'stress').value; store.personalAct('riposo'); assert.ok(store.personalView().meters.find(m => m.id === 'stress').value < stress, 'Il riposo abbassa lo stress.'); assert.equal(get().game.week.ap, ap - 1); }
let events = 0;
for (let i = 0; i < 40 && !store.personalView().pending; i++) store.advance(7);
if (store.personalView().pending) { events++; const choice = store.personalView().pending.choices[0].id; store.personalDecide(choice); assert.equal(store.personalView().pending, null); }
store.personalToggle(false);
const frozen = JSON.stringify(get().personal); store.advance(14); assert.equal(JSON.stringify(get().personal).replace(/"week":\d+,"date":"[^"]*"/, ''), frozen.replace(/"week":\d+,"date":"[^"]*"/, ''), 'Spenta di nuovo, non cambia più nulla.');

// a saved game keeps it
const saved = JSON.parse(JSON.stringify(get()));
assert.ok(saved.people && saved.lawCycle && saved.personal, 'Persone, ciclo delle leggi e vita personale sono nel salvataggio.');
console.log(`Persone, liste, ciclo delle leggi e vita personale verificati (eventi di vita: ${events}; leggi seguite: ${later.items.length + later.done.length}).`);
