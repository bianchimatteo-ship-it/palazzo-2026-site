// POLITICANDO 2026 — THE SEASON OF THE CLUBS: the final ranking of the clubs, who belonged to each one when the season ended, and the chests every eligible member receives. Nothing here enters a match, and nothing touches the ranking or
// the prizes of the single players (worker-mp-season.js).
//   mp_club_history            who was in which club, from when to when and how it ended: written with every entry and exit, so that «member at the end of the season» does not depend on the minute the job runs
//   mp_club_plays              the matches between clubs of the first rules: kept, no longer written nor read
//   mp_club_seasons            one row for each season closed: it is taken first, by one run only
//   mp_club_season_standings   the final ranking, for good
//   mp_club_season_members     the members at the end, eligible or not and why, with what they received
// THE RANKING: one line for each club. Score = the points of every valid match its members played in the season (worker-mp-plays.js: 3 for a win, 2 for a draw, 1 for a defeat, 1 between members of the same club). The points stay with the
// club in which they were earned. Level on points: more matches won, then fewer lost, then who got there first (the last match that counted), then the club id. Out: a club dissolved before the end (its place goes to the next one) and a
// club made of test accounts only.
// WHO RECEIVES THE PRIZE of the position of the club (never of their own): who is in it when the season ends, has finished at least three valid matches of the Multiplayer in the season (with any club or with none), and — only if they had
// left another club, or had been sent away from it — came in at least fourteen days before the end. A club dissolved after the end keeps its place and its members keep the prize; an account deleted before the assignment receives nothing,
// one deleted after leaves its line without a name; test accounts (worker-qa-mark.js) receive nothing. The reason of every «no» is written on the line of the member.
// THE CHESTS go in the deposit of the account, closed (source «classifica-club»): the same rows, ids and opening as any other chest. Everything is ONE transaction: the header is written first and every other row exists only if the header is of
// this run; a retry of the job, or two together, find it taken. And the id of a chest is made from account, season and place: written twice, it is one.
import { chestsStatement } from './worker-chests.js';
import { forgetPlays, recordMissing } from './worker-mp-plays.js';
import { CLUB_SEASON_RULES } from './src/data/club-rules.js';
import { qaUsers } from './worker-qa-mark.js';
import { CLUB_PRIZES, clubPrizeOf } from './src/data/chests.js';
import { phaseOf, seasonNumberAt, seasonWindow } from './src/data/season-clock.js';

export const CLUB_SEASON_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS mp_club_history (club_id TEXT NOT NULL, user_id TEXT NOT NULL, joined_at TEXT NOT NULL, left_at TEXT, why TEXT, PRIMARY KEY (user_id, club_id, joined_at))',
  'CREATE INDEX IF NOT EXISTS mp_club_history_club ON mp_club_history (club_id, joined_at)',
  'CREATE TABLE IF NOT EXISTS mp_club_plays (room_id TEXT NOT NULL, user_id TEXT NOT NULL, club_id TEXT NOT NULL, season TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (room_id, user_id))',
  'CREATE INDEX IF NOT EXISTS mp_club_plays_season ON mp_club_plays (season, club_id, user_id)',
  'CREATE TABLE IF NOT EXISTS mp_club_seasons (season TEXT PRIMARY KEY, ends_at TEXT NOT NULL, closed_at TEXT NOT NULL, run TEXT NOT NULL, clubs INTEGER NOT NULL, chests INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS mp_club_season_standings (season TEXT NOT NULL, position INTEGER NOT NULL, club_id TEXT NOT NULL, name TEXT NOT NULL, abbr TEXT NOT NULL, color TEXT NOT NULL, score INTEGER NOT NULL, played INTEGER NOT NULL, won INTEGER NOT NULL, lost INTEGER NOT NULL, last_at TEXT NOT NULL, members INTEGER NOT NULL, eligible INTEGER NOT NULL, chest TEXT, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (season, position))',
  'CREATE INDEX IF NOT EXISTS mp_club_season_standings_club ON mp_club_season_standings (club_id, season)',
  'CREATE TABLE IF NOT EXISTS mp_club_season_members (season TEXT NOT NULL, club_id TEXT NOT NULL, slot INTEGER NOT NULL, user_id TEXT, joined_at TEXT NOT NULL, played INTEGER NOT NULL, eligible INTEGER NOT NULL, why TEXT, chest TEXT, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (season, club_id, slot))',
  'CREATE INDEX IF NOT EXISTS mp_club_season_members_user ON mp_club_season_members (user_id, season)'
];
const HOUR = 3_600_000, CHUNK = 300;
const rows = async statement => (await statement.all()).results ?? [];
const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const iso = ms => new Date(ms).toISOString();

