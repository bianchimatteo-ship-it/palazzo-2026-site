// POLITICANDO 2026 — MULTIPLAYER: the search for an opponent that does not need the game to stay open. A search of an asynchronous match is a stored REQUEST (mp_searches) with its own id, mode, length, settings, the
// party of the player, his preferences, when it was made and when it ends; it lives on the server until
//   · an opponent with the same rules is found (`matched`: the match is created together with the closing of BOTH requests, in one transaction, so that one request can never give two matches),
//   · the player cancels it (`cancelled`), or replaces it with another one,
//   · the longest wait HE chose is over (`expired`, SEARCH.days, shown before and during the search),
//   · its rules are no longer valid (`invalid`: `reason` says why).
// A closed request stays for a while with its settings, so that the player reads what happened at his next visit (the notice in the inbox and in the Home) and tries again without filling anything in.
// The native notification is not sent from here: worker-push.js reads these rows and uses the outbox every other notice uses (one message for each request, whatever the number of devices or of sweeps).
// A LIVE match needs two people in front of the screen: its search still lives only while the page is open (a heartbeat every few seconds, half an hour at most).
export const SEARCH_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS mp_searches (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, key TEXT NOT NULL, config TEXT NOT NULL, setup TEXT NOT NULL, prefs TEXT NOT NULL, live INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL, reason TEXT, match_id TEXT, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, refreshed_at TEXT NOT NULL, updated_at TEXT NOT NULL, seen_at TEXT)",
  "CREATE UNIQUE INDEX IF NOT EXISTS mp_searches_open ON mp_searches (user_id) WHERE status = 'searching'",
  "CREATE INDEX IF NOT EXISTS mp_searches_key ON mp_searches (key, status, created_at)",
  'CREATE INDEX IF NOT EXISTS mp_searches_user ON mp_searches (user_id, status, updated_at)'
];
export const SEARCH = Object.freeze({ days: Object.freeze([1, 3, 7, 14]), defaultDays: 7, liveFreshSeconds: 90, liveMaxMinutes: 30, keepDays: 30, waits: Object.freeze([15, 45, 90, 180]) });
const parse = text => { try { return JSON.parse(text); } catch { return null; } };
const plusS = (iso, seconds) => new Date(Date.parse(iso) + seconds * 1000).toISOString();
const between = (a, b) => (Date.parse(a) - Date.parse(b)) / 1000;
const changed = result => Number(result?.meta?.changes ?? 0);
// Two requests are for the same match when every rule is the same (the length, the clock and the game included).
export const searchKey = config => [config.scenario, config.objective, config.mode, config.weeks, config.turnHours, config.timeout, config.reform ?? '', config.game ?? '', config.format ?? '', config.asyncHours ?? '', config.liveSeconds ?? ''].join('|');
const ALIVE = "status = 'searching' AND expires_at > ?1 AND (live = 0 OR refreshed_at >= ?2)";
const aliveArgs = at => [at, plusS(at, -SEARCH.liveFreshSeconds)];
export const searchingCount = async (db, at) => Number((await db.prepare(`SELECT COUNT(*) AS n FROM mp_searches WHERE ${ALIVE}`).bind(...aliveArgs(at)).first())?.n ?? 0);

// What the player may read of his own request (never the internal key, never anything of who else is searching).
const publicSearch = (row, at) => ({ id: row.id, status: row.status, reason: row.reason ?? null, match: row.match_id ?? null, config: parse(row.config), prefs: parse(row.prefs) ?? {}, live: Boolean(row.live), since: row.created_at, until: row.expires_at, closed: row.status === 'searching' ? null : row.updated_at, waited: Math.max(0, Math.round(between(at, row.created_at))) });

