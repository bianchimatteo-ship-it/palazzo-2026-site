// Apple side of the purchases (StoreKit 2 → this Worker). What is here: the cryptographic check of Apple's signed data (JWS with the certificate chain of the header, up to the pinned Apple Root CA - G3),
// the App Store Server API client (ES256 token from the Cloudflare Secrets), the reduction of a transaction to the same shape the Google side uses (so that worker-billing.js grants it with the same code),
// and the App Store Server Notifications V2. Nothing the client says is believed: a signed transaction is only an INTRODUCTION; its signature, bundle id, product, environment and account are checked and,
// when the API credentials exist, the authoritative state is asked to Apple. Secrets (never in the repository): APPLE_IAP_ISSUER_ID, APPLE_IAP_KEY_ID, APPLE_IAP_PRIVATE_KEY (the .p8 text).
// Variables: APPLE_BUNDLE_ID (default it.politicando2026.app), APPLE_APP_ID (default 6835582269). Sandbox (TestFlight, App Review) and Production are both accepted; Xcode local transactions never are.
import { APPLE_BUNDLE_ID, STORE_APPLE, KIND, knownStoreProduct } from './src/data/billing-catalog.js';

export const APPLE_APP_ID = '6835582269';
// Apple Root CA - G3 (SHA-256 63343ABF…3E9179, valid until 2039-04-30): the ONLY trust anchor. Published at https://www.apple.com/certificateauthority/ .
const APPLE_ROOT_G3 = 'MIICQzCCAcmgAwIBAgIILcX8iNLFS5UwCgYIKoZIzj0EAwMwZzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEczMSYwJAYDVQQLDB1BcHBsZSBDZXJ0aWZpY2F0aW9uIEF1dGhvcml0eTETMBEGA1UECgwKQXBwbGUgSW5jLjELMAkGA1UEBhMCVVMwHhcNMTQwNDMwMTgxOTA2WhcNMzkwNDMwMTgxOTA2WjBnMRswGQYDVQQDDBJBcHBsZSBSb290IENBIC0gRzMxJjAkBgNVBAsMHUFwcGxlIENlcnRpZmljYXRpb24gQXV0aG9yaXR5MRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYDVQQGEwJVUzB2MBAGByqGSM49AgEGBSuBBAAiA2IABJjpLz1AcqTtkyJygRMc3RCV8cWjTnHcFBbZDuWmBSp3ZHtfTjjTuxxEtX/1H7YyYl3J6YRbTzBPEVoA/VhYDKX1DyxNB0cTddqXl5dvMVztK517IDvYuVTZXpmkOlEKMaNCMEAwHQYDVR0OBBYEFLuw3qFYM4iapIqZ3r6966/ayySrMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49BAMDA2gAMGUCMQCD6cHEFl4aXTQY2e3v9GwOAEZLuN+yRhHFD/3meoyhpmvOwgPUnPWTxnS4at+qIxUCMG1mihDK1A3UT82NQz60imOlM27jbdoXt2QfyFMm+YhidDkLF1vLUagM6BgD56KyKA==';
const encoder = new TextEncoder();
const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
export const sha256Hex = async text => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text))));
const fromB64 = text => Uint8Array.from(atob(String(text)), c => c.charCodeAt(0));
const fromB64url = text => fromB64(String(text).replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(String(text).length / 4) * 4, '='));
const b64url = input => { const bytes = typeof input === 'string' ? encoder.encode(input) : new Uint8Array(input); let t = ''; for (const b of bytes) t += String.fromCharCode(b); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fail = (message, code) => Object.assign(new Error(message), { code });

// ---------- identifiers ----------
export const appleHash = id => sha256Hex(`apple|${id}`);   // never equal to a Google hash (different prefix)
// The key that identifies a purchase: a subscription or a non-consumable is ONE purchase for its original transaction; every consumable transaction is its own.
export const appleKeyOf = tx => (['Consumable', 'Non-Renewing Subscription'].includes(tx.type) ? tx.transactionId : tx.originalTransactionId ?? tx.transactionId);
// The reference the game gives StoreKit as appAccountToken (a UUID): derived from the account, not reversible, never the account id.
export async function appleAccountToken(userId) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(`apple-account|${userId}`))).slice(0, 16);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = hex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// ---------- DER / X.509, only what the chain check needs ----------
function tlv(b, o) { const tag = b[o]; let len = b[o + 1], h = 2; if (len & 0x80) { const n = len & 0x7f; len = 0; for (let i = 0; i < n; i++) len = (len * 256) + b[o + 2 + i]; h = 2 + n; } return { tag, o, s: o + h, e: o + h + len }; }
const kids = (b, node) => { const out = []; for (let o = node.s; o < node.e;) { const c = tlv(b, o); out.push(c); o = c.e; } return out; };
const timeOf = (b, node) => { const t = new TextDecoder().decode(b.slice(node.s, node.e)); const g = node.tag === 0x18; const y = g ? Number(t.slice(0, 4)) : (Number(t.slice(0, 2)) >= 50 ? 1900 : 2000) + Number(t.slice(0, 2)); const r = g ? t.slice(4) : t.slice(2); return Date.UTC(y, Number(r.slice(0, 2)) - 1, Number(r.slice(2, 4)), Number(r.slice(4, 6)), Number(r.slice(6, 8)), Number(r.slice(8, 10))); };
const includes = (b, needle) => { outer: for (let i = 0; i + needle.length <= b.length; i++) { for (let j = 0; j < needle.length; j++) if (b[i + j] !== needle[j]) continue outer; return true; } return false; };
const OID_P256 = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07], OID_P384 = [0x2b, 0x81, 0x04, 0x00, 0x22];
const OID_LEAF = [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x63, 0x64, 0x06, 0x0b, 0x01];   // 1.2.840.113635.100.6.11.1 (the signing leaf)
const OID_INTERMEDIATE = [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x63, 0x64, 0x06, 0x02, 0x01];   // 1.2.840.113635.100.6.2.1 (the WWDR intermediate)
function parseCert(der) {
  const top = tlv(der, 0), [tbs, sigAlg, sig] = kids(der, top), t = kids(der, tbs), i = t[0].tag === 0xa0 ? 1 : 0;
  const validity = kids(der, t[i + 3]), spki = t[i + 5];
  const spkiBytes = der.slice(spki.o, spki.e);
  const curve = includes(spkiBytes, OID_P384) ? 'P-384' : includes(spkiBytes, OID_P256) ? 'P-256' : null;
  return { der, tbs: der.slice(tbs.o, tbs.e), spki: spkiBytes, curve, hash: der[sigAlg.e - 1] === 0x03 ? 'SHA-384' : 'SHA-256', sig: der.slice(sig.s + 1, sig.e), notBefore: timeOf(der, validity[0]), notAfter: timeOf(der, validity[1]), issuer: der.slice(t[i + 2].o, t[i + 2].e), subject: der.slice(t[i + 4].o, t[i + 4].e) };
}
const same = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);
function rawSignature(der, size) {
  const [r, s] = kids(der, tlv(der, 0)), pad = n => { let v = der.slice(n.s, n.e); while (v.length > size && v[0] === 0) v = v.slice(1); const out = new Uint8Array(size); out.set(v, size - v.length); return out; };
  const out = new Uint8Array(size * 2); out.set(pad(r), 0); out.set(pad(s), size); return out;
}
async function certKey(cert, usages = ['verify']) { return crypto.subtle.importKey('spki', cert.spki, { name: 'ECDSA', namedCurve: cert.curve }, false, usages); }
async function signedBy(cert, issuer) {
  if (!cert.curve || !issuer.curve || !same(cert.issuer, issuer.subject)) return false;
  return crypto.subtle.verify({ name: 'ECDSA', hash: cert.hash }, await certKey(issuer), rawSignature(cert.sig, issuer.curve === 'P-384' ? 48 : 32), cert.tbs);
}
const roots = env => (env?.APPLE_ROOT_CERTS ? JSON.parse(env.APPLE_ROOT_CERTS) : [APPLE_ROOT_G3]).map(text => parseCert(fromB64(text)));

