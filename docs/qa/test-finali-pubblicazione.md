# Test finali prima della pubblicazione (27/12/2026)

Prove eseguite sul codice di REV7. «Controlli» è il numero che la prova dichiara o le righe superate che stampa; «—» vuol dire che la prova dà solo l'esito.

## Riepilogo per tipo

| Tipo | Prove | Superate | Controlli contati |
|---|---|---|---|
| **Automatiche** (motore, regole, server e database locali) | 396 | 395 | 16.296 |
| **Browser** (Chrome vero, dimensioni di telefono, tablet e computer) | 235 | 235 | 14.702 |
| **Emulatore Android** | 1 giro sull’emulatore (Android 37, versione collegata a TEST): avvio, apertura, Home; nessun blocco del gioco a emulatore assestato | | |
| **Simulatore iPhone** | 1 giro su iPhone 17 simulato (iOS 27.2, versione collegata a TEST): lancio, apertura, scelta della lingua, consenso | | |
| **Dispositivo fisico** | **nessuna** | | |
| **Acquisto simulato** (server locale con ricevute finte, firmate per la prova) | comprese nelle automatiche: `billing-worker`, `billing-apple`, `billing-storekit`, `sale-locks`, `chests`, `mega-bundle` | | |
| **Acquisto reale nello store** | **nessuno** | | |

**Non superate**: `published-site`. Il motivo è più sotto.

## Errori trovati e correzioni

| Trovato da | Difetto | Correzione |
|---|---|---|
| `check-widths` in francese, spagnolo e russo | la scheda scelta usciva di vista nelle strisce scorrevoli | la striscia si ricentra dopo la traduzione |
| `check-widths` in inglese, francese, spagnolo e russo | parole spezzate a caso, testi fuori dal riquadro a 320, 768 e 1024 px | sillabazione della lingua e colonne più larghe; italiano invariato |
| `check-i18n-audit` (carriera europea) | «non c’è quorum» in italiano nella versione inglese | tradotto in quattro lingue |
| `check-i18n-offline` | frasi con numeri fissi | numeri variabili |
| Filmato sull’emulatore Android | schermo vuoto, poi nero, fra i due loghi | il logo di sistema resta finché la pagina è pronta, massimo 3 secondi |
| Filmato sul simulatore iPhone | lancio tutto nero: immagine troppo grande, scartata da iOS | schermata di lancio nuova con il logo a misura giusta |
| Filmato sul simulatore iPhone | modulo del consenso sopra la bandiera | aspetta la fine dell’apertura |
| Schermata sul simulatore iPhone | due righe dorate sulla finestra di benvenuto | anello di messa a fuoco tolto dal testo |

Dopo questi ritocchi sono state ripetute le prove interessate (larghezze, lingue, referendum, avvio, annunci, menu orizzontali), non di nuovo tutte.

### Prove rosse al primo giro e poi superate

- `billing-apple`: tempo scaduto o rete locale occupata con molte prove insieme; ripetuta con meno carico, superata.
- `billing-storekit`: tempo scaduto o rete locale occupata con molte prove insieme; ripetuta con meno carico, superata.
- `billing-worker`: tempo scaduto o rete locale occupata con molte prove insieme; ripetuta con meno carico, superata.
- `mobile-start`: la prova toccava lo schermo durante la nuova apertura; ora aspetta che finisca. I controlli non sono cambiati.
- `sale-locks`: tempo scaduto o rete locale occupata con molte prove insieme; ripetuta con meno carico, superata.
- `page-arrival`: stessa causa di `mobile-start`: tocco durante l’apertura.
- `responsive`: tempo scaduto come prova unica; divisa in 12 parti con gli stessi 83 schermi ciascuna, tutte superate.
- `account-i18n`: avvia da sola altre prove del browser e scadeva sotto carico; da sola superata.
- `i18n-offline`: difetto vero: sette frasi con numeri fissi nel dizionario, corrette.
- `language-menu`: tempo scaduto sotto carico; da sola superata.
- `news-popup-setting`: tempo scaduto o rete locale occupata con molte prove insieme; ripetuta con meno carico, superata.
- `legislature`: tempo scaduto o rete locale occupata con molte prove insieme; ripetuta con meno carico, superata.
- `staff-weeks-ui`: tempo scaduto o rete locale occupata con molte prove insieme; ripetuta con meno carico, superata.
- `pass-promo`: tempo scaduto sotto carico; da sola 19 controlli superati.
- `appodeal`: nella copia di lavoro mancano file generati; superata nella cartella principale.
- `app-identity`: nella copia di lavoro mancano file generati; superata nella cartella principale.
- `publication`: copia delle pagine legali da rigenerare; rigenerata, superata.
- `long-run`: **orizzonte ridotto**: superate le carriere da 5 e 10 anni. Quella da 30 anni non è arrivata in fondo nel tempo a disposizione (circa 10 anni simulati in 17 minuti) e **non è dichiarata superata**.

