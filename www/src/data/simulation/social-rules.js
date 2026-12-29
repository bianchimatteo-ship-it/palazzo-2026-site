// The two social networks inside the game, Politigram (short posts; its key in the saves is still `piazza`) and Facepolis (short clips; `visione`), and the groups, which serve both. Everything here is simulated and says so on the page. The numbers that matter to the career are small and capped every week: followers
// and views are attention, not votes; what a post leaves behind depends on who says it, on what, and in which tone.
export const SOCIAL = Object.freeze({ posts: 3, clips: 1, replies: 6, reacts: 6, kept: 40, feed: 36, comments: 6, groups: 6, mine: 2, bio: 160, name: 40, own: 240, caps: Object.freeze({ notoriety: 1.2, reputation: 0.9, popularity: 0.35, influence: 0.5 }) });
export const NETS = Object.freeze({
  piazza: { id: 'piazza', label: 'Politigram', icon: 'megaphone', text: 'Post brevi, dichiarazioni, risposte.' },
  visione: { id: 'visione', label: 'Facepolis', icon: 'media', text: 'Clip brevi della tua carriera.' },
  comunita: { id: 'comunita', label: 'Comunità', icon: 'users', text: 'Gruppi, discussioni, attività sul territorio.' }
});
// what a post is. `reach` = how far it goes, `trust` = what it does to credibility, `heat` = how much it divides
export const POST_KINDS = Object.freeze({
  proposta: { label: 'Proposta', reach: 0.9, trust: 0.35, heat: 0.15, detail: 'Racconti che cosa vuoi fare. Regge se nel programma c’è davvero qualcosa sul tema.' },
  dichiarazione: { label: 'Dichiarazione', reach: 1, trust: 0.1, heat: 0.25, detail: 'Prendi posizione su un tema del momento.' },
  racconto: { label: 'Racconto dal territorio', reach: 0.8, trust: 0.3, heat: 0.05, detail: 'Persone e luoghi: fa meno rumore, lascia fiducia.' },
  domanda: { label: 'Domanda ai cittadini', reach: 0.85, trust: 0.15, heat: 0.1, detail: 'Apri una discussione: arrivano più commenti, e qualcuno aspetta risposta.' }
});
export const TONES = Object.freeze({
  misurato: { label: 'Misurato', reach: 0.8, trust: 0.25, heat: -0.1, detail: 'Meno visto, più creduto.' },
  deciso: { label: 'Deciso', reach: 1.1, trust: 0, heat: 0.15, detail: 'Si fa notare e divide un po’.' },
  polemico: { label: 'Polemico', reach: 1.5, trust: -0.45, heat: 0.5, detail: 'Fa molte visualizzazioni e costa fiducia.' }
});
export const CLIPS = Object.freeze({
  discorso: { label: 'Un minuto di discorso', icon: 'mic', reach: 1.1, trust: 0.1, heat: 0.2, detail: 'La tua posizione in tre frasi.' },
  territorio: { label: 'Una giornata sul territorio', icon: 'map', reach: 0.95, trust: 0.35, heat: 0.05, detail: 'Le persone incontrate, senza musica epica.' },
  retroscena: { label: 'Dietro le quinte', icon: 'users', reach: 1.25, trust: 0.05, heat: 0.1, detail: 'Come lavora la squadra: piace, ma può sembrare leggero.' },
  risultato: { label: 'Un risultato della carriera', icon: 'star', reach: 1, trust: 0.4, heat: 0.05, needs: 'moment', detail: 'Racconti qualcosa che hai fatto davvero.' }
});
export const CATEGORIES = Object.freeze({ quartiere: ['Quartiere e città', 'pin'], lavoro: ['Lavoro e imprese', 'briefcase'], ambiente: ['Ambiente', 'leaf'], scuola: ['Scuola e giovani', 'book'], salute: ['Salute', 'heart'], cultura: ['Cultura e sport', 'star'] });
export const CATEGORY_AREAS = Object.freeze({ quartiere: 'casa', lavoro: 'lavoro', ambiente: 'ambiente', scuola: 'scuola', salute: 'sanita', cultura: 'cultura' });
// groups anybody can join from the first day (invented); {} is the place of the career
export const OPEN_GROUPS = Object.freeze([['Vicini di {}', 'quartiere', 420], ['Chi lavora a {}', 'lavoro', 610], ['Aria pulita {}', 'ambiente', 280], ['Genitori e scuole di {}', 'scuola', 530], ['Curarsi a {}', 'salute', 350], ['Palestre, teatri e biblioteche di {}', 'cultura', 240]]);
export const GROUP_WORK = Object.freeze({
  discussione: { label: 'Apri una discussione', icon: 'megaphone', ap: 0, detail: 'Un tema da discutere insieme: il gruppo si sveglia.' },
  incontro: { label: 'Organizza un incontro', icon: 'users', ap: 1, detail: 'Un giorno del tuo tempo con chi c’è: fiducia e nuovi iscritti.' },
  volontari: { label: 'Chiedi una mano', icon: 'heart', ap: 1, detail: 'Chi ci sta aiuta il partito: volontari, se il gruppo si fida.' }
});
export const PRIVACY = Object.freeze({
  commenti: { label: 'Chi può commentare', options: [['tutti', 'Tutti'], ['sostenitori', 'Solo chi ti segue'], ['nessuno', 'Nessuno']] },
  numeri: { label: 'Chi vede i tuoi numeri', options: [['tutti', 'Tutti'], ['io', 'Solo tu']] },
  partita: { label: 'Nelle partite Multiplayer', options: [['partita', 'I post si vedono nella partita'], ['squadra', 'Solo la tua squadra'], ['nessuno', 'Non si vedono']] }
});
// The text the staff prepares when the player asks for it (social-engine.js draftOf): an opening that suits the kind of post and the tone ({} = the subject), one TRUE fact of the career when there is one
// (a law of the player, a published proposal, a piece of news, the party, the place) and a closing. No text ever claims a proposal, a meeting or a result the game does not know.
export const MY_DRAFTS = Object.freeze({
  proposta: {
    misurato: ['Un’idea da discutere, senza slogan: {}.', 'Prima i costi, poi gli annunci. Il tema è questo: {}.', 'Vi dico da dove partirei su questo tema: {}.'],
    deciso: ['Su questo tema non serve un altro tavolo: {}.', 'Una priorità, detta con chiarezza: {}.', 'Si può fare presto, se lo si vuole: {}.'],
    polemico: ['Troppi annunci e poche decisioni: {}.', 'Un tema che molti ricordano solo in campagna elettorale: {}.', 'Rinviare è una scelta, ed è quella sbagliata: {}.']
  },
  dichiarazione: {
    misurato: ['Su questo tema servono risposte serie, non il tifo: {}.', 'Ascolto chi la pensa in modo diverso, poi dico la mia: {}.', 'Un punto su cui vale la pena ragionare insieme: {}.'],
    deciso: ['Per me questo tema viene prima di altri: {}.', 'Su un punto non cambio idea: {}.', 'Chi fa politica deve prendere posizione: {}.'],
    polemico: ['Le scuse sono finite: {}.', 'Su questo tema c’è chi preferisce il silenzio: {}.', 'Basta scaricare la colpa sugli altri: {}.']
  },
  racconto: {
    misurato: ['Quando si gira tra le persone, un tema torna sempre: {}.', 'Fuori dai palazzi si parla di cose concrete: {}.', 'Prendo appunti su un tema che riguarda tutti: {}.'],
    deciso: ['Basta guardarsi intorno per capire quanto conta questo tema: {}.', 'Dal territorio arriva una richiesta precisa: {}.', 'Chi lavora ogni giorno su questo tema merita una risposta: {}.'],
    polemico: ['Chi decide dovrebbe uscire più spesso dal suo ufficio: {}.', 'Nei comunicati questo problema non si vede, per strada sì: {}.', 'Meno conferenze stampa e più sopralluoghi: {}.']
  },
  domanda: {
    misurato: ['Voglio capire meglio prima di decidere: {}.', 'Mi serve il vostro punto di vista su un tema: {}.', 'Prima ascolto, poi scelgo: {}.'],
    deciso: ['Una domanda diretta a tutti: {}.', 'Voglio risposte sincere su questo tema: {}.', 'Parliamone senza giri di parole: {}.'],
    polemico: ['Ditemi la verità su questo tema: {}.', 'Quante promesse avete già sentito su questo tema: {}?', 'C’è qualcuno soddisfatto di come vanno le cose? Il tema è questo: {}.']
  }
});
export const DRAFT_FACTS = Object.freeze({
  legge: 'Una legge con la mia firma c’è già: «{}».', testo: 'Il mio testo è depositato: «{}».', programma: 'Nel mio programma c’è già una proposta: «{}».',
  notizia: 'Se ne parla anche per una notizia di questi giorni: «{}».', partito: 'È un tema che porto anche nel mio partito, {}.', luogo: 'Io parto da qui: {}.'
});
export const DRAFT_ENDS = Object.freeze({
  proposta: { scritto: ['Leggetela e ditemi che cosa manca.', 'Il testo c’è: ora discutiamone.', 'Chi ha un’idea migliore la porti.'], vuoto: ['Non ho ancora un testo pronto: ditemi da dove partire.', 'La proposta va scritta bene: aspetto le vostre idee.', 'Prima di scriverla voglio sentire chi ci vive dentro.'] },
  dichiarazione: ['Una soluzione seria tiene insieme le ragioni di tutti.', 'Ne rispondo io, con nome e cognome.', 'Su questo mi potete giudicare.'],
  racconto: ['Continuo ad ascoltare.', 'Le risposte si costruiscono partendo da chi c’è.', 'Scrivetemi quello che vedete voi.'],
  domanda: ['Da dove comincereste?', 'Che cosa cambiereste per prima cosa?', 'Raccontatemi la vostra esperienza.']
});
export const CLIP_LINES = Object.freeze({
  discorso: ['Un minuto, tre cose.', 'Primo: il problema è {}.', 'Secondo: si può risolvere. Terzo: tocca a noi.'],
  territorio: ['Le sette del mattino, si parte.', 'Tutti parlano di {}.', 'Torno a casa con dieci appunti e una promessa: rispondere.'],
  retroscena: ['La stanza della segreteria, ore 22.', 'Discutiamo di {} da tre ore.', 'Qualcuno ha portato la pizza. Si continua.'],
  risultato: ['Questa volta parlano i fatti.', '{}', 'Grazie a chi ci ha creduto quando sembrava difficile.']
});
// what the others publish: by situation; {} = a subject or a title
export const NPC_TEXTS = Object.freeze({
  governo: ['Il Governo sta lavorando: {}. I risultati si vedranno, le polemiche passano.', 'Abbiamo ereditato una situazione difficile: {}. Un passo alla volta la stiamo cambiando.', 'Meno parole e più decreti: {}. Avanti così.', 'Ci chiedono tempi certi su un punto: {}. Entro l’autunno portiamo il testo in Consiglio dei ministri.', 'Governare vuol dire anche dire dei no. Su un tema però non torniamo indietro: {}.'],
  opposizione: ['Il Governo non ha un’idea: {}. In Parlamento daremo battaglia.', 'Chiediamo risposte da mesi: {}. Ancora silenzio.', 'C’è un’altra strada: {}. La presenteremo in Aula.', 'Abbiamo letto i numeri del ministero: {}. Non tornano, e lo dimostreremo in commissione.', 'Su questo siamo pronti a votare insieme, se il testo cambia davvero: {}.'],
  evento: ['«{}»: servono misure immediate, non annunci.', '«{}»: il Paese merita serietà. Noi ci siamo.', '«{}»: ne parliamo con sindaci e imprese già da oggi.', '«{}»: prima le persone coinvolte, poi le dichiarazioni.'],
  sale: ['I sondaggi ci premiano. Restiamo con i piedi per terra e continuiamo ad ascoltare.', 'Cresciamo perché parliamo delle cose vere. Grazie a chi ci dà fiducia.', 'Qualche decimale in più non fa una vittoria. Domani si riparte dai circoli.'],
  scende: ['I sondaggi vanno e vengono. Le nostre idee restano.', 'Dobbiamo ascoltare di più. Da domani ripartiamo dai territori.', 'Abbiamo sbagliato qualcosa e lo diciamo. Ci vediamo in assemblea.'],
  approvata: ['«{}» è legge. Adesso va fatta funzionare.', '«{}» è passata: la giudicheremo dai risultati.', '«{}» c’è. Ora servono i decreti attuativi, e li controlleremo uno per uno.'],
  bocciata: ['«{}» non è passata. Il Parlamento ha detto la sua.', 'Bocciata «{}». Chi l’ha voluta ne tragga le conseguenze.', '«{}» si ferma qui. Il problema che voleva risolvere, invece, resta.'],
  leader: ['Una comunità politica si riconosce nei momenti difficili: {}. Noi ci siamo.', 'Ho chiesto ai nostri di preparare un piano: {}.', 'Mi scrivete in tanti sullo stesso tema: {}. Venerdì rispondo, punto per punto.'],
  aspirante: ['Nel mio partito serve più spazio per chi ha idee nuove: {}.', 'Io ci sono, con proposte e senza padrini: {}.', 'Una linea si discute prima, non si subisce dopo: {}. Chiedo un confronto vero.'],
  capogruppo: ['In Aula faremo pesare i nostri voti: {}.', 'Emendamenti pronti: {}. Ora si vota.', 'Abbiamo chiesto la calendarizzazione: {}. Se slitta ancora, saprete chi lo ha deciso.'],
  verso: ['{} parla molto sui social. Aspettiamo i fatti.', 'A {} rispondo con i numeri, non con gli slogan.', 'Su questo tema {} ha ragione. Quando si può, si lavora insieme.']
});
// what the others film on Facepolis: three captions, one after the other. It is not a post read aloud: a place, somebody met, what comes of it
export const NPC_CLIPS = Object.freeze({
  governo: [['Dentro il ministero, ore otto.', 'Sul tavolo c’è un solo fascicolo: {}.', 'Chi ci lavora non finisce mai in un titolo. Oggi sì.'], ['Vi faccio vedere una stanza dove non entra nessuno.', 'Qui si scrive la norma: {}.', 'Quando esce, la spiego io.']],
  opposizione: [['Siamo davanti a uno sportello chiuso.', 'La gente chiede una cosa: {}.', 'Porto questo video in Aula.'], ['Tre persone, tre storie.', 'Lo stesso problema: {}.', 'Chi governa le ha mai incontrate?']],
  evento: [['Siamo arrivati stamattina.', '«{}».', 'Prima ascoltiamo, poi parliamo.']],
  sale: [['La sede, ieri sera.', 'Sedie finite, gente in piedi.', 'Grazie. Domani si lavora come prima.']],
  scende: [['Niente musica, oggi.', 'Ho chiesto ai volontari che cosa non va.', 'Hanno risposto. Ne terremo conto.']],
  approvata: [['Il tabellone si accende.', '«{}»: approvata.', 'Adesso vediamo se funziona.']],
  bocciata: [['Il tabellone, poi il silenzio.', '«{}»: respinta.', 'Fuori dall’Aula se ne parla ancora.']],
  leader: [['In treno, tra una città e l’altra.', 'Mi fermano tutti per parlare di {}.', 'Prendo appunti. Li leggo stasera ai miei.'], ['Un caffè con chi non mi vota.', 'Abbiamo parlato di {}.', 'Non ci siamo messi d’accordo. È andata bene lo stesso.']],
  aspirante: [['Il circolo, giovedì sera.', 'Quindici persone e un tema: {}.', 'La linea si costruisce anche qui.']],
  capogruppo: [['Il corridoio che porta all’Aula.', 'Ultima conta prima del voto su {}.', 'Mancano due voti. Vado a cercarli.']]
});
// Who answers a post argues; who answers a clip talks about what was seen
export const COMMENTS = Object.freeze({
  bene: ['Finalmente qualcuno che lo dice.', 'Se lo fate davvero, avete il mio voto.', 'Concordo, ma tenete il punto.', 'Mi ha convinto il modo in cui lo spiega.', 'Lo condivido con i miei colleghi.', 'Non vi ho mai votato, ma qui avete ragione.', 'Chiaro e senza giri di parole. Bene così.'],
  male: ['Parole. Aspetto i fatti.', 'E i soldi dove li trovate?', 'Dite tutti la stessa cosa.', 'Qui da noi non si è visto nessuno.', 'Sempre polemiche, mai soluzioni.', 'L’avevate promesso anche l’altra volta.', 'Bella frase. E lunedì che cosa succede?'],
  chiede: ['Quando la presentate?', 'Vale anche per i piccoli comuni?', 'Potete spiegarlo con un esempio?', 'E chi è già in lista d’attesa?', 'Come si può dare una mano?', 'C’è un testo da leggere?', 'Chi paga, alla fine?']
});
export const CLIP_COMMENTS = Object.freeze({
  bene: ['Bello vedere le persone, non solo le facce dei politici.', 'La signora al mercato ha detto tutto lei.', 'Un minuto, e ho capito più che in un’ora di dibattito.', 'Fatene altre così.', 'Si vede che non era preparato. Meglio.'],
  male: ['Bravo a farsi riprendere. E poi?', 'Troppo montaggio, poca sostanza.', 'La mia strada non l’avete inquadrata.', 'Dieci secondi di ascolto e cinquanta di primo piano.', 'Spento a metà.'],
  chiede: ['Dov’è stata girata?', 'E le persone nel video, poi, le richiamate?', 'La prossima la fate nel nostro quartiere?', 'C’è la versione intera?', 'Che cosa è successo dopo?']
});
// what somebody who knows the matter asks: one question for each area
export const AREA_ASKS = Object.freeze({
  economia: 'Le famiglie quando se ne accorgono, nel conto della spesa?', finanze: 'E il debito, con questa misura, sale o scende?', fisco: 'Chi guadagna 1.400 euro al mese quanto paga in meno?', industria: 'E gli operai in cassa integrazione, da domani che cosa fanno?', commercio: 'I negozi sotto casa reggono ancora un anno?', lavoro: 'Vale anche per chi ha un contratto di tre mesi?', pensioni: 'Chi ha cominciato a lavorare a diciotto anni quando esce?', welfare: 'La domanda si fa allo sportello o serve per forza il computer?', sanita: 'Per una risonanza qui danno marzo: con voi quanto si aspetta?', scuola: 'E gli insegnanti di sostegno arrivano a settembre o a Natale?', universita: 'Le borse di studio ci sono per tutti gli idonei?', infrastrutture: 'Il cantiere è fermo da due anni: chi lo riapre?', trasporti: 'Il treno delle 7.12 è cancellato un giorno su tre. Lo prendete mai?', energia: 'In bolletta quanto cambia, e da che mese?', ambiente: 'Il fiume dietro casa mia chi lo controlla?', agricoltura: 'Il grano ce lo pagano meno di quanto costa: questo cambia?', sicurezza: 'Di notte in zona stazione c’è una pattuglia sola. Basta?', difesa: 'Questi soldi da quale altra voce si prendono?', giustizia: 'La causa di mio padre va avanti da nove anni. Con voi finisce?', immigrazione: 'I tempi per un permesso di soggiorno si accorciano davvero?', cittadinanza: 'Mio figlio è nato qui e parla solo italiano: per lui che cosa cambia?', casa: 'Con due stipendi non troviamo un affitto. Da dove cominciate?', famiglia: 'I posti al nido ci sono, o si resta in graduatoria?', giovani: 'Perché dovrei restare, invece di partire come mia sorella?', demografia: 'Un aiuto una volta sola serve a poco: e gli anni dopo?', cultura: 'Il teatro del paese riapre o resta un magazzino?', sport: 'La palestra della scuola la aprite anche la sera?', turismo: 'E chi ci abita tutto l’anno, in centro, dove va?', digitale: 'Qui la fibra non arriva: quando?', pa: 'Tre uffici per un certificato: ne resta uno?', autonomie: 'Il mio comune ha due impiegati. Chi gestisce tutto questo?', mezzogiorno: 'I fondi c’erano già: perché non sono stati spesi?', esteri: 'E se gli alleati la pensano diversamente?', europa: 'Bruxelles che cosa ha risposto?'
});
// the answers of the player, after who has written: thanks, a question, a criticism
export const REPLIES = Object.freeze({
  spiega: { label: 'Spiega', texts: { bene: ['Provo ad aggiungere un dettaglio: il punto difficile è farlo durare nel tempo.', 'Ti dico anche il resto: ci vorrà un anno, non un mese.'], chiede: ['Giusta domanda: provo a spiegarlo meglio, con i numeri.', 'Rispondo volentieri: il testo è pubblico e venerdì ne parliamo in sezione.', 'In breve: prima si copre la spesa, poi si parte. Il resto te lo scrivo per esteso.'], male: ['Capisco il dubbio. Ti metto in fila costi, tempi e chi se ne occupa.', 'Hai ragione a non fidarti delle frasi: guarda i conti, sono nella proposta.'] } },
  ringrazia: { label: 'Ringrazia', texts: { bene: ['Grazie, ne terrò conto.', 'Grazie. Se passi in sezione, ne parliamo di persona.', 'Grazie: continua a scriverci anche quando sbagliamo.'], chiede: ['Grazie della domanda, me la segno.', 'Grazie, è un punto che mancava.'], male: ['Grazie lo stesso: una critica chiara vale più di un applauso.', 'Ti ringrazio per la franchezza. Ci torniamo.'] } },
  ribatti: { label: 'Ribatti', texts: { bene: ['Ti ringrazio, ma su una cosa non sono d’accordo: non basta dirlo.'], chiede: ['La risposta c’è già, basta leggere la proposta fino in fondo.'], male: ['Non sono d’accordo, e i fatti dicono altro.', 'Facile dirlo da fuori. Noi una proposta l’abbiamo scritta.', 'Questo non è vero, e chi vuole può controllare.'] } }
});
// what who had written answers in turn (not always)
export const BACKS = Object.freeze({
  spiega: ['Così si capisce. Grazie della risposta.', 'Va bene, vi tengo d’occhio.', 'Non mi avete convinto del tutto, ma almeno avete risposto.'],
  ringrazia: ['Di solito non risponde nessuno: apprezzato.', 'Allora ci vediamo in sezione.'],
  ribatti: ['Ecco, proprio questo tono mi ha stancato.', 'Resto della mia idea.', 'Almeno non si nasconde.']
});
export const PEOPLE = Object.freeze(['Marta R.', 'Luca B.', 'Giorgia P.', 'Ahmed S.', 'Teresa V.', 'Paolo M.', 'Chiara D.', 'Nicola F.', 'Elena T.', 'Davide C.', 'Sara L.', 'Franco G.', 'Irene N.', 'Matteo Z.', 'Rosa A.', 'Andrei P.']);
export const THREADS = Object.freeze(['Chi si prende cura di questo problema?', 'Raccogliamo le segnalazioni qui', 'Proposta: vediamoci di persona', 'Che cosa chiediamo a chi si candida', 'Buone notizie della settimana', 'Chi ha già provato a scrivere agli uffici?', 'Ordine del giorno del prossimo incontro', 'Una cosa piccola che possiamo fare subito']);

