// POLITICANDO 2026 on Cloudflare Workers: static assets for the game, a small shared archive for the owner's
// corrections (Workers KV), and player accounts with online career saves (Cloudflare D1).
// The real dataset files are never written.
import { testAccessGate, privateResponse } from './worker-test-access.js';
import { handleTranslate } from './worker-translate.js';
import { handleBilling, BILLING_SCHEMA } from './worker-billing.js';
import { PROFILE_SCHEMA, PROFILE_TABLES, handleProfile } from './worker-profile.js';
import { CHESTS_SCHEMA, CHESTS_TABLES, weeklyChests } from './worker-chests.js';
import { JOBS_SCHEMA, runJob } from './worker-jobs.js';
import { WHEEL_SCHEMA, WHEEL_TABLES, handleWheel, wheelEnabled } from './worker-wheel.js';
import { BUNDLE_SCHEMA, BUNDLE_TABLES, handleBundle } from './worker-bundle.js';
import { PROMO_SCHEMA, PROMO_TABLES, handlePromo, purgePromos } from './worker-promo.js';
import { PASS_SCHEMA, PASS_TABLES, handlePass, passAfterSave, passCards, passEnabled, videoXp } from './worker-pass.js';
import { handleRewards, afterCareerSaved, careersOf, issueStatements, videoVoucher, dailyVoucher, chosenVoucher, recentDays, blockVoucher, communityVouchers, doubleStatements, DEPOSIT, LEDGER_COLUMNS, REWARDS_SCHEMA, REWARDS_TABLES } from './worker-rewards.js';
import { handleTestLab } from './worker-testlab.js';
import { handleQa } from './worker-qa.js';
import { ADMIN_PATH, adminPage, handleAdmin } from './worker-admin.js';
import { searchPairing, sweepRunningMatches, tickLive, handleMultiplayer, ensureMultiplayerSchema, multiplayerEnabled } from './worker-multiplayer.js';
import { reportsForStaff } from './worker-mp-chat.js';
import { purgeMultiplayerUser, sweepMultiplayer } from './worker-mp-social.js';
import { handlePush, pushSweep, deliverPending, forgetSession, purgeUserPush, cleanupPush } from './worker-push.js';
import { REWARD_MIGRATION, REWARD_COLUMNS, ACTIVITY_KEEP_DAYS, MAIL_SUBJECTS, RETENTION, PORTAL_PATHS, RECOVERY_SCHEMA } from './worker-constants.js';
import { resolveAds, resolveAppodeal, appodealKillSwitch, APPODEAL_MODE, PLATFORMS, IOS_APPODEAL_ENABLED } from './src/data/ads-config.js';
const ARCHIVE_KEY = 'archivio-condiviso';
const PIN_KEY = 'pin-amministratore';
const MAX_BYTES = 1_500_000;
const SESSION_SECONDS = 12 * 3600;
const MAX_FAILURES = 8;
// The web sites of the game and, for the installed app (Capacitor), its own origins: iOS capacitor://localhost, Android https://localhost. Credentials travel in the Authorization header, never in cookies.
// (the game is no longer published on a web site: GitHub Pages is not an origin of the service any more)
const PRODUCTION_ORIGIN = 'https://palazzo-2026-site.bianchimatteo657.workers.dev';
const ALLOWED_ORIGINS = [PRODUCTION_ORIGIN, 'http://127.0.0.1:8791', 'http://localhost:8791', 'capacitor://localhost', 'https://localhost'];

const encoder = new TextEncoder();
const toHex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
async function pinHash(pin, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
  return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 100_000 }, key, 256));
}
function randomToken(bytes = 24) {
  const values = crypto.getRandomValues(new Uint8Array(bytes));
  return toHex(values);
}
function equalStrings(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function cors(request) {
  const origin = request.headers.get('origin');
  const allowed = origin && (ALLOWED_ORIGINS.includes(origin) || origin === new URL(request.url).origin) ? origin : PRODUCTION_ORIGIN;
  return { 'access-control-allow-origin': allowed, 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'access-control-allow-headers': 'content-type, authorization, x-base-version, idempotency-key', 'access-control-expose-headers': 'etag, x-logo-version, x-logo-sha256', 'access-control-max-age': '86400', vary: 'origin' };
}
// Every answer of the API: nothing to sniff, nothing to frame or to run (it only ever returns JSON), no referrer, HTTPS only. The static assets get theirs from _headers.
const API_SECURITY_HEADERS = { 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'", 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'strict-transport-security': 'max-age=31536000', 'cross-origin-resource-policy': 'cross-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()' };
function json(request, body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...API_SECURITY_HEADERS, ...cors(request) } });
}
const emptyArchive = () => ({ version: 1, updatedAt: null, parties: {}, politicians: {}, logos: {}, addedParties: {}, hidden: {} });
const POSITIONS = ['estrema sinistra', 'sinistra', 'centro-sinistra', 'centro', 'centro-destra', 'destra', 'estrema destra'];
const cleanText = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) || null : null;
// Parties added by the owner: a separate layer, never mixed with the real dataset files.
function cleanAddedParty(id, input) {
  if (!/^admin-party-[a-z0-9-]{3,90}$/.test(id) || !input || typeof input !== 'object') return null;
  const officialName = cleanText(input.officialName, 160);
  if (!officialName) return null;
  const website = cleanText(input.website, 300);
  return {
    officialName, abbreviation: cleanText(input.abbreviation, 20), factualDescription: cleanText(input.factualDescription, 1500),
    website: website && /^https?:\/\/[^\s"'<>]+$/i.test(website) ? website : null,
    politicalPosition: POSITIONS.includes(input.politicalPosition) ? input.politicalPosition : null,
    // kind and state of the force, and who leads it when the owner knows: the same values the real catalogue uses
    entityType: ['party', 'politicalMovement', 'coalition'].includes(input.entityType) ? input.entityType : 'party',
    status: ['active', 'historical'].includes(input.status) ? input.status : 'active',
    leaderName: cleanText(input.leaderName, 120),
    color: /^#[\da-f]{6}$/i.test(input.color ?? '') ? input.color : null,
    color2: null, // the only colour of a party is the primary one: a second colour sent by an old page is dropped
    createdAt: cleanText(input.createdAt, 40), updatedAt: cleanText(input.updatedAt, 40)
  };
}

// Only the shapes the game writes are accepted: overrides by record id. Logos are not part of the shared archive any more: they are personal and stay on the player's device.
function cleanArchive(input) {
  if (!input || typeof input !== 'object') throw new Error('Archivio non valido.');
  const records = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const addedParties = {};
  for (const [id, party] of Object.entries(records(input.addedParties)).slice(0, 300)) { const clean = cleanAddedParty(id, party); if (clean) addedParties[id] = clean; }
  const hidden = {};
  for (const [id, entry] of Object.entries(records(input.hidden)).slice(0, 800)) if (/^[\w.-]{1,120}$/.test(id) && entry && typeof entry === 'object') hidden[id] = { hidden: entry.hidden !== false, deleted: Boolean(entry.deleted), updatedAt: cleanText(entry.updatedAt, 40) };
  return { version: 1, updatedAt: new Date().toISOString(), parties: withoutSecondColour(records(input.parties)), politicians: records(input.politicians), logos: {}, addedParties, hidden };
}
// A record corrected by the owner keeps its primary colour; the old second colour is not written any more (records already published with one stay readable, the game ignores it).
function withoutSecondColour(parties) {
  const clean = {};
  for (const [id, record] of Object.entries(parties)) {
    if (record?.fields && typeof record.fields === 'object' && 'color2' in record.fields) { const { color2, ...fields } = record.fields; clean[id] = { ...record, fields }; } else clean[id] = record;
  }
  return clean;
}
async function tooManyFailures(env, request) {
  const key = `tentativi:${request.headers.get('cf-connecting-ip') ?? 'locale'}`;
  const count = Number(await env.ADMIN_ARCHIVE.get(key) ?? 0);
  return { key, count, blocked: count >= MAX_FAILURES };
}
// A session is valid only for the credential it was opened with: the PIN record carries an `epoch` (absent = the first one) that every session stores, so changing the
// credential makes all the older sessions invalid at once, even those no listing could reach.
const credentialEpoch = stored => String(stored?.epoch ?? '1');
async function sessionValid(env, request) {
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!/^[\da-f]{48}$/.test(token)) return false;
  const [session, stored] = await Promise.all([env.ADMIN_ARCHIVE.get(`sessione:${token}`), env.ADMIN_ARCHIVE.get(PIN_KEY, 'json')]);
  return Boolean(session && stored) && equalStrings(session, credentialEpoch(stored));
}
// Replaces the owner's credential: a new salt and hash (the value itself is never stored or logged) and a new epoch; old sessions are also removed where the store can list them.
async function replaceCredential(env, newPin) {
  const salt = randomToken(12);
  const record = { salt, hash: await pinHash(newPin, salt), since: new Date().toISOString(), epoch: randomToken(8) };
  await env.ADMIN_ARCHIVE.put(PIN_KEY, JSON.stringify(record));
  try {
    const listed = await env.ADMIN_ARCHIVE.list?.({ prefix: 'sessione:' });
    for (const key of listed?.keys ?? []) await env.ADMIN_ARCHIVE.delete(key.name);
  } catch { /* the epoch already invalidated them */ }
  return record;
}


