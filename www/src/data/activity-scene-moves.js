// The decisions of the six optional scenes of the weekly activities (core/activity-scenes.js) — what the player CAN DO at each moment of an encounter. Nothing here is a variation of a sentence: every move
// has a FUNCTION (listen, ask for data, propose, involve the offices, mediate, contest, announce, fund…) and each function has its own consequences (FUNCTIONS: what it gives, what it costs, what it leaves
// pending); the same function means the same thing in the citizens' square, in the party room and in the committee, and the words of each family of encounters (a hall, a building site, a party room, a
// committee, a newspaper, the Council of Ministers) tell how it is done THERE. A moment offers three to five moves of different functions, chosen by the situation of the player (`when`) and by what he did before.
// Every text is a pair [Italian, English] with no free part, so the same pairs are the text of the game and the phrase-book (data/i18n/en-ui-8.js reads `ALL_PAIRS` through data/release-pairs.js).

const P = (it, en) => [it, en];
// [id, function, stat that carries it, label, situation required]. The tags of `when`: promise (an open promise of the programme), prior (a commitment of an earlier meeting still open), govern (the player
// governs or holds a delega), opp (sits in the opposition of a council), funds (the money of the move is there), capital (a point of political capital), party (the player belongs to a party).
const M = (id, fn, stat, it, en, when = '') => ({ id, fn, stat, label: P(it, en), when });

// What each function is. `gain`: effects that follow the quality of the move (a good move gives all, an uncertain one half, a bad one nothing); `cost`: what it costs or risks whatever happens; `tally`: what it
// changes in the meeting itself (k: what the player learned, tension, trust); `commit`: the commitment it leaves open (a pending consequence in the career); `fund`: money of the move, by kind of scene.
// The keys of `gain`/`cost`: rel (the relation of the body of the scene), rep, pop, not, inf, exp (stats), party (support in the party), seg (the citizens' group), home (trust of the territory), media.
export const FUNCTIONS = Object.freeze({
  listen: { label: P('Ascoltare', 'Listening'), detail: P('Raccogli ciò che dicono e il clima migliora; non ti impegna a nulla.', 'You gather what they say and the mood improves; it commits you to nothing.'), gain: { rel: 1, pop: 0.2, seg: 0.4 }, tally: { k: 1, tension: -1, trust: 1 }, gesture: 'ascolta' },
  probe: { label: P('Approfondire', 'Digging deeper'), detail: P('Capisci meglio il problema: ciò che scopri aiuta le decisioni dopo.', 'You understand the problem better: what you learn helps the decisions that follow.'), gain: { exp: 0.2, rel: 0.3 }, tally: { k: 1 }, gesture: 'palmi' },
  data: { label: P('Chiedere dati', 'Asking for data'), detail: P('Dati e documenti: sai di più e parli con più autorità; rallenta un poco.', 'Data and documents: you know more and speak with more authority; it slows things a little.'), gain: { exp: 0.3, rep: 0.2 }, tally: { k: 2 }, gesture: 'appunti' },
  propose: { label: P('Proporre un intervento', 'Proposing an intervention'), detail: P('Metti sul tavolo un intervento: ti impegni a portarlo avanti.', 'You put an intervention on the table: you commit to pushing it forward.'), gain: { pop: 0.4, inf: 0.2, rel: 0.5 }, tally: { trust: 1 }, commit: 'proposta', gesture: 'apre' },
  involve: { label: P('Coinvolgere gli uffici', 'Involving the offices'), detail: P('Porti al tavolo chi può decidere: più concretezza, ma serve tempo.', 'You bring to the table those who can decide: more substance, but it takes time.'), gain: { inf: 0.3, rel: 0.5, home: 0.3 }, tally: { trust: 1 }, commit: 'uffici', gesture: 'indica' },
  appoint: { label: P('Fissare un appuntamento', 'Setting a date'), detail: P('Una data in agenda: rende verificabile ciò che si è detto.', 'A date in the diary: it makes what was said checkable.'), gain: { rel: 0.5 }, tally: { trust: 1 }, commit: 'appuntamento', gesture: 'scrive' },
  mediate: { label: P('Mediare', 'Mediating'), detail: P('Avvicini le posizioni e abbassi la tensione; nessuno vince del tutto.', 'You bring positions closer and lower the tension; nobody wins entirely.'), gain: { rel: 0.8, party: 0.5 }, tally: { tension: -2, trust: 1 }, gesture: 'palmi' },
  compromise: { label: P('Proporre un compromesso', 'Proposing a compromise'), detail: P('Cedi qualcosa per tenere insieme tutti: un accordo parziale, ma solido.', 'You give up something to keep everyone together: a partial agreement, but a solid one.'), gain: { rel: 0.5, party: 0.3 }, tally: { tension: -1, trust: 1 }, commit: 'compromesso', gesture: 'stretta', safe: true },
  vote: { label: P('Mettere ai voti', 'Putting it to the vote'), detail: P('Chiudi la discussione con un voto: rafforza la linea se la sostieni bene, spacca se no.', 'You close the discussion with a vote: it strengthens the line if you carry it well, splits if not.'), gain: { party: 1.2, rel: 0.6 }, cost: {}, tally: { tension: 1 }, gesture: 'sottolinea', bold: true },
  assign: { label: P('Assegnare incarichi', 'Assigning tasks'), detail: P('Distribuisci responsabilità: leghi a te chi le riceve, ma qualcuno resta fuori.', 'You hand out responsibilities: you bind those who receive them to you, but someone is left out.'), gain: { party: 0.6, rel: 1 }, tally: { tension: 1 }, gesture: 'porge' },
  priority: { label: P('Cambiare le priorità', 'Changing the priorities'), detail: P('Metti avanti un punto e ne sposti un altro: pesa sul consenso interno e sulla tua influenza.', 'You move one point up and another down: it weighs on internal support and on your influence.'), gain: { party: 0.5, inf: 0.3 }, tally: { tension: 1 }, gesture: 'sottolinea' },
  contest: { label: P('Contestare', 'Challenging'), detail: P('Smonti la versione dell’altra parte: visibilità e scontro, con il rischio di ferire i rapporti.', 'You take apart the other side’s account: visibility and conflict, with the risk of hurting relations.'), gain: { not: 1, media: 0.6 }, cost: { rel: -0.8 }, tally: { tension: 2, trust: -1 }, gesture: 'interrompe' },
  clarify: { label: P('Chiarire la posizione', 'Clarifying your position'), detail: P('Dici dove stai e perché: coerenza e reputazione, senza promettere nulla.', 'You say where you stand and why: consistency and reputation, promising nothing.'), gain: { rep: 0.5 }, tally: { tension: -1 }, gesture: 'petto' },
  own: { label: P('Assumersi la responsabilità', 'Taking responsibility'), detail: P('Ammetti i limiti: perdi un poco di consenso, guadagni credibilità e la tensione scende.', 'You admit the limits: you lose a little support, gain credibility and the tension falls.'), gain: { rep: 0.6 }, cost: { pop: -0.2 }, tally: { tension: -2, trust: 1 }, gesture: 'petto' },
  announce: { label: P('Annunciare un intervento', 'Announcing an intervention'), detail: P('Dai la notizia davanti a tutti: visibilità e consenso subito, ma l’impegno è pubblico.', 'You give the news in front of everyone: visibility and support at once, but the commitment is public.'), gain: { pop: 0.6, not: 0.6, home: 0.5 }, tally: { trust: 1 }, commit: 'annuncio', gesture: 'saluta' },
  fund: { label: P('Concordare un finanziamento', 'Agreeing a funding'), detail: P('Metti dei fondi: rapporto più forte con chi li riceve, e un impegno da verificare.', 'You put up money: a stronger relationship with those who receive it, and a commitment to check.'), gain: { rel: 1.5 }, tally: { trust: 2 }, commit: 'finanziamento', gesture: 'porge', fund: true },
  verify: { label: P('Chiedere verifiche', 'Asking for checks'), detail: P('Documenti, relazioni e controlli: ne sai di più e resta una scadenza.', 'Documents, reports and checks: you know more and a deadline is left.'), gain: { rep: 0.3 }, tally: { k: 1 }, commit: 'verifica', gesture: 'appunti' },
  table: { label: P('Aprire un tavolo', 'Opening a round table'), detail: P('Un luogo stabile in cui decidere: costa un punto di capitale politico.', 'A permanent place to decide: it costs a point of political capital.'), gain: { rel: 1.2, inf: 0.4 }, cost: { capital: -1 }, tally: { trust: 1 }, commit: 'tavolo', gesture: 'apre', capital: true },
  story: { label: P('Raccontare un caso', 'Telling a story'), detail: P('Porti un caso concreto: si ricorda più dei numeri, ma non risolve nulla da solo.', 'You bring a concrete case: it is remembered better than figures, but solves nothing alone.'), gain: { pop: 0.5, not: 0.5 }, tally: { trust: 1 }, gesture: 'petto' }
});

