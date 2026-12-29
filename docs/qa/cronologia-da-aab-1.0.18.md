# Che cosa è cambiato dall’AAB Android 1.0.18

Punto di partenza: commit `dec46506`. Punto di arrivo: `47936326` sul ramo `feature/inmobi-integrazione`. 227 commit. Il documento si rigenera con `node scripts/cronologia.mjs`; l’elenco completo riga per riga resta in Git (`git log dec46506..47936326`).

## Dove si trova ogni cosa

| Dove | Che cosa contiene |
| --- | --- |
| Repository (ramo di lavoro) | tutto ciò che è descritto qui |
| Sito TEST (`politicando-test`) | le consegne del ramo, l’ultima del 29/12/2026: 56041653-6724-4be9-8c05-5eb801003814 (commit `47936326`) |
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
| Gioco (`src/`) | 543 file, 74067 righe aggiunte, 3920 tolte |
| Worker | 37 file, 7273 righe aggiunte, 87 tolte |
| Motore dei duelli (`duel/`) | 10 file, 4960 righe aggiunte |
| Prove (`scripts/`) | 702 file, 97694 righe aggiunte, 589 tolte |
| Android | 15 file, 130 righe aggiunte, 4 tolte |
| iOS | 7 file, 57 righe aggiunte, 15 tolte |
| Plugin nativi | 10 file, 390 righe aggiunte, 43 tolte |
| Sorgenti Blender (`art/`) | 75 file, 1806 righe aggiunte |
| Database | 26 migrazioni nuove, solo additive |

Migrazioni: `0013_multiplayer.sql`, `0014_reward_ad_extra.sql`, `0015_multiplayer_friends.sql`, `0016_push_notifications.sql`, `0017_multiplayer_social.sql`, `0018_multiplayer_tracks.sql`, `0019_session_renewals.sql`, `0020_reward_center_pass.sql`, `0021_pass_save_events.sql`, `0022_multiplayer_searches.sql`, `0023_chests_chat.sql`, `0024_season_one.sql`, `0025_season_history.sql`, `0026_party_logos.sql`, `0027_promo_daily.sql`, `0028_season_one_dates.sql`, `0029_multiplayer_career.sql`, `0030_season_one_final_dates.sql`, `0031_wheel_and_bundle.sql`, `0032_multiplayer_turns.sql`, `0033_recovery_and_jobs.sql`, `0034_campaigns.sql`, `0035_club_seasons.sql`, `0036_chest_quotes.sql`, `0037_club_life.sql`, `0038_account_recovery.sql`.

## Funzioni eliminate o sostituite

- La bandiera italiana all’apertura (introdotta e poi tolta) e il deposito automatico dei premi del Pass a fine stagione.
- Il vecchio duello separato: il Multiplayer ha due sole modalità, con le pagine della carriera; le partite già iniziate si finiscono con le loro regole.
- Riquadro «In breve» e grande cerchio nelle pagine; fotografie di sfondo di Home, Account e Salvataggi.
- Premio per il profilo Instagram, spento per le regole di Meta; premio TikTok ancora spento.
- Oggetti «Palazzo» della Cassa Presidenziale: non si trovano più, chi li ha li tiene.

## Area per area

### 1. Motore di gioco e modalità

- **Introdotto:** Famiglie Classica e Alternativa (monarchie, regimi, crisi, rivoluzione), motore dei regimi, Director Mode e Test Lab; livello civico e Cruscotto delle conseguenze; percorso da indipendente; incarichi, staff e persone con memoria.
- **Migliorato:** Finanze, Organizzazione, Segreteria, Persone e liste, Territori, Diplomazia e Vita personale ridisegnate e ampliate; attività con rischi, costi e limiti settimanali; carriere di trent’anni più leggere.
- **Risolto:** Valori bloccati al massimo, incarichi che restavano dopo l’uscita dal partito, attività del Quirinale che nessuno poteva svolgere, Quirinale presente sotto la Corona, partita in corso che spariva.
- **Stato:** REV9: da una carriera classica si arriva giocando alla monarchia (assoluta o costituzionale, con editti e successione) e alla crisi di regime con una congiura propria fino al colpo di Stato. Completo nel repository, coperto dalle prove automatiche in locale.
- **Tappe:** `c33b39ef` (09/12), `1f398caa` (10/12), `22510898` (22/12), `aa3cff85` (24/12), `b76c7c97` (24/12), `971e81bd` (25/12). Commit che toccano l’area: 147.

### 2. Elezioni, Parlamento e Governo

- **Introdotto:** Primarie giocabili, congressi, coalizioni per tipo di voto con controproposte, iter delle leggi (commissione, emendamenti, Aula, attuazione), promesse che diventano programma e leggi, registro dei mandati, sondaggi per tipo di elezione, sala operativa della campagna.
- **Migliorato:** Calendario reale di voti e mandati, quadro nazionale con la provenienza dei dati, mappa d’Italia nella nuova partita, «Avanza fino alle candidature» con lo stile dei pulsanti principali.
- **Risolto:** Seggi chiusi prima del voto, mandati che non finivano, percentuali arrotondate nei sondaggi, scadenze delle candidature.
- **Stato:** Completo nel repository; verificato in locale.
- **Tappe:** `6da5024c` (19/12), `070f5025` (19/12), `d19009d2` (22/12), `c4a57970` (22/12), `3df13536` (22/12), `c9be32d9` (24/12). Commit che toccano l’area: 80.

### 3. Multiplayer, duelli, Social e Club

- **Introdotto:** Multiplayer (non esisteva nella 1.0.18): duelli rapidi e Carriera Multiplayer con il motore della carriera sul server, asincrono e Live, contro persone o IA, 1 contro 1 e 2 contro 2, amici, chat, reazioni, spettatori, pause, tornei, classifiche, club e coppe; Politigram e Facepolis.
- **Migliorato:** Due sole modalità con le pagine della carriera, lobby con ricerche vere, durata illimitata con legislature, turni di 7 giorni, avvio e fine partita in una sola scrittura, barra più distanziata (REV8).
- **Risolto:** Ricerca che non trovava avversari, settimane senza scrittura, partenza Live diversa per i giocatori, partite non valide in classifica (registro unico delle partite valide).
- **Stato:** Completo nel repository, attivo sul sito di prova; spento sul sito pubblico. Mai collaudato con molte persone e dispositivi reali.
- **Tappe:** `d20c2789` (15/12), `f3c8f7fb` (18/12), `39939dc3` (22/12), `ce6762cc` (24/12), `e886525f` (24/12), `5f7988a4` (25/12). Commit che toccano l’area: 94.

### 4. Politicando Pass, XP e stagioni

- **Introdotto:** Pass di 30 livelli con percorso gratuito e Premium, missioni giornaliere e settimanali, bonus oltre il 30, storico delle stagioni e delle classifiche.
- **Migliorato:** Percorso sotto il titolo della stagione, barra argento o oro riempita di verde, bianco e rosso in tre terzi uguali, più spazio fra numeri e premi (REV8, controllato di nuovo in REV9).
- **Risolto:** Stesso salvataggio contato più volte (migrazione 0021); date della stagione spostate fino a quelle attuali: dal 28/12/2026 alle 23:59 al 27/01/2027 alle 23:59, ora di Roma (30 giorni).
- **Stato:** REV9: stagione di 31 giorni (fino al 28/01/2027), stagioni successive (la 2 senza premi e non in vendita), «Stagioni precedenti» con riscatto verificato dal server al posto del deposito automatico, invito al Pass che a volte non compariva, prodotto `politicando_pass_premium` nel catalogo (vendita spenta, da creare nelle Console).
- **Tappe:** `e1184d45` (22/12), `843cc19c` (22/12), `9d257165` (22/12), `d09deb16` (24/12), `d0fd733d` (27/12). Commit che toccano l’area: 73.