// ---------- player accounts and online saves (D1) ----------
// The password never reaches the server: the browser stretches it (PBKDF2, 310 000 iterations, salt from the username)
// and sends only that proof, which the server hashes again with its own random salt. Sessions are random tokens,
// stored only as SHA-256 hashes.
//
// Online saves (protocol 2). A save is a revision of one career in one slot. Three different things are never confused:
//   - the LOCAL revision (saveMeta.revision inside the game: it counts the saves of one browser),
//   - the SERVER revision (saves.revision: it counts the versions kept online, it only grows, also across a delete and a restore),
//   - the version a snapshot comes from (baseRevision: the server revision the device had when it made the snapshot).
// An automatic write is accepted only when ALL of this holds: the content is a real career of the same slot; baseRevision is exactly the revision online now (lower, higher or missing is refused);
// and the content is not behind the career kept online (date, week, elections, read from the content itself, never from what the client declares). The check and the write are one
// compare-and-swap in a single D1 batch, and the version it replaces is first copied to the history (save_history). There is no `force`: replacing the online version on purpose is a different,
// explicit operation (POST /api/saves/:slot/restore) that names the revision the player saw, keeps the replaced version and gives a new, higher revision.
const ACCOUNT_SESSION_DAYS = 30;
const SESSION_RENEW_DAYS = 7;
const MAX_SAVE_CHARS = 1_900_000;
const MAX_UNPACKED_CHARS = 14_000_000;
const MAX_SAVES = 12;
const HISTORY_KEEP = 6;
const ACCOUNT_FAILURES = 10;
// Wrong passwords for ONE account, whatever the address they come from and whatever else that address did well: the limit of the address alone is cleared by any successful sign-in from it.
const LOGIN_FAILURES_PER_ACCOUNT = 30;
// New accounts from one address in 15 minutes: counted on their own, so that creating an account is never booked as a failed attempt.
const ACCOUNT_CREATIONS = 10;
// Password recovery and e-mail checks: few requests from one address and few for one address of mail.
const RECOVERY_PER_IP = 6;
const RECOVERY_PER_MAIL = 3;
const VERIFY_TOKEN_HOURS = 48;
const RESET_TOKEN_MINUTES = 30;
const USERNAME = /^[a-z0-9][a-z0-9._-]{2,23}$/;
const SLOT = /^[a-z0-9-]{1,40}$/;
const EMAIL = /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
// Every statement is CREATE ... IF NOT EXISTS and only adds: the same text is in migrations/ (0003, 0004) and nothing existing is altered or deleted.
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, hash TEXT NOT NULL, iterations INTEGER NOT NULL, created_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at TEXT NOT NULL, expires_at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS saves (user_id TEXT NOT NULL, slot TEXT NOT NULL, name TEXT, meta TEXT, data TEXT NOT NULL, encoding TEXT NOT NULL, revision INTEGER NOT NULL, size INTEGER NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, slot))',
  'CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, window_start INTEGER NOT NULL)',
  // Automatic translation (worker-translate.js; migrations/0007_translation_budget.sql has the same text): ONE row of global consumption (atomic conditional update), a rate window per address and a short claim per text.
  'CREATE TABLE IF NOT EXISTS translate_budget (id TEXT PRIMARY KEY, day TEXT NOT NULL, day_used INTEGER NOT NULL DEFAULT 0, month TEXT NOT NULL, month_used INTEGER NOT NULL DEFAULT 0, blocked_until INTEGER NOT NULL DEFAULT 0, blocked_reason TEXT, updated_at TEXT)',
  'CREATE TABLE IF NOT EXISTS translate_rate (key TEXT PRIMARY KEY, n INTEGER NOT NULL, window INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS translate_claims (hash TEXT PRIMARY KEY, at INTEGER NOT NULL)',
  // The owner's statistics (migrations/0009_activity_stats.sql has the same text): a day of activity of an account (nothing else: no address, no device, no content) and the install figures
  // the owner types in from the store consoles. Activity is written only while ADMIN_STATS=on (off by default: the privacy notice must say so first, see docs/statistiche-admin.md).
  'CREATE TABLE IF NOT EXISTS activity_days (user_id TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (user_id, day))',
  'CREATE INDEX IF NOT EXISTS activity_days_day ON activity_days (day)',
  'CREATE TABLE IF NOT EXISTS store_installs (day TEXT NOT NULL, store TEXT NOT NULL, installs INTEGER NOT NULL, source TEXT NOT NULL, recorded_at TEXT NOT NULL, PRIMARY KEY (day, store))',
  'CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id)',
  'CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions (expires_at)',
  // a renewal whose new session has not been used yet: the old one keeps working until then (migrations/0019)
  'CREATE TABLE IF NOT EXISTS session_renewals (new_hash TEXT PRIMARY KEY, old_hash TEXT NOT NULL, user_id TEXT NOT NULL, at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS session_renewals_old ON session_renewals (old_hash)',
  // 0003: what the server knows about the content of each slot (read from the content, not declared), the monotone revision counter and the versions replaced.
  'CREATE TABLE IF NOT EXISTS save_state (user_id TEXT NOT NULL, slot TEXT NOT NULL, career_id TEXT, progress TEXT, last_revision INTEGER NOT NULL, origin TEXT, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, slot))',
  'CREATE TABLE IF NOT EXISTS save_history (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, slot TEXT NOT NULL, revision INTEGER NOT NULL, name TEXT, meta TEXT, data TEXT NOT NULL, encoding TEXT NOT NULL, size INTEGER NOT NULL, progress TEXT, saved_at TEXT NOT NULL, archived_at TEXT NOT NULL, reason TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS save_history_slot ON save_history (user_id, slot, id)',
  // 0004: an optional, verified e-mail address (only to recover the password) and the single-use tokens, stored as hashes.
  'CREATE TABLE IF NOT EXISTS user_emails (user_id TEXT PRIMARY KEY, email TEXT NOT NULL, email_norm TEXT NOT NULL, verified_at TEXT, created_at TEXT NOT NULL)',
  'CREATE UNIQUE INDEX IF NOT EXISTS user_emails_verified ON user_emails (email_norm) WHERE verified_at IS NOT NULL',
  'CREATE INDEX IF NOT EXISTS user_emails_norm ON user_emails (email_norm)',
  'CREATE TABLE IF NOT EXISTS email_tokens (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, purpose TEXT NOT NULL, email_norm TEXT, created_at TEXT NOT NULL, expires_at INTEGER NOT NULL, used_at TEXT)',
  'CREATE INDEX IF NOT EXISTS email_tokens_user ON email_tokens (user_id)',
  'CREATE INDEX IF NOT EXISTS email_tokens_expiry ON email_tokens (expires_at)',
  // Personal party logos kept for the account (the images are in R2, only the metadata is here): one row per party, a deleted logo leaves a row with `deleted_at` so that another device learns of it.
  // The rewards of the game (migrations/0006_rewards.sql has the same text). The daily reward: one row per account and day (Europe/Rome), written once; the first device to claim it gets it.
  'CREATE TABLE IF NOT EXISTS reward_claims (user_id TEXT NOT NULL, day TEXT NOT NULL, claimed_at TEXT NOT NULL, career_id TEXT, device_id TEXT, PRIMARY KEY (user_id, day))',
  // The time really played, kept apart from the saves: for each account one row per day («d:YYYY-MM-DD», Europe/Rome) and per career («c:<career>»). The devices send spans of time and the rows keep their UNION,
  // so that two devices open together never count the same minute twice and the time of different devices adds up. total_ms = base_ms + folded_ms + the length of the spans.
  'CREATE TABLE IF NOT EXISTS reward_time (user_id TEXT NOT NULL, scope TEXT NOT NULL, base_ms INTEGER NOT NULL DEFAULT 0, folded_ms INTEGER NOT NULL DEFAULT 0, spans TEXT NOT NULL DEFAULT \'[]\', total_ms INTEGER NOT NULL DEFAULT 0, rev INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, scope))',
  // Which spans of each device were already applied (ranges of the sequence numbers the device gives them): a span sent again is recognised and counted once, and acknowledged again.
  'CREATE TABLE IF NOT EXISTS reward_devices (user_id TEXT NOT NULL, device_id TEXT NOT NULL, ranges TEXT NOT NULL DEFAULT \'[]\', rev INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, device_id))',
  // The blocks of 30 and 60 minutes of a career: one row per account, career, kind and number — the first claim wins and the Worker checks that its merged time reaches the block.
  'CREATE TABLE IF NOT EXISTS reward_blocks (user_id TEXT NOT NULL, career_id TEXT NOT NULL, kind TEXT NOT NULL, block INTEGER NOT NULL, device_id TEXT, claimed_at TEXT NOT NULL, PRIMARY KEY (user_id, career_id, kind, block))',
  // One-off community rewards (the Instagram one): one row per account and reward.
  'CREATE TABLE IF NOT EXISTS reward_community (user_id TEXT NOT NULL, reward TEXT NOT NULL, claimed_at TEXT NOT NULL, career_id TEXT, device_id TEXT, PRIMARY KEY (user_id, reward))',
  // Rewarded videos (migrations/0008_reward_ads.sql has the same text): one row per account and completion id, so the same completion is never credited twice, and the day (Europe/Rome) for the daily limit.
  'CREATE TABLE IF NOT EXISTS reward_ads (user_id TEXT NOT NULL, ad_id TEXT NOT NULL, day TEXT NOT NULL, claimed_at TEXT NOT NULL, career_id TEXT, device_id TEXT, PRIMARY KEY (user_id, ad_id))',
  'CREATE INDEX IF NOT EXISTS reward_ads_day ON reward_ads (user_id, day)',
  // Rewarded videos of personal funds (migrations/0010_reward_ad_funds.sql has the same text; same Appodeal placement `default` as the poll bonus): one row per account (or guest device) and completion id,
  // no daily limit — a table of its own, so these videos never count against the limit of the poll bonus; a completion id is accepted in only one of the two tables (bookAdReward).
  'CREATE TABLE IF NOT EXISTS reward_ad_funds (user_id TEXT NOT NULL, ad_id TEXT NOT NULL, claimed_at TEXT NOT NULL, career_id TEXT, device_id TEXT, PRIMARY KEY (user_id, ad_id))',
  // Rewarded videos of the PARTY TREASURY and of ELECTORAL PREPARATION (migrations/0014_reward_ad_extra.sql has the same text; same Appodeal placement `default`): one row per account (or guest device) and completion id,
  // with the day (Europe/Rome) so that each reward has its own daily limit (AD_EXTRA below); a completion id is accepted in only one of the three tables (bookAdReward).
  'CREATE TABLE IF NOT EXISTS reward_ad_extra (user_id TEXT NOT NULL, ad_id TEXT NOT NULL, kind TEXT NOT NULL, day TEXT NOT NULL, claimed_at TEXT NOT NULL, career_id TEXT, device_id TEXT, PRIMARY KEY (user_id, ad_id))',
  'CREATE INDEX IF NOT EXISTS reward_ad_extra_day ON reward_ad_extra (user_id, kind, day)',
  // The migrations applied by the code (the ones that cannot be written as CREATE ... IF NOT EXISTS, such as a column added to a table that already exists).
  'CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS logos (user_id TEXT NOT NULL, party_id TEXT NOT NULL, version INTEGER NOT NULL, sha256 TEXT, mime TEXT, bytes INTEGER, width INTEGER, height INTEGER, name TEXT, origin TEXT, object_key TEXT, deleted_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, party_id))',
  // In-app purchases (migrations/0011_billing.sql has the same text, worker-billing.js): purchases, entitlements, funds credit ledger and the notifications received from Google Play.
  ...BILLING_SCHEMA, ...REWARDS_SCHEMA,
  // The global profile and the Politicando Pass (migrations/0020_reward_center_pass.sql has the same text; worker-profile.js, worker-pass.js).
  ...PROFILE_SCHEMA, ...PASS_SCHEMA, ...PROMO_SCHEMA,
  // The chests (migrations/0023_chests_chat.sql has the same text; worker-chests.js).
  ...CHESTS_SCHEMA,
  // The wheel and the bundle «Compra tutto» (migrations/0031_wheel_and_bundle.sql has the same text; worker-wheel.js, worker-bundle.js).
  ...WHEEL_SCHEMA, ...BUNDLE_SCHEMA,
  // The heartbeat of the periodic jobs (migrations/0033_recovery_and_jobs.sql has the same text; worker-jobs.js).
  ...JOBS_SCHEMA
];
let schemaReady = null;
// Migration «0006-rewards»: the columns that tables made by an earlier version of the rewards lack. The tables are read with PRAGMA table_info and a column is added ONLY when it is missing; any other error
// (a table that cannot be read, an ALTER that fails for a reason other than a column that another request has just added) is NOT ignored: schemaReady is reset and the request fails, so that nothing runs on a half-migrated schema.
// Nothing existing is altered or deleted: the rows stay as they were.
const columnsOf = async (db, table) => ((await db.prepare(`PRAGMA table_info(${table})`).all()).results ?? []).map(row => row.name);
async function migrateRewards(db) {
  for (const [table, wanted] of Object.entries({ ...REWARD_COLUMNS, ...LEDGER_COLUMNS })) {
    let have = await columnsOf(db, table);
    if (!have.length) throw new Error(`migrazione ${REWARD_MIGRATION}: la tabella ${table} non esiste`);
    for (const [name, ddl] of wanted) {
      if (have.includes(name)) continue;
      try { await db.prepare(`ALTER TABLE ${table} ADD COLUMN ${name} ${ddl}`).run(); }
      catch (error) { have = await columnsOf(db, table); if (!have.includes(name)) throw error; /* another request added it first */ }
    }
  }
  await db.prepare('INSERT OR IGNORE INTO schema_migrations (name, applied_at) VALUES (?, ?)').bind(REWARD_MIGRATION, new Date().toISOString()).run();
}
const ensureSchema = db => (schemaReady ??= db.batch(SCHEMA.map(sql => db.prepare(sql))).then(() => migrateRewards(db)).catch(error => { schemaReady = null; throw error; }));
const sha256 = async text => toHex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
async function proofHash(proof, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(String(proof)), 'PBKDF2', false, ['deriveBits']);
  return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations }, key, 256));
}
// What the service keeps only to work, and for as short a time as it needs: the connecting address of the attempts (a day at most, the window is 15 minutes), the sessions
// once they have expired (the 30 days of the privacy text) and the e-mail tokens once they have expired or been used. Whoever asks for a login, a registration or a deletion triggers it for everybody, and the daily schedule (wrangler.jsonc, triggers) does
// it even when nobody asks.
// The day of a moment in Europe/Rome (YYYY-MM-DD): the reference of the daily reward, the same as the game's (src/core/rewards-engine.js).
export function romeDay(moment = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(moment));
  const get = type => parts.find(item => item.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
// ----- the time played, merged across devices (reward_time) -----
const REWARD_DAILY_MS = 5 * 60_000;
// «benvenuto»: the thank-you reward of the update (src/core/welcome-reward.js) bound to the ACCOUNT, so that a reinstallation or cleared data on a device never grants it twice to the same account.
const COMMUNITY_REWARDS = ['instagram', 'tiktok', 'benvenuto'];
const AD_COMPLETION_ID = /^[\w.:|~-]{8,160}$/;
// The two newer rewards of the same video (src/data/simulation/funds-ad-rules.js): money for the treasury of the party and electoral preparation. NO reward of an ordinary video has a commercial limit, per day or in total.
const AD_EXTRA = ['tesoreria', 'preparazione'];
const passLevels = (env, db) => ids => passCards(env, db, ids);   // the level of the season on the cards of the profiles
// The technical guard against scripts: more completed videos in a minute than videos can physically be watched (they last 15–30 seconds, one at a time). A player never meets it; the completion is not lost, the game sends it again. (AD_PER_MINUTE is a plain variable: an infrastructure setting, raised by the checks that send many claims at once.)
const AD_PER_MINUTE = 8;
// A reward that is switched off on the Worker cannot be claimed whatever a client says (TikTok: off until the rules of the platform allow a reward for a follow; COMMUNITY_TIKTOK_ENABLED=1 turns it on).
const communityOn = (env, reward) => reward !== 'tiktok' || env.COMMUNITY_TIKTOK_ENABLED === '1';
// The weekly rotation of the prize of the day (src/data/rewards-center.js); DAILY_ROTATION=0 gives the 500 € of before every day.
const dailyRotation = env => String(env.DAILY_ROTATION ?? '1') !== '0';
const SPAN_KEEP_MS = 30 * 86_400_000;              // spans older than this are refused (and said so), and the detail of the older ones is folded into a total
const SPAN_MAX = 2000;                             // detail kept per row; the oldest are folded into folded_ms
const SPAN_LONGEST_MS = 6 * 3_600_000;             // a single span longer than this is not a span of play
const SPANS_PER_REQUEST = 50, REQUEST_BUDGET_MS = 24 * 3_600_000, CAREER_BASE_MAX = 1000 * 3_600_000, SKEW_MAX_MS = 36 * 3_600_000;
const REWARD_ID = /^[\w.|~-]{1,80}$/;
// Joins the spans that touch or overlap (no gap is ever added to the time): the same minute played on two devices is one minute.
export function mergeSpans(spans) {
  const sorted = spans.filter(span => span[1] > span[0]).map(span => [span[0], span[1]]).sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const span of sorted) { const last = out.at(-1); if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1]); else out.push(span); }
  return out;
}
// Cuts a span at the midnights of Rome, so that every day gets its own part: [[day, start, end], …].
function splitByDay(start, end) {
  const out = [];
  while (start < end) {
    const day = romeDay(start);
    if (romeDay(end - 1) === day) { out.push([day, start, end]); break; }
    let low = start, high = end - 1;
    while (high - low > 1) { const mid = Math.floor((low + high) / 2); if (romeDay(mid) === day) low = mid; else high = mid; }
    out.push([day, start, low + 1]); start = low + 1;
  }
  return out;
}
const sumSpans = spans => spans.reduce((sum, span) => sum + (span[1] - span[0]), 0);
// Adds spans to one scope of an account and returns its total. Optimistic: the row has a revision and a lost race is repeated (merging spans is idempotent, so repeating is safe).
async function rewardTimeAdd(db, userId, scope, spans, { base = 0, now = Date.now() } = {}) {
  for (let attempt = 0; attempt < 6; attempt++) {
    let row = await db.prepare('SELECT base_ms AS base, folded_ms AS folded, spans, rev FROM reward_time WHERE user_id = ? AND scope = ?').bind(userId, scope).first();
    if (!row) {
      if (!spans.length && !base) return 0;
      const created = await db.prepare('INSERT OR IGNORE INTO reward_time (user_id, scope, base_ms, folded_ms, spans, total_ms, rev, updated_at) VALUES (?, ?, ?, 0, ?, ?, 0, ?)').bind(userId, scope, base, '[]', base, new Date(now).toISOString()).run();
      row = { base, folded: 0, spans: '[]', rev: 0 };
      if (!(created?.meta?.changes > 0)) continue;
    }
    if (!spans.length) return row.base + row.folded + sumSpans(JSON.parse(row.spans));
    const merged = mergeSpans([...JSON.parse(row.spans), ...spans]);
    let folded = row.folded;
    const cut = now - SPAN_KEEP_MS;
    while (merged.length && (merged[0][1] < cut || merged.length > SPAN_MAX)) { folded += merged[0][1] - merged[0][0]; merged.shift(); }
    const total = row.base + folded + sumSpans(merged);
    const done = await db.prepare('UPDATE reward_time SET folded_ms = ?, spans = ?, total_ms = ?, rev = rev + 1, updated_at = ? WHERE user_id = ? AND scope = ? AND rev = ?').bind(folded, JSON.stringify(merged), total, new Date(now).toISOString(), userId, scope, row.rev).run();
    if (done?.meta?.changes > 0) return total;
  }
  throw new Error('reward-time-busy');
}
// The sequence numbers of a device that were applied, as sorted ranges [[from, to], …] (inclusive).
const inRanges = (ranges, n) => ranges.some(range => n >= range[0] && n <= range[1]);
function addToRanges(ranges, numbers) {
  const all = [...ranges.map(range => [range[0], range[1]]), ...numbers.map(n => [n, n])].sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const range of all) { const last = out.at(-1); if (last && range[0] <= last[1] + 1) last[1] = Math.max(last[1], range[1]); else out.push(range); }
  return out;
}
async function deviceRanges(db, userId, device) {
  const row = await db.prepare('SELECT ranges, rev FROM reward_devices WHERE user_id = ? AND device_id = ?').bind(userId, device).first();
  return row ? { ranges: JSON.parse(row.ranges), rev: row.rev } : { ranges: [], rev: -1 };
}
async function markApplied(db, userId, device, numbers, now) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const current = await deviceRanges(db, userId, device);
    const ranges = JSON.stringify(addToRanges(current.ranges, numbers));
    if (current.rev < 0) {
      const created = await db.prepare('INSERT OR IGNORE INTO reward_devices (user_id, device_id, ranges, rev, updated_at) VALUES (?, ?, ?, 0, ?)').bind(userId, device, ranges, new Date(now).toISOString()).run();
      if (created?.meta?.changes > 0) return;
    } else {
      const done = await db.prepare('UPDATE reward_devices SET ranges = ?, rev = rev + 1, updated_at = ? WHERE user_id = ? AND device_id = ? AND rev = ?').bind(ranges, new Date(now).toISOString(), userId, device, current.rev).run();
      if (done?.meta?.changes > 0) return;
    }
  }
  throw new Error('reward-time-busy');
}
// The request of a device: { device, now, spans: [{ q, c, s, e }], career: { id, baseMs }? }. q is the number the device gives the span (never reused), c its career, s and e the wall-clock milliseconds of the device;
// the Worker corrects them by the difference between its clock and the device's at the moment of the request. The answer says, for every span it examined, what became of it:
//   acked: applied now or already applied before (the device may forget them); rejected: [{ q, reason }] refused for good (invalid, expired) — never retried;
//   every span that is in neither list (more than 50 in the request, or beyond the 24 hours of one request) was NOT examined and stays with the device for the next request.
async function rewardTimeSync(db, userId, body, now = Date.now()) {
  const device = typeof body?.device === 'string' && REWARD_ID.test(body.device) ? body.device : null;
  const list = device && Array.isArray(body?.spans) ? body.spans.slice(0, SPANS_PER_REQUEST) : [];
  const offset = Number.isFinite(Number(body?.now)) && Math.abs(now - Number(body.now)) <= SKEW_MAX_MS ? now - Number(body.now) : 0;
  const known = list.length ? (await deviceRanges(db, userId, device)).ranges : [];
  const acked = [], rejected = [], fresh = [], byDay = new Map(), byCareer = new Map();
  let budget = REQUEST_BUDGET_MS;
  for (const item of list) {
    const q = Number(item?.q);
    if (!Number.isSafeInteger(q) || q < 0) continue;                        // without a number it cannot be acknowledged: not examined
    if (inRanges(known, q)) { acked.push(q); continue; }                    // already applied: acknowledged again, counted once
    const s = Number(item.s) + offset, e = Math.min(Number(item.e) + offset, now);
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s || e - s > SPAN_LONGEST_MS) { rejected.push({ q, reason: 'invalid' }); continue; }
    if (s < now - SPAN_KEEP_MS) { rejected.push({ q, reason: 'expired' }); continue; }
    if (e - s > budget) break;                                              // the rest waits for the next request
    budget -= e - s;
    const start = Math.round(s), end = Math.round(e);
    for (const [day, from, to] of splitByDay(start, end)) byDay.set(day, [...(byDay.get(day) ?? []), [from, to]]);
    if (typeof item.c === 'string' && REWARD_ID.test(item.c)) byCareer.set(item.c, [...(byCareer.get(item.c) ?? []), [start, end]]);
    fresh.push(q);
  }
  const today = romeDay(now);
  const days = {}, careers = {};
  for (const [day, spans] of byDay) days[day] = await rewardTimeAdd(db, userId, `d:${day}`, spans, { now });
  days[today] ??= await rewardTimeAdd(db, userId, `d:${today}`, [], { now });
  // the time the device already had in a career before the account counted it is the base of the row, taken once when the row is created (never again: later it would count twice what the spans hold)
  const asked = body?.career, askedId = typeof asked?.id === 'string' && REWARD_ID.test(asked.id) ? asked.id : null;
  const baseOf = id => id === askedId && Number.isFinite(Number(asked.baseMs)) ? Math.max(0, Math.min(CAREER_BASE_MAX, Math.floor(Number(asked.baseMs)))) : 0;
  for (const [career, spans] of byCareer) careers[career] = await rewardTimeAdd(db, userId, `c:${career}`, spans, { base: baseOf(career), now });
  if (askedId && !(askedId in careers)) careers[askedId] = await rewardTimeAdd(db, userId, `c:${askedId}`, [], { base: baseOf(askedId), now });
  // the spans are acknowledged only after their time is in the rows
  if (fresh.length) { await markApplied(db, userId, device, fresh, now); acked.push(...fresh); }
  return { day: today, dayMs: days[today] ?? 0, careers, acked, rejected };
}
// The blocks of 30 (political capital) and 60 (preparation) minutes of a career: authoritative. A block is recorded once for each account, career and number, and only if the merged time of the career reaches it.
const BLOCK_MINUTES = { capitale: 30, preparazione: 60 };
// The clients with the Reward Center (`deposit: true`): the Worker finds by itself the blocks the merged time of the career has completed and that nobody had, and puts each in the deposit. `paid` is what the save says it already
// credited by itself (a career played as a guest or with an older version): those blocks are recorded and never given again.
async function depositBlocks(db, userId, body) {
  const careerId = typeof body?.careerId === 'string' && REWARD_ID.test(body.careerId) ? body.careerId : null;
  if (!careerId) return { blocks: {} };
  const total = await rewardTimeAdd(db, userId, `c:${careerId}`, []), blocks = {}, issued = [];
  for (const [kind, minutes] of Object.entries(BLOCK_MINUTES)) {
    const reached = Math.min(20_000, Math.floor(total / (minutes * 60_000))), paid = Math.min(20_000, Math.max(0, Math.floor(Number(body?.paid?.[kind]) || 0)));
    const have = Number((await db.prepare('SELECT COALESCE(MAX(block), 0) AS n FROM reward_blocks WHERE user_id = ? AND career_id = ? AND kind = ?').bind(userId, careerId, kind).first())?.n ?? 0);
    const at = new Date().toISOString();
    // one row for the last block paid elsewhere is enough: the next ones are counted from the highest
    if (paid > have) await db.prepare('INSERT OR IGNORE INTO reward_blocks (user_id, career_id, kind, block, device_id, claimed_at) VALUES (?, ?, ?, ?, ?, ?)').bind(userId, careerId, kind, paid, null, at).run();
    for (let n = Math.max(have, paid) + 1; n <= reached && issued.length < 24; n++) {
      const voucher = await issueStatements(db, userId, blockVoucher(careerId, kind, n), { at });
      await db.batch([db.prepare('INSERT OR IGNORE INTO reward_blocks (user_id, career_id, kind, block, device_id, claimed_at) VALUES (?, ?, ?, ?, ?, ?)').bind(userId, careerId, kind, n, DEPOSIT, at), ...voucher.statements]);
      issued.push({ kind, n, ledgerId: voucher.ledgerId, minutes: n * minutes });
    }
    blocks[kind] = Math.max(have, paid, reached);
  }
  return { deposit: true, blocks, issued };
}
async function rewardBlocks(db, userId, body) {
  const careerId = typeof body?.careerId === 'string' && REWARD_ID.test(body.careerId) ? body.careerId : null;
  const device = typeof body?.device === 'string' && REWARD_ID.test(body.device) ? body.device : null;
  if (!careerId) return { results: [] };
  const total = await rewardTimeAdd(db, userId, `c:${careerId}`, []);
  const results = [];
  for (const claim of (Array.isArray(body?.claims) ? body.claims : []).slice(0, 40)) {
    const minutes = BLOCK_MINUTES[claim?.kind], n = Number(claim?.n);
    if (!minutes || !Number.isSafeInteger(n) || n < 1) { results.push({ kind: claim?.kind, n: claim?.n, status: 'invalid' }); continue; }
    if (total < n * minutes * 60_000) { results.push({ kind: claim.kind, n, status: 'short' }); continue; }
    const written = await db.prepare('INSERT OR IGNORE INTO reward_blocks (user_id, career_id, kind, block, device_id, claimed_at) VALUES (?, ?, ?, ?, ?, ?)').bind(userId, careerId, claim.kind, n, device, new Date().toISOString()).run();
    if (written?.meta?.changes > 0) { results.push({ kind: claim.kind, n, status: 'first' }); continue; }
    const row = await db.prepare('SELECT device_id AS deviceId FROM reward_blocks WHERE user_id = ? AND career_id = ? AND kind = ? AND block = ?').bind(userId, careerId, claim.kind, n).first();
    results.push({ kind: claim.kind, n, status: 'recorded', mine: Boolean(device && row?.deviceId === device) });
  }
  return { results };
}
async function cleanupExpired(db, now = Date.now()) {
  const attempts = await db.prepare('DELETE FROM attempts WHERE window_start < ?').bind(now - 86_400_000).run();
  const sessions = await db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now).run();
  await db.prepare('DELETE FROM session_renewals WHERE new_hash NOT IN (SELECT token_hash FROM sessions)').run().catch(() => null);
  const tokens = await db.prepare('DELETE FROM email_tokens WHERE expires_at < ? OR used_at IS NOT NULL AND expires_at < ?').bind(now - 86_400_000, now).run();
  // the claims of the daily reward are kept two months (the day is the key, nothing else is needed after it)
  await db.prepare('DELETE FROM reward_claims WHERE day < ?').bind(romeDay(now - 62 * 86_400_000)).run().catch(() => null);
  await db.prepare("DELETE FROM reward_time WHERE scope LIKE 'd:%' AND scope < ?").bind(`d:${romeDay(now - 62 * 86_400_000)}`).run().catch(() => null);
  await purgePromos(db, now).catch(() => null);
  await db.prepare('DELETE FROM reward_ads WHERE day < ?').bind(romeDay(now - 62 * 86_400_000)).run().catch(() => null);
  await db.prepare('DELETE FROM reward_ad_funds WHERE claimed_at < ?').bind(new Date(now - 62 * 86_400_000).toISOString()).run().catch(() => null);
  await db.prepare('DELETE FROM reward_ad_extra WHERE claimed_at < ?').bind(new Date(now - 62 * 86_400_000).toISOString()).run().catch(() => null);
  await db.prepare('DELETE FROM reward_devices WHERE updated_at < ?').bind(new Date(now - 90 * 86_400_000).toISOString()).run().catch(() => null);
  return { attempts: attempts?.meta?.changes ?? 0, sessions: sessions?.meta?.changes ?? 0, tokens: tokens?.meta?.changes ?? 0 };
}
// The limit of one kind of request from one address (or one subject, such as a mail address: only its hash is kept): `fail()` books a wrong attempt, `record()` an event that succeeded and is limited anyway (a new account); `clear()` forgets it.
async function accountGuard(db, request, scope, limit = ACCOUNT_FAILURES, clean = true, subject = null) {
  const key = `${scope}:${subject ?? request.headers.get('cf-connecting-ip') ?? 'locale'}`;
  const now = Date.now();
  if (clean) await cleanupExpired(db, now);
  const row = await db.prepare('SELECT count, window_start FROM attempts WHERE key = ?').bind(key).first();
  const fresh = !row || now - row.window_start > 15 * 60_000;
  const count = () => db.prepare('INSERT INTO attempts (key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = CASE WHEN ? - window_start > 900000 THEN 1 ELSE count + 1 END, window_start = CASE WHEN ? - window_start > 900000 THEN ? ELSE window_start END').bind(key, now, now, now, now).run();
  return { blocked: !fresh && row.count >= limit, fail: count, record: count, clear: () => db.prepare('DELETE FROM attempts WHERE key = ?').bind(key).run() };
}
// ---------- account security: recovery code, change of password, other devices ----------
// The code is shown once and only its SHA-256 is kept (80 random bits: nothing to guess). One per account; a new password, however it was chosen, cancels it.
const ensureRecovery = db => db.prepare(RECOVERY_SCHEMA[0]).run();
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 32 letters and figures that cannot be mistaken for one another
const newRecoveryCode = () => [...crypto.getRandomValues(new Uint8Array(16))].map((byte, index) => `${index && index % 4 === 0 ? '-' : ''}${RECOVERY_ALPHABET[byte % 32]}`).join('');
const recoveryCodeOf = value => String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 32);
const subjectOf = async value => (await sha256(value)).slice(0, 32);
// A new password: the hash changes, every other session ends, pending reset links and the recovery code stop working. `keep`: the session that asked (none after a recovery).
async function setPassword(db, userId, proof, keep = null) {
  const salt = randomToken(16);
  await db.batch([db.prepare('UPDATE users SET salt = ?, hash = ?, iterations = ? WHERE id = ?').bind(salt, await proofHash(proof, salt, 5000), 5000, userId), db.prepare('DELETE FROM email_tokens WHERE user_id = ? AND purpose = ?').bind(userId, 'reset')]);
  await ensureRecovery(db); await db.prepare('DELETE FROM account_recovery WHERE user_id = ?').bind(userId).run();
  return endSessions(db, userId, keep);
}
async function endSessions(db, userId, keep = null) {
  const { results } = await db.prepare('SELECT token_hash AS tokenHash FROM sessions WHERE user_id = ?').bind(userId).all();
  const gone = (results ?? []).map(row => row.tokenHash).filter(hash => hash !== keep);
  for (const hash of gone) { await db.batch([db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(hash), db.prepare('DELETE FROM session_renewals WHERE new_hash = ? OR old_hash = ?').bind(hash, hash)]); await forgetSession(db, hash); }
  return gone.length;
}
async function openSession(db, userId) {
  const token = randomToken(32);
  await db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').bind(await sha256(token), userId, new Date().toISOString(), Date.now() + ACCOUNT_SESSION_DAYS * 86_400_000).run();
  return token;
}
// ---------- the owner's statistics ----------
// What is counted and why: the ACCOUNTS (a registered player), nothing else. A day of activity is «this account signed in or used its online saves on this day» (Europe/Rome); the row holds the account
// and the day, no address, no device, no user agent, no content of the game. Players with no account are not counted (nothing identifies them, and nothing is added to identify them). Rows older than
// ACTIVITY_KEEP_DAYS go away; the rows of an account go with the account. Writing is OFF until the owner sets ADMIN_STATS=on, after the privacy notice has been updated (docs/statistiche-admin.md).
export const statsOn = env => env?.ADMIN_STATS === 'on';
let activityPurgedDay = null;
export async function noteActivity(env, db, userId, now = Date.now()) {
  if (!statsOn(env) || !db || !userId) return false;
  try {
    const day = romeDay(now);
    await db.prepare('INSERT OR IGNORE INTO activity_days (user_id, day) VALUES (?, ?)').bind(userId, day).run();
    if (activityPurgedDay !== day) { activityPurgedDay = day; await db.prepare('DELETE FROM activity_days WHERE day < ?').bind(romeDay(now - ACTIVITY_KEEP_DAYS * 86400000)).run(); }
    return true;
  } catch { return false; }   // the statistics never break the service
}
const addDaysIso = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const STORES = ['google-play', 'app-store'];
// The figures for the owner: accounts (total and new by day), the active accounts per day with the rolling week (7 days) and month (30 days), the installs typed in from the stores. Nothing else.
export async function adminStats(env, db, { now = Date.now(), days = 90 } = {}) {
  const today = romeDay(now);
  const span = Math.min(366, Math.max(7, Math.floor(days)));
  const from = addDaysIso(today, -(span - 1));
  const accounts = (await db.prepare('SELECT COUNT(*) AS n FROM users').first())?.n ?? 0;
  const created = (await db.prepare('SELECT created_at AS at FROM users WHERE created_at >= ?').bind(new Date(Date.parse(`${from}T00:00:00Z`) - 86400000).toISOString()).all()).results ?? [];
  const joined = new Map();
  for (const row of created) { const day = romeDay(Date.parse(row.at)); joined.set(day, (joined.get(day) ?? 0) + 1); }
  const series = [];
  let activity = { enabled: statsOn(env), series: [], current: null, note: statsOn(env) ? 'Conta gli account che hanno aperto una sessione o usato i salvataggi online nel giorno (fuso Europe/Rome). I giocatori senza account non sono contati.' : 'La raccolta dell’attività è spenta (ADMIN_STATS non è «on»): nessun dato di attività viene scritto finché il titolare non la attiva dopo l’informativa.' };
  if (statsOn(env)) {
    const rows = (await db.prepare("WITH RECURSIVE d(day) AS (SELECT ? UNION ALL SELECT date(day, '+1 day') FROM d WHERE day < ?) SELECT d.day AS day, (SELECT COUNT(*) FROM activity_days a WHERE a.day = d.day) AS dau, (SELECT COUNT(DISTINCT a.user_id) FROM activity_days a WHERE a.day > date(d.day, '-7 day') AND a.day <= d.day) AS wau, (SELECT COUNT(DISTINCT a.user_id) FROM activity_days a WHERE a.day > date(d.day, '-30 day') AND a.day <= d.day) AS mau FROM d ORDER BY d.day").bind(from, today).all()).results ?? [];
    activity.series = rows.map(row => ({ day: row.day, dau: row.dau, wau: row.wau, mau: row.mau }));
    activity.current = activity.series.at(-1) ?? null;
  }
  let day = from;
  while (day <= today) { series.push({ day, newAccounts: joined.get(day) ?? 0 }); day = addDaysIso(day, 1); }
  const installs = ((await db.prepare('SELECT day, store, installs, source, recorded_at AS recordedAt FROM store_installs WHERE day >= ? ORDER BY day DESC, store').bind(from).all()).results ?? []);
  const installTotals = Object.fromEntries(STORES.map(store => [store, installs.filter(row => row.store === store).reduce((sum, row) => sum + row.installs, 0)]));
  // The careers saved online (only those: a career kept in the browser without an account is not known to the server): how many, how they stand, the difficulty and the game mode written in the meta of the save. Nothing that names a person, a party or a place.
  const metas = ((await db.prepare('SELECT meta, updated_at AS at FROM saves').all()).results ?? []).map(row => { let meta = {}; try { meta = JSON.parse(row.meta ?? '{}') ?? {}; } catch { /* a save without readable meta counts as «unknown» */ } return { status: typeof meta.status === 'string' ? meta.status : null, difficulty: typeof meta.difficulty === 'string' ? meta.difficulty : null, gameMode: typeof meta.gameMode === 'string' ? meta.gameMode : null, at: row.at }; });
  const tally = key => { const out = {}; for (const meta of metas) { const value = meta[key] ?? 'non indicato'; out[value] = (out[value] ?? 0) + 1; } return out; };
  const since = n => metas.filter(meta => meta.at && Date.parse(meta.at) >= now - n * 86400000).length;
  const careers = { online: metas.length, ended: metas.filter(meta => meta.status === 'ended').length, active: metas.filter(meta => meta.status && meta.status !== 'ended').length, byDifficulty: tally('difficulty'), byGameMode: tally('gameMode'), savedLast7Days: since(7), savedLast30Days: since(30),
    note: 'Sono le carriere salvate online con un account (una per salvataggio). Le carriere create e giocate solo nel browser, senza account, non arrivano al server e non sono contate; non c’è un contatore delle carriere create: «completate» sono quelle online con stato «ended».' };
  // What the figures can and cannot tell: every metric asked for is listed with its source, or with the reason it is not there (nothing is made up).
  const coverage = [
    { id: 'account', label: 'Account registrati e nuovi', available: true, source: 'tabella degli account (data di creazione)' },
    { id: 'dau-wau-mau', label: 'Utenti attivi giornalieri, settimanali, mensili (DAU/WAU/MAU)', available: statsOn(env), source: 'giorni di attività degli account', note: statsOn(env) ? null : 'La raccolta è spenta (ADMIN_STATS non è «on»): serve prima la base giuridica e l’informativa.' },
    { id: 'sessioni', label: 'Sessioni', available: false, note: 'Il server conta i giorni in cui un account è attivo, non le singole sessioni: non si conta altro per minimizzare i dati.' },
    { id: 'installazioni', label: 'Installazioni', available: true, source: 'cifre inserite a mano dal titolare con la fonte', note: 'Nessun conteggio automatico: servono le credenziali dei report degli store.' },
    { id: 'carriere-online', label: 'Carriere salvate online e completate', available: true, source: 'metadati dei salvataggi online' },
    { id: 'carriere-create', label: 'Carriere create (anche senza account)', available: false, note: 'Non c’è un contatore: chi gioca senza account non invia nulla al server.' },
    { id: 'modalita', label: 'Modalità di gioco', available: metas.some(meta => meta.gameMode), source: 'metadati dei salvataggi online', note: metas.some(meta => meta.gameMode) ? 'Solo per i salvataggi scritti dopo l’introduzione del dato.' : 'I salvataggi online esistenti non indicano ancora la modalità.' },
    { id: 'elezioni', label: 'Elezioni simulate', available: false, note: 'Non sono raccolte: occorrerebbe un evento di gioco inviato al server, che richiede una decisione sull’informativa.' },
    { id: 'funzioni', label: 'Uso delle funzioni', available: false, note: 'Non è raccolto: nessuna analitica di prodotto è attiva.' }
  ];
  return { generatedAt: new Date(now).toISOString(), days: span, accounts: { total: accounts, newInPeriod: [...joined.values()].reduce((a, b) => a + b, 0), series }, activity, careers, coverage, installs: { rows: installs, totals: installTotals, note: 'Le installazioni non si possono dedurre dal gioco: sono le cifre di Google Play Console e App Store Connect, inserite a mano dal titolare con la fonte.' } };
}
export async function recordInstalls(db, { day, store, installs, source }, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day)) || day > romeDay(now)) throw Object.assign(new Error('Giorno non valido.'), { status: 400 });
  if (!STORES.includes(store)) throw Object.assign(new Error('Store non valido.'), { status: 400 });
  if (!Number.isInteger(installs) || installs < 0 || installs > 10_000_000) throw Object.assign(new Error('Numero di installazioni non valido.'), { status: 400 });
  const origin = String(source ?? '').trim().slice(0, 120);
  if (origin.length < 4) throw Object.assign(new Error('Indica la fonte della cifra (per esempio «Play Console, report del giorno»).'), { status: 400 });
  await db.prepare('INSERT INTO store_installs (day, store, installs, source, recorded_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(day, store) DO UPDATE SET installs = excluded.installs, source = excluded.source, recorded_at = excluded.recorded_at').bind(day, store, installs, origin, new Date(now).toISOString()).run();
  return { day, store, installs, source: origin };
}
async function accountOf(db, request) {
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!/^[\da-f]{64}$/.test(token)) return null;
  const row = await db.prepare('SELECT users.id AS id, users.username AS username, users.created_at AS createdAt, sessions.token_hash AS tokenHash, session_renewals.old_hash AS replaces FROM sessions JOIN users ON users.id = sessions.user_id LEFT JOIN session_renewals ON session_renewals.new_hash = sessions.token_hash WHERE sessions.token_hash = ? AND sessions.expires_at > ?').bind(await sha256(token), Date.now()).first();
  if (!row) return null;
  const { replaces, ...account } = row;
  // the first request made with a renewed session proves that the device has it: only now the old one stops working (its phone notifications follow)
  if (replaces) await db.batch([
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(replaces),
    db.prepare('DELETE FROM session_renewals WHERE new_hash = ?').bind(account.tokenHash)
  ]).then(() => db.prepare('UPDATE push_devices SET session_hash = ? WHERE session_hash = ?').bind(account.tokenHash, replaces).run()).catch(() => null);
  return account;
}
const cleanMeta = meta => {
  const value = meta && typeof meta === 'object' ? meta : {};
  const text = key => typeof value[key] === 'string' ? value[key].slice(0, 120) : null;
  return { player: text('player'), role: text('role'), party: text('party'), partyId: text('partyId'), gameDate: text('gameDate'), status: text('status'), difficulty: text('difficulty'), gameMode: text('gameMode'), week: Number.isFinite(value.week) ? value.week : null,
    // the note of the player, the place and the drawn look of the career (the card of «Carica partita»); a save made before them has none
    title: text('title'), territory: text('territory'), note: typeof value.note === 'string' ? value.note.replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, 200) || null : null, avatar: cleanLook(value.avatar) };
};
// The drawn look only (short option ids and the small numbers of the proportions): never a photo, never free text.
function cleanLook(look) {
  if (!look || typeof look !== 'object' || Array.isArray(look)) return null;
  const out = Object.fromEntries(Object.entries(look).filter(([key, value]) => /^[a-z]{2,16}$/i.test(key) && typeof value === 'string' && /^[a-z0-9-]{1,32}$/i.test(value)).slice(0, 24));
  if (look.shape && typeof look.shape === 'object') { const shape = Object.fromEntries(Object.entries(look.shape).filter(([key, value]) => /^[a-z]{2,16}$/i.test(key) && Number.isFinite(value) && Math.abs(value) <= 100).slice(0, 12)); if (Object.keys(shape).length) out.shape = shape; }
  return Object.keys(out).length ? out : null;
}

