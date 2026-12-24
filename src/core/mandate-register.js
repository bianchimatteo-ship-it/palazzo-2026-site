// THE REGISTER OF THE MANDATES: which offices the player has held, where, when, in which position and with which results. One record for each office held in one institution: the person has a stable id (career.playerId, never the name),
// so have the institution and the territory; the record is opened when the office begins and closed when it ends, whatever ended it (a vote, a resignation, an incompatibility, a transition). It decides nothing and simulates nothing: it
// reads the state of the engines that exist (local-engine, parliament, ministry, party, regime) at every step of the career and at every save (store.js recordTimeline), and keeps what they forget when the office changes hands.
// WHO ANSWERS FOR WHAT (ATTRIBUTION): the measures of a mandate depend on the office. Only who leads an executive has the state of the whole territory; a delegate has the own sectors; a councillor and a member of Parliament have acts and
// votes, never the merit of the services; a minister has the own department; a party leader has the party; the roles of a regime have the measures of the regime, never those of a democracy.
import { institutionOffice, officeLabel, playerPortfolio } from './office-engine.js?v=20261224-12';
import { territoryOf } from './local-engine.js?v=20261224-12';
import { areasOfPortfolio } from '../data/simulation/policy-rules.js?v=20261224-12';
import { areaIndicator } from './program-engine.js?v=20261224-12';

export const MANDATES_LIMIT = 60;   // mandates kept with their measures; the older ones keep office, institution, dates and outcome
const VOTES_SEEN = 80;
const round1 = n => Math.round(n * 10) / 10;
const num = value => (Number.isFinite(Number(value)) && value !== null ? round1(Number(value)) : null);
const mean = list => { const values = list.map(Number).filter(Number.isFinite); return values.length ? round1(values.reduce((sum, value) => sum + value, 0) / values.length) : null; };

export const ATTRIBUTION = Object.freeze({
  esecutivo: { label: 'Guida l’amministrazione', text: 'Risponde del territorio nel suo insieme: servizi, bilancio, opere e soddisfazione, con la giunta e la maggioranza.', measures: ['services', 'satisfaction', 'margin', 'debt', 'worksDone', 'actsPassed', 'kept', 'broken'] },
  delega: { label: 'Risponde della propria delega', text: 'Conta il settore affidato: non risponde dell’intero ente.', measures: ['delegaServices', 'delegaWorks', 'actsPassed', 'votes'] },
  'consiglio-maggioranza': { label: 'Consiglio, in maggioranza', text: 'Contano atti, proposte e voti. I risultati dei servizi sono dell’esecutivo.', measures: ['acts', 'actsPassed', 'votes', 'withGroup'] },
  'consiglio-opposizione': { label: 'Consiglio, all’opposizione', text: 'Contano controllo, proposte e voti. I risultati dell’esecutivo non sono suoi.', measures: ['acts', 'actsPassed', 'questions', 'votes'] },
  parlamento: { label: 'Parlamento', text: 'Contano proposte e voti documentati. L’attuazione di una legge è del Governo.', measures: ['laws', 'lawsPassed', 'votes', 'withGroup'] },
  europa: { label: 'Parlamento europeo', text: 'Contano relazioni, emendamenti e voti.', measures: ['acts', 'actsPassed', 'votes'] },
  ministero: { label: 'Risponde del proprio ministero', text: 'Conta il dicastero affidato: proposte, attuazione e indicatori del portafoglio.', measures: ['department', 'proposals', 'proposalsPassed', 'standing'] },
  governo: { label: 'Guida il Governo', text: 'Risponde dell’azione collegiale: maggioranza, provvedimenti, condizioni del Paese.', measures: ['country', 'govLaws', 'approval'] },
  partito: { label: 'Guida il partito', text: 'Risponde di organizzazione, iscritti e coesione, non delle istituzioni.', measures: ['members', 'cohesion', 'poll'] },
  quirinale: { label: 'Presidenza della Repubblica', text: 'È un ruolo di garanzia: contano credito e atti, non i risultati del Governo.', measures: ['credit'] },
  regime: { label: 'Ruolo nel regime', text: 'Contano gli equilibri del potere: gli indicatori di una democrazia qui non si applicano.', measures: ['legitimacy', 'stability', 'loyalty', 'dissent'] }
});
export const MEASURES = Object.freeze({
  services: 'Servizi del territorio', satisfaction: 'Soddisfazione dei cittadini', margin: 'Margine di bilancio', debt: 'Debito', worksDone: 'Opere finite', actsPassed: 'Atti propri approvati', kept: 'Impegni mantenuti', broken: 'Impegni non mantenuti',
  delegaServices: 'Servizi della delega', delegaWorks: 'Opere della delega finite', acts: 'Atti presentati', votes: 'Voti espressi', withGroup: 'Voti con il gruppo', questions: 'Interrogazioni e mozioni', laws: 'Proposte di legge', lawsPassed: 'Proposte diventate legge',
  department: 'Indicatori del ministero', proposals: 'Proposte in Consiglio', proposalsPassed: 'Proposte approvate', standing: 'Peso del ministero', country: 'Fiducia del Paese', govLaws: 'Leggi del Governo approvate', approval: 'Gradimento del Governo',
  members: 'Iscritti', cohesion: 'Coesione', poll: 'Sondaggi del partito', credit: 'Credito istituzionale', legitimacy: 'Legittimità', stability: 'Stabilità', loyalty: 'Lealtà dell’apparato', dissent: 'Dissenso'
});
// what is a level (from → to) and what is a count of the mandate
export const LEVELS = new Set(['services', 'satisfaction', 'margin', 'debt', 'delegaServices', 'department', 'standing', 'country', 'approval', 'members', 'cohesion', 'poll', 'credit', 'legitimacy', 'stability', 'loyalty', 'dissent']);

