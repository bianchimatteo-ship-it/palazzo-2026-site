// THE NATIONAL SECRETARIAT AS A WORKING ROOM: the membership card and what its design does, the meetings, the tasks with a person in charge and a deadline. Pure rules on the organisation of the party: the career
// engine pays the costs, draws the outcomes and writes the diary; the store checks who may decide; the Multiplayer server runs the same functions. The weekly engine of the organisation only reads the
// three numbers left in org.card.effects.
import { CARD_COLORS, CARD_GROUPS, CARD_INKS, CARD_RULES, MEETINGS, MEETING_RULES, TASKS, TASK_BY_ID, TASK_RULES } from '../data/simulation/party-office-rules.js?v=20261224-12';
import { sizeFactor } from './membership-ops.js?v=20261224-12';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const round = (value, digits = 3) => Math.round(value * 10 ** digits) / 10 ** digits;
const isColor = value => /^#[\da-f]{6}$/i.test(value ?? '');
const light = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
export const officeOf = org => ({ meetings: [], tasks: [], log: [], ...(org?.office ?? {}) });
const note = (org, week, kind, text, tone = 'neutral') => { const office = officeOf(org); org.office = { ...office, log: [{ week, kind, text, tone, source: 'simulation' }, ...office.log].slice(0, TASK_RULES.log) }; };