// ---------- the content of a save ----------
// The slot of a career: the same rule as the browser (slotForCareer in account-sync.js), so that a slot can only hold the career it is named after.
const slotOfCareer = careerId => `c-${String(careerId ?? 'carriera').toLowerCase().replace(/[^a-z0-9]/g, '')}`.slice(0, 40);
async function unpackSave(data, encoding) {
  if (encoding === 'json') return JSON.parse(data);
  const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const decoder = new TextDecoder();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    if (text.length > MAX_UNPACKED_CHARS) { await reader.cancel(); throw new Error('Salvataggio troppo grande una volta decompresso.'); }
  }
  return JSON.parse(text + decoder.decode());
}
// What the content says about itself: which career, how far it got. null = not a career the game could have written.
// The progress is read exactly like the browser does (storage.js, compareSaveProgress): date, week of the game, week number, elections held.
function saveInfo(state) {
  const careerId = state?.career?.id;
  const date = state?.clock?.currentDate;
  if (typeof careerId !== 'string' || !careerId || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(date)) return null;
  const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;
  const progress = [date.slice(0, 10), num(state?.game?.week?.index), num(state?.game?.week?.number), Array.isArray(state?.career?.electionHistory) ? state.career.electionHistory.length : 0];
  return { careerId, slot: slotOfCareer(careerId), progress, localRevision: Number.isSafeInteger(state?.saveMeta?.revision) ? state.saveMeta.revision : null };
}
function compareProgress(a, b) {
  for (let index = 0; index < 4; index++) {
    if (a[index] === b[index]) continue;
    return (index === 0 ? String(a[index]) > String(b[index]) : Number(a[index]) > Number(b[index])) ? 1 : -1;
  }
  return 0;
}
const LAB_SAVE_REFUSAL = { error: 'Questa carriera è stata modificata con il Test Lab: non può stare nell’archivio online.', code: 'lab-save' };
const labRefused = (env, decoded) => decoded.lab === true && String(env.TEST_LAB_ENABLED ?? '') !== '1';
async function decodeIncoming(body) {
  if (!body || typeof body.data !== 'string' || !['json', 'gzip-base64'].includes(body.encoding) || body.data.length > MAX_SAVE_CHARS) return { error: 'Salvataggio non valido.', code: 'invalid-save' };
  let state;
  try { state = await unpackSave(body.data, body.encoding); } catch { return { error: 'Il contenuto del salvataggio non è leggibile.', code: 'invalid-save' }; }
  const info = saveInfo(state);
  if (!info) return { error: 'Il salvataggio non è una carriera del gioco: non lo si può mettere online.', code: 'invalid-save' };
  return { info, state, lab: state?.lab != null && typeof state.lab === 'object' };
}
// The state kept for a slot: the counter of the revisions (it survives a delete) and what the content says. Legacy rows (saved before protocol 2) have no state, so it is read from the content kept online.
async function slotState(db, userId, slot, current) {
  const row = await db.prepare('SELECT career_id AS careerId, progress, last_revision AS lastRevision FROM save_state WHERE user_id = ? AND slot = ?').bind(userId, slot).first();
  const lastRevision = Math.max(row?.lastRevision ?? 0, current?.revision ?? 0);
  if (!current) return { careerId: null, progress: null, lastRevision };
  if (row?.progress && row.careerId) return { careerId: row.careerId, progress: JSON.parse(row.progress), lastRevision };
  const stored = await db.prepare('SELECT data, encoding FROM saves WHERE user_id = ? AND slot = ?').bind(userId, slot).first();
  let info = null;
  try { info = saveInfo(await unpackSave(stored.data, stored.encoding)); } catch { /* an unreadable legacy row has no progress: it can only be replaced on purpose */ }
  return { careerId: info?.careerId ?? null, progress: info?.progress ?? null, lastRevision };
}
const remoteOf = row => row ? { revision: row.revision, updatedAt: row.updatedAt, meta: JSON.parse(row.meta ?? '{}') } : null;
async function currentRow(db, userId, slot) {
  return db.prepare('SELECT revision, updated_at AS updatedAt, meta FROM saves WHERE user_id = ? AND slot = ?').bind(userId, slot).first();
}
// One atomic batch: the version replaced goes to the history, the new one is written only if the revision is still the one that was read (compare-and-swap), and the kept state follows
// only if that write happened. If another request wrote first, none of the statements changes anything.
async function writeSave(db, account, slot, { current, info, body, reason, lastRevision, origin }) {
  const revision = Math.max(current?.revision ?? 0, lastRevision ?? 0) + 1;
  const updatedAt = new Date().toISOString();
  const name = String(body.name ?? '').slice(0, 80) || null, meta = JSON.stringify(cleanMeta(body.meta));
  const statements = [];
  if (current) {
    statements.push(db.prepare('INSERT INTO save_history (user_id, slot, revision, name, meta, data, encoding, size, progress, saved_at, archived_at, reason) SELECT s.user_id, s.slot, s.revision, s.name, s.meta, s.data, s.encoding, s.size, (SELECT progress FROM save_state WHERE user_id = s.user_id AND slot = s.slot), s.updated_at, ?, ? FROM saves s WHERE s.user_id = ? AND s.slot = ? AND s.revision = ?').bind(updatedAt, reason, account.id, slot, current.revision));
    statements.push(db.prepare('UPDATE saves SET name = ?, meta = ?, data = ?, encoding = ?, revision = ?, size = ?, updated_at = ? WHERE user_id = ? AND slot = ? AND revision = ?').bind(name, meta, body.data, body.encoding, revision, body.data.length, updatedAt, account.id, slot, current.revision));
  } else {
    statements.push(db.prepare('SELECT 1').bind());
    statements.push(db.prepare('INSERT INTO saves (user_id, slot, name, meta, data, encoding, revision, size, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, slot) DO NOTHING').bind(account.id, slot, name, meta, body.data, body.encoding, revision, body.data.length, updatedAt));
  }
  statements.push(db.prepare('INSERT INTO save_state (user_id, slot, career_id, progress, last_revision, origin, updated_at) SELECT ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM saves WHERE user_id = ? AND slot = ? AND revision = ? AND updated_at = ?) ON CONFLICT(user_id, slot) DO UPDATE SET career_id = excluded.career_id, progress = excluded.progress, last_revision = excluded.last_revision, origin = excluded.origin, updated_at = excluded.updated_at').bind(account.id, slot, info.careerId, JSON.stringify(info.progress), revision, JSON.stringify(origin), updatedAt, account.id, slot, revision, updatedAt));
  // The history keeps the last versions replaced, and apart the ones replaced on purpose (a restore): they are never pushed out by routine saves.
  statements.push(db.prepare(`DELETE FROM save_history WHERE user_id = ? AND slot = ? AND reason != 'ripristino' AND id NOT IN (SELECT id FROM save_history WHERE user_id = ? AND slot = ? AND reason != 'ripristino' ORDER BY id DESC LIMIT ${HISTORY_KEEP})`).bind(account.id, slot, account.id, slot));
  statements.push(db.prepare(`DELETE FROM save_history WHERE user_id = ? AND slot = ? AND reason = 'ripristino' AND id NOT IN (SELECT id FROM save_history WHERE user_id = ? AND slot = ? AND reason = 'ripristino' ORDER BY id DESC LIMIT ${HISTORY_KEEP})`).bind(account.id, slot, account.id, slot));
  const results = await db.batch(statements);
  const written = results[1]?.meta?.changes > 0;
  return { written, revision, updatedAt };
}
// What the copy just written proves (the facts for the deposit, the achievements, the Pass). The save is already safe: nothing here can make it fail.
async function readCareer(env, db, userId, decoded, slot, revision) {
  try { const out = await afterCareerSaved(db, userId, decoded.state, slot, { lab: decoded.lab }); await passAfterSave(env, db, userId, out && { ...out, saveRef: `${slot}:${revision}` }); return out?.unlocked?.length ? { unlocked: out.unlocked } : {}; }
  catch (error) { console.error('readCareer', String(error?.message ?? error).slice(0, 120)); return {}; }
}
const conflictAnswer = async (request, db, account, slot, extra = {}) => json(request, { error: 'Questo salvataggio è stato aggiornato da un altro dispositivo.', conflict: true, ...extra, remote: remoteOf(await currentRow(db, account.id, slot)) }, 409);

