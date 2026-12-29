// Multiplayer · bilanciamento e IA (duel/): parità economica dei tre livelli, forza crescente, informazione nascosta, raggiungibilità degli obiettivi (matrice scenari × obiettivi × durate × livelli
// × strategie, con semi riproducibili) e percorso reale «Governo e fiducia». Le soglie sono dichiarate qui e non si abbassano per far passare la prova.
import { createDuel, normalizeConfig, objectiveStatus, validateDecisions, resolveWeek, prudentDecisions, SEATS, normalizePlayer, START_GAP } from '../duel/duel-engine.js';
import { aiDecide, aiPlayerSetup, redactedWorld } from '../duel/duel-ai.js';
import { AI_LEVELS, WEEKLY_AP, GOVT_LIMITS } from '../duel/duel-rules.js';
import { playMatch, compatible, SCENARIOS, DURATIONS, OBJECTIVES } from './lib/duel-sim.mjs';
const failures = []; let count = 0;
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };
const T0 = Date.now();
const LEVELS = ['base', 'medio', 'difficile'];
const cfgOf = (scenario, objective, weeks, mode = 'race') => { const c = normalizeConfig({ scenario, objective, mode, weeks, turnHours: 24, reform: 'sanita-territoriale' }); if (!c.ok) throw new Error(c.errors.join()); return c.config; };

// ---------- 1. economic parity: the level changes the quality of the decisions, never the means ----------
{
  is(Object.keys(AI_LEVELS).join() === LEVELS.join(), 'tre livelli: base, medio, difficile');
  for (const seed of ['par-1', 'par-2', 'par-3']) {
    const sets = LEVELS.map(level => aiPlayerSetup(seed, level));
    is(LEVELS.every((_, i) => JSON.stringify({ ...sets[i], level: 0 }) === JSON.stringify({ ...sets[0], level: 0 })), `stessa squadra di partenza per i tre livelli (${seed})`);
    const worlds = LEVELS.map((level, i) => createDuel({ seed, config: cfgOf('regionale', 'vincere-elezioni', 12), players: { A: sets[i], B: aiPlayerSetup(`${seed}b`, level) } }));
    const res = w => JSON.stringify(SEATS.map(seat => w.parties[seat].res));
    is(worlds.every(w => res(w) === res(worlds[0])), `stesse risorse iniziali (fondi, tesoreria, capitale, riserve) per i tre livelli (${seed})`);
  }
  // across a whole match, every level obeys the same limits and the base one really spends its 6 points
  const spent = Object.fromEntries(LEVELS.map(level => [level, []]));
  for (const level of LEVELS) for (const seed of ['ap-1', 'ap-2', 'ap-3']) {
    let w = createDuel({ seed, config: cfgOf('nazionale', 'vincere-elezioni', 12), players: { A: aiPlayerSetup(`${seed}a`, level), B: aiPlayerSetup(`${seed}b`, 'medio') } });
    for (let week = 0; week < 8 && w.status === 'running'; week++) {
      const plans = {}; for (const seat of SEATS) { const raw = seat === 'A' ? aiDecide(w, seat, level) : aiDecide(w, seat, 'medio'); const check = validateDecisions(w, seat, raw); if (seat === 'A') { is(check.ok && check.cost.ap <= WEEKLY_AP, `${level}: il piano rispetta i ${WEEKLY_AP} punti azione e il catalogo (settimana ${w.week})`); spent[level].push(check.cost.ap); } plans[seat] = check.ok ? check.decisions : prudentDecisions(w, seat); }
      w = resolveWeek(w, plans).world;
    }
  }
  const mean = list => list.reduce((s, x) => s + x, 0) / list.length;
  is(WEEKLY_AP === 6, 'i punti azione settimanali sono 6 per tutti');
  is(LEVELS.every(level => mean(spent[level]) >= 4.5), `ogni livello usa quasi tutti i punti azione (medie ${LEVELS.map(level => `${level} ${mean(spent[level]).toFixed(1)}`).join(', ')})`);
  is(Math.abs(mean(spent.base) - mean(spent.difficile)) <= 1.5, 'la differenza di punti usati tra Base e Difficile è piccola: cambia la qualità, non la quantità');
}