// Verifies a JWS signed by Apple and returns its payload. Fails closed: any doubt throws.
// x5c = [leaf, intermediate, root]: the root must BE a pinned root, the intermediate must be signed by it and carry Apple's intermediate marker, the leaf by the intermediate and carry the leaf marker;
// every certificate must be valid at `at` (the signing time of the payload, or now); then the JWS signature is checked with the leaf key.
export async function verifyAppleJws(jws, env, { now = Date.now() } = {}) {
  const parts = String(jws ?? '').split('.');
  if (parts.length !== 3 || parts.some(p => !/^[\w-]+$/.test(p))) throw fail('JWS non valido', 'jws');
  let head, payload;
  try { head = JSON.parse(new TextDecoder().decode(fromB64url(parts[0]))); payload = JSON.parse(new TextDecoder().decode(fromB64url(parts[1]))); } catch { throw fail('JWS non valido', 'jws'); }
  if (head.alg !== 'ES256' || !Array.isArray(head.x5c) || head.x5c.length !== 3) throw fail('Catena di certificati non valida', 'chain');
  const [leaf, inter, root] = head.x5c.map(text => parseCert(fromB64(text)));
  const pinned = roots(env), at = Number(payload.signedDate) || now;
  if (!pinned.some(candidate => same(candidate.der, root.der))) throw fail('Radice non attendibile', 'chain');
  for (const cert of [leaf, inter, root]) if (at < cert.notBefore || at > cert.notAfter) throw fail('Certificato non valido alla data della firma', 'chain');
  if (!(await signedBy(inter, root)) || !(await signedBy(leaf, inter)) || !includes(inter.der, OID_INTERMEDIATE) || !includes(leaf.der, OID_LEAF)) throw fail('Catena di certificati non valida', 'chain');
  if (leaf.curve !== 'P-256') throw fail('Chiave non valida', 'chain');
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await certKey(leaf), fromB64url(parts[2]), encoder.encode(`${parts[0]}.${parts[1]}`));
  if (!ok) throw fail('Firma non valida', 'signature');
  return payload;
}

