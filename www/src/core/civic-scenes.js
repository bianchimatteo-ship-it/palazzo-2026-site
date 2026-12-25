// SCENES OF THE COUNTRY: short playable scenes (three beats, three choices each) for the civic and institutional life — a hearing in committee, a meeting with a social group, an
// administrative assembly in front of an animated crowd — and for the regimes — the night of the coup, the square in protest, the negotiation with the opposition, the crisis
// at the palace. Every choice moves the REAL engines: the civic engine (groups, administration, media, justice), the society (trust) and the regime meters; the scene ends with an
// outcome written in the chronicle and in the chain of causes. A scene costs one day of the week to start (the price is said on the button) and can be left at any beat: leaving
// it applies only what was already chosen. Then the CINEMATICS: automatic, skippable sequences (coronation, succession, oath of the Government, inauguration of the President),
// queued by the store when the event happens; they change nothing — they show what happened.
// Pure: the store keeps state.countryScene and state.cinematics and applies the effects this module returns.
const clamp = (value, low = 0, high = 100) => Math.max(low, Math.min(high, value));
const round1 = value => Math.round(value * 10) / 10;
const hashOf = text => { let h = 2166136261 >>> 0; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };

// fx keys: group:<id> (stance of a social group), efficiency (administration), freedom/scrutiny (media), independence (justice), trust, satisfaction (society),
// legitimacy/stability/loyalty/dissent/opposition/repression/resentment (regime meters), stabilityGov (the Government)
export const COUNTRY_SCENES = Object.freeze({
  udienza: {
    family: 'civica', title: 'Audizione in commissione', setting: 'commissione', crowd: 0, needs: 'parliament',
    intro: 'La commissione ascolta i dirigenti del ministero sul ritardo dei pagamenti alle imprese. Le telecamere della web-tv sono accese.',
    beats: [
      { q: 'Il direttore generale minimizza: «Siamo nei tempi medi europei».', choices: [
        { id: 'dati', label: 'Lo incalzi con i dati dei ritardi', fx: { efficiency: 1.5, scrutiny: 2, 'group:imprese': 4 }, line: 'Hai messo il ministero davanti ai suoi numeri.' },
        { id: 'collabora', label: 'Proponi un tavolo tecnico', fx: { efficiency: 2.5, 'group:imprese': 2 }, line: 'Il tavolo tecnico parte la settimana prossima.' },
        { id: 'show', label: 'Fai un intervento per le telecamere', fx: { scrutiny: 4, trust: -0.2 }, line: 'Il tuo intervento gira sui social, il ministero si irrigidisce.' }] },
      { q: 'Un sindacalista chiede la parola: i dipendenti sono pochi e senza strumenti.', choices: [
        { id: 'ascolta', label: 'Gli dai la parola', fx: { 'group:sindacati': 5, efficiency: 0.5 }, line: 'Il sindacato apprezza l’ascolto.' },
        { id: 'digitale', label: 'Chiedi un piano di digitalizzazione', fx: { efficiency: 2, 'group:sindacati': -2 }, line: 'Il piano digitale entra nella risoluzione.' },
        { id: 'taglia', label: 'Tagli corto: i tempi sono stretti', fx: { 'group:sindacati': -5 }, line: 'Il sindacato esce dall’aula contrariato.' }] },
      { q: 'Il presidente chiede una sintesi per la risoluzione finale.', choices: [
        { id: 'scadenze', label: 'Scadenze precise e controlli', fx: { efficiency: 3, independence: 1, trust: 0.3 }, line: 'La risoluzione fissa scadenze e controlli.' },
        { id: 'fondi', label: 'Più fondi al ministero', fx: { efficiency: 2, satisfaction: 0.2, 'group:sindacati': 3 }, line: 'La risoluzione chiede più risorse.' },
        { id: 'rinvio', label: 'Un rinvio per approfondire', fx: { trust: -0.3 }, line: 'Tutto rinviato: la stampa parla di occasione persa.' }] }
    ]
  },
  'incontro-gruppo': {
    family: 'civica', title: 'Incontro con un gruppo sociale', setting: 'sala', crowd: 14,
    intro: 'Una delegazione entra con le sue richieste scritte. Dietro di loro, altri aspettano fuori.',
    beats: [
      { q: 'Aprono con la loro richiesta principale: {demand}', choices: [
        { id: 'impegno', label: 'Prendi un impegno preciso', fx: { 'group:@': 8, trust: 0.2 }, line: 'Hai preso un impegno: ora lo ricorderanno.' },
        { id: 'ascolto', label: 'Ascolti e prendi appunti', fx: { 'group:@': 3 }, line: 'Si sentono ascoltati, non ancora convinti.' },
        { id: 'realismo', label: 'Spieghi i limiti di bilancio', fx: { 'group:@': -3, trust: 0.2 }, line: 'Apprezzano la franchezza, non la risposta.' }] },
      { q: 'Uno di loro alza la voce: «Ce l’avete promesso anche l’anno scorso».', choices: [
        { id: 'calma', label: 'Riconosci gli errori passati', fx: { 'group:@': 4 }, line: 'Il tono si abbassa.' },
        { id: 'difendi', label: 'Difendi il lavoro fatto', fx: { 'group:@': -4, scrutiny: 1 }, line: 'La discussione si accende.' },
        { id: 'tavolo', label: 'Proponi un tavolo permanente', fx: { 'group:@': 5, efficiency: 0.5 }, line: 'Il tavolo permanente è fissato.' }] },
      { q: 'Fuori ci sono i giornalisti: cosa dici uscendo?', choices: [
        { id: 'insieme', label: '«Lavoriamo insieme»', fx: { 'group:@': 3, trust: 0.3 }, line: 'L’incontro va sui giornali come un passo avanti.' },
        { id: 'nessuna', label: 'Nessuna dichiarazione', fx: {}, line: 'Esci senza dire nulla.' },
        { id: 'merito', label: 'Ti prendi il merito', fx: { 'group:@': -2, scrutiny: 2 }, line: 'La delegazione non gradisce il tuo protagonismo.' }] }
    ]
  },
  assemblea: {
    family: 'civica', title: 'Assemblea pubblica', setting: 'piazza', crowd: 40,
    intro: 'La sala del consiglio non basta: l’assemblea si sposta in piazza. Centinaia di persone, i microfoni che fischiano.',
    beats: [
      { q: 'Il primo intervento attacca: servizi lenti, uffici chiusi, nessuno risponde.', choices: [
        { id: 'scuse', label: 'Chiedi scusa e prometti orari più lunghi', fx: { efficiency: 1, satisfaction: 0.3, trust: 0.2 }, line: 'La piazza applaude a metà.' },
        { id: 'numeri', label: 'Mostri i numeri dei miglioramenti', fx: { trust: 0.1, scrutiny: 1 }, line: 'Qualcuno fischia, qualcuno annuisce.' },
        { id: 'colpa', label: 'Dai la colpa a chi c’era prima', fx: { trust: -0.4 }, line: 'La piazza rumoreggia.' }] },
      { q: 'Una madre chiede della scuola del quartiere, chiusa per lavori da due anni.', choices: [
        { id: 'data', label: 'Dai una data per la riapertura', fx: { satisfaction: 0.5, 'group:studenti': 4 }, line: 'Una data detta in piazza: ora va rispettata.' },
        { id: 'sopralluogo', label: 'Proponi un sopralluogo insieme', fx: { 'group:studenti': 3, trust: 0.2 }, line: 'Il sopralluogo è fissato per sabato.' },
        { id: 'tecnici', label: 'Rimandi ai tecnici', fx: { trust: -0.2 }, line: 'La risposta non convince.' }] },
      { q: 'In chiusura, il comitato di quartiere chiede un impegno scritto.', choices: [
        { id: 'firma', label: 'Firmi davanti a tutti', fx: { trust: 0.5, efficiency: 1, 'group:pensionati': 3 }, line: 'Hai firmato: la piazza ti applaude.' },
        { id: 'delibera', label: 'Prometti una delibera', fx: { trust: 0.2 }, line: 'La delibera è promessa per il mese prossimo.' },
        { id: 'esci', label: 'Chiudi l’assemblea', fx: { trust: -0.3, 'group:pensionati': -2 }, line: 'Te ne vai tra i fischi.' }] }
    ]
  },
  golpe: {
    family: 'regime', title: 'La notte del colpo di Stato', setting: 'palazzo', crowd: 10, needs: 'regime',
    intro: 'Le tre del mattino. I carri sono davanti alla radio di Stato, i telefoni del palazzo squillano a vuoto.',
    beats: [
      { q: 'Il capo di stato maggiore chiede ordini.', choices: [
        { id: 'lealisti', label: 'Chiami i reparti leali', fx: { loyalty: 4, repression: 3, stability: 2 }, line: 'I reparti leali circondano il palazzo.' },
        { id: 'tratta', label: 'Mandi un emissario ai golpisti', fx: { loyalty: -2, opposition: -2, stability: 1 }, line: 'L’emissario parte nella notte.' },
        { id: 'fuggi', label: 'Prepari la fuga', fx: { loyalty: -6, legitimacy: -4 }, line: 'L’auto aspetta sul retro.' }] },
      { q: 'La radio trasmette un proclama dei golpisti.', choices: [
        { id: 'tv', label: 'Parli al Paese dalla televisione', fx: { legitimacy: 4, dissent: -2 }, line: 'Il tuo messaggio arriva prima dell’alba.' },
        { id: 'piazza', label: 'Chiami la gente in piazza', fx: { opposition: -3, dissent: 3, legitimacy: 2 }, line: 'Le piazze si riempiono.' },
        { id: 'silenzio', label: 'Resti in silenzio', fx: { legitimacy: -3 }, line: 'Il silenzio del palazzo pesa.' }] },
      { q: 'All’alba i golpisti esitano. Ultima mossa.', choices: [
        { id: 'perdona', label: 'Amnistia per chi si arrende', fx: { loyalty: 3, resentment: -3, stability: 3 }, line: 'Molti depongono le armi.' },
        { id: 'punisci', label: 'Arresti e processi', fx: { repression: 6, resentment: 4, stability: 2 }, line: 'Gli arresti cominciano all’alba.' },
        { id: 'elezioni', label: 'Prometti elezioni', fx: { legitimacy: 5, loyalty: -2, opposition: 2 }, line: 'La promessa di elezioni divide i golpisti.' }] }
    ]
  },
  piazza: {
    family: 'regime', title: 'La piazza in rivolta', setting: 'piazza', crowd: 46, needs: 'regime',
    intro: 'Decine di migliaia in piazza. Gli slogan arrivano fino alle finestre del palazzo.',
    beats: [
      { q: 'Il prefetto chiede se disperdere la folla.', choices: [
        { id: 'contieni', label: 'Contenere senza cariche', fx: { dissent: -1, repression: 1 }, line: 'La polizia fa cordone, nessuna carica.' },
        { id: 'disperdi', label: 'Disperdere la piazza', fx: { dissent: -4, repression: 6, resentment: 5, legitimacy: -3 }, line: 'Le cariche svuotano la piazza; le immagini fanno il giro del mondo.' },
        { id: 'lascia', label: 'Lasciarli manifestare', fx: { opposition: 2, legitimacy: 2 }, line: 'La piazza resta, pacifica.' }] },
      { q: 'I leader della protesta chiedono di essere ricevuti.', choices: [
        { id: 'ricevi', label: 'Li ricevi a palazzo', fx: { dissent: -3, opposition: 1, legitimacy: 2 }, line: 'L’incontro dura tre ore.' },
        { id: 'arresta', label: 'Li fai arrestare', fx: { repression: 5, resentment: 6, opposition: -2 }, line: 'Gli arresti infiammano la protesta.' },
        { id: 'ignora', label: 'Li ignori', fx: { dissent: 2 }, line: 'La protesta continua.' }] },
      { q: 'La notte cala. Cosa concedi?', choices: [
        { id: 'riforma', label: 'Una riforma promessa', fx: { dissent: -4, legitimacy: 3, loyalty: -1 }, line: 'La promessa raffredda la piazza.' },
        { id: 'coprifuoco', label: 'Il coprifuoco', fx: { dissent: -2, repression: 4, resentment: 3 }, line: 'Il coprifuoco svuota le strade.' },
        { id: 'nulla', label: 'Niente', fx: { dissent: 3, opposition: 2 }, line: 'La piazza annuncia che tornerà.' }] }
    ]
  },
  trattativa: {
    family: 'regime', title: 'La trattativa segreta', setting: 'sala', crowd: 4, needs: 'regime',
    intro: 'Una villa fuori città. Al tavolo l’opposizione, un vescovo come garante, i tuoi emissari.',
    beats: [
      { q: 'L’opposizione chiede la liberazione dei detenuti politici.', choices: [
        { id: 'concedi', label: 'Concedi', fx: { resentment: -5, legitimacy: 3, loyalty: -2 }, line: 'I primi detenuti escono la sera stessa.' },
        { id: 'meta', label: 'Solo una parte', fx: { resentment: -2, opposition: 1 }, line: 'Un gesto, non una svolta.' },
        { id: 'no', label: 'Rifiuti', fx: { opposition: 2, dissent: 2 }, line: 'L’opposizione minaccia di lasciare il tavolo.' }] },
      { q: 'Chiedono una data per elezioni libere.', choices: [
        { id: 'data', label: 'Dai una data', fx: { legitimacy: 5, opposition: 3, loyalty: -3 }, line: 'La data è fissata.' },
        { id: 'commissione', label: 'Una commissione costituente', fx: { legitimacy: 3, stability: 1 }, line: 'Nasce la commissione costituente.' },
        { id: 'rinvio', label: 'Rinvii', fx: { dissent: 2, legitimacy: -1 }, line: 'La trattativa si raffredda.' }] },
      { q: 'Il garante propone un comunicato congiunto.', choices: [
        { id: 'firma', label: 'Firmi', fx: { legitimacy: 3, dissent: -3, stability: 2 }, line: 'Il comunicato congiunto esce in serata.' },
        { id: 'riserva', label: 'Firmi con riserva', fx: { legitimacy: 1 }, line: 'Un comunicato pieno di distinguo.' },
        { id: 'rompi', label: 'Rompi la trattativa', fx: { opposition: 3, dissent: 3, repression: 2 }, line: 'La trattativa è finita.' }] }
    ]
  },
  'crisi-palazzo': {
    family: 'regime', title: 'Crisi a palazzo', setting: 'palazzo', crowd: 6, needs: 'regime',
    intro: 'Il consiglio ristretto è spaccato: i generali da una parte, i tecnocrati dall’altra, la corte in mezzo.',
    beats: [
      { q: 'I generali chiedono più fondi e più poteri.', choices: [
        { id: 'concedi', label: 'Concedi', fx: { loyalty: 5, legitimacy: -2, satisfaction: -0.3 }, line: 'I generali sono soddisfatti, il bilancio meno.' },
        { id: 'parte', label: 'Una parte', fx: { loyalty: 2 }, line: 'Un compromesso che non convince nessuno.' },
        { id: 'no', label: 'Rifiuti', fx: { loyalty: -5, stability: -2 }, line: 'I generali escono senza salutare.' }] },
      { q: 'I tecnocrati propongono un piano di riforme economiche.', choices: [
        { id: 'riforme', label: 'Approvi il piano', fx: { satisfaction: 0.5, legitimacy: 2, loyalty: -1 }, line: 'Il piano parte.' },
        { id: 'parziale', label: 'Solo le misure popolari', fx: { satisfaction: 0.3, dissent: -1 }, line: 'Le misure popolari passano.' },
        { id: 'rinvia', label: 'Rinvii', fx: { stability: -1 }, line: 'I tecnocrati minacciano le dimissioni.' }] },
      { q: 'Bisogna scegliere chi esce dal consiglio.', choices: [
        { id: 'generale', label: 'Il generale più ambizioso', fx: { loyalty: -2, stability: 3, opposition: -1 }, line: 'Il generale è mandato in un’ambasciata lontana.' },
        { id: 'tecnocrate', label: 'Il tecnocrate più critico', fx: { loyalty: 2, legitimacy: -2 }, line: 'Il tecnocrate si dimette con una lettera durissima.' },
        { id: 'nessuno', label: 'Nessuno', fx: { stability: -2 }, line: 'Il consiglio resta spaccato.' }] }
    ]
  }
});
export const COUNTRY_SCENE_RULES = Object.freeze({ ap: 1, cooldownWeeks: 3 });

