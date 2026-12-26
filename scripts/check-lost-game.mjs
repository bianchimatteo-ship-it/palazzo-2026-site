// «Ho perso la partita in corso»: the ways a game in progress could end, disappear or stop answering without the player wanting it, each reproduced on fixtures (accounts and matches of this file, SQLite in memory).
//   1. the session of the account: a renewal whose answer is lost, or a request that leaves together with it, must not sign the player out (signing out puts the careers away and closes the Multiplayer)
//   2. a turn refused, limited or cut half way must be playable again under the same key; an applied one is never applied twice
//   3. the list always shows the matches in progress: after many finished ones, and when one match cannot be read
//   4. a live player who loses the connection has the time to come back; the rule of the forfeit stays
//   5. a match survives a long silence and a restart of the service: turns, weeks and results already written stay as they are (first version, second version, against the AI, live)
import assert from 'node:assert/strict';
process.emitWarning = () => {};
const { createStandIns } = await import('./lib/local-worker.mjs');
const { createHarness, samplePlayer, sampleConfig } = await import('./lib/mp-harness.mjs');
const { resetMpSchemaCache } = await import('../worker-multiplayer.js');
const { sweepMultiplayer } = await import('../worker-mp-social.js');
let passed = 0; const failures = [];
const ok = (cond, text) => { if (cond) passed++; else { failures.push(text); console.log('  ✗', text); } };

// ---------- 1. the session ----------
{
  const stand = createStandIns(), worker = (await import('../worker.js?lost=1')).default;
  const env = { ACCOUNTS: stand.d1, ADMIN_ARCHIVE: stand.kv, ASSETS: { fetch: async () => new Response('asset') } };
  const map = new Map(); let full = false;
  globalThis.localStorage = { getItem: k => map.get(k) ?? null, setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); map.set(k, String(v)); }, removeItem: k => map.delete(k) };
  globalThis.location = new URL('http://127.0.0.1:8792/');
  const real = async (url, init = {}) => worker.fetch(new Request(url, init), env); globalThis.fetch = real;
  const account = await import('../src/data/repositories/account-sync.js'), KEY = 'politicando.account.v1', ended = []; account.onAccountEnd(reason => ended.push(reason));
  const statusOf = async token => (await real('http://127.0.0.1:8792/api/account/me', { headers: { authorization: `Bearer ${token}` } })).status;
  const sessions = () => stand.d1.prepare('SELECT COUNT(*) AS n FROM sessions').first().then(row => row.n);
  const age = async () => { const old = new Date(Date.now() - 8 * 86_400_000).toISOString(); await stand.d1.prepare('UPDATE sessions SET created_at = ?').bind(old).run(); map.set(KEY, JSON.stringify({ ...JSON.parse(map.get(KEY)), since: old })); };
  const renewLost = async () => { globalThis.fetch = async (url, init) => { const r = await real(url, init); if (String(url).endsWith('/session/renew')) throw new TypeError('network lost'); return r; }; const out = await account.renewSession(); globalThis.fetch = real; return out; };
  await account.register('persa.uno', 'password-di-prova'); await age();
  const first = account.currentAccount().token;
  ok((await renewLost()).renewed === false, 'sessione: la risposta del rinnovo non arriva');
  ok(await account.listCloudSaves().then(() => true, () => false) && ended.length === 0 && account.currentAccount()?.token === first, 'sessione: dopo una risposta di rinnovo persa il giocatore resta collegato e il servizio risponde');
  await renewLost(); await renewLost();
  ok(await statusOf(first) === 200 && ended.length === 0, 'sessione: anche tre rinnovi persi di seguito non disconnettono');
  ok((await account.renewSession()).renewed === true, 'sessione: tornata la rete il rinnovo riesce');
  const second = account.currentAccount().token;
  ok(second !== first && await statusOf(second) === 200 && await statusOf(first) === 401, 'sessione: al primo uso della nuova la vecchia smette di valere');
  // a request that leaves with the renewal and is served after it
  await age(); let release; const gate = new Promise(done => { release = done; });
  globalThis.fetch = async (url, init) => { if (String(url).endsWith('/session/renew')) { const r = await real(url, init); release(); await new Promise(done => setTimeout(done, 40)); return r; } await gate; return real(url, init); };
  const [renewed, list] = await Promise.allSettled([account.renewSession(), account.listCloudSaves()]); globalThis.fetch = real;
  ok(renewed.value?.renewed === true && list.status === 'fulfilled' && ended.length === 0 && account.currentAccount()?.username === 'persa.uno', 'sessione: una richiesta partita insieme al rinnovo riceve la sua risposta e nessuno viene disconnesso');
  // the browser has no room for the new token: the old session goes on
  await account.listCloudSaves(); await age(); full = true; const unsaved = await account.renewSession(); full = false;
  ok(unsaved.renewed === false && await account.listCloudSaves().then(() => true, () => false) && ended.length === 0, 'sessione: senza spazio per il nuovo token la vecchia continua a valere');
  // signing out ends the renewed one that was never used as well; a refused session is still an ended session
  await renewLost(); const before = await sessions(); await account.logout();
  ok(ended.at(-1) === 'logout' && await sessions() === before - 3, 'sessione: l’uscita chiude sul server la sessione in uso e le due rinnovate e mai usate'); ended.length = 0;
  await account.login('persa.uno', 'password-di-prova'); await account.listCloudSaves(); await stand.d1.prepare('DELETE FROM sessions').run();
  await account.listCloudSaves().catch(() => null);
  ok(ended.join() === 'session-expired' && account.currentAccount() === null, 'sessione: una sessione davvero finita è ancora detta tale');
  delete globalThis.location;
}

