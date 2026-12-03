// Impegni: un solo registro (programma, incontri, richieste, enti), l’impegno preso nelle scene è abbassato dal motore a quello che il ruolo consente, e viene verificato sui fatti
// (un atto presentato, una decisione dell’esecutivo, un nuovo incontro), non su un tiro di dado. Un impegno in ritardo ha due settimane in più, una sola volta.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const load = path => import(new URL(`../src/${path}?v=${build}`, import.meta.url).href);
const C = await load('core/commitments.js');
const S = await load('core/activity-scenes.js');

// ---------- 1. the engine lowers what the role cannot keep ----------
const scene = flags => ({ sceneKey: 'cantiere', familyId: 'ritardi', flags, history: [] });
const kinds = flags => ['annuncio', 'finanziamento'].map(kind => S.allowedCommitment(scene(flags), kind));
assert.deepEqual(kinds({ govern: true, seat: true }), ['annuncio', 'finanziamento'], 'chi governa tiene l’annuncio e il finanziamento');
assert.deepEqual(kinds({ opp: true, seat: true }), ['proposta', 'proposta'], 'un consigliere di opposizione si limita a una proposta');
assert.deepEqual(kinds({ seat: false }), ['verifica', 'verifica'], 'senza un seggio resta la richiesta di verifica');
assert.equal(S.allowedCommitment(scene({ opp: true, seat: true }), 'appuntamento'), 'appuntamento', 'un appuntamento è per tutti');
assert.equal(S.allowedCommitment(scene({ opp: true, seat: true }), 'tavolo'), 'tavolo', 'un tavolo non è un ordine');

// ---------- 2. verification on facts ----------
const item = (type, extra = {}) => ({ id: 'seguito-1', madeWeek: 5, dueWeek: 9, extended: false, commitment: { kind: type, type, area: 'trasporti', family: 'ritardi', scene: 'cantiere', date: '2027-01-01', ...extra } });
const stateWith = ({ acts = [], log = [] } = {}) => ({ game: { week: { index: 9 }, flags: { sceneLog: log }, initiatives: [], promises: [], pending: [], requests: [] }, local: { institutions: [{ id: 'c', name: 'Comune di Siena', status: 'active', acts, archive: [] }] } });
const act = (extra = {}) => ({ kind: 'player', sponsor: { kind: 'player' }, area: 'trasporti', introducedAt: '2027-02-01', title: 'Mozione sul trasporto', stage: 'commissione', ...extra });
assert.equal(C.verifyCommitment(stateWith(), item('proposta')).state, 'ritardata', 'nessun atto: in ritardo');
assert.equal(C.verifyCommitment(stateWith(), { ...item('proposta'), extended: true }).state, 'non-mantenuta', 'e dopo la proroga non mantenuto');
assert.equal(C.verifyCommitment(stateWith({ acts: [act()] }), item('proposta')).state, 'mantenuta', 'un atto sul tema mantiene la proposta');
assert.equal(C.verifyCommitment(stateWith({ acts: [act({ area: 'sanita' })] }), item('proposta')).state, 'ritardata', 'un atto su un altro tema non la mantiene');
assert.equal(C.verifyCommitment(stateWith({ acts: [act({ introducedAt: '2026-12-01' })] }), item('proposta')).state, 'ritardata', 'un atto precedente all’impegno non conta');
assert.equal(C.verifyCommitment(stateWith({ acts: [act()] }), item('annuncio')).state, 'parziale', 'un annuncio con il solo atto presentato è mantenuto in parte');
assert.equal(C.verifyCommitment(stateWith({ acts: [act({ sponsor: { kind: 'executive' } })] }), item('annuncio')).state, 'mantenuta', 'una decisione dell’esecutivo lo mantiene');
assert.equal(C.verifyCommitment(stateWith({ log: [{ key: 'cantiere', family: 'ritardi', week: 5 }] }), item('appuntamento')).state, 'ritardata', 'l’incontro dell’impegno stesso non basta');
assert.equal(C.verifyCommitment(stateWith({ log: [{ key: 'cantiere', family: 'ritardi', week: 7 }] }), item('appuntamento')).state, 'mantenuta', 'un nuovo incontro sul tema sì');
assert.equal(C.verifyCommitment(stateWith(), item('sostegno')), null, 'il sostegno politico non si può verificare con un fatto: resta l’esito probabilistico');

// ---------- 3. a full cycle on a real career ----------
const { store } = await startCareer({ seed: 'impegni', level: 'comunale' });
store.advance(14);
const save = JSON.parse(store.exportSave());
const week = save.game.week.index;
save.game.pending = [...(save.game.pending ?? []), {
  id: 'seguito-prova', dueWeek: week + 1, madeWeek: week, hint: 'In attesa', label: 'Intervento proposto agli interessati', chance: 1, effects: null, origin: 'Incontro di prova', causes: [], mergeKey: 'prova',
  commitment: { kind: 'proposta', type: 'proposta', area: 'trasporti', family: 'ritardi', scene: 'cantiere', date: save.clock?.currentDate ?? '2027-01-01', level: 'opposizione-locale' },
  outcomes: [{ label: 'Impegno rispettato', chance: 0.5, effects: { stats: { reputation: 0.5 } } }, { label: 'Impegno non rispettato', chance: 0.5, effects: { stats: { reputation: -1 } } }]
}];
store.loadGame(save);
const before = store.commitmentAgenda();
assert.ok(before.open.some(entry => entry.id === 'incontro:seguito-prova' && entry.type === 'proposta' && entry.next), 'l’impegno è nell’agenda, con il prossimo passo');
store.advance(14);
let mid = store.commitmentAgenda();
assert.ok(mid.open.some(entry => entry.id === 'incontro:seguito-prova' && entry.state === 'ritardata'), 'senza atti è in ritardo: due settimane in più, una sola volta');
store.advance(21);
const after = store.commitmentAgenda();
const closed = after.closed.find(entry => entry.id.startsWith('incontro:seguito-prova'));
assert.ok(closed, 'dopo la proroga l’impegno è chiuso');
assert.equal(closed.state, 'non-mantenuta', 'nessun atto presentato: non mantenuto');
assert.ok(closed.outcome, 'e dice perché');
assert.equal(store.commitmentRegistry().filter(entry => entry.id.startsWith('incontro:seguito-prova')).length, 1, 'mai due volte nel registro');
// the powers are asked to the real state
assert.ok(store.powerProfile().level, 'il profilo del ruolo c’è');
assert.equal(store.commitmentGate('incontro-impossibile').allowed, false);
console.log('Impegni verificati: motore che abbassa l’impegno al ruolo, verifica sui fatti (atto, decisione, incontro), proroga una sola volta, registro e agenda su una carriera vera.');
