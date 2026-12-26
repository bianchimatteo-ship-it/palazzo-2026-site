// POLITICANDO 2026 — MULTIPLAYER: the ENDLESS length. The same engine and the same week as every other match (duel-engine.js), without a last week: this module only holds what a match needs to go on for hundreds
// of weeks. PURE like the engine (no clock, no network): the same seed and the same decisions give the same years. Nothing here runs for a match with a length (`world.endless` does not exist there).
//   · a term lasts ENDLESS.term weeks: town elections, one region at a time, the national vote at the end; the assembly stays until the next vote and its government lives week by week (confidence, checks of the
//     majority, crises, new consultations);
//   · every party has a congress twice a year: how united it is decides how it comes out, and the longest-serving member of the staff steps down;
//   · the economy goes through phases, and the money and the members do not grow without end (declared to the player in his report);
//   · the shares a party won at the polls become, in part, its new base: a career can grow, and lose, over the years;
//   · the facts that matter stay in an archive (elections, governments, congresses), the rest of the weekly chronicle keeps its usual short length.
import { EVENTS, GOVT_LIMITS, SCENARIOS, STAFF } from './duel-rules.js';
import { creditOf } from './duel-services.js';   // what a party did for the services counts when the towns vote

export const ENDLESS = Object.freeze({ weeks: 0, term: 20, town: 5, region: 10, congressEvery: 26, congressFirst: 13, checkEvery: 6, retryAfter: 4, climateEvery: 13, reserveWeeks: 14, memberRoom: 4, rebase: 0.4, roots: 0.15, habit: 0.022, tide: 0.16, archiveMax: 260, dealsKept: 30 });
export const isEndless = config => Boolean(config?.endless);
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const r1 = value => Math.round(value * 10) / 10, r2 = value => Math.round(value * 100) / 100;
const SEATS = ['A', 'B'];
export const termOf = week => Math.floor((Math.max(1, week) - 1) / ENDLESS.term) + 1;
export const nationalWeek = week => termOf(week) * ENDLESS.term;

