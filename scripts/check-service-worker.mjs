// The offline service worker (sw.js) without a browser: its events run against a stand-in Cache API and network.
// Only GET requests for the files of the site are answered and kept; POST, PUT, DELETE (and every other method), the
// account and saves API, requests with credentials and other sites are left to the network and never cached. Offline,
// the files already kept are still served.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SCOPE = 'https://gioco.example/palazzo/';
const stored = new Map();
let caches;
const makeCaches = () => ({
  async open(name) {
    if (!stored.has(name)) stored.set(name, new Map());
    const cache = stored.get(name);
    return {
      async put(request, response) { if (request.method !== 'GET') throw new TypeError('Cache.put: solo GET'); cache.set(request.url, { request, response }); },
      async keys() { return [...cache.values()].map(item => item.request); },
      async delete(request) { return cache.delete(request.url); },
      async match(request, { ignoreSearch = false } = {}) {
        const url = new URL(typeof request === 'string' ? request : request.url);
        for (const [key, item] of cache) { const other = new URL(key); if (key === url.href || (ignoreSearch && other.origin + other.pathname === url.origin + url.pathname)) return item.response.clone(); }
        return undefined;
      }
    };
  },
  async keys() { return [...stored.keys()]; },
  async delete(name) { return stored.delete(name); }
});
let online = true;
let build = null; // the build whose page the network gives
let denied = false; // a protected site (the private test) whose session is over answers 401
const network = [];
const listeners = {};
const context = {
  self: { location: new URL(SCOPE), registration: { scope: SCOPE }, addEventListener: (type, fn) => { listeners[type] = fn; }, skipWaiting() {}, clients: { claim: async () => {} } },
  fetch: async request => { network.push(`${request.method} ${new URL(request.url).pathname}`); if (!online) throw new TypeError('offline'); if (denied) return new Response('Accesso riservato.', { status: 401 }); if (new URL(request.url).pathname.endsWith('/missing-optional.json')) return new Response('non trovato', { status: 404 }); if (build && request.url === SCOPE) return new Response(`<script src="./src/main.js?v=${build}"></script>`, { status: 200, headers: { 'content-type': 'text/html' } }); return new Response(`contenuto di ${request.url}`, { status: 200, headers: { 'content-type': 'text/plain' } }); },
  URL, Request, Response
};
caches = makeCaches();
const source = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
new Function('self', 'caches', 'fetch', 'URL', 'Request', 'Response', source)(context.self, caches, context.fetch, URL, Request, Response);
assert.ok(listeners.fetch && listeners.install && listeners.activate && listeners.message, 'Il service worker registra install, activate, fetch e message.');

// One request through the worker: whether it answered (respondWith) and after its background work.
async function run(url, init = {}) {
  const request = new Request(new URL(url, SCOPE), init);
  let answer = null;
  const waits = [];
  listeners.fetch({ request, respondWith: promise => { answer = promise; }, waitUntil: promise => waits.push(promise) });
  const response = answer ? await answer : null;
  await Promise.all(waits);
  return { handled: Boolean(answer), response };
}
const cachedUrls = async () => { const urls = []; for (const name of await caches.keys()) for (const request of await (await caches.open(name)).keys()) urls.push(`${request.method} ${new URL(request.url).pathname}`); return urls; };

// Game files: answered from the network and kept.
let result = await run('src/main.js?v=1');
assert.ok(result.handled && (await cachedUrls()).includes('GET /palazzo/src/main.js'), 'I file del gioco (GET) passano dal service worker e restano in cache.');
await run('src/data/real/parties.json?v=1');

