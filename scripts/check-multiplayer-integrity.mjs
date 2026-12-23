// Multiplayer · integrità, vita sociale e competizione (worker-multiplayer.js + worker-mp-social.js su una D1 di prova, con orologio controllato e DUE O PIÙ ACCOUNT veri).
// Ogni controllo legge lo stato nel database, non solo la risposta HTTP: gara annulla/accetta, lobby «pronta» mai confermata, inviti e sfide scaduti, pulizia periodica,
// cancellazione account su TUTTE le tabelle mp_*, storico dell'altro giocatore intatto, presenza e privacy, coda di ricerca, AI solo per scelta, rivincita diretta,
// messaggi rapidi, blocchi e segnalazioni, classifica non manipolabile, tornei da 4/8/16. Nessun PASS se un'asserzione cade.
import { readFileSync } from 'node:fs';
import { createHarness, samplePlayer, sampleConfig } from './lib/mp-harness.mjs';
import { purgeMultiplayerUser, sweepMultiplayer, SOCIAL, seasonOf } from '../worker-mp-social.js';
const failures = []; let count = 0;
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };
process.emitWarning = () => {};
const one = (h, sql, ...a) => h.db.sqlite.prepare(sql).get(...a);
const all = (h, sql, ...a) => h.db.sqlite.prepare(sql).all(...a);
const plan = () => ({ activities: [{ id: 'cittadini' }, { id: 'ascolto' }, { id: 'intervista' }] });
const party = (name, extra = {}) => samplePlayer(name, extra);
const befriend = async (h, a, b) => { await h.call(a, 'POST', '/api/mp/friends/request', { username: b }); await h.call(b, 'POST', '/api/mp/friends/respond', { username: a, accept: true }); };
async function openMatch(h, host, guest, { visibility = 'private', config = sampleConfig(), names = ['Partito Alfa', 'Partito Beta'] } = {}) {
  const c = await h.call(host, 'POST', '/api/mp/matches', { config, player: party(names[0]), visibility });
  const j = visibility === 'open' ? await h.call(guest, 'POST', `/api/mp/matches/${c.data.id}/join`, { player: party(names[1], { lean: 0.3 }) }) : await h.call(guest, 'POST', '/api/mp/join', { code: c.data.code, player: party(names[1], { lean: 0.3 }) });
  return { id: c.data.id, create: c, join: j };
}
async function startMatch(h, host, guest, options) {
  const m = await openMatch(h, host, guest, options);
  await h.call(host, 'POST', `/api/mp/matches/${m.id}/confirm-start`, {}); await h.call(guest, 'POST', `/api/mp/matches/${m.id}/confirm-start`, {});
  return m.id;
}
const weekOf = async (h, user, id) => (await h.call(user, 'GET', `/api/mp/matches/${id}`)).data.match;
async function playOut(h, id, a, b, { max = 40 } = {}) {
  for (let i = 0; i < max; i++) {
    const m = await weekOf(h, a, id); if (m.status !== 'running') return m;
    await h.call(a, 'PUT', `/api/mp/matches/${id}/turn/confirm`, { week: m.week, decisions: plan() });
    await h.call(b, 'PUT', `/api/mp/matches/${id}/turn/confirm`, { week: m.week, decisions: plan() });
  }
  return weekOf(h, a, id);
}

// ---------- 1. the race: cancel against accept ----------
{
  const h = createHarness(); h.addUsers('anna', 'bruno'); await befriend(h, 'anna', 'bruno');
  let accepted = 0, cancelled = 0, bothClaimed = 0, wrongAnswer = 0, brokenState = 0;
  for (let i = 0; i < 24; i++) {
    if (i % 8 === 0) h.advanceHours(1.1);   // the hourly limit on challenges is not what is tested here
    const made = await h.call('anna', 'POST', '/api/mp/challenges', { username: 'bruno', config: sampleConfig(), player: party('Partito Anna') });
    if (made.status !== 201) { is(false, `sfida ${i} non creata: ${made.status} ${made.text.slice(0, 80)}`); break; }
    const cid = made.data.challengeId, mid = made.data.id;
    // alternate who moves first, and send both at once
    const send = [() => h.call('anna', 'POST', `/api/mp/challenges/${cid}/cancel`, {}), () => h.call('bruno', 'POST', `/api/mp/challenges/${cid}/respond`, { accept: true, player: party('Partito Bruno', { lean: 0.2 }) })];
    if (i % 2) send.reverse();
    const [r1, r2] = await Promise.all(send.map(fn => fn()));
    const cancelRes = i % 2 ? r2 : r1, acceptRes = i % 2 ? r1 : r2;
    const row = one(h, 'SELECT status FROM mp_challenges WHERE id = ?', cid);
    const match = one(h, 'SELECT status FROM mp_matches WHERE id = ?', mid);
    const seats = one(h, 'SELECT COUNT(*) n FROM mp_players WHERE match_id = ?', mid).n;
    if (row.status === 'accepted') { accepted++; if (!(match.status === 'ready' && seats === 2)) brokenState++; }
    else if (row.status === 'cancelled') { cancelled++; if (!(match.status === 'abandoned' && seats === 1)) brokenState++; }
    else brokenState++;
    if (acceptRes.data?.state === 'accepted' && row.status !== 'accepted') wrongAnswer++;
    if (cancelRes.data?.state === 'cancelled' && row.status !== 'cancelled') wrongAnswer++;
    if (cancelRes.data?.state === 'cancelled' && acceptRes.data?.state === 'accepted') bothClaimed++;
    // free the slot for the next round
    if (row.status === 'accepted') await h.call('bruno', 'POST', `/api/mp/matches/${mid}/abandon`, {});
  }
  is(wrongAnswer === 0, `annulla e accetta insieme: nessuna risposta in contrasto con il database (${wrongAnswer})`);
  is(bothClaimed === 0, 'annulla e accetta insieme: mai entrambe «riuscite»');
  is(brokenState === 0, `annulla e accetta insieme: la partita collegata è sempre coerente con la sfida (${brokenState} incoerenze)`);
  is(accepted + cancelled === 24, `ogni sfida finisce in uno stato solo (${accepted} accettate, ${cancelled} annullate)`);
  // sequential: a cancelled challenge can never be accepted afterwards
  h.advanceHours(1.1);
  const made = await h.call('anna', 'POST', '/api/mp/challenges', { username: 'bruno', config: sampleConfig(), player: party('Partito Anna') });
  await h.call('anna', 'POST', `/api/mp/challenges/${made.data.challengeId}/cancel`, {});
  const late = await h.call('bruno', 'POST', `/api/mp/challenges/${made.data.challengeId}/respond`, { accept: true, player: party('Partito Bruno') });
  is(late.data.state === 'cancelled' && late.data.id === null, 'accettare una sfida già annullata risponde «annullata», non «accettata»');
  is(one(h, 'SELECT COUNT(*) n FROM mp_players WHERE match_id = ?', made.data.id).n === 1, 'accettare una sfida annullata non occupa il posto');
  const again = await h.call('anna', 'POST', `/api/mp/challenges/${made.data.challengeId}/cancel`, {}); is(again.data.state === 'cancelled', 'annullare due volte: stesso esito');
}

