# Consegna ZIP59 — Master Release Completion (25/12/2026)

Confronto con ZIP58 (commit `e2220a64`, timbro `20261224-11`). Il testo della richiesta ha 17 parti; qui ci sono i 19 punti chiesti per la consegna, nell'ordine.

**PASS** vuol dire provato in Chrome e con un servizio locale. **PASS simulato**: store, telefono o fornitore finto. **BLOCKED**: serve qualcosa che non ho. Un TIMEOUT o una prova saltata non è mai contata come PASS.

## 1. Stato di partenza

| Area | Com'era in ZIP58 |
|---|---|
| Multiplayer | Un motore a parte (`duel/`): 56 attività contro le 100 della carriera, 10 pagine della carriera assenti |
| Scenari alternativi | Stesse regole di fondo con nomi diversi; regioni e volti della Repubblica |
| Partito | Organizzazione senza numeri, tessera fissa, nessun incarico da affidare, promesse senza un percorso visibile |
| Campagna e trattative | Attività singole senza calendario; trattative con un solo passaggio |
| Social | Una pagina di informazione, senza un profilo da gestire |
| Negozio | Nessun pacchetto unico, otto reazioni in tutto |
| Territorio | Solo indicatori simulati, senza popolazione, nascite, redditi e imprese |
| Lingue | Francese, spagnolo e russo fra il 96% e il 100% dei testi mostrati |

## 2. Lacune trovate in ZIP58

- 44 attività su 100 e 10 pagine non esistevano nel Multiplayer.
- Un'attività del Quirinale non poteva essere svolta da **nessuno**, nemmeno nella carriera: il requisito era impossibile.
- Le relazioni personali di chi le trascurava crollavano a «Distante» troppo in fretta.
- Alcune frasi tradotte in modo troppo generico ne rovinavano altre.
- Una Carriera Multiplayer avrebbe potuto mostrare un interstitial alla chiusura della settimana. Ora è impossibile.
- Lo script che misurava le scene usava due impostazioni inesistenti: i numeri «movimento ridotto» di prima non valevano. Sono stati rifatti.
- Il controllo dello schema del database non vedeva le tabelle nuove.
- Dopo trent'anni una carriera da deputato superava di poco il limite di 4 MB del salvataggio. I dati di lavoro dei governi e dei mandati chiusi sono stati alleggeriti, senza toccare cronologie e grafici.
- Nel Multiplayer il pulsante premuto non risultava subito «al lavoro»: corretto.
- Nella pagina Campagna la sala operativa separava le risorse dalle attività; a 320 px alcune regioni avevano il nome tagliato: corretti.

## 3. Carriera: pagine e funzioni completate

| Parte | Che cosa si può fare ora |
|---|---|
| Organizzazione | Iscritti, comitati, tesoreria e coesione con andamento; tessera personalizzabile con costo ed effetto sulle nuove iscrizioni |
| Segreteria operativa | Riunioni e incarichi con responsabile, scadenza, probabilità ed esito |
| Promesse e programma | Dalla proposta alla promessa, al disegno di legge, al voto, all'attuazione: ogni passaggio si apre e si verifica |
| Campagna | Sala operativa: calendario fino al voto, obiettivi, bilancio impegnato, giudizio su ogni attività |
| Trattative | Fasi, richieste, concessioni, controproposte, garanzie, scadenze, rottura e storico |
| Social | Tre reti con regole diverse, profilo, commenti, tendenze, comunità; effetti con un tetto settimanale |
| Condivisione | Immagini pronte per post, storia e messaggi. Nessuna pubblicazione automatica, nessun dato privato |
| Territorio | Carta di regione, provincia, comune e Paese con 25 voci: ognuna dice se è dato reale (con fonte e anno), stima, simulazione o non disponibile |
| Vita personale | Relazioni riequilibrate: calano piano e si recuperano |

## 4. Multiplayer: che cosa c'è ora

Ogni giocatore ha una **carriera intera**, calcolata sul server con lo stesso motore della carriera singola. Il telefono manda solo comandi; il server li ripete e decide.

