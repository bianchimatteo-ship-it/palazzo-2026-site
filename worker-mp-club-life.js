// POLITICANDO 2026 — THE LIFE OF A CLUB (server): its page (description, logo, rules written by the club), who may organise its tournaments, the challenges between its members, its recent activity, its end.
// The base (who is in, roles, invitations, messages, cups between clubs) is in worker-mp-clubs.js, which calls these functions after having read who is asking: every permission is decided there or here, never by the page.
//   mp_club_profiles   description and drawn logo                     mp_club_images     the uploaded picture, one for each club, at most 40 KB
//   mp_club_rules      every text of the rules, the last ten kept      mp_club_organisers who the president has named for the tournaments
//   mp_club_duels      which challenges were made inside the club      mp_club_flags      who reported the picture of a club: three different people put it away
// THE PICTURE: PNG, JPEG or WebP only, told from its bytes and not from its name; its measures are read from the file; the page has already redrawn it on a canvas (no metadata, no code). It is answered as data, never as a page.
import { CLUB_TEXT, CLUB_TOUR } from './src/data/club-rules.js';
import { cleanCrest } from './src/data/club-logo.js';
import { fail } from './worker-mp-social.js';
import { messageProblem } from './worker-mp-chat.js';
import { namesOfMany } from './worker-profile.js';

export const CLUB_LIFE_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS mp_club_profiles (club_id TEXT PRIMARY KEY, about TEXT NOT NULL DEFAULT '', crest TEXT, updated_at TEXT NOT NULL)",
  'CREATE TABLE IF NOT EXISTS mp_club_images (club_id TEXT PRIMARY KEY, print TEXT NOT NULL, mime TEXT NOT NULL, data TEXT NOT NULL, bytes INTEGER NOT NULL, by_user TEXT, hidden INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS mp_club_flags (club_id TEXT NOT NULL, print TEXT NOT NULL, user_id TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (club_id, print, user_id))',
  'CREATE TABLE IF NOT EXISTS mp_club_rules (club_id TEXT NOT NULL, rev INTEGER NOT NULL, text TEXT NOT NULL, by_user TEXT, at TEXT NOT NULL, PRIMARY KEY (club_id, rev))',
  'CREATE TABLE IF NOT EXISTS mp_club_organisers (user_id TEXT PRIMARY KEY, club_id TEXT NOT NULL, by_user TEXT, at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS mp_club_organisers_club ON mp_club_organisers (club_id)',
  'CREATE TABLE IF NOT EXISTS mp_club_duels (match_id TEXT PRIMARY KEY, club_id TEXT NOT NULL, from_user TEXT, to_user TEXT, created_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS mp_club_duels_club ON mp_club_duels (club_id, created_at)'
];
export const CLUB_IMAGE = Object.freeze({ bytes: 40 * 1024, side: 512, min: 48, flags: 3 });
const rows = async statement => (await statement.all()).results ?? [];
const parse = text => { try { return JSON.parse(text); } catch { return null; } };
const changed = r => Number(r?.meta?.changes ?? 0);
const list = ids => JSON.stringify([...new Set(ids.filter(Boolean))]);
const nameIn = (names, id) => (names.get?.(id) ?? names[id]) || 'Chi non è più nel club';

// ---------- description and logo ----------
// What every place that names a club shows with it: the drawn logo and, when there is one that may be shown, the print of its picture. Answers club → { crest, image }.
export async function looksOf(db, ids) {
  const out = new Map(), key = list(ids); if (key === '[]') return out;
  for (const row of await rows(db.prepare('SELECT x.value AS id, p.crest, i.print FROM json_each(?) x LEFT JOIN mp_club_profiles p ON p.club_id = x.value LEFT JOIN mp_club_images i ON i.club_id = x.value AND i.hidden = 0').bind(key))) out.set(row.id, { crest: parse(row.crest), image: row.print ?? null });
  return out;
}
export const aboutOf = async (db, club) => (await db.prepare('SELECT about FROM mp_club_profiles WHERE club_id = ?').bind(club).first())?.about ?? '';
export const saveAbout = (db, club, about, at) => db.prepare('INSERT INTO mp_club_profiles (club_id, about, updated_at) VALUES (?, ?, ?) ON CONFLICT(club_id) DO UPDATE SET about = excluded.about, updated_at = excluded.updated_at').bind(club, about, at);
// a text of several lines: no control characters, no marks of a page, no more than two empty lines
export const longText = (value, max) => String(value ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, ' ').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);

