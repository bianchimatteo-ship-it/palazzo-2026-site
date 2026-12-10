// THE PERSONAL LIFE (optional): a politician is also a person. When the player turns it on, the career carries a family (partner, children), health, stress and friends. Stress rises with the pressure of the job
// and falls with rest; neglected family and exhausted health cost reputation and influence week after week; life events arrive (a birth, a relative who is ill, an anniversary, a health scare) and ask for a
// choice. Time for the family costs days of the week. It is OFF by default, can be switched on and off at any time, changes nothing while off, is saved with the career and never touches the real persons: it is
// all simulated. No multiplayer.
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;

export const createPersonal = ({ week = 1, date = null, rand = Math.random } = {}) => ({
  version: 1, source: 'simulation', enabled: false, since: null,
  partner: { has: rand() < 0.7, bond: 70 }, children: rand() < 0.45 ? 1 + Math.floor(rand() * 2) : 0,
  health: 78, stress: 28, family: 68, friends: 55, pending: null, log: [], lastEvent: -99, week, date
});
export const normalizePersonal = value => value && typeof value === 'object' && 'health' in value ? value : null;

export const PERSONAL_ACTIONS = Object.freeze([
  { id: 'famiglia', label: 'Una serata con la famiglia', ap: 1, text: 'Hai passato la serata con la famiglia.', apply: p => ({ ...p, family: p.family + 11, stress: p.stress - 6, partner: { ...p.partner, bond: p.partner.has ? clamp(p.partner.bond + 5) : p.partner.bond } }), needs: p => p.partner.has || p.children ? null : 'Non hai una famiglia stretta con cui passare la serata.' },
  { id: 'riposo', label: 'Un giorno di riposo vero', ap: 1, text: 'Hai staccato per un giorno intero.', apply: p => ({ ...p, health: p.health + 8, stress: p.stress - 12 }) },
  { id: 'amici', label: 'Una cena con gli amici di sempre', ap: 1, text: 'Hai rivisto gli amici di sempre.', apply: p => ({ ...p, friends: p.friends + 10, stress: p.stress - 5 }) },
  { id: 'visita', label: 'Un controllo medico', ap: 1, text: 'Hai fatto un controllo medico.', apply: p => ({ ...p, health: p.health + 5, stress: p.stress - 2 }) }
]);

// the life events: each asks for a choice; `effects` move the personal meters and, small, the career
const EVENTS = Object.freeze([
  { id: 'nascita', when: p => p.partner.has && p.children < 3, title: 'Arriva un figlio', body: 'In casa si aspetta un bambino: i mesi che vengono saranno bellissimi e faticosi.', choices: [
    { id: 'presente', label: 'Resti vicino alla famiglia', apply: p => ({ ...p, children: p.children + 1, family: p.family + 10, stress: p.stress + 4 }), career: { reputation: 0.2, influence: -0.3 } },
    { id: 'lavoro', label: 'Il lavoro non si ferma', apply: p => ({ ...p, children: p.children + 1, family: p.family - 6, stress: p.stress + 10 }), career: { influence: 0.4 } }] },
  { id: 'parente-malato', when: p => p.family > 0, title: 'Un parente sta male', body: 'Una persona cara ha bisogno di te: gli impegni non aspettano, ma neppure lei.', choices: [
    { id: 'assisti', label: 'Te ne occupi tu', apply: p => ({ ...p, family: p.family + 8, stress: p.stress + 8, health: p.health - 3 }), career: { influence: -0.4, popularity: -0.2 } },
    { id: 'aiuto', label: 'Paghi un’assistenza', apply: p => ({ ...p, family: p.family + 3, stress: p.stress + 3 }), career: {}, funds: -1500 },
    { id: 'rinvia', label: 'Rimandi', apply: p => ({ ...p, family: p.family - 10, stress: p.stress + 6 }), career: {} }] },
  { id: 'malore', when: p => p.stress >= 60 || p.health <= 50, title: 'Un malore ti ferma', body: 'Il corpo presenta il conto: stanchezza, pressione alta, il medico dice basta con i ritmi di queste settimane.', choices: [
    { id: 'curi', label: 'Ti fermi e ti curi', apply: p => ({ ...p, health: p.health + 14, stress: p.stress - 18 }), career: { influence: -0.8, notoriety: -0.3 } },
    { id: 'avanti', label: 'Vai avanti lo stesso', apply: p => ({ ...p, health: p.health - 10, stress: p.stress + 6 }), career: { reputation: 0.2 } }] },
  { id: 'anniversario', when: p => p.partner.has, title: 'L’anniversario', body: 'Cade in una settimana piena di riunioni: la persona che ti sta accanto se lo ricorda bene.', choices: [
    { id: 'festeggi', label: 'Ti ritagli la serata', apply: p => ({ ...p, partner: { ...p.partner, bond: clamp(p.partner.bond + 8) }, family: p.family + 6, stress: p.stress - 4 }), career: {} },
    { id: 'dimentichi', label: 'Lo lasci passare', apply: p => ({ ...p, partner: { ...p.partner, bond: clamp(p.partner.bond - 12) }, family: p.family - 6 }), career: { reputation: 0.1 } }] },
  { id: 'amico-vecchio', when: p => p.friends < 70, title: 'Un vecchio amico ti cerca', body: 'Non vi sentivate da mesi: ha bisogno di parlare, e anche tu forse.', choices: [
    { id: 'incontri', label: 'Ti vedi con lui', apply: p => ({ ...p, friends: p.friends + 12, stress: p.stress - 4 }), career: {} },
    { id: 'rimandi', label: 'Gli scrivi più avanti', apply: p => ({ ...p, friends: p.friends - 5 }), career: {} }] }
]);
export const PERSONAL_EVENTS = EVENTS;

