// THE CLOCKS OF THE MULTIPLAYER CAREER, on the real handler with a clock the test moves: seven days for each turn and for each player, sixty for the match, pauses that never pile up, a live match that goes from the first week to its
// result with NOBODY asking for a page, debates that live inside their week, a service that stops and comes back.          node scripts/check-mp-timing.mjs [--only=async|live|duelli]
import { createHarness, samplePlayer } from './lib/mp-harness.mjs';
import { sweepRunningMatches, tickLive } from '../worker-multiplayer.js';
import { awayMs, DEBATE, LENGTHS, liveAnswerMs, matchEnd, MATCH_DAYS, turnDue, TURN_DAYS } from '../src/data/match-rules.js';
const only = process.argv.find(item => item.startsWith('--only='))?.slice(7), P = '/api/mp/careers', H = 3_600_000, D = 24 * H, WEEK = { name: 'advanceTurn', args: [1, { mode: 'delega', delegate: true }] };
let passed = 0; const failures = [], check = (label, ok, extra = '') => { if (ok) passed++; else failures.push(`${label}${extra ? ` — ${String(extra).slice(0, 400)}` : ''}`); };
const draftOf = first => ({ firstName: first, lastName: 'Prova', birthDate: '1980-05-05', gender: 'donna', region: 'Toscana', municipality: 'Siena', municipalityCode: '052032', provinceCode: '052', provinceName: 'Siena', provinceType: 'Provincia', previousProfession: 'Insegnante', partyMode: 'existing', partyId: 'party-registro-p1-2017-41-ir', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } });
const start = '2027-01-10T08:00:00.000Z', world = (...people) => { const h = createHarness({ start }); h.addUsers(...people); return h; };
const match = async (h, people, config) => { const a = await h.call(people[0], 'POST', P, { config, draft: draftOf(people[0]) }); if (!a.data?.room) throw new Error(a.text); for (const [i, u] of people.slice(1).entries()) await h.call(u, 'POST', `${P}/join`, { code: a.data.room.code, draft: draftOf(u), ...(config.teamSize > 1 ? { team: i + 1 < config.teamSize ? 1 : 2 } : {}) }); return a.data.room.id; };
const room = async (h, who, id) => (await h.call(who, 'GET', `${P}/${id}`)).data.room, close = async (h, who, id) => { const s = (await h.call(who, 'GET', `${P}/${id}/state`)).data; return h.call(who, 'POST', `${P}/${id}/commands`, { step: s.step, commands: [WEEK] }); };