// What a choice asks and what it risks, said on its button BEFORE it is made: `cost` in political capital, `need` a quality of the player, `risk` a probability (lowered by a quality) with its own effects.
// The roll is fixed by the seed of the scene, so reopening it never draws again. Every moment keeps at least one choice that asks nothing (scripts/check-country-scenes.mjs).
const STAT_WORDS = Object.freeze({ experience: 'esperienza', influence: 'influenza', reputation: 'reputazione', notoriety: 'notorietà' });
export const SCENE_TERMS = Object.freeze({
  udienza: {
    dati: { risk: { p: .3, stat: 'experience', fx: { 'group:imprese': -3, trust: -.2 }, line: 'I dati che citi sono di un anno fa: il direttore ti corregge in diretta.' } },
    collabora: { cost: 1 }, show: { risk: { p: .35, stat: 'reputation', fx: { trust: -.3 }, line: 'Il video gira con un titolo ironico: sembra solo uno spot.' } },
    digitale: { cost: 1 }, scadenze: { need: { stat: 'influence', min: 25 } }, fondi: { cost: 2 }
  },
  'incontro-gruppo': {
    impegno: { cost: 2 }, tavolo: { cost: 1 }, difendi: { risk: { p: .35, stat: 'reputation', fx: { 'group:@': -4 }, line: 'Due delegati si alzano ed escono dalla sala.' } },
    insieme: { need: { stat: 'reputation', min: 25 } }, merito: { risk: { p: .45, stat: 'notoriety', fx: { trust: -.3 }, line: 'La delegazione ti smentisce davanti alle telecamere.' } }
  },
  assemblea: {
    numeri: { risk: { p: .3, stat: 'experience', fx: { trust: -.3 }, line: 'Un cittadino mostra la bolletta: i tuoi numeri non lo convincono.' } }, colpa: { risk: { p: .4, stat: 'reputation', fx: { trust: -.3 }, line: 'Qualcuno ricorda che c’eri anche tu.' } },
    data: { cost: 1, risk: { p: .25, stat: 'influence', fx: { satisfaction: -.4, trust: -.2 }, line: 'Dal fondo l’architetto scuote la testa: quella data non è realistica.' } }, firma: { cost: 2, need: { stat: 'reputation', min: 25 } }
  },
  golpe: {
    lealisti: { cost: 3 }, tratta: { risk: { p: .35, stat: 'influence', fx: { stability: -3 }, line: 'L’emissario viene trattenuto dai congiurati.' } },
    tv: { risk: { p: .3, stat: 'notoriety', fx: { legitimacy: -4 }, line: 'Il segnale cade a metà del messaggio.' } }, piazza: { cost: 2, risk: { p: .3, stat: 'reputation', fx: { dissent: 3, stability: -2 }, line: 'Vicino alla radio di Stato la folla e i militari si fronteggiano per ore.' } },
    perdona: { cost: 2 }, elezioni: { need: { stat: 'reputation', min: 25 } }
  },
  piazza: {
    disperdi: { risk: { p: .45, stat: 'experience', fx: { dissent: 5, legitimacy: -3 }, line: 'Un reparto si rifiuta di avanzare: il video fa il giro del Paese.' } }, ricevi: { cost: 1 },
    arresta: { risk: { p: .35, stat: 'influence', fx: { dissent: 4 }, line: 'Nella notte la piazza raddoppia.' } }, riforma: { cost: 2 }, coprifuoco: { cost: 1 }
  },
  trattativa: {
    concedi: { cost: 2 }, no: { risk: { p: .35, stat: 'influence', fx: { opposition: 2, legitimacy: -2 }, line: 'La notizia del rifiuto esce prima della fine dell’incontro.' } },
    data: { cost: 2 }, commissione: { cost: 1 }, firma: { need: { stat: 'reputation', min: 25 } }
  },
  'crisi-palazzo': {
    concedi: { cost: 2 }, no: { risk: { p: .3, stat: 'influence', fx: { stability: -3 }, line: 'I generali si riuniscono altrove, senza di te.' } }, riforme: { cost: 2 },
    generale: { cost: 1, risk: { p: .3, stat: 'influence', fx: { loyalty: -4 }, line: 'Il generale rifiuta l’incarico all’estero e resta in città.' } }
  }
});
// How the room answers to the whole scene: the mood starts in the middle, every choice moves it, and at the end it decides which of three results the scene has (each with its own effects).
export const SCENE_RESULTS = Object.freeze({
  udienza: { mood: 'Consenso in commissione', vote: 15, win: ['Risoluzione approvata', 'La commissione vota: la risoluzione passa con una maggioranza larga.', { efficiency: 1, trust: .2 }], mid: ['Approvata di misura', 'Un voto di scarto: la risoluzione passa, ma il ministero prende tempo.', {}], lose: ['Risoluzione respinta', 'La maggioranza dei commissari vota contro: si torna al punto di partenza.', { trust: -.2, efficiency: -.5 }] },
  'incontro-gruppo': { mood: 'Fiducia della delegazione', win: ['Accordo raggiunto', 'La delegazione firma una dichiarazione comune e ti accompagna all’uscita.', { 'group:@': 4 }], mid: ['Vi rivedrete', 'Nessun accordo, ma un altro appuntamento in agenda.', {}], lose: ['Incontro fallito', 'La delegazione se ne va prima dei saluti.', { 'group:@': -4 }] },
  assemblea: { mood: 'Umore della piazza', win: ['La piazza è con te', 'Il comitato di quartiere propone di rivedersi ogni tre mesi.', { trust: .3, satisfaction: .2 }], mid: ['Piazza divisa', 'Metà applaude, metà aspetta i fatti.', {}], lose: ['Piazza contro', 'Il comitato annuncia una protesta davanti al municipio.', { trust: -.3 }] },
  golpe: { mood: 'Tenuta del palazzo', win: ['Il palazzo tiene', 'All’alba i congiurati si consegnano: il potere resta dov’era.', { stability: 3, legitimacy: 2 }], mid: ['Una tregua armata', 'Nessuno cede e nessuno attacca: l’apparato resta diviso.', {}], lose: ['Palazzo isolato', 'I reparti incerti passano dall’altra parte.', { stability: -4, loyalty: -3 }] },
  piazza: { mood: 'Calma nella piazza', win: ['La piazza si scioglie', 'I portavoce invitano tutti a tornare a casa.', { dissent: -3 }], mid: ['Un presidio resta', 'Poche tende davanti al palazzo: la protesta aspetta.', {}], lose: ['La rivolta si allarga', 'Altre tre città scendono in piazza.', { dissent: 4, opposition: 2 }] },
  trattativa: { mood: 'Fiducia al tavolo', win: ['Intesa firmata', 'Il garante legge il testo: le due parti si stringono la mano.', { legitimacy: 2, dissent: -2 }], mid: ['Il tavolo continua', 'Si riprende tra qualche settimana, senza vincitori.', {}], lose: ['Tavolo rotto', 'L’opposizione racconta ai giornali la sua versione.', { opposition: 3 }] },
  'crisi-palazzo': { mood: 'Unità del consiglio', win: ['Consiglio ricompattato', 'Generali e tecnocrati escono insieme davanti alle telecamere.', { stability: 2, loyalty: 1 }], mid: ['Equilibrio fragile', 'Ognuno torna nel suo ufficio con le sue riserve.', {}], lose: ['Consiglio spaccato', 'Due membri fanno sapere che non verranno alla prossima riunione.', { stability: -3 }] }
});
const MOOD_WEIGHT = Object.freeze({ trust: 10, satisfaction: 10, efficiency: 2.5, independence: 2.5, legitimacy: 2.5, stability: 2.5, loyalty: 1.5, dissent: -2, opposition: -1.5, resentment: -2 });
const moodOfFx = fx => Math.round(clamp(Object.entries(fx ?? {}).reduce((sum, [key, value]) => sum + value * (key.startsWith('group:') ? 1.6 : MOOD_WEIGHT[key] ?? 0), 0), -22, 22));
// the words of whoever stands in front of the player, by how the choice was taken
const REPLIES = Object.freeze({
  civica: { up: ['«Questo è un impegno serio.»', '«Finalmente una risposta chiara.»', '«Così si può lavorare insieme.»'], flat: ['«Vedremo i fatti.»', '«Ne prendiamo nota.»', '«È un inizio, niente di più.»'], down: ['«Non è una risposta.»', '«Ci aspettavamo altro da lei.»', '«Allora siamo venuti per niente.»'] },
  regime: { up: ['«È la mossa giusta.»', '«Così il Paese può respirare.»', '«Riferirò ai miei.»'], flat: ['«Il tempo stringe.»', '«Non basta ancora.»', '«Resta da vedere chi obbedirà.»'], down: ['«Se ne pentirà.»', '«Non finisce qui.»', '«Ha scelto la strada peggiore.»'] }
});
const replyOf = (scene, mood) => { const list = REPLIES[scene.family]?.[mood > 2 ? 'up' : mood < -2 ? 'down' : 'flat'] ?? REPLIES.civica.flat; return list[hashOf(`${scene.seed}|${scene.beat}`) % list.length]; };
const riskOf = (risk, stats = {}) => risk ? Math.max(.05, Math.min(.9, risk.p * (1.35 - (stats[risk.stat] ?? 50) / 100 * .7))) : 0;
const resolveFx = (fx, scene) => Object.fromEntries(Object.entries(fx ?? {}).map(([key, value]) => [resolveKey(key, scene), value]));

