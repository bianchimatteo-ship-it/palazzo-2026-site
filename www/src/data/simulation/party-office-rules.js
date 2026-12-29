// The rules of the national secretariat (core/party-office.js): the design of the membership card, the meetings and the tasks given to the officers. Everything here is a rule of the game, in words the
// player reads before he decides; no real party works with these numbers.

// ---------- the membership card ----------
// Each choice moves three things: `attract` (how many join), `loyal` (how many stay) and `known` (how much the card is noticed). `cost` multiplies the price of printing and posting it.
export const CARD_GROUPS = Object.freeze([
  { id: 'model', label: 'Modello', options: Object.freeze([
    { id: 'classica', label: 'Classica', detail: 'Cartoncino orizzontale con logo e dati: la conoscono tutti.', attract: 1, loyal: 3, known: 0, cost: 1 },
    { id: 'libretto', label: 'Libretto', detail: 'Due facciate e i bollini degli anni: chi ce l’ha ci tiene.', attract: -1, loyal: 6, known: 1, cost: 1.6 },
    { id: 'verticale', label: 'Verticale', detail: 'Da portare al collo a congressi e gazebo: si vede da lontano.', attract: 2, loyal: 1, known: 3, cost: 1.3 },
    { id: 'digitale', label: 'Digitale', detail: 'Sul telefono, con il codice da mostrare: costa poco, lega meno.', attract: 4, loyal: -2, known: 1, cost: 0.4 }
  ]) },
  { id: 'style', label: 'Stile', options: Object.freeze([
    { id: 'istituzionale', label: 'Istituzionale', detail: 'Sobrio, come un documento: rassicura gli iscritti di sempre.', attract: 0, loyal: 3, known: 0, cost: 1 },
    { id: 'popolare', label: 'Popolare', detail: 'Colori pieni e parole semplici: parla a chi non ha mai avuto una tessera.', attract: 3, loyal: 0, known: 1, cost: 1 },
    { id: 'militante', label: 'Militante', detail: 'Segni forti e bordo spesso: entusiasma i militanti, allontana gli incerti.', attract: -1, loyal: 4, known: 2, cost: 1.05 },
    { id: 'giovane', label: 'Giovane', detail: 'Tagli in diagonale: piace ai nuovi, meno alla vecchia guardia.', attract: 4, loyal: -2, known: 1, cost: 1.05 }
  ]) },
  { id: 'symbol', label: 'Simbolo', options: Object.freeze([
    { id: 'grande', label: 'In primo piano', detail: 'Il simbolo occupa metà tessera: nessuno sbaglia partito.', attract: 0, loyal: 0, known: 4, cost: 1 },
    { id: 'piccolo', label: 'Nell’angolo', detail: 'Il nome dell’iscritto conta più del simbolo.', attract: 1, loyal: 2, known: 0, cost: 1 },
    { id: 'filigrana', label: 'In filigrana', detail: 'Dietro il testo, elegante e poco visibile.', attract: 0, loyal: 3, known: -1, cost: 1.15 }
  ]) },
  { id: 'decor', label: 'Decorazione', options: Object.freeze([
    { id: 'nessuna', label: 'Nessuna', detail: 'Solo ciò che serve.', attract: 0, loyal: 0, known: 0, cost: 1 },
    { id: 'tricolore', label: 'Filo tricolore', detail: 'Una riga verde, bianca e rossa sul bordo.', attract: 1, loyal: 1, known: 1, cost: 1.08 },
    { id: 'trama', label: 'Trama di sicurezza', detail: 'Linee sottili come sui documenti: difficile da copiare.', attract: 0, loyal: 2, known: 0, cost: 1.12 },
    { id: 'territorio', label: 'Profilo del territorio', detail: 'La linea dei colli e delle case della sezione.', attract: 1, loyal: 2, known: 0, cost: 1.15 }
  ]) },
  { id: 'heading', label: 'Intestazione', options: Object.freeze([
    { id: 'tessera', label: 'Tessera di iscrizione', detail: 'Il nome che usano tutti.', attract: 0, loyal: 1, known: 0, cost: 1 },
    { id: 'carta', label: 'Carta degli iscritti', detail: 'Suona come un impegno preso insieme.', attract: 0, loyal: 2, known: 0, cost: 1 },
    { id: 'aderente', label: 'Io ci sono', detail: 'Diretta, da mostrare agli amici.', attract: 2, loyal: 0, known: 1, cost: 1 }
  ]) },
  { id: 'memory', label: 'Dettaglio commemorativo', options: Object.freeze([
    { id: 'nessuno', label: 'Nessuno', detail: 'Una tessera uguale per tutti gli anni.', attract: 0, loyal: 0, known: 0, cost: 1 },
    { id: 'anno', label: 'Edizione dell’anno', detail: 'L’anno in rilievo: invita a rinnovare.', attract: 0, loyal: 2, known: 0, cost: 1.05 },
    { id: 'fondatori', label: 'Serie numerata', detail: 'Un numero progressivo: i primi iscritti lo mostrano con orgoglio.', attract: 1, loyal: 3, known: 0, cost: 1.15, needs: 'giovane-partito' },
    { id: 'congresso', label: 'Ricordo del congresso', detail: 'La data dell’ultimo congresso: vale solo se è recente.', attract: 0, loyal: 3, known: 1, cost: 1.1, needs: 'congresso-recente' }
  ]) }
]);
export const CARD_COLORS = Object.freeze(['#1f6b45', '#264d82', '#8c2f39', '#b5522b', '#c9a227', '#5b3f8c', '#1d6f7a', '#3a3f47', '#f4efe4', '#0f2a1d']);
export const CARD_INKS = Object.freeze(['#ffffff', '#f2c14e', '#f4efe4', '#1b1b1f', '#cfe6d8', '#ffd9c9']);
export const CARD_RULES = Object.freeze({
  cooldownWeeks: 26, base: 350, perMember: 0.35, noveltyWeeks: 26, knownWeeks: 8,
  // one point = this much on joins, on leaves and on the yield of the membership campaigns
  joinPoint: 0.012, leavePoint: 0.01, campaignPoint: 0.02, notorietyPoint: 0.03,
  // changing a card the members have held for less than a year costs loyalty for a while
  hurryWeeks: 52, hurryLoyal: -4, congressWeeks: 26, youngWeeks: 104
});