// What each commitment is (a pending consequence of the career: kept or not, decided weeks later) and how long it takes.
export const COMMITMENTS = Object.freeze({
  proposta: { weeks: 4, label: P('Intervento proposto agli interessati', 'Intervention proposed to those concerned'), line: P('Impegno registrato: l’intervento proposto agli interessati.', 'Commitment recorded: the intervention proposed to those concerned.') },
  uffici: { weeks: 3, label: P('Risposta degli uffici coinvolti', 'Answer from the offices involved'), line: P('Impegno registrato: la risposta degli uffici coinvolti.', 'Commitment recorded: the answer from the offices involved.') },
  appuntamento: { weeks: 2, label: P('Appuntamento fissato', 'Meeting set'), line: P('Impegno registrato: un appuntamento fissato.', 'Commitment recorded: a meeting set.') },
  compromesso: { weeks: 3, label: P('Compromesso da attuare', 'Compromise to carry out'), line: P('Impegno registrato: il compromesso da attuare.', 'Commitment recorded: the compromise to carry out.') },
  annuncio: { weeks: 4, label: P('Annuncio pubblico da mantenere', 'Public announcement to keep'), line: P('Impegno registrato: l’annuncio pubblico da mantenere.', 'Commitment recorded: the public announcement to keep.') },
  finanziamento: { weeks: 5, label: P('Finanziamento concordato', 'Funding agreed'), line: P('Impegno registrato: il finanziamento concordato.', 'Commitment recorded: the funding agreed.') },
  verifica: { weeks: 3, label: P('Verifica richiesta', 'Check requested'), line: P('Impegno registrato: la verifica richiesta.', 'Commitment recorded: the check requested.') },
  tavolo: { weeks: 4, label: P('Tavolo aperto', 'Round table opened'), line: P('Impegno registrato: il tavolo aperto.', 'Commitment recorded: the round table opened.') }
});
export const COMMITMENT_TEXT = Object.freeze({
  hint: P('Chi era presente aspetta di vedere se l’impegno sarà rispettato', 'Those who were there are waiting to see whether the commitment will be honoured'),
  kept: P('Impegno rispettato', 'Commitment honoured'),
  broken: P('Impegno non rispettato', 'Commitment not honoured')
});

// The money of the move «agree a funding», by scene.
export const FUND_COST = Object.freeze({ associazioni: 300, cittadini: 200, cantiere: 400, sede: 0, commissione: 0, redazione: 0, consiglio: 0 });