// ---------- the end of the requests ----------
export async function sweepSearches(db, at, { newMatchConfig, pairing = null } = {}) {
  const out = { expired: 0, invalid: 0, matched: 0, purged: 0 };
  out.expired = changed(await db.prepare("UPDATE mp_searches SET status = 'expired', reason = CASE WHEN live = 1 THEN 'pagina-chiusa' ELSE 'tempo' END, updated_at = ?1 WHERE status = 'searching' AND (expires_at <= ?1 OR (live = 1 AND refreshed_at < ?2))").bind(at, plusS(at, -SEARCH.liveFreshSeconds * 4)).run());
  // a request whose rules the game no longer offers cannot find anybody: closed with its reason, never left waiting in silence
  if (newMatchConfig) for (const row of (await db.prepare("SELECT id, config FROM mp_searches WHERE status = 'searching' LIMIT 200").all()).results ?? []) {
    if (newMatchConfig(parse(row.config) ?? {}).ok) continue;
    out.invalid += changed(await db.prepare("UPDATE mp_searches SET status = 'invalid', reason = 'regole-cambiate', updated_at = ? WHERE id = ? AND status = 'searching'").bind(at, row.id).run());
  }
  // two requests that could not meet when they were made (a full list of matches, a block since removed) meet now
  if (pairing) for (const row of (await db.prepare("SELECT s.id FROM mp_searches s WHERE s.status = 'searching' AND s.live = 0 AND EXISTS (SELECT 1 FROM mp_searches o WHERE o.key = s.key AND o.id <> s.id AND o.status = 'searching') ORDER BY s.created_at LIMIT 60").all()).results ?? []) if (await pairSearch(db, row.id, at, pairing)) out.matched++;
  out.purged = changed(await db.prepare("DELETE FROM mp_searches WHERE status <> 'searching' AND updated_at < ?").bind(plusS(at, -86400 * SEARCH.keepDays)).run());
  return out;
}

// ---------- the meeting of two requests ----------
// The oldest compatible request first. The transaction creates the match only if BOTH requests are still open, and everything else of it depends on that match: when two people answer the same request in the same
// moment one of the two transactions finds it closed, creates nothing, and its request looks for somebody else.
export async function pairSearch(db, id, at, { isBlocked, partiesClash, activeCount, maxActive, nameOf, randomHex }, { only = null } = {}) {
  const mine = await db.prepare("SELECT * FROM mp_searches WHERE id = ? AND status = 'searching'").bind(id).first(); if (!mine) return null;
  if (await activeCount(db, mine.user_id) >= maxActive) return null;
  const config = parse(mine.config), myParty = parse(mine.setup)?.party;
  const others = (await db.prepare(`SELECT * FROM mp_searches WHERE ${ALIVE} AND key = ?3 AND user_id <> ?4 ORDER BY created_at LIMIT 20`).bind(...aliveArgs(at), mine.key, mine.user_id).all()).results ?? [];
  for (const rival of others) {
    if (only && rival.id !== only) continue;   // the search the player chose in the lobby
    if (await isBlocked(db, mine.user_id, rival.user_id)) continue;
    const party = parse(rival.setup)?.party; if (config.game !== 'corsa' && party && myParty && partiesClash(myParty, party)) continue;
    if (await activeCount(db, rival.user_id) >= maxActive) continue;   // he has no room now: his request waits
    const [first, second] = rival.created_at <= mine.created_at ? [rival, mine] : [mine, rival], matchId = randomHex(8);
    const names = { [first.id]: await nameOf(db, first.user_id), [second.id]: await nameOf(db, second.user_id) };
    const seat = (row, letter) => db.prepare("INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, start_confirmed, joined_at, last_seen_at) SELECT ?, ?, s.user_id, 'human', ?, s.setup, 0, ?, ? FROM mp_searches s WHERE s.id = ? AND s.match_id = ?").bind(matchId, letter, names[row.id] ?? 'Giocatore', at, at, row.id, matchId);
    const done = await db.batch([
      db.prepare("INSERT INTO mp_matches (id, owner_id, mode, status, visibility, config, seed, week, revision, created_at, updated_at) SELECT ?, ?, 'human', 'ready', 'private', ?, ?, 1, 1, ?, ? WHERE (SELECT COUNT(*) FROM mp_searches WHERE id IN (?, ?) AND status = 'searching') = 2").bind(matchId, first.user_id, mine.config, randomHex(16), at, at, first.id, second.id),
      db.prepare("UPDATE mp_searches SET status = 'matched', match_id = ?, updated_at = ? WHERE id IN (?, ?) AND status = 'searching' AND EXISTS (SELECT 1 FROM mp_matches WHERE id = ?)").bind(matchId, at, first.id, second.id, matchId),
      seat(first, 'A'), seat(second, 'B'),
      db.prepare("INSERT INTO mp_events (match_id, week, seat, kind, text, payload, at) SELECT ?, 1, NULL, 'abbinamento', 'Avversario trovato: confermate le regole per cominciare.', NULL, ? WHERE EXISTS (SELECT 1 FROM mp_matches WHERE id = ?)").bind(matchId, at, matchId)
    ]);
    if (changed(done[0])) return { id: matchId, opponent: names[rival.id] };
    if (!(await db.prepare("SELECT 1 AS yes FROM mp_searches WHERE id = ? AND status = 'searching'").bind(id).first())) { const closed = await db.prepare('SELECT match_id FROM mp_searches WHERE id = ?').bind(id).first(); return closed?.match_id ? { id: closed.match_id, opponent: null } : null; }
  }
  return null;
}

