// Network side of the shared admin archive: read it for every player, write it with the owner's session.
import { loadAdminArchive, loadSharedArchive, setSharedArchiveTag, setSharedSessionToken, sharedArchiveTag, sharedCopyStored, sharedLogoRef, sharedSessionToken, storeSharedArchive } from './admin-store.js?v=20261224-11';
import { isNativeApp, nativeApiOrigin } from './account-sync.js?v=20261224-11';

const PRODUCTION_API = 'https://palazzo-2026-site.bianchimatteo657.workers.dev/api/admin';
// On the Worker (and its local preview) the API is on the same site; GitHub Pages reads it from the Worker.
export function sharedApiUrl() {
  const location = globalThis.location;
  if (!location) return PRODUCTION_API;
  // The installed app (Android) runs on its own origin (https://localhost): it reads the same archive as the web, from the Worker it is built for (Production unless the build says otherwise: see nativeApiOrigin).
  if (isNativeApp()) return `${nativeApiOrigin()}/api/admin`;
  if (/workers\.dev$/.test(location.hostname) || location.port === '8791') return new URL('/api/admin', location.origin).href;
  if (/github\.io$/.test(location.hostname)) return PRODUCTION_API;
  // Any other published address (a custom domain on the Worker) has the API on the same site; a local copy has none.
  if (!/^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(location.hostname) && /^https:$/.test(location.protocol)) return new URL('/api/admin', location.origin).href;
  return null;
}
async function call(path = '', options = {}, timeout = 5000) {
  const base = sharedApiUrl();
  if (!base) throw Object.assign(new Error('L’archivio condiviso è disponibile sul sito pubblicato.'), { code: 'offline' });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(base + path, { ...options, signal: controller.signal, headers: { 'content-type': 'application/json', ...(options.headers ?? {}) } });
    if (response.status === 304) return { notModified: true, etag: response.headers?.get?.('etag') ?? null };
    const body = await response.json().catch(() => ({}));
    body.etag = response.headers?.get?.('etag') ?? null;
    if (!response.ok) throw Object.assign(new Error(body.error || `Archivio condiviso non raggiungibile (${response.status}).`), { status: response.status });
    return body;
  } catch (error) {
    if (error.name === 'AbortError') throw Object.assign(new Error('L’archivio condiviso non risponde: si usa la copia salvata.'), { code: 'timeout' });
    throw error;
  } finally { clearTimeout(timer); }
}
// Reads the published archive and keeps a copy for offline play. Returns true when something changed.
// How the last attempt to read the published archive went: `ok` true only when the server answered. When it did not, the copy kept in this browser is in use and it may be
// out of date: nothing should call it "updated" (sharedSyncStatus tells the screens which of the two it is).
let syncStatus = { ok: null, at: null, error: null };
export const sharedSyncStatus = () => ({ ...syncStatus, copyStored: sharedCopyStored(), copyUpdatedAt: loadSharedArchive()?.updatedAt ?? null, hasCopy: Boolean(loadSharedArchive()) });
export async function refreshSharedArchive() {
  const before = JSON.stringify(loadSharedArchive() ?? null);
  try {
    // a copy of the archive the server already sent is not downloaded again: the tag of the copy in use goes with the request (a 304 answer keeps the copy)
    const tag = loadSharedArchive() ? sharedArchiveTag() : null;
    const archive = await call('', { method: 'GET', cache: 'no-store', headers: tag ? { 'if-none-match': tag } : {} });
    if (archive.notModified) syncStatus = { ok: true, at: new Date().toISOString(), error: null, notModified: true };
    else { const { etag, ...rest } = archive; storeSharedArchive(rest); setSharedArchiveTag(etag); syncStatus = { ok: true, at: new Date().toISOString(), error: null }; }
  } catch (error) { syncStatus = { ok: false, at: new Date().toISOString(), error: error.message || 'Archivio condiviso non raggiungibile.' }; return false; }
  const after = loadSharedArchive();
  return JSON.stringify({ ...after, fetchedAt: null }) !== JSON.stringify({ ...(JSON.parse(before) ?? {}), fetchedAt: null });
}
// The owner is whoever holds a session the server has just confirmed: a token in the browser is not enough.
let verifiedToken = null;
export async function openSharedSession(pin, setupCode = '') {
  const body = await call('/session', { method: 'POST', body: JSON.stringify({ pin, setupCode }) });
  setSharedSessionToken(body.token);
  verifiedToken = body.token;
  return body;
}
// Changes the owner's credential on the server (it checks the open session and the current credential, or the setup code). The browser keeps only the new session token.
export async function rotateSharedCredential({ currentPin = '', newPin, setupCode = '' }) {
  const token = sharedSessionToken();
  const body = await call('/credential', { method: 'POST', headers: token ? { authorization: `Bearer ${token}` } : {}, body: JSON.stringify({ currentPin, newPin, setupCode }) });
  setSharedSessionToken(body.token);
  verifiedToken = body.token;
  return body;
}
export const hasSharedSession = () => Boolean(sharedSessionToken());
export const isAdminVerified = () => Boolean(verifiedToken) && verifiedToken === sharedSessionToken();
export async function verifySharedSession() {
  const token = sharedSessionToken();
  if (!token) { verifiedToken = null; return false; }
  try {
    await call('/session', { method: 'GET', headers: { authorization: `Bearer ${token}` } });
    verifiedToken = token;
    return true;
  } catch (error) {
    if (error.status === 401) closeSharedSession();
    verifiedToken = null;
    return false;
  }
}
export function closeSharedSession() { setSharedSessionToken(null); verifiedToken = null; }
// The owner leaves: the session ends on the server too, not only on this device (without the network it expires by itself after twelve hours).
export function leaveSharedSession() {
  const token = sharedSessionToken(); closeSharedSession();
  if (token) void call('/session', { method: 'DELETE', headers: { authorization: `Bearer ${token}` } }, 8000).catch(() => null);
}
// Publishes the archive in use (corrections, added and hidden records) for every player. Logos are personal and are not part of it.
export async function publishSharedArchive() {
  const token = sharedSessionToken();
  if (!token) throw new Error('Collega prima questo browser all’archivio condiviso.');
  const archive = loadAdminArchive();
  try {
    const result = await call('', { method: 'PUT', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ parties: archive.parties, politicians: archive.politicians, addedParties: archive.addedParties ?? {}, hidden: archive.hidden ?? {} }) }, 20000);
    // Published means the server answered with the date it wrote: anything else is not a confirmation.
    if (!result?.updatedAt) throw Object.assign(new Error('Il server non ha confermato la pubblicazione: le modifiche restano solo in questo browser.'), { code: 'unconfirmed' });
    const kept = storeSharedArchive({ ...archive, updatedAt: result.updatedAt, configured: true });
    return { ...result, copyStored: kept };
  } catch (error) {
    if (error.status === 401) closeSharedSession();
    if (error.code === 'timeout') throw Object.assign(new Error('Il server non ha risposto in tempo: la pubblicazione non è confermata (le modifiche restano in questo browser, riprova).'), { code: 'timeout' });
    throw error;
  }
}

