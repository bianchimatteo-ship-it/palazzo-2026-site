// POLITICANDO 2026 — THE TOURNAMENTS INSIDE A CLUB (server). A bracket of real matches of two (the ones of the other tournaments, worker-mp-social.js: same tables, same matches, same results) for the members of one club only.
//   who makes and runs them   the president, the vice-presidents and the members the president has named (mp_club_organisers). Asked again at every action: who loses the office loses it at once, and the tournament stays with the others
//   who enters                 a member, once, with a party of their own; who leaves the club leaves its tournaments
//   when it begins             at its date (three people at least, or it is called off) or when an organiser starts it; with 5 people in a bracket of 8 the empty places are byes
//   how long a round lasts     48 hours to confirm the match, then the days chosen for the round: a match still open is closed on the results of the two players. Nobody showed up: nobody goes on, and who should have met them passes
// No prize of any kind. The valid matches count, like all the others, in the register (worker-mp-plays.js), with the points of a match between members.
import { newMatchConfig, normalizePlayer, partiesClash } from './duel/duel-engine.js';
import { CLUB_TOUR } from './src/data/club-rules.js';
import { longText, organisersOf, textProblem } from './worker-mp-club-life.js';
import { finishByComparison, finishWithWinner, tracksOf } from './worker-mp-tracks.js';
import { afterMatchFinished, createTieMatch, fail, isBlocked, seedOrder, SOCIAL, tournamentPlayers } from './worker-mp-social.js';

export const CLUB_TOUR_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS mp_club_tours (tour_id TEXT PRIMARY KEY, club_id TEXT NOT NULL, about TEXT NOT NULL DEFAULT '', starts_at TEXT NOT NULL, round_days INTEGER NOT NULL, closed INTEGER NOT NULL DEFAULT 0, note TEXT, by_user TEXT, created_at TEXT NOT NULL)",
  'CREATE INDEX IF NOT EXISTS mp_club_tours_club ON mp_club_tours (club_id, created_at)'
];
const rows = async statement => (await statement.all()).results ?? [];
const parse = text => { try { return JSON.parse(text); } catch { return null; } };
const changed = r => Number(r?.meta?.changes ?? 0);
const hours = (iso, h) => new Date(Date.parse(iso) + h * 3600000).toISOString();
const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const roundsOf = size => Math.log2(size);
const H = { matchRow: (db, id) => db.prepare('SELECT * FROM mp_matches WHERE id = ?').bind(id).first(), playersOf: async (db, id) => rows(db.prepare('SELECT * FROM mp_players WHERE match_id = ? ORDER BY seat').bind(id)), afterMatchFinished };
export const mayOrganise = (role, named) => ['capitano', 'vice'].includes(role) || named;
const tourRow = (db, id, club) => (/^[a-f0-9]{16}$/.test(String(id ?? '')) ? db.prepare('SELECT t.*, c.club_id, c.about, c.starts_at, c.round_days, c.closed, c.note, c.by_user FROM mp_club_tours c JOIN mp_tournaments t ON t.id = c.tour_id WHERE c.tour_id = ? AND c.club_id = ?').bind(id, club).first() : null);

