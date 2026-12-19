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


## Sesto ciclo (11 dicembre 2026): «Final Consolidation & Quality Master Pass»

Ripreso dal punto di arresto (nessun audit ripetuto, nessuna modifica locale persa). Screenshot reali in Chrome (emulazione, **nessun dispositivo fisico**), guardati uno per uno.

**Avatar.** Copricapi (coppola, berretto di lana, borsalino, cilindro, cappellino, berretto da ufficiale, basco, feluca, diadema, corona) e abiti (alta uniforme, manto del sovrano, abito di corte) disegnati in busto e in scena. Causa reale del fallimento di `check-avatar`: (1) l’estrazione casuale non aveva probabilità per il nuovo campo `headwear` (crash), (2) firma e uid dell’avatar ignoravano il copricapo (due avatar diversi avevano la stessa firma), (3) testi italiani nell’editor inglese. Corretti i tre difetti; i conteggi del test ora derivano dal catalogo e ogni voce deve avere un’anteprima distinta. Vecchi avatar: firma invariata. Gli articoli premium restano nei pacchetti/entitlement esistenti (`accessories`). L’abito di corte mostrava i pantaloni: ora è una gonna lunga.

**Scene.** Scene del Paese (7 tipi) e cinematiche con protagonisti riconoscibili (avatar, nome, titolo, luogo, gesto per fase), sovrano con corona e manto, generale in uniforme; nuove cinematiche colpo di Stato e transizione. Saltabili; `prefers-reduced-motion` rispettato. Difetto preesistente corretto: folla con `fill="undefined"` (hash con segno). `check-country-scenes` nuovo.

**Coerenza delle forme di Stato.** Sotto monarchia assoluta, dittatura e giunta non si può più aprire una campagna «Politiche» (prima accadeva): guardia nello store e scheda «Nessuna elezione libera» nella Centrale elettorale. La fascia in alto non mostra più «Prossimo voto» né il grado di partito sotto un regime senza elezioni: mostra il ruolo nel regime e «<forma> · nessuna elezione libera». L’Ordinamento mostra che cosa la forma permette (Parlamento, Governo, partiti liberi, elezioni) con la stessa tabella che il motore applica.

**Video premiati.** Il video dei sondaggi è offerto solo se il vantaggio può applicarsi: serve un partito del giocatore attivo e una forma con partiti liberi (non in monarchia assoluta e dittatura, sì in monarchia costituzionale); altrimenti il pulsante è spento con il motivo. I vantaggi già guadagnati non si consumano sotto una forma senza partiti (attesa «forma-di-stato») e **nessuno resta bloccato per sempre**: dopo 26 settimane di attesa si chiudono, e la pagina lo dice (con quante settimane restano finché sono in attesa). Nessuna modifica a configurazioni pubblicitarie o commerciali.

**Restyling verificato a 1280/390/320.** Governo (barra «adesso» con didascalia non più tagliata; seconda fascia verde ridotta a striscia di stato; 23 righe di ministri diventate griglia compatta con grafico «Ministeri per partito», nota comune scritta una volta), Persone e liste (azioni possibili in griglia a due colonne, azioni bloccate in una riga «Non ora» con il motivo), Vita personale (stato spento con le quattro dimensioni), Attuazione (stato vuoto con le quattro fasi spiegate e collegamento alle leggi), Ordinamento, Test Lab (ricerca e categorie non più schiacciate in colonna; categorie scorrevoli su telefono).

**Grafici.** Osservatorio: nuovo «Intenzioni e risultati» (ultimo sondaggio nazionale prima del voto contro il risultato del partito, valori reali della carriera, periodo, unità e legenda). Governo: ministeri per partito. Le altre sezioni (Partito, Elezioni, Parlamento, Governo, Finanze, Territorio, Media) hanno il grafico della barra «adesso».

