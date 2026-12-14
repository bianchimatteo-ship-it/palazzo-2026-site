// THE LIFE OF A LAW AFTER THE VOTE: approval is not the end. Every law that Parliament approves goes through promulgation, the implementing decrees, the implementation in the administration and, months later,
// the RESULTS: a verdict (it worked, it half worked, it did not) measured against what the country looked like on the day of the vote. On the way the decrees can stall and the administration can slow the
// law down: the player (when the law is his or his Government's) can press the ministries, review the text or wait. Everything is simulated; the effect on trust and satisfaction is small and comes only at the end.
// No multiplayer.
import { priceOf, priceProblem, priceText } from './price.js?v=20261214-20';
import { POLICY_AREAS } from '../data/simulation/policy-rules.js?v=20261214-20';
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;

export const STAGES = Object.freeze({
  promulgazione: { label: 'Promulgazione e pubblicazione', next: 'decreti', weeks: [1, 3] },
  decreti: { label: 'Decreti attuativi', next: 'attuazione', weeks: [3, 9] },
  attuazione: { label: 'Attuazione', next: 'risultati', weeks: [6, 14] },
  risultati: { label: 'Risultati', next: null, weeks: [0, 0] }
});
export const STAGE_ORDER = Object.freeze(Object.keys(STAGES));
// what the category is felt on (the verdict also reads the indicator the law was about)
const FOCUS = Object.freeze({ Lavoro: 'unemployment', Economia: 'unemployment', 'Finanze pubbliche': 'headroom', Sanità: 'satisfaction', Scuola: 'satisfaction', Giustizia: 'trust', Sicurezza: 'trust', Ambiente: 'satisfaction' });
const sit = society => ({ trust: society?.trust ?? 50, satisfaction: society?.satisfaction ?? 50, unemployment: society?.economy?.unemployment ?? 8, headroom: society?.publicFinance?.headroom ?? 50 });

// Who owns the law and which ministry carries it out: the area of the bill gives the portfolio; the money it costs is spent while it is implemented (a little deficit every week of
// implementation, more for the spending areas); a law that works improves the services of its area, one that fails wastes the money. The laws of the player's Government are
// kept apart from those of the player and from the others: the player can press the ministries only on their own and their Government's.
const AREA = new Map(POLICY_AREAS.map(item => [item.id, item]));
const SPENDING = new Set(['sanita', 'scuola', 'welfare', 'infrastrutture', 'trasporti', 'casa', 'ambiente', 'sicurezza', 'difesa', 'cultura', 'universita', 'lavoro', 'pensioni', 'famiglia', 'mezzogiorno', 'energia', 'digitale', 'giovani']);
export const OWNER_LABELS = Object.freeze({ tua: 'Legge tua', 'governo-tuo': 'Del tuo Governo', governo: 'Del Governo', parlamento: 'Iniziativa parlamentare', popolare: 'Iniziativa popolare' });
const ownerOf = (law, { player, playerPremier }) => player ? 'tua' : law.origin === 'governo' || law.kind === 'decreto' || law.kind === 'manovra' ? (playerPremier ? 'governo-tuo' : 'governo') : law.origin === 'popolare' ? 'popolare' : 'parlamento';
export const createLawCycle = () => ({ version: 1, source: 'simulation', items: [], seen: [] });
export const normalizeLawCycle = value => value && Array.isArray(value.items) ? value : null;

