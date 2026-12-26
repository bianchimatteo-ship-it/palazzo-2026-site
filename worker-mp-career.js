// POLITICANDO 2026 — THE MULTIPLAYER CAREER (server). A room holds two sides of one, two or three players; every player has a WHOLE career of his own, run by the engine of the career itself
// (src/core/mp-engine.js). The browser shows the pages of the career and sends commands; the state that counts is the one of this file.
//   · rooms, seats, events and results have tables of their own: the matches played with the engine of the duel (mp_matches, mp_tracks) go on untouched;
//   · a seat is written only on the revision it was read at: two devices, or a request sent twice, can never both count;
//   · what one player does to another waits in mp_room_effects and enters his career when his week closes, so nobody's plan is ever interrupted;
//   · the other players read the PUBLIC card (match-metrics.js) and the public events, never a state.
import { fail, isBlocked, pageAsked, QUICK_MESSAGES, seasonOf, settingsOfMany } from './worker-mp-social.js';
import { entitlementLive } from './worker-billing.js';
import { MODE_PRODUCTS, modeOfScenario } from './src/data/mode-access.js';
import { assertReaction, messageProblem, reactionsOf } from './worker-mp-chat.js';
import { secureRandom } from './worker-chests.js';
import { qaUsers } from './worker-qa-mark.js';
import { namesOfMany, userByName } from './worker-profile.js';
import { configKey, DEBATE, debateEnd, ELO, eloDelta, FORMATS, GAMES, JABS, JAB_GAP_WEEKS, ladderLabel, ladderOf, LENGTHS, LIMITS, matchConfig, PACTS, PACT_LIMITS, pactTerms, PAUSE, LIVE, liveAnswerMs, MATCH_DAYS, MATCH_GAMES, MATCH_PLACE, matchPlace, MATCH_SCENARIO, MATCH_START, WALKOUT_TURNS, matchEnd, matchLimit, TURN_DAYS, turnDue, ROLES, roleOfSeat, SCENARIOS, scoreOf, SEATS, STARTS, TEAM_SIZES, teamOf } from './src/data/match-rules.js';

export const CAREER_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS mp_rooms (id TEXT PRIMARY KEY, owner_id TEXT, status TEXT NOT NULL, visibility TEXT NOT NULL, config TEXT NOT NULL, key TEXT NOT NULL, ladder TEXT NOT NULL, code TEXT, secret TEXT NOT NULL, clock TEXT, revision INTEGER NOT NULL DEFAULT 1, cup_id TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, started_at TEXT, deadline_at TEXT, finished_at TEXT, result TEXT)",
  'CREATE INDEX IF NOT EXISTS mp_rooms_open ON mp_rooms (status, visibility, key, created_at)',
  'CREATE UNIQUE INDEX IF NOT EXISTS mp_rooms_code ON mp_rooms (code) WHERE code IS NOT NULL',
  "CREATE TABLE IF NOT EXISTS mp_room_seats (room_id TEXT NOT NULL, seat TEXT NOT NULL, team INTEGER NOT NULL, role TEXT NOT NULL, user_id TEXT, name TEXT NOT NULL, draft TEXT, state TEXT, step INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1, week INTEGER NOT NULL DEFAULT 1, status TEXT NOT NULL, print TEXT, card TEXT, score INTEGER NOT NULL DEFAULT 0, history TEXT NOT NULL DEFAULT '[]', pauses TEXT NOT NULL DEFAULT '[]', auto INTEGER NOT NULL DEFAULT 0, reached_at TEXT, joined_at TEXT NOT NULL, last_play_at TEXT, seen_at TEXT, updated_at TEXT NOT NULL, PRIMARY KEY (room_id, seat))",
  'CREATE INDEX IF NOT EXISTS mp_room_seats_user ON mp_room_seats (user_id, status, updated_at)',
  "CREATE TABLE IF NOT EXISTS mp_room_events (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT NOT NULL, seat TEXT, audience TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL, payload TEXT, at TEXT NOT NULL)",
  'CREATE INDEX IF NOT EXISTS mp_room_events_room ON mp_room_events (room_id, id)',
  "CREATE TABLE IF NOT EXISTS mp_room_effects (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT NOT NULL, seat TEXT NOT NULL, effect TEXT NOT NULL, at TEXT NOT NULL, used_step INTEGER)",
  'CREATE INDEX IF NOT EXISTS mp_room_effects_seat ON mp_room_effects (room_id, seat, used_step)',
  "CREATE TABLE IF NOT EXISTS mp_room_deals (id TEXT PRIMARY KEY, room_id TEXT NOT NULL, kind TEXT NOT NULL, from_seat TEXT NOT NULL, to_seat TEXT NOT NULL, status TEXT NOT NULL, week INTEGER NOT NULL, terms TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)",
  'CREATE INDEX IF NOT EXISTS mp_room_deals_room ON mp_room_deals (room_id, status)',
  "CREATE TABLE IF NOT EXISTS mp_room_debates (id TEXT PRIMARY KEY, room_id TEXT NOT NULL, topic TEXT NOT NULL, a_seat TEXT NOT NULL, b_seat TEXT NOT NULL, status TEXT NOT NULL, phase INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, due_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)",
  'CREATE INDEX IF NOT EXISTS mp_room_debates_room ON mp_room_debates (room_id, status)',
  'CREATE TABLE IF NOT EXISTS mp_room_watchers (room_id TEXT NOT NULL, user_id TEXT NOT NULL, seen_at TEXT NOT NULL, PRIMARY KEY (room_id, user_id))',
  'CREATE TABLE IF NOT EXISTS mp_room_invites (room_id TEXT NOT NULL, user_id TEXT NOT NULL, from_user TEXT NOT NULL, seat TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (room_id, user_id))',
  'CREATE INDEX IF NOT EXISTS mp_room_invites_user ON mp_room_invites (user_id, status)',
  'CREATE TABLE IF NOT EXISTS mp_room_turns (room_id TEXT NOT NULL, seat TEXT NOT NULL, since TEXT NOT NULL, late INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (room_id, seat))',
  'CREATE INDEX IF NOT EXISTS mp_room_turns_since ON mp_room_turns (since)',
  // (migrations/0033_recovery_and_jobs.sql has the same text)
  'CREATE TABLE IF NOT EXISTS mp_room_due (room_id TEXT PRIMARY KEY, due_at TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0, error TEXT)',
  'CREATE INDEX IF NOT EXISTS mp_room_due_at ON mp_room_due (due_at)',
  'CREATE TABLE IF NOT EXISTS mp_room_endings (room_id TEXT PRIMARY KEY, created_at TEXT NOT NULL, next_at TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0, error TEXT, done_at TEXT)',
  'CREATE INDEX IF NOT EXISTS mp_room_endings_open ON mp_room_endings (next_at) WHERE done_at IS NULL',
  'CREATE TABLE IF NOT EXISTS mp_room_snapshots (room_id TEXT PRIMARY KEY, body TEXT NOT NULL, print TEXT NOT NULL, created_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS mp_room_ratings (holder TEXT NOT NULL, season TEXT NOT NULL, ladder TEXT NOT NULL, rating INTEGER NOT NULL DEFAULT 1000, played INTEGER NOT NULL DEFAULT 0, won INTEGER NOT NULL DEFAULT 0, lost INTEGER NOT NULL DEFAULT 0, best INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY (holder, season, ladder))',
  'CREATE INDEX IF NOT EXISTS mp_room_ratings_board ON mp_room_ratings (season, ladder, rating)',
  'CREATE TABLE IF NOT EXISTS mp_room_rating_log (room_id TEXT NOT NULL, holder TEXT NOT NULL, ladder TEXT NOT NULL, delta INTEGER NOT NULL, counted INTEGER NOT NULL, reason TEXT, at TEXT NOT NULL, PRIMARY KEY (room_id, holder))'
];
export const _parts = { engine: null };
const parse = text => { try { return JSON.parse(text); } catch { return null; } };
const plusMs = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString();
const hours = n => n * 3600000;
const changed = r => Number(r?.meta?.changes ?? 0);
const hex = bytes => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), b => b.toString(16).padStart(2, '0')).join('');
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
const newCode = () => { const b = crypto.getRandomValues(new Uint8Array(8)); const raw = [...b].map(x => ALPHABET[x % 30]).join(''); return `${raw.slice(0, 4)}-${raw.slice(4)}`; };
const normCode = value => { const raw = String(value ?? '').toUpperCase().replace(/[^0-9A-Z]/g, ''); return raw.length === 8 ? `${raw.slice(0, 4)}-${raw.slice(4)}` : null; };
const ROOM_ID = /^[a-f0-9]{16}$/;
// `when`: { sql, args }, a condition the row depends on (it is written only if the write it goes with really happened, in the same transaction)
const event = (db, room, seat, audience, kind, text, at, payload = null, when = null) => db.prepare(`INSERT INTO mp_room_events (room_id, seat, audience, kind, text, payload, at) SELECT ?, ?, ?, ?, ?, ?, ?${when ? ` WHERE ${when.sql}` : ''}`).bind(room, seat, audience, kind, text, payload ? JSON.stringify(payload) : null, at, ...(when?.args ?? []));
const effect = (db, room, seat, value, at) => db.prepare('INSERT INTO mp_room_effects (room_id, seat, effect, at) VALUES (?, ?, ?, ?)').bind(room, seat, JSON.stringify(value), at);

// ---------- a career in the database: compressed text (a career of five years weighs a few hundred kilobytes, a tenth once compressed) ----------
const toBase64 = bytes => { let out = ''; for (let i = 0; i < bytes.length; i += 32768) out += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(out); };
export async function pack(value) { return `gz:${toBase64(new Uint8Array(await new Response(new Blob([JSON.stringify(value)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()))}`; }
export async function unpack(text) { if (!text) return null; if (!text.startsWith('gz:')) return parse(text); const raw = atob(text.slice(3)), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i); return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); }

// ---------- the engine: loaded by the first request that needs it, with the data files of the site ----------
let files = null;
export async function engineOf(env) {
  if (_parts.engine?.engineReady()) return _parts.engine;
  // the store expects the storage of a browser: here it is a memory that every career clears
  if (!globalThis.localStorage) { const map = new Map(); Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { get length() { return map.size; }, key: i => [...map.keys()][i] ?? null, getItem: k => map.get(String(k)) ?? null, setItem: (k, v) => { map.set(String(k), String(v)); }, removeItem: k => { map.delete(String(k)); }, clear: () => map.clear() } }); }
  const engine = await (env.CAREER_ENGINE ?? (() => import('./src/core/mp-engine.js')))();
  if (!env.ASSETS) fail(503, 'La carriera Multiplayer non è disponibile su questo sito.', { code: 'engine' });
  // every request reads the files for itself: a promise of another request may be cancelled with it
  const loaded = files ?? new Map(), read = async file => { if (!loaded.has(file)) { const r = await env.ASSETS.fetch(new Request(`https://assets.local/src/data/real/${file}`)); if (!r.ok) throw new Error(`Dati non disponibili: ${file}`); loaded.set(file, await r.json()); } return loaded.get(file); };
  await engine.openEngine(read);
  files = null; _parts.engine = engine;
  return engine;
}