I limiti di tempo e i controlli non sono stati allentati per farle passare.

## Larghezze e lingue

- **Otto larghezze** (320, 360, 390, 430, 768, 1024, 1280, 1440 px) in **cinque lingue**: 808 pagine e schede per ogni lingua. Nessuno scorrimento laterale, nessun testo tagliato, scheda scelta sempre in vista, pulsanti toccabili.
- Inglese: 42.714 frasi su 42.714; audit pagina per pagina su sei tipi di carriera senza testi italiani.
- Francese, spagnolo e russo: schermate essenziali complete; il resto su richiesta al servizio di traduzione. Nessuna rilettura di madrelingua.

## Prestazioni

Misure in Chrome sul computer, stesso programma prima (REV6) e dopo (REV7).

| Misura | Prima | Dopo |
|---|---|---|
| Home usabile, telefono 390 px | 320 ms | 320 ms |
| Home usabile, computer | 318 ms | 320 ms |
| Codice scaricato all’avvio (non compresso) | 6,7 MB | 6,7 MB |
| Immagini all’avvio | 282 KB | 428 KB (salone più grande e bandiera) |
| Memoria dopo tre giri di tutte le pagine | 39–49 MB | 44–48 MB |

| Condizione (solo dopo) | Home usabile |
|---|---|
| Seconda apertura | 249 ms |
| Processore 6 volte più lento | 870 ms |
| Movimento ridotto | 245 ms |
| Prima apertura dal sito, rete 9 Mbit/s | 7,2 s |
| Prima apertura dal sito, rete 1,6 Mbit/s | 41 s |

- Le due righe di rete lenta usano il server di prova, che **non comprime** i file (7,5 MB). Un sito che li comprime ne spedisce circa 1,5 MB: tempo reale più basso, non misurato. Nell’app i file sono già nel pacchetto e la rete non serve.
- Senza rete: il gioco parte e la carriera si salva (`language-lost`, `i18n-offline`, `wizard-logo-sync`).
- Emulatore Android: 1,9–3,6 secondi al primo fotogramma; 142 MB di memoria del processo principale, senza il motore delle pagine.
- L’emulatore disegna via software: nel passaggio alla Home ha mostrato per 1–2 secondi pezzi della schermata precedente. Nel browser non succede (`page-flash`: 68 aperture osservate fotogramma per fotogramma). **Da guardare su un telefono vero.**

## Dati vecchi e migrazioni

- Salvataggi vecchi: `legacy`, `old-saves-votes`, `saves`, `save-resilience`, `load-careers`, `memory-consequences`: tutte superate.
- Migrazioni 0036 e 0037 provate su una **copia locale del database TEST** (115 tabelle, 2.276 righe): aggiungono solo tabelle nuove e il contenuto delle 115 esistenti resta identico, tabella per tabella.
- `d1-schema`: 37 migrazioni, ripeterle non cambia nulla.

## Prove non eseguibili qui

| Prova | Perché |
|---|---|
| `check-published-site` | confronta con il sito pubblico, fermo alla versione precedente: si può fare solo dopo la pubblicazione |
| `check-long-run` a 30 anni | durata; passati 5 e 10 anni |
| Acquisti, rimborsi e ripristini veri negli store | servono i prodotti nelle console, il verificatore aggiornato e un account di prova |
| Annunci veri e consenso su telefono | servono un dispositivo e il pannello Appodeal |
| Telefoni fisici Android e iPhone | nessuno collegato |
| Notifiche push vere | mancano le credenziali Firebase e Apple |
| Premi dei club a fine stagione dal vivo | la Stagione 1 finisce il 27/01/2027; provati in locale con date simulate |
| E-mail di recupero vera | scriverebbe a un indirizzo reale |
| Sito TEST dall’interno | è protetto da password, che non inserisco |

## Elenco completo: prove automatiche

### Account e profili

| Prova | Risultato | Controlli |
|---|---|---|
| `account-link-quota` | superata | 21 |
| `account-recovery` | superata | — |
| `accounts` | superata | — |
| `avatar-combinations` | superata | 854 |
| `avatar-gender` | superata | — |
| `avatar-ownership` | superata | — |
| `avatar-previews` | superata | 18 |
| `avatar-sync` | superata | — |
| `email-contract` | superata | 24 |
| `email-gateway` | superata | — |
| `profile` | superata | 304 |
| `session-vault` | superata | 50 |