### 5. Ricompense, deposito, casse e Ruota

- **Introdotto:** Premio del giorno e sette giorni, deposito premi sul server, tre casse con probabilità dichiarate, Ruota della Fortuna, premi ai primi dieci della stagione e ai club, Trofeo della Prima Repubblica.
- **Migliorato:** Apertura delle casse rifatta, niente doppioni, premio del giorno da riscattare con raddoppio facoltativo con video, deposito in cinque stati.
- **Risolto:** Casse mostrate prima dell’apertura, gettoni della Ruota non legati alla richiesta, accrediti doppi.
- **Stato:** Completo nel repository; estrazioni decise dal server. La vendita delle casse a pagamento è spenta.
- **Tappe:** `037d2539` (22/12), `07a09230` (23/12), `97f0418f` (24/12), `9b314dde` (24/12), `0585801e` (27/12). Commit che toccano l’area: 82.

### 6. Negozio, acquisti e pagamenti

- **Introdotto:** Negozio con prova dell’avatar, «Compra tutto», Pacchetto Completo (`politicando_complete_bundle`), Reazioni (`politicando_reactions_pack`), Ruota Premium (`politicando_wheel_day`), `politicando_mega_bundle`, tre casse, promozione del giorno.
- **Migliorato:** Ogni acquisto si accredita a una sola carriera e una volta sola; rimborso, revoca e ripristino su tutti i diritti; verificatore Google (nel repository, non distribuito). I prezzi non sono mai nel codice.
- **Risolto:** Probabilità che si potevano aggirare o si ripetevano: ora un solo pannello prima di ogni pagamento con premi casuali.
- **Stato:** Vendite nuove spente. Acquisti mai provati con un pagamento reale. Prodotti da creare nelle Console: vedi [catalogo e prezzi](../negozio-catalogo-prezzi.md). REV9: Pass, due modalità e bundle «Consigliato» in catalogo, Worker, verificatore e StoreKit; [elenco per le Console](../negozio-console-2026-12-28.md).
- **Tappe:** `0e6a6842` (22/12), `6053e2f9` (25/12), `f26b7c22` (25/12), `de5c94c3` (25/12). Commit che toccano l’area: 86.

### 7. Pubblicità e consenso

- **Introdotto:** Appodeal su Android e iOS: banner, MREC, interstitial e video premiati; consenso richiesto dopo l’apertura.
- **Migliorato:** Caricamento anticipato, banner e MREC mai insieme, nessun annuncio automatico durante partite, scene, casse e Carriera Multiplayer; Ad-Free spegne tutti i formati automatici, i video volontari restano.
- **Risolto:** Annunci su due pagine vicine, premio senza video completato, richiesta del consenso sopra l’animazione di apertura.
- **Stato:** Verificato solo con un plugin finto. Annunci e consenso reali da provare su telefono. InMobi resta nel codice ma non è il fornitore attivo.
- **Tappe:** `5b752bd1` (20/12), `5bad090f` (23/12), `6afd9d97` (27/12). Commit che toccano l’area: 68.

### 8. Account, profili e salvataggi

- **Introdotto:** Sessione nel deposito sicuro del telefono (Keychain, Keystore) con rotazione e revoca, copie online con nome e nota, cronologia di recupero, profilo pubblico separato dal nome di accesso, pagina di cancellazione.
- **Migliorato:** Collegamento dell’account veritiero con archivio pieno, «Carica partita» e «Account» separati, revoche anche senza rete, controllo completo dei backup.
- **Risolto:** Sessioni rinnovate in parallelo, partita che spariva, salvataggi lenti.
- **Stato:** Completo; le carriere vecchie si aprono e ricevono i campi nuovi. Cambio di dispositivo reale non provato.
- **Tappe:** `922f817d` (19/12), `ce74af0a` (20/12), `906499ae` (20/12), `f1a81041` (22/12), `0e6a6842` (22/12). Commit che toccano l’area: 93.

### 9. Grafica, UI/UX, animazioni e asset

- **Introdotto:** Tavolozza originale antracite, oro e verde istituzionale; grafici interattivi; dialoghi una battuta alla volta; scene del Paese; avatar, stanze, cornici, medaglie e immagini fatte con Blender; video promozionali (fuori dal gioco).
- **Migliorato:** Home e pagine ridisegnate e poi riportate dove richiesto (Home iniziale nel layout precedente), movimento dell’interfaccia con impostazione ridotto o spento, da 320 a 1440 px.
- **Risolto:** Testi tagliati, teste fuori inquadratura, braccia e mani dei personaggi, grande cerchio e riquadro «In breve» rimossi, fondi marroni tolti.
- **Stato:** Completo nel repository; verificato in Chrome.
- **Tappe:** `34969830` (17/12), `13354e0f` (23/12), `2ea69bb6` (24/12), `a8bb6c8a` (24/12), `1a1e08d5` (25/12), `e062a201` (27/12). Commit che toccano l’area: 147.

### 10. Avvio e schermata iniziale

- **Introdotto:** Schermata con il salone delle colonne e le luci; dalla REV7 la bandiera italiana in tessuto tridimensionale che scopre la Home; messaggio in cinque lingue se il gioco non si carica.
- **Migliorato:** REV9: bandiera rimossa, logo più leggibile sopra il monumento animato (camera, colonne in primo piano, raggi, polvere); un tocco apre il gioco in ogni momento.
- **Risolto:** Lampo bianco nell’app, schermata di avvio vuota o nera su iPhone e Android, bandiera piatta sugli avvii veloci (REV8 e REV9), due passaggi dello shader con estremi invertiti.
- **Stato:** La bandiera delle versioni intermedie non c’è più. Da provare su telefoni reali.
- **Tappe:** `01a4547d` (26/12), `d6fac49b` (27/12), `6afd9d97` (27/12), `d0fd733d` (27/12). Commit che toccano l’area: 8.

### 11. Lingue e traduzioni

- **Introdotto:** Francese, spagnolo e russo, oltre all’inglese completato; scelta della lingua nelle impostazioni.
- **Migliorato:** Ricerca delle traduzioni più veloce, testi composti a parti intere, circa 1.800 frasi rifatte a mano (REV7).
- **Risolto:** Testi italiani rimasti nelle altre lingue, parole tagliate nelle lingue lunghe, lingua persa se mancava un file del dizionario.
- **Stato:** Cinque lingue controllate in automatico; francese, spagnolo e russo non riletti da madrelingua.
- **Tappe:** `4649d2ae` (22/12), `6f5bd78f` (24/12), `b33ac336` (24/12), `0e1d6caf` (27/12). Commit che toccano l’area: 117.

### 12. Backend, Worker, API e database

- **Introdotto:** Rotte per Multiplayer, Pass, premi, casse, Ruota, club, acquisti e area riservata `/admin`; due giri automatici (ogni 15 minuti e ogni minuto, oggi solo su TEST).
- **Migliorato:** Scritture atomiche e idempotenti, percorso unico delle migrazioni con backup ([d1-migrazioni.md](../d1-migrazioni.md)).
- **Risolto:** Parametri numerati diversi su D1, richieste doppie, riconciliazione che chiedeva tabelle assenti.
- **Stato:** Migrazioni solo additive; applicate al database di TEST, non a quello di Production da questo ramo.
- **Tappe:** `07a09230` (23/12), `e9740f9a` (23/12), `e4d1c1d1` (25/12), `36110cc1` (25/12). Commit che toccano l’area: 58.

