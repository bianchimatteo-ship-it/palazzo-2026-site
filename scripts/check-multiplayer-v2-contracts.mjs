// Multiplayer 2.0 · i contratti del server: l'OBIETTIVO lo decide il server (mai il client), il programma del partito (3-4 priorità e 4 posizioni) viaggia dal modulo alla partita, l'allenamento contro
// l'IA e i tornei nuovi sono partite di seconda versione (la seconda pista la gioca il server), le partite di prima versione restano come sono. Dati sintetici, D1 di prova, orologio controllato.
import { createHarness, samplePlayer } from './lib/mp-harness.mjs';
import { normalizeConfig, normalizePlayer } from '../duel/duel-engine.js';
import { OBJECTIVE_BY_SCENARIO } from '../duel/duel-rules.js';
const failures = []; let count = 0;
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };
const quiet = process.emitWarning; process.emitWarning = () => {};
const plan = () => ({ activities: [{ id: 'cittadini' }, { id: 'ascolto' }, { id: 'intervista' }] });
const cfg = (extra = {}) => ({ game: 'partito', format: 'async', scenario: 'comunale', weeks: 12, asyncHours: 72, ...extra });
const row = (h, sql, ...a) => h.db.sqlite.prepare(sql).get(...a);
const rows = (h, sql, ...a) => h.db.sqlite.prepare(sql).all(...a);
const view = async (h, user, id) => (await h.call(user, 'GET', `/api/mp/matches/${id}`)).data.match;

// ---------- the objective is the server's ----------
for (const scenario of ['comunale', 'provinciale', 'regionale', 'nazionale']) {
  const r = normalizeConfig(cfg({ scenario, objective: 'riforma' }));
  is(r.ok && r.config.objective === OBJECTIVE_BY_SCENARIO[scenario], `${scenario}: l’obiettivo lo sceglie il server (${r.config.objective}), non il client («riforma»)`);
  const tampered = normalizeConfig(cfg({ scenario, objective: 'inventato' }));
  is(tampered.ok && tampered.config.objective === OBJECTIVE_BY_SCENARIO[scenario], `${scenario}: un obiettivo inventato non rompe nulla, vale quello del server`);
  const missing = normalizeConfig(cfg({ scenario, objective: undefined }));
  is(missing.ok && missing.config.objective === OBJECTIVE_BY_SCENARIO[scenario], `${scenario}: senza obiettivo la partita nasce con quello del server`);
}
is(normalizeConfig({ game: 'corsa', format: 'async', weeks: 12, objective: 'primo-partito', scenario: 'comunale' }).config.objective === 'governo', 'Corsa: sempre «formare un governo», qualunque cosa dica il client');
{ const v1 = normalizeConfig({ scenario: 'comunale', objective: 'maggioranza', mode: 'deadline', weeks: 6 }); is(v1.ok && v1.config.objective === 'maggioranza' && v1.config.v === undefined, 'prima versione: l’obiettivo chiesto resta (nessun cambio retroattivo)'); }

// ---------- scenario and town are nobody's choice: the server gives both players the same ones, whatever a client (an old page, a hand-written request) sends ----------
{ const h = createHarness(); h.addUsers('anna', 'bruno', 'carla'); const seen = [];
  for (const extra of [{}, { scenario: 'comunale', place: { name: 'Bergamo', code: '016024' } }, { scenario: 'regionale', objective: 'riforma' }]) {
    const { scenario, ...bare } = cfg(); const c = await h.call('anna', 'POST', '/api/mp/matches', { config: { ...bare, ...extra }, player: samplePlayer('Partito Anna'), mode: 'human' });
    is(c.status === 201, 'la partita nasce anche senza scenario'); seen.push(row(h, 'SELECT config FROM mp_matches WHERE id = ?', c.data.id).config); }
  for (const scenario of ['inventato', 'dittatura', 'monarchia']) { const { scenario: _, ...bare } = cfg(), c = await h.call('anna', 'POST', '/api/mp/matches', { config: { ...bare, scenario }, player: samplePlayer('Partito Anna'), mode: 'human' }); is(c.status === 422 && /Classica realistica/.test(c.text), `«${scenario}»: rifiutata, non trasformata in un’altra partita`); }
  is(new Set(seen).size === 1 && JSON.parse(seen[0]).scenario === 'nazionale' && JSON.parse(seen[0]).place === null, 'tre richieste diverse, la stessa identica partita: nazionale, senza Comune');
  const q1 = await h.call('bruno', 'POST', '/api/mp/queue', { config: cfg({ scenario: 'comunale' }), player: samplePlayer('Partito Bruno') }); const q2 = await h.call('carla', 'POST', '/api/mp/queue', { config: cfg({ scenario: 'regionale' }), player: samplePlayer('Partito Carla') });
  is(q1.status < 300 && q2.data.state === 'matched', 'ricerca: due pagine con scenari diversi si incontrano, perché lo scenario è uno solo'); }

