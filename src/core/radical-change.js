// «Rottura»: the rare, hard episode in which a country in deep trouble is pushed to the edge of a radical change (general strikes, a constitutional crisis, a break with the order that was).
// It is a simulation of the whole system, not of any real party or person, and it is never a shortcut to power: every way out has a price, the quiet way is slow, the loud ways can fail, and the
// rarest outcome (a true break) leaves the country weaker for years. Pure engine (no store, no DOM): the same inputs give the same outputs, and a save without it starts quiet.
import { DATA_SOURCES } from '../data/schema.js?v=20261225-6';
import { seededRandom } from './vote-engine.js?v=20261225-6';
import { ACTION_GROUPS, EVENTS, FINAL_EVENT, FINAL_STAGE, MANIFESTOS, METERS, MOVEMENT_RULES, OUTCOME_LEGACY, PROMOTE_PATHS, STAGES, STAGE_BY_ID, STAGE_ORDER } from '../data/simulation/movement-rules.js?v=20261225-6';

const SIM = DATA_SOURCES.SIMULATION;
const clamp = (value, low = 0, high = 100) => Math.max(low, Math.min(high, value));
const round1 = value => Math.round(value * 10) / 10;

export const RADICAL_RULES = Object.freeze({
  hot: 68,               // pressure from which the weeks count
  hotWeeks: 10,          // consecutive hot weeks before an episode can start
  weeklyChance: 0.035,   // chance per week once the conditions hold (deterministic roll)
  cooldownWeeks: 156,    // after an episode (three years)
  strikeWeeks: 3,        // the strikes last this long before the constitutional crisis
  crisisWeeks: 4,        // the crisis waits this long for an answer, then it resolves by itself (badly)
  capital: 3,            // political capital that a decision costs
  ease: 48,              // pressure under which an episode in its first phase dies down
  source: SIM
});

// The ways out. `needs` says who can choose (the Prime Minister or the President, otherwise the answer comes from the simulated actors).
export const RADICAL_ANSWERS = Object.freeze({
  dialogo: { label: 'Aprire un tavolo di mediazione', detail: 'Sindacati, opposizioni e movimenti al tavolo: se regge, la tensione cala senza strappi; se non regge, si perde tempo e credibilità.', cost: RADICAL_RULES.capital },
  riforma: { label: 'Offrire una riforma concordata', detail: 'Una riforma costituzionale o sociale negoziata: raffredda il Paese e rafforza la legittimità, ma costa ai conti e divide la maggioranza.', cost: RADICAL_RULES.capital },
  repressione: { label: 'Ristabilire l’ordine con la forza', detail: 'Calma subito le piazze ma brucia legittimità e fiducia: se fallisce, la rottura diventa più probabile.', cost: 1 },
  elezioni: { label: 'Restituire la parola agli elettori', detail: 'Si apre una crisi di governo e si va verso nuove elezioni: la piazza si ferma, il governo no.', cost: 1 },
  attendere: { label: 'Aspettare che passi', detail: 'Nessun costo adesso; se la pressione resta alta, la crisi si risolve da sola e quasi mai bene.', cost: 0 }
});

export const OUTCOMES = Object.freeze({
  rientrata: { label: 'Tensione rientrata', tone: 'good', detail: 'La pressione è scesa prima che la crisi si aprisse.' },
  mediazione: { label: 'Mediazione riuscita', tone: 'good', detail: 'Il tavolo ha tenuto: nessuno ha vinto del tutto, nessuno è stato umiliato.' },
  'riforma-concordata': { label: 'Riforma concordata', tone: 'good', detail: 'Una riforma negoziata chiude la crisi, a spese dei conti.' },
  'elezioni-anticipate': { label: 'Elezioni anticipate', tone: 'neutral', detail: 'Il governo cade e il Paese torna alle urne.' },
  'ordine-ristabilito': { label: 'Ordine ristabilito', tone: 'bad', detail: 'Le piazze si svuotano, la ferita resta aperta.' },
  'governo-di-emergenza': { label: 'Governo di emergenza', tone: 'bad', detail: 'Nessuna risposta: la crisi si chiude con un esecutivo di emergenza e meno fiducia nelle istituzioni.' },
  rottura: { label: 'Rottura costituzionale', tone: 'bad', detail: 'La transizione è traumatica: il sistema ne esce più debole, per anni.' },
  'transizione-costituzionale': { label: 'Transizione costituzionale', tone: 'good', detail: 'Un percorso non violento di riforma dell’ordine costituzionale: il governo cade, si apre una fase costituente e la legittimità cresce, ma nulla è deciso.' },
  'cambio-di-regime': { label: 'Cambio di regime', tone: 'bad', detail: 'L’ordine precedente cade: il nuovo assetto è fragile, contestato e costa anni di instabilità.' },
  'mobilitazione-fallita': { label: 'Mobilitazione senza esito', tone: 'bad', detail: 'Le piazze non bastano: il sistema stringe i ranghi e il tuo nome ne esce indebolito.' },
  'movimento-diviso': { label: 'Il movimento si divide', tone: 'bad', detail: 'Il movimento si spacca prima della fine: una parte resta, una parte se ne va, il Paese guarda altrove.' },
  'movimento-dissolto': { label: 'Movimento dissolto', tone: 'bad', detail: 'Senza sostegno o senza coesione il movimento si spegne da solo.' }
});

