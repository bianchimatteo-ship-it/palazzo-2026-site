// «Stagioni precedenti» of the Politicando Pass on the real Worker: a season closes with prizes not taken, they are taken after one or several seasons, free and Premium, with and without Premium, several
// times, from two devices, never twice and never without the right; a season whose prizes are not decided yet counts XP, gives nothing and is not sold. The clock of the season is moved with PASS_STARTS_AT.
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true, writable: true });
const { startLocalWorker } = await import('./lib/local-worker.mjs'), P = await import('../worker-pass.js'), D = await import('../src/data/pass-season.js'), K = D.SEASON.days;
let checks = 0; const ok = (v, label) => { assert.ok(v, label); checks++; }, eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const DAY = 86_400_000, local = await startLocalWorker({ port: 8893 }), env = local.env, db = env.ACCOUNTS; Object.assign(env, { AD_PER_MINUTE: '1000', PASS_ENABLED: '1', PASS_TEST_PURCHASES: '1', PASS_STARTS_AT: new Date(Date.now() - 10 * DAY).toISOString() });
const call = async (token, path, { method = 'GET', body = null } = {}) => { const r = await local.worker.fetch(new Request(`${local.origin}${path}`, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), 'content-type': 'application/json', 'CF-Connecting-IP': '203.0.113.7' }, body: body ? JSON.stringify(body) : null }), env, { waitUntil() {} }); return { status: r.status, ...(await r.json()) }; };
let n = 0; const register = async () => { const username = `stagioni.prova${++n}`, proof = 'a'.repeat(64); if (n > 1) local.sqlite.exec('DELETE FROM attempts'); const out = await call(null, '/api/account/register', { method: 'POST', body: { username, proof, salt: 'b'.repeat(32) } }); assert.ok(out.token, JSON.stringify(out)); return { id: local.sqlite.prepare('SELECT id FROM users WHERE username = ?').get(username).id, token: out.token, username, proof }; };
const count = (table, user, extra = '') => local.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ? ${extra}`).get(user.id).n;
const give = (user, seasonId, xp) => local.sqlite.prepare("INSERT INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, at) VALUES (?, ?, ?, 'prova', ?, '2027-01-01', ?)").run(user.id, seasonId, `prova-${Math.random()}`, xp, new Date().toISOString());
const pass = user => call(user.token, '/api/account/pass'), claim = (user, body) => call(user.token, '/api/account/pass/claim', { method: 'POST', body }), buy = user => call(user.token, '/api/account/pass/test', { method: 'POST', body: { kind: 'stagione' } });
try {
  await pass(await register());
  const free = await register(), gold = await register(), stranger = await register();
  // ---- 1. season 1 running: XP, a purchase for gold only, nothing taken
  eq((await buy(gold)).pass.premium.active, true, 'Il Premium della Stagione 1.');
  for (const user of [free, gold]) give(user, D.passSeasonId(1), D.xpAt(12) + 10);
  let state = await pass(free); eq([state.season.number, state.level, state.past, state.claimable.length], [1, 12, [], 6], 'Stagione 1: nessuna stagione precedente, sei premi gratuiti.');
  // ---- 2. the season closes and two more go by
  env.PASS_STARTS_AT = new Date(Date.now() - (K * 2 + 5) * DAY).toISOString();
  state = await pass(free); ok(state.season.number >= 2 && state.season.road === false, 'La nuova stagione non ha ancora i premi.');
  const old = state.past.find(season => season.number === 1); eq([state.past.length >= 1, old.level, old.premium.active, old.claimable.length, old.claimed.free], [true, 12, false, 6, []], 'La Stagione 1 resta con i suoi sei premi gratuiti.');
  eq([state.claimable, state.level, state.xp], [[], 0, 0], 'La nuova stagione parte da zero e non offre premi.');
  eq(count('pass_claims', free), 0, 'Niente riscattato da solo.');
  // ---- 3. the current season with no prizes: not sold, not given, XP kept
  give(free, state.season.id, D.xpAt(5)); state = await pass(free); eq([state.level, state.claimable.length], [5, 0], 'Gli XP della nuova stagione contano, senza premi.');
  eq((await claim(free, { track: 'free', level: 2 })).code, 'season-undefined', 'Nessun premio della stagione senza catalogo.');
  eq([(await buy(free)).ok === true, (await buy(free)).status], [false, 409], 'Il Pass della nuova stagione non si compra.');
  const beyond = D.passSeasonId(state.season.number); eq(count('pass_rights', free, `AND season_id = '${beyond}'`), 0, 'Nessun diritto scritto.');
  // ---- 4. free account: free prizes yes, Premium never, also buying now
  eq((await claim(free, { season: 1, track: 'premium', level: 3 })).code, 'locked', 'Senza il Premium di quella stagione il premio resta chiuso.');
  eq((await claim(free, { season: 1, track: 'free', level: 14 })).code, 'locked', 'Un livello non raggiunto allora resta chiuso.');
  const twice = await Promise.all([claim(free, { season: 1, track: 'free', level: 2 }), claim(free, { season: 1, track: 'free', level: 2 })]); eq(twice.filter(r => r.claimed?.length).length, 1, 'Due richieste insieme: un premio.');
  eq((await claim(free, { season: 1, track: 'free', level: 2 })).repeated, true, 'Richiesto di nuovo non si ripete.');
  eq((await claim(free, { season: 'all', all: true })).claimed.length, 5, '«Riscatta tutti» prende gli altri cinque.'); eq((await claim(free, { season: 'all', all: true })).claimed, [], 'La seconda volta niente.');
  eq(count('pass_claims', free), 6, 'Sei riscatti scritti.'); eq(count('pass_claims', free, "AND track = 'premium'"), 0, 'Nessun Premium.');
  // ---- 5. Premium account, from another device (a new session), after several seasons
  const second = await call(null, '/api/account/login', { method: 'POST', body: { username: gold.username, proof: gold.proof } }); ok(second.token && second.token !== gold.token, 'Secondo dispositivo.');
  const phone = { ...gold, token: second.token };
  const single = await claim(phone, { season: 1, track: 'premium', level: 3 }); eq(single.claimed, [{ season: 1, track: 'premium', level: 3 }], 'Un premio Premium di una stagione chiusa.');
  eq((await claim(gold, { season: 1, track: 'premium', level: 3 })).repeated, true, 'L’altro dispositivo non lo riceve di nuovo.');
  const rest = await claim(gold, { season: 1, all: true }); eq(rest.claimed.length, 6 + 12 - 1, 'Gli altri della stagione.'); eq((await claim(phone, { season: 'all', all: true })).claimed, [], 'Niente due volte fra dispositivi.');
  const grants = count('cosmetic_grants', gold), ledger = count('credit_ledger', gold), chests = count('reward_chests', gold);
  state = await pass(phone); const kept = state.past.find(season => season.number === 1); eq([kept.level, kept.premium.active, kept.claimed.free.length, kept.claimed.premium.length, kept.claimable], [12, true, 6, 12, []], 'Ricaricando restano livello, Premium e riscatti.');
  eq([count('cosmetic_grants', gold), count('credit_ledger', gold), count('reward_chests', gold)], [grants, ledger, chests], 'Rileggere non accredita niente.');
  // ---- 6. what cannot be asked
  for (const body of [{ season: 99, all: true }, { season: 0, all: true }, { season: -1, all: true }, { season: 'x', all: true }, { season: 1, track: 'free', level: 31 }]) eq((await claim(free, body)).code, 'invalid', `Rifiutato ${JSON.stringify(body)}`);
  eq((await claim(stranger, { season: 1, all: true })).claimed, [], 'Chi non ha giocato non riceve niente.'); eq(count('pass_claims', stranger), 0, 'Nessun accredito.');
  eq((await call(null, '/api/account/pass/claim', { method: 'POST', body: { season: 1, all: true } })).status, 401, 'Senza accesso niente.');
  // ---- 7. the structure of a new road
  eq(D.roadProblems(D.roadOf(1)), [], 'Il percorso della Stagione 1 è completo.'); eq(D.roadOf(2), null, 'La Stagione 2 non ha ancora premi.'); ok(D.roadProblems({ free: [], premium: [] }).length >= 2, 'Un percorso vuoto è segnalato.');
  console.log(`Stagioni precedenti del Pass verificate: ${checks} controlli.`);
} finally { await local.close(); }