**Responsive.** Misura dello scorrimento orizzontale su Governo, Persone e liste, Attuazione, Sondaggi a 320, 360, 375, 390, 430, 768, 820, 1024, 1280, 1440: nessuno scorrimento della pagina (solo le righe di schede, che scorrono per costruzione). Difetto **preesistente** trovato da `check-safe-area-topbar` e corretto: con il testo ingrandito 1,3 la barra superiore sforava di 40 px a 1280 (data e settimana ora si restringono). Testi sotto 12 px nella barra «adesso» su telefono: corretti.

**Test aggiornati per difetti veri, non indeboliti:** `check-avatar` (conteggi dal catalogo + anteprime distinte + firma), `check-cabinet` (l’etichetta del premier simulato ha un nome generato dal ciclo precedente: l’asserzione ora verifica `primeMinister === 'simulato'` e che non sia una persona reale del dataset), `check-rewards` (offerta solo dove applicabile, attesa sotto forme senza partiti, chiusura dopo 26 settimane), `check-start-situations` (nessuna candidatura senza elezioni libere).

**FR/ES/RU.** Nessuna API e nessun SDK usati. Nuova pipeline locale `scripts/i18n-batches.mjs` (lotti salvati in `scripts/i18n-work/<lingua>/`, convalida con le regole di `i18n-translate.mjs` — segnaposto, glossario, cirillico, italiano residuo — rifiutati conservati e ripresi con `fixes.out.json`). Tradotti nella sessione: FR 5.470, ES 5.470, RU 5.108 frasi su 30.779 (17,8 % / 17,8 % / 16,6 %); il totale cresce con le frasi inglesi aggiunte in questo ciclo; quattro rifiuti (glossario «bilancio» → «budget», «candidatura» → «кандидатура»; «+Europa» non in cirillico → «+Европа») ripresi con `fixes.out.json`. Il lavoro è stato svolto da tre sottoagenti indipendenti (uno per lingua) a lotti da 120, poi fermati a checkpoint: ogni libro si carica, i rifiutati sono in `rejected.json` (FR/ES: nessuno; RU: 1 frase da rifare con `fixes.out.json`), ES/FR/RU hanno un lotto esportato aperto da riprendere (FR/ES `batch-0049`, RU `batch-0046`). Difetti noti: qualche nome di luogo o concordanza da rivedere in ES, il «il» italiano tollerato dalla convalida in FR se unico per frase, traduzione di «Bilancio» capitale poco uniforme. **Nessuna lingua abilitata**: `check-i18n-coverage` lo conferma. Checkpoint intermedio: il prossimo ciclo riparte da qui.

**Regressione completa (444 controlli, 4 esecutori in parallelo con porte fisse in serie).** Ogni fallimento è stato confrontato con HEAD (b5ea74ec) in un worktree separato; nessuna soglia è stata allargata.

