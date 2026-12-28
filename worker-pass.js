// THE POLITICANDO PASS on the Worker. The season, the prizes, the missions and the numbers are in src/data/pass-season.js; what is earned goes where everything else goes: vouchers in the Reward Center (worker-rewards.js),
// cosmetics in cosmetic_grants, chests in reward_chests (worker-chests.js), days of Ad-Free in adfree_grants. Off unless PASS_ENABLED is "1".
//   GET  /api/account/pass            the season, the XP and where it came from, the levels, the missions, the rights, the bonus after level 30
//   POST /api/account/pass/claim      { track: 'free' | 'premium' | 'bonus', level } or { all: true }
//   POST /api/account/pass/test       { kind } simulates a purchase; only with PASS_TEST_PURCHASES "1" (never in production): no store product, no price exists
// Every XP is a row with its own id (PRIMARY KEY account + season + event): a reload, an import, a retry, a second device write the same row again and nothing is added.
//   play:<day>            one row a day, from the valid time the Worker itself has booked (reward_time), never lowered
//   m:<scope>:<mission>   a mission, once; v:<completion>  a completed video, three a day; t:<achievement>:<tier>; e:<lineage>:<kind>:<n>  the n-th victory, majority, law, term of ONE career, whatever the copies of it
// ONE SAVE COUNTS ONCE. The missions add up, so an id for each XP row is not enough for them: whatever moves them on (a save, the minutes played) goes through advancePass(), one batch (a transaction of D1) that either applies EVERYTHING
// of that step (its line in pass_save_events, XP of the results, missions, their prizes) or nothing. Two locks: the line of the ladder (account + season + life of the career + step, and account + season + revision of the save, both UNIQUE) says
// up to where that life was already counted; the row «_rev» of the missions changes at every step, and a request that read an older one starts again from what is there now. The same revision twice, a retry after a lost answer, an old copy
// after a new one, two devices together: nothing is added. A save whose step was lost on the way is caught up by the next one, which counts from the last line written.
// RESIDUAL RISK: careers are played on the device; the Worker reads the copy it holds. The caps (a day, a season, a kind) bound what an edited save could gain, and nothing here touches ratings, matchmaking or the Multiplayer.
import { SEASON_ONE, seasonNumberAt } from './src/data/season-clock.js';
import { configOf, conditionFor, dailyMissions, bonusOf, LEVELS, levelOf, passSeasonId, rewardAt, roadOf, roleFamily, SEASON, seasonGoals, seasonNow, weeklyMissions } from './src/data/pass-season.js';
import { METRICS } from './src/data/achievements.js';
import { grantStatement, issueStatements, romeDayOf } from './worker-rewards.js';
import { chestStatement, passChestsDue } from './worker-chests.js';

export const PASS_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS pass_xp_events (user_id TEXT NOT NULL, season_id TEXT NOT NULL, event_id TEXT NOT NULL, source TEXT NOT NULL, xp INTEGER NOT NULL, day TEXT NOT NULL, career_id TEXT, at TEXT NOT NULL, PRIMARY KEY (user_id, season_id, event_id))',
  'CREATE TABLE IF NOT EXISTS pass_missions (user_id TEXT NOT NULL, season_id TEXT NOT NULL, mission_key TEXT NOT NULL, base TEXT, progress INTEGER NOT NULL DEFAULT 0, completed_at TEXT, xp INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, season_id, mission_key))',
  'CREATE TABLE IF NOT EXISTS pass_claims (user_id TEXT NOT NULL, season_id TEXT NOT NULL, track TEXT NOT NULL, level INTEGER NOT NULL, claimed_at TEXT NOT NULL, auto INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, season_id, track, level))',
  'CREATE TABLE IF NOT EXISTS pass_rights (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, season_id TEXT, source TEXT NOT NULL, state TEXT NOT NULL, starts_at INTEGER, ends_at INTEGER, level_cap INTEGER, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS pass_rights_user ON pass_rights (user_id)',
  'CREATE TABLE IF NOT EXISTS adfree_grants (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, days INTEGER NOT NULL, source TEXT NOT NULL, state TEXT NOT NULL, starts_at INTEGER, ends_at INTEGER, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS adfree_grants_user ON adfree_grants (user_id)',
  'CREATE TABLE IF NOT EXISTS pass_save_events (user_id TEXT NOT NULL, season_id TEXT NOT NULL, lineage TEXT NOT NULL, step INTEGER NOT NULL, save_ref TEXT NOT NULL, metrics TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (user_id, season_id, lineage, step))',
  'CREATE UNIQUE INDEX IF NOT EXISTS pass_save_events_ref ON pass_save_events (user_id, season_id, save_ref)'
];
export const PASS_TABLES = ['pass_xp_events', 'pass_missions', 'pass_claims', 'pass_rights', 'adfree_grants', 'pass_save_events'];
export const passEnabled = env => env?.PASS_ENABLED === '1';
const DAY = 86_400_000;
// The dates are those of src/data/season-clock.js. PASS_STARTS_AT moves them only for rehearsals: with no public address (the local checks) or on a host named «test». Anywhere else it is ignored: no variable can contradict the calendar.
const rehearsal = env => { if (!env?.PUBLIC_BASE_URL) return true; try { return /(^|[.-])test([.-]|$)/.test(new URL(env.PUBLIC_BASE_URL).hostname); } catch { return false; } };
export const currentSeason = (env, now = Date.now()) => seasonNow(now, Number.isFinite(Date.parse(env?.PASS_STARTS_AT)) && rehearsal(env) ? { startsAt: env.PASS_STARTS_AT } : {});
const all = async statement => (await statement.all()).results ?? [];
const iso = now => new Date(now).toISOString();

