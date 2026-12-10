// THE PEOPLE OF THE CAREER: a roster of simulated politicians that persists for the whole game. Each one has a name, a role towards the player (colleague, rival, mentor, ally, party leader), an AMBITION
// he works towards week after week, a bond with the player, a grievance, and a MEMORY of what the player did to him (a favour, a refusal, a betrayal): what he remembers decides what he does. They get
// promoted, change side, retire and are replaced; the player can listen to, back, ask a favour of, hold back or confront each of them (political capital, a pause of weeks). The same people compose the lists of
// the party for an election (composeList). Everything here is simulated: real politicians stay read-only data; these are the invented people of the game. No multiplayer.
import { identityOf } from './identity.js?v=20261207-2';

export const ROLES = Object.freeze({
  collega: 'Collega', rivale: 'Rivale', mentore: 'Mentore', alleato: 'Alleato', dirigente: 'Dirigente di partito'
});
export const AMBITIONS = Object.freeze({
  seggio: { label: 'Un seggio in Parlamento', post: 'deputato' },
  ministero: { label: 'Un ministero', post: 'ministro' },
  segreteria: { label: 'La guida del partito', post: 'segretario' },
  sindaco: { label: 'La carica di sindaco', post: 'sindaco' },
  regione: { label: 'Un posto in Regione', post: 'consigliere regionale' },
  europa: { label: 'Il Parlamento europeo', post: 'eurodeputato' },
  restare: { label: 'Restare dove è', post: null }
});
// the election an ambition can be used for (the list composition reads it)
export const AMBITION_FOR_ELECTION = Object.freeze({ politiche: ['seggio', 'ministero'], europee: ['europa'], regionali: ['regione'], comunali: ['sindaco'], provinciali: ['regione'] });
const AMBITION_IDS = Object.keys(AMBITIONS);
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;
const ROSTER = 12;

const ACTIONS = Object.freeze([
  { id: 'ascolta', label: 'Ascoltalo', cost: 0, pause: 2, text: 'Lo hai ascoltato con attenzione.', apply: p => ({ ...p, bond: p.bond + 4, grievance: p.grievance - 4 }), fx: {} },
  { id: 'sostieni', label: 'Sostieni la sua ambizione', cost: 1, pause: 4, text: 'Hai sostenuto la sua ambizione.', apply: p => ({ ...p, bond: p.bond + 9, progress: p.progress + 7, grievance: p.grievance - 6 }), fx: { reputation: 0.2 } },
  { id: 'favore', label: 'Chiedigli un favore', cost: 0, pause: 6, needs: p => p.bond >= 55 ? null : 'Il legame non è abbastanza solido per chiedere un favore.', text: 'Ti ha fatto un favore.', apply: p => ({ ...p, bond: p.bond - 6 }), fx: { capital: 1, influence: 0.3 } },
  { id: 'frena', label: 'Frena la sua ascesa', cost: 1, pause: 5, text: 'Hai frenato la sua ascesa.', apply: p => ({ ...p, bond: p.bond - 9, progress: p.progress - 12, grievance: p.grievance + 12 }), fx: { influence: 0.4 } },
  { id: 'confronto', label: 'Confrontati con lui', cost: 0, pause: 4, needs: p => p.grievance >= 30 ? null : 'Non c’è un contrasto da chiarire.', text: 'Vi siete confrontati a viso aperto.', apply: p => ({ ...p, grievance: p.grievance - 14, bond: p.bond + 3 }), fx: { reputation: 0.2 } }
]);
export const PERSON_ACTIONS = ACTIONS;

const TEXT = { remember: 'Ricorda', favour: 'ti deve un favore', promoted: 'ottiene', turned: 'passa all’opposizione interna', retired: 'lascia la politica', arrived: 'entra in scena' };

function makePerson(seed, index, { week, rand, region }) {
  const identity = identityOf(`${seed}|persona|${index}`, { region });
  const roles = ['collega', 'collega', 'rivale', 'rivale', 'mentore', 'alleato', 'alleato', 'dirigente'];
  const role = roles[index % roles.length];
  const ambition = role === 'mentore' ? 'restare' : AMBITION_IDS[Math.floor(rand() * (AMBITION_IDS.length - 1))];
  return {
    id: `persona-${seed}-${index}`, name: identity.displayName, gender: identity.gender ?? null, role, ambition, age: 34 + Math.floor(rand() * 34), post: role === 'dirigente' ? 'dirigente del partito' : role === 'mentore' ? 'senatore di lungo corso' : 'esponente locale del partito',
    bond: role === 'alleato' ? 62 : role === 'mentore' ? 70 : role === 'rivale' ? 34 : 50, grievance: role === 'rivale' ? 28 : 6, progress: Math.floor(rand() * 40), popularity: 25 + Math.floor(rand() * 50),
    status: 'attivo', since: week, memory: [], lastActed: {}, source: 'simulation'
  };
}
export function createPeople({ seed = 'carriera', week = 1, date = null, rand = Math.random, region = null } = {}) {
  const people = [];
  for (let index = 0; index < ROSTER; index++) people.push(makePerson(seed, index, { week, rand, region }));
  return { version: 1, source: 'simulation', seed, nextIndex: ROSTER, people, log: [], week };
}
export const normalizePeople = value => value && Array.isArray(value.people) ? value : null;