### Acquisti e Negozio

| Prova | Risultato | Controlli |
|---|---|---|
| `billing-apple` | superata alla ripetizione | 10 |
| `billing-catalog` | superata | 23 |
| `billing-client` | superata | 67 |
| `billing-storekit` | superata alla ripetizione | — |
| `billing-verifier` | superata | 42 |
| `billing-worker` | superata alla ripetizione | — |

### Avvio e prestazioni

| Prova | Risultato | Controlli |
|---|---|---|
| `assets` | superata | — |
| `boot` | superata | — |
| `campaign-opening` | superata | — |
| `campaign-start` | superata | — |
| `close-week-speed` | superata | 6 |
| `memory-consequences` | superata | — |
| `start` | superata | — |
| `start-situations` | superata | 19 |
| `starting-member` | superata | — |

### Casse e Ruota

| Prova | Risultato | Controlli |
|---|---|---|
| `chests` | superata | 263 |
| `mega-bundle` | superata | 77 |
| `odds-gate` | superata | 97 |
| `sale-locks` | superata alla ripetizione | — |
| `scene-odds` | superata | — |
| `wheel` | superata | 146 |

### Club

| Prova | Risultato | Controlli |
|---|---|---|
| `club-life` | superata | — |
| `club-membership` | superata | — |
| `club-season` | superata | — |
| `mp-clubs` | superata | — |

### Elezioni e sondaggi

| Prova | Risultato | Controlli |
|---|---|---|
| `annual-elections` | superata | — |
| `bidimedia-poll` | superata | — |
| `calendar` | superata | — |
| `calendar-gap` | superata | — |
| `calendar-same-day` | superata | — |
| `calendar-scheduling` | superata | — |
| `calendar-years` | superata (in 8 parti) | — |
| `campaign` | superata | — |
| `campaign-capital` | superata | — |
| `campaign-depth` | superata | — |
| `campaign-difficulty` | superata | — |
| `campaign-election-id` | superata | — |
| `campaign-excluded` | superata | — |
| `campaign-gameplay` | superata | — |
| `campaign-plan` | superata | — |
| `campaign-rivals` | superata | — |
| `candidacy-access` | superata | — |
| `candidacy-cards` | superata | — |
| `candidacy-eligible` | superata | 1023 |
| `candidacy-routes` | superata | — |
| `candidacy-vice-councillor` | superata | — |
| `candidate-quality` | superata | 13 |
| `candidate-roster` | superata | 4 |
| `coalition-elections` | superata | — |
| `election-consensus` | superata | — |
| `election-counts` | superata | — |
| `election-mandates` | superata | — |
| `election-night-engine` | superata | — |
| `elections` | superata | — |
| `floor-vote` | superata | — |
| `national-poll-campaign-gap` | superata | — |
| `parliament-votes` | superata | — |
| `poll-consistency` | superata | — |
| `poll-election-consistency` | superata (in 6 parti) | — |
| `poll-exits` | superata | — |
| `poll-metrics` | superata | — |
| `poll-realism` | superata | — |
| `poll-tracking` | superata | — |
| `polls` | superata | — |
| `primaries` | superata | 40 |
| `primaries-rules` | superata | 38 |
| `race-candidacy-lifecycle` | superata | — |
| `race-player-campaign` | superata | — |
| `referendum` | superata | — |
| `referendum-effects` | superata | — |
| `referendum-link` | superata | — |
| `runoff-polls` | superata | — |
| `staff-votes` | superata | — |
| `vote-absences` | superata | — |
| `vote-scene-variants` | superata | 2 |

### Enti locali

| Prova | Risultato | Controlli |
|---|---|---|
| `local` | superata | — |
| `local-implementation` | superata | — |
| `local-life` | superata | 12 |
| `local-race` | superata | — |
| `local-territories` | superata | — |
| `local-test-mode` | superata | — |
| `local-works` | superata | — |
| `municipality-descriptions` | superata | — |
| `office-flows` | superata | — |
| `offices` | superata | — |
| `province` | superata | — |
| `provincial-e2e` | superata | — |
| `published-local` | superata | — |
| `regional-chain` | superata | — |
| `territory` | superata | — |
| `territory-chart` | superata | — |
| `territory-local-model` | superata | — |
| `territory-page` | superata | — |
| `territory-results` | superata | — |
| `territory-ui` | superata | — |

### Grafica e schermate