// ---------- reading ----------
// a room as it is read everywhere: with the instant it must be looked at again (mp_room_due), the first debate that waits, and its ending when something of it is still to be written (mp_room_endings)
const ROOM = "SELECT r.*, (SELECT due_at FROM mp_room_due d WHERE d.room_id = r.id) AS next_due, (SELECT MIN(due_at) FROM mp_room_debates b WHERE b.room_id = r.id AND b.status IN ('proposto', 'aperto')) AS debate_due, (SELECT 1 FROM mp_room_endings e WHERE e.room_id = r.id AND e.done_at IS NULL) AS ending FROM mp_rooms r";
const roomRow = (db, id) => db.prepare(`${ROOM} WHERE r.id = ?`).bind(id).first();
const LIGHT = 's.room_id, s.seat, team, role, user_id, name, step, revision, week, status, print, card, score, history, pauses, auto, reached_at, joined_at, last_play_at, seen_at, updated_at';
async function seatsOf(db, id) {
  const rows = (await db.prepare(`SELECT ${LIGHT}, s.draft IS NOT NULL AS ready, t.since AS turn_since, t.late AS turn_late FROM mp_room_seats s LEFT JOIN mp_room_turns t ON t.room_id = s.room_id AND t.seat = s.seat WHERE s.room_id = ? ORDER BY s.seat`).bind(id).all()).results ?? [];
  const names = await namesOfMany(db, rows.map(row => row.user_id).filter(Boolean)).catch(() => new Map());
  return rows.map(row => ({ ...row, name: (names.get?.(row.user_id) ?? names[row.user_id]) || row.name }));
}
async function load(db, id, userId, { need = true } = {}) {
  if (!ROOM_ID.test(id ?? '')) fail(404, 'Partita non trovata.');
  const room = await roomRow(db, id); if (!room) fail(404, 'Partita non trovata.');
  const seats = await seatsOf(db, id), mine = seats.find(item => item.user_id === userId) ?? null;
  if (need && !mine) fail(404, 'Partita non trovata.');
  return { room, config: parse(room.config), seats, mine };
}
// the turn of a player in an asynchronous match: since when he is on this week (a match begun before this count starts from his last move), until when he may close it
const turnOf = (room, config, row) => (config.format === 'async' && room.status === 'running' && row.status === 'running' && !row.auto ? turnDue({ since: row.turn_since ?? row.last_play_at ?? room.started_at, pauses: parse(row.pauses) ?? [], end: room.deadline_at }) : null);
const turnStmt = (db, room, seat, since, late = 0, when = null) => db.prepare(`INSERT INTO mp_room_turns (room_id, seat, since, late) SELECT ?, ?, ?, ? WHERE ${when?.sql ?? '1 = 1'} ON CONFLICT(room_id, seat) DO UPDATE SET since = excluded.since, late = excluded.late`).bind(room, seat, since, late, ...(when?.args ?? []));
// WHEN A ROOM MUST BE LOOKED AT AGAIN, whoever is in front of a screen: the first of the turns that end (each with its own pauses: turnDue, the same rule of the pages), of the debates that wait, of the week of a live match, of the end of
// the match. The sweep asks only for the rooms whose instant has come, the oldest first: a match in pause does not stand in front of the others, and none is read again for nothing.
const NEVER = '9999-12-31T00:00:00.000Z';
// a room opened with the rules of before and never begun (the ties of a cup keep the rules of their cup)
const stale = (room, config) => room.status === 'lobby' && !room.cup_id && (!(config.v >= 2) || config.start !== MATCH_START);
const complete = ({ room, config, seats }) => !stale(room, config) && room.status === 'lobby' && seats.length === config.teamSize * 2 && seats.every(item => item.ready);
export function nextDue({ room, config, seats }) {
  if (complete({ room, config, seats })) return room.updated_at;   // everybody is there: if the start was cut, the sweep makes it
  if (room.status === 'lobby') return room.cup_id ? NEVER : new Date(Date.parse(room.created_at) + (config.format === 'live' ? LIMITS.liveLobbyMinutes * 60000 : hours(LIMITS.lobbyHours)) + 1).toISOString();
  if (room.status !== 'running') return null;
  return [room.deadline_at, matchLimit(room.started_at), parse(room.clock)?.endsAt, room.debate_due, ...seats.map(row => turnOf(room, config, row))].filter(Boolean).sort()[0];
}
async function noteDue(db, ctx) {
  const { room } = ctx; if (room.debate_due) room.debate_due = (await db.prepare("SELECT MIN(due_at) AS at FROM mp_room_debates WHERE room_id = ? AND status IN ('proposto', 'aperto')").bind(room.id).first())?.at ?? null;
  const next = nextDue(ctx); if (next === (room.next_due ?? null)) return;
  await (next ? db.prepare('INSERT INTO mp_room_due (room_id, due_at, tries, error) VALUES (?, ?, 0, NULL) ON CONFLICT(room_id) DO UPDATE SET due_at = excluded.due_at, tries = 0, error = NULL').bind(room.id, next) : db.prepare('DELETE FROM mp_room_due WHERE room_id = ?').bind(room.id)).run();
  room.next_due = next;
}
const activeIn = async (db, user) => Number((await db.prepare("SELECT COUNT(*) AS n FROM mp_room_seats s JOIN mp_rooms r ON r.id = s.room_id WHERE s.user_id = ? AND r.status IN ('lobby', 'running') AND s.status <> 'uscito'").bind(user).first())?.n ?? 0);
const publicSeat = (row, { full = true } = {}) => { const card = parse(row.card); return { seat: row.seat, team: row.team, role: row.role, name: row.name, ready: Boolean(row.ready), status: row.status, week: row.week, score: row.score, auto: Boolean(row.auto), lastPlay: row.last_play_at, reachedAt: row.reached_at, pauses: parse(row.pauses) ?? [], card: full ? card : card && { leader: card.leader, party: card.party, role: card.role, poll: card.poll, power: card.power }, history: full ? parse(row.history) ?? [] : undefined }; };
// what a player published on the social networks of the game stays inside the match, and inside the team when the profile asks for it: a spectator never receives it
const within = (seat, mine) => { const social = seat.card?.social; if (!social || (mine && (social.reach === 'partita' || seat.team === mine.team))) return seat; return { ...seat, card: { ...seat.card, social: null } }; };
const summary = (room, seats, userId) => { const config = parse(room.config), mine = seats.find(item => item.user_id === userId); return { id: room.id, status: room.status, config, ladder: room.ladder, ladderLabel: ladderLabel(room.ladder), seat: mine?.seat ?? null, team: mine?.team ?? null, created: room.created_at, started: room.started_at, deadline: room.deadline_at, finished: room.finished_at, clock: parse(room.clock), result: parse(room.result), settling: Boolean(room.ending), turnDue: mine ? turnOf(room, config, mine) : null, seats: seats.map(item => publicSeat(item, { full: false })), places: config.teamSize * 2, cup: room.cup_id ?? null, toPlay: room.status === 'running' && mine?.status === 'running' && (config.format === 'async' || mine.week <= (parse(room.clock)?.week ?? 0)) }; };
const totalsOf = (seats, config) => [1, 2].map(team => { const list = seats.filter(item => item.team === team); return list.length ? Math.round(list.reduce((sum, item) => sum + item.score, 0) / config.teamSize) : 0; });
// the terms of a pact as they stand (a pact written before the counter-proposals has none: its ordinary length, no exchange, the other side answers)
const termsOf = row => { const saved = parse(row.terms) ?? {}; return { weeks: saved.weeks ?? PACTS[row.kind].weeks, capital: saved.capital ?? 0, pays: saved.pays ?? null, guarantee: Boolean(saved.guarantee), turn: saved.turn ?? row.to_seat, round: saved.round ?? 1, log: saved.log ?? [] }; };
const publicTerms = termsOf;
const pactOver = (row, week) => row.status === 'attivo' && week - row.week > termsOf(row).weeks;
const termsText = (terms, seats) => `${terms.weeks} settimane${terms.capital ? `; ${seats.find(item => item.seat === terms.pays)?.name ?? ''} dà ${terms.capital} di capitale politico` : ''}${terms.guarantee ? '; con garanzia' : ''}`;
async function view(db, { room, config, seats, mine }, at, { watcher = false } = {}) {
  const team = mine ? `team:${mine.team}` : '-', own = mine ? `seat:${mine.seat}` : '-';
  const events = ((await db.prepare('SELECT id, seat, audience, kind, text, payload, at FROM mp_room_events WHERE room_id = ? AND audience IN (\'tutti\', ?, ?) AND kind <> \'saluto\' ORDER BY id DESC LIMIT 80').bind(room.id, team, own).all()).results ?? []).map(row => ({ ...row, payload: parse(row.payload) }));
  // the reactions and the ready-made sentences have a list of their own: they never push the facts of the match out of the chronicle
  const talk = watcher ? [] : ((await db.prepare("SELECT id, seat, text AS code, at FROM mp_room_events WHERE room_id = ? AND kind = 'saluto' ORDER BY id DESC LIMIT 12").bind(room.id).all()).results ?? []).reverse();
  const deals = watcher ? [] : ((await db.prepare('SELECT * FROM mp_room_deals WHERE room_id = ? ORDER BY created_at DESC LIMIT 20').bind(room.id).all()).results ?? []).filter(row => row.status === 'attivo' || row.from_seat === mine?.seat || row.to_seat === mine?.seat).map(row => ({ id: row.id, kind: row.kind, from: row.from_seat, to: row.to_seat, status: pactOver(row, mine?.week ?? row.week) ? 'concluso' : row.status, week: row.week, at: row.created_at, ...([row.from_seat, row.to_seat].includes(mine?.seat) ? { terms: publicTerms(row) } : {}) }));
  const debates = ((await db.prepare('SELECT * FROM mp_room_debates WHERE room_id = ? ORDER BY created_at DESC LIMIT 6').bind(room.id).all()).results ?? []).map(row => publicDebate(row, mine?.seat ?? null));
  const watchers = Number((await db.prepare('SELECT COUNT(*) AS n FROM mp_room_watchers WHERE room_id = ? AND seen_at > ?').bind(room.id, plusMs(at, -90000)).first())?.n ?? 0);
  const totals = totalsOf(seats, config), kept = config.v >= 2 && room.started_at ? parse((await db.prepare('SELECT body FROM mp_room_snapshots WHERE room_id = ?').bind(room.id).first())?.body ?? 'null') : null;
  // what everybody started from (mp_room_snapshots): shown to who plays and to who watches, without the seed
  const equal = kept ? { place: kept.place, date: kept.date, partyShare: kept.partyShare, stats: kept.stats, resources: kept.resources, turnDays: kept.turnDays } : null;
  return { equal, ...summary(room, seats, mine?.user_id ?? null), seats: seats.map(row => ({ ...within(publicSeat(row), mine), turnDue: turnOf(room, config, row) })), limit: room.started_at && config.format === 'async' ? matchLimit(room.started_at) : null, mine: mine ? { turnDue: turnOf(room, config, mine), late: Number(mine.turn_late ?? 0), seat: mine.seat, team: mine.team, role: mine.role, step: mine.step, week: mine.week, status: mine.status, auto: Boolean(mine.auto) } : null, score: seats.filter(row => row.card).map(row => ({ seat: row.seat, ...scoreOf(parse(row.card), config, config.teamSize > 1 ? row.role : null) })), totals, events, talk, deals, debates, watchers, watcher, code: mine && room.status === 'lobby' ? room.code : null, owner: Boolean(mine) && room.owner_id === mine.user_id, now: at };
}

// ---------- the beginning ----------
const draftProblem = draft => { if (!draft || typeof draft !== 'object' || Array.isArray(draft)) return 'Completa il tuo personaggio e il tuo partito.'; if (JSON.stringify(draft).length > 24000) return 'I dati del personaggio sono troppo grandi.'; return null; };
// A draft is tried before its seat is taken: whoever joins is told at once what is wrong, instead of spoiling the start of everybody.
async function readyDraft(env, raw, config, at) {
  const problem = draftProblem(raw); if (problem) fail(422, problem);
  const draft = cleanDraft(raw, config), engine = await engineOf(env);
  if (config.v >= 2 && !['existing', 'new'].includes(draft.partyMode)) fail(422, 'In Multiplayer ognuno guida un partito: scegline uno o fondane uno.', { code: 'party' });
  try { engine.createMatchCareer({ draft, id: 'mc-prova', salt: 'prova', startedAt: at, config, terms: config.v >= 2 ? engine.matchTerms({ seed: 'prova', parties: [draft.partyId] }) : null }); } catch (error) { fail(422, error.message, { code: 'draft' }); }
  return draft;
}
// Two scenarios are modes of their own (data/mode-access.js): whoever opens a match in one of them needs its right, and so does whoever enters it, by code, invitation, cup or as a substitute: an invitation never opens a closed mode.
// A match already begun goes on whatever happens to the right. No right gives an advantage inside the match.
export async function modesOf(db, userId) { const out = {}; for (const item of MODE_PRODUCTS) { const row = await db.prepare('SELECT active, expires_at, state FROM entitlements WHERE user_id = ? AND entitlement = ?').bind(userId, item.entitlement).first().catch(() => null); out[item.id] = Boolean(entitlementLive(row)); } return out; }
async function modeRight(db, userId, config, joining = false) {
  const mode = modeOfScenario(config.scenario); if (!mode) return;
  const key = MODE_PRODUCTS.find(item => item.id === mode)?.entitlement, row = await db.prepare('SELECT active, expires_at, state FROM entitlements WHERE user_id = ? AND entitlement = ?').bind(userId, key).first().catch(() => null);
  if (!entitlementLive(row)) fail(403, joining ? 'Per entrare in questa partita serve la modalità del suo scenario.' : 'Per aprire una partita in questo scenario serve la sua modalità.', { code: 'mode', mode });
}
// (what a career of the device may bring and a match may not: an inheritance, a difficulty of one's own, a different start or a poll written by hand)
// The same start for everybody (version 2): the place is the one of the match, the role the leader of his party, no office of one's own; the seed and the strength of the party are written when the match begins (startRoom).
export function cleanDraft(raw, config) {
  if (config.v >= 2) { const { startingRole, startingOffice, matchStart, ...own } = raw; const draft = cleanDraft({ ...own, ...(config.place ?? MATCH_PLACE) }, { ...config, v: 1 }); return { ...draft, startingOffice: null, startingRole: draft.partyMode === 'existing' ? 'segretarioNazionale' : null, ...(draft.partyMode === 'new' ? { partyId: '' } : {}) }; }
  const { matchStart: _own, legacyId, difficulty, gameMode, pollScenario, pollMode, pollSeed, pollCustom, start, modeFamily, scenario, currentDate, ...rest } = raw;
  const country = config.scenario === 'repubblica';
  return JSON.parse(JSON.stringify({ ...rest, initialLevel: country ? config.start : rest.initialLevel ?? config.start, start: { situation: 'ordinaria' }, startingOffice: country && ['iscritto', 'segretarioPartito'].includes(rest.startingOffice) && !(rest.startingOffice === 'iscritto' && config.game === 'partito') ? rest.startingOffice : country ? null : rest.startingOffice ?? 'scenario', ...(country && ['deputato', 'senatore'].includes(config.start) ? { parliamentStartMode: 'real-context' } : {}) }));
}
const saltOf = (room, seat, config) => (config.v >= 2 ? `${room}|pari` : `${room}|${seat}`);
const careerId = (room, seat, config) => (config.v >= 2 ? `mc-${room}` : `mc-${room}-${seat.toLowerCase()}`);
async function startRoom(env, db, ctx, at) {
  const { room, config, seats } = ctx, engine = await engineOf(env), writes = [], live = config.format === 'live';
  const drafts = (await db.prepare('SELECT seat, draft FROM mp_room_seats WHERE room_id = ?').bind(room.id).all()).results ?? [];
  const draftOfSeat = seat => parse(drafts.find(item => item.seat === seat)?.draft), equal = config.v >= 2 ? engine.matchTerms({ seed: `partita-${room.id}`, parties: seats.map(row => { const d = draftOfSeat(row.seat); return d?.partyMode === 'existing' ? d.partyId : ''; }) }) : null, prints = [], born = [];
  for (const row of seats) {
    let made;
    try { made = engine.createMatchCareer({ draft: draftOfSeat(row.seat), id: careerId(room.id, row.seat, config), salt: saltOf(room.id, row.seat, config), startedAt: at, config, terms: equal }); }
    catch (error) { fail(422, `La carriera di ${row.name} non può cominciare: ${error.message}`, { code: 'draft', seat: row.seat }); }
    // a live match opens on the eve of a vote: the calendar runs, entrusted to the staff and with the same rules for everybody, up to the day the candidacies for the general election open: one date for the whole country, so every player starts from the same day
    if (live && config.scenario === 'repubblica') { made = engine.reachElection({ state: made.state, type: 'politiche', salt: saltOf(room.id, row.seat, config), secret: room.secret, startedAt: at }) ?? made; }
    born.push(made);
  }
  if (equal && live) born.splice(0, born.length, ...engine.equalStart(born));
  for (const [i, row] of seats.entries()) {
    const made = born[i], score = scoreOf(made.card, config, config.teamSize > 1 ? row.role : null).total, week = made.card.week;
    if (equal) prints.push({ print: engine.matchPrint(made), made });
    const values = [await pack({ ...made.state, matchBase: week }), made.print, JSON.stringify({ ...made.card, base: week }), score, JSON.stringify([point(1, score, made.card)]), at, at, room.id, row.seat];
    writes.push(when => db.prepare(`UPDATE mp_room_seats SET state = ?, step = 1, revision = 1, week = 1, status = 'running', print = ?, card = ?, score = ?, history = ?, updated_at = ?, last_play_at = ? WHERE room_id = ? AND seat = ? AND ${when.sql}`).bind(...values, ...when.args));
  }
  // what the match starts from, the same for everybody, kept as it was: the seed, the place, the calendar, the poll and the numbers every player had in the first week. Two different prints would be a different start: the match does not begin
  let snapshot = null;
  if (equal) {
    if (new Set(prints.map(item => item.print)).size > 1) fail(500, 'La partenza non è uguale per tutti: la partita non comincia.', { code: 'unequal' });
    const { state, card } = prints[0].made, picked = new Set(Object.keys(equal.shares));
    snapshot = JSON.stringify({ v: 1, seed: equal.seed, place: config.place ?? MATCH_PLACE, date: state.clock.currentDate, game: config.game, scenario: config.scenario, format: config.format, start: config.start, weeks: config.weeks, difficulty: config.difficulty, turnDays: live ? null : TURN_DAYS, partyShare: equal.share, polls: (state.world.polls?.[0]?.results ?? []).filter(item => !picked.has(item.partyId)).map(item => [item.partyId, item.share]), stats: card.stats, resources: state.game.resources, rank: card.partyRank, support: card.partySupport, committees: card.committees });
  }
  const deadline = live ? liveEnd(config, 1, plusMs(at, (config.seconds + LIVE.firstExtraSeconds) * 1000)) : matchEnd({ startedAt: at, days: config.days });
  const clock = live ? JSON.stringify({ week: 1, endsAt: plusMs(at, (config.seconds + LIVE.firstExtraSeconds) * 1000) }) : null;
  // one transaction: the room starts together with every career, every turn and the news of the start, or nothing of it is written. Whoever arrives second finds the room started and writes nothing (`mine`: this very start)
  const mine = { sql: "EXISTS (SELECT 1 FROM mp_rooms WHERE id = ? AND status = 'running' AND started_at = ? AND revision = ?) AND NOT EXISTS (SELECT 1 FROM mp_room_events WHERE room_id = ? AND kind = 'inizio')", args: [room.id, at, room.revision + 1, room.id] };
  const [first] = await db.batch([
    db.prepare("UPDATE mp_rooms SET status = 'running', started_at = ?, updated_at = ?, deadline_at = ?, clock = ?, revision = revision + 1 WHERE id = ? AND status = 'lobby' AND revision = ? AND (SELECT COUNT(*) FROM mp_room_seats WHERE room_id = ? AND draft IS NOT NULL) = ?").bind(at, at, deadline, clock, room.id, room.revision, room.id, config.teamSize * 2),
    ...(snapshot ? [db.prepare(`INSERT OR IGNORE INTO mp_room_snapshots (room_id, body, print, created_at) SELECT ?, ?, ?, ? WHERE ${mine.sql}`).bind(room.id, snapshot, prints[0].print, at, ...mine.args)] : []),
    ...writes.map(write => write(mine)), ...(live ? [] : seats.map(row => turnStmt(db, room.id, row.seat, at, 0, mine))), event(db, room.id, null, 'tutti', 'inizio', live ? 'La partita live comincia adesso.' : 'La partita comincia: ognuno gioca con i propri tempi.', at, null, mine)
  ]);
  return changed(first) > 0;
}
// the end of a live match follows its clock: the weeks still to play and a margin, so that a service that stopped for a while never cuts the match short; never beyond the limit of every match (settle)
const liveEnd = (config, week, endsAt) => plusMs(endsAt, Math.max(0, config.weeks - week) * config.seconds * 1000 + LIVE.marginMinutes * 60000);
const point = (week, score, card) => ({ w: week, s: score, p: card.poll, c: Math.round(((card.stats.popularity + card.stats.reputation + card.stats.influence) / 3) * 10) / 10, o: card.office?.value ?? 0 });