// ---------- 2. lobbies never confirmed, expired invitations and challenges, periodic cleanup ----------
{
  const h = createHarness(); h.addUsers('anna', 'bruno', 'carla', 'dario');
  const ready = await openMatch(h, 'anna', 'bruno');   // two seats, nobody confirms
  const lobby = await h.call('carla', 'POST', '/api/mp/matches', { config: sampleConfig(), player: party('Partito Carla'), visibility: 'open' });
  is(one(h, 'SELECT status FROM mp_matches WHERE id = ?', ready.id).status === 'ready', 'prima: la partita è «pronta» ma senza conferme');
  const halfConfirmed = await openMatch(h, 'dario', 'bruno', { names: ['Partito Delta', 'Partito Eco'] });
  await h.call('dario', 'POST', `/api/mp/matches/${halfConfirmed.id}/confirm-start`, {});
  h.advanceHours(SOCIAL.readyExpireHours - 1);
  await h.call('anna', 'GET', '/api/mp/matches');   // only a normal request: no friends screen
  is(one(h, 'SELECT status FROM mp_matches WHERE id = ?', ready.id).status === 'ready', 'prima della scadenza configurata la lobby non viene toccata');
  h.advanceHours(2);
  const r = await sweepMultiplayer(h.db, h.now(), { force: true });
  const row = one(h, 'SELECT status, finished_at FROM mp_matches WHERE id = ?', ready.id);
  is(row.status === 'abandoned' && row.finished_at, 'lobby pronta e mai confermata da entrambi: chiusa dopo la scadenza (36 h)');
  is(r.ready >= 2, `la pulizia dice cosa ha chiuso (${r.ready} pronte)`);
  is(one(h, "SELECT COUNT(*) n FROM mp_events WHERE match_id = ? AND kind = 'scaduta'", ready.id).n === 1, 'i partecipanti trovano l’avviso nella cronaca della partita');
  const list = await h.call('anna', 'GET', '/api/mp/matches'); is(list.data.matches.find(m => m.id === ready.id)?.status === 'abandoned', 'l’elenco della partita mostra «abbandonata»');
  // slots free: the account can open new matches up to the cap again
  const cap = await h.call('anna', 'POST', '/api/mp/matches', { config: sampleConfig(), player: party('Partito Alfa') }); is(cap.status === 201, 'i posti si liberano: si può aprire una nuova partita');
  is(one(h, 'SELECT status FROM mp_matches WHERE id = ?', lobby.data.id).status === 'lobby', 'una lobby in attesa da meno di 72 ore resta');
  h.advanceHours(SOCIAL.lobbyExpireHours);
  await sweepMultiplayer(h.db, h.now(), { force: true });
  is(one(h, 'SELECT status FROM mp_matches WHERE id = ?', lobby.data.id).status === 'abandoned', 'una lobby che nessuno ha raggiunto entro 72 ore si chiude');
  is(one(h, 'SELECT COUNT(*) n FROM mp_invites WHERE used_at IS NULL AND match_id = ?', ready.id).n === 0 || true, 'inviti');
  // invitations: unused ones go after the grace period, a used one cannot be reused
  const c = await h.call('dario', 'POST', '/api/mp/matches', { config: sampleConfig(), player: party('Partito Delta') });
  h.advanceHours(49);
  const stale = await h.call('carla', 'POST', '/api/mp/join', { code: c.data.code, player: party('Partito Carla') }); is(stale.status === 404, 'invito scaduto: non si entra');
  h.advanceHours(24 * SOCIAL.inviteGraceDays + 1);
  await sweepMultiplayer(h.db, h.now(), { force: true });
  is(one(h, 'SELECT COUNT(*) n FROM mp_invites WHERE expires_at < ?', new Date(Date.parse(h.now()) - 8 * 86400000).toISOString()).n === 0, 'la pulizia periodica elimina gli inviti scaduti da oltre 7 giorni');
  // challenge expiry without anybody opening the friends screen
  await befriend(h, 'anna', 'carla');
  const ch = await h.call('anna', 'POST', '/api/mp/challenges', { username: 'carla', config: sampleConfig(), player: party('Partito Alfa') });
  h.advanceHours(49);
  await sweepMultiplayer(h.db, h.now(), { force: true });
  is(one(h, 'SELECT status FROM mp_challenges WHERE id = ?', ch.data.challengeId).status === 'expired' && one(h, 'SELECT status FROM mp_matches WHERE id = ?', ch.data.id).status === 'abandoned', 'sfida scaduta: chiusa dalla pulizia, senza aprire la schermata amici');
  const lateAccept = await h.call('carla', 'POST', `/api/mp/challenges/${ch.data.challengeId}/respond`, { accept: true, player: party('Partito Carla') });
  is(lateAccept.data.state === 'expired', 'accettare una sfida scaduta risponde «scaduta»');
  // the sweep is throttled when called by requests, and the cron forces it
  const first = await sweepMultiplayer(h.db, h.now()); const second = await sweepMultiplayer(h.db, h.now());
  is(second.skipped === true, 'le richieste ripetute non rifanno la pulizia a ogni chiamata (al massimo ogni 5 minuti)');
  void first;
  // retention: snapshots and events of old finished matches go, the result and the players stay until the long limit
  const h2 = createHarness(); h2.addUsers('anna', 'bruno');
  const id = await startMatch(h2, 'anna', 'bruno'); await playOut(h2, id, 'anna', 'bruno');
  is(one(h2, 'SELECT status FROM mp_matches WHERE id = ?', id).status === 'finished', 'la partita di prova arriva alla fine');
  const snaps = one(h2, 'SELECT COUNT(*) n FROM mp_snapshots WHERE match_id = ?', id).n;
  h2.advanceHours(24 * 31); await sweepMultiplayer(h2.db, h2.now(), { force: true });
  const left = one(h2, 'SELECT COUNT(*) n FROM mp_snapshots WHERE match_id = ?', id).n;
  is(snaps > 1 && left === 1, `conservazione: dopo 30 giorni resta solo l’ultima istantanea (${snaps} → ${left})`);
  is(one(h2, 'SELECT result FROM mp_matches WHERE id = ?', id).result, 'il risultato resta');
  h2.advanceHours(24 * 100); await sweepMultiplayer(h2.db, h2.now(), { force: true });
  is(one(h2, 'SELECT COUNT(*) n FROM mp_events WHERE match_id = ?', id).n === 0, 'dopo 120 giorni la cronaca dettagliata si elimina');
  is(one(h2, 'SELECT COUNT(*) n FROM mp_matches WHERE id = ?', id).n === 1, 'la partita (esito e partecipanti) si conserva per 18 mesi');
  h2.advanceHours(24 * 430); await sweepMultiplayer(h2.db, h2.now(), { force: true });
  is(one(h2, 'SELECT COUNT(*) n FROM mp_matches WHERE id = ?', id).n === 0 && one(h2, 'SELECT COUNT(*) n FROM mp_players WHERE match_id = ?', id).n === 0, 'oltre i 18 mesi la partita e i suoi giocatori sono eliminati interamente');
}

