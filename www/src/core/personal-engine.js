// THE PERSONAL LIFE (optional): a politician is also a person. When the player turns it on, the career carries a family (partner, children), health, stress and friends. Stress rises with the pressure of the job
// and falls with rest; neglected family and exhausted health cost reputation and influence week after week; life events arrive (a birth, a relative who is ill, an anniversary, a health scare) and ask for a
// choice. Time for the family costs days of the week. It is OFF by default, can be switched on and off at any time, changes nothing while off, is saved with the career and never touches the real persons: it is
// all simulated. No multiplayer.
import { priceText } from './price.js?v=20261214-20';
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;

export const createPersonal = ({ week = 1, date = null, rand = Math.random } = {}) => ({
  version: 1, source: 'simulation', enabled: false, since: null,
  partner: { has: rand() < 0.7, bond: 70 }, children: rand() < 0.45 ? 1 + Math.floor(rand() * 2) : 0,
  health: 78, stress: 28, family: 68, friends: 55, pending: null, log: [], lastEvent: -99, week, date
});
export const normalizePersonal = value => value && typeof value === 'object' && 'health' in value ? value : null;
// the deeper life (version 2): friends with a name and a place in the world (one of them works in the press, one in business: they can help the career or put it at risk),
// the children growing (a school play, the first day), a chronic condition that comes from months of bad health and needs regular check-ups, and the burnout when the stress
// stays at the top for weeks. A save from before gets them the first time it is read.
const FRIEND_KINDS = Object.freeze([['giornalista', 'scrive per un quotidiano'], ['imprenditore', 'guida un’azienda della tua città'], ['scuola', 'amicizia dai tempi della scuola, fuori dalla politica']]);
const FRIEND_NAMES = ['Paolo', 'Giulia', 'Marco', 'Elena', 'Luca', 'Sara', 'Davide', 'Chiara', 'Andrea', 'Francesca'];
export function deepenPersonal(p, seed = null) {
  if (!p || p.version >= 2) return p;
  seed = seed ?? p.since ?? 'vita';
  let h = 7; for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const friendsList = FRIEND_KINDS.map(([kind, label], i) => ({ id: kind, name: FRIEND_NAMES[(h + i * 3) % FRIEND_NAMES.length], kind, label, bond: 55 + ((h >> (i * 3)) % 20) }));
  return { ...p, version: 2, friendsList, childrenAges: Array.from({ length: p.children ?? 0 }, (_, i) => 4 + ((h >>> i) % 12)), condition: null, lowHealthWeeks: 0, burnoutWeeks: 0 };
}

