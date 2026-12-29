// The promises made on a local crisis (kind «territorio», commitments.js) and the general registry: matched by stable area ids (never by labels), kept as soon as the result is there (a law in force,
// a decision of a local executive, the indicator up by 3), partial or broken at the deadline, each with its proof; visible in the registry, counted as kept by the challenges and the record; old
// saves (no kind) recognised; in the store each promise is settled once (effects not applied twice). Also the programme promises on seven areas, kept by a pertinent law of the same area.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const C = await import(new URL(`../src/core/commitments.js?v=${build}`, import.meta.url).href);
const P = await import(new URL(`../src/core/program-engine.js?v=${build}`, import.meta.url).href);
const lines = [];
const promise = (extra = {}) => ({ id: 'p1', kind: 'territorio', region: 'Lazio', indicator: 'trasporti', topic: 'Trasporti', madeWeek: 10, dueWeek: 22, baseline: 40, status: 'open', ...extra });
const society = (value = 40, laws = []) => ({ regions: { Lazio: { indicators: { trasporti: value, sanita: value, istruzione: value, servizi: value, sicurezza: value, ambiente: value, infrastrutture: value } } }, lawsApplied: laws });

// 1. the area comes from one map, not from the label
assert.equal(C.territorialArea(promise()), 'trasporti');
assert.equal(C.territorialArea(promise({ indicator: 'istruzione' })), 'scuola');
assert.equal(C.territorialArea(promise({ indicator: 'servizi' })), 'welfare');
// a law of the same AREA keeps it even if its label differs from the topic; a law of another area does not
const lawOk = { title: 'Piano per il trasporto pubblico locale', category: 'Mobilità e trasporto locale', area: 'trasporti', week: 12, date: '2027-03-01' };
const lawOther = { title: 'Riforma della sanità territoriale', category: 'Trasporti', area: 'sanita', week: 12 };
const early = C.territorialVerdict(promise(), { society: society(40, [lawOk]), week: 13 });
assert.equal(early?.state, 'mantenuta', 'Una legge della stessa area la mantiene, anche prima della scadenza.'); assert.match(early.proof, /trasporto pubblico locale/);
assert.equal(C.territorialVerdict(promise(), { society: society(40, [lawOther]), week: 13 }), null, 'Una legge di un’altra area con un’etichetta uguale al tema non conta (nessun confronto testuale).');
// the indicator up by 3 → kept; up by 1 at the deadline → partial; nothing at the deadline → broken; a law made BEFORE the promise does not count
assert.equal(C.territorialVerdict(promise(), { society: society(43.2), week: 14 })?.state, 'mantenuta');
assert.equal(C.territorialVerdict(promise(), { society: society(41.5), week: 14 }), null, 'Prima della scadenza un miglioramento piccolo non chiude la promessa.');
assert.equal(C.territorialVerdict(promise(), { society: society(41.5), week: 22 })?.state, 'parziale');
assert.equal(C.territorialVerdict(promise(), { society: society(39), week: 22 })?.state, 'non-mantenuta');
assert.equal(C.territorialVerdict(promise(), { society: society(40, [{ ...lawOk, week: 5 }]), week: 22 })?.state, 'non-mantenuta', 'Una legge precedente alla promessa non la mantiene.');
// a decision adopted by a local executive on the area keeps it; a proposal only, at the deadline, is partial
assert.equal(C.territorialVerdict(promise(), { society: society(40), evidence: [{ kind: 'decisione', adopted: true, area: 'trasporti', label: 'Nuove corse degli autobus', where: 'Roma' }], week: 15 })?.state, 'mantenuta');
assert.equal(C.territorialVerdict(promise(), { society: society(40), evidence: [{ kind: 'atto', adopted: false, area: 'trasporti', label: 'Mozione sulle corse', where: 'Roma' }], week: 22 })?.state, 'parziale');
lines.push('territorio: area per identificativo, mantenuta prima della scadenza (legge, decisione dell’ente, indicatore +3), parziale e non mantenuta alla scadenza, legge precedente esclusa');

// 2. the registry: territorial promises are in it (also old ones without a kind), with state, proof, area and territory; kept ones count
const old = { id: 'vecchia', region: 'Lazio', indicator: 'sanita', topic: 'Sanità', madeWeek: 3, dueWeek: 15, baseline: 50, status: 'kept' };
const game = { week: { index: 30 }, promises: [promise({ status: 'kept', proof: 'Legge in vigore sul tema.' }), old, promise({ id: 'p3', status: 'partial' }), promise({ id: 'p4', status: 'broken' }), promise({ id: 'p5', status: 'open', dueWeek: 40 })], pending: [], requests: [], commitmentLog: [] };
const registry = C.commitmentRegistry({ game, local: { institutions: [] } });
const territorial = registry.filter(item => item.source === 'territorio');
assert.equal(territorial.length, 5, 'Tutte le promesse territoriali sono nel registro, anche quelle dei vecchi salvataggi.');
assert.deepEqual(territorial.map(item => item.state), ['mantenuta', 'mantenuta', 'parziale', 'non-mantenuta', 'aperto']);
assert.equal(territorial[0].outcome, 'Legge in vigore sul tema.'); assert.equal(territorial[0].area, 'trasporti'); assert.equal(territorial[0].territory, 'Lazio'); assert.equal(territorial[1].area, 'sanita');
const agenda = C.commitmentAgenda({ game, local: { institutions: [] } });
assert.equal(agenda.kept, 3, 'Mantenute (anche in parte) contate nel riepilogo.'); assert.equal(agenda.broken, 1);
assert.equal(game.promises.filter(item => C.promiseKept(item, 30)).length, 3, 'La stessa lettura per le sfide e il registro.');
lines.push('registro: 5 promesse territoriali (anche senza «kind»), stato, prova, area e territorio; mantenute contate nel riepilogo e nelle sfide');

