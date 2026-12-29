// THE QA FIXTURE of the private TEST site: an account of the owner's list can see, wear and claim EVERYTHING (the 30 levels of Premium, the 15 free ones, every cosmetic, the two special modes) without a purchase; another list holds the accounts
// that must stay without any right, to check that what is closed is really closed. Decided here, never by the client: nothing in localStorage, in the address or in a request body can turn it on.
//   GET  /api/testlab/qa     { enabled, profile: 'QA_ALL_REWARDS' | 'NORMAL_NO_ENTITLEMENTS' | null, active }
//   POST /api/testlab/qa     { action: 'grant' | 'revoke' }
// It exists only where ALL of these are true (production has none of them): TEST_ACCESS_ENABLED="1", QA_FIXTURE_ENABLED="1", PUBLIC_BASE_URL on a host named «test», the user name in QA_ALL_REWARDS_ACCOUNTS (comma separated).
// Every row carries the mark «qa-test» and is not a purchase: nothing is written in `purchases`, and the prizes claimed with it, chests included, stay in the deposit of that account of TEST. `revoke` takes all of it back, claims and waiting vouchers included,
// so that the claims can be tried again. No migration, no catalogue and no table of its own: only a note in the KV of TEST says since when an account has it.
import { PROFILE_ITEMS, isFree } from './src/data/cosmetics.js';
import { COLLECTIONS, COLLE_ITEMS, RETIRED_ITEMS, partsOf } from './src/data/chests.js';
import { ACHIEVEMENTS, tierItems } from './src/data/achievements.js';
import { FREE, LEVELS, PREMIUM, configOf, xpAt } from './src/data/pass-season.js';
import { MODE_PRODUCTS } from './src/data/mode-access.js';
import { grantStatement } from './worker-rewards.js';
import { QA_MARK } from './worker-qa-mark.js';
import { currentSeason } from './worker-pass.js';
import { chestStatement } from './worker-chests.js';

export { QA_MARK };
const names = value => String(value ?? '').split(',').map(item => item.trim().toLowerCase()).filter(Boolean);
export function qaEnabled(env) {
  if (env?.TEST_ACCESS_ENABLED !== '1' || env?.QA_FIXTURE_ENABLED !== '1' || !env?.ADMIN_ARCHIVE) return false;
  try { return /(^|[.-])test([.-]|$)/.test(new URL(env.PUBLIC_BASE_URL).hostname); } catch { return false; }
}
export function qaProfile(env, account) {
  if (!qaEnabled(env) || !account) return null;
  const name = String(account.username ?? '').toLowerCase();
  return names(env.QA_NO_ENTITLEMENTS_ACCOUNTS).includes(name) ? 'NORMAL_NO_ENTITLEMENTS' : names(env.QA_ALL_REWARDS_ACCOUNTS).includes(name) ? 'QA_ALL_REWARDS' : null;
}
export const QA_ENTITLEMENTS = Object.freeze([...MODE_PRODUCTS.map(item => item.entitlement), 'wardrobe_presidential', 'accessories', 'archive_plus', 'reactions_pack']);
// Everything the account can own — the objects of the season, of the ranking, of the silver chests, the bonuses, the reactions — except what a chest always holds (the Presidenziale given here, the two Tricolori claimed with the Pass): those objects come out of the
// opening, so that it can be seen with its real prizes. Of the collections «Argento», «Bandiera» and «Colle» the last pieces are left to the chests given here: one after the other they show an object that was missing, then the collection complete.
const LAST = Object.freeze(['win-argento', 'win-frecce', 'title-alfiere', 'frame-torrino', 'title-alta-rappresentanza']);
const QA_CHESTS = Object.freeze([['tricolore', 3], ['argento', 2], ['presidenziale', 1]]);
const inside = new Set([...['onori', 'picchetto'].flatMap(key => COLLECTIONS[key].items), ...LAST, ...RETIRED_ITEMS]);
export const qaItems = () => [...new Set([...PROFILE_ITEMS.filter(item => !isFree(item.id) && !inside.has(item.id)).map(item => item.id), ...[...FREE, ...PREMIUM].flatMap(item => item.items ?? []), ...ACHIEVEMENTS.flatMap(def => [0, 1, 2, 3].flatMap(tier => tierItems(def, tier))), ...COLLE_ITEMS.flatMap(partsOf).filter(id => !inside.has(id))])];   // the outfit of «Colle» is not a profile item: named here
const noteKey = userId => `qa:${userId}`;

