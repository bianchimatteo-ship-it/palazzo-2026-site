// The operations room of a campaign: a calendar of the activities to come (they start by themselves on their day, if the money and the people are there), the goals the player sets and the crew believes in, the
// risks that can be read today, and what every activity really gave. It invents no effect: a planned activity is the same activity of campaign-engine.js, with the same costs, draws and consequences.
// Kept in the campaign: campaign.plan = { items: [{ id, activityId, day, territoryId, topicId, opponentId }], goals: [{ id, from, target, dueDay, status, at }], log: [{ day, text, tone }], review: [...], seq }.
import { CAMPAIGN_ACTIVITIES, CREW_RULES, DEBATE_TOPICS } from '../data/simulation/campaign-rules.js?v=20261224-13';
import { activityAvailability, campaignActivities, campaignMetrics, campaignPhase, campaignSummary, crewOf, performCampaignActivity } from './campaign-engine.js?v=20261224-13';

export const PLAN_RULES = Object.freeze({ items: 12, goals: 3, log: 24, review: 40, reached: { quality: 3, organization: 2 }, missed: { quality: -2 } });
const clone = value => typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const round1 = value => Math.round(value * 10) / 10;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const specOf = id => CAMPAIGN_ACTIVITIES.find(item => item.id === id) ?? null;
const me = campaign => campaign.candidates.find(item => item.isPlayer);
export const planOf = campaign => ({ items: [], goals: [], log: [], review: [], seq: 0, ...(campaign?.plan ?? {}) });
// activities that need an answer of their own on the spot are not put in a calendar
const NOT_PLANNED = new Set(['crisis_response', 'program_promise', 'runoff_stance']);
export const plannable = activity => Boolean(activity) && !NOT_PLANNED.has(activity.id) && !activity.promiseOnly;

// ---------- the calendar ----------
export function planPreview(campaign, { activityId, day, territoryId = null } = {}) {
  const activity = specOf(activityId), plan = planOf(campaign), start = Math.round(Number(day));
  if (!campaign || campaign.status !== 'active') return { ok: false, reason: 'Nessuna campagna in corso.' };
  if (!plannable(activity)) return { ok: false, reason: 'Questa attività si decide sul momento: non si mette in calendario.' };
  if (!Number.isFinite(start) || start < campaign.day) return { ok: false, reason: 'Scegli un giorno da oggi in poi.' };
  if (start + activity.days > campaign.totalDays) return { ok: false, reason: 'Non finirebbe prima del voto.' };
  if (plan.items.length >= PLAN_RULES.items) return { ok: false, reason: `Il calendario tiene al massimo ${PLAN_RULES.items} attività.` };
  const busy = plan.items.find(item => { const other = specOf(item.activityId); return start < item.day + other.days && item.day < start + activity.days; });
  if (busy) return { ok: false, reason: `In quei giorni c’è già: ${specOf(busy.activityId).label}.` };
  const now = activityAvailability({ ...campaign, day: Math.min(campaign.day, start) }, activity);
  // the money may arrive before the day: it is a warning, everything else that is missing today is said as it is
  const hard = !now.ok && now.reason !== 'Risorse insufficienti.' && !/^Disponibile solo in/.test(now.reason) ? now.reason : null;
  if (hard && now.hidden) return { ok: false, reason: hard };
  const budget = planBudget(campaign), left = budget.free - (activity.cost.money ?? 0) + (activity.moneyGain ?? 0) * 0.6;
  return { ok: true, reason: null, activity, day: start, territoryId, warning: hard ? `Oggi non sarebbe possibile: ${hard}` : left < 0 ? `Mancano circa ${Math.round(-left).toLocaleString('it-IT')} €: senza fondi quel giorno salta.` : null };
}
export function addToPlan(input, request) {
  const preview = planPreview(input, request);
  if (!preview.ok) throw new Error(preview.reason);
  const campaign = clone(input), plan = planOf(campaign);
  plan.seq += 1;
  const entry = { id: `piano-${plan.seq}`, activityId: preview.activity.id, day: preview.day, territoryId: campaign.territories.some(item => item.id === request.territoryId) ? request.territoryId : null, topicId: DEBATE_TOPICS.some(item => item.id === request.topicId) ? request.topicId : null, opponentId: campaign.candidates.some(item => item.id === request.opponentId && !item.isPlayer) ? request.opponentId : null };
  plan.items = [...plan.items, entry].sort((a, b) => a.day - b.day);
  campaign.plan = plan;
  return campaign;
}
export function removeFromPlan(input, id) {
  const campaign = clone(input), plan = planOf(campaign);
  if (!plan.items.some(item => item.id === id)) throw new Error('Questa attività non è più in calendario.');
  plan.items = plan.items.filter(item => item.id !== id); campaign.plan = plan;
  return campaign;
}
// What the calendar commits: the money already promised, what is left, the free days before the vote.
export function planBudget(campaign) {
  const plan = planOf(campaign), money = Number(me(campaign)?.resources.money ?? 0), committed = plan.items.reduce((sum, item) => sum + (specOf(item.activityId)?.cost.money ?? 0), 0), spent = plan.review.reduce((sum, item) => sum + Math.max(0, item.money ?? 0), 0);
  const busyDays = plan.items.reduce((sum, item) => sum + (specOf(item.activityId)?.days ?? 0), 0), days = Math.max(0, campaign.totalDays - campaign.day);
  return { money, committed, free: money - committed, spent, days, freeDays: Math.max(0, days - busyDays) };
}

