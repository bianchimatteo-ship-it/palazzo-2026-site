# Consegna REV5 — Audit totale, correzioni e collaudo (26/12/2026)

## 1. Commit, ramo e pubblicazione

| | |
|---|---|
| Ramo | `feature/inmobi-integrazione`, PR n. 8 aperta e **non unita** |
| Commit iniziale | `b93408e3` |
| Commit finale, pubblicato su TEST | `bd34c484` (quello successivo aggiorna solo questo rapporto) |
| Versione del gioco | `20261226-1` |
| TEST | https://politicando-test.bianchimatteo657.workers.dev (con password), versione `fbca4319-93fa-4a94-85a0-0788d864f588` |
| Database di TEST | `politicando-accounts-test`, `cab5333f-c324-4818-98b1-a77dfed32306`, migrazioni fino alla 0035: REV5 non ne aggiunge |
| Production e `main` | invariati: Production `393bff42-ef48-46f4-9b7d-da75aa9cae0a`, `main` `7cfc6f67` |

**Stati**: **PASS** provato con Chrome e servizio locale; **FAIL** fallito; **TIMEOUT** tempo scaduto; **BLOCKED** non eseguibile da qui; **SKIPPED** non eseguito per scelta, con il motivo.

Alla richiesta non erano allegate immagini.

## 2. File modificati

Elenco completo: `git diff --stat b93408e3 HEAD`. La maggior parte dei file cambia solo per il numero di versione nelle importazioni; `www/` è la copia costruita del gioco. Quelli cambiati davvero sono qui sotto.

I gruppi: navigazione e cache (`app.js`, `lazy-views.js`, `warm-up.js`, `sw.js`, `main.js`), celebrazioni (`confetti.js`, `outcome-scene.js`), Ruota e casse (`wheel.js`, `chests.js`, `worker-chests.js`, `shop-*.js`, `chest-scene.js`, `shop-pages.css`), club (`club-rules.js`, `worker-mp-club-goal.js`, `worker-mp-clubs.js`, `mp-clubs.js`), salvataggi (`parliament-engine.js`), sondaggi (`campaign-engine.js`, `vote-types.js`, `vote-types-view.js`), social (`social-rules.js`, `social-engine.js`, `social-page.js`), lingue, prove e documenti.

## 3. Problemi trovati, cause e correzioni

Tabella completa con cause e prove: [audit-cumulativo.md](../audit-cumulativo.md), sezione REV5. I principali:

| Problema | Causa | Ora |
|---|---|---|
| Entrando in una sezione si vedeva per un istante la vecchia grafica | la pagina si disegnava prima che codice, stile e immagini fossero pronti; la cache mescolava versioni | la pagina precedente resta finché la nuova è pronta; ogni file è legato alla sua versione |
| Tre tocchi su «Negozio» a rete lenta aprivano tre negozi sovrapposti | ogni tocco ne creava uno mentre il codice arrivava | se ne crea sempre uno solo |
| Sondaggi comunali senza i candidati veri, niente ballottaggio | «Per tipo di voto» non leggeva le candidature della carriera | candidati, liste, coalizioni e ballottaggio della campagna in corso |
| In alcune sfide locali le quote non facevano 100 | le liste di chi si alleava o si ritirava restavano da sole | le liste seguono il loro candidato |
| Coriandoli per esiti che non erano vittorie | celebrazione legata alla fine della scena, non all'esito | solo vittorie vere, una volta |
| Premi alti della Ruota troppo rari | pesi della tabella precedente | tabella v4, con le frequenze scritte in [ruota-politicando.md](../ruota-politicando.md) |
| Cassa Presidenziale povera per chi aveva già gli oggetti; a 320 px usciva di lato | valore fisso; colonne che non si stringevano | quattro oggetti e quattro risorse, sempre; pagina intera a ogni larghezza |
| Dopo l'acquisto la cassa andava cercata | nessuna apertura automatica | si apre appena l'acquisto è verificato; se si chiude prima, resta nel Deposito |
| Club senza richieste di ingresso né obiettivo comune | funzioni mancanti | richieste, risposta di chi guida, obiettivo della settimana con premio a chi ha giocato |
| Chiudendo la prima settimana subito dopo l'avvio, la «Rassegna stampa» poteva restare vuota | il giornale si disegnava prima dell'arrivo del suo codice, e poi non si aggiornava | si aspetta il codice; se tarda, si vede comunque che cosa è cambiato |
| Nomi di partito tagliati nei sondaggi, anche su computer | una riga sola, a larghezza fissa | il nome va a capo a ogni larghezza |
| Parole italiane in inglese e nomi di partito tradotti in russo | elenchi non riconosciuti dal dizionario; righe del dizionario russo | tradotti; i nomi ufficiali restano invariati |
| Dopo trent'anni di carriera due salvataggi superavano il limite di 4 MB | la cronaca del Parlamento scriveva due volte la stessa origine e conservava codici di dossier chiusi | cronaca più leggera, niente di visibile cambia; quattro carriere di 30 anni sotto il limite |
| Su tablet, nella pagina del Paese, un'etichetta usciva dal riquadro | colonna troppo stretta | va sotto il numero |
| «Genera testo per me» dava testi ripetuti | poche frasi, senza i fatti della carriera | testi per tipo, tono e tema, modificabili, mai pubblicati da soli |

