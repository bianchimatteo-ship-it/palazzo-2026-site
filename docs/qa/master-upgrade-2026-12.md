# Master Upgrade — dicembre 2026 (secondo passaggio completo)

Stato: lavoro del secondo prompt «COMPLETE MASTER UPGRADE» sopra il primo passaggio (commit `a78e05e2`). Pubblicazione: solo TEST (con Test Lab), mai produzione. Il messaggio conteneva «push e deploy su TEST» nell'intestazione e «non fare commit, push o deploy» al punto 0: è stata seguita l'intestazione, come nel giro precedente.

## 1. Pagine migliorate

| Pagina | Che cosa è cambiato |
|---|---|
| Tutte | Strato visivo unico oro + antracite (`evolution.css`, blocco «Master Upgrade II»): pulsante primario oro con filo tricolore negli hero, secondario scuro con bordo oro, ghost, pericolo, link testuale, schede con bordo oro, tabelle, badge, stati vuoti, anello di focus oro. Nessun pulsante grigio generico. |
| Sondaggi → «Per tipo di voto» | Vista riscritta (`vote-types.js` + `vote-types-view.js`): politiche, europee, regionali, provinciali, comunali, ciascuna con la propria serie. Intenzioni, proiezione (seggi / premio / ballottaggio / pesi provinciali), evoluzione, confronto istituti (intervallo con campione ridotto e margine), affluenza e indecisi, distribuzione territoriale (heatmap; per comunali/provinciali locale contro regione), blocchi, voto precedente (reale 2022 solo per le politiche, per gli altri i risultati della carriera), fiducia/priorità/fedeltà, flussi. Etichette *reale / simulato / stima / proiezione*; i dati nazionali non vengono mai riusati come sondaggio locale. |
| Percorso (6 sezioni) | Ogni scheda apre con un quadro proprio: binari (Percorso), probabilità e radar delle reputazioni (Progressione), cronologia degli incarichi in stile Gantt (Incarichi), anello degli impegni (Impegni), polso mensile (Cronologia), anello degli obiettivi (Obiettivi). I poteri non ancora a portata sono ripiegati. |
| Vita personale | Pagina ricostruita: equilibrio con radar, persone (partner, figli, genitore, amici) con profilo, stato d'animo, legame, andamento, ultimo contatto e azioni mirate; calendario personale con penalità se salti l'impegno; «conseguenze in arrivo» (anche ritardate); azioni raggruppate per scopo (schede senza testo tagliato). Motore `personal-engine.js` v3 con migrazione dei salvataggi v1/v2. |
| Persone e liste | «Organico» in tabella stile squadra: ordinabile per legame, 7 competenze e potenziale, filtro per ruolo, celle colorate, confronto di due persone su radar (o contro la media del partito) con punti di forza/debolezza. Restano schede, incarichi, liste. |
| Organizzazione | Nuova banda «Segreteria e incarichi»: incarichi coperti, compatibilità media, sezioni vive, elenco dei 9 incarichi con titolare e compatibilità, vitalità delle sezioni (barra composta). Collegata a Persone e liste (nomina lì, effetto sul `staff-engine` già esistente, nessuna duplicazione). |
| Attuazione | Quadro operativo: KPI (in attuazione, in ritardo, efficacia, copertura), leggi per fase (barra composta), tabella con responsabile, fase, scadenza, progresso, costo, ostacoli/promessa collegata. Tolto il riepilogo duplicato. |
| Cittadini e territori | Radar della regione contro la media nazionale e legenda delle fonti (*dato reale* / *simulazione* / *percezione*). |
| Finanze | Spread con scala 0–500 (la barra non esce più dal binario), valore mostrato in pb. |
| Attività | Filtro «Del mio incarico» corretto (usa `activityForMyRole`: pertinente e con poteri/requisiti reali). |
| Animazioni | Entrata a cascata delle schede, risposta dei pulsanti, apertura morbida dei pannelli, luce d'ambiente per luogo (piazza, studio, seggio, aula, regia) e ingresso della scena: solo transform/opacity, solo in modalità Complete, nulla con Ridotte/Disattivate e `prefers-reduced-motion`. |

Componenti condivisi nuovi (4, nessuna dipendenza esterna): `src/ui/chart-kit.js` → `donut`, `stackedBar`, `rangeChart`, `radar`.