// The decision of the player to push for a radical change (non-violent, institutional): it exists only where the context allows it, costs capital and never pays by itself.
export const PROMOTE_RULES = Object.freeze({ capital: 6, pressure: 55, popularity: 45, partySupport: 45, legitimacyCeiling: 75, failCooldownWeeks: 52 });
const CAREER_EFFECTS = Object.freeze({
  'transizione-costituzionale': { reputation: 4, influence: 3, popularity: 2, notoriety: 4 },
  'cambio-di-regime': { reputation: -6, influence: 4, notoriety: 10, popularity: -2 },
  'mobilitazione-fallita': { reputation: -5, popularity: -3, notoriety: 2 },
  'riforma-concordata': { reputation: 3, influence: 3, popularity: 1, notoriety: 3 },
  'movimento-diviso': { reputation: -4, popularity: -2, notoriety: 3 },
  'movimento-dissolto': { reputation: -3, popularity: -2 },
  'elezioni-anticipate': { notoriety: 3, influence: 1, reputation: 1 },
  rottura: { reputation: -8, popularity: -4, notoriety: 6 }
});
// The chance (0.1–0.65) of an attempt: the one number the attempt and the screen share, so that what is shown is what is rolled.
export const promoteChance = (radical, context = {}) => clamp(0.2 + (radical.pressure - 55) / 120 + ((context.popularity ?? 45) - 45) / 200 + ((context.partySupport ?? 45) - 45) / 250 + (60 - radical.legitimacy) / 250 - ((context.stability ?? 50) - 50) / 300, 0.1, 0.65);
export function promoteChecks(input, context = {}) {
  const radical = normalize(input);
  if (!radical) return [];
  const checks = [
    { id: 'tensione', label: 'Il Paese è in forte tensione', ok: radical.pressure >= PROMOTE_RULES.pressure, detail: `pressione ${Math.round(radical.pressure)}/100, serve almeno ${PROMOTE_RULES.pressure}` },
    { id: 'fase', label: 'Non c’è già una crisi costituzionale da gestire', ok: !radical.episode || radical.episode.phase === 'scioperi', detail: radical.episode?.phase === 'crisi' ? 'rispondi prima alla crisi' : 'la fase è libera' },
    { id: 'tempo', label: 'Nessun episodio recente', ok: (context.week ?? radical.week) >= radical.cooldownUntil, detail: radical.cooldownUntil > (context.week ?? radical.week) ? `ancora ${Math.ceil(radical.cooldownUntil - (context.week ?? radical.week))} settimane` : 'libero' },
    { id: 'legittimita', label: 'L’ordine vigente non è pienamente legittimato', ok: radical.legitimacy <= PROMOTE_RULES.legitimacyCeiling, detail: `legittimità ${Math.round(radical.legitimacy)}/100` },
    { id: 'consenso', label: 'Hai un consenso popolare', ok: (context.popularity ?? 0) >= PROMOTE_RULES.popularity, detail: `popolarità ${Math.round(context.popularity ?? 0)}/100, serve ${PROMOTE_RULES.popularity}` },
    { id: 'partito', label: 'Un partito è disposto a seguirti', ok: Number.isFinite(context.partySupport) && context.partySupport >= PROMOTE_RULES.partySupport, detail: Number.isFinite(context.partySupport) ? `sostegno interno ${Math.round(context.partySupport)}/100` : 'senza partito manca la struttura' },
    { id: 'capitale', label: 'Hai capitale politico da spendere', ok: (context.capital ?? 0) >= PROMOTE_RULES.capital, detail: `${PROMOTE_RULES.capital} punti, ne hai ${Math.round(context.capital ?? 0)}` }
  ];
  return checks;
}
// The attempt: the chance grows with the mobilisation (pressure), the consensus and the party behind the player, and falls with the stability of the institutions; it is never certain.
export const promotePathOf = id => PROMOTE_PATHS.find(item => item.id === id) ?? PROMOTE_PATHS[0];
export function promoteRadical(input, context = {}, { date, week = 0, rand = Math.random, path: pathId = null } = {}) {
  const path = promotePathOf(pathId);
  const radical = normalize(input);
  const failed = promoteChecks(radical, { ...context, week }).filter(item => !item.ok);
  if (!radical || failed.length) throw new Error(`Non ci sono le condizioni: ${failed.map(item => item.label.toLowerCase()).join('; ') || 'nessuna crisi di sistema attiva'}.`);
  if ((context.capital ?? 0) < PROMOTE_RULES.capital + path.cost) throw new Error(`Questa strada chiede ${PROMOTE_RULES.capital + path.cost} punti di capitale politico.`);
  const chance = clamp(promoteChance(radical, context) + path.chance, 0.06, 0.7);
  const roll = rand();
  let outcome;
  if (roll < chance * 0.12 && radical.legitimacy < 40 && radical.pressure >= 75) outcome = 'cambio-di-regime';
  else if (roll < chance * (path.id === 'fronte' ? 0.35 : 0.55)) outcome = 'transizione-costituzionale';
  else if (roll < chance) outcome = 'elezioni-anticipate';
  else outcome = roll > 0.96 && radical.legitimacy < 30 ? 'rottura' : 'mobilitazione-fallita';
  const done = resolve(radical, outcome, { date, week });
  const cooldown = outcome === 'mobilitazione-fallita' ? week + PROMOTE_RULES.failCooldownWeeks : done.radical.cooldownUntil;
  return { ...done, radical: { ...done.radical, cooldownUntil: cooldown }, cost: PROMOTE_RULES.capital + path.cost, path: path.id, chance: round1(chance * 100), career: path.softer && ['mobilitazione-fallita', 'rottura'].includes(outcome) ? Object.fromEntries(Object.entries(CAREER_EFFECTS[outcome] ?? {}).map(([key, value]) => [key, Math.trunc(value / 2)])) : CAREER_EFFECTS[outcome] ?? {}, line: `Hai promosso un cambio radicale (${path.label.toLowerCase()}): ${done.line}` };
}

export function createRadical({ date = null, week = 0 } = {}) {
  return { version: 1, source: SIM, createdAt: date, week, pressure: 25, hotWeeks: 0, legitimacy: 60, cooldownUntil: 0, episode: null, history: [], movement: null, legacy: [] };
}
// (a save from before the movement has neither `movement` nor `legacy`: both are filled in, nothing else changes)
const normalize = radical => radical && radical.version === 1 ? (radical.legacy && 'movement' in radical ? radical : { ...radical, movement: radical.movement ?? null, legacy: radical.legacy ?? [] }) : null;

