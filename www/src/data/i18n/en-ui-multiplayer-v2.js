// English phrase book of Multiplayer 2.0: the two games («Partito contro partito», «Corsa a Palazzo Chigi»), asynchronous and live formats, the choice of an existing party and of the Comune, the two careers
// side by side, the final screen with the reason of the result, the world and seasonal rankings and the competitive profile. [Italian as shown, English]; `#` a number, `{}` a free part.
// The game names stay as the game's own titles in both languages only where noted; the rest is translated.
const DECIDING = [
  ['il valore dell’obiettivo', 'the value of the objective'], ['i voti (quota nazionale)', 'the votes (national share)'], ['i seggi', 'the seats'], ['la reputazione', 'reputation'], ['il sorteggio deterministico', 'the deterministic draw']
];
const GAMES = [
  ["Corsa a Palazzo Chigi", "Race to Palazzo Chigi"], ["Partito contro partito", "Party versus party"],
  ["Due carriere separate partono dallo stesso partito e dalle stesse condizioni: vince chi per primo forma davvero il Governo e ottiene la fiducia.", "Two separate careers start from the same party and the same conditions: whoever first really forms the Government and wins the confidence vote, wins."],
  ["Due partiti si contendono lo stesso scenario politico, con gli stessi eventi pubblici: vince chi raggiunge per primo l’obiettivo scelto.", "Two parties contend for the same political scenario, with the same public events: whoever first reaches the chosen objective wins."],
  ["Asincrona", "Asynchronous"], ["Live", "Live"],
  ["Ognuno avanza quando vuole, anche se l’altro è offline: il server tiene il tempo della partita. Non si aspetta mai l’altro.", "Everybody moves forward when they like, even if the other is offline: the server keeps the time of the match. You never wait for the other."],
  ["Sessione breve con entrambi presenti: ogni settimana ha un orologio di pochi secondi e si chiude quando entrambi confermano.", "A short session with both present: every week has a clock of a few seconds and closes when both confirm."]
];
const CREATE = [
  ["Passato il tempo sceglierai tu: continuare ad aspettare o sfidare l’AI. Nessuna sostituzione automatica.", "When the time is up you will choose: keep waiting or challenge the computer. No automatic replacement."],
  ["Due modi di giocare: «Partito contro partito» e «Corsa a Palazzo Chigi». In formato asincrono ognuno avanza quando vuole entro la scadenza della partita, anche se l’altro è offline; in formato live si gioca una sessione breve insieme. Il tempo reale non coincide con le settimane di gioco: le decisioni restano private e il server controlla tutto.", "Two ways to play: “Party versus party” and “Race to Palazzo Chigi”. In the asynchronous format everybody moves forward whenever they like before the match deadline, even if the other is offline; in the live format a short session is played together. Real time is not the same as game weeks: decisions stay private and the server checks everything."],
  ["Che partita vuoi giocare", "Which match do you want to play"], ["Formato", "Format"], ["Durata in settimane di gioco", "Length in game weeks"],
  ["Tempo per ogni turno", "Time for each turn"], ["Scadenza della partita (tempo reale)", "Match deadline (real time)"],
  ["Il tempo reale non coincide con le settimane di gioco: ognuno avanza quando vuole entro la scadenza, anche se l’altro è offline. Una proroga di # ore a testa, da concordare.", "Real time is not the same as game weeks: everybody moves forward when they like before the deadline, even if the other is offline. One #-hour extension each, to be agreed."],
  ["Sessione live: # settimane di gioco, un orologio per ogni turno. Resta aperta finché entrambi sono collegati: se uno dei due non dà segni di presenza per # secondi, il turno si chiude da solo.", "Live session: # game weeks, one clock for every turn. It stays open while both are connected: if one of the two shows no sign of presence for # seconds, the turn closes by itself."],
  ["In diretta con la corsa al Governo servono # settimane: meno non bastano a formarlo.", "In a live race to the Government # weeks are needed: fewer are not enough to form it."],
  ["La corsa al Governo si gioca in # o # settimane: in # il Governo non si raggiunge.", "The race to the Government is played in # or # weeks: in # the Government cannot be reached."],
  ["Scenario fisso.", "Fixed scenario."],
  ["La Corsa a Palazzo Chigi si gioca sullo scenario nazionale con l’obiettivo «Governo»: elezioni, consultazioni, incarico, programma, ministri e voto di fiducia. I seggi da soli non bastano. Il modello elettorale è una semplificazione competitiva, non la legge elettorale vigente.", "The Race to Palazzo Chigi is played on the national scenario with the «Government» objective: elections, consultations, mandate, programme, ministers and confidence vote. Seats alone are not enough. The electoral model is a competitive simplification, not the electoral law in force."],
  ["Opzioni avanzate", "Advanced options"], ["come trovare l’avversario", "how to find the opponent"], ["come trovare l’avversario, attesa prima di valutare l’AI (# s)", "how to find the opponent, wait before considering the computer (# s)"],
  ["Partita rapida", "Quick match"], ["Ti abbina a un altro giocatore con le stesse regole: partita competitiva.", "Pairs you with another player with the same rules: a competitive match."],
  ["Partita privata", "Private match"], ["Invita un amico con un codice: amichevole, senza classifica.", "Invite a friend with a code: friendly, not ranked."],
  ["Partita aperta", "Open match"], ["Visibile agli altri giocatori nella lista: competitiva.", "Visible to the other players in the list: competitive."],
  ["Il partito", "The party"], ["Un nuovo partito", "A new party"], ["Un partito esistente", "An existing party"],
  ["Nome, sigla e colore li scegli tu.", "You choose the name, mark and colour."], ["Nome, sigla, colore e orientamento reali dal catalogo.", "Real name, mark, colour and orientation from the catalogue."],
  ["Partito", "Party"], ["Scegli un partito…", "Choose a party…"],
  ["{}: l’orientamento è quello del partito reale. Il leader lo scegli tu.", "{}: the orientation is that of the real party. You choose the leader."],
  ["L’orientamento politico è quello del partito scelto. Ogni partito parte alla pari: nessuno ha vantaggi per la forza che ha nella realtà.", "The political orientation is that of the chosen party. Every party starts on equal terms: nobody gains from the strength it has in reality."],
  ["Nella Corsa a Palazzo Chigi si parte dal partito di chi crea la partita: chi accetta l’invito sceglie soltanto il proprio leader.", "In the Race to Palazzo Chigi you start from the party of whoever creates the match: whoever accepts the invitation only chooses their own leader."],
  ["Se la partita è la Corsa a Palazzo Chigi si usa il partito di chi ti ha invitato: per te conta solo il leader.", "If the match is the Race to Palazzo Chigi, the party of whoever invited you is used: only your leader counts."],
  ["Comune di partenza (facoltativo)", "Starting Municipality (optional)"], ["Comune di partenza:", "Starting Municipality:"], ["Cambia", "Change"], ["Scegli", "Choose"],
  ["Cerca un Comune (almeno # lettere)", "Search for a Municipality (at least # letters)"], ["Cerca un Comune", "Search for a Municipality"],
  ["È l’ambientazione della partita: per entrambi i giocatori lo scenario è lo stesso e nessuno parte avvantaggiato.", "It is the setting of the match: the scenario is the same for both players and nobody starts ahead."],
  ["Formato", "Format"], ["Nazionale", "National"], ["Governo", "Government"], ["# settimane (live)", "# weeks (live)"], ["Comune", "Municipality"],
  ["Regole della partita", "Match rules"], ["Partita", "Match"], ["Partita live:", "Live match:"],
  ["comincia solo con entrambi collegati. La sala resta aperta # minuti, poi si chiude da sola.", "starts only with both connected. The room stays open for # minutes, then closes by itself."],
  ["Governo e fiducia", "Government and confidence"], ["# settimane di gioco", "# game weeks"], ["scadenza della partita {}", "match deadline {}"], ["# per turno", "# per turn"],
  ["partita amichevole: non conta", "friendly match: it does not count"], ["partita competitiva", "competitive match"], ["non conta", "does not count"],
  ["# ore", "# hours"], ["1 giorno", "1 day"], ["# giorni", "# days"], ["# secondi", "# seconds"], ["1 minuto", "1 minute"], ["# minuti", "# minutes"], ["# min # s", "# min # s"],
  ["{} · {}", "{} · {}"], ["{} · # settimane", "{} · # weeks"], ["# settimane · # per turno", "# weeks · # per turn"], ["# settimane · scadenza {}", "# weeks · deadline {}"],
  ["# settimane · {} per turno", "# weeks · {} per turn"], ["Partita", "Match"], ["Durata", "Duration"],
  ["come trovare l’avversario, attesa prima di valutare l’AI (# s)", "how to find the opponent, wait before considering the computer (# s)"],
  ["Avversario", "Opponent"]
];
const RACE = [
  ["Le due carriere", "The two careers"], ["Scadenza della partita (decisa dal server)", "Match deadline (set by the server)"],
  ["Turno #/#", "Turn #/#"], [" · avversario collegato", " · opponent connected"], [" · avversario assente", " · opponent away"], ["avversario collegato", "opponent connected"], ["avversario assente", "opponent away"],
  ["Nel tuo percorso il partito di {} è simulato dal sistema con la sua identità pubblica; le sue scelte vere restano private.", "In your career the party of {} is simulated by the system with its public identity; its real choices stay private."],
  ["Le due carriere partono dallo stesso partito e dalle stesse condizioni, ma gli eventi sono indipendenti: ognuno gioca la propria.", "The two careers start from the same party and the same conditions, but the events are independent: everybody plays their own."],
  ["Non si aspetta l’altro: gioca la tua settimana quando vuoi. Le settimane giocate non decidono il risultato.", "You never wait for the other: play your week whenever you like. The weeks played do not decide the result."],
  ["Come si decide la partita", "How the match is decided"],
  ["Vince subito chi forma davvero il Governo e ottiene la fiducia: i seggi da soli non bastano.", "Whoever really forms the Government and wins the confidence vote wins at once: seats alone are not enough."],
  ["Vince subito chi raggiunge per primo l’obiettivo scelto.", "Whoever first reaches the chosen objective wins at once."],
  ["Se nessuno ci riesce entro la scadenza, il server confronta i due percorsi alla stessa settimana, la più avanzata che entrambi hanno giocato.", "If nobody manages it by the deadline, the server compares the two careers at the same week, the furthest that both have played."],
  ["Criteri, nell’ordine: valore dell’obiettivo, voti, seggi, reputazione; a parità assoluta decide un sorteggio dal seme della partita, pubblicato a fine partita.", "Criteria, in order: value of the objective, votes, seats, reputation; in an absolute tie a draw from the match seed decides, published at the end of the match."],
  ["Le settimane giocate non decidono mai da sole: chi ha giocato più settimane non vince per questo.", "The weeks played never decide alone: whoever played more weeks does not win for that."],
  ["Obiettivo raggiunto", "Objective reached"], ["La corsa è stata persa", "The race was lost"], ["Percorso concluso", "Career over"], ["In corso", "In progress"],
  ["ha giocato {}", "played {}"], ["non ha ancora giocato", "has not played yet"], ["# verso l’obiettivo", "# towards the objective"],
  ["#% verso l’obiettivo", "#% towards the objective"], ["#% verso l’obiettivo · {}", "#% towards the objective · {}"],
  ["Settimane giocate", "Weeks played"], ["Ultima attività", "Last activity"], ["{} (tu)", "{} (you)"],
  ["consultazioni", "consultations"], ["incarico e programma", "mandate and programme"], ["Governo formato", "Government formed"], ["Governo non formato", "Government not formed"],
  ["#/#", "#/#"], ["pochi secondi fa", "a few seconds ago"], ["# minuti fa", "# minutes ago"], ["1 ora fa", "1 hour ago"], ["# ore fa", "# hours ago"], ["1 giorno fa", "1 day ago"], ["# giorni fa", "# days ago"],
  ["Gioca la settimana", "Play the week"], ["Nessuna decisione da prendere", "No decision to make"], ["Il tuo percorso non ha altre settimane da giocare.", "Your career has no more weeks to play."],
  ["Il tuo percorso", "Your career"], ["Percorso concluso", "Career over"], ["PERCORSO CONCLUSO", "CAREER OVER"],
  ["Hai raggiunto l’obiettivo", "You reached the objective"], ["Il tuo percorso è finito", "Your career is over"],
  ["Aspettiamo la verifica del server: la partita si chiude da sola.", "We are waiting for the server check: the match closes by itself."],
  ["Hai giocato tutte le settimane: il risultato si decide alla scadenza, confrontando i due percorsi alla stessa settimana.", "You have played all the weeks: the result is decided at the deadline, by comparing the two careers at the same week."],
  ["Nel tuo percorso il partito avversario è simulato con la sua identità pubblica: il confronto vero con l’altro giocatore avviene nel pannello delle due carriere.", "In your career the opposing party is simulated with its public identity: the real comparison with the other player takes place in the panel of the two careers."],
  ["Questo è solo il tuo percorso: l’altra carriera ha eventi propri.", "This is only your career: the other career has its own events."],
  ["Il grafico compare dopo la prima settimana giocata.", "The chart appears after the first week played."],
  ["Lascia la partita", "Leave the match"], ["Governo e fiducia. # settimane da giocare con i tuoi tempi.", "Government and confidence. # weeks to play at your own pace."],
  ["Sessione live: # settimane.", "Live session: # weeks."], ["# settimane da giocare con i tuoi tempi.", "# weeks to play at your own pace."],
  ["Tempo del turno", "Turn time"], ["Scadenza", "Deadline"], ["tempo reale", "real time"], ["verso l’obiettivo", "towards the objective"],
  ["raggiunto", "reached"], ["percorso concluso", "career over"], ["La settimana si chiude quando anche {} conferma o finisce l’orologio del turno.", "The week closes when {} also confirms or the turn clock runs out."],
  ["Il tuo partito", "Your party"]
];
const RESULT = [
  ["PARTITA ANNULLATA", "MATCH CANCELLED"], ["PARTITA ANNULLATA · {}", "MATCH CANCELLED · {}"], ["VITTORIA · {}", "VICTORY · {}"], ["SCONFITTA · {}", "DEFEAT · {}"],
  ["Nessun vincitore", "No winner"], ["{} vince la partita", "{} wins the match"],
  ["{} ha raggiunto l’obiettivo per primo, alla settimana #.", "{} reached the objective first, in week #."],
  ["{} ha raggiunto l’obiettivo per primo, alla settimana #: Governo formato e fiducia ottenuta.", "{} reached the objective first, in week #: Government formed and confidence won."],
  ["Alla scadenza nessuno aveva raggiunto l’obiettivo: i due percorsi sono stati confrontati alla settimana #, la più avanzata giocata da entrambi.", "At the deadline nobody had reached the objective: the two careers were compared at week #, the furthest played by both."],
  ["Parità assoluta su tutti i criteri: ha deciso il sorteggio deterministico dal seme della partita, che è pubblico e si può ricalcolare.", "An absolute tie on every criterion: the deterministic draw from the match seed decided, which is public and can be recalculated."],
  ["Le settimane giocate non hanno pesato sul risultato.", "The weeks played did not weigh on the result."],
  ["{} non ha giocato nessuna settimana entro la scadenza: vince {}.", "{} played no week before the deadline: {} wins."],
  ["{} ha saltato due turni di seguito e perde per forfait.", "{} missed two turns in a row and loses by forfeit."],
  ["{} ha lasciato la partita.", "{} left the match."],
  ["Nessuno dei due ha giocato: la partita è annullata, senza vincitore e senza effetti sulla classifica.", "Neither of the two played: the match is cancelled, with no winner and no effect on the ranking."],
  ["Vincitore", "Winner"], ["Quota nazionale", "National share"], ["Seggi", "Seats"], ["Obiettivo", "Objective"],
  ["Come sono andati i due percorsi", "How the two careers went"], ["Troppe poche settimane giocate per disegnare l’andamento.", "Too few weeks played to draw the trend."],
  ["Come è cambiata la quota nazionale dei due percorsi, settimana per settimana", "How the national share of the two careers changed, week by week"], ["Tu", "You"],
  ["quota nazionale per settimana giocata (#% – #%)", "national share per week played (#% – #%)"],
  ["Statistiche", "Statistics"], ["Settimane giocate (tu)", "Weeks played (you)"], ["Settimane giocate (avversario)", "Weeks played (opponent)"], ["Tempo reale", "Real time"], ["# ore", "# hours"], ["# giorni", "# days"],
  ["Risultato registrato dal server: non è più modificabile.", "Result recorded by the server: it can no longer be changed."],
  ["Risultato registrato dal server: non è più modificabile. Seme della partita (ora pubblico): {}.", "Result recorded by the server: it can no longer be changed. Match seed (now public): {}."],
  ["Rivincita: invita di nuovo", "Rematch: invite again"], ["Nuova sfida", "New challenge"], ["Torna all’hub", "Back to the hub"]
];
const RANK = [
  ["Quale classifica", "Which ranking"], ["Stagione", "Season"], ["Stagione · # giorni", "Season · # days"], ["Mondiale", "World"],
  ["La classifica si apre dopo # partite competitive concluse e valide: chi non ne ha ancora, non compare.", "The ranking opens after # finished and valid competitive matches: whoever has none yet does not appear."],
  ["Rating", "Rating"], ["Attività", "Activity"], ["Affidabilità", "Reliability"], ["Punteggio", "Score"],
  ["COME SI CALCOLA", "HOW IT IS CALCULATED"], ["Il tuo punteggio", "Your score"], ["Criteri pubblici", "Published criteria"],
  ["parte da #, passo #: conta il risultato e la forza dell’avversario battuto", "starts at #, step #: the result and the strength of the beaten opponent count"],
  ["+# a partita valida, fino a +#", "+# per valid match, up to +#"],
  ["−# punti per ogni punto percentuale di partite lasciate", "−# points for every percentage point of matches left"],
  ["Vittoria ai punti", "Win on points"], ["pesa il #% di una per obiettivo", "weighs #% of a win on the objective"],
  ["Stagione", "Season"], ["# giorni; la classifica mondiale non si azzera", "# days; the world ranking is never reset"],
  ["Contano solo le partite competitive tra due persone concluse; le partite amichevoli e contro l’AI non contano. Chi gioca ripetutamente contro lo stesso avversario non guadagna oltre il limite. Niente si compra: nessun vantaggio acquistabile.", "Only finished competitive matches between two people count; friendly matches and matches against the computer do not. Whoever plays the same opponent repeatedly gains nothing beyond the limit. Nothing is bought: no purchasable advantage."],
  ["PROFILO COMPETITIVO", "COMPETITIVE PROFILE"], ["Come giochi", "How you play"], ["Punteggio mondiale", "World score"],
  ["Per tipo di partita", "By type of match"], ["Ultime partite", "Latest matches"], ["Prima versione", "First version"], ["a turni", "turn by turn"],
  ["Nessuna partita conclusa ancora.", "No finished match yet."], ["Vittoria", "Victory"], ["Sconfitta", "Defeat"],
  ["Prima versione · obiettivo raggiunto", "First version · objective reached"], ["Prima versione · confronto alla scadenza", "First version · comparison at the deadline"],
  ["obiettivo raggiunto", "objective reached"], ["confronto alla scadenza", "comparison at the deadline"], ["avversario inattivo", "opponent inactive"], ["forfait", "forfeit"], ["abbandono", "left the match"], ["scadenza", "deadline"],
  ["{} · {}", "{} · {}"], ["{} · {} · {}", "{} · {} · {}"],
  ["Classifica mondiale", "World ranking"], ["Classifica", "Ranking"], ["I migliori di sempre", "The best of all time"], ["I migliori della stagione", "The best of the season"],
  ["La classifica mondiale non si azzera mai.", "The world ranking is never reset."],
  ["La stagione dura # giorni: ne restano #. Ai primi tre del bilancio finale va un titolo estetico.", "The season lasts # days: # remain. The first three in the final standings get a cosmetic title."],
  ["La stagione dura # giorni. Ai primi tre del bilancio finale va un titolo estetico.", "The season lasts # days. The first three in the final standings get a cosmetic title."],
  ["I tuoi titoli:", "Your titles:"], ["Sono solo estetici: non danno vantaggi in partita.", "They are only cosmetic: they give no advantage in a match."],
  ["Il punteggio nasce dal risultato delle partite competitive contro un altro giocatore e dalla forza degli avversari battuti (rating), più un piccolo bonus di attività effettiva (con un tetto) e una correzione per l’affidabilità. Non conta quante partite inizi né quanto spendi: le coppie che giocano troppe volte tra loro, le partite troppo brevi e quelle abbandonate subito non fanno punti. La classifica di stagione riparte ogni # giorni; quella mondiale non si azzera.", "The score comes from the result of competitive matches against another player and from the strength of the opponents beaten (rating), plus a small bonus for actual activity (capped) and an adjustment for reliability. It does not matter how many matches you start or how much you spend: pairs who play each other too often, matches that are too short and matches abandoned at once earn no points. The seasonal ranking restarts every # days; the world ranking is never reset."]
];
const COMBOS = [['Partito contro partito', 'Party versus party'], ['Corsa a Palazzo Chigi', 'Race to Palazzo Chigi']].flatMap(([g, ge]) => [['Asincrona', 'Asynchronous'], ['Live', 'Live']].map(([f, fe]) => [`${g} · ${f}`, `${ge} · ${fe}`]));
// the planner of a running match: strings the first version never showed in English because only the finished match was scanned
const PLANNER = [
  ["Colpisce: {}. È lo stesso per entrambi i partiti.", "Hits: {}. It is the same for both parties."], ["# attività", "# activities"], ["1 attività", "1 activity"], ["Aggiungi {}", "Add {}"], ["Togli {}", "Remove {}"],
  ["tes. / {}", "treas. / {}"], ["{} tes.", "{} treas."], ["{} — tuo #%, avversario #%", "{} — yours #%, opponent #%"], ["{} — tuo {}, avversario {}", "{} — yours {}, opponent {}"], ["{} (tua priorità)", "{} (your priority)"],
  ["1 punto azione e {} dalla tesoreria. Se l’avversario ha più reputazione può ritorcersi contro di te. Si saprà a fine settimana.", "1 action point and {} from the treasury. If the opponent has more reputation it can backfire on you. You will find out at the end of the week."],
  ["Avvicina", "Approach"], ["Una nomina costa {} dalla tesoreria e # di capitale; l’effetto dipende dalla competenza della persona.", "An appointment costs {} from the treasury and # of capital; the effect depends on the person’s competence."],
  ["Resta {} (#%)", "{} stays (#%)"], ["Quota annua:", "Annual fee:"], ["Campagna di contrasto contro {}", "Contrast campaign against {}"]
];
const DEC = DECIDING.map(([it, en]) => [`Ha deciso ${it}: # contro #.`, `The deciding factor was ${en}: # against #.`]);
const DECIDING_PARTS = DECIDING;
const HUB = [
  ["Le due modalità", "The two game modes"], ["Scegli come sfidarti", "Choose how to compete"],
  ["Asincrono: avanzi quando vuoi entro la scadenza. Live: una sessione breve insieme. Le decisioni restano private e il server controlla tutto.", "Asynchronous: you play when you like before the deadline. Live: a short session together. Decisions stay private and the server checks everything."],
  ["Due partiti, uno scenario comparabile, lo stesso traguardo: vince chi lo raggiunge meglio. Scegli un partito reale o crealo, e il tuo Comune.", "Two parties, a comparable scenario, the same goal: whoever reaches it best wins. Pick a real party or create one, and your Municipality."],
  ["Stesso partito e stesse condizioni, due carriere indipendenti. Vince chi forma davvero il Governo e ottiene la fiducia.", "Same party and same conditions, two independent careers. Whoever really forms the Government and wins the confidence vote, wins."],
  ["Asincrono o live", "Asynchronous or live"], ["Classifica", "Ranking"], ["Governo e fiducia", "Government and confidence"], ["Gioca", "Play"],
  ["MULTIPLAYER · DUE PARTITI, UN SOLO TRAGUARDO", "MULTIPLAYER · TWO PARTIES, ONE GOAL"],
  ["Torna al Multiplayer", "Back to Multiplayer"], ["Settimana di gioco", "Game week"], ["In attesa dell’avversario", "Waiting for the opponent"], ["Invio…", "Sending…"],
  ["# giorni", "# days"], ["#/6 giorni", "#/6 days"],
  ["Volto casuale", "Random face"], ["Personalizza l’avatar", "Customise the avatar"], ["Da fotografia", "From a photo"],
  ["Tutti i partiti reali", "All the real parties"], ["I sette maggiori", "The seven largest"], ["Un nuovo partito", "A new party"],
  ["Nome, sigla, colore e orientamento li scegli tu.", "You choose the name, abbreviation, colour and orientation."],
  ["Partiti e movimenti registrati: cerca per nome.", "Registered parties and movements: search by name."],
  ["Partiti presenti oggi in Parlamento, con i loro valori.", "Parties in Parliament today, with their values."],
  ["Cerca fra i partiti reali", "Search the real parties"], ["Cerca un partito reale", "Search for a real party"], ["Es. Partito, Movimento, Lista…", "E.g. Party, Movement, List…"], ["Carico il catalogo…", "Loading the catalogue…"], ["orientamento non indicato", "orientation not stated"], ["Scegli", "Choose"]
];
export const PHRASES = [...HUB, ...GAMES, ...DECIDING_PARTS, ["o finisce l’orologio del turno", "or the turn clock runs out"], ...CREATE, ...RACE, ...RESULT, ...RANK, ...DEC, ...COMBOS, ...PLANNER];