// Events that only a long match needs (a match with a length keeps the twelve it always had).
export const LONG_EVENTS = Object.freeze([
  { id: 'casa-affitti', label: 'Affitti fuori controllo', detail: 'Studenti e famiglie non trovano casa a un prezzo sostenibile.', theme: 'economia', hit: 2, mood: -1, responses: [{ id: 'canone', label: 'Proporre affitti a canone concordato', cost: { capital: 1 }, stats: { reputation: 1.2, popularity: 0.6 }, theme: 1 }, { id: 'ascolto', label: 'Aprire uno sportello casa', cost: { treasury: 300, ap: 1 }, stats: { popularity: 1.3 }, theme: 0.8 }] },
  { id: 'pronto-soccorso', label: 'Pronto soccorso al collasso', detail: 'Mancano medici e infermieri: le attese superano le dodici ore.', theme: 'sanita', hit: 3, mood: -2, responses: [{ id: 'assunzioni', label: 'Chiedere un piano di assunzioni', cost: { capital: 1 }, stats: { reputation: 1.3 }, theme: 1 }, { id: 'visita', label: 'Incontrare il personale', cost: { ap: 1 }, stats: { popularity: 1.2, consensus: 0.4 }, theme: 0.7 }] },
  { id: 'salario', label: 'Vertenza sui salari', detail: 'I contratti sono scaduti e il potere d’acquisto scende.', theme: 'lavoro', hit: 3, mood: -1, responses: [{ id: 'contratti', label: 'Sostenere il rinnovo dei contratti', cost: { ap: 1 }, stats: { popularity: 1.2, reputation: 0.5 }, theme: 1 }, { id: 'imprese', label: 'Proporre sgravi alle imprese che assumono', cost: { capital: 1 }, stats: { reputation: 1.1, influence: 0.6 }, theme: 0.9 }] },
  { id: 'alluvione', label: 'Alluvione', detail: 'Strade interrotte e famiglie sfollate: serve una risposta rapida.', theme: 'ambiente', hit: 1, mood: -2, responses: [{ id: 'raccolta', label: 'Organizzare una raccolta di aiuti', cost: { treasury: 450 }, stats: { popularity: 1.4, reputation: 0.8 }, org: { militants: 0.6 }, theme: 1 }, { id: 'prevenzione', label: 'Chiedere un piano contro il dissesto', cost: { ap: 1 }, stats: { reputation: 1.3 }, theme: 0.9 }] },
  { id: 'esame-scuola', label: 'Proteste degli studenti', detail: 'Edifici vecchi e poche risorse: gli studenti occupano le scuole.', theme: 'scuola', hit: 2, mood: -1, responses: [{ id: 'tavolo', label: 'Ricevere una delegazione', cost: { ap: 1 }, stats: { popularity: 1.1, reputation: 0.6 }, theme: 1 }, { id: 'ordine', label: 'Difendere il diritto alle lezioni', cost: {}, stats: { reputation: 0.7, notoriety: 0.5 }, theme: 0.4 }] },
  { id: 'ponte-chiuso', label: 'Un ponte viene chiuso', detail: 'I controlli trovano crepe: traffico deviato per mesi.', theme: 'infrastrutture', hit: 1, mood: -1, responses: [{ id: 'cantieri', label: 'Chiedere cantieri in tempi certi', cost: { ap: 1 }, stats: { reputation: 1.2, notoriety: 0.5 }, theme: 1 }, { id: 'mappa', label: 'Pubblicare la mappa delle opere a rischio', cost: { treasury: 250 }, stats: { reputation: 1.5 }, theme: 0.8 }] },
  { id: 'evasione', label: 'Rapporto sull’evasione', detail: 'I dati riaprono il confronto su chi paga e chi no.', theme: 'fisco', hit: 3, mood: 0, responses: [{ id: 'controlli', label: 'Chiedere più controlli', cost: { ap: 1 }, stats: { reputation: 1.2 }, theme: 1 }, { id: 'semplici', label: 'Proporre regole più semplici', cost: { capital: 1 }, stats: { popularity: 1, reputation: 0.6 }, theme: 0.9 }] },
  { id: 'truffe-anziani', label: 'Truffe agli anziani', detail: 'I casi aumentano e i familiari chiedono protezione.', theme: 'sicurezza', hit: 2, mood: -1, responses: [{ id: 'incontri', label: 'Organizzare incontri di prevenzione', cost: { ap: 1 }, stats: { popularity: 1.3 }, org: { militants: 0.3 }, theme: 1 }, { id: 'numero', label: 'Sostenere un numero dedicato', cost: { treasury: 250 }, stats: { reputation: 1.1 }, theme: 0.8 }] },
  { id: 'nuova-fabbrica', label: 'Arriva un grande investimento', detail: 'Un gruppo industriale sceglie il territorio: lavoro e qualche timore.', theme: 'lavoro', hit: 1, mood: 1, responses: [{ id: 'garanzie', label: 'Chiedere garanzie su lavoro e ambiente', cost: { ap: 1 }, stats: { reputation: 1.4 }, theme: 1 }, { id: 'benvenuto', label: 'Sostenere l’arrivo dell’impresa', cost: {}, stats: { influence: 0.8, popularity: 0.3 }, theme: 0.5 }] },
  { id: 'dibattito-tv', label: 'Dibattito in prima serata', detail: 'Una rete invita i leader: tutti guardano.', theme: null, hit: 4, mood: 0, responses: [{ id: 'partecipare', label: 'Partecipare preparati', cost: { ap: 1, capital: 1 }, stats: { notoriety: 1.8, reputation: 0.6 }, theme: 0 }, { id: 'delegare', label: 'Mandare un portavoce', cost: {}, stats: { notoriety: 0.5 }, theme: 0 }] },
  { id: 'energia-verde', label: 'Impianti rinnovabili contestati', detail: 'Un parco eolico divide sindaci, agricoltori e ambientalisti.', theme: 'ambiente', hit: 1, mood: 0, responses: [{ id: 'mediazione', label: 'Mediare fra le parti', cost: { ap: 1, capital: 1 }, stats: { reputation: 1.7 }, theme: 1 }, { id: 'favorevoli', label: 'Sostenere l’impianto', cost: { ap: 1 }, stats: { notoriety: 0.9, reputation: 0.5 }, theme: 0.8 }] },
  { id: 'piccoli-comuni', label: 'I piccoli comuni si svuotano', detail: 'Chiudono negozi e ambulatori: i sindaci chiedono aiuto.', theme: 'infrastrutture', hit: 2, mood: -1, responses: [{ id: 'servizi', label: 'Proporre servizi garantiti', cost: { capital: 1 }, stats: { reputation: 1.1, consensus: 0.6 }, theme: 1 }, { id: 'giro', label: 'Visitare i paesi', cost: { ap: 1 }, stats: { popularity: 1.4 }, org: { militants: 0.3 }, theme: 0.6 }] }
]);
// The third dozen (December 2026): a match opened with it says so (`world.endless.pool`); one that was already running keeps the pool it started with, so the event of its week never changes under the player's eyes.
export const MORE_EVENTS = Object.freeze([
  { id: 'treni-fermi', label: 'Sciopero dei treni', detail: 'Due giorni senza corse: pendolari fermi e trattativa in salita.', theme: 'infrastrutture', hit: 3, mood: -1, responses: [{ id: 'mediare', label: 'Proporre un tavolo fra le parti', cost: { capital: 1 }, stats: { reputation: 1.2, influence: 0.6 }, theme: 1 }, { id: 'pendolari', label: 'Stare con i pendolari', cost: { ap: 1 }, stats: { popularity: 1.3, notoriety: 0.5 }, theme: 0.7 }] },
  { id: 'prezzi-spesa', label: 'La spesa costa di più', detail: 'Pane, latte e verdura salgono ancora: le famiglie tagliano.', theme: 'economia', hit: 4, mood: -1, responses: [{ id: 'paniere', label: 'Proporre un paniere a prezzo fermo', cost: { capital: 1 }, stats: { popularity: 1.4, reputation: 0.4 }, theme: 1 }, { id: 'mercati', label: 'Girare nei mercati', cost: { ap: 1 }, stats: { popularity: 1, consensus: 0.6 }, theme: 0.6 }] },
  { id: 'medici-base', label: 'Paesi senza medico', detail: 'Il medico di famiglia va in pensione e nessuno lo sostituisce.', theme: 'sanita', hit: 2, mood: -1, responses: [{ id: 'incentivi', label: 'Chiedere incentivi per i medici', cost: { capital: 1 }, stats: { reputation: 1.3, consensus: 0.4 }, theme: 1 }, { id: 'ambulatorio', label: 'Sostenere un ambulatorio volontario', cost: { treasury: 400 }, stats: { popularity: 1.3 }, org: { militants: 0.4 }, theme: 0.8 }] },
  { id: 'incendi', label: 'Incendi nei boschi', detail: 'Ettari in fumo e paesi evacuati: si discute di prevenzione.', theme: 'ambiente', hit: 2, mood: -2, responses: [{ id: 'prevenzione', label: 'Presentare un piano di prevenzione', cost: { ap: 1 }, stats: { reputation: 1.3, influence: 0.3 }, theme: 1 }, { id: 'volontari', label: 'Mandare volontari e mezzi', cost: { treasury: 350 }, stats: { popularity: 1.3 }, org: { militants: 0.5 }, theme: 0.7 }] },
  { id: 'precari-scuola', label: 'Insegnanti precari in piazza', detail: 'Migliaia di cattedre coperte da supplenti cambiano ogni anno.', theme: 'scuola', hit: 3, mood: 0, responses: [{ id: 'stabilizzare', label: 'Sostenere un piano di assunzioni', cost: { capital: 1 }, stats: { consensus: 1, reputation: 0.7 }, theme: 1 }, { id: 'incontro', label: 'Incontrare i comitati', cost: { ap: 1 }, stats: { popularity: 1.1 }, theme: 0.7 }] },
  { id: 'baby-gang', label: 'Violenza fra ragazzi', detail: 'Una serie di aggressioni in centro divide chi chiede controlli e chi chiede educatori.', theme: 'sicurezza', hit: 2, mood: -1, responses: [{ id: 'controlli', label: 'Chiedere più controlli', cost: { ap: 1 }, stats: { consensus: 1, notoriety: 0.5 }, theme: 1 }, { id: 'educatori', label: 'Proporre educatori di strada', cost: { treasury: 300 }, stats: { reputation: 1.3 }, theme: 0.9 }] },
  { id: 'caporalato', label: 'Inchiesta sul lavoro nei campi', detail: 'Paghe da fame e turni infiniti: l’inchiesta coinvolge più aziende.', theme: 'lavoro', hit: 2, mood: -1, responses: [{ id: 'ispezioni', label: 'Chiedere ispezioni straordinarie', cost: { ap: 1 }, stats: { reputation: 1.4 }, theme: 1 }, { id: 'filiera', label: 'Proporre un marchio per chi è in regola', cost: { capital: 1 }, stats: { reputation: 0.9, influence: 0.6 }, theme: 0.9 }] },
  { id: 'cartelle', label: 'Pioggia di cartelle', detail: 'Arrivano milioni di avvisi, molti sbagliati: uffici presi d’assalto.', theme: 'fisco', hit: 4, mood: -1, responses: [{ id: 'sospendere', label: 'Chiedere di sospendere gli avvisi errati', cost: { capital: 1 }, stats: { popularity: 1.3, consensus: 0.4 }, theme: 1 }, { id: 'assistenza', label: 'Aprire sportelli nelle sezioni', cost: { treasury: 350, ap: 1 }, stats: { popularity: 1.4 }, org: { members: 0.4 }, theme: 0.8 }] },
  { id: 'scoperta-ricerca', label: 'Una scoperta italiana', detail: 'Un gruppo di ricerca finisce sulle prime pagine di tutto il mondo.', theme: 'scuola', hit: 1, mood: 2, responses: [{ id: 'fondi-ricerca', label: 'Proporre più fondi alla ricerca', cost: { capital: 1 }, stats: { reputation: 1.2, influence: 0.4 }, theme: 1 }, { id: 'laboratorio', label: 'Visitare il laboratorio', cost: { ap: 1 }, stats: { notoriety: 1.2, popularity: 0.5 }, theme: 0.5 }] },
  { id: 'finale-sport', label: 'Una finale tiene tutti incollati', detail: 'Piazze piene e maxischermi: per una sera la politica passa in secondo piano.', theme: null, hit: 4, mood: 2, responses: [{ id: 'piazza', label: 'Guardarla in piazza con la gente', cost: { ap: 1 }, stats: { popularity: 1.4 }, theme: 0 }, { id: 'sport-base', label: 'Proporre campi e palestre aperti', cost: { treasury: 300 }, stats: { reputation: 1, consensus: 0.4 }, theme: 0 }] },
  { id: 'intelligenza-artificiale', label: 'Le macchine al posto degli impiegati', detail: 'Una grande azienda annuncia che molti uffici saranno automatizzati.', theme: 'lavoro', hit: 3, mood: -1, responses: [{ id: 'formazione', label: 'Proporre formazione pagata', cost: { capital: 1 }, stats: { reputation: 1.2, consensus: 0.4 }, theme: 1 }, { id: 'regole', label: 'Chiedere regole prima dei tagli', cost: { ap: 1 }, stats: { popularity: 1, notoriety: 0.6 }, theme: 0.8 }] },
  { id: 'voto-fuorisede', label: 'Studenti lontani, voto difficile', detail: 'Chi studia o lavora lontano chiede di votare senza tornare a casa.', theme: null, hit: 3, mood: 0, responses: [{ id: 'proposta-voto', label: 'Proporre il voto a distanza dal seggio di residenza', cost: { capital: 1 }, stats: { reputation: 1.1, influence: 0.5 }, theme: 0 }, { id: 'raccolta-firme', label: 'Raccogliere firme nelle università', cost: { ap: 1 }, stats: { popularity: 1 }, org: { militants: 0.5 }, theme: 0 }] }
]);
const FIRST_POOL = Object.freeze([...EVENTS, ...LONG_EVENTS]), POOL = Object.freeze([...FIRST_POOL, ...MORE_EVENTS]);
export const eventById = id => POOL.find(item => item.id === id) ?? null;
// The public event of a week, computed when it is needed: the whole pool in a new order every time it is used up, and never the same event within fourteen weeks of itself (eight in the matches opened before the third dozen).
export function endlessEvent(world, week, rngFor) {
  const pool = world.endless?.pool >= 2 ? POOL : FIRST_POOL, apart = world.endless?.pool >= 2 ? 14 : 8, size = pool.length, block = Math.floor((week - 1) / size), at = (week - 1) % size;
  const order = index => { const rand = rngFor(world.seed, 'events', 'endless', index); return pool.map(item => [rand(), item]).sort((a, b) => a[0] - b[0]).map(item => item[1]); };
  let list = order(0);
  for (let index = 1; index <= block; index++) { const recent = new Set(list.slice(-apart).map(item => item.id)), next = order(index), fresh = next.filter(item => !recent.has(item.id)); list = [...fresh.slice(0, apart), ...next.filter(item => recent.has(item.id)), ...fresh.slice(apart)]; }
  const event = list[at], rand = rngFor(world.seed, 'event-where', week);
  const picks = world.territories.map(item => [rand(), item.id]).sort((a, b) => a[0] - b[0]).slice(0, Math.min(event.hit, world.territories.length)).map(item => item[1]);
  return { ...event, week, id: event.id, territories: picks };
}

