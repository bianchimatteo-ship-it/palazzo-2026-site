// THE RULES OF A MULTIPLAYER CAREER: games, scenarios, lengths, clocks, teams, pauses and how two careers are compared. Data only, the same file for the game and for the server.
// Every player has a whole career of his own (his world, his party, his offices): what is compared at the end are public results, never private choices. A ladder groups only matches with the same
// rules: a race in the Republic never moves the ranking of a dictatorship, nor a match in pairs the one of a single player.
// Version 2 (December 2026): two games and one scenario for the matches that begin now (MATCH_GAMES, MATCH_SCENARIO), the same start for every player (place, seed, role, strength of the party: core/mp-engine.js), sixty days for every
// asynchronous match. The matches, cups and ladders of version 1 keep their rules and can still be read and played to their end.
export const MATCH_VERSION = 2;
export const MATCH_GAMES = Object.freeze(['partito', 'corsa']), MATCH_SCENARIO = 'repubblica';
// WHERE A MATCH STARTS (December 2026): always from the council of a town, the same town for everybody. Nobody chooses it: the server draws it when the room is born (matchPlace) and keeps it with the match. The towns are capitals of an
// ordinary province, so that every one of them has the same levels of institutions above it (codes: ISTAT, data/real/municipalities.json and territorial-units.json, checked by scripts/check-mp-career-server.mjs).
export const MATCH_START = 'comunale';
export const MATCH_PLACES = Object.freeze([
  ['Piemonte', 'Cuneo', '004078', '004', 'Cuneo'], ['Piemonte', 'Asti', '005005', '005', 'Asti'], ['Lombardia', 'Lecco', '097042', '097', 'Lecco'],
  ['Lombardia', 'Cremona', '019036', '019', 'Cremona'], ['Veneto', 'Rovigo', '029041', '029', 'Rovigo'], ['Liguria', 'La Spezia', '011015', '011', 'La Spezia'],
  ['Emilia-Romagna', 'Ravenna', '039014', '039', 'Ravenna'], ['Emilia-Romagna', 'Forlì', '040012', '040', 'Forlì-Cesena'], ['Marche', 'Pesaro', '041044', '041', 'Pesaro e Urbino'],
  ['Toscana', 'Arezzo', '051002', '051', 'Arezzo'], ['Toscana', 'Siena', '052032', '052', 'Siena'], ['Umbria', 'Terni', '055032', '055', 'Terni'],
  ['Lazio', 'Viterbo', '056059', '056', 'Viterbo'], ['Abruzzo', 'Chieti', '069022', '069', 'Chieti'], ['Molise', 'Campobasso', '070006', '070', 'Campobasso'],
  ['Campania', 'Benevento', '062008', '062', 'Benevento'], ['Puglia', 'Brindisi', '074001', '074', 'Brindisi'], ['Basilicata', 'Matera', '077014', '077', 'Matera'],
  ['Calabria', 'Cosenza', '078045', '078', 'Cosenza']
].map(([region, municipality, municipalityCode, provinceCode, provinceName]) => Object.freeze({ region, municipality, municipalityCode, provinceCode, provinceName, provinceType: 'Provincia' })));
// (the matches of a cup opened before the draw existed have no place of their own: they are played here, as they were)
export const MATCH_PLACE = MATCH_PLACES.find(item => item.municipality === 'Siena');
// `random(n)`: an integer from 0 to n - 1, given by the Worker
export const matchPlace = random => MATCH_PLACES[random(MATCH_PLACES.length)];
export const GAMES = Object.freeze({
  carriera: { id: 'carriera', label: 'Carriera', short: 'Carriera', icon: 'route', text: 'Dal territorio alle istituzioni: conta tutto il percorso, dagli incarichi alle leggi, dal partito alla reputazione.', goal: 'Il percorso più solido alla fine del calendario' },
  partito: { id: 'partito', label: 'Partito contro partito', short: 'Partito', icon: 'flag', text: 'Ciascuno guida il proprio partito: contano sondaggi, elezioni, organizzazione e alleanze.', goal: 'Il partito più forte alla fine del calendario' },
  corsa: { id: 'corsa', label: 'Corsa a Palazzo Chigi', short: 'Corsa', icon: 'target', text: 'Vince chi diventa per primo Presidente del Consiglio. Se nessuno ci arriva, decide il percorso fatto fin lì.', goal: 'Arrivare per primo a Palazzo Chigi' }
});
export const SCENARIOS = Object.freeze({
  repubblica: { id: 'repubblica', label: 'Classica realistica', group: 'classica', win: 'Incarichi, voti, leggi e reputazione nella Repubblica parlamentare.' },
  'monarchia-costituzionale': { id: 'monarchia-costituzionale', label: 'Monarchia costituzionale', group: 'monarchia', win: 'Il prestigio della Corona o la guida del Governo, senza perdere il Paese.' },
  'monarchia-assoluta': { id: 'monarchia-assoluta', label: 'Monarchia assoluta', group: 'monarchia', win: 'Il favore della Corte, l’ordine nel Regno e una successione sicura.' },
  dittatura: { id: 'dittatura', label: 'Dittatura', group: 'autoritario', win: 'Il controllo dell’apparato e la tenuta del regime, o la sua caduta se si è all’opposizione.' },
  'regime-autoritario': { id: 'regime-autoritario', label: 'Regime autoritario', group: 'autoritario', win: 'La posizione nel sistema e il consenso reale, dentro o contro la facciata elettorale.' },
  'crisi-di-regime': { id: 'crisi-di-regime', label: 'Crisi di regime e colpo di Stato', group: 'crisi', win: 'L’esito della crisi: l’ordine costituzionale difeso o il potere preso.' }
});
// The steps a match may have started from: today only MATCH_START; the others are the names of the matches and cups that began before.
export const STARTS = Object.freeze([
  { id: 'comunale', label: 'Consiglio comunale' }, { id: 'provinciale', label: 'Consiglio provinciale' }, { id: 'regionale', label: 'Consiglio regionale' },
  { id: 'deputato', label: 'Camera dei deputati' }, { id: 'senatore', label: 'Senato' }, { id: 'europeo', label: 'Parlamento europeo' }
]);
export const FORMATS = Object.freeze({
  async: { id: 'async', label: 'Con i propri tempi', text: 'Ognuno gioca quando vuole, entro la scadenza. Nessuna settimana aspetta l’altro.' },
  live: { id: 'live', label: 'Live', text: 'Tutti insieme, con un tempo per ogni settimana. Le stesse pagine, meno settimane e passaggi più rapidi.' }
});
// weeks → the days the whole match may last (asynchronous: always the sixty of MATCH_DAYS, because each week has seven days of its own and a shorter limit would take them away), or the seconds of each week (live).
// Live: 20, 21 and 25 minutes of clock at the most plus the minute of the first week; two people who think and confirm take about thirteen, eighteen and twenty-six (scripts/sim-mp-live.mjs). Sixty seconds for twenty weeks
// would close nine weeks out of ten before the choices are made. A match keeps the seconds written in its own rules when it was opened (`config.seconds`): the ones that were 240, 180 and 150 end with those, cups included.
export const LENGTHS = Object.freeze({
  async: Object.freeze([{ weeks: 26, days: 60 }, { weeks: 52, days: 60 }, { weeks: 104, days: 60 }, { weeks: 260, days: 60 }]),
  live: Object.freeze([{ weeks: 8, seconds: 150 }, { weeks: 12, seconds: 105 }, { weeks: 20, seconds: 75 }])
});
export const TEAM_SIZES = Object.freeze([1, 2, 3]);
// The roles of a team: what each one answers for. The part of the score of his role counts double for him, so a team that shares the work does better than one that does the same thing three times.
export const ROLES = Object.freeze({
  guida: { id: 'guida', label: 'Guida politica', part: 'incarichi', text: 'Porta la squadra negli incarichi più alti. Può proporre la sostituzione di chi è assente.' },
  partito: { id: 'partito', label: 'Organizzazione', part: 'partito', text: 'Fa crescere partito, comitati e sondaggi.' },
  istituzioni: { id: 'istituzioni', label: 'Istituzioni', part: 'risultati', text: 'Leggi, atti e promesse mantenute.' }
});
export const ROLE_ORDER = Object.freeze(['guida', 'partito', 'istituzioni']);
export const SEATS = 'ABCDEF';
export const teamOf = (seat, size) => (SEATS.indexOf(seat) < size ? 1 : 2);
export const roleOfSeat = (seat, size) => ROLE_ORDER[SEATS.indexOf(seat) % size];

