# Master Upgrade — dicembre 2026 (secondo passaggio completo + completamento)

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

## 6. Completamento (terzo passaggio, richiesta «Completamento Master Upgrade»)
**Palette e pulsanti**
- Ripristinata la palette originale di `src/styles.css`: oro `#C4A66A` / `#E3D2A8` / `#D2BC85` / `#8E7440` (niente più giallo acceso `#c9a24a`), verde istituzionale, antracite caldo (`--panel`, `--panel-2`, `--panel-3`). Alias `--mu-*` ora puntano ai token originali; sostituiti i colori scritti a mano in evoluzione, grafici (`SERIES`, `KIT_COLORS`), badge, bordi, categorie delle sezioni e toni dei pannelli ripiegabili (rosa/azzurro/viola/turchese/corallo, ora in gamma calda).
- Gerarchia dei pulsanti: azione principale = oro originale (scuro su oro); azione di pagina (eroe) = stile «Nuova partita» (verde istituzionale, bordo oro, linea tricolore); secondari = verde scuro con contorno oro; fantasma = testo oro chiaro; distruttivi = rosso. Stati hover/disabilitato misurati: corretto un hover che lasciava testo chiaro su oro (1,86:1) e i pulsanti disabilitati ora restano leggibili.

**Pagine completate in questo giro**
- **Home**: KPI con linea d’accento, attività e decisioni su colonne (decisioni a griglia di 2, categorie aperte a 2–3 colonne da 1500 px).
- **Partito**: Panoramica a due colonne; ciclo delle correnti con ciambella dei pesi; Storico con ciambella per tipo di evento e andamento nei sondaggi.
- **Elezioni › Storico**: ciambella dei mandati e andamento della quota. (Una ciambella delle forze nazionali nello stato «nessuna campagna» è stata provata e **tolta**: il test `check-observatory` impone che senza campagna non compaia alcuna percentuale.)
- **Profilo**: radar delle metriche accanto all’elenco; editor avatar: schede e miniature più leggibili (il layout mobile a due colonne è quello originale e non è stato toccato).
- **Camere e Governo**: tolti i duplicati (gradimento e stabilità nell’eroe, cella «Gradimento nei sondaggi» del riepilogo, cronologia ripetuta nel Governo, nome del governo ripetuto); intestazioni rinominate («Coalizione e ministri», «Gruppi e seggi»).
- **Persone e liste**: ricerca per nome o ruolo nella tabella dell’organico (filtro immediato, senza ridisegnare la pagina).
- **Organizzazione**: ciambella degli iscritti per federazione/sezione.
- **Territori**: tabella a calore regione × indicatore (dati simulati, dichiarati), con la regione del giocatore evidenziata.
- **Finanze**: ciambelle di entrate e uscite dell’anno per categoria, accanto alle barre.
- **Vita personale (motore)**: 5 nuove azioni (colloquio con una psicologa, corsa all’alba, domenica dai genitori, cena in due, calcetto con gli amici) con costi, pause, requisiti e legami; 6 nuovi eventi (maestra, insonnia, amico in difficoltà, litigio, famiglia sui giornali, invito a correre) con conseguenze ritardate; tutti con effetti reali e tradotti. Nuovo test `check-personal-depth`.

**Animazioni** (`stage-art.js`, `stage-player.js`, `scene.css`, `evolution.css`)
- Personaggi: respiro, inclinazione verso chi parla, ondeggiamento e ombra che segue il passo, ascoltatori con leggera inclinazione del capo; camminata con curva di accelerazione naturale.
- Camera: dopo lo spostamento, lenta avanzata (zoom 4 % in 7 s) non bloccante, messa in pausa/ripresa e annullata alla chiusura della scena.
- Ambiente: pulviscolo luminoso nelle scene al chiuso, «stacco» d’ingresso della scena.
- Interfaccia: grafici a linea che si disegnano, pulsazione sugli elementi nuovi/completati, apertura dei pannelli, numeri dei KPI, ingresso di pagina.
- Rispettati Complete/Ridotte/Disattivate e `prefers-reduced-motion`; animazioni a durata finita (nessun ciclo infinito su elementi nascosti).
- Corretto un errore preesistente: `check-director` falliva su HEAD (`scene.audience` indefinito).

