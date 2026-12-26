// POLITICANDO 2026 — THE SEASON OF THE CLUBS: the final ranking of the clubs, who belonged to each one when the season ended, and the chests every eligible member receives. Nothing here enters a match, and nothing touches the ranking or
// the prizes of the single players (worker-mp-season.js).
//   mp_club_history            who was in which club, from when to when and how it ended: written with every entry and exit, so that «member at the end of the season» does not depend on the minute the job runs
//   mp_club_plays              who took part, and for which club, in each valid match between clubs (worker-mp-clubs.js clubFinished)
//   mp_club_seasons            one row for each season closed: it is taken first, by one run only
//   mp_club_season_standings   the final ranking, for good
//   mp_club_season_members     the members at the end, eligible or not and why, with what they received
// THE RANKING: one line for each club. Score = 1000 + the points won and lost in every ranked ladder between clubs. Level on points: more matches won, then fewer lost, then who got there first (the last match that counted), then the club
// id. Out: a club dissolved before the end (its place goes to the next one) and a club without one member who may be rewarded only because all of them are test accounts.
// WHO RECEIVES THE PRIZE: member when the season ends (entered before, not left before) AND at least one valid ranked match between clubs played for THAT club in the season, without leaving it and SINCE the last entry: who leaves and comes back starts from zero. A club dissolved after the end keeps its place and
// its members keep the prize; an account deleted before the assignment receives nothing, one deleted after leaves its line without a name; test accounts (worker-qa-mark.js) receive nothing. There is no ban in the game today: if it is added, it
// belongs to `excluded` below.
// THE CHESTS go in the deposit of the account, closed (source «classifica-club»): the same rows, ids and opening as any other chest. Everything is ONE transaction: the header is written first and every other row exists only if the header is of
// this run; a retry of the job, or two together, find it taken. And the id of a chest is made from account, season and place: written twice, it is one.
import { chestsStatement } from './worker-chests.js';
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
export const CLUB_SCORE_START = 1000;
const HOUR = 3_600_000, CHUNK = 300;
const rows = async statement => (await statement.all()).results ?? [];
const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const iso = ms => new Date(ms).toISOString();

