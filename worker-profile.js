// THE GLOBAL PROFILE of an account: a public name (never the login), a drawn avatar of its own, a short text, what it wears (data/cosmetics.js), the achievements it shows, who can see it. It is not the leader of a career and never reads one:
// no party, no ideology, no vote, no e-mail, no login name, no internal id leaves from here.
//   GET /api/account/profile          the own profile, the items owned, the numbers of the page
//   PUT /api/account/profile          { baseRev, name?, bio?, avatar?, equipped?, showcase?, privacy? }: compare-and-swap on `rev` (two devices: the second is told, 409, and receives the current one)
//   POST /api/mp/cards                 { names }: the small cards of the lists (worker-multiplayer.js); GET /api/mp/users/<name>/profile: the read-only profile of somebody else
// The Multiplayer asks HERE for every name (namesOfMany, userByName): an account that never chose one is «Palazzo 7K2QX», made once.
import { avatarItemId, BIO_MAX, bioProblem, cleanEquipped, cleanText, DEFAULT_EQUIPPED, NAME_DAYS, nameKey, nameProblem, PRIVACY, SHOWCASE_MAX } from './src/data/cosmetics.js';
import { ACHIEVEMENTS, ACHIEVEMENTS_VERSION, distinctCareers } from './src/data/achievements.js';
import { defaultAvatarFor, isFreeItem, isPassItem, normalizeAvatar, PREMIUM_ENTITLEMENT, PREMIUM_FIELDS } from './src/core/avatar.js';
import { ownedItems } from './worker-rewards.js';

export const PROFILE_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS profiles (user_id TEXT PRIMARY KEY, display_name TEXT NOT NULL, name_norm TEXT NOT NULL, named INTEGER NOT NULL DEFAULT 0, name_changed_at TEXT, bio TEXT, avatar TEXT, equipped TEXT, showcase TEXT, privacy TEXT NOT NULL DEFAULT 'amici', rev INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL)",
  'CREATE UNIQUE INDEX IF NOT EXISTS profiles_name ON profiles (name_norm)'
];
export const PROFILE_TABLES = ['profiles'];
const DAY = 86_400_000;
const parse = text => { try { return JSON.parse(text ?? 'null'); } catch { return null; } };
const all = async statement => (await statement.all()).results ?? [];
const chunks = list => { const out = []; for (let k = 0; k < list.length; k += 90) out.push(list.slice(k, k + 90)); return out; };
const marks = list => list.map(() => '?').join(',');

// ---------- names ----------
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const neutralName = () => `Palazzo ${[...crypto.getRandomValues(new Uint8Array(5))].map(byte => LETTERS[byte % LETTERS.length]).join('')}`;
// The row of an account, made on the first need. A neutral name already taken is simply drawn again.
export async function ensureProfile(db, userId) {
  const read = () => db.prepare('SELECT * FROM profiles WHERE user_id = ?').bind(userId).first();
  let row = await read();
  for (let tries = 0; !row && tries < 6; tries++) { const name = neutralName(); await db.prepare('INSERT OR IGNORE INTO profiles (user_id, display_name, name_norm, updated_at) SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM users WHERE id = ?)').bind(userId, name, nameKey(name), new Date().toISOString(), userId).run(); row = await read(); if (!row && !(await db.prepare('SELECT 1 AS yes FROM users WHERE id = ?').bind(userId).first())) return null; }
  return row;
}
export async function namesOfMany(db, ids) {
  const out = new Map(), unique = [...new Set(ids.filter(Boolean))];
  for (const part of chunks(unique)) for (const row of await all(db.prepare(`SELECT user_id AS id, display_name AS name FROM profiles WHERE user_id IN (${marks(part)})`).bind(...part))) out.set(row.id, row.name);
  for (const id of unique) if (!out.has(id)) { const row = await ensureProfile(db, id); if (row) out.set(id, row.display_name); }   // (an account of before: once)
  return out;
}
export const nameOf = async (db, id) => (id ? (await namesOfMany(db, [id])).get(id) ?? null : null);
// { id, username }: `username` is the word the Multiplayer has always used for the name of a player; it holds the PUBLIC name.
export async function userByName(db, name) {
  const key = typeof name === 'string' && name.length <= 80 ? nameKey(name) : '';
  return key ? db.prepare('SELECT user_id AS id, display_name AS username FROM profiles WHERE name_norm = ?').bind(key).first() : null;
}
export async function searchNames(db, text, except, limit = 8) {
  const key = nameKey(text); if (key.length < 3) return [];
  return all(db.prepare('SELECT user_id AS id, display_name AS username FROM profiles WHERE name_norm >= ? AND name_norm < ? AND user_id <> ? ORDER BY name_norm LIMIT ?').bind(key, `${key}\u{10ffff}`, except, limit));
}
// The players of a match or of a tournament keep the name they had when they joined (the login, in the old ones): whoever reads sees the public name of today.
export async function withPublicNames(db, players) {
  const names = await namesOfMany(db, players.map(item => item.user_id));
  return players.map(item => (names.has(item.user_id) ? { ...item, name: names.get(item.user_id) } : item));
}

