// POLITICANDO 2026 — THE REGISTER OF THE VALID MATCHES. Every match of the Multiplayer that was really played between people is written here ONCE, whoever it was against (friends, strangers, members of the same club) and in whatever mode
// (duels with turns, live, whole careers, tournaments). Nobody chooses to play «for» a club: the same line says who played (their own progress) and in which club they were when the match ended (the progress of the club).
//   mp_valid_matches   one line for each match looked at: valid or not, and why. It is taken by one run only, so a retry, two devices or a reconnection never count a match twice
//   mp_valid_plays     one line for each person who really played a valid match: result, points for the club, the club of that instant
// The ratings of the players (mp_ratings, mp_room_ratings) are not touched and never read from here: the two counts stay apart.
// VALID: the match is over, two sides of people, long enough for a result, and the same two sides not more than twice in seven days. Who gave up, or never closed a week with their own hand, has not played it: the others have.
// POINTS for the club: 3 for a win, 2 for a draw, 1 for a defeat. Between members of the same club 1 each, whoever wins: a club cannot win against itself.
import { seasonOf } from './worker-mp-social.js';


export const PLAYS_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS mp_valid_matches (match_id TEXT PRIMARY KEY, engine TEXT NOT NULL, season TEXT NOT NULL, at TEXT NOT NULL, valid INTEGER NOT NULL, why TEXT, pair TEXT, run TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS mp_valid_matches_pair ON mp_valid_matches (pair, at)',
  'CREATE TABLE IF NOT EXISTS mp_valid_plays (match_id TEXT NOT NULL, user_id TEXT NOT NULL, side INTEGER NOT NULL, season TEXT NOT NULL, at TEXT NOT NULL, club_id TEXT, outcome INTEGER NOT NULL, inside INTEGER NOT NULL DEFAULT 0, points INTEGER NOT NULL, PRIMARY KEY (match_id, user_id))',
  'CREATE INDEX IF NOT EXISTS mp_valid_plays_user ON mp_valid_plays (user_id, season, at)',
  'CREATE INDEX IF NOT EXISTS mp_valid_plays_club ON mp_valid_plays (club_id, season, at)'
];
export const PLAY_POINTS = Object.freeze({ won: 3, drawn: 2, lost: 1, inside: 1 });
export const PLAY_LIMITS = Object.freeze({ pairDays: 7, pairMax: 2, minShare: 1 / 3 });
const rows = async statement => (await statement.all()).results ?? [];
const parse = text => { try { return JSON.parse(text); } catch { return null; } };
const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const back = (iso, days) => new Date(Date.parse(iso) - days * 86_400_000).toISOString();
const QUIT = ['abbandono', 'forfait', 'inattivita'];

// The club each person belonged to at an instant, whoever they are with now.
export const clubsAt = async (db, users, at) => new Map((await rows(db.prepare('SELECT user_id, club_id FROM mp_club_history WHERE user_id IN (SELECT value FROM json_each(?1)) AND joined_at <= ?2 AND (left_at IS NULL OR left_at > ?2) UNION SELECT user_id, club_id FROM mp_club_members WHERE user_id IN (SELECT value FROM json_each(?1)) AND joined_at <= ?2').bind(JSON.stringify(users.filter(Boolean)), at))).map(row => [row.user_id, row.club_id]));

// What a match of two says: { at, why, people: [{ user, side, played, outcome }] }
async function duel(db, id) {
  const m = await db.prepare('SELECT * FROM mp_matches WHERE id = ?').bind(id).first(); if (!m || m.status !== 'finished') return null;
  const players = await rows(db.prepare("SELECT p.seat, p.user_id, p.kind, (SELECT COUNT(*) FROM mp_turns t WHERE t.match_id = p.match_id AND t.seat = p.seat AND t.status = 'confirmed' AND t.auto IS NULL) AS own FROM mp_players p WHERE p.match_id = ? ORDER BY p.seat").bind(id));
  const config = parse(m.config) ?? {}, state = parse(m.state), result = parse(m.result), reason = state?.winner?.reason ?? result?.winner?.reason ?? null, tracks = result?.kind === 'tracks', need = Math.max(2, Math.ceil((config.weeks || 6) * PLAY_LIMITS.minShare));
  const people = players.map((p, i) => { const lost = m.winner_seat && m.winner_seat !== p.seat; return { user: p.user_id, side: i + 1, played: Number(p.own) > 0 && !(lost && QUIT.includes(reason)), outcome: !m.winner_seat ? 0 : lost ? -1 : 1 }; });
  let why = null;
  if (players.length !== 2 || players.some(p => p.kind !== 'human' || !p.user_id)) why = 'non-fra-persone';
  else if (result?.walkover) why = 'a-tavolino';
  else if (reason !== 'obiettivo') { const weeks = tracks ? [result.tracks?.A?.played ?? 0, result.tracks?.B?.played ?? 0] : [state?.winner?.week ?? m.week, state?.winner?.week ?? m.week]; if ((QUIT.includes(reason) || !tracks ? Math.max(...weeks) : Math.min(...weeks)) < need) why = 'troppo-breve'; }
  if (!why && !people.some(p => p.played)) why = 'mai-giocata';
  return { engine: 'duello', at: m.finished_at ?? m.updated_at, why, people };
}
// What a whole career says.
async function career(db, id) {
  const m = await db.prepare('SELECT * FROM mp_rooms WHERE id = ?').bind(id).first(); if (!m || m.status !== 'finished') return null;
  const config = parse(m.config) ?? {}, result = parse(m.result) ?? {}, seats = await rows(db.prepare('SELECT team, user_id, status, week FROM mp_room_seats WHERE room_id = ? ORDER BY seat').bind(id));
  const people = seats.map(s => ({ user: s.user_id, side: s.team, played: Boolean(s.user_id) && s.status !== 'uscito' && s.week > 1, outcome: result.winner === null || result.winner === undefined ? 0 : result.winner === s.team ? 1 : -1 })), share = Math.max(0, ...seats.map(s => (s.week - 1) / (config.weeks || 1)));
  const why = result.why === 'nessuno' ? 'mai-giocata' : ![1, 2].every(side => people.some(p => p.side === side && p.user)) ? 'non-fra-persone' : result.why === 'ritiro' && share < PLAY_LIMITS.minShare ? 'troppo-breve' : !people.some(p => p.played) ? 'mai-giocata' : null;
  return { engine: 'carriera', at: m.finished_at ?? m.updated_at, why, people };
}

