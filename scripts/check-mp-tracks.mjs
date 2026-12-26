// Multiplayer 2.0 — the engine of the personal tracks (duel/duel-tracks.js) and its rules: identical start, independence, reproducible different events, the goal of the Government only after a real
// confidence vote, real and custom parties, the place of the match, normalisation without hidden advantages, the comparison at the deadline (weeks never decide, ties by a published draw), durations.
// No PASS is printed unless every assertion held. Deterministic: seeds are fixed.
import { normalizeConfig, normalizePlayer, objectiveStatus, stableHash, viewFor } from '../duel/duel-engine.js';
import { CORSA_DURATIONS, GHOST_LEVEL, LIVE_WEEKS } from '../duel/duel-rules.js';
import { DUEL_BASELINE } from '../duel/baseline.generated.js';
import { compareTracks, createTrack, fieldSetup, tiebreakDraw, trackEnd, trackMetrics, trackProgress, weeksPlayed } from '../duel/duel-tracks.js';
import { cfgOf, playTrack, setupsOf } from './lib/track-sim.mjs';
import { aiPlayerSetup } from '../duel/duel-ai.js';

const failures = []; let count = 0;
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };
const eq = (a, b, text) => is(JSON.stringify(a) === JSON.stringify(b), `${text} (atteso ${JSON.stringify(b)}, ottenuto ${JSON.stringify(a)})`);

// ---------- configuration of the second version ----------
{
  const legacy = normalizeConfig({ scenario: 'comunale', objective: 'vincere-elezioni', mode: 'deadline', weeks: 6, turnHours: 24, timeout: 'forfeit' });
  is(legacy.ok && legacy.config.v === undefined && legacy.config.game === undefined, 'una configurazione senza v resta di prima versione (nessun campo nuovo)');
  const corsa = normalizeConfig({ game: 'corsa', format: 'async', weeks: 12, scenario: 'comunale', objective: 'primo-partito', mode: 'deadline' });
  is(corsa.ok && corsa.config.scenario === 'nazionale' && corsa.config.objective === 'governo' && corsa.config.mode === 'race', 'la Corsa a Palazzo Chigi impone nazionale + Governo + corsa, qualunque cosa chieda il client');
  is(corsa.config.v === 2 && corsa.config.resolution === 'tracks' && corsa.config.pace === 'free', 'Corsa asincrona: v2, risoluzione per percorsi, ritmo libero');
  const live = normalizeConfig({ game: 'corsa', format: 'live', weeks: 20 });
  is(live.ok && live.config.pace === 'lockstep' && live.config.weeks === LIVE_WEEKS.corsa && live.config.liveSeconds === 90, 'Corsa live: ritmo in sincrono, durata tecnica fissa, 90 secondi per turno');
  const shared = normalizeConfig({ game: 'partito', format: 'live', scenario: 'comunale', objective: 'primo-partito', weeks: 20 });
  is(shared.ok && shared.config.pace === 'turns' && shared.config.resolution === 'shared' && shared.config.weeks === LIVE_WEEKS.partito, 'Partito live: mondo condiviso a turni brevi, 12 settimane');
  const bad = normalizeConfig({ game: 'corsa', format: 'async', weeks: 6 });
  is(!bad.ok, 'la Corsa non si gioca in 6 settimane (il Governo non si raggiunge)');
  eq(CORSA_DURATIONS, [12, 20], 'durate ammesse per la Corsa');
  is(!normalizeConfig({ game: 'tombola' }).ok && !normalizeConfig({ game: 'partito', format: 'radio' }).ok, 'gioco e formato sconosciuti sono rifiutati');
  const asyncHours = normalizeConfig({ game: 'partito', format: 'async', scenario: 'regionale', objective: 'governo', weeks: 12, asyncHours: 999 });
  is(asyncHours.ok && asyncHours.config.asyncHours === 72, 'una scadenza non ammessa torna a 72 ore');
  const place = normalizeConfig({ game: 'partito', format: 'async', scenario: 'comunale', objective: 'primo-partito', weeks: 12, place: { name: '<b>Bergamo</b>' + 'x'.repeat(80), province: 'bg1', region: 'Lombardia', code: '016024' } });
  is(place.ok && place.config.place.name.length <= 48 && !/[<>]/.test(place.config.place.name) && place.config.place.province === 'BG' && place.config.place.code === '016024', 'il Comune è una etichetta ripulita (nome, sigla, regione, codice ISTAT)');
  const badCode = normalizeConfig({ game: 'partito', format: 'async', scenario: 'comunale', objective: 'primo-partito', weeks: 12, place: { name: 'Roma', code: '12' } });
  is(badCode.ok && !badCode.config.place.code, 'un codice ISTAT non valido viene scartato, non inventato');
  const ranked = normalizeConfig({ game: 'partito', format: 'async', scenario: 'regionale', objective: 'maggioranza', weeks: 12 });
  const dur = [6, 12, 20].map(weeks => normalizeConfig({ game: 'partito', format: 'async', scenario: 'regionale', objective: 'maggioranza', weeks }).ok);
  eq(dur, [true, true, true], 'Partito asincrono: 6, 12 e 20 settimane');
  void ranked;
}