export const CLIMATES = Object.freeze({ crescita: { id: 'crescita', label: 'Crescita', income: 1.08 }, stabile: { id: 'stabile', label: 'Economia stabile', income: 1 }, rallentamento: { id: 'rallentamento', label: 'Rallentamento', income: 0.92 }, crisi: { id: 'crisi', label: 'Crisi economica', income: 0.84 } });
const NEXT_CLIMATE = Object.freeze({ crescita: ['stabile', 'rallentamento', 'crescita'], stabile: ['crescita', 'rallentamento', 'stabile'], rallentamento: ['stabile', 'crisi', 'stabile'], crisi: ['rallentamento', 'stabile', 'rallentamento'] });
const emptyTally = () => ({ nationals: 0, regions: 0, towns: 0, governments: 0, weeksInGovernment: 0, congresses: 0 });
export function openEndless(world) {
  world.endless = { v: 1, pool: 2, term: 1, climate: 'stabile', regions: {}, executive: null, crisisAt: null, votes: 0, roots: JSON.parse(JSON.stringify(world.base)), tally: { A: emptyTally(), B: emptyTally() }, archive: [], told: {} };
  world.events = [];
}
const keep = (world, week, kind, text, extra = {}) => { world.endless.archive.push({ week, kind, text, ...extra }); if (world.endless.archive.length > ENDLESS.archiveMax) { const i = world.endless.archive.findIndex(item => !['nazionali', 'governo'].includes(item.kind)); world.endless.archive.splice(i < 0 ? 0 : i, 1); } };
const nameOf = (world, pid) => world.parties[pid]?.name ?? world.ai.find(item => item.id === pid)?.name ?? 'Altre liste';

