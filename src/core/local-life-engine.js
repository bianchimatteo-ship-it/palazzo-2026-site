// The life of a mandate (comune, provincia, regione): what the citizens feel, what the territory protests about, what the opposition does, what the player decides every week and what comes of it.
// Pure functions on plain data (`inst.life`, additive: a save made before it is completed without touching what it has). Nothing here draws a random number of its own: the caller passes the seeded
// `rand` of the week, so the same career gives the same mandate. The pieces:
//   · satisfaction, the debt and the income of the entity, a snapshot of the territory every four weeks (the charts and the «why» of the dashboard are built from them);
//   · the territorial protests: born only from a cause that can be checked (an indicator under its threshold, a site that is late, a promise broken, a tax at the maximum, an unpopular decision),
//     with thresholds, probability, cooldown and memory; the player's seven answers and their effects;
//   · the decisions of each role (data/simulation/local-life.js), with cost, chance, risk and what they change;
//   · the objectives of the mandate, measured on the real data of the simulation;
//   · the initiatives of the opposition, which depend on real problems, on the weight and the cohesion of the groups and on the course of the mandate.
import { advanceDays } from './time.js?v=20261224-12';
import { uniqueId } from './ids.js?v=20261224-12';
import { DECISIONS, DECISION_GROUPS, DOMAINS, DOMAIN_SOURCE, INITIATIVES, INITIATIVE_RESPONSES, INITIATIVE_RESPONSES_OPPOSITION, LIFE_SOURCE, OBJECTIVES, PROTEST_CAUSES, PROTEST_REACTIONS, PROTEST_RESPONSES, PROTEST_RULES, PROTEST_SETTINGS, PROTEST_SPECIAL, PROTEST_VOICES, REVENUE_SOURCES, causeOf, decisionOf, settingOf, sizeOf } from '../data/simulation/local-life.js?v=20261224-12';
import { WORK_RULES } from '../data/simulation/local-works.js?v=20261224-12';
import { PORTFOLIO_AREAS } from '../data/simulation/office-rules.js?v=20261224-12';

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;
const round2 = value => Math.round(value * 100) / 100;
const weeksBetween = (from, to) => from && to ? Math.floor((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 604800000) : 0;
const hashOf = text => { let h = 2166136261 >>> 0; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const unitOf = text => hashOf(text) / 4294967296;
export const euroOfPoints = (inst, points) => Math.round(points * (WORK_RULES.euroPerPoint[inst?.kind] ?? 0));
const AREA_DOMAIN = Object.freeze({ sanita: 'sanita', trasporti: 'trasporti', infrastrutture: 'strade', scuola: 'scuola', ambiente: 'ambiente', lavoro: 'lavoro', industria: 'lavoro', economia: 'lavoro', turismo: 'lavoro', commercio: 'lavoro', sicurezza: 'sicurezza', welfare: 'servizi', famiglia: 'servizi', casa: 'servizi' });
const DOMAIN_AREA = Object.freeze({ sanita: 'sanita', trasporti: 'trasporti', strade: 'infrastrutture', scuola: 'scuola', ambiente: 'ambiente', lavoro: 'lavoro', sicurezza: 'sicurezza', servizi: 'welfare' });
export const domainOfArea = area => AREA_DOMAIN[area] ?? null;

// ---------- the role of the player in an institution ----------
export function roleOf(inst) {
  if (!inst || inst.kind === 'europa') return null;
  if (inst.executive?.leader === 'player') return 'leader';
  if (inst.playerDelega) return 'assessore';
  return inst.playerSide === 'maggioranza' ? 'consigliere' : 'opposizione';
}
export const ROLE_LABEL = Object.freeze({ leader: 'Guida l’esecutivo', assessore: 'Assessore o delegato', consigliere: 'Consigliere di maggioranza', opposizione: 'Consigliere di opposizione' });
export function responsibilityOf(inst, area) {
  const role = roleOf(inst);
  if (role === 'leader') return 1;
  if (role === 'assessore') return (inst.playerDelega?.areas ?? []).includes(area) ? 0.85 : 0.3;
  return role === 'consigliere' ? 0.3 : 0.1;
}
const executiveRole = role => role === 'leader' || role === 'assessore';

// ---------- the record ----------
export function domainValues(inst, territory = null) {
  const source = DOMAIN_SOURCE[inst.kind] ?? {};
  const out = {};
  for (const [domain, id] of Object.entries(source)) {
    const value = inst.kind === 'regione' ? territory?.[id] ?? inst.life?.dom?.[domain] : inst.indicators?.[id];
    if (Number.isFinite(value)) out[domain] = round1(value);
  }
  return out;
}
const average = values => { const list = Object.values(values).filter(Number.isFinite); return list.length ? round1(list.reduce((sum, value) => sum + value, 0) / list.length) : null; };
const emptyProtests = () => ({ active: [], history: [], lastAt: {}, esc: {}, used: [], lastGlobal: null });
const emptyOppo = () => ({ feed: [], history: [], lastAt: null, mood: 1 });
export const emptyLife = () => ({ v: 1, source: LIFE_SOURCE, sat: null, satStart: null, debt: 0, assets: 3, income: {}, outlays: 0, dom: {}, snaps: [], decisions: [], causes: [], cooldowns: {}, counters: {}, objectives: [], objectiveLog: [], protests: emptyProtests(), oppo: emptyOppo(), taxSince: null, lastObjectiveAt: null });
// The record of an institution, completed with what it lacks (never mutated).
export function lifeOf(inst) {
  const life = inst?.life ?? {};
  const base = emptyLife();
  return { ...base, ...life, income: { ...(life.income ?? {}) }, counters: { ...(life.counters ?? {}) }, protests: { ...base.protests, ...(life.protests ?? {}) }, oppo: { ...base.oppo, ...(life.oppo ?? {}) } };
}
const withLife = (inst, life) => ({ ...inst, life });
export const incomeTotal = life => round1(Object.values(life.income ?? {}).reduce((sum, value) => sum + (Number(value) || 0), 0));
// What a comune, a province, a region and a council of a save made before the life record show: the satisfaction starts from the services.
export function startLife(inst, { date = null, territory = null } = {}) {
  if (!inst || inst.kind === 'europa') return inst;
  const life = lifeOf(inst);
  const dom = domainValues(inst, territory);
  const avg = average(dom);
  const next = { ...life, dom: Object.keys(dom).length ? dom : life.dom, sat: life.sat ?? (avg ?? 55), satStart: life.satStart ?? life.sat ?? (avg ?? 55) };
  if (!next.snaps.length && date) next.snaps = [snapOf(inst, next, date, dom)];
  return withLife(inst, next);
}
const snapOf = (inst, life, date, dom) => ({ d: date, sat: round1(life.sat ?? 55), svc: average(dom), dom, margin: round1(inst.budget?.margin ?? 0), debt: round1(life.debt ?? 0), stab: Math.round(inst.executive?.stability ?? 0), press: Math.round(inst.pressure ?? 0), wOpen: (inst.works ?? []).filter(work => !['completato', 'sospeso'].includes(work.stage)).length, wDone: inst.worksRecord?.completed ?? 0, wLate: (inst.works ?? []).filter(work => (work.delayWeeks ?? 0) >= 4 && !['completato', 'sospeso'].includes(work.stage)).length, income: incomeTotal(life), outlays: round1(life.outlays ?? 0) });
const pushCap = (list, item, cap) => [...list, item].slice(-cap);
const addCause = (life, entry) => ({ ...life, causes: pushCap(life.causes, entry, 60) });

// ---------- the week ----------
// `events`: the events of the week (atto-votato …) read for the counters. Returns { inst, events } with the new events (protesta-territoriale, iniziativa-opposizione, obiettivo-esito).
export function lifeWeek(input, { date, rand = Math.random, territory = null, events = [] } = {}) {
  if (!input || input.kind === 'europa' || input.status !== 'active') return { inst: input, events: [] };
  let inst = startLife(input, { date, territory });
  let life = lifeOf(inst);
  const out = [];
  const dom = domainValues(inst, territory);
  life = { ...life, dom: Object.keys(dom).length ? dom : life.dom };
  const domNow = life.dom;
  // counters of the mandate
  const counters = { ...life.counters };
  for (const event of events) {
    if (event.type === 'atto-votato' && event.passed && (event.sponsor?.kind === 'player' || event.delega)) counters.actsApproved = (counters.actsApproved ?? 0) + 1;
    if (event.type === 'atto-votato' && !event.passed && ['executive', 'budget'].includes(event.sponsor?.kind) && event.organ !== 'giunta') counters.execDefeated = (counters.execDefeated ?? 0) + 1;
  }
  life.counters = counters;
  // the tax: how long the rates have been at the maximum
  const tax = inst.budget?.localTax ?? null;
  life.taxSince = tax === 'alta' ? (life.taxSince?.level === 'alta' ? life.taxSince : { level: 'alta', date }) : null;
  // the debt weighs on the budget every week (an interest); the income of the entity is kept in `income`
  if (life.debt > 0 && inst.budget) inst = { ...inst, budget: { ...inst.budget, margin: round1(clamp(inst.budget.margin - life.debt * 0.004, 0, 100)) } };
  // the satisfaction of the citizens follows the services, the stability and the pressure, slowly; what the decisions gave is added by them
  const avg = average(domNow);
  const target = (avg ?? life.sat) * 0.78 + (inst.executive?.stability ?? 60) * 0.08 + (100 - (inst.pressure ?? 30)) * 0.14;
  life.sat = round1(clamp(life.sat + (target - life.sat) * 0.07, 0, 100));
  // the weeks below the threshold of every domain (the protests read them)
  const lowSince = { ...(life.lowSince ?? {}) };
  for (const cause of PROTEST_CAUSES.filter(item => item.domain && item.kinds.includes(inst.kind))) {
    const value = domNow[cause.domain];
    if (Number.isFinite(value) && value < cause.threshold) lowSince[cause.id] = lowSince[cause.id] ?? date; else delete lowSince[cause.id];
  }
  life.lowSince = lowSince;
  inst = withLife(inst, life);
  // the protests, the opposition, the objectives
  const rolled = protestWeek(inst, { date, rand, domNow });
  inst = rolled.inst; out.push(...rolled.events);
  const opposed = oppositionWeek(inst, { date, rand, domNow });
  inst = opposed.inst; out.push(...opposed.events);
  const goals = objectivesWeek(inst, { date, rand });
  inst = goals.inst; out.push(...goals.events);
  // a snapshot every four weeks
  life = lifeOf(inst);
  const last = life.snaps.at(-1);
  if (!last || weeksBetween(last.d, date) >= 4) inst = withLife(inst, { ...life, snaps: pushCap(life.snaps, snapOf(inst, life, date, domNow), 40) });
  return { inst, events: out };
}

// ---------- the protests ----------
const DELAY_LIMIT = 8;
function candidatesOf(inst, life, domNow, date) {
  const out = [];
  const snaps = life.snaps;
  const old = snaps.filter(item => weeksBetween(item.d, date) >= 6).at(-1) ?? snaps[0] ?? null;
  for (const cause of PROTEST_CAUSES.filter(item => item.kinds.includes(inst.kind))) {
    if (cause.domain) {
      const value = domNow[cause.domain];
      if (!Number.isFinite(value) || value >= cause.threshold + 4) continue;
      const low = Math.max(0, (cause.threshold - value) / Math.max(1, cause.threshold - 15));
      const then = old?.dom?.[cause.domain];
      const drop = Number.isFinite(then) ? Math.max(0, (then - value) / 12) : 0;
      const severity = clamp(low * 0.75 + drop * 0.5, 0, 1);
      const weeks = life.lowSince?.[cause.id] ? weeksBetween(life.lowSince[cause.id], date) : 0;
      out.push({ cause, severity, domain: cause.domain, evidence: [`${DOMAINS[cause.domain]}: ${Math.round(value)}/100 (soglia di tolleranza ${cause.threshold})`, ...(Number.isFinite(then) && then - value >= 1 ? [`Otto settimane fa era ${Math.round(then)}/100`] : [])],
        why: drop >= 0.25 ? `il servizio è sceso di ${Math.round(then - value)} punti in poche settimane` : weeks >= 2 ? `il servizio resta sotto la soglia da ${weeks} settimane` : 'il servizio è appena sceso sotto la soglia di tolleranza', value });
    } else if (cause.id === 'tributi' && life.taxSince?.level === 'alta') {
      const weeks = weeksBetween(life.taxSince.date, date);
      const recent = life.decisions.filter(item => item.unpop === 'tributi' && weeksBetween(item.date, date) <= 6).length;
      out.push({ cause, severity: clamp(0.4 + weeks / 30 * 0.4 + recent * 0.15, 0, 0.95), domain: null, evidence: ['Aliquote locali al livello massimo', `Da ${weeks} settimane`], why: recent ? 'hai appena aumentato tributi e tariffe' : `le aliquote sono al livello massimo da ${weeks} settimane`, value: null });
    } else if (cause.id === 'cantiere') {
      const late = (inst.works ?? []).filter(work => work.stage === 'cantiere' && (work.delayWeeks ?? 0) >= DELAY_LIMIT && !life.protests.used.includes(`w:${work.id}:${Math.floor((work.delayWeeks ?? 0) / DELAY_LIMIT)}`)).sort((a, b) => b.delayWeeks - a.delayWeeks)[0];
      if (late) out.push({ cause, severity: clamp(0.3 + late.delayWeeks / 30, 0, 1), domain: 'strade', workId: late.id, usedKey: `w:${late.id}:${Math.floor(late.delayWeeks / DELAY_LIMIT)}`, evidence: [`${late.title}: ${late.delayWeeks} settimane di ritardo`], why: `il cantiere ha superato le ${late.delayWeeks} settimane di ritardo`, value: null, label: `Cantiere in ritardo: ${late.label ?? late.title}` });
    } else if (cause.id === 'promesse') {
      const broken = (inst.commitments ?? []).filter(item => item.status === 'disatteso' && weeksBetween(item.closedAt ?? item.dueAt, date) <= 5 && !life.protests.used.includes(`c:${item.id}`));
      if (broken.length) out.push({ cause, severity: clamp(0.45 + 0.12 * broken.length, 0, 0.85), domain: domainOfArea(broken[0].area), usedKey: `c:${broken[0].id}`, area: broken[0].area, evidence: broken.slice(0, 3).map(item => `Impegno non rispettato: ${item.title}`), why: 'la scadenza di un impegno preso è passata senza risultati', value: null });
    } else if (cause.id === 'decisione') {
      const decision = life.decisions.filter(item => item.unpop && weeksBetween(item.date, date) <= 4 && !life.protests.used.includes(`d:${item.date}:${item.id}`) && item.unpop !== 'tributi').at(-1);
      if (decision) out.push({ cause, severity: 0.55 + Math.min(0.2, Math.abs(decision.sat ?? 0) / 10), domain: null, usedKey: `d:${decision.date}:${decision.id}`, decisionId: decision.id, evidence: [`Decisione: ${decision.label}`], why: `la decisione presa il ${decision.date.split('-').reverse().join('/')} è appena entrata in vigore`, value: null, label: `Decisione impopolare: ${decision.label}`, settingKey: decision.unpop });
    }
  }
  return out;
}
const UNPOP_SETTING = Object.freeze({ servizi: 'piazza', sanita: 'ospedale', trasporti: 'nodo', tributi: 'piazza', patrimonio: 'piazza' });
function protestWeek(inst, { date, rand, domNow }) {
  let life = lifeOf(inst);
  const events = [];
  const P = { ...life.protests, active: [...life.protests.active], esc: { ...life.protests.esc }, used: [...life.protests.used] };
  // the ones left without an answer for too long are ignored (with its consequences)
  for (const item of [...P.active]) {
    if (date >= item.expiresAt) { const out = ignoreProtest(withLife(inst, { ...life, protests: P }), item, { date, auto: true }); inst = out.inst; life = lifeOf(inst); P.active = life.protests.active; P.esc = life.protests.esc; events.push({ type: 'protesta-ignorata', instId: inst.id, protestId: item.id, title: item.title, effects: out.effects }); }
  }
  const P2 = { ...life.protests };
  inst = withLife(inst, { ...life, protests: P2 });
  life = lifeOf(inst);
  const active = life.protests.active;
  if (active.length >= PROTEST_RULES.maxActive || (life.protests.lastGlobal && weeksBetween(life.protests.lastGlobal, date) < PROTEST_RULES.globalGapWeeks)) return { inst, events };
  const list = candidatesOf(inst, life, domNow, date)
    .filter(item => item.severity >= PROTEST_RULES.minSeverity && !(life.protests.lastAt[item.cause.id] && weeksBetween(life.protests.lastAt[item.cause.id], date) < PROTEST_RULES.cooldownWeeks) && !active.some(entry => entry.cause === item.cause.id))
    .sort((a, b) => b.severity - a.severity);
  const pick = list[0];
  if (!pick) return { inst, events };
  const esc = life.protests.esc[pick.cause.id] ?? 0;
  const area = pick.area ?? pick.cause.area;
  const resp = responsibilityOf(inst, area);
  const severity = clamp(pick.severity + esc * 0.08, 0, 1);
  const chance = clamp(0.03 + 0.5 * severity * (0.35 + 0.65 * Math.max(resp, 0.45)) + 0.08 * esc, 0, 0.55);
  if (rand() >= chance) return { inst, events };
  const heat = round2(clamp(severity * 0.8 + esc * 0.06 + 0.15, 0.2, 1));
  const [sizeId, sizeLabel] = sizeOf(heat);
  const scale = { comune: 1, provincia: 1.6, regione: 2.4 }[inst.kind] ?? 1;
  const settingId = pick.settingKey ? (UNPOP_SETTING[pick.settingKey] ?? 'piazza') : settingOf(pick.cause, inst.kind);
  const setting = PROTEST_SETTINGS[settingId];
  const title = pick.label ?? pick.cause.label;
  const crowd = Math.round(clamp(6 + heat * 26 * Math.min(1.5, scale), 6, 48));
  const role = roleOf(inst);
  const target = role === 'leader' ? 'te, come guida dell’esecutivo' : role === 'assessore' && resp >= 0.8 ? 'il tuo assessorato' : 'l’esecutivo';
  const protest = { id: uniqueId(P.active.concat(P.history ?? []), `prot-${date}-${pick.cause.id}`), cause: pick.cause.id, title, kind: inst.kind, setting: settingId, where: setting.where, who: pick.cause.who, demand: pick.cause.demand, ...voicesOf(pick.cause, `${inst.id}|${date}|${pick.cause.id}`), domain: pick.domain ?? null, area, workId: pick.workId ?? null, decisionId: pick.decisionId ?? null,
    evidence: pick.evidence, why: pick.why, severity: round2(severity), heat, heat0: heat, size: sizeId, sizeLabel, crowd, responsibility: round2(resp), target, date, expiresAt: advanceDays(date, PROTEST_RULES.expiresWeeks * 7), state: 'aperta', seen: false, response: null, outcome: null, source: LIFE_SOURCE };
  P.active = [...P.active, protest];
  P.lastAt = { ...life.protests.lastAt, [pick.cause.id]: date };
  P.lastGlobal = date;
  if (pick.usedKey) P.used = [...P.used, pick.usedKey].slice(-40);
  inst = { ...withLife(inst, { ...life, protests: { ...life.protests, ...P, active: P.active, lastAt: P.lastAt, lastGlobal: P.lastGlobal, used: P.used } }) };
  inst = { ...inst, history: [...inst.history, { date, text: `Protesta: ${title} (${sizeLabel.toLowerCase()}, ${setting.where}).`, type: 'protesta' }].slice(-40) };
  events.push({ type: 'protesta-territoriale', instId: inst.id, protestId: protest.id, title, cause: pick.cause.id, heat, size: sizeId, setting: settingId, where: setting.where });
  return { inst, events };
}
// A protest opened on purpose (the Test Lab, TEST site only): the SAME object the weekly generator builds (cause, voices, crowd, expiry, responsibility), so the page, the answers and the consequences are the real ones.
// `heat` 0.2–1 is the intensity, `weeks` the time it waits for an answer. Returns { inst, event } or throws when the cause does not belong to this level.
export function forceProtest(input, { causeId, settingId = null, heat = 0.7, weeks = null, date, seed = '' } = {}) {
  const cause = PROTEST_CAUSES.find(item => item.id === causeId);
  if (!cause) throw new Error('Causa della protesta sconosciuta.');
  let inst = input; const life = lifeOf(inst);
  if (!cause.kinds.includes(inst.kind)) throw new Error(`La causa «${cause.label}» non riguarda un ${inst.kind}.`);
  const setId = PROTEST_SETTINGS[settingId] ? settingId : settingOf(cause, inst.kind);
  const setting = PROTEST_SETTINGS[setId];
  const h = round2(clamp(Number(heat) || 0.7, 0.2, 1));
  const [sizeId, sizeLabel] = sizeOf(h);
  const scale = { comune: 1, provincia: 1.6, regione: 2.4 }[inst.kind] ?? 1;
  const resp = responsibilityOf(inst, cause.area);
  const role = roleOf(inst);
  const target = role === 'leader' ? 'te, come guida dell’esecutivo' : role === 'assessore' && resp >= 0.8 ? 'il tuo assessorato' : 'l’esecutivo';
  const when = weeks == null ? PROTEST_RULES.expiresWeeks : Math.max(1, Math.min(26, Math.round(Number(weeks))));
  const protest = { id: uniqueId(life.protests.active.concat(life.protests.history ?? []), `prot-${date}-${cause.id}`), cause: cause.id, title: cause.label, kind: inst.kind, setting: setId, where: setting.where, who: cause.who, demand: cause.demand, ...voicesOf(cause, `${inst.id}|${date}|${cause.id}|${seed}`), domain: cause.domain ?? null, area: cause.area, workId: null, decisionId: null,
    evidence: ['Aperta dal Test Lab'], why: 'una protesta provocata per la prova', severity: h, heat: h, heat0: h, size: sizeId, sizeLabel, crowd: Math.round(clamp(6 + h * 26 * Math.min(1.5, scale), 6, 48)), responsibility: round2(resp), target, date, expiresAt: advanceDays(date, when * 7), state: 'aperta', seen: false, response: null, outcome: null, source: LIFE_SOURCE, lab: true };
  inst = withLife(inst, { ...life, protests: { ...life.protests, active: [...life.protests.active, protest], lastAt: { ...life.protests.lastAt, [cause.id]: date }, lastGlobal: date } });
  inst = { ...inst, history: [...inst.history, { date, text: `Protesta: ${cause.label} (${sizeLabel.toLowerCase()}, ${setting.where}).`, type: 'protesta' }].slice(-40) };
  return { inst, event: { type: 'protesta-territoriale', instId: inst.id, protestId: protest.id, title: cause.label, cause: cause.id, heat: h, size: sizeId, setting: setId, where: setting.where } };
}
// The words of a protest: a few chants and a few signs drawn from the voices of the cause by the seed (the same protest always carries the same words; two protests of one cause do not).
const shuffled = (list, seed) => [...list].sort((a, b) => unitOf(`${seed}|${a}`) - unitOf(`${seed}|${b}`));
function voicesOf(cause, seed) {
  const voice = PROTEST_VOICES[cause.id];
  if (!voice) return { slogans: cause.slogans, signs: cause.slogans.map(text => text.toUpperCase()), crowdKind: 'cittadini' };
  return { slogans: shuffled(voice.chants, `${seed}|c`).slice(0, 3), signs: shuffled(voice.signs, `${seed}|s`).slice(0, 6), crowdKind: voice.crowd };
}
// What the protesters, the citizens, the media and the opponents say after an answer: one line each, by the seed.
const REACTION_WHO = Object.freeze({ manifestanti: 'Manifestanti', cittadini: 'Cittadini', media: 'Stampa', avversari: 'Opposizione' });
export function reactionsOf(outcome, seed, role = null) {
  const book = PROTEST_REACTIONS[outcome] ?? PROTEST_REACTIONS.invariata;
  return Object.entries(book).map(([key, lines]) => ({ who: key === 'avversari' && (role === 'opposizione') ? 'La maggioranza' : REACTION_WHO[key], text: lines[hashOf(`${seed}|${outcome}|${key}`) % lines.length] }));
}
const closeProtest = (inst, protest, patch) => {
  const life = lifeOf(inst);
  const done = { ...protest, ...patch };
  const history = pushCap(life.protests.history, { id: done.id, cause: done.cause, title: done.title, date: done.date, closedAt: patch.closedAt, response: done.response, outcome: done.outcome, reactions: patch.reactions ?? null, heat0: done.heat0, heat: done.heat, severity: done.severity, size: done.size, domain: done.domain }, 16);
  return withLife(inst, { ...life, protests: { ...life.protests, active: life.protests.active.filter(item => item.id !== protest.id), history } });
};
function ignoreProtest(inst, protest, { date, auto = false }) {
  const role = roleOf(inst);
  const sev = protest.severity ?? 0.5, resp = protest.responsibility ?? 0.5;
  let life = lifeOf(inst);
  const effects = { deltas: { reputation: -0.6 * sev * resp, popularity: -0.5 * sev * resp, notoriety: role === 'opposizione' ? 0.2 : 0 }, capital: 0 };
  life = { ...life, sat: round1(clamp(life.sat - 2.2 * sev, 0, 100)), counters: { ...life.counters } };
  life.protests = { ...life.protests, esc: { ...life.protests.esc, [protest.cause]: (life.protests.esc[protest.cause] ?? 0) + 1 } };
  inst = withLife({ ...inst, pressure: round1(clamp((inst.pressure ?? 30) + 3 * sev, 0, 100)), executive: inst.executive ? { ...inst.executive, stability: round1(clamp(inst.executive.stability - 2 * sev, 0, 100)) } : inst.executive }, life);
  inst = closeProtest(inst, protest, { response: auto ? 'scaduta' : 'ignora', outcome: 'ignorata', closedAt: date, reactions: reactionsOf('ignorata', protest.id, role) });
  inst = { ...inst, history: [...inst.history, { date, text: `Protesta «${protest.title}» senza risposta: ${auto ? 'scaduto il tempo' : 'hai scelto di non rispondere'}.`, type: 'protesta' }].slice(-40) };
  return { inst, effects };
}
export const protestsOf = inst => lifeOf(inst).protests.active;
export function markProtestSeen(inst, protestId) {
  const life = lifeOf(inst);
  return withLife(inst, { ...life, protests: { ...life.protests, active: life.protests.active.map(item => item.id === protestId ? { ...item, seen: true } : item) } });
}
// The seven answers, told for the role of the player; `affordable`: capital and margin the player has (the engine does not read the game).
export function protestResponses(inst, protest, { capital = 99 } = {}) {
  const role = roleOf(inst);
  const labels = role === 'opposizione' ? RESPONSE_ROLE.opposizione : role === 'consigliere' ? RESPONSE_ROLE.consigliere : null;
  const margin = inst.budget?.margin ?? 0;
  const special = PROTEST_SPECIAL[protest?.cause];
  const exec = executiveRole(role) && (role === 'leader' || responsibilityOf(inst, protest?.area) >= 0.8);
  const table = { ...PROTEST_RESPONSES, ...(special ? { speciale: special } : {}) };
  return Object.entries(table).filter(([id]) => id !== 'speciale' || exec || role === 'consigliere' || role === 'opposizione' || role === 'assessore').map(([id, spec]) => {
    const cost = { capital: spec.cost.capital ?? 0, margin: executiveRole(role) ? spec.cost.margin ?? 0 : 0 };
    const why = cost.capital > capital ? `Servono ${cost.capital} punti di capitale politico` : cost.margin > margin ? 'Il bilancio non ha margine sufficiente' : null;
    const asks = id === 'speciale' && !exec;
    return { id, label: asks ? `Chiedi: ${spec.label.charAt(0).toLowerCase()}${spec.label.slice(1)}` : labels?.[id] ?? spec.label, text: asks ? 'Lo proponi all’esecutivo con un atto: senza il bilancio in mano, pesa meno.' : spec.text, icon: spec.icon ?? 'target', cost, available: !why, why, special: id === 'speciale' };
  });
}
const RESPONSE_ROLE = Object.freeze({ opposizione: { incontra: 'Incontra i manifestanti', ascolta: 'Ascolta le richieste', tavolo: 'Chiedi un tavolo alla giunta', intervento: 'Proponi un intervento alla giunta', difendi: 'Attacca la scelta dell’esecutivo', prometti: 'Impegnati a portare il tema in aula', ignora: 'Lascia correre' }, consigliere: { incontra: 'Incontra i manifestanti', ascolta: 'Ascolta le richieste', tavolo: 'Chiedi un tavolo all’esecutivo', intervento: 'Proponi un intervento all’esecutivo', difendi: 'Difendi la scelta della maggioranza', prometti: 'Impegnati a portare il tema in aula', ignora: 'Lascia correre' } });
// Answer a protest. Returns { inst, effects: { deltas, capital, regional }, outcome, text }.
export function respondToProtest(input, protestId, actionId, { date, rand = Math.random, capital = 99 } = {}) {
  let inst = input;
  const protest = lifeOf(inst).protests.active.find(item => item.id === protestId);
  const spec = actionId === 'speciale' ? PROTEST_SPECIAL[protest?.cause] : PROTEST_RESPONSES[actionId];
  if (!spec || !protest) throw new Error('Questa protesta non è più aperta.');
  const role = roleOf(inst);
  const option = protestResponses(inst, protest, { capital }).find(item => item.id === actionId);
  if (option && !option.available) throw new Error(`${option.why}.`);
  if (actionId === 'ignora') { const out = ignoreProtest(inst, protest, { date }); return { inst: out.inst, effects: { ...out.effects, capital: 0 }, outcome: 'ignorata', text: 'La protesta resta senza risposta: i manifestanti se ne vanno, ma tornerebbero.' }; }
  const sev = protest.severity, resp = protest.responsibility;
  let life = lifeOf(inst);
  const noise = 0.8 + rand() * 0.4;
  let calm = spec.calm * noise;
  let backfire = false;
  // defending the decision works when the citizens are not too angry and the administration is solid; otherwise it inflames
  if (actionId === 'difendi') { const solid = life.sat >= 52 && (inst.executive?.stability ?? 60) >= 50 && protest.heat < 0.65; if (!solid || rand() < 0.2) { backfire = true; calm = -0.25; } }
  // a meeting with a very angry crowd can go badly; the more the player is responsible, the more it counts
  if (actionId === 'incontra' && protest.heat > 0.75 && rand() < 0.25 * resp) { backfire = true; calm = -0.1; }
  // an intervention is worth more when the player can really spend: without the money it is only a proposal
  const executive = executiveRole(role);
  if (actionId === 'intervento' && !executive) calm *= 0.55;
  if (actionId === 'tavolo' && !executive) calm *= 0.8;
  if (actionId === 'speciale' && !(role === 'leader' || responsibilityOf(inst, protest.area) >= 0.8)) calm *= 0.55;
  const heat = round2(clamp(protest.heat * (1 - calm), 0, 1));
  const outcome = backfire ? 'inasprita' : heat < 0.25 ? 'placata' : heat < protest.heat0 * 0.8 ? 'attenuata' : heat > protest.heat0 + 0.04 ? 'inasprita' : 'invariata';
  // the effects
  const cost = { capital: spec.cost.capital ?? 0, margin: executive ? spec.cost.margin ?? 0 : 0 };
  const effects = { deltas: {}, capital: -cost.capital, regional: null };
  const satGain = (spec.sat ?? 0) * (backfire ? -1 : 1) * (0.5 + sev);
  life = { ...life, sat: round1(clamp(life.sat + satGain, 0, 100)), outlays: round1(life.outlays + cost.margin), counters: { ...life.counters, protestsAnswered: (life.counters.protestsAnswered ?? 0) + 1 } };
  const esc = { ...life.protests.esc };
  if (outcome === 'placata' || outcome === 'attenuata') esc[protest.cause] = Math.max(0, (esc[protest.cause] ?? 0) - 1); else if (outcome === 'inasprita') esc[protest.cause] = (esc[protest.cause] ?? 0) + 1;
  life.protests = { ...life.protests, esc };
  inst = { ...inst, pressure: round1(clamp((inst.pressure ?? 30) + (spec.pressure ?? 0) * (backfire ? -1 : 1) * (0.5 + sev), 0, 100)), budget: inst.budget ? { ...inst.budget, margin: round1(clamp(inst.budget.margin - cost.margin, 0, 100)) } : inst.budget, executive: inst.executive ? { ...inst.executive, stability: round1(clamp(inst.executive.stability + (spec.stability ?? 0) * (backfire ? -1.5 : 1) + (outcome === 'placata' ? 1 : 0), 0, 100)) } : inst.executive };
  // an intervention improves the service that caused the protest (lasting), a promise commits the executive
  const doesIt = executive && (role === 'leader' || actionId !== 'speciale' || responsibilityOf(inst, protest.area) >= 0.8);
  if (spec.taxDown && doesIt && inst.budget) { const order = ['bassa', 'media', 'alta']; const at = order.indexOf(inst.budget.localTax); if (at > 0) inst = { ...inst, budget: { ...inst.budget, localTax: order[at - 1] } }; }
  if (spec.workBoost && doesIt && protest.workId) inst = { ...inst, works: (inst.works ?? []).map(work => work.id === protest.workId ? { ...work, boost: 4, delayWeeks: Math.max(0, (work.delayWeeks ?? 0) - 2) } : work) };
  if (spec.service && protest.domain && doesIt) {
    const gain = round1(spec.service * (0.8 + rand() * 0.4));
    const id = DOMAIN_SOURCE[inst.kind]?.[protest.domain];
    if (inst.kind === 'regione') effects.regional = { indicators: { [id]: round2(gain * 0.5) }, phase: 4, lasting: true, cause: `Intervento dopo la protesta: ${protest.title}` };
    else if (id && inst.indicators) inst = { ...inst, indicators: { ...inst.indicators, [id]: round1(clamp((inst.indicators[id] ?? 50) + gain, 0, 100)) } };
    life.causes = pushCap(life.causes, { date, domain: protest.domain, delta: gain, label: `Intervento dopo la protesta «${protest.title}»` }, 60);
  }
  if (spec.promise || actionId === 'intervento' && !executive || actionId === 'tavolo') {
    const area = protest.area ?? DOMAIN_AREA[protest.domain] ?? null;
    if (area && (spec.promise || !executive)) inst = { ...inst, commitments: [...(inst.commitments ?? []), { id: uniqueId(inst.commitments ?? [], `${protest.id}-impegno`), actId: null, area, title: `Impegno con chi protesta: ${protest.title}`, player: true, from: null, since: date, dueAt: advanceDays(date, 84), status: 'aperto', protest: protest.id }].slice(-12) };
  }
  const good = outcome === 'placata' ? 1 : outcome === 'attenuata' ? 0.5 : outcome === 'inasprita' ? -1 : 0;
  effects.deltas = { reputation: round2(good * 0.6 * (0.5 + resp * 0.5) * (0.5 + sev * 0.7)), popularity: round2(good * 0.5 * (0.4 + resp * 0.6)), notoriety: role === 'opposizione' || actionId === 'incontra' ? 0.3 : 0 };
  inst = withLife(inst, life);
  const reactions = reactionsOf(outcome, `${protest.id}|${actionId}`, role);
  if (outcome === 'inasprita') effects.deltas.notoriety = (effects.deltas.notoriety ?? 0) + 0.2;
  inst = closeProtest(inst, { ...protest, heat }, { response: actionId, outcome, heat, closedAt: date, reactions });
  const roleLabel = RESPONSE_ROLE[role]?.[actionId] ?? spec.label;
  inst = { ...inst, history: [...inst.history, { date, text: `Protesta «${protest.title}»: ${roleLabel.toLowerCase()} — ${({ placata: 'la protesta si scioglie', attenuata: 'la tensione cala', inasprita: 'la protesta si inasprisce', invariata: 'nulla cambia per ora' })[outcome]}.`, type: 'protesta' }].slice(-40) };
  const text = { placata: 'I manifestanti accettano la risposta e la piazza si scioglie.', attenuata: 'La tensione cala, ma i manifestanti aspettano i fatti.', inasprita: 'La risposta non convince: la protesta si inasprisce.', invariata: 'I manifestanti restano della loro idea.' }[outcome];
  return { inst, effects, outcome, text: `${text} ${reactions[0].text}`, heat, reactions };
}

// ---------- the decisions ----------
export function decisionsFor(inst, { date = null, capital = 99 } = {}) {
  const role = roleOf(inst);
  if (!role) return [];
  const life = lifeOf(inst);
  return DECISIONS.filter(item => item.kinds.includes(inst.kind) && item.roles.includes(role)).map(item => {
    const until = life.cooldowns[item.id];
    const cost = { capital: item.cost.capital ?? 0, margin: item.cost.margin ?? 0 };
    let why = until && date && until > date ? `Disponibile di nuovo dal ${until.split('-').reverse().join('/')}` : null;
    if (!why && cost.capital > capital) why = `Servono ${cost.capital} punti di capitale politico`;
    if (!why && cost.margin > (inst.budget?.margin ?? 0)) why = 'Il bilancio non ha margine sufficiente';
    if (!why && item.needs) why = item.needs(life) || null;
    if (!why && role === 'assessore' && !(inst.playerDelega?.areas ?? []).length) why = 'Nessuna delega';
    return { id: item.id, label: item.label, text: item.text, group: item.group, groupLabel: DECISION_GROUPS[item.group], cost, gain: item.gain, risk: item.risk ? { chance: item.risk[0], text: item.risk[1].text } : null, revenue: item.revenue ? REVENUE_SOURCES[item.revenue] : null, cooldown: item.cooldown, unpop: item.unpop ?? null, available: !why, why };
  });
}
const weakestDomain = (inst, life, role) => {
  const own = role === 'assessore' ? (inst.playerDelega?.areas ?? []).map(area => AREA_DOMAIN[area]).filter(Boolean) : null;
  const dom = life.dom ?? {};
  const pool = Object.entries(dom).filter(([domain]) => !own || own.includes(domain));
  const list = (pool.length ? pool : Object.entries(dom)).sort((a, b) => a[1] - b[1]);
  return list[0]?.[0] ?? null;
};
// Do a decision. Returns { inst, effects: { deltas, capital, regional }, text, parts: [..] }.
export function performDecision(input, decisionId, { date, rand = Math.random, capital = 99 } = {}) {
  const def = decisionOf(decisionId);
  const role = roleOf(input);
  if (!def || !role || !def.kinds.includes(input.kind) || !def.roles.includes(role)) throw new Error('Questa decisione non è tra i tuoi poteri.');
  const state = decisionsFor(input, { date, capital }).find(item => item.id === decisionId);
  if (state && !state.available) throw new Error(`${state.why}.`);
  let inst = input;
  let life = lifeOf(inst);
  const gain = { ...def.gain };
  let text = def.label;
  const parts = [];
  const effects = { deltas: { ...(def.player ?? {}) }, capital: -(def.cost.capital ?? 0), regional: null };
  // the risk: the outcome is drawn, and told
  let hit = null;
  if (def.risk && rand() < def.risk[0]) { hit = def.risk[1]; if (hit.gainCancel) { delete gain.margin; delete gain.stability; } }
  const margin0 = inst.budget?.margin ?? 0;
  const spend = def.cost.margin ?? 0;
  const marginGain = (gain.margin ?? 0) + (hit?.margin ?? 0);
  if (inst.budget) inst = { ...inst, budget: { ...inst.budget, margin: round1(clamp(margin0 - spend + marginGain, 0, 100)) } };
  if (marginGain) parts.push(`${marginGain > 0 ? '+' : ''}${round1(marginGain)} punti di bilancio (circa ${euroOfPoints(inst, Math.abs(marginGain)).toLocaleString('it-IT')} €)`);
  if (spend) parts.push(`costo ${round1(spend)} punti`);
  const income = { ...life.income };
  if (def.revenue && marginGain > 0 && !hit?.gainCancel) income[def.revenue] = round1((income[def.revenue] ?? 0) + marginGain);
  life = { ...life, income, outlays: round1(life.outlays + spend) };
  if (gain.debt) { life.debt = round1(clamp(life.debt + gain.debt, 0, 100)); parts.push(`${gain.debt > 0 ? '+' : ''}${gain.debt} di debito`); }
  if (gain.assets) life.assets = Math.max(0, (life.assets ?? 3) + gain.assets);
  const sat = (gain.sat ?? 0) + (hit?.sat ?? 0);
  if (sat) { life.sat = round1(clamp(life.sat + sat, 0, 100)); parts.push(`soddisfazione ${sat > 0 ? '+' : ''}${round1(sat)}`); }
  const stability = (gain.stability ?? 0) + (hit?.stability ?? 0), pressure = (gain.pressure ?? 0) + (hit?.pressure ?? 0);
  if (stability && inst.executive) { inst = { ...inst, executive: { ...inst.executive, stability: round1(clamp(inst.executive.stability + stability, 0, 100)) } }; parts.push(`stabilità ${stability > 0 ? '+' : ''}${round1(stability)}`); }
  if (pressure) { inst = { ...inst, pressure: round1(clamp((inst.pressure ?? 30) + pressure, 0, 100)) }; parts.push(`pressione dell’opposizione ${pressure > 0 ? '+' : ''}${round1(pressure)}`); }
  // a lasting improvement of a service
  const domain = gain.service ? gain.service[0] : gain.serviceWeakest ? weakestDomain(inst, life, role) : null;
  const points = gain.service ? gain.service[1] : gain.serviceWeakest ?? 0;
  if (domain && points && !hit?.gainCancel) {
    const real = round1(points * (0.75 + rand() * 0.5));
    const id = DOMAIN_SOURCE[inst.kind]?.[domain];
    if (inst.kind === 'regione') effects.regional = { indicators: { [id]: round2(real * 0.5) }, phase: 4, lasting: true, cause: def.label };
    else if (id && inst.indicators) inst = { ...inst, indicators: { ...inst.indicators, [id]: round1(clamp((inst.indicators[id] ?? 50) + real, 0, 100)) } };
    life.dom = { ...life.dom, ...(Number.isFinite(life.dom?.[domain]) && inst.kind !== 'regione' ? { [domain]: round1(clamp(life.dom[domain] + real, 0, 100)) } : {}) };
    life = addCause(life, { date, domain, delta: real, label: def.label });
    parts.push(`${DOMAINS[domain]} ${real > 0 ? '+' : ''}${real}`);
  }
  if (hit?.text) { parts.push(hit.text); text = `${def.label}: ${hit.text}`; }
  // a commitment on the weakest theme (a proposal that binds the executive) or a push to the protests of the territory
  if (def.commitment) {
    const dom = weakestDomain(inst, life, role) ?? 'servizi';
    const area = DOMAIN_AREA[dom] ?? 'welfare';
    if (!(inst.commitments ?? []).some(item => item.status === 'aperto' && item.area === area)) {
      inst = { ...inst, commitments: [...(inst.commitments ?? []), { id: uniqueId(inst.commitments ?? [], `${decisionId}-impegno`), actId: null, area, title: `${def.label}: ${DOMAINS[dom].toLowerCase()}`, player: true, from: inst.playerGroupId ?? null, since: date, dueAt: advanceDays(date, 56), status: 'aperto' }].slice(-12) };
      parts.push(`impegno sul tema «${DOMAINS[dom].toLowerCase()}» (otto settimane)`);
    }
  }
  if (def.protestBoost) {
    const dom = weakestDomain(inst, life, 'opposizione');
    const cause = PROTEST_CAUSES.find(item => item.domain === dom && item.kinds.includes(inst.kind));
    if (cause) { life.protests = { ...life.protests, esc: { ...life.protests.esc, [cause.id]: (life.protests.esc[cause.id] ?? 0) + 1 } }; parts.push(`più attenzione dei cittadini su «${DOMAINS[dom].toLowerCase()}»`); }
  }
  const counters = { ...life.counters };
  if (def.group === 'settore') counters.settore = (counters.settore ?? 0) + 1;
  if (role === 'opposizione' && def.id.startsWith('opp-')) counters.opposizione = (counters.opposizione ?? 0) + 1;
  if (['cons-ispezione', 'cons-controllo', 'opp-accesso', 'opp-dossier'].includes(def.id)) counters.controllo = (counters.controllo ?? 0) + 1;
  if (def.id === 'cons-assemblea') counters.assemblee = (counters.assemblee ?? 0) + 1;
  life.counters = counters;
  life.cooldowns = { ...life.cooldowns, [decisionId]: advanceDays(date, (def.cooldown ?? 8) * 7) };
  life.decisions = pushCap(life.decisions, { id: def.id, date, label: def.label, group: def.group, unpop: def.unpop ?? null, sat: sat || 0, effects: parts.slice(0, 6), domain: domain ?? null }, 40);
  inst = withLife(inst, life);
  inst = { ...inst, history: [...inst.history, { date, text: `${def.label}${parts.length ? ` — ${parts.slice(0, 3).join('; ')}` : ''}.`, type: 'decisione' }].slice(-40) };
  return { inst, effects, text, parts, hit: Boolean(hit) };
}

// ---------- the objectives ----------
function measureOf(inst, life, goal) {
  const metric = goal.metric;
  switch (metric.type) {
    case 'sat': return life.sat;
    case 'domain': return life.dom?.[metric.domain] ?? null;
    case 'weakest': return life.dom?.[goal.domain] ?? null;
    case 'works': return inst.worksRecord?.completed ?? 0;
    case 'margin': return inst.budget?.margin ?? 0;
    case 'debt': return life.debt ?? 0;
    case 'revenue': return incomeTotal(life);
    case 'promises': return (inst.commitments ?? []).filter(item => item.status === 'rispettato').length;
    case 'counter': return life.counters[metric.key] ?? 0;
    default: return null;
  }
}
function newGoal(inst, life, spec, date) {
  const role = roleOf(inst);
  const goal = { id: `${spec.id}-${date}`, spec: spec.id, label: spec.label, text: spec.text, metric: spec.metric, role, since: date, due: advanceDays(date, spec.weeks * 7), status: 'in-corso', reward: spec.reward, penalty: spec.penalty, source: LIFE_SOURCE };
  if (spec.metric.type === 'weakest') { goal.domain = weakestDomain(inst, life, role); goal.label = `${spec.label}: ${DOMAINS[goal.domain] ?? ''}`.replace(/: $/, ''); }
  if (spec.metric.type === 'domain') goal.domain = spec.metric.domain;
  goal.baseline = measureOf(inst, life, goal) ?? 0;
  goal.target = round1(goal.baseline + spec.metric.delta);
  if (spec.metric.type === 'domain' || spec.metric.type === 'weakest' || spec.metric.type === 'sat') goal.target = round1(Math.min(100, goal.target));
  if (spec.metric.type === 'debt') goal.target = round1(Math.max(0, goal.baseline + spec.metric.delta));
  if (spec.metric.type === 'counter' || spec.metric.type === 'works' || spec.metric.type === 'promises') goal.target = goal.baseline + spec.metric.delta;
  return goal;
}
export function progressOf(inst, goal) {
  const life = lifeOf(inst);
  const value = measureOf(inst, life, goal);
  if (!Number.isFinite(value)) return { value: null, progress: 0 };
  const span = goal.target - goal.baseline;
  const progress = span === 0 ? 1 : clamp((value - goal.baseline) / span, 0, 1);
  return { value, progress: round2(progress) };
}
function objectivesWeek(inst, { date }) {
  let life = lifeOf(inst);
  const events = [];
  const role = roleOf(inst);
  // judge the open ones on the real data
  const goals = life.objectives.map(goal => {
    if (goal.status !== 'in-corso') return goal;
    const { value, progress } = progressOf(inst, goal);
    if (progress >= 1) { events.push({ type: 'obiettivo-esito', instId: inst.id, goalId: goal.id, title: goal.label, status: 'raggiunto', reward: goal.reward }); return { ...goal, status: 'raggiunto', closedAt: date, value, progress: 1 }; }
    if (date >= goal.due) { events.push({ type: 'obiettivo-esito', instId: inst.id, goalId: goal.id, title: goal.label, status: 'fallito', penalty: goal.penalty }); return { ...goal, status: 'fallito', closedAt: date, value, progress }; }
    return { ...goal, value, progress };
  });
  life = { ...life, objectives: goals };
  // new ones: three open at a time, one every six weeks at most (the ones of the role and of the level)
  const open = goals.filter(goal => goal.status === 'in-corso');
  if (open.length < 3 && (!life.lastObjectiveAt || weeksBetween(life.lastObjectiveAt, date) >= 6 || open.length === 0)) {
    const taken = new Set(open.map(goal => goal.spec));
    const recent = new Set(goals.filter(goal => goal.status !== 'in-corso' && weeksBetween(goal.closedAt ?? goal.since, date) < 12).map(goal => goal.spec));
    const pool = OBJECTIVES.filter(item => item.roles.includes(role) && item.kinds.includes(inst.kind) && !taken.has(item.id) && !recent.has(item.id) && (!item.needs || item.needs(life)));
    const ordered = [...pool].sort((a, b) => unitOf(`${inst.id}|${date}|${a.id}`) - unitOf(`${inst.id}|${date}|${b.id}`));
    const need = open.length === 0 ? 3 : 1;
    const created = ordered.slice(0, need).map(spec => newGoal(inst, life, spec, date));
    if (created.length) life = { ...life, objectives: [...goals, ...created].slice(-14), lastObjectiveAt: date };
  }
  return { inst: withLife(inst, life), events };
}
export const objectivesOf = inst => lifeOf(inst).objectives;
// What an objective achieved or failed does to the mandate (the record of mandateRecord reads it).
export const objectiveScore = inst => { const goals = lifeOf(inst).objectives; return clamp(goals.filter(goal => goal.status === 'raggiunto').length * 3 - goals.filter(goal => goal.status === 'fallito').length * 3, -12, 12); };
export function applyObjectiveOutcome(inst, event) {
  const life = lifeOf(inst);
  const effect = event.status === 'raggiunto' ? event.reward : event.penalty;
  if (!effect) return inst;
  let next = inst;
  const sat = effect.sat ?? 0;
  if (sat) next = withLife(next, { ...life, sat: round1(clamp(life.sat + sat, 0, 100)) });
  if (effect.stability && next.executive) next = { ...next, executive: { ...next.executive, stability: round1(clamp(next.executive.stability + effect.stability, 0, 100)) } };
  if (effect.margin && next.budget) next = { ...next, budget: { ...next.budget, margin: round1(clamp(next.budget.margin + effect.margin, 0, 100)) } };
  return next;
}

// ---------- the initiatives of the opposition ----------
function oppositionWeek(inst, { date, rand, domNow }) {
  let life = lifeOf(inst);
  const events = [];
  const O = { ...life.oppo, feed: [...life.oppo.feed] };
  // the unanswered ones expire: the pressure grows
  for (const item of [...O.feed]) {
    if (date >= item.expiresAt) {
      O.feed = O.feed.filter(entry => entry.id !== item.id);
      O.history = pushCap(O.history ?? [], { id: item.id, type: item.type, group: item.group?.label, title: item.title, date: item.date, closedAt: date, response: 'nessuna', intensity: item.intensity }, 16);
      inst = { ...inst, pressure: round1(clamp((inst.pressure ?? 30) + 3 * item.intensity, 0, 100)), executive: inst.executive ? { ...inst.executive, stability: round1(clamp(inst.executive.stability - 1.5 * item.intensity, 0, 100)) } : inst.executive };
      life = { ...lifeOf(inst), sat: round1(clamp(lifeOf(inst).sat - 0.5 * item.intensity, 0, 100)) };
      inst = withLife(inst, { ...life, oppo: O });
      events.push({ type: 'iniziativa-scaduta', instId: inst.id, title: item.title });
    }
  }
  // a mood that moves (some weeks the opposition is louder than others): the frequency and the intensity change
  const mood = round2(clamp(O.mood + (rand() - 0.5) * 0.3, 0.6, 1.5));
  O.mood = mood;
  const groups = inst.groups.filter(group => group.side !== 'maggioranza' && group.id !== inst.playerGroupId);
  life = lifeOf(inst);
  if (!groups.length || O.feed.length >= 3 || (O.lastAt && weeksBetween(O.lastAt, date) < 2)) return { inst: withLife(inst, { ...life, oppo: O }), events };
  const total = inst.seats || 1;
  const share = groups.reduce((sum, group) => sum + group.seats, 0) / total;
  const cohesion = groups.reduce((sum, group) => sum + group.cohesion * group.seats, 0) / Math.max(1, groups.reduce((sum, group) => sum + group.seats, 0));
  const weak = Object.entries(domNow ?? {}).sort((a, b) => a[1] - b[1])[0] ?? null;
  const weakSev = weak ? clamp((50 - weak[1]) / 30, 0, 1) : 0;
  const late = (inst.works ?? []).filter(work => !['completato', 'sospeso'].includes(work.stage) && (work.delayWeeks ?? 0) >= 4).sort((a, b) => b.delayWeeks - a.delayWeeks)[0] ?? null;
  const unpop = life.decisions.filter(item => item.unpop && weeksBetween(item.date, date) <= 6).at(-1) ?? null;
  const chance = clamp((0.03 + 0.24 * share + 0.003 * Math.max(0, (inst.pressure ?? 30) - 30) + 0.07 * weakSev + (life.sat < 50 ? 0.05 : 0) + (cohesion - 60) / 900) * mood, 0, 0.4);
  if (rand() >= chance) return { inst: withLife(inst, { ...life, oppo: O }), events };
  // what the opposition picks up: a real problem, a late site, an unpopular decision, the budget
  const options = [
    weak && weakSev > 0.15 && ['interrogazione', 3 * weakSev, weak[0]], weak && weakSev > 0.15 && ['dossier', 2 * weakSev, weak[0]], weak && weakSev > 0.25 && ['piazza', 1.4 * weakSev + (inst.pressure > 50 ? 1 : 0), weak[0]],
    late && ['verifica', 2.4 + late.delayWeeks / 20, 'strade', late], unpop && ['contestazione', 2.8, unpop.unpop === 'sanita' ? 'sanita' : unpop.unpop === 'trasporti' ? 'trasporti' : 'servizi', null, unpop],
    ((inst.budget?.margin ?? 50) < 35 || life.debt >= 20) && ['emendamento', 2 + life.debt / 20, null], ['interrogazione', 0.4, weak?.[0] ?? null]
  ].filter(Boolean);
  const totalW = options.reduce((sum, item) => sum + item[1], 0);
  let draw = rand() * totalW;
  const [type, , domain, work, decision] = options.find(item => (draw -= item[1]) < 0) ?? options.at(-1);
  const group = groups.sort((a, b) => b.seats * b.cohesion - a.seats * a.cohesion)[Math.floor(rand() * Math.min(2, groups.length))] ?? groups[0];
  const intensity = round2(clamp((0.35 + weakSev * 0.4 + (inst.pressure ?? 30) / 250 + (rand() - 0.5) * 0.2) * mood, 0.2, 1));
  const areaText = work ? `${work.title} (${work.delayWeeks} settimane di ritardo)` : decision ? decision.label : domain ? `${DOMAINS[domain]} (${Math.round(domNow[domain])}/100)` : type === 'emendamento' ? `bilancio con un margine di ${Math.round(inst.budget?.margin ?? 0)} punti${life.debt ? ` e un debito di ${Math.round(life.debt)}` : ''}` : 'servizi del territorio';
  const spec = INITIATIVES[type];
  const role = roleOf(inst);
  const item = { id: uniqueId(O.feed, `opp-${date}-${type}`), type, label: spec.label, group: { id: group.id, label: group.label }, domain: domain ?? null, area: domain ? DOMAIN_AREA[domain] : null, workId: work?.id ?? null, title: `${spec.label}: ${group.label}`, text: spec.text(group.label).replace('{area}', areaText), evidence: [areaText], intensity, date, expiresAt: advanceDays(date, 21), state: 'aperta', targetsPlayer: role === 'leader' || role === 'assessore', source: LIFE_SOURCE };
  O.feed = [...O.feed, item]; O.lastAt = date;
  inst = withLife(inst, { ...life, oppo: O });
  inst = { ...inst, history: [...inst.history, { date, text: item.text, type: 'opposizione' }].slice(-40) };
  events.push({ type: 'iniziativa-opposizione', instId: inst.id, initiativeId: item.id, title: item.title, group: group.label, kind: type, intensity });
  return { inst, events };
}
export const initiativesOf = inst => lifeOf(inst).oppo.feed;
export function initiativeResponses(inst, item, { capital = 99 } = {}) {
  const role = roleOf(inst);
  const table = role === 'opposizione' ? INITIATIVE_RESPONSES_OPPOSITION : INITIATIVE_RESPONSES;
  return Object.entries(table).filter(([id]) => !(role === 'consigliere' && id === 'compromesso')).map(([id, spec]) => {
    const cost = { capital: spec.cost.capital ?? 0, margin: executiveRole(role) ? spec.cost.margin ?? 0 : 0 };
    const why = cost.capital > capital ? `Servono ${cost.capital} punti di capitale politico` : cost.margin > (inst.budget?.margin ?? 0) ? 'Il bilancio non ha margine sufficiente' : null;
    return { id, label: spec.label, text: spec.text, cost, available: !why, why };
  });
}
// Answer an initiative. Returns { inst, effects, outcome, text }.
export function respondToInitiative(input, initiativeId, actionId, { date, rand = Math.random, capital = 99 } = {}) {
  let inst = input;
  const role = roleOf(inst);
  const item = lifeOf(inst).oppo.feed.find(entry => entry.id === initiativeId);
  const table = role === 'opposizione' ? INITIATIVE_RESPONSES_OPPOSITION : INITIATIVE_RESPONSES;
  const spec = table[actionId];
  if (!item || !spec) throw new Error('Questa iniziativa non è più aperta.');
  const option = initiativeResponses(inst, item, { capital }).find(entry => entry.id === actionId);
  if (option && !option.available) throw new Error(`${option.why}.`);
  let life = lifeOf(inst);
  const cost = { capital: spec.cost.capital ?? 0, margin: executiveRole(role) ? spec.cost.margin ?? 0 : 0 };
  const effects = { deltas: {}, capital: -cost.capital };
  let outcome;
  let text;
  if (role === 'opposizione') {
    const boost = spec.boost ?? 0;
    inst = { ...inst, pressure: round1(clamp((inst.pressure ?? 30) + item.intensity * (3 + boost * 6), 0, 100)), executive: inst.executive ? { ...inst.executive, stability: round1(clamp(inst.executive.stability - item.intensity * (1.5 + boost * 2), 0, 100)) } : inst.executive };
    effects.deltas = { notoriety: actionId === 'ignora' ? 0 : round2(spec.own ? 0.9 : 0.4), influence: actionId === 'competi' ? 0.3 : 0 };
    if (actionId === 'competi') life = { ...life, counters: { ...life.counters, opposizione: (life.counters.opposizione ?? 0) + 1 } };
    outcome = actionId === 'ignora' ? 'ignorata' : 'sostenuta';
    text = actionId === 'ignora' ? 'Lasci passare l’iniziativa: la giunta respira.' : actionId === 'competi' ? 'Prendi in mano il tema: la stampa parla di te.' : 'Ti unisci all’iniziativa: la pressione sulla giunta cresce.';
  } else {
    const executive = executiveRole(role);
    let calm = spec.calm * (0.8 + rand() * 0.4);
    let backfire = false;
    if (actionId === 'difendi') { const solid = life.sat >= 55 && (inst.executive?.stability ?? 60) >= 50; if (!solid || rand() < 0.25) { backfire = true; calm = -0.2; } }
    const left = round2(clamp(item.intensity * (1 - calm), 0, 1));
    outcome = backfire ? 'inasprita' : left < 0.2 ? 'risolta' : left < item.intensity * 0.8 ? 'attenuata' : 'invariata';
    const press = outcome === 'risolta' ? -3 : outcome === 'attenuata' ? -1.5 : outcome === 'inasprita' ? 3 : 0;
    inst = { ...inst, pressure: round1(clamp((inst.pressure ?? 30) + press * item.intensity * 1.5, 0, 100)), budget: inst.budget ? { ...inst.budget, margin: round1(clamp(inst.budget.margin - cost.margin, 0, 100)) } : inst.budget, executive: inst.executive ? { ...inst.executive, stability: round1(clamp(inst.executive.stability + (outcome === 'risolta' ? 2 : outcome === 'attenuata' ? 1 : outcome === 'inasprita' ? -2 : 0), 0, 100)) } : inst.executive };
    life = { ...life, outlays: round1(life.outlays + cost.margin), sat: round1(clamp(life.sat + (outcome === 'risolta' ? 0.6 : outcome === 'inasprita' ? -0.6 : 0), 0, 100)) };
    if (spec.commitment && item.area && executive) inst = { ...inst, commitments: [...(inst.commitments ?? []), { id: uniqueId(inst.commitments ?? [], `${item.id}-impegno`), actId: null, area: item.area, title: `Compromesso con ${item.group.label}: ${DOMAINS[item.domain] ?? 'servizi'}`.toLowerCase().replace(/^./, c => c.toUpperCase()), player: false, from: item.group.id, since: date, dueAt: advanceDays(date, 56), status: 'aperto' }].slice(-12) }, text = 'Il compromesso diventa un impegno: la giunta deve dare seguito entro due mesi.';
    effects.deltas = { reputation: outcome === 'risolta' ? 0.4 : outcome === 'attenuata' ? 0.2 : outcome === 'inasprita' ? -0.4 : 0, notoriety: actionId === 'ignora' ? 0 : 0.2 };
    text = text ?? ({ risolta: 'La questione si chiude: il gruppo prende atto della risposta.', attenuata: 'Il tono cala, ma il gruppo resta in attesa dei fatti.', inasprita: 'La risposta non convince: l’opposizione alza i toni.', invariata: 'Il gruppo non cambia posizione.' })[outcome];
  }
  const O = { ...life.oppo, feed: life.oppo.feed.filter(entry => entry.id !== initiativeId), history: pushCap(life.oppo.history ?? [], { id: item.id, type: item.type, group: item.group.label, title: item.title, date: item.date, closedAt: date, response: actionId, outcome, intensity: item.intensity }, 16) };
  life = { ...life, oppo: O };
  inst = withLife(inst, life);
  inst = { ...inst, history: [...inst.history, { date, text: `${item.title}: ${spec.label.toLowerCase()} — ${outcome}.`, type: 'opposizione' }].slice(-40) };
  return { inst, effects, outcome, text };
}

// ---------- the dashboard ----------
const DELTA_WORDS = Object.freeze({ up: 'migliorato', down: 'peggiorato', flat: 'invariato' });
export function dashboardOf(inst, { date = null, capital = 99 } = {}) {
  const life = lifeOf(inst);
  const first = life.snaps[0] ?? null;
  const dom = life.dom ?? {};
  const startDom = first?.dom ?? {};
  const sat = life.sat ?? average(dom);
  const satStart = life.satStart ?? sat;
  const svc = average(dom);
  const svcStart = first?.svc ?? svc;
  const record = inst.worksRecord ?? {};
  const open = (inst.works ?? []).filter(work => !['completato', 'sospeso'].includes(work.stage));
  const lateWorks = open.filter(work => (work.delayWeeks ?? 0) >= 4);
  const suspended = (inst.works ?? []).filter(work => work.stage === 'sospeso');
  const commitments = inst.commitments ?? [];
  const domains = Object.keys(DOMAINS).filter(id => Number.isFinite(dom[id])).map(id => {
    const now = dom[id], then = Number.isFinite(startDom[id]) ? startDom[id] : now;
    const delta = round1(now - then);
    const causes = life.causes.filter(cause => cause.domain === id).slice(-3).map(cause => ({ date: cause.date, label: cause.label, delta: cause.delta }));
    const trend = delta >= 1 ? 'up' : delta <= -1 ? 'down' : 'flat';
    const why = causes.length ? `${causes.map(cause => `${cause.label} (${cause.delta > 0 ? '+' : ''}${cause.delta})`).join('; ')}` : trend === 'down' ? 'Nessuna decisione recente lo ha sostenuto: i servizi calano se non vengono curati.' : trend === 'up' ? 'Migliora grazie agli atti e alle opere approvate in questo mandato.' : 'Nessuna decisione o opera recente lo ha spostato.';
    return { id, label: DOMAINS[id], now, then, delta, trend, trendWord: DELTA_WORDS[trend], why, causes };
  });
  const series = key => life.snaps.map(item => ({ d: item.d, v: item[key] })).filter(item => Number.isFinite(item.v));
  const kpis = {
    sat: { now: round1(sat), then: round1(satStart), delta: round1(sat - satStart) },
    services: { now: svc, then: svcStart, delta: svc !== null && svcStart !== null ? round1(svc - svcStart) : 0 },
    margin: { now: round1(inst.budget?.margin ?? 0), points: round1(inst.budget?.margin ?? 0), euro: euroOfPoints(inst, inst.budget?.margin ?? 0) },
    income: { total: incomeTotal(life), euro: euroOfPoints(inst, incomeTotal(life)), bySource: Object.entries(life.income).filter(([, value]) => value > 0).map(([id, value]) => ({ id, label: REVENUE_SOURCES[id] ?? id, value: round1(value), euro: euroOfPoints(inst, value) })) },
    outlays: { total: round1(life.outlays), euro: euroOfPoints(inst, life.outlays) },
    debt: { now: round1(life.debt), euro: euroOfPoints(inst, life.debt), interestPerWeek: round2(life.debt * 0.004) },
    works: { open: open.length, completed: record.completed ?? 0, late: lateWorks.length, suspended: suspended.length, delayWeeks: record.delayWeeks ?? 0 },
    stability: Math.round(inst.executive?.stability ?? 0), pressure: Math.round(inst.pressure ?? 0),
    promises: { kept: commitments.filter(item => item.status === 'rispettato').length, broken: commitments.filter(item => item.status === 'disatteso').length, open: commitments.filter(item => item.status === 'aperto').length }
  };
  const decisions = life.decisions.slice(-10).reverse().map(item => ({ date: item.date, label: item.label, effects: item.effects }));
  const protestsSummary = { open: life.protests.active.length, answered: life.counters.protestsAnswered ?? 0, history: life.protests.history.slice(-6).reverse() };
  return { kpis, domains, series: { sat: series('sat'), svc: series('svc'), margin: series('margin'), debt: series('debt') }, decisions, protests: protestsSummary, objectives: life.objectives, suggestions: suggestionsOf(inst, { date, capital, kpis, domains, life }), start: first?.d ?? inst.since, rating: objectiveScore(inst) };
}
// Suggestions from the real data of the game (never generic): the weakest services with the decisions that would help, the protests and the initiatives waiting, the debt, the promises near the deadline.
function suggestionsOf(inst, { date, capital, kpis, domains, life }) {
  const out = [];
  const available = decisionsFor(inst, { date, capital });
  const byDomain = domain => available.filter(item => item.available && item.gain && ((item.gain.service ?? [])[0] === domain || (item.gain.serviceWeakest && roleOf(inst) === 'assessore')));
  for (const domain of [...domains].sort((a, b) => a.now - b.now).slice(0, 2).filter(item => item.now < 60)) {
    const options = byDomain(domain.id).slice(0, 2);
    const names = options.map(item => `«${item.label}» (${item.cost.margin ? `${item.cost.margin} punti` : 'senza spesa'}${item.cost.capital ? `, ${item.cost.capital} cap.` : ''}, circa +${(item.gain.service ?? [])[1] ?? item.gain.serviceWeakest} su ${domain.label.toLowerCase()})`);
    out.push({ kind: 'servizio', domain: domain.id, text: `${domain.label} è a ${Math.round(domain.now)}/100${domain.delta < 0 ? `, ${Math.abs(domain.delta)} punti in meno dall’inizio` : ''}.${names.length ? ` Puoi agire con ${names.join(' o ')}.` : roleOf(inst) === 'opposizione' || roleOf(inst) === 'consigliere' ? ' Presenta un atto o un’iniziativa sul tema.' : ' Nessuna decisione disponibile ora: aspetta o libera risorse.'}`, decisions: options.map(item => item.id) });
  }
  if (kpis.debt.now >= 12) out.push({ kind: 'debito', text: `Il debito è a ${Math.round(kpis.debt.now)} punti e costa ${kpis.debt.interestPerWeek} punti di bilancio ogni settimana: un piano di rientro lo riduce.`, decisions: ['rientro-debito'] });
  if (kpis.margin.points < 25) out.push({ kind: 'bilancio', text: `Il margine di bilancio è basso (${Math.round(kpis.margin.points)} punti): cerca entrate (bandi, concessioni, patrimonio) prima di avviare altre spese.`, decisions: available.filter(item => item.available && item.revenue).slice(0, 3).map(item => item.id) });
  if (life.protests.active.length) out.push({ kind: 'proteste', text: `${life.protests.active.length === 1 ? 'C’è una protesta aperta' : `Ci sono ${life.protests.active.length} proteste aperte`}: «${life.protests.active[0].title}». Se non rispondi entro ${Math.max(0, weeksBetween(date, life.protests.active[0].expiresAt))} settimane, conta come ignorata.` });
  if (life.oppo.feed.length) out.push({ kind: 'opposizione', text: `${life.oppo.feed.length === 1 ? 'Un’iniziativa' : `${life.oppo.feed.length} iniziative`} dell’opposizione aspetta${life.oppo.feed.length === 1 ? '' : 'no'} una risposta: «${life.oppo.feed[0].title}».` });
  const due = (inst.commitments ?? []).filter(item => item.status === 'aperto' && item.dueAt && weeksBetween(date, item.dueAt) <= 3 && weeksBetween(date, item.dueAt) >= 0);
  if (due.length) out.push({ kind: 'impegni', text: `Un impegno scade a breve: «${due[0].title}». Un atto dell’esecutivo sul tema lo mantiene.` });
  const late = (inst.works ?? []).filter(work => (work.delayWeeks ?? 0) >= 4 && !['completato', 'sospeso'].includes(work.stage))[0];
  if (late) out.push({ kind: 'opere', text: `L’opera «${late.title}» ha ${late.delayWeeks} settimane di ritardo: rifinanziarla o accelerarla evita proteste e rilievi dell’opposizione.` });
  return out.slice(0, 6);
}
// A summary of the mandate for the objectives page and the record: the progress of each one (value now, target, deadline).
export function objectivesView(inst, { date = null } = {}) {
  return lifeOf(inst).objectives.map(goal => { const { value, progress } = goal.status === 'in-corso' ? progressOf(inst, goal) : { value: goal.value ?? null, progress: goal.progress ?? 0 }; return { ...goal, value, progress, weeksLeft: goal.status === 'in-corso' && date ? Math.max(0, weeksBetween(date, goal.due)) : null }; });
}