| Controllo | Esito | Classificazione e intervento |
|---|---|---|
| `check-chart-contrast` | corretto | Le tracce e la linea di base delle barre «adesso» (nuove) erano contate come segni: ora sono struttura (`class="grid"`, `data-no-contrast`); barre, linee, quadrante e punti restano ≥ 3:1. |
| `check-guide` | corretto (preesistente) | Il manuale mostrava i prezzi di prima della revisione dei costi (ascolto 150 €, talk show 2 giorni e 200 €): testi e traduzioni aggiornati ai valori reali; il test legge il prezzo come il gioco lo scrive. |
| `check-harness` | corretto (preesistente) | `settings.js` nominava la chiave del salvataggio della carriera: ora la trova solo attraverso il prefisso (unico file che la nomina: `storage.js`). `check-ui` ripassato. |
| `check-government` | corretto (preesistente) | I temi hanno 7 strumenti da 36040f24: il test ora richiede tutti gli strumenti di `INSTRUMENT_KINDS` per ogni tema (più severo di «4»). |
| `check-i18n-offline` | corretto (preesistente: 251 frasi mancanti in HEAD) | Tradotte in inglese tutte le 255 frasi senza traduzione del censimento rigoroso (Director Mode, Test Lab, scene delle attività, stati dell’adattatore pubblicitario, impegni). La chiave interna `alt:<scenario>` dichiarata come identificativo. |
| `check-evolution-i18n`, `check-i18n-audit`, `check-language-live` | corretto | Il rilevatore segnalava «Villa» in nomi generati («Daniela Villa»): ora riconosce i nomi completi prodotti dai generatori di persone (`identity.js`, `seat-roster.js`, `campaign-engine.js`); una «villa» in una frase resta italiano. Tradotto «dal … al …» degli incarichi conclusi. «cap.» e «Spread (÷4)» sono identici nelle due lingue per scelta del dizionario. |
| `check-quirinale-page` | corretto (preesistente) | La riga delle sottopagine scorre per costruzione (5946a32b): esclusa come le tabelle scorrevoli. |
| `check-polls`, `check-rival-life`, `check-cabinet` | corretti (preesistenti) | Il rivale e il premier simulati hanno nomi generati; il test verifica che siano dichiarati simulati. `check-rival-life` prendeva per mossa del rivale l’evento quotidiano «rivale-sgambetto». |
| `check-party-identity` | corretto (dipende dalla data) | Dal 5 dicembre al 6 gennaio il tema natalizio colora d’oro la voce attiva per scelta (`check-christmas-theme`): il colore del partito si misura fuori dallo strato stagionale. |
| `check-activity-scenes-ui`, `check-billing-client` | corretti | Valori ora letti da `COST_REVIEW` e dal catalogo. |
| `check-campaign-depth` | preesistente, documentato | La sconfitta applica −0,5 ai sindacati (verificato), ma un evento casuale della stessa settimana li alza di +2,5, oltre la tolleranza di +1 del test, scritta prima degli eventi nuovi. Soglia non toccata. |
| `check-leaders` | preesistente da ca8d32a0, documentato | Gli eventi di regime aggiunti al pool cambiano la sequenza casuale del seme: in 150 settimane il controllo del territorio oscilla tra 47 e 50 (4 valori, il test ne chiede più di 5). Meccanismo funzionante, soglia non toccata. |
| `check-soak` | corretto | Le prove del verdetto delle promesse territoriali (nuove in questo ciclo: «Legge in vigore sul tema: …») non avevano l’inglese: aggiunte. |
| `check-start` | corretto (preesistente) | Da b5ea74ec l’inizio ordinario è registrato come `{ situation: 'ordinaria', requestedDate: null }`: il test accetta esattamente questo e nient’altro. |
| `check-territory-nav` | corretto (preesistente) | Da 1f398caa i territori sono nella sezione «Paese» del menu (voce «Territori e amministrazioni»): percorso del test aggiornato, verifiche invariate. |
| `check-welcome-reward` | preesistente, configurazione di rilascio | Le versioni native del progetto (Android 1.0.18/20, iOS 1.0.6/8) non sono tra le build autorizzate del premio: configurazione commerciale, non toccata. |
| `check-election-night-language` | corretto (rotto in b5ea74ec) | Da b5ea74ec anche le Politiche passano dalla candidatura del partito («in attesa»): il test approvava la candidatura solo nel voto comunale, come dichiara la sua intestazione; ora anche nelle Politiche. 84 schermate, nessun italiano. |
| `check-responsive` | corretto (difetto di questo ciclo) | Il grafico «Ministeri per partito» tagliava con i puntini i nomi lunghi («Forza Italia - Berlusconi Presidente - PPE», «Tecnico indipendente») da 320 px al tablet: ora vanno a capo. Rieseguito a 320, 390 e tablet: nessun problema. |
| `check-poll-election-consistency` | preesistente al limite, documentato | Politiche: le azioni del giocatore spostano la proiezione di +0,13 punti, positiva in 14 coppie su 24 (soglia 15). In 1f398caa passava di un soffio (+0,16, 15/24); in entrambi il voto finale va a −0,3/−0,4. Il segnale è reale (azioni nazionali deboli) ed è nel bilanciamento della roadmap; parametri e soglia non toccati. Tutte le altre elezioni nei limiti (MAE 0,5–1,5). |
| `check-weekly-variety` | preesistente, documentato | Due richieste interne *diverse* (due dirigenti, `richiesta-partito`) in settimane consecutive nella carriera comunale «a»; in HEAD identico. Una spaziatura globale delle richieste cambierebbe il bilanciamento della vita di partito senza prove: non introdotta. |
| `check-inmobi-native` | ambiente | `project.pbxproj` iOS modificato localmente dall’utente (file escluso dal commit). |
| `check-android`, `check-capacitor`, `check-local-test-mode`, `check-build-stamp` | atteso | Due numeri di versione `?v=` finché non si esegue `npm run version:build` (fatto prima del deploy). |
| `check-assets` | ambiente | File di blocco dell’harness in `.claude/`, escluso da git; HEAD passa. |
| `check-publication`, `check-published-site` | produzione, non toccata | Confrontano il portale e il sito pubblicati: richiedono una pubblicazione in produzione, esclusa da questo ciclo. |
| `check-load` | preesistente, documentato | 213 moduli all’avvio contro un massimo di 185: identico in HEAD (nessun modulo aggiunto all’avvio da questo ciclo). |
| `check-ask-game`, `check-calendar-years`, `check-long-run`, `check-language-flow` | carico | Tempo scaduto con 4 esecutori; rieseguiti da soli: **superati** (`check-calendar-years` 23 min; `check-long-run` 7 carriere × 30 anni in 34 min: 32 elezioni a carriera, fino a 18 governi e 869 leggi, salvataggi 3,6–3,8 MB). |

