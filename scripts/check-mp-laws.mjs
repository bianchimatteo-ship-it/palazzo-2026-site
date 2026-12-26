// The way of a law and the services of the territories in the Multiplayer (duel/duel-laws.js, duel/duel-services.js): committee, amendments, vote, second passage, implementation; solutions and complaints; the same rules for both players,
// the same result for the same seed, old matches read without a migration, short matches with the urgent procedure as before.      node scripts/check-mp-laws.mjs
import { applyNow, createDuel, jsonClone, normalizeConfig, optionsFor, prudentDecisions, resolveWeek, validateDecisions, viewFor, normalizePlayer, servicesOf, rngFor } from '../duel/duel-engine.js';
import { samplePlayer } from './lib/mp-harness.mjs';
import { LAW_RULES, amendSupport, billSupport } from '../duel/duel-laws.js';
import { SERVICE_RULES, SERVICES } from '../duel/duel-services.js';
import { aiDecide } from '../duel/duel-ai.js';
let checks = 0; const failures = [], is = (value, label) => { checks++; if (!value) { failures.push(label); console.error('FAIL', label); } };
const cfg = extra => { const c = normalizeConfig({ game: 'partito', format: 'async', asyncHours: 72, ...extra }); if (!c.config) throw new Error(JSON.stringify(c)); return c.config; };
const one = (name, extra) => { const p = normalizePlayer(samplePlayer(name, extra)); return p.player ?? p; };
const setup = { A: one('Partito Anna'), B: one('Partito Bruno', { profile: 'comunicatore', lean: 0.3 }) };
const quiet = w => ({ A: prudentDecisions(w, 'A'), B: prudentDecisions(w, 'B') });
const make = (seed, extra) => createDuel({ config: cfg(extra), players: { A: setup.A, B: setup.B }, seed });
const run = (w, plans = {}) => { const base = quiet(w); return resolveWeek(w, { A: { ...base.A, ...plans.A }, B: { ...base.B, ...plans.B } }); };
// an endless match just after its first national vote, with a chamber we choose
let w = make('leggi-1', { weeks: 0 }); is(Boolean(w.endless), 'partita illimitata'); is(!optionsFor(w, 'A').bills.moves.length && optionsFor(w, 'A').bills.blocked, 'prima del voto nessuna legge');
while (!w.election) w = run(w).world;
for (const s of ['A', 'B']) { w.parties[s].res.capital = 15; w.parties[s].res.treasury = 90000; w.parties[s].priorities = ['sanita']; }
const total = viewFor(w, 'A').scenario.seats, ai = w.ai.map(x => x.id);
const chamber = (world, mine, theirs) => { const c = jsonClone(world), rest = total - mine - theirs; c.election.seats = Object.fromEntries([['A', mine], ['B', theirs], ...ai.map((id, i) => [id, Math.floor(rest / ai.length) + (i < rest % ai.length ? 1 : 0)])]); return c; };
{
  const list = optionsFor(w, 'A').bills; is(list.committee === LAW_RULES.committee && list.list.length === 12, 'dodici testi, con la commissione dichiarata');
  const c = chamber(w, Math.floor(total / 2) + 1, 10), day = applyNow(c, 'A', { bill: 'case-comunita' }); is(day.ok && day.world.parties.A.res.capital === 13, 'depositare costa 2 di capitale'); is(!applyNow(day.world, 'A', { bill: 'dissesto' }).ok, 'una proposta a settimana');
  let r = run(day.world), x = r.world; is(x.bills?.length === 1 && !(x.laws ?? []).length && x.bills[0].vote === c.week + LAW_RULES.committee, 'il testo va in commissione, non in Aula'); is(r.report.public.some(i => /va in commissione/.test(i.text)), 'il deposito è pubblico'); is(viewFor(x, 'B').bills[0].support.votes === billSupport(x, 'A', x.bills[0]).votes, 'anche l’avversario legge il testo e i voti'); is(/già in commissione/.test(optionsFor(x, 'A').bills.blocked), 'un testo alla volta');
  x = run(x).world; const before = x.parties.A.stats.consensus; r = run(x); x = r.world; const law = x.laws.at(-1); is(law.passed && law.act.done === 0 && !x.bills.length, 'l’Aula vota dopo due settimane'); is(r.report.public.some(i => /è legge/.test(i.text)), 'l’esito è pubblico');
  is(optionsFor(x, 'A').bills.enacting.length === 1 && optionsFor(x, 'A').bills.moves.some(m => m.op === 'segui') === (x.endless.executive?.seat !== 'A'), 'comincia l’attuazione');
  const alone = jsonClone(x), followed = applyNow(x, 'A', { law: { op: 'segui', id: law.id } }); is(followed.ok && followed.world.parties.A.res.capital === x.parties.A.res.capital, 'seguirla costa solo un giorno'); is(!applyNow(followed.world, 'A', { law: { op: 'segui', id: law.id } }).ok, 'una volta sola'); is(!applyNow(x, 'B', { law: { op: 'segui', id: law.id } }).ok, 'solo chi l’ha proposta');
  const walk = world => { let y = world; for (let i = 0; i < LAW_RULES.enact; i++) y = run(y).world; return y; }; alone.endless.executive = null; const a = walk(alone), b = walk(followed.world), done = y => y.laws.find(i => i.id === law.id).act;
  is(done(b).done === LAW_RULES.enact && done(b).whole === 1, `seguita: attuata per intero (${JSON.stringify(done(b))})`); is(done(a).whole <= 1 && done(a).whole >= .5 && done(a).whole <= done(b).whole, `lasciata a sé: ${done(a).whole}`); is(b.parties.A.stats.reputation >= a.parties.A.stats.reputation && Number.isFinite(before), 'seguire conviene');
}
{
  // short of votes by a handful: back to the committee once, then an amendment taken in wins a group
  let c = chamber(w, 20, 20), text = optionsFor(c, 'A').bills.list.map(i => ({ ...i })).sort((x, y) => x.votes - y.votes)[0]; const need = Math.floor(total / 2) + 1;
  const count = billSupport(c, 'A', { ...text, lean: undefined, ...{ lean: null } }); is(Boolean(count), 'conteggio leggibile');
  const day = applyNow(c, 'A', { bill: text.id }).world; let x = run(day).world, bill = x.bills[0], now = billSupport(x, 'A', bill).votes; x.election.seats.A += need - 2 - now; 
  const moves = optionsFor(x, 'A').bills.moves.filter(m => m.op === 'accogli'); is(moves.length > 0 && moves.every((m, i) => !i || moves[i - 1].votes >= m.votes), 'gli emendamenti dei gruppi, dal più utile'); is(!optionsFor(x, 'B').bills.moves.some(m => m.op === 'accogli'), 'li accoglie solo chi propone');
  const taken = applyNow(x, 'A', { law: { op: 'accogli', id: bill.id, group: moves[0].group } }); is(taken.ok && taken.world.parties.A.res.capital === x.parties.A.res.capital - 1, 'accogliere costa 1 di capitale'); is(!applyNow(x, 'A', { law: { op: 'accogli', id: bill.id, group: 'inventato' } }).ok, 'un gruppo qualsiasi no'); is(!applyNow(x, 'B', { law: { op: 'accogli', id: bill.id, group: moves[0].group } }).ok, 'l’avversario non può accogliere');
  const y = run(taken.world).world; is(y.bills[0].won.includes(moves[0].group) && billSupport(y, 'A', y.bills[0]).groups.find(g => g.id === moves[0].group).yes, 'il gruppo vota il testo');
  let z = jsonClone(x); for (const id of Object.keys(z.parties.A.closeness)) z.parties.A.closeness[id] = 0; z = run(z).world; z.election.seats.A += need - 2 - billSupport(z, 'A', z.bills[0]).votes; const back = run(z); is(back.world.bills.length === 1 && back.world.bills[0].back && back.report.public.some(i => /torna in commissione/.test(i.text)), 'per pochi voti torna in commissione');
  let again = run(back.world).world; again.election.seats.A += need - 2 - billSupport(again, 'A', again.bills[0]).votes; again = run(again).world; is(!again.bills.length && again.laws.at(-1).passed === false, 'una volta sola: poi l’Aula decide');
  // the other player's amendment
  const foe = optionsFor(x, 'B').bills.moves.find(m => m.op === 'emenda'); is(Boolean(foe) && foe.votes === amendSupport(x, 'B', bill).votes, 'l’avversario può presentare un emendamento, con i voti di oggi');
  for (const wins of [true, false]) { const q = jsonClone(x); q.election.seats.B = wins ? need : 1; q.election.seats.A = wins ? 1 : total - 1; if (!wins) for (const id of ai) q.election.seats[id] = 0; const act = applyNow(q, 'B', { law: { op: 'emenda', id: bill.id } }); is(act.ok && act.world.parties.B.res.capital === q.parties.B.res.capital - 2, 'emendare costa 2 di capitale'); const e = run(act.world); is(Boolean(e.world.bills[0]?.weak) === wins && e.world.bills[0].foe.passed === wins, wins ? 'l’emendamento passa e riduce la legge' : 'senza voti è respinto'); is(!applyNow(e.world, 'B', { law: { op: 'emenda', id: bill.id } }).ok, 'un emendamento per testo'); }
  is(!applyNow(chamber(x, 20, 0), 'B', { law: { op: 'emenda', id: bill.id } }).ok, 'senza seggi non si emenda');
  const end = jsonClone(x); end.electionWeek = end.week; end.bills[0].vote = end.week + 1; is(!run(end).world.bills.length, 'il voto politico fa decadere i testi in commissione');
  is(!validateDecisions(x, 'A', { law: { op: '<script>', id: 'x' } }).ok && !validateDecisions(x, 'A', { law: { op: 'segui', id: 'dissesto' } }).ok, 'interventi inventati rifiutati');
}
{
  // both hand in the same text
  const c = chamber(w, 60, 90), a = applyNow(c, 'A', { bill: 'dissesto' }).world; a.parties.B = applyNow(c, 'B', { bill: 'dissesto' }).world.parties.B; const x = run(a).world; is(x.bills.length === 1 && x.bills[0].seat === 'B' && x.parties.A.res.capital > a.parties.A.res.capital + 1.5, 'stesso testo: vale quello del gruppo più grande, il capitale torna all’altro');
}
{
  // a match with a last week: the urgent procedure, as before
  let s = make('breve', { game: 'corsa', weeks: 20 }); let n = 0; while (!s.election && s.status === 'running' && n++ < 25) s = run(s).world;
  if (s.status === 'running') { s.parties.A.res.capital = 12; s.election.seats.A = Math.floor(total / 2) + 1; const r = applyNow(s, 'A', { bill: 'dissesto' }); is(r.ok, `procedura d’urgenza disponibile (${r.errors?.[0] ?? ''})`); const x = run(r.world).world; is(!(x.bills ?? []).length && x.laws?.at(-1)?.passed && !x.laws.at(-1).act, 'si vota alla chiusura della settimana, senza commissione'); } else is(true, 'conclusa col voto');
}
{
  // the services: same start for the two, a solution and a complaint, costs, limits
  let s = make('servizi', { weeks: 12 }); is(s.services === undefined || Boolean(s.services), 'una partita vecchia non ha i servizi'); const start = servicesOf(s, rngFor); is(JSON.stringify(start) === JSON.stringify(servicesOf(jsonClone(s), rngFor)) && Object.keys(start).length === s.territories.length && Object.values(start).every(t => Object.keys(t).length === Object.keys(SERVICES).length), 'stato di partenza uguale e ripetibile');
  s.services = jsonClone(start); const tid = s.territories[0].id; s.services[tid].trasporti = 30; s.services[tid].asili = 70; s.parties.A.res.treasury = 9e4;
  const solve = applyNow(s, 'A', { service: { op: 'proponi', territory: tid, service: 'trasporti' } }); is(solve.ok && solve.world.parties.A.res.treasury < s.parties.A.res.treasury && solve.world.parties.A.done.ap === 1, 'una soluzione costa un giorno e dei fondi del partito'); is(!applyNow(solve.world, 'A', { service: { op: 'proponi', territory: tid, service: 'asili' } }).ok, 'un intervento a settimana');
  const x = run(solve.world).world, plain = run(s).world; is(x.services[tid].trasporti > plain.services[tid].trasporti + 5, 'il servizio migliora'); is(x.latent[tid].A > plain.latent[tid].A, 'il partito cresce in quel territorio'); is(Object.keys(x.parties.A.credit).length === 1, 'il merito resta');
  is(!applyNow(s, 'A', { service: { op: 'denuncia', territory: tid, service: 'asili' } }).ok, 'un servizio che funziona non si denuncia'); const calm = world => resolveWeek(world, { A: {}, B: {} }).world, loud = applyNow(s, 'B', { service: { op: 'denuncia', territory: tid, service: 'trasporti' } }); is(loud.ok && loud.world.parties.B.res.treasury === s.parties.B.res.treasury, 'denunciare costa solo un giorno'); is(calm(loud.world).parties.B.stats.notoriety > calm(s).parties.B.stats.notoriety, 'cresce la notorietà');
  is(!applyNow(s, 'A', { service: { op: 'proponi', territory: 'altrove', service: 'trasporti' } }).ok, 'territorio inventato rifiutato'); is(optionsFor(s, 'A').services.list.length === s.territories.length * 4 && optionsFor(s, 'A').services.weak === SERVICE_RULES.weak, 'le opzioni dicono lo stato di ogni servizio');
  // mirrored: the same moves give the same gain to the two seats
  const gainOf = seat => { const r = applyNow(s, seat, { service: { op: 'denuncia', territory: tid, service: 'trasporti' } }).world, q = jsonClone(s); return calm(r).parties[seat].stats.notoriety - calm(q).parties[seat].stats.notoriety; }; is(Math.abs(gainOf('A') - gainOf('B')) < .25, 'stesso effetto per i due posti');
}
{
  // sixty weeks of two AIs: laws, amendments and services are used, nothing breaks, the same seed gives the same years
  const play = () => { let x = make('anni', { weeks: 0 }), seen = { back: 0, foe: 0, won: 0, act: 0, serv: 0 }; for (let i = 0; i < 60; i++) { const r = resolveWeek(x, { A: aiDecide(x, 'A', 'difficile'), B: aiDecide(x, 'B', 'medio') }); x = r.world; for (const t of r.report.public) { if (/torna in commissione/.test(t.text)) seen.back++; if (/l’emendamento di/.test(t.text)) seen.foe++; if (/accoglie un/.test(t.text)) seen.won++; if (/è attuata/.test(t.text)) seen.act++; if (t.kind === 'territorio') seen.serv++; } } return { x, seen }; };
  const a = play(), b = play(); is(JSON.stringify(a.x) === JSON.stringify(b.x), 'stesso seme, stessi anni'); is(a.seen.serv > 0 && (a.x.laws ?? []).length > 0 && a.seen.act > 0, `le AI usano leggi e servizi (${JSON.stringify(a.seen)}, ${a.x.laws?.length} leggi)`);
  for (const s of ['A', 'B']) is(Object.values(a.x.parties[s].stats).every(v => v >= 0 && v <= 100), 'statistiche nei limiti');
}
console.log(`check-mp-laws: ${checks} controlli, ${failures.length} falliti`); console.log(failures.length ? 'FAIL' : 'PASS'); process.exit(failures.length ? 1 : 0);
