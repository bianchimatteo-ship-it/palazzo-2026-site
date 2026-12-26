// REGISTRO DEGLI IMPEGNI — one list of everything the player has bound himself to, derived from the game (nothing is copied, so old saves work and no reputational effect is counted twice):
//   · the promises of the programme (game.promises, kind «programma»)            → source «programma»
//   · the commitments made in the encounters (game.pending with `commitment`)    → source «incontro»; the settled ones live in game.commitmentLog
//   · the requests of citizens taken in charge (game.requests)                    → source «richiesta»
//   · the commitments of the councils the player belongs to (inst.commitments)    → source «ente»
//   · the promises made on a local crisis (game.promises, kind «territorio»)     → source «territorio» (verdict: territorialVerdict, below)
// and the VERIFICATION of the ones the player can keep by his own action: a commitment is kept only if the game holds the evidence of what was done (an act presented, a decision of the executive, a meeting held),
// never because time passed or a die was cast. The pure functions here take the state; the store passes `verifyCommitment` to the weekly engine.
import { COMMITMENT_TYPES } from './powers-rules.js?v=20261226-3';
import { AREA_BY_ID } from '../data/simulation/policy-rules.js?v=20261226-3';

export const COMMITMENT_STATES = Object.freeze({
  aperto: { label: 'In corso', tone: 'neutral' },
  ritardata: { label: 'In ritardo', tone: 'warning' },
  mantenuta: { label: 'Mantenuto', tone: 'good' },
  parziale: { label: 'Mantenuto in parte', tone: 'good' },
  modificata: { label: 'Modificato', tone: 'neutral' },
  ritirata: { label: 'Ritirato', tone: 'neutral' },
  'non-mantenuta': { label: 'Non mantenuto', tone: 'bad' }
});
export const COMMITMENT_SOURCES = Object.freeze({ programma: 'Programma', territorio: 'Promessa sul territorio', incontro: 'Incontro o attività', richiesta: 'Richiesta di cittadini', ente: 'Ente locale', alleato: 'Alleati' });

const SETTLED = Object.freeze(['mantenuta', 'parziale', 'non-mantenuta', 'modificata', 'ritirata']);
const PROMISE_MAP = Object.freeze({ mantenuta: 'mantenuta', 'parzialmente-mantenuta': 'parziale', 'non-mantenuta': 'non-mantenuta', modificata: 'modificata', ritardata: 'ritardata', ritirata: 'ritirata' });
const areaLabel = id => AREA_BY_ID[id]?.label ?? null;
const weeksLeft = (dueWeek, week) => Number.isFinite(dueWeek) ? dueWeek - week : null;
const day = text => String(text ?? '').slice(0, 10);

// ---------- evidence: what the player really did ----------
// Every item: { kind: 'atto' | 'decisione' | 'incontro' | 'iniziativa', area, date, where, label, adopted }
export function evidenceOf(state, sinceDate = '0000-00-00') {
  const since = day(sinceDate), out = [];
  for (const inst of state.local?.institutions ?? []) {
    for (const act of [...(inst.acts ?? []), ...(inst.archive ?? [])]) {
      const own = act.kind === 'player' || act.sponsor?.kind === 'player' || act.byDelega;
      const date = day(act.introducedAt);
      if (!own || date < since) continue;
      const decision = act.sponsor?.kind === 'executive' || act.byDelega === true;
      out.push({ kind: decision ? 'decisione' : 'atto', area: act.area ?? null, territoryId: inst.id, territory: inst.name, date, where: inst.name, label: act.title, adopted: act.stage === 'approvato' || act.stage === 'risposto' });
    }
  }
  for (const item of state.game?.initiatives ?? []) {
    const date = day(item.createdAt ?? item.date ?? item.depositedAt ?? '9999-99-99');
    if (date >= since || date === '9999-99-99') out.push({ kind: 'iniziativa', area: item.area ?? null, date: date === '9999-99-99' ? since : date, where: 'Iniziativa popolare', label: item.title ?? 'Iniziativa', adopted: false });
  }
  for (const entry of state.game?.flags?.sceneLog ?? []) out.push({ kind: 'incontro', area: null, family: entry.family ?? null, scene: entry.key ?? null, week: entry.week ?? 0, date: null, where: entry.key ?? '', label: 'Incontro', adopted: true });
  return out;
}

