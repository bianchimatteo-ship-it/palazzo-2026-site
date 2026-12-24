// THE CONTRACT of the e-mail recovery that works in Production, frozen: the owner proved it with real messages, and nothing of what the gateway, the messages already sent and the published page rely on may change by accident.
// It fails when a later change touches: the three subjects the gateway allows, the shape of the request, the address and the parameters of the links, the one use, the user name shown before the new password, the settings of the published
// site, the hooks of the published page, the removal of the address with the account. The gateway here is simulated: the delivery itself is proved only with a real mailbox (scripts/email-real-test.mjs).      node scripts/check-email-contract.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { MAIL_SUBJECTS } from '../worker-constants.js';
let checks = 0; const eq = (a, b, m) => { checks++; assert.deepEqual(a, b, m); }, ok = (v, m) => { checks++; assert.ok(v, m); };
const file = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
// ---- the words the gateway lets through, one by one
eq({ ...MAIL_SUBJECTS }, { verify: 'POLITICANDO 2026 — conferma il tuo indirizzo email', reset: 'POLITICANDO 2026 — nuova password', retention: 'POLITICANDO 2026: il tuo account sarà eliminato per inattività' }, 'Gli oggetti ammessi dal gateway non cambiano.');
// ---- the settings of the published site
{ const conf = file('wrangler.jsonc'); ok(/"EMAIL_GATEWAY_URL":\s*"https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec"/.test(conf), 'Il sito pubblicato ha l’indirizzo del gateway.'); ok(/"PUBLIC_BASE_URL":\s*"https:\/\/palazzo-2026-site\.[\w.-]+"/.test(conf), 'I collegamenti portano al sito pubblicato.'); ok(!/"EMAIL_GATEWAY_SECRET"\s*:/.test(conf), 'Il segreto non è nel progetto.'); }
// ---- the published page
{ const page = file('portal/index.html'), code = file('portal/portal.js'); for (const id of ['portal-state', 'portal-reset', 'portal-user', 'portal-password', 'portal-password2']) ok(page.includes(`id="${id}"`), `La pagina ha «${id}».`); ok(/reimposta-password/.test(code) && /verifica-email/.test(code) && /replaceState/.test(code), 'Legge i due collegamenti e toglie il codice dall’indirizzo.'); }
// ---- the service, from the request of the link to the new password and to the deletion
const sqlite = new DatabaseSync(':memory:'), statement = (sql, params = []) => ({ bind: (...values) => statement(sql, values), first: async () => sqlite.prepare(sql).get(...params) ?? null, all: async () => ({ results: sqlite.prepare(sql).all(...params) }), run: async () => ({ success: true, meta: sqlite.prepare(sql).run(...params) }) });
const ORIGIN = 'https://sito.example', GATEWAY = 'https://script.google.com/macros/s/AKfycb_indirizzo_di_prova_che_non_esiste_0000000000000000000000/exec', sent = [], real = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => { if (String(url) !== GATEWAY) return real(url, init); sent.push({ method: init.method, body: JSON.parse(init.body) }); return new Response('{"ok":true}', { headers: { 'content-type': 'application/json' } }); };
const env = { ACCOUNTS: { prepare: sql => statement(sql), batch: async list => { const out = []; for (const item of list) out.push(await item.run()); return out; }, exec: async sql => sqlite.exec(sql) }, ADMIN_ARCHIVE: { get: async () => null, put: async () => {}, delete: async () => {} }, ASSETS: { fetch: async () => new Response('') }, PUBLIC_BASE_URL: ORIGIN, EMAIL_GATEWAY_URL: GATEWAY, EMAIL_GATEWAY_SECRET: 'segreto-simulato' };
const worker = (await import('../worker.js?deploy=email-contract')).default, api = async (path, body, token, method = 'POST') => { const r = await worker.fetch(new Request(ORIGIN + path, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.9', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) }), env); return { status: r.status, body: await r.json().catch(() => null) }; };
const proof = c => c.repeat(64), param = (message, name) => new URL(/https?:\/\/\S+/.exec(message.text)[0]).searchParams.get(name);
ok((await api('/api/account/status', null, null, 'GET')).body.features.includes('email-recovery'), 'Il servizio dichiara «email-recovery».');
const token = (await api('/api/account/register', { username: 'prova.contratto', proof: proof('a') })).body.token; await api('/api/account/email', { email: 'prova@example.org', proof: proof('a') }, token);
eq([sent[0].method, Object.keys(sent[0].body).sort(), sent[0].body.action, sent[0].body.subject], ['POST', ['action', 'secret', 'subject', 'text', 'to'], 'sendMail', MAIL_SUBJECTS.verify], 'La richiesta al gateway ha la forma concordata.');
eq((await api('/api/account/email/verify', { token: param(sent[0].body, 'verifica-email') })).status, 200, 'L’indirizzo si conferma.');
await api('/api/account/recover', { email: 'Prova@Example.org ' }); const mail = sent.at(-1).body, link = param(mail, 'reimposta-password'); eq([mail.subject, mail.to, new URL(/https?:\/\/\S+/.exec(mail.text)[0]).origin, /^[\da-f]{64}$/.test(link)], [MAIL_SUBJECTS.reset, 'prova@example.org', ORIGIN, true], 'Il messaggio porta al sito giusto con un codice.');
ok(/30 minuti/.test(mail.text) && /una volta sola/.test(mail.text), 'Il messaggio dice quanto vale il collegamento.');
eq((await api('/api/account/reset/check', { token: link })).body, { ok: true, username: 'prova.contratto' }, 'Prima della nuova password si legge il nome utente.'); eq((await api('/api/account/reset/check', { token: link })).status, 200, 'Guardare il collegamento non lo consuma.');
eq((await api('/api/account/reset', { token: link, proof: proof('b') })).status, 200, 'La password cambia.'); eq((await api('/api/account/reset', { token: link, proof: proof('c') })).status, 400, 'Il collegamento vale una volta sola.'); eq((await api('/api/account/reset/check', { token: link })).status, 400, 'E non si riapre.');
eq([(await api('/api/account/login', { username: 'prova.contratto', proof: proof('a') })).status, (await api('/api/account/me', null, token, 'GET')).status], [401, 401], 'La vecchia password e le vecchie sessioni non valgono più.');
const again = (await api('/api/account/login', { username: 'prova.contratto', proof: proof('b') })).body.token; ok(again, 'La nuova password entra.');
eq((await api('/api/account', { username: 'prova.contratto', proof: proof('b'), confirm: 'ELIMINA' }, again, 'DELETE')).status, 200, 'L’account si elimina.');
{ const left = sqlite.prepare('SELECT (SELECT COUNT(*) FROM users) AS u, (SELECT COUNT(*) FROM user_emails) AS e, (SELECT COUNT(*) FROM email_tokens) AS t').get(); eq({ ...left }, { u: 0, e: 0, t: 0 }, 'Eliminato l’account, non resta l’indirizzo.'); }
console.log(`Contratto delle e-mail di recupero (gateway simulato): ${checks} controlli superati.`);
