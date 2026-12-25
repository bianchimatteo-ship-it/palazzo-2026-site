// THE MULTIPLAYER CAREER, end to end on the real handler (worker-multiplayer.js, worker-mp-career.js) with an in-memory D1: rooms, start, commands, concurrency, secrecy, events, live clock, teams, pauses, debate, results.
import { createHarness } from './lib/mp-harness.mjs';
const h = createHarness({ start: '2027-01-10T08:00:00.000Z' }), people = ['anna', 'bruno', 'carla', 'dario', 'elena']; h.addUsers(...people);
let passed = 0; const failures = [];
const check = (label, ok, extra = '') => { if (ok) passed++; else failures.push(`${label}${extra ? ` — ${extra}` : ''}`); };
const P = '/api/mp/careers';
export const draftOf = (first, extra = {}) => ({ firstName: first, lastName: 'Prova', birthDate: '1980-05-05', gender: 'donna', region: 'Toscana', municipality: 'Siena', municipalityCode: '052032', provinceCode: '052', provinceName: 'Siena', provinceType: 'Provincia', previousProfession: 'Insegnante', partyMode: 'existing', partyId: 'party-registro-p1-2017-41-ir', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 }, ...extra });
const make = (user, config, more = {}) => h.call(user, 'POST', P, { config, draft: draftOf(user), ...more });
const WEEK = { name: 'advanceTurn', args: [1, { mode: 'delega', delegate: true }] };