// ---------- who sees what ----------
const table = (promise, empty = []) => promise.catch(() => empty);   // (the tables of the Multiplayer exist only once it was used)
async function relations(db, viewer, ids) {
  const friends = new Set(), blocked = new Set();
  for (const part of chunks(ids).flatMap(list => [list.slice(0, 45), list.slice(45)]).filter(list => list.length)) {
    for (const row of await table(all(db.prepare(`SELECT user_a AS a, user_b AS b FROM mp_friends WHERE (user_a = ? AND user_b IN (${marks(part)})) OR (user_b = ? AND user_a IN (${marks(part)}))`).bind(viewer, ...part, viewer, ...part)))) friends.add(row.a === viewer ? row.b : row.a);
    for (const row of await table(all(db.prepare(`SELECT blocker AS a, blocked AS b FROM mp_blocks WHERE (blocker = ? AND blocked IN (${marks(part)})) OR (blocked = ? AND blocker IN (${marks(part)}))`).bind(viewer, ...part, viewer, ...part)))) blocked.add(row.a === viewer ? row.b : row.a);
  }
  return id => id === viewer || (!blocked.has(id) && { friend: friends.has(id) });
}
const allowed = (row, relation) => relation === true || Boolean(relation) && (row.privacy === 'pubblico' || row.privacy === 'amici' && relation.friend);
const avatarOf = (row, id) => normalizeAvatar(parse(row.avatar) ?? {}, defaultAvatarFor(row.name_norm ?? id));
// The accounts among `ids` whose profile this person can see (their own included).
export async function openTo(db, viewer, ids) {
  const unique = [...new Set(ids.filter(Boolean))], out = new Set(); if (!unique.length) return out;
  const relation = await relations(db, viewer, unique);
  for (const part of chunks(unique)) for (const row of await all(db.prepare(`SELECT user_id, privacy FROM profiles WHERE user_id IN (${marks(part)})`).bind(...part))) if (allowed(row, relation(row.user_id))) out.add(row.user_id);
  return out;
}
// How each account looks today: its avatar and the frame it wears (kept with the final ranking of a season, worker-mp-archive.js).
export async function lookOf(db, ids) {
  const out = new Map();
  for (const part of chunks([...new Set(ids)])) for (const row of await all(db.prepare(`SELECT user_id, name_norm, avatar, equipped FROM profiles WHERE user_id IN (${marks(part)})`).bind(...part))) out.set(row.user_id, { avatar: avatarOf(row, row.user_id), frame: ({ ...DEFAULT_EQUIPPED, ...parse(row.equipped) }).cornice });
  return out;
}
// The card of a list: name for everybody; the rest only for whoever the owner lets in.
export async function cardsOf(db, viewer, ids, { levels = null } = {}) {
  const unique = [...new Set(ids.filter(Boolean))], out = new Map(); if (!unique.length) return out;
  await namesOfMany(db, unique);
  const relation = await relations(db, viewer, unique), level = levels ? await levels(unique) : new Map();
  for (const part of chunks(unique)) for (const row of await all(db.prepare(`SELECT * FROM profiles WHERE user_id IN (${marks(part)})`).bind(...part))) {
    const rel = relation(row.user_id), worn = { ...DEFAULT_EQUIPPED, ...parse(row.equipped) };
    out.set(row.user_id, allowed(row, rel) ? { name: row.display_name, open: true, title: worn.titolo, frame: worn.cornice, badge: worn.distintivo, avatar: avatarOf(row, row.user_id), ...(level.get(row.user_id) ? { level: level.get(row.user_id).level } : {}) } : { name: row.display_name, open: false });
  }
  return out;
}
async function shown(db, userId, showcase) {
  const wanted = (Array.isArray(showcase) ? showcase : []).slice(0, SHOWCASE_MAX); if (!wanted.length) return [];
  const best = new Map((await table(all(db.prepare('SELECT achievement_id AS id, MAX(tier) AS tier FROM achievements WHERE user_id = ? GROUP BY achievement_id').bind(userId)))).map(row => [row.id, row.tier]));
  return wanted.filter(id => best.has(id)).map(id => ({ id, tier: best.get(id) }));
}
// Somebody else's profile, or null when its owner does not show it to this person (the caller answers the same for «does not exist» and «blocked»).
export async function publicProfile(db, viewer, userId, { levels = null } = {}) {
  const row = await ensureProfile(db, userId); if (!row) return null;
  const rel = (await relations(db, viewer, [userId]))(userId); if (!allowed(row, rel)) return null;
  const worn = { ...DEFAULT_EQUIPPED, ...parse(row.equipped) }, level = levels ? (await levels([userId])).get(userId) ?? null : null;
  return { name: row.display_name, bio: row.bio ?? '', avatar: avatarOf(row, userId), equipped: worn, showcase: await shown(db, userId, parse(row.showcase)), unlocked: Number((await table(all(db.prepare('SELECT COUNT(*) AS n FROM achievements WHERE user_id = ?').bind(userId))))[0]?.n ?? 0), level: level?.level ?? null, season: level?.season ?? null };
}