Rieseguiti da soli dopo le correzioni e **superati**: `check-soak`, `check-i18n`, `check-evolution-i18n`, `check-language-live` (133 schermate), `check-i18n-audit`, `check-i18n-offline`, `check-election-night-language` (84 schermate), `check-responsive` (320, 390, tablet), `check-chart-contrast`, `check-guide`, `check-harness`, `check-ui`, `check-government`, `check-quirinale-page`, `check-polls`, `check-rival-life`, `check-party-identity`, `check-start`, `check-territory-nav`. Esito della regressione completa: 406 superati su 444 al primo passaggio; dei 38 falliti, 20 corretti e 4 superati da soli (carico), 5 preesistenti documentati con soglie intatte (`check-campaign-depth`, `check-leaders`, `check-weekly-variety`, `check-poll-election-consistency`, `check-load`), 9 di ambiente, produzione, configurazione di rilascio o numero di versione.

**Ultime correzioni dopo la regressione.** (1) Barra laterale: sotto una forma senza partiti liberi la scheda mostra la forma e il ruolo («Monarchia assoluta · Sovrano») e apre la pagina del regime, non più il partito (verificato in Chrome; carriera ordinaria invariata; `check-party-identity`, `check-game-mode-ui`, `check-mode-immersion`, `check-navigation`, `check-regime`, `check-game-families` superati). (2) `set-build-version.mjs` non aggiornava gli import senza `from` (`import './ceremony-art.js?v=…'` era rimasto a 20261207-2 e bloccava la build www e la build locale): corretto, timbro unico **20261211-2**; `check-build-stamp`, `check-director`, `check-capacitor`, `check-local-test-mode` superati. `check-android` resta «atteso»: confronta la cartella `www` versionata, che si rigenera solo con una build nativa (esclusa da questo ciclo). (3) `check-evolution-i18n`: un italiano residuo comparso una volta su quattro esecuzioni (testi casuali) non si è riprodotto nelle tre successive.


## Settimo ciclo (13 dicembre 2026): «Master consolidamento, gameplay, modalità e restyling»

Build `20261213-1`. Solo sito di prova; produzione, segreti, prezzi, acquisti e annunci non toccati.

