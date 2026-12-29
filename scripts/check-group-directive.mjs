// Direttiva del capogruppo, per intero sul motore e sul negozio dello stato: chi non è capogruppo non può darla (né dal negozio né con una chiamata diretta al motore né con un salvataggio manomesso),
// vale per leggi e fiducia, favorevole/contraria/astensione/nessuna, con gruppo coeso o diviso, è deterministica, sopravvive al salvataggio e il voto personale resta del giocatore.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { makeDemoState } from '../src/data/simulation/demo.js';

const localStore = new Map();
globalThis.localStorage = { getItem: key => localStore.get(key) ?? null, setItem: (key, value) => localStore.set(key, String(value)), removeItem: key => localStore.delete(key) };
const read = async name => JSON.parse(await readFile(new URL('../src/data/real/' + name + '.json', import.meta.url), 'utf8'));
const groups = await read('parliamentary-groups');
const party = (await read('parties')).find(item => item.id === 'party-futuro-nazionale');
const demo = makeDemoState();
const PE = await import('../src/core/parliament-engine.js');
const { store } = await import('../src/core/store.js?directive=' + Date.now());
store.reset();
store.createCareer({
  firstName: 'Alessia', lastName: 'Verdi', birthDate: '1988-04-20', gender: 'donna', region: 'Lombardia', municipality: 'Milano', previousProfession: 'Ricercatrice',
  initialLevel: 'deputato', partyMode: 'new', partyId: '', partyName: 'Lista di prova', partyAbbreviation: 'LDP', partyDescription: 'Partito di prova.', partyOrientation: 'Altro', partyColor: '#285c42',
  currentDate: demo.clock.currentDate, parliamentaryGroupId: 'cam-xix-01', parliamentStartMode: 'real-context', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 }
}, [party], groups);
store.formGovernment(['cam-xix-01', 'cam-xix-02', 'cam-xix-03', 'senato-xix-gruppo-85', 'senato-xix-gruppo-49', 'senato-xix-gruppo-33']);
store.voteGovernmentConfidence();
const start = store.getState();
const gid = start.parliament.player.groupId;
const govId = start.parliament.government.id;
const date = start.clock.currentDate;

// 1. not the leader: refused by the store, by the engine and ignored when it comes from a tampered save
assert.equal(start.parliament.player.leadsGroup, false, 'All’inizio il giocatore non è capogruppo.');
assert.throws(() => store.giveGroupDirective('confidence', govId, 'contrario'), /capogruppo/, 'Il negozio rifiuta chi non è capogruppo.');
assert.throws(() => PE.setGroupDirective(start.parliament, { kind: 'confidence', targetId: govId, choice: 'contrario' }), /capogruppo/, 'Neanche una chiamata diretta al motore aggira il ruolo.');
const forged = { ...start.parliament, directives: { [`law:x`]: { groupId: gid, choice: 'contrario', kind: 'law', targetId: 'x' } } };
assert.equal(PE.directiveOf(forged, 'law', 'x'), null, 'Una direttiva in un salvataggio manomesso è ignorata se non sei capogruppo.');
assert.throws(() => PE.setGroupDirective({ ...start.parliament, player: { ...start.parliament.player, leadsGroup: true } }, { kind: 'altro', targetId: 'x', choice: 'contrario' }), /legge o un voto di fiducia/);
assert.throws(() => PE.setGroupDirective({ ...start.parliament, player: { ...start.parliament.player, leadsGroup: true } }, { kind: 'law', targetId: 'x', choice: 'forse' }), /non valida/);