// ---------- the moves of each family of encounters ----------
// q1 has the three approaches of the family of topics (data/activity-scene-approaches.js) plus a move of the situation (EXTRA_Q1 below); the other moments are these.
// «cittadini» is the market square (citizens), «associazioni» the civic hall (committees, associations).
export const MOVES = Object.freeze({
  cittadini: {
    q2: [
      M('c-caso', 'probe', 'charisma', 'Chiedi a una persona di raccontare un caso concreto', 'Ask someone to tell a concrete case'),
      M('c-segnalazioni', 'data', 'competence', 'Chiedi quante segnalazioni sono già state presentate e a chi', 'Ask how many reports have already been filed, and with whom'),
      M('c-ufficio', 'involve', 'competence', 'Chiama l’ufficio competente e metti il vivavoce davanti a tutti', 'Phone the office concerned and put it on speaker for everyone'),
      M('c-altri', 'listen', 'charisma', 'Chiedi agli altri presenti se hanno lo stesso problema', 'Ask the others present whether they have the same problem'),
      M('c-gestione', 'contest', 'reputation', 'Contesta il modo in cui il problema è stato gestito finora', 'Challenge the way the problem has been handled so far', 'opp'),
      M('c-luogo', 'verify', 'competence', 'Proponi di andare a vedere di persona il punto indicato', 'Offer to go and see the place in person')
    ],
    q3: [
      M('c-piano', 'propose', 'competence', 'Proponi un intervento in tre passi, con chi fa che cosa', 'Propose an intervention in three steps, with who does what'),
      M('c-incontro', 'appoint', 'charisma', 'Fissa un incontro con gli uffici e invitane due a venire', 'Set a meeting with the offices and invite two of them'),
      M('c-annuncio', 'announce', 'charisma', 'Annuncia l’intervento davanti a tutti i presenti', 'Announce the intervention in front of everyone', 'govern'),
      M('c-fondo', 'fund', 'competence', 'Assicura un piccolo fondo per cominciare subito', 'Secure a small fund to start at once', 'funds govern'),
      M('c-limiti', 'own', 'reputation', 'Di’ cosa non puoi fare e indica un’alternativa realistica', 'Say what you cannot do and point to a realistic alternative'),
      M('c-richiesta', 'involve', 'competence', 'Coinvolgi gli uffici con una richiesta formale a tuo nome', 'Involve the offices with a formal request in your name'),
      M('c-tavolo', 'table', 'reputation', 'Apri un tavolo con i residenti e gli uffici', 'Open a round table with residents and the offices', 'capital')
    ]
  },
  associazioni: {
    q2: [
      M('a-tavolo', 'table', 'reputation', 'Proponi un tavolo stabile con l’associazione e il Comune', 'Propose a standing table with the association and the municipality', 'capital'),
      M('a-progetto', 'data', 'competence', 'Chiedi il progetto e il bilancio dell’iniziativa', 'Ask for the project and the budget of the initiative'),
      M('a-effetti', 'probe', 'charisma', 'Chiedi quante persone coinvolge davvero e con quali risultati', 'Ask how many people it really involves and with what results'),
      M('a-bandi', 'involve', 'competence', 'Metti l’associazione in contatto con l’ufficio che gestisce i bandi', 'Put the association in touch with the office that runs the calls for funding'),
      M('a-ruolo', 'clarify', 'reputation', 'Spiega con chiarezza che cosa il tuo ruolo consente e che cosa no', 'Explain clearly what your role allows and what it does not'),
      M('a-passerella', 'contest', 'reputation', 'Respingi l’accusa di fare passerella, fatti alla mano', 'Reject the charge of showing off, with facts in hand')
    ],
    q3: [
      M('a-cofin', 'fund', 'competence', 'Concorda un cofinanziamento a stato di avanzamento', 'Agree a co-funding paid by progress', 'funds govern'),
      M('a-scritto', 'propose', 'competence', 'Chiedi un progetto scritto da portare all’istituzione', 'Ask for a written project to take to the institution'),
      M('a-date', 'appoint', 'charisma', 'Concorda con l’associazione le date delle verifiche', 'Agree the dates of the checks with the association'),
      M('a-rendiconto', 'verify', 'reputation', 'Chiedi un rendiconto trimestrale dei risultati', 'Ask for a quarterly report on the results'),
      M('a-pubblico', 'announce', 'charisma', 'Annuncia pubblicamente la collaborazione con l’associazione', 'Announce the partnership with the association in public'),
      M('a-niente-fondi', 'own', 'reputation', 'Di’ che per ora non puoi finanziare, ma puoi dare visibilità e un riferimento', 'Say you cannot fund it for now, but can give visibility and a contact')
    ]
  },
  cantiere: {
    q2: [
      M('w-sicurezza', 'verify', 'competence', 'Verifica la sicurezza di ponteggi e percorsi pedonali', 'Check the safety of scaffolding and pedestrian routes'),
      M('w-registro', 'data', 'competence', 'Chiedi il registro dei lavori e le fatture già pagate', 'Ask for the works log and the invoices already paid'),
      M('w-impresa', 'involve', 'competence', 'Convoca l’impresa e il progettista nello stesso incontro', 'Call the contractor and the designer to the same meeting', 'govern'),
      M('w-operai', 'probe', 'charisma', 'Chiedi agli operai che cosa manca per andare più veloci', 'Ask the workers what is missing to go faster'),
      M('w-ritardi', 'contest', 'reputation', 'Contesta la ricostruzione dei ritardi data dall’impresa', 'Challenge the contractor’s account of the delays')
    ],
    q3: [
      M('w-crono', 'propose', 'competence', 'Fai rivedere il cronoprogramma: prima i lavori critici', 'Have the schedule revised: the critical works first'),
      M('w-carte', 'data', 'competence', 'Richiedi la documentazione tecnica prima di decidere', 'Ask for the technical documents before deciding'),
      M('w-tavolo', 'table', 'reputation', 'Apri un tavolo tecnico con impresa e uffici', 'Open a technical table with the contractor and the offices', 'capital govern'),
      M('w-richiesta', 'involve', 'reputation', 'Chiedi per iscritto agli uffici di convocare impresa e progettista', 'Ask the offices in writing to call the contractor and the designer', '!govern'),
      M('w-spesa', 'fund', 'competence', 'Autorizza una spesa per accelerare i lavori critici', 'Authorise spending to speed up the critical works', 'funds govern'),
      M('w-data', 'announce', 'charisma', 'Annuncia ai cittadini la nuova data di consegna', 'Announce the new delivery date to the citizens', 'govern'),
      M('w-pazienza', 'own', 'reputation', 'Riconosci il ritardo e chiedi pazienza a chi aspetta', 'Acknowledge the delay and ask for patience from those who are waiting')
    ]
  },
  sede: {
    q2: [
      M('p-correnti', 'mediate', 'charisma', 'Metti allo stesso tavolo le due correnti più distanti', 'Put the two most distant currents at the same table'),
      M('p-testo', 'compromise', 'competence', 'Proponi un testo con una clausola per ciascuna area', 'Propose a text with a clause for each area'),
      M('p-voti', 'data', 'competence', 'Mostra come sono andati i voti nelle sezioni', 'Show how the vote went in the branches'),
      M('p-polemica', 'contest', 'reputation', 'Contesta chi ha portato la polemica sui giornali', 'Challenge whoever took the quarrel to the newspapers'),
      M('p-segretari', 'listen', 'charisma', 'Fai parlare i segretari di sezione, uno alla volta', 'Let the branch secretaries speak, one at a time'),
      M('p-statuto', 'clarify', 'reputation', 'Ricorda che cosa dice lo statuto sul punto', 'Recall what the statute says on the point')
    ],
    q3: [
      M('p-voto', 'vote', 'charisma', 'Metti ai voti la proposta e accetta l’esito', 'Put the proposal to the vote and accept the result'),
      M('p-incarichi', 'assign', 'competence', 'Affida a un esponente di ogni area un incarico preciso', 'Give one member of each area a precise task'),
      M('p-priorita', 'priority', 'reputation', 'Cambia le priorità dell’agenda: prima questo punto', 'Change the priorities of the agenda: this point first'),
      M('p-odg', 'compromise', 'charisma', 'Chiudi con un ordine del giorno condiviso', 'Close with a shared resolution'),
      M('p-riconvoca', 'appoint', 'competence', 'Riconvoca la riunione fra dieci giorni, con i numeri', 'Call the meeting again in ten days, with the figures'),
      M('p-linea', 'own', 'reputation', 'Prenditi la responsabilità della linea davanti a tutti', 'Take responsibility for the line in front of everyone')
    ]
  },
  commissione: {
    q2: [
      M('m-esperti', 'probe', 'competence', 'Ascolta gli esperti uno per volta e chiedi dove sbaglia il testo', 'Hear the experts one at a time and ask where the text is wrong'),
      M('m-documenti', 'data', 'competence', 'Chiedi al governo i documenti e i dati che mancano', 'Ask the government for the missing documents and data'),
      M('m-relazione', 'verify', 'competence', 'Chiedi una relazione tecnica sulle coperture', 'Ask for a technical report on the funding'),
      M('m-relatore', 'contest', 'reputation', 'Contesta la ricostruzione del relatore', 'Challenge the rapporteur’s account'),
      M('m-maggioranza', 'mediate', 'charisma', 'Cerca un punto in comune con la maggioranza', 'Look for common ground with the majority')
    ],
    q3: [
      M('m-emendamento', 'propose', 'competence', 'Presenta un emendamento con la copertura indicata', 'Table an amendment with the funding indicated'),
      M('m-parti', 'vote', 'charisma', 'Chiedi di votare per parti separate', 'Ask for a vote in separate parts'),
      M('m-odg', 'compromise', 'charisma', 'Ritira l’emendamento in cambio di un ordine del giorno', 'Withdraw the amendment in exchange for a resolution'),
      M('m-nuove', 'appoint', 'competence', 'Chiedi un nuovo ciclo di audizioni', 'Ask for a new round of hearings'),
      M('m-aula', 'announce', 'charisma', 'Annuncia che porterai la questione in aula', 'Announce that you will bring the matter to the floor'),
      M('m-allegata', 'verify', 'reputation', 'Chiedi che la relazione tecnica sia allegata al testo', 'Ask for the technical report to be attached to the text')
    ]
  },
  redazione: {
    q2: [
      M('r-numeri', 'data', 'competence', 'Rispondi con tre numeri che si possono verificare', 'Answer with three figures that can be checked'),
      M('r-posizione', 'clarify', 'reputation', 'Chiarisci la tua posizione, anche se è diversa da quella del partito', 'Clarify your position, even if it differs from the party’s'),
      M('r-domanda', 'contest', 'reputation', 'Contesta la ricostruzione contenuta nella domanda', 'Challenge the account contained in the question'),
      M('r-errore', 'own', 'reputation', 'Ammetti l’errore prima che lo faccia notare il giornalista', 'Admit the mistake before the journalist points it out'),
      M('r-caso', 'story', 'charisma', 'Racconta un caso concreto che hai visto di persona', 'Tell a concrete case you saw in person')
    ],
    q3: [
      M('r-annuncio', 'announce', 'charisma', 'Annuncia un intervento con una data', 'Announce an intervention with a date', 'govern'),
      M('r-proposta', 'propose', 'charisma', 'Annuncia che presenterai una proposta, con una data per il deposito', 'Announce that you will file a proposal, with a date for filing', '!govern'),
      M('r-colpa', 'own', 'reputation', 'Assumi la responsabilità di quanto è accaduto', 'Take responsibility for what happened'),
      M('r-distingui', 'clarify', 'reputation', 'Distingui con precisione ciò che è fatto da ciò che è promesso', 'Distinguish precisely what is done from what is promised'),
      M('r-prove', 'contest', 'competence', 'Chiudi respingendo l’accusa con le prove', 'Close by rejecting the charge with evidence'),
      M('r-confronto', 'propose', 'charisma', 'Proponi un confronto pubblico sul tema', 'Propose a public debate on the subject')
    ]
  },
  consiglio: {
    q2: [
      M('g-coperture', 'verify', 'competence', 'Chiedi la relazione tecnica sulle coperture', 'Ask for the technical report on the funding'),
      M('g-sintesi', 'mediate', 'charisma', 'Cerca la sintesi tra i due ministri in disaccordo', 'Seek a synthesis between the two ministers who disagree'),
      M('g-ministro', 'probe', 'charisma', 'Ascolta il ministro competente fino in fondo', 'Hear the responsible minister to the end'),
      M('g-programma', 'clarify', 'reputation', 'Richiama l’impegno del programma di governo', 'Recall the commitment of the government programme'),
      M('g-ritardo', 'contest', 'reputation', 'Contesta il ritardo del ministero', 'Challenge the ministry’s delay')
    ],
    q3: [
      M('g-decreto', 'vote', 'charisma', 'Metti ai voti il decreto e proseguite', 'Put the decree to the vote and move on'),
      M('g-istruttoria', 'assign', 'competence', 'Affida l’istruttoria a un ministro e il seguito a un sottosegretario', 'Give the preparation to one minister and the follow-up to an under-secretary', 'govern'),
      M('g-ordine', 'priority', 'reputation', 'Cambia l’ordine del giorno: prima l’emergenza', 'Change the agenda: the emergency first'),
      M('g-ridotta', 'compromise', 'competence', 'Approva ora una versione ridotta e il resto più avanti', 'Approve a reduced version now and the rest later'),
      M('g-conferenza', 'announce', 'charisma', 'Annuncia la decisione in conferenza stampa', 'Announce the decision at a press conference'),
      M('g-pareri', 'appoint', 'competence', 'Riconvoca il consiglio dopo aver raccolto i pareri', 'Call the council again after collecting the opinions')
    ]
  }
});

