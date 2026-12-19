// The Test Lab on the Worker (worker-testlab.js), in process with a D1 stand-in and a KV stand-in: it exists ONLY where TEST_LAB_ENABLED="1" (production has no such variable), permission is decided by the
// server (signed-in session, optional TEST_LAB_ACCOUNTS list), the data is kept apart per account in the KV, ids/types/sizes are validated, and the production archive refuses the save of a lab career.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

const sqlite = new DatabaseSync(':memory:');
const statement = (sql, params = []) => ({ bind: (...values) => statement(sql, values), first: async () => sqlite.prepare(sql).get(...params) ?? null, all: async () => ({ results: sqlite.prepare(sql).all(...params) }), run: async () => ({ success: true, meta: sqlite.prepare(sql).run(...params) }) });
const d1 = { prepare: sql => statement(sql), batch: async list => Promise.all(list.map(item => item.run())), exec: async sql => sqlite.exec(sql) };
const kvData = new Map();
const kv = { get: async key => kvData.get(key)?.value ?? null, put: async (key, value, options = {}) => { kvData.set(key, { value: String(value), metadata: options.metadata ?? null }); }, delete: async key => { kvData.delete(key); }, list: async ({ prefix = '', limit = 1000 } = {}) => ({ keys: [...kvData.entries()].filter(([name]) => name.startsWith(prefix)).slice(0, limit).map(([name, item]) => ({ name, metadata: item.metadata })) }) };
const base = { ACCOUNTS: d1, ADMIN_ARCHIVE: kv, ASSETS: { fetch: async () => new Response('asset') } };
const production = { ...base };
const lab = { ...base, TEST_LAB_ENABLED: '1' };
const restricted = { ...base, TEST_LAB_ENABLED: '1', TEST_LAB_ACCOUNTS: 'tester.uno' };
const ORIGIN = 'https://politicando-test.example.workers.dev';
const worker = (await import('../worker.js?deploy=testlab-1')).default;
const api = async (path, { method = 'GET', body, token, environment = lab, raw = false } = {}) => {
  const headers = { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.9', ...(token ? { authorization: `Bearer ${token}` } : {}) };
  const response = await worker.fetch(new Request(ORIGIN + path, { method, headers, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) }), environment);
  return { status: response.status, body: await response.json().catch(() => null) };
};
const proofOf = text => [...text].map(char => char.charCodeAt(0).toString(16)).join('').padEnd(64, 'a').slice(0, 64);
const signUp = async name => (await api('/api/account/register', { method: 'POST', body: { username: name, proof: proofOf(`segreto-${name}`) } })).body.token;
const tokenOne = await signUp('tester.uno'), tokenTwo = await signUp('tester.due');
const checks = [];

// 1. production: the lab does not exist
let r = await api('/api/testlab/status', { token: tokenOne, environment: production });
assert.deepEqual([r.status, r.body.enabled, r.body.allowed], [200, false, false], 'In produzione il Test Lab non è abilitato');
for (const [method, path] of [['GET', '/api/testlab/items?type=scenario'], ['PUT', '/api/testlab/items/scenario/x'], ['GET', '/api/testlab/items/scenario/x'], ['DELETE', '/api/testlab/items/scenario/x']]) {
  r = await api(path, { method, token: tokenOne, environment: production, body: method === 'PUT' ? { data: 'x' } : undefined });
  assert.equal(r.status, 404, `${method} ${path}: in produzione non esiste`);
}
checks.push('produzione: nessuna rotta del lab (404), stato «non abilitato»');

// 2. TEST site: sign-in is required, permission is the server's
r = await api('/api/testlab/status');
assert.deepEqual([r.body.enabled, r.body.allowed, r.body.reason], [true, false, 'login'], 'Senza accesso: non consentito');
assert.equal((await api('/api/testlab/items?type=scenario')).status, 401, 'Senza accesso le rotte rispondono 401');
assert.equal((await api('/api/testlab/items?type=scenario', { token: 'a'.repeat(64) })).status, 401, 'Un token inventato non basta');
r = await api('/api/testlab/status', { token: tokenOne });
assert.deepEqual([r.body.enabled, r.body.allowed, r.body.user], [true, true, 'tester.uno']);
checks.push('sito di prova: serve l’accesso; il permesso lo decide il server');

// 3. the list of accounts allowed
r = await api('/api/testlab/status', { token: tokenTwo, environment: restricted });
assert.deepEqual([r.body.allowed, r.body.reason], [false, 'not-listed'], 'Un account non elencato non è autorizzato');
assert.equal((await api('/api/testlab/items?type=scenario', { token: tokenTwo, environment: restricted })).status, 403);
assert.equal((await api('/api/testlab/status', { token: tokenOne, environment: restricted })).body.allowed, true, 'Un account elencato lo è');
checks.push('TEST_LAB_ACCOUNTS: solo gli account elencati');

