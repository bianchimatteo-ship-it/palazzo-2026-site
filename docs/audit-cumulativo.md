# Audit cumulativo

Difetti confermati sul codice, dal più recente. Per ognuno: dove, perché, come è stato corretto, quale prova lo copre. Le consegne complete sono in `docs/qa/consegna-zip*.md`.

## REV5 (26/12/2026)

### Difetti confermati e corretti

| Dove | Difetto | Correzione | Prova |
|---|---|---|---|
| `app.js`, `lazy-views.js`, `warm-up.js` | la prima apertura di una sezione mostrava uno scheletro, o per un istante la grafica vecchia | la pagina precedente resta finché codice, stile e immagini sono pronti; poi il cambio avviene una volta sola | `check-page-flash` a cache fredda e calda, filmati prima e dopo |
| `sw.js` | la cache poteva restituire file di una versione diversa da quella della pagina | cache v5: ogni file è legato alla sua versione; quella vecchia viene svuotata | `check-service-worker`, `check-cache-ui` partendo da una versione vecchia vera |
| `app.js`, `shopOf` | tre tocchi su «Negozio» a rete lenta aprivano tre negozi sovrapposti; ne restava uno sotto dopo la chiusura | se ne crea sempre uno solo | `check-double-open`: fallisce sulla versione precedente, passa ora |
| `wheel.js` | premi alti troppo rari e fondi poco utili nella ruota gratuita | tabella v4, scritta in `docs/ruota-politicando.md` | `check-wheel`, simulazione statistica |
| `chests.js`, `worker-chests.js` | la Cassa Presidenziale valeva poco per chi aveva già gli oggetti | quattro oggetti e quattro risorse, sempre; chi possiede già un oggetto riceve al suo posto un altro buono | `check-chests`, `check-casse-ui` |
| `shop-controller.js`, `chest-scene.js` | dopo l'acquisto bisognava cercare la cassa nel deposito | si apre appena l'acquisto è verificato; se si chiude prima, resta nel deposito con gli stessi premi | `check-chests-ui`, `check-casse-ui` |
| `shop-pages.css` | a 320 px la Presidenziale usciva di lato per chi possiede già tutto; una scritta copriva il volto della figura del Pass | colonne che si stringono, testo che va a capo, figura spostata | `check-casse-ui` in tre lingue e sette larghezze |
| `confetti.js`, `outcome-scene.js` | coriandoli anche per esiti che non sono una vittoria | solo per vittorie vere, una volta, fermi con «Riduci movimento» | `check-confetti` |
| `worker-mp-clubs.js` | per entrare in un club si poteva solo essere invitati o trovarlo aperto; nessun obiettivo comune | richieste di ingresso, accettate da chi guida; obiettivo della settimana con premio per chi ha contribuito | `check-club-membership`, `check-clubs-ui`, `check-mp-clubs` |
| `vote-types.js`, `campaign-engine.js` | in «Per tipo di voto» i candidati sindaco, provinciali e regionali non si ricavavano dalle candidature vere; mancava il ballottaggio | candidati, liste, coalizioni e ballottaggio della campagna in corso; ciò che non c'è viene detto | `check-local-race`, `check-vote-types-ui` |
| `campaign-engine.js` | le liste di un candidato che si alleava o si ritirava restavano da sole: in alcune sfide le quote non facevano 100 | le liste seguono il loro candidato e tornano con lui se l'alleanza si rompe | `check-poll-election-consistency` |
| `social-engine.js`, `social-page.js` | «Genera testo per me» dava frasi uguali e non tenute insieme al tema | testi per tipo, tono e tema, con fatti veri della carriera; altro testo a richiesta, sempre modificabile, mai pubblicato da solo | `check-social`, `check-social-ui` |
| `match-guest.js`, `mp-career-client.js`, `match-page.js` | ritorni e ricarichi nel Multiplayer lasciavano a volte la pagina vuota | ripresa dal punto salvato sul server | `check-mp-career-ui`, `check-mp-rooms-ui` |
| `scene.css`, `home.css`, `sections.css` | fondi marroni nelle scene, nella finestra dell'esito e nel rapporto dell'amministratore | antracite, come nel resto del gioco | `check-button-palette`, immagini |
| `match.css`, `evolution.css` | etichetta del ruolo fuori dalla scheda del club; nomi di partito tagliati da 320 a 1280 px | posizione fissa nella griglia; il nome va a capo | `check-clubs-ui`, `check-vote-types-ui` |
| `scene.css` | nomi tagliati sotto lo studio televisivo a 360 px o meno | figura più piccola, il nome va a capo | immagini a 360 px |
| `simulation.css` | su tablet, nella pagina del Paese, l'etichetta «Stabile −0,1» usciva dal riquadro con certi valori | va sotto il numero | `check-responsive`, 996 schermate |
| `late-engines.js`, `store.js` | il codice scaricato all'avvio superava di 4 KB il limite fissato | il motore dell'Unione europea arriva con gli altri motori della carriera | `check-load`, `check-boot-splash` |
| `app.js`, `menu.js` | chiudendo la prima settimana subito dopo l'avvio, la «Rassegna stampa» poteva aprirsi vuota e restarlo | si aspetta il codice del giornale, tre secondi al massimo; se manca, il resoconto mostra comunque che cosa è cambiato e si completa da solo | `check-double-open`, `check-weekly-report-safe-area`: cadeva sempre, ora passa |
| `store.js` | nel Consiglio comunale il gruppo si chiamava «… e altri» anche in inglese | si scrive «+2», uguale in ogni lingua | `check-soak` |
| dizionari | in inglese «rapporto buono» restava in italiano negli elenchi di più partiti; in russo Lega, +Europa e Fratelli d'Italia avevano il nome tradotto in 30 frasi | elenco tradotto in quattro lingue; i nomi dei partiti restano quelli ufficiali | `check-soak`, `check-i18n-late` |
| `i18n.js`, dizionari | in inglese restavano in italiano «rapporto medio» nella mappa della diplomazia e la caduta del governo iniziale | una riga che finisce con un separatore si traduce come se fosse sola; frasi aggiunte in quattro lingue | `check-evolution-i18n`, `check-i18n-audit` |
| `parliament-engine.js` | dopo trent'anni, chi sedeva insieme in Comune, Provincia ed Europarlamento superava di poco il limite di 4 MB del salvataggio | nella cronaca del Parlamento l'origine si scrive una volta sola, i codici interni dei dossier chiusi si tolgono, restano le ultime 500 voci; la cronaca personale di chi gioca non cambia | `check-long-run`, otto carriere di cui quattro di trent'anni |
| `i18n.js` | «Controllo del territorio 48/65» e i titoli delle notizie dei regimi restavano in italiano | regola per le etichette con l'avanzamento; un titolo senza punto usa la frase intera del dizionario | `check-i18n-late`, 790 controlli |
| dizionari | 98 frasi nuove senza traduzione o con parole italiane dentro l'inglese | tradotte in quattro lingue | `check-i18n-offline`, `check-i18n-coverage` |

