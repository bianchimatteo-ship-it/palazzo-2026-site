// Weekly career gameplay. Every value, character and event below is simulation
// content: no real person, party position or result is asserted here.
import { ACTIVITY_DEPTH, ACTIVITY_LIMITS } from './activity-depth.js?v=20261224-11';
export const WEEKLY_ACTION_POINTS = 6;
export const BASE_WEEKLY_INCOME = 250;

export const ACTIVITY_CATEGORIES = Object.freeze({
  territorio: 'Territorio', media: 'Media', partito: 'Partito', parlamento: 'Parlamento',
  relazioni: 'Relazioni', risorse: 'Risorse', elezioni: 'Preparazione elettorale'
});

export const STAT_LABELS = Object.freeze({
  consensus: 'Consenso', popularity: 'Popolarità', reputation: 'Reputazione', notoriety: 'Notorietà', influence: 'Influenza', experience: 'Esperienza'
});

// Parliamentary actions are paid with the week's working days.
export const PARLIAMENT_TIME_COSTS = Object.freeze({
  cabinet: 1, joinGroup: 1, contestRole: 1, proposeLaw: 1, amendLaw: 1, negotiateLaw: 1, compromiseLaw: 1,
  advanceLaw: 1, formGovernment: 1, governmentSupport: 1, reviseCoalition: 1, assignMinister: 1, confidence: 1, crisis: 1,
  governmentBill: 2, decree: 2, budget: 2, program: 1, summit: 2, reshuffle: 1, confidenceOnLaw: 1, amendPolicy: 1, withdraw: 1, project: 2, projectFunding: 1, projectStop: 1, euApply: 1, euReport: 1, dossierFund: 1, dossierDraft: 1, dossierPostpone: 1, dossierWithdraw: 1, spendingReview: 2, socialTable: 1,
  // On the bills of the others: a speech in committee or on the floor, an amendment (it also costs political capital).
  speakOnLaw: 1, amendOthers: 1
});
export const AMENDMENT_CAPITAL_COST = 2;
// Political capital spent by the Government's big moves.
export const GOVERNMENT_CAPITAL_COSTS = Object.freeze({ cabinet: 1, governmentBill: 3, decree: 5, budget: 4, program: 2, summit: 3, reshuffle: 4, confidenceOnLaw: 4, project: 3, projectFunding: 1, projectStop: 2, euApply: 2, euReport: 1, dossierFund: 1, dossierDraft: 2, dossierPostpone: 1, dossierWithdraw: 1, spendingReview: 3, socialTable: 2 });