const placeKey = inst => { const place = territoryOf(inst); return `${inst.kind}:${place.code ?? place.name}`; };
const own = act => !act.fromTerm && (act.kind === 'player' || act.sponsor?.kind === 'player' || act.byDelega === true);
const passed = act => ['approvato', 'risposto', 'approved'].includes(act.stage);
const CONTROL = /interrog|mozione|question|motion|ispezion/i;

// ---------- the offices held now ----------
// key: the same office in the same institution during the same term. A new term in the same place, another delega or another department open a new record.
export function mandatesNow(state) {
  const out = [], person = state.career?.playerId ?? null, add = row => out.push({ personId: person, ...row });
  if (!person || state.career?.status === 'demo') return out;
  const governing = ['active', 'crisis', 'caretaker'].includes(state.parliament?.government?.status) ? state.parliament.government : null;
  for (const inst of state.local?.institutions ?? []) {
    if (inst.status !== 'active') continue;
    const office = institutionOffice(inst); if (!office) continue;
    const leads = inst.executive?.leader === 'player', delega = leads ? null : (playerPortfolio(inst)?.portfolio ?? inst.playerDelega?.portfolio ?? null), assessore = office.startsWith('assessore');
    add({ key: `${office}|${inst.id}${delega ? `|${delega}` : ''}`, office, title: `${officeLabel(office)}${delega ? ` · ${delega}` : ''}`, entity: placeKey(inst), entityId: inst.id, entityName: inst.name, scope: inst.kind, since: inst.since, until: inst.until ?? null, side: leads ? 'maggioranza' : inst.playerSide ?? null, delega,
      areas: delega ? inst.playerDelega?.areas ?? [] : [], kind: inst.kind === 'europa' ? 'europa' : leads ? 'esecutivo' : assessore || delega ? 'delega' : inst.playerSide === 'opposizione' ? 'consiglio-opposizione' : 'consiglio-maggioranza' });
  }
  const seat = state.parliament?.player;
  if (seat?.groupId) { const office = seat.chamber === 'senato' ? 'senatore' : 'deputato', since = seat.mandateStartedAt ?? null; add({ key: `${office}|${seat.chamber}|${since ?? ''}`, office, title: officeLabel(office), entity: `parlamento:${seat.chamber}`, entityId: seat.chamber, entityName: seat.chamber === 'senato' ? 'Senato della Repubblica' : 'Camera dei deputati', scope: 'nazionale', since, side: governing ? ([...(governing.coalitionGroupIds ?? []), ...(governing.supportingGroupIds ?? [])].includes(seat.groupId) ? 'maggioranza' : 'opposizione') : null, kind: 'parlamento' }); }
  if (governing?.primeMinister === 'player') add({ key: `premier|${governing.id}`, office: 'premier', title: officeLabel('premier'), entity: 'governo', entityId: governing.id, entityName: governing.name ?? 'Governo', scope: 'nazionale', since: governing.confidenceAt ?? governing.formedAt ?? null, side: 'maggioranza', kind: 'governo' });
  else if (governing) for (const minister of governing.ministers ?? []) if (minister.playerAppointed && (minister.status ?? 'active') === 'active') add({ key: `ministro|${governing.id}|${minister.portfolio}`, office: 'ministro', title: `Ministro · ${minister.portfolio}`, entity: `ministero:${minister.portfolio}`, entityId: governing.id, entityName: `Ministero ${minister.portfolio}`, scope: 'nazionale', since: minister.appointedAt ?? null, side: 'maggioranza', portfolio: minister.portfolio, kind: 'ministero' });
  const party = state.game?.party;
  if (party && (party.affiliation === 'founder' || (party.rank ?? 0) >= 5)) add({ key: `segretario|${party.partyId}`, office: 'segretario', title: party.affiliation === 'founder' ? 'Fondatore e segretario' : officeLabel('segretario'), entity: `partito:${party.partyId}`, entityId: party.partyId, entityName: party.label ?? 'Partito', scope: 'partito', since: null, side: null, kind: 'partito' });
  if (state.game?.flags?.president && state.presidency?.incumbent?.kind === 'giocatore') add({ key: `presidente-repubblica|${state.presidency.incumbent.since ?? state.presidency.incumbent.electedAt ?? ''}`, office: 'presidente-repubblica', title: officeLabel('presidente-repubblica'), entity: 'quirinale', entityId: 'quirinale', entityName: 'Presidenza della Repubblica', scope: 'nazionale', since: state.presidency.incumbent.since ?? null, side: null, kind: 'quirinale' });
  if (state.regime && !state.regime.ended && state.career?.modeFamily === 'alternativa' && state.regime.playerRole && !['legacy', 'privato'].includes(state.regime.playerRole)) add({ key: `regime|${state.regime.playerRole}|${state.regime.form}`, office: `regime-${state.regime.playerRole}`, title: null, entity: `regime:${state.regime.scenario}`, entityId: state.regime.form, entityName: null, scope: 'regime', since: null, side: null, regimeRole: state.regime.playerRole, form: state.regime.form, kind: 'regime' });
  return out;
}