## 2. Correzioni tecniche (14 punti)
1. Limite incarichi per persona: `MAX_POSITIONS_PER_PERSON = 2`, contato sulla persona e non sul totale (`people-engine.js`).
2. Etichette IT/EN degli incarichi (coppie nel libro frasi; `check-evolution-i18n` pulito).
3. `formAllows()` fail-closed con alias legacy (`game-modes.js`): forma sconosciuta o istituzione sconosciuta = non permesso; nessuna forma = permesso (salvataggi vecchi).
4. Scala dello spread (vedi sopra).
5. `check-data-coherence` ora incrocia: incarichi (stato = vista = pagina, massimo per persona, titolare nel roster), sondaggi, seggi, ciclo delle leggi (nel registro o statuto, stato approvato, fase 1–4 — non più valido «solo perché `step >= 1`»), efficacia/copertura 0–100, vita personale (salvataggi v1/v2 portati alla forma attuale, legami e calendario in intervallo), media nazionale.
6. Condizioni di attivazione delle decisioni: «testo fermo in commissione» richiede una legge davvero in commissione (`openLawInCommission`); «dossier in ritardo» richiede un'opera ministeriale in ritardo reale.
7. Filtro «Del mio incarico» (vedi sopra).
8. Test delle 6 nuove decisioni: `check-master-decisions` (condizioni, scelta predefinita gratuita, almeno 3 scelte, effetti, rischio/ritardo, tetti, raffreddamento).
9. Screenshot mappati male: sostituito `capture-master-upgrade.mjs` con `capture-all-pages.mjs` (ogni pagina e ogni scheda, letta dalla pagina; il report registra la scheda realmente mostrata).
10. Avatar: `check-avatar-ownership` ora controlla le miniature di **tutti** gli articoli a pagamento degli 8 campi premium (ben formate, diverse dal look vuoto, nascoste senza possesso).
Salvataggi vecchi: verificati con `check-saves`, `check-old-saves-votes` e la migrazione della vita personale nel test di coerenza.

## 3. Attività e decisioni
Nessuna attività o decisione nuova in questo giro: le 100 attività e le 6 decisioni del primo passaggio coprono già il bisogno di varietà (richiesto «solo se portano varietà reale»); il lavoro è andato sulla correttezza delle condizioni e sui test.

## 4. Prestazioni (misurate, Chrome headless, mediana di 3 avvii, viewport mobile 390; `scripts/measure-performance.mjs`)
Prima = checkout `cc767623`, dopo = lavoro corrente; seconda misura a macchina libera (la prima, con altri test in corso, dava gli stessi ordini di grandezza).

| Voce | Prima | Dopo |
|---|---|---|
| Avvio fino al menu | 308 ms | 308 ms |
| Moduli JS caricati all'avvio | 217 | 218 (+1) |
| JS / CSS all'avvio | 6401 / 1013 KB | 6479 / 1054 KB (+78 / +41 KB) |
| Sondaggi › tipo di voto (disegno) | 36 ms · 32 svg | 64 ms · 9 svg |
| Sondaggi › quadro | 65 ms | 52 ms |
| Pagine (mediana, ms): panoramica / partito / persone / sondaggi / parlamento / governo / leggi / attuazione | 110 / 243 / 2946 / 111 / 180 / 110 / 146 / 183 | 99 / 245 / 2946 / 113 / 173 / 111 / 163 / 213 |
| Finanze | 545 ms | 978 ms (vedi nota) |
| Listener dopo 3 giri su 14 pagine | 79 | 80 |
| Animazioni attive in scena | 11 | 11 |

Note oneste:
- **Finanze**: la mediana peggiora, ma il profilo mirato (4 aperture per checkout, con e senza animazioni) dà 235–720 ms prima e 250–960 ms dopo con lo **stesso DOM** (2053 nodi, 128 KB) e senza differenza dovuta alle animazioni: la misura oscilla di ±400 ms. Nessuna regressione dimostrata, ma neanche una prova che non ci sia.
- Nodi DOM e heap dopo i giri variano tra le esecuzioni (11 900–18 100 nodi; 32–52 MB) per il timing del garbage collector, sia prima sia dopo: **nessuna perdita dimostrata né esclusa** con questo strumento; i listener restano stabili (79 → 80).
- «Persone» ≈ 2,9 s sia prima sia dopo (preesistente, non peggiorato).
- Il numero di moduli da solo non è una prova: i tempi sono quelli sopra. **Verifica su dispositivo fisico: non eseguita.**

