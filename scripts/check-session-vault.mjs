// Deposito della sessione dell'account (src/data/repositories/session-vault.js) e rotazione del token (POST /api/account/session/renew).
// Worker reale su D1 in memoria; il plugin nativo (Keychain/Keystore) è simulato con lo stesso contratto get/set/remove. Nessuna rete, nessuna produzione.
// Copre: web invariato, migrazione dal WebView al deposito, rifiuto del deposito (ripiego dichiarato), ripristino su un altro telefono, reinstallazione,
// logout/eliminazione/401, revoche in sospeso, rotazione (vecchio token non più valido), sessione non conservabile.
import assert from 'node:assert/strict';
import { createStandIns } from './lib/local-worker.mjs';

const V = '?v=20261219-5';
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
ok(await statusOf(webToken) === 401, 'Il vecchio token non è più valido sul server.');
ok(await statusOf(fresh) === 200, 'Il token nuovo è valido.');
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

console.log(`check-session-vault: PASS (${passed} verifiche)`);
