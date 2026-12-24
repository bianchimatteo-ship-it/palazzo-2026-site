// POLITICANDO 2026 — THE PRIVATE CHAT between two friends (additive, behind the same MULTIPLAYER_ENABLED switch; worker-multiplayer.js calls it). One to one, text and the reactions of the game: no groups, no links, no pictures, no files.
//   · who:       only two players who are friends NOW and have not blocked each other. It is checked at every reading and every sending, never remembered; whoever is not a friend gets the same answer as for a name that does not exist
//   · messages:  the order and the time are the server's (seq, at); the id comes from the phone, so the same message sent twice is one; the pages are asked by cursor (before / after)
//   · read:      the last seq read by each one, for that conversation. Nobody is told whether his own message was read
//   · limits:    300 characters, 12 messages a minute, 400 a day; links, addresses, phone numbers and a short list of slurs are refused with the reason, nothing is changed in silence
//   · away:      180 days, or 30 after the end of the friendship; «svuota» hides the conversation for who asks; the erasure of an account takes away every message sent or received (purgeChat)
//   · a report keeps the words of the reported message as they were (mp_report_evidence): only who runs the service reads them. Blocking is another choice, made apart.
import { fail } from './worker-mp-social.js';
import { namesOfMany, userByName } from './worker-profile.js';
import { ownedItems } from './worker-rewards.js';
import { cleanText, nameKey } from './src/data/cosmetics.js';
import { reactionAllowed, REACTION_BY_ID, REACTIONS } from './src/data/reactions.js';

export const CHAT = Object.freeze({ maxChars: 300, page: 30, perMinute: 12, perDay: 400, keepDays: 180, keepAfterDays: 30 });
export const CHAT_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS mp_chat (seq INTEGER PRIMARY KEY AUTOINCREMENT, pair TEXT NOT NULL, from_user TEXT NOT NULL, to_user TEXT NOT NULL, client_id TEXT NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL, at TEXT NOT NULL)',
  'CREATE UNIQUE INDEX IF NOT EXISTS mp_chat_once ON mp_chat (from_user, client_id)',
  'CREATE INDEX IF NOT EXISTS mp_chat_pair ON mp_chat (pair, seq)',
  'CREATE INDEX IF NOT EXISTS mp_chat_to ON mp_chat (to_user, seq)',
  'CREATE TABLE IF NOT EXISTS mp_chat_state (user_id TEXT NOT NULL, peer TEXT NOT NULL, last_read INTEGER NOT NULL DEFAULT 0, cleared INTEGER NOT NULL DEFAULT 0, muted INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, peer))',
  'CREATE TABLE IF NOT EXISTS mp_report_evidence (report_id TEXT PRIMARY KEY, seq INTEGER NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL, sent_at TEXT NOT NULL)'
];
const rows = async statement => (await statement.all()).results ?? [];
const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const NO_CHAT = 'La chat è solo tra amici: questo giocatore non è tra i tuoi.';

// ---------- the text ----------
const LINK = /https?:|www\.|\S+@\S+|\b[\w-]+\.(com|it|net|org|eu|io|gg|me|app|dev|link|ly|tv|info)(?![\p{L}\p{N}])/iu;
const PHONE = /(?:\d[ .-]?){9,}/;
const THOUSANDS = /\b\d{1,3}(?:\.\d{3})+\b/g;   // «10.000.000» is an amount, not a phone number
const SLURS = new Set(['frocio', 'froci', 'frocia', 'ricchione', 'ricchioni', 'culattone', 'culattoni', 'negro', 'negra', 'negracci', 'zingaraccio', 'mongoloide', 'mongoloidi', 'handicappato', 'handicappata', 'puttana', 'puttane', 'troia', 'troie', 'zoccola', 'mignotta', 'baldracca', 'nigger', 'niggers', 'faggot', 'faggots', 'retard', 'tranny', 'whore', 'kys'].map(nameKey));
const THREATS = ['tiammazzo', 'tiuccido', 'vengoacasatua', 'devimorire', 'ammazzati', 'suicidati', 'killyourself', 'iwillkillyou'].map(nameKey);
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const plainWord = word => nameKey(word.replace(/[013457@$!]/g, c => LEET[c]));
export function messageProblem(value) {
  const text = cleanText(value, CHAT.maxChars + 1);
  if (!text) return 'Scrivi un messaggio.';
  if ([...text].length > CHAT.maxChars) return `Un messaggio ha al massimo ${CHAT.maxChars} caratteri.`;
  if (LINK.test(text)) return 'Nella chat non si possono inviare link o indirizzi.';
  if (PHONE.test(text.replace(THOUSANDS, ' '))) return 'Nella chat non si possono inviare numeri di telefono.';
  if (text.split(/[^\p{L}\p{N}@$!]+/u).some(word => word && (SLURS.has(nameKey(word)) || SLURS.has(plainWord(word))))) return 'Questo messaggio contiene parole offensive: riscrivilo.';
  const flat = nameKey(text);
  return THREATS.some(words => flat.includes(words)) ? 'Questo messaggio contiene una minaccia: non si può inviare.' : null;
}