- Tre giochi: Carriera, Partito contro partito, Corsa a Palazzo Chigi.
- Sei scenari: Repubblica, Monarchia costituzionale, Monarchia assoluta, Dittatura, Regime autoritario, Crisi di regime.
- Con i propri tempi (26, 52, 104 o 260 settimane) oppure Live (8, 12 o 20 settimane con un tempo per ciascuna).
- 1 contro 1, **2 contro 2**, 3 contro 3, con ruoli di squadra e chat riservata alla squadra.
- **Spettatori** nelle partite pubbliche, senza comandi e senza dati privati.
- **Club** e coppe a squadre da quattro o otto club.
- Accordi con controproposte, critiche pubbliche, dibattito a risposte coperte, pause annunciate, sostituto per chi manca.
- Classifiche separate per gioco, scenario, formato e numero di giocatori: regole diverse non si mescolano mai.
- I duelli rapidi di prima restano, con le partite già cominciate e concluse: `docs/multiplayer-duelli-rapidi.md`.

## 5. Equivalenza funzionale e grafica

La matrice completa è `docs/multiplayer-equivalence.md`, generata dal codice.

| Misura | Risultato |
|---|---|
| Attività della carriera eseguite davvero in una partita | **100 su 100** (erano 56) |
| Pagine aperte in una partita | **32** (31 della carriera più «La sfida») |
| Pagine confrontate con la carriera sullo stesso stato | **31 su 31 uguali**: componenti, caratteri, sfondo, volti, disegni, cifre, azioni, azioni chiuse, movimento |
| Partenze e scenari confrontati allo stesso modo | **315 su 315 uguali** in 9 combinazioni: comunale, deputato, senatore ed europeo nella Repubblica; regionale nella Dittatura; senatore nella Monarchia costituzionale; regionale nel Regime autoritario; provinciale nella Monarchia assoluta; comunale nella Crisi di regime |

Differenze volute: annunci, video premiati, acquisti, caricamento di file e Test Lab sono spenti in partita; la difficoltà è uguale per tutti.

## 6. Funzioni nuove

Carriera sul server, squadre, spettatori, club e coppe, pause, sostituti, tessera, segreteria, catena delle promesse, sala operativa, trattative a fasi, tre social, immagini da condividere, carta del territorio, regole e regioni proprie dei regimi (cassa reale, culto del Capo, facciata democratica, coesione della giunta, tenuta costituzionale), congiura a tappe, reazioni e chat da ogni pagina della partita, Pacchetto Completo e Pacchetto Reazioni, notifiche della Carriera Multiplayer in cinque lingue.

## 7. Disegni e animazioni

- Medaglie ridisegnate: metallo, rilievo, nastri, smalti e gradi riconoscibili anche piccoli. ID, requisiti e premi invariati.
- Avatar: proporzioni, spalle e accessori corretti; un solo disegno per carriera e Multiplayer; volti dei regimi.
- Quindici reazioni animate nuove.
- Coriandoli che scendono in congressi vinti, elezioni, cariche, vittorie Multiplayer e traguardi. Mai dopo una sconfitta; niente movimento se è ridotto.
- Casse che si aprono toccandole.
- Sfondo marrone solo in Negozio, Profilo e premi e nelle pagine aperte dalla Home iniziale. Home iniziale e gioco hanno i colori di prima.
- **Home iniziale: layout di prima.** La versione compatta non è piaciuta ed è stata tolta. Ordine, gruppi, misure e colori sono di nuovo quelli di ZIP58 (`e2220a64`). Differenze rimaste: niente grande cerchio, niente riquadro grigio dietro ai gruppi, e il riquadro «Salvata in questo browser» compare solo se c'è un problema (conflitto, errore, carriera di un altro account). La Home dentro la partita non era stata cambiata: stessa struttura e stessa altezza.

### Fluidità delle scene

Chrome su Mac, schermo da telefono 390×844. Ogni riga vale per comizio, intervista e incontro con i cittadini.

| Misura | Movimento completo | Con processore 4 volte più lento | Movimento ridotto o spento |
|---|---|---|---|
| Fotogrammi al secondo | 60 | 60 | 60 |
| Fotogramma mediano | 16,7 ms | 16,7 ms | 16,7 ms |
| Fotogrammi oltre 50 ms | 0 | 0 | 0 |
| Tempo d'ingresso | 17–19 ms | 39–48 ms | 17–58 ms |
| Animazioni in ciclo | 7, 8 e 38 | uguali | 0 |

Dopo dieci aperture la memoria sale di 3–4 MB e gli elementi della pagina restano gli stessi. Interrotta e riaperta, ogni scena riparte. Nessuna animazione è stata tolta. **Su un telefono vero: BLOCKED.**

