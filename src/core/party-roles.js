// The ladder of the roles inside a party, from the plain member to the secretary, and what each one really allows. The store checks these powers again before it runs the action (a page that hides a button is never
// the only guard). Also the TERRITORIAL OFFICIALS of the party (regional coordinator, provincial coordinators, local leaders) that the leadership names or has the section elect: procedure, cost, candidates and effect.
//   rank (game.party.rank, career-rules PARTY_RANKS): 0 member · 1 local coordinator · 2 regional manager · 3 national leadership · 4 deputy secretary · 5 secretary (the founder starts at 5).
//   The «militant» step is a member of rank 0 with real support inside the party; the «provincial coordinator» step is a local coordinator with enough support (a designation of the regional level).
import { MAX_POSITIONS_PER_PERSON, TERM_PENALTY, compatibility, heldBy, professionOf, termOf } from './people-engine.js?v=20261226-1';

export const PARTY_ROLE_LADDER = Object.freeze([
  { id: 'iscritto', label: 'Iscritto', order: 0, functions: ['Versi la quota e voti nei congressi e nelle selezioni', 'Partecipi alle riunioni di sezione'] },
  { id: 'militante', label: 'Militante / attivista', order: 1, functions: ['Organizzi gazebo e volantinaggi', 'Pesi di più nelle selezioni dei candidati', 'Puoi candidarti a dirigente locale'] },
  { id: 'dirigente-locale', label: 'Dirigente locale', order: 2, functions: ['Guidi una sezione e le sue iniziative', 'Segnali i candidati del territorio', 'Proponi i responsabili locali'] },
  { id: 'coordinatore-provinciale', label: 'Coordinatore provinciale', order: 3, functions: ['Coordini le sezioni di una provincia', 'Nomini i dirigenti locali', 'Prepari le liste provinciali'] },
  { id: 'coordinatore-regionale', label: 'Coordinatore regionale', order: 4, functions: ['Tieni unita la federazione regionale', 'Nomini i coordinatori provinciali e i dirigenti locali', 'Decidi le liste regionali'] },
  { id: 'direzione', label: 'Componente della direzione nazionale', order: 5, functions: ['Voti la linea e il bilancio del partito', 'Nomini i coordinatori regionali', 'Decidi quote e campagne di tesseramento'] },
  { id: 'segretario', label: 'Segretario', order: 6, functions: ['Guidi il partito e la sua segreteria', 'Nomini gli incarichi nazionali', 'Decidi alleanze, candidature e investimenti'] }
]);
export const PARTY_ROLE_BY_ID = Object.freeze(Object.fromEntries(PARTY_ROLE_LADDER.map(item => [item.id, item])));
const MILITANT_SUPPORT = 55, PROVINCIAL_SUPPORT = 60;
export function partyRoleOf(party) {
  if (!party) return null;
  if (party.affiliation === 'founder' || (party.rank ?? 0) >= 5) return PARTY_ROLE_BY_ID.segretario;
  const rank = party.rank ?? 0;
  if (rank >= 3) return PARTY_ROLE_BY_ID.direzione;
  if (rank === 2) return PARTY_ROLE_BY_ID['coordinatore-regionale'];
  if (rank === 1) return (party.support ?? 0) >= PROVINCIAL_SUPPORT ? PARTY_ROLE_BY_ID['coordinatore-provinciale'] : PARTY_ROLE_BY_ID['dirigente-locale'];
  return (party.support ?? 0) >= MILITANT_SUPPORT ? PARTY_ROLE_BY_ID.militante : PARTY_ROLE_BY_ID.iscritto;
}
// The powers of the party: the lowest step of the ladder that holds each one.
export const PARTY_POWERS = Object.freeze({
  'nomina-locale': { min: 'coordinatore-provinciale', label: 'Nominare i dirigenti locali', reason: 'Serve almeno il ruolo di coordinatore provinciale.' },
  'nomina-provinciale': { min: 'coordinatore-regionale', label: 'Nominare i coordinatori provinciali', reason: 'Serve almeno il ruolo di coordinatore regionale.' },
  'nomina-regionale': { min: 'direzione', label: 'Nominare i coordinatori regionali', reason: 'Serve un posto nella direzione nazionale.' },
  'quota-tesseramento': { min: 'direzione', label: 'Decidere quota e campagne di tesseramento', reason: 'La decide la direzione nazionale.' },
  'incarichi-nazionali': { min: 'direzione', label: 'Nominare gli incarichi nazionali', reason: 'Serve un posto nella direzione nazionale.' }
});
export function canPartyAct(party, powerId) {
  const power = PARTY_POWERS[powerId], role = partyRoleOf(party);
  if (!power) return { ok: false, reason: 'Potere sconosciuto.' };
  if (!role) return { ok: false, reason: 'Serve un partito.' };
  return role.order >= PARTY_ROLE_BY_ID[power.min].order ? { ok: true, reason: null } : { ok: false, reason: power.reason };
}