## 5. Screenshot prima/dopo
- `docs/qa/master-upgrade-2026-12/prima-completa/` — HEAD `cc767623`: 68 viste × 320/390/820/1280 (270 immagini) + `report.json`.
- `docs/qa/master-upgrade-2026-12/dopo-completa/` — lavoro corrente, stesso script `capture-all-pages.mjs`, stesse viste (271 immagini) + `report.json`.
Il report registra per ogni vista pagina, scheda realmente mostrata, titolo, scroll orizzontale ed errori JS. Entrambe le serie sono state ricompresse (JPEG q60, mobile a 0,6×) per peso nel repository.
- Scroll orizzontale: trovati due nuovi a 320 px (`partito › organizzazione`, `leggi`), **corretti** (griglia incarichi con `min(300px,100%)`, riepilogo «a colpo d'occhio» delle leggi con colonne `minmax(0,1fr)`) e ricatturati. Resta `elezioni › programma` a 320 px, **preesistente** (presente anche nella serie «prima»).
- Errori JS in tutte le viste: nessuno.
- Le cartelle `prima/` e `dopo/` del primo passaggio restano per storico.

## 6. Test (passata finale dopo `version:build`, timbro `20261215-1`; ogni esito è un'esecuzione reale)
- **Passati (42)**: `check-build-stamp`, `check-data-coherence` (esteso), `check-people-life`, `check-people-stats`, `check-master-decisions` (nuovo), `check-avatar-ownership` (esteso a tutti gli articoli premium), `check-avatar`, `check-saves`, `check-old-saves-votes`, `check-statutes`, `check-laws`, `check-game-mode`, `check-game-mode-ui`, `check-events`, `check-daily-events`, `check-ui-motion`, `check-scene-motion`, `check-observatory` (marcatori aggiornati alla nuova vista), `check-observatory-ext`, `check-observatory-page`, `check-party-life`, `check-staff`, `check-role-activities`, `check-activity-audit`, `check-activity-i18n`, `check-i18n`, `check-i18n-offline`, `check-i18n-pages`, `check-i18n-release`, `check-i18n-languages`, `check-evolution-i18n`, `check-chart-contrast`, `check-parliament-page`, `check-government-layout`, `check-local-life`, `check-initiatives-ui`, `check-button-contrast`, `check-button-palette`, `check-territory-ui`, `check-polls-sections`, `check-qa-ui`, `check-home-mobile` (scaduto una volta con due flussi di test in parallelo, passato da solo).
- **Fallito (1)**: `check-weekly-variety` — **preesistente**: fallisce identico su HEAD pulito (`richiesta-partito` ripetuta due settimane di fila); non toccato, soglia invariata.
- Durante il lavoro sono stati trovati e corretti: contrasto del pulsante primario oro (grafico dentro il pulsante misurato sul fondo scuro: aggiunto `background-color` oro oltre al gradiente), stringhe inglesi mancanti (censimento offline, tour delle pagine in inglese), due scroll orizzontali nuovi a 320 px.
- **Non eseguiti** in questa passata: `check-responsive` (supera i 600 s anche su HEAD), i restanti ~380 script `check-*` della suite completa `check:all`, la verifica autenticata del sito TEST (richiede la password), i dispositivi fisici.

## 7. Non fatto / limiti (dichiarati)
- **Camere / Governo**: duplicati non rimossi in questo giro (il banner «In carica», la scheda «Governo in carica all'avvio» e i KPI della panoramica ripetono in parte gradimento e presidenza). Il ciclo delle leggi è corretto nei dati e nel test, ma la ristrutturazione grafica delle due pagine non è stata fatta.
- **Territori**: demografia estesa (natalità, migrazioni, reddito, imprese) non aggiunta: il motore sociale non ha queste serie e non si inventano dati. Fatti: radar contro la media, legenda delle fonti.
- **Animazioni delle scene**: aggiunti luce d'ambiente per luogo e ingresso; nuove gestualità/camere per attività non scritte (le 100 attività hanno già scena).
- **Home / Partito / Elezioni / Avatar**: ricevono lo strato visivo globale (pulsanti, schede, tabelle) ma non una ristrutturazione dedicata.
- **Vita personale**: bilanciamento dei legami con giocatore negligente da rivedere (scendono a «Distante» in modo deciso).
- `check-weekly-variety` fallisce anche su HEAD pulito; `check-observatory` è instabile (~1 su 8, anche su HEAD); `check-responsive` supera i 600 s: soglie non toccate.
- Verifica autenticata del sito TEST (password) e dispositivi fisici: non eseguite da me.
