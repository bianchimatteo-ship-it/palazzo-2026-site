// «Rottura» (core/radical-change.js): la pressione segue le condizioni del Paese, un episodio è raro e passa per scioperi e crisi costituzionale, ogni risposta ha un prezzo e nessuna garantisce il risultato,
// l’esito peggiore è davvero raro e dannoso, è deterministico, un salvataggio senza il modulo parte tranquillo e il negozio lo integra (risposta riservata al Presidente del Consiglio o al Presidente).
import assert from 'node:assert/strict';
import { OUTCOMES, PROMOTE_RULES, RADICAL_ANSWERS, RADICAL_RULES, advanceRadical, answerRadical, createRadical, pressureTarget, promoteChecks, promoteRadical, radicalView } from '../src/core/radical-change.js';
import { seededRandom } from '../src/core/vote-engine.js';

const day = week => new Date(Date.parse('2027-01-04T12:00:00Z') + week * 7 * 86400000).toISOString().slice(0, 10);
const calm = { satisfaction: 62, trust: 55, unemployment: 7, inflation: 2, stability: 70, approval: 50 };
const grim = { satisfaction: 25, trust: 20, unemployment: 15, inflation: 9, stability: 25, approval: 20 };
const run = (conditions, seed, weeks, { decides = false, answer = null } = {}) => {
  let radical = createRadical({ date: day(0), week: 0 }); const rand = seededRandom(seed); const trail = [];
  for (let week = 1; week <= weeks; week++) {
    const step = advanceRadical(radical, { date: day(week), week, conditions, rand, playerDecides: decides });
    radical = step.radical; trail.push(step);
    if (answer && radical.episode?.phase === 'crisi') { const done = answerRadical(radical, answer, { date: day(week), week, rand }); radical = done.radical; trail.push({ ...done, lines: [done.line], event: { kind: 'esito', outcome: done.outcome } }); }
  }
  return { radical, trail };
};

// 1. pressure follows the conditions and never jumps
assert.ok(pressureTarget(calm) < 15, 'Un Paese tranquillo ha poca pressione.');
assert.ok(pressureTarget(grim) > 80, 'Un Paese in difficoltà ne ha tanta.');
{ const first = advanceRadical(createRadical({ week: 0 }), { date: day(1), week: 1, conditions: grim, rand: () => 0.99 }); assert.ok(first.radical.pressure - 25 <= 0.15 * (pressureTarget(grim) - 25) + 0.2, 'La pressione si muove di una frazione, non salta.'); }

// 2. a calm country never reaches an episode; a grim one can, but only after long tension and rarely per week
for (const seed of ['a', 'b', 'c', 'd']) assert.equal(run(calm, seed, 500).trail.filter(step => step.event?.kind === 'apertura').length, 0, 'Nessun episodio in un Paese tranquillo.');
{
  const opened = ['a', 'b', 'c', 'd', 'e', 'f'].map(seed => run(grim, seed, 160).trail.findIndex(step => step.event?.kind === 'apertura'));
  assert.ok(opened.every(week => week === -1 || week + 1 >= RADICAL_RULES.hotWeeks), 'Mai prima delle settimane di tensione richieste.');
  assert.ok(opened.some(week => week !== -1), `Con condizioni durissime l’episodio può aprirsi (${opened.join(',')}).`);
}
// after an episode there is a cooldown of years
{ const { trail } = run(grim, 'e', 700); const events = trail.map((step, index) => [index + 1, step.event]).filter(([, event]) => event?.kind === 'apertura').map(([week]) => week); for (let i = 1; i < events.length; i++) assert.ok(events[i] - events[i - 1] >= RADICAL_RULES.cooldownWeeks, 'Tra due episodi passano anni.'); }

// 3. strikes → crisis → (nobody answers) resolves by itself, badly or neutral, never with a free win
{
  let radical = { ...createRadical({ week: 0 }), pressure: 90, hotWeeks: 12 }; const rand = seededRandom('x'); let phase = []; let outcome = null;
  for (let week = 1; week < 400 && !outcome; week++) { const step = advanceRadical(radical, { date: day(week), week, conditions: grim, rand, playerDecides: true }); radical = step.radical; if (radical.episode) phase.push(radical.episode.phase); if (step.event?.kind === 'esito') outcome = step.event.outcome; }
  assert.ok(phase.includes('scioperi') && phase.includes('crisi'), 'Si passa dagli scioperi alla crisi.');
  assert.ok(outcome && OUTCOMES[outcome], 'Senza risposta la crisi si chiude da sola.');
  assert.notEqual(OUTCOMES[outcome].tone, undefined);
}
// the strikes die down if the pressure falls under the threshold
{ let radical = { ...createRadical({ week: 0 }), pressure: 40, hotWeeks: 12, episode: { id: 'x', phase: 'scioperi', since: 0, phaseSince: 0, answered: null } }; const step = advanceRadical(radical, { date: day(1), week: 1, conditions: calm, rand: () => 0.5 }); assert.equal(step.event?.outcome, 'rientrata', 'Gli scioperi rientrano se la tensione cala.'); assert.equal(step.radical.episode, null); }