// ---------- the start of a week: what those who hold a region have, the phase of the economy ----------
// Voters judge a party against what they are used to: the usual appeal and the usual strength on the ground follow the real ones, a little every week. Growing pays while one grows; standing still, however high, does not.
export const usualOf = party => party.usual ?? { appeal: party.appeal0, members: party.org.members0, militants: party.org.militants0 };
export function endlessOpenWeek(world, week, report, rngFor, appealOf) {
  const e = world.endless;
  for (const seat of SEATS) { const p = world.parties[seat], now = { appeal: appealOf(p), members: p.org.members, militants: p.org.militants }, old = usualOf(p); p.usual = Object.fromEntries(Object.entries(old).map(([key, value]) => [key, r2(value + ENDLESS.habit * (now[key] - value))])); }
  if (week > 1 && (week - 1) % ENDLESS.climateEvery === 0) {
    const options = NEXT_CLIMATE[e.climate], next = options[Math.floor(rngFor(world.seed, 'climate', week)() * options.length)];
    if (next !== e.climate) { e.climate = next; report.public.push({ kind: 'economia', text: `Nuova fase economica: ${CLIMATES[next].label.toLowerCase()}. ${CLIMATES[next].income >= 1 ? 'Le entrate dei partiti ne risentono in meglio.' : 'Quote e contributi calano.'}` }); }
  }
  for (const [tid, held] of Object.entries(e.regions)) if (SEATS.includes(held.seat)) world.parties[held.seat].heat.push({ territories: [tid], bonus: 0.02, until: week });
}
// The money and the members of a long match: the phase of the economy moves the income; what exceeds a season of expenses is spent on the life of the party, a membership has a ceiling it approaches more and more slowly.
export function endlessFinances(world, party, { income, expenses, week, lines }) {
  const climate = CLIMATES[world.endless.climate] ?? CLIMATES.stabile, scale = SCENARIOS[world.config.scenario].scale;
  party.res.treasury = Math.round(party.res.treasury + income * (climate.income - 1));
  const reserve = expenses * ENDLESS.reserveWeeks + 200000 * scale / 8, extra = party.res.treasury - reserve;
  if (extra > 0) { const spent = Math.round(extra * 0.12); party.res.treasury -= spent; if (spent > 400 * scale && (world.endless.told[`riserva-${party.seat}`] ?? -99) <= week - ENDLESS.term) { world.endless.told[`riserva-${party.seat}`] = week; lines.push(`La tesoreria supera ${Math.round(reserve / 1000)} mila €: una parte di quello che avanza va ogni settimana alla vita del partito (sedi, personale, rimborsi).`); } }
  const purse = 30000 * scale / 8 * 4; if (party.res.funds > purse) party.res.funds = Math.round(party.res.funds - (party.res.funds - purse) * 0.12);
}
export const memberGrowth = (party, growth) => growth <= 0 ? growth : growth * Math.max(0, 1 - party.org.members / (party.org.members0 * ENDLESS.memberRoom));

