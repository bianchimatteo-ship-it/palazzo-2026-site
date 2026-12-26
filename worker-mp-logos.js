// THE LOGO OF A PARTY, UPLOADED FOR THE MULTIPLAYER: a small picture (PNG, JPEG or WebP, at most 24 KB: the page cuts and reduces it with the editor of the career). A match carries only its name, never the picture.
// Who sees it: whoever uploaded it, and the people of a PRIVATE match with them (a friend, a code, a tournament among friends). Between strangers — an open match, a search, anything that counts for the ranking — the screens
// show the logo drawn with shapes and symbols, which every party keeps beside the picture: nobody receives a picture chosen by a person never met. Deleted with the account; forgotten when no match used it for 540 days.
//   POST /api/mp/logos        { image: 'data:image/webp;base64,…' }  →  { id }
//   GET  /api/mp/logos/<id>   →  { image }
export const LOGO_SCHEMA = [
  'CREATE TABLE IF NOT EXISTS mp_logos (id TEXT NOT NULL, user_id TEXT NOT NULL, mime TEXT NOT NULL, data TEXT NOT NULL, bytes INTEGER NOT NULL, created_at TEXT NOT NULL, used_at TEXT NOT NULL, PRIMARY KEY (id, user_id))',
  'CREATE INDEX IF NOT EXISTS mp_logos_user ON mp_logos (user_id, used_at)'
];
export const LOGO_LIMITS = Object.freeze({ bytes: 24 * 1024, perAccount: 12, days: 540 });
const ID = /^[a-f0-9]{32}$/;
const sniff = b => { const at = (...v) => v.every((x, i) => b[i] === x); return b.length >= 24 && at(137, 80, 78, 71, 13, 10, 26, 10) ? 'image/png' : b.length >= 12 && at(0xff, 0xd8, 0xff) ? 'image/jpeg' : b.length >= 16 && at(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 ? 'image/webp' : null; };

export async function logoRoutes({ path, method, body, account, db, at, ok, fail, limit }) {
  if (path === '/api/mp/logos' && method === 'POST') {
    await limit('logo', 12, 3600);
    const found = /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof body.image === 'string' ? body.image : ''); if (!found) fail(400, 'Il file non è un’immagine PNG, JPEG o WebP valida.', { code: 'logo' });
    let bytes; try { bytes = Uint8Array.from(atob(found[1]), c => c.charCodeAt(0)); } catch { fail(400, 'Il file non è un’immagine PNG, JPEG o WebP valida.', { code: 'logo' }); }
    const mime = sniff(bytes); if (!mime) fail(400, 'Il file non è un’immagine PNG, JPEG o WebP valida.', { code: 'logo' });
    if (bytes.length > LOGO_LIMITS.bytes) fail(413, 'Il logo è troppo pesante: riducilo e riprova.', { code: 'logo' });
    const id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');
    await db.batch([
      db.prepare('INSERT INTO mp_logos (id, user_id, mime, data, bytes, created_at, used_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id, user_id) DO UPDATE SET used_at = excluded.used_at').bind(id, account.id, mime, found[1], bytes.length, at, at),
      // the oldest ones that no open match shows make room for the new one
      db.prepare(`DELETE FROM mp_logos WHERE user_id = ?1 AND id IN (SELECT id FROM mp_logos WHERE user_id = ?1 ORDER BY used_at DESC, id LIMIT -1 OFFSET ${LOGO_LIMITS.perAccount}) AND NOT EXISTS (SELECT 1 FROM mp_players p JOIN mp_matches m ON m.id = p.match_id WHERE p.user_id = ?1 AND m.status IN ('lobby', 'ready', 'running') AND instr(p.setup, mp_logos.id) > 0)`).bind(account.id)
    ]);
    return ok({ id }, 201);
  }
  const id = /^\/api\/mp\/logos\/([a-f0-9]{32})$/.exec(path)?.[1];
  if (!id || method !== 'GET') return null;
  const row = await db.prepare(`SELECT l.mime, l.data FROM mp_logos l WHERE l.id = ?1 AND (l.user_id = ?2 OR EXISTS (SELECT 1 FROM mp_players mine JOIN mp_players theirs ON theirs.match_id = mine.match_id JOIN mp_matches m ON m.id = mine.match_id
    WHERE mine.user_id = ?2 AND theirs.user_id = l.user_id AND instr(theirs.setup, l.id) > 0 AND m.visibility <> 'open' AND COALESCE(json_extract(m.config, '$.rules.ranked'), 0) = 0)) LIMIT 1`).bind(id, account.id).first();
  if (!row) fail(404, 'Logo non trovato.', { code: 'logo' });
  return ok({ image: `data:${row.mime};base64,${row.data}` });
}
// A plan that names a picture is accepted only with a picture of whoever sends it; anything else falls back to the drawn logo.
export async function ownLogo(db, account, player, at) {
  const logo = player?.party?.logo; if (!logo || logo.image == null) return;
  const mine = typeof logo.image === 'string' && ID.test(logo.image) && (await db.prepare('UPDATE mp_logos SET used_at = ? WHERE id = ? AND user_id = ?').bind(at, logo.image, account.id).run()).meta?.changes;
  if (!mine) delete logo.image;
}
// In a match between strangers the picture of the other one is not even named.
export function veilLogos(match) {
  if (!match || !(match.visibility === 'open' || match.config?.rules?.ranked)) return match;
  const veil = holder => { if (holder?.logo?.image) { const { image, ...drawn } = holder.logo; holder.logo = drawn; } };
  for (const player of match.players ?? []) if (player.seat !== match.me) veil(player);
  for (const [seat, party] of Object.entries(match.game?.parties ?? {})) if (seat !== match.me) veil(party);
  return match;
}
export const sweepLogos = (db, at) => db.prepare('DELETE FROM mp_logos WHERE used_at < ?').bind(new Date(Date.parse(at) - LOGO_LIMITS.days * 86_400_000).toISOString()).run();
