// POLITICANDO TEST LAB — the transformations a tester may apply to a career on the private TEST site (worker-testlab.js decides WHO may; this module only says WHAT). Every function takes the state
// and returns the new one (or the part of it), never touches the store, the network or the clock. A career that went through the lab carries state.lab = { active: true, seed, log[] }: the production
// archive refuses such a save, and the lab panels exist only when the server says «allowed». No multiplayer.
export const LAB_VERSION = 1;
const clamp = (value, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Number.isFinite(Number(value)) ? Number(value) : lo));
export const LAB_ACTIONS = Object.freeze({
  resources: 'Risorse (capitale politico, fondi)', society: 'Indicatori del Paese (fiducia, soddisfazione, disoccupazione, inflazione)', regime: 'Indicatori del regime',
  decision: 'Provoca una decisione del regime', coup: 'Fai maturare un colpo di Stato', crisis: 'Crisi di Governo', time: 'Avanza il tempo', seed: 'Seme riproducibile'
});
export const LAB_REGIME_DECISIONS = Object.freeze(['successione', 'referendum', 'costituzione', 'stretta', 'elezioni', 'protesta', 'golpe', 'transizione', 'riordino']);

export const labOf = state => state?.lab && typeof state.lab === 'object' ? state.lab : null;
export const isLab = state => Boolean(labOf(state)?.active);
export function enableLab(state, { seed = null, at = null } = {}) {
  const lab = labOf(state);
  return { ...state, lab: { v: LAB_VERSION, active: true, seed: String(seed ?? lab?.seed ?? 'lab').slice(0, 40), since: lab?.since ?? at, log: Array.isArray(lab?.log) ? lab.log.slice(-60) : [] } };
}
export const labLog = (state, text, at = null) => ({ ...state, lab: { ...labOf(state), log: [...(labOf(state)?.log ?? []).slice(-59), { at, text: String(text).slice(0, 160) }] } });

export function labResources(game, { politicalCapital, funds } = {}) {
  const next = { ...game, resources: { ...game.resources } };
  if (politicalCapital != null) next.resources.politicalCapital = clamp(politicalCapital, 0, 999);
  if (funds != null && next.finance && typeof next.finance === 'object') next.finance = { ...next.finance, cash: Math.max(0, Number(funds) || 0) };
  return next;
}
export function labSociety(society, { trust, satisfaction, unemployment, inflation, participation } = {}) {
  const next = { ...society, economy: { ...society.economy } };
  if (trust != null) next.trust = clamp(trust);
  if (satisfaction != null) next.satisfaction = clamp(satisfaction);
  if (participation != null) next.participation = clamp(participation);
  if (unemployment != null) next.economy.unemployment = clamp(unemployment, 0, 40);
  if (inflation != null) next.economy.inflation = clamp(inflation, -5, 60);
  return next;
}
export function labRegimeMeters(regime, meters = {}) {
  const next = { ...regime, meters: { ...regime.meters } };
  for (const [id, value] of Object.entries(meters)) if (id in next.meters && value !== '' && value != null) next.meters[id] = clamp(value);
  return next;
}
export function labRegimeDecision(regime, kind, week) {
  if (!LAB_REGIME_DECISIONS.includes(kind)) throw new Error('Decisione sconosciuta.');
  return { ...regime, week, pending: { kind, week } };
}
export function labCoup(regime, week, support = 55) {
  return { ...regime, week, coup: { stage: 'plotting', week, support: clamp(support), leader: regime.coup?.leader ?? 'Generale Marchetti' }, pending: { kind: 'golpe', week } };
}
