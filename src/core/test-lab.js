// POLITICANDO TEST LAB — the transformations a tester may apply to a career on the private TEST site (worker-testlab.js decides WHO may; this module only says WHAT). Every command is DATA: an id, a
// category, typed fields (number with a range, a choice among listed options, a bounded text, a date) and an `apply` that takes the state and returns the new one. Nothing here evaluates code or reads
// free JSON: a value that is not of the declared type, outside its range or not among the options is refused before anything changes. The commands call the real engines (local life, civic, radical
// change, regime, parliament, career calendar), so what they change is what the simulation then reads week after week. A career that went through the lab carries state.lab = { active: true, seed, log[] }:
// the production archive refuses such a save, and the lab panels exist only when the server says «allowed». No multiplayer.
import { forceProtest } from './local-life-engine.js?v=20261224-13';
import { rescheduleElection } from './career-engine.js?v=20261224-13';
import { CIVIC_DECISIONS, GROUPS } from './civic-engine.js?v=20261224-13';
import { createRadical } from './radical-change.js?v=20261224-13';
import { triggerGovernmentCrisis, canManageParliament, changePartner } from './parliament-engine.js?v=20261224-13';
import { PROTEST_CAUSES, PROTEST_SETTINGS } from '../data/simulation/local-life.js?v=20261224-13';
import { PARTY_RANKS } from '../data/simulation/career-rules.js?v=20261224-13';
import { STAGE_ORDER } from '../data/simulation/movement-rules.js?v=20261224-13';
import { AMBITIONS, createPeople } from './people-engine.js?v=20261224-13';
import { STAGE_ORDER as LAW_STAGES, createLawCycle } from './law-cycle-engine.js?v=20261224-13';
import { createPersonal } from './personal-engine.js?v=20261224-13';
import { REGIME_ROLES, SCENARIO_ROLES } from './game-modes.js?v=20261224-13';
import { forcePartyEvent, largestOtherParty } from './world-engine.js?v=20261224-13';
import { FIGURE_ROLES, composeList as composePartyList, ensureFigures } from './people-engine.js?v=20261224-13';
import { DIRECTIVE_TOPICS, EU_PROGRAMMES, INFRINGEMENT_STAGES, normalizeEu } from './eu-engine.js?v=20261224-13';
import { COUNTRY_SCENES, CINEMATICS, cinematicOf, startCountryScene } from './civic-scenes.js?v=20261224-13';
import { playerIncumbent, termEndOf } from './presidency-engine.js?v=20261224-13';
import { createDiplomacy } from './diplomacy-engine.js?v=20261224-13';

export const LAB_VERSION = 2;
export const MAX_ADVANCE_WEEKS = 520;
const clamp = (value, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Number.isFinite(Number(value)) ? Number(value) : lo));
const round1 = value => Math.round(value * 10) / 10;

export const LAB_ENTITLEMENTS = Object.freeze([['adfree', 'Senza pubblicità'], ['reactions_pack', 'Pacchetto Reazioni (15 reazioni)'], ['archive_plus', 'Archivio Plus (5 slot in più)'], ['wardrobe_presidential', 'Guardaroba presidenziale'], ['accessories', 'Accessori']]);
export const LAB_CATEGORIES = Object.freeze([
  ['tempo', 'Tempo e scenari'], ['carriera', 'Partito, politici e carriera'], ['elezioni', 'Elezioni e Parlamento'], ['governo', 'Governo e crisi'],
  ['proteste', 'Proteste, scioperi e rivoluzione'], ['regime', 'Regime e scenari alternativi'], ['societa', 'Società, economia e amministrazione'], ['scenari', 'Scenari personalizzati'], ['negozio', 'Negozio (sblocchi simulati)']
]);
export const LAB_REGIME_DECISIONS = Object.freeze(['successione', 'referendum', 'costituzione', 'stretta', 'elezioni', 'protesta', 'golpe', 'transizione', 'riordino']);
export const LAB_ACTIONS = Object.freeze({ resources: 'Risorse', society: 'Indicatori del Paese', regime: 'Indicatori del regime', decision: 'Provoca una decisione del regime', coup: 'Fai maturare un colpo di Stato', crisis: 'Crisi di Governo', time: 'Avanza il tempo', seed: 'Seme riproducibile' });

export const labOf = state => state?.lab && typeof state.lab === 'object' ? state.lab : null;
export const isLab = state => Boolean(labOf(state)?.active);
export function enableLab(state, { seed = null, at = null } = {}) {
  const lab = labOf(state);
  return { ...state, lab: { v: LAB_VERSION, active: true, seed: String(seed ?? lab?.seed ?? 'lab').slice(0, 40), since: lab?.since ?? at, log: Array.isArray(lab?.log) ? lab.log.slice(-60) : [] } };
}
export const labLog = (state, text, at = null) => ({ ...state, lab: { ...labOf(state), log: [...(labOf(state)?.log ?? []).slice(-59), { at, text: String(text).slice(0, 160) }] } });

