// The course of a regime (used by core/regime-engine.js only): who decides and who can only push, the consultations a «regime autoritario» calls and counts, the goals of each role
// with their victories and defeats. Pure functions of the regime: the same seed gives the same history.
import { REGIME_ROLES, knownForm, regimeRoleCaps } from './game-modes.js?v=20261228-2';

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;
const roleOf = regime => regime?.playerRole ?? 'legacy';
export const isHead = regime => roleOf(regime) === 'legacy' || Boolean(REGIME_ROLES[roleOf(regime)]?.head && regime?.head?.player !== false);

// ---------- who decides ----------
// The decisions of the regime belong to its head. Any other role can push for one of the choices: the head then decides alone, two weeks later, and the push weighs as much as the role is
// close to the power (a councillor or a hierarch more than an opponent in the square).
export const HEAD_DECIDES_AFTER = 2;
export const PUSH_COST = 2;
const PUSH_WEIGHT = Object.freeze({ 'regime-court': 3.5, 'regime-apparatus': 3.5, 'regime-heir': 3, 'regime-institutions': 3, 'regime-party': 2.5, 'regime-officer': 2.5, 'regime-opposition': 1.5 });
export const pushWeight = role => Math.max(0, ...regimeRoleCaps(role).map(cap => PUSH_WEIGHT[cap] ?? 0));
const HARD = new Set(['reprimere', 'stretta', 'gestire', 'disperdere', 'neutralizzare', 'consolidare', 'annullare', 'resistere']);
const SOFT = new Set(['concedere', 'dialogo', 'libere', 'trattare', 'negoziare', 'elezioni', 'aprire', 'riforme', 'parlamento', 'riconoscere', 'concessioni']);
export function headChoice(regime, options, rand) {
  const m = regime.meters, push = regime.pending?.push ?? null;
  const weights = options.map(option => {
    let weight = option.default ? 3 : 1;
    if (HARD.has(option.id)) weight += (m.repression > 45 ? 1.5 : 0) + (m.loyalty > 60 ? 1 : 0);
    if (SOFT.has(option.id)) weight += (m.dissent > 60 ? 1.5 : 0) + (m.legitimacy > 60 ? 1 : 0) + (m.opposition > 55 ? 1 : 0);
    if (push === option.id) weight += pushWeight(roleOf(regime)) * 1.6;
    return weight;
  });
  let at = rand() * weights.reduce((sum, value) => sum + value, 0);
  return options[weights.findIndex(weight => (at -= weight) < 0)] ?? options[0];
}

