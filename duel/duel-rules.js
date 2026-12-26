// POLITICANDO 2026 — PARTITO CONTRO PARTITO. The RULES of a duel (data only): scenarios, objectives, durations, public events, staff, profiles.
// This folder is OUTSIDE src/ on purpose: the Worker bundles it without the ?v= stamps of the browser modules. The weekly activities are not repeated here: they come from the single-player catalog
// through duel/catalog.generated.js (scripts/build-duel-catalog.mjs), with the same costs, effects, risks and weekly limits.
export const DUEL_VERSION = 1;
export const WEEKLY_AP = 6;                         // WEEKLY_ACTION_POINTS of career-rules.js
export const BASE_WEEKLY_INCOME = 250;              // BASE_WEEKLY_INCOME of career-rules.js (personal funds)
export const SIM = 'simulazione';

// The lengths of a match, in game weeks. Chosen on paired simulations (scripts/sim-mp-durations.mjs, 100 seeds, both games, three skills; docs/qa/master-upgrade-2026-12.md): with 24, 26 or 30 weeks the better player
// wins less often, the goal is not reached more and the party funds only pile up; without a limit nothing is left to decide after the vote (Partito) or the two attempts to form a Government (Corsa).
export const DURATIONS = Object.freeze([6, 12, 20]);
export const MODES = Object.freeze({
  race: { id: 'race', label: 'Corsa all’obiettivo', detail: 'Vince chi raggiunge per primo l’obiettivo. Se nessuno lo raggiunge entro la durata, decide il risultato migliore (criteri qui sotto).' },
  deadline: { id: 'deadline', label: 'Sfida con scadenza', detail: 'Si gioca fino alla scadenza: alla fine vince chi ha il risultato migliore secondo i criteri dichiarati prima di iniziare.' }
});
export const TURN_HOURS = Object.freeze([1, 12, 24, 48, 72, 168]);   // 1 hour only for tests and quick matches; the creator picks
export const TIMEOUT_RULES = Object.freeze({
  auto: { id: 'auto', label: 'Turno automatico', detail: 'Se il tempo scade, si applica l’ultima bozza salvata (o la linea prudente) e la settimana si chiude.' },
  forfeit: { id: 'forfeit', label: 'Forfait dopo due turni saltati', detail: 'Come il turno automatico; chi salta due turni di fila perde per forfait.' }
});
// ---------- Multiplayer 2.0: the two games and the two formats (config.v = 2) ----------
// `game` is WHAT is played, `format` is HOW. They are new fields of the match configuration: the old `mp_matches.mode` still says who the opponent is (human or ai) and `config.mode` still says how a duel is
// settled (race or deadline). A configuration without `v` is a match of the first version («turns»: one shared world, one week for both) and keeps working as it always did.
export const CONFIG_VERSION = 2;
export const GAMES = Object.freeze({
  corsa: { id: 'corsa', label: 'Corsa a Palazzo Chigi', detail: 'Due carriere separate partono dallo stesso partito e dalle stesse condizioni: vince chi per primo forma davvero il Governo e ottiene la fiducia.' },
  partito: { id: 'partito', label: 'Partito contro partito', detail: 'Due partiti rivali, le stesse elezioni politiche e gli stessi eventi pubblici: vince chi ottiene più seggi di tutti.' }
});
export const FORMATS = Object.freeze({
  async: { id: 'async', label: 'Asincrona', detail: 'Ognuno avanza quando vuole, anche se l’altro è offline: ogni settimana ha un tempo massimo. Non si aspetta mai l’altro.' },
  live: { id: 'live', label: 'Live', detail: 'Sessione breve con entrambi presenti: ogni settimana ha un orologio di pochi secondi e si chiude quando entrambi confermano.' }
});
export const ASYNC_HOURS = Object.freeze([24, 72, 168]);      // the longest real time a player may take for EACH game week of an asynchronous match (matches created before `clock: 'turn'`: for the whole match)
// THE LIVE SESSIONS: twelve weeks for both games, with 75, 90 or 120 seconds for each: 15, 18 or 24 minutes of clock at the most, and about fifteen for two people who think and confirm (scripts/sim-mp-live.mjs). Partito contro partito had six
// weeks, 6 to 12 minutes in all; the race to the Government is not reachable in less than twelve (scripts/check-mp-tracks.mjs). A match keeps the weeks and the seconds of its own configuration, the ones of before included.
export const LIVE_SECONDS = Object.freeze([75, 90, 120]);     // clock of every week of a live session
export const LIVE_SECONDS_PAST = Object.freeze({ 60: 75 });   // a clock that is no longer offered, asked again by a rematch or by a page still open: the nearest one
export const LIVE_WEEKS = Object.freeze({ partito: 12, corsa: 12 });
export const CORSA_DURATIONS = Object.freeze([12, 20]);
export const LIVE_LOBBY_MINUTES = 10;                         // a live session that nobody starts in ten minutes is closed
export const LIVE_PRESENCE_SECONDS = 75;                      // a player without a heartbeat for this long is «not here»: his turn is the automatic one when the clock ends
export const CORSA = Object.freeze({ scenario: 'nazionale', objective: 'governo', mode: 'race' });
// Partito contro partito has no scenario to choose either: the server gives every NEW match the same field, the national one (the parties of the catalogue are national forces), and the same goal, the
// elections. No town, no territorial advantage: the numbers are identical for the two players. The goal is reachable in every length (6, 12, 20 weeks), which the confidence vote is not.
export const PARTITO = Object.freeze({ scenario: 'nazionale', objective: 'vincere-elezioni', mode: 'race' });
// Multiplayer 2.0: the OBJECTIVE of a new match is decided by the server from the game and the scenario, never taken from the client (the page only shows it). Corsa is always «Formare un governo»; in
// Partito contro partito the town and the province are won at the polls, the region and the nation are won by governing. Matches of the first version keep the objective they were created with.
export const OBJECTIVE_BY_SCENARIO = Object.freeze({ comunale: 'vincere-elezioni', provinciale: 'vincere-elezioni', regionale: 'governo', nazionale: 'governo' });
export const objectiveFor = (game, scenario) => game === 'corsa' ? CORSA.objective : OBJECTIVE_BY_SCENARIO[scenario] ?? null;
export const GHOST_LEVEL = 'base';                           // the field that plays the other seat of a personal track: the same for everybody, never chosen
export const MISSED_LIMIT = 2;
export const EXTENSION_HOURS = 24;
export const TURN_MAX_HOURS = 168, MATCH_MAX_DAYS = 60;   // an asynchronous match: seven days at most for a week, extension included; sixty days at most for the whole match (matches created before this rule have no `maxDays` and keep theirs)
export const AI_LEVELS = Object.freeze({
  base: { id: 'base', label: 'Base', detail: 'Decide in fretta, sbaglia le priorità e reagisce poco.' },
  medio: { id: 'medio', label: 'Medio', detail: 'Pianifica bene la settimana e risponde agli eventi pubblici.' },
  difficile: { id: 'difficile', label: 'Difficile', detail: 'Confronta più piani, sceglie i territori e contrasta chi lo supera.' }
});