// The rules of the messages (no links, no telephone numbers, no insults) for a text of any length, a piece at a time; null when it is clean or empty.
export function textProblem(text) {
  const words = String(text).split(/\s+/).filter(Boolean); for (let k = 0; k < words.length; k += 30) { const wrong = messageProblem(words.slice(k, k + 40).join(' ').slice(0, 390)); if (wrong) return /link/.test(wrong) ? 'Nel testo non si possono mettere link o indirizzi.' : /telefono/.test(wrong) ? 'Nel testo non si possono mettere numeri di telefono.' : 'Il testo contiene parole offensive o minacce: riscrivilo.'; } return null;
}

const u16 = (b, i) => b[i] << 8 | b[i + 1], u24 = (b, i) => b[i] | b[i + 1] << 8 | b[i + 2] << 16;
// The kind and the measures of a picture, read from its own bytes; null when it is none of the three.
export function readPicture(b) {
  const at = (i, text) => [...text].every((ch, k) => b[i + k] === ch.charCodeAt(0));
  if (b.length > 24 && b[0] === 137 && at(1, 'PNG') && at(12, 'IHDR')) return { mime: 'image/png', w: u16(b, 16) * 65536 + u16(b, 18), h: u16(b, 20) * 65536 + u16(b, 22) };
  if (b.length > 30 && at(0, 'RIFF') && at(8, 'WEBP')) {
    if (at(12, 'VP8 ') && b[23] === 0x9d && b[24] === 1 && b[25] === 0x2a) return { mime: 'image/webp', w: (b[26] | b[27] << 8) & 0x3fff, h: (b[28] | b[29] << 8) & 0x3fff };
    if (at(12, 'VP8L') && b[20] === 0x2f) { const n = (b[21] | b[22] << 8 | b[23] << 16 | b[24] << 24) >>> 0; return { mime: 'image/webp', w: (n & 0x3fff) + 1, h: (n >>> 14 & 0x3fff) + 1 }; }
    if (at(12, 'VP8X') && !(b[20] & 2)) return { mime: 'image/webp', w: u24(b, 24) + 1, h: u24(b, 27) + 1 };   // (bit 2: an animation, refused)
    return null;
  }
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9) for (let i = 2; i + 9 < b.length && b[i] === 0xff;) { const kind = b[i + 1]; if (kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind)) return { mime: 'image/jpeg', w: u16(b, i + 7), h: u16(b, i + 5) }; i += 2 + u16(b, i + 2); }
  return null;
}
export async function saveLogo(db, { club, me, body, at, limit, color }) {
  if (body.remove === true) { await db.batch([db.prepare('DELETE FROM mp_club_images WHERE club_id = ?').bind(club), db.prepare('UPDATE mp_club_profiles SET crest = NULL, updated_at = ? WHERE club_id = ?').bind(at, club)]); return; }
  if (body.crest !== undefined) {
    const crest = cleanCrest(body.crest, color); if (!crest) fail(422, 'Il logo non è valido.', { code: 'logo' });
    await db.batch([db.prepare("INSERT INTO mp_club_profiles (club_id, about, crest, updated_at) VALUES (?, '', ?, ?) ON CONFLICT(club_id) DO UPDATE SET crest = excluded.crest, updated_at = excluded.updated_at").bind(club, JSON.stringify(crest), at), db.prepare('DELETE FROM mp_club_images WHERE club_id = ?').bind(club)]); return;
  }
  await limit('club-logo', 10, 86400); const bad = () => fail(422, 'Il file non è un’immagine PNG, JPEG o WebP valida.', { code: 'logo' });
  const found = /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof body.image === 'string' ? body.image : ''); if (!found) bad();
  if (found[1].length * .75 > CLUB_IMAGE.bytes + 3) fail(413, 'Il logo è troppo pesante: riducilo e riprova.', { code: 'logo' });
  let bytes; try { bytes = Uint8Array.from(atob(found[1]), c => c.charCodeAt(0)); } catch { bad(); }
  const pic = readPicture(bytes); if (!pic) bad(); if (Math.min(pic.w, pic.h) < CLUB_IMAGE.min || Math.max(pic.w, pic.h) > CLUB_IMAGE.side) fail(422, 'Il logo va da 48 a 512 pixel per lato.', { code: 'logo' });
  const print = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
  if (Number((await db.prepare('SELECT COUNT(*) AS n FROM mp_club_flags WHERE print = ?').bind(print).first())?.n ?? 0) >= CLUB_IMAGE.flags) fail(422, 'Questa immagine è stata segnalata: scegline un’altra.', { code: 'logo' });
  await db.prepare('INSERT INTO mp_club_images (club_id, print, mime, data, bytes, by_user, hidden, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?) ON CONFLICT(club_id) DO UPDATE SET print = excluded.print, mime = excluded.mime, data = excluded.data, bytes = excluded.bytes, by_user = excluded.by_user, hidden = 0, created_at = excluded.created_at').bind(club, print, pic.mime, found[1], bytes.length, me, at).run();
}
export async function pictureOf(db, club) { const row = await db.prepare('SELECT mime, data, print FROM mp_club_images WHERE club_id = ? AND hidden = 0').bind(club).first(); if (!row) fail(404, 'Logo non trovato.', { code: 'logo' }); return { print: row.print, image: `data:${row.mime};base64,${row.data}` }; }
// REPORTING A CLUB: its name, motto, description, rules or logo. It becomes a report like the others (mp_reports, read by whoever runs the game: nothing is automatic), about the president, who answers for what the club publishes, with the words of that moment in
// the note. The same person counts once for the same words; the logo keeps its own rule (three people hide it at once).
export async function flagClub(db, club, me, at, reason) {
  await flagPicture(db, club.id, me, at); const chief = await db.prepare("SELECT user_id FROM mp_club_members WHERE club_id = ? AND role = 'capitano'").bind(club.id).first(); if (!chief || chief.user_id === me) return;
  const words = [club.name, club.motto, await aboutOf(db, club.id), (await rulesOf(db, club.id, false)).text].filter(Boolean).join(' | ').replace(/\s+/g, ' ');
  const print = `testo:${[...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(words)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('')}`;
  if (!changed(await db.prepare('INSERT OR IGNORE INTO mp_club_flags (club_id, print, user_id, at) VALUES (?, ?, ?, ?)').bind(club.id, print, me, at).run())) return;
  await db.prepare('INSERT INTO mp_reports (id, reporter, reported, match_id, reason, note, at) VALUES (?, ?, ?, NULL, ?, ?, ?)').bind([...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''), me, chief.user_id, reason, `CLUB: ${words}`.slice(0, 700), at).run();
}
export async function flagPicture(db, club, me, at) {
  const row = await db.prepare('SELECT print FROM mp_club_images WHERE club_id = ? AND hidden = 0').bind(club).first(); if (!row) return;
  await db.batch([db.prepare('INSERT OR IGNORE INTO mp_club_flags (club_id, print, user_id, at) VALUES (?, ?, ?, ?)').bind(club, row.print, me, at), db.prepare('UPDATE mp_club_images SET hidden = 1 WHERE club_id = ?1 AND print = ?2 AND (SELECT COUNT(*) FROM mp_club_flags WHERE club_id = ?1 AND print = ?2) >= ?3').bind(club, row.print, CLUB_IMAGE.flags)]);
}

