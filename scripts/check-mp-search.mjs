// The persistent search for an opponent (worker-mp-search.js) on a test database with a controlled clock: the game is «closed» simply because nobody calls the server. SIMULATED: real accounts of the harness and the real outbox of
// worker-push.js, but the provider of the notifications is a stand-in; the arrival on a physical phone is NOT proved here.
import './lib/strict-sqlite.mjs';   // first: a numbered parameter that reached SQLite would stop the suite on every version of Node
import { createHarness, samplePlayer } from './lib/mp-harness.mjs';
import { numberedToPlain } from './lib/d1-params.mjs';
import { handlePush, pushSweep, deliverPending } from '../worker-push.js';
import { sweepMultiplayer } from '../worker-mp-social.js';
import { searchPairing } from '../worker-multiplayer.js';
import { pairSearch } from '../worker-mp-search.js';
let count = 0; const failures = [];
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };
process.emitWarning = () => {};
const names = ['anna', 'bruno', 'carla', 'dario', 'elena', 'fabio'];
const h = createHarness(); h.addUsers(...names); h.env.PUSH_ENABLED = '1';
h.db.exec('CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL)');
const clock = () => new Date(h.now()), row = (sql, ...a) => h.db.sqlite.prepare(sql).get(...a), rows = (sql, ...a) => h.db.sqlite.prepare(sql).all(...a);
const json = (request, body, status = 200) => new Response(JSON.stringify(body), { status });
const accountOf = async (_db, request) => { const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, ''); return token ? { id: `u-${token}`, username: token, token } : null; };
const push = async (user, method, path, body) => { const url = new URL(`https://test.local${path}`); return (await handlePush(new Request(url, { method, headers: { authorization: `Bearer ${user}`, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }), h.env, url, { json, accountOf, ensureSchema: async () => {}, clock })).status; };
const token = (user, n = 1) => `${user[0].repeat(30)}:APA91bToken${n}_1234567890abcdefghij`;
const player = name => samplePlayer(`Partito ${name}`), config = (extra = {}) => ({ game: 'partito', format: 'async', weeks: 0, asyncHours: 72, timeout: 'forfeit', ...extra });
const search = (user, extra = {}, prefs = { days: 7 }, name = user) => h.call(user, 'POST', '/api/mp/queue', { config: config(extra), player: player(name), prefs });
const matchesOf = user => rows('SELECT match_id FROM mp_players WHERE user_id = ?', `u-${user}`).length;
await h.call('anna', 'GET', '/api/mp/friends');
for (const user of ['anna', 'bruno']) { await push(user, 'POST', '/api/push/register', { platform: 'android', token: token(user), deviceId: `dev-${user}-0001` }); await push(user, 'PUT', '/api/push/prefs', { enabled: true }); }
await push('anna', 'POST', '/api/push/register', { platform: 'android', token: token('anna', 2), deviceId: 'dev-anna-0002' });
await pushSweep(h.env, h.db, { clock });
// a stand-in of the provider: what is sent, to which device
const sent = []; h.env.FCM_SERVICE_ACCOUNT_JSON = undefined;
const outbox = like => rows('SELECT user_id, category, payload FROM push_outbox WHERE dedupe_key LIKE ?', like);

// ---- 1. the request survives the closed game, the match is one, the notice is one for each ----
{ const a = await search('anna'); is(a.status === 201 && a.data.state === 'searching' && a.data.persistent === true, 'richiesta creata e persistente');
  is(Boolean(a.data.id) && a.data.config.weeks === 0 && a.data.config.asyncHours === 72 && a.data.prefs.days === 7 && Math.abs((Date.parse(a.data.until) - Date.parse(a.data.since)) / 86400000 - 7) < 0.01, 'ID, durata, tempo per turno, permanenza e scadenza sono nella richiesta');
  const twice = await search('anna'); is(twice.data.id === a.data.id && rows("SELECT id FROM mp_searches WHERE user_id = 'u-anna'").length === 1, 'doppio clic: la stessa richiesta, non due');
  h.advanceHours(60); await sweepMultiplayer(h.db, h.now(), { force: true, pairing: searchPairing });
  is(row("SELECT status FROM mp_searches WHERE id = ?", a.data.id).status === 'searching', 'sessanta ore a gioco chiuso: la richiesta è ancora attiva');
  const before = matchesOf('anna'), b = await search('bruno'); is(b.data.state === 'matched', 'arriva un avversario con le stesse regole: partita trovata');
  const again = await search('bruno'); void again;
  is(matchesOf('anna') === before + 1 && rows("SELECT status FROM mp_searches WHERE match_id = ?", b.data.id).every(item => item.status === 'matched') && rows('SELECT id FROM mp_searches WHERE match_id = ?', b.data.id).length === 2, 'una sola partita per le due richieste, chiuse insieme');
  is(JSON.parse(row('SELECT config FROM mp_matches WHERE id = ?', b.data.id).config).endless === true && JSON.parse(row('SELECT config FROM mp_matches WHERE id = ?', b.data.id).config).rules.ranked === false, 'la partita trovata è illimitata e fuori classifica');
  await pushSweep(h.env, h.db, { clock }); await pushSweep(h.env, h.db, { clock });
  const notes = outbox('mf:%'); is(notes.length === 2 && new Set(notes.map(item => item.user_id)).size === 2, 'una notifica a testa, nessun duplicato dopo controlli ripetuti');
  is(notes.every(item => JSON.parse(item.payload).route === `multiplayer:match:${b.data.id}`), 'la notifica porta direttamente alla partita');
  is(outbox('lb:%').length === 0, 'l’abbinamento non genera anche la notifica di ingresso nella lobby');
  const hub = await h.call('anna', 'GET', '/api/mp/hub'); is(hub.data.counters.searchFound === 1, 'al rientro il contatore dice che c’è una partita trovata');
  const back = await h.call('anna', 'GET', '/api/mp/queue'); is(back.data.state === 'matched' && back.data.id === b.data.id, 'al rientro la ricerca porta alla partita');
  await h.call('anna', 'POST', '/api/mp/queue/seen', { id: b.data.id }); is((await h.call('anna', 'GET', '/api/mp/hub')).data.counters.searchFound === 0, 'aperta la partita, l’avviso sparisce');
  await h.call('bruno', 'DELETE', '/api/mp/queue'); }

// ---- 2. delivery: several devices, an expired token, no network, permission off ----
{ const { generateKeyPairSync } = await import('node:crypto'); const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  h.env.FCM_SERVICE_ACCOUNT_JSON = JSON.stringify({ type: 'service_account', project_id: 'prova', client_email: 'prova@prova.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }), token_uri: 'https://oauth2.googleapis.com/token' });
  let offline = true; const provider = async (url, init = {}) => { if (offline) throw new Error('rete assente'); if (String(url).includes('oauth2')) return new Response(JSON.stringify({ access_token: 'x', expires_in: 3600 })); const message = JSON.parse(init.body).message; sent.push(message.token); if (message.token === token('anna', 2)) return new Response(JSON.stringify({ error: { status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } }), { status: 404 }); return new Response(JSON.stringify({ name: 'ok' })); };
  const first = await deliverPending(h.env, h.db, { clock, fetchImpl: provider }); is(first.sent === 0 && first.retried === 2, 'senza rete il messaggio resta in coda e si riprova');
  offline = false; h.advanceHours(0.2); const second = await deliverPending(h.env, h.db, { clock, fetchImpl: provider });
  is(second.sent === 2 && sent.includes(token('anna')) && sent.includes(token('anna', 2)), 'tornata la rete parte una volta sola, verso tutti i dispositivi');
  is(!row("SELECT 1 AS yes FROM push_devices WHERE id IN (SELECT id FROM push_devices WHERE token = ?)", token('anna', 2)), 'il token scaduto viene tolto');
  const n = sent.length; h.advanceHours(1); await pushSweep(h.env, h.db, { clock }); await deliverPending(h.env, h.db, { clock, fetchImpl: provider }); is(sent.length === n, 'nessun secondo invio');
  h.env.FCM_SERVICE_ACCOUNT_JSON = undefined; }
{ // carla has no device and dario refused the permission: the inbox tells them
  await search('carla', { weeks: 12 }); await push('dario', 'POST', '/api/push/register', { platform: 'android', token: token('dario'), deviceId: 'dev-dario-0001' }); await push('dario', 'PUT', '/api/push/prefs', { enabled: false });
  const met = await search('dario', { weeks: 12 }); await pushSweep(h.env, h.db, { clock });
  is(met.data.state === 'matched' && outbox('mf:%').length === 2, 'permesso negato o nessun dispositivo: nessuna notifica in coda');
  const back = await h.call('carla', 'GET', '/api/mp/queue'); is(back.data.notices?.[0]?.kind === 'found' && back.data.notices[0].match === met.data.id, 'ma la partita trovata è negli avvisi al rientro'); }

// ---- 3. cancel, replace, expiry, retry with the same settings ----
{ const e = await search('elena', { weeks: 20, asyncHours: 24 }, { days: 1 }); const gone = await h.call('elena', 'DELETE', '/api/mp/queue');
  is(gone.data.cancelled === true && gone.data.config.weeks === 20 && gone.data.config.asyncHours === 24, 'annullata: la risposta conserva le impostazioni');
  const retry = await h.call('elena', 'POST', '/api/mp/queue/retry', { id: e.data.id }); is(retry.status === 201 && retry.data.id !== e.data.id && retry.data.config.weeks === 20 && retry.data.config.asyncHours === 24 && retry.data.prefs.days === 1, 'riprova: nuova richiesta con le stesse impostazioni');
  h.advanceHours(25); await sweepMultiplayer(h.db, h.now(), { force: true, pairing: searchPairing }); is(row('SELECT status FROM mp_searches WHERE id = ?', retry.data.id).status === 'expired', 'finito il giorno scelto la richiesta scade');
  const told = await h.call('elena', 'GET', '/api/mp/queue'); is(told.data.state === 'expired' && told.data.notices[0].config.weeks === 20 && (await h.call('elena', 'GET', '/api/mp/hub')).data.counters.searchClosed === 1, 'la scadenza è detta al rientro, con le impostazioni');
  await search('elena', { weeks: 6 }); const other = await search('elena', { weeks: 12 }); is(rows("SELECT id FROM mp_searches WHERE user_id = 'u-elena' AND status = 'searching'").length === 1 && other.data.config.weeks === 12, 'una ricerca diversa sostituisce la precedente'); await h.call('elena', 'DELETE', '/api/mp/queue');
  const foreign = await h.call('fabio', 'POST', '/api/mp/queue/retry', { id: retry.data.id }); is(foreign.status === 404, 'nessuno può riprendere la ricerca di un altro'); }

// ---- 4. two opponents on the same request, in the same moment ----
{ const k = createHarness(); const many = Array.from({ length: 13 }, (_, i) => `u${i}`); k.addUsers(...many);
  await k.call('u0', 'GET', '/api/mp/friends');
  await Promise.all(many.map(user => k.call(user, 'POST', '/api/mp/queue', { config: config(), player: player(user), prefs: {} })));
  const r = (sql, ...a) => k.db.sqlite.prepare(sql).all(...a), per = r("SELECT user_id, COUNT(*) AS n FROM mp_players GROUP BY user_id");
  is(per.every(item => item.n === 1), 'tredici richieste insieme: nessuno riceve due partite'); is(r('SELECT id FROM mp_matches').length === 6 && r("SELECT id FROM mp_searches WHERE status = 'searching'").length === 1, 'sei partite e una sola richiesta ancora in attesa');
  is(r('SELECT match_id, COUNT(*) AS n FROM mp_players GROUP BY match_id').every(item => item.n === 2), 'ogni partita ha due giocatori');
  const left = r("SELECT id FROM mp_searches WHERE status = 'searching'")[0].id; is(await pairSearch(k.db, r("SELECT id FROM mp_searches WHERE status = 'matched'")[0].id, k.now(), { isBlocked: async () => false, partiesClash: () => false, activeCount: async () => 0, maxActive: 5, nameOf: async () => 'x', randomHex: () => 'zz' }) === null && r('SELECT id FROM mp_matches').length === 6, 'una richiesta già chiusa non apre un’altra partita'); void left; }

// ---- 5. blocked people, a full list, an opponent who never confirms, a deleted account ----
{ const k = createHarness(); k.addUsers('gina', 'hugo', 'ivo', 'lia'); const r = (sql, ...a) => k.db.sqlite.prepare(sql).get(...a), go = (user, extra) => k.call(user, 'POST', '/api/mp/queue', { config: config(extra), player: player(user), prefs: {} });
  await k.call('gina', 'GET', '/api/mp/friends'); await k.call('gina', 'POST', '/api/mp/blocks', { username: 'hugo' });
  await go('hugo'); is((await go('gina')).data.state === 'searching', 'chi si è bloccato non viene mai abbinato'); await k.call('gina', 'DELETE', '/api/mp/blocks/hugo');
  await sweepMultiplayer(k.db, k.now(), { force: true, pairing: searchPairing }); const m = r("SELECT match_id FROM mp_searches WHERE user_id = 'u-gina' AND status = 'matched'"); is(Boolean(m?.match_id), 'tolto il blocco, il controllo periodico li fa incontrare a gioco chiuso');
  await k.call('gina', 'POST', `/api/mp/matches/${m.match_id}/confirm-start`, {}); k.advanceHours(40); await sweepMultiplayer(k.db, k.now(), { force: true, pairing: searchPairing });
  const note = await k.call('gina', 'GET', '/api/mp/queue'); is(note.data.notices[0]?.kind === 'match-expired', 'avversario che non conferma: la partita si chiude e l’avviso lo dice'); const retry = await k.call('gina', 'POST', '/api/mp/queue/retry', { id: note.data.notices[0].id }); is(retry.data.state === 'searching', 'e si riprova con le stesse impostazioni');
  k.db.sqlite.prepare("UPDATE mp_searches SET config = json_set(config, '$.weeks', 7) WHERE status = 'searching'").run(); await sweepMultiplayer(k.db, k.now(), { force: true, pairing: searchPairing }); is(r('SELECT status, reason FROM mp_searches WHERE id = ?', retry.data.id).status === 'invalid', 'regole non più offerte: la richiesta si chiude con il motivo'); }

// ---- 6. a live match needs both in front of the screen ----
{ await h.call('elena', 'POST', '/api/mp/queue', { config: { game: 'partito', format: 'live', liveSeconds: 90 }, player: player('elena') }); const s = await h.call('elena', 'GET', '/api/mp/queue'); is(s.data.persistent === false, 'la diretta non promette di cercare a gioco chiuso');
  h.advanceSeconds(200); const f = await h.call('fabio', 'POST', '/api/mp/queue', { config: { game: 'partito', format: 'live', liveSeconds: 90 }, player: player('fabio') }); is(f.data.state === 'searching', 'chi ha chiuso la pagina non viene abbinato in diretta'); }
for (const text of rows('SELECT payload FROM push_outbox').map(item => item.payload)) is(!/u-anna|u-bruno|@/.test(text), 'nessun ID interno o indirizzo nelle notifiche');
// ---- 7. the stand-in speaks the dialect of D1: numbered parameters keep their meaning, none reaches SQLite as a name ----
{ const [text, values] = numberedToPlain('SELECT ?1 AS a, ?2 AS b, ?1 AS c', ['x', 'y']); is(text === 'SELECT ? AS a, ? AS b, ? AS c' && values.join('') === 'xyx', 'un parametro numerato usato due volte ripete il suo valore');
  const mixed = await h.db.prepare('SELECT ?2 AS a, ?1 AS b').bind('uno', 'due').first(); is(mixed.a === 'due' && mixed.b === 'uno', 'l’ordine dei numeri è rispettato, come su D1');
  is(h.db.prepared.length > 100 && h.db.prepared.every(sql => !/\?\d/.test(sql)), 'nessun parametro numerato arriva a SQLite'); }
if (failures.length) { console.log(`\nRicerca persistente: ${failures.length} controlli falliti su ${count}.`); process.exit(1); }
console.log(`Ricerca persistente: ${count} controlli superati (server e notifiche simulati; la consegna su un telefono vero resta da provare).`);