// Scenarios: one per electoral level of the game. `unit` names the territories; `seats` of the assembly; `bonus`: share of the seats given to the winning party when it exceeds `bonusFrom` of the votes;
// `scale` multiplies the money and the size of the party (the weekly activities keep their ratios).
export const SCENARIOS = Object.freeze({
  comunale: {
    id: 'comunale', level: 'comunale', gapScale: 0.8, flatten: 0.72, label: 'Elezioni comunali', detail: 'Una città di medie dimensioni: un consiglio, quattro quartieri, il premio di maggioranza al primo partito.',
    unit: 'quartiere', seats: 32, threshold: 3, bonus: 0.6, bonusFrom: 18, scale: 1, members: 420, treasury: 6000, funds: 3000, turnout: 0.68,
    territories: [{ id: 'centro', label: 'Centro storico', weight: 0.22 }, { id: 'nord', label: 'Quartieri nord', weight: 0.28 }, { id: 'sud', label: 'Quartieri sud', weight: 0.3 }, { id: 'periferia', label: 'Periferia e frazioni', weight: 0.2 }]
  },
  provinciale: {
    id: 'provinciale', level: 'provinciale', gapScale: 0.9, flatten: 0.78, label: 'Elezioni provinciali', detail: 'Il consiglio di una provincia: cinque zone, nessun premio di maggioranza.',
    unit: 'zona', seats: 24, threshold: 3, bonus: 0, bonusFrom: 0, scale: 1.5, members: 900, treasury: 14000, funds: 4500, turnout: 0.6,
    territories: [{ id: 'capoluogo', label: 'Capoluogo', weight: 0.3 }, { id: 'valli', label: 'Valli', weight: 0.14 }, { id: 'costa', label: 'Costa', weight: 0.2 }, { id: 'pianura', label: 'Pianura', weight: 0.22 }, { id: 'montagna', label: 'Montagna', weight: 0.14 }]
  },
  regionale: {
    id: 'regionale', level: 'regionale', gapScale: 0.9, flatten: 0.88, label: 'Elezioni regionali', detail: 'Il consiglio regionale: sei province, premio di maggioranza alla coalizione più votata.',
    unit: 'provincia', seats: 50, threshold: 3, bonus: 0.55, bonusFrom: 22, scale: 3, members: 3500, treasury: 55000, funds: 7000, turnout: 0.55,
    territories: [{ id: 'capoluogo', label: 'Provincia del capoluogo', weight: 0.34 }, { id: 'est', label: 'Province orientali', weight: 0.18 }, { id: 'ovest', label: 'Province occidentali', weight: 0.16 }, { id: 'nord', label: 'Province settentrionali', weight: 0.14 }, { id: 'sud', label: 'Province meridionali', weight: 0.12 }, { id: 'isole', label: 'Aree interne e isole', weight: 0.06 }]
  },
  nazionale: {
    id: 'nazionale', level: 'nazionale', gapScale: 1, flatten: 1, label: 'Elezioni nazionali', detail: 'La Camera: cinque circoscrizioni, soglia nazionale del 3%, riparto proporzionale.',
    unit: 'circoscrizione', seats: 400, threshold: 3, bonus: 0, bonusFrom: 0, scale: 8, members: 38000, treasury: 480000, funds: 20000, turnout: 0.64,
    territories: [{ id: 'nord-ovest', label: 'Nord-Ovest', weight: 0.27 }, { id: 'nord-est', label: 'Nord-Est', weight: 0.19 }, { id: 'centro', label: 'Centro', weight: 0.2 }, { id: 'sud', label: 'Sud', weight: 0.24 }, { id: 'isole', label: 'Isole', weight: 0.1 }]
  }
});