// How hard the country is pushed, 0–100, from what the simulation already keeps: mood, trust, work, prices, the stability of the Government and its approval.
export function pressureTarget({ satisfaction = 55, trust = 50, unemployment = 8, inflation = 2, stability = 60, approval = null } = {}) {
  const mood = Math.max(0, 55 - satisfaction) * 1.25;
  const faith = Math.max(0, 48 - trust) * 0.9;
  const work = Math.max(0, unemployment - 9) * 3;
  const prices = Math.max(0, inflation - 4) * 4;
  const weak = Math.max(0, 45 - stability) * 0.6;
  const unpopular = approval === null ? 0 : Math.max(0, 38 - approval) * 0.5;
  return round1(clamp(mood + faith + work + prices + weak + unpopular, 0, 100));
}

const effects = (values = {}) => ({ stability: 0, satisfaction: 0, trust: 0, growth: 0, deficit: 0, governmentCrisis: false, ...values });
const note = (radical, date, text, kind = 'rottura') => ({ ...radical, history: [...radical.history, { date, week: radical.week, text, kind }].slice(-30) });

// What each outcome leaves behind (weekly pushes are applied once, at the resolution; a `rottura` also freezes the legitimacy for a long time).
const OUTCOME_EFFECTS = Object.freeze({
  rientrata: effects({ satisfaction: 0.4 }),
  mediazione: effects({ stability: 4, satisfaction: 1, trust: 2 }),
  'riforma-concordata': effects({ stability: 3, satisfaction: 2, trust: 4, deficit: 0.35, growth: -0.05 }),
  'elezioni-anticipate': effects({ stability: -10, trust: 1, governmentCrisis: true }),
  'ordine-ristabilito': effects({ stability: 6, satisfaction: -2, trust: -6 }),
  'governo-di-emergenza': effects({ stability: -8, satisfaction: -1.5, trust: -3, governmentCrisis: true }),
  rottura: effects({ stability: -25, satisfaction: -4, trust: -10, growth: -0.4, deficit: 0.6, governmentCrisis: true }),
  'transizione-costituzionale': effects({ stability: -8, satisfaction: 1.2, trust: 3, growth: -0.1, deficit: 0.2, governmentCrisis: true }),
  'cambio-di-regime': effects({ stability: -30, satisfaction: -2, trust: -8, growth: -0.5, deficit: 0.7, governmentCrisis: true }),
  'mobilitazione-fallita': effects({ stability: 2, satisfaction: -0.5, trust: -2 }),
  'movimento-diviso': effects({ stability: 1, satisfaction: -0.8, trust: -1.5 }),
  'movimento-dissolto': effects({ stability: 1, satisfaction: -0.3, trust: -1 })
});
const LEGITIMACY = Object.freeze({ rientrata: 3, mediazione: 6, 'riforma-concordata': 12, 'elezioni-anticipate': 4, 'ordine-ristabilito': -14, 'governo-di-emergenza': -8, rottura: -35, 'transizione-costituzionale': 9, 'cambio-di-regime': -25, 'mobilitazione-fallita': -2, 'movimento-diviso': -3, 'movimento-dissolto': -1 });

function resolve(radical, outcome, { date, week }) {
  const spec = OUTCOMES[outcome];
  const hadEpisode = radical.episode;
  const next = note({
    ...radical,
    week,
    legitimacy: clamp(radical.legitimacy + (LEGITIMACY[outcome] ?? 0)),
    pressure: outcome === 'rottura' ? clamp(radical.pressure - 10) : clamp(radical.pressure - (outcome === 'ordine-ristabilito' ? 12 : 22)),
    hotWeeks: 0,
    cooldownUntil: week + RADICAL_RULES.cooldownWeeks * (outcome === 'rottura' ? 1.5 : 1),
    episode: null
  }, date, `${spec.label}${hadEpisode ? `: ${spec.detail}` : ''}`, outcome);
  return { radical: next, effects: OUTCOME_EFFECTS[outcome], outcome, line: `${spec.label}. ${spec.detail}` };
}

