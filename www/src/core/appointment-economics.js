// What a nomination really costs and does (the positions of core/people-engine.js POSITIONS). Pure functions; the store books the cost and applies the effects and the page shows both BEFORE the player confirms.
//   · COST: by the level of the position (national, regional, parliamentary group): money (from the TREASURY of the party for who leads it, from the personal funds otherwise — a personal team costs less than a party
//     structure) and political capital, more when a holder is replaced (the one who is passed over remembers it: bond and grievance are in people-engine.js).
//   · EFFECT: the person's COMPATIBILITY (0–100) decides it: a good fit improves the part of the organization the position looks after (cohesion, discipline, the life of the sections, the communication, the cadres, the flow of
//     new members), a bad fit worsens it. The effect is booked once, at the nomination, and the weekly bonus to the staff skills (people-engine.js appointmentBonus) goes on as before.
//   · TERM: two years (104 weeks), renewable once for the same person in the same position; a third consecutive term is not possible (the history is kept in game.appointmentLog).
import { POST_LIMIT_TEXT, TERM_WEEKS, termOf } from './people-engine.js?v=20261225-9';
export { TERM_WEEKS };
export const MAX_CONSECUTIVE_TERMS = 2;
const TIERS = Object.freeze({ nazionale: { treasury: 600, funds: 250, capital: 2 }, regionale: { treasury: 350, funds: 150, capital: 1 }, parlamentare: { treasury: 0, funds: 100, capital: 2 } });
export const APPOINTMENT_RULES = Object.freeze({
  organizzazione: { tier: 'nazionale', effects: { vitality: 3, cohesion: 1, members: 0.0004 }, says: 'sezioni più vive e nuove adesioni' },
  comunicazione: { tier: 'nazionale', effects: { communication: 1, cohesion: 0.5, members: 0.0006 }, says: 'comunicazione e adesioni' },
  tesoriere: { tier: 'nazionale', effects: { discipline: 1, cadres: 1 }, says: 'conti in ordine e quadri più stabili' },
  territorio: { tier: 'regionale', effects: { vitality: 4, members: 0.0004 }, says: 'sezioni e territorio' },
  candidature: { tier: 'nazionale', effects: { cohesion: 1.5, discipline: 1 }, says: 'liste più condivise' },
  campagna: { tier: 'nazionale', effects: { communication: 1, vitality: 2 }, says: 'regia della campagna e militanza' },
  regionale: { tier: 'regionale', effects: { cohesion: 2, vitality: 2 }, says: 'federazioni più unite' },
  segreteria: { tier: 'nazionale', effects: { discipline: 3, cohesion: 1 }, says: 'disciplina interna' },
  capogruppo: { tier: 'parlamentare', effects: { discipline: 2 }, says: 'disciplina del gruppo in Aula' }
});
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const fitScale = fit => clamp((fit - 50) / 50, -1, 1);
const label = key => ({ vitality: 'vitalità delle sezioni', cohesion: 'coesione', discipline: 'disciplina', communication: 'comunicazione', cadres: 'quadri', members: 'nuove adesioni' })[key] ?? key;
// the effect as the page says it: the members' one is a weekly join rate (a fraction, fading in a few weeks), shown in percentage points; the others are points of the indicator
const effectText = effect => effect.key === 'members' ? `${effect.label} ${effect.amount >= 0 ? '+' : ''}${(effect.amount * 100).toFixed(2).replace('.', ',')} punti % a settimana, in calo` : `${effect.label} ${effect.amount >= 0 ? '+' : ''}${String(effect.amount).replace('.', ',')}`;
// An effect smaller than one point is NOT lost to the rounding of the indicator: the remainder is carried (org.effectCarry, additive field: missing = nothing carried) and added to the next one, so that the
// sum of the effects booked is exactly the sum announced by the previews.
function addWhole(org, key, amount, min = 0, max = 100) {
  const carry = { ...(org.effectCarry ?? {}) };
  const total = (carry[key] ?? 0) + amount;
  const before = org[key], next = Math.round(clamp(before + total, min, max)), delta = next - before;
  carry[key] = Math.round((total - delta) * 1000) / 1000;
  org.effectCarry = carry; org[key] = next;
  return delta;
}
// How many consecutive terms this person already holds in this position (from the log: nominations of the same person without anyone else in between).
export function consecutiveTerms(log = [], positionId, personId) {
  let terms = 0;
  for (const entry of log.filter(item => item.positionId === positionId)) {   // newest first
    if (!entry.personId) continue;   // a post left vacant for a while does not start the count again: only someone else in between does
    if (entry.personId !== personId) break;
    terms++;
  }
  return terms;
}
// What it would cost and do. `leader`: who pays from the treasury (leads the party); `fit`: the compatibility score of the person (null for removing a holder). Returns { cost, effects, lines, blocked }.
export function appointmentPreview({ positionId, fit = null, leader = false, hasOrg = false, replacing = false, resources = {}, treasury = 0, log = [], personId = null, week = 0, current = null, noParty = false, posts = 0 }) {
  const rule = APPOINTMENT_RULES[positionId];
  if (!rule) return null;
  const tier = TIERS[rule.tier];
  const fromTreasury = leader && hasOrg;
  const money = fromTreasury ? tier.treasury : tier.funds;
  const renewing = Boolean(personId && current?.personId === personId), again = !renewing && Boolean(personId) && log.some(item => item.positionId === positionId && item.personId === personId && week - item.week < TERM_WEEKS);
  const cost = renewing ? { money: 0, source: fromTreasury ? 'tesoreria del partito' : 'fondi personali', capital: tier.capital } : { money, source: fromTreasury ? 'tesoreria del partito' : 'fondi personali', capital: tier.capital + (replacing ? 1 : 0) };
  const scale = fit === null || renewing || again ? 0 : fitScale(fit);
  const effects = Object.entries(rule.effects).map(([key, value]) => ({ key, label: label(key), amount: key === 'members' ? Math.round(value * scale * 10000) / 10000 : Math.round(value * scale * 100) / 100 }));
  let blocked = null;
  const pool = fromTreasury ? treasury : resources.funds ?? 0;
  if (fit !== null) {
    if (noParty) blocked = NO_PARTY_POSTS;
    else if (consecutiveTerms(log, positionId, personId) >= MAX_CONSECUTIVE_TERMS) blocked = `Ha già svolto ${MAX_CONSECUTIVE_TERMS} mandati consecutivi in questo incarico: serve qualcun altro.`;
    else if (renewing && !termOf(current, week).renewable) blocked = `Si può confermare negli ultimi due mesi del mandato: mancano ${termOf(current, week).left} settimane.`;
    else if (posts >= 2) blocked = POST_LIMIT_TEXT;
    else if (pool < cost.money) blocked = fromTreasury ? 'La tesoreria del partito non basta.' : 'I fondi personali non bastano.';
    else if ((resources.politicalCapital ?? 0) < cost.capital) blocked = `Servono ${cost.capital} punti di capitale politico.`;
  }
  const expires = current?.since != null ? current.since + TERM_WEEKS : null;
  const lines = [renewing ? 'Conferma per altri due anni: finisce la proroga e la compatibilità torna piena.' : again ? 'Ha lasciato questo incarico da meno di due anni: gli effetti della nomina non si ripetono, il lavoro di ogni settimana sì.' : fit === null ? 'Incarico lasciato vacante: nessun costo, ma si perde il bonus allo staff.' : `${effects.map(effectText).join(' · ')}${scale < 0 ? ' · compatibilità bassa: peggiora' : scale === 0 ? ' · compatibilità media: nessun effetto' : ''}`];
  return { cost, effects, lines, blocked, renewing, again, fromTreasury, expires, says: rule.says, termWeeks: TERM_WEEKS };
}
// Applies the effects to the organization (a copy made by the caller). Returns the lines for the chronicle.
export function applyAppointmentEffects(org, positionId, fit, week = 0) {
  const rule = APPOINTMENT_RULES[positionId];
  if (!org || !rule) return [];
  const scale = fitScale(fit), lines = [];
  for (const [key, value] of Object.entries(rule.effects)) {
    const amount = value * scale;
    if (key === 'vitality') { const carry = { ...(org.effectCarry ?? {}) }; const total = (carry.vitality ?? 0) + amount; const delta = Math.round(total); carry.vitality = Math.round((total - delta) * 1000) / 1000; org.effectCarry = carry; if (delta) for (const section of org.sections) section.vitality = Math.round(clamp(section.vitality + delta, 0, 100)); }
    else if (key === 'cohesion') addWhole(org, 'cohesion', amount);
    else if (key === 'discipline') addWhole(org, 'discipline', amount);
    else if (key === 'cadres') org.cadres = Math.max(0, Math.round(org.cadres + amount));
    else if (key === 'members') org.membership = { ...(org.membership ?? {}), boost: Math.max(0, (org.membership?.boost ?? 0) + amount) };
    else if (key === 'communication' && amount > 0) org.lastCommunicationWeek = week;
    lines.push(effectText({ key, label: label(key), amount: key === 'members' ? Math.round(amount * 10000) / 10000 : Math.round(amount * 100) / 100 }));
  }
  return lines;
}

// The posts belong to the PARTY: whoever leaves it (resignation, expulsion, secession, foundation of a new one) leaves its posts behind. The people stay around the player, with their skills and memory (no grudge: nobody was
// removed); each closed post is written in the log, so that the terms already served stay readable. A merger, its dissolution and a new name keep them: it is the same party. Returns the same game when nothing was held.
export function closePartyPosts(game, date = null) {
  const held = Object.entries(game?.appointments ?? {});
  if (!held.length) return game;
  const closed = held.map(([positionId, item]) => ({ week: game.week?.index ?? 0, date, positionId, personId: null, name: item?.name ?? null, fit: null, cost: { money: 0, capital: 0 }, replaced: item?.name ?? null, reason: 'cambio-partito', effects: [] }));
  return { ...game, appointments: {}, appointmentLog: [...closed, ...(game.appointmentLog ?? [])].slice(0, 60) };
}
export const NO_PARTY_POSTS = 'Gli incarichi sono del partito: aderisci a un partito o fondane uno.';
