// Player accounts and online saves. The browser keeps a local copy (offline play, quick resume), while the account
// keeps the careers on the server (Cloudflare D1) so they can be recovered on any device.
// The password never leaves the browser: it is stretched here (PBKDF2-SHA-256, 310 000 iterations) and only that
// proof is sent; the server hashes it again with its own random salt.
//
// Three things are never confused (protocol 2, see worker.js):
//   - the LOCAL revision: saveMeta.revision inside the game, it counts the saves of this browser;
//   - the SERVER revision: the version kept online, it only grows;
//   - the version a snapshot comes from: the server revision this device really held when it made the copy.
// The last one is kept per CAREER (not per slot name and not per account) together with what the copy was when it was synced (its local revision and how far it had got). A copy
// goes online only if it descends from that: an older copy with the same name does not inherit the newest revision. Without that proof (a copy that was never linked, a record written by
// the old protocol) nothing is uploaded automatically: the player reconciles first.
import { hiddenOwner, releaseCareersOf } from './career-visibility.js?v=20261228-2';
import { sessionAccount, storeSession, replaceToken, clearSession, pendingRevocations, addPendingRevocation, removePendingRevocations, vaultMode, vaultIssue, hydrateSession, rememberedUsername, retryRestore } from './session-vault.js?v=20261228-2';
export { hydrateSession, vaultMode, vaultIssue, rememberedUsername, retryRestore };
const PRODUCTION_ORIGIN = 'https://palazzo-2026-site.bianchimatteo657.workers.dev';
// The old record (revision per slot and per account, with no provenance): never trusted again to authorize an upload; kept only so that nothing is erased.
const REVISIONS_KEY = 'politicando.account.revisions.v1';
const LINKS_KEY = 'politicando.sync.links.v2';
const LOCAL_USE_KEY = 'politicando.sync.local-use.v1';
// Sessions that could not be ended on the server at logout (offline): ended at the next occasion.
export const PASSWORD_MIN = 8;
export const USERNAME_RULE = /^[a-z0-9][a-z0-9._-]{2,23}$/;
const encoder = new TextEncoder();