// One week: the pressure follows the conditions (it moves 15 % of the way, never jumps), the hot weeks are counted, and an episode may start, go from the strikes to the crisis and, if nobody answers, resolve badly.
export function advanceRadical(input, { date, week = 0, conditions = {}, rand = Math.random, playerDecides = false } = {}) {
  let radical = normalize(input);
  if (!radical) return { radical: input, lines: [], effects: effects(), event: null };
  const lines = [];
  let out = effects();
  let event = null;
  const target = pressureTarget(conditions);
  radical = { ...radical, week, pressure: round1(clamp(radical.pressure + (target - radical.pressure) * 0.15)), legitimacy: round1(clamp(radical.legitimacy + (60 - radical.legitimacy) * 0.01)) };
  radical.hotWeeks = radical.pressure >= RADICAL_RULES.hot ? radical.hotWeeks + 1 : Math.max(0, radical.hotWeeks - 2);
  const episode = radical.episode;
  if (!episode) {
    const open = radical.hotWeeks >= RADICAL_RULES.hotWeeks && week >= radical.cooldownUntil && rand() < RADICAL_RULES.weeklyChance * (1 + (60 - radical.legitimacy) / 100);
    if (open) {
      radical = note({ ...radical, episode: { id: `rottura-${week}`, phase: 'scioperi', since: week, phaseSince: week, answered: null } }, date, 'Scioperi generali e piazze piene: il Paese è sull’orlo.');
      lines.push('Scioperi generali e piazze piene: la pressione sul sistema è al massimo.');
      out = effects({ stability: -4, satisfaction: -0.6, growth: -0.06 });
      event = { kind: 'apertura', phase: 'scioperi' };
    }
    return { radical, lines, effects: out, event };
  }
  const phaseWeeks = week - episode.phaseSince;
  if (episode.phase === 'scioperi') {
    out = effects({ stability: -1.5, growth: -0.03 });
    if (radical.pressure <= RADICAL_RULES.ease) {
      const done = resolve(radical, 'rientrata', { date, week });
      return { radical: done.radical, lines: [done.line], effects: done.effects, event: { kind: 'esito', outcome: 'rientrata' } };
    }
    if (phaseWeeks >= RADICAL_RULES.strikeWeeks) {
      radical = note({ ...radical, episode: { ...episode, phase: 'crisi', phaseSince: week } }, date, 'Crisi costituzionale: le istituzioni sono chiamate a rispondere.');
      lines.push('Dagli scioperi alla crisi costituzionale: serve una risposta.');
      event = { kind: 'crisi', phase: 'crisi' };
    }
    return { radical, lines, effects: out, event };
  }
  // the constitutional crisis: the answer of the player (if the player is in a position to give it) or, once the wait is over, the answer of the simulated actors
  out = effects({ stability: -1, satisfaction: -0.2 });
  if (episode.answered) {
    return { radical, lines, effects: out, event };
  }
  if (phaseWeeks >= RADICAL_RULES.crisisWeeks || (!playerDecides && phaseWeeks >= 1)) {
    const by = rand();
    const worst = radical.legitimacy < 25 && by < 0.2;
    const outcome = worst ? 'rottura' : by < 0.45 && radical.legitimacy >= 45 ? 'mediazione' : by < 0.7 ? 'elezioni-anticipate' : 'governo-di-emergenza';
    const done = resolve(radical, outcome, { date, week });
    return { radical: done.radical, lines: [`${done.line}${playerDecides ? ' Nessuno ha risposto in tempo.' : ''}`], effects: done.effects, event: { kind: 'esito', outcome } };
  }
  return { radical, lines, effects: out, event };
}

// The answer of the player (Prime Minister or President). It costs capital, it never guarantees the result: the chance depends on the legitimacy of the system and on the pressure that remains.
export function answerRadical(input, answer, { date, week = 0, rand = Math.random } = {}) {
  const radical = normalize(input);
  if (!radical?.episode || radical.episode.phase !== 'crisi') throw new Error('Non c’è una crisi di sistema che attenda una risposta.');
  const spec = RADICAL_ANSWERS[answer];
  if (!spec) throw new Error('Scegli una risposta alla crisi.');
  const legitimacy = radical.legitimacy, calm = 100 - radical.pressure;
  const roll = rand();
  let outcome;
  if (answer === 'dialogo') outcome = roll < clamp(0.25 + legitimacy / 200 + calm / 400, 0.15, 0.75) ? 'mediazione' : roll > 0.93 && legitimacy < 30 ? 'rottura' : 'governo-di-emergenza';
  else if (answer === 'riforma') outcome = roll < clamp(0.35 + legitimacy / 250 + calm / 500, 0.25, 0.8) ? 'riforma-concordata' : 'elezioni-anticipate';
  else if (answer === 'repressione') outcome = roll < clamp(0.55 - Math.max(0, radical.pressure - 70) / 200, 0.3, 0.6) ? 'ordine-ristabilito' : legitimacy < 40 ? 'rottura' : 'governo-di-emergenza';
  else if (answer === 'elezioni') outcome = 'elezioni-anticipate';
  else { // attendere: the crisis stays open one more week; it resolves by itself at the end of the wait
    return { radical: note({ ...radical, week, episode: { ...radical.episode, answered: null } }, date, 'Si aspetta che passi.'), effects: effects(), outcome: null, line: 'Si aspetta: la crisi resta aperta.', cost: 0 };
  }
  const done = resolve(radical, outcome, { date, week });
  return { ...done, cost: spec.cost, line: `${spec.label}: ${done.line}` };
}

export function radicalView(input, context = null) {
  const radical = normalize(input);
  if (!radical) return null;
  const level = radical.pressure >= 80 ? 'estrema' : radical.pressure >= RADICAL_RULES.hot ? 'alta' : radical.pressure >= 45 ? 'in aumento' : 'bassa';
  return { ...radical, level, hot: radical.pressure >= RADICAL_RULES.hot, canStart: radical.hotWeeks >= RADICAL_RULES.hotWeeks, answers: radical.episode?.phase === 'crisi' ? Object.entries(RADICAL_ANSWERS).map(([id, item]) => ({ id, ...item })) : [], rules: RADICAL_RULES, promote: context ? { rules: PROMOTE_RULES, chance: round1(promoteChance(radical, context) * 100), effects: CAREER_EFFECTS, checks: promoteChecks(radical, context), available: promoteChecks(radical, context).every(item => item.ok), paths: PROMOTE_PATHS.map(path => ({ ...path, capital: PROMOTE_RULES.capital + path.cost, percent: Math.round(clamp(promoteChance(radical, context) + path.chance, 0.06, 0.7) * 100), affordable: (context.capital ?? 0) >= PROMOTE_RULES.capital + path.cost })) } : null, source: SIM };
}

export const radicalDeterministic = (seed, week) => seededRandom(`${seed}|${week}|rottura`);