const BASE_ACTIVITIES = [
  { id: 'ascolto', category: 'territorio', label: 'Giro di ascolto', detail: 'Mercati, quartieri e sedi di associazione: presenza costante, poco rischio.', cost: { ap: 1, funds: 150 }, effects: { stats: { popularity: 1.4, consensus: 0.3, notoriety: 0.4 }, relations: { civic: 2 } }, risk: { chance: 0.06, label: 'Una contestazione rovina l’incontro', effects: { stats: { popularity: -1 } } } },
  { id: 'associazioni', category: 'territorio', scene: 'attivita', sceneKey: 'associazioni', button: 'Partecipa', quickButton: 'Simula', label: 'Rete con associazioni e comitati', detail: 'Costruisce fiducia duratura con chi organizza il territorio.', cost: { ap: 2, funds: 250 }, effects: { stats: { consensus: 0.6, reputation: 0.8 }, relations: { civic: 6 } }, risk: { chance: 0.1, label: 'Un comitato ti accusa di fare passerella', effects: { relations: { civic: -4 }, stats: { reputation: -0.5 } } } },
  { id: 'cittadini', category: 'territorio', scene: 'attivita', sceneKey: 'associazioni', button: 'Partecipa', quickButton: 'Simula', target: 'segment', label: 'Incontra un gruppo di cittadini', detail: 'Giovani, famiglie, pensionati, imprese o chi fa fatica: ognuno ha priorità diverse e ricorda chi lo ascolta.', cost: { ap: 1, funds: 100 }, effects: { stats: { popularity: 0.8, consensus: 0.2 } }, society: { segment: 2.5 }, risk: { chance: 0.12, label: 'Ti rinfacciano promesse non mantenute', effects: { stats: { reputation: -0.8 } } } },
  { id: 'progetto', category: 'territorio', label: 'Progetto per il territorio', detail: 'Un dossier concreto con amministratori e tecnici: lento ma solido.', cost: { ap: 3, funds: 800, capital: 2 }, effects: { stats: { reputation: 2, consensus: 1, experience: 1.2 }, relations: { civic: 4, business: 2 }, prep: 4 }, risk: { chance: 0.18, label: 'Il progetto si arena negli uffici', effects: { stats: { reputation: -1.5 } } } },
  // The activities of the local offices: each asks for a role (who governs, who holds a delega, who sits in the council) and acts on the real state of the institution (effects.local),
  // never on a power the role does not have: a councillor inspects, questions and proposes; he does not spend the budget.
  { id: 'sopralluogo', category: 'territorio', scene: 'attivita', sceneKey: 'cantiere', button: 'Partecipa', quickButton: 'Simula', local: true, requires: sit => sit.works.steer > 0, requiresLabel: 'Serve un’opera in corso che guidi o che rientri nella tua delega.', label: 'Sopralluogo ai cantieri', detail: 'Vai sul posto con i tecnici: i cantieri che segui accelerano per qualche settimana e il rischio di ritardi scende.', cost: { ap: 1 }, effects: { stats: { reputation: 0.5, popularity: 0.6 }, local: { workBoost: 3 } }, risk: { chance: 0.1, label: 'Un cantiere fermo ti viene rinfacciato davanti ai cittadini', effects: { stats: { popularity: -0.8 } } } },
  { id: 'riunione-giunta', category: 'territorio', local: true, requires: sit => sit.role.head, requiresLabel: 'Serve la guida di un Comune, di una Provincia o di una Regione.', label: 'Riunione di Giunta sui servizi', detail: 'La giunta fa il punto su bilancio, servizi e cantieri: più stabilità e meno pressione dell’opposizione.', cost: { ap: 1 }, effects: { stats: { influence: 0.3 }, local: { stability: 3, pressure: -1.5 } } },
  { id: 'gestione-servizi', category: 'territorio', local: true, requires: sit => sit.role.head, requiresLabel: 'Serve la guida di un Comune, di una Provincia o di una Regione.', label: 'Verifica dei servizi del territorio', detail: 'Controlli i servizi che funzionano peggio e fai intervenire gli uffici: il più in difficoltà migliora un po’, subito.', cost: { ap: 2, capital: 1 }, effects: { stats: { reputation: 0.8 }, local: { service: 1.5 } } },
  { id: 'controllo-delega', category: 'territorio', local: true, requires: sit => sit.role.assessor, requiresLabel: 'Serve una delega da assessore.', label: 'Controllo della delega', detail: 'Verifichi gli obiettivi del tuo servizio con gli uffici: i cantieri della delega ripartono se erano fermi e il servizio più debole migliora un po’.', cost: { ap: 1 }, effects: { stats: { reputation: 0.5, experience: 0.4 }, local: { service: 1.2, workUnblock: true } } },
  { id: 'coordina-progetti', category: 'territorio', local: true, requires: sit => sit.role.assessor && sit.works.steer > 0, requiresLabel: 'Serve un’opera della tua delega in corso.', label: 'Coordina i progetti della delega', detail: 'Riunisci tecnici e imprese sui cantieri del tuo assessorato: più velocità per qualche settimana e le fermate si sbloccano.', cost: { ap: 2 }, effects: { stats: { experience: 0.8, reputation: 0.6 }, local: { workBoost: 4, workUnblock: true } } },
  { id: 'incontro-sindaci', category: 'relazioni', local: true, requires: sit => ['presidente-provincia', 'assessore-provinciale'].includes(sit.office?.provincia), requiresLabel: 'Serve la presidenza o una delega nella Provincia.', label: 'Incontro con i sindaci del territorio', detail: 'La Provincia vive del rapporto con i comuni: un tavolo con i sindaci dà stabilità alla presidenza e fiducia tra gli amministratori.', cost: { ap: 1, capital: 1 }, effects: { stats: { influence: 0.6, reputation: 0.4 }, relations: { civic: 2 }, local: { stability: 2, pressure: -1 } } },
  { id: 'verifica-strade-scuole', category: 'territorio', local: true, requires: sit => ['presidente-provincia', 'assessore-provinciale'].includes(sit.office?.provincia), requiresLabel: 'Serve la presidenza o una delega nella Provincia.', label: 'Verifica su strade e scuole superiori', detail: 'Giro di controlli su strade provinciali ed edifici scolastici: il servizio più debole migliora un po’ e i cantieri fermi ripartono.', cost: { ap: 2 }, effects: { stats: { reputation: 0.7 }, local: { service: 1.5, workUnblock: true } } },
  { id: 'tavolo-regionale', category: 'relazioni', local: true, requires: sit => ['presidente-regione', 'assessore-regionale'].includes(sit.office?.regione), requiresLabel: 'Serve la guida della Regione o una delega.', label: 'Tavolo su sanità, trasporti e investimenti', detail: 'Con gli uffici e i gestori fai il punto sulle grandi opere regionali: più stabilità della giunta e cantieri più veloci.', cost: { ap: 2, capital: 1 }, effects: { stats: { influence: 0.8, reputation: 0.4 }, local: { stability: 2, workBoost: 3 } } },
  { id: 'confronto-territori', category: 'relazioni', local: true, requires: sit => ['presidente-regione', 'assessore-regionale'].includes(sit.office?.regione), requiresLabel: 'Serve la guida della Regione o una delega.', label: 'Confronto con i territori', detail: 'Incontri con sindaci, province e comitati: la Regione ascolta e la pressione dell’opposizione cala.', cost: { ap: 1 }, effects: { stats: { popularity: 0.8, reputation: 0.3 }, relations: { civic: 2 }, local: { pressure: -1.5 } } },
  { id: 'associazioni-imprese', category: 'relazioni', local: true, requires: sit => Boolean(sit.office?.comune || sit.office?.provincia || sit.office?.regione), requiresLabel: 'Serve un mandato in un Comune, una Provincia o una Regione.', label: 'Incontro con associazioni e imprese del territorio', detail: 'Categorie, comitati e imprese ti dicono cosa serve: rapporti più solidi e qualche idea per il programma.', cost: { ap: 1, funds: 150 }, effects: { stats: { reputation: 0.4 }, relations: { civic: 3, business: 3 } } },
  { id: 'ispezione-cantiere', category: 'territorio', scene: 'attivita', sceneKey: 'cantiere', button: 'Partecipa', quickButton: 'Simula', local: true, requires: sit => sit.oppositionLocal && sit.works.any > 0, requiresLabel: 'Serve un seggio all’opposizione in un ente con cantieri aperti.', label: 'Ispezione a un cantiere', detail: 'Visiti il cantiere e chiedi conto dei ritardi: se l’opera è davvero in difficoltà la giunta ne esce indebolita, se va bene non guadagni nulla.', cost: { ap: 1 }, effects: { stats: { notoriety: 1 }, local: { scrutiny: true } }, risk: { chance: 0.2, label: 'Il cantiere è in regola: la giunta ti smentisce', effects: { stats: { reputation: -0.8 } } } },
  { id: 'proposta-alternativa', category: 'parlamento', local: true, requires: sit => sit.oppositionLocal, requiresLabel: 'Serve un seggio all’opposizione in un consiglio.', label: 'Proposta alternativa alla giunta', detail: 'Scrivi una mozione sul servizio che funziona peggio: impegna la giunta se passa; non spende nulla da sola.', cost: { ap: 2, capital: 1 }, effects: { stats: { influence: 0.5, notoriety: 0.8 }, local: { motion: true } } },
  { id: 'negoziazione-locale', category: 'relazioni', local: true, requires: sit => sit.oppositionLocal && sit.localOpen, requiresLabel: 'Serve una tua proposta in discussione in un consiglio dove sei all’opposizione.', label: 'Negozia con la maggioranza', detail: 'Cerchi un testo condiviso per la tua proposta: se passa il testo, anche chi governa la vota più volentieri.', cost: { ap: 1, capital: 2 }, effects: { stats: { influence: 0.8 }, local: { negotiate: true } } },
  { id: 'contestazione-pubblica', category: 'media', local: true, requires: sit => sit.oppositionLocal, requiresLabel: 'Serve un seggio all’opposizione in un consiglio.', label: 'Conferenza stampa dell’opposizione', detail: 'Porti davanti ai giornalisti le promesse non mantenute: la giunta sente la pressione.', cost: { ap: 1, funds: 100 }, effects: { stats: { notoriety: 2 }, relations: { media: 2 }, local: { pressure: 3, stability: -1.5 } }, risk: { chance: 0.15, label: 'La replica della giunta ti smentisce su un punto', effects: { stats: { reputation: -1 } } } },
  { id: 'social', category: 'media', label: 'Campagna social', detail: 'Rapida ed economica; la credibilità conta più dei numeri.', cost: { ap: 1, funds: 120 }, effects: { stats: { notoriety: 1.8, popularity: 0.5 } }, risk: { chance: 0.2, label: 'Un post scatena una polemica', effects: { stats: { reputation: -1.8, notoriety: 0.8 } } } },
  { id: 'intervista', category: 'media', scene: 'attivita', sceneKey: 'redazione', button: 'Partecipa', quickButton: 'Simula', label: 'Intervista a un quotidiano', detail: 'Visibilità e rapporti con le redazioni.', cost: { ap: 1, capital: 1 }, effects: { stats: { notoriety: 2.6, reputation: 0.6 }, relations: { media: 3 } }, risk: { chance: 0.22, label: 'Un titolo travisa le tue parole', effects: { stats: { reputation: -2 }, relations: { leadership: -2 } } } },
  { id: 'talk', category: 'media', scene: 'talkshow', target: 'show', button: 'Entra in studio', quickButton: 'Simula l’ospitata', label: 'Ospite in un talk show', detail: 'Grande esposizione, alta probabilità di scontro.', cost: { ap: 2, funds: 200, capital: 2 }, effects: { stats: { notoriety: 4.5, popularity: 1.2, influence: 0.6 }, relations: { media: 4 } }, risk: { chance: 0.3, label: 'Scontro in diretta', effects: { stats: { reputation: -3, notoriety: 1 } } } },
  { id: 'conferenza', category: 'media', label: 'Conferenza stampa', detail: 'Rispondi alle domande dei giornalisti: il tono dei titoli dipende dalla tua reputazione.', cost: { ap: 1, funds: 200 }, effects: { stats: { notoriety: 2.2 }, relations: { media: 2 } }, media: { outlet: 'quotidiani', tone: 'reputation' }, risk: { chance: 0.15, label: 'Una domanda scomoda sui tuoi finanziatori', effects: { stats: { reputation: -1.2 } } } },
  { id: 'riunione', category: 'partito', scene: 'attivita', sceneKey: 'sede', button: 'Partecipa', quickButton: 'Simula', requires: sit => sit.party, requiresLabel: 'Serve un partito: da iscritto o da fondatore.', label: 'Riunione di partito', detail: 'Presenza negli organismi: il sostegno interno si costruisce qui.', cost: { ap: 1 }, effects: { party: { support: 3 }, relations: { leadership: 2 } }, asFounder: { detail: 'Presiedi gli organismi del tuo partito: la coesione e il sostegno interno si costruiscono qui.', effects: { party: { support: 3 }, org: { cohesion: 2 } } } },
  { id: 'corrente', category: 'partito', requires: 'party', target: 'current', label: 'Lavora con una corrente', detail: 'Ti avvicina a un’area interna e ti allontana dalle altre.', cost: { ap: 2, capital: 2 }, effects: { party: { support: 2 }, relations: { target: 7, otherCurrents: -2 } } },
  { id: 'leadership', category: 'partito', requires: sit => sit.member || sit.founder, requiresLabel: 'Serve l’iscrizione a un partito o un partito tuo.', label: 'Incontro con la leadership', detail: 'Un canale diretto con chi decide candidature e incarichi.', cost: { ap: 1, capital: 3 }, effects: { relations: { leadership: 6 }, stats: { influence: 0.8 } }, risk: { chance: 0.15, label: 'La leadership ti riceve con freddezza', effects: { relations: { leadership: -3 } } }, asFounder: { label: 'Incontro con i dirigenti del partito', detail: 'Da fondatore guidi tu il partito: ascolti i dirigenti per rafforzare la coesione e il tuo peso interno.', effects: { stats: { influence: 0.8 }, org: { cohesion: 3 } }, risk: { chance: 0.15, label: 'I dirigenti ti rispondono con freddezza', effects: { org: { cohesion: -2 } } } } },
  { id: 'dissenso', category: 'partito', requires: 'member', founderBlock: 'Da fondatore la linea la decidi tu: il dissenso interno riguarda gli iscritti.', label: 'Prendi posizione contro la linea', detail: 'Visibilità e peso personale, al prezzo del conflitto interno.', cost: { ap: 1 }, effects: { stats: { notoriety: 3, influence: 1.2, reputation: 0.5 }, party: { support: -6 }, relations: { leadership: -10 }, org: { discipline: -14, cohesion: -2 } }, later: { weeks: 3, chance: 0.35, hint: 'La segreteria potrebbe fartela pagare', label: 'La segreteria ti esclude da un tavolo importante', effects: { party: { support: -3 }, stats: { influence: -1 } } } },
  { id: 'tesseramento', category: 'partito', requires: 'party', label: 'Campagna di tesseramento', detail: 'Banchetti e porta a porta: nuovi iscritti per il partito e più peso per te.', cost: { ap: 1, funds: 150 }, effects: { org: { members: 1 }, party: { support: 1.5 } }, risk: { chance: 0.08, label: 'Polemica su tessere gonfiate', effects: { stats: { reputation: -1 }, party: { support: -2 } } } },
  { id: 'sezione', category: 'partito', requires: sit => sit.party && (sit.game.party.affiliation === 'founder' || sit.game.party.rank >= 1), requiresLabel: 'Serve un incarico nel partito (dal direttivo locale in su).', target: 'region', label: 'Apri o rilancia una sezione', detail: 'Una sede con volontari: radica il partito in una regione.', cost: { ap: 2, funds: 600, capital: 2 }, effects: { org: { section: true }, stats: { popularity: 0.5 }, party: { support: 1 } } },
  { id: 'formazione', category: 'partito', requires: sit => sit.party && (sit.game.party.affiliation === 'founder' || sit.game.party.rank >= 1), requiresLabel: 'Serve un incarico nel partito (dal direttivo locale in su).', label: 'Scuola di formazione per militanti', detail: 'Militanti più preparati e un partito più compatto.', cost: { ap: 1, funds: 300 }, effects: { org: { militants: 0.05, cohesion: 3 }, stats: { experience: 0.5 } } },
  { id: 'contributo', category: 'partito', requires: 'party', label: 'Versa un contributo al partito', detail: 'Sostieni la tesoreria: la leadership se ne ricorda.', cost: { funds: 500 }, effects: { org: { treasury: 500 }, party: { support: 2 }, relations: { leadership: 2 } } },
  { id: 'campagna-partito', category: 'partito', requires: sit => sit.party && (sit.game.party.affiliation === 'founder' || sit.game.party.rank >= 2), requiresLabel: 'Serve un ruolo regionale o nazionale nel partito.', label: 'Campagna di comunicazione del partito', detail: 'Spot e manifesti pagati dalla tesoreria: sposta i sondaggi del partito.', cost: { ap: 1, capital: 2, treasury: 1200 }, effects: { org: { communication: true }, world: 0.35, stats: { notoriety: 1 } }, media: { outlet: 'tv-nazionale', tone: 1 } },
  { id: 'mediazione-correnti', category: 'partito', requires: sit => sit.party && (sit.game.party.affiliation === 'founder' || sit.game.party.rank >= 2), requiresLabel: 'Serve un ruolo regionale o nazionale nel partito.', label: 'Media tra le correnti', detail: 'Ricuci gli scontri interni prima che diventino una crisi.', cost: { ap: 2, capital: 2 }, effects: { org: { conflicts: -30, cohesion: 4 }, party: { support: 2 } } },
  { id: 'disciplina', category: 'partito', requires: sit => sit.party && (sit.game.party.affiliation === 'founder' || sit.game.party.rank >= 3), requiresLabel: 'Serve un posto in direzione nazionale o la guida del partito.', label: 'Richiama il partito all’unità', detail: 'Linea comune e regole per tutti: più coesione, qualche malumore.', cost: { ap: 1, capital: 3 }, effects: { org: { cohesion: 8, conflicts: -15 }, relations: { rival: -4 } } },
  { id: 'aula', category: 'parlamento', requires: 'seat', label: 'Lavoro in commissione e in Aula', detail: 'Presenza, dossier e relazioni dentro il gruppo.', cost: { ap: 2 }, effects: { stats: { experience: 1.6, influence: 0.8 }, group: { support: 3 } } },
  { id: 'interrogazione', category: 'parlamento', requires: 'seat', label: 'Interrogazione sul tuo territorio', detail: 'Porti in Aula il problema più grave della tua regione: il governo deve rispondere, i cittadini se ne accorgono.', cost: { ap: 1, capital: 1 }, effects: { stats: { experience: 0.8, notoriety: 0.6 }, government: { stability: -1 } }, society: { homeTrust: 1.5 }, media: { outlet: 'stampa-locale', tone: 1 } },
  { id: 'diplomazia', category: 'parlamento', requires: 'seat', target: 'group', label: 'Diplomazia con un gruppo', detail: 'Migliora il rapporto con un gruppo: pesa su trattative e votazioni.', cost: { ap: 1, capital: 2 }, effects: { groups: { target: 5 }, stats: { influence: 0.4 } } },
  { id: 'incontro', category: 'relazioni', target: 'character', label: 'Incontro riservato', detail: 'Un caffè lontano dai riflettori.', cost: { ap: 1, funds: 120 }, effects: { relations: { target: 6 } }, risk: { chance: 0.1, label: 'L’incontro finisce sui giornali', effects: { stats: { reputation: -1 }, relations: { target: -2 } } } },
  { id: 'incontro-parlamentare', category: 'relazioni', target: 'contact', label: 'Incontra un parlamentare', detail: 'Persone reali del Parlamento: il rapporto (simulato) pesa su firme, emendamenti e voti.', cost: { ap: 1, capital: 1 }, effects: { contacts: { target: 8 }, stats: { influence: 0.3 } }, risk: { chance: 0.1, label: 'L’incontro resta formale', effects: { contacts: { target: -3 } } } },
  { id: 'mediazione', category: 'relazioni', target: 'character', label: 'Mediazione politica', detail: 'Chiude un contrasto con un accordo esplicito.', cost: { ap: 2, capital: 3 }, effects: { relations: { target: 11 }, stats: { influence: 1 } } },
  { id: 'raccolta', category: 'risorse', label: 'Raccolta fondi', detail: 'Cene e contributi tracciati: risorse per le prossime settimane.', cost: { ap: 1 }, effects: { funds: 1200 }, risk: { chance: 0.15, label: 'Polemica sui finanziatori', effects: { stats: { reputation: -1.5 } } } },
  { id: 'crowdfunding', category: 'risorse', label: 'Raccolta fondi online', detail: 'Piccole donazioni dai sostenitori: più sei popolare, più raccogli; se nessuno risponde, la notizia gira.', cost: { ap: 1, funds: 80 }, effects: { fundsFrom: { stat: 'popularity', factor: 22, min: 150 } }, risk: { chance: 0.12, label: 'Pochi donatori: la raccolta diventa un caso', effects: { stats: { notoriety: 0.5, reputation: -1 } } } },
  { id: 'volontariato', category: 'territorio', weekly: 1, label: 'Giornata di volontariato', detail: 'Un turno al banco alimentare o con la protezione civile, senza telecamere: la comunità se ne ricorda.', cost: { ap: 1 }, effects: { stats: { popularity: 0.8, reputation: 0.8 }, relations: { civic: 4 } }, society: { homeTrust: 1 }, risk: { chance: 0.12, label: 'Qualcuno parla di passerella', effects: { stats: { reputation: -1 } } } },
  { id: 'diretta-domande', category: 'media', requires: sit => (sit.stats?.notoriety ?? 0) >= 10, requiresLabel: 'Serve un po’ di notorietà (almeno 10).', label: 'Diretta con le domande dei cittadini', detail: 'Un’ora in diretta, domande non filtrate: se rispondi nel merito guadagni credibilità, un passo falso resta online.', cost: { ap: 1 }, effects: { stats: { notoriety: 1, popularity: 0.6, experience: 0.4 } }, risk: { chance: 0.2, label: 'Una risposta sbagliata gira sui social', effects: { stats: { reputation: -1.5, notoriety: 0.5 } } }, media: { outlet: 'stampa-locale', tone: 1 } },
  // 25/11/2026: the fourth new activity — a visit to a workplace in trouble: the workers and the management, separately; open to everybody, it builds relations with unions and firms, but going only for the cameras is noticed
  { id: 'visita-azienda', category: 'territorio', weekly: 1, label: 'Visita a un’azienda in difficoltà', detail: 'Mezza giornata in un’azienda del territorio che rischia tagli: parli con la proprietà e con i lavoratori, separatamente, e capisci che cosa chiedono alle istituzioni.', cost: { ap: 1 }, effects: { stats: { experience: 0.8, popularity: 0.5 }, relations: { unions: 3, business: 2 } }, risk: { chance: 0.15, label: 'Il sindacato ti accusa di aver ascoltato solo la proprietà', effects: { stats: { reputation: -1 }, relations: { unions: -2 } } } },
  { id: 'studio-bilancio', category: 'risorse', requires: sit => Boolean(sit.role?.local || sit.role?.regional || sit.role?.provincial || sit.seat), requiresLabel: 'Serve un seggio o un incarico in un ente: il bilancio si studia dove lo si vota.', label: 'Studio del bilancio con gli uffici', detail: 'Due giorni sui conti con i tecnici: sai dove sono le risorse e dove i rischi, e arrivi preparato ai voti sul bilancio.', cost: { ap: 2 }, effects: { stats: { experience: 2, influence: 0.6 }, capital: 1 } },
  { id: 'dossier', category: 'risorse', label: 'Studio dei dossier', detail: 'Esperienza e un po’ di capitale politico.', cost: { ap: 1 }, effects: { stats: { experience: 1.4 }, capital: 1 } },
  { id: 'preparazione', category: 'elezioni', label: 'Prepara la candidatura', detail: 'Programma, sondaggi interni e contatti: aumenta la preparazione elettorale.', cost: { ap: 2, funds: 400 }, effects: { prep: 10, party: { support: 1 } } },
  { id: 'squadra', category: 'elezioni', label: 'Costruisci la squadra elettorale', detail: 'Volontari e coordinatori pronti per la campagna.', cost: { ap: 2, funds: 700 }, effects: { prep: 8, relations: { civic: 3 } } },
  // Political activities tied to a role, a party, a place or a moment of the calendar. Each asks for something (a role, an open window, a government, a controversy), costs days and money
  // or capital, may go wrong, and leaves something that stays: a stat, a reputation, a sector of influence, a relation, the attention of a region or a consequence that arrives weeks
  // later. `weekly` caps how many times it can be done in one week: nothing here can be repeated for the same reward.
  { id: 'tour-regione', category: 'territorio', target: 'region-away', weekly: 1, requires: sit => sit.party || sit.seat || sit.role.regional || sit.role.europarl, requiresLabel: 'Serve un partito o un mandato che ti porti fuori dal tuo territorio.', label: 'Tour in un’altra regione', detail: 'Tre giorni tra sezioni, mercati e amministratori in una regione che non è la tua: ti conoscono di più e il partito guadagna terreno, ma lontano da casa le parole pesano.', cost: { ap: 3, funds: 900, capital: 1 }, effects: { stats: { notoriety: 1.6, popularity: 0.6, consensus: 0.3 }, standing: { territorial: 0.6 }, world: 0.12 }, society: { regionTrust: 1.8 }, media: { outlet: 'stampa-locale', tone: 1 }, risk: { chance: 0.16, label: 'Una frase sul territorio fa discutere la stampa locale', effects: { stats: { reputation: -0.8, popularity: -0.6 } } }, later: { weeks: 6, hint: 'I referenti locali potrebbero chiederti di tornare', label: 'La visita nella regione', outcomes: [{ chance: 0.55, label: 'I referenti locali ti chiedono di tornare: la visita ha lasciato un legame', effects: { stats: { reputation: 0.6 }, relations: { civic: 2 } } }, { chance: 0.45, label: 'Nessun seguito: la visita è già dimenticata', effects: {} }] } },
  { id: 'comizio-piazza', category: 'territorio', weekly: 1, scene: 'comizio', button: 'Scendi in piazza', quickButton: 'Simula il comizio', requires: sit => !sit.president, requiresLabel: 'Non da Presidente della Repubblica: il comizio è un’attività di parte.', label: 'Comizio in piazza', detail: 'Palco, volontari e bandiere nel tuo territorio: scendi in piazza, sali sul palco e parla ai sostenitori in due momenti scelti tra promesse, problemi del territorio e attualità. Può arrivare una contestazione, se il territorio è in malcontento o hai promesso senza mantenere.', cost: { ap: 2, funds: 600 }, effects: { stats: { notoriety: 0.4, consensus: 0.1 }, prep: 3.5, org: { militants: 1 } }, society: { homeTrust: 0.5 }, media: { outlet: 'stampa-locale', tone: 1 } },
  { id: 'incontro-amministratori', category: 'relazioni', weekly: 1, requires: sit => sit.seat || sit.role.regional || sit.role.europarl, requiresLabel: 'Serve un seggio o un incarico regionale o europeo: parli per un territorio.', label: 'Incontro con gli amministratori del territorio', detail: 'Sindaci e assessori della tua regione ti portano problemi concreti: una rete che torna utile quando serve un voto, un finanziamento o un appoggio.', cost: { ap: 1, funds: 120 }, effects: { stats: { reputation: 0.6, influence: 0.5 }, relations: { civic: 3 }, standing: { institutional: 0.4 } }, risk: { chance: 0.1, label: 'Un sindaco chiede un impegno che non puoi mantenere', effects: { stats: { reputation: -0.5 }, relations: { civic: -2 } } }, later: { weeks: 8, hint: 'Le richieste dei sindaci potrebbero trovare un finanziamento', label: 'I problemi portati dagli amministratori', outcomes: [{ chance: 0.5, label: 'Un finanziamento per il territorio passa anche grazie a te', effects: { stats: { popularity: 1.5, reputation: 1 } } }, { chance: 0.5, label: 'Le richieste restano in sospeso', effects: { stats: { reputation: -0.3 } } }] } },
  { id: 'selezione-candidati', category: 'partito', target: 'current', weekly: 1, requires: sit => sit.secretary && sit.game.elections.some(item => item.status === 'open'), requiresLabel: 'Serve la guida del partito e una candidatura aperta.', label: 'Colloqui con i possibili candidati', detail: 'Incontri le aree del partito una per una per le liste che si chiudono: l’area ascoltata si sente riconosciuta, le altre prendono nota.', cost: { ap: 2, capital: 1 }, effects: { relations: { target: 4, otherCurrents: -1 }, org: { cohesion: 1.5 }, prep: 3, stats: { influence: 0.5 }, standing: { internal: 0.6 } }, risk: { chance: 0.15, label: 'Un’area esclusa fa trapelare i veti ai giornali', effects: { org: { conflicts: 8 }, party: { support: -2 } } }, later: { weeks: 6, hint: 'La chiusura delle liste dirà se le aree si sentono riconosciute', label: 'La chiusura delle liste', outcomes: [{ chance: 0.55, label: 'Le liste si chiudono senza strappi', effects: { org: { cohesion: 3 }, party: { support: 2 } } }, { chance: 0.45, label: 'Qualche escluso va a lamentarsi con la stampa', effects: { org: { conflicts: 6 }, stats: { reputation: -0.8 } } }] } },
  { id: 'vertice-maggioranza', category: 'parlamento', weekly: 1, requires: sit => sit.governing && sit.inMajority && (sit.role.groupLeader || sit.minister || sit.premier || sit.secretary || sit.direzione), requiresLabel: 'Serve un governo in carica, un posto in maggioranza e un ruolo di peso (capogruppo, governo, direzione o guida del partito).', label: 'Vertice di maggioranza', detail: 'Un giro di tavoli con i capigruppo degli alleati prima dei voti: se ne esce con un patto o con un conto da pagare.', cost: { ap: 1, capital: 1 }, effects: { groups: { coalition: 3 }, government: { stability: 2 }, stats: { influence: 0.6 }, standing: { institutional: 0.4 } }, risk: { chance: 0.15, label: 'Un alleato alza il prezzo e la trattativa si sa', effects: { groups: { coalition: -2 }, relations: { leadership: -1 } } }, later: { weeks: 6, label: 'Il conto del vertice', chance: 0.35, hint: 'Gli alleati potrebbero chiedere qualcosa in cambio', effects: { party: { support: -2 }, relations: { leadership: -1 } } } },
  { id: 'question-time', category: 'parlamento', weekly: 1, requires: sit => sit.seat && sit.governing && !sit.inMajority, requiresLabel: 'Serve un seggio all’opposizione di un governo in carica.', label: 'Question time al governo', detail: 'Domanda diretta al ministro in Aula: se il governo balbetta ne parlano i telegiornali, se risponde bene ti sei esposto per nulla.', cost: { ap: 1, capital: 1 }, effects: { stats: { notoriety: 1, reputation: 0.6, experience: 0.8 }, group: { support: 1.5 }, government: { stability: -1 }, world: 0.1 }, media: { outlet: 'tv-nazionale', tone: 1 }, risk: { chance: 0.2, label: 'Il ministro risponde bene e la tua domanda si ritorce contro di te', effects: { stats: { reputation: -1.2, notoriety: 0.4 } } } },
  { id: 'audizione-commissione', category: 'parlamento', scene: 'attivita', sceneKey: 'commissione', button: 'Partecipa', quickButton: 'Simula', weekly: 1, requires: 'seat', label: 'Chiedi un’audizione in commissione', detail: 'Porti esperti e categorie in commissione su un dossier che ti sta a cuore: lento, ma il testo finale se ne ricorda.', cost: { ap: 2, capital: 1 }, effects: { stats: { experience: 1.2, reputation: 0.8 }, group: { support: 1 }, standing: { institutional: 0.6 }, sector: { istituzioni: 0.8 } }, risk: { chance: 0.1, label: 'L’audizione si perde in un’aula semivuota', effects: { stats: { reputation: -0.4 } } }, later: { weeks: 8, hint: 'Le tue osservazioni potrebbero entrare nel testo in commissione', label: 'L’audizione in commissione', outcomes: [{ chance: 0.5, label: 'Le tue osservazioni entrano nel testo del relatore', effects: { stats: { influence: 1.5, reputation: 1 }, group: { support: 2 } } }, { chance: 0.5, label: 'L’audizione resta agli atti, senza seguito', effects: {} }] } },
  { id: 'replica-polemica', category: 'media', weekly: 1, requires: sit => (sit.memory?.bad ?? 0) >= 1 || sit.pollTrend < 0 || sit.pollDelta < 0, requiresLabel: 'Serve una polemica da chiudere: una cattiva memoria politica aperta o sondaggi del partito in calo.', label: 'Replica a una polemica', detail: 'Rispondi punto per punto a chi ti attacca, con documenti e un tono fermo: se funziona la polemica si spegne, altrimenti la rilanci.', cost: { ap: 1, capital: 1 }, effects: { stats: { reputation: 1.4, notoriety: 0.5 }, standing: { media: 0.5 } }, media: { outlet: 'quotidiani', tone: 'reputation' }, risk: { chance: 0.25, label: 'La replica rilancia la polemica: i titoli sono contro di te', effects: { stats: { reputation: -2, popularity: -0.8 }, standing: { media: -0.8 } } }, later: { weeks: 3, hint: 'La polemica potrebbe spegnersi o essere ripresa', label: 'La polemica dopo la replica', outcomes: [{ chance: 0.55, label: 'La polemica si spegne: i giornali passano ad altro', effects: { stats: { reputation: 1 } } }, { chance: 0.45, label: 'Qualcuno la riprende a distanza', effects: { stats: { reputation: -0.8 } } }] } },
  { id: 'corso-politiche', category: 'risorse', weekly: 1, label: 'Corso di politiche pubbliche', detail: 'Due giorni con docenti e funzionari su un settore: competenze vere, che si vedono quando si discute di leggi e bilanci.', cost: { ap: 2, funds: 350 }, effects: { stats: { experience: 2, reputation: 0.4 }, sector: { istituzioni: 1.2 }, standing: { institutional: 0.4 } } },
  // The activities of the Prime Minister: each one asks for the Government in office led by the player, costs days and capital or money, can be done once a week and leaves something that stays.
  { id: 'consiglio-ministri', category: 'parlamento', scene: 'attivita', sceneKey: 'consiglio', button: 'Partecipa', quickButton: 'Simula', weekly: 1, requires: sit => sit.premier, requiresLabel: 'Serve un governo in carica guidato da te: solo il Presidente del Consiglio può farlo.', label: 'Consiglio dei ministri', detail: 'Ordine del giorno, decreti e nomine: tieni insieme i ministri e la maggioranza, oppure paghi il prezzo di una riunione finita male.', cost: { ap: 1, capital: 1 }, effects: { government: { stability: 3 }, groups: { coalition: 2 }, stats: { influence: 0.5 }, standing: { institutional: 0.5 }, permanent: { consigliDeiMinistri: 1 } }, risk: { chance: 0.12, label: 'Due ministri si scontrano e la lite finisce sui giornali', effects: { government: { stability: -3 }, stats: { reputation: -0.5 }, relations: { media: -2 } } } },
  { id: 'cabina-regia-opere', category: 'territorio', weekly: 1, requires: sit => sit.premier, requiresLabel: 'Serve un governo in carica guidato da te: solo il Presidente del Consiglio può farlo.', label: 'Cabina di regia sulle opere pubbliche', detail: 'Ospedali, ferrovie, scuole e trasporti: fai il punto con ministri e tecnici su tempi, costi e ritardi. Le opere seguite accelerano, ma gli annunci vengono ricordati.', cost: { ap: 2, capital: 1 }, effects: { stats: { reputation: 0.8 }, standing: { institutional: 0.6 }, sector: { territorio: 0.6 }, relations: { business: 2, civic: 2 }, permanent: { cabinaDiRegia: 1 } }, risk: { chance: 0.15, label: 'Un cantiere annunciato slitta e l’opposizione lo ricorda', effects: { stats: { popularity: -0.8 } } }, later: { weeks: 8, chance: 0.5, label: 'La cabina di regia dà i suoi risultati', hint: 'Le opere seguite possono arrivare a consegna prima del previsto', effects: { stats: { reputation: 1.2, popularity: 0.8 } } } },
  { id: 'tavolo-parti-sociali', category: 'relazioni', weekly: 1, requires: sit => sit.premier, requiresLabel: 'Serve un governo in carica guidato da te: solo il Presidente del Consiglio può farlo.', label: 'Tavolo con le parti sociali', detail: 'Sindacati e imprese a Palazzo Chigi: un accordo dà fiducia e tempo al governo, un tavolo che salta apre un fronte.', cost: { ap: 2, capital: 1 }, effects: { relations: { business: 4, civic: 3, unions: 3 }, stats: { consensus: 0.5 }, standing: { institutional: 0.4 }, permanent: { tavoliSociali: 1 } }, risk: { chance: 0.15, label: 'Il tavolo si chiude senza accordo', effects: { relations: { unions: -4 }, stats: { popularity: -0.6 } } } },
  { id: 'conferenza-stampa-governo', category: 'media', weekly: 1, requires: sit => sit.premier, requiresLabel: 'Serve un governo in carica guidato da te: solo il Presidente del Consiglio può farlo.', label: 'Conferenza stampa del governo', detail: 'Presenti i provvedimenti della settimana davanti alle telecamere: più notorietà e più attenzione, anche per le risposte che non ti riescono.', cost: { ap: 1, funds: 100 }, effects: { stats: { popularity: 0.9, notoriety: 0.6 }, relations: { media: 2 } }, risk: { chance: 0.14, label: 'Una risposta in conferenza stampa fa discutere', effects: { stats: { reputation: -0.8 }, relations: { media: -2 } } } },
  { id: 'verifica-programma', category: 'parlamento', weekly: 1, requires: sit => sit.premier, requiresLabel: 'Serve un governo in carica guidato da te: solo il Presidente del Consiglio può farlo.', label: 'Verifica del programma di governo', detail: 'Riprendi l’accordo di governo punto per punto con i capigruppo: rassicura gli alleati sugli impegni, ma può riaprire richieste che aspettavano.', cost: { ap: 1 }, effects: { groups: { coalition: 1 }, government: { stability: 1.5 }, standing: { institutional: 0.4 }, party: { support: 1 } }, later: { weeks: 6, chance: 0.3, label: 'Gli alleati tornano sui punti non rispettati', hint: 'Gli alleati potrebbero ripresentare il conto degli impegni', effects: { groups: { coalition: -2 }, government: { stability: -1 } } } },
  // The activities of the Member of the European Parliament.
  { id: 'relazione-commissione-ue', category: 'parlamento', weekly: 1, requires: sit => sit.role.europarl, requiresLabel: 'Serve un mandato nel Parlamento europeo.', label: 'Relazione in commissione europea', detail: 'Lavori a un testo in commissione con relatori ombra di altri gruppi: se regge arriva in plenaria, se no te lo riscrivono.', cost: { ap: 2, capital: 1 }, effects: { stats: { influence: 1, reputation: 0.8 }, standing: { institutional: 0.8 }, sector: { istituzioni: 0.5 }, permanent: { relazioniUE: 1 } }, risk: { chance: 0.15, label: 'Il tuo testo viene riscritto dal relatore ombra', effects: { stats: { influence: -0.8 } } }, later: { weeks: 10, chance: 0.5, label: 'La relazione arriva in plenaria', hint: 'Il testo potrebbe arrivare al voto della plenaria', effects: { stats: { reputation: 1.5, notoriety: 1 } } } },
  { id: 'intergruppo-europeo', category: 'relazioni', weekly: 1, requires: sit => sit.role.europarl, requiresLabel: 'Serve un mandato nel Parlamento europeo.', label: 'Intergruppo europeo', detail: 'Eurodeputati di più gruppi e Paesi sullo stesso tema: una rete che serve quando i voti si decidono in corridoio.', cost: { ap: 1, capital: 1 }, effects: { stats: { influence: 0.6 }, standing: { institutional: 0.5 }, groups: { coalition: 1 }, permanent: { intergruppi: 1 } }, risk: { chance: 0.1, label: 'Un collega usa la tua idea come bandiera propria', effects: { stats: { notoriety: -0.5 } } } },
  { id: 'bando-europeo-territorio', category: 'territorio', weekly: 1, requires: sit => sit.role.europarl, requiresLabel: 'Serve un mandato nel Parlamento europeo.', label: 'Bando europeo per il territorio', detail: 'Aiuti un ente del tuo territorio a preparare una candidatura ai fondi europei: i tempi sono lunghi e la valutazione tecnica non è sotto il tuo controllo.', cost: { ap: 2, funds: 200 }, effects: { relations: { civic: 4, business: 3 }, stats: { popularity: 0.8, reputation: 0.6 }, permanent: { bandiUE: 1 } }, risk: { chance: 0.2, label: 'La candidatura non supera la valutazione tecnica', effects: { stats: { reputation: -0.8 } } }, later: { weeks: 12, chance: 0.45, label: 'Il bando viene finanziato', hint: 'La candidatura potrebbe essere finanziata a mesi di distanza', effects: { stats: { popularity: 1.5, reputation: 1 }, relations: { civic: 3 } } } },
  { id: 'delegazione-bruxelles', category: 'relazioni', weekly: 1, requires: sit => sit.role.europarl, requiresLabel: 'Serve un mandato nel Parlamento europeo.', label: 'Delegazione del territorio a Bruxelles', detail: 'Amministratori e associazioni del tuo territorio in visita al Parlamento europeo: ti fanno da vetrina in patria.', cost: { ap: 1, funds: 150 }, effects: { relations: { civic: 3, media: 1 }, stats: { notoriety: 0.6, popularity: 0.4 } }, risk: { chance: 0.08, label: 'La visita viene letta come una gita a spese pubbliche', effects: { stats: { reputation: -0.6 } } } },
  // Activities of the offices that had none of their own (the council, the municipal executive, the Region, the Province, the ministry, the group): each one belongs to a role (see ACTIVITY_META) and appears only to who holds it.
  { id: 'commissione-consiliare', category: 'parlamento', label: 'Lavoro nelle commissioni consiliari', detail: 'Studi gli atti e segui le audizioni delle commissioni del consiglio: competenza e peso dentro l’assemblea.', cost: { ap: 1 }, effects: { stats: { experience: 1, reputation: 0.6 }, relations: { civic: 1 } } },
  { id: 'mozione-consiliare', category: 'parlamento', label: 'Interrogazione o mozione in consiglio', detail: 'Porti in aula un problema del territorio con un atto formale: visibilità e un impegno scritto.', cost: { ap: 1 }, effects: { stats: { notoriety: 0.8, reputation: 0.6, experience: 0.6 }, relations: { civic: 1.5 } }, risk: { chance: 0.08, label: 'La maggioranza ti accusa di strumentalizzare', effects: { stats: { reputation: -0.8 } } } },
  { id: 'controllo-servizi-comunali', category: 'territorio', label: 'Controllo dei servizi comunali', detail: 'Verifichi rifiuti, trasporti locali, scuole e uffici: porti i problemi veri davanti agli uffici.', cost: { ap: 1 }, effects: { stats: { reputation: 0.8, popularity: 0.8 }, relations: { civic: 2 } } },
  { id: 'incontro-quartieri', category: 'territorio', label: 'Incontro con i quartieri', detail: 'Assemblea con i comitati di quartiere: raccogli richieste concrete e ti fai conoscere.', cost: { ap: 1, funds: 80 }, effects: { stats: { popularity: 1.2, consensus: 0.4 }, relations: { civic: 2.5 } } },
  { id: 'consultazione-popolazione', category: 'territorio', label: 'Consultazione della popolazione', detail: 'Assemblee pubbliche e questionari sulle scelte del Comune: più fiducia, ma le promesse restano.', cost: { ap: 2, funds: 150 }, effects: { stats: { popularity: 1.8, consensus: 0.8, reputation: 0.6 }, relations: { civic: 3.5 } }, risk: { chance: 0.1, label: 'Emergono richieste che non puoi soddisfare', effects: { stats: { popularity: -0.8 } } } },
  { id: 'seduta-consiglio-provinciale', category: 'parlamento', label: 'Consiglio provinciale', detail: 'Interventi e voti su strade, scuole superiori e programmazione della Provincia.', cost: { ap: 1 }, effects: { stats: { experience: 1, reputation: 0.6, influence: 0.4 } } },
  { id: 'seduta-consiglio-regionale', category: 'parlamento', label: 'Consiglio e commissioni regionali', detail: 'Sanità, trasporti e investimenti: seguire le commissioni regionali dà competenza e peso.', cost: { ap: 1 }, effects: { stats: { experience: 1.2, influence: 0.6, reputation: 0.4 } } },
  { id: 'riunione-gruppo', category: 'parlamento', label: 'Riunione del gruppo parlamentare', detail: 'Si decide la linea del gruppo su voti ed emendamenti: pesi e ruoli si giocano qui.', cost: { ap: 1 }, effects: { stats: { influence: 0.8, experience: 0.6 }, group: { support: 2 } } },
  { id: 'gestione-ministero', category: 'parlamento', label: 'Gestione del ministero', detail: 'Riunioni con il gabinetto e con i direttori generali: i dossier del ministero avanzano.', cost: { ap: 2 }, effects: { stats: { influence: 1, reputation: 0.8, experience: 1.4 } } },
  { id: 'incontro-dirigenti', category: 'relazioni', label: 'Incontro con dirigenti e tecnici', detail: 'Uffici, enti vigilati e tecnici: attuare le politiche richiede di sapere dove si inceppano.', cost: { ap: 1 }, effects: { stats: { reputation: 0.8, experience: 1 }, relations: { business: 1.5 } } },
  { id: 'plenaria-europea', category: 'parlamento', label: 'Sessione plenaria', detail: 'Voti, interventi e rapporti con i gruppi e le delegazioni degli altri Paesi.', cost: { ap: 2 }, effects: { stats: { experience: 1.4, influence: 0.8, notoriety: 0.4 } } },
  { id: 'organizza-impegni', category: 'risorse', label: 'Organizzazione degli impegni', detail: 'Rimetti in ordine agenda, collaboratori e priorità: la settimana rende di più.', cost: { ap: 1 }, effects: { prep: 2, stats: { experience: 0.4 } }, weekly: 1 },
  // The activities of the alternative scenarios (the regime is the setting of the career): each belongs to a form of State and is NOT in the catalogue of the classic modes. `effects.regime` moves the meters of the regime.
  { id: 'udienza-sovrano', category: 'relazioni', label: 'Udienza dal Sovrano', detail: 'Sei ricevuto a Corte: porti un dossier, ascolti il Sovrano e ti giochi la fiducia dei consiglieri della Corona.', cost: { ap: 1, capital: 1 }, effects: { stats: { influence: 1, reputation: 0.4 }, regime: { legitimacy: 1 } }, risk: { chance: 0.12, label: 'Un consigliere di corte ti fa sembrare un intrigante', effects: { stats: { reputation: -0.8 }, regime: { stability: -1 } } } },
  { id: 'cerimonia-di-corte', category: 'media', label: 'Cerimonia di corte', detail: 'Una cerimonia pubblica con la famiglia reale: la Corona si mostra e tu con lei, tra decoro e distanza dai cittadini.', cost: { ap: 1 }, effects: { stats: { notoriety: 1.2, popularity: 0.3 }, regime: { legitimacy: 1.2, dissent: 0.4 } } },
  { id: 'consiglio-della-corona', category: 'parlamento', label: 'Consiglio della Corona', detail: 'Il Sovrano riunisce i consiglieri: nomine, decreti e successione si decidono qui, e conta chi parla per primo.', cost: { ap: 2, capital: 1 }, effects: { stats: { influence: 1.4, experience: 1 }, regime: { stability: 1.5, loyalty: 1 } } },
  { id: 'rapporto-apparato', category: 'relazioni', label: 'Rapporto con l’apparato', detail: 'Incontri riservati con i vertici di forze armate, polizia e amministrazione: la fedeltà si coltiva, o si compra.', cost: { ap: 1, capital: 1 }, effects: { stats: { influence: 1.2 }, regime: { loyalty: 2, resentment: 0.5 } }, risk: { chance: 0.15, label: 'Un ufficiale racconta troppo e la voce corre', effects: { regime: { loyalty: -1.5 }, stats: { reputation: -0.6 } } } },
  { id: 'comizio-di-regime', category: 'media', label: 'Adunata o comizio del regime', detail: 'Una piazza organizzata, parole d’ordine e bandiere: il consenso si mette in scena e il silenzio degli altri pesa.', cost: { ap: 1 }, effects: { stats: { popularity: 0.6, notoriety: 1 }, regime: { legitimacy: 1.5, dissent: 0.6, repression: 0.4 } } },
  { id: 'tavolo-opposizione-tollerata', category: 'relazioni', label: 'Contatto con l’opposizione tollerata', detail: 'Un incontro discreto con chi il regime tollera: ascoltare allenta la tensione, ma qualcuno ti accuserà di debolezza.', cost: { ap: 1, capital: 1 }, effects: { stats: { reputation: 0.6, influence: 0.6 }, regime: { dissent: -1.5, opposition: -0.6, loyalty: -0.4 } } },
  { id: 'sondaggio-clima', category: 'media', label: 'Rapporto riservato sul clima del Paese', detail: 'Gli uffici ti portano il polso vero del Paese, non quello dei giornali: sai dove cresce il dissenso e dove regge la lealtà.', cost: { ap: 1 }, effects: { stats: { experience: 1.2, influence: 0.5 }, regime: { resentment: -0.8 } } },
  { id: 'contatto-ufficiali', category: 'relazioni', label: 'Sondaggio tra gli ufficiali', detail: 'In una repubblica sotto pressione sondi i comandi: chi è fedele alle istituzioni, chi aspetta, chi trama.', cost: { ap: 1, capital: 1 }, effects: { stats: { influence: 1, experience: 0.8 }, regime: { loyalty: 1, opposition: -0.4 } }, risk: { chance: 0.18, label: 'Il contatto trapela e viene letto come un’ingerenza', effects: { stats: { reputation: -1 }, regime: { stability: -1.5 } } } },
  { id: 'garanti-costituzione', category: 'relazioni', label: 'Incontro con i garanti della Costituzione', detail: 'Giuristi, magistrati e istituzioni di garanzia: la legalità è il tuo scudo quando la piazza e i comandi spingono.', cost: { ap: 1, capital: 1 }, effects: { stats: { reputation: 1, influence: 0.8 }, regime: { legitimacy: 1.5, stability: 0.8 } } },
  { id: 'appello-alla-piazza', category: 'media', label: 'Appello alla piazza e al Paese', detail: 'Parli ai cittadini sopra le teste dei palazzi: la piazza risponde, ma la tensione sale per tutti.', cost: { ap: 1 }, effects: { stats: { popularity: 1, notoriety: 1.2 }, regime: { dissent: 0.8, legitimacy: 0.6, stability: -0.6 } } },
  // ---- Master Upgrade (December 2026): twelve activities that belong to a real office, each with its own cost, effect, risk and delayed consequence ----
  { id: 'incontro-gruppi-consiliari', category: 'relazioni', local: true, requires: sit => Boolean(sit.office?.comune || sit.office?.provincia || sit.office?.regione), requiresLabel: 'Serve un mandato in un Comune, una Provincia o una Regione.', label: 'Incontro con i gruppi consiliari', detail: 'Ascolti i capigruppo di maggioranza e opposizione prima delle sedute: l’esecutivo locale regge meglio, la pressione cala.', cost: { ap: 1 }, effects: { stats: { influence: 0.5 }, local: { stability: 1.5, pressure: -1 } }, risk: { chance: 0.15, label: 'Un capogruppo esce dall’incontro scontento', effects: { local: { stability: -1 } } } },
  { id: 'verifica-obiettivi-amministrativi', category: 'territorio', local: true, weekly: 1, requires: sit => (sit.role.head || sit.role.assessor) && Boolean(sit.office?.comune || sit.office?.provincia || sit.office?.regione), requiresLabel: 'Serve la guida di un ente o una delega.', label: 'Verifica degli obiettivi amministrativi', detail: 'Con gli uffici controlli a che punto sono gli obiettivi del mandato: il servizio più debole migliora e, se emergono ritardi, i cantieri vengono sollecitati.', cost: { ap: 1 }, effects: { stats: { reputation: 0.5 }, local: { service: 1 } }, later: { weeks: 4, chance: 0.5, hint: 'Gli uffici consegneranno la relazione sui ritardi', label: 'La relazione degli uffici individua un cantiere da sbloccare', effects: { local: { workUnblock: true }, stats: { reputation: 0.3 } } } },
  { id: 'incontro-rappresentanti-economici', category: 'relazioni', requires: sit => Boolean(sit.office?.comune || sit.office?.provincia || sit.office?.regione) || (sit.governing && (sit.premier || sit.minister)), requiresLabel: 'Serve la guida di un ente, una delega o un incarico di governo.', label: 'Incontro con i rappresentanti economici', detail: 'Imprese, sindacati e professioni espongono le loro priorità: rapporti più solidi con chi produce, ma il favore di una categoria si nota.', cost: { ap: 1, funds: 100 }, effects: { stats: { reputation: 0.3 }, relations: { business: 4, civic: 1 } }, risk: { chance: 0.18, label: 'Una categoria rivale ti accusa di favoritismo', effects: { stats: { reputation: -1.2 }, relations: { civic: -1.5 } } } },
  { id: 'riunione-direttivo', category: 'partito', requires: sit => sit.party && (sit.founder || sit.game.party.rank >= 2), requiresLabel: 'Serve un ruolo da dirigente o la guida del partito.', label: 'Riunione del direttivo', detail: 'Il gruppo dirigente decide la linea della settimana: coesione e disciplina salgono, ma una nomina contesa può spaccarlo.', cost: { ap: 1 }, effects: { org: { cohesion: 2, discipline: 3 }, party: { support: 1 } }, risk: { chance: 0.15, label: 'Il direttivo si spacca su una nomina', effects: { org: { cohesion: -2, conflicts: 6 } } } },
  { id: 'assegnazione-responsabilita', category: 'partito', weekly: 1, requires: sit => sit.secretary, requiresLabel: 'Serve la guida del partito.', label: 'Assegnazione delle responsabilità', detail: 'Distribuisci i compiti tra i dirigenti (organizzazione, comunicazione, tesoreria, territorio): i nomi si scelgono in Persone e liste, qui li impegni davanti al partito.', cost: { ap: 1, capital: 1 }, effects: { org: { cohesion: 1.5 }, party: { support: 1.5 }, standing: { internal: 0.4 } }, later: { weeks: 6, chance: 0.45, hint: 'I responsabili avranno i primi risultati', label: 'I nuovi responsabili portano risultati: iscritti in crescita', effects: { org: { members: 1 }, party: { support: 1 } } } },
  { id: 'negoziazione-alleati', category: 'relazioni', requires: sit => sit.secretary || sit.premier, requiresLabel: 'Serve la guida del partito o del Governo.', label: 'Negoziazione con gli alleati', detail: 'Un tavolo riservato sui punti che dividono: chiudi qualche intesa e rafforzi la tua posizione, ma gli alleati possono alzare la posta.', cost: { ap: 1, capital: 2 }, effects: { stats: { influence: 0.8 }, standing: { institutional: 0.4 }, party: { support: 1 } }, risk: { chance: 0.2, label: 'Gli alleati alzano la posta e lo fanno sapere', effects: { stats: { influence: -0.6 }, party: { support: -1.5 } } }, later: { weeks: 3, chance: 0.35, hint: 'Gli alleati potrebbero ripresentarsi con nuove richieste', label: 'Gli alleati tornano con una richiesta aggiuntiva', effects: { stats: { influence: -0.4 } } } },
  { id: 'pianificazione-campagna', category: 'partito', weekly: 1, requires: sit => sit.party && (sit.founder || sit.game.party.rank >= 2) && sit.game.elections.some(item => ['upcoming', 'open'].includes(item.status)), requiresLabel: 'Serve un ruolo nel partito e una elezione in calendario.', label: 'Pianificazione della campagna', detail: 'Calendario, territori da presidiare e messaggi: la preparazione elettorale sale prima che la campagna cominci.', cost: { ap: 1, funds: 100 }, effects: { prep: 2, stats: { notoriety: 0.3 } } },
  { id: 'incontro-vertici-parlamentari', category: 'parlamento', requires: sit => sit.seat, requiresLabel: 'Serve un seggio in Parlamento.', label: 'Incontro con i vertici parlamentari', detail: 'Presidenti delle Camere e capigruppo ti ricevono: più peso nel calendario dei lavori, un favore da restituire.', cost: { ap: 1, capital: 1 }, effects: { stats: { influence: 0.9 }, standing: { institutional: 0.4 } }, later: { weeks: 4, chance: 0.3, hint: 'Qualcuno potrebbe chiederti di ricambiare', label: 'I vertici ti chiedono di ricambiare il favore', effects: { stats: { influence: -0.3 } } } },
  { id: 'consultazione-territoriale', category: 'territorio', requires: sit => sit.role.regional || (sit.party && (sit.founder || sit.game.party.rank >= 2)), requiresLabel: 'Serve un ruolo regionale o un incarico dirigente nel partito.', label: 'Consultazione territoriale', detail: 'Sezioni, amministratori e comitati di una provincia espongono i problemi del territorio: più popolarità, rete più unita, rapporto con i cittadini.', cost: { ap: 2, funds: 100 }, effects: { stats: { popularity: 0.8 }, org: { cohesion: 1 }, relations: { civic: 2 } } },
  { id: 'cabina-di-crisi', category: 'parlamento', weekly: 1, requires: sit => sit.governing && (sit.premier || sit.minister), requiresLabel: 'Serve un incarico di governo con il Governo in carica.', label: 'Cabina di crisi istituzionale', detail: 'Riunisci i ministri sul dossier più caldo: la maggioranza si stringe e l’autorevolezza cresce, a meno che il tavolo non faccia emergere le divisioni.', cost: { ap: 2, capital: 2 }, effects: { stats: { reputation: 0.6, influence: 0.6 }, government: { stability: 1.5 } }, risk: { chance: 0.25, label: 'Il tavolo mette a nudo le divisioni nella maggioranza', effects: { government: { stability: -2 }, stats: { reputation: -0.6 } } } },
  { id: 'consultazioni-istituzionali', category: 'relazioni', weekly: 1, requires: sit => sit.holds('presidente-repubblica'), requiresLabel: 'Serve la Presidenza della Repubblica.', label: 'Consultazioni informali sulle istituzioni', detail: 'Ricevi i presidenti delle Camere, i capi partito e i giuristi: la tua autorevolezza cresce quando tieni insieme le parti.', cost: { ap: 2 }, effects: { stats: { influence: 0.8, reputation: 0.6 }, standing: { institutional: 0.6 } }, later: { weeks: 4, chance: 0.3, hint: 'Qualche parte potrebbe leggere le consultazioni come un’ingerenza', label: 'Una forza politica ti accusa di ingerenza', effects: { stats: { reputation: -0.8 } } } },
  { id: 'stato-maggiore-emergenza', category: 'relazioni', requires: sit => Boolean(sit.regimeForm), requiresLabel: 'Serve una carriera in un regime autoritario o in una repubblica in crisi.', label: 'Piani di emergenza con lo stato maggiore', detail: 'Con i vertici militari definisci chi controlla che cosa se la situazione precipita: la fedeltà dell’apparato sale e l’opposizione esita, ma cresce il risentimento.', cost: { ap: 2, capital: 1 }, effects: { stats: { influence: 1 }, regime: { loyalty: 1.5, opposition: -0.8, resentment: 0.6 } }, risk: { chance: 0.2, label: 'Una fuga di notizie rivela i piani', effects: { regime: { stability: -1.5, dissent: 1 }, stats: { reputation: -0.8 } } } },
]

