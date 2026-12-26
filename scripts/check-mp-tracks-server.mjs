// Multiplayer 2.0, server side: the matches of personal tracks (worker-mp-tracks.js) through the real routes of worker-multiplayer.js, on a SQLite stand-in of D1 with a controlled clock.
// Asynchronous format, live format, the end of a match (goal, deadline, inactivity, forfeit), the rankings and the season, the erasure of an account. No PASS unless every assertion held.
import { createHarness, samplePlayer } from './lib/mp-harness.mjs';
import { normalizePlayer, stableHash } from '../duel/duel-engine.js';
import { createTrack, fieldNegotiate, stepTrack, trackEnd } from '../duel/duel-tracks.js';
import { cfgOf, playOf } from './lib/track-sim.mjs';
import { purgeMultiplayerUser, sweepMultiplayer, SOCIAL, seasonOf, awardSeasons } from '../worker-mp-social.js';
import { TRACK_SCHEMA } from '../worker-mp-tracks.js';
import { readFileSync } from 'node:fs';

const failures = []; let count = 0;
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };
const eq = (a, b, text) => is(JSON.stringify(a) === JSON.stringify(b), `${text} (atteso ${JSON.stringify(b)}, ottenuto ${JSON.stringify(a)})`);
const mk = options => { const harness = createHarness({ start: '2027-01-05T08:00:00.000Z', ...options }); harness.addUsers('anna', 'bruno', 'carla', 'dario', 'elena', 'fabio'); return harness; };
const quiet = process.emitWarning; process.emitWarning = () => {};

const plan = (extra = {}) => ({ activities: [{ id: 'cittadini' }, { id: 'ascolto' }, { id: 'intervista' }], ...extra });
const pa = () => samplePlayer('Partito Anna');
const pb = () => samplePlayer('Partito Bruno', { profile: 'comunicatore', lean: 0.3 });
const cfgPartito = (extra = {}) => ({ game: 'partito', format: 'async', scenario: 'comunale', objective: 'primo-partito', weeks: 12, asyncHours: 72, ...extra });
const cfgCorsa = (extra = {}) => ({ game: 'corsa', format: 'async', weeks: 12, asyncHours: 72, ...extra });
async function open(h, config, { a = 'anna', b = 'bruno', ranked = false, setupA = pa(), setupB = pb(), whole = false } = {}) {
  const c = await h.call(a, 'POST', '/api/mp/matches', { config, player: setupA, mode: 'human' });
  if (c.status !== 201) throw new Error(`create ${c.status} ${c.data?.error}`);
  const j = await h.call(b, 'POST', '/api/mp/join', { code: c.data.code, player: setupB });
  if (j.status !== 200) throw new Error(`join ${j.status} ${j.data?.error}`);
  if (ranked) h.db.sqlite.prepare("UPDATE mp_matches SET config = json_set(config, '$.rules', json('{\"rewards\":false,\"ranked\":true}')) WHERE id = ?").run(c.data.id);
  if (whole) h.db.sqlite.prepare("UPDATE mp_matches SET config = json_remove(config, '$.clock') WHERE id = ?").run(c.data.id);   // a match created before the clock of the week: one deadline for all of it
  return c.data.id;
}
async function start(h, id, { a = 'anna', b = 'bruno' } = {}) {
  await h.call(a, 'POST', `/api/mp/matches/${id}/confirm-start`, {});
  return h.call(b, 'POST', `/api/mp/matches/${id}/confirm-start`, {});
}
const view = async (h, user, id) => (await h.call(user, 'GET', `/api/mp/matches/${id}`)).data.match;
const confirm = (h, user, id, week, decisions = plan()) => h.call(user, 'POST', `/api/mp/matches/${id}/turn/confirm`, { week, decisions });
const track = (h, id, seat) => h.db.sqlite.prepare('SELECT * FROM mp_tracks WHERE match_id = ? AND seat = ?').get(id, seat);
const matchRow = (h, id) => h.db.sqlite.prepare('SELECT * FROM mp_matches WHERE id = ?').get(id);

