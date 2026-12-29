// The phone's side of the native push notifications (the Worker's side is worker-push.js). It exists only in the installed app (Capacitor, @capacitor/push-notifications): the website has no push.
//   · the permission of the system is asked ONLY when the player presses «Attiva le notifiche» in Impostazioni (after the page has explained the service); never at the first start.
//   · the token is the phone's address for a message: it goes to the Worker with the session of the account and is never shown, kept in a page, or written in a log.
//   · a message that arrives while the game is open is shown once, inside the game (the system shows nothing then); a tap on a notification opens the page of the event, also from a closed app.
//   · «dialogs inside the game» (toasts, weekly report, news popup) and «push on the phone» are two different things, and the settings say so.
import { accountApiBase, currentAccount, isNativeApp, onAccountEnd } from '../data/repositories/account-sync.js?v=20261228-2';

export const PUSH_CATEGORY_LIST = Object.freeze([
  { id: 'friend_request', label: 'Richieste di amicizia', hint: 'Qualcuno vuole aggiungerti agli amici.' },
  { id: 'challenge', label: 'Sfide e inviti', hint: 'Una sfida ricevuta, accettata o un giocatore entrato nella tua partita.' },
  { id: 'chat', label: 'Messaggi degli amici', hint: 'Un amico ti ha scritto. L’avviso non mostra il testo. Spento finché non lo accendi.' },
  { id: 'negotiation', label: 'Trattative', hint: 'Una proposta ricevuta o la risposta alla tua.' },
  { id: 'turn_confirmed', label: 'Turno confermato dall’avversario', hint: 'L’avversario ha già deciso: manca il tuo turno.' },
  { id: 'turn_resolved', label: 'Turno risolto', hint: 'La settimana della partita è stata chiusa.' },
  { id: 'deadline', label: 'Scadenze di una partita', hint: 'Mancano poche ore per confermare il tuo turno.' },
  { id: 'match_result', label: 'Risultati e fine partita', hint: 'La partita è finita e l’esito è disponibile.' },
  { id: 'game_news', label: 'Comunicazioni importanti del gioco', hint: 'Solo avvisi davvero pertinenti: mai promozioni.' }
]);
// The Android notification channels (the player can fine-tune each one in the system settings). Created when the notifications are switched on.
export const PUSH_CHANNELS = Object.freeze([
  { id: 'politicando_social', name: 'Amici e sfide', description: 'Richieste di amicizia, sfide e inviti.', importance: 4 },
  { id: 'politicando_turns', name: 'Turni e scadenze', description: 'Turno confermato, turno risolto e scadenze delle partite.', importance: 4 },
  { id: 'politicando_results', name: 'Risultati', description: 'Esito e fine delle partite.', importance: 3 },
  { id: 'politicando_news', name: 'Comunicazioni', description: 'Avvisi importanti del gioco.', importance: 3 }
]);
const DEVICE_KEY = 'politicando.push.device.v1';
const ROUTE_KEY = 'politicando.push.route.v1';
const SEEN_KEY = 'politicando.push.seen.v1';
const plugin = () => globalThis.Capacitor?.Plugins?.PushNotifications ?? null;
export const pushSupported = () => Boolean(isNativeApp() && plugin());
const platformOf = () => (globalThis.Capacitor?.getPlatform?.() === 'ios' || /iPhone|iPad|iPod/i.test(globalThis.navigator?.userAgent ?? '')) ? 'ios' : 'android';
// Firebase is optional on Android: a build without google-services.json must never call it (the native call closes the app). Asked to the app itself (PushConfigPlugin.java); no answer counts as «not configured».
let firebase = null;
async function pushConfigured() {
  if (platformOf() !== 'android') return true;
  try { firebase = (await globalThis.Capacitor?.Plugins?.PoliticandoPushConfig?.status())?.configured === true; } catch { firebase = false; }
  return firebase;
}
const unregisterNative = () => { if (platformOf() !== 'android' || firebase === true) return plugin()?.unregister?.(); return undefined; };
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
export function deviceId() {
  try { let id = globalThis.localStorage?.getItem(DEVICE_KEY); if (!id || !/^[A-Za-z0-9-]{8,64}$/.test(id)) { id = `dev-${randomId()}`; globalThis.localStorage?.setItem(DEVICE_KEY, id); } return id; } catch { return `dev-${randomId()}`; }
}