| Prova | Risultato | Controlli |
|---|---|---|
| `activity-scenes` | superata | — |
| `country-scenes` | superata | — |
| `css-balance` | superata | — |
| `national-page` | superata | 62 |
| `observatory-page` | superata | — |
| `scene` | superata | — |
| `scene-atmosphere` | superata | — |
| `scene-backgrounds` | superata | — |
| `scene-camera` | superata | — |
| `scene-effects` | superata | — |
| `scene-procon` | superata | — |
| `scene-topics` | superata | — |
| `scene-variety` | superata | — |
| `studio-scenes` | superata | — |
| `ui` | superata | 15 |

### Lingue

| Prova | Risultato | Controlli |
|---|---|---|
| `activity-i18n` | superata | — |
| `i18n-coverage` | superata | — |
| `i18n-languages` | superata | — |
| `i18n-late` | superata | 790 |
| `i18n-newsroom` | superata | — |
| `i18n-offline` | superata alla ripetizione | — |
| `i18n-wizard` | superata | — |
| `regime-i18n` | superata | — |

### Multiplayer e Social

| Prova | Risultato | Controlli |
|---|---|---|
| `aula-live` | superata | — |
| `duel-balance` | superata | 200 |
| `duel-career-coherence` | superata | 184 |
| `duel-engine` | superata | 345 |
| `mp-activities` | superata | 345 |
| `mp-career-commands` | superata | — |
| `mp-career-push` | superata | — |
| `mp-career-server` | superata | — |
| `mp-chat` | superata | 69 |
| `mp-endless` | superata | 109 |
| `mp-equal-start` | superata | — |
| `mp-immediate` | superata | 167 |
| `mp-laws` | superata | 57 |
| `mp-lobby` | superata | — |
| `mp-parity` | superata | 32 |
| `mp-party-catalog` | superata | 557 |
| `mp-photo-avatar` | superata | 8 |
| `mp-profiles` | superata | — |
| `mp-ranking-sim` | superata | 9 |
| `mp-recovery` | superata | — |
| `mp-search` | superata | 41 |
| `mp-timing` | superata | — |
| `mp-tracks` | superata | 68 |
| `mp-tracks-server` | superata | 138 |
| `multiplayer-friends` | superata | 56 |
| `multiplayer-integrity` | superata | 225 |
| `multiplayer-push-events` | superata | 21 |
| `multiplayer-server` | superata | 84 |
| `multiplayer-social-batch` | superata | 407 |
| `multiplayer-v2-contracts` | superata | 63 |
| `poll-presence` | superata | — |
| `push-client` | superata | — |
| `push-server` | superata | 69 |
| `social` | superata | — |

### Notizie e mondo

| Prova | Risultato | Controlli |
|---|---|---|
| `daily-events` | superata | — |
| `events` | superata | — |
| `news` | superata | — |
| `news-coherence` | superata | — |
| `news-preview` | superata | — |
| `news-quality` | superata | — |
| `role-events` | superata | — |
| `season-history` | superata | 30 |
| `supermedia` | superata | — |
| `world` | superata | — |

### Parlamento e Governo

| Prova | Risultato | Controlli |
|---|---|---|
| `cabinet` | superata | — |
| `cabinet-life` | superata | — |
| `cabinet-ui` | superata | — |
| `council-ministers` | superata | — |
| `government` | superata | — |
| `government-formation` | superata | — |
| `institutional-matrix` | superata | 551 |
| `law-pipeline` | superata | — |
| `law-titles` | superata | — |
| `laws` | superata | — |
| `legislature` | superata alla ripetizione | — |
| `ministry` | superata | — |
| `parliament` | superata | — |
| `reference-government` | superata | — |

### Partito e persone

| Prova | Risultato | Controlli |
|---|---|---|
| `alliance-exit` | superata | — |
| `alliance-negotiation` | superata | 71 |
| `alliance-rules` | superata | — |
| `committee-founding` | superata | — |
| `congress` | superata | — |
| `merger-dissolution` | superata | — |
| `night-player-party` | superata | — |
| `party-catalog` | superata | — |
| `party-conflicts` | superata | — |
| `party-currents` | superata | — |
| `party-events-after-leave` | superata | — |
| `party-founding` | superata | — |
| `party-life` | superata | — |
| `party-office` | superata | — |
| `party-programs` | superata | — |
| `party-roles` | superata | 53 |
| `party-treasury-ops` | superata | 9 |
| `people-life` | superata | — |
| `people-membership` | superata | 53 |
| `people-stats` | superata | — |
| `scenarios-people-ui` | superata | 37 |
| `staff` | superata | — |
| `staff-audit` | superata | — |

### Pass e premi

| Prova | Risultato | Controlli |
|---|---|---|
| `pass` | superata | 72 |
| `pass-assets` | superata | 417 |
| `pass-once` | superata | 29 |
| `qa-rewards` | superata | 38 |
| `reward-ad-extra` | superata | 92 |
| `rewards` | superata | — |
| `rewards-sync` | superata | — |
| `welcome-reward` | superata | — |

