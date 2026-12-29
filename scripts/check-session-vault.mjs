// Deposito della sessione dell'account (src/data/repositories/session-vault.js) e rotazione del token (POST /api/account/session/renew).
// Worker reale su D1 in memoria; il plugin nativo (Keychain/Keystore) è simulato con lo stesso contratto get/set/remove. Nessuna rete, nessuna produzione.
// Copre: web invariato, migrazione dal WebView al deposito, rifiuto del deposito (ripiego dichiarato), ripristino su un altro telefono, reinstallazione,
// logout/eliminazione/401, revoche in sospeso, rotazione (vecchio token non più valido), sessione non conservabile.
import { STAMP } from './lib/stamp.mjs';
import assert from 'node:assert/strict';
import { createStandIns } from './lib/local-worker.mjs';

const V = STAMP;
const stand = createStandIns();
const worker = (await import(`../worker.js?vault=${Date.now()}`)).default;
const env = { ACCOUNTS: stand.d1, ADMIN_ARCHIVE: stand.kv, ASSETS: { fetch: async () => new Response('asset') } };
const map = new Map();
let webFull = false;
globalThis.localStorage = {
  getItem: key => map.get(key) ?? null,
  setItem: (key, value) => { if (webFull) throw Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' }); map.set(key, String(value)); },
  removeItem: key => map.delete(key)
};
globalThis.location = new URL('http://127.0.0.1:8792/');
globalThis.fetch = async (url, init = {}) => worker.fetch(new Request(url, init), env);
const vault = await import(`../src/data/repositories/session-vault.js${V}`);
const account = await import('../src/data/repositories/account-sync.js');
const visibility = await import(`../src/data/repositories/career-visibility.js${V}`);

let passed = 0;
const ok = (value, message) => { assert.ok(value, message); passed++; };
const KEY = 'politicando.account.v1';
const record = () => JSON.parse(map.get(KEY) ?? 'null');
const me = async () => (await worker.fetch(new Request('http://127.0.0.1:8792/api/account/me', { headers: { authorization: `Bearer ${account.currentAccount()?.token ?? ''}` } }), env)).status;
const statusOf = async token => (await worker.fetch(new Request('http://127.0.0.1:8792/api/account/me', { headers: { authorization: `Bearer ${token}` } }), env)).status;

// a native vault with the same contract as the plugin: values in a Map; `broken` refuses writes
const nativeStore = new Map();
const native = { broken: false, get: async ({ key }) => ({ value: nativeStore.get(key) ?? null }), set: async ({ key, value }) => { if (native.broken) throw new Error('Keychain non scrivibile'); nativeStore.set(key, value); }, remove: async ({ key }) => { nativeStore.delete(key); } };
const asNative = on => { globalThis.Capacitor = on ? { isNativePlatform: () => true, isPluginAvailable: name => name === 'PoliticandoSecureSession', Plugins: { PoliticandoSecureSession: native } } : undefined; vault.__resetVaultForTests(); };

// 1. Web/PWA: nessun deposito della piattaforma, il token resta nel browser come prima
asNative(false);
await vault.hydrateSession();
ok(vault.vaultMode() === 'local', 'Sul web il deposito è il browser.');
await account.register('vault.uno', 'password-del-deposito');
ok(record()?.token && record().vault === 'local', 'Sul web la sessione è nel record del browser (vault local).');
ok(account.currentAccount()?.username === 'vault.uno' && await me() === 200, 'La sessione web funziona.');
ok(visibility.signedInUsername() === 'vault.uno', 'Visibilità delle carriere: stessa lettura della sessione.');
const webToken = account.currentAccount().token;

// 2. App con plugin: migrazione del token già presente nel WebView
asNative(true);
await vault.hydrateSession();
ok(vault.vaultMode() === 'secure', 'Nell’app con plugin il deposito è quello nativo.');
ok(!record().token && record().vault === 'secure', 'Dopo la migrazione il WebView non contiene più il token.');
ok(JSON.parse(nativeStore.get('session')).token === webToken, 'Il token è nel deposito nativo.');
ok(account.currentAccount()?.token === webToken && await me() === 200, 'La sessione migrata continua a funzionare senza nuovo accesso.');
ok(visibility.signedInUsername() === 'vault.uno', 'La visibilità delle carriere legge la sessione del deposito.');

// 3. Riavvio dell'app: la sessione viene riletta dal deposito
vault.__resetVaultForTests(); asNative(true);
ok(account.currentAccount() === null, 'Prima della lettura del deposito nessuna sessione è inventata.');
await vault.hydrateSession();
ok(account.currentAccount()?.token === webToken, 'Al riavvio la sessione è riletta dal deposito.');

// 4. Rotazione: una sessione giovane non cambia; una sessione di 8 giorni riceve un token nuovo e il vecchio smette di valere
ok((await account.renewSession()).renewed === false, 'Una sessione giovane non viene ruotata.');
const old = new Date(Date.now() - 8 * 86_400_000).toISOString();
await stand.d1.prepare('UPDATE sessions SET created_at = ?').bind(old).run();
map.set(KEY, JSON.stringify({ ...record(), since: old }));
const renewed = await account.renewSession();
ok(renewed.renewed === true, 'La sessione di 8 giorni viene ruotata.');
const fresh = account.currentAccount().token;
ok(fresh !== webToken && JSON.parse(nativeStore.get('session')).token === fresh, 'Il token nuovo è nel deposito.');
ok(await statusOf(webToken) === 200, 'Finché il token nuovo non è stato usato il vecchio vale ancora (una risposta persa non disconnette nessuno).');
ok(await statusOf(fresh) === 200, 'Il token nuovo è valido.');
ok(await statusOf(webToken) === 401, 'Usato il token nuovo, il vecchio non è più valido sul server.');
ok(!record().token, 'Anche dopo la rotazione il WebView non contiene il token.');

// 5. Logout senza rete: la sessione finisce subito qui, il token da revocare va nel deposito (non nel WebView) e viene revocato al ritorno della rete
const realFetch = globalThis.fetch;
globalThis.fetch = async () => { throw new TypeError('offline'); };
const out = await account.logout();
ok(out.ended && out.server === false, 'Logout offline: chiusa qui, il server non ha risposto.');
ok(account.currentAccount() === null && record() === null && !nativeStore.has('session'), 'Dopo il logout nessuna sessione resta nel WebView né nel deposito.');
ok(nativeStore.has('revoke') && !map.has('politicando.account.revoke.v1'), 'Il token da revocare è nel deposito nativo, non nel WebView.');
globalThis.fetch = realFetch;
ok(await account.flushRevocations() === 1 && await statusOf(fresh) === 401, 'Al ritorno della rete la sessione viene revocata sul server.');
ok(!nativeStore.has('revoke'), 'La lista delle revoche è svuotata.');

// 6. Nuovo accesso nell'app: il token va direttamente nel deposito
await account.login('vault.uno', 'password-del-deposito');
ok(!record().token && record().vault === 'secure' && account.currentAccount()?.token, 'Accesso nell’app: token solo nel deposito.');

// 7. Ripristino su un altro telefono (backup del WebView senza il deposito, che non viaggia): nessuna sessione, il nome resta per il modulo, il motivo è dichiarato
nativeStore.clear(); vault.__resetVaultForTests(); asNative(true);
await vault.hydrateSession();
ok(account.currentAccount() === null, 'Ripristino senza deposito: nessuna sessione.');
ok(vault.vaultIssue() === 'session-missing' && vault.rememberedUsername() === 'vault.uno', 'Il motivo è dichiarato e il nome resta solo per il modulo.');
ok(visibility.signedInUsername() === null, 'Nessuna carriera viene trattata come dell’account.');

// 8. Reinstallazione (iOS conserva il Keychain, il WebView è vuoto): la vecchia sessione non viene ripresa
await account.login('vault.uno', 'password-del-deposito');
map.clear(); vault.__resetVaultForTests(); asNative(true);
await vault.hydrateSession();
ok(account.currentAccount() === null && !nativeStore.has('session'), 'Reinstallazione: la sessione rimasta nel Keychain è dimenticata.');

// 9. Cambio account: la sessione precedente non resta
await account.login('vault.uno', 'password-del-deposito');
await account.register('vault.due', 'password-del-secondo');
ok(account.currentAccount()?.username === 'vault.due' && JSON.parse(nativeStore.get('session')).username === 'vault.due', 'Cambio account: il deposito contiene solo il nuovo account.');

// 10. Sessione rifiutata dal server (401): dimenticata ovunque
await stand.d1.prepare('DELETE FROM sessions').run();
await account.accountInfo().catch(() => null);
ok(account.currentAccount() === null && !nativeStore.has('session') && record() === null, 'Una sessione scaduta sul server è dimenticata anche nel deposito.');

// 11. Deposito che rifiuta la scrittura: ripiego dichiarato nel WebView, nessuna perdita, nessun successo finto
native.broken = true;
await account.login('vault.due', 'password-del-secondo');
ok(record()?.vault === 'local-fallback' && record().token && vault.vaultIssue() === 'vault-refused', 'Deposito rifiutato: ripiego nel WebView dichiarato (local-fallback).');
ok(account.currentAccount()?.username === 'vault.due', 'Con il ripiego la sessione funziona.');
// al riavvio con il deposito di nuovo disponibile il token viene migrato
native.broken = false; vault.__resetVaultForTests(); asNative(true);
await vault.hydrateSession();
ok(record()?.vault === 'secure' && !record().token && account.currentAccount()?.username === 'vault.due', 'Quando il deposito torna disponibile il token ripiegato viene migrato.');

// 12. Web con spazio esaurito: l'accesso non è dichiarato riuscito e la sessione è chiusa sul server
asNative(false);
await account.logout();
const before = await stand.d1.prepare('SELECT COUNT(*) AS n FROM sessions').first();
webFull = true;
await assert.rejects(account.login('vault.due', 'password-del-secondo'), error => error.code === 'session-unsaved'); passed++;
webFull = false;
const open = await stand.d1.prepare('SELECT COUNT(*) AS n FROM sessions').first();
ok(open.n === before.n, 'La sessione non conservabile viene chiusa anche sul server.');

// 13. Concorrenza: logout, nuovo accesso, rinnovo e risposte tardive. La vecchia sessione non sovrascrive mai la nuova
asNative(true); native.broken = false; webFull = false; map.clear(); nativeStore.clear(); vault.__resetVaultForTests();
await vault.hydrateSession();
await account.login('vault.uno', 'password-del-deposito');
const tokenA = account.currentAccount().token;
// 13a. un 401 tardivo di una richiesta fatta con la sessione A non chiude la sessione B
const gate = {}; const held = new Promise(resolve => { gate.release = resolve; });
const baseFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => String(url).endsWith('/api/account/me') && init.headers?.authorization === `Bearer ${tokenA}` ? (await held, new Response(JSON.stringify({ error: 'scaduta' }), { status: 401, headers: { 'content-type': 'application/json' } })) : baseFetch(url, init);
const lateInfo = account.accountInfo().catch(error => error);
await account.logout();
await account.login('vault.uno', 'password-del-deposito');
const tokenB = account.currentAccount().token;
gate.release(); await lateInfo;
ok(account.currentAccount()?.token === tokenB && await statusOf(tokenB) === 200, 'Un 401 tardivo della vecchia sessione non chiude la nuova.');
ok(JSON.parse(nativeStore.get('session')).token === tokenB, 'Il deposito conserva la sessione nuova.');
globalThis.fetch = baseFetch;
// 13b. un rinnovo che risponde dopo logout e nuovo accesso non sovrascrive la sessione nuova e il token emesso viene chiuso
const oldAt = new Date(Date.now() - 8 * 86_400_000).toISOString();
await stand.d1.prepare('UPDATE sessions SET created_at = ?').bind(oldAt).run();
map.set(KEY, JSON.stringify({ ...record(), since: oldAt }));
let renewedToken = null; const gate2 = {}; const held2 = new Promise(resolve => { gate2.release = resolve; });
globalThis.fetch = async (url, init = {}) => {
  const response = await baseFetch(url, init);
  if (String(url).endsWith('/api/account/session/renew')) { const body = await response.clone().json(); renewedToken = body.token; await held2; }
  return response;
};
const lateRenew = account.renewSession();
for (let i = 0; i < 50 && !renewedToken; i++) await new Promise(resolve => setTimeout(resolve, 10));
ok(renewedToken, 'Il rinnovo è partito e il server ha emesso un token nuovo.');
await account.logout();
globalThis.fetch = baseFetch;
await account.login('vault.uno', 'password-del-deposito');
const tokenC = account.currentAccount().token;
gate2.release(); const late = await lateRenew;
ok(late.renewed === false && late.stale === true, 'Il rinnovo tardivo è dichiarato superato.');
ok(account.currentAccount()?.token === tokenC && JSON.parse(nativeStore.get('session')).token === tokenC, 'La sessione nuova non è stata sovrascritta dal rinnovo tardivo.');
ok(await statusOf(renewedToken) === 401 && await statusOf(tokenC) === 200, 'Il token emesso al rinnovo tardivo è chiuso sul server; quello in uso funziona.');
// 13c. logout e subito login: il deposito finisce con la sessione nuova, mai vuoto
await account.logout(); await account.login('vault.uno', 'password-del-deposito');
await Promise.resolve();
ok(account.currentAccount()?.token && JSON.parse(nativeStore.get('session') ?? 'null')?.token === account.currentAccount().token, 'Logout seguito da accesso: il deposito contiene la sessione nuova.');
// 13d. due accessi sovrapposti: vale solo l'ultimo
const first = account.login('vault.uno', 'password-del-deposito').catch(error => error);
const second = account.login('vault.uno', 'password-del-deposito').catch(error => error);
const [r1, r2] = await Promise.all([first, second]);
ok(r1?.code === 'superseded' && !(r2 instanceof Error), 'Di due accessi sovrapposti conta soltanto l’ultimo.');
ok(JSON.parse(nativeStore.get('session')).token === account.currentAccount().token && await me() === 200, 'La sessione in uso è quella dell’ultimo accesso.');
// 13e. revoche: un errore di scrittura nel deposito non è un successo
const tokenR = account.currentAccount().token;
globalThis.fetch = async () => { throw new TypeError('offline'); };
native.broken = true;
const offlineOut = await account.logout();
ok(offlineOut.server === false && offlineOut.queued === true && map.has('politicando.account.revoke.v1'), 'Deposito rifiutato: il token da revocare resta almeno nel browser (dichiarato, non perso).');
webFull = false;
await account.login('vault.uno', 'password-del-deposito').catch(() => {});
globalThis.fetch = baseFetch; native.broken = false;
vault.__resetVaultForTests(); asNative(true); await vault.hydrateSession();
ok(vault.pendingRevocations().includes(tokenR) && nativeStore.has('revoke') && !map.has('politicando.account.revoke.v1'), 'Al riavvio la revoca ripiegata passa nel deposito.');
ok(await account.flushRevocations() >= 1 && await statusOf(tokenR) === 401, 'La revoca ripiegata arriva al server.');
// deposito e browser entrambi pieni: nessun falso successo
await account.login('vault.uno', 'password-del-deposito');
globalThis.fetch = async () => { throw new TypeError('offline'); };
native.broken = true; webFull = true;
const lost = await account.logout();
ok(lost.server === false && lost.queued === false, 'Nessun posto dove conservare la revoca: l’esito dice queued:false.');
webFull = false; native.broken = false; globalThis.fetch = baseFetch;
// 13f. una revoca aggiunta mentre la coda si svuota non va persa
await account.login('vault.uno', 'password-del-deposito');
const t1 = account.currentAccount().token;
globalThis.fetch = async () => { throw new TypeError('offline'); };
await account.logout();
globalThis.fetch = baseFetch;
await account.login('vault.uno', 'password-del-deposito');
const t2 = account.currentAccount().token;
const flushing = account.flushRevocations();
globalThis.fetch = async () => { throw new TypeError('offline'); };
await account.logout();
await flushing; globalThis.fetch = baseFetch;
ok(vault.pendingRevocations().includes(t2), 'La revoca aggiunta durante lo svuotamento della coda non viene persa.');
ok(await account.flushRevocations() >= 1 && await statusOf(t2) === 401 && await statusOf(t1) === 401, 'Alla fine tutte le sessioni in sospeso sono chiuse sul server.');

// 14. Il deposito non risponde: non è «nessuna sessione». Nulla si cancella, si riprova, la sessione torna
asNative(true); native.broken = false; webFull = false; map.clear(); nativeStore.clear(); vault.__resetVaultForTests({ pauses: [0, 0, 0] });
await vault.hydrateSession();
await account.login('vault.uno', 'password-del-deposito');
const kept = account.currentAccount().token;
const realGet = native.get;
let failures = 1;
native.get = async args => { if (args.key === 'session' && failures-- > 0) throw new Error('Keystore occupato'); return realGet(args); };
vault.__resetVaultForTests(); asNative(true); await vault.hydrateSession();
ok(account.currentAccount()?.token === kept && vault.vaultIssue() === null, 'Un errore momentaneo di lettura: al nuovo tentativo la sessione c’è.');
native.get = async args => { if (args.key === 'session') throw new Error('Keystore occupato'); return realGet(args); };
const beforeRecord = map.get(KEY);
vault.__resetVaultForTests(); asNative(true); await vault.hydrateSession();
ok(account.currentAccount() === null && vault.vaultIssue() === 'session-unreadable', 'Lettura sempre fallita: il problema è dichiarato.');
ok(map.get(KEY) === beforeRecord && nativeStore.has('session'), 'Né il record né il deposito vengono toccati.');
vault.continueWithoutSession();
ok(map.get(KEY) === beforeRecord && nativeStore.has('session'), '«Continua senza account» non cancella una sessione che non si è potuta leggere.');
ok(await account.retryRestore() === false, 'Finché il deposito non risponde il ripristino dice di no.');
native.get = realGet;
ok(await account.retryRestore() === true && account.currentAccount()?.token === kept && await me() === 200, 'Quando il deposito risponde la stessa sessione torna.');

// 15. Deposito vuoto con un record «secure»: dichiarato, e il record cambia solo se il giocatore sceglie di continuare senza account
const saved = nativeStore.get('session'); nativeStore.delete('session');
vault.__resetVaultForTests(); asNative(true); await vault.hydrateSession();
ok(vault.vaultIssue() === 'session-missing' && record().vault === 'secure', 'La sessione mancante non viene data per chiusa da sola.');
nativeStore.set('session', saved);
ok(await account.retryRestore() === true, 'Se ricompare, il nuovo tentativo la riprende.');
nativeStore.delete('session');
vault.__resetVaultForTests(); asNative(true); await vault.hydrateSession();
vault.continueWithoutSession();
ok(record().vault === 'signed-out' && record().username === 'vault.uno', 'Scelta «continua senza account»: resta solo il nome.');

// 16. Android: accesso appena fatto e app chiusa a forza prima che il WebView scrivesse il record: fa fede il deposito
const asAndroid = () => { asNative(true); globalThis.Capacitor.getPlatform = () => 'android'; };
asAndroid(); map.clear(); nativeStore.clear(); vault.__resetVaultForTests(); await vault.hydrateSession();
await account.login('vault.uno', 'password-del-deposito');
const written = account.currentAccount().token;
map.clear(); vault.__resetVaultForTests(); asAndroid(); await vault.hydrateSession();
ok(account.currentAccount()?.token === written && record()?.vault === 'secure', 'Android: record perso, la sessione del deposito è ripresa.');
// ma un logout resta un logout, anche se lo svuotamento del deposito non è riuscito
const realRemove = native.remove;
native.remove = async () => { throw new Error('chiusura a metà'); };
await account.logout();
native.remove = realRemove;
ok(nativeStore.has('session'), '(il deposito è rimasto pieno, come dopo una chiusura a metà)');
vault.__resetVaultForTests(); asAndroid(); await vault.hydrateSession();
ok(account.currentAccount() === null && !nativeStore.has('session'), 'Android: dopo il logout la vecchia sessione non torna.');

// 17. Un 401 che non viene dal servizio (pagina di accesso di una rete) non disconnette
await account.login('vault.uno', 'password-del-deposito');
globalThis.fetch = async () => new Response('<html>accedi alla rete</html>', { status: 401, headers: { 'content-type': 'text/html' } });
await account.accountInfo().catch(() => null);
globalThis.fetch = async () => { throw new TypeError('offline'); };
await account.accountInfo().catch(() => null);
globalThis.fetch = async () => new Response('{}', { status: 503, headers: { 'content-type': 'application/json' } });
await account.accountInfo().catch(() => null);
globalThis.fetch = baseFetch;
ok(account.currentAccount()?.username === 'vault.uno' && await me() === 200, 'Errori di rete e risposte estranee non toccano la sessione.');

console.log(`check-session-vault: PASS (${passed} verifiche)`);