// =====================================================================================================================================
// THE MOVEMENT: the radical change as a play of many weeks (rules and texts in data/simulation/movement-rules.js)
// The player founds a non-violent, institutional movement and carries it through eight stages (manifesto, organisation, territories, alliances, mobilisation, institutions, negotiation, end).
// Every action and decision changes the meters of the movement; the weekly close moves them by what the country does (mood, pressure, polls, the party, the committees), may bring a setback or an opening
// with a choice, and the end is computed from the meters (with a measured luck): it can be a transition, a negotiated reform, an early vote, a split, a failure or the dissolution of the movement. Pure engine.
// =====================================================================================================================================
const METER_KEYS = Object.keys(METERS);
const eventOf = id => id === FINAL_EVENT.id ? FINAL_EVENT : EVENTS.find(item => item.id === id);
const meterValue = value => round1(clamp(value));
const nextStageOf = id => STAGE_ORDER[STAGE_ORDER.indexOf(id) + 1] ?? null;
const labelOfStage = id => STAGE_BY_ID[id]?.label ?? 'Esito';
const needsOf = id => STAGE_BY_ID[id]?.need ?? {};
const missingOf = (movement, id) => Object.entries(needsOf(id)).filter(([key, min]) => (movement.meters[key] ?? 0) < min).map(([key, min]) => ({ key, label: METERS[key], min, now: Math.round(movement.meters[key] ?? 0) }));
const logOf = (movement, week, date, text, kind = 'movimento') => ({ ...movement, log: [{ date, week, text, kind }, ...(movement.log ?? [])].slice(0, 40) });
const applyMeters = (meters, effects = {}) => { const out = { ...meters }; for (const key of METER_KEYS) if (effects[key]) out[key] = meterValue((out[key] ?? 0) + effects[key]); return out; };

// What the player needs to found it, check by check (shown even when the movement cannot start, with why).
export function movementStartChecks(input, context = {}) {
  const radical = normalize(input);
  if (!radical) return [];
  const week = context.week ?? radical.week;
  return [
    { id: 'libero', label: 'Non c’è già un movimento in corso', ok: !radical.movement || Boolean(radical.movement.result), detail: radical.movement && !radical.movement.result ? 'ne guidi già uno' : 'nessuno in corso' },
    { id: 'tensione', label: 'Il Paese è in tensione', ok: radical.pressure >= MOVEMENT_RULES.startPressure, detail: `pressione ${Math.round(radical.pressure)}/100, serve almeno ${MOVEMENT_RULES.startPressure}` },
    { id: 'crisi', label: 'Non c’è una crisi costituzionale da gestire', ok: !radical.episode || radical.episode.phase === 'scioperi', detail: radical.episode?.phase === 'crisi' ? 'rispondi prima alla crisi' : 'la fase è libera' },
    { id: 'tempo', label: 'Nessun tentativo fallito di recente', ok: week >= (radical.movementCooldown ?? 0), detail: (radical.movementCooldown ?? 0) > week ? `ancora ${Math.ceil(radical.movementCooldown - week)} settimane` : 'libero' },
    { id: 'consenso', label: 'Hai un seguito di partenza', ok: (context.popularity ?? 0) >= 30, detail: `popolarità ${Math.round(context.popularity ?? 0)}/100, serve 30` },
    { id: 'capitale', label: 'Hai capitale politico da spendere', ok: (context.capital ?? 0) >= MOVEMENT_RULES.startCapital, detail: `${MOVEMENT_RULES.startCapital} punti, ne hai ${Math.round(context.capital ?? 0)}` }
  ];
}
export function foundMovement(input, { manifesto = 'riforma', name = '' } = {}, context = {}, { date, week = 0 } = {}) {
  const radical = normalize(input);
  const failed = movementStartChecks(radical, { ...context, week }).filter(item => !item.ok);
  if (!radical || failed.length) throw new Error(`Non ci sono le condizioni: ${failed.map(item => item.label.toLowerCase()).join('; ') || 'nessuna crisi di sistema attiva'}.`);
  const spec = MANIFESTOS[manifesto];
  if (!spec) throw new Error('Scegli il manifesto del movimento.');
  const label = String(name || '').trim().slice(0, 48) || `Movimento ${spec.label}`;
  const meters = Object.fromEntries(METER_KEYS.map(key => [key, meterValue(spec.start[key] ?? 0)]));
  // the country already moves the start: a hot country gives the movement more support
  meters.support = meterValue(meters.support + Math.max(0, radical.pressure - 50) / 5 + Math.max(0, (context.popularity ?? 0) - 40) / 6);
  let movement = { id: `movimento-${week}`, name: label, manifesto, startedWeek: week, startedDate: date, stage: STAGES[0].id, stageSince: week, progress: 0, meters, recent: [], acted: { week, count: 0 }, pending: null, low: 0, compromise: false, result: null, log: [] };
  movement = logOf(movement, week, date, `Nasce «${label}»: ${spec.label}.`, 'fondazione');
  const line = `Hai fondato «${label}» (${spec.label}): comincia la strada, otto tappe, nessun esito garantito.`;
  return { radical: { ...radical, week, movement }, cost: { capital: MOVEMENT_RULES.startCapital, funds: 0 }, line, effects: effects({ satisfaction: 0.1 }), career: { notoriety: 2 } };
}