const ACTIONS = Object.freeze([
  { id: 'sollecita', label: 'Sollecita i ministeri', cost: 1, needs: item => item.stage === 'decreti' ? null : 'Si può solo mentre i decreti sono in corso.', apply: item => ({ ...item, due: Math.max(item.stageSince, item.due - 3), efficacy: item.efficacy + 0.04 }), text: 'Hai sollecitato i ministeri: i decreti accelerano.' },
  { id: 'sblocca', label: 'Sblocca i decreti fermi', cost: 2, needs: item => item.issue === 'decreti-fermi' ? null : 'Non ci sono decreti fermi.', apply: item => ({ ...item, issue: null, due: item.stageSince + 1, efficacy: item.efficacy + 0.06 }), text: 'Hai sbloccato i decreti fermi.' },
  { id: 'revisione', label: 'Rivedi il testo con gli uffici', cost: 0, ap: 2, needs: item => ['decreti', 'attuazione'].includes(item.stage) ? null : 'Si può solo prima dei risultati.', apply: item => ({ ...item, efficacy: item.efficacy + 0.1, due: item.due + 2 }), text: 'Hai rivisto il testo con gli uffici: più efficace, ma più lento.' }
]);
export const LAW_CYCLE_ACTIONS = ACTIONS;

// A new law that Parliament approved enters the cycle with the numbers of that day.
const enter = (law, { week, date, society, player, playerPremier = false }) => {
  const rand = hashRand(`${law.id}|ciclo`);
  const areaId = law.area ?? law.policy?.area ?? (law.kind === 'manovra' ? 'finanze' : null) ?? POLICY_AREAS.find(item => item.label === law.category)?.id ?? null;
  const spec = AREA.get(areaId) ?? null;
  const owner = ownerOf(law, { player, playerPremier });
  const cost = law.kind === 'manovra' ? 0 : SPENDING.has(areaId) ? 0.004 : 0.0015;
  const span = STAGES.promulgazione.weeks;
  return { lawId: law.id, title: law.title, category: law.category ?? 'Generale', area: areaId, ministry: spec?.portfolio ?? null, owner, cost, spent: 0, origin: law.origin ?? law.sponsor?.kind ?? 'parlamento', player: player || owner === 'governo-tuo', approvedAt: law.updatedAt ?? date, stage: 'promulgazione', stageSince: week, due: week + span[0] + Math.floor(rand() * (span[1] - span[0] + 1)), baseline: sit(society), efficacy: 0.45 + rand() * 0.2, issue: null, outcome: null, log: [{ week, date, text: 'Approvata dal Parlamento: ora la legge deve essere promulgata.' }] };
};
function hashRand(seed) { let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; }; }