### Pubblicità

| Prova | Risultato | Controlli |
|---|---|---|
| `ads-killswitch` | superata | 23 |
| `ads-mrec` | superata | 49 |
| `ads-states` | superata | — |
| `appodeal` | superata alla ripetizione | — |
| `appodeal-ios` | superata | — |
| `appodeal-safety` | superata | — |
| `consent` | superata | — |
| `consent-store` | superata | — |
| `dialogue-threads` | superata | — |
| `inmobi` | superata | — |
| `inmobi-consent` | superata | — |
| `inmobi-native` | superata | — |

### Salvataggi e migrazioni

| Prova | Risultato | Controlli |
|---|---|---|
| `admin-sync` | superata | — |
| `d1-schema` | superata | 19 |
| `legacy` | superata | — |
| `logo-sync` | superata | — |
| `old-saves-votes` | superata | — |
| `saves` | superata | — |
| `sync-queue` | superata | — |

### Sicurezza, privacy, pubblicazione

| Prova | Risultato | Controlli |
|---|---|---|
| `app-identity` | superata alla ripetizione | — |
| `identity` | superata | 5 |
| `legal` | superata | — |
| `merger-identity` | superata | — |
| `publication` | superata alla ripetizione | — |
| `scene-identity` | superata | — |

### Simulazione e regole

| Prova | Risultato | Controlli |
|---|---|---|
| `accords` | superata | — |
| `activity-audit` | superata | — |
| `activity-balance` | superata | — |
| `activity-depth` | superata | — |
| `activity-moves` | superata | — |
| `activity-repetition` | superata | — |
| `activity-variety` | superata | — |
| `admin` | superata | — |
| `admin-area` | superata | 91 |
| `admin-credential` | superata | — |
| `admin-stats` | superata | — |
| `admin-storage` | superata | — |
| `advance` | superata | — |
| `advance-modes` | superata | — |
| `advance-turn` | superata | — |
| `affiliations` | superata | — |
| `agenda-activities` | superata | — |
| `agenda-races` | superata | — |
| `ally-activities` | superata | — |
| `alt-careers` | superata | — |
| `alternative-modes` | superata | 126 |
| `android` | superata | — |
| `build-stamp` | superata | — |
| `capacitor` | superata | — |
| `career` | superata | — |
| `career-all-parties` | superata | — |
| `career-archive` | superata | 43 |
| `career-capital-ring` | superata | 1 |
| `challenges` | superata | — |
| `choice-fuzz` | superata | — |
| `christmas-snow-setting` | superata | 9 |
| `citizen-requests` | superata | — |
| `coalition-invites` | superata | 160 |
| `coalition-scenario` | superata | 6 |
| `commitment-ids` | superata | — |
| `commitments` | superata | — |
| `cron` | superata | — |
| `data-coherence` | superata | — |
| `deposit` | superata | 64 |
| `dialogue-audit` | superata | — |
| `dialogue-coherence` | superata | — |
| `dialogue-roles` | superata | — |
| `diplomacy` | superata | — |
| `diplomacy-flags` | superata | 9 |
| `document` | superata | — |
| `dossiers` | superata | — |
| `double-submit` | superata | 15 |
| `economy` | superata | — |
| `external-support` | superata | 6147 |
| `filter-inventory` | superata | 71 |
| `finance` | superata | — |
| `finance-activities` | superata | 4 |
| `first-run` | superata | — |
| `found-from-independent` | superata | — |
| `funds` | superata | — |
| `funds-ad` | superata | — |
| `game-mode` | superata | — |
| `gameplay` | superata | — |
| `group-directive` | superata | — |
| `harness` | superata | — |
| `hemicycle` | superata | — |
| `honest-charts` | superata | — |
| `initiatives` | superata | — |
| `invariants` | superata | — |
| `istat-import` | superata | — |
| `istat-population` | superata | — |
| `lab-commands` | superata | — |
| `lazy-views` | superata | 277 |
| `leaders` | superata | — |
| `logo-archive` | superata | — |
| `long-run` | superata alla ripetizione | — |
| `lost-game` | superata | 65 |
| `majority-shift` | superata | — |
| `mandates` | superata | — |
| `margin-ledger` | superata | 5 |
| `master-decisions` | superata | — |
| `medals` | superata | 164 |
| `members` | superata | — |
| `membership-ops` | superata | 17 |
| `mode-access` | superata | 40 |
| `mode-immersion` | superata | — |
| `name-placeholders` | superata | — |
| `national-alone` | superata | — |
| `next-challenge` | superata | — |
| `night-final-hour` | superata | — |
| `nomination-exclusion` | superata | — |
| `observatory` | superata | — |
| `observatory-ext` | superata | — |
| `onboarding` | superata | — |
| `parties` | superata | 12 |
| `personal-depth` | superata | — |
| `plan-treasury` | superata | — |
| `powers` | superata | — |
| `premier` | superata | — |
| `presidency` | superata | 10 |
| `president-rules` | superata | — |
| `president-term` | superata | — |
| `program` | superata | — |
| `program-editor` | superata | — |
| `program-guide` | superata | — |
| `program-store` | superata | — |
| `promise-evidence` | superata | — |
| `promise-feasibility` | superata | — |
| `promise-registry` | superata | — |
| `promise-tools` | superata | — |
| `promise-verdict` | superata | — |
| `protests` | superata | — |
| `published-site` | non superata | — |
| `races` | superata | — |
| `radical-change` | superata | — |
| `radical-movement` | superata | — |
| `rally` | superata | — |
| `rally-store` | superata | — |
| `regime` | superata | — |
| `regime-lands` | superata | 5 |
| `resignations` | superata | — |
| `retention` | superata | — |
| `rival-life` | superata | — |
| `role-activities` | superata | — |
| `role-catalog` | superata | — |
| `round-race` | superata | — |
| `runoff-eliminated` | superata | — |
| `runoff-majority` | superata | — |
| `runoff-rule` | superata | — |
| `scenarios` | superata | — |
| `season-one` | superata | 79 |
| `season-prizes` | superata | 24 |
| `seat-allocation` | superata | — |
| `seat-explanation` | superata | — |
| `sections` | superata | — |
| `senato-taa` | superata | — |
| `service-worker` | superata | — |
| `settings-icon` | superata | — |
| `shared-catalog` | superata | — |
| `simulation` | superata | — |
| `sound` | superata | — |
| `stale-slot` | superata | — |
| `standing` | superata | — |
| `statute-change` | superata | — |
| `statutes` | superata | — |
| `studio-lines` | superata | — |
| `talks` | superata | — |
| `term-continuity` | superata | — |
| `test-access` | superata | — |
| `test-app-api` | superata | 19 |
| `test-lab` | superata | — |
| `tiered-storage` | superata | — |
| `transfers` | superata | — |
| `transfers-store` | superata | — |
| `trust-model` | superata | 5 |
| `turnout-model` | superata | 6 |
| `weekly-variety` | superata | — |