// The same thing done again and again convinces less and less: what an activity gives falls when it has been repeated in the last weeks, and comes back when it is left alone. The player reads the percentage on the card.
export const tiredness = (party, id) => { const worn = party.worn?.[id] ?? 0; return worn <= 1.5 ? 1 : Math.max(0.35, 1 / (1 + 0.22 * (worn - 1.5))); };
export function tiredEffects(party, activity) {
  const k = tiredness(party, activity.id), e = activity.effects; if (k === 1) return e;
  const less = map => map ? Object.fromEntries(Object.entries(map).map(([key, value]) => [key, typeof value === 'number' && value > 0 ? value * k : value])) : map;
  return { ...e, stats: less(e.stats), ...(e.party ? { party: less(e.party) } : {}), ...(e.org ? { org: { ...less(e.org), ...(e.org.section ? { section: e.org.section } : {}), ...(e.org.treasury ? { treasury: e.org.treasury } : {}) } } : {}), ...(e.world > 0 ? { world: e.world * k } : {}), ...(e.prep > 0 ? { prep: e.prep * k } : {}) };
}
// What is very high has to be kept up: over a threshold, fame, influence, experience and relations fade a little every week. Without this they reach the ceiling within the second year and half of the activities change nothing.
const FADE = Object.freeze({ from: 62, rate: 0.045 });
export function endlessFade(party) { const fade = v => v > FADE.from ? r2(v - (v - FADE.from) * FADE.rate) : v; for (const key of ['notoriety', 'influence', 'experience']) party.stats[key] = fade(party.stats[key]); party.network = fade(party.network); }
export function endlessHabits(party, uses) {
  const worn = { ...(party.worn ?? {}) }; for (const [id, count] of Object.entries(uses)) worn[id] = (worn[id] ?? 0) + count;
  party.worn = Object.fromEntries(Object.entries(worn).map(([id, value]) => [id, r2(value * 0.82)]).filter(([, value]) => value > 0.15));
}

