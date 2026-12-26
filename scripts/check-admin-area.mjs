// THE RESERVED AREA ON THE WEB (worker-admin.js): the page exists only where it is switched on, the session is a cookie scripts cannot read, a foreign page can do nothing with it, leaving closes it on the server, and the register tells
// what was done without a secret. Everything runs on the Worker in memory with credentials made at random.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import worker from '../worker.js';
const ORIGIN = 'https://prova.test', data = new Map();
const kv = {
  async get(key, type) { const e = data.get(key); if (!e || (e.expires && e.expires < Date.now())) return null; return type === 'json' ? JSON.parse(e.value) : e.value; },
  async put(key, value, o = {}) { data.set(key, { value: String(value), metadata: o.metadata, expires: o.expirationTtl ? Date.now() + o.expirationTtl * 1000 : null }); },
  async delete(key) { data.delete(key); },
  async list({ prefix = '', limit = 1000 } = {}) { return { keys: [...data.keys()].filter(k => k.startsWith(prefix)).sort().slice(0, limit).map(name => ({ name, metadata: data.get(name).metadata })) }; }
};
const SETUP = `setup-${randomBytes(8).toString('hex')}`, PIN = `pin-${randomBytes(8).toString('hex')}`, NEXT = `pin-${randomBytes(8).toString('hex')}`;
const env = { ADMIN_ARCHIVE: kv, ADMIN_SETUP_CODE: SETUP, ADMIN_PAGE: '1', GAME_WEB: '1', ASSETS: { fetch: async () => new Response('gioco') } };
let ip = 0, checks = 0; const ok = (value, text) => { assert.ok(value, text); checks++; };
const ask = async (path, { method = 'GET', body, cookie, origin = ORIGIN, page = true, headers = {}, from, on = env } = {}) => {
  const h = { 'cf-connecting-ip': from ?? `203.0.113.${++ip % 250}`, 'content-type': 'application/json', ...(origin ? { origin } : {}), ...(page ? { 'x-admin-request': '1' } : {}), ...(cookie ? { cookie: `altro=1; __Host-pa_admin=${cookie}` } : {}), ...headers };
  const r = await worker.fetch(new Request(ORIGIN + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }), on), text = await r.text(); let d = null; try { d = JSON.parse(text); } catch { /* a page */ }
  return { status: r.status, text, body: d, headers: r.headers, set: r.headers.get('set-cookie') };
};
const tokenIn = set => /__Host-pa_admin=([\da-f]{48})/.exec(set ?? '')?.[1];