// ---------- the right to a reaction ----------
// the rights bought and still valid (a refund or a revoke switches them off: worker-billing.js), never what the page says
const reactionRights = async (db, userId) => new Set(((await db.prepare('SELECT entitlement FROM entitlements WHERE user_id = ? AND active = 1 AND (expires_at IS NULL OR expires_at > ?)').bind(userId, Date.now()).all().catch(() => null))?.results ?? []).map(row => row.entitlement));
export async function assertReaction(db, userId, code) {
  const reaction = Object.hasOwn(REACTION_BY_ID, code) ? REACTION_BY_ID[code] : null; if (!reaction) fail(422, 'Reazione non prevista.', { code: 'bad-code' });
  if (reaction.pack ? !(await reactionRights(db, userId)).has(reaction.pack) : reaction.item && !(await ownedItems(db, userId).catch(() => [])).some(item => item.id === reaction.item)) fail(403, reaction.pack ? 'Questa reazione fa parte del Pacchetto Reazioni.' : 'Questa reazione si sblocca con il Pass.', { code: 'locked', item: reaction.item ?? reaction.id });
  return reaction;
}

// the ids a player may send now: the page shows the others as locked (the refusal is above, whatever the page shows)
export async function reactionsOf(db, userId) { const [items, rights] = await Promise.all([ownedItems(db, userId).catch(() => []), reactionRights(db, userId)]), owned = new Set(items.map(item => item.id)); return REACTIONS.filter(item => reactionAllowed(item, owned, rights)).map(item => item.id); }

// ---------- who ----------
// friends now, and no block in either direction: one statement
export const mayChat = async (db, a, b) => Boolean(a && b && a !== b) && Boolean(await db.prepare('SELECT 1 AS one FROM mp_friends WHERE user_a = ? AND user_b = ? AND NOT EXISTS (SELECT 1 FROM mp_blocks WHERE (blocker = ? AND blocked = ?) OR (blocker = ? AND blocked = ?))').bind(...(a < b ? [a, b] : [b, a]), a, b, b, a).first());
async function peerOf(db, userId, name) {
  const peer = await userByName(db, name);
  if (!peer || !(await mayChat(db, userId, peer.id))) fail(403, NO_CHAT, { code: 'not-friends' });
  return peer;
}
const stateOf = async (db, userId, peer) => (await db.prepare('SELECT last_read, cleared, muted FROM mp_chat_state WHERE user_id = ? AND peer = ?').bind(userId, peer).first()) ?? { last_read: 0, cleared: 0, muted: 0 };
const mark = (db, userId, peer, column, value, at) => db.prepare(`INSERT INTO mp_chat_state (user_id, peer, ${column}, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, peer) DO UPDATE SET ${column} = ${column === 'muted' ? 'excluded.muted' : `MAX(${column}, excluded.${column})`}, updated_at = excluded.updated_at`).bind(userId, peer, value, at);
const shown = (row, userId) => ({ seq: row.seq, mine: row.from_user === userId, kind: row.kind, text: row.kind === 'reaction' ? REACTION_BY_ID[row.body]?.name ?? '' : row.body, ...(row.kind === 'reaction' ? { reaction: row.body } : {}), at: row.at });

// the conversations with an unread message, as one more counter of the hub: a muted friend and somebody who is not a friend any more do not count (`?1` is the player)
export const UNREAD_SQL = `(SELECT COUNT(DISTINCT c.from_user) FROM mp_chat c JOIN mp_friends f ON f.user_a = MIN(c.from_user, c.to_user) AND f.user_b = MAX(c.from_user, c.to_user) LEFT JOIN mp_chat_state s ON s.user_id = ?1 AND s.peer = c.from_user
  WHERE c.to_user = ?1 AND c.seq > MAX(COALESCE(s.last_read, 0), COALESCE(s.cleared, 0)) AND COALESCE(s.muted, 0) = 0)`;
