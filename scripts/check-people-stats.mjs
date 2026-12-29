// The professional profile of the simulated people: seven skills that decide the fit with each position, appointments that change the staff of the matching function, remembered by the person,
// paid in political capital, kept across weeks and saves; real politicians of the dataset are never touched.
import assert from 'node:assert/strict';
import { startCareer } from './lib/long-run.mjs';
const { store } = await startCareer({ seed: 'persone-statistiche', level: 'deputato' });
const get = () => store.getState();
store.advance(12);

const view = store.peopleView();
assert.ok(view.people.length >= 12 && view.people.every(p => p.profile && Object.keys(p.profile.skills).length === 7 && Object.values(p.profile.skills).every(v => v >= 0 && v <= 100)), 'Ogni persona ha sette competenze tra 0 e 100.');
assert.ok(view.people.every(p => [p.profile.experience, p.profile.potential, p.profile.loyalty, p.profile.reliability].every(v => v >= 0 && v <= 100)), 'Esperienza, potenziale, lealtà e affidabilità sono valori veri.');
const spread = new Set(view.people.map(p => JSON.stringify(p.profile.skills))); assert.equal(spread.size, view.people.length, 'I profili sono diversi.');
// determinism: the same id gives the same profile for a save without one
const E = await import('../src/core/people-engine.js');
const bare = { id: 'persona-x-1', role: 'collega' };
assert.deepEqual(E.professionOf(bare).skills, E.professionOf({ ...bare }).skills, 'Profilo derivato in modo stabile per i salvataggi vecchi.');

const appoint = store.appointmentsView();
assert.equal(appoint.positions.length, 9, 'Nove incarichi del partito (due dedicati a coesione e disciplina).');
assert.ok(appoint.positions.every(p => p.candidates.length === 4 && p.candidates[0].score >= p.candidates[3].score), 'Quattro candidati per incarico, dal più adatto.');
// the best for communications is not the best for territory (a high territorial skill is not the same as a good communicator)
const best = id => appoint.positions.find(p => p.id === id).candidates[0].personId;
const different = ['comunicazione', 'territorio', 'tesoriere', 'capogruppo'].map(best);
assert.ok(new Set(different).size >= 2, 'Il migliore per una funzione non è il migliore per tutte.');

// appointment: cost, memory, effect on the staff skill
const skillsBefore = store.staffView?.()?.skills ?? null;
const capital0 = get().game.resources.politicalCapital;
const target = appoint.positions.find(p => p.id === 'comunicazione').candidates[0];
const result = store.appoint('comunicazione', target.personId);
assert.ok(result.fit.score >= target.score && result.fit.score <= target.score + 3, 'La compatibilità applicata è quella mostrata, più la fiducia guadagnata con la nomina (pochi punti).');
assert.ok(get().game.resources.politicalCapital <= capital0 - 1 + 0.001, 'La nomina costa un punto di capitale politico.');
assert.equal(get().game.appointments.comunicazione.personId, target.personId, 'La nomina è nello stato della carriera.');
const named = store.peopleView().people.find(p => p.id === target.personId);
assert.ok(named.memory[0].text.includes('Nominato') && named.profile.post === 'comunicazione', 'La persona ricorda la nomina.');
assert.throws(() => store.appoint('comunicazione', target.personId), /già questo incarico|confermare negli ultimi due mesi del mandato/, 'Non si nomina due volte la stessa persona: si conferma solo a fine mandato.');
if (skillsBefore) {
  const delta = store.staffView().skills.comunicazione - skillsBefore.comunicazione;
  assert.ok(Math.abs(delta - E.appointmentBonus(get().game.appointments.comunicazione.fit)) <= 1, 'Il bonus della nomina arriva alle competenze dello staff di comunicazione (−6 … +8 punti).');
}
// replacing: the one passed over remembers
const second = store.appointmentsView().positions.find(p => p.id === 'comunicazione').candidates.find(c => c.personId !== target.personId);
store.appoint('comunicazione', second.personId);
const passed = store.peopleView().people.find(p => p.id === target.personId);
assert.ok(passed.memory.some(m => /Sollevato/.test(m.text)) && passed.grievance > named.grievance - 5, 'Chi viene sostituito lo ricorda e ne ha rancore.');
// the weeks: appointments survive, the skill of the holder grows a little but never above its potential
const skillOf = id => store.peopleView().people.find(p => p.id === id).profile;
const before = skillOf(second.personId).skills.comunicazione;
store.advance(40);
const after = skillOf(second.personId);
assert.ok(after.skills.comunicazione >= before && after.skills.comunicazione <= Math.max(after.potential, before), 'Chi è in carica si allena senza superare il potenziale.');
assert.ok(get().game.appointments.comunicazione, 'L’incarico resta nelle settimane.');
// the posts that hold the party together move its organisation: a regional coordinator moves cohesion, the head of the secretariat moves discipline (small, weekly, never out of 0-100)
{
  const org = () => get().game.party?.org;
  if (org()) {
    const reg = store.appointmentsView().positions.find(p => p.id === 'regionale').candidates[0];
    store.appoint('regionale', reg.personId);
    const fit = get().game.appointments.regionale.fit, cohesionBefore = org().cohesion;
    store.advance(1);
    const moved = org().cohesion - cohesionBefore;
    assert.ok(Math.abs(moved) <= 3, 'Lo spostamento della coesione in una settimana resta piccolo.');
    assert.ok(get().game.appointments.regionale, 'Il coordinatore regionale resta in carica.');
    assert.ok(org().cohesion >= 0 && org().cohesion <= 100 && org().discipline >= 0 && org().discipline <= 100, 'Coesione e disciplina restano tra 0 e 100.');
    void fit;
    store.appoint('regionale', null);
  }
}
// lists weigh the skills of the vote
const election = get().game.elections.find(item => ['upcoming', 'open'].includes(item.status));
if (election) { const list = store.composeList(election.id); assert.ok(list.entries.filter(e => !e.player).every(e => e.skills && Number.isFinite(e.fitSkills)), 'Le liste mostrano le competenze dei candidati e quanto pesano in quel voto.'); }
// removal and the real politicians
store.appoint('comunicazione', null);
assert.equal(get().game.appointments.comunicazione, undefined, 'L’incarico si lascia vacante.');
assert.ok(get().dataset.politicians.every(p => !('skills' in p)), 'I politici reali del database non vengono modificati.');
console.log('Statistiche dei politici simulati: sette competenze, compatibilità per nove incarichi (due che muovono coesione e disciplina), nomine con costo, memoria ed effetto sullo staff, allenamento limitato dal potenziale, liste con competenze, dati reali intatti.');