// ---------- party: an existing one, a custom one ----------
{
  const real = DUEL_BASELINE.parties[0];
  const custom = normalizePlayer({ party: { name: 'Lista Civica Alfa', abbr: 'LCA', color: '#2e6b3a' }, profile: 'organizzatore', priorities: ['economia', 'lavoro', 'sanita'], leader: { firstName: 'Anna', lastName: 'Rossi', gender: 'donna', avatar: { skin: 2 } } }, 'anna');
  is(custom.ok, 'un partito creato dal giocatore è valido');
  const existing = normalizePlayer({ party: { baselineId: real.id }, profile: 'comunicatore', priorities: ['economia', 'lavoro', 'sanita'], leader: { firstName: 'Bruno', lastName: 'Verdi', gender: 'uomo', avatar: { skin: 3 } } }, 'bruno');
  is(existing.ok && existing.player.party.name === real.name && existing.player.party.abbr === real.abbr && existing.player.party.color === real.color && existing.player.party.baselineId === real.id, 'un partito esistente porta nome, sigla, colore e id reali del catalogo');
  const config = cfgOf('partito', 'async', { scenario: 'regionale', objective: 'primo-partito', weeks: 12 });
  const world = createTrack({ seed: 'real-1', config, seat: 'A', setups: { A: custom.player, B: existing.player } });
  const ids = Object.values(world.parties).map(item => item.baselineId).filter(Boolean);
  is(world.parties.B.name === real.name && world.parties.B.abbr === real.abbr, 'nel percorso di chi sfida, il campo porta l’identità pubblica del partito reale scelto dal rivale');
  is(world.parties.B.leader.lastName === 'Verdi' && world.parties.B.leader.firstName === 'Bruno', 'il campo porta anche il leader pubblico del rivale');
  void ids;
  const rest = Object.values(world.parties).filter(item => item.baselineId === real.id);
  is(rest.length === 1, 'il partito reale scelto non compare due volte tra i partiti automatici');
  const rivalSetup = existing.player;
  const field = fieldSetup('real-1', 'partito', custom.player, { ...rivalSetup, priorities: ['ambiente', 'giustizia', 'cultura'], profile: 'tecnico' });
  is(JSON.stringify(field.priorities) !== JSON.stringify(['ambiente', 'giustizia', 'cultura']) && field.profile !== 'tecnico', 'le scelte private del rivale (priorità, profilo) non vengono copiate nel campo');
  const view = JSON.stringify(viewFor(world, 'A'));
  is(!view.includes('real-1'), 'la vista del giocatore non contiene il seed della partita');
}