// ---------- 2. information: the AI never reads the rival's secrets ----------
{
  const w = createDuel({ seed: 'hid-1', config: cfgOf('nazionale', 'vincere-elezioni', 12), players: { A: aiPlayerSetup('hid-a', 'medio'), B: aiPlayerSetup('hid-b', 'medio') } });
  const view = redactedWorld(w, 'A'); const text = JSON.stringify(view);
  is(view.seed !== w.seed && !JSON.stringify(view).includes(w.seed), 'il seme vero della partita non è visibile all’AI (solo un derivato a senso unico)');
  is(JSON.stringify(view.parties.A.res) === JSON.stringify(w.parties.A.res), 'l’AI vede le proprie risorse intere');
  is(JSON.stringify(view.parties.B.res) !== JSON.stringify(w.parties.B.res), 'ma non le risorse esatte dell’avversario');
  is(!text.includes(JSON.stringify(w.shares?.B ?? 'x')) || !w.shares, 'né le sue quote vere');
  // the plan of the rival is never an input: the AI function takes the redacted world and the seat only
  const before = JSON.stringify(aiDecide(w, 'A', 'difficile')); const w2 = JSON.parse(JSON.stringify(w)); w2.parties.B.res.treasury += 5000; w2.parties.B.res.funds += 5000;
  is(JSON.stringify(aiDecide(w2, 'A', 'difficile')) === before, 'cambiando le risorse segrete dell’avversario la decisione dell’AI non cambia');
}

// ---------- 3. strength grows with the level (same rules, same means, different quality) ----------
{
  const wins = {}; const pairs = [['base', 'medio'], ['medio', 'difficile'], ['base', 'difficile']];
  for (const [a, b] of pairs) {
    let won = 0, n = 0;
    for (const sc of ['comunale', 'nazionale']) for (const ob of ['primo-partito', 'vincere-elezioni']) for (let i = 0; i < 10; i++) {
      const swap = i % 2; const r = playMatch({ seed: `lv-${sc}-${ob}-${i}`, scenario: sc, objective: ob, weeks: 12, mode: 'deadline', strategies: swap ? { A: b, B: a } : { A: a, B: b } });
      const aWon = (r.winner.seat === 'A') !== Boolean(swap); if (aWon) won++; n++;
    }
    wins[`${a}>${b}`] = won / n;
  }
  console.log('  forza (quota di vittorie del più debole):', JSON.stringify(wins));
  is(wins['base>medio'] <= 0.45 && wins['medio>difficile'] <= 0.45 && wins['base>difficile'] <= 0.40, 'Medio batte Base, Difficile batte Medio e Base: il livello pesa davvero');
  is(wins['base>medio'] >= 0.1 && wins['medio>difficile'] >= 0.1, 'ma nessun livello è imbattibile (il più debole vince almeno 1 partita su 10)');
  is(wins['base>difficile'] < wins['base>medio'] + 0.05, 'la distanza Base–Difficile non è minore di quella Base–Medio');
}