// ---------- the bracket ----------
const here = (players, slot) => { const p = players.find(x => x.slot === slot); return p?.user_id && p.status !== 'withdrawn' ? p : null; };
// Closes a tie with who goes on (or nobody) and prepares the next one. Every step may be repeated: what is already written stays.
async function closeTie(db, t, round, pos, winner, at) {
  await db.prepare("UPDATE mp_tournament_matches SET winner_slot = ?, status = 'finished' WHERE tournament_id = ? AND round = ? AND pos = ? AND status <> 'finished'").bind(winner, t.id, round, pos).run();
  const tie = await db.prepare('SELECT * FROM mp_tournament_matches WHERE tournament_id = ? AND round = ? AND pos = ?').bind(t.id, round, pos).first(); winner = tie.winner_slot;
  for (const slot of [tie.a_slot, tie.b_slot]) if (slot && slot !== winner) await db.prepare("UPDATE mp_tournament_players SET status = 'out' WHERE tournament_id = ? AND slot = ? AND status = 'in'").bind(t.id, slot).run();
  if (round >= roundsOf(t.size)) { await db.prepare("UPDATE mp_tournaments SET status = 'finished', finished_at = ?, updated_at = ?, winner_slot = ? WHERE id = ? AND status = 'running'").bind(at, at, winner, t.id).run(); return; }
  const next = Math.floor(pos / 2), column = pos % 2 === 0 ? 'a_slot' : 'b_slot';
  await db.prepare(`UPDATE mp_tournament_matches SET ${column} = ? WHERE tournament_id = ? AND round = ? AND pos = ? AND status = 'waiting'`).bind(winner, t.id, round + 1, next).run();
  await openTie(db, t, round + 1, next, at);
}
// Opens a tie as soon as both the ties before it are over: two people play, one alone passes, nobody leaves the place empty.
async function openTie(db, t, round, pos, at) {
  if (round > 1) { const before = await rows(db.prepare('SELECT status FROM mp_tournament_matches WHERE tournament_id = ? AND round = ? AND pos IN (?, ?)').bind(t.id, round - 1, pos * 2, pos * 2 + 1)); if (before.length < 2 || before.some(x => x.status !== 'finished')) return; }
  const tie = await db.prepare('SELECT * FROM mp_tournament_matches WHERE tournament_id = ? AND round = ? AND pos = ?').bind(t.id, round, pos).first(); if (!tie || tie.status !== 'waiting' || tie.match_id) return;
  const players = await tournamentPlayers(db, t.id), a = here(players, tie.a_slot), b = here(players, tie.b_slot);
  if (!a || !b) return closeTie(db, t, round, pos, a?.slot ?? b?.slot ?? null, at);
  await db.prepare('UPDATE mp_tournaments SET round = MAX(round, ?), updated_at = ? WHERE id = ?').bind(round, at, t.id).run();
  // one run only opens it: the place is taken before the match is made
  if (!changed(await db.prepare("UPDATE mp_tournament_matches SET status = 'opening', start_by = ? WHERE tournament_id = ? AND round = ? AND pos = ? AND status = 'waiting'").bind(at, t.id, round, pos).run())) return;
  await createTieMatch(db, t, round, pos, tie.a_slot, tie.b_slot, at);
}
// Called at the end of every match of the bracket (worker-mp-social.js): the match says who won; without a winner by play nobody is invented.
export async function clubTieOver(db, t, tie, match, players, at) {
  if (tie.status === 'finished') return closeTie(db, t, tie.round, tie.pos, tie.winner_slot, at);
  const row = await H.matchRow(db, tie.match_id), seat = match?.winner_seat ?? row?.winner_seat ?? null, list = await tournamentPlayers(db, t.id), ok = slot => (here(list, slot) ? slot : null);
  let winner = seat ? (seat === 'A' ? tie.a_slot : tie.b_slot) : null;
  // a match played to the end and level: who entered first goes on (it is written in the rules)
  if (!seat && row?.status === 'finished' && !parse(row.result)?.walkover) winner = Math.min(tie.a_slot, tie.b_slot);
  // who won has left the club in the meantime: the other one goes on
  if (winner && !ok(winner)) winner = ok(winner === tie.a_slot ? tie.b_slot : tie.a_slot);
  if (!winner && !seat) { const left = players.filter(p => p.user_id); if (left.length === 1 && row?.status === 'abandoned') winner = ok(left[0].seat === 'A' ? tie.a_slot : tie.b_slot); }
  return closeTie(db, t, tie.round, tie.pos, winner, at);
}
export async function startClubTour(db, id, at) {
  const t = await db.prepare('SELECT * FROM mp_tournaments WHERE id = ?').bind(id).first(); if (t?.status !== 'registration') return false;
  // the places are given again from 1, so that a bracket has no holes but its byes
  const players = (await rows(db.prepare('SELECT * FROM mp_tournament_players WHERE tournament_id = ? AND user_id IS NOT NULL ORDER BY slot').bind(id))), n = players.length; if (n < CLUB_TOUR.min) return false;
  const size = 2 ** Math.ceil(Math.log2(n)), order = seedOrder(n, t.seed), firsts = size / 2, pairs = Array.from({ length: firsts }, (_, k) => [order[k], order[firsts + k] ?? null]);   // (n > size / 2: every tie has somebody, and the byes are one for each)
  const slotOf = k => (k ? players[k - 1].slot : null), ties = [];
  for (let round = 1; round <= roundsOf(size); round++) for (let pos = 0; pos < size / 2 ** round; pos++) ties.push(db.prepare("INSERT OR IGNORE INTO mp_tournament_matches (tournament_id, round, pos, match_id, a_slot, b_slot, winner_slot, status, start_by) SELECT ?, ?, ?, NULL, ?, ?, NULL, 'waiting', NULL WHERE EXISTS (SELECT 1 FROM mp_tournaments WHERE id = ? AND status = 'running' AND started_at = ?)").bind(id, round, pos, round === 1 ? slotOf(pairs[pos][0]) : null, round === 1 ? slotOf(pairs[pos][1]) : null, id, at));
  const [go] = await db.batch([db.prepare("UPDATE mp_tournaments SET status = 'running', round = 1, size = ?, started_at = ?, updated_at = ? WHERE id = ? AND status = 'registration'").bind(size, at, at, id), ...ties]); if (!changed(go)) return false;
  const now = await db.prepare('SELECT * FROM mp_tournaments WHERE id = ?').bind(id).first(); for (let pos = 0; pos < firsts; pos++) await openTie(db, now, 1, pos, at); return true;
}
async function cancelTour(db, id, note, at) {
  await db.batch([db.prepare("UPDATE mp_tournaments SET status = 'cancelled', finished_at = ?, updated_at = ? WHERE id = ? AND status IN ('registration', 'running')").bind(at, at, id), db.prepare("UPDATE mp_club_tours SET note = ?, closed = 1 WHERE tour_id = ? AND note IS NULL").bind(note, id),
    // the matches not begun are closed with it; one that is being played goes on as any other match
    db.prepare("UPDATE mp_matches SET status = 'abandoned', finished_at = ?, updated_at = ? WHERE status = 'ready' AND id IN (SELECT match_id FROM mp_tournament_matches WHERE tournament_id = ?)").bind(at, at, id)]);
}
// Out of a tournament: before it begins the place is free again; after, the other one of the tie goes on.
async function leaveTour(db, id, user, at) {
  const t = await db.prepare('SELECT * FROM mp_tournaments WHERE id = ?').bind(id).first(); if (!t) return;
  if (t.status === 'registration') { await db.prepare('DELETE FROM mp_tournament_players WHERE tournament_id = ? AND user_id = ?').bind(id, user).run(); return; }
  if (t.status !== 'running') return; const me = await db.prepare('SELECT slot FROM mp_tournament_players WHERE tournament_id = ? AND user_id = ?').bind(id, user).first(); if (!me) return;
  await db.prepare("UPDATE mp_tournament_players SET status = 'withdrawn' WHERE tournament_id = ? AND slot = ? AND status = 'in'").bind(id, me.slot).run();
  for (const tie of await rows(db.prepare("SELECT * FROM mp_tournament_matches WHERE tournament_id = ? AND status = 'running' AND (a_slot = ? OR b_slot = ?)").bind(id, me.slot, me.slot))) {
    await db.prepare("UPDATE mp_matches SET status = 'abandoned', finished_at = ?, updated_at = ? WHERE id = ? AND status = 'ready'").bind(at, at, tie.match_id).run();
    const other = tie.a_slot === me.slot ? tie.b_slot : tie.a_slot; await closeTie(db, t, tie.round, tie.pos, here(await tournamentPlayers(db, id), other) ? other : null, at);
  }
}
export async function leaveClubTours(db, club, user, at) { for (const row of await rows(db.prepare("SELECT c.tour_id AS id FROM mp_club_tours c JOIN mp_tournaments t ON t.id = c.tour_id JOIN mp_tournament_players p ON p.tournament_id = t.id AND p.user_id = ? WHERE c.club_id = ? AND t.status IN ('registration', 'running')").bind(user, club))) await leaveTour(db, row.id, user, at); }
export async function cancelClubTours(db, club, at) { for (const row of await rows(db.prepare("SELECT c.tour_id AS id FROM mp_club_tours c JOIN mp_tournaments t ON t.id = c.tour_id WHERE c.club_id = ? AND t.status IN ('registration', 'running')").bind(club))) await cancelTour(db, row.id, 'club-sciolto', at); }