// ---------- XP ----------
// `cap` of a source for the season: what does not fit is not given (the last event gives what is left). One statement: two requests at the same moment cannot pass the cap together.
const SUM = "COALESCE((SELECT SUM(xp) FROM pass_xp_events WHERE user_id = ? AND season_id = ? AND source = ?), 0)";
const xpStatement = (db, userId, season, { id, source, xp, careerId = null, cap = null, now }, guard = { sql: '1 = 1', params: [] }) => (cap === null
  ? db.prepare(`INSERT OR IGNORE INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, career_id, at) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE ${guard.sql}`).bind(userId, season.id, id, source, xp, romeDayOf(now), careerId, iso(now), ...guard.params)
  : db.prepare(`INSERT OR IGNORE INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, career_id, at) SELECT ?, ?, ?, ?, MIN(?, ? - ${SUM}), ?, ?, ? WHERE ${SUM} < ? AND ${guard.sql}`).bind(userId, season.id, id, source, xp, cap, userId, season.id, source, romeDayOf(now), careerId, iso(now), userId, season.id, source, cap, ...guard.params));
const addXp = async (db, userId, season, item) => (item.xp > 0 && (await xpStatement(db, userId, season, item).run())?.meta?.changes > 0 ? item.xp : 0);
export const xpOf = async (db, userId, seasonId) => Number((await db.prepare('SELECT COALESCE(SUM(xp), 0) AS xp FROM pass_xp_events WHERE user_id = ? AND season_id = ?').bind(userId, seasonId).first())?.xp ?? 0);

// ---------- missions ----------
// What is open now: the three of the day, the five of the week, the four of the season and, to recover, the OLDEST past week that still has something to give (one at a time: a late start never counts the same action nine times).
async function openMissions(db, userId, season, cfg, now) {
  const rows = new Map((await all(db.prepare('SELECT mission_key AS key, base, progress, completed_at AS at, xp FROM pass_missions WHERE user_id = ? AND season_id = ?').bind(userId, season.id))).map(row => [row.key, row]));
  const weeks = Array.from({ length: season.week + 1 }, (_, week) => ({ week, list: weeklyMissions(season.id, week) }));
  const paid = list => list.filter(item => rows.get(item.key)?.xp > 0).length;
  const recover = weeks.slice(0, -1).find(item => paid(item.list) < cfg.weeklyMax) ?? null;
  return { rows, daily: dailyMissions(season.id, romeDayOf(now)), weeks, week: weeks.at(-1), recover, goals: seasonGoals() };
}
// What `deltas` would change in the missions, worked out on the rows that were read: progress in thousandths, the missions completed, the prizes still to be given in their day or week. Nothing is written here.
function missionSteps(open, cfg, deltas, family) {
  const groups = [[open.daily, cfg.daily, cfg.dailyMax], [open.week.list, cfg.weekly, cfg.weeklyMax], ...(open.recover ? [[open.recover.list, cfg.weekly, cfg.weeklyMax]] : []), [open.goals, cfg.goal, open.goals.length]];
  const now = new Map([...open.rows].map(([key, row]) => [key, { progress: Number(row.progress), done: Boolean(row.at), xp: Number(row.xp) }])), touched = new Map();
  let weekly = 0;
  const advance = (list, xp, max, gains) => {
    for (const mission of list) {
      const row = now.get(mission.key) ?? { progress: 0, done: false, xp: 0 }; if (row.done) continue;
      const cond = conditionFor(mission, family), gained = Math.round((gains[cond.metric] ?? 0) / cond.need * 1000); if (gained <= 0) continue;
      const progress = Math.min(1000, row.progress + gained), done = progress >= 995;   // (three thirds are 999: a thousandth is forgiven)
      const pays = done && list.filter(item => now.get(item.key)?.xp > 0).length < max;   // the prize of the mission, as long as its day or week still has prizes to give
      now.set(mission.key, { progress: done ? 1000 : progress, done, xp: pays ? xp : 0 }); touched.set(mission.key, mission); if (done && mission.kind === 'settimanale') weekly++;
    }
  };
  for (const [list, xp, max] of groups) advance(list, xp, max, deltas);
  if (weekly) advance(open.goals, cfg.goal, open.goals.length, { missions: weekly });
  return [...touched].map(([key, mission]) => ({ mission, key, ...now.get(key) }));
}
// The one door that moves the missions on. `plan()` reads what is there now and says what to count ({ deltas, statements: guard => [...] }) or null when there is nothing left to count; it is asked again when another request got there first.
const guardOf = (userId, seasonId, nonce) => ({ sql: "EXISTS (SELECT 1 FROM pass_missions WHERE user_id = ? AND season_id = ? AND mission_key = '_rev' AND base = ?)", params: [userId, seasonId, nonce] });
async function advancePass(db, userId, season, cfg, family, now, plan) {
  for (let attempt = 0; attempt < 25; attempt++) {
    const open = await openMissions(db, userId, season, cfg, now), rev = open.rows.get('_rev')?.base ?? null, wanted = await plan(open); if (!wanted) return false;
    const at = iso(now), nonce = crypto.randomUUID(), guard = guardOf(userId, season.id, nonce), statements = [
      db.prepare("INSERT INTO pass_missions (user_id, season_id, mission_key, base, updated_at) VALUES (?, ?, '_rev', ?, ?) ON CONFLICT(user_id, season_id, mission_key) DO UPDATE SET base = excluded.base, updated_at = excluded.updated_at WHERE pass_missions.base = ?").bind(userId, season.id, nonce, at, rev),
      ...wanted.statements(guard)];
    for (const { mission, key, progress, done, xp } of season.state === 'in-corso' ? missionSteps(open, cfg, wanted.deltas, family) : []) {
      statements.push(db.prepare(`INSERT INTO pass_missions (user_id, season_id, mission_key, progress, completed_at, xp, updated_at) SELECT ?, ?, ?, ?, ?, ?, ? WHERE ${guard.sql} ON CONFLICT(user_id, season_id, mission_key) DO UPDATE SET progress = excluded.progress, completed_at = excluded.completed_at, xp = excluded.xp, updated_at = excluded.updated_at`).bind(userId, season.id, key, progress, done ? at : null, xp, at, ...guard.params));
      if (xp > 0) statements.push(db.prepare(`INSERT OR IGNORE INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, career_id, at) SELECT ?, ?, ?, ?, ?, ?, NULL, ? WHERE ${guard.sql}`).bind(userId, season.id, `m:${mission.scope}:${mission.id}`, mission.kind, xp, romeDayOf(now), at, ...guard.params));
    }
    const [first] = await db.batch(statements); if (first?.meta?.changes > 0) return true;
  }
  throw new Error('pass-busy');   // nothing was written: the next save counts from the last step
}