// ---------- rules published ----------
{
  const h = mk();
  const rules = (await h.call('anna', 'GET', '/api/mp/rules')).data.rules;
  is(rules.v2 && rules.v2.games.length === 2 && rules.v2.formats.length === 2, 'le regole pubblicano i due giochi e i due formati');
  eq(rules.v2.corsaDurations, [12, 20], 'le regole pubblicano le durate della Corsa');
  is(rules.v2.baseline.length >= 5 && rules.v2.baseline.every(item => item.name && item.abbr && /^#[0-9a-f]{6}$/i.test(item.color)), 'le regole elencano i partiti esistenti tra cui scegliere');
  is(rules.scenarios.length === 4 && rules.durations.join() === '6,12,20', 'scenari e durate di prima versione invariati');
  const bad = await h.call('anna', 'POST', '/api/mp/matches', { config: cfgCorsa({ weeks: 6 }), player: pa(), mode: 'human' });
  is(bad.status === 422, 'la Corsa a 6 settimane è rifiutata dal server');
  const ai = await h.call('anna', 'POST', '/api/mp/matches', { config: cfgPartito(), player: pa(), mode: 'ai' });
  const aiMatch = ai.data?.id ? matchRow(h, ai.data.id) : null;
  is(ai.status === 201 && aiMatch && JSON.parse(aiMatch.config).v === 2 && JSON.parse(aiMatch.config).format === 'async' && JSON.parse(aiMatch.config).rules.ranked === false, 'l’allenamento contro l’IA è di seconda versione, ai propri tempi e non classificato');
  const oldAi = await h.call('anna', 'POST', '/api/mp/matches', { config: { scenario: 'comunale', objective: 'primo-partito', weeks: 6 }, player: pa(), mode: 'ai' });
  is(oldAi.status === 201 && JSON.parse(matchRow(h, oldAi.data.id).config).v === undefined, 'un client senza gioco né formato resta di prima versione');
}

// ---------- asynchronous Partito: independent careers ----------
{
  const h = mk();
  const id = await open(h, cfgPartito());
  const before = await view(h, 'anna', id);
  is(before.status === 'ready' && before.config.v === 2 && before.config.resolution === 'tracks', 'la partita nasce di seconda versione, pronta alla conferma');
  const started = await start(h, id);
  is(started.status === 200 && started.data.match.status === 'running', 'con le due conferme la partita comincia');
  const m = await view(h, 'anna', id);
  is(m.race.mine.status === 'running' && m.race.rival.status === 'running' && m.race.pace === 'free', 'ognuno ha il proprio percorso in corso, ritmo libero');
  const deadline = Date.parse(m.deadline) - Date.parse(h.now());
  is(deadline === 72 * 3600000, 'la scadenza è del server: 72 ore dalla partenza');
  is(track(h, id, 'A') && track(h, id, 'B') && track(h, id, 'A').state !== track(h, id, 'B').state, 'due mondi distinti nel database');
  const bTrackBefore = track(h, id, 'B');
  const stale = await confirm(h, 'anna', id, 5);
  is(stale.status === 409 && stale.data.code === 'stale-week', 'una settimana sbagliata è rifiutata (409)');
  const bad = await confirm(h, 'anna', id, 1, { activities: [{ id: 'inesistente' }] });
  is(bad.status === 422, 'un piano non valido è rifiutato (422) e non cambia nulla');
  for (let week = 1; week <= 3; week++) {
    const r = await confirm(h, 'anna', id, week);
    is(r.status === 200 && r.data.match.week === week + 1, `Anna gioca la settimana ${week} senza aspettare nessuno`);
  }
  const again = await confirm(h, 'anna', id, 3);
  is(again.status === 409, 'la stessa settimana non si gioca due volte');
  const bTrackAfter = track(h, id, 'B');
  eq([bTrackAfter.state, bTrackAfter.revision, bTrackAfter.week, bTrackAfter.history], [bTrackBefore.state, bTrackBefore.revision, bTrackBefore.week, bTrackBefore.history], 'il percorso di Bruno non cambia quando gioca Anna (nessuna sovrascrittura)');
  const bv = await view(h, 'bruno', id);
  is(bv.week === 1 && bv.race.mine.week === 0 && bv.race.rival.week === 3, 'Bruno vede il suo punto e solo i progressi pubblici di Anna (settimane giocate)');
  const bRaw = JSON.stringify(bv);
  is(!bRaw.includes('"resources"') || !JSON.stringify(bv.race.rival).includes('resources'), 'il progresso del rivale non contiene risorse');
  is(bv.race.rival.pct !== undefined && bv.race.rival.lastPlayAt, 'del rivale si vedono avanzamento e ultima attività');
  is(!('seed' in bv) || bv.seed === undefined, 'il seed non esce mentre la partita è in corso');
  // Bruno plays at his own pace
  const r1 = await confirm(h, 'bruno', id, 1, plan({ activities: [{ id: 'ascolto' }, { id: 'intervista' }] }));
  is(r1.status === 200 && r1.data.match.week === 2, 'Bruno gioca la sua prima settimana quando vuole');
  const aTrack = track(h, id, 'A');
  is(aTrack.week === 4 && aTrack.revision === 4, 'il percorso di Anna è rimasto alla sua settimana 4');
  // the draft
  const draft = await h.call('bruno', 'PUT', `/api/mp/matches/${id}/turn`, { week: 2, decisions: plan() });
  is(draft.status === 200, 'la bozza della settimana si salva');
  const history = await h.call('anna', 'GET', `/api/mp/matches/${id}/history`);
  is(history.status === 200 && history.data.tracks.me.length === 3 && history.data.tracks.rival === null, 'lo storico mostra il proprio percorso; quello del rivale solo a partita conclusa');
}

// ---------- the end: deadline, comparison, specific reason ----------
{
  const h = mk();
  const id = await open(h, cfgPartito(), { whole: true, ranked: true });
  await start(h, id);
  for (let week = 1; week <= 3; week++) await confirm(h, 'anna', id, week);
  for (let week = 1; week <= 3; week++) await confirm(h, 'bruno', id, week, plan({ activities: [{ id: 'ascolto' }, { id: 'intervista' }] }));
  const mid = await view(h, 'anna', id);
  is(mid.status === 'running', 'prima della scadenza la partita è in corso');
  h.advanceHours(73);
  const end = await view(h, 'anna', id);
  is(end.status === 'finished', 'alla scadenza il server chiude la partita (anche se nessuno ha aperto la schermata)');
  is(end.result.winner.reason === 'punti' && ['A', 'B'].includes(end.result.winner.seat), 'vince chi sta meglio alla stessa settimana, con motivo «punti»');
  is(end.result.compare.referenceWeek === 3 && end.result.compare.played.A === 3 && end.result.compare.played.B === 3, 'il confronto è alla settimana 3, comune a entrambi');
  is(end.result.tracks.A.history.length === 3 && end.result.tracks.B.history.length === 3, 'il risultato porta lo storico di entrambi i percorsi');
  is(end.seed !== undefined, 'a partita conclusa il seed è pubblico (il sorteggio si può ricalcolare)');
  const bend = await view(h, 'bruno', id);
  is(bend.winner === (end.winner === 'A' ? 'B' : 'A') && bend.result.winner.seat === bend.winner, 'ognuno vede sé stesso come A: la stessa partita è ribaltata per Bruno');
  const rating = h.db.sqlite.prepare("SELECT COUNT(*) AS n FROM mp_rating_log WHERE match_id = ?").get(id);
  is(rating.n === 1, 'il risultato entra una sola volta nel registro delle classifiche');
  const again = await view(h, 'anna', id);
  is(again.status === 'finished' && again.winner === end.winner, 'riaprire la partita non cambia l’esito');
}

// ---------- inactivity, cancelled, the weeks do not decide ----------
{
  const h = mk();
  const id = await open(h, cfgPartito({ asyncHours: 24 }), { whole: true });
  await start(h, id);
  for (let week = 1; week <= 4; week++) await confirm(h, 'anna', id, week);
  h.advanceHours(25);
  const end = await view(h, 'bruno', id);
  is(end.status === 'finished' && end.result.winner.reason === 'inattivita' && end.winner === 'B', 'l’avversario offline che non gioca nulla perde per inattività: vince chi ha giocato');
  const text = h.db.sqlite.prepare("SELECT text FROM mp_events WHERE match_id = ? AND kind = 'fine'").get(id);
  is(/non ha giocato nessuna settimana/.test(text.text), 'la cronaca dice il motivo specifico');
  const h2 = mk();
  const id2 = await open(h2, cfgPartito({ asyncHours: 24 }), { whole: true });
  await start(h2, id2);
  h2.advanceHours(25);
  const none = await view(h2, 'anna', id2);
  is(none.status === 'abandoned' && none.result.winner.reason === 'annullata' && none.winner === null, 'se nessuno ha giocato la partita è annullata, senza vincitore');
}

// ---------- the clock of every week (the rule of today) ----------
{
  const h = mk();
  const id = await open(h, cfgPartito({ asyncHours: 24 }), { ranked: true });
  await start(h, id);
  const config = JSON.parse(matchRow(h, id).config);
  is(config.clock === 'turn' && config.asyncHours === 24, 'una partita nuova ha un tempo massimo per ogni settimana');
  h.advanceHours(20); await confirm(h, 'anna', id, 1);
  let a = await view(h, 'anna', id), b = await view(h, 'bruno', id);
  is(Date.parse(a.deadline) - Date.parse(h.now()) === 24 * 3600000, 'chi chiude la settimana riparte con 24 ore piene');
  is(Date.parse(b.deadline) - Date.parse(h.now()) === 4 * 3600000 && b.week === 1, 'l’altro ha ancora il suo tempo, non quello di chi è avanti');
  is(matchRow(h, id).deadline_at === b.deadline, 'il server tiene la più vicina delle due scadenze');
  const list = (await h.call('anna', 'GET', '/api/mp/matches')).data.matches.find(item => item.id === id);
  is(list.deadline === a.deadline && list.week === 2, 'l’elenco mostra la mia settimana e il mio tempo');
  h.advanceHours(5); b = await view(h, 'bruno', id);
  is(b.status === 'running' && b.week === 2 && track(h, id, 'B').played === 1, 'tempo scaduto: la settimana si chiude da sola, una sola volta');
  is(h.db.sqlite.prepare("SELECT auto FROM mp_turns WHERE match_id = ? AND week = 1 AND seat = 'B'").get(id).auto === 'auto', 'il turno risulta automatico');
  is(b.game.me.missed === 1, 'chi ha saltato un turno lo sa prima di perdere la partita');
  await confirm(h, 'bruno', id, 2); b = await view(h, 'bruno', id);
  is(b.game.me.missed === 0, 'giocare azzera i turni saltati');
  // the extra day belongs to the week and to the player who asked for it
  a = await view(h, 'anna', id); const before = b.deadline;
  await h.call('anna', 'POST', `/api/mp/matches/${id}/extension`, { action: 'request' });
  is((await h.call('bruno', 'POST', `/api/mp/matches/${id}/extension`, { action: 'accept' })).status === 200, 'la proroga si concede');
  is(Date.parse((await view(h, 'anna', id)).deadline) - Date.parse(a.deadline) === 24 * 3600000 && (await view(h, 'bruno', id)).deadline === before, 'la proroga sposta solo l’orologio di chi l’ha chiesta');
  is((await h.call('anna', 'POST', `/api/mp/matches/${id}/extension`, { action: 'request' })).status === 409, 'una proroga a testa');
  // two weeks missed in a row: the forfeit of the rules, not before
  h.advanceHours(24.5); is((await view(h, 'anna', id)).status === 'running', 'un turno saltato non è forfait');
  for (let i = 0; i < 2; i++) { const m = await view(h, 'anna', id); await confirm(h, 'anna', id, m.week); h.advanceHours(13); }
  await confirm(h, 'anna', id, (await view(h, 'anna', id)).week);
  const end = await view(h, 'anna', id);
  is(end.status === 'finished' && end.result.winner.reason === 'forfait' && end.winner === 'A', 'due turni saltati di fila: forfait, vince chi gioca');
  // nobody plays, then nobody plays any more
  const h2 = mk(); const id2 = await open(h2, cfgPartito({ asyncHours: 24 })); await start(h2, id2);
  h2.advanceHours(25); is((await view(h2, 'anna', id2)).status === 'running', 'dopo un turno saltato da entrambi si va avanti'); h2.advanceHours(25);
  is((await view(h2, 'anna', id2)).status === 'abandoned', 'nessuno ha mai giocato: partita annullata');
  const h3 = mk(); const id3 = await open(h3, cfgPartito({ asyncHours: 24 })); await start(h3, id3);
  await confirm(h3, 'anna', id3, 1); await confirm(h3, 'bruno', id3, 1); h3.advanceHours(25); await view(h3, 'anna', id3); h3.advanceHours(25);
  const both = await view(h3, 'anna', id3);
  is(both.status === 'finished' && both.result.winner.reason === 'punti', 'se smettono entrambi decide il confronto di quanto hanno giocato');
  // what the server refuses
  const h4 = mk();
  for (const bad of [{ asyncHours: 5 }, { asyncHours: 9999 }, { weeks: 24 }, { weeks: 'infinito' }]) is((await h4.call('anna', 'POST', '/api/mp/matches', { config: cfgPartito(bad), player: pa(), mode: 'human' })).status === 422, `configurazione rifiutata: ${JSON.stringify(bad)}`);
  is((await h4.call('anna', 'POST', '/api/mp/matches', { config: cfgPartito({ format: 'live', liveSeconds: 7 }), player: pa(), mode: 'human' })).status === 422, 'un orologio live non previsto è rifiutato');
}

// ---------- the goal: the first to reach it wins at once ----------
{
  const h = mk();
  const id = await open(h, cfgPartito({ weeks: 12 }), { ranked: true });
  await start(h, id);
  // the match is rebuilt on a seed where the goal is reachable, and played with the same plans the engine would choose
  const setups = { A: JSON.parse(h.db.sqlite.prepare("SELECT setup FROM mp_players WHERE match_id = ? AND seat = 'A'").get(id).setup), B: JSON.parse(h.db.sqlite.prepare("SELECT setup FROM mp_players WHERE match_id = ? AND seat = 'B'").get(id).setup) };
  const config = JSON.parse(matchRow(h, id).config);
  let found = null;
  for (let i = 0; i < 40 && !found; i++) {
    const seed = `win-${i}`;
    let w = createTrack({ seed, config, seat: 'A', setups }); let n = 0;
    while (w.status === 'running' && n < 12) { w = fieldNegotiate(stepTrack(w, playOf('difficile', w)).world, { own: true }); n++; }
    if (trackEnd(w).state === 'reached') found = { seed, weeks: n };
  }
  is(Boolean(found), 'esiste un seed in cui il primo posto è raggiungibile con piani validi');
  h.db.sqlite.prepare('UPDATE mp_matches SET seed = ? WHERE id = ?').run(found.seed, id);
  for (const seat of ['A', 'B']) h.db.sqlite.prepare('UPDATE mp_tracks SET state = ? WHERE match_id = ? AND seat = ?').run(JSON.stringify(createTrack({ seed: found.seed, config, seat, setups })), id, seat);
  let last = null;
  for (let week = 1; week <= found.weeks; week++) {
    const m = await view(h, 'anna', id);
    const world = JSON.parse(track(h, id, 'A').state);
    last = await confirm(h, 'anna', id, m.week, playOf('difficile', world));
    if (last.status !== 200) break;
  }
  const end = await view(h, 'anna', id);
  is(end.status === 'finished' && end.winner === 'A' && end.result.winner.reason === 'obiettivo', 'il primo che raggiunge davvero l’obiettivo vince subito, prima della scadenza');
  is(end.result.winner.week === found.weeks && matchRow(h, id).deadline_at === null, 'la partita chiude alla settimana in cui l’obiettivo è raggiunto e non ha più scadenza');
  const bv = await view(h, 'bruno', id);
  is(bv.status === 'finished' && bv.winner === 'B' && bv.result.winner.seat === 'A' || bv.result.winner.reason === 'obiettivo', 'Bruno vede che l’avversario ha raggiunto l’obiettivo per primo');
  const after = await confirm(h, 'bruno', id, 1);
  is(after.status === 409, 'a partita conclusa nessun altro piano si accetta');
  const log = h.db.sqlite.prepare('SELECT counted, reason FROM mp_rating_log WHERE match_id = ?').get(id);
  is(log && log.counted === 1 && log.reason === 'valida', 'una vittoria per obiettivo in una partita classificata conta per la classifica');
  const rows = h.db.sqlite.prepare("SELECT season, rating, ranked FROM mp_ratings WHERE user_id = 'u-anna' ORDER BY season").all();
  is(rows.length === 2 && rows.some(r => r.season === 'world') && rows.some(r => /^S\d+$/.test(r.season)) && rows.every(r => r.rating > 1000 && r.ranked === 1), 'la classifica mondiale e quella di stagione si aggiornano insieme');
}

// ---------- Corsa a Palazzo Chigi ----------
{
  const h = mk();
  const id = await open(h, cfgCorsa(), { setupA: pa(), setupB: samplePlayer('Partito Totalmente Diverso', { profile: 'comunicatore', lean: -0.4, leader: { firstName: 'Bruno', lastName: 'Verdi', gender: 'uomo', avatar: { skin: 3 } } }) });
  await start(h, id);
  const a = JSON.parse(track(h, id, 'A').state), b = JSON.parse(track(h, id, 'B').state);
  is(a.config.scenario === 'nazionale' && a.config.objective === 'governo', 'la Corsa si gioca sempre sullo scenario nazionale con obiettivo Governo');
  is(a.parties.A.name === b.parties.A.name && a.parties.A.abbr === b.parties.A.abbr && stableHash(a.parties.A.res) === stableHash(b.parties.A.res), 'stesso partito e stesse condizioni iniziali per i due giocatori');
  is(a.parties.A.leader.lastName === 'Rossi' && b.parties.A.leader.lastName === 'Verdi', 'ognuno conserva il proprio leader');
  is(JSON.stringify(a.events) !== JSON.stringify(b.events), 'gli eventi dei due percorsi sono indipendenti');
  const pl = h.db.sqlite.prepare('SELECT seat, setup FROM mp_players WHERE match_id = ? ORDER BY seat').all(id);
  is(JSON.parse(pl[1].setup).party.name === 'Partito Totalmente Diverso', 'il partito scelto da Bruno resta nei dati del giocatore (si usa solo il partito del posto A per la partita)');
  const m = await view(h, 'bruno', id);
  is(m.race.game === 'corsa' && m.game.parties.A.name === 'Partito Anna', 'Bruno vede il partito comune della gara come proprio');
  const r = await confirm(h, 'anna', id, 1);
  is(r.status === 200 && r.data.match.race.mine.week === 1 && !r.data.match.winner, 'nessuna vittoria dopo una settimana: serve un Governo con la fiducia');
}

// ---------- an existing party and a place ----------
{
  const h = mk();
  const rules = (await h.call('anna', 'GET', '/api/mp/rules')).data.rules;
  const real = rules.v2.baseline[0];
  const sa = { ...pa(), party: { baselineId: real.id } };
  const c = await h.call('anna', 'POST', '/api/mp/matches', { config: cfgPartito({ place: { name: 'Bergamo', province: 'BG', region: 'Lombardia', code: '016024' } }), player: sa, mode: 'human' });
  is(c.status === 201, 'si crea una partita scegliendo un partito esistente');
  const stored = JSON.parse(matchRow(h, c.data.id).config);
  is(stored.place === null && stored.scenario === 'nazionale', 'il Comune e lo scenario inviati dal client sono ignorati: li assegna il server');
  const j = await h.call('bruno', 'POST', '/api/mp/join', { code: c.data.code, player: { ...pb(), party: { baselineId: real.id } } });
  is(j.status !== 200, 'lo stesso partito esistente non può essere scelto da entrambi in «Partito contro partito»');
  const pub = await view(h, 'anna', c.data.id);
  is(pub.players[0].party === real.name && pub.players[0].abbr === real.abbr, 'l’identità pubblica è quella reale del partito scelto');
}

// ---------- extension, abandon ----------
{
  const h = mk();
  const id = await open(h, cfgPartito());
  await start(h, id);
  const req = await h.call('anna', 'POST', `/api/mp/matches/${id}/extension`, { action: 'request' });
  is(req.status === 200 && req.data.match.extension.status === 'pending', 'una richiesta di proroga resta in attesa');
  const acc = await h.call('bruno', 'POST', `/api/mp/matches/${id}/extension`, { action: 'accept' });
  is(acc.status === 200 && Date.parse((await view(h, 'anna', id)).deadline) - Date.parse(h.now()) === 96 * 3600000, 'accettata: il tempo di chi l’ha chiesta si allunga di 24 ore');
  const twice = await h.call('anna', 'POST', `/api/mp/matches/${id}/extension`, { action: 'request' });
  is(twice.status === 409 && twice.data.code === 'used', 'la proroga si usa una volta sola per giocatore');
  const stranger = await h.call('carla', 'GET', `/api/mp/matches/${id}`);
  is(stranger.status === 404, 'un estraneo non vede la partita');
  const leave = await h.call('bruno', 'POST', `/api/mp/matches/${id}/abandon`, {});
  is(leave.status === 200 && leave.data.match.status === 'finished' && leave.data.match.winner === 'B' && leave.data.match.result.winner.seat === 'B' && leave.data.match.result.winner.reason === 'abbandono', 'chi abbandona perde, con motivo «abbandono»');
}

// ---------- idempotency under concurrency ----------
{
  const h = mk();
  const id = await open(h, cfgPartito());
  await start(h, id);
  const results = await Promise.all([confirm(h, 'anna', id, 1), confirm(h, 'anna', id, 1), confirm(h, 'anna', id, 1)]);
  eq(results.map(r => r.status).sort(), [200, 409, 409], 'tre conferme simultanee della stessa settimana: ne vale una');
  is(track(h, id, 'A').week === 2 && track(h, id, 'A').revision === 2, 'la settimana avanza una volta sola');
  const key = { 'Idempotency-Key': 'key-turn-0001' };
  const first = await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 2, decisions: plan() }, key);
  const replay = await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 2, decisions: plan() }, key);
  is(first.status === 200 && replay.status === 200 && track(h, id, 'A').week === 3, 'la stessa richiesta con la stessa chiave non si applica due volte');
}