## 4. Funzioni già corrette, verificate di nuovo

| Voce | Esito | Prova |
|---|---|---|
| MP-10, due pause per partita | PASS | `check-mp-timing` |
| BILLING-01, elenco autorizzato e interruttore insieme (Google e Apple) | PASS | `check-sale-locks`, `check-billing-worker`, `check-billing-apple` |
| MEGA-01, possesso dei componenti, del Pass e dei giorni Ad-Free | PASS | `check-mega-bundle` |
| MEGA-02, consegna completa o ripetibile | PASS | `check-mega-bundle`, con errori simulati a metà |
| MP-01…MP-06 | PASS | `check-mp-recovery`, `check-cron`, `check-mp-career-server` |
| RW-01, RW-02 | PASS | `check-wheel` |
| QA-01, porte e tempi delle prove | PASS | `check-harness` e le prove sulla porta 8791 |
| Pubblicità: Ad-Free spegne banner, interstitial e MREC, i premiati restano; Multiplayer senza annunci | PASS nel codice | gruppo pubblicità della regressione |

## 5. Prove

**Tutto ciò che è eseguibile da questo computer è stato eseguito.** Le percentuali non si usano: accanto a ogni gruppo c'è quanti sono.

Su quale codice:

- **Codice pubblicato**: tutte le 393 suite di logica e 35 suite nel browser (lingue, caricamento, salvataggi, Multiplayer, Negozio, casse, club, sondaggi, social, navigazione).
- **Poche ore prima**: le 219 suite nel browser al completo e le prove lunghe. Dopo di loro sono cambiati solo testi, dizionari, traduttore e, per calendario, sondaggi e monarchia, anche piccole correzioni di stile e la cronaca del Parlamento.

| Gruppo | Eseguite | PASS | FAIL finali | Ambiente |
|---|---|---|---|---|
| Suite di logica, server, dati e lingue | 393 | 393 | 0 | Node, database locale vuoto |
| Suite nel browser | 219 | 219 | 0 | Chrome, giochi e server locali |
| Prove lunghe | 6 gruppi, qui sotto | 6 | 0 | Node e Chrome |
| Prove con persone, telefoni o store veri | 0 | – | – | BLOCKED, sezione 8 |

Tempo di calcolo dell'ultimo giro: 108 minuti per la logica, 185 per il browser, con più prove insieme.

Prove lunghe:

