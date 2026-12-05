// «Rottura»: the rare, hard episode in which a country in deep trouble is pushed to the edge of a radical change (general strikes, a constitutional crisis, a break with the order that was).
// It is a simulation of the whole system, not of any real party or person, and it is never a shortcut to power: every way out has a price, the quiet way is slow, the loud ways can fail, and the
// rarest outcome (a true break) leaves the country weaker for years. Pure engine (no store, no DOM): the same inputs give the same outputs, and a save without it starts quiet.
import { DATA_SOURCES } from '../data/schema.js?v=20261205-4';
import { seededRandom } from './vote-engine.js?v=20261205-4';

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
  'mobilitazione-fallita': { label: 'Mobilitazione senza esito', tone: 'bad', detail: 'Le piazze non bastano: il sistema stringe i ranghi e il tuo nome ne esce indebolito.' }
});

// The decision of the player to push for a radical change (non-violent, institutional): it exists only where the context allows it, costs capital and never pays by itself.
export const PROMOTE_RULES = Object.freeze({ capital: 6, pressure: 55, popularity: 45, partySupport: 45, legitimacyCeiling: 75, failCooldownWeeks: 52 });
const CAREER_EFFECTS = Object.freeze({
  'transizione-costituzionale': { reputation: 4, influence: 3, popularity: 2, notoriety: 4 },
  'cambio-di-regime': { reputation: -6, influence: 4, notoriety: 10, popularity: -2 },
  'mobilitazione-fallita': { reputation: -5, popularity: -3, notoriety: 2 },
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
export function promoteRadical(input, context = {}, { date, week = 0, rand = Math.random } = {}) {
  const radical = normalize(input);
  const failed = promoteChecks(radical, { ...context, week }).filter(item => !item.ok);
  if (!radical || failed.length) throw new Error(`Non ci sono le condizioni: ${failed.map(item => item.label.toLowerCase()).join('; ') || 'nessuna crisi di sistema attiva'}.`);
  const chance = promoteChance(radical, context);
  const roll = rand();
  let outcome;
  if (roll < chance * 0.12 && radical.legitimacy < 40 && radical.pressure >= 75) outcome = 'cambio-di-regime';
  else if (roll < chance * 0.55) outcome = 'transizione-costituzionale';
  else if (roll < chance) outcome = 'elezioni-anticipate';
  else outcome = roll > 0.96 && radical.legitimacy < 30 ? 'rottura' : 'mobilitazione-fallita';
  const done = resolve(radical, outcome, { date, week });
  const cooldown = outcome === 'mobilitazione-fallita' ? week + PROMOTE_RULES.failCooldownWeeks : done.radical.cooldownUntil;
  return { ...done, radical: { ...done.radical, cooldownUntil: cooldown }, cost: PROMOTE_RULES.capital, chance: round1(chance * 100), career: CAREER_EFFECTS[outcome] ?? {}, line: `Hai promosso un cambio radicale: ${done.line}` };
}

export function createRadical({ date = null, week = 0 } = {}) {
  return { version: 1, source: SIM, createdAt: date, week, pressure: 25, hotWeeks: 0, legitimacy: 60, cooldownUntil: 0, episode: null, history: [] };
}
const normalize = radical => radical && radical.version === 1 ? radical : null;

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
  'mobilitazione-fallita': effects({ stability: 2, satisfaction: -0.5, trust: -2 })
});
const LEGITIMACY = Object.freeze({ rientrata: 3, mediazione: 6, 'riforma-concordata': 12, 'elezioni-anticipate': 4, 'ordine-ristabilito': -14, 'governo-di-emergenza': -8, rottura: -35, 'transizione-costituzionale': 9, 'cambio-di-regime': -25, 'mobilitazione-fallita': -2 });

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
  return { ...radical, level, hot: radical.pressure >= RADICAL_RULES.hot, canStart: radical.hotWeeks >= RADICAL_RULES.hotWeeks, answers: radical.episode?.phase === 'crisi' ? Object.entries(RADICAL_ANSWERS).map(([id, item]) => ({ id, ...item })) : [], rules: RADICAL_RULES, promote: context ? { rules: PROMOTE_RULES, chance: round1(promoteChance(radical, context) * 100), effects: CAREER_EFFECTS, checks: promoteChecks(radical, context), available: promoteChecks(radical, context).every(item => item.ok) } : null, source: SIM };
}

export const radicalDeterministic = (seed, week) => seededRandom(`${seed}|${week}|rottura`);