export const PAUSE = Object.freeze({ maxHours: 72, perMatch: 2, minHours: 12, noticeHours: 6, gapHours: 24, liveSeconds: 120, livePerMatch: 1, addedHours: 144 });
// THE CLOCKS OF AN ASYNCHRONOUS MATCH, two and distinct: the whole match never lasts more than MATCH_DAYS from its start, whatever is paused; each player has TURN_DAYS for each of his weeks, counted from the moment that week began for
// him. Two pauses in a match, whoever announces them (`perMatch`: all the seats together); `gapHours` is the distance between two pauses of the SAME player, because two players may well be away in the same days. A pause announced in time stops the clock of the turn of who asked it and moves the shared end by the hours in which at least one player is away: the same hours are never given twice, never more than `addedHours` in a match.
export const MATCH_DAYS = 60, TURN_DAYS = 7;
const HOUR = 3_600_000, ms = value => Date.parse(value);
const spans = pauses => (pauses ?? []).map(item => [ms(item.from), ms(item.to)]).filter(([from, to]) => to > from).sort((a, b) => a[0] - b[0]);
export function awayMs(pauses) { let total = 0, end = -Infinity; for (const [from, to] of spans(pauses)) { total += Math.max(0, to - Math.max(from, end)); end = Math.max(end, to); } return total; }
export const WALKOUT_TURNS = 2;   // everybody else has finished and who is left has let the staff close his last two weeks: the match ends without waiting for the sixtieth day
export const matchLimit = startedAt => new Date(ms(startedAt) + MATCH_DAYS * 24 * HOUR).toISOString();
export const matchEnd = ({ startedAt, days, pauses = [] }) => new Date(Math.min(ms(startedAt) + days * 24 * HOUR + Math.min(PAUSE.addedHours * HOUR, awayMs(pauses)), ms(startedAt) + MATCH_DAYS * 24 * HOUR)).toISOString();
// when the week of a player must be closed: his own pauses stop the count (a pause that begins inside the turn lengthens it, one after another), the end of the match closes it in any case
export function turnDue({ since, pauses = [], end }) { let due = ms(since) + TURN_DAYS * 24 * HOUR; for (const [from, to] of spans(pauses)) if (to > ms(since) && from < due) due += to - Math.max(from, ms(since)); return new Date(Math.min(due, ms(end))).toISOString(); }
export const LIMITS = Object.freeze({ open: 8, lobbyHours: 72, liveLobbyMinutes: 60, watchers: 50, minShare: 1 / 3, pairsPerWeek: 2, weeksPerHour: 60, commandsPerMinute: 240 });
// Between two players: bounded, answered by the other one, with the same effect on both sides or a price for who breaks the word.
export const PACTS = Object.freeze({
  'non-aggressione': { id: 'non-aggressione', label: 'Non aggressione', weeks: 6, text: 'Per sei settimane nessuna critica pubblica fra i due. Chi la rompe perde reputazione.', stats: { reputation: 0.6 } },
  'agenda-comune': { id: 'agenda-comune', label: 'Agenda comune', weeks: 8, text: 'Un tema portato avanti insieme: un po’ di influenza per entrambi, subito.', stats: { influence: 1 } },
  'confronto-pubblico': { id: 'confronto-pubblico', label: 'Confronto pubblico', weeks: 2, text: 'Un incontro davanti al pubblico: notorietà per entrambi.', stats: { notoriety: 1.2 } }
});
// A pact is negotiated: whoever has the turn accepts, refuses or answers with other terms. The server checks every value and keeps the rounds; `weeks` is the length each pact may have, `capital` what one side may give the other to
// balance it (it leaves one career and enters the other when their weeks close), `guarantee` doubles what breaking it costs.
export const PACT_LIMITS = Object.freeze({ open: 3, answerHours: 48, breakReputation: -2, rounds: 6, capital: 4, spans: Object.freeze({ 'non-aggressione': [3, 6, 10], 'agenda-comune': [4, 8, 12], 'confronto-pubblico': [2] }) });
export function pactTerms(kind, raw = {}, seats = []) {
  const pact = PACTS[kind], spans = PACT_LIMITS.spans[kind]; if (!pact) return null;
  const weeks = raw.weeks === undefined || raw.weeks === null || raw.weeks === '' ? pact.weeks : Number(raw.weeks), capital = Number(raw.capital ?? 0) || 0, pays = capital ? String(raw.pays ?? '') : null;
  if (!spans.includes(weeks)) return { error: `La durata può essere di ${spans.join(', ')} settimane.` };
  if (!Number.isInteger(capital) || capital < 0 || capital > PACT_LIMITS.capital) return { error: `Il capitale politico in cambio va da 0 a ${PACT_LIMITS.capital} punti.` };
  if (capital && !seats.includes(pays)) return { error: 'Scegli chi dà il capitale politico.' };
  return { weeks, capital, pays, guarantee: raw.guarantee === true };
}
export const JABS = Object.freeze({
  critica: { id: 'critica', label: 'Critica pubblica', capital: 3, text: 'Metti in dubbio una scelta pubblica dell’avversario.' },
  sfida: { id: 'sfida', label: 'Sfida sui risultati', capital: 4, text: 'Chiedi conto dei risultati: pesa di più se i tuoi sono migliori.' }
});
export const JAB_GAP_WEEKS = 4;
export const DEBATE = Object.freeze({ rounds: 5, answerSeconds: 45, minSeconds: 15, liveSeconds: 25, askSeconds: 20, tailSeconds: 8, answerHours: 24, gapWeeks: 6, perMatch: 4 });
// A live debate lives inside its week: the seconds of each answer are what is left of the week, shared among the phases still to come (45 at most). Under `minSeconds` for each it cannot begin: null.
export function liveAnswerMs(at, endsAt, phasesLeft = DEBATE.rounds) { const each = (ms(endsAt) - ms(at) - DEBATE.tailSeconds * 1000) / Math.max(1, phasesLeft); return each < DEBATE.minSeconds * 1000 ? null : Math.min(DEBATE.answerSeconds * 1000, Math.floor(each)); }
// With the shorter weeks a debate has a time of its own (`config.debateTime`, written in the rules of the match): when it is accepted the clock of the week is moved forward, for everybody, up to `liveSeconds` for each of the five answers.
// Null: there is already enough. The matches opened before keep the rule above.
export const debateEnd = (at, endsAt) => { const need = ms(at) + (DEBATE.rounds * DEBATE.liveSeconds + DEBATE.tailSeconds) * 1000; return ms(endsAt) >= need ? null : new Date(need).toISOString(); };
export const LIVE = Object.freeze({ firstExtraSeconds: 60, closingSeconds: 60, marginMinutes: 15 });

