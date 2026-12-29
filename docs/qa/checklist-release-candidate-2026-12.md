# Checklist release candidate (dicembre 2026)

Legenda: **Implementato** = nel codice; **Testato** = test automatici con esito reale; **API reale** = prova contro il servizio vero; **Compilato** = build eseguita; **Dispositivo** = provato su telefono; **Blocco esterno** = serve il titolare, uno store o un dispositivo. Nulla è dato per verificato senza esito reale.

## Funzioni e correzioni di questo giro
| Area | Stato | Dettaglio |
|---|---|---|
| Anelli condivisi (`src/ui/rings.js`) | Implementato + testato | Componente unico (anello proporzionato, valore al centro, etichetta, colore funzionale). Usato su: schede dei comitati (Forza, Organizzazione, Consenso, Attività), Risultati per territorio (tre liste più votate), Diplomazia, Governo/Camere (gradimento, società), Partito (sostegno, leadership, coesione), Carriera (cinque indicatori), Elezioni (preparazione, sostegno nel partito), giornale settimanale. Importi, abitanti e voti restano KPI tradizionali |
| Partito → Territorio | Implementato + testato | Icona 34 px (era 44), niente altezze minime, anelli al posto delle barre, azioni a riga unica con «+ Piano» affiancato, nessun testo che esce dal riquadro. Funzioni invariate (`check-committee-*`, `check-territory-*` exit 0) |
| Comizi e attività di campagna | Implementato + testato | Righe uniformi: costo come etichetta, pulsanti «Scendi in piazza» / «Simula il comizio» / «Entra in studio» della stessa altezza, larghezza piena, nessuna sovrapposizione. Scene animate non toccate (`check-rally-buttons`, `check-campaign-layout` exit 0) |
| Risultati per territorio: ricerca | Implementato + testato | I risultati sono righe selezionabili con freccia, hover/focus, evidenza della selezione, nome / provincia / regione distinti; ricerca, filtri, pagine, somme invariati (`check-territory-page`, `-browser`, `-browse` exit 0) |
| Selettore lingua del menu | Implementato + testato | Tendina compatta (bandiera, nome, freccia) con le cinque lingue e quella corrente evidenziata; il primo avvio aveva già le cinque scelte (`check-language-flow` aggiornato a cinque) |
| Rivoluzione: decisione del giocatore | Implementato + testato | «Promuovere un cambio radicale» nel pannello del Governo: sette condizioni visibili (tensione, fase, tempo, legittimità, consenso, partito, capitale), costo 6 capitale, esiti non garantiti (transizione costituzionale, elezioni anticipate, cambio di regime, mobilitazione fallita, rottura), effetti su stabilità, fiducia, soddisfazione, bilancio e sulla carriera (reputazione, popolarità, influenza, notorietà). Solo percorso istituzionale e non violento (`check-radical-change`, esteso: exit 0) |
| Hero delle sezioni | Implementato | Accento diverso per Elezioni/Campagna (verde istituzionale + oro + filetto tricolore), Partito (viola), Carriera (azzurro), Agenda (ambra); nero uniforme ridotto |
| Giornale settimanale | Implementato (rifinitura) | Testata e titoli in tipografia editoriale (serif), anelli sugli indicatori normalizzati; struttura e contenuti invariati |
| Versione Android | Implementato | `versionCode 10` / `versionName 1.0.9` (la 9/1.0.8 era solo preparata in locale, mai caricata) |

