// POLITICANDO 2026 — MULTIPLAYER, the social layer of the Worker (additive, behind the same MULTIPLAYER_ENABLED switch as worker-multiplayer.js, which calls it):
//   · presence: a heartbeat (POST /api/mp/presence) with four states — online, in-game, unavailable, offline — read only while the heartbeat is FRESH (two minutes); privacy settings decide who sees what
//   · matchmaking: stored requests that go on with the game closed (worker-mp-search.js), counted only while they are open; the switch to the AI is always the player's own choice
//   · blocks, reports, quick messages and reactions inside a match (with anybody); the free text is only between friends, in worker-mp-chat.js
//   · the season ranking (rating by results only, never by games started or money), reliability, the personal statistics
//   · private tournaments of 4, 8 or 16 friends on the same 1-against-1 engine, with a bracket whose every tie is a real match
//   · the periodic sweep (expiry of lobbies that never started, of invitations and challenges, retention) and the erasure of an account (purgeMultiplayerUser)
// Nothing here changes the rules of a duel: the engine of duel/ and the authority of the server stay as they are.
import { forfeit, newMatchConfig, normalizePlayer, partiesClash } from './duel/duel-engine.js';
import { SEARCH, SEARCH_SCHEMA, searchRoutes, sweepSearches } from './worker-mp-search.js';
import { finishWithWinner as finishTracks } from './worker-mp-tracks.js';
import { LIVE_LOBBY_MINUTES } from './duel/duel-rules.js';
import { assertReaction, evidenceStatement, reactionsOf, purgeChat, sweepChat, UNREAD_SQL } from './worker-mp-chat.js';
import { prizeStatements, SEASON_PRIZES } from './worker-mp-season.js';
import { ARCHIVE_SCHEMA, archiveSeasons, forgetInArchive, isArchived, seasonHistory, seasonList, winnersOf } from './worker-mp-archive.js';
import { LOGO_SCHEMA, sweepLogos } from './worker-mp-logos.js';
import { phaseOf, SEASON_HOUR, SEASON_ONE, seasonNumberAt, seasonWindow } from './src/data/season-clock.js';
import { qaUsers } from './worker-qa-mark.js';
import { payClubGoal } from './worker-mp-club-goal.js';
import { QUICK_MESSAGES, REACTIONS } from './src/data/reactions.js';
import { nameOf, namesOfMany, userByName, withPublicNames } from './worker-profile.js';   // every name is the PUBLIC one: the login never leaves the account
export { namesOfMany };

export class HttpError extends Error { constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; } }
export const fail = (status, message, extra) => { throw new HttpError(status, message, extra); };

export const SOCIAL_SCHEMA = [
  ...SEARCH_SCHEMA, ...ARCHIVE_SCHEMA, ...LOGO_SCHEMA,
  'CREATE TABLE IF NOT EXISTS mp_settings (user_id TEXT PRIMARY KEY, presence TEXT NOT NULL DEFAULT \'friends\', last_seen INTEGER NOT NULL DEFAULT 1, activity INTEGER NOT NULL DEFAULT 1, ranking INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS mp_presence (user_id TEXT PRIMARY KEY, state TEXT NOT NULL, match_id TEXT, seen_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS mp_queue (user_id TEXT PRIMARY KEY, key TEXT NOT NULL, config TEXT NOT NULL, setup TEXT NOT NULL, joined_at TEXT NOT NULL, refreshed_at TEXT NOT NULL, matched_match_id TEXT)',
  'CREATE INDEX IF NOT EXISTS mp_queue_key ON mp_queue (key, refreshed_at)',
  'CREATE TABLE IF NOT EXISTS mp_blocks (blocker TEXT NOT NULL, blocked TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (blocker, blocked))',
  'CREATE TABLE IF NOT EXISTS mp_reports (id TEXT PRIMARY KEY, reporter TEXT NOT NULL, reported TEXT NOT NULL, match_id TEXT, reason TEXT NOT NULL, note TEXT, at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS mp_quick (id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL, seat TEXT NOT NULL, code TEXT NOT NULL, event_id INTEGER, at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS mp_quick_match ON mp_quick (match_id, id)',
  'CREATE TABLE IF NOT EXISTS mp_ratings (user_id TEXT NOT NULL, season TEXT NOT NULL, rating INTEGER NOT NULL DEFAULT 1000, played INTEGER NOT NULL DEFAULT 0, won INTEGER NOT NULL DEFAULT 0, lost INTEGER NOT NULL DEFAULT 0, completed INTEGER NOT NULL DEFAULT 0, abandoned INTEGER NOT NULL DEFAULT 0, ranked INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, season))',
  'CREATE TABLE IF NOT EXISTS mp_rating_log (match_id TEXT PRIMARY KEY, season TEXT NOT NULL, a_user TEXT, b_user TEXT, delta_a INTEGER NOT NULL, delta_b INTEGER NOT NULL, counted INTEGER NOT NULL, reason TEXT, at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS mp_tournaments (id TEXT PRIMARY KEY, owner_id TEXT, name TEXT NOT NULL, size INTEGER NOT NULL, status TEXT NOT NULL, config TEXT NOT NULL, seed TEXT NOT NULL, round INTEGER NOT NULL DEFAULT 0, code_hash TEXT, created_at TEXT NOT NULL, started_at TEXT, finished_at TEXT, winner_slot INTEGER, updated_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS mp_tournament_players (tournament_id TEXT NOT NULL, slot INTEGER NOT NULL, user_id TEXT, name TEXT NOT NULL, setup TEXT NOT NULL, status TEXT NOT NULL, joined_at TEXT NOT NULL, PRIMARY KEY (tournament_id, slot))',
  'CREATE UNIQUE INDEX IF NOT EXISTS mp_tournament_user ON mp_tournament_players (tournament_id, user_id) WHERE user_id IS NOT NULL',
  'CREATE TABLE IF NOT EXISTS mp_tournament_matches (tournament_id TEXT NOT NULL, round INTEGER NOT NULL, pos INTEGER NOT NULL, match_id TEXT, a_slot INTEGER, b_slot INTEGER, winner_slot INTEGER, status TEXT NOT NULL, start_by TEXT, PRIMARY KEY (tournament_id, round, pos))',
  'CREATE TABLE IF NOT EXISTS mp_tournament_invites (tournament_id TEXT NOT NULL, user_id TEXT NOT NULL, from_user TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (tournament_id, user_id))'
];

// ---------- the numbers (all declared, none hidden) ----------
export const SOCIAL = Object.freeze({
  presenceFreshSeconds: 120, heartbeatSeconds: 45,
  queueFreshSeconds: SEARCH.liveFreshSeconds, queueWaits: SEARCH.waits, searchDays: SEARCH.days, searchDefaultDays: SEARCH.defaultDays,
  readyExpireHours: 36, lobbyExpireHours: 72, inviteGraceDays: 7,
  retention: { snapshotsDays: 30, eventsDays: 120, finishedMatchesDays: 540, requestsDays: 3, challengesDays: 60, tournamentsDays: 540, reportsDays: 365 },
  rating: { start: 1000, k: 24, abandonPenalty: 10, pairWindowDays: 7, pairMax: 2, minWeeksShare: 1 / 3, rankedMinGames: 3, minReliability: 50, activityPerMatch: 3, activityCap: 45, reliabilityWeight: 0.4, pointsWeight: 0.75 },
  // the ranking of the season opens and closes with the Politicando Pass (src/data/season-clock.js: one calendar for both); the permanent «world» ranking never restarts
  season: { days: SEASON_ONE.days, epoch: SEASON_ONE.startsAt, awards: 10 },
  tournament: { sizes: [4, 8, 16], startByHours: 48, maxActive: 3, inviteDays: 7 }
});
export { QUICK_MESSAGES };
export const QUICK_REACTIONS = Object.freeze(Object.fromEntries(REACTIONS.map(item => [item.id, item.name])));
export const REPORT_REASONS = Object.freeze({ offensivo: 'Linguaggio o nomi offensivi', minacce: 'Minacce o molestie', abuso: 'Comportamento scorretto in partita', imbroglio: 'Partita truccata o concordata', spam: 'Messaggi ripetuti o pubblicità', altro: 'Altro' });