// one line per friend with whom something was written: the last message and how many are new
async function conversations(db, userId) {
  const list = await rows(db.prepare(`SELECT p.peer AS peer, m.seq, m.from_user, m.kind, m.body, m.at, COALESCE(s.muted, 0) AS muted,
      (SELECT COUNT(*) FROM mp_chat n WHERE n.pair = p.pair AND n.to_user = ?1 AND n.seq > MAX(COALESCE(s.last_read, 0), COALESCE(s.cleared, 0))) AS unread
    FROM (SELECT CASE WHEN user_a = ?1 THEN user_b ELSE user_a END AS peer, user_a || '|' || user_b AS pair FROM mp_friends WHERE user_a = ?1 OR user_b = ?1) p
    LEFT JOIN mp_chat_state s ON s.user_id = ?1 AND s.peer = p.peer
    LEFT JOIN mp_chat m ON m.seq = (SELECT MAX(x.seq) FROM mp_chat x WHERE x.pair = p.pair AND x.seq > COALESCE(s.cleared, 0))
    WHERE m.seq IS NOT NULL OR COALESCE(s.muted, 0) = 1 ORDER BY m.seq DESC LIMIT 200`).bind(userId));
  const names = await namesOfMany(db, list.map(row => row.peer));
  return list.map(row => ({ with: names.get(row.peer) ?? null, muted: Boolean(row.muted), unread: Number(row.unread), last: row.seq ? shown(row, userId) : null })).filter(item => item.with);
}

// ---------- the routes: /api/mp/chat ----------
export async function chatRoutes({ db, account, path, method, body, url, at, clock, limit, ok, notify = null }) {
  if (!path.startsWith('/api/mp/chat')) return null;
  const me = account.id;
  if (path === '/api/mp/chat' && method === 'GET') return ok({ conversations: await conversations(db, me), reactions: await reactionsOf(db, me), rules: { maxChars: CHAT.maxChars, keepDays: CHAT.keepDays } });
  if (path === '/api/mp/chat/messages' && method === 'GET') {
    const peer = await peerOf(db, me, url.searchParams.get('with') ?? ''), state = await stateOf(db, me, peer.id);
    const whole = key => { const n = Number(url.searchParams.get(key)); return Number.isInteger(n) && n > 0 ? n : null; };
    const after = whole('after'), before = whole('before'), pair = pairKey(me, peer.id);
    const found = after
      ? await rows(db.prepare('SELECT * FROM mp_chat WHERE pair = ? AND seq > ? AND seq > ? ORDER BY seq LIMIT ?').bind(pair, after, state.cleared, CHAT.page + 1))
      : (await rows(db.prepare('SELECT * FROM mp_chat WHERE pair = ? AND seq > ? AND seq < ? ORDER BY seq DESC LIMIT ?').bind(pair, state.cleared, before ?? Number.MAX_SAFE_INTEGER, CHAT.page + 1)));
    const more = found.length > CHAT.page, page = found.slice(0, CHAT.page); if (!after) page.reverse();
    return ok({ with: peer.username, messages: page.map(row => shown(row, me)), more, lastRead: state.last_read, muted: Boolean(state.muted), ...(after ? {} : { reactions: await reactionsOf(db, me) }), rules: { maxChars: CHAT.maxChars, keepDays: CHAT.keepDays } });
  }
  if (path === '/api/mp/chat/messages' && method === 'POST') {
    const peer = await peerOf(db, me, body.with);
    const id = String(body.id ?? ''); if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) fail(422, 'Messaggio non valido.', { code: 'bad-id' });
    const old = await db.prepare('SELECT * FROM mp_chat WHERE from_user = ? AND client_id = ?').bind(me, id).first();
    if (old) { if (old.to_user !== peer.id) fail(409, 'Messaggio già inviato a un’altra persona.', { code: 'id-reuse' }); return ok({ message: shown(old, me), repeated: true }); }
    const reaction = body.reaction !== undefined ? await assertReaction(db, me, String(body.reaction)) : null;
    if (!reaction) { const problem = messageProblem(body.text); if (problem) fail(422, problem, { code: 'text' }); }
    await limit(db, me, 'chat', CHAT.perMinute, 60, clock); await limit(db, me, 'chat-day', CHAT.perDay, 86400, clock);
    await db.prepare('INSERT OR IGNORE INTO mp_chat (pair, from_user, to_user, client_id, kind, body, at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(pairKey(me, peer.id), me, peer.id, id, reaction ? 'reaction' : 'text', reaction ? reaction.id : cleanText(body.text, CHAT.maxChars), at).run();
    const row = await db.prepare('SELECT * FROM mp_chat WHERE from_user = ? AND client_id = ?').bind(me, id).first();
    const theirs = await stateOf(db, peer.id, me);
    if (!theirs.muted && notify) await notify(peer.id, `chat:${peer.id}:${pairKey(me, peer.id)}:${theirs.last_read}`).catch(() => null);   // one notice until he opens the chat, never one for each message
    return ok({ message: shown(row, me) }, 201);
  }
  if (path === '/api/mp/chat/read' && method === 'POST') {
    const peer = await peerOf(db, me, body.with), last = Number(body.seq);
    if (!Number.isInteger(last) || last < 1) fail(422, 'Messaggio non valido.', { code: 'bad-seq' });
    const real = Number((await db.prepare('SELECT MAX(seq) AS n FROM mp_chat WHERE pair = ? AND seq <= ?').bind(pairKey(me, peer.id), last).first())?.n ?? 0);
    if (real) await mark(db, me, peer.id, 'last_read', real, at).run();
    return ok({ lastRead: real });
  }
  if (path === '/api/mp/chat/mute' && method === 'POST') { const peer = await peerOf(db, me, body.with); await mark(db, me, peer.id, 'muted', body.muted === true ? 1 : 0, at).run(); return ok({ with: peer.username, muted: body.muted === true }); }
  if (path === '/api/mp/chat/clear' && method === 'POST') {
    const peer = await peerOf(db, me, body.with), pair = pairKey(me, peer.id), last = Number((await db.prepare('SELECT MAX(seq) AS n FROM mp_chat WHERE pair = ?').bind(pair).first())?.n ?? 0);
    if (last) {
      await mark(db, me, peer.id, 'cleared', last, at).run();
      const other = await stateOf(db, peer.id, me);   // what both have thrown away is not kept
      await db.prepare('DELETE FROM mp_chat WHERE pair = ? AND seq <= ?').bind(pair, Math.min(last, other.cleared)).run();
    }
    return ok({ with: peer.username, cleared: last });
  }
  return null;
}

