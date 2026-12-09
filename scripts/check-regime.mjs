// The families of play and the regime engine, without a browser: the registry of the modes (compatibility with the saves of before the families existed, validation of the choice), and the regime
// engine over 5 scenarios × 24 seeds × 10 years: every indicator stays in 0–100, the same seed gives the same history, a decision costs what it says and does what it says, an unanswered decision is
// taken by the staff after the deadline, the coup is a DYNAMIC (it matures, fails or succeeds, and the order can be restored) and never a form of State chosen at the start, and a classic career has no regime.
import assert from 'node:assert/strict';
import { ALL_MODE_IDS, CLASSIC_MODES, FAMILIES, FORMS, SCENARIOS, careerFieldsOf, cardsOf, isAlternative, modeIdOf, modeProblems, modeProfile } from '../src/core/game-modes.js';
import { DECISION_DEADLINE_WEEKS, DECISIONS, METERS, advanceRegime, createRegime, decideRegime, regimeView } from '../src/core/regime-engine.js';

const checks = [];
// ---------- 1. the registry ----------
assert.deepEqual(Object.keys(FAMILIES), ['classica', 'alternativa']);
assert.deepEqual(Object.keys(CLASSIC_MODES), ['realistica', 'sandbox']);
assert.equal(ALL_MODE_IDS.length, 7);
assert.deepEqual(careerFieldsOf('realistica'), { gameMode: 'realistica', modeFamily: 'classica', scenario: null });
assert.deepEqual(careerFieldsOf('sandbox'), { gameMode: 'sandbox', modeFamily: 'classica', scenario: null });
assert.deepEqual(careerFieldsOf('alt:dittatura'), { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'dittatura' });
assert.deepEqual(careerFieldsOf('alt:inesistente'), { gameMode: 'realistica', modeFamily: 'classica', scenario: null }, 'Una scelta sconosciuta ricade su Classica Realistica');
assert.deepEqual(careerFieldsOf(undefined), { gameMode: 'realistica', modeFamily: 'classica', scenario: null });
// the saves of before: no modeFamily → classic with the same mode
for (const [gameMode, mode] of [['realistica', 'realistica'], ['sandbox', 'sandbox'], [undefined, 'realistica']]) {
  const profile = modeProfile({ gameMode });
  assert.deepEqual([profile.family, profile.mode, profile.alternative, profile.regimeEngine, profile.classic], ['classica', mode, false, false, true], `${gameMode}: Classica`);
}
assert.equal(modeProfile({ gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'dittatura' }).alternative, true);
assert.equal(modeProfile({ gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'xx' }).alternative, false, 'Uno scenario ignoto non rende alternativa la carriera');
assert.equal(modeProfile({ gameMode: 'realistica' }).strictEligibility, true); assert.equal(modeProfile({ gameMode: 'sandbox' }).strictEligibility, false);
assert.equal(modeIdOf({ gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-assoluta' }), 'alt:monarchia-assoluta');
assert.equal(cardsOf('classica').length, 2); assert.equal(cardsOf('alternativa').length, 5);
assert.ok(cardsOf('alternativa').every(card => card.id.startsWith('alt:') && card.text && card.perks?.length && card.note !== undefined), 'Ogni scenario ha id, descrizione e caratteristiche');
assert.deepEqual(modeProblems({}), [], 'Una bozza senza scelta resta Classica Realistica (come prima)'); assert.ok(modeProblems({ modeFamily: 'classica', scenario: 'dittatura' }).length > 0, 'Classica con uno scenario alternativo non è valida'); assert.deepEqual(modeProblems({ gameMode: 'realistica' }), []); assert.deepEqual(modeProblems({ gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'dittatura' }), []);
assert.ok(modeProblems({ gameMode: 'sandbox', modeFamily: 'alternativa', scenario: null }).length > 0, 'Alternativa senza scenario non è valida');
assert.ok(Object.values(SCENARIOS).every(item => FORMS[item.form]), 'Ogni scenario parte da una forma di Stato nota');
assert.ok(!Object.values(SCENARIOS).some(item => item.form === 'colpo-di-stato'), 'Il colpo di Stato non è una forma di Stato');
checks.push('registro: 2 famiglie, 7 scelte, compatibilità dei salvataggi precedenti, validazione');

// ---------- 2. the engine ----------
const rng = seed => { let h = 2166136261; for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
const dateOf = week => new Date(Date.UTC(2026, 9, 26) + week * 7 * 86400000).toISOString().slice(0, 10);
const play = (scenario, seed, weeks, { answer = null } = {}) => {
  const rand = rng(`${seed}|${scenario}`);
  let regime = createRegime({ scenario, date: dateOf(0), week: 1, rand }), trace = [];
  const forms = new Set([regime.form]), scenes = new Set(), staff = [];
  for (let week = 1; week <= weeks; week++) {
    const out = advanceRegime(regime, { date: dateOf(week), week, rand, society: { satisfaction: 50, trust: 50, unemployment: 7, inflation: 2 } });
    regime = out.regime; forms.add(regime.form);
    if (regime.lastScene) scenes.add(regime.lastScene.kind);
    for (const [id, value] of Object.entries(regime.meters)) assert.ok(value >= 0 && value <= 100 && Number.isFinite(value), `${scenario}/${seed}: ${id}=${value} fuori da 0–100 alla settimana ${week}`);
    for (const key of ['trust', 'satisfaction', 'stability']) if (out.fx?.[key] !== undefined) assert.ok(Number.isFinite(out.fx[key]), 'Effetti numerici');
    if (answer && regime.pending && !regime.ended) { const r = decideRegime(regime, answer(regime), { date: dateOf(week), week, rand }); regime = r.regime; }
    trace.push([Math.round(regime.meters.legitimacy), Math.round(regime.meters.stability), regime.form]);
  }
  return { regime, trace, forms, scenes };
};
const SCENARIO_IDS = Object.keys(SCENARIOS);
const seenForms = new Set(), seenScenes = new Set(); let transitions = 0, runs = 0;
for (const scenario of SCENARIO_IDS) for (let i = 0; i < 24; i++) {
  const { regime, forms, scenes } = play(scenario, `seed-${i}`, 520); runs++;
  forms.forEach(form => { seenForms.add(form); assert.ok(FORMS[form], `${scenario}: forma sconosciuta ${form}`); }); scenes.forEach(kind => seenScenes.add(kind));
  if (forms.size > 1) transitions++;
  assert.ok(regime.log.length <= 200 && regime.transitions.length <= 60, 'Registro e transizioni sono limitati (nessuna crescita senza fine)');
}
assert.equal(runs, 120);
assert.ok(seenScenes.has('colpo-di-stato') || seenScenes.has('ripristino') || seenScenes.has('transizione'), 'Nei 120 percorsi si vedono svolte di regime');
checks.push(`motore: 120 percorsi da 10 anni, indicatori sempre in 0–100, ${transitions} percorsi con cambi di forma, scene viste: ${[...seenScenes].sort().join(', ')}`);

// determinism
for (const scenario of SCENARIO_IDS) assert.deepEqual(play(scenario, 'fisso', 150).trace, play(scenario, 'fisso', 150).trace, `${scenario}: stesso seme, stessa storia`);
assert.notDeepEqual(play('dittatura', 'a', 150).trace, play('dittatura', 'b', 150).trace, 'Semi diversi, storie diverse');
checks.push('determinismo: stesso seme → stessa storia; semi diversi → storie diverse');

// ---------- 3. decisions: cost, effect, deadline ----------
for (const [kind, definition] of Object.entries(DECISIONS)) {
  assert.ok(definition.title && typeof definition.text === 'function' && definition.options.length >= 2, `${kind}: titolo, testo e almeno due opzioni`);
  assert.equal(definition.options.filter(option => option.default).length, 1, `${kind}: una sola scelta dello staff`);
}
const base = createRegime({ scenario: 'dittatura', date: dateOf(0), week: 1, rand: rng('d') });
const pendingState = { ...base, week: 10, pending: { kind: 'stretta', week: 10 } };
const view = regimeView(pendingState, { capital: 3 });
assert.equal(view.decision.options.length, 3); assert.ok(view.decision.options.some(option => !option.affordable) || view.decision.options.every(option => option.cost <= 3), 'Con poco capitale le opzioni care non sono disponibili');
const before = pendingState.meters;
const result = decideRegime(pendingState, 'stretta', { date: dateOf(10), week: 10, rand: rng('x') });
assert.equal(result.regime.pending, null, 'Rispondere chiude la decisione'); assert.ok(result.regime.meters.repression > before.repression, 'La stretta aumenta la repressione'); assert.ok(result.cost > 0, 'La stretta costa capitale');
assert.ok(result.regime.log.length > base.log.length, 'La scelta entra nel registro');
// unanswered: the staff takes the default after the deadline
let waiting = { ...base, week: 10, pending: { kind: 'stretta', week: 10 } };
for (let week = 11; week <= 10 + DECISION_DEADLINE_WEEKS + 1; week++) waiting = advanceRegime(waiting, { date: dateOf(week), week, rand: rng(`w${week}`), society: {} }).regime;
assert.equal(waiting.pending?.kind === 'stretta', false, 'Scaduto il termine, lo staff ha deciso');
assert.ok(waiting.log.some(item => item.kind === 'staff'), 'La scelta dello staff è nel registro');
checks.push('decisioni: costo ed effetto, registro, scelta dello staff alla scadenza');

// ---------- 4. the coup is a dynamic ----------
const outcomes = new Set();
for (let i = 0; i < 60; i++) {
  let regime = { ...createRegime({ scenario: 'crisi-di-regime', date: dateOf(0), week: 1, rand: rng(`c${i}`) }), week: 20, pending: { kind: 'golpe', week: 20 }, coup: { stage: 'plotting', week: 20, support: 50, leader: 'Generale Prova' } };
  regime = decideRegime(regime, 'ignorare', { date: dateOf(20), week: 20, rand: rng(`ci${i}`) }).regime;
  for (let week = 21; week < 80 && !outcomes.has(`${i}`); week++) {
    const next = advanceRegime(regime, { date: dateOf(week), week, rand: rng(`cw${i}${week}`), society: {} }).regime; regime = next;
    if (regime.lastScene?.kind === 'colpo-di-stato') { outcomes.add('riuscito'); break; }
    if (regime.lastScene?.kind === 'ripristino') { outcomes.add('ripristino'); break; }
  }
}
assert.ok(outcomes.size >= 1, 'Il colpo di Stato che matura ha un esito (riuscito o ripristino)');
for (const form of ['giunta-militare', 'ordine-ripristinato', 'transizione-democratica']) assert.ok(FORMS[form], `${form} esiste come esito, non come partenza`);
checks.push(`colpo di Stato come dinamica: esiti osservati ${[...outcomes].join(', ')}`);
assert.ok(Object.keys(METERS).length === 7);
console.log(`Famiglie e regime verificati: ${checks.join('; ')}.`);
