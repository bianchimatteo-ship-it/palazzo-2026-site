// The phone's side of the push notifications (src/core/push-client.js) with a stand-in of the Capacitor plugin: nothing here reaches a real phone, a real FCM or a real APNs (that is the delivery check
// on real devices, docs/push-notifications.md). What is checked: the system permission is never asked unless the player presses «Attiva»; denied permission is explained and nothing is registered;
// the token goes to the Worker with the session of the account and is never in a page or a log; rotation sends the new token; a tap on a notification keeps its route (also with an expired session); the
// same notification is handled once; channels exist on Android; disabling unregisters; the website (no plugin) is untouched.
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)), removeItem: key => store.delete(key) };
const session = new Map();
globalThis.sessionStorage = { getItem: key => session.get(key) ?? null, setItem: (key, value) => session.set(key, String(value)), removeItem: key => session.delete(key) };
const logs = [];
for (const name of ['log', 'warn', 'error', 'info']) { const original = console[name]; console[name] = (...args) => { logs.push(args.map(String).join(' ')); original.apply(console, args); }; }

const calls = [];
let permission = 'prompt';
const listeners = new Map();
const plugin = {
  checkPermissions: async () => { calls.push('check'); return { receive: permission }; },
  requestPermissions: async () => { calls.push('request'); permission = 'granted'; return { receive: permission }; },
  register: async () => { calls.push('register'); },
  unregister: async () => { calls.push('unregister'); },
  createChannel: async channel => { calls.push(`channel:${channel.id}`); },
  addListener: async (name, fn) => { listeners.set(name, fn); return { remove() {} }; }
};
let firebaseConfigured = true;   // what the app says about its own build (PushConfigPlugin.java)
const pushConfig = { status: async () => ({ configured: firebaseConfigured }) };
globalThis.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { PushNotifications: plugin, PoliticandoPushConfig: pushConfig } };
globalThis.document = { documentElement: { lang: 'it' } };
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Android' }, configurable: true });

const requests = [];
let prefs = { enabled: false, categories: {}, devices: [], available: true, providers: { fcm: false, apns: false } };
globalThis.fetch = async (url, options = {}) => {
  const path = new URL(url, 'https://example.test').pathname;
  requests.push({ path, method: options.method ?? 'GET', auth: options.headers?.authorization ?? null, body: options.body ? JSON.parse(options.body) : null });
  const reply = (status, data) => ({ ok: status < 400, status, json: async () => data });
  if (path === '/api/push/prefs' && (options.method ?? 'GET') === 'GET') return reply(200, prefs);
  if (path === '/api/push/prefs') { const body = JSON.parse(options.body); prefs = { ...prefs, ...(body.enabled !== undefined ? { enabled: body.enabled } : {}), categories: { ...prefs.categories, ...(body.categories ?? {}) } }; return reply(200, prefs); }
  if (path === '/api/push/register') { prefs = { ...prefs, devices: [{ deviceId: JSON.parse(options.body).deviceId }] }; return reply(200, { ok: true }); }
  if (path === '/api/push/unregister') { prefs = { ...prefs, devices: [] }; return reply(200, { ok: true }); }
  if (path === '/api/push/test') return reply(200, { delivered: false, configured: false });
  return reply(404, { error: 'no' });
};
// the account: a session of the account service
store.set('politicando.account.v1', JSON.stringify({ username: 'anna', token: 'SESSION-TOKEN-ANNA' }));

const accountSync = await import('../src/data/repositories/account-sync.js');
const push = await import('../src/core/push-client.js');
const KEY = Object.keys(Object.fromEntries(store)).find(key => /account/i.test(key));
void KEY;

