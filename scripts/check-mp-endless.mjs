// The endless length of a match: hundreds of weeks on the engine, then the server (the clock of 1, 3 and 7 days, the automatic turn, the forfeit, the end by agreement, the training). SIMULATED on a test database with a controlled clock.
import { playEndless } from './sim-mp-endless.mjs';
import { newMatchConfig, eventOf, rngFor } from '../duel/duel-engine.js';
import { ENDLESS, LONG_EVENTS, MORE_EVENTS, endlessEvent, compareEndless, tiredness } from '../duel/duel-endless.js';
import { EVENTS } from '../duel/duel-rules.js';
import { createHarness, samplePlayer } from './lib/mp-harness.mjs';
let count = 0; const failures = [];
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };
process.emitWarning = () => {};
// ---- the configuration ----
for (const game of ['partito', 'corsa']) for (const hours of [24, 72, 168]) { const c = newMatchConfig({ game, format: 'async', weeks: 0, asyncHours: hours }); is(c.ok && c.config.endless === true && c.config.weeks === 0 && c.config.asyncHours === hours && c.config.clock === 'turn', `${game}: illimitata con ${hours / 24} giorni per turno`); }
is(!newMatchConfig({ game: 'partito', format: 'live', liveSeconds: 90, weeks: 0 }).config.endless, 'una diretta non diventa mai illimitata');
is(!newMatchConfig({ game: 'partito', format: 'async' }).ok && !newMatchConfig({ game: 'partito', format: 'async', weeks: 7 }).ok && !newMatchConfig({ game: 'corsa', format: 'async', weeks: 6 }).ok, 'le durate non offerte restano rifiutate');
for (const weeks of [6, 12, 20]) { const c = newMatchConfig({ game: 'partito', format: 'async', weeks }); is(c.ok && !c.config.endless && c.config.weeks === weeks, `${weeks} settimane: invariata`); }
// ---- the engine: 20, 50, 100, 200 weeks and more ----
const WEEKS = 220; let leaders = new Set();
for (const [game, seed] of [['partito', 'k1'], ['partito', 'k2'], ['corsa', 'k1'], ['corsa', 'k3']]) {
  const run = playEndless({ seed, game, weeks: WEEKS }), w = run.world, e = w.endless, name = `${game} ${seed}`;
  is(w.status === 'running' && w.week === WEEKS + 1 && !w.winner, `${name}: dopo ${WEEKS} settimane è ancora in corso, senza vincitori`);
  is(e.votes === Math.floor(WEEKS / ENDLESS.term), `${name}: si è votato ${e.votes} volte (ogni ${ENDLESS.term} settimane)`);
  const archive = kind => e.archive.filter(item => item.kind === kind);
  is(archive('nazionali').length === e.votes && archive('comunali').length === 11 && archive('regionali').length === 11, `${name}: politiche, comunali e regionali ricorrenti nell’archivio`);
  is(archive('congresso').length === 16, `${name}: congressi dei due partiti`);
  is(e.tally.A.governments + e.tally.B.governments >= 4 && archive('governo').some(item => /Crisi|Si chiude la legislatura/.test(item.text)), `${name}: governi che nascono e finiscono`);
  const shares = run.rows.map(item => item.share); is(Math.min(...shares) > 2 && Math.max(...shares, ...run.rows.map(item => item.field)) < 48, `${name}: nessuno sparisce né diventa partito unico`);
  const late = run.rows.slice(99); is(Math.max(...late.map(item => item.treasury)) < run.rows[0].treasury * 4 && Math.max(...late.map(item => item.funds)) < 200000, `${name}: denaro sotto controllo`);
  is(late.every(item => item.capital <= 20 && item.members <= 5 && item.members > 0.5), `${name}: capitale e iscritti entro i limiti`);
  is(Math.max(...run.rows.map(item => item.bytes)) < 80000 && run.rows[WEEKS - 1].bytes < run.rows[99].bytes * 1.5, `${name}: il salvataggio resta leggero (${Math.round(run.rows[WEEKS - 1].bytes / 1024)} KB)`);
  is(run.idle.length === 0 && run.rows.every(item => item.activities > 0), `${name}: ogni settimana c’è qualcosa da fare`);
  let near = 0; run.events.forEach((id, i) => { if (run.events.slice(Math.max(0, i - 13), i).includes(id)) near++; }); is(near === 0, `${name}: nessun evento si ripete entro quattordici settimane`);
  { const before = { ...w, endless: { ...e, pool: undefined } }, ids = Array.from({ length: 72 }, (_, i) => endlessEvent(before, i + 1, rngFor).id); is(!ids.some(id => MORE_EVENTS.some(item => item.id === id)) && new Set(ids).size === 24, `${name}: una partita già aperta tiene i suoi eventi`); }
  is(['influence', 'experience', 'notoriety'].every(key => w.parties.A.stats[key] < 99) && w.parties.A.network < 99, `${name}: dopo anni influenza, esperienza, notorietà e relazioni hanno ancora margine`);
  is(new Set(run.events).size === EVENTS.length + LONG_EVENTS.length + MORE_EVENTS.length, `${name}: tutti gli eventi sono usati`); is(run.history.length <= 140 && run.history.at(-1).week === WEEKS, `${name}: la storia si assottiglia ma arriva a oggi`);
  leaders = new Set([...leaders, ...archive('nazionali').map(item => item.winner)]);
  is(JSON.stringify(eventOf(w, 300)) === JSON.stringify(eventOf(w, 300)), `${name}: gli eventi sono ripetibili`);
}
is(leaders.size >= 2, 'le elezioni non le vince sempre lo stesso');
{ const again = playEndless({ seed: 'k1', game: 'corsa', weeks: 40 }), twin = playEndless({ seed: 'k1', game: 'corsa', weeks: 40 }); is(JSON.stringify(again.world) === JSON.stringify(twin.world), 'stesso seme, stesse scelte: stessa storia'); }
is(tiredness({ worn: { talk: 0 } }, 'talk') === 1 && tiredness({ worn: { talk: 5 } }, 'talk') < 0.6, 'ripetere la stessa attività rende sempre meno');
{ const h = (extra) => [{ week: 1, share: 10, seats: 1, rep: 50, nationals: 0, weeksInGovernment: 0, regions: 0, ...extra }]; is(compareEndless({ tracks: { A: { played: 1, history: h() }, B: { played: 1, history: h() } } }).winner === null, 'bilancio identico: parità, non un sorteggio'); is(compareEndless({ tracks: { A: { played: 1, history: h({ share: 40 }) }, B: { played: 1, history: h({ nationals: 1 }) } } }).winner === 'B', 'contano prima le elezioni politiche vinte'); }