// ---------- e-mail (verification, recovery of the password, notice of inactivity) ----------
// Messages leave through a Google Apps Script gateway (a web app that sends from the owner's Gmail): EMAIL_GATEWAY_URL is a plain variable, EMAIL_GATEWAY_SECRET a Worker secret equal to the
// gateway's SHARED_SECRET. Nothing is simulated: a message counts as sent only when the gateway answers 200 with `{ "ok": true }`. Without both settings nothing is sent and the service says so
// (/api/account/status). `env.EMAIL_SEND` is a hook only for tests that run the Worker in process: a Worker's secrets and variables are strings, so it cannot be set in production.
// The gateway only accepts the subjects listed here (its allow-list must contain exactly these); the secret is never logged or put in an error message.
const GATEWAY_TIMEOUT_MS = 15_000; // (EMAIL_GATEWAY_TIMEOUT_MS only lets a test shorten it)
const mailConfigured = env => typeof env.EMAIL_SEND === 'function' || Boolean(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(String(env.EMAIL_GATEWAY_URL ?? '')) && env.EMAIL_GATEWAY_SECRET);
const mailError = (message, code) => Object.assign(new Error(message), { code });
async function sendMail(env, { to, subject, text }) {
  if (typeof env.EMAIL_SEND === 'function') return env.EMAIL_SEND({ to, subject, text });
  if (!mailConfigured(env)) throw mailError('Invio email non configurato.', 'email-not-configured');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Number(env.EMAIL_GATEWAY_TIMEOUT_MS) || GATEWAY_TIMEOUT_MS);
  let response;
  try {
    // Google answers the POST with a redirect to the page that holds the script's output: fetch follows it (and reads the result with a GET, as Apps Script web apps expect).
    response = await fetch(env.EMAIL_GATEWAY_URL, { method: 'POST', redirect: 'follow', signal: controller.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ secret: env.EMAIL_GATEWAY_SECRET, action: 'sendMail', to, subject, text }) });
  } catch (error) {
    throw mailError(error?.name === 'AbortError' ? 'Il gateway email non ha risposto in tempo.' : 'Il gateway email non è raggiungibile.', 'email-gateway-unreachable');
  } finally { clearTimeout(timer); }
  if (!response.ok) throw mailError(`Il gateway email ha risposto ${response.status}.`, 'email-gateway-http');
  let body;
  try { body = JSON.parse(await response.text()); } catch { throw mailError('Risposta del gateway email non valida.', 'email-gateway-invalid'); }
  if (!body || typeof body !== 'object' || body.ok !== true) throw mailError('Il gateway email non ha confermato l’invio.', 'email-gateway-rejected');
}
// Everything of one account, in one D1 batch (all or nothing): saves, their history, the address, tokens, sessions, the notice of inactivity and the account. Used by the deletion the player asks for
// and by the retention of inactive accounts (which is switched off, see below).
async function deleteAccountData(db, userId) {
  await ensureRecovery(db); await db.prepare('DELETE FROM account_recovery WHERE user_id = ?').bind(userId).run();
  await db.batch([
    db.prepare('DELETE FROM saves WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM save_history WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM save_state WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM email_tokens WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM user_emails WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM session_renewals WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM activity_days WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM logos WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM reward_claims WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM reward_time WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM reward_devices WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM reward_blocks WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM reward_community WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM reward_ads WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM reward_ad_funds WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM reward_ad_extra WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM entitlements WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM credit_ledger WHERE user_id = ?').bind(userId),
    ...[...REWARDS_TABLES, ...PROFILE_TABLES, ...PASS_TABLES, ...CHESTS_TABLES, ...WHEEL_TABLES, ...BUNDLE_TABLES, ...PROMO_TABLES].map(table => db.prepare(`DELETE FROM ${table} WHERE user_id = ?`).bind(userId)),
    db.prepare('DELETE FROM purchases WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM purchase_apple WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM users WHERE id = ?').bind(userId)
  ]);
  // the table of the notices exists only once the retention has run (it never does while it is off): nothing to delete when it is not there
  await db.prepare('DELETE FROM retention_notices WHERE user_id = ?').bind(userId).run().catch(() => null);
  await purgeMultiplayerUser(db, userId, new Date().toISOString());   // multiplayer: matches, plans, events, friends, challenges, ranking, tournaments (shared matches keep the result, with no personal data of the leaver)
  await purgeUserPush(db, userId);   // devices, preferences and queued notifications (tables that exist only once the push is used)
}

// ---------- retention of inactive accounts: SWITCHED OFF ----------
// The aim is to delete an account after 12 months without activity, with a notice first. The notice can only reach whoever has a VERIFIED e-mail address, and the e-mail channel is not
// configured yet (docs/account-email.md): so nothing runs. `retentionState` says whether the procedure may run at all and why not; `planRetention` only reads (it is the report the owner can
// look at: who would be warned, who would be deleted, who cannot be warned); `runRetention` acts only when ALL of this holds: RETENTION_ENABLED is "1", the mail provider is configured and
// RETENTION_NOTICE_TESTED is "1" (set by the owner after a real notice was received). An account with no verified address is never deleted by the procedure (it cannot be warned).
// "Activity" is read from what the tables hold (a save written, a session opened, the account created): a session older than its 30 days is gone, so a login that saved nothing is not counted after that.
// The steps: 1) notice (e-mail, with the date of deletion, 30 days ahead); 2) after the 30 days, if there has been no activity since the notice, one deletion (deleteAccountData); a notice that was sent
// but not delivered (the provider failed) is not recorded, so the account is warned again at the next run and never deleted without a notice on record.
// For the owner's offline tool (scripts/admin-credential-record.mjs): the same record the Worker writes.
export async function adminCredentialRecord(pin) {
  const salt = randomToken(12);
  return { salt, hash: await pinHash(pin, salt), since: new Date().toISOString(), epoch: randomToken(8) };
}
export function retentionState(env) {
  const reasons = [];
  if (env.RETENTION_ENABLED !== '1') reasons.push('RETENTION_ENABLED non è «1»: la procedura è spenta.');
  if (!mailConfigured(env)) reasons.push('Il canale e-mail non è configurato: non si può inviare il preavviso.');
  if (env.RETENTION_NOTICE_TESTED !== '1') reasons.push('RETENTION_NOTICE_TESTED non è «1»: il preavviso non è stato provato con una ricezione reale.');
  return { enabled: reasons.length === 0, reasons };
}
const monthsBack = (now, months) => { const date = new Date(now); date.setUTCMonth(date.getUTCMonth() - months); return date.getTime(); };
export async function planRetention(db, now = Date.now()) {
  const table = await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'retention_notices'").first().catch(() => null);
  const users = (await db.prepare('SELECT u.id AS id, u.username AS username, u.created_at AS createdAt, (SELECT MAX(created_at) FROM sessions s WHERE s.user_id = u.id) AS lastSession, (SELECT MAX(updated_at) FROM saves v WHERE v.user_id = u.id) AS lastSave, (SELECT email_norm FROM user_emails e WHERE e.user_id = u.id AND e.verified_at IS NOT NULL) AS email FROM users u').all()).results ?? [];
  const notices = new Map(table ? ((await db.prepare('SELECT user_id AS userId, sent_at AS sentAt FROM retention_notices').all()).results ?? []).map(row => [row.userId, row.sentAt]) : []);
  const limit = monthsBack(now, RETENTION.inactivityMonths);
  const rows = [];
  for (const user of users) {
    const last = Math.max(...[user.createdAt, user.lastSession, user.lastSave].filter(Boolean).map(value => Date.parse(value)).filter(Number.isFinite));
    const noticeAt = notices.has(user.id) ? Date.parse(notices.get(user.id)) : null;
    // inactive for the whole period; a notice counts only if it was sent AFTER the last activity (so an account that came back and fell silent again is warned again)
    let action = 'attivo';
    if (last < limit) {
      if (!user.email) action = 'non-avvisabile';
      else if (noticeAt === null || last >= noticeAt) action = 'avvisare';
      else action = now - noticeAt >= RETENTION.noticeDays * 86_400_000 ? 'eliminare' : 'in-preavviso';
    }
    rows.push({ id: user.id, username: user.username, lastActivity: new Date(last).toISOString(), hasVerifiedEmail: Boolean(user.email), email: user.email ?? null, noticeSentAt: noticeAt === null ? null : new Date(noticeAt).toISOString(), action });
  }
  return rows;
}
export async function runRetention(env, now = Date.now()) {
  const state = retentionState(env);
  if (!state.enabled) return { ran: false, reasons: state.reasons, warned: 0, deleted: 0 };
  const db = env.ACCOUNTS;
  await ensureSchema(db);
  await db.prepare('CREATE TABLE IF NOT EXISTS retention_notices (user_id TEXT PRIMARY KEY, sent_at TEXT NOT NULL, activity_at TEXT NOT NULL)').run();
  const rows = await planRetention(db, now);
  let warned = 0, deleted = 0;
  const base = String(env.PUBLIC_BASE_URL ?? '').replace(/\/+$/, '');
  for (const row of rows.filter(item => item.action === 'avvisare').slice(0, RETENTION.batch)) {
    const deadline = new Date(now + RETENTION.noticeDays * 86_400_000).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    try {
      await sendMail(env, { to: row.email, subject: MAIL_SUBJECTS.retention, text: `Ciao ${row.username},\n\nil tuo account di POLITICANDO 2026 non è usato da oltre ${RETENTION.inactivityMonths} mesi. Se non lo usi entro il ${deadline}, l’account e i salvataggi online verranno eliminati.\n\nPer tenerlo basta aprire il gioco${base ? ` (${base})` : ''}, accedere e giocare o salvare una partita.\n\nSe non vuoi più l’account puoi anche eliminarlo subito dal gioco.\n\nPOLITICANDO 2026 è una simulazione.` });
    } catch { continue; }
    await db.prepare('INSERT OR REPLACE INTO retention_notices (user_id, sent_at, activity_at) VALUES (?, ?, ?)').bind(row.id, new Date(now).toISOString(), row.lastActivity).run();
    warned++;
  }
  for (const row of rows.filter(item => item.action === 'eliminare').slice(0, RETENTION.batch)) { try { await purgeLogos(env, row.id); } catch { continue; } await deleteAccountData(db, row.id); deleted++; }
  return { ran: true, reasons: [], warned, deleted };
}

const publicBase = (env, request) => {
  const configured = String(env.PUBLIC_BASE_URL ?? '').replace(/\/+$/, '');
  if (/^https:\/\/[^\s/]+$/.test(configured) || /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(configured)) return configured;
  const origin = new URL(request.url).origin;
  return ALLOWED_ORIGINS.includes(origin) ? origin : PRODUCTION_ORIGIN;
};
const normalizeEmail = value => { const text = String(value ?? '').trim().toLowerCase(); return text.length <= 254 && EMAIL.test(text) ? text : null; };
const maskEmail = email => { const [name, host] = String(email).split('@'); return `${name.slice(0, 2)}${'•'.repeat(Math.max(1, name.length - 2))}@${host}`; };
async function issueToken(db, userId, purpose, emailNorm, ttlMs) {
  const token = randomToken(32);
  // Older tokens of the same purpose stop working: only the latest link counts.
  await db.prepare('DELETE FROM email_tokens WHERE user_id = ? AND purpose = ? AND used_at IS NULL').bind(userId, purpose).run();
  await db.prepare('INSERT INTO email_tokens (token_hash, user_id, purpose, email_norm, created_at, expires_at, used_at) VALUES (?, ?, ?, ?, ?, ?, NULL)').bind(await sha256(token), userId, purpose, emailNorm, new Date().toISOString(), Date.now() + ttlMs).run();
  return token;
}
// A token works once: the use is one conditional update, so two requests with the same link cannot both win.
async function useToken(db, token, purpose) {
  if (!/^[\da-f]{64}$/.test(String(token ?? ''))) return null;
  const hash = await sha256(token);
  const row = await db.prepare('SELECT user_id AS userId, email_norm AS emailNorm, expires_at AS expiresAt, used_at AS usedAt FROM email_tokens WHERE token_hash = ? AND purpose = ?').bind(hash, purpose).first();
  if (!row || row.usedAt || row.expiresAt < Date.now()) return null;
  const used = await db.prepare('UPDATE email_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?').bind(new Date().toISOString(), hash, Date.now()).run();
  return used?.meta?.changes > 0 ? row : null;
}
async function sendVerification(env, request, db, userId, email, emailNorm) {
  const token = await issueToken(db, userId, 'verify', emailNorm, VERIFY_TOKEN_HOURS * 3_600_000);
  const link = `${publicBase(env, request)}/?verifica-email=${token}`;
  await sendMail(env, { to: email, subject: MAIL_SUBJECTS.verify, text: `Hai chiesto di collegare questo indirizzo al tuo account di POLITICANDO 2026.\n\nPer confermarlo apri questo collegamento (vale ${VERIFY_TOKEN_HOURS} ore e si usa una volta sola):\n${link}\n\nL’indirizzo serve soltanto a recuperare la password. Se non sei stato tu, ignora questo messaggio.` });
}