| Prova | Comando | Esito | Durata |
|---|---|---|---|
| Quattro carriere di 30 anni, quattro di 5 | `node scripts/check-long-run.mjs` | PASS, salvataggi da 3.348 a 3.854 KB sotto il limite di 4.000 | circa 80 min di calcolo |
| Calendario elettorale su più anni, in tre parti | `node scripts/check-calendar-years.mjs` | PASS | circa 55 min |
| Coerenza fra sondaggi ed elezioni, sei tipi di voto | `node scripts/check-poll-election-consistency.mjs` | PASS | circa 53 min |
| Ogni comando del gioco premuto: tre carriere e Multiplayer | `node scripts/check-every-control.mjs` | PASS: 1.651 comandi in carriera e 65 in Multiplayer, nessuno rotto, nessuno muto | 10 min |
| Schermi | `check-responsive`, `check-widths`, `audit-responsive-ui` | PASS: 996, 800 e 1.307 schermate | 36 min |
| Inglese, sei carriere, pulsanti premuti | `node scripts/audit-i18n-ui.mjs` | PASS: oltre 600.000 testi, nessuno in italiano | 33 min |
| Cambio lingua a partita aperta, quattro parti | `node scripts/check-language-live.mjs` | PASS: 143 schermate | 9 min |

**I 20 percorsi richiesti** (durata: somma delle prove del percorso):

| N. | Percorso | Esito | Durata | Prove |
|---|---|---|---|---|
| 1 | Navigazione fra tutte le sezioni | PASS | 8 min 21 s | `check-navigation`, `check-page-arrival`, `check-page-entry`, `check-ui-sections`, `check-page-flash`, `check-every-control` |
| 2 | Cache del browser e Service Worker | PASS | 1 min 25 s | `check-service-worker`, `check-cache-ui`, `check-double-open`, `check-build-stamp` |
| 3 | Animazioni, anche dopo interruzioni | PASS | 4 min 35 s | `check-country-motion-ui`, `check-scene-motion`, `check-scene-ui`, `check-activity-scenes-ui`, `check-floor-ui`, `check-redraw-motion`, `check-ui-motion`, `check-confetti`, `check-outcome-scenes` |
| 4 | Ruota: rotazione, premio, storico | PASS | 0 min 34 s | `check-wheel`, `check-wheel-ui` |
| 5 | Casse: acquisto di prova, apertura, premi | PASS | 0 min 53 s | `check-chests`, `check-chests-ui`, `check-casse-ui`, `check-odds-gate`, `check-deposit` |
| 6 | Acquisti: verifica, ripristino, rimborso (store simulati) | PASS | 0 min 44 s | `check-billing-client`, `check-billing-worker`, `check-billing-apple`, `check-billing-storekit`, `check-sale-locks`, `check-shop-ui`, `check-mega-bundle`, `check-mega-ui` |
| 7 | Ad-Free e pubblicità | PASS | 0 min 33 s | `check-ads-killswitch`, `check-ads-states`, `check-ads-mrec`, `check-banner-home`, `check-banner-layout`, `check-funds-ad`, `check-appodeal-safety` |
| 8 | Club: crea, richiedi, accetta, esci, classifica, obiettivo | PASS | 0 min 13 s | `check-mp-clubs`, `check-club-membership`, `check-clubs-ui`, `check-club-season` |
| 9 | Multiplayer con due account in locale, ricarico compreso | PASS | 4 min 15 s | `check-mp-rooms-ui`, `check-mp-career-ui`, `check-mp-career-server`, `check-mp-recovery`, `check-mp-timing`, `check-mp-equal-start`, `check-mp-every-control` |
| 10 | Amici, tornei, inviti e codici | PASS | 1 min 53 s | `check-multiplayer-friends`, `check-multiplayer-friends-ui`, `check-mp-lobby`, `check-mp-lobby-ui`, `check-mp-social-ui` |
| 11 | Classifiche e stagioni | PASS | 0 min 13 s | `check-season-history`, `check-season-history-ui`, `check-season-one`, `check-season-prizes`, `check-mp-ranking-sim` |
| 12 | Sondaggi comunali, candidature, coalizioni, ballottaggi | PASS | 2 min 42 s | `check-local-race`, `check-vote-types-ui`, `check-runoff-polls`, `check-runoff-rule`, `check-candidacy-routes-ui`, `check-coalition-elections` |
| 13 | Elezioni e risultati | PASS | 2 min 28 s | `check-elections`, `check-election-ui`, `check-election-night-ui`, `check-seat-allocation`, `check-election-counts` |
| 14 | Social: tutti i tipi di testo | PASS | 0 min 44 s | `check-social`, `check-social-ui` |
| 15 | Pass, livelli, premi, deposito, eredità | PASS | 0 min 37 s | `check-pass`, `check-pass-ui`, `check-pass-once`, `check-rewards`, `check-hub-ui` |
| 16 | Organizzazione, segreteria, ruoli, salvataggi | PASS | 3 min 07 s | `check-party-roles`, `check-posts-ui`, `check-management-ui`, `check-saves`, `check-save-ui`, `check-export-import`, `check-two-devices-sync` |
| 17 | Loghi e avatar | PASS | 3 min 31 s | `check-logo-matrix`, `check-logo-archive-ui`, `check-avatar`, `check-photo-avatar`, `check-profile-focus` |
| 18 | Cinque lingue e impaginazione | PASS | 15 min 33 s | `check-i18n-coverage`, `check-i18n-late`, `check-i18n-pages`, `check-language-flow`, `check-language-live`, `check-i18n-audit` |
| 19 | Schermi da 320 a 1440 px | PASS | 42 min 04 s | `check-responsive`, `check-widths`, `audit-ui-widths`, `audit-responsive-ui`, `check-layout-matrix`, `check-hscroll-menus` |
| 20 | Problemi già corretti in passato | PASS | 1 min 10 s | `check-mp-recovery`, `check-cron`, `check-harness`, `check-social`, `check-party-founding`, `check-weekly-report-once` |