// The extra move of the first moment (q1), by situation: three moves that depend on what the career holds, and one that is always there.
export const EXTRA_Q1 = Object.freeze([
  M('x-impegno', 'own', 'reputation', 'Rendi conto di quanto promesso l’ultima volta', 'Account for what you promised last time', 'prior'),
  M('x-programma', 'clarify', 'reputation', 'Richiama l’impegno del programma su questo tema', 'Recall the programme’s commitment on this subject', 'promise'),
  M('x-fatto', 'probe', 'charisma', 'Chiedi prima di tutto che cosa è già stato fatto', 'First of all ask what has already been done')
]);
// The last moment, when somebody asks for guarantees (q4): the same five moves for every encounter.
export const GUARANTEE_MOVES = Object.freeze([
  M('z-scritto', 'verify', 'reputation', 'Metti l’impegno per iscritto, con una data di verifica', 'Put the commitment in writing, with a date for the check'),
  M('z-incontro', 'appoint', 'charisma', 'Fissa un nuovo incontro fra un mese per rendere conto', 'Set a new meeting in a month to report back'),
  M('z-ridimensiona', 'own', 'reputation', 'Riduci l’impegno a ciò che puoi davvero garantire', 'Scale the commitment down to what you can really guarantee'),
  M('z-primo-passo', 'compromise', 'competence', 'Proponi un primo passo subito e il resto dopo', 'Propose a first step now and the rest later'),
  M('z-affianca', 'involve', 'competence', 'Chiedi di essere affiancato da chi deve attuarlo', 'Ask to be joined by those who must carry it out')
]);
// How the three approaches of the first moment (data/activity-scene-approaches.js) work: what each does, by scene.
export const APPROACH_FUNCTIONS = Object.freeze({
  associazioni: { ascolto: 'listen', concreto: 'propose', fermezza: 'clarify' },
  cantiere: { cronoprogramma: 'data', operai: 'listen', scritto: 'verify' },
  sede: { mediare: 'mediate', dati: 'data', linea: 'priority' },
  commissione: { dossier: 'data', testimoni: 'probe', emendamento: 'propose' },
  redazione: { merito: 'data', storia: 'story', sobrio: 'clarify' },
  consiglio: { sintesi: 'mediate', coperture: 'verify', collegialita: 'clarify' }
});