### 13. Android, iOS e plugin nativi

- **Introdotto:** iOS 1.0.6 (8); deposito sicuro della sessione, StoreKit 2 con aggiornamenti in arrivo, notifiche, regole di backup Android.
- **Migliorato:** Colore e immagine di avvio coerenti con la schermata iniziale; l’identità iOS non viene più sovrascritta dalla copia (`npm run cap:sync:ios`).
- **Risolto:** Schermata di avvio nera su iPhone, controllo di rilascio di Android sulle regole di backup.
- **Stato:** Codice nel repository. Android resta 1.0.18 (20): nessun AAB o IPA creato dopo quelli di partenza.
- **Tappe:** `85fca0c0` (07/12), `922f817d` (19/12), `01a4547d` (26/12), `6afd9d97` (27/12). Commit che toccano l’area: 10.

### 14. Sicurezza, privacy e conformità

- **Introdotto:** Diritti, premi, estrazioni e progressi decisi dal server; filtro, blocco, segnalazione e ore di silenzio in chat e club; controllo dei loghi caricati.
- **Migliorato:** Informativa e termini aggiornati per Multiplayer, chat, club, casse e notifiche; casse a pagamento chiuse in Brasile e Belgio.
- **Risolto:** Accessi e rotte del sito di prova ristretti, segnalazioni illeggibili nell’area riservata.
- **Stato:** Testi legali e classificazione d’età da decidere e far controllare dal titolare.
- **Tappe:** `ae4a5e6b` (22/12), `80a7c699` (23/12), `d6fac49b` (27/12). Commit che toccano l’area: 69.

### 15. QA, prestazioni e test

- **Introdotto:** Oltre seicento controlli automatici (motore, pagine in Chrome, Worker su database locale), simulazioni dell’economia, rapporti di consegna e di rilascio.
- **Migliorato:** Risposta al tocco in un fotogramma, solo la pagina aperta viene costruita, menu più pronto sui telefoni lenti, limiti di tempo per ogni prova.
- **Risolto:** Controlli rimasti indietro rispetto a decisioni nuove, porte condivise fra browser, prove che si bloccavano.
- **Stato:** Risultati aggiornati nel [rapporto REV9](rapporto-rev9-bundle-pass-2026-12-28.md). Restano esterne le prove su telefoni, acquisti e annunci veri.
- **Tappe:** `83380c1f` (21/12), `97f40fcd` (25/12), `3a412cdb` (23/12). Commit che toccano l’area: 168.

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
| 28/12 | `8e6cb29b` | REV9: bundle delle modalità, apertura senza bandiera, Pass Stagione 2 e stagioni precedenti |
| 29/12 | `47936326` | REV10: sicurezza dell’account, Gran Gala nelle Casse, monete dei fondi, classifica stagionale, correzioni Android e AAB 1.0.19 (21); [rapporto](rapporto-rev10-2026-12-29.md) |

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
| 28/12 | 2 | `bf234223` | `8e6cb29b` | REV9 |
| 29/12 | 1 | `47936326` | `47936326` | REV10 |

## Tutte le modifiche, commit per commit

Ogni commit compare una volta sola, nell’area indicata dal suo titolo (assegnazione automatica: un commit che tocca più temi sta sotto il primo nominato); 4 aggiornamenti di questo documento sono solo contati.

### 1. Motore di gioco e modalità (24)

- `23f2f2fe` 09/12 · Livello civico a deriva zero in economia media; limite dello stato del long-run a 4,5 MB (dichiarato)
- `5946a32b` 10/12 · Navigazione, ruoli, Società e Regime: sottopagine su una riga, catalogo per ruolo, azioni del regime e civiche (solo sito di prova)
- `ca8d32a0` 10/12 · Ruoli coerenti, regimi giocabili, persone con memoria e liste, ciclo delle leggi, vita personale facoltativa, Test Lab con situazioni pronte (solo sito di prova)
- `79f27586` 14/12 · Settimo ciclo: consolidamento, gameplay, modalità e restyling (solo sito di prova)
- `a78e05e2` 14/12 · Master Upgrade: attività e decisioni, persone e incarichi, Sondaggi per tipo di voto, Vita personale, Territori, Percorso, Attuazione, pulsanti e movimento (solo sito di prova)
- `610b6341` 15/12 · Master Upgrade, quarto giro: attività più profonde (rischi e conseguenze), Persone e Organizzazione con grafici, Percorso, confronti Territori, scene del Paese, notte elettorale e reazioni del Director (solo sito di prova)
- `eda783d2` 16/12 · Master Upgrade, decimo giro: attività consigliate e pulsanti, Partito a schede, Segreteria, Persone, candidature, territori, Diplomazia, Multiplayer con amici e sfide dirette (solo sito di prova)
- `8a7af893` 20/12 · Fase 1 (checkpoint): www e anteprime dei moduli rigenerati dalle sorgenti
- `3c982597` 20/12 · Fase 2 (checkpoint): www e anteprime dei moduli rigenerati dalle sorgenti
- `eac0e56f` 21/12 · ZIP52 (checkpoint locale): Persone e liste, Hero con anello dei ruoli e cinque indicatori, sezione dati ripristinata (potenziale, legami, competenze, medie), tabella aperta su computer
- `22510898` 22/12 · Fase 1: carriere alternative con carica reale, calendario unico dei voti, consultazioni controllate, transizioni e obiettivi per ruolo; pagine Regime, Elezioni, Home e Carriera coerenti con la forma di Stato; testi inglesi e verifiche
- `30d48545` 22/12 · Fase 1: percorso del politico indipendente (candidatura personale, lista civica, partito), voto nazionale senza partito e motori caricati più tardi
- `f9c777be` 22/12 · Chiusura: ultimi testi inglesi di carriere e cruscotti, premio Instagram spento per le regole di Meta, titoli dei voti interi, timbro anche per gli stili caricati a richiesta, documenti di pubblicità e ricompense, rapporto finale in bozza
- `e32d6808` 22/12 · Monarchia assoluta e Crisi di regime: una nuova carriera chiede il diritto in ogni punto di creazione, le carriere iniziate restano apribili; account di prova con tutti i premi solo sul sito TEST
- `5e2b2a5e` 23/12 · ZIP57: Home con la piazza delle istituzioni, mappa d'Italia nella nuova partita, Finanze come cruscotto con confronti sulle settimane, Profilo, Candidatura e Quirinale con i volti, Come giocare e Loghi ridisegnati, neve mai sopra i testi; prove della mappa e dei fogli di stile
- `a0d4facc` 24/12 · ZIP58: menu a telefono girato dentro lo schermo, testi di carriera avanzata tradotti in quattro lingue, cronaca senza codici interni, Negozio senza parole spezzate
- `ce6762cc` 24/12 · ZIP59: carriera Multiplayer completa con il motore vero sul server, pagine della carriera nella partita, regimi, dibattito, 2 contro 2, spettatori, pause
- `aa3cff85` 24/12 · ZIP59: Organizzazione con i numeri del partito, tessera personalizzabile, Segreteria operativa, catena verificabile delle promesse, programma che diventa promesse e leggi
- `b76c7c97` 24/12 · ZIP59: modalità alternative con regole proprie, regioni e volti; medaglie, avatar e coriandoli nuovi
- `dc2a3f31` 24/12 · ZIP59: carta del territorio con dati veri e fonti, relazioni riequilibrate, traduzioni complete in cinque lingue, notifiche della Carriera Multiplayer
- `b5326cc7` 25/12 · ZIP60: i numeri della legenda del Partito restano su una riga a 320 px, versione 20261225-6
- `e3594060` 25/12 · ZIP61: Organizzazione e Segreteria in pannelli apribili anche su computer; carta del territorio con quattro menu
- `971e81bd` 25/12 · ZIP61: audit delle modalità alternative; sotto la Corona niente Quirinale (pagina, percorso, elezioni, agenda, poteri, consultazioni); uscita dal Multiplayer verso la pagina scelta
- `1a38c43a` 25/12 · Ignora i compilati di Python