// ---------- the meetings of the secretariat ----------
export const MEETINGS = Object.freeze([
  { id: 'unita', label: 'Ricucire le aree', icon: 'link', detail: 'Tutte le aree allo stesso tavolo, un punto alla volta.', gives: ['coesione', 'conflitti in calo', 'rapporto con le aree'], cost: { ap: 1, capital: 1 }, effects: { org: { cohesion: 4 }, conflicts: -14, currents: 2 } },
  { id: 'territorio', label: 'Rilanciare le sezioni deboli', icon: 'pin', detail: 'Si parte dalle tre sezioni meno vive e si decide chi le segue.', gives: ['vitalità delle tre sezioni più deboli', 'coesione'], cost: { ap: 1, treasury: 200 }, effects: { org: { cohesion: 1 }, weak: 11 } },
  { id: 'adesioni', label: 'Piano per le adesioni', icon: 'users', detail: 'Banchetti, turni e obiettivi per le prossime settimane.', gives: ['più adesioni per alcune settimane'], cost: { ap: 1, treasury: 250 }, effects: { boost: 0.0018 } },
  { id: 'voto', label: 'Preparare il voto', icon: 'ballot', detail: 'Liste, presìdi e materiali: vale solo se si vota entro sei mesi.', gives: ['preparazione elettorale', 'sostegno interno'], cost: { ap: 1, capital: 1 }, effects: { prep: 4, party: { support: 1 } }, needs: 'voto' },
  { id: 'promesse', label: 'Il punto sulle promesse', icon: 'target', detail: 'Ogni impegno aperto, chi lo segue e che cosa manca.', gives: ['sostegno interno', 'reputazione'], cost: { ap: 1 }, effects: { stats: { reputation: 0.8 }, party: { support: 2 } }, needs: 'promesse' },
  { id: 'conti', label: 'Rivedere i conti', icon: 'money', detail: 'Si taglia dove si spreca: qualche dirigente protesta.', gives: ['tesoreria', 'coesione in lieve calo'], cost: { ap: 1 }, effects: { savings: 0.06, org: { cohesion: -1 } } }
]);
export const MEETING_RULES = Object.freeze({ every: 4, floor: 0.6, ceiling: 1.25 });

// ---------- the tasks given to the officers ----------
export const TASKS = Object.freeze([
  { id: 'adesioni', label: 'Campagna porta a porta', icon: 'users', officers: ['organizzazione', 'territorio'], weeks: 4, cost: { treasury: 180 }, detail: 'Nuovi iscritti nelle sezioni già vive.', gives: 'iscritti', good: { members: 0.012 }, bad: { cohesion: -1 } },
  { id: 'sezioni', label: 'Riaprire le sezioni spente', icon: 'sections', officers: ['territorio', 'regionale'], weeks: 5, cost: { treasury: 260 }, detail: 'Un presidio fisso dove la vitalità è più bassa.', gives: 'vitalità delle sezioni', good: { weak: 14 }, bad: { weak: 2 } },
  { id: 'stampa', label: 'Settimane sui giornali', icon: 'megaphone', officers: ['comunicazione', 'campagna'], weeks: 3, cost: { treasury: 150 }, detail: 'Interviste e note tutti i giorni.', gives: 'notorietà e reputazione', good: { stats: { notoriety: 2.4, reputation: 0.8 } }, bad: { stats: { reputation: -0.8 } } },
  { id: 'raccolta', label: 'Raccolta fondi per la sede', icon: 'money', officers: ['tesoriere'], weeks: 6, cost: { ap: 1 }, detail: 'Donazioni piccole e rendiconto pubblico.', gives: 'tesoreria', good: { fund: 1.6 }, bad: { fund: 0.3 } },
  { id: 'mediazione', label: 'Mediare tra le aree', icon: 'scales', officers: ['segreteria', 'regionale'], weeks: 4, cost: { capital: 1 }, detail: 'Incontri riservati con chi è in lite.', gives: 'conflitti e coesione', good: { conflicts: -22, cohesion: 3 }, bad: { conflicts: 6 } },
  { id: 'liste', label: 'Cercare candidati nelle città', icon: 'ballot', officers: ['candidature', 'territorio'], weeks: 5, cost: { treasury: 200 }, detail: 'Nomi credibili prima delle prossime liste.', gives: 'preparazione elettorale', good: { prep: 5 }, bad: { prep: 1 } },
  { id: 'aula', label: 'Tenere unito il gruppo', icon: 'dome', officers: ['capogruppo', 'segreteria'], weeks: 4, cost: { capital: 1 }, detail: 'Una riunione prima di ogni voto importante.', gives: 'disciplina e influenza', good: { discipline: 6, stats: { influence: 1.2 } }, bad: { discipline: -2 } }
]);
export const TASK_BY_ID = Object.freeze(Object.fromEntries(TASKS.map(item => [item.id, item])));
export const TASK_RULES = Object.freeze({ simultaneous: 3, pushCost: 1, pushGain: 0.1, log: 24 });