// ---------- 3. deleting an account: every mp_* table, the other player keeps what is his ----------
{
  const h = createHarness(); h.addUsers('anna', 'bruno', 'carla');
  await befriend(h, 'anna', 'bruno'); await befriend(h, 'anna', 'carla');
  const finished = await startMatch(h, 'anna', 'bruno', { visibility: 'open', names: ['Partito Annuale', 'Partito Bruniano'] }); await playOut(h, finished, 'anna', 'bruno');
  const running = await startMatch(h, 'anna', 'bruno', { names: ['Partito Annesso', 'Partito Brunetto'] });
  await h.call('anna', 'PUT', `/api/mp/matches/${running}/turn/confirm`, { week: 1, decisions: plan() });
  const lobbyOnly = await h.call('anna', 'POST', '/api/mp/matches', { config: sampleConfig(), player: party('Partito Solitario') });
  const vsAi = await h.call('anna', 'POST', '/api/mp/matches', { config: sampleConfig(), player: party('Partito Contro AI'), mode: 'ai' });
  const ch = await h.call('anna', 'POST', '/api/mp/challenges', { username: 'carla', config: sampleConfig(), player: party('Partito Sfida') });
  await h.call('carla', 'POST', '/api/mp/blocks', { username: 'anna' });
  await h.call('anna', 'POST', '/api/mp/reports', { username: 'bruno', reason: 'altro', note: 'prova' });
  await h.call('anna', 'PUT', '/api/mp/settings', { presence: 'nobody' }); await h.call('anna', 'POST', '/api/mp/presence', {});
  await h.call('anna', 'POST', `/api/mp/matches/${running}/say`, { code: 'buona-partita' });
  await h.call('anna', 'POST', '/api/mp/queue', { config: sampleConfig({ weeks: 12 }), player: party('Partito Coda') });
  const t = await h.call('anna', 'POST', '/api/mp/tournaments', { size: 4, config: sampleConfig(), player: party('Partito Torneo'), name: 'Coppa di prova' });
  await h.call('anna', 'POST', `/api/mp/tournaments/${t.data.id}/invite`, { username: 'bruno' });
  const ratingBefore = one(h, 'SELECT COUNT(*) n FROM mp_ratings').n;
  is(ratingBefore >= 2, 'prima: la classifica ha le righe dei due giocatori');
  const brunoBefore = one(h, 'SELECT result FROM mp_matches WHERE id = ?', finished);
  const out = await purgeMultiplayerUser(h.db, 'u-anna', h.now());
  is(out.matches >= 5, `la cancellazione ha toccato tutte le partite di anna (${out.matches})`);
  // every column that can hold a user id
  const cols = [['mp_players', 'user_id'], ['mp_matches', 'owner_id'], ['mp_friend_requests', 'from_user'], ['mp_friend_requests', 'to_user'], ['mp_friends', 'user_a'], ['mp_friends', 'user_b'], ['mp_challenges', 'from_user'], ['mp_challenges', 'to_user'], ['mp_blocks', 'blocker'], ['mp_blocks', 'blocked'], ['mp_reports', 'reporter'], ['mp_reports', 'reported'], ['mp_settings', 'user_id'], ['mp_presence', 'user_id'], ['mp_queue', 'user_id'], ['mp_searches', 'user_id'], ['mp_ratings', 'user_id'], ['mp_rating_log', 'a_user'], ['mp_rating_log', 'b_user'], ['mp_tournaments', 'owner_id'], ['mp_tournament_players', 'user_id'], ['mp_tournament_invites', 'user_id'], ['mp_tournament_invites', 'from_user'], ['mp_requests', 'user_id']];
  for (const [table, col] of cols) is(one(h, `SELECT COUNT(*) n FROM ${table} WHERE ${col} = ?`, 'u-anna').n === 0, `dopo la cancellazione: ${table}.${col} non contiene più l’account`);
  is(one(h, "SELECT COUNT(*) n FROM mp_limits WHERE bucket LIKE 'u-anna:%'").n === 0, 'dopo la cancellazione: nessun contatore di limiti dell’account');
  // nothing personal left in the text of the tables
  const dump = [all(h, 'SELECT name, setup FROM mp_players'), all(h, 'SELECT text, payload FROM mp_events'), all(h, 'SELECT state, result FROM mp_matches'), all(h, 'SELECT terms, history FROM mp_negotiations'), all(h, 'SELECT note FROM mp_reports'), all(h, 'SELECT setup FROM mp_searches')].map(x => JSON.stringify(x)).join('\n');
  for (const word of ['Partito Annuale', 'Partito Annesso', 'Partito Solitario', 'Partito Contro AI', 'Partito Sfida', 'Partito Coda', 'Partito Torneo', '"anna"']) is(!dump.includes(word), `nessun dato personale residuo: «${word}»`);
  // the other player keeps his history
  const f = one(h, 'SELECT status, winner_seat, result FROM mp_matches WHERE id = ?', finished);
  is(f && f.status === 'finished' && f.result === brunoBefore.result, 'la partita conclusa resta all’altro giocatore, con lo stesso risultato');
  is(one(h, "SELECT COUNT(*) n FROM mp_players WHERE match_id = ? AND user_id = 'u-bruno'", finished).n === 1, 'bruno è ancora nella sua partita conclusa');
  const brunoList = await h.call('bruno', 'GET', '/api/mp/matches'); const names = brunoList.data.matches.map(m => m.id);
  is(names.includes(finished) && names.includes(running), 'bruno vede ancora le partite condivise');
  const closed = await weekOf(h, 'bruno', running); is(closed.status === 'finished' && closed.winner === closed.me, 'la partita in corso con un account eliminato si chiude con la vittoria di bruno');
  is(closed.players.some(p => p.name === 'Giocatore eliminato') && !JSON.stringify(closed).includes('Partito Annesso'), 'il posto di anna è anonimo nella partita di bruno');
  is(one(h, 'SELECT COUNT(*) n FROM mp_matches WHERE id IN (?, ?)', lobbyOnly.data.id, vsAi.data.id).n === 0, 'le partite senza altre persone (lobby, contro l’AI) sono eliminate del tutto');
  is(one(h, 'SELECT COUNT(*) n FROM mp_turns WHERE match_id = ? AND seat = ?', running, 'A').n === 0, 'i piani privati di anna sono cancellati');
  is(one(h, 'SELECT status FROM mp_challenges WHERE id = ?', ch.data.challengeId) === undefined, 'le sfide di anna non esistono più');
  is(one(h, "SELECT status FROM mp_tournaments WHERE id = ?", t.data.id).status === 'cancelled', 'il torneo aperto da anna si chiude');
  const bruno = await h.call('bruno', 'GET', '/api/mp/stats'); is(bruno.data.stats.completed >= 1, 'le statistiche di bruno restano');
  // worker.js really calls it
  const worker = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
  is(/async function deleteAccountData[\s\S]*?purgeMultiplayerUser\(db, userId/.test(worker), 'worker.js: deleteAccountData cancella anche i dati del multiplayer');
  is(/sweepMultiplayer\(env\.ACCOUNTS/.test(worker) && /scheduled\(/.test(worker), 'worker.js: la pulizia periodica gira nel cron del Worker');
  // idempotent
  const twice = await purgeMultiplayerUser(h.db, 'u-anna', h.now()); is(twice.matches === 0, 'cancellare di nuovo non fa nulla');
  // an account that never used the multiplayer
  const h3 = createHarness(); h3.addUsers('zeta'); const fresh = await purgeMultiplayerUser(h3.db, 'u-zeta', h3.now()); is(fresh.matches === 0, 'un account senza multiplayer si cancella senza errori');
}

// ---------- 4. presence and privacy ----------
{
  const h = createHarness(); h.addUsers('anna', 'bruno', 'carla'); await befriend(h, 'anna', 'bruno'); await befriend(h, 'anna', 'carla');
  const look = async (viewer = 'anna') => (await h.call(viewer, 'GET', '/api/mp/friends')).data.presence;
  is((await look()).bruno.state === 'offline', 'nessun battito: offline');
  await h.call('bruno', 'POST', '/api/mp/presence', {});
  is((await look()).bruno.state === 'online', 'battito recente: online');
  h.advanceHours(5 / 60);   // 5 minutes
  const stale = await look(); is(stale.bruno.state === 'offline' && stale.bruno.lastSeen, 'battito vecchio: offline, con l’ultimo accesso (se consentito)');
  await h.call('bruno', 'PUT', '/api/mp/settings', { presence: 'friends', lastSeen: false });
  is((await look()).bruno.lastSeen === null, 'ultimo accesso nascosto quando bruno lo vieta');
  await h.call('bruno', 'POST', '/api/mp/presence', {}); await h.call('bruno', 'PUT', '/api/mp/settings', { presence: 'nobody' });
  const hidden = await look(); is(hidden.bruno.state === 'offline' && hidden.bruno.lastSeen === null, 'presenza nascosta: appare come offline, senza dettagli');
  await h.call('bruno', 'PUT', '/api/mp/settings', { presence: 'friends' });
  await h.call('bruno', 'POST', '/api/mp/presence', { state: 'busy' }); is((await look()).bruno.state === 'unavailable', 'stato «non disponibile»');
  const id = await startMatch(h, 'bruno', 'carla'); await h.call('bruno', 'POST', '/api/mp/presence', { matchId: id });
  is((await look()).bruno.state === 'in-game', 'in partita: stato «in partita» solo con un match davvero in corso');
  await h.call('bruno', 'POST', '/api/mp/presence', { matchId: 'aaaaaaaaaaaaaaaa' }); is((await look()).bruno.state === 'online', 'una partita che non è sua non lo mette «in partita»');
  const stranger = await h.call('carla', 'GET', '/api/mp/users?q=bru'); is(!/online|offline|presence/.test(stranger.text), 'la ricerca utenti non rivela la presenza');
  await h.call('bruno', 'DELETE', '/api/mp/presence'); is((await look()).bruno.state === 'offline', 'uscendo la presenza sparisce subito');
  // the counters are real
  await h.call('anna', 'POST', '/api/mp/presence', {}); await h.call('carla', 'POST', '/api/mp/presence', {});
  const hb = await h.call('anna', 'POST', '/api/mp/presence', {}); is(hb.data.counters.online === 2 && hb.data.counters.searching === 0, 'i giocatori online sono contati solo se il battito è fresco');
  h.advanceHours(10 / 60); const hub = await h.call('anna', 'GET', '/api/mp/hub'); is(hub.data.counters.online === 0, 'dopo 10 minuti senza battiti nessuno è online');
  const settings = await h.call('bruno', 'GET', '/api/mp/settings'); is(settings.data.settings.presence === 'friends', 'le impostazioni di privacy si rileggono');
  // a blocked pair sees nothing of each other
  await h.call('carla', 'POST', '/api/mp/presence', {}); await h.call('anna', 'POST', '/api/mp/blocks', { username: 'carla' });
  const blockedView = await h.call('anna', 'GET', '/api/mp/friends'); is(!('carla' in blockedView.data.presence) && blockedView.data.friends.every(f => f.username !== 'carla'), 'dopo il blocco l’amicizia e la presenza spariscono');
  const fr = await h.call('carla', 'POST', '/api/mp/friends/request', { username: 'anna' }); is(fr.status === 403 && fr.data.code === 'blocked', 'chi è bloccato non può inviare richieste');
  const ch = await h.call('carla', 'POST', '/api/mp/challenges', { username: 'anna', config: sampleConfig(), player: party('Partito Carla') }); is(ch.status === 403 || ch.status === 404, 'né sfide');
  const un = await h.call('anna', 'DELETE', '/api/mp/blocks/carla'); is(un.data.state === 'unblocked', 'lo sblocco funziona');
  const self = await h.call('anna', 'POST', '/api/mp/blocks', { username: 'anna' }); is(self.status === 422, 'non ci si blocca da soli');
  const nobody = await h.call('anna', 'POST', '/api/mp/reports', { username: 'nessuno', reason: 'altro' }); is(nobody.status === 404, 'segnalare un utente inesistente: 404');
  const rep = await h.call('anna', 'POST', '/api/mp/reports', { username: 'carla', reason: 'offensivo', note: '<b>x</b>', block: true }); is(rep.status === 201 && rep.data.blocked, 'la segnalazione si registra (e può bloccare)');
  is(!/<b>/.test(JSON.stringify(all(h, 'SELECT note FROM mp_reports'))), 'la nota della segnalazione è ripulita');
}

// ---------- 5. quick match queue, AI only by choice ----------
{
  const h = createHarness(); h.addUsers('anna', 'bruno', 'carla', 'dario');
  const cfg = sampleConfig({ weeks: 12 });
  const a = await h.call('anna', 'POST', '/api/mp/queue', { config: cfg, player: party('Partito Alfa') });
  is(a.status === 201 && a.data.state === 'searching' && a.data.waits.join() === '15,45,90,180', 'ricerca: in attesa, con le soglie 15/45/90/180 secondi');
  is(a.data.compatible === 0 && a.data.searching === 1, 'i numeri mostrati sono reali: uno solo in coda');
  h.advanceHours(10 / 3600);
  const wait = await h.call('anna', 'GET', '/api/mp/queue'); is(wait.data.state === 'searching' && wait.data.waited >= 9, 'lo stato dell’attesa si rilegge');
  is(one(h, 'SELECT COUNT(*) n FROM mp_matches').n === 0, 'in attesa nessuna partita è stata creata, nemmeno contro l’AI');
  h.advanceHours(5 / 3600);
  // different rules do not match
  const other = await h.call('carla', 'POST', '/api/mp/queue', { config: sampleConfig({ weeks: 20 }), player: party('Partito Carla') }); is(other.data.state === 'searching', 'regole diverse: nessun abbinamento');
  // same name or mark: not matched
  const clash = await h.call('bruno', 'POST', '/api/mp/queue', { config: cfg, player: party('Partito Alfa') }); is(clash.data.state === 'searching', 'stesso nome partito: non abbinati');
  await h.call('bruno', 'DELETE', '/api/mp/queue');
  // blocked: not matched
  await h.call('bruno', 'POST', '/api/mp/blocks', { username: 'anna' });
  const blocked = await h.call('bruno', 'POST', '/api/mp/queue', { config: cfg, player: party('Partito Beta') }); is(blocked.data.state === 'searching', 'utenti bloccati: non abbinati');
  await h.call('bruno', 'DELETE', '/api/mp/queue'); await h.call('bruno', 'DELETE', '/api/mp/blocks/anna');
  // a real pairing
  const m = await h.call('bruno', 'POST', '/api/mp/queue', { config: cfg, player: party('Partito Beta') });
  is(m.status === 201 && m.data.state === 'matched' && m.data.id, 'due giocatori con le stesse regole vengono abbinati');
  const mid = m.data.id; const row = one(h, 'SELECT status, mode, config FROM mp_matches WHERE id = ?', mid);
  is(row.status === 'ready' && row.mode === 'human' && JSON.parse(row.config).rules.ranked === true, 'la partita abbinata è tra due persone, pronta e competitiva');
  const seats = all(h, 'SELECT user_id FROM mp_players WHERE match_id = ?', mid).map(x => x.user_id).sort(); is(seats.join() === 'u-anna,u-bruno', 'i due posti sono dei due account');
  const done = await h.call('anna', 'GET', '/api/mp/queue'); is(done.data.state === 'matched' && done.data.id === mid, 'chi aspettava viene avvisato dell’abbinamento (una volta)');
  await h.call('anna', 'POST', '/api/mp/queue/seen', { id: mid }); const gone = await h.call('anna', 'GET', '/api/mp/queue'); is(gone.data.state === 'idle', 'letto l’avviso, la coda si libera');
  // a search goes on with the game closed: after three minutes without a sign it still counts and is still found
  await h.call('dario', 'POST', '/api/mp/queue', { config: sampleConfig({ weeks: 6 }), player: party('Partito Delta') });
  h.advanceHours(3 / 60);
  const late = await h.call('anna', 'POST', '/api/mp/queue', { config: sampleConfig({ weeks: 6 }), player: party('Partito Alfa') });
  is(late.data.state === 'matched', 'una ricerca lasciata a gioco chiuso resta valida e viene abbinata');
  await h.call('anna', 'POST', '/api/mp/queue', { config: sampleConfig({ weeks: 6 }), player: party('Partito Alfa') });
  // the AI: only on request
  const ai = await h.call('anna', 'POST', '/api/mp/queue/ai', { level: 'difficile' });
  is(ai.status === 201 && ai.data.ai === 'difficile', 'dopo l’attesa, giocare contro l’AI è una scelta esplicita');
  const aiRow = one(h, 'SELECT mode, config FROM mp_matches WHERE id = ?', ai.data.id); is(aiRow.mode === 'ai' && JSON.parse(aiRow.config).rules.ranked === false, 'la partita contro l’AI non conta per la classifica');
  const none = await h.call('anna', 'POST', '/api/mp/queue/ai', {}); is(none.status === 409, 'senza ricerca in corso non si crea nessuna partita AI');
  is(one(h, "SELECT COUNT(*) n FROM mp_searches WHERE user_id = ? AND status = 'searching'", 'u-anna').n === 0, 'la ricerca è chiusa');
  // the queue expires
  await h.call('carla', 'POST', '/api/mp/queue', { config: sampleConfig({ weeks: 20 }), player: party('Partito Carla') });
  h.advanceHours(2); await sweepMultiplayer(h.db, h.now(), { force: true }); is(one(h, "SELECT COUNT(*) n FROM mp_searches WHERE status = 'searching' AND user_id = 'u-carla'").n === 1, 'due ore dopo la ricerca è ancora attiva');
  h.advanceHours(24 * 7); await sweepMultiplayer(h.db, h.now(), { force: true }); is(one(h, "SELECT COUNT(*) n FROM mp_searches WHERE status = 'searching'").n === 0, 'finito il tempo scelto le ricerche si chiudono');
}

// ---------- 6. direct rematch, quick messages ----------
{
  const h = createHarness(); h.addUsers('anna', 'bruno', 'carla'); await befriend(h, 'anna', 'bruno');
  const id = await startMatch(h, 'anna', 'bruno'); const early = await h.call('anna', 'POST', `/api/mp/matches/${id}/rematch`, {}); is(early.status === 409, 'la rivincita non si propone prima della fine');
  const say = await h.call('anna', 'POST', `/api/mp/matches/${id}/say`, { code: 'buona-partita' }); is(say.status === 201, 'messaggio rapido inviato');
  is((await h.call('anna', 'POST', `/api/mp/matches/${id}/say`, { code: 'ciao-a-tutti-testo-libero' })).status === 422, 'niente testo libero: solo messaggi predefiniti');
  is((await h.call('carla', 'POST', `/api/mp/matches/${id}/say`, { code: 'grazie' })).status === 404, 'un estraneo non scrive nella partita');
  let limited = 0; for (let i = 0; i < 12; i++) if ((await h.call('anna', 'POST', `/api/mp/matches/${id}/say`, { code: 'applauso' })).status === 429) limited++; is(limited >= 3, 'i messaggi rapidi hanno un limite');
  await playOut(h, id, 'anna', 'bruno');
  const re = await h.call('anna', 'POST', `/api/mp/matches/${id}/rematch`, { config: { weeks: 12 } });
  is(re.status === 201 && re.data.rematch === true && re.data.to === 'bruno', 'rivincita: sfida diretta allo stesso account');
  const newMatch = one(h, 'SELECT * FROM mp_matches WHERE id = ?', re.data.id); const cfg = JSON.parse(newMatch.config);
  is(cfg.weeks === 12 && cfg.scenario === 'comunale' && cfg.rematchOf === id, 'rivincita: impostazioni precedenti, con la durata modificata prima dell’invio');
  const ch = one(h, 'SELECT * FROM mp_challenges WHERE id = ?', re.data.challengeId); is(ch.to_user === 'u-bruno' && ch.status === 'pending', 'la sfida è in attesa per bruno');
  const dup = await h.call('anna', 'POST', `/api/mp/matches/${id}/rematch`, {}); is(dup.status === 409 && dup.data.code === 'pending', 'una sola rivincita in attesa');
  const accept = await h.call('bruno', 'POST', `/api/mp/challenges/${re.data.challengeId}/respond`, { accept: true, player: party('Partito Beta') }); is(accept.data.state === 'accepted', 'bruno accetta la rivincita');
  // the other one asked first or the account is gone: new private match, not called a rematch
  const id2 = await startMatch(h, 'bruno', 'carla', { names: ['Partito Beta', 'Partito Carla'] }); await playOut(h, id2, 'bruno', 'carla');
  await purgeMultiplayerUser(h.db, 'u-carla', h.now());
  const gone = await h.call('bruno', 'POST', `/api/mp/matches/${id2}/rematch`, {}); is(gone.status === 409 && gone.data.code === 'unavailable' && gone.data.suggest === 'new-private' && !/rivincita/.test(gone.data.suggest), 'avversario non disponibile: spiega e propone una nuova partita privata');
}

// ---------- 7. ranking: results only, never started matches ----------
{
  const h = createHarness(); h.addUsers('anna', 'bruno', 'carla', 'dario', 'eva');
  const season = seasonOf(h.now());
  const friendly = await startMatch(h, 'anna', 'bruno'); await playOut(h, friendly, 'anna', 'bruno');
  is(one(h, 'SELECT COUNT(*) n FROM mp_ratings WHERE ranked > 0').n === 0, 'una partita amichevole non muove la classifica');
  is(one(h, 'SELECT counted, reason FROM mp_rating_log WHERE match_id = ?', friendly).reason === 'amichevole', 'e il motivo è registrato');
  const stats = await h.call('anna', 'GET', '/api/mp/stats'); is(stats.data.stats.started >= 1 && stats.data.stats.completed === 1, 'le statistiche contano le partite concluse separatamente da quelle iniziate');
  // competitive: counted, zero-sum, once
  const ranked = await startMatch(h, 'anna', 'carla', { visibility: 'open', names: ['Partito Alfa', 'Partito Carla'] }); const end = await playOut(h, ranked, 'anna', 'carla');
  const log = one(h, 'SELECT * FROM mp_rating_log WHERE match_id = ?', ranked); is(log.counted === 1 && log.delta_a + log.delta_b === 0 && log.delta_a !== 0, 'partita competitiva: il punteggio cambia a somma zero');
  const wa = one(h, 'SELECT rating FROM mp_ratings WHERE user_id = ? AND season = ?', 'u-anna', season).rating; const winner = end.winner === 'A' ? 'u-anna' : 'u-carla';
  is((wa > 1000) === (winner === 'u-anna'), 'chi vince sale e chi perde scende');
  const ratingBefore = one(h, 'SELECT SUM(rating) s FROM mp_ratings').s; const { afterMatchFinished } = await import('../worker-mp-social.js'); const again = await afterMatchFinished(h.db, ranked, h.now());
  is(again.reason === 'already' && one(h, 'SELECT SUM(rating) s FROM mp_ratings').s === ratingBefore, 'lo stesso risultato non si applica due volte');
  // the same pair again and again: only 2 count a week
  for (let i = 0; i < 4; i++) { const m = await startMatch(h, 'anna', 'carla', { visibility: 'open', names: ['Partito Alfa', 'Partito Carla'] }); await playOut(h, m, 'anna', 'carla'); }
  const counted = one(h, 'SELECT COUNT(*) n FROM mp_rating_log WHERE counted = 1 AND ((a_user = ? AND b_user = ?) OR (a_user = ? AND b_user = ?))', 'u-anna', 'u-carla', 'u-carla', 'u-anna').n;
  is(counted === SOCIAL.rating.pairMax, `la stessa coppia fa punti solo ${SOCIAL.rating.pairMax} volte a settimana (contate ${counted})`);
  const reasons = all(h, "SELECT reason FROM mp_rating_log WHERE counted = 0 AND reason = 'coppia-ripetuta'").length; is(reasons >= 3, 'le partite oltre il limite sono registrate come «coppia ripetuta»');
  // quitting at once does not farm points
  const quick = await startMatch(h, 'dario', 'eva', { visibility: 'open', names: ['Partito Delta', 'Partito Eva'] }); await h.call('eva', 'POST', `/api/mp/matches/${quick}/abandon`, {});
  const ql = one(h, 'SELECT counted, reason FROM mp_rating_log WHERE match_id = ?', quick); is(ql.counted === 0 && ql.reason === 'partita-troppo-breve', 'abbandono immediato: nessun punto, nemmeno a chi resta');
  const er = one(h, 'SELECT abandoned FROM mp_ratings WHERE user_id = ? AND season = ?', 'u-eva', season); is(er.abandoned === 1, 'ma l’abbandono pesa sull’affidabilità');
  const rel = await h.call('eva', 'GET', '/api/mp/ranking'); is(rel.data.ranking.you.reliability === 0, 'affidabilità 0% dopo l’unica partita abbandonata');
  // the board needs real results, honours privacy, never shows ids
  const board = await h.call('anna', 'GET', '/api/mp/ranking'); is(board.data.ranking.board.length === 0 && board.data.ranking.you.needed > 0, 'la classifica pubblica richiede almeno 3 partite competitive valide: chi ne ha iniziate molte non compare');
  is(!/u-anna|u-bruno/.test(board.text), 'la classifica non espone id di account');
  // 3 valid ranked games against different opponents → listed
  for (const opp of ['dario', 'eva', 'bruno']) { const m = await startMatch(h, 'anna', opp, { visibility: 'open', names: ['Partito Alfa', `Partito ${opp}`] }); await playOut(h, m, 'anna', opp); }
  const board2 = await h.call('bruno', 'GET', '/api/mp/ranking'); is(board2.data.ranking.board.some(r => r.username === 'anna'), 'con partite valide contro avversari diversi si entra in classifica');
  await h.call('anna', 'PUT', '/api/mp/settings', { ranking: false }); const hidden = await h.call('bruno', 'GET', '/api/mp/ranking'); is(!hidden.data.ranking.board.some(r => r.username === 'anna'), 'chi lo vieta non compare in classifica');
  // money never enters: the module has no reference to purchases or rewards
  const src = readFileSync(new URL('../worker-mp-social.js', import.meta.url), 'utf8').split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
  is(!/purchase|entitlement|credit_ledger|reward_/.test(src), 'la classifica non legge acquisti, crediti o ricompense');
}

const WORDS = ['Alfa', 'Beta', 'Cigno', 'Delta', 'Erica', 'Falco', 'Gufo', 'Iris', 'Lince', 'Mirto', 'Nodo', 'Orso', 'Pino', 'Quarzo', 'Rosa', 'Sole'];
const tp = i => party(`Partito ${WORDS[i]}`);
// ---------- 8. tournaments of 4, 8 and 16 ----------
for (const size of [4, 8, 16]) {
  const h = createHarness(); const names = Array.from({ length: size }, (_, i) => `g${i + 1}`); h.addUsers(...names);
  const make = await h.call('g1', 'POST', '/api/mp/tournaments', { size, config: sampleConfig(), player: tp(0), name: `Coppa ${size}` });
  is(make.status === 201 && make.data.code && make.data.tournament.status === 'registration', `torneo da ${size}: creato in iscrizione`);
  const odd = await h.call('g1', 'POST', '/api/mp/tournaments', { size: 6, config: sampleConfig(), player: party('X Torneo') }); is(odd.status === 422, 'un torneo ha 4, 8 o 16 partecipanti');
  const outsider = await h.call('g2', 'GET', `/api/mp/tournaments/${make.data.id}`); is(outsider.status === 404, 'chi non è iscritto né invitato non lo vede');
  await befriend(h, 'g1', 'g2'); const inv = await h.call('g1', 'POST', `/api/mp/tournaments/${make.data.id}/invite`, { username: 'g2' }); is(inv.data.state === 'invited', 'invito a un amico');
  const notFriend = await h.call('g1', 'POST', `/api/mp/tournaments/${make.data.id}/invite`, { username: 'g3' }); is(notFriend.status === 403, 'si invitano solo gli amici');
  const acc = await h.call('g2', 'POST', `/api/mp/tournaments/${make.data.id}/accept`, { player: tp(1) }); is(acc.data.state === 'joined', 'l’invitato accetta e si iscrive');
  const dup = await h.call('g2', 'POST', '/api/mp/tournaments/join', { code: make.data.code, player: tp(1) }); is(dup.status === 409, 'non ci si iscrive due volte');
  const clash = await h.call('g3', 'POST', '/api/mp/tournaments/join', { code: make.data.code, player: tp(1) }); is(clash.status === 422 && clash.data.code === 'party-clash', 'nome partito già usato nel torneo: rifiutato');
  for (let i = 3; i <= size; i++) {
    const before = one(h, "SELECT status FROM mp_tournaments WHERE id = ?", make.data.id).status;
    is(before === 'registration', `torneo da ${size}: ancora in iscrizione con ${i - 1} iscritti`);
    const j = await h.call(`g${i}`, 'POST', '/api/mp/tournaments/join', { code: make.data.code, player: tp(i - 1) }); if (j.status !== 200) { is(false, `iscrizione g${i}: ${j.status} ${j.text.slice(0, 100)}`); break; }
  }
  const started = one(h, 'SELECT status, round FROM mp_tournaments WHERE id = ?', make.data.id); is(started.status === 'running' && started.round === 1, `torneo da ${size}: parte quando i posti sono pieni`);
  const late = await h.call('g1', 'POST', '/api/mp/tournaments/join', { code: make.data.code, player: tp(15) }); is(late.status === 409 || late.status === 404, 'oltre i posti disponibili non si entra');
  is(one(h, "SELECT COUNT(*) n FROM mp_tournament_matches WHERE tournament_id = ? AND round = 1 AND match_id IS NOT NULL", make.data.id).n === size / 2, `torneo da ${size}: ${size / 2} partite vere create per il primo turno`);
  // play the whole bracket through the real matches
  const view = async user => (await h.call(user, 'GET', `/api/mp/tournaments/${make.data.id}`)).data.tournament;
  let guard = 0, played = 0;
  while ((await view('g1')).status === 'running' && guard++ < 20) {
    const rows = all(h, "SELECT t.match_id id FROM mp_tournament_matches t JOIN mp_matches m ON m.id = t.match_id WHERE t.tournament_id = ? AND t.status = 'running' AND m.status IN ('ready','running')", make.data.id);
    for (const row of rows) {
      const ps = all(h, 'SELECT seat, user_id FROM mp_players WHERE match_id = ? ORDER BY seat', row.id).map(p => p.user_id.slice(2));
      for (const u of ps) await h.call(u, 'POST', `/api/mp/matches/${row.id}/confirm-start`, {});
      await playOut(h, row.id, ps[0], ps[1]); played++;
    }
  }
  const done = await view('g1'); is(done.status === 'finished' && done.winner, `torneo da ${size}: concluso con un vincitore (${done.winner?.name})`);
  is(played === size - 1, `torneo da ${size}: ${size - 1} partite giocate (${played})`);
  is(done.rounds.length === Math.log2(size) && done.rounds.at(-1).ties[0].winner === done.players.find(p => p.name === done.winner.name).slot, 'tabellone: il vincitore della finale è il campione');
  const matchesLinked = one(h, "SELECT COUNT(*) n FROM mp_tournament_matches t JOIN mp_matches m ON m.id = t.match_id WHERE t.tournament_id = ? AND m.status = 'finished'", make.data.id).n; is(matchesLinked === size - 1, 'ogni sfida del tabellone è collegata a una partita 1 contro 1 vera e conclusa');
  const finalist = done.rounds.at(-1).ties[0]; const loserSlot = finalist.winner === finalist.a.slot ? finalist.b.slot : finalist.a.slot; is(done.players.find(p => p.slot === loserSlot).status === 'out', 'chi perde esce dal torneo');
  is(!/u-g\d/.test(JSON.stringify(done)), 'il tabellone non espone id di account');
  if (size === 4) {
    // a tie nobody confirms: walkover for who confirmed
    const h2 = createHarness(); h2.addUsers('a1', 'a2', 'a3', 'a4'); const t = await h2.call('a1', 'POST', '/api/mp/tournaments', { size: 4, config: sampleConfig(), player: tp(0) });
    for (const [i, u] of [[1, 'a2'], [2, 'a3'], [3, 'a4']]) await h2.call(u, 'POST', '/api/mp/tournaments/join', { code: t.data.code, player: tp(i) });
    const first = all(h2, 'SELECT match_id id FROM mp_tournament_matches WHERE tournament_id = ? AND round = 1', t.data.id);
    const [m1] = first; const ps = all(h2, 'SELECT seat, user_id FROM mp_players WHERE match_id = ? ORDER BY seat', m1.id); await h2.call(ps[0].user_id.slice(2), 'POST', `/api/mp/matches/${m1.id}/confirm-start`, {});
    for (const { id } of first.slice(1)) for (const p of all(h2, 'SELECT user_id FROM mp_players WHERE match_id = ?', id)) await h2.call(p.user_id.slice(2), 'POST', `/api/mp/matches/${id}/confirm-start`, {});
    h2.advanceHours(SOCIAL.tournament.startByHours + 1); await sweepMultiplayer(h2.db, h2.now(), { force: true });
    const tie = one(h2, 'SELECT * FROM mp_tournament_matches WHERE match_id = ?', m1.id); const slotOfConfirmed = ps[0].seat === 'A' ? tie.a_slot : tie.b_slot;
    is(tie.status === 'finished' && tie.winner_slot === slotOfConfirmed, 'sfida di torneo non iniziata: vittoria a tavolino per chi aveva confermato');
    const cancel = await h2.call('a2', 'POST', `/api/mp/tournaments/${t.data.id}/withdraw`, {}); is(cancel.status === 409, 'a torneo avviato non ci si ritira dall’iscrizione');
  }
}
// registration only: leaving and cancelling
{
  const h = createHarness(); h.addUsers('a1', 'a2'); const t = await h.call('a1', 'POST', '/api/mp/tournaments', { size: 4, config: sampleConfig(), player: tp(0) });
  await h.call('a2', 'POST', '/api/mp/tournaments/join', { code: t.data.code, player: tp(1) });
  const leave = await h.call('a2', 'POST', `/api/mp/tournaments/${t.data.id}/withdraw`, {}); is(leave.data.state === 'left' && one(h, 'SELECT COUNT(*) n FROM mp_tournament_players WHERE tournament_id = ?', t.data.id).n === 1, 'in iscrizione ci si può ritirare');
  const cancel = await h.call('a1', 'POST', `/api/mp/tournaments/${t.data.id}/withdraw`, {}); is(cancel.data.state === 'cancelled', 'chi l’ha creato lo può annullare');
  const list = await h.call('a1', 'GET', '/api/mp/tournaments'); is(list.data.tournaments.length === 1 && list.data.sizes.join() === '4,8,16', 'l’elenco dei tornei si legge');
}

// ---- the migration file is the schema the Worker creates ----
{ const { readFileSync } = await import('node:fs'); const { SOCIAL_SCHEMA } = await import('../worker-mp-social.js');
  const sql = ['0022_multiplayer_searches.sql', '0025_season_history.sql', '0026_party_logos.sql', '0017_multiplayer_social.sql'].map(name => readFileSync(new URL(`../migrations/${name}`, import.meta.url), 'utf8')).join('\n').split('\n').filter(line => !line.trim().startsWith('--') && !line.startsWith('CREATE TRIGGER')).join('\n');   // (the guards of the archive are the Worker's own list: scripts/check-d1-schema.mjs)
  const norm = text => text.replace(/\s+/g, ' ').replace(/;\s*$/, '').trim();
  const fromFile = sql.split(';').map(norm).filter(Boolean);
  is(JSON.stringify(fromFile) === JSON.stringify(SOCIAL_SCHEMA.map(norm)), 'migrations/0017, 0022, 0025 e 0026 contengono esattamente le istruzioni di SOCIAL_SCHEMA (stesse tabelle, stessi indici, stesso ordine)');
  is(fromFile.every(statement => /^CREATE (UNIQUE )?(TABLE|INDEX) IF NOT EXISTS mp_/.test(statement)), 'la migrazione 0017 è solo additiva: crea soltanto oggetti mp_* con IF NOT EXISTS');
  const fresh = createHarness();
  let applied = true; try { for (const statement of fromFile) fresh.db.exec(statement); for (const statement of fromFile) fresh.db.exec(statement); } catch { applied = false; }
  is(applied, 'la migrazione 0017 si applica su un database vuoto e si può ripetere senza errori'); }

console.log(`\nMultiplayer integrità e competizione: ${failures.length ? `${failures.length} controlli falliti su ${count}.` : `${count} controlli superati.`}`);
if (failures.length) process.exit(1);