export const clubOrder = (x, y) => y.score - x.score || y.won - x.won || x.lost - y.lost || (x.last < y.last ? -1 : x.last > y.last ? 1 : 0) || (x.id < y.id ? -1 : 1);
// The ranking of a season as it stands at an instant (the end of the season, for the final one).
export async function clubStandings(db, season, at) {
  const list = await rows(db.prepare("SELECT c.id, c.name, c.abbr, c.color, c.motto, SUM(p.points) AS score, COUNT(DISTINCT p.match_id) AS played, SUM(CASE WHEN p.inside = 0 AND p.outcome > 0 THEN 1 ELSE 0 END) AS won, SUM(CASE WHEN p.inside = 0 AND p.outcome < 0 THEN 1 ELSE 0 END) AS lost, MAX(p.at) AS last FROM mp_valid_plays p JOIN mp_clubs c ON c.id = p.club_id WHERE p.season = ?1 AND p.at < ?2 AND (c.dissolved_at IS NULL OR c.dissolved_at >= ?2) GROUP BY c.id").bind(season, at));
  return list.map(row => ({ ...row, score: Number(row.score) })).sort(clubOrder).map((row, i) => ({ ...row, position: i + 1 }));
}
// How many valid matches each person finished in the season, whatever club they were in.
const playsOf = async (db, season, end) => new Map((await rows(db.prepare('SELECT user_id, COUNT(*) AS n FROM mp_valid_plays WHERE season = ? AND at < ? GROUP BY user_id').bind(season, end))).map(row => [row.user_id, Number(row.n)]));
// Who came from another club: the memberships in a different club that ended, by choice or because they were sent away, before the present one began.
const movedInto = async (db, end) => new Set((await rows(db.prepare("SELECT DISTINCT h.user_id || '|' || h.club_id AS k FROM mp_club_history h JOIN mp_club_history o ON o.user_id = h.user_id AND o.club_id <> h.club_id AND o.left_at IS NOT NULL AND o.left_at <= h.joined_at AND o.why IN ('uscita', 'tolto') WHERE h.joined_at < ?1 AND (h.left_at IS NULL OR h.left_at >= ?1) AND h.joined_at > ?2").bind(end, iso(Date.parse(end) - CLUB_SEASON_RULES.transferDays * 24 * HOUR)))).map(row => row.k));