## 8. Blender

**Non usato.** Medaglie, reazioni, coriandoli e casse sono disegni vettoriali: pesano pochi KB, restano nitidi a ogni misura e si animano nel gioco. Immagini tridimensionali avrebbero aggiunto peso all'avvio. Non esiste quindi una cartella `art-source/blender/`.

## 9. Negozio, pacchetti, reazioni

- **Pacchetto Completo**: Pacchetto Avatar più Archivio Plus. Chi possiede già una parte non può comprarlo e viene mandato al prodotto che manca.
- **Pacchetto Reazioni**: quindici reazioni; il server controlla il diritto a ogni invio.
- Un solo catalogo per gioco, server e verificatore Google.
- Vendita delle casse spenta: `CHEST_SALE_AUTHORIZED=false`, `CHEST_SALES_ENABLED` disattivato, acquisti simulati solo su TEST.

## 10. Prezzi proposti e prodotti da creare

Tabella completa: `docs/negozio-catalogo-prezzi.md`. Da creare nelle due Console: `politicando_complete_bundle` (proposto 3,99 €) e `politicando_reactions_pack`. Per le reazioni la richiesta dà **due prezzi**, 1,49 € e 2,99 €: va scelto. Nessun prezzo è scritto nel gioco, nessun prodotto è stato creato o modificato.

## 11. Pass e stagione

15 premi Free e 30 Premium invariati, stagione di 31 giorni, due video al giorno al massimo per gli XP. Provati livello per livello: ogni premio si riscuote una volta sola.

**Da confermare: le date.** La richiesta dice a parole «27 dicembre 2026 – 27 gennaio 2027 alle 23:59, ora di Roma», ma gli orari UTC che riporta (`2026-12-26T22:59Z` – `2027-01-26T22:59Z`) corrispondono al **26 dicembre – 26 gennaio, 23:59 di Roma**. Il gioco segue gli orari UTC, già attivi da ZIP58.

## 12. Database

Una migrazione, `0029_multiplayer_career.sql`: 34 istruzioni che aggiungono tabelle e indici, nessuna che tocca quelle esistenti. Si può ripetere. Per tornare indietro basta ripubblicare la versione precedente: `docs/d1-migrazioni.md`.

## 13. Prove eseguite

| Prova | Esito |
|---|---|
| Regressione completa: 578 suite del repository | **PASS**: 558 al primo giro; le altre 20 corrette o ripetute, tutte verdi |
| Otto carriere, quattro da **30 anni**, con esportazione e importazione a ogni tappa | **PASS**, con trattative, social, incarichi, tessere e campagne usati davvero; esito numero per numero uguale prima e dopo l'alleggerimento dei salvataggi |
| Calendario elettorale su quattordici anni, tre livelli | **PASS** |
| Coerenza fra sondaggi ed elezioni, quattro tipi di voto da 100 partite | **PASS** |
| Equivalenza fra carriera e Multiplayer | **PASS**, 100 attività e 315 confronti di pagina |
| Interfaccia Multiplayer (duelli, amici, carriera, richieste lente) | **PASS**, 236 + 423 + 65 + 102 + 16 controlli |
| Impaginazione: 12 misure di `check-responsive`, 19 di telefoni, tablet e computer in verticale e orizzontale, 9 larghezze da 320 a 1920 | **PASS** |
| Home e Negozio a 320 px in cinque lingue | **PASS** dopo le ultime correzioni |
| Inglese: 31.070 testi dei cruscotti, cambio lingua dal vivo, audit indipendente | **PASS** |
| Avvio | **PASS**: 183 moduli, 5,64 MiB, 1.428 KiB compressi |
| Fluidità delle scene | **PASS** su Chrome per Mac |
| Compilazione Kotlin contro la libreria InMobi vera (una parte di `check-inmobi-native`) | **SKIPPED**: Gradle non trovato |
| Sito pubblicato (`check-published-site`) | **SKIPPED**: TEST è protetto da password |

Da sapere: `check-career` gioca una carriera casuale e chiede che entro circa 200 settimane passi una legge di bilancio. Su sei esecuzioni una non l'ha vista passare, le altre cinque sì: è il caso, non un errore, ma la prova può tornare rossa.

Le prove aggiornate perché obsolete (e non il gioco) sono: gesti dei personaggi (la mano è ridisegnata), attività del Quirinale (una ora si può fare davvero), nomi ufficiali dei gruppi e cognomi, documento finto di cinque prove senza browser.

