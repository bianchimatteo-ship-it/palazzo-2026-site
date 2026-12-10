// THE PEOPLE OF THE CAREER: a roster of simulated politicians that persists for the whole game. Each one has a name, a role towards the player (colleague, rival, mentor, ally, party leader), an AMBITION
// he works towards week after week, a bond with the player, a grievance, and a MEMORY of what the player did to him (a favour, a refusal, a betrayal): what he remembers decides what he does. They get
// promoted, change side, retire and are replaced; the player can listen to, back, ask a favour of, hold back or confront each of them (political capital, a pause of weeks). The same people compose the lists of
// the party for an election (composeList). Everything here is simulated: real politicians stay read-only data; these are the invented people of the game. No multiplayer.
import { identityOf } from './identity.js?v=20261210-1';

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

// ---------- the politicians of the OTHER parties ----------
// The opponents are not extras: each of the main forces of the political world has a leader, a group leader and an ambitious rising figure, with popularity, loyalty to the leadership,
// an ambition, a bond with the player and a memory. They react to what happens to their party in the world (world-engine events): a congress that changes the leadership crowns the
// most advanced aspirant and leaves the old leader with a grudge; a split takes the least loyal figure away as the leader of the new force; a figure the player courted or attacked remembers.
// Their lists for an election are composed from them (rivalList), and the leaders of the governing parties weigh on the stability of the Government (links-engine).
export const FIGURE_ROLES = Object.freeze({ leader: 'Leader', capogruppo: 'Capogruppo', aspirante: 'Figura emergente', 'ex-leader': 'Ex leader' });
const FIGURE_PARTIES = 6;
function makeFigure(seed, partyId, role, index, { week, rand }) {
  const identity = identityOf(`${seed}|figura|${partyId}|${index}`, {});
  return { id: `figura-${partyId}-${index}`, partyId, name: identity.displayName, gender: identity.gender ?? null, role, popularity: role === 'leader' ? 55 + Math.floor(rand() * 25) : 30 + Math.floor(rand() * 30), loyalty: role === 'aspirante' ? 40 + Math.floor(rand() * 25) : 62 + Math.floor(rand() * 20), progress: role === 'aspirante' ? 20 + Math.floor(rand() * 40) : 0, bond: 45 + Math.floor(rand() * 10), grievance: 4, since: week, status: 'attivo', memory: [] };
}
const mainParties = world => [...(world?.parties ?? [])].filter(item => item.active !== false && !item.isPlayer).sort((a, b) => (b.baseline ?? 0) - (a.baseline ?? 0)).slice(0, FIGURE_PARTIES);
export function ensureFigures(people, world, { week = 1, rand = Math.random } = {}) {
  if (!people) return people;
  const figures = [...(people.figures ?? [])];
  let n = people.figureIndex ?? 0;
  for (const party of mainParties(world)) {
    if (figures.some(item => item.partyId === party.id && item.status === 'attivo')) continue;
    for (const role of ['leader', 'capogruppo', 'aspirante']) figures.push(makeFigure(people.seed ?? 'carriera', party.id, role, n++, { week, rand }));
  }
  return { ...people, figures, figureIndex: n };
}
// A week of the figures: ambitions advance, loyalty follows the cohesion of the party, and the events of the world (congress, split) change who leads and who leaves.
export function advanceFigures(peopleIn, world, { week, date, rand = Math.random } = {}) {
  let people = ensureFigures(peopleIn, world, { week, rand });
  if (!people?.figures?.length) return { people, lines: [], chains: [] };
  const lines = [], chains = [];
  let figures = people.figures.map(figure => {
    if (figure.status !== 'attivo') return figure;
    const party = world.parties?.find(item => item.id === figure.partyId);
    const cohesion = party?.cohesion ?? 55;
    return { ...figure, loyalty: clamp(round1(figure.loyalty + (cohesion - 50) / 200 + (figure.role === 'aspirante' ? -0.15 : 0.05))), progress: clamp(round1(figure.progress + (figure.role === 'aspirante' ? 0.4 + rand() * 0.6 : 0))), popularity: clamp(round1(figure.popularity + (rand() - 0.5) * 0.8)), grievance: clamp(round1(figure.grievance - 0.3)) };
  });
  const remember = (figure, text, tone) => ({ ...figure, memory: [{ week, date, text, tone }, ...figure.memory].slice(0, 8) });
  for (const event of (world.events ?? []).filter(item => item.week === world.week && item.partyId)) {
    const of = figures.filter(item => item.partyId === event.partyId && item.status === 'attivo');
    if (!of.length) continue;
    const label = world.parties?.find(item => item.id === event.partyId)?.label ?? 'il partito';
    if (event.kind === 'congresso' && /cambia la leadership/.test(event.title ?? '')) {
      // succession: the most advanced (and most popular) aspirant takes the leadership; the old leader keeps a grudge
      const heir = [...of].filter(item => item.role !== 'leader').sort((a, b) => (b.progress + b.popularity) - (a.progress + a.popularity))[0];
      const old = of.find(item => item.role === 'leader');
      if (heir) {
        figures = figures.map(item => item.id === heir.id ? remember({ ...item, role: 'leader', progress: 0, popularity: clamp(item.popularity + 10), loyalty: 80 }, `Eletto leader di ${label} al congresso.`, 'good') : item.id === old?.id ? remember({ ...item, role: 'ex-leader', loyalty: 30, grievance: 55 }, `Ha perso la guida di ${label}.`, 'bad') : item);
        lines.push(`${heir.name} è il nuovo leader di ${label}${old ? `: ${old.name} passa all’opposizione interna` : ''}.`);
        chains.push({ source: 'partiti', target: 'governo', text: `Nuova leadership in ${label} (${heir.name}) → linea e alleanze del partito da ridefinire.`, tone: 'neutral' });
        if (!of.some(item => item.role === 'aspirante' && item.id !== heir.id)) figures.push(makeFigure(people.seed ?? 'carriera', event.partyId, 'aspirante', people.figureIndex = (people.figureIndex ?? 0) + 1, { week, rand }));
      }
    }
    if (event.kind === 'scissione') {
      // a split: the least loyal figure leaves and leads the new force (the newest party born from this one)
      const leaving = [...of].sort((a, b) => a.loyalty - b.loyalty)[0];
      const force = [...(world.parties ?? [])].filter(item => item.parentId === event.partyId).sort((a, b) => String(b.id).localeCompare(String(a.id)))[0];
      if (leaving && force) {
        figures = figures.map(item => item.id === leaving.id ? remember({ ...item, partyId: force.id, role: 'leader', loyalty: 85, popularity: clamp(item.popularity + 6) }, `Ha lasciato ${label} e guida ${force.label}.`, 'neutral') : item);
        lines.push(`${leaving.name} lascia ${label} e guida la nuova forza (${force.label}).`);
        chains.push({ source: 'partiti', target: 'sondaggi', text: `Scissione in ${label}: ${leaving.name} porta via una parte dei consensi → sondaggi ricomposti.`, tone: 'bad' });
      }
    }
  }
  // an aspirant who reached the top and has no loyalty left challenges the leader openly (a sign the next congress will change the leadership)
  for (const figure of figures.filter(item => item.status === 'attivo' && item.role === 'aspirante' && item.progress >= 95 && item.loyalty <= 35)) {
    const label = world.parties?.find(item => item.id === figure.partyId)?.label ?? 'il partito';
    if (!(figure.memory[0]?.text ?? '').startsWith('Sfida')) { figures = figures.map(item => item.id === figure.id ? remember(item, `Sfida apertamente la leadership di ${label}.`, 'neutral') : item); lines.push(`${figure.name} sfida apertamente la leadership di ${label}.`); }
  }
  people = { ...people, figures: figures.slice(-60) };
  return { people, lines: lines.slice(0, 2), chains };
}
// The list of another party for an election: its figures by weight (popularity, role, loyalty, ambition), with the reason. The player cannot edit it, but sees who leads it.
export function rivalList(people, partyId, { size = 5 } = {}) {
  const of = (people?.figures ?? []).filter(item => item.partyId === partyId && item.status === 'attivo');
  return of.map(item => ({ figureId: item.id, name: item.name, role: FIGURE_ROLES[item.role] ?? item.role, score: round1(item.popularity * 0.5 + (item.role === 'leader' ? 25 : item.role === 'capogruppo' ? 12 : 0) + item.loyalty * 0.15 + item.progress * 0.1), why: item.role === 'leader' ? 'capolista: guida il partito' : item.role === 'aspirante' ? (item.progress >= 70 ? 'in ascesa: chiede un posto in alto' : 'figura emergente') : item.role === 'ex-leader' ? 'ex leader: posto di garanzia' : 'capogruppo uscente' }))
    .sort((a, b) => b.score - a.score).slice(0, size).map((item, index) => ({ ...item, position: index + 1 }));
}
// The player courts or attacks a figure of another party: a memory, a bond, a grudge (and the store charges the price).
export const FIGURE_ACTIONS = Object.freeze([
  { id: 'dialoga', label: 'Apri un dialogo', cost: 1, text: 'Avete aperto un canale di dialogo.', apply: f => ({ ...f, bond: clamp(f.bond + 8), grievance: clamp(f.grievance - 4) }) },
  { id: 'attacca', label: 'Attaccalo in pubblico', cost: 0, text: 'Lo hai attaccato in pubblico.', apply: f => ({ ...f, bond: clamp(f.bond - 10), grievance: clamp(f.grievance + 14), popularity: clamp(f.popularity - 2) }) }
]);
export function actOnFigure(people, figureId, actionId, { week, date } = {}) {
  const figure = people?.figures?.find(item => item.id === figureId && item.status === 'attivo');
  const action = FIGURE_ACTIONS.find(item => item.id === actionId);
  if (!figure || !action) throw new Error('Politico o azione sconosciuti.');
  if ((figure.lastActed ?? -99) + 3 > week) throw new Error(`Di nuovo possibile tra ${(figure.lastActed + 3) - week} settimane.`);
  const next = { ...action.apply(figure), lastActed: week, memory: [{ week, date, text: action.text, tone: action.id === 'attacca' ? 'bad' : 'good' }, ...figure.memory].slice(0, 8) };
  return { people: { ...people, figures: people.figures.map(item => item.id === figureId ? next : item) }, cost: action.cost, line: `${figure.name}: ${action.text}`, figure: next };
}
// what the people page shows of the other parties: one block per party with its figures, their mood towards the player and their list
export function figuresView(people, world) {
  const parties = mainParties(world);
  return parties.map(party => ({ partyId: party.id, label: party.label, abbreviation: party.abbreviation ?? party.label, figures: (people?.figures ?? []).filter(item => item.partyId === party.id && item.status === 'attivo').map(item => ({ id: item.id, name: item.name, role: FIGURE_ROLES[item.role] ?? item.role, popularity: Math.round(item.popularity), loyalty: Math.round(item.loyalty), bond: Math.round(item.bond), grievance: Math.round(item.grievance), memory: item.memory.slice(0, 2), wait: Math.max(0, (item.lastActed ?? -99) + 3 - (world?.week ?? 0)) })), list: rivalList(people, party.id) })).filter(item => item.figures.length);
}
// The secretary moves a name on the own list: the one who goes down remembers it (grievance), the one who goes up is grateful (bond). Returns the new people.
export function rememberListMove(peopleIn, list, personId, direction, { week, date } = {}) {
  if (!peopleIn?.people) return peopleIn;
  const index = list.entries.findIndex(item => item.personId === personId);
  const other = list.entries[index + (direction === 'su' ? -1 : 1)];
  const up = direction === 'su' ? personId : other?.personId, down = direction === 'su' ? other?.personId : personId;
  return { ...peopleIn, people: peopleIn.people.map(person => person.id === down ? remember({ ...person, grievance: clamp(person.grievance + 9), bond: clamp(person.bond - 5) }, week, date, 'Ricorda di essere stato spostato più in basso in lista.', 'bad') : person.id === up ? remember({ ...person, bond: clamp(person.bond + 5) }, week, date, 'È salito in lista: ti è grato.', 'good') : person) };
}
// the strength of a composed list (the average weight of its first names): a strong list adds a little to the party's result, a list full of rivals with a grudge takes away
export function listStrength(list, people) {
  const firsts = (list?.entries ?? []).slice(0, 4);
  if (!firsts.length) return 0;
  const byId = new Map((people?.people ?? []).map(item => [item.id, item]));
  const value = firsts.reduce((sum, entry) => { const person = byId.get(entry.personId); return sum + (person ? person.popularity / 100 - person.grievance / 200 : 0.4); }, 0) / firsts.length;
  return round1((value - 0.35) * 2);
}