// ---------- who an activity is for ----------
// ONE classification of the roles and of what each office can do (the capabilities), used by the weekly activities, the agenda, the situation events and the staff. An activity names the capabilities it belongs to
// (`caps`: any one is enough; none = an activity of everybody). What is not for the player's offices is NOT in his catalogue at all; what is for them but blocked (a requirement, a week, funds) is shown with the reason.
// Capabilities: municipal, council, mayor, assessor, head (the head of a Comune/Province/Region), provincial, regional, parliament, group-leader, minister, premier, europarl, president, party, party-exec, party-regional, party-national, secretary.
export const ROLE_CAPABILITIES = Object.freeze({
  'consigliere-comunale': ['municipal', 'council'], 'capogruppo-consiliare': ['municipal', 'council', 'council-lead'], 'assessore-comunale': ['municipal', 'assessor'], sindaco: ['municipal', 'mayor', 'head'],
  'consigliere-provinciale': ['provincial', 'council'], 'assessore-provinciale': ['provincial', 'assessor'], 'presidente-provincia': ['provincial', 'head'],
  'consigliere-regionale': ['regional', 'council'], 'assessore-regionale': ['regional', 'assessor'], 'presidente-regione': ['regional', 'head'],
  deputato: ['parliament'], senatore: ['parliament'], capogruppo: ['parliament', 'group-leader'], eurodeputato: ['europarl'],
  sottosegretario: ['government'], ministro: ['government', 'minister'], vicepremier: ['government', 'minister', 'deputy-premier'], premier: ['government', 'minister', 'premier'],
  segretario: ['party', 'party-exec', 'party-regional', 'party-national', 'secretary'], 'presidente-repubblica': ['president']
});
// WHO AN EVENT IS FOR (the same classification as the activities, one place): events whose own condition (`when`) is not enough to keep them to the right office. The list is the capabilities
// of ROLE_CAPABILITIES, any-of; an event not named here is for whoever its own condition lets in (a seat, a council, a party role, a territory, a degree of fame). The agenda, the draws, the
// queued follow-ups and the invitations all ask `eventRelevant` (career-engine): a councillor does not get what belongs to the national Government, and the other way round.
const NATIONAL = ['parliament', 'government', 'minister', 'premier', 'europarl', 'party-national'];
const TERRITORIAL_HEADS = ['head', 'regional', 'provincial'];
export const EVENT_CAPS = Object.freeze({
  // national matters (the Government, the Houses, the budget, Europe)
  'crisi-energetica': [...NATIONAL, ...TERRITORIAL_HEADS], 'ondata-sbarchi': [...NATIONAL, ...TERRITORIAL_HEADS, 'mayor'], 'attacco-informatico': [...NATIONAL, ...TERRITORIAL_HEADS, 'mayor'],
  'vertice-maggioranza': NATIONAL, 'rimpasto-voci': NATIONAL, 'decreto-contestato': NATIONAL, 'governo-cala': NATIONAL, 'lettera-europa': [...NATIONAL, 'secretary'],
  'banca-territorio': [...NATIONAL, ...TERRITORIAL_HEADS, 'mayor', 'assessor'], 'costo-vita': [...NATIONAL, ...TERRITORIAL_HEADS, 'mayor', 'assessor', 'council', 'party'],
  'tensione-maggioranza': NATIONAL, 'franchi-tiratori': NATIONAL, 'tiratore-sospetto': NATIONAL,
  // the party: its organs belong to those who have a party role
  'donatore-partito': ['party-exec', 'secretary'], 'scuola-quadri': ['party-exec', 'secretary'], 'direzione-convocata': ['party-national', 'secretary'],
  'tavolo-coalizione': ['secretary'], 'responsabili-liste': ['secretary'], 'corteggiamento-poli': ['secretary'], 'fronda-parlamentari': ['secretary'], 'sfiducia-interna': ['secretary'],
  // the national media and the opportunities that suppose a national profile are decided by fame, not by office (their own condition): nothing to add
  // local matters: only those who answer for a territory
  'consiglio-turbolento': ['council'], 'ambulanti-protesta': ['municipal'], 'festa-patronale': ['municipal'], 'giunta-spaccata': ['mayor'], 'ordinanza-tar': ['mayor'],
  'delega-sotto-attacco': ['assessor'], 'delega-risultato': ['assessor'], 'bilancio-comunale': ['municipal'], 'inchiesta-appalti': ['mayor', 'regional', 'head'],
  'scontro-nomina-interna': ['party-exec', 'secretary'], 'ultimatum-alleato': ['secretary'], 'testo-fermo-in-commissione': ['parliament'], 'dossier-ministero-in-ritardo': ['minister', 'premier']
});
// Events of the free democratic competition (elections, polls, currents, the parliamentary game) that do not exist in the regimes that abolished it: not drawn there.
const NO_COMPETITION_EVENTS = ['monarchia-assoluta', 'dittatura', 'regime-autoritario', 'giunta-militare'];
const EVENT_NOT_IN_LIST = ['elezioni-alleanze', 'candidato-civico', 'civico-in-lista', 'sondaggio-riservato', 'concorrente-interno', 'appello-al-voto', 'volontari-bussano', 'responsabili-liste', 'correnti-liste', 'corteggiamento-poli', 'sotto-soglia', 'exploit-sondaggi', 'crollo-sondaggi', 'tessere-record', 'tessere-gonfiate', 'cena-corrente', 'question-time', 'pranzo-capogruppo', 'lobby-incontro', 'lobby-richiesta', 'petizione-aula', 'audizioni', 'emendamento-notturno', 'emendamento-sociale', 'commissione-inchiesta', 'ostruzionismo', 'fiducia-dissenso', 'franchi-tiratori', 'tensione-maggioranza', 'decreto', 'contromanovra', 'corteggiamento', 'fiducia-territorio', 'vertice-maggioranza', 'governo-cala', 'tiratore-sospetto', 'frattura-alleanza', 'patto-competenze'];
export const EVENT_NOT_IN_FORMS = Object.freeze(Object.fromEntries(EVENT_NOT_IN_LIST.map(id => [id, NO_COMPETITION_EVENTS])));
export const ROLE_LABELS = Object.freeze({
  'regime-monarchy': 'Una monarchia', 'regime-authoritarian': 'Un regime autoritario', 'regime-crisis': 'Una repubblica in crisi',
  member: 'Iscritto a un partito', founder: 'Fondatore di un partito', 'party-exec': 'Dirigente di partito', secretary: 'Segretario di partito', council: 'Consigliere', municipal: 'Amministratore comunale', mayor: 'Sindaco', assessor: 'Assessore',
  provincial: 'Amministratore provinciale', regional: 'Amministratore regionale', parliament: 'Parlamentare', 'group-leader': 'Capogruppo', minister: 'Ministro', premier: 'Presidente del Consiglio', government: 'Membro del Governo', europarl: 'Deputato europeo', president: 'Presidente della Repubblica', head: 'Sindaco o presidente di Provincia o Regione', 'party-regional': 'Dirigente regionale o nazionale di partito', 'party-national': 'Dirigente nazionale di partito', party: 'Iscritto a un partito'
});
const ACTIVITY_CAPS = Object.freeze({
  sopralluogo: ['municipal', 'provincial', 'regional'], 'riunione-giunta': ['head'], 'gestione-servizi': ['head'], 'controllo-delega': ['assessor'], 'coordina-progetti': ['assessor'],
  'incontro-sindaci': ['provincial'], 'verifica-strade-scuole': ['provincial'], 'tavolo-regionale': ['regional'], 'confronto-territori': ['regional'], 'associazioni-imprese': ['municipal', 'provincial', 'regional'],
  'ispezione-cantiere': ['council'], 'proposta-alternativa': ['council'], 'negoziazione-locale': ['council'], 'contestazione-pubblica': ['council'],
  riunione: ['party'], corrente: ['party'], leadership: ['party'], dissenso: ['party'], tesseramento: ['party'], contributo: ['party'], sezione: ['party-exec'], formazione: ['party-exec'],
  'campagna-partito': ['party-regional'], 'mediazione-correnti': ['party-regional'], disciplina: ['party-national'], 'selezione-candidati': ['secretary'],
  aula: ['parliament'], interrogazione: ['parliament'], diplomazia: ['parliament'], 'audizione-commissione': ['parliament'], 'question-time': ['parliament'], 'vertice-maggioranza': ['parliament', 'minister', 'premier', 'government'],
  'studio-bilancio': ['municipal', 'provincial', 'regional', 'parliament'], 'tour-regione': ['party', 'parliament', 'regional', 'europarl'], 'incontro-amministratori': ['parliament', 'regional', 'europarl'],
  'consiglio-ministri': ['premier'], 'cabina-regia-opere': ['premier'], 'tavolo-parti-sociali': ['premier'], 'conferenza-stampa-governo': ['premier'], 'verifica-programma': ['premier'],
  'relazione-commissione-ue': ['europarl'], 'intergruppo-europeo': ['europarl'], 'bando-europeo-territorio': ['europarl'], 'delegazione-bruxelles': ['europarl'], 'plenaria-europea': ['europarl'],
  'commissione-consiliare': ['council'], 'mozione-consiliare': ['council'], 'controllo-servizi-comunali': ['municipal'], 'incontro-quartieri': ['municipal'], 'consultazione-popolazione': ['mayor'],
  // the alternative scenarios: the form of State the career lives in (not for the classic modes)
  'udienza-sovrano': ['regime-monarchy'], 'cerimonia-di-corte': ['regime-monarchy'], 'consiglio-della-corona': ['regime-monarchy'],
  'rapporto-apparato': ['regime-authoritarian'], 'comizio-di-regime': ['regime-authoritarian'], 'tavolo-opposizione-tollerata': ['regime-authoritarian', 'regime-monarchy'], 'sondaggio-clima': ['regime-authoritarian', 'regime-monarchy'],
  'contatto-ufficiali': ['regime-crisis'], 'garanti-costituzione': ['regime-crisis'], 'appello-alla-piazza': ['regime-crisis', 'regime-authoritarian'],
  'seduta-consiglio-provinciale': ['provincial'], 'seduta-consiglio-regionale': ['regional'], 'riunione-gruppo': ['parliament'], 'gestione-ministero': ['minister'], 'incontro-dirigenti': ['minister', 'government', 'head', 'assessor'],
  'incontro-gruppi-consiliari': ['council', 'head'], 'verifica-obiettivi-amministrativi': ['head', 'assessor'], 'incontro-rappresentanti-economici': ['head', 'provincial', 'regional', 'premier', 'minister'],
  'riunione-direttivo': ['party-exec', 'secretary'], 'assegnazione-responsabilita': ['secretary'], 'negoziazione-alleati': ['secretary', 'premier'], 'pianificazione-campagna': ['secretary', 'party-regional'],
  'incontro-vertici-parlamentari': ['parliament'], 'consultazione-territoriale': ['party-regional', 'regional'], 'cabina-di-crisi': ['premier', 'minister'], 'consultazioni-istituzionali': ['president'],
  'stato-maggiore-emergenza': ['regime-authoritarian', 'regime-crisis']
});
// the level of the institution the activity belongs to (for the catalogue and the tests): none = every level
const LEVEL_OF_CAP = Object.freeze({ municipal: 'comunale', council: null, mayor: 'comunale', assessor: null, head: null, provincial: 'provinciale', regional: 'regionale', parliament: 'nazionale', 'group-leader': 'nazionale', minister: 'nazionale', premier: 'nazionale', europarl: 'europeo', president: 'nazionale' });
// Activities of the free democratic competition that make no sense where there is no competition: not in the catalogue of the alternative regimes that abolished it (the form of State of the career).
const NO_COMPETITION = ['monarchia-assoluta', 'dittatura', 'regime-autoritario', 'giunta-militare'];
const NOT_IN_FORMS = Object.freeze({
  // no Chambers and no candidacies: nobody to meet there, no team to build for a vote
  'incontro-parlamentare': NO_COMPETITION, preparazione: NO_COMPETITION, squadra: NO_COMPETITION,
  'campagna-partito': NO_COMPETITION, 'selezione-candidati': NO_COMPETITION, tesseramento: ['monarchia-assoluta', 'dittatura'], corrente: ['monarchia-assoluta', 'dittatura'], leadership: ['monarchia-assoluta', 'dittatura'],
  'mediazione-correnti': ['monarchia-assoluta', 'dittatura'], 'question-time': ['monarchia-assoluta', 'dittatura'], interrogazione: ['monarchia-assoluta', 'dittatura'], 'vertice-maggioranza': ['monarchia-assoluta', 'dittatura'],
  'conferenza-stampa-governo': ['dittatura'], 'tavolo-parti-sociali': ['dittatura', 'monarchia-assoluta'],
  'pianificazione-campagna': NO_COMPETITION, 'negoziazione-alleati': ['monarchia-assoluta', 'dittatura'], 'incontro-vertici-parlamentari': ['monarchia-assoluta', 'dittatura'], 'riunione-direttivo': ['monarchia-assoluta', 'dittatura']
});
// The cost review (December 2026): every activity pays with the resource it really uses. Days for what takes real time (campaigns, tours, long meetings, complex
// institutional work); funds for a real expense (events, travel, advertising, staff); political capital only for negotiations, concessions, appointments and the exercise
// of power, never as a tax on representation (talking with citizens, meeting associations, answering the press). What only reads or organises is free, with a weekly
// limit where the world has one (the dossiers of the week, the report of the week): free never means repeatable for an unlimited reward.
export const COST_REVIEW = Object.freeze({
  ascolto: { cost: { ap: 1, funds: 50 } },
  associazioni: { cost: { ap: 1, funds: 100 } },
  cittadini: { cost: { ap: 1 } },
  progetto: { cost: { ap: 3, funds: 800, capital: 1 } },
  'gestione-servizi': { cost: { ap: 1 } },
  'incontro-sindaci': { cost: { ap: 1 } },
  'proposta-alternativa': { cost: { ap: 2 } },
  intervista: { cost: { ap: 1 } },
  talk: { cost: { ap: 1, funds: 80 }, weekly: 1 },
  conferenza: { cost: { ap: 1, funds: 120 } },
  leadership: { cost: { ap: 1, capital: 1 } },
  interrogazione: { cost: { ap: 1 } },
  incontro: { cost: { ap: 1, funds: 60 } },
  'incontro-parlamentare': { cost: { ap: 1 } },
  'diretta-domande': { cost: {}, weekly: 1, light: true },
  dossier: { cost: {}, weekly: 1, light: true },
  'organizza-impegni': { cost: {}, weekly: 1, light: true },
  'incontro-amministratori': { cost: { ap: 1 } },
  'question-time': { cost: { ap: 1 } },
  'audizione-commissione': { cost: { ap: 1 } },
  'replica-polemica': { cost: {}, light: true },
  'consiglio-ministri': { cost: { ap: 1 } },
  'conferenza-stampa-governo': { cost: { ap: 1 } },
  'verifica-programma': { cost: {}, weekly: 1, light: true },
  'relazione-commissione-ue': { cost: { ap: 2 } },
  'intergruppo-europeo': { cost: { ap: 1 } },
  'riunione-gruppo': { cost: {}, weekly: 1, light: true },
  'udienza-sovrano': { cost: { ap: 1 } },
  'rapporto-apparato': { cost: { ap: 1 } },
  'tavolo-opposizione-tollerata': { cost: { ap: 1 } },
  'sondaggio-clima': { cost: {}, weekly: 1, light: true },
  'garanti-costituzione': { cost: { ap: 1 } }
});
// What kind of commitment an activity is, from what it costs: free (nothing), light (free, at most once a week), time, money, influence (a combination is possible).
export const costClassOf = cost => {
  const kinds = [cost?.ap ? 'tempo' : null, cost?.funds || cost?.treasury ? 'spesa' : null, cost?.capital ? 'influenza' : null].filter(Boolean);
  return kinds.length ? kinds : ['gratuita'];
};
// What a role does not do even where the form of State has the activity: the Sovereign does not ask himself for an audience, the head of the regime does not sound out
// the officers against himself, an opponent does not hold the rallies of the regime.
const NOT_FOR_ROLES = Object.freeze({
  'udienza-sovrano': ['sovrano'], 'cerimonia-di-corte': ['oppositore'], 'consiglio-della-corona': ['oppositore', 'dirigente'],
  'comizio-di-regime': ['oppositore', 'privato'], 'rapporto-apparato': ['oppositore'], 'contatto-ufficiali': ['capo-stato'], 'tavolo-opposizione-tollerata': ['oppositore'],
  // who wears the Crown or a uniform does not stand for a vote and holds no rallies
  preparazione: ['sovrano', 'erede', 'ufficiale'], squadra: ['sovrano', 'erede', 'ufficiale'], 'comizio-piazza': ['sovrano', 'erede', 'ufficiale'], talk: ['sovrano']
});
// The free press does not host a clandestine opponent: where the regime is closed those activities are not theirs (the appeals, the network and the social channels are).
export const CLANDESTINE_FORMS = Object.freeze(['dittatura', 'giunta-militare']);
export const NOT_CLANDESTINE = Object.freeze(['intervista', 'talk', 'conferenza', 'comizio-piazza']);
export const WEEKLY_ACTIVITIES = Object.freeze(BASE_ACTIVITIES.map(activity => {
  const caps = ACTIVITY_CAPS[activity.id] ?? [];
  const levels = [...new Set(caps.map(cap => LEVEL_OF_CAP[cap]).filter(Boolean))];
  const review = COST_REVIEW[activity.id];
  const reviewed = review ? { ...activity, cost: Object.freeze({ ...review.cost }), ...(review.weekly ? { weekly: review.weekly } : {}) } : activity;
  return Object.freeze({ ...reviewed, ...(ACTIVITY_DEPTH[activity.id] ?? {}), ...(ACTIVITY_LIMITS[activity.id] && !reviewed.weekly ? { weekly: ACTIVITY_LIMITS[activity.id] } : {}), meta: Object.freeze({ caps: Object.freeze(caps), levels: Object.freeze(levels), common: caps.length === 0, notIn: Object.freeze(NOT_IN_FORMS[activity.id] ?? []), costClass: Object.freeze(costClassOf(reviewed.cost)), light: Boolean(review?.light), notForRoles: Object.freeze(NOT_FOR_ROLES[activity.id] ?? []) }) });
}));

export const RELATION_TEMPLATES = Object.freeze([
  { id: 'leadership', label: 'Leadership del partito', kind: 'Partito', requires: 'member', base: 50 },
  { id: 'rival', label: 'Rivale', kind: 'Personaggio simulato', base: 40 },
  { id: 'civic', label: 'Associazioni e comitati', kind: 'Territorio', base: 45 },
  { id: 'media', label: 'Redazioni locali', kind: 'Media', base: 45 },
  { id: 'business', label: 'Categorie produttive', kind: 'Territorio', base: 45 },
  { id: 'unions', label: 'Sindacati', kind: 'Territorio', base: 45 }
]);

// No documented person fits an internal rival of a player-made politician: the role stays explicitly simulated.
export const SIMULATED_RIVAL_LABEL = 'Rivale interno (figura simulata)';
export const LEGACY_RIVAL_NAMES = Object.freeze(['Marco Ferri', 'Laura Conti', 'Paolo Serra', 'Chiara Villa', 'Andrea Galli', 'Sara Fontana', 'Luca Moretti', 'Elena Rizzo']);

// What each area of the party sets out to do (the ids live in the profile of the area; the player reads the label).
export const CURRENT_OBJECTIVE_LABELS = Object.freeze({
  'guidare-il-governo': 'Guidare il governo', 'radicare-il-partito': 'Radicare il partito', 'difendere-la-linea': 'Difendere la linea', 'restare-competitiva': 'Restare competitiva'
});
export const currentObjectiveLabel = id => CURRENT_OBJECTIVE_LABELS[id] ?? id;

export const CURRENT_TEMPLATES = Object.freeze([
  { id: 'riformisti', label: 'Area riformista' },
  { id: 'territori', label: 'Area dei territori' },
  { id: 'movimento', label: 'Area movimentista' }
]);

export const PARTY_RANKS = Object.freeze([
  { level: 0, title: 'Iscritto', threshold: null, weeklyIncome: 0 },
  { level: 1, title: 'Coordinatore locale', threshold: 48, weeklyIncome: 80 },
  { level: 2, title: 'Responsabile regionale', threshold: 56, weeklyIncome: 150 },
  { level: 3, title: 'Membro della direzione nazionale', threshold: 64, weeklyIncome: 220 },
  { level: 4, title: 'Vicesegretario', threshold: 72, weeklyIncome: 300 },
  // The secretary is not contested: it is elected by a congress.
  { level: 5, title: 'Segretario nazionale', threshold: null, weeklyIncome: 350 }
]);
export const FOUNDER_RANK = Object.freeze({ level: 5, title: 'Segretario e fondatore', weeklyIncome: 150 });
// The line the secretary gives the party; each internal area prefers one.
export const PARTY_LINES = Object.freeze({
  autonoma: { label: 'Corsa solitaria', detail: 'Identità forte, nessun vincolo: cresce solo con le tue forze.' },
  governista: { label: 'Responsabilità di governo', detail: 'Sostieni chi governa: premia quando il Paese è soddisfatto.' },
  opposizione: { label: 'Opposizione dura', detail: 'Visibilità sul malcontento, rapporti tesi con chi governa.' },
  coalizione: { label: 'Costruzione di alleanze', detail: 'Apre il partito alle intese con altre forze.' }
});
export const CURRENT_LINES = Object.freeze({ riformisti: 'governista', territori: 'autonoma', movimento: 'opposizione' });
// Policy areas each internal area cares about: the party programme is judged against them.
export const CURRENT_AREAS = Object.freeze({ riformisti: ['economia', 'europa', 'pa', 'infrastrutture', 'digitale'], territori: ['autonomie', 'mezzogiorno', 'agricoltura', 'trasporti', 'turismo'], movimento: ['welfare', 'lavoro', 'ambiente', 'casa', 'sanita'] });
export const COMMUNICATION_STYLES = Object.freeze({
  istituzionale: { label: 'Istituzionale', detail: 'Toni misurati: la reputazione cresce piano, la notorietà meno.', weekly: { reputation: 0.2, notoriety: -0.1 }, sentiment: 0.5 },
  popolare: { label: 'Popolare', detail: 'Vicino alla gente: più popolarità, qualche semplificazione di troppo.', weekly: { popularity: 0.25, reputation: -0.05 }, sentiment: 0 },
  aggressiva: { label: 'Aggressiva', detail: 'Attacchi quotidiani: tanta visibilità, stampa ostile e avversari più duri.', weekly: { notoriety: 0.4, reputation: -0.15 }, sentiment: -1.2 }
});
// One-off decisions of the secretary on the party treasury.
// The party's investments (the national leadership decides): some are one-off, others are programmes that cost to keep
// (upkeep, paid by the treasury every week), return something slowly (income that builds up over `ramp` weeks), improve the
// committees, the campaigns and the candidacies, and carry a risk. `requires` is the investment that an upgrade improves.
export const PARTY_INVESTMENTS = Object.freeze([
  { id: 'piattaforma-iscritti', label: 'Piattaforma digitale per gli iscritti', cost: 15000, weeks: 52, upkeep: 70, category: 'comunicazione', effect: 'Tesseramento online: iscritti in crescita costante e comunicazione più economica. Un anno, 70 € a settimana di gestione.' },
  { id: 'scuola-politica', label: 'Scuola politica nazionale', cost: 9000, weeks: 52, upkeep: 45, category: 'formazione', weekly: { committees: { quality: 8 } }, effect: 'Militanti più preparati, volontari dei comitati di qualità più alta e partito più compatto per un anno; 45 € a settimana.' },
  { id: 'fondo-territori', label: 'Fondo per le federazioni in difficoltà', cost: 12000, oneOff: true, effect: 'Le sezioni più deboli ripartono: vitalità +20 dove serve.' },
  { id: 'sede-nazionale', label: 'Sede nazionale ampliata', cost: 30000, upkeep: 200, category: 'sedi', weekly: { cohesion: 2, staff: -0.04, committees: { organization: 1.5, activity: 3 } }, effect: 'Segreteria, sale e uffici: più coesione, comitati meglio coordinati e personale più efficiente (−4% di spesa). Resta, ma costa 200 € a settimana.' },
  { id: 'sedi-regionali', label: 'Rete di sedi regionali', cost: 22000, upkeep: 150, category: 'sedi', weekly: { committees: { organization: 3, activity: 4 } }, effect: 'Una sede in affitto in ogni federazione regionale: organizzazione e attività dei comitati più alte; 150 € a settimana.' },
  { id: 'ufficio-studi', label: 'Ufficio studi e ricerca', cost: 14000, upkeep: 110, category: 'formazione', weekly: { campaign: { organization: 2 }, selection: 0.2 }, effect: 'Dati e sondaggi sul territorio: le campagne partono con +2 organizzazione e le liste sono meglio scelte; 110 € a settimana.' },
  { id: 'app-nazionale', label: 'App e sito nazionale', cost: 18000, upkeep: 140, category: 'comunicazione', requires: 'piattaforma-iscritti', weekly: { members: 0.0015, income: { donazioni: 140, ramp: 16 }, committees: { recruit: 0.0006 } }, risk: { chance: 0.004, cost: 5000, label: 'Un incidente informatico sui dati degli iscritti', effects: { cohesion: -3 } }, effect: 'Potenzia la piattaforma: più iscritti e donazioni che crescono in quattro mesi; costa 140 € a settimana e un incidente sui dati ha un prezzo.' },
  { id: 'raccolta-nazionale', label: 'Struttura di raccolta fondi', cost: 9000, upkeep: 130, category: 'personale', weekly: { income: { donazioni: 360, ramp: 24 }, committees: { fundraising: 0.1 } }, risk: { chance: 0.008, cost: 3000, label: 'Un caso su un grande finanziatore', effects: { cohesion: -3 } }, effect: 'Ritorno lento: dopo circa sei mesi le donazioni superano i costi e i comitati raccolgono il 10% in più; il rischio è un caso sui finanziatori.' },
  { id: 'logistica-eventi', label: 'Logistica per eventi e manifestazioni', cost: 11000, upkeep: 100, category: 'formazione', weekly: { committees: { activity: 5, recruit: 0.0004 }, campaign: { volunteers: 3 } }, risk: { chance: 0.01, cost: 1800, label: 'Un evento va male per colpa della logistica', effects: {} }, effect: 'Palchi, mezzi e squadre: comitati più attivi e +3 volontari alle campagne; 100 € a settimana e qualche incidente.' },
  { id: 'scouting-candidati', label: 'Scouting e formazione dei candidati', cost: 10000, upkeep: 80, weeks: 52, category: 'formazione', weekly: { selection: 0.3, campaign: { organization: 1 } }, effect: 'Per un anno candidati preparati: liste più forti (+0,3 al peso nelle candidature) e +1 organizzazione alle campagne; 80 € a settimana.' }
]);

// Simulated calendar: cycles are compressed compared with real terms of office.
export const ELECTION_SCHEDULE = Object.freeze({
  comunale: { firstWeeks: 7, cycleWeeks: 56, windowDays: 14 },
  // Second level (mayors and municipal councillors vote): the council and the President renew together, every four years.
  provinciale: { firstWeeks: 18, cycleWeeks: 208, windowDays: 14 },
  regionale: { firstWeeks: 11, cycleWeeks: 64, windowDays: 14 },
  politiche: { firstWeeks: 20, cycleWeeks: 78, windowDays: 14 },
  europee: { firstWeeks: 30, cycleWeeks: 96, windowDays: 14 }
});
// The yearly round: when no vote of the player's own falls in a calendar year, or for more than about thirteen months,
// the spring round of the amministrative becomes the player's. The party asks for a campaign five weeks before; the result (the party's course in
// the polls, chance and the campaign) weighs on who took part and on who stayed out.
export const ROUND_RULES = Object.freeze({
  leadDays: 35, maxGapDays: 400,
  engagement: { giro: 0.5, sostegno: 0.2, fuori: 0 },
  outcomes: {
    buono: { label: 'risultato positivo', tone: 'good', giro: { stats: { reputation: 1, influence: 1.5 }, party: { support: 3 } }, sostegno: { party: { support: 1 } }, fuori: { party: { support: -1 } } },
    'in-linea': { label: 'risultato in linea con le attese', tone: 'neutral', giro: { stats: { notoriety: 0.5 }, party: { support: 1 } }, sostegno: {}, fuori: {} },
    deludente: { label: 'risultato deludente', tone: 'bad', giro: { stats: { notoriety: 0.5 }, party: { support: -1 } }, sostegno: { party: { support: -0.5 } }, fuori: { stats: { reputation: 0.5 } } }
  }
});
export const LEVEL_FIRST_ELECTION = Object.freeze({ comunale: { comunale: 4 }, provinciale: { provinciale: 8, comunale: 30 }, regionale: { regionale: 5 }, deputato: { politiche: 26 }, senatore: { politiche: 26 } });
export const EARLY_ELECTION_AFTER_WEEKS = 4;
// Advancing to a date: the weeks go by one at a time through the ordinary engine, so a date too far away (a mistyped year) is refused rather than left to run for minutes.
export const ADVANCE_RULES = Object.freeze({ maxYears: 40 });

export const OFFICE_INCOME = Object.freeze([
  // The provincial offices are unpaid (law 56/2014): the councillors and the President are mayors and municipal councillors who hold them too.
  { match: /provinc/i, amount: 0 },
  { match: /presidente della repubblica/i, amount: 1400 }, { match: /ministro/i, amount: 650 }, { match: /deputat|senat/i, amount: 900 }, { match: /sindac|presidente di regione/i, amount: 600 },
  { match: /assessor/i, amount: 450 }, { match: /consiglier|parlamento europeo/i, amount: 350 }, { match: /commissione|capogruppo/i, amount: 150 }
]);