## 14. Prove vere ancora da fare

Tutte **BLOCKED**, con la procedura passo per passo in `docs/qa/collaudo-titolare.md`: due telefoni e due reti; fluidità su un telefono medio; notifiche Firebase e Apple; acquisti, ripristino e rimborso; annunci Appodeal; `/admin` e account di prova su TEST; build firmate; traduttore DeepL con testi veri.

## 15. Problemi che restano

| Problema | Peso |
|---|---|
| Nessuna prova del Multiplayer su due telefoni | **Blocca il lancio** del Multiplayer |
| Tempo di calcolo sul server vero non misurato: in locale una settimana di carriera richiede 70–120 ms | **Da verificare** su TEST prima del lancio |
| Pass Premium non ancora vendibile: mancano prodotto, prezzo e, su iPhone, il tipo «senza rinnovo» | Blocca solo la vendita |
| Dati del territorio: alcune voci esistono solo per area o per l'Italia; i valori dei comuni sono stime dichiarate | Limite delle fonti |
| Francese, spagnolo e russo non riletti da madrelingua | Consigliato |
| Il modello elettorale della Corsa e dei duelli è semplificato | Dichiarato nel gioco |
| In inglese, dopo circa cinque anni, un elenco di coalizione molto lungo può mostrare in italiano il nome accorciato di un partito inventato | Minimo |

## 16. Che cosa serve dal titolare

1. **Prima di unire in `main`**: registrare `PLAY_VERIFIER_URL`, `RTDN_AUDIENCE`, `RTDN_SERVICE_ACCOUNT` e `GOOGLE_PLAY_PACKAGE`, e correggere il comando delle build dei rami (`docs/qa/build-cloudflare.md`).
2. Date della Stagione 1 (punto 11) e delle stagioni successive. L'abbonamento dice «Ogni due mesi», la stagione dura 31 giorni.
3. Prezzi, a partire da quello delle reazioni; prodotti nelle Console; prodotto del Pass Premium.
4. Vendita delle casse: decisione e verifica legale.
5. `ADMIN_SETUP_CODE` su TEST e registrazione dei due account di prova.
6. Punti legali aperti: indirizzo del titolare, accordo sui dati con Cloudflare, minori, diritti sugli asset, fornitore delle e-mail, dichiarazione DSA, classificazione per età, rappresentanza, informative pubblicitarie (`docs/legale-lista-titolare.md`). Nessun dato è stato inventato.
7. Chiavi per notifiche e firme.
8. Orario dei lavori periodici su Production.

## 17. Ramo, commit e versione

Ramo `feature/inmobi-integrazione`, PR n. 8 aperta e **non unita**. Versione del gioco `20261225-3`. Il commit pubblicato è indicato al punto 18.

## 18. Stato di TEST

Pubblicato il 25/12/2026 alle 02:26 (ora di Roma) dal commit `f86cf694`.

| Voce | Valore |
|---|---|
| Worker | `politicando-test`, versione `e53a5ee1-62c0-4c76-9586-8d2a80a069b0` |
| Indirizzo | https://politicando-test.bianchimatteo657.workers.dev (con password: dall'esterno risponde 401) |
| Copia del database prima | `politicando-accounts-test-20261225-prima-zip59.sql`, fuori dal repository |
| Migrazione | `0029` provata due volte sulla copia, poi applicata con `d1-reconcile.mjs`: 34 istruzioni, registro e schema coincidono |
| Dati | 17 tabelle nuove vuote; tutte le altre con lo stesso numero di righe |
| Lavoro ogni 15 minuti | Eseguito alle 02:30, esito `ok`, 19 ms di calcolo |
| Tornare indietro | Ripubblicare la versione `c1c2e206-e9b8-4c1f-a0e3-39ca51cd1131` di ZIP58: le tabelle nuove non le danno fastidio |

Due vecchie versioni di prova del Worker (`e8045f6f`, `c9c0b096`) esistono ma non sono mai state attivate. Le pagine dentro il sito protetto non le ho aperte: la password è del titolare.

## 19. Production

Invariata: `palazzo-2026-site` è alla versione `393bff42-ef48-46f4-9b7d-da75aa9cae0a` del 7/12/2026, prima e dopo questa pubblicazione. Nessun segreto, database, prezzo o configurazione di Production è stato toccato. La vendita delle casse resta spenta.