// ---------- Corsa: identical start, independent careers ----------
{
  const config = cfgOf('corsa', 'async', { weeks: 12 });
  const setups = setupsOf('corsa-1', 'corsa');
  const a = createTrack({ seed: 'corsa-1', config, seat: 'A', setups });
  const b = createTrack({ seed: 'corsa-1', config, seat: 'B', setups });
  const start = world => ({ name: world.parties.A.name, abbr: world.parties.A.abbr, lean: world.parties.A.lean, resources: world.parties.A.res, stats: world.parties.A.stats, poll: world.poll.national, config: world.config, ap: world.parties.A.ap });
  eq(start(a), start(b), 'Corsa: stesso partito, stesse risorse e stessi sondaggi di partenza nei due percorsi');
  is(JSON.stringify(a.events) !== JSON.stringify(b.events), 'Corsa: gli eventi dei due percorsi sono diversi (stessa partenza, anni diversi)');
  const again = createTrack({ seed: 'corsa-1', config, seat: 'B', setups });
  eq(stableHash(JSON.stringify(again)), stableHash(JSON.stringify(b)), 'Corsa: i fatti di un percorso si ripetono identici con lo stesso seed (riproducibile)');
  const other = createTrack({ seed: 'corsa-2', config, seat: 'B', setups });
  is(JSON.stringify(other.events) !== JSON.stringify(b.events), 'Corsa: un altro seed dà un altro calendario');
  is(a.parties.B.name !== a.parties.A.name && !a.parties.B.baselineId, 'il campo della Corsa è un partito neutro, diverso dal partito dei giocatori');
  is(a.config.mode === 'race' && b.config.mode === 'race', 'Corsa: il campo può vincere la gara al Governo (corsa)');
  is(createTrack({ seed: 'corsa-1', config: cfgOf('partito', 'async', { scenario: 'regionale', objective: 'primo-partito', weeks: 12 }), seat: 'A', setups: setupsOf('x', 'partito') }).config.mode === 'deadline', 'Partito: il campo non può chiudere il percorso del partecipante');
  // independence: what happens in one track is not visible in the other
  const first = playTrack({ seed: 'corsa-1', config, seat: 'A', setups, strategy: 'difficile', maxWeeks: 4 });
  const second = playTrack({ seed: 'corsa-1', config, seat: 'B', setups, strategy: 'base', maxWeeks: 2 });
  const second2 = playTrack({ seed: 'corsa-1', config, seat: 'B', setups, strategy: 'base', maxWeeks: 2 });
  eq(second.history, second2.history, 'Corsa: il percorso di B dà lo stesso risultato qualunque cosa abbia fatto A (indipendenza)');
  is(first.history.length === 4 && second.history.length === 2, 'ognuno gioca le proprie settimane');
}

// ---------- Corsa: the goal is a real Government, with confidence ----------
{
  const config = cfgOf('corsa', 'async', { weeks: 20 });
  const results = [];
  for (let i = 0; i < 4; i++) {
    const seed = `govt-${i}`;
    const r = playTrack({ seed, config, seat: 'A', setups: { A: aiPlayerSetup(`${seed}a`, 'difficile'), B: aiPlayerSetup(`${seed}a`, 'difficile') }, strategy: 'difficile', negotiate: true });
    results.push(r);
  }
  const reached = results.filter(item => item.end.state === 'reached');
  is(reached.length >= 2, `Corsa a 20 settimane: il Governo viene raggiunto (${reached.length}/4)`);
  is(reached.every(item => item.world.govt?.phase === 'formato' && item.world.govt.formed.seat === 'A'), 'la vittoria arriva solo con un Governo formato dal partecipante, dopo il voto di fiducia');
  is(results.every(item => item.end.state !== 'reached' || item.world.govt?.formed?.votes > 0), 'un Governo raggiunto ha un voto di fiducia registrato');
  const majority = results.filter(item => item.end.state !== 'reached').every(item => !objectiveStatus(item.world, 'A').reached);
  is(majority, 'senza Governo formato l’obiettivo non risulta raggiunto, anche con molti seggi');
  is(results.every(item => trackProgress(item.world).pct <= 100 && trackProgress(item.world).pct >= 0), 'il progresso è sempre tra 0 e 100');
  is(reached.every(item => trackProgress(item.world).pct === 100), 'a Governo formato il progresso è 100');
}