// The week has six days of action: the ordinary appointments and events that the draws add are capped, so that the
// agenda leaves room to act. Urgent matters, crises, chains already in the queue and the decisions of the situation
// come on top of the cap; what the cap leaves out is simply not raised (no penalty, it can come back another week).
export const AGENDA_CAPS = Object.freeze({
  appointments: 1, events: 2, tenseEvents: 3,
  // Crises, emergencies and scandals do not use an ordinary slot, but no more than this many start in a week.
  important: 2, importantCategories: Object.freeze(['crisi', 'emergenza', 'scandalo']),
  // How often the draws bring something. Each week the ordinary events are drawn from what the situation makes possible
  // (the first one, then, if it came, a second); an important one has a draw of its own, so that the many ordinary events
  // never crowd it out; a quiet-day filler only fills a week that would otherwise be empty. `tension` is added to every
  // chance in a tense week (a crisis in Government, a campaign, a procedure of the Union).
  chances: Object.freeze({ appointment: 0.65, first: 0.7, second: 0.35, important: 0.18, quiet: 0.35 }),
  // A desk already holding this many decisions (situations, urgent matters, chains, appointments) takes no new ordinary event.
  deskLimit: 4,
  // The political world asks for a position at most this often, only on what concerns the player's role, and never above
  // the week's ordinary cap. Events of the same family (a factory in crisis, a protest, a scandal of the same kind) keep
  // out of each other's way for this many weeks.
  reactionGapWeeks: 6, familyGapWeeks: 8,
  // The weekdays: where an event lands is a matter of preference (a vote falls on a working day, a village fair at the
  // weekend), never of eligibility: every event can fall on any day.
  dayBase: Object.freeze([1, 1, 1, 1, 0.9, 0.5, 0.4])
});

// Weekly appointments: optional opportunities that expire at the end of the week.
export const APPOINTMENTS = Object.freeze([
  { id: 'inaugurazione', title: 'Inaugurazione a {municipality}', body: 'Il comune inaugura uno spazio pubblico rinnovato e ti invita a intervenire.', choices: [
    { id: 'partecipa', label: 'Partecipa', cost: { ap: 1 }, effects: { stats: { popularity: 1.5, reputation: 0.5 }, relations: { civic: 2 } } },
    { id: 'declina', label: 'Declina', effects: {} }] },
  { id: 'assemblea', when: 'member', title: 'Assemblea degli iscritti', body: 'La base del partito si riunisce: chi c’è conta nelle scelte sulle candidature.', choices: [
    { id: 'intervieni', label: 'Intervieni', cost: { ap: 1 }, effects: { party: { support: 4 }, relations: { leadership: 1 } } },
    { id: 'assente', label: 'Non partecipare', effects: { party: { support: -0.5 } } }] },
  { id: 'imprenditori', title: 'Incontro con le categorie produttive', body: 'Imprese e commercianti chiedono attenzione su tasse locali e infrastrutture.', choices: [
    { id: 'partecipa', label: 'Partecipa', cost: { ap: 1 }, effects: { relations: { business: 6 }, funds: 300, stats: { notoriety: 0.5 } } },
    { id: 'declina', label: 'Declina', effects: { relations: { business: -1 } } }] },
  { id: 'sindacati', title: 'Tavolo con i sindacati', body: 'Una vertenza locale cerca interlocutori politici.', choices: [
    { id: 'partecipa', label: 'Siediti al tavolo', cost: { ap: 1 }, effects: { relations: { unions: 6 }, stats: { consensus: 0.3 } } },
    { id: 'declina', label: 'Declina', effects: { relations: { unions: -1 } } }] },
  { id: 'radio', title: 'Intervista radiofonica', body: 'Una radio locale ti offre mezz’ora in diretta.', choices: [
    { id: 'accetta', label: 'Accetta', cost: { ap: 1 }, effects: { stats: { notoriety: 2 }, relations: { media: 2 } }, risk: { chance: 0.15, label: 'Una battuta infelice gira sui social', effects: { stats: { reputation: -1 } } } },
    { id: 'declina', label: 'Declina', effects: {} }] },
  { id: 'festa', title: 'Festa di quartiere', body: 'Un’occasione informale per farti conoscere.', choices: [
    { id: 'partecipa', label: 'Partecipa', cost: { ap: 1 }, effects: { stats: { popularity: 2 }, relations: { civic: 3 } } },
    { id: 'declina', label: 'Declina', effects: {} }] },
  { id: 'scuola', title: 'Incontro in una scuola superiore', body: 'Studenti e docenti ti invitano a parlare di istituzioni.', choices: [
    { id: 'partecipa', label: 'Partecipa', cost: { ap: 1 }, effects: { stats: { reputation: 1, popularity: 1 } } },
    { id: 'declina', label: 'Declina', effects: {} }] },
  { id: 'audizione', when: 'seat', title: 'Audizione in commissione', body: 'Esperti e associazioni presentano un dossier sul tuo tema.', choices: [
    { id: 'partecipa', label: 'Partecipa', cost: { ap: 1 }, effects: { stats: { experience: 2 }, group: { support: 2 } } },
    { id: 'assente', label: 'Assente', effects: { group: { support: -1 } } }] },
  { id: 'riunione-gruppo', when: 'seat', title: 'Riunione del gruppo parlamentare', body: 'Si decide la linea sui prossimi voti.', choices: [
    { id: 'partecipa', label: 'Partecipa', cost: { ap: 1 }, effects: { group: { support: 3 } } },
    { id: 'assente', label: 'Assente', effects: { group: { support: -1.5 } } }] },
  { id: 'dossier-ministero', when: 'minister', title: 'Dossier del tuo ministero', body: 'Uffici e sottosegretari aspettano indicazioni su un provvedimento.', choices: [
    { id: 'segui', label: 'Segui il dossier', cost: { ap: 2 }, effects: { stats: { reputation: 2, experience: 2 }, government: { stability: 2 } } },
    { id: 'delega', label: 'Delega agli uffici', effects: { stats: { reputation: -0.5 }, government: { stability: -1 } } }] }
]);