### 2. Elezioni, Parlamento e Governo (28)

- `b5ea74ec` 11/12 · Master Evolution: politici dei partiti, Unione europea gestita, leggi e ministeri, scene del Paese e cinematiche, barre d'azione con grafici, wizard condizionale e situazioni di partenza (solo sito di prova)
- `5760183f` 15/12 · Master Upgrade II: sondaggi per tipo di voto, Vita personale, Persone, Organizzazione, Attuazione, stile oro e movimento, correzioni e misure (solo sito di prova)
- `6da5024c` 19/12 · Prompt 1 + Prompt 2: primarie giocabili, coalizioni per elezione in un solo blocco, sostegno esterno spiegato e deterministico (solo sito di prova)
- `070f5025` 19/12 · Prompt 5: alleanze, coalizioni per elezione, trattative con controproposte, scenari con tutte le forze, Persone e liste (solo sito di prova)
- `cdaa11fc` 20/12 · Fase 2 (checkpoint): primarie, congressi, alleanze, filtri, Nazionali, Territorio, latenza, guida in 14 capitoli, matrice istituzionale (solo sito di prova)
- `c1a0060e` 22/12 · ZIP52: timbro di versione 20261222-1
- `08e07bf6` 22/12 · ZIP52: www e portale con il timbro 20261222-1
- `227abb31` 22/12 · Build web e portale aggiornati al timbro 20261222-2
- `a840ab75` 22/12 · Build web e portale aggiornati al timbro 20261222-3
- `df973ccc` 22/12 · Build web e portale aggiornati al timbro 20261222-4
- `b05a08c9` 22/12 · Build web e portale aggiornati al timbro 20261222-5
- `d19009d2` 22/12 · Registro dei mandati: persona, carica, ente e risultati distinti a ogni passaggio; il mandato finisce al voto anche senza candidatura; opere e bilanci di prima non pesano su chi arriva
- `3df13536` 22/12 · Elezioni: quadro nazionale con date, fase, consenso, seggi e provenienza di ogni dato; Promesse e Programma in due viste distinte; fasi delle leggi e date in parole; neve dietro ai testi
- `ef8946c0` 22/12 · Versione 20261222-7 con pacchetto web e portale ricostruiti; comando check:office-flows
- `e3e5e05a` 23/12 · ZIP56: nuovo stamp di versione, copia per le app rigenerata, frasi inglesi composte corrette
- `87682805` 23/12 · ZIP56: forze nuove con obiettivo dalla nascita, etichetta «Membro del Governo», ultime frasi inglesi composte, prove aggiornate; versione 20261223-5
- `5c0d9bc8` 23/12 · ZIP56: ultime frasi inglesi, misura dei riquadri senza i fiocchi di neve; versione 20261223-6
- `a39f82a3` 23/12 · ZIP56: avviso settimanale e sede della Home entro lo schermo dei telefoni; versione 20261223-7
- `59ce52f3` 23/12 · ZIP57: Impostazioni a gruppi apribili sul telefono, filtri del Parlamento su due colonne, elenchi lunghi più corti, percentuali che non toccano l'anello
- `8d31e65a` 23/12 · ZIP57: Nuova versione 20261223-9 del pacchetto
- `d71aa207` 24/12 · ZIP57: il riassunto di una notizia si legge intero sul telefono quando si apre l'articolo; prove della lingua e delle larghezze aggiornate
- `72fa968b` 24/12 · ZIP57: esiti degli accordi di governo tradotti
- `f37dbf12` 24/12 · ZIP57: versione 20261224-1
- `ffc882ae` 24/12 · ZIP57: Menu ed Elezioni → Nazionali più pronti sui telefoni lenti; versione 20261224-2
- `8a1bb92d` 24/12 · ZIP58: singolare nel resoconto dei sondaggi Multiplayer in ogni lingua
- `dad77183` 24/12 · ZIP59: sala operativa della campagna, trattative a fasi, controproposte fra giocatori, tre social e immagini da condividere
- `97f40fcd` 25/12 · ZIP61: partenza Live uguale per tutti anche quando un governo cade nella vigilia; limiti di tempo per avvio, risposta e durata di ogni prova con il browser; icona Fondi del Negozio; immagini legate al timbro; attese aggiornate
- `3e88cfeb` 26/12 · REV6: elenco dei sondaggi intero sul telefono, frase inglese sui collegi, versione dei file

### 3. Multiplayer, duelli, Social e Club (27)