// ---------- live format: Corsa in lockstep ----------
{
  const h = mk();
  const id = await open(h, cfgCorsa({ format: 'live', liveSeconds: 75 }));
  const mp = await view(h, 'anna', id);
  is(mp.config.pace === 'lockstep' && mp.config.weeks === 12 && mp.config.liveSeconds === 75, 'sessione live: ritmo sincrono, durata tecnica, orologio di 75 secondi');
  // presence: the session starts only when both are there
  await h.call('anna', 'POST', `/api/mp/matches/${id}/confirm-start`, {});
  h.advanceSeconds(100);
  const late = await h.call('bruno', 'POST', `/api/mp/matches/${id}/confirm-start`, {});
  is(late.status === 200 && late.data.match.status === 'ready', 'se uno dei due non è presente (nessun segnale da 75 s) la sessione live non parte');
  const ok = await h.call('anna', 'GET', `/api/mp/matches/${id}`);
  is(ok.data.match.status === 'running', 'appena entrambi sono presenti la sessione parte');
  const m1 = await view(h, 'anna', id);
  is(Date.parse(m1.deadline) - Date.parse(h.now()) === 75000, 'il turno live dura 75 secondi, deciso dal server');
  const c1 = await confirm(h, 'anna', id, 1);
  is(c1.status === 200 && c1.data.match.turn.confirmed && c1.data.match.week === 1, 'Anna conferma: attende Bruno');
  const bv = await view(h, 'bruno', id);
  is(bv.turn.opponentConfirmed === true && bv.turn.confirmed === false, 'Bruno vede che l’avversario ha confermato, senza vedere il piano');
  const c2 = await confirm(h, 'bruno', id, 1);
  is(c2.status === 200 && c2.data.match.week === 2, 'quando entrambi hanno confermato il turno si chiude subito');
  const a2 = await view(h, 'anna', id);
  is(a2.race.mine.week === 1 && a2.race.rival.week === 1 && a2.turn.confirmed === false, 'i due percorsi avanzano insieme');
  // timeout: nobody confirms → automatic turn
  h.advanceSeconds(76);
  await h.call('anna', 'GET', `/api/mp/matches/${id}`);
  const a3 = await view(h, 'anna', id);
  is(a3.race.mine.week === 2 && a3.race.rival.week === 2, 'allo scadere dell’orologio il turno si chiude da solo (turno prudente automatico)');
  // reconnection: Bruno was away for a round (automatic turn), comes back and confirms in time: the session goes on and the count of missed turns starts again
  const before = await view(h, 'bruno', id);
  await confirm(h, 'anna', id, before.week);
  const back = await confirm(h, 'bruno', id, before.week);
  is(back.status === 200 && back.data.match.status === 'running' && back.data.match.week === before.week + 1, 'chi si riconnette in tempo trova la sessione aperta e rientra nel turno');
  is(JSON.parse(track(h, id, 'B').state).parties.A.missed === 0, 'tornato in gioco, il conteggio dei turni saltati riparte da zero');
  // the other one never comes: forfeit after two missed rounds, only if declared
  let state = await view(h, 'anna', id);
  for (let i = 0; i < 4 && state.status === 'running'; i++) { await confirm(h, 'anna', id, state.week); h.advanceSeconds(76); state = await view(h, 'anna', id); }
  is(state.status === 'finished' && state.result.winner.reason === 'forfait' && state.winner === 'A', 'due turni saltati di seguito: forfait, vince chi era presente');
  const after = await confirm(h, 'anna', id, 1);
  is(after.status === 409, 'a sessione chiusa nessun altro turno si accetta');
  const open2 = h.db.sqlite.prepare("SELECT COUNT(*) AS n FROM mp_matches WHERE status = 'running'").get();
  is(open2.n === 0, 'nessuna sessione resta appesa');
}