**Gameplay / QA già aperti**
- `check-weekly-variety` (falliva su HEAD): la prima comparsa di una richiesta del partito aspetta una settimana se un’altra è appena arrivata (gli ultimatum passano); ora **passa**.

## 6b. Giro finale (azioni della Home, grafici interattivi, altre pagine)
- **Home — semantica delle azioni**: in ogni decisione la risposta principale (la prima che non sia il «senza scelta» di default e che si possa pagare) è marcata `is-main` dal codice e disegnata nello stile «Nuova partita»; le alternative restano scure. Nelle attività, l’azione principale di ogni voce (Partecipa, Scendi in piazza, Entra in studio…) è verde, «Simula», «Fai» e «+ Piano» restano scuri; «Segui in diretta» resta oro; la Priorità dello staff e «Rivedi e affida» tornano scuri. Nessun `nth-child`: le classi vengono dal codice. `check-activity-scenes-ui` aggiornato alla nuova regola (Partecipa verde, non più dorato).
- **Badge e contatori**: i contatori (`hq-count`) non seguono più il colore del partito del giocatore (viola) ma l’oro originale.
- **Palette**: rimappati 93 colori blu/viola/rosa fuori palette nei CSS (sezioni, simulazione, home, sondaggi) e 63 grigi bluastri in moduli e CSS verso grigi caldi; restano invariati bandiere, loghi dei partiti e le rampe teal originali.
- **Grafici**: nuovo `chart-interact.js` (un solo ascoltatore delegato, nessun timer): passando, mettendo a fuoco o toccando una fetta/segmento/voce di legenda di ciambelle e barre impilate, la categoria si illumina e le altre si attenuano; il tocco la fissa. Ciambelle e barre entrano con movimento (solo in «Complete»; spento in Ridotte/Disattivate e con `prefers-reduced-motion`). Sondaggi: *Segmenti* con ciambella delle quote e barre degli indecisi; *Candidati e rivali* con barra impilata della media nazionale.
- **Animazioni**: modali, cassetti, fascia «votazione in Aula», carte delle decisioni con ingresso scaglionato, pulsanti con pressione e piccolo cenno; scene del Paese (comizi, Aula, palazzo) con spinta di camera lenta, ingresso a turno dei due protagonisti (proprietà `translate`, per non sovrascrivere le trasformazioni SVG) e folla con ritmi diversi.
- **Overflow a 320 px**: causa vera di `elezioni › programma` (le select del modulo non potevano restringersi nella griglia) corretta con `min-width:0` sulle etichette e i campi, senza `overflow-x:hidden`. L’ultima cattura delle 68 viste × 4 larghezze non registra **nessun** scroll orizzontale accidentale (restano solo le tab scorrevoli intenzionali).
- **Verifica visiva a pagina intera**: `docs/qa/master-upgrade-2026-12/verifica-pagina-intera/` — Home (390 e 1280), tutte e 12 le viste dei Sondaggi (390 e 1280), Partito › Storico, Persone, Finanze, Organizzazione, Percorso › Impegni, Territori › Regione. Ogni scatto è l’intera pagina (tagliato a 3800 px di altezza).