### Già corretti prima, verificati di nuovo

MP-10 (due pause per partita), BILLING-01 (elenco autorizzato e interruttore insieme), MEGA-01 (possesso e giorni Ad-Free in coda), MEGA-02 (consegna completa o ripetibile), MP-01…MP-06, RW-01, RW-02, QA-01. Prove: `check-mp-timing`, `check-mp-recovery`, `check-sale-locks`, `check-mega-bundle`, `check-billing-worker`, `check-billing-apple`, `check-cron`, `check-wheel`.

### Prove corrette perché sbagliavano loro

| Prova | Perché | Correzione |
|---|---|---|
| tutte quelle sulla porta 8791 | due insieme si rifiutavano a vicenda | la seconda aspetta il suo turno, tre minuti al massimo |
| `check-casse-ui` | cercava quattro importi nella Presidenziale, che ora ne ha otto | aspettativa aggiornata al contenuto nuovo |
| `check-ui`, `check-people-stats` | cadevano già sulla versione di partenza: cercavano etichette e messaggi cambiati in REV4 | aspettative aggiornate; il gioco non è stato toccato |
| `check-province` | contava anche le liste che appoggiano un candidato | conta le candidature alla presidenza |
| `check-confetti` | a computer carico non aspettava la risposta del server della partita | la aspetta, 30 secondi al massimo |
| `check-multiplayer-friends-ui` | leggeva le richieste inviate senza aprire il loro pannello | ora lo apre, come fa chi gioca |
| `check-country-motion-ui` | a computer carico contava le barre prima che la pagina fosse ferma | aspetta che la pagina sia pronta |

