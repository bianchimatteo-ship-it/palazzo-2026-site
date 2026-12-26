// Promises are kept only by coherent evidence (program-engine.js): a bill of another instrument or of another region does not count, a proposal is kept by a bill of one's own, a support by the favourable vote,
// and every week of delay beyond the deadline costs a little credibility (the store applies it).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const P = await import(new URL(`../src/core/program-engine.js?v=${build}`, import.meta.url).href);
const area = P.AREAS[0].id;
const seat = { executive: false, seat: true, majority: true, independent: false, allies: true };
const make = (extra = {}, power = seat) => P.makePromise({ promises: [] }, { area, instrument: 'investimento', ...extra }, { week: 10, date: '2027-01-10', power }).promise;
const law = (extra = {}) => ({ id: 'l1', title: 'Legge di prova', introducedAt: '2027-02-01', stage: 'commission', policy: { area, instrument: 'investimento', target: 'nazionale' }, sponsor: { kind: 'gruppo' }, votes: [], ...extra });
const ctx = (parliament, extra = {}) => ({ week: 12, date: '2027-02-10', society: { lawsApplied: [] }, parliament, inMajority: true, power: seat, ...extra });
// theme AND instrument: a bill of another instrument gives no progress
{ const p = make({ commitment: 'realizzazione' });
  assert.ok(P.evaluatePromise(p, ctx({ laws: [law()] })).progress > 0, 'La proposta pertinente avanza.');
  assert.equal(P.evaluatePromise(p, ctx({ laws: [law({ policy: { area, instrument: 'riforma', target: 'nazionale' } })] })).progress, 0, 'Un altro strumento non conta.'); }
// region: a bill for another region does not count, a national one does
{ const p = make({ commitment: 'realizzazione', region: 'Toscana' });
  assert.equal(P.evaluatePromise(p, ctx({ laws: [law({ policy: { area, instrument: 'investimento', target: 'Lombardia' } })] })).progress, 0, 'Un’altra regione non conta.');
  assert.ok(P.evaluatePromise(p, ctx({ laws: [law()] })).progress > 0, 'Una legge nazionale raggiunge la regione.'); }
// a presented proposal is not a realisation: the bill alone does not keep a promise of realisation
{ const p = make({ commitment: 'realizzazione' }); const r = P.evaluatePromise(p, ctx({ laws: [law({ stage: 'approved', sponsor: { kind: 'giocatore' } })] }));
  assert.notEqual(r.status, 'mantenuta', 'Una proposta presentata non è una promessa realizzata.'); }
// a proposal is kept by a bill of one's own; another's bill is not enough
{ const p = make({ commitment: 'proposta' });
  assert.equal(P.evaluatePromise(p, ctx({ laws: [law()] })).status, 'in-corso');
  assert.equal(P.evaluatePromise(p, ctx({ laws: [law({ sponsor: { kind: 'giocatore' } })] })).status, 'mantenuta'); }
// a support is kept by the vote, not by the law alone
{ const p = make({ commitment: 'sostegno' });
  assert.notEqual(P.evaluatePromise(p, ctx({ laws: [law()] })).status, 'mantenuta', 'Senza voto favorevole non c’è sostegno.');
  const r = P.evaluatePromise(p, ctx({ laws: [law({ votes: [{ playerChoice: 'favorevole' }] })] }));
  assert.equal(r.status, 'mantenuta'); assert.match(r.evidence, /sostenuto/i); }
// delay: the first week is announced, each further week costs reputation
{ const p = { ...make({ commitment: 'realizzazione' }), dueWeek: 20, status: 'ritardata' };
  const t = P.tickPromises({ promises: [p] }, ctx({ laws: [] }, { week: 25, society: { lawsApplied: [], economy: { deficit: 1 } } }));
  assert.equal(t.ongoing.length, 1, 'Ogni settimana di ritardo pesa.'); assert.ok(t.ongoing[0].reputation < 0); }
console.log('Prove delle promesse verificate: tema, strumento e regione pertinenti, proposta ≠ realizzazione, sostegno dato dal voto, ritardo che pesa ogni settimana.');