// ---------- the rules written by the club ----------
export async function rulesOf(db, club, guide) {
  const all = await rows(db.prepare('SELECT rev, text, by_user, at FROM mp_club_rules WHERE club_id = ? ORDER BY rev DESC LIMIT ?').bind(club, guide ? CLUB_TEXT.revisions : 1)); if (!all.length) return { text: '', rev: 0, past: [] };
  const names = await namesOfMany(db, all.map(row => row.by_user).filter(Boolean)), [now, ...past] = all.map(row => ({ rev: row.rev, text: row.text, at: row.at, by: row.by_user ? nameIn(names, row.by_user) : '' })); return { ...now, past };
}
export async function saveRules(db, club, me, body, at) {
  const text = longText(body.text, CLUB_TEXT.rules), wrong = textProblem(text); if (wrong) fail(422, wrong);
  const now = await db.prepare('SELECT rev, text FROM mp_club_rules WHERE club_id = ? ORDER BY rev DESC LIMIT 1').bind(club).first(); if ((now?.text ?? '') === text) return;
  // two people who write together: who read an older text is told, and nothing is lost
  if (body.rev !== undefined && Number(body.rev) !== Number(now?.rev ?? 0)) fail(409, 'Il regolamento è stato cambiato da un altro: rileggilo e riprova.', { code: 'stale' });
  const done = await db.prepare('INSERT OR IGNORE INTO mp_club_rules (club_id, rev, text, by_user, at) VALUES (?, ?, ?, ?, ?)').bind(club, Number(now?.rev ?? 0) + 1, text, me, at).run(); if (!changed(done)) fail(409, 'Il regolamento è stato cambiato da un altro: rileggilo e riprova.', { code: 'stale' });
  await db.prepare('DELETE FROM mp_club_rules WHERE club_id = ? AND rev <= ?').bind(club, Number(now?.rev ?? 0) + 1 - CLUB_TEXT.revisions).run();
}