// ---------- the time of play ----------
const spansInside = (text, from, to) => { try { return JSON.parse(text ?? '[]').reduce((sum, [start, end]) => sum + Math.max(0, Math.min(end, to) - Math.max(start, from)), 0); } catch { return 0; } };
// The Worker already books the valid time in the foreground, tab by tab, for the daily prize (reward_time «d:<day>»): the XP of a day follow that number and can only grow.
export async function syncPlay(db, userId, season, cfg, family, now) {
  if (season.state === 'futura') return;
  const from = `d:${romeDayOf(Date.parse(season.startsAt))}`, to = `d:${romeDayOf(Math.min(now, Date.parse(season.endsAt) - 1))}`;
  const opens = Date.parse(season.startsAt), closes = Date.parse(season.endsAt);
  const days = await all(db.prepare("SELECT scope, total_ms AS ms, spans FROM reward_time WHERE user_id = ? AND scope >= ? AND scope <= ? AND scope LIKE 'd:%'").bind(userId, from, to));
  let minutes = 0;
  for (const day of days) {
    // the season opens and closes at 23:59, not at midnight: of its first and of its last day only the minutes inside it count (the row keeps the single spans of the last thirty days)
    const inside = day.scope === from || day.scope === `d:${romeDayOf(closes)}` ? spansInside(day.spans, opens, closes) : Number(day.ms);
    const played = Math.floor(inside / 60_000), xp = Math.min(cfg.playCapDay, Math.floor(played / cfg.minutesPerXp)); minutes += Math.min(played, 240);
    if (xp > 0) await db.prepare("INSERT INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, career_id, at) VALUES (?, ?, ?, 'gioco', ?, ?, NULL, ?) ON CONFLICT(user_id, season_id, event_id) DO UPDATE SET xp = excluded.xp, at = excluded.at WHERE excluded.xp > pass_xp_events.xp").bind(userId, season.id, `play:${day.scope.slice(2)}`, xp, day.scope.slice(2), iso(now)).run();
  }
  // the minutes not yet counted for the missions: the row remembers how many were, and it moves on together with the missions they advance
  await advancePass(db, userId, season, cfg, family, now, open => {
    const before = Number(open.rows.get('_minuti')?.base ?? 0); if (minutes <= before) return null;
    return { deltas: { minutes: minutes - before }, statements: guard => [db.prepare(`INSERT INTO pass_missions (user_id, season_id, mission_key, base, updated_at) SELECT ?, ?, '_minuti', ?, ? WHERE ${guard.sql} ON CONFLICT(user_id, season_id, mission_key) DO UPDATE SET base = excluded.base, updated_at = excluded.updated_at`).bind(userId, season.id, String(minutes), iso(now), ...guard.params)] };
  });
}