export const clubOrder = (x, y) => y.score - x.score || y.won - x.won || x.lost - y.lost || (x.last < y.last ? -1 : x.last > y.last ? 1 : 0) || (x.id < y.id ? -1 : 1);
// The ranking of a season as it stands at an instant (the end of the season, for the final one).
export async function clubStandings(db, season, at) {
  const list = await rows(db.prepare("SELECT c.id, c.name, c.abbr, c.color, c.motto, SUM(r.rating - ?) AS gain, SUM(r.played) AS played, SUM(r.won) AS won, SUM(r.lost) AS lost, MAX(r.updated_at) AS last FROM mp_room_ratings r JOIN mp_clubs c ON 'c:' || c.id = r.holder WHERE r.season = ? AND r.ladder LIKE 'club:%' AND (c.dissolved_at IS NULL OR c.dissolved_at >= ?) GROUP BY c.id").bind(CLUB_SCORE_START, season, at));
  return list.map(row => ({ ...row, score: CLUB_SCORE_START + Number(row.gain) })).sort(clubOrder).map((row, i) => ({ ...row, position: i + 1 }));
}
// The matches of each member that belong to the membership that is being judged: a match played before the last entry stays in the past of the club and never comes back with who returns.
const playsOf = async (db, season) => { const all = new Map(); for (const row of await rows(db.prepare('SELECT club_id, user_id, at FROM mp_club_plays WHERE season = ?').bind(season))) { const key = `${row.club_id}|${row.user_id}`; if (all.has(key)) all.get(key).push(row.at); else all.set(key, [row.at]); } return (club, user, since) => (all.get(`${club}|${user}`) ?? []).filter(at => at >= since).length; };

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
    const end = iso(seasonWindow(number).endsAt), run = hex(12), when = { sql: 'EXISTS (SELECT 1 FROM mp_club_seasons WHERE season = ? AND run = ?)', params: [season, run] }, tests = await qaUsers(db), plays = await playsOf(db, season);
    const inside = await rows(db.prepare('SELECT m.club_id, m.user_id, MAX(m.joined_at) AS joined_at FROM (SELECT club_id, user_id, joined_at FROM mp_club_history WHERE joined_at < ? AND (left_at IS NULL OR left_at >= ?) UNION SELECT club_id, user_id, joined_at FROM mp_club_members WHERE joined_at < ?) m JOIN users u ON u.id = m.user_id GROUP BY m.club_id, m.user_id ORDER BY m.club_id, joined_at, m.user_id').bind(end, end, end));
    const excluded = id => (tests.has(id) ? 'account-di-prova' : null);
    const clubs = (await clubStandings(db, season, end)).map(club => ({ ...club, people: inside.filter(row => row.club_id === club.id) })).filter(club => !club.people.length || club.people.some(row => !tests.has(row.user_id))), standing = [], members = [], chests = [];
    for (const [i, club] of clubs.entries()) {
      const position = i + 1, prize = clubPrizeOf(position); let eligible = 0;
      for (const [slot, person] of club.people.entries()) {
        const played = plays(club.id, person.user_id, person.joined_at), why = excluded(person.user_id) ?? (played ? null : 'nessuna-sfida'); if (!why) eligible++;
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
export const forgetInClubSeasons = (db, userId) => db.batch([db.prepare('UPDATE mp_club_season_members SET user_id = NULL WHERE user_id = ?').bind(userId), db.prepare('DELETE FROM mp_club_history WHERE user_id = ?').bind(userId), db.prepare('DELETE FROM mp_club_plays WHERE user_id = ?').bind(userId)]);

// ---------- what the pages read ----------
const publicRow = (row, club) => ({ position: row.position, id: row.id ?? row.club_id, name: row.name, abbr: row.abbr, color: row.color, score: row.score, played: row.played, won: row.won, lost: row.lost, me: (row.id ?? row.club_id) === club });
export async function clubSeasonView(db, { me, club, season, at }) {
  const now = Date.parse(at), number = Math.max(1, seasonNumberAt(now)), window = seasonWindow(number), list = await clubStandings(db, season, at), mine = list.find(row => row.id === club), top = list.slice(0, 20);
  const last = await db.prepare('SELECT season, clubs FROM mp_club_seasons WHERE clubs > 0 ORDER BY closed_at DESC, season DESC LIMIT 1').first();
  return {
    number, startsAt: iso(window.startsAt), endsAt: iso(window.endsAt), state: phaseOf(now, window), prizes: CLUB_PRIZES,
    ranking: [...top, ...(mine && !top.includes(mine) ? [mine] : [])].map(row => publicRow(row, club)),
    last: last ? { season: last.season, ranking: (await rows(db.prepare('SELECT * FROM mp_club_season_standings WHERE season = ? ORDER BY position LIMIT 10').bind(last.season))).map(row => publicRow(row, club)) } : null,
    history: club ? (await rows(db.prepare('SELECT s.season, s.position, s.score, s.chest, s.count, s.eligible, s.members, m.eligible AS mine, m.count AS got, m.why FROM mp_club_season_standings s LEFT JOIN mp_club_season_members m ON m.season = s.season AND m.club_id = s.club_id AND m.user_id = ? WHERE s.club_id = ? ORDER BY s.season DESC LIMIT 12').bind(me, club))).map(row => ({ season: row.season, position: row.position, score: row.score, chest: row.chest, count: row.count, eligible: row.eligible, members: row.members, got: Number(row.got ?? 0), was: row.mine !== null })) : []
  };
}
// how many valid matches each member has played for the club in the season, since they last entered it (the same count that decides the prize)
export async function clubPlays(db, club, season) { return new Map((await rows(db.prepare('SELECT p.user_id, COUNT(*) AS n FROM mp_club_plays p JOIN mp_club_members m ON m.user_id = p.user_id AND m.club_id = p.club_id AND p.at >= m.joined_at WHERE p.season = ? AND p.club_id = ? GROUP BY p.user_id').bind(season, club))).map(row => [row.user_id, Number(row.n)])); }