// ---------- the matches ----------
const plan = (extra = {}) => ({ activities: [{ id: 'cittadini' }, { id: 'ascolto' }, { id: 'intervista' }], ...extra });
const wrong = { activities: [{ id: 'attivita-che-non-esiste' }] };
const v2 = (extra = {}) => ({ game: 'partito', format: 'async', weeks: 12, asyncHours: 72, ...extra });
const mk = () => { const h = createHarness(); h.addUsers('anna', 'bruno', 'carla'); return h; };
const one = (h, sql, ...args) => h.db.sqlite.prepare(sql).get(...args);
async function begin(h, config, mode = 'human') {
  const made = await h.call('anna', 'POST', '/api/mp/matches', { config, player: samplePlayer('Partito Anna'), mode, aiLevel: 'medio' }); assert.equal(made.status, 201, made.text);
  if (mode === 'human') await h.call('bruno', 'POST', '/api/mp/join', { code: made.data.code, player: samplePlayer('Partito Bruno', { profile: 'comunicatore', lean: 0.3 }) });
  await h.call('anna', 'POST', `/api/mp/matches/${made.data.id}/confirm-start`, {}); if (mode === 'human') await h.call('bruno', 'POST', `/api/mp/matches/${made.data.id}/confirm-start`, {});
  return made.data.id;
}
const confirm = (h, who, id, week, decisions = plan()) => h.call(who, 'POST', `/api/mp/matches/${id}/turn/confirm`, { week, decisions }, { 'idempotency-key': `turn-${id}-${week}` });   // the key the page uses
const view = async (h, who, id) => (await h.call(who, 'GET', `/api/mp/matches/${id}`)).data.match;
const list = (h, who) => h.call(who, 'GET', '/api/mp/matches');
const KINDS = [['V1 a turni', sampleConfig(), 'human'], ['V2 Partito asincrona', v2(), 'human'], ['V2 Corsa asincrona', v2({ game: 'corsa' }), 'human'], ['V1 contro l’AI', sampleConfig(), 'ai'], ['V2 contro l’AI', v2(), 'ai']];