// The cost review: an evening, a phone call or a walk do not take a working day (free, once a week: the week has one evening like that); a real day off, a short holiday
// and a medical check take time or money. A free gesture still matters: it moves the personal meters, and the meters move the career.
export const PERSONAL_ACTIONS = Object.freeze([
  { id: 'telefonata', label: 'Una telefonata a casa', ap: 0, weekly: 1, text: 'Hai chiamato casa e ascoltato davvero.', apply: p => ({ ...p, family: p.family + 4, stress: p.stress - 2, partner: { ...p.partner, bond: p.partner.has ? clamp(p.partner.bond + 2) : p.partner.bond } }) },
  { id: 'passeggiata', label: 'Una passeggiata senza telefono', ap: 0, weekly: 1, text: 'Un’ora a piedi, senza telefono.', apply: p => ({ ...p, stress: p.stress - 4, health: p.health + 1 }) },
  { id: 'famiglia', label: 'Una serata con la famiglia', ap: 0, weekly: 1, text: 'Hai passato la serata con la famiglia.', apply: p => ({ ...p, family: p.family + 8, stress: p.stress - 4, partner: { ...p.partner, bond: p.partner.has ? clamp(p.partner.bond + 4) : p.partner.bond } }), needs: p => p.partner.has || p.children ? null : 'Non hai una famiglia stretta con cui passare la serata.' },
  { id: 'amici', label: 'Una cena con gli amici di sempre', ap: 0, weekly: 1, funds: 40, text: 'Hai rivisto gli amici di sempre.', apply: p => ({ ...p, friends: p.friends + 8, stress: p.stress - 4 }) },
  { id: 'riposo', label: 'Un giorno di riposo vero', ap: 1, text: 'Hai staccato per un giorno intero.', apply: p => ({ ...p, health: p.health + 8, stress: p.stress - 12 }) },
  { id: 'visita', label: 'Un controllo medico', ap: 0, funds: 60, pause: 4, text: 'Hai fatto un controllo medico.', apply: p => ({ ...p, health: p.health + 5, stress: p.stress - 2 }) },
  { id: 'figli', label: 'La recita a scuola dei figli', ap: 0, weekly: 1, pause: 6, text: 'Eri in prima fila alla recita: se lo ricorderanno.', apply: p => ({ ...p, family: p.family + 10, stress: p.stress - 3 }), needs: p => p.children ? null : 'Non hai figli.' },
  { id: 'amico-stampa', label: 'Un caffè con chi scrive per il giornale', ap: 0, weekly: 1, pause: 4, text: 'Un caffè fuori dai taccuini con chi scrive per il giornale.', apply: p => ({ ...p, friends: p.friends + 4, friendsList: (p.friendsList ?? []).map(f => f.kind === 'giornalista' ? { ...f, bond: clamp(f.bond + 8) } : f) }), career: { notoriety: 0.2 }, needs: p => (p.friendsList ?? []).some(f => f.kind === 'giornalista') ? null : 'Nessun amico nella stampa.' },
  { id: 'cura', label: 'Le cure per la pressione', ap: 0, funds: 80, pause: 4, text: 'Hai seguito le cure: i valori migliorano.', apply: p => ({ ...p, health: p.health + 6, condition: p.condition ? { ...p.condition, treated: (p.condition.treated ?? 0) + 1 } : null }), needs: p => p.condition ? null : 'Nessuna condizione da curare.' },
  { id: 'vacanza', label: 'Tre giorni di vacanza', ap: 2, funds: 400, pause: 8, text: 'Tre giorni lontano da tutto.', apply: p => ({ ...p, health: p.health + 6, stress: p.stress - 25, family: p.family + 8, partner: { ...p.partner, bond: p.partner.has ? clamp(p.partner.bond + 6) : p.partner.bond } }) }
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
  ,{ id: 'favore', when: p => (p.friendsList ?? []).some(f => f.kind === 'imprenditore' && f.bond >= 50), title: 'Un’amicizia d’affari chiede un favore', body: 'Chi guida un’azienda in città ti chiede una parola con un assessore per un appalto. Dice che è solo una presentazione: tu sai che non è mai solo una presentazione.', choices: [
    { id: 'aiuti', label: 'Fai la telefonata', apply: p => ({ ...p, friendsList: p.friendsList.map(f => f.kind === 'imprenditore' ? { ...f, bond: clamp(f.bond + 12), owed: true } : f), stress: p.stress + 3 }), career: { influence: 0.5, reputation: -0.6 } },
    { id: 'rifiuti', label: 'Dici di no', apply: p => ({ ...p, friendsList: p.friendsList.map(f => f.kind === 'imprenditore' ? { ...f, bond: clamp(f.bond - 18) } : f), friends: p.friends - 4 }), career: { reputation: 0.3 } }] },
  { id: 'soffiata', when: p => (p.friendsList ?? []).some(f => f.kind === 'giornalista' && f.bond >= 65), title: 'Una soffiata dal giornale', body: 'Chi scrive per il quotidiano ti avvisa: domani esce un pezzo sul tuo partito. Puoi prepararti, o chiedergli di aspettare.', choices: [
    { id: 'preparati', label: 'Ti prepari e rispondi per primo', apply: p => ({ ...p, stress: p.stress + 2 }), career: { reputation: 0.4, notoriety: 0.3 } },
    { id: 'blocca', label: 'Chiedi di non pubblicare', apply: p => ({ ...p, friendsList: p.friendsList.map(f => f.kind === 'giornalista' ? { ...f, bond: clamp(f.bond - 25) } : f), friends: p.friends - 6 }), career: { reputation: -0.3 } }] },
  { id: 'esaurimento', when: p => (p.burnoutWeeks ?? 0) >= 3, title: 'Sei allo stremo', body: 'Da settimane dormi poco e male; chi ti sta vicino te lo dice chiaramente. Il medico parla di esaurimento.', choices: [
    { id: 'fermati', label: 'Due settimane di stop', apply: p => ({ ...p, stress: p.stress - 35, health: p.health + 8, burnoutWeeks: 0, family: p.family + 6 }), career: { influence: -1, notoriety: -0.5 } },
    { id: 'stringi', label: 'Stringi i denti', apply: p => ({ ...p, health: p.health - 12, burnoutWeeks: 0 }), career: { reputation: -0.3 } }] }
]);
export const PERSONAL_EVENTS = EVENTS;