// ---------- causes and effects ----------
// What a week on each network can leave, before the weekly caps. Politigram is where one argues: it weighs on credibility and on what people talk about; Facepolis is where one is seen: it makes one known and followed.
export const NET_WEIGHT = Object.freeze({ piazza: { notoriety: 0.5, reputation: 0.75, influence: 0.3, popularity: 0.35, agenda: 14, credit: 6 }, visione: { notoriety: 0.72, reputation: 0.55, influence: 0.1, popularity: 0.35, agenda: 6, credit: 3 } });
// The second content of the week adds less than the first, the third less again: publishing more is not a way to go up without end. What takes credibility away is not discounted.
export const REPEAT_WEIGHT = Object.freeze([1, 0.65, 0.4, 0.25]);
// How much people believe the player on ONE subject (0–100, 50 = nobody has an opinion): it moves once a week at most, by `credit` of the network, and goes back towards 50 when nobody talks about it any more.
export const CREDIT = Object.freeze({ start: 50, weekly: 6, fade: 0.06, trust: 0.2, program: 4 });
// A content that divides and leaves its criticisms without an answer becomes a case; explaining (not biting back) stops it.
export const CASE = Object.freeze({ heat: 0.55, critics: 2, cost: 0.28 });
// Why a content has moved something: every line is a cause that the engine has really counted.
export const WHY = Object.freeze({
  creduto: { good: true, text: 'Chi ascolta ti ha creduto.' }, dubbi: { good: false, text: 'Chi ascolta non ti ha creduto.' }, visto: { good: true, text: 'Lo hanno visto in tanti rispetto a chi ti segue.' }, poco: { good: false, text: 'È arrivato a poche persone.' },
  tema: { good: true, text: 'Era un tema di cui si parlava già.' }, scoperto: { good: false, text: 'Nel programma non c’era una proposta su questo tema.' }, scritto: { good: true, text: 'Dietro c’era una proposta scritta.' }, ripete: { good: false, text: 'Avevi già detto quasi la stessa cosa da poco.' },
  secondo: { good: false, text: 'Era il secondo contenuto della settimana o uno dei successivi: vale meno.' }, spiegato: { good: true, text: 'Hai spiegato le tue ragioni a chi criticava.' }, caso: { good: false, text: 'Le critiche sono rimaste senza risposta e sono diventate un caso.' }, fermato: { good: true, text: 'Hai risposto alle critiche: il caso si è fermato.' }, credito: { good: true, text: 'Su questo tema hai già una buona credibilità.' }, sfiducia: { good: false, text: 'Su questo tema la gente si fida poco di te.' }, dibattito: { good: true, text: 'Il tema è entrato fra quelli di cui si parla.' }
});
// Comments that depend on what is behind the content: a promise without a text, a text that exists, the same thing said again, a tone that only fights, a question that waits for somebody to listen
export const CONTEXT_COMMENTS = Object.freeze({
  scoperto: ['Ho cercato nel vostro programma: su questo non c’è una riga.', 'Bella idea. E il testo dov’è?', 'La proposta la scrivete prima o dopo le elezioni?'], scritto: ['La proposta l’ho letta: i conti ci sono.', 'Almeno qui c’è un testo da discutere.', 'L’ho girata al mio ufficio: due punti da chiarire, il resto regge.'],
  ripete: ['L’avete detto anche la settimana scorsa. Novità?', 'Sempre lo stesso post, cambiano due parole.'], polemico: ['Si litiga molto e si risolve poco.', 'Contro chi, stavolta?', 'Avete ragione ad arrabbiarvi, ma poi?'], domanda: ['Io comincerei dagli orari: di sera non c’è nessuno.', 'Chiedetelo a chi ci lavora, non a chi comanda.', 'Prima cosa: rispondere al telefono.']
});