// Objectives: every one is a condition the ENGINE can check (no arbitrary score). `phase`: 'poll' is checked every week; 'election' at the election; 'post' after it (needs a coalition, so deals and AI parties matter).
export const OBJECTIVES = Object.freeze({
  'primo-partito': { id: 'primo-partito', phase: 'poll', label: 'Diventare il primo partito', detail: 'Essere primo nel sondaggio nazionale pubblicato per due settimane consecutive.', scenarios: ['comunale', 'provinciale', 'regionale', 'nazionale'], metric: 'Quota nel sondaggio' },
  'vincere-elezioni': { id: 'vincere-elezioni', phase: 'election', label: 'Vincere le elezioni', detail: 'Ottenere più seggi di ogni altro partito nelle elezioni in programma.', scenarios: ['comunale', 'provinciale', 'regionale', 'nazionale'], metric: 'Seggi' },
  'maggioranza': { id: 'maggioranza', phase: 'election', label: 'Conquistare la maggioranza', detail: 'Alle elezioni, il proprio blocco (partito, alleati firmati e partiti che lo sostengono) supera la metà dei seggi.', scenarios: ['comunale', 'provinciale', 'regionale', 'nazionale'], metric: 'Seggi del blocco' },
  'governo': { id: 'governo', phase: 'post', label: 'Formare un governo e ottenere la fiducia', detail: 'Dopo le elezioni, formare una maggioranza di governo con accordi firmati e ottenere il voto di fiducia.', scenarios: ['regionale', 'nazionale'], metric: 'Seggi del blocco di governo' },
  'riforma': { id: 'riforma', phase: 'post', label: 'Approvare una riforma', detail: 'Dopo le elezioni, far approvare la riforma indicata con la maggioranza dell’assemblea.', scenarios: ['provinciale', 'regionale', 'nazionale'], metric: 'Voti favorevoli' }
});
export const REFORMS = Object.freeze([
  { id: 'sanita-territoriale', label: 'Riforma della sanità territoriale', theme: 'sanita', lean: -0.25 },
  { id: 'fisco-semplice', label: 'Riforma fiscale: meno aliquote', theme: 'fisco', lean: 0.35 },
  { id: 'scuola-tempo-pieno', label: 'Scuola a tempo pieno per tutti', theme: 'scuola', lean: -0.3 }
]);
// The bills a party with seats can bring to the assembly once a national vote has been held. `lean` is where the text stands: the groups that think alike vote for it, the others only if they have been met.
export const BILLS = Object.freeze([
  { id: 'salario-minimo', label: 'Salario minimo per legge', theme: 'lavoro', lean: -0.5 }, { id: 'taglio-cuneo', label: 'Taglio del cuneo fiscale', theme: 'lavoro', lean: 0.15 },
  { id: 'case-comunita', label: 'Case di comunità in ogni distretto', theme: 'sanita', lean: -0.25 }, { id: 'liste-attesa', label: 'Piano contro le liste d’attesa', theme: 'sanita', lean: 0.05 },
  { id: 'tempo-pieno', label: 'Scuola a tempo pieno per tutti', theme: 'scuola', lean: -0.3 }, { id: 'autonomia-scuole', label: 'Più autonomia alle scuole', theme: 'scuola', lean: 0.35 },
  { id: 'comunita-energetiche', label: 'Incentivi alle comunità energetiche', theme: 'ambiente', lean: -0.2 }, { id: 'dissesto', label: 'Fondo contro il dissesto idrogeologico', theme: 'ambiente', lean: 0 },
  { id: 'imprese-innovazione', label: 'Credito d’imposta per l’innovazione', theme: 'economia', lean: 0.3 }, { id: 'concorrenza', label: 'Legge sulla concorrenza', theme: 'economia', lean: 0.1 },
  { id: 'organici-polizia', label: 'Rinnovo degli organici di polizia', theme: 'sicurezza', lean: 0.4 }, { id: 'treni-regionali', label: 'Treni regionali e pendolari', theme: 'infrastrutture', lean: -0.1 }
]);
export const TIEBREAKS = Object.freeze(['Valore dell’obiettivo', 'Voti ottenuti alle elezioni (o quota nel sondaggio)', 'Seggi', 'Reputazione', 'Sorteggio deterministico dal seme della partita, pubblicato a fine partita']);

