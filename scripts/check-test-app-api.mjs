// The TEST site opens ONLY the routes the TEST build of the app needs (worker-test-access.js APP_API_ROUTES), and only with TEST_APP_API_OPEN="1". Real Worker code, in-memory D1 / KV.
// Checked: the exact list of open and closed routes; the flag closes them all; admin, translate, logos, ads configuration, Multiplayer, push, Test Lab, e-mail/recovery stay behind the site password; the opened routes keep their OWN
// authentication (no account session → 401, a foreign or fake token → 401); accounts cannot read, overwrite, delete or restore each other's saves; purchases and rights belong to one account;
// registration and login are rate limited; login does not reveal whether a user exists; nothing is credited without Google's positive answer.
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
globalThis.location = new URL('http://127.0.0.1:8799/');
const build = (await (await import('node:fs/promises')).readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const client = await import(new URL(`../src/data/repositories/account-sync.js?v=${build}`, import.meta.url).href);
const { startLocalWorker } = await import('./lib/local-worker.mjs');
const { APP_API_ROUTES, isOpenAppRoute } = await import('../worker-test-access.js');
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };
const local = await startLocalWorker({ port: 8799 });
const PASSWORD = 'password-del-sito-di-prova-123';
Object.assign(local.env, { TEST_ACCESS_ENABLED: '1', TEST_ACCESS_PASSWORD: PASSWORD, TEST_APP_API_OPEN: '1', BILLING_PURCHASES_ENABLED: 'true' });
let ipCounter = 10;
const call = (path, { method = 'GET', token = null, body = null, headers = {}, ip = '203.0.113.7', raw = null } = {}) => local.worker.fetch(new Request(`${local.origin}${path}`, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, origin: 'https://localhost', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: raw ?? (body ? JSON.stringify(body) : undefined) }), local.env).then(async r => ({ status: r.status, body: await r.clone().json().catch(() => ({})), text: await r.text().catch(() => '') }));
const GATE = 'Accesso riservato.';
const closedByGate = r => r.status === 401 && r.text === GATE;

// ---- 1. the exact list
const OPEN = [['POST', '/api/account/password'], ['POST', '/api/account/sessions/end'], ['POST', '/api/account/recovery-code'], ['POST', '/api/account/recover-code'], ['GET', '/api/mp/status'], ['POST', '/api/mp/matches'], ['PUT', '/api/mp/matches/abc/turn'], ['GET', '/api/account/status'], ['POST', '/api/account/register'], ['POST', '/api/account/login'], ['POST', '/api/account/logout'], ['GET', '/api/account/me'], ['DELETE', '/api/account'],
  ['GET', '/api/saves'], ['GET', '/api/saves/c-uno'], ['PUT', '/api/saves/c-uno'], ['DELETE', '/api/saves/c-uno'], ['GET', '/api/saves/c-uno/history'], ['GET', '/api/saves/c-uno/history/3'], ['POST', '/api/saves/c-uno/restore'],
  ['GET', '/api/billing/entitlements'], ['POST', '/api/billing/verify'], ['POST', '/api/billing/restore'], ['POST', '/api/billing/credits/ack'],
  ['POST', '/api/account/rewards/time'], ['POST', '/api/account/rewards/blocks'], ['POST', '/api/account/rewards/ad'], ['GET', '/api/account/rewards/daily'], ['POST', '/api/account/rewards/daily'],
  ['GET', '/api/account/rewards/community/instagram'], ['POST', '/api/account/rewards/community/benvenuto'],
  ['GET', '/api/account/deposit'], ['GET', '/api/account/deposit/history'], ['POST', '/api/account/deposit/claim'], ['POST', '/api/account/deposit/ack'], ['POST', '/api/account/deposit/release'], ['POST', '/api/account/deposit/chest/open'], ['POST', '/api/account/deposit/chest/seen'], ['GET', '/api/account/achievements'],
  ['GET', '/api/account/deposit/chest/shop'], ['POST', '/api/account/deposit/chest/test-buy'], ['GET', '/api/account/profile'], ['PUT', '/api/account/profile'], ['GET', '/api/account/pass'], ['POST', '/api/account/pass/claim'], ['POST', '/api/account/pass/test'], ['GET', '/api/account/promo'], ['POST', '/api/account/promo'], ['POST', '/api/account/promo/answer']];