// ---------- doing, and judging what was done ----------
export function performTracked(input, activityId, options = {}, { planned = false } = {}) {
  const activity = specOf(activityId), before = me(input), expected = campaignActivities(input, { ...options, includePromises: true }).find(item => item.activity.id === activityId)?.expected ?? 0;
  const campaign = performCampaignActivity(input, activityId, options), after = me(campaign), plan = planOf(campaign);
  const area = campaign.territories.find(item => item.id === (options.territoryId ?? campaign.candidacy?.territoryId)) ?? null;
  const gained = Math.round((Number(campaign.gained ?? 0) - Number(input.gained ?? 0)) * 100) / 100;
  const entry = { day: input.day, stage: input.stage ?? 'campagna', activityId, territoryId: ['internal', 'any', 'national', 'broad'].includes(activity.scope) ? null : area?.id ?? null, planned, expected, gained, money: round1(Number(before.resources.money) - Number(after.resources.money)), volunteers: Math.round(Number(after.resources.volunteers) - Number(before.resources.volunteers)), reputation: round1(Number(campaign.candidateStats?.reputation ?? 0) - Number(input.candidateStats?.reputation ?? 0)), verdict: verdictOf(activity, { expected, gained, before, after }) };
  plan.review = [entry, ...plan.review].slice(0, PLAN_RULES.review);
  campaign.plan = plan;
  return checkGoals(campaign);
}
function verdictOf(activity, { expected, gained, before, after }) {
  if (activity.moneyGain) return Number(after.resources.money) > Number(before.resources.money) ? 'buono' : 'negativo';
  if (!expected) return gained < -0.1 ? 'negativo' : 'normale';
  return gained >= expected * 0.8 ? 'buono' : gained >= 0 ? 'normale' : 'negativo';
}
// Before a day goes by: the activity of the calendar that falls today starts. It returns the campaign and how many days the activity used (like an activity started by hand, one that begins on the last day of a week ends in the next).
export function startPlanned(input) {
  const due = planOf(input).items.find(item => item.day <= input.day);
  if (!due || input.status !== 'active') return { campaign: input, used: 0 };
  const activity = specOf(due.activityId);
  let campaign = removeFromPlan(input, due.id);
  const note = (text, tone) => { const plan = planOf(campaign); plan.log = [{ day: input.day, text, tone }, ...plan.log].slice(0, PLAN_RULES.log); campaign.plan = plan; };
  const open = activityAvailability(campaign, activity);
  if (!open.ok) { note(`${activity.label}: saltata. ${open.reason}`, 'bad'); return { campaign, used: 0 }; }
  try { campaign = performTracked(campaign, activity.id, { territoryId: due.territoryId ?? undefined, topicId: due.topicId ?? undefined, opponentId: due.opponentId ?? undefined }, { planned: true }); }
  catch (error) { note(`${activity.label}: saltata. ${error.message}`, 'bad'); return { campaign, used: 0 }; }
  note(`${activity.label}: svolta come da calendario.`, 'good');
  return { campaign, used: activity.days };
}
// The clock of a campaign that has a calendar: `advance` is advanceCampaign of the engine, called for the days that no planned activity uses.
export function runDays(input, days, advance) {
  let campaign = input, left = Math.max(0, Math.floor(days)), guard = 0;
  while (left > 0 && campaign?.status === 'active' && guard++ < 400) {
    const step = startPlanned(campaign);
    if (step.used) { campaign = step.campaign; left -= step.used; continue; }
    campaign = step.campaign;
    const next = planOf(campaign).items.find(item => item.day > campaign.day), run = Math.min(left, next ? next.day - campaign.day : left);
    campaign = advance(campaign, run); left -= run;
  }
  return campaign === input ? campaign : checkGoals(campaign);
}