// A file named with a build stamp that is already kept is served without asking the network (a return visit costs no round trip per file); a new stamp is fetched and replaces the old copy;
// the page and anything without a stamp stay network first; a stamped file that is not kept yet still comes from the network.
{
  let before = network.length;
  result = await run('src/main.js?v=1');
  assert.ok(result.handled && network.length === before, 'Un file con timbro già in cache è servito senza rete.');
  before = network.length;
  result = await run('src/main.js?v=2');
  assert.ok(network.length === before + 1, 'Un timbro nuovo va in rete.');
  assert.ok((await cachedUrls()).filter(url => url === 'GET /palazzo/src/main.js').length === 1, 'E sostituisce la copia del timbro vecchio (una sola copia per file).');
  before = network.length;
  result = await run('src/ui/never-seen.js?v=2');
  assert.ok(network.length === before + 1, 'Un file con timbro non ancora conservato viene dalla rete.');
  await run('index.html');
  before = network.length;
  result = await run('index.html');
  assert.ok(network.length === before + 1, 'La pagina (senza timbro) resta network first: una nuova versione si vede subito.');
  before = network.length;
  await run('index.html?build-check=123');
  assert.ok(network.length === before + 1, 'Il controllo della versione va sempre in rete.');
  await run('src/main.js?v=1'); // (leave the cache as the following checks expect it)
}
// Writes and the API: never handled, never cached.
for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
  result = await run('api/saves/c-prova', { method, body: method === 'DELETE' ? undefined : '{}', headers: { 'content-type': 'application/json' } });
  assert.equal(result.handled, false, `${method} non passa dal service worker.`);
}
result = await run('/api/account/register', { method: 'POST', body: '{}' });
assert.equal(result.handled, false, 'La registrazione (POST) va direttamente alla rete.');
result = await run('/api/account/status');
assert.equal(result.handled, false, 'Le GET dell’API (stato del servizio) non passano dal service worker.');
result = await run('/api/saves', { headers: { authorization: 'Bearer prova' } });
assert.equal(result.handled, false, 'Le richieste con credenziali non passano dal service worker.');
result = await run('src/core/store.js?v=1', { headers: { authorization: 'Bearer prova' } });
assert.equal(result.handled, false, 'Nessuna richiesta con credenziali in cache, nemmeno fuori dall’API.');
result = await run('src/main.js?v=1', { method: 'HEAD' });
assert.equal(result.handled, false, 'HEAD resta alla rete (nessuna copia in cache).');
result = await run('https://altro.example/file.js');
assert.equal(result.handled, false, 'Altri siti restano fuori dal service worker.');
const urls = await cachedUrls();
assert.ok(urls.every(url => url.startsWith('GET ')) && !urls.some(url => url.includes('/api/')), `In cache solo GET dei file del gioco: ${urls.join(', ')}`);

// The warm-up message: the listed files are kept, the API and other sites are skipped.
const waits = [];
listeners.message({ data: { type: 'warm', urls: [new URL('src/ui/app.js?v=1', SCOPE).href, new URL('/api/admin', SCOPE).href, 'https://altro.example/x.json'] }, waitUntil: promise => waits.push(promise) });
await Promise.all(waits);
// An optional document that is not there (a 404, or the network failing for that file alone) is skipped: the files listed after it are still kept.
const waitsMissing = [];
listeners.message({ data: { type: 'warm', urls: [new URL('src/data/real/missing-optional.json?v=1', SCOPE).href, new URL('src/data/real/municipal-population.json?v=1', SCOPE).href] }, waitUntil: promise => waitsMissing.push(promise) });
await Promise.all(waitsMissing);
const afterMissing = await cachedUrls();
assert.ok(!afterMissing.includes('GET /palazzo/src/data/real/missing-optional.json'), 'Un documento opzionale mancante (404) non entra in cache.');
assert.ok(afterMissing.includes('GET /palazzo/src/data/real/municipal-population.json'), 'E non impedisce di conservare i file che lo seguono.');
const warmed = await cachedUrls();
assert.ok(warmed.includes('GET /palazzo/src/ui/app.js') && !warmed.some(url => url.includes('/api/') || url.includes('altro.example')), 'Il preriscaldamento conserva solo i file del gioco.');

// Offline: the kept files are still served, the navigation falls back to the page.
online = false;
result = await run('src/main.js?v=1');
assert.ok(result.handled && (await result.response.text()).includes('src/main.js'), 'Offline il file in cache viene servito.');
result = await run('src/data/real/parties.json?v=9');
assert.ok((await result.response.text()).includes('parties.json'), 'Offline un documento reale vale anche con il timbro di un’altra versione.');
await assert.rejects(run('src/main.js?v=2'), 'Offline il codice di un’altra versione non si mescola con quello della pagina.');