// What the clock decides: the tournaments whose date has come, the rounds that have lasted long enough, a step left half way.
export async function sweepClubTours(db, at, club = null) {
  let done = 0; const mine = club ? ' AND c.club_id = ?' : '', args = club ? [club] : [];
  for (const row of await rows(db.prepare(`SELECT c.tour_id AS id FROM mp_club_tours c JOIN mp_tournaments t ON t.id = c.tour_id WHERE t.status = 'registration' AND c.starts_at <= ?${mine} LIMIT 20`).bind(at, ...args))) { if (!await startClubTour(db, row.id, at)) await cancelTour(db, row.id, 'pochi-iscritti', at); done++; }
  for (const tie of await rows(db.prepare(`SELECT x.*, c.round_days FROM mp_tournament_matches x JOIN mp_club_tours c ON c.tour_id = x.tournament_id JOIN mp_tournaments t ON t.id = x.tournament_id WHERE t.status = 'running' AND x.status IN ('running', 'waiting', 'opening') AND (x.status <> 'running' OR x.start_by <= ?)${mine} ORDER BY x.round, x.pos LIMIT 40`).bind(at, ...args))) {
    const t = await db.prepare('SELECT * FROM mp_tournaments WHERE id = ?').bind(tie.tournament_id).first();
    if (tie.status === 'opening') { if (tie.start_by < hours(at, -1 / 12)) { await db.prepare("UPDATE mp_tournament_matches SET status = 'waiting' WHERE tournament_id = ? AND round = ? AND pos = ? AND status = 'opening' AND match_id IS NULL").bind(tie.tournament_id, tie.round, tie.pos).run(); await openTie(db, t, tie.round, tie.pos, at); } continue; }
    if (tie.status === 'waiting') { await openTie(db, t, tie.round, tie.pos, at); continue; }
    const row = await H.matchRow(db, tie.match_id);
    if (!row || ['finished', 'abandoned'].includes(row.status)) { await clubTieOver(db, t, tie, row, row ? await H.playersOf(db, row.id) : [], at); done++; continue; }
    if (row.status !== 'running' || at < hours(tie.start_by, tie.round_days * 24 - SOCIAL.tournament.startByHours)) continue;   // (who never confirmed is judged with the other tournaments)
    const tracks = await tracksOf(db, row.id), own = Object.fromEntries((await rows(db.prepare("SELECT seat, COUNT(*) AS n FROM mp_turns WHERE match_id = ? AND status = 'confirmed' AND auto IS NULL GROUP BY seat").bind(row.id))).map(x => [x.seat, x.n]));
    if (own.A && own.B) await finishByComparison(H, db, row.id, at, tracks); else await finishWithWinner(H, db, row.id, at, own.A || own.B ? { winner: own.A ? 'A' : 'B', reason: 'inattivita', detail: 'Il tempo del turno è finito.' } : { winner: null, reason: 'annullata', detail: 'Nessuno dei due ha giocato: la partita è annullata.' });
    done++;
  }
  return done;
}

