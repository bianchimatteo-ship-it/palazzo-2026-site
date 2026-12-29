// FROM THE REPUBLIC TO SOMETHING ELSE: how a career of the Classica family becomes one of the two special modes.
//   · Monarchia — a project built week by week (a monarchist circle, the notables, the commands, the country), then the proclamation: absolute monarchy, constitutional monarchy (asks less) or failure;
//   · Crisi di regime — the crisis opens: from that week the institutions are under strain and the engine of the regimes takes over (regime-engine.js, regime-special.js).
// Plain data and pure functions; the store charges the price, applies the outcome and turns the career into the new one.
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(value * 10) / 10));
export const RISE_VERSION = 1;
export const RISE_LOCK_WEEKS = 16;
export const RISE_PARTS = Object.freeze({ movimento: 'Movimento monarchico', notabili: 'Notabili e grandi famiglie', comandi: 'Comandi militari', paese: 'Consenso nel Paese' });
export const RISE_THRESHOLDS = Object.freeze({
  assoluta: Object.freeze({ movimento: 55, notabili: 45, comandi: 45, paese: 40 }),
  costituzionale: Object.freeze({ movimento: 40, notabili: 30, comandi: 15, paese: 50 })
});
const move = (id, label, detail, price, gains, extra = {}) => Object.freeze({ id, label, detail, price: Object.freeze(price), gains: Object.freeze(gains), cooldown: 1, ...extra });
export const RISE_MOVES = Object.freeze([
  move('circolo', 'Raduna il movimento monarchico', 'Circoli, giornali e simboli: la nostalgia diventa un’organizzazione.', { capital: 3, ap: 1 }, { movimento: 12 }),
  move('notabili', 'Conquista i notabili', 'Cene, fondazioni e promesse alle famiglie che contano.', { funds: 400, ap: 1 }, { notabili: 12 }),
  move('comandi', 'Sonda i comandi militari', 'Senza le caserme nessuna Corona regge. Se la cosa trapela, il prezzo è alto.', { capital: 4, ap: 1 }, { comandi: 13 }, { risk: 0.18 }),
  move('campagna', 'Campagna nel Paese', 'Piazze e televisioni: un Re come garante sopra le parti.', { funds: 600, ap: 2 }, { paese: 11, movimento: 3 }, { risk: 0.08 })
]);
export const createRise = ({ week = 0, date = null } = {}) => ({ v: RISE_VERSION, kind: 'monarchia', since: week, sinceDate: date, parts: { movimento: 5, notabili: 5, comandi: 0, paese: 10 }, acts: {}, attempts: 0, lockedUntil: 0, log: [] });
const note = (rise, date, text) => ({ ...rise, log: [{ date, text }, ...rise.log].slice(0, 30) });
export const riseReady = (rise, form) => Object.entries(RISE_THRESHOLDS[form]).every(([key, value]) => rise.parts[key] >= value);
export function riseChance(rise, form, reputation = 50) {
  const need = RISE_THRESHOLDS[form], margin = Object.entries(need).reduce((sum, [key, value]) => sum + (rise.parts[key] - value), 0) / 4;
  return Math.round(clamp((form === 'assoluta' ? 55 : 66) + margin * 1.1 + (reputation - 50) * 0.3, 10, 92));
}
// What the page shows: the four parts with what each form asks, the moves and the two proclamations, each with the reason when it cannot be made.
export function riseView(rise, { week = 0, capital = 0, ap = 0, funds = 0, reputation = 50 } = {}) {
  if (!rise) return null;
  const locked = rise.lockedUntil > week ? `La Corona deve aspettare ancora ${rise.lockedUntil - week} settimane.` : null;
  const priceProblem = price => (price.capital ?? 0) > capital ? 'Capitale politico insufficiente.' : (price.ap ?? 0) > ap ? 'Giornate della settimana esaurite.' : (price.funds ?? 0) > funds ? 'Fondi insufficienti.' : null;
  const moves = RISE_MOVES.map(item => {
    const wait = rise.acts[item.id] == null ? 0 : Math.max(0, item.cooldown - (week - rise.acts[item.id]));
    const reason = locked ?? (wait ? 'Di nuovo disponibile la prossima settimana.' : priceProblem(item.price));
    return { id: item.id, label: item.label, detail: item.detail, price: item.price, reason, available: !reason };
  });
  const proclaim = ['assoluta', 'costituzionale'].map(form => {
    const reason = locked ?? (!riseReady(rise, form) ? 'Gli appoggi non bastano ancora.' : priceProblem({ capital: 10, ap: 2 }));
    return { id: `proclama-${form}`, form, label: form === 'assoluta' ? 'Proclama la monarchia assoluta' : 'Proclama la monarchia costituzionale', detail: form === 'assoluta' ? 'Le Camere sono sciolte, i partiti e le elezioni finiscono: il potere è della Corona, ed è tuo.' : 'Un compromesso: la Corona regna, Parlamento e Governo restano.', price: { capital: 10, ap: 2 }, chance: riseReady(rise, form) ? riseChance(rise, form, reputation) : null, reason, available: !reason };
  });
  return { parts: Object.entries(RISE_PARTS).map(([id, label]) => ({ id, label, value: Math.round(rise.parts[id]), absolute: RISE_THRESHOLDS.assoluta[id], constitutional: RISE_THRESHOLDS.costituzionale[id] })), moves, proclaim, attempts: rise.attempts, log: rise.log };
}
// One move. Returns { rise, price, line, proclaimed: 'assoluta' | 'costituzionale' | null, reputation }.
export function actRise(rise, id, { week = 0, date = null, rand = Math.random, capital = 0, ap = 0, funds = 0, reputation = 50 } = {}) {
  const view = riseView(rise, { week, capital, ap, funds, reputation });
  const proclaim = view.proclaim.find(item => item.id === id), item = proclaim ?? view.moves.find(entry => entry.id === id);
  if (!item) throw new Error('Mossa non disponibile.');
  if (!item.available) throw new Error(item.reason);
  if (proclaim) {
    const success = rand() * 100 < riseChance(rise, proclaim.form, reputation);
    if (success) { const line = proclaim.form === 'assoluta' ? 'La monarchia assoluta è proclamata: la Corona è tua.' : 'La monarchia costituzionale è proclamata: la Corona è tua.'; return { rise: note(rise, date, line), price: proclaim.price, line, proclaimed: proclaim.form, reputation: 0 }; }
    const line = 'La proclamazione fallisce: il movimento si disperde e il Paese non dimentica.';
    return { rise: note({ ...rise, attempts: rise.attempts + 1, lockedUntil: week + RISE_LOCK_WEEKS, parts: Object.fromEntries(Object.entries(rise.parts).map(([key, value]) => [key, clamp(value * 0.5)])) }, date, line), price: proclaim.price, line, proclaimed: null, reputation: -8 };
  }
  const spec = RISE_MOVES.find(entry => entry.id === id), leaked = spec.risk && rand() < spec.risk;
  const parts = { ...rise.parts };
  if (leaked) for (const key of Object.keys(parts)) parts[key] = clamp(parts[key] - 6);
  else for (const [key, value] of Object.entries(spec.gains)) parts[key] = clamp(parts[key] + value);
  const line = leaked ? 'La manovra trapela: i giornali parlano di trame, il progetto perde terreno.' : `${spec.label}: il progetto avanza.`;
  return { rise: note({ ...rise, parts, acts: { ...rise.acts, [id]: week } }, date, line), price: spec.price, line, proclaimed: null, reputation: leaked ? -3 : 0 };
}
// One week without care: what is built wears out a little, and now and then the republicans answer.
export function advanceRise(rise, { date = null, rand = Math.random } = {}) {
  const parts = Object.fromEntries(Object.entries(rise.parts).map(([key, value]) => [key, clamp(value - 0.8)]));
  if (rise.parts.movimento > 25 && rand() < 0.08) { const line = 'Il fronte repubblicano scende in piazza contro il progetto monarchico.'; parts.paese = clamp(parts.paese - 6); return { rise: note({ ...rise, parts }, date, line), lines: [line] }; }
  return { rise: { ...rise, parts }, lines: [] };
}