// ---------- old single-purpose transforms (kept: the tests and the scenarios of the first Lab use them) ----------
export function labResources(game, { politicalCapital, funds } = {}) {
  const next = { ...game, resources: { ...game.resources } };
  if (politicalCapital != null) next.resources.politicalCapital = clamp(politicalCapital, 0, 999);
  if (funds != null) next.resources.funds = Math.max(0, Math.min(1e9, Math.round(Number(funds) || 0)));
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

// ---------- validation: every value is of its declared type and inside its range, or nothing changes ----------
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = text => ISO_DATE.test(text) && !Number.isNaN(Date.parse(`${text}T12:00:00Z`)) && new Date(`${text}T12:00:00Z`).toISOString().slice(0, 10) === text;
export function cleanParams(command, state, raw = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Parametri non validi.');
  const out = {};
  for (const field of command.fields ?? []) {
    const value = raw[field.name];
    const empty = value === undefined || value === null || value === '';
    if (empty) { if (field.optional) continue; throw new Error(`Manca il campo «${field.label}».`); }
    if (field.type === 'number') {
      const number = Number(value);
      if (!Number.isFinite(number)) throw new Error(`«${field.label}» deve essere un numero.`);
      if (number < field.min || number > field.max) throw new Error(`«${field.label}» deve stare tra ${field.min} e ${field.max}.`);
      out[field.name] = field.integer ? Math.round(number) : number;
    } else if (field.type === 'select') {
      const options = field.options(state).map(option => option.v);
      if (!options.includes(String(value))) throw new Error(`«${field.label}»: scelta non valida.`);
      out[field.name] = String(value);
    } else if (field.type === 'text') {
      const text = String(value).replace(/[\u0000-\u001f\u007f]/g, '').trim();
      if (!text || text.length > (field.max ?? 40)) throw new Error(`«${field.label}»: testo vuoto o più lungo di ${field.max ?? 40} caratteri.`);
      out[field.name] = text;
    } else if (field.type === 'date') {
      if (!validDate(String(value))) throw new Error(`«${field.label}»: data non valida (AAAA-MM-GG).`);
      out[field.name] = String(value);
    } else throw new Error('Tipo di campo sconosciuto.');
  }
  return out;
}

const num = (name, label, min, max, extra = {}) => ({ name, label, type: 'number', min, max, ...extra });
const pick = (name, label, options, extra = {}) => ({ name, label, type: 'select', options, ...extra });
const yesNo = () => [{ v: 'si', l: 'Sì' }, { v: 'no', l: 'No' }];
const groupOptions = () => Object.entries(GROUPS).map(([v, g]) => ({ v, l: g.label }));
const activeInstitutions = state => (state.local?.institutions ?? []).filter(item => item.status === 'active');
const noCivic = state => state.civic ? null : 'Il livello civico non è ancora attivo in questa carriera.';
const noRegime = state => state.regime ? null : 'Questa carriera non ha un regime alternativo.';
// the decision a crisis of the regime puts on the table depends on the form in force: a Crown concedes a constitution or faces a referendum, a dictatorship faces the squares, a junta chooses its future
const crisisDecisionOf = regime => ({ 'monarchia-assoluta': 'costituzione', 'monarchia-costituzionale': 'referendum', 'giunta-militare': 'transizione' })[regime?.form] ?? 'protesta';
const noGame = state => state.game ? null : 'Serve una carriera.';
const MOVE = (state, patch) => ({ ...state, ...patch });

// The commands. `current(state)` says the values now (shown in the panel and used as the starting value of the fields); `apply(state, p, ctx)` returns { state, line }.
// The offices the lab can give, from what the career has already: the institutions where the player sits, the seat in Parliament with a Government in charge, the Quirinale.
const HEAD = Object.freeze({ comune: 'Sindaco', provincia: 'Presidente della Provincia', regione: 'Presidente della Regione' });
const inForce = state => state.parliament?.government?.status === 'active' ? state.parliament.government : null;
const officesFor = state => {
  const locals = (state.local?.institutions ?? []).filter(item => item.status === 'active' && HEAD[item.kind]), seat = Boolean(state.parliament?.player?.groupId);
  return [...locals.map(item => ({ v: `guida:${item.id}`, l: `${HEAD[item.kind]} · ${item.name}` })), ...(seat ? [{ v: 'capogruppo', l: 'Capogruppo in Parlamento' }] : []), ...(seat && inForce(state) ? [{ v: 'ministro', l: 'Ministro' }, { v: 'premier', l: 'Presidente del Consiglio' }] : []), ...(state.presidency?.incumbent && state.game ? [{ v: 'quirinale', l: 'Presidente della Repubblica' }] : [])];
};
function takeOffice(state, office) {
  const date = state.clock?.currentDate, parliament = state.parliament, government = inForce(state), groupId = parliament?.player?.groupId;
  if (office.startsWith('guida:')) {
    const id = office.slice(6); let title = '';
    const institutions = state.local.institutions.map(item => { if (item.id !== id) return item; title = HEAD[item.kind]; return { ...item, playerRole: item.kind === 'comune' ? 'sindaco' : 'presidente', playerSide: 'maggioranza', playerInMajority: true, executive: { ...item.executive, leader: 'player', label: `Tu, ${title.toLowerCase()}`, groupId: item.playerGroupId ?? item.executive?.groupId ?? null } }; });
    return { state: { ...state, local: { ...state.local, institutions } }, line: `Carica assunta: ${title}.` };
  }
  if (office === 'capogruppo') return { state: { ...state, game: { ...state.game, flags: { ...state.game.flags, groupLeader: { groupId, since: date } } } }, line: 'Carica assunta: capogruppo.' };
  if (office === 'quirinale') {
    const number = (state.presidency.incumbent.number ?? 1) + 1, incumbent = playerIncumbent({ number, since: date, electedOn: date, politician: { id: state.career?.playerId ?? null, displayName: [state.career?.firstName, state.career?.lastName].filter(Boolean).join(' ') || 'Il giocatore' } });
    return { state: { ...state, presidency: { ...state.presidency, incumbent }, game: { ...state.game, flags: { ...state.game.flags, president: { since: date, termEnds: termEndOf(incumbent) } } } }, line: 'Carica assunta: Presidente della Repubblica.' };
  }
  const coalition = government.coalitionGroupIds.includes(groupId) ? government.coalitionGroupIds : [...government.coalitionGroupIds, groupId], within = { ...government, coalitionGroupIds: coalition, supportingGroupIds: (government.supportingGroupIds ?? []).filter(id => id !== groupId) };
  if (office === 'premier') return { state: { ...state, parliament: { ...parliament, government: { ...within, primeMinister: 'player', formedBy: 'player', ministers: within.ministers.map(item => (item.playerAppointed && !item.endedAt ? { ...item, endedAt: date, endReason: 'Diventa Presidente del Consiglio (Test Lab)' } : item)) } } }, line: 'Carica assunta: Presidente del Consiglio.' };
  const old = within.ministers.find(item => !item.endedAt && !item.playerAppointed), group = parliament.chambers?.[parliament.player.chamber]?.groups?.find(item => item.groupId === groupId);
  if (within.primeMinister === 'player') throw new Error('Guidi già il Governo.');
  if (!old) throw new Error('Il Governo non ha ministeri da affidare.');
  if (within.ministers.some(item => item.playerAppointed && !item.endedAt)) throw new Error('Sei già ministro.');
  const post = { id: `nomina-lab-${date}`, portfolio: old.portfolio, groupId, groupName: group?.officialName ?? old.groupName, playerAppointed: true, appointeeLabel: 'Il tuo politico', loyalty: 100, competence: null, source: old.source, appointedAt: date };
  return { state: { ...state, parliament: { ...parliament, government: { ...within, ministers: [...within.ministers.map(item => (item === old ? { ...item, endedAt: date, endReason: 'Rimpasto (Test Lab)' } : item)), post] } } }, line: `Carica assunta: ministro, ${old.portfolio}.` };
}
export const LAB_COMMANDS = Object.freeze([
  // ---- tempo ----
  { id: 'advance', cat: 'tempo', label: 'Avanza il tempo', help: 'Settimane, mesi o anni di simulazione vera, un passo alla volta; si ferma a scene, voti e campagne che aspettano una scelta.', exec: 'store',
    fields: [pick('unit', 'Unità', () => [{ v: 'settimane', l: 'Settimane' }, { v: 'mesi', l: 'Mesi' }, { v: 'anni', l: 'Anni' }]), num('amount', 'Quantità', 1, MAX_ADVANCE_WEEKS, { integer: true })], current: () => ({ unit: 'settimane', amount: 4 }) },
  { id: 'advance-to', cat: 'tempo', label: 'Avanza fino a una data', help: 'Fa scorrere la simulazione vera, una settimana alla volta, fino alla data scelta (solo in avanti); si ferma a scene, voti e campagne che aspettano una scelta.', exec: 'store',
    needs: noGame, fields: [{ name: 'date', label: 'Data', type: 'date' }], current: state => ({ date: state.clock?.currentDate }) },
  { id: 'clock', cat: 'tempo', label: 'Ferma o riprendi il tempo', help: 'Il tempo del gioco è fermo o scorre (stato dell’orologio della carriera).', needs: noGame,
    fields: [pick('paused', 'Orologio fermo', yesNo)], current: state => ({ paused: state.clock?.paused ? 'si' : 'no' }),
    apply: (state, p) => ({ state: MOVE(state, { clock: { ...state.clock, paused: p.paused === 'si' } }), line: p.paused === 'si' ? 'Orologio fermato.' : 'Orologio ripreso.' }) },
  { id: 'seed', cat: 'tempo', label: 'Seme riproducibile', help: 'Lo stesso seme, dallo stesso stato, rifà la stessa storia: salva prima uno scenario, poi cambia il seme.', exec: 'store',
    fields: [{ name: 'seed', label: 'Seme', type: 'text', max: 40 }], current: state => ({ seed: state.lab?.seed ?? '' }) },
  // ---- carriera ----
  { id: 'resources', cat: 'carriera', label: 'Risorse del giocatore', help: 'Capitale politico e fondi: le stesse risorse che le azioni consumano.', needs: noGame,
    fields: [num('politicalCapital', 'Capitale politico', 0, 999, { integer: true }), num('funds', 'Fondi (€)', 0, 1e9, { integer: true })],
    current: state => ({ politicalCapital: Math.round(state.game?.resources?.politicalCapital ?? 0), funds: Math.round(state.game?.resources?.funds ?? 0) }),
    apply: (state, p) => ({ state: { ...state, game: labResources(state.game, p) }, line: 'Risorse modificate.' }) },
  { id: 'relation', cat: 'carriera', label: 'Relazioni personali e politiche', help: 'Il valore di una relazione della carriera (alleati, rivale, partito…): quello che le scelte poi leggono.', needs: state => state.game?.relations?.length ? null : 'La carriera non ha relazioni.',
    fields: [pick('id', 'Relazione', state => (state.game?.relations ?? []).map(item => ({ v: item.id, l: `${item.label} (${Math.round(item.value)})` }))), num('value', 'Valore', 0, 100, { integer: true })],
    current: state => ({ id: state.game?.relations?.[0]?.id, value: Math.round(state.game?.relations?.[0]?.value ?? 50) }),
    apply: (state, p) => ({ state: { ...state, game: { ...state.game, relations: state.game.relations.map(item => item.id === p.id ? { ...item, value: p.value } : item) } }, line: 'Relazione modificata.' }) },
  // ---- elezioni ----
  { id: 'election-date', cat: 'elezioni', label: 'Anticipa o sposta un’elezione', help: 'Rifà il calendario di un’elezione in programma: finestra delle candidature, campagna e voto seguono la data scelta (non prima della durata della campagna).',
    needs: state => (state.game?.elections ?? []).some(item => item.status === 'upcoming') ? null : 'Nessuna elezione in programma.',
    fields: [pick('id', 'Elezione', state => (state.game?.elections ?? []).filter(item => item.status === 'upcoming').map(item => ({ v: item.id, l: `${item.label} · ${item.electionDate}` }))), { name: 'date', label: 'Data del voto', type: 'date' }],
    current: state => { const next = (state.game?.elections ?? []).find(item => item.status === 'upcoming'); return { id: next?.id, date: next?.electionDate }; },
    apply: (state, p, ctx) => ({ state: { ...state, game: rescheduleElection(state.game, p.id, p.date, ctx.date) }, line: `Elezione spostata al ${p.date}.` }) },
  // ---- governo ----
  { id: 'government-crisis', cat: 'governo', label: 'Apri una crisi di Governo', help: 'Mette il Governo in crisi come farebbe la maggioranza o l’opposizione: le Camere devono verificare la fiducia.',
    needs: state => state.parliament?.government?.status === 'active' && canManageParliament(state.parliament) ? null : 'Non c’è un Governo in carica da mettere in crisi in questa carriera.', fields: [],
    apply: (state, p, ctx) => ({ state: { ...state, parliament: triggerGovernmentCrisis(state.parliament, ctx.date) }, line: 'Crisi di Governo aperta.' }) },
  { id: 'government-stability', cat: 'governo', label: 'Stabilità del Governo', help: 'Quanto regge la maggioranza (0–100): sotto una soglia i partner chiedono un chiarimento e le crisi diventano possibili.', needs: state => state.parliament?.government ? null : 'Non c’è un Governo.',
    fields: [num('stability', 'Stabilità', 0, 100, { integer: true })], current: state => ({ stability: Math.round(state.parliament?.government?.stability ?? 50) }),
    apply: (state, p) => ({ state: { ...state, parliament: { ...state.parliament, government: { ...state.parliament.government, stability: p.stability } } }, line: 'Stabilità del Governo modificata.' }) },
  { id: 'partner-mood', cat: 'governo', label: 'Umore di un partner di maggioranza', help: 'La soddisfazione di un partner di Governo (0–100): sotto la soglia chiede rimpasti o minaccia l’uscita.', needs: state => Object.keys(state.parliament?.government?.partners ?? {}).length ? null : 'Il Governo non ha partner.',
    fields: [pick('id', 'Partner', state => Object.entries(state.parliament?.government?.partners ?? {}).map(([id, item]) => ({ v: id, l: `${item.name ?? item.label ?? id} (${Math.round(item.satisfaction)})` }))), num('satisfaction', 'Soddisfazione', 0, 100, { integer: true })],
    current: state => { const [id, item] = Object.entries(state.parliament?.government?.partners ?? {})[0] ?? []; return { id, satisfaction: Math.round(item?.satisfaction ?? 50) }; },
    apply: (state, p) => ({ state: { ...state, parliament: changePartner(state.parliament, p.id, p.satisfaction - state.parliament.government.partners[p.id].satisfaction) }, line: 'Umore del partner modificato.' }) },
  // ---- proteste, scioperi, rivoluzione ----
  { id: 'protest-local', cat: 'proteste', label: 'Protesta in un territorio', help: 'Apre una protesta vera in un Comune, una Provincia o una Regione amministrati: causa, luogo, intensità e durata. Compare tra le proteste del mandato, con folla, slogan, risposte ed esiti; resta senza risposta fino alla scadenza.',
    needs: state => activeInstitutions(state).length ? null : 'Serve una carica locale attiva (Comune, Provincia o Regione).',
    fields: [pick('inst', 'Territorio', state => activeInstitutions(state).map(item => ({ v: item.id, l: `${item.name} (${item.kind})` }))), pick('cause', 'Causa', () => PROTEST_CAUSES.map(item => ({ v: item.id, l: item.label }))), pick('setting', 'Luogo', () => Object.entries(PROTEST_SETTINGS).map(([v, item]) => ({ v, l: item.label }))), num('heat', 'Intensità (20–100)', 20, 100, { integer: true }), num('weeks', 'Durata prima della scadenza (settimane)', 1, 26, { integer: true })],
    current: state => ({ inst: activeInstitutions(state)[0]?.id, cause: 'trasporti', setting: 'piazza', heat: 70, weeks: 6 }),
    apply: (state, p, ctx) => {
      const inst = activeInstitutions(state).find(item => item.id === p.inst);
      const made = forceProtest(inst, { causeId: p.cause, settingId: p.setting, heat: p.heat / 100, weeks: p.weeks, date: ctx.date, seed: ctx.seed });
      return { state: { ...state, local: { ...state.local, institutions: state.local.institutions.map(item => item.id === inst.id ? made.inst : item) } }, line: `Protesta a ${inst.name}: ${made.event.title.toLowerCase()} ${made.event.where}.` };
    } },
  { id: 'civic-mobilization', cat: 'proteste', label: 'Sciopero o mobilitazione nazionale', help: 'Un gruppo di interesse si mobilita: il suo atteggiamento crolla, si apre la decisione «in agitazione» (da affrontare entro il termine), la pressione sul sistema sale e il fatto resta nel registro del Cruscotto.', needs: noCivic,
    fields: [pick('group', 'Gruppo', groupOptions), num('severity', 'Gravità (20–100)', 20, 100, { integer: true })], current: () => ({ group: 'sindacati', severity: 60 }),
    apply: (state, p, ctx) => {
      const civic = state.civic, group = civic.groups[p.group];
      const radical = state.radical ?? createRadical({ date: ctx.date, week: ctx.week });
      const next = { ...civic, groups: { ...civic.groups, [p.group]: { ...group, stance: clamp(-p.severity, -100, 100), ignoredWeeks: Math.max(group.ignoredWeeks ?? 0, 7) } }, pending: { kind: 'sciopero', week: ctx.week, group: p.group }, log: [...(civic.log ?? []), { date: ctx.date, kind: 'sciopero', text: `${GROUPS[p.group].label} in piazza: ${GROUPS[p.group].demand}`, moves: { fiducia: -0.6, soddisfazione: -0.4 } }].slice(-40) };
      return { state: { ...state, civic: next, radical: { ...radical, pressure: round1(clamp(radical.pressure + p.severity / 4)) } }, line: `${GROUPS[p.group].label} in agitazione: decisione aperta.` };
    } },
  { id: 'civic-decision', cat: 'proteste', label: 'Apri una decisione civica', help: 'Fa comparire una delle decisioni del livello civico (sciopero, inchiesta, fuga di notizie, riforma della PA, assemblea) per provarne le scelte e gli esiti.', needs: noCivic,
    fields: [pick('kind', 'Decisione', () => Object.keys(CIVIC_DECISIONS).map(v => ({ v, l: v }))), pick('group', 'Gruppo (se riguarda un gruppo)', groupOptions)], current: () => ({ kind: 'riformaPa', group: 'imprese' }),
    apply: (state, p, ctx) => ({ state: { ...state, civic: { ...state.civic, pending: { kind: p.kind, week: ctx.week, group: p.group } } }, line: `Decisione civica aperta: ${p.kind}.` }) },
  { id: 'radical-pressure', cat: 'proteste', label: 'Pressione sul sistema', help: 'La pressione del Paese (0–100) e la legittimità delle istituzioni: oltre la soglia, per settimane di fila, può aprirsi la Rivoluzione.', needs: noGame,
    fields: [num('pressure', 'Pressione', 0, 100, { integer: true }), num('legitimacy', 'Legittimità', 0, 100, { integer: true })],
    current: state => ({ pressure: Math.round(state.radical?.pressure ?? 25), legitimacy: Math.round(state.radical?.legitimacy ?? 60) }),
    apply: (state, p, ctx) => ({ state: { ...state, radical: { ...(state.radical ?? createRadical({ date: ctx.date, week: ctx.week })), pressure: p.pressure, legitimacy: p.legitimacy, hotWeeks: p.pressure >= 68 ? 10 : 0 } }, line: 'Pressione sul sistema modificata.' }) },
  { id: 'radical-episode', cat: 'proteste', label: 'Avvia o cambia fase della Rivoluzione', help: 'Apre l’episodio radicale (scioperi generali, poi crisi costituzionale) con le sue decisioni e gli effetti settimanali sul Paese e sul Governo.', needs: noGame,
    fields: [pick('phase', 'Fase', () => [{ v: 'scioperi', l: 'Scioperi generali' }, { v: 'crisi', l: 'Crisi costituzionale' }])], current: state => ({ phase: state.radical?.episode?.phase ?? 'scioperi' }),
    apply: (state, p, ctx) => { const radical = state.radical ?? createRadical({ date: ctx.date, week: ctx.week }); return { state: { ...state, radical: { ...radical, pressure: Math.max(radical.pressure, 72), episode: { id: radical.episode?.id ?? `rottura-${ctx.week}`, phase: p.phase, since: radical.episode?.since ?? ctx.week, phaseSince: ctx.week, answered: null } } }, line: `Rivoluzione: fase «${p.phase}».` }; } },
  { id: 'radical-restore', cat: 'proteste', label: 'Ripristina la situazione iniziale', help: 'Chiude l’episodio radicale, riporta pressione e legittimità ai valori di partenza e toglie la decisione civica in sospeso.', needs: noGame, fields: [],
    apply: (state, p, ctx) => ({ state: { ...state, radical: { ...(state.radical ?? createRadical({ date: ctx.date, week: ctx.week })), episode: null, pressure: 25, legitimacy: 60, hotWeeks: 0 }, ...(state.civic ? { civic: { ...state.civic, pending: null } } : {}) }, line: 'Situazione iniziale ripristinata.' }) },
  { id: 'movement-stage', cat: 'proteste', label: 'Tappa del movimento', help: 'Sposta il movimento fondato dal giocatore su una delle otto tappe (con i suoi indicatori e le sue decisioni).', needs: state => state.radical?.movement && !state.radical.movement.result ? null : 'Nessun movimento attivo: fondalo dalla pagina Rivoluzione.',
    fields: [pick('stage', 'Tappa', () => STAGE_ORDER.map(v => ({ v, l: v })))], current: state => ({ stage: state.radical?.movement?.stage }),
    apply: (state, p, ctx) => ({ state: { ...state, radical: { ...state.radical, movement: { ...state.radical.movement, stage: p.stage, stageSince: ctx.week, progress: 0, pending: null, blocked: null } } }, line: `Movimento alla tappa «${p.stage}».` }) },
  { id: 'discontent', cat: 'proteste', label: 'Scontento diffuso (provoca proteste vere)', help: 'Porta fiducia, soddisfazione e occupazione sotto le soglie, apre la mobilitazione di un gruppo, alza la pressione sul sistema e — se hai una carica locale — una protesta sul territorio. Tutto verificabile nelle pagine.', needs: state => state.society ? null : 'Il Paese non è ancora simulato.',
    fields: [], apply: (state, p, ctx) => {
      let next = { ...state, society: labSociety(state.society, { trust: 24, satisfaction: 22, inflation: 6.5, unemployment: 12 }) };
      const lines = ['Scontento diffuso'];
      if (next.civic) { const group = 'sindacati'; next = { ...next, civic: { ...next.civic, groups: { ...next.civic.groups, [group]: { ...next.civic.groups[group], stance: -60, ignoredWeeks: 8 } }, pending: next.civic.pending ?? { kind: 'sciopero', week: ctx.week, group }, log: [...(next.civic.log ?? []), { date: ctx.date, kind: 'sciopero', text: 'Sindacati in piazza contro il caro vita.', moves: { fiducia: -0.6, soddisfazione: -0.4 } }].slice(-40) } }; lines.push('sciopero dei sindacati'); }
      const radical = next.radical ?? createRadical({ date: ctx.date, week: ctx.week });
      next = { ...next, radical: { ...radical, pressure: Math.max(radical.pressure, 70) } }; lines.push('pressione sul sistema alta');
      const inst = activeInstitutions(next)[0];
      if (inst) { try { const made = forceProtest(inst, { causeId: inst.kind === 'regione' ? 'sanita' : 'trasporti', heat: 0.75, date: ctx.date, seed: ctx.seed }); next = { ...next, local: { ...next.local, institutions: next.local.institutions.map(item => item.id === inst.id ? made.inst : item) } }; lines.push(`protesta a ${inst.name}`); } catch { /* the cause does not belong to this level */ } }
      return { state: next, line: `${lines.join(', ')}.` };
    } },
  // ---- regime ----
  { id: 'regime-meters', cat: 'regime', label: 'Indicatori del regime', help: 'Legittimità, stabilità, fedeltà, dissenso, opposizione, repressione, risentimento (0–100).', needs: noRegime,
    fields: [num('legitimacy', 'Legittimità', 0, 100, { integer: true }), num('stability', 'Stabilità', 0, 100, { integer: true }), num('loyalty', 'Fedeltà', 0, 100, { integer: true }), num('dissent', 'Dissenso', 0, 100, { integer: true }), num('opposition', 'Opposizione', 0, 100, { integer: true }), num('repression', 'Repressione', 0, 100, { integer: true }), num('resentment', 'Risentimento', 0, 100, { integer: true })],
    current: state => Object.fromEntries(Object.entries(state.regime?.meters ?? {}).map(([k, v]) => [k, Math.round(v)])),
    apply: (state, p) => ({ state: { ...state, regime: labRegimeMeters(state.regime, p) }, line: 'Indicatori del regime modificati.' }) },
  { id: 'regime-decision', cat: 'regime', label: 'Provoca una decisione del regime', help: 'Successione, referendum, costituzione, stretta, elezioni, protesta, golpe, transizione, riordino: la decisione compare come se il regime l’avesse generata.', needs: noRegime,
    fields: [pick('kind', 'Decisione', () => LAB_REGIME_DECISIONS.map(v => ({ v, l: v })))], current: () => ({ kind: 'protesta' }),
    apply: (state, p, ctx) => ({ state: { ...state, regime: labRegimeDecision(state.regime, p.kind, ctx.week) }, line: 'Decisione del regime provocata.' }) },
  { id: 'regime-role', cat: 'regime', label: 'Carica del giocatore nello scenario', help: 'Sovrano, erede, consigliere, vertice, gerarca, ufficiale, oppositore…: cambia chi sei, e con la carica i poteri, le mosse della Home e le attività.', needs: noRegime,
    fields: [pick('role', 'Carica', state => (SCENARIO_ROLES[state.regime?.scenario] ?? Object.keys(REGIME_ROLES)).map(v => ({ v, l: REGIME_ROLES[v].label })))],
    current: state => ({ role: state.regime?.playerRole ?? 'legacy' }),
    apply: (state, p) => {
      const spec = REGIME_ROLES[p.role];
      if (!spec) throw new Error('Carica sconosciuta.');
      const name = state.dataset?.politicians?.find(item => item.id === state.career?.playerId)?.displayName ?? 'Giocatore';
      let regime = { ...state.regime, playerRole: p.role, roleHistory: [...(state.regime.roleHistory ?? []), { date: state.clock?.currentDate ?? null, from: state.regime.playerRole ?? 'legacy', to: p.role, lab: true }] };
      // the head and the heir follow the role: the player wears the crown (or leads) only with a head role, is the heir only as heir
      const wasHead = regime.head?.player, wasHeir = regime.heir?.player;
      if (spec.head) regime = { ...regime, head: { ...regime.head, name, player: true } };
      else if (wasHead) regime = { ...regime, head: { ...regime.head, name: 'Reggente del Consiglio', player: false } };
      if (regime.heir) { if (spec.heir) regime = { ...regime, heir: { ...regime.heir, name, player: true } }; else if (wasHeir) regime = { ...regime, heir: { ...regime.heir, name: 'Erede designato', player: false } }; }
      return { state: { ...state, regime, career: { ...state.career, regimeRole: p.role } }, line: `Carica nello scenario: ${spec.label}.` };
    } },
  { id: 'regime-coup', cat: 'regime', label: 'Fai maturare un colpo di Stato', help: 'Una congiura comincia a maturare con il sostegno scelto (0–100): poi la decisione «golpe» porta al successo, al fallimento o alla trattativa.', needs: noRegime,
    fields: [num('support', 'Sostegno dei militari', 0, 100, { integer: true })], current: () => ({ support: 55 }),
    apply: (state, p, ctx) => ({ state: { ...state, regime: labCoup(state.regime, ctx.week, p.support) }, line: 'Un colpo di Stato sta maturando.' }) },
  { id: 'regime-restore', cat: 'regime', label: 'Ripristina l’ordine costituzionale', help: 'Apre la decisione di riordino (ripristino costituzionale) e porta legittimità e stabilità a livelli di normalità.', needs: noRegime, fields: [],
    apply: (state, p, ctx) => ({ state: { ...state, regime: { ...labRegimeDecision(labRegimeMeters(state.regime, { legitimacy: 65, stability: 65, dissent: 25, repression: 20 }), 'riordino', ctx.week), coup: { ...(state.regime.coup ?? {}), stage: 'none', support: 0 } } }, line: 'Ripristino dell’ordine costituzionale avviato.' }) },
  // ---- società ----
  { id: 'society', cat: 'societa', label: 'Indicatori del Paese', help: 'Fiducia, soddisfazione, partecipazione, disoccupazione e inflazione: gli indicatori che tutti i motori leggono.', needs: state => state.society ? null : 'Il Paese non è ancora simulato.',
    fields: [num('trust', 'Fiducia', 0, 100), num('satisfaction', 'Soddisfazione', 0, 100), num('participation', 'Partecipazione', 0, 100), num('unemployment', 'Disoccupazione %', 0, 40, { step: 0.1 }), num('inflation', 'Inflazione %', -5, 60, { step: 0.1 })],
    current: state => ({ trust: Math.round(state.society?.trust ?? 50), satisfaction: Math.round(state.society?.satisfaction ?? 50), participation: Math.round(state.society?.participation ?? 50), unemployment: state.society?.economy?.unemployment ?? 7, inflation: state.society?.economy?.inflation ?? 2 }),
    apply: (state, p) => ({ state: { ...state, society: labSociety(state.society, p) }, line: 'Indicatori del Paese modificati.' }) },
  { id: 'economy', cat: 'societa', label: 'Economia e conti pubblici', help: 'Crescita (PIL), deficit e debito in % del PIL: i conti che il Governo e il Parlamento devono rispettare.', needs: state => state.society?.economy ? null : 'Il Paese non è ancora simulato.',
    fields: [num('growth', 'Crescita del PIL %', -15, 15, { step: 0.1 }), num('deficit', 'Deficit % PIL', -10, 25, { step: 0.1 }), num('debt', 'Debito % PIL', 10, 300, { step: 0.1 })],
    current: state => ({ growth: state.society?.economy?.growth ?? 0.8, deficit: state.society?.economy?.deficit ?? 3, debt: state.society?.economy?.debt ?? 140 }),
    apply: (state, p) => ({ state: { ...state, society: { ...state.society, economy: { ...state.society.economy, ...p } } }, line: 'Economia modificata.' }) },
  { id: 'civic-group', cat: 'societa', label: 'Atteggiamento di un gruppo di pressione', help: 'Quanto un gruppo (sindacati, imprese, ambientalisti, agricoltori, studenti, pensionati) è ostile (−100) o alleato (+100).', needs: noCivic,
    fields: [pick('group', 'Gruppo', groupOptions), num('stance', 'Atteggiamento', -100, 100, { integer: true })], current: state => ({ group: 'sindacati', stance: Math.round(state.civic?.groups?.sindacati?.stance ?? 0) }),
    apply: (state, p) => ({ state: { ...state, civic: { ...state.civic, groups: { ...state.civic.groups, [p.group]: { ...state.civic.groups[p.group], stance: p.stance } } } }, line: `${GROUPS[p.group].label}: atteggiamento modificato.` }) },
  { id: 'civic-administration', cat: 'societa', label: 'Pubblica amministrazione e controlli', help: 'Efficienza, digitalizzazione, arretrato delle pratiche e pressione dei media sul potere (0–100).', needs: noCivic,
    fields: [num('efficiency', 'Efficienza', 0, 100, { integer: true }), num('digital', 'Digitalizzazione', 0, 100, { integer: true }), num('backlog', 'Arretrato', 0, 100, { integer: true }), num('scrutiny', 'Scrutinio dei media', 0, 100, { integer: true })],
    current: state => ({ efficiency: Math.round(state.civic?.administration?.efficiency ?? 50), digital: Math.round(state.civic?.administration?.digital ?? 30), backlog: Math.round(state.civic?.administration?.backlog ?? 40), scrutiny: Math.round(state.civic?.media?.scrutiny ?? 40) }),
    apply: (state, p) => ({ state: { ...state, civic: { ...state.civic, administration: { ...state.civic.administration, efficiency: p.efficiency, digital: p.digital, backlog: p.backlog }, media: { ...state.civic.media, scrutiny: p.scrutiny } } }, line: 'Amministrazione e controlli modificati.' }) },
  { id: 'civic-media', cat: 'societa', label: 'Media e informazione', help: 'Libertà di stampa e attenzione dei media sul potere (0–100): cambiano le decisioni civiche che si aprono.', needs: noCivic,
    fields: [num('freedom', 'Libertà di stampa', 0, 100, { integer: true }), num('scrutiny', 'Attenzione dei media', 0, 100, { integer: true })],
    current: state => ({ freedom: Math.round(state.civic?.media?.freedom ?? 70), scrutiny: Math.round(state.civic?.media?.scrutiny ?? 50) }),
    apply: (state, p) => ({ state: { ...state, civic: { ...state.civic, media: { ...state.civic.media, freedom: p.freedom, scrutiny: p.scrutiny } } }, line: 'Media e informazione modificati.' }) },
  { id: 'civic-justice', cat: 'societa', label: 'Giustizia e controlli', help: 'Indipendenza, arretrato dei tribunali, vigilanza e inchieste aperte (le inchieste consumano la fiducia finché non si chiudono).', needs: noCivic,
    fields: [num('independence', 'Indipendenza', 0, 100, { integer: true }), num('courtBacklog', 'Arretrato dei tribunali', 0, 100, { integer: true }), num('oversight', 'Vigilanza', 0, 100, { integer: true }), num('openProbes', 'Inchieste aperte', 0, 5, { integer: true })],
    current: state => ({ independence: Math.round(state.civic?.justice?.independence ?? 70), courtBacklog: Math.round(state.civic?.justice?.courtBacklog ?? 50), oversight: Math.round(state.civic?.justice?.oversight ?? 60), openProbes: state.civic?.justice?.openProbes ?? 0 }),
    apply: (state, p) => ({ state: { ...state, civic: { ...state.civic, justice: { ...state.civic.justice, ...p } } }, line: 'Giustizia e controlli modificati.' }) },
  { id: 'civic-participation', cat: 'societa', label: 'Partecipazione dei cittadini', help: 'Partecipazione civica e assemblee tenute: alimentano la fiducia e l’affluenza.', needs: noCivic,
    fields: [num('civic', 'Partecipazione civica', 0, 100, { integer: true }), num('assemblies', 'Assemblee tenute', 0, 99, { integer: true })],
    current: state => ({ civic: Math.round(state.civic?.participation?.civic ?? 50), assemblies: state.civic?.participation?.assemblies ?? 0 }),
    apply: (state, p) => ({ state: { ...state, civic: { ...state.civic, participation: { ...state.civic.participation, civic: p.civic, assemblies: p.assemblies } } }, line: 'Partecipazione modificata.' }) },
  { id: 'regime-court', cat: 'regime', label: 'Sovrano, erede e corte', help: 'Gradimento del Sovrano e dell’erede, tensione tra le fazioni di corte e consenso repubblicano (solo nelle monarchie).', needs: state => state.regime && (state.regime.form === 'monarchia-costituzionale' || state.regime.form === 'monarchia-assoluta') && !state.regime.ended ? null : 'Serve una monarchia in corso.',
    fields: [num('head', 'Gradimento del Sovrano', 0, 100, { integer: true }), num('heir', 'Gradimento dell’erede', 0, 100, { integer: true }), num('factions', 'Fazioni di corte', 0, 100, { integer: true }), num('republicanism', 'Consenso repubblicano', 0, 100, { integer: true })],
    current: state => ({ head: Math.round(state.regime?.head?.approval ?? 60), heir: Math.round(state.regime?.heir?.approval ?? 55), factions: Math.round(state.regime?.courtFactions ?? 40), republicanism: Math.round(state.regime?.republicanism ?? 20) }),
    apply: (state, p) => ({ state: { ...state, regime: { ...state.regime, head: { ...state.regime.head, approval: p.head }, heir: { ...state.regime.heir, approval: p.heir }, courtFactions: p.factions, republicanism: p.republicanism } }, line: 'Corona e corte modificate.' }) },
  // ---- the party, its leaders, the polls, the Government, the laws, the diplomacy, the entitlements and the clock: the situations a tester needs, on the real state ----
  { id: 'party-standing', cat: 'carriera', label: 'Partito: sostegno, grado e coesione', help: 'Il tuo peso nel partito (0–100), il grado interno e la coesione dell’organizzazione: li leggono promozioni, congressi, espulsioni e candidature.',
    needs: state => state.game?.party ? null : 'Il giocatore non ha un partito.',
    fields: [num('support', 'Sostegno interno', 0, 100, { integer: true }), num('rank', 'Grado (0 iscritto … 5 segretario)', 0, 5, { integer: true }), num('cohesion', 'Coesione del partito', 0, 100, { integer: true })],
    current: state => ({ support: Math.round(state.game.party.support ?? 50), rank: state.game.party.rank ?? 0, cohesion: Math.round(state.game.party.org?.cohesion ?? 60) }),
    apply: (state, p) => ({ state: { ...state, game: { ...state.game, party: { ...state.game.party, support: p.support, rank: p.rank, rankTitle: PARTY_RANKS[p.rank]?.title ?? state.game.party.rankTitle, org: state.game.party.org ? { ...state.game.party.org, cohesion: p.cohesion } : state.game.party.org } } }, line: 'Partito modificato.' }) },
  // every office of the career, one tap away: the same facts the engines write when the office is won, so its pages, powers and activities open as in a real mandate
  { id: 'office-set', cat: 'carriera', label: 'Assumi una carica', help: 'Guida di una delle tue amministrazioni, capogruppo, ministro, Presidente del Consiglio o Presidente della Repubblica: si aprono pagine, poteri e attività di quella carica. Per il Consiglio, le Camere e l’Europa si comincia una nuova carriera dal ruolo scelto.',
    needs: state => officesFor(state).length ? null : 'Serve un’amministrazione o un seggio in Parlamento.',
    fields: [pick('office', 'Carica', state => officesFor(state))], current: state => ({ office: officesFor(state)[0]?.v }), apply: (state, p) => takeOffice(state, p.office) },
  { id: 'party-treasury', cat: 'carriera', label: 'Tesoreria del partito', help: 'Il saldo della cassa del partito (può diventare negativo: scattano debiti, sezioni che chiudono e coesione in calo).', needs: state => state.game?.party?.org?.treasury ? null : 'Il partito non ha una tesoreria.',
    fields: [num('balance', 'Saldo (€)', -1e7, 1e9, { integer: true })], current: state => ({ balance: Math.round(state.game.party.org.treasury.balance ?? 0) }),
    apply: (state, p) => ({ state: { ...state, game: { ...state.game, party: { ...state.game.party, org: { ...state.game.party.org, treasury: { ...state.game.party.org.treasury, balance: p.balance } } } } }, line: 'Tesoreria modificata.' }) },
  { id: 'party-cadre', cat: 'carriera', label: 'Dirigenti locali del partito', help: 'Lealtà, ambizione e malcontento di un dirigente locale (0–100): decidono se resta con te, ti sfida o se ne va.', needs: state => (state.game?.party?.life?.cadres ?? []).some(item => !item.player) ? null : 'Il partito non ha ancora dirigenti locali.',
    fields: [pick('id', 'Dirigente', state => (state.game?.party?.life?.cadres ?? []).filter(item => !item.player).slice(0, 60).map(item => ({ v: item.id, l: `${item.name} · ${item.region}` }))), num('loyalty', 'Lealtà', 0, 100, { integer: true }), num('ambition', 'Ambizione', 0, 100, { integer: true }), num('grievance', 'Malcontento', 0, 100, { integer: true })],
    current: state => { const item = (state.game?.party?.life?.cadres ?? []).find(entry => !entry.player); return { id: item?.id, loyalty: Math.round(item?.loyalty ?? 50), ambition: Math.round(item?.ambition ?? 50), grievance: Math.round(item?.grievance ?? 0) }; },
    apply: (state, p) => ({ state: { ...state, game: { ...state.game, party: { ...state.game.party, life: { ...state.game.party.life, cadres: state.game.party.life.cadres.map(item => item.id === p.id ? { ...item, loyalty: p.loyalty, ambition: p.ambition, grievance: p.grievance } : item) } } } }, line: 'Dirigente modificato.' }) },
  { id: 'party-polls', cat: 'elezioni', label: 'Sondaggi: spinta a un partito', help: 'Una spinta nazionale ai sondaggi di un partito (punti per settimana, per alcune settimane): i sondaggi, i seggi stimati e le campagne la leggono davvero.', needs: state => state.world?.parties?.length ? null : 'Il mondo politico non è ancora avviato.',
    fields: [pick('partyId', 'Partito', state => (state.world?.parties ?? []).filter(item => item.active !== false).map(item => ({ v: item.id, l: `${item.abbreviation ?? item.label}${item.isPlayer ? ' · tuo' : ''}` }))), num('delta', 'Punti (−10 … +10)', -10, 10), num('weeks', 'Settimane', 1, 26, { integer: true })],
    current: state => ({ partyId: (state.world?.parties ?? []).find(item => item.isPlayer)?.id, delta: 3, weeks: 8 }),
    apply: (state, p, ctx) => ({ state: { ...state, world: { ...state.world, effects: [...(state.world.effects ?? []), { id: `lab-${ctx.week}-${(state.world.effects ?? []).length}`, scope: 'national', remaining: p.weeks, total: p.weeks, source: 'test-lab', partyId: p.partyId, delta: p.delta, unscaled: true, label: 'Spinta del Test Lab', cause: 'test-lab' }] } }, line: `Spinta ai sondaggi: ${p.delta > 0 ? '+' : ''}${p.delta} punti per ${p.weeks} settimane.` }) },
  { id: 'election-open', cat: 'elezioni', label: 'Apri subito le candidature', help: 'Porta la finestra di un’elezione in programma a oggi: candidature aperte, campagna e voto nelle settimane seguenti.', needs: state => (state.game?.elections ?? []).some(item => item.status === 'upcoming') ? null : 'Nessuna elezione in programma.',
    fields: [pick('id', 'Elezione', state => (state.game?.elections ?? []).filter(item => item.status === 'upcoming').map(item => ({ v: item.id, l: `${item.label} · ${item.electionDate}` })))], current: state => ({ id: (state.game?.elections ?? []).find(item => item.status === 'upcoming')?.id }),
    apply: (state, p, ctx) => { const day = 86400000; const at = days => new Date(Date.parse(`${ctx.date}T12:00:00Z`) + days * day).toISOString().slice(0, 10); return { state: { ...state, game: { ...state.game, elections: state.game.elections.map(item => item.id === p.id ? { ...item, status: 'open', windowOpensAt: ctx.date, windowClosesAt: at(14), electionDate: at(49), early: true } : item) } }, line: 'Candidature aperte da oggi.' }; } },
  { id: 'minister-mood', cat: 'governo', label: 'Un ministro: lealtà e competenza', help: 'La lealtà e la competenza di un ministro (0–100): sotto soglia diventa un problema per il Governo e per i dossier.', needs: state => (state.parliament?.government?.ministers ?? []).some(item => !item.endedAt) ? null : 'Non ci sono ministri in carica.',
    fields: [pick('id', 'Ministro', state => (state.parliament?.government?.ministers ?? []).filter(item => !item.endedAt).map(item => ({ v: item.id, l: `${item.portfolio}${item.playerAppointed ? ' · tuo' : ''}` }))), num('loyalty', 'Lealtà', 0, 100, { integer: true }), num('competence', 'Competenza', 0, 100, { integer: true })],
    current: state => { const item = (state.parliament?.government?.ministers ?? []).find(entry => !entry.endedAt); return { id: item?.id, loyalty: Math.round(item?.loyalty ?? 60), competence: Math.round(item?.competence ?? 60) }; },
    apply: (state, p) => ({ state: { ...state, parliament: { ...state.parliament, government: { ...state.parliament.government, ministers: state.parliament.government.ministers.map(item => item.id === p.id ? { ...item, loyalty: p.loyalty, competence: p.competence } : item) } } }, line: 'Ministro modificato.' }) },
  { id: 'law-stage', cat: 'governo', label: 'Una legge: porta il voto a questa settimana', help: 'Sposta una legge aperta alla fase scelta e fissa il passo successivo a oggi: alla prossima settimana la votazione si svolge davvero, con i gruppi e le assenze del momento.', needs: state => (state.parliament?.laws ?? []).some(item => !['approved', 'rejected', 'lapsed'].includes(item.stage)) ? null : 'Non ci sono leggi aperte.',
    fields: [pick('id', 'Legge', state => (state.parliament?.laws ?? []).filter(item => !['approved', 'rejected', 'lapsed'].includes(item.stage)).map(item => ({ v: item.id, l: item.title.slice(0, 70) }))), pick('stage', 'Fase', () => [{ v: 'commission', l: 'Commissione' }, { v: 'amendments', l: 'Emendamenti' }, { v: 'final-vote', l: 'Voto finale' }])],
    current: state => ({ id: (state.parliament?.laws ?? []).find(item => !['approved', 'rejected', 'lapsed'].includes(item.stage))?.id, stage: 'final-vote' }),
    apply: (state, p, ctx) => ({ state: { ...state, parliament: { ...state.parliament, laws: state.parliament.laws.map(item => item.id === p.id ? { ...item, stage: p.stage, status: p.stage, stageSince: ctx.date, nextStepAt: ctx.date } : item) } }, line: 'Legge portata al voto.' }) },
  { id: 'diplomacy-country', cat: 'governo', label: 'Diplomazia: rapporto con un Paese', help: 'Relazione, fiducia e tensione con un Paese (0–100): le crisi, i vertici e i trattati leggono questi numeri.', needs: state => state.diplomacy?.countries ? null : 'La diplomazia non è ancora attiva.',
    fields: [pick('id', 'Paese', state => Object.keys(state.diplomacy?.countries ?? {}).map(id => ({ v: id, l: id.replace(/-/g, ' ') }))), num('relation', 'Relazione', 0, 100, { integer: true }), num('trust', 'Fiducia', 0, 100, { integer: true }), num('tension', 'Tensione', 0, 100, { integer: true })],
    current: state => { const id = Object.keys(state.diplomacy?.countries ?? {})[0]; const item = state.diplomacy?.countries?.[id] ?? {}; return { id, relation: Math.round(item.relation ?? 50), trust: Math.round(item.trust ?? 50), tension: Math.round(item.tension ?? 0) }; },
    apply: (state, p) => ({ state: { ...state, diplomacy: { ...state.diplomacy, countries: { ...state.diplomacy.countries, [p.id]: { ...state.diplomacy.countries[p.id], relation: p.relation, trust: p.trust, tension: p.tension } } } }, line: 'Rapporto con il Paese modificato.' }) },
  { id: 'diplomacy-eu', cat: 'governo', label: 'Unione europea: credibilità e condizionalità', help: 'La posizione dell’Italia in Europa (0–100) e il peso delle condizioni sui fondi (0–100).', needs: state => state.diplomacy?.eu ? null : 'La diplomazia non è ancora attiva.',
    fields: [num('standing', 'Credibilità', 0, 100, { integer: true }), num('conditionality', 'Condizionalità', 0, 100, { integer: true })], current: state => ({ standing: Math.round(state.diplomacy?.eu?.standing ?? 55), conditionality: Math.round(state.diplomacy?.eu?.conditionality ?? 0) }),
    apply: (state, p) => ({ state: { ...state, diplomacy: { ...state.diplomacy, eu: { ...state.diplomacy.eu, standing: p.standing, conditionality: p.conditionality } } }, line: 'Posizione europea modificata.' }) },
  // ---- the shop: a SIMULATED unlock of this browser (never a purchase, never sent to the account or to the server; it vanishes when the lab save is left) ----
  { id: 'entitlement', cat: 'negozio', label: 'Sblocchi del negozio (simulati)', help: 'Attiva o disattiva uno sblocco solo in questo browser per provare le schermate: non è un acquisto, non tocca l’account e non arriva al server.', exec: 'client', needs: noGame,
    fields: [pick('key', 'Sblocco', () => LAB_ENTITLEMENTS.map(([v, l]) => ({ v, l }))), pick('on', 'Attivo', yesNo)], current: state => ({ key: 'adfree', on: state.lab?.entitlements?.adfree ? 'si' : 'no' }),
    apply: (state, p) => ({ state: { ...state, lab: { ...state.lab, entitlements: { ...(state.lab?.entitlements ?? {}), [p.key]: p.on === 'si' } } }, line: `Sblocco «${p.key}» ${p.on === 'si' ? 'attivato' : 'disattivato'} (simulato).` }) },
  // ---- scenari personalizzati: situazioni di partenza coerenti, composte con gli stessi comandi (ognuna dice che cosa ha potuto applicare e che cosa no) ----
  // ---- politici, leggi dopo il voto, vita personale ----
  { id: 'person-set', cat: 'carriera', label: 'Un politico del partito', help: 'Legame, rancore, avanzamento verso l’ambizione, popolarità, ruolo e ambizione di una persona del partito: la sua memoria registra il cambiamento.', needs: noGame,
    fields: [pick('id', 'Persona', state => (state.people?.people ?? []).filter(item => item.status === 'attivo').map(item => ({ v: item.id, l: `${item.name} · ${item.role}` }))), num('bond', 'Legame', 0, 100, { integer: true }), num('grievance', 'Rancore', 0, 100, { integer: true }), num('progress', 'Avanzamento', 0, 100, { integer: true }), num('popularity', 'Popolarità', 0, 100, { integer: true }),
      pick('role', 'Ruolo', () => ['collega', 'rivale', 'mentore', 'alleato', 'dirigente'].map(v => ({ v, l: v }))), pick('ambition', 'Ambizione', () => Object.keys(AMBITIONS).map(v => ({ v, l: AMBITIONS[v].label })))],
    current: state => { const person = (state.people?.people ?? []).find(item => item.status === 'attivo'); return person ? { id: person.id, bond: Math.round(person.bond), grievance: Math.round(person.grievance), progress: Math.round(person.progress), popularity: Math.round(person.popularity), role: person.role, ambition: person.ambition } : {}; },
    apply: (state, p, ctx) => {
      const base = state.people ?? createPeople({ seed: `${state.career?.id ?? 'lab'}|persone`, week: ctx.week, rand: () => 0.5 });
      const person = base.people.find(item => item.id === p.id);
      if (!person) throw new Error('Persona sconosciuta.');
      const next = { ...person, bond: p.bond, grievance: p.grievance, progress: p.progress, popularity: p.popularity, role: p.role, ambition: p.ambition, memory: [{ week: ctx.week, date: ctx.date, text: 'Qualcosa è cambiato tra voi.', tone: p.grievance > person.grievance ? 'bad' : 'good', weight: 1 }, ...person.memory].slice(0, 10) };
      return { state: { ...state, people: { ...base, people: base.people.map(item => item.id === p.id ? next : item) } }, line: `${person.name}: legame ${p.bond}, rancore ${p.grievance}.` };
    } },
  { id: 'law-cycle-set', cat: 'governo', label: 'Fase di una legge dopo il voto', help: 'Porta una legge approvata a una fase del ciclo (promulgazione, decreti, attuazione, risultati) con i decreti fermi o meno; a «risultati» il verdetto arriva alla prossima settimana.', needs: state => state.lawCycle?.items?.some(item => !item.outcome) ? null : 'Nessuna legge in attuazione: servono leggi approvate.',
    fields: [pick('id', 'Legge', state => (state.lawCycle?.items ?? []).filter(item => !item.outcome).map(item => ({ v: item.lawId, l: item.title }))), pick('stage', 'Fase', () => LAW_STAGES.map(v => ({ v, l: v }))), pick('stalled', 'Decreti fermi', () => [{ v: 'no', l: 'No' }, { v: 'si', l: 'Sì' }])],
    current: state => { const item = (state.lawCycle?.items ?? []).find(entry => !entry.outcome); return item ? { id: item.lawId, stage: item.stage, stalled: item.issue ? 'si' : 'no' } : {}; },
    apply: (state, p, ctx) => {
      const cycle = state.lawCycle ?? createLawCycle();
      const item = cycle.items.find(entry => entry.lawId === p.id);
      if (!item) throw new Error('Legge sconosciuta.');
      const next = { ...item, stage: p.stage, stageSince: ctx.week, due: ctx.week + 1, issue: p.stage === 'decreti' && p.stalled === 'si' ? 'decreti-fermi' : null, log: [{ week: ctx.week, date: ctx.date, text: `Fase portata a «${p.stage}» dal Test Lab.` }, ...item.log].slice(0, 8) };
      return { state: { ...state, lawCycle: { ...cycle, items: cycle.items.map(entry => entry.lawId === p.id ? next : entry) } }, line: `“${item.title}”: fase ${p.stage}.` };
    } },
  { id: 'personal-set', cat: 'carriera', label: 'Vita personale', help: 'Accende la vita personale (facoltativa) e ne porta salute, stress, famiglia e amici ai valori scelti; con un valore estremo alla prossima settimana può arrivare una scelta.', needs: noGame,
    fields: [pick('on', 'Stato', () => [{ v: 'si', l: 'Accesa' }, { v: 'no', l: 'Spenta' }]), num('health', 'Salute', 0, 100, { integer: true }), num('stress', 'Stress', 0, 100, { integer: true }), num('family', 'Famiglia', 0, 100, { integer: true }), num('friends', 'Amici', 0, 100, { integer: true })],
    current: state => ({ on: state.personal?.enabled ? 'si' : 'no', health: Math.round(state.personal?.health ?? 78), stress: Math.round(state.personal?.stress ?? 28), family: Math.round(state.personal?.family ?? 68), friends: Math.round(state.personal?.friends ?? 55) }),
    apply: (state, p, ctx) => {
      const base = state.personal ?? createPersonal({ week: ctx.week, date: ctx.date, rand: () => 0.5 });
      return { state: { ...state, personal: { ...base, enabled: p.on === 'si', since: base.since ?? ctx.date, health: p.health, stress: p.stress, family: p.family, friends: p.friends, lastEvent: -99 } }, line: `Vita personale ${p.on === 'si' ? 'accesa' : 'spenta'}: salute ${p.health}, stress ${p.stress}.` };
    } },
  { id: 'figure-set', cat: 'carriera', label: 'Un politico di un altro partito', help: 'Ruolo (leader, capogruppo, figura emergente, ex leader), popolarità, lealtà al partito, legame e rancore verso di te di una figura di un altro partito: cambia chi guida, chi è ostile al tuo Governo, chi sta in cima alla sua lista.',
    fields: [pick('id', 'Politico', state => (ensureFigures(state.people, state.world, { week: 1, rand: () => 0.5 })?.figures ?? []).filter(item => item.status === 'attivo').map(item => ({ v: item.id, l: `${item.name} · ${FIGURE_ROLES[item.role] ?? item.role} · ${(state.world?.parties ?? []).find(party => party.id === item.partyId)?.abbreviation ?? item.partyId}` }))), pick('role', 'Ruolo', () => Object.entries(FIGURE_ROLES).map(([v, l]) => ({ v, l }))), num('popularity', 'Popolarità', 0, 100, { int: true }), num('loyalty', 'Lealtà al partito', 0, 100, { int: true }), num('bond', 'Legame con te', 0, 100, { int: true }), num('grievance', 'Rancore verso di te', 0, 100, { int: true })],
    current: state => { const f = (state.people?.figures ?? []).find(item => item.status === 'attivo'); return f ? { id: f.id, role: f.role, popularity: Math.round(f.popularity), loyalty: Math.round(f.loyalty), bond: Math.round(f.bond), grievance: Math.round(f.grievance) } : { role: 'leader', popularity: 60, loyalty: 70, bond: 50, grievance: 5 }; },
    apply: (state, p, ctx) => {
      if (!state.world) throw new Error('Il mondo politico non è ancora stato creato: avanza di una settimana.');
      const base = ensureFigures(state.people ?? createPeople({ seed: `${state.career?.id ?? 'lab'}|persone`, week: ctx.week, rand: () => 0.5 }), state.world, { week: ctx.week, rand: () => 0.5 });
      const figure = base.figures.find(item => item.id === p.id) ?? base.figures[0];
      if (!figure) throw new Error('Nessuna figura disponibile.');
      const figures = base.figures.map(item => item.id === figure.id ? { ...item, role: p.role, popularity: p.popularity, loyalty: p.loyalty, bond: p.bond, grievance: p.grievance, memory: [{ week: ctx.week, date: ctx.date, text: 'Qualcosa è cambiato (Test Lab).', tone: 'neutral' }, ...item.memory].slice(0, 8) } : p.role === 'leader' && item.partyId === figure.partyId && item.role === 'leader' ? { ...item, role: 'ex-leader' } : item);
      return { state: { ...state, people: { ...base, figures } }, line: `${figure.name}: ${FIGURE_ROLES[p.role]}, legame ${p.bond}, rancore ${p.grievance}.` };
    } },
  { id: 'list-compose', cat: 'elezioni', label: 'Componi la lista del partito', help: 'Il partito compone ORA la sua lista per la prossima elezione (le persone con ambizione, legame e popolarità decidono l’ordine): si vede nella pagina Persone e liste e pesa sul risultato.',
    needs: state => state.game?.party ? null : 'Serve un partito.',
    fields: [pick('electionId', 'Elezione', state => (state.game?.elections ?? []).filter(item => ['upcoming', 'open'].includes(item.status)).map(item => ({ v: item.id, l: item.label ?? item.type })))],
    current: state => ({ electionId: (state.game?.elections ?? []).find(item => ['upcoming', 'open'].includes(item.status))?.id }),
    apply: (state, p, ctx) => {
      const election = (state.game?.elections ?? []).find(item => item.id === p.electionId);
      if (!election) throw new Error('Elezione sconosciuta.');
      const people = state.people ?? createPeople({ seed: `${state.career?.id ?? 'lab'}|persone`, week: ctx.week, rand: () => 0.5 });
      const list = composePartyList({ people, election, party: state.game.party, size: election.type === 'politiche' ? 8 : 6, seed: `${election.id}|lab|${ctx.week}`, playerName: state.career?.firstName ?? 'Tu' });
      return { state: { ...state, people, game: { ...state.game, party: { ...state.game.party, lists: { ...(state.game.party.lists ?? {}), [election.type]: list } } } }, line: `Lista composta per ${election.label ?? election.type}: il tuo posto è ${list.playerPosition ?? 'fuori'}.` };
    } },
  { id: 'seats-set', cat: 'elezioni', label: 'Seggi di un gruppo in Aula', help: 'Fissa i seggi di un gruppo parlamentare in una Camera (come dopo un’elezione): cambiano la maggioranza, i voti in Aula e la soglia del Governo.',
    needs: state => state.parliament ? null : 'Serve il Parlamento.',
    fields: [pick('chamber', 'Camera', () => [{ v: 'camera', l: 'Camera' }, { v: 'senato', l: 'Senato' }]), pick('groupId', 'Gruppo', state => (state.parliament?.chambers?.camera?.groups ?? []).map(item => ({ v: item.groupId, l: item.officialName ?? item.groupId }))), num('seats', 'Seggi', 0, 400, { int: true })],
    current: state => { const g = state.parliament?.chambers?.camera?.groups?.[0]; return { chamber: 'camera', groupId: g?.groupId, seats: g?.simulatedSeats ?? 0 }; },
    apply: (state, p) => {
      const chamber = state.parliament?.chambers?.[p.chamber];
      const group = chamber?.groups.find(item => item.groupId === p.groupId) ?? chamber?.groups.find(item => item.officialName === (state.parliament.chambers.camera.groups.find(g => g.groupId === p.groupId)?.officialName));
      if (!group) throw new Error('Gruppo non presente in questa Camera.');
      return { state: { ...state, parliament: { ...state.parliament, chambers: { ...state.parliament.chambers, [p.chamber]: { ...chamber, groups: chamber.groups.map(item => item === group ? { ...item, simulatedSeats: p.seats } : item) } } } }, line: `${group.officialName ?? group.groupId}: ${p.seats} seggi (${p.chamber}).` };
    } },
  { id: 'people-dissent', cat: 'governo', label: 'Franchi tiratori del tuo gruppo', help: 'Quanti del tuo gruppo, per rancore, votano contro la linea del gruppo nelle prossime votazioni in Aula (si ricalcola dalle persone a ogni settimana).',
    needs: state => state.parliament ? null : 'Serve il Parlamento.', fields: [num('count', 'Quanti', 0, 12, { int: true })], current: state => ({ count: state.parliament?.peopleDissent?.count ?? 0 }),
    apply: (state, p) => ({ state: { ...state, parliament: { ...state.parliament, peopleDissent: p.count ? { count: p.count, names: Array.from({ length: p.count }, (_, i) => `Dissidente ${i + 1}`) } : null } }, line: `${p.count} dissidenti nel tuo gruppo.` }) },
  { id: 'eu-directive', cat: 'governo', label: 'Una direttiva europea o un’infrazione', help: 'Aggiunge una direttiva da recepire con la scadenza scelta, oppure apre subito una procedura d’infrazione allo stadio scelto (alla sanzione il deficit cresce ogni settimana).',
    fields: [pick('topic', 'Direttiva', () => DIRECTIVE_TOPICS.map(item => ({ v: item.id, l: item.label }))), num('weeks', 'Settimane alla scadenza', 0, 60, { int: true }), pick('stage', 'Infrazione', () => [{ v: '-1', l: 'nessuna (solo la direttiva)' }, ...INFRINGEMENT_STAGES.map(([v, l], i) => ({ v: String(i), l }))])],
    current: () => ({ topic: DIRECTIVE_TOPICS[0].id, weeks: 20, stage: '-1' }),
    apply: (state, p, ctx) => {
      const d = normalizeEu(state.diplomacy ?? createDiplomacy({ date: ctx.date, week: ctx.week, seed: state.career?.id ?? 'lab' }), state.career?.id ?? 'lab');
      const eu = structuredClone(d.eu), topic = DIRECTIVE_TOPICS.find(item => item.id === p.topic), stage = Number(p.stage);
      eu.seq += 1; const id = `direttiva-lab-${ctx.week}-${eu.seq}`;
      eu.directives.push({ id, topic: topic.id, label: topic.label, area: topic.area, adoptedWeek: ctx.week, deadline: ctx.week + (stage >= 0 ? 0 : p.weeks), status: stage >= 0 ? 'in-ritardo' : 'da-recepire', progress: 0 });
      if (stage >= 0) eu.infringements.push({ id: `infrazione-lab-${ctx.week}-${eu.seq}`, directiveId: id, label: topic.label, stage, openedWeek: ctx.week, stageWeek: ctx.week, status: 'aperta' });
      return { state: { ...state, diplomacy: { ...d, eu } }, line: stage >= 0 ? `Infrazione aperta (${INFRINGEMENT_STAGES[stage][1]}): ${topic.label}.` : `Direttiva da recepire entro ${p.weeks} settimane: ${topic.label}.` };
    } },
  { id: 'eu-programme', cat: 'governo', label: 'Un programma europeo', help: 'Avanzamento degli obiettivi, settimane alla prossima tranche e sospensione di un programma (piano di ripresa, coesione, agricoltura): alla tranche crescono crescita e conti.',
    fields: [pick('id', 'Programma', () => Object.entries(EU_PROGRAMMES).map(([v, spec]) => ({ v, l: spec.label }))), num('milestone', 'Obiettivi raggiunti', 0, 100, { int: true }), num('inWeeks', 'Settimane alla tranche', 0, 52, { int: true }), pick('suspended', 'Sospeso', () => [{ v: 'no', l: 'no' }, { v: 'si', l: 'sì' }]), num('conditionality', 'Condizionalità', 0, 100, { int: true })],
    current: state => { const eu = state.diplomacy?.eu; const p = eu?.programmes?.ripresa; return { id: 'ripresa', milestone: Math.round(p?.milestone ?? 60), inWeeks: 2, suspended: p?.suspended ? 'si' : 'no', conditionality: Math.round(eu?.conditionality ?? 0) }; },
    apply: (state, p, ctx) => {
      const d = normalizeEu(state.diplomacy ?? createDiplomacy({ date: ctx.date, week: ctx.week, seed: state.career?.id ?? 'lab' }), state.career?.id ?? 'lab');
      const eu = structuredClone(d.eu);
      eu.programmes[p.id] = { ...eu.programmes[p.id], milestone: p.milestone, nextWeek: ctx.week + p.inWeeks, suspended: p.suspended === 'si' };
      eu.conditionality = p.conditionality;
      return { state: { ...state, diplomacy: { ...d, eu } }, line: `${EU_PROGRAMMES[p.id].label}: obiettivi ${p.milestone}, tranche tra ${p.inWeeks} settimane${p.suspended === 'si' ? ', sospeso' : ''}.` };
    } },
  { id: 'news-fact', cat: 'societa', label: 'Una notizia o un evento', help: 'Mette nella cronaca di questa settimana un fatto con titolo e tono scelti: arriva nel notiziario, nelle reazioni del mondo politico e nel registro.',
    fields: [{ name: 'title', label: 'Titolo', type: 'text', max: 90 }, pick('tone', 'Tono', () => [{ v: 'good', l: 'buona notizia' }, { v: 'neutral', l: 'neutra' }, { v: 'bad', l: 'cattiva notizia' }]), pick('scope', 'Ambito', () => [{ v: 'nazionale', l: 'nazionale' }, { v: 'locale', l: 'locale' }])],
    current: () => ({ title: 'Sciopero nazionale dei trasporti', tone: 'bad', scope: 'nazionale' }),
    apply: (state, p, ctx) => {
      if (!state.world) throw new Error('Il mondo politico non è ancora stato creato: avanza di una settimana.');
      const title = String(p.title || 'Un fatto del giorno').slice(0, 90);
      const event = { id: `lab-fatto-${ctx.week}-${(state.world.events ?? []).length}`, week: state.world.week, date: ctx.date, tone: p.tone, lines: [], source: 'simulation', kind: 'evento', eventId: 'lab', icon: 'news', scope: p.scope, title, body: 'Fatto inserito dal Test Lab (simulazione).', reactable: false };
      return { state: { ...state, world: { ...state.world, events: [...(state.world.events ?? []), event] } }, line: `Notizia in cronaca: ${title}.` };
    } },
  { id: 'country-scene', cat: 'scenari', label: 'Una scena del Paese', help: 'Apre subito una scena civica (audizione, incontro con un gruppo, assemblea) o del regime (colpo di Stato, piazza, trattativa, crisi a palazzo), senza costo né attesa: le scelte cambiano davvero gli indicatori.',
    needs: state => state.game ? null : 'Serve una carriera.',
    fields: [pick('kind', 'Scena', () => Object.entries(COUNTRY_SCENES).map(([v, spec]) => ({ v, l: `${spec.title} (${spec.family})` })))], current: () => ({ kind: 'assemblea' }),
    apply: (state, p, ctx) => ({ state: { ...state, countryScene: startCountryScene(p.kind, { week: ctx.week, date: ctx.date, civic: state.civic, groups: GROUPS }) }, line: `Scena aperta: ${COUNTRY_SCENES[p.kind].title}.` }) },
  { id: 'cinematic', cat: 'scenari', label: 'Una cinematica', help: 'Mostra subito una cerimonia (incoronazione, successione, giuramento, insediamento) con il nome scelto: non cambia nulla nel gioco, si può saltare.',
    fields: [pick('kind', 'Cerimonia', () => Object.entries(CINEMATICS).map(([v, spec]) => ({ v, l: spec.title }))), { name: 'name', label: 'Nome', type: 'text', max: 40 }], current: () => ({ kind: 'incoronazione', name: 'Vittoria II' }),
    apply: (state, p, ctx) => { const shot = cinematicOf(p.kind, String(p.name || 'Il protagonista').slice(0, 40), ctx.date); return { state: { ...state, cinematics: [...(state.cinematics ?? []), shot].slice(-3) }, line: `Cinematica: ${shot.title}.` }; } },
  { id: 'party-congress', cat: 'carriera', label: 'Congresso o scissione di un partito', help: 'Fa accadere ORA un congresso (con cambio di leadership o con esito libero) o la scissione della minoranza interna di un partito del mondo politico: notizie, legami e sondaggi lo leggono.', needs: state => state.world?.parties?.length ? null : 'Il mondo politico non è ancora avviato.',
    fields: [pick('partyId', 'Partito', state => (state.world?.parties ?? []).filter(item => item.active !== false && !item.isPlayer).map(item => ({ v: item.id, l: item.abbreviation ?? item.label }))), pick('kind', 'Che cosa accade', () => [{ v: 'leadership', l: 'Congresso: cambia la leadership' }, { v: 'congresso', l: 'Congresso: esito libero' }, { v: 'scissione', l: 'Scissione della minoranza' }])],
    current: state => ({ partyId: largestOtherParty(state.world)?.id, kind: 'leadership' }),
    apply: (state, p, ctx) => { const party = state.world.parties.find(item => item.id === p.partyId); return { state: { ...state, world: forcePartyEvent(state.world, { partyId: p.partyId, kind: p.kind, date: ctx.date }) }, line: `${p.kind === 'scissione' ? 'Scissione' : 'Congresso'} in ${party?.label ?? p.partyId}.` }; } },
  { id: 'preset-early-elections', cat: 'scenari', label: 'Elezioni anticipate', help: 'La prossima elezione si sposta fra circa cinque mesi e la maggioranza è già in affanno: campagna vicina, Governo debole.', needs: noGame, fields: [],
    apply: (state, p, ctx) => preset(state, ctx, 'Elezioni anticipate', [['election-date', state => { const next = (state.game?.elections ?? []).find(item => item.status === 'upcoming'); return next ? { id: next.id, date: addDays(ctx.date, 150) } : null; }], ['government-stability', { stability: 32 }]]) },
  { id: 'preset-fallen-government', cat: 'scenari', label: 'Governo caduto', help: 'Il Governo è in crisi aperta e la sua stabilità è al minimo: si apre la strada a consultazioni e a un nuovo esecutivo.', needs: noGame, fields: [],
    apply: (state, p, ctx) => preset(state, ctx, 'Governo caduto', [['government-stability', { stability: 12 }], ['government-crisis', {}]]) },
  { id: 'preset-no-majority', cat: 'scenari', label: 'Parlamento senza maggioranza', help: 'I partner di Governo sono scontenti e la maggioranza regge a stento: ogni voto può diventare un problema.', needs: noGame, fields: [],
    apply: (state, p, ctx) => preset(state, ctx, 'Parlamento senza maggioranza', [['government-stability', { stability: 18 }], ...Object.keys(state.parliament?.government?.partners ?? {}).map(id => ['partner-mood', { id, satisfaction: 18 }])]) },
  { id: 'preset-economic-crisis', cat: 'scenari', label: 'Crisi economica', help: 'Recessione, deficit alto, debito pesante, disoccupazione e prezzi in salita, fiducia e soddisfazione in calo, pressione sul sistema alta.', needs: noGame, fields: [],
    apply: (state, p, ctx) => preset(state, ctx, 'Crisi economica', [['economy', { growth: -4.2, deficit: 8.5, debt: 168 }], ['society', { trust: 30, satisfaction: 28, unemployment: 14, inflation: 8.5 }], ['radical-pressure', { pressure: 70, legitimacy: 52 }]]) },
  { id: 'preset-revolution', cat: 'scenari', label: 'Rivoluzione in corso', help: 'Scontento diffuso, pressione alta, scioperi generali aperti e fiducia ai minimi: l’episodio radicale parte subito, con le sue decisioni.', needs: noGame, fields: [],
    apply: (state, p, ctx) => preset(state, ctx, 'Rivoluzione in corso', [['society', { trust: 18, satisfaction: 20, unemployment: 15, inflation: 9 }], ['radical-pressure', { pressure: 88, legitimacy: 30 }], ['radical-episode', { phase: 'scioperi' }], ['civic-decision', { kind: 'sciopero', group: 'sindacati' }], ['government-stability', { stability: 22 }]]) },
  { id: 'preset-national-protests', cat: 'scenari', label: 'Proteste in tutto il Paese', help: 'Scontento diffuso con mobilitazione dei gruppi di pressione e una protesta locale aperta: le piazze si riempiono nelle prossime settimane.', needs: noGame, fields: [],
    apply: (state, p, ctx) => preset(state, ctx, 'Proteste in tutto il Paese', [['discontent', {}], ['protest-local', state => state.game?.office ? {} : null]]) },
  { id: 'preset-party-split', cat: 'scenari', label: 'Scissione di un partito', help: 'Il primo partito che non è il tuo si spacca: la minoranza interna fonda una nuova forza, la maggioranza perde voti in aula e i sondaggi si ricompongono.', needs: noGame, fields: [],
    apply: (state, p, ctx) => preset(state, ctx, 'Scissione di un partito', [['party-congress', state => { const party = largestOtherParty(state.world); return party ? { partyId: party.id, kind: 'scissione' } : null; }], ['government-stability', state => state.parliament?.government ? { stability: Math.min(40, state.parliament.government.stability ?? 40) } : null]]) },
  { id: 'preset-leadership-change', cat: 'scenari', label: 'Cambio di leadership', help: 'Il primo partito che non è il tuo cambia segreteria e linea: alleanze e strategie si rimettono in moto, i partner di Governo chiedono garanzie.', needs: noGame, fields: [],
    apply: (state, p, ctx) => preset(state, ctx, 'Cambio di leadership', [['party-congress', state => { const party = largestOtherParty(state.world); return party ? { partyId: party.id, kind: 'leadership' } : null; }], ...Object.keys(state.parliament?.government?.partners ?? {}).slice(0, 2).map(id => ['partner-mood', { id, satisfaction: 35 }])]) },
  { id: 'preset-institutional-crisis', cat: 'scenari', label: 'Crisi istituzionale', help: 'Scontro tra poteri: inchieste aperte, magistratura e Governo ai ferri corti, legittimità in calo e maggioranza fragile; nei regimi alternativi crollano stabilità e legittimità.', needs: noGame, fields: [],
    apply: (state, p, ctx) => preset(state, ctx, 'Crisi istituzionale', [['government-stability', { stability: 24 }], ['radical-pressure', { pressure: 58, legitimacy: 40 }], ['civic-justice', state => state.civic ? { openProbes: 3, independence: 52 } : null], ['regime-meters', state => state.regime ? { legitimacy: 30, stability: 28 } : null]]) },
  { id: 'preset-coup', cat: 'scenari', label: 'Colpo di Stato alle porte', help: 'Nei regimi alternativi: legittimità e stabilità basse, dissenso e opposizione alti, una congiura dei militari matura e la decisione «golpe» è sul tavolo.', needs: noRegime, fields: [],
    apply: (state, p, ctx) => preset(state, ctx, 'Colpo di Stato alle porte', [['regime-meters', { legitimacy: 24, stability: 26, loyalty: 35, dissent: 78, opposition: 70, repression: 55, resentment: 72 }], ['regime-coup', { support: 72 }], ['regime-decision', { kind: 'golpe' }]]) },
  { id: 'preset-regime-crisis', cat: 'scenari', label: 'Crisi del regime', help: 'Nei regimi alternativi: gli indicatori crollano e il regime sta per cambiare forma; una decisione di transizione aspetta una risposta.', needs: noRegime, fields: [],
    apply: (state, p, ctx) => preset(state, ctx, 'Crisi del regime', [['regime-meters', { legitimacy: 20, stability: 22, loyalty: 30, dissent: 82, opposition: 74, repression: 60, resentment: 80 }], ['regime-decision', state => ({ kind: crisisDecisionOf(state.regime) })], ['society', { trust: 22, satisfaction: 24, unemployment: 13, inflation: 7 }]]) },
]);
// A preset runs several commands one after the other on the state; a step that cannot run (no Government, no civic layer…) is reported and skipped, the others are applied. A step is [commandId, params] or
// [commandId, state => params | null].
const addDays = (date, days) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
function preset(state, ctx, label, steps) {
  let next = state; const done = [], skipped = [];
  for (const [id, spec] of steps) {
    const command = labCommand(id);
    const raw = typeof spec === 'function' ? spec(next) : spec;
    const reason = !raw ? 'non applicabile' : command.needs ? command.needs(next) : null;
    if (reason) { skipped.push(`${command.label}: ${reason}`); continue; }
    try { const params = cleanParams(command, next, { ...(command.current?.(next) ?? {}), ...raw }); next = command.apply(next, params, ctx).state; done.push(command.label); } catch (error) { skipped.push(`${command.label}: ${error.message}`); }
  }
  if (!done.length) throw new Error(`${label}: nessun passo applicabile (${skipped.join('; ')}).`);
  return { state: next, line: `${label}: ${done.join(', ')}${skipped.length ? ` · non applicato: ${skipped.join('; ')}` : ''}.` };
}
export const labCommand = id => LAB_COMMANDS.find(item => item.id === id) ?? null;
// What the panel needs for a command: the reason it cannot run (null when it can), the current values and the options of the choices, all computed from the state.
export function describeCommand(command, state) {
  const reason = command.needs ? command.needs(state) : null;
  const current = reason ? {} : (command.current?.(state) ?? {});
  return { id: command.id, cat: command.cat, label: command.label, help: command.help, reason, current, fields: command.fields.map(field => ({ ...field, options: field.type === 'select' ? field.options(state) : undefined, value: current[field.name] })) };
}
// Runs a PURE command: validates the parameters, applies, logs. (`advance` and `seed` need the store and are handled there with the same validation.)
export function runCommand(state, id, raw, ctx) {
  const command = labCommand(id);
  if (!command) throw new Error('Comando del Test Lab sconosciuto.');
  const reason = command.needs ? command.needs(state) : null;
  if (reason) throw new Error(reason);
  const params = cleanParams(command, state, raw);
  if (!command.apply) return { command, params };
  const out = command.apply(state, params, ctx);
  return { command, params, state: labLog(out.state, out.line, ctx.date), line: out.line };
}