if (!only || only === 'async') {
  // ---------- the rules alone ----------
  const span = (a, b) => ({ from: new Date(Date.parse(start) + a * H).toISOString(), to: new Date(Date.parse(start) + b * H).toISOString() }), end = (days, pauses) => (Date.parse(matchEnd({ startedAt: start, days, pauses })) - Date.parse(start)) / H;
  check('ore di assenza contate una volta sola', awayMs([span(10, 40), span(20, 50), span(60, 80)]) === 60 * H);
  check('la fine si sposta delle ore in cui manca qualcuno', end(7, [span(10, 40), span(20, 50)]) === 7 * 24 + 40);
  check('mai più di sei giorni in tutto', end(7, [span(10, 82), span(90, 162), span(170, 242)]) === 7 * 24 + 144);
  for (const { days } of LENGTHS.async) check(`${days} giorni con dodici pause: mai oltre ${MATCH_DAYS}`, end(days, Array.from({ length: 12 }, (_, i) => span(i * 100, i * 100 + 72))) <= MATCH_DAYS * 24);
  check('una partita di 60 giorni non si allunga', end(60, [span(10, 82)]) === MATCH_DAYS * 24);
  const far = new Date(Date.parse(start) + 60 * D).toISOString(); check('il turno dura sette giorni', turnDue({ since: start, end: far }) === new Date(Date.parse(start) + TURN_DAYS * D).toISOString()); check('la propria pausa ferma il proprio turno', turnDue({ since: start, pauses: [span(24, 72)], end: far }) === new Date(Date.parse(start) + 7 * D + 48 * H).toISOString()); check('mai oltre la fine della partita', turnDue({ since: start, end: new Date(Date.parse(start) + 2 * D).toISOString() }) === new Date(Date.parse(start) + 2 * D).toISOString());

  // ---------- one plays, the other disappears ----------
  const h = world('anna', 'bruno'), id = await match(h, ['anna', 'bruno'], { game: 'partito', weeks: 260 }), first = await room(h, 'anna', id);
  check('a ciascuno la sua scadenza', first.seats.every(s => Date.parse(s.turnDue) - Date.parse(first.started) === 7 * D) && Date.parse(first.deadline) - Date.parse(first.started) === 60 * D, JSON.stringify(first.seats.map(s => s.turnDue)));
  h.advanceHours(24 * 3); await close(h, 'anna', id); let v = await room(h, 'anna', id); check('chi chiude riparte da sette giorni, l’altro no', Date.parse(v.seats[0].turnDue) - Date.parse(first.started) === 10 * D && Date.parse(v.seats[1].turnDue) - Date.parse(first.started) === 7 * D);
  h.advanceHours(24 * 4 + 1); await sweepRunningMatches(h.env, h.db, h.now()); const raw = h.db.sqlite.prepare('SELECT seat, week FROM mp_room_seats WHERE room_id = ? ORDER BY seat').all(id);
  check('scaduto il suo turno, la settimana la chiude lo staff senza che nessuno guardi', raw[1].week === 2 && raw[0].week === 2, JSON.stringify(raw)); v = await room(h, 'anna', id); check('… lo dice la cronaca, e il turno dopo parte dalla scadenza', v.events.some(e => e.kind === 'tempo' && e.seat === 'B') && Date.parse(v.seats[1].turnDue) - Date.parse(first.started) === 14 * D);
  h.advanceHours(24 * 21); v = await room(h, 'bruno', id); check('un’assenza lunga scoperta tardi conta settimana per settimana', v.seats[1].week === 5 && v.seats[0].week >= 4, JSON.stringify(v.seats.map(s => s.week)));
  const back = await close(h, 'bruno', id); check('chi torna riprende da dov’era', back.status === 200 && back.data.week === 6, back.text);
  h.advanceHours(24 * 60); await sweepRunningMatches(h.env, h.db, h.now()); const over = h.db.sqlite.prepare('SELECT status, result FROM mp_rooms WHERE id = ?').get(id); check('al sessantesimo giorno finisce da sola, con un risultato', over.status === 'finished' && JSON.parse(over.result).seats.length === 2, JSON.stringify(over));

  // ---------- pauses of several players ----------
  const p = world('anna', 'bruno', 'carla', 'dario'), pid = await match(p, ['anna', 'bruno', 'carla', 'dario'], { game: 'partito', weeks: 26, teamSize: 2 }), before = await room(p, 'anna', pid), at = n => new Date(Date.parse(p.now()) + n * H).toISOString(), ask = (who, a, b) => p.call(who, 'POST', `${P}/${pid}/pause`, { from: at(a), to: at(b) });
  const taken = (h, room) => h.db.sqlite.prepare('SELECT pauses FROM mp_room_seats WHERE room_id = ?').all(room).reduce((n, r) => n + JSON.parse(r.pauses ?? '[]').length, 0);
  // two pauses in the whole match, whoever asks for them: the third is refused even to who never asked
  for (const who of ['anna', 'bruno']) check(`${who} può programmare la sua assenza`, (await ask(who, 10, 58)).status === 200);
  let now = await room(p, 'anna', pid); check('due pause nelle stesse ore contano una volta: ogni turno si allunga al massimo di 48 ore, la partita resta nei sessanta giorni', now.deadline === before.deadline && now.seats.every((x, i) => Date.parse(x.turnDue) - Date.parse(before.seats[i].turnDue) <= 48 * H) && taken(p, pid) === 2, JSON.stringify([now.deadline, now.seats.map(x => x.turnDue)]));
  for (const [who, a] of [['carla', 90], ['dario', 90], ['anna', 170]]) { const r = await ask(who, a, a + 48); check(`${who}: la terza pausa della partita non c’è`, r.status === 409 && r.data.code === 'pause-used' && !/sessanta|errore/i.test(r.data.error), r.text); }
  now = await room(p, 'anna', pid); check('dopo i rifiuti le pause restano due', taken(p, pid) === 2 && now.deadline === before.deadline);
  // one against one: one pause each, or both of the same player; then no more
  { const q = world('anna', 'bruno'), qid = await match(q, ['anna', 'bruno'], { game: 'partito', weeks: 26 }), when = n => new Date(Date.parse(q.now()) + n * H).toISOString(), put = (who, a, b) => q.call(who, 'POST', `${P}/${qid}/pause`, { from: when(a), to: when(b) }), first = await room(q, 'anna', qid);
    check('1 contro 1: due pause, una per giocatore', (await put('anna', 10, 40)).status === 200 && (await put('bruno', 60, 90)).status === 200); const third = await put('anna', 200, 230); check('1 contro 1: la terza è rifiutata', third.status === 409 && third.data.code === 'pause-used', third.text);
    const after = await room(q, 'anna', qid); check('1 contro 1: la fine non supera i sessanta giorni', Date.parse(after.deadline) - Date.parse(after.started) <= MATCH_DAYS * D && Date.parse(after.deadline) - Date.parse(first.deadline) <= 144 * H); }
  // three against three, the last pause asked by four people in the same instant: one gets it
  { let last = null; const six = ['anna', 'bruno', 'carla', 'dario', 'elena', 'fabio'], q = world(...six), qid = await match(q, six, { game: 'partito', weeks: 26, teamSize: 3 }), when = n => new Date(Date.parse(q.now()) + n * H).toISOString(), put = (who, a, b) => q.call(who, 'POST', `${P}/${qid}/pause`, { from: when(a), to: when(b) });
    check('3 contro 3: la prima pausa', (await put('anna', 10, 40)).status === 200); const together = await Promise.all(['bruno', 'carla', 'dario', 'elena'].map((who, i) => put(who, 60 + i, 90 + i)));
    check('3 contro 3: l’ultima pausa chiesta da quattro insieme va a uno solo', together.filter(r => r.status === 200).length === 1 && together.filter(r => r.status === 409).length === 3, together.map(r => `${r.status} ${r.text.slice(0, 90)}`).join(' / '));
    check('3 contro 3: due in tutto, anche nel database', taken(q, qid) === 2 && (last = await put('fabio', 200, 230)).data.code === 'pause-used', JSON.stringify([taken(q, qid), last?.text])); }
  // a match started with the old rule, whose end had gone past the sixtieth day
  const o = world('anna', 'bruno'), oid = await match(o, ['anna', 'bruno'], { weeks: 260 }); o.db.sqlite.prepare('UPDATE mp_rooms SET deadline_at = ? WHERE id = ?').run(new Date(Date.parse(start) + 75 * D).toISOString(), oid); o.db.sqlite.prepare('DELETE FROM mp_room_turns').run(); check('una partita già in corso senza il conto dei turni si apre', (await room(o, 'anna', oid)).status === 'running'); o.advanceHours(24 * 60 + 1); check('… e non supera comunque i sessanta giorni', (await room(o, 'anna', oid)).status === 'finished');
}