// The inside of a party (the three areas of the career: CURRENT_TEMPLATES) and what the activities with a target ask for. A match created before these existed has no areas: they are read as 50, which changes nothing.
export const AREAS = Object.freeze({ riformisti: 'Area riformista', territori: 'Area dei territori', movimento: 'Area movimentista' });
export const TARGET_LABELS = Object.freeze({ area: 'Con quale area', group: 'Con quale gruppo parlamentare', theme: 'Su quale settore' });
export const LISTS_WEEKS = 8;                      // the lists are open in the last eight weeks before the vote
export const EXPERTISE_MAX = 6;                    // how much a leader can learn about one subject
export const THEMES = Object.freeze({ economia: 'Economia', lavoro: 'Lavoro', sanita: 'Sanità', scuola: 'Scuola', ambiente: 'Ambiente', sicurezza: 'Sicurezza', infrastrutture: 'Infrastrutture', fisco: 'Fisco' });
// Three different leaders, none stronger than the others: the numbers are the ones for which, on the same seeds and with the same skill, no profile beats another more than two times in three (scripts/check-mp-profiles.mjs).
export const PROFILES = Object.freeze({
  organizzatore: { id: 'organizzatore', label: 'Organizzatore', detail: 'Cresce il radicamento: più iscritti e militanti.', bonus: { members: 1.08, militants: 1.1, popularity: 1.016 }, malus: { prep: 0.97 } },
  comunicatore: { id: 'comunicatore', label: 'Comunicatore', detail: 'Più notorietà dalle attività sui media.', bonus: { notoriety: 1.03 }, malus: { cohesion: 0.96 } },
  negoziatore: { id: 'negoziatore', label: 'Negoziatore', detail: 'Più capitale politico e accordi più facili.', bonus: { capital: 1.2, deals: 0.1, reputation: 1.01 }, malus: { prep: 0.97 } }
});
export const STAFF = Object.freeze({
  portavoce: { id: 'portavoce', label: 'Portavoce', detail: 'Le attività sui media rendono di più.', effect: { notoriety: 1.12 } },
  tesoriere: { id: 'tesoriere', label: 'Tesoriere', detail: 'Più entrate dalle quote e meno spese fisse.', effect: { treasury: 1.12 } },
  organizzatore: { id: 'organizzatore', label: 'Responsabile organizzazione', detail: 'Più iscritti e sezioni più vitali.', effect: { members: 1.15 } },
  programma: { id: 'programma', label: 'Responsabile del programma', detail: 'Il messaggio sui temi pesa di più.', effect: { message: 1.2 } }
});
export const STAFF_COST = Object.freeze({ treasury: 400, capital: 1 });
export const STAFF_FREE = 2;   // positions every party fills for free at the start