export function advancePersonal(state, { week, date, rand = Math.random, pressure = 0 } = {}) {
  if (!state?.enabled) return { personal: state, lines: [], fx: {}, event: null };
  const lines = []; const fx = {};
  let p = deepenPersonal({ ...state, partner: { ...state.partner } });
  // the job presses: the pressure of the week (0–100) raises stress; neglect lowers the family and the friends; a high stress eats health
  p.stress = clamp(p.stress + pressure / 40 - 0.6 + (p.family < 35 ? 0.4 : 0));
  p.family = clamp(p.family - 0.7); p.friends = clamp(p.friends - 0.4);
  if (p.stress > 70) p.health = clamp(p.health - 0.9); else if (p.stress < 40) p.health = clamp(p.health + 0.3);
  if (p.partner.has) p.partner.bond = clamp(p.partner.bond - (p.family < 40 ? 0.8 : 0.1));
  // months of bad health leave a chronic condition (it doubles the decline until it is treated); the stress at the top for weeks is a burnout (an event asks for a choice)
  p.lowHealthWeeks = p.health <= 45 ? (p.lowHealthWeeks ?? 0) + 1 : 0;
  if (!p.condition && p.lowHealthWeeks >= 8) { p.condition = { id: 'ipertensione', label: 'Pressione alta', since: week, treated: 0 }; lines.push('Il medico ti diagnostica la pressione alta: serviranno cure regolari.'); }
  if (p.condition && (p.condition.treated ?? 0) < 3) p.health = clamp(p.health - 0.5);
  if (p.condition && (p.condition.treated ?? 0) >= 3 && p.health >= 70) { p.condition = null; lines.push('Le cure hanno funzionato: la pressione è tornata a posto.'); }
  p.burnoutWeeks = p.stress >= 85 ? (p.burnoutWeeks ?? 0) + 1 : 0;
  // the friends drift away when neglected; the children grow a year every 52 weeks
  p.friendsList = (p.friendsList ?? []).map(f => ({ ...f, bond: clamp(f.bond - 0.25) }));
  if (week % 52 === 0) p.childrenAges = (p.childrenAges ?? []).map(age => age + 1);
  if ((p.childrenAges ?? []).some(age => age < 0)) p.childrenAges = p.childrenAges.map(age => Math.abs(age));
  if ((p.childrenAges ?? []).length < (p.children ?? 0)) p.childrenAges = [...(p.childrenAges ?? []), 0];
  // the favour done to the businessman can come back as a scandal
  if ((p.friendsList ?? []).some(f => f.owed) && rand() < 0.02) { p.friendsList = p.friendsList.map(f => ({ ...f, owed: false })); fx.reputation = (fx.reputation ?? 0) - 2; fx.notoriety = 0.5; lines.push('Esce sui giornali la telefonata fatta per l’amicizia d’affari: la tua reputazione ne soffre.'); }
  // what the personal life does to the career: weekly, small
  if (p.stress >= 75 || p.health <= 40) { fx.reputation = -0.15; fx.influence = -0.2; }
  if (p.family >= 80 && p.stress <= 40) fx.reputation = (fx.reputation ?? 0) + 0.1;
  if (p.partner.has && p.partner.bond <= 15) { p.partner = { has: false, bond: 0 }; lines.push('La tua relazione è finita: il lavoro ha lasciato troppo poco spazio.'); p.family = clamp(p.family - 14); }
  // an event, at most one at a time, not too often
  let event = null;
  if (!p.pending && ((p.burnoutWeeks ?? 0) >= 3 || (week - (p.lastEvent ?? -99) >= 12 && rand() < 0.18))) {
    const pool = EVENTS.filter(item => item.when(p));
    const urgent = pool.find(item => item.id === 'esaurimento');
    if (urgent) { p.pending = { id: urgent.id, week }; p.lastEvent = week; event = urgent; lines.push('Vita personale: sei allo stremo.'); }
    else if (pool.length) { const pick = pool[Math.floor(rand() * pool.length)]; event = pick; p.pending = { id: pick.id, week }; p.lastEvent = week; lines.push(`Vita personale: ${pick.title.toLowerCase()}.`); }
  }
  return { personal: { ...p, week, date }, lines: lines.slice(0, 2), fx, event };
}