for (const [name, config, mode] of KINDS) {
  // 2. the key of the turn
  { const h = mk(), id = await begin(h, config, mode);
    const refused = await confirm(h, 'anna', id, 1, wrong), good = await confirm(h, 'anna', id, 1);
    ok(refused.status === 422 && good.status === 200, `${name}: dopo un piano rifiutato quello corretto si conferma (${refused.status} → ${good.status})`);
    const events = one(h, 'SELECT COUNT(*) AS n FROM mp_events WHERE match_id = ?', id).n, tracks = JSON.stringify(h.db.sqlite.prepare('SELECT seat, week, revision FROM mp_tracks WHERE match_id = ?').all(id)), revision = one(h, 'SELECT revision FROM mp_matches WHERE id = ?', id).revision;
    const again = await Promise.all([confirm(h, 'anna', id, 1), confirm(h, 'anna', id, 1), confirm(h, 'anna', id, 1)]);
    ok(again.every(r => r.status === 200 && r.text === good.text), `${name}: la conferma ripetuta (risposta persa) dà la stessa risposta`);
    ok(events === one(h, 'SELECT COUNT(*) AS n FROM mp_events WHERE match_id = ?', id).n && tracks === JSON.stringify(h.db.sqlite.prepare('SELECT seat, week, revision FROM mp_tracks WHERE match_id = ?').all(id)) && revision === one(h, 'SELECT revision FROM mp_matches WHERE id = ?', id).revision, `${name}: e non applica il turno due volte`); }
  { const h = mk(), id = await begin(h, config, mode); let last = null;
    for (let i = 0; i < 95; i++) last = await h.call('anna', 'POST', `/api/mp/matches/${id}/messaggio-inesistente`, {});
    const limited = await confirm(h, 'anna', id, 1); h.advanceSeconds(70); const later = await confirm(h, 'anna', id, 1);
    ok(last.status === 429 && limited.status === 429 && later.status === 200, `${name}: «troppe richieste» passa, il turno si conferma un minuto dopo (${limited.status} → ${later.status})`); }
  { const h = mk(), id = await begin(h, config, mode);
    h.db.sqlite.prepare('INSERT INTO mp_requests (user_id, key, route, status, body, at) VALUES (?, ?, ?, NULL, NULL, ?)').run('u-anna', `turn-${id}-1`, `/api/mp/matches/${id}/turn/confirm`, h.now());
    const early = await confirm(h, 'anna', id, 1); h.advanceSeconds(61); const both = await Promise.all([confirm(h, 'anna', id, 1), confirm(h, 'anna', id, 1)]);
    ok(early.status === 409 && both.some(r => r.status === 200) && one(h, "SELECT COUNT(*) AS n FROM mp_turns WHERE match_id = ? AND week = 1 AND seat = 'A' AND status = 'confirmed'", id).n === 1, `${name}: una richiesta interrotta a metà non blocca il turno (dopo un minuto riparte, una volta sola)`); }
  // 3. the list
  { const h = mk(), id = await begin(h, config, mode), row = one(h, 'SELECT * FROM mp_matches WHERE id = ?', id), player = one(h, "SELECT * FROM mp_players WHERE match_id = ? AND user_id = 'u-anna'", id);
    const insert = (table, o) => h.db.sqlite.prepare(`INSERT INTO ${table} (${Object.keys(o)}) VALUES (${Object.keys(o).map(() => '?')})`).run(...Object.values(o));
    for (let i = 0; i < 65; i++) { insert('mp_matches', { ...row, id: `vecchia${i}`, status: 'finished', updated_at: '2027-01-11T00:00:00.000Z', finished_at: '2027-01-11T00:00:00.000Z', deadline_at: null }); insert('mp_players', { ...player, match_id: `vecchia${i}` }); }
    const listed = (await list(h, 'anna')).data.matches;
    ok(listed[0]?.id === id && listed.length === 60, `${name}: con 65 partite concluse dopo, quella in corso è la prima dell’elenco`);
    const broken = await begin(h, config, mode);
    h.db.sqlite.prepare("UPDATE mp_matches SET state = '{', deadline_at = '2026-01-01T00:00:00.000Z' WHERE id = ?").run(broken); h.db.sqlite.prepare("UPDATE mp_tracks SET state = '{', history = '{' WHERE match_id = ?").run(broken);
    h.db.sqlite.prepare("UPDATE mp_matches SET config = json_set(config, '$.pace', 'lockstep') WHERE id = ? AND json_extract(config, '$.v') = 2").run(broken);
    const survived = await list(h, 'anna');
    ok(survived.status === 200 && survived.data.matches.some(m => m.id === id), `${name}: una partita illeggibile non toglie le altre dall’elenco (${survived.status})`); }
  // 5. saved turns, restart of the service, sweep, repeated reads
  { const h = mk(), id = await begin(h, config, mode);
    for (let week = 1; week <= 2; week++) { await confirm(h, 'anna', id, week); if (mode === 'human') await confirm(h, 'bruno', id, week); }
    const saved = () => JSON.stringify([one(h, 'SELECT status, week, state, winner_seat, result, deadline_at FROM mp_matches WHERE id = ?', id), h.db.sqlite.prepare('SELECT * FROM mp_tracks WHERE match_id = ? ORDER BY seat').all(id), h.db.sqlite.prepare('SELECT week, seat, decisions, status FROM mp_turns WHERE match_id = ? ORDER BY week, seat').all(id)]);
    const before = saved(), week = (await view(h, 'anna', id)).week;
    resetMpSchemaCache(); h.advanceSeconds(3600); await sweepMultiplayer(h.db, h.now(), { force: true });
    for (let i = 0; i < 3; i++) { await list(h, 'anna'); await view(h, 'anna', id); }
    ok(before === saved(), `${name}: riavvio, pulizia periodica e un’ora di assenza non toccano turni, settimana e stato`);
    const back = await view(h, 'anna', id), next = await confirm(h, 'anna', id, back.week);
    ok(back.week === week && back.status === 'running' && next.status === 200, `${name}: al rientro la partita riprende dalla settimana ${week}`);
    // the end: decided by the declared clock, once, with everything that was played
    h.advanceHours(24 * 30); const closed = await view(h, 'anna', id), frozen = saved(); await list(h, 'anna'); await sweepMultiplayer(h.db, h.now(), { force: true }); await view(h, 'anna', id);
    const played = one(h, "SELECT COUNT(*) AS n FROM mp_turns WHERE match_id = ? AND seat = 'A' AND auto IS NULL AND status = 'confirmed'", id).n, inList = (await list(h, 'anna')).data.matches.find(m => m.id === id);
    ok(played === 3 && inList && (closed.status !== 'finished' || (closed.result && frozen === saved())), `${name}: dopo un mese la partita è ancora nell’elenco (${inList?.status}), i tre turni giocati ci sono e il risultato non cambia più`); }
}

