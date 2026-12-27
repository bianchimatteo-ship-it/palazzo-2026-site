# Audit finale prima della pubblicazione (27/12/2026)

Che cosa è stato controllato, che cosa non andava, che cosa è stato corretto e che cosa resta. I numeri dei test sono in [test-finali-pubblicazione.md](test-finali-pubblicazione.md); la storia dalla 1.0.18 è in [cronologia-da-aab-1.0.18.md](cronologia-da-aab-1.0.18.md).

**Limiti di questo audit.** Prove automatiche e nel browser su questo Mac. Nessun telefono fisico, nessun acquisto vero, nessun accesso a Play Console e App Store Connect. Production è stata soltanto letta (nomi delle variabili e versione attiva).

## 1. Casse

| Trovato | Corretto |
|---|---|
| Il contenuto si vedeva prima dell’apertura | la cassa resta chiusa; il contenuto compare solo a scena finita. Chi salta o ha il movimento ridotto vede la cassa e poi il riepilogo |
| Cassa Presidenziale con una struttura diversa da quella voluta | quattro risorse variabili e due oggetti «Colle» **diversi**, mai doppioni |
| Con la collezione completa mancava una regola | compensazione fissa: 10.000 € di fondi e 15 di capitale politico per oggetto |
| Il client poteva influire su ciò che il server estraeva | l’estrazione è del server, al momento della verifica dell’acquisto; gli oggetti posseduti sono quelli registrati dal server |
| Probabilità sparse | un pannello solo, con il pulsante «i» prima dell’acquisto, nelle cinque lingue; si apre anche da solo prima di ogni pagamento. I numeri vengono dalla stessa tabella che usa l’estrazione |
| Vendita bloccata dal codice | predisposta: servono i prodotti negli store e un interruttore del Worker. Chiusa in Brasile e Belgio |

Dettagli: [casse-negozio.md](casse-negozio.md), [casse-valore-premi.md](casse-valore-premi.md).

## 2. Acquisti

- Google: ricevuta verificata dal servizio separato, consegna una volta sola per `purchaseToken`, rimborsi tramite notifiche.
- Apple: transazione firmata verificata, notifiche V2, ripristino.
- **Corretto**: l’elenco dei prodotti del verificatore Google non comprendeva Pacchetto Completo, Reazioni, Ruota, casse e «Compra tutto». Un acquisto valido sarebbe stato rifiutato. Ora l’elenco si genera dal catalogo e un controllo lo tiene uguale. **Il verificatore va ripubblicato dal titolare.**
- Nessun prezzo è nel codice. Nessun prezzo è stato cambiato.

## 3. Club

- Registro unico delle partite valide: la stessa partita vale per il giocatore e per il club, una volta sola.
- Reputazione, livello, obiettivi, storico, tornei e sfide interni, ruoli, annunci, regolamento, profili dei membri: calcolati dal server.
- Premi ai **primi dieci club** e a tutti i membri idonei, in automatico: almeno 3 partite valide per il club, 14 giorni per chi arriva da un altro club.
- Contro gli abusi: massimo 2 partite contate per la stessa coppia in 7 giorni, partita interna 1 punto.
- Nomi, testi e immagini si possono segnalare; un’immagine con tre segnalazioni si nasconde in attesa di verifica.

## 4. Multiplayer, Pass e premi

- Turni, risultati, premi e livelli sono decisi dal server. Richieste ripetute o contemporanee non raddoppiano nulla.
- Le partite e le coppe già iniziate continuano con le regole con cui sono nate.
- Ad-Free spegne tutti i formati automatici, MREC compreso; i video facoltativi restano.

## 5. Apertura

- Salone più grande e profondo, poi la bandiera in tessuto (Blender, progetto originale non toccato). Al massimo **2,3 secondi**; un tocco la chiude.
- Non trattiene l’avvio: il gioco è già pronto sotto. Si salta con movimento ridotto, risparmio dati, dispositivo debole o rientro da una partita.
- **Corretto durante l’audit**: il caricamento della scena usava un metodo che il controllo di sicurezza vieta.

## 6. Grafica

Pagine viste una per una a 320, 390, 768 e 1280 px in lingue diverse, più i controlli automatici sulle larghezze.

| Trovato | Corretto |
|---|---|
| Il rametto natalizio copriva alcune lettere sul telefono | nascosto sotto i 700 px |
| Casella del partito vuota nella barra laterale del tablet | si vede il simbolo |
| Titolo della pagina sotto i pulsanti tra 601 e 960 px | barra più compatta |
| In russo un’etichetta del Parlamento spezzata a metà parola | va a capo tra le parole |

## 7. Lingue

Due misure, tutte e due sui testi veri del gioco (nessun servizio di traduzione acceso).

| Misura | Testi raccolti | Senza francese, spagnolo e russo: prima | Dopo |
|---|---|---|---|
| Carriera, sindaco, creazione e finestre | 8.223 | 807 | solo nomi propri |
| Ogni pagina e ogni sezione, da deputato, consigliere comunale, provinciale e regionale, e sindaco | 8.333 | 702, più 306 trovate nella prima passata | solo nomi propri e titoli ufficiali delle leggi |