**Realizzato e verificato** (controlli nuovi in `scripts/`: `check-term-continuity`, `check-promise-verdict`, `check-mode-matrix`, `check-law-pipeline`, `check-honest-charts`, `check-layout-matrix`, `check-avatar-headwear`):
- **Continuità amministrativa (P0).** Rielezione, cambio di partito o coalizione, amministratore diverso, ritorno non consecutivo e cambio di livello conservano bilancio, servizi, opere, contratti, leggi e impegni di Comuni, Province e Regioni senza duplicazioni; i salvataggi vecchi si caricano (`carryOverTerm`).
- **Promesse (P0).** Approvazione, entrata in vigore, attuazione, risultato e verdetto distinti e letti sul testo originale; la schermata dice che cosa significa la percentuale, cosa è fatto e cosa manca, scadenza e settimane residue, ostacoli ed effetti; nessun adempimento per una legge dello stesso tema, nessun fallimento prima della scadenza, effetti applicati una sola volta (caso «22 settimane, 100 %» incluso).
- **Matrice unica Modalità → Forma di Stato → Ruolo → Poteri → Istituzioni → Organizzazioni → Attività → Schermate** (`core/mode-matrix.js`, `core/regime-people.js`): voci di menu e pagine presenti solo dove la forma le prevede (nessun Parlamento in monarchia assoluta, nessun partito libero in dittatura), con la pagina alternativa spiegata; organizzazioni con guida, persone, influenza, lealtà, ambizioni, rancori, risorse e memoria; i ruoli si aggiornano subito dopo successione, scissione, golpe e transizione; le carriere classiche non sono contaminate.
- **Diplomazia e UE per ruolo; «Come giocare» e tutorial per modalità e ruolo.**
- **Data di partenza unica:** nessuna scelta manuale; la data è mostrata come informazione dalla fonte ufficiale del tempo (`realStartDate`), non dall’orologio del computer; i salvataggi con `requestedDate` restano leggibili.
- **Identità grafica e mobile:** KPI nell’intestazione, azioni con nome, prezzo e disponibilità in elementi separati, bersagli di tocco ≥ 36 px, testi mai spezzati lettera per lettera. Matrice di layout (`check-layout-matrix`): **220 pagine × 10 larghezze** (320, 360, 375, 390, 430, 768, 820, 1024, 1280, 1440), nessuno scorrimento laterale, nessun testo tagliato; schermate salvate e riviste.
- **Pagine:** Vita personale (nome, costo, durata, disponibilità e motivo separati), Persone espandibili per modalità, Attuazione come pipeline delle leggi, Ordinamento/Regime con una sola intestazione compatta.
- **Paese:** percorso operativo Problema → Competenza → Azione → Costo → Conseguenza → Risultato per ogni livello, con competenze separate (nazionale, regionale, comunale) e dati ufficiali distinti dai simulati; grafici storici solo con almeno due osservazioni reali (`check-honest-charts`).
- **Sondaggi:** nuova vista «Potenziale di risultato» (dal minimo, la lealtà degli elettori, al tetto, seconde scelte e indecisi), solo da dati del simulatore e dichiarata stima, non previsione. La Notte elettorale conserva la separazione exit poll / proiezioni / parziali / finale (controlli esistenti superati).
- **Avatar:** i copricapi sono ancorati al cranio (cappellino rifatto: galleggiava sopra la testa); controllo automatico `check-avatar-headwear` su tutte le dieci voci; pacchetti `accessories` e `wardrobe_presidential`, SKU, prezzi e acquisti invariati.
- **Bilanciamento (misurato prima di modificare).** Con sei post a settimana la reputazione scendeva da 54 a 13 in 26 settimane mentre la popolarità saliva a 74: il rischio «polemica» del post si ripeteva a ogni uso. Ora una polemica per attività e per settimana, e la perdita di reputazione si attenua quando la reputazione è bassa: la stessa prova arriva a 31 e si stabilizza; intervista e ascolto restano invariati. Video premiati: verificati (premio una sola volta per conferma, nessun doppio accredito, stato visibile; controlli `check-rewards*`, `check-funds-ad`, `check-ads-*`).
- **Traduzioni FR/ES/RU:** discrepanza chiarita e piano economico in `docs/piano-traduzioni-fr-es-ru.md`. Checkpoint intatti (FR/ES 5.470, RU 5.108 su 31.178), nessuna lingua abilitata, nessuna chiamata a servizi a pagamento.