I percorsi 6, 7 e 9 sono PASS con store, annunci e secondo giocatore **di prova**: con quelli veri sono BLOCKED.

**Prove fallite durante il lavoro, corrette e ripetute**

| Prova | Causa | Che cosa si è fatto |
|---|---|---|
| `check-double-open` (due controlli nuovi) | «Rassegna stampa» vuota alla prima settimana | corretto il gioco |
| `check-long-run` | dopo 30 anni due salvataggi oltre 4 MB | alleggerita la cronaca del Parlamento |
| `check-responsive` | etichetta fuori dal riquadro nella pagina del Paese, su tablet | corretto lo stile |
| `audit-i18n-ui`, `check-language-live`, `check-i18n-audit`, `check-evolution-i18n` | frasi italiane rimaste in inglese | tradotte; ai nomi propri riconosciuti si sono aggiunti «Lega Nord…» ed «Enzo Dalla Valle». Due regole nuove valgono per intere famiglie: le etichette con l'avanzamento («Controllo del territorio 48/65») e i titoli tagliati prima dei due punti o del punto |
| `check-multiplayer-friends-ui` | «Richieste inviate» ora sta in un riquadro che si apre | la prova apre il riquadro |
| `check-confetti` | la prova guardava prima della risposta del server | la prova aspetta la risposta |
| Tredici suite (tempi scaduti, browser chiuso) | computer sovraccarico, e batteria scarica dalle 8:00 alle 11:36 | ripetute da sole, tutte PASS, senza cambiare le attese |
| `check-program-ui` | la prova prendeva per italiano il nome del partito «Fare!» | nome aggiunto a quelli propri |

**SKIPPED**: `check-published-site` legge il sito pubblico, che REV5 non tocca.

**Copertura dei comandi**: 35 pagine, 115 percorsi del server (tutti con una prova) e 761 famiglie di comandi; 255 famiglie non hanno una prova dedicata: `check-every-control` preme quelle che compaiono nelle sue tre carriere; quelle che compaiono solo in altre situazioni non sono state premute una per una. Elenco in [inventario-funzioni.md](inventario-funzioni.md).

**Lingue**: inglese completo su tutto ciò che le prove hanno aperto. Ogni carriera però genera frasi diverse: in questo lavoro ne sono emerse ancora a ogni giro, quindi una frase rara in italiano resta possibile. In francese, spagnolo e russo sono pronte le schermate essenziali (circa 13 frasi su 100 del dizionario); il resto passa dal traduttore del sito, che qui non si è potuto provare.

## 6. Immagini e registrazioni

