// The operations of the PARTY treasury (core/party-treasury-ops.js, data/simulation/party-ops-rules.js), on the real engine with the real data: they are decisions of whoever leads the party, paid from the treasury of
// the party (never from the player's funds), with days, a cost, a time, results and risks; they cannot be duplicated or started without the money or the days; the result is deterministic and lands in the
// organisation (members, committees, cohesion, cadres, the weight of the candidates) and in the treasury's own history; old saves without them still load; and they are different from the personal operations.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';

const root = new URL('../', import.meta.url);
const build = (await readFile(new URL('index.html', root), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '?';
const ops = await import(new URL(`src/core/party-treasury-ops.js${v}`, root).href);
const rules = await import(new URL(`src/data/simulation/party-ops-rules.js${v}`, root).href);
const fin = await import(new URL(`src/data/simulation/finance-rules.js${v}`, root).href);
const engine = await import(new URL(`src/core/race-engine.js${v}`, root).href);
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };

// ---------- the catalogue ----------
const personalIds = new Set(fin.TREASURY_OPERATIONS?.map?.(item => item.id) ?? []), personalLabels = new Set((fin.TREASURY_OPERATIONS ?? []).map(item => item.label.toLowerCase()));
assert.ok(rules.PARTY_OPS.length >= 10, 'Almeno dieci operazioni.');
for (const spec of rules.PARTY_OPS) {
  assert.ok(rules.PARTY_OP_GROUPS[spec.group], `${spec.id}: gruppo noto.`); assert.ok(spec.cost.treasury > 0 && spec.cost.ap >= 1 && spec.weeks >= 2 && spec.cooldown >= 8, `${spec.id}: costo, giorni, durata e pausa.`);
  assert.ok(Math.abs(spec.outcomes.reduce((sum, item) => sum + item.chance, 0) - 1) < 1e-9, `${spec.id}: le probabilità degli esiti fanno 1.`);
  assert.ok(spec.risk && spec.risk.chance > 0 && spec.risk.chance < 0.3 && spec.risk.label, `${spec.id}: un rischio dichiarato.`);
  assert.ok(!personalIds.has(spec.id) && !personalLabels.has(spec.label.toLowerCase()), `${spec.id}: non è un’operazione personale già esistente (né per id né per nome).`);
}
for (const group of Object.keys(rules.PARTY_OP_GROUPS)) assert.ok(rules.PARTY_OPS.some(spec => spec.group === group), `Gruppo ${group} non vuoto.`);
for (const topic of ['tesseramento-comitati', 'cena-finanziatori', 'festa-nazionale', 'apri-sede', 'formazione-dirigenti', 'formazione-candidati', 'comunicazione-nazionale', 'sostegno-comitati', 'personale-segreteria', 'campagna-duepermille', 'sottoscrizione-iscritti']) assert.ok(rules.partyOp(topic), `C’è «${topic}».`);
ok('catalogo: operazioni del partito distinte da quelle personali, con costi, tempi, esiti e rischi');

// ---------- roles, money and days ----------
const run = await startCareer({ seed: 'tesoreria-partito', level: 'deputato', region: 'Toscana' });
const store = run.store;
const stateOf = () => store.getState();
store.advance(2);
let s = stateOf();
s.game.party.affiliation = 'member'; s.game.party.rank = 1;
assert.throws(() => store.partyTreasuryOperation('tesseramento-comitati'), /Solo chi guida il partito/, 'Un semplice iscritto non decide sulla tesoreria.');
s.game.party.affiliation = 'founder'; s.game.party.rank = 5;
const org = () => stateOf().game.party.org;
org().treasury.balance = 20000;
const funds0 = stateOf().game.resources.funds, balance0 = org().treasury.balance, ap0 = stateOf().game.week.ap;
store.partyTreasuryOperation('tesseramento-comitati');
let spec = rules.partyOp('tesseramento-comitati');
assert.equal(org().treasury.balance, balance0 - spec.cost.treasury, 'Il costo esce dalla tesoreria del partito.');
assert.equal(stateOf().game.resources.funds, funds0, 'I fondi personali del giocatore non si toccano.');
assert.equal(stateOf().game.week.ap, ap0 - spec.cost.ap, 'I giorni della settimana scendono.');
assert.equal(org().treasury.ops.length, 1); assert.equal(org().treasury.ops[0].status, 'in-corso'); assert.equal(org().treasury.ops[0].dueWeek, org().treasury.ops[0].startWeek + spec.weeks);
assert.ok(org().treasury.current.byCategory?.quote <= -spec.cost.treasury || org().treasury.yearTotals.byCategory?.quote <= -spec.cost.treasury, 'Il movimento è nello storico della tesoreria (categoria quote).');
assert.throws(() => store.partyTreasuryOperation('tesseramento-comitati'), /già in corso/, 'Una operazione già in corso non si ripete: nessuna spesa doppia.');
assert.equal(org().treasury.balance, balance0 - spec.cost.treasury, 'Il saldo non cambia dopo il rifiuto.');
ok('ruolo, costo dalla tesoreria (non dai fondi personali), giorni, registro, nessun doppione');

// not enough treasury, not enough days: refused and nothing moves
org().treasury.balance = 100;
const snap = JSON.stringify([org().treasury.balance, org().treasury.ops.length, stateOf().game.week.ap]);
assert.throws(() => store.partyTreasuryOperation('festa-nazionale'), /tesoreria del partito ha/, 'Senza soldi nella tesoreria no.');
assert.equal(JSON.stringify([org().treasury.balance, org().treasury.ops.length, stateOf().game.week.ap]), snap, 'Nulla si muove dopo un rifiuto.');
org().treasury.balance = 20000; stateOf().game.week.ap = 0;
assert.throws(() => store.partyTreasuryOperation('cena-finanziatori'), /Servono 1 giorno/, 'Senza giorni no.');
stateOf().game.week.ap = 6;
org().treasury.balance = 3600;   // the office costs 3500 plus four weeks of upkeep: the treasury would end up under water
assert.throws(() => store.partyTreasuryOperation('apri-sede'), /con le prime settimane di gestione/, 'La tesoreria non va in rosso per una decisione: servono anche le prime settimane di gestione.');
org().treasury.balance = 20000;
ok('tesoreria o giorni insufficienti: rifiutata, saldo e giorni intatti');

// ---------- the result: deterministic, booked in the treasury, felt in the organisation ----------
const fresh = () => JSON.parse(JSON.stringify(org()));
const seededRand = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const settle = (base, week, seed) => { const copy = JSON.parse(JSON.stringify(base)); const out = ops.settlePartyOps(copy, { week, rand: seededRand(seed) }); return { copy, out }; };
const due = org().treasury.ops[0].dueWeek;
const before = fresh();
const A = settle(before, due, 7), B = settle(before, due, 7);
assert.deepEqual(A.copy, B.copy, 'Stesso generatore, stesso esito.');
assert.equal(settle(before, due - 1, 7).copy.treasury.ops[0].status, 'in-corso', 'Prima della scadenza non succede nulla.');
const done = A.copy.treasury.ops[0];
assert.equal(done.status, 'concluso'); assert.ok(done.result.text && done.result.outcome);
assert.equal(A.copy.treasury.balance, before.treasury.balance + done.result.income - done.result.extraCost, 'Il saldo cambia esattamente di incasso meno costi extra (nessun saldo incoerente).');
assert.ok(A.copy.members >= before.members + done.result.members && done.result.members > 0, 'Il tesseramento porta iscritti.');
assert.equal(settle(A.copy, due + 1, 9).copy.treasury.ops.length, 1, 'Un’operazione conclusa non si risolve due volte.');
const again = settle(A.copy, due + 5, 11); assert.deepEqual(again.copy.treasury.ops[0].result, done.result, 'Il risultato non cambia dopo.');
ok('esito deterministico, a scadenza, una sola volta; il saldo torna: incasso − costi extra');

// outcomes of every operation, over many draws: bounded, books balance, effects land where they say
const sample = id => {
  const results = [];
  for (let seed = 1; seed <= 200; seed++) {
    const base = JSON.parse(JSON.stringify(org())); base.treasury.ops = [{ opId: id, label: rules.partyOp(id).label, group: rules.partyOp(id).group, startWeek: 1, dueWeek: 5, cost: rules.partyOp(id).cost.treasury, status: 'in-corso', result: null }];
    const b0 = base.treasury.balance, members0 = base.members, cadres0 = base.cadres ?? 0, sections0 = base.sections.length;
    const out = ops.settlePartyOps(base, { week: 5, rand: seededRand(seed * 97) });
    const result = base.treasury.ops[0].result;
    assert.equal(base.treasury.balance, b0 + result.income - result.extraCost, `${id}: il saldo torna.`);
    assert.ok(base.cohesion >= 0 && base.cohesion <= 100, `${id}: la coesione resta tra 0 e 100.`);
    results.push({ result, members: base.members - members0, cadres: (base.cadres ?? 0) - cadres0, sections: base.sections.length - sections0, base, out });
  }
  return results;
};
for (const spec of rules.PARTY_OPS) {
  const results = sample(spec.id);
  assert.ok(new Set(results.map(item => item.result.outcome)).size >= 2, `${spec.id}: esiti diversi con generatori diversi.`);
  assert.ok(results.some(item => item.result.risk), `${spec.id}: il rischio a volte si verifica.`); assert.ok(results.some(item => !item.result.risk), `${spec.id}: e a volte no.`);
  if (spec.outcomes.some(item => item.income)) assert.ok(results.every(item => item.result.income >= Math.min(...spec.outcomes.map(o => o.income?.[0] ?? Infinity))) , `${spec.id}: l’incasso non scende sotto il minimo dichiarato.`);
  if (spec.outcomes.some(item => item.members)) assert.ok(results.some(item => item.members > 0), `${spec.id}: porta iscritti.`);
  if (spec.outcomes.some(item => item.cadres)) assert.ok(results.some(item => item.cadres >= 1) && results.every(item => item.cadres >= 0), `${spec.id}: porta quadri (mai ne toglie).`);
  if (spec.outcomes.some(item => item.section)) assert.ok(results.every(item => item.sections >= 0), `${spec.id}: una sede.`);
  if (spec.outcomes.some(item => item.training)) assert.ok(results.every(item => item.base.training?.bonus >= 3), `${spec.id}: apre il periodo di formazione dei candidati.`);
  if (spec.outcomes.some(item => item.support) || spec.risk.support) assert.ok(results.some(item => item.out.support !== 0), `${spec.id}: sposta il consenso del partito.`);
}
ok('tutte le operazioni: esiti variabili ma limitati, saldo coerente, effetti dove dichiarati');

// committees: the support fund lifts the weakest committees
{
  const base = JSON.parse(JSON.stringify(org())); base.treasury.ops = [{ opId: 'sostegno-comitati', label: 'x', group: 'organizzazione', startWeek: 1, dueWeek: 4, cost: 2500, status: 'in-corso' }];
  const list = (base.committees ?? []).filter(item => item.status !== 'dissoluzione');
  assert.ok(list.length >= 3, 'Il partito ha comitati.');
  const weakest = [...list].sort((a, b) => (a.organization + a.activity) - (b.organization + b.activity))[0];
  const was = weakest.organization;
  for (let seed = 1; seed <= 40; seed++) { const copy = JSON.parse(JSON.stringify(base)); ops.settlePartyOps(copy, { week: 4, rand: seededRand(seed) }); assert.ok(copy.committees.find(item => item.id === weakest.id).organization > was || was >= 96, 'Il comitato più debole migliora.'); }
}
ok('sostegno ai comitati: i più deboli salgono');

// the weekly pipeline: the operation falls due by itself, the result is in the register, a new one can follow after the pause
{
  const weeks = rules.partyOp('tesseramento-comitati').weeks;
  for (let i = 0; i < weeks + 1; i++) { stateOf().game.week.ap = 6; store.advance(7); }
  const entry = org().treasury.ops.find(item => item.opId === 'tesseramento-comitati');
  assert.equal(entry.status, 'concluso', 'Con il passare delle settimane si conclude da sola.'); assert.ok(entry.result.text);
  assert.throws(() => store.partyTreasuryOperation('tesseramento-comitati'), /Di nuovo dalla settimana/, 'La pausa tra due campagne uguali.');
  org().treasury.balance = Math.max(org().treasury.balance, 20000); stateOf().game.week.ap = 6;
  store.partyTreasuryOperation('campagna-duepermille');
  assert.equal(org().treasury.ops.filter(item => item.status === 'in-corso').length, 1);
}
ok('le settimane passano: esito da solo, pausa tra due operazioni uguali, un’altra può partire');

// ---------- training of the candidates reaches the roster ----------
{
  const option = { kind: 'cadre', id: 'quadro-x', label: 'Quadro X', rooting: { points: 1 }, available: true };
  const plain = engine.candidateProfile(option, { race: { id: 'corsa-x' } }), trained = engine.candidateProfile(option, { race: { id: 'corsa-x' }, training: 6 });
  assert.ok(trained.fit > plain.fit && trained.trained === 6, 'La formazione dei candidati alza l’idoneità dei quadri.');
  assert.equal(engine.candidateProfile({ ...option, kind: 'politician' }, { race: { id: 'corsa-x' }, training: 6 }).fit, engine.candidateProfile({ ...option, kind: 'politician' }, { race: { id: 'corsa-x' } }).fit, 'Non cambia nulla per chi è già in Parlamento.');
  assert.equal(ops.trainingBonus({ training: { untilWeek: 10, bonus: 6 } }, 12), 0, 'Finito il periodo, nessun bonus.'); assert.equal(ops.trainingBonus({ training: { untilWeek: 10, bonus: 6 } }, 9), 6);
}
ok('formazione dei candidati: sale l’idoneità di quadri e figure nuove, solo finché dura');

// ---------- saves ----------
{
  const file = JSON.parse(store.exportSave());
  const clean = JSON.parse(JSON.stringify(file)); delete clean.game.party.org.treasury.ops; delete clean.game.party.org.training;
  store.loadGame(clean);
  assert.ok(Array.isArray(org().treasury.ops ?? []) && org().treasury.balance > 0, 'Un salvataggio senza operazioni si carica come prima.');
  stateOf().game.week.ap = 6; org().treasury.balance = 20000;
  store.partyTreasuryOperation('cena-finanziatori');
  const saved = JSON.parse(store.exportSave()); assert.equal(saved.game.party.org.treasury.ops[0].opId, 'cena-finanziatori', 'Le operazioni sono nel salvataggio.');
  store.loadGame(JSON.stringify(saved)); assert.equal(org().treasury.ops[0].opId, 'cena-finanziatori'); assert.equal(org().treasury.ops[0].status, 'in-corso', 'E si ritrovano dopo il caricamento.');
}
ok('compatibilità: salvataggi senza operazioni si caricano; con operazioni si ritrovano');
console.log(`party treasury ops: ${n} checks passed`); process.exit(0);
