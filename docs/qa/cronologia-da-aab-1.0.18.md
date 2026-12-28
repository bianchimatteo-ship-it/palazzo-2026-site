# Che cosa è cambiato dall’AAB Android 1.0.18

Punto di partenza: commit `dec46506`. Punto di arrivo: `fa247c56` sul ramo `feature/inmobi-integrazione`. 224 commit. Il documento si rigenera con `node scripts/cronologia.mjs`; l’elenco completo riga per riga resta in Git (`git log dec46506..fa247c56`).

## Dove si trova ogni cosa

| Dove | Che cosa contiene |
| --- | --- |
| Repository (ramo di lavoro) | tutto ciò che è descritto qui |
| Sito TEST (`politicando-test`) | le consegne del ramo, l’ultima del 28/12/2026: vedi il rapporto REV9 |
| Production (sito e Worker) | la versione del 7/12/2026 (`393bff42-ef48-46f4-9b7d-da75aa9cae0a`): **nulla di quanto segue** |
| AAB Android distribuibile | 1.0.18 (20), creato dal commit `dec46506`: **nulla di quanto segue** |
| IPA iOS | 1.0.6 (8), codice del commit `85fca0c0` (07/12): le modifiche successive non ci sono |

## L’AAB di partenza

| Prova | Valore |
| --- | --- |
| File | `android/app/build/outputs/bundle/release/politicando-1.0.18-20-PRODUCTION.aab`, 21.041.099 byte, creato il 7/12/2026 alle 12:18 |
| Impronta SHA-256 | `7e8614cb37cade715d2204d8281c6d31e72db61876fe8debbe772fe3c3c5705f` |
| Versione dentro il pacchetto | `versionName 1.0.18` letto dal manifesto dell’AAB; `versionCode 20` nel nome del file e in `build.gradle` |
| Contenuto web | i file del gioco nell’AAB sono uguali byte per byte alla cartella `www/` del commit `dec46506`; in più solo `cordova.js` e `cordova_plugins.js`, aggiunti da Capacitor |
| Timbro del gioco | `20261207-2`, 384 file |

Non si può stabilire da qui: se la 1.0.18 (20) sia stata distribuita e a chi (serve la Play Console, dove va letto anche il `versionCode` più alto caricato); se la iOS 1.0.6 (8) sia stata inviata o approvata (serve App Store Connect). Il repository non ha tag di versione.

## Quanto è cambiato

| Parte | Differenza |
| --- | --- |
| Gioco (`src/`) | 534 file, 72915 righe aggiunte, 3901 tolte |
| Worker | 37 file, 7124 righe aggiunte, 79 tolte |
| Motore dei duelli (`duel/`) | 10 file, 4960 righe aggiunte |
| Prove (`scripts/`) | 693 file, 96943 righe aggiunte, 585 tolte |
| Android | 13 file, 105 righe aggiunte, 1 tolte |
| iOS | 7 file, 57 righe aggiunte, 15 tolte |
| Plugin nativi | 9 file, 360 righe aggiunte, 42 tolte |
| Sorgenti Blender (`art/`) | 67 file, 1721 righe aggiunte |
| Database | 25 migrazioni nuove, solo additive |

Migrazioni: `0013_multiplayer.sql`, `0014_reward_ad_extra.sql`, `0015_multiplayer_friends.sql`, `0016_push_notifications.sql`, `0017_multiplayer_social.sql`, `0018_multiplayer_tracks.sql`, `0019_session_renewals.sql`, `0020_reward_center_pass.sql`, `0021_pass_save_events.sql`, `0022_multiplayer_searches.sql`, `0023_chests_chat.sql`, `0024_season_one.sql`, `0025_season_history.sql`, `0026_party_logos.sql`, `0027_promo_daily.sql`, `0028_season_one_dates.sql`, `0029_multiplayer_career.sql`, `0030_season_one_final_dates.sql`, `0031_wheel_and_bundle.sql`, `0032_multiplayer_turns.sql`, `0033_recovery_and_jobs.sql`, `0034_campaigns.sql`, `0035_club_seasons.sql`, `0036_chest_quotes.sql`, `0037_club_life.sql`.

