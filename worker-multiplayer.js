// POLITICANDO 2026 — MULTIPLAYER (partito contro partito), server side. The Worker is the AUTHORITY of a duel: it holds the state, checks who may do what, validates every plan with the engine of duel/,
// resolves the week (simultaneously, deterministically, once) and publishes only what each player may see. The browser never sends a score, a resource or a result: only plans and proposals.
//   · OFF unless the Worker has MULTIPLAYER_ENABLED="1" (the private TEST site). The production Worker has no such variable: every route answers «non attivo» and no table is created.
//   · identity: the session of the account (accountOf), like the saves; the match belongs to the accounts that sit in it, never to the device.
//   · invitation codes: 10 random characters (50 bits) from a crockford alphabet, kept only as a SHA-256 hash, valid 48 hours, tried at most 8 times a minute by an account.
//   · idempotency: every mutating request may carry `Idempotency-Key`; the same key from the same account returns the same answer and never applies twice. A turn is also unique by (match, week, seat).
//   · concurrency: the state has a `revision`; every write is `UPDATE … WHERE revision = ?` and the week is closed by the one request that wins that guard (the others read the new state).
//   · privacy: the plan of a player is kept in mp_turns and never returned to the other one; the true shares, the other party's resources and the seed (while the match is running) never leave the server.
//   · rebuild: mp_events (the log) and mp_snapshots (the full state after every week) allow the whole match to be reconstructed and checked: scripts/check-multiplayer-server.mjs replays one.
import { ARCHIVE_GUARDS } from './worker-mp-archive.js';
import { logoRoutes, ownLogo, veilLogos } from './worker-mp-logos.js';
import {
  CATALOG, PARTY_LIMITS, SEATS, applyNow, createDuel, doneOf, missedNext, partiesClash, forfeit, newMatchConfig, normalizePlayer, objectiveStatus, optionsFor, other, prudentDecisions, proposeDeal, resolveWeek, respondDeal, revokeDeal, validateDecisions, viewFor, stableHash
} from './duel/duel-engine.js';
import { CHAT_SCHEMA, chatRoutes, mayChat } from './worker-mp-chat.js';
import { ensurePushSchema, pushNotify } from './worker-push.js';
import { HttpError, SOCIAL, QUICK_MESSAGES, QUICK_REACTIONS, REPORT_REASONS, SOCIAL_SCHEMA, socialRoutes, sweepMultiplayer, afterMatchFinished, hubCounters, presenceFor, presenceForMany, isBlocked, assertNotBlocked, settingsOf } from './worker-mp-social.js';
import { nameKey } from './src/data/cosmetics.js';
import { cardsOf, nameOf, namesOfMany, PROFILE_SCHEMA, publicProfile, searchNames, userByName, withPublicNames } from './worker-profile.js';
import { aiDecide, aiPlayerSetup, aiProposals, aiRespond } from './duel/duel-ai.js';
import { DUEL_BASELINE } from './duel/baseline.generated.js';
import { isAbsent as absentPlayer, TRACK_SCHEMA, abandon as abandonTrack, actNow as actTrack, conclude as concludeTrack, confirmTurn as confirmTrackTurn, extension as trackExtension, isTracksMatch, negotiate as trackNegotiate, revoke as trackRevoke, saveDraft as saveTrackDraft, settleTracks, myClock, startTracks, sweepRunning, tracksOf, viewTrack } from './worker-mp-tracks.js';
import { CAREER_SCHEMA, careerRoutes, openRooms, liveTick, sweepCareers, _hooks as careerHooks } from './worker-mp-career.js';
import { CLUB_SCHEMA, clubFinished, clubRoutes, sweepClubs } from './worker-mp-clubs.js';
import { duelNote, sameClub } from './worker-mp-club-life.js';
careerHooks.finished = clubFinished;   // the end of a room decides the tie of a cup and moves the ladder of the clubs
import { ENDLESS, ENDLESS_CRITERIA } from './duel/duel-endless.js';
import { AREAS, ASYNC_HOURS, CORSA_DURATIONS, FORMATS, GAMES, GHOST_LEVEL, OBJECTIVE_BY_SCENARIO, PARTITO, LIVE_LOBBY_MINUTES, LIVE_PRESENCE_SECONDS, LIVE_SECONDS, LIVE_WEEKS } from './duel/duel-rules.js';
import { AI_LEVELS, DEAL_TYPES, DURATIONS, EXTENSION_HOURS, MISSED_LIMIT, MODES, OBJECTIVES, PROFILES, REFORMS, SCENARIOS, STAFF, STAFF_FREE, THEMES, TIMEOUT_RULES, TURN_HOURS, WEEKLY_AP, DEAL_LIMITS } from './duel/duel-rules.js';