## REV4 (25/12/2026)

### Difetti confermati e corretti

| Dove | Difetto | Correzione | Prova |
|---|---|---|---|
| `billing-catalog.js`, `worker-bundle.js`, `worker-pass.js` | un prodotto non ancora autorizzato poteva essere concesso da un percorso diverso dall'acquisto normale | un solo interruttore per prodotto, riletto dal server prima di ogni concessione | `check-sale-locks`, `check-mega-bundle` |
| `worker-billing.js`, `worker-billing-apple.js` | una consegna incompleta di «Compra tutto» veniva comunque confermata allo store | la conferma parte solo dopo la rilettura di tutti i contenuti; altrimenti il gioco spiega come avviene il rimborso | `check-billing-worker`, `check-billing-apple` |
| `worker-mp-career.js`, pause | le pause di più giocatori si sommavano anche nelle ore in comune | le ore si contano una volta sola, sempre entro 60 giorni; al massimo due pause per partita | `check-mp-timing` |
| `prize-view.js`, `shop-chests.js`, `hub-pass.js` | percentuali nelle pagine generali; importi della Cassa Presidenziale spezzati su due righe | le pagine dicono che cosa può uscire; le percentuali compaiono solo nel riepilogo subito prima del pagamento; importi interi | `check-odds-gate`, `check-casse-ui` |
| `hub-controller.js`, `wheel-motion.js` | la ruota sembrava ferma o scattava | parte subito, rallenta e si ferma sul premio già deciso dal server; una sola richiesta | `check-wheel-ui` |
| `match-rules.js`, `mp-career.js` | nel Multiplayer si poteva scegliere da dove partire | sempre Consiglio comunale, comune estratto dal server; un valore diverso mandato a mano viene rifiutato | `check-mp-equal-start` |
| `mp-lobby.js`, `mp-social.js`, `mp-clubs.js` | sfide aperte in fondo alla pagina; club difficili da creare o trovare; classifiche dei club dopo quelle personali | sfide aperte in testa; «Crea un club o unisciti a un club»; prima la stagione, poi i club; menu che si aprono sul telefono | `check-mp-lobby-ui`, `check-clubs-ui`, `check-mp-social-ui` |
| `worker-mp-clubs.js` | la stagione dei club non dava premi | classifica finale, membri in regola, casse nel Deposito, una sola volta (`worker-mp-club-season.js`) | `check-club-season` |
| `party-logo.js` | in alcune forme sigla e simbolo uscivano dal bordo | area sicura calcolata per ogni forma | `check-logo-matrix` |
| `party-roles.js`, `people-engine.js` | incarichi senza scadenza né conferma, stessa persona in molti posti | mandato di due anni, una conferma, proroga di sei mesi, due incarichi al massimo; costo ed effetti prima della conferma | `check-party-roles`, `check-posts-ui` |
| `social-engine.js` | gli effetti dei post non si capivano | previsione prima, «Che cosa ha lasciato» e perché dopo, credibilità per tema, critiche senza risposta che diventano un caso | `check-social`, `check-social-ui` |
| `profile-items.js`, `hub.css` | sfondi tagliati al centro: bandiere, cupola e frontone fuori dal riquadro | il soggetto misurato immagine per immagine resta sempre nel ritaglio | `check-profile-focus` |
| `hub.css`, profilo sui tablet | la stanza era bassa e tagliava porta e bandiere | la stanza cresce con la larghezza | immagini a 768 px |
| `art/blender/` | mani tozze, bandiere piantate nel muro, ante che non combaciavano con l'arco, ombre diverse da una scena all'altra, finestre nere, picchetto disegnato a mano, bandiera europea con sette punti | 27 immagini rifatte o nuove con lo stesso schema di luci; dodici stelle nel Salone delle feste | `check-assets`, `check-profile-focus`, immagini prima e dopo |