// which scenes the player can start now: the civic ones in any form where the institution exists (the hearing needs a Parliament), the regime ones only under a regime
export function countrySceneList(state, { hasParliament = true, regime = false, week = 0, ap = 0 } = {}) {
  const open = state?.countryScene && !state.countryScene.applied ? state.countryScene : null;
  return Object.entries(COUNTRY_SCENES).map(([id, spec]) => {
    const last = state?.countrySceneUses?.[id];
    const wait = last == null ? 0 : Math.max(0, COUNTRY_SCENE_RULES.cooldownWeeks - (week - last));
    const reason = spec.needs === 'regime' && !regime ? null : spec.needs === 'parliament' && !hasParliament ? 'Senza un Parlamento non ci sono audizioni.' : open ? (open.kind === id ? null : `Hai lasciato in sospeso «${open.title}»: chiudi prima quella.`) : wait ? `Di nuovo possibile tra ${wait} settimane.` : ap < COUNTRY_SCENE_RULES.ap ? 'Non hai giorni a sufficienza.' : null;
    const unlock = !reason ? null : spec.needs === 'parliament' && !hasParliament ? { text: 'Torna possibile quando l’ordinamento prevede di nuovo un Parlamento eletto.', nav: 'regime', label: 'Vai a Ordinamento' } : open ? null : wait ? { text: 'Chiudi le settimane che mancano: la scena si riapre da sola.' } : { text: 'I giorni tornano disponibili quando chiudi la settimana.' };
    if (spec.needs === 'regime' && !regime) return null;
    if (spec.family === 'civica' && regime && spec.needs === 'parliament' && !hasParliament) return null;
    return { id, title: spec.title, family: spec.family, intro: spec.intro, kind: id, setting: spec.setting, crowd: spec.crowd, available: !reason, reason, unlock, resume: open?.kind === id ? { beat: open.beat + 1, beats: spec.beats.length } : null, results: ['win', 'mid', 'lose'].map(level => SCENE_RESULTS[id][level][0]), priceText: `${COUNTRY_SCENE_RULES.ap} giorno` };
  }).filter(Boolean);
}
// the group of the meeting: the most hostile strong one (it is the one that asks to be heard)
export const sceneGroupOf = civic => Object.entries(civic?.groups ?? {}).sort((a, b) => (a[1].stance - a[1].strength / 4) - (b[1].stance - b[1].strength / 4))[0]?.[0] ?? 'sindacati';