// 2. the leader: the four choices, kept per target, persisted with the save
const save = JSON.parse(store.exportSave());
save.game.flags = { ...save.game.flags, groupLeader: { groupId: gid } };
store.loadGame(save);
assert.equal(store.getState().parliament.player.leadsGroup, true, 'Il fatto di carriera «capogruppo» è letto dal parlamento.');
const others = { ...store.getState().parliament, government: { ...store.getState().parliament.government, primeMinister: 'simulato', formedBy: 'elezioni' } };
const crisis = PE.triggerGovernmentCrisis(others, date);
const lead = (parliament, choice, kind = 'confidence', targetId = crisis.government.id) => PE.setGroupDirective(parliament, { kind, targetId, choice });
for (const choice of ['favorevole', 'contrario', 'astenuto']) assert.equal(PE.directiveOf(lead(crisis, choice), 'confidence', crisis.government.id)?.choice, choice, `Direttiva «${choice}» registrata.`);
assert.equal(PE.directiveOf(lead(lead(crisis, 'contrario'), 'nessuna'), 'confidence', crisis.government.id), null, '«Nessuna indicazione» la toglie.');
const lawGiven = lead(crisis, 'astenuto', 'law', 'legge-prova');
assert.equal(PE.directiveOf(lawGiven, 'law', 'legge-prova')?.choice, 'astenuto', 'Anche sulle leggi.');
assert.equal(PE.directiveOf(lawGiven, 'confidence', crisis.government.id), null, 'Una direttiva è legata al suo bersaglio.');
const reloaded = JSON.parse(JSON.stringify(lawGiven));
assert.equal(PE.directiveOf(reloaded, 'law', 'legge-prova')?.choice, 'astenuto', 'La direttiva sopravvive al salvataggio e alla ricarica.');
assert.equal(PE.directiveOf({ ...lawGiven, player: { ...lawGiven.player, leadsGroup: false } }, 'law', 'legge-prova'), null, 'Se non guidi più il gruppo la direttiva non vale più.');

// 3. effect: cohesion/discipline/relations change the adherence, a divided group never follows everyone, a compact one never all
const base = { yes: 40, no: 10, abstain: 5 };
const loose = PE.groupDirectiveEffect({ ...base, directive: 'contrario', cohesion: 20, discipline: 20, relation: 20 });
const tight = PE.groupDirectiveEffect({ ...base, directive: 'contrario', cohesion: 95, discipline: 90, relation: 80 });
assert.ok(tight.follow > loose.follow && loose.dissent > 0 && tight.dissent > 0 && tight.adherence <= 0.85 && loose.adherence >= 0.2, 'Adesione crescente con coesione e disciplina, mai totale né nulla.');
for (const directive of ['favorevole', 'contrario', 'astenuto']) { const e = PE.groupDirectiveEffect({ ...base, directive, cohesion: 62, discipline: 50, relation: 50 }); assert.equal(e.yes + e.no + e.abstain, 55, 'I seggi si spostano, non si creano né si perdono.'); }
assert.deepEqual(PE.groupDirectiveEffect({ ...base, directive: 'contrario' }), PE.groupDirectiveEffect({ ...base, directive: 'contrario' }), 'Deterministica.');

// 4. on the confidence vote of a Government of others: applied to the own group, personal vote untouched, no effect on the other groups
const run = (parliament, ballot) => PE.voteGovernmentConfidence(PE.setConfidenceVote(parliament, ballot, crisis.government.id), date).government.confidenceVotes.at(-1);
const withContrary = run(lead(crisis, 'contrario'), 'favorevole'), without = run(crisis, 'favorevole');
const mineRow = vote => vote.votes.find(item => item.chamber === store.getState().parliament.player.chamber).byGroup.find(row => row.groupId === gid);
const otherRows = vote => vote.votes.flatMap(chamber => chamber.byGroup).filter(row => row.groupId !== gid).map(row => [row.groupId, row.yesVotes, row.noVotes]);
assert.ok(mineRow(withContrary).directive && mineRow(withContrary).directive.dissent > 0 && mineRow(withContrary).directive.follow > 0, 'Adesioni e dissensi registrati.');
assert.equal(mineRow(withContrary).playerChoice, 'favorevole', 'Il voto personale resta quello scelto.');
assert.deepEqual(otherRows(withContrary), otherRows(without), 'La direttiva tocca solo il tuo gruppo.');
console.log('Direttiva del capogruppo: rifiutata a chi non guida il gruppo (negozio, motore, salvataggio manomesso), quattro scelte su legge e fiducia, persistenza, decadenza se non guidi più, adesione dipendente da coesione e disciplina, voto personale e altri gruppi intatti.');