// ---- the page a notification leads to ----
// «multiplayer», «multiplayer:friends», «multiplayer:search», «multiplayer:match:<id>» (other values are ignored): the route waits in sessionStorage until the page that handles it is open and the player is signed in.
export function parseRoute(route) {
  const text = String(route ?? '');
  const match = /^multiplayer:match:([a-z0-9]{12,32})$/.exec(text);
  if (match) return { page: 'multiplayer', view: 'match', match: match[1] };
  const career = /^multiplayer:career:([A-Za-z0-9-]{8,40})$/.exec(text);
  if (career) return { page: 'multiplayer', view: 'career', room: career[1] };
  if (text === 'multiplayer:tournaments') return { page: 'multiplayer', view: 'tournaments' };
  if (text === 'multiplayer:search') return { page: 'multiplayer', view: 'search' };
  if (text === 'multiplayer:chat') return { page: 'multiplayer', view: 'chat' };
  if (text === 'multiplayer:friends') return { page: 'multiplayer', view: 'friends' };
  if (text === 'multiplayer') return { page: 'multiplayer', view: 'home' };
  if (text === 'impostazioni') return { page: 'impostazioni', view: null };
  return null;
}
const store = () => { try { return globalThis.sessionStorage; } catch { return null; } };
export const setPendingRoute = route => { if (parseRoute(route)) { try { store()?.setItem(ROUTE_KEY, String(route)); } catch { /* none */ } } };
export function takePendingRoute() {
  try { const route = store()?.getItem(ROUTE_KEY); if (route) store().removeItem(ROUTE_KEY); return parseRoute(route); } catch { return null; }
}
export const hasPendingRoute = () => { try { return Boolean(store()?.getItem(ROUTE_KEY)); } catch { return false; } };
// The same notification is never handled twice (a tap that the system reports again, a foreground message and the same one in the tray): the id is remembered for the session.
function firstTime(id) {
  if (!id) return true;
  try { const seen = JSON.parse(store()?.getItem(SEEN_KEY) ?? '[]'); if (seen.includes(id)) return false; store()?.setItem(SEEN_KEY, JSON.stringify([...seen, id].slice(-40))); } catch { /* the id cannot be remembered: show it */ }
  return true;
}

// ---- the Worker ----
async function api(method, path, body = null) {
  const base = accountApiBase(), account = currentAccount();
  if (!base) throw Object.assign(new Error('Le notifiche funzionano con l’account sul sito pubblicato.'), { code: 'offline' });
  if (!account) throw Object.assign(new Error('Accedi con il tuo account per attivare le notifiche.'), { code: 'login', status: 401 });
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`${base}/api/push${path}`, { method, signal: controller.signal, cache: 'no-store', headers: { 'content-type': 'application/json', authorization: `Bearer ${account.token}` }, body: body === null ? undefined : JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(data.error || `Servizio non raggiungibile (${response.status}).`), { status: response.status, code: data.code });
    return data;
  } catch (error) {
    if (error.name === 'AbortError') throw Object.assign(new Error('Il servizio non risponde: riprova tra poco.'), { code: 'timeout' });
    if (error instanceof TypeError) throw Object.assign(new Error('Connessione assente: riprova quando torna la rete.'), { code: 'offline' });
    throw error;
  } finally { clearTimeout(timer); }
}
export const pushServerStatus = () => fetch(`${accountApiBase() ?? ''}/api/push/status`, { cache: 'no-store' }).then(r => r.json()).catch(() => ({ enabled: false }));

// ---- state shown in Impostazioni ----
// permission: 'unsupported' (the website), 'prompt', 'granted', 'denied'. server: what the account has stored (null until it is read).
export async function pushState() {
  const supported = pushSupported();
  const out = { supported, permission: 'unsupported', signedIn: Boolean(currentAccount()), available: false, enabled: false, categories: {}, quiet: null, providers: null, devices: 0, thisDevice: false, error: '' };
  if (!supported) return out;
  if (!await pushConfigured()) return out;   // nothing to switch on in this build: the page says the service is not active yet
  try { const p = await plugin().checkPermissions(); out.permission = p.receive === 'granted' ? 'granted' : p.receive === 'denied' ? 'denied' : 'prompt'; } catch { out.permission = 'prompt'; }
  if (!out.signedIn) return out;
  try {
    const data = await api('GET', '/prefs');
    out.available = data.available === true; out.enabled = data.enabled === true; out.categories = data.categories ?? {}; out.quiet = data.quiet ?? null; out.providers = data.providers ?? null; out.devices = data.devices?.length ?? 0;
    out.thisDevice = Boolean(data.devices?.some(item => item.deviceId === deviceId()));
  } catch (error) { out.error = error.code === 'disabled' ? '' : error.message; out.available = error.code === 'disabled' ? false : out.available; }
  return out;
}

