// Security of the account on the real Worker (in process): the limit of one account whatever the address, the change of password, the other devices, the one-time recovery code,
// and a downloaded copy that cannot be read never reaching the game.      node scripts/check-account-security.mjs
import assert from 'node:assert/strict';
import { startLocalWorker } from './lib/local-worker.mjs';
import * as client from '../src/data/repositories/account-sync.js';

const local = await startLocalWorker({ port: 8861 }), env = local.env;
let checks = 0; const ok = (v, label) => { assert.ok(v, label); checks++; }, eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const call = async (path, { method = 'GET', token = null, body = null, ip = '10.0.0.1' } = {}) => {
  const res = await fetch(`${local.origin}${path}`, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, ...(await res.json().catch(() => ({}))) };
};
const proof = (name, password) => client.passwordProof(name, password);
const register = async (name, password = 'password-lunga-1') => (await call('/api/account/register', { method: 'POST', body: { username: name, proof: await proof(name, password) }, ip: `10.1.${checks}.${name.length}` })).token;
const login = async (name, password, ip) => call('/api/account/login', { method: 'POST', body: { username: name, proof: await proof(name, password) }, ip });
try {
  ok((await call('/api/account/status')).features.includes('recovery-code'), 'Il servizio dichiara le funzioni di sicurezza.');
  // ---- one account, many addresses
  await register('vittima'); await register('attaccante');
  let blocked = 0, tries = 0;
  for (let k = 0; k < 40 && !blocked; k++) { const out = await login('vittima', `sbagliata-${k}`, `10.2.${Math.floor(k / 8)}.1`); tries++; if (out.status === 429) blocked = tries; if (k % 8 === 7) await login('attaccante', 'password-lunga-1', `10.2.${Math.floor(k / 8)}.1`); }
  eq(blocked, 31, 'Trenta password sbagliate per un account e basta: cambiare indirizzo, o entrare nel proprio account nel mezzo, non azzera il conto.');
  eq((await login('attaccante', 'password-lunga-1', '10.9.9.9')).status, 200, 'Gli altri account non sono toccati.');
  // ---- change of password
  const phone = await register('carla'), tablet = (await login('carla', 'password-lunga-1', '10.3.0.1')).token;
  eq((await call('/api/account/password', { method: 'POST', token: phone, body: { proof: await proof('carla', 'non-è-questa'), next: await proof('carla', 'nuova-password-2') } })).status, 403, 'Senza la password attuale non si cambia (403: la sessione resta).');
  eq((await call('/api/account/me', { token: tablet })).status, 200, 'Niente è cambiato.');
  const changed = await call('/api/account/password', { method: 'POST', token: phone, body: { proof: await proof('carla', 'password-lunga-1'), next: await proof('carla', 'nuova-password-2') } });
  eq([changed.status, changed.ended, (await call('/api/account/me', { token: phone })).status, (await call('/api/account/me', { token: tablet })).status], [200, 1, 200, 401], 'Cambiata: questo dispositivo resta, l’altro è scollegato.');
  eq([(await login('carla', 'password-lunga-1', '10.3.0.2')).status, (await login('carla', 'nuova-password-2', '10.3.0.3')).status], [401, 200], 'La vecchia non vale più, la nuova sì.');
  // ---- the other devices
  const second = (await login('carla', 'nuova-password-2', '10.3.0.4')).token;
  const ended = await call('/api/account/sessions/end', { method: 'POST', token: phone, body: { proof: await proof('carla', 'nuova-password-2') } });
  eq([ended.status, ended.ended >= 1, (await call('/api/account/me', { token: second })).status, (await call('/api/account/me', { token: phone })).status], [200, true, 401, 200], 'Gli altri dispositivi escono, questo no.');
  // ---- the recovery code
  eq((await call('/api/account/me', { token: phone })).recoveryCode, null, 'All’inizio non c’è un codice.');
  const made = await call('/api/account/recovery-code', { method: 'POST', token: phone, body: { proof: await proof('carla', 'nuova-password-2') } });
  ok(made.status === 200 && /^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$/.test(made.code), 'Codice di sedici caratteri, senza quelli che si confondono.');
  const stored = local.sqlite.prepare('SELECT code_hash AS h FROM account_recovery').all();
  ok(stored.length === 1 && /^[\da-f]{64}$/.test(stored[0].h) && !stored[0].h.includes(made.code.replace(/-/g, '')), 'Sul server resta solo l’impronta.');
  ok((await call('/api/account/me', { token: phone })).recoveryCode?.createdAt, 'La pagina sa che il codice esiste, non quale sia.');
  const recover = async (username, code, password, ip) => call('/api/account/recover-code', { method: 'POST', body: { username, code, proof: await proof(username, password) }, ip });
  const wrong = await recover('carla', 'AAAA-AAAA-AAAA-AAAA', 'terza-password-3', '10.4.0.1'), nobody = await recover('nessuno-qui', made.code, 'terza-password-3', '10.4.0.2');
  eq([wrong.status, nobody.status, wrong.error === nobody.error], [401, 401, true], 'Codice sbagliato e nome inesistente: la stessa risposta.');
  const twice = await Promise.all([recover('carla', made.code.toLowerCase().replace(/-/g, ' '), 'terza-password-3', '10.4.0.3'), recover('carla', made.code, 'terza-password-3', '10.4.0.4')]);
  eq(twice.map(r => r.status).sort(), [200, 401], 'Vale una volta sola, anche con due richieste insieme.');
  eq([(await call('/api/account/me', { token: phone })).status, (await login('carla', 'terza-password-3', '10.4.0.5')).status], [401, 200], 'Recuperato: tutte le sessioni chiuse, si entra con la nuova password.');
  for (let k = 0; k < 10; k++) await recover('attaccante', 'AAAA-AAAA-AAAA-AAAA', 'password-lunga-1', `10.5.${k}.1`);
  eq((await recover('attaccante', 'AAAA-AAAA-AAAA-AAAA', 'password-lunga-1', '10.5.200.1')).status, 429, 'Il codice non si indovina a tentativi.');
  // ---- deleting the account takes the code with it
  const luca = await register('luca-prova'); await call('/api/account/recovery-code', { method: 'POST', token: luca, body: { proof: await proof('luca-prova', 'password-lunga-1') } });
  eq((await call('/api/account', { method: 'DELETE', token: luca, body: { proof: await proof('luca-prova', 'password-lunga-1'), confirm: 'ELIMINA' } })).status, 200, 'Account eliminato.');
  eq(local.sqlite.prepare('SELECT COUNT(*) AS n FROM account_recovery').get().n, 0, 'Con l’account se ne va anche il codice.');
  // ---- a copy that cannot be read never reaches the game
  globalThis.location = { protocol: 'http:', hostname: '127.0.0.1', origin: local.origin }; const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => (String(url).includes('/api/saves/') ? new Response(JSON.stringify({ data: '{"career":', encoding: 'json', revision: 3 }), { headers: { 'content-type': 'application/json' } }) : real(url, init));
  await assert.rejects(client.downloadSave('c-prova'), error => error.data?.code === 'unreadable-copy' && /non è stata toccata/.test(error.message)); checks++;
  globalThis.fetch = async () => new Response(JSON.stringify({ data: JSON.stringify({ career: { id: 'altra' } }), encoding: 'json', revision: 3 }), { headers: { 'content-type': 'application/json' } });
  await assert.rejects(client.downloadSave('c-prova'), error => error.data?.code === 'unreadable-copy'); checks++;
  globalThis.fetch = real;
} finally { await local.close(); }
console.log(`Sicurezza dell’account: ${checks} controlli superati.`);
process.exit(0);