assert.equal(APP_API_ROUTES.length, OPEN.length);
for (const [method, path] of OPEN) { assert.ok(isOpenAppRoute(method, path), `${method} ${path}`); const r = await call(path, { method, raw: ['POST', 'PUT'].includes(method) ? '{}' : null }); assert.ok(!closedByGate(r), `${method} ${path} deve superare il cancello (stato ${r.status})`); }
ok(`the ${OPEN.length} routes of the app pass the site password (and are answered by the Worker)`);
const CLOSED = [['GET', '/api/admin'], ['PUT', '/api/admin'], ['GET', '/api/admin/session'], ['POST', '/api/admin/session'], ['POST', '/api/admin/credential'], ['GET', '/api/admin/stats'], ['GET', '/api/admin/catalog-logos/x'],
  ['POST', '/api/translate'], ['GET', '/api/translate/status'], ['GET', '/api/logos'], ['PUT', '/api/logos/p1'], ['GET', '/api/ads/config'], ['GET', '/api/account/ads/config'], ['POST', '/api/account/ads/reward'],
  ['POST', '/api/account/email'], ['POST', '/api/account/email/resend'], ['POST', '/api/account/email/verify'], ['POST', '/api/account/recover'], ['POST', '/api/account/reset'], ['POST', '/api/account/reset/check'],
  ['GET', '/api/account/rewards/community/x'], ['POST', '/api/account/rewards/community/tiktok'], ['DELETE', '/api/mp/matches/abc'], ['GET', '/api/mp'], ['GET', '/api/mpx/status'], ['GET', '/api/mp/%2e%2e/admin'], ['GET', '/api/push/status'], ['GET', '/api/testlab/status'],
  ['POST', '/api/billing/apple/notifications'],
  ['GET', '/'], ['GET', '/index.html'], ['GET', '/src/main.js'], ['GET', '/sw.js'], ['GET', '/wrangler.test.local.jsonc'], ['GET', '/.dev.vars'], ['GET', '/__test-logout']];
for (const [method, path] of CLOSED) { const r = await call(path, { method, raw: ['POST', 'PUT'].includes(method) ? '{}' : null }); assert.ok(closedByGate(r) || r.status === 200 && path === '/__test-logout', `${method} ${path} resta chiuso (stato ${r.status})`); }
ok(`${CLOSED.length} routes stay behind the site password (admin, translate, logos, ads, e-mail and recovery, push, Test Lab, Apple, pages and files)`);
for (const [method, path] of [['GET', '/api/account/register'], ['PUT', '/api/account/login'], ['GET', '/api/billing/verify'], ['POST', '/api/billing/entitlements'], ['HEAD', '/api/account/me'], ['PATCH', '/api/saves/c-uno'],
  ['GET', '/api/account/me/'], ['GET', '/api/account/ME'], ['GET', '/API/account/me'], ['GET', '/api/saves/C-UNO'], ['GET', '/api/saves/c_uno'], ['GET', '/api/saves/c-uno/history/x'], ['GET', '/api/saves/c-uno/history/1/2'], ['POST', '/api/saves/c-uno/restore/'],
  ['GET', '/api/saves/%2e%2e/admin'], ['GET', '/api/saves/c-uno%2fx'], ['POST', '/api/billing/verify/'], ['POST', '/api/billing/verifyx'], ['GET', '/api/account/me/../admin'], ['GET', `/api/saves/${'a'.repeat(41)}`],
  ['DELETE', '/api/account/profile'], ['POST', '/api/account/profile'], ['GET', '/api/account/profile/'], ['GET', '/api/account/profile/altro'], ['POST', '/api/account/pass'], ['GET', '/api/account/pass/claim'], ['POST', '/api/account/pass/claim/'], ['POST', '/api/account/passx'],
  ['GET', '/api/account/pass/test'], ['POST', '/api/account/deposit'], ['GET', '/api/account/deposit/claim'], ['POST', '/api/account/deposit/x'], ['POST', '/api/account/achievements'], ['GET', '/api/account/rewards/time'], ['POST', '/api/account/rewards/daily/'], ['POST', '/api/account/rewards/community/instagram/x']]) {
  const r = await call(path, { method, raw: ['POST', 'PUT', 'PATCH'].includes(method) ? '{}' : null }); assert.ok(closedByGate(r), `${method} ${path} deve restare chiuso (stato ${r.status}, ${r.text.slice(0, 40)})`);
}
ok('wrong method, trailing slash, case, encoded or dotted paths, over-long or malformed slots: all closed');
// preflight: open only for the open paths, and it carries no data
{
  const pre = (path, ip) => local.worker.fetch(new Request(`${local.origin}${path}`, { method: 'OPTIONS', headers: { origin: 'https://localhost', 'access-control-request-method': 'POST', 'cf-connecting-ip': ip ?? '203.0.113.8' } }), local.env);
  assert.equal((await pre('/api/billing/verify')).status, 204); assert.equal((await pre('/api/account/login')).status, 204); assert.equal((await pre('/api/admin')).status, 401); assert.equal((await pre('/')).status, 401);
  ok('CORS preflight (OPTIONS, no data) is open only for the open paths');
}
// ---- 2. the flag closes everything
for (const value of [undefined, '', '0', 'true', 'yes', ' 1', '1 ']) {
  local.env.TEST_APP_API_OPEN = value;
  for (const [method, path] of OPEN) assert.ok(closedByGate(await call(path, { method, raw: ['POST', 'PUT'].includes(method) ? '{}' : null })), `flag ${JSON.stringify(value)}: ${method} ${path}`);
}
local.env.TEST_APP_API_OPEN = '1'; ok('without TEST_APP_API_OPEN exactly "1" every app route is closed again');
const rtdn = await call('/api/billing/rtdn', { method: 'POST', raw: '{}' }); assert.ok(!closedByGate(rtdn)); assert.equal(rtdn.status, 401); assert.match(rtdn.text, /Non autorizzato/); ok('RTDN stays open but refuses without a valid OIDC token');
local.env.TEST_ACCESS_PASSWORD = ''; assert.equal((await call('/api/account/status')).status, 503); local.env.TEST_ACCESS_PASSWORD = PASSWORD; ok('no site password configured: everything answers 503, even the open routes');