// ---------- the organisers of the tournaments ----------
export const organisersOf = async (db, club) => new Set((await rows(db.prepare('SELECT o.user_id FROM mp_club_organisers o JOIN mp_club_members m ON m.user_id = o.user_id AND m.club_id = o.club_id WHERE o.club_id = ?').bind(club))).map(row => row.user_id));
export async function nameOrganiser(db, club, me, user, on, at) {
  if (!on) { await db.prepare('DELETE FROM mp_club_organisers WHERE user_id = ? AND club_id = ?').bind(user, club).run(); return; }
  const done = await db.prepare('INSERT INTO mp_club_organisers (user_id, club_id, by_user, at) SELECT ?1, ?2, ?3, ?4 WHERE EXISTS (SELECT 1 FROM mp_club_members WHERE user_id = ?1 AND club_id = ?2) AND (SELECT COUNT(*) FROM mp_club_organisers o JOIN mp_club_members m ON m.user_id = o.user_id AND m.club_id = o.club_id WHERE o.club_id = ?2 AND o.user_id <> ?1) < ?5 ON CONFLICT(user_id) DO UPDATE SET club_id = excluded.club_id, by_user = excluded.by_user, at = excluded.at').bind(user, club, me, at, CLUB_TOUR.organisers).run();
  if (!changed(done)) fail(409, `Il club ha già ${CLUB_TOUR.organisers} organizzatori.`);
}

// ---------- the challenges between members ----------
// The match is an ordinary private match with its challenge (worker-multiplayer.js): 48 hours to answer, the same rules, the same result. Here only the note that it was born inside the club.
export const sameClub = async (db, a, b) => (await db.prepare('SELECT x.club_id FROM mp_club_members x JOIN mp_club_members y ON y.club_id = x.club_id AND y.user_id = ? WHERE x.user_id = ?').bind(b, a).first())?.club_id ?? null;
export const duelNote = (db, match, club, from, to, at) => db.prepare('INSERT OR IGNORE INTO mp_club_duels (match_id, club_id, from_user, to_user, created_at) VALUES (?, ?, ?, ?, ?)').bind(match, club, from, to, at);
export async function duelsOf(db, club, me, take = 20) {
  const all = await rows(db.prepare("SELECT d.match_id, d.from_user, d.to_user, d.created_at, c.id AS challenge, c.status AS asked, c.expires_at, m.status, m.winner_seat, m.finished_at, v.valid FROM mp_club_duels d LEFT JOIN mp_challenges c ON c.match_id = d.match_id LEFT JOIN mp_matches m ON m.id = d.match_id LEFT JOIN mp_valid_matches v ON v.match_id = d.match_id WHERE d.club_id = ? AND m.id IS NOT NULL ORDER BY CASE WHEN m.status IN ('lobby', 'ready', 'running') THEN 0 ELSE 1 END, d.created_at DESC, d.rowid DESC LIMIT ?").bind(club, take));
  const names = await namesOfMany(db, all.flatMap(row => [row.from_user, row.to_user]).filter(Boolean));
  // the state in one word: attesa, rifiutata, annullata, scaduta, pronta, in-corso, conclusa, non-giocata
  const stateOf = row => (row.asked === 'pending' ? 'attesa' : row.asked === 'declined' ? 'rifiutata' : row.asked === 'expired' ? 'scaduta' : row.asked === 'cancelled' ? 'annullata' : row.status === 'finished' ? 'conclusa' : row.status === 'running' ? 'in-corso' : row.status === 'ready' ? 'pronta' : 'non-giocata');
  return all.map(row => { const mine = [row.from_user, row.to_user].includes(me); return { from: nameIn(names, row.from_user), to: nameIn(names, row.to_user), at: row.finished_at ?? row.created_at, state: stateOf(row), winner: row.status === 'finished' && row.winner_seat ? (row.winner_seat === 'A' ? 'from' : 'to') : null, counted: row.valid === 1, mine, ...(mine ? { match: row.match_id, challenge: row.challenge, toMe: row.to_user === me, expires: row.expires_at } : {}) }; });
}
// Who leaves the club: the challenges nobody has answered yet go with them (a match already begun is finished as any other match).
export const dropDuels = (db, club, user, at) => { const which = "SELECT c.id FROM mp_challenges c JOIN mp_club_duels d ON d.match_id = c.match_id WHERE d.club_id = ?2 AND c.status = 'pending' AND (?3 IS NULL OR c.from_user = ?3 OR c.to_user = ?3)"; return [
  db.prepare(`UPDATE mp_matches SET status = 'abandoned', updated_at = ?1, finished_at = ?1 WHERE status = 'lobby' AND id IN (SELECT match_id FROM mp_challenges WHERE id IN (${which}))`).bind(at, club, user), db.prepare(`UPDATE mp_challenges SET status = 'cancelled', updated_at = ?1 WHERE id IN (${which})`).bind(at, club, user)]; };