// ---------- the measures of an office, read from the engine that owns them ----------
function measuresOf(state, row, record = null) {
  const inst = ['esecutivo', 'delega', 'consiglio-maggioranza', 'consiglio-opposizione', 'europa'].includes(row.kind) ? (state.local?.institutions ?? []).find(item => item.id === row.entityId) : null, since = record?.start ?? row.since ?? '0000-00-00', out = {};
  if (inst) {
    const acts = [...(inst.acts ?? []), ...(inst.archive ?? [])].filter(act => own(act) && (act.introducedAt ?? act.closedAt ?? '9999') >= since);
    Object.assign(out, { acts: acts.length, actsPassed: acts.filter(passed).length, questions: acts.filter(act => CONTROL.test(`${act.category ?? ''} ${act.title ?? ''}`)).length });
    if (row.kind === 'esecutivo') {
      const judged = [...(inst.commitments ?? [])], base = inst.termBase?.worksCompleted ?? 0;
      Object.assign(out, { services: inst.indicators ? mean(Object.values(inst.indicators)) : num(inst.territoryServices), satisfaction: num(inst.life?.sat), margin: num(inst.budget?.margin), debt: num(inst.life?.debt ?? 0), worksDone: Math.max(0, (inst.worksRecord?.completed ?? 0) - base), kept: judged.filter(item => item.status === 'rispettato').length, broken: judged.filter(item => item.status === 'disatteso').length });
    }
    if (row.kind === 'delega') {
      const values = (row.areas ?? []).map(area => inst.life?.dom?.[area]).filter(value => value != null);
      Object.assign(out, { delegaServices: values.length ? mean(values) : null, delegaWorks: (inst.worksArchive ?? []).concat(inst.works ?? []).filter(work => (row.areas ?? []).includes(work.area) && work.completedAt && work.completedAt >= since).length });
    }
  }
  if (row.kind === 'parlamento') { const laws = (state.parliament?.laws ?? []).filter(law => !law.sponsor && (law.introducedAt ?? law.createdAt ?? law.proposedAt ?? '9999') >= since); Object.assign(out, { laws: laws.length, lawsPassed: laws.filter(law => law.stage === 'approved').length }); }
  if (row.kind === 'ministero') { const ministry = state.game?.ministry?.portfolio === row.portfolio ? state.game.ministry : null, proposals = (ministry?.proposals ?? []).filter(item => (item.preparedAt ?? '9999') >= since); const areas = state.society ? areasOfPortfolio(row.portfolio).map(area => areaIndicator(state.society, area)).filter(value => Number.isFinite(value)) : []; Object.assign(out, { proposals: proposals.length, proposalsPassed: proposals.filter(item => item.status === 'approvata').length, standing: num(ministry?.standing), department: areas.length ? mean(areas) : null }); }
  if (row.kind === 'governo') Object.assign(out, { country: num(state.society?.trust), approval: num(state.world?.polls?.at(-1)?.government?.approval ?? state.society?.executive?.approval), govLaws: (state.parliament?.laws ?? []).filter(law => law.stage === 'approved' && (law.origin === 'governo' || law.sponsor?.kind === 'governo') && (law.introducedAt ?? law.createdAt ?? '9999') >= since).length });
  if (row.kind === 'partito') { const org = state.game?.party?.org, poll = state.world?.polls?.at(-1)?.results?.find(item => item.partyId === (state.world?.playerPartyId ?? row.entityId))?.share; Object.assign(out, { members: num(org?.members), cohesion: num(org?.cohesion), poll: num(poll) }); }
  if (row.kind === 'quirinale') out.credit = num(state.presidency?.incumbent?.credit);
  if (row.kind === 'regime') { const m = state.regime?.meters ?? {}; Object.assign(out, { legitimacy: num(m.legitimacy), stability: num(m.stability), loyalty: num(m.loyalty), dissent: num(m.dissent) }); }
  const allowed = new Set(ATTRIBUTION[row.kind].measures);
  return Object.fromEntries(Object.entries(out).filter(([key, value]) => allowed.has(key) && value !== null && value !== undefined));
}
// the ballots the player really cast, each one once (the acts leave the lists after a while: the tally stays)
function tallyVotes(state, row, record) {
  if (!['delega', 'consiglio-maggioranza', 'consiglio-opposizione', 'europa', 'parlamento', 'esecutivo'].includes(row.kind)) return record;
  const since = record.start ?? '0000-00-00', inst = row.kind === 'parlamento' ? null : (state.local?.institutions ?? []).find(item => item.id === row.entityId), items = row.kind === 'parlamento' ? (state.parliament?.laws ?? []) : inst?.acts ?? [], seen = new Set(record.seen ?? []), votes = { ...(record.votes ?? { favorevole: 0, contrario: 0, astenuto: 0, conGruppo: 0 }) };
  let changed = false;
  for (const item of items) (item.votes ?? []).forEach((vote, index) => {
    if (!vote?.playerChoice || String(vote.date ?? '') < since || (row.kind === 'parlamento' && vote.chamber && vote.chamber !== row.entityId)) return;
    const key = `${item.id}#${index}`; if (seen.has(key)) return;
    seen.add(key); changed = true; if (vote.playerChoice in votes) votes[vote.playerChoice] += 1; if (vote.playerLine && vote.playerLine === vote.playerChoice) votes.conGruppo += 1;
  });
  return changed ? { ...record, votes, seen: [...seen].slice(-VOTES_SEEN) } : record;
}
const votesCast = votes => (votes ? votes.favorevole + votes.contrario + votes.astenuto : 0);