// ---------- Partito: reachable goals in the allowed durations ----------
{
  const rows = [];
  for (const [scenario, objective, weeks] of [['comunale', 'maggioranza', 12], ['regionale', 'riforma', 12], ['nazionale', 'primo-partito', 20]]) {
    let reached = 0;
    for (let i = 0; i < 4; i++) {
      const seed = `eq-${scenario}-${objective}-${i}`;
      const r = playTrack({ seed, config: cfgOf('partito', 'async', { scenario, objective, weeks }), seat: 'A', setups: { A: aiPlayerSetup(`${seed}a`, 'difficile'), B: aiPlayerSetup(`${seed}b`, 'base') }, strategy: 'difficile', negotiate: true });
      if (r.end.state === 'reached') reached++;
      is(r.end.state !== 'lost-race', 'Partito: il campo non chiude mai il percorso del partecipante');
    }
    rows.push({ scenario, objective, weeks, reached });
  }
  is(rows.every(row => row.reached >= 1), `Partito: gli obiettivi sono raggiungibili nelle durate ammesse (${JSON.stringify(rows.map(r => r.reached))})`);
}

// ---------- normalisation: nothing hidden ----------
{
  const config = cfgOf('partito', 'async', { scenario: 'regionale', objective: 'primo-partito', weeks: 12 });
  const mk = (profile, lean) => normalizePlayer({ party: { name: `Partito ${profile}`, abbr: profile.slice(0, 3).toUpperCase(), color: '#2e6b3a' }, profile, lean, priorities: ['economia', 'lavoro', 'sanita'], leader: { firstName: 'Anna', lastName: 'Rossi', gender: 'donna', avatar: { skin: 2 } } }, 'x').player;
  const worldA = createTrack({ seed: 'norm-1', config, seat: 'A', setups: { A: mk('organizzatore', 0), B: mk('comunicatore', 0.3) } });
  const worldB = createTrack({ seed: 'norm-1', config, seat: 'B', setups: { A: mk('organizzatore', 0), B: mk('comunicatore', 0.3) } });
  eq(worldA.parties.A.res, worldB.parties.A.res, 'normalizzazione: i due partecipanti partono con le stesse risorse');
  eq(worldA.events, worldB.events, 'Partito: i due percorsi condividono lo stesso calendario di eventi pubblici');
  is(viewFor(worldA, 'A').config.seed === undefined, 'il seed non esce dal server');
  eq(worldA.config.weeks, 12, 'durata uguale per entrambi');
  is(worldA.parties.A.ap === worldB.parties.A.ap, 'stessi punti azione');
}

