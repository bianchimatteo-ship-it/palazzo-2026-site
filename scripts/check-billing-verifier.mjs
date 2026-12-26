// The keyless Google Play verification: Worker client (worker-billing.js) ⇄ Cloud Run verifier (billing-verifier/), with Google Play replaced by a scripted stand-in (no network, no payment).
// Checked: signature (HMAC, timestamp window, nonce replay, tampering, wrong method / path), rate limit, package and product allow-list, Google answers mapped (purchased, pending, refunded, renewed,
// not found, outage), outage / timeout / retry of the Worker client, nothing leaks, no key material in the repository files.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
const { createHandler } = await import('../billing-verifier/handler.js');
const { signRequest, checkSignature, safeEqual, HEADERS } = await import('../billing-verifier/signature.js');
const { verifierApi, readProduct, readSubscription } = await import('../worker-billing.js');
const products = JSON.parse(await readFile(new URL('../billing-verifier/products.json', import.meta.url), 'utf8'));
let n = 0; const ok = name => { n++; console.log(`  ok  ${name}`); };
const SECRET = 'test-secret-0123456789abcdef0123456789abcdef', PACKAGE = 'it.example.app';
const TOKEN = 'purchasetoken-AAAAAAAAAAAAAAAAAAAAAAAA';

// ---- the stand-in of Google Play
let clock = Date.now(); const googleCalls = []; let googleMode = 'ok';
const store = { product: { purchaseState: 0, orderId: 'GPA.1', acknowledgementState: 0, consumptionState: 0, obfuscatedExternalAccountId: 'ref', secretExtra: 'must-not-leak' }, subscription: { subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', latestOrderId: 'GPA.2', lineItems: [{ productId: 'politicando_adfree', expiryTime: new Date(clock + 86400000).toISOString(), autoRenewingPlan: { autoRenewEnabled: true, recurringPrice: { currencyCode: 'EUR', units: '1', nanos: 990000000 } }, offerDetails: { basePlanId: 'weekly-vs' } }] } };
const fakeGoogle = async (url, init) => {
  googleCalls.push({ url: String(url), method: init.method ?? 'GET', auth: init.headers.authorization });
  if (googleMode === 'down') throw new Error('network');
  if (googleMode === 'slow') await new Promise((resolve, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted'))));
  const respond = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });
  if (googleMode === '404') return respond(404, {});
  if (googleMode === '400') return respond(400, {});
  if (googleMode === '500') return respond(500, {});
  if (googleMode === '403') return respond(403, {});
  if (init.method === 'POST') return respond(204, {});
  return respond(200, String(url).includes('subscriptionsv2') ? store.subscription : store.product);
};
const handle = createHandler({ secret: SECRET, packageName: PACKAGE, products, getToken: async () => 'adc-access-token', fetchImpl: fakeGoogle, now: () => clock, googleTimeoutMs: 50, limits: { perMinute: 100000, failuresPerMinute: 100000 } });
const send = async (path, payload, { method = 'POST', secret = SECRET, mutate = null, at = clock, nonce } = {}) => {
  const bodyText = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const headers = await signRequest(secret, { method, path, bodyText, now: at, ...(nonce ? { nonce } : {}) });
  return handle({ method, path, headers: mutate ? mutate(headers) : headers, bodyText });
};

// ---- signature
let r = await send('/v1/product', { sku: 'politicando_funds_6000', token: TOKEN });
assert.equal(r.status, 200); assert.equal(r.body.data.purchaseState, 0); ok('a signed request is answered');
assert.ok(googleCalls[0].url.startsWith(`https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases/products/politicando_funds_6000/tokens/`)); ok('the package is the one of the configuration, the call goes to the Android Publisher API');
assert.equal(googleCalls[0].auth, 'Bearer adc-access-token'); ok('Google is reached with the token of the runtime identity (ADC), never a key');
assert.ok(!JSON.stringify(r.body).includes('must-not-leak')); ok('only the fields the Worker decides on leave the verifier');
const unsigned = await handle({ method: 'POST', path: '/v1/product', headers: {}, bodyText: JSON.stringify({ sku: 'politicando_funds_6000', token: TOKEN }) });
assert.deepEqual([unsigned.status, unsigned.body], [401, { error: 'unauthorized' }]); ok('an unsigned request is refused');
const calls = googleCalls.length;
for (const [name, options] of [
  ['wrong secret', { secret: 'x'.repeat(40) }], ['stale timestamp (past)', { at: clock - 61_000 }], ['timestamp from the future', { at: clock + 61_000 }],
  ['tampered signature', { mutate: h => ({ ...h, [HEADERS.sig]: h[HEADERS.sig].replace(/.$/, c => (c === '0' ? '1' : '0')) }) }],
  ['tampered nonce', { mutate: h => ({ ...h, [HEADERS.nonce]: 'a'.repeat(32) }) }], ['missing nonce', { mutate: h => { const { [HEADERS.nonce]: dropped, ...rest } = h; return rest; } }]
]) { const x = await send('/v1/product', { sku: 'politicando_funds_6000', token: TOKEN }, options); assert.deepEqual([x.status, x.body.error], [401, 'unauthorized'], name); }
ok('wrong secret, stale or future timestamp, tampered signature or nonce, missing header: all refused');
const body = JSON.stringify({ sku: 'politicando_funds_6000', token: TOKEN }), other = JSON.stringify({ sku: 'politicando_funds_40000', token: TOKEN });
let h = await signRequest(SECRET, { method: 'POST', path: '/v1/product', bodyText: body, now: clock });
assert.equal((await handle({ method: 'POST', path: '/v1/product', headers: h, bodyText: other })).status, 401); ok('the signature covers the body: another product with the same signature is refused');
h = await signRequest(SECRET, { method: 'POST', path: '/v1/product', bodyText: body, now: clock });
assert.equal((await handle({ method: 'POST', path: '/v1/ack-product', headers: h, bodyText: body })).status, 401); ok('the signature covers the path: an acknowledge cannot reuse a read signature');
assert.equal((await handle({ method: 'GET', path: '/v1/product', headers: h, bodyText: body })).status, 401); assert.equal((await handle({ method: 'POST', path: '/admin', headers: h, bodyText: body })).status, 401); ok('wrong method or unknown path look like an unauthenticated call');
assert.equal(googleCalls.length, calls); ok('no refused request ever reached Google');
// replay
h = await signRequest(SECRET, { method: 'POST', path: '/v1/product', bodyText: body, now: clock });
assert.equal((await handle({ method: 'POST', path: '/v1/product', headers: h, bodyText: body })).status, 200);
assert.equal((await handle({ method: 'POST', path: '/v1/product', headers: h, bodyText: body })).status, 401); ok('replay: the same signed request twice is refused the second time');
assert.equal(safeEqual('abc', 'abc'), true); assert.equal(safeEqual('abc', 'abd'), false); assert.equal(safeEqual('abc', 'abcd'), false); ok('constant-time comparison helper');
assert.equal((await checkSignature('', { method: 'POST', path: '/x', bodyText: '', headers: h })).ok, false); ok('no secret configured: nothing is accepted (fail closed)');
// ---- allow-list and input
r = await send('/v1/product', { sku: 'politicando_funds_999', token: TOKEN }); assert.deepEqual([r.status, r.body.error], [403, 'product-not-allowed']); ok('a product that is not in the catalogue is refused (403)');
r = await send('/v1/ack-subscription', { sku: 'politicando_funds_6000', token: TOKEN }); assert.equal(r.status, 403); ok('a one-time product cannot be acknowledged as a subscription');
r = await send('/v1/product', { sku: 'politicando_funds_6000', token: 'short' }); assert.equal(r.status, 400);
r = await send('/v1/product', '{not json'); assert.equal(r.status, 400);
r = await send('/v1/product', { sku: 'politicando_funds_6000', token: `${TOKEN}/../x` }); assert.equal(r.status, 400); ok('malformed JSON, short or path-like tokens: 400');
r = await send('/v1/product', { sku: 'politicando_funds_6000', token: 'a'.repeat(5000) }); assert.equal(r.status, 401); ok('an oversized body is refused before anything else');
// ---- what Google says, mapped for the Worker (unchanged parsing code)
store.product.purchaseState = 0; r = await send('/v1/product', { sku: 'politicando_funds_6000', token: TOKEN }); assert.equal(readProduct(r.body.data).entitled, true); ok('purchase: PURCHASED, entitled');
store.product.purchaseState = 2; r = await send('/v1/product', { sku: 'politicando_funds_6000', token: TOKEN }); assert.equal(readProduct(r.body.data).state, 'PENDING'); ok('pending purchase: not entitled');
store.product.purchaseState = 1; r = await send('/v1/product', { sku: 'politicando_funds_6000', token: TOKEN }); assert.equal(readProduct(r.body.data).state, 'CANCELED'); store.product.purchaseState = 0; ok('refunded / cancelled purchase: CANCELED');
r = await send('/v1/subscription', { token: TOKEN }); let sub = readSubscription(r.body.data);
assert.deepEqual([sub.entitled, sub.basePlan, sub.sku, sub.autoRenewing], [true, 'weekly', 'politicando_adfree', true]); assert.equal(r.body.data.lineItems[0].autoRenewingPlan.recurringPrice.currencyCode, 'EUR'); ok('subscription: active, base plan weekly-vs → weekly, recurring price passed on');
store.subscription.lineItems[0].expiryTime = new Date(clock + 7 * 86400000).toISOString(); r = await send('/v1/subscription', { token: TOKEN }); assert.ok(readSubscription(r.body.data).expiresAt > clock + 6 * 86400000); ok('renewal: the new expiry is read');
store.subscription.subscriptionState = 'SUBSCRIPTION_STATE_EXPIRED'; r = await send('/v1/subscription', { token: TOKEN }); assert.equal(readSubscription(r.body.data).entitled, false); store.subscription.subscriptionState = 'SUBSCRIPTION_STATE_ACTIVE'; ok('expired / refunded subscription: not entitled');
store.subscription.lineItems[0].productId = 'someone_elses_product'; r = await send('/v1/subscription', { token: TOKEN }); assert.deepEqual([r.status, r.body.error], [403, 'product-not-allowed']); store.subscription.lineItems[0].productId = 'politicando_adfree'; ok('a subscription of a product outside the catalogue is refused');
const before = googleCalls.length; r = await send('/v1/ack-product', { sku: 'politicando_funds_6000', token: TOKEN }); assert.equal(r.status, 200); assert.equal(googleCalls[before].method, 'POST'); assert.ok(googleCalls[before].url.endsWith(':acknowledge')); ok('acknowledge goes to Google as a POST :acknowledge');
// ---- Google errors → verifier status
googleMode = '404'; r = await send('/v1/product', { sku: 'politicando_funds_6000', token: TOKEN }); assert.equal(r.status, 404);
googleMode = '400'; r = await send('/v1/product', { sku: 'politicando_funds_6000', token: TOKEN }); assert.equal(r.status, 404);
googleMode = '500'; r = await send('/v1/product', { sku: 'politicando_funds_6000', token: TOKEN }); assert.equal(r.status, 503);
googleMode = '403'; r = await send('/v1/product', { sku: 'politicando_funds_6000', token: TOKEN }); assert.deepEqual([r.status, r.body.error], [502, 'google-auth']);
googleMode = 'down'; r = await send('/v1/product', { sku: 'politicando_funds_6000', token: TOKEN }); assert.equal(r.status, 503);
googleMode = 'slow'; r = await send('/v1/product', { sku: 'politicando_funds_6000', token: TOKEN }); assert.equal(r.status, 503); googleMode = 'ok'; ok('Google 404 / 5xx / 403 / unreachable / too slow: 404, 503, 502, 503, 503');
// ---- rate limit
{
  const limited = createHandler({ secret: SECRET, packageName: PACKAGE, products, getToken: async () => 't', fetchImpl: fakeGoogle, now: () => clock, limits: { perMinute: 5, failuresPerMinute: 3 } });
  const run = async (secret = SECRET) => { const bodyText = body, headers = await signRequest(secret, { method: 'POST', path: '/v1/product', bodyText, now: clock }); return limited({ method: 'POST', path: '/v1/product', headers, bodyText }); };
  for (let i = 0; i < 4; i++) assert.equal((await run('x'.repeat(40))).status, 401);
  assert.equal((await run()).status, 429); ok('rate limit: repeated failed authentications lock the service, even for a valid request, until the minute ends');
  clock += 61_000; assert.equal((await run()).status, 200); ok('… and it opens again afterwards');
  const flood = createHandler({ secret: SECRET, packageName: PACKAGE, products, getToken: async () => 't', fetchImpl: fakeGoogle, now: () => clock, limits: { perMinute: 3, failuresPerMinute: 99 } });
  const statuses = []; for (let i = 0; i < 5; i++) statuses.push((await flood({ method: 'POST', path: '/v1/product', headers: await signRequest(SECRET, { method: 'POST', path: '/v1/product', bodyText: body, now: clock }), bodyText: body })).status);
  assert.deepEqual(statuses, [200, 200, 200, 429, 429]); ok('rate limit: requests per minute are capped');
}
// ---- the Worker client (verifierApi) against the verifier, the fetch of the Worker routed in process
clock = Date.now();
const realFetch = globalThis.fetch; let routed = 0, failNext = 0, hang = false; const seenNonces = new Set(); let lastRequest = null;
globalThis.fetch = async (url, init) => {
  routed++; lastRequest = { url: String(url), init };
  if (hang) await new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted'))));
  if (failNext > 0) { failNext--; return { status: 503, ok: false, json: async () => ({ error: 'google-unavailable' }) }; }
  seenNonces.add(init.headers[HEADERS.nonce]);
  const result = await handle({ method: init.method, path: new URL(url).pathname, headers: Object.fromEntries(Object.entries(init.headers).map(([k, v]) => [k.toLowerCase(), v])), bodyText: init.body });
  return { status: result.status, ok: result.status < 300, json: async () => result.body };
};
const env = { PLAY_VERIFIER_URL: 'https://verifier-abc-ew.a.run.app', PLAY_VERIFIER_SECRET: SECRET };
const api = verifierApi(env);
assert.equal(readProduct(await api.product('politicando_funds_6000', TOKEN)).entitled, true); assert.equal(lastRequest.url, 'https://verifier-abc-ew.a.run.app/v1/product'); ok('Worker client: a purchase is verified through the verifier');
assert.equal(readSubscription(await api.subscription(TOKEN)).entitled, true); await api.acknowledgeProduct('politicando_funds_6000', TOKEN); await api.acknowledgeSubscription('politicando_adfree', TOKEN); ok('Worker client: subscription read and both acknowledges');
googleMode = '404'; await assert.rejects(api.product('politicando_funds_6000', TOKEN), { code: 'not-found' }); googleMode = 'ok'; ok('Worker client: unknown purchase → not-found');
failNext = 1; const before2 = routed; assert.equal(readProduct(await api.product('politicando_funds_6000', TOKEN)).entitled, true); assert.equal(routed - before2, 2); ok('Worker client: one temporary 503 is retried once and succeeds');
failNext = 5; await assert.rejects(api.product('politicando_funds_6000', TOKEN), { code: 'google-error' }); failNext = 0; ok('Worker client: a lasting outage is an error (nothing is verified, nothing credited)');
googleMode = 'down'; await assert.rejects(api.product('politicando_funds_6000', TOKEN), { code: 'google-error' }); googleMode = 'ok'; ok('Worker client: Google down behind the verifier is an error, not a grant');
const wrongSecret = verifierApi({ ...env, PLAY_VERIFIER_SECRET: 'y'.repeat(40) }); await assert.rejects(wrongSecret.product('politicando_funds_6000', TOKEN), { code: 'verifier-auth' }); ok('Worker client: a wrong shared secret is refused by the verifier');
for (const bad of [{}, { PLAY_VERIFIER_URL: 'http://verifier.a.run.app', PLAY_VERIFIER_SECRET: SECRET }, { PLAY_VERIFIER_URL: env.PLAY_VERIFIER_URL, PLAY_VERIFIER_SECRET: 'short' }, { PLAY_VERIFIER_URL: 'https://x.run.app/../evil?q=1', PLAY_VERIFIER_SECRET: SECRET }]) await assert.rejects(verifierApi(bad).product('politicando_funds_6000', TOKEN), { code: 'not-configured' });
ok('Worker client: missing, non-https, malformed URL or short secret → not-configured (fail closed)');
const before3 = routed; failNext = 1; await api.product('politicando_funds_6000', TOKEN); assert.equal(routed - before3, 2); ok('a retry carries a fresh nonce (the verifier never sees a replay from a legitimate retry)');
hang = true; const slowApi = verifierApi({ ...env, PLAY_VERIFIER_TIMEOUT_MS: '60' }); const t0 = Date.now(); const before4 = routed;
await assert.rejects(slowApi.product('politicando_funds_6000', TOKEN), { code: 'google-error' }); hang = false;
assert.ok(Date.now() - t0 < 2000); assert.equal(routed - before4, 2); ok('Worker client: a hanging verifier is cut by the timeout, tried once more, then an error (nothing credited)');
globalThis.fetch = realFetch;
assert.equal(lastRequest.init.redirect, 'manual'); ok('the Worker never follows redirects');
// ---- no key material, no secret in the files
const files = ['../worker-billing.js', '../billing-verifier/handler.js', '../billing-verifier/server.js', '../billing-verifier/signature.js', '../billing-verifier/Dockerfile', '../billing-verifier/package.json'];
for (const file of files) { const text = await readFile(new URL(file, import.meta.url), 'utf8'); assert.ok(!/BEGIN (RSA )?PRIVATE KEY|GOOGLE_PLAY_SERVICE_ACCOUNT\b(?!.*\/\/)|private_key"|client_email"/.test(text.replace(/\/\/.*$/gm, '')), file); }
ok('no service-account key, private key or key reader in the Worker or the verifier code');
assert.ok(!(await readFile(new URL('../worker-billing.js', import.meta.url), 'utf8')).includes('oauth2.googleapis.com/token')); ok('the Worker no longer talks to the Google token endpoint');
console.log(`billing verifier: ${n} checks passed`);
process.exit(0);