// One week: new approved laws enter; every law moves through its stages (the decrees may stall, the administration slows or speeds it); at the end the verdict.
export function advanceLawCycle(cycle, { week, date, laws = [], society = null, civicEfficiency = 50, rand = Math.random, playerGroupIds = [], playerPremier = false } = {}) {
  const state = cycle ?? createLawCycle();
  const lines = []; const fx = { trust: 0, satisfaction: 0, deficit: 0, growth: 0 }; const verdicts = []; const chains = [];
  const seen = new Set(state.seen);
  let items = state.items.slice();
  for (const law of laws.filter(item => item.stage === 'approved' || item.status === 'approved')) {
    if (seen.has(law.id)) continue;
    seen.add(law.id);
    if (items.length >= 14) items = items.filter(item => !item.outcome || week - (item.outcome.week ?? 0) < 52);
    const player = Boolean(law.sponsor?.groupId && playerGroupIds.includes(law.sponsor.groupId)) || law.origin === 'player';
    items.push(enter(law, { week, date, society, player, playerPremier }));
    lines.push(`“${law.title}” è legge: ora serve la promulgazione.`);
  }
  items = items.map(item => {
    if (item.outcome) return item;
    let next = { ...item };
    // the money: the implementing ministries spend while the law is put into practice
    if (next.stage === 'attuazione' && next.cost) { fx.deficit += next.cost; next = { ...next, spent: round1((next.spent ?? 0) + next.cost * 100) }; }
    if (week < next.due) return next;
    const stage = STAGES[next.stage];
    if (next.stage === 'decreti' && !next.issue && rand() < 0.28) {
      // the implementing decrees stall: the player can unblock them or wait
      next = { ...next, issue: 'decreti-fermi', due: week + 4, efficacy: next.efficacy - 0.04, log: [{ week, date, text: 'I decreti attuativi sono fermi nei ministeri.' }, ...next.log] };
      lines.push(`“${next.title}”: i decreti attuativi sono fermi.`);
      return next;
    }
    if (next.stage === 'decreti' && next.issue) next = { ...next, issue: null, efficacy: next.efficacy - 0.03 };
    const nextId = stage.next;
    if (!nextId) return next;
    const span = STAGES[nextId].weeks;
    const slow = (50 - civicEfficiency) / 100;
    next = { ...next, stage: nextId, stageSince: week, due: week + Math.max(1, Math.round(span[0] + rand() * (span[1] - span[0]) * (1 + slow))), efficacy: next.efficacy + (civicEfficiency - 50) / 600, log: [{ week, date, text: `${STAGES[nextId].label}.` }, ...next.log].slice(0, 8) };
    if (nextId === 'risultati') {
      const now = sit(society);
      const focus = FOCUS[next.category] ?? 'satisfaction';
      const measured = focus === 'unemployment' ? next.baseline.unemployment - now.unemployment : now[focus] - next.baseline[focus];
      const score = clamp(next.efficacy * 100 + measured * (focus === 'headroom' ? 0.3 : 1.2), 0, 100);
      const verdict = score >= 62 ? 'riuscita' : score >= 42 ? 'mista' : 'fallita';
      const delta = verdict === 'riuscita' ? 1 : verdict === 'mista' ? 0.2 : -1;
      fx.trust += 0.8 * delta; fx.satisfaction += delta;
      next = { ...next, outcome: { verdict, score: Math.round(score), measured: round1(measured), focus, week, date }, due: week, log: [{ week, date, text: `Risultati: legge ${verdict}.` }, ...next.log].slice(0, 8) };
      // the result on the services and the economy of its area: a law that worked gives back part of what it cost
      const area = AREA.get(next.area);
      if (area?.economy?.growth && verdict !== 'fallita') fx.growth += area.economy.growth * (verdict === 'riuscita' ? 0.5 : 0.15);
      if (next.ministry) chains.push({ source: 'leggi', target: 'ministeri', text: `“${next.title}” (${next.ministry}): ${verdict === 'riuscita' ? 'risultati raggiunti, servizi migliorati' : verdict === 'mista' ? 'risultati parziali' : 'risorse spese senza risultati'} → fiducia ${delta > 0 ? '+' : ''}${round1(0.8 * delta)}.`, tone: verdict === 'riuscita' ? 'good' : verdict === 'fallita' ? 'bad' : 'neutral' });
      verdicts.push(next);
      lines.push(`“${next.title}”: ${verdict === 'riuscita' ? 'la legge ha funzionato' : verdict === 'mista' ? 'risultati misti' : 'la legge non ha dato i risultati sperati'}.`);
    }
    return next;
  });
  return { cycle: { ...state, items: items.slice(-14), seen: [...seen].slice(-60) }, lines: lines.slice(0, 2), fx, verdicts, chains };
}

// each action once a week per law (the offices answer in their time); the price in the shape of price.js: capital for pressing and unblocking, days for rewriting the text
export function lawCycleActions(item, { capital = 0, ap = Infinity, week = null } = {}) {
  return ACTIONS.map(action => { const price = priceOf(action); const reason = item.outcome ? 'La legge è già stata valutata.' : !item.player ? 'Solo per le leggi tue o del tuo Governo.' : action.needs(item) ?? (week != null && item.acts?.[action.id] === week ? 'Già fatto questa settimana.' : priceProblem(price, { capital, ap })); return { id: action.id, label: action.label, cost: action.cost, price, priceText: priceText(price), available: !reason, reason }; });
}
export function actOnLaw(cycle, lawId, actionId, { week, date, capital = 0, ap = Infinity } = {}) {
  const item = cycle?.items?.find(entry => entry.lawId === lawId);
  const action = ACTIONS.find(entry => entry.id === actionId);
  if (!item || !action) throw new Error('Legge o azione sconosciuta.');
  const view = lawCycleActions(item, { capital, ap, week }).find(entry => entry.id === actionId);
  if (!view.available) throw new Error(view.reason);
  const next = { ...action.apply(item), efficacy: clamp(action.apply(item).efficacy, 0, 1), acts: { ...(item.acts ?? {}), [action.id]: week }, log: [{ week, date, text: action.text }, ...item.log].slice(0, 8) };
  return { cycle: { ...cycle, items: cycle.items.map(entry => entry.lawId === lawId ? next : entry) }, cost: action.cost, price: priceOf(action), line: `“${item.title}”: ${action.text}` };
}