### Prove instabili corrette

| Prova | Perché | Correzione |
|---|---|---|
| `check-social` | la carriera di prova a volte aveva già cinque temi più caldi del tema cercato | la prova parte da una settimana senza notizie |
| `check-thanks-ui` | contava anche i giri di un altro account di prova | conta solo quelli del suo account |
| `check-people-appointments-ui` | non premeva la conferma nuova | ora la preme |
| `check-multiplayer-v2-ui`, `check-sixth-round-ui` | cercavano un titolo spostato o rinominato | aspettative aggiornate; il gioco non è stato cambiato per farle passare |

## ZIP61 (25/12/2026)

### Difetti del server segnalati nella richiesta (§7): tutti confermati

| N. | File e funzione | Causa | Correzione | Prova |
|---|---|---|---|---|
| 7.1 | `worker-mp-career.js`, `sweepCareers` | leggeva le prime 12 partite per scadenza senza contare le pause: dodici partite in pausa bloccavano quelle davvero scadute | tabella `mp_room_due` con il prossimo istante utile di ogni partita (`nextDue`, `noteDue`); attesa crescente per chi dà errore | `check-mp-recovery`: sedici partite in pausa davanti a una scaduta |
| 7.2 | `worker-mp-career.js`, `turnOf`; `0032` | le partite aperte prima della 0032 non avevano righe in `mp_room_turns`: il turno ripartiva a ogni mossa | la riga si crea alla prima lettura; la migrazione 0033 la aggiunge dove manca | `check-mp-recovery`, `check-d1-schema` |
| 7.3 | `worker-mp-career.js`, `startRoom` e `runSeat` | due gruppi di scritture: fermandosi in mezzo restava una partita cominciata a metà o una settimana chiusa due volte | un solo gruppo, con una condizione sulla revisione in ogni istruzione | `check-mp-recovery`: interruzione fra le scritture, tre richieste insieme |
| 7.4 | `conclude`, `rate` (`worker-mp-career.js`), `advanceCup` (`worker-mp-clubs.js`), `afterMatchFinished` (`worker-mp-social.js`) | risultato scritto, classifica o coppa no; ripetere assegnava punti due volte | `mp_room_endings` e `finalise`: conti calcolati prima, scritti insieme, ripetibili | `check-mp-recovery`, `check-mp-clubs`, `check-multiplayer-integrity` |
| 7.5 | `worker.js`, `scheduled`; `worker-admin.js` | si registrava l'inizio come se fosse la fine; errori ignorati | `worker-jobs.js`, `runJob`: inizio, fine, durata, errore; tabella in `/admin` | `check-cron`, `check-admin-area` |
| 7.6 | `worker-wheel.js`, `activateWheelDay` | l'attivazione ignorava il numero della richiesta: due richieste, due gettoni consumati | `activateForRequest` e `wheel_activations` | `check-wheel` |
| 7.7 | `worker-wheel.js` | nessun limite di un acquisto al giorno | `wheel_purchase_days`, chiave unica account e giorno | `check-wheel` |
| 7.8 | `worker-mp-career.js`, pausa Live | la pausa si contava per giocatore, non per partita: due richieste insieme allungavano due volte | una pausa per partita, assegnata con una condizione sull'orologio | `check-mp-recovery`: due richieste insieme, una passa |
| 7.9 | `scripts/lib/browser.mjs` | porte già diverse da ZIP60, ma nessun limite di tempo su risposta, pagina e durata della prova | limiti per avvio, risposta, pagina e prova intera; allo scadere codice 124 e parola TIMEOUT | `check-browser-limits` |