const remember = (person, week, date, text, tone, weight = 1) => ({ ...person, memory: [{ week, date, text, tone, weight }, ...person.memory].slice(0, 10) });

// A week in the life of the people: the ambition advances (faster with the player's support, slower with grievance), a person who has been wronged turns against the player, the ones who reach their goal
// get the post, the old retire and are replaced by someone new. Returns the new roster, the lines for the chronicle and the small effects on the player.
export function advancePeople(state, { week, date, rand = Math.random, region = null } = {}) {
  if (!state) return { people: state, lines: [], fx: {} };
  const lines = []; const fx = { support: 0, reputation: 0 };
  let nextIndex = state.nextIndex ?? state.people.length;
  const people = state.people.map(person => {
    if (person.status !== 'attivo') return person;
    let next = { ...person };
    // the bond and the grievance drift back to the ordinary when nothing happens
    next.bond = clamp(next.bond + (50 - next.bond) * 0.01);
    next.grievance = clamp(next.grievance - 0.4);
    const pace = (0.35 + rand() * 0.9) * (AMBITIONS[next.ambition]?.post ? 1 : 0.2) * (1 + (next.popularity - 50) / 200) * (1 - next.grievance / 250);
    next.progress = clamp(next.progress + pace);
    next.age = round1(next.age + 1 / 52);
    // the goal: a promotion, in words, with a memory of who helped
    if (next.progress >= 100 && AMBITIONS[next.ambition]?.post) {
      const helped = next.memory.filter(item => item.tone === 'good').length - next.memory.filter(item => item.tone === 'bad').length;
      lines.push(`${next.name} ${TEXT.promoted} ${AMBITIONS[next.ambition].label.charAt(0).toLowerCase()}${AMBITIONS[next.ambition].label.slice(1)}${helped > 0 ? ' (con il tuo aiuto)' : ''}.`);
      next = remember({ ...next, post: AMBITIONS[next.ambition].post, progress: 0, popularity: clamp(next.popularity + 8), ambition: AMBITION_IDS[Math.floor(rand() * (AMBITION_IDS.length - 1))] }, week, date, `Ha ottenuto ${AMBITIONS[next.ambition].label.charAt(0).toLowerCase()}${AMBITIONS[next.ambition].label.slice(1)}.`, 'neutral');
      if (helped > 0) next.bond = clamp(next.bond + 6);
    }
    // a person who has been wronged for long turns against the player
    if (next.grievance >= 70 && next.bond <= 30 && next.role !== 'rivale') { lines.push(`${next.name} ${TEXT.turned}.`); next = remember({ ...next, role: 'rivale' }, week, date, 'È passato all’opposizione interna.', 'bad'); }
    // old and tired: leaves
    if (next.age >= 72 || (next.role === 'mentore' && rand() < 0.002)) { lines.push(`${next.name} ${TEXT.retired}.`); return { ...next, status: 'ritirato', retiredWeek: week }; }
    // their weight on the player: allies and mentors help a little, rivals with a grievance hurt a little
    if (next.role === 'alleato' || next.role === 'mentore') fx.support += next.bond >= 60 ? 0.02 : 0; else if (next.role === 'rivale' && next.grievance >= 50) fx.reputation -= 0.01;
    return next;
  });
  // a person who left is replaced: the roster keeps its size and the game has new faces
  const active = people.filter(item => item.status === 'attivo').length;
  const out = [...people];
  for (let count = active; count < ROSTER; count++) { const person = makePerson(state.seed, nextIndex++, { week, rand, region }); out.push(person); lines.push(`${person.name} ${TEXT.arrived} nel partito.`); }
  return { people: { ...state, people: out.slice(-40), nextIndex, week, log: [...lines.map(text => ({ week, date, text })), ...(state.log ?? [])].slice(0, 30) }, lines: lines.slice(0, 2), fx };
}