export function startCountryScene(kind, { week, date, civic = null, groups = {}, group: wanted = null, salt = '' } = {}) {
  const spec = COUNTRY_SCENES[kind];
  if (!spec) throw new Error('Scena sconosciuta.');
  const group = kind === 'incontro-gruppo' ? (wanted && groups[wanted] ? wanted : sceneGroupOf(civic)) : null;
  return { kind, title: spec.title, family: spec.family, setting: spec.setting, crowd: spec.crowd, group, groupLabel: group ? groups[group]?.label ?? group : null, demand: group ? civic?.groups?.[group]?.demand ?? groups[group]?.demand ?? '' : '', beat: 0, choices: [], fx: {}, lines: [], week, date, seed: `${kind}|${date}${salt ? `|${salt}` : ''}`, mood: 50, done: false };
}
const resolveKey = (key, scene) => key.replace('@', scene.group ?? 'sindacati');
// why a choice cannot be made now (null when it can)
const lockOf = (terms, { capital = Infinity, stats = {} } = {}) => terms?.need && (stats[terms.need.stat] ?? 50) < terms.need.min ? `Serve ${STAT_WORDS[terms.need.stat]} almeno ${terms.need.min}: ora è ${Math.round(stats[terms.need.stat] ?? 50)}.` : (terms?.cost ?? 0) > capital ? `Servono ${terms.cost} punti di capitale politico.` : null;
export function chooseCountryScene(scene, choiceId, context = {}) {
  const spec = COUNTRY_SCENES[scene?.kind];
  const beat = spec?.beats[scene.beat];
  const choice = beat?.choices.find(item => item.id === choiceId);
  if (!choice || scene.done) throw new Error('Scelta non valida.');
  const terms = SCENE_TERMS[scene.kind]?.[choiceId] ?? {}, lock = lockOf(terms, context);
  if (lock) throw new Error(lock);
  const fx = { ...scene.fx }, add = part => { for (const [k, value] of Object.entries(resolveFx(part, scene))) fx[k] = round1((fx[k] ?? 0) + value); };
  const slipped = Boolean(terms.risk) && hashOf(`${scene.seed}|${scene.beat}|${choiceId}`) % 1000 / 1000 < riskOf(terms.risk, context.stats);
  add(choice.fx); if (slipped) add(terms.risk.fx);
  const moved = moodOfFx(choice.fx) + (slipped ? moodOfFx(terms.risk.fx) - 4 : 0), mood = Math.round(clamp((scene.mood ?? 50) + moved)), lines = [...scene.lines, slipped ? `${choice.line} ${terms.risk.line}` : choice.line];
  const next = { ...scene, beat: scene.beat + 1, choices: [...scene.choices, choiceId], fx, lines, mood, last: { moved, slipped, reply: replyOf(scene, moved) }, spent: (scene.spent ?? 0) + (terms.cost ?? 0) };
  if (next.beat < spec.beats.length) return { ...next, done: false, cost: terms.cost ?? 0 };
  const rule = SCENE_RESULTS[scene.kind], level = mood >= 60 ? 'win' : mood >= 46 ? 'mid' : 'lose', [title, text, extra] = rule[level];
  add(extra);
  const yes = rule.vote ? level === 'win' ? Math.min(rule.vote - 1, 9 + Math.round((mood - 60) / 10)) : level === 'mid' ? 8 : Math.max(2, 7 - Math.round((45 - mood) / 10)) : null;
  return { ...next, fx, done: true, cost: terms.cost ?? 0, result: { level, title, text, ...(yes === null ? {} : { yes, no: rule.vote - yes }) } };
}
const FX_WORDS = Object.freeze({ efficiency: 'efficienza della PA', scrutiny: 'attenzione dei media', freedom: 'libertà di stampa', independence: 'indipendenza della giustizia', trust: 'fiducia', satisfaction: 'soddisfazione', legitimacy: 'legittimità', stability: 'stabilità', stabilityGov: 'stabilità del Governo', loyalty: 'fedeltà dell’apparato', dissent: 'dissenso', opposition: 'opposizione', repression: 'repressione', resentment: 'risentimento' });
const BAD_WHEN_UP = new Set(['dissent', 'opposition', 'repression', 'resentment', 'scrutiny']);
const GROUP_WORDS = Object.freeze({ sindacati: 'Sindacati', imprese: 'Imprese', ambientalisti: 'Ambientalisti', agricoltori: 'Agricoltori', studenti: 'Studenti', pensionati: 'Pensionati' });
// the effects as a list for the screen: name, value written the Italian way, and whether it helps
export const sceneFxList = (fx, scene = {}) => Object.entries(resolveFx(fx, scene)).filter(([, value]) => value).map(([key, value]) => ({ key, label: key.startsWith('group:') ? GROUP_WORDS[key.slice(6)] ?? key.slice(6) : FX_WORDS[key] ?? key, value, text: `${value > 0 ? '+' : '−'}${String(Math.abs(value)).replace('.', ',')}`, good: BAD_WHEN_UP.has(key) ? value < 0 : value > 0 }));
export function countrySceneNode(scene, context = {}) {
  const spec = COUNTRY_SCENES[scene?.kind];
  if (!spec) return null;
  const beat = spec.beats[scene.beat], rule = SCENE_RESULTS[scene.kind];
  const choiceView = item => { const terms = SCENE_TERMS[scene.kind]?.[item.id] ?? {}; return { id: item.id, label: item.label, effects: sceneFxList(item.fx, scene), cost: terms.cost ?? 0, need: terms.need ? { word: STAT_WORDS[terms.need.stat], min: terms.need.min } : null, risk: terms.risk ? { percent: Math.round(riskOf(terms.risk, context.stats) * 100), effects: sceneFxList(terms.risk.fx, scene), word: STAT_WORDS[terms.risk.stat] } : null, locked: lockOf(terms, context) }; };
  return { kind: scene.kind, family: spec.family, title: spec.title, intro: spec.intro, setting: spec.setting, crowd: spec.crowd, beat: scene.beat, beats: spec.beats.length, done: scene.done, question: beat ? beat.q.replace('{demand}', scene.demand || 'più attenzione.') : null, choices: beat ? beat.choices.map(choiceView) : [], lines: scene.lines, groupLabel: scene.groupLabel, fx: scene.fx, mood: { label: rule.mood, value: Math.round(scene.mood ?? 50), moved: scene.last?.moved ?? 0 }, last: scene.last ?? null, result: scene.result ? { ...scene.result, effects: sceneFxList(scene.fx, scene) } : null, spent: scene.spent ?? 0 };
}
// the effects of a scene on the engines (applied by the store once, at the end or when the player leaves)
export function applyCountryScene(state, scene) {
  let next = state;
  const fx = scene.fx ?? {};
  const civic = next.civic ? structuredClone(next.civic) : null;
  if (civic) {
    for (const [key, value] of Object.entries(fx)) if (key.startsWith('group:')) { const id = key.slice(6); if (civic.groups[id]) civic.groups[id] = { ...civic.groups[id], stance: clamp(civic.groups[id].stance + value, -100, 100), ignoredWeeks: 0 }; }
    if (fx.efficiency) civic.administration = { ...civic.administration, efficiency: clamp(round1(civic.administration.efficiency + fx.efficiency)) };
    if (fx.scrutiny) civic.media = { ...civic.media, scrutiny: clamp(round1(civic.media.scrutiny + fx.scrutiny)) };
    if (fx.freedom) civic.media = { ...civic.media, freedom: clamp(round1(civic.media.freedom + fx.freedom)) };
    if (fx.independence) civic.justice = { ...civic.justice, independence: clamp(round1(civic.justice.independence + fx.independence)) };
    next = { ...next, civic };
  }
  if (next.society && (fx.trust || fx.satisfaction)) next = { ...next, society: { ...next.society, trust: clamp(round1((next.society.trust ?? 50) + (fx.trust ?? 0))), satisfaction: clamp(round1((next.society.satisfaction ?? 50) + (fx.satisfaction ?? 0))) } };
  if (fx.stabilityGov && next.parliament?.government) next = { ...next, parliament: { ...next.parliament, government: { ...next.parliament.government, stability: clamp(Math.round((next.parliament.government.stability ?? 50) + fx.stabilityGov)) } } };
  const meterKeys = ['legitimacy', 'stability', 'loyalty', 'dissent', 'opposition', 'repression', 'resentment'];
  if (next.regime?.meters && meterKeys.some(key => fx[key])) next = { ...next, regime: { ...next.regime, meters: Object.fromEntries(Object.entries(next.regime.meters).map(([key, value]) => [key, fx[key] ? clamp(round1(value + fx[key])) : value])) } };
  return next;
}
export const countrySceneSummary = scene => sceneFxList(scene.fx, scene).map(item => `${item.label} ${item.text}`).join(' · ');