export const ladderOf = config => [config.teamSize > 1 ? `squadre${config.teamSize}` : 'singolo', config.scenario === 'repubblica' ? config.game : config.scenario, config.format].join(':');
export const ladderLabel = ladder => { const [size, what, format] = String(ladder).split(':'); return `${GAMES[what]?.label ?? SCENARIOS[what]?.label ?? what} · ${size === 'singolo' ? '1 contro 1' : size === 'squadre2' ? '2 contro 2' : '3 contro 3'} · ${FORMATS[format]?.label ?? format}`; };
// The rules of a match that begins now. A game or a scenario that is not offered is REFUSED, never replaced in silence. `past`: the rules of version 1, for the matches that already exist (their engine is the same) and for the tests of it.
export function matchConfig(raw = {}, { past = false } = {}) {
  if (!past && raw.game != null && !MATCH_GAMES.includes(raw.game)) return { ok: false, code: 'game', error: 'In Multiplayer si gioca a «Partito contro partito» o alla «Corsa a Palazzo Chigi».' };
  if (!past && raw.scenario != null && raw.scenario !== MATCH_SCENARIO) return { ok: false, code: 'scenario', error: 'In Multiplayer si gioca solo nello scenario «Classica realistica»: gli altri restano nella carriera.' };
  if (!past && raw.start != null && raw.start !== MATCH_START) return { ok: false, code: 'start', error: 'In Multiplayer si parte sempre dal Consiglio comunale, uguale per tutti.' };
  const game = GAMES[raw.game] ? raw.game : past ? 'carriera' : 'partito', format = FORMATS[raw.format] ? raw.format : 'async', scenario = SCENARIOS[raw.scenario] ? raw.scenario : MATCH_SCENARIO;
  const length = LENGTHS[format].find(item => item.weeks === Number(raw.weeks)) ?? LENGTHS[format][0];
  const teamSize = TEAM_SIZES.includes(Number(raw.teamSize)) ? Number(raw.teamSize) : 1, start = past && STARTS.some(item => item.id === raw.start) ? raw.start : MATCH_START;
  // the race to Palazzo Chigi needs a Government that answers to a Parliament
  if (game === 'corsa' && !['repubblica', 'monarchia-costituzionale'].includes(scenario)) return { ok: false, error: 'La Corsa a Palazzo Chigi si gioca dove c’è un Governo che risponde al Parlamento: Repubblica o Monarchia costituzionale.' };
  return { ok: true, config: { v: past ? 1 : MATCH_VERSION, game, scenario, format, start, weeks: length.weeks, ...(format === 'live' ? { seconds: length.seconds, debateTime: true } : { days: length.days }), teamSize, difficulty: 'normale', ranked: raw.ranked !== false, watch: raw.watch !== false } };
}
export const configKey = c => [c.v, c.game, c.scenario, c.format, c.start, c.weeks, c.teamSize, c.ranked ? 1 : 0, ...(c.seconds ? [c.seconds] : [])].join('|');   // (the seconds: who looks for a live match never ends in one opened with another clock)