// ---------- 4. reachability matrix ----------
{
  const pairings = [['medio', 'medio'], ['base', 'medio'], ['difficile', 'medio'], ['difficile', 'base']]; const SEEDS = 4;
  const rows = []; let cells = 0, unreachable = [];
  for (const scenario of Object.keys(SCENARIOS)) for (const objective of compatible(scenario)) {
    const perDuration = {};
    for (const weeks of DURATIONS) {
      let goal = 0, n = 0;
      for (const [a, b] of pairings) for (let i = 0; i < SEEDS; i++) { const r = playMatch({ seed: `bal-${scenario}-${objective}-${weeks}-${a}-${b}-${i}`, scenario, objective, weeks, strategies: { A: a, B: b } }); n++; if (r.winner?.reason === 'obiettivo') goal++; }
      perDuration[weeks] = goal / n; cells++; if (goal === 0 && weeks >= 12) unreachable.push(`${scenario}/${objective}/${weeks}`);
    }
    rows.push(`${scenario.padEnd(11)} ${objective.padEnd(16)} ${DURATIONS.map(w => `${w}s ${Math.round(perDuration[w] * 100)}%`).join('  ')}`);
    is(perDuration[20] > 0, `${scenario} · ${objective}: l’obiettivo si raggiunge in una partita da 20 settimane`);
    is(perDuration[20] < 1 || scenario === 'comunale' || ['primo-partito', 'riforma'].includes(objective), `${scenario} · ${objective}: non è garantito a tutti (20 settimane; il livello comunale, il più semplice, e il voto della riforma tra IA possono arrivare al 100%)`);
    is(DURATIONS.filter(w => perDuration[w] > 0).length >= 2, `${scenario} · ${objective}: raggiungibile in almeno due durate su tre`);
  }
  console.log(rows.map(r => `    ${r}`).join('\n'));
  is(unreachable.length === 0, `nessun obiettivo irraggiungibile a 12 o 20 settimane (${unreachable.join(', ') || 'ok'})`);
  is(cells === 4 * 3 + 0 + (Object.keys(SCENARIOS).reduce((s, sc) => s + compatible(sc).length, 0) - 4) * 3, `matrice completa: ${cells} combinazioni`);
}

// ---------- 5. «Governo e fiducia»: the path is real, a majority of seats alone does not win ----------
{
  is(OBJECTIVES.governo && OBJECTIVES.governo.scenarios.length >= 2, 'l’obiettivo Governo esiste per più livelli');
  is(GOVT_LIMITS.attempts === 2 && GOVT_LIMITS.mandateWeeks === 2, 'incarico: due tentativi di due settimane');
  let formed = 0, matches = 0, orderOk = true, earlyWin = 0, majorityWithoutFormation = 0;
  for (const scenario of ['regionale', 'nazionale']) for (const weeks of [12, 20]) for (let i = 0; i < 6; i++) {
    const r = playMatch({ seed: `gov-${scenario}-${weeks}-${i}`, scenario, objective: 'governo', weeks, strategies: { A: i % 2 ? 'difficile' : 'medio', B: 'medio' } });
    matches++; const w = r.world; const g = w.govt;
    for (const seat of SEATS) { const st = objectiveStatus(w, seat); if (st.reached && !(g && g.phase === 'formato' && g.formed?.seat === seat)) earlyWin++; if (st.reached) formed++; }
    const phases = (g?.history ?? []).map(item => item.text);
    if (g?.phase === 'formato') { const text = phases.join(' | '); if (!/consultazion/i.test(text) || !/fiducia/i.test(text)) orderOk = false; }
    const bloc = SEATS.map(seat => objectiveStatus(w, seat)); if (bloc.some(b => b.value >= b.target) && !bloc.some(b => b.reached)) majorityWithoutFormation++;
  }
  console.log(`  governo: ${formed} partite su ${matches} con un Governo formato; ${majorityWithoutFormation} con maggioranza di seggi ma senza Governo`);
  is(earlyWin === 0, 'mai «obiettivo raggiunto» senza un Governo che ha ottenuto la fiducia');
  is(orderOk, 'ogni Governo formato ha attraversato consultazioni, incarico e voto di fiducia (la cronaca lo prova)');
  is(formed > 0, 'il Governo si può formare davvero');
  // direct tests on the rules: no programme without the mandate, no nomination without the programme, nothing before the election
  const config = cfgOf('nazionale', 'governo', 12);
  let w = createDuel({ seed: 'gov-direct', config, players: { A: aiPlayerSetup('ga', 'medio'), B: aiPlayerSetup('gb', 'medio') } });
  is(w.govt === null, 'prima delle elezioni non c’è nessun percorso di Governo');
  is(!objectiveStatus(w, 'A').reached && !objectiveStatus(w, 'B').reached, 'prima delle elezioni nessuno ha il Governo');
  const early = validateDecisions(w, 'A', { activities: [], govt: { program: true } }); is(!early.ok, 'il programma di governo non si presenta senza incarico');
  const noNom = validateDecisions(w, 'A', { activities: [], govt: { nominate: true } }); is(!noNom.ok, 'la nomina non si fa senza incarico');
  let guard = 0; while (w.status === 'running' && !w.govt && guard++ < 30) { const plans = {}; for (const seat of SEATS) { const c = validateDecisions(w, seat, aiDecide(w, seat, 'medio')); plans[seat] = c.ok ? c.decisions : prudentDecisions(w, seat); } w = resolveWeek(w, plans).world; }
  is(Boolean(w.govt) && w.govt.phase === 'consultazioni', 'dopo le elezioni il percorso comincia dalle consultazioni');
  is(!objectiveStatus(w, 'A').reached && !objectiveStatus(w, 'B').reached, 'a consultazioni aperte nessuno ha ancora il Governo, neanche con i seggi');
  const holder = w.govt.holder; const wrong = holder === 'A' ? 'B' : 'A';
  if (!holder) is(true, 'incarico non ancora assegnato: nessuna scelta possibile');
  else { const bad = validateDecisions(w, wrong, { activities: [], govt: { program: true } }); is(!bad.ok, 'solo chi ha l’incarico presenta il programma'); }
}

