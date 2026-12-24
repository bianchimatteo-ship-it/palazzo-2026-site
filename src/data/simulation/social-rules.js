// The three social networks inside the game: Piazza (short posts), Visione (short clips), Comunità (groups). Everything here is simulated and says so on the page. The numbers that matter to the career are small and capped every week: followers
// and views are attention, not votes; what a post leaves behind depends on who says it, on what, and in which tone.
export const SOCIAL = Object.freeze({ posts: 3, clips: 1, replies: 6, reacts: 6, kept: 40, feed: 36, comments: 6, groups: 6, mine: 2, bio: 160, name: 40, own: 240, caps: Object.freeze({ notoriety: 1.2, reputation: 0.9, popularity: 0.35, influence: 0.5 }) });
export const NETS = Object.freeze({
  piazza: { id: 'piazza', label: 'Piazza', icon: 'megaphone', text: 'Post brevi, dichiarazioni, risposte.' },
  visione: { id: 'visione', label: 'Visione', icon: 'media', text: 'Clip brevi della tua carriera.' },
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
// what the player's posts say: kind → tone → text ({} = the subject, in lower case)
export const MY_TEXTS = Object.freeze({
  proposta: { misurato: 'Su questo tema ho una proposta scritta, con costi e tempi: {}. Leggetela e ditemi che cosa manca.', deciso: 'Basta rinvii: {}. La proposta c’è, adesso serve il coraggio di votarla.', polemico: 'Da anni promettono e non fanno: {}. Noi la proposta l’abbiamo scritta, loro nemmeno quella.' },
  dichiarazione: { misurato: 'Ho ascoltato chi la pensa in modo diverso: {}. Una soluzione seria tiene insieme le ragioni di tutti.', deciso: 'La mia posizione è chiara: {}. Chi governa deve scegliere, e deve farlo ora.', polemico: 'È una vergogna: {}. Qualcuno dovrebbe spiegarlo guardando i cittadini negli occhi.' },
  racconto: { misurato: 'Oggi ho parlato a lungo con chi se ne occupa ogni giorno: {}. Ho preso appunti, torno con delle risposte.', deciso: 'Quello che ho visto oggi non si può lasciare così: {}. Ci lavoriamo da domani mattina.', polemico: 'Venite a vedere con i vostri occhi invece di fare conferenze stampa: {}.' },
  domanda: { misurato: 'Voglio capire meglio prima di decidere: {}. Che cosa cambiereste per prima cosa?', deciso: 'Una domanda diretta a tutti: {}. Da dove cominciamo?', polemico: 'Ditemi la verità: {}. Chi ha fallito, secondo voi?' }
});
export const CLIP_LINES = Object.freeze({
  discorso: ['Un minuto, tre cose.', 'Primo: il problema è {}.', 'Secondo: si può risolvere. Terzo: tocca a noi.'],
  territorio: ['Le sette del mattino, si parte.', 'Tutti parlano di {}.', 'Torno a casa con dieci appunti e una promessa: rispondere.'],
  retroscena: ['La stanza della segreteria, ore 22.', 'Discutiamo di {} da tre ore.', 'Qualcuno ha portato la pizza. Si continua.'],
  risultato: ['Questa volta parlano i fatti.', '{}', 'Grazie a chi ci ha creduto quando sembrava difficile.']
});
// what the others publish: by situation; {} = a subject or a title
export const NPC_TEXTS = Object.freeze({
  governo: ['Il Governo sta lavorando: {}. I risultati si vedranno, le polemiche passano.', 'Abbiamo ereditato una situazione difficile: {}. Un passo alla volta la stiamo cambiando.', 'Meno parole e più decreti: {}. Avanti così.'],
  opposizione: ['Il Governo non ha un’idea: {}. In Parlamento daremo battaglia.', 'Chiediamo risposte da mesi: {}. Ancora silenzio.', 'C’è un’altra strada: {}. La presenteremo in Aula.'],
  evento: ['«{}»: servono misure immediate, non annunci.', '«{}»: il Paese merita serietà. Noi ci siamo.', '«{}»: ne parliamo con sindaci e imprese già da oggi.'],
  sale: ['I sondaggi ci premiano. Restiamo con i piedi per terra e continuiamo ad ascoltare.', 'Cresciamo perché parliamo delle cose vere. Grazie a chi ci dà fiducia.'],
  scende: ['I sondaggi vanno e vengono. Le nostre idee restano.', 'Dobbiamo ascoltare di più. Da domani ripartiamo dai territori.'],
  approvata: ['«{}» è legge. Adesso va fatta funzionare.', '«{}» è passata: la giudicheremo dai risultati.'],
  bocciata: ['«{}» non è passata. Il Parlamento ha detto la sua.', 'Bocciata «{}». Chi l’ha voluta ne tragga le conseguenze.'],
  leader: ['Una comunità politica si riconosce nei momenti difficili: {}. Noi ci siamo.', 'Ho chiesto ai nostri di preparare un piano: {}.'],
  aspirante: ['Nel mio partito serve più spazio per chi ha idee nuove: {}.', 'Io ci sono, con proposte e senza padrini: {}.'],
  capogruppo: ['In Aula faremo pesare i nostri voti: {}.', 'Emendamenti pronti: {}. Ora si vota.'],
  verso: ['{} parla molto sui social. Aspettiamo i fatti.', 'A {} rispondo con i numeri, non con gli slogan.', 'Su questo tema {} ha ragione. Quando si può, si lavora insieme.']
});
export const COMMENTS = Object.freeze({
  bene: ['Finalmente qualcuno che lo dice.', 'Se lo fate davvero, avete il mio voto.', 'Concordo, ma tenete il punto.', 'Mi ha convinto il modo in cui lo spiega.', 'Lo condivido con i miei colleghi.'],
  male: ['Parole. Aspetto i fatti.', 'E i soldi dove li trovate?', 'Dite tutti la stessa cosa.', 'Qui da noi non si è visto nessuno.', 'Sempre polemiche, mai soluzioni.'],
  chiede: ['Quando la presentate?', 'Vale anche per i piccoli comuni?', 'Potete spiegarlo con un esempio?', 'E chi è già in lista d’attesa?', 'Come si può dare una mano?']
});
export const REPLIES = Object.freeze({ spiega: { label: 'Spiega', text: 'Giusta domanda: provo a spiegarlo meglio, con i numeri.' }, ringrazia: { label: 'Ringrazia', text: 'Grazie, ne terrò conto.' }, ribatti: { label: 'Ribatti', text: 'Non sono d’accordo, e i fatti dicono altro.' } });
export const PEOPLE = Object.freeze(['Marta R.', 'Luca B.', 'Giorgia P.', 'Ahmed S.', 'Teresa V.', 'Paolo M.', 'Chiara D.', 'Nicola F.', 'Elena T.', 'Davide C.', 'Sara L.', 'Franco G.', 'Irene N.', 'Matteo Z.', 'Rosa A.', 'Andrei P.']);
export const THREADS = Object.freeze(['Chi si prende cura di questo problema?', 'Raccogliamo le segnalazioni qui', 'Proposta: vediamoci di persona', 'Che cosa chiediamo a chi si candida', 'Buone notizie della settimana', 'Chi ha già provato a scrivere agli uffici?']);