// ---------- the membership card ----------
export const DEFAULT_CARD = Object.freeze({ model: 'classica', style: 'istituzionale', symbol: 'piccolo', decor: 'nessuna', heading: 'tessera', memory: 'nessuno', color: null, ink: '#ffffff' });
export const cardOf = org => ({ ...DEFAULT_CARD, ...(org?.card?.design ?? {}) });
export function cleanCard(input = {}, base = DEFAULT_CARD) {
  const design = { ...DEFAULT_CARD, ...base };
  for (const group of CARD_GROUPS) if (group.options.some(item => item.id === input[group.id])) design[group.id] = input[group.id];
  if (CARD_COLORS.includes(input.color) || (isColor(input.color) && input.color === base.color)) design.color = input.color;
  else if (input.color === '' || input.color === null) design.color = null;
  if (CARD_INKS.includes(input.ink)) design.ink = input.ink;
  return design;
}
const optionOf = (design, group) => group.options.find(item => item.id === design[group.id]) ?? group.options[0];
// Why a commemorative detail cannot be printed today (null = it can).
export function cardNeed(need, { org, week }) {
  if (need === 'giovane-partito') return week <= CARD_RULES.youngWeeks || org?.founder ? null : 'La serie numerata si stampa solo nei primi due anni o per un partito fondato da te.';
  if (need === 'congresso-recente') { const last = org?.congress?.lastWeek; return Number.isFinite(last) && week - last <= CARD_RULES.congressWeeks ? null : 'Serve un congresso negli ultimi sei mesi.'; }
  return null;
}
// What a design costs and what it does, before anything is decided: the same function the decision uses.
export function cardPreview(party, input = {}, { week = 0 } = {}) {
  const org = party?.org, current = org?.card ?? null, design = cleanCard(input, cardOf(org));
  const partyColor = isColor(party?.color) ? party.color : '#264d82', color = design.color ?? partyColor;
  const chosen = CARD_GROUPS.map(group => ({ group: group.id, ...optionOf(design, group) }));
  const sum = key => chosen.reduce((total, item) => total + (item[key] ?? 0), 0);
  let attract = sum('attract'), loyal = sum('loyal'), known = sum('known');
  const reasons = [], readable = contrast(color, design.ink);
  if (readable < 3) { attract -= 3; known -= 3; reasons.push(['bad', 'Il testo si legge male su questo colore.']); }
  else if (readable >= 7) { known += 1; reasons.push(['good', 'Testo molto leggibile.']); }
  if (color.toLowerCase() === partyColor.toLowerCase()) { known += 2; loyal += 1; reasons.push(['good', 'È il colore del partito: si riconosce subito.']); }
  else { known -= 1; reasons.push(['neutral', 'Il colore non è quello del partito: si riconosce meno.']); }
  if (design.style === 'giovane' && design.model === 'libretto') { attract -= 1; reasons.push(['neutral', 'Stile giovane e libretto tirano in direzioni opposte.']); }
  if (design.style === 'giovane' && design.model === 'digitale') { attract += 1; reasons.push(['good', 'Stile giovane e tessera digitale si aiutano.']); }
  if (design.style === 'istituzionale' && design.decor === 'trama') { loyal += 1; reasons.push(['good', 'La trama di sicurezza rafforza lo stile istituzionale.']); }
  const since = current ? week - current.week : null;
  const hurry = since !== null && since < CARD_RULES.hurryWeeks;
  if (hurry) { loyal += CARD_RULES.hurryLoyal; reasons.push(['bad', 'Hai già cambiato tessera da meno di un anno: chi l’ha appena ritirata si irrita.']); }
  const factor = chosen.reduce((total, item) => total * (item.cost ?? 1), 1), members = Math.max(0, org?.members ?? 0);
  const cost = Math.round((CARD_RULES.base * sizeFactor(org) + Math.min(members, 60000) * CARD_RULES.perMember) * factor / 10) * 10;
  const effects = { join: round(clamp(attract, -8, 14) * CARD_RULES.joinPoint), stay: round(clamp(loyal, -8, 18) * CARD_RULES.leavePoint), known: round(clamp(known, -6, 12) * CARD_RULES.campaignPoint) };
  const same = current && JSON.stringify(cleanCard({}, current.design)) === JSON.stringify(design);
  const missing = chosen.map(item => cardNeed(item.needs, { org, week })).find(Boolean) ?? null;
  const blocked = !org ? 'Serve un partito.' : same ? 'È già la tessera in uso.' : missing
    ?? (since !== null && since < CARD_RULES.cooldownWeeks ? `La tessera si può cambiare di nuovo tra ${CARD_RULES.cooldownWeeks - since} settimane.` : (org.treasury?.balance ?? 0) < cost ? `La tesoreria non basta: servono ${cost.toLocaleString('it-IT')} €.` : null);
  return { design, color, partyColor, cost, points: { attract, loyal, known }, effects, notoriety: round(Math.max(0, known) * CARD_RULES.notorietyPoint, 2), reasons, blocked, ok: !blocked, weeks: { novelty: CARD_RULES.noveltyWeeks, known: CARD_RULES.knownWeeks } };
}
export function issueCard(party, input, { week, date, book }) {
  const preview = cardPreview(party, input, { week });
  if (!preview.ok) throw new Error(preview.blocked);
  const org = party.org, edition = (org.card?.edition ?? 0) + 1;
  book(org, -preview.cost, 'tesseramento', 'Nuova tessera del partito');
  org.card = { design: preview.design, week, date, edition, cost: preview.cost, effects: { ...preview.effects }, notoriety: preview.notoriety, printed: org.members, source: 'simulation' };
  note(org, week, 'tessera', `Nuova tessera del partito: edizione ${edition}`, 'good');
  return { preview, line: `Nuova tessera del partito: ${preview.cost.toLocaleString('it-IT')} € dalla tesoreria` };
}
// The card in use, week after week: the novelty that brings people in fades, the bond that keeps them stays.
export function cardWeek(org, week) {
  const card = org?.card;
  if (!card) return { notoriety: 0 };
  const age = week - card.week, base = card.base ?? (card.base = { ...card.effects });
  const fresh = clamp(1 - age / CARD_RULES.noveltyWeeks, 0.3, 1);
  card.effects = { join: round(base.join > 0 ? base.join * fresh : base.join), stay: base.stay, known: round(base.known > 0 ? base.known * clamp(fresh, 0.5, 1) : base.known) };
  return { notoriety: age <= CARD_RULES.knownWeeks ? card.notoriety ?? 0 : 0 };
}