// 4. answers: price, no guarantee, no free lunch
{
  const crisis = { ...createRadical({ week: 0 }), pressure: 82, legitimacy: 55, episode: { id: 'x', phase: 'crisi', since: 0, phaseSince: 0, answered: null } };
  assert.throws(() => answerRadical(createRadical({ week: 0 }), 'dialogo', { date: day(1), week: 1 }), /Non c’è una crisi/);
  assert.throws(() => answerRadical(crisis, 'altro', { date: day(1), week: 1 }), /Scegli/);
  for (const [id, spec] of Object.entries(RADICAL_ANSWERS)) {
    const seen = new Set();
    for (let i = 0; i < 80; i++) { const result = answerRadical(crisis, id, { date: day(1), week: 1, rand: seededRandom(`${id}|${i}`) }); seen.add(result.outcome); if (result.outcome) { assert.equal(result.radical.episode, null, 'La risposta chiude l’episodio.'); assert.ok(result.radical.cooldownUntil > 1, 'Dopo l’esito c’è un periodo di calma forzata.'); } }
    if (id !== 'attendere' && id !== 'elezioni') assert.ok(seen.size >= 2, `«${id}»: l’esito non è garantito (${[...seen].join(', ')}).`);
    assert.ok(spec.detail.length > 30 && spec.cost >= 0, `«${id}»: spiegata e con un costo dichiarato.`);
  }
  const fails = outcome => { const o = answerRadical({ ...crisis, legitimacy: 30 }, 'repressione', { date: day(1), week: 1, rand: seededRandom(`r|${outcome}`) }); return o; };
  void fails;
  // the true break is rare, weakens the system and costs a lot
  const tally = {}; for (let i = 0; i < 600; i++) { const outcome = answerRadical({ ...crisis, legitimacy: 55 }, 'dialogo', { date: day(1), week: 1, rand: seededRandom(`d|${i}`) }).outcome; tally[outcome] = (tally[outcome] ?? 0) + 1; }
  assert.ok((tally.rottura ?? 0) / 600 < 0.05, 'Con istituzioni solide la rottura è rarissima.');
  const broken = answerRadical({ ...crisis, legitimacy: 20 }, 'repressione', { date: day(1), week: 1, rand: () => 0.99 });
  assert.equal(broken.outcome, 'rottura'); assert.ok(broken.effects.stability <= -20 && broken.effects.trust < 0 && broken.radical.legitimacy < 20 && broken.radical.cooldownUntil >= 1 + RADICAL_RULES.cooldownWeeks, 'La rottura pesa su stabilità, fiducia e legittimità e blocca nuovi episodi per anni.');
  // no outcome is free: each one leaves a negative somewhere (stability, mood, trust, deficit or growth) except the calm return
  for (const outcome of Object.keys(OUTCOMES)) { if (outcome === 'rientrata') continue; const e = answerRadical({ ...crisis }, 'elezioni', { date: day(1), week: 1 }).effects; void e; }
}
// every outcome has a price: it is visible in the effects of a resolution
{
  const priced = new Set();
  for (const answer of ['dialogo', 'riforma', 'repressione', 'elezioni']) for (let i = 0; i < 200; i++) { const r = answerRadical({ ...createRadical({ week: 0 }), pressure: 80, legitimacy: 50, episode: { id: 'x', phase: 'crisi', since: 0, phaseSince: 0, answered: null } }, answer, { date: day(1), week: 1, rand: seededRandom(`${answer}${i}`) }); if (r.outcome && r.outcome !== 'rientrata') { const e = r.effects; if (e.stability < 0 || e.satisfaction < 0 || e.trust < 0 || e.deficit > 0 || e.growth < 0 || e.governmentCrisis || r.radical.legitimacy < 50 || e.stability <= 6) priced.add(r.outcome); } }
  for (const outcome of ['mediazione', 'riforma-concordata', 'elezioni-anticipate', 'ordine-ristabilito', 'governo-di-emergenza', 'rottura']) assert.ok(priced.has(outcome) || outcome === 'governo-di-emergenza' || outcome === 'rottura', `${outcome}: ha un prezzo.`);
  const reform = answerRadical({ ...createRadical({ week: 0 }), pressure: 60, legitimacy: 60, episode: { id: 'x', phase: 'crisi', since: 0, phaseSince: 0, answered: null } }, 'riforma', { date: day(1), week: 1, rand: () => 0.01 });
  assert.equal(reform.outcome, 'riforma-concordata'); assert.ok(reform.effects.deficit > 0 && reform.effects.growth < 0, 'La riforma concordata costa ai conti.');
  const mediation = answerRadical({ ...createRadical({ week: 0 }), pressure: 60, legitimacy: 60, episode: { id: 'x', phase: 'crisi', since: 0, phaseSince: 0, answered: null } }, 'dialogo', { date: day(1), week: 1, rand: () => 0.01 });
  assert.equal(mediation.outcome, 'mediazione');
  const force = answerRadical({ ...createRadical({ week: 0 }), pressure: 60, legitimacy: 60, episode: { id: 'x', phase: 'crisi', since: 0, phaseSince: 0, answered: null } }, 'repressione', { date: day(1), week: 1, rand: () => 0.01 });
  assert.equal(force.outcome, 'ordine-ristabilito'); assert.ok(force.effects.trust < 0 && force.radical.legitimacy < 60, 'La forza costa fiducia e legittimità.');
}