## Lavoro non ancora committato

Billing del Pass e delle due modalità, trasformazione del gioco in monarchia e crisi di regime, bundle nel Negozio, correzioni REV9: è nel ramo di lavoro, senza commit né deploy, quindi non entra nei conteggi qui sopra.

## Funzioni eliminate o sostituite

- Il vecchio duello separato: il Multiplayer ha due sole modalità, con le pagine della carriera; le partite già iniziate si finiscono con le loro regole.
- Riquadro «In breve» e grande cerchio nelle pagine; fotografie di sfondo di Home, Account e Salvataggi.
- Premio per il profilo Instagram, spento per le regole di Meta; premio TikTok ancora spento.
- Oggetti «Palazzo» della Cassa Presidenziale: non si trovano più, chi li ha li tiene.

## Area per area

### 1. Motore di gioco e modalità

- **Introdotto:** Famiglie Classica e Alternativa (monarchie, regimi, crisi, rivoluzione), motore dei regimi, Director Mode e Test Lab; livello civico e Cruscotto delle conseguenze; percorso da indipendente; incarichi, staff e persone con memoria.
- **Migliorato:** Finanze, Organizzazione, Segreteria, Persone e liste, Territori, Diplomazia e Vita personale ridisegnate e ampliate; attività con rischi, costi e limiti settimanali; carriere di trent’anni più leggere.
- **Risolto:** Valori bloccati al massimo, incarichi che restavano dopo l’uscita dal partito, attività del Quirinale che nessuno poteva svolgere, Quirinale presente sotto la Corona, partita in corso che spariva.
- **Stato:** Completo nel repository e coperto dalle prove automatiche in locale. In più, non committato: da una carriera classica si arriva giocando alla monarchia (assoluta o costituzionale, con editti e successione) e alla crisi di regime con una congiura propria fino al colpo di Stato.
- **Tappe:** `c33b39ef` (09/12), `1f398caa` (10/12), `22510898` (22/12), `aa3cff85` (24/12), `b76c7c97` (24/12), `971e81bd` (25/12). Commit che toccano l’area: 145.

### 2. Elezioni, Parlamento e Governo

- **Introdotto:** Primarie giocabili, congressi, coalizioni per tipo di voto con controproposte, iter delle leggi (commissione, emendamenti, Aula, attuazione), promesse che diventano programma e leggi, registro dei mandati, sondaggi per tipo di elezione, sala operativa della campagna.
- **Migliorato:** Calendario reale di voti e mandati, quadro nazionale con la provenienza dei dati, mappa d’Italia nella nuova partita, «Avanza fino alle candidature» con lo stile dei pulsanti principali.
- **Risolto:** Seggi chiusi prima del voto, mandati che non finivano, percentuali arrotondate nei sondaggi, scadenze delle candidature.
- **Stato:** Completo nel repository; verificato in locale.
- **Tappe:** `6da5024c` (19/12), `070f5025` (19/12), `d19009d2` (22/12), `c4a57970` (22/12), `3df13536` (22/12), `c9be32d9` (24/12). Commit che toccano l’area: 78.

### 3. Multiplayer, duelli, Social e Club

- **Introdotto:** Multiplayer (non esisteva nella 1.0.18): duelli rapidi e Carriera Multiplayer con il motore della carriera sul server, asincrono e Live, contro persone o IA, 1 contro 1 e 2 contro 2, amici, chat, reazioni, spettatori, pause, tornei, classifiche, club e coppe; Politigram e Facepolis.
- **Migliorato:** Due sole modalità con le pagine della carriera, lobby con ricerche vere, durata illimitata con legislature, turni di 7 giorni, avvio e fine partita in una sola scrittura, barra più distanziata (REV8).
- **Risolto:** Ricerca che non trovava avversari, settimane senza scrittura, partenza Live diversa per i giocatori, partite non valide in classifica (registro unico delle partite valide).
- **Stato:** Completo nel repository, attivo sul sito di prova; spento sul sito pubblico. Mai collaudato con molte persone e dispositivi reali.
- **Tappe:** `d20c2789` (15/12), `f3c8f7fb` (18/12), `39939dc3` (22/12), `ce6762cc` (24/12), `e886525f` (24/12), `5f7988a4` (25/12). Commit che toccano l’area: 92.