// why an office ended: what the registry of the offices says, else what the state says now
function reasonOf(state, record, now) {
  if (record.kind === 'regime') return now.some(item => item.kind === 'regime') ? 'cambio di ruolo' : 'transizione';
  if (record.kind === 'partito') return state.game?.party?.partyId === record.entityId ? 'avvicendamento' : 'uscita dal partito';
  if (record.kind === 'governo' || record.kind === 'ministero') return now.some(item => item.kind === record.kind && item.entity !== record.entity) ? 'cambio di incarico' : ['active', 'crisis', 'caretaker'].includes(state.parliament?.government?.status) && state.parliament.government.id === record.entityId ? 'fine dell’incarico' : 'fine del Governo';
  if (now.some(item => item.entity === record.entity && item.entityId === record.entityId)) return 'cambio di ruolo';
  const past = (state.dataset?.offices ?? []).filter(item => item.politicianId === record.personId && item.endDate && item.endReason && item.level !== 'partito' && (item.institution === record.entityName || (record.kind === 'parlamento' && /Camera|Senato/.test(item.institution ?? '')))).at(-1)?.endReason;
  if (now.some(item => item.entity === record.entity && item.office === record.office)) return 'rielezione';
  if (past && past !== 'altra-causa') return past;
  const inst = (state.local?.institutions ?? []).find(item => item.id === record.entityId);
  return inst?.status === 'sciolto' ? 'scioglimento' : 'fine del mandato';
}
const compact = record => (record.compact ? record : { id: record.id, key: record.key, personId: record.personId, office: record.office, title: record.title, entity: record.entity, entityId: record.entityId, entityName: record.entityName, scope: record.scope, kind: record.kind, start: record.start, end: record.end, reason: record.reason, side: record.side, votes: record.votes ?? null, result: record.result ?? null, compact: true });

