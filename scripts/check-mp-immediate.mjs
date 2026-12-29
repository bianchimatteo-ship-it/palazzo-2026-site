// The decisions of a Multiplayer week are applied at once by the server: paid, written, told, without waiting for the other player. Engine first (every activity and every decision really changes something, nothing is paid or rolled
// twice, the week closes on what was done), then the real routes on a D1 stand-in: a match of personal tracks, a session by rounds, a match with one shared world, one without a length.      node scripts/check-mp-immediate.mjs
import { createHarness, samplePlayer, sampleConfig } from './lib/mp-harness.mjs';
import { CATALOG, activityBlock, activityTargets, apLeft, applyNow, createDuel, doneOf, meetsMinStats, missedNext, optionsFor, prudentDecisions, resolveWeek, validateDecisions, viewFor, normalizePlayer, normalizeConfig } from '../duel/duel-engine.js';
import { redactedWorld } from '../duel/duel-ai.js';
import { createTrack, stepTrack } from '../duel/duel-tracks.js';
import { WEEKLY_AP } from '../duel/duel-rules.js';
process.emitWarning = () => {};
const failures = []; let count = 0;
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } }, eq = (a, b, text) => is(JSON.stringify(a) === JSON.stringify(b), `${text} (atteso ${JSON.stringify(b)}, ottenuto ${JSON.stringify(a)})`);
const one = (name, extra) => normalizePlayer(samplePlayer(name, extra)).player ?? normalizePlayer(samplePlayer(name, extra));