// An act counts for a commitment when it is on the same area and, if the commitment names a territory (an office of the player in that entity), when it was presented in that entity.
const matches = (item, commit) => (!commit.area || !item.area || item.area === commit.area) && (!commit.territoryId || !item.territoryId || item.territoryId === commit.territoryId);
// The verdict on one commitment of an encounter. `null` = nothing in the game can show it (support, requests to the offices, the party): the weekly engine then keeps its probabilistic answer.
// State: mantenuta | parziale | ritardata (no evidence yet: two more weeks) | non-mantenuta.
export function verifyCommitment(state, item, week = state.game?.week?.index ?? 0) {
  const commit = item?.commitment;
  if (!commit) return null;
  const type = commit.type;
  const evidence = evidenceOf(state, commit.date ?? '0000-00-00');
  const later = entry => entry.week === undefined || entry.week === null ? true : entry.week > (item.madeWeek ?? 0);
  const result = (ok, partial, why, whyNot) => ok ? { state: 'mantenuta', why } : partial ? { state: 'parziale', why: partial } : { state: item.extended ? 'non-mantenuta' : 'ritardata', why: whyNot };
  if (type === 'appuntamento') {
    const met = evidence.some(entry => entry.kind === 'incontro' && later(entry) && entry.week > (item.madeWeek ?? 0) && (entry.family === commit.family || entry.scene === commit.scene));
    return result(met, false, 'Si è tenuto un nuovo incontro sul tema.', 'Nessun incontro successivo sul tema: l’appuntamento non c’è stato.');
  }
  if (type === 'proposta') {
    const own = evidence.filter(entry => ['atto', 'decisione', 'iniziativa'].includes(entry.kind) && matches(entry, commit));
    return result(own.length > 0, false, `Hai presentato «${own[0]?.label ?? 'un atto'}».`, 'Non risulta nessun atto presentato sul tema.');
  }
  if (type === 'verifica') {
    const asked = evidence.filter(entry => ['atto', 'decisione', 'iniziativa'].includes(entry.kind) && matches(entry, commit));
    const meeting = evidence.some(entry => entry.kind === 'incontro' && entry.week > (item.madeWeek ?? 0) && entry.family === commit.family);
    return result(asked.length > 0, meeting, asked.length ? `Hai chiesto atti o risposte con «${asked[0].label}».` : null, 'Non risulta nessuna richiesta formale né un nuovo incontro.');
  }
  if (type === 'annuncio' || type === 'finanziamento' || type === 'realizzazione') {
    const decided = evidence.filter(entry => entry.kind === 'decisione' && matches(entry, commit));
    const proposed = evidence.filter(entry => entry.kind === 'atto' && matches(entry, commit));
    return result(decided.length > 0, proposed.length > 0 ? `È stato presentato «${proposed[0].label}» ma non ancora deciso.` : false, `L’esecutivo ha deciso: «${decided[0]?.label ?? ''}».`, 'Nessuna decisione dell’esecutivo sul tema: l’annuncio non ha avuto seguito.');
  }
  return null;
}
// The function the store hands to the weekly engine (career-engine: env.verifyCommitment).
export const commitmentVerifier = state => (item, week) => verifyCommitment(state, item, week);