// ---------- the week of a player ----------
// What the country learns of a career after some commands: only facts that would be in the papers.
function newsOf(before, after, name) {
  const out = []; if (!before || !after) return out;
  if (after.premier && !before.premier) out.push(['incarico', `${name} è Presidente del Consiglio.`]);
  else if (after.president && !before.president) out.push(['incarico', `${name} è Presidente della Repubblica.`]);
  else if (after.role !== before.role) out.push(['incarico', `${name}: ${after.role}.`]);
  if ((after.campaigns ?? 0) > (before.campaigns ?? 0) && after.lastVote) out.push(['elezione', `${name} chiude le elezioni ${after.lastVote.label} con il ${String(after.lastVote.percent).replace('.', ',')}%.${after.lastVote.won ? ' Conquista il mandato.' : ''}`]);
  if ((after.laws ?? 0) > (before.laws ?? 0)) out.push(['legge', `Approvata una legge firmata da ${name}.`]);
  if (after.party?.id !== before.party?.id && after.party) out.push(['partito', `Nuovo partito per ${name}: ${after.party.name}.`]);
  if ((after.scandals ?? 0) > (before.scandals ?? 0)) out.push(['scandalo', `Uno scandalo colpisce ${name}.`]);
  if (after.regime?.form && before.regime?.form && after.regime.form !== before.regime.form) out.push(['regime', `Nel Paese di ${name} cambia la forma dello Stato.`]);
  if (after.ended && !before.ended) out.push(['fine', `La carriera di ${name} si chiude: ${after.ended}.`]);
  return out;
}
const lastWeek = (config, room) => (config.format === 'live' ? Math.min(config.weeks, parse(room.clock)?.week ?? 0) : config.weeks);
export async function runSeat(env, db, { room, config, seats }, row, commands, at, { since = at, late = 0, note = null } = {}) {
  const engine = await engineOf(env), full = await db.prepare('SELECT state, step, revision FROM mp_room_seats WHERE room_id = ? AND seat = ?').bind(room.id, row.seat).first();
  if (full.step !== row.step || full.revision !== row.revision) return { conflict: true };
  const state = await unpack(full.state), base = state.matchBase ?? 1; delete state.matchBase;
  const waiting = commands.some(item => ['advanceTurn', 'advanceToDate', 'fastForwardToElection'].includes(item.name)) ? (await db.prepare('SELECT id, effect FROM mp_room_effects WHERE room_id = ? AND seat = ? AND used_step IS NULL ORDER BY id LIMIT 20').bind(room.id, row.seat).all()).results ?? [] : [];
  const left = Math.max(0, lastWeek(config, room) - row.week + 1);
  const run = await engine.runMatchCommands({ state, commands: commands.map((item, i) => ({ name: item.name, args: item.args ?? [], step: row.step + i })), salt: saltOf(room.id, row.seat, config), secret: room.secret, startedAt: room.started_at, weeks: left, events: waiting.map(item => parse(item.effect)) });
  const done = run.results.filter(item => item.ok).length, step = row.step + done, week = row.week + run.weeks, before = parse(row.card), over = week > config.weeks || Boolean(run.card.ended);
  const score = scoreOf(run.card, config, config.teamSize > 1 ? row.role : null).total, reached = config.game === 'corsa' && run.card.premier && !row.reached_at ? at : row.reached_at;
  const history = parse(row.history) ?? []; if (run.weeks || !history.length) history.push(point(Math.min(week, config.weeks), score, run.card));
  // ONE transaction: the career, what the opponents had done to it (used now, never again), the news, the clock of the next week. Everything after the first write depends on it: on a revision already passed nothing is written
  const print = run.print, mine = { sql: 'EXISTS (SELECT 1 FROM mp_room_seats WHERE room_id = ? AND seat = ? AND revision = ? AND step = ? AND print = ? AND last_play_at = ?)', args: [room.id, row.seat, row.revision + 1, step, print, at] }, turn = Boolean(run.weeks) && config.format === 'async';
  const [written] = await db.batch([
    db.prepare('UPDATE mp_room_seats SET state = ?, step = ?, revision = revision + 1, week = ?, status = ?, print = ?, card = ?, score = ?, history = ?, reached_at = ?, last_play_at = ?, updated_at = ? WHERE room_id = ? AND seat = ? AND revision = ?').bind(await pack({ ...run.state, matchBase: base }), step, week, over ? 'finito' : row.status, print, JSON.stringify({ ...run.card, base }), score, JSON.stringify(history.slice(-280)), reached, at, at, room.id, row.seat, row.revision),
    ...(run.usedEvents ? waiting.map(item => db.prepare(`UPDATE mp_room_effects SET used_step = ? WHERE id = ? AND used_step IS NULL AND ${mine.sql}`).bind(step, item.id, ...mine.args)) : []),
    ...newsOf(before, run.card, row.name).map(([kind, text]) => event(db, room.id, row.seat, 'tutti', kind, text, at, null, mine)), ...(note && run.weeks ? [event(db, room.id, row.seat, 'tutti', 'tempo', note, at, null, mine)] : []),
    ...(turn ? [turnStmt(db, room.id, row.seat, since, late, mine)] : [])
  ]);
  if (!changed(written)) return { conflict: true };
  if (turn) Object.assign(row, { turn_since: since, turn_late: late });
  Object.assign(row, { step, revision: row.revision + 1, week, status: over ? 'finito' : row.status, print: run.print, card: JSON.stringify({ ...run.card, base }), score, reached_at: reached, last_play_at: at });
  return { run, step, week, over, score, reached };
}

// ---------- the clock ----------
// Live: the week closes for everybody when all have closed it or when its time is over; whoever is late, or has lost the connection, has the week closed by his staff.
// Everything a room owes at this instant, then the instant it must be looked at again.
async function settle(env, db, ctx, at) { await settleRoom(env, db, ctx, at); await noteDue(db, ctx); return ctx; }
async function settleRoom(env, db, ctx, at) {
  const { room, config } = ctx;
  if (complete(ctx)) { await startRoom(env, db, ctx, at); Object.assign(ctx, await load(db, room.id, null, { need: false })); return ctx; }
  if (room.status === 'lobby') { const age = stale(room, config) ? Infinity : Date.parse(at) - Date.parse(room.created_at), max = config.format === 'live' ? LIMITS.liveLobbyMinutes * 60000 : hours(LIMITS.lobbyHours); if (age > max && !room.cup_id) { await db.prepare("UPDATE mp_rooms SET status = 'expired', updated_at = ?, code = NULL WHERE id = ? AND status = 'lobby'").bind(at, room.id).run(); room.status = 'expired'; } return ctx; }
  if (room.status !== 'running') return ctx;
  await settleDebates(db, ctx, at);
  for (const row of ctx.seats) if (row.auto && row.status === 'running' && config.format === 'async') { const mates = ctx.seats.filter(item => item !== row && !item.auto && item.status !== 'uscito').map(item => item.week), goal = Math.min(config.weeks + 1, mates.length ? Math.min(...mates) : config.weeks + 1); let guard = 0; while (row.week < goal && row.status === 'running' && guard++ < 6) if ((await runSeat(env, db, ctx, row, [STAFF_WEEK], at)).conflict) break; }
  // Asynchronous: a week left open for TURN_DAYS is closed by the staff, for that player only; the next one starts counting from when the first should have ended, so an absence found late is not a gift nor a double penalty
  // (a match opened before the turns were counted: its first instant is written once, so that it no longer moves with every command)
  if (config.format === 'async') { const bare = ctx.seats.filter(row => row.status === 'running' && !row.turn_since && (row.last_play_at ?? room.started_at)); if (bare.length) await db.batch(bare.map(row => { row.turn_since = row.last_play_at ?? room.started_at; return db.prepare('INSERT OR IGNORE INTO mp_room_turns (room_id, seat, since, late) VALUES (?, ?, ?, 0)').bind(room.id, row.seat, row.turn_since); })); }
  if (config.format === 'async') for (const row of ctx.seats) { let closed = 0; for (let guard = 0; guard < 4; guard++) { const due = turnOf(room, config, row); if (!due || at < due || at >= room.deadline_at) break; const out = await runSeat(env, db, ctx, row, [STAFF_WEEK], at, { since: due, late: Number(row.turn_late ?? 0) + 1, note: closed ? null : `${row.name}: ${TURN_DAYS} giorni senza chiudere la settimana. La chiude lo staff.` }); if (out.conflict || !out.run?.weeks) break; closed++; } }
  if (config.format === 'live') {
    for (let guard = 0; guard < 3; guard++) {
      const clock = parse(room.clock), playing = ctx.seats.filter(item => item.status === 'running'); if (!clock || !playing.length) break;
      const late = playing.filter(item => item.week <= clock.week);
      if (late.length && Date.parse(at) < Date.parse(clock.endsAt)) break;
      // one request only closes the week: the one that moves the clock
      const next = clock.week >= config.weeks ? { ...clock, week: clock.week, closing: true, endsAt: plusMs(at, LIVE.closingSeconds * 1000) } : { week: clock.week + 1, endsAt: plusMs(at, config.seconds * 1000) };
      const text = JSON.stringify({ ...next, pausedBy: null }), end = [liveEnd(config, next.week, next.endsAt), matchLimit(room.started_at)].sort()[0];
      const [won] = await db.batch([db.prepare('UPDATE mp_rooms SET clock = ?, deadline_at = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND revision = ? AND status = \'running\'').bind(text, end, at, room.id, room.revision)]);
      if (!changed(won)) { const fresh = await load(db, room.id, null, { need: false }); Object.assign(room, fresh.room); ctx.seats = fresh.seats; break; }
      room.deadline_at = end; await closeDebates(db, ctx, at);   // a debate never outlives its week: it ends now, and its consequences enter the week that closes
      // (more than one week when a service cut half way had left somebody behind)
      for (const row of late) for (let tries = 0; tries < 6; tries++) { const out = await runSeat(env, db, ctx, row, [STAFF_WEEK], at); if (!out.conflict) { if (!out.run?.weeks || row.week > clock.week || row.status !== 'running') break; continue; } const again = (await seatsOf(db, room.id)).find(item => item.seat === row.seat); Object.assign(row, again); if (row.week > clock.week || row.status !== 'running') break; }
      Object.assign(room, { clock: text, revision: room.revision + 1 });
      if (late.length) await event(db, room.id, null, 'tutti', 'tempo', `Tempo scaduto: ${late.length === 1 ? 'una settimana è stata chiusa' : `${late.length} settimane sono state chiuse`} dallo staff.`, at).run();
      if (next.closing) break;
    }
  }
  const alive = ctx.seats.filter(item => item.status === 'running'), first = ctx.seats.filter(item => item.reached_at).sort((a, b) => a.reached_at.localeCompare(b.reached_at) || a.seat.localeCompare(b.seat))[0];
  const gone = [1, 2].filter(team => ctx.seats.filter(item => item.team === team).every(item => item.status === 'uscito' || (item.auto && !item.user_id && !config.computer)));
  const left = config.format === 'async' && config.v >= 2 && alive.length < ctx.seats.length && alive.every(item => !item.auto && Number(item.turn_late ?? 0) >= WALKOUT_TURNS);
  if (first || !alive.length || gone.length || left || Date.parse(at) >= Math.min(Date.parse(room.deadline_at), Date.parse(matchLimit(room.started_at)))) await conclude(db, ctx, at, { first, gone });
  return ctx;
}
const STAFF_WEEK = Object.freeze({ name: 'advanceTurn', args: [1, { mode: 'delega', delegate: true }] });