// ---------- the own profile ----------
const rightsOf = async (db, userId) => new Set((await all(db.prepare('SELECT entitlement FROM entitlements WHERE user_id = ? AND active = 1 AND (expires_at IS NULL OR expires_at > ?)').bind(userId, Date.now()))).map(row => row.entitlement));
// Only what the account owns can be worn: the free options, the packs it bought, the items it was given one by one.
export function cleanAvatar(value, owned, rights, seed) {
  const avatar = normalizeAvatar(value && typeof value === 'object' && !Array.isArray(value) ? value : {}, defaultAvatarFor(seed));
  for (const field of PREMIUM_FIELDS) {
    const id = avatar[field]; if (!id || id === 'nessuno') continue;
    if (isPassItem(field, id) ? !owned.has(avatarItemId(field, id)) : !isFreeItem(field, id) && !rights.has(PREMIUM_ENTITLEMENT[field])) delete avatar[field];
  }
  return avatar;
}
async function mpNumbers(db, userId) {
  const rows = await table(all(db.prepare("SELECT season, rating, ranked, completed, won, lost FROM mp_ratings WHERE user_id = ?").bind(userId)));
  const world = rows.find(row => row.season === 'world') ?? null;
  return { completed: Number(world?.completed ?? 0), won: Number(world?.won ?? 0), lost: Number(world?.lost ?? 0), rating: world?.ranked ? Number(world.rating) : null };
}
export async function ownProfile(db, userId, { levels = null } = {}) {
  const row = await ensureProfile(db, userId); if (!row) return null;
  const items = await ownedItems(db, userId), owned = new Set(items.map(item => item.id)), rights = await rightsOf(db, userId);
  const [mp, metrics, tiers, level] = await Promise.all([mpNumbers(db, userId), all(db.prepare('SELECT metrics FROM achievement_progress WHERE user_id = ?').bind(userId)), all(db.prepare('SELECT achievement_id AS id, MAX(tier) AS tier, COUNT(*) AS n FROM achievements WHERE user_id = ? GROUP BY achievement_id').bind(userId)), levels ? levels([userId]) : new Map()]);
  const careers = distinctCareers(metrics.map(item => parse(item.metrics))), sum = key => careers.reduce((total, item) => total + Number(item?.[key] ?? 0), 0);
  const next = row.named && row.name_changed_at ? Date.parse(row.name_changed_at) + NAME_DAYS * DAY : 0;
  return {
    name: row.display_name, named: Boolean(row.named), nameFrom: next > Date.now() ? new Date(next).toISOString() : null, bio: row.bio ?? '', avatar: cleanAvatar(parse(row.avatar), owned, rights, row.name_norm), equipped: cleanEquipped(parse(row.equipped), owned),
    showcase: (parse(row.showcase) ?? []).filter(id => tiers.some(item => item.id === id)), privacy: PRIVACY[row.privacy] ? row.privacy : 'amici', rev: row.rev, items, tiers: tiers.map(item => ({ id: item.id, tier: item.tier })), unlocked: tiers.reduce((sum, item) => sum + Number(item.n), 0), total: ACHIEVEMENTS.reduce((sum, item) => sum + item.steps.length, 0),
    stats: { ...mp, careers: careers.length, weeks: sum('weeks'), wins: sum('wins'), approved: sum('approved') }, level: level.get(userId)?.level ?? null, season: level.get(userId)?.season ?? null, version: ACHIEVEMENTS_VERSION
  };
}
export async function saveProfile(db, account, body, now = Date.now()) {
  if (!body || typeof body !== 'object' || !Number.isInteger(body.baseRev)) return [400, { error: 'Richiesta non valida.', code: 'invalid' }];
  const row = await ensureProfile(db, account.id), at = new Date(now).toISOString();
  if (!row) return [404, { error: 'Profilo non trovato.', code: 'not-found' }];
  const next = { display_name: row.display_name, name_norm: row.name_norm, named: row.named, name_changed_at: row.name_changed_at, bio: row.bio, avatar: row.avatar, equipped: row.equipped, showcase: row.showcase, privacy: row.privacy };
  if (body.name !== undefined) {
    const name = cleanText(body.name, 80);
    if (name !== row.display_name) {
      const problem = nameProblem(name, { username: account.username }); if (problem) return [422, { error: problem, code: 'name' }];
      const key = nameKey(name), other = key !== row.name_norm;
      if (other && row.named && row.name_changed_at && Date.parse(row.name_changed_at) + NAME_DAYS * DAY > now) return [429, { error: `Puoi cambiare il nome pubblico una volta ogni ${NAME_DAYS} giorni.`, code: 'name-wait' }];
      if (other && await db.prepare('SELECT 1 AS yes FROM profiles WHERE name_norm = ? AND user_id <> ?').bind(key, account.id).first()) return [409, { error: 'Questo nome pubblico è già usato.', code: 'name-taken' }];
      Object.assign(next, { display_name: name, name_norm: key, named: 1, name_changed_at: other ? at : row.name_changed_at });
    }
  }
  if (body.bio !== undefined) { const problem = bioProblem(body.bio); if (problem) return [422, { error: problem, code: 'bio' }]; next.bio = cleanText(body.bio, BIO_MAX) || null; }
  if (body.privacy !== undefined) { if (!Object.hasOwn(PRIVACY, String(body.privacy))) return [400, { error: 'Richiesta non valida.', code: 'invalid' }]; next.privacy = body.privacy; }
  if (body.avatar !== undefined || body.equipped !== undefined) {
    const owned = new Set((await ownedItems(db, account.id)).map(item => item.id));
    if (body.avatar !== undefined) next.avatar = JSON.stringify(cleanAvatar(body.avatar, owned, await rightsOf(db, account.id), next.name_norm));
    if (body.equipped !== undefined) next.equipped = JSON.stringify(cleanEquipped(body.equipped, owned));
  }
  if (body.showcase !== undefined) { const have = new Set((await all(db.prepare('SELECT DISTINCT achievement_id AS id FROM achievements WHERE user_id = ?').bind(account.id))).map(item => item.id)); next.showcase = JSON.stringify([...new Set(Array.isArray(body.showcase) ? body.showcase : [])].filter(id => have.has(id)).slice(0, SHOWCASE_MAX)); }
  let out;
  try {
    out = await db.prepare('UPDATE profiles SET display_name = ?, name_norm = ?, named = ?, name_changed_at = ?, bio = ?, avatar = ?, equipped = ?, showcase = ?, privacy = ?, rev = rev + 1, updated_at = ? WHERE user_id = ? AND rev = ?').bind(next.display_name, next.name_norm, next.named, next.name_changed_at, next.bio, next.avatar, next.equipped, next.showcase, next.privacy, at, account.id, body.baseRev).run();
  } catch (error) { if (/unique/i.test(String(error?.message))) return [409, { error: 'Questo nome pubblico è già usato.', code: 'name-taken' }]; throw error; }
  if (!(out?.meta?.changes > 0)) return [409, { error: 'Il profilo è stato modificato da un altro dispositivo.', code: 'conflict' }];
  return [200, { ok: true }];
}
export async function handleProfile(request, env, url, { json, account, db, guard, levels }) {
  const mine = async () => ({ ok: true, profile: await ownProfile(db, account.id, { levels }) });
  if (request.method === 'GET') return json(request, await mine());
  if (request.method !== 'PUT') return json(request, { error: 'Metodo non consentito.' }, 405);
  const limit = await guard(); if (limit.blocked) return json(request, { error: 'Troppe modifiche: riprova tra qualche minuto.', code: 'rate' }, 429);
  await limit.record();
  const text = await request.text(); if (text.length > 8000) return json(request, { error: 'Richiesta troppo grande.', code: 'invalid' }, 413);
  const [status, body] = await saveProfile(db, account, parse(text));
  return json(request, status === 200 || body.code === 'conflict' ? { ...(await mine()), ...body } : body, status);
}