// ---------- the programme: 3-4 priorities and the four positions (second version); exactly 3 in the first ----------
{ const base = samplePlayer('Partito Prova');
  const four = normalizePlayer({ ...base, priorities: ['sanita', 'lavoro', 'scuola', 'ambiente'], positions: { economia: 2, welfare: 5, ambiente: 4, europa: 1 }, party: { ...base.party, description: 'Un partito di prova' } }, 'x', { second: true });
  is(four.ok && four.player.priorities.length === 4 && four.player.positions.welfare === 5 && four.player.positions.europa === 1 && four.player.party.description === 'Un partito di prova', 'seconda versione: quattro priorità, quattro posizioni e descrizione');
  const three = normalizePlayer({ ...base }, 'x', { second: true }); is(three.ok && three.player.priorities.length === 3 && three.player.positions.economia === 3, 'seconda versione: tre priorità valgono, le posizioni mancanti sono al centro');
  const two = normalizePlayer({ ...base, priorities: ['sanita', 'lavoro'] }, 'x', { second: true }); is(!two.ok, 'seconda versione: due priorità non bastano');
  const five = normalizePlayer({ ...base, priorities: ['sanita', 'lavoro', 'scuola', 'ambiente', 'fisco'] }, 'x', { second: true }); is(five.ok && five.player.priorities.length === 4, 'seconda versione: le priorità oltre la quarta sono ignorate');
  const wild = normalizePlayer({ ...base, positions: { economia: 99, welfare: -3, ambiente: 'x', europa: 2.4 } }, 'x', { second: true }); is(wild.ok && wild.player.positions.economia === 3 && wild.player.positions.welfare === 3 && wild.player.positions.ambiente === 3 && wild.player.positions.europa === 2, 'posizioni fuori scala o illeggibili: al centro, mai oltre 1-5');
  const old4 = normalizePlayer({ ...base, priorities: ['sanita', 'lavoro', 'scuola', 'ambiente'] }, 'x'); is(old4.ok && old4.player.priorities.length === 3 && old4.player.positions === undefined, 'prima versione: sempre tre priorità e nessuna posizione');
  const old2 = normalizePlayer({ ...base, priorities: ['sanita', 'lavoro'] }, 'x'); is(!old2.ok, 'prima versione: due priorità restano rifiutate'); }

