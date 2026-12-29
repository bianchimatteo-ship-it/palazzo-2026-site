// The browser's side of the multiplayer service (worker-multiplayer.js). It sends only PLANS and PROPOSALS: the server holds the state, checks every request and answers with what the player may see.
// Every writing request carries an Idempotency-Key, so that a retry after a lost answer is never applied twice.
import { accountApiBase, currentAccount } from '../data/repositories/account-sync.js?v=20261228-2';

const newKey = () => `${Date.now().toString(36)}-${Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('')}`;
export const mpAvailable = () => Boolean(accountApiBase());
export const mpSignedIn = () => Boolean(currentAccount());
// The state of the link with the service, read by the top bar of a match: «online» after an answer, «offline» when the network is missing, «slow» when the service does not answer
// in time, «error» when it answers with a failure; `at` is the time of the last answer received.
const link = { state: typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'unknown', at: null };
export const mpLink = () => ({ ...link });
const setLink = state => { link.state = state; if (state === 'online' || state === 'error') link.at = Date.now(); };
async function mpCallNow(method, path, body = null, { key = method === 'GET' ? null : newKey(), timeout = 15000 } = {}) {
  const base = accountApiBase();
  if (!base) throw Object.assign(new Error('Il multiplayer funziona sul sito pubblicato, con un account.'), { code: 'offline' });
  const account = currentAccount();
  if (!account) throw Object.assign(new Error('Accedi con il tuo account per giocare in multiplayer.'), { code: 'login', status: 401 });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${base}/api/mp${path}`, { method, signal: controller.signal, cache: 'no-store', headers: { 'content-type': 'application/json', authorization: `Bearer ${account.token}`, ...(key ? { 'idempotency-key': key } : {}) }, body: body === null ? undefined : JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    setLink(response.ok || response.status < 500 ? 'online' : 'error');
    if (!response.ok) throw Object.assign(new Error(data.error || `Servizio non raggiungibile (${response.status}).`), { status: response.status, data, code: data.code });
    return data;
  } catch (error) {
    if (error.name === 'AbortError') { setLink('slow'); throw Object.assign(new Error('Il servizio non risponde: riprova tra poco.'), { code: 'timeout' }); }
    if (error instanceof TypeError) { setLink('offline'); throw Object.assign(new Error('Connessione assente: la partita resta sul server, riprova quando torna la rete.'), { code: 'offline' }); }
    throw error;
  } finally { clearTimeout(timer); }
}
// The same GET asked twice at the same time (two views, a poll and a click) is ONE request on the network: the second caller waits for the first and gets its own copy of the answer. In memory only, per account
// (the key holds the end of the session token, never the whole token), forgotten as soon as the answer arrives: no cache of private data survives the request. A writing call is never merged.
const inflight = new Map();
export async function mpCall(method, path, body = null, options = {}) {
  if (method !== 'GET' || options.fresh) return mpCallNow(method, path, body, options);
  const account = currentAccount();
  const id = `${String(account?.token ?? '').slice(-10)}|${path}`;
  let shared = inflight.get(id);
  if (!shared) { shared = mpCallNow(method, path, body, options).finally(() => { if (inflight.get(id) === shared) inflight.delete(id); }); inflight.set(id, shared); }
  const data = await shared;
  return typeof structuredClone === 'function' ? structuredClone(data) : data;
}
// Nothing of an account may reach the next one: called at sign-out and at an account change.
export const mpForget = () => inflight.clear();
// A short, one-way mark of the signed-in ACCOUNT: the page compares it to know that the account changed and drops what it keeps in memory. It is made from the name, never from the token: a session that is
// renewed (a new token, the same player) is not another account, and must not close the match that is open.
export const mpUser = () => String(currentAccount()?.username ?? '');
export const mpAccountKey = () => { const name = mpUser(); if (!name) return ''; let h = 5381; for (let i = 0; i < name.length; i++) h = ((h << 5) + h + name.charCodeAt(i)) | 0; return `a${(h >>> 0).toString(36)}`; };
// The state of the service, told apart: `on`, `disabled` (the service says it is off), `offline` (no network), `timeout` (no answer in time) or `error` (an answer that is a failure). `enabled` stays what the callers
// of the first version read; a network problem is no longer taken for a disabled service.
export async function mpStatus({ timeout = 6000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${accountApiBase() ?? ''}/api/mp/status`, { cache: 'no-store', signal: controller.signal });
    // a server that does not know the route has no Multiplayer at all (an older one): not active there, which is not a failure to retry
    if (response.status === 404) return { enabled: false, state: 'disabled', status: 404 };
    if (!response.ok) return { enabled: false, state: 'error', status: response.status };
    const data = await response.json().catch(() => null);
    if (!data || typeof data !== 'object') return { enabled: false, state: 'error' };
    return { ...data, enabled: Boolean(data.enabled), state: data.enabled ? 'on' : 'disabled' };
  } catch (error) {
    return { enabled: false, state: error?.name === 'AbortError' ? 'timeout' : 'offline' };
  } finally { clearTimeout(timer); }
}