// ---- the server ----
const plan = { activities: [{ id: 'cittadini' }, { id: 'ascolto' }] }, player = (name, lean = 0) => samplePlayer(`Partito ${name}`, { lean });
const open = async (h, hours, game = 'partito') => { const c = await h.call('anna', 'POST', '/api/mp/matches', { config: { game, format: 'async', weeks: 0, asyncHours: hours, timeout: 'forfeit' }, player: player('Alfa') }); await h.call('bruno', 'POST', '/api/mp/join', { code: c.data.code, player: player('Beta', 0.3) }); for (const user of ['anna', 'bruno']) await h.call(user, 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {}); return c.data.id; };
const get = async (h, user, id) => (await h.call(user, 'GET', `/api/mp/matches/${id}`)).data.match;
const play = async (h, user, id) => { const m = await get(h, user, id); return h.call(user, 'PUT', `/api/mp/matches/${id}/turn/confirm`, { week: m.week, decisions: plan }); };
for (const hours of [24, 72, 168]) {
  const h = createHarness(); h.addUsers('anna', 'bruno'); const id = await open(h, hours);
  let m = await get(h, 'anna', id); is(m.status === 'running' && Math.round((Date.parse(m.deadline) - Date.parse(h.now())) / 3600000) === hours, `${hours / 24} giorni: la scadenza del turno è quella scelta`);
  is(m.game.weeks === 0 && m.game.endless.agenda.length === 4 && m.race.mine.pct >= 0, 'la partita mostra la legislatura e gli appuntamenti');
  for (let i = 0; i < 24; i++) { await play(h, 'anna', id); await play(h, 'bruno', id); }
  m = await get(h, 'anna', id); is(m.status === 'running' && m.week === 25 && m.game.election && Math.round((Date.parse(m.deadline) - Date.parse(h.now())) / 3600000) === hours, `${hours / 24} giorni: superate le 20 settimane la scadenza resta la stessa`);
  h.advanceHours(hours + 1); await h.call('anna', 'GET', `/api/mp/matches/${id}`); m = await get(h, 'anna', id); is(m.status === 'running' && m.week === 26, 'turno saltato: parte il turno automatico');
  await play(h, 'anna', id); h.advanceHours(hours - 2); await play(h, 'anna', id); h.advanceHours(3); m = await get(h, 'anna', id); is(m.status === 'finished' && m.winner === 'A' && m.result.winner.reason === 'forfait', 'due turni saltati di seguito: forfait, come nelle altre partite');
}
{ const h = createHarness(); h.addUsers('anna', 'bruno'); const id = await open(h, 72, 'corsa'), act = (user, action) => h.call(user, 'POST', `/api/mp/matches/${id}/conclude`, { action });
  is((await act('anna', 'propose')).status === 409, 'nessun bilancio prima della prima settimana'); for (let i = 0; i < 22; i++) { await play(h, 'anna', id); await play(h, 'bruno', id); }
  const p = await act('anna', 'propose'); is(p.data.match.conclude.status === 'pending' && p.data.match.conclude.seat === 'A' && (await get(h, 'bruno', id)).conclude.seat === 'B', 'la proposta di chiudere si vede dalle due parti'); await act('anna', 'propose'); is((await act('anna', 'accept')).status === 409, 'non si accetta la propria proposta');
  await act('bruno', 'decline'); is((await get(h, 'anna', id)).status === 'running' && (await act('anna', 'propose')).status === 409, 'rifiutata: si continua, e non si insiste subito'); h.advanceHours(25); await play(h, 'anna', id); await play(h, 'bruno', id);
  is((await act('anna', 'propose')).status === 200 && (await act('anna', 'withdraw')).data.match.conclude === null, 'la proposta si può ritirare'); await act('anna', 'propose'); const end = await act('bruno', 'accept'), r = end.data.match.result;
  is(end.data.match.status === 'finished' && r.winner.reason === 'accordo' && r.endless.A.tally.nationals >= 0 && r.endless.A.elections.length === 1 && r.endless.B.archive.length > 3, `di comune accordo: bilancio e storia completa delle due carriere (${JSON.stringify([end.data.match.status, r.winner, r.endless?.A?.elections?.length, r.endless?.B?.archive?.length])})`);
  is((await act('bruno', 'accept')).status === 409, 'una sola chiusura'); is(h.db.sqlite.prepare('SELECT counted, reason FROM mp_rating_log WHERE match_id = ?').get(id).counted === 0, 'nessun effetto sulla classifica'); const stats = await h.call('anna', 'GET', '/api/mp/stats'); is(stats.status === 200, 'le statistiche si leggono'); }
{ const h = createHarness(); h.addUsers('anna'); const c = await h.call('anna', 'POST', '/api/mp/matches', { mode: 'ai', aiLevel: 'medio', config: { game: 'partito', format: 'async', weeks: 0, asyncHours: 168 }, player: player('Alfa') }); await h.call('anna', 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {}); for (let i = 0; i < 60; i++) await play(h, 'anna', c.data.id);
  let m = await get(h, 'anna', c.data.id); is(m.week === 61 && m.status === 'running' && m.race.rival.week === 60, 'contro il computer: sessanta settimane e il rivale tiene il passo'); is(h.db.sqlite.prepare('SELECT COUNT(*) AS n FROM mp_turns WHERE match_id = ?').get(c.data.id).n < 60, 'i piani vecchi non si accumulano');
  const end = await h.call('anna', 'POST', `/api/mp/matches/${c.data.id}/conclude`, { action: 'propose' }); is(end.data.match.status === 'finished' && end.data.match.result.endless.A.elections.length === 3, 'contro il computer si chiude quando si vuole, con il bilancio'); }
{ const h = createHarness(); h.addUsers('anna', 'bruno'); const c = await h.call('anna', 'POST', '/api/mp/matches', { config: { game: 'partito', format: 'async', weeks: 12, asyncHours: 72 }, player: player('Alfa') }); await h.call('bruno', 'POST', '/api/mp/join', { code: c.data.code, player: player('Beta') }); for (const user of ['anna', 'bruno']) await h.call(user, 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {}); is((await h.call('anna', 'POST', `/api/mp/matches/${c.data.id}/conclude`, { action: 'propose' })).status === 409, 'una partita con una durata non si chiude così'); is(!(await get(h, 'anna', c.data.id)).game.endless, 'e non cambia in nulla'); }
if (failures.length) { console.log(`\nPartita illimitata: ${failures.length} controlli falliti su ${count}.`); process.exit(1); }
console.log(`Partita illimitata: ${count} controlli superati (motore e server simulati).`);
