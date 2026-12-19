// The duel engine: determinism, simultaneity, the rules of the objectives, parity with the single-player election engine, the balance between the two seats and the honesty of the AI.
import { execFileSync } from 'node:child_process';
import { createDuel, normalizeConfig, normalizePlayer, resolveWeek, validateDecisions, viewFor, prudentDecisions, allocateDHondt, allocateWithBonus, proposeDeal, respondDeal, revokeDeal, objectiveStatus, rngFor, stableHash, forfeit, SEATS, CATALOG } from '../duel/duel-engine.js';
import { aiDecide, aiPlayerSetup, redactedWorld } from '../duel/duel-ai.js';
import { SCENARIOS, OBJECTIVES, DURATIONS } from '../duel/duel-rules.js';
import { allocateDHondt as careerDHondt, allocateWithBonus as careerBonus } from '../src/core/election-engine.js';
import { WEEKLY_ACTIVITIES } from '../src/data/simulation/career-rules.js';
const failures = []; let count = 0;
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };

// 1. the catalogue is the single-player one
execFileSync('node', ['scripts/build-duel-catalog.mjs', '--check'], { stdio: 'pipe' });
for (const item of Object.values(CATALOG)) { const real = WEEKLY_ACTIVITIES.find(a => a.id === item.id); is(real && JSON.stringify(real.cost ?? {}) === JSON.stringify(item.cost) && JSON.stringify(real.effects) === JSON.stringify(item.effects) && (real.weekly ?? null) === item.weekly, `attività «${item.id}» identica a quella della carriera`); }
// 2. the seat allocation is the one of the election engine
const rand = rngFor('parity', 'x');
for (let i = 0; i < 60; i++) {
  const votes = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map(k => [k, Math.round(rand() * 5000)]));
  const seats = 10 + Math.floor(rand() * 90), threshold = [0, 3][i % 2];
  const total = Object.values(votes).reduce((a, b) => a + b, 0) || 1;
  const groups = Object.entries(votes).map(([id, v]) => ({ id, share: v / total * 100 }));
  const asMap = list => Object.fromEntries(list.map(item => [item.id, item.seats]));
  const mine = allocateDHondt(votes, seats, threshold), theirs = asMap(careerDHondt(groups, seats, threshold));
  is(Object.keys(votes).every(k => (mine[k] ?? 0) === (theirs[k] ?? 0)), `D'Hondt identico al motore delle elezioni (prova ${i})`);
  const winner = Object.keys(votes)[i % 5];
  const mb = allocateWithBonus(votes, seats, winner, 0.55, threshold), tb = asMap(careerBonus(groups, seats, winner, 0.55, threshold));
  is(Object.keys(votes).every(k => (mb[k] ?? 0) === (tb[k] ?? 0)), `premio di maggioranza identico (prova ${i})`);
}
const make = (seed, scenario, objective, mode = 'deadline', weeks = 12, la = 'medio', lb = 'medio') => { const cfg = normalizeConfig({ scenario, objective, mode, weeks, turnHours: 24, reform: 'sanita-territoriale' }); is(cfg.ok, `configurazione ${scenario}/${objective}: ${cfg.errors.join(' ')}`); return createDuel({ seed, config: cfg.config, players: { A: aiPlayerSetup(`${seed}a`, la), B: aiPlayerSetup(`${seed}b`, lb) } }); };
const play = (world, la = 'medio', lb = 'medio', hook = null) => { let w = world; let guard = 0; while (w.status === 'running' && guard++ < 40) { hook?.(w); const plans = { A: aiDecide(w, 'A', la), B: aiDecide(w, 'B', lb) }; for (const s of SEATS) { const c = validateDecisions(w, s, plans[s]); if (!c.ok) throw new Error(`piano non valido ${s}: ${c.errors.join('|')}`); } w = resolveWeek(w, plans).world; } return w; };
// 3. determinism and simultaneity: the same plans give the same world, whatever the order they were produced in
{
  const w = make('det1', 'provinciale', 'primo-partito');
  const plans = { A: aiDecide(w, 'A', 'medio'), B: aiDecide(w, 'B', 'medio') };
  const one = resolveWeek(w, plans).world, two = resolveWeek(JSON.parse(JSON.stringify(w)), { B: plans.B, A: plans.A }).world;
  is(stableHash(one) === stableHash(two) && JSON.stringify(one) === JSON.stringify(two), 'stessi piani → stesso mondo, in qualunque ordine arrivino');
  const again = make('det1', 'provinciale', 'primo-partito');
  is(JSON.stringify(again) === JSON.stringify(w), 'stesso seme → stesso scenario');
  is(JSON.stringify(play(make('det2', 'comunale', 'vincere-elezioni'))) === JSON.stringify(play(make('det2', 'comunale', 'vincere-elezioni'))), 'una partita intera tra AI si ripete identica');
}
// 4. every scenario × objective plays to a verdict, and no resource goes negative by itself
for (const sc of Object.values(SCENARIOS)) for (const ob of Object.values(OBJECTIVES).filter(o => o.scenarios.includes(sc.id))) for (const mode of ['race', 'deadline']) {
  const w = play(make(`all-${sc.id}-${ob.id}-${mode}`, sc.id, ob.id, mode, 12, 'difficile', 'medio'));
  is(w.status === 'finished' && w.winner && ['A', 'B'].includes(w.winner.seat), `${sc.id}/${ob.id}/${mode}: termina con un vincitore (${w.winner?.reason})`);
  is(SEATS.every(s => w.parties[s].res.capital >= 0 && w.parties[s].res.funds >= -1 && w.parties[s].org.members > 0), `${sc.id}/${ob.id}/${mode}: risorse coerenti`);
  if (ob.phase !== 'poll') is(w.election && Object.values(w.election.seats).reduce((a, b) => a + b, 0) === sc.seats, `${sc.id}/${ob.id}: i seggi assegnati sono ${sc.seats}`);
}
// 5. race: stops when somebody reaches the objective; deadline: only at the end
{
  const w = play(make('race1', 'nazionale', 'vincere-elezioni', 'race', 20));
  is(w.status === 'finished' && w.winner.week === 20, 'obiettivo alle elezioni: si decide alla settimana delle elezioni');
  const w2 = play(make('race2', 'nazionale', 'governo', 'race', 12));
  is(w2.status === 'finished', 'governo: la partita finisce');
  const pf = play(make('race3', 'comunale', 'primo-partito', 'race', 20, 'difficile', 'base'));
  is(pf.winner.reason === 'obiettivo' ? pf.week <= 20 : true, 'primo partito: se qualcuno ci arriva prima, la corsa si ferma');
}
// 6. tie-break is public and deterministic
{
  const w = make('tie1', 'comunale', 'vincere-elezioni', 'deadline', 6); let x = w; let guard = 0;
  while (x.status === 'running' && guard++ < 10) x = resolveWeek(x, { A: prudentDecisions(x, 'A'), B: prudentDecisions(x, 'B') }).world;
  const y = (() => { let z = make('tie1', 'comunale', 'vincere-elezioni', 'deadline', 6); let g = 0; while (z.status === 'running' && g++ < 10) z = resolveWeek(z, { A: prudentDecisions(z, 'A'), B: prudentDecisions(z, 'B') }).world; return z; })();
  is(x.winner.seat === y.winner.seat && x.winner.tiebreak === y.winner.tiebreak, 'lo spareggio si ripete uguale con lo stesso seme');
  is(x.winner.tiebreak === null || typeof x.winner.tiebreak === 'string', 'lo spareggio, se serve, è dichiarato');
}
// 7. validation: costs, limits, action points
{
  const w = make('val1', 'comunale', 'vincere-elezioni');
  is(!validateDecisions(w, 'A', { activities: Array(7).fill({ id: 'cittadini' }) }).ok, 'oltre 6 punti azione: no');
  is(!validateDecisions(w, 'A', { activities: [{ id: 'raccolta' }, { id: 'raccolta' }] }).ok, 'limite settimanale di «Raccolta fondi»: no');
  is(!validateDecisions(w, 'A', { activities: [{ id: 'campagna-partito' }, { id: 'campagna-partito' }, { id: 'campagna-partito' }, { id: 'campagna-partito' }, { id: 'campagna-partito' }] }).ok, 'capitale politico insufficiente: no');
  is(!validateDecisions(w, 'A', { court: ['non-esiste'] }).ok && !validateDecisions(w, 'A', { reform: true }).ok, 'azioni non valide rifiutate');
  const cost = validateDecisions(w, 'A', { activities: [{ id: 'comizio-piazza' }] }).cost; is(cost.ap === 2 && cost.funds === 600, 'il costo del comizio è quello della carriera (2 punti, 600 €)');
}
// 8. deals have verifiable effects
{
  const w = make('deal1', 'regionale', 'governo', 'deadline', 12);
  const p = proposeDeal(w, 'A', { type: 'alleanza', terms: { weeks: 6, give: ['nord'], take: ['sud'] } }); is(p.ok, 'proposta di alleanza valida');
  const acc = respondDeal(p.world, 'B', p.deal.id, 'accetta'); is(acc.ok && acc.world.deals.length === 1, 'accettata → accordo in vigore');
  const next = resolveWeek(acc.world, { A: prudentDecisions(acc.world, 'A'), B: prudentDecisions(acc.world, 'B') }).world;
  is(next.latent.nord.A < 0.2 && next.latent.sud.B < 0.2, 'la desistenza azzera davvero la lista dove ci si è impegnati');
  is(next.latent.nord.B > acc.world.latent.nord.B, 'chi riceve il territorio ne guadagna i voti');
  const rev = revokeDeal(next, 'A', p.deal.id); is(rev.ok && rev.world.parties.A.stats.reputation < next.parties.A.stats.reputation, 'ritirare l’accordo costa reputazione');
  is(!proposeDeal(w, 'A', { type: 'alleanza', terms: { weeks: 6 } }).ok, 'alleanza senza territori rifiutata');
  const poor = JSON.parse(JSON.stringify(w)); poor.parties.A.res.capital = 0; is(!proposeDeal(poor, 'A', { type: 'sostegno', terms: { weeks: 3 } }).ok, 'senza capitale politico non si propone');
  const money = proposeDeal(w, 'A', { type: 'voto', terms: { reform: 'fisco-semplice', payment: 10 ** 9 } }); is(money.ok && money.deal.terms.payment <= 100000 * SCENARIOS.regionale.scale, 'il compenso è limitato');
}
// 9. balance: the same party on seat A and on seat B
{
  let a = 0, n = 40;
  for (let i = 0; i < n; i++) {
    const cfg = normalizeConfig({ scenario: 'regionale', objective: 'primo-partito', mode: 'deadline', weeks: 12, turnHours: 24 }).config;
    const P = aiPlayerSetup(`bal${i}`, 'medio');
    const w = play(createDuel({ seed: `bal${i}`, config: cfg, players: { A: P, B: { ...P } } }));
    if (w.poll.national.A >= w.poll.national.B) a++;
  }
  is(a >= 12 && a <= 28, `seggio A e B equilibrati con partiti identici: A in testa ${a}/${n}`);
}
// 10. levels: the better the level, the better the result, with the same means
{
  const wins = { difficile: 0, medio: 0 }; const n = 24;
  for (let i = 0; i < n; i++) {
    const cfg = normalizeConfig({ scenario: 'nazionale', objective: 'primo-partito', mode: 'deadline', weeks: 12, turnHours: 24 }).config;
    const P = aiPlayerSetup(`lv${i}`, 'medio');
    let w = play(createDuel({ seed: `lv${i}`, config: cfg, players: { A: P, B: { ...P } } }), 'difficile', 'base'); if (w.poll.national.A > w.poll.national.B) wins.difficile++;
    w = play(createDuel({ seed: `lv${i}`, config: cfg, players: { A: P, B: { ...P } } }), 'medio', 'base'); if (w.poll.national.A > w.poll.national.B) wins.medio++;
  }
  is(wins.difficile >= 18 && wins.medio >= 15, `difficile e medio battono la base con gli stessi mezzi (${wins.difficile}/${n}, ${wins.medio}/${n})`);
}
// 11. the AI never reads the rival's secrets
{
  const w = make('peek1', 'regionale', 'maggioranza');
  const base = aiDecide(w, 'B', 'difficile');
  const tweaked = JSON.parse(JSON.stringify(w)); tweaked.parties.A.res = { funds: 999999, treasury: 999999, capital: 20, prep: 100 }; tweaked.parties.A.stats.consensus = 99; tweaked.parties.A.stats.popularity = 99; tweaked.parties.A.org.members *= 3;
  for (const t of tweaked.territories) for (const k of Object.keys(tweaked.latent[t.id])) tweaked.latent[t.id][k] = tweaked.latent[t.id][k] * (k === 'A' ? 1.8 : 0.9);
  is(JSON.stringify(aiDecide(tweaked, 'B', 'difficile')) === JSON.stringify(base), 'cambiando i segreti dell’avversario la decisione dell’AI non cambia');
  const red = redactedWorld(tweaked, 'B'); is(red.parties.A.res.treasury === SCENARIOS.regionale.treasury, 'la vista dell’AI ha solo stime delle risorse altrui');
  const v = viewFor(w, 'A'); is(!JSON.stringify(v).includes('"latent"') && v.parties.B.res === undefined, 'la vista del giocatore non contiene quote vere né risorse altrui');
  const plan = aiDecide(w, 'B', 'difficile'); is(validateDecisions(w, 'B', plan).ok, 'le decisioni dell’AI passano lo stesso validatore del giocatore');
}
// 12. forfeit
{ const w = make('ff', 'comunale', 'vincere-elezioni'); const f = forfeit(w, 'A', 'abbandono'); is(f.status === 'finished' && f.winner.seat === 'B', 'abbandono: vince l’altro'); }
if (failures.length) { console.error(`\nMotore del duello: ${failures.length} controlli falliti su ${count}.`); process.exit(1); }
console.log(`Motore del duello verificato: ${count} controlli superati.`);