// One step: opens what is new, updates what is held, closes what has ended. Pure; the same state gives the same register (nothing is counted twice, nothing is lost by calling it again).
export function syncMandates(state) {
  if (!state?.career?.playerId || !state.game || state.career.status === 'demo') return state;
  const date = state.game.endedAt ?? state.clock.currentDate, before = state.career.mandates ?? null, now = state.game.status === 'ended' ? [] : mandatesNow(state), byKey = new Map(now.map(row => [row.key, row]));
  let list = [...(before?.list ?? [])], serial = before?.serial ?? 0, changed = false;
  list = list.map(record => {
    if (record.end) return record;
    const row = byKey.get(record.key);
    if (!row) { changed = true; return { ...record, end: date, reason: reasonOf(state, record, now), result: { from: record.from ?? {}, to: record.now ?? record.from ?? {}, votes: votesCast(record.votes) }, now: undefined, seen: undefined }; }
    byKey.delete(record.key);
    const live = tallyVotes(state, row, record), measures = measuresOf(state, row, live), same = JSON.stringify(measures) === JSON.stringify(live.now) && live === record && row.side === record.side && row.entityName === record.entityName;
    if (same) return record;
    changed = true; return { ...live, now: measures, side: row.side, entityName: row.entityName };
  });
  for (const row of byKey.values()) {
    // the day the engine says it began; a change inside the same term (another delega, a seat kept without the giunta) begins today
    const start = row.since && row.since <= date && !list.some(item => item.entity === row.entity && item.entityId === row.entityId) ? row.since : date, { areas, portfolio, since, ...facts } = row, previous = list.filter(item => item.entity === row.entity && item.office === row.office).length;
    const record = { id: `mandato-${++serial}`, ...facts, ...(areas?.length ? { areas } : {}), ...(portfolio ? { portfolio } : {}), start, end: null, term: previous + 1 };
    const measures = measuresOf(state, { ...row }, record); changed = true;
    list.push(tallyVotes(state, row, { ...record, from: measures, now: measures }));
  }
  if (!changed) return state;
  const cut = list.length - MANDATES_LIMIT; if (cut > 0) list = list.map((record, index) => (index < cut && record.end ? compact(record) : record));
  return { ...state, career: { ...state.career, mandates: { version: 1, serial, list } } };
}

// ---------- the ministries that were left ----------
// The desk of a minister belongs to the department and to the mandate: when the office ends, or passes to another department, it is set aside with what was open (the next holder of the department inherits the file, not the promise of the person).
export function settleMinistry(game, portfolio, date) {
  const desk = game?.ministry; if (!desk || desk.portfolio === portfolio) return game;
  const proposals = (desk.proposals ?? []).map(item => (['in-preparazione', 'pronta', 'in-agenda'].includes(item.status) ? { ...item, status: 'lasciata', closedAt: date, reason: 'Fine dell’incarico: resta agli atti del ministero.' } : item));
  const closed = { ...desk, proposals: proposals.slice(0, 12), assignments: (desk.assignments ?? []).slice(0, 4), crises: (desk.crises ?? []).slice(0, 4), history: (desk.history ?? []).slice(0, 8), until: date };
  return { ...game, ministry: null, ministriesPast: [...(game.ministriesPast ?? []), closed].slice(-8) };
}
// who comes back to a department finds its file: the measures already prepared stay in the record, the count of the new mandate starts from zero
export const ministryPast = (game, portfolio) => (game?.ministriesPast ?? []).filter(item => item.portfolio === portfolio);

// ---------- reading ----------
export const mandateRows = state => [...(state?.career?.mandates?.list ?? [])].reverse().map(record => {
  const spec = ATTRIBUTION[record.kind], from = record.from ?? record.result?.from ?? {}, to = record.end ? record.result?.to ?? {} : record.now ?? {}, votes = record.votes ? votesCast(record.votes) : 0;
  const measures = spec.measures.filter(key => key in to || (key === 'votes' && votes) || (key === 'withGroup' && votes)).map(key => (key === 'votes' ? { key, label: MEASURES[key], value: votes } : key === 'withGroup' ? { key, label: MEASURES[key], value: record.votes.conGruppo } : LEVELS.has(key) ? { key, label: MEASURES[key], from: from[key] ?? null, value: to[key], delta: from[key] != null ? round1(to[key] - from[key]) : null } : { key, label: MEASURES[key], value: to[key] }));
  return { ...record, attribution: spec, measures };
});
// the administrations of a territory, the current one last: who led it (with a stable id), when, and what it found and left
export const administrationsOf = inst => [...(inst?.administrations ?? [])];