### 4. Politicando Pass, XP e stagioni

- **Introdotto:** Pass di 30 livelli con percorso gratuito e Premium, missioni giornaliere e settimanali, bonus oltre il 30, storico delle stagioni e delle classifiche.
- **Migliorato:** Percorso sotto il titolo della stagione, barra argento o oro riempita di verde, bianco e rosso in tre terzi uguali, più spazio fra numeri e premi (REV8, controllato di nuovo in REV9).
- **Risolto:** Stesso salvataggio contato più volte (migrazione 0021); date della stagione spostate fino a quelle attuali: dal 28/12/2026 alle 23:59 al 27/01/2027 alle 23:59, ora di Roma (30 giorni).
- **Stato:** Non committato: stagione di 31 giorni (fino al 28/01/2027), stagioni successive, prodotto `politicando_pass_premium` nel catalogo (vendita spenta, da creare nelle Console).
- **Tappe:** `e1184d45` (22/12), `843cc19c` (22/12), `9d257165` (22/12), `d09deb16` (24/12), `d0fd733d` (27/12). Commit che toccano l’area: 71.

### 5. Ricompense, deposito, casse e Ruota

- **Introdotto:** Premio del giorno e sette giorni, deposito premi sul server, tre casse con probabilità dichiarate, Ruota della Fortuna, premi ai primi dieci della stagione e ai club, Trofeo della Prima Repubblica.
- **Migliorato:** Apertura delle casse rifatta, niente doppioni, premio del giorno da riscattare con raddoppio facoltativo con video, deposito in cinque stati.
- **Risolto:** Casse mostrate prima dell’apertura, gettoni della Ruota non legati alla richiesta, accrediti doppi.
- **Stato:** Completo nel repository; estrazioni decise dal server. La vendita delle casse a pagamento è spenta.
- **Tappe:** `037d2539` (22/12), `07a09230` (23/12), `97f0418f` (24/12), `9b314dde` (24/12), `0585801e` (27/12). Commit che toccano l’area: 80.

### 6. Negozio, acquisti e pagamenti

- **Introdotto:** Negozio con prova dell’avatar, «Compra tutto», Pacchetto Completo (`politicando_complete_bundle`), Reazioni (`politicando_reactions_pack`), Ruota Premium (`politicando_wheel_day`), `politicando_mega_bundle`, tre casse, promozione del giorno.
- **Migliorato:** Ogni acquisto si accredita a una sola carriera e una volta sola; rimborso, revoca e ripristino su tutti i diritti; verificatore Google (nel repository, non distribuito). I prezzi non sono mai nel codice.
- **Risolto:** Probabilità che si potevano aggirare o si ripetevano: ora un solo pannello prima di ogni pagamento con premi casuali.
- **Stato:** Vendite nuove spente. Acquisti mai provati con un pagamento reale. Prodotti da creare nelle Console: vedi [catalogo e prezzi](../negozio-catalogo-prezzi.md). Non committato: Pass, due modalità e bundle «Consigliato» in catalogo, Worker e verificatore.
- **Tappe:** `0e6a6842` (22/12), `6053e2f9` (25/12), `f26b7c22` (25/12), `de5c94c3` (25/12). Commit che toccano l’area: 84.

### 7. Pubblicità e consenso