// ---------- the programme travels: create → invite → join → view, and the objective with it ----------
{ const h = createHarness(); h.addUsers('anna', 'bruno');
  const a = { ...samplePlayer('Partito Anna'), priorities: ['sanita', 'lavoro', 'scuola', 'ambiente'], positions: { economia: 2, welfare: 4, ambiente: 5, europa: 1 } };
  const b = { ...samplePlayer('Partito Bruno', { profile: 'comunicatore' }), priorities: ['fisco', 'sicurezza', 'economia'], positions: { economia: 5, welfare: 1, ambiente: 2, europa: 3 } };
  const c = await h.call('anna', 'POST', '/api/mp/matches', { config: cfg({ scenario: 'regionale', objective: 'riforma' }), player: a, mode: 'human' });
  is(c.status === 201, 'la partita si crea con quattro priorità e quattro posizioni');
  const j = await h.call('bruno', 'POST', '/api/mp/join', { code: c.data.code, player: b });
  is(j.status === 200, 'l’ospite entra con il proprio partito e tre priorità');
  const m = await view(h, 'anna', c.data.id);
  is(m.config.objective === 'vincere-elezioni' && m.config.scenario === 'nazionale' && m.config.place === null && m.config.v === 2, 'scenario e obiettivo sono del server (nazionale, vincere le elezioni): quelli chiesti dal client (regionale, riforma) non contano');
  const setups = rows(h, 'SELECT seat, setup FROM mp_players WHERE match_id = ? ORDER BY seat', c.data.id).map(r => JSON.parse(r.setup));
  is(setups[0].priorities.length === 4 && setups[0].positions.welfare === 4 && setups[1].priorities.length === 3 && setups[1].positions.economia === 5, 'il programma resta memorizzato per ciascun giocatore (4+4 e 3+4)');
  await h.call('anna', 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {}); await h.call('bruno', 'POST', `/api/mp/matches/${c.data.id}/confirm-start`, {});
  const run = await view(h, 'anna', c.data.id);
  is(run.status === 'running' && run.config.objective === 'vincere-elezioni', 'la partita parte con l’obiettivo del server'); }

// ---------- training against the AI is second version: the AI plays ITS OWN track on the server ----------
{ const h = createHarness(); h.addUsers('anna'); const ranking0 = rows(h, "SELECT name FROM sqlite_master WHERE name = 'mp_ratings'").length;
  const made = await h.call('anna', 'POST', '/api/mp/matches', { config: cfg({ aiLevel: 'difficile', scenario: 'comunale' }), player: samplePlayer('Partito Anna'), mode: 'ai', aiLevel: 'difficile' });
  is(made.status === 201, 'l’allenamento si crea');
  const id = made.data.id;
  const stored = JSON.parse(row(h, 'SELECT config FROM mp_matches WHERE id = ?', id).config);
  is(stored.v === 2 && stored.format === 'async' && stored.resolution === 'tracks' && stored.rules.ranked === false && stored.rules.rewards === false, 'allenamento: seconda versione, ai propri tempi, né classificato né con ricompense');
  is(row(h, "SELECT kind FROM mp_players WHERE match_id = ? AND seat = 'B'", id).kind === 'ai', 'il secondo posto è un’IA gestita dal server');
  await h.call('anna', 'POST', `/api/mp/matches/${id}/confirm-start`, {});
  const tracks0 = rows(h, 'SELECT seat, week, status FROM mp_tracks WHERE match_id = ? ORDER BY seat', id);
  is(tracks0.length === 2 && tracks0.every(t => t.week === 1 && t.status === 'running'), 'partono le due piste: la tua e quella dell’IA');
  const r1 = await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week: 1, decisions: plan() });
  is(r1.status === 200, 'la prima settimana si conferma');
  const t1 = rows(h, 'SELECT seat, week, played FROM mp_tracks WHERE match_id = ? ORDER BY seat', id);
  is(t1[0].week === 2 && t1[1].week === 2 && t1[1].played === 1, 'l’IA gioca la sua settimana sul server, una per ogni tua settimana');
  const seen = JSON.stringify(await view(h, 'anna', id));
  const aiState = row(h, "SELECT state FROM mp_tracks WHERE match_id = ? AND seat = 'B'", id).state;
  is(!seen.includes('"decisions"') && !seen.includes(aiState.slice(0, 200)) && !/"tracks":\{[^}]*"state"/.test(seen), 'la vista del giocatore non contiene decisioni né lo stato della pista dell’IA');
  for (let week = 2; week <= 5; week++) await h.call('anna', 'POST', `/api/mp/matches/${id}/turn/confirm`, { week, decisions: plan() });
  const t5 = rows(h, 'SELECT seat, week FROM mp_tracks WHERE match_id = ? ORDER BY seat', id);
  is(t5[0].week === t5[1].week, 'dopo cinque settimane le due piste sono alla stessa settimana (l’IA non corre avanti né resta indietro)');
  h.advanceHours(73); await view(h, 'anna', id); is(row(h, 'SELECT status FROM mp_matches WHERE id = ?', id).status === 'running', 'un turno saltato in allenamento non chiude la partita');
  h.advanceHours(73); await view(h, 'anna', id);
  const done = row(h, 'SELECT status, result FROM mp_matches WHERE id = ?', id);
  is(done.status === 'finished' && JSON.parse(done.result).kind === 'tracks', 'due turni saltati di fila: la partita si chiude da sola, con le due piste nel risultato');
  const rated = (rows(h, "SELECT name FROM sqlite_master WHERE name = 'mp_ratings'").length ? rows(h, 'SELECT user_id, rating FROM mp_ratings') : []);
  is(rated.every(r => r.rating === 1000) || rated.length === ranking0, 'l’allenamento non muove la classifica'); }