// One action of the current stage. It costs capital and funds, moves the meters and the progress of the stage, and may bring a setback (the risk is shown on the card, the dice are seeded).
export function movementAct(input, actionId, context = {}, { date, week = 0, rand = Math.random } = {}) {
  const radical = normalize(input);
  const movement = radical?.movement;
  if (!movement || movement.result) throw new Error('Non guidi nessun movimento.');
  if (movement.stage === FINAL_STAGE) throw new Error('Il movimento è alla resa dei conti: non ci sono altre azioni.');
  if (movement.pending) throw new Error('Rispondi prima alla decisione in sospeso.');
  const stage = STAGE_BY_ID[movement.stage];
  const spec = stage.actions.find(item => item.id === actionId);
  if (!spec) throw new Error('Questa azione non appartiene alla tappa in corso.');
  const acted = movement.acted?.week === week ? movement.acted.count : 0;
  if (acted >= MOVEMENT_RULES.maxActionsPerWeek) throw new Error(`Al massimo ${MOVEMENT_RULES.maxActionsPerWeek} azioni a settimana.`);
  const recent = (movement.recent ?? []).find(item => item.id === actionId);
  if (recent && week - recent.week < MOVEMENT_RULES.actionCooldown) throw new Error(`Questa azione si ripete fra ${MOVEMENT_RULES.actionCooldown - (week - recent.week)} settimane.`);
  if ((context.capital ?? 0) < spec.cost.capital) throw new Error(`Servono ${spec.cost.capital} punti di capitale politico.`);
  if ((context.funds ?? 0) < spec.cost.funds) throw new Error(`Servono ${spec.cost.funds} € dei tuoi fondi.`);
  const { progress: gain = 0, ...meterEffects } = spec.effects;
  let meters = applyMeters(movement.meters, meterEffects);
  let progress = clamp(movement.progress + gain * MOVEMENT_RULES.progressScale, 0, 100);
  let text = `${spec.label}: ${spec.detail}`;
  let setback = null;
  if (rand() < spec.risk * (1 + movement.meters.heat / 150)) {
    setback = rand() < 0.5 ? { support: -4, heat: 3 } : { cohesion: -4, organisation: -2 };
    meters = applyMeters(meters, setback);
    progress = clamp(progress - gain * MOVEMENT_RULES.progressScale * 0.35, 0, 100);
    text += ' Qualcosa è andato storto: il risultato è inferiore alle attese.';
  }
  let next = { ...movement, meters, progress: round1(progress), recent: [{ id: actionId, week }, ...(movement.recent ?? []).filter(item => week - item.week < 8)].slice(0, 12), acted: { week, count: acted + 1 } };
  next = logOf(next, week, date, text, setback ? 'intoppo' : 'azione');
  return { radical: { ...radical, week, movement: next }, cost: spec.cost, line: text, setback: Boolean(setback), groups: ACTION_GROUPS[actionId] ?? null, effects: effects({ satisfaction: (meterEffects.support ?? 0) > 0 ? 0.05 : 0, stability: (meterEffects.heat ?? 0) > 3 ? -0.5 : 0 }), career: { notoriety: (meterEffects.support ?? 0) >= 5 ? 1 : 0 } };
}

// The answer to a setback or an opening (an event with a choice).
export function movementDecide(input, optionId, context = {}, { date, week = 0 } = {}) {
  const radical = normalize(input);
  const movement = radical?.movement;
  const pending = movement?.pending;
  if (!pending) throw new Error('Non c’è nessuna decisione in sospeso.');
  const event = eventOf(pending.eventId);
  const option = event?.options.find(item => item.id === optionId);
  if (!option) throw new Error('Scegli una delle risposte.');
  const funds = Math.max(0, -(option.funds ?? 0));
  if ((context.funds ?? 0) < funds) throw new Error(`Servono ${funds} € dei tuoi fondi.`);
  let next = { ...movement, meters: applyMeters(movement.meters, option.effects), pending: null, decisions: [{ week, event: event.id, option: option.id }, ...(movement.decisions ?? [])].slice(0, 20) };
  if (option.compromise || (event.id === 'apertura-governo' && option.id === 'accettare')) next = { ...next, compromise: true };
  if (option.vote) next = { ...next, vote: true };
  next = logOf(next, week, date, `${event.label}: ${option.label}. ${option.detail}`, 'decisione');
  return { radical: { ...radical, week, movement: next }, cost: { capital: 0, funds }, line: `${event.label}: ${option.label}.`, effects: effects() };
}

// The end: the meters decide (not a coin): the score, a measured luck, and who accepted compromise.
export function movementOutcome(movement, radical, rand) {
  const m = movement.meters;
  const score = m.support * 0.26 + m.organisation * 0.18 + m.alliances * 0.12 + m.institutions * 0.14 + m.cohesion * 0.12 + m.territory * 0.1 - m.heat * 0.12 + (60 - radical.legitimacy) * 0.14 - 6 + (rand() - 0.5) * 18;
  if (m.cohesion < MOVEMENT_RULES.splitBelow) return { outcome: 'movimento-diviso', score: round1(score) };
  if (m.heat >= 70 && radical.legitimacy < 40 && score >= 52) return { outcome: 'cambio-di-regime', score: round1(score) };
  const lean = MANIFESTOS[movement.manifesto]?.lean;
  if (movement.vote && score >= 44) return { outcome: 'elezioni-anticipate', score: round1(score) };   // the player asked the voters to decide
  if (score >= 60) return { outcome: lean === 'riforma-concordata' && movement.compromise ? 'riforma-concordata' : 'transizione-costituzionale', score: round1(score) };
  if (score >= 52 && movement.compromise) return { outcome: 'riforma-concordata', score: round1(score) };
  if (score >= 44) return { outcome: 'elezioni-anticipate', score: round1(score) };
  return { outcome: 'mobilitazione-fallita', score: round1(score) };
}
// The chance of each end, for the screen (the same score without the luck, shown as a band).
export const movementProspect = (movement, radical) => {
  const m = movement.meters;
  const base = m.support * 0.26 + m.organisation * 0.18 + m.alliances * 0.12 + m.institutions * 0.14 + m.cohesion * 0.12 + m.territory * 0.1 - m.heat * 0.12 + (60 - radical.legitimacy) * 0.14;
  return { score: round1(base), band: base >= 62 ? 'favorevole' : base >= 50 ? 'incerto' : 'sfavorevole', split: m.cohesion < MOVEMENT_RULES.splitBelow };
};