- **Introdotto:** Appodeal su Android e iOS: banner, MREC, interstitial e video premiati; consenso richiesto dopo l’apertura.
- **Migliorato:** Caricamento anticipato, banner e MREC mai insieme, nessun annuncio automatico durante partite, scene, casse e Carriera Multiplayer; Ad-Free spegne tutti i formati automatici, i video volontari restano.
- **Risolto:** Annunci su due pagine vicine, premio senza video completato, richiesta del consenso sopra l’animazione di apertura.
- **Stato:** Verificato solo con un plugin finto. Annunci e consenso reali da provare su telefono. InMobi resta nel codice ma non è il fornitore attivo.
- **Tappe:** `5b752bd1` (20/12), `5bad090f` (23/12), `6afd9d97` (27/12). Commit che toccano l’area: 66.

### 8. Account, profili e salvataggi

- **Introdotto:** Sessione nel deposito sicuro del telefono (Keychain, Keystore) con rotazione e revoca, copie online con nome e nota, cronologia di recupero, profilo pubblico separato dal nome di accesso, pagina di cancellazione.
- **Migliorato:** Collegamento dell’account veritiero con archivio pieno, «Carica partita» e «Account» separati, revoche anche senza rete, controllo completo dei backup.
- **Risolto:** Sessioni rinnovate in parallelo, partita che spariva, salvataggi lenti.
- **Stato:** Completo; le carriere vecchie si aprono e ricevono i campi nuovi. Cambio di dispositivo reale non provato.
- **Tappe:** `922f817d` (19/12), `ce74af0a` (20/12), `906499ae` (20/12), `f1a81041` (22/12), `0e6a6842` (22/12). Commit che toccano l’area: 91.

### 9. Grafica, UI/UX, animazioni e asset

- **Introdotto:** Tavolozza originale antracite, oro e verde istituzionale; grafici interattivi; dialoghi una battuta alla volta; scene del Paese; avatar, stanze, cornici, medaglie e immagini fatte con Blender; video promozionali (fuori dal gioco).
- **Migliorato:** Home e pagine ridisegnate e poi riportate dove richiesto (Home iniziale nel layout precedente), movimento dell’interfaccia con impostazione ridotto o spento, da 320 a 1440 px.
- **Risolto:** Testi tagliati, teste fuori inquadratura, braccia e mani dei personaggi, grande cerchio e riquadro «In breve» rimossi, fondi marroni tolti.
- **Stato:** Completo nel repository; verificato in Chrome.
- **Tappe:** `34969830` (17/12), `13354e0f` (23/12), `2ea69bb6` (24/12), `a8bb6c8a` (24/12), `1a1e08d5` (25/12), `e062a201` (27/12). Commit che toccano l’area: 145.

### 10. Avvio e schermata iniziale

- **Introdotto:** Schermata con il salone delle colonne e le luci; dalla REV7 la bandiera italiana in tessuto tridimensionale che scopre la Home; messaggio in cinque lingue se il gioco non si carica.
- **Migliorato:** REV9: la stoffa è chiesta subito, insieme a tutto il resto, e parte appena è pronta, senza durata minima; un tocco apre il gioco in ogni momento.
- **Risolto:** Lampo bianco nell’app, schermata di avvio vuota o nera su iPhone e Android, bandiera piatta sugli avvii veloci (REV8 e REV9), due passaggi dello shader con estremi invertiti.
- **Stato:** Bandiera vera su ogni dispositivo compatibile; quella piatta solo se la grafica 3D non è disponibile, un file o gli shader falliscono, il contesto si perde o la richiesta non finisce. Da provare su telefoni reali.
- **Tappe:** `01a4547d` (26/12), `d6fac49b` (27/12), `6afd9d97` (27/12), `d0fd733d` (27/12). Commit che toccano l’area: 7.

### 11. Lingue e traduzioni