export function advancePersonal(state, { week, date, rand = Math.random, pressure = 0 } = {}) {
  if (!state?.enabled) return { personal: state, lines: [], fx: {}, event: null };
  const lines = []; const fx = {};
  let p = { ...state, partner: { ...state.partner } };
  // the job presses: the pressure of the week (0–100) raises stress; neglect lowers the family and the friends; a high stress eats health
  p.stress = clamp(p.stress + pressure / 40 - 0.6 + (p.family < 35 ? 0.4 : 0));
  p.family = clamp(p.family - 0.7); p.friends = clamp(p.friends - 0.4);
  if (p.stress > 70) p.health = clamp(p.health - 0.9); else if (p.stress < 40) p.health = clamp(p.health + 0.3);
  if (p.partner.has) p.partner.bond = clamp(p.partner.bond - (p.family < 40 ? 0.8 : 0.1));
  // what the personal life does to the career: weekly, small
  if (p.stress >= 75 || p.health <= 40) { fx.reputation = -0.15; fx.influence = -0.2; }
  if (p.family >= 80 && p.stress <= 40) fx.reputation = (fx.reputation ?? 0) + 0.1;
  if (p.partner.has && p.partner.bond <= 15) { p.partner = { has: false, bond: 0 }; lines.push('La tua relazione è finita: il lavoro ha lasciato troppo poco spazio.'); p.family = clamp(p.family - 14); }
  // an event, at most one at a time, not too often
  let event = null;
  if (!p.pending && week - (p.lastEvent ?? -99) >= 12 && rand() < 0.18) {
    const pool = EVENTS.filter(item => item.when(p));
    if (pool.length) { const pick = pool[Math.floor(rand() * pool.length)]; event = pick; p.pending = { id: pick.id, week }; p.lastEvent = week; lines.push(`Vita personale: ${pick.title.toLowerCase()}.`); }
  }
  return { personal: { ...p, week, date }, lines: lines.slice(0, 2), fx, event };
}

export function personalActions(state, { ap = 0 } = {}) {
  return PERSONAL_ACTIONS.map(action => { const reason = !state?.enabled ? 'La vita personale è spenta.' : ap < action.ap ? 'Non hai giorni a sufficienza.' : action.needs?.(state) ?? null; return { id: action.id, label: action.label, ap: action.ap, available: !reason, reason }; });
}
export function doPersonal(state, actionId, { week, date, ap = 0 } = {}) {
  const action = PERSONAL_ACTIONS.find(item => item.id === actionId);
  if (!action) throw new Error('Azione sconosciuta.');
  const view = personalActions(state, { ap }).find(item => item.id === actionId);
  if (!view.available) throw new Error(view.reason);
  const next = action.apply(state);
  const p = { ...next, health: clamp(next.health), stress: clamp(next.stress), family: clamp(next.family), friends: clamp(next.friends), log: [{ week, date, text: action.text }, ...(state.log ?? [])].slice(0, 12) };
  return { personal: p, ap: action.ap, line: action.text };
}
export function decidePersonal(state, choiceId, { week, date } = {}) {
  const event = EVENTS.find(item => item.id === state?.pending?.id);
  const choice = event?.choices.find(item => item.id === choiceId);
  if (!event || !choice) throw new Error('Nessuna scelta di vita personale in attesa.');
  const next = choice.apply(state);
  return { personal: { ...next, health: clamp(next.health), stress: clamp(next.stress), family: clamp(next.family), friends: clamp(next.friends), pending: null, log: [{ week, date, text: `${event.title}: ${choice.label.toLowerCase()}.` }, ...(state.log ?? [])].slice(0, 12) }, career: choice.career ?? {}, funds: choice.funds ?? 0, line: `${event.title}: ${choice.label}.` };
}
export function personalView(state, { ap = 0 } = {}) {
  if (!state) return null;
  const event = EVENTS.find(item => item.id === state.pending?.id);
  return {
    enabled: state.enabled, partner: state.partner, children: state.children, meters: [['health', 'Salute', round1(state.health), 'high'], ['stress', 'Stress', round1(state.stress), 'low'], ['family', 'Famiglia', round1(state.family), 'high'], ['friends', 'Amici', round1(state.friends), 'high']].map(([id, label, value, good]) => ({ id, label, value: Math.round(value), good })),
    pending: event ? { id: event.id, title: event.title, body: event.body, choices: event.choices.map(item => ({ id: item.id, label: item.label })) } : null,
    actions: personalActions(state, { ap }), log: (state.log ?? []).slice(0, 5)
  };
}