// ---------- the promises made on a local crisis (kind «territorio») ----------
// One map from the indicator of a territory to the policy area of the laws and of the local acts: the promise is matched by stable ids, never by comparing labels.
export const INDICATOR_AREA = Object.freeze({ economia: 'economia', occupazione: 'lavoro', servizi: 'welfare', sanita: 'sanita', istruzione: 'scuola', infrastrutture: 'infrastrutture', trasporti: 'trasporti', sicurezza: 'sicurezza', ambiente: 'ambiente' });
// Old saves wrote these promises without a kind: indicator + region + an open/kept/broken status are enough to recognise them.
export const isTerritorialPromise = promise => Boolean(promise) && (promise.kind === 'territorio' || (!promise.kind && promise.indicator && promise.region && ['open', 'kept', 'partial', 'broken'].includes(promise.status)));
export const territorialArea = promise => promise?.area ?? INDICATOR_AREA[promise?.indicator] ?? null;
export const TERRITORIAL_RULES = Object.freeze({ kept: 3, partial: 1 });
// The verdict on a territorial promise, from what really happened since it was made: a law in force on the same area (kept), the indicator of that territory up by 3 points (kept), a decision of a
// local executive the player belongs to on that area (kept), a proposal of the player on that area or the indicator up by at least 1 (partial). `proof` says which. Before the deadline only a kept
// verdict settles it (early completion); at the deadline partial and broken settle too.
export function territorialVerdict(promise, { society = null, evidence = [], week = 0 } = {}) {
  const area = territorialArea(promise);
  const law = (society?.lawsApplied ?? []).find(item => (item.week ?? 0) >= (promise.madeWeek ?? 0) && (item.area ? item.area === area : item.category === promise.topic));
  const now = society?.regions?.[promise.region]?.indicators?.[promise.indicator];
  const gain = Number.isFinite(now) && Number.isFinite(promise.baseline) ? Math.round((now - promise.baseline) * 10) / 10 : null;
  const decided = evidence.find(item => item.kind === 'decisione' && item.adopted && item.area === area);
  const proposed = evidence.find(item => (item.kind === 'atto' || item.kind === 'decisione') && item.area === area);
  const due = week >= (promise.dueWeek ?? Infinity);
  let verdict = null;
  if (law) verdict = { state: 'mantenuta', proof: `Legge in vigore sul tema: «${law.title}»${law.date ? ` (${law.date})` : ''}.` };
  else if (gain !== null && gain >= TERRITORIAL_RULES.kept) verdict = { state: 'mantenuta', proof: `Indicatore in ${promise.region}: da ${promise.baseline} a ${Math.round(now * 10) / 10}.` };
  else if (decided) verdict = { state: 'mantenuta', proof: `Decisione adottata: «${decided.label}» (${decided.where}).` };
  else if (due && proposed) verdict = { state: 'parziale', proof: `Hai presentato «${proposed.label}», ma il risultato non è arrivato.` };
  else if (due && gain !== null && gain >= TERRITORIAL_RULES.partial) verdict = { state: 'parziale', proof: `Indicatore in lieve ripresa: da ${promise.baseline} a ${Math.round(now * 10) / 10}.` };
  else if (due) verdict = { state: 'non-mantenuta', proof: gain === null ? 'Nessuna legge, decisione o miglioramento misurato sul tema.' : `Nessuna legge o decisione sul tema; indicatore ${gain >= 0 ? 'fermo' : 'in calo'} (da ${promise.baseline} a ${Math.round(now * 10) / 10}).` };
  return verdict ? { ...verdict, area } : null;
}
const TERRITORIAL_STATUS = Object.freeze({ kept: 'mantenuta', partial: 'parziale', broken: 'non-mantenuta' });
// The state of any promise in the words of the registry (programma and territorio alike): what the summaries, the challenges and the record count.
export function promiseState(promise, week = 0) {
  if (isTerritorialPromise(promise)) return TERRITORIAL_STATUS[promise.status] ?? (week > (promise.dueWeek ?? Infinity) ? 'ritardata' : 'aperto');
  return PROMISE_MAP[promise.status] ?? (weeksLeft(promise.dueWeek, week) < 0 ? 'ritardata' : 'aperto');
}
export const promiseKept = (promise, week) => ['mantenuta', 'parziale'].includes(promiseState(promise, week));

// ---------- the registry ----------
const make = fields => ({ territory: null, recipient: null, role: null, area: null, areaLabel: null, resources: null, next: null, history: [], outcome: null, progress: null, dueWeek: null, madeWeek: null, ...fields });