- **Introdotto:** Francese, spagnolo e russo, oltre all’inglese completato; scelta della lingua nelle impostazioni.
- **Migliorato:** Ricerca delle traduzioni più veloce, testi composti a parti intere, circa 1.800 frasi rifatte a mano (REV7).
- **Risolto:** Testi italiani rimasti nelle altre lingue, parole tagliate nelle lingue lunghe, lingua persa se mancava un file del dizionario.
- **Stato:** Cinque lingue controllate in automatico; francese, spagnolo e russo non riletti da madrelingua.
- **Tappe:** `4649d2ae` (22/12), `6f5bd78f` (24/12), `b33ac336` (24/12), `0e1d6caf` (27/12). Commit che toccano l’area: 115.

### 12. Backend, Worker, API e database

- **Introdotto:** Rotte per Multiplayer, Pass, premi, casse, Ruota, club, acquisti e area riservata `/admin`; due giri automatici (ogni 15 minuti e ogni minuto, oggi solo su TEST).
- **Migliorato:** Scritture atomiche e idempotenti, percorso unico delle migrazioni con backup ([d1-migrazioni.md](../d1-migrazioni.md)).
- **Risolto:** Parametri numerati diversi su D1, richieste doppie, riconciliazione che chiedeva tabelle assenti.
- **Stato:** Migrazioni solo additive; applicate al database di TEST, non a quello di Production da questo ramo.
- **Tappe:** `07a09230` (23/12), `e9740f9a` (23/12), `e4d1c1d1` (25/12), `36110cc1` (25/12). Commit che toccano l’area: 56.

### 13. Android, iOS e plugin nativi

- **Introdotto:** iOS 1.0.6 (8); deposito sicuro della sessione, StoreKit 2 con aggiornamenti in arrivo, notifiche, regole di backup Android.
- **Migliorato:** Colore e immagine di avvio coerenti con la schermata iniziale; l’identità iOS non viene più sovrascritta dalla copia (`npm run cap:sync:ios`).
- **Risolto:** Schermata di avvio nera su iPhone, controllo di rilascio di Android sulle regole di backup.
- **Stato:** Codice nel repository. Android resta 1.0.18 (20): nessun AAB o IPA creato dopo quelli di partenza.
- **Tappe:** `85fca0c0` (07/12), `922f817d` (19/12), `01a4547d` (26/12), `6afd9d97` (27/12). Commit che toccano l’area: 9.

### 14. Sicurezza, privacy e conformità

- **Introdotto:** Diritti, premi, estrazioni e progressi decisi dal server; filtro, blocco, segnalazione e ore di silenzio in chat e club; controllo dei loghi caricati.
- **Migliorato:** Informativa e termini aggiornati per Multiplayer, chat, club, casse e notifiche; casse a pagamento chiuse in Brasile e Belgio.
- **Risolto:** Accessi e rotte del sito di prova ristretti, segnalazioni illeggibili nell’area riservata.
- **Stato:** Testi legali e classificazione d’età da decidere e far controllare dal titolare.
- **Tappe:** `ae4a5e6b` (22/12), `80a7c699` (23/12), `d6fac49b` (27/12). Commit che toccano l’area: 67.

### 15. QA, prestazioni e test

- **Introdotto:** Oltre seicento controlli automatici (motore, pagine in Chrome, Worker su database locale), simulazioni dell’economia, rapporti di consegna e di rilascio.
- **Migliorato:** Risposta al tocco in un fotogramma, solo la pagina aperta viene costruita, menu più pronto sui telefoni lenti, limiti di tempo per ogni prova.
- **Risolto:** Controlli rimasti indietro rispetto a decisioni nuove, porte condivise fra browser, prove che si bloccavano.
- **Stato:** Risultati aggiornati nel [rapporto REV9](audit-rilascio-rev9-2026-12-28.md). Restano esterne le prove su telefoni, acquisti e annunci veri.
- **Tappe:** `83380c1f` (21/12), `97f40fcd` (25/12), `3a412cdb` (23/12). Commit che toccano l’area: 165.

## Tappe principali

