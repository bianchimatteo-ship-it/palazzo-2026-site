// THE REWARD CENTER on the Worker: one deposit for each account, on the ledger that already held the purchased funds (credit_ledger). No second ledger, no balance kept apart: a prize is a row, a row is spent once.
//   GET  /api/account/deposit         the deposit (vouchers waiting, vouchers fixed to a career and not confirmed), the careers of the account that can take them, the prize of the day and the week, the counters
//   GET  /api/account/deposit/history   issue, claim, delivery, refusal, refund, transfer, expiry, newest first
//   POST /api/account/deposit/claim     { ledgerId, careerId, requestId, option? }: the Worker checks the career IT holds and fixes the voucher to it, once (compare-and-swap on the state)
//   POST /api/account/deposit/ack       { ledgerId, careerId }: the career holds the prize and was saved
//   POST /api/account/deposit/release    { ledgerId }: a voucher fixed to a career that no longer exists in the account goes back to the deposit
//   POST /api/account/deposit/chest/open, /chest/seen   the chests (worker-chests.js): the deposit lists them, with the progress of the weekly one
//   GET  /api/account/achievements      the achievements of the account (from the careers online and the Multiplayer)
// How a claim survives everything: the state moves pending → assigned → delivered. A lost answer is repeated with the same requestId (or the same career) and gets the same row; a voucher assigned and not confirmed is applied
// again by id when that career is opened, on any device (the save keeps the ids it has received: src/core/funds-credit.js); two devices cannot take the same voucher because the UPDATE asks for state = 'pending'.
// RESIDUAL RISK: the career is played on the device. The Worker checks the copy it holds, it cannot stop a player from editing a save by hand. The prizes give nothing in the Multiplayer.
import { careerFactsOf, optionFor, payloadOfDay, ROTATION, rotationOf, voucherFor, weekdayOf, VIDEO_VOUCHERS, BLOCK_VOUCHERS, COMMUNITY_VOUCHERS } from './src/data/rewards-center.js';
import { confirmChestQuote, quoteChest, chestOdds, chestShop, chestsOf, openChest, passChestsDue, seenChest, testBuyChest, weeklyChests } from './worker-chests.js';
import { ACHIEVEMENTS, ACHIEVEMENTS_VERSION, METRICS, TIER_VOUCHERS, achievementValues, careerMetrics, mergeMetrics, reachedTiers, tierItems } from './src/data/achievements.js';