// The situations the events ask for (the same ones as the daily events): someone who answers for a territory, a weak or
// strong service in the player's own region, a name that is known. `family` groups the events that tell the same kind of
// story, so that two of them do not come close together (AGENDA_CAPS.familyGapWeeks).
const territorial = sit => Boolean(sit.role.local || sit.role.regional || sit.role.provincial || sit.seat);
const localOffice = sit => Boolean(sit.role.local || sit.role.provincial || sit.role.regional);
const weak = (sit, indicator, below) => (sit.home?.[indicator] ?? 50) < below;
const known = (sit, min) => (sit.stats?.notoriety ?? 0) >= min;
// Contextual events with real alternatives; the default choice applies when the week closes.
export const CAREER_EVENTS = Object.freeze([
  { id: 'protesta', when: sit => territorial(sit) || known(sit, 20), family: 'protesta', category: 'territorio', cooldown: 6, weight: 1.8, title: 'Protesta dei residenti a {municipality}', body: 'Un cantiere fermo da mesi porta in piazza residenti e commercianti.', defaultChoice: 'ignora', choices: [
    { id: 'piazza', label: 'Vai in piazza ad ascoltare', cost: { ap: 1 }, effects: { stats: { popularity: 3 }, relations: { civic: 5 } }, risk: { chance: 0.25, label: 'Vieni contestato davanti alle telecamere', effects: { stats: { popularity: -2, notoriety: 1 } } } },
    { id: 'dichiarazione', label: 'Rilascia una dichiarazione', effects: { stats: { notoriety: 1, popularity: -0.5 } } },
    { id: 'ignora', label: 'Non intervenire', effects: { stats: { popularity: -1.5 }, relations: { civic: -3 } }, later: { weeks: 3, chance: 0.5, hint: 'La protesta potrebbe allargarsi', label: 'La protesta si allarga a tutto il quartiere', effects: { stats: { popularity: -2 }, relations: { civic: -3 } } } }] },
  { id: 'profilo-falso', family: 'reputazione-online', category: 'media', cooldown: 30, weight: 1.2, when: sit => known(sit, 20), title: 'Un profilo falso a tuo nome', body: 'Sui social compare un account con la tua foto e il tuo nome: pubblica frasi che non hai mai detto e qualcuno ci crede.', defaultChoice: 'ignora', choices: [
    { id: 'denuncia', label: 'Denuncia alla Polizia Postale e avvisa chi ti segue', cost: { ap: 1 }, effects: { stats: { reputation: 0.5 } }, later: { weeks: 2, chance: 0.8, hint: 'La piattaforma potrebbe chiudere il profilo', label: 'Il profilo falso viene chiuso', effects: { stats: { reputation: 1 } } } },
    { id: 'smentita', label: 'Smentisci con un post', effects: { stats: { notoriety: 0.5 } }, risk: { chance: 0.3, label: 'La smentita rilancia le frasi false', effects: { stats: { reputation: -1 } } } },
    { id: 'ignora', label: 'Lascia perdere', effects: {}, later: { weeks: 3, chance: 0.6, hint: 'Il profilo potrebbe continuare a pubblicare', label: 'Una frase del profilo falso finisce su un giornale', effects: { stats: { reputation: -2 } } } }] },
  { id: 'fuori-onda', family: 'reputazione-online', category: 'media', cooldown: 26, weight: 1, when: sit => known(sit, 30), title: 'Un tuo fuori onda circola online', body: 'Dopo un’intervista, a microfoni che credevi spenti, hai commentato duramente un collega: la registrazione gira.', defaultChoice: 'minimizza', choices: [
    { id: 'scuse', label: 'Chiedi scusa al collega, pubblicamente', effects: { stats: { reputation: 1, notoriety: 0.5 }, relations: { rival: 2 } } },
    { id: 'rivendica', label: 'Rivendica: «Dico in privato quello che penso in pubblico»', effects: { stats: { notoriety: 1.5, reputation: -1 }, relations: { rival: -4 } } },
    { id: 'minimizza', label: 'Minimizza: «Una battuta fuori contesto»', effects: { stats: { reputation: -0.5 } }, later: { weeks: 2, chance: 0.4, hint: 'La storia potrebbe tornare in un talk show', label: 'Il fuori onda torna in un talk show', effects: { stats: { reputation: -1, notoriety: 1 } } } }] },
  // 25/11/2026: the fourth new event — the night closure of an emergency room: a decision of the health authority that the player can only fight, negotiate or accept (local, provincial, regional offices and members of Parliament)
  { id: 'pronto-soccorso-notte', family: 'sanita', category: 'territorio', cooldown: 30, weight: 1, when: sit => Boolean(sit.role.local || sit.role.regional || sit.role.provincial || sit.seat), title: 'Il pronto soccorso chiude di notte', body: 'L’azienda sanitaria annuncia che il pronto soccorso dell’ospedale del territorio resterà chiuso di notte per mancanza di medici: i sindaci della zona chiedono una presa di posizione.', defaultChoice: 'mobilita', choices: [
    { id: 'mobilita', label: 'Sostieni la raccolta di firme dei cittadini', effects: { relations: { civic: 3 }, stats: { popularity: 0.8 } }, risk: { chance: 0.25, label: 'La Regione ti accusa di fare propaganda', effects: { relations: { leadership: -1 } } } },
    { id: 'tratta', label: 'Apri una trattativa con l’azienda sanitaria e la Regione', cost: { ap: 1 }, effects: { stats: { experience: 0.6 } }, later: { weeks: 3, chance: 0.5, hint: 'La trattativa potrebbe salvare le notti', label: 'Il pronto soccorso resta aperto di notte con medici a gettone', effects: { stats: { popularity: 2, reputation: 1 }, relations: { civic: 3 } } } },
    { id: 'accetta', label: 'Accetta il piano e chiedi più ambulanze', effects: { stats: { reputation: 0.3 }, relations: { civic: -3 } } }] },
  { id: 'patrocinio-conteso', family: 'ordinanza', category: 'territorio', cooldown: 24, weight: 1.1, when: sit => Boolean(sit.role.local || sit.role.regional || sit.role.provincial), title: 'Un patrocinio che divide', body: 'Un’associazione chiede il patrocinio dell’ente per una manifestazione sponsorizzata da un’azienda al centro di una vertenza: in consiglio c’è chi annuncia un’interrogazione.', defaultChoice: 'nega', choices: [
    { id: 'concedi', label: 'Sostieni il patrocinio', effects: { relations: { civic: 3 } }, risk: { chance: 0.35, label: 'I lavoratori in vertenza protestano', effects: { stats: { popularity: -1.5 } } } },
    { id: 'nega', label: 'Opponiti al patrocinio', effects: { relations: { civic: -2 }, stats: { reputation: 0.8 } } },
    { id: 'condizioni', label: 'Chiedi di cambiare lo sponsor', cost: { ap: 1 }, effects: { stats: { reputation: 0.5 } }, later: { weeks: 2, chance: 0.6, hint: 'L’associazione potrebbe accettare', label: 'L’associazione cambia sponsor: la manifestazione si fa', effects: { relations: { civic: 3 }, stats: { popularity: 1 } } } }] },
  { id: 'collaboratore', family: 'inchiesta', category: 'scandalo', cooldown: 20, weight: 2, when: ctx => ctx.stats.notoriety >= 25, title: 'Un collaboratore finisce sotto inchiesta', body: 'Scandalo simulato: un membro del tuo staff è indagato per una consulenza.', defaultChoice: 'silenzio', choices: [
    { id: 'distanze', label: 'Prendi subito le distanze', effects: { stats: { reputation: -1 }, relations: { leadership: 2 } } },
    { id: 'difendi', label: 'Difendilo pubblicamente', outcomes: [
      { chance: 0.5, label: 'Le accuse cadono: la tua lealtà viene apprezzata', effects: { stats: { reputation: 1.5, notoriety: 2 } } },
      { chance: 0.5, label: 'Emergono nuovi elementi: la tua difesa si ritorce contro di te', effects: { stats: { reputation: -6 }, relations: { leadership: -4 } }, memory: { kind: 'scandalo', text: 'Hai difeso un collaboratore poi travolto dall’inchiesta', weight: 1.5 } }] },
    { id: 'silenzio', label: 'Resta in silenzio', effects: { stats: { reputation: -1.5, notoriety: 1 } } }] },
  { id: 'rivale', when: sit => sit.party, family: 'rivalita-interna', category: 'partito', cooldown: 10, weight: 1.4, title: 'Il tuo rivale interno ti attacca pubblicamente', body: 'Un rivale interno (figura simulata) mette in dubbio il tuo lavoro davanti a iscritti e giornalisti.', defaultChoice: 'lascia', choices: [
    { id: 'rispondi', label: 'Rispondi colpo su colpo', effects: { stats: { notoriety: 3 }, relations: { rival: -8 }, party: { support: -2 } } },
    { id: 'chiarimento', label: 'Cerca un chiarimento', cost: { capital: 2 }, effects: { relations: { rival: 8 }, party: { support: 1 } } },
    { id: 'lascia', label: 'Lascia correre', effects: { party: { support: -1 }, stats: { influence: -0.5 } } }] },
  { id: 'lista-civica', category: 'territorio', cooldown: 16, weight: 2, when: sit => !sit.seat && (localOffice(sit) || sit.party), title: 'Una lista civica propone un’alleanza', body: 'Un gruppo di amministratori locali cerca un riferimento per le prossime elezioni.', defaultChoice: 'rifiuta', choices: [
    { id: 'accetta', label: 'Accetta l’alleanza', cost: { capital: 2 }, effects: { relations: { civic: 6, leadership: -2 }, prep: 8, stats: { consensus: 0.5 } }, later: { weeks: 8, chance: 0.35, hint: 'La lista civica potrebbe chiedere qualcosa in cambio', label: 'La lista civica pretende posti e visibilità', effects: { relations: { leadership: -3, civic: 2 }, stats: { reputation: -0.5 } } } },
    { id: 'tempo', label: 'Prendi tempo', effects: { relations: { civic: -1 } } },
    { id: 'rifiuta', label: 'Rifiuta', effects: { relations: { civic: -3 } } }] },
  { id: 'prima-serata', family: 'ospitate', category: 'media', cooldown: 8, weight: 2, when: ctx => ctx.stats.notoriety >= 30, title: 'Invito in prima serata', body: 'Un talk nazionale ti vuole ospite su un tema caldo.', defaultChoice: 'declina', choices: [
    { id: 'accetta-studio', label: 'Accetta ed entra in studio', cost: { ap: 2 }, special: 'tv-studio' },
    { id: 'accetta', label: 'Accetta e simula l’ospitata', cost: { ap: 2 }, special: 'tv-sim' },
    { id: 'collaboratore', label: 'Manda un collaboratore', effects: { stats: { notoriety: 1 } } },
    { id: 'declina', label: 'Declina', effects: {} }] },
  { id: 'congresso', weight: 0, when: () => false, title: 'Congresso: {currentA} contro {currentB}', body: 'Due aree del partito si contendono la guida. Schierarsi può pagare molto o costare caro.', defaultChoice: 'neutrale', choices: [
    { id: 'candidato', label: 'Candidati tu alla segreteria', requires: 'direzione', cost: { capital: 5 }, special: 'leadership-self' },
    { id: 'a', label: 'Sostieni {currentA}', special: 'leadership-a' },
    { id: 'b', label: 'Sostieni {currentB}', special: 'leadership-b' },
    { id: 'neutrale', label: 'Resta neutrale', effects: { party: { support: -1 } }, special: 'leadership-neutral' }] },
  { id: 'finanziatore', when: sit => sit.party || territorial(sit), family: 'finanziamenti', category: 'scandalo', cooldown: 20, weight: 2, title: 'Un imprenditore offre un contributo', body: 'Il sostegno è generoso, ma chiede riservatezza.', defaultChoice: 'rifiuta', choices: [
    { id: 'trasparente', label: 'Accetta e rendilo pubblico', effects: { funds: 1500, stats: { reputation: -0.5 }, relations: { business: 3 } } },
    { id: 'rifiuta', label: 'Rifiuta', effects: { stats: { reputation: 1 }, relations: { business: -3 } } },
    { id: 'riservato', label: 'Accetta senza pubblicità', effects: { funds: 2800 }, special: 'flag-opaque-funding' }] },
  { id: 'maltempo', when: sit => territorial(sit), family: 'meteo', category: 'territorio', cooldown: 10, boost: sit => sit.signals.autumn || sit.signals.winter ? 1.6 : 0.7, weight: 2, title: 'Maltempo e danni in {region}', body: 'Allagamenti e strade chiuse: la comunità aspetta risposte.', defaultChoice: 'solidarieta', choices: [
    { id: 'sul-posto', label: 'Coordina gli aiuti sul posto', cost: { ap: 2, funds: 300 }, effects: { stats: { reputation: 3, popularity: 3 }, relations: { civic: 4 } } },
    { id: 'fondi', label: 'Chiedi fondi straordinari', cost: { capital: 3 }, effects: { stats: { consensus: 1, influence: 1 } } },
    { id: 'solidarieta', label: 'Esprimi solidarietà', effects: { stats: { popularity: -1 } } }] },
  { id: 'tensione-maggioranza', category: 'governo', cooldown: 8, weight: 3, when: ctx => ctx.seat && ctx.inMajority, title: 'Tensione nella maggioranza', body: 'Due alleati litigano su una nomina: il governo chiede lealtà.', defaultChoice: 'defilato', choices: [
    { id: 'sostieni', label: 'Sostieni il governo', effects: { group: { support: 3 }, government: { stability: 6 } } },
    { id: 'rimpasto', label: 'Chiedi un rimpasto', effects: { stats: { influence: 2 }, government: { stability: -8 }, groups: { coalition: -2 } } },
    { id: 'minaccia', label: 'Minaccia di uscire', effects: { stats: { influence: 3, notoriety: 2 }, government: { stability: -15 }, groups: { coalition: -5 }, org: { discipline: -10 } } },
    { id: 'defilato', label: 'Resta defilato', effects: { government: { stability: -3 } } }] },
  { id: 'decreto', category: 'parlamento', cooldown: 8, weight: 3, when: ctx => ctx.seat && ctx.governing && !ctx.inMajority, title: 'Il governo presenta un decreto contestato', body: 'L’opposizione deve decidere come reagire in Aula.', defaultChoice: 'lascia', choices: [
    { id: 'ostruzionismo', label: 'Guida l’ostruzionismo', cost: { ap: 1 }, effects: { stats: { notoriety: 3 }, government: { stability: -5 }, group: { support: 2 }, groups: { coalition: -3 } } },
    { id: 'modifiche', label: 'Proponi modifiche costruttive', effects: { stats: { reputation: 2 }, groups: { coalition: 3 } } },
    { id: 'lascia', label: 'Lascia fare', effects: { group: { support: -1 } } }] },
  { id: 'corteggiamento', category: 'parlamento', cooldown: 20, weight: 1, when: ctx => ctx.seat, title: 'Un altro gruppo ti corteggia', body: 'Ti offrono visibilità e un ruolo se cambi gruppo.', defaultChoice: 'ignora', choices: [
    { id: 'ascolta', label: 'Ascolta l’offerta', effects: { capital: 3, group: { support: -4 } }, later: { weeks: 4, chance: 0.4, hint: 'Il tuo gruppo potrebbe venirlo a sapere', label: 'Il tuo gruppo scopre la trattativa', effects: { group: { support: -5 }, org: { discipline: -6 } } } },
    { id: 'rifiuta', label: 'Rifiuta pubblicamente', effects: { group: { support: 4 }, stats: { notoriety: 1 } } },
    { id: 'ignora', label: 'Ignora', effects: {} }] },
  { id: 'crisi-ministero', category: 'governo', cooldown: 10, weight: 3, when: ctx => ctx.minister, title: 'Emergenza nel tuo ministero', body: 'Un dossier esplode sui giornali: serve una risposta.', defaultChoice: 'tecnici', choices: [
    { id: 'responsabilita', label: 'Assumi la responsabilità', cost: { ap: 1 }, effects: { stats: { reputation: 2 }, government: { stability: 3 } }, risk: { chance: 0.3, label: 'La gestione viene giudicata tardiva', effects: { stats: { reputation: -3 } } } },
    { id: 'tecnici', label: 'Scarica sui tecnici', effects: { stats: { reputation: -1 }, government: { stability: -2 } } }] },
  { id: 'presa-posizione', weight: 0, when: () => false, title: 'Prendi posizione: {event}', body: '{eventBody}', defaultChoice: 'silenzio', choices: [
    { id: 'proposta', label: 'Intervieni con una proposta', cost: { ap: 1 }, effects: { stats: { notoriety: 2, reputation: 1 } }, special: 'world-stance-proposal' },
    { id: 'attacco', label: 'Attacca gli avversari', effects: { stats: { notoriety: 3, reputation: -0.5 }, relations: { media: 2 } }, special: 'world-stance-attack' },
    { id: 'silenzio', label: 'Resta in silenzio', effects: { stats: { notoriety: -0.5 } } }] },
  { id: 'sindacati-vertenza', when: sit => territorial(sit) && weak(sit, 'occupazione', 64), family: 'lavoro-crisi', category: 'economia', cooldown: 10, weight: 1, title: 'Vertenza in una fabbrica del territorio', body: 'Lavoratori e azienda chiedono una mediazione politica.', defaultChoice: 'osserva', choices: [
    { id: 'lavoratori', label: 'Stai con i lavoratori', effects: { relations: { unions: 7, business: -4 }, stats: { popularity: 1 } } },
    { id: 'mediazione', label: 'Proponi una mediazione', cost: { ap: 1, capital: 2 }, effects: { relations: { unions: 3, business: 3 }, stats: { reputation: 1.5 } } },
    { id: 'osserva', label: 'Resta a guardare', effects: { relations: { unions: -2 } } }] }
,
  // ---------- procedural events: conditions, cooldowns, rarity, variants, chains ----------
  { id: 'cronaca-nera', when: sit => territorial(sit) || known(sit, 20), family: 'sicurezza', category: 'sicurezza', weight: 2, cooldown: 6, pickRegion: 'sicurezza', boost: sit => sit.signals.crime > 55 ? 2 : sit.signals.crime > 48 ? 1.3 : 0.7,
    variants: [
      { title: 'Aggressione in pieno centro in {region2}', body: 'Un episodio violento finisce su tutti i telegiornali: i residenti chiedono più controlli (fatto di cronaca simulato).' },
      { title: 'Rapine in serie in {region2}', body: 'Tre colpi in una settimana nella stessa zona: commercianti in allarme (fatto di cronaca simulato).' },
      { title: 'Rissa tra bande giovanili in {region2}', body: 'Il video fa il giro dei social: sindaci e comitati chiedono risposte (fatto di cronaca simulato).' }],
    onRaise: { shock: { perceived: -4, region: '{region2}' } }, defaultChoice: 'calma', choices: [
    { id: 'presidio', label: 'Vai sul posto con le forze dell’ordine', cost: { ap: 1 }, effects: { stats: { popularity: 1.5, notoriety: 1 } }, special: 'region-attention' },
    { id: 'legge', label: 'Annuncia una proposta sulla sicurezza', requires: 'seat', cost: { ap: 1, capital: 2 }, effects: { stats: { notoriety: 2 } }, special: 'issue-law-security' },
    { id: 'calma', label: 'Invita alla calma e ai dati', effects: { stats: { reputation: 1, popularity: -1 } }, followUp: { id: 'cronaca-nera', weeks: 3, chance: 0.3 } }] },
  { id: 'operazione-antimafia', when: sit => territorial(sit), family: 'sicurezza', category: 'sicurezza', weight: 1, cooldown: 14, pickRegion: 'sicurezza', title: 'Grande operazione contro la criminalità organizzata in {region2}', body: 'Decine di arresti in un’indagine simulata: il territorio respira, ma chiede continuità.',
    onRaise: { shock: { perceived: 3, crime: -1, region: '{region2}' } }, defaultChoice: 'nulla', choices: [
    { id: 'plauso', label: 'Ringrazia pubblicamente inquirenti e forze dell’ordine', effects: { stats: { reputation: 1, notoriety: 1 } } },
    { id: 'risorse', label: 'Chiedi più risorse per quegli uffici', cost: { capital: 2 }, effects: { stats: { influence: 1 } }, special: 'issue-law-security' },
    { id: 'nulla', label: 'Non commentare', effects: {} }] },
  { id: 'chiusura-stabilimento', when: sit => territorial(sit) && weak(sit, 'occupazione', 64), family: 'lavoro-crisi', category: 'economia', weight: 2, cooldown: 10, pickRegion: 'occupazione', title: 'Chiude uno stabilimento in {region2}', body: 'Centinaia di posti di lavoro a rischio in un’azienda simulata: sindacati in piazza, imprese preoccupate per l’indotto.',
    onRaise: { shock: { region: '{region2}', indicator: 'occupazione', delta: -5 } }, defaultChoice: 'ignora', choices: [
    { id: 'tavolo', label: 'Apri un tavolo di crisi', cost: { ap: 1, capital: 2 }, effects: { relations: { unions: 6, business: 2 }, stats: { reputation: 1.5 } }, later: { weeks: 6, outcomes: [
      { chance: 0.5, label: 'Il tavolo trova un acquirente: posti salvati', effects: { stats: { reputation: 2, popularity: 2 } } },
      { chance: 0.5, label: 'Il tavolo fallisce: licenziamenti confermati', effects: { stats: { reputation: -1.5 }, relations: { unions: -4 } } }] } },
    { id: 'promessa', label: 'Prometti che nessuno resterà senza lavoro', effects: { stats: { popularity: 2 } }, later: { weeks: 10, chance: 0.6, hint: 'I lavoratori ricorderanno la promessa', label: 'La promessa non è mantenuta: gli operai ti contestano', effects: { stats: { popularity: -3, reputation: -2 } }, memory: { kind: 'promessa-tradita', text: 'Promessa ai lavoratori non mantenuta' } } },
    { id: 'ignora', label: 'Non intervenire', effects: { relations: { unions: -3 }, stats: { popularity: -1 } }, followUp: { id: 'sindacati-vertenza', weeks: 2, chance: 0.6 } }] },
  { id: 'rincari-carburanti', when: sit => known(sit, 15) || territorial(sit), family: 'costo-vita', category: 'economia', weight: 1, cooldown: 12, title: 'Carburanti alle stelle', body: 'Il prezzo alla pompa sale per settimane: autotrasportatori pronti al fermo.',
    onRaise: { shock: { inflation: 0.2 } }, defaultChoice: 'dichiarazione', choices: [
    { id: 'accise', label: 'Chiedi il taglio delle accise', effects: { stats: { popularity: 2, reputation: -0.5 } } },
    { id: 'mediazione', label: 'Incontra gli autotrasportatori', cost: { ap: 1 }, effects: { relations: { business: 4 }, stats: { reputation: 1 } } },
    { id: 'dichiarazione', label: 'Una dichiarazione di circostanza', effects: { stats: { popularity: -0.5 } } }] },
  { id: 'boom-turismo', category: 'territorio', weight: 1, cooldown: 26, when: sit => sit.signals.summer, title: 'Estate record per il turismo', body: 'Presenze sopra le attese in molte località: gli operatori chiedono di non sprecare l’occasione.',
    onRaise: { shock: { area: 'turismo', areaDelta: 3, growth: 0.05 } }, defaultChoice: 'nulla', choices: [
    { id: 'rivendica', label: 'Rivendica il risultato', effects: { stats: { notoriety: 2 } }, risk: { chance: 0.35, label: 'Ti accusano di prenderti meriti non tuoi', effects: { stats: { reputation: -1.5 } } } },
    { id: 'territori', label: 'Proponi di portare i turisti nelle aree interne', cost: { ap: 1 }, effects: { stats: { reputation: 1.5 }, relations: { business: 3 } } },
    { id: 'nulla', label: 'Non commentare', effects: {} }] },
  { id: 'inchiesta-giornalistica', family: 'inchiesta', category: 'media', weight: 1, cooldown: 20, when: sit => sit.stats.notoriety >= 40, title: 'Un’inchiesta giornalistica ti riguarda', body: 'Un quotidiano ricostruisce nomine e rapporti del tuo staff (vicenda simulata): nulla di penalmente rilevante, ma molte domande.', defaultChoice: 'silenzio', choices: [
    { id: 'chiarisci', label: 'Rispondi punto per punto', cost: { ap: 1 }, effects: { stats: { reputation: 1 } }, risk: { chance: 0.3, label: 'Una risposta imprecisa riaccende il caso', effects: { stats: { reputation: -2 } } } },
    { id: 'querela', label: 'Minaccia querela', effects: { stats: { notoriety: 1 }, relations: { media: -5 } }, memory: { kind: 'scandalo', text: 'Scontro con la stampa su un’inchiesta', weight: 0.6 } },
    { id: 'silenzio', label: 'Non rispondere', effects: { stats: { reputation: -1.5 } }, memory: { kind: 'scandalo', text: 'Inchiesta giornalistica rimasta senza risposta', weight: 0.8 } }] },
  { id: 'passato-ritorna', category: 'memoria', weight: 3, cooldown: 16, when: sit => Boolean(sit.signals.memoryRecall) && (sit.signals.electionSoon || sit.campaignActive), title: 'Il passato ritorna: {memory}', body: 'Gli avversari ripescano una vecchia vicenda della tua carriera e la rilanciano in vista del voto.', defaultChoice: 'ignora', choices: [
    { id: 'ammetti', label: 'Ammetti l’errore e spiega cosa è cambiato', cost: { ap: 1 }, effects: { stats: { reputation: 1, popularity: -1 } } },
    { id: 'contrattacca', label: 'Contrattacca sui loro errori', effects: { stats: { notoriety: 2, reputation: -1 } }, risk: { chance: 0.35, label: 'Lo scontro si allarga e ti danneggia', effects: { stats: { reputation: -2 } } } },
    { id: 'ignora', label: 'Ignora gli attacchi', effects: { stats: { reputation: -1.5 } } }] },
  { id: 'fronda-parlamentari', category: 'partito', weight: 2, cooldown: 14, when: sit => sit.secretary && sit.seat && sit.signals.cohesion < 58, title: 'Lettera critica dei tuoi parlamentari', body: 'Un gruppo di eletti del partito firma un documento contro la linea della segreteria.', defaultChoice: 'ignora', choices: [
    { id: 'ascolta', label: 'Convoca gli eletti e ascolta', cost: { ap: 1, capital: 2 }, effects: { org: { cohesion: 5 }, group: { support: 3 } } },
    { id: 'disciplina', label: 'Richiama tutti alla disciplina', effects: { org: { discipline: 8, cohesion: -3 }, group: { support: -3 } } },
    { id: 'ignora', label: 'Ignora la lettera', effects: { org: { cohesion: -2 } }, later: { weeks: 4, chance: 0.5, hint: 'I dissidenti potrebbero votare contro in Aula', label: 'I dissidenti votano contro una tua proposta', effects: { group: { support: -8 }, org: { discipline: -6 } } } }] },
  { id: 'sfiducia-interna', category: 'partito', weight: 2, cooldown: 30, exclusive: 'leadership', when: sit => sit.secretary && sit.game.party?.affiliation === 'member' && sit.signals.cohesion < 45 && sit.signals.hostileCurrents >= 1, title: 'Le aree interne chiedono la tua testa', body: 'Una mozione in direzione nazionale mette in discussione la tua segreteria: coesione e sostegno sono ai minimi.', defaultChoice: 'conta', choices: [
    { id: 'conta', label: 'Vai alla conta in direzione', special: 'secretary-confidence' },
    { id: 'concessioni', label: 'Offri organi e linea alle aree critiche', cost: { capital: 4 }, effects: { org: { cohesion: 10 }, relations: { otherCurrents: 6 }, party: { support: 4 } } },
    { id: 'dimissioni', label: 'Dimettiti da segretario', special: 'secretary-resign' }] },
  { id: 'ostruzionismo', category: 'parlamento', weight: 2, cooldown: 8, when: sit => sit.seat && sit.signals.openLawInCommission, title: 'L’opposizione fa ostruzionismo', body: 'Centinaia di emendamenti bloccano in commissione “{lawTitle}”.', defaultChoice: 'tira-dritto', choices: [
    { id: 'tratta', label: 'Tratta con l’opposizione', cost: { capital: 3 }, effects: { stats: { reputation: 0.5 } }, special: 'obstruction-clear' },
    { id: 'tira-dritto', label: 'Tira dritto', special: 'obstruction-add' },
    { id: 'tempi', label: 'Chiedi di contingentare i tempi', requires: 'premier', cost: { capital: 2 }, effects: { government: { stability: -3 } }, special: 'obstruction-clear' }] },
  { id: 'franchi-tiratori', category: 'parlamento', weight: 1, cooldown: 16, when: sit => sit.premier && sit.signals.majorityMood < 55 && sit.signals.lawAtVote, title: 'Voci di franchi tiratori', body: 'Nel segreto dell’urna alcuni parlamentari della maggioranza potrebbero votare contro “{lawTitle}”.', defaultChoice: 'rischia', choices: [
    { id: 'vertice', label: 'Convoca un vertice lampo', cost: { ap: 1, capital: 3 }, effects: { government: { stability: 2 } } },
    { id: 'fiducia', label: 'Valuta di porre la fiducia', effects: { stats: { notoriety: 1 } } },
    { id: 'rischia', label: 'Rischia il voto', special: 'snipers' }] },
  { id: 'alluvione', when: sit => territorial(sit), family: 'meteo', category: 'emergenza', weight: 1.5, cooldown: 20, exclusive: 'emergenza', pickRegion: 'ambiente', boost: sit => sit.signals.autumn ? 2 : 0.6,
    variants: [
      { title: 'Alluvione in {region2}', body: 'Fiumi esondati, paesi isolati e strade interrotte: servono aiuti immediati e fondi per la ricostruzione.' },
      { title: 'Frane e allagamenti in {region2}', body: 'Giorni di pioggia mettono in ginocchio il territorio: famiglie evacuate e scuole chiuse.' }],
    onRaise: { shock: { region: '{region2}', indicator: 'infrastrutture', delta: -8, headroom: -2 }, emergency: 'ambiente' }, defaultChoice: 'solidarieta', choices: [
    { id: 'decreto', label: 'Decreto-legge per l’emergenza', requires: 'premier', cost: { ap: 1 }, effects: { stats: { reputation: 2 } }, special: 'emergency-decree', decree: { area: 'ambiente', instrument: 'sostegno', intensity: 2, financing: 'deficit', target: '{region2}' }, memory: { kind: 'emergenza', text: 'Emergenza alluvione affrontata con un decreto' } },
    { id: 'sul-posto', label: 'Vai sul posto e coordina gli aiuti', cost: { ap: 2 }, effects: { stats: { popularity: 3, reputation: 2 } }, special: 'region-attention' },
    { id: 'solidarieta', label: 'Esprimi solidarietà', effects: { stats: { popularity: -1.5 } }, later: { weeks: 3, chance: 0.5, hint: 'I cittadini potrebbero sentirsi abbandonati', label: 'Proteste per i ritardi nei soccorsi', effects: { stats: { popularity: -2, reputation: -1.5 } } }, followUp: { id: 'protesta', weeks: 2, chance: 0.5 } }] },
  { id: 'crisi-energetica', category: 'emergenza', weight: 1, cooldown: 26, exclusive: 'emergenza', when: sit => sit.governing, title: 'Crisi energetica: bollette raddoppiate', body: 'Tensioni sui mercati internazionali dell’energia: famiglie e imprese chiedono un intervento.',
    onRaise: { shock: { inflation: 0.5, growth: -0.1, area: 'energia', areaDelta: -6 }, emergency: 'energia' }, defaultChoice: 'attendi', choices: [
    { id: 'decreto', label: 'Decreto-legge contro il caro bollette', requires: 'premier', cost: { ap: 1 }, effects: { stats: { popularity: 2 } }, special: 'emergency-decree', decree: { area: 'energia', instrument: 'sostegno', intensity: 2, financing: 'deficit' } },
    { id: 'europa', label: 'Chiedi una risposta europea comune', cost: { capital: 3 }, effects: { stats: { influence: 1.5 } }, later: { weeks: 5, outcomes: [
      { chance: 0.5, label: 'L’Europa trova un accordo: i prezzi scendono', effects: { stats: { reputation: 2 } } },
      { chance: 0.5, label: 'Il vertice europeo si chiude senza intesa', effects: { stats: { reputation: -1.5 } } }] } },
    { id: 'attendi', label: 'Aspetta che i mercati si calmino', effects: { stats: { popularity: -2 } }, followUp: { id: 'sciopero-generale', weeks: 3, chance: 0.45 } }] },
  { id: 'ondata-sbarchi', category: 'emergenza', weight: 1, cooldown: 16, exclusive: 'emergenza', when: sit => sit.signals.summer, title: 'Arrivi record sulle coste', body: 'Il sistema di accoglienza è sotto pressione: i comuni chiedono aiuto, la politica si divide.',
    onRaise: { shock: { area: 'immigrazione', areaDelta: -6, perceived: -1.5 }, emergency: 'immigrazione' }, defaultChoice: 'rinvia', choices: [
    { id: 'decreto', label: 'Decreto-legge su accoglienza e rimpatri', requires: 'premier', cost: { ap: 1 }, effects: { stats: { notoriety: 2 } }, special: 'emergency-decree', decree: { area: 'immigrazione', instrument: 'regole', intensity: 2, financing: 'tagli' } },
    { id: 'comuni', label: 'Sostieni i comuni dell’accoglienza', cost: { ap: 1 }, effects: { stats: { reputation: 1.5 }, relations: { civic: 3 } } },
    { id: 'rinvia', label: 'Rinvia a una soluzione europea', effects: { stats: { popularity: -1 } } }] },
  { id: 'attacco-informatico', category: 'emergenza', weight: 0.6, cooldown: 40, rare: true, exclusive: 'emergenza', title: 'Attacco informatico ai servizi pubblici', body: 'Portali e sistemi di pagamento fermi per giorni: cittadini e imprese bloccati.',
    onRaise: { shock: { area: 'digitale', areaDelta: -7, trust: -1.5 }, emergency: 'digitale' }, defaultChoice: 'tecnici', choices: [
    { id: 'decreto', label: 'Decreto per la sicurezza informatica', requires: 'premier', cost: { ap: 1 }, effects: { stats: { reputation: 1.5 } }, special: 'emergency-decree', decree: { area: 'digitale', instrument: 'investimento', intensity: 1, financing: 'deficit' } },
    { id: 'trasparenza', label: 'Spiega pubblicamente cosa è successo', cost: { ap: 1 }, effects: { stats: { reputation: 1 } } },
    { id: 'tecnici', label: 'Lascia fare ai tecnici', effects: { stats: { reputation: -1 } } }] },
  { id: 'terremoto', category: 'emergenza', weight: 0.4, cooldown: 60, rare: true, unique: false, exclusive: 'emergenza', pickRegion: 'infrastrutture', title: 'Terremoto in {region2}', body: 'Una forte scossa (evento simulato) colpisce borghi e città: sfollati e danni ingenti.',
    onRaise: { shock: { region: '{region2}', indicator: 'infrastrutture', delta: -12, headroom: -4, trust: -1 }, emergency: 'infrastrutture' }, defaultChoice: 'solidarieta', choices: [
    { id: 'decreto', label: 'Decreto per la ricostruzione', requires: 'premier', cost: { ap: 2 }, effects: { stats: { reputation: 3 } }, special: 'emergency-decree', decree: { area: 'infrastrutture', instrument: 'investimento', intensity: 3, financing: 'deficit', target: '{region2}' }, memory: { kind: 'emergenza', text: 'Ricostruzione dopo il terremoto' } },
    { id: 'sul-posto', label: 'Vai tra gli sfollati', cost: { ap: 2 }, effects: { stats: { popularity: 4, reputation: 2 } } },
    { id: 'solidarieta', label: 'Esprimi vicinanza', effects: { stats: { popularity: -2 } } }] },
  { id: 'emergenza-sanitaria', category: 'emergenza', weight: 0.4, cooldown: 60, rare: true, exclusive: 'emergenza', when: sit => sit.signals.winter, title: 'Ondata influenzale eccezionale', body: 'Pronto soccorso saturi e ospedali in affanno: i medici chiedono misure straordinarie.',
    onRaise: { shock: { area: 'sanita', trust: -1 }, emergency: 'sanita' }, defaultChoice: 'rassicura', choices: [
    { id: 'decreto', label: 'Decreto per assunzioni straordinarie', requires: 'premier', cost: { ap: 1 }, effects: { stats: { reputation: 2 } }, special: 'emergency-decree', decree: { area: 'sanita', instrument: 'sostegno', intensity: 2, financing: 'deficit' } },
    { id: 'regioni', label: 'Coordina le Regioni', cost: { ap: 1, capital: 2 }, effects: { stats: { reputation: 1.5, influence: 1 } } },
    { id: 'rassicura', label: 'Rassicura e minimizza', effects: {}, risk: { chance: 0.45, label: 'La situazione peggiora: ti accusano di aver sottovalutato', effects: { stats: { reputation: -4 } } } }] },
  { id: 'tensione-spread', category: 'economia', weight: 2, cooldown: 10, when: sit => sit.premier && sit.signals.spread > 210, title: 'Lo spread vola: tensione sui mercati', body: 'Gli investitori chiedono tassi più alti sul debito italiano: ogni settimana di incertezza costa.', defaultChoice: 'ignora', choices: [
    { id: 'rassicura', label: 'Rassicura i mercati con un piano di rientro', cost: { capital: 3 }, effects: { stats: { reputation: 1 } }, special: 'markets-calm' },
    { id: 'tagli', label: 'Annuncia tagli immediati', effects: { stats: { popularity: -2 } }, special: 'public-cuts' },
    { id: 'ignora', label: 'Accusa la speculazione', effects: { stats: { notoriety: 2 } }, special: 'markets-worse', followUp: { id: 'richiamo-europeo', weeks: 4, chance: 0.5 } }] },
  { id: 'richiamo-europeo', category: 'europa', weight: 2, cooldown: 12, when: sit => sit.premier && ['richiamo', 'procedura'].includes(sit.signals.euStatus), title: 'Bruxelles chiede di correggere i conti', body: 'La Commissione europea (istituzione) chiede misure per riportare il deficit sotto la soglia di riferimento.', defaultChoice: 'rientro', choices: [
    { id: 'rientro', label: 'Presenta un piano di rientro', effects: { stats: { reputation: 1.5, popularity: -1 } }, special: 'public-cuts' },
    { id: 'tratta', label: 'Tratta più flessibilità', cost: { capital: 4 }, effects: { stats: { influence: 1 } }, later: { weeks: 6, outcomes: [
      { chance: 0.5, label: 'Flessibilità concessa', effects: { stats: { reputation: 1.5 } } },
      { chance: 0.5, label: 'Flessibilità negata: la procedura va avanti', effects: { stats: { reputation: -1.5 } } }] } },
    { id: 'sfida', label: 'Sfida Bruxelles in pubblico', effects: { stats: { notoriety: 3, reputation: -1 } }, special: 'markets-worse' }] },
  { id: 'sciopero-generale', category: 'sociale', weight: 1, cooldown: 20, when: sit => sit.premier || sit.minister, title: 'Sciopero generale contro il governo', body: 'I sindacati proclamano una giornata di sciopero su salari e servizi: il Paese si ferma.', defaultChoice: 'linea-dura', choices: [
    { id: 'tavolo', label: 'Convoca le parti sociali', cost: { ap: 2 }, effects: { relations: { unions: 8 }, government: { stability: 2 } } },
    { id: 'concessioni', label: 'Concedi aumenti ai contratti pubblici', cost: { capital: 2 }, effects: { relations: { unions: 5 } }, special: 'society-cost' },
    { id: 'linea-dura', label: 'Linea dura', effects: { relations: { unions: -8, business: 3 }, stats: { notoriety: 2 } } }] },
  { id: 'ministro-bufera', category: 'governo', weight: 1.5, cooldown: 12, when: sit => sit.premier && sit.signals.ministers >= 2, title: 'Un ministro nella bufera', body: 'Una frase infelice di un ministro della coalizione (figura simulata) scatena polemiche per giorni.', defaultChoice: 'difendi', choices: [
    { id: 'difendi', label: 'Difendi il ministro', effects: { government: { stability: -2 } }, special: 'minister-defend' },
    { id: 'dimissioni', label: 'Chiedi le dimissioni', effects: { stats: { reputation: 1.5 } }, special: 'minister-resign' },
    { id: 'rimprovera', label: 'Rimprovero in privato', effects: { stats: { reputation: -0.5 } } }] },
  { id: 'vertice-europeo', category: 'europa', weight: 1, cooldown: 14, when: sit => sit.premier, title: 'Vertice europeo decisivo', body: 'I capi di governo discutono di bilancio comune e regole: l’Italia deve scegliere la sua linea.', defaultChoice: 'basso-profilo', choices: [
    { id: 'alleanze', label: 'Costruisci alleanze con altri governi', cost: { ap: 1, capital: 2 }, effects: { stats: { influence: 2 } }, special: 'europe-up' },
    { id: 'veto', label: 'Minaccia il veto', effects: { stats: { notoriety: 3 } }, special: 'europe-down' },
    { id: 'basso-profilo', label: 'Tieni un basso profilo', effects: {} }] },
  // ---------- events tied to role, party, territory, economy and Parliament ----------
  { id: 'bilancio-comunale', family: 'bilancio', category: 'economia', weight: 2, cooldown: 16, when: sit => sit.role.local, title: 'Il bilancio di {municipality} non torna', body: 'Mancano risorse per servizi e manutenzioni: in consiglio comunale si decide dove intervenire.', defaultChoice: 'rinvia', choices: [
    { id: 'tagli', label: 'Taglia le spese non essenziali', effects: { stats: { reputation: 1.5, popularity: -1.5 }, relations: { civic: -2 } }, memory: { kind: 'tagli', text: 'Tagli al bilancio di {municipality}', weight: 0.8 } },
    { id: 'tariffe', label: 'Aumenta tariffe e addizionali', effects: { stats: { popularity: -3 }, funds: 400 }, memory: { kind: 'tasse', text: 'Tariffe comunali aumentate a {municipality}', weight: 1 } },
    { id: 'regione', label: 'Chiedi un contributo straordinario alla Regione', cost: { ap: 1, capital: 3 }, later: { weeks: 6, outcomes: [
      { chance: 0.55, label: 'La Regione stanzia i fondi', effects: { stats: { reputation: 2, popularity: 2 } } },
      { chance: 0.45, label: 'La richiesta resta nel cassetto', effects: { stats: { popularity: -1.5 } } }] } },
    { id: 'rinvia', label: 'Rinvia la decisione', effects: { stats: { reputation: -1 } }, followUp: { id: 'bilancio-comunale', weeks: 6, chance: 0.5 } }] },
  { id: 'strade-dissestate', family: 'viabilita', category: 'territorio', weight: 1.5, cooldown: 12, when: localOffice, variants: [
      { title: 'Buche e strade dissestate a {municipality}', body: 'Un incidente riaccende le proteste: i residenti pubblicano foto e video delle strade.' },
      { title: 'Ponte chiuso per verifiche a {municipality}', body: 'Traffico deviato e commercianti in difficoltà: tutti chiedono tempi certi.' }], defaultChoice: 'promessa', choices: [
    { id: 'cantiere', label: 'Apri subito un cantiere', cost: { funds: 600, ap: 1 }, effects: { stats: { popularity: 2.5 }, relations: { civic: 3 } } },
    { id: 'promessa', label: 'Annuncia un piano per l’anno prossimo', effects: { stats: { popularity: 0.5 } }, later: { weeks: 16, chance: 0.5, hint: 'Se il piano non parte, qualcuno se lo ricorderà', label: 'Il piano per le strade non è mai partito', effects: { stats: { popularity: -2, reputation: -1.5 } }, memory: { kind: 'promessa-tradita', text: 'Piano per le strade annunciato e mai partito' } } }] },
  { id: 'liste-attesa', family: 'sanita', category: 'sociale', weight: 2, cooldown: 14, when: sit => sit.role.regional || (sit.role.parliamentarian && sit.south), title: 'Liste d’attesa infinite negli ospedali di {region}', body: 'Mesi per una visita specialistica: i pazienti si rivolgono al privato o rinunciano alle cure.', onRaise: { shock: { area: 'sanita', areaDelta: -1 } }, defaultChoice: 'denuncia', choices: [
    { id: 'piano', label: 'Proponi un piano straordinario per le prestazioni', cost: { ap: 1, capital: 3 }, effects: { stats: { reputation: 2 } }, later: { weeks: 10, outcomes: [
      { chance: 0.5, label: 'Le attese si accorciano davvero', effects: { stats: { popularity: 3, reputation: 1.5 } }, memory: { kind: 'promessa-mantenuta', text: 'Liste d’attesa ridotte in {region}' } },
      { chance: 0.5, label: 'Il piano resta sulla carta', effects: { stats: { popularity: -2 } }, memory: { kind: 'promessa-tradita', text: 'Piano per le liste d’attesa rimasto sulla carta' } }] } },
    { id: 'denuncia', label: 'Denuncia la situazione e attacca chi governa', effects: { stats: { notoriety: 2, reputation: -0.5 } } },
    { id: 'privato', label: 'Sostieni convenzioni con le strutture private', effects: { relations: { business: 4, unions: -3 }, stats: { popularity: 0.5 } } }] },
  { id: 'pendolari', family: 'viabilita', category: 'territorio', weight: 1.5, cooldown: 14, boost: sit => sit.north ? 1.6 : 0.8, when: sit => territorial(sit) && (weak(sit, 'trasporti', 62) || sit.north), title: 'Treni regionali soppressi: pendolari infuriati in {region}', body: 'Ritardi e corse cancellate ogni giorno: i comitati dei pendolari chiedono risposte a Regione e governo.', defaultChoice: 'comunicato', choices: [
    { id: 'viaggio', label: 'Viaggia una settimana con i pendolari', cost: { ap: 2 }, effects: { stats: { popularity: 3, notoriety: 2 }, relations: { civic: 4 } } },
    { id: 'gestore', label: 'Pretendi penali dal gestore del servizio', cost: { capital: 2 }, effects: { stats: { reputation: 1.5 }, relations: { business: -2 } } },
    { id: 'comunicato', label: 'Un comunicato di solidarietà', effects: { stats: { popularity: -1 } } }] },
  { id: 'aree-interne', when: sit => territorial(sit), category: 'territorio', weight: 1.5, cooldown: 20, boost: sit => sit.south ? 1.8 : sit.macroArea === 'centro' ? 1.2 : 0.6, title: 'I borghi di {region} si svuotano', body: 'Scuole che chiudono, ambulatori senza medici, giovani che partono: i sindaci delle aree interne lanciano un appello.', defaultChoice: 'appello', choices: [
    { id: 'servizi', label: 'Proponi incentivi per chi resta e servizi di prossimità', cost: { ap: 1, capital: 2 }, effects: { stats: { reputation: 2, popularity: 1.5 }, relations: { civic: 4 } }, special: 'region-attention' },
    { id: 'turismo', label: 'Punta su turismo lento e seconde case', effects: { relations: { business: 3 }, stats: { popularity: 0.5 } } },
    { id: 'appello', label: 'Rilancia l’appello dei sindaci', effects: { stats: { notoriety: 1 } } }] },
  { id: 'siccita', category: 'emergenza', weight: 1, cooldown: 30, exclusive: 'emergenza', when: sit => sit.signals.summer, boost: sit => sit.south ? 2 : 0.8, pickRegion: 'ambiente', title: 'Siccità: acqua razionata in {region2}', body: 'Invasi ai minimi, turnazioni nell’erogazione e agricoltori in ginocchio.', onRaise: { shock: { region: '{region2}', indicator: 'ambiente', delta: -5, growth: -0.03 }, emergency: 'ambiente' }, defaultChoice: 'rinvia', choices: [
    { id: 'decreto', label: 'Decreto per reti idriche e agricoltura', requires: 'premier', cost: { ap: 1 }, effects: { stats: { reputation: 2 } }, special: 'emergency-decree', decree: { area: 'ambiente', instrument: 'investimento', intensity: 2, financing: 'deficit', target: '{region2}' } },
    { id: 'agricoltori', label: 'Stai con gli agricoltori: ristori subito', cost: { capital: 2 }, effects: { relations: { business: 3 }, stats: { popularity: 2 } } },
    { id: 'rinvia', label: 'Aspetta le piogge d’autunno', effects: { stats: { popularity: -2 } }, later: { weeks: 4, chance: 0.5, hint: 'Se non piove, la crisi peggiora', label: 'La crisi idrica peggiora: raccolti persi', effects: { stats: { popularity: -2, reputation: -1.5 } } } }] },
  { id: 'autonomia-differenziata', category: 'parlamento', weight: 1, cooldown: 30, when: sit => sit.role.parliamentarian || sit.role.regional, boost: sit => sit.north || sit.south ? 1.5 : 0.8, title: 'Scontro sull’autonomia delle Regioni', body: 'Più competenze alle Regioni che le chiedono: il Nord spinge, il Sud teme di restare indietro. Devi scegliere una linea.', defaultChoice: 'silenzio', choices: [
    { id: 'favorevole', label: 'Sostieni più autonomia', effects: { stats: { popularity: 1 } }, special: 'region-attention', memory: { kind: 'decisione', text: 'Hai sostenuto l’autonomia differenziata', weight: 0.8, subject: 'autonomia' } },
    { id: 'contrario', label: 'Difendi l’uniformità dei servizi nel Paese', effects: { stats: { reputation: 1 } }, memory: { kind: 'decisione', text: 'Ti sei opposto all’autonomia differenziata', weight: 0.8, subject: 'autonomia' } },
    { id: 'mediazione', label: 'Proponi livelli minimi garantiti prima di tutto', cost: { capital: 2 }, effects: { stats: { reputation: 1.5, influence: 1 } } },
    { id: 'silenzio', label: 'Non ti esprimi: il tema divide anche il tuo gruppo', effects: { stats: { notoriety: -0.5 } } }] },
  { id: 'sotto-soglia', category: 'partito', weight: 2.5, cooldown: 20, when: sit => sit.party && sit.partySmall, title: 'Il partito è sotto la soglia di sbarramento', body: 'I sondaggi danno {party} sotto il 4%: senza una strategia, alle prossime elezioni rischia di non entrare in Parlamento.', defaultChoice: 'da-soli', choices: [
    { id: 'lista-comune', label: 'Cerca una lista comune con forze vicine', cost: { capital: 3 }, effects: { party: { support: -2 } }, special: 'seek-alliance' },
    { id: 'civici', label: 'Allarga ai civici e agli amministratori locali', cost: { ap: 1 }, effects: { relations: { civic: 5 }, prep: 6 } },
    { id: 'da-soli', label: 'Andate da soli: identità prima di tutto', effects: { party: { support: 3 }, stats: { notoriety: 1 } }, later: { weeks: 12, chance: 0.45, hint: 'Se i sondaggi non salgono, qualcuno lascerà', label: 'Dirigenti locali passano ad altri partiti', effects: { party: { support: -5 }, org: { cohesion: -6 } } } }] },
  { id: 'correnti-liste', category: 'partito', weight: 1.5, cooldown: 24, when: sit => sit.member && sit.partyBig, title: 'Le correnti si contendono i posti in lista', body: 'In un grande partito ogni candidatura è una trattativa: {currentA} e {currentB} chiedono garanzie.', defaultChoice: 'attendi', choices: [
    { id: 'a', label: 'Sostieni le richieste di {currentA}', effects: { relations: { currentA: 6, otherCurrents: -4 } } },
    { id: 'merito', label: 'Chiedi criteri trasparenti per tutti', cost: { capital: 2 }, effects: { stats: { reputation: 1.5 }, relations: { leadership: -2, otherCurrents: 2 } } },
    { id: 'attendi', label: 'Aspetta che decida la segreteria', effects: { party: { support: -1 } } }] },
  { id: 'corteggiamento-poli', family: 'coalizione', category: 'partito', weight: 1.5, cooldown: 26, when: sit => sit.secretary && sit.partyAxis !== null && Math.abs(sit.partyAxis) <= 1, title: 'Entrambi i poli corteggiano {party}', body: 'Per una forza di centro ogni voto conta doppio: destra e sinistra offrono posti e programmi, ma chiedono una scelta di campo.', defaultChoice: 'equidistanza', choices: [
    { id: 'destra', label: 'Apri al centro-destra', effects: { stats: { influence: 2 }, party: { support: -2 } }, special: 'lean-right', memory: { kind: 'decisione', text: 'Apertura del partito al centro-destra', weight: 1, subject: 'campo' } },
    { id: 'sinistra', label: 'Apri al centro-sinistra', effects: { stats: { influence: 2 }, party: { support: -2 } }, special: 'lean-left', memory: { kind: 'decisione', text: 'Apertura del partito al centro-sinistra', weight: 1, subject: 'campo' } },
    { id: 'equidistanza', label: 'Resta equidistante', effects: { party: { support: 2 }, stats: { influence: -1 } } }] },
  { id: 'audizioni', category: 'parlamento', weight: 1.5, cooldown: 10, when: sit => sit.seat && sit.signals.openLawInCommission, title: 'Audizioni in commissione su “{lawTitle}”', body: 'Esperti, sindacati e imprese sfilano in commissione: le loro osservazioni possono cambiare il testo.', defaultChoice: 'assente', choices: [
    { id: 'studia', label: 'Prepara domande e proposte di modifica', cost: { ap: 1 }, effects: { stats: { reputation: 2, experience: 2 }, group: { support: 2 } } },
    { id: 'imprese', label: 'Dai spazio alle richieste delle imprese', effects: { relations: { business: 4, unions: -2 } } },
    { id: 'assente', label: 'Lascia fare ai colleghi', effects: { stats: { experience: -0.5 } } }] },
  { id: 'fiducia-dissenso', category: 'parlamento', weight: 1.5, cooldown: 16, when: sit => sit.seat && sit.inMajority && (sit.signals.stability ?? 60) < 50, title: 'Il governo pone la fiducia: nel tuo gruppo c’è chi non ci sta', body: 'Un provvedimento divide la maggioranza: votare la fiducia significa ingoiare il testo, votare contro può aprire la crisi.', defaultChoice: 'vota', choices: [
    { id: 'vota', label: 'Vota la fiducia per lealtà', effects: { group: { support: 3 }, government: { stability: 3 }, stats: { popularity: -0.5 } }, memory: { kind: 'lealta', text: 'Fiducia votata in un momento difficile', weight: 0.8 } },
    { id: 'contro', label: 'Vota contro e rivendica la coerenza', effects: { stats: { notoriety: 3, reputation: 1 }, group: { support: -6 }, government: { stability: -8 } }, memory: { kind: 'voto', text: 'Voto contro la fiducia al governo', weight: 1.5, tone: 'bad', subject: 'maggioranza' } },
    { id: 'esci', label: 'Esci dall’Aula', effects: { group: { support: -2 }, government: { stability: -2 } } }] },
  { id: 'contromanovra', category: 'parlamento', weight: 1, cooldown: 26, when: sit => sit.seat && sit.governing && !sit.inMajority && sit.signals.autumn, title: 'L’opposizione prepara la contromanovra', body: 'Mentre il governo scrive la legge di bilancio, l’opposizione presenta la sua alternativa: serve qualcuno che ci metta la faccia.', defaultChoice: 'firma', choices: [
    { id: 'guida', label: 'Guida la stesura della contromanovra', cost: { ap: 2, capital: 2 }, effects: { stats: { notoriety: 3, reputation: 2, experience: 2 } } },
    { id: 'firma', label: 'Firma il documento del gruppo', effects: { group: { support: 1 } } }] },
  { id: 'banca-territorio', category: 'economia', weight: 0.6, cooldown: 40, rare: true, when: sit => (sit.signals.spread ?? 130) > 170, pickRegion: 'economia', title: 'Una banca del territorio in difficoltà in {region2}', body: 'Risparmiatori in fila agli sportelli di un istituto simulato: la vigilanza valuta un salvataggio.', onRaise: { shock: { region: '{region2}', indicator: 'economia', delta: -4, trust: -1 } }, defaultChoice: 'prudenza', choices: [
    { id: 'risparmiatori', label: 'Chiedi tutele per i piccoli risparmiatori', effects: { stats: { popularity: 2.5 }, relations: { business: -2 } } },
    { id: 'salvataggio', label: 'Sostieni un salvataggio con fondi pubblici', cost: { capital: 3 }, effects: { relations: { business: 5 }, stats: { popularity: -2 } }, memory: { kind: 'decisione', text: 'Salvataggio pubblico di una banca del territorio', weight: 1.2, tone: 'bad' } },
    { id: 'prudenza', label: 'Invita alla prudenza e lascia decidere la vigilanza', effects: { stats: { reputation: 1 } } }] },
  { id: 'premio-legalita', category: 'opportunita', positive: true, weight: 0.8, cooldown: 40, when: sit => sit.role.local || sit.role.regional, title: 'Un premio per il progetto sulla legalità di {municipality}', body: 'Scuole e associazioni del territorio vengono premiate per un progetto a cui hai contribuito.', defaultChoice: 'ringrazia', choices: [
    { id: 'rilancia', label: 'Rilancia il progetto in tutta la regione', cost: { ap: 1 }, effects: { stats: { reputation: 2.5, notoriety: 1.5 }, relations: { civic: 4 } } },
    { id: 'ringrazia', label: 'Ringrazia e lascia la scena alle scuole', effects: { stats: { reputation: 1.5 } } }] },
  { id: 'fondi-europei', when: sit => localOffice(sit) || sit.seat || sit.role.europarl, category: 'opportunita', positive: true, weight: 1, cooldown: 26, title: 'Fondi europei per un progetto in {region}', body: 'Un bando europeo può finanziare un’opera attesa da anni, ma servono progetti pronti e tempi certi.', defaultChoice: 'segnala', choices: [
    { id: 'squadra', label: 'Metti al lavoro una squadra di progettisti', cost: { funds: 500, ap: 1 }, later: { weeks: 12, outcomes: [
      { chance: 0.6, label: 'Il progetto è finanziato: cantieri in arrivo', effects: { stats: { reputation: 3, popularity: 2 } }, memory: { kind: 'legge', text: 'Fondi europei ottenuti per {region}', weight: 1 } },
      { chance: 0.4, label: 'Il bando sfuma per un errore di forma', effects: { stats: { reputation: -1.5 } } }] } },
    { id: 'segnala', label: 'Segnala il bando ai comuni', effects: { relations: { civic: 2 } } }] },
  { id: 'crollo-sondaggi', category: 'crisi', weight: 3, cooldown: 12, when: sit => sit.party && sit.pollTrend <= -1, title: '{party} perde terreno nei sondaggi', body: 'Un mese di calo continuo, non un’oscillazione del campione: militanti inquieti, avversari all’attacco, giornali a caccia di responsabili.', defaultChoice: 'minimizza', choices: [
    { id: 'rilancio', label: 'Rilancia con una proposta forte', cost: { ap: 1, capital: 2 }, effects: { stats: { notoriety: 2 } }, special: 'world-stance-proposal' },
    { id: 'autocritica', label: 'Fai autocritica davanti agli iscritti', effects: { party: { support: 3 }, stats: { reputation: 1, notoriety: -1 } } },
    { id: 'minimizza', label: 'Minimizza: sono solo sondaggi', effects: { party: { support: -2 } } }] },
  { id: 'exploit-sondaggi', category: 'opportunita', positive: true, weight: 2, cooldown: 12, when: sit => sit.party && sit.pollTrend >= 1, title: '{party} vola nei sondaggi', body: 'Un mese di crescita continua attira nuovi iscritti, ma anche attenzione e attacchi.', defaultChoice: 'prudenza', choices: [
    { id: 'capitalizza', label: 'Capitalizza: campagna di tesseramento', cost: { funds: 400 }, effects: { party: { support: 3 }, org: { members: 60 } } },
    { id: 'prudenza', label: 'Mantieni un profilo prudente', effects: { stats: { reputation: 1 } } }] },
  { id: 'inchiesta-appalti', family: 'inchiesta', category: 'scandalo', weight: 0.7, cooldown: 40, rare: true, when: sit => sit.role.mayor || sit.role.regional, title: 'Inchiesta sugli appalti a {municipality}', body: 'La procura indaga su alcuni affidamenti dell’amministrazione (vicenda simulata): non sei indagato, ma la tua giunta è sotto i riflettori.', defaultChoice: 'attendi', choices: [
    { id: 'trasparenza', label: 'Pubblica tutti gli atti e collabora', cost: { ap: 1 }, effects: { stats: { reputation: 2.5 }, relations: { media: 3 } } },
    { id: 'rimuovi', label: 'Rimuovi i dirigenti coinvolti', effects: { stats: { reputation: 1 }, relations: { civic: -2 } } },
    { id: 'attendi', label: 'Attendi l’esito dell’indagine', effects: { stats: { reputation: -1.5 } }, later: { weeks: 8, chance: 0.4, hint: 'L’inchiesta potrebbe allargarsi', label: 'L’inchiesta si allarga ad altri appalti', effects: { stats: { reputation: -4 } }, memory: { kind: 'scandalo', text: 'Inchiesta sugli appalti durante la tua amministrazione', weight: 1.5 } } }] },
  { id: 'grande-evento', when: sit => territorial(sit), category: 'territorio', weight: 0.3, cooldown: 80, rare: true, unique: true, pickRegion: 'turismo', title: 'L’Italia si candida a un grande evento internazionale', body: 'Una candidatura a un evento sportivo internazionale (simulato) può portare investimenti in {region2}, o sprechi.', defaultChoice: 'prudenza', choices: [
    { id: 'sostieni', label: 'Sostieni la candidatura', cost: { capital: 3 }, effects: { stats: { notoriety: 3 } }, later: { weeks: 20, outcomes: [
      { chance: 0.55, label: 'Candidatura vinta: cantieri e turisti', effects: { stats: { popularity: 3, reputation: 2 } } },
      { chance: 0.45, label: 'Candidatura persa tra polemiche sui costi', effects: { stats: { reputation: -2 } } }] } },
    { id: 'prudenza', label: 'Chiedi prima un piano dei costi', effects: { stats: { reputation: 1 } } }] },
  { id: 'patto-territoriale', category: 'territorio', weight: 1.2, cooldown: 30, when: sit => sit.role.local || sit.role.regional, title: 'I sindaci chiedono un patto per il territorio', body: 'Comuni, associazioni e imprese chiedono una linea comune su servizi, lavoro e infrastrutture.', defaultChoice: 'rinvia', choices: [
    { id: 'tavolo', label: 'Apri un tavolo permanente', cost: { ap: 1, capital: 2 }, effects: { relations: { civic: 5, business: 3 }, stats: { reputation: 1.5 }, permanent: { territorioImpegno: 1 } }, later: { weeks: 12, outcomes: [
      { chance: 0.6, label: 'Il patto produce un progetto condiviso', effects: { stats: { popularity: 2 }, relations: { civic: 3 } }, memory: { kind: 'promessa-mantenuta', text: 'Patto territoriale mantenuto' } },
      { chance: 0.4, label: 'I partner litigano sulla ripartizione dei fondi', effects: { stats: { reputation: -1 }, relations: { civic: -3 } } }] } },
    { id: 'solo-regione', label: 'Porta tutto in Regione', effects: { stats: { influence: 2 }, relations: { civic: -1 } }, memory: { kind: 'decisione', text: 'Patto territoriale centralizzato in Regione' } },
    { id: 'rinvia', label: 'Rinvia dopo le elezioni', effects: { stats: { popularity: -1 } }, later: { weeks: 8, chance: 0.6, hint: 'I sindaci potrebbero organizzarsi senza di te', label: 'Nasce un coordinamento civico contro il rinvio', effects: { relations: { civic: -4 }, stats: { popularity: -2 } } } }] },
  { id: 'inchiesta-social', family: 'inchiesta', category: 'media', weight: 1, cooldown: 24, when: sit => sit.stats.notoriety >= 30, title: 'Un dossier sui social divide la tua maggioranza', body: 'Un video montato da un avversario riapre una vecchia polemica: la risposta può chiarire o alimentare la storia.', defaultChoice: 'silenzio', choices: [
    { id: 'spiega', label: 'Pubblica fonti e cronologia', cost: { ap: 1 }, effects: { stats: { reputation: 1 }, relations: { media: 2 }, permanent: { mediaTrasparenza: 1 } }, later: { weeks: 6, chance: 0.65, hint: 'La trasparenza può chiudere la polemica', label: 'Il dossier perde forza dopo le verifiche', effects: { stats: { reputation: 1.5 } } } },
    { id: 'attacca', label: 'Attacca chi ha diffuso il video', effects: { stats: { notoriety: 3, reputation: -1 }, relations: { media: -3 } }, memory: { kind: 'scandalo', text: 'Scontro social con gli avversari' } },
    { id: 'silenzio', label: 'Non amplificare la polemica', effects: { stats: { notoriety: -1 } }, later: { weeks: 4, chance: 0.45, hint: 'La polemica potrebbe tornare', label: 'Il video torna durante un’intervista', effects: { stats: { reputation: -2 } } } }] },
  { id: 'frattura-alleanza', category: 'partito', weight: 1, cooldown: 36, when: sit => sit.party && sit.signals.hostileCurrents >= 1, exclusive: 'leadership', title: 'Una corrente minaccia di rompere', body: 'Una corrente chiede candidati, linea e garanzie: ignorarla può aprire una crisi di leadership.', defaultChoice: 'lascia', choices: [
    { id: 'mediazione', label: 'Concedi una mediazione pubblica', cost: { capital: 3 }, effects: { org: { cohesion: 5 }, party: { support: 2 }, relations: { otherCurrents: 4 }, permanent: { alleanzaInterna: 1 } }, later: { weeks: 10, outcomes: [
      { chance: 0.5, label: 'La corrente rientra nella linea', effects: { org: { cohesion: 4 }, party: { support: 2 } } },
      { chance: 0.5, label: 'La corrente usa la concessione per chiedere di più', effects: { org: { cohesion: -3 }, party: { support: -2 } } }] } },
    { id: 'disciplina', label: 'Impone la disciplina', effects: { org: { discipline: 8, cohesion: -5 }, party: { support: -3 }, memory: { kind: 'epurazione', text: 'Disciplina imposta alla corrente dissidente' } } },
    { id: 'lascia', label: 'Lascia che rompano', effects: { org: { cohesion: -8 }, party: { support: -4 } }, followUp: { id: 'sfiducia-interna', weeks: 3, chance: 0.7 } }] },
  { id: 'fiducia-territorio', category: 'parlamento', weight: 0.8, cooldown: 40, when: sit => sit.seat && sit.signals.memoryPressure >= 2, title: 'Il gruppo chiede conto delle promesse', body: 'Una vecchia decisione torna in Aula: alleati e territori vogliono sapere se manterrai la parola.', defaultChoice: 'rinvia', choices: [
    { id: 'rendiconto', label: 'Presenta un rendiconto pubblico', cost: { ap: 1 }, effects: { stats: { reputation: 1.5 }, group: { support: 2 }, permanent: { rendiconti: 1 } }, memory: { kind: 'promessa-mantenuta', text: 'Rendiconto pubblico delle promesse' } },
    { id: 'nuova-promessa', label: 'Annuncia un nuovo impegno', effects: { stats: { popularity: 1 } }, later: { weeks: 12, chance: 0.5, hint: 'La nuova promessa sarà verificata', label: 'Il gruppo presenta il conto della nuova promessa', effects: { group: { support: -5 }, stats: { reputation: -2 } }, memory: { kind: 'promessa-tradita', text: 'Nuova promessa rimasta senza seguito' } } },
    { id: 'rinvia', label: 'Rinvia il rendiconto', effects: { group: { support: -3 }, stats: { reputation: -1 } } }] },

  // These events deliberately use the existing memory, pending-chain and relationship
  // primitives: each one changes a different institution and leaves a future hook.
  { id: 'bilancio-partecipato', family: 'bilancio', category: 'territorio', weight: 1.1, cooldown: 32, memoryKinds: ['tasse', 'tagli'], when: sit => sit.role.local || sit.role.regional, title: 'Il bilancio partecipato divide {municipality}', body: 'Comitati e associazioni chiedono di decidere insieme dove spendere le poche risorse rimaste. Le vecchie tasse e i tagli tornano nel confronto.', defaultChoice: 'rinvia', choices: [
    { id: 'apri', label: 'Apri il bilancio ai cittadini', cost: { ap: 1 }, effects: { relations: { civic: 5 }, stats: { reputation: 1, popularity: 1 }, permanent: { bilancioPartecipato: 1 } }, later: { weeks: 8, outcomes: [
      { chance: 0.65, label: 'Un progetto civico entra nel bilancio', effects: { stats: { popularity: 2 }, relations: { civic: 3 } }, memory: { kind: 'promessa-mantenuta', text: 'Bilancio partecipato realizzato a {municipality}' } },
      { chance: 0.35, label: 'Le associazioni litigano sui criteri', effects: { stats: { reputation: -1 }, relations: { civic: -3 } } }], cascade: { weeks: 4, label: 'Rendiconto del bilancio partecipato', chance: 0.75, effects: { stats: { reputation: 1 } }, memory: { kind: 'decisione', text: 'Rendiconto del bilancio partecipato' } } } },
    { id: 'tecnico', label: 'Affida la scelta ai tecnici', effects: { stats: { reputation: 1 }, relations: { civic: -2 }, permanent: { bilancioTecnico: 1 } }, memory: { kind: 'decisione', text: 'Bilancio affidato ai tecnici' } },
    { id: 'rinvia', label: 'Rinvia dopo l’approvazione', effects: { stats: { popularity: -1 }, relations: { civic: -2 } }, later: { weeks: 6, label: 'I comitati organizzano un presidio', chance: 0.55, effects: { stats: { popularity: -2 }, relations: { civic: -3 } }, memory: { kind: 'crisi-aperta', text: 'Bilancio partecipato rinviato' } } }] },
  { id: 'patto-competenze', category: 'partito', weight: 1, cooldown: 34, memoryKinds: ['alleanza', 'alleanza-rotta', 'epurazione'], when: sit => sit.member && sit.signals.hostileCurrents >= 1, title: 'Una corrente propone un patto sulle competenze', body: '{currentA} offre tregua in cambio di deleghe e una regola chiara per le candidature. È un accordo utile oggi, ma crea dipendenze per il prossimo congresso.', defaultChoice: 'rifiuta', choices: [
    { id: 'firma', label: 'Firma il patto e distribuisci deleghe', cost: { capital: 2 }, effects: { relations: { currentA: 5, otherCurrents: 2 }, party: { support: 2 }, org: { cohesion: 4 }, permanent: { pattoCompetenze: 1 } }, later: { weeks: 14, outcomes: [
      { chance: 0.55, label: 'La corrente rispetta la tregua', effects: { org: { cohesion: 4 }, party: { support: 2 } }, memory: { kind: 'alleanza', text: 'Patto sulle competenze rispettato' } },
      { chance: 0.45, label: 'La corrente usa le deleghe per preparare una sfida', effects: { org: { cohesion: -5 }, party: { support: -2 } }, memory: { kind: 'alleanza-rotta', text: 'Patto sulle competenze rotto dalla corrente' } }] } },
    { id: 'regola', label: 'Scrivi una regola uguale per tutti', cost: { ap: 1 }, effects: { org: { cohesion: 2 }, party: { support: 1 }, relations: { otherCurrents: 3 }, permanent: { regolaCandidature: 1 } }, memory: { kind: 'decisione', text: 'Regola comune per le candidature interne' } },
    { id: 'rifiuta', label: 'Rifiuta ogni spartizione', effects: { party: { support: -2 }, org: { cohesion: -4 }, relations: { currentA: -6 } }, later: { weeks: 10, label: 'La corrente apre una campagna interna', chance: 0.6, effects: { org: { conflicts: 12, cohesion: -3 }, party: { support: -3 } }, memory: { kind: 'crisi-aperta', text: 'Campagna interna della corrente dissidente' } } }] },
  { id: 'emendamento-sociale', category: 'parlamento', weight: 1.3, cooldown: 18, memoryKinds: ['voto', 'lealta'], when: sit => sit.seat && sit.signals.openLawInCommission, title: 'Un emendamento sociale mette alla prova il gruppo', body: 'Un emendamento su casa e servizi può cambiare il testo di {lawTitle}. Il gruppo chiede disciplina, i territori chiedono coraggio.', defaultChoice: 'ritira', choices: [
    { id: 'media', label: 'Media tra il gruppo e i territori', cost: { ap: 1 }, effects: { group: { support: 2 }, relations: { civic: 2 }, stats: { reputation: 1 } }, later: { weeks: 6, label: 'Il relatore recepisce la mediazione', chance: 0.7, effects: { group: { support: 2 }, stats: { reputation: 1 } }, memory: { kind: 'legge', text: 'Mediazione su un emendamento sociale' } } },
    { id: 'vota', label: 'Vota l’emendamento anche contro il gruppo', effects: { stats: { notoriety: 2, reputation: 1 }, group: { support: -5 }, relations: { civic: 3 } }, memory: { kind: 'dissenso', text: 'Dissenso su un emendamento sociale', tone: 'neutral' }, followUp: { id: 'fiducia-dissenso', weeks: 5, chance: 0.45, causes: ['emendamento-sociale'] } },
    { id: 'ritira', label: 'Chiedi di ritirare l’emendamento', effects: { group: { support: 3 }, relations: { civic: -3 }, stats: { reputation: -1 } }, memory: { kind: 'voto', text: 'Emendamento sociale ritirato per disciplina di gruppo', tone: 'bad' } }] },
  { id: 'commissione-inchiesta', category: 'parlamento', weight: 0.9, cooldown: 44, when: sit => sit.seat && sit.signals.memoryPressure >= 1.5, title: 'Si propone una commissione d’inchiesta', body: 'Una vecchia vicenda torna in Aula: l’opposizione vuole una commissione, la maggioranza teme un processo mediatico.', defaultChoice: 'trasparenza', choices: [
    { id: 'trasparenza', label: 'Vota a favore e pubblica gli atti', effects: { group: { support: -2 }, stats: { reputation: 2 }, relations: { media: 3 }, permanent: { trasparenzaParlamentare: 1 } }, later: { weeks: 18, outcomes: [
      { chance: 0.6, label: 'La commissione chiarisce le responsabilità', effects: { stats: { reputation: 3 }, group: { support: 1 } }, memory: { kind: 'legge', text: 'Commissione d’inchiesta conclusa con trasparenza' } },
      { chance: 0.4, label: 'La commissione diventa una guerra di dossier', effects: { stats: { reputation: -2 }, relations: { media: -2 } }, memory: { kind: 'scandalo', text: 'Commissione d’inchiesta trasformata in guerra di dossier' } }] } },
    { id: 'chiudi', label: 'Chiedi di chiudere la vicenda', effects: { group: { support: 3 }, stats: { reputation: -2 }, relations: { media: -2 } }, memory: { kind: 'decisione', text: 'Vicenda parlamentare chiusa senza commissione', tone: 'bad' } }] },
  { id: 'rimpasto-territoriale', category: 'governo', weight: 1, cooldown: 30, when: sit => sit.premier && sit.signals.ministers >= 2 && (sit.signals.memoryPressure >= 1 || sit.signals.stability < 50), title: 'I territori chiedono un rimpasto', body: 'Sindaci e alleati sostengono che il Governo abbia dimenticato {region}. Un rimpasto può ricucire, ma ogni poltrona persa lascia un alleato scontento.', defaultChoice: 'deleghe', choices: [
    { id: 'deleghe', label: 'Redistribuisci le deleghe', effects: { government: { stability: 4 }, relations: { civic: 3 }, stats: { influence: 1 } }, later: { weeks: 8, label: 'Il nuovo assetto deve dimostrare di funzionare', outcomes: [
      { chance: 0.6, label: 'La squadra accelera i dossier', effects: { stats: { reputation: 2 }, relations: { civic: 2 }, government: { stability: 2 } }, memory: { kind: 'lealta', text: 'Rimpasto usato per ricucire con i territori' } },
      { chance: 0.4, label: 'Gli esclusi aprono una fronda', effects: { government: { stability: -6 }, relations: { leadership: -3 } }, memory: { kind: 'crisi-governo', text: 'Rimpasto che apre una fronda nella maggioranza' } }] } },
    { id: 'resisti', label: 'Difendi la squadra attuale', effects: { government: { stability: -3 }, stats: { reputation: 1 }, relations: { civic: -2 }, permanent: { squadraStabile: 1 } }, memory: { kind: 'decisione', text: 'Squadra di governo difesa senza rimpasto' } },
    { id: 'prometti', label: 'Prometti un cambio dopo il bilancio', effects: { stats: { popularity: 1 }, government: { stability: -1 } }, later: { weeks: 10, label: 'Gli alleati presentano il conto della promessa', chance: 0.65, effects: { government: { stability: -5 }, relations: { leadership: -4 } }, memory: { kind: 'promessa-tradita', text: 'Promessa di rimpasto rimasta senza seguito' } } }] },
  { id: 'inchiesta-fondi', family: 'inchiesta', category: 'media', weight: 0.8, cooldown: 38, when: sit => sit.stats.notoriety >= 35 && sit.signals.memoryPressure >= 1, title: 'Un’inchiesta sui fondi riapre una vecchia promessa', body: 'Un podcast ricostruisce chi ha finanziato il progetto annunciato anni fa. La vicenda è simulata, ma le fonti circolano già tra i giornalisti.', defaultChoice: 'silenzio', choices: [
    { id: 'documenti', label: 'Pubblica contratti e ricevute', cost: { ap: 1 }, effects: { relations: { media: 4 }, stats: { reputation: 2 }, permanent: { archivioAperto: 1 } }, later: { weeks: 5, label: 'Le verifiche sul progetto', outcomes: [
      { chance: 0.7, label: 'Le carte chiudono la polemica', effects: { stats: { reputation: 2 } }, memory: { kind: 'promessa-mantenuta', text: 'Documentazione pubblicata sui fondi' } },
      { chance: 0.3, label: 'Manca un allegato e la storia si riapre', effects: { stats: { reputation: -2 }, relations: { media: -2 } }, memory: { kind: 'scandalo', text: 'Allegato mancante nell’inchiesta sui fondi' } }] } },
    { id: 'attacca', label: 'Accusa il podcast di essere fazioso', effects: { stats: { notoriety: 2, reputation: -1 }, relations: { media: -4 } }, memory: { kind: 'scandalo', text: 'Attacco ai giornalisti sull’inchiesta dei fondi', weight: 1.2 } },
    { id: 'silenzio', label: 'Lascia parlare gli avvocati', effects: { stats: { reputation: -1 } }, later: { weeks: 7, label: 'Nuove domande sui fondi', chance: 0.5, effects: { stats: { reputation: -2 } }, memory: { kind: 'ritorno', text: 'L’inchiesta sui fondi ritorna dopo il silenzio' } } }] },
  { id: 'accordo-imprese-verdi', category: 'economia', positive: true, weight: 1, cooldown: 42, when: sit => sit.role.regional || sit.premier, title: 'Le imprese propongono un accordo verde', body: 'Un consorzio industriale offre investimenti e formazione in cambio di tempi certi sulle autorizzazioni.', defaultChoice: 'rifiuta', choices: [
    { id: 'accordo', label: 'Firma un accordo con clausole sociali', cost: { capital: 2 }, effects: { relations: { business: 5, unions: 2 }, stats: { reputation: 1.5 }, permanent: { accordoVerde: 1 } }, later: { weeks: 16, outcomes: [
      { chance: 0.65, label: 'Arrivano investimenti e nuovi posti', effects: { stats: { popularity: 2, reputation: 2 }, relations: { business: 3 }, funds: 500 }, memory: { kind: 'legge', text: 'Accordo verde con clausole sociali rispettato' } },
      { chance: 0.35, label: 'I cantieri ritardano e i sindacati protestano', effects: { stats: { reputation: -1 }, relations: { unions: -4, business: -2 } }, memory: { kind: 'promessa-tradita', text: 'Accordo verde rimasto indietro' } }] } },
    { id: 'gara', label: 'Metti tutto a gara pubblica', effects: { stats: { reputation: 2 }, relations: { business: -1 }, permanent: { garaTrasparente: 1 } }, memory: { kind: 'decisione', text: 'Investimenti verdi assegnati con gara pubblica' } },
    { id: 'rifiuta', label: 'Rifiuta il patto per prudenza', effects: { relations: { business: -3 }, stats: { notoriety: -1 } }, later: { weeks: 12, label: 'Le imprese spostano il progetto altrove', chance: 0.6, effects: { stats: { popularity: -2 }, relations: { business: -2 } } } }] },
  { id: 'costo-vita', family: 'costo-vita', category: 'sociale', weight: 1.8, cooldown: 20, when: sit => sit.signals.spread > 170 || sit.signals.memoryPressure >= 2, title: 'Il costo della vita entra nell’agenda', body: 'Famiglie e piccoli esercenti chiedono una risposta agli aumenti. Le promesse passate sul potere d’acquisto sono ancora ricordate.', defaultChoice: 'mercato', choices: [
    { id: 'misure', label: 'Proponi misure mirate per i redditi bassi', cost: { capital: 2 }, effects: { stats: { popularity: 2, reputation: 1 }, relations: { civic: 3 }, permanent: { protezioneRedditi: 1 } }, later: { weeks: 9, label: 'Verifica delle misure sul costo della vita', outcomes: [
      { chance: 0.55, label: 'Gli aiuti arrivano senza sprechi', effects: { stats: { reputation: 2 }, relations: { civic: 2 } }, memory: { kind: 'promessa-mantenuta', text: 'Misure sul costo della vita attuate' } },
      { chance: 0.45, label: 'Le coperture non bastano', effects: { stats: { popularity: -2, reputation: -1 }, relations: { civic: -2 } }, memory: { kind: 'promessa-tradita', text: 'Misure sul costo della vita senza coperture sufficienti' } }] } },
    { id: 'mercato', label: 'Lascia agire il mercato', effects: { stats: { reputation: 1, popularity: -2 }, relations: { civic: -2 }, permanent: { lineaMercato: 1 } }, memory: { kind: 'decisione', text: 'Risposta al costo della vita affidata al mercato' } },
    { id: 'tavolo', label: 'Convoca imprese e sindacati', cost: { ap: 1 }, effects: { relations: { business: 2, unions: 2 }, stats: { influence: 1 } }, followUp: { id: 'sindacati-vertenza', weeks: 4, chance: 0.45, causes: ['costo-vita'] } }] },
  { id: 'elezioni-alleanze', family: 'coalizione', category: 'elezioni', weight: 1.2, cooldown: 36, memoryKinds: ['alleanza', 'alleanza-rotta', 'vittoria-elettorale', 'sconfitta-elettorale'], when: sit => sit.party && (sit.signals.electionSoon || sit.campaignActive), title: 'Le alleanze elettorali chiedono una scelta', body: 'Un partner propone una lista comune: la memoria delle ultime alleanze pesa più dei sondaggi.', defaultChoice: 'rinvia', choices: [
    { id: 'coalizione', label: 'Costruisci una coalizione programmatica', cost: { capital: 3 }, effects: { party: { support: 2 }, stats: { influence: 2 }, relations: { civic: 2 }, permanent: { coalizioneProgrammatica: 1 } }, later: { weeks: 10, outcomes: [
      { chance: 0.6, label: 'La coalizione presenta una lista credibile', effects: { stats: { popularity: 3 }, party: { support: 2 } }, memory: { kind: 'alleanza', text: 'Coalizione elettorale costruita su un programma' } },
      { chance: 0.4, label: 'I partner litigano sulle candidature', effects: { stats: { reputation: -1 }, party: { support: -3 }, relations: { leadership: -2 } }, memory: { kind: 'alleanza-rotta', text: 'Coalizione elettorale rotta sulle candidature' } }] } },
    { id: 'soli', label: 'Corri da solo', effects: { party: { support: 2 }, stats: { notoriety: 2 }, relations: { civic: -2 }, permanent: { corsaAutonoma: 1 } }, memory: { kind: 'decisione', text: 'Corsa elettorale autonoma' } },
    { id: 'rinvia', label: 'Rinvia l’accordo dopo i sondaggi', effects: { stats: { influence: -1 } }, later: { weeks: 5, label: 'Il partner chiude con un altro partito', chance: 0.65, effects: { party: { support: -3 }, stats: { popularity: -1 } }, memory: { kind: 'alleanza-rotta', text: 'Accordo elettorale perso per un rinvio' } } }] },
  { id: 'opportunita-carriera', category: 'carriera', positive: true, weight: 0.9, cooldown: 48, when: sit => sit.stats.reputation >= 65 && sit.stats.influence >= 45 && (sit.seat || sit.role.regional), title: 'Una fondazione ti offre una responsabilità nazionale', body: 'Un incarico di studio può aumentare la tua influenza, ma rischia di sottrarre tempo al territorio e al partito.', defaultChoice: 'territorio', choices: [
    { id: 'accetta', label: 'Accetta e delega parte del lavoro locale', cost: { ap: 1 }, effects: { stats: { influence: 3, notoriety: 2 }, relations: { leadership: -1, civic: -1 }, permanent: { reteNazionale: 1 } }, later: { weeks: 14, label: 'Il primo rapporto della fondazione', outcomes: [
      { chance: 0.65, label: 'Il rapporto diventa una proposta di legge', effects: { stats: { reputation: 3, influence: 2 }, group: { support: 2 } }, memory: { kind: 'legge', text: 'Rapporto nazionale trasformato in proposta' } },
      { chance: 0.35, label: 'Il territorio lamenta l’assenza', effects: { stats: { popularity: -2 }, relations: { civic: -3 } }, memory: { kind: 'ritorno', text: 'Incarico nazionale pagato dal territorio' } }] } },
    { id: 'territorio', label: 'Rifiuta per restare nel territorio', effects: { stats: { popularity: 2, reputation: 1 }, relations: { civic: 3 }, permanent: { radicamentoLocale: 1 } }, memory: { kind: 'lealta', text: 'Incarico nazionale rifiutato per il territorio' } }] },
  { id: 'opportunita-media', category: 'opportunita', positive: true, weight: 1.1, cooldown: 28, when: sit => sit.stats.reputation >= 55 && sit.stats.notoriety < 65, title: 'Un’inchiesta collaborativa ti offre spazio', body: 'Una redazione propone un dossier sui servizi pubblici: visibilità e controllo reciproco possono cambiare la percezione del tuo lavoro.', defaultChoice: 'controllo', choices: [
    { id: 'collabora', label: 'Collabora con dati verificabili', cost: { ap: 1 }, effects: { stats: { notoriety: 2, reputation: 1.5 }, relations: { media: 4 }, permanent: { datiAperti: 1 } }, later: { weeks: 7, label: 'Il dossier sui servizi pubblici', outcomes: [
      { chance: 0.7, label: 'Il dossier mostra risultati concreti', effects: { stats: { reputation: 2, popularity: 1 } }, memory: { kind: 'promessa-mantenuta', text: 'Dati pubblici usati per il dossier sui servizi' } },
      { chance: 0.3, label: 'Un dato incompleto alimenta una polemica', effects: { stats: { reputation: -2 }, relations: { media: -2 } }, memory: { kind: 'scandalo', text: 'Dato incompleto nel dossier sui servizi' } }] } },
    { id: 'controllo', label: 'Concedi solo un’intervista', effects: { stats: { notoriety: 1 }, relations: { media: 1 } } },
    { id: 'rifiuta', label: 'Rifiuta per proteggere i dati', effects: { stats: { reputation: -1 }, relations: { media: -2 } }, memory: { kind: 'decisione', text: 'Dossier sui servizi rifiutato per prudenza' } }] },
  // ---- Master Upgrade: decisions that are born from the situation of the career (a party in tension, an ally's ultimatum, a weak service, a text that does not move, a late dossier, falling polls) ----
  { id: 'scontro-nomina-interna', when: sit => sit.party && (sit.founder || sit.game.party.rank >= 2) && (sit.game.party.org?.cohesion ?? 100) < 50, family: 'rivalita-interna', category: 'partito', cooldown: 14, weight: 1.6, title: 'Scontro su una nomina interna', body: 'La coesione del partito è bassa e una nomina contesa divide il direttivo: due aree chiedono lo stesso incarico.', defaultChoice: 'rinvia', choices: [
    { id: 'mediazione', label: 'Cerca una mediazione tra le aree', cost: { ap: 1, capital: 1 }, effects: { org: { cohesion: 3, conflicts: -6 }, party: { support: 1 } }, risk: { chance: 0.25, label: 'La mediazione scontenta entrambe le aree', effects: { org: { cohesion: -2 }, stats: { influence: -0.4 } } } },
    { id: 'impone', label: 'Imponi la tua scelta', cost: { capital: 2 }, effects: { stats: { influence: 1 }, org: { discipline: 4, cohesion: -2, conflicts: 6 } }, later: { weeks: 4, chance: 0.5, hint: 'L’area esclusa potrebbe farsi sentire', label: 'L’area esclusa alza la voce sui giornali', effects: { party: { support: -2 }, stats: { reputation: -0.8 } } } },
    { id: 'rinvia', label: 'Rinvia la decisione', effects: { org: { cohesion: -1.5, conflicts: 4 } }, later: { weeks: 3, chance: 0.4, hint: 'Il rinvio potrebbe aprire una crisi', label: 'Il rinvio logora il direttivo', effects: { org: { cohesion: -2 }, party: { support: -1 } } } }] },
  { id: 'ultimatum-alleato', when: sit => sit.secretary && (sit.signals?.electionSoon || sit.game.elections.some(item => item.status === 'open')), family: 'coalizione', category: 'relazioni', cooldown: 20, weight: 1.4, title: 'Un alleato pone un ultimatum sulle liste', body: 'Un partito alleato chiede più posti sicuri in cambio dell’accordo: o cedi qualcosa o rischi di correre diviso.', defaultChoice: 'rifiuta', choices: [
    { id: 'cedi', label: 'Concedi due collegi sicuri', cost: { capital: 1 }, effects: { prep: 1.5, org: { cohesion: -1.5 }, party: { support: -1 } } },
    { id: 'tratta', label: 'Apri una trattativa', cost: { ap: 1, capital: 2 }, effects: { stats: { influence: 0.6 } }, outcomes: [{ chance: 0.55, label: 'Si chiude un accordo equilibrato', effects: { prep: 2, org: { cohesion: 1 } } }, { chance: 0.45, label: 'L’alleato rompe e corre da solo', effects: { prep: -1.5, stats: { reputation: -0.8 } } }] },
    { id: 'rifiuta', label: 'Rifiuta e vai da solo', effects: { stats: { notoriety: 1 }, prep: -2, org: { cohesion: 1 } } }] },
  { id: 'petizione-servizio', when: sit => territorial(sit) && Boolean(sit.home) && Math.min(...Object.values(sit.home).filter(Number.isFinite)) < 42, family: 'protesta', category: 'territorio', cooldown: 10, weight: 1.5, title: 'Una petizione sul servizio più debole', body: 'Associazioni e residenti consegnano mille firme: il servizio del territorio che funziona peggio non regge più.', defaultChoice: 'ignora', choices: [
    { id: 'incontra', label: 'Ricevi i promotori e prendi un impegno', cost: { ap: 1 }, effects: { stats: { popularity: 1.5, reputation: 0.4 }, relations: { civic: 4 } }, later: { weeks: 8, chance: 0.6, hint: 'Tra qualche settimana ti chiederanno che cosa è stato fatto', label: 'I promotori tornano a chiedere conto dell’impegno', effects: { stats: { reputation: -0.8 }, relations: { civic: -2 } } } },
    { id: 'tavolo', label: 'Apri un tavolo tecnico con gli uffici', cost: { ap: 1, funds: 100 }, effects: { stats: { reputation: 0.6 }, local: { service: 1.5 }, relations: { civic: 2 } } },
    { id: 'ignora', label: 'Lascia che la protesta si spenga', effects: { stats: { popularity: -1.2 }, relations: { civic: -3 } }, later: { weeks: 4, chance: 0.45, hint: 'Le firme potrebbero finire sui giornali', label: 'La petizione finisce in prima pagina', effects: { stats: { popularity: -1.5, reputation: -0.8 } } } }] },
  { id: 'testo-fermo-in-commissione', when: sit => sit.seat && Boolean(sit.signals?.openLawInCommission), family: 'coalizione', category: 'parlamento', cooldown: 12, weight: 1.3, title: 'Un testo che ti sta a cuore non arriva in Aula', body: 'In commissione «{lawTitle}» non viene calendarizzata: il relatore chiede di aspettare, il tuo capogruppo non ti ha risposto.', defaultChoice: 'aspetta', choices: [
    { id: 'capigruppo', label: 'Chiedi un incontro ai capigruppo', cost: { ap: 1, capital: 1 }, effects: { stats: { influence: 0.8 } }, later: { weeks: 3, chance: 0.5, hint: 'I capigruppo potrebbero riconsiderare il calendario', label: 'Il testo viene calendarizzato', effects: { stats: { influence: 0.8, reputation: 0.4 } } } },
    { id: 'mediatico', label: 'Porta il caso in conferenza stampa', cost: { funds: 100 }, effects: { stats: { notoriety: 1.5 }, relations: { media: 2 } }, risk: { chance: 0.25, label: 'Il gruppo si irrita per l’uscita pubblica', effects: { relations: { leadership: -3 } } } },
    { id: 'aspetta', label: 'Aspetta la prossima sessione', effects: { stats: { influence: -0.3 } } }] },
  { id: 'dossier-ministero-in-ritardo', when: sit => sit.governing && sit.minister && ((sit.signals?.works?.delayed ?? 0) > 0 || (sit.signals?.works?.overrun ?? 0) > 0), family: 'coalizione', category: 'parlamento', cooldown: 12, weight: 1.4, title: 'Un dossier del ministero è in ritardo', body: 'L’opera «{workTitle}» ({workRegion}) accumula {workDelay} settimane di ritardo: servono risorse o una scelta politica.', defaultChoice: 'attendi', choices: [
    { id: 'risorse', label: 'Assegna risorse e personale', cost: { capital: 1, funds: 150 }, effects: { stats: { reputation: 0.6 }, government: { stability: 1 } } },
    { id: 'riduci', label: 'Riduci la portata del provvedimento', effects: { stats: { reputation: -0.4 }, government: { stability: 0.5 } }, risk: { chance: 0.3, label: 'La maggioranza protesta per il testo ridotto', effects: { government: { stability: -1.5 } } } },
    { id: 'attendi', label: 'Attendi gli uffici', effects: { government: { stability: -0.8 } }, later: { weeks: 4, chance: 0.5, hint: 'Gli alleati potrebbero chiedere conto del ritardo', label: 'Gli alleati chiedono conto del ritardo', effects: { government: { stability: -1.5 }, stats: { reputation: -0.6 } } } }] },
  { id: 'calo-sondaggi-messaggio', when: sit => sit.party && (sit.pollTrend <= -1 || sit.pollDelta <= -1.2), family: 'rivalita-interna', category: 'media', cooldown: 10, weight: 1.5, title: 'I sondaggi calano: cambiare messaggio?', body: 'Le ultime rilevazioni mostrano un calo del partito: i dirigenti si dividono tra chi vuole correggere la comunicazione e chi chiede di tenere la linea.', defaultChoice: 'conferma', choices: [
    { id: 'correggi', label: 'Correggi il messaggio con i dirigenti', cost: { ap: 1, funds: 100 }, effects: { prep: 1.5, stats: { notoriety: 0.6 } }, risk: { chance: 0.2, label: 'La correzione viene letta come un cedimento', effects: { stats: { reputation: -0.8 } } } },
    { id: 'attacca', label: 'Passa all’attacco dei rivali', cost: { ap: 1 }, effects: { stats: { notoriety: 1.5 } }, risk: { chance: 0.35, label: 'L’attacco ti si ritorce contro', effects: { stats: { reputation: -1.5 }, party: { support: -1 } } } },
    { id: 'conferma', label: 'Conferma la linea', effects: { org: { cohesion: 1 } }, later: { weeks: 4, chance: 0.4, hint: 'Se il calo continua la linea sarà messa in discussione', label: 'La linea è messa in discussione dal direttivo', effects: { org: { cohesion: -2 }, party: { support: -1.5 } } } }] },
]);