// ---------- the goals ----------
export const GOALS = Object.freeze({
  consenso: { label: 'Far crescere il consenso', icon: 'trendUp', unit: 'punti', detail: 'Guadagnare consenso rispetto a oggi.' },
  territori: { label: 'Essere presenti ovunque', icon: 'pin', unit: 'aree', detail: 'Almeno un’attività in più aree diverse.' },
  volontari: { label: 'Allargare la squadra', icon: 'users', unit: 'volontari', detail: 'Più volontari per la settimana decisiva.' },
  tema: { label: 'Arrivare pronti al confronto', icon: 'mic', unit: 'preparazione', detail: 'Preparazione sul tema che conosci meglio.' },
  alleati: { label: 'Chiudere un accordo', icon: 'link', unit: 'accordi', detail: 'Un’altra candidatura che ti sostiene.' },
  fondi: { label: 'Tenere una riserva', icon: 'money', unit: '€', detail: 'Fondi ancora disponibili alla scadenza.' }
});
const topPreparation = campaign => Math.max(0, ...Object.values(campaign.preparationByTopic ?? {}).map(Number));
const visited = campaign => new Set(planOf(campaign).review.map(item => item.territoryId).filter(Boolean)).size;
export function goalValue(campaign, id) {
  const player = me(campaign);
  if (id === 'consenso') return campaignSummary(campaign).consensus;
  if (id === 'territori') return visited(campaign);
  if (id === 'volontari') return Math.round(Number(player.resources.volunteers ?? 0));
  if (id === 'tema') return Math.round(topPreparation(campaign));
  if (id === 'alleati') return (campaign.alliances ?? []).filter(item => item.status === 'active' && item.leaderCandidateId === campaign.playerCandidateId).length;
  return Math.round(Number(player.resources.money ?? 0));
}
export function goalOffer(campaign, id) {
  const now = goalValue(campaign, id), areas = campaign.territories.length;
  const target = { consenso: round1(now + ({ comunale: 5, provinciale: 4, regionale: 3 }[campaign.electionType] ?? 2)), territori: Math.min(areas, Math.max(2, Math.ceil(areas / 2))), volontari: now + Math.max(4, Math.round(now * 0.3)), tema: Math.min(100, now + 24), alleati: now + 1, fondi: Math.max(1000, Math.round(now * 0.35 / 500) * 500) }[id];
  const blocked = id === 'territori' && areas < 2 ? 'Si vota in una sola area.' : id === 'alleati' && campaign.stage === 'ballottaggio' ? 'Tra i due turni ci sono gli apparentamenti.' : id === 'alleati' && now >= 2 ? 'La coalizione è già completa.' : id === 'consenso' && campaign.stage === 'ballottaggio' ? 'Al ballottaggio conta la proiezione.' : null;
  return { id, now, target, dueDay: id === 'fondi' ? campaign.totalDays - 7 : campaign.totalDays - 1, blocked };
}
export function setGoal(input, id) {
  if (!GOALS[id]) throw new Error('Obiettivo non riconosciuto.');
  if (input?.status !== 'active') throw new Error('Nessuna campagna in corso.');
  const campaign = clone(input), plan = planOf(campaign), offer = goalOffer(campaign, id);
  if (plan.goals.some(item => item.id === id)) throw new Error('Questo obiettivo è già stato fissato.');
  if (plan.goals.filter(item => item.status === 'aperto').length >= PLAN_RULES.goals) throw new Error(`Al massimo ${PLAN_RULES.goals} obiettivi insieme: la squadra deve sapere che cosa conta.`);
  if (offer.blocked) throw new Error(offer.blocked);
  if (offer.dueDay <= campaign.day) throw new Error('Non c’è più tempo per questo obiettivo.');
  plan.goals = [...plan.goals, { id, from: offer.now, target: offer.target, setDay: campaign.day, dueDay: offer.dueDay, status: 'aperto', at: null }];
  campaign.plan = plan;
  return campaign;
}
export function goalProgress(campaign, goal) {
  const now = goal.status === 'aperto' ? goalValue(campaign, goal.id) : goal.at ?? goal.from;
  if (goal.id === 'fondi') return { now, share: clamp(now / Math.max(1, goal.target), 0, 1) };
  return { now, share: goal.status === 'raggiunto' ? 1 : clamp((now - goal.from) / Math.max(0.1, goal.target - goal.from), 0, 1) };
}
function checkGoals(input) {
  if (!planOf(input).goals.some(item => item.status === 'aperto')) return input;
  const campaign = clone(input), plan = planOf(campaign), player = me(campaign), over = campaign.status !== 'active';
  for (const goal of plan.goals.filter(item => item.status === 'aperto')) {
    if (over && campaign.day < goal.dueDay && campaign.status !== 'finished') continue;
    const now = goalValue(campaign, goal.id), met = now >= goal.target, due = campaign.day >= goal.dueDay || over;
    // a reserve is judged only on its day, the others as soon as they are reached
    if (!(met && (goal.id !== 'fondi' || due)) && !due) continue;
    goal.status = met ? 'raggiunto' : 'mancato'; goal.at = now; goal.closedDay = campaign.day;
    if (campaign.crew) campaign.crew.quality = round1(clamp(Number(campaign.crew.quality) + (met ? PLAN_RULES.reached.quality : PLAN_RULES.missed.quality), CREW_RULES.quality.min, CREW_RULES.quality.max));
    if (met) player.resources.organization = clamp(Number(player.resources.organization ?? 0) + PLAN_RULES.reached.organization, 0, 100);
    plan.log = [{ day: campaign.day, text: `${GOALS[goal.id].label}: obiettivo ${met ? 'raggiunto, la squadra lavora meglio' : 'mancato, la squadra è delusa'}.`, tone: met ? 'good' : 'bad' }, ...plan.log].slice(0, PLAN_RULES.log);
  }
  campaign.plan = plan;
  return campaign;
}