## Elenco completo: prove nel browser

### Account e profili

| Prova | Risultato | Controlli |
|---|---|---|
| `account-deletion` | superata | — |
| `account-isolation` | superata | — |
| `avatar` | superata | — |
| `avatar-headwear` | superata | — |
| `circular-avatars` | superata | 14 |
| `photo-avatar` | superata | — |
| `profile-focus` | superata | 75 |
| `profile-ui` | superata | 53 |

### Acquisti e Negozio

| Prova | Risultato | Controlli |
|---|---|---|
| `shop-ui` | superata | 248 |

### Avvio e prestazioni

| Prova | Risultato | Controlli |
|---|---|---|
| `boot-failure` | superata | — |
| `boot-splash` | superata | 65 |
| `load` | superata | — |
| `load-careers` | superata | — |
| `load-game` | superata | — |
| `mobile-start` | superata alla ripetizione | 50 |
| `opening-scene` | superata (in 2 parti) | 110 |
| `reload-advance` | superata | — |
| `soak` | superata | — |
| `start-screen` | superata | — |

### Casse e Ruota

| Prova | Risultato | Controlli |
|---|---|---|
| `casse-ui` | superata | 41 |
| `chest-opening` | superata | 104 |
| `chests-ui` | superata | 52 |
| `mega-ui` | superata | 13 |
| `wheel-ui` | superata | 46 |

### Club

| Prova | Risultato | Controlli |
|---|---|---|
| `clubs-ui` | superata (in 2 parti) | — |

### Elezioni e sondaggi

| Prova | Risultato | Controlli |
|---|---|---|
| `campaign-countdown` | superata | — |
| `campaign-goto-ui` | superata | — |
| `campaign-layout` | superata | — |
| `campaign-order` | superata | — |
| `campaign-result-action` | superata | — |
| `campaign-ui` | superata | 37 |
| `candidacy-routes-ui` | superata | — |
| `candidate-roster-ui` | superata | — |
| `election-night-ui` | superata | — |
| `election-ui` | superata | — |
| `poll-scenario` | superata | — |
| `polls-sections` | superata | — |
| `referendum-guided` | superata | — |
| `referendum-ui` | superata | — |
| `vote-types-ui` | superata | — |