**Controlli che fallivano all’inizio del ciclo (5) e loro classificazione** (confrontati con il commit di riferimento `1f398caa` in un worktree separato; nessuna soglia abbassata):
| Controllo | Esito | Nota |
|---|---|---|
| `check-campaign-depth` | preesistente, intermittente | Fallisce anche su `1f398caa` (4 volte su 5): il prezzo della sconfitta c’è (dirigenza −4), ma un evento casuale della settimana del voto alza i sindacati oltre la tolleranza di +1. Il seme dell’evento dipende dallo stato della carriera, non da `Math.random`/orologio: servono una modifica del motore del seme o una tolleranza dichiarata, decisione di progetto. |
| `check-leaders` | preesistente | Identico su `1f398caa` («il controllo si muove nel tempo»). |
| `check-weekly-variety` | preesistente, di progetto | La stessa richiesta del partito ancora aperta riaffiora per progetto (`surfaceRequests`): 2 ripetizioni su `1f398caa`, 1 ora. |
| `check-load` | preesistente | 207 moduli su `1f398caa`, 216 ora (+9 moduli nuovi del ciclo) contro 185: serve il caricamento differito di pagine di modalità, non una soglia più alta. |
| `check-poll-election-consistency` | al limite | Politiche: la campagna attiva sposta la proiezione di +0,13 punti, 14 coppie positive su 24 (soglia 15). Provate due leve (`IMPACT_SCALE`, `ELASTICITY`): l’esito oscilla 14↔15 per rumore del seme, quindi non è una correzione e sono state annullate. Da decidere con una revisione del peso del singolo candidato sulla lista nazionale. |

**Non verificato:** telefono reale (solo emulazione Chrome); build native; produzione intatta.

### Settimo ciclo — regressione finale e stato (13 dicembre 2026; storico: superato dalla chiusura del 14 dicembre, il lavoro è ora in commit `79f27586`)

**Implementato / testato / verificato visivamente (tre cose distinte).**
- *Implementato* (nel worktree, non in commit): continuità amministrativa, verdetto delle promesse, matrice modalità→schermate, pipeline delle leggi, grafici onesti, matrice di layout, copricapi dell’avatar, vista «Potenziale di risultato», percorso Paese, bilanciamento del rischio delle attività, compattazione dei mandati chiusi, nuove coppie inglesi, piano economico FR/ES/RU.
- *Testato* (controlli automatici Node o Chrome headless, tutti ripetuti da soli dopo i falsi negativi da carico): vedi elenco sotto.
- *Verificato visivamente*: solo con Chrome headless a 10 larghezze (`check-layout-matrix`, 220 pagine) e con le schermate in `scratchpad`; **nessuna prova su telefono fisico**, nessuna build nativa.

**Bilanciamento.** Misurato prima di modificare (reputazione 54→13 in 26 settimane con sei post a settimana): ora una sola polemica per attività e settimana, perdita attenuata dalla reputazione. Nessuna soglia dei controlli abbassata. Le due leve alternative (`IMPACT_SCALE`, `ELASTICITY`) sono state provate e **scartate** (esito oscillante per rumore del seme).