// One week of the movement: the country moves the meters, the stage advances, setbacks and openings arrive, the movement may fade; at the end the outcome is resolved and the legacy kept.
// context: { popularity, partySupport, committeeStrength, stability }. Returns { radical, lines, effects, pollDelta, party, event, outcome }.
export function advanceMovement(input, context = {}, { date, week = 0, rand = Math.random } = {}) {
  const radical = normalize(input);
  const none = { radical: input, lines: [], effects: effects(), pollDelta: 0, party: {}, event: null, outcome: null, career: {} };
  let movement = radical?.movement;
  if (!movement || movement.result) return none;
  const lines = [];
  let meters = { ...movement.meters };
  // the country and the party move the meters slowly (a hot country feeds the movement, the organisation and the alliances wear out unless they are tended)
  meters.support = meterValue(meters.support + ((context.popularity ?? 45) * 0.45 + radical.pressure * 0.4 - meters.support) * 0.03);
  meters.territory = meterValue(meters.territory + ((context.committeeStrength ?? 20) * 0.5 - meters.territory) * 0.015);
  meters.cohesion = meterValue(meters.cohesion + ((Number.isFinite(context.partySupport) ? context.partySupport : 50) - 50) / 300);
  meters.organisation = meterValue(meters.organisation - 0.25);
  meters.alliances = meterValue(meters.alliances - 0.3);
  meters.heat = meterValue(meters.heat + (radical.pressure - 50) / 200 - 0.8);
  movement = { ...movement, meters };
  let out = effects();
  // a pending decision left alone resolves by itself, badly (the last option)
  if (movement.pending && week - movement.pending.since >= MOVEMENT_RULES.decisionWeeks) {
    const event = eventOf(movement.pending.eventId);
    const option = event.options.at(-1);
    movement = { ...movement, meters: applyMeters(movement.meters, option.effects), pending: null };
    movement = logOf(movement, week, date, `${event.label}: nessuna risposta in tempo, si è deciso da solo (${option.label}).`, 'decisione');
    lines.push(`«${movement.name}»: ${event.label} senza risposta, ${option.label.toLowerCase()}.`);
  }
  if (movement.stage !== FINAL_STAGE) {
    const focus = STAGE_BY_ID[movement.stage].focus;
    const gain = clamp(0.7 + movement.meters[focus] / 100 * 3 + movement.meters.support / 100 * 0.8 - movement.meters.heat / 100 * 1.2, 0.3, 5);
    movement = { ...movement, progress: round1(clamp(movement.progress + gain, 0, 100)) };
  }
  // an event may arrive, with a choice
  if (!movement.pending && movement.stage !== FINAL_STAGE && rand() < 0.17) {
    const pool = EVENTS.filter(item => item.stages === 'all' || item.stages.includes(movement.stage));
    const weights = pool.map(item => Math.max(0.05, item.weight(movement.meters)));
    let pick = rand() * weights.reduce((a, b) => a + b, 0), chosen = pool.at(-1);
    for (let i = 0; i < pool.length; i++) { pick -= weights[i]; if (pick <= 0) { chosen = pool[i]; break; } }
    movement = { ...movement, pending: { eventId: chosen.id, since: week } };
    movement = logOf(movement, week, date, `${chosen.label}: serve una decisione.`, 'evento');
    lines.push(`«${movement.name}»: ${chosen.label}.`);
  }
  // the movement fades when it lacks support or unity for weeks, or when it drags on
  const weak = movement.meters.support < MOVEMENT_RULES.collapseBelow || movement.meters.cohesion < MOVEMENT_RULES.collapseBelow;
  movement = { ...movement, low: weak ? (movement.low ?? 0) + 1 : 0 };
  const dissolved = movement.low >= MOVEMENT_RULES.collapseWeeks || week - movement.startedWeek >= MOVEMENT_RULES.maxWeeks;
  let outcome = null;
  if (dissolved) outcome = { outcome: 'movimento-dissolto' };
  // stage completion: needs the progress AND the requirements of the next stage (otherwise the movement waits and says why)
  else if (movement.stage !== FINAL_STAGE && movement.progress >= 100 && !(movement.pending && nextStageOf(movement.stage) === FINAL_STAGE)) {
    const to = nextStageOf(movement.stage);
    const missing = to === FINAL_STAGE ? [] : missingOf(movement, to);
    if (!missing.length) {
      movement = { ...movement, stage: to, stageSince: week, progress: 0, blocked: null, ...(to === FINAL_STAGE ? { pending: { eventId: FINAL_EVENT.id, since: week } } : {}) };
      movement = logOf(movement, week, date, to === FINAL_STAGE ? 'Tutto è pronto: il Paese dice la sua.' : `Tappa conclusa: ora «${labelOfStage(to)}».`, 'tappa');
      lines.push(to === FINAL_STAGE ? `«${movement.name}» è alla resa dei conti.` : `«${movement.name}»: si passa a «${labelOfStage(to)}».`);
      out = effects({ satisfaction: 0.1 });
    } else movement = { ...movement, progress: 99, blocked: missing };
  } else if (movement.stage === FINAL_STAGE && week - movement.stageSince >= 2) outcome = movementOutcome(movement, radical, rand);
  // outward effects of the week: a supported movement lifts the mood, a hot one wears the institutions
  const heat = movement.meters.heat, support = movement.meters.support;
  out = effects({ ...out, satisfaction: out.satisfaction + (support - 40) / 2500, stability: -Math.max(0, heat - 40) / 150 - (movement.stage === 'mobilitazione' ? 0.25 : 0) });
  const pollDelta = round1(clamp((support - 35) / 100 * 0.15, -0.08, 0.1));
  let done = { ...radical, week, movement };
  let party = {}, event = null;
  if (outcome) {
    const resolved = resolve(done, outcome.outcome, { date, week });
    const legacy = OUTCOME_LEGACY[outcome.outcome];
    const result = { outcome: outcome.outcome, week, date, score: outcome.score ?? null };
    const mv = logOf({ ...movement, result }, week, date, `${OUTCOMES[outcome.outcome].label}: ${OUTCOMES[outcome.outcome].detail}`, 'esito');
    done = { ...resolved.radical, movement: mv, movementCooldown: ['mobilitazione-fallita', 'movimento-dissolto', 'movimento-diviso'].includes(outcome.outcome) ? week + MOVEMENT_RULES.failCooldownWeeks : resolved.radical.movementCooldown ?? 0, legacy: legacy ? [...(resolved.radical.legacy ?? []), { id: legacy.id, label: legacy.label, week, outcome: outcome.outcome, weekly: legacy.weekly, detail: legacy.detail }] : resolved.radical.legacy ?? [] };
    out = resolved.effects; party = legacy?.party ?? {};
    lines.push(`«${movement.name}»: ${resolved.line}`);
    event = { kind: 'esito-movimento', outcome: outcome.outcome };
  }
  return { radical: done, lines, effects: out, pollDelta: outcome ? 0 : pollDelta, party, event, outcome: outcome?.outcome ?? null, career: outcome ? CAREER_EFFECTS[outcome.outcome] ?? {} : {} };
}