// ---------- territorial officials ----------
export const OFFICIAL_TIERS = Object.freeze({
  regionale: { label: 'Coordinatore regionale', slots: 1, power: 'nomina-regionale', position: 'regionale', weekly: 0.15, cost: { treasury: 400, capital: 2 }, effect: { vitality: 5, cohesion: 1.5, members: 0.0006 } },
  provinciale: { label: 'Coordinatore provinciale', slots: 2, power: 'nomina-provinciale', position: 'territorio', weekly: 0.06, cost: { treasury: 250, capital: 1 }, effect: { vitality: 3, cohesion: 0.5, members: 0.0004 } },
  locale: { label: 'Dirigente locale', slots: 3, power: 'nomina-locale', position: 'territorio', weekly: 0.03, cost: { treasury: 120, capital: 0.5 }, effect: { vitality: 2, cohesion: 0.25, members: 0.0002 } }
});
export const PROCEDURES = Object.freeze({
  nomina: { label: 'Nomina diretta', detail: 'La decidi tu: costa più capitale politico e chi non è scelto se la ricorda.', capitalExtra: 1, treasuryFactor: 1 },
  voto: { label: 'Voto degli iscritti', detail: 'Decide la sezione tra i candidati più adatti: costa meno capitale, l’esito non è del tutto prevedibile.', capitalExtra: 0, treasuryFactor: 0.6 }
});
export const OFFICIAL_TERM = 104, TERM_GRACE = 26;   // two years; then half a year to confirm or to choose someone else
export const slotId = (sectionId, tier, index = 0) => `${sectionId}:${tier}:${index}`;
export const officialsOf = org => org?.officials ?? {};
const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, value));
// One person, at most two posts of the party in all, and only one of them on the territory: the same rule for the national posts (the store adds it to the preview of a nomination) and for the territorial ones.
export const postsHeld = (appointments, org, personId, { exceptPosition = null, exceptSlot = null } = {}) => heldBy(appointments, personId, exceptPosition) + Object.entries(officialsOf(org)).filter(([slot, item]) => slot !== exceptSlot && item?.personId === personId).length;
// The candidates for a slot: the active people not already holding a slot of the party, with their fit for the territorial position (compatibility) and their popularity; at most six, the best first.
export function officialCandidates(people, org, tier, { week = 0, take = 6, appointments = {} } = {}) {
  const spec = OFFICIAL_TIERS[tier];
  if (!spec) return [];
  const taken = new Set(Object.values(officialsOf(org)).map(item => item?.personId));
  return (people?.people ?? []).filter(item => item.status === 'attivo' && !taken.has(item.id) && heldBy(appointments, item.id) < MAX_POSITIONS_PER_PERSON)
    .map(item => { const fit = compatibility(item, spec.position, { week }); const person = professionOf(item); return { personId: item.id, name: item.name, role: item.role, fit: fit.score, reasons: fit.reasons, popularity: item.popularity ?? 50, ambition: item.ambition ?? null, skills: person.skills, holds: Object.entries(appointments ?? {}).find(([, post]) => post?.personId === item.id)?.[0] ?? null }; })
    .sort((a, b) => b.fit - a.fit || a.name.localeCompare(b.name)).slice(0, take);
}
// The first weeks of a new official move the section at once; naming again the same person for the same section within a term does not repeat that push (a post taken away and given back is not a trick).
const workedHere = (org, tier, sectionId, personId, week) => (org.officialLog ?? []).some(item => item.personId === personId && item.tier === tier && item.sectionId === sectionId && week - item.week < OFFICIAL_TERM);
export function officialPreview({ org, tier, sectionId, index = 0, procedure = 'nomina', candidate = null, resources = {}, party, week = 0 }) {
  const spec = OFFICIAL_TIERS[tier], proc = PROCEDURES[procedure];
  if (!spec || !proc) return { ok: false, blocked: 'Incarico o procedura sconosciuti.' };
  const section = org?.sections?.find(item => item.id === sectionId);
  if (!section) return { ok: false, blocked: 'Sezione sconosciuta.' };
  if (index < 0 || index >= spec.slots) return { ok: false, blocked: 'Posto inesistente.' };
  const power = canPartyAct(party, spec.power);
  const cost = { treasury: Math.round(spec.cost.treasury * proc.treasuryFactor), capital: spec.cost.capital + proc.capitalExtra };
  const replacing = Boolean(officialsOf(org)[slotId(sectionId, tier, index)]);
  if (replacing) cost.capital += 0.5;
  let blocked = power.ok ? null : power.reason;
  if (!blocked && (org.treasury?.balance ?? 0) < cost.treasury) blocked = 'La tesoreria del partito non basta.';
  if (!blocked && (resources.politicalCapital ?? 0) < cost.capital) blocked = `Servono ${cost.capital} punti di capitale politico.`;
  const fit = candidate?.fit ?? null;
  const again = Boolean(candidate && workedHere(org, tier, sectionId, candidate.personId, week)), scale = fit === null || again ? 0 : clamp((fit - 50) / 50, -1, 1);
  const effects = Object.entries(spec.effect).map(([key, value]) => ({ key, amount: Math.round(value * scale * 100) / 100 }));
  return { ok: !blocked, blocked, cost, replacing, effects, again, weekly: fit === null ? 0 : Math.round(spec.weekly * clamp((fit - 50) / 50, -1, 1) * 1000) / 1000, tier, section: section.label, procedure, term: OFFICIAL_TERM };
}
// Applies a nomination or the result of a vote to the organization (a copy made by the caller). `winner` is the candidate that gets the post. Returns the line for the chronicle.
export function installOfficial(org, { tier, sectionId, index = 0, winner, week, cost, procedure }) {
  const spec = OFFICIAL_TIERS[tier], section = org.sections.find(item => item.id === sectionId);
  org.officials = { ...(org.officials ?? {}), [slotId(sectionId, tier, index)]: { personId: winner.personId, name: winner.name, tier, sectionId, index, fit: winner.fit, since: week, procedure } };
  const scale = workedHere(org, tier, sectionId, winner.personId, week) ? 0 : clamp((winner.fit - 50) / 50, -1, 1);
  // the part of an effect smaller than a point is carried to the next one (org.effectCarry), not rounded away
  const carry = { ...(org.effectCarry ?? {}) };
  for (const key of ['vitality', 'cohesion']) {
    const total = (carry[`official-${key}`] ?? 0) + spec.effect[key] * scale, delta = Math.round(total);
    carry[`official-${key}`] = Math.round((total - delta) * 1000) / 1000;
    if (key === 'vitality') section.vitality = Math.round(clamp(section.vitality + delta)); else org.cohesion = Math.round(clamp(org.cohesion + delta));
  }
  org.effectCarry = carry;
  org.membership = { ...(org.membership ?? {}), boost: Math.max(0, (org.membership?.boost ?? 0) + spec.effect.members * scale) };
  org.officialLog = [{ week, tier, sectionId, index, personId: winner.personId, name: winner.name, fit: winner.fit, procedure, cost }, ...(org.officialLog ?? [])].slice(0, 40);
  return `${winner.name} è ${spec.label.toLowerCase()} (${section.label}): ${procedure === 'voto' ? 'eletto dagli iscritti' : 'nominato'}, compatibilità ${winner.fit}.`;
}
// A new term for who is already in office: allowed from two months before the end, once in a row (a third consecutive term is not possible). It costs the political capital of the post, no money: nothing changes hands.
export function officialRenewal(org, slot, { week = 0, resources = {}, party } = {}) {
  const held = officialsOf(org)[slot], spec = OFFICIAL_TIERS[held?.tier]; if (!spec) return { ok: false, blocked: 'Il posto è vacante.' };
  const term = termOf(held, week, OFFICIAL_TERM), power = canPartyAct(party, spec.power), cost = { treasury: 0, capital: spec.cost.capital };
  const blocked = !power.ok ? power.reason : (held.terms ?? 1) >= 2 ? 'Ha già svolto due mandati di fila: serve qualcun altro.' : !term.renewable ? `Si può confermare negli ultimi due mesi del mandato: mancano ${term.left} settimane.` : (resources.politicalCapital ?? 0) < cost.capital ? `Servono ${cost.capital} punti di capitale politico.` : null;
  return { ok: !blocked, blocked, cost, held, term, label: spec.label };
}
export function renewOfficial(org, slot, week) {
  const held = officialsOf(org)[slot], { expired, ...rest } = held; org.officials = { ...org.officials, [slot]: { ...rest, since: week, terms: (held.terms ?? 1) + 1 } };
  org.officialLog = [{ week, tier: held.tier, sectionId: held.sectionId, index: held.index, personId: held.personId, name: held.name, fit: held.fit, procedure: 'conferma', cost: null }, ...(org.officialLog ?? [])].slice(0, 40);
  return `${held.name} è confermato ${OFFICIAL_TIERS[held.tier].label.toLowerCase()} (${org.sections.find(item => item.id === held.sectionId)?.label ?? 'sezione'}) per altri due anni.`;
}
// The week of the territorial officials: who left politics leaves the post, a term that ends is said and weighs until somebody decides (after half a year the post is vacant), the fit follows the person, and who is in office
// moves the life of the section a little every week, up with a good fit and down with a poor one. A section that has closed takes its posts with it. Returns the organisation (a copy) and the lines for the chronicle.
export function refreshOfficials(orgIn, people, { week = 0 } = {}) {
  const held = officialsOf(orgIn); if (!Object.keys(held).length) return { org: orgIn, lines: [] };
  const lines = [], out = {}, org = { ...orgIn, sections: orgIn.sections.map(item => ({ ...item })), effectCarry: { ...(orgIn.effectCarry ?? {}) } };
  for (const [slot, item] of Object.entries(held)) {
    const spec = OFFICIAL_TIERS[item?.tier], section = org.sections.find(entry => entry.id === item?.sectionId), person = (people?.people ?? []).find(entry => entry.id === item?.personId); if (!spec) continue;
    const where = `${spec.label.toLowerCase()} (${section?.label ?? 'sezione chiusa'})`;
    if (!section) { lines.push(`${item.name} non è più ${where}: la sezione ha chiuso.`); delete org.effectCarry[`of-${item.sectionId}`]; continue; }
    if (!person || person.status !== 'attivo') { lines.push(`${item.name} lascia l’incarico di ${where}: il posto è vacante.`); continue; }
    const over = week >= (item.since ?? week) + OFFICIAL_TERM, expired = over ? item.expired ?? week : null;
    if (over && item.expired == null) lines.push(`Finisce il mandato di ${item.name}, ${where}: resta in proroga finché non decidi.`);
    if (over && week - expired >= TERM_GRACE) { lines.push(`Proroga finita: il posto di ${where} è vacante.`); continue; }
    const fit = Math.max(0, compatibility(person, spec.position, { week }).score - (over ? TERM_PENALTY : 0)); out[slot] = { ...item, name: person.name, fit, ...(over ? { expired } : {}) };
    const key = `of-${section.id}`, total = (org.effectCarry[key] ?? 0) + spec.weekly * clamp((fit - 50) / 50, -1, 1), step = Math.trunc(total);
    if (step) section.vitality = Math.round(clamp(section.vitality + step)); org.effectCarry[key] = Math.round((total - step) * 1000) / 1000;
  }
  org.officials = out; return { org, lines };
}
// The vote of the section: among the top candidates the winner is drawn with weights from fit (60%) and popularity (40%), plus the sponsor's push for the one the player backs; `rand` makes it testable.
export function runSectionVote(candidates, { sponsor = null, rand = Math.random } = {}) {
  const field = candidates.slice(0, 3);
  if (!field.length) return null;
  const weights = field.map(item => Math.max(1, item.fit * 0.6 + item.popularity * 0.4 + (item.personId === sponsor ? 12 : 0)) ** 2);
  const total = weights.reduce((sum, value) => sum + value, 0);
  let pick = rand() * total;
  for (let index = 0; index < field.length; index++) { pick -= weights[index]; if (pick <= 0) return { winner: field[index], field, shares: weights.map(value => Math.round(value / total * 100)) }; }
  return { winner: field[0], field, shares: weights.map(value => Math.round(value / total * 100)) };
}