// ---------- the lobby ----------
// WHO IS LOOKING FOR A MATCH NOW: the same open requests the pairing reads (no second queue), as a list. Of each one the others read the public name (never the login, the e-mail or an id of the account), the rules and since when; who hides
// his presence is «Giocatore riservato», without a portrait. A live request is listed only while its page is open. Blocked in either direction: neither sees the other.
export async function lobbyList(db, userId, at, { game = '', blockedAmong, settingsOfMany, nameOf, limit = 30 }) {
  const rows = ((await db.prepare(`SELECT * FROM mp_searches WHERE ${ALIVE} AND user_id <> ?3 ORDER BY live DESC, created_at LIMIT 120`).bind(...aliveArgs(at), userId).all()).results ?? []).map(row => ({ row, config: parse(row.config) ?? {} })).filter(item => item.config.game && (!game || item.config.game === game));
  const ids = rows.map(item => item.row.user_id), [blocked, settings] = await Promise.all([blockedAmong(db, userId, ids), settingsOfMany(db, ids)]), out = [];
  for (const { row, config } of rows) {
    if (blocked.has(row.user_id)) continue; if (out.length >= limit) break;
    const hidden = settings.get(row.user_id)?.presence === 'nobody';
    out.push({ id: row.id, name: hidden ? null : await nameOf(db, row.user_id) ?? null, config: { game: config.game, format: config.format, weeks: config.weeks, asyncHours: config.asyncHours, liveSeconds: config.liveSeconds, turnHours: config.turnHours, endless: config.endless, ranked: config.rules?.ranked !== false }, live: Boolean(row.live), since: row.created_at, until: row.expires_at });
  }
  return out;
}