// ---------- live: Partito (shared world, short clock) ----------
{
  const h = mk();
  const id = await open(h, cfgPartito({ format: 'live', liveSeconds: 75, scenario: 'comunale', objective: 'primo-partito' }));
  const m = await view(h, 'anna', id);
  is(m.config.pace === 'turns' && m.config.resolution === 'shared' && m.config.weeks === 12, 'Partito live: mondo condiviso, 12 settimane, turni brevi');
  await start(h, id);
  const run = await view(h, 'anna', id);
  is(run.status === 'running' && Date.parse(run.deadline) - Date.parse(h.now()) === 75000, 'il turno live ha l’orologio in secondi');
  const c1 = await confirm(h, 'anna', id, 1);
  is(c1.status === 200 && c1.data.match.week === 1, 'Anna conferma, si attende l’avversario');
  h.advanceSeconds(10);
  await h.call('anna', 'GET', `/api/mp/matches/${id}`);
  h.advanceSeconds(80);
  const absent = await view(h, 'anna', id);
  is(absent.week === 2, 'se l’avversario non dà segni di presenza da 75 s il turno si chiude subito con il turno automatico');
  const c2 = await confirm(h, 'bruno', id, 2);
  void c2;
  h.advanceSeconds(76);
  const end = await view(h, 'anna', id);
  is(end.week >= 3, 'la sessione prosegue turno dopo turno');
}