**Rewarded (solo verifica, nessuna modifica commerciale).** Superati `check-rewards` (premi esatti a 30/60/90/120 minuti, limiti, importo registrato), `check-rewards-sync` (due dispositivi, +500 € una sola volta), `check-rewards-page`, `check-welcome-reward-ui` (+2.500 €, una sola volta, anche dopo il riavvio) e i controlli ads (`killswitch`, `mrec`, `states`). Configurazione pubblicitaria, prodotti, prezzi e segreti non toccati. `check-welcome-reward` (configurazione di rilascio) resta fuori: dipende da file dell’utente.

**Correzioni fatte in questa fase (trovate dalla regressione).**
- `check-long-run` (30 anni, 7 carriere): sul commit `c9b1555e` passa, sul lavoro attuale aveva 6 problemi (stato 3975 KB sopra il limite di 4.000.000 byte, registro opere ≠ archivio, 32 settimane senza governo). Cause: i mandati chiusi tenevano troppe carte di lavoro e l’archivio opere tagliato non aggiornava il contatore. Ora la compattazione (`compactClosedInstitution`) taglia anche obiettivi, storico proteste e opposizione e riallinea `worksRecord.archived`. **Soglia invariata**; esito finale: superato, 30 anni a 3487–3607 KB.
- `check-i18n`: il testo «Mi impegno a un miglioramento…» era concatenato con «: » nello stesso nodo; separato in elementi propri.
- Inglese: coppie aggiunte per regioni, province, comuni, proteste e obiettivi del mandato; «Mozione»; «(sim.)».
- `check-government-layout`: la pagina Leggi a 390 px misurava 3676–4995 px a seconda del carico (limite 4500, invariato); superato 3 volte su 3 da solo. Considerato instabile sotto carico, non risolto strutturalmente.

**Esito della regressione (rieseguiti da soli, uno alla volta):** superati `check-i18n`, `check-i18n-offline`, `check-evolution-i18n`, `check-i18n-pages`, `check-i18n-audit`, `check-language-live` (135 schermate), `check-language-flow`, `check-responsive` (996 schermate, 830 s), `check-layout-matrix`, `check-calendar-years`, `check-long-run`, `check-initiatives-ui`, `check-campaign-goto-ui`, `check-election-night-engine`, `check-soak`, `check-program-ui`, controlli locali e rewarded sopra.

**Ancora non superati (documentati, nessuna soglia toccata):**
- `census-i18n`: fallisce **anche sul commit di riferimento** (99 testi generati incompleti e 9 mancanti); il 13 dicembre erano 37 incompleti e 2 mancanti (poi portati a zero, vedi «chiusura»). Restava lavoro di traduzione dei testi generati (soprattutto opere pubbliche, proteste e richieste dell’opposizione).
- `check-campaign-depth` (intermittente), `check-leaders`, `check-weekly-variety`, `check-load` (216 moduli contro 185), `check-poll-election-consistency` (politiche al limite): preesistenti, vedi tabella sopra.
- Ambiente: `check-android` (cartella `www` non rigenerata di proposito), `check-assets`, `check-inmobi-native` (file Xcode dell’utente), `check-welcome-reward`, `check-publication`/`check-published-site` (produzione, non toccata).

**Da fare prima di un commit:** `package.json` — le sette nuove righe di script sono in `scratchpad/package.new.json` e non ancora nel file; il file contiene già la dipendenza `@anthropic-ai/sdk` dell’utente, da non includere. Non committare `wrangler.jsonc`, `project.pbxproj`, `.swiftpm`, `package-lock.json` e le schermate modificate in `docs/qa/screenshots/final/`.

### Settimo ciclo — chiusura (14 dicembre 2026)

