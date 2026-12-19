// Continuity between terms: a mayor re-elected in the same comune keeps the budget, the services, the works and the effects of the territory; what belongs to the term is renewed.
// The council, the majority, the programme and the dates are new; the promises pass only with the same leader and only the open ones; nothing is counted twice; a return after a pause
// and a change of leader are told apart; a province and a region follow the same rule; a career saved before this rule is left as it is.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';

const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const module = path => import(new URL(`../${path}${build ? `?v=${build}` : ''}`, import.meta.url).href);
const E = await module('src/core/local-engine.js');
const { institutionOps } = await module('src/core/store.js');
const lines = [];

const run = await startCareer({ seed: 'continuita', level: 'comunale', fast: true, territorial: true });
const base = run.store.getState();
const first = base.local.institutions.find(item => item.kind === 'comune' && item.status === 'active');
assert.ok(first, 'Il giocatore siede in un consiglio comunale.');
// a patrimony that is recognisable
const rich = structuredClone(first);
rich.executive = { ...rich.executive, leader: 'player' };
rich.budget = { ...rich.budget, margin: 71, localTax: 'alta', failures: 2 };
rich.indicators = Object.fromEntries(Object.keys(rich.indicators).map((key, index) => [key, 40 + index]));
rich.works = [{ id: 'w-1', title: 'Ponte sul fiume', status: 'in-corso', progress: 40 }];
rich.worksArchive = [{ id: 'w-0', title: 'Scuola nuova', status: 'completata' }];
rich.effects = [{ id: 'e-1', area: 'scuola', weeks: 20 }];
rich.commitments = [{ id: 'c-open', status: 'aperto', area: 'trasporti' }, { id: 'c-kept', status: 'rispettato', area: 'scuola' }];
rich.life = { ...(rich.life ?? {}), sat: 62, satStart: 50, debt: 12, counters: { atti: 9 }, snaps: [{ d: '2026-01-01', sat: 50 }] };
rich.worksRecord = { ...rich.worksRecord, completed: 3 };
const withRich = { ...structuredClone(base), local: { institutions: base.local.institutions.map(item => item.id === first.id ? rich : item) } };

// ---------- 1. same leader, same place: the territory continues ----------
const fresh = E.createInstitution({ kind: 'comune', name: rich.name, place: rich.place, region: rich.region, date: '2031-06-01', until: '2036-06-01', role: 'sindaco', side: 'maggioranza', leaderIsPlayer: true, groups: structuredClone(rich.groups).map(group => ({ ...group })) });
const next = institutionOps.withInstitution(structuredClone(withRich), { ...fresh, place: rich.place });
const active = next.local.institutions.find(item => item.kind === 'comune' && item.status === 'active' && E.sameTerritory(item, rich));
const closed = next.local.institutions.find(item => item.id === rich.id && item.status !== 'active');
assert.ok(active && closed, 'Il nuovo mandato è attivo e il vecchio è nello storico.');
assert.equal(active.budget.margin, 71, 'Il margine di bilancio passa al nuovo mandato.');
assert.equal(active.budget.localTax, 'alta', 'L’aliquota locale non torna al valore iniziale.');
assert.equal(active.budget.failures, 2, 'I fallimenti di bilancio restano nella memoria del territorio.');
assert.deepEqual(active.indicators, rich.indicators, 'I servizi restano dove la precedente amministrazione li ha portati.');
assert.equal(active.baseline.services, Math.round(Object.values(rich.indicators).reduce((a, b) => a + b, 0) / Object.keys(rich.indicators).length * 10) / 10, 'Il punto di partenza del nuovo mandato è lo stato attuale.');
assert.equal(active.works.length, 1, 'Il cantiere in corso continua.');
assert.equal(active.worksArchive.length, 1, 'Le opere concluse restano nell’archivio.');
assert.equal(active.worksRecord.completed, 3, 'Il registro delle opere è cumulativo.');
assert.equal(active.effects.length, 1, 'Gli effetti già applicati restano in vigore.');
assert.deepEqual(active.commitments.map(item => item.id), ['c-open'], 'Passa soltanto l’impegno ancora aperto: quello giudicato resta al mandato che lo ha fatto.');
assert.ok(active.archive.some(item => item.id === 'c-kept'), 'L’impegno mantenuto è nell’archivio.');
assert.equal(active.life.debt, 12, 'Il debito del comune non si azzera.');
assert.equal(active.life.satStart, 62, 'Il nuovo mandato misura il gradimento dal punto in cui lo trova.');
assert.deepEqual(active.life.counters, {}, 'I contatori del mandato ripartono.');
assert.equal(active.life.snaps.length, 1, 'Lo storico del gradimento non si perde.');
assert.equal(active.since, '2031-06-01', 'Le date del mandato sono nuove.');
assert.equal(active.termNo, 2, 'Il mandato è il secondo.');
assert.equal(active.carriedFrom, rich.id);
assert.deepEqual([closed.works.length, closed.effects.length, closed.cofin.length], [0, 0, 0], 'Opere ed effetti esistono una volta sola: nel mandato nuovo.');
assert.equal(closed.carriedTo, active.id);
assert.ok(active.history.length > 1 && /nuovo mandato nello stesso territorio/.test(active.history.at(-1).text), 'La storia dice che il territorio continua.');
// idempotent: applying the same renewal again changes nothing more
const twice = institutionOps.withInstitution(structuredClone(next), { ...structuredClone(active), id: `${active.id}-x` });
assert.equal(twice.local.institutions.find(item => item.status === 'active' && E.sameTerritory(item, rich)).works.length, 1, 'Rinnovare ancora non duplica le opere.');
lines.push('stesso territorio: bilancio, servizi, opere, effetti, debito e storia restano; mandato, date e contatori ripartono');