## Secondo giro: pagine ridisegnate (Campagna, Leggi, Finanze, Territori)
| Area | Stato | Dettaglio |
|---|---|---|
| Campagna in corso (`campaign-mode.js`) | Implementato + testato | Navigazione a 11 sezioni (Panoramica, Candidatura, Strategia, Risorse, Attività, Consenso e sondaggi, Territori, Avversari, Candidati e alleati, Notizie ed eventi, Risultati e andamento) con scorrimento ai blocchi; sintesi con sette anelli (consenso/proiezione, sondaggio, organizzazione, visibilità, squadre, candidatura, tempo); blocchi con filetto colorato per tipo; nuovo blocco «Candidati e alleati» (accordi, squadre, lista, sostegni, mandato). Logica elettorale e ordine delle attività invariati (`check-campaign-order/-layout/-ui/-start/-gameplay/-depth/-countdown` exit 0) |
| Leggi: «Scrivi una proposta» (`parliament-mode.js`, `policy-mode.js`) | Implementato + testato | Quattro passi con titolo evidenziato sempre allo stesso modo (Titolo e descrizione, Tema e strumento, Portata e territorio, Copertura e destinatari) e blocco «Costi, tempi, effetti e rischi» con anelli (copertura, polemica, deficit, tempi) ed elenco dei rischi. Tutti i campi, i nomi e le conseguenze del motore sono quelli di prima (`check-laws`, `check-parliament-page`, `check-initiatives-*` exit 0) |
| Finanze (`finance-mode.js`) | Implementato + testato | Tre borse separate in cima: fondi personali, tesoreria del partito (solo se c'è un partito), bilancio dell'ente (solo per gli enti che il giocatore guida davvero, altrimenti messaggio esplicito). Anelli di solidità e autonomia. Nessuna confusione fra patrimonio personale, partito ed ente (`check-finance`, `-order`, `-activities` exit 0) |
| Territori / Paese (`society-mode.js`) | Implementato (parziale) | Anelli su soddisfazione, fiducia e partecipazione di ogni regione e su margine e deficit del bilancio pubblico. Resta la distinzione «Le mie amministrazioni» / «Cittadini e paese»; non è un rifacimento completo della pagina |

## Non realizzato (dichiarato)
* **Nuove aree di legge**: il form usa già 34 temi × 7 strumenti con effetti reali nel motore; non ne ho aggiunti di nuovi perché senza effetti simulati sarebbero titoli vuoti.
* **Territori**: nessun rifacimento completo di grafici e schede degli enti (solo anelli e indicatori).
* **DeepL come motore primario anche per l'inglese**: implementato come opzione del Worker (`TRANSLATE_EN_PRIMARY="1"`, vedi `docs/traduzione-automatica.md`), **spenta per impostazione predefinita**: spende molta più quota dei limiti configurati (10.000/giorno, 100.000/mese) e va attivata dal titolare dopo averli alzati. Provata con provider finto (`check-i18n-offline` 4b, `check-i18n-auto`); finché DeepL non risponde o è a quota esaurita resta l'inglese del dizionario. **Prova reale DeepL (EN/FR/ES/RU) non eseguita**: la rete dell'ambiente di prova non la raggiunge e la password del TEST è del titolare.
* **Avatar da foto, assistente «Come giocare» in FR/ES/RU**: nessuna modifica nuova.
* **Billing/Appodeal su store e dispositivo**: vedi sezione blocchi esterni.

## Esiti dei test (esiti reali)
| Prova | Esito |
|---|---|
| `check-responsive` completo (996 schermate, Chrome) | 1 problema trovato (scheda comitato a 320 px: riga «Iscritti / Volontari» più larga della scheda) → corretto; rieseguito il sottoinsieme telefono: **verificato, 83 schermate, nessun problema** |
| `check-radical-change` (esteso alla decisione del giocatore), `check-territory-page(-browser)`, `check-territory-ui/-browse/-legibility`, `check-committee-filters/-founding`, `check-rally-buttons`, `check-campaign-layout`, `check-qa-ui`, `check-government-layout`, `check-party-life-layout`, `check-weekly-variety`, `check-diplomacy`, `check-ask-game`, `check-name-placeholders`, `check-finance`, `check-initiatives-ui`, `check-photo-avatar`, `check-group-directive`, `check-identity` | tutti exit 0 |
| `check-i18n-offline` (censimento a zero lacune), `check-i18n-pages`, `check-i18n-auto`, `check-i18n-languages`, `check-language-flow` | exit 0 |
| `check-ads-mrec`, `check-billing-catalog`, `check-appodeal`, `check-appodeal-ios`, `check-app-identity`, `check-capacitor`, `check:android` | exit 0 sull'albero di lavoro; in checkout pulito `check-appodeal` e `check-app-identity` non partono perché mancano il link di `node_modules` e i file generati da `cap sync` (limite del checkout, non del codice) |
| Long-run 7 carriere | non rieseguito (nessuna modifica al motore di simulazione; il cambio radicale promosso è fuori dal ciclo settimanale) |

## Build (rigenerate nel secondo giro con il nuovo www 20261205-4)
* **Android** `it.matteobianchi.politicando2026`: AAB `android/app/build/outputs/bundle/release/app-release.aab`, **versionCode 10 / versionName 1.0.9**, 20.969.162 byte, `jar verified`, firma originale (SHA-256 del certificato `BC:E5:36:B3:6B:0E:CA:4D:13:73:74:34:8F:87:1D:5F:B5:F9:EC:77:5F:5D:1C:33:A3:5C:23:3A:05:A9:91:02`), manifest unito con versionCode 10 / 1.0.9, **SHA-256 AAB `f0cb944031011639fddde51cb5f0ae743d5bbe72fd5c66b036e9f4639b294d4d`**. Non caricato su Google Play. **Verificato su dispositivo: no.**
* **iOS** `it.politicando2026.app`: archivio Release compilato (`xcodebuild archive`, Xcode 27.2, Appodeal 4.4.1 e StackConsentManager/UMP inclusi) ed esportato in locale (`ios/build-release/export-20261205c/App.ipa`, 22.053.626 byte, SHA-256 `f8f037cad4d3fcbf8877f7013d29b26256ce879e6956368e6e229e38c282d73a`), firmato **Apple Distribution (team 29HKABRSNK)**, `codesign --verify` ok. Versione **1.0.4 (6)**: non cambiata perché il controllo `check-app-identity` del titolare la fissa e da qui non è verificabile quale build sia già su App Store Connect (esistono archivi locali 1.0.4 (5) e (6)): **se la 6 è già stata caricata, va alzata a 7 (o 1.0.5) in `project.pbxproj` e in `check-app-identity.mjs`**. Non caricato. **Verificato su dispositivo/simulatore (banner, interstitial, rewarded, MREC): no.**

## Git e Worker TEST
* Commit `a93cf3a6` su `feature/inmobi-integrazione` (spinto senza force). Contiene anche, per decisione del proprietario, il lavoro iOS/Appodeal 1.0.4 che prima era solo locale: plugin Swift (identico al backup `docs/qa/backup-swift/…20261203-2300.bak`), `Package.swift`, privacy manifest, `Info.plist`, `ios.includePlugins`, configurazioni SKAdNetwork, script di prova iOS.
* Worker **`politicando-test`** ridistribuito: Current Version ID **`e37910d6-29eb-41c6-af7f-046e764a088e (con `TRANSLATE_EN_PRIMARY=1`, solo sul TEST)`** (database, KV, R2, password e segreti invariati; variabili `TRANSLATE_*` non segrete mantenute). Nessun deploy di produzione.

## Stato per piattaforma (onesto)
| Voce | Implementato | Testato | API reale | Compilato | Dispositivo | Blocco esterno |
|---|---|---|---|---|---|---|
| Billing Android / iOS (catalogo, prezzi dallo store, entitlement, Worker di verifica) | sì | sì (`check-billing-*`) | no | AAB/IPA sì | no | prodotti e credenziali negli store; `BILLING_PURCHASES_ENABLED` di produzione non verificabile da qui (file `true`, dashboard `false`, TEST assente): non attivato |
| Appodeal Android (4 formati, Ad-Free) | sì | sì | no | sì | no | prova con annunci di prova su telefono |
| Appodeal iOS (4 formati, MREC) | sì | sì (statico) | no | sì (archivio Release) | no | prova su simulatore/dispositivo con annunci di prova |
| DeepL (fr/es/ru solo via Worker; en dizionario + DeepL) | sì | sì (simulato) | **no** | – | no | prova reale: serve la password del TEST |

## Azioni del titolare (solo quelle necessarie)
1. **Verifica del TEST e prova DeepL reale**: `npm run verify:test-deploy` con la password del TEST; poi, dal gioco TEST, scegliere Français / Español / Русский e controllare una schermata.
2. **iOS**: confermare su App Store Connect quale build è già caricata; se la 6 è usata, alzare versione/build (vedi sopra), rifare `xcodebuild archive` + export e caricare con Transporter.
3. **Android**: controllare in Play Console il codice di versione più alto già usato (se supera 10, alzare); caricare l'AAB in un test interno.
4. **Prove su dispositivo** con annunci di prova: banner, MREC, interstitial, rewarded, Ad-Free su Android e iOS.
5. **Store**: Play Console (prodotti, base plan, service account, RTDN) e App Store Connect (prodotti, chiave IAP, Notifiche V2, accordo Paid Applications) come in `docs/acquisti-in-app.md`; poi impostare `BILLING_PURCHASES_ENABLED` e le credenziali solo nei Secret/variabili del Worker.

## Terzo giro (2026-12-05): UI, gameplay, traduzioni
| Voce | Esito |
|---|---|
| Rivoluzione (Istituzioni → Rivoluzione), Promesse con prove, giornale territoriale, Territori («Le mie amministrazioni», «Cittadini e paese»), Referendum con soglie, Campagna a tendina, Organizzazione/Segreteria a fasce | implementati; screenshot a 320/375/768/1440 in `docs/qa/screenshots/rc-finale/` |
| Test eseguiti (exit 0) | radical-change, promise-evidence, program(-store/-ui/-guide/-editor), promise-feasibility/-agenda/-tools/-reminders, referendum-ui/-guided/-link, campaign-order/-layout/-ui, weekly-variety, committee-filters/-founding, territory-ui/-legibility/-nav, party-life-layout, qa-ui, sections, laws, parliament-page, initiatives(-ui/-guided), finance(-order/-activities), guide, ask-game, i18n-auto/-languages/-offline/-pages, billing-*(5), appodeal(-safety/-ios), ads-mrec/-killswitch/-states, funds-ad |
| NON eseguiti | `check-campaign-start` (oltre 10 minuti, solo motore, lentezza preesistente), `check-responsive` completo (oltre 280 s), long-run 7 carriere (motore di simulazione invariato) |
| `build:www`, `check:www`, `cap sync android`, `check-capacitor` | exit 0 (www 20261205-4) |
| Telefono Android (Android 16) | APK debug con id `…politicando2026.dbgtest` (l'app installata ha firma diversa: non sovrascritta) installato e avviato; il plugin Billing risponde (`connect` ok, `queryProducts` → prodotti non disponibili, atteso fuori da Play). Nessun log Appodeal nell'avvio. **Non provati**: banner/MREC/interstitial/rewarded e acquisto (l'iniezione di tocchi via adb è bloccata dal telefono; nessun License Tester) |
| iOS dispositivo | non provato (nessun iPhone collegato) |
| Worker TEST | ridistribuito, Version ID `74bf143f-c62a-4a55-9a6b-eec5d6de0ab1`, con `TRANSLATE_EN_PRIMARY=1` e `BILLING_PURCHASES_ENABLED="true"` (verifica lato server resta fail-closed senza credenziali store). Il TEST è ad accesso riservato: senza password si è verificato solo che l'API risponde 401 |
| Commit | `cb516e89` spinto su `origin/feature/inmobi-integrazione` senza force |

## Quarto giro (2026-12-05): Billing, pubblicità, lingue, gameplay, Rivoluzione, tema natalizio
Legenda: **codice** = implementato · **test** = test automatico passato · **dispositivo/store** = verificato su telefono, simulatore o console.

| Area | Codice | Test | Dispositivo / store |
|---|---|---|---|
| Permesso `com.android.vending.BILLING` nel manifest, versione 1.0.10 (11) | sì | `check-android` (INTERNET + BILLING), manifest unito e manifest dentro l'AAB firmato | AAB prodotto e firmato con la chiave di upload esistente (stessa impronta SHA-256 dei precedenti); **non caricato** |
| Prezzi solo dallo store, «Disponibile prossimamente» senza prezzo | sì | `check-billing-client` (60), `check-billing-catalog` (18), worker 34, apple 36, storekit 23 | **non verificato**: nessun accesso alle console né a un dispositivo con Play/Sandbox |
| Appodeal (attivo) / InMobi (legacy), formati, MREC, Ad-Free, kill switch | commenti chiariti | ads-mrec 22, ads-killswitch 23, ads-states, appodeal, appodeal-ios, appodeal-safety, banner-layout, banner-home | **non verificato in questo giro**: nessun dispositivo Android collegato (adb vuoto), nessun iPhone |
| Lingue it/en/fr/es/ru, menu con nome nativo, bandiera e spunta, `languageChosen()` | sì | `check-language-menu`, language-flow, first-run, i18n | solo Chrome; FR/ES/RU passano dal Worker (DeepL) con cache e fallback |
| Candidati (qualità del bacino da partito, territorio, tipo di voto; dieci statistiche) | sì | `check-candidate-quality` (13), candidate-roster, races | — |
| Indicatori grafici (Organizzazione, Finanze senza duplicati) | sì | finance, finance-order, ui-sections | screenshot in `docs/qa/screenshots/rc-finale/` |
| 238 titoli delle proposte (34 aree × 7 strumenti), traduzione inglese | sì | `check-law-titles` | — |
| Rivoluzione come movimento di molte settimane (otto tappe, azioni, decisioni, esiti non garantiti, conseguenze permanenti, vecchi salvataggi) | sì | `check-radical-movement` (motore + negozio + salvataggio), `check-radical-movement-ui` (Chrome 320–1440, inglese), `check-radical-change` | screenshot `rivoluzione-*` |
| Tema natalizio 5/12/2026 – 6/1/2027, spento il 7/1 00:00 Europe/Rome | sì | `check-christmas-theme` (22) | — |

Non fatto / bloccato: verifica su dispositivo di Appodeal e Billing; prodotti e prezzi reali sugli store; segreti e notifiche server (Play service account, RTDN, Apple V2) sul Worker TEST non consultabili da qui; AAB e IPA non caricati; Worker di produzione e relative variabili non toccati.

AAB di questo giro: `android/release-out/politicando-1.0.10-11-release.aab` (firmato con la chiave di upload esistente, SHA-256 del file `4ee9839bdb4982c8d382299d865fc218fd6ec45c712d1ac5fa09989ae0b14b0c`, impronta del certificato invariata rispetto ai precedenti; www 20261205-7). Non caricato su nessuno store.
Commit `36040f24` + `69fb0139` spinti su `origin/feature/inmobi-integrazione` (nessun force). Worker TEST ridistribuito: Version ID `24b23e8f-e962-4c27-9590-3551e030d3e0` (con `TRANSLATE_EN_PRIMARY` e `BILLING_PURCHASES_ENABLED="true"`; produzione non toccata).

## Quinto giro (2026-12-06): Natale curato, anello Capitale, bandiere, Rivoluzione, weekly-vs, prestazioni (1.0.11, versionCode 12)
| Voce | Codice | Test automatici | Verifica reale |
|---|---|---|---|
| Natale: girlanda con luci calde e alone, scintillio lieve, neve a 3 livelli, rametto/stella nelle testate (seguono «Neve natalizia»), date invariate | sì | `check-christmas-theme` (25), `check-christmas-snow-setting` (9) | screenshot Chrome 390/1280 in `docs/qa/screenshots/rc-natale/`; non su telefono |
| Capitale politico come anello | sì | `check-career-capital-ring` | — |
| Bandiere SVG dei 20 Paesi (elenco, negoziato, crisi, trattati) | sì | `check-diplomacy-flags` (9), `check-diplomacy` | screenshot `bandiere-20-paesi.png` |
| «Avvia la Rivoluzione» = `radicalFound`; vecchia mossa «Tentativo diretto» | sì | `check-radical-movement-ui` (doppio clic = una fondazione) | Chrome |
| Google `weekly-vs` → `weekly` (client e Worker; il plugin nativo non rimappa) | sì | `check-billing-catalog` (19), `-client` (61), `-worker` (34) | **non su Google Play reale** |
| BETA su en/fr/es/ru | sì | `check-language-flow`, `-menu`, i18n-* | Chrome |
| «Chiudi settimana»: feedback immediato; salvataggio senza parse/stringify ripetuti (~230→~140 ms/settimana in Node) | sì | `check-close-week-immediate`, `check-responsiveness`, saves, save-resilience, tiered-storage | misura Node/Chrome; **non misurato su telefono** |
| MREC: margine di 16 px da barra alta e Lowbar, nascosto durante lo scroll veloce | sì | `check-ads-mrec` (22) | **non provato su dispositivo** |
| Schermata di avvio con scheletro | sì | check-boot-failure, first-run | tempi locali (`scripts/measure-startup.mjs`), non su rete reale |

Batteria: tutto passato (billing, ads, appodeal, layout, contrasto, salvataggi, qa-ui, i18n). `check-responsive` ha superato il tempo massimo (280 e 420 s) senza esito: **non considerato superato**; `check-responsiveness` passa.
AAB: `android/release-out/politicando-1.0.11-12-release.aab`, SHA-256 `113fc097c78815208917865f3e972a6ec048037c8005fb21e46c4dceecbb446b`, `jarsigner` verificato, certificato identico ai precedenti (BC:E5:36:B3…), permesso BILLING presente, package `it.matteobianchi.politicando2026`. Non caricato.
Bloccato/non provato: Appodeal e acquisti su dispositivo; prodotti e prezzi sugli store; collegamento al Worker TEST (vedi `docs/acquisti-in-app.md`, sezione 6/12/2026); Production non toccata.

### Aggiornamento finale (2026-12-06): lingue e AAB definitivo
- Selettore lingue: all'avvio solo Italiano e English (nessuna etichetta); nel menu rapido e in Impostazioni fr/es/ru visibili ma disabilitati con «In arrivo» / «Coming soon» / «Bientôt disponible» / «Próximamente» / «Скоро»; `AVAILABLE_LANGUAGES` in `src/core/settings.js` (la riapertura futura è una riga); `setLanguage()` e `saveSetting()` rifiutano le lingue non aperte; una preferenza salvata fr/es/ru torna all'italiano. Traduzioni e codice delle tre lingue conservati. Test: `check-language-menu`, `check-language-flow`, `check-i18n-languages`, first-run: passati. Screenshot `docs/qa/screenshots/rc-natale/lingue-in-arrivo-*.png`.
- Deploy TEST **non eseguito**: `wrangler.test.jsonc` contiene ancora i segnaposto (ID KV, ID D1, `PUBLIC_BASE_URL`); gli ID reali sono solo nel file locale ignorato da Git. `check:publication` passato; `wrangler whoami` autenticato.
- AAB: `android/release-out/politicando-1.0.11-12-release.aab`, SHA-256 `02dc5d64c648038218e97d9c08a1caf0dca4c2c791ec0f6531c0f6e820bd79c6` (sostituisce quello del quinto giro); manifest dall'AAB (`bundletool`): package `it.matteobianchi.politicando2026`, versionCode 12, versionName 1.0.11, `com.android.vending.BILLING`; certificato BC:E5:36:B3… identico ai precedenti. Non caricato.