// ---------- what has happened lately ----------
// Read from the facts themselves (entries and exits, matches, tournaments, rules): nothing is written for this list, so it can never say something that did not happen.
export async function activityOf(db, club, take = 14) {
  const [moves, plays, tours, rules] = await Promise.all([
    rows(db.prepare('SELECT user_id, joined_at, left_at, why FROM mp_club_history WHERE club_id = ? ORDER BY COALESCE(left_at, joined_at) DESC LIMIT ?').bind(club, take)),
    rows(db.prepare('SELECT user_id, at, outcome, points, inside FROM mp_valid_plays WHERE club_id = ? ORDER BY at DESC LIMIT ?').bind(club, take)),
    rows(db.prepare("SELECT t.name, t.status, t.created_at, t.finished_at, t.winner_slot, (SELECT user_id FROM mp_tournament_players p WHERE p.tournament_id = t.id AND p.slot = t.winner_slot) AS winner FROM mp_club_tours c JOIN mp_tournaments t ON t.id = c.tour_id WHERE c.club_id = ? ORDER BY COALESCE(t.finished_at, t.created_at) DESC LIMIT 5").bind(club)),
    rows(db.prepare('SELECT by_user, at FROM mp_club_rules WHERE club_id = ? ORDER BY rev DESC LIMIT 1').bind(club))]);
  const out = [
    ...moves.flatMap(m => [{ kind: 'entra', user: m.user_id, at: m.joined_at }, ...(m.left_at ? [{ kind: 'esce', user: m.user_id, at: m.left_at }] : [])]),
    ...plays.map(p => ({ kind: p.outcome > 0 ? 'vince' : p.outcome < 0 ? 'perde' : 'pareggia', user: p.user_id, at: p.at, points: p.points, inside: p.inside === 1 })),
    ...tours.map(t => (t.status === 'finished' && t.winner ? { kind: 'torneo-vinto', user: t.winner, name: t.name, at: t.finished_at } : { kind: 'torneo', name: t.name, at: t.created_at })), ...rules.map(r => ({ kind: 'regolamento', user: r.by_user, at: r.at }))
  ].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, take), names = await namesOfMany(db, out.map(x => x.user).filter(Boolean));
  return out.map(({ user, ...x }) => ({ ...x, ...(user ? { who: String(user).startsWith('chiuso:') ? 'Chi non è più nel club' : nameIn(names, user) } : {}) }));
}

// ---------- the end of a club ----------
// What belongs only to a club that no longer exists. What stays: its row (dissolved), who was in it and when, the matches, the final rankings and the prizes already given.
export const clearClub = (db, club, at) => [
  db.prepare("UPDATE mp_club_invites SET status = 'chiuso' WHERE club_id = ? AND status IN ('aperto', 'richiesta')").bind(club), ...dropDuels(db, club, null, at),
  ...['mp_club_messages', 'mp_club_images', 'mp_club_rules', 'mp_club_organisers', 'mp_club_flags'].map(table => db.prepare(`DELETE FROM ${table} WHERE club_id = ?`).bind(club)),
  db.prepare("UPDATE mp_club_profiles SET about = '' WHERE club_id = ?").bind(club),
  db.prepare("UPDATE mp_club_cups SET status = 'annullata', updated_at = ? WHERE club_id = ? AND status = 'iscrizioni'").bind(at, club),
  db.prepare("DELETE FROM mp_club_cup_entries WHERE club_id = ? AND cup_id IN (SELECT id FROM mp_club_cups WHERE status IN ('iscrizioni', 'annullata'))").bind(club)
];
export const forgetInClubLife = (db, user) => db.batch([db.prepare('UPDATE mp_club_images SET by_user = NULL WHERE by_user = ?').bind(user), db.prepare('UPDATE mp_club_rules SET by_user = NULL WHERE by_user = ?').bind(user), db.prepare('DELETE FROM mp_club_organisers WHERE user_id = ?').bind(user), db.prepare('UPDATE mp_club_organisers SET by_user = NULL WHERE by_user = ?').bind(user), db.prepare('DELETE FROM mp_club_flags WHERE user_id = ?').bind(user), db.prepare('UPDATE mp_club_duels SET from_user = NULL WHERE from_user = ?').bind(user), db.prepare('UPDATE mp_club_duels SET to_user = NULL WHERE to_user = ?').bind(user)]);