// ---------- what a career has really done ----------
// Called after a career was saved online with what the save proves NOW and what the account already had for that career and all its copies (worker-rewards.js): only the difference counts. A career seen for the first time and already
// under way (an import, a restored copy) is the starting point, never a gain.
const EVENTS = Object.freeze([['winsLocal', 'winLocal'], ['winsMid', 'winMid'], ['winsNational', 'winNational'], ['majorities', 'majority'], ['approved', 'law'], ['terms', 'term']]);
// `out.saveRef` («slot:revision») is the stable name of the save; the line it writes keeps how far that life of the career was counted, whatever copy it came from.
const count = value => (Number.isFinite(Number(value)) ? Number(value) : 0);
export async function passAfterSave(env, db, userId, out, now = Date.now()) {
  if (!passEnabled(env) || !out || out.lab || !out.deltas) return;
  const season = currentSeason(env, now), cfg = configOf(env.PASS_CONFIG);
  if (season.state !== 'in-corso') return;
  const lineage = out.lineageKey, reached = Object.fromEntries(METRICS.map(key => [key, count(out.known?.[key]) + count(out.deltas[key])])), ref = out.saveRef ?? `${lineage}:${METRICS.map(key => reached[key]).join('.')}`;
  await advancePass(db, userId, season, cfg, roleFamily(out.facts), now, async () => {
    const last = await db.prepare('SELECT step, metrics FROM pass_save_events WHERE user_id = ? AND season_id = ? AND lineage = ? ORDER BY step DESC LIMIT 1').bind(userId, season.id, lineage).first();
    if (await db.prepare('SELECT 1 AS yes FROM pass_save_events WHERE user_id = ? AND season_id = ? AND save_ref = ?').bind(userId, season.id, ref).first()) return null;   // this very revision was counted
    const base = last ? JSON.parse(last.metrics) : out.known, deltas = Object.fromEntries(METRICS.map(key => [key, Math.max(0, reached[key] - count(base?.[key]))])), step = Number(last?.step ?? 0) + 1;
    if (last && !Object.values(deltas).some(value => value > 0)) return null;
    const top = Object.fromEntries(METRICS.map(key => [key, Math.max(reached[key], count(base?.[key]))])), results = [];
    for (const [metric, kind] of EVENTS) for (let n = count(base?.[metric]) + 1; n <= count(base?.[metric]) + Math.min(deltas[metric], 20); n++) results.push({ id: `e:${lineage}:${kind}:${n}`, source: 'risultati', xp: cfg.events[kind], careerId: out.facts.careerId, cap: cfg.eventsMax, now });
    return { deltas, statements: guard => [
      db.prepare(`INSERT INTO pass_save_events (user_id, season_id, lineage, step, save_ref, metrics, at) SELECT ?, ?, ?, ?, ?, ?, ? WHERE ${guard.sql}`).bind(userId, season.id, lineage, step, ref, JSON.stringify(top), iso(now), ...guard.params),
      ...results.filter(item => item.xp > 0).map(item => xpStatement(db, userId, season, item, guard)),
      db.prepare(`DELETE FROM pass_save_events WHERE user_id = ? AND season_id = ? AND lineage = ? AND step < ? AND ${guard.sql}`).bind(userId, season.id, lineage, step - 200, ...guard.params)] };
  });
}
// A completed video for XP: the completion was booked by the caller (once, whatever it was for); three a day (XP.videoMaxDay), by the day of Rome.
export async function videoXp(env, db, userId, adId, now = Date.now()) {
  const season = currentSeason(env, now), cfg = configOf(env.PASS_CONFIG);
  if (!passEnabled(env) || season.state !== 'in-corso') return { ok: false, code: 'season' };
  const day = romeDayOf(now);
  const out = await db.prepare("INSERT OR IGNORE INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, career_id, at) SELECT ?, ?, ?, 'video', ?, ?, NULL, ? WHERE (SELECT COUNT(*) FROM pass_xp_events WHERE user_id = ? AND season_id = ? AND source = 'video' AND day = ?) < ?")
    .bind(userId, season.id, `v:${adId}`, cfg.video, day, iso(now), userId, season.id, day, cfg.videoMaxDay).run();
  return out?.meta?.changes > 0 ? { ok: true, xp: cfg.video } : { ok: false, code: 'xp-limit' };
}
export const videosLeft = async (db, userId, season, cfg, now) => Math.max(0, cfg.videoMaxDay - Number((await db.prepare("SELECT COUNT(*) AS n FROM pass_xp_events WHERE user_id = ? AND season_id = ? AND source = 'video' AND day = ?").bind(userId, season.id, romeDayOf(now)).first())?.n ?? 0));
// The new tiers of the achievements unlocked during the season (the ones recognised from old careers bring no XP).
async function syncTiers(db, userId, season, cfg, now) {
  for (const row of await all(db.prepare('SELECT achievement_id AS id, tier FROM achievements WHERE user_id = ? AND retro = 0 AND unlocked_at >= ? AND unlocked_at < ? ORDER BY unlocked_at').bind(userId, season.startsAt, season.endsAt))) await addXp(db, userId, season, { id: `t:${row.id}:${row.tier}`, source: 'traguardi', xp: cfg.tier, cap: cfg.tierMax, now });
}