Tutte in `docs/qa/screenshots/rev5/`. Sono fotogrammi veri del gioco, con account di prova.

| Cartella | Contenuto |
|---|---|
| `transizioni/` | Negozio, Profilo, Multiplayer e Monarchia, prima e dopo: partenza, passaggio, arrivo |
| `animazioni/` | voto in aula, incontro, dibattito, notte elettorale, coriandoli: inizio, movimento, risultato |
| `casse-ruota/` | Ruota, casse e Pass in movimento; Presidenziale in tre lingue |
| `multiplayer/`, `club/` | partita, accordi, club, richieste, obiettivo, classifiche |
| `sondaggi/`, `social/` | comunali prima e dopo, regionali, politiche; testi generati e anteprima |
| `lingue/` | testi social in inglese, francese, spagnolo e russo |
| `pagine/` | pagine della carriera su computer e telefono |

## 7. Database e backup

Nessuna migrazione nuova: il registro di TEST è alla 0035, con zero istruzioni da eseguire. Prima della pubblicazione si è comunque fatto un backup aggiornato:

| | |
|---|---|
| File | `politicando-accounts-test-20261226-rev5b.sql`, nella cartella `backup-politicando-test` fuori dal repository |
| Dimensione e impronta | 63.091.881 byte, SHA-256 che inizia con `69dbafe7e6ee002d9b50` |
| Ripristino di prova | in un database locale: `integrity_check` ok, nessuna chiave esterna rotta, 115 tabelle di dati contate riga per riga |

**Dopo la pubblicazione** (26/12/2026, 12:25 UTC):

| Controllo | Esito |
|---|---|
| Versione attiva su TEST | `fbca4319-93fa-4a94-85a0-0788d864f588` |
| Sito, codice, API e file interni senza password | 401 |
| Righe delle 115 tabelle, prima e dopo | identiche |
| Lavori periodici sulla versione nuova | alle 12:30 UTC tutti e sei completati, nessun errore |
| Production | `393bff42-ef48-46f4-9b7d-da75aa9cae0a`, del 7/12/2026: invariata |
| `main` | `7cfc6f67`: invariato |

Le pagine dietro la password non sono state aperte sul sito: la password non è mia. Il contenuto pubblicato è stato provato in locale, file per file lo stesso.

## 8. BLOCKED: che cosa non si può provare da qui

| Prova | Che cosa serve |
|---|---|
| Due persone sul sito di TEST | la password del sito e due account; in locale le prove usano due account indipendenti |
| Due telefoni e due reti, fluidità su un telefono medio | telefoni veri |
| Acquisti, rimborsi e ripristini negli store | prodotti nelle Console e account di prova; le vendite restano spente |
| Annunci veri di Appodeal e InMobi | telefoni e pannelli delle reti |
| Premi dei club su una stagione vera | la fine della Stagione 1, il 27/01/2027 |
| AAB e IPA firmati | le firme del titolare |
| Traduzione con il servizio vero | la password del sito; la prova consuma la quota |

Procedure passo per passo: [collaudo-titolare.md](collaudo-titolare.md).

## 9. Che cosa deve fare il titolare

1. **Prezzi nelle Console**: le differenze fra listino e prodotti sono in [negozio-catalogo-prezzi.md](../negozio-catalogo-prezzi.md).
2. **Politicando Pass**: confermare l'identificativo proposto, `politicando_pass_premium`, prima di crearlo.
3. **Lingue**: far rileggere a madrelingua i gruppi elencati in [lingue-copertura.md](lingue-copertura.md).
4. **Finestra «Grazie»**: decidere se deve avere una data di fine.
5. **Production**: aggiungere gli orari `*/15 * * * *` e `* * * * *` quando si pubblicherà.
6. **PR n. 8**: il controllo «Workers Builds» fallisce per la configurazione nel pannello Cloudflare, non per il codice (vedi [build-cloudflare.md](build-cloudflare.md)).

## 10. Tornare indietro

Ripubblicare su TEST la versione `f7059db2-020c-46bb-9c9d-88f4472ba883` (REV4). Il database non cambia struttura: basta quella.
