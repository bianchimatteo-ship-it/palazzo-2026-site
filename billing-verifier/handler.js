// The verifier: asks Google Play (Android Publisher API) about ONE purchase and answers with what Google says. It credits, grants and stores NOTHING: the Worker decides.
// Every request is refused unless it carries a valid HMAC signature (signature.js), a fresh timestamp and a nonce never seen. The package is the one of the configuration, never the one of the request;
// the product must be in products.json. Google is reached with the credentials of the Cloud Run service account (Application Default Credentials: no key file anywhere).
import { checkSignature, WINDOW_MS } from './signature.js';

const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';
const MAX_BODY = 4096;
const TOKEN = /^[A-Za-z0-9._\-]{20,600}$/;
const reply = (status, body) => ({ status, body });
const DENIED = reply(401, { error: 'unauthorized' });   // the same answer whatever is wrong with an unauthenticated request

// Only the fields the Worker decides on go back (nothing else of the purchase leaves this service).
const pick = (source, keys) => Object.fromEntries(keys.filter(key => source?.[key] !== undefined).map(key => [key, source[key]]));
export const shapeProduct = data => pick(data, ['purchaseState', 'consumptionState', 'acknowledgementState', 'orderId', 'obfuscatedExternalAccountId', 'purchaseType', 'regionCode', 'purchaseTimeMillis']);
export const shapeSubscription = data => ({
  ...pick(data, ['subscriptionState', 'latestOrderId', 'acknowledgementState', 'regionCode', 'testPurchase']),
  externalAccountIdentifiers: pick(data?.externalAccountIdentifiers, ['obfuscatedExternalAccountId']),
  lineItems: (data?.lineItems ?? []).slice(0, 4).map(line => ({ productId: line.productId, expiryTime: line.expiryTime, autoRenewingPlan: pick(line.autoRenewingPlan, ['autoRenewEnabled', 'recurringPrice']), offerDetails: pick(line.offerDetails, ['basePlanId', 'offerId']) }))
});

export function createHandler({ secret, packageName, products, getToken, fetchImpl = fetch, now = () => Date.now(), googleTimeoutMs = 8000, limits = {} }) {
  const maxPerMinute = limits.perMinute ?? 120, maxFailuresPerMinute = limits.failuresPerMinute ?? 10;
  const allowedProducts = new Set(products.products), allowedSubscriptions = new Set(products.subscriptions);
  const nonces = new Map();                    // nonce → expiry (replay protection; per instance, see docs: the service runs with ONE instance at most)
  let windowStart = 0, requests = 0, failures = 0;
  const tick = () => { const t = now(); if (t - windowStart >= 60_000) { windowStart = t; requests = 0; failures = 0; } };

  async function google(path, init = {}) {
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), googleTimeoutMs);
    try {
      const response = await fetchImpl(`${API}/${packageName}/${path}`, { ...init, signal: controller.signal, redirect: 'manual', headers: { authorization: `Bearer ${await getToken()}`, 'content-type': 'application/json' } });
      if (response.status === 400 || response.status === 404 || response.status === 410)   // Google answers 400 for a token it does not know
         return { error: reply(404, { error: 'not-found' }) };
      if (response.status === 401 || response.status === 403) return { error: reply(502, { error: 'google-auth' }) };
      if (response.status === 429 || response.status >= 500) return { error: reply(503, { error: 'google-unavailable' }) };
      if (!response.ok) return { error: reply(502, { error: 'google-error' }) };
      return { data: response.status === 204 ? {} : await response.json().catch(() => ({})) };
    } catch { return { error: reply(503, { error: 'google-unavailable' }) }; }
    finally { clearTimeout(timer); }
  }

  const operations = {
    '/v1/product': async ({ sku, token }) => { const r = await google(`purchases/products/${encodeURIComponent(sku)}/tokens/${encodeURIComponent(token)}`); return r.error ?? reply(200, { ok: true, data: shapeProduct(r.data) }); },
    '/v1/subscription': async ({ token }) => {
      const r = await google(`purchases/subscriptionsv2/tokens/${encodeURIComponent(token)}`); if (r.error) return r.error;
      const data = shapeSubscription(r.data);
      if (!data.lineItems.length || data.lineItems.some(line => !allowedSubscriptions.has(line.productId))) return reply(403, { error: 'product-not-allowed' });
      return reply(200, { ok: true, data });
    },
    '/v1/ack-product': async ({ sku, token }) => { const r = await google(`purchases/products/${encodeURIComponent(sku)}/tokens/${encodeURIComponent(token)}:acknowledge`, { method: 'POST', body: '{}' }); return r.error ?? reply(200, { ok: true, data: {} }); },
    '/v1/ack-subscription': async ({ sku, token }) => { const r = await google(`purchases/subscriptions/${encodeURIComponent(sku)}/tokens/${encodeURIComponent(token)}:acknowledge`, { method: 'POST', body: '{}' }); return r.error ?? reply(200, { ok: true, data: {} }); }
  };
  const needsSku = path => path !== '/v1/subscription';

  return async function handle({ method, path, headers, bodyText }) {
    tick();
    requests += 1;
    if (requests > maxPerMinute || failures > maxFailuresPerMinute) return reply(429, { error: 'rate-limited' });
    if (method !== 'POST' || !operations[path]) { failures += 1; return DENIED; }          // unknown routes look exactly like an unauthenticated call
    if ((bodyText ?? '').length > MAX_BODY) { failures += 1; return DENIED; }
    const auth = await checkSignature(secret, { method, path, bodyText, headers }, { now: now(), windowMs: WINDOW_MS });
    if (!auth.ok) { failures += 1; return DENIED; }
    const t = now();
    for (const [nonce, until] of nonces) if (until <= t) nonces.delete(nonce);
    if (nonces.has(auth.nonce) || nonces.size >= 5000) return reply(401, { error: 'unauthorized' });   // replay (or memory full: refuse, never accept)
    nonces.set(auth.nonce, t + 2 * WINDOW_MS);
    let input; try { input = JSON.parse(bodyText); } catch { return reply(400, { error: 'bad-request' }); }
    const sku = String(input?.sku ?? ''), token = String(input?.token ?? '');
    if (!TOKEN.test(token)) return reply(400, { error: 'bad-request' });
    if (needsSku(path)) {
      const allowed = path === '/v1/ack-subscription' ? allowedSubscriptions : allowedProducts;
      if (!allowed.has(sku)) return reply(403, { error: 'product-not-allowed' });
    }
    return operations[path]({ sku, token });
  };
}