// ---------- the people react: what a guest says to a move (by function and by how it went) ----------
export const REACTION_LINES = Object.freeze({
  listen: { good: P('Ci ha lasciato parlare fino in fondo: non succedeva da tempo.', 'You let us speak to the end: it has not happened for a long time.'), mid: P('Ascolta con attenzione, ma ora aspettiamo una risposta.', 'You listen carefully, but now we are waiting for an answer.'), bad: P('Ascoltare va bene, ma qui servono decisioni, non pazienza.', 'Listening is fine, but here we need decisions, not patience.') },
  probe: { good: P('La domanda coglie il punto: adesso il quadro è molto più chiaro.', 'The question hits the point: the picture is much clearer now.'), mid: P('Una domanda sensata, ma la risposta non cambia molto.', 'A sensible question, but the answer does not change much.'), bad: P('Domande che girano intorno al problema senza toccarlo.', 'Questions that circle the problem without touching it.') },
  data: { good: P('I numeri sono chiari e tornano: si può discutere su basi solide.', 'The figures are clear and they add up: we can discuss on solid ground.'), mid: P('I dati ci sono, ma raccontano solo una parte della storia.', 'The data are there, but they tell only part of the story.'), bad: P('Cifre senza contesto: servono a poco e qualcuno le contesta.', 'Figures without context: of little use, and someone disputes them.') },
  propose: { good: P('Il piano è concreto: sappiamo chi fa che cosa e quando.', 'The plan is concrete: we know who does what and when.'), mid: P('La proposta è ragionevole, ma mancano i dettagli per crederci.', 'The proposal is reasonable, but the details are missing to believe in it.'), bad: P('Un piano vago: non si capisce chi lo paga né quando parte.', 'A vague plan: it is unclear who pays for it or when it starts.') },
  involve: { good: P('Coinvolgere subito chi decide è la mossa giusta: ora ci sono interlocutori veri.', 'Involving those who decide straight away is the right move: now there are real counterparts.'), mid: P('Passare la palla agli uffici può aiutare, o allungare i tempi.', 'Passing the ball to the offices may help, or lengthen the time.'), bad: P('Rimandare agli uffici sembra un modo per prendere tempo.', 'Referring us to the offices looks like a way of buying time.') },
  appoint: { good: P('Una data scritta in agenda: finalmente qualcosa di verificabile.', 'A date in the diary: at last something that can be checked.'), mid: P('Un appuntamento è un inizio, ma da solo non risolve nulla.', 'A meeting is a start, but it solves nothing by itself.'), bad: P('Un altro incontro? Ne abbiamo fatti troppi senza risultati.', 'Another meeting? We have had too many with no results.') },
  mediate: { good: P('Le posizioni si avvicinano: nessuno ha vinto, ma tutti restano al tavolo.', 'The positions move closer: nobody has won, but everybody stays at the table.'), mid: P('La mediazione tiene, anche se nessuno è davvero soddisfatto.', 'The mediation holds, even if nobody is truly satisfied.'), bad: P('Mediare tra posizioni così lontane non basta: il confronto si riapre.', 'Mediating between positions so far apart is not enough: the dispute reopens.') },
  compromise: { good: P('Il compromesso regge: ciascuno rinuncia a qualcosa e il resto è salvo.', 'The compromise holds: each gives something up and the rest is safe.'), mid: P('Un compromesso a metà: qualcuno lo accetta solo per non rompere.', 'A half compromise: some accept it only to avoid a break.'), bad: P('Il compromesso scontenta tutti: nessuno lo difenderà.', 'The compromise displeases everyone: nobody will defend it.') },
  vote: { good: P('Il voto è chiaro e la linea ne esce rafforzata: si va avanti uniti.', 'The vote is clear and the line comes out stronger: we go on together.'), mid: P('Passa di poco: la decisione c’è, ma resta un’area contraria.', 'It passes narrowly: there is a decision, but an opposing area remains.'), bad: P('Il voto divide e la minoranza lo contesterà ancora.', 'The vote divides and the minority will go on contesting it.') },
  assign: { good: P('Gli incarichi sono equilibrati: ognuno sa che cosa deve fare.', 'The tasks are balanced: everyone knows what to do.'), mid: P('Gli incarichi sono accettati, ma qualcuno si sente escluso.', 'The tasks are accepted, but someone feels left out.'), bad: P('Gli incarichi sembrano scelti per convenienza: si apre un nuovo fronte.', 'The tasks look chosen for convenience: a new front opens.') },
  priority: { good: P('Le priorità cambiano e il punto più urgente passa avanti.', 'The priorities change and the most urgent point moves forward.'), mid: P('Le priorità cambiano, ma non tutti sono convinti dell’ordine.', 'The priorities change, but not everyone is convinced by the order.'), bad: P('Cambiare le priorità adesso sembra un capriccio: l’agenda salta.', 'Changing the priorities now looks like a whim: the agenda collapses.') },
  contest: { good: P('La ricostruzione è smontata punto per punto: l’altra parte non risponde.', 'The account is taken apart point by point: the other side does not reply.'), mid: P('Il confronto si accende: ognuno resta sulle sue posizioni.', 'The exchange heats up: everyone stays on their positions.'), bad: P('Lo scontro degenera: urla e interruzioni coprono ogni argomento.', 'The clash gets out of hand: shouting and interruptions drown every argument.') },
  clarify: { good: P('La posizione è chiara e coerente: si sa dove si sta.', 'The position is clear and consistent: we know where you stand.'), mid: P('Posizione chiara, ma alcuni la trovano troppo rigida.', 'A clear position, but some find it too rigid.'), bad: P('Più chiarisce, più sembra evasivo: la domanda resta aperta.', 'The more you clarify, the more evasive you seem: the question stays open.') },
  own: { good: P('Riconoscere i limiti dà credibilità: la tensione scende.', 'Acknowledging the limits earns credibility: the tension falls.'), mid: P('L’ammissione è apprezzata, ma ora si aspettano i fatti.', 'The admission is appreciated, but now they expect results.'), bad: P('Ammettere i limiti senza un’alternativa sembra una resa.', 'Admitting the limits without an alternative looks like surrender.') },
  announce: { good: P('L’annuncio è accolto con favore: ora tutti ne aspettano gli effetti.', 'The announcement is welcomed: now everyone waits for its effects.'), mid: P('L’annuncio fa notizia, ma c’è chi vuole garanzie scritte.', 'The announcement makes news, but some want it in writing.'), bad: P('L’annuncio suona vuoto: promesse già sentite.', 'The announcement sounds hollow: promises already heard.') },
  fund: { good: P('I fondi ci sono e questo cambia tutto: si può partire subito.', 'The funds are there and that changes everything: we can start at once.'), mid: P('Una somma utile ma limitata: basta per cominciare, non per finire.', 'A useful but limited sum: enough to begin, not to finish.'), bad: P('Fondi promessi senza copertura: nessuno ci crede davvero.', 'Funds promised without cover: nobody really believes it.') },
  verify: { good: P('Una verifica a data fissa: così gli impegni diventano controllabili.', 'A check on a fixed date: that way commitments can be monitored.'), mid: P('Va bene verificare, ma intanto il problema resta.', 'Checking is fine, but meanwhile the problem remains.'), bad: P('Verifiche e carte: sembra solo un modo per rinviare.', 'Checks and paperwork: it looks only like a way to delay.') },
  table: { good: P('Il tavolo ha un metodo e un calendario: è un luogo dove si decide.', 'The table has a method and a calendar: it is a place where things are decided.'), mid: P('Un tavolo serve solo se si riunisce davvero.', 'A table is useful only if it really meets.'), bad: P('L’ennesimo tavolo senza poteri: non porterà a nulla.', 'Yet another table without powers: it will lead nowhere.') },
  story: { good: P('Quel racconto colpisce: la gente si riconosce e ricorda.', 'That story strikes home: people recognise themselves and remember.'), mid: P('Una bella storia, ma non risponde alla domanda.', 'A good story, but it does not answer the question.'), bad: P('Si racconta un aneddoto per evitare la domanda: non convince.', 'An anecdote told to avoid the question: it does not convince.') }
});
// More than one way to say how each move was received: the line of the scene is drawn among these (and REACTION_LINES) by the seed of the scene, so the same move does not always come back with the same words.
export const REACTION_ALT = Object.freeze({
  listen: { good: [P("Qualcuno finalmente ha preso nota di quello che diciamo.", "Someone has finally taken note of what we say."), P("Si è fermato ad ascoltare davvero: si sente la differenza.", "You really stopped to listen: you can feel the difference.")], mid: [P("Ascolta con garbo, ma per ora sono solo parole.", "You listen politely, but for now they are only words."), P("Un orecchio attento, certo; ora serve qualcosa di concreto.", "An attentive ear, sure; now we need something concrete.")], bad: [P("Ascoltare è facile: lo dicono tutti e poi non cambia niente.", "Listening is easy: everybody says it and then nothing changes."), P("Sembra ascoltare solo per cortesia, guardando l’orologio.", "You seem to listen only out of courtesy, looking at the clock.")] },
  probe: { good: [P("Domanda giusta al momento giusto: adesso si capisce da dove nasce il problema.", "The right question at the right time: now we see where the problem comes from."), P("Ha scavato dove serviva: la situazione ora è molto più nitida.", "You dug where it was needed: the situation is much sharper now.")], mid: [P("Una domanda utile, anche se la risposta lascia dei dubbi.", "A useful question, even if the answer leaves some doubts."), P("Si capisce qualcosa in più, ma non abbastanza per decidere.", "We understand a little more, but not enough to decide.")], bad: [P("Domande a raffica che non portano da nessuna parte.", "A volley of questions that lead nowhere."), P("Più domanda e più sembra che stia prendendo tempo.", "The more you ask, the more it looks like you are buying time.")] },
  data: { good: [P("Le cifre sono solide e verificabili: nessuno può dire il contrario.", "The figures are solid and verifiable: nobody can say otherwise."), P("Con i numeri sul tavolo la discussione cambia tono.", "With the figures on the table the discussion changes tone.")], mid: [P("I dati servono, ma ognuno li legge a modo suo.", "The data help, but each reads them in their own way."), P("Numeri corretti, forse incompleti: resta da capire il resto.", "Correct figures, perhaps incomplete: the rest remains to be understood.")], bad: [P("Numeri a caso, citati senza fonte: qui non ci credono.", "Random figures quoted without a source: nobody here believes them."), P("I dati citati non tornano e qualcuno lo fa notare ad alta voce.", "The figures quoted do not add up and somebody points it out aloud.")] },
  propose: { good: [P("Una proposta chiara, con tempi e responsabilità: si può lavorarci.", "A clear proposal, with times and responsibilities: we can work on it."), P("Finalmente una soluzione vera e non solo una promessa.", "At last a real solution and not just a promise.")], mid: [P("L’idea è buona, ma l’esecuzione resta tutta da dimostrare.", "The idea is good, but the execution remains to be shown."), P("Si può provare, anche se qualcuno resta scettico sui costi.", "We can try, even if some remain sceptical about the costs.")], bad: [P("Una proposta vaga che promette tutto e non impegna nessuno.", "A vague proposal that promises everything and commits nobody."), P("Lo abbiamo già sentito: cambia il titolo, non la sostanza.", "We have heard it before: the title changes, not the substance.")] },
  involve: { good: [P("Portare a bordo le persone giuste fa la differenza: ora c’è chi risponde.", "Bringing the right people on board makes the difference: now someone answers."), P("Chiamare subito in causa i responsabili è stata una mossa intelligente.", "Calling the people in charge in at once was a smart move.")], mid: [P("Coinvolgere altri è utile, ma bisogna vedere se risponderanno.", "Involving others is useful, but we must see whether they will answer."), P("Il coinvolgimento c’è; il risultato dipende da chi si siederà al tavolo.", "The involvement is there; the result depends on who sits at the table.")], bad: [P("Scaricare il problema su altri non lo risolve: si vede.", "Passing the problem to others does not solve it: it shows."), P("Si coinvolge chiunque tranne chi può davvero decidere.", "Everybody is involved except those who can really decide.")] },
  appoint: { good: [P("Un appuntamento fissato e scritto: adesso c’è una scadenza vera.", "An appointment set and written down: now there is a real deadline."), P("Data e ora precise: è così che si prende un impegno.", "A precise date and time: that is how a commitment is made.")], mid: [P("Fissare un incontro è un passo, ma non basta da solo.", "Setting a meeting is a step, but it is not enough by itself."), P("L’appuntamento c’è; vedremo se qualcuno si presenta.", "The appointment is there; we will see whether anyone shows up.")], bad: [P("Un rinvio mascherato da appuntamento: l’ennesimo.", "A postponement disguised as an appointment: yet another."), P("Si fissa una data lontana per non decidere oggi.", "A distant date is set so as not to decide today.")] },
  mediate: { good: [P("Le parti si parlano di nuovo: la mediazione ha funzionato.", "The parties are talking again: the mediation worked."), P("Un equilibrio trovato con pazienza: tutti possono dire di aver ottenuto qualcosa.", "A balance found with patience: everybody can say they got something.")], mid: [P("La mediazione regge, ma l’accordo è fragile.", "The mediation holds, but the agreement is fragile."), P("Si è evitato lo scontro, non ancora risolto il problema.", "The clash was avoided, the problem is not yet solved.")], bad: [P("Si cerca la via di mezzo e si scontentano tutti.", "You look for the middle way and displease everybody."), P("La mediazione fallisce: ciascuno esce più arrabbiato di prima.", "The mediation fails: everybody leaves angrier than before.")] },
  compromise: { good: [P("Un compromesso onesto: nessuno stravince e il lavoro può ripartire.", "An honest compromise: nobody wins big and the work can start again."), P("Si cede su qualcosa per salvare l’essenziale: scelta saggia.", "You give way on something to save the essential: a wise choice.")], mid: [P("Un accordo al ribasso che regge, per ora.", "A watered-down agreement that holds, for now."), P("Il compromesso passa, ma lascia un po’ di amaro.", "The compromise passes, but leaves a bitter aftertaste.")], bad: [P("Un compromesso che non convince nessuno e rimanda i problemi.", "A compromise that convinces nobody and postpones the problems."), P("Si rinuncia a troppo: l’accordo sembra una resa.", "Too much is given up: the agreement looks like a surrender.")] },
  vote: { good: [P("Voto netto e senza ambiguità: la linea esce legittimata.", "A clear vote with no ambiguity: the line comes out legitimised."), P("La maggioranza è larga e il gruppo si ricompatta.", "The majority is wide and the group closes ranks.")], mid: [P("Passa, ma con troppe astensioni per cantare vittoria.", "It passes, but with too many abstentions to celebrate."), P("La decisione è presa, anche se resta una minoranza irritata.", "The decision is made, even if an irritated minority remains.")], bad: [P("Il voto spacca la sala: la linea passa a fatica e a caro prezzo.", "The vote splits the room: the line passes with difficulty and at a high price."), P("Si vota in fretta e il risultato lascia strascichi.", "They vote in a hurry and the result leaves aftershocks.")] },
  assign: { good: [P("Ruoli chiari e ben distribuiti: ora il lavoro può procedere.", "Clear and well-distributed roles: now the work can go ahead."), P("Ognuno ha il compito giusto per le sue capacità.", "Everybody has the right task for their abilities.")], mid: [P("La distribuzione funziona, anche se qualcuno avrebbe voluto di più.", "The distribution works, even if some wanted more."), P("Compiti assegnati: resta da vedere chi li porterà a termine.", "Tasks assigned: it remains to be seen who will finish them.")], bad: [P("Gli incarichi sembrano scelti per amicizia e non per merito.", "The tasks seem chosen by friendship and not by merit."), P("Si affida tutto agli stessi e gli altri si sentono messi da parte.", "Everything is entrusted to the same people and the others feel sidelined.")] },
  priority: { good: [P("L’ordine delle priorità è convincente: si parte da ciò che brucia.", "The order of priorities is convincing: you start from what is burning."), P("Si è scelto cosa viene prima e perché: finalmente una gerarchia chiara.", "It has been chosen what comes first and why: at last a clear hierarchy.")], mid: [P("Le priorità hanno senso, ma ciascuno difende la propria.", "The priorities make sense, but each defends their own."), P("L’elenco è ragionevole; l’ultimo della lista aspetterà a lungo.", "The list is reasonable; the last on it will wait a long time.")], bad: [P("Si mette tutto in cima e quindi niente lo è davvero.", "Everything is put on top and therefore nothing really is."), P("Le priorità cambiano a ogni incontro: così non ci si fida.", "The priorities change at every meeting: nobody trusts that.")] },
  contest: { good: [P("La replica è efficace: l’altra tesi si sgonfia davanti a tutti.", "The reply is effective: the other thesis deflates in front of everyone."), P("Ha smontato l’obiezione con calma e fatti alla mano.", "You dismantled the objection calmly and with facts.")], mid: [P("Lo scontro è duro e non c’è un vincitore netto.", "The clash is hard and there is no clear winner."), P("Si risponde colpo su colpo, ma il pubblico resta diviso.", "You answer blow for blow, but the audience stays divided.")], bad: [P("Il tono si alza troppo: più che convincere si litiga.", "The tone rises too much: instead of persuading, people quarrel."), P("La contestazione si ritorce contro: sembra una difesa d’ufficio.", "The rebuttal backfires: it sounds like a defence by the book.")] },
  clarify: { good: [P("Chiaro e netto: adesso nessuno può fraintendere la posizione.", "Clear and sharp: now nobody can misread the position."), P("Una spiegazione semplice che mette tutti d’accordo sui termini.", "A simple explanation that gets everybody to agree on the terms.")], mid: [P("Si è chiarito il punto, ma resta una zona grigia.", "The point is clarified, but a grey area remains."), P("Più chiaro di prima, non ancora convincente.", "Clearer than before, not yet convincing.")], bad: [P("Il chiarimento confonde ancora di più le acque.", "The clarification muddies the waters even more."), P("Si precisa tanto da dire il contrario di prima.", "You specify so much that you say the opposite of before.")] },
  own: { good: [P("Assumersi la responsabilità disarma anche i più critici.", "Taking responsibility disarms even the harshest critics."), P("Una franchezza rara: il clima in sala si distende.", "A rare frankness: the mood in the room relaxes.")], mid: [P("L’ammissione è apprezzata, ma ora servono azioni.", "The admission is appreciated, but now actions are needed."), P("Riconosce l’errore; il perdono dipende da quel che farà.", "You acknowledge the mistake; forgiveness depends on what you do next.")], bad: [P("Ammettere senza proporre nulla suona come una resa.", "Admitting without proposing anything sounds like a surrender."), P("Il mea culpa arriva tardi e sembra calcolato.", "The mea culpa comes late and looks calculated.")] },
  announce: { good: [P("Un annuncio che arriva a segno: se ne parlerà per giorni.", "An announcement that hits home: it will be talked about for days."), P("La notizia fa colpo e dà fiducia a chi aspettava.", "The news makes an impression and gives confidence to those who were waiting.")], mid: [P("L’annuncio è chiaro, ma ora tutti vogliono i dettagli.", "The announcement is clear, but now everyone wants the details."), P("Fa notizia, anche se qualcuno parla di propaganda.", "It makes the news, even if some talk of propaganda.")], bad: [P("Un annuncio a effetto che promette più di quanto si possa dare.", "A showy announcement that promises more than can be delivered."), P("Se ne parla male: troppo fumo e poca sostanza.", "It is badly received: too much smoke and little substance.")] },
  fund: { good: [P("Le risorse stanziate sono vere e arrivano in tempo: si può cominciare.", "The resources allocated are real and arrive in time: we can begin."), P("Un finanziamento concreto: ora il progetto sta in piedi.", "Real funding: now the project stands up.")], mid: [P("I fondi aiutano, ma coprono solo una parte del lavoro.", "The funds help, but cover only part of the work."), P("Si parte con poco: basterà se tutto va bene.", "You start with little: it will be enough if all goes well.")], bad: [P("Stanziare cifre senza copertura è un modo per perdere credibilità.", "Allocating sums without cover is a way to lose credibility."), P("Promessa di fondi che nessuno sa da dove arriveranno.", "A promise of funds nobody knows where they will come from.")] },
  verify: { good: [P("Un controllo indipendente a scadenza fissa: così ci si può fidare.", "An independent check on a fixed date: that way you can trust."), P("Verifiche regolari e pubbliche: il metodo convince.", "Regular public checks: the method convinces.")], mid: [P("Controllare va bene, purché non diventi un modo per aspettare.", "Checking is fine, as long as it does not become a way of waiting."), P("La verifica c’è; vedremo cosa ne farà chi deve rispondere.", "The check is there; we will see what those who must answer do with it.")], bad: [P("Un’altra verifica senza conseguenze: nessuno la prende sul serio.", "Another check with no consequences: nobody takes it seriously."), P("Si controlla tutto tranne ciò che conta davvero.", "Everything is checked except what really matters.")] },
  table: { good: [P("Un tavolo con regole e scadenze: è lì che si farà il lavoro vero.", "A table with rules and deadlines: that is where the real work will be done."), P("Si apre un luogo stabile di confronto e tutti vogliono sedersi.", "A stable place for discussion is opened and everybody wants to sit down.")], mid: [P("Il tavolo è utile se poi produce qualcosa.", "The table is useful if it then produces something."), P("Si riunirà, ma senza un mandato chiaro resterà un esercizio.", "It will meet, but without a clear mandate it will remain an exercise.")], bad: [P("Un tavolo in più: il quarto che nessuno frequenta.", "One more table: the fourth that nobody attends."), P("Si istituisce una commissione per non decidere.", "A committee is set up so as not to decide.")] },
  story: { good: [P("Una storia vera, raccontata bene: ora il problema ha un volto.", "A true story, well told: now the problem has a face."), P("L’esempio concreto commuove e fa capire più di mille cifre.", "The concrete example moves and explains more than a thousand figures.")], mid: [P("Bel racconto, ma resta da capire che cosa si propone.", "A fine story, but what you propose remains to be understood."), P("Colpisce, anche se qualcuno vuole risposte e non aneddoti.", "It strikes a chord, even if some want answers and not anecdotes.")], bad: [P("L’aneddoto è un modo per schivare la domanda: lo notano tutti.", "The anecdote is a way to dodge the question: everybody notices."), P("Una storia commovente usata fuori luogo: sembra strumentale.", "A touching story used out of place: it looks instrumental.")] },
});
// The second person of the scene joins in (what he says depends on how the move was received).
export const REACTION_TYPES = Object.freeze({
  approvazione: { label: P('Approvazione', 'Approval'), joins: [P('Giusto, era ora che qualcuno lo dicesse.', 'Right, it was time someone said it.'), P('Concordo: si va nella direzione giusta.', 'I agree: this is the right direction.')], gesture: 'applaude', expression: 'sorridente', camera: 'right' },
  dissenso: { label: P('Dissenso', 'Disagreement'), joins: [P('Non sono d’accordo: così non funziona.', 'I do not agree: that will not work.'), P('Questa lettura non mi convince.', 'This reading does not convince me.')], gesture: 'dissenso', expression: 'determinata', camera: 'right' },
  perplessita: { label: P('Perplessità', 'Doubt'), joins: [P('Non so se basterà, ma vedremo.', 'I do not know whether it will be enough, but we shall see.'), P('Mi lascia più di un dubbio.', 'It leaves me with more than one doubt.')], gesture: 'esita', expression: 'serena', camera: 'right' },
  protesta: { label: P('Protesta', 'Protest'), joins: [P('Così non si può andare avanti!', 'We cannot go on like this!'), P('Basta parole: vogliamo i fatti!', 'Enough words: we want action!')], gesture: 'interrompe', expression: 'determinata', camera: 'protest' },
  soddisfazione: { label: P('Soddisfazione', 'Satisfaction'), joins: [P('Finalmente una risposta chiara.', 'At last a clear answer.'), P('È quello che chiedevamo.', 'It is what we asked for.')], gesture: 'stretta', expression: 'sorridente', camera: 'wide' },
  compromesso: { label: P('Compromesso', 'Compromise'), joins: [P('Un punto d’incontro si può trovare.', 'A meeting point can be found.'), P('Se ognuno cede qualcosa, si va avanti.', 'If everyone gives a little, we can go on.')], gesture: 'palmi', expression: 'serena', camera: 'wide' },
  garanzie: { label: P('Richiesta di garanzie', 'Request for guarantees'), joins: [P('Mettiamolo per iscritto, con una data.', 'Let us put it in writing, with a date.'), P('Va bene, ma chi garantisce che sarà fatto?', 'Fine, but who guarantees it will be done?')], gesture: 'indica', expression: 'determinata', camera: 'right' }
});