// ---------- a new tournament is a bracket of second-version matches; the old one stays as it is ----------
{ const h = createHarness(); h.addUsers('g1', 'g2', 'g3', 'g4');
  const tp = i => ({ ...samplePlayer(`Lista Coppa ${'ABCD'[i]}`, { party: { name: `Lista Coppa ${'ABCD'[i]}`, abbr: `LC${i}X`, color: '#2e6b3a' } }), priorities: i % 2 ? ['sanita', 'lavoro', 'scuola'] : ['sanita', 'lavoro', 'scuola', 'fisco'] });
  const t = await h.call('g1', 'POST', '/api/mp/tournaments', { size: 4, config: cfg({ scenario: 'provinciale', objective: 'riforma' }), player: tp(0), name: 'Coppa V2' });
  is(t.status === 201, 'torneo V2: creato');
  const stored = JSON.parse(row(h, 'SELECT config FROM mp_tournaments WHERE id = ?', t.data.id).config);
  is(stored.v === 2 && stored.game === 'partito' && stored.format === 'async' && stored.objective === 'vincere-elezioni', 'torneo V2: configurazione di seconda versione con l’obiettivo del server');
  for (const [i, u] of [[1, 'g2'], [2, 'g3'], [3, 'g4']]) is((await h.call(u, 'POST', '/api/mp/tournaments/join', { code: t.data.code, player: tp(i) })).status === 200, `iscrizione di ${u}`);
  const ties = rows(h, "SELECT match_id FROM mp_tournament_matches WHERE tournament_id = ? AND round = 1 AND match_id IS NOT NULL", t.data.id);
  is(ties.length === 2 && ties.every(x => JSON.parse(row(h, 'SELECT config FROM mp_matches WHERE id = ?', x.match_id).config).v === 2), 'primo turno: due partite vere, di seconda versione');
  let guard = 0; const state = () => row(h, 'SELECT status, round FROM mp_tournaments WHERE id = ?', t.data.id);
  while (state().status === 'running' && guard++ < 8) {
    const open = rows(h, "SELECT t.match_id id FROM mp_tournament_matches t JOIN mp_matches m ON m.id = t.match_id WHERE t.tournament_id = ? AND t.status = 'running' AND m.status IN ('ready','running')", t.data.id);
    for (const m of open) {
      const ps = rows(h, 'SELECT user_id FROM mp_players WHERE match_id = ? ORDER BY seat', m.id).map(p => p.user_id.slice(2));
      for (const u of ps) await h.call(u, 'POST', `/api/mp/matches/${m.id}/confirm-start`, {});
      for (const u of ps) await h.call(u, 'POST', `/api/mp/matches/${m.id}/turn/confirm`, { week: 1, decisions: plan() });
      h.advanceHours(80); await view(h, ps[0], m.id);
    }
  }
  const end = state(); is(end.status === 'finished', 'torneo V2: concluso con un vincitore passando per due turni di partite a piste');
  is(rows(h, "SELECT status FROM mp_matches WHERE json_extract(config, '$.tournamentId') = ?", t.data.id).every(m => m.status === 'finished'), 'tutte le partite del tabellone sono concluse');
  const old = await h.call('g1', 'POST', '/api/mp/tournaments', { size: 4, config: { scenario: 'comunale', objective: 'maggioranza', mode: 'deadline', weeks: 6 }, player: samplePlayer('Partito Vecchio'), name: 'Coppa V1' });
  is(old.status === 201 && JSON.parse(row(h, 'SELECT config FROM mp_tournaments WHERE id = ?', old.data.id).config).v === undefined, 'un torneo chiesto senza gioco resta di prima versione'); }

