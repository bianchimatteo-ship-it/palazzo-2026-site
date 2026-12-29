// The dynamic political world is made of REAL parties only. What they do in the game (strategies,
// alliances, reactions, poll figures) is simulation and labelled as such; no party, leader or
// institute is invented with a realistic name.

// Validated categorical order (light surface): colour follows the entity, never its rank.
// Categorical slots stepped for the dark game surface (validated set: same hues, dark steps).
export const CHART_SLOTS = Object.freeze(['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#008300', '#9085e9', '#e66767']);

// Simulated pollsters: explicit labels, not names that could pass for real institutes. Mode, fieldwork and weighting are
// generic descriptions of a simulated panel (they do not copy the method of any real institute). `fieldworkDays` is how
// long the interviews last, `lag` the days between the end of the fieldwork and the publication.
export const POLL_INSTITUTES = Object.freeze([
  { id: 'a', name: 'Rilevazione simulata A', sample: [900, 1500], mode: 'Panel online', fieldworkDays: 3, lag: 1, weighting: 'età, area geografica e titolo di studio', note: 'Campione di un panel simulato di iscritti, ricontattato ogni settimana.' },
  { id: 'b', name: 'Rilevazione simulata B', sample: [700, 1100], mode: 'Telefono', fieldworkDays: 4, lag: 2, weighting: 'area geografica, età e dimensione del comune', note: 'Interviste telefoniche simulate su numeri generati: più lente, campione più piccolo.' },
  { id: 'c', name: 'Rilevazione simulata C', sample: [1000, 1600], mode: 'Telefono e online', fieldworkDays: 5, lag: 1, weighting: 'voto dichiarato alle ultime elezioni, età e area', note: 'Metodo misto: due campioni (telefono e web) ponderati insieme.' },
  { id: 'd', name: 'Rilevazione simulata D', sample: [800, 1200], mode: 'Panel online e interviste in strada', fieldworkDays: 3, lag: 2, weighting: 'condizione professionale, età e area', note: 'Panel online integrato da interviste nei quartieri: più attenzione ai giovani e ai lavoratori.' }
]);

// The observatory (poll-observatory.js): what every institute keeps week after week and how the segments, the flows and the
// insights are drawn from the state of the game. Nothing here moves the votes: it only measures them.
export const OBSERVATORY_RULES = Object.freeze({
  // Weeks of readings kept for every institute, for the average, and weeks of segment snapshots (trends need a few).
  history: 26, averageHistory: 52, segmentHistory: 14,
  // The error of an institute persists from one week to the next, and is a quarter of the nominal sampling error (as in the headline poll).
  errorMemory: 0.7, errorScale: 0.25,
  // How much the programme of a force (its agenda), and the mood of a segment towards who governs or opposes, tilt its support among segments.
  segment: { spread: 0.34, agenda: 1.1, mood: 0.7, min: 0.45, max: 1.8, undecided: 0.9 },
  // Thresholds of the insights (ratio to the national average, points of change, weeks of comparison, undecided share).
  insight: { strong: 1.12, weak: 0.88, growth: 0.4, weeks: 8, pool: 26, territory: 1.5 },
  // Second choice: how much closeness (collocazione, relations) and size weigh.
  secondChoice: { distance: 0.9, ties: 0.25, size: 0.5, abstain: 0.12 }
});

// What the observatory adds to the voting intentions: approval of the Government and of the leader over time (a different thing from the vote: who approves may vote
// for someone else), the regional trend of each force, the approval of single laws, and what a coalition would be worth against running alone.
export const POLL_EXTENSIONS = Object.freeze({
  // Weeks of approval kept, regional snapshots (one every `every` weeks, kept `kept`) and the forces they hold (the largest ones, plus the player's).
  approvalKept: 104, regional: { every: 4, kept: 26, forces: 8 },
  // Laws: a survey `after` weeks from the application, and again at the balance. Kept laws, and what each survey reads.
  laws: { stages: [{ id: 'primo', after: 1, label: 'Prima rilevazione' }, { id: 'bilancio', after: 9, label: 'Dopo due mesi' }], kept: 12, undecided: { base: 14, perControversy: 4 }, scale: 11, partisan: 18, uncovered: 4, perDeficit: 20, deficitCap: 6, fatigue: 3, floor: 6, ceiling: 94, model: 3 },
  // A reading this clear (share of those who approve) has consequences once: against below, for above.
  clear: { against: 38, for: 58 },
  // What a clear reading does, once per survey and only for a law of the Government: the first survey moves the stability of the Government (points) and the standing of the majority
  // (an effect of this size, for this many weeks: it fades by itself); the balance, two months on, only a smaller effect and only if the opinion turned.
  // A verdict against is felt by any Government; a verdict for is a merit only of a Government the player leads (the others do not get a bonus for the opinion of the citizens).
  // The effects of the surveys together never move the majority by more than `cap` points.
  consequence: { primo: { stability: 1, effect: 0.25, weeks: 4 }, bilancio: { stability: 0, effect: 0.15, weeks: 4 }, cap: 0.5 },
  // A coalition: the share each member loses on the way (it does not vote for the list of another force), growing with the distance on the axis, softened by good relations.
  coalition: { leak: 0.035, perAxis: 0.03, badTies: 0.03, goodTies: 0.015, min: 0.01, max: 0.25, spread: 0.5, widest: 4 }
});