export const MULTIPLAYER_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS mp_matches (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, mode TEXT NOT NULL, status TEXT NOT NULL, visibility TEXT NOT NULL, config TEXT NOT NULL, seed TEXT NOT NULL, week INTEGER NOT NULL DEFAULT 1, revision INTEGER NOT NULL DEFAULT 1, state TEXT, deadline_at TEXT, extension TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, started_at TEXT, finished_at TEXT, winner_seat TEXT, result TEXT)',
  'CREATE INDEX IF NOT EXISTS mp_matches_status ON mp_matches (status, visibility)',
  'CREATE TABLE IF NOT EXISTS mp_players (match_id TEXT NOT NULL, seat TEXT NOT NULL, user_id TEXT, kind TEXT NOT NULL, name TEXT NOT NULL, setup TEXT NOT NULL, start_confirmed INTEGER NOT NULL DEFAULT 0, joined_at TEXT NOT NULL, last_seen_at TEXT, PRIMARY KEY (match_id, seat))',
  'CREATE INDEX IF NOT EXISTS mp_players_user ON mp_players (user_id)',
  'CREATE TABLE IF NOT EXISTS mp_invites (code_hash TEXT PRIMARY KEY, match_id TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT)',
  'CREATE TABLE IF NOT EXISTS mp_turns (match_id TEXT NOT NULL, week INTEGER NOT NULL, seat TEXT NOT NULL, decisions TEXT NOT NULL, status TEXT NOT NULL, auto TEXT, key TEXT, updated_at TEXT NOT NULL, PRIMARY KEY (match_id, week, seat))',
  'CREATE TABLE IF NOT EXISTS mp_events (id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL, week INTEGER NOT NULL, seat TEXT, kind TEXT NOT NULL, text TEXT NOT NULL, payload TEXT, at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS mp_events_match ON mp_events (match_id, id)',
  'CREATE TABLE IF NOT EXISTS mp_snapshots (match_id TEXT NOT NULL, week INTEGER NOT NULL, revision INTEGER NOT NULL, state TEXT NOT NULL, hash TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (match_id, week, revision))',
  'CREATE TABLE IF NOT EXISTS mp_negotiations (match_id TEXT NOT NULL, id TEXT NOT NULL, from_seat TEXT NOT NULL, to_seat TEXT NOT NULL, type TEXT NOT NULL, status TEXT NOT NULL, terms TEXT NOT NULL, week INTEGER NOT NULL, history TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (match_id, id))',
  'CREATE TABLE IF NOT EXISTS mp_requests (user_id TEXT NOT NULL, key TEXT NOT NULL, route TEXT NOT NULL, status INTEGER, body TEXT, at TEXT NOT NULL, PRIMARY KEY (user_id, key))',
  'CREATE TABLE IF NOT EXISTS mp_limits (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)',
  // friends and direct challenges (migrations/0015_multiplayer_friends.sql): a request has one row per direction, a friendship one row per pair (user_a < user_b), a challenge is a private lobby with an addressee
  'CREATE TABLE IF NOT EXISTS mp_friend_requests (from_user TEXT NOT NULL, to_user TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (from_user, to_user), CHECK (from_user <> to_user))',
  'CREATE INDEX IF NOT EXISTS mp_friend_requests_to ON mp_friend_requests (to_user, status)',
  'CREATE TABLE IF NOT EXISTS mp_friends (user_a TEXT NOT NULL, user_b TEXT NOT NULL, since TEXT NOT NULL, PRIMARY KEY (user_a, user_b), CHECK (user_a < user_b))',
  'CREATE INDEX IF NOT EXISTS mp_friends_b ON mp_friends (user_b)',
  'CREATE TABLE IF NOT EXISTS mp_challenges (id TEXT PRIMARY KEY, match_id TEXT NOT NULL, from_user TEXT NOT NULL, to_user TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, updated_at TEXT NOT NULL, CHECK (from_user <> to_user))',
  'CREATE INDEX IF NOT EXISTS mp_challenges_to ON mp_challenges (to_user, status)',
  "CREATE UNIQUE INDEX IF NOT EXISTS mp_challenges_pending ON mp_challenges (from_user, to_user) WHERE status = 'pending'"
];
export const multiplayerEnabled = env => String(env?.MULTIPLAYER_ENABLED ?? '') === '1';
const enabled = multiplayerEnabled;
const MATCH_ID = /^[a-z0-9]{12,32}$/;
const KEY = /^[A-Za-z0-9._:-]{8,80}$/;
const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const INVITE_HOURS = 48;
const STALE_REQUEST_SECONDS = 60;
const MAX_ACTIVE = 5;
const MAX_BODY = 40_000;
const MAX_CAREER_BODY = 400_000;   // a batch of commands of a career (forty at most, each one bounded: src/core/mp-commands.js)
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async text => hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
const randomHex = bytes => hex(crypto.getRandomValues(new Uint8Array(bytes)));
const newCode = () => { const bytes = crypto.getRandomValues(new Uint8Array(10)); const raw = [...bytes].map(b => CODE_ALPHABET[b % 32]).join(''); return `${raw.slice(0, 5)}-${raw.slice(5)}`; };
const normCode = text => String(text ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
const nowIso = (env, clock) => (clock ?? (() => new Date()))().toISOString();
const turnEnd = (iso, config) => config?.liveSeconds ? new Date(Date.parse(iso) + config.liveSeconds * 1000).toISOString() : plus(iso, config.turnHours);
const plus = (iso, hours) => new Date(Date.parse(iso) + hours * 3600000).toISOString();
const parse = text => { try { return JSON.parse(text); } catch { return null; } };

let schemaReady = null;
const ensureMpSchema = db => (schemaReady ??= db.batch([...PROFILE_SCHEMA, ...MULTIPLAYER_SCHEMA, ...SOCIAL_SCHEMA, ...CHAT_SCHEMA, ...TRACK_SCHEMA, ...CAREER_SCHEMA, ...CLUB_SCHEMA].map(sql => db.prepare(sql))).then(() => db.batch(ARCHIVE_GUARDS.map(sql => db.prepare(sql))).catch(() => null)).catch(error => { schemaReady = null; throw error; }));
export const ensureMultiplayerSchema = db => ensureMpSchema(db);
export const resetMpSchemaCache = () => { schemaReady = null; };

const fail = (status, message, extra) => { throw new HttpError(status, message, extra); };

// ---------- rate limits ----------
async function limit(db, user, bucket, max, windowSec, clock) {
  const now = Math.floor(Date.parse(nowIso(null, clock)) / 1000);
  const slot = Math.floor(now / windowSec);
  const id = `${user}:${bucket}:${slot}`;
  await db.prepare('INSERT INTO mp_limits (bucket, count, expires) VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET count = count + 1').bind(id, (slot + 2) * windowSec).run();
  const row = await db.prepare('SELECT count FROM mp_limits WHERE bucket = ?').bind(id).first();
  if ((row?.count ?? 1) > max) fail(429, 'Troppe richieste: riprova tra poco.', { code: 'rate' });
  if (Math.random() < 0.02) await db.prepare('DELETE FROM mp_limits WHERE expires < ?').bind(now).run();
}

// ---------- storage ----------
const matchRow = (db, id) => db.prepare('SELECT * FROM mp_matches WHERE id = ?').bind(id).first();
const playersOf = async (db, id) => withPublicNames(db, (await db.prepare('SELECT * FROM mp_players WHERE match_id = ? ORDER BY seat').bind(id).all()).results ?? []);
const seatOf = (players, userId) => players.find(item => item.user_id === userId)?.seat ?? null;
const turnsOf = async (db, id, week) => (await db.prepare('SELECT * FROM mp_turns WHERE match_id = ? AND week = ?').bind(id, week).all()).results ?? [];
async function loadMatch(db, id, userId, { needSeat = true } = {}) {
  if (!MATCH_ID.test(id ?? '')) fail(404, 'Partita non trovata.');
  const match = await matchRow(db, id);
  if (!match) fail(404, 'Partita non trovata.');
  const players = await playersOf(db, id);
  const seat = seatOf(players, userId);
  if (needSeat && !seat) fail(404, 'Partita non trovata.');   // a stranger cannot even tell the match exists
  return { match, players, seat };
}
// a live session starts only when both are really there (a fresh heartbeat of each); a match of the other formats starts as soon as both have confirmed
const bothPresent = (match, players, at) => parse(match.config)?.format !== 'live' || players.every(item => item.kind === 'ai' || (item.last_seen_at && (Date.parse(at) - Date.parse(item.last_seen_at)) / 1000 <= LIVE_PRESENCE_SECONDS));
const worldOf = match => parse(match.state);
// the open turns of a match of tracks: every track is at its own week, so the turns of the current week of each seat are read
const trackTurns = async (db, id) => (await db.prepare("SELECT t.* FROM mp_turns t JOIN mp_tracks k ON k.match_id = t.match_id AND k.seat = t.seat AND k.week = t.week WHERE t.match_id = ?").bind(id).all()).results ?? [];
// the identity of the party is public to both players (name, mark, colour, leader); nothing else of the setup is
const publicIdentity = player => { const setup = parse(player.setup); const party = setup?.party ?? null; return { party: typeof party?.name === 'string' ? party.name.slice(0, PARTY_LIMITS.name) : null, abbr: typeof party?.abbr === 'string' ? party.abbr.slice(0, PARTY_LIMITS.abbreviation) : null, color: typeof party?.color === 'string' && /^#[0-9a-f]{6}$/i.test(party.color) ? party.color : null, leader: [setup?.leader?.firstName, setup?.leader?.lastName].filter(item => typeof item === 'string').join(' ').slice(0, 50) || null }; };
// `portrait`: the avatar of the leader and the drawn logo of the party, for the screens of ONE match (lobby, match, result, rules before joining); the lists stay light and never carry them
const portraitOf = player => { const setup = parse(player.setup); return { avatar: setup?.leader?.avatar ?? null, gender: setup?.leader?.gender ?? null, logo: setup?.party?.logo ?? null, ref: setup?.party?.baselineId ? { baselineId: setup.party.baselineId } : setup?.party?.catalogId ? { catalogId: setup.party.catalogId } : null, priorities: setup?.priorities ?? [], profile: setup?.profile ?? null, ...(setup?.party?.description ? { description: setup.party.description } : {}) }; };
// Corsa a Palazzo Chigi: both seats play the party of the first one (the match itself is built that way), so whatever the guest sent, the screens show the party really played; his leader stays his own
const sharedParty = (config, players) => { const host = players.find(item => item.seat === 'A'); return config?.game === 'corsa' && host ? players.map(item => item.seat === 'A' || !item.setup ? item : { ...item, setup: JSON.stringify({ ...parse(host.setup), leader: parse(item.setup)?.leader }) }) : players; };
const publicPlayer = (player, portrait = false) => ({ seat: player.seat, kind: player.kind, name: player.name, ...publicIdentity(player), ...(portrait === true ? portraitOf(player) : {}), startConfirmed: Boolean(player.start_confirmed), joined: Boolean(player.user_id || player.kind === 'ai'), lastSeen: player.last_seen_at });

// The write that every change of the state goes through: the guard on `revision` makes two concurrent writers safe (one wins, the other is told to read again).
async function commit(db, match, patch, extra = []) {
  const next = match.revision + 1;
  const sets = ['revision = ?', 'updated_at = ?'], values = [next, patch.at];
  for (const [key, value] of Object.entries(patch.set ?? {})) { sets.push(`${key} = ?`); values.push(value); }
  const guard = db.prepare(`UPDATE mp_matches SET ${sets.join(', ')} WHERE id = ? AND revision = ?`).bind(...values, match.id, match.revision);
  // the other writes of the same change come BEFORE the guard, each on the revision that was read: written after it on `next`, the change that lost the race would find the revision of the one that won and pass by half
  const tail = extra.map(item => item(match.revision));
  const results = await db.batch([...tail, guard]);
  if (!results.at(-1)?.meta?.changes) return null;
  return next;
}
const eventStmt = (db, matchId, week, seat, kind, text, at, payload = null) => now => db.prepare('INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) SELECT ?, ?, ?, ?, ?, ?, ? WHERE (SELECT revision FROM mp_matches WHERE id = ?) = ?').bind(matchId, week, seat, kind, text, payload ? JSON.stringify(payload) : null, at, matchId, now);
const snapshotStmt = (db, matchId, week, state, at) => now => db.prepare('INSERT OR IGNORE INTO mp_snapshots (match_id, week, revision, state, hash, at) SELECT ?, ?, ?, ?, ?, ? WHERE (SELECT revision FROM mp_matches WHERE id = ?) = ?').bind(matchId, week, now + 1, state, stableHash(parse(state)?.poll ?? {}), at, matchId, now);
const dealStmts = (db, matchId, world, at) => world.negotiations.map(item => now => db.prepare('INSERT INTO mp_negotiations (match_id, id, from_seat, to_seat, type, status, terms, week, history, updated_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT revision FROM mp_matches WHERE id = ?) = ? ON CONFLICT(match_id, id) DO UPDATE SET status = excluded.status, history = excluded.history, updated_at = excluded.updated_at, terms = excluded.terms').bind(matchId, item.id, item.from, item.to, item.type, item.status, JSON.stringify(item.terms), item.week, JSON.stringify(item.history), at, matchId, now));

// ---------- a match: views ----------
function viewOf(match, players, seat, turns, now) {
  const world = worldOf(match);
  const base = {
    id: match.id, mode: match.mode, status: match.status, visibility: match.visibility, config: parse(match.config), week: match.week, revision: match.revision, serverTime: now, deadline: match.deadline_at,
    extension: parse(match.extension), me: seat, owner: match.owner_id === players.find(item => item.seat === seat)?.user_id, players: sharedParty(parse(match.config), players).map(item => publicPlayer(item, true)),
    created: match.created_at, started: match.started_at, finished: match.finished_at, winner: match.winner_seat, result: parse(match.result)
  };
  if (!world) return { ...base, lobby: { setup: players.find(item => item.seat === seat) ? parse(players.find(item => item.seat === seat).setup) : null } };
  const mine = turns.find(item => item.seat === seat);
  const rival = turns.find(item => item.seat === other(seat));
  const view = viewFor(world, seat);
  if (match.status !== 'finished') { delete view.config.seed; }
  return {
    ...base, game: view, options: match.status === 'running' ? optionsFor(world, seat) : null,
    turn: { week: match.week, confirmed: mine?.status === 'confirmed', auto: mine?.auto ?? null, draft: mine ? parse(mine.decisions) : null, opponentConfirmed: rival?.status === 'confirmed' },
    seed: match.status === 'finished' ? match.seed : undefined
  };
}

// ---------- the week ----------
// one dispatcher: a match of tracks is settled by worker-mp-tracks.js, a match of the first version (and a live Partito contro partito, which shares one world) by the function below
async function settleWeeks(env, db, id, clock) {
  const first = await matchRow(db, id);
  if (first && isTracksMatch(first)) return settleTracks(H, env, db, id, clock);
  return settleShared(env, db, id, clock);
}
async function settleShared(env, db, id, clock) {
  // runs every closed week of a match: both plans in (or the deadline passed, or the AI) → resolution. Up to 30 weeks per call, so that a long silence is caught up in one go.
  for (let guard = 0; guard < 30; guard++) {
    const match = await matchRow(db, id);
    if (!match || match.status !== 'running') return match;
    const world = worldOf(match);
    const at = nowIso(env, clock);
    const players = await playersOf(db, id);
    const turns = await turnsOf(db, id, match.week);
    const bySeat = Object.fromEntries(turns.map(item => [item.seat, item]));
    const ai = Object.fromEntries(players.filter(item => item.kind === 'ai').map(item => [item.seat, parse(item.setup)?.level ?? 'medio']));
    // the AI plans from public information at the start of the week, then confirms like anybody else
    for (const seat of Object.keys(ai)) if (!bySeat[seat]) {
      const decisions = aiDecide(world, seat, ai[seat]);
      await db.prepare('INSERT OR IGNORE INTO mp_turns (match_id, week, seat, decisions, status, auto, key, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(id, match.week, seat, JSON.stringify(decisions), 'confirmed', 'ai', null, at).run();
      bySeat[seat] = { seat, decisions: JSON.stringify(decisions), status: 'confirmed', auto: 'ai' };
    }
    const overdue = match.deadline_at && Date.parse(at) >= Date.parse(match.deadline_at);
    // a live session does not wait for somebody who is not there: when the other one has confirmed and this one has no heartbeat for LIVE_PRESENCE_SECONDS, the week closes at once with the automatic turn. Once:
    // the week after waits for its whole clock, so that who lost the connection has the time to come back (closing at once again and again, two clicks of the other one were a forfeit in two seconds)
    const live = parse(match.config)?.format === 'live';
    const gone = seat => live && !(world.parties[seat].missed > 0) && absentPlayer(players.find(item => item.seat === seat), at);
    const ready = SEATS.every(seat => bySeat[seat]?.status === 'confirmed' || (gone(seat) && bySeat[other(seat)]?.status === 'confirmed'));
    if (!ready && !overdue) return match;
    const plans = {}; const autos = [];
    for (const seat of SEATS) {
      if (bySeat[seat]?.status === 'confirmed') plans[seat] = parse(bySeat[seat].decisions);
      else { plans[seat] = bySeat[seat] ? parse(bySeat[seat].decisions) : prudentDecisions(world, seat); autos.push(seat); }
    }
    let next = world; const eventsOut = []; const note = [];
    // missed turns: counted on the party, and the forfeit follows the rule declared before the match
    const w = JSON.parse(JSON.stringify(world));
    for (const seat of SEATS) w.parties[seat].missed = autos.includes(seat) ? missedNext(w, seat) : 0;
    const forfeiter = SEATS.find(seat => autos.includes(seat) && w.parties[seat].missed >= MISSED_LIMIT && parse(match.config).timeout === 'forfeit');
    if (forfeiter && ai[forfeiter] === undefined) {
      next = forfeit(w, forfeiter, 'forfait'); note.push(`${w.parties[forfeiter].name} perde per forfait dopo ${MISSED_LIMIT} turni saltati.`);
    } else {
      const resolved = resolveWeek(w, plans);
      next = resolved.world;
      for (const item of resolved.report.public) eventsOut.push({ seat: null, kind: item.kind ?? 'cronaca', text: item.text });
      for (const seat of SEATS) for (const line of resolved.report.private[seat]) eventsOut.push({ seat, kind: 'privato', text: line });
      for (const seat of autos) note.push(`${w.parties[seat].name}: ${doneOf(w, seat) ? 'tempo scaduto, la settimana si chiude con le azioni già fatte' : `turno automatico (${bySeat[seat] ? 'ultima bozza' : 'linea prudente'})`}.`);
    }
    for (const text of note) eventsOut.push({ seat: null, kind: 'turno', text });
    // the AI answers the proposals it received and makes its own at the start of the new week
    if (next.status === 'running') { next = aiNegotiate(next, ai); }
    const finished = next.status === 'finished';
    const patch = { at, set: { state: JSON.stringify(next), week: next.week, status: finished ? 'finished' : 'running', deadline_at: finished ? null : turnEnd(at, parse(match.config)), extension: null, winner_seat: next.winner?.seat ?? null, finished_at: finished ? at : null, result: finished ? JSON.stringify({ winner: next.winner, poll: next.poll.national, seats: next.election?.seats ?? null, weeks: match.week }) : null } };
    const written = await commit(db, match, patch, [snapshotStmt(db, id, match.week, patch.set.state, at), ...eventsOut.map(item => eventStmt(db, id, match.week, item.seat, item.kind, item.text, at)), ...dealStmts(db, id, next, at)]);
    if (written === null) continue;   // somebody else closed the week: read again
    if (finished) { await afterMatchFinished(db, id, at).catch(() => null); return matchRow(db, id); }
  }
  return matchRow(db, id);
}
function aiNegotiate(world, ai) {
  let w = world;
  for (const [seat, level] of Object.entries(ai)) {
    for (const deal of w.negotiations.filter(item => item.status === 'proposta' && item.to === seat)) {
      const answer = aiRespond(w, seat, deal, level);
      const r = respondDeal(w, seat, deal.id, answer.action === 'accetta' ? 'accetta' : 'rifiuta');
      if (r.ok) w = r.world;
    }
    for (const offer of aiProposals(w, seat, level)) { const r = proposeDeal(w, seat, offer); if (r.ok) w = r.world; }
  }
  return w;
}

// A decision taken now in a match with one shared world: applied, paid and written at once in the party of who takes it. The other player sees it when the week closes (viewFor), and two players acting in
// the same instant never overwrite each other: the write goes through the revision of the match, and the one who arrives second is applied again on the new state.
async function actShared(db, id, seat, body, at) {
  for (let guard = 0; guard < 6; guard++) {
    const match = await matchRow(db, id);
    if (match?.status !== 'running') fail(409, 'La partita non è in corso.', { code: 'not-running' });
    if (Number(body.week) !== match.week) fail(409, 'La settimana è già cambiata: ricarica la partita.', { code: 'stale-week', week: match.week });
    if ((await turnsOf(db, id, match.week)).some(item => item.seat === seat && item.status === 'confirmed')) fail(409, 'Il turno è già stato confermato: non si modifica più.', { code: 'locked' });
    const world = worldOf(match);
    if (Number(body.n) !== (doneOf(world, seat)?.count ?? 0)) fail(409, 'Questa azione è già stata registrata.', { code: 'stale-act' });
    const out = applyNow(world, seat, body.step);
    if (!out.ok) fail(422, out.errors[0], { errors: out.errors, cost: out.cost });
    const written = await commit(db, match, { at, set: { state: JSON.stringify(out.world) } }, [...out.act.lines.map(text => eventStmt(db, id, match.week, seat, 'privato', text, at)),
      now => db.prepare("DELETE FROM mp_turns WHERE match_id = ? AND week = ? AND seat = ? AND status = 'draft' AND (SELECT revision FROM mp_matches WHERE id = ?) = ?").bind(id, match.week, seat, id, now)]);
    if (written !== null) return out;
  }
  fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
}

// ---------- start of a match ----------
async function startMatch(env, db, match, players, clock) {
  const at = nowIso(env, clock);
  const config = parse(match.config);
  if (isTracksMatch(match)) return startTracks(H, db, match, players, at);
  const setups = Object.fromEntries(players.map(item => [item.seat, parse(item.setup)]));
  const world = createDuel({ seed: match.seed, config, players: setups });
  const aiSeats = Object.fromEntries(players.filter(item => item.kind === 'ai').map(item => [item.seat, parse(item.setup)?.level ?? 'medio']));
  const next = aiNegotiate(world, aiSeats);
  const patch = { at, set: { state: JSON.stringify(next), status: 'running', week: 1, started_at: at, deadline_at: turnEnd(at, config) } };
  const written = await commit(db, match, patch, [snapshotStmt(db, match.id, 0, patch.set.state, at), eventStmt(db, match.id, 1, null, 'inizio', 'La partita comincia: primo turno.', at)]);
  if (written === null) return null;
  return matchRow(db, match.id);
}

// what the module of the tracks needs from this one (the writes that every change goes through, the readers, the rules of the answers)
const H = { fail, commit, eventStmt, snapshotStmt, matchRow, playersOf, turnsOf, nowIso, afterMatchFinished, publicPlayer, sharedParty, settleLegacy: (env, db, id, clock) => settleWeeks(env, db, id, clock) };
// the sweep of the running matches whose clock has passed (called by the cron of the Worker and, at most every 5 minutes, by a request)
// Every minute: the weeks of the live matches, careers and duels, at their second (worker-mp-career.js, liveTick)
export const tickLive = (env, db, options = {}) => liveTick(env, db, { ...options, also: {
  due: async (until, max) => (await db.prepare("SELECT id, deadline_at AS at FROM mp_matches WHERE status = 'running' AND deadline_at <= ? AND json_extract(config, '$.format') = 'live' ORDER BY deadline_at LIMIT ?").bind(until, max).all()).results ?? [],
  run: (id, at) => settleWeeks(env, db, id, () => new Date(at))
} });
// `part`: each one is a job of its own for the timetable (worker.js, runJob); without it, all of them, one after the other, and the errors of one never stop the others
const PARTS = { turni: (env, db, at) => sweepCareers(env, db, at), club: async (env, db, at) => { await sweepClubs(db, at); return {}; }, duelli: (env, db, at, clock) => sweepRunning(H, env, db, at, clock) };
export async function sweepRunningMatches(env, db, at, clock = null, part = null) {
  if (part) return PARTS[part](env, db, at, clock);
  const out = { seen: 0, moved: 0, errors: [] };
  for (const [name, run] of Object.entries(PARTS)) try { const r = await run(env, db, at, clock); out.seen += r.seen ?? 0; out.moved += r.moved ?? 0; out.errors.push(...(r.errors ?? [])); } catch (error) { out.errors.push(`${name}: ${error.message}`); }
  return out;
}
// ---------- the API ----------
export async function handleMultiplayer(request, env, url, { json, accountOf, ensureSchema, clock = null, levels = null }) {
  const path = url.pathname.replace(/\/+$/, '');
  if (path === '/api/mp/status') return json(request, { ok: true, enabled: enabled(env), service: 'multiplayer' });
  if (!enabled(env)) return json(request, { error: 'Il multiplayer non è attivo su questo sito.', code: 'disabled' }, 404);
  const db = env.ACCOUNTS;
  if (!db) return json(request, { error: 'Gli account non sono configurati su questo sito.' }, 503);
  await ensureSchema?.(db);
  await ensureMpSchema(db);
  const signed = await accountOf(db, request);
  if (!signed) return json(request, { error: 'Accedi con il tuo account per giocare in multiplayer.', code: 'login' }, 401);
  // in the Multiplayer a player is the public name of its profile: the login stays with the account (worker-profile.js)
  const account = { ...signed, username: (await nameOf(db, signed.id)) ?? 'Giocatore' };
  let routeKey = null;
  try {
    if (request.method === 'POST' || request.method === 'PUT') {
      routeKey = request.headers.get('idempotency-key');
      if (routeKey !== null && !KEY.test(routeKey)) return json(request, { error: 'Chiave di idempotenza non valida.' }, 400);
      if (routeKey) {
        const made = await db.prepare('INSERT OR IGNORE INTO mp_requests (user_id, key, route, status, body, at) VALUES (?, ?, ?, NULL, NULL, ?)').bind(account.id, routeKey, path, nowIso(env, clock)).run();
        if (!made?.meta?.changes) {
          const old = await db.prepare('SELECT route, status, body FROM mp_requests WHERE user_id = ? AND key = ?').bind(account.id, routeKey).first();
          if (old?.route !== path) return json(request, { error: 'Questa chiave è già stata usata per un’altra richiesta.', code: 'key-reuse' }, 409);
          if (old?.body) return new Response(old.body, { status: old.status ?? 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-idempotent-replay': '1' } });
          // an answer that was never written after a minute belongs to a request cut half way: whoever takes the key over (one only) runs it again, and the guards on the state keep it from counting twice
          const now = nowIso(env, clock);
          const taken = await db.prepare('UPDATE mp_requests SET at = ? WHERE user_id = ? AND key = ? AND body IS NULL AND at < ?').bind(now, account.id, routeKey, new Date(Date.parse(now) - STALE_REQUEST_SECONDS * 1000).toISOString()).run();
          if (!taken?.meta?.changes) return json(request, { error: 'La stessa richiesta è ancora in elaborazione.', code: 'in-progress' }, 409);
        }
      }
    }
    let body = {};
    if (request.method === 'POST' || request.method === 'PUT') {
      const text = await request.text();
      if (text.length > (path.startsWith('/api/mp/careers') ? MAX_CAREER_BODY : MAX_BODY)) fail(413, 'Richiesta troppo grande.');
      if (text) { body = parse(text); if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Richiesta non valida.'); }
    }
    await limit(db, account.id, request.method === 'GET' ? 'read' : 'write', request.method === 'GET' ? 240 : 90, 60, clock);
    await sweepMultiplayer(db, nowIso(env, clock), { pairing: searchPairing }).then(done => done?.skipped ? null : sweepRunning(H, env, db, nowIso(env, clock), clock)).catch(() => null);   // at most every 5 minutes: expiry of lobbies and invitations does not wait for a screen
    const moment = nowIso(env, clock);
    if (body.player) await ownLogo(db, account, body.player, moment);
    const answer = (path.startsWith('/api/mp/logos') ? await logoRoutes({ path, method: request.method, body, account, db, at: moment, ok: (data, code = 200) => ({ status: code, body: data }), fail, limit: (bucket, max, seconds) => limit(db, account.id, bucket, max, seconds, clock) }) : null) ?? await route(request, env, db, account, url, path, body, clock, levels);
    if (answer.body?.match) veilLogos(answer.body.match);
    const status = answer.status ?? 200;
    const text = JSON.stringify(answer.body);
    if (routeKey) await db.prepare('UPDATE mp_requests SET status = ?, body = ? WHERE user_id = ? AND key = ?').bind(status, text, account.id, routeKey).run();
    return new Response(text, { status, headers: json(request, {}, 200).headers });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    if (status === 500 && globalThis.process?.env?.MP_DEBUG) console.error(error);
    const body = error instanceof HttpError ? { error: error.message, ...error.extra } : { error: 'Errore interno del multiplayer.' };
    // only what was DONE is remembered. A refusal (invalid plan, too many requests, state changed) did nothing: kept under the key of the turn it would refuse the corrected plan too, until the match is lost
    if (routeKey) { try { await db.prepare('DELETE FROM mp_requests WHERE user_id = ? AND key = ? AND body IS NULL').bind(account.id, routeKey).run(); } catch { /* the key stays open */ } }
    return json(request, body, status);
  }
}

// the two parties of a duel must be told apart: same name or same mark as the opponent's is refused with a clear message
function assertDistinctParty(players, mine) {
  for (const item of players) { const theirs = parse(item.setup)?.party; if (theirs && partiesClash(mine.party, theirs)) fail(422, 'L’avversario ha già un partito con questo nome o questa sigla: scegline uno diverso.', { code: 'party-clash' }); }
}
const ok = (body, status = 200) => ({ body: { ok: true, ...body }, status });
export function publicRules() {
  return {
    scenarios: Object.values(SCENARIOS).map(item => ({ id: item.id, label: item.label, detail: item.detail, unit: item.unit, seats: item.seats, threshold: item.threshold, bonus: item.bonus, territories: item.territories })),
    objectives: Object.values(OBJECTIVES), modes: Object.values(MODES), durations: DURATIONS, turnHours: TURN_HOURS, timeouts: Object.values(TIMEOUT_RULES), aiLevels: Object.values(AI_LEVELS),
    profiles: Object.values(PROFILES), themes: THEMES, areas: AREAS, staff: Object.values(STAFF), staffFree: STAFF_FREE, reforms: REFORMS, dealTypes: Object.values(DEAL_TYPES), dealLimits: DEAL_LIMITS, weeklyAp: WEEKLY_AP, missedLimit: MISSED_LIMIT, extensionHours: EXTENSION_HOURS,
    v2: { objectiveByScenario: OBJECTIVE_BY_SCENARIO, corsaObjective: 'governo', partitoObjective: PARTITO.objective, maxPriorities: 4, minPriorities: 3, positions: ['economia', 'welfare', 'ambiente', 'europa'], games: Object.values(GAMES), formats: Object.values(FORMATS), asyncHours: ASYNC_HOURS, liveSeconds: LIVE_SECONDS, liveWeeks: LIVE_WEEKS, corsaDurations: CORSA_DURATIONS, endless: { weeks: ENDLESS.weeks, term: ENDLESS.term, congressEvery: ENDLESS.congressEvery, checkEvery: ENDLESS.checkEvery, criteria: ENDLESS_CRITERIA }, livePresenceSeconds: LIVE_PRESENCE_SECONDS, liveLobbyMinutes: LIVE_LOBBY_MINUTES, fieldLevel: GHOST_LEVEL, baseline: DUEL_BASELINE.parties.map(item => ({ id: item.id, name: item.name, abbr: item.abbr, color: item.color, lean: item.lean })) },
    social: { queueWaits: SOCIAL.queueWaits, searchDays: SOCIAL.searchDays, searchDefaultDays: SOCIAL.searchDefaultDays, heartbeatSeconds: SOCIAL.heartbeatSeconds, tournamentSizes: SOCIAL.tournament.sizes, readyExpireHours: SOCIAL.readyExpireHours, quick: QUICK_MESSAGES, reactions: QUICK_REACTIONS, reportReasons: REPORT_REASONS, rankedMinGames: SOCIAL.rating.rankedMinGames },
    activities: Object.values(CATALOG).map(item => ({ id: item.id, label: item.label, category: item.category })), rewards: { enabled: false, text: 'Le ricompense con video non danno vantaggi nelle sfide: sono disattivate in tutte le partite multiplayer.' }
  };
}

// two searches meet also in the periodic sweep (worker.js, scheduled): the limit of open matches is the one of the creation
export const searchPairing = { get activeCount() { return activeCount; }, get MAX_ACTIVE() { return MAX_ACTIVE; } };
async function activeCount(db, userId) {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM mp_players JOIN mp_matches ON mp_matches.id = mp_players.match_id WHERE mp_players.user_id = ? AND mp_matches.status IN ('lobby','ready','running')").bind(userId).first();
  return row?.n ?? 0;
}
const matchSummary = (match, seats, userId, players = sharedParty(parse(match.config), seats)) => ({ id: match.id, mode: match.mode, status: match.status, week: match.week, config: parse(match.config), seat: seatOf(players, userId), players: players.map(item => publicPlayer(item)), deadline: match.deadline_at, created: match.created_at, finished: match.finished_at, winner: match.winner_seat, reason: parse(match.result)?.winner?.reason ?? null, visibility: match.visibility });


// ---------- friends and direct challenges ----------
// A friend list that lives on the server (never in the browser): search by username among the existing accounts (nothing else of an account is ever returned), requests with a state, a friendship per pair,
// and a direct challenge = a private lobby (the same mp_matches / mp_players / engine as every duel) with an addressee, an expiry and an inbox. No presence is published: the Worker has no reliable signal of it.
const CHALLENGE_HOURS = 48, REQUEST_COOLDOWN_HOURS = 24, MAX_PENDING_OUT = 30, MAX_FRIENDS = 200;
const pairOf = (a, b) => (a < b ? [a, b] : [b, a]);
const namesOf = async (db, ids) => { const found = await namesOfMany(db, ids); const out = new Map(); for (const id of new Set(ids)) out.set(id, found.get(id) ?? 'Giocatore'); return out; };
const friendsWith = async (db, a, b) => { const [x, y] = pairOf(a, b); return Boolean(await db.prepare('SELECT 1 AS yes FROM mp_friends WHERE user_a = ? AND user_b = ?').bind(x, y).first()); };
// `userId`: a READ of the friends sweeps only the challenges that player is part of (what he sees is always exact; nobody else's rows are scanned on every read); the writes (and the periodic sweep) go on
// sweeping all of them. The expiry is also checked by every counter, so a challenge nobody has read yet never counts as open.
async function sweepChallenges(db, at, userId = null) {
  // expired, or whose lobby is gone (abandoned by its owner, already started): the challenge closes and the empty lobby with it
  const base = "SELECT mp_challenges.id, mp_challenges.match_id, mp_challenges.expires_at, mp_matches.status AS match_status FROM mp_challenges LEFT JOIN mp_matches ON mp_matches.id = mp_challenges.match_id WHERE mp_challenges.status = 'pending'";
  const rows = (userId ? await db.prepare(`${base} AND (mp_challenges.from_user = ? OR mp_challenges.to_user = ?)`).bind(userId, userId).all() : await db.prepare(base).all()).results ?? [];
  for (const row of rows) {
    const expired = Date.parse(row.expires_at) < Date.parse(at);
    if (!expired && row.match_status === 'lobby') continue;
    await db.prepare("UPDATE mp_challenges SET status = ?, updated_at = ? WHERE id = ? AND status = 'pending'").bind(expired ? 'expired' : 'cancelled', at, row.id).run();
    if (expired) await db.prepare("UPDATE mp_matches SET status = 'abandoned', updated_at = ?, finished_at = ? WHERE id = ? AND status = 'lobby' AND EXISTS (SELECT 1 FROM mp_challenges WHERE id = ? AND status = 'expired')").bind(at, at, row.match_id, row.id).run();
  }
}
async function friendsOverview(db, userId, at) {
  await sweepChallenges(db, at, userId);
  // the five lists are independent: asked together
  const [friendRows, inc, out, chIn, chOut] = (await Promise.all([
    db.prepare('SELECT user_a, user_b, since FROM mp_friends WHERE user_a = ? OR user_b = ? ORDER BY since DESC LIMIT 200').bind(userId, userId).all(),
    db.prepare("SELECT from_user, created_at FROM mp_friend_requests WHERE to_user = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 50").bind(userId).all(),
    db.prepare("SELECT to_user, created_at FROM mp_friend_requests WHERE from_user = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 50").bind(userId).all(),
    db.prepare("SELECT id, match_id, from_user, created_at, expires_at FROM mp_challenges WHERE to_user = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 20").bind(userId).all(),
    db.prepare("SELECT id, match_id, to_user, created_at, expires_at FROM mp_challenges WHERE from_user = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 20").bind(userId).all()
  ])).map(result => result.results ?? []);
  const others = friendRows.map(r => (r.user_a === userId ? r.user_b : r.user_a));
  // names, the configs of the challenged matches and the presence of every friend: one query per kind (in chunks), not one per person
  const matchIds = [...new Set([...chIn, ...chOut].map(r => r.match_id))];
  const [names, presence, configs] = await Promise.all([
    namesOf(db, [...others, ...inc.map(r => r.from_user), ...out.map(r => r.to_user), ...chIn.map(r => r.from_user), ...chOut.map(r => r.to_user)]),
    presenceForMany(db, userId, others, at),
    (async () => { const map = new Map(); for (let k = 0; k < matchIds.length; k += 90) { const part = matchIds.slice(k, k + 90); for (const row of (await db.prepare(`SELECT id, config FROM mp_matches WHERE id IN (${part.map(() => '?').join(',')})`).bind(...part).all()).results ?? []) map.set(row.id, parse(row.config) ?? {}); } return map; })()
  ]);
  const summary = matchId => { const cfg = configs.get(matchId) ?? {}; return { scenario: cfg.scenario ?? null, objective: cfg.objective ?? null, weeks: cfg.weeks ?? null, mode: cfg.mode ?? null, ...(cfg.game ? { v: cfg.v, game: cfg.game, format: cfg.format, asyncHours: cfg.asyncHours ?? null, clock: cfg.clock ?? null, liveSeconds: cfg.liveSeconds ?? null, ...(cfg.place ? { place: cfg.place } : {}) } : {}) }; };   // the public summary of a challenge: the second version adds game and format (rules, never decisions)
  const pending = new Set(chOut.map(r => r.to_user));
  return {
    friends: others.map((other, index) => ({ username: names.get(other), since: friendRows[index].since, challengePending: pending.has(other) })),
    incoming: inc.map(r => ({ username: names.get(r.from_user), at: r.created_at })),
    outgoing: out.map(r => ({ username: names.get(r.to_user), at: r.created_at })),
    challenges: {
      incoming: chIn.map(r => ({ id: r.id, from: names.get(r.from_user), at: r.created_at, expires: r.expires_at, config: summary(r.match_id) })),
      outgoing: chOut.map(r => ({ id: r.id, to: names.get(r.to_user), matchId: r.match_id, at: r.created_at, expires: r.expires_at, config: summary(r.match_id) }))
    },
    presence: Object.fromEntries(others.map(other => [names.get(other), presence.get(other)])),
    counters: await hubCounters(db, userId, at)
  };
}
async function socialRoute({ db, account, path, method, body, url, at, clock, levels = null }) {
  if (path === '/api/mp/friends' && method === 'GET') return ok(await friendsOverview(db, account.id, at));
  if (path === '/api/mp/users' && method === 'GET') {
    await limit(db, account.id, 'search', 30, 60, clock);
    const q = String(url.searchParams.get('q') ?? '').trim();
    if (nameKey(q).length < 3 || q.length > 40) return ok({ users: [], hint: 'Scrivi almeno tre caratteri del nome pubblico.' });
    const rows = await searchNames(db, q, account.id);
    const users = [];
    for (const row of rows) {
      const friend = await friendsWith(db, account.id, row.id);
      const sent = await db.prepare("SELECT 1 AS yes FROM mp_friend_requests WHERE from_user = ? AND to_user = ? AND status = 'pending'").bind(account.id, row.id).first();
      const got = await db.prepare("SELECT 1 AS yes FROM mp_friend_requests WHERE from_user = ? AND to_user = ? AND status = 'pending'").bind(row.id, account.id).first();
      users.push({ username: row.username, relation: friend ? 'friend' : sent ? 'sent' : got ? 'received' : 'none' });
    }
    return ok({ users });
  }
  const named = async () => { const user = await userByName(db, body.username); if (!user) fail(404, 'Nessun giocatore con questo nome pubblico.', { code: 'no-user' }); if (user.id === account.id) fail(422, 'Non puoi scegliere te stesso.', { code: 'self' }); return user; };
  if (path === '/api/mp/friends/request' && method === 'POST') {
    await limit(db, account.id, 'friend-request', 20, 3600, clock);
    const user = await named();
    await assertNotBlocked(db, account.id, user.id);
    if (await friendsWith(db, account.id, user.id)) return ok({ state: 'friends', username: user.username });
    // the other side already asked: the two requests meet and the friendship is made (once)
    const reverse = await db.prepare("SELECT status FROM mp_friend_requests WHERE from_user = ? AND to_user = ?").bind(user.id, account.id).first();
    if (reverse?.status === 'pending') {
      const [a, b] = pairOf(account.id, user.id);
      await db.batch([db.prepare("UPDATE mp_friend_requests SET status = 'accepted', updated_at = ? WHERE from_user = ? AND to_user = ? AND status = 'pending'").bind(at, user.id, account.id), db.prepare('INSERT OR IGNORE INTO mp_friends (user_a, user_b, since) VALUES (?, ?, ?)').bind(a, b, at)]);
      return ok({ state: 'friends', username: user.username });
    }
    const mine = await db.prepare('SELECT status, updated_at FROM mp_friend_requests WHERE from_user = ? AND to_user = ?').bind(account.id, user.id).first();
    if (mine?.status === 'pending') return ok({ state: 'pending', username: user.username });
    if (mine?.status === 'declined' && Date.parse(at) - Date.parse(mine.updated_at) < REQUEST_COOLDOWN_HOURS * 3600000) fail(429, 'Questa persona ha rifiutato da poco: puoi riprovare domani.', { code: 'cooldown' });
    const pendingOut = await db.prepare("SELECT COUNT(*) AS n FROM mp_friend_requests WHERE from_user = ? AND status = 'pending'").bind(account.id).first();
    if ((pendingOut?.n ?? 0) >= MAX_PENDING_OUT) fail(429, 'Hai già troppe richieste in attesa.', { code: 'too-many-requests' });
    const count = await db.prepare('SELECT COUNT(*) AS n FROM mp_friends WHERE user_a = ? OR user_b = ?').bind(account.id, account.id).first();
    if ((count?.n ?? 0) >= MAX_FRIENDS) fail(409, `La lista amici è piena (${MAX_FRIENDS}).`, { code: 'friends-full' });
    await db.prepare("INSERT INTO mp_friend_requests (from_user, to_user, status, created_at, updated_at) VALUES (?, ?, 'pending', ?, ?) ON CONFLICT(from_user, to_user) DO UPDATE SET status = 'pending', updated_at = excluded.updated_at").bind(account.id, user.id, at, at).run();
    return ok({ state: 'pending', username: user.username }, 201);
  }
  if (path === '/api/mp/friends/respond' && method === 'POST') {
    const user = await named();
    const row = await db.prepare('SELECT status FROM mp_friend_requests WHERE from_user = ? AND to_user = ?').bind(user.id, account.id).first();
    if (!row) fail(404, 'Nessuna richiesta da questa persona.', { code: 'no-request' });
    if (row.status !== 'pending') return ok({ state: row.status === 'accepted' && await friendsWith(db, account.id, user.id) ? 'friends' : row.status, username: user.username });
    if (body.accept === true) {
      const [a, b] = pairOf(account.id, user.id);
      await db.batch([db.prepare("UPDATE mp_friend_requests SET status = 'accepted', updated_at = ? WHERE from_user = ? AND to_user = ? AND status = 'pending'").bind(at, user.id, account.id), db.prepare('INSERT OR IGNORE INTO mp_friends (user_a, user_b, since) VALUES (?, ?, ?)').bind(a, b, at)]);
      return ok({ state: 'friends', username: user.username });
    }
    await db.prepare("UPDATE mp_friend_requests SET status = 'declined', updated_at = ? WHERE from_user = ? AND to_user = ? AND status = 'pending'").bind(at, user.id, account.id).run();
    return ok({ state: 'declined', username: user.username });
  }
  if (path === '/api/mp/friends/cancel' && method === 'POST') {
    const user = await named();
    await db.prepare("UPDATE mp_friend_requests SET status = 'cancelled', updated_at = ? WHERE from_user = ? AND to_user = ? AND status = 'pending'").bind(at, account.id, user.id).run();
    return ok({ state: 'cancelled', username: user.username });
  }
  if (path === '/api/mp/friends/remove' && method === 'POST') {
    const user = await named();
    const [a, b] = pairOf(account.id, user.id);
    await db.batch([
      db.prepare('DELETE FROM mp_friends WHERE user_a = ? AND user_b = ?').bind(a, b),
      db.prepare("UPDATE mp_friend_requests SET status = 'cancelled', updated_at = ? WHERE ((from_user = ? AND to_user = ?) OR (from_user = ? AND to_user = ?)) AND status = 'pending'").bind(at, account.id, user.id, user.id, account.id),
      db.prepare("UPDATE mp_challenges SET status = 'cancelled', updated_at = ? WHERE ((from_user = ? AND to_user = ?) OR (from_user = ? AND to_user = ?)) AND status = 'pending'").bind(at, account.id, user.id, user.id, account.id)
    ]);
    return ok({ state: 'removed', username: user.username });
  }
  // the small cards of the lists: at most 60 names at a time; whoever is not let in by the owner gets the name only
  if (path === '/api/mp/cards' && method === 'POST') {
    await limit(db, account.id, 'cards', 60, 60, clock);
    const names = [...new Set((Array.isArray(body.names) ? body.names : []).filter(item => typeof item === 'string' && item.length <= 40))].slice(0, 60), ids = new Map();
    for (const name of names) { const user = await userByName(db, name); if (user) ids.set(name, user.id); }
    const cards = await cardsOf(db, account.id, [...ids.values()], { levels });
    return ok({ cards: Object.fromEntries([...ids].filter(([, id]) => cards.has(id)).map(([name, id]) => [name, cards.get(id)])) });
  }
  const profile = /^\/api\/mp\/users\/([^/]{1,240})\/profile$/.exec(path);
  if (profile && method === 'GET') {
    let wanted = ''; try { wanted = decodeURIComponent(profile[1]); } catch { /* not a name */ }
    const user = await userByName(db, wanted), friend = user ? await friendsWith(db, account.id, user.id) : false;
    const card = user ? await publicProfile(db, account.id, user.id, { levels }) : null;
    if (!card) fail(404, 'Profilo non disponibile: il giocatore non lo mostra a tutti.', { code: 'no-profile' });
    const rows = (await db.prepare("SELECT mp_players.seat AS seat, mp_matches.winner_seat AS winner, mp_matches.mode AS mode FROM mp_players JOIN mp_matches ON mp_matches.id = mp_players.match_id WHERE mp_players.user_id = ? AND mp_matches.status = 'finished'").bind(user.id).all()).results ?? [];
    const human = rows.filter(r => r.mode === 'human');
    const won = human.filter(r => r.winner === r.seat).length;
    const [a, b] = pairOf(account.id, user.id);
    const since = (await db.prepare('SELECT since FROM mp_friends WHERE user_a = ? AND user_b = ?').bind(a, b).first())?.since ?? null;
    const together = (await db.prepare("SELECT COUNT(*) AS n FROM mp_players me JOIN mp_players him ON him.match_id = me.match_id AND him.user_id = ? JOIN mp_matches ON mp_matches.id = me.match_id WHERE me.user_id = ? AND mp_matches.status = 'finished'").bind(user.id, account.id).first())?.n ?? 0;
    return ok({ profile: { ...card, username: user.username, friend, since, played: human.length, won, lost: human.length - won, againstAi: rows.length - human.length, withYou: together } });
  }
  if (path === '/api/mp/challenges' && method === 'POST') {
    await limit(db, account.id, 'challenge', 10, 3600, clock);
    const user = await named();
    await assertNotBlocked(db, account.id, user.id);
    const inside = await sameClub(db, account.id, user.id);   // (a member of one's own club may be challenged like a friend)
    if (!inside && !(await friendsWith(db, account.id, user.id))) fail(403, body.club === true ? 'Questo giocatore non è nel tuo club.' : 'Puoi sfidare solo i tuoi amici: invia prima una richiesta di amicizia.', { code: 'not-friends' });
    await sweepChallenges(db, at);
    const dup = await db.prepare("SELECT id, match_id FROM mp_challenges WHERE from_user = ? AND to_user = ? AND status = 'pending'").bind(account.id, user.id).first();
    if (dup) fail(409, 'Hai già una sfida in attesa con questo giocatore: annullala o aspetta la risposta.', { code: 'pending', id: dup.id, matchId: dup.match_id });
    if (await activeCount(db, account.id) >= MAX_ACTIVE) fail(409, `Hai già ${MAX_ACTIVE} partite aperte: concludine una prima.`, { code: 'too-many' });
    const cfg = newMatchConfig(body.config);
    if (!cfg.ok) fail(422, cfg.errors[0], { errors: cfg.errors });
    const me = normalizePlayer(body.player, account.username, { second: Boolean(cfg.config.v) });
    if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
    const matchId = randomHex(8), challengeId = randomHex(8), seed = randomHex(16);
    try {
      await db.batch([
        db.prepare('INSERT INTO mp_matches (id, owner_id, mode, status, visibility, config, seed, week, revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)').bind(matchId, account.id, 'human', 'lobby', 'private', JSON.stringify(cfg.config), seed, at, at),
        db.prepare('INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)').bind(matchId, 'A', account.id, 'human', account.username, JSON.stringify({ ...me.player, kind: 'human' }), at, at),
        db.prepare("INSERT INTO mp_challenges (id, match_id, from_user, to_user, status, created_at, expires_at, updated_at) VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)").bind(challengeId, matchId, account.id, user.id, at, plus(at, CHALLENGE_HOURS), at),
        ...(inside ? [duelNote(db, matchId, inside, account.id, user.id, at)] : [])
      ]);
    } catch (error) { fail(409, 'Hai già una sfida in attesa con questo giocatore.', { code: 'pending' }); }
    return ok({ id: matchId, challengeId, to: user.username, expires: plus(at, CHALLENGE_HOURS) }, 201);
  }
  const ch = /^\/api\/mp\/challenges\/([a-z0-9]+)\/(respond|cancel)$/.exec(path);
  if (ch && method === 'POST') {
    await sweepChallenges(db, at);
    const row = await db.prepare('SELECT * FROM mp_challenges WHERE id = ?').bind(ch[1]).first();
    const mineAsTarget = row?.to_user === account.id, mineAsSender = row?.from_user === account.id;
    if (!row || !(mineAsTarget || mineAsSender)) fail(404, 'Sfida non trovata.', { code: 'no-challenge' });
    // Every transition is ONE guarded update («… WHERE status = 'pending'»): of two simultaneous requests (cancel / accept / decline / expiry) exactly one wins, and the other one is told the REAL state the challenge ended in.
    const settled = async () => { const now = await db.prepare('SELECT status, match_id FROM mp_challenges WHERE id = ?').bind(row.id).first(); return { state: now?.status ?? 'cancelled', id: now?.status === 'accepted' ? now.match_id : null }; };
    const closeLobby = state => db.prepare("UPDATE mp_matches SET status = 'abandoned', updated_at = ?, finished_at = ? WHERE id = ? AND status = 'lobby' AND EXISTS (SELECT 1 FROM mp_challenges WHERE id = ? AND status = ?)").bind(at, at, row.match_id, row.id, state);
    if (ch[2] === 'cancel') {
      if (!mineAsSender) fail(403, 'Solo chi ha lanciato la sfida può annullarla.');
      if (row.status === 'pending') await db.batch([db.prepare("UPDATE mp_challenges SET status = 'cancelled', updated_at = ? WHERE id = ? AND status = 'pending'").bind(at, row.id), closeLobby('cancelled')]);
      return ok(await settled());
    }
    if (!mineAsTarget) fail(403, 'Può rispondere solo chi è stato sfidato.');
    if (row.status !== 'pending') return ok(await settled());
    if (body.accept !== true) {
      await db.batch([db.prepare("UPDATE mp_challenges SET status = 'declined', updated_at = ? WHERE id = ? AND status = 'pending'").bind(at, row.id), closeLobby('declined')]);
      return ok(await settled());
    }
    if (await isBlocked(db, row.from_user, row.to_user)) fail(403, 'Non puoi interagire con questo giocatore.', { code: 'blocked' });
    if (await activeCount(db, account.id) >= MAX_ACTIVE) fail(409, `Hai già ${MAX_ACTIVE} partite aperte: concludine una prima.`, { code: 'too-many' });
    const match = await matchRow(db, row.match_id);
    const me = normalizePlayer(body.player, account.username, { second: Boolean(parse(match?.config)?.v) });
    if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
    if (!match || match.status !== 'lobby') return ok(await settled());
    assertDistinctParty(await playersOf(db, row.match_id), me.player);
    // claim and seat in one batch: the seat is taken only if the claim is the one that won
    const result = await db.batch([
      db.prepare("UPDATE mp_challenges SET status = 'accepted', updated_at = ? WHERE id = ? AND status = 'pending' AND EXISTS (SELECT 1 FROM mp_matches WHERE id = ? AND status = 'lobby')").bind(at, row.id, row.match_id),
      db.prepare("INSERT OR IGNORE INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at, last_seen_at) SELECT ?, ?, ?, ?, ?, ?, 0, ?, ? WHERE EXISTS (SELECT 1 FROM mp_challenges WHERE id = ? AND status = 'accepted' AND to_user = ?)").bind(row.match_id, 'B', account.id, 'human', account.username, JSON.stringify({ ...me.player, kind: 'human' }), at, at, row.id, account.id)
    ]);
    if (!result[0]?.meta?.changes) return ok(await settled());   // lost the race (cancelled, declined, expired, or closed): the real state is returned, never «accepted»
    if (!result[1]?.meta?.changes) fail(409, 'La sfida è già al completo.', { code: 'full' });
    await db.prepare("UPDATE mp_matches SET status = 'ready', updated_at = ? WHERE id = ? AND status = 'lobby'").bind(at, row.match_id).run();
    await db.prepare('INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) VALUES (?, 1, NULL, ?, ?, NULL, ?)').bind(row.match_id, 'lobby', 'La sfida è accettata: confermate le regole per cominciare.', at).run();
    return ok({ state: 'accepted', id: row.match_id });
  }
  return null;
}

async function route(request, env, db, account, url, path, body, clock, levels = null) {
  const at = nowIso(env, clock);
  const method = request.method;
  if (path === '/api/mp/rules' && method === 'GET') return ok({ rules: publicRules() });
  const social = await socialRoute({ db, account, path, method, body, url, at, clock, levels });
  if (social) return social;
  const notify = env.PUSH_ENABLED === '1' ? async (to, dedupe) => { await ensurePushSchema(db); return pushNotify(db, to, 'chat_message', { route: 'multiplayer:chat', dedupe, clock }); } : null;
  const chat = await chatRoutes({ db, account, path, method, body, url, at, clock, limit, ok, notify });
  if (chat) return chat;
  if (/^\/api\/mp\/(careers|clubs|cups)(\/|$)/.test(path)) {
    const say = env.PUSH_ENABLED === '1' ? async (to, event, dedupe, route = 'multiplayer') => { await ensurePushSchema(db); return pushNotify(db, to, event, { vars: { name: account.username }, route, dedupe, clock }); } : null;
    if (!path.startsWith('/api/mp/careers')) return clubRoutes({ db, account, path, method, body, at, query: url.searchParams.get('q') ?? '', limit: (bucket, max, seconds) => limit(db, account.id, bucket, max, seconds, clock), notify: say });
    return careerRoutes({ env, db, account, path, method, body, url, at, limit: (bucket, max, seconds) => limit(db, account.id, bucket, max, seconds, clock), notify: say });
  }
  const extra = await socialRoutes({ db, account, path, method, body, url, at, clock, limit, ok, helpers: { loadMatch, activeCount, MAX_ACTIVE, AI_LEVELS, aiSetup: aiPlayerSetup, openRooms: game => openRooms(db, account.id, at, game) } });
  if (extra) return extra;
  // ----- lists
  if (path === '/api/mp/matches' && method === 'GET') {
    const rows = (await db.prepare('SELECT mp_matches.* FROM mp_matches JOIN mp_players ON mp_players.match_id = mp_matches.id WHERE mp_players.user_id = ? ORDER BY CASE WHEN mp_matches.status IN (\'running\', \'ready\', \'lobby\') THEN 0 ELSE 1 END, mp_matches.updated_at DESC LIMIT 60').bind(account.id).all()).results ?? [];
    const out = [];
    // a match that cannot be brought up to date is listed as it is written: it never takes the others off the list
    for (const match of rows) { const settled = match.status === 'running' ? await settleWeeks(env, db, match.id, clock).catch(() => null) ?? match : match; const seats = await playersOf(db, match.id); out.push({ ...matchSummary(settled, seats, account.id), ...await myClock(db, settled, seatOf(seats, account.id)) }); }
    return ok({ matches: out });
  }
  if (path === '/api/mp/open' && method === 'GET') {
    const rows = (await db.prepare("SELECT * FROM mp_matches WHERE status = 'lobby' AND visibility = 'open' AND owner_id <> ? ORDER BY created_at DESC LIMIT 20").bind(account.id).all()).results ?? [];
    const out = [];
    for (const match of rows) { if (await isBlocked(db, account.id, match.owner_id)) continue; const players = await playersOf(db, match.id); out.push({ id: match.id, config: parse(match.config), owner: players[0]?.name ?? 'Giocatore', party: parse(players[0]?.setup)?.party?.name ?? null, created: match.created_at }); }
    return ok({ matches: out });
  }
  // ----- creation
  if (path === '/api/mp/matches' && method === 'POST') {
    await limit(db, account.id, 'create', 12, 3600, clock);
    if (await activeCount(db, account.id) >= MAX_ACTIVE) fail(409, `Hai già ${MAX_ACTIVE} partite aperte: concludine una prima.`, { code: 'too-many' });
    const mode = body.mode === 'ai' ? 'ai' : 'human';
    // the training against the AI: a NEW match is of the second version (two personal tracks, the second one played by the server at the level chosen here), always at the player's own pace (never live: the AI has
    // no clock to keep). A request that names no game (an old client) stays a match of the first version, as before.
    const wantsSecond = mode === 'ai' && body.config && (body.config.game !== undefined || body.config.v !== undefined);
    const rawConfig = mode === 'ai' ? (wantsSecond ? { ...body.config, format: 'async' } : { mode: 'deadline', ...body.config, game: undefined, format: undefined, v: undefined }) : body.config;
    const cfg = newMatchConfig(rawConfig);
    if (!cfg.ok) fail(422, cfg.errors[0], { errors: cfg.errors });
    const me = normalizePlayer(body.player, account.username, { second: Boolean(cfg.config.v) });
    if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
    const visibility = mode === 'human' && body.visibility === 'open' ? 'open' : 'private';
    // friendly (private invitation, challenge, training) or competitive (open lobby, quick match, tournament): only the second one moves the ranking
    cfg.config.rules = { rewards: false, ranked: mode === 'human' && visibility === 'open' && !cfg.config.endless };   // a match without a length is never ranked: the ranking compares matches that end
    const id = randomHex(8);
    const seed = randomHex(16);
    const statements = [
      db.prepare('INSERT INTO mp_matches (id, owner_id, mode, status, visibility, config, seed, week, revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)').bind(id, account.id, mode, mode === 'ai' ? 'ready' : 'lobby', visibility, JSON.stringify(cfg.config), seed, at, at),
      db.prepare('INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)').bind(id, 'A', account.id, 'human', account.username, JSON.stringify({ ...me.player, kind: 'human' }), at, at)
    ];
    let code = null;
    if (mode === 'ai') {
      const level = AI_LEVELS[body.aiLevel] ? body.aiLevel : cfg.config.aiLevel;
      statements.push(db.prepare('INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at) VALUES (?, ?, NULL, ?, ?, ?, 1, ?)').bind(id, 'B', 'ai', `AI ${AI_LEVELS[level].label}`, JSON.stringify(aiPlayerSetup(seed, level, me.player.party)), at));
    } else { code = newCode(); statements.push(db.prepare('INSERT INTO mp_invites (code_hash, match_id, created_at, expires_at) VALUES (?, ?, ?, ?)').bind(await sha(normCode(code)), id, at, plus(at, INVITE_HOURS))); }
    await db.batch(statements);
    return ok({ id, code, codeExpires: code ? plus(at, INVITE_HOURS) : null, link: code ? `${url.origin}/?multiplayer=${encodeURIComponent(code)}` : null }, 201);
  }
  // ----- the rules of a match, BEFORE the wizard opens: the one who is invited sees mode, scenario, format, objective, length and the host's party (Corsa) without taking the code (which stays valid) or the seat.
  // Same checks and same limit as the join itself; only public facts are returned.
  if (path === '/api/mp/join/preview' && method === 'POST') {
    await limit(db, account.id, 'join', 8, 60, clock);
    let id = null, viaChallenge = false;
    if (body.challengeId) {
      // a direct challenge addressed to ME: its rules are mine to see before I answer
      const challenge = await db.prepare("SELECT match_id FROM mp_challenges WHERE id = ? AND to_user = ? AND status = 'pending'").bind(String(body.challengeId).slice(0, 40), account.id).first();
      if (!challenge) fail(404, 'Questa sfida non c’è più.', { code: 'closed' });
      id = challenge.match_id; viaChallenge = true;
    } else if (body.matchId) { id = String(body.matchId); if (!MATCH_ID.test(id)) fail(404, 'Questa partita non accetta nuovi giocatori.', { code: 'closed' }); }
    else {
      const code = normCode(body.code);
      if (code.length !== 10) fail(404, 'Codice non valido o scaduto.', { code: 'invite' });
      const invite = await db.prepare('SELECT * FROM mp_invites WHERE code_hash = ?').bind(await sha(code)).first();
      if (!invite || invite.used_at || Date.parse(invite.expires_at) < Date.parse(at)) fail(404, 'Codice non valido o scaduto.', { code: 'invite' });
      id = invite.match_id;
    }
    const match = await matchRow(db, id);
    if (!match || match.status !== 'lobby' || (body.matchId && !viaChallenge && match.visibility !== 'open')) fail(404, 'Questa partita non accetta nuovi giocatori.', { code: 'closed' });
    const players = await playersOf(db, id);
    if (players.some(item => item.user_id === account.id)) fail(409, 'Sei già in questa partita.', { code: 'own' });
    if (players.length >= 2) fail(409, 'La partita è già al completo.', { code: 'full' });
    const config = parse(match.config) ?? {};
    const host = players[0] ? publicPlayer(players[0], true) : null;
    const hostSetup = parse(players[0]?.setup);
    // in the race to Palazzo Chigi the joiner inherits the host's party: the public face of it is part of the summary; in Partito contro partito the joiner builds his own
    return ok({ preview: { config: { v: config.v ?? null, game: config.game ?? null, format: config.format ?? null, scenario: config.scenario, objective: config.objective, mode: config.mode, weeks: config.weeks, asyncHours: config.asyncHours ?? null, clock: config.clock ?? null, liveSeconds: config.liveSeconds ?? null, turnHours: config.turnHours ?? null, timeout: config.timeout ?? null, reform: config.reform ?? null, place: config.place ?? null, rules: config.rules ?? null }, host: host ? { name: host.name, party: host.party, abbr: host.abbr, color: host.color, leader: host.leader, avatar: host.avatar, gender: host.gender, ref: host.ref, ...(config.game === 'corsa' ? { identity: { ...(hostSetup?.party?.baselineId ? { baselineId: hostSetup.party.baselineId } : {}), ...(hostSetup?.party?.catalogId ? { catalogId: hostSetup.party.catalogId } : {}) }, ...(hostSetup?.party?.logo ? { logo: hostSetup.party.logo } : {}) } : {}) } : null, inherits: config.game === 'corsa' } });
  }
  // ----- joining
  if ((path === '/api/mp/join' || /^\/api\/mp\/matches\/[a-z0-9]+\/join$/.test(path)) && method === 'POST') {
    await limit(db, account.id, 'join', 8, 60, clock);
    let id = null;
    if (path === '/api/mp/join') {
      const code = normCode(body.code);
      if (code.length !== 10) fail(404, 'Codice non valido o scaduto.', { code: 'invite' });
      const invite = await db.prepare('SELECT * FROM mp_invites WHERE code_hash = ?').bind(await sha(code)).first();
      if (!invite || invite.used_at || Date.parse(invite.expires_at) < Date.parse(at)) fail(404, 'Codice non valido o scaduto.', { code: 'invite' });
      id = invite.match_id;
    } else id = path.split('/')[4];
    const match = await matchRow(db, id);
    if (!match || match.status !== 'lobby') fail(404, 'Questa partita non accetta nuovi giocatori.', { code: 'closed' });
    if (path !== '/api/mp/join' && match.visibility !== 'open') fail(404, 'Questa partita non accetta nuovi giocatori.', { code: 'closed' });
    const players = await playersOf(db, id);
    if (players.some(item => item.user_id === account.id)) fail(409, 'Sei già in questa partita.', { code: 'own' });
    if (players.length >= 2) fail(409, 'La partita è già al completo.', { code: 'full' });
    if (await activeCount(db, account.id) >= MAX_ACTIVE) fail(409, `Hai già ${MAX_ACTIVE} partite aperte: concludine una prima.`, { code: 'too-many' });
    const me = normalizePlayer(body.player, account.username, { second: Boolean(parse(match.config)?.v) });
    if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
    if (parse(match.config)?.game !== 'corsa') assertDistinctParty(players, me.player);   // in the race to Palazzo Chigi both start from the same party
    // the seat is taken once: the row has a primary key (match, seat)
    const taken = await db.prepare('INSERT OR IGNORE INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)').bind(id, 'B', account.id, 'human', account.username, JSON.stringify({ ...me.player, kind: 'human' }), at, at).run();
    if (!taken?.meta?.changes) fail(409, 'La partita è già al completo.', { code: 'full' });
    const patched = await commit(db, match, { at, set: { status: 'ready' } }, [eventStmt(db, id, 1, null, 'lobby', 'Il secondo giocatore è entrato: confermate le regole per cominciare.', at)]);
    if (patched === null) { /* a concurrent change: the seat is ours anyway */ await db.prepare("UPDATE mp_matches SET status = 'ready', updated_at = ? WHERE id = ? AND status = 'lobby'").bind(at, id).run(); }
    if (path === '/api/mp/join') await db.prepare('UPDATE mp_invites SET used_at = ? WHERE match_id = ? AND used_at IS NULL').bind(at, id).run();
    return ok({ id });
  }
  const m = /^\/api\/mp\/matches\/([a-z0-9]+)(?:\/([a-z-]+))?(?:\/([A-Za-z0-9-]+))?(?:\/([a-z-]+))?$/.exec(path);
  if (!m) fail(404, 'Richiesta non riconosciuta.');
  const [, id, sub, subId, subAction] = m;
  const { match: first, players, seat } = await loadMatch(db, id, account.id);
  await db.prepare('UPDATE mp_players SET last_seen_at = ? WHERE match_id = ? AND seat = ?').bind(at, id, seat).run();
  let match = first.status === 'running' ? await settleWeeks(env, db, id, clock) ?? first : first;
  if (match.status === 'ready' && parse(match.config)?.format === 'live') {
    const ps = await playersOf(db, id);
    if (ps.length === 2 && ps.every(item => item.start_confirmed) && bothPresent(match, ps, at)) { await startMatch(env, db, match, ps, clock); match = await matchRow(db, id); }
  }
  const fresh = async () => { match = await matchRow(db, id); return match; };
  const myPlayers = await playersOf(db, id);
  const respond = async () => {
    await fresh(); const ps = await playersOf(db, id);
    if (isTracksMatch(match)) return viewTrack(H, match, ps, seat, await tracksOf(db, id), match.status === 'running' ? await trackTurns(db, id) : [], nowIso(env, clock));
    return viewOf(match, ps, seat, match.status === 'running' ? await turnsOf(db, id, match.week) : [], nowIso(env, clock));
  };
  void players; void myPlayers;

  if (!sub && method === 'GET') {
    const view = await respond(), rival = match.mode === 'human' ? myPlayers.find(item => item.user_id && item.user_id !== account.id) : null;
    return ok({ match: { ...view, chat: Boolean(rival) && await mayChat(db, account.id, rival.user_id) } });   // `chat`: the two players are friends, so they can also write to each other here
  }
  if (sub === 'events' && method === 'GET') {
    const since = Math.max(0, Number(url.searchParams.get('since')) || 0);
    const rows = (await db.prepare('SELECT id, week, seat, kind, text, at FROM mp_events WHERE match_id = ? AND id > ? AND (seat IS NULL OR seat = ?) ORDER BY id LIMIT 200').bind(id, since, seat).all()).results ?? [];
    return ok({ events: rows });
  }
  if (sub === 'history' && method === 'GET' && isTracksMatch(match)) {
    const rows = await tracksOf(db, id);
    const finished = match.status === 'finished';
    const mine = rows[seat], rival = rows[other(seat)];
    return ok({ snapshots: [], tracks: { me: JSON.parse(mine?.history ?? '[]'), rival: finished ? JSON.parse(rival?.history ?? '[]') : null }, finished, result: null });
  }
  if (sub === 'history' && method === 'GET') {
    const rows = (await db.prepare('SELECT week, revision, hash, at FROM mp_snapshots WHERE match_id = ? ORDER BY week, revision').bind(id).all()).results ?? [];
    return ok({ snapshots: rows, finished: match.status === 'finished', result: parse(match.result) });
  }
  // ----- the lobby
  if (sub === 'invite' && method === 'POST') {
    if (match.owner_id !== account.id) fail(403, 'Solo chi ha creato la partita può generare un invito.');
    if (match.status !== 'lobby') fail(409, 'La partita non è più in attesa.');
    const code = newCode();
    await db.batch([db.prepare('DELETE FROM mp_invites WHERE match_id = ? AND used_at IS NULL').bind(id), db.prepare('INSERT INTO mp_invites (code_hash, match_id, created_at, expires_at) VALUES (?, ?, ?, ?)').bind(await sha(normCode(code)), id, at, plus(at, INVITE_HOURS))]);
    return ok({ code, codeExpires: plus(at, INVITE_HOURS), link: `${url.origin}/?multiplayer=${encodeURIComponent(code)}` });
  }
  if (sub === 'visibility' && method === 'POST') {
    if (match.owner_id !== account.id) fail(403, 'Solo chi ha creato la partita può cambiarla.');
    if (match.status !== 'lobby') fail(409, 'La partita non è più in attesa.');
    await db.prepare('UPDATE mp_matches SET visibility = ?, updated_at = ? WHERE id = ? AND status = ?').bind(body.visibility === 'open' ? 'open' : 'private', at, id, 'lobby').run();
    return ok({ match: await respond() });
  }
  if (sub === 'ai' && method === 'POST') {
    // only the creator, only while nobody else has joined, and only by choice: «continua ad aspettare» is the default and nothing here runs by itself
    if (match.owner_id !== account.id) fail(403, 'Solo chi ha creato la partita può scegliere di sfidare l’AI.');
    if (match.status !== 'lobby') fail(409, 'Un altro giocatore è già entrato o la partita è iniziata.', { code: 'not-lobby' });
    const level = AI_LEVELS[body.level] ? body.level : 'medio';
    const patched = await commit(db, match, { at, set: { mode: 'ai', status: 'ready', visibility: 'private' } }, [eventStmt(db, id, 1, null, 'lobby', `Sfida contro l’AI (${AI_LEVELS[level].label}) scelta dal creatore.`, at)]);
    if (patched === null) fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
    await db.batch([db.prepare('INSERT OR IGNORE INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at) VALUES (?, ?, NULL, ?, ?, ?, 1, ?)').bind(id, 'B', 'ai', `AI ${AI_LEVELS[level].label}`, JSON.stringify(aiPlayerSetup(match.seed, level, parse(myPlayers.find(item => item.seat === 'A')?.setup)?.party ?? null)), at), db.prepare('DELETE FROM mp_invites WHERE match_id = ?').bind(id)]);
    return ok({ match: await respond() });
  }
  if (sub === 'confirm-start' && method === 'POST') {
    if (!['ready'].includes(match.status)) { if (match.status === 'running') return ok({ match: await respond() }); fail(409, 'La partita non è pronta a cominciare.'); }
    await db.prepare('UPDATE mp_players SET start_confirmed = 1 WHERE match_id = ? AND seat = ?').bind(id, seat).run();
    const ps = await playersOf(db, id);
    if (ps.length === 2 && ps.every(item => item.start_confirmed) && bothPresent(match, ps, at)) { const started = await startMatch(env, db, match, ps, clock); void started; }
    return ok({ match: await respond() });
  }
  if (sub === 'abandon' && method === 'POST') {
    if (['finished', 'abandoned'].includes(match.status)) return ok({ match: await respond() });
    if (match.status === 'running' && isTracksMatch(match)) { await abandonTrack(H, db, match, seat, at); return ok({ match: await respond() }); }
    if (match.status === 'running') {
      const world = forfeit(worldOf(match), seat, 'abbandono');
      const patched = await commit(db, match, { at, set: { state: JSON.stringify(world), status: 'finished', finished_at: at, deadline_at: null, winner_seat: world.winner.seat, result: JSON.stringify({ winner: world.winner, poll: world.poll.national, weeks: match.week }) } }, [snapshotStmt(db, id, match.week, JSON.stringify(world), at), eventStmt(db, id, match.week, null, 'fine', world.log[world.log.length - 1].text, at)]);
      if (patched === null) fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
      await afterMatchFinished(db, id, at).catch(() => null);
    } else await db.prepare("UPDATE mp_matches SET status = 'abandoned', updated_at = ?, finished_at = ? WHERE id = ? AND status IN ('lobby','ready')").bind(at, at, id).run();
    return ok({ match: await respond() });
  }
  // ----- a decision taken now: applied and written at once, whatever the other player is doing
  if (sub === 'turn' && subId === 'act' && method === 'POST') {
    if (match.status !== 'running') fail(409, 'La partita non è in corso.', { code: 'not-running' });
    const out = isTracksMatch(match) ? await actTrack(H, db, id, seat, body, at) : await actShared(db, id, seat, body, at);
    return ok({ act: out.act, cost: out.cost, match: await respond() });
  }
  // ----- the weekly turn
  if (sub === 'turn' && (method === 'PUT' || method === 'POST') && isTracksMatch(match)) {
    if (match.status !== 'running') fail(409, 'La partita non è in corso.', { code: 'not-running' });
    const answer = subId === 'confirm' ? await confirmTrackTurn(H, env, db, match, seat, body, at, clock) : await saveTrackDraft(H, db, match, seat, body, at);
    return ok({ valid: answer.valid, errors: answer.errors, cost: answer.cost, match: await respond() });
  }
  if (sub === 'turn' && (method === 'PUT' || method === 'POST')) {
    if (match.status !== 'running') fail(409, 'La partita non è in corso.', { code: 'not-running' });
    const week = Number(body.week);
    if (week !== match.week) fail(409, 'La settimana è già cambiata: ricarica la partita.', { code: 'stale-week', week: match.week });
    const world = worldOf(match);
    const check = validateDecisions(world, seat, body.decisions);
    const confirming = subId === 'confirm';
    if (confirming && !check.ok) fail(422, check.errors[0], { errors: check.errors, cost: check.cost });
    const decisions = JSON.stringify(check.ok ? check.decisions : { ...check.decisions, invalid: true });
    if (confirming) {
      const written = await db.prepare("INSERT INTO mp_turns (match_id, week, seat, decisions, status, auto, key, updated_at) VALUES (?, ?, ?, ?, 'confirmed', NULL, ?, ?) ON CONFLICT(match_id, week, seat) DO UPDATE SET decisions = excluded.decisions, status = 'confirmed', key = excluded.key, updated_at = excluded.updated_at WHERE mp_turns.status = 'draft'").bind(id, week, seat, decisions, request.headers.get('idempotency-key'), at).run();
      if (!written?.meta?.changes) fail(409, 'Il turno è già stato confermato: non si modifica più.', { code: 'locked' });
      await db.prepare('INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) VALUES (?, ?, NULL, ?, ?, NULL, ?)').bind(id, week, 'turno', `${worldOf(match).parties[seat].name} ha confermato il turno ${week}.`, at).run();
      await settleWeeks(env, db, id, clock);
    } else {
      const saved = await db.prepare("INSERT INTO mp_turns (match_id, week, seat, decisions, status, auto, key, updated_at) VALUES (?, ?, ?, ?, 'draft', NULL, NULL, ?) ON CONFLICT(match_id, week, seat) DO UPDATE SET decisions = excluded.decisions, updated_at = excluded.updated_at WHERE mp_turns.status = 'draft'").bind(id, week, seat, decisions, at).run();
      if (!saved?.meta?.changes) fail(409, 'Il turno è già stato confermato: non si modifica più.', { code: 'locked' });
    }
    return ok({ valid: check.ok, errors: check.errors, cost: check.cost, match: await respond() });
  }
  // the end of a match without a length: proposed by one, accepted by the other (at once against the computer)
  if (sub === 'conclude' && method === 'POST') { if (!isTracksMatch(match)) fail(409, 'Questa partita ha già una durata.', { code: 'not-endless' }); await concludeTrack(H, db, match, seat, body.action, at); return ok({ match: await respond() }); }
  if (sub === 'extension' && method === 'POST' && isTracksMatch(match)) { await trackExtension(H, db, match, seat, body.action, at); return ok({ match: await respond() }); }
  if (sub === 'extension' && method === 'POST') {
    if (match.status !== 'running') fail(409, 'La partita non è in corso.');
    const state = parse(match.extension);
    const action = body.action;
    const world = worldOf(match);
    const rival = myPlayers.find(item => item.seat === other(seat));
    if (action === 'request') {
      if (world.parties[seat].extensionUsed) fail(409, 'Hai già usato la tua proroga.', { code: 'used' });
      if (state?.status === 'pending') fail(409, 'C’è già una richiesta in attesa.');
      if (rival?.kind === 'ai') {   // the AI always grants one extension to the human, once: same rule, no time pressure for a single player
        world.parties[seat].extensionUsed = true;
        await commit(db, match, { at, set: { state: JSON.stringify(world), deadline_at: plus(match.deadline_at, EXTENSION_HOURS) } }, [eventStmt(db, id, match.week, null, 'turno', `Proroga di ${EXTENSION_HOURS} ore concessa.`, at)]);
      } else await commit(db, match, { at, set: { extension: JSON.stringify({ seat, status: 'pending', at }) } }, [eventStmt(db, id, match.week, null, 'turno', `${world.parties[seat].name} chiede una proroga di ${EXTENSION_HOURS} ore.`, at)]);
    } else if (action === 'accept' || action === 'decline') {
      if (!state || state.status !== 'pending' || state.seat === seat) fail(409, 'Nessuna richiesta di proroga da gestire.');
      if (action === 'accept') { world.parties[state.seat].extensionUsed = true; await commit(db, match, { at, set: { state: JSON.stringify(world), extension: null, deadline_at: plus(match.deadline_at, EXTENSION_HOURS) } }, [eventStmt(db, id, match.week, null, 'turno', `Proroga di ${EXTENSION_HOURS} ore concessa.`, at)]); }
      else await commit(db, match, { at, set: { extension: null } }, [eventStmt(db, id, match.week, null, 'turno', 'Proroga rifiutata.', at)]);
    } else fail(400, 'Azione non valida.');
    return ok({ match: await respond() });
  }
  // ----- negotiations
  if (sub === 'negotiations' && method === 'POST' && isTracksMatch(match)) { await trackNegotiate(H, db, match, seat, subId, body, at); return ok({ match: await respond() }); }
  if (sub === 'negotiations' && (method === 'POST')) {
    if (match.status !== 'running') fail(409, 'La partita non è in corso.');
    const world = worldOf(match);
    let result;
    if (!subId) result = proposeDeal(world, seat, { type: body.type, terms: body.terms });
    else {
      const action = ({ accetta: 'accetta', rifiuta: 'rifiuta', ritira: 'ritira', controproposta: 'controproposta' })[body.action];
      if (!action) fail(400, 'Azione non valida.');
      result = respondDeal(world, seat, subId, action, body.counter ?? null);
    }
    if (!result.ok) fail(422, result.errors[0], { errors: result.errors });
    let next = result.world;
    const rival = myPlayers.find(item => item.seat === other(seat));
    // the AI answers at once: same function it uses every week, from the public state
    if (rival?.kind === 'ai') next = aiNegotiateAnswer(next, other(seat), parse(rival.setup)?.level ?? 'medio');
    const patched = await commit(db, match, { at, set: { state: JSON.stringify(next) } }, [eventStmt(db, id, match.week, null, 'trattativa', next.log[next.log.length - 1]?.text ?? 'Trattativa aggiornata.', at), ...dealStmts(db, id, next, at)]);
    if (patched === null) fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
    return ok({ match: await respond() });
  }
  if (sub === 'deals' && subAction === 'revoke' && method === 'POST' && isTracksMatch(match)) { await trackRevoke(H, db, match, seat, subId, at); return ok({ match: await respond() }); }
  if (sub === 'deals' && subAction === 'revoke' && method === 'POST') {
    if (match.status !== 'running') fail(409, 'La partita non è in corso.');
    const result = revokeDeal(worldOf(match), seat, subId);
    if (!result.ok) fail(422, result.errors[0], { errors: result.errors });
    const patched = await commit(db, match, { at, set: { state: JSON.stringify(result.world) } }, [eventStmt(db, id, match.week, null, 'accordo', result.world.log[result.world.log.length - 1].text, at), ...dealStmts(db, id, result.world, at)]);
    if (patched === null) fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
    return ok({ match: await respond() });
  }
  fail(404, 'Richiesta non riconosciuta.');
}
function aiNegotiateAnswer(world, seat, level) {
  let w = world;
  for (const deal of w.negotiations.filter(item => item.status === 'proposta' && item.to === seat)) {
    const answer = aiRespond(w, seat, deal, level);
    const r = respondDeal(w, seat, deal.id, answer.action === 'accetta' ? 'accetta' : 'rifiuta');
    if (r.ok) w = r.world;
  }
  return w;
}
export const _internals = { settleWeeks, viewOf, objectiveStatus };