// ---------- live: the matches of before keep their weeks and their seconds; an old clock asked again becomes the nearest one ----------
{
  const h = mk(), again = await h.call('anna', 'POST', '/api/mp/matches', { config: cfgPartito({ format: 'live', liveSeconds: 60 }), player: pa(), mode: 'human' }); is(again.status === 201 && JSON.parse(matchRow(h, again.data.id).config).liveSeconds === 75, 'una rivincita con l’orologio di prima prende il più vicino');
  const h2 = mk(), id = await open(h2, cfgPartito({ format: 'live', liveSeconds: 90 })), was = JSON.parse(matchRow(h2, id).config); h2.db.sqlite.prepare('UPDATE mp_matches SET config = ? WHERE id = ?').run(JSON.stringify({ ...was, weeks: 6, liveSeconds: 60 }), id); await start(h2, id);
  let m = await view(h2, 'anna', id); is(Date.parse(m.deadline) - Date.parse(h2.now()) === 60000 && m.config.weeks === 6, 'una sessione già creata conserva 6 settimane da 60 secondi');
  for (let i = 0; i < 9 && m.status === 'running'; i++) { for (const who of ['anna', 'bruno']) await confirm(h2, who, id, m.week); m = await view(h2, 'anna', id); } is(m.status === 'finished' && m.week <= 7 && Boolean(m.result), 'e finisce alla sesta settimana, con un risultato');
}