const list = await h.call('anna', 'GET', P); check('elenco vuoto con le regole', list.status === 200 && list.data.rooms.length === 0 && list.data.rules.scenarios.length === 6, list.text.slice(0, 200));
const a = await make('anna', { game: 'carriera', weeks: 26, start: 'comunale' }); check('stanza privata con codice', a.status === 201 && /^[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(a.data?.room?.code ?? ''), a.text.slice(0, 300));
const id = a.data.room.id;
check('una stanza privata non è nell’elenco', !(await h.call('bruno', 'GET', P)).data.open.length);
check('chi non c’entra non la vede', (await h.call('bruno', 'GET', `${P}/${id}`)).status === 404);
check('senza codice non si entra', (await h.call('bruno', 'POST', `${P}/join`, { room: id, draft: draftOf('bruno') })).status === 404);
const look = await h.call('bruno', 'POST', `${P}/join`, { code: a.data.room.code, preview: true }); check('anteprima con il codice', look.status === 200 && look.data.preview?.config?.weeks === 26, look.text.slice(0, 200));
const b = await h.call('bruno', 'POST', `${P}/join`, { code: a.data.room.code, draft: draftOf('bruno', { municipality: 'Bergamo', municipalityCode: '016024', provinceCode: '016', provinceName: 'Bergamo', region: 'Lombardia' }) });
check('con tutti i posti pieni la partita comincia', b.status === 200 && b.data.room.status === 'running', b.text.slice(0, 400));
const sa = (await h.call('anna', 'GET', `${P}/${id}/state`)).data, sb = (await h.call('bruno', 'GET', `${P}/${id}/state`)).data;
check('ognuno ha la sua carriera', sa.save?.career?.id !== sb.save?.career?.id && sa.save.game.place.region === 'Toscana' && sb.save.game.place.region === 'Lombardia');
check('il segreto non esce mai', !JSON.stringify(sa).includes('secret') && !/"secret"/.test(b.text));
check('dell’avversario si vede solo la scheda pubblica', !JSON.stringify(b.data.room.seats).match(/funds|politicalCapital|inbox|diary/));
let step = sa.step;
const send = (user, commands, at, extra = {}) => h.call(user, 'POST', `${P}/${id}/commands`, { step: at, commands, ...extra });
const one = await send('anna', [{ name: 'performWeeklyActivity', args: ['ascolto'] }], step); check('un’attività si esegue', one.status === 200 && one.data.results[0].ok, one.text.slice(0, 300)); step = one.data?.step ?? step;
const twice = await send('anna', [{ name: 'performWeeklyActivity', args: ['ascolto'] }], step - 1); check('la stessa richiesta due volte non conta due volte', twice.status === 409 && twice.data.code === 'resync', twice.text.slice(0, 200));
for (const [name, args] of [['createCareer', [{}]], ['loadGame', [{}]], ['claimAdReward', ['x']], ['labApply', ['x']], ['matchEvent', [{ stats: { popularity: 99 } }]], ['constructor', []], ['__proto__', []]]) { const r = await send('anna', [{ name, args }], step); check(`«${name}» non esiste in partita`, r.status === 200 && r.data.results[0].ok === false && r.data.results[0].code === 'vietato', r.text.slice(0, 160)); }
const same = (await h.call('anna', 'GET', `${P}/${id}/state`)).data; check('i comandi vietati non lasciano traccia', same.step === step && same.print === one.data.print);
const [r1, r2] = await Promise.all([send('anna', [WEEK], step), send('anna', [WEEK], step)]); check('due settimane chieste insieme: ne passa una', [r1.status, r2.status].sort().join() === '200,409', `${r1.status} ${r2.status}`);
const week1 = r1.status === 200 ? r1 : r2; check('la settimana passa e lo stato torna intero', week1.data.weeks === 1 && Boolean(week1.data.save) && week1.data.week === 2, week1.text.slice(0, 200)); step = week1.data.step;
check('l’altro resta alla sua settimana', (await h.call('bruno', 'GET', `${P}/${id}`)).data.room.mine.week === 1);
const jump = await send('anna', [{ name: 'advanceTurn', args: [40, { mode: 'delega', delegate: true, weeks: 40 }] }], step); check('una richiesta fa passare una settimana sola', jump.data?.weeks === 1, jump.text.slice(0, 160)); step = jump.data.step;

// ---- between the two ----
const pact = await h.call('anna', 'POST', `${P}/${id}/pact`, { kind: 'agenda-comune' }); check('un accordo si propone', pact.status === 200 && pact.data.room.deals[0]?.status === 'proposto', pact.text.slice(0, 200));
check('non ci si risponde da soli', (await h.call('anna', 'POST', `${P}/${id}/answer`, { id: pact.data.room.deals[0].id, answer: 'accetta' })).status === 409);
{ const deal = pact.data.room.deals[0], say = (who, body) => h.call(who, 'POST', `${P}/${id}/answer`, { id: deal.id, ...body }), [a, b] = [deal.from, deal.to];
  check('le condizioni della proposta sono scritte', deal.terms?.weeks === 8 && deal.terms.turn === b && deal.terms.log.length === 1);
  check('una durata inventata è rifiutata dal server', (await say('bruno', { answer: 'controproposta', terms: { weeks: 99 } })).status === 422);
  check('un compenso inventato è rifiutato dal server', (await say('bruno', { answer: 'controproposta', terms: { weeks: 12, capital: 50, pays: a } })).status === 422);
  check('una controproposta uguale non passa', (await say('bruno', { answer: 'controproposta', terms: { weeks: 8 } })).status === 422);
  const counter = await say('bruno', { answer: 'controproposta', terms: { weeks: 12, guarantee: true } }); check('l’altro risponde con altre condizioni', counter.status === 200 && counter.data.room.deals[0].terms.weeks === 12 && counter.data.room.deals[0].terms.turn === a && counter.data.room.deals[0].terms.round === 2, counter.text.slice(0, 200));
  check('chi ha appena risposto non può accettare da solo', (await say('bruno', { answer: 'accetta' })).status === 409);
  check('non si accetta una proposta già cambiata', (await say('anna', { answer: 'accetta', round: 1 })).status === 409);
  const again = await say('anna', { answer: 'controproposta', terms: { weeks: 4, guarantee: true } }); check('la trattativa continua e tiene lo storico', again.status === 200 && again.data.room.deals[0].terms.log.length === 3); }
const yes = await h.call('bruno', 'POST', `${P}/${id}/answer`, { id: pact.data.room.deals[0].id, answer: 'accetta' }); check('l’altro accetta', yes.status === 200 && yes.data.room.deals[0].status === 'attivo', yes.text.slice(0, 200));
const inf = s => s.dataset.statistics.find(x => x.metric === 'influence').value;
const next = await send('anna', [WEEK], step); step = next.data.step; check('l’effetto entra alla chiusura della settimana', next.data.save.game.timeline.some(x => x.kind === 'sfida' && /agenda comune/.test(x.title)), JSON.stringify(next.data.save.game.timeline.slice(-2)));
const again = await send('anna', [WEEK], step); step = again.data.step; check('… una volta sola', again.data.save.game.timeline.filter(x => x.kind === 'sfida').length === 1);
const jab = await h.call('anna', 'POST', `${P}/${id}/jab`, { kind: 'critica' }); check('una critica pubblica', jab.status === 200, jab.text.slice(0, 200)); check('non due di fila', (await h.call('anna', 'POST', `${P}/${id}/jab`, { kind: 'critica' })).status === 409);
const duel = await h.call('anna', 'POST', `${P}/${id}/debate`, { topic: 'lavoro' }); check('un dibattito si propone', duel.status === 200, duel.text.slice(0, 200)); const did = duel.data.room.debates[0].id;
await h.call('bruno', 'POST', `${P}/${id}/debate`, { id: did, accept: true });
const { PHASES } = await import('../src/data/match-debate.js');
for (let phase = 0; phase < PHASES.length; phase++) {
  const x = await h.call('anna', 'POST', `${P}/${id}/debate`, { id: did, phase, choice: PHASES[phase].choices[0].id }); if (phase === 0) check('la scelta dell’altro resta coperta', !JSON.stringify((await h.call('bruno', 'GET', `${P}/${id}`)).data.room.debates[0]).includes(PHASES[0].choices[0].id) && x.data.room.debates[0].mine === PHASES[0].choices[0].id);
  if (phase === 2) { h.advanceHours(25); await h.call('bruno', 'GET', `${P}/${id}`); } else await h.call('bruno', 'POST', `${P}/${id}/debate`, { id: did, phase, choice: PHASES[phase].choices[1].id });
}
const ended = (await h.call('anna', 'GET', `${P}/${id}`)).data.room.debates[0]; check('il dibattito arriva alla fine, anche con una risposta mancata', ended.status === 'concluso' && ended.rounds.length === PHASES.length && ended.outcome, JSON.stringify(ended).slice(0, 300));
// ---- pauses ----
const inH = n => new Date(Date.parse(h.now()) + n * 3600000).toISOString(), before = (await h.call('anna', 'GET', `${P}/${id}`)).data.room.deadline;
check('una pausa senza preavviso no', (await h.call('anna', 'POST', `${P}/${id}/pause`, { from: inH(1), to: inH(30) })).status === 422);
const p1 = await h.call('anna', 'POST', `${P}/${id}/pause`, { from: inH(8), to: inH(32) }); check('una pausa annunciata sposta la scadenza per tutti', p1.status === 200 && Date.parse(p1.data.room.deadline) - Date.parse(before) === 24 * 3600000, p1.text.slice(0, 200));
check('una pausa troppo lunga no', (await h.call('anna', 'POST', `${P}/${id}/pause`, { from: inH(80), to: inH(300) })).status === 422);
// ---- who watches ----
const w = await h.call('carla', 'GET', `${P}/${id}/watch`); check('uno spettatore vede la partita', w.status === 200 && w.data.room.watcher && !w.data.room.mine && !w.data.room.code, w.text.slice(0, 200));
check('uno spettatore non può muovere', (await h.call('carla', 'POST', `${P}/${id}/commands`, { step: 1, commands: [WEEK] })).status === 404 && (await h.call('carla', 'GET', `${P}/${id}/state`)).status === 404 && (await h.call('carla', 'POST', `${P}/${id}/jab`, { kind: 'critica' })).status === 404);
// ---- the end ----
const play = async (user, weeks) => { let s = (await h.call(user, 'GET', `${P}/${id}/state`)).data.step, last; for (let i = 0; i < weeks; i++) { last = await send(user, [WEEK], s); if (last.status !== 200) break; s = last.data.step; } return last; };
await play('anna', 30); await play('bruno', 30);
const end = (await h.call('anna', 'GET', `${P}/${id}`)).data.room; check('finite le settimane di tutti la partita si chiude', end.status === 'finished' && end.result?.seats.length === 2, JSON.stringify(end.result));
const lad = (await h.call('anna', 'GET', `${P}/ladders?ladder=singolo:carriera:async`)).data; check('la classifica dedicata si muove', lad.rows.length === 2 && lad.trend.length === 1, JSON.stringify(lad).slice(0, 300));
check('dopo la fine non si gioca più', (await send('anna', [WEEK], 999)).status === 409);

// ---- quick meeting, live clock ----
const q1 = await h.call('anna', 'POST', `${P}/quick`, { config: { game: 'partito', format: 'live', weeks: 8 }, draft: draftOf('anna') }), q2 = await h.call('bruno', 'POST', `${P}/quick`, { config: { game: 'partito', format: 'live', weeks: 8 }, draft: draftOf('bruno') });
check('due richieste uguali si incontrano', q2.data?.matched === true && q2.data.room.id === q1.data?.room?.id && q2.data.room.status === 'running', q2.text.slice(0, 300));
const live = q2.data.room.id; let ls = (await h.call('anna', 'GET', `${P}/${live}/state`)).data;
check('la partita live comincia alla vigilia di un voto', ls.save.game.elections.some(e => e.status !== 'held' && e.windowOpensAt <= ls.save.clock.currentDate), JSON.stringify(ls.save.game.elections.slice(0, 2)).slice(0, 300));
const l1 = await h.call('anna', 'POST', `${P}/${live}/commands`, { step: ls.step, commands: [WEEK] }); check('chi ha chiuso aspetta gli altri', l1.data.weeks === 1 && l1.data.room.clock.week === 1, l1.text.slice(0, 160));
const l2 = await h.call('anna', 'POST', `${P}/${live}/commands`, { step: l1.data.step, commands: [WEEK] }); check('nessuno corre avanti da solo', l2.data?.results?.[0]?.code === 'calendario', l2.text.slice(0, 200));
h.advanceSeconds(400); const lv = (await h.call('anna', 'GET', `${P}/${live}`)).data.room; check('scaduto il tempo la settimana si chiude per tutti', lv.clock?.week === 2 && lv.seats.every(s => s.week === 2), JSON.stringify([lv.clock, lv.seats.map(s => s.week)]));
const lp = await h.call('bruno', 'POST', `${P}/${live}/pause`, {}); check('la pausa live dà due minuti a tutti', lp.status === 200 && Date.parse(lp.data.room.clock.endsAt) > Date.parse(lv.clock.endsAt) && (await h.call('bruno', 'POST', `${P}/${live}/pause`, {})).status === 409);
await h.call('bruno', 'POST', `${P}/${live}/leave`); const lf = (await h.call('anna', 'GET', `${P}/${live}`)).data.room; check('chi si ritira perde', lf.status === 'finished' && lf.result.winner === 1 && lf.result.why === 'ritiro', JSON.stringify(lf.result));

// ---- pairs, with a substitution ----
const t = await make('anna', { game: 'carriera', weeks: 26, teamSize: 2 }); for (const u of ['bruno', 'carla', 'dario']) await h.call(u, 'POST', `${P}/join`, { code: t.data.room.code, draft: draftOf(u), team: u === 'bruno' ? 1 : 2 });
const tv = (await h.call('anna', 'GET', `${P}/${t.data.room.id}`)).data.room; check('due contro due, con ruoli diversi', tv.status === 'running' && tv.seats.length === 4 && tv.seats.filter(s => s.team === 1).map(s => s.role).join() === 'guida,partito', JSON.stringify(tv.seats?.map(s => [s.seat, s.role, s.name])));
await h.call('anna', 'POST', `${P}/${tv.id}/say`, { text: 'Tu pensi al partito?' });
check('la chat resta alla squadra', (await h.call('bruno', 'GET', `${P}/${tv.id}`)).data.room.events.some(e => e.kind === 'messaggio') && !(await h.call('carla', 'GET', `${P}/${tv.id}`)).data.room.events.some(e => e.kind === 'messaggio'));
check('i link non passano', (await h.call('anna', 'POST', `${P}/${tv.id}/say`, { text: 'guarda http://esempio.it' })).status === 422);
check('non si sostituisce chi gioca', (await h.call('anna', 'POST', `${P}/${tv.id}/substitute`, { seat: 'B' })).status === 409);
h.advanceHours(50); const sub = await h.call('anna', 'POST', `${P}/${tv.id}/substitute`, { seat: 'B', name: 'elena' }); check('dopo due giorni la guida chiama un sostituto', sub.status === 200, sub.text.slice(0, 200));
const inv = (await h.call('elena', 'GET', P)).data.invites; check('il sostituto trova l’invito', inv.length === 1 && inv[0].substitute); const el = await h.call('elena', 'POST', `${P}/join`, { room: tv.id }); check('… e prende la carriera com’è', el.status === 200 && el.data.room.mine?.seat === 'B', el.text.slice(0, 200));
// ---- reactions: to everybody in the match, with the right asked to the server, and nothing of the match changes ----
{ const react = (who, code) => h.call(who, 'POST', `${P}/${tv.id}/react`, { code }), before = (await h.call('carla', 'GET', `${P}/${tv.id}`)).data.room, steps = room => JSON.stringify([room.totals, room.seats.map(s => [s.step, s.week])]);
  check('una reazione gratuita arriva agli avversari', (await react('anna', 'applauso')).status === 200 && (await h.call('carla', 'GET', `${P}/${tv.id}`)).data.room.talk.at(-1)?.code === 'applauso');
  check('una frase pronta pure', (await react('carla', 'ben-giocata')).data?.room?.talk?.at(-1)?.code === 'ben-giocata');
  check('una del pacchetto non posseduto è rifiutata', (await react('anna', 'react-trionfo')).status === 403); check('una inventata pure', (await react('anna', 'costruttore')).status === 422 && (await react('anna', 'toString')).status === 422);
  const after = (await h.call('carla', 'GET', `${P}/${tv.id}`)).data.room; check('la partita non cambia e la cronaca non le contiene', steps(after) === steps(before) && !after.events.some(e => e.kind === 'saluto')); check('l’elenco delle reazioni lo dà il server', (await h.call('anna', 'POST', `${P}/${tv.id}/reactions`)).data?.reactions?.length === 4);
  let last = 200; for (let i = 0; i < 12 && last === 200; i++) last = (await react('anna', 'applauso')).status; check('dopo dieci di fila si aspetta', last === 429, String(last)); }
// ---- alternative scenarios ----
await h.db.prepare('CREATE TABLE IF NOT EXISTS entitlements (user_id TEXT, entitlement TEXT, active INTEGER, expires_at INTEGER, state TEXT)').run();
check('uno scenario a parte chiede il suo diritto a chi apre', (await make('carla', { scenario: 'monarchia-assoluta', weeks: 26 })).status === 403);
for (const key of ['mode_monarchia', 'mode_crisi']) h.db.sqlite.prepare('INSERT INTO entitlements (user_id, entitlement, active, expires_at, state, updated_at) VALUES (?, ?, 1, NULL, NULL, ?)').run('u-carla', key, h.now());
{ const s = await make('carla', { scenario: 'monarchia-assoluta', weeks: 26 }), look = await h.call('dario', 'POST', `${P}/join`, { code: s.data.room.code, preview: true }), j = await h.call('dario', 'POST', `${P}/join`, { code: s.data.room.code, draft: draftOf('dario') });
  check('un invito o un codice non aprono una modalità chiusa', j.status === 403 && j.data.code === 'mode' && look.data.preview.locked === true, j.text.slice(0, 200)); check('l’elenco dice quali modalità si hanno', JSON.stringify([(await h.call('carla', 'GET', P)).data.modes, (await h.call('dario', 'GET', P)).data.modes]) === '[{"monarchia":true,"crisi":true},{"monarchia":false,"crisi":false}]'); await h.call('carla', 'POST', `${P}/${s.data.room.id}/leave`); }
for (const key of ['mode_monarchia', 'mode_crisi']) h.db.sqlite.prepare('INSERT INTO entitlements (user_id, entitlement, active, expires_at, state, updated_at) VALUES (?, ?, 1, NULL, NULL, ?)').run('u-dario', key, h.now());
for (const scenario of ['monarchia-costituzionale', 'monarchia-assoluta', 'dittatura', 'regime-autoritario', 'crisi-di-regime']) { const s = await make('carla', { scenario, weeks: 26 }, { visibility: 'private' }), j = await h.call('dario', 'POST', `${P}/join`, { code: s.data?.room?.code, draft: draftOf('dario') }); check(`${scenario}: si comincia`, j.data?.room?.status === 'running' && j.data.room.ladder.includes(scenario), j.text.slice(0, 200)); if (j.data?.room) { const x = (await h.call('dario', 'GET', `${P}/${j.data.room.id}/state`)).data, r = await h.call('dario', 'POST', `${P}/${j.data.room.id}/commands`, { step: x.step, commands: [WEEK, WEEK, WEEK] }); check(`${scenario}: tre settimane`, r.data?.weeks === 3 && r.data.save.regime, r.text.slice(0, 200)); await h.call('dario', 'POST', `${P}/${j.data.room.id}/leave`); } }
check('la Corsa non si gioca in dittatura', (await make('carla', { game: 'corsa', scenario: 'dittatura' })).status === 422);
const cb = await make('elena', { game: 'partito', weeks: 26 }, { computer: true }); check('contro il computer si comincia subito, senza classifica', cb.data?.room?.status === 'running' && cb.data.room.config.ranked === false && cb.data.room.seats[1].auto, cb.text.slice(0, 300));
if (cb.data?.room) { let s = (await h.call('elena', 'GET', `${P}/${cb.data.room.id}/state`)).data.step; for (let i = 0; i < 4; i++) s = (await h.call('elena', 'POST', `${P}/${cb.data.room.id}/commands`, { step: s, commands: [WEEK] })).data.step; const v = (await h.call('elena', 'GET', `${P}/${cb.data.room.id}`)).data.room; check('… e il computer tiene il passo', v.seats[1].week === 5, JSON.stringify(v.seats.map(x => x.week))); }
for (const f of failures) console.log(`FAIL ${f}`);
console.log(`check-mp-career-server: ${passed} superati, ${failures.length} falliti`);
process.exit(failures.length ? 1 : 0);
