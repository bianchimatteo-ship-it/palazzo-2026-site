# Collaudo del titolare: procedure esatte (aggiornate a REV5, 26/12/2026)

Qui c'è solo ciò che non si può provare da questo computer: servono telefoni, password, account degli store o chiavi. Finché non è stato fatto, ogni voce resta **BLOCKED**. Le prove automatiche sullo stesso argomento non la sostituiscono.

Il sito di prova è `https://politicando-test.bianchimatteo657.workers.dev`. Non usare mai Production per queste prove.

## 1. Account di prova «tutto aperto» e «niente»

1. Dal gioco sul sito di prova: menu iniziale → Account → **Crea un account** con nome utente esatto `qa.all.rewards`. Poi un secondo account: `qa.normale`. Le password le scegli tu.
2. Con `qa.all.rewards`: **Profilo e premi** → riquadro «Account di prova · tutti i premi» → pulsante di attivazione. Il server apre 30 livelli, casse, quindici reazioni, oggetti, premi del primo posto e le due modalità.
3. Controlla: la scritta «Diritto temporaneo di prova» resta visibile; l'account non compare nelle classifiche; nel Negozio nessun oggetto risulta comprato.
4. Lo stesso pulsante toglie tutto, compresi premi riscossi e casse aperte: serve per ripetere la prova.
5. Con `qa.normale`: Pass Premium, modalità, reazioni del pacchetto e guardaroba devono essere chiusi.

Dove si decide: variabili `QA_FIXTURE_ENABLED`, `QA_ALL_REWARDS_ACCOUNTS`, `QA_NO_ENTITLEMENTS_ACCOUNTS` del Worker di TEST. In Production non esistono, e il codice rifiuta comunque un indirizzo che non contenga «test».

## 2. Area riservata `/admin` su TEST

Da fare una volta sola, dalla cartella del progetto:

```bash
npx wrangler@4 secret put ADMIN_SETUP_CODE -c wrangler.test.local.jsonc
```

Scrivi un codice lungo scelto da te. Poi apri `/admin` sul sito di prova, inserisci la password del sito, scegli il PIN e scrivi il codice. I passi successivi e i controlli sono in [area-amministrativa.md](../area-amministrativa.md).

## 3. Multiplayer su due telefoni

Servono due telefoni (meglio un Android e un iPhone), due reti diverse (uno in Wi-Fi, uno con i dati), due account normali. Si usa il browser del telefono: la build Android di prova non raggiunge il Multiplayer, che resta dietro la password del sito.

| # | Che cosa fare | Che cosa deve succedere |
|---|---|---|
| 1 | Telefono A: Multiplayer → Carriera → 1 contro 1, 26 settimane, partita privata | Compare un codice |
| 2 | Telefono B: Multiplayer → entra con il codice, crea il personaggio | La partita comincia su entrambi entro pochi secondi |
| 3 | A svolge tre attività e chiude la settimana | A passa alla settimana 2; B resta alla 1 |
| 4 | B guarda «La sfida» | Vede incarichi e risultati pubblici di A, mai le sue scelte |
| 5 | A propone un accordo; B risponde con altre condizioni; A accetta | L'effetto entra alla chiusura della settimana di ciascuno |
| 6 | A propone un dibattito, entrambi rispondono | La risposta dell'altro resta coperta fino alla fine della fase |
| 7 | B manda una reazione | Compare ad A sotto la barra, su qualunque pagina |
| 8 | A mette il telefono in modalità aereo, tocca un'attività, torna in rete | Nessuna attività doppia, nessuna persa |
| 9 | A chiude il browser, lo riapre dal computer con lo stesso account | Stessa carriera, stessa settimana |
| 10 | Partita **Live** da 8 settimane | L'orologio segna lo stesso tempo sui due telefoni (scarto massimo 2 secondi) |
| 11 | In Live, B blocca lo schermo per due minuti | Allo scadere la settimana si chiude lo stesso; B rientra e trova la nuova |
| 12 | A chiede la pausa Live | Due minuti per tutti, una volta sola |
| 13 | B si ritira | A vince; il motivo è scritto; la classifica si muove una volta |
| 14 | Un terzo account guarda una partita pubblica | Vede la partita, non ha comandi |

Poi due prove con quattro account: una partita **2 contro 2** (chat visibile solo alla squadra) e una sfida fra **due club** nella stessa coppa.

Da annotare per ogni passo: modello del telefono, sistema, browser, ora, esito, e una schermata se qualcosa non va.

### Due account sul sito di TEST (ZIP61)

1. Due computer, o due browser diversi (non due schede): entra nel sito con la password e accedi con due account.
2. Account A: Multiplayer → «Partito contro partito» → «Crea una partita» → 26 settimane → «Chi vuole le stesse regole».
3. Account B: stessa pagina. Entro sei secondi compare la ricerca di A: «Unisciti», crea il personaggio, conferma.
4. A entra da solo nella partita. Su tutti e due: stessa data, stessi fondi, stesse statistiche, stesso sondaggio.
5. B chiude la settimana due volte senza aspettare A. A gioca poi le sue due settimane: B non deve perdere nulla.
6. Ripeti con «Corsa a Palazzo Chigi», «In diretta», 8 settimane. Chiudi il browser di B durante una settimana: allo scadere deve chiudersi da sola, e B deve ritrovare il punto quando torna.
7. In `/admin`, «Lavori periodici»: tutti «completato», nessun errore nuovo.