// ---------- 6. the party of the player can never be confused with an established party ----------
{
  const bad = normalizePlayer({ party: { name: 'Fratelli d’Italia', abbr: 'XYZ' }, priorities: ['economia', 'lavoro', 'sanita'], leader: { firstName: 'A', lastName: 'B' } }, 'x');
  is(!bad.ok && /già di un partito/.test(bad.errors.join(' ')), 'nome uguale a un partito del quadro politico: rifiutato con spiegazione');
  const abbr = normalizePlayer({ party: { name: 'Lista Nuova Aurora', abbr: 'pd' }, priorities: ['economia', 'lavoro', 'sanita'], leader: { firstName: 'A', lastName: 'B' } }, 'x');
  is(!abbr.ok, 'sigla uguale a un partito del quadro politico: rifiutata');
  const fine = normalizePlayer({ party: { name: 'Lista Nuova Aurora', abbr: 'LNA' }, priorities: ['economia', 'lavoro', 'sanita'], leader: { firstName: 'A', lastName: 'B' } }, 'x');
  is(fine.ok, 'un nome nuovo è accettato');
  for (let i = 0; i < 40; i++) { const human = { party: { name: 'Partito Democratico Libero', abbr: 'PDL' } }; const ai = aiPlayerSetup(`clash-${i}`, 'medio', human.party); is(ai.party.name !== human.party.name && ai.party.abbr !== human.party.abbr, `l’AI non copia il nome o la sigla del giocatore (${i})`); if (failures.length) break; }
  const w = createDuel({ seed: 'dup', config: cfgOf('nazionale', 'vincere-elezioni', 12), players: { A: aiPlayerSetup('da', 'medio'), B: aiPlayerSetup('db', 'medio') } });
  const names = [...Object.values(w.parties).map(p => p.name), ...(w.ai ?? []).map(p => p.name)]; is(new Set(names.map(n => n.toLowerCase())).size === names.length, 'nel mondo di gioco non ci sono due partiti con lo stesso nome');
  is(START_GAP[6] < START_GAP[12] && START_GAP[12] < START_GAP[20], 'il distacco iniziale dai partiti storici cresce con la durata (più tempo, più strada)');
}

console.log(`\nBilanciamento e IA del multiplayer: ${failures.length ? `${failures.length} controlli falliti su ${count}` : `${count} controlli superati`} (${Math.round((Date.now() - T0) / 1000)} s).`);
if (failures.length) process.exit(1);