**Chiuso rispetto alla sezione precedente.**
- `census-i18n` **superato** (0 incompleti, 0 mancanti su 8.613 modelli di testo generati; soglie invariate). Aggiunte coppie inglesi per opere pubbliche in ritardo, verifiche dell’opposizione, proteste e cantieri (comune, provincia, regione, virgolette «» e “”), accordi di coalizione, nuovo volto civico e coesione («#/# (sim.) · fragile/solida/in crisi»). Il campo tecnico `leaderKey` (chiave interna, mai mostrata) è stato aggiunto all’elenco dei campi non testuali del censimento accanto a `id`, `seed`, `partyId`.
- Pagina **Leggi a 390 px**: la causa strutturale era il numero di proposte mostrate per volta (`BILL_PAGE` = 6 schede da ~480 px: 2.100–5.300 px a seconda della partita, limite 4.500 invariato). Ora tre schede per volta con «Mostra altre» già presente; 12 esecuzioni su 12 superate.
- `check-long-run`, `check-responsive` (996 schermate), `check-layout-matrix`, `check-language-live`, `check-i18n*`, `check-soak`, salvataggi/compatibilità (`check-saves`, `check-harness`, `check-invariants`), rewarded e annunci: superati dopo le ultime modifiche (registro in `scratchpad`, serie `final3`/`final4`/`f5`).
- `package.json`: aggiunti soltanto gli script `check:term-continuity`, `check:promise-verdict`, `check:mode-matrix`, `check:law-pipeline`, `check:honest-charts`, `check:layout-matrix`, `check:avatar-headwear`. Nessuna dipendenza aggiunta.

**Classificazione dei controlli ancora rossi o instabili (con prova).**
| Controllo | Classe | Prova |
|---|---|---|
| `check-observatory` | intermittente, **preesistente** | 2 su 30 sul commit `c9b1555e`, 3 su 30 ora (stesso errore, «forze reali nell’osservatorio»); ogni tanto fallisce anche da solo. Nessuna correzione: il codice non è nostro in questo ciclo. |
| `check-campaign-depth` | intermittente, preesistente | passa ora; falliva 4 volte su 5 su `1f398caa`. |
| `check-leaders` | preesistente | l’indice di controllo del territorio varia solo tra 47 e 50 (4 valori distinti, richiesti >5); identico su `1f398caa`. |
| `check-weekly-variety` | preesistente, conflitto di progetto | `surfaceRequests` ripresenta ogni settimana le richieste del partito ancora aperte («fino a scadenza»): è il comportamento descritto nel codice, in contrasto con «nessun evento uguale in due settimane». |
| `check-load` | preesistente | 216 moduli all’avvio contro 185 (207 su `1f398caa`); serve il caricamento differito, non una soglia più alta. |
| `check-poll-election-consistency` | al limite, preesistente | politiche: 14 coppie positive su 24 (soglia 15); le due leve provate oscillano per rumore del seme. |
| ambiente | non applicabili | `check-android`, `check-assets`, `check-inmobi-native`, `check-welcome-reward`, `check-publication`, `check-published-site`. |

### Stato dei test e dei deploy dopo la chiusura (14 dicembre 2026)
- **Numeri attuali** = quelli della sezione «chiusura» qui sopra. Le cifre della regressione del sesto ciclo (444 controlli, 406 al primo passaggio, 38 falliti) e quelle del 13 dicembre (37 incompleti) sono **storiche**.
- **Commit e deploy.** `79f27586` pubblicato con push (`c9b1555e..79f27586`, nessun force) e deployato solo su TEST, Version ID `5d6e58dd-faf3-449e-8109-0f58543e200f`. Verifica dall'esterno: 401 «Accesso riservato» su ogni URL, quindi il worker è attivo dietro la password; il contenuto non è stato ispezionato perché la password non va inserita. Produzione non toccata.
- **Processi di prova.** A fine ciclo erano rimasti 24 `node server.mjs` orfani (server di prova di questa cartella, alcuni di giorni prima) e due cicli `until grep` di attesa: chiusi il 14 dicembre dopo aver verificato PID, cartella di lavoro (questo progetto) e assenza di test in corso; nessun log, risultato o checkpoint cancellato.
- **Traduzioni (misura reale):** FR 5.470 e ES 5.470 su 31.255 (17,5 %), RU 5.108 (16,3 %); inglese 100 %; nessuna lingua abilitata.