export function personActions(person, week) {
  return ACTIONS.map(action => {
    const last = person.lastActed?.[action.id];
    const wait = last !== undefined ? Math.max(0, last + action.pause - week) : 0;
    const reason = person.status !== 'attivo' ? 'Ha lasciato la politica.' : wait > 0 ? `Di nuovo possibile tra ${wait} settimane.` : action.needs?.(person) ?? null;
    return { id: action.id, label: action.label, cost: action.cost, available: !reason, reason };
  });
}
// The player acts on a person: the cost is political capital, there is a pause, the person remembers.
export function actOnPerson(state, personId, actionId, { week, date, capital = 0 } = {}) {
  const person = state?.people?.find(item => item.id === personId);
  const action = ACTIONS.find(item => item.id === actionId);
  if (!person || !action) throw new Error('Persona o azione sconosciuta.');
  const view = personActions(person, week).find(item => item.id === actionId);
  if (!view.available) throw new Error(view.reason);
  if (capital < action.cost) throw new Error('Capitale politico insufficiente.');
  const changed = action.apply(person);
  const tone = ['sostieni', 'ascolta', 'confronto'].includes(action.id) ? 'good' : action.id === 'frena' ? 'bad' : 'neutral';
  const next = remember({ ...changed, bond: clamp(changed.bond), grievance: clamp(changed.grievance), progress: clamp(changed.progress), lastActed: { ...person.lastActed, [action.id]: week } }, week, date, action.text, tone);
  const line = `${person.name}: ${action.text}`;
  return { state: { ...state, people: state.people.map(item => item.id === personId ? next : item), log: [{ week, date, text: line }, ...(state.log ?? [])].slice(0, 30) }, cost: action.cost, fx: action.fx, line, person: next };
}

export function peopleView(state, { week = 0 } = {}) {
  if (!state) return null;
  const rows = state.people.filter(item => item.status === 'attivo').map(person => ({
    id: person.id, name: person.name, role: person.role, roleLabel: ROLES[person.role] ?? person.role, post: person.post, age: Math.floor(person.age), ambition: AMBITIONS[person.ambition]?.label ?? '', progress: Math.round(person.progress),
    bond: Math.round(person.bond), grievance: Math.round(person.grievance), popularity: Math.round(person.popularity), memory: person.memory.slice(0, 3), actions: personActions(person, week)
  })).sort((a, b) => (b.bond + b.grievance) - (a.bond + a.grievance));
  return { people: rows, retired: state.people.filter(item => item.status === 'ritirato').slice(-4).map(item => ({ id: item.id, name: item.name, post: item.post })), log: (state.log ?? []).slice(0, 6) };
}

// ---------- the lists of the party ----------
// The party composes the list of an election from the people it has: ambitions that fit the election, the bond with the leadership, popularity, the progress towards the goal and the player's own weight
// (support in the party and rank). The result is ordered, with the reason for each place; the player's place is what the party would give him. The secretary can then move a name (costs capital).
export function composeList({ people, election, party, size = 8, seed = 'lista', playerName = 'Tu' } = {}) {
  const type = election?.type ?? 'politiche';
  const fits = AMBITION_FOR_ELECTION[type] ?? ['seggio'];
  const candidates = (people?.people ?? []).filter(item => item.status === 'attivo' && item.role !== 'mentore').map(item => {
    const fit = fits.includes(item.ambition) ? 18 : item.ambition === 'restare' ? -10 : 0;
    const score = round1(item.bond * 0.25 + item.popularity * 0.3 + item.progress * 0.2 + fit - item.grievance * 0.15 + (item.role === 'rivale' ? -4 : 0));
    return { personId: item.id, name: item.name, score, why: fits.includes(item.ambition) ? 'ambizione adatta a questo voto' : item.role === 'rivale' ? 'rivale interno' : 'esponente del partito' };
  });
  const own = party ? round1((party.support ?? 50) * 0.35 + (party.rank ?? 0) * 7 + 12) : 30;
  const all = [...candidates, { personId: 'player', name: playerName, score: own, why: 'peso nel partito', player: true }].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const ordered = all.slice(0, Math.max(size, 1)).map((item, index) => ({ ...item, position: index + 1 }));
  const place = ordered.find(item => item.player)?.position ?? Math.min(all.length + 1, size + 1);
  return { electionType: type, electionId: election?.id ?? null, size, entries: ordered, playerPosition: place <= size ? place : null, composedAt: seed };
}
// Moves a name on a composed list (the secretary's override): swaps the two places.
export function moveOnList(list, personId, direction) {
  const index = list.entries.findIndex(item => item.personId === personId);
  const to = index + (direction === 'su' ? -1 : 1);
  if (index < 0 || to < 0 || to >= list.entries.length) throw new Error('Non si può spostare oltre.');
  const entries = list.entries.slice(); [entries[index], entries[to]] = [entries[to], entries[index]];
  const renumbered = entries.map((item, place) => ({ ...item, position: place + 1 }));
  return { ...list, entries: renumbered, playerPosition: renumbered.find(item => item.player)?.position ?? null, edited: true };
}