// What the permanent consequences of past ends still do each week (small and lasting: trust, mood, stability of the country).
export const legacyEffects = input => {
  const radical = normalize(input);
  const total = effects();
  for (const item of radical?.legacy ?? []) for (const [key, value] of Object.entries(item.weekly ?? {})) total[key] = (total[key] ?? 0) + value;
  return total;
};
// How the institutions and the country look at the movement today, read from its meters (words only: the numbers stay the ones of the engine).
export const movementReactions = (movement, radical) => {
  const m = movement.meters, word = (value, high, mid, low) => value >= 55 ? high : value >= 30 ? mid : low;
  return [
    { who: 'Governo', value: Math.round(m.institutions), text: word(m.institutions, 'Ti riceve e tratta', 'Ascolta senza impegnarsi', 'Ti ignora') },
    { who: 'Parlamento', value: Math.round((m.institutions + m.alliances) / 2), text: word((m.institutions + m.alliances) / 2, 'Una parte dei gruppi ti appoggia', 'Aspetta di vedere', 'Nessun gruppo si espone') },
    { who: 'Forze dell’ordine', value: Math.round(100 - m.heat), text: word(m.heat, 'In allarme: la tensione è alta', 'Presenza rafforzata nelle piazze', 'Nessuna tensione') },
    { who: 'Sindacati e associazioni', value: Math.round(m.alliances), text: word(m.alliances, 'In piazza con te', 'Al tavolo, con richieste', 'Ancora lontani') },
    { who: 'Stampa', value: Math.round(clamp(m.support - m.heat / 3 + 10)), text: word(m.support - m.heat / 3 + 10, 'Racconta le tue ragioni', 'Divisa', 'Scettica') },
    { who: 'Cittadini', value: Math.round(m.support), text: radical.legitimacy < 40 ? 'Chiedono un cambio' : word(m.support, 'Ti seguono', 'Curiosi, non convinti', 'Non ti conoscono') }
  ];
};
// The view of the movement for the screen: stage ladder, meters, actions with why they can or cannot be used, the decision pending, the prospect, the legacy.
export function movementView(input, context = {}) {
  const radical = normalize(input);
  const movement = radical?.movement;
  const week = context.week ?? radical?.week ?? 0;
  const base = { checks: movementStartChecks(radical, context), manifestos: Object.entries(MANIFESTOS).map(([id, item]) => ({ id, ...item })), startCost: MOVEMENT_RULES.startCapital, legacy: radical?.legacy ?? [] };
  if (!movement) return { ...base, active: false, movement: null, canFound: base.checks.every(item => item.ok) };
  const stage = STAGE_BY_ID[movement.stage] ?? null;
  const acted = movement.acted?.week === week ? movement.acted.count : 0;
  const actions = stage ? stage.actions.map(item => {
    const recent = (movement.recent ?? []).find(entry => entry.id === item.id);
    const reason = movement.result ? 'Il movimento è concluso.' : movement.pending ? 'Prima rispondi alla decisione in sospeso.' : acted >= MOVEMENT_RULES.maxActionsPerWeek ? 'Hai già fatto due azioni questa settimana.' : recent && week - recent.week < MOVEMENT_RULES.actionCooldown ? `Si ripete fra ${MOVEMENT_RULES.actionCooldown - (week - recent.week)} settimane.` : (context.capital ?? 0) < item.cost.capital ? `Servono ${item.cost.capital} punti di capitale politico.` : (context.funds ?? 0) < item.cost.funds ? `Servono ${item.cost.funds} € dei tuoi fondi.` : null;
    return { ...item, groups: ACTION_GROUPS[item.id] ?? null, available: !reason, reason };
  }) : [];
  const to = nextStageOf(movement.stage);
  const pending = movement.pending ? (() => { const event = eventOf(movement.pending.eventId); return event ? { id: event.id, label: event.label, detail: event.detail, options: event.options, since: movement.pending.since, left: Math.max(0, MOVEMENT_RULES.decisionWeeks - (week - movement.pending.since)) } : null; })() : null;
  return { ...base, active: !movement.result, movement, canFound: base.checks.every(item => item.ok), stage: stage ? { id: stage.id, label: stage.label, detail: stage.detail, focus: stage.focus, index: STAGE_ORDER.indexOf(stage.id) + 1 } : { id: FINAL_STAGE, label: 'Resa dei conti', detail: 'Il Paese dice la sua: l’esito dipende da come hai costruito il movimento.', index: STAGE_ORDER.length }, stages: STAGE_ORDER.map((id, index) => ({ id, label: labelOfStage(id), done: index < STAGE_ORDER.indexOf(movement.stage), current: id === movement.stage })), actions, pending, reactions: movementReactions(movement, radical), nextNeeds: to && to !== FINAL_STAGE ? missingOf(movement, to) : [], blocked: movement.blocked ?? null, prospect: movementProspect(movement, radical), actedThisWeek: acted, meters: METER_KEYS.map(key => ({ key, label: METERS[key], value: Math.round(movement.meters[key]), tone: key === 'heat' ? 'risk' : 'good' })) };
}