// ---------- the end: how an encounter closes and what it leaves ----------
export const OUTCOME_KINDS = Object.freeze({
  accordo: { label: P('Accordo', 'Agreement'), text: P('Si chiude con un accordo che tutti i presenti possono sottoscrivere.', 'It ends with an agreement everyone present can sign.') },
  parziale: { label: P('Accordo parziale', 'Partial agreement'), text: P('Si chiude con un accordo parziale: resta aperto qualche punto.', 'It ends with a partial agreement: a few points remain open.') },
  impegno: { label: P('Impegno', 'Commitment'), text: P('Si chiude con un impegno preso davanti a tutti: ora conta mantenerlo.', 'It ends with a commitment made in front of everyone: what counts now is keeping it.') },
  rinvio: { label: P('Rinvio', 'Postponement'), text: P('Si chiude con un rinvio: la decisione arriverà dopo le verifiche.', 'It ends with a postponement: the decision will come after the checks.') },
  irrisolto: { label: P('Problema irrisolto', 'Problem unresolved'), text: P('Il problema resta irrisolto: l’incontro non ha cambiato la situazione.', 'The problem remains unresolved: the meeting has not changed the situation.') },
  contrasto: { label: P('Contrasto', 'Open conflict'), text: P('Si chiude con un contrasto aperto: i toni si sono alzati e nessuno ha ceduto.', 'It ends in open conflict: voices were raised and nobody gave way.') }
});
// What the meeting leaves, said in plain words (each line appears only when it is true of the choices made).
export const CONSEQUENCE_LINES = Object.freeze({
  trustUp: P('La fiducia dei presenti cresce.', 'The trust of those present grows.'),
  trustDown: P('La fiducia dei presenti cala.', 'The trust of those present falls.'),
  learned: P('Hai raccolto informazioni utili per le decisioni successive.', 'You have gathered information useful for later decisions.'),
  calm: P('Il clima si è disteso.', 'The mood has eased.'),
  tense: P('Il clima resta teso.', 'The mood remains tense.'),
  pressUp: P('La stampa dà risalto all’incontro.', 'The press gives the meeting prominence.'),
  pressDown: P('La stampa riporta lo scontro.', 'The press reports the clash.'),
  standingUp: P('La tua reputazione ne esce rafforzata.', 'Your reputation comes out stronger.'),
  standingDown: P('La tua reputazione ne esce incrinata.', 'Your reputation is dented.'),
  costFunds: P('Fondi impegnati per l’intervento.', 'Funds committed to the intervention.'),
  costCapital: P('Capitale politico impegnato.', 'Political capital committed.'),
  unprepared: P('Hai promesso senza averne gli elementi: l’impegno è fragile.', 'You promised without the facts: the commitment is fragile.')
});
// Why a move did well or badly beyond the stat it relies on (the player reads these in the reaction).
export const WHY_LINES = Object.freeze({
  informed: P('eri informato: avevi già raccolto gli elementi', 'you were informed: you had already gathered the facts'),
  uninformed: P('senza dati la mossa resta vaga', 'without data the move stays vague'),
  heated: P('il clima era già teso e lo hai acceso ancora', 'the mood was already tense and you inflamed it further'),
  tension: P('c’era una tensione da ricomporre', 'there was tension to be eased'),
  nothingToMediate: P('non c’era ancora nulla da ricomporre', 'there was nothing to settle yet'),
  noFunds: P('i fondi sono scarsi: l’impegno è a rischio', 'funds are short: the commitment is at risk'),
  authority: P('il tuo ruolo ti permette di decidere', 'your role lets you decide'),
  noAuthority: P('il tuo ruolo non ti permette di decidere da solo', 'your role does not let you decide alone'),
  repeated: P('lo avevi già fatto: ripeterlo rende meno', 'you had already done it: repeating it gives less'),
  recovering: P('dopo un passo falso chiarire aiuta', 'after a misstep, setting things straight helps'),
  prior: P('rendi conto di un impegno già preso', 'you are accounting for a commitment already made'),
  friendly: P('chi ti ascoltava era già ben disposto', 'the person listening was already well disposed'),
  hostile: P('chi ti ascoltava partiva contrario', 'the person listening started out against you')
});

