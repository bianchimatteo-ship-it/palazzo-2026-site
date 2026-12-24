// THE ORGANISATIONS OF A REGIME: where a classic career has parties, congresses and lists, an alternative scenario has a court, a dynasty, an apparatus, a party of the regime, security forces, a clandestine
// opposition, factions and commands. They are not empty skins of the party roster: each organisation has an identity, an influence, a loyalty towards whoever holds the power, resources, and people —
// each with an ambition, a bond with the player, a grievance, a memory of what the player did to them and a weight of their own. The people rise, plot, are rewarded, watched or sent away; the player
// can act on them only with the powers his ROLE gives (a sovereign promotes and dismisses, an heir recruits in secret, a court councillor mediates, an opponent only listens and recruits).
// Everything is simulated and deterministic for a career (seeded names): the same career has the same court. Pure functions on plain data (`regime.orgs`, additive: a save made before it gets its
// organisations at the first week; a classic career has no regime and so none of this). No multiplayer.
import { identityOf } from './identity.js?v=20261224-13';

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;
const hashOf = text => { let h = 2166136261 >>> 0; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const unit = text => hashOf(text) / 4294967296;

export const ORG_AMBITIONS = Object.freeze({
  potere: { label: 'Salire ai vertici', pace: 1 }, favore: { label: 'Restare nelle grazie del vertice', pace: 0.7 }, successione: { label: 'Decidere la successione', pace: 0.9 },
  riforma: { label: 'Cambiare il sistema', pace: 0.8 }, vendetta: { label: 'Regolare i conti', pace: 0.9 }, restare: { label: 'Conservare ciò che ha', pace: 0.2 }
});
const AMBITION_IDS = Object.freeze(Object.keys(ORG_AMBITIONS));

// The organisations of each form of State: what really exists there. A form without an entry (the republic, its restored order, the democratic transition) has none: its people are the parties.
export const ORG_SPECS = Object.freeze({
  'monarchia-assoluta': [
    { id: 'dinastia', label: 'La dinastia', text: 'I rami della casa regnante: chi regna, chi aspetta, chi trama per la successione.', titles: ['Principe cadetto', 'Principessa reale', 'Reggente designato', 'Cugino del Sovrano'], weight: 1.2 },
    { id: 'corte', label: 'La corte', text: 'Consiglieri, favoriti e cerimonieri: ottengono udienze, rendono servizi, vivono di grazie.', titles: ['Gran ciambellano', 'Cancelliere del Regno', 'Consigliere privato', 'Favorito di corte', 'Segretario del Sovrano'], weight: 1 },
    { id: 'nobilta', label: 'La nobiltà', text: 'Le grandi casate: terre, uomini e denaro; sostengono la Corona finché conviene.', titles: ['Duca di provincia', 'Conte di frontiera', 'Marchese delle terre', 'Barone di campagna'], weight: 1 },
    { id: 'guardia', label: 'La Guardia reale', text: 'Gli ufficiali che custodiscono il palazzo: la fedeltà delle armi decide molte successioni.', titles: ['Comandante della Guardia', 'Colonnello delle Guardie', 'Capitano di palazzo', 'Maresciallo del Regno'], weight: 1.1 }
  ],
  'monarchia-costituzionale': [
    { id: 'consiglio-corona', label: 'Il Consiglio della Corona', text: 'Consiglieri che assistono il Sovrano: competenze definite, nessun potere di governo.', titles: ['Segretario generale della Corona', 'Consigliere giuridico del Sovrano', 'Consigliere per gli affari di Stato', 'Maestro delle cerimonie'], weight: 0.9 },
    { id: 'dinastia', label: 'La dinastia', text: 'La famiglia reale: la continuità dello Stato passa dall’erede.', titles: ['Principe ereditario', 'Principessa reale', 'Reggente designato'], weight: 0.8 }
  ],
  dittatura: [
    { id: 'apparato', label: 'L’apparato politico', text: 'Il partito unico e i suoi dirigenti: organizzano il consenso e distribuiscono cariche.', titles: ['Segretario dell’apparato', 'Gerarca di provincia', 'Direttore della propaganda', 'Capo dei fedelissimi'], weight: 1.1 },
    { id: 'sicurezza', label: 'Le forze di sicurezza', text: 'Polizia politica e comandi armati: reprimono, sorvegliano, decidono chi sparisce.', titles: ['Capo della polizia politica', 'Generale dei comandi', 'Direttore dei servizi', 'Comandante della guardia'], weight: 1.2 },
    { id: 'fedelissimi', label: 'I fedelissimi', text: 'Il cerchio ristretto del Capo: devozione, interessi e paura di essere i prossimi.', titles: ['Segretario particolare', 'Ministro di fiducia', 'Consigliere del Capo', 'Capo della scorta'], weight: 1 },
    { id: 'clandestina', label: 'L’opposizione clandestina', text: 'Reti, cellule e esuli: non sono riconosciuti, ma contano.', titles: ['Organizzatore di cellula', 'Esule in contatto', 'Intellettuale dissidente', 'Sindacalista clandestino'], weight: 0.7, hostile: true }
  ],
  'regime-autoritario': [
    { id: 'partito-regime', label: 'Il partito del regime', text: 'Il partito che vince le elezioni controllate: liste, funzionari e consenso organizzato.', titles: ['Segretario nazionale del partito', 'Presidente del gruppo parlamentare', 'Direttore delle liste', 'Responsabile territoriale'], weight: 1.1 },
    { id: 'satellite', label: 'Le organizzazioni satellite', text: 'Sindacati, giovanili e associazioni vicine al regime: portano voti e silenziano il dissenso.', titles: ['Presidente del sindacato ufficiale', 'Dirigente giovanile', 'Presidente delle associazioni', 'Portavoce dei veterani'], weight: 0.8 },
    { id: 'opposizione-tollerata', label: 'L’opposizione tollerata', text: 'Partiti ammessi ma limitati: servono alla facciata, ma possono diventare un problema.', titles: ['Leader dell’opposizione ufficiale', 'Deputato indipendente', 'Direttore di giornale', 'Avvocato dei diritti'], weight: 0.8, hostile: true },
    { id: 'gerarchie', label: 'Le gerarchie del regime', text: 'Ministri, prefetti e comandi: eseguono la linea o la rallentano.', titles: ['Ministro dell’interno', 'Prefetto della capitale', 'Capo di stato maggiore', 'Direttore dei media di Stato'], weight: 1 }
  ],
  'repubblica-in-crisi': [
    { id: 'fazione-civile', label: 'Le fazioni civili', text: 'Partiti e gruppi che difendono o spingono verso una svolta: trattano, bloccano, cedono.', titles: ['Capogruppo in crisi', 'Presidente di commissione', 'Leader della maggioranza', 'Capo dell’opposizione'], weight: 1 },
    { id: 'comandi', label: 'I comandi militari', text: 'Le catene di comando: la lealtà costituzionale non è più scontata.', titles: ['Capo di stato maggiore', 'Comandante di corpo d’armata', 'Capo dell’intelligence militare', 'Generale della capitale'], weight: 1.2 },
    { id: 'congiurati', label: 'I congiurati', text: 'Chi prepara la svolta: ufficiali, civili e interessi che aspettano il momento.', titles: ['Ufficiale congiurato', 'Finanziatore della svolta', 'Politico compromesso', 'Emissario dei comandi'], weight: 0.9, hostile: true }
  ],
  'giunta-militare': [
    { id: 'comando-giunta', label: 'Il comando della giunta', text: 'Gli ufficiali che governano in nome dell’emergenza: decidono, ma si controllano a vicenda.', titles: ['Presidente della giunta', 'Membro della giunta', 'Capo dell’intelligence', 'Segretario della giunta'], weight: 1.2 },
    { id: 'fazioni-civili', label: 'Le fazioni civili', text: 'I politici che collaborano, resistono o aspettano il ritorno alle istituzioni.', titles: ['Ex ministro collaborazionista', 'Leader dei partiti in attesa', 'Magistrato indipendente', 'Rappresentante della società civile'], weight: 0.8 },
    { id: 'transizione', label: 'Le istituzioni in transizione', text: 'Gli organismi provvisori: preparano regole nuove o cercano di prolungare l’emergenza.', titles: ['Presidente della commissione costituente', 'Garante della transizione', 'Commissario ai diritti', 'Capo del consiglio provvisorio'], weight: 0.9 }
  ]
});
export const orgSpecsOf = form => ORG_SPECS[form] ?? [];
// What the player can do about a person (the cost is political capital; each one has a pause; `caps` are the capabilities of the role, core/game-modes.js REGIME_ROLES).
export const ORG_ACTIONS = Object.freeze([
  { id: 'ascolta', label: 'Ascoltalo', cost: 0, pause: 2, caps: null, text: 'Lo hai ascoltato con attenzione.', apply: p => ({ ...p, bond: p.bond + 4, grievance: p.grievance - 4 }), meters: {} },
  { id: 'ricompensa', label: 'Ricompensalo', cost: 1, pause: 4, caps: ['regime-head', 'regime-court', 'regime-apparatus', 'regime-party'], text: 'Lo hai ricompensato.', apply: p => ({ ...p, bond: p.bond + 10, grievance: p.grievance - 6, influence: p.influence + 3 }), meters: { loyalty: 0.4 } },
  { id: 'promuovi', label: 'Promuovilo', cost: 2, pause: 8, caps: ['regime-head'], text: 'Lo hai promosso.', apply: p => ({ ...p, bond: p.bond + 12, influence: p.influence + 8, progress: p.progress + 15 }), meters: { loyalty: 0.6, resentment: 0.5 } },
  { id: 'sorveglia', label: 'Fallo sorvegliare', cost: 1, pause: 6, caps: ['regime-head', 'regime-apparatus'], text: 'Lo fai sorvegliare.', apply: p => ({ ...p, grievance: p.grievance + 8, bond: p.bond - 6, watched: true }), meters: { repression: 0.6 } },
  { id: 'allontana', label: 'Allontanalo dal potere', cost: 2, pause: 10, caps: ['regime-head'], text: 'Lo hai allontanato dal potere.', apply: p => ({ ...p, status: 'allontanato', grievance: 90, bond: 5 }), meters: { stability: -1.2, resentment: 2 } },
  { id: 'recluta', label: 'Cerca il suo appoggio in segreto', cost: 1, pause: 6, caps: ['regime-opposition', 'regime-heir', 'regime-officer', 'regime-court'], needs: p => p.bond >= 38 ? null : 'Non si fida abbastanza di te per ascoltarti.', text: 'Hai cercato il suo appoggio in segreto.', apply: p => ({ ...p, bond: p.bond + 8, sworn: true }), meters: { opposition: 0.4 } }
]);
const hasCap = (action, caps) => !action.caps || action.caps.some(cap => caps.includes(cap));

function makeMember(seed, org, index, spec, rand) {
  const identity = identityOf(`${seed}|${org.id}|${index}`);
  const hostile = Boolean(spec.hostile);
  return {
    id: `rg-${org.id}-${index}`, name: identity.displayName, gender: identity.gender ?? null, org: org.id, title: spec.titles[index % spec.titles.length], age: 38 + Math.floor(rand() * 32),
    ambition: AMBITION_IDS[Math.floor(rand() * AMBITION_IDS.length)], progress: Math.floor(rand() * 40), influence: 30 + Math.floor(rand() * 45), bond: hostile ? 22 + Math.floor(rand() * 16) : 40 + Math.floor(rand() * 30),
    grievance: hostile ? 30 + Math.floor(rand() * 25) : 5 + Math.floor(rand() * 18), status: 'attivo', memory: [], lastActed: {}, source: 'simulation'
  };
}
function makeOrg(seed, spec, week, date) {
  const rand = (() => { let n = 0; return () => unit(`${seed}|${spec.id}|${n++}`); })();
  const org = { id: spec.id, label: spec.label, text: spec.text, hostile: Boolean(spec.hostile), weight: spec.weight ?? 1, since: week, sinceDate: date ?? null, resources: 40 + Math.floor(rand() * 35), members: [], status: 'attiva' };
  org.members = spec.titles.map((_, index) => makeMember(seed, org, index, spec, rand));
  return org;
}
// The organisations the regime has now: created for the form in force (once), the ones of a form that is gone are closed (their people stay in the record, with their memory).
export function ensureOrgs(regime, { seed = 'regime', week = 0, date = null } = {}) {
  if (!regime) return regime;
  const form = regime.form;
  const specs = orgSpecsOf(form);
  const current = regime.orgs ?? { v: 1, seed, list: [], log: [], week };
  const key = spec => `${form}:${spec.id}`;
  const list = current.list.map(org => specs.some(spec => spec.id === org.id && org.form === form) || org.status === 'sciolta' ? org : { ...org, status: 'sciolta', closedDate: date, closedForm: org.form ?? null });
  let changed = list.some((org, index) => org !== current.list[index]);
  // An organisation that goes on under a new form (the dynasty, a command) stays one record: the new form gives it its name and weight, the people who are still there keep their place and memory.
  for (const spec of specs) {
    if (list.some(org => org.id === spec.id && org.form === form && org.status === 'attiva')) continue;
    const old = list.findIndex(org => org.id === spec.id), before = old >= 0 ? list[old] : null;
    const made = { ...makeOrg(`${current.seed ?? seed}|${key(spec)}`, spec, week, date), form };
    if (before) { list.splice(old, 1); if (before.members.some(item => item.status === 'attivo')) made.members = before.members; }
    list.push(made); changed = true;
  }
  return changed || !regime.orgs ? { ...regime, orgs: { ...current, list: list.slice(-24), week: current.week ?? week } } : regime;
}
const remember = (member, week, date, text, tone) => ({ ...member, memory: [{ week, date, text, tone }, ...(member.memory ?? [])].slice(0, 8) });
const influenceOf = org => { const alive = org.members.filter(item => item.status === 'attivo'); return alive.length ? Math.round(alive.reduce((sum, item) => sum + item.influence, 0) / alive.length * org.weight) : 0; };
const loyaltyOf = org => { const alive = org.members.filter(item => item.status === 'attivo'); return alive.length ? Math.round(clamp(alive.reduce((sum, item) => sum + item.bond - item.grievance * 0.5 + 25, 0) / alive.length)) : 0; };

// A week in the life of the organisations: ambitions advance, the ones wronged for long turn against the player, the ones who reach their goal rise, the old leave and are replaced; the loyalty of an
// organisation weighs a little on the meters of the regime. Returns the regime with its new organisations, the lines for the chronicle and what moved.
export function advanceOrgs(regime, { week = 0, date = null, rand = Math.random } = {}) {
  if (!regime || regime.ended) return { regime, lines: [] };
  const base = ensureOrgs(regime, { week, date });
  const lines = [];
  const list = base.orgs.list.map(org => {
    if (org.status !== 'attiva') return org;
    const members = org.members.map(member => {
      if (member.status !== 'attivo') return member;
      let next = { ...member, bond: clamp(member.bond + (50 - member.bond) * 0.01), grievance: clamp(member.grievance - 0.4 + (member.watched ? 0.3 : 0)), age: Math.round((member.age + 1 / 52) * 1000) / 1000 };
      next.progress = clamp(next.progress + (0.3 + rand() * 0.8) * (ORG_AMBITIONS[next.ambition]?.pace ?? 0.5) * (1 - next.grievance / 260));
      if (next.progress >= 100) {
        const helped = (next.memory ?? []).filter(item => item.tone === 'good').length > (next.memory ?? []).filter(item => item.tone === 'bad').length;
        lines.push(helped ? `${next.name} sale di rango con il tuo aiuto.` : `${next.name} sale di rango.`);
        next = remember({ ...next, progress: 0, influence: clamp(next.influence + 8), ambition: AMBITION_IDS[Math.floor(rand() * AMBITION_IDS.length)], bond: helped ? clamp(next.bond + 6) : next.bond }, week, date, 'È salito di rango.', 'neutral');
      }
      if (next.grievance >= 70 && next.bond <= 30 && next.influence >= 45 && !next.hostile) {
        lines.push(`${next.name} lavora contro di te.`);
        next = remember({ ...next, hostile: true }, week, date, 'Ha scelto di lavorare contro di te.', 'bad');
      }
      if (next.age >= 72) { lines.push(`${next.name} lascia la scena.`); return { ...next, status: 'ritirato', retiredWeek: week }; }
      return next;
    });
    // a person who left is replaced: the organisation keeps its size and the regime has new faces
    const alive = members.filter(item => item.status === 'attivo').length;
    const out = [...members];
    const spec = orgSpecsOf(org.form).find(item => item.id === org.id);
    for (let count = alive; spec && count < spec.titles.length; count++) { const index = out.length; const person = makeMember(`${base.orgs.seed}|${org.form}:${org.id}|n${week}`, org, index, spec, rand); out.push(person); lines.push(`Un nuovo volto al potere: ${person.name}.`); }
    return { ...org, members: out.slice(-12), resources: round1(clamp(org.resources + (loyaltyOf({ ...org, members }) - 50) * 0.01 - 0.05)) };
  });
  // the loyalty of the powerful organisations weighs on the meters (a court that is content steadies the regime; a hostile commands weakens it)
  const meters = { ...base.meters };
  const push = list.filter(org => org.status === 'attiva').reduce((sum, org) => sum + ((loyaltyOf(org) - 50) * influenceOf(org) / 100) * (org.hostile ? -0.002 : 0.004), 0);
  if (meters.loyalty !== undefined) meters.loyalty = round1(clamp(meters.loyalty + push));
  return { regime: { ...base, meters, orgs: { ...base.orgs, list, week, log: [...lines.map(text => ({ week, date, text })), ...(base.orgs.log ?? [])].slice(0, 30) } }, lines: lines.slice(0, 2) };
}

export function memberActions(member, week, caps = []) {
  return ORG_ACTIONS.filter(action => hasCap(action, caps)).map(action => {
    const last = member.lastActed?.[action.id];
    const wait = last !== undefined ? Math.max(0, last + action.pause - week) : 0;
    const reason = member.status !== 'attivo' ? 'Non è più in scena.' : wait > 0 ? `Di nuovo possibile tra ${wait} settimane.` : action.needs?.(member) ?? null;
    return { id: action.id, label: action.label, cost: action.cost, available: !reason, reason };
  });
}
// The player acts on a person of an organisation. Returns the new regime, the cost in capital, the effects on the meters and the line.
export function actOnMember(regime, personId, actionId, { week = 0, date = null, capital = 0, caps = [] } = {}) {
  const org = regime?.orgs?.list?.find(item => item.status === 'attiva' && item.members.some(member => member.id === personId));
  const action = ORG_ACTIONS.find(item => item.id === actionId);
  const member = org?.members.find(item => item.id === personId);
  if (!member || !action) throw new Error('Persona o azione sconosciuta.');
  if (!hasCap(action, caps)) throw new Error('Il tuo ruolo non te lo permette.');
  const view = memberActions(member, week, caps).find(item => item.id === actionId);
  if (!view?.available) throw new Error(view?.reason ?? 'Non è possibile ora.');
  if (capital < action.cost) throw new Error('Capitale politico insufficiente.');
  const changed = action.apply(member);
  const tone = ['ascolta', 'ricompensa', 'promuovi', 'recluta'].includes(action.id) ? 'good' : 'bad';
  const next = remember({ ...changed, bond: clamp(changed.bond), grievance: clamp(changed.grievance), influence: clamp(changed.influence), progress: clamp(changed.progress), lastActed: { ...member.lastActed, [action.id]: week } }, week, date, action.text, tone);
  const line = `${member.name}: ${action.text}`;
  const meters = Object.fromEntries(Object.entries(regime.meters ?? {}).map(([key, value]) => [key, round1(clamp(value + (action.meters[key] ?? 0)))]));
  const list = regime.orgs.list.map(item => item.id === org.id && item.form === org.form ? { ...item, members: item.members.map(entry => entry.id === personId ? next : entry) } : item);
  return { regime: { ...regime, meters, orgs: { ...regime.orgs, list, log: [{ week, date, text: line }, ...(regime.orgs.log ?? [])].slice(0, 30) } }, cost: action.cost, line, person: next };
}

export function orgsView(regime, { week = 0, caps = [], capital = 0 } = {}) {
  const ready = ensureOrgs(regime, { week });
  if (!ready?.orgs) return null;
  const orgs = ready.orgs.list.filter(org => org.status === 'attiva' && org.form === ready.form).map(org => {
    const alive = org.members.filter(item => item.status === 'attivo');
    const leader = [...alive].sort((a, b) => b.influence - a.influence)[0] ?? null;
    return {
      id: org.id, label: org.label, text: org.text, hostile: org.hostile, influence: influenceOf(org), loyalty: loyaltyOf(org), resources: Math.round(org.resources), leader: leader ? { name: leader.name, title: leader.title } : null,
      members: alive.map(member => ({ id: member.id, name: member.name, gender: member.gender ?? null, title: member.title, age: Math.floor(member.age), ambition: ORG_AMBITIONS[member.ambition]?.label ?? '', progress: Math.round(member.progress), influence: Math.round(member.influence), bond: Math.round(member.bond), grievance: Math.round(member.grievance), hostile: Boolean(member.hostile), watched: Boolean(member.watched), memory: (member.memory ?? []).slice(0, 3), actions: memberActions(member, week, caps).map(action => ({ ...action, available: action.available && capital >= action.cost, reason: action.available && capital < action.cost ? 'Capitale politico insufficiente.' : action.reason })) }))
        .sort((a, b) => b.influence - a.influence)
    };
  });
  const closed = ready.orgs.list.filter(org => org.status === 'sciolta').slice(-3).map(org => ({ id: org.id, label: org.label, date: org.closedDate }));
  return { form: ready.form, orgs, closed, log: (ready.orgs.log ?? []).slice(0, 6), caps };
}