// when an action can be done again: `weekly` (once per week), `pause` (weeks between two); the uses live in state.uses (id → week of the last one)
const waitOf = (state, action, week) => { const last = state?.uses?.[action.id]; if (last == null || week == null) return 0; if (action.weekly && last === week) return 1; return action.pause ? Math.max(0, action.pause - (week - last)) : 0; };
export function personalActions(state, { ap = 0, funds = Infinity, week = state?.week ?? null } = {}) {
  state = deepenPersonal(state);
  return PERSONAL_ACTIONS.map(action => {
    const price = { ap: action.ap ?? 0, funds: action.funds ?? 0, capital: 0 };
    const wait = waitOf(state, action, week);
    const reason = !state?.enabled ? 'La vita personale è spenta.' : wait > 0 ? (action.weekly && wait === 1 && !action.pause ? 'Già fatto questa settimana.' : `Di nuovo possibile tra ${wait} ${wait === 1 ? 'settimana' : 'settimane'}.`) : ap < price.ap ? 'Non hai giorni a sufficienza.' : funds < price.funds ? 'Fondi personali insufficienti.' : action.needs?.(state) ?? null;
    return { id: action.id, label: action.label, ap: price.ap, price, priceText: priceText(price), available: !reason, reason };
  });
}
export function doPersonal(state, actionId, { week, date, ap = 0, funds = Infinity } = {}) {
  const action = PERSONAL_ACTIONS.find(item => item.id === actionId);
  if (!action) throw new Error('Azione sconosciuta.');
  const view = personalActions(state, { ap, funds, week }).find(item => item.id === actionId);
  if (!view.available) throw new Error(view.reason);
  const next = action.apply(deepenPersonal(state));
  const p = { ...next, health: clamp(next.health), stress: clamp(next.stress), family: clamp(next.family), friends: clamp(next.friends), uses: { ...(state.uses ?? {}), [action.id]: week }, log: [{ week, date, text: action.text }, ...(state.log ?? [])].slice(0, 12) };
  return { personal: p, ap: view.price.ap, price: view.price, line: action.text, career: action.career ?? {} };
}
export function decidePersonal(state, choiceId, { week, date } = {}) {
  const event = EVENTS.find(item => item.id === state?.pending?.id);
  const choice = event?.choices.find(item => item.id === choiceId);
  if (!event || !choice) throw new Error('Nessuna scelta di vita personale in attesa.');
  const next = choice.apply(deepenPersonal(state));
  return { personal: { ...next, health: clamp(next.health), stress: clamp(next.stress), family: clamp(next.family), friends: clamp(next.friends), pending: null, log: [{ week, date, text: `${event.title}: ${choice.label.toLowerCase()}.` }, ...(state.log ?? [])].slice(0, 12) }, career: choice.career ?? {}, funds: choice.funds ?? 0, line: `${event.title}: ${choice.label}.` };
}
export function personalView(state, { ap = 0, funds = Infinity, week = state?.week ?? null } = {}) {
  if (!state) return null;
  state = deepenPersonal(state);
  const event = EVENTS.find(item => item.id === state.pending?.id);
  return {
    enabled: state.enabled, partner: state.partner, children: state.children, meters: [['health', 'Salute', round1(state.health), 'high'], ['stress', 'Stress', round1(state.stress), 'low'], ['family', 'Famiglia', round1(state.family), 'high'], ['friends', 'Amici', round1(state.friends), 'high']].map(([id, label, value, good]) => ({ id, label, value: Math.round(value), good })),
    pending: event ? { id: event.id, title: event.title, body: event.body, choices: event.choices.map(item => ({ id: item.id, label: item.label })) } : null,
    friendsList: (state.friendsList ?? []).map(f => ({ name: f.name, label: f.label, bond: Math.round(f.bond) })), childrenAges: (state.childrenAges ?? []).map(age => Math.abs(age)), condition: state.condition ?? null, burnout: (state.burnoutWeeks ?? 0) > 0,
    actions: personalActions(state, { ap, funds, week }), log: (state.log ?? []).slice(0, 5)
  };
}
