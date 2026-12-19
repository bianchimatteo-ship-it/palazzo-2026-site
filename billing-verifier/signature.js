// Request signature between the Worker and the Cloud Run verifier. ONE file, used by both sides (the Worker imports it from here, the container copies it): only WebCrypto, so it runs in Node and in Workers.
//   signature = HMAC-SHA256(secret, "pv1\n<timestamp ms>\n<nonce>\n<METHOD>\n<path>\n<sha256 hex of the body>")
//   headers: x-pv-ts, x-pv-nonce, x-pv-sig (hex). The window is short, the nonce is single use (the verifier remembers it), the comparison is constant time.
const encoder = new TextEncoder();
export const SIGNATURE_VERSION = 'pv1';
export const WINDOW_MS = 60_000;
export const HEADERS = Object.freeze({ ts: 'x-pv-ts', nonce: 'x-pv-nonce', sig: 'x-pv-sig' });
const toHex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
export const sha256Hex = async text => toHex(await crypto.subtle.digest('SHA-256', encoder.encode(String(text))));
export const newNonce = () => toHex(crypto.getRandomValues(new Uint8Array(16)));
async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(String(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(message)));
}
export const canonical = ({ ts, nonce, method, path, bodyHash }) => [SIGNATURE_VERSION, ts, nonce, String(method).toUpperCase(), path, bodyHash].join('\n');
// Constant time on equal-length strings (the length of a hex HMAC is public); different length → false.
export function safeEqual(a, b) {
  const x = encoder.encode(String(a)), y = encoder.encode(String(b));
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
export async function signRequest(secret, { method, path, bodyText, now = Date.now(), nonce = newNonce() }) {
  const ts = String(now), bodyHash = await sha256Hex(bodyText ?? '');
  return { [HEADERS.ts]: ts, [HEADERS.nonce]: nonce, [HEADERS.sig]: await hmacHex(secret, canonical({ ts, nonce, method, path, bodyHash })) };
}
// → { ok: true, nonce, ts } | { ok: false, reason }. Does NOT remember the nonce: the caller does it only after a valid signature (so garbage cannot fill the memory).
export async function checkSignature(secret, { method, path, bodyText, headers }, { now = Date.now(), windowMs = WINDOW_MS } = {}) {
  if (!secret) return { ok: false, reason: 'not-configured' };
  const get = name => (typeof headers.get === 'function' ? headers.get(name) : headers[name]);
  const ts = get(HEADERS.ts), nonce = get(HEADERS.nonce), sig = get(HEADERS.sig);
  if (!/^\d{13}$/.test(String(ts ?? '')) || !/^[0-9a-f]{32}$/.test(String(nonce ?? '')) || !/^[0-9a-f]{64}$/.test(String(sig ?? ''))) return { ok: false, reason: 'malformed' };
  if (Math.abs(now - Number(ts)) > windowMs) return { ok: false, reason: 'stale' };
  const expected = await hmacHex(secret, canonical({ ts, nonce, method, path, bodyHash: await sha256Hex(bodyText ?? '') }));
  return safeEqual(expected, sig) ? { ok: true, nonce, ts: Number(ts) } : { ok: false, reason: 'bad-signature' };
}