// ---------- personal logos of the account (R2 for the images, D1 for the metadata) ----------
// The owner is always the account of the verified session, never an id sent by the client. A logo is a small PNG, JPEG or WebP (what the game itself produces: at most 300 KB). Every write names the
// version the device saw (x-base-version); a different one is a conflict and nothing is overwritten. Not configured (no R2 binding) the routes say so and the game keeps its logos on the device.
const MAX_LOGOS = 150, MAX_LOGO_BYTES = 300 * 1024, LOGO_ID = /^[\w.-]{1,120}$/;
const sniffLogo = bytes => {
  const at = (...values) => values.every((value, index) => bytes[index] === value);
  if (bytes.length >= 24 && at(137, 80, 78, 71, 13, 10, 26, 10)) return 'image/png';
  if (bytes.length >= 12 && at(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (bytes.length >= 16 && at(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  return null;
};
const sha256Bytes = async bytes => toHex(await crypto.subtle.digest('SHA-256', bytes));
const logoKey = async (userId, partyId, version) => `logos/${userId}/${(await sha256(partyId)).slice(0, 24)}-${version}`;
const logoMeta = row => ({ partyId: row.party_id, version: row.version, deleted: Boolean(row.deleted_at), sha256: row.sha256 ?? null, mime: row.mime ?? null, bytes: row.bytes ?? 0, width: row.width ?? null, height: row.height ?? null, name: row.name ?? null, origin: row.origin ?? null, updatedAt: row.updated_at });
// Every image of an account, listed by prefix (the account is leaving: nothing of it stays in R2). Throws when the bucket fails: the caller then does not delete the account, so it can be retried.
async function purgeLogos(env, userId) {
  if (!env.LOGOS) return 0;
  let removed = 0, cursor;
  for (let page = 0; page < 200; page++) {
    const listed = await env.LOGOS.list({ prefix: `logos/${userId}/`, cursor, limit: 500 });
    for (const object of listed.objects ?? []) { await env.LOGOS.delete(object.key); removed++; }
    if (!listed.truncated) break;
    cursor = listed.cursor;
  }
  return removed;
}
async function handleLogos(request, env, db, account, path) {
  if (!env.LOGOS) return json(request, { error: 'La sincronizzazione dei loghi non è attiva su questo sito: i loghi restano su questo dispositivo.', code: 'not-configured' }, 503);
  if (path === '/api/logos' && request.method === 'GET') {
    const { results } = await db.prepare('SELECT * FROM logos WHERE user_id = ? ORDER BY party_id').bind(account.id).all();
    return json(request, { logos: (results ?? []).map(logoMeta), limits: { maxLogos: MAX_LOGOS, maxBytes: MAX_LOGO_BYTES } });
  }
  const match = /^\/api\/logos\/([^/]+)$/.exec(path);
  const partyId = match ? decodeURIComponent(match[1]) : null;
  if (!partyId || !LOGO_ID.test(partyId)) return json(request, { error: 'Richiesta non riconosciuta.' }, 404);
  const row = await db.prepare('SELECT * FROM logos WHERE user_id = ? AND party_id = ?').bind(account.id, partyId).first();
  if (request.method === 'GET') {
    if (!row || row.deleted_at) return json(request, { error: 'Logo non trovato.' }, 404);
    const object = await env.LOGOS.get(row.object_key);
    if (!object) return json(request, { error: 'L’immagine non è più nell’archivio: caricala di nuovo da questo dispositivo.', code: 'object-missing' }, 410);
    return new Response(await object.arrayBuffer(), { headers: { 'content-type': row.mime, 'cache-control': 'private, no-store', etag: `"${row.sha256}"`, 'x-logo-version': String(row.version), 'x-logo-sha256': row.sha256, ...API_SECURITY_HEADERS, ...cors(request) } });
  }
  const base = Number(request.headers.get('x-base-version'));
  const current = row?.version ?? 0;
  if (request.method === 'DELETE') {
    if (!row || row.deleted_at) return json(request, { ok: true, unchanged: true, version: current });
    if (!Number.isInteger(base) || base !== current) return json(request, { error: 'Il logo online è cambiato: aggiorna e riprova.', code: 'conflict', current: logoMeta(row) }, 409);
    try { await env.LOGOS.delete(row.object_key); } catch { return json(request, { error: 'L’archivio non ha cancellato l’immagine: nulla è stato eliminato, riprova.', code: 'storage' }, 502); }
    const now = new Date().toISOString();
    const changed = await db.prepare('UPDATE logos SET version = version + 1, sha256 = NULL, mime = NULL, bytes = 0, object_key = NULL, deleted_at = ?, updated_at = ? WHERE user_id = ? AND party_id = ? AND version = ?').bind(now, now, account.id, partyId, current).run();
    if (!(changed.meta?.changes > 0)) return json(request, { error: 'Il logo online è cambiato: aggiorna e riprova.', code: 'conflict' }, 409);
    return json(request, { ok: true, version: current + 1 });
  }
  if (request.method !== 'PUT') return json(request, { error: 'Richiesta non riconosciuta.' }, 404);
  if (!Number.isInteger(base) || base < 0 || request.headers.get('x-base-version') === null) return json(request, { error: 'Indica la versione online che hai visto.', code: 'base-missing' }, 400);
  if (base !== current) return json(request, { error: 'Online c’è un logo diverso per questo partito: nessuna copia è stata sovrascritta.', code: 'conflict', current: row ? logoMeta(row) : null }, 409);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_LOGO_BYTES) return json(request, { error: `Il logo supera ${MAX_LOGO_BYTES / 1024} KB.`, code: 'too-large' }, 413);
  const mime = sniffLogo(bytes);
  if (!mime) return json(request, { error: 'Il file non è un’immagine PNG, JPEG o WebP valida.', code: 'invalid' }, 400);
  const sha = await sha256Bytes(bytes);
  const url = new URL(request.url);
  const width = Math.min(8192, Math.max(0, Number(url.searchParams.get('w')) | 0)), height = Math.min(8192, Math.max(0, Number(url.searchParams.get('h')) | 0));
  const name = cleanText(url.searchParams.get('name'), 120), origin = ['file', 'url', 'legacy', 'import'].includes(url.searchParams.get('origin')) ? url.searchParams.get('origin') : 'file';
  // The same image again is not a new version (a retried upload creates no duplicate).
  if (row && !row.deleted_at && row.sha256 === sha) return json(request, { ok: true, unchanged: true, ...logoMeta(row) });
  if (!row || row.deleted_at) {
    const count = await db.prepare('SELECT COUNT(*) AS n FROM logos WHERE user_id = ? AND deleted_at IS NULL').bind(account.id).first();
    if ((count?.n ?? 0) >= MAX_LOGOS) return json(request, { error: `Puoi conservare online al massimo ${MAX_LOGOS} loghi: eliminane uno.`, code: 'limit' }, 409);
  }
  const version = current + 1;
  const key = await logoKey(account.id, partyId, version);
  try { await env.LOGOS.put(key, bytes, { httpMetadata: { contentType: mime } }); } catch { return json(request, { error: 'L’archivio non ha salvato l’immagine: il logo resta su questo dispositivo, riprova.', code: 'storage' }, 502); }
  const now = new Date().toISOString();
  let written = false;
  try {
    if (!row) { await db.prepare('INSERT INTO logos (user_id, party_id, version, sha256, mime, bytes, width, height, name, origin, object_key, deleted_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)').bind(account.id, partyId, version, sha, mime, bytes.length, width, height, name, origin, key, now, now).run(); written = true; }
    else written = (await db.prepare('UPDATE logos SET version = ?, sha256 = ?, mime = ?, bytes = ?, width = ?, height = ?, name = ?, origin = ?, object_key = ?, deleted_at = NULL, updated_at = ? WHERE user_id = ? AND party_id = ? AND version = ?').bind(version, sha, mime, bytes.length, width, height, name, origin, key, now, account.id, partyId, current).run()).meta?.changes > 0;
  } catch { written = false; }
  if (!written) { await env.LOGOS.delete(key).catch(() => null); return json(request, { error: 'Il logo online è cambiato mentre lo caricavi: nessuna copia è stata sovrascritta.', code: 'conflict' }, 409); }
  if (row?.object_key && row.object_key !== key) await env.LOGOS.delete(row.object_key).catch(() => null);
  return json(request, { ok: true, partyId, version, sha256: sha, bytes: bytes.length, mime, updatedAt: now }, row ? 200 : 201);
}

// ---------- Advertising: remote configuration and the validation of every rewarded credit ----------
// The provider of both apps is APPODEAL (APPODEAL_CONFIG, below: a kill switch that can only switch off). ADS_CONFIG is the older configuration of InMobi, paused: it is still read and answered for the old versions of the app.
// The configuration is the JSON variable `ADS_CONFIG` of the Worker (Cloudflare dashboard > Settings > Variables: no deploy of the code and no new version of the app; docs/inmobi.md lists the keys). It is validated
// and clamped by the same function the app uses (src/data/ads-config.js): a missing or invalid variable means every format OFF. Nothing secret is in it (placement ids and the Account ID are public identifiers).
const adsRemote = env => { try { const raw = typeof env.ADS_CONFIG === 'string' ? JSON.parse(env.ADS_CONFIG) : env.ADS_CONFIG; return raw && typeof raw === 'object' ? raw : null; } catch { return null; } };
const adsFor = (env, platform) => resolveAds(platform, adsRemote(env));
// The kill switch of Appodeal: the JSON variable APPODEAL_CONFIG (or, failing that, the `appodeal` key of ADS_CONFIG). It can only switch formats off (data/ads-config.js: appodealKillSwitch); the app reads it under `appodeal`
// in the answer of /api/account/ads/config, and the rewarded claims below follow it too, so that a format switched off is closed in the app AND on the server.
const appodealSetting = env => { try { const raw = typeof env.APPODEAL_CONFIG === 'string' ? JSON.parse(env.APPODEAL_CONFIG) : env.APPODEAL_CONFIG; if (raw && typeof raw === 'object') return raw; } catch { /* malformed: nothing is switched off */ } return adsRemote(env)?.appodeal ?? null; };
const appodealRemote = env => ({ appodeal: appodealKillSwitch(appodealSetting(env)) });
const adsPublic = env => Object.fromEntries(PLATFORMS.map(platform => { const r = adsFor(env, platform); return [platform, { mode: r.mode, enabled: r.enabled, accountId: r.accountId, rewarded: r.rewarded, banner: r.banner, interstitial: r.interstitial, interstitialPolicy: r.interstitialPolicy, rewardPoints: r.rewardPoints }]; }));
// The credit of a rewarded video is decided HERE for accounts and guests alike: the rewarded format must be on for the platform, the completion id is booked once (a repeated or concurrent claim is recognised,
// never credited twice). The answer carries the points in force. NOTE: no server-to-server confirmation of a completion is configured with the provider (docs/appodeal.md): the
// Worker validates the claim (configuration, uniqueness, rate), the SDK's own callback on the device validates the completion.
async function bookAdReward(request, env, db, userId, body) {
  const id = body?.id;
  if (typeof id !== 'string' || !AD_COMPLETION_ID.test(id)) return json(request, { error: 'Completamento non valido.' }, 400);
  if (body?.platform !== undefined && !PLATFORMS.includes(body.platform)) return json(request, { error: 'Piattaforma non valida.' }, 400);
  const platform = PLATFORMS.includes(body?.platform) ? body.platform : null;
  // The provider of the rewarded videos is Appodeal on Android and on iOS (src/data/ads-config.js): resolveAds() is the paused InMobi configuration,
  // closed by design, so the gate follows Appodeal's own state, or every claim would be refused.
  const adsForReward = p => (p === 'android' || (p === 'ios' && IOS_APPODEAL_ENABLED) ? resolveAppodeal(appodealRemote(env), APPODEAL_MODE, p) : adsFor(env, p));   // iOS follows Appodeal too since 1.0.4
  const live = platform ? [adsForReward(platform)] : PLATFORMS.map(adsForReward);
  const config = live.find(item => item.rewarded.enabled);
  if (!config) return json(request, { error: 'I video con premio non sono al momento attivi.', code: 'disabled' }, 403);
  const careerId = typeof body?.careerId === 'string' && REWARD_ID.test(body.careerId) ? body.careerId : null, device = typeof body?.device === 'string' && REWARD_ID.test(body.device) ? body.device : null;
  // Two rewards, ONE Appodeal placement (`default`): the kind is the one the game's button asked for (`reward`: 'sondaggi', the default for the clients that do not send it, or 'fondi', Android and, since 1.0.4, iOS) and
  // the completion id is ONE claim, whatever the kind: an id taken as a poll bonus can never be taken again as personal funds, nor the other way round. `deposit: true` (the clients with the Reward Center): the prize goes to the
  // deposit of the account; the older clients keep crediting the career that is open, as before.
  const reward = body?.reward === undefined ? 'sondaggi' : body.reward;
  const native = platform === 'android' || (platform === 'ios' && IOS_APPODEAL_ENABLED), deposit = body?.deposit === true && !userId.startsWith('device:');
  if (!['sondaggi', 'fondi', ...AD_EXTRA, ...(deposit ? ['raddoppio', ...(passEnabled(env) ? ['xp'] : [])] : [])].includes(reward) || (reward !== 'sondaggi' && !native)) return json(request, { error: 'Questa ricompensa non è attiva su questa piattaforma.', code: 'disabled' }, 403);
  const FIND = 'SELECT career_id AS careerId, claimed_at AS at FROM reward_ads WHERE user_id = ? AND ad_id = ? UNION ALL SELECT career_id, claimed_at FROM reward_ad_funds WHERE user_id = ? AND ad_id = ? UNION ALL SELECT career_id, claimed_at FROM reward_ad_extra WHERE user_id = ? AND ad_id = ?';
  const claimed = () => db.prepare(FIND).bind(userId, id, userId, id, userId, id).first();
  const points = reward === 'sondaggi' ? { points: config.rewardPoints } : {};
  const repeated = row => json(request, { ok: true, credited: Boolean(deposit && row.careerId === DEPOSIT), duplicate: !(deposit && row.careerId === DEPOSIT), ...(deposit && row.careerId === DEPOSIT ? { deposit: true, repeated: true } : {}), reward, ...points });
  const before = await claimed();
  if (before && reward === 'xp') { const xp = await videoXp(env, db, userId, id); return json(request, { ok: true, credited: true, repeated: true, reward, xp: xp.xp ?? 0 }); }
  if (before) return repeated(before);
  const at = new Date().toISOString(), minute = new Date(Date.now() - 60_000).toISOString();
  const recent = await db.prepare('SELECT (SELECT COUNT(*) FROM reward_ads WHERE user_id = ? AND claimed_at > ?) + (SELECT COUNT(*) FROM reward_ad_funds WHERE user_id = ? AND claimed_at > ?) + (SELECT COUNT(*) FROM reward_ad_extra WHERE user_id = ? AND claimed_at > ?) AS n').bind(userId, minute, userId, minute, userId, minute).first();
  if (Number(recent?.n ?? 0) >= (Number(env.AD_PER_MINUTE) || AD_PER_MINUTE)) return json(request, { error: 'Troppe richieste ravvicinate: il premio resta in sospeso e verrà richiesto di nuovo.', code: 'rate' }, 429);
  // one claim for each completion id, whatever the reward: each insert runs only if the id is in none of the three tables (a statement of D1 is atomic and the writes are serialised)
  const notTaken = `NOT EXISTS (${FIND})`, taken = [userId, id, userId, id, userId, id], day = romeDay(), where = deposit && reward !== 'sondaggi' ? DEPOSIT : careerId;
  const book = reward === 'fondi' ? db.prepare(`INSERT OR IGNORE INTO reward_ad_funds (user_id, ad_id, claimed_at, career_id, device_id) SELECT ?, ?, ?, ?, ? WHERE ${notTaken}`).bind(userId, id, at, where, device, ...taken)
    : reward === 'sondaggi' ? db.prepare(`INSERT OR IGNORE INTO reward_ads (user_id, ad_id, day, claimed_at, career_id, device_id) SELECT ?, ?, ?, ?, ?, ? WHERE ${notTaken}`).bind(userId, id, day, at, where, device, ...taken)
      : db.prepare(`INSERT OR IGNORE INTO reward_ad_extra (user_id, ad_id, kind, day, claimed_at, career_id, device_id) SELECT ?, ?, ?, ?, ?, ?, ? WHERE ${notTaken}`).bind(userId, id, reward, day, at, where, device, ...taken);
  // With `deposit` the prize is written in the Reward Center in the SAME transaction as the completion, only if this request booked it: a video is never booked without its prize, nor the other way round.
  let voucher = null;
  if (where === DEPOSIT) {
    const when = { sql: 'EXISTS (SELECT 1 FROM ' + (reward === 'fondi' ? 'reward_ad_funds' : 'reward_ad_extra') + ' WHERE user_id = ? AND ad_id = ? AND claimed_at = ?)', params: [userId, id, at] };
    voucher = reward === 'xp' ? null : reward === 'raddoppio' ? await doubleStatements(db, userId, String(body?.ledgerId ?? ''), when) : await issueStatements(db, userId, videoVoucher(id, reward), { at, when });
    if (voucher?.error) return json(request, voucher.error[1], voucher.error[0]);
  }
  const done = await db.batch([book, ...(voucher?.statements ?? [])]), written = done[0];
  // two videos at once for the same prize: one voucher only (same number), and the second is told so
  if (reward === 'raddoppio' && written?.meta?.changes > 0 && !(done.at(-1)?.meta?.changes > 0)) return json(request, { error: 'Hai già raddoppiato questo premio.', code: 'already-doubled' }, 409);
  // XP of the Pass: the completion is booked, then its event is written with the same id (a lost answer asks again and finds it); three a day
  if (reward === 'xp' && written?.meta?.changes > 0) { const xp = await videoXp(env, db, userId, id); return json(request, { ok: true, credited: xp.ok, reward, xp: xp.xp ?? 0, ...(xp.ok ? {} : { code: xp.code }) }); }
  if (written?.meta?.changes > 0) return json(request, { ok: true, credited: true, reward, ...points, ...(voucher ? { deposit: true, ledgerId: voucher.ledgerId } : {}) });
  const row = await claimed();
  return row ? repeated(row) : json(request, { error: 'Il premio non è stato registrato: riprova.', code: 'busy' }, 503);
}
async function handleAccounts(request, env, url) {
  const db = env.ACCOUNTS;
  if (!db) return json(request, { error: 'Gli account non sono ancora configurati su questo sito.' }, 503);
  await ensureSchema(db);
  const path = url.pathname.replace(/\/+$/, '');
  const mail = mailConfigured(env);
  // The game asks whether the service answers before offering the account (no data, no session needed). `email` says whether messages can really be sent from here.
  if (path === '/api/account/status' && request.method === 'GET') return json(request, { ok: true, service: 'accounts', features: ['account-delete', 'save-protocol-2', 'save-history', 'password-change', 'recovery-code', 'daily-reward', 'reward-time', 'reward-center', 'reward-blocks', 'reward-community', ...(wheelEnabled(env) ? ['wheel'] : []), ...(env.LOGOS ? ['logo-sync'] : []), ...(mail ? ['email-recovery'] : [])], email: mail, emailRequired: env.ACCOUNT_EMAIL_REQUIRED === '1' });
  // Advertising, no account needed: the remote configuration (short cache) and the booking of a rewarded video of a device without an account (its id as the owner of the row).
  if (path === '/api/account/ads/config' && request.method === 'GET') { const response = json(request, { ok: true, ...adsPublic(env), ...appodealRemote(env) }); response.headers.set('cache-control', 'public, max-age=300'); return response; }
  if (path === '/api/account/ads/reward' && request.method === 'POST') {
    let body = null; try { body = await request.json(); } catch { /* no body */ }
    const device = typeof body?.device === 'string' && REWARD_ID.test(body.device) ? body.device : null;
    if (!device) return json(request, { error: 'Dispositivo non valido.' }, 400);
    return bookAdReward(request, env, db, `device:${device}`, body);
  }
  if ((path === '/api/account/register' || path === '/api/account/login') && request.method === 'POST') {
    const registering = path.endsWith('register');
    const guard = await accountGuard(db, request, registering ? 'registrazione' : 'accesso');
    const creations = registering ? await accountGuard(db, request, 'creazione', ACCOUNT_CREATIONS, false) : null;
    if (guard.blocked || creations?.blocked) return json(request, { error: 'Troppi tentativi: riprova tra 15 minuti.' }, 429);
    const body = await request.json().catch(() => ({}));
    const username = String(body.username ?? '').trim().toLowerCase();
    const proof = String(body.proof ?? '');
    if (!USERNAME.test(username)) return json(request, { error: 'Nome utente: da 3 a 24 caratteri tra lettere minuscole, numeri, punto, trattino e trattino basso.' }, 400);
    if (!/^[\da-f]{64}$/.test(proof)) return json(request, { error: 'Credenziali non valide.' }, 400);
    if (path.endsWith('register')) {
      // An address is optional (an account without one keeps working, only without recovery by mail); where the owner requires it, it is asked.
      const rawEmail = String(body.email ?? '').trim();
      const emailNorm = rawEmail ? normalizeEmail(rawEmail) : null;
      if (rawEmail && !emailNorm) return json(request, { error: 'Indirizzo email non valido.' }, 400);
      if (!emailNorm && env.ACCOUNT_EMAIL_REQUIRED === '1') return json(request, { error: 'Per creare un account serve un indirizzo email.' }, 400);
      if (await db.prepare('SELECT id FROM users WHERE username = ?').bind(username).first()) { await guard.fail(); return json(request, { error: 'Questo nome utente è già in uso.' }, 409); }
      const salt = randomToken(16);
      const id = crypto.randomUUID();
      await db.prepare('INSERT INTO users (id, username, salt, hash, iterations, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(id, username, salt, await proofHash(proof, salt, 5000), 5000, new Date().toISOString()).run();
      await creations.record();
      let verification = null;
      if (emailNorm) {
        await db.prepare('INSERT INTO user_emails (user_id, email, email_norm, verified_at, created_at) VALUES (?, ?, ?, NULL, ?)').bind(id, rawEmail.slice(0, 254), emailNorm, new Date().toISOString()).run();
        verification = 'non-configurata';
        if (mail) { try { await sendVerification(env, request, db, id, rawEmail, emailNorm); verification = 'inviata'; } catch { verification = 'non-inviata'; } }
      }
      await noteActivity(env, db, id);
      return json(request, { username, token: await openSession(db, id), expiresInDays: ACCOUNT_SESSION_DAYS, ...(verification ? { emailVerification: verification } : {}) }, 201);
    }
    const own = await accountGuard(db, request, 'accesso-utente', LOGIN_FAILURES_PER_ACCOUNT, false, await subjectOf(username));
    if (own.blocked) return json(request, { error: 'Troppi tentativi: riprova tra 15 minuti.' }, 429);
    const user = await db.prepare('SELECT id, username, salt, hash, iterations FROM users WHERE username = ?').bind(username).first();
    if (!user || !equalStrings(await proofHash(proof, user.salt, user.iterations), user.hash)) { await guard.fail(); await own.fail(); return json(request, { error: 'Nome utente o password non corretti.' }, 401); }
    await guard.clear(); await own.clear();
    await noteActivity(env, db, user.id);
    return json(request, { username: user.username, token: await openSession(db, user.id), expiresInDays: ACCOUNT_SESSION_DAYS });
  }
  // ---- recovery of the password: no session, never says whether an account or an address exists ----
  if (path === '/api/account/recover' && request.method === 'POST') {
    const guard = await accountGuard(db, request, 'recupero', RECOVERY_PER_IP);
    if (guard.blocked) return json(request, { error: 'Troppe richieste: riprova tra 15 minuti.' }, 429);
    await guard.record();
    const body = await request.json().catch(() => ({}));
    const emailNorm = normalizeEmail(body.email);
    const answer = { ok: true, message: 'Se l’indirizzo è collegato a un account con email verificata, riceverai un messaggio con il collegamento per scegliere una nuova password.' };
    if (!emailNorm) return json(request, answer);
    const perMail = await accountGuard(db, request, 'recupero-email', RECOVERY_PER_MAIL, false, (await sha256(emailNorm)).slice(0, 32));
    if (perMail.blocked) return json(request, answer);
    await perMail.record();
    const row = await db.prepare('SELECT user_id AS userId, email FROM user_emails WHERE email_norm = ? AND verified_at IS NOT NULL').bind(emailNorm).first();
    if (row && mail) {
      try {
        const token = await issueToken(db, row.userId, 'reset', emailNorm, RESET_TOKEN_MINUTES * 60_000);
        await sendMail(env, { to: row.email, subject: MAIL_SUBJECTS.reset, text: `Hai chiesto di scegliere una nuova password per il tuo account di POLITICANDO 2026.\n\nApri questo collegamento (vale ${RESET_TOKEN_MINUTES} minuti e si usa una volta sola):\n${publicBase(env, request)}/?reimposta-password=${token}\n\nSe non sei stato tu, ignora questo messaggio: la password non cambia.` });
      } catch { /* the answer is the same: nobody learns whether the address exists or the sending failed */ }
    }
    return json(request, answer);
  }
  // The recovery code instead of the e-mail: the same answer for an unknown name, a missing code and a wrong one.
  if (path === '/api/account/recover-code' && request.method === 'POST') {
    const guard = await accountGuard(db, request, 'codice', RECOVERY_PER_IP);
    const body = await request.json().catch(() => ({}));
    const username = String(body.username ?? '').trim().toLowerCase();
    const own = await accountGuard(db, request, 'codice-utente', ACCOUNT_FAILURES, false, await subjectOf(username));
    if (guard.blocked || own.blocked) return json(request, { error: 'Troppi tentativi: riprova tra 15 minuti.' }, 429);
    if (!/^[\da-f]{64}$/.test(String(body.proof ?? ''))) return json(request, { error: 'Password non valida.' }, 400);
    await ensureRecovery(db);
    const user = await db.prepare('SELECT id FROM users WHERE username = ?').bind(username).first();
    const row = user ? await db.prepare('SELECT code_hash AS hash FROM account_recovery WHERE user_id = ?').bind(user.id).first() : null;
    const given = await sha256(recoveryCodeOf(body.code));
    if (!row || !equalStrings(given, row.hash)) { await guard.fail(); await own.fail(); return json(request, { error: 'Nome utente o codice di recupero non corretti.' }, 401); }
    // used once: the line is taken before the password changes, so that two requests with the same code cannot both pass
    if (!(await db.prepare('DELETE FROM account_recovery WHERE user_id = ? AND code_hash = ?').bind(user.id, row.hash).run()).meta?.changes) return json(request, { error: 'Nome utente o codice di recupero non corretti.' }, 401);
    await setPassword(db, user.id, body.proof);
    await guard.clear(); await own.clear(); await (await accountGuard(db, request, 'accesso-utente', LOGIN_FAILURES_PER_ACCOUNT, false, await subjectOf(username))).clear();
    return json(request, { ok: true, message: 'Password cambiata: accedi con la nuova password. Il codice usato non vale più.' });
  }
  if ((path === '/api/account/reset/check' || path === '/api/account/reset') && request.method === 'POST') {
    const guard = await accountGuard(db, request, 'reimposta', RECOVERY_PER_IP * 2);
    if (guard.blocked) return json(request, { error: 'Troppi tentativi: riprova tra 15 minuti.' }, 429);
    const body = await request.json().catch(() => ({}));
    const invalid = async () => { await guard.fail(); return json(request, { error: 'Il collegamento non è valido o è scaduto: chiedine uno nuovo.' }, 400); };
    if (path.endsWith('/check')) {
      const token = String(body.token ?? '');
      if (!/^[\da-f]{64}$/.test(token)) return invalid();
      const row = await db.prepare('SELECT user_id AS userId, expires_at AS expiresAt, used_at AS usedAt FROM email_tokens WHERE token_hash = ? AND purpose = ?').bind(await sha256(token), 'reset').first();
      if (!row || row.usedAt || row.expiresAt < Date.now()) return invalid();
      const user = await db.prepare('SELECT username FROM users WHERE id = ?').bind(row.userId).first();
      return user ? json(request, { ok: true, username: user.username }) : invalid();
    }
    if (!/^[\da-f]{64}$/.test(String(body.proof ?? ''))) return json(request, { error: 'Password non valida.' }, 400);
    const row = await useToken(db, body.token, 'reset');
    if (!row) return invalid();
    const salt = randomToken(16);
    // The new password replaces the old one; every session of the account ends (a stolen session does not survive the change) and no other recovery link stays valid.
    await ensureRecovery(db); await db.prepare('DELETE FROM account_recovery WHERE user_id = ?').bind(row.userId).run();
    await db.batch([
      db.prepare('UPDATE users SET salt = ?, hash = ?, iterations = ? WHERE id = ?').bind(salt, await proofHash(body.proof, salt, 5000), 5000, row.userId),
      db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(row.userId),
      db.prepare('DELETE FROM email_tokens WHERE user_id = ? AND purpose = ?').bind(row.userId, 'reset')
    ]);
    await guard.clear();
    return json(request, { ok: true, message: 'Password cambiata: accedi con la nuova password.' });
  }
  if (path === '/api/account/email/verify' && request.method === 'POST') {
    const guard = await accountGuard(db, request, 'verifica-email', RECOVERY_PER_IP * 2);
    if (guard.blocked) return json(request, { error: 'Troppi tentativi: riprova tra 15 minuti.' }, 429);
    const body = await request.json().catch(() => ({}));
    const row = await useToken(db, body.token, 'verify');
    if (!row) { await guard.fail(); return json(request, { error: 'Il collegamento non è valido o è scaduto: chiedine uno nuovo dalle impostazioni dell’account.' }, 400); }
    const mine = await db.prepare('SELECT email_norm AS emailNorm FROM user_emails WHERE user_id = ?').bind(row.userId).first();
    if (!mine || mine.emailNorm !== row.emailNorm) return json(request, { error: 'Questo collegamento si riferisce a un indirizzo che non è più collegato all’account.' }, 400);
    try { await db.prepare('UPDATE user_emails SET verified_at = ? WHERE user_id = ? AND verified_at IS NULL').bind(new Date().toISOString(), row.userId).run(); }
    catch { return json(request, { error: 'Questo indirizzo è già verificato da un altro account.' }, 409); }
    return json(request, { ok: true, message: 'Indirizzo email verificato.' });
  }
  const account = await accountOf(db, request);
  if (account) await noteActivity(env, db, account.id);
  if (!account) return json(request, { error: 'Sessione scaduta o non valida: accedi di nuovo.' }, 401);
  if (path === '/api/account/logout' && request.method === 'POST') {
    await db.prepare('DELETE FROM sessions WHERE token_hash = ? OR token_hash IN (SELECT new_hash FROM session_renewals WHERE old_hash = ?)').bind(account.tokenHash, account.tokenHash).run();
    await forgetSession(db, account.tokenHash);   // the phone that signed out stops receiving this account's notifications
    return json(request, { ok: true });
  }
  // Rotation of the session: a session older than SESSION_RENEW_DAYS is exchanged for a new one (new token, 30 days from now). The old one stops working when the new one
  // is used for the first time (accountOf), not before: an answer lost on the way, or a request that left together with the renewal, must never sign the player out in the middle of a game.
  // A younger session is left as it is ({ renewed: false }). The phone's notifications follow the new session (push_devices.session_hash), nothing else changes.
  if (path === '/api/account/session/renew' && request.method === 'POST') {
    const row = await db.prepare('SELECT created_at AS createdAt FROM sessions WHERE token_hash = ?').bind(account.tokenHash).first();
    const age = Date.now() - Date.parse(row?.createdAt ?? '');
    if (!Number.isFinite(age) || age < SESSION_RENEW_DAYS * 86_400_000) return json(request, { renewed: false, username: account.username });
    const token = await openSession(db, account.id);
    const fresh = await sha256(token);
    await db.prepare('INSERT INTO session_renewals (new_hash, old_hash, user_id, at) VALUES (?, ?, ?, ?)').bind(fresh, account.tokenHash, account.id, new Date().toISOString()).run();
    return json(request, { renewed: true, username: account.username, token, expiresInDays: ACCOUNT_SESSION_DAYS });
  }
  // Security of the account, each one with the password proved again: change it (the other devices are signed out), sign out the other devices, make a recovery code.
  if (['/api/account/password', '/api/account/sessions/end', '/api/account/recovery-code'].includes(path) && request.method === 'POST') {
    const guard = await accountGuard(db, request, 'sicurezza', ACCOUNT_FAILURES, false, account.id);
    if (guard.blocked) return json(request, { error: 'Troppi tentativi: riprova tra 15 minuti.' }, 429);
    const body = await request.json().catch(() => ({}));
    if (!/^[\da-f]{64}$/.test(String(body.proof ?? ''))) return json(request, { error: 'Inserisci la password per confermare.' }, 400);
    const user = await db.prepare('SELECT salt, hash, iterations FROM users WHERE id = ?').bind(account.id).first();
    if (!user || !equalStrings(await proofHash(body.proof, user.salt, user.iterations), user.hash)) { await guard.fail(); return json(request, { error: 'Password non corretta.' }, 403); }
    await guard.clear();
    if (path === '/api/account/password') {
      if (!/^[\da-f]{64}$/.test(String(body.next ?? ''))) return json(request, { error: 'Password non valida.' }, 400);
      return json(request, { ok: true, ended: await setPassword(db, account.id, body.next, account.tokenHash) });
    }
    if (path === '/api/account/sessions/end') return json(request, { ok: true, ended: await endSessions(db, account.id, account.tokenHash) });
    const code = newRecoveryCode();
    await ensureRecovery(db);
    await db.prepare('INSERT INTO account_recovery (user_id, code_hash, created_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET code_hash = excluded.code_hash, created_at = excluded.created_at').bind(account.id, await sha256(recoveryCodeOf(code)), new Date().toISOString()).run();
    return json(request, { ok: true, code });
  }
  if (path === '/api/account/me' && request.method === 'GET') {
    const count = await db.prepare('SELECT COUNT(*) AS saves FROM saves WHERE user_id = ?').bind(account.id).first();
    const email = await db.prepare('SELECT email, verified_at AS verifiedAt FROM user_emails WHERE user_id = ?').bind(account.id).first();
    await ensureRecovery(db);
    const recovery = await db.prepare('SELECT created_at AS createdAt FROM account_recovery WHERE user_id = ?').bind(account.id).first();
    return json(request, { recoveryCode: recovery ? { createdAt: recovery.createdAt } : null, username: account.username, createdAt: account.createdAt, saves: count?.saves ?? 0, maxSaves: MAX_SAVES, email: email ? { masked: maskEmail(email.email), verified: Boolean(email.verifiedAt) } : null });
  }
  // Add or change the address of an account (also an old one, without email): the password is proved again, the address stays unverified until the link in the message is opened.
  if ((path === '/api/account/email' || path === '/api/account/email/resend') && request.method === 'POST') {
    const guard = await accountGuard(db, request, 'email', RECOVERY_PER_IP);
    if (guard.blocked) return json(request, { error: 'Troppi tentativi: riprova tra 15 minuti.' }, 429);
    await guard.record();
    const body = await request.json().catch(() => ({}));
    const user = await db.prepare('SELECT id, salt, hash, iterations FROM users WHERE id = ?').bind(account.id).first();
    if (!/^[\da-f]{64}$/.test(String(body.proof ?? '')) || !user || !equalStrings(await proofHash(body.proof, user.salt, user.iterations), user.hash)) { await guard.fail(); return json(request, { error: 'Password non corretta.' }, 403); }
    let stored = await db.prepare('SELECT email, email_norm AS emailNorm, verified_at AS verifiedAt FROM user_emails WHERE user_id = ?').bind(account.id).first();
    if (path.endsWith('/email')) {
      const rawEmail = String(body.email ?? '').trim();
      const emailNorm = normalizeEmail(rawEmail);
      if (!emailNorm) return json(request, { error: 'Indirizzo email non valido.' }, 400);
      if (!stored || stored.emailNorm !== emailNorm) {
        await db.prepare('INSERT INTO user_emails (user_id, email, email_norm, verified_at, created_at) VALUES (?, ?, ?, NULL, ?) ON CONFLICT(user_id) DO UPDATE SET email = excluded.email, email_norm = excluded.email_norm, verified_at = NULL, created_at = excluded.created_at').bind(account.id, rawEmail.slice(0, 254), emailNorm, new Date().toISOString()).run();
        await db.prepare('DELETE FROM email_tokens WHERE user_id = ? AND purpose = ?').bind(account.id, 'reset').run();
        stored = { email: rawEmail, emailNorm, verifiedAt: null };
      }
    }
    if (!stored) return json(request, { error: 'Nessun indirizzo collegato all’account.' }, 400);
    if (stored.verifiedAt) return json(request, { ok: true, verified: true, message: 'Questo indirizzo è già verificato.' });
    if (!mail) return json(request, { ok: true, verified: false, sent: false, message: 'L’indirizzo è salvato, ma l’invio delle email non è ancora attivo su questo sito: la verifica si farà appena sarà configurato.' });
    try { await sendVerification(env, request, db, account.id, stored.email, stored.emailNorm); }
    catch { return json(request, { error: 'Non è stato possibile inviare il messaggio: riprova più tardi.' }, 502); }
    return json(request, { ok: true, verified: false, sent: true, message: 'Ti abbiamo scritto: apri il collegamento nel messaggio per confermare l’indirizzo.' });
  }
  // Deletion of the account: the player proves the password again (a stolen session alone cannot do it) and types the confirmation word. The account is found through the session
  // alone, so nobody can delete another account. Saves, their history, the address, tokens, sessions and the account go in one D1 batch (all or nothing); nothing of the player stays in the tables.
  if (path === '/api/account' && request.method === 'DELETE') {
    const guard = await accountGuard(db, request, 'cancellazione');
    if (guard.blocked) return json(request, { error: 'Troppi tentativi: riprova tra 15 minuti.' }, 429);
    const body = await request.json().catch(() => ({}));
    if (body.confirm !== 'ELIMINA') return json(request, { error: 'Per confermare scrivi ELIMINA: l’account non è stato eliminato.' }, 400);
    if (!/^[\da-f]{64}$/.test(String(body.proof ?? ''))) return json(request, { error: 'Inserisci la password per confermare.' }, 400);
    const user = await db.prepare('SELECT id, salt, hash, iterations FROM users WHERE id = ?').bind(account.id).first();
    if (!user || !equalStrings(await proofHash(body.proof, user.salt, user.iterations), user.hash)) { await guard.fail(); return json(request, { error: 'Password non corretta: l’account non è stato eliminato.' }, 403); }
    const saves = await db.prepare('SELECT COUNT(*) AS n FROM saves WHERE user_id = ?').bind(account.id).first();
    const sessions = await db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?').bind(account.id).first();
    // The images in R2 go first: if the bucket fails the account is NOT deleted (nothing is left half done) and the player can ask again.
    try { await purgeLogos(env, account.id); } catch { return json(request, { error: 'L’archivio dei loghi non ha risposto: l’account non è stato eliminato, riprova tra poco.', code: 'storage' }, 502); }
    await deleteAccountData(db, account.id);
    await guard.clear();
    return json(request, { ok: true, deleted: { account: 1, saves: saves?.n ?? 0, sessions: sessions?.n ?? 0 } });
  }
  // The time played, apart from the saves: the devices of the account send the spans they counted and get back the merged totals (today, and the career asked about) and what became of each span.
  if (path === '/api/account/rewards/time' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch { /* an empty request only asks for the totals of today */ }
    try { return json(request, { ok: true, ...(await rewardTimeSync(db, account.id, body)) }); }
    catch { return json(request, { error: 'Il conteggio del tempo di gioco è occupato: riprova tra poco.', code: 'busy' }, 503); }
  }
  if (path === '/api/account/rewards/blocks' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch { /* nothing claimed */ }
    try { return json(request, { ok: true, ...(body?.deposit === true ? await depositBlocks(db, account.id, body) : await rewardBlocks(db, account.id, body)) }); }
    catch { return json(request, { error: 'Il conteggio del tempo di gioco è occupato: riprova tra poco.', code: 'busy' }, 503); }
  }
  // A rewarded video completed on the device (the SDK's own «user earned reward» callback): the Worker books the completion id once for each account (a repeated or concurrent claim is recognised, never credited twice)
  // (no limit of the game on ordinary videos). The effect on the polls stays in the career of the player (the save); this only decides whether the credit may be given. A device without an account
  // keeps its own record, the Worker is not involved. NOT a server-side verification (SSV) of the ad network: see docs/admob.md.
  if (path === '/api/account/rewards/ad' && request.method === 'POST') {
    let body = null; try { body = await request.json(); } catch { /* no body */ }
    return bookAdReward(request, env, db, account.id, body);
  }
  // One-off community rewards («instagram»; «tiktok» exists but is off): the Worker gives each to an account once. The claim is a self-declaration of the player: nothing about the social network is verified or asked for.
  const community = /^\/api\/account\/rewards\/community\/([a-z]{3,20})$/.exec(path);
  if (community && (request.method === 'GET' || request.method === 'POST')) {
    const reward = community[1];
    if (!COMMUNITY_REWARDS.includes(reward)) return json(request, { error: 'Ricompensa non riconosciuta.' }, 404);
    const taken = () => db.prepare('SELECT claimed_at AS claimedAt, device_id AS deviceId FROM reward_community WHERE user_id = ? AND reward = ?').bind(account.id, reward).first();
    if (request.method === 'GET') return json(request, { ok: true, reward, claimed: Boolean(await taken()) });
    if (!communityOn(env, reward)) return json(request, { error: 'Questa ricompensa non è al momento disponibile.', code: 'disabled' }, 403);
    let careerId = null, device = null, deposit = false;
    try {
      const body = await request.json();
      if (typeof body?.careerId === 'string' && REWARD_ID.test(body.careerId)) careerId = body.careerId;
      if (typeof body?.device === 'string' && REWARD_ID.test(body.device)) device = body.device;
      deposit = body?.deposit === true && reward !== 'benvenuto';
    } catch { /* no body */ }
    if (deposit) {
      // the prizes go to the deposit in the same transaction as the claim; asked again (a lost answer) they are the same rows
      const at = new Date().toISOString(), statements = [db.prepare('INSERT OR IGNORE INTO reward_community (user_id, reward, claimed_at, career_id, device_id) VALUES (?, ?, ?, ?, ?)').bind(account.id, reward, at, DEPOSIT, device)];
      for (const spec of communityVouchers(reward)) statements.push(...(await issueStatements(db, account.id, spec, { at, when: { sql: 'EXISTS (SELECT 1 FROM reward_community WHERE user_id = ? AND reward = ? AND career_id = ?)', params: [account.id, reward, DEPOSIT] } })).statements);
      const written = (await db.batch(statements))[0], first = written?.meta?.changes > 0;
      return json(request, { ok: true, reward, claimed: first, already: !first, mine: first, deposit: true });
    }
    const written = await db.prepare('INSERT OR IGNORE INTO reward_community (user_id, reward, claimed_at, career_id, device_id) VALUES (?, ?, ?, ?, ?)').bind(account.id, reward, new Date().toISOString(), careerId, device).run();
    if (written?.meta?.changes > 0) return json(request, { ok: true, reward, claimed: true });
    const row = await taken();
    return json(request, { ok: true, reward, claimed: false, already: true, mine: Boolean(device && row?.deviceId === device) });
  }
  // The daily reward: the Worker, not the device, decides the day (Europe/Rome), checks that the 5 minutes of the day were played (the time it holds for the account, from all the devices) and who got it first.
  // The claim is one statement that writes the row only if the threshold is reached and nobody has it yet (atomic): once for each account and day.
  if (path === '/api/account/rewards/daily' && (request.method === 'GET' || request.method === 'POST')) {
    let day = romeDay();
    const taken = () => db.prepare('SELECT claimed_at AS claimedAt, device_id AS deviceId, career_id AS careerId FROM reward_claims WHERE user_id = ? AND day = ?').bind(account.id, day).first();
    if (request.method === 'GET') { const row = await taken(); return json(request, { ok: true, day, claimed: Boolean(row) }); }
    let careerId = null, device = null, deposit = false, option = null;
    try {
      const body = await request.json();
      // a day left with «Più tardi»: one of the last week, with its own minutes played (the insert below checks them)
      if (typeof body?.day === 'string' && recentDays().includes(body.day)) day = body.day;
      else if (body?.day !== undefined) return json(request, { error: 'Quel premio non è più disponibile.', code: 'day-gone' }, 409);
      if (Number.isInteger(body?.option)) option = body.option;
      if (typeof body?.careerId === 'string' && REWARD_ID.test(body.careerId)) careerId = body.careerId;
      if (typeof body?.device === 'string' && REWARD_ID.test(body.device)) device = body.device;
      deposit = body?.deposit === true;
    } catch { /* no body: no career or device recorded */ }
    if (deposit) careerId = DEPOSIT;
    const written = await db.prepare('INSERT OR IGNORE INTO reward_claims (user_id, day, claimed_at, career_id, device_id) SELECT ?, ?, ?, ?, ? WHERE COALESCE((SELECT total_ms FROM reward_time WHERE user_id = ? AND scope = ?), 0) >= ?')
      .bind(account.id, day, new Date().toISOString(), careerId, device, account.id, `d:${day}`, REWARD_DAILY_MS).run();
    // the prize of the day (the weekly rotation) goes to the deposit; the row of the claim says it did, so that a request repeated after a lost answer finds or completes the same voucher
    const row = await taken();
    if (written?.meta?.changes > 0) { try { await weeklyChests(env, db, account.id, day); } catch (error) { console.error('weeklyChests', String(error?.message ?? error).slice(0, 120)); } }   // the fifth of the week brings the silver chest (reading the deposit gives it again if this stops)
    if (row?.careerId === DEPOSIT && deposit) {
      const voucher = await issueStatements(db, account.id, chosenVoucher(day, dailyRotation(env), option));
      await db.batch(voucher.statements);
      return json(request, { ok: true, day, claimed: written?.meta?.changes > 0, already: !(written?.meta?.changes > 0), mine: true, deposit: true, ledgerId: voucher.ledgerId });
    }
    if (written?.meta?.changes > 0) return json(request, { ok: true, day, claimed: true });
    // already taken: «mine» tells the device that asked that the claim is its own (an answer it never received), so that it credits what it is owed instead of losing it
    if (row) return json(request, { ok: true, day, claimed: false, already: true, mine: Boolean(device && row.deviceId === device) });
    const dayMs = await rewardTimeAdd(db, account.id, `d:${day}`, []);
    return json(request, { ok: true, day, claimed: false, short: true, dayMs });
  }
  const reward = path.startsWith('/api/account/deposit') || path.startsWith('/api/account/achievements') ? await handleRewards(request, env, new URL(path, url), { json, account, db, unpackSave, dailyMs: REWARD_DAILY_MS, romeRotation: dailyRotation(env) }) : null;
  if (reward) return reward;
  if (path === '/api/account/profile') return handleProfile(request, env, url, { json, account, db, guard: () => accountGuard(db, request, 'profilo', 40, false, account.id), levels: passLevels(env, db) });
  if (path === '/api/account/promo' || path === '/api/account/promo/answer') return handlePromo(request, new URL(path, url), { json, account, db });
  if (path.startsWith('/api/account/wheel')) return handleWheel(request, env, path, { json, account, db, tools: { issueStatements } });
  if (path.startsWith('/api/account/bundle')) return handleBundle(request, env, path, { json, account, db });
  if (path.startsWith('/api/account/pass')) return handlePass(request, env, new URL(path, url), { json, account, db, careers: () => careersOf(db, account.id, unpackSave) });
  if (path === '/api/logos' || path.startsWith('/api/logos/')) return handleLogos(request, env, db, account, path);
  if (path === '/api/saves' && request.method === 'GET') {
    const { results } = await db.prepare('SELECT s.slot AS slot, s.name AS name, s.meta AS meta, s.revision AS revision, s.size AS size, s.updated_at AS updatedAt, t.progress AS progress, t.career_id AS careerId FROM saves s LEFT JOIN save_state t ON t.user_id = s.user_id AND t.slot = s.slot WHERE s.user_id = ? ORDER BY s.updated_at DESC').bind(account.id).all();
    return json(request, { saves: (results ?? []).map(row => ({ ...row, meta: JSON.parse(row.meta ?? '{}'), progress: row.progress ? JSON.parse(row.progress) : null })) });
  }
  const slotMatch = /^\/api\/saves\/([^/]+)(?:\/(history|restore)(?:\/(\d+))?)?$/.exec(path);
  if (!slotMatch || !SLOT.test(slotMatch[1])) return json(request, { error: 'Richiesta non riconosciuta.' }, 404);
  const slot = slotMatch[1], sub = slotMatch[2] ?? null, historyId = slotMatch[3] ? Number(slotMatch[3]) : null;
  if (sub === 'history' && request.method === 'GET') {
    if (historyId) {
      const row = await db.prepare('SELECT id, revision, name, meta, data, encoding, progress, saved_at AS savedAt, archived_at AS archivedAt, reason FROM save_history WHERE user_id = ? AND slot = ? AND id = ?').bind(account.id, slot, historyId).first();
      return row ? json(request, { ...row, meta: JSON.parse(row.meta ?? '{}'), progress: row.progress ? JSON.parse(row.progress) : null }) : json(request, { error: 'Versione non trovata.' }, 404);
    }
    const { results } = await db.prepare('SELECT id, revision, name, meta, size, progress, saved_at AS savedAt, archived_at AS archivedAt, reason FROM save_history WHERE user_id = ? AND slot = ? ORDER BY id DESC').bind(account.id, slot).all();
    return json(request, { history: (results ?? []).map(row => ({ ...row, meta: JSON.parse(row.meta ?? '{}'), progress: row.progress ? JSON.parse(row.progress) : null })) });
  }
  // The explicit replacement of the online version: the player names the revision he saw, the replaced version is kept, the new revision is higher than any before. Either the copy
  // of a device (`data`) or a version of the history (`historyId`). Nothing automatic ever reaches this route.
  if (sub === 'restore' && request.method === 'POST') {
    const text = await request.text();
    if (text.length > MAX_SAVE_CHARS + 4000) return json(request, { error: 'Salvataggio troppo grande per l’archivio online.' }, 413);
    const body = (() => { try { return JSON.parse(text); } catch { return null; } })();
    if (!body || !Number.isInteger(body.expectedRevision) || body.expectedRevision < 0) return json(request, { error: 'Indica la revisione online che hai visto: aggiorna l’elenco e riprova.', code: 'base-missing' }, 400);
    const current = await currentRow(db, account.id, slot);
    if ((current?.revision ?? 0) !== body.expectedRevision) return conflictAnswer(request, db, account, slot, { code: 'conflict' });
    let source = body;
    if (Number.isInteger(body.historyId)) {
      const row = await db.prepare('SELECT name, meta, data, encoding FROM save_history WHERE user_id = ? AND slot = ? AND id = ?').bind(account.id, slot, body.historyId).first();
      if (!row) return json(request, { error: 'Versione non trovata nello storico.' }, 404);
      source = { data: row.data, encoding: row.encoding, name: row.name, meta: JSON.parse(row.meta ?? '{}') };
    }
    const decoded = await decodeIncoming(source);
    if (decoded.error) return json(request, { error: decoded.error, code: decoded.code }, 400);
    if (labRefused(env, decoded)) return json(request, LAB_SAVE_REFUSAL, 400);
    if (decoded.info.slot !== slot) return json(request, { error: 'Il salvataggio appartiene a un’altra carriera.', code: 'slot-mismatch' }, 400);
    if (!current) {
      const count = await db.prepare('SELECT COUNT(*) AS saves FROM saves WHERE user_id = ?').bind(account.id).first();
      if ((count?.saves ?? 0) >= MAX_SAVES) return json(request, { error: `Puoi conservare online al massimo ${MAX_SAVES} salvataggi: eliminane uno.` }, 409);
    }
    const kept = await slotState(db, account.id, slot, current);
    const outcome = await writeSave(db, account, slot, { current, info: decoded.info, body: source, reason: 'ripristino', lastRevision: kept?.lastRevision ?? 0, origin: { kind: Number.isInteger(body.historyId) ? 'cronologia' : 'dispositivo', replaced: current?.revision ?? null } });
    if (!outcome.written) return conflictAnswer(request, db, account, slot, { code: 'conflict' });
    const news = await readCareer(env, db, account.id, decoded, slot, outcome.revision);
    return json(request, { ok: true, slot, revision: outcome.revision, updatedAt: outcome.updatedAt, restored: true, ...news });
  }
  if (sub) return json(request, { error: 'Richiesta non riconosciuta.' }, 404);
  if (request.method === 'GET') {
    const row = await db.prepare('SELECT s.slot AS slot, s.name AS name, s.meta AS meta, s.data AS data, s.encoding AS encoding, s.revision AS revision, s.updated_at AS updatedAt, t.progress AS progress FROM saves s LEFT JOIN save_state t ON t.user_id = s.user_id AND t.slot = s.slot WHERE s.user_id = ? AND s.slot = ?').bind(account.id, slot).first();
    return row ? json(request, { ...row, meta: JSON.parse(row.meta ?? '{}'), progress: row.progress ? JSON.parse(row.progress) : null }) : json(request, { error: 'Salvataggio non trovato.' }, 404);
  }
  if (request.method === 'DELETE') {
    // The versions kept in the history stay (a deleted career can still be recovered from them); the revision counter stays too, so a new copy never repeats a revision.
    await db.batch([
      db.prepare('INSERT INTO save_history (user_id, slot, revision, name, meta, data, encoding, size, progress, saved_at, archived_at, reason) SELECT s.user_id, s.slot, s.revision, s.name, s.meta, s.data, s.encoding, s.size, (SELECT progress FROM save_state WHERE user_id = s.user_id AND slot = s.slot), s.updated_at, ?, ? FROM saves s WHERE s.user_id = ? AND s.slot = ?').bind(new Date().toISOString(), 'ripristino', account.id, slot),
      db.prepare('INSERT INTO save_state (user_id, slot, career_id, progress, last_revision, origin, updated_at) SELECT s.user_id, s.slot, NULL, NULL, s.revision, NULL, ? FROM saves s WHERE s.user_id = ? AND s.slot = ? ON CONFLICT(user_id, slot) DO UPDATE SET career_id = NULL, progress = NULL, last_revision = MAX(save_state.last_revision, excluded.last_revision), updated_at = excluded.updated_at').bind(new Date().toISOString(), account.id, slot),
      db.prepare('DELETE FROM saves WHERE user_id = ? AND slot = ?').bind(account.id, slot)
    ]);
    return json(request, { ok: true });
  }
  if (request.method === 'PUT') {
    const text = await request.text();
    if (text.length > MAX_SAVE_CHARS + 4000) return json(request, { error: 'Salvataggio troppo grande per l’archivio online.' }, 413);
    const body = (() => { try { return JSON.parse(text); } catch { return null; } })();
    const decoded = await decodeIncoming(body);
    if (decoded.error) return json(request, { error: decoded.error, code: decoded.code }, 400);
    // A career that went through the Test Lab belongs to the private TEST site: the production archive never keeps it.
    if (labRefused(env, decoded)) return json(request, LAB_SAVE_REFUSAL, 400);
    // The slot holds only the career it is named after.
    if (decoded.info.slot !== slot) return json(request, { error: 'Il salvataggio appartiene a un’altra carriera: non può stare in questo slot.', code: 'slot-mismatch' }, 400);
    const current = await currentRow(db, account.id, slot);
    if (!current) {
      const count = await db.prepare('SELECT COUNT(*) AS saves FROM saves WHERE user_id = ?').bind(account.id).first();
      if ((count?.saves ?? 0) >= MAX_SAVES) return json(request, { error: `Puoi conservare online al massimo ${MAX_SAVES} salvataggi: eliminane uno.` }, 409);
    }
    // The revision this snapshot started from must be exactly the revision online now: lower = another device saved since; higher or unknown = this device cannot prove where its copy comes from.
    // (A body with `force` is read like any other: there is no way to skip these checks.)
    if (!Number.isInteger(body.baseRevision) || body.baseRevision < 0) return json(request, { error: 'Revisione di partenza mancante: aggiorna l’elenco dei salvataggi e riprova.', code: 'base-missing' }, 400);
    const expected = current?.revision ?? 0;
    const kept = await slotState(db, account.id, slot, current);
    if (body.baseRevision < expected) return conflictAnswer(request, db, account, slot, { code: 'conflict' });
    if (body.baseRevision > expected) return conflictAnswer(request, db, account, slot, { code: 'base-ahead', error: 'La revisione di partenza non corrisponde a quella online: la copia di questo dispositivo non può essere verificata.' });
    // The content is not behind the career kept online (read from the content on both sides): a copy of week 1 cannot replace week 21, whatever revision it declares.
    if (current && kept?.progress) {
      if (kept.careerId && kept.careerId !== decoded.info.careerId) return conflictAnswer(request, db, account, slot, { code: 'slot-mismatch', error: 'Online c’è un’altra carriera in questo slot.' });
      if (compareProgress(decoded.info.progress, kept.progress) < 0) return conflictAnswer(request, db, account, slot, { code: 'regression', error: 'La copia di questo dispositivo è più indietro della carriera online: non la sovrascrive.', localProgress: decoded.info.progress, remoteProgress: kept.progress });
    }
    const origin = { kind: 'auto', baseRevision: body.baseRevision, localRevision: decoded.info.localRevision, claimed: body.origin && typeof body.origin === 'object' ? { device: String(body.origin.device ?? '').slice(0, 40) || null, localRevision: Number.isSafeInteger(body.origin.localRevision) ? body.origin.localRevision : null } : null };
    const outcome = await writeSave(db, account, slot, { current, info: decoded.info, body, reason: 'sostituita', lastRevision: kept?.lastRevision ?? 0, origin });
    if (!outcome.written) return conflictAnswer(request, db, account, slot, { code: 'conflict' });
    const news = await readCareer(env, db, account.id, decoded, slot, outcome.revision);
    return json(request, { ok: true, slot, revision: outcome.revision, updatedAt: outcome.updatedAt, progress: decoded.info.progress, ...news });
  }
  return json(request, { error: 'Richiesta non riconosciuta.' }, 404);
}

// ---------- logos of the parties added to the shared catalogue (published by the owner, read by every player) ----------
// The owner's session writes them; everyone reads them, with no account: `GET /api/admin/catalog-logos/<id>` (immutable: the address the archive gives carries the hash of the image). The images are in the
// bucket LOGOS under `admin-logos/` (apart from the personal logos of the accounts, `logos/<user>/`), their metadata in the same KV namespace as the archive: a Worker of Test has its own bucket and its
// own namespace, so a logo of Test is never served by Production. Not configured (no bucket) the routes say so and the catalogue keeps its drawn marks.
const CATALOG_LOGOS_KEY = 'logo-catalogo';
const CATALOG_LOGO_PATH = /^\/api\/admin\/catalog-logos\/(admin-party-[a-z0-9-]{3,90}|party-[\w.-]{1,100})$/;
const catalogLogoKey = async (partyId, version) => `admin-logos/${(await sha256(partyId)).slice(0, 24)}-${version}`;
const catalogLogoIndex = async env => { const stored = await env.ADMIN_ARCHIVE.get(CATALOG_LOGOS_KEY, 'json'); return stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {}; };
const publicLogoRefs = index => Object.fromEntries(Object.entries(index).map(([id, item]) => [id, { sha256: item.sha256, mime: item.mime, version: item.version, bytes: item.bytes }]));
async function handleCatalogLogo(request, env, url, match) {
  const partyId = match[1];
  if (!env.LOGOS) return json(request, { error: 'L’archivio dei loghi non è configurato.' }, 503);
  const index = await catalogLogoIndex(env);
  if (request.method === 'GET') {
    const item = index[partyId];
    if (!item) return json(request, { error: 'Nessun logo pubblicato per questo partito.' }, 404);
    if (request.headers.get('if-none-match') === `"${item.sha256}"`) return new Response(null, { status: 304, headers: { etag: `"${item.sha256}"`, ...API_SECURITY_HEADERS, ...cors(request) } });
    const object = await env.LOGOS.get(await catalogLogoKey(partyId, item.version));
    if (!object) return json(request, { error: 'Il logo non è più disponibile.' }, 404);
    return new Response(await object.arrayBuffer(), { headers: { 'content-type': item.mime, 'cache-control': 'public, max-age=31536000, immutable', etag: `"${item.sha256}"`, ...API_SECURITY_HEADERS, ...cors(request) } });
  }
  if (request.method !== 'PUT' && request.method !== 'DELETE') return json(request, { error: 'Richiesta non riconosciuta.' }, 404);
  // writing: only the owner's session, never an account of a player
  if (!await sessionValid(env, request)) return json(request, { error: 'Sessione amministrativa scaduta: inserisci di nuovo il PIN.' }, 401);
  const current = index[partyId] ?? null;
  if (request.method === 'DELETE') {
    if (!current) return json(request, { ok: true, removed: false });
    delete index[partyId];
    await env.ADMIN_ARCHIVE.put(CATALOG_LOGOS_KEY, JSON.stringify(index));
    await env.LOGOS.delete(await catalogLogoKey(partyId, current.version)).catch(() => null);
    return json(request, { ok: true, removed: true });
  }
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_LOGO_BYTES) return json(request, { error: `Il logo supera ${MAX_LOGO_BYTES / 1024} KB.`, code: 'too-large' }, 413);
  const mime = sniffLogo(bytes);
  if (!mime) return json(request, { error: 'Il logo deve essere un’immagine PNG, JPEG o WebP.', code: 'type' }, 415);
  if (!current && Object.keys(index).length >= 400) return json(request, { error: 'Troppi loghi nel catalogo.', code: 'limit' }, 409);
  const sha = await sha256Bytes(bytes);
  if (current && current.sha256 === sha) return json(request, { ok: true, unchanged: true, ...publicLogoRefs({ [partyId]: current })[partyId] });
  const version = (current?.version ?? 0) + 1;
  try { await env.LOGOS.put(await catalogLogoKey(partyId, version), bytes, { httpMetadata: { contentType: mime } }); } catch { return json(request, { error: 'L’archivio non ha salvato l’immagine.' }, 502); }
  index[partyId] = { sha256: sha, mime, bytes: bytes.length, version, updatedAt: new Date().toISOString() };
  await env.ADMIN_ARCHIVE.put(CATALOG_LOGOS_KEY, JSON.stringify(index));
  if (current) await env.LOGOS.delete(await catalogLogoKey(partyId, current.version)).catch(() => null);
  return json(request, { ok: true, ...publicLogoRefs({ [partyId]: index[partyId] })[partyId] });
}

async function handleApi(request, env, ctx = null) {
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...API_SECURITY_HEADERS, ...cors(request) } });
  if (url.pathname === '/api/translate' || url.pathname === '/api/translate/status') return handleTranslate(request, env, json, url, ensureSchema);
  if (url.pathname === '/api/testlab/qa') { if (env.ACCOUNTS) await ensureSchema(env.ACCOUNTS); return handleQa(request, env, { json, account: env.ACCOUNTS ? await accountOf(env.ACCOUNTS, request) : null }); }   // TEST only (worker-qa.js)
  if (url.pathname.startsWith('/api/testlab')) return handleTestLab(request, env, url, { json, accountOf, ensureSchema });
  if (url.pathname.startsWith('/api/push/')) return handlePush(request, env, url, { json, accountOf, ensureSchema });
  if (url.pathname.startsWith('/api/mp/')) {
    const answer = await handleMultiplayer(request, env, url, { json, accountOf, ensureSchema, levels: passLevels(env, env.ACCOUNTS) });
    // Push notifications (PUSH_ENABLED=1): what this request changed is turned into messages right after the answer; a failure here never touches the answer.
    if (env.PUSH_ENABLED === '1' && request.method !== 'GET' && answer.status < 400 && env.ACCOUNTS) {
      const work = pushSweep(env, env.ACCOUNTS).then(() => deliverPending(env, env.ACCOUNTS)).catch(() => null);
      if (ctx?.waitUntil) ctx.waitUntil(work); else await work;
    }
    return answer;
  }
  if (url.pathname.startsWith('/api/billing')) return handleBilling(request, env, url, { json, accountOf, ensureSchema });
  if (url.pathname.startsWith('/api/account') || url.pathname.startsWith('/api/saves') || url.pathname.startsWith('/api/logos')) return handleAccounts(request, env, url);
  if (!env.ADMIN_ARCHIVE) return json(request, { error: 'Archivio condiviso non configurato.' }, 503);
  const catalogLogo = CATALOG_LOGO_PATH.exec(url.pathname);
  if (catalogLogo) return handleCatalogLogo(request, env, url, catalogLogo);
  if (url.pathname === '/api/admin' && request.method === 'GET') {
    const archive = await env.ADMIN_ARCHIVE.get(ARCHIVE_KEY, 'json') ?? emptyArchive();
    // the personal logos are not served (they stay on each device); the logos of the parties of the catalogue are referenced by their hash, to be read at /api/admin/catalog-logos/<id>
    const body = { ...archive, logos: {}, logoRefs: publicLogoRefs(await catalogLogoIndex(env)), configured: Boolean(await env.ADMIN_ARCHIVE.get(PIN_KEY)), source: 'user' };
    // the same archive is not sent twice: the tag is the hash of what would be sent; a client that already has it gets «not modified» (a few bytes) and keeps its copy
    const tag = `"${(await sha256(JSON.stringify(body))).slice(0, 24)}"`;
    if (request.headers.get('if-none-match') === tag) return new Response(null, { status: 304, headers: { etag: tag, 'cache-control': 'no-store', ...API_SECURITY_HEADERS, ...cors(request) } });
    const response = json(request, body);
    response.headers.set('etag', tag);   // (cache-control stays «no-store» like every answer of the API: the client sends the tag itself, the browser keeps nothing)
    return response;
  }
  // Is this browser's owner session still valid? The game shows the admin area only after the server says so.
  if (url.pathname === '/api/admin/session' && request.method === 'GET') {
    return await sessionValid(env, request) ? json(request, { valid: true }) : json(request, { error: 'Sessione amministrativa non valida o scaduta.' }, 401);
  }
  if (url.pathname === '/api/admin/session' && request.method === 'POST') {
    const guard = await tooManyFailures(env, request);
    if (guard.blocked) return json(request, { error: 'Troppi tentativi: riprova tra 15 minuti.' }, 429);
    const body = await request.json().catch(() => ({}));
    const pin = String(body.pin ?? '');
    if (pin.length < 6 || pin.length > 64) return json(request, { error: 'Il PIN deve avere da 6 a 64 caratteri.' }, 400);
    const stored = await env.ADMIN_ARCHIVE.get(PIN_KEY, 'json');
    const fail = async message => { await env.ADMIN_ARCHIVE.put(guard.key, String(guard.count + 1), { expirationTtl: 900 }); return json(request, { error: message }, 401); };
    if (!stored) {
      // First connection: the setup code (a Worker secret known only to the owner) binds the PIN to the archive.
      if (!env.ADMIN_SETUP_CODE || !equalStrings(String(body.setupCode ?? ''), env.ADMIN_SETUP_CODE)) return fail('Codice di attivazione non corretto.');
      const salt = randomToken(12);
      await env.ADMIN_ARCHIVE.put(PIN_KEY, JSON.stringify({ salt, hash: await pinHash(pin, salt), since: new Date().toISOString(), epoch: '1' }));
    } else if (!equalStrings(await pinHash(pin, stored.salt), stored.hash)) return fail('PIN non corretto.');
    const token = randomToken();
    await env.ADMIN_ARCHIVE.put(`sessione:${token}`, credentialEpoch(await env.ADMIN_ARCHIVE.get(PIN_KEY, 'json')), { expirationTtl: SESSION_SECONDS });
    return json(request, { token, expiresIn: SESSION_SECONDS });
  }
  // Rotation of the owner's credential. Either the open session plus the current credential, or the Worker's setup code (the owner's way back in if the credential is lost).
  // The same attempt limit as the login applies; every older session stops working; the new credential is returned to nobody and written nowhere in clear.
  if (url.pathname === '/api/admin/credential' && request.method === 'POST') {
    const guard = await tooManyFailures(env, request);
    if (guard.blocked) return json(request, { error: 'Troppi tentativi: riprova tra 15 minuti.' }, 429);
    const body = await request.json().catch(() => ({}));
    const newPin = String(body.newPin ?? '');
    if (newPin.length < 6 || newPin.length > 64) return json(request, { error: 'La nuova credenziale deve avere da 6 a 64 caratteri.' }, 400);
    const stored = await env.ADMIN_ARCHIVE.get(PIN_KEY, 'json');
    const fail = async (message, status = 401) => { await env.ADMIN_ARCHIVE.put(guard.key, String(guard.count + 1), { expirationTtl: 900 }); return json(request, { error: message }, status); };
    const viaSetupCode = typeof body.setupCode === 'string' && body.setupCode.length > 0;
    if (viaSetupCode) {
      if (!env.ADMIN_SETUP_CODE || !equalStrings(body.setupCode, env.ADMIN_SETUP_CODE)) return fail('Codice di attivazione non corretto.');
    } else {
      if (!stored) return fail('Nessuna credenziale da sostituire: serve il codice di attivazione.', 409);
      if (!await sessionValid(env, request)) return fail('Sessione amministrativa non valida o scaduta.');
      if (!equalStrings(await pinHash(String(body.currentPin ?? ''), stored.salt), stored.hash)) return fail('La credenziale attuale non è corretta.');
    }
    if (stored && equalStrings(await pinHash(newPin, stored.salt), stored.hash)) return json(request, { error: 'La nuova credenziale deve essere diversa da quella attuale.' }, 400);
    const record = await replaceCredential(env, newPin);
    const token = randomToken();
    await env.ADMIN_ARCHIVE.put(`sessione:${token}`, record.epoch, { expirationTtl: SESSION_SECONDS });
    return json(request, { ok: true, token, expiresIn: SESSION_SECONDS, since: record.since });
  }
  // The owner's statistics: the same session as the rest of the area (the PIN), nothing for anybody else. The database of the accounts is the one the statistics are made from.
  if (url.pathname === '/api/admin/stats' && (request.method === 'GET' || request.method === 'PUT')) {
    if (!await sessionValid(env, request)) return json(request, { error: 'Sessione amministrativa non valida o scaduta.' }, 401);
    if (!env.ACCOUNTS) return json(request, { error: 'Gli account non sono configurati su questo sito: non c’è nulla da contare.' }, 503);
    try {
      await ensureSchema(env.ACCOUNTS);
      if (request.method === 'GET') return json(request, await adminStats(env, env.ACCOUNTS, { days: Number(url.searchParams.get('days')) || 90 }));
      const body = await request.json().catch(() => ({}));
      return json(request, { ok: true, saved: await recordInstalls(env.ACCOUNTS, { day: String(body.day ?? ''), store: String(body.store ?? ''), installs: Number(body.installs), source: body.source }) });
    } catch (error) { return json(request, { error: error.status ? error.message : 'Errore interno delle statistiche.' }, error.status ?? 500); }
  }
  // the reports of the players (Multiplayer and chat between friends), for the owner only
  if (url.pathname === '/api/admin/reports' && request.method === 'GET') {
    if (!await sessionValid(env, request)) return json(request, { error: 'Sessione amministrativa non valida o scaduta.' }, 401);
    if (!env.ACCOUNTS) return json(request, { error: 'Gli account non sono configurati su questo sito.' }, 503);
    try { return json(request, { ok: true, ...(await reportsForStaff(env.ACCOUNTS)) }); } catch { return json(request, { error: 'Errore interno delle segnalazioni.' }, 500); }
  }
  if (url.pathname === '/api/admin' && request.method === 'PUT') {
    if (!await sessionValid(env, request)) return json(request, { error: 'Sessione amministrativa scaduta: inserisci di nuovo il PIN.' }, 401);
    const text = await request.text();
    if (text.length > MAX_BYTES) return json(request, { error: 'Archivio troppo grande.' }, 413);
    let archive;
    try { archive = cleanArchive(JSON.parse(text)); } catch (error) { return json(request, { error: error.message || 'Archivio non valido.' }, 400); }
    // Logos are personal now (kept on each player's device): the shared archive neither takes nor serves them. What an earlier version had stored there is left exactly as it is.
    const stored = await env.ADMIN_ARCHIVE.get(ARCHIVE_KEY, 'json');
    if (stored?.logos && typeof stored.logos === 'object') archive.logos = stored.logos;
    await env.ADMIN_ARCHIVE.put(ARCHIVE_KEY, JSON.stringify(archive));
    return json(request, { ok: true, updatedAt: archive.updatedAt, parties: Object.keys(archive.parties).length, politicians: Object.keys(archive.politicians).length, addedParties: Object.keys(archive.addedParties).length, hidden: Object.values(archive.hidden).filter(item => item.hidden).length });
  }
  return json(request, { error: 'Richiesta non riconosciuta.' }, 404);
}