const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async text => hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
const randomHex = bytes => hex(crypto.getRandomValues(new Uint8Array(bytes)));
const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const newCode = () => { const bytes = crypto.getRandomValues(new Uint8Array(10)); const raw = [...bytes].map(b => CODE_ALPHABET[b % 32]).join(''); return `${raw.slice(0, 5)}-${raw.slice(5)}`; };
const normCode = text => String(text ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
const plusH = (iso, hours) => new Date(Date.parse(iso) + hours * 3600000).toISOString();
const plusS = (iso, seconds) => new Date(Date.parse(iso) + seconds * 1000).toISOString();
const parse = text => { try { return JSON.parse(text); } catch { return null; } };
const secondsBetween = (later, earlier) => (Date.parse(later) - Date.parse(earlier)) / 1000;
const MATCH_ID = /^[a-z0-9]{12,32}$/;
const idOf = text => /^[a-z0-9]{8,32}$/.test(String(text ?? '')) ? String(text) : null;
const tableExists = async (db, name) => Boolean(await db.prepare("SELECT 1 AS one FROM sqlite_master WHERE type = 'table' AND name = ?").bind(name).first());
export const SEASON_WORLD = 'world';
const legacySeasonOf = iso => { const d = new Date(iso); return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`; };
export const seasonIndex = iso => seasonNumberAt(Date.parse(iso)) - 1;   // -1 before Season 1
// «S1», «S2»…: the seasons of src/data/season-clock.js, from the epoch; before the epoch the old quarter name is kept (so the rows of the first version stay readable)
export const seasonOf = iso => { const index = seasonIndex(iso); return index >= 0 ? `S${index + 1}` : legacySeasonOf(iso); };
export const SEASON_ID = /^(world|S\d{1,3}|\d{4}-Q[1-4])$/;
export const seasonRange = id => { const m = /^S(\d{1,3})$/.exec(id); if (!m) return null; if (Number(m[1]) < 1) return null; const { startsAt, endsAt } = seasonWindow(Number(m[1])); return { start: new Date(startsAt).toISOString(), end: new Date(endsAt).toISOString() }; };

// ---------- settings, blocks ----------
export async function settingsOf(db, userId) {
  const row = await db.prepare('SELECT presence, last_seen, activity, ranking FROM mp_settings WHERE user_id = ?').bind(userId).first();
  return { presence: row?.presence === 'nobody' ? 'nobody' : 'friends', lastSeen: row ? Boolean(row.last_seen) : true, activity: row ? Boolean(row.activity) : true, ranking: row ? Boolean(row.ranking) : true };
}
export async function isBlocked(db, a, b) {
  return Boolean(await db.prepare('SELECT 1 AS one FROM mp_blocks WHERE (blocker = ? AND blocked = ?) OR (blocker = ? AND blocked = ?)').bind(a, b, b, a).first());
}
const BLOCKED_TEXT = 'Non puoi interagire con questo giocatore.';
export async function assertNotBlocked(db, a, b) { if (await isBlocked(db, a, b)) fail(403, BLOCKED_TEXT, { code: 'blocked' }); }
const pairOf = (a, b) => (a < b ? [a, b] : [b, a]);
// a block, however it is asked for (the button, or the box in a report): the friendship, the requests and the challenges between the two end with it
const blockStatements = (db, me, other, at) => [
  db.prepare('INSERT OR IGNORE INTO mp_blocks (blocker, blocked, at) VALUES (?, ?, ?)').bind(me, other, at),
  db.prepare('DELETE FROM mp_friends WHERE user_a = ? AND user_b = ?').bind(...pairOf(me, other)),
  ...['mp_friend_requests', 'mp_challenges'].map(table => db.prepare(`UPDATE ${table} SET status = 'cancelled', updated_at = ? WHERE ((from_user = ? AND to_user = ?) OR (from_user = ? AND to_user = ?)) AND status = 'pending'`).bind(at, me, other, other, me))
];
// ---------- batched reads (one query per chunk instead of one per friend) ----------
// D1 accepts at most 100 bound values in a statement: the ids go in chunks of 40 (the blocks query uses them twice). The answers are the same as the single-row helpers above, row for row.
const CHUNK = 40;
const chunksOf = (list, size = CHUNK) => { const out = []; for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size)); return out; };
const marks = list => list.map(() => '?').join(',');
// who, among `ids`, is blocked with `viewer` in EITHER direction (the same rule as isBlocked)
export async function blockedAmong(db, viewer, ids) {
  const out = new Set(); const unique = [...new Set(ids.filter(Boolean))];
  for (const part of chunksOf(unique)) {
    const rows = (await db.prepare(`SELECT blocker, blocked FROM mp_blocks WHERE (blocker = ? AND blocked IN (${marks(part)})) OR (blocked = ? AND blocker IN (${marks(part)}))`).bind(viewer, ...part, viewer, ...part).all()).results ?? [];
    for (const row of rows) out.add(row.blocker === viewer ? row.blocked : row.blocker);
  }
  return out;
}
export async function settingsOfMany(db, ids) {
  const out = new Map(); const unique = [...new Set(ids.filter(Boolean))];
  for (const part of chunksOf(unique, 90)) for (const row of (await db.prepare(`SELECT user_id, presence, last_seen, activity, ranking FROM mp_settings WHERE user_id IN (${marks(part)})`).bind(...part).all()).results ?? []) out.set(row.user_id, { presence: row.presence === 'nobody' ? 'nobody' : 'friends', lastSeen: Boolean(row.last_seen), activity: Boolean(row.activity), ranking: Boolean(row.ranking) });
  for (const id of unique) if (!out.has(id)) out.set(id, { presence: 'friends', lastSeen: true, activity: true, ranking: true });
  return out;
}
// presenceFor for many people at once: the same three rules (blocked = offline with no last access, «nobody» = offline, only a fresh beat is online)
export async function presenceForMany(db, viewerId, ids, at, { blocked = null, settings = null } = {}) {
  const unique = [...new Set(ids.filter(Boolean))];
  const blockedSet = blocked ?? await blockedAmong(db, viewerId, unique);
  const settingsMap = settings ?? await settingsOfMany(db, unique);
  const rows = new Map();
  for (const part of chunksOf(unique, 90)) for (const row of (await db.prepare(`SELECT user_id, state, match_id, seen_at FROM mp_presence WHERE user_id IN (${marks(part)})`).bind(...part).all()).results ?? []) rows.set(row.user_id, row);
  const out = new Map();
  for (const id of unique) {
    if (blockedSet.has(id)) { out.set(id, { state: 'offline', lastSeen: null }); continue; }
    const set = settingsMap.get(id), row = rows.get(id);
    const fresh = Boolean(row) && secondsBetween(at, row.seen_at) <= SOCIAL.presenceFreshSeconds;
    if (set.presence === 'nobody') out.set(id, { state: 'offline', lastSeen: null });
    else if (!fresh) out.set(id, { state: 'offline', lastSeen: set.lastSeen && row ? row.seen_at : null });
    else out.set(id, { state: row.state === 'busy' ? 'unavailable' : row.match_id ? 'in-game' : 'online', lastSeen: null });
  }
  return out;
}
// the latest finished matches (at most `take`) of each person, in ONE window query per chunk
export async function recentFinishedOf(db, ids, take = 3) {
  const out = new Map(); const unique = [...new Set(ids.filter(Boolean))];
  for (const part of chunksOf(unique, 90)) {
    const rows = (await db.prepare(`SELECT user_id, winner, seat, at, config FROM (SELECT p.user_id AS user_id, m.winner_seat AS winner, p.seat AS seat, m.finished_at AS at, m.config AS config, ROW_NUMBER() OVER (PARTITION BY p.user_id ORDER BY m.finished_at DESC) AS rn FROM mp_matches m JOIN mp_players p ON p.match_id = m.id WHERE p.user_id IN (${marks(part)}) AND m.status = 'finished') WHERE rn <= ${Number(take) | 0}`).bind(...part).all()).results ?? [];
    for (const row of rows) (out.get(row.user_id) ?? out.set(row.user_id, []).get(row.user_id)).push(row);
  }
  return out;
}

// ---------- presence ----------
// What `viewer` may know about `userId`: only a fresh heartbeat counts, and only when the person allowed it. «nobody» looks exactly like offline, with no last access.
export async function presenceFor(db, viewerId, userId, at) {
  if (await isBlocked(db, viewerId, userId)) return { state: 'offline', lastSeen: null };
  const settings = await settingsOf(db, userId);
  const row = await db.prepare('SELECT state, match_id, seen_at FROM mp_presence WHERE user_id = ?').bind(userId).first();
  const fresh = Boolean(row) && secondsBetween(at, row.seen_at) <= SOCIAL.presenceFreshSeconds;
  if (settings.presence === 'nobody') return { state: 'offline', lastSeen: null };
  if (!fresh) return { state: 'offline', lastSeen: settings.lastSeen && row ? row.seen_at : null };
  return { state: row.state === 'busy' ? 'unavailable' : row.match_id ? 'in-game' : 'online', lastSeen: null };
}
async function onlineCount(db, at) {
  const since = plusS(at, -SOCIAL.presenceFreshSeconds);
  return Number((await db.prepare('SELECT COUNT(*) AS n FROM mp_presence WHERE seen_at >= ?').bind(since).first())?.n ?? 0);
}
// The counters of the hub, in one answer: what waits for the player, and the two real numbers of the moment.
// what the meeting of two requests needs to know about the players (worker-mp-search.js)
const pairingOf = helpers => ({ isBlocked, partiesClash, activeCount: helpers.activeCount, maxActive: helpers.MAX_ACTIVE, nameOf, randomHex });
export async function hubCounters(db, userId, at) {
  // ONE statement with a counting subquery per number (it used to be seven round trips to D1)
  const own = (await tableExists(db, 'mp_tracks'))
    ? " + (SELECT COUNT(*) FROM mp_players p JOIN mp_matches m ON m.id = p.match_id JOIN mp_tracks k ON k.match_id = m.id AND k.seat = p.seat WHERE p.user_id = ?1 AND m.status = 'running' AND k.status = 'running' AND NOT EXISTS (SELECT 1 FROM mp_turns t WHERE t.match_id = m.id AND t.week = k.week AND t.seat = p.seat AND t.status = 'confirmed'))"
    : '';
  const row = await db.prepare(`SELECT
    (SELECT COUNT(*) FROM mp_friend_requests WHERE to_user = ?1 AND status = 'pending') AS friendRequests,
    (SELECT COUNT(*) FROM mp_challenges WHERE to_user = ?1 AND status = 'pending' AND expires_at > ?2) AS challenges,
    (SELECT COUNT(*) FROM mp_tournament_invites WHERE user_id = ?1 AND status = 'pending') AS tournamentInvites,
    ((SELECT COUNT(*) FROM mp_players p JOIN mp_matches m ON m.id = p.match_id WHERE p.user_id = ?1 AND m.status = 'running' AND m.config NOT LIKE '%"resolution":"tracks"%' AND NOT EXISTS (SELECT 1 FROM mp_turns t WHERE t.match_id = m.id AND t.week = m.week AND t.seat = p.seat AND t.status = 'confirmed'))${own}) AS turnsToPlay,
    (SELECT COUNT(*) FROM mp_presence WHERE seen_at >= ?3) AS online,
    (SELECT COUNT(*) FROM mp_searches WHERE status = 'searching' AND expires_at > ?2 AND (live = 0 OR refreshed_at >= ?4)) AS searching,
    (SELECT COUNT(*) FROM mp_searches WHERE user_id = ?1 AND status = 'searching' AND expires_at > ?2) AS mySearch,
    (SELECT COUNT(*) FROM mp_searches s JOIN mp_matches m ON m.id = s.match_id WHERE s.user_id = ?1 AND s.status = 'matched' AND s.seen_at IS NULL AND m.status = 'ready') AS searchFound,
    (SELECT COUNT(*) FROM mp_searches WHERE user_id = ?1 AND status IN ('expired', 'invalid') AND seen_at IS NULL) AS searchClosed,
    ${UNREAD_SQL} AS chatUnread`).bind(userId, at, plusS(at, -SOCIAL.presenceFreshSeconds), plusS(at, -SOCIAL.queueFreshSeconds)).first();
  const n = key => Number(row?.[key] ?? 0);
  // a match of personal tracks (the second term of turnsToPlay): it is the player's turn while his own track runs and the week has no confirmed plan
  return { friendRequests: n('friendRequests'), challenges: n('challenges'), tournamentInvites: n('tournamentInvites'), turnsToPlay: n('turnsToPlay'), online: n('online'), searching: n('searching'), mySearch: n('mySearch'), searchFound: n('searchFound'), searchClosed: n('searchClosed'), chatUnread: n('chatUnread') };
}

// ---------- ranking ----------
const expectedScore = (mine, theirs) => 1 / (1 + 10 ** ((theirs - mine) / 400));
async function ratingRow(db, userId, season, at) {
  await db.prepare('INSERT OR IGNORE INTO mp_ratings (user_id, season, rating, updated_at) VALUES (?, ?, ?, ?)').bind(userId, season, SOCIAL.rating.start, at).run();
  return db.prepare('SELECT * FROM mp_ratings WHERE user_id = ? AND season = ?').bind(userId, season).first();
}
const reliabilityOf = row => { const done = Number(row?.completed ?? 0), left = Number(row?.abandoned ?? 0); return done + left === 0 ? null : Math.round(done / (done + left) * 100); };
// After a match between two accounts: the counters of both, and — only for a competitive match — the rating. Applied once per match (the log row), refused with a stated reason when it could be farmed.
// The register of the valid matches and the goal of the week of the clubs it moved. What is not written now is written by the sweep and by the page of the club (the vouchers have one id each: never twice).
export async function playDone(db, matchId, engine) {
  try { const { recordPlay } = await import('./worker-mp-plays.js'), done = await recordPlay(db, matchId, engine); for (const club of done?.clubs ?? []) await payClubGoal(db, club, done.at); }
  catch (error) { console.error('registro partite', String(error?.message ?? error).slice(0, 160)); }
}
export async function afterMatchFinished(db, matchId, at) {
  const match = await db.prepare('SELECT * FROM mp_matches WHERE id = ?').bind(matchId).first();
  if (!match || !['finished', 'abandoned'].includes(match.status)) return { counted: false, reason: 'not-finished' };
  const players = (await db.prepare('SELECT seat, user_id, kind FROM mp_players WHERE match_id = ? ORDER BY seat').bind(matchId).all()).results ?? [];
  const config = parse(match.config) ?? {};
  const humans = players.filter(item => item.kind === 'human' && item.user_id);
  const state = parse(match.state);
  const result = parse(match.result);
  const tracks = result?.kind === 'tracks';
  const reason = state?.winner?.reason ?? null;
  const loserSeat = match.winner_seat ? (match.winner_seat === 'A' ? 'B' : 'A') : null;
  let outcome = { counted: false, reason: 'not-human' };
  if (match.status === 'finished' && humans.length === 2 && players.length === 2) {
    const [a, b] = players;
    const season = seasonOf(match.finished_at ?? at);
    // everything is computed first and written in ONE transaction, the line of the log last: a statement counts only if that line is not there yet, so a call repeated (or two together) counts once, and one cut half way counts nothing
    if (await db.prepare('SELECT 1 AS yes FROM mp_rating_log WHERE match_id = ?').bind(matchId).first()) { await tournamentAfterMatch(db, matchId, match, players, at); return { counted: false, reason: 'already' }; }
    const writes = [], NEW = 'NOT EXISTS (SELECT 1 FROM mp_rating_log WHERE match_id = ?)';
    // «inattivita»: the one who never played a week of a match of tracks is a quitter like the one who forfeits
    const quitters = ['abbandono', 'forfait', 'inattivita'].includes(reason);
    const scopes = [season, SEASON_WORLD];
    const rows = {};
    for (const scope of scopes) for (const player of [a, b]) rows[`${scope}:${player.seat}`] = await ratingRow(db, player.user_id, scope, at);
    // counters (every human match, friendly or competitive), in the season and in the permanent ranking
    for (const scope of scopes) for (const player of [a, b]) {
      const quit = quitters && player.seat === loserSeat;
      writes.push(db.prepare(`UPDATE mp_ratings SET played = played + 1, won = won + ?, lost = lost + ?, completed = completed + ?, abandoned = abandoned + ?, updated_at = ? WHERE user_id = ? AND season = ? AND ${NEW}`).bind(match.winner_seat === player.seat ? 1 : 0, match.winner_seat && match.winner_seat !== player.seat ? 1 : 0, quit ? 0 : 1, quit ? 1 : 0, at, player.user_id, scope, matchId));
    }
    let why = null;
    if (!config.rules?.ranked) why = 'amichevole';
    else {
      const weeksNeeded = Math.max(2, Math.ceil((config.weeks ?? 6) * SOCIAL.rating.minWeeksShare));
      const since = plusH(at, -24 * SOCIAL.rating.pairWindowDays);
      const recent = Number((await db.prepare("SELECT COUNT(*) AS n FROM mp_rating_log WHERE counted = 1 AND match_id <> ? AND ((a_user = ? AND b_user = ?) OR (a_user = ? AND b_user = ?)) AND at >= ?").bind(matchId, a.user_id, b.user_id, b.user_id, a.user_id, since).first())?.n ?? 0);
      if (tracks) {
        // a match of tracks counts when somebody really reached the goal, or when both tracks went far enough to be compared (the weeks played never decide the winner, but a one-week comparison is noise)
        const played = { A: result.tracks?.A?.played ?? 0, B: result.tracks?.B?.played ?? 0 };
        if (reason === 'obiettivo') why = null;
        else if (reason === 'punti') why = Math.min(played.A, played.B) < weeksNeeded ? 'partita-troppo-breve' : null;
        else why = Math.max(played.A, played.B) < weeksNeeded ? 'partita-troppo-breve' : null;
      } else if (quitters && Math.max(0, (state?.winner?.week ?? match.week)) < weeksNeeded) why = 'partita-troppo-breve';
      if (!why && recent >= SOCIAL.rating.pairMax) why = 'coppia-ripetuta';
    }
    let deltaA = 0, deltaB = 0;
    if (!why) {
      // a win by points at the deadline is a weaker signal than a goal reached: the rating moves by pointsWeight of the usual step
      const weight = tracks && reason === 'punti' ? SOCIAL.rating.pointsWeight : 1;
      for (const scope of scopes) {
        const ra = Number(rows[`${scope}:${a.seat}`].rating), rb = Number(rows[`${scope}:${b.seat}`].rating);
        const scoreA = !match.winner_seat ? 0.5 : match.winner_seat === a.seat ? 1 : 0;   // (a match without a length can end level: nobody won, and seat A did not lose)
        let da = Math.round(SOCIAL.rating.k * weight * (scoreA - expectedScore(ra, rb)));
        let dbb = -da;
        if (quitters) { if (a.seat === loserSeat) da -= SOCIAL.rating.abandonPenalty; else dbb -= SOCIAL.rating.abandonPenalty; }
        for (const [player, delta] of [[a, da], [b, dbb]]) writes.push(db.prepare(`UPDATE mp_ratings SET rating = rating + ?, ranked = ranked + 1, updated_at = ? WHERE user_id = ? AND season = ? AND ${NEW}`).bind(delta, at, player.user_id, scope, matchId));
        if (scope === season) { deltaA = da; deltaB = dbb; }
      }
    }
    writes.push(db.prepare('INSERT OR IGNORE INTO mp_rating_log (match_id, season, a_user, b_user, delta_a, delta_b, counted, reason, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(matchId, season, a.user_id, b.user_id, deltaA, deltaB, why ? 0 : 1, why ?? 'valida', at));
    await db.batch(writes);
    outcome = { counted: !why, reason: why ?? 'valida', deltaA, deltaB };
  }
  await playDone(db, matchId, 'duello');
  await tournamentAfterMatch(db, matchId, match, players, at);
  return outcome;
}

// The combined score (published): the Elo rating already holds the results and the quality of the opponents; to it are added the effective competitive activity (a few points per valid ranked match, with a
// ceiling: farming does not pay) and a reliability adjustment (a share of the abandoned matches is taken away). It is computed from the stored counters, never typed by anybody.
export const scoreOf = row => {
  const rel = reliabilityOf(row);
  const activity = Math.min(SOCIAL.rating.activityCap, SOCIAL.rating.activityPerMatch * Number(row?.ranked ?? 0));
  const adjustment = rel === null ? 0 : -Math.round((100 - rel) * SOCIAL.rating.reliabilityWeight);
  const rating = Number(row?.rating ?? SOCIAL.rating.start);
  return { rating, activity, adjustment, score: rating + activity + adjustment };
};
const RANKING_TEXT = `Il punteggio nasce dal risultato delle partite competitive contro un altro giocatore e dalla forza degli avversari battuti (rating), più un piccolo bonus di attività effettiva (con un tetto) e una correzione per l’affidabilità. Non conta quante partite inizi né quanto spendi: le coppie che giocano troppe volte tra loro, le partite troppo brevi e quelle abbandonate subito non fanno punti. La classifica di stagione dura ${SEASON_ONE.days} giorni e si chiude alle ${SEASON_HOUR.hour}:${SEASON_HOUR.minute}, ora italiana; quella mondiale non si azzera.`;
// THE BOARD, a page at a time: whoever is entitled is in it and can be reached, without a limit. The place of each one is worked out by the database over the whole ranking with the numbers of scoreOf and the order of finalStandings (the
// one of the prizes), so that a page never says a place of its own. `from`–`to`: the places wanted; the row of `userId` comes in any case, with `total`.
const REL = '(CASE WHEN r.completed + r.abandoned = 0 THEN NULL ELSE CAST(CAST(r.completed AS REAL) / (r.completed + r.abandoned) * 100 + 0.5 AS INTEGER) END)';
const BOARD = `WITH able AS (SELECT r.*, ${REL} AS rel FROM mp_ratings r JOIN users u ON u.id = r.user_id LEFT JOIN mp_settings s ON s.user_id = r.user_id WHERE r.season = ?1 AND r.ranked >= ?2 AND COALESCE(s.ranking, 1) = 1 AND r.user_id NOT IN (SELECT value FROM json_each(?3))),
  scored AS (SELECT *, rating + MIN(${Number(SOCIAL.rating.activityCap)}, ${Number(SOCIAL.rating.activityPerMatch)} * ranked) - (CASE WHEN rel IS NULL THEN 0 ELSE CAST((100 - rel) * ${Number(SOCIAL.rating.reliabilityWeight)} + 0.5 AS INTEGER) END) AS score FROM able WHERE rel IS NULL OR rel >= ${Number(SOCIAL.rating.minReliability)} OR played < 5),
  placed AS (SELECT *, ROW_NUMBER() OVER (ORDER BY score DESC, won DESC, user_id) AS position, COUNT(*) OVER () AS total FROM scored)`;
export async function boardPage(db, season, { userId = '', from = 1, to = 50 } = {}) {
  const list = (await db.prepare(`${BOARD} SELECT * FROM placed WHERE position BETWEEN ?4 AND ?5 OR user_id = ?6 ORDER BY position`).bind(season, SOCIAL.rating.rankedMinGames, JSON.stringify([...await qaUsers(db)]), from, to, userId).all()).results ?? [];
  const total = list[0] ? Number(list[0].total) : from > 1 ? Number((await db.prepare(`${BOARD} SELECT COUNT(*) AS n FROM placed`).bind(season, SOCIAL.rating.rankedMinGames, JSON.stringify([...await qaUsers(db)])).first())?.n ?? 0) : 0;
  return { rows: list.filter(row => row.position >= from && row.position <= to), mine: list.find(row => row.user_id === userId) ?? null, total };
}
// The final order of a season for its archive: first who is in the ranking, in the order of the board and of the prizes; then who played valid competitive matches without the numbers to enter it, with the reason. Without a limit.
// Who chose not to appear in the rankings is not written: only how many they are.
export async function finalStandings(db, season) {
  const all = (await db.prepare('SELECT r.*, COALESCE(s.ranking, 1) AS shown FROM mp_ratings r JOIN users u ON u.id = r.user_id LEFT JOIN mp_settings s ON s.user_id = r.user_id WHERE r.season = ? AND r.ranked >= 1').bind(season).all()).results ?? [], tests = await qaUsers(db);
  const list = all.filter(row => Number(row.shown) === 1 && !tests.has(row.user_id)).map(row => { const reliability = reliabilityOf(row), outside = row.ranked < SOCIAL.rating.rankedMinGames ? 'poche-partite' : reliability !== null && reliability < SOCIAL.rating.minReliability && row.played >= 5 ? 'affidabilita' : null;
    return { userId: row.user_id, ...scoreOf(row), played: row.played, won: row.won, lost: row.lost, matches: row.ranked, reliability, outside }; });
  list.sort((x, y) => Number(Boolean(x.outside)) - Number(Boolean(y.outside)) || y.score - x.score || y.won - x.won || (x.userId < y.userId ? -1 : 1));
  return { list, hidden: all.filter(row => Number(row.shown) !== 1 && !tests.has(row.user_id)).length };
}
const PAGE = 50, PAGE_MAX = 100;
// Which places a request wants: ?from=51&limit=50 (fifty from the first when it does not say).
export const pageAsked = query => { const n = (key, fallback, max) => { const value = Number(query?.get?.(key)); return Number.isInteger(value) && value >= 1 ? Math.min(max, value) : fallback; }, from = n('from', 1, 1_000_000); return { from, to: from + n('limit', PAGE, PAGE_MAX) - 1 }; };
export async function rankingBoard(db, userId, season, at, { from = 1, to = PAGE } = {}) {
  const page = await boardPage(db, season, { userId, from, to }), names = await namesOfMany(db, [...page.rows, page.mine].filter(Boolean).map(row => row.user_id));
  const line = row => ({ position: Number(row.position), username: names.get(row.user_id), rating: row.rating, score: scoreOf(row).score, played: row.played, won: row.won, lost: row.lost, reliability: reliabilityOf(row), you: row.user_id === userId }), board = page.rows.map(line);
  const mine = await db.prepare('SELECT * FROM mp_ratings WHERE user_id = ? AND season = ?').bind(userId, season).first(), position = page.mine ? Number(page.mine.position) : null;
  // why somebody is not in it, in one word: the page says it
  const shown = Number((await db.prepare('SELECT ranking FROM mp_settings WHERE user_id = ?').bind(userId).first())?.ranking ?? 1) === 1, able = Number(mine?.ranked ?? 0) >= SOCIAL.rating.rankedMinGames, why = position ? null : !shown ? 'nascosto' : !able ? 'poche-partite' : (await qaUsers(db)).has(userId) ? 'prova' : 'affidabilita';
  const parts = scoreOf(mine ?? { rating: SOCIAL.rating.start, ranked: 0 });
  const range = seasonRange(season);
  const given = (await db.prepare('SELECT position, badge, user_id FROM mp_season_awards WHERE season = ? ORDER BY position').bind(season).all().catch(() => ({ results: [] }))).results ?? [], winners = await namesOfMany(db, given.map(row => row.user_id));
  const awards = given.map(row => ({ position: row.position, badge: row.badge, username: winners.get(row.user_id) ?? null }));
  return {
    season, scope: season === SEASON_WORLD ? 'world' : 'season', range, state: range ? phaseOf(Date.parse(at), { startsAt: Date.parse(range.start), endsAt: Date.parse(range.end) }) : null, daysLeft: range && seasonOf(at) === season ? Math.max(0, Math.ceil((Date.parse(range.end) - Date.parse(at)) / 86400000)) : null,
    rules: { minGames: SOCIAL.rating.rankedMinGames, start: SOCIAL.rating.start, k: SOCIAL.rating.k, activityPerMatch: SOCIAL.rating.activityPerMatch, activityCap: SOCIAL.rating.activityCap, reliabilityWeight: SOCIAL.rating.reliabilityWeight, pointsWeight: SOCIAL.rating.pointsWeight, seasonDays: SOCIAL.season.days, text: RANKING_TEXT },
    board, total: page.total, own: page.mine ? line(page.mine) : null, awards, prizes: season === SEASON_WORLD ? [] : SEASON_PRIZES,
    you: mine ? { rating: mine.rating, ...parts, played: mine.played, won: mine.won, lost: mine.lost, ranked: mine.ranked, reliability: reliabilityOf(mine), position, why, needed: Math.max(0, SOCIAL.rating.rankedMinGames - mine.ranked) } : { rating: SOCIAL.rating.start, ...parts, played: 0, won: 0, lost: 0, ranked: 0, reliability: null, position: null, why, needed: SOCIAL.rating.rankedMinGames },
    at
  };
}
// At the end of a season the first ten of the board (fewer, when fewer are eligible) receive the prizes of data/chests.js: chests and vouchers in the deposit of the account, a title of the season, and for the first one the objects of the
// champion. Nothing of it enters a match. ONCE for each season: the row of position 0 is written first by one run only, and every other statement of the same batch exists only if that row is of this run; two sweeps
// at the same moment, or a retry, find it taken. An hour after the end, so that the matches closed in the last minute are counted. The permanent «world» ranking gives nothing.
export const SEASON_BADGES = Object.freeze(['stagione-oro', 'stagione-argento', 'stagione-bronzo']);
export async function awardSeasons(db, at) {
  const current = seasonIndex(plusH(at, -1));
  let given = 0;
  await archiveSeasons(db, at, season => finalStandings(db, season));   // first the final ranking is written for good, then the prizes follow that very order
  for (let index = Math.max(0, current - 3); index < current; index++) {
    const id = `S${index + 1}`;
    if (await db.prepare('SELECT 1 AS one FROM mp_season_awards WHERE season = ? LIMIT 1').bind(id).first() || !await isArchived(db, id)) continue;
    const top = await winnersOf(db, id, SOCIAL.season.awards), run = top.length ? `_run:${randomHex(8)}` : '_nobody';
    const mine = { sql: 'EXISTS (SELECT 1 FROM mp_season_awards WHERE season = ? AND position = 0 AND user_id = ?)', params: [id, run] };
    const batch = [db.prepare("INSERT OR IGNORE INTO mp_season_awards (season, position, user_id, rating, badge, at) VALUES (?, 0, ?, 0, 'nessuno', ?)").bind(id, run, at)];
    for (const { position, userId, score } of top) {
      batch.push(db.prepare(`INSERT OR IGNORE INTO mp_season_awards (season, position, user_id, rating, badge, at) SELECT ?, ?, ?, ?, ?, ? WHERE ${mine.sql}`).bind(id, position, userId, score, SEASON_BADGES[position - 1] ?? 'stagione-dieci', at, ...mine.params));
      batch.push(...await prizeStatements(db, { season: id, position, userId, at, when: mine }));
    }
    const done = await db.batch(batch);
    if (done[0]?.meta?.changes) given += top.length;
  }
  return given;
}

// The personal statistics: only what the finished matches hold.
export async function myStats(db, userId) {
  const rows = (await db.prepare("SELECT m.id, m.mode, m.status, m.winner_seat, m.finished_at, m.config, m.state, p.seat FROM mp_matches m JOIN mp_players p ON p.match_id = m.id WHERE p.user_id = ? AND m.status IN ('finished','abandoned') ORDER BY m.finished_at DESC LIMIT 200").bind(userId).all()).results ?? [];
  const started = Number((await db.prepare("SELECT COUNT(*) AS n FROM mp_players p JOIN mp_matches m ON m.id = p.match_id WHERE p.user_id = ? AND m.status <> 'lobby'").bind(userId).first())?.n ?? 0);
  // the totals are of every match, however many; the list above is the latest two hundred (records, opponents, games)
  const all = await db.prepare(`SELECT COUNT(*) AS completed, SUM(CASE WHEN m.winner_seat = p.seat THEN 1 ELSE 0 END) AS won, SUM(CASE WHEN m.winner_seat IS NOT NULL AND m.winner_seat <> p.seat THEN 1 ELSE 0 END) AS lost, SUM(CASE WHEN m.winner_seat IS NULL THEN 1 ELSE 0 END) AS drawn, SUM(CASE WHEN m.mode = 'human' THEN 1 ELSE 0 END) AS human FROM mp_players p JOIN mp_matches m ON m.id = p.match_id AND m.status = 'finished' WHERE p.user_id = ?`).bind(userId).first();
  const rivals = new Map(((await db.prepare("SELECT o.match_id, o.user_id FROM mp_players p JOIN mp_players o ON o.match_id = p.match_id AND o.seat <> p.seat AND o.user_id IS NOT NULL JOIN mp_matches m ON m.id = p.match_id AND m.status = 'finished' AND m.mode = 'human' WHERE p.user_id = ? ORDER BY m.finished_at DESC LIMIT 200").bind(userId).all()).results ?? []).map(row => [row.match_id, row.user_id])), rivalNames = await namesOfMany(db, [...new Set(rivals.values())]);
  let won = 0, lost = 0, drawn = 0, abandons = 0, streak = 0, bestStreak = 0, fastest = null, widest = null;
  const opponents = new Map();
  for (const row of rows) {
    if (row.status !== 'finished') continue;
    const state = parse(row.state);
    const win = row.winner_seat === row.seat;
    if (!row.winner_seat) { drawn++; continue; }   // a match without a length closed by agreement with equal balances: nobody lost
    if (win) { won++; streak++; bestStreak = Math.max(bestStreak, streak); const weeks = state?.winner?.week ?? null; if (weeks && (!fastest || weeks < fastest.weeks)) fastest = { weeks, matchId: row.id }; const values = state?.winner?.values; if (values) { const gap = Math.abs((values[row.seat] ?? 0) - (values[row.seat === 'A' ? 'B' : 'A'] ?? 0)); if (!widest || gap > widest.gap) widest = { gap: Math.round(gap * 10) / 10, matchId: row.id }; } } else { lost++; streak = 0; }
    if (state?.winner?.reason === 'abbandono' && !win) abandons++;
    if (row.mode === 'human') {
      const rival = rivals.get(row.id);
      if (rival) { const entry = opponents.get(rival) ?? { username: rivalNames.get(rival), won: 0, lost: 0 }; if (win) entry.won++; else entry.lost++; opponents.set(rival, entry); }
    }
  }
  const completed = Number(all?.completed ?? 0), humanGames = Number(all?.human ?? 0); won = Number(all?.won ?? 0); lost = Number(all?.lost ?? 0); drawn = Number(all?.drawn ?? 0);
  const season = seasonOf(new Date().toISOString());
  const rating = await db.prepare('SELECT rating, ranked, played, won, lost, completed, abandoned FROM mp_ratings WHERE user_id = ? AND season = ?').bind(userId, season).first();
  const world = await db.prepare('SELECT rating, ranked, played, won, lost, completed, abandoned FROM mp_ratings WHERE user_id = ? AND season = ?').bind(userId, SEASON_WORLD).first();
  const awards = (await db.prepare("SELECT season, position, badge FROM mp_season_awards WHERE user_id = ? ORDER BY season DESC LIMIT 12").bind(userId).all().catch(() => ({ results: [] }))).results ?? [];
  // the competitive profile: results by game and format, and the last matches with the reason of the result
  const byGame = {}; const recent = [];
  for (const row of rows) {
    if (row.status !== 'finished') continue;
    const config = parse(row.config) ?? {}; const state = parse(row.state);
    const key = `${config.game ?? 'classica'}-${config.format ?? 'turni'}`;
    const entry = byGame[key] ?? { game: config.game ?? null, format: config.format ?? null, played: 0, won: 0 };
    entry.played++; if (row.winner_seat === row.seat) entry.won++; else if (!row.winner_seat) entry.drawn = (entry.drawn ?? 0) + 1; byGame[key] = entry;
    if (recent.length < 10) recent.push({ id: row.id, game: config.game ?? null, format: config.format ?? null, scenario: config.scenario ?? null, objective: config.objective ?? null, won: row.winner_seat === row.seat, drawn: !row.winner_seat, reason: state?.winner?.reason ?? null, at: row.finished_at });
  }
  return {
    started, completed, won, lost, drawn, abandons, completion: started ? Math.round(completed / started * 100) : null, humanGames, bestStreak, records: { fastestWin: fastest, widestMargin: widest },
    opponents: [...opponents.values()].filter(item => item.username).sort((x, y) => (y.won + y.lost) - (x.won + x.lost)).slice(0, 10), rating: rating?.rating ?? SOCIAL.rating.start, rankedGames: rating?.ranked ?? 0, season, score: scoreOf(rating ?? { rating: SOCIAL.rating.start, ranked: 0 }), world: { ...scoreOf(world ?? { rating: SOCIAL.rating.start, ranked: 0 }), ranked: world?.ranked ?? 0, played: world?.played ?? 0, won: world?.won ?? 0, lost: world?.lost ?? 0, reliability: reliabilityOf(world) }, reliability: reliabilityOf(rating), awards, byGame: Object.values(byGame), recent,
    note: 'Pareggi: la sfida non prevede il pareggio (a parità di tutto decide un sorteggio deterministico pubblicato a fine partita).'
  };
}

// ---------- tournaments ----------
const roundsOf = size => Math.log2(size);
export const seedOrder = (size, seed) => {
  const slots = Array.from({ length: size }, (_, i) => i + 1);
  let h = 2166136261; for (const ch of `${seed}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const rand = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  return slots;
};
export async function tournamentPlayers(db, id) { return withPublicNames(db, (await db.prepare('SELECT * FROM mp_tournament_players WHERE tournament_id = ? ORDER BY slot').bind(id).all()).results ?? []); }
export async function createTieMatch(db, tournament, round, pos, aSlot, bSlot, at) {
  const players = await tournamentPlayers(db, tournament.id);
  const A = players.find(item => item.slot === aSlot), B = players.find(item => item.slot === bSlot);
  const config = { ...parse(tournament.config), rules: { rewards: false, ranked: true }, tournamentId: tournament.id, round };
  const matchId = randomHex(8);
  const seed = randomHex(16);
  const tail = [
    db.prepare('INSERT INTO mp_matches (id, owner_id, mode, status, visibility, config, seed, week, revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)').bind(matchId, A.user_id, 'human', 'ready', 'private', JSON.stringify(config), seed, at, at),
    db.prepare('INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)').bind(matchId, 'A', A.user_id, 'human', A.name, A.setup, at, at),
    db.prepare('INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)').bind(matchId, 'B', B.user_id, 'human', B.name, B.setup, at, at),
    db.prepare("INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) VALUES (?, 1, NULL, 'lobby', ?, NULL, ?)").bind(matchId, `Torneo «${tournament.name}», turno ${round}: confermate le regole per cominciare entro ${SOCIAL.tournament.startByHours} ore.`, at),
    db.prepare("UPDATE mp_tournament_matches SET match_id = ?, status = 'running', start_by = ? WHERE tournament_id = ? AND round = ? AND pos = ?").bind(matchId, plusH(at, SOCIAL.tournament.startByHours), tournament.id, round, pos)
  ];
  await db.batch(tail);
  return matchId;
}
async function startTournament(db, tournament, at) {
  const order = seedOrder(tournament.size, tournament.seed);
  const stmts = [];
  for (let round = 1; round <= roundsOf(tournament.size); round++) for (let pos = 0; pos < tournament.size / 2 ** round; pos++) {
    const a = round === 1 ? order[pos * 2] : null, b = round === 1 ? order[pos * 2 + 1] : null;
    stmts.push(db.prepare("INSERT OR IGNORE INTO mp_tournament_matches (tournament_id, round, pos, match_id, a_slot, b_slot, winner_slot, status, start_by) VALUES (?, ?, ?, NULL, ?, ?, NULL, 'waiting', NULL)").bind(tournament.id, round, pos, a, b));
  }
  stmts.push(db.prepare("UPDATE mp_tournaments SET status = 'running', round = 1, started_at = ?, updated_at = ? WHERE id = ? AND status = 'registration'").bind(at, at, tournament.id));
  await db.batch(stmts);
  for (let pos = 0; pos < tournament.size / 2; pos++) await createTieMatch(db, tournament, 1, pos, order[pos * 2], order[pos * 2 + 1], at);
}
// A match of the bracket is over: its winner goes to the next tie, which becomes a real match as soon as both its feeders are decided.
async function tournamentAfterMatch(db, matchId, match, players, at) {
  const tie = await db.prepare('SELECT * FROM mp_tournament_matches WHERE match_id = ?').bind(matchId).first();
  if (!tie) return;   // (a tie already closed goes on from where it had stopped: every step below may be repeated)
  const tournament = await db.prepare('SELECT * FROM mp_tournaments WHERE id = ?').bind(tie.tournament_id).first();
  if (!tournament || tournament.status !== 'running') return;
  // the tournaments inside a club have byes, people who leave and a limit for each round: they go on by their own rules
  if (await db.prepare('SELECT 1 AS yes FROM mp_club_tours WHERE tour_id = ?').bind(tournament.id).first()) return (await import('./worker-mp-club-tours.js')).clubTieOver(db, tournament, tie, match, players, at);
  let winnerSlot = null;
  if (tie.status === 'finished') winnerSlot = tie.winner_slot;
  else if (match.winner_seat) winnerSlot = match.winner_seat === 'A' ? tie.a_slot : tie.b_slot;
  else {
    // a match that closed without a result (a lobby that never began, an account that left): the player still there goes on; if neither is, the seed decides
    const present = players.filter(item => item.user_id && item.kind === 'human');
    const slots = { A: tie.a_slot, B: tie.b_slot };
    winnerSlot = present.length === 1 ? slots[present[0].seat] : [tie.a_slot, tie.b_slot][parseInt(`${tournament.seed}`.slice(-2), 16) % 2 || 0];
  }
  await db.prepare("UPDATE mp_tournament_matches SET winner_slot = ?, status = 'finished' WHERE tournament_id = ? AND round = ? AND pos = ? AND status <> 'finished'").bind(winnerSlot, tie.tournament_id, tie.round, tie.pos).run();
  const loserSlot = winnerSlot === tie.a_slot ? tie.b_slot : tie.a_slot;
  await db.prepare("UPDATE mp_tournament_players SET status = 'out' WHERE tournament_id = ? AND slot = ?").bind(tie.tournament_id, loserSlot).run();
  const last = tie.round >= roundsOf(tournament.size);
  if (last) {
    await db.prepare("UPDATE mp_tournaments SET status = 'finished', finished_at = ?, updated_at = ?, winner_slot = ? WHERE id = ?").bind(at, at, winnerSlot, tournament.id).run();
    return;
  }
  const nextPos = Math.floor(tie.pos / 2);
  const column = tie.pos % 2 === 0 ? 'a_slot' : 'b_slot';
  await db.prepare(`UPDATE mp_tournament_matches SET ${column} = ? WHERE tournament_id = ? AND round = ? AND pos = ?`).bind(winnerSlot, tournament.id, tie.round + 1, nextPos).run();
  const next = await db.prepare('SELECT * FROM mp_tournament_matches WHERE tournament_id = ? AND round = ? AND pos = ?').bind(tournament.id, tie.round + 1, nextPos).first();
  if (next.a_slot && next.b_slot && !next.match_id) {
    await db.prepare('UPDATE mp_tournaments SET round = ?, updated_at = ? WHERE id = ? AND round < ?').bind(tie.round + 1, at, tournament.id, tie.round + 1).run();
    await createTieMatch(db, tournament, tie.round + 1, nextPos, next.a_slot, next.b_slot, at);
  }
}
async function tournamentView(db, id, userId) {
  const t = await db.prepare('SELECT * FROM mp_tournaments WHERE id = ?').bind(id).first();
  if (!t) return null;
  const players = await tournamentPlayers(db, id);
  const mine = players.find(item => item.user_id === userId);
  const invited = await db.prepare("SELECT 1 AS one FROM mp_tournament_invites WHERE tournament_id = ? AND user_id = ? AND status = 'pending'").bind(id, userId).first();
  if (!mine && !invited && t.owner_id !== userId) return null;
  const ties = (await db.prepare('SELECT * FROM mp_tournament_matches WHERE tournament_id = ? ORDER BY round, pos').bind(id).all()).results ?? [];
  const who = slot => { const p = players.find(item => item.slot === slot); if (!p) return null; const setup = parse(p.setup); return { slot, name: p.name, party: setup?.party?.name ?? null, out: p.status === 'out' || p.status === 'withdrawn' }; };
  const rounds = [];
  for (let round = 1; round <= roundsOf(t.size); round++) rounds.push({ round, label: round === roundsOf(t.size) ? 'Finale' : round === roundsOf(t.size) - 1 && t.size > 2 ? 'Semifinali' : round === 1 ? 'Primo turno' : `Turno ${round}`, ties: ties.filter(item => item.round === round).map(item => ({
    pos: item.pos, a: who(item.a_slot), b: who(item.b_slot), winner: item.winner_slot, status: item.status, startBy: item.start_by,
    matchId: (players.find(p => p.slot === item.a_slot)?.user_id === userId || players.find(p => p.slot === item.b_slot)?.user_id === userId) ? item.match_id : null
  })) });
  const owner = t.owner_id === userId;
  // a tournament of before could be called after the login of its owner
  const login = (await db.prepare('SELECT username FROM users WHERE id = ?').bind(t.owner_id).first())?.username, title = login && t.name === `Torneo di ${login}` ? `Torneo di ${await nameOf(db, t.owner_id)}` : t.name;
  return {
    id: t.id, name: title, size: t.size, status: t.status, config: parse(t.config), round: t.round, created: t.created_at, started: t.started_at, finished: t.finished_at, owner,
    players: players.map(item => ({ slot: item.slot, name: item.name, party: parse(item.setup)?.party?.name ?? null, status: item.status, you: item.user_id === userId })), rounds,
    winner: t.winner_slot ? who(t.winner_slot) : null, youIn: Boolean(mine), youOut: mine ? ['out', 'withdrawn'].includes(mine.status) : false, invited: Boolean(invited), free: t.size - players.length,
    rules: 'Ogni sfida del tabellone è una partita 1 contro 1 vera, con le stesse regole. Chi non conferma l’inizio entro 48 ore perde a tavolino; il vincitore passa al turno successivo. Non c’è il pareggio.'
  };
}

// ---------- the routes ----------
export async function socialRoutes(ctx) {
  const { db, account, path, method, body, url, at, clock, limit, ok, helpers } = ctx;
  const get = method === 'GET';

  // ----- settings
  if (path === '/api/mp/settings') {
    if (get) return ok({ settings: await settingsOf(db, account.id) });
    if (method === 'PUT') {
      const next = { presence: body.presence === 'nobody' ? 'nobody' : 'friends', lastSeen: body.lastSeen !== false, activity: body.activity !== false, ranking: body.ranking !== false };
      await db.prepare('INSERT INTO mp_settings (user_id, presence, last_seen, activity, ranking, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET presence = excluded.presence, last_seen = excluded.last_seen, activity = excluded.activity, ranking = excluded.ranking, updated_at = excluded.updated_at').bind(account.id, next.presence, next.lastSeen ? 1 : 0, next.activity ? 1 : 0, next.ranking ? 1 : 0, at).run();
      return ok({ settings: next });
    }
  }
  // ----- the heartbeat: presence + the counters of the hub in one answer
  if (path === '/api/mp/presence' && method === 'POST') {
    await limit(db, account.id, 'presence', 12, 60, clock);
    const busy = body.state === 'busy';
    let matchId = null;
    if (typeof body.matchId === 'string' && MATCH_ID.test(body.matchId)) {
      const mine = await db.prepare("SELECT 1 AS one FROM mp_players p JOIN mp_matches m ON m.id = p.match_id WHERE p.match_id = ? AND p.user_id = ? AND m.status = 'running'").bind(body.matchId, account.id).first();
      if (mine) matchId = body.matchId;
    }
    await db.prepare('INSERT INTO mp_presence (user_id, state, match_id, seen_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET state = excluded.state, match_id = excluded.match_id, seen_at = excluded.seen_at').bind(account.id, busy ? 'busy' : 'online', matchId, at).run();
    return ok({ counters: await hubCounters(db, account.id, at), heartbeatSeconds: SOCIAL.heartbeatSeconds });
  }
  if (path === '/api/mp/presence' && method === 'DELETE') { await db.prepare('DELETE FROM mp_presence WHERE user_id = ?').bind(account.id).run(); return ok({ state: 'offline' }); }
  if (path === '/api/mp/hub' && get) return ok({ counters: await hubCounters(db, account.id, at) });

  // ----- blocks and reports
  if (path === '/api/mp/blocks') {
    if (get) { const rows = (await db.prepare('SELECT blocked, at FROM mp_blocks WHERE blocker = ? ORDER BY at DESC LIMIT 100').bind(account.id).all()).results ?? []; const out = []; for (const row of rows) out.push({ username: await nameOf(db, row.blocked), at: row.at }); return ok({ blocks: out.filter(item => item.username) }); }
    if (method === 'POST') {
      await limit(db, account.id, 'block', 30, 3600, clock);
      const user = await userByName(db, body.username); if (!user) fail(404, 'Nessun giocatore con questo nome pubblico.', { code: 'no-user' });
      if (user.id === account.id) fail(422, 'Non puoi bloccare te stesso.', { code: 'self' });
      await db.batch(blockStatements(db, account.id, user.id, at));   // an open search goes on: two people who blocked each other are never paired (worker-mp-search.js)
      return ok({ state: 'blocked', username: user.username });
    }
  }
  const unblock = /^\/api\/mp\/blocks\/([^/]{1,240})$/.exec(path);   // a public name can hold spaces and accents
  if (unblock && method === 'DELETE') {
    let asked = ''; try { asked = decodeURIComponent(unblock[1]); } catch { /* not a name */ }
    const user = await userByName(db, asked); if (!user) fail(404, 'Nessun giocatore con questo nome pubblico.', { code: 'no-user' });
    await db.prepare('DELETE FROM mp_blocks WHERE blocker = ? AND blocked = ?').bind(account.id, user.id).run();
    return ok({ state: 'unblocked', username: user.username });
  }
  if (path === '/api/mp/reports' && method === 'POST') {
    await limit(db, account.id, 'report', 10, 86400, clock);
    const user = await userByName(db, body.username); if (!user) fail(404, 'Nessun giocatore con questo nome pubblico.', { code: 'no-user' });
    if (user.id === account.id) fail(422, 'Non puoi segnalare te stesso.', { code: 'self' });
    const reason = REPORT_REASONS[body.reason] ? body.reason : 'altro';
    const note = String(body.note ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
    let matchId = null;
    if (typeof body.matchId === 'string' && MATCH_ID.test(body.matchId)) {
      const shared = await db.prepare('SELECT 1 AS one FROM mp_players a JOIN mp_players b ON b.match_id = a.match_id WHERE a.match_id = ? AND a.user_id = ? AND b.user_id = ?').bind(body.matchId, account.id, user.id).first();
      if (shared) matchId = body.matchId;
    }
    const id = randomHex(8), evidence = body.message === undefined || body.message === null ? null : await evidenceStatement(db, id, { reporter: account.id, reported: user.id, seq: body.message });
    await db.batch([db.prepare('INSERT INTO mp_reports (id, reporter, reported, match_id, reason, note, at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, account.id, user.id, matchId, reason, note || null, at), ...(evidence ? [evidence] : []), ...(body.block === true ? blockStatements(db, account.id, user.id, at) : [])]);
    return ok({ state: 'reported', username: user.username, blocked: body.block === true, withMessage: Boolean(evidence) }, 201);
  }

  // ----- quick messages and reactions, inside a match
  const say = /^\/api\/mp\/matches\/([a-z0-9]+)\/say$/.exec(path);
  if (say && method === 'POST') {
    const { match, players, seat } = await helpers.loadMatch(db, say[1], account.id);
    if (match.mode !== 'human' || players.length !== 2 || !['ready', 'running'].includes(match.status)) fail(409, 'I messaggi rapidi servono solo in una partita contro un altro giocatore.', { code: 'no-human' });
    const rival = players.find(item => item.seat !== seat);
    if (rival?.user_id && await isBlocked(db, account.id, rival.user_id)) fail(403, BLOCKED_TEXT, { code: 'blocked' });
    const code = String(body.code ?? '');
    if (!Object.hasOwn(QUICK_MESSAGES, code) && !Object.hasOwn(QUICK_REACTIONS, code)) fail(422, 'Messaggio non previsto.', { code: 'bad-code' });
    if (QUICK_REACTIONS[code]) await assertReaction(db, account.id, code);   // four are for everybody, the others are objects of the account
    await limit(db, account.id, `say:${say[1]}`, 8, 600, clock);
    let eventId = null;
    if (body.eventId !== undefined && body.eventId !== null) {
      eventId = Number(body.eventId);
      const found = Number.isInteger(eventId) ? await db.prepare('SELECT 1 AS one FROM mp_events WHERE id = ? AND match_id = ? AND (seat IS NULL OR seat = ?)').bind(eventId, say[1], seat).first() : null;
      if (!found) fail(422, 'Evento non valido.', { code: 'bad-event' });
    }
    await db.prepare('INSERT INTO mp_quick (match_id, seat, code, event_id, at) VALUES (?, ?, ?, ?, ?)').bind(say[1], seat, code, eventId, at).run();
    return ok({ sent: code, text: QUICK_MESSAGES[code] ?? QUICK_REACTIONS[code] }, 201);
  }

  // ----- quick messages and reactions already sent (only the last ones, only the two players of the match)
  const quickList = /^\/api\/mp\/matches\/([a-z0-9]+)\/quick$/.exec(path);
  if (quickList && get) {
    const { players, seat } = await helpers.loadMatch(db, quickList[1], account.id);
    const rows = (await db.prepare('SELECT id, seat, code, at FROM mp_quick WHERE match_id = ? ORDER BY id DESC LIMIT 20').bind(quickList[1]).all()).results ?? [];
    return ok({ messages: rows.reverse().map(row => ({ id: row.id, mine: row.seat === seat, from: players.find(item => item.seat === row.seat)?.name ?? '', text: QUICK_MESSAGES[row.code] ?? QUICK_REACTIONS[row.code] ?? '', code: row.code, at: row.at })), catalog: { messages: QUICK_MESSAGES, reactions: QUICK_REACTIONS }, reactions: await reactionsOf(db, account.id) });
  }
  // ----- the queue (quick match)
  if (path.startsWith('/api/mp/queue') && path !== '/api/mp/queue/ai' || path.startsWith('/api/mp/lobby')) {
    const answer = await searchRoutes({ path, method, account, db, body, url, at, clock, helpers: { lobby: { blockedAmong, settingsOfMany, nameOf }, openRooms: helpers.openRooms, ok, fail, limit, newMatchConfig, normalizePlayer, activeCount: helpers.activeCount, maxActive: helpers.MAX_ACTIVE, onlineCount, randomHex, pairing: pairingOf(helpers) } });
    if (answer) return answer;
  }
  // the player's own choice, after waiting: the same search turns into a match against the AI (never automatic)
  if (path === '/api/mp/queue/ai' && method === 'POST') {
    const row = await db.prepare("SELECT * FROM mp_searches WHERE user_id = ? AND status = 'searching'").bind(account.id).first();
    if (!row) fail(409, 'Non stai cercando un avversario.', { code: 'not-searching' });
    const level = helpers.AI_LEVELS[body.level] ? body.level : 'medio';
    // the training against the AI never counts for the ranking. A search of the second version becomes a second-version match at the player's own pace (the AI plays its own track on the server);
    // a search of the first version stays a first-version match (one shared world)
    const stored = parse(row.config);
    const legacy = newMatchConfig(stored?.v === 2 ? { ...stored, format: 'async', weeks: stored.format === 'live' ? (stored.game === 'corsa' ? 12 : 6) : stored.weeks } : { ...stored, v: undefined, game: undefined, format: undefined });
    if (!legacy.ok) fail(422, legacy.errors[0], { errors: legacy.errors });
    const config = { ...legacy.config, aiLevel: level, rules: { rewards: false, ranked: false } };
    const matchId = randomHex(8), seed = randomHex(16);
    const setup = parse(row.setup);
    await db.batch([
      db.prepare("UPDATE mp_searches SET status = 'cancelled', reason = 'allenamento', updated_at = ?, seen_at = ? WHERE id = ? AND status = 'searching'").bind(at, at, row.id),
      db.prepare('INSERT INTO mp_matches (id, owner_id, mode, status, visibility, config, seed, week, revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)').bind(matchId, account.id, 'ai', 'ready', 'private', JSON.stringify(config), seed, at, at),
      db.prepare('INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)').bind(matchId, 'A', account.id, 'human', account.username, row.setup, at, at),
      db.prepare('INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at) VALUES (?, ?, NULL, ?, ?, ?, 1, ?)').bind(matchId, 'B', 'ai', `AI ${helpers.AI_LEVELS[level].label}`, JSON.stringify(helpers.aiSetup(seed, level, setup?.party ?? null)), at),
      db.prepare("INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) VALUES (?, 1, NULL, 'lobby', ?, NULL, ?)").bind(matchId, `Nessun avversario trovato: hai scelto di giocare contro l’AI (${helpers.AI_LEVELS[level].label}). La partita non conta per la classifica.`, at)
    ]);
    return ok({ state: 'matched', id: matchId, ai: level }, 201);
  }

  // ----- ranking and statistics
  // the history: the seasons that are over, for good (a season that ended a moment ago is closed here too, if no sweep came before)
  if (path === '/api/mp/ranking/seasons' && get) { await awardSeasons(db, at).catch(error => console.error('archivio', String(error?.message ?? error).slice(0, 120))); return ok({ history: await seasonList(db, at) }); }
  if (path === '/api/mp/ranking/history' && get) {
    const season = url.searchParams.get('season') ?? '', found = /^S[1-9]\d{0,3}$/.test(season) ? await seasonHistory(db, account.id, season, url.searchParams.get('page')) : null;
    if (!found) fail(404, 'Questa stagione non è nello storico.', { code: 'season' });
    return ok({ history: found });
  }
  if (path === '/api/mp/ranking' && get) {
    const asked = url.searchParams.get('season') ?? '';
    const season = SEASON_ID.test(asked) ? asked : `S${Math.max(1, seasonNumberAt(Date.parse(at)))}`;   // before Season 1 the page shows the season that is about to open: empty, with its date
    return ok({ ranking: await rankingBoard(db, account.id, season, at, pageAsked(url.searchParams)) });
  }
  if (path === '/api/mp/stats' && get) return ok({ stats: await myStats(db, account.id) });
  if (path === '/api/mp/friends/activity' && get) {
    // ONE pass: the friends, their settings and the blocks in bulk, then the latest matches of those who share their activity (window query): the same rules, no query per friend
    const rows = (await db.prepare('SELECT user_a, user_b FROM mp_friends WHERE user_a = ? OR user_b = ?').bind(account.id, account.id).all()).results ?? [];
    const friends = rows.map(row => (row.user_a === account.id ? row.user_b : row.user_a));
    const [settings, blocked] = await Promise.all([settingsOfMany(db, friends), blockedAmong(db, account.id, friends)]);
    const visible = friends.filter(id => settings.get(id).activity && !blocked.has(id));
    const [recent, names] = await Promise.all([recentFinishedOf(db, visible, 3), namesOfMany(db, visible)]);
    const out = [];
    for (const friend of visible) for (const item of recent.get(friend) ?? []) { const cfg = parse(item.config) ?? {}; out.push({ username: names.get(friend) ?? null, result: !item.winner ? 'pareggio' : item.winner === item.seat ? 'vittoria' : 'sconfitta', scenario: cfg.scenario ?? null, weeks: cfg.weeks ?? null, at: item.at }); }
    out.sort((x, y) => String(y.at).localeCompare(String(x.at)));
    return ok({ activity: out.slice(0, 15) });
  }

  // ----- the rematch: a direct challenge to the same opponent with the same rules, which the sender may change before sending
  const rematch = /^\/api\/mp\/matches\/([a-z0-9]+)\/rematch$/.exec(path);
  if (rematch && method === 'POST') {
    await limit(db, account.id, 'rematch', 6, 3600, clock);
    const { match, players, seat } = await helpers.loadMatch(db, rematch[1], account.id);
    if (match.status !== 'finished' || match.mode !== 'human') fail(409, 'La rivincita si può proporre solo dopo una partita conclusa contro un altro giocatore.', { code: 'not-finished' });
    const rival = players.find(item => item.seat !== seat);
    const config = { ...parse(match.config), ...(body.config && typeof body.config === 'object' ? body.config : {}) };
    delete config.rules; delete config.tournamentId; delete config.round; delete config.rematchOf;
    const cfg = newMatchConfig(config); if (!cfg.ok) fail(422, cfg.errors[0], { errors: cfg.errors });
    const reason = !rival?.user_id ? 'L’avversario ha eliminato il suo account.' : await isBlocked(db, account.id, rival.user_id) ? BLOCKED_TEXT : null;
    if (reason) fail(409, `${reason} Non è più possibile giocare la rivincita: puoi creare una nuova partita privata.`, { code: 'unavailable', suggest: 'new-private' });
    const target = rival.user_id;
    if (await helpers.activeCount(db, account.id) >= helpers.MAX_ACTIVE) fail(409, `Hai già ${helpers.MAX_ACTIVE} partite aperte: concludine una prima.`, { code: 'too-many' });
    const dup = await db.prepare("SELECT id, match_id FROM mp_challenges WHERE from_user = ? AND to_user = ? AND status = 'pending'").bind(account.id, target).first();
    if (dup) fail(409, 'Hai già una sfida in attesa con questo giocatore: annullala o aspetta la risposta.', { code: 'pending', id: dup.id, matchId: dup.match_id });
    const me = normalizePlayer(body.player ?? parse(players.find(item => item.seat === seat)?.setup), account.username, { second: Boolean(cfg.config.v) }); if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
    const matchId = randomHex(8), challengeId = randomHex(8), seed = randomHex(16);
    const stored = { ...cfg.config, rematchOf: match.id };
    try {
      await db.batch([
        db.prepare('INSERT INTO mp_matches (id, owner_id, mode, status, visibility, config, seed, week, revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)').bind(matchId, account.id, 'human', 'lobby', 'private', JSON.stringify(stored), seed, at, at),
        db.prepare('INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)').bind(matchId, 'A', account.id, 'human', account.username, JSON.stringify(me.player), at, at),
        db.prepare("INSERT INTO mp_challenges (id, match_id, from_user, to_user, status, created_at, expires_at, updated_at) VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)").bind(challengeId, matchId, account.id, target, at, plusH(at, 48), at)
      ]);
    } catch { fail(409, 'Hai già una sfida in attesa con questo giocatore.', { code: 'pending' }); }
    return ok({ id: matchId, challengeId, to: await nameOf(db, target), expires: plusH(at, 48), config: cfg.config, rematch: true }, 201);
  }

  // ----- tournaments
  if (path === '/api/mp/tournaments' && get) {
    const rows = (await db.prepare("SELECT DISTINCT t.id FROM mp_tournaments t LEFT JOIN mp_tournament_players p ON p.tournament_id = t.id LEFT JOIN mp_tournament_invites i ON i.tournament_id = t.id AND i.user_id = ? AND i.status = 'pending' WHERE (p.user_id = ? OR i.user_id = ? OR t.owner_id = ?) AND t.id NOT IN (SELECT tour_id FROM mp_club_tours) ORDER BY t.created_at DESC LIMIT 30").bind(account.id, account.id, account.id, account.id).all()).results ?? [];
    const list = [];
    for (const row of rows) { const view = await tournamentView(db, row.id, account.id); if (view) list.push({ id: view.id, name: view.name, size: view.size, status: view.status, round: view.round, players: view.players.length, youIn: view.youIn, youOut: view.youOut, invited: view.invited, owner: view.owner, winner: view.winner?.name ?? null, config: view.config }); }
    return ok({ tournaments: list, sizes: SOCIAL.tournament.sizes });
  }
  if (path === '/api/mp/tournaments' && method === 'POST') {
    await limit(db, account.id, 'tournament', 6, 86400, clock);
    const active = Number((await db.prepare("SELECT COUNT(*) AS n FROM mp_tournaments t JOIN mp_tournament_players p ON p.tournament_id = t.id WHERE p.user_id = ? AND t.status IN ('registration','running') AND p.status = 'in'").bind(account.id).first())?.n ?? 0);
    if (active >= SOCIAL.tournament.maxActive) fail(409, `Hai già ${SOCIAL.tournament.maxActive} tornei in corso: concludine uno prima.`, { code: 'too-many' });
    const size = Number(body.size); if (!SOCIAL.tournament.sizes.includes(size)) fail(422, `Un torneo ha ${SOCIAL.tournament.sizes.join(', ')} partecipanti.`, { code: 'size' });
    // a NEW tournament is a bracket of second-version matches (Partito contro partito, at the players' own pace, with the server deciding the objective); a request that names no game (an old client) stays of the first version
    const wantsSecond = body.config && (body.config.game !== undefined || body.config.v !== undefined);
    if (wantsSecond && Number(body.config?.weeks) === 0) fail(422, 'Un torneo ha bisogno di partite che finiscono: scegli 6, 12 o 20 settimane.', { code: 'endless-tournament' });
    const cfg = newMatchConfig(wantsSecond ? { ...body.config, game: 'partito', format: 'async' } : { ...body.config, v: undefined, game: undefined, format: undefined }); if (!cfg.ok) fail(422, cfg.errors[0], { errors: cfg.errors });
    const me = normalizePlayer(body.player, account.username, { second: Boolean(cfg.config.v) }); if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
    const name = String(body.name ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || `Torneo di ${account.username}`;
    const id = randomHex(8), seed = randomHex(16), code = newCode();
    await db.batch([
      db.prepare("INSERT INTO mp_tournaments (id, owner_id, name, size, status, config, seed, round, code_hash, created_at, updated_at) VALUES (?, ?, ?, ?, 'registration', ?, ?, 0, ?, ?, ?)").bind(id, account.id, name, size, JSON.stringify(cfg.config), seed, await sha(normCode(code)), at, at),
      db.prepare("INSERT INTO mp_tournament_players (tournament_id, slot, user_id, name, setup, status, joined_at) VALUES (?, 1, ?, ?, ?, 'in', ?)").bind(id, account.id, account.username, JSON.stringify(me.player), at)
    ]);
    return ok({ id, code, tournament: await tournamentView(db, id, account.id) }, 201);
  }
  if (path === '/api/mp/tournaments/join' && method === 'POST') {
    await limit(db, account.id, 'tournament-join', 12, 3600, clock);
    const code = normCode(body.code); if (code.length !== 10) fail(404, 'Codice non valido o scaduto.', { code: 'invite' });
    const t = await db.prepare('SELECT * FROM mp_tournaments WHERE code_hash = ?').bind(await sha(code)).first();
    if (!t) fail(404, 'Codice non valido o scaduto.', { code: 'invite' });
    return ok(await joinTournament(ctx, t, body));
  }
  const tm = /^\/api\/mp\/tournaments\/([a-z0-9]+)(?:\/([a-z-]+))?$/.exec(path);
  if (tm) {
    const t = await db.prepare('SELECT * FROM mp_tournaments WHERE id = ?').bind(tm[1]).first();
    if (!t || await db.prepare('SELECT 1 AS yes FROM mp_club_tours WHERE tour_id = ?').bind(t.id).first()) fail(404, 'Torneo non trovato.', { code: 'no-tournament' });   // (a tournament of a club is managed from the page of the club: worker-mp-club-tours.js)
    const view = await tournamentView(db, t.id, account.id);
    if (!view && tm[2] !== 'accept') fail(404, 'Torneo non trovato.', { code: 'no-tournament' });
    if (!tm[2] && get) return ok({ tournament: view });
    if (tm[2] === 'invite' && method === 'POST') {
      if (t.owner_id !== account.id) fail(403, 'Solo chi ha creato il torneo può invitare.');
      if (t.status !== 'registration') fail(409, 'Il torneo è già cominciato.', { code: 'started' });
      const user = await userByName(db, body.username); if (!user) fail(404, 'Nessun giocatore con questo nome pubblico.', { code: 'no-user' });
      const [a, b] = pairOf(account.id, user.id);
      if (!(await db.prepare('SELECT 1 AS one FROM mp_friends WHERE user_a = ? AND user_b = ?').bind(a, b).first())) fail(403, 'Puoi invitare solo i tuoi amici.', { code: 'not-friends' });
      await assertNotBlocked(db, account.id, user.id);
      await db.prepare("INSERT INTO mp_tournament_invites (tournament_id, user_id, from_user, status, created_at) VALUES (?, ?, ?, 'pending', ?) ON CONFLICT(tournament_id, user_id) DO UPDATE SET status = 'pending', created_at = excluded.created_at WHERE mp_tournament_invites.status <> 'accepted'").bind(t.id, user.id, account.id, at).run();
      return ok({ state: 'invited', username: user.username });
    }
    if ((tm[2] === 'accept' || tm[2] === 'decline') && method === 'POST') {
      const invite = await db.prepare("SELECT * FROM mp_tournament_invites WHERE tournament_id = ? AND user_id = ? AND status = 'pending'").bind(t.id, account.id).first();
      if (!invite) fail(404, 'Nessun invito a questo torneo.', { code: 'no-invite' });
      if (tm[2] === 'decline') { await db.prepare("UPDATE mp_tournament_invites SET status = 'declined' WHERE tournament_id = ? AND user_id = ?").bind(t.id, account.id).run(); return ok({ state: 'declined' }); }
      return ok(await joinTournament(ctx, t, body, true));
    }
    if (tm[2] === 'withdraw' && method === 'POST') {
      if (t.status === 'registration') {
        await db.prepare('DELETE FROM mp_tournament_players WHERE tournament_id = ? AND user_id = ?').bind(t.id, account.id).run();
        if (t.owner_id === account.id) await db.prepare("UPDATE mp_tournaments SET status = 'cancelled', updated_at = ? WHERE id = ?").bind(at, t.id).run();
        return ok({ state: t.owner_id === account.id ? 'cancelled' : 'left' });
      }
      fail(409, 'Il torneo è cominciato: per ritirarti abbandona la tua partita in corso.', { code: 'started' });
    }
    if (tm[2] === 'code' && get) { if (t.owner_id !== account.id || t.status !== 'registration') fail(403, 'Il codice lo vede solo chi ha creato il torneo, finché è aperto.'); const code = newCode(); await db.prepare('UPDATE mp_tournaments SET code_hash = ?, updated_at = ? WHERE id = ?').bind(await sha(normCode(code)), at, t.id).run(); return ok({ code }); }
  }
  return null;
}
async function joinTournament(ctx, t, body, viaInvite = false) {
  const { db, account, at } = ctx;
  if (t.status !== 'registration') fail(409, 'Le iscrizioni a questo torneo sono chiuse.', { code: 'closed' });
  const players = await tournamentPlayers(db, t.id);
  if (players.some(item => item.user_id === account.id)) fail(409, 'Sei già iscritto a questo torneo.', { code: 'own' });
  if (players.length >= t.size) fail(409, 'Il torneo è al completo.', { code: 'full' });
  for (const item of players) if (item.user_id && await isBlocked(db, account.id, item.user_id)) fail(403, BLOCKED_TEXT, { code: 'blocked' });
  const me = normalizePlayer(body.player, account.username, { second: Boolean(parse(t.config)?.v) }); if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
  for (const item of players) { const theirs = parse(item.setup)?.party; if (theirs && partiesClash(me.player.party, theirs)) fail(422, 'Un altro iscritto ha già un partito con questo nome o questa sigla: scegline uno diverso.', { code: 'party-clash' }); }
  const slot = (players.reduce((max, item) => Math.max(max, item.slot), 0)) + 1;
  const inserted = await db.prepare("INSERT OR IGNORE INTO mp_tournament_players (tournament_id, slot, user_id, name, setup, status, joined_at) SELECT ?, ?, ?, ?, ?, 'in', ? WHERE (SELECT COUNT(*) FROM mp_tournament_players WHERE tournament_id = ?) < ?").bind(t.id, slot, account.id, account.username, JSON.stringify(me.player), at, t.id, t.size).run();
  if (!inserted?.meta?.changes) fail(409, 'Il torneo è al completo.', { code: 'full' });
  await db.prepare("UPDATE mp_tournament_invites SET status = 'accepted' WHERE tournament_id = ? AND user_id = ?").bind(t.id, account.id).run();
  void viaInvite;
  const now = await tournamentPlayers(db, t.id);
  if (now.length >= t.size) { const fresh = await db.prepare('SELECT * FROM mp_tournaments WHERE id = ?').bind(t.id).first(); if (fresh.status === 'registration') await startTournament(db, fresh, at); }
  return { state: 'joined', tournament: await tournamentView(db, t.id, account.id) };
}

// ---------- the periodic sweep ----------
// Everything that must happen even when nobody opens a screen. Called by the daily cron and, at most once every few minutes, by the requests themselves (a reliable equivalent where the cron is only daily).
export async function sweepMultiplayer(db, at, { force = false, pairing = null } = {}) {
  const last = await db.prepare("SELECT body AS value FROM mp_requests WHERE user_id = '_sweep' AND key = 'last'").first().catch(() => null);
  if (!force && last?.value && secondsBetween(at, last.value) < 300) return { skipped: true };
  await db.prepare("INSERT INTO mp_requests (user_id, key, route, status, body, at) VALUES ('_sweep', 'last', 'sweep', 0, ?, ?) ON CONFLICT(user_id, key) DO UPDATE SET body = excluded.body, at = excluded.at").bind(at, at).run().catch(() => null);
  const out = { lobbies: 0, ready: 0, invites: 0, challenges: 0, queue: 0, walkovers: 0, awards: 0, purged: {} };
  out.errors = []; const attempt = async (name, work) => { try { return await work(); } catch (error) { out.errors.push(`${name}: ${String(error?.message ?? error).slice(0, 160)}`); return null; } };
  out.plays = await attempt('registro partite', async () => (await import('./worker-mp-plays.js')).recordMissing(db, at)) ?? 0;
  out.clubTours = await attempt('tornei dei club', async () => (await import('./worker-mp-club-tours.js')).sweepClubTours(db, at)) ?? 0;
  out.awards = await attempt('premi della stagione', () => awardSeasons(db, at)) ?? 0;
  out.clubChests = await attempt('premi dei club', async () => (await import('./worker-mp-club-season.js')).closeClubSeasons(db, at)) ?? 0;
  // the ends left half way: a match between two accounts without its line in the log, a tie of a tournament whose match is over, a tie with its two players and no match
  const open = (await db.prepare("SELECT m.id FROM mp_matches m WHERE m.status = 'finished' AND m.mode = 'human' AND m.finished_at > ? AND NOT EXISTS (SELECT 1 FROM mp_rating_log l WHERE l.match_id = m.id) AND (SELECT COUNT(*) FROM mp_players p WHERE p.match_id = m.id AND p.kind = 'human' AND p.user_id IS NOT NULL) = 2 UNION SELECT t.match_id FROM mp_tournament_matches t JOIN mp_matches m ON m.id = t.match_id WHERE t.status = 'running' AND m.status IN ('finished', 'abandoned') LIMIT 40").bind(plusH(at, -24 * 30)).all()).results ?? [];
  for (const row of open) { await attempt(`fine ${row.id}`, () => afterMatchFinished(db, row.id, at)); out.ended = (out.ended ?? 0) + 1; }
  for (const tie of (await db.prepare("SELECT t.* FROM mp_tournament_matches t JOIN mp_tournaments o ON o.id = t.tournament_id WHERE o.status = 'running' AND o.id NOT IN (SELECT tour_id FROM mp_club_tours) AND t.status = 'waiting' AND t.match_id IS NULL AND t.a_slot IS NOT NULL AND t.b_slot IS NOT NULL LIMIT 20").all()).results ?? []) await attempt(`torneo ${tie.tournament_id}`, async () => createTieMatch(db, await db.prepare('SELECT * FROM mp_tournaments WHERE id = ?').bind(tie.tournament_id).first(), tie.round, tie.pos, tie.a_slot, tie.b_slot, at));
  const R = SOCIAL.retention;
  // 1. lobbies waiting for an opponent too long, matches ready but never confirmed by both: closed, slots freed (an «abandoned» match no longer counts as open), the players told by the match chronicle (and a push)
  const stale = (await db.prepare("SELECT id, status FROM mp_matches WHERE ((status = 'ready' AND updated_at < ?) OR (status = 'lobby' AND updated_at < ?) OR (status IN ('ready', 'lobby') AND config LIKE '%\"format\":\"live\"%' AND updated_at < ?)) AND id NOT IN (SELECT match_id FROM mp_tournament_matches WHERE match_id IS NOT NULL AND status = 'running') LIMIT 200").bind(plusH(at, -SOCIAL.readyExpireHours), plusH(at, -SOCIAL.lobbyExpireHours), plusH(at, -LIVE_LOBBY_MINUTES / 60)).all()).results ?? [];
  for (const row of stale) {
    const text = row.status === 'ready' ? 'La partita è scaduta: non è stata confermata da entrambi in tempo.' : 'La partita è scaduta: nessuno si è unito in tempo.';
    const done = await db.batch([
      db.prepare("UPDATE mp_matches SET status = 'abandoned', finished_at = ?, updated_at = ? WHERE id = ? AND status = ?").bind(at, at, row.id, row.status),
      db.prepare("INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) SELECT ?, 1, NULL, 'scaduta', ?, NULL, ? WHERE EXISTS (SELECT 1 FROM mp_matches WHERE id = ? AND status = 'abandoned' AND finished_at = ?)").bind(row.id, text, at, row.id, at),
      db.prepare("UPDATE mp_challenges SET status = 'expired', updated_at = ? WHERE match_id = ? AND status = 'pending'").bind(at, row.id),
      db.prepare('DELETE FROM mp_invites WHERE match_id = ? AND used_at IS NULL').bind(row.id)
    ]);
    if (done[0]?.meta?.changes) { if (row.status === 'ready') out.ready++; else out.lobbies++; await attempt(`scaduta ${row.id}`, () => afterMatchFinished(db, row.id, at)); }
  }
  // 2. invitations and challenges that were never used
  out.invites = Number((await db.prepare('DELETE FROM mp_invites WHERE expires_at < ?').bind(plusH(at, -24 * SOCIAL.inviteGraceDays)).run())?.meta?.changes ?? 0);
  const expired = (await db.prepare("SELECT id, match_id FROM mp_challenges WHERE status = 'pending' AND expires_at < ? LIMIT 200").bind(at).all()).results ?? [];
  for (const row of expired) {
    await db.batch([
      db.prepare("UPDATE mp_challenges SET status = 'expired', updated_at = ? WHERE id = ? AND status = 'pending'").bind(at, row.id),
      db.prepare("UPDATE mp_matches SET status = 'abandoned', finished_at = ?, updated_at = ? WHERE id = ? AND status = 'lobby'").bind(at, at, row.match_id),
      db.prepare("INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) SELECT ?, 1, NULL, 'scaduta', 'La sfida è scaduta senza risposta.', NULL, ? WHERE EXISTS (SELECT 1 FROM mp_matches WHERE id = ? AND status = 'abandoned' AND finished_at = ?)").bind(row.match_id, at, row.match_id, at)
    ]);
    out.challenges++;
  }
  await db.prepare("UPDATE mp_tournament_invites SET status = 'expired' WHERE status = 'pending' AND created_at < ?").bind(plusH(at, -24 * SOCIAL.tournament.inviteDays)).run();
  // 3. the queue: entries nobody refreshed, and very old ones
  const searches = await sweepSearches(db, at, { newMatchConfig, pairing: pairing ? pairingOf(pairing) : null }); out.queue = searches.expired + searches.invalid; out.paired = searches.matched;
  await db.prepare('DELETE FROM mp_queue').run().catch(() => null);   // the table of the searches that lived only while a page was open: nothing writes it any more
  await db.prepare('DELETE FROM mp_presence WHERE seen_at < ?').bind(plusH(at, -24 * 30)).run();
  // 4. tournament ties whose players never began: walkover for the one who confirmed, the seed when nobody did
  const late = (await db.prepare("SELECT t.match_id AS id FROM mp_tournament_matches t JOIN mp_matches m ON m.id = t.match_id WHERE t.status = 'running' AND m.status = 'ready' AND t.start_by < ? LIMIT 100").bind(at).all()).results ?? [];
  for (const row of late) {
    const players = (await db.prepare('SELECT seat, start_confirmed FROM mp_players WHERE match_id = ?').bind(row.id).all()).results ?? [];
    const confirmed = players.filter(item => item.start_confirmed);
    const winner = confirmed.length === 1 ? confirmed[0].seat : null;
    const text = winner ? 'Torneo: l’avversario non ha confermato in tempo, vittoria a tavolino.' : 'Torneo: nessuno dei due ha confermato in tempo.';
    await db.batch([
      db.prepare("UPDATE mp_matches SET status = 'finished', winner_seat = ?, finished_at = ?, updated_at = ?, result = ? WHERE id = ? AND status = 'ready'").bind(winner, at, at, JSON.stringify({ winner: winner ? { seat: winner, reason: 'forfait' } : null, walkover: true }), row.id),
      db.prepare("INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) SELECT ?, 1, NULL, 'fine', ?, NULL, ? WHERE EXISTS (SELECT 1 FROM mp_matches WHERE id = ? AND status = 'finished' AND finished_at = ?)").bind(row.id, text, at, row.id, at)
    ]);
    await tournamentAfterMatch(db, row.id, { winner_seat: winner }, (await db.prepare('SELECT seat, user_id, kind FROM mp_players WHERE match_id = ?').bind(row.id).all()).results ?? [], at);
    out.walkovers++;
  }
  // 5. retention: what is no longer useful goes, the history that matters stays
  await sweepLogos(db, at);
  const del = async (key, sql, ...args) => { out.purged[key] = Number((await db.prepare(sql).bind(...args).run().catch(() => null))?.meta?.changes ?? 0); };
  await del('requests', "DELETE FROM mp_requests WHERE user_id <> '_sweep' AND at < ?", plusH(at, -24 * R.requestsDays));
  await del('limits', 'DELETE FROM mp_limits WHERE expires < ?', Math.floor(Date.parse(at) / 1000));
  await del('snapshots', "DELETE FROM mp_snapshots WHERE match_id IN (SELECT id FROM mp_matches WHERE status IN ('finished','abandoned') AND finished_at < ?) AND NOT (week = (SELECT MAX(week) FROM mp_snapshots s2 WHERE s2.match_id = mp_snapshots.match_id) AND revision = (SELECT MAX(revision) FROM mp_snapshots s3 WHERE s3.match_id = mp_snapshots.match_id AND s3.week = mp_snapshots.week))", plusH(at, -24 * R.snapshotsDays));
  await del('events', "DELETE FROM mp_events WHERE match_id IN (SELECT id FROM mp_matches WHERE status IN ('finished','abandoned') AND finished_at < ?)", plusH(at, -24 * R.eventsDays));
  await del('quick', "DELETE FROM mp_quick WHERE match_id IN (SELECT id FROM mp_matches WHERE status IN ('finished','abandoned') AND finished_at < ?)", plusH(at, -24 * R.eventsDays));
  await del('challenges-old', "DELETE FROM mp_challenges WHERE status <> 'pending' AND updated_at < ?", plusH(at, -24 * R.challengesDays));
  await del('reports', 'DELETE FROM mp_reports WHERE at < ?', plusH(at, -24 * R.reportsDays));
  out.purged.chat = await sweepChat(db, at).catch(() => 0);
  const oldMatches = (await db.prepare("SELECT id FROM mp_matches WHERE status IN ('finished','abandoned') AND finished_at < ? LIMIT 200").bind(plusH(at, -24 * R.finishedMatchesDays)).all().catch(() => ({ results: [] }))).results ?? [];
  for (const row of oldMatches) await deleteMatchRows(db, row.id);
  out.purged.matches = oldMatches.length;
  return out;
}

// ---------- erasure of an account ----------
async function deleteMatchRows(db, matchId) {
  const tables = [];
  for (const table of ['mp_turns', 'mp_events', 'mp_snapshots', 'mp_negotiations', 'mp_invites', 'mp_challenges', 'mp_quick', 'mp_rating_log', 'mp_tracks', 'mp_players']) if (await tableExists(db, table)) tables.push(table);
  await db.batch(tables.map(table => db.prepare(`DELETE FROM ${table} WHERE match_id = ?`).bind(matchId)).concat([db.prepare('DELETE FROM mp_matches WHERE id = ?').bind(matchId)]));
}
const scrubSetup = text => { const setup = parse(text) ?? {}; return JSON.stringify({ party: { name: 'Partito eliminato', abbr: 'XX', color: setup.party?.color ?? '#555555' }, leader: { firstName: 'Giocatore', lastName: 'eliminato', gender: 'donna', avatar: null }, profile: setup.profile ?? 'organizzatore', priorities: setup.priorities ?? [], staff: [], lean: setup.lean ?? 0 }); };
// The policy: a match against the AI or with nobody else in it goes entirely; a match with another person is closed if it was open (the other one wins by the departure), and what is left of it for the other
// person — the result, the figures — stays, with the leaver's name, party, leader, avatar and private plans removed. Nothing personal remains linked to the deleted account.
export async function purgeMultiplayerUser(db, userId, at) {
  await import('./worker-mp-career.js').then(careers => careers.purgeCareers(db, userId, at));
  await import('./worker-mp-clubs.js').then(clubs => clubs.purgeClubs(db, userId, at));
  if (!(await tableExists(db, 'mp_matches'))) return { matches: 0 };
  const summary = { deleted: 0, anonymized: 0, closed: 0 };
  const mine = (await db.prepare('SELECT p.match_id AS id, p.seat AS seat, m.status AS status FROM mp_players p JOIN mp_matches m ON m.id = p.match_id WHERE p.user_id = ?').bind(userId).all()).results ?? [];
  for (const row of mine) {
    const others = (await db.prepare('SELECT user_id FROM mp_players WHERE match_id = ? AND user_id IS NOT NULL AND user_id <> ?').bind(row.id, userId).all()).results ?? [];
    if (!others.length) { await deleteMatchRows(db, row.id); summary.deleted++; continue; }
    let match = await db.prepare('SELECT * FROM mp_matches WHERE id = ?').bind(row.id).first();
    if (match.status === 'running' && parse(match.config)?.resolution === 'tracks') {
      // a match of personal tracks: the other player wins by the departure, with the figures of the two tracks as they stand
      await finishTracks({ matchRow: (d, id) => d.prepare('SELECT * FROM mp_matches WHERE id = ?').bind(id).first(), playersOf: async (d, id) => (await d.prepare('SELECT * FROM mp_players WHERE match_id = ? ORDER BY seat').bind(id).all()).results ?? [], afterMatchFinished }, db, row.id, at, { winner: row.seat === 'A' ? 'B' : 'A', reason: 'abbandono', detail: 'L’avversario ha eliminato il suo account.' });
      summary.closed++;
    } else if (match.status === 'running') {
      const world = parse(match.state);
      const closed = forfeit(world, row.seat, 'abbandono');
      closed.winner.objective = 'L’avversario ha eliminato il suo account.';
      await db.prepare("UPDATE mp_matches SET state = ?, status = 'finished', finished_at = ?, deadline_at = NULL, winner_seat = ?, result = ?, updated_at = ?, revision = revision + 1 WHERE id = ? AND status = 'running'").bind(JSON.stringify(closed), at, closed.winner.seat, JSON.stringify({ winner: closed.winner, poll: closed.poll?.national ?? null, weeks: match.week }), at, row.id).run();
      await db.prepare("INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) VALUES (?, ?, NULL, 'fine', 'L’avversario ha eliminato il suo account: la partita si chiude.', NULL, ?)").bind(row.id, match.week, at).run();
      await afterMatchFinished(db, row.id, at).catch(() => null);
      summary.closed++;
    } else if (['lobby', 'ready'].includes(match.status)) {
      await db.prepare("UPDATE mp_matches SET status = 'abandoned', finished_at = ?, updated_at = ? WHERE id = ?").bind(at, at, row.id).run();
      await db.prepare("INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) VALUES (?, 1, NULL, 'scaduta', 'L’altro giocatore ha eliminato il suo account: la partita si chiude.', NULL, ?)").bind(row.id, at).run();
      await afterMatchFinished(db, row.id, at).catch(() => null);
      summary.closed++;
    }
    match = await db.prepare('SELECT * FROM mp_matches WHERE id = ?').bind(row.id).first();
    const player = await db.prepare('SELECT name, setup FROM mp_players WHERE match_id = ? AND seat = ?').bind(row.id, row.seat).first();
    const setup = parse(player?.setup) ?? {};
    const world = parse(match.state);
    if (world?.parties?.[row.seat]) {
      const party = world.parties[row.seat];
      const rivalLeader = world.parties[row.seat === 'A' ? 'B' : 'A']?.leader;
      const same = rivalLeader && rivalLeader.lastName === party.leader?.lastName;   // two leaders with the same surname: the surname alone is not touched
      const words = [party.name, party.leader && `${party.leader.firstName} ${party.leader.lastName}`, same ? null : party.leader?.lastName, player?.name].filter(text => text && String(text).length >= 4);
      const abbr = party.abbr;
      const scrub = text => { let out = String(text ?? ''); for (const word of [...new Set(words)].sort((x, y) => y.length - x.length)) out = out.split(word).join('Partito eliminato'); if (abbr) out = out.replace(new RegExp(`(?<![A-Za-z0-9])${abbr.replace(/[^A-Za-z0-9]/g, '')}(?![A-Za-z0-9])`, 'g'), 'XX'); return out; };
      party.name = 'Partito eliminato'; party.abbr = 'XX'; party.leader = { firstName: 'Giocatore', lastName: 'eliminato', gender: 'donna', avatar: null };
      const text = scrub(JSON.stringify(world));
      const cleaned = JSON.parse(text); cleaned.parties[row.seat].name = 'Partito eliminato'; cleaned.parties[row.seat].abbr = 'XX';
      for (const entry of cleaned.negotiations ?? []) if (entry.from === row.seat && entry.terms) entry.terms.note = '';
      await db.prepare('UPDATE mp_matches SET state = ?, result = ?, owner_id = CASE WHEN owner_id = ? THEN ? ELSE owner_id END WHERE id = ?').bind(JSON.stringify(cleaned), match.result ? scrub(match.result) : null, userId, others[0].user_id, row.id).run();
      for (const event of (await db.prepare('SELECT id, text FROM mp_events WHERE match_id = ?').bind(row.id).all()).results ?? []) { const next = scrub(event.text); if (next !== event.text) await db.prepare('UPDATE mp_events SET text = ? WHERE id = ?').bind(next, event.id).run(); }
    } else await db.prepare('UPDATE mp_matches SET owner_id = CASE WHEN owner_id = ? THEN ? ELSE owner_id END WHERE id = ?').bind(userId, others[0].user_id, row.id).run();
    void setup;
    await db.batch([
      db.prepare("UPDATE mp_players SET user_id = NULL, name = 'Giocatore eliminato', setup = ? WHERE match_id = ? AND seat = ?").bind(scrubSetup(player?.setup), row.id, row.seat),
      db.prepare('DELETE FROM mp_events WHERE match_id = ? AND seat = ?').bind(row.id, row.seat),
      db.prepare('DELETE FROM mp_turns WHERE match_id = ? AND seat = ?').bind(row.id, row.seat),
      db.prepare('DELETE FROM mp_snapshots WHERE match_id = ?').bind(row.id),
      db.prepare("UPDATE mp_negotiations SET terms = json_set(terms, '$.note', '') WHERE match_id = ? AND from_seat = ?").bind(row.id, row.seat),
      db.prepare('DELETE FROM mp_invites WHERE match_id = ?').bind(row.id)
    ]);
    if (await tableExists(db, 'mp_tracks')) {
      await db.prepare('DELETE FROM mp_tracks WHERE match_id = ? AND seat = ?').bind(row.id, row.seat).run();
      // the other track carries the public identity of the party that left (the field wears it): it is replaced by the anonymous one
      const words = [parse(player?.setup)?.party?.name, player?.name, [parse(player?.setup)?.leader?.firstName, parse(player?.setup)?.leader?.lastName].filter(Boolean).join(' ')].filter(text => text && String(text).length >= 3);
      const left = await db.prepare('SELECT seat, state FROM mp_tracks WHERE match_id = ?').bind(row.id).all();
      for (const track of left.results ?? []) { let text = track.state; for (const word of [...new Set(words)].sort((x, y) => y.length - x.length)) text = text.split(word).join('Partito eliminato'); if (text !== track.state) await db.prepare('UPDATE mp_tracks SET state = ? WHERE match_id = ? AND seat = ?').bind(text, row.id, track.seat).run(); }
    }
    if (await tableExists(db, 'mp_quick')) await db.prepare('DELETE FROM mp_quick WHERE match_id = ? AND seat = ?').bind(row.id, row.seat).run();
    summary.anonymized++;
  }
  // the tournaments: an open registration loses the person (or closes when theirs); a running one keeps the bracket, the slot becomes anonymous and the ties are decided by the matches above
  if (await tableExists(db, 'mp_tournaments')) {
    await db.prepare("UPDATE mp_tournaments SET status = 'cancelled', owner_id = NULL, updated_at = ? WHERE owner_id = ? AND status = 'registration' AND id NOT IN (SELECT tour_id FROM mp_club_tours)").bind(at, userId).run();
    await db.prepare("DELETE FROM mp_tournament_players WHERE user_id = ? AND tournament_id IN (SELECT id FROM mp_tournaments WHERE status IN ('registration','cancelled'))").bind(userId).run();
    await db.prepare("UPDATE mp_tournament_players SET user_id = NULL, name = 'Giocatore eliminato', setup = ?, status = CASE WHEN status = 'in' THEN 'withdrawn' ELSE status END WHERE user_id = ?").bind(scrubSetup('{}'), userId).run();
    await db.prepare('UPDATE mp_tournaments SET owner_id = NULL WHERE owner_id = ?').bind(userId).run();
    await db.prepare('DELETE FROM mp_tournament_invites WHERE user_id = ? OR from_user = ?').bind(userId, userId).run();
  }
  if (await tableExists(db, 'mp_chat')) await purgeChat(db, userId);   // before the reports: their copies are found through them
  const steps = [
    ['mp_friend_requests', 'from_user = ? OR to_user = ?', 2], ['mp_friends', 'user_a = ? OR user_b = ?', 2], ['mp_challenges', 'from_user = ? OR to_user = ?', 2],
    ['mp_blocks', 'blocker = ? OR blocked = ?', 2], ['mp_reports', 'reporter = ? OR reported = ?', 2], ['mp_settings', 'user_id = ?', 1], ['mp_presence', 'user_id = ?', 1], ['mp_queue', 'user_id = ?', 1], ['mp_searches', 'user_id = ?', 1],
    ['mp_ratings', 'user_id = ?', 1], ['mp_season_awards', 'user_id = ?', 1], ['mp_requests', 'user_id = ?', 1], ['mp_logos', 'user_id = ?', 1]
  ];
  for (const [table, where, n] of steps) if (await tableExists(db, table)) await db.prepare(`DELETE FROM ${table} WHERE ${where}`).bind(...Array(n).fill(userId)).run();
  if (await tableExists(db, 'mp_season_standings')) await forgetInArchive(db, userId);   // the place and the points stay in the history, without a name
  if (await tableExists(db, 'mp_limits')) await db.prepare('DELETE FROM mp_limits WHERE bucket LIKE ?').bind(`${userId}:%`).run();
  if (await tableExists(db, 'mp_rating_log')) await db.prepare('UPDATE mp_rating_log SET a_user = CASE WHEN a_user = ? THEN NULL ELSE a_user END, b_user = CASE WHEN b_user = ? THEN NULL ELSE b_user END WHERE a_user = ? OR b_user = ?').bind(userId, userId, userId, userId).run();
  return { matches: mine.length, ...summary };
}