// ---------- the queue ----------
{
  const h = mk();
  const q1 = await h.call('anna', 'POST', '/api/mp/queue', { config: cfgPartito(), player: pa() });
  const q2 = await h.call('bruno', 'POST', '/api/mp/queue', { config: cfgPartito({ format: 'live' }), player: pb() });
  is(q1.status === 201 && q2.data.state === 'searching', 'giochi o formati diversi non si incontrano in coda');
  const q3 = await h.call('carla', 'POST', '/api/mp/queue', { config: cfgPartito(), player: samplePlayer('Partito Carla', { profile: 'comunicatore' }) });
  is(q3.status === 201 && q3.data.state === 'matched', 'stesso gioco, formato e regole: l’incontro avviene');
  const created = matchRow(h, q3.data.id);
  const cfg = JSON.parse(created.config);
  is(cfg.v === 2 && cfg.game === 'partito' && cfg.rules.ranked === true && cfg.rules.rewards === false, 'la partita rapida è classificata, senza ricompense, di seconda versione');
  const ai = await h.call('bruno', 'POST', '/api/mp/queue/ai', { level: 'medio' });
  const aiCfg = ai.data?.id ? JSON.parse(matchRow(h, ai.data.id).config) : {};
  is(ai.status === 201 && aiCfg.v === 2 && aiCfg.format === 'async' && aiCfg.rules.ranked === false, 'l’IA si sceglie solo dopo l’attesa, è di seconda versione (ai propri tempi) e non classificata');
  const corsa = await h.call('dario', 'POST', '/api/mp/queue', { config: cfgCorsa(), player: samplePlayer('Partito Dario') });
  const corsa2 = await h.call('elena', 'POST', '/api/mp/queue', { config: cfgCorsa(), player: samplePlayer('Partito Dario') });
  is(corsa.status === 201 && corsa2.data.state === 'matched', 'nella Corsa lo stesso partito non è un conflitto: si parte dallo stesso');
}

