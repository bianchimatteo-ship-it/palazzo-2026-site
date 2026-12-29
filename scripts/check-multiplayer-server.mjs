// Multiplayer, server side: every rule of worker-multiplayer.js, run on a SQLite stand-in of D1 with a controlled clock. No PASS is printed unless every assertion held.
import { createHarness, samplePlayer, sampleConfig } from './lib/mp-harness.mjs';
import { resolveWeek, validateDecisions, viewFor, stableHash } from '../duel/duel-engine.js';
const failures = []; let count = 0;
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };
const eq = (a, b, text) => is(JSON.stringify(a) === JSON.stringify(b), `${text} (atteso ${JSON.stringify(b)}, ottenuto ${JSON.stringify(a)})`);
const quiet = process.emitWarning; process.emitWarning = () => {};

async function openMatch(h, config = sampleConfig(), mode = 'human') {
  const c = await h.call('anna', 'POST', '/api/mp/matches', { config, player: samplePlayer('Partito Anna'), mode });
  return c;
}
async function startHuman(h, config) {
  const c = await openMatch(h, config);
  const j = await h.call('bruno', 'POST', '/api/mp/join', { code: c.data.code, player: samplePlayer('Partito Bruno', { profile: 'comunicatore', lean: 0.3 }) });
  await h.call('anna', 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {});
  await h.call('bruno', 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {});
  return { id: c.data.id, code: c.data.code, join: j };
}
const plan = (extra = {}) => ({ activities: [{ id: 'cittadini' }, { id: 'ascolto' }, { id: 'intervista' }], ...extra });
const get = async (h, user, id) => (await h.call(user, 'GET', `/api/mp/matches/${id}`)).data.match;

// ---------- disabled and login ----------
{
  const off = createHarness({ enabled: false });
  const status = await off.call('anna', 'GET', '/api/mp/status'); is(status.data.enabled === false, 'senza MULTIPLAYER_ENABLED il servizio dichiara di essere spento');
  const create = await off.call('anna', 'POST', '/api/mp/matches', { config: sampleConfig(), player: samplePlayer() }); is(create.status === 404 && create.data.code === 'disabled', 'spento: nessuna partita si crea');
  const tables = off.db.sqlite.prepare("SELECT name FROM sqlite_master WHERE name LIKE 'mp_%'").all(); is(tables.length === 0, 'spento: nessuna tabella mp_* viene creata');
  const h = createHarness();
  const anon = await h.call(null, 'GET', '/api/mp/matches'); is(anon.status === 401, 'senza accesso: 401');
  const rules = await h.call('anna', 'GET', '/api/mp/rules'); is(rules.data.rules.scenarios.length === 4 && rules.data.rules.objectives.length === 5, 'le regole elencano 4 scenari e 5 obiettivi');
}

// ---------- invitations and joining ----------
{
  const h = createHarness();
  const c = await openMatch(h);
  is(c.status === 201 && /^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(c.data.code), 'il codice ha 10 caratteri non prevedibili');
  const stored = h.db.sqlite.prepare('SELECT * FROM mp_invites').all();
  is(stored.length === 1 && !JSON.stringify(stored).includes(c.data.code.replace('-', '')), 'il codice è salvato solo come hash');
  is(c.data.codeExpires && Date.parse(c.data.codeExpires) - Date.parse(h.now()) === 48 * 3600000, 'il codice scade dopo 48 ore');
  const stranger = await h.call('carla', 'GET', `/api/mp/matches/${c.data.id}`); is(stranger.status === 404, 'un estraneo non vede nemmeno che la partita esiste');
  const own = await h.call('anna', 'POST', '/api/mp/join', { code: c.data.code, player: samplePlayer() }); is(own.status === 409 && own.data.code === 'own', 'non ci si unisce alla propria partita');
  const wrong = await h.call('bruno', 'POST', '/api/mp/join', { code: 'AAAAA-BBBBB', player: samplePlayer('Partito Bruno') }); is(wrong.status === 404, 'codice sbagliato: 404');
  const ok = await h.call('bruno', 'POST', '/api/mp/join', { code: c.data.code.toLowerCase().replace('-', ' '), player: samplePlayer('Partito Bruno') }); is(ok.status === 200, 'il codice si accetta anche in minuscolo e con spazi');
  const third = await h.call('carla', 'POST', '/api/mp/join', { code: c.data.code, player: samplePlayer('Partito Carla') }); is(third.status === 404, 'il codice usato non vale una seconda volta');
  const m = await get(h, 'anna', c.data.id); is(m.status === 'ready' && m.players.length === 2, 'con due giocatori la partita è pronta, in attesa delle conferme');
  // expiry
  const d = await openMatch(h); h.advanceHours(49);
  const late = await h.call('dario', 'POST', '/api/mp/join', { code: d.data.code, player: samplePlayer('Partito Dario') }); is(late.status === 404, 'un codice scaduto non funziona');
  // rate limit on guesses
  let limited = 0; for (let i = 0; i < 12; i++) { const r = await h.call('eva', 'POST', '/api/mp/join', { code: `ZZZZ${i}-ZZZZ${i}`, player: samplePlayer('Eva') }); if (r.status === 429) limited++; }
  is(limited >= 3, `i tentativi di codice sono limitati (${limited} rifiutati su 12)`);
}