export const REWARDS_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS credit_ledger_events (id INTEGER PRIMARY KEY AUTOINCREMENT, ledger_id TEXT NOT NULL, user_id TEXT NOT NULL, kind TEXT NOT NULL, career_id TEXT, detail TEXT, at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS credit_ledger_events_user ON credit_ledger_events (user_id, id)',
  'CREATE TABLE IF NOT EXISTS achievement_progress (user_id TEXT NOT NULL, career_id TEXT NOT NULL, metrics TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, career_id))',
  'CREATE TABLE IF NOT EXISTS achievements (user_id TEXT NOT NULL, achievement_id TEXT NOT NULL, tier INTEGER NOT NULL, version INTEGER NOT NULL, scope TEXT NOT NULL, source_ref TEXT, retro INTEGER NOT NULL DEFAULT 0, unlocked_at TEXT NOT NULL, PRIMARY KEY (user_id, achievement_id, tier))',
  'CREATE TABLE IF NOT EXISTS cosmetic_grants (user_id TEXT NOT NULL, item_id TEXT NOT NULL, source TEXT NOT NULL, season_id TEXT, granted_at TEXT NOT NULL, PRIMARY KEY (user_id, item_id))'
];
export const REWARDS_TABLES = ['credit_ledger_events', 'achievement_progress', 'achievements', 'cosmetic_grants'];
export const LEDGER_COLUMNS = {
  credit_ledger: [['source', "TEXT NOT NULL DEFAULT 'iap'"], ['source_id', 'TEXT'], ['type', "TEXT NOT NULL DEFAULT 'funds'"], ['payload', 'TEXT'], ['season_id', 'TEXT'], ['cycle_index', 'INTEGER'], ['expires_at', 'TEXT'], ['request_id', 'TEXT'], ['chosen', 'TEXT'], ['updated_at', 'TEXT']],
  save_state: [['facts', 'TEXT']]
};
export const DEPOSIT = 'deposito';   // written where the old tables keep the career of a credit: this prize went to the deposit, no career was credited by the device
const ID = /^[\w-]{1,80}$/, LEDGER = /^(iap-funds|rc)-[0-9a-f]{16,128}$/;
const parse = text => { try { return JSON.parse(text ?? 'null'); } catch { return null; } };
const hex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
const sha = async text => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
export const romeDayOf = (now = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(now);

// ---------- the vouchers ----------
// The key of a voucher says what it was given for: the same prize asked twice is the same row (UNIQUE token_hash), a repeatable one has its own source_id, season or cycle.
export async function voucherIds(userId, { source, sourceId, seasonId = '', cycle = '' }) {
  const key = await sha(`${userId}|${source}|${sourceId}|${seasonId ?? ''}|${cycle ?? ''}`);
  return { ledgerId: `rc-${key.slice(0, 40)}`, hash: `rc:${key}` };
}
// The statements that issue a voucher, to be put in the same batch as what earned it. `when` ({ sql, params }) makes the issue depend on a row written by the same batch.
export async function issueStatements(db, userId, spec, { at = new Date().toISOString(), when = null } = {}) {
  const { source, sourceId, seasonId = null, cycle = null, payload, expiresAt = null } = spec;
  const { ledgerId, hash } = await voucherIds(userId, spec);
  const first = payload.options[0], type = payload.choose ? 'choice' : payload.byRole ? 'role' : first.type;
  const guard = when ? ` AND ${when.sql}` : '', extra = when?.params ?? [];
  return { ledgerId, statements: [
    db.prepare(`INSERT INTO credit_ledger_events (ledger_id, user_id, kind, detail, at) SELECT ?, ?, 'emissione', ?, ? WHERE NOT EXISTS (SELECT 1 FROM credit_ledger WHERE ledger_id = ?)${guard}`).bind(ledgerId, userId, source, at, ledgerId, ...extra),
    db.prepare(`INSERT OR IGNORE INTO credit_ledger (ledger_id, user_id, token_hash, product_id, amount, state, created_at, source, source_id, type, payload, season_id, cycle_index, expires_at, updated_at) SELECT ?, ?, ?, 'reward', ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE 1 = 1${guard}`)
      .bind(ledgerId, userId, hash, first.amount, at, source, String(sourceId), type, JSON.stringify(payload), seasonId, cycle, expiresAt, at, ...extra)
  ] };
}
export async function issueVoucher(db, userId, spec, options) { const out = await issueStatements(db, userId, spec, options); await db.batch(out.statements); return out.ledgerId; }
export const voucherById = (db, userId, ledgerId) => db.prepare('SELECT * FROM credit_ledger WHERE ledger_id = ? AND user_id = ?').bind(ledgerId, userId).first();
const logStatement = (db, row, kind, careerId, detail, at) => db.prepare('INSERT INTO credit_ledger_events (ledger_id, user_id, kind, career_id, detail, at) VALUES (?, ?, ?, ?, ?, ?)').bind(row.ledger_id, row.user_id, kind, careerId, detail, at);
export const payloadOf = row => parse(row.payload) ?? { options: [{ type: row.type && row.type !== 'choice' && row.type !== 'role' ? row.type : 'funds', amount: row.amount }] };   // (a purchase of before has no payload: it is funds)
const publicVoucher = row => ({ ledgerId: row.ledger_id, source: row.source ?? 'iap', sourceId: row.source === 'iap' ? null : row.source_id ?? null, productId: row.source === 'iap' ? row.product_id : null, payload: payloadOf(row), state: row.state, seasonId: row.season_id ?? null, cycle: row.cycle_index ?? null, createdAt: row.created_at, expiresAt: row.expires_at ?? null, careerId: row.career_id ?? null, chosen: parse(row.chosen) });

// ---------- the careers of the account ----------
// The facts of each career are read from the copy the Worker keeps: at every upload they are written next to it (saveFacts); a career saved before this version is read once, when it is asked for.
export async function careersOf(db, userId, unpackSave) {
  const rows = (await db.prepare('SELECT s.slot, s.updated_at, s.revision, t.career_id, t.facts FROM saves s LEFT JOIN save_state t ON t.user_id = s.user_id AND t.slot = s.slot WHERE s.user_id = ? ORDER BY s.updated_at DESC').bind(userId).all()).results ?? [];
  const out = [];
  for (const row of rows) {
    let facts = parse(row.facts);
    if (!facts) {
      const data = await db.prepare('SELECT data, encoding FROM saves WHERE user_id = ? AND slot = ?').bind(userId, row.slot).first();
      try { facts = careerFactsOf(await unpackSave(data.data, data.encoding)); } catch { facts = null; }
      if (facts) await db.prepare('UPDATE save_state SET facts = ? WHERE user_id = ? AND slot = ?').bind(JSON.stringify(facts), userId, row.slot).run();
    }
    if (facts) out.push({ ...facts, updatedAt: row.updated_at });
  }
  return out;
}
const careerOf = async (db, userId, careerId, unpackSave) => (await careersOf(db, userId, unpackSave)).find(item => item.careerId === careerId) ?? null;

// ---------- after a career was saved online ----------
// Called by worker.js once the copy is written: the facts for the deposit and the achievements the copy proves. It never makes a save fail. Returns the metrics before and after (the Pass reads real results from them).
export async function afterCareerSaved(db, userId, state, slot, { lab = false } = {}) {
  const facts = careerFactsOf(state), metrics = careerMetrics(state);
  if (!facts || !metrics) return null;
  await db.prepare('UPDATE save_state SET facts = ? WHERE user_id = ? AND slot = ?').bind(JSON.stringify(facts), userId, slot).run();
  const rows = ((await db.prepare('SELECT career_id AS id, metrics FROM achievement_progress WHERE user_id = ?').bind(userId).all()).results ?? []).map(row => ({ id: row.id, metrics: parse(row.metrics) }));
  const before = rows.find(row => row.id === facts.careerId)?.metrics ?? null, merged = mergeMetrics(before, metrics), at = new Date().toISOString();
  if (!before || JSON.stringify(before) !== JSON.stringify(merged)) await db.prepare('INSERT INTO achievement_progress (user_id, career_id, metrics, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, career_id) DO UPDATE SET metrics = excluded.metrics, updated_at = excluded.updated_at').bind(userId, facts.careerId, JSON.stringify(merged), at).run();
  // a career seen for the first time and already under way brings what it proves (retroactive): the prizes are given, the Pass is not
  const unlocked = await settleAchievements(db, userId, { retro: !before && metrics.weeks > 2, ref: facts.careerId });
  // For the Pass: what is NEW with respect to everything the account already had for this career, whatever copy it came from. A career met for the first time starts from what it holds: only the first weeks of a new one count, never its offices.
  const same = rows.filter(row => row.metrics?.lineage === metrics.lineage).map(row => row.metrics), fresh = metrics.weeks <= 4 ? { ...metrics, weeks: 0, decisions: 0, assemblyVotes: 0, proposals: 0 } : metrics;
  const known = same.length ? same.reduce(mergeMetrics) : mergeMetrics(fresh, null);
  const deltas = Object.fromEntries(METRICS.map(key => [key, Math.max(0, Number(metrics[key] ?? 0) - Number(known[key] ?? 0))]));
  return { facts, before, metrics: merged, unlocked, lab, first: !before, known, deltas, lineageKey: (await sha(String(metrics.lineage))).slice(0, 16) };
}
async function mpTotals(db, userId) {
  try { const row = await db.prepare('SELECT COALESCE(SUM(completed), 0) AS completed, COALESCE(SUM(won), 0) AS won FROM mp_ratings WHERE user_id = ?').bind(userId).first(); return { completed: Number(row?.completed ?? 0), won: Number(row?.won ?? 0) }; }
  catch { return { completed: 0, won: 0 }; }   // the tables of the matches do not exist yet
}
export async function achievementState(db, userId) {
  const careers = ((await db.prepare('SELECT metrics FROM achievement_progress WHERE user_id = ?').bind(userId).all()).results ?? []).map(row => parse(row.metrics));
  return achievementValues(careers, await mpTotals(db, userId));
}
// Unlocks the tiers the values reach: one row for each tier (PRIMARY KEY), its items and its voucher in the same batch. Asking again, an import, a reload change nothing.
export async function settleAchievements(db, userId, { retro = false, ref = null } = {}) {
  const values = await achievementState(db, userId);
  const have = new Set(((await db.prepare('SELECT achievement_id, tier FROM achievements WHERE user_id = ?').bind(userId).all()).results ?? []).map(row => `${row.achievement_id}|${row.tier}`));
  const fresh = [], at = new Date().toISOString();
  for (const def of ACHIEVEMENTS) for (const tier of reachedTiers(def, values[def.id])) {
    if (have.has(`${def.id}|${tier}`)) continue;
    const statements = [db.prepare('INSERT OR IGNORE INTO achievements (user_id, achievement_id, tier, version, scope, source_ref, retro, unlocked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(userId, def.id, tier, def.version, def.scope, ref, retro ? 1 : 0, at)];
    for (const item of tierItems(def, tier)) statements.push(grantStatement(db, userId, item, 'traguardo', null, at));
    const prize = TIER_VOUCHERS[tier];
    if (prize) statements.push(...(await issueStatements(db, userId, { source: 'traguardo', sourceId: `${def.id}:${tier}`, payload: prize }, { at })).statements);
    await db.batch(statements);
    fresh.push({ id: def.id, tier, retro });
  }
  return fresh;
}
export const grantStatement = (db, userId, itemId, source, seasonId, at) => db.prepare('INSERT OR IGNORE INTO cosmetic_grants (user_id, item_id, source, season_id, granted_at) VALUES (?, ?, ?, ?, ?)').bind(userId, itemId, source, seasonId, at);
export const CHEST_TOOLS = Object.freeze({ grantStatement, issueStatements });
export const ownedItems = async (db, userId) => ((await db.prepare('SELECT item_id AS id, source, season_id AS seasonId, granted_at AS at FROM cosmetic_grants WHERE user_id = ? ORDER BY granted_at').bind(userId).all()).results ?? []);

// ---------- what the older routes give to the deposit (they call these when the client says `deposit: true`) ----------
export const videoVoucher = (id, reward) => ({ source: 'video', sourceId: id, payload: { options: [{ ...VIDEO_VOUCHERS[reward] }] } });
export const dailyVoucher = (day, rotate = true) => ({ source: 'giornaliera', sourceId: day, payload: rotate ? payloadOfDay(day) : { options: [{ type: 'funds', amount: 500 }] } });
export const blockVoucher = (careerId, kind, n) => ({ source: 'tempo', sourceId: `${careerId}:${kind}:${n}`, payload: { options: [{ ...BLOCK_VOUCHERS[kind] }] } });
export const communityVouchers = reward => (COMMUNITY_VOUCHERS[reward] ?? []).map((option, index) => ({ source: 'community', sourceId: `${reward}:${index}`, payload: { options: [{ ...option }] } }));

// ---------- the routes ----------
const expire = async (db, userId, at) => {
  const rows = (await db.prepare("SELECT ledger_id, user_id FROM credit_ledger WHERE user_id = ? AND state = 'pending' AND expires_at IS NOT NULL AND expires_at < ?").bind(userId, at).all()).results ?? [];
  for (const row of rows) await db.batch([logStatement(db, row, 'scadenza', null, null, at), db.prepare("UPDATE credit_ledger SET state = 'expired', updated_at = ? WHERE ledger_id = ? AND state = 'pending'").bind(at, row.ledger_id)]);
};
export async function depositOf(db, userId, { unpackSave, rotate = true, now = Date.now(), env = null, dailyMs = 5 * 60_000 }) {
  const at = new Date(now).toISOString(), day = romeDayOf(now);
  await expire(db, userId, at);
  await passChestsDue(db, userId, at);
  const weekly = await weeklyChests(env, db, userId, day, at), chests = await chestsOf(db, userId, CHEST_TOOLS, now);   // (before the vouchers: an opening resumed here gives its own)
  const [open, delivered, claim, careers, doubled] = await Promise.all([
    db.prepare("SELECT * FROM credit_ledger WHERE user_id = ? AND state IN ('pending','assigned') ORDER BY created_at DESC LIMIT 400").bind(userId).all(),
    db.prepare("SELECT ledger_id AS ledgerId, career_id AS careerId, chosen, amount, source FROM credit_ledger WHERE user_id = ? AND state = 'delivered' AND career_id IS NOT NULL AND source <> 'iap' ORDER BY delivered_at DESC LIMIT 400").bind(userId).all(),
    db.prepare('SELECT career_id AS careerId FROM reward_claims WHERE user_id = ? AND day = ?').bind(userId, day).first(),
    careersOf(db, userId, unpackSave),
    db.prepare("SELECT source_id AS id FROM credit_ledger WHERE user_id = ? AND source = 'raddoppio' ORDER BY created_at DESC LIMIT 60").bind(userId).all()
  ]);
  const today = weekdayOf(day), daily = claim?.careerId === DEPOSIT ? (await voucherIds(userId, dailyVoucher(day))).ledgerId : null;
  const toClaim = (await unclaimedDays(db, userId, dailyMs, now)).map(d => ({ day: d, title: rotate ? rotationOf(d).title : ROTATION[0].title, ...(rotate ? dailyVoucher(d).payload : { options: ROTATION[0].options }) }));
  // the prizes of the day of the last week that are in the deposit and were not doubled: the video can still be watched for each of them
  const twice = new Set((doubled.results ?? []).map(row => row.id)), recent = new Set(recentDays(now)), doublable = [];
  for (const row of (await db.prepare("SELECT ledger_id, source_id, payload, state, type, amount FROM credit_ledger WHERE user_id = ? AND source = 'giornaliera' ORDER BY created_at DESC LIMIT 20").bind(userId).all()).results ?? []) if (recent.has(row.source_id) && !twice.has(row.ledger_id) && !['refunded', 'expired'].includes(row.state)) doublable.push({ ledgerId: row.ledger_id, day: row.source_id, option: payloadOf(row).options[0] });
  return {
    ok: true, day, ready: toClaim, doublable, chests, weekly, vouchers: (open.results ?? []).map(publicVoucher), deliveries: (delivered.results ?? []).map(row => ({ ledgerId: row.ledgerId, careerId: row.careerId, chosen: parse(row.chosen), amount: row.amount })), careers,
    week: ROTATION.map(item => ({ day: item.day, title: rotate ? item.title : ROTATION[0].title, options: rotate ? item.options : ROTATION[0].options, choose: Boolean(rotate && item.choose), byRole: Boolean(rotate && item.byRole), today: item.day === today })),
    today: { claimed: Boolean(claim), ledgerId: daily, doubled: daily ? (doubled.results ?? []).some(row => row.id === daily) : false, title: rotate ? rotationOf(day).title : ROTATION[0].title }
  };
}
export async function claimVoucher(db, userId, body, unpackSave) {
  const ledgerId = String(body?.ledgerId ?? ''), careerId = String(body?.careerId ?? ''), requestId = typeof body?.requestId === 'string' && ID.test(body.requestId) ? body.requestId : null;
  if (!LEDGER.test(ledgerId) || !ID.test(careerId)) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  const at = new Date().toISOString();
  await expire(db, userId, at);
  const row = await voucherById(db, userId, ledgerId);
  if (!row) return [404, { error: 'Premio non trovato.', code: 'not-found' }];
  const same = current => current.career_id === careerId && ['assigned', 'delivered'].includes(current.state);
  const done = current => [200, { ok: true, state: current.state, repeated: true, voucher: publicVoucher(current) }];
  if (same(row)) return done(row);
  if (row.state !== 'pending') return [409, { error: row.state === 'refunded' ? 'L’acquisto è stato rimborsato: il premio non è più disponibile.' : row.state === 'expired' ? 'Il premio è scaduto.' : 'Il premio è già stato assegnato a un’altra carriera.', code: row.state === 'assigned' || row.state === 'delivered' ? 'assigned-elsewhere' : row.state }];
  const facts = await careerOf(db, userId, careerId, unpackSave);
  if (!facts) return [409, { error: 'Questa carriera non è nei tuoi salvataggi online: salvala online e riprova. Il premio resta nel deposito.', code: 'career-not-online' }];
  const payload = payloadOf(row), index = Number.isInteger(body?.option) ? body.option : null;
  const view = voucherFor(payload, facts), option = index === null ? view.best : view.options[index] ?? null;
  if (payload.choose && index === null) return [400, { error: 'Scegli una delle due risorse.', code: 'choose' }];
  if (!option?.ok) {
    await logStatement(db, row, 'rifiuto', careerId, option?.reason ?? view.reason, at).run();
    return [409, { error: 'Il premio non è adatto a questa carriera e resta nel deposito.', code: 'not-applicable', reason: option?.reason ?? view.reason }];
  }
  const chosen = { type: option.type, amount: option.amount };
  const out = await db.prepare("UPDATE credit_ledger SET state = 'assigned', career_id = ?, request_id = ?, chosen = ?, updated_at = ? WHERE ledger_id = ? AND user_id = ? AND state = 'pending'").bind(careerId, requestId, JSON.stringify(chosen), at, ledgerId, userId).run();
  const after = await voucherById(db, userId, ledgerId);
  if (!(out?.meta?.changes > 0)) return same(after) ? done(after) : [409, { error: 'Il premio è già stato assegnato a un’altra carriera.', code: 'assigned-elsewhere' }];
  await logStatement(db, row, 'assegnazione', careerId, `${chosen.type}:${chosen.amount}`, at).run();
  return [200, { ok: true, state: 'assigned', voucher: publicVoucher(after) }];
}
export async function ackVoucher(db, userId, body) {
  const ledgerId = String(body?.ledgerId ?? ''), careerId = String(body?.careerId ?? '');
  if (!LEDGER.test(ledgerId) || !ID.test(careerId)) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  const device = typeof body?.device === 'string' && ID.test(body.device) ? body.device : null, at = new Date().toISOString();
  const out = await db.prepare("UPDATE credit_ledger SET state = 'delivered', device_id = ?, delivered_at = ?, updated_at = ? WHERE ledger_id = ? AND user_id = ? AND state = 'assigned' AND career_id = ?").bind(device, at, at, ledgerId, userId, careerId).run();
  const row = await voucherById(db, userId, ledgerId);
  if (!row) return [404, { error: 'Premio non trovato.', code: 'not-found' }];
  if (out?.meta?.changes > 0) await logStatement(db, row, 'consegna', careerId, null, at).run();
  return row.state === 'delivered' && row.career_id === careerId ? [200, { ok: true, state: 'delivered', firstTime: out?.meta?.changes > 0 }] : [409, { error: 'Il premio non è assegnato a questa carriera.', code: 'not-assigned' }];
}
// Only a voucher that no career has confirmed, and only when the career it was fixed to is gone from the account: otherwise it is delivered when that career is opened.
export async function releaseVoucher(db, userId, body, unpackSave) {
  const row = LEDGER.test(String(body?.ledgerId ?? '')) ? await voucherById(db, userId, body.ledgerId) : null;
  if (!row) return [404, { error: 'Premio non trovato.', code: 'not-found' }];
  if (row.state !== 'assigned') return [409, { error: 'Il premio non è in attesa di una carriera.', code: 'not-assigned' }];
  if (await careerOf(db, userId, row.career_id, unpackSave)) return [409, { error: 'La carriera scelta esiste ancora: aprila per ricevere il premio.', code: 'career-exists' }];
  const at = new Date().toISOString();
  await db.batch([db.prepare("UPDATE credit_ledger SET state = 'pending', career_id = NULL, request_id = NULL, chosen = NULL, updated_at = ? WHERE ledger_id = ? AND state = 'assigned'").bind(at, row.ledger_id), logStatement(db, row, 'trasferimento', row.career_id, 'ritorno nel deposito', at)]);
  return [200, { ok: true, state: 'pending' }];
}
export async function historyOf(db, userId) {
  const rows = (await db.prepare('SELECT e.id, e.ledger_id AS ledgerId, e.kind, e.career_id AS careerId, e.detail, e.at, l.source, l.payload, l.amount, l.type, l.chosen, l.state FROM credit_ledger_events e LEFT JOIN credit_ledger l ON l.ledger_id = e.ledger_id WHERE e.user_id = ? ORDER BY e.id DESC LIMIT 200').bind(userId).all()).results ?? [];
  // the purchases of before have no events: their rows tell the same story
  const old = (await db.prepare("SELECT ledger_id AS ledgerId, amount, state, career_id AS careerId, created_at, delivered_at, refunded_at FROM credit_ledger WHERE user_id = ? AND source = 'iap' ORDER BY created_at DESC LIMIT 100").bind(userId).all()).results ?? [];
  const logged = new Set(rows.map(row => `${row.ledgerId}|${row.kind}`)), extra = [];
  for (const row of old) for (const [kind, at] of [['emissione', row.created_at], ['consegna', row.delivered_at], ['rimborso', row.refunded_at]]) if (at && !logged.has(`${row.ledgerId}|${kind}`)) extra.push({ id: `${row.ledgerId}-${kind}`, ledgerId: row.ledgerId, kind, careerId: row.careerId, at, source: 'iap', option: { type: 'funds', amount: row.amount }, state: row.state });
  return [...rows.map(row => ({ id: row.id, ledgerId: row.ledgerId, kind: row.kind, careerId: row.careerId, detail: row.detail, at: row.at, source: row.source, option: parse(row.chosen) ?? payloadOf(row).options[0], state: row.state })), ...extra].sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 200);
}
// THE PRIZE OF THE DAY IS TAKEN BY HAND («Riscatta»): the days of the last week in which the minutes were played and nothing was taken stay claimable («Più tardi» loses nothing). One prize for each day of Rome.
export const DAILY_KEEP_DAYS = 7;
export const recentDays = (now = Date.now()) => Array.from({ length: DAILY_KEEP_DAYS }, (_, k) => romeDayOf(now - k * 86_400_000)).filter((day, index, all) => all.indexOf(day) === index);
export async function unclaimedDays(db, userId, dailyMs, now = Date.now()) {
  const days = recentDays(now), marks = days.map(() => '?').join(',');
  const [played, taken] = await Promise.all([
    db.prepare(`SELECT scope, total_ms AS ms FROM reward_time WHERE user_id = ? AND scope IN (${marks})`).bind(userId, ...days.map(day => `d:${day}`)).all(),
    db.prepare(`SELECT day FROM reward_claims WHERE user_id = ? AND day IN (${marks})`).bind(userId, ...days).all()
  ]);
  const done = new Set((taken.results ?? []).map(row => row.day));
  return (played.results ?? []).filter(row => Number(row.ms) >= dailyMs).map(row => row.scope.slice(2)).filter(day => !done.has(day)).sort();
}
// the voucher of a day where the player chose («Scegli tu») holds that option only; the number of the voucher does not change, so a repeated request never makes a second one
export function chosenVoucher(day, rotate, option) {
  const spec = dailyVoucher(day, rotate);
  return spec.payload.choose && Number.isInteger(option) && spec.payload.options[option] ? { ...spec, payload: { options: [{ ...spec.payload.options[option] }] } } : spec;
}
// A second copy of a free general prize for one completed video: one for each prize, whatever the video (the completion id is booked by the caller, once for all the kinds of reward).
export async function doubleStatements(db, userId, ledgerId, when) {
  const row = await voucherById(db, userId, ledgerId);
  // the free prizes only: the one of the day and the free spin of the wheel (never the Premium spins)
  if (!row || !(row.source === 'giornaliera' || (row.source === 'ruota' && /:free:/.test(row.source_id)))) return { error: [409, { error: 'Questo premio non si può raddoppiare.', code: 'not-doublable' }] };
  const spec = { source: 'raddoppio', sourceId: ledgerId, payload: payloadOf(row) };
  if (await voucherById(db, userId, (await voucherIds(userId, spec)).ledgerId)) return { error: [409, { error: 'Hai già raddoppiato questo premio.', code: 'already-doubled' }] };
  return issueStatements(db, userId, spec, { when });
}
export async function handleRewards(request, env, url, { json, account, db, unpackSave, romeRotation, dailyMs }) {
  const path = url.pathname, send = ([status, body]) => json(request, body, status);
  const body = request.method === 'POST' ? await request.json().catch(() => null) : null;
  if (path === '/api/account/deposit' && request.method === 'GET') return json(request, await depositOf(db, account.id, { unpackSave, rotate: romeRotation, env, dailyMs }));
  if (path === '/api/account/deposit/history' && request.method === 'GET') return json(request, { ok: true, history: await historyOf(db, account.id) });
  if (path === '/api/account/deposit/claim' && request.method === 'POST') return send(await claimVoucher(db, account.id, body, unpackSave));
  if (path === '/api/account/deposit/ack' && request.method === 'POST') return send(await ackVoucher(db, account.id, body));
  if (path === '/api/account/deposit/chest/open' && request.method === 'POST') return send(await openChest(db, account.id, body?.id, CHEST_TOOLS));
  if (path === '/api/account/deposit/chest/seen' && request.method === 'POST') return send(await seenChest(db, account.id, body?.id));
  if (path === '/api/account/deposit/chest/shop' && request.method === 'GET') return json(request, await chestShop(env, db, account.id));
  if (path === '/api/account/deposit/chest/odds' && request.method === 'GET') { const [status, body] = await chestOdds(db, account.id); return json(request, body, status); }
  if (path === '/api/account/deposit/chest/quote' && request.method === 'POST') return send(await quoteChest(env, db, account.id, body, { country: request.cf?.country }));
  if (path === '/api/account/deposit/chest/quote/confirm' && request.method === 'POST') return send(await confirmChestQuote(db, account.id, body));
  if (path === '/api/account/deposit/chest/test-buy' && request.method === 'POST') return send(await testBuyChest(env, db, account.id, body));
  if (path === '/api/account/deposit/release' && request.method === 'POST') return send(await releaseVoucher(db, account.id, body, unpackSave));
  if (path === '/api/account/achievements' && request.method === 'GET') {
    // the careers online that were never read (saved before this version) are read now, once; then the matches of the Multiplayer
    const unread = (await db.prepare('SELECT s.slot, s.data, s.encoding FROM saves s LEFT JOIN save_state t ON t.user_id = s.user_id AND t.slot = s.slot WHERE s.user_id = ? AND (t.career_id IS NULL OR t.career_id NOT IN (SELECT career_id FROM achievement_progress WHERE user_id = ?)) LIMIT 3').bind(account.id, account.id).all()).results ?? [];
    for (const row of unread) { try { await afterCareerSaved(db, account.id, await unpackSave(row.data, row.encoding), row.slot); } catch { /* an unreadable save proves nothing */ } }
    const fresh = await settleAchievements(db, account.id);
    const rows = (await db.prepare('SELECT achievement_id AS id, tier, retro, unlocked_at AS at FROM achievements WHERE user_id = ? ORDER BY unlocked_at').bind(account.id).all()).results ?? [];
    return json(request, { ok: true, version: ACHIEVEMENTS_VERSION, values: await achievementState(db, account.id), unlocked: rows.map(row => ({ ...row, retro: Boolean(row.retro) })), items: await ownedItems(db, account.id), fresh, more: unread.length === 3 });
  }
  return null;
}
export { optionFor };