// The public events: the same for both parties. `hit`: how many territories feel it. Responses cost something and give something different.
export const EVENTS = Object.freeze([
  { id: 'crisi-trasporti', label: 'Crisi dei trasporti locali', detail: 'Ritardi, scioperi e cantieri fermi: i cittadini chiedono risposte.', theme: 'infrastrutture', hit: 2, mood: -1,
    responses: [{ id: 'piano', label: 'Presentare un piano di investimenti', cost: { treasury: 400 }, stats: { reputation: 1.6 }, theme: 1 }, { id: 'denuncia', label: 'Denunciare i ritardi', cost: { ap: 1 }, stats: { notoriety: 1.4, popularity: 0.6 }, theme: 0.5 }] },
  { id: 'caro-energia', label: 'Caro energia', detail: 'Le bollette salgono: famiglie e imprese si fanno sentire.', theme: 'economia', hit: 3, mood: -1,
    responses: [{ id: 'sportello', label: 'Aprire sportelli di assistenza', cost: { treasury: 350, ap: 1 }, stats: { popularity: 1.2, reputation: 0.8 }, theme: 1 }, { id: 'proposta', label: 'Lanciare una proposta di legge', cost: { capital: 1 }, stats: { reputation: 1.0, influence: 0.8 }, theme: 1 }] },
  { id: 'sanita-liste', label: 'Liste d’attesa in sanità', detail: 'Tempi lunghi per visite ed esami: la sanità torna al centro del dibattito.', theme: 'sanita', hit: 3, mood: -1,
    responses: [{ id: 'ambulatori', label: 'Promuovere ambulatori di quartiere', cost: { treasury: 500 }, stats: { popularity: 1.4, consensus: 0.6 }, theme: 1 }, { id: 'confronto', label: 'Chiedere un confronto pubblico', cost: { ap: 1 }, stats: { notoriety: 1.2 }, theme: 0.6 }] },
  { id: 'fabbrica-chiude', label: 'Una fabbrica annuncia la chiusura', detail: 'Posti di lavoro a rischio: sindacati e lavoratori in piazza.', theme: 'lavoro', hit: 1, mood: -2,
    responses: [{ id: 'tavolo', label: 'Aprire un tavolo con sindacati e imprese', cost: { ap: 1, capital: 1 }, stats: { reputation: 1.8, consensus: 0.6 }, theme: 1 }, { id: 'presidio', label: 'Partecipare al presidio', cost: { ap: 1 }, stats: { popularity: 1.4 }, theme: 0.7 }] },
  { id: 'fatto-di-cronaca', label: 'Un grave fatto di cronaca', detail: 'Si discute di sicurezza nei quartieri.', theme: 'sicurezza', hit: 2, mood: -1,
    responses: [{ id: 'proposta', label: 'Proporre un piano per la sicurezza', cost: { treasury: 300 }, stats: { consensus: 1.0, reputation: 0.6 }, theme: 1 }, { id: 'cautela', label: 'Invitare alla calma e al rispetto delle indagini', cost: {}, stats: { reputation: 1.0 }, theme: 0.3 }] },
  { id: 'ondata-caldo', label: 'Ondata di caldo e siccità', detail: 'Emergenza idrica e agricoltura in difficoltà.', theme: 'ambiente', hit: 3, mood: -1,
    responses: [{ id: 'emergenza', label: 'Chiedere misure di emergenza', cost: { ap: 1 }, stats: { notoriety: 1.0, reputation: 0.8 }, theme: 1 }, { id: 'volontari', label: 'Mobilitare i militanti sul territorio', cost: { treasury: 200 }, stats: { popularity: 1.2 }, org: { militants: 0.5 }, theme: 0.7 }] },
  { id: 'scuole-cantiere', label: 'Scuole in ritardo', detail: 'Lavori non finiti all’apertura dell’anno scolastico.', theme: 'scuola', hit: 2, mood: -1,
    responses: [{ id: 'sopralluogo', label: 'Fare sopralluoghi con i genitori', cost: { ap: 1 }, stats: { popularity: 1.3, consensus: 0.5 }, theme: 1 }, { id: 'fondi', label: 'Chiedere fondi dedicati', cost: { capital: 1 }, stats: { reputation: 1.2 }, theme: 0.8 }] },
  { id: 'tassa-contestata', label: 'Una tassa contestata', detail: 'Un nuovo tributo locale divide commercianti e residenti.', theme: 'fisco', hit: 2, mood: 0,
    responses: [{ id: 'abolizione', label: 'Chiedere l’abolizione', cost: { ap: 1 }, stats: { popularity: 1.4, notoriety: 0.6 }, theme: 1 }, { id: 'revisione', label: 'Proporre una revisione graduale', cost: { capital: 1 }, stats: { reputation: 1.4 }, theme: 0.8 }] },
  { id: 'festa-patronale', label: 'Grande festa del territorio', detail: 'Una ricorrenza sentita: occasione per farsi vedere.', theme: null, hit: 4, mood: 1,
    responses: [{ id: 'stand', label: 'Allestire uno stand del partito', cost: { treasury: 250 }, stats: { notoriety: 1.4, popularity: 0.8 }, org: { militants: 0.4 }, theme: 0 }, { id: 'visita', label: 'Presenziare con il leader', cost: { ap: 1 }, stats: { popularity: 1.0, notoriety: 0.8 }, theme: 0 }] },
  { id: 'scandalo-locale', label: 'Scandalo negli appalti', detail: 'Un’inchiesta tocca un ente locale: tutti chiedono trasparenza.', theme: null, hit: 3, mood: -2,
    responses: [{ id: 'trasparenza', label: 'Pubblicare i conti del partito', cost: { ap: 1 }, stats: { reputation: 2.0 }, theme: 0 }, { id: 'attacco', label: 'Attaccare chi governa', cost: { ap: 1 }, stats: { notoriety: 1.6, reputation: -0.4 }, theme: 0 }] },
  { id: 'fondi-europei', label: 'Bando di fondi europei', detail: 'Arrivano risorse per progetti locali: serve idee e rete.', theme: 'infrastrutture', hit: 2, mood: 1,
    responses: [{ id: 'progetto', label: 'Candidare un progetto condiviso', cost: { ap: 1, capital: 1 }, stats: { reputation: 1.6, experience: 0.8 }, theme: 1 }, { id: 'osservare', label: 'Seguire l’iter senza esporsi', cost: {}, stats: { experience: 0.6 }, theme: 0.2 }] },
  { id: 'sondaggio-polemica', label: 'Polemica sui sondaggi', detail: 'Un istituto è accusato di favorire un partito: il clima si scalda.', theme: null, hit: 4, mood: 0,
    responses: [{ id: 'risposta', label: 'Rispondere con i dati', cost: { ap: 1 }, stats: { reputation: 1.2, notoriety: 0.6 }, theme: 0 }, { id: 'ignorare', label: 'Non commentare', cost: {}, stats: {}, theme: 0 }] }
]);