// ---------- the votes ----------
function townElections(world, week, report, rngFor) {
  const strength = seat => { const p = world.parties[seat], o = p.org; return 0.5 * (world.poll.national[seat] ?? 0) + 6 * Math.min(2, o.members / o.members0) + 0.08 * o.cohesion + 0.25 * o.sections + Math.min(6, 1.5 * creditOf(p)) + rngFor(world.seed, 'towns', week, seat)() * 6; };
  const total = 40, a = strength('A'), b = strength('B'), rest = 34;
  const won = { A: Math.round(total * a / (a + b + rest)), B: Math.round(total * b / (a + b + rest)) };
  for (const seat of SEATS) { const p = world.parties[seat]; world.endless.tally[seat].towns += won[seat]; p.stats.influence = clamp(p.stats.influence + won[seat] * 0.12); p.org.members = Math.round(p.org.members * (1 + memberGrowth(p, won[seat] * 0.0012))); report.private[seat].push(`Elezioni comunali: ${won[seat]} comuni su ${total} scelgono un tuo candidato. Crescono influenza e iscritti.`); }
  const text = `Elezioni comunali: ${nameOf(world, 'A')} vince in ${won.A} comuni, ${nameOf(world, 'B')} in ${won.B}, gli altri partiti in ${total - won.A - won.B}.`;
  report.public.push({ kind: 'elezioni', text }); keep(world, week, 'comunali', text, { won });
}
function regionElection(world, week, report) {
  const territory = world.territories[(termOf(week) - 1) % world.territories.length], shares = world.latent[territory.id];
  const ranking = Object.entries(shares).filter(([pid]) => pid !== 'altri').sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)), winner = ranking[0][0], before = world.endless.regions[territory.id]?.seat ?? null;
  world.endless.regions[territory.id] = { seat: winner, since: week, share: r1(ranking[0][1]) };
  for (const seat of SEATS) {
    const p = world.parties[seat], place = ranking.findIndex(([pid]) => pid === seat) + 1;
    if (winner === seat) { world.endless.tally[seat].regions++; p.stats.reputation = clamp(p.stats.reputation + 1.5); p.res.capital = r1(Math.min(20, p.res.capital + 1)); report.private[seat].push(`Regionali in ${territory.label}: la presidenza è tua. Finché la tieni il partito è più ascoltato in quel territorio.`); }
    else report.private[seat].push(`Regionali in ${territory.label}: ${place}º posto con il ${r1(shares[seat] ?? 0)}%.${before === seat ? ' Perdi la presidenza.' : ''}`);
  }
  const text = `Elezioni regionali in ${territory.label}: vince ${nameOf(world, winner)} con il ${r1(ranking[0][1])}%.`;
  report.public.push({ kind: 'elezioni', text }); keep(world, week, 'regionali', text, { territory: territory.id, winner });
}
// After the national vote (runElection already filled the assembly): who came first, the new term, and part of what each party gained becomes its base.
export function endlessNational(world, week, report, rngFor) {
  const e = world.endless, seats = world.election.seats, ranking = Object.entries(seats).filter(([pid]) => pid !== 'altri').sort((x, y) => y[1] - x[1] || (world.election.national[y[0]] ?? 0) - (world.election.national[x[0]] ?? 0)), winner = ranking[0][0];
  if (SEATS.includes(winner)) e.tally[winner].nationals++;
  if (e.executive) { const text = `Si chiude la legislatura: finisce il Governo di ${nameOf(world, e.executive.seat)}, in carica per ${week - e.executive.since} settimane.`; report.public.push({ kind: 'governo', text }); keep(world, week, 'governo', text); }
  e.executive = null; e.crisisAt = null; e.votes++;
  for (const t of world.territories) {
    const base = world.base[t.id], now = world.latent[t.id]; for (const pid of Object.keys(base)) base[pid] = r2(base[pid] + ENDLESS.rebase * ((now[pid] ?? 0) - base[pid]) + ENDLESS.roots * ((world.endless.roots[t.id][pid] ?? base[pid]) - base[pid]));
    // the established parties have their own seasons: each comes back from a vote a little stronger or weaker
    for (const party of world.ai) if (base[party.id]) base[party.id] = r2(base[party.id] * (1 + (rngFor(world.seed, 'tide', week, party.id)() - 0.55) * 2 * ENDLESS.tide));
    // nobody becomes the only party of a country: a base above 34% gives something back to the others, and one under 2% is not wiped out
    for (const pid of Object.keys(base)) if (pid !== 'altri') base[pid] = Math.min(34, Math.max(2, base[pid]));
    const sum = Object.values(base).reduce((x, y) => x + y, 0); for (const pid of Object.keys(base)) base[pid] = r2(base[pid] / sum * 100);
  }
  for (const seat of SEATS) { const p = world.parties[seat]; p.stats.experience = clamp(p.stats.experience + 2); p.res.prep = clamp(p.res.prep * 0.5); report.private[seat].push(`Elezioni politiche: ${seats[seat] ?? 0} seggi, ${ranking.findIndex(([pid]) => pid === seat) + 1}º posto. Comincia la legislatura ${termOf(week) + 1}: si rivota alla settimana ${week + ENDLESS.term}.`); }
  keep(world, week, 'nazionali', `Elezioni politiche: ${ranking.slice(0, 3).map(([pid, count]) => `${nameOf(world, pid)} ${count} seggi`).join(', ')}.`, { winner, seats: { A: seats.A ?? 0, B: seats.B ?? 0 }, share: { A: world.election.national.A ?? 0, B: world.election.national.B ?? 0 } });
  // the candidates of this vote have had their day: the lists keep the names, with less pull, and new people are available for the next one
  for (const seat of SEATS) for (const pick of Object.values(world.parties[seat].slate)) pick.strength = Math.max(42, Math.round(pick.strength - 9));
  e.term = termOf(week) + 1; world.electionWeek = week + ENDLESS.term;
}