// ---------- the comparison at the deadline ----------
{
  const entry = (week, value, share = 20, seats = 10, rep = 50) => ({ week, value, share, seats, rep, phase: null });
  const history = (n, base, step = 0) => Array.from({ length: n }, (_, i) => entry(i + 1, base + step * i));
  // the one who played 101 weeks and the one who played 12: the weeks are not a criterion, the comparison is at the same week
  const ahead = compareTracks({ seed: 's-1', tracks: { A: { played: 40, history: history(40, 10, 1) }, B: { played: 12, history: history(12, 30, 1) } } });
  is(ahead.winner === 'B' && ahead.reason === 'punti' && ahead.referenceWeek === 12, 'chi ha giocato più settimane non vince per questo: si confronta alla settimana 12, comune a entrambi');
  is(ahead.deciding === 0 && ahead.metrics.A.week === 12 && ahead.metrics.B.week === 12, 'il criterio che decide e le due metriche sono riportati nel risultato');
  const behind = compareTracks({ seed: 's-1', tracks: { A: { played: 40, history: history(40, 50, 1) }, B: { played: 12, history: history(12, 30, 1) } } });
  is(behind.winner === 'A', 'chi è davanti alla stessa settimana vince anche se l’altro ha giocato meno');
  const votes = compareTracks({ seed: 's-1', tracks: { A: { played: 5, history: [entry(5, 10, 25)] }, B: { played: 5, history: [entry(5, 10, 22)] } } });
  is(votes.winner === 'A' && votes.deciding === 1, 'a parità di valore decidono i voti');
  const seats = compareTracks({ seed: 's-1', tracks: { A: { played: 5, history: [entry(5, 10, 22, 12)] }, B: { played: 5, history: [entry(5, 10, 22, 14)] } } });
  is(seats.winner === 'B' && seats.deciding === 2, 'poi i seggi');
  const rep = compareTracks({ seed: 's-1', tracks: { A: { played: 5, history: [entry(5, 10, 22, 12, 60)] }, B: { played: 5, history: [entry(5, 10, 22, 12, 50)] } } });
  is(rep.winner === 'A' && rep.deciding === 3, 'poi la reputazione');
  const tie = compareTracks({ seed: 's-tie', tracks: { A: { played: 5, history: [entry(5, 10)] }, B: { played: 5, history: [entry(5, 10)] } } });
  is(tie.winner === tiebreakDraw('s-tie') && tie.deciding === 4 && Boolean(tie.drawnFrom) && /Sorteggio/.test(tie.tiebreak), 'parità assoluta: sorteggio deterministico dal seed, pubblicato nel risultato');
  is(compareTracks({ seed: 's-tie', tracks: { A: { played: 5, history: [entry(5, 10)] }, B: { played: 5, history: [entry(5, 10)] } } }).winner === tie.winner, 'lo stesso sorteggio dà sempre lo stesso esito');
  const seeds = new Set(Array.from({ length: 24 }, (_, i) => tiebreakDraw(`seed-${i}`)));
  is(seeds.size === 2, 'il sorteggio non è sempre dalla stessa parte');
  const inactive = compareTracks({ seed: 's-1', tracks: { A: { played: 3, history: history(3, 10) }, B: { played: 0, history: [] } } });
  is(inactive.winner === 'A' && inactive.reason === 'inattivita', 'chi non ha giocato nemmeno una settimana perde per inattività');
  const none = compareTracks({ seed: 's-1', tracks: { A: { played: 0, history: [] }, B: { played: 0, history: [] } } });
  is(none.reason === 'annullata', 'se nessuno ha giocato la partita è annullata, senza vincitore');
  void tie;
}

// ---------- the track of a world ----------
{
  const config = cfgOf('partito', 'async', { scenario: 'comunale', objective: 'primo-partito', weeks: 6 });
  const r = playTrack({ seed: 'm-1', config, seat: 'A', setups: setupsOf('m'), strategy: 'medio', maxWeeks: 3 });
  is(r.played === 3 && weeksPlayed(r.world) === 3, 'le settimane giocate sono quelle consegnate');
  is(r.history.length === 3 && r.history.every((item, index) => item.week === index + 1), 'lo storico ha una voce per settimana');
  is(trackEnd(r.world).state === 'running', 'un percorso a metà è ancora in corso');
  is(typeof trackMetrics(r.world).share === 'number', 'le metriche hanno la quota nazionale');
  is(GHOST_LEVEL === 'base', 'il campo gioca a livello base per entrambi');
}

console.log(`check-mp-tracks: ${count} controlli, ${failures.length} falliti`);
if (failures.length) { console.log('FAIL'); process.exit(1); }
console.log('PASS');
