// THE PROMOTION OF THE DAY: at most ONE for each account, whatever the device, the browser or the number of times the game is opened. The server takes the note BEFORE anything is drawn: the page asks for the day,
// and only the request that wrote the row may show something. Two devices together, a reload or an emptied browser find the row already there. Without this answer nothing is shown.
//   promo_daily   one row for each account and day of Rome: what was proposed and how it was answered (nothing else: no party, no career, no preference)
//   GET  /api/account/promo          { may, nextAt, recent: [{ kind, at, answer }] }
//   POST /api/account/promo          { kind }            → { shown }   true for one request only
//   POST /api/account/promo/answer   { answer: 'aperta' | 'non-ora' | 'spenta' }
export const PROMO_SCHEMA = ['CREATE TABLE IF NOT EXISTS promo_daily (user_id TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, shown_at TEXT NOT NULL, answer TEXT, PRIMARY KEY (user_id, day))'];
export const PROMO_TABLES = ['promo_daily'];
export const PROMO_PAUSE_MS = 24 * 3_600_000, PROMO_KEEP_DAYS = 62;
// what may be proposed: a closed list, the same of the page (src/ui/daily-promo.js)
export const PROMO_KINDS = Object.freeze(['pass', 'pass-premi', 'pass-fine', 'pacchetto', 'guardaroba', 'accessori', 'adfree', 'archivio', 'casse']);
const ANSWERS = ['aperta', 'non-ora', 'spenta'];
const dayOf = ms => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));

export async function promoState(db, userId, now = Date.now()) {
  const { results } = await db.prepare('SELECT day, kind, shown_at AS at, answer FROM promo_daily WHERE user_id = ? ORDER BY shown_at DESC LIMIT 20').bind(userId).all(), rows = results ?? [], last = rows[0] ?? null;
  const free = !last || (last.day !== dayOf(now) && now - Date.parse(last.at) >= PROMO_PAUSE_MS);
  return { ok: true, may: free, nextAt: free ? null : new Date(Date.parse(last.at) + PROMO_PAUSE_MS).toISOString(), now: new Date(now).toISOString(), recent: rows.map(({ kind, at, answer }) => ({ kind, at, answer })) };
}
export async function takePromo(db, userId, kind, now = Date.now()) {
  if (!PROMO_KINDS.includes(kind)) return null;
  // one statement: the pause of a day and the row of the day are checked while it is written
  const out = await db.prepare('INSERT OR IGNORE INTO promo_daily (user_id, day, kind, shown_at) SELECT ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM promo_daily WHERE user_id = ? AND shown_at > ?)')
    .bind(userId, dayOf(now), kind, new Date(now).toISOString(), userId, new Date(now - PROMO_PAUSE_MS).toISOString()).run();
  return out?.meta?.changes > 0;
}
export const purgePromos = (db, now = Date.now()) => db.prepare('DELETE FROM promo_daily WHERE day < ?').bind(dayOf(now - PROMO_KEEP_DAYS * 86_400_000)).run();
export async function handlePromo(request, url, { json, account, db, now = Date.now() }) {
  const path = url.pathname;
  if (path === '/api/account/promo' && request.method === 'GET') return json(request, await promoState(db, account.id, now));
  if (request.method !== 'POST') return json(request, { error: 'Metodo non consentito.' }, 405);
  const body = await request.json().catch(() => null);
  if (path === '/api/account/promo') { const shown = await takePromo(db, account.id, String(body?.kind ?? ''), now); return shown === null ? json(request, { error: 'Richiesta non valida.', code: 'invalid' }, 400) : json(request, { ok: true, shown }); }
  if (path === '/api/account/promo/answer') {
    if (!ANSWERS.includes(body?.answer)) return json(request, { error: 'Richiesta non valida.', code: 'invalid' }, 400);
    await db.prepare('UPDATE promo_daily SET answer = ? WHERE user_id = ? AND answer IS NULL AND shown_at > ?').bind(body.answer, account.id, new Date(now - PROMO_PAUSE_MS).toISOString()).run(); return json(request, { ok: true });
  }
  return json(request, { error: 'Servizio non trovato.' }, 404);
}