// the call of every minute, with the clock of the test
const tick = async h => { const from = Date.parse(h.now()); await tickLive(h.env, h.db, { now: () => Date.parse(h.now()), sleep: async ms => h.advanceSeconds(ms / 1000) }); const used = (Date.parse(h.now()) - from) / 1000; if (used < 60) h.advanceSeconds(60 - used); };
if (!only || only === 'live') {
  // ---------- live with nobody looking: only the call of every minute ----------
  for (const { weeks, seconds } of LENGTHS.live.slice(0, 1)) {
    const h = world('anna', 'bruno'), id = await match(h, ['anna', 'bruno'], { game: 'partito', format: 'live', weeks }), began = Date.parse(h.now()); let clock = await room(h, 'anna', id), late = 0, minutes = 0, prev = clock.clock; h.db.prepared.length = 0;
    for (; minutes < 90; minutes++) { await tick(h); const row = h.db.sqlite.prepare('SELECT status, clock, updated_at FROM mp_rooms WHERE id = ?').get(id); if (row.status !== 'running') break; const c = JSON.parse(row.clock); if (c.week !== prev.week) late = Math.max(late, Date.parse(row.updated_at) - Date.parse(prev.endsAt)); prev = c; }
    const done = h.db.sqlite.prepare('SELECT status, finished_at, result FROM mp_rooms WHERE id = ?').get(id), seats = h.db.sqlite.prepare('SELECT week, status FROM mp_room_seats WHERE room_id = ?').all(id); check(`live di ${weeks} settimane: arriva in fondo da sola`, done.status === 'finished' && seats.every(s => s.week === weeks + 1), JSON.stringify([done, seats])); check('ogni settimana si chiude al suo secondo', late < 2000, `${late} ms`); check('nel tempo previsto', (Date.parse(done.finished_at) - began) / 1000 <= weeks * seconds + 120, (Date.parse(done.finished_at) - began) / 1000);
    h.db.prepared.length = 0; await tick(h); check('senza partite live: due letture al minuto (carriere e duelli) e basta', h.db.prepared.length === 2, h.db.prepared.length);
  }
  // ---------- the debate, the pause, a service that stops ----------
  const h = world('anna', 'bruno'), id = await match(h, ['anna', 'bruno'], { game: 'partito', format: 'live', weeks: 12 }), debate = body => h.call(body.by ?? 'anna', 'POST', `${P}/${id}/debate`, body); let v = await room(h, 'anna', id);
  check('cinque risposte stanno in ogni durata live', LENGTHS.live.every(({ seconds }) => liveAnswerMs(start, new Date(Date.parse(start) + (seconds - DEBATE.askSeconds) * 1000).toISOString()) >= DEBATE.minSeconds * 1000));
  const asked = (await debate({ topic: 'lavoro' })).data.room.debates[0]; await debate({ by: 'bruno', id: asked.id, accept: true }); v = await room(h, 'anna', id); const each = (Date.parse(v.debates[0].due) - Date.parse(h.now())) / 1000; check('il tempo di ogni risposta sta nella settimana', each >= 15 && each <= 45, each);
  h.advanceSeconds(each + 1); v = await room(h, 'anna', id); check('chi non risponde non ferma il dibattito', v.debates[0].phase === 1 && v.debates[0].rounds.length === 1);
  for (const who of ['anna', 'bruno']) await close(h, who, id); v = await room(h, 'anna', id); check('la settimana si chiude e il dibattito con lei', v.clock.week === 2 && v.debates[0].status === 'concluso' && v.debates[0].rounds.length === DEBATE.rounds && v.debates[0].outcome, JSON.stringify([v.clock, v.debates[0]?.status, v.debates[0]?.rounds?.length]));
  await close(h, 'anna', id); const mine = (await h.call('anna', 'GET', `${P}/${id}/state`)).data.save; check('le conseguenze entrano davvero nella carriera', mine.game.timeline.some(x => /Dibattito/i.test(`${x.title} ${x.detail}`)) || h.db.sqlite.prepare("SELECT COUNT(*) AS n FROM mp_room_effects WHERE room_id = ? AND seat = 'A' AND used_step IS NOT NULL").get(id).n > 0, JSON.stringify(mine.game.timeline.slice(-3)));
  await close(h, 'bruno', id); v = await room(h, 'anna', id); h.advanceSeconds((Date.parse(v.clock.endsAt) - Date.parse(h.now())) / 1000 - 40); const lateAsk = await debate({ topic: 'lavoro', by: 'bruno' }); check('a fine settimana un dibattito non comincia', lateAsk.status === 409 && ['late', undefined].includes(lateAsk.data.code), lateAsk.text);
  check('la pausa allunga la settimana, una sola volta per settimana', (await h.call('anna', 'POST', `${P}/${id}/pause`, {})).status === 200 && (await h.call('bruno', 'POST', `${P}/${id}/pause`, {})).status === 409);
  const stop = await room(h, 'anna', id); h.advanceSeconds(3 * 3600); await tick(h); v = await room(h, 'anna', id); check('dopo un’interruzione la partita riprende e non viene tagliata', v.status === 'running' && v.clock.week > stop.clock.week && Date.parse(v.deadline) - Date.parse(h.now()) > (12 - v.clock.week) * 180 * 1000, JSON.stringify([v.status, v.clock, v.deadline]));
  const again = await close(h, 'bruno', id); check('chi si ricollega gioca la settimana in corso', again.status === 200 && again.data.weeks === 1, again.text);
}
if (!only || only === 'duelli') {
  // ---------- the duels: sixty days for a match without a last week, a live one that goes on by itself ----------
  const open = async (h, config) => { const c = await h.call('anna', 'POST', '/api/mp/matches', { config, player: samplePlayer('Alfa Uno') }); await h.call('bruno', 'POST', '/api/mp/join', { code: c.data.code, player: samplePlayer('Beta Due') }); for (const u of ['anna', 'bruno']) await h.call(u, 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {}); return c.data.id; };
  const get = async (h, id) => (await h.call('anna', 'GET', `/api/mp/matches/${id}`)).data.match, plan = async (h, who, id) => { const m = (await h.call(who, 'GET', `/api/mp/matches/${id}`)).data.match; return m.status === 'running' ? h.call(who, 'PUT', `/api/mp/matches/${id}/turn/confirm`, { week: m.week, decisions: { activities: [{ id: 'cittadini' }, { id: 'ascolto' }] } }) : null; };
  const h = world('anna', 'bruno'), id = await open(h, { game: 'partito', format: 'async', weeks: 0, asyncHours: 168 }), began = Date.parse(h.now()); let m = await get(h, id); check('una partita illimitata comincia', m?.status === 'running' && m.config.maxDays === MATCH_DAYS, JSON.stringify(m?.config));
  for (let i = 0; i < 12 && (await get(h, id)).status === 'running'; i++) { for (const u of ['anna', 'bruno']) await plan(h, u, id); h.advanceHours(24 * 5); await sweepRunningMatches(h.env, h.db, h.now(), () => new Date(h.now())); }
  m = await get(h, id); check('… e si chiude al sessantesimo giorno, con il bilancio', m.status === 'finished' && m.result.winner.reason === 'durata' && Date.parse(h.now()) - began <= MATCH_DAYS * D, JSON.stringify([m.status, m.result?.winner, (Date.parse(h.now()) - began) / D]));
  for (const game of ['partito', 'corsa']) { const l = world('anna', 'bruno'), live = await open(l, { game, format: 'live', liveSeconds: 60 }); const first = l.db.sqlite.prepare('SELECT week, status FROM mp_matches WHERE id = ?').get(live); for (let i = 0; i < 30; i++) await tick(l); const last = l.db.sqlite.prepare('SELECT week, status FROM mp_matches WHERE id = ?').get(live); check(`${game} live: va avanti senza richieste`, first.status === 'running' && last.status !== 'running', JSON.stringify([first, last])); }
}
for (const f of failures) console.log(`FAIL ${f}`);
console.log(`check-mp-timing${only ? ` (${only})` : ''}: ${passed} superati, ${failures.length} falliti`);
process.exit(failures.length ? 1 : 0);