async function conclude(db, ctx, at, { first = null, gone = [] } = {}) {
  const { room, config, seats } = ctx, share = row => Math.min(1, (row.week - 1) / config.weeks), present = team => seats.some(item => item.team === team && !item.auto && share(item) >= LIMITS.minShare);
  const totals = totalsOf(seats, config), here = [present(1), present(2)];
  let winner = null, why = 'punteggio';
  if (gone.length === 1) { winner = gone[0] === 1 ? 2 : 1; why = 'ritiro'; }
  else if (first) { winner = first.team; why = 'traguardo'; }
  else if (!here[0] && !here[1]) why = 'nessuno';
  else if (here[0] !== here[1]) { winner = here[0] ? 1 : 2; why = 'assenza'; }
  else if (totals[0] !== totals[1]) winner = totals[0] > totals[1] ? 1 : 2;
  else why = 'pareggio';
  const result = { winner, why, totals, seats: seats.map(row => ({ seat: row.seat, team: row.team, name: row.name, score: row.score, week: Math.min(row.week, config.weeks), role: parse(row.card)?.role ?? null })) };
  // the match ends together with the note of what is still to be written (mp_room_endings): ladders, clubs and cups may fail and be tried again, and nobody loses them
  const mine = { sql: "EXISTS (SELECT 1 FROM mp_rooms WHERE id = ? AND status = 'finished' AND finished_at = ? AND revision = ?)", args: [room.id, at, room.revision + 1] };
  const [done] = await db.batch([
    db.prepare("UPDATE mp_rooms SET status = 'finished', finished_at = ?, updated_at = ?, result = ?, clock = NULL, revision = revision + 1 WHERE id = ? AND status = 'running' AND revision = ?").bind(at, at, JSON.stringify(result), room.id, room.revision),
    db.prepare(`INSERT OR IGNORE INTO mp_room_endings (room_id, created_at, next_at) SELECT ?, ?, ? WHERE ${mine.sql}`).bind(room.id, at, at, ...mine.args),
    event(db, room.id, null, 'tutti', 'fine', winner ? 'La partita è finita: il risultato è nella pagina della sfida.' : why === 'nessuno' ? 'La partita si chiude senza vincitore: nessuno ha giocato abbastanza.' : 'La partita finisce in parità.', at, null, mine)
  ]);
  if (!changed(done)) { Object.assign(room, await roomRow(db, room.id)); return; }
  Object.assign(room, { status: 'finished', finished_at: at, result: JSON.stringify(result), clock: null, revision: room.revision + 1, ending: 1 });
  if (await finalise(db, room.id, at).catch(() => false)) room.ending = null;   // (what fails here is written in the note and tried again by the sweep)
}
// WHAT FOLLOWS THE END of a match: the ladder of its players, the one of the clubs, the tie of the cup. Every step writes itself once (a line of mp_room_rating_log, a tie already closed), so it may be repeated from the beginning as many
// times as needed; only when all of them have come to the end the note is closed, and until then the match says that its result is still being recorded.
export async function finalise(db, id, at) {
  const note = await db.prepare('SELECT * FROM mp_room_endings WHERE room_id = ?').bind(id).first(); if (!note || note.done_at) return true;
  try {
    const ctx = await load(db, id, null, { need: false }), result = parse(ctx.room.result), when = ctx.room.finished_at ?? at;
    await rate(db, ctx, result, when);
    await _hooks.finished?.(db, ctx, result, when);
    await db.prepare('UPDATE mp_room_endings SET done_at = ?, error = NULL WHERE room_id = ? AND done_at IS NULL').bind(at, id).run();
    return true;
  } catch (error) {
    await db.prepare('UPDATE mp_room_endings SET tries = tries + 1, next_at = ?, error = ? WHERE room_id = ? AND done_at IS NULL').bind(retryAt(at, note.tries), String(error?.message ?? error).slice(0, 200), id).run().catch(() => null);
    throw error;
  }
}
// tried again after five minutes, then ten, twenty … six hours at most: a room that cannot be moved never stands in front of the others
const retryAt = (at, tries) => plusMs(at, Math.min(hours(6), 5 * 60000 * 2 ** Math.min(10, Number(tries) || 0)));
export const _hooks = { finished: null };