// ---------- what the page reads ----------
const LABEL = (round, all) => (round === all ? 'Finale' : round === all - 1 ? 'Semifinali' : round === all - 2 ? 'Quarti di finale' : 'Primo turno');
export async function clubToursView(db, club, me, take = 12) {
  const list = await rows(db.prepare("SELECT t.*, c.about, c.starts_at, c.round_days, c.closed, c.note, c.by_user FROM mp_club_tours c JOIN mp_tournaments t ON t.id = c.tour_id WHERE c.club_id = ? ORDER BY CASE t.status WHEN 'running' THEN 0 WHEN 'registration' THEN 1 ELSE 2 END, COALESCE(t.finished_at, c.starts_at) DESC LIMIT ?").bind(club, take));
  return Promise.all(list.map(async t => {
    const players = await tournamentPlayers(db, t.id), ties = await rows(db.prepare('SELECT * FROM mp_tournament_matches WHERE tournament_id = ? ORDER BY round, pos').bind(t.id)), all = roundsOf(t.size), mine = players.find(p => p.user_id === me), won = slot => ties.filter(x => x.winner_slot === slot && x.a_slot && x.b_slot).length, reached = slot => Math.max(0, ...ties.filter(x => x.a_slot === slot || x.b_slot === slot).map(x => x.round + (x.winner_slot === slot ? 1 : 0)));
    const who = slot => { const p = players.find(x => x.slot === slot); return p ? { slot, name: p.user_id ? p.name : 'Chi non è più nel club', out: p.status !== 'in' } : null; };
    return { id: t.id, name: t.name, about: t.about, status: t.status, size: t.size, config: parse(t.config), starts: t.starts_at, started: t.started_at, finished: t.finished_at, roundDays: t.round_days, round: t.round, closed: t.closed === 1, note: t.note, youIn: Boolean(mine), youOut: Boolean(mine) && mine.status !== 'in',
      players: players.map(p => ({ slot: p.slot, name: p.user_id ? p.name : 'Chi non è più nel club', party: parse(p.setup)?.party?.name ?? null, you: p.user_id === me, out: p.status !== 'in', won: won(p.slot), reached: reached(p.slot) })).sort((a, b) => (t.status === 'registration' ? a.slot - b.slot : (b.slot === t.winner_slot) - (a.slot === t.winner_slot) || b.reached - a.reached || b.won - a.won || a.slot - b.slot)),
      winner: t.winner_slot ? who(t.winner_slot) : null, rounds: t.status === 'registration' ? [] : Array.from({ length: all }, (_, k) => ({ round: k + 1, label: LABEL(k + 1, all), ties: ties.filter(x => x.round === k + 1).map(x => ({ a: who(x.a_slot), b: who(x.b_slot), winner: x.winner_slot, status: x.status, startBy: x.start_by, until: x.start_by ? hours(x.start_by, t.round_days * 24 - SOCIAL.tournament.startByHours) : null, match: mine && [x.a_slot, x.b_slot].includes(mine.slot) ? x.match_id : null })) })) };
  }));
}