// ---------- the consultations of a «regime autoritario» ----------
// Not elections: the regime sets the day, a supervisory council admits or excludes the opposition list, the head decides how the votes are counted, and an assembly of 400 is filled.
// The outcome depends on the meters and on what was done in the weeks before (lists, campaign, boycott); a vote counted for real can be lost, and then somebody has to answer for it.
export const BALLOT = Object.freeze({ first: 20, cycle: 104, filing: 12, verdict: 6, decision: 4, seats: 400 });
const newBallot = week => ({ week, stage: 'calendario', mode: null, filed: false, admitted: null, push: 0, against: 0, boycott: 0 });
export const holdsConsultations = regime => knownForm(regime?.form) === 'regime-autoritario' && !regime?.ended;
export function ensureBallot(regime, week) {
  if (!holdsConsultations(regime)) return regime?.ballot ? { ...regime, ballot: null } : regime;
  return regime.ballot ? regime : { ...regime, ballot: newBallot(week + BALLOT.first) };
}
export const ballotStage = (ballot, week) => !ballot ? null : week >= ballot.week - BALLOT.verdict ? 'verdetto' : week >= ballot.week - BALLOT.filing ? 'liste' : 'calendario';
const moved = (regime, delta) => ({ ...regime, meters: Object.fromEntries(Object.entries(regime.meters).map(([key, value]) => [key, round1(clamp(value + (delta[key] ?? 0)))])) });
export function countBallot(regime, rand) {
  const m = regime.meters, b = regime.ballot, managed = b.mode === 'gestita';
  const noise = (rand() - 0.5) * 6;
  const regimeShare = round1(managed ? clamp(70 + m.loyalty * 0.15 - m.opposition * 0.1 + b.push * 1.5 - b.against + noise, 60, 96) : clamp(46 + (m.legitimacy - 50) * 0.6 + (m.loyalty - 50) * 0.1 - (m.dissent - 35) * 0.35 + b.push * 1.5 - b.against * 1.5 + noise, 20, 88));
  const rest = 100 - regimeShare;
  const opposition = b.admitted ? round1(rest * clamp(0.55 + m.opposition / 250, 0.55, 0.85)) : 0;
  const others = round1(rest - opposition);
  const turnout = round1(clamp(80 - m.dissent * 0.25 - (b.admitted ? 0 : 12) - b.boycott * 4 + (managed ? -4 : 3) + noise * 0.4, 22, 94));
  const seats = { regime: Math.round(BALLOT.seats * regimeShare / 100), opposition: Math.round(BALLOT.seats * opposition / 100) };
  seats.others = BALLOT.seats - seats.regime - seats.opposition;
  return { mode: managed ? 'gestita' : 'libera', regime: regimeShare, opposition, others, turnout, seats, admitted: Boolean(b.admitted), lost: !managed && regimeShare < 50 };
}
// One week of the consultation. `emit(text)` writes the chronicle. Returns the regime (with a pending decision when one is due).
export function advanceBallot(input, { week, date, rand, emit }) {
  let next = ensureBallot(input, week);
  const b = next.ballot;
  if (!b) return next;
  const left = b.week - week;
  if (b.stage === 'calendario' && left <= BALLOT.filing) { next = { ...next, ballot: { ...b, stage: 'liste' } }; emit('Il regime apre il deposito delle liste per la consultazione: un consiglio di vigilanza decide chi è ammesso.'); }
  else if (b.stage === 'liste' && left <= BALLOT.verdict) {
    // eligibility: the council admits the opposition the more the regime is open and the harder it is to say no to a real organisation
    const chance = clamp(22 + (100 - next.meters.repression) * 0.45 + (next.meters.opposition - 30) * 0.5 - (next.meters.loyalty - 50) * 0.2 + (b.filed ? 15 : -10), 5, 95);
    const admitted = rand() * 100 < chance;
    next = moved({ ...next, ballot: { ...b, stage: 'verdetto', admitted } }, admitted ? { legitimacy: 2, opposition: 2 } : { legitimacy: -3, resentment: 4, dissent: 2 });
    emit(admitted ? 'Il consiglio di vigilanza ammette la lista dell’opposizione, con spazi limitati.' : 'Il consiglio di vigilanza esclude la lista dell’opposizione dalla consultazione.');
  } else if (b.stage === 'verdetto' && !b.mode && left <= BALLOT.decision && left > 0 && !next.pending) { next = { ...next, pending: { kind: 'elezioni', week } }; emit('Si avvicinano le elezioni del regime: il vertice decide come si vota e come si conta.'); }
  else if (left <= 0) {
    const mode = b.mode ?? 'libera';
    if (next.pending?.kind === 'elezioni') next = { ...next, pending: null };
    const result = countBallot({ ...next, ballot: { ...b, mode } }, rand);
    const mine = roleOf(next) === 'oppositore' && b.filed && result.admitted && result.opposition >= 6;
    next = { ...next, ballots: [{ date, week, ...result }, ...(next.ballots ?? [])].slice(0, 12), assembly: { since: date, ...result.seats }, flags: { ...(next.flags ?? {}), assemblySeat: mine || roleOf(next) === 'dirigente-regime' }, ballot: newBallot(week + BALLOT.cycle) };
    next = moved(next, result.mode === 'gestita' ? { legitimacy: result.turnout < 50 ? -5 : -1, resentment: result.admitted ? 2 : 5 } : { legitimacy: result.turnout >= 55 ? 5 : 1, dissent: -3, opposition: result.lost ? 8 : 0 });
    emit(`Consultazione ${result.mode}: il partito del regime al ${String(result.regime).replace('.', ',')}%, affluenza ${String(result.turnout).replace('.', ',')}%${result.admitted ? `, opposizione ${String(result.opposition).replace('.', ',')}%` : ', opposizione esclusa'}.`);
    if (result.lost && !next.pending) { next = { ...next, pending: { kind: 'sconfitta-urne', week } }; emit('Il regime perde la consultazione: il vertice deve rispondere al voto.'); }
  }
  return next;
}

