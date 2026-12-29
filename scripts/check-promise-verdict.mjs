// The verdict of a promise follows what it says: the measure (the law in force) or the result (the indicator moves). The case of a law in force, 100% done, 22 weeks left: judged once, effects once,
// and the screen tells the stages, what the percentage stands for, what is missing and why.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const module = path => import(new URL(`../${path}${build ? `?v=${build}` : ''}`, import.meta.url).href);
const P = await module('src/core/program-engine.js');
const lines = [];
const society = (value, laws = []) => ({ regions: { Toscana: { indicators: { economia: value, occupazione: value } } }, lawsApplied: laws, economy: { deficit: 2.5 } });
const make = (extra = {}) => P.makePromise({ promises: [] }, { area: 'digitale', scope: 'candidato', instrument: 'regole', ambition: 'media', dueWeeks: 30, ...extra }, { week: 10, date: '2026-03-01', society: society(50) }).promise;
const law = { area: 'digitale', instrument: 'regole', week: 18, title: 'Legge sul digitale e la tecnologia', instrumentLabel: 'Regolazione' };
const ctx = (laws, value = 50) => ({ week: 18, date: '2026-05-01', society: society(value, laws), parliament: null, inMajority: true, power: { executive: true, seat: true, majority: true } });

// ---------- the case of the report: law in force, 100%, 22 weeks left ----------
const promise = make();
assert.equal(promise.dueWeek - 18, 22, 'Restano 22 settimane alla scadenza.');
assert.equal(P.pledgeOf(promise), 'misura', 'Una regolazione promette la misura.');
const done = P.evaluatePromise(promise, ctx([law]));
assert.equal(done.progress, 100, 'La legge è in vigore: 100%.');
assert.equal(done.status, 'mantenuta', 'La promessa della misura è mantenuta, senza aspettare l’indicatore.');
assert.equal(done.outcome, 'misura in vigore');
assert.ok(done.stages.find(item => item.id === 'vigore').done && !done.stages.some(item => item.id === 'risultato'), 'Le fasi dicono che è in vigore e non pretendono un risultato.');
assert.match(done.verdict, /Mantenuta/);
lines.push('legge in vigore, 100%, 22 settimane residue → mantenuta una volta');

// settled once: ticking again does not settle (nor apply the effects) twice
const game = { promises: [promise], week: { index: 18 } };
const first = P.tickPromises(game, ctx([law]));
assert.equal(first.settled.length, 1, 'Una sola promessa chiusa.');
assert.equal(first.promises.find(item => item.id === promise.id).status, 'mantenuta');
const second = P.tickPromises({ promises: first.promises }, ctx([law]));
assert.equal(second.settled.length, 0, 'Gli effetti non si applicano una seconda volta.');
lines.push('effetti applicati una sola volta');

// ---------- the result is promised: the law alone is not the verdict, and 100% is not shown ----------
const goal = make({ pledge: 'risultato', instrument: 'investimento', area: 'economia' });
const econ = { ...law, area: 'economia', instrument: 'investimento' };
const wait = P.evaluatePromise(goal, ctx([econ], 50));
assert.equal(wait.status, 'in-corso', 'Hai promesso il risultato: senza miglioramento il verdetto non c’è.');
assert.equal(wait.progress, 75, 'Misura in vigore ma risultato assente: non si mostra il 100%.');
assert.match(wait.verdict, /hai promesso il risultato/);
assert.ok(wait.stages.find(item => item.id === 'risultato') && !wait.stages.find(item => item.id === 'risultato').done);
const better = P.evaluatePromise(goal, ctx([econ], 58));
assert.equal(better.status, 'mantenuta', 'Con il miglioramento è mantenuta.');
assert.equal(better.progress, 100);
lines.push('promessa di risultato: 75% e nessun verdetto prima dell’indicatore, poi mantenuta');

// ---------- not failed before the deadline; pertinence ----------
const early = P.evaluatePromise(promise, ctx([]));
assert.ok(['non-avviata', 'in-corso'].includes(early.status), 'Prima della scadenza non è fallita.');
const wrong = P.evaluatePromise(promise, ctx([{ ...law, area: 'sanita' }]));
assert.notEqual(wrong.status, 'mantenuta', 'Una legge di un’altra area non mantiene la promessa.');
const sameAreaOtherTool = P.evaluatePromise(promise, ctx([{ ...law, instrument: 'sostegno' }]));
assert.notEqual(sameAreaOtherTool.status, 'mantenuta', 'Lo stesso tema con un altro strumento non basta.');
assert.ok(sameAreaOtherTool.impediments.some(line => /non è l’intervento promesso/.test(line)), 'Il motivo è detto.');
lines.push('mai fallita prima della scadenza; pertinenza di area e strumento');

// ---------- old promises (no `pledge`): derived from the instrument ----------
const legacy = { ...promise, pledge: undefined };
assert.equal(P.pledgeOf(legacy), 'misura');
assert.equal(P.pledgeOf({ ...legacy, instrument: 'investimento' }), 'risultato');
assert.equal(P.evaluatePromise(legacy, ctx([law])).status, 'mantenuta', 'Una promessa salvata prima della distinzione segue lo strumento.');
assert.throws(() => make({ pledge: 'boh' }), /misura o il risultato/);
lines.push('vecchie promesse compatibili');
console.log(`Verdetto delle promesse verificato: ${lines.join('; ')}.`);