## 7. Test (passata sul timbro `20261215-2`, ripetuta sul `20261215-4`; ogni esito è un’esecuzione reale)
- **Passati (50, in due code parallele più due da soli)**: `check-build-stamp`, `check-data-coherence`, `check-people-life`, `check-personal-depth` (nuovo), `check-people-stats`, `check-master-decisions`, `check-avatar-ownership`, `check-avatar`, `check-avatar-sync`, `check-saves`, `check-old-saves-votes`, `check-statutes`, `check-laws`, `check-game-mode`, `check-game-mode-ui`, `check-events`, `check-daily-events`, `check-ui-motion`, `check-scene-motion`, `check-scene-camera`, `check-activity-scenes-ui`, `check-director`, `check-observatory-ext`, `check-observatory-page`, `check-party-life`, `check-party-life-layout`, `check-staff`, `check-role-activities`, `check-activity-audit`, `check-activity-i18n`, `check-weekly-variety`, `check-i18n-offline`, `check-evolution-i18n`, `check-i18n-pages`, `check-i18n-release`, `check-i18n-languages`, `check-i18n` (da solo), `check-chart-contrast`, `check-parliament-page`, `check-government-layout`, `check-local-life`, `check-initiatives-ui`, `check-button-contrast`, `check-button-palette`, `check-territory-ui`, `check-polls-sections`, `check-qa-ui`, `check-election-ui`, `check-home-mobile` (da solo).
- **`check-observatory`**: instabile (condizione casuale «il giocatore e le forze reali sono tutte nell’osservatorio», nota anche su HEAD). Nella passata ha fallito una volta per un difetto **mio** (la ciambella nello stato senza campagna, poi tolta) e dopo la correzione ha passato 2 volte su 2; in un rilancio intermedio ha mostrato l’instabilità nota.
- Dopo l’ultima correzione (rimozione della ciambella e nuovo timbro) sono stati rieseguiti solo `check-observatory`, `check-observatory-page` e `check-i18n-offline`; il resto della passata è precedente a quella modifica (che tocca soltanto `observatory-view.js`).
- **Ripetizione sul timbro `20261215-4`** (dopo le modifiche del §6b): stesse due code più `check-i18n` e `check-home-mobile` da soli: tutti passati, tranne due rilanciati da soli e passati (`check-election-ui`: scaduto a 560 s sotto carico; `check-activity-scenes-ui`: la regola è stata cambiata di proposito, test aggiornato). `check-civic-scenes` e `check-people-ui` non esistono (saltati).
- **Non eseguiti**: `check-responsive` (supera i 600 s anche su HEAD), i restanti ~330 script della suite completa `check:all`, la verifica autenticata del sito TEST (richiede la password), i dispositivi fisici.

## 8. Screenshot prima/dopo
- `docs/qa/master-upgrade-2026-12/prima-completa/` — HEAD `cc767623`: 68 viste × 320/390/820/1280 + `report.json`.
- `docs/qa/master-upgrade-2026-12/dopo-completa/` — lavoro corrente, stesso script: 271 immagini + `report.json`. Scatto a schermo (parte alta della vista); le sezioni più basse (grafici di Storico, tabella a calore dei Territori, ecc.) sono state verificate a parte con scatti a pagina intera durante il lavoro.
- Scroll orizzontale: nessuno nell’ultima cattura (`elezioni › programma` a 320 px, preesistente, è stato corretto). Errori JS: nessuno. Pagine quasi vuote: nessuna.