const read = key => { try { return JSON.parse(globalThis.localStorage?.getItem(key) ?? 'null'); } catch { return null; } };
// Returns true only if the browser really kept the value (a full or blocked storage throws: the caller must not report a success it does not have).
const write = (key, value) => { try { if (value === null) globalThis.localStorage?.removeItem(key); else globalThis.localStorage?.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

// Where the API lives: on the Worker (and its local preview) it is the same site; GitHub Pages uses the Worker.
// The installed app (Capacitor) runs on its own origin (capacitor://localhost, https://localhost): the account service is always the published Worker.
export const isNativeApp = () => globalThis.Capacitor?.isNativePlatform?.() === true || globalThis.location?.protocol === 'capacitor:';
// Where the public pages of the game live (privacy, terms, account deletion): the same site on the web, the published site inside the app.
export function publicSiteBase() {
  const location = globalThis.location;
  return !location || location.protocol === 'file:' || isNativeApp() ? `${nativeApiOrigin()}/` : '';
}
// The Worker the installed app talks to: Production, unless the build of a Test app declares its own (<meta name="politicando-api-origin">, written by build-www only when POLITICANDO_API_ORIGIN is set): then it is
// that address (https, a workers.dev site), never anything else. A build for the store never has the tag (check-android refuses it), so a published app always reads and writes Production.
export function nativeApiOrigin() {
  try {
    const declared = globalThis.document?.querySelector?.('meta[name="politicando-api-origin"]')?.getAttribute('content') ?? '';
    if (/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.workers\.dev$/.test(declared)) return declared;
    // The LOCAL test mode of the iOS Simulator (scripts/ios-test-build.mjs, docs/inmobi.md): only the app (never the web), only when the build declares BOTH tags, only the two exact loopback addresses of
    // `wrangler dev` (port 8787). A build for the store never has them (check-android refuses it), so a published app can never point here, and a local build never reaches Production.
    if (isNativeApp() && /^http:\/\/(localhost|127\.0\.0\.1):8787$/.test(declared) && globalThis.document?.querySelector?.('meta[name="politicando-local-test"]')?.getAttribute('content') === '1') return declared;
  } catch { /* no document: Production */ }
  return PRODUCTION_ORIGIN;
}
export function accountApiBase() {
  const location = globalThis.location;
  if (!location || isNativeApp()) return nativeApiOrigin();
  if (/workers\.dev$/.test(location.hostname) || location.port === '8791' || location.hostname === '127.0.0.1') return location.origin;
  if (/github\.io$/.test(location.hostname)) return PRODUCTION_ORIGIN;
  return null;
}
// Is the account service really there? A short request to the Worker's status route: an answer from the service
// (even “not signed in”, from an older Worker) means available; no answer, a timeout, a server error or a page that is
// not the service (a static host without the Worker) means unreachable. Without an address: 'none'.
export async function probeAccountService({ timeout = 5000, details = null } = {}) {
  const base = accountApiBase();
  if (!base) return 'none';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${base}/api/account/status`, { signal: controller.signal, cache: 'no-store' });
    const type = response.headers?.get?.('content-type') ?? '';
    if (response.status >= 500 || !type.includes('application/json')) return 'unreachable';
    const body = await response.json();
    if (details && typeof details === 'object') Object.assign(details, { email: body?.email === true, emailRequired: body?.emailRequired === true, features: Array.isArray(body?.features) ? body.features : [] });
    return 'available';
  } catch { return 'unreachable'; }
  finally { clearTimeout(timer); }
}
// The session is kept by session-vault.js (native Keychain/Keystore in the app, browser storage on the web): one source of truth.
export const currentAccount = () => sessionAccount();
export const normalizeUsername = value => String(value ?? '').trim().toLowerCase();
export const slotForCareer = careerId => `c-${String(careerId ?? 'carriera').toLowerCase().replace(/[^a-z0-9]/g, '')}`.slice(0, 40);

// ---------- what a copy of a career is: where it comes from and how far it got ----------
const careerIdOf = state => String(state?.career?.id ?? '');
export const localRevisionOf = state => Number.isSafeInteger(state?.saveMeta?.revision) ? state.saveMeta.revision : 0;
// The same reading of the progress as the browser's storage and as the server: date, week of the game, week number, elections held.
export const progressOf = state => [String(state?.clock?.currentDate ?? '').slice(0, 10), Number(state?.game?.week?.index ?? 0) || 0, Number(state?.game?.week?.number ?? 0) || 0, (state?.career?.electionHistory ?? []).length];
export function compareProgress(left, right) {
  const a = Array.isArray(left) ? left : [], b = Array.isArray(right) ? right : [];
  for (let index = 0; index < 4; index++) {
    if (a[index] === b[index]) continue;
    return (index === 0 ? String(a[index] ?? '') > String(b[index] ?? '') : Number(a[index] ?? 0) > Number(b[index] ?? 0)) ? 1 : -1;
  }
  return 0;
}
// The link of a career to the online copy: which account holds it, the server revision this device has, and the copy (local revision, progress) that revision corresponds to.
const links = () => { const value = read(LINKS_KEY); return value?.links && typeof value.links === 'object' ? value.links : {}; };
const writeLinks = next => write(LINKS_KEY, { version: 2, links: next });
const unsaved = revision => Object.assign(new Error('Salvato online, ma questo dispositivo non ha potuto registrare il collegamento (spazio del browser esaurito o bloccato): libera spazio e riprova.'), { code: 'link-unsaved', revision, local: true });
export const linkRecord = careerId => links()[String(careerId)] ?? null;
// Only a link of the account that is signed in counts: a career linked to another account is not this account's.
export function linkOf(careerId, username = currentAccount()?.username) {
  const link = linkRecord(careerId);
  return link && username && link.username === normalizeUsername(username) ? link : null;
}
export const linkBySlot = (slot, username = currentAccount()?.username) => Object.entries(links()).map(([careerId, link]) => ({ careerId, ...link })).find(link => link.slot === slot && username && link.username === normalizeUsername(username)) ?? null;
export const ownerOf = careerId => linkRecord(careerId)?.username ?? null;
export function setLink(state, revision, { slot = slotForCareer(careerIdOf(state)), username = currentAccount()?.username } = {}) {
  if (!Number.isFinite(revision) || !username || !careerIdOf(state)) return null;
  const record = { username: normalizeUsername(username), slot, revision, localRevision: localRevisionOf(state), progress: progressOf(state), syncedAt: new Date().toISOString() };
  // the link counts only if the browser kept it: a failed write (quota, blocked storage) is no link at all
  if (!writeLinks({ ...links(), [careerIdOf(state)]: record })) return null;
  return linkRecord(careerIdOf(state))?.revision === revision ? record : null;
}
// Same as setLink, for who has already got the server's answer: a link that could not be saved is an error to show, never a success.
export function setLinkOrFail(state, revision, options) {
  const record = setLink(state, revision, options);
  if (!record) throw unsaved(revision);
  return record;
}
// «Use it locally»: the player chose to go on with a career that is linked to an account that is not signed in (or to another one) on this device only. Nothing is deleted and the link stays (it
// says whose the online copy is); the career is simply never synced from here until the player takes it back (`stopUsingLocally`) or its owner signs in and links it again.
const localUse = () => { const value = read(LOCAL_USE_KEY); return value?.careers && typeof value.careers === 'object' ? value.careers : {}; };
export const usedLocally = careerId => Boolean(localUse()[String(careerId)]);
export function useLocally(careerId) {
  write(LOCAL_USE_KEY, { version: 1, careers: { ...localUse(), [String(careerId)]: { since: new Date().toISOString(), owner: ownerOf(careerId) } } });
  // the choice counts only if the browser kept it
  if (!usedLocally(careerId)) throw new Error('Il browser non ha registrato la scelta (spazio esaurito?): la carriera non è stata segnata come solo locale.');
}
// The choice is undone only if the browser really kept it: otherwise nothing is reported as done (the career stays «only local» and the caller says why).
export function stopUsingLocally(careerId) {
  const next = { ...localUse() }; delete next[String(careerId)];
  if (!write(LOCAL_USE_KEY, { version: 1, careers: next }) || usedLocally(careerId)) throw Object.assign(new Error('Il browser non ha registrato la modifica (spazio esaurito o bloccato): la carriera resta solo locale. Libera spazio e riprova.'), { code: 'local-use-unsaved' });
  return true;
}
// Is this career's link a question for the player now? A career linked to an account is normal to continue only for that account (signed in), or after the choice «use it locally».
// Returns null (nothing to ask: an anonymous career, the owner is signed in, already used locally) or { owner, signedIn }.
export function careerGate(careerId, username = currentAccount()?.username ?? null) {
  // after a logout every career of the device is reserved to the account that left: nobody else sees it, not even through «use it locally»
  const reserved = hiddenOwner(careerId);
  if (reserved && reserved !== normalizeUsername(username)) return { owner: reserved, signedIn: username ? normalizeUsername(username) : null, hidden: true };
  const owner = ownerOf(careerId);
  if (!owner || usedLocally(careerId)) return null;
  if (username && owner === normalizeUsername(username)) return null;
  return { owner, signedIn: username ? normalizeUsername(username) : null };
}
// The link is gone only when the browser kept the new list and it no longer has the career: «scollegata» is never said on a failed write.
export function unlinkCareer(careerId) {
  const next = { ...links() }; delete next[String(careerId)];
  if (!writeLinks(next) || linkRecord(careerId)) throw Object.assign(new Error('Il browser non ha registrato lo scollegamento (spazio esaurito o bloccato): la carriera risulta ancora collegata. Libera spazio e riprova.'), { code: 'unlink-unsaved' });
  return true;
}
// The revision this device holds for a slot of the signed-in account, only if a copy was really linked to it (the old per-slot numbers prove nothing).
export const knownRevision = slot => linkBySlot(slot)?.revision ?? null;
// The revision of a downloaded game once it really replaced the running one: it moves only then.
export const commitRevision = (slot, revision, state) => { if (state) setLinkOrFail(state, revision, { slot }); };
// Does this copy descend from the version that was synced? 'ok', 'older' (it is behind what was synced, or it is an earlier save of the same career), 'unlinked' (no proof of where it comes from).
export function descends(state, link) {
  if (!link) return 'unlinked';
  if (compareProgress(progressOf(state), link.progress) < 0 || localRevisionOf(state) < (link.localRevision ?? 0)) return 'older';
  return 'ok';
}
// Everything linked to this device that belongs to somebody else than the signed-in account stays untouched.
export const forgetLinksOf = username => writeLinks(Object.fromEntries(Object.entries(links()).filter(([, link]) => link.username !== normalizeUsername(username))));

const hex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
export async function passwordProof(username, password) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(`politicando-2026|account|${normalizeUsername(username)}`), iterations: 310_000 }, key, 256));
}

const listeners = new Set();
// Who wants to know that the session ended (expired, other tab): the interface and the queue of the saves stop.
export const onAccountEnd = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const sessionEnded = reason => { for (const fn of listeners) { try { fn(reason); } catch { /* a listener never breaks the call */ } } };

async function call(path, { method = 'GET', body = null, auth = true, timeout = 12000, token = null } = {}) {
  const base = accountApiBase();
  if (!base) throw Object.assign(new Error('Gli account funzionano sul sito pubblicato: da qui la partita resta salvata nel browser.'), { code: 'offline' });
  const account = currentAccount();
  const bearer = token ?? (auth && account ? account.token : null);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(base + path, { method, signal: controller.signal, headers: { 'content-type': 'application/json', ...(bearer ? { authorization: `Bearer ${bearer}` } : {}) }, body: body === null ? undefined : JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    // a late 401 belongs to the session the request was made with: if that one is no longer in use (logout, a new login) the new session is left alone
    // only the service's own refusal ends a session (a JSON answer that says why): a 401 of something in between (a network's sign-in page) does not
    if (response.status === 401 && auth && !token && typeof data?.error === 'string') {
      if (renewing) await renewing.catch(() => {});   // the refusal may only mean that the session is being renewed right now
      if (clearSession(bearer)) sessionEnded('session-expired');
    }
    if (!response.ok) throw Object.assign(new Error(data.error || `Servizio account non raggiungibile (${response.status}).`), { status: response.status, data });
    return data;
  } catch (error) {
    if (error.name === 'AbortError') throw Object.assign(new Error('Il servizio account non risponde: la partita resta salvata nel browser.'), { code: 'timeout' });
    if (error instanceof TypeError) throw Object.assign(new Error('Connessione assente: la partita resta salvata nel browser e verrà sincronizzata.'), { code: 'offline' });
    throw error;
  } finally { clearTimeout(timer); }
}
function checkCredentials(username, password) {
  if (!USERNAME_RULE.test(normalizeUsername(username))) throw new Error('Nome utente: da 3 a 24 caratteri tra lettere minuscole, numeri, punto, trattino e trattino basso.');
  if (String(password ?? '').length < PASSWORD_MIN) throw new Error(`La password deve avere almeno ${PASSWORD_MIN} caratteri.`);
}
// The session counts only if this device really kept it: otherwise it is ended on the server at once and the player is told.
// Only the last intent counts: a login that answers after a logout or after a newer login is ended on the server and never opens a session.
let intent = 0;
const endOnServer = async token => { try { await call('/api/account/logout', { method: 'POST', token }); } catch { /* it expires by itself */ } };
async function startSession(body, mine) {
  if (mine !== intent) { await endOnServer(body.token); throw Object.assign(new Error('Accesso annullato: nel frattempo hai eseguito un’altra operazione sull’account.'), { code: 'superseded' }); }
  if (await storeSession(body.username, body.token)) { if (mine === intent) return; await endOnServer(body.token); clearSession(body.token); throw Object.assign(new Error('Accesso annullato: nel frattempo hai eseguito un’altra operazione sull’account.'), { code: 'superseded' }); }
  await endOnServer(body.token);
  throw Object.assign(new Error('Accesso riuscito, ma questo dispositivo non ha potuto conservare la sessione (spazio esaurito o bloccato): libera spazio e riprova.'), { code: 'session-unsaved' });
}
// Rotation: a session older than a week is exchanged for a new one when the service answers (the old token stops working when the new one is used). Never blocks: a failure leaves the session as it is.
let renewing = null;
export function renewSession() { return renewing ??= renewOnce().finally(() => { renewing = null; }); }
async function renewOnce() {
  const account = currentAccount();
  if (!account) return { renewed: false };
  const age = Date.now() - Date.parse(account.since ?? '');
  if (Number.isFinite(age) && age < 6 * 86_400_000) return { renewed: false, young: true };
  try {
    const body = await call('/api/account/session/renew', { method: 'POST', token: account.token });
    if (body?.renewed && body.token && body.username === account.username) {
      const kept = await replaceToken(account.username, body.token, account.token);
      if (kept === true) return { renewed: true };
      // the answer is late: the session it was asked for is gone (logout, new login). The token it brought belongs to nobody: ended, and the session in use is left alone
      if (kept === 'stale') { await endOnServer(body.token); return { renewed: false, stale: true }; }
      // the new token could not be kept (no room): it is never used, so the old one goes on working and the renewal is tried again at the next start
      return { renewed: false, unsaved: true };
    }
    return { renewed: false };
  } catch (error) { if (error.status === 401 && typeof error.data?.error === 'string' && clearSession(account.token)) sessionEnded('session-expired'); return { renewed: false, error: error.code ?? error.status ?? 'error' }; }
}
export async function register(username, password, { email = '' } = {}) {
  checkCredentials(username, password);
  const mine = ++intent;
  const mail = String(email ?? '').trim();
  const body = await call('/api/account/register', { method: 'POST', auth: false, body: { username: normalizeUsername(username), proof: await passwordProof(username, password), ...(mail ? { email: mail } : {}) } });
  await startSession(body, mine);
  return body;
}
export async function login(username, password) {
  checkCredentials(username, password);
  const mine = ++intent;
  const body = await call('/api/account/login', { method: 'POST', auth: false, body: { username: normalizeUsername(username), proof: await passwordProof(username, password) } });
  await startSession(body, mine);
  return body;
}
// Ends the session here at once (nothing of the account is used from this moment) and on the server when it can be reached; if it cannot, the session is remembered and ended later.
// What is saved in this browser is not touched: the careers stay, only the account is gone.
export async function logout() {
  const account = currentAccount();
  intent++;
  clearSession();
  sessionEnded('logout');
  if (!account) return { ended: false };
  try { await call('/api/account/logout', { method: 'POST', token: account.token }); return { ended: true, server: true }; }
  catch (error) {
    if (error.status === 401) return { ended: true, server: true };
    // `queued` is true only if the token to end was durably kept (vault, or the browser where the vault refuses): a failed write is not a success
    return { ended: true, server: false, queued: await addPendingRevocation(account.token) };
  }
}
// Sessions whose end could not reach the server: tried again whenever the service answers. One run at a time; what is added while it runs is kept.
let flushing = null;
export function flushRevocations() { return flushing ??= flushOnce().finally(() => { flushing = null; }); }
async function flushOnce() {
  const pending = pendingRevocations();
  if (!pending.length) return 0;
  const done = [];
  for (const token of pending) {
    try { await call('/api/account/logout', { method: 'POST', token }); done.push(token); }
    catch (error) { if (error.status === 401) done.push(token); }
  }
  if (done.length) await removePendingRevocations(done);
  return done.length;
}
// Deletes the account and everything kept online for it (saves, sessions). The password is proved again and the word ELIMINA typed; what stays on this device (the saves of
// the browser) is not touched. Nothing is forgotten locally unless the server confirmed the deletion.
export async function deleteAccount(password, confirm) {
  const account = currentAccount();
  if (!account) throw new Error('Accedi per eliminare l’account.');
  if (String(password ?? '').length < PASSWORD_MIN) throw new Error(`Inserisci la password dell’account (almeno ${PASSWORD_MIN} caratteri).`);
  if (String(confirm ?? '').trim() !== 'ELIMINA') throw new Error('Per confermare scrivi ELIMINA.');
  const body = await call('/api/account', { method: 'DELETE', body: { proof: await passwordProof(account.username, password), confirm: 'ELIMINA' } });
  clearSession(account.token); write(REVISIONS_KEY, null); forgetLinksOf(account.username); releaseCareersOf(account.username);
  sessionEnded('deleted');
  return body;
}
// After the account of `username` was deleted elsewhere (the public deletion page): this browser forgets its session if it was the same account.
export function forgetAccountIf(username) {
  if (currentAccount()?.username === normalizeUsername(username)) { clearSession(); write(REVISIONS_KEY, null); forgetLinksOf(username); releaseCareersOf(username); sessionEnded('deleted'); return true; }
  return false;
}
export const accountInfo = () => call('/api/account/me');
// Security of the account. The password never leaves the device: only its proof, as at sign-in. A new password signs out the other devices and cancels the recovery code; this session stays.
async function ownProof(password) {
  const account = currentAccount();
  if (!account) throw new Error('Accedi di nuovo per continuare.');
  if (String(password ?? '').length < PASSWORD_MIN) throw new Error(`La password deve avere almeno ${PASSWORD_MIN} caratteri.`);
  return { username: account.username, proof: await passwordProof(account.username, password) };
}
// a wrong password here answers 403, never 401: it must not end the session
export async function changePassword(current, next) {
  const { username, proof } = await ownProof(current);
  if (String(next ?? '').length < PASSWORD_MIN) throw new Error(`La password deve avere almeno ${PASSWORD_MIN} caratteri.`);
  return call('/api/account/password', { method: 'POST', body: { proof, next: await passwordProof(username, next) } });
}
export async function endOtherSessions(password) { const { proof } = await ownProof(password); return call('/api/account/sessions/end', { method: 'POST', body: { proof } }); }
export async function createRecoveryCode(password) { const { proof } = await ownProof(password); return call('/api/account/recovery-code', { method: 'POST', body: { proof } }); }
export async function recoverWithCode(username, code, password) {
  checkCredentials(username, password);
  return call('/api/account/recover-code', { method: 'POST', auth: false, body: { username: normalizeUsername(username), code: String(code ?? '').trim(), proof: await passwordProof(username, password) } });
}
// The daily reward of the game: the Worker checks the 5 minutes of the day it holds for the account and gives the reward once for each account and day (Europe/Rome):
// { claimed: true } the first time; { claimed: false, already: true, mine } afterwards (mine: the claim was this device's); { claimed: false, short: true, dayMs } while the minutes are not enough.
// `deposit: true` (every call that earns a prize): the prize goes to the Reward Center of the account (worker-rewards.js); a Worker of before ignores it, answers without `deposit` and the career is credited as it was.
export const claimDailyReward = (careerId, device = null, deposit = false, extra = {}) => call('/api/account/rewards/daily', { method: 'POST', body: { ...extra, ...(deposit ? { deposit: true } : {}), ...(careerId ? { careerId: String(careerId) } : {}), ...(device ? { device: String(device) } : {}) } });
// The time played, merged across the devices of the account (apart from the saves): sends the spans counted here and the career asked about, gets the merged totals of today and of that career.
export const syncRewardTime = body => call('/api/account/rewards/time', { method: 'POST', body });
export const dailyRewardStatus = () => call('/api/account/rewards/daily');

// ---------- e-mail and recovery of the password ----------
export async function addEmail(email, password) {
  const account = currentAccount();
  if (!account) throw new Error('Accedi per collegare un indirizzo email.');
  if (String(password ?? '').length < PASSWORD_MIN) throw new Error(`Inserisci la password dell’account (almeno ${PASSWORD_MIN} caratteri).`);
  return call('/api/account/email', { method: 'POST', body: { email: String(email ?? '').trim(), proof: await passwordProof(account.username, password) } });
}
export async function resendVerification(password) {
  const account = currentAccount();
  if (!account) throw new Error('Accedi per ricevere di nuovo il messaggio di verifica.');
  return call('/api/account/email/resend', { method: 'POST', body: { proof: await passwordProof(account.username, password) } });
}
export const verifyEmail = token => call('/api/account/email/verify', { method: 'POST', auth: false, body: { token } });
export const requestPasswordRecovery = email => call('/api/account/recover', { method: 'POST', auth: false, body: { email: String(email ?? '').trim() } });
export const checkResetToken = token => call('/api/account/reset/check', { method: 'POST', auth: false, body: { token } });
// The new password is stretched here, with the user name the link belongs to: the server only ever receives the proof.
export async function resetPassword(token, username, password) {
  checkCredentials(username, password);
  return call('/api/account/reset', { method: 'POST', auth: false, body: { token, proof: await passwordProof(username, password) } });
}

export async function listCloudSaves() {
  const body = await call('/api/saves');
  return body.saves ?? [];
}

// Saves travel compressed when the browser can (gzip + base64), otherwise as plain JSON.
async function pack(state) {
  const text = JSON.stringify(state);
  if (typeof CompressionStream === 'undefined') return { data: text, encoding: 'json' };
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { data: btoa(binary), encoding: 'gzip-base64' };
}
async function unpack({ data, encoding }) {
  if (encoding === 'json') return JSON.parse(data);
  const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(stream).text());
}
const refusal = (code, message, status = 409, data = {}) => Object.assign(new Error(message), { status, data: { conflict: true, code, ...data }, local: true });
// Uploads a career in the normal, automatic way. It goes only if this copy can prove where it comes from: the career is linked to this account and the copy is not behind what was synced
// (otherwise it is refused here, before any request). A copy never linked can create the online one only when the caller says it is new (`create`), and the server still refuses if one exists.
// Whatever the server decides (stale revision, a copy that is behind the career online) is final: there is no way to force it from here; replacing the online version is `restoreSave`.
export async function uploadSave(slot, state, { name = null, meta = {}, create = false } = {}) {
  const account = currentAccount();
  if (!account) throw Object.assign(new Error('Accedi per salvare online.'), { status: 401 });
  if (slotForCareer(careerIdOf(state)) !== slot) throw refusal('slot-mismatch', 'La carriera non corrisponde allo slot online.', 400);
  const link = linkOf(careerIdOf(state));
  let baseRevision = 0;
  if (link) {
    if (descends(state, link) !== 'ok') throw refusal('stale-copy', 'Questa copia è più indietro di quella già sincronizzata: non va online.');
    baseRevision = link.revision;
  } else if (!create) throw refusal('unlinked', 'Questa copia non è collegata alla carriera online: scegli come riconciliarla.');
  const packed = await pack(state);
  const body = await call(`/api/saves/${encodeURIComponent(slot)}`, { method: 'PUT', body: { ...packed, name, meta, baseRevision, origin: { localRevision: localRevisionOf(state) } } });
  setLinkOrFail(state, body.revision, { slot });
  return body;
}
// The player's explicit choice to replace the online version with the copy of this device. It names the revision the player saw; the replaced version is kept by the server (history) and the
// new revision is higher than any before.
export async function restoreSave(slot, state, { expectedRevision, name = null, meta = {} } = {}) {
  if (!Number.isInteger(expectedRevision)) throw refusal('base-missing', 'Indica la revisione online che hai visto.', 400);
  if (slotForCareer(careerIdOf(state)) !== slot) throw refusal('slot-mismatch', 'La carriera non corrisponde allo slot online.', 400);
  const packed = await pack(state);
  const body = await call(`/api/saves/${encodeURIComponent(slot)}/restore`, { method: 'POST', body: { ...packed, name, meta, expectedRevision } });
  setLinkOrFail(state, body.revision, { slot });
  return body;
}
// A version of the history becomes the online one again (the server keeps the one it replaces). The game of the player changes only when the caller downloads it afterwards.
export const restoreFromHistory = (slot, historyId, expectedRevision) => call(`/api/saves/${encodeURIComponent(slot)}/restore`, { method: 'POST', body: { historyId, expectedRevision } });
export async function listSaveHistory(slot) { return (await call(`/api/saves/${encodeURIComponent(slot)}/history`)).history ?? []; }
export async function downloadHistoryVersion(slot, id) {
  const body = await call(`/api/saves/${encodeURIComponent(slot)}/history/${Number(id)}`);
  return { state: await readCopy(slot, body), revision: body.revision, name: body.name, meta: body.meta };
}
// A copy that cannot be read, or that is not the career of its slot, never reaches the game: what is on the device stays as it is and the way out is said.
async function readCopy(slot, body) {
  let state = null;
  try { state = await unpack(body); } catch { state = null; }
  if (!state || slotForCareer(careerIdOf(state)) !== slot) throw refusal('unreadable-copy', 'La copia online non è leggibile: la partita su questo dispositivo non è stata toccata. Dall’account puoi ripristinare una versione precedente.', 422);
  return state;
}
// commit: false leaves the link as it is, for who commits it (commitRevision) only once the game has really replaced the running one: a download that
// is refused (a newer version, a backup that failed) must not make this device believe it holds a revision it does not.
export async function downloadSave(slot, { commit = true } = {}) {
  const body = await call(`/api/saves/${encodeURIComponent(slot)}`);
  const state = await readCopy(slot, body);
  if (commit) commitRevision(slot, body.revision, state);
  return { state, revision: body.revision, updatedAt: body.updatedAt, name: body.name, meta: body.meta, progress: body.progress ?? null };
}
export async function deleteCloudSave(slot) {
  await call(`/api/saves/${encodeURIComponent(slot)}`, { method: 'DELETE' });
  const link = linkBySlot(slot);
  if (!link) return { deleted: true, unlinked: false };
  try { unlinkCareer(link.careerId); }
  catch (error) { throw Object.assign(new Error(`Il salvataggio online è stato eliminato, ma ${error.message.charAt(0).toLowerCase()}${error.message.slice(1)}`), { code: 'unlink-unsaved', deleted: true }); }
  return { deleted: true, unlinked: true };
}
// The blocks of 30/60 minutes of a career, confirmed to the Worker: { claims: [{ kind, n }] } → results [{ kind, n, status: 'first' | 'recorded' | 'short' | 'invalid' }].
export const accountCall = (path, options) => call(path, options);   // the modules loaded on demand (the Reward Center, the profile, the Pass) use the same session, retries and errors
export const claimRewardBlocks = body => call('/api/account/rewards/blocks', { method: 'POST', body });
// A one-off community reward (today «instagram»): the Worker gives it once for each account: { claimed: true } the first time, { claimed: false, already: true, mine } afterwards.
export const claimAdRewardOnServer = (id, careerId, device = null, platform = null, reward = null, extra = {}) => call('/api/account/rewards/ad', { method: 'POST', body: { id: String(id), ...extra, ...(careerId ? { careerId: String(careerId) } : {}), ...(device ? { device: String(device) } : {}), ...(platform ? { platform: String(platform) } : {}), ...(reward ? { reward: String(reward) } : {}) } });   // `platform` lets the Worker check the rewarded format of THAT platform
// The remote advertising configuration (public, no account) and the booking of a rewarded video of a device without an account: the Worker validates both (docs/appodeal.md).
export const fetchAdsConfig = () => call('/api/account/ads/config', { auth: false, timeout: 8000 });
export const claimAdRewardForDevice = (id, careerId, device, platform = null, reward = null) => call('/api/account/ads/reward', { method: 'POST', auth: false, body: { id: String(id), ...(careerId ? { careerId: String(careerId) } : {}), ...(device ? { device: String(device) } : {}), ...(platform ? { platform: String(platform) } : {}), ...(reward ? { reward: String(reward) } : {}) } });
export const claimCommunityReward = (reward, careerId, device = null, deposit = false) => call(`/api/account/rewards/community/${encodeURIComponent(reward)}`, { method: 'POST', body: { ...(deposit ? { deposit: true } : {}), ...(careerId ? { careerId: String(careerId) } : {}), ...(device ? { device: String(device) } : {}) } });
// In-app purchases (worker-billing.js). The Worker verifies every purchase with Google Play; the game only sends tokens and shows the answer.
export const billingOverview = () => call('/api/billing/entitlements');
export const billingVerify = (productId, purchaseToken, store = null, intent = null) => call('/api/billing/verify', { method: 'POST', timeout: 20000, body: { ...(intent ? { intent } : {}), ...(store === 'apple' ? { store, productId, signedTransaction: purchaseToken } : { productId, purchaseToken }) } });
export const billingRestore = purchases => call('/api/billing/restore', { method: 'POST', timeout: 30000, body: { purchases } });
export const billingReserve = (ledgerId, careerId) => call('/api/billing/credits/reserve', { method: 'POST', body: { ledgerId, careerId: String(careerId) } });
export const billingAck = (ledgerId, careerId, device = null) => call('/api/billing/credits/ack', { method: 'POST', body: { ledgerId, ...(careerId ? { careerId: String(careerId) } : {}), ...(device ? { device } : {}) } });

// ---------- Test Lab (the private TEST site only; the Worker decides: worker-testlab.js) ----------
// «allowed» is whatever the server says for THIS session; the production Worker answers {enabled:false}. Items (scenarios of a career, Director sequences) live in the KV of the TEST site.
/*<test>*/export async function labStatus() {
  try { const status = await call('/api/testlab/status', { timeout: 6000 }); return { enabled: status.enabled === true, allowed: status.allowed === true, reason: status.reason ?? null, user: status.user ?? null }; }
  catch { return { enabled: false, allowed: false, reason: 'unreachable', user: null }; }
}
export const labItems = async type => (await call(`/api/testlab/items?type=${encodeURIComponent(type)}`)).items ?? [];
export async function labPutItem(type, id, label, state) { const packed = await pack(state); await call(`/api/testlab/items/${encodeURIComponent(type)}/${encodeURIComponent(id)}`, { method: 'PUT', body: { label, data: JSON.stringify(packed) } }); return id; }
export async function labGetItem(type, id) { const item = await call(`/api/testlab/items/${encodeURIComponent(type)}/${encodeURIComponent(id)}`); return unpack(JSON.parse(item.data)); }
export const labDeleteItem = (type, id) => call(`/api/testlab/items/${encodeURIComponent(type)}/${encodeURIComponent(id)}`, { method: 'DELETE' });/*</test>*/
/*<public>
export async function labStatus() { return { enabled: false, allowed: false, reason: null, user: null }; }
export const labItems = async () => [];
export async function labPutItem() { throw new Error('Non disponibile.'); }
export async function labGetItem() { throw new Error('Non disponibile.'); }
export const labDeleteItem = async () => {};
</public>*/