// The views, from the state alone (the page and the store read the same ones).
export function partyRoleViewOf(state) {
  const party = state.game?.party;
  if (!party) return null;
  return { role: partyRoleOf(party), powers: Object.keys(OFFICIAL_TIERS).map(tier => ({ tier, label: OFFICIAL_TIERS[tier].label, ...canPartyAct(party, OFFICIAL_TIERS[tier].power) })) };
}
export function officialsViewOf(state) {
  const party = state.game?.party, org = party?.org;
  if (!org || !state.people) return null;
  const week = state.game.week.index, held = officialsOf(org);
  const tiers = Object.entries(OFFICIAL_TIERS).map(([tier, spec]) => ({ tier, label: spec.label, slots: spec.slots, power: canPartyAct(party, spec.power), cost: spec.cost, candidates: officialCandidates(state.people, org, tier, { week, appointments: state.game.appointments ?? {} }) }));
  const sections = org.sections.map(section => ({ id: section.id, label: section.label, vitality: section.vitality, members: section.members, posts: Object.entries(OFFICIAL_TIERS).flatMap(([tier, spec]) => Array.from({ length: spec.slots }, (_, index) => ({ tier, index, slot: slotId(section.id, tier, index), holder: held[slotId(section.id, tier, index)] ?? null }))) }));
  return { role: partyRoleOf(party), tiers, sections, procedures: PROCEDURES, log: (org.officialLog ?? []).slice(0, 10), capital: state.game.resources.politicalCapital, treasury: org.treasury.balance };
}