export function commitmentRegistry(state) {
  const game = state.game;
  if (!game) return [];
  const week = game.week?.index ?? 0;
  const out = [];
  for (const promise of (game.promises ?? []).filter(item => item.kind === 'programma')) {
    const settled = ['mantenuta', 'parzialmente-mantenuta', 'non-mantenuta', 'modificata', 'ritirata'].includes(promise.status);
    out.push(make({
      id: `programma:${promise.id}`, source: 'programma', title: promise.label, description: promise.text ?? promise.description ?? promise.label, type: promise.commitment ?? 'realizzazione',
      area: promise.area ?? null, areaLabel: areaLabel(promise.area), territory: promise.region ?? null, recipient: 'Elettori', role: promise.scope ?? null,
      state: settled ? PROMISE_MAP[promise.status] ?? 'non-mantenuta' : weeksLeft(promise.dueWeek, week) < 0 ? 'ritardata' : 'aperto', madeWeek: promise.madeWeek ?? null, dueWeek: promise.dueWeek ?? null,
      progress: Number.isFinite(promise.progress) ? promise.progress : null, next: settled ? null : 'Apri il Programma e usa lo strumento della promessa.', go: { page: 'programma' },
      outcome: settled ? promise.settledNote ?? null : null, history: (promise.history ?? []).slice(-6)
    }));
  }
  for (const promise of (game.promises ?? []).filter(isTerritorialPromise)) {
    const state_ = promiseState(promise, week);
    const settled = SETTLED.includes(state_);
    const area = territorialArea(promise);
    out.push(make({
      id: `territorio:${promise.id}`, source: 'territorio', title: `${promise.label ?? `Migliorare ${String(promise.topic ?? promise.indicator ?? 'la situazione').toLowerCase()}`} in ${promise.region}`, description: promise.text ?? `Promessa fatta davanti a una crisi locale: il risultato si misura sull’indicatore del territorio (partenza ${promise.baseline ?? '—'}).`,
      type: 'realizzazione', area, areaLabel: areaLabel(area), territory: promise.region ?? null, recipient: 'Cittadini del territorio', state: state_, madeWeek: promise.madeWeek ?? null, dueWeek: promise.dueWeek ?? null,
      next: settled ? null : 'Una legge, una decisione dell’ente o un miglioramento di 3 punti dell’indicatore la mantengono, anche prima della scadenza.', go: { page: 'territori' },
      outcome: settled ? promise.proof ?? null : null, history: (promise.history ?? []).slice(-6)
    }));
  }
  for (const item of game.pending ?? []) {
    if (!item.commitment) continue;
    const c = item.commitment;
    const left = weeksLeft(item.dueWeek, week);
    out.push(make({
      id: `incontro:${item.id}`, source: 'incontro', title: item.label, description: COMMITMENT_TYPES[c.type]?.detail ?? item.label, type: c.type, area: c.area, areaLabel: areaLabel(c.area), recipient: 'Chi era presente', role: c.level ?? null,
      state: c.late ? 'ritardata' : left < 0 ? 'ritardata' : 'aperto', madeWeek: item.madeWeek, dueWeek: item.dueWeek, next: nextStepOf(c), go: goOf(c),
      history: c.asked ? [`Richiesto «${COMMITMENT_TYPES[c.asked]?.label ?? c.asked}»: il tuo ruolo consente solo «${COMMITMENT_TYPES[c.kind]?.label ?? c.kind}».`] : []
    }));
  }
  for (const entry of game.commitmentLog ?? []) {
    out.push(make({
      id: `incontro:${entry.id}:chiuso`, source: 'incontro', title: entry.label, description: COMMITMENT_TYPES[entry.type]?.detail ?? entry.label, type: entry.type, area: entry.area, areaLabel: areaLabel(entry.area), recipient: 'Chi era presente', role: entry.level ?? null,
      state: entry.state ?? 'non-mantenuta', madeWeek: entry.madeWeek, dueWeek: entry.dueWeek, outcome: entry.why ?? null, history: entry.settledWeek ? [`Chiuso alla settimana ${entry.settledWeek}.`] : []
    }));
  }
  for (const request of game.requests ?? []) {
    if (!['presa-in-carico'].includes(request.phase)) continue;
    out.push(make({ id: `richiesta:${request.id}`, source: 'richiesta', title: request.title ?? request.requester ?? 'Richiesta', description: request.text ?? '', type: 'coinvolgimento', area: request.area ?? null, areaLabel: areaLabel(request.area), recipient: request.requester ?? 'Cittadini', state: 'aperto', madeWeek: request.week ?? null, dueWeek: request.dueWeek ?? null, next: 'Apri le richieste e scegli un’azione che il tuo ruolo consente.', go: { page: 'territori' } }));
  }
  for (const inst of state.local?.institutions ?? []) {
    if (inst.status !== 'active') continue;
    for (const c of inst.commitments ?? []) {
      const state_ = c.status === 'rispettato' ? 'mantenuta' : c.status === 'disatteso' ? 'non-mantenuta' : 'aperto';
      out.push(make({ id: `ente:${inst.id}:${c.id}`, source: 'ente', title: c.title ?? 'Impegno dell’esecutivo', description: c.title ?? '', type: 'realizzazione', area: c.area ?? null, areaLabel: areaLabel(c.area), territory: inst.name, recipient: 'Il consiglio', state: state_, dueWeek: null, next: state_ === 'aperto' ? 'L’esecutivo deve adottare un atto sul tema.' : null, go: { page: 'territori' }, outcome: c.closedAt ? `Chiuso il ${c.closedAt}.` : null }));
    }
  }
  // the commitments inside the alliances of the player's party: what an ally owes the player («verso di te») and what the player's party owes an ally, kept or betrayed at the vote
  const world = state.world, mine = world?.playerPartyId;
  const dayOf = state.clock?.currentDate ?? null;
  for (const alliance of mine ? (world.alliances ?? []).filter(item => item.status === 'active' && item.partyIds?.includes(mine)) : []) {
    for (const term of alliance.terms ?? []) {
      const asker = world.parties?.find(item => item.id === term.partyId), mineAsked = term.partyId === mine;
      const owner = mineAsked ? 'Alleati' : asker?.label ?? 'Un alleato';
      const settled = term.status && term.status !== 'aperto';
      const left = !settled && term.due && dayOf ? Math.round((Date.parse(`${term.due}T12:00:00Z`) - Date.parse(`${dayOf}T12:00:00Z`)) / (7 * 86400000)) : null;
      out.push(make({
        id: `alleato:${alliance.id}:${term.id ?? term.kind}`, source: 'alleato', title: term.text ?? term.label ?? 'Impegno elettorale', description: term.text ?? '', type: 'sostegno',
        recipient: mineAsked ? 'Tu' : owner, role: mineAsked ? 'verso-di-te' : 'tuo', territory: null, area: term.area ?? null, areaLabel: areaLabel(term.area),
        state: settled ? (term.status === 'mantenuto' ? 'mantenuta' : term.status === 'tradito' ? 'non-mantenuta' : 'ritirata') : left !== null && left < 0 ? 'ritardata' : 'aperto', dueWeek: left === null ? null : week + left, madeWeek: null,
        next: settled ? null : mineAsked ? 'Lo verifichi al voto: ricorda ai partner l’accordo e tieni unita l’alleanza.' : 'Rispetta l’accordo con l’alleato: se lo tradisci al voto la coesione scende.', go: { page: 'sondaggi' },
        outcome: settled ? `Chiuso il ${term.closedAt ?? ''}: ${term.status}.` : null, history: [`${alliance.label}${term.electionId ? ' · per un’elezione precisa' : ''}`]
      }));
    }
  }
  return out;
}
function nextStepOf(c) {
  switch (c.type) {
    case 'appuntamento': return 'Tieni un nuovo incontro sul tema (Attività).';
    case 'proposta': return 'Presenta un atto sul tema (Istituzioni).';
    case 'verifica': return 'Presenta un’interrogazione o chiedi gli atti (Istituzioni).';
    case 'annuncio': case 'finanziamento': case 'realizzazione': return 'Fai adottare una decisione all’esecutivo sul tema (Territori o Istituzioni).';
    default: return 'Mantieni il rapporto con chi era presente.';
  }
}
function goOf(c) {
  switch (c.type) {
    case 'appuntamento': return { page: 'agenda' };
    case 'annuncio': case 'finanziamento': case 'realizzazione': return { page: 'territori' };
    case 'proposta': case 'verifica': return { page: 'istituzioni' };
    default: return { page: 'agenda' };
  }
}