// How many real parties enter the world besides the player's: the ones with the most 2x1000 choices (MEF, real).
export const WORLD_PARTY_COUNT = 7;

// The approval of a government at mid stability with the citizens' mood at 50 (world-engine, publishPoll): the level
// at which the parties backing or fighting the executive neither gain nor lose. Above it the majority gains, below it
// the opposition does; no force gains or loses just for its role.
export const APPROVAL_NEUTRAL = 44;

// Strategies the parties choose and change on their own during the game.
export const STRATEGIES = Object.freeze({
  autonoma: { label: 'Corsa solitaria', detail: 'Pensa alla propria crescita, senza legarsi all’esecutivo né agli altri.' },
  governista: { label: 'Sostegno all’esecutivo', detail: 'Guadagna quando il Paese approva chi governa, perde quando lo boccia.' },
  opposizione: { label: 'Opposizione dura', detail: 'Cresce sul malcontento e attacca chi governa e i suoi alleati.' },
  coalizione: { label: 'Ricerca di alleanze', detail: 'Cerca intese con altre forze, anche con il tuo partito.' }
});

export const CIVIC_FIGURE_LABEL = 'Volto civico simulato';

// National and territorial events. `executive` moves the parties that back the executive,
// `challengers` those in hard opposition, `small` the parties under 5% (the pool is balanced: what helps the small
// forces in one event squeezes them in another); `stability` touches the government of the simulation.
// `majority`/`opposition` and `regionalPlayer`/`localPlayer` say how the event reads for the player's side and
// territory (the tone of the chronicle): they do not move the player's party, which moves only with the player's
// actions (the reactions to the event) and standing.
export const WORLD_EVENTS = Object.freeze([
  { id: 'rincari', icon: 'energy', scope: 'nazionale', weight: 3, title: 'Rincari energetici', body: 'Bollette in aumento: famiglie e imprese chiedono misure immediate.', executive: -0.5, challengers: 0.8, majority: -0.6, stability: -4, duration: 6, reactable: true },
  { id: 'dati-economia', icon: 'chart', scope: 'nazionale', weight: 2, title: 'Dati economici sopra le attese', body: 'Crescita e occupazione migliorano nelle stime diffuse questa settimana (scenario).', executive: 0.6, challengers: -0.3, majority: 0.8, stability: 4, duration: 5 },
  { id: 'sciopero', icon: 'megaphone', scope: 'nazionale', weight: 2, title: 'Sciopero generale', body: 'Trasporti e scuole si fermano per una giornata di mobilitazione nazionale (scenario).', executive: -0.3, challengers: 0.5, stability: -2, duration: 3, reactable: true },
  { id: 'scandalo-ministero', icon: 'scandal', scope: 'nazionale', weight: 2, title: 'Inchiesta su un ministero dello scenario', body: 'Un’inchiesta giornalistica simulata coinvolge gli uffici di un dicastero del governo di gioco.', executive: -0.8, challengers: 0.6, majority: -1, opposition: 0.6, stability: -6, duration: 5 },
  { id: 'vertice-ue', icon: 'globe', scope: 'nazionale', weight: 2, title: 'Vertice europeo decisivo', body: 'Il negoziato su bilancio e transizione occupa l’agenda (scenario).', executive: 0.3, small: -0.4, duration: 3 },
  { id: 'sicurezza', icon: 'shield', scope: 'nazionale', weight: 2, title: 'Allarme sicurezza nelle città', body: 'Una serie di episodi di cronaca riaccende il dibattito sulla sicurezza (scenario).', challengers: 0.6, executive: -0.2, duration: 4, reactable: true },
  { id: 'clima', months: [5, 6, 7, 8, 9], icon: 'leaf', scope: 'nazionale', weight: 2, title: 'Ondata di calore record', body: 'Siccità e caldo estremo portano l’ambiente al centro della discussione (scenario).', small: 0.3, executive: -0.2, duration: 4 },
  { id: 'riforma-pensioni', icon: 'scales', scope: 'nazionale', weight: 1, title: 'Riforma delle pensioni', body: 'Il dibattito sulla riforma divide maggioranza e opposizione (scenario).', challengers: 0.5, executive: -0.3, majority: -0.5, stability: -3, duration: 6, reactable: true },
  // The good weeks of the executive: without them the catalogue would only wear the Government down and favour its challengers (the neutrality test of the polls reads the sum of what every event gives to each camp over a long run).
  { id: 'occupazione', icon: 'chart', scope: 'nazionale', weight: 2, title: 'Occupazione in crescita', body: 'Nuovi contratti e meno disoccupati nei dati della settimana (scenario).', executive: 0.6, challengers: -0.8, majority: 0.6, stability: 3, duration: 5 },
  { id: 'bollette-in-calo', icon: 'energy', scope: 'nazionale', weight: 2, title: 'Le bollette scendono', body: 'Il costo dell’energia cala: famiglie e imprese respirano (scenario).', executive: 0.5, challengers: -0.7, majority: 0.5, stability: 2, duration: 4 },
  { id: 'accordo-sociale', icon: 'users', scope: 'nazionale', weight: 2, title: 'Accordo con le parti sociali', body: 'Governo, sindacati e imprese firmano un’intesa sul lavoro (scenario).', executive: 0.4, challengers: -0.6, majority: 0.4, stability: 3, duration: 4 },
  { id: 'successo-diplomatico', icon: 'globe', scope: 'nazionale', weight: 2, title: 'Successo diplomatico', body: 'Un negoziato internazionale si chiude con un risultato per il Paese (scenario).', executive: 0.5, challengers: -0.7, stability: 2, duration: 4 },
  { id: 'cantieri-aperti', icon: 'factory', scope: 'nazionale', weight: 2, title: 'Aprono i cantieri attesi', body: 'Partono opere ferme da anni: tempi e fondi sono in regola (scenario).', executive: 0.4, challengers: -0.6, majority: 0.4, stability: 2, duration: 4 },
  { id: 'alluvione', months: [1, 2, 3, 4, 5, 9, 10, 11, 12], icon: 'storm', scope: 'regionale', weight: 2, title: 'Alluvione in {region}', body: 'Danni gravi e comunità isolate: la regione chiede lo stato di emergenza (scenario).', regionalPlayer: 1.2, stability: -1, duration: 4, reactable: true },
  { id: 'ospedale', icon: 'cross', scope: 'regionale', weight: 2, title: 'Pronto soccorso sotto pressione in {region}', body: 'Attese lunghe e personale ridotto: la sanità regionale finisce sui giornali (scenario).', regionalPlayer: -0.6, challengers: 0.2, duration: 3, reactable: true },
  { id: 'fabbrica', icon: 'factory', scope: 'locale', weight: 2, title: 'Chiude uno stabilimento vicino a {municipality}', body: 'Centinaia di posti di lavoro a rischio: il territorio chiede risposte (scenario).', localPlayer: -0.8, challengers: 0.3, duration: 4, reactable: true },
  { id: 'festival', icon: 'star', scope: 'locale', weight: 1, title: 'Grande evento culturale a {municipality}', body: 'Migliaia di visitatori e attenzione nazionale sulla città (scenario).', localPlayer: 0.5, duration: 2 }
]);