// 3. programme promises on seven areas: a pertinent law of the same area keeps them; a law of another area does not
// a player with an executive role promises a realisation (a seat alone would promise a proposal or a support, judged on the vote)
const seat = { executive: true, seat: true, majority: true, independent: false, allies: true };
const areas = ['trasporti', 'infrastrutture', 'sanita', 'scuola', 'welfare', 'sicurezza', 'ambiente'].filter(id => P.AREAS.some(item => item.id === id));
assert.ok(areas.length >= 6, `aree trovate: ${areas.join(', ')}`);
for (const area of areas) {
  const made = P.makePromise({ promises: [] }, { area, instrument: 'investimento' }, { week: 10, date: '2027-01-10', power: seat }).promise;
  assert.equal(made.commitment ?? 'realizzazione', 'realizzazione');
  const kept = P.evaluatePromise(made, { week: 20, date: '2027-03-20', society: { lawsApplied: [{ title: `Legge su ${area}`, area, instrument: 'investimento', week: 15 }] }, parliament: null, inMajority: true, power: seat });
  assert.equal(kept.status, 'mantenuta', `${area}: mantenuta dalla legge pertinente`);
  const other = P.evaluatePromise(made, { week: 20, date: '2027-03-20', society: { lawsApplied: [{ title: 'Altro', area: areas.find(id => id !== area), instrument: 'investimento', week: 15 }] }, parliament: null, inMajority: true, power: seat });
  assert.notEqual(other.status, 'mantenuta', `${area}: una legge di un’altra area non la mantiene`);
}
lines.push(`programma: ${areas.length} aree (${areas.join(', ')}) mantenute solo da una legge pertinente della stessa area`);

// 4. the store: a territorial promise made in a real career is settled once, before the deadline, with its effects applied once and its proof in the diary
const { startCareer } = await import('./lib/long-run.mjs');
const { store } = await startCareer({ seed: 'promesse-territorio', level: 'comunale' });
let s = store.getState();
const region = s.dataset.politicians.find(item => item.id === s.career.playerId)?.region ?? Object.keys(s.society.regions)[0];
const base = s.society.regions[region].indicators.trasporti;
const week0 = s.game.week.index;
store.loadGame(JSON.stringify({ ...JSON.parse(store.exportSave()), game: { ...s.game, promises: [{ id: 'prova-store', kind: 'territorio', region, indicator: 'trasporti', area: 'trasporti', topic: 'Trasporti', madeWeek: week0, madeDate: s.clock.currentDate, dueWeek: week0 + 12, baseline: base, status: 'open' }] } }), 'x', { exact: true });
s = store.getState();
const lawWeek = { title: 'Legge di prova sui trasporti regionali', category: 'Trasporti', area: 'trasporti', week: week0 + 1, date: s.clock.currentDate, source: 'simulazione' };
store.loadGame(JSON.stringify({ ...JSON.parse(store.exportSave()), society: { ...s.society, lawsApplied: [lawWeek, ...(s.society.lawsApplied ?? [])] } }), 'x', { exact: true });
store.advanceTurn?.() ?? store.endWeek?.();
const after = store.getState();
const settled = after.game.promises.find(item => item.id === 'prova-store');
assert.equal(settled.status, 'kept', 'Mantenuta alla prima settimana utile, prima della scadenza.'); assert.match(settled.proof, /trasporti regionali/); assert.ok(settled.settledWeek < settled.dueWeek);
assert.ok(after.game.log.some(item => item.id === 'diario-promessa-prova-store' && item.lines.some(line => /trasporti regionali/.test(line))), 'La prova è nel diario.');
const memories = JSON.stringify(after.game).split('Promessa mantenuta in').length - 1;
store.advanceTurn?.() ?? store.endWeek?.();
const again = store.getState();
assert.equal(again.game.promises.find(item => item.id === 'prova-store').status, 'kept');
assert.equal(again.game.log.filter(item => item.id === 'diario-promessa-prova-store').length, 1, 'Chiusa una volta sola: nessun effetto applicato due volte.');
assert.ok(C.commitmentRegistry(again).some(item => item.id === 'territorio:prova-store' && item.state === 'mantenuta'), 'Nel registro come mantenuta.');
assert.ok(memories >= 1, 'Il racconto della promessa mantenuta c’è.');
lines.push('store: promessa territoriale chiusa alla prima settimana utile con prova nel diario, una volta sola, visibile nel registro');
console.log(`Promesse e registro verificati: ${lines.join('; ')}.`);