// ---------- 4. live ----------
for (const game of ['partito', 'corsa']) {
  const h = mk(), id = await begin(h, v2({ game, format: 'live', liveSeconds: 120 }));
  await confirm(h, 'anna', id, 1); await confirm(h, 'bruno', id, 1);
  h.advanceSeconds(80); await view(h, 'anna', id);   // Bruno has no signal for 80 seconds
  const first = await confirm(h, 'anna', id, 2), second = await confirm(h, 'anna', id, 3); h.advanceSeconds(2); const still = await view(h, 'anna', id);
  ok(first.data.match.week === 3 && second.status === 200 && still.status === 'running' && still.week === 3, `live ${game}: il primo turno di chi è assente si chiude subito, il secondo aspetta tutto l’orologio (settimana ${still.week}, ${still.status})`);
  h.advanceSeconds(40); const back = await view(h, 'bruno', id), done = await confirm(h, 'bruno', id, back.week);
  ok(back.status === 'running' && done.status === 200 && done.data.match.week === 4, `live ${game}: chi rientra entro l’orologio gioca il suo turno e la partita continua`);
  let gone = await view(h, 'anna', id); const from = Date.parse(h.now());
  for (let i = 0; i < 400 && gone.status === 'running'; i++) { if (!gone.turn.confirmed) await confirm(h, 'anna', id, gone.week); h.advanceSeconds(2); gone = await view(h, 'anna', id); }
  ok(gone.status === 'finished' && gone.result.winner.reason === 'forfait' && Date.parse(h.now()) - from >= 180_000, `live ${game}: chi non torna perde per forfait dopo due turni, non in pochi secondi (${(Date.parse(h.now()) - from) / 1000} s)`);
}
console.log(`Partita persa: ${passed} controlli superati, ${failures.length} falliti.`);
process.exit(failures.length ? 1 : 0);