- La prima misura non apriva la vita personale, l’attuazione delle leggi, l’organizzazione del partito e gli enti locali: lì il francese, lo spagnolo e il russo mostravano intere pagine in italiano. Ora sono tradotte.
- Scritte a mano circa 1.800 frasi per lingua: guida, tutorial, campagna, vita personale, attuazione, organizzazione, Comune, Provincia, Regione. Nessun servizio automatico.
- Restano in italiano, apposta: nomi di persone, partiti, liste, Comuni, Regioni, giornali e titoli ufficiali delle leggi.
- Corrette quattro voci della guida che dicevano il falso (lingue disponibili e contenuto del Negozio).
- Corretti tre testi tecnici o sbagliati anche in italiano: il codice «election-it-politiche-2022» al posto del nome dell’elezione, le date di nascita scritte «1956-01-11», i nomi dei partiti con l’iniziale minuscola nelle notizie («alleanza Verdi e Sinistra»).
- **Da sapere**: l’inglese copre tutte le 42.711 frasi del gioco; francese, spagnolo e russo coprono i testi raccolti qui sopra, non tutte le combinazioni generate giocando per anni. Una frase mai incontrata può comparire in italiano; con la rete il gioco la chiede al servizio di traduzione. Le traduzioni non sono state rilette da persone madrelingua: è consigliato farlo, soprattutto per il russo.

## 8. Sicurezza, privacy, regole degli store

Fonti ufficiali lette in questo intervento:

| Regola | Fonte | Situazione |
|---|---|---|
| Oggetti casuali: probabilità prima dell’acquisto | Google Play, *Pagamenti*; Apple 3.1.1 | rispettata nel gioco |
| Oggetti casuali vietati o limitati per Paese | Google Play, requisiti per Paese | chiusi in Brasile e Belgio; anche i prodotti negli store vanno esclusi lì |
| Oggetti casuali a pagamento: età | PEGI (16); Apple (9+, di più in Australia e Brasile) | **in conflitto con il pubblico 14+ se si accende la vendita**: decide il titolare |
| Contenuti degli utenti: segnalazione, blocco, filtro, regole | Google Play UGC; Apple 1.2 | presenti. La verifica delle segnalazioni la fa una persona: serve chi la fa |
| Eliminazione dell’account dall’app | Google Play; Apple 5.1.1(v) | presente, anche dal sito |

Distinzione chiesta:

- **Da correggere nel codice**: niente di noto.
- **Dati del titolare**: indirizzo, elenco dei Paesi.
- **Configurazioni negli store**: età, sicurezza dei dati, privacy, dichiarazione di «trader», prodotti.
- **Contratti**: Cloudflare, Google per le e-mail.
- **Documenti**: paternità di nome, marchio e illustrazioni.
- **Professionista**: capacità di agire di un titolare minorenne, consenso dei minori nei vari Paesi, termini delle casse se si vendono.

Le **nove** voci di `docs/legale-requisiti.json` sono state ricontrollate una per una: sono tutte ancora aperte, perché nel progetto non c’è nessun documento che le chiuda. Il controllo tecnico **non** è un parere legale e non certifica la conformità.

## 9. Altri difetti corretti

- Una forza politica assorbita da un’altra restava segnata come sostenitrice del Governo.
- Una prova del browser (`check-mobile-start`) toccava lo schermo durante l’apertura: ora aspetta che finisca, come farebbe una persona. I controlli della prova sono gli stessi.
- In francese, spagnolo e russo la **scheda scelta usciva di vista** nelle strisce scorrevoli di Carriera, Partito, Elezioni, Calendario, Sondaggi e Persone: la striscia si centrava sul testo italiano e la traduzione, più lunga, la allargava subito dopo. Ora si ricentra a traduzione avvenuta (`afterTranslation` in `src/core/i18n.js`).
- Nelle stesse lingue, a 320 px e in alcune colonne strette a 768 e 1024 px, parole spezzate a caso o fuori dal riquadro: ora vanno a capo con il trattino della loro lingua e le colonne si allargano. **L’italiano non cambia di un pixel**: le regole valgono solo per le altre lingue.
- **Avvio Android**: filmando l’app sull’emulatore si vedeva, fra il logo di sistema e la nostra apertura, uno schermo vuoto prima verde scuro e poi nero (circa 2 secondi e mezzo sull’emulatore). Android toglieva il suo logo al primo fotogramma vuoto. Ora il logo resta finché la pagina può disegnare il suo, e **mai oltre 3 secondi** (`MainActivity.java`): il nero non c’è più, resta circa mezzo secondo dello stesso verde. Il tempo di avvio non si allunga. Filmato in fotogrammi: `docs/qa/screenshots/rev7/android/avvio-emulatore.png`.
- **Lancio su iPhone**: lo schermo restava nero fino all’apertura (circa 3 secondi sul simulatore), perché iOS scartava l’immagine di lancio da 2732×2732 pixel («bad launch image»). La nuova schermata di lancio usa il logo a misura giusta, sullo stesso fondo e nello stesso punto dell’apertura: compare subito. L’immagine vecchia non è stata cancellata. Prima e dopo: `docs/qa/screenshots/rev7/ios/lancio-prima-dopo.png`.
- **Consenso pubblicitario**: il modulo di sistema poteva comparire sopra la bandiera. Ora aspetta la fine dell’apertura (al massimo 4 secondi); prima del consenso non si chiede comunque nessun annuncio.
- Su iPhone la finestra di benvenuto era attraversata da due righe dorate: era l’anello di messa a fuoco sul testo, che non è un comando. Tolto lì, resta su pulsanti e collegamenti.
- Un testo italiano rimasto nell’inglese della pagina Referendum («non c’è quorum» accanto al sondaggio), trovato dall’audit delle lingue: tradotto in tutte e quattro.

## 10. Che cosa resta aperto davvero

1. Production è ferma al 7/12/2026: codice, interruttori, orari e migrazioni vanno portati lì dal titolare.
2. Nove requisiti legali.
3. Prodotti da creare e verificatore Google da ripubblicare.
4. Nessuna prova su telefoni fisici e nessun acquisto di prova negli store per questa versione.
5. ID del Pass Premium da confermare.