// Forced events are raised by the situation itself rather than drawn at random.
export const FORCED_EVENTS = Object.freeze({
  espulsione: { id: 'espulsione', title: 'Il partito valuta la tua espulsione', body: 'Il sostegno interno è crollato: la segreteria apre un procedimento.', defaultChoice: 'resisti', choices: [
    { id: 'ammenda', label: 'Fai ammenda', cost: { capital: 4 }, effects: { party: { support: 12 }, relations: { leadership: 5 }, stats: { reputation: -1 } } },
    { id: 'rompi', label: 'Rompi con il partito', special: 'leave-party', effects: { stats: { notoriety: 4, influence: -2 } } },
    { id: 'resisti', label: 'Resisti', outcomes: [
      { chance: 0.5, label: 'Il procedimento si chiude con un richiamo', effects: { party: { support: 4 } } },
      { chance: 0.5, label: 'La segreteria decide l’espulsione', special: 'expel', effects: { stats: { reputation: -2 } } }] }] },
  dimissioni: { id: 'dimissioni', title: 'Richieste di dimissioni', body: 'La tua reputazione è ai minimi: stampa e alleati chiedono un passo indietro.', defaultChoice: 'resisti', choices: [
    { id: 'dimettiti', label: 'Lascia gli incarichi', special: 'resign', effects: { stats: { reputation: 6 } } },
    { id: 'resisti', label: 'Resisti', outcomes: [
      { chance: 0.55, label: 'La tempesta passa, a fatica', effects: { stats: { reputation: 3, notoriety: 2 } } },
      { chance: 0.45, label: 'Alleati e sostenitori ti abbandonano: perdi incarichi e sostegni, ma la carriera continua dal basso', special: 'career-setback' }] }] },
  finanziamento: { id: 'finanziamento', title: 'Emerge il contributo non dichiarato', body: 'Un’inchiesta giornalistica ricostruisce il finanziamento ricevuto in modo riservato.', defaultChoice: 'nega', choices: [
    { id: 'ammetti', label: 'Ammetti e restituisci', cost: { funds: 2800 }, effects: { stats: { reputation: -3 } } },
    { id: 'nega', label: 'Nega tutto', outcomes: [
      { chance: 0.4, label: 'La notizia si sgonfia', effects: { stats: { reputation: -2 } } },
      { chance: 0.6, label: 'Le prove emergono: scandalo', effects: { stats: { reputation: -8 }, relations: { leadership: -6, media: -4 } }, memory: { kind: 'scandalo', text: 'Finanziamento riservato scoperto dalla stampa', weight: 2 } }] }] }
});