// ---------- the rights ----------
// A single purchase covers its season, whenever it was made. A subscription covers while it is valid: once it ends, the levels reached until then stay open and no other opens.
async function rightsOf(db, userId, season, cfg, now) {
  const rows = await all(db.prepare("SELECT id, kind, season_id AS seasonId, state, starts_at AS startsAt, ends_at AS endsAt, level_cap AS cap FROM pass_rights WHERE user_id = ? AND state = 'attivo'").bind(userId));
  const single = rows.find(row => row.kind !== 'abbonamento' && row.seasonId === season.id) ?? null, subs = rows.filter(row => row.kind === 'abbonamento');
  const start = Date.parse(season.startsAt), end = Date.parse(season.endsAt), live = subs.find(row => row.startsAt <= now && row.endsAt > now && now < end) ?? null;
  let cap = single ? LEVELS : 0;
  if (!single) for (const row of subs) {
    if (row.startsAt >= end || row.endsAt <= start) continue;
    if (row.endsAt >= Math.min(now, end) || row === live) { cap = LEVELS; continue; }
    const then = await db.prepare('SELECT COALESCE(SUM(xp), 0) AS xp FROM pass_xp_events WHERE user_id = ? AND season_id = ? AND at <= ?').bind(userId, season.id, iso(row.endsAt)).first();
    cap = Math.max(cap, levelOf(Number(then?.xp ?? 0), cfg), Number(row.cap ?? 0));
  }
  return { active: Boolean(single || live), kind: single?.kind ?? (live ? 'abbonamento' : subs.length ? 'scaduto' : null), endsAt: single ? season.endsAt : live ? iso(live.endsAt) : null, cap, live };
}
export const hasPremium = async (env, db, userId, now = Date.now()) => passEnabled(env) && (await rightsOf(db, userId, currentSeason(env, now), configOf(env.PASS_CONFIG), now)).active;
// Writes a right that was paid for. The ONE door for whoever verifies a purchase (a store, once a product exists; today only the simulation of TEST). `ref` is the id of the transaction: the same purchase twice is one right.
// ---------- the Pass bought in a store ----------
// One verified purchase = the right to ONE season: the one running when it was paid (the first one, if paid before it opened). A second payment for a season already held goes to the first season after it that is still free and has its prizes.
// The same purchase twice writes nothing; a refund closes only the right that purchase gave. `ref` is the hash of the purchase.
// The season a payment made at `at` goes to: the one running then or, if already held, the first one after it that is free; only among the seasons whose prizes exist. null: there is none, nothing is sold.
export async function passTarget(db, userId, at) {
  for (let number = Math.max(1, seasonNumberAt(at)); roadOf(number); number++) if (!await db.prepare("SELECT 1 AS yes FROM pass_rights WHERE user_id = ? AND season_id = ? AND kind <> 'abbonamento' AND state = 'attivo'").bind(userId, passSeasonId(number)).first()) return number;
  return null;
}
export async function applyPassPurchase(db, userId, ref, { entitled, canceled = false, purchasedAt = null }, now = Date.now()) {
  const id = `stagione:negozio:${ref}`, read = () => db.prepare('SELECT season_id AS seasonId, state, user_id AS userId FROM pass_rights WHERE id = ?').bind(id).first();
  let row = await read();
  if (row && row.userId !== userId) return null;
  if (canceled) { if (row) await db.prepare("UPDATE pass_rights SET state = 'rimborsato', updated_at = ? WHERE id = ?").bind(iso(now), id).run(); }
  else if (entitled && !row) {
    const number = await passTarget(db, userId, purchasedAt ?? now);
    if (number) await passRightStatement(db, userId, passSeasonId(number), { id, kind: 'stagione', source: 'negozio' }, now).run();
  }
  row = await read();
  return row ? { seasonId: row.seasonId, state: row.state } : null;
}
// The right to the whole season, once: written only if the account has no right to this season yet (never paid twice). For the batch of what gives it.
export const passRightStatement = (db, userId, seasonId, { id, kind, source }, now, when = null) => db.prepare(`INSERT OR IGNORE INTO pass_rights (id, user_id, kind, season_id, source, state, starts_at, ends_at, level_cap, created_at, updated_at) SELECT ?, ?, ?, ?, ?, 'attivo', ?, NULL, NULL, ?, ? WHERE NOT EXISTS (SELECT 1 FROM pass_rights WHERE user_id = ? AND season_id = ? AND state = 'attivo' AND kind <> 'abbonamento')${when ? ` AND ${when.sql}` : ''}`)
  .bind(id, userId, kind, seasonId, source, now, iso(now), iso(now), userId, seasonId, ...(when?.params ?? []));
export const seasonPassOwned = async (env, db, userId, now = Date.now()) => { const season = currentSeason(env, now); return { season, owned: (await rightsOf(db, userId, season, configOf(env.PASS_CONFIG), now)).active }; };
export async function grantPass(env, db, userId, { kind, ref, endsAt = null, source = 'test' }, now = Date.now()) {
  const season = currentSeason(env, now), cfg = configOf(env.PASS_CONFIG), at = iso(now), id = `${kind}:${ref}`;
  if (!['stagione', 'abbonamento', 'bundle'].includes(kind) || !/^[\w:.-]{4,100}$/.test(String(ref ?? ''))) return { ok: false, code: 'invalid' };
  if (season.state !== 'in-corso') return { ok: false, code: season.state === 'futura' ? 'season-soon' : 'season' };   // nothing of a season is sold before it opens or after it closed
  if (!roadOf(season.number)) return { ok: false, code: 'season-undefined' };
  if (await db.prepare('SELECT 1 AS yes FROM pass_rights WHERE id = ?').bind(id).first()) return { ok: true, repeated: true };
  if (kind === 'abbonamento') { await db.prepare("INSERT OR IGNORE INTO pass_rights (id, user_id, kind, season_id, source, state, starts_at, ends_at, level_cap, created_at, updated_at) VALUES (?, ?, 'abbonamento', NULL, ?, 'attivo', ?, ?, NULL, ?, ?)").bind(id, userId, source, now, endsAt ?? now + SEASON_ONE.days * DAY, at, at).run(); return { ok: true }; }
  if ((await rightsOf(db, userId, season, cfg, now)).active) return { ok: false, code: 'owned' };   // never paid twice
  const statements = [passRightStatement(db, userId, season.id, { id, kind, source }, now)];
  if (kind === 'bundle') statements.push(adFreeStatement(db, userId, `bundle:${ref}`, 30, 'bundle', at, { sql: 'EXISTS (SELECT 1 FROM pass_rights WHERE id = ?)', params: [id] }));
  const [written] = await db.batch(statements);
  return written?.meta?.changes > 0 ? { ok: true } : { ok: false, code: 'owned' };
}
// Ended or refunded by whoever sold it: what was claimed stays, nothing else opens.
export const endPassRight = (db, kind, ref, state, now = Date.now()) => (state === 'scaduto' ? db.prepare("UPDATE pass_rights SET ends_at = MIN(COALESCE(ends_at, ?), ?), updated_at = ? WHERE id = ? AND kind = 'abbonamento'").bind(now, now, iso(now), `${kind}:${ref}`) : db.prepare("UPDATE pass_rights SET state = 'rimborsato', updated_at = ? WHERE id = ?").bind(iso(now), `${kind}:${ref}`)).run();