// ---------- the risks that can be read today ----------
export function risksOf(campaign) {
  const out = [], crew = crewOf(campaign), budget = planBudget(campaign), metrics = campaignMetrics(campaign), summary = campaignSummary(campaign), topic = DEBATE_TOPICS.find(item => item.id === campaign.nationalContext?.salientTopic);
  const add = (level, icon, title, text, activityId = null) => out.push({ level, icon, title, text, activityId });
  if (campaign.crisis) add(3, 'scandal', campaign.crisis.title, 'Costa consenso ogni settimana finché non la affronti.', 'crisis_response');
  if (campaign.nomination?.status === 'pending') { const ready = Number(campaign.nomination.internalSupport ?? 0); if (ready < 6) add(ready < 4 ? 3 : 2, 'ballot', 'La candidatura non è sicura', `Sostegno interno ${ready}/10, ${Math.max(0, campaign.nomination.deadlineDay - campaign.day)} giorni alla decisione.`, 'party_meeting'); }
  if (crew.peak >= CREW_RULES.fatigue.tired) add(crew.peak >= CREW_RULES.fatigue.burnout - 8 ? 3 : 2, 'users', 'Le squadre sono stanche', `Fatica ${Math.round(crew.peak)}%: rendono meno e qualcuno può mollare.`, 'crew_rest');
  if (budget.free < 0) add(3, 'money', 'Il calendario costa più dei fondi', `Mancano ${Math.round(-budget.free).toLocaleString('it-IT')} €: le ultime attività salteranno.`, 'fundraising');
  else if (budget.money < 1200 && budget.days > 10) add(2, 'money', 'I fondi stanno finendo', `Restano ${Math.round(budget.money).toLocaleString('it-IT')} € per ${budget.days} giorni.`, 'fundraising');
  if (topic && Number(campaign.preparationByTopic?.[topic.id] ?? 0) < 12) add(1, 'mic', `Poco preparato su: ${topic.label.toLowerCase()}`, 'È il tema del momento: in un confronto ti metterebbe in difficoltà.', 'debate_prep');
  const weak = [...summary.territories].sort((a, b) => a.consensus - b.consensus)[0];
  if (weak && summary.territories.length > 1 && weak.consensus < summary.consensus * 0.7) add(1, 'pin', `Scoperti in ${weak.name}`, `${String(round1(weak.consensus)).replace('.', ',')}% contro una media di ${String(round1(summary.consensus)).replace('.', ',')}%.`, 'local_visit');
  if (Number(metrics.variation) <= -1.5) add(2, 'trendDown', 'Il consenso sta calando', `${String(metrics.variation).replace('.', ',')} punti da quando è cominciata questa fase.`, null);
  if (budget.days > 7 && budget.freeDays === budget.days) add(1, 'clock', 'Calendario vuoto', `${budget.days} giorni senza nulla in programma.`, null);
  return out.sort((a, b) => b.level - a.level).slice(0, 5);
}
// Everything the page needs, computed once.
export function campaignRoom(campaign) {
  if (!campaign || campaign.status !== 'active') return null;
  const plan = planOf(campaign), rows = campaignActivities(campaign).filter(item => plannable(item.activity));
  return { plan, phase: campaignPhase(campaign), budget: planBudget(campaign), risks: risksOf(campaign), goals: plan.goals.map(item => ({ ...item, spec: GOALS[item.id], ...goalProgress(campaign, item) })), offers: Object.keys(GOALS).filter(id => !plan.goals.some(item => item.id === id)).map(id => ({ ...goalOffer(campaign, id), spec: GOALS[id] })), rows };
}