| Data | Commit | Tappa |
| --- | --- | --- |
| 07/12 | `85fca0c0` | iOS 1.0.6 (8) |
| 09/12 | `c33b39ef` | Modalità classiche e alternative, motore dei regimi |
| 11/12 | `b5ea74ec` | Unione europea, leggi, ministeri, scene |
| 15/12 | `d20c2789` | Primo Multiplayer «Partito contro partito» |
| 18/12 | `f3c8f7fb` | Multiplayer 2.0, asincrono e Live |
| 20/12 | `ce74af0a` | Sessione nel deposito sicuro |
| 22/12 | `22510898` | Carriere alternative con cariche reali |
| 22/12 | `e1184d45` | Profilo pubblico e Politicando Pass sul server |
| 22/12 | `39939dc3` | Multiplayer senza limite di durata |
| 23/12 | `07a09230` | Casse, chat tra amici, segnalazioni |
| 23/12 | `e9740f9a` | Stagione 1, area /admin, percorso delle migrazioni |
| 24/12 | `6f5bd78f` | Francese, spagnolo e russo in tutte le pagine |
| 24/12 | `ce6762cc` | Carriera Multiplayer con il motore vero sul server |
| 24/12 | `e886525f` | Club e coppe a squadre |
| 25/12 | `f26b7c22` | Ruota, ricompense, «Compra tutto» |
| 25/12 | `e4d1c1d1` | Scritture uniche per le partite e giri ripetibili |
| 25/12 | `de5c94c3` | REV4: acquisti, casse, club, social |
| 26/12 | `bd34c484` | REV5: ingresso delle pagine, Ruota, sondaggi |
| 26/12 | `803f0419` | REV6: casse senza doppioni, classifiche, apertura |
| 27/12 | `d6fac49b` | REV7: bandiera in tessuto, Paesi senza casse a pagamento |
| 27/12 | `e062a201` | Avvio, Pass e premio del giorno |
| 27/12 | `d0fd733d` | REV8: barra del Pass, stagione dal 28/12, pulsanti principali |

## Giorno per giorno

| Data | Commit | Dal | Al | Lavori |
| --- | --- | --- | --- | --- |
| 07/12 | 1 | `85fca0c0` | `85fca0c0` | interventi mirati |
| 09/12 | 3 | `c33b39ef` | `23f2f2fe` | interventi mirati |
| 10/12 | 4 | `c45667cb` | `1f398caa` | interventi mirati |
| 11/12 | 2 | `b5ea74ec` | `c9b1555e` | Master Evolution |
| 14/12 | 3 | `79f27586` | `a78e05e2` | Master Upgrade |
| 15/12 | 6 | `5760183f` | `d20c2789` | Master Upgrade |
| 16/12 | 2 | `0023f025` | `eda783d2` | Master Upgrade |
| 17/12 | 2 | `34969830` | `20e77871` | Master Upgrade |
| 18/12 | 1 | `f3c8f7fb` | `f3c8f7fb` | interventi mirati |
| 19/12 | 4 | `5a6eabf8` | `070f5025` | Prompt 4, Prompt 1, Prompt 5 |
| 20/12 | 13 | `ce74af0a` | `7744974b` | Fase 1, Fase 2, Fase 3, ZIP49 |
| 21/12 | 9 | `0cd2246b` | `83380c1f` | ZIP49, ZIP50, ZIP52 |
| 22/12 | 44 | `f1a81041` | `601576f8` | ZIP52, Fase 1, Fase 2, Fase 3, Multiplayer |
| 23/12 | 37 | `d03e33bb` | `c5e7c8d7` | Multiplayer, ZIP55, ZIP56, ZIP57 |
| 24/12 | 37 | `822bbc8c` | `dc2a3f31` | ZIP57, ZIP58, ZIP59 |
| 25/12 | 39 | `a82201ba` | `986da4f5` | ZIP59, ZIP60, ZIP61, REV4, Video TikTok |
| 26/12 | 7 | `b93408e3` | `ebff11cd` | Video TikTok, REV5, REV6 |
| 27/12 | 10 | `0585801e` | `fa247c56` | REV7, REV8 |