// ---------- the days of Ad-Free ----------
// Days given by the Pass wait in line: they start when no other Ad-Free is running (a subscription, or days started before), so that none is lost. Read by worker-billing.js together with the subscriptions.
export const adFreeStatement = (db, userId, id, days, source, at, when = null) => db.prepare(`INSERT OR IGNORE INTO adfree_grants (id, user_id, days, source, state, starts_at, ends_at, created_at, updated_at) SELECT ?, ?, ?, ?, 'in-coda', NULL, NULL, ?, ? WHERE ${when?.sql ?? '1 = 1'}`).bind(`${userId}:${id}`, userId, days, source, at, at, ...(when?.params ?? []));
export async function adFreeDays(db, userId, subscribed, now = Date.now()) {
  const rows = await all(db.prepare("SELECT id, days, state, starts_at AS startsAt, ends_at AS endsAt FROM adfree_grants WHERE user_id = ? AND state IN ('in-coda', 'attivo') ORDER BY created_at, id").bind(userId));
  if (!rows.length) return null;
  let live = rows.find(row => row.state === 'attivo' && row.endsAt > now) ?? null;
  const next = rows.find(row => row.state === 'in-coda');
  if (!live && !subscribed && next) {
    const started = await db.prepare("UPDATE adfree_grants SET state = 'attivo', starts_at = ?, ends_at = ?, updated_at = ? WHERE id = ? AND state = 'in-coda' AND NOT EXISTS (SELECT 1 FROM adfree_grants WHERE user_id = ? AND state = 'attivo' AND ends_at > ?)").bind(now, now + next.days * DAY, iso(now), next.id, userId, now).run();
    if (started?.meta?.changes > 0) { live = { ...next, state: 'attivo', startsAt: now, endsAt: now + next.days * DAY }; next.state = 'attivo'; }
  }
  return { active: Boolean(live), expiresAt: live?.endsAt ?? null, queuedDays: rows.filter(row => row.state === 'in-coda').reduce((sum, row) => sum + row.days, 0) };
}