// ---------- the engine ----------
const cfg = normalizeConfig({ game: 'partito', format: 'async', weeks: 0, asyncHours: 72 }).config, setups = { A: one('Partito Anna'), B: one('Partito Bruno', { profile: 'comunicatore', lean: 0.3 }) };
const fresh = (seed = 'seme-prova') => createTrack({ seed, config: cfg, seat: 'A', setups });
{
  // a world rich enough to try everything: after the first national vote, with seats, a mandate and money
  let world = fresh('tutto');
  for (let i = 0; i < 26; i++) world = stepTrack(world, prudentDecisions(world, 'A')).world;
  Object.assign(world.parties.A.res, { funds: 90000, treasury: 90000, capital: 20 }); for (const key of Object.keys(world.parties.A.stats)) world.parties.A.stats[key] = 70; world.parties.A.res.prep = 30;
  world.parties.A.org.conflicts = 40; world.parties.A.org.discipline = 50; world.parties.A.org.cohesion = 50;
  let tried = 0, empty = [], unpaid = [];
  for (const activity of Object.values(CATALOG)) {
    const w = JSON.parse(JSON.stringify(world));
    if (activity.needs === 'controversy') w.parties.A.setback = w.week;
    if (activity.needs === 'government') w.govt = { ...(w.govt ?? {}), phase: 'formato', formed: { seat: 'A' } };
    if (activity.needs === 'opposition') w.govt = { ...(w.govt ?? {}), phase: 'formato', formed: { seat: 'B' } };
    if (['seats', 'government', 'opposition'].includes(activity.needs)) w.election = { ...(w.election ?? { week: 20 }), seats: { ...(w.election?.seats ?? {}), A: 60, B: 50 } };
    if (activity.needs === 'lists') w.electionWeek = w.week + 4;
    if (activityBlock(w, 'A', activity) || !meetsMinStats(w.parties.A, activity)) continue;
    tried++; const target = activityTargets(w, 'A', activity)?.[0]?.id, r = applyNow(w, 'A', { activities: [{ id: activity.id, ...(target ? { target } : {}) }] });
    if (!r.ok) { empty.push(`${activity.id}: ${r.errors[0]}`); continue; }
    const strip = p => { const { done, ...rest } = p; void done; return JSON.stringify(rest); };
    if (strip(r.world.parties.A) === strip(w.parties.A)) empty.push(activity.id);
    if (r.world.parties.A.done.ap !== (activity.cost.ap ?? 0)) unpaid.push(activity.id);
  }
  is(tried === Object.keys(CATALOG).length, `ogni attività del catalogo è eseguibile quando ci sono le condizioni (${tried} su ${Object.keys(CATALOG).length})`); eq(empty, [], 'nessuna attività senza effetto sui dati'); eq(unpaid, [], 'ogni attività consuma subito i suoi giorni');
}
{
  const w = fresh(), before = JSON.stringify(w), r = applyNow(w, 'A', { activities: [{ id: 'cittadini' }] });
  is(JSON.stringify(w) === before, 'il mondo di partenza non viene toccato'); is(r.ok && r.act.changes.length > 0 && r.act.lines.length > 0, 'la risposta dice che cosa è cambiato'); eq(apLeft(r.world, 'A'), WEEKLY_AP - (CATALOG.cittadini.cost.ap ?? 0), 'i giorni scendono subito');
  eq(applyNow(w, 'A', { activities: [{ id: 'cittadini' }] }).act, r.act, 'la stessa azione dà lo stesso esito: ripeterla non rilancia i dadi');
  const max = CATALOG.cittadini.weekly ?? 99; let x = w, n = 0; for (; n < 12; n++) { const s = applyNow(x, 'A', { activities: [{ id: 'cittadini' }] }); if (!s.ok) break; x = s.world; }
  is(n <= max && n <= WEEKLY_AP / Math.max(1, CATALOG.cittadini.cost.ap), `il limite settimanale vale anche una azione alla volta (${n})`);
  is(!applyNow(w, 'A', {}).ok, 'una richiesta vuota non fa niente');
}
{
  // the same choices, one at a time or all with the close: the same week, paid once
  const base = fresh('paga-una-volta'), ids = ['cittadini', 'ascolto', 'intervista'].filter(id => meetsMinStats(base.parties.A, CATALOG[id])), steps = [{ activities: [{ id: ids[0] }] }, { activities: ids.slice(1).map(id => ({ id })) }, { contrast: { territory: base.territories[0].id } }, { focus: { territory: base.territories[1].id, theme: base.parties.A.priorities[0] } }];
  let w = base; for (const step of steps) { const r = applyNow(w, 'A', step); is(r.ok, `passo accettato (${r.errors?.[0] ?? ''})`); w = r.world ?? w; }
  const spent = base.parties.A.res.treasury - w.parties.A.res.treasury; is(spent > 0, 'la campagna di contrasto è pagata subito');
  const whole = { activities: ids.map(id => ({ id })), contrast: steps[2].contrast, focus: steps[3].focus }, B = prudentDecisions(base, 'B'), a = resolveWeek(w, { A: {}, B }), b = resolveWeek(base, { A: whole, B });
  is(Math.abs(a.world.parties.A.res.treasury - b.world.parties.A.res.treasury) < 60, 'la cassa a fine settimana è la stessa: niente pagato due volte'); is(a.world.week === base.week + 1 && a.world.parties.A.done === undefined, 'la settimana nuova parte da zero');
  is(a.world.parties.B.afflictions.length === b.world.parties.B.afflictions.length, 'la campagna di contrasto ha lo stesso effetto'); is(a.world.private.A.report.lines.length >= 4, 'il rapporto della settimana ricorda tutto quello che è stato fatto');
  is(Math.abs((a.world.poll.national.A ?? 0) - (b.world.poll.national.A ?? 0)) < 0.6, `il sondaggio non cambia con il modo di giocare (${a.world.poll.national.A} e ${b.world.poll.national.A})`);
  is(!applyNow(w, 'A', { contrast: steps[2].contrast }).ok, 'una sola campagna di contrasto a settimana'); const moved = applyNow(w, 'A', { focus: { territory: base.territories[2].id, theme: '' } }); is(moved.ok && moved.world.parties.A.done.items.filter(x => x.kind === 'focus').length === 1, 'la campagna si sposta, l’ultima scelta conta');
}
{
  let w = fresh('decisioni'); w.parties.A.res.treasury = 60000; w.parties.A.res.capital = 15; const o = optionsFor(w, 'A'), tid = w.territories[0].id, cand = o.slate[tid].find(c => c.id !== w.parties.A.slate[tid].id), role = Object.keys(o.staff)[3] ?? Object.keys(o.staff)[0], person = o.staff[role].find(c => c.id !== w.parties.A.staff[role]?.id);
  let r = applyNow(w, 'A', { slate: { [tid]: cand.id } }); is(r.ok && r.world.parties.A.slate[tid].id === cand.id && r.world.parties.A.res.treasury < 60000, 'il candidato è in lista subito'); w = r.world;
  r = applyNow(w, 'A', { appoint: { role, candidateId: person.id } }); is(r.ok && r.world.parties.A.staff[role].id === person.id, 'la nomina vale subito'); w = r.world; is(!applyNow(w, 'A', { appoint: { role: Object.keys(o.staff)[0], candidateId: o.staff[Object.keys(o.staff)[0]].at(-1).id } }).ok, 'una nomina a settimana');
  r = applyNow(w, 'A', { fee: 60 }); is(r.ok && r.world.parties.A.org.fee === 60 && r.world.parties.A.org.members < w.parties.A.org.members, 'la quota cambia subito gli iscritti'); w = r.world; is(!applyNow(w, 'A', { fee: 20 }).ok, 'la quota si cambia una volta a settimana');
  r = applyNow(w, 'A', { court: [w.ai[0].id] }); is(r.ok && r.world.parties.A.closeness[w.ai[0].id] > 0, 'il contatto avvicina subito'); w = r.world; is(!applyNow(w, 'A', { court: [w.ai[0].id] }).ok, 'non due volte lo stesso partito');
  const e = optionsFor(w, 'A').event; if (e) { const free = e.responses.find(x => (x.cost?.ap ?? 0) <= apLeft(w, 'A')); r = applyNow(w, 'A', { respond: { eventId: e.id, responseId: free.id } }); is(r.ok && !applyNow(r.world, 'A', { respond: { eventId: e.id, responseId: free.id } }).ok, 'una sola risposta all’evento'); }
  // the mandate to govern: programme and ministers now, the vote of confidence with the week
  const g = fresh('governo'); g.week = 22; g.election = { week: 20, seats: { A: 400, B: 50 }, national: {} }; g.govt = { phase: 'incarico', holder: 'A', since: 20, mandateWeek: 21, attempts: { A: 0, B: 0 }, history: [] }; g.parties.A.res.capital = 10;
  const p = applyNow(g, 'A', { govt: { program: true } }); is(p.ok && p.world.parties.A.res.capital === 9, 'il programma di Governo si presenta e si paga subito'); const n = applyNow(p.world, 'A', { govt: { nominate: true } }); is(n.ok && n.world.parties.A.res.capital === 8, 'poi i ministri, nella stessa settimana'); is(!applyNow(n.world, 'A', { govt: { program: true } }).ok, 'il programma non si presenta due volte');
  const closed = resolveWeek(n.world, { A: {}, B: {} }).world; is(closed.govt.nominated !== undefined && ['formato', 'incarico'].includes(closed.govt.phase) && closed.govt.history.some(x => /fiducia/.test(x.text)), 'il voto di fiducia arriva alla chiusura'); is(closed.parties.A.res.capital <= 8.8, 'e il capitale non è pagato di nuovo');
}
{
  // the bills: after a national vote, with the count shown before; the texts and the people met decide
  let w = fresh('leggi'); is(!applyNow(w, 'A', { bill: 'dissesto' }).ok, 'prima delle elezioni nessuna proposta di legge'); for (let i = 0; i < 20; i++) w = stepTrack(w, prudentDecisions(w, 'A')).world; w.parties.A.res.capital = 15; w.election.seats.A = Math.max(1, w.election.seats.A ?? 0);
  const list = optionsFor(w, 'A').bills.list; is(list.length === 12 && list.every(x => x.votes >= w.election.seats.A && x.votes <= x.total), 'dodici testi, ognuno con i voti di oggi'); const best = [...list].sort((a, b) => b.votes - a.votes)[0], worst = [...list].sort((a, b) => a.votes - b.votes)[0]; is(best.votes > worst.votes, 'il testo scelto cambia chi lo vota');
  const against = worst.groups.find(x => !x.yes && w.ai.some(y => y.id === x.id)), met = JSON.parse(JSON.stringify(w)); if (against) { met.parties.A.closeness[against.id] = 5; is(optionsFor(met, 'A').bills.list.find(x => x.id === worst.id).votes >= worst.votes, 'incontrare un gruppo sposta i voti'); }
  for (const [bill, wins] of [[best, true], [worst, false]]) { const x = JSON.parse(JSON.stringify(w)); x.election.seats.A = wins ? Math.floor(best.total / 2) + 1 : 1; const r = applyNow(x, 'A', { bill: bill.id }); is(r.ok && r.world.parties.A.res.capital === 13, 'la proposta si deposita e si paga subito'); let end = resolveWeek(r.world, { A: {}, B: prudentDecisions(x, 'B') }).world; is(end.bills?.[0]?.seat === 'A', 'prima va in commissione'); for (let i = 0; i < 6 && !(end.laws ?? []).some(y => y.seat === 'A'); i++) { end.election.seats.A = x.election.seats.A; end = resolveWeek(end, { A: {}, B: prudentDecisions(end, 'B') }).world; } const law = end.laws.find(y => y.seat === 'A'); is(law.passed === wins && (wins || law.votes <= law.total / 2), wins ? 'con i voti è legge' : 'senza voti è respinta'); is(!applyNow(end, 'A', { bill: 'concorrenza' }).ok, 'una ogni cinque settimane'); is(!wins || Boolean(law.act), 'una legge approvata entra in attuazione'); }
}
{
  // what the others know: nothing until the week closes
  const shared = createDuel({ seed: 'segreto', config: normalizeConfig({ game: 'partito', format: 'live', liveSeconds: 90 }).config, players: setups }); let w = shared;
  for (const id of ['intervista', 'cittadini', 'ascolto']) { const r = applyNow(w, 'A', { activities: [{ id }] }); if (r.ok) w = r.world; }
  eq(viewFor(w, 'B').parties.A, viewFor(shared, 'B').parties.A, 'l’avversario non vede cambiare niente'); is(!JSON.stringify(viewFor(w, 'B')).includes('"done":{"week"') && viewFor(w, 'B').me.done.count === 0, 'né le azioni fatte'); const red = redactedWorld(w, 'B'); is(red.parties.A.done === undefined && red.parties.A.stats.reputation === viewFor(shared, 'B').parties.A.stats.reputation, 'e neppure l’AI le conosce');
  is(viewFor(w, 'A').me.done.items.length > 0 && viewFor(w, 'A').parties.A.stats.reputation !== undefined, 'chi agisce le vede'); eq(missedNext(w, 'A'), 0, 'chi ha agito non ha saltato il turno'); eq(prudentDecisions(w, 'A').activities, [], 'e il gioco non aggiunge niente a suo nome'); is(validateDecisions(w, 'A', {}).ok, 'chiudere senza altro è sempre possibile');
  const order1 = applyNow(applyNow(shared, 'A', { activities: [{ id: 'cittadini' }] }).world, 'B', { activities: [{ id: 'cittadini' }] }).world, order2 = applyNow(applyNow(shared, 'B', { activities: [{ id: 'cittadini' }] }).world, 'A', { activities: [{ id: 'cittadini' }] }).world;
  eq(resolveWeek(order1, { A: {}, B: {} }).world.poll.national, resolveWeek(order2, { A: {}, B: {} }).world.poll.national, 'il risultato non dipende da chi ha agito prima');
}