// ---------- the reported message ----------
// The words are copied only when the message was really sent by the reported player to who reports it (statement for the batch of the report, or null).
export async function evidenceStatement(db, reportId, { reporter, reported, seq }) {
  const row = Number.isInteger(Number(seq)) ? await db.prepare('SELECT seq, kind, body, at FROM mp_chat WHERE seq = ? AND from_user = ? AND to_user = ?').bind(Number(seq), reported, reporter).first() : null;
  return row ? db.prepare('INSERT OR IGNORE INTO mp_report_evidence (report_id, seq, kind, body, sent_at) VALUES (?, ?, ?, ?, ?)').bind(reportId, row.seq, row.kind, row.body, row.at) : null;
}

// ---------- away with time, away with the account ----------
export async function sweepChat(db, at) {
  const before = days => new Date(Date.parse(at) - days * 86400000).toISOString();
  const old = await db.prepare('DELETE FROM mp_chat WHERE at < ?').bind(before(CHAT.keepDays)).run();
  const ended = await db.prepare("DELETE FROM mp_chat WHERE at < ? AND NOT EXISTS (SELECT 1 FROM mp_friends f WHERE f.user_a || '|' || f.user_b = mp_chat.pair)").bind(before(CHAT.keepAfterDays)).run();
  await db.prepare('DELETE FROM mp_report_evidence WHERE report_id NOT IN (SELECT id FROM mp_reports)').run();
  return Number(old?.meta?.changes ?? 0) + Number(ended?.meta?.changes ?? 0);
}
export async function purgeChat(db, userId) {
  await db.batch([
    db.prepare('DELETE FROM mp_report_evidence WHERE report_id IN (SELECT id FROM mp_reports WHERE reporter = ? OR reported = ?)').bind(userId, userId),
    db.prepare('DELETE FROM mp_chat WHERE from_user = ? OR to_user = ?').bind(userId, userId),
    db.prepare('DELETE FROM mp_chat_state WHERE user_id = ? OR peer = ?').bind(userId, userId)
  ]);
}
// What the person who runs the service reads (GET /api/admin/reports, with the session of the reserved area): the latest reports, with the public names and — only when a message was reported — its words. No login, no address, no internal id.
export async function reportsForStaff(db, limit = 100) {
  if (!(await db.prepare("SELECT 1 AS one FROM sqlite_master WHERE type = 'table' AND name = 'mp_reports'").first())) return { reports: [], total: 0 };
  await db.batch(CHAT_SCHEMA.map(sql => db.prepare(sql)));
  const list = await rows(db.prepare('SELECT r.id, r.reporter, r.reported, r.match_id, r.reason, r.note, r.at, e.kind, e.body, e.sent_at, (SELECT COUNT(*) FROM mp_reports x WHERE x.reported = r.reported) AS times FROM mp_reports r LEFT JOIN mp_report_evidence e ON e.report_id = r.id ORDER BY r.at DESC LIMIT ?').bind(limit));
  const names = await namesOfMany(db, list.flatMap(row => [row.reporter, row.reported]));
  return { total: Number((await db.prepare('SELECT COUNT(*) AS n FROM mp_reports').first())?.n ?? 0), reports: list.map(row => ({ from: names.get(row.reporter) ?? null, about: names.get(row.reported) ?? null, times: Number(row.times), reason: row.reason, note: row.note ?? '', at: row.at, inMatch: Boolean(row.match_id), message: row.body ? { text: row.kind === 'reaction' ? REACTION_BY_ID[row.body]?.name ?? '' : row.body, at: row.sent_at } : null })) };
}