// ---------- the officers ----------
// Who may be given a task: the people who hold a national post, with how fit they are for it. A task nobody is competent for goes to the secretary in person, at worse odds.
export function officersFor(taskId, appointments = {}, org = null) {
  const spec = TASK_BY_ID[taskId];
  if (!spec) return [];
  const busy = new Set(officeOf(org).tasks.map(item => item.postId));
  return Object.entries(appointments ?? {}).filter(([, holder]) => holder?.name).map(([postId, holder]) => ({ postId, personId: holder.personId ?? null, name: holder.name, fit: Math.round(holder.fit ?? 50), natural: spec.officers.includes(postId), busy: busy.has(postId) }))
    .sort((a, b) => Number(b.natural) - Number(a.natural) || b.fit - a.fit);
}
export function taskPreview(party, taskId, postId, { week = 0, appointments = {}, problem = null } = {}) {
  const org = party?.org, spec = TASK_BY_ID[taskId], office = officeOf(org);
  if (!spec || !org) return null;
  const officer = postId === 'segretario' ? { postId, name: 'Tu', fit: 45, natural: false, busy: office.tasks.some(item => item.postId === 'segretario') } : officersFor(taskId, appointments, org).find(item => item.postId === postId) ?? null;
  const chance = officer ? round(clamp(0.34 + (officer.fit - 50) / 140 + (officer.natural ? 0.16 : 0) + ((org.cohesion ?? 50) - 50) / 300, 0.12, 0.92), 2) : null;
  const blocked = !officer ? 'Scegli chi se ne occupa.' : office.tasks.some(item => item.id === taskId) ? 'Questo incarico è già in corso.' : office.tasks.length >= TASK_RULES.simultaneous ? `Non più di ${TASK_RULES.simultaneous} incarichi insieme.` : officer.busy ? 'Ha già un incarico in corso.' : problem;
  return { id: taskId, spec, officer, chance, weeks: spec.weeks, due: week + spec.weeks, blocked, ok: !blocked };
}
export function openTask(party, preview, { week }) {
  const org = party.org, office = officeOf(org);
  org.office = { ...office, tasks: [...office.tasks, { id: preview.id, postId: preview.officer.postId, personId: preview.officer.personId ?? null, name: preview.officer.name, chance: preview.chance, startWeek: week, dueWeek: preview.due, pushed: false }] };
  note(org, week, 'incarico', `${preview.spec.label}: se ne occupa ${preview.officer.name === 'Tu' ? 'il segretario' : preview.officer.name}`);
}
export function pushTask(party, taskId, { week }) {
  const org = party?.org, office = officeOf(org), task = office.tasks.find(item => item.id === taskId);
  if (!task) throw new Error('Incarico non trovato.');
  if (task.pushed) throw new Error('Lo hai già sollecitato.');
  org.office = { ...office, tasks: office.tasks.map(item => item === task ? { ...item, pushed: true, chance: round(clamp(item.chance + TASK_RULES.pushGain, 0, 0.95), 2) } : item) };
  note(org, week, 'incarico', `Sollecito: ${TASK_BY_ID[taskId].label.toLowerCase()}`);
}
export function dropTask(party, taskId, { week }) {
  const org = party?.org, office = officeOf(org);
  if (!office.tasks.some(item => item.id === taskId)) throw new Error('Incarico non trovato.');
  org.office = { ...office, tasks: office.tasks.filter(item => item.id !== taskId) };
  note(org, week, 'incarico', `Incarico ritirato: ${TASK_BY_ID[taskId].label.toLowerCase()}`, 'bad');
}
// The effects that live in the organisation itself; the rest (stats, preparation) goes back to the career engine.
export function applyOffice(org, effects = {}, { week, book = null, scale = 1, lines = [] } = {}) {
  const weakest = [...(org.sections ?? [])].sort((a, b) => a.vitality - b.vitality).slice(0, 3);
  if (effects.weak && weakest.length) { for (const section of weakest) section.vitality = Math.round(clamp(section.vitality + effects.weak * scale, 0, 100)); lines.push(`Sezioni più deboli: vitalità +${Math.round(effects.weak * scale)}`); }
  if (effects.conflicts && org.conflicts?.length) { for (const conflict of org.conflicts) conflict.intensity = Math.round(clamp(conflict.intensity + effects.conflicts * scale, 0, 100)); lines.push(`Conflitti interni ${effects.conflicts > 0 ? '+' : '−'}${Math.abs(Math.round(effects.conflicts * scale))}`); }
  if (effects.cohesion) { org.cohesion = Math.round(clamp(org.cohesion + effects.cohesion * scale, 0, 100)); lines.push(`Coesione ${effects.cohesion > 0 ? '+' : '−'}${Math.abs(Math.round(effects.cohesion * scale))}`); }
  if (effects.discipline) { org.discipline = Math.round(clamp(org.discipline + effects.discipline * scale, 0, 100)); lines.push(`Disciplina ${effects.discipline > 0 ? '+' : '−'}${Math.abs(Math.round(effects.discipline * scale))}`); }
  if (effects.boost && org.membership) { org.membership = { ...org.membership, boost: round((org.membership.boost ?? 0) + effects.boost * scale, 5) }; lines.push('Più adesioni nelle prossime settimane'); }
  if (effects.members) { const gained = Math.max(1, Math.round(org.members * effects.members * scale)); lines.push(`Iscritti +${gained.toLocaleString('it-IT')}`); org.pendingMembers = gained; }
  if (effects.fund && book) { const amount = Math.round(260 * sizeFactor(org) * effects.fund * scale / 10) * 10; book(org, amount, 'contributi', 'Raccolta fondi della segreteria'); lines.push(`Tesoreria +${amount.toLocaleString('it-IT')} €`); }
  if (effects.savings && book) { const last = org.treasury?.history?.at(-1)?.expense ?? 0, amount = Math.max(60, Math.round(last * 4 * effects.savings * scale / 10) * 10); book(org, amount, 'contributi', 'Risparmi decisi in segreteria'); lines.push(`Tesoreria +${amount.toLocaleString('it-IT')} €`); }
  return lines;
}
export const takePending = org => { const count = org.pendingMembers ?? 0; delete org.pendingMembers; return count; };