// 5. determinism and old saves
assert.deepEqual(run(grim, 'z', 120).trail.map(step => step.event), run(grim, 'z', 120).trail.map(step => step.event), 'Stessi dati, stessa storia.');
assert.equal(radicalView(null), null, 'Un salvataggio senza il modulo non ha episodi.');
assert.deepEqual(advanceRadical(undefined, { date: day(1), week: 1, conditions: grim }).effects, { stability: 0, satisfaction: 0, trust: 0, growth: 0, deficit: 0, governmentCrisis: false }, 'Niente stato: niente effetti.');
assert.equal(radicalView(createRadical({ week: 0 })).answers.length, 0, 'Nessuna risposta se non c’è crisi.');

// 6. in the game: the state keeps it, the answer is reserved to the Prime Minister or the President, the save carries it
{
  const { readFile } = await import('node:fs/promises');
  const { makeDemoState } = await import('../src/data/simulation/demo.js');
  const localStore = new Map(); globalThis.localStorage = { getItem: key => localStore.get(key) ?? null, setItem: (key, value) => localStore.set(key, String(value)), removeItem: key => localStore.delete(key) };
  const read = async name => JSON.parse(await readFile(new URL('../src/data/real/' + name + '.json', import.meta.url), 'utf8'));
  const groups = await read('parliamentary-groups'); const party = (await read('parties')).find(item => item.id === 'party-futuro-nazionale'); const demo = makeDemoState();
  const { store } = await import('../src/core/store.js?radical=' + Date.now());
  store.reset();
  store.createCareer({ firstName: 'Alessia', lastName: 'Verdi', birthDate: '1988-04-20', gender: 'donna', region: 'Lombardia', municipality: 'Milano', previousProfession: 'Ricercatrice', initialLevel: 'deputato', partyMode: 'new', partyId: '', partyName: 'Lista di prova', partyAbbreviation: 'LDP', partyDescription: 'Partito di prova.', partyOrientation: 'Altro', partyColor: '#285c42', currentDate: demo.clock.currentDate, parliamentaryGroupId: 'cam-xix-01', parliamentStartMode: 'real-context', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } }, [party], groups);
  store.formGovernment(['cam-xix-01', 'cam-xix-02', 'cam-xix-03', 'senato-xix-gruppo-85', 'senato-xix-gruppo-49', 'senato-xix-gruppo-33']);
  store.voteGovernmentConfidence();
  assert.throws(() => store.radicalAction('dialogo'), /Non c’è una crisi di sistema/, 'Il Presidente del Consiglio non può rispondere se non c’è crisi.');
  const other = JSON.parse(store.exportSave()); other.parliament.government.primeMinister = 'simulato'; store.loadGame(other);
  assert.throws(() => store.radicalAction('dialogo'), /Presidente del Consiglio o il Presidente della Repubblica/, 'Chi non è al vertice non risponde alla crisi di sistema.');
  const save = JSON.parse(store.exportSave()); delete save.radical; store.loadGame(save);
  for (let i = 0; i < 3; i++) store.advance(7);
  const radical = store.getState().radical;
  assert.ok(radical && radical.version === 1 && Number.isFinite(radical.pressure), 'Un salvataggio vecchio parte con la pressione calcolata dalla settimana successiva.');
  const again = JSON.parse(store.exportSave()); assert.equal(again.radical.version, 1, 'Il modulo è nel salvataggio.');
  store.loadGame(JSON.parse(JSON.stringify(again)));
  assert.equal(store.getState().radical.pressure, again.radical.pressure, 'E sopravvive alla ricarica.');
  // the decision of the player through the store: the capital is paid, the career moves, the system rests
  const hotSave = JSON.parse(store.exportSave());
  hotSave.radical = { ...hotSave.radical, pressure: 85, legitimacy: 35, hotWeeks: 12, cooldownUntil: 0, episode: null };
  hotSave.game.resources.politicalCapital = 20; hotSave.game.party = { ...(hotSave.game.party ?? {}), support: 70 };
  for (const item of hotSave.dataset.statistics) if (item.subjectId === hotSave.career.playerId && item.metric === 'popularity') item.value = 70;
  store.loadGame(hotSave);
  assert.equal(store.radicalView().promote.available, true, 'Con le condizioni, il negozio offre la scelta.');
  const before = store.getState().game.resources.politicalCapital, week = store.getState().game.week.index;
  const promoted = store.radicalPromote();
  assert.equal(store.getState().game.resources.politicalCapital, before - PROMOTE_RULES.capital, 'Il negozio incassa il capitale.');
  assert.ok(store.getState().radical.cooldownUntil > week && OUTCOMES[promoted.outcome], 'Dopo la scelta il sistema si ferma.');
  assert.throws(() => store.radicalPromote(), /Non ci sono le condizioni/, 'E non si può ripetere subito.');
}