// The statement that copies a list of rows from one JSON text (a season of many clubs stays a handful of statements).
const copy = (db, table, columns, list, when) => {
  const out = []; for (let k = 0; k < list.length; k += CHUNK) out.push(db.prepare(`INSERT OR IGNORE INTO ${table} (${columns.join(', ')}) SELECT ${columns.map((_, i) => `json_extract(value, '$[${i}]')`).join(', ')} FROM json_each(?) WHERE ${when.sql}`).bind(JSON.stringify(list.slice(k, k + CHUNK)), ...when.params)); return out;
};
// The seasons that ended at least an hour ago (the matches of the last minute are counted by then) and are not closed yet. Answers how many chests this run gave.
export async function closeClubSeasons(db, at) {
  const last = seasonNumberAt(Date.parse(at) - HOUR) - 1; if (last < 1) return 0;
  const have = new Set((await rows(db.prepare('SELECT season FROM mp_club_seasons'))).map(row => row.season)); let given = 0;
  for (let number = 1; number <= last; number++) {
    const season = `S${number}`; if (have.has(season)) continue;
    const end = iso(seasonWindow(number).endsAt), run = hex(12), when = { sql: 'EXISTS (SELECT 1 FROM mp_club_seasons WHERE season = ? AND run = ?)', params: [season, run] }, tests = await qaUsers(db);
    while (await recordMissing(db, at, { since: iso(seasonWindow(number).startsAt), before: end, max: 100 })) { /* every match of the season is in the register before anybody is placed */ }
    const plays = await playsOf(db, season, end), late = await movedInto(db, end);
    const inside = await rows(db.prepare('SELECT m.club_id, m.user_id, MAX(m.joined_at) AS joined_at FROM (SELECT club_id, user_id, joined_at FROM mp_club_history WHERE joined_at < ? AND (left_at IS NULL OR left_at >= ?) UNION SELECT club_id, user_id, joined_at FROM mp_club_members WHERE joined_at < ?) m JOIN users u ON u.id = m.user_id GROUP BY m.club_id, m.user_id ORDER BY m.club_id, joined_at, m.user_id').bind(end, end, end));
    const excluded = id => (tests.has(id) ? 'account-di-prova' : null);
    const clubs = (await clubStandings(db, season, end)).map(club => ({ ...club, people: inside.filter(row => row.club_id === club.id) })).filter(club => !club.people.length || club.people.some(row => !tests.has(row.user_id))), standing = [], members = [], chests = [];
    for (const [i, club] of clubs.entries()) {
      const position = i + 1, prize = clubPrizeOf(position); let eligible = 0;
      for (const [slot, person] of club.people.entries()) {
        const played = plays.get(person.user_id) ?? 0, why = excluded(person.user_id) ?? (played < CLUB_SEASON_RULES.matches ? 'poche-partite' : late.has(`${person.user_id}|${club.id}`) ? 'trasferimento-recente' : null); if (!why) eligible++;
        members.push([season, club.id, slot, person.user_id, person.joined_at, played, why ? 0 : 1, why, why || !prize ? null : prize.chest, why || !prize ? 0 : prize.count]);
        if (!why && prize) for (let n = 1; n <= prize.count; n++) chests.push({ userId: person.user_id, kind: prize.chest, source: 'classifica-club', sourceId: `${season}:${position}:${n}`, seasonId: season });
      }
      standing.push([season, position, club.id, club.name, club.abbr, club.color, club.score, club.played, club.won, club.lost, club.last, club.people.length, eligible, prize?.chest ?? null, prize?.count ?? 0]);
    }
    const batch = [db.prepare('INSERT OR IGNORE INTO mp_club_seasons (season, ends_at, closed_at, run, clubs, chests) VALUES (?, ?, ?, ?, ?, ?)').bind(season, end, at, run, standing.length, chests.length),
      ...copy(db, 'mp_club_season_standings', ['season', 'position', 'club_id', 'name', 'abbr', 'color', 'score', 'played', 'won', 'lost', 'last_at', 'members', 'eligible', 'chest', 'count'], standing, when),
      ...copy(db, 'mp_club_season_members', ['season', 'club_id', 'slot', 'user_id', 'joined_at', 'played', 'eligible', 'why', 'chest', 'count'], members, when)];
    for (let k = 0; k < chests.length; k += CHUNK) batch.push(await chestsStatement(db, chests.slice(k, k + CHUNK), { at, when }));
    const done = await db.batch(batch); if (done[0]?.meta?.changes) given += chests.length;
  }
  return given;
}
export const forgetInClubSeasons = (db, userId) => db.batch([db.prepare('UPDATE mp_club_season_members SET user_id = NULL WHERE user_id = ?').bind(userId), db.prepare('DELETE FROM mp_club_history WHERE user_id = ?').bind(userId), db.prepare('DELETE FROM mp_club_plays WHERE user_id = ?').bind(userId), forgetPlays(db, userId)]);