// The words that lead from one moment to the next: they depend on how the last move went (the encounter develops, it is not a fixed list of questions).
export const STAGE_TEXT = Object.freeze({
  q3: { good: P('Le cose sono più chiare, ora. Dite a noi che cosa si decide, in concreto.', 'Things are clearer now. Tell us what is decided, in concrete terms.'), mid: P('Siamo a metà strada. Che cosa si fa adesso, davvero?', 'We are halfway there. What do we actually do now?'), bad: P('Così non ci siamo. Qual è la vostra proposta, a questo punto?', 'This is not working. What is your proposal at this point?'), tense: P('I toni si stanno alzando: come se ne esce, adesso?', 'Voices are rising: how do we get out of this?') },
  q4: { guarantee: P('Va bene, ma vogliamo garanzie: come ci assicura che sarà fatto?', 'Fine, but we want guarantees: how do you assure us it will be done?'), tense: P('Prima di chiudere dobbiamo ricucire lo strappo: come procediamo?', 'Before we close we must mend the rift: how do we proceed?') },
  titles: { r1: P('Reazioni alla prima risposta', 'Reactions to the first answer'), r2: P('Reazioni alla seconda risposta', 'Reactions to the second answer'), r3: P('Reazioni alla decisione', 'Reactions to the decision'), r4: P('Reazioni alla garanzia', 'Reactions to the guarantee'), q3: P('La decisione', 'The decision'), q4: P('Le garanzie', 'The guarantees') },
  notes: { funds: P('Non ci sono fondi liberi per questa mossa.', 'There are no free funds for this move.'), capital: P('Serve un punto di capitale politico libero.', 'It needs a free point of political capital.') }
});

export const ALL_PAIRS = [
  ...Object.values(STAGE_TEXT.q3), ...Object.values(STAGE_TEXT.q4), ...Object.values(STAGE_TEXT.titles), ...Object.values(STAGE_TEXT.notes),
  ...Object.values(FUNCTIONS).flatMap(item => [item.label, item.detail]),
  ...Object.values(COMMITMENTS).flatMap(item => [item.label, item.line]), ...Object.values(COMMITMENT_TEXT),
  ...Object.values(MOVES).flatMap(kind => Object.values(kind).flat().map(move => move.label)),
  ...[...EXTRA_Q1, ...GUARANTEE_MOVES].map(move => move.label),
  ...Object.values(REACTION_LINES).flatMap(item => Object.values(item)),
  ...Object.values(REACTION_ALT).flatMap(item => Object.values(item).flat()),
  ...Object.values(REACTION_TYPES).flatMap(item => [item.label, ...item.joins]),
  ...Object.values(OUTCOME_KINDS).flatMap(item => [item.label, item.text]),
  ...Object.values(CONSEQUENCE_LINES), ...Object.values(WHY_LINES)
];