// ---------- claims ----------
async function claimed(db, userId, seasonId) { const out = { free: new Set(), premium: new Set(), bonus: new Set() }; for (const row of await all(db.prepare('SELECT track, level FROM pass_claims WHERE user_id = ? AND season_id = ?').bind(userId, seasonId))) out[row.track]?.add(row.level); return out; }
async function claimStatements(db, userId, season, cfg, track, level, now) {
  const at = iso(now), reward = track === 'bonus' ? { voucher: cfg.bonus } : rewardAt(track, level, season.number), when = { sql: 'EXISTS (SELECT 1 FROM pass_claims WHERE user_id = ? AND season_id = ? AND track = ? AND level = ?)', params: [userId, season.id, track, level] };
  const out = [db.prepare('INSERT OR IGNORE INTO pass_claims (user_id, season_id, track, level, claimed_at, auto) VALUES (?, ?, ?, ?, ?, 0)').bind(userId, season.id, track, level, at)];
  for (const item of reward.items ?? []) out.push(grantStatement(db, userId, item, 'pass', season.id, at));
  if (reward.voucher) out.push(...(await issueStatements(db, userId, track === 'bonus' ? { source: 'bonus', sourceId: season.id, seasonId: season.id, cycle: level, payload: { options: [{ ...reward.voucher }] } } : { source: 'pass', sourceId: `${track}:${level}`, seasonId: season.id, payload: { options: [{ ...reward.voucher }] } }, { at, when })).statements);
  if (reward.chest) out.push(await chestStatement(db, userId, { kind: reward.chest, edition: reward.edition ?? null, source: 'pass', sourceId: `${track}:${level}`, seasonId: season.id }, { at, when }));
  if (reward.adFreeDays) out.push(adFreeStatement(db, userId, `pass:${season.id}:${track}:${level}`, reward.adFreeDays, 'pass', at));
  return out;
}
// What can be claimed now, in order. The bonus opens only after every prize of level 30 this player can have was claimed.
function claimables({ xp, cfg, rights, done, road }) {
  const level = levelOf(xp, cfg), out = [];
  if (!road) return { list: out, level, bonus: { ...bonusOf(xp, done.bonus.size, cfg), open: false } };   // the prizes of this season are not decided yet
  for (const reward of road.free) if (reward.level <= level && !done.free.has(reward.level)) out.push(['free', reward.level]);
  for (const reward of road.premium) if (reward.level <= Math.min(level, rights.cap) && !done.premium.has(reward.level)) out.push(['premium', reward.level]);
  const open = level >= LEVELS && done.free.has(LEVELS) && (rights.cap < LEVELS || done.premium.has(LEVELS)), bonus = bonusOf(xp, done.bonus.size, cfg);
  if (open) for (let cycle = 1; cycle <= bonus.reached; cycle++) if (!done.bonus.has(cycle)) out.push(['bonus', cycle]);
  return { list: out, level, bonus: { ...bonus, open } };
}
async function snapshot(db, userId, season, cfg, now) { const [xp, rights, done] = await Promise.all([xpOf(db, userId, season.id), rightsOf(db, userId, season, cfg, now), claimed(db, userId, season.id)]); return { xp, cfg, rights, done, ...claimables({ xp, cfg, rights, done, road: roadOf(season.number) }) }; }
// The season with this number, seen from `now`: the one running, or one that is over (walked back from the running one).
function seasonNumbered(env, number, now) {
  let season = currentSeason(env, now);
  while (season.number > number) season = { ...currentSeason(env, Date.parse(season.startsAt) - 1), state: 'finita' };
  return season;
}
// The seasons that are over, oldest first.
function pastSeasons(env, now) {
  const out = []; let season = currentSeason(env, now);
  if (season.state === 'finita') out.unshift(season);
  while (season.number > 1) { season = { ...currentSeason(env, Date.parse(season.startsAt) - 1), state: 'finita' }; out.unshift(season); }
  return out;
}
// The time of play and the achievements of the season just closed are counted for whoever comes back after the end.
async function syncClosed(db, userId, season, cfg, family, now) { if (season?.state !== 'finita') return; await syncPlay(db, userId, season, cfg, family, now); await syncTiers(db, userId, season, cfg, now); }
// A prize is taken by hand, at any time: in the season running and in every season that is over, for what was reached IN that season. Premium only with the right of that very season (rightsOf): a Pass bought
// later opens nothing of the past. One row of pass_claims for each prize: asked twice, or by two devices, it is given once.
async function claimSeason(env, db, userId, body, season, now) {
  const cfg = configOf(env.PASS_CONFIG), track = String(body?.track ?? ''), level = Number(body?.level);
  if (!body?.all && !roadOf(season.number)) return [409, { error: 'I premi di questa stagione non sono ancora definiti.', code: 'season-undefined' }];
  let state = await snapshot(db, userId, season, cfg, now);
  if (!body?.all) {
    if (!['free', 'premium', 'bonus'].includes(track) || !Number.isInteger(level) || level < 1 || (track !== 'bonus' && !rewardAt(track, level, season.number))) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
    if (state.done[track].has(level)) { await passChestsDue(db, userId, iso(now)); return [200, { ok: true, claimed: [], repeated: true }]; }   // a lost answer asked again (or a level claimed before its chest was added)
    if (!state.list.some(([t, l]) => t === track && l === level)) return [409, { error: track === 'premium' && level <= state.level ? 'Questo premio è del Pass Premium.' : track === 'bonus' && level <= state.bonus.reached ? 'Prima riscatta i premi del livello 30.' : 'Livello non ancora raggiunto.', code: 'locked' }];
  }
  const wanted = body?.all ? null : [[track, level]], out = [];
  for (let round = 0; round < 3; round++) {   // (claiming level 30 opens the bonus)
    const list = wanted ?? state.list; if (!list.length) break;
    for (const [t, l] of list) { const [first] = await db.batch(await claimStatements(db, userId, season, cfg, t, l, now)); if (first?.meta?.changes > 0) out.push({ season: season.number, track: t, level: l }); }
    if (wanted) break;
    state = await snapshot(db, userId, season, cfg, now);
  }
  return [200, { ok: true, claimed: out }];
}
// `season`: the number of a season (the running one when absent), or 'all' with `all: true` for everything available in every season.
export async function claimPass(env, db, userId, body, now = Date.now()) {
  const current = currentSeason(env, now), cfg = configOf(env.PASS_CONFIG);
  if (body?.season === 'all' && body?.all) {
    const claimed = [];
    for (const season of [...pastSeasons(env, now), ...(current.state === 'in-corso' ? [current] : [])]) { await syncClosed(db, userId, season, cfg, roleFamily(null), now); claimed.push(...(await claimSeason(env, db, userId, { all: true }, season, now))[1].claimed); }
    return [200, { ok: true, claimed }];
  }
  const number = body?.season === undefined || body?.season === null ? current.number : Number(body.season);
  if (!Number.isInteger(number) || number < 1 || number > current.number) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  const season = number === current.number ? current : seasonNumbered(env, number, now);
  if (season.state === 'futura') return [409, { error: 'La Stagione non è ancora cominciata.', code: 'season-soon', season }];
  await syncClosed(db, userId, season, cfg, roleFamily(null), now);
  return claimSeason(env, db, userId, body, season, now);
}
// The list «Stagioni precedenti»: for each season that is over, how far the player got and what of it is still there to take.
async function history(env, db, userId, cfg, now) {
  const out = [];
  for (const season of pastSeasons(env, now)) {
    const state = await snapshot(db, userId, season, cfg, now);
    out.push({ number: season.number, id: season.id, title: season.title, startsAt: season.startsAt, endsAt: season.endsAt, road: Boolean(roadOf(season.number)), xp: state.xp, level: state.level, premium: { active: state.rights.cap > 0, cap: state.rights.cap },
      claimed: { free: [...state.done.free], premium: [...state.done.premium], bonus: state.done.bonus.size }, claimable: state.list.map(([track, level]) => ({ track, level })) });
  }
  return out;
}