// ---------- rankings, season, awards ----------
{
  const h = mk({ start: '2027-02-05T08:00:00.000Z' });
  eq([seasonOf('2026-12-27T22:58:59.999Z'), seasonOf('2026-12-27T22:59:00.000Z'), seasonOf('2027-01-27T22:58:59.999Z'), seasonOf('2027-01-27T22:59:00.000Z')], ['2026-Q4', 'S1', 'S1', 'S2'], 'la stagione comincia e finisce alle 23:59 di Roma, dopo 31 giorni');
  const winners = [];
  for (let i = 0; i < 3; i++) {
    const a = ['anna', 'carla', 'elena'][i], b = ['bruno', 'dario', 'fabio'][i];
    for (let round = 0; round < SOCIAL.rating.pairMax + 1; round++) {
      const id = await open(h, cfgPartito({ asyncHours: 24 }), { a, b, whole: true, ranked: true, setupA: samplePlayer(`Partito ${a}`), setupB: samplePlayer(`Partito ${b}`, { profile: 'comunicatore' }) });
      await start(h, id, { a, b });
      for (let week = 1; week <= 4; week++) { await confirm(h, a, id, week); await confirm(h, b, id, week, plan({ activities: [{ id: 'ascolto' }] })); }
      h.advanceHours(25);
      const end = await view(h, a, id);
      winners.push({ id, winner: end.winner, status: end.status });
    }
  }
  const logs = h.db.sqlite.prepare('SELECT counted, reason FROM mp_rating_log ORDER BY at').all();
  is(logs.filter(l => l.counted === 1).length === 6 && logs.filter(l => l.reason === 'coppia-ripetuta').length === 3, 'ogni coppia vale al massimo 2 partite in 7 giorni: la terza non conta (anti-farming)');
  const board = (await h.call('anna', 'GET', '/api/mp/ranking')).data.ranking;
  is(board.scope === 'season' && /^S\d+$/.test(board.season) && board.daysLeft > 0 && board.rules.seasonDays === 31, 'la classifica di stagione dichiara stagione, giorni rimasti e durata (31)');
  const world = (await h.call('anna', 'GET', '/api/mp/ranking?season=world')).data.ranking;
  is(world.scope === 'world' && world.season === 'world', 'la classifica mondiale è separata e permanente');
  const rows = board.board;
  is(rows.length === 0 || rows.every((row, i) => i === 0 || rows[i - 1].score >= row.score), 'la classifica è ordinata per punteggio combinato');
  is(board.you.score === board.you.rating + board.you.activity + board.you.adjustment && board.you.activity > 0 && board.you.reliability === 100, 'il punteggio combinato è rating + attività + affidabilità, componenti visibili');
  const stats = (await h.call('anna', 'GET', '/api/mp/stats')).data.stats;
  is(stats.world && stats.score && Array.isArray(stats.byGame) && Array.isArray(stats.recent) && stats.recent[0].reason, 'il profilo competitivo ha mondiale, stagione, risultati per gioco e ultime partite con il motivo');
  // awards: after the season, the first three receive a cosmetic badge, once
  h.advanceHours(24 * 70);
  const given = await awardSeasons(h.db, h.now());
  const awards = h.db.sqlite.prepare("SELECT * FROM mp_season_awards WHERE season = 'S1' ORDER BY position").all();
  is(given === awards.filter(a => a.position > 0).length && awards.length <= 11, 'a fine stagione i primi dieci ricevono un riconoscimento');
  is(awards.filter(a => a.position > 0).every(a => /^stagione-(oro|argento|bronzo|dieci)$/.test(a.badge)), 'i riconoscimenti sono solo estetici (distintivi, nessun vantaggio)');
  const second = await awardSeasons(h.db, h.now());
  is(second === 0, 'i riconoscimenti si assegnano una volta sola');
  const swept = await sweepMultiplayer(h.db, h.now(), { force: true });
  is(swept && swept.awards === 0, 'lo sweep non assegna due volte');
}

