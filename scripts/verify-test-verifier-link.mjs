// Real link Worker TEST → Cloud Run verifier → Google Play, WITHOUT a purchase: a test account asks the Worker to verify an invented purchase token.
// Expected: HTTP 404 {code:'not-found'} (Google answered "unknown token"). 502 'verifier-auth' = the shared HMAC secret differs; 502 'not-configured' = URL/secret missing on the Worker; 502 'google-error' = timeout, outage or Google refusing the identity.
//   TEST_BASE_URL=https://politicando-test.<account>.workers.dev TEST_ACCESS_PASSWORD='…' node scripts/verify-test-verifier-link.mjs
// The password is read from the environment of the command only and never printed. It refuses any host that is not a TEST site. It creates ONE test account (username printed) and buys nothing.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const base = String(process.env.TEST_BASE_URL ?? '').replace(/\/+$/, ''), password = process.env.TEST_ACCESS_PASSWORD ?? '';
// TEST_ACCESS_PASSWORD is optional: the routes of the app are open without it when the TEST Worker has TEST_APP_API_OPEN=1 (then NO site password is used, exactly like the app).
if (!base) { console.error('imposta TEST_BASE_URL'); process.exit(2); }
const host = new URL(base).hostname;
if (new URL(base).protocol !== 'https:' || !/test/i.test(host)) { console.error(`${host} non sembra il sito TEST: rifiuto.`); process.exit(2); }
globalThis.location = new URL(`${base}/`);
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const client = await import(new URL(`../src/data/repositories/account-sync.js?v=${build}`, import.meta.url).href);
let cookie = '';
if (password) { const login = await fetch(`${base}/__test-login`, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ password, next: '/' }).toString() }); assert.equal(login.status, 303, `accesso al sito TEST: stato ${login.status}`); cookie = (login.headers.get('set-cookie') ?? '').split(';')[0]; }
const api = async (path, { method = 'GET', token, body } = {}) => { const r = await fetch(base + path, { method, headers: { ...(cookie ? { cookie } : {}), 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
const username = `linkcheck${Date.now().toString(36)}`, accountPassword = `Lk-${crypto.randomUUID()}`;
const reg = await api('/api/account/register', { method: 'POST', body: { username, proof: await client.passwordProof(username, accountPassword) } });
assert.equal(reg.status, 201, `registrazione dell’account di prova: stato ${reg.status}`);
const token = reg.body.token;
const fake = `inesistente-${crypto.randomUUID()}-${crypto.randomUUID()}`.replace(/[^A-Za-z0-9._-]/g, '');
const verify = await api('/api/billing/verify', { method: 'POST', token, body: { productId: 'politicando_funds_6000', purchaseToken: fake } });
console.log(`account di prova: ${username}`);
console.log(`verify con token inesistente → HTTP ${verify.status}, code=${verify.body.code ?? '-'}`);
const me = await api('/api/account/me', { token }), ent = await api('/api/billing/entitlements', { token }), restore = await api('/api/billing/restore', { method: 'POST', token, body: { purchases: [] } }), anon = await api('/api/billing/entitlements');
console.log(`me → ${me.status}; entitlements → ${ent.status} purchasesEnabled=${ent.body.purchasesEnabled}; restore(vuoto) → ${restore.status}; entitlements senza sessione → ${anon.status}`);
if (cookie) await fetch(`${base}/__test-logout`, { method: 'POST', headers: { cookie } }).catch(() => {});
process.exit(verify.status === 404 && verify.body.code === 'not-found' ? 0 : 1);