// ---------- the routes: /api/mp/clubs/tours… (who asks is already known to be a member) ----------
export async function clubTourRoutes({ db, me, name: myName, club, role, rest, body, at, limit, notify }) {
  const named = (await organisersOf(db, club.id)).has(me), run = () => { if (!mayOrganise(role, named)) fail(403, 'I tornei del club li gestiscono il presidente, i vicepresidenti e chi ha nominato il presidente.', { code: 'not-organiser' }); };
  const fieldsOf = () => {
    const name = longText(body.name, CLUB_TOUR.name).replace(/\n/g, ' '), about = longText(body.about, CLUB_TOUR.about), starts = Date.parse(body.starts ?? ''), roundDays = CLUB_TOUR.roundDays.includes(Number(body.roundDays)) ? Number(body.roundDays) : 7;
    if (name.length < 3) fail(422, 'Dai un nome al torneo: almeno 3 lettere.'); const wrong = textProblem(name) || textProblem(about); if (wrong) fail(422, wrong);
    if (!Number.isFinite(starts) || starts < Date.parse(at) + 600_000 || starts > Date.parse(at) + CLUB_TOUR.aheadDays * 86_400_000) fail(422, `La data d’inizio va da adesso a ${CLUB_TOUR.aheadDays} giorni.`); return { name, about, starts: new Date(starts).toISOString(), roundDays };
  };
  if (!rest.length) {
    run(); await limit('club-tour', 6, 86400); const f = fieldsOf(), size = CLUB_TOUR.sizes.includes(Number(body.size)) ? Number(body.size) : 8, id = hex(8);
    if (Number(body.weeks) === 0) fail(422, 'Un torneo ha bisogno di partite che finiscono: scegli 6, 12 o 20 settimane.', { code: 'endless-tournament' });
    const cfg = newMatchConfig({ game: 'partito', format: 'async', weeks: Number(body.weeks) || 6 }); if (!cfg.ok) fail(422, cfg.errors[0]);
    const [made] = await db.batch([
      db.prepare("INSERT INTO mp_club_tours (tour_id, club_id, about, starts_at, round_days, by_user, created_at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE (SELECT COUNT(*) FROM mp_club_tours c JOIN mp_tournaments t ON t.id = c.tour_id WHERE c.club_id = ?2 AND t.status IN ('registration', 'running')) < ?8 AND EXISTS (SELECT 1 FROM mp_club_members WHERE user_id = ?6 AND club_id = ?2)").bind(id, club.id, f.about, f.starts, f.roundDays, me, at, CLUB_TOUR.open),
      db.prepare("INSERT INTO mp_tournaments (id, owner_id, name, size, status, config, seed, round, code_hash, created_at, updated_at) SELECT ?, ?, ?, ?, 'registration', ?, ?, 0, NULL, ?, ? WHERE EXISTS (SELECT 1 FROM mp_club_tours WHERE tour_id = ?)").bind(id, me, f.name, size, JSON.stringify(cfg.config), hex(16), at, at, id)]);
    if (!changed(made)) fail(409, `Il club ha già ${CLUB_TOUR.open} tornei aperti.`); return { created: id };
  }
  const t = await tourRow(db, rest[0], club.id); if (!t) fail(404, 'Torneo non trovato.', { code: 'no-tournament' }); const open = () => { if (t.status !== 'registration') fail(409, 'Il torneo è già cominciato.', { code: 'started' }); };
  if (rest[1] === 'join') {
    if (t.status !== 'registration' || t.closed) fail(409, 'Le iscrizioni a questo torneo sono chiuse.', { code: 'closed' });
    const players = await tournamentPlayers(db, t.id); if (players.some(p => p.user_id === me)) fail(409, 'Sei già iscritto a questo torneo.', { code: 'own' }); for (const p of players) if (p.user_id && await isBlocked(db, me, p.user_id)) fail(403, 'Non puoi interagire con questo giocatore.', { code: 'blocked' });
    const mine = normalizePlayer(body.player, myName, { second: true }); if (!mine.ok) fail(422, mine.errors[0], { errors: mine.errors });
    for (const p of players) { const theirs = parse(p.setup)?.party; if (theirs && partiesClash(mine.player.party, theirs)) fail(422, 'Un altro iscritto ha già un partito con questo nome o questa sigla: scegline uno diverso.', { code: 'party-clash' }); }
    const done = await db.prepare("INSERT OR IGNORE INTO mp_tournament_players (tournament_id, slot, user_id, name, setup, status, joined_at) SELECT ?1, (SELECT COALESCE(MAX(slot), 0) + 1 FROM mp_tournament_players WHERE tournament_id = ?1), ?2, ?3, ?4, 'in', ?5 WHERE NOT EXISTS (SELECT 1 FROM mp_tournament_players WHERE tournament_id = ?1 AND user_id = ?2) AND (SELECT COUNT(*) FROM mp_tournament_players WHERE tournament_id = ?1) < (SELECT size FROM mp_tournaments WHERE id = ?1 AND status = 'registration') AND EXISTS (SELECT 1 FROM mp_club_members WHERE user_id = ?2 AND club_id = ?6)").bind(t.id, me, myName, JSON.stringify(mine.player), at, club.id).run();
    if (!changed(done)) fail(409, 'Il torneo è al completo.', { code: 'full' }); return {};
  }
  if (rest[1] === 'leave') { await leaveTour(db, t.id, me, at); return {}; }
  run();
  if (rest[1] === 'edit') { open(); const f = fieldsOf(); await db.batch([db.prepare("UPDATE mp_tournaments SET name = ?, updated_at = ? WHERE id = ? AND status = 'registration'").bind(f.name, at, t.id), db.prepare('UPDATE mp_club_tours SET about = ?, starts_at = ?, round_days = ? WHERE tour_id = ?').bind(f.about, f.starts, f.roundDays, t.id)]); return {}; }
  if (rest[1] === 'close') { open(); await db.prepare('UPDATE mp_club_tours SET closed = ? WHERE tour_id = ?').bind(body.closed === false ? 0 : 1, t.id).run(); return {}; }
  if (rest[1] === 'remove') { open(); const who = (await tournamentPlayers(db, t.id)).find(p => p.name === String(body.name ?? '')); if (!who) fail(404, 'Giocatore non trovato.'); await leaveTour(db, t.id, who.user_id, at); return {}; }
  if (rest[1] === 'start') { open(); if (!await startClubTour(db, t.id, at)) fail(409, `Per cominciare servono almeno ${CLUB_TOUR.min} iscritti.`, { code: 'few' }); for (const p of await tournamentPlayers(db, t.id)) if (p.user_id && p.user_id !== me) await notify?.(p.user_id, 'tournament_round', `club-tour:${t.id}:${p.user_id}`, 'multiplayer').catch(() => null); return {}; }
  if (rest[1] === 'cancel') { if (!['registration', 'running'].includes(t.status)) fail(409, 'Il torneo è già finito.'); await cancelTour(db, t.id, 'annullato', at); return {}; }
  fail(404, 'Pagina non trovata.');
}