// ---------- the rules of a match are readable BEFORE joining, without taking the code or the seat ----------
{ const h = createHarness(); h.addUsers('anna', 'bruno', 'carla');
  const host = samplePlayer('Partito Anna');
  const c = await h.call('anna', 'POST', '/api/mp/matches', { config: cfg({ scenario: 'regionale' }), player: host, mode: 'human' });
  const pv = await h.call('bruno', 'POST', '/api/mp/join/preview', { code: c.data.code });
  is(pv.status === 200 && pv.data.preview.config.game === 'partito' && pv.data.preview.config.objective === 'vincere-elezioni' && pv.data.preview.config.scenario === 'nazionale' && pv.data.preview.config.weeks === 12 && pv.data.preview.inherits === false, 'anteprima: modalità, scenario, obiettivo del server e durata prima di entrare');
  is(pv.data.preview.host.party === 'Partito Anna' && !JSON.stringify(pv.data).includes('priorities') && !JSON.stringify(pv.data).includes('staff'), 'anteprima: solo l’identità pubblica dell’host, mai le sue scelte private');
  is(row(h, 'SELECT used_at FROM mp_invites WHERE match_id = ?', c.data.id).used_at === null && rows(h, 'SELECT seat FROM mp_players WHERE match_id = ?', c.data.id).length === 1, 'l’anteprima non consuma il codice né occupa il posto');
  const again = await h.call('carla', 'POST', '/api/mp/join/preview', { code: c.data.code }); is(again.status === 200, 'il codice resta valido per chi lo ha solo visto');
  is((await h.call('bruno', 'POST', '/api/mp/join/preview', { code: 'ZZZZZ-ZZZZZ' })).status === 404, 'un codice sbagliato: 404 con lo stesso messaggio del join');
  is((await h.call('anna', 'POST', '/api/mp/join/preview', { code: c.data.code })).status === 409, 'l’host non può “entrare” nella propria partita');
  const race = await h.call('anna', 'POST', '/api/mp/matches', { config: { game: 'corsa', format: 'async', weeks: 12, asyncHours: 72, objective: 'primo-partito', scenario: 'comunale' }, player: host, mode: 'human' });
  const rp = await h.call('bruno', 'POST', '/api/mp/join/preview', { code: race.data.code });
  is(rp.data.preview.inherits === true && rp.data.preview.config.objective === 'governo' && rp.data.preview.config.scenario === 'nazionale' && rp.data.preview.host.party === 'Partito Anna', 'Corsa: il partito è dell’host (solo il leader è dell’ospite) e l’obiettivo è sempre il Governo');
  const joined = await h.call('bruno', 'POST', '/api/mp/join', { code: race.data.code, player: { ...samplePlayer('Altro Nome'), party: { name: rp.data.preview.host.party, abbr: rp.data.preview.host.abbr, color: rp.data.preview.host.color } } });
  is(joined.status === 200, 'Corsa: l’ospite entra con l’identità del partito dell’host e il proprio leader');
  const del = await h.call('bruno', 'POST', '/api/mp/join/preview', { matchId: c.data.id }); is(del.status === 404, 'una partita privata non si apre dall’elenco delle aperte'); }
process.emitWarning = quiet;
if (failures.length) { console.error(`\n${failures.length} controlli falliti su ${count}.`); process.exit(1); }
console.log(`Contratti Multiplayer 2.0 verificati: ${count} controlli superati.`);