// ---- the owner's statistics: aggregate figures only, read with the session of the owner (the server answers 401 to anybody else) ----
export async function fetchAdminStats(days = 90) {
  const token = sharedSessionToken();
  if (!token) throw new Error('Collega prima questo browser come proprietario.');
  try { return await call(`/stats?days=${encodeURIComponent(days)}`, { method: 'GET', cache: 'no-store', headers: { authorization: `Bearer ${token}` } }, 15000); }
  catch (error) { if (error.status === 401) closeSharedSession(); throw error; }
}
// the reports sent by the players from the Multiplayer (names as the others see them, reason, note, the reported message when there is one)
export async function fetchAdminReports() {
  const token = sharedSessionToken();
  if (!token) throw new Error('Collega prima questo browser come proprietario.');
  try { return await call('/reports', { method: 'GET', cache: 'no-store', headers: { authorization: `Bearer ${token}` } }, 15000); }
  catch (error) { if (error.status === 401) closeSharedSession(); throw error; }
}
// The install figures come from the store consoles and are typed in by the owner with their source.
export async function saveStoreInstalls({ day, store, installs, source }) {
  const token = sharedSessionToken();
  if (!token) throw new Error('Collega prima questo browser come proprietario.');
  try { return await call('/stats', { method: 'PUT', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ day, store, installs: Number(installs), source }) }, 15000); }
  catch (error) { if (error.status === 401) closeSharedSession(); throw error; }
}

// ---- the logos of the parties of the catalogue: published by the owner, shown to every player ----
// The address of the logo a party has in the shared catalogue (null when none): it carries the hash, so a new image is a new address and the browser keeps the old one for good (and offline).
export function sharedLogoUrl(partyId) {
  const ref = sharedLogoRef(partyId), base = sharedApiUrl();
  return ref?.sha256 && base ? `${base}/catalog-logos/${encodeURIComponent(partyId)}?v=${ref.sha256.slice(0, 16)}` : null;
}
async function logoCall(partyId, init) {
  const token = sharedSessionToken();
  if (!token) throw new Error('Collega prima questo browser all’archivio condiviso.');
  const base = sharedApiUrl();
  if (!base) throw new Error('L’archivio condiviso è disponibile sul sito pubblicato.');
  const response = await fetch(`${base}/catalog-logos/${encodeURIComponent(partyId)}`, { ...init, headers: { authorization: `Bearer ${token}`, ...(init.headers ?? {}) } });
  const body = await response.json().catch(() => ({}));
  if (response.status === 401) closeSharedSession();
  if (!response.ok) throw Object.assign(new Error(body.error || `Logo non pubblicato (${response.status}).`), { status: response.status });
  return body;
}
// Publishes the image (PNG, JPEG or WebP, at most 300 KB: what the logo editor produces) as the logo of the party for every player; the shared copy of the archive is refreshed after.
export async function publishCatalogLogo(partyId, blob) {
  const result = await logoCall(partyId, { method: 'PUT', headers: { 'content-type': blob.type || 'application/octet-stream' }, body: blob });
  await refreshSharedArchive();
  return result;
}
export async function removeCatalogLogo(partyId) {
  const result = await logoCall(partyId, { method: 'DELETE' });
  await refreshSharedArchive();
  return result;
}