// ---------- the ladders ----------
async function rate(db, { room, config, seats }, result, at) {
  if (await db.prepare("SELECT 1 AS yes FROM mp_room_rating_log WHERE room_id = ? AND holder LIKE 'u:%'").bind(room.id).first()) return;   // (written by one transaction: one line is all of them)
  const players = seats.filter(item => item.user_id), season = seasonOf(at), log = (row, delta, counted, reason) => db.prepare('INSERT OR IGNORE INTO mp_room_rating_log (room_id, holder, ladder, delta, counted, reason, at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(room.id, `u:${row.user_id}`, room.ladder, delta, counted, reason, at);
  let refuse = !config.ranked ? 'amichevole' : result.why === 'nessuno' ? 'non-giocata' : null;
  if (!refuse && result.why === 'ritiro' && !seats.some(row => (row.week - 1) / config.weeks >= LIMITS.minShare)) refuse = 'troppo-breve';
  if (!refuse) {
    // the same two sides may move each other's points twice in seven days, no more
    const [a, b] = [players.find(item => item.team === 1), players.find(item => item.team === 2)];
    if (!a || !b) refuse = 'posto-vuoto';
    else { const again = await db.prepare("SELECT COUNT(DISTINCT x.room_id) AS n FROM mp_room_rating_log x JOIN mp_room_rating_log y ON y.room_id = x.room_id WHERE x.holder = ? AND y.holder = ? AND x.counted = 1 AND y.counted = 1 AND x.at > ?").bind(`u:${a.user_id}`, `u:${b.user_id}`, plusMs(at, -hours(168))).first(); if (Number(again?.n ?? 0) >= LIMITS.pairsPerWeek) refuse = 'troppe-sfide'; }
  }
  if (refuse) { if (players.length) await db.batch(players.map(row => log(row, 0, 0, refuse))); return; }
  const rows = await Promise.all(players.map(row => db.prepare('SELECT rating FROM mp_room_ratings WHERE holder = ? AND season = ? AND ladder = ?').bind(`u:${row.user_id}`, season, room.ladder).first()));
  const rating = new Map(players.map((row, i) => [row.seat, rows[i]?.rating ?? ELO.start])), mean = team => { const list = players.filter(item => item.team === team).map(item => rating.get(item.seat)); return list.reduce((a, b) => a + b, 0) / Math.max(1, list.length); };
  const writes = [];
  for (const row of players) {
    const mine = mean(row.team), theirs = mean(row.team === 1 ? 2 : 1), outcome = result.winner === null ? 0.5 : result.winner === row.team ? 1 : 0, delta = eloDelta(mine, theirs, outcome);
    // the rating moves only if this match is not in the log yet, then the log says it: two calls together, or one repeated, count once
    writes.push(db.prepare('INSERT INTO mp_room_ratings (holder, season, ladder, rating, played, won, lost, best, updated_at) SELECT ?, ?, ?, ?, 1, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM mp_room_rating_log WHERE room_id = ? AND holder = ?) ON CONFLICT(holder, season, ladder) DO UPDATE SET rating = MAX(?, rating + ?), played = played + 1, won = won + excluded.won, lost = lost + excluded.lost, best = MAX(best, excluded.best), updated_at = excluded.updated_at').bind(`u:${row.user_id}`, season, room.ladder, Math.max(ELO.floor, ELO.start + delta), outcome === 1 ? 1 : 0, outcome === 0 ? 1 : 0, row.score, at, room.id, `u:${row.user_id}`, ELO.floor, delta), log(row, delta, 1, result.why));
  }
  await db.batch(writes);
}
// A ladder of the complete careers, a page at a time, without a limit. `scope`: the season in progress, or «world», which never starts again: what every season gave and took, added to the starting rating (nothing more is written for it).
const LADDER = `WITH t AS (SELECT holder, rating, played, won, lost, best FROM mp_room_ratings WHERE ?1 <> 'world' AND season = ?1 AND ladder = ?2 AND holder LIKE 'u:%'
    UNION ALL SELECT holder, ${ELO.start} + SUM(rating - ${ELO.start}), SUM(played), SUM(won), SUM(lost), MAX(best) FROM mp_room_ratings WHERE ?1 = 'world' AND ladder = ?2 AND holder LIKE 'u:%' GROUP BY holder),
  placed AS (SELECT *, ROW_NUMBER() OVER (ORDER BY rating DESC, won DESC, played DESC, holder) AS position, COUNT(*) OVER () AS total FROM t WHERE substr(holder, 3) NOT IN (SELECT value FROM json_each(?3)))`;
async function ladder(db, ladderId, userId, at, { scope = 'season', from = 1, to = 50 } = {}) {
  const season = scope === 'world' ? 'world' : seasonOf(at), tests = JSON.stringify([...await qaUsers(db)]), rows = (await db.prepare(`${LADDER} SELECT * FROM placed WHERE position BETWEEN ?4 AND ?5 OR holder = ?6 ORDER BY position`).bind(season, ladderId, tests, from, to, `u:${userId}`).all()).results ?? [];
  const total = rows[0] ? Number(rows[0].total) : from > 1 ? Number((await db.prepare(`${LADDER} SELECT COUNT(*) AS n FROM placed`).bind(season, ladderId, tests).first())?.n ?? 0) : 0;
  const ids = rows.map(row => row.holder.slice(2)), names = await namesOfMany(db, ids), nameOf = id => (names.get?.(id) ?? names[id]) || 'Giocatore';
  const hidden = new Set(((await db.prepare('SELECT user_id FROM mp_settings WHERE ranking = 0 AND user_id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids)).all()).results ?? []).map(row => row.user_id));
  const line = row => { const id = row.holder.slice(2), me = id === userId; return { position: Number(row.position), name: hidden.has(id) && !me ? 'Giocatore riservato' : nameOf(id), me, rating: row.rating, played: row.played, won: row.won, lost: row.lost, best: row.best }; }, own = rows.find(row => row.holder === `u:${userId}`);
  const trend = ((await db.prepare('SELECT delta, at, counted, reason FROM mp_room_rating_log WHERE holder = ? AND ladder = ? ORDER BY at DESC LIMIT 20').bind(`u:${userId}`, ladderId).all()).results ?? []).reverse();
  return { ladder: ladderId, label: ladderLabel(ladderId), season, scope, total, rows: rows.filter(row => row.position >= from && row.position <= to).map(line), mine: own ? { rating: own.rating, played: own.played, won: own.won, lost: own.lost, best: own.best, position: Number(own.position) } : null, own: own ? line(own) : null, trend };
}
// The complete careers of a player in his own numbers: every match that ended with him in it, by kind of match, and the latest ones. A match of this engine is never in the statistics of the matches of two (worker-mp-social.js myStats), nor the
// other way round: they are two books.
export async function careerStats(db, userId) {
  const list = (await db.prepare("SELECT r.id, r.ladder, r.config, r.result, r.finished_at AS at, s.team, s.status, l.counted, l.delta FROM mp_room_seats s JOIN mp_rooms r ON r.id = s.room_id AND r.status = 'finished' LEFT JOIN mp_room_rating_log l ON l.room_id = r.id AND l.holder = 'u:' || s.user_id WHERE s.user_id = ? ORDER BY r.finished_at DESC").bind(userId).all()).results ?? [];
  const out = { played: 0, won: 0, lost: 0, drawn: 0, left: 0, ranked: 0, bestStreak: 0, byMode: [], recent: [] }, modes = new Map(); let streak = 0;
  for (const row of list) {
    const result = parse(row.result); if (!result || result.why === 'nessuno') continue;
    const won = result.winner === row.team, drawn = result.winner === null || result.winner === undefined, mode = modes.get(row.ladder) ?? { id: row.ladder, label: ladderLabel(row.ladder), played: 0, won: 0, lost: 0, drawn: 0 };
    for (const into of [out, mode]) { into.played++; into[drawn ? 'drawn' : won ? 'won' : 'lost']++; } modes.set(row.ladder, mode);
    if (row.status === 'uscito') out.left++; if (Number(row.counted) === 1) out.ranked++; streak = won ? streak + 1 : drawn ? streak : 0; out.bestStreak = Math.max(out.bestStreak, streak);
    if (out.recent.length < 10) out.recent.push({ id: row.id, label: mode.label, won, drawn, counted: Number(row.counted) === 1, delta: Number(row.delta ?? 0), why: result.why ?? null, at: row.at });
  }
  return { ...out, byMode: [...modes.values()].sort((x, y) => y.played - x.played) };
}

// ---------- the debate ----------
const debateDue = (room, config, at, phase = 0) => plusMs(at, config.format === 'live' ? liveAnswerMs(at, parse(room.clock)?.endsAt ?? at, DEBATE.rounds - phase) ?? 1000 : hours(DEBATE.answerHours));
function publicDebate(row, seat) {
  const state = parse(row.state) ?? {}, rounds = state.rounds ?? [], waiting = state.answers ?? {};
  return { id: row.id, topic: row.topic, a: row.a_seat, b: row.b_seat, status: row.status, phase: row.phase, due: row.due_at, at: row.created_at, rounds: rounds.map(item => ({ phase: item.phase, answers: item.answers, result: item.result })), answered: Object.fromEntries([row.a_seat, row.b_seat].map(s => [s, Boolean(waiting[s])])), mine: seat ? waiting[seat] ?? null : null, outcome: state.outcome ?? null };
}
async function stepDebate(db, { room, config, seats }, row, at, { force = false } = {}) {
  const rules = await import('./src/data/match-debate.js'), state = parse(row.state), pair = [row.a_seat, row.b_seat], all = pair.every(seat => state.answers?.[seat]);
  if (!all && !force) return row;
  const cards = Object.fromEntries(pair.map(seat => [seat, parse(seats.find(item => item.seat === seat)?.card) ?? {}])), { dice } = await import('./src/core/sealed-run.js');
  const result = rules.judgePhase({ phase: row.phase, topic: row.topic, cards, answers: state.answers ?? {}, past: state.rounds ?? [], roll: dice(`${room.secret}|${row.id}|${row.phase}`) });
  const rounds = [...(state.rounds ?? []), { phase: row.phase, answers: state.answers ?? {}, result }], last = row.phase >= rules.PHASES.length - 1, outcome = last ? rules.concludeDebate(rounds, pair) : null;
  const next = { rounds, answers: {}, ...(outcome ? { outcome: { totals: outcome.totals, winner: outcome.winner } } : {}) };
  const done = await db.prepare('UPDATE mp_room_debates SET phase = ?, status = ?, state = ?, due_at = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND revision = ?').bind(last ? row.phase : row.phase + 1, last ? 'concluso' : 'aperto', JSON.stringify(next), last ? null : debateDue(room, config, at, row.phase + 1), at, row.id, row.revision).run();
  if (changed(done) && outcome) {
    const names = Object.fromEntries(seats.map(item => [item.seat, item.name]));
    await db.batch([...pair.map(seat => effect(db, room.id, seat, { ...outcome.effects[seat], detail: `Dibattito pubblico con ${names[pair.find(item => item !== seat)]}` }, at)), event(db, room.id, null, 'tutti', 'dibattito', outcome.winner ? `Dibattito: prevale ${names[outcome.winner]}.` : 'Dibattito: nessuno prevale.', at, { debate: row.id })]);
  }
  return db.prepare('SELECT * FROM mp_room_debates WHERE id = ?').bind(row.id).first();
}
// an accepted debate moves the clock of its week forward, once and for everybody (match-rules.js debateEnd); who loses the write reads the clock again: it is of the same week and has moved for another reason, or the week is over
async function moreTime(db, room, config, at) {
  for (let tries = 0; tries < 3; tries++) {
    const clock = parse(room.clock), until = clock && !clock.closing ? debateEnd(at, clock.endsAt) : null; if (!until) return;
    const text = JSON.stringify({ ...clock, endsAt: until }), end = [liveEnd(config, clock.week, until), matchLimit(room.started_at)].sort()[0];
    const won = await db.prepare("UPDATE mp_rooms SET clock = ?, deadline_at = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND revision = ? AND status = 'running'").bind(text, end, at, room.id, room.revision).run();
    if (changed(won)) { Object.assign(room, { clock: text, deadline_at: end, revision: room.revision + 1 }); return; }
    const fresh = await db.prepare('SELECT clock, deadline_at, revision, status FROM mp_rooms WHERE id = ?').bind(room.id).first(); if (!fresh || fresh.status !== 'running' || parse(fresh.clock)?.week !== clock.week) return; Object.assign(room, fresh);
  }
}
async function settleDebates(db, ctx, at) {
  const rows = (await db.prepare("SELECT * FROM mp_room_debates WHERE room_id = ? AND status IN ('proposto', 'aperto') AND due_at <= ?").bind(ctx.room.id, at).all()).results ?? [];
  for (const row of rows) { if (row.status === 'proposto') await db.prepare("UPDATE mp_room_debates SET status = 'scaduto', updated_at = ? WHERE id = ? AND status = 'proposto'").bind(at, row.id).run(); else await stepDebate(db, ctx, row, at, { force: true }); }
}

// the week of a live match is over: an open debate goes to its conclusion with the answers given, a challenge without an answer lapses
async function closeDebates(db, ctx, at) {
  for (let row of (await db.prepare("SELECT * FROM mp_room_debates WHERE room_id = ? AND status IN ('proposto', 'aperto')").bind(ctx.room.id).all()).results ?? []) {
    if (row.status === 'proposto') { await db.prepare("UPDATE mp_room_debates SET status = 'scaduto', updated_at = ? WHERE id = ? AND status = 'proposto'").bind(at, row.id).run(); continue; }
    for (let guard = 0; row?.status === 'aperto' && guard < DEBATE.rounds + 1; guard++) row = await stepDebate(db, ctx, row, at, { force: true });
  }
}

// ---------- the sweep: rooms nobody is looking at also reach their end ----------
// First the endings left half way, then the rooms whose instant has come (mp_room_due; a room without a row, opened before it existed, is read once and gets one), the oldest first, page after page. `max` counts only the rooms that really
// moved: the ones that had nothing to do cost a read and go back to their place. What fails is reported, waits longer each time and does not stop the others.
export async function sweepCareers(env, db, at, max = 12) {
  const out = { seen: 0, moved: 0, errors: [] }, mark = c => [c.room.status, c.room.revision, ...c.seats.map(row => row.revision)].join();
  for (const { room_id: id } of (await db.prepare('SELECT room_id FROM mp_room_endings WHERE done_at IS NULL AND next_at <= ? ORDER BY next_at LIMIT ?').bind(at, max * 2).all()).results ?? []) { out.seen++; try { await finalise(db, id, at); out.moved++; } catch (error) { out.errors.push(`fine ${id}: ${error.message}`); } }
  const done = new Set(); let moved = 0;
  for (let page = 0; page < 20 && moved < max; page++) {
    const rows = ((await db.prepare("SELECT r.id, d.tries FROM mp_rooms r LEFT JOIN mp_room_due d ON d.room_id = r.id WHERE r.status IN ('running', 'lobby') AND (d.due_at IS NULL OR d.due_at <= ?) ORDER BY COALESCE(d.due_at, r.updated_at), r.id LIMIT ?").bind(at, max + done.size).all()).results ?? []).filter(row => !done.has(row.id)); if (!rows.length) break;
    for (const { id, tries } of rows) {
      if (moved >= max) break; done.add(id); out.seen++;
      try { const c = await load(db, id, null, { need: false }), before = mark(c); await settle(env, db, c, at); if (mark(c) !== before) moved++; if (c.room.next_due && c.room.next_due <= at) await db.prepare('UPDATE mp_room_due SET due_at = ? WHERE room_id = ? AND due_at <= ?').bind(plusMs(at, 60000), id, at).run(); }
      catch (error) { out.errors.push(`${id}: ${error.message}`); await db.prepare('INSERT INTO mp_room_due (room_id, due_at, tries, error) VALUES (?, ?, 1, ?) ON CONFLICT(room_id) DO UPDATE SET due_at = excluded.due_at, tries = tries + 1, error = excluded.error').bind(id, retryAt(at, tries), String(error.message).slice(0, 200)).run().catch(() => null); }
    }
  }
  out.moved += moved;
  await db.batch([db.prepare('DELETE FROM mp_room_watchers WHERE seen_at < ?').bind(plusMs(at, -hours(24))), db.prepare("DELETE FROM mp_room_events WHERE at < ? AND room_id IN (SELECT id FROM mp_rooms WHERE status <> 'running')").bind(plusMs(at, -hours(24 * 180))), db.prepare("UPDATE mp_room_seats SET state = NULL WHERE state IS NOT NULL AND room_id IN (SELECT id FROM mp_rooms WHERE status IN ('finished', 'expired', 'cancelled') AND updated_at < ?)").bind(plusMs(at, -hours(24 * 90))), db.prepare("DELETE FROM mp_room_due WHERE room_id IN (SELECT id FROM mp_rooms WHERE status IN ('finished', 'expired', 'cancelled'))")]);
  return out;
}
// LIVE, on time and without anybody looking: a week lasts minutes, a timetable of a quarter of an hour would leave it still. Called every minute (worker.js, cron «* * * * *»): ONE read tells which live matches have something due within
// this minute; none, and it is over. Otherwise it waits for each instant and moves that match only: the week closes at its second, the debate goes on, the end is written. Two calls together cannot close a week twice (settle: revision).
// `also`: other live matches with a clock of their own (the duels, worker-multiplayer.js): { due: until => [{ id, at }], run: (id, at) => … }.
export async function liveTick(env, db, { now = () => Date.now(), sleep = ms => new Promise(resolve => setTimeout(resolve, ms)), windowMs = 55_000, max = 40, also = null, errors = [] } = {}) {
  const until = now() + windowMs, iso = value => new Date(value).toISOString(), seen = new Map(); let moved = 0;
  const rooms = async () => ((await db.prepare("SELECT id, MIN(COALESCE(json_extract(clock, '$.endsAt'), deadline_at), deadline_at, COALESCE((SELECT MIN(due_at) FROM mp_room_debates d WHERE d.room_id = mp_rooms.id AND d.status IN ('proposto', 'aperto')), deadline_at)) AS at FROM mp_rooms WHERE status = 'running' AND clock IS NOT NULL ORDER BY at LIMIT ?").bind(max).all()).results ?? []).map(row => ({ ...row, run: async at => settle(env, db, await load(db, row.id, null, { need: false }), at) }));
  const others = async () => (also ? ((await also.due(iso(until), max)) ?? []).map(row => ({ ...row, run: at => also.run(row.id, at) })) : []);
  for (let guard = 0; guard < 400; guard++) {
    // the first instant still to come among all; a match that did not move when it was called is left to the next minute, so that it never holds up the others
    const list = [...await rooms(), ...await others()].filter(row => row.at && Date.parse(row.at) <= until && seen.get(row.id) !== row.at).sort((a, b) => Date.parse(a.at) - Date.parse(b.at)), next = list[0]; if (!next) break;
    const wait = Date.parse(next.at) - now(); if (wait > 0) await sleep(wait + 50);
    if (now() > until + 5000) break;
    seen.set(next.id, next.at);
    try { await next.run(iso(now())); moved++; } catch (error) { errors.push(`${next.id}: ${error.message}`); /* the next minute tries again */ }
  }
  return moved;
}
// An account that is closed: its seats lose name, person and career; the matches of the others end by the rules of who leaves.
export async function purgeCareers(db, userId, at) {
  if (!(await db.prepare("SELECT 1 AS yes FROM sqlite_master WHERE type = 'table' AND name = 'mp_rooms'").first())) return;   // the Worker may be published before its migration: an account can always be deleted
  await db.batch([
    db.prepare("UPDATE mp_rooms SET status = 'cancelled', updated_at = ?, code = NULL WHERE owner_id = ? AND status = 'lobby'").bind(at, userId),
    db.prepare("UPDATE mp_room_events SET text = 'Messaggio rimosso' WHERE kind = 'messaggio' AND EXISTS (SELECT 1 FROM mp_room_seats s WHERE s.room_id = mp_room_events.room_id AND s.seat = mp_room_events.seat AND s.user_id = ?)").bind(userId),
    db.prepare("UPDATE mp_room_seats SET user_id = NULL, name = 'Giocatore eliminato', draft = NULL, state = NULL, status = 'uscito', auto = 0, card = CASE WHEN card IS NULL THEN NULL ELSE json_set(card, '$.leader', json('{\"name\":\"Giocatore eliminato\"}')) END, updated_at = ? WHERE user_id = ?").bind(at, userId),
    db.prepare('UPDATE mp_rooms SET owner_id = NULL WHERE owner_id = ?').bind(userId), db.prepare('DELETE FROM mp_room_ratings WHERE holder = ?').bind(`u:${userId}`), db.prepare('DELETE FROM mp_room_rating_log WHERE holder = ?').bind(`u:${userId}`),
    db.prepare('DELETE FROM mp_room_invites WHERE user_id = ? OR from_user = ?').bind(userId, userId), db.prepare('DELETE FROM mp_room_watchers WHERE user_id = ?').bind(userId)
  ]);
}

// ---------- the routes ----------
export const careerRules = () => ({ games: MATCH_GAMES.map(id => GAMES[id]), scenarios: [SCENARIOS[MATCH_SCENARIO]], starts: STARTS.filter(item => item.id === MATCH_START), formats: Object.values(FORMATS), lengths: LENGTHS, teamSizes: TEAM_SIZES, roles: Object.values(ROLES), pause: PAUSE, pacts: Object.values(PACTS), jabs: Object.values(JABS), limits: LIMITS, debate: DEBATE, matchDays: MATCH_DAYS, turnDays: TURN_DAYS });
// The public rooms that still wait for somebody, for whoever may enter them: the rules of today, the time not over, nobody blocked with him. A live room is listed for the half hour it lives.
export async function openRooms(db, me, at, game = '') {
  const rows = (await db.prepare("SELECT * FROM mp_rooms r WHERE status = 'lobby' AND visibility = 'public' AND created_at > ? AND NOT EXISTS (SELECT 1 FROM mp_room_seats s WHERE s.room_id = r.id AND s.user_id = ?) ORDER BY created_at DESC LIMIT 60").bind(plusMs(at, -hours(LIMITS.lobbyHours)), me).all()).results ?? [], out = [];
  for (const room of rows) {
    const config = parse(room.config); if (stale(room, config) || game && config.game !== game || config.format === 'live' && Date.parse(at) - Date.parse(room.created_at) > LIMITS.liveLobbyMinutes * 60000) continue; if (out.length >= 30) break;
    const seats = await seatsOf(db, room.id); if (seats.length >= config.teamSize * 2 || !seats.some(item => item.user_id) || (await Promise.all(seats.map(item => isBlocked(db, me, item.user_id)))).some(Boolean)) continue;
    const settings = await settingsOfMany(db, seats.map(item => item.user_id)), seen = summary(room, seats, me);
    out.push({ ...seen, since: room.created_at, until: config.format === 'live' ? plusMs(room.created_at, LIMITS.liveLobbyMinutes * 60000) : plusMs(room.created_at, hours(LIMITS.lobbyHours)), seats: seen.seats.map((item, i) => (settings.get(seats[i].user_id)?.presence === 'nobody' ? { ...item, name: 'Giocatore riservato', leader: null, avatar: null, hidden: true } : item)) });
  }
  return out;
}
export async function careerRoutes(ctx) {
  const { env, db, account, path, method, body, url, at, limit, notify = null } = ctx, me = account.id, ok = (data, status = 200) => ({ status, body: { ok: true, ...data } });
  const rest = path.slice('/api/mp/careers'.length).split('/').filter(Boolean), get = method === 'GET';
  const tell = async (seats, except, eventName, dedupe, roomId) => { if (notify) for (const row of seats) if (row.user_id && row.user_id !== except) await notify(row.user_id, eventName, dedupe, `multiplayer:career:${roomId}`).catch(() => null); };

  if (!rest.length && get) {
    const mine = (await db.prepare(`${ROOM} JOIN mp_room_seats s ON s.room_id = r.id WHERE s.user_id = ? AND r.status <> 'cancelled' ORDER BY CASE r.status WHEN 'running' THEN 0 WHEN 'lobby' THEN 1 ELSE 2 END, r.updated_at DESC LIMIT 40`).bind(me).all()).results ?? [], out = [];
    for (const room of mine) { let c = { room, config: parse(room.config), seats: await seatsOf(db, room.id) }; if (['running', 'lobby'].includes(room.status)) c = await settle(env, db, c, at); out.push(summary(c.room, c.seats, me)); }
    const rooms = await openRooms(db, me, at);
    const invites = [];
    for (const row of (await db.prepare("SELECT i.*, r.status AS room_status FROM mp_room_invites i JOIN mp_rooms r ON r.id = i.room_id WHERE i.user_id = ? AND i.status = 'aperto' AND r.status IN ('lobby', 'running') ORDER BY i.created_at DESC LIMIT 20").bind(me).all()).results ?? []) { const room = await roomRow(db, row.room_id); invites.push({ ...summary(room, await seatsOf(db, room.id), me), from: (await namesOfMany(db, [row.from_user]).then(n => n.get?.(row.from_user) ?? n[row.from_user])) ?? (row.from_user === 'coppa' ? 'La coppa del tuo club' : 'Giocatore'), substitute: Boolean(row.seat) && row.room_status === 'running' }); }
    const live = ((await db.prepare("SELECT * FROM mp_rooms WHERE status = 'running' ORDER BY updated_at DESC LIMIT 30").all()).results ?? []).filter(room => parse(room.config).watch && !mine.some(item => item.id === room.id)), watch = [];
    for (const room of live.slice(0, 12)) { const seats = await seatsOf(db, room.id); if (!(await Promise.all(seats.map(item => item.user_id ? isBlocked(db, me, item.user_id) : false))).some(Boolean)) watch.push(summary(room, seats, me)); }
    return ok({ rooms: out, open: rooms, invites, watch, modes: await modesOf(db, me), rules: careerRules() });
  }
  if (rest[0] === 'rules' && get) return ok({ rules: careerRules() });
  if (rest[0] === 'ladders' && get) {
    const wanted = url.searchParams.get('ladder'), scope = url.searchParams.get('scope') === 'world' ? 'world' : 'season', all = (await db.prepare("SELECT ladder, COUNT(DISTINCT holder) AS n FROM mp_room_ratings WHERE (? = 'world' OR season = ?) AND holder LIKE 'u:%' GROUP BY ladder ORDER BY n DESC").bind(scope, seasonOf(at)).all()).results ?? [];
    const known = [...new Set([...all.map(row => row.ladder), 'singolo:partito:async', 'singolo:corsa:async', 'singolo:partito:live', 'singolo:corsa:live', 'squadre2:partito:async'])], id = known.includes(wanted) ? wanted : known[0];
    return ok({ ...await ladder(db, id, me, at, { scope, ...pageAsked(url.searchParams) }), ladders: known.map(item => ({ id: item, label: ladderLabel(item), players: Number(all.find(row => row.ladder === item)?.n ?? 0) })) });
  }
  if (rest[0] === 'stats' && get) return ok({ careers: await careerStats(db, me) });
  // a new room, or the first room that is waiting for somebody with the same rules
  if (!rest.length && method === 'POST' || rest[0] === 'quick' && method === 'POST') {
    await limit('career-create', 20, 3600);
    const made = matchConfig(body.config ?? {}); if (!made.ok) fail(422, made.error);
    const config = made.config; await modeRight(db, me, config);
    if (await activeIn(db, me) >= LIMITS.open) fail(409, `Hai già ${LIMITS.open} partite aperte: concludine una prima di cominciarne un’altra.`, { code: 'too-many' });
    const key = configKey(config);
    // the town of the match is drawn here and written with the room: whatever a request says of it is not read
    if (config.v >= 2) config.place = matchPlace(secureRandom);
    const draft = await readyDraft(env, body.draft, config, at);
    if (rest[0] === 'quick') {
      for (const room of (await db.prepare("SELECT * FROM mp_rooms WHERE status = 'lobby' AND visibility = 'public' AND key = ? AND created_at > ? ORDER BY created_at LIMIT 20").bind(key, plusMs(at, config.format === 'live' ? -LIMITS.liveLobbyMinutes * 60000 : -hours(LIMITS.lobbyHours))).all()).results ?? []) {
        const seats = await seatsOf(db, room.id); if (seats.some(item => item.user_id === me) || (await Promise.all(seats.map(item => isBlocked(db, me, item.user_id)))).some(Boolean)) continue;
        const rules = parse(room.config); if (stale(room, rules)) continue;
        const seat = await takeSeat(db, room, rules, seats, account, await readyDraft(env, body.draft, rules, at), at, null); if (seat) { await tell(seats, me, 'career_found', `career:${room.id}:${seat}`, room.id); return ok({ room: await opened(env, db, room.id, me, at), matched: true }); }
      }
    }
    const bots = body.computer === true && rest[0] !== 'quick'; if (bots) Object.assign(config, { ranked: false, computer: true });
    const id = hex(8), visibility = bots ? 'private' : rest[0] === 'quick' ? 'public' : body.visibility === 'public' ? 'public' : 'private', code = visibility === 'public' ? null : newCode();
    await db.batch([
      db.prepare("INSERT INTO mp_rooms (id, owner_id, status, visibility, config, key, ladder, code, secret, created_at, updated_at) VALUES (?, ?, 'lobby', ?, ?, ?, ?, ?, ?, ?, ?)").bind(id, me, visibility, JSON.stringify(config), key, ladderOf(config), code, hex(16), at, at),
      db.prepare("INSERT INTO mp_room_seats (room_id, seat, team, role, user_id, name, draft, status, joined_at, updated_at) VALUES (?, 'A', 1, ?, ?, ?, ?, 'attesa', ?, ?)").bind(id, roleOfSeat('A', config.teamSize), me, account.username, JSON.stringify(draft), at, at),
      event(db, id, 'A', 'tutti', 'stanza', 'La partita è pronta: mancano gli altri giocatori.', at)
    ]);
    if (bots) for (const seat of SEATS.slice(1, config.teamSize * 2)) { const draft = cleanDraft(computerDraft(seat, config), config); await db.prepare("INSERT INTO mp_room_seats (room_id, seat, team, role, user_id, name, draft, status, auto, joined_at, updated_at) VALUES (?, ?, ?, ?, NULL, 'Computer', ?, 'attesa', 1, ?, ?)").bind(id, seat, teamOf(seat, config.teamSize), roleOfSeat(seat, config.teamSize), JSON.stringify(draft), at, at).run(); }
    for (const name of [...new Set(Array.isArray(body.invite) ? body.invite : [])].slice(0, 5)) await inviteOne(db, id, me, name, null, at, notify);
    return ok({ room: await opened(env, db, id, me, at) }, 201);
  }
  if (rest[0] === 'join' && method === 'POST') {
    await limit('career-join', 30, 600);
    const code = normCode(body.code), room = code ? await db.prepare("SELECT * FROM mp_rooms WHERE code = ? AND status = 'lobby'").bind(code).first() : ROOM_ID.test(body.room ?? '') ? await roomRow(db, body.room) : null;
    if (!room) fail(404, code || body.room ? 'Nessuna partita aperta con questo codice.' : 'Scrivi il codice della partita.');
    const config = parse(room.config), seats = await seatsOf(db, room.id), invited = await db.prepare("SELECT * FROM mp_room_invites WHERE room_id = ? AND user_id = ? AND status = 'aperto'").bind(room.id, me).first();
    if (seats.some(item => item.user_id === me)) return ok({ room: await opened(env, db, room.id, me, at) });
    if (!code && room.visibility !== 'public' && !invited) fail(404, 'Partita non trovata.');
    if ((await Promise.all(seats.map(item => item.user_id ? isBlocked(db, me, item.user_id) : false))).some(Boolean)) fail(403, 'Non puoi entrare in questa partita.', { code: 'blocked' });
    if (body.preview !== true) await modeRight(db, me, config, true);
    if (room.status === 'running' && invited?.seat) {   // a substitute takes the career as it is
      const taken = await db.prepare("UPDATE mp_room_seats SET user_id = ?, name = ?, auto = 0, status = 'running', revision = revision + 1, last_play_at = ?, updated_at = ? WHERE room_id = ? AND seat = ? AND status IN ('running', 'uscito') AND auto = 1").bind(me, account.username, at, at, room.id, invited.seat).run();
      if (!changed(taken)) fail(409, 'Il posto non è più libero.');
      await turnStmt(db, room.id, invited.seat, at).run();
      await db.batch([db.prepare("UPDATE mp_room_invites SET status = 'accettato' WHERE room_id = ? AND user_id = ?").bind(room.id, me), event(db, room.id, invited.seat, 'tutti', 'sostituzione', `${account.username} entra al posto di chi ha lasciato.`, at)]);
      return ok({ room: await opened(env, db, room.id, me, at) });
    }
    if (room.status !== 'lobby') fail(409, 'La partita è già cominciata.');
    if (stale(room, config)) fail(409, 'Le regole di questa partita non sono più disponibili: aprine una nuova.', { code: 'rules-changed' });
    if (body.preview === true) return ok({ preview: { ...summary(room, seats, me), locked: Boolean(modeOfScenario(config.scenario)) && !(await modesOf(db, me))[modeOfScenario(config.scenario)] } });
    if (await activeIn(db, me) >= LIMITS.open) fail(409, `Hai già ${LIMITS.open} partite aperte.`, { code: 'too-many' });
    const draft = await readyDraft(env, body.draft, config, at);
    const seat = await takeSeat(db, room, config, seats, account, draft, at, Number(body.team) || null, invited?.seat ?? null);
    if (!seat) fail(409, 'I posti sono finiti.', { code: 'full' });
    if (invited) await db.prepare("UPDATE mp_room_invites SET status = 'accettato' WHERE room_id = ? AND user_id = ?").bind(room.id, me).run();
    await tell(seats, me, 'career_found', `career:${room.id}:${seat}`, room.id);
    return ok({ room: await opened(env, db, room.id, me, at) });
  }

  const id = rest[0], act = rest[1] ?? null;
  // ---- who only looks: the public side of a match, never a command ----
  if (act === 'watch' && get) {
    const c = await load(db, id, me, { need: false }); if (!c.config.watch || !['running', 'finished'].includes(c.room.status)) fail(403, 'Questa partita non accetta spettatori.', { code: 'watch' });
    if ((await Promise.all(c.seats.map(item => item.user_id ? isBlocked(db, me, item.user_id) : false))).some(Boolean)) fail(404, 'Partita non trovata.');
    if (!c.mine) { const n = Number((await db.prepare('SELECT COUNT(*) AS n FROM mp_room_watchers WHERE room_id = ? AND seen_at > ? AND user_id <> ?').bind(id, plusMs(at, -90000), me).first())?.n ?? 0); if (n >= LIMITS.watchers) fail(409, 'Ci sono già troppi spettatori: riprova tra poco.'); await db.prepare('INSERT INTO mp_room_watchers (room_id, user_id, seen_at) VALUES (?, ?, ?) ON CONFLICT(room_id, user_id) DO UPDATE SET seen_at = excluded.seen_at').bind(id, me, at).run(); }
    return ok({ room: await view(db, { ...await settle(env, db, c, at), mine: null }, at, { watcher: true }) });
  }
  if (act === 'watch' && method === 'POST') { await db.prepare('DELETE FROM mp_room_watchers WHERE room_id = ? AND user_id = ?').bind(id, me).run(); return ok({ left: true }); }

  let c = await load(db, id, me);
  if (!act && get) { c = await settle(env, db, c, at); await db.prepare('UPDATE mp_room_seats SET seen_at = ? WHERE room_id = ? AND seat = ?').bind(at, id, c.mine.seat).run(); return ok({ room: await view(db, fresh(c, me), at) }); }
  if (act === 'state' && get) {
    c = fresh(await settle(env, db, c, at), me); if (!['running', 'finished'].includes(c.room.status)) fail(409, 'La partita non è ancora cominciata.', { code: 'not-started' });
    const row = await db.prepare('SELECT state FROM mp_room_seats WHERE room_id = ? AND seat = ?').bind(id, c.mine.seat).first(), state = await unpack(row?.state); if (!state) fail(410, 'Questa carriera non è più conservata.');
    delete state.matchBase;
    return ok({ room: await view(db, c, at), save: state, step: c.mine.step, print: c.mine.print, salt: saltOf(id, c.mine.seat, c.config), startedAt: c.room.started_at });
  }
  if (get) fail(404, 'Pagina non trovata.');

  if (act === 'commands') {
    await limit('career-commands', LIMITS.commandsPerMinute, 60);
    const list = Array.isArray(body.commands) ? body.commands.slice(0, 41) : []; if (!list.length || list.length > 40 || list.some(item => typeof item?.name !== 'string')) fail(400, 'Comandi non validi.');
    c = fresh(await settle(env, db, c, at), me);
    if (c.room.status !== 'running' || c.mine.status !== 'running') fail(409, 'La partita è finita: non si può più giocare.', { code: 'over' });
    // the number of the first command says what the browser believes was already done: anything else means an answer lost on the way or another device, and the career of the server is the good one
    if (Number(body.step) !== c.mine.step) fail(409, 'La partita è andata avanti su un altro dispositivo: ti riporto al punto giusto.', { code: 'resync', step: c.mine.step });
    const out = await runSeat(env, db, c, c.mine, list, at);
    if (out.conflict) fail(409, 'La partita è andata avanti su un altro dispositivo: ti riporto al punto giusto.', { code: 'resync' });
    const same = !out.run.weeks && !out.run.usedEvents && body.print === out.run.print && out.run.results.every(item => item.ok);
    if (out.run.weeks) { c = fresh(await settle(env, db, c, at), me); if (c.config.format === 'async') await tell(c.seats.filter(item => item.team !== c.mine.team), me, 'career_week', `career-week:${id}:${c.mine.seat}:${Math.floor(out.week / 13)}`, id); }
    return ok({ step: out.step, print: out.run.print, results: out.run.results, weeks: out.run.weeks, week: out.week, score: out.score, ...(same ? {} : { save: out.run.state }), ...(out.run.weeks ? { room: await view(db, c, at) } : {}) });
  }
  await limit('career-act', 60, 60);
  c = fresh(await settle(env, db, c, at), me);
  const { room, config, seats, mine } = c, rivals = seats.filter(item => item.team !== mine.team), done = async (extra = {}) => { const next = await load(db, id, me); await noteDue(db, next); return ok({ ...extra, room: await view(db, fresh(next, me), at) }); };
  if (act === 'draft') {
    if (room.status !== 'lobby') fail(409, 'La partita è già cominciata.');
    const draft = await readyDraft(env, body.draft, config, at);
    await db.prepare('UPDATE mp_room_seats SET draft = ?, updated_at = ? WHERE room_id = ? AND seat = ?').bind(JSON.stringify(draft), at, id, mine.seat).run(); return done();
  }
  if (act === 'invite') { if (room.status !== 'lobby') fail(409, 'La partita è già cominciata.'); await inviteOne(db, id, me, body.name, null, at, notify); return done(); }
  if (act === 'start') { if (seats.length < config.teamSize * 2 || seats.some(item => !item.ready)) fail(409, 'Mancano ancora dei giocatori.'); if (room.status === 'lobby') await startRoom(env, db, c, at); return done(); }
  if (act === 'leave') {
    if (room.status === 'lobby') {
      if (room.owner_id === me) await db.prepare("UPDATE mp_rooms SET status = 'cancelled', code = NULL, updated_at = ? WHERE id = ? AND status = 'lobby'").bind(at, id).run();
      else await db.batch([db.prepare('DELETE FROM mp_room_seats WHERE room_id = ? AND seat = ? AND user_id = ?').bind(id, mine.seat, me), event(db, id, mine.seat, 'tutti', 'stanza', `${mine.name} lascia la stanza.`, at)]);
      return ok({ left: true });
    }
    if (room.status === 'running') {
      // in a team the career goes on with the staff, and the guide may call a substitute; alone, to leave is to lose
      const team = config.teamSize > 1 && seats.some(item => item.team === mine.team && item.seat !== mine.seat && item.status !== 'uscito' && !item.auto);
      await db.batch([db.prepare(`UPDATE mp_room_seats SET ${team ? 'auto = 1, user_id = NULL' : "status = 'uscito'"}, revision = revision + 1, updated_at = ? WHERE room_id = ? AND seat = ?`).bind(at, id, mine.seat), event(db, id, mine.seat, 'tutti', 'ritiro', team ? `${mine.name} lascia la squadra: la carriera prosegue con lo staff.` : `${mine.name} si ritira.`, at)]);
      await settle(env, db, await load(db, id, null, { need: false }), at);
    }
    return ok({ left: true });
  }
  // a reaction or a ready-made sentence, to everybody in the match: the right to the reaction is asked to the server every time; it changes nothing in the match
  if (act === 'react') {
    if (!['running', 'finished'].includes(room.status)) fail(409, 'Le reazioni si mandano a partita cominciata.');
    const code = String(body.code ?? ''); if (!Object.hasOwn(QUICK_MESSAGES, code)) await assertReaction(db, me, code);
    for (const rival of rivals) if (rival.user_id && await isBlocked(db, me, rival.user_id)) fail(403, 'Non puoi interagire con questo giocatore.', { code: 'blocked' });
    await limit(`career-react:${id}`, 10, 300);
    await event(db, id, mine.seat, 'tutti', 'saluto', code, at).run(); return done();
  }
  if (act === 'reactions') return ok({ reactions: await reactionsOf(db, me) });
  if (act === 'say') {
    if (config.teamSize < 2) fail(409, 'La chat di squadra esiste solo nelle partite a squadre.');
    const text = String(body.text ?? '').trim(), wrong = messageProblem(text); if (wrong) fail(422, wrong); await limit('career-say', 12, 60);
    await event(db, id, mine.seat, `team:${mine.team}`, 'messaggio', text, at).run(); return done();
  }
  if (room.status !== 'running') fail(409, 'La partita non è in corso.');
  if (act === 'pause') {
    const list = parse(mine.pauses) ?? [];
    if (config.format === 'live') {
      if (seats.reduce((n, item) => n + (parse(item.pauses) ?? []).length, 0) >= PAUSE.livePerMatch) fail(409, 'La pausa di questa partita è già stata usata: ce n’è una sola, per tutti.', { code: 'pause-used' });   // one for the match, whoever asks for it
      if (parse(room.clock)?.pausedBy) fail(409, 'Questa settimana ha già avuto la sua pausa: riprova nella prossima.');
      const clock = parse(room.clock), until = plusMs(clock.endsAt, PAUSE.liveSeconds * 1000);
      // the clock, the pause of who asked and the news are one write; two requests in the same moment read the same revision and only one of them passes
      const text = JSON.stringify({ ...clock, endsAt: until, pausedBy: mine.seat }), ours = { sql: 'EXISTS (SELECT 1 FROM mp_rooms WHERE id = ? AND revision = ? AND clock = ?)', args: [id, room.revision + 1, text] };
      const moved = await db.batch([db.prepare("UPDATE mp_rooms SET clock = ?, deadline_at = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND revision = ? AND status = 'running' AND (SELECT COALESCE(SUM(json_array_length(pauses)), 0) FROM mp_room_seats WHERE room_id = ?) < ?").bind(text, [plusMs(room.deadline_at, PAUSE.liveSeconds * 1000), matchLimit(room.started_at)].sort()[0], at, id, room.revision, id, PAUSE.livePerMatch),
        db.prepare(`UPDATE mp_room_seats SET pauses = ? WHERE room_id = ? AND seat = ? AND ${ours.sql}`).bind(JSON.stringify([...list, { from: at, to: until }]), id, mine.seat, ...ours.args), event(db, id, mine.seat, 'tutti', 'pausa', `${mine.name} chiede una pausa: due minuti in più per tutti.`, at, null, ours)]);
      if (!changed(moved[0])) {
        const used = (await seatsOf(db, id)).some(item => (parse(item.pauses) ?? []).length);
        fail(409, used ? 'La pausa di questa partita è già stata usata: ce n’è una sola, per tutti.' : 'La settimana è appena cambiata: riprova.', used ? { code: 'pause-used' } : {});
      }
      return done();
    }
    const from = Date.parse(body.from ?? ''), to = Date.parse(body.to ?? ''), now = Date.parse(at);
    if (!Number.isFinite(from) || !Number.isFinite(to)) fail(422, 'Scegli l’inizio e la fine della pausa.');
    // the number is OF THE MATCH, whoever asks: two in all, from every seat. The day between one and the other is of each player: two players may be away together, and their hours count once (match-rules.js, awayMs)
    const taken = seats.reduce((n, item) => n + (parse(item.pauses) ?? []).length, 0), full = `Le ${PAUSE.perMatch} pause di questa partita sono già state usate: valgono per tutti i giocatori insieme.`;
    if (taken >= PAUSE.perMatch) fail(409, full, { code: 'pause-used' });
    if (from < now + hours(PAUSE.noticeHours) - 60000) fail(422, `La pausa va annunciata almeno ${PAUSE.noticeHours} ore prima.`);
    if (to - from < hours(PAUSE.minHours) || to - from > hours(PAUSE.maxHours)) fail(422, `Una pausa dura da ${PAUSE.minHours} a ${PAUSE.maxHours} ore.`);
    if (from >= Date.parse(room.deadline_at)) fail(422, 'La pausa comincerebbe dopo la fine della partita.');
    if (list.some(item => from < Date.parse(item.to) + hours(PAUSE.gapHours) && to > Date.parse(item.from) - hours(PAUSE.gapHours))) fail(409, 'Fra una tua pausa e l’altra serve almeno un giorno.');
    // the shared end moves by the hours in which somebody is away, each hour once (match-rules.js, matchEnd), and never beyond the sixtieth day; a match begun with the old rule keeps the end it already had
    const all = [...seats.flatMap(item => parse(item.pauses) ?? []), { from: new Date(from).toISOString(), to: new Date(to).toISOString() }], end = [[matchEnd({ startedAt: room.started_at, days: config.days, pauses: all }), room.deadline_at].sort()[1], matchLimit(room.started_at)].sort()[0], added = Math.round((Date.parse(end) - Date.parse(room.deadline_at)) / 3600000);
    // the pause, its news and then the match, all on the revision read above: the first of two requests in the same instant moves it, and the second finds nothing of what it asked for left to write
    const mineNow = JSON.stringify([...list, { from: new Date(from).toISOString(), to: new Date(to).toISOString() }]), written = 'EXISTS (SELECT 1 FROM mp_room_seats WHERE room_id = ? AND seat = ? AND pauses = ?)';
    const [moved] = await db.batch([
      db.prepare("UPDATE mp_room_seats SET pauses = ? WHERE room_id = ? AND seat = ? AND EXISTS (SELECT 1 FROM mp_rooms WHERE id = ? AND revision = ? AND status = 'running') AND (SELECT COALESCE(SUM(json_array_length(pauses)), 0) FROM mp_room_seats WHERE room_id = ?) < ?").bind(mineNow, id, mine.seat, id, room.revision, id, PAUSE.perMatch),
      event(db, id, mine.seat, 'tutti', 'pausa', added > 0 ? `${mine.name} annuncia un’assenza: la scadenza si sposta di ${added} ore per tutti.` : `${mine.name} annuncia un’assenza: la fine della partita non cambia, il suo turno sì.`, at, null, { sql: `EXISTS (SELECT 1 FROM mp_rooms WHERE id = ? AND revision = ?) AND ${written}`, args: [id, room.revision, id, mine.seat, mineNow] }),
      db.prepare(`UPDATE mp_rooms SET deadline_at = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND revision = ? AND ${written}`).bind(end, at, id, room.revision, id, mine.seat, mineNow)
    ]);
    if (!changed(moved)) { const now2 = (await seatsOf(db, id)).reduce((n, item) => n + (parse(item.pauses) ?? []).length, 0) >= PAUSE.perMatch; fail(409, now2 ? full : 'La partita è appena cambiata: riprova.', now2 ? { code: 'pause-used' } : {}); }
    await tell(seats, me, 'career_pause', `career-pause:${id}:${mine.seat}:${list.length}`, id);
    return done();
  }
  if (act === 'substitute') {
    if (config.teamSize < 2) fail(409, 'Le sostituzioni esistono solo nelle partite a squadre.');
    if (mine.role !== 'guida') fail(403, 'Solo la guida della squadra può chiedere una sostituzione.');
    const target = seats.find(item => item.seat === body.seat && item.team === mine.team && item.seat !== mine.seat); if (!target) fail(404, 'Scegli un compagno di squadra.');
    const paused = (parse(target.pauses) ?? []).some(item => at >= item.from && at <= item.to);
    if (!target.auto) { if (paused) fail(409, 'Il compagno è in pausa annunciata: il suo posto è protetto.'); if (Date.parse(at) - Date.parse(target.last_play_at ?? room.started_at) < hours(48)) fail(409, 'Si può sostituire solo chi non gioca da almeno 48 ore.'); await db.batch([db.prepare('UPDATE mp_room_seats SET auto = 1, user_id = NULL, revision = revision + 1, updated_at = ? WHERE room_id = ? AND seat = ?').bind(at, id, target.seat), event(db, id, target.seat, 'tutti', 'sostituzione', `${target.name} è assente: la sua carriera passa allo staff.`, at)]); }
    if (body.name) await inviteOne(db, id, me, body.name, target.seat, at, notify);
    return done();
  }
  const to = rivals.find(item => item.seat === body.to) ?? (rivals.length === 1 ? rivals[0] : null);
  const capitalOf = async seat => (await unpack((await db.prepare('SELECT state FROM mp_room_seats WHERE room_id = ? AND seat = ?').bind(id, seat).first())?.state))?.game?.resources?.politicalCapital ?? 0;
  if (act === 'pact') {
    const pact = PACTS[body.kind]; if (!pact || !to) fail(422, 'Scegli un accordo e un avversario.');
    const terms = pactTerms(pact.id, body.terms ?? {}, [mine.seat, to.seat]); if (terms.error) fail(422, terms.error);
    const open = ((await db.prepare("SELECT * FROM mp_room_deals WHERE room_id = ? AND status IN ('proposto', 'attivo')").bind(id).all()).results ?? []).filter(row => !pactOver(row, mine.week) && !(row.status === 'proposto' && Date.parse(at) - Date.parse(row.updated_at) > hours(PACT_LIMITS.answerHours)));
    if (open.filter(row => row.from_seat === mine.seat && row.status === 'proposto').length >= PACT_LIMITS.open) fail(409, 'Hai già troppe proposte in attesa.');
    if (open.some(row => row.kind === pact.id && [row.from_seat, row.to_seat].includes(mine.seat) && [row.from_seat, row.to_seat].includes(to.seat))) fail(409, 'C’è già un accordo di questo tipo fra voi.');
    const saved = { ...terms, turn: to.seat, round: 1, log: [{ seat: mine.seat, at, ...terms }] };
    await db.batch([db.prepare("INSERT INTO mp_room_deals (id, room_id, kind, from_seat, to_seat, status, week, terms, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'proposto', ?, ?, ?, ?)").bind(hex(8), id, pact.id, mine.seat, to.seat, mine.week, JSON.stringify(saved), at, at), event(db, id, mine.seat, `seat:${to.seat}`, 'accordo', `${mine.name} propone: ${pact.label.toLowerCase()}; ${termsText(terms, seats)}.`, at)]);
    await tell([to], me, 'career_talk', `career-pact:${id}:${at}`, id); return done();
  }
  if (act === 'answer') {
    const deal = await db.prepare("SELECT * FROM mp_room_deals WHERE id = ? AND room_id = ?").bind(String(body.id ?? ''), id).first(); if (!deal || ![deal.from_seat, deal.to_seat].includes(mine.seat)) fail(404, 'Proposta non trovata.');
    const pact = PACTS[deal.kind], other = seats.find(item => item.seat === (deal.from_seat === mine.seat ? deal.to_seat : deal.from_seat)), terms = termsOf(deal);
    if (body.answer === 'rompi') {
      if (pactOver(deal, mine.week)) fail(409, 'L’accordo è già concluso.');
      const r = await db.prepare("UPDATE mp_room_deals SET status = 'rotto', updated_at = ? WHERE id = ? AND status = 'attivo'").bind(at, deal.id).run(); if (!changed(r)) fail(409, 'L’accordo non è più in corso.');
      await db.batch([effect(db, id, mine.seat, { stats: { reputation: PACT_LIMITS.breakReputation * (terms.guarantee ? 2 : 1) }, title: `Accordo rotto: ${pact.label.toLowerCase()}`, tone: 'bad' }, at), event(db, id, mine.seat, 'tutti', 'accordo', `${mine.name} rompe l’accordo con ${other.name}.`, at)]); return done();
    }
    if (deal.status !== 'proposto') fail(409, 'Questa proposta è già chiusa.');
    if (body.answer === 'ritira' && terms.turn !== mine.seat) {
      const r = await db.prepare("UPDATE mp_room_deals SET status = 'ritirato', updated_at = ? WHERE id = ? AND status = 'proposto'").bind(at, deal.id).run(); if (!changed(r)) fail(409, 'Questa proposta è già chiusa.');
      await event(db, id, mine.seat, `seat:${other.seat}`, 'accordo', `${mine.name} ritira la proposta.`, at).run(); return done();
    }
    if (terms.turn !== mine.seat) fail(409, 'Tocca all’altro rispondere.');
    if (Date.parse(at) - Date.parse(deal.updated_at) > hours(PACT_LIMITS.answerHours)) { await db.prepare("UPDATE mp_room_deals SET status = 'scaduto', updated_at = ? WHERE id = ?").bind(at, deal.id).run(); fail(409, 'La proposta è scaduta.'); }
    // the terms read are the terms answered: the row is written only if nobody changed it in the meantime
    const write = (status, week, next) => db.prepare("UPDATE mp_room_deals SET status = ?, week = ?, terms = ?, updated_at = ? WHERE id = ? AND status = 'proposto' AND terms = ?").bind(status, week, JSON.stringify(next), at, deal.id, deal.terms).run();
    if (body.answer === 'controproposta') {
      if (terms.round >= PACT_LIMITS.rounds) fail(409, 'Avete già discusso a lungo: accetta o rifiuta.');
      const next = pactTerms(deal.kind, body.terms ?? {}, [deal.from_seat, deal.to_seat]); if (next.error) fail(422, next.error);
      if (['weeks', 'capital', 'pays', 'guarantee'].every(key => next[key] === terms[key])) fail(422, 'Cambia almeno una condizione.');
      if (!changed(await write('proposto', deal.week, { ...next, turn: other.seat, round: terms.round + 1, log: [...terms.log, { seat: mine.seat, at, ...next }].slice(-PACT_LIMITS.rounds) }))) fail(409, 'La proposta è appena cambiata: rileggila.');
      await event(db, id, mine.seat, `seat:${other.seat}`, 'accordo', `${mine.name} risponde con altre condizioni: ${termsText(next, seats)}.`, at).run(); await tell([other], me, 'career_talk', `career-counter:${deal.id}:${terms.round}`, id); return done();
    }
    const yes = body.answer === 'accetta'; if (!yes && body.answer !== 'rifiuta') fail(422, 'Risposta non riconosciuta.');
    if (yes && body.round !== undefined && Number(body.round) !== terms.round) fail(409, 'La proposta è appena cambiata: rileggila.');
    if (yes && terms.capital && await capitalOf(terms.pays) < terms.capital) fail(409, terms.pays === mine.seat ? `Servono ${terms.capital} punti di capitale politico.` : 'L’altro non ha più il capitale politico promesso.');
    if (!changed(await write(yes ? 'attivo' : 'rifiutato', mine.week, { ...terms, turn: null }))) fail(409, 'Questa proposta è già chiusa.');
    const share = seat => terms.capital ? { capital: seat === terms.pays ? -terms.capital : terms.capital } : {};
    if (yes) await db.batch([...[mine.seat, other.seat].map(seat => effect(db, id, seat, { ...share(seat), stats: pact.stats, title: `Accordo con l’avversario: ${pact.label.toLowerCase()}`, tone: 'good' }, at)), event(db, id, mine.seat, 'tutti', 'accordo', `${mine.name} e ${other.name}: ${pact.label.toLowerCase()}.`, at)]);
    else await event(db, id, mine.seat, `seat:${other.seat}`, 'accordo', `${mine.name} rifiuta la proposta.`, at).run();
    await tell([other], me, 'career_talk', `career-answer:${deal.id}`, id); return done();
  }
  if (act === 'jab') {
    const jab = JABS[body.kind]; if (!jab || !to) fail(422, 'Scegli un’azione e un avversario.');
    const last = await db.prepare("SELECT payload FROM mp_room_events WHERE room_id = ? AND seat = ? AND kind = 'attacco' ORDER BY id DESC LIMIT 1").bind(id, mine.seat).first(); if (last && mine.week - (parse(last.payload)?.week ?? -99) < JAB_GAP_WEEKS) fail(409, `Puoi farlo una volta ogni ${JAB_GAP_WEEKS} settimane di gioco.`);
    const state = await unpack((await db.prepare('SELECT state FROM mp_room_seats WHERE room_id = ? AND seat = ?').bind(id, mine.seat).first()).state); if ((state?.game?.resources?.politicalCapital ?? 0) < jab.capital) fail(409, `Servono ${jab.capital} punti di capitale politico.`);
    const a = parse(mine.card), b = parse(to.card), pact = await db.prepare("SELECT * FROM mp_room_deals WHERE room_id = ?1 AND kind = 'non-aggressione' AND status = 'attivo' AND ((from_seat = ?2 AND to_seat = ?3) OR (from_seat = ?3 AND to_seat = ?2))").bind(id, mine.seat, to.seat).first(), held = pact && !pactOver(pact, mine.week), price = held ? PACT_LIMITS.breakReputation * (termsOf(pact).guarantee ? 2 : 1) : 0;
    const gap = jab.id === 'sfida' ? Math.max(-1, Math.min(1, (scoreOf(a, config).total - scoreOf(b, config).total) / 150)) : Math.max(-1, Math.min(1, (a.stats.reputation - b.stats.reputation) / 40)), good = gap >= -0.2, hit = Math.round((0.6 + Math.max(0, gap) * 0.9) * 100) / 100;
    await db.batch([
      effect(db, id, mine.seat, { capital: -jab.capital, stats: { ...(good ? { notoriety: 0.8, popularity: 0.3 } : { reputation: -0.8 }), ...(held ? { reputation: price } : {}) }, title: good ? `${jab.label}: il messaggio passa` : `${jab.label}: ti si ritorce contro`, detail: held ? 'Hai rotto il patto di non aggressione.' : null, tone: good && !held ? 'good' : 'bad' }, at),
      effect(db, id, to.seat, good ? { stats: { popularity: -hit, reputation: -hit / 2 }, title: `${mine.name} ti attacca in pubblico`, tone: 'bad' } : { stats: { reputation: 0.5 }, title: `${mine.name} ti attacca, ma senza argomenti`, tone: 'good' }, at),
      ...(held ? [db.prepare("UPDATE mp_room_deals SET status = 'rotto', updated_at = ? WHERE id = ?").bind(at, pact.id)] : []), event(db, id, mine.seat, 'tutti', 'attacco', `${mine.name} contro ${to.name}: ${jab.label.toLowerCase()}.`, at, { week: mine.week })
    ]);
    return done();
  }
  if (act === 'debate') {
    const { DEBATE_TOPICS, choiceOf } = await import('./src/data/match-debate.js');
    if (body.id) {
      let row = await db.prepare('SELECT * FROM mp_room_debates WHERE id = ? AND room_id = ?').bind(String(body.id), id).first(); if (!row || ![row.a_seat, row.b_seat].includes(mine.seat)) fail(404, 'Dibattito non trovato.');
      if (row.status === 'proposto') {
        if (row.b_seat !== mine.seat) fail(409, 'Aspetta la risposta dell’avversario.');
        const yes = body.accept === true; if (yes && config.debateTime) await moreTime(db, room, config, at);
        if (yes && config.format === 'live' && !liveAnswerMs(at, parse(room.clock)?.endsAt ?? at)) { await db.prepare("UPDATE mp_room_debates SET status = 'scaduto', updated_at = ? WHERE id = ? AND status = 'proposto'").bind(at, row.id).run(); fail(409, 'In questa settimana non resta abbastanza tempo per il confronto: proponilo all’inizio della prossima.', { code: 'late' }); }
        await db.prepare("UPDATE mp_room_debates SET status = ?, due_at = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND status = 'proposto'").bind(yes ? 'aperto' : 'rifiutato', yes ? debateDue(room, config, at) : null, at, row.id).run();
        await event(db, id, mine.seat, 'tutti', 'dibattito', yes ? `${mine.name} accetta il confronto pubblico.` : `${mine.name} rifiuta il confronto pubblico.`, at).run(); if (!yes) await effect(db, id, mine.seat, { stats: { reputation: -0.4 }, title: 'Hai rifiutato un confronto pubblico', tone: 'bad' }, at).run();
        return done();
      }
      if (row.status !== 'aperto') fail(409, 'Il dibattito è finito.');
      if (Number(body.phase) !== row.phase) fail(409, 'La fase è già passata.', { code: 'phase' });
      if (!choiceOf(row.phase, body.choice)) fail(422, 'Scegli una risposta.');
      for (let tries = 0; tries < 3; tries++) {
        const state = parse(row.state); if (state.answers?.[mine.seat]) break;
        const w = await db.prepare('UPDATE mp_room_debates SET state = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND revision = ? AND phase = ?').bind(JSON.stringify({ ...state, answers: { ...(state.answers ?? {}), [mine.seat]: body.choice } }), at, row.id, row.revision, row.phase).run();
        row = await db.prepare('SELECT * FROM mp_room_debates WHERE id = ?').bind(row.id).first(); if (changed(w)) break;
        if (row.phase !== Number(body.phase)) fail(409, 'La fase è già passata.', { code: 'phase' });
      }
      await stepDebate(db, c, row, at); return done();
    }
    if (!to || !DEBATE_TOPICS.some(item => item.id === body.topic)) fail(422, 'Scegli il tema del confronto.');
    const past = (await db.prepare('SELECT * FROM mp_room_debates WHERE room_id = ? ORDER BY created_at DESC').bind(id).all()).results ?? [];
    if (past.some(row => ['proposto', 'aperto'].includes(row.status))) fail(409, 'C’è già un confronto aperto.');
    const held = past.filter(row => row.status === 'concluso'); if (held.length >= DEBATE.perMatch) fail(409, `Al massimo ${DEBATE.perMatch} confronti per partita.`);
    if (held.some(row => (parse(row.state)?.week ?? -99) > mine.week - (config.format === 'live' ? 3 : DEBATE.gapWeeks) && row.a_seat === mine.seat)) fail(409, 'È presto per un altro confronto.');
    if (config.format === 'live' && (config.debateTime ? parse(room.clock)?.closing || plusMs(at, (DEBATE.askSeconds + 2) * 1000) > (parse(room.clock)?.endsAt ?? at) : !liveAnswerMs(plusMs(at, DEBATE.askSeconds * 1000), parse(room.clock)?.endsAt ?? at))) fail(409, 'In questa settimana non resta abbastanza tempo per il confronto: proponilo all’inizio della prossima.', { code: 'late' });
    await db.batch([db.prepare("INSERT INTO mp_room_debates (id, room_id, topic, a_seat, b_seat, status, phase, state, due_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'proposto', 0, ?, ?, ?, ?)").bind(hex(8), id, body.topic, mine.seat, to.seat, JSON.stringify({ week: mine.week, answers: {}, rounds: [] }), plusMs(at, config.format === 'live' ? DEBATE.askSeconds * 1000 : hours(DEBATE.answerHours)), at, at), event(db, id, mine.seat, 'tutti', 'dibattito', `${mine.name} sfida ${to.name} a un confronto pubblico.`, at)]);
    await tell([to], me, 'career_talk', `career-debate:${id}:${at}`, id); return done();
  }
  fail(404, 'Pagina non trovata.');
}
const fresh = (c, userId) => ({ ...c, mine: c.seats.find(item => item.user_id === userId) ?? null });
async function opened(env, db, id, userId, at) {
  let c = await load(db, id, userId);
  if (complete(c)) { await noteDue(db, c); await startRoom(env, db, c, at); c = await load(db, id, userId); }
  await noteDue(db, c);
  return view(db, c, at);
}
// The people of the computer: training matches only (never ranked), with careers entrusted to the staff.
const COMPUTER = [['Marta', 'Ferri', 'donna', 'Lombardia', 'Bergamo', '016024', '016'], ['Paolo', 'Rinaldi', 'uomo', 'Toscana', 'Siena', '052032', '052'], ['Irene', 'Conti', 'donna', 'Lombardia', 'Bergamo', '016024', '016'], ['Luca', 'Sarti', 'uomo', 'Toscana', 'Siena', '052032', '052'], ['Nadia', 'Greco', 'donna', 'Lombardia', 'Bergamo', '016024', '016']];
const COMPUTER_PARTIES = ['party-registro-p1-2015-29-ir', 'party-registro-p1-2014-04-ir', 'party-registro-p1-2022-63-ir'];
function computerDraft(seat, config) {
  const [firstName, lastName, gender, region, municipality, municipalityCode, provinceCode] = COMPUTER[SEATS.indexOf(seat) - 1];
  return { firstName, lastName, gender, region, municipality, municipalityCode, provinceCode, provinceName: municipality, provinceType: 'Provincia', birthDate: '1979-03-12', previousProfession: 'Insegnante', ...(config.v >= 2 ? { partyMode: 'existing', partyId: COMPUTER_PARTIES[(SEATS.indexOf(seat) - 1) % COMPUTER_PARTIES.length] } : { partyMode: 'independent' }), policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 }, initialLevel: config.start };
}
async function takeSeat(db, room, config, seats, account, draft, at, team, only = null) {
  for (const seat of SEATS.slice(0, config.teamSize * 2)) {
    if ((only && seat !== only) || seats.some(item => item.seat === seat) || (team && teamOf(seat, config.teamSize) !== team)) continue;
    const r = await db.prepare("INSERT OR IGNORE INTO mp_room_seats (room_id, seat, team, role, user_id, name, draft, status, joined_at, updated_at) SELECT ?, ?, ?, ?, ?, ?, ?, 'attesa', ?, ? WHERE EXISTS (SELECT 1 FROM mp_rooms WHERE id = ? AND status = 'lobby') AND NOT EXISTS (SELECT 1 FROM mp_room_seats WHERE room_id = ? AND user_id = ?)").bind(room.id, seat, teamOf(seat, config.teamSize), roleOfSeat(seat, config.teamSize), account.id, account.username, JSON.stringify(draft), at, at, room.id, room.id, account.id).run();
    if (changed(r)) { await event(db, room.id, seat, 'tutti', 'stanza', `${account.username} entra nella partita.`, at).run(); return seat; }
  }
  return null;
}
async function inviteOne(db, roomId, from, name, seat, at, notify) {
  const user = await userByName(db, String(name ?? '').trim()); if (!user || user.id === from) fail(404, 'Giocatore non trovato.');
  if (await isBlocked(db, from, user.id)) fail(403, 'Non puoi invitare questo giocatore.', { code: 'blocked' });
  await db.prepare("INSERT INTO mp_room_invites (room_id, user_id, from_user, seat, status, created_at) VALUES (?, ?, ?, ?, 'aperto', ?) ON CONFLICT(room_id, user_id) DO UPDATE SET status = 'aperto', seat = excluded.seat, created_at = excluded.created_at").bind(roomId, user.id, from, seat, at).run();
  await notify?.(user.id, 'career_invite', `career-invite:${roomId}:${user.id}`, `multiplayer:career:${roomId}`).catch(() => null);
}