// ---------- the routes ----------
const mk = () => { const h = createHarness(); h.addUsers('anna', 'bruno'); return h; }, view = async (h, who, id) => (await h.call(who, 'GET', `/api/mp/matches/${id}`)).data.match;
const act = (h, who, id, week, n, step) => h.call(who, 'POST', `/api/mp/matches/${id}/turn/act`, { week, n, step }), close = (h, who, id, week) => h.call(who, 'POST', `/api/mp/matches/${id}/turn/confirm`, { week, decisions: {} });
async function open(h, config) { const c = await h.call('anna', 'POST', '/api/mp/matches', { config, player: samplePlayer('Partito Anna'), mode: 'human' }); await h.call('bruno', 'POST', '/api/mp/join', { code: c.data.code, player: samplePlayer('Partito Bruno', { lean: 0.3 }) }); for (const who of ['anna', 'bruno']) await h.call(who, 'GET', `/api/mp/matches/${c.data.id}`); for (const who of ['anna', 'bruno']) await h.call(who, 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {}); return c.data.id; }
const KINDS = { 'percorsi separati': { game: 'partito', format: 'async', weeks: 12, asyncHours: 72 }, 'senza durata': { game: 'partito', format: 'async', weeks: 0, asyncHours: 72 }, 'diretta a turni': { game: 'corsa', format: 'live', liveSeconds: 90 }, 'diretta con un solo mondo': { game: 'partito', format: 'live', liveSeconds: 90 }, 'prima versione': sampleConfig() };
for (const [name, config] of Object.entries(KINDS)) {
  const h = mk(), id = await open(h, config), say = text => `${name}: ${text}`; let m = await view(h, 'anna', id);
  is(m.status === 'running' && m.game?.me.done.left === WEEKLY_AP, say('la partita comincia con tutti i giorni'));
  const saved = () => h.db.sqlite.prepare('SELECT state FROM mp_matches WHERE id = ?').get(id).state + JSON.stringify(h.db.sqlite.prepare('SELECT state FROM mp_tracks WHERE match_id = ?').all(id));
  const cold = saved(), rivalBefore = await view(h, 'bruno', id), r = await act(h, 'anna', id, 1, 0, { activities: [{ id: 'cittadini' }] });
  is(r.status === 200 && r.data.act.changes.length > 0 && r.data.match.game.me.done.count === 1, say('l’azione è applicata nella risposta')); is(saved() !== cold, say('ed è già scritta sul server')); eq(r.data.match.week, 1, say('la settimana resta aperta'));
  m = await view(h, 'anna', id); eq([m.game.me.done.count, m.game.me.stats, m.game.me.res], [1, r.data.match.game.me.stats, r.data.match.game.me.res], say('ricaricando la pagina è ancora lì')); const events = (await h.call('anna', 'GET', `/api/mp/matches/${id}/events`)).data.events; is(events.some(x => /eseguita/.test(x.text)), say('la cronologia si aggiorna subito'));
  const rival = await view(h, 'bruno', id); eq([rival.game.parties, rival.game.me], [rivalBefore.game.parties, rivalBefore.game.me], say('l’avversario non vede niente')); is(!(await h.call('bruno', 'GET', `/api/mp/matches/${id}/events`)).data.events.some(x => /eseguita/.test(x.text)), say('neppure nella cronologia'));
  const twice = await act(h, 'anna', id, 1, 0, { activities: [{ id: 'cittadini' }] }); is(twice.status === 409 && twice.data.code === 'stale-act' && (await view(h, 'anna', id)).game.me.done.count === 1, say('la stessa richiesta due volte vale una volta'));
  const both = await Promise.all([act(h, 'anna', id, 1, 1, { activities: [{ id: 'ascolto' }] }), act(h, 'bruno', id, 1, 0, { activities: [{ id: 'cittadini' }] })]); is(both.every(x => x.status === 200), say(`i due agiscono nello stesso momento senza ostacolarsi ${both.map(x => x.data.error ?? '').join(' ')}`)); eq([(await view(h, 'anna', id)).game.me.done.count, (await view(h, 'bruno', id)).game.me.done.count], [2, 1], say('e nessuna azione va persa')); const told = (await h.call('anna', 'GET', `/api/mp/matches/${id}/events`)).data.events.filter(x => /^Ascolt.*eseguita/.test(x.text)); is(told.length <= 1, say('né raccontata due volte'));
  const race = await Promise.all([act(h, 'anna', id, 1, 2, { activities: [{ id: 'cittadini' }] }), act(h, 'anna', id, 1, 2, { activities: [{ id: 'cittadini' }] })]); eq(race.filter(x => x.status === 200).length <= 1, true, say('due tocchi insieme: una sola azione'));
  const bad = await act(h, 'anna', id, 1, (await view(h, 'anna', id)).game.me.done.count, { activities: Array.from({ length: 7 }, () => ({ id: 'cittadini' })) }); is(bad.status === 422 && /giorni|punti azione|volte|volta/.test(bad.data.error), say('oltre i limiti il server rifiuta e lo spiega')); is((await act(h, 'anna', id, 3, 0, {})).data.code === 'stale-week', say('una settimana sbagliata non passa')); is((await h.call('carla', 'POST', `/api/mp/matches/${id}/turn/act`, { week: 1, n: 0, step: {} })).status >= 400, say('un estraneo non agisce'));
  const late0 = await view(h, 'bruno', id), count1 = (await view(h, 'anna', id)).game.me.done.count, c = await close(h, 'anna', id, 1); is(c.status === 200, say('la settimana si chiude con quello che è stato fatto'));
  const waits = config.format === 'live' || !config.game; is(waits ? c.data.match.turn.confirmed && c.data.match.week === 1 : c.data.match.week === 2, say(waits ? 'e aspetta l’altro solo per gli esiti comuni' : 'e si passa subito alla successiva, senza aspettare l’altro'));
  if (waits) { const late = await act(h, 'anna', id, 1, count1, { focus: { territory: late0.game.territories[0].id, theme: '' } }); is(late.data.code === 'locked', say(`dopo la chiusura non si agisce più (${late.status} ${late.data.code ?? late.data.error})`)); await close(h, 'bruno', id, 1); }
  m = await view(h, 'anna', id); is(m.week === 2 && m.game.me.done.count === 0 && m.game.me.done.left === WEEKLY_AP, say('settimana nuova, giorni nuovi')); is(m.game.myReport.lines.some(x => /eseguita/.test(x)), say('il rapporto racconta le azioni'));
}
{
  // the clock: who has acted has played, the week closes on what he did
  const h = mk(), id = await open(h, { game: 'partito', format: 'async', weeks: 12, asyncHours: 24, timeout: 'forfeit' });
  for (let week = 1; week <= 3; week++) { const r = await act(h, 'anna', id, week, 0, { activities: [{ id: 'cittadini' }] }); is(r.status === 200, `orologio: si agisce nella settimana ${week}`); await act(h, 'bruno', id, week, 0, { activities: [{ id: 'ascolto' }] }); h.advanceHours(25); }
  const m = await view(h, 'anna', id); is(m.status === 'running' && m.week === 4, `orologio: chi ha agito non perde per assenza (${m.status}, settimana ${m.week})`); is((await h.call('anna', 'GET', `/api/mp/matches/${id}/events`)).data.events.some(x => /si chiude con quello che hai fatto/.test(x.text)), 'orologio: la cronologia spiega la chiusura');
  // a plan prepared with the previous version is done whole, once, and does not come back at the close
  const h2 = mk(), id2 = await open(h2, { game: 'partito', format: 'async', weeks: 12, asyncHours: 72 }), draft = { activities: [{ id: 'cittadini' }, { id: 'ascolto' }] }; await h2.call('anna', 'PUT', `/api/mp/matches/${id2}/turn`, { week: 1, decisions: draft });
  const old = await view(h2, 'anna', id2); is(old.turn.draft.activities.length === 2, 'il piano preparato prima dell’aggiornamento è ancora lì'); const run = await act(h2, 'anna', id2, 1, 0, old.turn.draft); is(run.status === 200 && run.data.match.turn.draft === null && run.data.match.game.me.done.plan.activities.length === 2, 'si esegue tutto insieme e la bozza sparisce');
  const legacy = await h2.call('bruno', 'POST', `/api/mp/matches/${id2}/turn/confirm`, { week: 1, decisions: draft }); is(legacy.status === 200 && legacy.data.match.week === 2, 'l’app non ancora aggiornata chiude la settimana come prima');
}
console.log(`check-mp-immediate: ${count} controlli, ${failures.length} falliti`); console.log(failures.length ? 'FAIL' : 'PASS'); process.exit(failures.length ? 1 : 0);