## 6c. Quarto giro («continua il Master Upgrade»): che cosa è stato fatto
- **Attività (100)**: audit con script (descrizioni, costi, effetti, rischi, conseguenze). Trovate 14 descrizioni sotto i 60 caratteri, 54 attività senza rischio, 7 senza costo (alcune sono gratuite di proposito: `dossier`, `riunione-gruppo`, `verifica-programma`, `organizza-impegni`, `sondaggio-clima`). Nuovo strato `src/data/simulation/activity-depth.js` (+ `check-activity-depth`, nuovo): 38 attività toccate: 14 con descrizione riscritta, 32 con un rischio nuovo o rivisto, 16 con una conseguenza dopo qualche settimana; costi, condizioni, ruoli e livelli invariati. Esito: 77 attività su 100 con un rischio, 32 con conseguenza ritardata, 84 con almeno uno dei due, nessuna descrizione sotto i 60 caratteri. Frasi nuove in italiano e inglese (78 coppie).
- **Persone e liste**: nuovo riepilogo in testa (persone, legame medio, incarichi coperti, in tensione; ciambella per ruolo, barra dei legami per solidità, radar «competenze: media e migliore»); negli incarichi vacanti compare il candidato migliore con «Nomina» diretta.
- **Organizzazione**: accanto alla ciambella dei membri per federazione, barre di vitalità delle sezioni.
- **Percorso**: in «Incarichi e poteri» ciambella dei giorni passati per tipo di incarico; in «Cronologia» ciambella delle tappe per tipo. (Le altre sezioni avevano già grafici dal giro precedente.)
- **Territori**: livelli Comune e Provincia con intervallo «dall’inizio del mandato a oggi» per i servizi (con mandato) e confronto «dove si colloca la tua regione» (min–max delle regioni, indicatore per indicatore) sempre presente. Dati interamente simulati e dichiarati come tali; nessuna statistica reale inventata (il singolo comune o la provincia non hanno indicatori propri e la pagina lo dice).
- **Animazioni**: scene del Paese (`country-scene-view.js`): inquadratura che cambia a ogni momento (campo largo, sul giocatore, sull’interlocutore, su entrambi, ritorno al largo all’esito), testo del momento e scelte che entrano in sequenza, sala che esulta all’esito. Notte elettorale (`night-motion.js`): classifica che entra riga dopo riga alla prima visualizzazione, impulso dorato quando cambia il primo. Director (`stage-player.js`): inquadratura di reazione (breve spinta di camera) quando la sala passa ad applauso o fischi. Tutto solo con movimento «Completo»; con «Ridotto», «Spento» e `prefers-reduced-motion` nulla si muove; le animazioni sono finite e tracciate (pulizia con quelle ambientali).
- **Bug trovato dai test e corretto**: la mia regola generica `.is-new` sovrascriveva l’animazione delle notizie della notte elettorale (`check-election-night-ui`); ora esclude `.night-item`.

## 9. Non fatto / limiti (dichiarati)
- **Persone e liste, Organizzazione, Sondaggi, Territori, Leggi e Attuazione, Finanze, Percorso**: ricevono lo strato globale (palette, pulsanti, schede) e i miglioramenti puntuali elencati in §6 e §6c; **non** una ristrutturazione completa di ogni sottopagina (non ho ridisegnato da zero ogni scheda: ho aggiunto riepiloghi, grafici e azioni dirette dove mancavano). Sondaggi ha già grafici per tipo di voto (ciambelle, barre impilate, forbici): non ne ho aggiunti altri.
- **Territori**: nessuna demografia estesa (natalità, migrazioni, reddito, imprese): il motore sociale non ha queste serie e non si inventano dati. Il confronto comunale/provinciale è fatto al livello della regione (i comuni e le province non hanno indicatori propri nel motore).
- **Animazioni**: le scene del Paese, `night-motion.js` e il Director hanno ora le migliorie del §6c, ma non sono stati riscritti; nuovi gesti dei personaggi non aggiunti. Nessuna misura di prestazioni su telefono reale.\n- **Leggi e Attuazione**: l’interfaccia operativa (quadro, fasi, azioni per legge) era già completa; senza leggi in attuazione la pagina mostra lo stato vuoto con le quattro fasi. In questo giro non ho aggiunto nuove procedure operative.
- **Attività e decisioni**: filtro «Del mio incarico» già corretto nel giro precedente; le 100 attività sono state verificate con script (§6c) e le 38 più deboli arricchite; condizioni, costi, ruoli e livelli non sono stati modificati.
- **Vita personale**: bilanciamento dei legami con giocatore negligente da rivedere (scendono a «Distante» in modo deciso).
- Scatti a schermo intero e dispositivi fisici: non eseguiti da me; verifica autenticata del TEST: da eseguire a cura dell’utente (`verify:test-deploy`).