async function grant(env, db, userId, now) {
  const at = new Date(now).toISOString(), season = currentSeason(env, now), cfg = configOf(env.PASS_CONFIG), statements = [];
  for (const key of QA_ENTITLEMENTS) statements.push(db.prepare("INSERT INTO entitlements (user_id, entitlement, active, source_token_hash, expires_at, state, updated_at) VALUES (?, ?, 1, ?, NULL, 'QA_TEST', ?) ON CONFLICT(user_id, entitlement) DO UPDATE SET active = 1, source_token_hash = excluded.source_token_hash, expires_at = NULL, state = 'QA_TEST', updated_at = excluded.updated_at WHERE entitlements.active = 0").bind(userId, key, QA_MARK, at));
  for (const item of qaItems()) statements.push(grantStatement(db, userId, item, QA_MARK, season.id, at));
  // every medal at every level: rows of the fixture, without the vouchers a real medal brings
  for (const def of ACHIEVEMENTS) for (let tier = 0; tier < def.steps.length; tier++) statements.push(db.prepare('INSERT OR IGNORE INTO achievements (user_id, achievement_id, tier, version, scope, source_ref, retro, unlocked_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)').bind(userId, def.id, tier, def.version, def.scope, QA_MARK, at));
  statements.push(db.prepare("INSERT OR IGNORE INTO pass_rights (id, user_id, kind, season_id, source, state, starts_at, ends_at, level_cap, created_at, updated_at) SELECT ?, ?, 'stagione', ?, ?, 'attivo', ?, NULL, NULL, ?, ? WHERE NOT EXISTS (SELECT 1 FROM pass_rights WHERE user_id = ? AND season_id = ? AND state = 'attivo' AND kind <> 'abbonamento')").bind(`${QA_MARK}:${season.id}:${userId}`, userId, season.id, QA_MARK, now, at, at, userId, season.id));
  statements.push(db.prepare("INSERT OR IGNORE INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, career_id, at) VALUES (?, ?, ?, 'qa', ?, ?, NULL, ?)").bind(userId, season.id, `${QA_MARK}:livelli`, xpAt(LEVELS, cfg) + 3 * cfg.bonusEvery, at.slice(0, 10), at));
  for (const [kind, count] of QA_CHESTS) for (let index = 1; index <= count; index++) statements.push(await chestStatement(db, userId, { kind, source: 'qa', sourceId: `${kind}:${index}`, seasonId: season.id }, { at }));
  await db.batch(statements);
  if (!await env.ADMIN_ARCHIVE.get(noteKey(userId), 'json')) await env.ADMIN_ARCHIVE.put(noteKey(userId), JSON.stringify({ at }));
}
async function revoke(env, db, userId) {
  const note = await env.ADMIN_ARCHIVE.get(noteKey(userId), 'json'), since = note?.at ?? null, at = new Date().toISOString(), one = (sql, ...params) => db.prepare(sql).bind(...params);
  const statements = [
    one('DELETE FROM entitlements WHERE user_id = ? AND source_token_hash = ?', userId, QA_MARK), one('DELETE FROM cosmetic_grants WHERE user_id = ? AND source = ?', userId, QA_MARK), one('DELETE FROM achievements WHERE user_id = ? AND source_ref = ?', userId, QA_MARK),
    one('DELETE FROM pass_rights WHERE user_id = ? AND source = ?', userId, QA_MARK), one("DELETE FROM pass_xp_events WHERE user_id = ? AND source = 'qa'", userId)];
  // the chests of the fixture and the ones claimed with it, with the vouchers and the objects that came out of them
  const mine = "SELECT id FROM reward_chests WHERE user_id = ? AND (source = 'qa' OR (source IN ('pass', 'prova') AND created_at >= ?))";
  if (since) statements.push(
    one(`DELETE FROM credit_ledger WHERE user_id = ? AND source = 'cassa' AND substr(source_id, 1, 43) IN (${mine})`, userId, userId, since), one(`DELETE FROM cosmetic_grants WHERE user_id = ? AND source IN (SELECT 'cassa:' || substr(id, 4, 16) FROM (${mine}))`, userId, userId, since),
    one(`DELETE FROM reward_chests WHERE user_id = ? AND id IN (${mine})`, userId, userId, since),
    one('DELETE FROM pass_claims WHERE user_id = ? AND claimed_at >= ?', userId, since), one("DELETE FROM adfree_grants WHERE user_id = ? AND source = 'pass' AND created_at >= ?", userId, since), one("DELETE FROM cosmetic_grants WHERE user_id = ? AND source = 'pass' AND granted_at >= ?", userId, since),
    one("INSERT INTO credit_ledger_events (ledger_id, user_id, kind, detail, at) SELECT ledger_id, user_id, 'annullamento', ?, ? FROM credit_ledger WHERE user_id = ? AND source IN ('pass', 'bonus') AND created_at >= ?", QA_MARK, at, userId, since),
    one("DELETE FROM credit_ledger WHERE user_id = ? AND source IN ('pass', 'bonus') AND created_at >= ?", userId, since));
  await db.batch(statements); await env.ADMIN_ARCHIVE.delete(noteKey(userId));
}
export async function handleQa(request, env, { json, account }) {
  if (!qaEnabled(env)) return json(request, { error: 'Non disponibile.' }, 404);
  if (!account) return json(request, { error: 'Accedi con il tuo account.', code: 'login' }, 401);
  const profile = qaProfile(env, account), db = env.ACCOUNTS, state = async () => ({ ok: true, enabled: true, profile, active: Boolean(await env.ADMIN_ARCHIVE.get(noteKey(account.id), 'json')) });
  if (request.method === 'GET') return json(request, await state());
  if (request.method !== 'POST') return json(request, { error: 'Metodo non consentito.' }, 405);
  const action = (await request.json().catch(() => null))?.action;
  if (action === 'grant' && profile !== 'QA_ALL_REWARDS') return json(request, { error: 'Questo account non è nell’elenco degli account di prova con tutti i premi.', code: 'not-listed' }, 403);
  if (!profile || !['grant', 'revoke'].includes(action)) return json(request, { error: 'Richiesta non valida.', code: 'invalid' }, profile ? 400 : 403);
  await (action === 'grant' ? grant(env, db, account.id, Date.now()) : revoke(env, db, account.id));
  return json(request, await state());
}
