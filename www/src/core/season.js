// Seasonal layer: a light, temporary theme chosen from the REAL date of the device (never the date of the simulation), in the Europe/Rome time zone.
//   Christmas: from 5 December 2026 to 6 January 2027 included; it switches off by itself at 00:00 of 7 January 2027 (Rome).
// It only sets <html data-season="natale">; everything visual lives in src/seasonal.css (remove that file and its <link> to take the theme away). No gameplay rule reads this.
export const SEASONS = Object.freeze([{ id: 'natale', from: '2026-12-05', to: '2027-01-06' }]);   // inclusive day keys, YYYY-MM-DD in Europe/Rome
// The calendar day in Rome of a moment ('2026-12-05'); the en-CA locale writes ISO order.
export function romeDay(date = new Date()) {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date); }
  catch { const d = new Date(date.getTime() + 3_600_000); return d.toISOString().slice(0, 10); }
}
export function activeSeason(date = new Date()) {
  const day = romeDay(date);
  return SEASONS.find(season => day >= season.from && day <= season.to)?.id ?? null;
}
// The decorations are two empty, decorative elements (the string of lights and the three snow layers) added to <body> while the season lasts and removed when it ends; the drawing is in src/seasonal.css.
function syncDecor(html, id) {
  const doc = html.ownerDocument;
  const body = doc?.body;
  if (!body?.querySelector) return;
  const present = body.querySelector(':scope > .xmas-lights');
  if (!id) { present?.remove(); body.querySelector(':scope > .xmas-snow')?.remove(); return; }
  if (present) return;
  const lights = doc.createElement('div'); lights.className = 'xmas-lights'; lights.setAttribute('aria-hidden', 'true');
  const snow = doc.createElement('div'); snow.className = 'xmas-snow'; snow.setAttribute('aria-hidden', 'true');
  for (const depth of ['far', 'mid', 'near']) { const layer = doc.createElement('i'); layer.className = depth; snow.append(layer); }
  body.prepend(snow, lights);
}
export function applySeason(html = globalThis.document?.documentElement, date = new Date()) {
  if (!html) return null;
  const id = activeSeason(date);
  if (id) html.dataset.season = id; else delete html.dataset.season;
  syncDecor(html, id);
  return id;
}
// How long until the season changes, looked for minute by minute inside the next ten (a page left open across midnight changes in that very second, not at the next check).
export function untilChange(date = new Date(), span = 600_000) {
  const now = date.getTime(), id = activeSeason(date); if (activeSeason(new Date(now + span)) === id) return span;
  let low = 0, high = span; while (high - low > 1) { const mid = (low + high) >> 1; if (activeSeason(new Date(now + mid)) === id) low = mid; else high = mid; }
  return high;
}
// Keeps the page right if it stays open across midnight (checked when the page comes back to the foreground, at the change itself and every ten minutes).
export function watchSeason(html = globalThis.document?.documentElement) {
  applySeason(html);
  globalThis.document?.addEventListener?.('visibilitychange', () => { if (!globalThis.document.hidden) applySeason(html); });
  const next = () => globalThis.setTimeout?.(() => { applySeason(html); next(); }, untilChange())?.unref?.();   // a courtesy timer: it never keeps a process alive (tests, tools)
  next();
}