async function serveRequest(request, env, ctx = null) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      const api = asked => handleApi(asked, env, ctx);
      try { return await (/^\/api\/admin(\/|$)/.test(url.pathname) ? handleAdmin(request, env, { json, sessionValid, serve: api }) : api(request)); }
      catch (error) { return json(request, { error: url.pathname.startsWith('/api/admin') ? 'Errore interno dell’archivio condiviso.' : 'Errore interno del servizio account.' }, 500); }
    }
    if (url.pathname === ADMIN_PATH || url.pathname === `${ADMIN_PATH}/`) { const page = adminPage(request, env); if (page) return page; }   // (only where ADMIN_PAGE="1"; elsewhere the address does not exist)
    // The production Worker serves no game: only the pages of the portal (confirm the e-mail, new password, legal pages, account deletion). The private test site sets GAME_WEB=1 (behind Cloudflare Access) and serves everything.
    if (env.GAME_WEB !== '1' && !PORTAL_PATHS.test(url.pathname)) return new Response('Non trovato.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' } });
    return env.ASSETS.fetch(request);
  }

export default {
  async fetch(request, env, ctx) {
    // Private TEST site only (TEST_ACCESS_ENABLED=1): nothing, API and assets included, is reachable without the password session.
    const gated = await testAccessGate(request, env);
    if (gated) return gated;
    const answer = await serveRequest(request, env, ctx);
    return env.TEST_ACCESS_ENABLED === '1' ? privateResponse(answer) : answer;
  },
  // Daily (wrangler.jsonc, triggers.crons): expired sessions and old attempts go even when nobody logs in.
  async scheduled(event, env, ctx) {
    if (!env.ACCOUNTS) return;
    // Every minute ("* * * * *"): only the weeks of the LIVE matches, on time (worker-mp-career.js, liveTick). One read when nobody plays live; no housekeeping, no notifications, no schema.
    const cron = String(event?.cron ?? ''), db = env.ACCOUNTS, job = (name, work) => runJob(db, name, work, { cron }), now = () => new Date().toISOString();
    if (cron === '* * * * *') { if (multiplayerEnabled(env)) ctx.waitUntil(job('live', async () => { const errors = [], moved = await tickLive(env, db, { errors }); return { seen: moved + errors.length, moved, errors }; })); return; }
    // A timetable of every few minutes (it starts with "*/") only moves the Multiplayer and the notifications on: a search goes on, a turn expires and the message leaves with the game closed. The housekeeping stays daily.
    // Every job writes when it starts and when it ends (worker-jobs.js): one that fails is told in the admin area and does not stop the next.
    const often = cron.startsWith('*/');
    ctx.waitUntil((async () => {
      await ensureSchema(db);
      if (!often) await job('pulizie', async () => { await cleanupExpired(db); await runRetention(env); return {}; });
      if (multiplayerEnabled(env)) {
        await job('ricerche', async () => { await ensureMultiplayerSchema(db); const out = await sweepMultiplayer(db, now(), { force: true, pairing: searchPairing }); return { seen: out.lobbies + out.ready + out.queue + (out.paired ?? 0), moved: out.lobbies + out.ready + out.queue + (out.paired ?? 0), errors: out.errors }; });
        for (const part of ['turni', 'club', 'duelli']) await job(part, () => sweepRunningMatches(env, db, now(), null, part));
      }
      if (env.PUSH_ENABLED === '1') await job('notifiche', async () => { if (!often) await cleanupPush(db); await pushSweep(env, db); await deliverPending(env, db); return {}; });
    })());
  }
};
