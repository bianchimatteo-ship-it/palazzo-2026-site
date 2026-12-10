# QA — Evoluzione (non multiplayer), dicembre 2026

Screenshot in `docs/qa/screenshots/evolution/` (gate delle famiglie, Alternativa, Regime, scena di incoronazione, Società e istituzioni, Cruscotto delle conseguenze, Test Lab, studio del Director). Revisione visiva effettuata a 1280 px; a 390 px gli screenshot esistono ma sono stati controllati soltanto per lo scorrimento orizzontale (1280/390/320, `check-civic`).

Controlli (`npm run …`): `check:game-families`, `check:regime`, `check:director`, `check:test-lab`, `check-test-lab-ui` (script diretto), `check:civic`, `check:ui-motion`, `check:evolution-i18n`.

Verifica su dispositivo reale: **non eseguita**. Verifica FR/ES/RU: **non applicabile** (lingue non abilitate).

## Esito della regressione (10 dicembre 2026, codice finale)

- **Regressione completa: 56 controlli passati**; quattro sono falliti al primo giro e sono stati corretti e rilanciati, tutti passati: `responsive` (il test segnalava l'ellissi del titolo nella barra su computer, ora voluta), `i18n` (vedi sotto), `assets` (versione di `topbar.css` non uniforme alle altre), `simulation` (un solo fallimento, mentre giravano altri test in parallelo; non riproducibile: 3 esecuzioni successive passate e passa anche su Git; la causa non è stata individuata, quindi resta un'incognita dichiarata). `stage-ui` e `test-lab-ui` sono stati adeguati al nuovo predefinito dei movimenti e alla sidebar.
- **Bug trovato dalla regressione, presente nel commit precedente:** in inglese la voce del Director «Panoramica → Panorama» sovrascriveva «Panoramica → Overview» in tutto il gioco (la Home in inglese diventava «Panorama»). Risolto rinominando la voce di camera («Veduta d’insieme»). In `check-i18n` ho aggiunto «regime» alle parole che esistono anche in inglese.
- **`check-long-run` completo, sul codice finale** (7 carriere × 30 anni, modalità normale, export/import a ogni tappa, cartella di checkpoint nuova, senza riprese): **passato in 1603 s**. Dimensione massima dello stato **3593 KB** (`gamma/senatore` a 30 anni) con il limite di **4,0 MB** (la dichiarazione precedente a 4,5 MB è ritirata: la causa era l'accumulo dei mandati locali conclusi, ora compattati da `compactClosedInstitution`; stessa traiettoria 4108 → 3593 KB). Invarianti rispettate ogni trimestre, nessun `Math.random`, elezioni sempre in calendario, stato salvabile. Il civico resta a deriva zero in economia media.
- **Barra superiore e navigazione:** `check-navigation` (18 sottopagine raggiunte cliccando a 1280, 768, 390, 320 px; nessun duplicato; barra su una riga da 1100 px, comportamento di Git sotto). Confronto con Git a 320, 390, 768, 1024, 1366, 1440, 1920 px: 0 differenze fuori dalla fascia 1100–1360 px (dove l'originale andava a capo, per richiesta ora una riga).
- **Non eseguiti / non verificati:** prove su telefono reale; `build:www` (la copia Android `www` non è stata rigenerata di proposito, le novità sono solo per il sito di prova); lingue FR/ES/RU (non abilitate, coperture 0%); verifica visiva sul sito TEST (protetto da password: serve l'accesso dell'utente); screenshot a 320, 390 e 768 px della barra dopo l'ultima modifica (misure identiche a Git, ma non rivisti a occhio).

## Terzo ciclo (10 dicembre 2026)

Controlli nuovi: `check-role-events`, `check-mode-immersion`, `check-lab-commands`, `check-people-life` (persone, liste, ciclo delle leggi, vita personale, salvataggio) e il controllo dell'inglese esteso alle pagine nuove (`check-evolution-i18n`). Screenshot di verifica (Persone e liste, Attuazione, Vita personale, Test Lab, Home con fascia Regime) rivisti a 1280 px; a 390 px solo «Persone e liste».
Verifica su dispositivo reale: **non eseguita**. FR/ES/RU: **non applicabile** (non abilitate).


## Quarto ciclo (10 dicembre 2026): «Complete Gameplay & Experience Overhaul»

Screenshot reali in Chrome: `docs/qa/screenshots/evolution/ciclo4-*.png` (Home del sovrano, della corte, del vertice, dell'oppositore e del Presidente in crisi a 1280 e 390 px; mappa dei rapporti in Diplomazia; scelta della carica nella scheda dello scenario a 1280 e 390 px). Revisione visiva fatta su ciascuno.

**Controlli nuovi o aggiornati e passati:** `check-economy` (nuovo: regole del catalogo dei costi, addebito = prezzo mostrato, azioni gratuite davvero gratuite, un anno per ogni carica senza settimane bloccate, niente congressi nelle monarchie assolute, catene tra motori), `check-regime` (cariche: il sovrano è il giocatore, la corte non decreta, erede, oppositore, vertice), `check-navigation` e `check-more-menu` (sezione Paese, Diplomazia come voce principale), `check-ui`, `check-test-lab-ui` (Test Lab come destinazione separata), `check-evolution-i18n` (esteso a tutte le cariche, alla scheda degli scenari, alla Diplomazia e alla vita personale: **50.017 testi, nessuno in italiano**), `check-agenda-activities`, `check-activity-moves`, `check-gameplay`, `check-legacy`, `check-plan-treasury`, `check-rally-store` (aggiornati ai costi rivisti: leggono il prezzo dichiarato invece di un numero fisso).

**Regressione:** 291 controlli Node e 18 controlli in Chrome (lingue, responsive, Home su telefono, movimento, Test Lab, famiglie di gioco, immersione, persone e vita, Società, Diplomazia, wizard, poteri). Tutti passati, tranne questi:
- **Già falliti sul commit di partenza `ca8d32a0`** (stesso esito rieseguendoli lì): `check-cabinet`, `check-government`, `check-polls`, `check-leaders`, `check-rival-life`, `check-inmobi-native`, `check-published-site`, `check-welcome-reward`, `check-weekly-variety`, `check-i18n-offline` (censimento dei letterali del codice: circa 240 testi del Test Lab, del Director e di messaggi tecnici senza inglese; i **testi generati giocando sono ora a zero lacune**, prima no).
- **Corretto in questo ciclo:** in un evento delle persone «ottiene un seggio in parlamento» metteva in minuscolo anche Parlamento e Regione (e sfuggiva alla traduzione).
- `check-simulation` è fallito una volta durante la regressione parallela ed è passato rieseguito da solo.
- Fermati dal limite di tempo durante la regressione parallela (carico della macchina) e **passati rieseguiti da soli**: `check-calendar-scheduling`, `check-campaign-start`, `check-calendar-same-day`, `check-election-night-engine`, `check-poll-election-consistency`, `check-start`, `check-i18n` (53.087 testi, 0 in italiano). `check-national-poll-campaign-gap` fallisce anche sul commit di partenza.
- `check-calendar-years`: **passato** rieseguito senza limite di tempo (1.587 s; 8 carriere, 14 anni, 125 voti).

**Long run** (livello medio: 10 anni, 7 carriere, export/import a ogni tappa): **passato** sul codice finale (709 s). Lo stesso controllo sul commit di partenza fallisce (export/import non fedele degli impegni di un Comune): sul codice nuovo il difetto non compare più. Il long run completo a 30 anni non è stato rieseguito sul codice finale.

**Non verificato:** prove su telefono reale; FR/ES/RU (non abilitate: la pipeline è pronta ma non è stata eseguita); `build:www` (Android) non rigenerato.

## Quinto ciclo (10–11 dicembre 2026): «Master Evolution — completamento integrale»

**Screenshot reali in Chrome, acquisiti e guardati uno per uno** (`docs/qa/screenshots/evolution/ciclo5-*.png`):
- Home delle carriere alternative prima e dopo la correzione del timbro (sovrano, corte, vertice, gerarca, dirigente, oppositore, capo di Stato, crisi) a 1280, 820 e 390 px;
- barre «adesso» con grafico: Partito (1280, 390), Elezioni, Parlamento (1280, 390), Governo, Finanze, Territorio, Media (1280);
- Unione europea in Diplomazia (1280, 390) e, in dittatura, con programmi sospesi (820);
- politici degli altri partiti in Persone e liste, Attuazione con ministero e titolare, vita personale (1280);
- scena civica «Assemblea pubblica» (1280, 390) e il suo esito; scena del potere «La notte del colpo di Stato» e il suo esito con gli effetti sugli indicatori del regime (820); lanciatore delle scene del potere nell’Ordinamento (820);
- cinematica «Giuramento del Governo» in scheda statica (1280, 390).

**Difetto trovato con gli screenshot e corretto:** età dei figli negativa nella vita personale (hash con segno); i salvataggi già toccati vengono riparati.

**Controlli passati sul codice finale:** `check-test-lab` (65 comandi), `check-test-lab-ui`, `check-people-life`, `check-diplomacy`, `check-diplomacy-flags`, `check-regime`, `check-news`, `check-powers`, `check-scene`, `check-civic`, `check-director` (aggiornato il timbro nell’import dello script), `check-tutorial`, `check-tutorial-tasks`, `check-mode-immersion`, `check-economy`, `check-simulation`, `check-invariants`, `check-export-import`, `check-saves`, `check-navigation`, `check-service-worker`, `check-mobile-start` (Chrome a 375 px, tocchi emulati), `check-i18n-wizard`, `check-i18n-coverage`, `check-build-stamp`.
**Long run completo** (30 anni, 7 carriere, export/import a ogni tappa, invarianti ogni trimestre): **passato** sul codice finale (1.956 s, eseguito da solo; un primo tentativo in parallelo con altri controlli era stato fermato dal limite di tempo al 91–96%).
**Inglese:** `check-i18n` 54.281 testi, 0 in italiano; `check-evolution-i18n` 51.146 testi, 0 in italiano (corretti: testi della crisi di regime, elenco dei Paesi coinvolti in una crisi, etichetta accessibile delle barre).

**Non verificato:** prove su telefono reale (nessuna); FR/ES/RU (bloccate: sulla macchina mancano l’SDK di sviluppo e l’accesso al traduttore, nessuna traduzione inventata); `build:www` e build native non rigenerate (non richieste); la regressione completa di tutti i controlli Node non è stata rieseguita, solo quelli toccati da questo ciclo.