// ---------- the routes ----------
// What is waiting to be read: the last requests that ended by themselves, and the match found while the player was away (until he opens it).
export async function searchNotices(db, userId) {
  const rows = (await db.prepare("SELECT s.*, m.status AS match_status FROM mp_searches s LEFT JOIN mp_matches m ON m.id = s.match_id WHERE s.user_id = ? AND s.status IN ('matched', 'expired', 'invalid') AND s.seen_at IS NULL ORDER BY s.updated_at DESC LIMIT 5").bind(userId).all()).results ?? [];
  return rows.filter(row => row.status !== 'matched' || ['ready', 'abandoned'].includes(row.match_status)).map(row => ({ id: row.id, kind: row.status === 'matched' ? (row.match_status === 'abandoned' ? 'match-expired' : 'found') : row.status, reason: row.reason ?? null, match: row.match_id ?? null, config: parse(row.config), at: row.updated_at }));
}
export async function searchRoutes({ path, method, account, db, body, url, at, clock, helpers }) {
  const { ok, fail, limit, newMatchConfig, normalizePlayer, activeCount, maxActive, onlineCount, pairing } = helpers, get = method === 'GET';
  const open = () => db.prepare("SELECT * FROM mp_searches WHERE user_id = ? AND status = 'searching'").bind(account.id).first();
  const crowd = async () => ({ online: await onlineCount(db, at), searching: await searchingCount(db, at) });
  const presence = () => db.prepare("INSERT INTO mp_presence (user_id, state, match_id, seen_at) VALUES (?, 'online', NULL, ?) ON CONFLICT(user_id) DO UPDATE SET seen_at = excluded.seen_at").bind(account.id, at).run();
  const answer = async (row, code = 200, missed = null) => {
    const compatible = Number((await db.prepare(`SELECT COUNT(*) AS n FROM mp_searches WHERE ${ALIVE} AND key = ?3 AND user_id <> ?4`).bind(...aliveArgs(at), row.key, account.id).first())?.n ?? 0);
    return ok({ state: 'searching', ...(missed ? { missed: true } : {}), ...publicSearch(row, at), persistent: !row.live, compatible, waits: SEARCH.waits, days: SEARCH.days, ...await crowd() }, code);
  };
  // the request and the immediate attempt to meet somebody (`only`: the search picked in the lobby)
  const start = async (config, player, prefs, only = null) => {
    const key = searchKey(config), live = config.format === 'live', same = await open();
    // the same request sent twice (a double click, a second device) is the request that already exists; a different one replaces it
    if (same && same.key === key && same.setup === JSON.stringify(player)) { const met = await pairSearch(db, same.id, at, pairing, { only }); return met ? ok({ state: 'matched', id: met.id, opponent: met.opponent }) : answer(await open() ?? same, 200, only); }
    if (await activeCount(db, account.id) >= maxActive) fail(409, `Hai già ${maxActive} partite aperte: concludine una prima.`, { code: 'too-many' });
    const days = SEARCH.days.includes(Number(prefs.days)) ? Number(prefs.days) : SEARCH.defaultDays, id = helpers.randomHex(10);
    const until = live ? plusS(at, SEARCH.liveMaxMinutes * 60) : plusS(at, days * 86400);
    const wait = SEARCH.waits.includes(Number(prefs.wait)) ? Number(prefs.wait) : SEARCH.waits[1];
    await db.batch([
      db.prepare("UPDATE mp_searches SET status = 'cancelled', reason = 'sostituita', updated_at = ?, seen_at = ? WHERE user_id = ? AND status = 'searching'").bind(at, at, account.id),
      db.prepare("INSERT OR IGNORE INTO mp_searches (id, user_id, key, config, setup, prefs, live, status, created_at, expires_at, refreshed_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'searching', ?, ?, ?, ?)").bind(id, account.id, key, JSON.stringify(config), JSON.stringify(player), JSON.stringify({ days: live ? null : days, wait }), live ? 1 : 0, at, until, at, at)
    ]);
    await presence();
    const met = await pairSearch(db, id, at, pairing, { only }) ?? (only ? await pairSearch(db, id, at, pairing) : null); if (met) return ok({ state: 'matched', id: met.id, opponent: met.opponent }, 201);
    return answer(await open() ?? await db.prepare('SELECT * FROM mp_searches WHERE id = ?').bind(id).first(), 201, only);
  };
  if (path === '/api/mp/lobby' && get) {
    const game = String(url?.searchParams.get('game') ?? ''), row = await open(), alive = row && row.expires_at > at ? row : null;
    if (alive?.live) { await db.prepare("UPDATE mp_searches SET refreshed_at = ? WHERE id = ? AND status = 'searching'").bind(at, alive.id).run(); await presence(); }   // the lobby is a page of the search too: a live request stays alive while it is open
    if (alive) { const met = await pairSearch(db, alive.id, at, pairing); if (met) return ok({ state: 'matched', id: met.id, request: alive.id, searches: [], mine: null, ...await crowd() }); }
    const notices = await searchNotices(db, account.id), found = notices.find(item => item.kind === 'found');
    return ok({ state: alive ? 'searching' : found ? 'matched' : 'idle', id: found && !alive ? found.match : null, mine: alive ? { ...publicSearch(alive, at), persistent: !alive.live } : null, searches: await lobbyList(db, account.id, at, { ...helpers.lobby, game }), rooms: await helpers.openRooms?.(game) ?? [], notices, at, ...await crowd() });
  }
  // the search of somebody else, picked in the lobby: its rules, my character. When it is gone in the same moment the player is told so and his own request with the same rules stays open: nothing is filled in twice.
  if (path === '/api/mp/lobby/join' && method === 'POST') {
    await limit(db, account.id, 'queue', 20, 3600, clock);
    const target = await db.prepare(`SELECT * FROM mp_searches WHERE ${ALIVE} AND id = ?3`).bind(...aliveArgs(at), String(body.id ?? '')).first();
    if (!target || target.user_id !== account.id && await pairing.isBlocked(db, account.id, target.user_id)) fail(409, 'Questa ricerca si è appena chiusa: scegline un’altra o creane una tua.', { code: 'gone' });
    if (target.user_id === account.id) fail(422, 'Questa ricerca è la tua.', { code: 'own' });
    const cfg = newMatchConfig(parse(target.config) ?? {}); if (!cfg.ok) fail(422, 'Le regole di quella partita non sono più disponibili.', { code: 'rules-changed' });
    if (body.preview) return ok({ preview: { id: target.id, config: { ...cfg.config, rules: { rewards: false, ranked: !cfg.config.endless } }, live: Boolean(target.live), until: target.expires_at } });
    const me = normalizePlayer(body.player, account.username, { second: Boolean(cfg.config.v) }); if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
    if (cfg.config.game !== 'corsa' && me.player.party && parse(target.setup)?.party && pairing.partiesClash(me.player.party, parse(target.setup).party)) fail(422, 'Chi cerca ha già scelto questo partito: scegline un altro.', { code: 'party-taken' });
    return start({ ...cfg.config, rules: { rewards: false, ranked: !cfg.config.endless } }, me.player, body.prefs ?? {}, target.id);
  }
  if (path === '/api/mp/queue' && get) {
    let row = await open();
    if (row && (row.expires_at <= at)) { await sweepSearches(db, at); row = null; }
    if (row) {
      await db.prepare("UPDATE mp_searches SET refreshed_at = ? WHERE id = ? AND status = 'searching'").bind(at, row.id).run(); await presence();
      const met = await pairSearch(db, row.id, at, pairing); if (met) return ok({ state: 'matched', id: met.id, request: row.id });
      return answer(row);
    }
    // no open request: the last one that ended and was not read yet, with its settings
    const notices = await searchNotices(db, account.id), found = notices.find(item => item.kind === 'found');
    if (found) return ok({ state: 'matched', id: found.match, request: found.id, notices });
    return ok({ state: notices[0]?.kind === 'expired' ? 'expired' : 'idle', request: notices[0]?.id ?? null, notices, days: SEARCH.days, ...await crowd() });
  }
  if (path === '/api/mp/queue' && method === 'DELETE') {
    const row = await open(); if (!row) return ok({ state: 'idle', cancelled: false });
    const done = changed(await db.prepare("UPDATE mp_searches SET status = 'cancelled', reason = 'annullata', updated_at = ?, seen_at = ? WHERE id = ? AND status = 'searching'").bind(at, at, row.id).run());
    if (!done) { const now = await db.prepare('SELECT status, match_id FROM mp_searches WHERE id = ?').bind(row.id).first(); if (now?.match_id) return ok({ state: 'matched', id: now.match_id, cancelled: false }); }   // somebody arrived in the same moment
    return ok({ state: 'idle', cancelled: Boolean(done), request: row.id, config: parse(row.config), prefs: parse(row.prefs) ?? {} });
  }
  if (path === '/api/mp/queue' && method === 'POST') {
    await limit(db, account.id, 'queue', 20, 3600, clock);
    const cfg = newMatchConfig(body.config); if (!cfg.ok) fail(422, cfg.errors[0], { errors: cfg.errors });
    const me = normalizePlayer(body.player, account.username, { second: Boolean(cfg.config.v) }); if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
    // the ranking compares matches with an end: a match without a length is played for itself
    return start({ ...cfg.config, rules: { rewards: false, ranked: !cfg.config.endless } }, me.player, body.prefs ?? {});
  }
  // again, with the settings of a request that ended (by itself or because it was cancelled)
  if (path === '/api/mp/queue/retry' && method === 'POST') {
    await limit(db, account.id, 'queue', 20, 3600, clock);
    const row = await db.prepare("SELECT * FROM mp_searches WHERE id = ? AND user_id = ? AND status <> 'searching'").bind(String(body.id ?? ''), account.id).first();
    if (!row) fail(404, 'Ricerca non trovata: impostala di nuovo.', { code: 'not-found' });
    const cfg = newMatchConfig(parse(row.config) ?? {}); if (!cfg.ok) fail(422, 'Le regole di quella partita non sono più disponibili: scegline di nuove.', { code: 'rules-changed' });
    const me = normalizePlayer(parse(row.setup), account.username, { second: Boolean(cfg.config.v) }); if (!me.ok) fail(422, me.errors[0], { errors: me.errors });
    await db.prepare('UPDATE mp_searches SET seen_at = ? WHERE id = ?').bind(at, row.id).run();
    return start({ ...cfg.config, rules: { rewards: false, ranked: !cfg.config.endless } }, me.player, parse(row.prefs) ?? {});
  }
  if (path === '/api/mp/queue/seen' && method === 'POST') {
    await db.prepare("UPDATE mp_searches SET seen_at = ?1 WHERE user_id = ?2 AND status <> 'searching' AND seen_at IS NULL AND (?3 = '' OR id = ?3 OR match_id = ?3)").bind(at, account.id, String(body.id ?? '')).run();
    return ok({ notices: await searchNotices(db, account.id) });
  }
  return null;
}