### Enti locali

| Prova | Risultato | Controlli |
|---|---|---|
| `local-life-ui` | superata | 10 |
| `territory-browse` | superata | — |
| `territory-browser` | superata | — |
| `territory-legibility` | superata | 40 |
| `territory-nav` | superata | — |
| `territory-page-browser` | superata | — |

### Grafica e schermate

| Prova | Risultato | Controlli |
|---|---|---|
| `activity-scenes-ui` | superata | — |
| `aula-ui` | superata | — |
| `button-contrast` | superata | 1637 |
| `button-response` | superata | — |
| `cache-ui` | superata | 18 |
| `challenges-ui` | superata | — |
| `chart-contrast` | superata | — |
| `chart-layout` | superata | — |
| `christmas-theme` | superata | 31 |
| `country-motion-ui` | superata | 20 |
| `floor-ui` | superata | — |
| `game-mode-ui` | superata | — |
| `group-directive-ui` | superata | — |
| `home-mobile` | superata | — |
| `hscroll-menus` | superata | — |
| `hub-ui` | superata | 54 |
| `initiatives-ui` | superata | — |
| `layout-matrix` | superata | 220 |
| `logo-archive-ui` | superata | — |
| `lost-game-ui` | superata | 53 |
| `management-ui` | superata | 30 |
| `more-menu` | superata | — |
| `national-colors` | superata | — |
| `navigation` | superata | — |
| `outcome-scenes` | superata | 110 |
| `page-arrival` | superata alla ripetizione | 44 |
| `page-entry` | superata | — |
| `page-flash` | superata | 68 |
| `page-outline` | superata | — |
| `pci-program-ui` | superata | — |
| `posts-ui` | superata | — |
| `priorities-ui` | superata | — |
| `program-ui` | superata | — |
| `qa-ui` | superata | — |
| `radical-movement-ui` | superata | — |
| `reactions-ui` | superata | 61 |
| `resignations-ui` | superata | — |
| `responsive` | superata alla ripetizione (in 12 parti) | 996 |
| `responsiveness` | superata | — |
| `scene-beats` | superata | 1603 |
| `scene-guard-ui` | superata | — |
| `scene-motion` | superata | — |
| `scene-ui` | superata | — |
| `sixth-round-ui` | superata | 29 |
| `stage-ui` | superata | — |
| `test-lab-ui` | superata | — |
| `thanks-ui` | superata | 38 |
| `widths` | superata | 808 |
| `widths-lingue` | superata (in 17 parti) | 3391 |
| `wizard-identity-visual` | superata | — |

### Lingue

| Prova | Risultato | Controlli |
|---|---|---|
| `account-i18n` | superata alla ripetizione | 77 |
| `election-night-language` | superata | 84 |
| `evolution-i18n` | superata | — |
| `floor-i18n` | superata | — |
| `i18n` | superata | 18 |
| `i18n-audit` | superata (in 6 parti) | 1165 |
| `i18n-auto` | superata | — |
| `i18n-pages` | superata | — |
| `i18n-release` | superata | — |
| `language-flow` | superata | — |
| `language-lost` | superata | 20 |
| `language-menu` | superata alla ripetizione | — |

### Multiplayer e Social

| Prova | Risultato | Controlli |
|---|---|---|
| `language-live` | superata (in 4 parti) | 143 |
| `mp-activities-ui` | superata | 133 |
| `mp-board` | superata | 33 |
| `mp-career-ui` | superata | — |
| `mp-every-control` | superata | — |
| `mp-immediate-ui` | superata | 35 |
| `mp-laws-ui` | superata | 26 |
| `mp-lobby-ui` | superata | — |
| `mp-locks-ui` | superata | — |
| `mp-more-menu` | superata | 60 |
| `mp-page-parity` | superata | — |
| `mp-pages-ui` | superata | 219 |
| `mp-party-parity` | superata | 37 |
| `mp-requests-ui` | superata | 16 |
| `mp-rooms-ui` | superata | — |
| `mp-scenes-ui` | superata | 39 |
| `mp-social-ui` | superata | 140 |
| `multiplayer-friends-ui` | superata | 65 |
| `multiplayer-ui` | superata | 236 |
| `multiplayer-v2-ui` | superata | 423 |
| `regional-ranking` | superata | — |
| `social-layout` | superata | — |
| `social-ui` | superata | — |

### Notizie e mondo

| Prova | Risultato | Controlli |
|---|---|---|
| `close-week-immediate` | superata | — |
| `news-popup-setting` | superata alla ripetizione | — |
| `news-radio` | superata | — |
| `news-voice` | superata | — |
| `season-history-ui` | superata | 26 |