// ---------- goals, victories and defeats ----------
// Each role has something to reach and something that ends its run. A goal that must be HELD counts the weeks in a row; what is reached is written once in `outcomes` (the career goes on).
const held = (weeks, test) => ({ weeks, test });
const G = Object.freeze({
  sovrano: [
    { id: 'corona-stabile', label: 'Tieni la Corona legittima e stabile per 26 settimane', ...held(26, r => r.meters.legitimacy >= 62 && r.meters.stability >= 58) },
    { id: 'successione-ordinata', label: 'Prepara un erede riconosciuto (gradimento almeno 65)', test: r => (r.heir?.approval ?? 0) >= 65, progress: r => (r.heir?.approval ?? 0) / 65 * 100 }
  ],
  erede: [{ id: 'trono', label: 'Sali al trono con una successione legittima', test: () => false, progress: r => (r.heir?.approval ?? 0) }],
  corte: [{ id: 'consigliere-ascoltato', label: 'Fai prevalere cinque volte la tua linea presso il Sovrano', test: r => (r.flags?.pushesWon ?? 0) >= 5, progress: r => (r.flags?.pushesWon ?? 0) / 5 * 100 }],
  dirigente: [{ id: 'regno-stabile', label: 'Porta il Regno a una stabilità di almeno 68 per 12 settimane', ...held(12, r => r.meters.stability >= 68) }],
  vertice: [{ id: 'potere-saldo', label: 'Resta al potere un anno con legittimità sopra 58 e stabilità sopra 64', ...held(52, r => r.meters.legitimacy >= 58 && r.meters.stability >= 64) }],
  gerarca: [{ id: 'scalata', label: 'Costruisci una cordata e conquista il vertice', test: () => false, progress: r => Math.min(100, (r.flags?.faction ?? 0) * 20) }],
  'dirigente-regime': [{ id: 'consultazione-vinta', label: 'Vinci una consultazione con affluenza di almeno il 55%', test: r => (r.ballots ?? []).some(item => !item.lost && item.regime >= 50 && item.turnout >= 55) }],
  'capo-stato': [{ id: 'ordine', label: 'Porta la Repubblica fuori dalla crisi', test: r => r.form === 'ordine-ripristinato', progress: r => 100 - (r.coup?.support ?? 0) }],
  parlamentare: [{ id: 'ordine', label: 'Porta la Repubblica fuori dalla crisi', test: r => r.form === 'ordine-ripristinato', progress: r => 100 - (r.coup?.support ?? 0) }],
  ufficiale: [{ id: 'scelta-comandi', label: 'Scegli da che parte stanno i comandi e fai prevalere la tua scelta', test: r => r.form === 'ordine-ripristinato' && !r.flags?.backedCoup, progress: r => r.flags?.backedCoup ? r.coup?.support ?? 0 : 100 - (r.coup?.support ?? 0) }],
  oppositore: [{ id: 'svolta', label: 'Porta il Paese a una svolta: Costituzione, apertura o ritorno alle istituzioni', test: r => (r.transitions ?? []).some(item => ['monarchia-costituzionale', 'transizione-democratica', 'ordine-ripristinato'].includes(item.to)), progress: r => r.meters.opposition }],
  privato: []
});
const END_TEXT = Object.freeze({
  potere: 'Obiettivo raggiunto: la tua congiura conquista il potere.', unita: 'Obiettivo raggiunto: esci dalla congiura con un posto nel governo di unità nazionale.', arresto: 'Sconfitta: la tua congiura fallisce e finisci agli arresti.',
  trono: 'Obiettivo raggiunto: sali al trono con una successione legittima.', vertice: 'Obiettivo raggiunto: conquisti il vertice del regime.', giunta: 'Obiettivo raggiunto: i comandi che hai sostenuto prendono il potere.', apertura: 'Obiettivo raggiunto: guidi il Paese fuori dal regime.',
  deposto: 'Sconfitta: perdi il vertice dello Stato.', epurato: 'Sconfitta: la tua cordata è scoperta e perdi la carica.', processato: 'Sconfitta: la congiura che hai sostenuto fallisce e perdi il comando.', istituzioni: 'Sconfitta: le istituzioni che difendevi cadono.'
});
export function goalsOf(regime) {
  return (G[roleOf(regime)] ?? []).map(goal => {
    const done = (regime.outcomes ?? []).some(item => item.id === goal.id);
    const weeks = regime.holds?.[goal.id] ?? 0;
    const progress = done ? 100 : goal.weeks ? Math.min(99, weeks / goal.weeks * 100) : goal.progress ? Math.min(99, goal.progress(regime)) : 0;
    return { id: goal.id, label: goal.label, done, progress: Math.round(clamp(progress)), weeks: goal.weeks ? { done: Math.min(goal.weeks, weeks), need: goal.weeks } : null };
  });
}
export function endingOf(before, after) {
  const from = roleOf(before), to = roleOf(after), endedNow = after.ended && !before.ended;
  const plotted = after.plot?.outcome !== before.plot?.outcome ? after.plot?.outcome : null;
  if (plotted === 'riuscito') return ['potere', 'vittoria'];
  if (plotted === 'compromesso') return ['unita', 'vittoria'];
  if (plotted === 'fallito') return ['arresto', 'sconfitta'];
  if (from === 'erede' && to === 'sovrano') return ['trono', 'vittoria'];
  if (from === 'gerarca' && to === 'vertice') return ['vertice', 'vittoria'];
  if (from === 'ufficiale' && after.form === 'giunta-militare' && before.form !== after.form && before.flags?.backedCoup) return ['giunta', 'vittoria'];
  if (from === 'ufficiale' && after.form === 'ordine-ripristinato' && before.form !== after.form && before.flags?.backedCoup) return ['processato', 'sconfitta'];
  if (from === 'vertice' && endedNow) return ['apertura', 'vittoria'];
  if (REGIME_ROLES[from]?.head && before.head?.player && !after.head?.player) return ['deposto', 'sconfitta'];
  if (from === 'gerarca' && to === 'oppositore') return ['epurato', 'sconfitta'];
  if (['parlamentare', 'dirigente'].includes(from) && to === 'oppositore') return ['istituzioni', 'sconfitta'];
  return null;
}
// After the week (or a decision): the weeks held, the goals reached, the defeats. Returns { regime, lines }.
export function settleGoals(before, after, date, { weekly = false } = {}) {
  let next = after;
  const lines = [];
  const add = (id, kind, text) => { if ((next.outcomes ?? []).some(item => item.id === id && item.kind === kind)) return; next = { ...next, outcomes: [...(next.outcomes ?? []), { id, kind, date, text, role: roleOf(before) }].slice(-20) }; lines.push(text); };
  const end = endingOf(before, after);
  if (end) add(end[0], end[1], END_TEXT[end[0]]);
  const holds = { ...(next.holds ?? {}) };
  for (const goal of G[roleOf(before)] ?? []) {
    if ((next.outcomes ?? []).some(item => item.id === goal.id)) continue;
    const ok = goal.test(next);
    if (goal.weeks) { if (weekly) holds[goal.id] = ok ? (holds[goal.id] ?? 0) + 1 : 0; if ((holds[goal.id] ?? 0) >= goal.weeks) add(goal.id, 'vittoria', `Obiettivo raggiunto: «${goal.label}».`); }
    else if (ok) add(goal.id, 'vittoria', `Obiettivo raggiunto: «${goal.label}».`);
  }
  return { regime: { ...next, holds }, lines };
}