Se un passo non riesce, annota l'ora: nei registri del server si ritrova.

### Club e premi (REV4)

1. Account A: Multiplayer → Club → «Crea il club», aperto a tutti. Account B: «Unisciti a un club», cerca il nome, entra.
2. A gioca una sfida classificata per il club contro un altro club: servono altri due account.
3. Nella pagina del club ogni membro legge se è in regola per i premi e che cosa manca.
4. B esce dal club e prova a entrare in un altro: deve leggere quante ore mancano.
5. I premi si assegnano da soli alla fine della stagione, il 27/01/2027 alle 23:59. Non c'è un pulsante per anticiparli.

### Club: richieste e obiettivo della settimana (REV5)

1. Account A: crea un club «Su richiesta». Account B: lo cerca e tocca «Chiedi di entrare».
2. A trova la richiesta nella pagina del club e la accetta. B ricarica: è membro.
3. A e B finiscono una partita Multiplayer ciascuno: la barra dell'obiettivo sale per tutti e due.
4. Alla tappa raggiunta ognuno di chi ha giocato trova il premio nel Deposito, una volta sola. Chi non ha giocato non riceve nulla.

### Casse (REV5)

1. Negozio → Casse → «Prova l'acquisto» (solo sul sito di prova, nessun pagamento).
2. Compaiono le probabilità; conferma. La cassa si apre da sola.
3. Ripeti, ma chiudi il browser appena confermato: al ritorno la cassa è nel Deposito premi, con gli stessi premi.

### Pagine e cache (REV5)

1. Su un telefono che ha già aperto il gioco prima del 26/12/2026: apri il sito di prova e passa da Panoramica a Partito, Sondaggi, Multiplayer, Negozio.
2. Non si deve vedere né uno scheletro grigio né la grafica vecchia. Se succede: nome della pagina, ora e un video dello schermo.

### Finestra di ringraziamento e giri extra (REV4)

1. Accedi con un account: la finestra compare una volta sola. «Riscatta i 2 giri extra».
2. Nella Ruota ci sono il giro gratuito e i due extra. Ricarica la pagina: la finestra non torna, i giri restano quelli.
3. Dopo mezzanotte i giri non usati non ci sono più.

## 4. Fluidità su un telefono medio

1. Telefono Android di fascia media (4–6 GB di memoria, due o tre anni).
2. Opzioni sviluppatore → «Profilo rendering GPU» → «Sullo schermo come barre».
3. Apri nell'ordine: Panoramica, Territori, un comizio, un'intervista, la Notte elettorale, l'apertura di una cassa.
4. Le barre devono stare quasi sempre sotto la linea verde (16 ms). Annotare la pagina in cui la superano per più di un secondo.

## 5. Notifiche vere

Segreti, file e passi sono in [push-notifications.md](../push-notifications.md). In breve: progetto Firebase con `google-services.json`, chiave APNs, capability in Xcode, `PUSH_ENABLED=1` su TEST. Prova minima per ciascun sistema: sfida ricevuta, nuova settimana, scadenza vicina, risultato; con l'app aperta, in secondo piano e chiusa; il tocco deve aprire proprio quella partita.

## 6. Acquisti

1. Creare i prodotti nelle Console seguendo [negozio-catalogo-prezzi.md](../negozio-catalogo-prezzi.md).
2. Pubblicare di nuovo il verificatore Google con `billing-verifier/products.json` aggiornato.
3. Build di prova: [build-android-test.md](../build-android-test.md). Per iPhone: TestFlight con un account Sandbox.
4. Per ogni prodotto: acquisto, annullamento, pagamento in sospeso, ripristino su un altro telefono, rimborso dalla Console.
5. Pacchetto Completo: chi ha già il Guardaroba non deve poterlo comprare; dopo un rimborso restano solo i diritti coperti da altri acquisti.

## 7. Pubblicità

Con la build di prova e un dispositivo registrato come «test device» in Appodeal: banner, MREC, interstitial, video premiato, modulo di consenso. Verificare che in una partita Multiplayer non compaia **nessun** annuncio e che con Ad-Free spariscano anche gli MREC. Impression, fill e ricavi si leggono solo dalla Dashboard Appodeal.

## 8. Build firmate

Non ne è stata generata nessuna. Quando sei pronto:

- **Android**: alzare `versionCode` sopra l'ultimo caricato su Google Play, poi `./gradlew bundleRelease` con la tua chiave.
- **iOS**: Xcode → Archive con il tuo Team. La copia del gioco per iPhone si aggiorna con `npm run cap:sync:ios`, non con `npx cap sync ios`: solo il primo lascia l'identificativo giusto.