// ---------- the comparison ----------
// Five parts, a thousand points in all. The weights change with the game; the measure of each part is the same for everybody and is shown with its numbers.
export const PARTS = Object.freeze({
  incarichi: { id: 'incarichi', label: 'Incarichi', text: 'La carica più alta e quelle ricoperte' }, partito: { id: 'partito', label: 'Partito', text: 'Sondaggi, ruolo interno e organizzazione' },
  consenso: { id: 'consenso', label: 'Consenso', text: 'Popolarità, reputazione e influenza' }, risultati: { id: 'risultati', label: 'Risultati', text: 'Elezioni vinte, leggi, obiettivi e promesse' }, tenuta: { id: 'tenuta', label: 'Tenuta', text: 'Stabilità: niente scandali, cadute o promesse tradite' }
});
const WEIGHTS = Object.freeze({
  carriera: { incarichi: 300, partito: 200, consenso: 200, risultati: 220, tenuta: 80 }, partito: { incarichi: 150, partito: 400, consenso: 180, risultati: 200, tenuta: 70 }, corsa: { incarichi: 400, partito: 200, consenso: 160, risultati: 170, tenuta: 70 }
});
const unit = value => Math.max(0, Math.min(1, Number(value) || 0));
export function scoreOf(card, config, role = null) {
  const w = WEIGHTS[config.game] ?? WEIGHTS.carriera, regime = config.scenario !== 'repubblica';
  const measure = {
    incarichi: unit((card.office?.value ?? 0) / 100 * 0.85 + Math.min(0.15, (card.offices ?? 0) * 0.05)),
    partito: regime && !card.party ? unit((card.stats?.influence ?? 0) / 100) : unit((card.poll ?? 0) / 45 * 0.5 + (card.partyRank ?? 0) / 5 * 0.25 + (card.partySupport ?? 0) / 100 * 0.15 + Math.min(1, (card.committees ?? 0) / 12) * 0.1),
    consenso: unit(((card.stats?.popularity ?? 0) + (card.stats?.reputation ?? 0) + (card.stats?.influence ?? 0)) / 300),
    risultati: unit(Math.min(1, (card.wins ?? 0) / 4) * 0.35 + Math.min(1, (card.laws ?? 0) / 6) * 0.25 + Math.min(1, (card.objectives ?? 0) / 12) * 0.2 + Math.min(1, (card.promises ?? 0) / 6) * 0.2),
    tenuta: unit(1 - (card.scandals ?? 0) * 0.2 - (card.setbacks ?? 0) * 0.15 - (card.broken ?? 0) * 0.15)
  };
  const parts = Object.keys(PARTS).map(id => ({ id, label: PARTS[id].label, max: w[id], points: Math.round(w[id] * measure[id]) }));
  const bonus = role && ROLES[role] ? parts.find(item => item.id === ROLES[role].part)?.points ?? 0 : 0;
  return { total: parts.reduce((sum, item) => sum + item.points, 0) + bonus, bonus, parts };
}
// Elo of a ladder: the same formula of the season, on a number of its own.
export const ELO = Object.freeze({ start: 1000, k: 24, floor: 100 });
export const eloDelta = (mine, theirs, outcome) => Math.round(ELO.k * (outcome - 1 / (1 + 10 ** ((theirs - mine) / 400))));
