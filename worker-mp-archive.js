// THE HISTORY OF THE RANKINGS: when a season is over its whole ranking is copied here once, and from then on nobody rewrites it. Each season has rows of its own; the ranking in progress (mp_ratings) never reads or writes them.
//   mp_season_archive     one row for each closed season: its two instants, how many took part, the print (SHA-256) of the figures
//   mp_season_standings   one row for each participant: place, points, matches, the public name and the look of the day the season closed
// Written in ONE transaction by one run only (the header is taken first, and every other row exists only if the header is of this run). Two triggers refuse, inside the database, to delete a row or to change a figure.
// What can still change is who the row speaks of, and only to protect a person: an account that is deleted leaves its place and its points without a name (GDPR); who chooses not to appear in the rankings is shown without a name.
//   GET /api/mp/ranking/seasons                      the closed seasons, newest first, and the one being closed
//   GET /api/mp/ranking/history?season=S1&page=1     the podium, a page of fifty rows, the row of whoever asks
import { seasonNumberAt, seasonWindow } from './src/data/season-clock.js';
import { lookOf, namesOfMany, openTo } from './worker-profile.js';

export const ARCHIVE_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS mp_season_archive (season TEXT PRIMARY KEY, number INTEGER NOT NULL, starts_at TEXT NOT NULL, ends_at TEXT NOT NULL, closed_at TEXT NOT NULL, run TEXT NOT NULL, participants INTEGER NOT NULL, ranked INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, digest TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS mp_season_standings (season TEXT NOT NULL, position INTEGER NOT NULL, user_id TEXT, name TEXT, look TEXT, score INTEGER NOT NULL, rating INTEGER NOT NULL, activity INTEGER NOT NULL, adjustment INTEGER NOT NULL, played INTEGER NOT NULL, won INTEGER NOT NULL, lost INTEGER NOT NULL, matches INTEGER NOT NULL, reliability INTEGER, outside TEXT, PRIMARY KEY (season, position))',
  'CREATE INDEX IF NOT EXISTS mp_season_standings_user ON mp_season_standings (user_id, season)'
];
const FIGURES = ['season', 'position', 'score', 'rating', 'activity', 'adjustment', 'played', 'won', 'lost', 'matches', 'reliability', 'outside'];
export const ARCHIVE_GUARDS = [
  "CREATE TRIGGER IF NOT EXISTS mp_season_standings_keep BEFORE DELETE ON mp_season_standings BEGIN SELECT RAISE(ABORT, 'archivio-definitivo'); END",
  `CREATE TRIGGER IF NOT EXISTS mp_season_standings_fixed BEFORE UPDATE OF ${FIGURES.join(', ')} ON mp_season_standings BEGIN SELECT RAISE(ABORT, 'archivio-definitivo'); END`,
  "CREATE TRIGGER IF NOT EXISTS mp_season_archive_keep BEFORE DELETE ON mp_season_archive BEGIN SELECT RAISE(ABORT, 'archivio-definitivo'); END",
  "CREATE TRIGGER IF NOT EXISTS mp_season_archive_fixed BEFORE UPDATE ON mp_season_archive BEGIN SELECT RAISE(ABORT, 'archivio-definitivo'); END"
];
export const PAGE = 50;
const HOUR = 3_600_000, CHUNK = 400;
const rows = async statement => (await statement.all()).results ?? [];
const hex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
// The print covers the figures and their order, never a person: it stays the same after an account is deleted.
export const printOf = async list => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(list.map(r => [r.position, r.score, r.rating, r.activity, r.adjustment, r.played, r.won, r.lost, r.matches, r.reliability ?? '', r.outside ?? ''].join('|')).join('\n'))));