// ---------- the creator configures, both confirm ----------
{
  const h = createHarness();
  const bad = await h.call('anna', 'POST', '/api/mp/matches', { config: sampleConfig({ scenario: 'comunale', objective: 'governo' }), player: samplePlayer() }); is(bad.status === 422, 'un obiettivo non previsto per il livello è rifiutato');
  const badWeeks = await h.call('anna', 'POST', '/api/mp/matches', { config: sampleConfig({ weeks: 7 }), player: samplePlayer() }); is(badWeeks.status === 422, 'durata non ammessa rifiutata');
  const badParty = await h.call('anna', 'POST', '/api/mp/matches', { config: sampleConfig(), player: samplePlayer('', { priorities: ['sanita'] }) }); is(badParty.status === 422, 'partito senza nome e priorità incomplete rifiutato');
  const { id } = await (async () => { const c = await openMatch(h); await h.call('bruno', 'POST', '/api/mp/join', { code: c.data.code, player: samplePlayer('Partito Bruno') }); return c.data; })();
  await h.call('anna', 'POST', `/api/mp/matches/${id}/confirm-start`, {});
  let m = await get(h, 'anna', id); is(m.status === 'ready', 'con una sola conferma la partita non comincia');
  await h.call('bruno', 'POST', `/api/mp/matches/${id}/confirm-start`, {});
  m = await get(h, 'anna', id); is(m.status === 'running' && m.week === 1 && m.game.week === 1, 'con entrambe le conferme comincia la settimana 1');
  is(m.deadline && Date.parse(m.deadline) - Date.parse(h.now()) === 24 * 3600000, 'la scadenza del turno segue la configurazione (24 ore)');
}