// Chains of events: what an event of the country sets in motion in the following weeks. Every stage acts like a world
// event (effects on the forces, on the government, on the player's side) and can also move the country (`shock`: the
// society's indicators, economy, trust — which in turn produce problems, decrees, protests), strain a party or its
// alliance (`party*`, `alliance`), and open the next stages. `next` picks one branch by weight among those whose
// condition holds: governoStabile / governoDebole (the government of the simulation), fiduciaBassa / fiduciaAlta (trust in
// the institutions). {party} is the force involved: inquiries are never attributed to real parties — they name only
// forces of the simulation; a real force can only be the subject of internal divisions or political choices.
export const WORLD_FOLLOWUPS = Object.freeze({
  rincari: { shock: { inflation: 0.3, growth: -0.05, trust: -0.5 }, next: [{ id: 'bollette-decreto', weeks: [2, 3], weight: 2, when: 'governoStabile' }, { id: 'bollette-piazza', weeks: [2, 4], weight: 2, when: 'governoDebole' }, { id: 'bollette-piazza', weeks: [3, 5], weight: 1, when: 'fiduciaBassa' }] },
  'dati-economia': { shock: { growth: 0.1 }, next: [{ id: 'rating-promozione', weeks: [3, 6], weight: 1, when: 'governoStabile' }, { id: null, weight: 2 }] },
  sciopero: { shock: { growth: -0.03 }, next: [{ id: 'sindacati-accordo', weeks: [2, 3], weight: 2, when: 'governoStabile' }, { id: 'sindacati-rottura', weeks: [2, 3], weight: 2, when: 'governoDebole' }, { id: 'sindacati-rottura', weeks: [2, 4], weight: 1 }] },
  'scandalo-ministero': { shock: { trust: -1.5 }, next: [{ id: 'ministro-dimissioni', weeks: [1, 2], weight: 2, when: 'fiduciaBassa' }, { id: 'ministro-resiste', weeks: [1, 2], weight: 2 }] },
  sicurezza: { shock: { perceived: 4 }, next: [{ id: 'sicurezza-piazza', weeks: [2, 3], weight: 1, when: 'fiduciaBassa' }, { id: 'sicurezza-pacchetto', weeks: [2, 4], weight: 1, when: 'governoStabile' }, { id: null, weight: 1 }] },
  clima: { shock: { area: 'ambiente', areaDelta: -3 }, next: [{ id: 'siccita-campi', weeks: [2, 4], weight: 2 }, { id: null, weight: 1 }] },
  'riforma-pensioni': { next: [{ id: 'pensioni-piazza', weeks: [2, 3], weight: 2, when: 'governoDebole' }, { id: 'pensioni-mediazione', weeks: [2, 4], weight: 2, when: 'governoStabile' }, { id: 'pensioni-piazza', weeks: [2, 4], weight: 1 }] },
  alluvione: { shock: { region: 'home', indicator: 'infrastrutture', delta: -8 }, next: [{ id: 'alluvione-emergenza', weeks: [1, 2], weight: 2, when: 'governoStabile' }, { id: 'alluvione-ritardi', weeks: [2, 3], weight: 2 }] },
  ospedale: { shock: { region: 'home', indicator: 'sanita', delta: -4 }, next: [{ id: 'sanita-commissario', weeks: [3, 5], weight: 1 }, { id: null, weight: 1 }] },
  fabbrica: { shock: { region: 'home', indicator: 'occupazione', delta: -4 }, next: [{ id: 'fabbrica-vertenza', weeks: [1, 2], weight: 1 }] },
  festival: { shock: { region: 'home', indicator: 'economia', delta: 1 } }
});
// Events that start from a force of the game (chosen when they happen) and then follow their own chain.
export const WORLD_PARTY_EVENTS = Object.freeze([
  { id: 'partito-divisioni', icon: 'users', scope: 'nazionale', weight: 2, target: 'any', title: 'Divisioni interne in {party}', body: 'La linea del partito divide dirigenti e parlamentari (scenario simulato).', partyDelta: -0.4, partyCohesion: -9, duration: 4, next: [{ id: 'partito-resa-dei-conti', weeks: [2, 4], weight: 2 }, { id: 'partito-ricucitura', weeks: [2, 4], weight: 1 }] },
  { id: 'partito-inchiesta', icon: 'scandal', scope: 'nazionale', weight: 1.5, target: 'simulated', title: 'Inchiesta su esponenti di {party}', body: 'Un’inchiesta giornalistica coinvolge dirigenti della forza (tutto simulato: la forza è nata nella partita).', partyDelta: -0.9, partyCohesion: -8, alliance: -8, duration: 5, next: [{ id: 'alleato-distanze', weeks: [1, 3], weight: 2 }, { id: 'partito-resa-dei-conti', weeks: [2, 4], weight: 1 }] },
  { id: 'partito-proposta-bandiera', icon: 'flag', scope: 'nazionale', weight: 1.5, target: 'any', title: '{party} lancia una proposta bandiera', body: 'Una campagna nazionale su un tema identitario: gli alleati devono decidere se seguirla (scenario).', partyDelta: 0.4, alliance: -4, duration: 4, next: [{ id: 'alleato-distanze', weeks: [2, 4], weight: 1 }, { id: 'alleati-seguono', weeks: [2, 4], weight: 2 }] }
]);
export const WORLD_CHAIN_STAGES = Object.freeze({
  'bollette-decreto': { icon: 'ministry', scope: 'nazionale', title: 'Il governo vara misure contro il caro bollette', body: 'Sconti e crediti d’imposta per famiglie e imprese: costano margine di bilancio (scenario).', executive: 0.4, majority: 0.4, stability: 2, duration: 4, shock: { headroom: -3, inflation: -0.15, trust: 0.5 } },
  'bollette-piazza': { icon: 'megaphone', scope: 'nazionale', title: 'Piazze piene contro il caro vita', body: 'Manifestazioni in molte città: le opposizioni cavalcano la protesta (scenario).', challengers: 0.5, executive: -0.3, majority: -0.4, stability: -3, duration: 4, reactable: true, shock: { trust: -1.5 }, next: [{ id: 'sindacati-rottura', weeks: [2, 4], weight: 1, when: 'governoDebole' }, { id: null, weight: 2 }] },
  'rating-promozione': { icon: 'chart', scope: 'nazionale', title: 'Un’agenzia di rating alza il giudizio sul Paese', body: 'Spread in calo e più margine per la prossima manovra (scenario).', executive: 0.3, majority: 0.3, stability: 2, duration: 4, shock: { headroom: 3 } },
  'sindacati-accordo': { icon: 'link', scope: 'nazionale', title: 'Accordo tra governo e sindacati', body: 'Il tavolo si chiude con un’intesa: rientrano gli scioperi (scenario).', executive: 0.3, majority: 0.3, stability: 2, duration: 3, shock: { trust: 1, headroom: -1 } },
  'sindacati-rottura': { icon: 'megaphone', scope: 'nazionale', title: 'Rottura con i sindacati: nuovo sciopero', body: 'La trattativa salta e i sindacati proclamano un’altra giornata di mobilitazione (scenario).', challengers: 0.4, executive: -0.3, majority: -0.3, stability: -3, duration: 3, reactable: true, shock: { growth: -0.05, trust: -1 } },
  'ministro-dimissioni': { icon: 'ministry', scope: 'nazionale', title: 'Il ministro coinvolto si dimette', body: 'Il dicastero passa ad interim: la maggioranza prova a voltare pagina (scenario).', executive: -0.2, stability: -3, duration: 3, shock: { trust: 0.5 } },
  'ministro-resiste': { icon: 'scandal', scope: 'nazionale', title: 'Il ministro non si dimette: le opposizioni chiedono la sfiducia', body: 'Mozione di sfiducia individuale annunciata; nella maggioranza c’è chi prende le distanze (scenario).', challengers: 0.4, executive: -0.4, majority: -0.3, stability: -4, duration: 4, reactable: true, shock: { trust: -1 }, next: [{ id: 'ministro-dimissioni', weeks: [2, 3], weight: 1, when: 'governoDebole' }, { id: 'ministro-salvato', weeks: [2, 3], weight: 1, when: 'governoStabile' }] },
  'ministro-salvato': { icon: 'dome', scope: 'nazionale', title: 'Respinta la sfiducia al ministro', body: 'La maggioranza fa quadrato, ma la vicenda lascia strascichi (scenario).', executive: 0.1, stability: 1, duration: 2 },
  'sicurezza-piazza': { icon: 'megaphone', scope: 'nazionale', title: 'Fiaccolate e comitati per la sicurezza', body: 'Nei quartieri nascono comitati di cittadini: la protesta si fa organizzata (scenario).', challengers: 0.4, small: 0.1, duration: 3, shock: { perceived: 2, trust: -1 } },
  'sicurezza-pacchetto': { icon: 'shield', scope: 'nazionale', title: 'Il governo annuncia un pacchetto sicurezza', body: 'Più agenti nelle città e nuove norme: le opposizioni parlano di propaganda (scenario).', executive: 0.3, majority: 0.2, duration: 3, shock: { perceived: -2, headroom: -1 } },
  'siccita-campi': { icon: 'leaf', scope: 'nazionale', title: 'Siccità: raccolti a rischio', body: 'Le associazioni agricole chiedono lo stato di calamità (scenario).', executive: -0.2, small: 0.1, duration: 3, shock: { area: 'agricoltura', areaDelta: -4, inflation: 0.1 } },
  'pensioni-piazza': { icon: 'megaphone', scope: 'nazionale', title: 'Pensioni: i sindacati in piazza', body: 'Grande manifestazione nazionale contro la riforma (scenario).', challengers: 0.4, executive: -0.3, majority: -0.3, stability: -3, duration: 3, shock: { trust: -1 } },
  'pensioni-mediazione': { icon: 'scales', scope: 'nazionale', title: 'Pensioni: trovata una mediazione', body: 'La riforma viene ammorbidita: costa di più, ma la maggioranza si ricompatta (scenario).', executive: 0.2, stability: 2, duration: 3, shock: { headroom: -2 } },
  'alluvione-emergenza': { icon: 'storm', scope: 'regionale', title: 'Stato di emergenza per {region}', body: 'Fondi e commissario per la ricostruzione (scenario).', executive: 0.2, regionalPlayer: 0.3, duration: 4, shock: { region: 'home', indicator: 'infrastrutture', delta: 3, headroom: -1.5 } },
  'alluvione-ritardi': { icon: 'storm', scope: 'regionale', title: 'Ricostruzione a rilento in {region}', body: 'I fondi tardano: sindaci e cittadini protestano (scenario).', executive: -0.3, regionalPlayer: -0.4, duration: 4, reactable: true, shock: { region: 'home', indicator: 'infrastrutture', delta: -2, trust: -0.5 } },
  'sanita-commissario': { icon: 'cross', scope: 'regionale', title: 'Sanità in {region}: arriva un piano straordinario', body: 'Assunzioni e riorganizzazione dei pronto soccorso (scenario).', regionalPlayer: 0.2, duration: 3, shock: { region: 'home', indicator: 'sanita', delta: 3, headroom: -1 } },
  'fabbrica-vertenza': { icon: 'factory', scope: 'locale', title: 'Vertenza aperta vicino a {municipality}', body: 'Tavolo al ministero con azienda, sindacati ed enti locali (scenario).', localPlayer: 0.2, duration: 2, next: [{ id: 'fabbrica-salvata', weeks: [3, 5], weight: 1, when: 'governoStabile' }, { id: 'fabbrica-chiusa', weeks: [3, 5], weight: 1 }] },
  'fabbrica-salvata': { icon: 'link', scope: 'locale', title: 'Stabilimento salvato vicino a {municipality}', body: 'Un nuovo acquirente e un accordo sugli organici (scenario).', localPlayer: 0.5, executive: 0.2, duration: 3, shock: { region: 'home', indicator: 'occupazione', delta: 3 } },
  'fabbrica-chiusa': { icon: 'factory', scope: 'locale', title: 'Chiude definitivamente lo stabilimento vicino a {municipality}', body: 'Licenziamenti confermati: il territorio si sente abbandonato (scenario).', localPlayer: -0.4, challengers: 0.3, duration: 4, shock: { region: 'home', indicator: 'occupazione', delta: -2, trust: -0.5 } },
  'partito-resa-dei-conti': { icon: 'crown', scope: 'nazionale', title: 'Resa dei conti in {party}', body: 'Si chiede un congresso: la minoranza interna alza la voce (scenario).', partyDelta: -0.3, partyCohesion: -12, duration: 3 },
  'partito-ricucitura': { icon: 'link', scope: 'nazionale', title: '{party} ricompone le divisioni', body: 'Un documento unitario chiude lo scontro interno (scenario).', partyDelta: 0.2, partyCohesion: 10, duration: 3 },
  'alleato-distanze': { icon: 'link', scope: 'nazionale', title: 'Gli alleati prendono le distanze da {party}', body: 'Nella coalizione c’è chi chiede chiarimenti prima di andare avanti insieme (scenario).', partyDelta: -0.2, alliance: -14, alliesDelta: 0.15, duration: 3 },
  'alleati-seguono': { icon: 'link', scope: 'nazionale', title: 'Gli alleati sostengono la proposta di {party}', body: 'La coalizione trova una posizione comune (scenario).', partyDelta: 0.2, alliance: 6, duration: 3 }
});