// The seasons that ended at least an hour ago (the matches closed in the last minute are counted by then) and are not here yet. `standings(season)` gives { list, hidden }: every participant in the final order, from worker-mp-social.js.
export async function archiveSeasons(db, at, standings) {
  const last = seasonNumberAt(Date.parse(at) - HOUR) - 1; if (last < 1) return [];
  const have = new Set((await rows(db.prepare('SELECT season FROM mp_season_archive'))).map(row => row.season)), closed = [];
  for (let number = 1; number <= last; number++) {
    const season = `S${number}`; if (have.has(season)) continue;
    const { list, hidden } = await standings(season), { startsAt, endsAt } = seasonWindow(number), run = hex(crypto.getRandomValues(new Uint8Array(12)));
    const ids = list.map(item => item.userId), [names, looks] = ids.length ? [await namesOfMany(db, ids), await lookOf(db, ids)] : [new Map(), new Map()];
    const final = list.map((item, index) => ({ ...item, position: index + 1 })), ready = final.map(r => [r.position, r.userId, names.get(r.userId) ?? null, looks.has(r.userId) ? JSON.stringify(looks.get(r.userId)) : null, r.score, r.rating, r.activity, r.adjustment, r.played, r.won, r.lost, r.matches, r.reliability, r.outside]);
    const batch = [db.prepare('INSERT OR IGNORE INTO mp_season_archive (season, number, starts_at, ends_at, closed_at, run, participants, ranked, hidden, digest) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(season, number, new Date(startsAt).toISOString(), new Date(endsAt).toISOString(), at, run, final.length, final.filter(r => !r.outside).length, hidden, await printOf(final))];
    // the rows travel as one JSON text for each block: a season of thousands of players stays a handful of statements
    for (let k = 0; k < ready.length; k += CHUNK) batch.push(db.prepare(`INSERT INTO mp_season_standings (season, position, user_id, name, look, score, rating, activity, adjustment, played, won, lost, matches, reliability, outside) SELECT ?, ${Array.from({ length: 14 }, (_, i) => `json_extract(value, '$[${i}]')`).join(', ')} FROM json_each(?) WHERE EXISTS (SELECT 1 FROM mp_season_archive WHERE season = ? AND run = ?)`).bind(season, JSON.stringify(ready.slice(k, k + CHUNK)), season, run));
    const done = await db.batch(batch); if (done[0]?.meta?.changes) closed.push(season);
  }
  if (closed.length) for (const sql of ARCHIVE_GUARDS) await db.prepare(sql).run().catch(error => console.error('archivio', String(error?.message ?? error).slice(0, 120)));
  return closed;
}
// Is every closed season still what it was the day it closed? (the check of the owner's page and of scripts/check-season-history.mjs)
export async function verifyArchive(db) {
  const out = [];
  for (const head of await rows(db.prepare('SELECT * FROM mp_season_archive ORDER BY number'))) {
    const list = await rows(db.prepare('SELECT * FROM mp_season_standings WHERE season = ? ORDER BY position').bind(head.season));
    out.push({ season: head.season, participants: head.participants, intact: list.length === head.participants && list.every((row, i) => row.position === i + 1) && await printOf(list) === head.digest });
  }
  return out;
}
// Who takes the prizes: the first of the final order, exactly as it was written.
export const winnersOf = (db, season, limit) => rows(db.prepare('SELECT position, user_id AS userId, score FROM mp_season_standings WHERE season = ? AND outside IS NULL AND user_id IS NOT NULL AND position <= ? ORDER BY position').bind(season, limit));
export const isArchived = async (db, season) => Boolean(await db.prepare('SELECT 1 AS one FROM mp_season_archive WHERE season = ?').bind(season).first());
export const forgetInArchive = (db, userId) => db.prepare('UPDATE mp_season_standings SET user_id = NULL, name = NULL, look = NULL WHERE user_id = ?').bind(userId).run();

// ---------- what the page reads ----------
const headOf = row => ({ season: row.season, number: row.number, startsAt: row.starts_at, endsAt: row.ends_at, closedAt: row.closed_at, participants: row.participants, ranked: row.ranked, hidden: row.hidden });
export async function seasonList(db, at) {
  const list = (await rows(db.prepare('SELECT * FROM mp_season_archive ORDER BY number DESC'))).map(headOf), now = seasonNumberAt(Date.parse(at)), ended = now - 1;
  return { seasons: list, closing: ended >= 1 && !list.some(item => item.number === ended) ? `S${ended}` : null, current: now ? { season: `S${now}`, endsAt: new Date(seasonWindow(now).endsAt).toISOString() } : { season: 'S1', startsAt: new Date(seasonWindow(1).startsAt).toISOString(), endsAt: new Date(seasonWindow(1).endsAt).toISOString() } };
}
export async function seasonHistory(db, viewer, season, page = 1) {
  const head = await db.prepare('SELECT * FROM mp_season_archive WHERE season = ?').bind(season).first(); if (!head) return null;
  const pages = Math.max(1, Math.ceil(head.participants / PAGE)), at = Math.min(pages, Math.max(1, Math.floor(Number(page)) || 1)), from = (at - 1) * PAGE;
  const [podium, list, mine] = await Promise.all([
    rows(db.prepare('SELECT * FROM mp_season_standings WHERE season = ? AND position <= 3 AND outside IS NULL ORDER BY position').bind(season)),
    rows(db.prepare('SELECT * FROM mp_season_standings WHERE season = ? AND position > ? AND position <= ? ORDER BY position').bind(season, from, from + PAGE)),
    db.prepare('SELECT * FROM mp_season_standings WHERE season = ? AND user_id = ?').bind(season, viewer).first()
  ]);
  const ids = [...new Set([...podium, ...list, mine].map(row => row?.user_id).filter(Boolean))], open = await openTo(db, viewer, ids), shy = new Set();
  for (let k = 0; k < ids.length; k += 90) { const part = ids.slice(k, k + 90); for (const row of await rows(db.prepare(`SELECT user_id AS id FROM mp_settings WHERE ranking = 0 AND user_id IN (${part.map(() => '?').join(',')})`).bind(...part))) shy.add(row.id); }
  // never an id: a name, a place, the figures, and the look only where the owner of the profile shows it
  const line = row => { const you = row.user_id === viewer, veiled = !you && shy.has(row.user_id), look = !veiled && (you || open.has(row.user_id)) && row.look ? JSON.parse(row.look) : null;
    return { position: row.position, username: veiled ? null : row.name, who: !row.user_id ? 'eliminato' : veiled ? 'riservato' : null, look, score: row.score, rating: row.rating, won: row.won, lost: row.lost, matches: row.matches, reliability: row.reliability, outside: row.outside, you }; };
  return { ...headOf(head), page: at, pages, podium: podium.map(line), rows: list.map(line), you: mine ? line(mine) : null };
}