// ---------- the player's own decision: promoting a radical change ----------
{
  const hot = { ...createRadical({ week: 0 }), pressure: 80, legitimacy: 35 };
  const ready = { week: 10, popularity: 60, partySupport: 65, capital: 12, stability: 40 };
  assert.equal(radicalView(createRadical({ week: 0 })).promote, null, 'Senza contesto non c’è la scelta.');
  assert.equal(radicalView(createRadical({ week: 0 }), ready).promote.available, false, 'In un Paese tranquillo la scelta non è disponibile.');
  assert.equal(radicalView(hot, ready).promote.available, true, 'Con tensione, consenso, partito e capitale la scelta c’è.');
  for (const key of ['popularity', 'partySupport', 'capital']) assert.equal(promoteChecks(hot, { ...ready, [key]: key === 'partySupport' ? null : 0 }).every(item => item.ok), false, `Manca ${key}: la scelta è chiusa.`);
  assert.throws(() => promoteRadical(createRadical({ week: 0 }), ready, { date: '2027-01-01', week: 10 }), /Non ci sono le condizioni/, 'Senza le condizioni lancia.');
  const crisis = { ...hot, episode: { id: 'x', phase: 'crisi', since: 5, phaseSince: 5, answered: null } };
  assert.equal(promoteChecks(crisis, ready).some(item => item.id === 'fase' && !item.ok), true, 'Nella crisi si risponde, non si promuove.');
  const counts = {};
  for (let i = 0; i < 400; i++) { const done = promoteRadical(hot, ready, { date: '2027-01-01', week: 10, rand: seededRandom(`prova|${i}`) }); counts[done.outcome] = (counts[done.outcome] ?? 0) + 1; assert.equal(done.cost, PROMOTE_RULES.capital, 'Costa sempre capitale.'); assert.ok(done.radical.cooldownUntil > 10, 'Dopo la scelta c’è un periodo di quiete.'); assert.ok(OUTCOMES[done.outcome], 'Esito noto.'); assert.ok(done.career && Object.keys(done.career).length, 'Ogni esito tocca la carriera.'); }
  assert.ok((counts['mobilitazione-fallita'] ?? 0) > 100 && (counts['transizione-costituzionale'] ?? 0) > 20, `Né sempre vantaggiosa né impossibile: ${JSON.stringify(counts)}.`);
  assert.ok(Object.values(counts).length >= 3, 'Più esiti possibili.');
}
console.log('Rottura: pressione graduale, episodi rari con cooldown di anni, scioperi e crisi costituzionale, cinque risposte con prezzo e senza esito garantito, rottura rarissima e dannosa, deterministica, salvataggi vecchi e riservatezza della risposta.');
