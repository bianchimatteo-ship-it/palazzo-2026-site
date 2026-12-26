// Notifiche push native, lato server (worker-push.js su una D1 di prova): registrazione dei dispositivi, rotazione del token, account diversi sullo stesso telefono, logout, disattivazione,
// categorie, token mai restituiti né scritti nei log, coda con idempotenza e retry, token non validi eliminati, firme dei due provider verificate con le chiavi pubbliche (FCM RS256 / APNs ES256),
// forma dei messaggi (canale, icona, colore oro, percorso), eventi del multiplayer trasformati in notifiche senza replicare la storia, pulizia alla cancellazione dell'account.
// I provider sono simulati (nessuna rete, nessuna credenziale vera): la CONSEGNA REALE su telefono non è provata da questo test (vedi docs/push-notifications.md).
import { createHarness, samplePlayer, sampleConfig } from './lib/mp-harness.mjs';
import { handlePush, pushSweep, deliverPending, forgetSession, purgeUserPush, cleanupPush, buildMessage, redact, resetPushSchemaCache, PUSH_CATEGORIES, CATEGORY_IDS } from '../worker-push.js';
let count = 0; const failures = [];
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };
const quiet = process.emitWarning; process.emitWarning = () => {};

// ---- keys made on the spot: nothing real ----
const toPem = (der, label) => `-----BEGIN ${label}-----\n${Buffer.from(der).toString('base64').match(/.{1,64}/g).join('\n')}\n-----END ${label}-----\n`;
const rsa = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const ec = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const rsaPem = toPem(await crypto.subtle.exportKey('pkcs8', rsa.privateKey), 'PRIVATE KEY');
const ecPem = toPem(await crypto.subtle.exportKey('pkcs8', ec.privateKey), 'PRIVATE KEY');
const b64uToBuf = text => Buffer.from(text.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
const decodeJwt = jwt => { const [h, c, s] = jwt.split('.'); return { header: JSON.parse(b64uToBuf(h)), claims: JSON.parse(b64uToBuf(c)), signature: b64uToBuf(s), input: `${h}.${c}` }; };

const h = createHarness();
h.addUsers('anna', 'bruno', 'carla');
Object.assign(h.env, { PUSH_ENABLED: '1', FCM_SERVICE_ACCOUNT_JSON: JSON.stringify({ project_id: 'demo-project', client_email: 'svc@demo-project.iam.gserviceaccount.com', private_key: rsaPem }), APNS_KEY_P8: ecPem, APNS_KEY_ID: 'KEY1234567', APNS_TEAM_ID: 'TEAM123456', APNS_TOPIC: 'it.politicando2026.app', APNS_ENV: 'production' });
h.db.exec('CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL)');
const clock = () => new Date(h.now());
const sessions = new Map();
const accountOf = async (_db, request) => { const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''); if (!token) return null; const user = token.split('#')[0]; return { id: `u-${user}`, username: user, tokenHash: `sess-${token}` }; };
const json = (request, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
// provider mock: records what is sent; `mode` decides the answer
const sent = []; let fcmMode = 'ok', apnsMode = 'ok', oauthCalls = 0;
const fetchImpl = async (url, init = {}) => {
  const link = String(url);
  if (link.startsWith('https://oauth2.googleapis.com/token')) { oauthCalls++; const assertion = decodeURIComponent(String(init.body).split('assertion=')[1]); const jwt = decodeJwt(assertion); const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', rsa.publicKey, jwt.signature, new TextEncoder().encode(jwt.input)); sent.push({ kind: 'oauth', jwt, valid }); return new Response(JSON.stringify({ access_token: `at-${oauthCalls}`, expires_in: 3600 }), { status: 200 }); }
  if (link.startsWith('https://fcm.googleapis.com/v1/projects/')) {
    const body = JSON.parse(init.body); sent.push({ kind: 'fcm', url: link, auth: init.headers.authorization, body });
    if (fcmMode === 'unregistered') return new Response(JSON.stringify({ error: { code: 404, status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } }), { status: 404 });
    if (fcmMode === 'down') return new Response(JSON.stringify({ error: { code: 503, status: 'UNAVAILABLE' } }), { status: 503 });
    return new Response(JSON.stringify({ name: 'projects/demo/messages/1' }), { status: 200 });
  }
  if (link.includes('push.apple.com/3/device/')) {
    const jwt = decodeJwt(String(init.headers.authorization).replace(/^bearer /, '')); const valid = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, ec.publicKey, jwt.signature, new TextEncoder().encode(jwt.input));
    sent.push({ kind: 'apns', url: link, headers: init.headers, body: JSON.parse(init.body), jwt, valid });
    if (apnsMode === 'bad-token') return new Response(JSON.stringify({ reason: 'BadDeviceToken' }), { status: 400 });
    if (apnsMode === 'gone') return new Response(JSON.stringify({ reason: 'Unregistered' }), { status: 410 });
    return new Response('', { status: 200 });
  }
  return new Response('?', { status: 404 });
};
const call = async (user, method, path, body, { session = user } = {}) => {
  const url = new URL(`https://test.local${path}`);
  const request = new Request(url, { method, headers: { ...(user ? { authorization: `Bearer ${session}` } : {}), 'content-type': 'application/json' }, body: body === undefined || method === 'GET' ? undefined : JSON.stringify(body) });
  const response = await handlePush(request, h.env, url, { json, accountOf, ensureSchema: async () => {}, clock, fetchImpl });
  const text = await response.text(); let data = null; try { data = JSON.parse(text); } catch { /* none */ }
  return { status: response.status, data, text };
};
const FCM1 = 'f'.repeat(30) + ':APA91bExampleTokenAndroidOne_1234567890abcdef', FCM2 = 'g'.repeat(30) + ':APA91bExampleTokenAndroidTwo_1234567890abcdef';
const APNS1 = 'a1'.repeat(32), APNS2 = 'b2'.repeat(32);
const row = (sql, ...a) => h.db.sqlite.prepare(sql).get(...a);
const rows = (sql, ...a) => h.db.sqlite.prepare(sql).all(...a);

// ---- status, login, validation ----
{ const st = await call(null, 'GET', '/api/push/status'); is(st.status === 200 && st.data.enabled === true && st.data.providers.android && st.data.providers.ios && st.data.categories.length === 9, 'stato pubblico: attivo, provider configurati, 9 categorie');
  is(!/token|private|KEY|svc@/i.test(st.text.replace(/categories/g, '')), 'lo stato pubblico non rivela né chiavi né account di servizio');
  is((await call(null, 'GET', '/api/push/prefs')).status === 401, 'senza accesso: 401');
  const off = createHarness({ enabled: true }); const r = await handlePush(new Request('https://t.local/api/push/prefs', { headers: { authorization: 'Bearer anna' } }), { ACCOUNTS: off.db }, new URL('https://t.local/api/push/prefs'), { json, accountOf, ensureSchema: async () => {} });
  is(r.status === 404, 'con PUSH_ENABLED spento tutto risponde 404 («non attive»)');
  const noKey = await call('anna', 'POST', '/api/push/register', { platform: 'android', token: 'x', deviceId: 'dev-anna-0001' }); is(noKey.status === 422 && noKey.data.code === 'token', 'token troppo corto: rifiutato');
  const badPlat = await call('anna', 'POST', '/api/push/register', { platform: 'web', token: FCM1, deviceId: 'dev-anna-0001' }); is(badPlat.status === 422 && badPlat.data.code === 'platform', 'piattaforma sconosciuta: rifiutata');
  const badDev = await call('anna', 'POST', '/api/push/register', { platform: 'android', token: FCM1, deviceId: '../x' }); is(badDev.status === 422 && badDev.data.code === 'device', 'identificativo del dispositivo non valido: rifiutato');
  const badIos = await call('anna', 'POST', '/api/push/register', { platform: 'ios', token: 'not-hex-token'.repeat(8), deviceId: 'dev-anna-0001' }); is(badIos.status === 422, 'token iOS non esadecimale: rifiutato'); }

// ---- registration, rotation, many devices, switching account ----
{ const r = await call('anna', 'POST', '/api/push/register', { platform: 'android', token: FCM1, deviceId: 'dev-anna-0001', locale: 'it', appVersion: '1.0.19' });
  is(r.status === 201 && r.data.devices.length === 1 && r.data.devices[0].platform === 'android', 'registrazione Android');
  is(!r.text.includes(FCM1) && !/token/i.test(r.text), 'la risposta non contiene mai il token');
  const prefs = await call('anna', 'GET', '/api/push/prefs'); is(prefs.data.enabled === false && CATEGORY_IDS.every(id => prefs.data.categories[id] === (id !== 'chat')) && !prefs.text.includes(FCM1), 'dopo la registrazione le notifiche restano spente finché il giocatore non le attiva; token non esposto');
  const again = await call('anna', 'POST', '/api/push/register', { platform: 'android', token: FCM1, deviceId: 'dev-anna-0001', locale: 'it' }); is(again.data.devices.length === 1 && rows('SELECT * FROM push_devices').length === 1, 'stessa registrazione ripetuta: un solo dispositivo');
  const rot = await call('anna', 'POST', '/api/push/register', { platform: 'android', token: FCM2, deviceId: 'dev-anna-0001', locale: 'it' }); is(rot.data.devices.length === 1 && rows('SELECT token FROM push_devices')[0].token === FCM2, 'rotazione: il nuovo token sostituisce il vecchio');
  const ios = await call('anna', 'POST', '/api/push/register', { platform: 'ios', token: APNS1, deviceId: 'dev-anna-ios1' }); is(ios.data.devices.length === 2, 'più dispositivi per lo stesso account (Android e iOS)');
  for (let i = 0; i < 9; i++) await call('anna', 'POST', '/api/push/register', { platform: 'android', token: `${String(i).repeat(30)}:APA91bToken${i}_1234567890abcdefghij`, deviceId: `dev-extra-${i}00000` });
  is(rows('SELECT * FROM push_devices WHERE user_id = ?', 'u-anna').length <= 8, 'al massimo 8 dispositivi per account (i più vecchi escono)');
  // a token that moves to another account (the phone passes hands): it follows the account that is signed in
  await call('bruno', 'POST', '/api/push/register', { platform: 'android', token: FCM2, deviceId: 'dev-bruno-001' });
  is(rows('SELECT user_id FROM push_devices WHERE token_hash = ?', rows('SELECT token_hash FROM push_devices WHERE device_id = ?', 'dev-bruno-001')[0].token_hash).length === 1 && rows('SELECT * FROM push_devices WHERE device_id = ?', 'dev-anna-0001').length === 0, 'account diversi sullo stesso telefono: il token passa a chi è collegato adesso, mai due proprietari');
  await call('anna', 'POST', '/api/push/register', { platform: 'android', token: FCM1, deviceId: 'dev-anna-0001' }); }

// ---- preferences, categories, switching off ----
{ const on = await call('anna', 'PUT', '/api/push/prefs', { enabled: true, categories: { deadline: false, nonsense: true, challenge: 'yes' } });
  is(on.data.enabled === true && on.data.categories.deadline === false && on.data.categories.challenge === true && !('nonsense' in on.data.categories), 'si attivano le notifiche e si spegne una categoria; categorie sconosciute o non booleane ignorate');
  const early = await pushSweep(h.env, h.db, { clock }); is(early.queued === 0 && early.reason === 'multiplayer-not-ready', 'prima che il multiplayer sia stato usato non c’è nulla da notificare (nessun errore)');
  await h.call('anna', 'GET', '/api/mp/friends');   // the multiplayer tables are created on first use
  const q = await pushSweep(h.env, h.db, { clock }); is(q.queued === 0, 'nessuna notifica dal passato: il primo controllo imposta solo i cursori');
  const r = await call('carla', 'PUT', '/api/push/prefs', { enabled: true }); is(r.data.enabled === true && r.data.devices.length === 0, 'carla attiva ma non ha telefoni: nessun dispositivo'); }

// ---- events of the multiplayer → notifications ----
const cfg = sampleConfig({ weeks: 6 });
await h.call('bruno', 'POST', '/api/mp/friends/request', { username: 'anna' });
await pushSweep(h.env, h.db, { clock });
{ const out = rows('SELECT * FROM push_outbox'); is(out.length === 1 && out[0].user_id === 'u-anna' && out[0].category === 'friend_request' && out[0].status === 'pending', 'richiesta di amicizia ricevuta: una notifica in coda per anna');
  await pushSweep(h.env, h.db, { clock }); await pushSweep(h.env, h.db, { clock }); is(rows('SELECT * FROM push_outbox').length === 1, 'controlli ripetuti: nessun duplicato (chiave di deduplicazione)');
  fcmMode = 'ok'; apnsMode = 'ok'; sent.length = 0;
  const d = await deliverPending(h.env, h.db, { clock, fetchImpl }); const fcm = sent.filter(s => s.kind === 'fcm'), apns = sent.filter(s => s.kind === 'apns');
  is(d.sent === 1 && fcm.length >= 1 && apns.length === 1, 'consegna a tutti i dispositivi dell’account (FCM e APNs)');
  const oauth = sent.find(s => s.kind === 'oauth'); is(oauth?.valid === true && oauth.jwt.header.alg === 'RS256' && oauth.jwt.claims.iss === 'svc@demo-project.iam.gserviceaccount.com' && oauth.jwt.claims.scope.includes('firebase.messaging') && oauth.jwt.claims.exp - oauth.jwt.claims.iat <= 3600, 'assertion OAuth di FCM: firma RS256 valida, ambito firebase.messaging, scadenza ≤ 1 ora');
  const m = fcm[0].body.message; is(m.notification.title === 'Richiesta di amicizia' && /bruno/.test(m.notification.body) && m.android.notification.channel_id === 'politicando_social' && m.android.notification.icon === 'ic_stat_politicando' && m.android.notification.color === '#C4A66A' && m.data.route === 'multiplayer:friends' && m.data.category === 'friend_request', 'messaggio Android: titolo breve, canale, icona monocromatica, oro originale, percorso');
  is(m.android.collapse_key && m.android.priority === 'HIGH' && fcm[0].auth === 'Bearer at-1' && fcm[0].url.includes('/projects/demo-project/'), 'collapse_key, priorità alta, token OAuth e progetto corretti');
  const a = apns[0]; is(a.valid === true && a.jwt.header.alg === 'ES256' && a.jwt.header.kid === 'KEY1234567' && a.jwt.claims.iss === 'TEAM123456' && a.headers['apns-topic'] === 'it.politicando2026.app' && a.headers['apns-push-type'] === 'alert' && a.url.startsWith('https://api.push.apple.com/3/device/'), 'APNs: firma ES256 valida, kid, team, topic = id dell’app iOS, ambiente di produzione');
  is(a.body.aps.alert.title === 'Richiesta di amicizia' && a.body.route === 'multiplayer:friends' && a.body.aps.sound === 'default' && a.headers['apns-collapse-id'], 'messaggio iOS: alert, percorso, suono, collapse id (presentazione nativa)');
  is(rows('SELECT status FROM push_outbox')[0].status === 'sent', 'la notifica è segnata come inviata');
  sent.length = 0; await deliverPending(h.env, h.db, { clock, fetchImpl }); is(sent.length === 0, 'una notifica già inviata non viene rimandata'); }

// challenge, start, turn confirmed, resolved, deadline, result
const plan = () => ({ activities: [{ id: 'cittadini' }, { id: 'ascolto' }, { id: 'intervista' }] });
{ await call('bruno', 'PUT', '/api/push/prefs', { enabled: true });
  await h.call('anna', 'POST', '/api/mp/friends/respond', { username: 'bruno', accept: true });
  await h.call('bruno', 'POST', '/api/mp/friends/respond', { username: 'anna', accept: true });   // (the request of carla/bruno earlier is separate: here anna and bruno are friends already)
  const c = await h.call('bruno', 'POST', '/api/mp/challenges', { username: 'anna', config: cfg, player: samplePlayer('Partito Bruno') });
  await pushSweep(h.env, h.db, { clock });
  is(rows("SELECT * FROM push_outbox WHERE dedupe_key = ?", `ch:${c.data.challengeId}`).length === 1 && rows("SELECT user_id FROM push_outbox WHERE dedupe_key = ?", `ch:${c.data.challengeId}`)[0].user_id === 'u-anna', 'sfida ricevuta: una notifica ad anna (e solo a lei)');
  await h.call('anna', 'POST', `/api/mp/challenges/${c.data.challengeId}/respond`, { accept: true, player: samplePlayer('Partito Anna') });
  await pushSweep(h.env, h.db, { clock });
  is(rows("SELECT user_id FROM push_outbox WHERE dedupe_key = ?", `cha:${c.data.challengeId}`).map(r => r.user_id).join() === 'u-bruno', 'sfida accettata: notifica a bruno che l’aveva inviata');
  const id = c.data.id;
  await h.call('anna', 'POST', `/api/mp/matches/${id}/confirm-start`, {}); await h.call('bruno', 'POST', `/api/mp/matches/${id}/confirm-start`, {});
  await pushSweep(h.env, h.db, { clock });
  is(rows("SELECT user_id FROM push_outbox WHERE dedupe_key LIKE ?", `st:${id}:%`).length === 2, 'partita iniziata: una notifica a ciascun giocatore umano');
  // the opponent confirmed
  await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: plan() }); await pushSweep(h.env, h.db, { clock });
  is(rows("SELECT user_id, category FROM push_outbox WHERE dedupe_key LIKE ?", `tc:${id}:%`).map(r => `${r.user_id}/${r.category}`).join() === 'u-bruno/turn_confirmed', 'turno confermato da anna: notifica a bruno (non ad anna)');
  // a deadline approaching (anna confirmed, bruno did not) — bruno only
  h.advanceHours(19); await pushSweep(h.env, h.db, { clock });
  is(rows("SELECT user_id FROM push_outbox WHERE dedupe_key LIKE ?", `dl:${id}:%`).map(r => r.user_id).join() === 'u-bruno', 'scadenza vicina: avvisato solo chi non ha ancora confermato');
  await pushSweep(h.env, h.db, { clock }); is(rows("SELECT * FROM push_outbox WHERE dedupe_key LIKE ?", `dl:${id}:%`).length === 1, 'l’avviso di scadenza non si ripete');
  // both in: the week is resolved
  await h.call('bruno', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: plan() }); await pushSweep(h.env, h.db, { clock });
  is(rows("SELECT user_id FROM push_outbox WHERE dedupe_key LIKE ?", `rs:${id}:1:%`).length === 2, 'settimana risolta: notifica a entrambi i giocatori');
  // play to the end: one result notice each, and no «resolved» notice for the last week
  for (let w = 2; w <= 8; w++) { const m = row('SELECT status, week FROM mp_matches WHERE id = ?', id); if (m.status !== 'running') break; await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: m.week, decisions: plan() }); await h.call('bruno', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: m.week, decisions: plan() }); await pushSweep(h.env, h.db, { clock }); }
  is(row('SELECT status FROM mp_matches WHERE id = ?', id).status === 'finished', 'la partita arriva alla fine');
  const ends = rows("SELECT user_id, category FROM push_outbox WHERE dedupe_key LIKE ?", `end:${id}:%`); is(ends.length === 2 && ends.every(r => r.category === 'match_result'), 'fine partita: una notifica di risultato a ciascun giocatore');
  const last = row('SELECT week FROM mp_matches WHERE id = ?', id).week; is(rows("SELECT * FROM push_outbox WHERE dedupe_key LIKE ?", `rs:${id}:${last}:%`).length === 0, 'nessun «settimana risolta» per l’ultima settimana (c’è già il risultato)');
  is(rows("SELECT * FROM push_outbox WHERE user_id = 'u-anna' AND category = 'deadline'").length === 0, 'categoria «scadenze» spenta da anna: nessuna notifica di quel tipo'); }