// 4. items: save, list, read, isolate per account, delete, validations
const scenario = JSON.stringify({ encoding: 'json', data: JSON.stringify({ career: { id: 'c1' }, lab: { active: true } }) });
r = await api('/api/testlab/items/scenario/crisi-al-quarto-anno', { method: 'PUT', token: tokenOne, body: { label: 'Crisi al quarto anno', data: scenario } });
assert.deepEqual([r.status, r.body.ok], [200, true]);
r = await api('/api/testlab/items?type=scenario', { token: tokenOne });
assert.deepEqual(r.body.items.map(item => item.id), ['crisi-al-quarto-anno']);
assert.equal(r.body.items[0].meta.label, 'Crisi al quarto anno');
r = await api('/api/testlab/items/scenario/crisi-al-quarto-anno', { token: tokenOne });
assert.equal(r.body.data, scenario, 'Il contenuto torna identico');
assert.equal((await api('/api/testlab/items?type=scenario', { token: tokenTwo })).body.items.length, 0, 'Ogni account vede solo i propri elementi');
assert.equal((await api('/api/testlab/items/scenario/crisi-al-quarto-anno', { token: tokenTwo })).status, 404, 'Un altro account non legge l’elemento');
await api('/api/testlab/items/sequence/incoronazione-1', { method: 'PUT', token: tokenOne, body: { label: 'Incoronazione', data: JSON.stringify({ v: 1 }) } });
assert.equal((await api('/api/testlab/items?type=sequence', { token: tokenOne })).body.items.length, 1, 'Scenari e sequenze sono tipi separati');
assert.equal((await api('/api/testlab/items?type=scenario', { token: tokenOne })).body.items.length, 1);
for (const bad of ['/api/testlab/items/altro/x', '/api/testlab/items/scenario/Nome Con Spazi', '/api/testlab/items/scenario/../x', '/api/testlab/items/scenario/' + 'a'.repeat(60)]) assert.equal((await api(bad, { token: tokenOne })).status, 404, `${bad}: percorso o id non valido`);
assert.equal((await api('/api/testlab/items?type=altro', { token: tokenOne })).status, 400);
assert.equal((await api('/api/testlab/items/scenario/x', { method: 'PUT', token: tokenOne, body: { label: 'x', data: 42 } })).status, 400, 'Il dato deve essere testo');
assert.equal((await api('/api/testlab/items/scenario/x', { method: 'PUT', token: tokenOne, body: '{non json', raw: true })).status, 400);
assert.equal((await api('/api/testlab/items/scenario/x', { method: 'PUT', token: tokenOne, body: { label: 'x', data: 'z'.repeat(1_600_000) } })).status, 413, 'Un elemento troppo grande è rifiutato');
assert.equal((await api('/api/testlab/items/scenario/x', { method: 'PATCH', token: tokenOne })).status, 405);
assert.equal((await api('/api/testlab/items/scenario/crisi-al-quarto-anno', { method: 'DELETE', token: tokenOne })).body.ok, true);
assert.equal((await api('/api/testlab/items/scenario/crisi-al-quarto-anno', { token: tokenOne })).status, 404);
assert.ok([...kvData.keys()].every(key => key.startsWith('lab:')), 'I dati del lab stanno solo sotto «lab:» nel KV di prova');
checks.push('elementi: salvataggio, elenco, lettura, isolamento per account, tipi, ID, dimensioni, eliminazione');

// 5. the production archive never keeps a career edited with the lab
const careerState = (extra = {}) => ({ version: 10, career: { id: 'carriera-lab', name: 'Prova', electionHistory: [] }, clock: { currentDate: '2026-10-26' }, dataset: { politicians: [] }, game: { week: { index: 3, number: 3 } }, saveMeta: { careerId: 'carriera-lab', revision: 3 }, ...extra });
const put = (state, environment) => api('/api/saves/c-carrieralab', { method: 'PUT', token: tokenOne, environment, body: { data: JSON.stringify(state), encoding: 'json', name: 'Lab', meta: { player: 'P', week: 3, gameDate: '2026-10-26', difficulty: 'normale' }, baseRevision: 0 } });
r = await put(careerState({ lab: { active: true, seed: 'x', log: [] } }), production);
assert.deepEqual([r.status, r.body.code], [400, 'lab-save'], 'La produzione rifiuta una carriera modificata con il Test Lab');
r = await put(careerState(), production);
assert.ok([200, 201].includes(r.status), `Una carriera normale resta accettata (stato ${r.status})`);
r = await api('/api/saves/c-carrieralab', { method: 'PUT', token: tokenOne, environment: lab, body: { data: JSON.stringify(careerState({ lab: { active: true, seed: 'x', log: [] } })), encoding: 'json', name: 'Lab', meta: { player: 'P', week: 4, gameDate: '2026-11-02', difficulty: 'normale' }, baseRevision: 1 } });
assert.ok([200, 201].includes(r.status), `Sul sito di prova la carriera del lab si salva (stato ${r.status}: ${JSON.stringify(r.body)})`);
checks.push('archivio: la produzione rifiuta la carriera del lab (lab-save), il sito di prova la accetta');
console.log(`Test Lab (Worker) verificato: ${checks.join('; ')}.`);