// ---------- the cinematics ----------
export const CINEMATICS = Object.freeze({
  incoronazione: { title: 'Incoronazione', frames: ['La cattedrale è piena dall’alba.', 'La corona passa di mano davanti alla corte e agli ambasciatori.', '{name} è il nuovo sovrano.'] },
  successione: { title: 'Successione', frames: ['Il palazzo annuncia la notizia con un comunicato di poche righe.', 'Le guardie cambiano davanti al portone.', '{name} assume la guida del Paese.'] },
  giuramento: { title: 'Giuramento del Governo', frames: ['Il Salone delle Feste del Quirinale.', 'Uno alla volta, i ministri leggono la formula.', '{name} giura nelle mani del Presidente della Repubblica.'] },
  'giuramento-corona': { title: 'Giuramento del Governo', frames: ['La sala del trono del palazzo reale.', 'Uno alla volta, i ministri leggono la formula davanti alla corte.', '{name} giura nelle mani del Sovrano.'] },
  'colpo-di-stato': { title: 'Colpo di Stato', frames: ['Nella notte i blindati circondano il palazzo del governo.', 'All’alba la radio di Stato legge un proclama dei militari.', '{name} guida la giunta: {other} è deposto.'] },
  transizione: { title: 'La transizione', frames: ['La giunta firma il decreto che convoca le elezioni.', 'I partiti tornano nelle piazze, i prigionieri politici escono.', '{name} accompagna il Paese verso istituzioni libere.'] },
  insediamento: { title: 'Insediamento del Presidente', frames: ['Le Camere riunite in seduta comune.', 'Il giuramento sulla Costituzione, poi il messaggio al Paese.', '{name} è il Presidente della Repubblica.'] }
});
// A ceremony is also a decision: the first words (or the first act) of whoever is in it, with small real effects. «Salta» leaves it unsaid: nothing changes.
export const CINEMATIC_CHOICES = Object.freeze({
  incoronazione: { q: 'Quale messaggio esce dal palazzo?', options: [['clemenza', 'Un atto di clemenza', { resentment: -2, loyalty: -1 }], ['continuita', 'Continuità con il regno passato', { stability: 2 }], ['fasto', 'Una festa per la capitale', { legitimacy: 1, satisfaction: -.1 }]] },
  successione: { q: 'Come si presenta il passaggio?', options: [['unita', 'Un appello all’unità', { stability: 1, dissent: -1 }], ['svolta', 'L’annuncio di una svolta', { legitimacy: 2, loyalty: -2 }], ['silenzio', 'Un comunicato di poche righe', {}]] },
  giuramento: { q: 'Che cosa dici uscendo dal Quirinale?', options: [['programma', 'Tre impegni e una data', { trust: .3, stabilityGov: -1 }], ['squadra', 'Un ringraziamento alla maggioranza', { stabilityGov: 2 }], ['opposizioni', 'Una mano tesa alle opposizioni', { trust: .2 }]] },
  'giuramento-corona': { q: 'Che cosa dici uscendo dal palazzo?', options: [['corona', 'Fedeltà alla Corona', { loyalty: 2 }], ['paese', 'Un impegno verso il Paese', { legitimacy: 1, trust: .2 }], ['squadra', 'Un ringraziamento alla maggioranza', { stabilityGov: 2 }]] },
  'colpo-di-stato': { q: 'All’alba tocca anche a te: che posizione prendi?', options: [['condanna', 'Condanni il colpo di Stato', { legitimacy: -2, opposition: 2, trust: .3 }], ['prudenza', 'Chiedi che nessuno venga colpito', { resentment: -2 }], ['attesa', 'Non ti esponi', { stability: 1 }]] },
  transizione: { q: 'Quale garanzia chiedi per prima?', options: [['stampa', 'Stampa libera da domani', { freedom: 3, legitimacy: 1 }], ['prigionieri', 'La liberazione dei detenuti politici', { resentment: -3 }], ['data', 'La data del voto scritta nel decreto', { legitimacy: 3, loyalty: -1 }]] },
  insediamento: { q: 'Quale parola resta del tuo messaggio?', options: [['unita', 'Unità', { trust: .3 }], ['regole', 'Regole uguali per tutti', { independence: 1.5 }], ['ascolto', 'Ascolto', { satisfaction: .2 }]] }
});
export const cinematicChoices = kind => { const item = CINEMATIC_CHOICES[kind]; return item ? { question: item.q, options: item.options.map(([id, label, fx]) => ({ id, label, effects: sceneFxList(fx), fx })) } : null; };
// cast: who is on the stage of the ceremony — the protagonist (name, title, `player` when it is the player) and who officiates or loses the power (name, title); stored with the shot, so
// a cinematic seen later shows the people of that day. A shot saved before the cast simply has none (the view draws its emblem).
export const cinematicOf = (kind, name, date, { cast = null, other = '' } = {}) => CINEMATICS[kind] ? { id: `${kind}|${date}|${hashOf(name)}`, kind, title: CINEMATICS[kind].title, frames: CINEMATICS[kind].frames.map(text => text.replace('{name}', name).replace('{other}', other || 'il vecchio capo')), date, ...(cast ? { cast } : {}) } : null;
const castMember = (id, name, title, extra = {}) => ({ id: `cine-${hashOf(`${id}|${name}`)}`, name: String(name ?? ''), title, ...extra });
// what changed this week that deserves a cinematic (before → after)
export function cinematicsBetween(before, after, date) {
  const out = [];
  const regimeBefore = before?.regime, regimeAfter = after?.regime;
  const headBefore = regimeBefore?.head?.name, headAfter = regimeAfter?.head?.name;
  const playerName = [after?.career?.firstName, after?.career?.lastName].filter(Boolean).join(' ') || 'Il nuovo Presidente del Consiglio';
  const formChanged = regimeBefore?.form && regimeAfter?.form && regimeBefore.form !== regimeAfter.form;
  // a coup that took the power (the form became a junta) and a junta that hands it back are not a «succession»: they have their own ceremony
  if (formChanged && regimeAfter.form === 'giunta-militare' && headAfter) out.push(cinematicOf('colpo-di-stato', headAfter, date, { other: headBefore, cast: [castMember('golpe', headAfter, regimeAfter.head.title ?? 'Capo della giunta', { uniform: 'militare', player: Boolean(regimeAfter.head.player), ...(/^(Gen\.|Generale)\s/.test(headAfter) ? { gender: 'uomo' } : {}) }), castMember('deposto', headBefore ?? '', regimeBefore.head?.title ?? 'Capo deposto', { player: Boolean(regimeBefore.head?.player), crown: /monarchia/.test(regimeBefore.form ?? '') })] }));
  else if (formChanged && regimeAfter.form === 'transizione-democratica') out.push(cinematicOf('transizione', headAfter ?? headBefore ?? 'La giunta', date, { cast: [castMember('transizione', headAfter ?? headBefore ?? '', regimeAfter.head?.title ?? 'Capo della giunta', { uniform: regimeBefore.form === 'giunta-militare' ? 'militare' : null }), castMember('popolo', playerName, 'Tu', { player: true })] }));
  else if (headAfter && headBefore && headAfter !== headBefore) {
    const crown = /monarchia/.test(regimeAfter.form ?? '');
    out.push(cinematicOf(crown ? 'incoronazione' : 'successione', headAfter, date, { cast: [castMember('capo', headAfter, regimeAfter.head.title ?? (crown ? 'Sovrano' : 'Capo dello Stato'), { crown, player: Boolean(regimeAfter.head.player) }), castMember('officiante', crown ? 'Arcivescovo' : (headBefore ?? ''), crown ? 'Officia il rito' : 'Il predecessore')] }));
  }
  const govBefore = before?.parliament?.government, govAfter = after?.parliament?.government;
  if (govAfter && ['active'].includes(govAfter.status) && (govAfter.id ?? govAfter.formedAt) !== (govBefore?.id ?? govBefore?.formedAt) && govAfter.primeMinister === 'player') {
    const crown = /monarchia/.test(regimeAfter?.form ?? '');
    const officiant = crown ? castMember('sovrano', regimeAfter?.head?.name ?? 'Il Sovrano', regimeAfter?.head?.title ?? 'Sovrano', { crown: true }) : castMember('quirinale', after?.presidency?.incumbent?.name ?? 'Il Presidente della Repubblica', 'Presidente della Repubblica');
    out.push(cinematicOf(crown ? 'giuramento-corona' : 'giuramento', playerName, date, { cast: [castMember('premier', playerName, 'Presidente del Consiglio', { player: true }), officiant] }));
  }
  const presBefore = before?.presidency?.incumbent, presAfter = after?.presidency?.incumbent;
  if (presAfter && presAfter.kind === 'giocatore' && presBefore?.kind !== 'giocatore') out.push(cinematicOf('insediamento', presAfter.name ?? 'Il nuovo Presidente', date, { cast: [castMember('presidente', presAfter.name ?? 'Il nuovo Presidente', 'Presidente della Repubblica', { player: true }), castMember('camera', 'Presidente della Camera', 'Presiede la seduta comune')] }));
  return out.filter(Boolean);
}
// The people of a country scene: who the player faces, with a name, a title and the place, stable for that scene (its kind, week and group), so a scene resumed keeps its faces.
// The regime scenes put the real head of the regime (or the plotting general) in front of the player; the civic ones a person of the group, the committee or the square.
const FIRST = { m: ['Marco', 'Paolo', 'Stefano', 'Andrea', 'Luca', 'Giorgio', 'Roberto'], f: ['Anna', 'Chiara', 'Francesca', 'Laura', 'Silvia', 'Elena', 'Giulia'] };
const LAST = ['Ferrari', 'Galli', 'Rinaldi', 'Moretti', 'Fabbri', 'Bernardi', 'Colombo', 'Testa', 'Sartori', 'Marini', 'Leone', 'Pellegrini'];
export function sceneCounterpart(scene, { regime = null } = {}) {
  if (!scene) return null;
  const h = hashOf(`${scene.kind}|${scene.week}|${scene.group ?? ''}`);
  const female = h % 2 === 0;
  const name = `${(female ? FIRST.f : FIRST.m)[h % 7]} ${LAST[(h >>> 4) % LAST.length]}`;
  const person = (title, place, extra = {}) => ({ id: `cs-${scene.kind}-${h}`, name, gender: female ? 'donna' : 'uomo', title, place, ...extra });
  const head = regime?.head && !regime.ended ? regime.head : null;
  const headPerson = (place, extra = {}) => ({ id: `cs-capo-${hashOf(head.name)}`, name: head.name, title: head.title ?? 'Capo dello Stato', place, crown: /monarchia/.test(regime.form ?? ''), uniform: regime.form === 'giunta-militare' ? 'militare' : null, ...(/^(Gen\.|Generale)\s/.test(head.name) ? { gender: 'uomo' } : {}), ...extra });
  switch (scene.kind) {
    case 'udienza': return person(female ? 'Presidente della commissione' : 'Presidente della commissione', 'Aula della commissione');
    case 'incontro-gruppo': return person(`Portavoce · ${scene.groupLabel ?? 'gruppo sociale'}`, `Sede · ${scene.groupLabel ?? 'gruppo sociale'}`);
    case 'assemblea': return person(female ? 'Moderatrice dell’assemblea' : 'Moderatore dell’assemblea', 'Piazza del municipio');
    case 'golpe': return regime?.coup?.leader ? { id: `cs-golpe-${hashOf(regime.coup.leader)}`, name: regime.coup.leader, gender: 'uomo', title: 'Capo dei congiurati', place: 'Palazzo del governo · notte', uniform: 'militare' } : person('Ufficiale dei congiurati', 'Palazzo del governo · notte', { uniform: 'militare' });
    case 'piazza': return person(female ? 'Portavoce dei manifestanti' : 'Portavoce dei manifestanti', 'Piazza centrale della capitale');
    case 'trattativa': return head && !head.player ? headPerson('Una sala riservata') : person(female ? 'Leader dell’opposizione' : 'Leader dell’opposizione', 'Una sala riservata');
    case 'crisi-palazzo': return head && !head.player ? headPerson('Palazzo del potere') : person(female ? 'Capo di gabinetto' : 'Capo di gabinetto', 'Palazzo del potere');
    // the people of a decision of «Società e istituzioni» (civic-engine.js CIVIC_DECISIONS)
    case 'sciopero': return person(`Portavoce · ${scene.groupLabel ?? 'gruppo sociale'}`, 'Piazza del ministero');
    case 'inchiesta': return person(female ? 'Direttrice della testata' : 'Direttore della testata', 'Redazione del giornale');
    case 'fuga': return person(female ? 'Capo ufficio stampa' : 'Capo ufficio stampa', 'Sala stampa');
    case 'riformaPa': return person(female ? 'Direttrice generale' : 'Direttore generale', 'Uffici del ministero');
    // the people of the stages of the movement («Rivoluzione»)
    case 'mv-fondazione': return person(female ? 'Cofondatrice del movimento' : 'Cofondatore del movimento', 'Una sala di quartiere');
    case 'mv-organizzazione': return person(female ? 'Coordinatrice nazionale' : 'Coordinatore nazionale', 'Sede del movimento');
    case 'mv-diffusione': return person('Referente locale', 'Mercato di provincia');
    case 'mv-alleanze': return person(female ? 'Segretaria di un’associazione' : 'Segretario di un’associazione', 'Tavolo delle alleanze');
    case 'mv-mobilitazione': return person(female ? 'Portavoce della piazza' : 'Portavoce della piazza', 'Piazza della capitale');
    case 'mv-istituzioni': return person(female ? 'Presidente della commissione' : 'Presidente della commissione', 'Aula della commissione');
    case 'mv-trattativa': return person(female ? 'Ministra incaricata' : 'Ministro incaricato', 'Sala della trattativa');
    case 'mv-esito': return person(female ? 'Presidente di turno' : 'Presidente di turno', 'Aula delle Camere');
    default: return person('Interlocutore', 'Sala');
  }
}