// ---------- 2. another leader: the territory continues, the promises of the leader do not ----------
const other = E.createInstitution({ kind: 'comune', name: rich.name, place: rich.place, region: rich.region, date: '2031-06-01', until: '2036-06-01', role: 'consigliere', side: 'opposizione', leaderIsPlayer: false, groups: structuredClone(rich.groups).map(group => ({ ...group })) });
const changed = institutionOps.withInstitution(structuredClone(withRich), { ...other, place: rich.place });
const act2 = changed.local.institutions.find(item => item.status === 'active' && E.sameTerritory(item, rich));
assert.equal(act2.budget.margin, 71, 'Cambia chi governa, il bilancio del territorio resta.');
assert.equal(act2.commitments.length, 0, 'Le promesse del sindaco uscente non passano a un altro.');
assert.ok(act2.archive.some(item => item.id === 'c-open'), 'La promessa aperta resta nell’archivio del mandato uscente.');
lines.push('cambio di amministratore: territorio conservato, promesse personali no');

// ---------- 3. a return after a pause: the last closed term of the place is the starting point ----------
const paused = institutionOps.closeInstitution(structuredClone(withRich), 'comune', '2029-06-01', 'concluso', { id: rich.id });
assert.equal(paused.local.institutions.some(item => item.id === rich.id && item.status === 'active'), false);
const back = institutionOps.withInstitution(structuredClone(paused), { ...fresh, place: rich.place });
const returned = back.local.institutions.find(item => item.status === 'active' && E.sameTerritory(item, rich));
assert.equal(returned.budget.margin, 71, 'Al ritorno al potere il territorio non riparte da zero.');
assert.equal(returned.works.length, 1, 'Il cantiere lasciato aperto riprende (una sola volta).');
assert.equal(back.local.institutions.filter(item => item.works?.length).length, 1, 'Le opere non sono duplicate tra mandato chiuso e nuovo.');
lines.push('ritorno dopo una pausa: riparte dal territorio, senza duplicati');

// ---------- 4. another place / a new career: nothing is carried ----------
const elsewhere = E.createInstitution({ kind: 'comune', name: 'Comune di Altrove', place: { region: rich.region, municipalityCode: '999999', municipality: 'Altrove' }, region: rich.region, date: '2031-06-01', until: '2036-06-01', role: 'sindaco', side: 'maggioranza', leaderIsPlayer: true, groups: structuredClone(rich.groups).map(group => ({ ...group })) });
const far = institutionOps.withInstitution(structuredClone(withRich), elsewhere);
const farInst = far.local.institutions.find(item => item.id === elsewhere.id);
assert.notEqual(farInst.budget.margin, 71, 'Un altro comune non eredita il patrimonio.');
assert.equal(farInst.carriedFrom, undefined);
assert.equal(far.local.institutions.find(item => item.id === rich.id).status, 'active', 'Il mandato di un altro luogo non viene toccato.');
lines.push('altro luogo: nessuna eredità');

// ---------- 5. all the kinds, and an older save ----------
for (const kind of ['provincia', 'regione']) {
  const a = E.createInstitution({ kind, name: `${kind} prova`, place: { region: 'Toscana' }, region: 'Toscana', territory: { sanita: 50 }, date: '2026-01-01', until: '2031-01-01', role: 'presidente', side: 'maggioranza', leaderIsPlayer: true, groups: structuredClone(rich.groups).map(group => ({ ...group })) });
  const b = E.createInstitution({ kind, name: a.name, place: { region: 'Toscana' }, region: 'Toscana', territory: { sanita: 50 }, date: '2031-01-01', until: '2036-01-01', role: 'presidente', side: 'maggioranza', leaderIsPlayer: true, groups: structuredClone(rich.groups).map(group => ({ ...group })) });
  const marked = { ...a, budget: { ...a.budget, margin: 77 }, works: [{ id: 'k', status: 'in-corso' }] };
  const out = E.carryOverTerm(marked, b);
  assert.equal(out.next.budget.margin, 77, `${kind}: il bilancio continua.`);
  assert.equal(out.next.works.length, 1, `${kind}: le opere continuano.`);
  assert.equal(out.prev.works.length, 0, `${kind}: e non si duplicano.`);
}
const oldSave = E.carryOverTerm({ ...rich, budget: undefined, effects: undefined, works: undefined, worksArchive: undefined, cofin: undefined, worksRecord: undefined, commitments: undefined, life: undefined }, fresh);
assert.ok(oldSave.next.budget && Array.isArray(oldSave.next.works), 'Un salvataggio precedente (campi mancanti) non rompe il rinnovo.');
assert.deepEqual(E.carryOverTerm(null, fresh), { prev: null, next: fresh }, 'Senza mandato precedente non cambia nulla.');
const europe = E.createInstitution({ kind: 'europa', name: 'Parlamento europeo', date: '2024-07-01', role: 'eurodeputato', side: 'maggioranza', playerGroupId: 'ni', groups: [{ id: 'ni', label: 'NI', seats: 10, side: 'maggioranza', axis: 0 }] });
assert.equal(E.carryOverTerm(europe, europe).next, europe, 'Il Parlamento europeo non porta patrimonio.');
lines.push('Province e Regioni; vecchio salvataggio; Parlamento europeo escluso');

console.log(`Continuità tra mandati verificata: ${lines.join('; ')}.`);