// Writes the match in the register, once. Answers the clubs that moved, or null when it was already there (or is not over).
export async function recordPlay(db, id, engine = 'duello') {
  if (await db.prepare('SELECT 1 AS yes FROM mp_valid_matches WHERE match_id = ?').bind(id).first()) return null;
  const m = engine === 'carriera' ? await career(db, id) : await duel(db, id); if (!m) return null;
  const at = m.at, season = seasonOf(at), run = hex(8), one = side => m.people.find(p => p.side === side && p.user)?.user; let why = m.why;
  // (the two sides are kept as a print, never as names; a match somebody left counts for the limit too, so giving up on purpose does not get around it)
  const pair = why ? null : [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode([one(1), one(2)].sort().join('|'))))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
  if (pair) { const n = await db.prepare('SELECT COUNT(*) AS n FROM mp_valid_matches WHERE pair = ? AND valid = 1 AND match_id <> ? AND at > ? AND at <= ?').bind(pair, id, back(at, PLAY_LIMITS.pairDays), at).first(); if (Number(n?.n ?? 0) >= PLAY_LIMITS.pairMax) why = 'coppia-ripetuta'; }
  const clubs = why ? new Map() : await clubsAt(db, m.people.map(p => p.user), at);
  const lines = why ? [] : m.people.filter(p => p.user && p.played).map(p => { const club = clubs.get(p.user) ?? null, inside = club && m.people.some(x => x.side !== p.side && x.user && clubs.get(x.user) === club) ? 1 : 0; return { ...p, club, inside, points: inside ? PLAY_POINTS.inside : p.outcome > 0 ? PLAY_POINTS.won : p.outcome < 0 ? PLAY_POINTS.lost : PLAY_POINTS.drawn }; });
  const [head] = await db.batch([
    db.prepare('INSERT OR IGNORE INTO mp_valid_matches (match_id, engine, season, at, valid, why, pair, run) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(id, m.engine, season, at, why ? 0 : 1, why, pair, run),
    ...lines.map(p => db.prepare('INSERT OR IGNORE INTO mp_valid_plays (match_id, user_id, side, season, at, club_id, outcome, inside, points) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM mp_valid_matches WHERE match_id = ? AND run = ?) AND EXISTS (SELECT 1 FROM users WHERE id = ?)').bind(id, p.user, p.side, season, at, p.club, p.outcome, p.inside, p.points, id, run, p.user))
  ]);
  return head?.meta?.changes ? { valid: !why, why, at, clubs: [...new Set(lines.map(p => p.club).filter(Boolean))] } : null;
}
// The matches that ended without being written (a call cut half way, or finished before this register existed), oldest first so that the limit of the pair reads them in order. Answers how many it wrote.
export async function recordMissing(db, at, { since = back(at, 60), before = at, max = 60 } = {}) {
  const list = await rows(db.prepare("SELECT id, 'duello' AS engine, finished_at FROM mp_matches m WHERE status = 'finished' AND mode = 'human' AND finished_at > ?1 AND finished_at <= ?2 AND NOT EXISTS (SELECT 1 FROM mp_valid_matches v WHERE v.match_id = m.id) UNION ALL SELECT id, 'carriera', finished_at FROM mp_rooms r WHERE status = 'finished' AND finished_at > ?1 AND finished_at <= ?2 AND NOT EXISTS (SELECT 1 FROM mp_valid_matches v WHERE v.match_id = r.id) ORDER BY finished_at LIMIT ?3").bind(since, before, max));
  let done = 0; for (const row of list) if (await recordPlay(db, row.id, row.engine)) done++; return done;
}
// An account that goes: its matches stay in the counts of the clubs, without a name.
export const forgetPlays = (db, user) => db.prepare("UPDATE mp_valid_plays SET user_id = 'chiuso:' || lower(hex(randomblob(8))) WHERE user_id = ?").bind(user);