// ---------- weekly turn: privacy, locking, duplicates, concurrency ----------
{
  const h = createHarness();
  const { id } = await startHuman(h);
  const a1 = await get(h, 'anna', id);
  const text = JSON.stringify(a1);
  is(!/"latent"|"base":/.test(text) && a1.seed === undefined, 'la vista non contiene le quote vere né il seme');
  const bFunds = (await get(h, 'bruno', id)).game.me.res.treasury;
  is(!text.includes(`"treasury":${bFunds}`) || a1.game.me.res.treasury === bFunds, 'la tesoreria dell’altro partito non è nella vista');
  is(a1.game.parties.B.res === undefined && a1.game.parties.B.closeness === undefined, 'del partito avversario si vedono solo i dati pubblici');
  const tooMany = await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: { activities: Array(7).fill({ id: 'cittadini' }) } });
  is(tooMany.status === 422, 'un piano che supera i punti azione è rifiutato dal server');
  const limit = await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: { activities: [{ id: 'raccolta' }, { id: 'raccolta' }] } });
  is(limit.status === 422 && /già fatta/.test(limit.data.error), 'il limite settimanale di un’attività vale anche per il server');
  const unknown = await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: { activities: [{ id: 'inesistente' }] } }); is(unknown.status === 422, 'un’attività sconosciuta è rifiutata');
  const stale = await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 9, decisions: plan() }); is(stale.status === 409 && stale.data.code === 'stale-week', 'una settimana sbagliata è rifiutata');
  const draft = await h.call('anna', 'PUT', `/api/mp/matches/${id}/turn`, { week: 1, decisions: plan() }); is(draft.status === 200 && draft.data.match.turn.confirmed === false, 'la bozza si salva senza confermare');
  const bView = await get(h, 'bruno', id); is(bView.turn.opponentConfirmed === false && !JSON.stringify(bView).includes('"draft":{"activities":[{"id":"cittadini"}'), 'la bozza di uno non è visibile all’altro');
  const key = 'turno-anna-0001';
  const c1 = await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: plan() }, { 'idempotency-key': key });
  is(c1.status === 200 && c1.data.match.turn.confirmed === true, 'il turno si conferma');
  const c2 = await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: plan() }, { 'idempotency-key': key });
  is(c2.text === c1.text, 'la stessa chiave dà la stessa risposta, senza rifare nulla');
  const c3 = await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: plan({ activities: [{ id: 'social' }] }) }, { 'idempotency-key': 'altra-chiave-9999' });
  is(c3.status === 409 && c3.data.code === 'locked', 'un turno confermato non si cambia');
  const reuse = await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/draft-x`, { week: 1 }, { 'idempotency-key': key }); is(reuse.status === 409 || reuse.status === 404, 'la stessa chiave su un’altra richiesta non vale');
  const afterA = await get(h, 'bruno', id); is(afterA.turn.opponentConfirmed === true && afterA.week === 1, 'dopo la conferma di uno, l’altro sa solo che ha confermato (la settimana non avanza)');
  // concurrency: B confirms twice at the same time with different keys → only one confirmation, one resolution
  const [r1, r2] = await Promise.all([
    h.call('bruno', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: plan({ activities: [{ id: 'social' }, { id: 'cittadini' }] }) }, { 'idempotency-key': 'turno-bruno-001' }),
    h.call('bruno', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: plan({ activities: [{ id: 'diretta-domande' }] }) }, { 'idempotency-key': 'turno-bruno-002' })
  ]);
  is([r1.status, r2.status].sort().join() === '200,409', `due conferme contemporanee: una vince, l’altra è bloccata (${r1.status}, ${r2.status})`);
  const after = await get(h, 'anna', id);
  is(after.week === 2, `la settimana avanza di una sola unità (${after.week})`);
  const snaps = h.db.sqlite.prepare('SELECT COUNT(*) n FROM mp_snapshots WHERE match_id = ? AND week = 1').get(id).n; is(snaps === 1, 'una sola istantanea per la settimana risolta');
  const events = h.db.sqlite.prepare("SELECT COUNT(*) n FROM mp_events WHERE match_id = ? AND kind = 'sondaggio'").get(id).n; is(events === 1, 'un solo rapporto pubblicato');
  const rep = after.game.reports.at(-1); is(rep && rep.week === 1 && rep.poll, 'il rapporto settimanale è pubblicato');
  is(after.game.myReport && after.game.myReport.lines.length > 0, 'ognuno riceve il proprio rapporto privato');
  const bAfter = await get(h, 'bruno', id); is(!JSON.stringify(bAfter.game.myReport).includes('Raccolta'), 'il rapporto privato di uno non va all’altro');
  eq(after.game.stateHash, bAfter.game.stateHash, 'i due giocatori vedono lo stesso stato pubblico');
  // replay: the snapshots and the plans rebuild the same week
  const s0 = JSON.parse(h.db.sqlite.prepare('SELECT state FROM mp_snapshots WHERE match_id = ? AND week = 0').get(id).state);
  const s1 = JSON.parse(h.db.sqlite.prepare('SELECT state FROM mp_snapshots WHERE match_id = ? AND week = 1').get(id).state);
  const turns = h.db.sqlite.prepare("SELECT seat, decisions FROM mp_turns WHERE match_id = ? AND week = 1 AND status = 'confirmed'").all(id);
  const rebuilt = resolveWeek(s0, Object.fromEntries(turns.map(t => [t.seat, JSON.parse(t.decisions)]))).world;
  eq(stableHash(rebuilt), stableHash(s1), 'la settimana si ricostruisce identica dalle istantanee e dai piani registrati');
}

// ---------- time rules: deadline, automatic turn, forfeit, extension, abandon ----------
{
  const h = createHarness();
  const { id } = await startHuman(h, sampleConfig({ weeks: 12, turnHours: 12, timeout: 'forfeit' }));
  await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: plan() });
  const ext = await h.call('bruno', 'POST', `/api/mp/matches/${id}/extension`, { action: 'request' }); is(ext.status === 200 && ext.data.match.extension?.status === 'pending', 'si chiede una proroga');
  const self = await h.call('bruno', 'POST', `/api/mp/matches/${id}/extension`, { action: 'accept' }); is(self.status === 409, 'la proroga non si concede da soli');
  const before = (await get(h, 'anna', id)).deadline;
  const acc = await h.call('anna', 'POST', `/api/mp/matches/${id}/extension`, { action: 'accept' });
  is(Date.parse(acc.data.match.deadline) - Date.parse(before) === 24 * 3600000, 'la proroga concessa sposta la scadenza di 24 ore');
  const again = await h.call('bruno', 'POST', `/api/mp/matches/${id}/extension`, { action: 'request' }); is(again.status === 409 && again.data.code === 'used', 'una sola proroga a testa');
  h.advanceHours(12 + 24 + 1);
  let m = await get(h, 'anna', id);
  is(m.week === 2, 'scaduto il tempo, il turno si chiude da solo (settimana 2)');
  is(m.game.reports.at(-1).week === 1, 'il rapporto della settimana chiusa dal tempo è pubblicato');
  const log = h.db.sqlite.prepare("SELECT text FROM mp_events WHERE match_id = ? AND kind = 'turno'").all(id).map(r => r.text).join(' '); is(/turno automatico/.test(log), 'il turno automatico è dichiarato nel registro');
  await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 2, decisions: plan() });
  h.advanceHours(13);
  m = await get(h, 'anna', id);
  is(m.status === 'finished' && m.winner === 'A' && m.result.winner.reason === 'forfait', `due turni saltati di fila: forfait (${m.status}, ${m.winner})`);
  const blocked = await h.call('bruno', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 3, decisions: plan() }); is(blocked.status === 409, 'a partita conclusa non si gioca più');
  // abandon
  const g = createHarness(); const x = await startHuman(g);
  const ab = await g.call('bruno', 'POST', `/api/mp/matches/${x.id}/abandon`, {}); is(ab.data.match.status === 'finished' && ab.data.match.winner === 'A' && ab.data.match.result.winner.reason === 'abbandono', 'chi abbandona perde la partita');
  const hist = await g.call('anna', 'GET', `/api/mp/matches/${x.id}/history`); is(hist.data.snapshots.length >= 2, 'lo storico conserva le istantanee');
  const done = await g.call('anna', 'GET', '/api/mp/matches'); is(done.data.matches[0].status === 'finished' && done.data.matches[0].winner === 'A', 'la partita conclusa è nello storico con il risultato');
}

// ---------- the AI opponent ----------
{
  const h = createHarness();
  const c = await openMatch(h, sampleConfig({ weeks: 6 }), 'ai');
  is(c.status === 201 && !c.data.code, 'la partita contro l’AI non ha bisogno di un secondo giocatore');
  let m = await get(h, 'anna', c.data.id); is(m.status === 'ready' && m.players[1].kind === 'ai' && m.players[1].startConfirmed, 'l’AI è già pronta');
  await h.call('anna', 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {});
  m = await get(h, 'anna', c.data.id); is(m.status === 'running', 'basta la conferma del giocatore');
  let weeks = 0;
  while (m.status === 'running' && weeks < 12) {
    const r = await h.call('anna', 'POST', `/api/mp/matches/${c.data.id}/turn/confirm`, { week: m.week, decisions: plan() }, { 'idempotency-key': `ai-turn-${m.week}-0001` });
    is(r.status === 200, `turno ${m.week} contro l’AI confermato (${r.status} ${r.data?.error ?? ''})`);
    m = r.data.match; weeks++;
  }
  is(m.status === 'finished' && m.week >= 6 && m.winner, `la partita contro l’AI arriva a conclusione con un vincitore (${m.status}, sett. ${m.week})`);
  const turns = h.db.sqlite.prepare("SELECT week, seat, auto FROM mp_turns WHERE match_id = ? AND seat = 'B'").all(c.data.id); is(turns.length >= 6 && turns.every(t => t.auto === 'ai'), 'l’AI conferma ogni turno da sola, sul server');
  // same format: the final state of an AI match is the same structure as a human match
  is(m.game.parties.B.kind === 'ai' && m.game.config.rules.rewards === false, 'stesso formato, e le ricompense con video sono escluse');
  // a lobby can become an AI match only by the creator's choice
  const lobby = await openMatch(h); const notOwner = await h.call('bruno', 'POST', `/api/mp/matches/${lobby.data.id}/ai`, { level: 'base' }); is(notOwner.status === 404, 'un estraneo non può trasformare la partita');
  const toAi = await h.call('anna', 'POST', `/api/mp/matches/${lobby.data.id}/ai`, { level: 'difficile' }); is(toAi.status === 200 && toAi.data.match.mode === 'ai' && toAi.data.match.status === 'ready', 'chi crea può scegliere di sfidare l’AI al posto di aspettare');
  const code = await h.call('bruno', 'POST', '/api/mp/join', { code: lobby.data.code, player: samplePlayer('Bruno') }); is(code.status === 404, 'dopo la scelta l’invito non vale più');
  const open1 = await h.call('anna', 'POST', '/api/mp/matches', { config: sampleConfig(), player: samplePlayer(), mode: 'human', visibility: 'open' });
  const list = await h.call('bruno', 'GET', '/api/mp/open'); is(list.data.matches.some(item => item.id === open1.data.id), 'la ricerca di avversari mostra le partite aperte');
  const joinOpen = await h.call('bruno', 'POST', `/api/mp/matches/${open1.data.id}/join`, { player: samplePlayer('Bruno') }); is(joinOpen.status === 200, 'ci si unisce a una partita aperta');
  const closed = await h.call('carla', 'POST', `/api/mp/matches/${lobby.data.id}/join`, { player: samplePlayer('Carla') }); is(closed.status === 404, 'una partita privata non si apre senza il codice');
}

// ---------- negotiations ----------
{
  const h = createHarness();
  const { id } = await startHuman(h, sampleConfig({ scenario: 'regionale', objective: 'governo', weeks: 12 }));
  const bad = await h.call('anna', 'POST', `/api/mp/matches/${id}/negotiations`, { type: 'alleanza', terms: { weeks: 4 } }); is(bad.status === 422, 'un’alleanza senza territori è rifiutata');
  const prop = await h.call('anna', 'POST', `/api/mp/matches/${id}/negotiations`, { type: 'governo', terms: { weeks: 6, payment: 0 } }); is(prop.status === 200, 'si invia una proposta strutturata');
  const mine = await h.call('anna', 'POST', `/api/mp/matches/${id}/negotiations/n1`, { action: 'accetta' }); is(mine.status === 422, 'il proponente non risponde alla propria proposta');
  const counter = await h.call('bruno', 'POST', `/api/mp/matches/${id}/negotiations/n1`, { action: 'controproposta', counter: { type: 'governo', terms: { weeks: 3, payment: 0 } } });
  is(counter.status === 200 && counter.data.match.game.negotiations.length === 2 && counter.data.match.game.negotiations[0].status === 'controproposta', 'la controproposta chiude la prima e ne apre una nuova');
  const accept = await h.call('anna', 'POST', `/api/mp/matches/${id}/negotiations/n2`, { action: 'accetta' });
  is(accept.status === 200 && accept.data.match.game.deals.length === 1 && accept.data.match.game.deals[0].terms.weeks === 3, 'l’accordo firmato ha durata e condizioni verificabili');
  const capBefore = (await get(h, 'anna', id)).game.me.res.capital;
  const rev = await h.call('bruno', 'POST', `/api/mp/matches/${id}/deals/n2/revoke`, {}); is(rev.status === 200 && rev.data.match.game.deals[0].status === 'revocata', 'si può ritirare il sostegno');
  const repB = (await get(h, 'bruno', id)).game.me.stats.reputation; is(repB < 50, `chi ritira paga la reputazione (${repB})`);
  void capBefore;
  const rows = h.db.sqlite.prepare('SELECT id, status FROM mp_negotiations WHERE match_id = ? ORDER BY id').all(id); is(rows.length === 2 && rows[1].status === 'revocata', 'lo storico delle trattative è registrato');
  const stranger = await h.call('carla', 'POST', `/api/mp/matches/${id}/negotiations`, { type: 'governo', terms: { weeks: 3 } }); is(stranger.status === 404, 'un estraneo non può trattare');
}
process.emitWarning = quiet;
if (failures.length) { console.error(`\nMultiplayer (server): ${failures.length} controlli falliti su ${count}.`); process.exit(1); }
console.log(`Multiplayer (server) verificato: ${count} controlli superati.`);