// ---------- App Store Server API ----------
const apiHost = environment => (environment === 'Sandbox' ? 'https://api.storekit-sandbox.itunes.apple.com' : 'https://api.storekit.itunes.apple.com');
let tokenCache = null;
async function apiToken(env) {
  if (tokenCache && tokenCache.until > Date.now() + 60_000) return tokenCache.token;
  if (!env.APPLE_IAP_ISSUER_ID || !env.APPLE_IAP_KEY_ID || !env.APPLE_IAP_PRIVATE_KEY) throw fail('Credenziali Apple non configurate', 'not-configured');
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: env.APPLE_IAP_KEY_ID, typ: 'JWT' })), claims = b64url(JSON.stringify({ iss: env.APPLE_IAP_ISSUER_ID, iat: now, exp: now + 1500, aud: 'appstoreconnect-v1', bid: env.APPLE_BUNDLE_ID || APPLE_BUNDLE_ID }));
  const pem = String(env.APPLE_IAP_PRIVATE_KEY).replace(/-----[A-Z ]+-----|\s/g, '');
  const key = await crypto.subtle.importKey('pkcs8', fromB64(pem), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, encoder.encode(`${head}.${claims}`));
  tokenCache = { token: `${head}.${claims}.${b64url(sig)}`, until: Date.now() + 1400_000 };
  return tokenCache.token;
}
async function apiGet(env, environment, path) {
  const response = await fetch(`${apiHost(environment)}${path}`, { headers: { authorization: `Bearer ${await apiToken(env)}` } });
  if (response.status === 404) throw fail('Transazione non trovata', 'not-found');
  if (!response.ok) throw fail('App Store Server API non disponibile', 'apple-error');
  return response.json().catch(() => ({}));
}
const realApi = env => ({
  transaction: (id, environment) => apiGet(env, environment, `/inApps/v1/transactions/${encodeURIComponent(id)}`),
  subscription: (id, environment) => apiGet(env, environment, `/inApps/v1/subscriptions/${encodeURIComponent(id)}`)
});
export const appleApi = env => env.APPLE_API ?? realApi(env);
export const appleConfigured = env => Boolean(env.APPLE_API || (env.APPLE_IAP_ISSUER_ID && env.APPLE_IAP_KEY_ID && env.APPLE_IAP_PRIVATE_KEY));