// Two builds: the old one stays whole until the new one is.
{
  online = true; const texts = async list => { const out = []; for (const item of list) out.push(await (await run(item)).response.text()); return out; };
  const warm = async (build, list) => { const jobs = []; listeners.message({ data: { type: 'warm', build, urls: list.map(item => new URL(item, SCOPE).href) }, waitUntil: job => jobs.push(job) }); await Promise.all(jobs); };
  const urlsOf = async () => { const out = []; for (const name of await caches.keys()) for (const request of await (await caches.open(name)).keys()) out.push(request.url.replace(SCOPE, '')); return out; };
  build = 'a'; await run('./'); await warm('a', ['./', 'src/main.js?v=a', 'src/theme.css?v=a', 'src/ui/x.js?v=a']);
  build = 'b'; const page = await (await run('./')).response.text(); assert.ok(page.includes('main.js?v=b'), 'In linea la versione nuova si vede subito.'); await run('src/main.js?v=b');
  online = false;   // the network goes half way through the new build
  assert.ok((await (await run('./')).response.text()).includes('main.js?v=a'), 'Rete persa a metà: si riapre la versione tenuta intera.');
  assert.ok((await texts(['src/main.js?v=a', 'src/theme.css?v=a', 'src/ui/x.js?v=a'])).every(Boolean), 'Con tutti i suoi file: codice e stile della stessa versione.');
  await assert.rejects(run('src/theme.css?v=b'), 'Lo stile vecchio non veste mai la pagina nuova.');
  await warm('b', ['./', 'src/main.js?v=b', 'src/theme.css?v=b']); assert.ok((await (await run('./')).response.text()).includes('v=a'), 'Un aggiornamento incompleto non diventa la versione conservata.');
  online = true; await warm('b', ['./', 'src/main.js?v=b', 'src/theme.css?v=b', 'src/ui/x.js?v=b']); online = false;
  assert.ok((await (await run('./')).response.text()).includes('main.js?v=b'), 'Arrivati tutti i file, senza rete si apre la nuova.');
  assert.deepEqual((await urlsOf()).filter(url => /\.(js|css)\?v=/.test(url)).filter(url => !url.endsWith('v=b')), [], 'E del codice vecchio non resta nulla.');
}

// A protected site whose session is over answers 401: the offline copy is emptied, so the old version cannot be opened again without logging in.
assert.ok((await caches.keys()).length > 0 && (await cachedUrls()).length > 0, 'Prima del 401 c’è una copia offline.');
online = true; denied = true;
result = await run('index.html?v=zz');
assert.equal(result.response.status, 401, 'Il rifiuto arriva alla pagina così com’è.');
await Promise.all(result.waits ?? []); await new Promise(resolve => setTimeout(resolve, 20));
assert.deepEqual(await cachedUrls(), [], 'Dopo un 401 la copia offline del gioco è stata cancellata.');
denied = false;
result = await run('src/main.js?v=3'); await Promise.all(result.waits ?? []); await new Promise(resolve => setTimeout(resolve, 20)); // back to normal: the cache is built again
// A new version of the worker removes the older caches.
stored.set('politicando-offline-v1', new Map([['x', { request: new Request(new URL('api/saves', SCOPE)), response: new Response('vecchio') }]]));
const activation = [];
listeners.activate({ waitUntil: promise => activation.push(promise) });
await Promise.all(activation);
assert.deepEqual(await caches.keys(), ['politicando-offline-v5'], 'Le cache delle versioni precedenti (con eventuali risposte API) vengono eliminate.');

console.log('Service worker verificato: in cache solo le GET dei file del gioco; POST, PUT, DELETE, PATCH e HEAD, l’API account/salvataggi/archivio, le richieste con credenziali e gli altri siti vanno sempre alla rete senza copie; preriscaldamento filtrato, file serviti offline, cache precedenti eliminate.');