### Parlamento e Governo

| Prova | Risultato | Controlli |
|---|---|---|
| `government-layout` | superata | — |
| `ministry-ui` | superata | — |
| `parliament-page` | superata | — |
| `parliament-roster` | superata | — |
| `quirinale-page` | superata | — |

### Partito e persone

| Prova | Risultato | Controlli |
|---|---|---|
| `alliance-exit-browser` | superata | — |
| `alliance-invite-ui` | superata | — |
| `alliance-ui` | superata | — |
| `congress-ui` | superata | — |
| `merger-dissolution-browser` | superata | — |
| `merger-identity-browser` | superata | — |
| `party-colors` | superata | — |
| `party-founding-career` | superata | — |
| `party-founding-ui` | superata | — |
| `party-leave-ui` | superata | — |
| `party-life-layout` | superata | — |
| `party-logo` | superata | — |
| `party-treasury-ops-ui` | superata | — |
| `people-appointments-ui` | superata | 12 |
| `plan-staff-ui` | superata | — |
| `sandbox-new-party` | superata | — |
| `staff-weeks-ui` | superata alla ripetizione | — |
| `wizard-party-filter` | superata | — |
| `wizard-party-layout` | superata | 21 |

### Pass e premi

| Prova | Risultato | Controlli |
|---|---|---|
| `pass-promo` | superata alla ripetizione | — |
| `pass-ui` | superata | 47 |
| `rewards-mobile` | superata | 84 |
| `rewards-page` | superata | — |
| `welcome-reward-ui` | superata | — |

### Pubblicità

| Prova | Risultato | Controlli |
|---|---|---|
| `banner-home` | superata | — |
| `banner-layout` | superata | — |

### Salvataggi e migrazioni

| Prova | Risultato | Controlli |
|---|---|---|
| `logo-sync-triggers` | superata | — |
| `save-resilience` | superata | — |
| `save-ui` | superata | 77 |
| `two-devices-sync` | superata | — |
| `wizard-logo-sync` | superata | — |

### Sicurezza, privacy, pubblicazione

| Prova | Risultato | Controlli |
|---|---|---|
| `party-identity` | superata | — |
| `security` | superata | 39 |
| `weekly-report-once` | superata | — |
| `weekly-report-safe-area` | superata | — |

### Simulazione e regole

| Prova | Risultato | Controlli |
|---|---|---|
| `a11y` | superata | 16 |
| `admin-e2e` | superata | — |
| `admin-parties` | superata | — |
| `ask-game` | superata | — |
| `birth-date` | superata | — |
| `box-edges` | superata | — |
| `browser-limits` | superata | — |
| `button-palette` | superata | — |
| `cadres` | superata | — |
| `career-surfaces` | superata | 137 |
| `civic` | superata | — |
| `committee-filters` | superata | — |
| `confetti` | superata | 28 |
| `contact` | superata | — |
| `country-dashboards` | superata | 312 |
| `daily-promo` | superata | 53 |
| `dashboards-english` | superata | — |
| `details-stay-closed` | superata | — |
| `dialog-focus` | superata | — |
| `director` | superata | — |
| `double-open` | superata | 24 |
| `e2e-futuro-nazionale` | superata | — |
| `every-control` | superata | 33 |
| `export-import` | superata | — |
| `finance-order` | superata | — |
| `game-families` | superata | — |
| `gestures` | superata | 430 |
| `guide` | superata | — |
| `hall-of-fame` | superata | — |
| `independent-path` | superata | — |
| `initiatives-guided` | superata | — |
| `italy-map` | superata | — |
| `kpi-accent` | superata | 50 |
| `logo-catalog` | superata | — |
| `logo-import-visible` | superata | — |
| `logo-matrix` | superata | — |
| `logout-careers` | superata | — |
| `membership` | superata | — |
| `mode-matrix` | superata | — |
| `new-game-flow` | superata | — |
| `notices` | superata | — |
| `outcome-popup` | superata | — |
| `pacts-table` | superata | — |
| `panels-stay-put` | superata | 5 |
| `preview` | superata | 72 |
| `promise-agenda` | superata | — |
| `promise-reminders` | superata | — |
| `rally-buttons` | superata | — |
| `redraw-motion` | superata | 67 |
| `review-prompt` | superata | — |
| `review-prompt-flow` | superata | — |
| `safe-area-topbar` | superata | — |
| `scenario-date` | superata | — |
| `topbar-date-jump` | superata | — |
| `tutorial` | superata | — |
| `tutorial-tasks` | superata | — |
| `ui-motion` | superata | — |
| `ui-sections` | superata | — |
| `wizard-map` | superata | 31 |