// ---------- friendly matches and short matches do not count ----------
{
  const h = mk();
  const id = await open(h, cfgPartito({ asyncHours: 24 }), { whole: true, ranked: false });
  await start(h, id);
  for (let week = 1; week <= 4; week++) { await confirm(h, 'anna', id, week); await confirm(h, 'bruno', id, week); }
  h.advanceHours(25);
  await view(h, 'anna', id);
  const log = h.db.sqlite.prepare('SELECT counted, reason FROM mp_rating_log WHERE match_id = ?').get(id);
  is(log.counted === 0 && log.reason === 'amichevole', 'una partita amichevole non conta per la classifica');
  const h2 = mk();
  const id2 = await open(h2, cfgPartito({ asyncHours: 24 }), { whole: true, ranked: true });
  await start(h2, id2);
  await confirm(h2, 'anna', id2, 1); await confirm(h2, 'bruno', id2, 1, plan({ activities: [{ id: 'ascolto' }] }));
  h2.advanceHours(25);
  await view(h2, 'anna', id2);
  const log2 = h2.db.sqlite.prepare('SELECT counted, reason FROM mp_rating_log WHERE match_id = ?').get(id2);
  is(log2.counted === 0 && log2.reason === 'partita-troppo-breve', 'un confronto a una sola settimana non conta (troppo breve)');
}

// ---------- the account erasure during a match of tracks ----------
{
  const h = mk();
  const id = await open(h, cfgPartito());
  await start(h, id);
  await confirm(h, 'anna', id, 1);
  await confirm(h, 'bruno', id, 1);
  const out = await purgeMultiplayerUser(h.db, 'u-bruno', h.now());
  is(out.closed >= 1 || out.anonymized >= 1, 'la cancellazione di un account chiude la partita in corso');
  const m = matchRow(h, id);
  is(m.status === 'finished' && m.winner_seat === 'A', 'l’altro giocatore vince per l’uscita del rivale');
  const tracks = h.db.sqlite.prepare('SELECT seat FROM mp_tracks WHERE match_id = ?').all(id);
  is(tracks.length === 1 && tracks[0].seat === 'A', 'il percorso di chi ha cancellato l’account è eliminato');
  const left = h.db.sqlite.prepare('SELECT state FROM mp_tracks WHERE match_id = ?').get(id).state;
  is(!left.includes('Partito Bruno'), 'il nome del partito eliminato non resta nel percorso dell’altro');
  const players = h.db.sqlite.prepare("SELECT user_id, name FROM mp_players WHERE match_id = ? AND seat = 'B'").get(id);
  is(players.user_id === null && players.name === 'Giocatore eliminato', 'il giocatore eliminato è anonimizzato');
}

// ---------- the migration is the schema ----------
{
  const sql = readFileSync(new URL('../migrations/0018_multiplayer_tracks.sql', import.meta.url), 'utf8').split('\n').filter(line => !line.trim().startsWith('--')).join('\n');
  const norm = text => text.replace(/\s+/g, ' ').replace(/;\s*$/, '').trim();
  const fromFile = sql.split(';').map(norm).filter(Boolean);
  is(JSON.stringify(fromFile) === JSON.stringify(TRACK_SCHEMA.map(norm)), 'migrations/0018 contiene esattamente le istruzioni di TRACK_SCHEMA');
  is(fromFile.every(statement => /^CREATE (UNIQUE )?(TABLE|INDEX) IF NOT EXISTS mp_/.test(statement)), 'la migrazione 0018 è solo additiva (oggetti mp_* con IF NOT EXISTS)');
  const fresh = mk();
  await fresh.call('anna', 'GET', '/api/mp/rules');
  let applied = true; try { for (const statement of fromFile) fresh.db.exec(statement); for (const statement of fromFile) fresh.db.exec(statement); } catch { applied = false; }
  is(applied, 'la migrazione 0018 si applica su un database con le tabelle precedenti e si può ripetere');
}

// ---------- the first version is untouched ----------
{
  const h = mk();
  const c = await h.call('anna', 'POST', '/api/mp/matches', { config: { scenario: 'comunale', objective: 'vincere-elezioni', mode: 'deadline', weeks: 6, turnHours: 24, timeout: 'forfeit' }, player: pa(), mode: 'human' });
  await h.call('bruno', 'POST', '/api/mp/join', { code: c.data.code, player: pb() });
  await start(h, c.data.id);
  const m = await view(h, 'anna', c.data.id);
  is(m.race === undefined && m.config.v === undefined && m.status === 'running', 'una partita di prima versione non ha percorsi e si gioca come prima');
  const r = await confirm(h, 'anna', c.data.id, 1);
  is(r.status === 200 && r.data.match.week === 1, 'in prima versione la settimana resta in attesa dell’altro giocatore');
  is(!h.db.sqlite.prepare('SELECT 1 FROM mp_tracks WHERE match_id = ?').get(c.data.id), 'nessun percorso viene creato per le partite di prima versione');
}

process.emitWarning = quiet;
console.log(`check-mp-tracks-server: ${count} controlli, ${failures.length} falliti`);
if (failures.length) { console.log('FAIL'); process.exit(1); }
console.log('PASS');