// ---- delivery errors: invalid token removed, retry with delay, dead after 5 attempts ----
{ const before = rows('SELECT * FROM push_devices WHERE user_id = ?', 'u-anna').length;
  await h.call('carla', 'POST', '/api/mp/friends/request', { username: 'anna' }); await pushSweep(h.env, h.db, { clock });
  fcmMode = 'unregistered'; apnsMode = 'gone'; await deliverPending(h.env, h.db, { clock, fetchImpl });
  is(rows('SELECT * FROM push_devices WHERE user_id = ?', 'u-anna').length === 0 && before > 0, 'token non valido (UNREGISTERED / 410): tutti i dispositivi morti vengono eliminati subito');
  is(rows("SELECT status FROM push_outbox WHERE dedupe_key LIKE 'fr:u-carla%'")[0].status === 'skipped', 'senza dispositivi validi la notifica è chiusa (skipped), non ritentata all’infinito'); }
{ await call('bruno', 'POST', '/api/push/register', { platform: 'android', token: FCM2, deviceId: 'dev-bruno-001' }); await call('bruno', 'PUT', '/api/push/prefs', { enabled: true });
  await h.call('carla', 'POST', '/api/mp/friends/request', { username: 'bruno' }); await pushSweep(h.env, h.db, { clock });
  fcmMode = 'down'; sent.length = 0;
  const first = await deliverPending(h.env, h.db, { clock, fetchImpl }); is(first.retried === 1 && rows("SELECT attempts, status FROM push_outbox WHERE dedupe_key LIKE 'fr:u-carla:u-bruno%'")[0].attempts === 1, 'provider non disponibile (503): la notifica resta in coda con un tentativo');
  const early = await deliverPending(h.env, h.db, { clock, fetchImpl }); is(early.sent + early.retried === 0, 'nessun nuovo tentativo prima del ritardo');
  let r = null; for (let i = 0; i < 5; i++) { h.advanceHours(1); r = await deliverPending(h.env, h.db, { clock, fetchImpl }); }
  is(rows("SELECT status FROM push_outbox WHERE dedupe_key LIKE 'fr:u-carla:u-bruno%'")[0].status === 'dead' && !/ey[A-Za-z0-9_-]{20,}/.test(rows("SELECT last_error FROM push_outbox WHERE dedupe_key LIKE 'fr:u-carla:u-bruno%'")[0].last_error ?? ''), 'dopo 5 tentativi la notifica è «dead» e l’errore registrato non contiene token');
  fcmMode = 'ok'; }