// Events raised by the concrete situation (territory, finances, party, Parliament) rather than drawn at random.
export const SITUATION_EVENTS = Object.freeze({
  'sessione-bilancio': { id: 'sessione-bilancio', title: 'Si apre la sessione di bilancio per il {year}', body: 'Entro il 31 dicembre il Parlamento deve approvare la legge di bilancio: senza, si va all’esercizio provvisorio con spesa congelata e mercati nervosi.', defaultChoice: 'rinvia', choices: [
    { id: 'prepara', label: 'Prepara la manovra (sezione Governo)', special: 'budget-open' },
    { id: 'rinvia', label: 'Rinvia di qualche settimana', effects: { government: { stability: -1 } } }] },
  // The works and the European funds of the Government (project-engine): what the Prime Minister decides when a project slips, costs more, ends, or a call needs an answer.
  'progetto-sforamento': { id: 'progetto-sforamento', title: '«{project}»: i costi salgono di {amount} punti', body: 'Il cantiere in {region} sfora il preventivo: servono altri {amount} punti su {cost}. Il ministero chiede una decisione; senza, i lavori si fermano e l’impresa chiederà ancora di più (comportamento simulato).', defaultChoice: 'attendi', choices: [
    { id: 'integra', label: 'Integra i fondi dal margine di bilancio', cost: { ap: 1 }, special: 'project-integrate' },
    { id: 'ridimensiona', label: 'Ridimensiona l’opera: costa meno, rende meno', cost: { capital: 1 }, special: 'project-scale' },
    { id: 'sospendi', label: 'Sospendi i lavori e recupera una parte dell’impegno', effects: { stats: { popularity: -1.5, reputation: -0.5 } }, special: 'project-suspend' },
    { id: 'attendi', label: 'Prendi tempo', effects: {}, special: 'project-wait' }] },
  // The dossiers of the ministers (dossier-engine): a minister's objective is late and the Prime Minister decides how to help, how much time to give, or to call it off.
  'dossier-emergenza': { id: 'dossier-emergenza', title: 'Ministero {ministry}: «{dossier}» è indietro', body: 'Il dossier era partito per rimettere in sesto il settore, ma a metà del tempo il livello è fermo al {progress}% del cammino (obiettivo {goal}). Il ministro chiede un sostegno o più tempo; la scadenza è il {due}. Il risultato si legge sul Paese, non sulle promesse (comportamento simulato).', defaultChoice: 'attendi', choices: [
    { id: 'finanzia', label: 'Finanzia il dossier dal margine di bilancio', cost: { ap: 1 }, special: 'dossier-fund' },
    { id: 'rinvia', label: 'Concedi più tempo al ministro', cost: { capital: 1 }, special: 'dossier-postpone' },
    { id: 'ritira', label: 'Ritira il dossier', effects: { stats: { reputation: -0.5 } }, special: 'dossier-withdraw' },
    { id: 'attendi', label: 'Lascia che il ministro si arrangi', effects: {}, special: 'dossier-wait' }] },
  'dossier-riforma': { id: 'dossier-riforma', title: 'Ministero {ministry}: «{dossier}» non decolla', body: 'A metà del tempo, nella materia non c’è ancora un provvedimento abbastanza avanti (cammino {progress}%). Il ministro può preparare un testo, chiedere più tempo, oppure il dossier fallirà alla scadenza del {due} con un costo per lui e per la sua parte (comportamento simulato).', defaultChoice: 'attendi', choices: [
    { id: 'bozza', label: 'Fai preparare il testo al ministro e presentalo', cost: { ap: 1, capital: 1 }, special: 'dossier-draft' },
    { id: 'rinvia', label: 'Concedi più tempo al ministro', cost: { capital: 1 }, special: 'dossier-postpone' },
    { id: 'ritira', label: 'Ritira il dossier', effects: { stats: { reputation: -0.5 } }, special: 'dossier-withdraw' },
    { id: 'attendi', label: 'Aspetta', effects: {}, special: 'dossier-wait' }] },
  'progetto-ritardo': { id: 'progetto-ritardo', title: '«{project}» accumula ritardo ({delay} settimane)', body: 'L’opera in {region} è ferma alla fase «{stage}»: gare contestate, autorizzazioni, cantieri che rallentano. Ogni settimana persa riduce quel che l’opera darà ai cittadini.', defaultChoice: 'attendi', choices: [
    { id: 'commissario', label: 'Nomina un commissario straordinario', cost: { capital: 3 }, effects: { stats: { notoriety: 0.5 } }, special: 'project-commissioner' },
    { id: 'attendi', label: 'Aspetta e monitora', effects: {}, special: 'project-wait' }] },
  'progetto-completato': { id: 'progetto-completato', title: '«{project}» è pronta', body: 'L’opera in {region} è collaudata e apre ai cittadini ({areaLabel}: qualità {quality}/100{late}). Chi ci mette la faccia raccoglie il merito; chi manca viene notato.', defaultChoice: 'delega', choices: [
    { id: 'inaugura', label: 'Inaugura di persona', cost: { ap: 1 }, effects: { stats: { popularity: 2, notoriety: 1.5, reputation: 0.5 } }, special: 'project-inaugurate' },
    { id: 'delega', label: 'Lascia l’inaugurazione al ministro', effects: { stats: { popularity: 0.5 } }, special: 'project-inaugurate-light' }] },
  'bando-ue': { id: 'bando-ue', title: 'Bando europeo: {call}', body: 'Bruxelles ha aperto un bando da {amount} punti di fondi (circa {billions} miliardi di gioco) su «{call}». Per candidarsi serve una riforma recente nei settori {areas}; il bando scade tra {weeks} settimane. Se assegnato, i fondi vanno spesi in opere cofinanziate dallo Stato e rendicontati.', defaultChoice: 'attendi', choices: [
    { id: 'candidati', label: 'Candida l’Italia', cost: { capital: 2, ap: 1 }, special: 'eu-apply' },
    { id: 'attendi', label: 'Lascia correre', effects: {}, special: 'projects-open' }] },
  'ue-rendiconto': { id: 'ue-rendiconto', title: 'Rendicontazione dei fondi europei: «{call}»', body: 'Bruxelles aspetta il rendiconto delle spese sostenute: entro {weeks} settimane. Un ritardo costa una parte dei fondi e peggiora i rapporti con la Commissione.', defaultChoice: 'attendi', choices: [
    { id: 'rendiconta', label: 'Presenta il rendiconto', cost: { capital: 1, ap: 1 }, special: 'eu-report' },
    { id: 'attendi', label: 'Rimanda', effects: {} }] },
  'ue-fondi-scadenza': { id: 'ue-fondi-scadenza', title: 'Fondi europei in scadenza: «{call}»', body: 'Restano {left} punti non impegnati su «{call}» e mancano poche settimane: ciò che non è assegnato a opere torna a Bruxelles e pesa su rapporti e spread.', defaultChoice: 'attendi', choices: [
    { id: 'progetti', label: 'Apri la sezione Governo per finanziare un’opera', special: 'projects-open' },
    { id: 'attendi', label: 'Lascia correre', effects: {} }] },
  'richiesta-alleato': { id: 'richiesta-alleato', title: '{group} chiede {demand}', body: 'Un alleato della maggioranza mette sul tavolo una richiesta entro il {deadlineLabel}: se la ignori, rimetterà in discussione il sostegno al governo (comportamento simulato).', defaultChoice: 'attendi', choices: [
    { id: 'accetta', label: 'Accetta la richiesta', effects: { stats: { influence: -0.5 } }, special: 'partner-accept' },
    { id: 'tratta', label: 'Tratta: più tempo in cambio di attenzione', cost: { capital: 4 }, special: 'partner-negotiate' },
    { id: 'respingi', label: 'Respingi apertamente', effects: { stats: { notoriety: 1 } }, special: 'partner-refuse' },
    { id: 'attendi', label: 'Prendi tempo', effects: {} }] },
  'crisi-territoriale': { id: 'crisi-territoriale', title: '{issueTitle}', body: '{issueBody}', defaultChoice: 'silenzio', choices: [
    { id: 'visita', label: 'Vai sul posto e ascolta', cost: { ap: 1, funds: 150 }, effects: { stats: { popularity: 1.5, reputation: 0.5 }, relations: { civic: 2 } }, special: 'region-attention' },
    { id: 'promessa', label: 'Prometti una soluzione entro 12 settimane', effects: { stats: { popularity: 2, notoriety: 1 } }, special: 'promise' },
    { id: 'aula', label: 'Porta il problema in Aula con una proposta', requires: 'seat', cost: { ap: 1, capital: 2 }, effects: { stats: { reputation: 1, experience: 0.5 } }, special: 'issue-law' },
    { id: 'silenzio', label: 'Non intervenire', effects: { stats: { popularity: -1 } }, special: 'region-neglect' }] },
  'crisi-finanziaria': { id: 'crisi-finanziaria', title: 'I conti del tuo comitato sono in crisi', body: 'Il debito ha superato la soglia di guardia: fornitori e collaboratori chiedono garanzie.', defaultChoice: 'tagli', choices: [
    { id: 'tagli', label: 'Taglia tutte le spese ricorrenti', effects: { stats: { notoriety: -0.5 } }, special: 'budget-cut' },
    { id: 'prestito', label: 'Chiedi un prestito al partito', requires: 'party', effects: { party: { support: -4 }, relations: { leadership: -2 } }, special: 'party-loan' },
    { id: 'raccolta', label: 'Lancia una raccolta fondi straordinaria', cost: { ap: 2 }, effects: { funds: 1800 }, special: 'repay-debt', risk: { chance: 0.3, label: 'I donatori chiedono troppo in cambio: polemica', effects: { stats: { reputation: -2 } } } }] },
  'selezione-candidati': { id: 'selezione-candidati', title: 'Selezione dei candidati: {election}', body: 'Il partito decide come scegliere chi corre per {election}. Il metodo pesa sulla tua candidatura interna.', defaultChoice: 'rinuncia', choices: [
    { id: 'primarie', label: 'Chiedi le primarie', cost: { ap: 2, funds: 400 }, special: 'selection-primarie' },
    { id: 'accordo', label: 'Tratta un posto in lista con la direzione', cost: { capital: 4 }, special: 'selection-accordo' },
    { id: 'corrente', label: 'Fatti indicare dalla tua area', special: 'selection-corrente' },
    { id: 'rinuncia', label: 'Non chiedere nulla', effects: { party: { support: 1 } }, special: 'selection-rinuncia' }] },
  'conflitto-interno': { id: 'conflitto-interno', title: 'Scontro aperto nel partito', body: '{conflict}: la tensione è salita al punto da paralizzare gli organi.', defaultChoice: 'fuori', choices: [
    { id: 'media', label: 'Proponi una mediazione', cost: { ap: 1, capital: 2 }, effects: { org: { conflicts: -45, cohesion: 5 }, party: { support: 2 } } },
    { id: 'schierati', label: 'Schierati con {currentA}', effects: { relations: { currentA: 6, otherCurrents: -3 }, org: { conflicts: 10 }, party: { support: -1 } } },
    { id: 'fuori', label: 'Resta fuori dallo scontro', effects: { org: { cohesion: -3 } } }] },
  'tesoreria-rosso': { id: 'tesoreria-rosso', title: 'La tesoreria del partito è in rosso', body: 'Il tesoriere chiede alla direzione di scegliere: tagli, sottoscrizione o nuovi contributi.', defaultChoice: 'rinvia', choices: [
    { id: 'tagli', label: 'Taglia comunicazione e formazione', effects: { org: { cohesion: -3 } }, special: 'party-cuts' },
    { id: 'sottoscrizione', label: 'Lancia una sottoscrizione tra gli iscritti', cost: { ap: 1 }, effects: { party: { support: 1 } }, special: 'party-subscription' },
    { id: 'contributo', label: 'Versa tu un contributo', cost: { funds: 1000 }, effects: { org: { treasury: 1000 }, party: { support: 3 } } },
    { id: 'rinvia', label: 'Rinvia la decisione', effects: { org: { cohesion: -4 } } }] },
  'campagna-stampa': { id: 'campagna-stampa', title: 'Campagna di stampa contro di te', body: 'Da settimane i titoli sono ostili: {reason}. Serve una risposta, o il racconto resterà quello.', defaultChoice: 'ignora', choices: [
    { id: 'intervista', label: 'Concedi un’intervista riparatrice', cost: { ap: 1 }, effects: { stats: { reputation: 1, notoriety: 1 }, relations: { media: 3 } }, special: 'media-repair' },
    { id: 'querela', label: 'Querela per diffamazione', cost: { funds: 1200 }, effects: { stats: { notoriety: 1.5 }, relations: { media: -4 } }, later: { weeks: 6, hint: 'Il tribunale si pronuncerà sulla querela', label: 'Esito della querela', outcomes: [
      { chance: 0.5, label: 'Il giudice ti dà ragione: rettifica in prima pagina', effects: { stats: { reputation: 2.5 }, funds: 1500 } },
      { chance: 0.5, label: 'Querela respinta: la notizia torna sui giornali', effects: { stats: { reputation: -2 }, funds: -600 } }] } },
    { id: 'ignora', label: 'Lascia passare la tempesta', effects: { stats: { reputation: -1 } } }] },
  'sondaggi-crollo': { id: 'sondaggi-crollo', title: 'Il partito crolla nei sondaggi', body: '{party} ha perso {drop} punti in poche settimane: la base chiede un responsabile e una reazione.', defaultChoice: 'silenzio', choices: [
    { id: 'responsabilita', label: 'Assumiti una parte di responsabilità', effects: { party: { support: -3 }, stats: { reputation: 1.5 } } },
    { id: 'rilancio', label: 'Proponi un piano di rilancio', cost: { ap: 2, capital: 3 }, effects: { prep: 5, stats: { notoriety: 1 } }, special: 'world-stance-proposal' },
    { id: 'scarica', label: 'Scarica la colpa sulla segreteria', effects: { relations: { leadership: -6 }, party: { support: 2 }, stats: { reputation: -1 } } },
    { id: 'silenzio', label: 'Resta in silenzio', effects: { party: { support: -1 } } }] },
  'sondaggi-slancio': { id: 'sondaggi-slancio', title: 'Il partito vola nei sondaggi', body: '{party} guadagna {gain} punti: la segreteria ti chiede di metterci la faccia nelle prossime settimane.', defaultChoice: 'declina', choices: [
    { id: 'accetta', label: 'Diventa un volto della campagna', cost: { ap: 1 }, effects: { stats: { notoriety: 3, influence: 1 }, party: { support: 3 } }, later: { weeks: 4, chance: 0.3, hint: 'Se l’onda si ferma, le aspettative potrebbero ritorcersi contro di te', label: 'L’onda si ferma: ti chiedono conto delle aspettative', effects: { party: { support: -3 }, stats: { reputation: -1 } } } },
    { id: 'declina', label: 'Resta concentrato sul tuo lavoro', effects: { relations: { leadership: -2 } } }] },
  'bilancio-pubblico': { id: 'bilancio-pubblico', title: 'Il Tesoro chiede di chiudere i conti', body: 'Il margine di bilancio è quasi esaurito: senza una scelta, ogni nuova legge resterà senza coperture.', defaultChoice: 'rinvia', choices: [
    { id: 'tagli', label: 'Taglia la spesa corrente', effects: { stats: { popularity: -1.5 }, government: { stability: 2 } }, special: 'public-cuts' },
    { id: 'deficit', label: 'Finanzia in deficit', effects: { stats: { reputation: -1 }, government: { stability: 1 } }, special: 'public-deficit' },
    { id: 'tasse', label: 'Aumenta le entrate', effects: { stats: { popularity: -1 }, relations: { business: -5 } }, special: 'public-taxes' },
    { id: 'rinvia', label: 'Rinvia la decisione', effects: { government: { stability: -4 } } }] },
  'offerta-incarico': { id: 'offerta-incarico', title: 'La segreteria ti offre un incarico', body: 'Il tuo peso nel partito è cresciuto: ti propongono di diventare {rank}, in cambio di lealtà alla linea.', defaultChoice: 'declina', choices: [
    { id: 'accetta', label: 'Accetta l’incarico', effects: { org: { discipline: 6 }, relations: { leadership: 3 } }, special: 'accept-rank' },
    { id: 'declina', label: 'Declina per restare libero', effects: { party: { support: -1 }, stats: { influence: 0.5 } } }] },
  'congresso-segretario': { id: 'congresso-segretario', title: 'Congresso: la tua segreteria alla prova', body: 'Gli iscritti votano: {currentA} vuole la guida del partito. Coesione {cohesion}/100, sostegno interno {support}/100.', defaultChoice: 'difendi', choices: [
    { id: 'unita', label: 'Proponi una segreteria unitaria', cost: { capital: 4 }, special: 'secretary-unity' },
    { id: 'difendi', label: 'Difendi la tua linea al voto', special: 'secretary-defend' },
    { id: 'lascia', label: 'Non ricandidarti', special: 'secretary-resign' }] },
  'sfida-corrente': { id: 'sfida-corrente', title: '{currentA} chiede il tuo incarico', body: 'Il coordinamento dell’area (figure simulate) contesta il tuo ruolo di {rank}: vuole un proprio dirigente al tuo posto.', defaultChoice: 'resisti', choices: [
    { id: 'tratta', label: 'Tratta: concedi spazio all’area', cost: { capital: 3 }, effects: { relations: { currentA: 10 }, party: { support: 1 } } },
    { id: 'resisti', label: 'Resisti e vai alla conta', special: 'current-resist' },
    { id: 'cedi', label: 'Fai un passo indietro', effects: { relations: { currentA: 15 }, party: { support: 3 }, stats: { reputation: 0.5 } }, special: 'current-cede' }] },
  'proposta-alleanza': { id: 'proposta-alleanza', title: '{partyLabel} propone un’intesa', body: 'Nello scenario la forza (strategia: {strategy}) offre un percorso comune al tuo partito. Partito reale, proposta simulata dal gioco.', defaultChoice: 'rifiuta', choices: [
    { id: 'accetta', label: 'Accetta l’intesa', special: 'world-alliance-accept' },
    { id: 'tratta', label: 'Prendi tempo e tratta', cost: { capital: 3 }, special: 'world-relation-up' },
    { id: 'rifiuta', label: 'Rifiuta', special: 'world-relation-down' }] },
  'proposta-coalizione': { id: 'proposta-coalizione', title: '{partyLabel} ti invita nella coalizione', body: 'Nello scenario {coalition} ({members} forze) cerca alleati: entrare dà più peso nei collegi e alle politiche, ma lega il partito agli altri. Puoi entrare subito o trattare condizioni (collegi, programma, un veto): gli alleati possono dire di no. Partiti reali, proposta simulata dal gioco.', defaultChoice: 'rifiuta', choices: [
    { id: 'entra', label: 'Entra nella coalizione', effects: { party: { support: 1 } }, special: 'world-coalition-join' },
    { id: 'condizioni', label: 'Tratta le condizioni prima di entrare', cost: { capital: 3 }, special: 'world-coalition-terms' },
    { id: 'rifiuta', label: 'Resta autonomo', special: 'world-relation-down' }] },
  'attacco-avversario': { id: 'attacco-avversario', title: '{partyLabel} attacca il tuo partito', body: 'Nello scenario la forza in opposizione dura prende di mira te e il tuo partito. Partito reale, attacco simulato dal gioco.', defaultChoice: 'ignora', choices: [
    { id: 'rispondi', label: 'Rispondi colpo su colpo', effects: { stats: { notoriety: 2, reputation: -0.5 } }, special: 'world-relation-down' },
    { id: 'chiarimento', label: 'Cerca un chiarimento', cost: { capital: 2 }, special: 'world-relation-up' },
    { id: 'ignora', label: 'Ignora l’attacco', effects: { stats: { reputation: 0.5, notoriety: -0.5 } } }] },
  'offerta-governo': { id: 'offerta-governo', title: 'L’esecutivo ti offre un incarico', body: 'L’esecutivo di scenario cerca figure con reputazione ed esperienza: ti propone di diventare sottosegretario.', defaultChoice: 'declina', choices: [
    { id: 'accetta', label: 'Accetta l’incarico', effects: { stats: { influence: 2, notoriety: 2 } }, special: 'accept-scenario-office' },
    { id: 'declina', label: 'Declina per restare libero', effects: { stats: { reputation: 0.5 } } }] },
  'sostegno-parlamentare': { id: 'sostegno-parlamentare', title: '{contact} offre sostegno alla tua proposta', body: '{contact} è disposto a sottoscrivere “{law}”. Persona reale (dati verificati), iniziativa simulata dal gioco.', defaultChoice: 'declina', choices: [
    { id: 'accetta', label: 'Accetta la firma', effects: { contacts: { target: 4 } }, special: 'cosign' },
    { id: 'declina', label: 'Ringrazia e declina', effects: { contacts: { target: -3 } } }] },
  'emendamenti-contrari': { id: 'emendamenti-contrari', title: '{contact} prepara emendamenti contrari', body: '{contact} annuncia emendamenti contrari a “{law}”. Persona reale (dati verificati), iniziativa simulata dal gioco.', defaultChoice: 'ignora', choices: [
    { id: 'incontra', label: 'Chiedi un incontro', cost: { ap: 1, capital: 2 }, effects: { contacts: { target: 10 } } },
    { id: 'ignora', label: 'Vai avanti senza trattare', effects: { groups: { contact: -3 } } }] },
  'richiesta-territorio': { id: 'richiesta-territorio', title: '{contact} propone un incontro su {region}', body: '{contact}, eletto in {circoscription}, chiede un confronto sui problemi del territorio. Persona reale (dati verificati), proposta simulata dal gioco.', defaultChoice: 'declina', choices: [
    { id: 'incontra', label: 'Accetta l’incontro', cost: { ap: 1 }, effects: { contacts: { target: 8 }, stats: { popularity: 0.5, experience: 0.5 } } },
    { id: 'declina', label: 'Declina', effects: { contacts: { target: -2 } } }] },
  // After an election: what the vote opens, never granted.
  'dopo-voto-vittoria': { id: 'dopo-voto-vittoria', title: 'Dopo il voto: {election}', body: 'Risultato: {outcome}. Partito, alleati e stampa aspettano la tua prima mossa.', defaultChoice: 'squadra', choices: [
    { id: 'squadra', label: 'Ringrazia la squadra e il territorio', effects: { stats: { popularity: 1 }, relations: { civic: 2 } } },
    { id: 'agenda', label: 'Annuncia subito tre priorità', cost: { ap: 1 }, effects: { stats: { reputation: 1, notoriety: 1 } }, later: { weeks: 12, label: 'Le priorità annunciate dopo il voto', hint: 'I cittadini verificheranno le priorità annunciate', outcomes: [
      { chance: 0.5, label: 'Prime promesse mantenute', effects: { stats: { reputation: 2, popularity: 1 } } },
      { chance: 0.5, label: 'Le priorità restano sulla carta', effects: { stats: { reputation: -1.5 } } }] } },
    { id: 'partito', label: 'Dedica il risultato al partito', requires: 'party', effects: { party: { support: 3 }, relations: { leadership: 3 } } }] },
  'dopo-voto-sconfitta': { id: 'dopo-voto-sconfitta', title: 'Dopo il voto: {election}', body: '{outcome}. La carriera non finisce qui: nel partito e sul territorio si discute di come ripartire.', defaultChoice: 'silenzio', choices: [
    { id: 'responsabilita', label: 'Assumiti la responsabilità', effects: { stats: { reputation: 1.5 }, party: { support: -1 }, relations: { leadership: 2 } } },
    { id: 'colpa', label: 'Accusa il partito di non averti sostenuto', requires: 'party', effects: { stats: { notoriety: 2 }, party: { support: -6 }, relations: { leadership: -6 } }, risk: { chance: 0.3, label: 'La direzione valuta provvedimenti nei tuoi confronti', effects: { party: { support: -6 } } } },
    { id: 'territorio', label: 'Riparti dal territorio', cost: { ap: 1 }, effects: { stats: { popularity: 1 }, prep: 10, relations: { civic: 3 } } },
    { id: 'silenzio', label: 'Rimani in silenzio', effects: { stats: { notoriety: -1 } } }] },
  'giunta-offerta': { id: 'giunta-offerta', title: 'La giunta: {executive} valuta il tuo nome', body: 'La maggioranza compone la giunta. Puoi chiedere un assessorato, ma la scelta non è tua: contano gli equilibri tra gli alleati, e di solito si affida ai nuovi la delega più in sofferenza. Un assessore risponde del servizio: ogni sei settimane viene giudicato.', defaultChoice: 'consiglio', choices: [
    { id: 'chiedi', label: 'Chiedi un assessorato', cost: { capital: 3 }, outcomes: [
      { chance: 0.4, label: 'Nominato assessore', effects: { stats: { influence: 3, reputation: 1 } }, special: 'local-office', office: { title: 'Assessore {assessorLevel}', institution: '{institution}', level: '{level}' } },
      { chance: 0.3, label: 'Solo una delega da consigliere: meno di quanto speravi', effects: { stats: { influence: 1 } }, special: 'local-office', office: { title: 'Consigliere delegato ({assessorLevel})', institution: '{institution}', level: '{level}' } },
      { chance: 0.3, label: 'L’assessorato va a un alleato', effects: { stats: { influence: -1 }, relations: { leadership: -2 } } }] },
    { id: 'consiglio', label: 'Resta in consiglio senza chiedere nulla', effects: { stats: { reputation: 0.5 } } }] },
  'giunta-composizione': { id: 'giunta-composizione', title: 'La tua giunta: {institution}', body: 'Da capo dell’esecutivo scegli gli assessori. Alleati, partito e società civile si aspettano posti: ogni scelta scontenta qualcuno.', defaultChoice: 'partito', choices: [
    { id: 'alleati', label: 'Premia gli alleati della coalizione', effects: { stats: { influence: 1 }, party: { support: -2 }, relations: { civic: -1 } }, risk: { chance: 0.25, label: 'Il partito lamenta troppi posti agli alleati', effects: { relations: { leadership: -3 } } } },
    { id: 'partito', label: 'Dai i posti chiave al tuo partito', effects: { party: { support: 4 }, relations: { leadership: 2, civic: -2 } }, risk: { chance: 0.3, label: 'Gli alleati minacciano di uscire dalla maggioranza', effects: { stats: { reputation: -1 } } } },
    { id: 'civici', label: 'Scegli figure competenti della società civile', cost: { capital: 3 }, effects: { stats: { reputation: 2 }, party: { support: -3 }, relations: { civic: 4 } } }] },
  'capogruppo-opposizione': { id: 'capogruppo-opposizione', title: 'Chi guida l’opposizione?', body: 'Il gruppo di opposizione deve scegliere il capogruppo. È una vetrina, ma anche un banco di prova.', defaultChoice: 'rinuncia', choices: [
    { id: 'candidati', label: 'Candidati a capogruppo', cost: { capital: 2 }, outcomes: [
      { chance: 0.55, label: 'Eletto capogruppo dell’opposizione', effects: { stats: { notoriety: 2, influence: 2 } }, special: 'local-office', office: { title: 'Capogruppo di opposizione', institution: '{institution}', level: '{level}' } },
      { chance: 0.45, label: 'Il gruppo sceglie un altro nome', effects: { stats: { influence: -1 } } }] },
    { id: 'rinuncia', label: 'Lascia spazio ad altri', effects: { party: { support: 1 } } }] },
  'ricorso-elettorale': { id: 'ricorso-elettorale', title: 'Una sconfitta di misura', body: 'Hai perso per meno di {margin} punti. Qualcuno ti consiglia un ricorso sui verbali di alcune sezioni.', defaultChoice: 'accetta', choices: [
    { id: 'ricorso', label: 'Presenta ricorso', cost: { funds: 2500, ap: 1 }, outcomes: [
      { chance: 0.12, label: 'Riconteggio favorevole in alcune sezioni: il risultato resta, ma la stampa ti dà ragione', effects: { stats: { reputation: 1, notoriety: 2 } } },
      { chance: 0.88, label: 'Ricorso respinto', effects: { stats: { reputation: -1.5 } } }] },
    { id: 'accetta', label: 'Riconosci la vittoria dell’avversario', effects: { stats: { reputation: 1.5 } } }] },
  'comitato-in-crisi': { id: 'comitato-in-crisi', title: 'Il comitato di {committee} è in difficoltà', body: '{committeeLevel} di {committee} è in stato di {committeeStatus}: iscritti in calo e un responsabile che risponde sempre meno a te. Senza un intervento il territorio lavorerà contro di te alla prossima campagna.', defaultChoice: 'lascia', choices: [
    { id: 'intervieni', label: 'Vai sul territorio e rimetti in piedi il comitato', cost: { ap: 1, capital: 1 }, special: 'committee-rescue', effects: { stats: { popularity: 0.3 } } },
    { id: 'commissaria', label: 'Chiedi alla segreteria di commissariarlo', cost: { capital: 3 }, requires: 'party', special: 'committee-commissar', effects: { party: { support: -1 } } },
    { id: 'lascia', label: 'Lascia che si arrangino', special: 'committee-neglect' }] },
  'comitato-locale-opportunita': { id: 'comitato-locale-opportunita', title: 'Un’occasione per il comitato di {committee}', body: 'Si presenta un’occasione sul territorio — una festa di paese, un consiglio aperto, un tema sentito — e {committeeLevel} di {committee} chiede come muoversi. I volontari sono pochi e la stanchezza si accumula: l’esito non è garantito.', defaultChoice: 'rinuncia', choices: [
    { id: 'investi', label: 'Investi volontari e tempo sull’occasione', cost: { ap: 1, funds: 300 }, special: 'committee-local-opportunita-investi' },
    { id: 'delega', label: 'Lascia che ci pensi il responsabile locale', special: 'committee-local-opportunita-delega' },
    { id: 'rinuncia', label: 'Lascia perdere', special: 'committee-local-opportunita-rinuncia' }] },
  'comitato-locale-scandalo': { id: 'comitato-locale-scandalo', title: 'Il responsabile di {committee} finisce nei guai', body: 'Una polemica locale investe il responsabile di {committee}: stampa, iscritti e volontari aspettano di capire da che parte stai. Difenderlo costa capitale, cambiarlo costa fiducia.', defaultChoice: 'ignora', choices: [
    { id: 'difendi', label: 'Difendilo pubblicamente', cost: { capital: 1 }, special: 'committee-local-scandalo-difendi' },
    { id: 'sostituisci', label: 'Chiedi un passo indietro e scegli un altro responsabile', cost: { ap: 1 }, special: 'committee-local-scandalo-sostituisci' },
    { id: 'ignora', label: 'Aspetta che passi', special: 'committee-local-scandalo-ignora' }] },
  'comitato-locale-concorrenza': { id: 'comitato-locale-concorrenza', title: 'Un concorrente recluta a {committee}', body: 'Un altro partito apre una sede nel territorio di {committee} e punta ai volontari migliori. Si compete per persone, risorse e attenzione.', defaultChoice: 'subisci', choices: [
    { id: 'rilancia', label: 'Rilancia il tesseramento e contendi i volontari', cost: { ap: 1, funds: 400 }, special: 'committee-local-concorrenza-rilancia' },
    { id: 'accordo', label: 'Cerca un’intesa con le realtà locali', cost: { capital: 1 }, special: 'committee-local-concorrenza-accordo' },
    { id: 'subisci', label: 'Non fare nulla', special: 'committee-local-concorrenza-subisci' }] },
  'resa-dei-conti': { id: 'resa-dei-conti', title: 'Resa dei conti nel partito dopo il voto', body: '{currentA} chiede una discussione sulla sconfitta e sulle responsabilità: in gioco c’è il tuo incarico.', defaultChoice: 'difenditi', choices: [
    { id: 'difenditi', label: 'Difendi le tue scelte alla conta', special: 'current-resist' },
    { id: 'cedi', label: 'Fai un passo indietro', special: 'current-cede' },
    { id: 'rilancia', label: 'Rilancia con un’iniziativa interna', cost: { ap: 1, capital: 2 }, effects: { party: { support: 2 }, relations: { currentA: 3 } } }] },
  'consultazioni-governo': { id: 'consultazioni-governo', title: 'Dopo le politiche: la squadra di governo', body: 'Si discute degli incarichi dopo il voto. I posti sono pochi, contesi tra alleati e correnti: un seggio non basta.', defaultChoice: 'aula', choices: [
    { id: 'governo', label: 'Proponi il tuo nome per un incarico di governo', cost: { capital: 4 }, outcomes: [
      { chance: 0.2, label: 'Entri nell’esecutivo come sottosegretario', effects: { stats: { influence: 3, notoriety: 2 } }, special: 'accept-scenario-office' },
      { chance: 0.25, label: 'Niente governo: il partito ti indica per un ruolo in commissione', effects: { stats: { influence: 1.5 } } },
      { chance: 0.55, label: 'Nessun incarico: la squadra è già fatta', effects: { relations: { leadership: -2 } } }] },
    { id: 'aula', label: 'Concentrati sul lavoro in Aula', effects: { stats: { reputation: 0.5 } } }] },
  'impegni-elettorali': { id: 'impegni-elettorali', title: 'Gli impegni presi in campagna', body: 'In campagna hai preso {commitments} impegni con categorie e territori: ora ti chiedono conto.', defaultChoice: 'rinvia', choices: [
    { id: 'onora', label: 'Onora gli impegni', cost: { ap: 1, capital: 2 }, effects: { stats: { reputation: 1.5 }, relations: { civic: 3 } } },
    { id: 'rinvia', label: 'Rinvia a tempi migliori', later: { weeks: 8, label: 'Impegni elettorali', chance: 0.6, hint: 'Le categorie potrebbero accusarti di aver tradito le promesse', effects: { stats: { reputation: -2 } }, memory: { kind: 'promessa-tradita', text: 'Impegni elettorali non mantenuti', weight: 1 } } }] },
  // A year without a vote of the player's own: the spring round of the amministrative (career-engine, yearly round).
  'tornata-amministrativa': { id: 'tornata-amministrativa', title: 'Amministrative {year}: si vota in {count}', body: 'Quest’anno non hai un voto tuo, ma il {when}, {side} si misura nei comuni al voto. Puoi anche candidarti tu, in un comune della tua regione che vota quel giorno (Elezioni → Candidatura): la campagna la giochi. Chi fa campagna per i candidati si fa vedere e se ne prende il merito; chi resta fuori non rischia nulla se va male, ma se va bene resta a guardare.', defaultChoice: 'sostegno', choices: [
    { id: 'giro', label: 'Fai campagna nei comuni al voto', cost: { ap: 2, funds: 600 }, effects: { stats: { notoriety: 1 }, party: { support: 1 } }, special: 'round-engage' },
    { id: 'sostegno', label: 'Sostieni i candidati a distanza (comunicati e social)', effects: { party: { support: 0.3 } }, special: 'round-engage' },
    { id: 'fuori', label: 'Resta fuori dalla campagna', special: 'round-engage' }] },
  // The national cycle (legislature-engine): the secretary decides the coalition, the support to a new majority, the mandate.
  'coalizioni-politiche': { id: 'coalizioni-politiche', title: 'Politiche: con chi corre {party}', body: 'Si aprono le candidature per le elezioni politiche: le liste si depositano entro il {deadlineLabel}. Nei collegi uninominali vince chi prende un voto in più, e da soli si rischia di restare senza seggi. La coalizione più vicina è {coalition}: il suo leader ti accoglierebbe con una probabilità stimata del {chance}.', defaultChoice: 'direzione', choices: [
    { id: 'aderisci', label: 'Chiedi di entrare in {coalition}', cost: { capital: 3 }, special: 'national-coalition' },
    { id: 'da-soli', label: 'Corri da solo: identità e mani libere', effects: { party: { support: 1 } }, special: 'national-alone' },
    { id: 'direzione', label: 'Lascia decidere alla direzione, in base ai rapporti con gli altri partiti', special: 'national-auto' }] },
  'sostegno-nuovo-governo': { id: 'sostegno-nuovo-governo', title: 'Consultazioni: {majority}', body: 'Dopo il voto le consultazioni lavorano a {majority} attorno a {leader} e contano sul tuo partito. Il tuo consenso è esplicito: entrare nella coalizione (ministri e programma comune), dare solo un sostegno esterno (la fiducia senza ministri) o restare all’opposizione. Se rinvii o non rispondi, il partito resta fuori dalla maggioranza.', defaultChoice: 'valuta', choices: [
    { id: 'coalizione', label: 'Entra nella coalizione di governo', effects: { stats: { influence: 1 }, party: { support: -1 } }, special: 'national-join' },
    { id: 'esterno', label: 'Dai solo un sostegno esterno (senza ministri)', effects: { stats: { influence: 0.6 }, party: { support: -0.5 } }, special: 'national-external' },
    { id: 'opposizione', label: 'Resta all’opposizione', effects: { stats: { reputation: 0.5 } }, special: 'national-opposition' },
    { id: 'valuta', label: 'Rinvia: nessun consenso, segui la direzione degli altri partiti', special: 'national-wait' }] },
  // A bill of the Government, of another group or of a committee comes to the floor of the player's Chamber.
  'voto-aula': { id: 'voto-aula', title: 'Voto in Aula: {lawTitle}', body: '{sponsorLine} {whereWhen} Il tuo gruppo è orientato a votare {lineLabel}; previsione: {forecast}.{confidenceLine} Votare in dissenso ti rende visibile, ma il gruppo e il partito se ne ricordano.', defaultChoice: 'linea', choices: [
    { id: 'linea', label: 'Segui la linea del gruppo ({lineShort})', special: 'law-vote-line' },
    { id: 'favorevole', label: 'Vota a favore', special: 'law-vote-yes' },
    { id: 'contrario', label: 'Vota contro', special: 'law-vote-no' },
    { id: 'astenuto', label: 'Astieniti', special: 'law-vote-abstain' },
    { id: 'assente', label: 'Non partecipare al voto', special: 'law-vote-absent' }] },
  // The Government (led by others) asks the Chambers for confidence: the player's own vote.
  'voto-fiducia': { id: 'voto-fiducia', title: 'Fiducia al {government}', body: '{situation} Si vota il {when}: il tuo gruppo vota {line}. Votare contro la linea su una fiducia è una scelta che il gruppo, il partito e gli elettori ricordano.', defaultChoice: 'linea', choices: [
    { id: 'linea', label: 'Vota con il tuo gruppo ({lineShort})', special: 'confidence-vote-line' },
    { id: 'favorevole', label: 'Vota la fiducia', special: 'confidence-vote-yes' },
    { id: 'contrario', label: 'Vota contro il governo', special: 'confidence-vote-no' },
    { id: 'astenuto', label: 'Astieniti', special: 'confidence-vote-abstain' },
    { id: 'assente', label: 'Non partecipare al voto', special: 'confidence-vote-absent' }] },
  // A Government with thin numbers asks the player's party for external support.
  'richiesta-sostegno': { id: 'richiesta-sostegno', title: 'Il governo chiede il sostegno di {party}', body: '{government} ha una maggioranza di pochi voti (margine {margin}) e chiede al tuo partito un sostegno esterno: votare la fiducia e i provvedimenti principali, senza ministri. Dà peso e visibilità, ma lega il partito alle scelte del governo.', defaultChoice: 'rifiuta', choices: [
    { id: 'sostieni', label: 'Concedi il sostegno esterno', effects: { stats: { influence: 1.5 }, party: { support: -1 } }, special: 'support-accept' },
    { id: 'rifiuta', label: 'Resta all’opposizione', effects: { stats: { reputation: 0.5 } }, special: 'support-refuse' }] },
  // Local and European institutions (local-engine).
  'voto-consiglio': { id: 'voto-consiglio', title: '{institution}: {actTitle}', body: '{actLabel} al voto il {when}. Il tuo gruppo è orientato a votare {lineLabel}; previsione: {forecast}. Votare contro la linea si nota, nel gruppo e sul territorio.', defaultChoice: 'linea', choices: [
    { id: 'linea', label: 'Vota con il tuo gruppo ({lineLabel})', special: 'local-vote-line' },
    { id: 'favorevole', label: 'Vota a favore', special: 'local-vote-yes' },
    { id: 'contrario', label: 'Vota contro', special: 'local-vote-no' },
    { id: 'astenuto', label: 'Astieniti', special: 'local-vote-abstain' },
    { id: 'assente', label: 'Non partecipare al voto', special: 'local-vote-absent' }] },
  'crisi-giunta': { id: 'crisi-giunta', title: '{group} minaccia di lasciare la maggioranza', body: 'Nel {institution} il gruppo si sente trascurato: senza i suoi voti la maggioranza vacilla e l’opposizione è pronta alla sfiducia. Puoi dargli un assessorato (a spese di un altro gruppo), trattare o tenere il punto.', defaultChoice: 'tieni', choices: [
    { id: 'concedi', label: 'Concedi un assessorato', effects: { stats: { influence: -0.5 } }, special: 'local-concede' },
    { id: 'tratta', label: 'Tratta: un impegno sul programma', cost: { capital: 3 }, special: 'local-hold' },
    { id: 'tieni', label: 'Tieni il punto', effects: { stats: { reputation: 0.5 } } }] },
  'delega-revocata': { id: 'delega-revocata', title: 'Ti tolgono la delega: {portfolio}', body: 'Per due valutazioni di fila il servizio non ha convinto e nel {institution} la tua delega torna all’esecutivo. Puoi accettare e ripartire dai banchi, protestare in pubblico o chiedere conto di come è stata decisa.', defaultChoice: 'accetta', choices: [
    { id: 'accetta', label: 'Accetta e riparti dal consiglio', effects: { stats: { reputation: 0.5 } } },
    { id: 'protesta', label: 'Protesta in pubblico: «Mi hanno dato il servizio più in crisi»', effects: { stats: { notoriety: 1.5, reputation: -0.5 }, relations: { leadership: -2 } }, risk: { chance: 0.3, label: 'La maggioranza si irrita per lo strappo', effects: { stats: { influence: -1 } } } },
    { id: 'chiedi-conto', label: 'Chiedi conto di come è stata decisa', cost: { capital: 2 }, effects: { stats: { notoriety: 1, influence: 0.5 } } }] },
  // The public works of the institutions where the player sits (local-works-engine): a request of the citizens, the cost overruns, the delays, the protests at the site, the opening and the upkeep.
  'opera-richiesta': { id: 'opera-richiesta', title: 'Richiesta dei cittadini: {areaLabel} a {place}', body: '{who} chiedono un intervento su {areaLabel}: il servizio è a {value}/100 ({institution}). Puoi prendere un impegno pubblico (un’opera sul tema entro {weeks} settimane: se il consiglio non la approva, pesa su di te), rinviare o dire di no.', defaultChoice: 'rinvia', choices: [
    { id: 'promuovi', label: 'Prendi l’impegno: un’opera sul tema entro {weeks} settimane', cost: { ap: 1 }, effects: { stats: { popularity: 0.6 }, relations: { civic: 3 } }, special: 'work-request-promise' },
    { id: 'rinvia', label: 'Rinvia: se ne parlerà nel bilancio', effects: { relations: { civic: -1 } } },
    { id: 'rifiuta', label: 'Rispondi che non è una priorità', effects: { stats: { popularity: -0.8 }, relations: { civic: -3 } } }] },
  'opera-richiesta-consigliere': { id: 'opera-richiesta-consigliere', title: 'Cittadini e associazioni a {place}: {areaLabel}', body: '{who} ti chiedono di portare in consiglio il problema di {areaLabel}: il servizio è a {value}/100 ({institution}). Non governi tu: puoi presentare una mozione che impegna la giunta, denunciarlo in pubblico o lasciar perdere.', defaultChoice: 'lascia', choices: [
    { id: 'mozione', label: 'Presenta una mozione che impegna la giunta', cost: { ap: 1 }, effects: { stats: { notoriety: 0.6 }, relations: { civic: 3 } }, special: 'work-request-motion' },
    { id: 'denuncia', label: 'Denuncia il problema alla stampa locale', cost: { ap: 1 }, effects: { stats: { notoriety: 1.2, reputation: -0.2 }, local: { pressure: 2 } } },
    { id: 'lascia', label: 'Lascia correre', effects: { relations: { civic: -1 } } }] },
  'opera-sforamento': { id: 'opera-sforamento', title: '«{work}»: i costi salgono di {amount} punti', body: 'Il cantiere a {place} sfora il preventivo ({cost} punti di margine). Servono altri {amount} punti; senza una decisione i lavori si fermano e il conto sale (comportamento simulato).', defaultChoice: 'attendi', choices: [
    { id: 'integra', label: 'Integra i fondi dal margine di bilancio', cost: { ap: 1 }, special: 'work-integrate' },
    { id: 'ridimensiona', label: 'Ridimensiona l’opera: costa meno, rende meno', cost: { capital: 1 }, special: 'work-scale' },
    { id: 'sospendi', label: 'Sospendi i lavori e recupera una parte dell’impegno', effects: { stats: { popularity: -1.5, reputation: -0.5 } }, special: 'work-suspend' },
    { id: 'attendi', label: 'Prendi tempo', effects: {}, special: 'work-wait' }] },
  'opera-ritardo': { id: 'opera-ritardo', title: '«{work}» è in ritardo di {delay} settimane', body: 'La fase di {stage} accumula ritardi a {place}. Puoi nominare un responsabile che accelera (se ne risponde), dare più fondi o aspettare.', defaultChoice: 'attendi', choices: [
    { id: 'commissario', label: 'Nomina un responsabile unico: si accelera', cost: { capital: 1 }, special: 'work-commissioner' },
    { id: 'rifinanzia', label: 'Rifinanzia l’opera (10% in più, una parte subito)', cost: { ap: 1 }, special: 'work-refund' },
    { id: 'attendi', label: 'Aspetta e vedi', effects: {}, special: 'work-wait' }] },
  'opera-fondi': { id: 'opera-fondi', title: '«{work}» si ferma: manca il margine', body: 'Per proseguire a {place} servono {need} punti e il margine di bilancio è {margin}. Si può rifinanziare solo se il margine lo consente; altrimenti ridimensionare o sospendere (si recupera parte dell’impegno).', defaultChoice: 'attendi', choices: [
    { id: 'rifinanzia', label: 'Rifinanzia l’opera dal bilancio', cost: { ap: 1 }, special: 'work-refund' },
    { id: 'ridimensiona', label: 'Ridimensiona l’opera', cost: { capital: 1 }, special: 'work-scale' },
    { id: 'sospendi', label: 'Sospendi i lavori', effects: { stats: { popularity: -1.2, reputation: -0.4 } }, special: 'work-suspend' },
    { id: 'attendi', label: 'Aspetta che il margine torni', effects: {}, special: 'work-wait' }] },
  'opera-protesta': { id: 'opera-protesta', title: 'Protesta al cantiere: {work}', body: 'Residenti e commercianti protestano per i disagi e i ritardi ({delay} settimane). Puoi incontrarli, offrire ristori dal bilancio o tirare dritto: l’opposizione ci sta già lavorando.', defaultChoice: 'ignora', choices: [
    { id: 'dialoga', label: 'Incontra i residenti sul posto', cost: { ap: 1 }, effects: { stats: { popularity: 1, reputation: 0.3 }, relations: { civic: 3 } }, special: 'work-protest-dialog' },
    { id: 'compensa', label: 'Offri ristori dal bilancio', cost: { ap: 1 }, effects: { stats: { popularity: 1.5 }, relations: { civic: 2 } }, special: 'work-protest-compensate' },
    { id: 'ignora', label: 'Tira dritto', effects: { stats: { popularity: -1.5 }, relations: { civic: -3 } }, special: 'work-protest-ignore' }] },
  'opera-inaugurazione': { id: 'opera-inaugurazione', title: 'Si apre l’opera: {work}', body: '{benefit} Qualità {quality}/100, costo {cost} punti contro {budget} previsti{late}. Puoi inaugurarla in grande, con sobrietà, o lasciare che parlino i fatti.', defaultChoice: 'nulla', choices: [
    { id: 'inaugura', label: 'Inaugura con la cittadinanza', cost: { ap: 1 }, effects: { stats: { popularity: 2.5, notoriety: 1 } }, special: 'work-inaugurate' },
    { id: 'sobria', label: 'Un’apertura sobria', cost: { ap: 1 }, effects: { stats: { popularity: 1 } }, special: 'work-inaugurate-light' },
    { id: 'nulla', label: 'Lascia parlare i fatti', effects: {} }] },
  'opera-manutenzione': { id: 'opera-manutenzione', title: 'Manutenzione di «{work}»: serve pagarla', body: 'La struttura si sta consumando (condizione {condition}/100): la manutenzione del trimestre costa {due} punti. Se il margine non basta o si rinvia, l’opera perde parte dei benefici.', defaultChoice: 'rinvia', choices: [
    { id: 'paga', label: 'Paga la manutenzione dal margine di bilancio', cost: { ap: 1 }, special: 'work-upkeep-pay' },
    { id: 'rinvia', label: 'Rinvia: ci sono altre priorità', effects: { stats: { reputation: -0.3 } } }] },
  'cofin-esito': { id: 'cofin-esito', title: 'Cofinanziamento di {partner} per «{work}»: {outcome}', body: '{detail}', defaultChoice: 'ok', choices: [
    { id: 'ok', label: 'Preso atto', effects: {} }] },
  'incarico-governo': { id: 'incarico-governo', title: 'Il Presidente della Repubblica ti affida l’incarico', body: 'Il tuo partito guida {majority}: tocca a te formare il governo, distribuire i ministeri e chiedere la fiducia alle Camere. Se rinunci, l’incarico passa a un’altra figura di {leader}.', defaultChoice: 'accetta', choices: [
    { id: 'accetta', label: 'Accetta l’incarico: formi il governo', effects: { stats: { notoriety: 2, influence: 2 } }, special: 'national-mandate-accept' },
    { id: 'rinuncia', label: 'Rinuncia e lascia l’incarico a un’altra figura', effects: { party: { support: -2 } }, special: 'national-mandate-decline' }] }
});

// The goals of the career (measured on the player's actions, with rewards and unlocks) live in objective-rules.js.