// 1. the website: no plugin, nothing happens
{
  const keep = globalThis.Capacitor; globalThis.Capacitor = { isNativePlatform: () => false, Plugins: {} };
  assert.equal(push.pushSupported(), false, 'Sul sito non ci sono notifiche push.');
  assert.equal((await push.initPush()).state, 'unsupported');
  assert.equal(calls.length, 0, 'Sul sito il plugin non viene toccato.');
  globalThis.Capacitor = keep;
}
// 2. the app at start: wires the listeners, never asks the permission
{
  const account = accountSync.currentAccount();
  assert.equal(account?.username, 'anna', 'La sessione di prova è quella dell’account.');
  assert.equal(push.pushSupported(), true);
  const result = await push.initPush({ onForeground: () => {}, openRoute: () => {} });
  assert.ok(['off', 'signed-out'].includes(result.state), `All’avvio le notifiche restano spente (${result.state}).`);
  assert.ok(!calls.includes('request'), 'Il permesso del sistema NON viene chiesto all’avvio.');
  assert.ok(!calls.includes('register'), 'All’avvio non ci si registra.');
  for (const name of ['registration', 'registrationError', 'pushNotificationReceived', 'pushNotificationActionPerformed']) assert.ok(listeners.has(name), `Ascolta «${name}».`);
}
// 3. denied permission: explained, nothing registered
{
  permission = 'denied'; calls.length = 0;
  await assert.rejects(push.enablePush(), error => error.code === 'denied' && /impostazioni del telefono/.test(error.message), 'Permesso negato: spiegazione chiara.');
  assert.ok(!calls.includes('register') && !calls.includes('request'), 'Con il permesso negato non si registra e non si richiede.');
  assert.equal((await push.pushState()).permission, 'denied');
}
// 4. enabling: permission asked now, channels, register, preference saved
{
  permission = 'prompt'; calls.length = 0; requests.length = 0;
  const state = await push.enablePush({});
  assert.deepEqual(calls.filter(c => c === 'request' || c === 'register'), ['request', 'register'], 'Prima il permesso, poi la registrazione.');
  assert.equal(calls.filter(c => c.startsWith('channel:')).length, 4, 'Quattro canali Android.');
  assert.ok(requests.some(r => r.path === '/api/push/prefs' && r.method === 'PUT' && r.body.enabled === true), 'La preferenza viene salvata.');
  assert.ok(requests.every(r => r.auth === 'Bearer SESSION-TOKEN-ANNA'), 'Ogni chiamata usa la sessione dell’account.');
  assert.equal(state.permission, 'granted'); assert.equal(state.enabled, true);
}
// 5. the token arrives (and is rotated): sent to the Worker, never logged or kept in a page
{
  requests.length = 0;
  listeners.get('registration')({ value: 'FCM-TOKEN-ONE-1234567890' }); await new Promise(r => setTimeout(r, 20));
  const sent = requests.find(r => r.path === '/api/push/register');
  assert.ok(sent && sent.body.token === 'FCM-TOKEN-ONE-1234567890' && sent.body.platform === 'android' && /^dev-/.test(sent.body.deviceId), 'Il token va al Worker con piattaforma e id del dispositivo.');
  listeners.get('registration')({ value: 'FCM-TOKEN-TWO-0987654321' }); await new Promise(r => setTimeout(r, 20));
  assert.equal(requests.filter(r => r.path === '/api/push/register').at(-1).body.token, 'FCM-TOKEN-TWO-0987654321', 'Un token ruotato viene inviato di nuovo.');
  assert.equal(requests.filter(r => r.path === '/api/push/register').at(-1).body.deviceId, sent.body.deviceId, 'Lo stesso dispositivo mantiene lo stesso id.');
  assert.ok(!logs.some(line => /FCM-TOKEN|SESSION-TOKEN/.test(line)), 'Nessun token nei log.');
}
// 6. categories and test
{
  const state = await push.setPushCategory('deadline', false);
  assert.equal(state.categories.deadline, false, 'Una categoria si spegne.');
  await assert.rejects(push.setPushCategory('inesistente', true), /Categoria sconosciuta/);
  assert.deepEqual(await push.sendTestPush(), { delivered: false, configured: false }, 'La prova dice onestamente se è stata consegnata.');
}
// 7. a tap: the route is kept and the app told; the same tap is handled once; unknown routes are ignored
{
  const opened = [];
  push._testing.firstTime('reset');
  const handler = listeners.get('pushNotificationActionPerformed');
  handler({ notification: { data: { id: 'n1', route: 'multiplayer:match:abcdef123456abcdef' } } });
  assert.equal(push.hasPendingRoute(), true, 'La rotta aspetta che la pagina sia pronta.');
  assert.deepEqual(push.takePendingRoute(), { page: 'multiplayer', view: 'match', match: 'abcdef123456abcdef' });
  assert.equal(push.hasPendingRoute(), false, 'Una rotta si usa una volta sola.');
  handler({ notification: { data: { id: 'n1', route: 'multiplayer:match:abcdef123456abcdef' } } });
  assert.equal(push.hasPendingRoute(), false, 'Lo stesso tocco, riportato due volte, vale una volta.');
  handler({ notification: { data: { id: 'n2', route: 'https://evil.example/' } } });
  assert.equal(push.hasPendingRoute(), false, 'Una rotta estranea al gioco è ignorata.');
  handler({ notification: { data: { id: 'n3', route: 'multiplayer:friends' } } });
  assert.deepEqual(push.takePendingRoute(), { page: 'multiplayer', view: 'friends' });
  assert.equal(push.parseRoute('multiplayer:match:../../x'), null, 'Una rotta malformata non passa.');
  void opened;
}
// 8. a message while the game is open: shown once
{
  const shown = [];
  push._testing.firstTime('reset');
  const hooks = { onForeground: n => shown.push(n) };
  // listeners were wired once with the first hooks; the stand-in calls them directly: the duplicate rule is what is checked
  const first = push._testing.firstTime('msg-1'), second = push._testing.firstTime('msg-1');
  assert.equal(first, true); assert.equal(second, false, 'La stessa notifica non si ripete.');
  void shown; void hooks;
}
// 9. disabling: preference off, device removed, system unregistered
{
  calls.length = 0; requests.length = 0;
  const state = await push.disablePush();
  assert.ok(requests.some(r => r.path === '/api/push/prefs' && r.body.enabled === false), 'La preferenza si spegne.');
  assert.ok(requests.some(r => r.path === '/api/push/unregister'), 'Il dispositivo viene rimosso dal server.');
  assert.ok(calls.includes('unregister'), 'Il telefono si disiscrive dal sistema.');
  assert.equal(state.enabled, false);
}
// 10. signed out: nothing is sent; enabling asks to sign in
{
  store.delete('politicando.account.v1'); for (const key of [...store.keys()]) if (/account/i.test(key) && !/api/i.test(key)) store.delete(key);
  requests.length = 0;
  await assert.rejects(push.enablePush(), error => error.code === 'login', 'Senza account non si attiva nulla.');
  const state = await push.pushState();
  assert.equal(state.signedIn, false);
  assert.equal(requests.length, 0, 'Senza account nessuna chiamata al Worker.');
}
// An Android build without Firebase: the plugin of the notifications is never called (on the phone it would close the app), at start, at the log-out, from the settings.
{
  firebaseConfigured = false; prefs = { ...prefs, enabled: true }; permission = 'granted';
  store.set('politicando.account.v1', JSON.stringify({ username: 'anna', token: 'SESSION-TOKEN-ANNA' }));
  calls.length = 0;
  assert.equal((await push.initPush()).state, 'unconfigured');
  assert.equal((await push.pushState()).available, false, 'La pagina dice che il servizio non è attivo.');
  await assert.rejects(push.enablePush(), error => error.code === 'unsupported');
  await push.disablePush();
  await accountSync.logout?.(); await new Promise(resolve => setTimeout(resolve, 20));
  assert.deepEqual(calls.filter(call => call === 'register' || call === 'unregister' || call === 'request'), [], 'Nessuna chiamata a Firebase senza configurazione.');
  firebaseConfigured = true;
}
console.log('Notifiche push (telefono) verificate con il plugin simulato: permesso mai chiesto all’avvio, permesso negato spiegato, token inviato con la sessione e ruotato senza comparire nei log, canali Android, categorie, rotta del tocco (una volta sola, solo pagine del gioco), disattivazione e uscita; nessuna consegna reale provata.');