// ---- switching off, categories, logout, rotation of session ----
{ await call('anna', 'POST', '/api/push/register', { platform: 'android', token: FCM1, deviceId: 'dev-anna-0001' }, { session: 'anna#s1' });
  await call('anna', 'PUT', '/api/push/prefs', { enabled: false });
  await h.call('carla', 'POST', '/api/mp/friends/request', { username: 'anna' });   // already pending → no new event; use a new pair below
  const off = await pushNotify2('u-anna', 'friend_request', 'off-test-1'); is(off.queued === false && off.reason === 'off', 'notifiche disattivate: nessuna notifica viene accodata');
  await call('anna', 'PUT', '/api/push/prefs', { enabled: true, categories: { friend_request: false } });
  const cat = await pushNotify2('u-anna', 'friend_request', 'off-test-2'); is(cat.queued === false && cat.reason === 'off', 'categoria disattivata: non accodata');
  const other = await pushNotify2('u-anna', 'challenge', 'on-test-1'); is(other.queued === true, 'un’altra categoria resta attiva');
  // queued while on, then switched off before sending: it is dropped, not sent
  await call('anna', 'PUT', '/api/push/prefs', { categories: { friend_request: true, challenge: true } });
  await pushNotify2('u-anna', 'challenge', 'on-test-2'); await call('anna', 'PUT', '/api/push/prefs', { enabled: false });
  sent.length = 0; await deliverPending(h.env, h.db, { clock, fetchImpl }); is(sent.filter(s => s.kind !== 'oauth').length === 0 && rows("SELECT status FROM push_outbox WHERE dedupe_key = 'on-test-2'")[0].status === 'skipped', 'disattivate dopo l’accodamento: la notifica non parte');
  await call('anna', 'PUT', '/api/push/prefs', { enabled: true });
  // logout: unregister by session
  const un = await call('anna', 'POST', '/api/push/unregister', {}, { session: 'anna#s1' }); is(un.data.devices.length === 0, 'disconnessione: i dispositivi aperti con quella sessione vengono rimossi');
  await call('anna', 'POST', '/api/push/register', { platform: 'android', token: FCM1, deviceId: 'dev-anna-0001' }, { session: 'anna#s2' });
  h.db.sqlite.prepare('INSERT INTO sessions (token_hash, user_id) VALUES (?, ?)').run('sess-anna#s2', 'u-anna');
  await forgetSession(h.db, 'sess-anna#s2'); is(rows('SELECT * FROM push_devices WHERE user_id = ?', 'u-anna').length === 0, 'logout lato account: forgetSession toglie il telefono');
  await call('anna', 'POST', '/api/push/register', { platform: 'android', token: FCM1, deviceId: 'dev-anna-0001' }, { session: 'anna#gone' });
  await cleanupPush(h.db, { clock }); is(rows('SELECT * FROM push_devices WHERE user_id = ?', 'u-anna').length === 0, 'pulizia giornaliera: un telefono la cui sessione è scaduta non resta');
  await call('bruno', 'POST', '/api/push/register', { platform: 'android', token: FCM2, deviceId: 'dev-bruno-001' }); await call('anna', 'POST', '/api/push/register', { platform: 'android', token: FCM1, deviceId: 'dev-anna-0001' });
  const un2 = await call('bruno', 'POST', '/api/push/unregister', { deviceId: 'dev-anna-0001' }); is(un2.status === 200 && rows('SELECT * FROM push_devices WHERE device_id = ?', 'dev-bruno-001').length === 1 && rows('SELECT * FROM push_devices WHERE device_id = ?', 'dev-anna-0001').length === 1, 'un altro account non può rimuovere il dispositivo di anna né togliere i propri per errore'); }