// ---- registration ----
let wired = false, lastToken = null;
async function sendToken(token) {
  if (!token || !currentAccount()) return;
  lastToken = token;
  await api('POST', '/register', { platform: platformOf(), token, deviceId: deviceId(), locale: String(globalThis.document?.documentElement?.lang || 'it').slice(0, 2), appVersion: globalThis.__politicandoBuild ?? null });
}
async function createChannels() {
  if (platformOf() !== 'android' || !plugin()?.createChannel) return;
  for (const channel of PUSH_CHANNELS) { try { await plugin().createChannel({ ...channel, visibility: 1, sound: 'default', vibration: true, lights: true, lightColor: '#C4A66A' }); } catch { /* the channel exists already */ } }
}
// hooks = { onForeground(notification), openRoute(route) } given by the app.
export async function wire(hooks = {}) {
  if (wired || !pushSupported()) return;
  wired = true;
  const p = plugin();
  await p.addListener('registration', result => { sendToken(result?.value).catch(() => {}); });
  await p.addListener('registrationError', () => { /* no token: the page says so the next time it is opened */ });
  // a message while the game is open: shown ONCE, in the game (the system draws nothing then)
  await p.addListener('pushNotificationReceived', notification => { if (firstTime(notification?.data?.id)) hooks.onForeground?.({ title: notification?.title ?? '', body: notification?.body ?? '', route: notification?.data?.route ?? null }); });
  // a tap (also from a closed app): the page of the event, or the sign-in first when the session has expired (the route waits)
  await p.addListener('pushNotificationActionPerformed', action => {
    const data = action?.notification?.data ?? {};
    if (!firstTime(`tap:${data.id ?? ''}`)) return;
    if (!parseRoute(data.route)) return;
    setPendingRoute(data.route);
    hooks.openRoute?.(data.route);
  });
}
// Called at every start of the installed app: it only wires the listeners, and — when the player already switched push on and the system allows it — refreshes the token (it can change). It never asks for a permission.
export async function initPush(hooks = {}) {
  if (!pushSupported()) return { state: 'unsupported' };
  const configured = await pushConfigured();
  await wire(hooks);
  onAccountEnd(() => { try { unregisterNative()?.catch?.(() => {}); } catch { /* none */ } lastToken = null; });
  if (!configured) return { state: 'unconfigured' };
  if (!currentAccount()) return { state: 'signed-out' };
  try {
    const p = await plugin().checkPermissions();
    if (p.receive !== 'granted') return { state: p.receive === 'denied' ? 'denied' : 'off' };
    const prefs = await api('GET', '/prefs');
    if (prefs.enabled) { await createChannels(); await plugin().register(); return { state: 'on' }; }
  } catch { /* offline or signed out: tried again at the next start */ }
  return { state: 'off' };
}
// The player pressed «Attiva le notifiche». Order: the account, the explanation (already on screen), then the system permission, the token, the preference.
export async function enablePush(hooks = {}) {
  if (!pushSupported()) throw Object.assign(new Error('Le notifiche push funzionano nell’app installata su Android e iPhone.'), { code: 'unsupported' });
  if (!currentAccount()) throw Object.assign(new Error('Accedi con il tuo account per attivare le notifiche.'), { code: 'login' });
  if (!await pushConfigured()) throw Object.assign(new Error('Le notifiche push funzionano nell’app installata su Android e iPhone.'), { code: 'unsupported' });
  await wire(hooks);
  let p = await plugin().checkPermissions();
  if (p.receive === 'denied') throw Object.assign(new Error('Le notifiche sono bloccate nelle impostazioni del telefono. Aprile da lì per consentirle, poi torna qui.'), { code: 'denied' });
  if (p.receive !== 'granted') p = await plugin().requestPermissions();
  if (p.receive !== 'granted') throw Object.assign(new Error(p.receive === 'denied' ? 'Hai negato il permesso: le notifiche restano spente. Puoi cambiarlo nelle impostazioni del telefono.' : 'Permesso non concesso: le notifiche restano spente.'), { code: 'denied' });
  await createChannels();
  await plugin().register();
  // the token arrives by the «registration» event; the preference is saved now (the server keeps the messages until a device is known)
  await api('PUT', '/prefs', { enabled: true });
  return pushState();
}
export async function disablePush() {
  await api('PUT', '/prefs', { enabled: false });
  try { await api('POST', '/unregister', { deviceId: deviceId() }); } catch { /* the preference is already off */ }
  await pushConfigured();
  try { await unregisterNative(); } catch { /* none */ }
  return pushState();
}
export async function setPushCategory(id, value) {
  if (!PUSH_CATEGORY_LIST.some(item => item.id === id)) throw new Error('Categoria sconosciuta.');
  await api('PUT', '/prefs', { categories: { [id]: Boolean(value) } });
  return pushState();
}
// The hours without notifications, in the time zone of this phone: what arrives in the meantime waits for the end. `null` turns them off.
export async function setPushQuiet(quiet) {
  await api('PUT', '/prefs', { quiet: quiet ? { from: Number(quiet.from), to: Number(quiet.to), zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Rome' } : null });
  return pushState();
}
export async function sendTestPush() {
  const data = await api('POST', '/test', {});
  return { delivered: data.delivered === true, configured: data.configured ?? null };
}
export const _testing = { firstTime, platformOf, get lastToken() { return lastToken; } };