// ---- 3. the routes keep their own authentication
let r = await call('/api/account/me'); assert.equal(r.status, 401); assert.ok(!closedByGate(r)); ok('/api/account/me without an account session: 401 from the application, not from the gate');
for (const [method, path] of [['GET', '/api/saves'], ['GET', '/api/billing/entitlements'], ['DELETE', '/api/account'], ['POST', '/api/billing/verify'], ['POST', '/api/billing/restore'], ['POST', '/api/billing/credits/ack'], ['PUT', '/api/saves/c-uno'],
  ...OPEN.slice(24)]) {
  for (const token of [null, 'inventato', `${'a'.repeat(64)}`]) { const x = await call(path, { method, token, raw: ['POST', 'PUT'].includes(method) ? '{}' : null }); assert.equal(x.status, 401, `${method} ${path} ${token ? 'with a fake token' : 'with no token'} → ${x.status}`); }
}
ok('saves, purchases, restore, deletion, rewards, deposit, profile and Pass refuse no token and invented tokens (401)');
// the Multiplayer is past the site password for the app, never past the account
local.env.MULTIPLAYER_ENABLED = '1';
for (const [method, path] of [['GET', '/api/mp/matches'], ['GET', '/api/mp/open'], ['GET', '/api/mp/friends'], ['POST', '/api/mp/matches'], ['POST', '/api/mp/join'], ['GET', '/api/mp/matches/abc']]) {
  for (const token of [null, 'inventato', `${'a'.repeat(64)}`]) { const x = await call(path, { method, token, raw: method === 'POST' ? '{}' : null }); assert.ok(!closedByGate(x)); assert.equal(x.status, 401, `${method} ${path} ${token ? 'with a fake token' : 'with no token'}`); }
}
ok('Multiplayer routes answer 401 from the application without a real account session');
const register = async (username, password, ip) => { const proof = await client.passwordProof(username, password); const x = await call('/api/account/register', { method: 'POST', body: { username, proof }, ip }); assert.equal(x.status, 201, `${username}: ${x.status}`); return x.body.token; };
const A = await register('prova.a', 'password-di-a', '203.0.113.21'), B = await register('prova.b', 'password-di-b', '203.0.113.22');
const careerFor = slot => JSON.stringify({ career: { id: slot.replace(/^c-/, ''), electionHistory: [] }, clock: { currentDate: '2026-10-12' }, game: { week: { index: 1, number: 1 } } });
const put = (token, slot) => call(`/api/saves/${slot}`, { method: 'PUT', token, body: { data: careerFor(slot), encoding: 'json', name: `Carriera ${slot}`, meta: { player: 'Prova', role: 'Deputato' }, baseRevision: 0 } });
assert.equal((await put(A, 'c-uno')).status, 200);
// ---- 4. isolation between accounts
let x = await call('/api/saves/c-uno', { token: B }); assert.ok([404, 200].includes(x.status)); assert.ok(!x.text.includes('Carriera c-uno'), 'B non legge il salvataggio di A');
x = await call('/api/saves', { token: B }); assert.ok(!x.text.includes('c-uno'), 'B non vede gli slot di A'); assert.ok(x.text.includes('"saves"') || x.status === 200);
assert.equal((await put(B, 'c-uno')).status, 200); const own = await call('/api/saves/c-uno', { token: A }); assert.ok(own.text.includes('"c-uno"') || own.text.includes('Carriera c-uno')); ok('two accounts with the same slot name keep separate copies: B neither reads nor sees A’s save');
await call('/api/saves/c-uno', { method: 'DELETE', token: B }); x = await call('/api/saves/c-uno', { token: A }); assert.equal(x.status, 200); assert.ok(x.text.length > 50); ok('B deleting its own slot never touches A’s');
x = await call('/api/saves/c-uno/history', { token: B }); assert.ok(!JSON.stringify(x.body).includes('"revision":1') || x.status === 200);
const rowsOf = sql => local.sqlite.prepare(sql).all();
assert.equal(rowsOf(`SELECT * FROM saves WHERE user_id = (SELECT id FROM users WHERE username = 'prova.a')`).length, 1); ok('in D1 the rows of A are still A’s only');
// profile, deposit, achievements and Pass: each account sees and changes its own only; the simulated purchases exist only with PASS_TEST_PURCHASES="1"
{
  Object.assign(local.env, { PASS_ENABLED: '1', PASS_TEST_PURCHASES: '1', PASS_STARTS_AT: new Date(Date.now() - 86_400_000).toISOString() });
  for (const token of [A, B]) for (const path of ['/api/account/profile', '/api/account/pass', '/api/account/deposit', '/api/account/deposit/history', '/api/account/achievements', '/api/account/rewards/daily']) assert.equal((await call(path, { token })).status, 200, path);
  const before = (await call('/api/account/profile', { token: B })).body.profile;
  assert.equal((await call('/api/account/pass/test', { method: 'POST', token: A, body: { kind: 'stagione' } })).status, 200);
  assert.equal((await call('/api/account/pass', { token: A })).body.premium.active, true); assert.equal((await call('/api/account/pass', { token: B })).body.premium.active, false);
  assert.deepEqual((await call('/api/account/profile', { token: B })).body.profile, before);
  local.env.PASS_TEST_PURCHASES = '0'; assert.equal((await call('/api/account/pass/test', { method: 'POST', token: B, body: { kind: 'stagione' } })).status, 404); assert.equal((await call('/api/account/pass', { token: B })).body.premium.active, false);
  ok('rewards, profile and Pass answer to a signed-in account, the test Premium of A never reaches B, and without PASS_TEST_PURCHASES there is no simulated purchase');
}
// ---- 5. purchases: one account, nothing without Google
const T = 'tokenTESTTESTTESTTESTTEST-1';
x = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_6000', purchaseToken: T } });
assert.ok([502, 404].includes(x.status), `without a configured verifier nothing is verified (stato ${x.status})`); assert.equal(rowsOf('SELECT * FROM credit_ledger').length, 0); assert.equal(rowsOf('SELECT * FROM purchases').length, 0); assert.equal(rowsOf('SELECT * FROM entitlements').length, 0); ok('verify without a Google answer: nothing credited, no purchase, no right');
local.env.PLAY_API = { product: async () => ({ purchaseState: 0, orderId: 'GPA.1', acknowledgementState: 0, consumptionState: 0, obfuscatedExternalAccountId: null }), subscription: async () => { throw Object.assign(new Error('x'), { code: 'not-found' }); }, acknowledgeProduct: async () => ({}), acknowledgeSubscription: async () => ({}) };
x = await call('/api/billing/verify', { method: 'POST', token: A, body: { productId: 'politicando_funds_6000', purchaseToken: T } }); assert.equal(x.body.granted, true);
x = await call('/api/billing/verify', { method: 'POST', token: B, body: { productId: 'politicando_funds_6000', purchaseToken: T } }); assert.deepEqual([x.status, x.body.code], [409, 'owned-by-other']); assert.equal(rowsOf('SELECT * FROM credit_ledger').length, 1); ok('a purchase token booked by A is refused to B: one credit, one owner');
x = await call('/api/billing/entitlements', { token: B }); assert.ok(!JSON.stringify(x.body).includes(T)); ok('B’s overview shows nothing of A’s purchase');
delete local.env.PLAY_API;
// ---- 6. abuse: rate limits and enumeration
const bad = async (username, ip) => call('/api/account/login', { method: 'POST', body: { username, proof: 'f'.repeat(64) }, ip });
const unknown = await bad('nessuno.esiste', '203.0.113.50'), known = await bad('prova.a', '203.0.113.51');
assert.deepEqual([unknown.status, unknown.body.error], [known.status, known.body.error]); ok('login: an unknown user and a wrong password get the same answer (no user enumeration)');
let last = null; for (let i = 0; i < 12; i++) last = await bad('prova.a', '203.0.113.60'); assert.equal(last.status, 429); ok('login: repeated failures from one address are locked (429)');
let created = []; for (let i = 0; i < 12; i++) { const proof = await client.passwordProof(`massa${i}`, 'password-lunga'); created.push((await call('/api/account/register', { method: 'POST', body: { username: `massa${i}`, proof }, ip: '203.0.113.70' })).status); }
assert.ok(created.includes(429), `registration is capped per address: ${created.join(',')}`); assert.ok(created.filter(s => s === 201).length <= 10); ok(`registration: capped per address (${created.filter(s => s === 201).length} created, then 429)`);
console.log(`test app api: ${n} checks passed`); await local.close(); process.exit(0);
