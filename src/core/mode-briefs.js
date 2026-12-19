// The dossier of every way to play, read before the career is created: what it is, where it starts, which institutions exist, which roles can be held, which mechanics and goals it has, the rules that apply and
// what is NOT available. Plain data: the game-modes registry stays the one place that says which mode a career belongs to; this file only explains it.
const COMMON_CLASSIC = ['Elezioni a ogni livello: Comune, Provincia, Regione, Camera, Senato, Quirinale, Europee', 'Parlamento con Camera e Senato, Governo, Presidente della Repubblica, magistratura e media'];
export const BRIEFS = Object.freeze({
  realistica: {
    represents: 'La Repubblica italiana com’è: le regole di eleggibilità e i vincoli istituzionali valgono davvero.',
    start: 'Un cittadino con una prima esperienza, nel territorio, all’inizio di un percorso politico.',
    institutions: [...COMMON_CLASSIC, 'Partiti, correnti, congressi e coalizioni'],
    roles: ['Consigliere comunale, sindaco, consigliere provinciale e regionale, presidente di Regione', 'Deputato, senatore, ministro, presidente del Consiglio, Presidente della Repubblica'],
    mechanics: ['Campagne, sondaggi e notte elettorale', 'Formazione del Governo, fiducia, leggi, iniziative e referendum', 'Gruppi di pressione, amministrazione, media e giustizia', 'Finanze del partito e delle amministrazioni'],
    goals: ['Costruire la carriera passo dopo passo', 'Guidare il partito e conquistare la fiducia degli elettori', 'Governare e lasciare un segno nelle leggi'],
    rules: ['Ti candidi solo se hai i requisiti (età, mandati, incarichi richiesti)', 'Le incompatibilità tra cariche si applicano', 'Ogni candidatura va conquistata'],
    not: ['Monarchia, dittatura, regimi autoritari e colpi di Stato', 'Candidature senza requisiti']
  },
  sandbox: {
    represents: 'Una carriera democratica con più libertà: stessa Repubblica, ma puoi candidarti dove vuoi.',
    start: 'Come la Classica Realistica, senza l’obbligo di salire un gradino alla volta.',
    institutions: [...COMMON_CLASSIC, 'Partiti, correnti, congressi e coalizioni'],
    roles: ['Qualsiasi carica elettiva, anche senza averne le premesse (per esempio alle provinciali senza essere sindaco)'],
    mechanics: ['Le stesse meccaniche della Classica Realistica: campagne, Parlamento, Governo, leggi, società civile, finanze'],
    goals: ['Esplorare il gioco e provare percorsi diversi', 'Arrivare presto alle cariche che ti interessano'],
    rules: ['È una carriera democratica: elezioni libere e Costituzione in vigore', 'Le incompatibilità tra cariche restano: ti avvisiamo prima del voto e le applichiamo dopo la vittoria'],
    not: ['Monarchia, dittatura, regimi autoritari e colpi di Stato (sono nella famiglia Alternativa)', 'Il vincolo dei requisiti di candidatura']
  },
  'alt:monarchia-costituzionale': {
    represents: 'Una Corona che regna ma non governa: il Sovrano nomina il Governo dopo le consultazioni, il Parlamento resta il centro delle decisioni.',
    start: 'Una monarchia stabile con una dinastia regnante, un erede e un movimento repubblicano ancora minoritario.',
    institutions: ['La Corona e la dinastia', 'Il Parlamento e il Governo', 'Partiti, media e magistratura', 'Il movimento repubblicano'],
    roles: ['Deputato, ministro o capo del Governo scelto dal Sovrano', 'Consigliere della Corona'],
    mechanics: ['Consultazioni e incarico del Sovrano', 'Successione e popolarità della Corona', 'Referendum istituzionale tra monarchia e repubblica', 'Gruppi di pressione, media e giustizia'],
    goals: ['Governare nel rispetto della Corona', 'Difendere o superare l’ordinamento monarchico', 'Mantenere legittimità e stabilità'],
    rules: ['Il Sovrano nomina il Governo; il Parlamento lo sostiene o lo fa cadere', 'La Corona perde potere se il consenso repubblicano cresce'],
    not: ['Elezione diretta del Capo dello Stato', 'Il potere assoluto del Sovrano']
  },
  'alt:monarchia-assoluta': {
    represents: 'Il potere è nella Corona: decreta, nomina e licenzia; le istituzioni esistono finché il Sovrano le tollera.',
    start: 'Una corte con un consiglio della Corona diviso in fazioni, un esercito fedele e un dissenso che cova.',
    institutions: ['La Corona', 'Il Consiglio della Corona e le fazioni di corte', 'Forze armate e apparato', 'Opposizione e dissenso clandestino'],
    roles: ['Consigliere della Corona, capo di una fazione di corte, ufficiale o ministro per decreto'],
    mechanics: ['Decisioni del regime: concessioni, riforme, repressione', 'Legittimità, stabilità, fedeltà dell’apparato, dissenso e risentimento', 'La concessione di una Costituzione', 'Successione e colpo di palazzo'],
    goals: ['Reggere il potere della Corona', 'Riformare l’ordine prima che crolli', 'Oppure rovesciarlo'],
    rules: ['Non ci sono elezioni libere: il consenso si compra o si impone', 'La repressione calma oggi e accumula risentimento domani'],
    not: ['Elezioni competitive e alternanza', 'Un Parlamento indipendente']
  },
  'alt:dittatura': {
    represents: 'Un Capo, un apparato, nessuna alternanza: repressione, propaganda e fedeltà delle forze armate.',
    start: 'Un regime consolidato, con un’opposizione clandestina e il rischio di un tradimento interno.',
    institutions: ['Il Capo del regime', 'L’apparato di potere e le forze armate', 'Opposizione e dissenso clandestino', 'Media di regime'],
    roles: ['Capo del regime, generale, ministro o dirigente dell’apparato'],
    mechanics: ['Stretta repressiva, apertura al dialogo, propaganda', 'Proteste di massa e trattative', 'Colpo di Stato interno', 'Transizione democratica'],
    goals: ['Conservare il potere', 'Evitare che la giunta o la piazza ti rovesci', 'Oppure guidare la transizione'],
    rules: ['Il consenso non viene dalle urne: legittimità e paura si bilanciano', 'Le elezioni, se ci sono, sono gestite dal regime'],
    not: ['Libertà di stampa piena', 'Elezioni libere (finché il regime non si apre)']
  },
  'alt:regime-autoritario': {
    represents: 'Una facciata democratica: elezioni controllate, stampa sorvegliata e magistratura sotto pressione.',
    start: 'Un presidente forte, un’opposizione tollerata, un Parlamento di facciata.',
    institutions: ['Il Presidente del regime', 'Un Parlamento controllato', 'Media e magistratura sotto pressione', 'L’opposizione tollerata'],
    roles: ['Presidente, ministro, parlamentare del partito di governo, leader dell’opposizione'],
    mechanics: ['Elezioni del regime: gestire il risultato o lasciare parlare le urne', 'Irrigidimento o apertura', 'Proteste e dissenso', 'Colpo di Stato e transizione'],
    goals: ['Mantenere il controllo senza perdere legittimità', 'Aprire il sistema o ridurlo al silenzio'],
    rules: ['Le elezioni si tengono ma non sono del tutto libere', 'L’opposizione esiste finché è tollerata'],
    not: ['Piena indipendenza della magistratura e dei media', 'Alternanza garantita']
  },
  'alt:crisi-di-regime': {
    represents: 'Uno scenario in cui le istituzioni sono sotto tensione: un colpo di Stato può maturare, riuscire, fallire o essere seguito dal ripristino dell’ordine costituzionale.',
    start: 'Una Repubblica in crisi: Governo debole, forze armate inquiete, piazze in subbuglio.',
    institutions: ['Il Presidente della Repubblica e il Governo', 'Le forze armate e i vertici militari', 'Il Parlamento', 'La giunta di transizione, se il colpo riesce'],
    roles: ['Presidente della Repubblica, capo del Governo, ufficiale, parlamentare, leader dell’opposizione'],
    mechanics: ['Congiura che matura: neutralizzare, trattare, blindare o ignorare', 'Colpo di Stato riuscito: giunta, elezioni o consolidamento', 'Colpo fallito e ripristino dell’ordine costituzionale', 'Transizione democratica'],
    goals: ['Difendere le istituzioni', 'Evitare o guidare la transizione', 'Ricostruire l’ordine costituzionale'],
    rules: ['Il colpo di Stato è una dinamica: tentativo, fallimento, successo e conseguenze si susseguono', 'Ogni scelta pesa su legittimità, stabilità e fedeltà dei militari'],
    not: ['Una carriera tranquilla: la crisi è il punto di partenza', 'Il ritorno automatico alla normalità']
  }
});
export const BRIEF_SECTIONS = Object.freeze([['represents', 'Che cosa rappresenta'], ['start', 'Da dove si parte'], ['institutions', 'Istituzioni'], ['roles', 'Ruoli'], ['mechanics', 'Meccaniche'], ['goals', 'Obiettivi'], ['rules', 'Regole'], ['not', 'Non disponibile']]);