export const DEAL_TYPES = Object.freeze({
  alleanza: { id: 'alleanza', label: 'Alleanza elettorale', detail: 'Desistenza reciproca: ognuno rinuncia alla lista in alcuni territori e ne lascia il voto all’altro. Il blocco conta insieme in assemblea.', needsTerritories: true, needsWeeks: true },
  sostegno: { id: 'sostegno', label: 'Sostegno parlamentare', detail: 'Chi propone offre i propri seggi come appoggio esterno per la durata dell’accordo. Costa capitale politico.', needsWeeks: true },
  governo: { id: 'governo', label: 'Accordo di governo', detail: 'Entrare nello stesso governo: i seggi si sommano per la fiducia. Chi propone cede un impegno di programma.', needsWeeks: true },
  voto: { id: 'voto', label: 'Voto su una legge', detail: 'Impegno a votare a favore della riforma indicata, in cambio di un compenso dalla tesoreria.', needsReform: true }
});
export const DEAL_STATUS = Object.freeze(['proposta', 'accettata', 'rifiutata', 'controproposta', 'ritirata', 'scaduta', 'revocata', 'conclusa']);
export const DEAL_LIMITS = Object.freeze({ maxOpen: 4, maxWeeks: 20, minWeeks: 1, maxTerritories: 3, proposalTtl: 2, breakReputation: 3, breakCapital: 2 });

// The path to a government (objective «governo», regional and national scenarios): the engine checks every step, a majority of seats is not enough.
export const GOVT_PHASES = Object.freeze({
  consultazioni: { id: 'consultazioni', label: 'Consultazioni', detail: 'Il Presidente ascolta i gruppi e verifica quale blocco ha i numeri. Si chiude alla fine della prima settimana dopo il voto.' },
  incarico: { id: 'incarico', label: 'Incarico', detail: 'Chi ha l’incarico cerca la maggioranza (accordi di governo, sostegno dei partiti più vicini), presenta il programma e nomina il Governo.' },
  formato: { id: 'formato', label: 'Governo in carica', detail: 'Il Governo ha ottenuto la fiducia.' },
  fallito: { id: 'fallito', label: 'Nessun Governo', detail: 'Nessun tentativo ha ottenuto la fiducia.' }
});
export const GOVT_LIMITS = Object.freeze({ attempts: 2, mandateWeeks: 2, program: { ap: 1, capital: 1 }, nominate: { ap: 1, capital: 1 } });