// ---- test notification, rate limit ----
{ await call('anna', 'POST', '/api/push/register', { platform: 'ios', token: APNS2, deviceId: 'dev-anna-ios2' }, { session: 'anna#s3' }); await call('anna', 'PUT', '/api/push/prefs', { enabled: true });
  apnsMode = 'ok'; sent.length = 0; const t = await call('anna', 'POST', '/api/push/test', {});
  is(t.status === 200 && t.data.delivered === true && sent.some(s => s.kind === 'apns' && s.body.aps.alert.title === 'Notifica di prova'), 'notifica di prova: consegnata al telefono dell’account');
  for (let i = 0; i < 2; i++) await call('anna', 'POST', '/api/push/test', {}); const limited = await call('anna', 'POST', '/api/push/test', {}); is(limited.status === 429, 'la notifica di prova ha un limite orario (429)');
  const lone = await call('carla', 'POST', '/api/push/test', {}); is(lone.status === 409 && lone.data.code === 'no-device', 'senza telefoni registrati la prova dice perché non parte'); }

// ---- provider not configured ----
{ resetPushSchemaCache(); const hh = createHarness(); hh.addUsers('zoe'); const env = { ...hh.env, PUSH_ENABLED: '1' };
  const call2 = async (m, p, b) => { const url = new URL(`https://t.local${p}`); const res = await handlePush(new Request(url, { method: m, headers: { authorization: 'Bearer zoe#1', 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }), env, url, { json, accountOf, ensureSchema: async () => {}, clock: () => new Date(hh.now()), fetchImpl }); return { status: res.status, data: await res.json() }; };
  const st = await call2('GET', '/api/push/status'); is(st.data.providers.android === false && st.data.providers.ios === false, 'senza segreti i provider risultano non configurati');
  await call2('POST', '/api/push/register', { platform: 'android', token: FCM1, deviceId: 'dev-zoe-00001' }); await call2('PUT', '/api/push/prefs', { enabled: true });
  const t = await call2('POST', '/api/push/test', {}); is(t.status === 200 && t.data.delivered === false && t.data.configured.android === false, 'senza FCM/APNs la prova non finge: delivered=false'); }

// ---- tokens never in logs / errors ----
{ const logs = []; const spy = console.log; const spyErr = console.error; const spyWarn = console.warn; console.log = console.error = console.warn = (...a) => logs.push(a.join(' '));
  fcmMode = 'down'; await call('anna', 'POST', '/api/push/register', { platform: 'android', token: FCM1, deviceId: 'dev-anna-0001' }); await pushNotify2('u-anna', 'challenge', 'log-test'); await deliverPending(h.env, h.db, { clock, fetchImpl });
  console.log = spy; console.error = spyErr; console.warn = spyWarn; fcmMode = 'ok';
  is(!logs.some(line => line.includes(FCM1) || line.includes(APNS1)), 'nessun token compare nei log');
  is(!rows('SELECT last_error FROM push_outbox').some(r => (r.last_error ?? '').includes(FCM1)), 'nessun token nel campo degli errori');
  is(redact(`bad token ${FCM1} and ${'-----BEGIN '}PRIVATE KEY-----\nabc\n${'-----END '}PRIVATE KEY-----`) === 'bad token [token] and [key]', 'redact() nasconde token e chiavi'); }

// ---- account deletion ----
{ await purgeUserPush(h.db, 'u-anna'); is(rows("SELECT * FROM push_devices WHERE user_id = 'u-anna'").length + rows("SELECT * FROM push_prefs WHERE user_id = 'u-anna'").length + rows("SELECT * FROM push_outbox WHERE user_id = 'u-anna'").length === 0, 'cancellazione account: dispositivi, preferenze e notifiche in coda eliminati');
  const empty = createHarness(); await purgeUserPush(empty.db, 'u-nobody'); is(true, 'purgeUserPush non fallisce se le tabelle non esistono ancora'); }

// ---- message shape, every category ----
{ is(CATEGORY_IDS.every(id => PUSH_CATEGORIES[id].channel.startsWith('politicando_') && PUSH_CATEGORIES[id].label.length === 2), 'ogni categoria ha un canale Android organizzato e un’etichetta italiana e inglese');
  const m = buildMessage({ platform: 'android', token: FCM1, category: 'match_result', title: 'T', body: 'B', route: 'multiplayer:match:abc', collapse: 'x'.repeat(100), priority: 'normal' }); is(m.message.android.priority === 'NORMAL' && m.message.android.collapse_key.length <= 60 && m.message.android.notification.channel_id === 'politicando_results', 'canale «risultati», priorità normale, collapse_key limitata'); }

// ---- the migration file is the schema the Worker creates (and runs on its own, on an empty database) ----
{ const { readFileSync } = await import('node:fs'); const { PUSH_SCHEMA } = await import('../worker-push.js');
  const sql = readFileSync(new URL('../migrations/0016_push_notifications.sql', import.meta.url), 'utf8').split('\n').filter(line => !line.trim().startsWith('--')).join('\n');
  const norm = text => text.replace(/\s+/g, ' ').replace(/;\s*$/, '').trim();
  const fromFile = sql.split(';').map(norm).filter(Boolean);
  is(JSON.stringify(fromFile) === JSON.stringify(PUSH_SCHEMA.map(norm)), 'migrations/0016 contiene esattamente le istruzioni di PUSH_SCHEMA (stesse tabelle, stessi indici, stesso ordine)');
  is(fromFile.every(statement => /^CREATE (UNIQUE )?(TABLE|INDEX) IF NOT EXISTS push_/.test(statement)), 'la migrazione è solo additiva: crea soltanto oggetti push_* con IF NOT EXISTS (nessun DROP/ALTER/UPDATE sulle tabelle esistenti)');
  const fresh = createHarness(); for (const statement of fromFile) fresh.db.exec(statement); for (const statement of fromFile) fresh.db.exec(statement);
  is(true, 'la migrazione si applica su un database vuoto e si può ripetere senza errori'); }

console.log(`${count - failures.length}/${count} controlli superati.`);
process.emitWarning = quiet;
if (failures.length) { console.error(`\n${failures.length} controlli falliti.`); process.exit(1); }

// helper (hoisted): queue a notification directly, with the module under test
async function pushNotify2(userId, event, dedupe) { const { pushNotify } = await import('../worker-push.js'); return pushNotify(h.db, userId, event, { dedupe, clock, route: 'multiplayer' }); }