### Altri difetti trovati durante il lavoro

| Dove | Difetto | Correzione | Prova |
|---|---|---|---|
| `src/core/mp-engine.js`, `reachElection`, `equalStart` | circa una partenza Live su dieci era rifiutata («partenza non uguale»): in un solo Paese il governo cadeva durante la vigilia, oppure i partiti superavano il 100 % e il sondaggio cambiava di 0,1 | vigilia rigiocata con un altro sorteggio; consensi sempre a 100 | `check-mp-equal-start`: otto partenze di fila. A parte, 128 partenze di fila senza rifiuti |
| `worker-mp-social.js`, `afterMatchFinished` | punti dei duelli e avanzamento dei tornei interrotti a metà | un solo gruppo di scritture; il giro periodico riprende | `check-mp-recovery` |
| `worker-mp-clubs.js` | un accoppiamento di coppa interrotto restava fermo | passi ripetibili | `check-mp-clubs` |
| `/api/mp/open` | mostrava anche le partite di giocatori bloccati | filtro sul server | `check-mp-lobby` |
| Negozio, Pass Premium | il percorso contiene una cassa a sorpresa (livello 18) e le probabilità non erano dette prima del pagamento | «Vedi le probabilità» accanto alle offerte del Premium (`hub-pass.js`) | `check-pass-ui` |
| Modalità con la Corona | pagina, percorso, elezioni, agenda e poteri del Quirinale presenti in un regno | tolti dove c'è un sovrano (`game-modes.js`, `roles.js`, `store.js`, `agenda-engine.js`) | `check-alternative-modes` |
| Uscita dal Multiplayer | si tornava a una pagina diversa da quella scelta | si va alla pagina scelta | `check-mp-pages-ui` |
| Creazione del partito | pannello stretto in un terzo della pagina; forma «goccia» del logo tagliata | impaginazione e tracciato corretti | `check-party-logo`, `check-party-founding-career` |
| `scripts/census-i18n.mjs` | il lettore dei testi perdeva il filo sulle espressioni regolari dentro i modelli e non vedeva tre testi | lettore corretto, testi tradotti | `check-i18n-coverage` |
| Diplomazia, incarichi | icone in mezzo alle frasi e una nota fra parentesi impedivano la traduzione | testi composti a parti intere | `check-i18n-audit`, `check-evolution-i18n` |
| Negozio, menu | l'icona «Fondi» aveva perso il suo riquadro | stesso riquadro delle altre | `check-shop-ui`, immagine |

### Segnalazioni non confermate

| Segnalazione | Che cosa si è visto |
|---|---|
| segnaposto `@@DEPLOY@@` nella consegna ZIP60 | già sostituito prima di questo lavoro: nessun `@@` nei documenti |
| «Parlamento entra tre volte» (`check-page-entry`) | la pagina ridisegnata riprende dallo stesso istante: la prova contava gli eventi, ora conta i riavvii veri |

## Consegne precedenti

| Consegna | Rapporto |
|---|---|
| ZIP61 (25/12/2026) | `docs/qa/consegna-zip61.md` |
| ZIP60 (25/12/2026) | `docs/qa/consegna-zip60.md` |
| ZIP59 (25/12/2026) | `docs/qa/consegna-zip59.md` |
| Fino al 24/12/2026 | `docs/qa/master-upgrade-2026-12.md`, `docs/audit-finale.md` |