// ---------- what the pages read ----------
const publicRow = (row, club, looks = null) => ({ position: row.position, id: row.id ?? row.club_id, name: row.name, abbr: row.abbr, color: row.color, score: row.score, played: row.played, won: row.won, lost: row.lost, me: (row.id ?? row.club_id) === club, ...(looks?.get(row.id ?? row.club_id) ?? {}) });
export async function clubSeasonView(db, { me, club, season, at, looks = async () => null }) {
  const now = Date.parse(at), number = Math.max(1, seasonNumberAt(now)), window = seasonWindow(number), list = await clubStandings(db, season, at), mine = list.find(row => row.id === club), top = list.slice(0, 20);
  const last = await db.prepare('SELECT season, clubs FROM mp_club_seasons WHERE clubs > 0 ORDER BY closed_at DESC, season DESC LIMIT 1').first();
  const lastRows = last ? await rows(db.prepare('SELECT * FROM mp_club_season_standings WHERE season = ? ORDER BY position LIMIT 10').bind(last.season)) : [], shown = [...top, ...(mine && !top.includes(mine) ? [mine] : [])], seen = await looks([...shown.map(row => row.id), ...lastRows.map(row => row.club_id)]);
  return {
    rules: CLUB_SEASON_RULES, number, startsAt: iso(window.startsAt), endsAt: iso(window.endsAt), state: phaseOf(now, window), prizes: CLUB_PRIZES,
    ranking: shown.map(row => publicRow(row, club, seen)),
    last: last ? { season: last.season, ranking: lastRows.map(row => publicRow(row, club, seen)) } : null,
    history: club ? (await rows(db.prepare('SELECT s.season, s.position, s.score, s.chest, s.count, s.eligible, s.members, m.eligible AS mine, m.count AS got, m.why FROM mp_club_season_standings s LEFT JOIN mp_club_season_members m ON m.season = s.season AND m.club_id = s.club_id AND m.user_id = ? WHERE s.club_id = ? ORDER BY s.season DESC LIMIT 12').bind(me, club))).map(row => ({ season: row.season, position: row.position, score: row.score, chest: row.chest, count: row.count, eligible: row.eligible, members: row.members, got: Number(row.got ?? 0), was: row.mine !== null, why: row.why })) : []
  };
}
// What each member brings: the valid matches and the points of the season earned in this club, and the valid matches of the season in all (the ones that count for the prize).
export async function clubPlays(db, club, season) { return new Map((await rows(db.prepare('SELECT m.user_id, SUM(CASE WHEN p.club_id = m.club_id THEN 1 ELSE 0 END) AS n, SUM(CASE WHEN p.club_id = m.club_id THEN p.points ELSE 0 END) AS points, SUM(CASE WHEN p.outcome > 0 THEN 1 ELSE 0 END) AS won, COUNT(*) AS valid FROM mp_club_members m JOIN mp_valid_plays p ON p.user_id = m.user_id AND p.season = ? WHERE m.club_id = ? GROUP BY m.user_id').bind(season, club))).map(row => [row.user_id, { plays: Number(row.n), points: Number(row.points), won: Number(row.won), valid: Number(row.valid) }])); }
// Where one stands for the prize of the season in progress: { matches, need, from } — `from`: the instant by which who comes from another club had to come in, when it is missed.
export async function prizeStanding(db, me, club, season, at) {
  const end = iso(seasonWindow(Math.max(1, seasonNumberAt(Date.parse(at)))).endsAt), n = Number((await db.prepare('SELECT COUNT(*) AS n FROM mp_valid_plays WHERE user_id = ? AND season = ?').bind(me, season).first())?.n ?? 0);
  return { matches: n, need: CLUB_SEASON_RULES.matches, late: (await movedInto(db, end)).has(`${me}|${club}`), days: CLUB_SEASON_RULES.transferDays };
}
