// The browser's side of the multiplayer service (worker-multiplayer.js). It sends only PLANS and PROPOSALS: the server holds the state, checks every request and answers with what the player may see.
// Every writing request carries an Idempotency-Key, so that a retry after a lost answer is never applied twice.
import { accountApiBase, currentAccount } from '../data/repositories/account-sync.js?v=20261217-10';

const newKey = () => `${Date.now().toString(36)}-${Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('')}`;
export const mpAvailable = () => Boolean(accountApiBase());
export const mpSignedIn = () => Boolean(currentAccount());
export async function mpCall(method, path, body = null, { key = method === 'GET' ? null : newKey(), timeout = 15000 } = {}) {
  const base = accountApiBase();
  if (!base) throw Object.assign(new Error('Il multiplayer funziona sul sito pubblicato, con un account.'), { code: 'offline' });
  const account = currentAccount();
  if (!account) throw Object.assign(new Error('Accedi con il tuo account per giocare in multiplayer.'), { code: 'login', status: 401 });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${base}/api/mp${path}`, { method, signal: controller.signal, cache: 'no-store', headers: { 'content-type': 'application/json', authorization: `Bearer ${account.token}`, ...(key ? { 'idempotency-key': key } : {}) }, body: body === null ? undefined : JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(data.error || `Servizio non raggiungibile (${response.status}).`), { status: response.status, data, code: data.code });
    return data;
  } catch (error) {
    if (error.name === 'AbortError') throw Object.assign(new Error('Il servizio non risponde: riprova tra poco.'), { code: 'timeout' });
    if (error instanceof TypeError) throw Object.assign(new Error('Connessione assente: la partita resta sul server, riprova quando torna la rete.'), { code: 'offline' });
    throw error;
  } finally { clearTimeout(timer); }
}
export const mpStatus = () => fetch(`${accountApiBase() ?? ''}/api/mp/status`, { cache: 'no-store' }).then(r => r.json()).catch(() => ({ enabled: false }));