// 1. the page
const page = await ask('/admin', { page: false }); ok(page.status === 200 && /Area riservata/.test(page.text), 'la pagina esiste dove è accesa');
const csp = page.headers.get('content-security-policy'); ok(/default-src 'none'/.test(csp) && !/unsafe/.test(csp) && /frame-ancestors 'none'/.test(csp) && page.headers.get('cache-control') === 'no-store', 'regole del browser strette');
ok((await ask('/admin', { page: false })).headers.get('content-security-policy') !== csp, 'un lasciapassare nuovo a ogni apertura'); ok(![SETUP, PIN].some(secret => page.text.includes(secret)), 'nessun segreto nella pagina');
ok((await ask('/admin', { page: false, on: { ...env, ADMIN_PAGE: undefined, GAME_WEB: undefined } })).status === 404, 'dove è spenta l’indirizzo non esiste');
ok((await ask('/admin', { page: false, on: { ...env, TEST_ACCESS_ENABLED: '1', TEST_ACCESS_PASSWORD: 'x'.repeat(12) }, headers: { accept: 'text/html' } })).status === 401, 'su TEST prima la password del sito');
// 2. nothing without a session
for (const [path, method] of [['/api/admin/session', 'GET'], ['/api/admin/audit', 'GET'], ['/api/admin/config', 'GET'], ['/api/admin/stats', 'GET'], ['/api/admin/reports', 'GET'], ['/api/admin', 'PUT'], ['/api/admin/stats', 'PUT']]) ok((await ask(path, { method, body: method === 'PUT' ? {} : undefined })).status === 401, `${method} ${path} senza sessione`);
// 3. login: the first time with the setup code; the token travels only in the cookie
ok((await ask('/api/admin/session', { method: 'POST', body: { pin: PIN } })).status === 401, 'la prima volta serve il codice');
ok((await ask('/api/admin/session', { method: 'POST', body: { pin: PIN, setupCode: SETUP }, origin: 'https://altro.example' })).status === 403, 'da un altro sito no');
const first = await ask('/api/admin/session', { method: 'POST', body: { pin: PIN, setupCode: SETUP } }), a = tokenIn(first.set);
ok(first.status === 200 && a && !first.body.token && !first.text.includes(a), 'il token non è leggibile dalla pagina'); for (const part of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) ok(first.set.includes(part), `cookie ${part}`);
const second = await ask('/api/admin/session', { method: 'POST', body: { pin: PIN } }), b = tokenIn(second.set); ok((await ask('/api/admin/session', { cookie: a })).status === 200 && (await ask('/api/admin/session', { cookie: b })).status === 200, 'la sessione vale');
// 4. a foreign page cannot use the cookie
ok((await ask('/api/admin/session', { cookie: a, page: false })).status === 401, 'senza intestazione il cookie non conta');
for (const origin of ['https://altro.example', null]) ok((await ask('/api/admin', { method: 'PUT', cookie: a, origin, body: { parties: {}, politicians: {} } })).status === 403, `scrittura da ${origin ?? 'origine ignota'} rifiutata`);
ok((await ask('/api/admin', { method: 'PUT', cookie: a, body: { parties: {}, politicians: {} } })).status === 200, 'dalla pagina sì');
// 5. the app keeps its own way (the token in the header)
const app = await ask('/api/admin/session', { method: 'POST', page: false, origin: 'https://localhost', body: { pin: PIN } }); ok(app.body.token && !app.set, 'l’app riceve il token come prima');
ok((await ask('/api/admin/config', { page: false, headers: { authorization: `Bearer ${app.body.token}` } })).status === 200, 'e lo usa');
// 6. what it shows holds no value
const config = await ask('/api/admin/config', { cookie: a }); ok(config.body.items.every(item => typeof item.active === 'boolean') && !config.text.includes(SETUP), 'solo sì o no');
// 7. leaving
const out = await ask('/api/admin/session', { method: 'DELETE', cookie: b }); ok(/Max-Age=0/.test(out.set) && (await ask('/api/admin/session', { cookie: b })).status === 401 && (await ask('/api/admin/session', { cookie: a })).status === 200, 'uscire chiude quella sessione sul server, non le altre');
// 8. a new PIN closes the others and gives this page a new cookie
const changed = await ask('/api/admin/credential', { method: 'POST', cookie: a, body: { currentPin: PIN, newPin: NEXT } }), c = tokenIn(changed.set); ok(changed.status === 200 && c && !changed.body.token && (await ask('/api/admin/session', { cookie: a })).status === 401 && (await ask('/api/admin/session', { cookie: c })).status === 200, 'cambio del PIN');
// 9. too many attempts
let last = 0; for (let i = 0; i < 9; i++) last = (await ask('/api/admin/session', { method: 'POST', from: '198.51.100.7', body: { pin: `sbagliato-${i}` } })).status; ok(last === 429, 'dopo otto errori si aspetta');
// 10. the register: newest first, everything that matters, no secret, no address
const log = (await ask('/api/admin/audit', { cookie: c })).body.entries, kinds = log.map(e => `${e.action}:${e.ok}`); ok(log[0].at >= log.at(-1).at, 'dalla più recente');
for (const kind of ['accesso:true', 'accesso:false', 'uscita:true', 'credenziale:true', 'archivio:true']) ok(kinds.includes(kind), `nel registro: ${kind}`); ok(log.some(e => e.detail === 'troppi tentativi'), 'e il blocco');
const all = [...data].map(([k, e]) => k + e.value + JSON.stringify(e.metadata ?? '')).filter(text => text.startsWith('audit:')).join('\n'); ok(![SETUP, PIN, NEXT, a, b, c, '198.51.100.7', '203.0.113.'].some(secret => all.includes(secret)), 'nessun PIN, token o indirizzo nel registro');
ok([...data.values()].every(e => ![SETUP, PIN, NEXT].some(secret => e.value.includes(secret))), 'né altrove');
// 11. the five languages: the page comes in the one asked for, else in the one of the browser, else in Italian; every text it writes has its words in the list
{ const { ADMIN_WORDS } = await import('../worker-admin-words.js'), { readFileSync } = await import('node:fs'), known = new Set(ADMIN_WORDS.map(row => row[0]));
  ok(ADMIN_WORDS.every(row => row.length === 5 && row.every(text => typeof text === 'string' && text.trim())), 'cinque lingue per ogni testo');
  const italian = await ask('/admin', { page: false }), written = html => [...html.slice(html.indexOf('<body>'), html.lastIndexOf('<script')).matchAll(/>([^<>]*\p{L}{2}[^<>]*)</gu)].map(match => match[1].trim()), NAMES = new Set(['PIN', 'Italiano', 'English', 'Français', 'Español', 'Русский']);
  ok(/<html lang="it">/.test(italian.text) && !/%[A-Z]+%/.test(italian.text), 'in italiano, senza segnaposto'); for (const text of written(italian.text)) ok(known.has(text) || NAMES.has(text), `da tradurre: ${text}`);
  for (const [at, language] of ['en', 'fr', 'es', 'ru'].entries()) { const page = await ask(`/admin?lang=${language}`, { page: false }), texts = written(page.text), said = new Set(ADMIN_WORDS.map(row => row[at + 1]));
    ok(page.text.includes(`<html lang="${language}">`) && texts.every(text => said.has(text) || NAMES.has(text)), `tutta in ${language}: ${texts.filter(text => !said.has(text) && !NAMES.has(text))}`);
    new Function(page.text.slice(page.text.lastIndexOf('<script')).replace(/<script[^>]*>|<\/script>[\s\S]*/g, ''));
    ok((await ask('/admin', { page: false, headers: { 'accept-language': `${language};q=1` } })).text.includes(`<html lang="${language}">`), `la lingua del browser: ${language}`); }
  ok((await ask('/admin?lang=xx', { page: false })).text.includes('<html lang="it">'), 'una lingua sconosciuta: italiano');
  const source = readFileSync(new URL('../worker.js', import.meta.url), 'utf8'), from = source.indexOf("url.pathname === '/api/admin/session'"); for (const match of source.slice(from, source.indexOf("'/api/admin/reports'", from)).matchAll(/(?:error: |fail\()'([^']+)'/g)) if (/PIN|credenzial|tentativi|attivazione|amministrativa/i.test(match[1])) ok(known.has(match[1]), `da tradurre: ${match[1]}`); }
console.log(`Area riservata: ${checks} controlli — pagina, sessione in cookie, richieste da altri siti, uscita, cambio PIN, tentativi, registro, cinque lingue.`); process.exit(0);