// ---------- from a transaction to the shape worker-billing.js grants ----------
const SUB_STATUS = { 1: 'ACTIVE', 2: 'EXPIRED', 3: 'BILLING_RETRY', 4: 'GRACE', 5: 'REVOKED' };
export function normalizeApple(tx, { renewal = null, status = null, notificationType = null, subtype = null, now = Date.now() } = {}) {
  const hit = knownStoreProduct(STORE_APPLE, tx.productId);
  const sub = hit?.product.kind === KIND.SUBSCRIPTION;
  const code = SUB_STATUS[status] ?? null;
  let state, entitled = false, grace = false, expiresAt = Number(tx.expiresDate) || null;
  const revoked = Boolean(tx.revocationDate) || code === 'REVOKED' || notificationType === 'REFUND' || notificationType === 'REVOKE';
  if (revoked) state = 'CANCELED';
  else if (!sub) { state = 'PURCHASED'; entitled = true; }
  else {
    const graceUntil = Number(renewal?.gracePeriodExpiresDate) || null;
    if (code === 'GRACE' || (notificationType === 'DID_FAIL_TO_RENEW' && subtype === 'GRACE_PERIOD') || (graceUntil && graceUntil > now)) { state = 'PURCHASED'; entitled = true; grace = true; if (graceUntil) expiresAt = graceUntil; }
    else if (code === 'BILLING_RETRY' || notificationType === 'DID_FAIL_TO_RENEW') state = 'ON_HOLD';
    else if (code === 'EXPIRED' || notificationType === 'EXPIRED' || (expiresAt && expiresAt <= now)) state = 'EXPIRED';
    else { state = 'PURCHASED'; entitled = Boolean(!expiresAt || expiresAt > now); if (!entitled) state = 'EXPIRED'; }
  }
  return { state, entitled, grace, acknowledged: true, consumed: false, orderId: String(tx.transactionId ?? '').slice(0, 64) || null, accountRef: tx.appAccountToken ? String(tx.appAccountToken).toLowerCase() : null, expiresAt: sub ? expiresAt : null, purchasedAt: Number(tx.purchaseDate) || null, autoRenewing: sub ? renewal?.autoRenewStatus === 1 : null, basePlan: hit?.basePlan ?? null, sku: tx.productId };
}

// Checks a signed transaction against what this app sells and returns it (decoded) or throws. `expected` = { productId }.
export async function checkTransaction(env, jws, expected = {}) {
  const tx = await verifyAppleJws(jws, env);
  if (tx.bundleId !== (env.APPLE_BUNDLE_ID || APPLE_BUNDLE_ID)) throw fail('Bundle ID non valido', 'bundle');
  if (tx.environment !== 'Production' && tx.environment !== 'Sandbox') throw fail('Ambiente non valido', 'environment');
  if (!knownStoreProduct(STORE_APPLE, tx.productId) || (expected.productId && tx.productId !== expected.productId)) throw fail('Prodotto non valido', 'product');
  if (!tx.transactionId || !tx.originalTransactionId) throw fail('Transazione non valida', 'transaction');
  return tx;
}
// The authoritative state, from Apple (the API) when it is configured. Returns { tx, renewal, status } verified.
export async function authoritative(env, tx) {
  const api = appleApi(env);
  if (knownStoreProduct(STORE_APPLE, tx.productId).product.kind === KIND.SUBSCRIPTION) {
    const out = await api.subscription(tx.originalTransactionId, tx.environment);
    for (const group of out?.data ?? []) for (const last of group.lastTransactions ?? []) {
      if (last.originalTransactionId !== tx.originalTransactionId) continue;
      const fresh = await checkTransaction(env, last.signedTransactionInfo, { productId: undefined });
      const renewal = last.signedRenewalInfo ? await verifyAppleJws(last.signedRenewalInfo, env) : null;
      return { tx: fresh, renewal, status: last.status };
    }
    throw fail('Abbonamento non trovato', 'not-found');
  }
  const out = await api.transaction(tx.transactionId, tx.environment);
  const fresh = await checkTransaction(env, out?.signedTransactionInfo, { productId: tx.productId });
  if (fresh.transactionId !== tx.transactionId) throw fail('Transazione non coincidente', 'transaction');
  return { tx: fresh, renewal: null, status: null };
}