// ---------- the meetings ----------
// How well a meeting goes depends on who comes: the posts that are filled and how united the party is.
export function meetingPreview(party, id, { week = 0, appointments = {}, electionWeeks = null, openPromises = 0, problem = null } = {}) {
  const spec = MEETINGS.find(item => item.id === id), org = party?.org;
  if (!spec || !org) return null;
  const last = officeOf(org).meetings[0], filled = Object.values(appointments ?? {}).filter(item => item?.name).length;
  const yieldOf = round(clamp(0.55 + filled * 0.05 + ((org.cohesion ?? 50) - 50) / 250, MEETING_RULES.floor, MEETING_RULES.ceiling), 2);
  const need = spec.needs === 'voto' ? (electionWeeks === null || electionWeeks > 26 ? 'Non si vota nei prossimi sei mesi.' : null) : spec.needs === 'promesse' ? (openPromises ? null : 'Non hai promesse aperte.') : null;
  const wait = last ? MEETING_RULES.every - (week - last.week) : 0;
  const blocked = wait > 0 ? `La segreteria si è riunita da poco: di nuovo tra ${wait} ${wait === 1 ? 'settimana' : 'settimane'}.` : need ?? problem;
  return { id, spec, yield: yieldOf, filled, blocked, ok: !blocked };
}
export function recordMeeting(org, id, { week, yieldOf }) {
  const office = officeOf(org), spec = MEETINGS.find(item => item.id === id);
  org.office = { ...office, meetings: [{ id, week, yield: yieldOf }, ...office.meetings].slice(0, 12) };
  note(org, week, 'riunione', `Riunione della segreteria: ${spec.label.toLowerCase()}`, 'good');
}
// The tasks that fall due this week: `roll` is only asked for those, so a party without tasks draws nothing.
export function dueTasks(org, { week, roll, appointments = {} }) {
  const office = officeOf(org), due = office.tasks.filter(item => item.dueWeek <= week);
  if (!due.length) return [];
  org.office = { ...office, tasks: office.tasks.filter(item => item.dueWeek > week) };
  return due.map(task => {
    const spec = TASK_BY_ID[task.id], gone = task.postId !== 'segretario' && appointments?.[task.postId]?.name !== task.name;
    const chance = gone ? task.chance * 0.5 : task.chance, won = roll() < chance;
    note(org, week, 'incarico', `${spec.label}: ${won ? 'riuscito' : gone ? 'non riuscito, chi se ne occupava ha lasciato l’incarico' : 'non riuscito'}`, won ? 'good' : 'bad');
    return { task, spec, won, gone, effects: won ? spec.good : spec.bad };
  });
}
export { CARD_COLORS, CARD_GROUPS, CARD_INKS, MEETINGS, MEETING_RULES, TASKS, TASK_RULES };
// The week of the secretariat, called by the career engine: the card ages, the tasks that fall due are decided. What touches the player goes back in `effects`.
export function officeWeek(org, { week, roll, appointments = {}, book = null, addMembers = null }) {
  const lines = [], stats = {}, card = cardWeek(org, week);
  let prep = 0;
  if (card.notoriety) stats.notoriety = card.notoriety;
  for (const item of dueTasks(org, { week, roll, appointments })) {
    const told = applyOffice(org, item.effects, { week, book });
    const gained = takePending(org);
    if (gained && addMembers) addMembers(org, gained);
    for (const [key, value] of Object.entries(item.effects.stats ?? {})) stats[key] = round((stats[key] ?? 0) + value, 2);
    prep += item.effects.prep ?? 0;
    lines.push(`${item.spec.label}: ${item.won ? 'incarico riuscito' : 'incarico non riuscito'}${told.length ? ` · ${told.join(' · ')}` : ''}`);
  }
  return { lines, effects: { stats, ...(prep ? { prep } : {}) } };
}