// ---------- the government between two votes ----------
const freshGovt = (world, week) => { world.govt = { phase: 'consultazioni', since: week, holder: null, mandateWeek: null, program: false, nominated: false, attempts: { A: 0, B: 0 }, formed: null, history: (world.govt?.history ?? []).slice(-12) }; };
export function endlessGovernment(world, week, report, blocOf) {
  const e = world.endless, g = world.govt; if (!g || !world.election) return;
  const say = text => { report.public.push({ kind: 'governo', text }); g.history.push({ week, text }); g.history = g.history.slice(-24); keep(world, week, 'governo', text); };
  if (g.phase === 'formato') {
    const seat = g.formed.seat, party = world.parties[seat];
    if (!e.executive) { e.executive = { seat, since: g.formed.week, checks: 0 }; e.tally[seat].governments++; keep(world, week, 'governo', `${nameOf(world, seat)} forma il Governo con ${g.formed.votes} voti di fiducia su ${g.formed.total}.`, { seat }); return; }
    // governing gives weight and wears out; every few weeks the majority is counted again: the allies nobody looks after leave
    e.tally[seat].weeksInGovernment++; party.stats.influence = clamp(party.stats.influence + 0.35); party.stats.notoriety = clamp(party.stats.notoriety + 0.3); party.stats.popularity = clamp(party.stats.popularity - (e.climate === 'crisi' ? 0.55 : 0.3));
    if ((week - e.executive.since) % ENDLESS.checkEvery === 0) {
      const bloc = blocOf(world, seat, 'government'), need = Math.floor(bloc.total / 2) + 1; e.executive.checks++;
      if (bloc.seats >= need) report.public.push({ kind: 'governo', text: `Verifica di maggioranza: il Governo di ${party.name} ha ancora ${bloc.seats} seggi su ${bloc.total}.` });
      else { say(`Crisi di Governo: la maggioranza di ${party.name} si ferma a ${bloc.seats} seggi, ne servono ${need}. Il Presidente apre nuove consultazioni.`); party.stats.reputation = clamp(party.stats.reputation - 1.5); e.executive = null; freshGovt(world, week); }
    } else if ((week - e.executive.since) % ENDLESS.checkEvery === ENDLESS.checkEvery - 2) report.private[seat].push('Tra due settimane c’è una verifica di maggioranza: controlla che i partiti che ti sostengono siano ancora con te.');
    return;
  }
  if (g.phase === 'fallito') {
    if (e.crisisAt === null) { e.crisisAt = week; keep(world, week, 'governo', 'Nessuno ottiene la fiducia: resta in carica un Governo tecnico.'); report.public.push({ kind: 'governo', text: `Resta in carica un Governo tecnico: nuove consultazioni fra ${ENDLESS.retryAfter} settimane.` }); return; }
    if (week - e.crisisAt >= ENDLESS.retryAfter && world.electionWeek - week > GOVT_LIMITS.mandateWeeks + 2) { e.crisisAt = null; freshGovt(world, week); g.history = []; report.public.push({ kind: 'governo', text: 'Il Presidente convoca nuove consultazioni per dare al Paese un Governo politico.' }); }
  }
}

// ---------- the congress of a party ----------
function congress(world, seat, week, report) {
  const p = world.parties[seat], areas = p.areas ? Object.values(p.areas) : [50], balance = Math.min(...areas), score = p.org.cohesion + (balance - 50) * 0.5 - p.org.conflicts * 0.4 + (p.stats.reputation - 50) * 0.3;
  world.endless.tally[seat].congresses++;
  const wide = score >= 52, split = score < 34;
  if (wide) { p.org.cohesion = clamp(p.org.cohesion + 5); p.res.capital = r1(Math.min(20, p.res.capital + 2)); } else if (split) { p.org.cohesion = clamp(p.org.cohesion - 4); p.org.conflicts = clamp(p.org.conflicts + 8); p.stats.reputation = clamp(p.stats.reputation - 1); } else p.org.conflicts = clamp(p.org.conflicts - 3);
  const oldest = Object.entries(p.staff).sort((x, y) => (x[1].since ?? 0) - (y[1].since ?? 0))[0]; let left = '';
  if (oldest) { delete p.staff[oldest[0]]; left = ` ${oldest[1].name} lascia l’incarico di ${STAFF[oldest[0]].label.toLowerCase()}: puoi nominare un successore.`; }
  report.private[seat].push(`Congresso: ${wide ? 'il partito conferma la linea con una maggioranza larga (compattezza e capitale politico in crescita)' : split ? 'il partito esce diviso (compattezza in calo, conflitti in aumento)' : 'la linea passa, con qualche riserva'}.${left}`);
  const text = `Congresso di ${p.name}: ${wide ? 'maggioranza larga per il leader' : split ? 'partito diviso' : 'leader confermato'}.`; report.public.push({ kind: 'congresso', text }); keep(world, week, 'congresso', text, { seat });
}

