// POLITICANDO 2026 — MULTIPLAYER (partito contro partito), server side. The Worker is the AUTHORITY of a duel: it holds the state, checks who may do what, validates every plan with the engine of duel/,
// resolves the week (simultaneously, deterministically, once) and publishes only what each player may see. The browser never sends a score, a resource or a result: only plans and proposals.
//   · OFF unless the Worker has MULTIPLAYER_ENABLED="1" (the private TEST site). The production Worker has no such variable: every route answers «non attivo» and no table is created.
//   · identity: the session of the account (accountOf), like the saves; the match belongs to the accounts that sit in it, never to the device.
//   · invitation codes: 10 random characters (50 bits) from a crockford alphabet, kept only as a SHA-256 hash, valid 48 hours, tried at most 8 times a minute by an account.
//   · idempotency: every mutating request may carry `Idempotency-Key`; the same key from the same account returns the same answer and never applies twice. A turn is also unique by (match, week, seat).
//   · concurrency: the state has a `revision`; every write is `UPDATE … WHERE revision = ?` and the week is closed by the one request that wins that guard (the others read the new state).
//   · privacy: the plan of a player is kept in mp_turns and never returned to the other one; the true shares, the other party's resources and the seed (while the match is running) never leave the server.
//   · rebuild: mp_events (the log) and mp_snapshots (the full state after every week) allow the whole match to be reconstructed and checked: scripts/check-multiplayer-server.mjs replays one.
import {
  CATALOG, SEATS, createDuel, forfeit, normalizeConfig, normalizePlayer, objectiveStatus, optionsFor, other, prudentDecisions, proposeDeal, resolveWeek, respondDeal, revokeDeal, validateDecisions, viewFor, stableHash
} from './duel/duel-engine.js';
import { aiDecide, aiPlayerSetup, aiProposals, aiRespond } from './duel/duel-ai.js';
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
  'CREATE TABLE IF NOT EXISTS mp_limits (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)'
];
const enabled = env => String(env?.MULTIPLAYER_ENABLED ?? '') === '1';
const MATCH_ID = /^[a-z0-9]{12,32}$/;
const KEY = /^[A-Za-z0-9._:-]{8,80}$/;
const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const INVITE_HOURS = 48;
const MAX_ACTIVE = 5;
const MAX_BODY = 40_000;
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async text => hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
const randomHex = bytes => hex(crypto.getRandomValues(new Uint8Array(bytes)));
const newCode = () => { const bytes = crypto.getRandomValues(new Uint8Array(10)); const raw = [...bytes].map(b => CODE_ALPHABET[b % 32]).join(''); return `${raw.slice(0, 5)}-${raw.slice(5)}`; };
const normCode = text => String(text ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
const nowIso = (env, clock) => (clock ?? (() => new Date()))().toISOString();
const plus = (iso, hours) => new Date(Date.parse(iso) + hours * 3600000).toISOString();
const parse = text => { try { return JSON.parse(text); } catch { return null; } };

let schemaReady = null;
const ensureMpSchema = db => (schemaReady ??= db.batch(MULTIPLAYER_SCHEMA.map(sql => db.prepare(sql))).catch(error => { schemaReady = null; throw error; }));
export const resetMpSchemaCache = () => { schemaReady = null; };

class HttpError extends Error { constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; } }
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
const playersOf = async (db, id) => (await db.prepare('SELECT * FROM mp_players WHERE match_id = ? ORDER BY seat').bind(id).all()).results ?? [];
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
const worldOf = match => parse(match.state);
// the identity of the party is public to both players (name, mark, colour, leader); nothing else of the setup is
const publicIdentity = player => { const setup = parse(player.setup); const party = setup?.party ?? null; return { party: typeof party?.name === 'string' ? party.name.slice(0, 40) : null, abbr: typeof party?.abbr === 'string' ? party.abbr.slice(0, 6) : null, color: typeof party?.color === 'string' && /^#[0-9a-f]{6}$/i.test(party.color) ? party.color : null, leader: [setup?.leader?.firstName, setup?.leader?.lastName].filter(item => typeof item === 'string').join(' ').slice(0, 50) || null }; };
const publicPlayer = player => ({ seat: player.seat, kind: player.kind, name: player.name, ...publicIdentity(player), startConfirmed: Boolean(player.start_confirmed), joined: Boolean(player.user_id || player.kind === 'ai'), lastSeen: player.last_seen_at });

// The write that every change of the state goes through: the guard on `revision` makes two concurrent writers safe (one wins, the other is told to read again).
async function commit(db, match, patch, extra = []) {
  const next = match.revision + 1;
  const sets = ['revision = ?', 'updated_at = ?'], values = [next, patch.at];
  for (const [key, value] of Object.entries(patch.set ?? {})) { sets.push(`${key} = ?`); values.push(value); }
  const guard = db.prepare(`UPDATE mp_matches SET ${sets.join(', ')} WHERE id = ? AND revision = ?`).bind(...values, match.id, match.revision);
  const tail = extra.map(item => item(next));
  const results = await db.batch([guard, ...tail]);
  if (!results[0]?.meta?.changes) return null;
  return next;
}
const eventStmt = (db, matchId, week, seat, kind, text, at, payload = null) => next => db.prepare('INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) SELECT ?, ?, ?, ?, ?, ?, ? WHERE (SELECT revision FROM mp_matches WHERE id = ?) = ?').bind(matchId, week, seat, kind, text, payload ? JSON.stringify(payload) : null, at, matchId, next);
const snapshotStmt = (db, matchId, week, state, at) => next => db.prepare('INSERT OR IGNORE INTO mp_snapshots (match_id, week, revision, state, hash, at) SELECT ?, ?, ?, ?, ?, ? WHERE (SELECT revision FROM mp_matches WHERE id = ?) = ?').bind(matchId, week, next, state, stableHash(parse(state)?.poll ?? {}), at, matchId, next);
const dealStmts = (db, matchId, world, at) => world.negotiations.map(item => next => db.prepare('INSERT INTO mp_negotiations (match_id, id, from_seat, to_seat, type, status, terms, week, history, updated_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT revision FROM mp_matches WHERE id = ?) = ? ON CONFLICT(match_id, id) DO UPDATE SET status = excluded.status, history = excluded.history, updated_at = excluded.updated_at, terms = excluded.terms').bind(matchId, item.id, item.from, item.to, item.type, item.status, JSON.stringify(item.terms), item.week, JSON.stringify(item.history), at, matchId, next));

// ---------- a match: views ----------
function viewOf(match, players, seat, turns, now) {
  const world = worldOf(match);
  const base = {
    id: match.id, mode: match.mode, status: match.status, visibility: match.visibility, config: parse(match.config), week: match.week, revision: match.revision, serverTime: now, deadline: match.deadline_at,
    extension: parse(match.extension), me: seat, owner: match.owner_id === players.find(item => item.seat === seat)?.user_id, players: players.map(publicPlayer),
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
async function settleWeeks(env, db, id, clock) {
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
    const ready = SEATS.every(seat => bySeat[seat]?.status === 'confirmed');
    if (!ready && !overdue) return match;
    const plans = {}; const autos = [];
    for (const seat of SEATS) {
      if (bySeat[seat]?.status === 'confirmed') plans[seat] = parse(bySeat[seat].decisions);
      else { plans[seat] = bySeat[seat] ? parse(bySeat[seat].decisions) : prudentDecisions(world, seat); autos.push(seat); }
    }
    let next = world; const eventsOut = []; const note = [];
    // missed turns: counted on the party, and the forfeit follows the rule declared before the match
    const w = JSON.parse(JSON.stringify(world));
    for (const seat of SEATS) w.parties[seat].missed = autos.includes(seat) ? (w.parties[seat].missed ?? 0) + 1 : 0;
    const forfeiter = SEATS.find(seat => autos.includes(seat) && w.parties[seat].missed >= MISSED_LIMIT && parse(match.config).timeout === 'forfeit');
    if (forfeiter && ai[forfeiter] === undefined) {
      next = forfeit(w, forfeiter, 'forfait'); note.push(`${w.parties[forfeiter].name} perde per forfait dopo ${MISSED_LIMIT} turni saltati.`);
    } else {
      const resolved = resolveWeek(w, plans);
      next = resolved.world;
      for (const item of resolved.report.public) eventsOut.push({ seat: null, kind: item.kind ?? 'cronaca', text: item.text });
      for (const seat of SEATS) for (const line of resolved.report.private[seat]) eventsOut.push({ seat, kind: 'privato', text: line });
      for (const seat of autos) note.push(`${w.parties[seat].name}: turno automatico (${bySeat[seat] ? 'ultima bozza' : 'linea prudente'}).`);
    }
    for (const text of note) eventsOut.push({ seat: null, kind: 'turno', text });
    // the AI answers the proposals it received and makes its own at the start of the new week
    if (next.status === 'running') { next = aiNegotiate(next, ai); }
    const finished = next.status === 'finished';
    const patch = { at, set: { state: JSON.stringify(next), week: next.week, status: finished ? 'finished' : 'running', deadline_at: finished ? null : plus(at, parse(match.config).turnHours), extension: null, winner_seat: next.winner?.seat ?? null, finished_at: finished ? at : null, result: finished ? JSON.stringify({ winner: next.winner, poll: next.poll.national, seats: next.election?.seats ?? null, weeks: match.week }) : null } };
    const written = await commit(db, match, patch, [snapshotStmt(db, id, match.week, patch.set.state, at), ...eventsOut.map(item => eventStmt(db, id, match.week, item.seat, item.kind, item.text, at)), ...dealStmts(db, id, next, at)]);
    if (written === null) continue;   // somebody else closed the week: read again
    if (finished) return matchRow(db, id);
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

// ---------- start of a match ----------
async function startMatch(env, db, match, players, clock) {
  const at = nowIso(env, clock);
  const config = parse(match.config);
  const setups = Object.fromEntries(players.map(item => [item.seat, parse(item.setup)]));
  const world = createDuel({ seed: match.seed, config, players: setups });
  const aiSeats = Object.fromEntries(players.filter(item => item.kind === 'ai').map(item => [item.seat, parse(item.setup)?.level ?? 'medio']));
  const next = aiNegotiate(world, aiSeats);
  const patch = { at, set: { state: JSON.stringify(next), status: 'running', week: 1, started_at: at, deadline_at: plus(at, config.turnHours) } };
  const written = await commit(db, match, patch, [snapshotStmt(db, match.id, 0, patch.set.state, at), eventStmt(db, match.id, 1, null, 'inizio', 'La partita comincia: primo turno.', at)]);
  if (written === null) return null;
  return matchRow(db, match.id);
}

// ---------- the API ----------
export async function handleMultiplayer(request, env, url, { json, accountOf, ensureSchema, clock = null }) {
  const path = url.pathname.replace(/\/+$/, '');
  if (path === '/api/mp/status') return json(request, { ok: true, enabled: enabled(env), service: 'multiplayer' });
  if (!enabled(env)) return json(request, { error: 'Il multiplayer non è attivo su questo sito.', code: 'disabled' }, 404);
  const db = env.ACCOUNTS;
  if (!db) return json(request, { error: 'Gli account non sono configurati su questo sito.' }, 503);
  await ensureSchema?.(db);
  await ensureMpSchema(db);
  const account = await accountOf(db, request);
  if (!account) return json(request, { error: 'Accedi con il tuo account per giocare in multiplayer.', code: 'login' }, 401);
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
          return json(request, { error: 'La stessa richiesta è ancora in elaborazione.', code: 'in-progress' }, 409);
        }
      }
    }
    let body = {};
    if (request.method === 'POST' || request.method === 'PUT') {
      const text = await request.text();
      if (text.length > MAX_BODY) fail(413, 'Richiesta troppo grande.');
      if (text) { body = parse(text); if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Richiesta non valida.'); }
    }
    await limit(db, account.id, request.method === 'GET' ? 'read' : 'write', request.method === 'GET' ? 240 : 90, 60, clock);
    const answer = await route(request, env, db, account, url, path, body, clock);
    const status = answer.status ?? 200;
    const text = JSON.stringify(answer.body);
    if (routeKey) await db.prepare('UPDATE mp_requests SET status = ?, body = ? WHERE user_id = ? AND key = ?').bind(status, text, account.id, routeKey).run();
    return new Response(text, { status, headers: json(request, {}, 200).headers });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    const body = error instanceof HttpError ? { error: error.message, ...error.extra } : { error: 'Errore interno del multiplayer.' };
    if (routeKey) { try { if (status >= 500) await db.prepare('DELETE FROM mp_requests WHERE user_id = ? AND key = ? AND body IS NULL').bind(account.id, routeKey).run(); else await db.prepare('UPDATE mp_requests SET status = ?, body = ? WHERE user_id = ? AND key = ?').bind(status, JSON.stringify(body), account.id, routeKey).run(); } catch { /* the key stays open */ } }
    return json(request, body, status);
  }
}

const ok = (body, status = 200) => ({ body: { ok: true, ...body }, status });
export function publicRules() {
  return {
    scenarios: Object.values(SCENARIOS).map(item => ({ id: item.id, label: item.label, detail: item.detail, unit: item.unit, seats: item.seats, threshold: item.threshold, bonus: item.bonus, territories: item.territories })),
    objectives: Object.values(OBJECTIVES), modes: Object.values(MODES), durations: DURATIONS, turnHours: TURN_HOURS, timeouts: Object.values(TIMEOUT_RULES), aiLevels: Object.values(AI_LEVELS),
    profiles: Object.values(PROFILES), themes: THEMES, staff: Object.values(STAFF), staffFree: STAFF_FREE, reforms: REFORMS, dealTypes: Object.values(DEAL_TYPES), dealLimits: DEAL_LIMITS, weeklyAp: WEEKLY_AP, missedLimit: MISSED_LIMIT, extensionHours: EXTENSION_HOURS,
    activities: Object.values(CATALOG).map(item => ({ id: item.id, label: item.label, category: item.category })), rewards: { enabled: false, text: 'Le ricompense con video non danno vantaggi nelle sfide: sono disattivate in tutte le partite multiplayer.' }
  };
}

async function activeCount(db, userId) {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM mp_players JOIN mp_matches ON mp_matches.id = mp_players.match_id WHERE mp_players.user_id = ? AND mp_matches.status IN ('lobby','ready','running')").bind(userId).first();
  return row?.n ?? 0;
}
const matchSummary = (match, players, userId) => ({ id: match.id, mode: match.mode, status: match.status, week: match.week, config: parse(match.config), seat: seatOf(players, userId), players: players.map(publicPlayer), deadline: match.deadline_at, created: match.created_at, finished: match.finished_at, winner: match.winner_seat, visibility: match.visibility });

async function route(request, env, db, account, url, path, body, clock) {
  const at = nowIso(env, clock);
  const method = request.method;
  if (path === '/api/mp/rules' && method === 'GET') return ok({ rules: publicRules() });
  // ----- lists
  if (path === '/api/mp/matches' && method === 'GET') {
    const rows = (await db.prepare('SELECT mp_matches.* FROM mp_matches JOIN mp_players ON mp_players.match_id = mp_matches.id WHERE mp_players.user_id = ? ORDER BY mp_matches.updated_at DESC LIMIT 60').bind(account.id).all()).results ?? [];
    const out = [];
    for (const match of rows) { const settled = match.status === 'running' ? await settleWeeks(env, db, match.id, clock) ?? match : match; out.push(matchSummary(settled, await playersOf(db, match.id), account.id)); }
    return ok({ matches: out });
  }
  if (path === '/api/mp/open' && method === 'GET') {
    const rows = (await db.prepare("SELECT * FROM mp_matches WHERE status = 'lobby' AND visibility = 'open' AND owner_id <> ? ORDER BY created_at DESC LIMIT 20").bind(account.id).all()).results ?? [];
    const out = [];
    for (const match of rows) { const players = await playersOf(db, match.id); out.push({ id: match.id, config: parse(match.config), owner: players[0]?.name ?? 'Giocatore', party: parse(players[0]?.setup)?.party?.name ?? null, created: match.created_at }); }
    return ok({ matches: out });
  }
  // ----- creation
  if (path === '/api/mp/matches' && method === 'POST') {
    await limit(db, account.id, 'create', 12, 3600, clock);
    if (await activeCount(db, account.id) >= MAX_ACTIVE) fail(409, `Hai già ${MAX_ACTIVE} partite aperte: concludine una prima.`, { code: 'too-many' });
    const cfg = normalizeConfig(body.config);
    if (!cfg.ok) fail(422, cfg.errors[0], { errors: cfg.errors });
    const me = normalizePlayer(body.player, account.username);
    if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
    const mode = body.mode === 'ai' ? 'ai' : 'human';
    const visibility = mode === 'human' && body.visibility === 'open' ? 'open' : 'private';
    const id = randomHex(8);
    const seed = randomHex(16);
    const statements = [
      db.prepare('INSERT INTO mp_matches (id, owner_id, mode, status, visibility, config, seed, week, revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)').bind(id, account.id, mode, mode === 'ai' ? 'ready' : 'lobby', visibility, JSON.stringify(cfg.config), seed, at, at),
      db.prepare('INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)').bind(id, 'A', account.id, 'human', account.username, JSON.stringify({ ...me.player, kind: 'human' }), at, at)
    ];
    let code = null;
    if (mode === 'ai') {
      const level = AI_LEVELS[body.aiLevel] ? body.aiLevel : cfg.config.aiLevel;
      statements.push(db.prepare('INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at) VALUES (?, ?, NULL, ?, ?, ?, 1, ?)').bind(id, 'B', 'ai', `AI ${AI_LEVELS[level].label}`, JSON.stringify(aiPlayerSetup(seed, level)), at));
    } else { code = newCode(); statements.push(db.prepare('INSERT INTO mp_invites (code_hash, match_id, created_at, expires_at) VALUES (?, ?, ?, ?)').bind(await sha(normCode(code)), id, at, plus(at, INVITE_HOURS))); }
    await db.batch(statements);
    return ok({ id, code, codeExpires: code ? plus(at, INVITE_HOURS) : null, link: code ? `${url.origin}/?multiplayer=${encodeURIComponent(code)}` : null }, 201);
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
    const me = normalizePlayer(body.player, account.username);
    if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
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
  const fresh = async () => { match = await matchRow(db, id); return match; };
  const myPlayers = await playersOf(db, id);
  const respond = async () => { await fresh(); const ps = await playersOf(db, id); return viewOf(match, ps, seat, match.status === 'running' ? await turnsOf(db, id, match.week) : [], nowIso(env, clock)); };
  void players; void myPlayers;

  if (!sub && method === 'GET') return ok({ match: await respond() });
  if (sub === 'events' && method === 'GET') {
    const since = Math.max(0, Number(url.searchParams.get('since')) || 0);
    const rows = (await db.prepare('SELECT id, week, seat, kind, text, at FROM mp_events WHERE match_id = ? AND id > ? AND (seat IS NULL OR seat = ?) ORDER BY id LIMIT 200').bind(id, since, seat).all()).results ?? [];
    return ok({ events: rows });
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
    await db.batch([db.prepare('INSERT OR IGNORE INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at) VALUES (?, ?, NULL, ?, ?, ?, 1, ?)').bind(id, 'B', 'ai', `AI ${AI_LEVELS[level].label}`, JSON.stringify(aiPlayerSetup(match.seed, level)), at), db.prepare('DELETE FROM mp_invites WHERE match_id = ?').bind(id)]);
    return ok({ match: await respond() });
  }
  if (sub === 'confirm-start' && method === 'POST') {
    if (!['ready'].includes(match.status)) { if (match.status === 'running') return ok({ match: await respond() }); fail(409, 'La partita non è pronta a cominciare.'); }
    await db.prepare('UPDATE mp_players SET start_confirmed = 1 WHERE match_id = ? AND seat = ?').bind(id, seat).run();
    const ps = await playersOf(db, id);
    if (ps.length === 2 && ps.every(item => item.start_confirmed)) { const started = await startMatch(env, db, match, ps, clock); void started; }
    return ok({ match: await respond() });
  }
  if (sub === 'abandon' && method === 'POST') {
    if (['finished', 'abandoned'].includes(match.status)) return ok({ match: await respond() });
    if (match.status === 'running') {
      const world = forfeit(worldOf(match), seat, 'abbandono');
      const patched = await commit(db, match, { at, set: { state: JSON.stringify(world), status: 'finished', finished_at: at, deadline_at: null, winner_seat: world.winner.seat, result: JSON.stringify({ winner: world.winner, poll: world.poll.national, weeks: match.week }) } }, [snapshotStmt(db, id, match.week, JSON.stringify(world), at), eventStmt(db, id, match.week, null, 'fine', world.log[world.log.length - 1].text, at)]);
      if (patched === null) fail(409, 'La partita è cambiata: riprova.', { code: 'conflict' });
    } else await db.prepare("UPDATE mp_matches SET status = 'abandoned', updated_at = ?, finished_at = ? WHERE id = ? AND status IN ('lobby','ready')").bind(at, at, id).run();
    return ok({ match: await respond() });
  }
  // ----- the weekly turn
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