- `c33b39ef` 09/12 · Evoluzione (non multiplayer): famiglie Classica/Alternativa, motore dei regimi, Director Mode e Test Lab (solo sito di prova)
- `d20c2789` 15/12 · Master Upgrade, sesto giro: Multiplayer "Partito contro partito", video premiati x4, tesseramento, nomine e ruoli di partito, candidature complete, anteprime avatar, Home (attivita consigliate e rapporto unico), long-run a 30 anni (solo sito di prova)
- `0023f025` 16/12 · Master Upgrade, nono giro: Multiplayer completo (grafici, trattative, schermata finale, rivincita), cruscotti e Organizzazione in inglese, mappa Fiducia, moduli di avvio 200 (solo sito di prova)
- `20e77871` 17/12 · Master Upgrade: completamento Prompt 4 + Multiplayer "Partito contro partito" (solo sito di prova)
- `f3c8f7fb` 18/12 · Chiusura Prompt 4 + Multiplayer 2.0: «Partito contro partito» e «Corsa a Palazzo Chigi», asincrono e live (solo sito di prova)
- `5a6eabf8` 19/12 · Prompt 4 + Multiplayer, seconda passata: Attività della settimana riprogettate, «In breve» rimosso, Multiplayer con barra e editor della carriera (solo sito di prova)
- `0b3e41d3` 20/12 · Fase 3 (checkpoint): Multiplayer alla pari con la carriera — ID del catalogo validato dal server, logo del partito, barra con connessione e stato, fine partita e sala d'attesa, matrice delle attività (solo sito di prova)
- `d05c1e08` 20/12 · Fase 3 (checkpoint): www e anteprime dei moduli rigenerati dalle sorgenti
- `0cd2246b` 21/12 · ZIP49 Prompt 3 (checkpoint): hub Multiplayer senza doppioni, riepilogo con ruoli di host e ospite, distintivi degli amici (solo sito di prova)
- `94088845` 21/12 · ZIP49 Prompt 3 (checkpoint): www rigenerata dalle sorgenti
- `b75bdfe3` 21/12 · ZIP50 Prompt 2+3: movimento unico e focus, audit del testo tagliato, incarichi con effetti esatti, Multiplayer 2.0 (obiettivo del server, programma a 4 priorità e posizioni, regole prima dell'ingresso, AI e tornei V2, avatar), prestazioni sociali, caricamento iniziale (solo sorgenti)
- `0f3598df` 21/12 · ZIP52 (checkpoint locale): Multiplayer con la cornice e il wizard della carriera, social ridisegnato, Persone e liste e Vita del partito ridisegnate (in lavorazione)
- `83380c1f` 21/12 · ZIP52 (checkpoint locale): solo la pagina aperta viene costruita a ogni clic, richieste del Multiplayer in fila e visibili, audit di tutti i controlli, rapporto QA
- `fbca4987` 22/12 · ZIP52: www e portale ricostruiti (checkpoint locale)
- `67968274` 22/12 · Fase 1: Multiplayer con tempo massimo per ogni settimana, sette attività con bersaglio, profili equilibrati, durate confermate da simulazioni; nomi dei giocatori intatti in inglese; Home aperta in ogni ruolo alternativo
- `7cb7059b` 22/12 · Regressione finale: scheda del tutorial nel Multiplayer e passo del salvataggio, nomi degli avversari nella pagina Programma, 190 testi inglesi mancanti (regimi, premi, copie online, alleanze), prove allineate alle schermate attuali, calendario verificabile a parti; timbro 20261222-3
- `39939dc3` 22/12 · Multiplayer sul server: durata illimitata con legislature, elezioni ricorrenti, governi e congressi, chiusura di comune accordo; ricerca di un avversario che continua a gioco chiuso, con notifica e avvisi
- `cb94f051` 22/12 · Multiplayer: durata illimitata e ricerca persistente nell'interfaccia, venticinque attività guidate con lavoro del gruppo e del Governo, programma rinnovabile, i due pulsanti nel disegno originale, bilancio finale
- `2b2a5dbc` 23/12 · Multiplayer riordinato: Gioca, Le mie partite, Amici, Chat, Classifiche con premi, Tornei; chat e reazioni anche in partita; segnalazione chiara con blocco a parte; ore di silenzio
- `b539791a` 23/12 · Multiplayer: ogni azione si applica e si paga subito, proposte di legge, eventi più vari e valori che non si bloccano al massimo; settimana senza scritture a metà; card della Home con l’accento dentro il bordo
- `2926d4ce` 23/12 · ZIP57: Multiplayer allineato alla carriera: creazione del partito con gli stessi limiti e il logo da file, scene di voto, legge, fiducia e fine partita, menu «Altro» e indietro, prove del recupero delle partite, confronto completo in cinque classi
- `c9be32d9` 24/12 · ZIP58: Multiplayer, iter completo delle leggi (commissione, emendamenti, Aula, attuazione) e servizi dei territori per i due giocatori, IA, pagine, prove e matrice di equivalenza; frasi composte in russo
- `e886525f` 24/12 · ZIP59: club e coppe a squadre, pagine delle partite, equivalenza 100 su 100 verificata, attività del Quirinale che nessuno poteva svolgere
- `cd7634bb` 25/12 · ZIP60: Multiplayer con accessi, turni di 7 giorni, 60 giorni al massimo e Live che avanza da solo; Trattative, Organizzazione, Segreteria, Diplomazia e carta del territorio più leggibili
- `02baa334` 25/12 · ZIP60: Social ridisegnato nelle cinque aree; scene di Società e cerimonie che proseguono senza ripartire, ognuno dal suo lato, barre che si riempiono quando si vedono
- `5f7988a4` 25/12 · ZIP61: Multiplayer con due sole modalità, partenza uguale per tutti e lobby con le ricerche vere
- `c855490b` 25/12 · ZIP61: Politigram e Facepolis, due social separati con logo, feed e contenuti propri; Comunità, Profilo e Condividi come strumenti comuni

### 4. Politicando Pass, XP e stagioni (7)

- `9d257165` 22/12 · Pass: stessa revisione, stessa partita e stesso traguardo contano una volta sola (registro degli eventi di salvataggio, migrazione 0021), numeri della simulazione rigenerati
- `5bad090f` 23/12 · Pass argento e oro, Negozio più chiaro con prima e dopo, ambienti leggibili con ogni abito, stato dei salvataggi online in una frase; annunci su due pagine di lettura in più con distanza di sicurezza e mai sopra Profilo o casse
- `e9740f9a` 23/12 · ZIP57: Stagione 1 dal 25/12/2026 alle 12:59 per Pass e classifica, area riservata /admin con registro, percorso unico delle migrazioni D1, regole di backup Android, giro ogni 15 minuti nella configurazione, tema natalizio che si spegne all'istante
- `3acf7101` 23/12 · ZIP57: Storico classifiche: ogni stagione chiusa resta per sempre sul server, con podio, classifica completa e menu delle stagioni; archivio protetto nel database
- `d09deb16` 24/12 · ZIP58: calendario della Stagione 1 dal 26/12 al 26/01, livelli del Pass ricalibrati su 31 giorni, fondi raddoppiati, premi multipli e animazione del livello 30 visibili
- `72127767` 24/12 · ZIP58: testi del Pass a trentuno giorni nelle cinque lingue, documentazione e prove allineate
- `d0fd733d` 27/12 · REV8: barra del Pass, stagione dal 28 dicembre, tessuto all'avvio, barra del Multiplayer, pulsanti principali e rapporto di rilascio

### 5. Ricompense, deposito, casse e Ruota (12)

- `037d2539` 22/12 · Fase 2: deposito premi sul server e nel gioco, nessun limite commerciale ai video, metriche reali degli annunci
- `07a09230` 23/12 · Casse apribili dal Deposito, premi del Pass e reazioni disegnate; chat privata tra amici, ore di silenzio e registro delle segnalazioni lato server; migrazione 0023
- `51a62ee8` 23/12 · Premi per i primi dieci della stagione: un solo passaggio atomico, casse e buoni nel Deposito, personalizzazione del primo; simulazione dell’economia
- `633c51e0` 23/12 · Inglese completo per casse, chat, Multiplayer e Negozio; informative aggiornate per chat, segnalazioni e casse; misura della risposta dei pulsanti; versione 20261223-1 con pacchetto web e portale ricostruiti
- `5bec3c1b` 23/12 · Premi della classifica: 2° posto a 9.250 € e 3° a 8.500 €, così ogni posto dà più fondi del successivo; controllo sull'ordine, simulazione e rapporto aggiornati; versione 20261223-3 con pacchetto web e portale ricostruiti
- `93486f3e` 23/12 · Schermate dei premi della classifica con gli importi corretti
- `dd283377` 23/12 · ZIP56: linea dei riquadri dentro ogni card, casse del Pass 2+3 e in Negozio (vendita spenta), Negozio, Pass e salvataggi ridisegnati, invito al Pass, area Multiplayer autonoma con pagine di partita, reazioni e diario; anni di assenza nei territori; decisioni e azioni nuove nei regimi
- `97f0418f` 24/12 · ZIP58: contenuti nuovi delle tre casse, serie Argento, Loggia della bandiera, Salone delle Feste e collezione Colle, probabilità dichiarate per ogni premio a sorte
- `9b314dde` 24/12 · ZIP59: Pacchetto Completo, quindici reazioni, casse che si aprono toccandole, reazioni e chat da ogni pagina delle partite, account di prova con tutto aperto e fuori dalle classifiche
- `f26b7c22` 25/12 · ZIP60: ruota, ricompense, deposito, Pass e Negozio con i colori originali; Compra tutto; Stagione 1; probabilità solo prima dell'acquisto
- `803f0419` 26/12 · REV6: casse senza doppioni e nuova apertura, classifiche e statistiche Multiplayer, Social e riquadri ordinati, grafici dei sondaggi, scena d'apertura, testi legali, Live allungato, prove e documenti
- `0585801e` 27/12 · REV7 (punto fermo): casse mostrate solo all'apertura e quotate dal server, pagine del Club complete, registro unico delle partite valide, tornei e sfide interne, premi ai primi dieci club

### 6. Negozio, acquisti e pagamenti (7)

- `4a2a8ef9` 23/12 · ZIP57: Negozio, premi e profilo più scuri e leggibili: deposito diviso per stato, traguardi con il passo successivo, prima gli oggetti posseduti, animazioni da guardare prima, apertura delle casse con luci diverse per rarità
- `2ea69bb6` 24/12 · ZIP58: Negozio ridisegnato con sala di prova dell'avatar, anteprime condivise corrette, Deposito premi in cinque stati, bacheca e nuovo Trofeo della Prima Legislatura
- `a4abc101` 24/12 · ZIP59: via il grande cerchio da ogni pagina, Home iniziale compatta, Negozio e pagine della Home in marrone, barra e pagine del Multiplayer con numeri e andamento
- `f86cf694` 25/12 · ZIP59: Negozio e Profilo a 320 px in ogni lingua, rapporto delle prove, versione 20261225-3
- `6053e2f9` 25/12 · ZIP61: pagina «Compra tutto», probabilità prima di ogni pagamento, casse con stati chiari, Pass oro e argento, scheda Ruota e ricompense
- `de5c94c3` 25/12 · REV4: acquisti e casse, Ruota, Multiplayer e club, incarichi, social, immagini del profilo, traduzioni
- `bf234223` 28/12 · REV9: bundle delle modalità, apertura senza bandiera, Pass Stagione 2 e stagioni precedenti, invito al Pass

### 7. Pubblicità e consenso (1)

- `7744974b` 20/12 · ZIP49 Prompt 2 (checkpoint): www rigenerata dalle sorgenti

### 8. Account, profili e salvataggi (13)

- `922f817d` 19/12 · Prompt 1 (checkpoint): collegamento account veritiero con archivio pieno, regole di backup Android (solo sito di prova)
- `ce74af0a` 20/12 · Fase 1 (checkpoint): sessione nel deposito sicuro (Keychain/Keystore) con rotazione, archivio completo della carriera, scollegamento verificato (solo sito di prova)
- `906499ae` 20/12 · ZIP49 Prompt 1 (checkpoint): revoche offline affidabili, sessione senza corse tardive, validazione completa dei backup (solo sito di prova)
- `e3a342ba` 20/12 · ZIP49 Prompt 1 (checkpoint): www rigenerata dalle sorgenti
- `f1a81041` 22/12 · ZIP52 (checkpoint locale): partita in corso che spariva: sessione rinnovata davvero e senza corse, turno sempre riconfermabile, elenco completo, live con tempo per rientrare; mappa della Home; check-load
- `db879caa` 22/12 · ZIP52 (checkpoint locale): salvataggi senza la decompressione inutile (pulsanti a 4×), wizard leggibile in carriera e Multiplayer, avversario e schede della partita, tabella di Persone, inglese completo, check-load, schermate prima/dopo e rapporto QA
- `0e6a6842` 22/12 · Fase 2: profilo con deposito e traguardi, Negozio ridisegnato, Salva con nome e nota, Carica partita e Account separati, accredito degli acquisti riservato a una sola carriera, accesso alle modalità, testi inglesi e verifiche
- `e1184d45` 22/12 · Fase 3: profilo pubblico separato dal nome di accesso, Pass sul server con XP, missioni, diritti e premio ripetibile, simulazioni e verifiche
- `843cc19c` 22/12 · Fase 3: profilo pubblico e Politicando Pass nel gioco, 30 premi Premium e 15 gratuiti con capi e oggetti disegnati, missioni, ricompensa bonus, volti e schede dei giocatori nel Multiplayer, Pass nel Negozio, testi inglesi e verifiche
- `48ab55cc` 22/12 · Account e Carica partita: tavolozza calda, spiegazione dei pulsanti spenti, «Chiudi»; schermate di Negozio, Profilo, Pass e Deposito aggiornate
- `17695135` 23/12 · ZIP57: Promozione del giorno: una sola al giorno per account, decisa dal server, con il Pass davanti e i prezzi dello store; un annuncio al massimo dopo una partita Multiplayer conclusa
- `a8bb6c8a` 24/12 · ZIP58: via le fotografie di sfondo da schermata iniziale, Home, Account, Salvataggi, Loghi e testate; incisione da carta valori, emiciclo tricolore, superfici antracite e prova di regressione
- `1a1e08d5` 25/12 · ZIP59: Home iniziale riportata al layout precedente (senza cerchio, senza riquadro dietro ai gruppi), salvataggi di trent'anni più leggeri, prove aggiornate

### 9. Grafica, UI/UX, animazioni e asset (27)

- `1f398caa` 10/12 · Cariche negli scenari, costi unificati, Home del potere, sezione Paese, Diplomazia, catene tra motori (solo sito di prova)
- `b12a4718` 15/12 · Completamento Master Upgrade: palette originale, pulsanti, pagine, animazioni, vita personale (solo sito di prova)
- `dca3037f` 15/12 · Master Upgrade, giro finale: azioni della Home, grafici interattivi, animazioni, palette, overflow (solo sito di prova)
- `52bc39b4` 15/12 · Master Upgrade, quinto giro: Attuazione completa, grafici di Leggi, limiti settimanali delle attività, gesti dei personaggi, misure mobile e QA (solo sito di prova)
- `34969830` 17/12 · Master Upgrade, Prompt 4 (grafica, UX, prestazioni, piattaforme, notifiche push): completamento (solo sito di prova)
- `5b752bd1` 20/12 · ZIP49 Prompt 2 (checkpoint): tutorial a 22 passi, avatar nelle primarie, ciclo di vita pubblicità (MREC, avvio con ripetizione, metriche locali) (solo sito di prova)
- `27165cfd` 21/12 · ZIP50 Prompt 2+3: www rigenerata dalle sorgenti
- `50970806` 21/12 · ZIP52 (checkpoint locale): avatar (cappelli, abiti, accessori), incarichi chiusi con l’uscita dal partito, legami personali (serate con gli amici che restano), avvio entro il limite, etichetta delle proteste in inglese
- `fd707132` 22/12 · Anteprime vere degli oggetti, schede con luogo e regole d'uso, scene di esito distinte con i dati del motore; Profilo, Pass e Negozio più chiari; fine del mandato legata al calendario reale
- `27f3c272` 22/12 · Dialoghi una battuta alla volta: volto, nome e ruolo di chi parla, avanti e indietro, scelte dopo le battute, reazioni che non si ripetono; avvisi che non restano sopra il testo
- `7197ccc1` 22/12 · Movimento dell'interfaccia: le entrate valgono per ciò che appare, un ridisegno non le ripete; niente luci senza fine; un solo segno per i pulsanti al lavoro
- `bd04b08b` 22/12 · Informazione: prima pagina, archivio con ricerca e filtri, articoli nuovi, letti e archiviati, un titolo si stampa una volta sola; avvisi uno alla volta con storico; Home: le candidature con il volto salvato, stato, lista, data e passo successivo
- `5b5ec6fc` 23/12 · ZIP56: pagine del gioco ridisegnate (Home con le sedi, Finanze a tre casse, Elezioni, Candidatura, Campagna, Governo, Partito, Carriera, Territori, Quirinale, mandato europeo), avviso settimanale compatto, notizie senza titoli doppi e con una pagina di arrivo
- `13354e0f` 23/12 · ZIP56: scene del Paese con lo standard del Talk Show, inquadrature senza teste tagliate, volti e nomi coerenti, persone in scena leggibili sul telefono; coda ordinata degli avvisi; giro periodico leggero per ricerca e notifiche; Profilo rifinito
- `70c04f5a` 23/12 · ZIP57: Scene con i nomi sotto la persona giusta, braccia e mani corrette in tutti i gesti, testa sempre nell'inquadratura, scheda in mano a chi vota; icone allineate ai testi; voti aperti compatti nella Home
- `2beb0907` 24/12 · ZIP58: scene di piazza, incarichi conclusi e date in ogni lingua anche a fine carriera
- `7f465fdf` 25/12 · ZIP59: misura delle scene, una per volta, con le tre impostazioni di movimento
- `e44c66ac` 25/12 · ZIP60: le 23 reazioni si muovono ovunque, riprendono da dove erano e si rivedono con un tocco; medaglie con il simbolo in primo piano; Frecce Tricolori con ogni scia legata al suo aereo; via gli ultimi fondi blu del Multiplayer
- `3431287c` 25/12 · ZIP61: scene di Società e istituzioni con persone, costi, rischi, pausa ed esito; Rivoluzione con ultima decisione, reazioni e strade diverse; cerimonie con una scelta
- `0d28280f` 25/12 · ZIP61: asset Blender e registro delle icone: casse con apertura in sette momenti, sfondi, stanze, ingressi e vittorie del profilo, reazioni, scene delle modalità speciali e di Società e istituzioni, palco e rilievi per creare il partito, marchi dei social; icone uniche delle quattro risorse in tutte le pagine; catalogo e controllo
- `edf41a15` 25/12 · Toglie dal repository i compilati di Python
- `92d25c99` 25/12 · Video TikTok: aperture nuove, scene Blender, riprese del gioco, musica originale e montaggio
- `d67ff22e` 25/12 · Video TikTok: inquadrature, tempi delle scritte e chiusura definitivi
- `986da4f5` 25/12 · Video TikTok, revisione 2: aperture nuove, schermi veri nelle scene, novità in evidenza, audio uniformato
- `b93408e3` 26/12 · Video TikTok, revisione 2: ritocchi finali, sfidanti sotto il punteggio, controlli
- `bd34c484` 26/12 · REV5: ingresso delle pagine senza vecchia grafica, coriandoli solo per le vittorie, Ruota v4, Presidenziale e apertura dopo l'acquisto, club completi, sondaggi comunali veri, testi social, salvataggi di 30 anni, lingue, prove e documenti
- `e062a201` 27/12 · UI, avvio, Pass e ricompense: barra del Multiplayer, bandiera a ogni avvio, Pass più ordinato e barra tricolore, premio del giorno da riscattare con raddoppio, probabilità legate al singolo acquisto, loghi riscritti dal server, variabili di Production

### 10. Avvio e schermata iniziale (5)

- `070dd5c7` 22/12 · Stili e testi delle otto larghezze, pacchetto web ricostruito, bilancio del codice di avvio a 5,95 MB
- `e4d1c1d1` 25/12 · ZIP61: settimane, avvio e fine delle partite in una sola scrittura, giri periodici ripetibili e controllabili, gettoni della Ruota legati alla richiesta
- `01a4547d` 26/12 · REV6: avvio dell'app senza lampo bianco (fondo della scena già nella schermata di sistema e sotto la pagina), con controllo
- `d6fac49b` 27/12 · REV7: apertura con il salone più grande e profondo e la bandiera italiana in tessuto, casse a pagamento chiuse nei Paesi che le vietano, avvio nelle cinque lingue
- `6afd9d97` 27/12 · REV7: avvio senza schermi vuoti su Android e iPhone, consenso dopo l'apertura, documento delle prove finali

### 11. Lingue e traduzioni (14)

- `73b53843` 20/12 · Regressione finale: traduzioni inglesi mancanti, portale con il deposito della sessione, elenco plugin nativi (solo sito di prova)
- `ac87b26a` 20/12 · Regressione finale: www rigenerata dalle sorgenti
- `16c028ca` 22/12 · Ricerca delle traduzioni inglesi indicizzata (stesse traduzioni, oltre tre volte più veloce); prova delle pagine dell’account a tre browser per volta; timbro 20261222-5
- `4649d2ae` 22/12 · Impostazioni in gruppi chiari con stato e significato di ogni scelta; francese, spagnolo e russo attivi con schermate essenziali controllate, traduzione dei soli testi visibili, avviso senza rete o a quota esaurita; inglese completo dei testi nuovi; finestre del menu che restano dove stavi leggendo
- `27282cc5` 22/12 · Pacchetto web: moduli nuovi
- `2eac4df0` 23/12 · ZIP56: francese, spagnolo e russo per le pagine nuove, inglese completo, termini e informativa su chat, casse, classifica e acquisti
- `6f5bd78f` 24/12 · ZIP58: francese, spagnolo e russo tradotti sul posto in tutte le pagine (carriera, Multiplayer, Pass, Negozio, casse, account, salvataggi), area amministrativa in cinque lingue, scene e notte elettorale non si fermano più con Elezioni aperta
- `cb732e05` 24/12 · ZIP58: cartelli e cori delle proteste tradotti interi in ogni lingua, elenchi di alleanze lunghi, prove aggiornate
- `b33ac336` 24/12 · ZIP58: la lingua scelta non si perde più se un file del dizionario non arriva, ultimo testo di fine carriera
- `a82201ba` 25/12 · ZIP59: ultime frasi nelle cinque lingue, nessun annuncio automatico nella Carriera Multiplayer, misura delle scene
- `d096698c` 25/12 · ZIP60: tutti i testi nuovi in inglese, francese, spagnolo e russo
- `30e42673` 25/12 · ZIP61: testi nuovi in inglese, francese, spagnolo e russo; il lettore dei testi salta le espressioni regolari dentro i modelli; prova del tocco sulla ruota
- `0e1d6caf` 27/12 · REV7: circa 1.800 frasi tradotte a mano in francese, spagnolo e russo (vita personale, attuazione, organizzazione, enti locali), segnalazioni dei club, testi legali, verificatore Google allineato, documenti di pubblicazione
- `ca129c76` 27/12 · REV7: scheda scelta sempre in vista nelle lingue lunghe, parole con il trattino al posto dei tagli, tappe del referendum e testo del quorum in cinque lingue

### 12. Backend, Worker, API e database (2)

- `36110cc1` 25/12 · ZIP61: la riconciliazione D1 chiede solo alle tabelle che esistono; i sorgenti Blender non si pubblicano
- `f450d7f9` 25/12 · ZIP61: esito della migrazione 0033 su TEST e numero dei sorgenti Blender

### 13. Android, iOS e plugin nativi (2)

- `85fca0c0` 07/12 · iOS 1.0.6 (build 8)
- `b2a13308` 24/12 · ZIP57: spunta della scheda scelta lontana dal testo; schermate di Android e dei riquadri prima e dopo

### 14. Sicurezza, privacy e conformità (5)

- `80a7c699` 23/12 · Termini di utilizzo: Multiplayer, chat, casse e acquisti (italiano e inglese)
- `5c50e1fc` 23/12 · ZIP56: termini, probabilità della Cassa Argento come nella pagina delle casse
- `c5e7c8d7` 23/12 · ZIP57: mini-mappa delle regioni toccabile sul telefono, privacy con i loghi del Multiplayer e la promozione del giorno, frasi inglesi mancanti, prove allineate ai colori del Negozio
- `06cad379` 24/12 · ZIP58: termini delle casse corretti, riquadro del programma a 320 px, audit responsive completabile a pezzi, simulazione economica con le casse nuove, prove più solide
- `47936326` 29/12 · REV10: sicurezza dell'account, Gran Gala nelle Casse, monete dei fondi, classifica stagionale, correzioni Android e AAB 1.0.19 (21)

### 15. QA, prestazioni e test (49)

- `cc3b4bdb` 09/12 · Evoluzione: livello civico, Cruscotto delle conseguenze, composizioni diverse per pagina e movimento dell'interfaccia (solo sito di prova)
- `c45667cb` 10/12 · Correttivo e completamento dell'evoluzione (solo sito di prova): navigazione, modalità, Test Lab, Cruscotto, movimento
- `c9b1555e` 11/12 · Consolidamento e controllo qualità dell'evoluzione (checkpoint intermedio, solo sito di prova)
- `cc767623` 14/12 · Documentazione: stato consolidato del progetto, cronologia di commit e deploy, traduzioni misurate (solo documenti)
- `feeb9919` 20/12 · Regressione finale: esiti nel rapporto QA (§6s)
- `12149234` 21/12 · ZIP49: esiti della regressione finale nel rapporto QA (§6w)
- `92d3715c` 22/12 · ZIP52: rapporto QA, passi obbligati prima del deploy
- `c2156227` 22/12 · Testi inglesi di mappa della Diplomazia, Pass, salvataggi e scene dei regimi; accesso da un dispositivo nuovo nella prova del premio di benvenuto; timbro 20261222-4
- `94c83e4f` 22/12 · Documento finale della master upgrade di dicembre: esiti di regressione, compilazioni e rischi residui
- `ae4a5e6b` 22/12 · Sito TEST: rotte di Pass, premi e profilo aperte all'app Android di prova (ognuna con il proprio accesso con account); Multiplayer e resto ancora dietro la password
- `c4a57970` 22/12 · Mandati: la fine del mandato segue il calendario reale del luogo (il seggio non si chiude più prima del voto)
- `c4648365` 22/12 · Versione 20261222-6 con pacchetto web e portale ricostruiti; comandi npm dei controlli nuovi
- `fe23627f` 22/12 · Otto larghezze da 320 a 1440 controllate: schede di Informazione su righe intere, pulsanti delle attività leggibili a 320, fasi nazionali senza sovrapposizioni, controlli da 44 punti su telefono; nuovo check:widths
- `db6dc847` 22/12 · Rapporto ZIP54 con checklist, funzioni delle cariche verificate (check:office-flows), indice delle schermate, Multiplayer e notifiche documentati
- `45eebd3d` 22/12 · Rapporto ZIP54: versione 20261222-7
- `601576f8` 22/12 · Rapporto ZIP54 completo con pubblicazione su TEST; schermate alle otto larghezze aggiornate; prove allineate alle modalità bloccate
- `d03e33bb` 23/12 · Prova della ricerca Multiplayer: parametri numerati tradotti come su D1, errore dell’audit ZIP55 riprodotto e chiuso
- `6a18d007` 23/12 · ZIP55 completo: rapporto, indice delle schermate, segnalazioni leggibili nell'area riservata, ultimi testi inglesi; versione 20261223-2 con pacchetto web e portale ricostruiti
- `040dd295` 23/12 · Rapporto ZIP55: pubblicazione su TEST, migrazione 0023 e controlli
- `8b7b15e2` 23/12 · Rapporto ZIP55: seconda pubblicazione su TEST con i premi corretti
- `3385b2ed` 23/12 · ZIP56: prove aggiornate (mandato fino al voto, illustrazioni fuori dal contrasto dei grafici), termini della Cassa Argento, stato delle notifiche, indice delle schermate
- `12da1e59` 23/12 · ZIP56: rapporto con tabella richiesta, stato, intervento, prova e schermate
- `1e04943f` 23/12 · ZIP56: esito della pubblicazione su TEST
- `dcc32809` 23/12 · ZIP57: prove rimaste rosse rese solide (budget dell'avvio, indipendenti su venti carriere, prove delle uscite dai sondaggi senza arrotondamento, premio di benvenuto solo alle build autorizzate)
- `3a412cdb` 23/12 · ZIP57: Navigazione più rapida: risposta al tocco in un fotogramma, pagina scritta una volta sola, parti fuori schermo disegnate subito dopo, ingresso mai interrotto dai dati in arrivo; aloni delle luci e righe KPI non più tagliati; misura e prove dedicate
- `822bbc8c` 24/12 · ZIP57: frasi inglesi mancanti, prove che aspettano i moduli arrivati dopo e limite del salvataggio aggiornato
- `e0edf756` 24/12 · ZIP57: prove dell'ingresso pagine, degli avvisi, dei percorsi del Worker e del realismo dei sondaggi riallineate
- `2282602b` 24/12 · ZIP57: la prova del calendario si può dividere in fette
- `937afba3` 24/12 · ZIP57: la prova del cambio lingua si chiude dopo il risultato
- `2d7f92d1` 24/12 · ZIP57: rapporto completo
- `6665deb3` 24/12 · ZIP57: pubblicazione su TEST nel rapporto
- `5f37c5d7` 24/12 · ZIP57: rapporto, Menu ed Elezioni → Nazionali
- `325b074c` 24/12 · ZIP57: seconda pubblicazione su TEST nel rapporto
- `fe664e73` 24/12 · ZIP58: contratto delle e-mail di recupero in prova, inviti e Negozio allineati alle prove, inglese delle etichette delle anteprime
- `28cfba74` 24/12 · ZIP58: causa della build dei rami circoscritta (dashboard Cloudflare), prestazioni confrontate con ZIP57
- `e2220a64` 24/12 · ZIP58: rapporto finale, schermate di menu e proteste, pubblicazione su TEST
- `5df3072d` 25/12 · ZIP59: rapporto di consegna, stato di TEST e di Production
- `1ef2ea98` 25/12 · ZIP60: versione 20261225-4, giro ogni minuto delle partite Live documentato per TEST e Production
- `7a8ea885` 25/12 · ZIP60: controllo di pubblicazione allineato ai due giri del sito di prova
- `b30e5804` 25/12 · ZIP60: prove più affidabili (ogni browser con la sua porta), testi e misure corretti a 320 px, versione 20261225-5
- `de083c03` 25/12 · ZIP60: rapporto delle prove completato
- `74533906` 25/12 · ZIP60: rapporto di consegna con il deploy su TEST
- `584adee1` 25/12 · ZIP61: testi degli incarichi composti a parti intere; prova delle probabilità della cassa del Pass; audit cumulativo, ruota, prezzi, lavori periodici, migrazioni e Multiplayer nei documenti; immagini prima e dopo; timbro 20261225-8
- `93990d68` 25/12 · ZIP61: rapporto di consegna, nota di coerenza ZIP60 e collaudo con due account
- `b6991777` 25/12 · REV4: la prova degli incarichi dello staff passa dalla conferma
- `9ac1e4a9` 25/12 · REV4: rapporto di consegna, audit e stato dei lavori
- `f95aec7e` 25/12 · REV4: esito dei lavori periodici su TEST e riferimento delle attività nei copioni
- `7f07fff6` 26/12 · REV5: esito della pubblicazione su TEST nel rapporto
- `ebff11cd` 26/12 · REV6: rapporto di consegna, checklist di pubblicazione e cronologia aggiornata