// ---------- the end of a week ----------
export function endlessCloseWeek(world, week, report, { rngFor, blocOf }) {
  const inTerm = (week - 1) % ENDLESS.term + 1;
  if (inTerm === ENDLESS.town) townElections(world, week, report, rngFor);
  if (inTerm === ENDLESS.region) regionElection(world, week, report);
  if (world.election?.week === week) endlessNational(world, week, report, rngFor);
  else endlessGovernment(world, week, report, blocOf);
  if (week >= ENDLESS.congressFirst && (week - ENDLESS.congressFirst) % ENDLESS.congressEvery === 0) for (const seat of SEATS) congress(world, seat, week, report);
  // the finished negotiations do not pile up: the last ones stay, the open ones always
  const open = item => ['proposta', 'accettata'].includes(item.status), closed = world.negotiations.filter(item => !open(item));
  if (closed.length > ENDLESS.dealsKept) { const drop = new Set(closed.slice(0, closed.length - ENDLESS.dealsKept).map(item => item.id)); world.negotiations = world.negotiations.filter(item => !drop.has(item.id)); }
  world.deals = world.deals.filter(item => item.status === 'accettata' || (item.revokedWeek ?? item.until ?? 0) > week - ENDLESS.term);
}

// ---------- what a match shows and compares ----------
export function endlessView(world) {
  const e = world.endless; if (!e) return null;
  const inTerm = (world.week - 1) % ENDLESS.term + 1, start = (termOf(world.week) - 1) * ENDLESS.term, after = offset => inTerm <= offset ? start + offset : start + ENDLESS.term + offset;
  const congressWeek = ENDLESS.congressFirst + Math.max(0, Math.ceil((world.week - ENDLESS.congressFirst) / ENDLESS.congressEvery)) * ENDLESS.congressEvery, regionWeek = after(ENDLESS.region);
  return { term: termOf(world.week), weekOfTerm: inTerm, termWeeks: ENDLESS.term, climate: CLIMATES[e.climate], regions: e.regions, executive: e.executive, tally: e.tally, archive: e.archive.slice(-60).reverse(), archived: e.archive.length,
    agenda: [{ id: 'comunali', label: 'Elezioni comunali', week: after(ENDLESS.town) }, { id: 'regionali', label: `Regionali: ${world.territories[(termOf(regionWeek) - 1) % world.territories.length].label}`, week: regionWeek }, { id: 'nazionali', label: 'Elezioni politiche', week: nationalWeek(world.week) }, { id: 'congresso', label: 'Congresso del partito', week: congressWeek }].sort((x, y) => x.week - y.week) };
}
// The balance of a career in a long match, in the order it is compared when the two players agree to stop: national votes won, weeks in government, regions, share, seats, reputation.
export const ENDLESS_KEYS = Object.freeze(['nationals', 'weeksInGovernment', 'regions', 'share', 'seats', 'rep']);
export const ENDLESS_CRITERIA = Object.freeze(['Elezioni politiche vinte', 'Settimane al Governo', 'Regioni conquistate', 'Quota nel sondaggio', 'Seggi', 'Reputazione']);
export const endlessMetrics = (world, seat) => ({ nationals: world.endless.tally[seat].nationals, weeksInGovernment: world.endless.tally[seat].weeksInGovernment, regions: world.endless.tally[seat].regions, governments: world.endless.tally[seat].governments });
// Two histories compared at the last week both have played; equal on everything: a draw (a long match closed by agreement is never decided by lot).
export function compareEndless({ tracks }) {
  const played = { A: tracks.A.played ?? 0, B: tracks.B.played ?? 0 }, referenceWeek = Math.min(played.A, played.B);
  const at = seat => [...tracks[seat].history].reverse().find(item => item.week <= referenceWeek) ?? null, metrics = { A: at('A'), B: at('B') };
  if (!metrics.A || !metrics.B) return { winner: null, reason: 'accordo', referenceWeek, played, metrics: { A: null, B: null }, deciding: null, tiebreak: null };
  const deciding = ENDLESS_KEYS.findIndex(key => (metrics.A[key] ?? 0) !== (metrics.B[key] ?? 0));
  return { winner: deciding < 0 ? null : (metrics.A[ENDLESS_KEYS[deciding]] ?? 0) > (metrics.B[ENDLESS_KEYS[deciding]] ?? 0) ? 'A' : 'B', reason: 'accordo', referenceWeek, played, metrics, deciding: deciding < 0 ? null : deciding, tiebreak: deciding < 0 ? null : ENDLESS_CRITERIA[deciding] };
}
// A long history is thinned: every week of the last two years, one in four before (the votes always).
export const thinHistory = history => { if (history.length <= 130) return history; const cut = history.at(-1).week - 104; return history.filter(item => item.week > cut || item.week % 4 === 0 || item.week % ENDLESS.term === 0); };
// What stays of a long match when it ends: the balance, how it went vote after vote, every fact of the archive.
export function endlessSummary(world) {
  const e = world.endless; return { term: e.term, votes: e.votes, tally: e.tally.A, field: e.tally.B, archive: [...e.archive].reverse(), elections: e.archive.filter(item => item.kind === 'nazionali').map(item => ({ week: item.week, seats: item.seats, share: item.share, winner: item.winner })) };
}
