// The roster of candidates (Football-Manager style) on the ONE engine of the races: every person the leader can field has a profile (experience, popularity, reputation, influence, rooting, organisation, charisma,
// loyalty, ambition, potential, fit) that is simulated, deterministic and the same for the same person in the same race; what the data verify (name, party, region) is told apart from the simulated values; the
// profile of the chosen candidate is kept in the race, survives a save and a reload, and MOVES THE RESULT of the vote the party runs by itself (a strong candidate and a weak one of the same race end differently).
// (setup shared with check-races)
// The territorial races of a round (regional, provincial and municipal votes): the leader fields a candidate in each — himself (a campaign he plays), a person of the
// staff, a politician the game knows, a new figure of the simulation — with no days and no money; the others are run by the party with the campaign-engine and leave
// persons, party, territory, candidacy, campaign, polls, result, office and history. One engine for the three levels, rooting that moves the result and never blocks,
// real people and data untouched, a playable calendar (a race to play every year, distance between the ones the player plays), save and reload.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { startCareer, seeded } from './lib/long-run.mjs';

const root = new URL('../', import.meta.url);
const build = (await readFile(new URL('index.html', root), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '?';
const engine = await import(new URL(`src/core/race-engine.js${v}`, root).href);
const { advanceDays } = await import(new URL(`src/core/time.js${v}`, root).href);
const rules = (await import(new URL(`src/data/simulation/race-rules.js${v}`, root).href)).RACE_RULES;
const models = (await import(new URL(`src/data/simulation/campaign-rules.js${v}`, root).href)).ELECTION_MODELS;
const { checkInvariants } = await import(new URL(`src/core/invariants.js${v}`, root).href);
const days = (from, to) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000);
const hashOf = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

// The game as the browser has it (storage, files from disk) and a career of a party leader in Toscana: the same engine, the same real data.
const run = await startCareer({ seed: 'tornata-gare', level: 'deputato', region: 'Toscana' });
const store = run.store;
// ---------- 1. the slate: the real calendar of the votes, nothing invented ----------
const real = await import(new URL(`src/data/repositories/real-data.js${v}`, root).href);
await real.loadRealDatabase();
await real.loadRealCollections(['territorialUnits', 'municipalities', 'politicians', 'parliamentaryGroups', 'parties', 'politicalMovements']);
const db = real.realDatabase;
const calendar = await real.loadRealDocument('localElections');
const realBefore = hashOf({ politicians: db.politicians, parties: db.parties, groups: db.parliamentaryGroups, units: db.territorialUnits });
const TODAY = '2026-09-24';
const hasProvincial = (await import(new URL(`src/data/regions.js${v}`, root).href)).hasProvincialLevel;
const slateArgs = { today: TODAY, calendar, units: db.territorialUnits, municipalities: db.municipalities, avoid: { regions: ['Toscana'], provinceCodes: ['052'], municipalityCodes: ['052032'] }, hasProvincial };
const slate = engine.buildSlate(slateArgs);
assert.deepEqual(engine.buildSlate(slateArgs), slate, 'La stessa data e gli stessi dati: la stessa lista di corse.');
for (const level of ['regionale', 'provinciale', 'comunale']) assert.ok(slate.some(race => race.level === level), `Nella lista ci sono corse di livello ${level}: un solo motore, tre livelli.`);
for (const race of slate) {
  const model = models[race.level];
  assert.equal(days(race.windowOpensAt, race.electionDate), model.campaignDays, `${race.label}: la campagna dura quanto dice il modello (${model.campaignDays} giorni).`);
  assert.equal(days(race.windowOpensAt, race.windowClosesAt), rules.windowDays, `${race.label}: candidature aperte ${rules.windowDays} giorni.`);
  assert.ok(race.windowClosesAt >= TODAY && race.windowOpensAt <= '2027-10-15' && race.nextVote > race.electionDate, `${race.label}: una finestra futura entro l’orizzonte, con il voto seguente dopo.`);
  assert.equal(race.source, 'simulation');
  assert.ok(!(race.territory.name === 'Toscana' || race.territory.provinceCode === '052' || race.territory.municipalityCode === '052032'), `${race.label}: il territorio del giocatore ha il suo voto, non è tra le corse del partito.`);
}
const perDay = {};
for (const race of slate) perDay[`${race.level}|${race.electionDate}`] = (perDay[`${race.level}|${race.electionDate}`] ?? 0) + 1;
assert.ok(Object.entries(perDay).every(([key, count]) => count <= rules.maxPerLevel[key.split('|')[0]]), 'Mai più corse di quante la regola ne dà per livello e giorno.');
const merged = engine.mergeSlate(slate, slate, TODAY);
assert.deepEqual(merged, engine.mergeSlate(merged, slate, TODAY), 'Rinnovare la lista non cambia ciò che c’è già.');
assert.ok(real.realDatabase.municipalities.length > 7000 && slate.filter(race => race.level === 'comunale').every(race => /^\d{6}$/.test(race.territory.municipalityCode)), 'I comuni sono quelli reali dell’ISTAT (capoluoghi).');

// ---------- 2. the same round: the player in Piemonte, staff in Lombardia, a politician in a third region, a new figure in a fourth, a Comune and a Provincia ----------
// Four regions vote in the same round (a custom calendar of the test: the real one has them in different years).
const doc = JSON.parse(JSON.stringify(calendar));
for (const row of doc.regions) if (['Piemonte', 'Lombardia', 'Veneto', 'Campania'].includes(row.region)) row.lastElection = '2022-02-13';
store.setLocalCalendar(doc);
store.initializeCommittees(db.territorialUnits);
let state = store.getState();
state.game.party.affiliation = 'founder'; state.game.party.rank = 5;
store.advance(7);

const parties = [...db.parties, ...db.politicalMovements];
store.setTerritorialData({ units: db.territorialUnits, municipalities: db.municipalities, parties });
const people = { politicians: db.politicians, groups: db.parliamentaryGroups };
const veneto = store.races().find(race => race.territory.name === 'Veneto' && race.level === 'regionale');
assert.ok(veneto, 'C’è la corsa del Veneto.');
const optionsOf = race => store.raceCandidates(race.id, people);
const everyone = options => [options.player, ...options.cadres, ...options.politicians, options.simulation].filter(Boolean);
const FIELDS = engine.PROFILE_FIELDS;

// ---------- 1. every person has a complete, bounded and deterministic profile ----------
const options = optionsOf(veneto);
assert.ok(everyone(options).length >= 4, 'La rosa ha almeno quattro persone (tu, quadri, politici, una figura nuova).');
for (const item of everyone(options)) {
  const profile = item.profile; assert.ok(profile, `${item.label}: ha un profilo.`);
  for (const field of [...FIELDS, 'fit']) assert.ok(Number.isInteger(profile[field]) && profile[field] >= 0 && profile[field] <= 100, `${item.label}: ${field} è un intero da 0 a 100 (${profile[field]}).`);
  assert.equal(profile.simulated, true, 'I valori sono dichiarati simulati.');
  assert.ok(Array.isArray(profile.strengths) && Array.isArray(profile.weaknesses) && Array.isArray(profile.verified));
  assert.equal(profile.rooting, Math.max(0, Math.min(100, Math.round(50 + item.rooting.points * 17))), `${item.label}: il radicamento del profilo è quello della regola del radicamento.`);
}
assert.ok(options.player.profile.verified.join() === 'nome', 'Del giocatore è verificato solo il nome.');
const realOne = options.politicians.find(item => item.source === 'real');
assert.ok(realOne && realOne.profile.verified.join() === 'nome,partito,regione', 'Di un politico reale sono verificati nome, partito e regione, e nient’altro: gli altri valori sono simulati.');
assert.deepEqual(optionsOf(veneto), options, 'Le stesse opzioni, la stessa rosa e gli stessi profili ogni volta.');
store.advance(1);
assert.deepEqual(optionsOf(veneto).cadres.map(item => item.profile), options.cadres.map(item => item.profile), 'Il profilo di una persona non cambia con i giorni.');
const fits = new Set(everyone(options).map(item => item.profile.fit)); assert.ok(fits.size >= 3, 'Persone diverse hanno profili diversi.');
assert.deepEqual(engine.profileExtra(null), {}, 'Senza profilo (una candidatura di prima) nessuno spostamento.');
const strong = { popularity: 90, reputation: 80, experience: 90, influence: 80, charisma: 80 }, weak = { popularity: 10, reputation: 20, experience: 5, influence: 10, charisma: 10 };
const sStrong = engine.profileStats('cadre', engine.profileExtra(strong)), sWeak = engine.profileStats('cadre', engine.profileExtra(weak)), sBase = engine.profileStats('cadre');
assert.ok(sStrong.popularity > sBase.popularity && sWeak.popularity < sBase.popularity && sStrong.experience > sWeak.experience, 'Il profilo sposta le statistiche del tipo: sopra il 50 sale, sotto scende.');
console.log('  ok  profili completi, limitati, deterministici; verificato e simulato distinti');

// ---------- 2. the choice is kept (and survives a save) ----------
const state0 = store.getState();
const ranked = options.cadres.filter(item => item.available).sort((a, b) => b.profile.fit - a.profile.fit);
assert.ok(ranked.length >= 2, 'Ci sono almeno due quadri disponibili.');
const best = ranked[0], worst = ranked.at(-1);
assert.ok(best.profile.fit > worst.profile.fit, `I due quadri hanno idoneità diverse (${best.profile.fit} contro ${worst.profile.fit}).`);
const save = store.exportSave();
const keep = store.chooseRaceCandidate(veneto.id, { kind: 'cadre', id: best.id }, people);
assert.deepEqual(keep.candidacy.profile, best.profile, 'La candidatura conserva il profilo della persona scelta.');
store.loadGame(store.exportSave());
assert.deepEqual(store.races().find(race => race.id === veneto.id).candidacy.profile, best.profile, 'Dopo un salvataggio e un ricaricamento il profilo c’è ancora.');
console.log('  ok  il profilo della persona scelta è nella candidatura e sopravvive al salvataggio');

// ---------- 3. the choice moves the result ----------
// (three careers with the same seed — the storage keeps the most advanced copy of a career, so an older save of the same one would not load back)
const fresh = async () => {
  const other = await startCareer({ seed: 'tornata-gare', level: 'deputato', region: 'Toscana' });
  other.store.setLocalCalendar(doc);
  other.store.initializeCommittees(db.territorialUnits);
  other.store.getState().game.party.affiliation = 'founder'; other.store.getState().game.party.rank = 5;
  other.store.advance(7);
  other.store.setTerritorialData({ units: db.territorialUnits, municipalities: db.municipalities, parties });
  return other.store;
};
const outcome = async which => {
  const other = await fresh();
  const race = other.races().find(item => item.territory.name === 'Veneto' && item.level === 'regionale');
  const list = other.raceCandidates(race.id, people).cadres.filter(item => item.available).sort((x, y) => y.profile.fit - x.profile.fit);
  const choice = which === 'best' ? list[0] : list.at(-1);
  other.chooseRaceCandidate(race.id, { kind: 'cadre', id: choice.id }, people);
  let guard = 0; while (other.races().find(item => item.id === race.id)?.status !== 'held' && guard++ < 160) { assert.notEqual(other.getState().game.status, 'ended'); other.advance(7); }
  const done = other.races().find(item => item.id === race.id);
  assert.equal(done.status, 'held', 'La corsa si conclude.');
  return { share: done.result.share, won: done.result.won, fit: choice.profile.fit };
};
const a = await outcome('best'), b = await outcome('worst'), a2 = await outcome('best');
assert.deepEqual(a2, a, 'Stessa scelta, stesso risultato (determinismo).');
assert.ok(a.fit > b.fit, `I due candidati hanno idoneità diverse (${a.fit} contro ${b.fit}).`);
assert.notEqual(a.share, b.share, `Un candidato forte (${a.fit}) e uno debole (${b.fit}) della stessa corsa non finiscono uguali (${a.share}% contro ${b.share}%).`);
assert.ok(a.share > b.share, `Il candidato con l’idoneità più alta fa meglio (${a.share}% contro ${b.share}%).`);
console.log(`  ok  la scelta cambia il risultato: ${a.share}% con idoneità ${a.fit}, ${b.share}% con ${b.fit}`);

// ---------- 4. a candidacy made before the profiles still settles ----------
{
  const other = await fresh();
  const race = other.races().find(item => item.territory.name === 'Veneto' && item.level === 'regionale');
  const pick = other.raceCandidates(race.id, people).cadres.find(item => item.available);
  other.chooseRaceCandidate(race.id, { kind: 'cadre', id: pick.id }, people);
  other.getState().races.items.find(item => item.id === race.id).candidacy.profile = undefined;   // a candidacy from before the profiles
  delete other.getState().races.items.find(item => item.id === race.id).candidacy.profile;
  let guard = 0; while (other.races().find(item => item.id === race.id)?.status !== 'held' && guard++ < 160) other.advance(7);
  assert.equal(other.races().find(item => item.id === race.id).status, 'held', 'Una candidatura senza profilo (vecchio salvataggio) si risolve come prima.');
}
console.log('  ok  compatibilità con i salvataggi senza profilo');
console.log('check-candidate-roster: ok'); process.exit(0);