// The agenda: open ones sorted by urgency, then the settled ones, with a small summary.
export function commitmentAgenda(state) {
  const week = state.game?.week?.index ?? 0;
  const all = commitmentRegistry(state);
  const open = all.filter(item => !SETTLED.includes(item.state)).map(item => ({ ...item, weeksLeft: weeksLeft(item.dueWeek, week) })).sort((a, b) => (a.weeksLeft ?? 999) - (b.weeksLeft ?? 999));
  const closed = all.filter(item => SETTLED.includes(item.state)).sort((a, b) => (b.dueWeek ?? 0) - (a.dueWeek ?? 0));
  const count = state_ => closed.filter(item => item.state === state_).length;
  return { open, closed, late: open.filter(item => item.state === 'ritardata').length, near: open.filter(item => item.weeksLeft !== null && item.weeksLeft >= 0 && item.weeksLeft <= 3).length, kept: count('mantenuta') + count('parziale'), broken: count('non-mantenuta'), total: all.length };
}

// The weekly digest: the commitments of the meetings and of the allies that fall within two weeks or are late, grouped for the reminder of the week (the promises of the programme have their own,
// promise-reminders.js). Each entry says who is waiting and what to do next.
export function weeklyCommitmentItems(state, { within = 2 } = {}) {
  const week = state.game?.week?.index ?? 0;
  return commitmentRegistry(state)
    .filter(item => ['incontro', 'alleato'].includes(item.source) && !SETTLED.includes(item.state))
    .map(item => ({ item, left: weeksLeft(item.dueWeek, week) }))
    .filter(({ item, left }) => item.state === 'ritardata' || (left !== null && left <= within))
    .sort((a, b) => (a.left ?? 999) - (b.left ?? 999))
    .map(({ item, left }) => ({ id: item.id, label: item.title, source: item.source, who: item.recipient, weeksLeft: left, late: item.state === 'ritardata', next: item.next }));
}