// What the pipeline of a law shows besides the stage: the deadline of the stage, how far the administration has got on the ground, what it has cost, what is in the way, what the country shows
// of it and the promise it keeps (the promises of the career on the same area: the verdict of the promise is the one of promises).
const FOCUS_LABEL = Object.freeze({ unemployment: 'disoccupazione', headroom: 'margine di bilancio', satisfaction: 'soddisfazione dei cittadini', trust: 'fiducia nelle istituzioni' });
export function pipelineOf(item, { week = null, promises = [] } = {}) {
  const span = Math.max(1, (item.due ?? 0) - (item.stageSince ?? 0));
  const elapsed = week == null ? 0 : clamp(week - (item.stageSince ?? week), 0, span);
  // «coverage»: the share of offices and territories that apply the law — nothing before the implementation, the path of the stage during it, everything at the results
  const coverage = item.stage === 'risultati' ? 100 : item.stage === 'attuazione' ? Math.round(elapsed / span * 100) : 0;
  const obstacles = [];
  if (item.issue === 'decreti-fermi') obstacles.push('I decreti attuativi sono fermi nei ministeri.');
  if (!item.outcome && item.efficacy < 0.45) obstacles.push('L’efficacia attesa è bassa: l’amministrazione rallenta o il testo è debole.');
  if (!item.outcome && (item.efficacy ?? 0) >= 0.45 && !item.issue && item.stage === 'decreti' && week != null && week > (item.due ?? 0)) obstacles.push('I decreti sono in ritardo sul calendario.');
  const effects = item.outcome ? { verdict: item.outcome.verdict, measured: item.outcome.measured, focus: FOCUS_LABEL[item.outcome.focus] ?? item.outcome.focus, score: item.outcome.score } : null;
  const linked = promises.find(promise => promise.area && promise.area === item.area && !['modificata', 'ritirata'].includes(promise.status)) ?? null;
  return {
    weeksLeft: item.outcome || week == null ? null : Math.max(0, (item.due ?? 0) - week), coverage, obstacles, effects, cost: round1(item.spent ?? 0),
    promise: linked ? { id: linked.id, label: linked.label, status: linked.status, verdict: linked.verdict ?? null, progress: linked.progress ?? 0 } : null
  };
}
export function lawCycleView(cycle, { capital = 0, ap = Infinity, week = null, promises = [] } = {}) {
  if (!cycle) return { items: [], done: [] };
  const rows = cycle.items.map(item => ({
    lawId: item.lawId, title: item.title, category: item.category, player: item.player, owner: item.owner ?? (item.player ? 'tua' : 'parlamento'), ownerLabel: OWNER_LABELS[item.owner ?? (item.player ? 'tua' : 'parlamento')], ministry: item.ministry ?? null, spent: item.spent ?? 0, stage: item.stage, stageLabel: STAGES[item.stage].label, step: STAGE_ORDER.indexOf(item.stage) + 1, steps: STAGE_ORDER.length, issue: item.issue, efficacy: Math.round(item.efficacy * 100),
    due: item.due, outcome: item.outcome, log: item.log.slice(0, 3), actions: lawCycleActions(item, { capital, ap, week }),
    ...pipelineOf(item, { week, promises })
  }));
  return { items: rows.filter(item => !item.outcome), done: rows.filter(item => item.outcome).reverse() };
}