// ---------- what the page needs ----------
export async function passState(env, db, userId, { facts = null, now = Date.now() } = {}) {
  const season = currentSeason(env, now), cfg = configOf(env.PASS_CONFIG), family = roleFamily(facts);
  await syncPlay(db, userId, season, cfg, family, now); await syncTiers(db, userId, season, cfg, now);
  for (const closed of pastSeasons(env, now).slice(-1)) await syncClosed(db, userId, closed, cfg, family, now);
  const [state, open, sources, left, adfree] = [await snapshot(db, userId, season, cfg, now), await openMissions(db, userId, season, cfg, now), await all(db.prepare('SELECT source, SUM(xp) AS xp FROM pass_xp_events WHERE user_id = ? AND season_id = ? GROUP BY source').bind(userId, season.id)), await videosLeft(db, userId, season, cfg, now), await all(db.prepare("SELECT days, state, ends_at AS endsAt FROM adfree_grants WHERE user_id = ? AND state IN ('in-coda','attivo')").bind(userId))];
  // the levels reached with a subscription are written down while it is valid
  if (state.rights.live && state.level > Number(state.rights.live.cap ?? 0)) await db.prepare('UPDATE pass_rights SET level_cap = MAX(COALESCE(level_cap, 0), ?), updated_at = ? WHERE id = ?').bind(state.level, iso(now), state.rights.live.id).run();
  const view = (item, xp, extra = {}) => { const row = open.rows.get(item.key), cond = conditionFor(item, family); return { key: item.key, id: item.id, kind: item.kind, text: cond.text, need: cond.need, byRole: cond !== item, progress: row?.at ? cond.need : Math.min(cond.need, Math.floor((row?.progress ?? 0) * cond.need / 1000 + 0.02)), done: Boolean(row?.at), paid: Number(row?.xp ?? 0), xp, ...extra }; };
  const group = (list, xp, max) => { const paid = list.filter(item => open.rows.get(item.key)?.xp > 0).length; return { paid, max, list: list.map(item => view(item, xp)) }; };
  const midnight = (() => { const day = romeDayOf(now); let t = now; while (romeDayOf(t) === day) t += 15 * 60_000; return iso(Math.floor(t / 900_000) * 900_000); })();
  return {
    ok: true, enabled: true, season: { ...season, road: Boolean(roadOf(season.number)), now: iso(now) }, past: await history(env, db, userId, cfg, now), role: family, rules: { levelFirst: cfg.levelFirst, levelStep: cfg.levelStep, minutesPerXp: cfg.minutesPerXp, playCapDay: cfg.playCapDay, video: cfg.video, tier: cfg.tier, tierMax: cfg.tierMax, events: cfg.events, eventsMax: cfg.eventsMax },
    xp: state.xp, level: state.level, sources: Object.fromEntries(sources.map(row => [row.source, Number(row.xp)])),
    claimed: { free: [...state.done.free], premium: [...state.done.premium], bonus: state.done.bonus.size }, claimable: season.state === 'in-corso' ? state.list.map(([track, level]) => ({ track, level })) : [],
    premium: { active: state.rights.active, kind: state.rights.kind, endsAt: state.rights.endsAt, cap: state.rights.cap }, bonus: { ...state.bonus, prize: cfg.bonus },
    missions: { daily: { ...group(open.daily, cfg.daily, cfg.dailyMax), endsAt: midnight }, weekly: { ...group(open.week.list, cfg.weekly, cfg.weeklyMax), week: season.week + 1 }, recover: open.recover ? { ...group(open.recover.list, cfg.weekly, cfg.weeklyMax), week: open.recover.week + 1 } : null, goals: group(open.goals, cfg.goal, open.goals.length) },
    video: { left, xp: cfg.video, max: cfg.videoMaxDay }, adFree: { queued: adfree.filter(row => row.state === 'in-coda').reduce((sum, row) => sum + Number(row.days), 0), until: adfree.find(row => row.state === 'attivo' && row.endsAt > now)?.endsAt ?? null },
    test: env.PASS_TEST_PURCHASES === '1'
  };
}
// The line of a profile card: the level of the season, and nothing about what was paid except that Premium is on.
export async function passCards(env, db, ids, now = Date.now()) {
  const out = new Map(); if (!passEnabled(env) || !ids.length) return out;
  const season = currentSeason(env, now), cfg = configOf(env.PASS_CONFIG);
  for (let k = 0; k < ids.length; k += 90) { const part = ids.slice(k, k + 90); for (const row of await all(db.prepare(`SELECT user_id AS id, SUM(xp) AS xp FROM pass_xp_events WHERE season_id = ? AND user_id IN (${part.map(() => '?').join(',')}) GROUP BY user_id`).bind(season.id, ...part))) out.set(row.id, { level: levelOf(Number(row.xp), cfg), season: season.number }); }
  return out;
}
export async function handlePass(request, env, url, { json, account, db, careers }) {
  const path = url.pathname;
  if (!passEnabled(env)) return json(request, { ok: false, enabled: false, code: 'disabled' }, path.endsWith('/pass') ? 200 : 404);
  const answer = async () => passState(env, db, account.id, { facts: (await careers()).filter(item => !item.ended)[0] ?? null });
  if (path === '/api/account/pass' && request.method === 'GET') return json(request, await answer());
  if (request.method !== 'POST') return json(request, { error: 'Metodo non consentito.' }, 405);
  const body = await request.json().catch(() => null);
  if (path === '/api/account/pass/claim') { await syncPlay(db, account.id, currentSeason(env), configOf(env.PASS_CONFIG), null, Date.now()); const [status, out] = await claimPass(env, db, account.id, body); return json(request, status === 200 ? { ...out, pass: await answer() } : out, status); }
  if (path === '/api/account/pass/test' && env.PASS_TEST_PURCHASES === '1') {
    const kind = String(body?.kind ?? ''), out = kind === 'fine-abbonamento' ? (await db.prepare("UPDATE pass_rights SET ends_at = ? WHERE user_id = ? AND kind = 'abbonamento' AND ends_at > ?").bind(Date.now(), account.id, Date.now()).run(), { ok: true }) : await grantPass(env, db, account.id, { kind, ref: `prova-${crypto.randomUUID()}` });
    return out.ok ? json(request, { ok: true, pass: await answer() }) : json(request, { error: out.code === 'owned' ? 'Hai già il Pass Premium di questa stagione.' : out.code === 'season-soon' ? 'La Stagione non è ancora cominciata.' : out.code === 'season' ? 'La Stagione è conclusa.' : 'Prova non riuscita.', code: out.code }, 409);
  }
  return json(request, { error: 'Servizio non trovato.' }, 404);
}
export { SEASON };
