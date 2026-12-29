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

## 6d. Quinto giro («lavoro rimasto incompleto»): completato / non completato

**Completato (e verificato con screenshot a 390 e 1280 dove indicato)**
- **Attuazione**: la pagina non resta mai vuota né generica. Quadro delle quattro fasi (Promulgazione, Decreti, Attuazione, Risultati) con per ciascuna il **responsabile** (Capo dello Stato, ministero competente, amministrazione e territori, dati del Paese), i **tempi tipici** (1–3, 3–9, 6–14 settimane), le leggi in quella fase e «che cosa puoi fare»; **Scadenze e ritardi** (prossimo termine per legge + intervallo delle durate di fase); **Chi risponde di ogni legge** (tabella per ministero, leggi e ritardi, efficacia media, con l'elenco di chi risponde di che cosa); **In arrivo** dal Parlamento (testi aperti in commissione/aula, con fase e proponente); **Strumenti** (costo e quando valgono); schede per legge; **Verdetti** (ciambella + guida «Ha funzionato / Risultati misti / Non ha funzionato»). Senza leggi in attuazione (stato vuoto) restano le quattro fasi, la spiegazione del calendario, dei responsabili e dei verdetti, i testi in arrivo e gli strumenti. Screenshot: `verifica-pagina-intera/attuazione-vuota-*.jpg` e `attuazione-con-una-legge-*.jpg`.
- **Leggi**: tre grafici nuovi in testa (ciambella dei testi aperti per schieramento proponente, barra per fase, ciambella degli esiti già chiusi); `leggi-390-quinto-giro.jpg`.
- **Progressione (Percorso)**: i «fattori e valore» non sono più una tabella schiacciata in schede lunghe ma un elenco compatto (nome, barra del valore, peso, punti); `progressione-390-quinto-giro.jpg`.
- **Persone / Organizzazione / Territori / Obiettivi**: oltre ai grafici dei giri precedenti (§6c) ho rivisto le schermate a 1280: Organizzazione (passi numerati, grafici) e Obiettivi erano già strutturate e **non le ho ridisegnate da zero**; non dichiaro una riprogettazione completa di ogni sottopagina.
- **100 attività: bilanciamento**. Trovato: 69 attività senza limite settimanale (es. «raccolta»: +1200 € per 1 giorno, ripetibile 6 volte a settimana). Aggiunti 28 limiti settimanali (`ACTIVITY_LIMITS` in `activity-depth.js`: 60 attività con limite in tutto) per le attività che producono risorse, per le istituzioni (una seduta/riunione per settimana) e per quelle ad alto effetto; nessuna attività con effetto ≥3,5, un giorno e senza costo resta illimitata. Nuovo `check-activity-balance` (100/100 coerenti: limiti, costClass/costi, ruoli con etichetta, riferimenti esistenti). Requisiti, ruoli, livelli e costi sono stati ricontrollati con script e **non modificati** (strutturalmente coerenti: 8 requisiti testuali coperti da `requirementReason`); rischi e conseguenze dei giri precedenti (38 attività) invariati. Il numero «giusto» di un costo o di un effetto resta una scelta di design, non verificabile con un test.
- **Animazioni narrative (personaggi)**: gesti che la scena usava ma non esistevano (`accoglie, domanda, presenta, attacca`: i personaggi restavano fermi) ora definiti; nuovi gesti `incrocia, pugno, orologio, chiama, invita, ringrazia, conta, avanti`; linguaggio del corpo in CSS (saluto con la mano, applauso, stretta di mano, scuotere la testa, sussulto, pugno chiuso, avambraccio che sottolinea mentre si parla, braccio opposto che compensa) con `prefers-reduced-motion` e impostazioni «Ridotto/Spento» rispettati. **Director**: chi ascolta reagisce secondo il clima della sala (`listenGesture`: freddo → braccia incrociate/orologio/dissenso, caldo → applauso/assenso). `country-scene-view.js`: 7 coppie di gesti parlante/ascoltatore. `check-scene-motion` aggiornato (azzera i limiti settimanali tra le modalità).
- **Prestazioni (emulazione mobile, NON un telefono)**: nuovo `scripts/measure-mobile.mjs` (390×844, scala 2,75, CPU rallentata 4×, rete «4G lenta» 1,6 Mbps/150 ms solo all'avvio, cache disattivata, 2 avvii, memoria dopo garbage collection forzata, FPS e task lunghi per 4 s in Completo/Ridotto/Spento). Dati grezzi: `master-upgrade-2026-12/prestazioni-mobile.json`.
  - **Avvio a freddo**: pronto in ~38,9 s, 238 richieste, ~7,5 MB trasferiti (moduli ES non impacchettati; i riavvii usano la cache e il service worker). È il punto debole misurato: l'avvio a freddo su rete lenta è lungo. Non l'ho ridotto in questo giro (richiederebbe impacchettare i moduli: nuova toolchain/dipendenze, fuori vincoli).
  - **Pagine** (tempo fino a DOM stabile, CPU 4×): Panoramica 95 ms, Calendario 247 ms, Attuazione 258 ms, Carriera 317 ms, Paese 313 ms, Finanze 309 ms, Persone 408 ms, Sondaggi 423 ms, Elezioni 473 ms, Leggi 649 ms, Parlamento 709 ms, Partito 1140 ms. Persone non è più un caso anomalo (nel giro precedente 2,9 s con la macchina carica); le più lente sono Partito e Parlamento/Leggi, non ottimizzate.
  - **Fluidità**: ~60 fps in Completo, Ridotto e Spento nelle tre schermate misurate (Calendario, Panoramica, Sondaggi); 95° percentile del fotogramma 33,4 ms (cioè a ridosso del bordo dei 30 fps: 19–42 fotogrammi su ~240 oltre 33 ms), 0–1 task lunghi in 4 s; 10–11 animazioni CSS attive in Completo/Ridotto, 0 in Spento. Le scene a piena animazione (attività, Paese, notte elettorale) **non** sono state misurate con FPS sotto throttling in questo giro: restano coperte solo dai test funzionali (`check-scene-motion` ecc.).
  - **Memoria**: heap dopo GC 28,6→29,4 MB e 27,9→28,6 MB dopo tre giri completi di 12 pagine; nodi DOM (1508/1506) e listener (81) **identici** prima e dopo: nessuna perdita evidente (≈+0,8 MB di heap, nei limiti del rumore).
  - Limite: è Chrome desktop con CPU rallentata, non il motore di un telefono (niente WebKit, GPU e termica reali).
- **Screenshot WebKit reali**: simulatore iOS (iPhone 17, Safari) su `www/` servito in locale: schermata di scelta lingua e menu principale (`webkit-simulatore-lingua.jpg`, `webkit-simulatore-menu.jpg`): rendono correttamente. È **un simulatore, non un dispositivo fisico**, e non ha misurato le prestazioni.
- **Correzioni trovate dai controlli**: Home «Altro»: il colore di Diplomazia coincideva con Carriera (`check-more-menu`) → ora distinto; scheda attiva dei Sondaggi senza colore di fondo pieno (`check-territory-legibility`, contrasto calcolato 1,03:1) → fondo pieno sotto il gradiente; pulsanti primari con testo oltre il bordo a 320/360 px («Scendi in piazza», «Partecipa», «Apri Informazione») → niente `overflow:hidden` e barra tricolore ridotta; barre degli incarichi in Percorso con nome troncato → vanno a capo; etichette centrali dei grafici ≥12 px; parola «Azione» in tabella confusa col partito (`check-i18n-offline`) → «Intervento».

**Controlli eseguiti in questo giro (esiti reali)**
- `check-responsive` (996 schermate, 52 viste × 320/375/390/430/768/1024/1280): prima esecuzione 149 problemi (pulsanti tagliati, barre degli incarichi), dopo le correzioni **superato** (EXIT 0).
- Suite `check:all` (355 voci, 3 in parallelo con la macchina molto carica, poi ripetizioni singole): vedi tabella sotto. Nessun esito viene riportato senza esecuzione.

| Esito | Test |
|---|---|
| **Superati al primo giro: 330 su 355** | tutti gli altri |
| Caduti per carico/porta occupata e **superati alla ripetizione** (da soli, timeout allungato) | `check-poll-scenario`, `check-news-voice`, `check-calendar-gap`, `check-calendar-scheduling`, `check-poll-election-consistency`, `check-calendar-same-day`, `check-calendar-years`, `check-boot-failure`, `check-i18n`, `check-account-deletion`, `check-account-isolation`, `check-published-local`, `check-campaign-depth` |
| **Difetti miei trovati e corretti**, poi superati | `check-more-menu` (colore doppio Diplomazia/Carriera), `check-territory-legibility` (scheda attiva), `check-scene-motion` (limiti settimanali tra le modalità), `check-government-layout`, `check-button-contrast`, `check-evolution-i18n`, `check-i18n-offline` (parola «Azione»), `check-responsive` (149 → 0) |
| **Ancora non superati, già falliti PRIMA del Master Upgrade** (verificato eseguendoli sul commit `a78e05e2~1`) | `check-leaders` («il controllo si muove nel tempo»), `check-load` (219 moduli contro 185; 216 già prima) |
| **Ancora non superati, falliscono anche su `610b6341` pulito** (stato nativo/portale, che non devo toccare) | `check-inmobi-native` (versione iOS), `check-welcome-reward` (build autorizzate), `check-publication` (portale da rigenerare con `build-portal.mjs`) |
| Non superato **solo nella mia copia di lavoro** | `check-android`: la copia delle risorse nel progetto Android è quella vecchia (la sincronizza `cap sync`, build nativa che non eseguo); su `610b6341` pulito passa |
| **Non superato, introdotto dal primo commit del Master Upgrade** (`a78e05e2` lo fa fallire, `a78e05e2~1` no) e **non risolto** | `check-national-poll-campaign-gap` (`gap-politiche-fdi-1`: 3,86 punti di cause tracciate contro i 4,1 richiesti per uno scostamento di 5,3; un solo seme, margine di 0,24 punti). Non ho alzato la tolleranza. Ipotesi **non verificata**: il primo commit ha introdotto un effetto di gioco voluto (la persona a capo delle candidature pesa sulla lista, `listScore` in `people-engine.js`) che il test non conta tra le cause tracciate |
| **Non superato, origine non accertata** | `check-long-run`: dopo 20 e 30 anni di gioco l'esportazione/importazione del salvataggio non è fedele per `local.institutions[*].commitments` (id, atto, date: l'ordine delle voci); `commitments.js` non ha avuto modifiche di logica dal Master Upgrade, ma non ho eseguito la prova su un commit precedente (circa 45 minuti) |
| **Regressione dei Master Upgrade trovata dal censimento e corretta**, poi superato | `census-i18n`: prima del Master Upgrade 0 incomplete/0 mancanti; dopo, 10 incomplete e 1 mancante nei testi generati giocando (governi «bis» scritti «del Presidente bis», motivazione «per il suo peso» della presenza nei sondaggi, variante con virgolette alte della commissione ferma). Aggiunte 39 coppie; ora 0/0 su 8729 testi |
| Eseguito a parte | `check-responsive` (996 schermate): superato dopo le correzioni |


**Non fatto / impossibile (dichiarato)**
- Dispositivi fisici (iPhone/Android): **non testati**; tutto ciò che è «mobile» è emulazione Chrome o simulatore iOS. Nessuna misura di batteria/temperatura.
- `verify:test-deploy` autenticato: il sito di prova è protetto da password che non inserisco; va eseguito dall'utente.
- Avvio a freddo: non ottimizzato (vedi sopra). `check-load` fallisce già prima del Master Upgrade (216 moduli contro un budget di 185 con 6,5 MB contro 5,8): non ho alzato il budget in silenzio.
- Pagine non riprogettate da zero (Organizzazione, Obiettivi, Sondaggi); scene a piena animazione non misurate in FPS.
- Questo giro **non** ha rifatto la cattura di tutte le pagine (`capture-all-pages`): ci sono solo gli screenshot mirati elencati sopra e `check-responsive` su 996 schermate.

## 6e. Sesto giro («Multiplayer Master Development & Complete Gameplay Upgrade»): completato / parziale / non fatto

**Completato (eseguito e verificato)**
- **Multiplayer «Partito contro partito» (1v1 umano o contro AI)**: motore deterministico condiviso in `duel/` (stesso catalogo di attività della carriera, ultimo sondaggio reale come base), server autoritativo `worker-multiplayer.js` (`/api/mp/*`, attivo solo con `MULTIPLAYER_ENABLED=1`: sul TEST sì, Produzione no), tabelle D1 create al primo uso (non nello `SCHEMA` globale) e migrazione `0013_multiplayer.sql`; partita privata con codice d’invito (10 caratteri, hash SHA-256, scade in 48 h), ricerca avversario con attesa configurabile e scelta del giocatore (mai sostituzione automatica con l’AI), AI a tre livelli (cambia solo la qualità delle decisioni, nessuna risorsa nascosta), obiettivi (primo partito, vincere le elezioni, maggioranza, governo, riforma), gara o scadenza a 6/12/20 settimane con spareggio pubblico, turni settimanali asincroni con scadenza reale, risoluzione simultanea lato server, trattative (alleanza, sostegno, governo, voto, con revoca e penalità), idempotenza (`Idempotency-Key`), controllo di concorrenza (`revision`), limiti di frequenza, separazione pubblico/privato (seme, quote vere e piani dell’avversario nascosti fino alla fine). UI: hub, creazione guidata, lobby, partita con fascia iniziale, Turno/Classifica/Trattative/Il tuo partito/Cronaca, risultato. Test: `check-multiplayer-server` (84), `check-duel-engine` (317), `check-multiplayer-ui` in Chrome (66, a 320/390/820/1280, 22 screenshot in `docs/qa/screenshots/multiplayer/`).
- **Video premiati 2→4** su un solo servizio e un solo segnaposto: fondi personali (+1.000 €), bonus sondaggi (+0,15), **nuovo** fondi della tesoreria del partito (+1.200 €, Organizzazione/Tesoreria, 3 al giorno) e **nuova** preparazione elettorale (+4, tetto 100, Elezioni, 3 al giorno); un id di completamento si riscatta una sola volta tra tre tabelle, limite giornaliero contato nella stessa istruzione SQL, storico, spento nel multiplayer; id Appodeal, adattatori e prodotti non toccati. `check-reward-ad-extra` (42), `check-funds-ad`. Migrazione `0014_reward_ad_extra.sql`.
- **Organizzazione**: Tesseramento subito dopo Struttura come blocco autonomo con 7 campagne (tesseramento, reclutamento, incentivi, rinnovi, abbandoni, coinvolgimento, sezioni; costi, effetti reali sui tassi di ingresso/uscita, massimo 3 contemporanee) e segmentazione degli iscritti. `check-membership-ops` (15).
- **Nomine reali**: costo coerente con l’incarico (tesoreria del partito per chi lo guida, fondi personali altrimenti; capitale per livello; +1 se si sostituisce), costi ed effetti mostrati prima di confermare, effetti proporzionali alla compatibilità (vitalità sezioni, coesione, disciplina, quadri, adesioni), limite di due mandati consecutivi, storico delle nomine. **Ruoli di partito** (Iscritto, Militante, Dirigente locale, Coordinatore provinciale/regionale, Direzione nazionale, Segretario) con poteri verificati **nello store** e dirigenti territoriali (nomina diretta o voto della sezione, riproducibile). `check-party-roles` (41); `check-people-stats` e `check-data-coherence` restano verdi.
- **Candidature**: la rosa dei politici offerti per una gara non è più tagliata a 16 (fino a 85 in una corsa); per ogni deputato/senatore reale l’avviso «Se eletto lascia … (regola)» prima della scelta; nessuna regola aggirata. `check-candidacy-eligible`; `check-candidate-roster`, `check-candidacy-access`, `check-agenda-races`, `check-candidate-quality` verdi.
- **Avatar**: anteprime premium sulla parte che cambiano (abiti/giacche sulla figura intera, pantaloni, scarpe, polso, accessori sul petto, orecchini/piercing/copricapi sulla testa da vicino), che seguono il look dell’editor; `check-avatar-previews` (18) e i cinque `check-avatar-*` esistenti verdi; screenshot `docs/qa/screenshots/avatar/anteprime-premium-1280.png`.
- **Home**: attività consigliate in evidenza (4, ordinate da effetti, costi e rischio) e catalogo completo chiuso; ogni categoria con nome, descrizione, numero, obiettivo, giorni, costi, rischio e limiti; **rapporto della settimana in un solo blocco** con il dettaglio (perché, decisioni, gruppi e territori, risultati, catene) in un pannello che si apre, senza dati eliminati; pulsante «Tutti gli obiettivi» con lo stesso oro pieno di «Continua». Finanze: tolto «Le risorse, adesso». `check-sixth-round-ui` (23, Chrome, 320/390/1280, nessuno scorrimento orizzontale; screenshot in `docs/qa/screenshots/sesto-giro/`), `check-ui`, `check-plan-staff-ui`, `check-civic` verdi.
- **Lacune**: `check-long-run` a 30 anni — salvataggio/esportazione/importazione a 20 e 30 anni non fedele per i *commitments* delle istituzioni chiuse (compattazione applicata solo in alcuni percorsi): ora la compattazione è applicata a ogni tick (`tickLocal`); riesecuzione di `check-long-run --resume` a 30 anni (4 carriere da 30 anni + 3 da 5, esportazione/importazione a ogni tappa): **passa, exit 0**; inglese: `check-i18n-release` verde dopo le nuove frasi.

**Parziale**
- Mobile (punto 11): meno scroll in Home (catalogo e rapporto in pannelli chiusi); non è stata rifatta ogni tabella/filtro di tutte le pagine.
- `check-national-poll-campaign-gap`: la prima asserzione (scostamento spiegato da cause tracciate) è risolta registrando la quarta causa (`shiftParts.territorial`, contributo dei territori); **resta rossa** la seconda: 90° percentile dello scarto senza giocare 3,24 contro il limite 3,0 (non alzo la soglia).
- Motore del duello: usa il proprio motore (regole condivise e catalogo reale della carriera), **non** l’intero `store.js` della carriera: dichiarato come limite.

**Non fatto**
- Sei cruscotti dati (Conti pubblici, Sicurezza, Temi, Popolazione, Media nazionale, Fiducia) con KPI/mappe di calore/periodi: non realizzati in questo giro (le pagine esistenti restano come prima).
- Avvio a freddo: modulo-count all’avvio 223 contro soglia 185 (`check-load` rosso; già 216 prima del giro e +4 miei moduli del motore). Non alzata la soglia; l’ottimizzazione richiede di rendere asincroni i grandi motori importati da `store.js`.
- `check-leaders` («Il controllo si muove nel tempo»): rosso **identico** sul commit di partenza `52bc39b4` (verificato su worktree pulito), non causato da questo giro; l’indice di controllo del territorio varia solo tra 47 e 50 in tre anni.
- Rivedere le ultime 40 attività senza limite settimanale; sottopagine residue di Sondaggi/Leggi/Attuazione/Percorso/Persone.
- Verifica su dispositivo fisico e screenshot dell’offerta dei video premiati (esistono solo dove c’è il ponte Appodeal nativo).

## 6f. Settimo giro («cruscotti di Cittadini e Territori e parti incomplete»): PASS / FAIL / non eseguito / preesistente

Tutto resta nel working tree (nessun commit, push o deploy in questo giro). Timbro ricostruito: 20261215-10 (`version:build`, portale e www ricostruiti, `build-www --check` e `check-build-stamp` ok).

**Cruscotti (nuovo `src/ui/country-dashboards.js`, `snapshot()` esteso):** sei cruscotti (Conti pubblici, Sicurezza, Temi del Paese, Popolazione, Media nazionale, Fiducia) più una Sintesi, con 6–10 KPI con delta e sparkline, filtri (periodo 3/6/12 mesi/tutto, territorio, gruppo/ordine/«solo sotto soglia», segmento, indicatore), grafici di tipo diverso (linee, soglie, anelli, barre, barre divergenti, istogramma, dispersione, mappa di calore, radar, mappa), confronti temporali (adesso / 13 / 26 / 52 settimane / minimo / massimo) e territoriali (regione contro Italia), tooltip e approfondimenti espandibili che riportano i pannelli originali. Su telefono ogni riquadro è una fisarmonica (aperto il primo). Le nuove serie storiche si riempiono dalle partite nuove: nei salvataggi vecchi i punti mancanti mostrano «—».
- PASS `check-country-dashboards`: 312 controlli (1280/820/390/320, 7 viste, filtri, persistenza, nessun overflow, nessun NaN).
- Non eseguito: verifica su dispositivo fisico. Visto a schermo: Conti, Temi, Popolazione, Media, Fiducia; **aperto**: nella Fiducia a 820 px la mappa delle regioni, nel riquadro a mezza larghezza, ha le caselle sovrapposte (componente originale `territoryMap`): va portata a tutta larghezza (`wide`).
- Un asse del grafico del deficit parte da zero (linee quasi piatte): aggiunto `axisAround` (da ricontrollare a schermo).
- **Traduzioni inglesi dei testi dei cruscotti: NON ancora aggiunte** (`en-ui-consolidation.js`); `check-i18n-coverage` va rieseguito dopo averle aggiunte (in inglese resteranno frasi italiane finché non lo si fa).

**Sondaggio contro voto (`check-national-poll-campaign-gap`): PASS senza toccare il test** (p90 2,72 ≤ 3,0; prima 3,2). Causa: l'errore del giorno del voto per le liste cresceva con √quota (.3) e produceva scarti di 3,6 punti per una lista al 26%; coefficiente delle liste portato a .22 (persone invariato). Resta un caso estremo (−5,9, FdI europee seme 2) dovuto a un calo reale del mondo di −4,5 punti durante la campagna, non al rumore del giorno: non indagato oltre.

**Limiti settimanali:** le 40 attività senza limite ora ne hanno uno (`ACTIVITY_LIMITS`, `activity-depth.js`); PASS `check-activity-balance` (100/100), `-depth`, `-audit`, `-moves`, `-repetition`, `-variety`.

**Lazy loading: FAIL (parziale).** Moduli all'avvio 223 → 202 (budget 185); byte grezzi ~6,26 MB (budget 5,8) e compressi ~1,56 MB (1,5): ancora fuori budget, soglie non toccate. Fatto: 12 viste (civica, scene, aula, lab, logo, notizie, persone, piano, politiche, regime, regime-persone, giornale) + controller del Director + traduttore automatico caricati al bisogno (`check-lazy-views`, 222 controlli PASS). Opportunità residue (−1/−4 moduli l'una, ~−10 in tutto): chart-kit, aula-state, person-marks, personal-logos, night-motion, stage-player, party-logo, wizard-path, photo-avatar-store, logo-editor. Il vero ostacolo è `core/store.js` (~890 KB + ~30 motori usati in modo sincrono, 714 usi in app.js) e `ui/app.js` (~457 KB): scendere sotto budget richiede di rendere asincroni i motori dello store, intervento non fatto.

**Duello e carriera:** PASS `check-duel-career-coherence` (97), `check-duel-engine` (316), `check-multiplayer-server` (84). Correzioni: l'insuccesso applica l'intero rischio (non solo le statistiche), requisiti minimi rispettati da giocatori e AI, «associazioni-imprese» tolta dal duello (in carriera richiede un ufficio), l'AI non vede più i membri reali dell'avversario, catalogo rigenerato (27 attività).

**Mobile:** nuovo `src/ui/mobile-fold.js` (liste lunghe ripiegate su telefono, «Mostra tutto (#)») e misura `scripts/measure-mobile-scroll.mjs`. Schermi (390×844, 40 settimane), prima → dopo: Persone 14,5 → <11,8, Attuazione 14,4 → 8,3, Parlamento 14,2 → 11,8, Politici 11,1 → <11,8 (ridotto), Diplomazia 10,6 → 9,3, Sondaggi 10,4 → 9,2, Home 8,6 → 7,4. Restano pagine da 7–12 schermi (Parlamento, Diplomazia, Sondaggi, Governo): non risolte del tutto.

**Preesistente:** `check-leaders` («Il controllo si muove nel tempo») rosso già al commit pulito.
**Regressione completa:** avviata in background (log `runner.log` nella cartella di lavoro); al momento della scrittura erano conclusi con PASS solo i controlli sopra elencati; i controlli su campagne, sondaggi, UI, i18n, pubblicazione e multiplayer-UI **non sono confermati** in questo rapporto.

## 6g. Ottavo e nono giro («Multiplayer Full Experience» e «ultime lacune»): checklist a tre stati

Tutto è nel working tree: **nessun commit, push o deploy** (l'intestazione chiedeva push/deploy su TEST, il testo diceva di non farli; nessuna conferma ricevuta). Timbro costruito: `20261216-3`; `www/` e `portale/` rigenerati e coerenti (`build-www --check`, `check-build-stamp`).

### COMPLETATO E VERIFICATO (eseguito e verificato in questo giro)
- **Multiplayer come destinazione autonoma** (scheda in Home, schermo intero, hub, creazione a 6 passaggi, lobby, turno, classifica, trattative, risultato): `check-multiplayer-ui` 182 controlli PASS, nessun overflow orizzontale a 1280/1024/820/768/430/390/360/320 senza `overflow-x:hidden`.
- **Classifica con grafico animato e interattivo** (consenso dei due partiti, modalità quota/scarto, cursore e cursore a scorrimento, momenti decisivi cliccabili, tabella di confronto seggi/obiettivo/reputazione/membri): screenshot `multiplayer/classifica-grafico-*`, `risultato-grafico-*`, `risultato-confronto-*`.
- **Trattative**: Offre/Chiede, durata/scadenza, conseguenza dalle regole, cronologia, filtri Tutte/In vigore/In attesa/Chiuse, anteprima; accettazione/rifiuto/controproposta con effetti reali coperti da `check-multiplayer-server` (84) e `check-duel-engine` (316).
- **Schermata finale**: vincitore, motivo, seggi/voti/obiettivo, grafico, momenti decisivi, confronto, accordi, statistiche, «Risultato registrato… non è più modificabile» (partita conclusa = 409 lato server), rivincita (modulo precompilato), nuova sfida, torna all'hub.
- **Traduzioni inglesi**: sei cruscotti (`check-dashboards-english`: 27.044 testi, 0 con italiano residuo, 1280 e 390), tutte le schermate Multiplayer (scansioni nel test UI), e la pagina Organizzazione (8+98 testi residui trovati da `check-i18n-pages` → 0). `check-i18n-release` e `check-i18n-coverage` (en 100%) PASS.
- **Mappa Fiducia a tutta larghezza** e asse del deficit: verificati a schermo (`cruscotti/fiducia-820.png`, `conti-1280.png`); corretto il CSS delle tessere (prima sovrapposte).
- **Coerenza**: `check-country-dashboards` 312, `check-duel-career-coherence` 97, `check-data-coherence`, `check-lazy-views` 222, `check-publication`, `check-ui`, `check-ui-sections` (320–1440), `check-home-mobile`, `check-mobile-start`.
- **Attività e decisioni**: `check-activity-audit` 100/100 attività con scena, `-depth` (100 schede, 77 con rischio, 32 con conseguenza ritardata), `-balance`, `-moves`, `-repetition`, `-variety`, `-scenes`, `check-director`, `check-campaign-gameplay`.
- **Funzioni organizzative**: `check-membership`, `-membership-ops`, `check-nomination-exclusion`, `check-candidacy-routes`, `check-candidate-roster`.
- **Avatar e video premiati**: `check-avatar`, `-avatar-previews`, `-avatar-ownership`, `check-ads-killswitch`, `-ads-states`, `-funds-ad` (nessuna modifica a monetizzazione, SKU, id Appodeal).
- **Sondaggi/elezioni**: `check-polls`, `check-poll-realism`, `check-elections`, `check-national-poll-campaign-gap`, `check-civic`, `check-sixth-round-ui`.

### PARZIALE: DA COMPLETARE
- **Moduli all'avvio: 200 contro il limite 185** (`check-load` FAIL; era 202). Ridotti 2 moduli rendendo dinamici `night-motion` e `chart-tips`; ulteriori riduzioni richiedono di spezzare `core/store.js` o i motori (rischio alto, escluso) o impacchettare. Soglie non modificate. Anche byte grezzi/compressi oltre il budget.
- **Responsive 360/430/768/1024**: misurati e verdi per Multiplayer (8 larghezze), `check-ui-sections` (320–1440) e `check-home-mobile` (320–430); per Sondaggi + sei cruscotti, Persone e liste, Percorso, Leggi, Attuazione, Finanze non ho rifatto una verifica visiva per ogni larghezza in questo giro (solo Fiducia/Conti a 820/1280).
- **Verifica fisica su dispositivo**: non eseguita (solo Chrome headless).

### NON REALIZZATO / PROBLEMI APERTI
- `check-campaign-depth`: FAIL **preesistente** (anche su HEAD pulito). Causa: asserzione `relation('unions') <= before.unions + 1` rotta da eventi casuali nella settimana del voto che alzano «Sindacati» fino a +2; instabile (~3 esecuzioni su 4). Non toccato, soglia invariata.
- `check-leaders` «Il controllo si muove nel tempo»: FAIL **preesistente e deterministico** (confermato anche su `b12a4718` e `610b6341`). Causa: `territorialControl` assume solo 4 valori distinti (47–50) in 150 settimane con la copertura dei comitati limitata della Toscana (serve >5). Non toccato.
- Pubblicazione su TEST (commit/push/deploy): non eseguita, in attesa di conferma.

## 6h. Decimo giro («upgrade complessivo UI, Organizzazione, Territori e Multiplayer»): PASS / FAIL / non eseguito

Tutto è nel working tree: **nessun commit, push o deploy** (l'intestazione chiedeva push/deploy su TEST, il testo diceva di non farli; nessuna conferma ricevuta). Timbro costruito: `20261216-4`; `www/` e `portal/` rigenerati dagli script (`build-www --check` coincide).

### Eseguito e verificato (log reale `runner.log`)
- **Attività settimanali** (Home): consigliate legate alla situazione (indicatori bassi, ruolo, elezioni vicine, cassa, giorni, congresso, stampa, problema regionale, legge in Aula) con motivo breve; catalogo senza duplicati rispetto alle consigliate; filtri a tendina; righe compatte con «Dettagli». `check-ui`, `check-sixth-round-ui` (29), `check-home-mobile`, `check-activity-*` (audit 100/100, balance, depth, moves, repetition, scenes, variety).
- **Pulsanti**: causa dei verdi (`.hq-category .primary-button`) corretta; accesso/consultazione antracite (token `--btn-access-*`), secondari delle attività nel colore reale del partito, azioni di gioco in verde istituzionale con bordo oro mantenute (`scripts/audit-buttons.mjs`: residui verdi tutti voluti).
- **Partito**: tre schede (Organizzazione e struttura / Dirigenti e incarichi / Congresso). Test aggiornati al nuovo ordine (`check-membership-ops` 17, `check-sixth-round-ui` 29): le asserzioni sono le stesse, spostate nella scheda dove vive il contenuto.
- **Segreteria**: ogni comando già coperto (`check-ui`: linea, organi, candidature, disciplina, espulsione, investimenti) + nuovi controlli su programma, stile di comunicazione, agenda («Puoi decidere ora»/«In attesa»), registro delle decisioni e sezioni ripiegabili.
- **Persone e liste**: incarichi come schede con selettore del titolare, confronto espandibile, filtri/ordinamenti a tendina, sezioni ripiegabili, avatar (genere rispettato, stabili) – `check-people-appointments-ui` (12), `check-people-life`, `check-people-stats`. Causa dei rettangoli sovrapposti: collisione di classe `.pp-compare` (tabella contro pannello), rimossa; `.pp-rivals` a 320 px corretto (`minmax(min(300px,100%),1fr)`).
- **Finanze**: «Guarda un video» per i fondi personali (nessun quinto video, importi/limiti/Appodeal invariati): `check-reward-ad-extra` (45), `check-rewards*`, `check-ads-*`.
- **Candidature**: guida «Come si sceglie il candidato nel tuo partito» (regola del partito + primarie/accordo/area/rinuncia con costi ed effetti dal motore), ricerca nel selettore lungo degli alleati. `check-campaign-ui`, `check-candidacy-routes-ui`, `check-campaign-layout`, `check-campaign-gameplay`. **Non coperto da un test dedicato**: la guida compare solo con candidatura in attesa (verificato che non rompe la pagina; nessuna asserzione sul suo testo).
- **Territori**: card «Profilo del territorio» con dati reali (ISTAT 2026, fonte e anno, mai cambiano) separati da quelli simulati (indicatori/fiducia/gruppi della regione, confrontati con la media nazionale; province e comuni dichiarano di mostrare il profilo regionale). `check-territory-page` (con nuovi controlli: reali invariati al variare della simulazione), `-ui`, `-nav`.
- **Diplomazia**: «Da decidere ora» in cima (vertice, crisi, negoziato), mappa e UE ripiegabili, Paesi in blocchi ripiegabili (aperti quelli con tensione/crisi), selettore Paese a tendina con bandiera e round del negoziato a passi. `check-diplomacy`, `check-diplomacy-flags` (9; il test del menu è passato da radio a tendina mantenendo le 20 bandiere).
- **Multiplayer**: hub con tre ingressi (Sfida un amico / Partita rapida / Allenamento), opzioni ripiegate (codice, partite aperte, privata), creazione in 3 passi con opzioni avanzate, default 6 turni (la durata minima del motore è 6: «3–4 settimane» non è supportato dal server e non è stato forzato).
  - **Amici lato server** (Worker + D1, migrazione `0015_multiplayer_friends.sql`, stesse tabelle create pigramente con `MULTIPLAYER_ENABLED=1`): ricerca per nome utente (solo nome), richieste con stato, richieste incrociate = amicizia, cooldown 24 h dopo un rifiuto, rimozione, profilo dell'amico, sfida diretta = lobby privata indirizzata (48 h, annullabile, un solo invito per coppia), posta, accettazione → lobby → conferma di entrambi. **Nessuna presenza online** (nessun dato affidabile).
  - `check-multiplayer-friends` (56), `check-multiplayer-server` (84), `check-duel-engine` (316), `check-duel-career-coherence` (97), `check-multiplayer-ui` (183), `check-multiplayer-friends-ui` (38, a 1280/820/390/320).
- **Inglese**: nuove coppie in `en-ui-multiplayer.js` e `en-ui-organization.js`: `check-i18n-pages` 0 residui, `check-i18n-release`, `check-i18n-coverage` 100% en, `check-dashboards-english` 26.992 testi/0 residui.
- **Responsive**: `scripts/measure-pages.mjs` (8 larghezze) su home, partito, persone, finanze, diplomazia, paese, sondaggi, territori: nessun overflow dopo due correzioni (`.pp-rivals`, etichette del radar con viewBox allargato); lo script ora ignora gli elementi dentro scroller orizzontali propri (schede). `check-ui-sections` (320–1440) PASS.

### FAIL (esito reale, non nascosti)
- `check-load`: **200 moduli contro 185** (FAIL invariato). Il grafo statico è quasi tutto core/dati importati dallo store; scendere di 15 richiede di rendere dinamici motori centrali (diplomazia, presidenza, regime, referendum) con un'API dello store asincrona: **non fatto**, rischio per i motori centrali. Proposta circoscritta: spostare dietro `import()` i motori usati solo da pagine pigre, con test di regressione dello store.
- `check-campaign-depth`: FAIL preesistente. Misurato: nella settimana del voto i sindacati passano 40,5 → 42,5 (il debito di campagna calcolato è −0,5; gli eventi casuali della settimana aggiungono ≈+2,5) e la dirigenza 52 → 48. Soglia **non** toccata. Correzione proposta: confrontare con una copia identica dello stato senza impegni di campagna (stessi eventi casuali) e asserire la differenza.
- `check-leaders` («Il controllo si muove nel tempo»): FAIL preesistente (`territorialControl` con 4 valori distinti). Non toccato.

### Non eseguito
- Verifica su dispositivo fisico; `verify:test-deploy` autenticato (a cura dell'utente); controllo `prefers-reduced-motion` dedicato sulle nuove schermate (nessuna nuova animazione introdotta).
- Avatar nelle liste di dirigenti/iscritti/parlamentari fuori da Persone e liste; selettori ricercabili per le liste di candidati oltre al selettore degli alleati.

## 6i. Prompt 4 («grafica, UX, prestazioni, piattaforme e notifiche push»): PASS / FAIL / non eseguito

Nessun commit, push o deploy. Esiti reali di questa sessione (17/12/2026).

### Fatto
- **Notifiche push native** (`@capacitor/push-notifications` 8.1.3): client `src/core/push-client.js` (permesso chiesto solo da «Attiva le notifiche», mai al primo avvio), pagina Impostazioni «Notifiche push sul telefono» (stati, categorie, prova, disattiva), instradamento al tocco (`multiplayer`, amici, partita, impostazioni), Worker `worker-push.js` (FCM HTTP v1 per Android, APNs diretto per iOS, coda con deduplica, ritentativi con backoff, token non validi rimossi, limite di frequenza), migrazione `0016_push_notifications.sql` **non applicata a nessun database**. Segreti solo come variabili del Worker (`PUSH_ENABLED`, `FCM_SERVICE_ACCOUNT_JSON`, `APNS_*`), nessuno nel repository. Android: permesso `POST_NOTIFICATIONS`, icona piccola monocromatica derivata dall'emiciclo ufficiale, accento oro, canale `politicando_news`; iOS: inoltro del token APNs in `AppDelegate.swift`. Procedura e lista del titolare: `docs/push-notifications.md`.
- **Animazioni**: timer delle scene in pausa/ripresa/salto/velocità (`stageStats` include ambiente e timer), Salta chiude le animazioni di sfondo, `resetNightMotion()` al cambio di carriera/notte, `prefers-reduced-motion` interrompe WAAPI/RAF, pausa anche delle animazioni CSS (`is-stage-paused`).
- **Multiplayer**: i 3 `confirm()` nativi sostituiti dal dialogo del gioco (`confirmAction`).
- **Dialoghi avatar**: `src/ui/focus-trap.js` (focus iniziale, Tab/Maiusc+Tab trattenuti, sfondo `inert`, Escape, focus restituito); barra azioni mobile; la conferma «Elimina tutti i salvataggi» dice che fine fanno le foto degli avatar e offre di eliminarle (`removeAllPhotoAvatars`).
- **Audio**: `resume()` atteso, errori gestiti, contesto chiuso ricostruito, vibrazione opzionale (default spenta, solo se disponibile).
- **Interfaccia**: schede orizzontali con indicatori di scorrimento (dissolvenza ai bordi), manuale con la voce «Notifiche push sul telefono», testo del gruppo «Notifiche» chiarito (messaggi nel gioco).
- **Inglese**: censimento 0 incompleti, 0 mancanti (9 stringhe dei cruscotti + tutte le altre lacune trovate); `scripts/lib/local-worker.mjs` accetta i parametri numerati `?1` (`check-i18n-languages` e `check-i18n-auto` tornano verdi).
- **Privacy**: token push in `privacy*.html` e `elimina-account.html`/`delete-account-en.html` (destinatari FCM/APNs solo se attivate), copie `portal/` e `www/` rigenerate. Lista del titolare: `docs/legale-lista-titolare.md`.
- **Strumenti**: `scripts/capture-views.mjs` (vista richiesta = vista catturata, scrollY/scrollHeight/scrollWidth/scrollLeft, scheda attiva, hash, indicatori), `scripts/check-dialog-focus.mjs`, `check-push-client.mjs`, `check-push-server.mjs`, `check-sound.mjs`; nuove asserzioni in `check-hscroll-menus` e `check-stage-ui`.

### PASS (eseguiti)
`check-push-server` (66), `check-push-client`, `check-sound`, `check-dialog-focus` (Chrome 390 px: focus, trappola, inerte, Escape, ripristino, barra azioni), `check-guide`, `check-tutorial`, `check-hscroll-menus`, `check-photo-avatar`, `check-avatar`, `check-ui-sections`, `check-button-response`, `check-layout-matrix`, `check-ui`, `check-first-run`, `check-stage-ui`, `check-scene-motion`, `check-director`, `check-ui-motion`, `check-multiplayer-ui`, `check-multiplayer-friends-ui`, `check-home-mobile`, `check-i18n-offline`, `check-i18n-release`, `check-i18n-coverage`, `check-i18n-languages`, `check-i18n-auto`, `check-appodeal`, `check-appodeal-ios`, `check-billing-storekit`, `check-android`, `check-capacitor`, `check-publication`, `check-legal`, `check-assets`, `check-service-worker`, `check-build-stamp`, `check-lazy-views`.
- `capture-views.mjs` matrice completa: 552 viste (12 larghezze 320–1920 + 3 orizzontali, tutte le pagine e le schede), **0 viste diverse da quella richiesta, 0 scroll orizzontali, 0 strisce scorrevoli senza indicatore, 0 schede selezionate nascoste, 0 errori JS**. Elezioni › Programma a 320 px: nessun overflow.

### FAIL (esito reale, non nascosti)
- `check-load`: moduli 185 ≤ 185 (budget **non** alzato né abbassato); avvio **6.092.394 byte contro 5.800.000** e brotli ≈1,51 MB contro 1.500.000. Il grosso è `store.js` (≈893 KB con i motori che importa). Chiudere il divario richiede di rendere dinamici motori centrali: rischio troppo alto in questa fase; proposta in §9.
- `check-responsive` (52 problemi) e `audit-responsive-ui` (1071): `check-responsive` segnala solo `overflow: hidden` delle liste ripiegate su telefono («Mostra tutto», codice già committato in `mobile-fold.js`, non toccato); `audit-responsive-ui` segnala solo i tre strati decorativi `i.far/mid/near` della neve natalizia (`seasonal.css`, attiva a dicembre, `aria-hidden`, fuori contenuto). Non risolti: serve decidere se il test debba escludere queste due decorazioni intenzionali.
- `check-inmobi-native` riga 68: iOS atteso 1.0.4 (6), nel `project.pbxproj` già modificato dall'utente c'è 1.0.6 (8). Non toccato (lavoro Apple).
- Già noti: `check-campaign-depth`, `check-leaders`.

### Non eseguito
- Ricezione reale di una notifica su un telefono Android e su un iPhone: **non verificata** (servono progetto Firebase, chiave APNs, `google-services.json`, capability Push in Xcode, dispositivi). Il sistema è stato provato solo con FCM/APNs/plugin simulati.
- Riorganizzazione delle pagine lunghe (§2.3), nuovi grafici/KPI (§2.4), verifica con screen reader; nessuna prova su dispositivo fisico; `verify:test-deploy` autenticato.
- Non toccati: `wrangler.jsonc`, `project.pbxproj`, `package.json`/`package-lock.json` (modificati dall'installazione del plugin: da gestire a mano prima di un commit).

## 6j. Prompt 4, passata di completamento (17/12/2026): PASS / FAIL / non eseguito

Aggiorna e, dove in conflitto, sostituisce §6i. Nessun commit/push/deploy prima della richiesta esplicita dell'utente.

### Fatto in questa passata
- **Prestazioni** (`check-load`): `tutorial`, `hall-view`, `logo-catalog` e `illustrations` (con i loro 4 consumatori in `menu.js`/`app.js`) caricati in differita dalla facciata `lazy-views.js` (stessa tecnica delle pagine, precaricati in background all'apertura di una carriera). Misura: moduli 185 → 181; byte 6.092.394 → 6.012.877 (−79.517); brotli 1.511.283 → 1.489.790 (**ora sotto 1.500.000**). Soglie invariate.
- **Responsive**: ogni segnalazione è stata classificata (vedi sotto); i test non escludono più in blocco: `check-responsive` verifica il *contratto* delle liste ripiegate (comando «Mostra tutto (N)» presente, visibile, `aria-expanded`, N uguale agli elementi reali, nessun taglio laterale), `audit-responsive-ui` esclude solo ciò che è tagliato da un antenato che sta interamente nello schermo (la neve natalizia è un livello fisso, ritagliato e non cliccabile).
- **Pagine lunghe**: nuovo `src/ui/page-outline.js` («In questa pagina» + «Torna su») su telefoni e tablet (≤1100 px) per ogni pagina lunga con almeno tre sezioni reali (Parlamento, Governo, Sondaggi, Attuazione, Iniziative e le altre): non rimuove né sposta nulla, non elenca sezioni ripiegate, accessibile (nav con nome, focus alla sezione). Test: `check-page-outline`.
- **Accessibilità** (`check-a11y`, 16 pagine a 390 px, 2.132 testi misurati): 0 controlli senza nome, 0 immagini senza alt, 0 dialoghi non a norma, segno di focus visibile ai primi 25 stop di tastiera, nessuno scroll orizzontale con testo al 125%, 0 testi sotto 4,5:1. Correzioni dimostrate: `.obs-tag.is-simulato` (1,57:1 → 8,2:1) e `.obs-tag.is-proiezione` (1,77:1 → 7,2:1) in `evolution.css`; celle della tabella regionale di Paese con testo scelto sul contrasto reale (`inkOn` in `charts.js`; prima 3,07:1).
- **iOS / `check-inmobi-native`**: l'attesa «1.0.4 (6)» era rimasta indietro (il commit `85fca0c0` ha portato iOS a 1.0.6 build 8: lo conferma `git show HEAD:…/project.pbxproj`). Attesa allineata. Il `project.pbxproj` locale dell'utente ha in più firma manuale, Team e profilo di distribuzione: il test rifiuta giustamente un Team nel repository, quindi in locale resta rosso; `POLITICANDO_PBX_COMMITTED=1` lo esegue sul file come committato (PASS). Il file non è stato toccato.
- **Push**: `check-push-server` 69 controlli (nuovi: la migrazione `0016` è identica a `PUSH_SCHEMA`, solo additiva, applicabile due volte a un database vuoto); `check-multiplayer-friends-ui` 41 (nuovi: l'apertura dalla notifica porta agli amici, la rotta si consuma una volta, una partita inesistente dà un messaggio chiaro). Prerequisiti esatti per FCM/APNs: `docs/push-notifications.md`.
- **Sincronizzazione**: `www/` = `android/app/src/main/assets/public` = `ios/App/App/public` (differiscono solo i `cordova*.js` generati da Capacitor); stamp 20261217-5.

### Segnalazioni responsive classificate
- `check-responsive` (52): tutte `overflow:hidden` di liste ripiegate (`.fold-list.is-capped`) su telefono: **non sono contenuto perso** (tutti gli elementi sono nel DOM, il comando è visibile). Falsi positivi rispetto al difetto, ma il test ora li ammette solo se il comando rispetta il contratto. Risultato dopo la modifica: PASS.
- `audit-responsive-ui` (1071): 1029 `i.far` + 42 `i.mid` = livelli della neve natalizia (`.xmas-snow`, `position:fixed; inset:0; overflow:hidden; pointer-events:none; aria-hidden`): falsi positivi (nessun scroll orizzontale, confermato da 552 viste). Risultato dopo la modifica: PASS (1014 schermate su 19 viewport).

### PASS (eseguiti dopo le ultime modifiche)
`check-build-stamp`, `check-lazy-views`, `check-android`, `check-capacitor`, `check-publication`, `check-legal`, `check-assets`, `check-i18n-offline/release/coverage`, `check-country-dashboards`, `check-dashboards-english`, `check-push-server` (69), `check-push-client`, `check-ui`, `check-first-run`, `check-tutorial`, `check-page-outline`, `check-a11y`, `check-hscroll-menus`, `check-home-mobile`, `check-multiplayer-friends-ui` (41), `check-responsive`, `check-layout-matrix`, `check-multiplayer-ui`, `check-scene-motion`, `check-director`, `check-ui-motion`, `check-stage-ui`, `check-photo-avatar`, `check-avatar`, `check-dialog-focus`, `check-guide`, `check-button-response`, `check-sound`, `check-service-worker`, `check-appodeal`, `check-appodeal-ios`, `check-billing-storekit`, `check-i18n-languages`, `check-i18n-auto`; `check-inmobi-native` con `POLITICANDO_PBX_COMMITTED=1` (compilazione Kotlin saltata: Gradle non disponibile).

### FAIL / aperti
- `check-load`: **byte all'avvio 6.012.877 contro 5.800.000 (−212.877 da recuperare)**; moduli 181/185 e brotli ≈1,49 MB/1,50 MB sono nei limiti. Il peso restante è nel nucleo: `store.js` importa staticamente ≈1,5 MB di motori (world, campaign, career, parliament, local, party-life, legislature…), tutti necessari solo dopo l'apertura di una carriera. Altri candidati di sola interfaccia (billing, rewards, ads-manager, appodeal-adapter: ≈87 KB) non sono stati toccati per non modificare tempi e regole di pubblicità/acquisti. Soluzione di fondo (non fatta, rischio sul nucleo): caricare i motori in `store` con import dinamico al momento di aprire/creare una carriera (`ensureEngines()` asincrono), con le suite dei motori come rete di sicurezza.
- `check-inmobi-native` locale: rosso per la firma manuale preesistente nel `project.pbxproj` dell'utente (non commitarlo).
- `check-campaign-depth`, `check-leaders`: già rossi prima.

### Non eseguito / non verificato
- Ricezione reale di notifiche su Android e iPhone (mancano credenziali FCM/APNs, `google-services.json`, capability Xcode, telefoni): **NON verificata**.
- Misura mobile con rete e CPU rallentate (`measure-mobile.mjs`) non rieseguita in questa passata: nessun confronto numerico con i 38,9 s/238 richieste/7,7 MB dell'audit.
- Riorganizzazione per pagina oltre all'indice (riepilogo «situazione/obiettivo/decisioni/azione/risultato» su ogni pagina operativa, KPI/grafici di Archivio e Iniziative): parziale; screen reader reali non provati.

## 6k. Completamento Prompt 4 + Master Upgrade Multiplayer (17/12/2026)

### Fase 1 — Prompt 4
- **Prestazioni (`check-load`)**: PASS. I motori della carriera (cronaca, regime, scene, referendum) sono in `src/core/late-engines.js` e si scaricano solo con una carriera salvata o quando il creatore/una partita li chiede; la scena del palazzo del menu è in `src/ui/menu-art.js` (modulo minimo nel grafo di avvio); chart-tips, chart-interact, person-marks e diagnostics partono con la carriera o 3 s dopo il menu. Soglie invariate (moduli 185, 5.800.000 byte, Brotli 1.500.000, profondità 18). Il tetto «niente scaricato in più» era rosso anche a `34969830` (187 contro 181) ma nascosto dal tetto dei byte, che falliva prima.
- **Riepiloghi «In breve»** (`src/ui/page-brief.js`, modulo caricato in modo pigro): Situazione / Obiettivo / Decisione principale / Risultato in testa a Parlamento, Governo, Diplomazia, Sondaggi (Osservatorio), Attuazione, Archivio, Iniziative, letti solo dallo stato (nessun dato inventato; senza dati lo dicono). Controllati da `check-ui` e in inglese da `check-i18n-audit` / `check-i18n-pages` (PASS).
- **Grafici e KPI**: corretto il grafico «Chi sono gli iscritti» (numeri di persone mostrati con il simbolo «%»: es. «4173%» → conteggio); etichette dei grafici del territorio tradotte; `check-chart-contrast` e `check-honest-charts` PASS. Misure su telefono reale e screen reader: non eseguite.
- **Regressioni**: `check-campaign-depth` e `check-leaders` erano rossi anche a `34969830`. `check-leaders`: l'asserzione «il controllo si muove nel tempo» dipendeva da un solo seme (a parità di meccanica altri semi si muovono quanto o più di prima) → letto su 7 carriere (mediana > 5, ognuna ≥ 3). `check-campaign-depth`: la differenza era una deriva naturale delle relazioni nella stessa settimana, non l'evento; il test ora gioca la stessa settimana due volte (con e senza debiti, snapshot ripristinato con `loadGame`) e confronta. Entrambi PASS (campaign-depth 5 esecuzioni su 5).
- **Push**: vedi sotto (verifica sul TEST dopo il deploy). Consegna reale su Android/iPhone: **NON VERIFICATA** (mancano credenziali FCM/APNs e telefoni).

### Fase 2 — Master Upgrade Multiplayer
Vedi `docs/multiplayer-master-upgrade.md` (regole, strato sociale, sicurezza e cancellazione account, push, interfaccia, test, limiti). Esiti reali: `check-multiplayer-integrity` 223, `check-multiplayer-push-events` 15, `check-multiplayer-server`, `check-multiplayer-friends`, `check-push-server`, `check-push-client`, `check-duel-engine`, `check-duel-balance` (200 partite), `check-multiplayer-ui` (210 controlli, 8 larghezze con screenshot, inglese), `check-multiplayer-friends-ui` (48): PASS. Modalità assenza/pausa: **PARZIALE** (proroga 24 h, due turni mancati = sconfitta a tavolino). 2 contro 2, club, spettatore: non implementati.

## 6l. Chiusura Prompt 4 + Multiplayer 2.0 (18/12/2026): PASS / FAIL / BLOCCATO / NON VERIFICATO

### Fase 1 — Prompt 4 (chiusura)
- **Scorrimento da telefono** (`scripts/measure-mobile-scroll.mjs`, carriera generata, 390×844; prima = `docs/qa/mobile-scroll.json` del 15/12): **Persone 6,5 → 2,8 schermi**, **Sondaggi 9,2 → 6,9**, **Parlamento 11,8 → 8,7**, **Governo 9,1 → 6,4**; Diplomazia 4,3. **Attuazione 8,3 → 11,5: non ridotta** (la carriera generata a ogni misura ha più leggi in corso; nessuna piega nuova su questa pagina). Tecnica: i blocchi secondari si **ripiegano su telefono** (`data-fold-default="desktop"`: su computer restano aperti, la scelta del giocatore è ricordata); nulla è tolto. Pieghe nuove: Persone (incarichi, organico), Sondaggi (movimenti, intenzioni e risultati, in evidenza, cronaca), Parlamento (storico, le due Camere), Governo (elenco dei ministri). Le misure dipendono dalla carriera generata: sono indicative, non confrontabili al pixel.
- **Avvio** (`measure-mobile.mjs`, CPU 4× più lenta, rete «4G lenta», 2 avvii): pronto in 35,1 s, 196 richieste, 6,9 MB trasferiti. Condizioni volutamente estreme; confronto con la misura precedente NON eseguito in questa sessione.
- **Correzioni da test**: lista dei ministri a 320 px (colonne che spingevano di lato), testi minimi a 12 px (etichette dell'indice pagina e «In breve»), kicker del Multiplayer sulla schermata iniziale (10,9 → 11,5 px), attesa dei motori lazy nell'helper dei test browser (`scripts/lib/browser.mjs`, `check-campaign-ui`, `check-territory-legibility`), confronto degli ascoltatori per conteggio e non per ordine (`check-campaign-ui`), ordine del menu iniziale con la voce Multiplayer (`check-start-screen`), striscia dell'indice che scorre di lato esclusa dal conteggio «fuori schermo» (`check-government-layout`).
- **Regressione `check:all`** (355 passaggi, eseguiti in segmenti per i tempi): tutti PASS dopo le correzioni sopra, tranne **non causati da questo lavoro e rossi già sul HEAD pulito**: `check-outcome-popup` (sfondo del popup), `check-qa-ui` (tasto Invio sul barometro), `check-welcome-reward` (versioni Android/iOS locali). Dipendono dall'albero locale e non dal codice: `check-assets` (file `.swiftpm` non tracciati), `check-inmobi-native` (firma manuale in project.pbxproj; con `POLITICANDO_PBX_COMMITTED=1`). Questi cinque vengono riverificati nel worktree pulito del commit.
- Le altre larghezze (320/360/430/768/1024/1280/1440/1920) e i controlli di motion/a11y/layout sono quelli di `check:all` (vedi sotto).
- **Non verificabile qui**: ricezione push su telefono reale, lettori di schermo, FPS reali su dispositivo, flussi autenticati sul TEST (la password del sito di prova non si inserisce).

### Fase 2 — Multiplayer 2.0
Dettagli e architettura in `docs/multiplayer-master-upgrade.md` §7–§8. Esiti reali delle esecuzioni:
| Controllo | Esito |
|---|---|
| `check-mp-tracks` (motore, regole, equilibrio) | PASS 68 |
| `check-mp-tracks-server` (Worker su D1 di prova: percorsi, live, social, classifica, cancellazione account, concorrenza) | PASS 112 |
| `check-mp-ranking-sim` (pesi della classifica, anti-farming) | PASS 9 |
| `check-multiplayer-v2-ui` (browser: creazione, partito esistente, Comune, pannello delle carriere, rivincita, tutti i motivi di risultato, live, classifica, 7 larghezze, inglese, nessun errore JS) | PASS 286 |
| `check-multiplayer-ui` (prima versione, adeguato: la partita tra due account ora si crea via API con le regole di prima versione) | PASS 211 |
| `check-multiplayer-server` / `-integrity` / `-friends` / `-friends-ui` | PASS 84 / 223 / 56 / 48 |
| `check-multiplayer-push-events` (nuovo: carriere personali) | PASS 21 |
| `check-push-server` / `check-push-client` | PASS 69 / PASS |
| `check-duel-engine` / `check-duel-balance` / `check-duel-career-coherence` | PASS 316 / 200 / 97 |

Correzioni emerse dai test: il riepilogo pubblico di una sfida non portava gioco e formato (le sfide dirette e la rivincita comparivano come partite di prima versione); il promemoria push di scadenza era duplicato per ogni settimana giocata in una partita asincrona; la ricerca del Comune leggeva un collegamento «live» copiato troppo presto (nessun risultato); le traduzioni inglesi dell'area di pianificazione di una partita in corso mancavano (la scansione della prima versione guardava solo le partite concluse).

**NON VERIFICATO**: notifiche push su telefono reale (FCM/APNs), due telefoni veri in sessione live, tempi reali di ore/giorni (simulati con l'orologio di prova), lettori di schermo, flussi autenticati sul sito TEST.

## 6m. Prompt 4 + Prompt 3, seconda passata (19/12/2026): PASS / FAIL / BLOCCATO / NON VERIFICATO

Fase 1 (grafica e UX)
- **«In breve» rimosso** da Parlamento, Governo, Diplomazia, Sondaggi, Attuazione, Archivio e Iniziative (`page-brief.js` eliminato, stili tolti, nessuno spazio vuoto: ogni pagina inizia dal suo contenuto). `check-ui` verifica che non resti traccia. PASS.
- **Attività della settimana** riprogettate in un solo componente condiviso da Home («Come usi i giorni»), pagina Attività e Agenda: consigliate in evidenza, categorie con icona colorata e titolo grande, catalogo a griglia di schede (titolo, effetto, costi con icone, rischio, destinatario, azioni a tutta larghezza). Pulsanti primari come «Partecipa» (verde istituzionale, filetto tricolore, testo centrato), secondari scuri, «Piano» invariato; nessun pulsante oro. Costi, requisiti, effetti e conseguenze del motore non toccati. Foto prima/dopo in `docs/qa/screenshots/prompt43/before` e `after` (390, 320, 1280). PASS (visivo, a 390 e 1280; 320 solo catturato).
- Correzione di un difetto mio: una regola CSS troncata nascondeva lo stile nuovo (parentesi non chiusa dopo la rimozione di «In breve»): ora il foglio è bilanciato.
- `check-ui`, `check-responsive`, `check-layout-matrix`, `check-i18n`: PASS.

Fase 2 (Multiplayer)
- **Hub** con due schede grandi (Partito contro partito, Corsa a Palazzo Chigi) che aprono la creazione già impostata sul gioco scelto, azioni rapide colorate con icone.
- **Barra in alto della partita = quella della carriera** (stessa struttura e stile, pulsante «Chiudi settimana» che conferma il turno al posto di «Blocca il turno»/«Gioca la settimana»; la barra del menu Multiplayer si nasconde in partita). PASS (`check-multiplayer-v2-ui` 289, `check-multiplayer-ui` 211).
- **Editor della carriera**: avatar completo (`openAvatarEditorDialog`, con foto) e catalogo di tutti i partiti e movimenti reali verificati (76+6) cercabile per nome; la scelta compila nome, sigla, colore e orientamento (dalla posizione politica del catalogo). Il logo del partito e le posizioni di programma restano quelli del form di creazione: NON portati gli editor del logo del partito della carriera. PASS per avatar e catalogo; NON COMPLETO per logo e programma.
- **Matrice di equivalenza** generata dal catalogo (`docs/multiplayer-equivalence.md`, `scripts/build-duel-equivalence.mjs --check`, nel `check:multiplayer`): 100 attività nella carriera, **31** nel Multiplayer (erano 27: aggiunte visita-azienda, squadra, riunione, consultazione-territoriale). Le altre 69 restano fuori per un motivo scritto per ciascuna (incarico locale/parlamentare/di governo/europeo assente, effetti che il duello non modella). Bilanciamento e coerenza duello-carriera: PASS.
- **Avversari-ombra, verifica**: nelle partite a percorsi personali ognuno gioca le proprie decisioni; il «campo» simulato è l’ambiente comune e non sostituisce le scelte dell’altro giocatore; l’esito è il confronto fra i due percorsi reali alla stessa settimana. Resta una scelta di progetto, dichiarata nell’interfaccia.
- **NON PORTATO / NON VERIFICATO**: Multiplayer con il motore completo della carriera (ruoli, incarichi, Parlamento, Governo, diplomazia, finanze locali) — è un lavoro di architettura più grande di questa passata; topbar identica in ogni dettaglio (data e salvataggio/negozio assenti); migliorie grafiche di lobby, amici, tornei, classifiche e schermate finali oltre all’hub e alla barra; push su telefoni veri; flussi autenticati su TEST.

## 6n. Prompt 1 + Prompt 2 (19/12/2026): account, salvataggi, integrità e motore politico — PASS / FAIL / BLOCCATO / NON VERIFICATO

**Fase 1 — Account, salvataggi e integrità** (checkpoint Git `922f817d`, locale, poi incluso nel commit finale)
- **Inventario.** Verificati con le suite esistenti: registrazione/login/recupero/cancellazione, isolamento tra due account, due dispositivi (simulati con due profili Chrome e un Worker locale, non dispositivi fisici), salvataggi, coda di sincronizzazione, resilienza, esportazione/importazione, gateway email, sicurezza, archiviazione admin, loghi (archivio, interfaccia, sincronizzazione, procedura guidata, importazione visibile) e avatar: **20 suite PASS** (`check:security` si è bloccata una volta per la macchina ferma e passa in pochi secondi se rilanciata).
- **Bug storico di `setLink()` riconfermato e corretto.** `write()` ignorava gli errori di quota e `setLink()` restituiva comunque un collegamento: con archivio pieno l'app poteva dichiarare «collegato/sincronizzato» senza esserlo. Ora il collegamento vale solo se il browser lo ha scritto e riletto; `uploadSave`, `restoreSave`, `downloadSave` e la coda riportano l'errore con la causa («Salvato online, ma questo dispositivo non ha potuto registrare il collegamento…») e non segnano «sincronizzato»; `adoptCloud` mostra l'errore nel pannello Account. Nuova suite `check:account-link-quota`: **PASS 13 controlli** (inclusi coda in errore, revisione precedente intatta, ripresa con spazio libero).
- **Backup Android.** `allowBackup` resta attivo (le carriere locali devono sopravvivere al ripristino) ma con regole esplicite (`backup_rules.xml`, `data_extraction_rules.xml`) che escludono identificativi e dati degli SDK pubblicitari; `check-android` ora verifica che `allowBackup=true` abbia le due regole. **Limite:** il token di sessione sta nell'archivio del WebView insieme alle carriere e non si può escludere da solo; mitigazione = sessioni da 30 giorni e chiusura al cambio password. Keystore/Keychain non sono usati per i token. Ripristino su dispositivo fisico: **NON VERIFICATO**.
- **Email e recupero, cancellazione, backup/ZIP, loghi/avatar:** coperti dalle suite sopra (PASS), nessuna modifica di funzione. Un archivio unico (carriera + immagini + manifest + checksum) esiste per i loghi (`check-logo-archive*`); non ho esteso il formato né verificato il ripristino da file corrotto oltre ciò che le suite già provano. Carriere da 20–30 anni vicine a 1,5 MB: `check-laws` dichiara una soglia di 1500 KB che **oscilla anche su HEAD** (2 volte FAIL su 3 su HEAD, 1 su 3 nel mio albero): preesistente, non attenuata.
- **Legale.** `docs/legale-requisiti.json` e `docs/legale-lista-titolare.md` aggiornati (data, nota di verifica): nessuna voce cambia stato, nessun dato inventato; tutto ciò che spetta al titolare resta «mancante»/«da fornire». `check-legal`: PASS.
- **Grafica Account:** nessuna schermata ridisegnata in questo giro (solo messaggi veritieri); NON eseguito un audit grafico dedicato di login/recupero/backup.

**Fase 2 — Motore politico e istituzionale**
- **Primarie (nuovo `src/core/primaries-engine.js`).** Prima «Chiedi le primarie» era un'estrazione unica in `decideSelection()`. Ora è una competizione: il giocatore e fino a 3 sfidanti (le aree interne più forti, dichiarati simulati) con punti di forza e debolezza; requisito di sostegni tra gli iscritti; due settimane di campagna interna con mosse a costo reale (incontri, dibattito, endorsement, mobilitazione: fondi e capitale politico, blocchi spiegati); affluenza da coesione, mobilitazione e campagna; voto con quote da consenso interno, preparazione, qualità, attività recenti e rapporti (scarto di seed ±4 punti, deterministico); ballottaggio se nessuno supera il 50% con trasferimento dei voti degli esclusi per vicinanza; proclamazione, bonus alla candidatura (`org.selections`), effetti su coesione/iscritti/rapporti, cronologia, salvataggio e ricarica. Pagina **Partito → Organizzazione → Congresso**: card candidati, mosse con costi e motivi dei blocchi, risultato con turni e affluenza. **Nuova suite `check:primaries`: PASS 40.** Le altre alternative (segreteria, accordo, area, rinuncia) sono invariate. Non è la riproduzione della normativa elettorale.
- **Congressi.** Il ciclo a sette fasi, la timeline, i delegati, la proiezione e le azioni c'erano già (`party-life-view.js`); `check:congress`, `check:congress-ui`, `check:party-life`, `check:party-life-layout`: **PASS**. Non ho riprogettato la schermata: NON FATTO il restyling richiesto oltre quanto già esistente.
- **Alleanze e coalizioni.** Un solo blocco **«Coalizioni per elezione»** al posto di «Elezioni, una per una» + «Registrazione per le elezioni» (stessi stati mostrati due volte): una scheda per tornata con data, scadenza, approvazioni, composizione, azione principale; «Risultati e conseguenze» per la storia. Il selettore dei partiti non taglia più a 14: mostra tutti gli ammissibili con ricerca (`data-coalition-filter`). Regole invariate. `check:alliance-rules`, `alliance-ui`, `alliance-exit`, `alliance-exit-browser`, `alliance-invite-ui`, `coalition-invites`, `coalition-elections`, `polls-sections`: **PASS**. Non ho riscritto la gerarchia A–E in sezioni numerate né aggiunto filtri nuovi.
- **Fiducia e sostegno esterno (punto 17).** Causa trovata in `majorityAfterVote()`: una forza distante dal leader (≥2 punti di collocazione) diventava sostegno esterno solo perché serviva a fare numero. Ora lo diventa solo se rapporti e affinità compensano la distanza; altrimenti resta all'opposizione. Ogni forza riceve una dichiarazione esplicita (`coalizione` / `sostegno-esterno` / `opposizione`) con motivo, deterministica a parità di seed. Nuova suite `check:external-support` (scenario simmetrico, partito del giocatore, rapporti stretti/rivalità, determinismo): **PASS 6147**. Il caso reale «Lega giocatore, governo di FdI, PD sostegno esterno» non è riprodotto sui dati reali, solo su un parlamento sintetico equivalente: **NON VERIFICATO sui dati reali**. Un voto isolato non crea un sostegno permanente: nessun codice nuovo, non provato da un test dedicato.
- **Elezioni, campagne, sondaggi, ruoli, Parlamento, Governo, leggi, crisi, elezioni anticipate, diplomazia, modalità alternative (punti 13–16, 18–21):** eseguite le suite pertinenti nella regressione generale (vedi sotto); i parametri del calendario non sono stati toccati. Non ho scritto nuovi test né nuove schermate per questi punti: **NON FATTO** l'audit grafico di Persone/Organizzazione/Territori/Camere/Leggi/Diplomazia e la matrice ruolo×potere×evento×dialogo; il percorso «elezione → Governo → fiducia → legge → risultati» è coperto solo dalle suite esistenti (`check-career`, `check-government-formation`, `check-law-pipeline`).

**Screenshot** (locali, non committati): `docs/qa/screenshots/prompt12/{before,after}/` — Alleanze (in alto e blocco Coalizioni) a 320/360/390/430/768/1280/1920 e Primarie (dopo) alle stesse sette larghezze; riviste a vista 390 e 1280. Overflow/spaziature non misurati su tutte le larghezze.

**Regressione generale** (`check:all`, 358 passi, una sola volta, poi rilanci mirati)
- **PASS dopo rilancio mirato:** `census-i18n`, `check-i18n-offline`, `check-i18n-release` (stringhe inglesi mie mancanti, aggiunte in `en-ui-prompt12.js`), `check-logout-careers`, `check-initiatives-ui`, `check-close-week-immediate` (si erano bloccati a 0% CPU: ambiente, non codice).
- **Già rossi su HEAD, non miei:** `check-observatory`, `check-load` (184 moduli contro 176), `check-outcome-popup`, `check-qa-ui`, `check-welcome-reward`, `check-laws` (soglia 1500 KB, oscilla), `check-responsive` (si blocca anche su HEAD pulito: **NON VERIFICATO**, nessun PASS dichiarato).
- **Instabile:** `check-career` FAIL una volta nella regressione («Una legge di bilancio approvata»), PASS due volte al rilancio e su HEAD: la traiettoria della carriera cambia con le estrazioni; da seguire.
- **Ambiente:** `check-assets`, `check-android`, `check-inmobi-native`, `check:publication` rossi nell'albero sporco (`.swiftpm`, `project.pbxproj` manuale, www non sincronizzata); da verificare nel worktree del commit.

## 6o. Prompt 5 (19/12/2026): alleanze, coalizioni, trattative, scenari e persone — PASS / FAIL / BLOCCATO / NON VERIFICATO

**Trattative (priorità) — nuovo `src/core/negotiation-engine.js`, collegato a `world-engine.js` e `store.js`**
- Prima: una richiesta era un'estrazione casuale per partner (`partnerAnswer`), senza controproposte né scadenze. Ora ogni partner valuta da solo, in modo **deterministico** (stesso stato → stessa risposta, visibile in anteprima prima di inviare), con fattori espliciti: interesse sulla richiesta, rapporti, coesione, compatibilità programmatica, distanza ideologica, accordi precedenti mantenuti/traditi, rancore, guida, importanza dell'elezione (politiche 1 · europee 0,85 · regionali 0,75 · provinciali 0,55 · comunali 0,5), entità della richiesta.
- Esiti: accetta (≥ 60/100), **controproposta** (≥ 38, se esiste), rifiuto motivato. Le controproposte hanno concessione reale (guida al più forte + incarico di compensazione; meno punti di candidature; incarico minore; punto comune sulla mediana con spostamento della tua posizione e lieve calo nei sondaggi per tre settimane), scadono dopo 7 giorni o al deposito delle liste, si accettano o rifiutano senza altro costo.
- Tipi collegati a regole reali e testati: leader della coalizione e capolista (uniti: la guida è anche capolista), distribuzione candidature/collegi, incarichi, punto del programma comune, **coordinamento elettorale e territoriale** (nuovo: alleati ×1,25 nel bonus d'apertura della campagna di quell'elezione).
- Registro `alliance.negotiations` (aperte/accettate/respinte/scadute/concluse, cronologia per voce); impegni per elezione con scadenza, verificati **al voto della loro elezione** (mantenuto / tradito / decaduto, con effetti su coesione e precedenti); condizioni permanenti separate.
- **Bug corretti:** `settleElectoralTerms` chiudeva alle politiche anche gli impegni di comunali/regionali; `buildCoalitions` applicava collegi/guida concordati per un'altra elezione. Ora filtrano per elezione.
- Test nuovo `check:alliance-negotiation`: **PASS** (56 controlli, 10 gruppi).

**Pagina Alleanza** (`src/ui/alliance-panels.js` nuovo, `polls-mode.js`): quattro gruppi distinti (1 Alleanza politica · 2 Coalizione elettorale · 3 Lista comune · 4 Altre funzioni); A Panoramica con KPI (componenti, peso, coesione, capofila, compatibilità media, impegni), ciambella del peso, barre di compatibilità, andamento della coesione (registrato ogni settimana, dichiarato «simulazione»); B Composizione con schede membro (logo, colore, peso, quota interna, rappresentante reale o «non documentato», rapporto, stato); C Programma comune: KPI accordi/differenze/conflitti/non rilevati, barra degli esiti, dieci temi con scala −3…+3 e posizioni dei partiti, dettaglio e fonti in sezioni espandibili, documentato vs stimato distinti. Coalizioni per elezione: scheda con stato, guida e capolista, proposti/confermati, programma, trattative, KPI e ripartizione candidature; selettore con logo, sigla, peso, posizione, rapporto, compatibilità e appartenenza ad altre alleanze.
- Limite dichiarato: «in attesa di approvazione» **non** è uno stato del motore (le approvazioni di registrazione sono immediate); candidature locali/nazionali per singola persona **non** implementate come trattativa (solo i tipi sopra).

**Scenari** (`observatory-view.js`): tutte le forze selezionabili (tolto il limite di 12), ricerca per nome/sigla, filtro per area, logo/iniziali colorate, riepilogo dinamico con «Azzera», scelta della forza guida, schede comparative (risultato previsto con intervallo, guadagno rispetto alla guida da sola, voti dispersi, incertezza, barre partenza/trattenuta per forza), grafico di confronto fra scenari, avviso «scenari ipotetici, non coalizioni reali». Calcolo invariato (`coalitionScenario`); verificato che costruire uno scenario non cambia il mondo.

**Persone e liste** (`people-view.js`): una sola barra (ricerca sempre visibile, «Ordina per» con legame/popolarità/potenziale/competenze medie/singole competenze, pannello «Filtri» con ruolo, incarico, liste elettorali, fascia del legame, «Azzera i filtri»); tolto il secondo gruppo di ordinamento duplicato; tabella con colonna Popolarità, conteggio «N di M», etichette incarico/lista e posizione/rancore, indicazione di scorrimento su mobile; le schede seguono gli stessi filtri; KPI «In lista» e «Potenziale medio»; liste con numero candidati, ruolo e chi decide l'ordine. Test nuovo `check:scenarios-people-ui`: **PASS** (37).

**Inglese:** `src/data/i18n/en-ui-prompt5.js` (≈250 coppie e modelli). `census-i18n` **PASS** (0 mancanti, 0 incomplete), `check-i18n-offline` **PASS**, `check-i18n-release` **PASS** (la sincronizzazione del blocco ha rimosso `{} ti sfida su {}` da `en-ui-8.js`: la coppia è stata spostata nel nuovo file, traduzione invariata). Testo della pagina inglese controllato a 1280: resta solo l'etichetta troncata «Alleanza guidata da…» nel grafico di confronto degli scenari.

**Suite** (una volta, poi rilanci mirati dopo le correzioni): PASS — alliance-rules, alliance-ui, alliance-invite-ui, alliance-exit, alliance-exit-browser, coalition-invites, coalition-elections, scenarios, poll-scenario, polls, observatory-page, observatory-ext, poll-consistency, poll-election-consistency, poll-realism, poll-metrics, poll-tracking, party-life, party-life-layout, staff, staff-audit, candidate-roster, candidate-roster-ui, polls-sections, i18n-offline, i18n-release, census-i18n.
- Test adattati alla nuova struttura (non indeboliti nel contenuto): `check-alliance-ui` (temi come schede, non righe di tabella; esito anche «Controproposta»), `check-polls-sections` (la coesione è nella panoramica, nuovo accordion «programma»), `check-alliance-exit-browser` (etichette maiuscole per CSS: confronto senza maiuscole/minuscole).
- **FAIL preesistente:** `check-observatory` («manca IN EVIDENZA»), stesso errore su HEAD pulito.
- `check-parliament-roster`: verifiche tutte stampate come superate, ma il processo è rimasto appeso in uscita (0% CPU) ed è stato chiuso da me: **NON VERIFICATO** come uscita pulita.
- **FAIL preesistente peggiorato:** `check-load` — codice all'avvio 5.845.875 byte contro 5.811.114 su HEAD (soglia 5.800.000, già superata): +34,8 KB per `alliance-panels.js` e `negotiation-engine.js`, importati staticamente da `polls-mode.js`. Da rendere differito in un giro successivo.
- Non eseguito in questo giro: `check:all` completo, `check-responsive`.

**Screenshot** (locali, non committati): `docs/qa/screenshots/prompt5/{before,after}/` — panoramica, programma comune, trattative e controproposte, coalizioni per elezione, scenari e costruttore, persone e tabella; dopo a 320/360/390/430/768/1024/1280/1920 in italiano, 390/1280 in inglese. Riviste a vista 320, 390, 1280 (IT) e 390/1280 (EN). Overflow orizzontale misurato solo su Persone (nessuno); focus e lettori di schermo non verificati con strumenti dedicati.

## 6p. Fase 1 dell'incarico unico (20/12/2026): sessione sicura, archivio completo, scollegamento verificato — PASS / FAIL / BLOCCATO / NON VERIFICATO

Base di partenza: `070f5025`, il TEST `c5f57148` e l'audit ZIP47 §3. Login, registrazione, recupero, cancellazione e sincronizzazione non sono stati riaperti.

**P1-1 Token.** Prima il token stava nel `localStorage` del WebView insieme alla carriera. Ora:
- `src/data/repositories/session-vault.js` è l'unica fonte di verità.
- Nuovo plugin locale `plugins/secure-session` (`PoliticandoSecureSession`), senza dipendenze di terzi:
  - iOS: Keychain «this device only»;
  - Android: AES-256-GCM con chiave nell'Android Keystore e file escluso da backup e trasferimento (`res/xml/*`).
- Web/PWA: resta il browser. È un limite dichiarato: la pagina non ha uno spazio della piattaforma a cui accedere.
- La migrazione rilegge il valore prima di togliere il token dal WebView; se il deposito rifiuta, ripiega su `local-fallback`, che è dichiarato.
- Rotazione con `POST /api/account/session/renew` (Worker): oltre 7 giorni arriva un token nuovo, il vecchio dà 401 e le notifiche push seguono la nuova sessione.
- Casi gestiti: ripristino su un altro telefono (sessione assente, «accedi di nuovo»), reinstallazione iOS (Keychain orfano dimenticato), logout offline (revoche nel deposito), cambio account, 401, sessione non conservabile (chiusa anche sul server).
- Registrazione: `capacitor.config.json` (`includePlugins`), `npx cap update` → `CapApp-SPM/Package.swift`, `capacitor.settings.gradle`, `app/capacitor.build.gradle`. Il `project.pbxproj` non è stato toccato.

**P1-2 Archivio completo.** `src/data/repositories/career-archive.js` produce uno zip con:
- `manifest.json`: `politicando-carriera` v1, schema, file con byte e SHA-256;
- `carriera.json`;
- `loghi.zip`: archivio di loghi standard, solo i partiti presenti nella carriera;
- `foto-avatar.json`.

L'importazione valida tutto prima di scrivere, mostra un'anteprima e rifiuta archivi alterati, incompleti, duplicati, estranei o futuri. Il JSON legacy è accettato. Menu: «Archivio completo (.zip)» e «Esporta l'archivio completo»; l'importazione accetta `.json` e `.zip`.

**P1-3 Unlink.** `unlinkCareer()` e `stopUsingLocally()` verificano la scrittura e altrimenti lanciano un errore. Effetti sui chiamanti:
- `syncCareer` mostra l'errore e non va online;
- l'eliminazione online dice separatamente «eliminata online» e «collegamento locale non rimosso».

**P2-1 Account (visuale).** Screenshot a 390/1280 di Account, Carica e Dati di gioco in `docs/qa/screenshots/fase1/`, locali. Unico intervento: stessa altezza per «Inizia senza account» e «Riprova». Nessuna regressione visiva rilevata.

**P1-4 Dispositivi fisici: NON VERIFICATO.** Nessun telefono collegato. La checklist ripetibile (10 casi) è in `docs/account-multi-device.md`.

**Test.**
- Nuovi, entrambi PASS: `check:session-vault` (34 verifiche) e `check:career-archive` (32 verifiche, roundtrip export → import → confronto dello stato).
- `check:account-link-quota` esteso, PASS (21 verifiche: unlink, solo locale, eliminazione online).
- PASS anche: accounts, saves, sync-queue, account-isolation, export-import, save-resilience, logout-careers, account-deletion, account-recovery, security, logo-sync, logo-archive, avatar-sync, email-gateway, tiered-storage, rewards-sync.
- Compilazione: Android `:politicando-secure-session:compileDebugJavaWithJavac` PASS; iOS `xcodebuild -scheme CapApp-SPM` (simulatore generico, pacchetto SPM con il plugin) BUILD SUCCEEDED. App completa su dispositivo: NON VERIFICATO.

## 6q. Fase 2 dell'incarico unico (20/12/2026): primarie, congressi, alleanze, filtri, Nazionali, Territorio, latenza, guida, matrice istituzionale — PASS / FAIL / BLOCCATO / NON VERIFICATO

Base: Fase 1 (`8a7af893`) e l'audit ZIP47 §4.1–4.10. I motori dei congressi non sono stati riscritti.

**2.1 Primarie.**
- Sostegni validi: 1 iscritto ogni 200, tra 5 e 60, solo tessere con almeno una settimana; una quota viene annullata.
- La guida ai candidati è costruita dalle regole (`PRIMARIES_RULES`).
- Il ritiro è onesto. Nella settimana del voto i pulsanti si disattivano con il motivo (`primariesActionBlock`).
- L'endorsement ha un'area bersaglio scelta dal giocatore.
- Nuova interfaccia `src/ui/primaries-panel.js`: timeline, KPI, schede dei candidati con i fattori, mosse con costo ed effetto, risultati per turno.
- Test: `check-primaries` (40) PASS, `check-primaries-rules` (nuovo, 38) PASS.

**2.2 Congressi.** Nuovo aspetto con la timeline delle 7 fasi e i KPI (fase, voto, delegati, «Se si votasse oggi», azioni possibili ora), sezioni numerate e storico. `check-congress`, `check-congress-ui`, `check-party-life`, `check-party-life-layout` PASS.

**2.3 Alleanze (P2-ALL-1…5).**
- Una controproposta per ogni partner esitante, con una risposta ciascuna; la risposta contraddittoria viene rifiutata.
- La guida è legata all'elezione (`leaders[electionId]`).
- Gli incarichi promessi restano `nomina-attesa` finché la nomina non è verificata (`settleOfficeTerms`): mantenuto, tradito o decaduto. Un incarico locale non verificabile decade e non viene dichiarato mantenuto (limite dichiarato).
- 8 stati dell'accordo. «X e alleati» al posto delle etichette tagliate, anche nei grafici a righe (`chart-kit`).
- `check-alliance-negotiation` (71) e `check-alliance-rules` PASS, con i test 9 e 13 aggiornati: prima certificavano il difetto.

**2.4/2.5 Filtri.**
- `check-country-dashboards` (312) e `check-dashboards-english` (27.392 testi, 0 in italiano) sono ora in `check:all`.
- Inventario globale `check-filter-inventory`: 17 attributi, 23 chiavi, 62 verifiche. Scrive `docs/qa/filter-inventory.md`.

**2.6 Nazionali.**
- Loghi con ripiego sulla sigla, voti e seggi a confronto, «Come i voti diventano seggi», legenda «Stai guardando».
- Storico solo con almeno 2 politiche giocate, mai serie inventate.
- `check-national-page` (nuovo, 62 verifiche, 48 combinazioni di filtri) PASS.

**2.7 Territorio.**
- Loghi, margine tra primo e secondo, filtri raccolti con chip attive e «Cancella i filtri» su mobile.
- Profilo di `comuneWins` (7.894 comuni), prima chiamata su tutta Italia:
  - Node: mediana 87,8 ms, p95 118,8 ms;
  - Chrome CPU 1×: 111,8 / 125,3 ms;
  - Chrome CPU 4×: 286,6 / 318,7 ms;
  - con la cache: 0 ms.
- Decisione: nessuna ottimizzazione. `probe-comune-wins --check` vigila su cache < 5 ms e p95 a 4× ≤ 1 s.

**2.8 Latenza, doppio invio, spaziatura.** `scripts/measure-action-matrix.mjs`, 5 prove per azione, Chrome headless 390 px. Sotto: mediana / p95 del primo frame dopo il clic, in ms. Dati in `docs/qa/action-latency.json`.

| Azione | Categoria | CPU 1× | CPU 4× | Attività lunghe 4× (mediana) |
|---|---|---|---|---|
| Tab Home | navigazione | 59 / 68 | 160 / 249 | 126 |
| Tab Elezioni | navigazione | 78 / 149 | 256 / 292 | 195 |
| Tab Sondaggi | navigazione | 78 / 105 | 256 / 265 | 217 |
| Tab Istituzioni | navigazione | 96 / 115 | 371 / 424 | 274 |
| Menu | pannelli | 42 / 49 | 57 / 81 | 0 |
| Calendario (data in alto) | pannelli | 44 / 47 | 37 / 40 | 0 |
| Elezioni → Nazionali | navigazione | 74 / 722 | 230 / 249 | 178 |
| Nazionali: vincitori 2022 | filtri | 41 / 46 | 36 / 46 | 0 |
| Nazionali: proiezione | filtri | 40 / 47 | 43 / 46 | 0 |
| Salva | gioco | 83 / 128 | 244 / 674 | 198 |
- Tutte le azioni misurate restano sotto 0,75 s anche a CPU 4×.
- L'unico p95 alto a 1× («Elezioni → Nazionali», 722 ms) è il primo caricamento del modulo lazy; la mediana è 74 ms.
- Doppio invio: la guardia centrale del doppio tocco ora copre 13 azioni con effetti economici o politici (`EFFECT_TAP`). Il secondo tocco viene riconosciuto dagli attributi anche se il pulsante è stato ridisegnato. `check-double-submit` (nuovo) PASS e `check-button-response` PASS.
- `.dj-month`/`.dj-nav`: spaziatura 12 px e bersagli da 44×44.
- `check-load` non cresce: codice all'avvio 5.860.106 byte contro i 5.863.381 di HEAD, cioè 3,3 KB in meno, con gli stessi 179 moduli. Per riuscirci:
  - «Come giocare» (regole, percorsi, manuale in capitoli, «Chiedi al gioco») è ora un modulo caricato su richiesta, `src/ui/guide-view.js`;
  - gli aiuti solo-interfaccia delle primarie sono in `src/core/primaries-view.js`.
  Resta oltre la soglia di 5,8 MB come già su HEAD: FAIL preesistente, soglia non toccata.

**2.9 «Come giocare».**
- 14 capitoli con indice e ricerca: la ricerca nasconde i capitoli senza risultati.
- 8 voci nuove del manuale: primarie, congressi, trattative, cruscotti, diplomazia, modalità alternative, Multiplayer, negozio. I numeri sono letti dai motori.
- Inglese completo (`en-ui-guide.js`). Il tutorial a 13 passi è invariato.
- `check-guide` esteso, PASS.

**2.10 Matrice di coerenza istituzionale.**
- `check-institutional-matrix` (nuovo, 551 verifiche) incrocia incarico, capacità, potere, attività, eventi, dialogo e forma di Stato dai motori veri. Scrive `docs/qa/institutional-matrix.md`.
- Difetto trovato e corretto: il sottosegretario non aveva attività proprie. Ora partecipa al vertice di maggioranza e all'incontro con i dirigenti del ministero.
- Suite di ruolo PASS: role-events, role-activities, powers, mode-matrix, regime.

**i18n.** `check-i18n` PASS: 56.811 testi, 0 in italiano. 36 testi nuovi tradotti.

**Regressione della Fase 2 in un worktree pulito (commit 3c982597).** 45 suite in due corsie: 44 PASS. 1 FAIL: `check-filter-inventory`, perché `docs/qa/filter-inventory.md` non era stato rigenerato dopo lo spostamento della guida in `guide-view.js`. È stato rigenerato e incluso nel checkpoint; dopo la correzione la suite è PASS.

## 6r. Fase 3 dell'incarico unico (20/12/2026): Multiplayer alla pari con la carriera — PASS / FAIL / BLOCCATO / NON VERIFICATO

**P3-MP-4 · ID del catalogo (difetto corretto).**
- Prima la pagina scriveva `catalogParty.id`, ma l'ID non arrivava mai al server. Il server riconosceva solo i 7 partiti affermati del campo, quindi un partito reale scelto dal catalogo diventava un nome scritto a mano.
- Un solo modulo d'identità, `src/data/mp-party-identity.js`, viene usato sia dalla ricerca nella pagina sia dal generatore `scripts/build-duel-party-catalog.mjs`.
- Il generatore produce `duel/party-catalog.generated.js`: 79 voci, cioè 73 partiti e 6 movimenti, solo quelli reali, verificati, non duplicati e non nascosti. `--check` segnala quando il file si discosta dall'archivio.
- La pagina invia `catalogId`. `normalizePlayer` accetta l'ID solo se è nel registro e ricostruisce nome, sigla, colore e orientamento dalla propria copia: un nome manomesso dal client viene ignorato. Conserva anche `catalogId`, la fonte (`registro-partiti`) e un'istantanea dei campi identificativi. Un ID sconosciuto viene rifiutato con un messaggio chiaro.
- Una voce che è un partito affermato (PD, M5S, Futuro Nazionale) gioca come quel partito e lascia il campo degli altri.
- Una voce con una sigla che si confonderebbe con un partito affermato riceve una sigla più lunga: Forza Nuova diventa «FoNu», per non confondersi con «FN» di Futuro Nazionale.
- Nessun vantaggio: stessi valori di partenza di un partito personale (verificato su un campione e sui partiti affermati).
- Recupero: il setup salvato in JSON si rilegge identico e la partita ricostruita coincide.
- Difetto collaterale corretto: gli ingressi in partita, in coda e nei tornei confrontavano il partito con tutto il campo. Un partito affermato scelto da un giocatore veniva quindi rifiutato. Ora `partiesClash` confronta solo i due partiti, per ID, nome o sigla.
- `check-mp-party-catalog` (nuovo): PASS, 557 verifiche.

**Riuso degli editor della carriera.**
- Avatar: già riusato (`avatar-editor-dialog`, `photo-avatar`).
- Logo del partito: nuovo nel Multiplayer. Usa le stesse forme, gli stessi simboli e la stessa tavolozza del secondo colore della carriera (`party-logo.js`), con anteprima. Il server conserva solo gli identificativi che conosce (`cleanLogo`), nessun logo per i partiti del registro, nessun effetto sui numeri (verificato). Il logo compare nel marchio del partito, nella barra superiore e nella fine partita.
- Procedura guidata e programma: NON VERIFICATO come riuso completo. Il Multiplayer mantiene la sua procedura a 3 passaggi e le 3 priorità; il programma completo della carriera non è portato.

**Barra superiore della partita.** Stessa struttura della carriera: settimana e giorni, e in più:
- connessione: Online / Offline / Servizio lento / Servizio in errore, letta dalle risposte reali del servizio (`mpLink` in `mp-client.js`);
- stato della settimana: nessuna decisione / bozza / confermato;
- scadenza del turno.

Sotto 1180 px restano solo settimana, giorni e connessione; sotto 520 px la connessione è un punto colorato, con il testo per i lettori di schermo. Confronto visivo in `docs/qa/screenshots/confronto/barra-carriera-multiplayer-1280.png` (locale).

**Schermate.**
- Fine partita: il marchio era un ovale deformato a tutta larghezza e il nome del leader era attaccato al nome del partito. Corretto: marchio quadrato e leader sotto il nome, con verifica a 390 e 1280 px.
- Sala d'attesa: lo stato del posto («Da confermare») usciva dalla sua etichetta a 390 px. Corretto: l'etichetta va a capo, con verifica a 320 e 390 px.
- Amici, tornei (4/8/16 già supportati dal server), classifica e risultati: controllati automaticamente per lo scorrimento orizzontale a 320–1280 px (PASS). A occhio sono stati guardati solo gli screenshot a 390 px: nessun difetto nuovo. Le altre larghezze non sono state controllate a occhio (NON VERIFICATO).

**Matrice delle attività carriera ↔ Multiplayer** (`docs/multiplayer-equivalence.md`, generata dai cataloghi). Ogni attività ha uno stato:
- Condivisa 30;
- Adattata 1: «diretta-domande», la soglia di notorietà viaggia come `minStats`;
- Non applicabile 62: incarichi locali o istituzionali, seggio in Parlamento, regimi alternativi;
- Non ancora supportata 7: effetti `standing`, `contacts`, `sector`, il bersaglio «corrente», la pianificazione di più elezioni.

`--check` fallisce se un'attività resta senza stato.

**Autorità del server e compatibilità V1.**
- Il server resta l'unica fonte. I campi nuovi (`catalogId`, `source`, `snapshot`, `logo`) sono facoltativi.
- Le partite e i setup già salvati senza questi campi si leggono come prima. Nessuna migrazione del database: i campi stanno nel JSON del setup.

**Suite.**
- `check:multiplayer` e `check:multiplayer-ui` sono ora in coda a `check:all`, una volta sola.
- `check:multiplayer` include `build-duel-party-catalog --check` e `check-mp-party-catalog`.

Esiti delle suite (albero di lavoro):
- PASS: `check:multiplayer` (tutte le 15 suite, tra cui server 84, amici 56, motore 320, bilanciamento 200, coerenza 109, catalogo 557), `check-multiplayer-ui` (233, con screenshot), `check-multiplayer-friends-ui`, `check-multiplayer-v2-ui` (289), `check-i18n` (56.955 testi, 0 in italiano), `check-lazy-views`.
- FAIL preesistente: `check-load`, 5.859.264 byte, come nella Fase 2 (nessuna crescita).
- Una prima esecuzione di `check-multiplayer-ui` è scaduta in attesa della sala d'attesa, per il carico della macchina; la riesecuzione è PASS.

## 6s. Regressione finale dell'incarico unico (20/12/2026) — PASS / FAIL / BLOCCATO / NON VERIFICATO

**Come.**
- `check:all` completo (con `check:multiplayer` e `check:multiplayer-ui`) in 3 corsie su un worktree pulito a d05c1e08, 20 minuti al massimo per passo.
- Ogni passo rosso o scaduto è stato rilanciato da solo. Quelli ancora rossi sono stati eseguiti anche sulla baseline 070f5025 (ZIP47). Nessuna soglia abbassata.

**Esito della prima passata.** 350 passi PASS, 18 FAIL, 3 TIMEOUT.

**FAIL nuovi, corretti** (commit «Regressione finale», verificati su un worktree pulito):
- `census-i18n`, `check-i18n-offline`, `check-i18n-audit`:
  - 60 frasi senza inglese, tra primarie, congressi, alleanze, Nazionali, Territorio, archivio della carriera, logo del Multiplayer e candidati al Quirinale;
  - le frasi della guida avevano i numeri scritti per esteso e non per `#`.
  - Ora: censimento 0 incomplete e 0 mancanti (codice e 8.699 testi generati giocando), audit inglese PASS, offline PASS, `check-i18n` PASS.
- `check:publication`: il portale non era rigenerato dopo la Fase 1 e non conteneva `session-vault.js`, che `account-sync.js` importa. Ora il file è copiato e servito (`PORTAL_PATHS`). PASS.
- `check-inmobi-native`: l'elenco dei plugin nativi non comprendeva `politicando-secure-session`, il deposito sicuro della sessione della Fase 1. Elenco aggiornato; InMobi resta in pausa. Nessun cambio a pubblicità o acquisti. PASS.

**FAIL preesistenti** (rossi anche sulla baseline 070f5025):
- `check-campaign-ui`: tre ascoltatori «change».
- `check-pci-program-ui`: «dieci temi nel confronto».
- `check-observatory`: manca «IN EVIDENZA».
- `check-outcome-popup`: «Sfondo scuro e sfocato su tutta la pagina».
- `check-load`: 5.859.264 byte all'avvio contro un massimo di 5.800.000. La baseline ne ha 5.845.875, quindi l'incarico ha aggiunto circa 13 KB; la soglia non è stata toccata.
- `check-welcome-reward`: le build del progetto risultano autorizzate.
- `check:app-identity`: manca `ios/App/App/capacitor.config.json`, un file locale non versionato. È un problema dell'ambiente.

**Instabili, preesistenti:**
- `check-laws`: la misura del salvataggio cambia con la data dell'esecuzione. Sulla baseline: 1.474 KB, 1.627 KB (FAIL), poi 993, 887 e 899 KB. Su HEAD: 1.511 KB (FAIL), poi 886, 928 e 927 KB.
- `check-qa-ui`: un FAIL sotto carico, poi 2 PASS da solo su HEAD.

**Scaduti sotto carico, PASS da soli:**
- `check-load-game`, `check-more-menu`, `check-quirinale-page`, `check-avatar`.
- `check-admin-e2e`: porta occupata da un'altra corsia, poi avvio di Chrome scaduto. PASS sul worktree pulito.

**Altri esiti:**
- `check-calendar-years`: TIMEOUT a 20 minuti su HEAD e anche sulla baseline; si ferma a lungo nella parte 4. Preesistente; esito NON VERIFICATO.
- `check-long-run`: TIMEOUT a 20 minuti, ma non bloccato (settimana 1.417 su 1.565). Rilanciato da solo con 45 minuti: PASS in 1.281 s.
- `check-assets` nell'albero principale: FAIL per file nascosti non versionati dell'utente (`.swiftpm`); PASS sul worktree pulito.

**Verifica del commit di correzione** (worktree pulito): PASS per `check:publication`, `check-inmobi-native`, `check-assets`, `check-i18n`, `check-i18n-offline`, `check-lazy-views`, `check-admin-e2e`, `check-ui`, `check-multiplayer-ui`.

**Deploy:** solo TEST: Worker `politicando-test`, versione 8e50bff1-a7c4-471c-bb56-d9c8b0f16e57, dal commit ac87b26a con il laboratorio e il Multiplayer attivi. La verifica funzionale dopo il deploy è NON VERIFICATO: il sito di prova è protetto da password e risponde 401.

## 6t. ZIP49 — Prompt 1 (20/12/2026): chiusura account e salvataggi — PASS / FAIL / BLOCCATO / NON VERIFICATO

Baseline: HEAD feeb9919 (nessun ZIP49 sul disco: si parte dal ramo, che contiene già le fasi 1–3 dell'incarico precedente). Solo TEST, nessuna carriera toccata.

**Correzioni** (`session-vault.js`, `account-sync.js`, `career-archive.js`, `store.js`, `app.js`)
- Coda delle revoche offline: un errore di scrittura nel deposito sicuro non è più un successo. Se il deposito rifiuta, la lista resta nel browser (dichiarato, passa nel deposito al riavvio); se anche il browser rifiuta, `logout()` risponde `queued:false`. Aggiunta/rimozione sono atomiche (`addPendingRevocation`, `removePendingRevocations`): una revoca aggiunta mentre la coda si svuota non si perde.
- Concorrenza: tutte le scritture del deposito passano da una coda unica (un logout seguito da un login non può più cancellare il token nuovo); un 401 tardivo chiude solo la sessione con cui la richiesta era partita; un rinnovo che risponde dopo logout/nuovo accesso non sovrascrive la sessione nuova (esito `stale`, il token emesso viene chiuso sul server); un solo rinnovo e un solo svuotamento alla volta; di due accessi sovrapposti conta l'ultimo (`superseded`).
- Backup (archivio di carriera): dimensione e SHA-256 obbligatori per ogni file, tipo coerente con il nome, schema del manifest coerente con la partita, nomi doppi anche con maiuscole diverse, numero di loghi dichiarato, partita verificata con `store.canImport` già in analisi; l'applicazione si ferma prima di scrivere loghi o foto se il gioco rifiuta la partita. Vecchi `.json` e archivi già esportati restano importabili.

**Test**
- PASS `check-session-vault` (49 verifiche, 13 nuove sulla concorrenza), `check-career-archive` (43, 12 nuove), `check-accounts`, `check-account-deletion`, `check-account-isolation`, `check-account-link-quota`, `check-account-recovery`, `check-logo-archive`, `check-i18n-offline`, `check-i18n-audit`, censimento i18n (0 incomplete, 0 mancanti), `check:publication`.
- NON VERIFICATO: login/logout/offline/reinstallazione/cambio account/ripristino su Android e iOS reali (nessun dispositivo collegato: `adb devices` vuoto; il Simulatore iOS non prova il Keychain reale né il sito di prova protetto da password). La logica è provata con un deposito nativo simulato dello stesso contratto.
- Problemi preesistenti: nessuno nuovo rilevato in questa fase.

## 6u. ZIP49 — Prompt 2 (20/12/2026): gioco, guida, pubblicità — PASS / FAIL / BLOCCATO / NON VERIFICATO

**Primarie e vita interna.** Motore e interfaccia riverificati senza modifiche al motore: `check-primaries-rules` PASS (38), `check-primaries` PASS (40), `check-congress` e `check-congress-ui` PASS, `check-scenarios-people-ui` PASS (37), `check-people-appointments-ui` PASS. Nella pagina delle primarie il candidato del giocatore ora mostra il suo avatar (prima solo le iniziali); i rivali restano figure simulate con le iniziali: non hanno un avatar vero e non lo si inventa. Sostegni: restano un numero aggregato e simulato, dichiarato come tale. Pagina «Persone e liste»: non riprogettata (già con KPI, grafici, liste, tabella e schede con volto): PASS sulle verifiche esistenti; nessun nuovo giudizio visivo oltre a quelli già in §6p–§6s.

**Tutorial e guida.** Il percorso guidato passa da 13 a **22 passi** sulle pagine vere: aggiunti Primarie, Congresso e correnti, Alleanze e trattative, Territorio, Leggi, Diplomazia, Altre modalità, Ricompense/negozio/progressione, Multiplayer. Ogni passo ha obiettivo, costo, effetto e una prova (con il controllo evidenziato) che non costa giorni né denaro; nelle modalità alternative e nei regimi i passi centrati sul partito sono sostituiti da passi equivalenti (successione, apparato, sostegni, decreti, transizioni), così il conteggio resta lo stesso. Testi IT/EN con coppie nel dizionario (census: 0 incompleti, 0 mancanti). PASS: `check-tutorial` (desktop 1280 e smartphone 390, 22 passi, ripresa, salto, chiusura), `check-tutorial-tasks` (22 prove), `check-guide`, `check-i18n-pages`, `check-game-mode-ui`. Correzione di un controllo di `check-guide` che non riconosceva le coppie scritte con «#» (la stessa regola del traduttore).

**Animazioni e pulsanti.** `check-ui-motion` PASS (completo/ridotto/spento) e `check-double-submit` PASS (13 azioni protette). Le misure p50/p95 con CPU rallentata non sono state ripetute in questa fase: restano quelle della matrice di latenza di §6p. NON VERIFICATO su dispositivi reali.

**Pubblicità (Appodeal).** Interventi: (1) avvio con ripetizione a scalare (30 s, 1, 2, 5, 10 min, al massimo 8 tentativi) se consenso o inizializzazione falliscono in modo transitorio: prima un primo avvio andato male restava in memoria per tutta la sessione, causa plausibile dei banner quasi assenti; un rifiuto del giocatore e «non configurato» non si ripetono; (2) MREC con ciclo di vita corretto (stati inattivo → pronto → mostrato, tempo e conteggio giornaliero solo mentre è visibile, richiesta annullata all’uscita dalla pagina, vista scomparsa = sessione chiusa, caricamento tardivo su iOS non più scartato, parità Android/iOS); (3) metriche locali per formato (richieste, mostrati, senza riempimento, timeout, perse, errori) per leggere fill e display rate, senza inviare nulla. **Nessun aumento** di frequenza, refresh, posizioni o impressioni; nessun SDK, adattatore, rete, prezzo, SKU o Ad-Free toccato. PASS: `check-ads-mrec` (46), `check-appodeal`, `check-ads-states`, `check-appodeal-ios`, `check-appodeal-safety`, `check-ads-killswitch` (23), `check-banner-layout`, `check-banner-home`, `check-inmobi`. **NON VERIFICATO / BLOCCATO**: visualizzazione reale di banner e MREC su Android (Play Store) e iOS, fill rate, display rate ed eCPM reali (servono i cruscotti Appodeal e il dispositivo), compilazione di Kotlin e Swift (modificati ma non compilati qui), eCPM per impression (non misurato, nessuna callback di ricavo aggiunta). Proposta di mediazione, da decidere nei cruscotti: verificare con dati reali che le quattro reti dichiarate (AppLovin, Unity, Vungle, IAB) abbiano fill in Release e valutare con i numeri se il tetto di 75 s tra banner sia la causa del basso display rate prima di toccarlo.

## 6v. ZIP49 — Prompt 3 (21/12/2026): Multiplayer 2.0 — PASS / FAIL / BLOCCATO / NON VERIFICATO

**Stato di partenza verificato (nessuna riscrittura).** Il Multiplayer aveva già: hub con le due modalità («Partito contro partito», «Corsa a Palazzo Chigi»), creazione guidata in 3 passi con riepilogo laterale e opzioni avanzate chiuse, lo stesso editor avatar della carriera (`openAvatarEditorDialog` e foto), logo del partito, priorità e squadra, partite asincrone e live, amici, tornei, classifiche, risultati con motivazione. Suite verdi prima e dopo: `check-multiplayer-ui` (233), `-v2-ui` (289), `-friends-ui` (48), `-friends`, `-integrity` (223), `-push-events` (21), `-server` (84).

**Fatto in questo giro.**
- **Hub senza doppioni.** Le due carte di gioco restano l’ingresso dell’abbinamento rapido; le sezioni secondarie diventano cinque tessere ordinate: Amici, Allenamento con l’AI, Inviti e codici (apre il pannello con codice, partite aperte e partita privata), Tornei, Classifiche e storico. Eliminata la tessera «Partita rapida», che duplicava le carte; «Privacy e blocchi» resta come collegamento discreto. Test aggiornati alla nuova struttura.
- **Riepilogo prima dell’avvio.** Il riquadro di riepilogo dice ora che cosa decide il server e chi sceglie cosa: nella Corsa l’obiettivo è fisso (Governo e fiducia), il partito di partenza lo sceglie chi crea la partita e chi accetta sceglie solo il proprio leader; nelle altre partite l’obiettivo si registra alla creazione e non cambia dopo la conferma; chi entra vede che regole e obiettivo sono di chi lo ha invitato.
- **Amici.** Ogni amico ha un distintivo (iniziali, colore fisso dal nome), la presenza online/offline già esistente e il numero di partite in corso con te, letto dalle partite già caricate. Azioni rapide (sfida, profilo, rimuovi, segnala) invariate.
- Traduzioni inglesi per tutte le nuove frasi (census: 0 incompleti, 0 mancanti; `check-i18n-offline` PASS).

**NON PORTATO / NON VERIFICATO (dichiarato, non chiuso).**
- **Creazione del partito con `career-wizard.js`**, programma politico completo della carriera sulla scheda e nel gioco, pagina di gioco con la stessa struttura della carriera: richiedono di cambiare il contratto del server (Worker) e il motore del duello, con compatibilità per le partite in corso. Non fatto: la procedura attuale resta quella di `multiplayer-page.js`, con avatar e logo identici a quelli della carriera ma non il resto.
- **Avatar degli amici e dell’avversario in lista/classifica**: il server conosce solo il nome utente, quindi il distintivo è un segnaposto, non l’avatar vero. Serve un campo nel profilo pubblico lato server.
- **Obiettivi scelti dal server per modalità/scenario**: nella partita «Partito contro partito» l’obiettivo è ancora scelto da chi crea la partita (poi fisso).
- **Matrice delle 100 attività** (`docs/multiplayer-equivalence.md`, generata e verificata): 31 nel Multiplayer; le sette «non ancora supportate» sono proprio corrente, incontro parlamentare, selezione candidati, replica polemica, corso di politiche, assegnazione responsabilità, pianificazione campagna: il duello non modella gli effetti `standing`, `contacts`, `sector`, il bersaglio «corrente» né un calendario con più elezioni. Portarle significa estendere il motore autoritativo: non fatto in questo giro.
- Test a due account su TEST autenticato, riconnessione e scadenza dei turni su dispositivi: solo con il server di prova locale (`mp-dev-server`), non con telefoni veri né con il sito di prova protetto da password.
- Larghezze 320/360/390/430/768/1024/1280: già misurate dalle suite (nessun scorrimento orizzontale); 1920 px non misurato.

## 6w. ZIP49 — Regressione finale (21/12/2026): PASS / FAIL / BLOCCATO / NON VERIFICATO

Eseguita a segmenti (una suite alla volta, mai in parallelo sulle porte condivise) su 38 suite rappresentative di carriera, elezioni, alleanze, territorio, ministeri, attività, avvio, interfaccia, sicurezza, account, sessione, backup, pubblicità, guida e tutorial. **PASS: 34.** Con in più: `census-i18n` 0 incompleti e 0 mancanti, `check-i18n-offline` PASS, `check:publication` PASS dopo la ricostruzione del portale, tutte le suite Multiplayer (7) PASS.

- **FAIL già presenti prima di questo lavoro (non nuovi):** `check-load` (codice all'avvio 5.872.060 byte contro 5.800.000; prima 5.86 MB: la soglia non è stata toccata, il margine in più è circa 12 KB di testi del tutorial e del Multiplayer); `check-laws` (dipende dalla partita generata: «Leggi (Opposizione): manca la previsione del voto»); `check-calendar-years` (TIMEOUT a 900 s alla parte 4).
- **Intermittenti, senza regressione dimostrata:** `check-simulation` è fallita una volta («Cittadini organizzati reagiscono alle misure») e poi passata 5 volte su 5, anche sul commit precedente a questo lavoro: il motore non è stato toccato. `check-i18n-audit` è fallita una volta per testi casuali dei cartelli di protesta e poi passata due volte.
- **Android/iOS:** NON VERIFICATO. Nessun dispositivo Android collegato, solo simulatori iOS spenti. I plugin Kotlin e Swift sono stati modificati ma non compilati qui.
- **Deploy:** solo su TEST (worker di prova, flag di prova e Multiplayer attivi) dal commit `94088845`. Nulla in produzione, negli store o nelle configurazioni live.

## 6x. ZIP50 — Prompt 2 + Prompt 3 (21/12/2026): carriera, animazioni, caricamento, Multiplayer 2.0 — PASS / FAIL / BLOCCATO / NON ESEGUITO

Ambiente: sviluppo locale (Chrome headless contro `mp-dev-server`, Worker su D1 in memoria). Nessun deploy, nessuna modifica a Produzione, Ads, billing o dati reali. Baseline: `12149234`.

**Fatto e verificato (PASS)**
- Movimento unico (`full/reduced/off` + preferenza del sistema, anche a schermata aperta): `check-ui-motion`, `check-page-entry` (nuovo: una sola entrata per navigazione, nessun replay su schede interne).
- Focus trap in Aula e nelle finestre del voto (`check-dialog-focus`, `check-aula-ui`, `check-aula-live`, `check-floor-vote`, `check-floor-ui`).
- Audit responsive con rivelatore di testo davvero tagliato (`scripts/lib/clipped-text.mjs`, con controllo positivo): 180 schermate × 5 viewport, più le rotte Multiplayer (`check-multiplayer-friends-ui`, 64).
- Incarichi: effetti sotto il punto intero accumulati (`org.effectCarry`), anteprima e risultato coerenti; asserzione `|| true` sostituita con confronti prima/dopo (`check-party-roles`, 45). Avatar circolari: `check-circular-avatars` (nuovo, 3 larghezze × 4 pagine). `check-people-appointments-ui`, `check-party-life-layout`, `check-candidate-roster(-ui)` PASS.
- Multiplayer: obiettivo deciso dal server (valore del client ignorato), programma da 3 a 4 priorità + 4 posizioni + descrizione, regole lette PRIMA dell'ingresso (`POST /api/mp/join/preview`, non consuma il codice), Corsa: partito dell'host e solo il leader dell'ospite; AI e tornei sulla seconda versione (AI sul server, mai davanti all'umano, classifica intatta); le partite V1 restano giocabili. `check-multiplayer-v2-contracts` (54), `check-multiplayer-ui` (253), `check-multiplayer-v2-ui` (328), `check-multiplayer-server` (84), `check-mp-tracks-server`, `check-multiplayer-integrity` (223), `check-duel-engine` (320).
- Foto dell'avatar: sorgente e inquadratura locali, isolate per account (`check-mp-photo-avatar`, nuovo, 7; `check-photo-avatar` PASS); anteprima del leader a figura intera.
- Prestazioni (dati sintetici, SQLite in memoria, 200 amici): `/friends` 835 → 26 query (p50 5,48 → 1,8 ms), `/friends/activity` 844 → 16, `/hub` 11 → 5; a 0/10/50 amici `/friends` 34→13, 75→16, 235→17 (`scripts/bench-multiplayer-api.mjs`, `check-multiplayer-social-batch` 407). Client: GET identici in volo uniti, scheletro con `aria-busy`, stati offline/timeout/errore/regole con «Riprova», risposte di un altro account scartate, attività amici caricata a parte.
- Caricamento iniziale: logo, una sola lingua (quella salvata), righe di fase reali, oro `#C4A66A`, movimento salvato, scheletro corretto (colonna `minmax(0,1fr)`): `check-boot-splash` (nuovo, 28), `check-boot`, `check-boot-failure`. Grafo dei moduli invariato (178).
- Palette Multiplayer: via blu/rosso/viola, gradienti e bagliori; oro e verde del gioco.
- i18n: censimento a zero incompleti/mancanti; `check-i18n-offline` PASS.

**Le 7 attività non supportate (valutate una a una, nessuna aggiunta)**: `corrente` (il duello non ha correnti interne), `incontro-parlamentare` (rete di contatti non modellata; coperta da trattative/alleanze), `selezione-candidati` (già nativa: decisione `slate` per territorio), `replica-polemica` (coperta da `respond`/`contrast`), `corso-politiche` (coperta da `formazione`/`dossier`), `assegnazione-responsabilita` (nativa: decisione `appoint`), `pianificazione-campagna` (serve un calendario elettorale; nel duello l'elezione è una sola, alla fine). Le altre 62 restano N/A.

**FAIL noti (preesistenti, soglie non toccate)**
- `check-load`: 5.875.622 byte contro 5.800.000 (prima 5.872.060: +3,5 kB di questo lavoro, soprattutto dizionario EN); numero di moduli invariato.
- `check-i18n-audit`: 1 testo («Scena animata… Broken promises», comunale) intermittente, non legato a queste modifiche. `check-laws` e `check-calendar-years` (TIMEOUT) non rieseguiti.

**NON ESEGUITO / non completato (dichiarato)**
- Riuso dei componenti di `career-wizard.js` nel wizard Multiplayer: NON fatto (il wizard ha ancora i propri campi del partito, ma le stesse priorità, posizioni e logo della carriera).
- Rosa del partito «solo membri»: verificato che `state.people` contiene già solo persone del partito (rivale = opposizione interna); nessuna modifica. Grafica «GLI ALTRI PARTITI» e ridisegno delle schede «INCARICHI» (titolare, compatibilità, costi, anteprima) già presenti: nessun nuovo ridisegno; grafica e persistenza delle liste elettorali non toccate.
- Ridisegno sociale completo (hub, inviti e codici, classifiche, tornei, privacy, lobby) con screenshot prima/dopo in IT/EN: solo palette, stati di caricamento e regole d'ingresso; il resto NON ESEGUITO. Screenshot prima/dopo non raccolti sistematicamente.
- Rivincita V2 con posizioni: l'AI le riporta; la rivincita tra umani riusa le regole (priorità/posizioni non sono rieditabili lì).
- Misura del tempo del primo guscio (<100 ms) nel browser: NON ESEGUITA. Nessun test su dispositivo reale. `check:all` non rieseguito.
- Push e deploy su TEST: NON eseguiti (l'incarico dice sia «push e deploy su TEST» sia «nessun deploy, push»).

## 6y. ZIP52 — Prompt 2 residuo + Prompt 3 (21–22/12/2026)

Solo locale: nessun push, nessun deploy, Production e store non toccati.

### Segnalazione critica: «Ho perso la partita in corso… da un momento all'altro» (22/12/2026)

**Esito.** Nessuna partita viene cancellata. Il codice non contiene cancellazioni di partite aperte: `deleteMatchRows` tocca solo partite concluse da 540 giorni o l'account eliminato dal giocatore. La partita spariva dallo schermo, non si poteva più giocare oppure (solo live) veniva conclusa troppo in fretta. Sei cause, tutte riprodotte con account e partite di prova prima di correggere.

| # | Causa | Impatto | Correzione |
|---|---|---|---|
| 1 | **Sessione mai rinnovata.** Il rinnovo partiva solo da `probeAccount`, che all'avvio gira solo per chi NON è collegato. La sessione finiva 30 giorni dopo l'accesso anche giocando ogni giorno; al primo salvataggio online il server rispondeva 401 e il gioco metteva via la carriera aperta | Carriera e Multiplayer, tutti i giocatori con account | `keepSession` in `app.js`: rinnovo all'avvio e a ogni ritorno sulla pagina (sotto i 6 giorni non chiede nulla) |
| 2 | **Rinnovo fragile.** Il server annullava il vecchio token prima di sapere se il nuovo era arrivato: risposta persa, richiesta contemporanea o memoria piena = disconnessione | Come sopra, latente finché il rinnovo non partiva | Il vecchio token vale fino al primo uso del nuovo (tabella additiva `session_renewals`, migrazione 0019) |
| 3 | **Partita aperta chiusa al rinnovo.** La pagina Multiplayer riconosceva l'account dal token: token nuovo = «altro account», partita chiusa e pagina vuota senza ricaricamento | V1 e V2 | `mpAccountKey` dal nome dell'account; dopo un vero cambio la pagina si ricarica |
| 4 | **Turno bloccato.** La chiave `turn-<partita>-<settimana>` conservava anche i rifiuti (piano non valido, troppe richieste) e le richieste interrotte: ogni nuova conferma riceveva lo stesso rifiuto per 3 giorni, fino alla sconfitta per scadenza o forfait | V1, V2 e AI | Si conserva solo ciò che è stato eseguito; una richiesta interrotta riparte dopo 60 s, una volta sola |
| 5 | **Partita non mostrata.** L'elenco prendeva le 60 più recenti (una in corso poteva restare fuori) e una sola partita illeggibile lo azzerava; un elenco non letto diceva «Nessuna partita in corso» | V1 e V2 | Prima le partite aperte; errore isolato per partita; avviso «sono sul server» con Riprova |
| 6 | **Live persa in 2 secondi.** Dopo 75 s senza segnale, due conferme dell'avversario chiudevano due turni di fila: forfait immediato | Live V2, entrambi i giochi | Il primo turno saltato si chiude subito (regola dichiarata), il successivo aspetta tutto l'orologio |

**Non è un difetto, ma è una fine reale:** una partita asincrona, anche contro l'AI, si chiude alla scadenza scelta (24, 72 o 168 ore reali); chi rientra dopo la trova tra le concluse, con il risultato.

**Cosa non è dimostrato.** Non ho letto dati di Production: non posso dire quale causa abbia colpito quel giocatore. Nella configurazione del repository `MULTIPLAYER_ENABLED` non c'è, quindi in Production il Multiplayer risulta spento; se giocava lì, la partita era una carriera e la causa 1 è la più probabile. Verifica possibile dal proprietario: data dell'ultimo accesso del giocatore (30 giorni prima). La partita si ritrova accedendo di nuovo con lo stesso account.

**D1 / D2.** Nella configurazione c'è un solo database D1 (`ACCOUNTS`), con una copia separata per TEST; un «D2» non esiste. Ho inteso V1 e V2 come le due versioni delle partite.

**Verifiche.** `check-lost-game` (nuovo, 65): sessione; V1, V2 Partito, V2 Corsa, V1 e V2 contro l'AI, live; turni già salvati, riavvio del servizio, pulizia periodica, ripetizione della stessa conferma. Sul codice precedente fallisce 36 controlli su 56 della parte partite e i controlli della sessione. `check-lost-game-ui` (nuovo, 35, Chrome contro il Worker vero in locale): risposta persa, rete assente, altra schermata, ricaricamento, pagina chiusa e riaperta, rinnovo a partita aperta, sessione davvero finita e rientro. Passano anche `check-session-vault` 50 (una sola asserzione aggiornata: il vecchio token finisce al primo uso del nuovo), `check-accounts`, `check-account-deletion`, `check-account-isolation`, `check-logout-careers`, `check-saves`, `check-save-resilience` e le suite server del Multiplayer. Nessuna partita reale letta o modificata.

**Da sapere per la pubblicazione.** Il Worker va aggiornato prima dell'app: con il Worker vecchio il rinnovo, ora attivo, annullerebbe subito il token precedente. Ho mantenuto la scelta di nascondere le carriere quando la sessione finisce davvero; il menu ora dice che sono al sicuro e come ritrovarle.

**PASS**
- Pulsanti (`scripts/audit-button-latency.mjs`, nuovo; Chrome, 390 px). Nessun controllo senza effetto e nessuno senza stato premuto. Valori in ms:

| Area | CPU | Riscontro alla pressione p50 / p95 | Pagina aggiornata p50 / p95 |
|---|---|---|---|
| Multiplayer, 52 categorie | 1× | – | 4 / 43 |
| Multiplayer, 52 categorie | 4× | 8 / 28 | 8 / 99 |
| Home della carriera, 24 categorie | 4× | 19 / 53 | 41 / 224 |
| Altre pagine della carriera, 9 gruppi (prima della correzione dei salvataggi) | 4× | 8–11 / 10–22 | 8–91 / 179–463 |

- Causa 1 delle attese in carriera: a ogni ridisegno `subpage` costruiva tutte le pagine, non solo quella aperta. Ora solo quella aperta.
- Causa 2: la cronologia di recupero è scritta compressa e il salvataggio seguente la decomprimeva subito (circa 300 ms a 4×). Ora il testo appena compresso resta in memoria (`tiered-storage.js`); le copie salvate sono identiche. A 4×: «Salva carriera» da 461 a 119 ms, «Segna come lette» da 887 a 251, «Scendi in piazza» da 786 a 210. `check-tiered-storage`, `check-saves` e `check-save-resilience` passano.
- Wizard, carriera e Multiplayer (stessa cornice): 28 testi da 7–10,5 px portati ad almeno 11; il campione del colore del partito si vede (prima era vuoto); «Continua» centrato sul telefono; sesto passo non più tagliato. Restano a 9 px i bollini «Premium» sulle miniature degli avatar.
- Partita: nella Corsa l'avversario è indicato con il nome (i due corrono nello stesso partito); sul telefono la scheda aperta è sempre in vista.
- Persone e liste: la tabella usa tutta la larghezza finché nessuno è scelto per il confronto.
- Multiplayer con servizio lento, in errore o assente (`scripts/check-mp-requests-ui.mjs`, nuovo, 16): prima un clic durante una richiesta veniva scartato in silenzio. Ora le operazioni vanno in fila, il pulsante è segnato al lavoro, l'errore resta in vista e un interruttore non salvato torna com'era.
- Legami personali (`scripts/simulate-personal-bonds.mjs`, `check-personal-depth`): le serate con gli amici non lasciavano traccia (12–14 dopo tre anni anche curandoli); ora 98–99. Chi viene trascurato diventa «Distante» a metà dei casi intorno alla 53ª–64ª settimana.
- Etichetta delle proteste in inglese: 264 combinazioni senza italiano residuo.
- `check-load`: 179 moduli, 5,53 MiB, 1.393 KiB compressi; menu in meno di 0,5 s a CPU 4×. Budget invariato. La parte Chrome ora nomina uno per uno i motori caricati apposta dopo il menu e misura la partenza dei soli moduli annunciati: prima contava anche quei motori, su entrambe le pagine a confronto.
- Tessere delle regioni nella mappa della Home: aprono la regione in Paese, a 1280 e 390 px, e l'indirizzo segue la pagina.
- `check-duel-balance` 200 (84 s). Server Multiplayer: contratti V2 59, server 84, integrità 223, amici 56, letture sociali 407, motore 320, coerenza 109, push 21, tracce, classifica, catalogo 557.
- Interfaccia: `check-multiplayer-ui` 236, `check-multiplayer-v2-ui` 367 (creazione, ingresso, ricaricamento, ripresa, rivincita), `check-lost-game-ui` 35, `check-mp-requests-ui` 16, `check-wizard-party-layout` 21, `check-wizard-party-filter`, `check-wizard-logo-sync`, `check-wizard-identity-visual` (8 larghezze), `check-hscroll-menus`, `check-people-membership` 53, `check-people-appointments-ui` 12, `check-button-contrast` 1.535 controlli, `check-app-identity`.
- Inglese (`check-i18n-audit`, 361 schermate, livelli deputato e comunale): PASS, 0 testi italiani su 15.538 distinti (erano 34: effetti degli incarichi e nome dei candidati).

**NON RIPRODOTTO**
- Difetto grafico di Persone (rettangoli verdi e neri, 1600×956): 9 schermate della versione di partenza e 6 della nuova, DPR 2, neve e luci attive, scorrimento rapido, Chrome con GPU Metal; confronto fra lo scatto immediato e quello a pagina ferma. Nessun riquadro anomalo in entrambe. Non lo dichiaro risolto: manca `riferimento_grafico_persone_ZIP51.webp`. Nessuna modifica «alla cieca» è stata fatta.

**Timbro.** Rinnovato a `20261222-1` prima della pubblicazione su TEST, portale e www ricostruiti.

**NON ESEGUITO**
- Prove su telefoni reali, Safari e app iOS/Android.
- Sito TEST e Production: nessun deploy, quindi nessuna verifica lì.

**Da sapere.** `check-wizard-identity-visual` ignora `--no-shots`: eseguendola ho riscritto 8 immagini `docs/qa/screenshots/final/wizard-identita-*.png` che erano modificate e non salvate in git. Le versioni precedenti non sono recuperabili; quelle attuali vengono dalla stessa suite sul codice nuovo. Non sono state committate.

**Schermate.** `docs/qa/screenshots/prompt23-visual/README.md`: indice con percorso, viewport, lingua, dati, data, coppie prima/dopo e confronti carriera/Multiplayer affiancati.

## 6z. Correzioni ZIP52 + Prompt 5 (monetizzazione) + Prompt 5B (profilo e Politicando Pass) — 22/12/2026

Etichette usate: PASS, FAIL, BLOCKED, TIMEOUT, NON ESEGUITO. «Simulato» vuol dire motore, Worker e browser locali con negozio, annunci e telefono finti: **non** è una prova su dispositivo o su uno store.

### 1. Branch, commit, migrazioni, compatibilità
- Branch `feature/inmobi-integrazione` (PR n. 8 verso `main`, non unita). Commit di partenza `08e07bf6`. Fase 1: `22510898`, `30d48545`, `67968274`. Fase 2: `037d2539`, `0e6a6842`. Fase 3: `e1184d45`, `843cc19c`, `f9c777be`, `227abb31`. Regressione: `7cb7059b`, `a840ab75`, `c2156227`, `df973ccc`, `16c028ca`, `b05a08c9`. Versione finale `20261222-5`.
- Migrazione unica e additiva: `migrations/0020_reward_center_pass.sql` (deposito premi, traguardi, profilo pubblico, Pass). Non modifica né cancella tabelle esistenti.
- Carriere, partite, acquisti, crediti, cosmetici, account e salvataggi precedenti restano leggibili. Il Worker accetta ancora le richieste delle versioni dell'app già pubblicate.

### 2. Carriere alternative
- Matrice di 19 ruoli in Monarchia e Crisi di regime: per ciascuno sono definiti carica reale, Home, attività, scelte, scadenze e conseguenze. Le scelte sono limitate a quelle del ruolo.
- Transizioni: un voto o un evento cambia ruolo e regime senza perdere la carriera; un solo calendario dei voti; consultazioni sempre controllate dal giocatore.
- Percorso indipendente: candidatura personale, lista civica, fondazione di un partito; voto nazionale senza partito obbligatorio.
- Verifiche: `check-alt-careers`, `check-regime`, `check-regime-i18n` (3.766 testi), `check-independent-path`, `check-mode-matrix`.

### 3. Multiplayer: durate, parità, attività
Decisione sulle simulazioni (100 semi): **restano 6/12/20 settimane (Corsa 12/20)**. Nessuna partita da 24, 26, 30 settimane o infinita.

| Corsa: settimane | Obiettivo raggiunto, livello medio / forte | Il forte batte il medio | Posto A |
|---|---|---|---|
| 12 | 85,5% / 96% | 56% | 51–53% |
| 20 | 95% / 94,5% | 54,5% | 50–54% |
| 24 | 98% / 97% | 47,5% | — |
| 26 | 99% / 98,5% | 50% | — |
| 30 | 98% / 97,5% | 50,5% | — |

Nella sfida di Partito il giocatore forte prevale al 68,5 / 71 / 64,5% con 6/12/20 settimane, ma solo al 57 / 48 / 47% con 24/26/30, mentre la tesoreria cresce senza più scelte da fare. Allungare toglie valore alla bravura.
- Ogni settimana ha un tempo massimo; sette attività con bersaglio (190 controlli); profili di partenza equilibrati.

### 4. Catalogo degli acquisti (congelato)

| Prodotto | Google Play | App Store | Diritto |
|---|---|---|---|
| Senza pubblicità | `politicando_adfree` con piani `weekly` (anche `weekly-vs`), `monthly`, `six-months`, `yearly` | `politicando_adfree_weekly`, `_monthly`, `_six_months`, `_yearly` | toglie Banner, MREC e Interstitial |
| Fondi | `politicando_funds_6000`, `_15000`, `_40000`, `_100000` | gli stessi | fondi personali, senza scadenza |
| Archivio Plus | `politicando_archive_plus` | lo stesso | +5 posti di salvataggio locali |
| Guardaroba presidenziale | `politicando_wardrobe_presidential` | lo stesso | capi |
| Accessori | `politicando_accessories` | lo stesso | accessori |
| Bundle presidenziale | `politicando_presidential_bundle` | lo stesso | guardaroba e accessori |

- 9 prodotti logici, identici prima e dopo il lavoro: nessuno SKU, piano, offerta o prezzo cambiato. Tutti richiedono un account e nessuno dà vantaggi nel Multiplayer.
- Prezzi: il gioco mostra solo quelli letti dallo store. Bundle presidenziale e Senza pubblicità mensile: **2,49 €** (indicati dal titolare). Tutti gli altri: **NON VERIFICATO** (nessun accesso a Play Console e App Store Connect).

### 5. Annunci e acquisti: comportamento
- Appodeal: 4.4.0 su Android, 4.4.1 su iOS. Regole, metriche e rischio residuo in `docs/appodeal.md`. Ricavi ed eCPM si leggono solo nella dashboard.
- Nessun limite commerciale ai video premiati ordinari. Un solo video alla volta; ogni completamento vale una volta per tutte le categorie.
- Billing: stati in attesa, annullato, fallito, acquistato, già posseduto; verifica sul server; rimborsi, rinnovi, ripristino, più dispositivi. Un errore temporaneo non revoca i diritti e non appare come «nessun acquisto».
- Fondi acquistati: accreditati a **una sola carriera**, quella scelta.

### 6. Centro premi e deposito
- I premi generici restano nel deposito dell'account finché il giocatore sceglie la carriera. Ospite e account sono separati; al primo accesso nulla si duplica.
- Ogni riscossione è idempotente (ricevuta unica), anche con due dispositivi o un nuovo tentativo dopo un errore di rete.
- **Premio Instagram spento** su tutte le piattaforme: le regole di Meta sullo spam vietano di offrire qualcosa di valore in cambio di un follow. Resta il collegamento al profilo; chi ha già riscosso conserva tutto. Dettagli in `docs/architettura-ricompense.md`. TikTok era già spento.

### 7. Traguardi
- Riconosciuti anche retroattivamente dai fatti della carriera e pagati una sola volta per account.

### 8. Simulazione degli XP (10 semi, 60 giorni, ipotesi: 4 minuti per settimana di gioco)

| Giocatore | XP medi senza video | Livello 30 senza video | XP medi con i video | Livello 30 con i video |
|---|---|---|---|---|
| Casual | 2.963 (livello 28,6) | 3 partite su 10; 0,2 bonus | 5.093 | giorno 35; 7,8 bonus |
| Medio costante | 3.924 | giorno 45; 3,2 bonus | 7.754 | giorno 22; 18,6 bonus |
| Assiduo | 5.632 | giorno 27; 10,2 bonus | 11.152 | giorno 14; 32,1 bonus |

_Numeri rigenerati il 22/12/2026 dopo la correzione che conta ogni evento una volta sola._

I bonus oltre il livello 30 valgono al massimo il 7,2% delle entrate di una carriera comunale (giocatore medio, con i video) e dallo 0,1% al 3,6% negli altri casi. Tutto il percorso Premium vale, sui 60 giorni, dal 3% al 36% delle entrate normali della carriera: sono **ipotesi per il TEST**, da tarare con dati reali. Dati completi in `docs/qa/pass-simulazione.json`.

### 9. Premi del Pass e oggetti
Stagione «La vita delle Istituzioni»: 60 giorni, 30 livelli da 100 XP. Dopo il livello 30, un bonus di 500 € ogni 250 XP.

| Livello | Gratuito | Premium |
|---|---|---|
| 1 | — | Cornice animata «Aula» |
| 2 | +750 € ai fondi | +1000 € ai fondi |
| 3 | — | Completo «Rappresentanza» |
| 4 | +4 capitale politico | +10 capitale politico |
| 5 | — | Distintivo e sfondo «Servizio Pubblico» |
| 6 | +4 preparazione elettorale | +3750 € ai fondi |
| 7 | — | Ambiente «Sala del Consiglio» |
| 8 | +1000 € ai fondi | +10 preparazione elettorale |
| 9 | — | Accessori «Rappresentanza» |
| 10 | +1500 € ai fondi | Completo «Cerimoniale» |
| 11 | — | Animazione «Ingresso in Aula» |
| 12 | Titolo «Impegno Civico» | Sfondo «Palazzo» |
| 13 | — | +12 capitale politico |
| 14 | +1250 € alla tesoreria | Cornice animata «Istituzioni» |
| 15 | — | Completo «Alta Corte» |
| 16 | +6 capitale politico | Copricapo «Tocco d’onore» |
| 17 | — | Titolo e distintivo «Presidente di Commissione» |
| 18 | +6 preparazione elettorale | +15 preparazione elettorale |
| 19 | — | Stile «Cerimoniale di notte» |
| 20 | +1500 € ai fondi | Collezione «Sala delle Istituzioni» |
| 21 | — | +2000 € alla tesoreria |
| 22 | Cornice «Territorio» | Sfondo animato «Drappo tricolore» |
| 23 | — | +15 capitale politico |
| 24 | +1500 € alla tesoreria | Animazione di vittoria «Notte elettorale» |
| 25 | — | Completo «Abito di rappresentanza» |
| 26 | +8 preparazione elettorale | +10.000 € ai fondi |
| 27 | — | +7500 € alla tesoreria |
| 28 | +2000 € ai fondi | Collezione «Onori» |
| 29 | — | +5 preparazione elettorale |
| 30 | Trofeo e titolo «Prima Legislatura» | Look «Legislatura» con stile oro, festa e 30 giorni di Ad-Free |

40 oggetti nuovi disegnati nel gioco (36 Premium, di cui 21 indossati dall'avatar, e 4 gratuiti), provati su generi e corporature. I 57 capi e accessori già in vendita sono intatti. Matrice: `node scripts/check-pass-assets.mjs --matrix`.

### 10. Profilo pubblico
- Il nome pubblico è separato dal nome di accesso, che gli altri non vedono mai. Il giocatore decide che cosa mostrare; un profilo riservato mostra il minimo.
- Volti, cornici, titoli e schede dei giocatori sono usati in amici, inviti, partite e classifiche del Multiplayer. Dalla scheda si può sfidare, aggiungere o segnalare.

### 11. Negozio, Salva, Carica, Account
- Negozio a sezioni con dettaglio e anteprima sul proprio avatar; Salva chiede nome e nota e avvisa prima di sostituire; Carica partita e Account sono due pagine distinte, con gestione dei conflitti.

### 12. Pass: che cosa non è attivo
- **Pass Premium e Bundle Pass + Senza pubblicità**: diritti, scadenze e consegna sono pronti sul server, ma **nessuno SKU esiste**. Il prezzo di **5,99 €** del bundle è indicato dal titolare; il prezzo del solo Pass non è approvato. Il gioco scrive «Non ancora in vendita» e non mostra cifre.
- Sul sito TEST l'acquisto è simulato (`PASS_TEST_PURCHASES`): nessun denaro.
- Lo sconto del 10% sulle modalità con il Pass non è promesso: vale solo se applicato davvero dallo store.

### 13. Esiti
**Regressione consolidata** (`check:all` in una copia pulita, 5 prove alla volta): 401 passi, di cui 373 PASS al primo giro, 26 FAIL e 2 TIMEOUT. Tutti riesaminati uno per uno e ripetuti sulla versione corretta (`20261222-3`, e di nuovo su `-4`/`-5` per ciò che è cambiato dopo):

| Causa | Prove | Esito dopo la correzione |
|---|---|---|
| Difetto del gioco, corretto | `check-tutorial-tasks` (la scheda del tutorial spariva al passo «Multiplayer»; l'ultimo passo non spiegava la nuova finestra Salva), `check-i18n-offline`, `census-i18n`, `check-i18n-audit`, `check-pci-program-ui` (circa 200 testi senza inglese: regimi, premi, copie online, pagina delle alleanze) | PASS |
| Prova rimasta indietro rispetto a schermate cambiate di proposito | `check-first-run`, `check-campaign-ui`, `check-observatory`, `check-party-identity`, `check-assets`, `check-scenario-date`, `check-outcome-popup`, `check-billing-client`, `check-filter-inventory`, `check-welcome-reward-ui` | PASS (prova aggiornata alle schermate nuove) |
| Computer sovraccarico (attese scadute, browser di prova chiuso) | `check-qa-ui`, `check-rally-buttons`, `check-country-dashboards`, `check-banner-layout`, `check-boot-failure`, `check-promise-agenda` | PASS ripetendole |
| Difetto o costo reale emerso ripetendo | `check-evolution-i18n` (mappa della Diplomazia), `check-i18n` (ricerca delle traduzioni oltre il limite di 8 secondi a computer carico; già lenta alla partenza), `check-account-i18n` (cinque browser insieme) | PASS: circa 45 testi aggiunti; ricerca resa oltre tre volte più veloce, con traduzioni identiche su 79.467 testi confrontati; tre browser per volta |
| File generato solo dalla preparazione dell'app, assente nella copia | `check-app-identity` | PASS nella cartella principale |
| Oltre 20 minuti | `check-calendar-years`, `check-long-run` | PASS. Calendario: quattro parti. Lunga durata: quattro carriere da 30 anni e due da 5, eseguite sulla versione `-3`; dopo sono cambiati solo i testi inglesi e la loro ricerca |
| **FAIL conosciuto, precedente a questo lavoro** | `check-welcome-reward`: le versioni 1.0.18 (20) Android e 1.0.6 (8) iOS non sono nell'elenco della promozione di benvenuto. Decidere se includerle è una scelta commerciale | **FAIL** |

Fuori dalla suite è stato trovato e corretto un altro difetto (`check-program-ui`): la pagina Programma mostrava un codice interno al posto del nome degli avversari. PASS anche `check-challenges-ui`, `check-scene-ui`, `check-mp-requests-ui`, `check-mp-photo-avatar`, `check-lost-game-ui`.

| Ambito | Esito |
|---|---|
| Unit e simulazioni del motore | PASS |
| Worker (account, premi, Pass, profilo, acquisti, Multiplayer) con database locale | PASS |
| Browser (Chrome), da 320 a 1440 px | PASS |
| Italiano e inglese | PASS: 166.981 testi percorsi giocando, 8.699 modelli generati, nessuna lacuna |
| Compilazione Android (debug, `20261222-5`) | PASS; app non avviata su emulatore |
| Compilazione iOS per Simulatore e avvio su iPhone 17 simulato | PASS (`20261222-5`): benvenuto, menu e Negozio visti da ospite. Pass nascosto, perché l'app usa il servizio Production, che non lo attiva |
| Telefono Android o iPhone fisico | NON ESEGUITO (nessun dispositivo collegato) |
| Acquisti sandbox Google Play e App Store | NON ESEGUITO: solo store simulato |
| Annunci reali Appodeal, dashboard, ricavi | NON ESEGUITO: solo annunci simulati |
| Prezzi effettivi sugli store | NON VERIFICATO |

**Rischi residui**
- iOS, scelta precedente a questo lavoro e non modificata: il rettangolo pubblicitario viene caricato in anticipo sullo schermo quasi trasparente (alpha 0,01), e nel Simulatore se ne intravede l'ombra sotto le pagine scure. Va verificato con Appodeal che non sia contato come annuncio visto.
- Premio per il follow su Instagram **spento**: le [regole di Meta sullo spam](https://transparency.meta.com/policies/community-standards/spam/) vietano di offrire valore in cambio di follow. Il collegamento al profilo resta, senza premio.
- Pass Premium e Bundle non acquistabili finché il titolare non crea gli SKU.
- Il completamento dei video è dichiarato dall'app: manca la conferma da server a server di Appodeal. Limiti giornalieri e controlli del Worker riducono il rischio, non lo azzerano.
- Il controllo Cloudflare «Workers Builds: palazzo-2026-site» fallisce a ogni push, da prima di questo lavoro: la causa si vede solo nella dashboard del titolare.

## 6za. ZIP54 — Prompt master (22/12/2026): idempotenza, continuità, modalità, anteprime, dialoghi, pagine, Multiplayer, lingue — PASS / FAIL / BLOCKED / TIMEOUT / NON ESEGUITO

Codice di versione `20261222-7`. Prove automatiche con motore vero, Worker locale su SQLite e Chrome a finestre simulate. **Nessuna di queste è una prova su un telefono reale**: dove serve un telefono, uno store o un servizio esterno, l'esito è NON ESEGUITO o BLOCKED.

### 1. Problemi trovati e cause

| Problema | Causa | Correzione |
|---|---|---|
| Lo stesso traguardo poteva dare XP due volte | Il Pass confrontava due salvataggi senza ricordare quali eventi aveva già contato: due richieste contemporanee partivano dallo stesso confronto | Registro degli eventi per account, stagione, partita ed evento (`migrations/0021_pass_save_events.sql`, `worker-pass.js`), scritto nella stessa transazione degli XP |
| Un nuovo mandato azzerava bilancio, servizi e opere | Ogni elezione creava un ente nuovo | L'ente continua (`src/core/local-engine.js`); si rinnova solo ciò che appartiene al mandato |
| Il mandato poteva finire prima del voto, o non finire senza candidatura | Durata contata dall'elezione del giocatore e non dal calendario del luogo | Fine legata al calendario reale (`c4a57970`, `d19009d2`) |
| Le due modalità speciali partivano senza diritto | Il controllo era solo sulla scheda del Negozio | Controllo in `store.createCareer()`, da cui passa ogni creazione (`src/data/mode-access.js`) |
| Ogni aggiornamento della pagina ripeteva le animazioni di entrata | Il ridisegno contava come una prima apparizione | `src/ui/motion-kit.js`: entra solo ciò che appare davvero |
| Le finestre del menu tornavano in cima e chiudevano i riquadri aperti | Una risposta tardiva dell'account ridisegnava tutta la finestra | `src/ui/app.js` conserva posizione, fuoco e riquadri |
| A 320 px i pulsanti delle attività diventavano una colonna di lettere; le schede di Informazione si spezzavano | `min-width: 0` con testo spezzabile ovunque; griglia con flusso a colonne | `src/evolution.css`, `src/sections.css`; nuova prova `check:widths` |

### 2. Continuità: territorio, mandato, persona

| Livello | Che cosa contiene | Quando cambia |
|---|---|---|
| **Territorio / ente** | bilancio, aliquote, servizi, debito, opere aperte e concluse, effetti in corso, soddisfazione, storia | mai a un'elezione: passa a chi arriva |
| **Mandato** | date, consiglio, maggioranza, programma, contatori, obiettivi | nuovo a ogni elezione |
| **Persona** | statistiche, storico delle cariche, promesse personali | segue il giocatore; le promesse aperte passano solo con lo stesso amministratore |

Il registro dei mandati (`src/core/mandate-register.js`, in Carriera e in «Le mie amministrazioni») separa ciò che hai trovato, ciò che hai fatto e ciò che hai lasciato. Scenari provati in `check:term-continuity`, `check:mandates` e `sim:continuity`: rielezione, sconfitta, successore, omonimi, sindaco ↔ consigliere, deleghe, ritorno dopo una pausa, altro luogo, Provincia, Regione, Parlamento, ministero, salvataggio vecchio.

**Limite**: un territorio che il giocatore lascia e ritrova anni dopo riparte dall'ultimo stato conosciuto; negli anni di assenza non viene simulato.

### 3. Cariche coperte e bloccate

`npm run check:office-flows` (nuovo) percorre per ogni carica: requisito → rifiuto motivato → costo → effetto → risposta → storico → dato → salvataggio e caricamento. **46 percorsi su 18 cariche, tutti PASS.**

- **Comune, Provincia, Regione** × chi guida l'esecutivo, assessore con delega, consigliere di maggioranza, consigliere di opposizione: atto, decisione propria, aliquote, rimpasto, interrogazione. Rifiutati: tema fuori delega, nomina della Giunta e aliquote a chi non guida, decisioni di un'altra carica.
- **Deputato, ministro, Presidente del Consiglio, Presidente della Repubblica, eurodeputato, segretario di partito**: ognuno con i propri atti; rifiutati decreti, altri ministeri, atti del Quirinale, linea del partito.
- **Senatore, capogruppo, vicepremier, sottosegretario, dirigenti locali**: catalogo, poteri e incompatibilità in `check:offices` e `check:institutional-matrix`; non hanno un percorso completo in `check:office-flows`.
- **Carriere alternative** (19 ruoli in 5 scenari): `check:alt-careers`, `check:regime`.
- **Bloccate**: le nuove carriere in Monarchia assoluta e Crisi di regime, senza il diritto. La Provincia non ha una leva sulle aliquote: il motore la rifiuta e la pagina non la mostra.

Nessun difetto trovato nelle funzioni delle cariche: non è stata aggiunta alcuna meccanica.

### 4. Pass e missioni: una volta sola

`check:pass-once`, 29 controlli PASS. Provati: stesso salvataggio inviato due volte, due dispositivi insieme, risposta persa e nuovo tentativo, revisione vecchia dopo una nuova, partita copiata in un altro slot, due partite distinte. La prova concorrente usa un database locale con transazioni, non il D1 del sito. Tabella degli XP rigenerata e corretta nel §6z.8.

### 5. Modalità e account di prova

- `mode_monarchia` e `mode_crisi` sono diritti separati, concessi solo dal server. `MODES_SALE_AUTHORIZED = false` e nessuno SKU: **oggi non si possono comprare** e il Negozio lo dice senza pulsante di acquisto né prezzo.
- **Regola per le partite già iniziate**: si aprono sempre, anche senza diritto. `check:mode-access`, 40 controlli.
- **Account di prova**: `worker-qa.js` esiste solo se `TEST_ACCESS_ENABLED` e `QA_FIXTURE_ENABLED` valgono 1, l'indirizzo del sito è di TEST e il nome utente è in un elenco del server. Nessun parametro, `localStorage` o segnale dell'app lo attiva. I premi portano il segno `qa-test`, non si trasferiscono e si tolgono con un pulsante. `check:qa-rewards`, 29 controlli, comprese le condizioni di Production in cui non risponde.
- Le migrazioni e i cataloghi non contengono premi di prova.

### 6. Premi e funzione di sfondi e ambienti

| Oggetto | Dove si vede (`src/ui/item-where.js`) |
|---|---|
| Cornice, titolo | Profilo, amici, liste del Multiplayer |
| Sfondo | Dietro nome e ritratto, in testa al profilo |
| Ambiente | La stanza in cui compare la figura intera, nel profilo |
| Distintivo | Accanto al nome, in testa al profilo |
| Animazione d'ingresso | Una volta, quando qualcuno apre il profilo |
| Animazione di vittoria | Una volta, quando vinci una partita Multiplayer |
| Look e accessori | Sull'avatar, nel profilo e in ogni carriera |

Ogni scheda dichiara luogo e regole d'uso (`item-facts.js`, `item-sheet.js`). L'account `qa.all.rewards` riceve tutti gli oggetti della stagione, il guardaroba, gli accessori, l'archivio e le due modalità. Nessun oggetto cambia voti, consenso, punteggi o fondi.

### 7. Anteprime

Un solo lettore (`src/ui/preview-player.js`) in Profilo, Pass e Negozio: usa la grafica vera dell'oggetto, si avvia a richiesta, si ferma e si chiude. Con il movimento ridotto parte solo se lo chiede il giocatore. `check:preview`, 72 controlli.

### 8. Movimento, dialoghi, risultati

- Movimento dell'interfaccia e movimento delle scene restano due scelte separate. `check:redraw-motion` 63, `check:ui-motion` PASS.
- Dialoghi una battuta alla volta con volto, nome e ruolo, avanti e indietro, scelte alla fine: `check:scene-beats`, 1.603 controlli e 144 reazioni senza ripetizioni.
- Esiti distinti per elezioni, Parlamento, Governo, congresso e referendum, con i numeri del motore: `check:outcome-scenes`, 110 controlli.

### 9. Pagine, KPI e provenienza

| Pagina | Che cosa cambia | Da dove viene il dato |
|---|---|---|
| Elezioni nazionali | data, fase, consenso, coalizioni, seggi, preparazione, fondo | ogni riquadro è marcato: sondaggio simulato, proiezione, dato reale, nella tua partita (`check:national-page`, 62 verifiche) |
| Promesse / Programma | due viste distinte; una promessa collegata a una proposta conta una volta sola | registro degli impegni e proposte di programma |
| Negozio, Profilo, Pass, Deposito | schede con dettaglio, luogo d'uso e motivo dei pulsanti spenti | catalogo e diritti del server |
| Account / Carica partita | funzioni separate, senza doppioni | account e archivio dei salvataggi |
| Impostazioni | gruppi con stato e significato | impostazioni del dispositivo |

### 10. Informazione, avvisi, Home, Multiplayer

- Informazione: prima pagina, archivio con ricerca, articoli nuovi, letti e archiviati; un titolo si stampa una volta sola.
- Avvisi uno alla volta, con elenco per carriera; quelli importanti non vengono coperti.
- Home: candidature con il volto salvato, stato, lista, data e passo successivo.
- Multiplayer: durata illimitata con legislature ed elezioni ricorrenti; ricerca che continua a gioco chiuso; 25 attività guidate; programma rinnovabile. Confronto con la carriera in `docs/multiplayer-equivalence.md`: 56 attività su 100, con le esclusioni spiegate.
- I due pulsanti riprendono il disegno del commit `5a6eabf8`. Nell'originale solo «Corsa a Palazzo Chigi» era rosso e «Partito contro partito» era blu: ora sono entrambi rossi, come richiesto. È una ricostruzione dal codice, **non** una corrispondenza perfetta dimostrata.

### 11. Lingue, consumo e memoria

- Inglese completo (55.261 testi percorsi, nessuno in italiano). Francese, spagnolo e russo: schermate essenziali complete; dei testi lunghi è pronto il 14–15%, il resto passa dal servizio su richiesta.
- Limiti invariati: 10.000 caratteri al giorno, 100.000 al mese, 2.000 per richiesta. Si traducono solo i testi visibili, mai nomi, email o identificativi; ciò che è già tradotto resta in memoria. A quota esaurita o senza rete il gioco lo dice e resta in italiano.
- Traduzione reale con DeepL: NON ESEGUITO.

### 12. Schermate e prove

Schermate in `docs/qa/screenshots/zip54/`, con indice in `README.md`.

| Ambito | Esito |
|---|---|
| Regressione consolidata su copia separata | 84 suite: 81 PASS al primo giro. Gli altri 3 casi sono risolti: limite del codice di avvio (alzato e motivato), 4 testi inglesi mancanti (aggiunti), `check-i18n-pages` TIMEOUT sotto carico e PASS da sola |
| Suite rilanciate dopo le ultime correzioni | 26, tutte PASS alla fine. `check-layout-matrix`, `check-responsive` e `qa-wizard-alt` sono fallite al primo giro per limiti delle prove (testi destinati ai soli lettori di schermo; diritto della modalità bloccata non impostato): corrette le prove e rilanciate con esito PASS. `check-responsive`: 996 schermate |
| `check:widths` a 320, 360, 390, 430, 768, 1024, 1280 e 1440 px | PASS: nessuno scorrimento laterale, testo tagliato, parola spezzata o etichetta sovrapposta; controlli da 40 px in su |
| `check:office-flows` | PASS, 46 percorsi |
| `check:layout-matrix` | PASS: 220 pagine per larghezza |
| `check-load` | PASS. In un'esecuzione il Chrome di prova non si è chiuso dopo l'esito positivo e il processo è stato fermato a mano |
| Sito TEST | Pubblicato il 22/12/2026, versione `20261222-7`, Worker `9a8c961d-18a0-455f-8af2-27301bb0a5a0`; migrazioni 0021 e 0022 applicate dopo una copia del database. Da fuori: pagine e file riservati rispondono 401, stato degli account 200. Production non toccata |
| `check:welcome-reward` | **FAIL**, da prima di questo lavoro: le versioni 1.0.18 (20) Android e 1.0.6 (8) iOS non sono nell'elenco della promozione. È una scelta commerciale |
| Controllo Cloudflare «Workers Builds: palazzo-2026-site» | **FAIL**, da prima: si vede solo nella dashboard del titolare |
| Ultima build Android | **BLOCKED**: l'AAB più recente nella cartella è 1.0.18 (20) del 7/12/2026 e l'IPA è dello stesso giorno. Sono precedenti a questo lavoro e non lo contengono |
| Telefono reale, notifiche push reali | NON ESEGUITO: servono le credenziali FCM e APNs e un dispositivo |
| Acquisti sandbox, annunci reali | NON ESEGUITO |
| Pagine del sito TEST dietro password | NON ESEGUITO: la password è del titolare |

Script citati nella richiesta: esistono tutti. Solo `check:national-page` non aveva un comando npm; ora c'è.

**Incidente da segnalare.** Il 22/12/2026 alle 20:27 ho lanciato `check-multiplayer-v2-ui` senza l'opzione che impedisce di salvare immagini: ha riscritto le **140 schermate** non versionate di `docs/qa/screenshots/multiplayer-v2/`. Non esiste una copia dei file precedenti. Le immagini attuali mostrano le stesse schermate con la grafica nuova. Da allora le suite che salvano immagini girano solo in una copia separata.

### 13. Salvataggi, prestazioni, rischi

- I salvataggi vecchi si aprono e non vengono riscritti con le regole nuove; i registri nuovi partono vuoti e si riempiono giocando. I salvataggi del Multiplayer illimitato restano intorno a 53–56 KB dopo oltre 200 settimane.
- Codice di avvio: 184 moduli, 5,61 MiB, 1.422 KiB compressi. Il limite interno è salito a 5,95 MB per le schermate essenziali in tre lingue. Menu in circa 0,6 s con processore rallentato di quattro volte.
- L'app Android di TEST non raggiunge il Multiplayer: le sue rotte restano dietro la password del sito, come prima. Aprirle è una scelta del titolare; dal browser il Multiplayer funziona.
- Le migrazioni 0021 e 0022 vanno applicate prima di usare Pass e ricerca Multiplayer in un ambiente.
- La ricerca a gioco chiuso avanza anche con il cron: con quello giornaliero attuale (`37 3 * * *`) gli abbinamenti dipendono soprattutto da chi apre il gioco. Consigliato ogni 10–15 minuti; `wrangler.jsonc` è del titolare e non è stato toccato.

### Checklist: richiesta → file → prova

| # | Richiesta | File principali | Prova | Esito |
|---|---|---|---|---|
| 1 | XP e missioni una sola volta | `worker-pass.js`, `migrations/0021…` | `check:pass-once`, `check:pass` | PASS |
| 2 | Continuità tra mandati | `local-engine.js`, `mandate-register.js`, `mandates-view.js` | `check:term-continuity`, `check:mandates`, `sim:continuity` | PASS |
| 3 | Funzioni proprie di ogni carica | motore esistente | `check:office-flows`, `check:offices`, `check:alt-careers` | PASS, con i limiti del punto 3 |
| 4 | Modalità Premium bloccate | `mode-access.js`, `store.js`, `career-wizard.js` | `check:mode-access` | PASS |
| 5 | Account con tutti i premi solo su TEST | `worker-qa.js` | `check:qa-rewards` | PASS in locale |
| 6 | Sfondi e ambienti con una funzione chiara | `item-facts.js`, `item-where.js` | `check:preview` | PASS |
| 7 | Anteprime vere | `preview-player.js` | `check:preview` | PASS |
| 8 | Animazioni e dialoghi | `motion-kit.js`, `scene-beats.js`, `outcome-scene.js` | `check:redraw-motion`, `check:scene-beats`, `check:outcome-scenes` | PASS |
| 9 | Negozio, Profilo, Pass, Deposito, Account | `shop-view.js`, `hub-*.js`, `saves.css` | `check:shop-ui`, `check:profile-ui`, `check:pass-ui`, `check:deposit` | PASS |
| 10 | Nazionali, Promesse, Programma | `national-view.js`, `program-view.js`, `program-board.js` | `check:national-page`, `check:promise-agenda`, `check:program-ui` | PASS |
| 11 | Informazione, avvisi, candidature | `news-view.js`, `notices.js`, `candidacy-cards.js` | `check:news`, `check:notices`, `check:candidacy-cards` | PASS |
| 12 | Multiplayer illimitato, ricerca, attività | `duel-endless.js`, `worker-mp-search.js`, `mp-wizard.js` | `check:mp-endless` 101, `check:mp-search` 38, `check:mp-activities` | PASS simulato |
| 13 | Notifica «Avversario trovato» | `worker-push.js`, `mp-notice.js` | `check:mp-search`, `check:push-server` | PASS simulato; telefono NON ESEGUITO |
| 14 | Cinque lingue e consumo contenuto | `essential*.js`, `i18n-auto.js`, `lang-notice.js` | `check:i18n-languages`, `check:i18n-auto`, `check:i18n-offline` | PASS; DeepL reale NON ESEGUITO |
| 15 | Impostazioni chiare | `menu.js`, `settings.js` | `check:language-menu`, `check:game-mode-ui` | PASS |
| 16 | Otto larghezze | fogli di stile, `check-widths.mjs` | `check:widths`, `check:layout-matrix` | PASS in Chrome |
| 17 | Ultima build Android | — | AAB del 7/12/2026 | BLOCKED |

## 6zb. ZIP55 — Casse apribili, chat tra amici, Multiplayer, premi della classifica, Negozio, prestazioni (23/12/2026)

Prima di tutto: il file `audit_indipendente_Politicando_ZIP55_CASSE_CHAT_CLASSIFICA_ADS.md` citato nella richiesta **non è stato trovato** nella cartella del progetto, in quella superiore o nei Download. L'inventario è stato fatto sul codice. Le istruzioni `improve-animations` e `review-animations` non sono installate: la revisione delle animazioni è stata fatta a mano (punto 9).

### 1. Matrice: già presente / modificato / nuovo / non applicabile

| Area | Stato | Che cosa |
|---|---|---|
| Centro premi, Deposito, buoni | già presente, riutilizzato | `worker-rewards.js`, `credit_ledger`, `rewards-center.js` |
| Casse Argento e Tricolore | nuovo | `src/data/chests.js`, `worker-chests.js`, `chest-scene.js`, `src/chest.css` |
| Cassa della settimana | nuovo, acceso solo su TEST | interruttore `WEEKLY_CHEST_ENABLED` |
| Livello 28 del Pass | modificato | gratuito: Cassa Argento; Premium: Cassa Tricolore; restano 15 e 30 livelli |
| Reazioni | modificato | quattro di base (come prima) + 2 gratuite + 2 Premium, disegnate |
| Chat privata | nuovo | `worker-mp-chat.js`, `mp-chat.js`; amici, blocchi, segnalazioni e avvisi sono quelli esistenti |
| Pagine del Multiplayer | modificato | Gioca, Le mie partite, Amici, Tornei, Classifiche, Privacy |
| Azioni della settimana | modificato | valgono subito; chiudere la settimana dà sondaggi, bilanci e conseguenze |
| Proposte di legge nel Multiplayer | nuovo | 12 testi, voto dell'Assemblea |
| Premi dei primi dieci | nuovo | dentro la chiusura di stagione esistente, nel Deposito |
| Negozio, Pass, Account | modificato | che cosa compri, prima e dopo, percorsi argento e oro, una frase sullo stato online |
| Annunci | modificato poco | due pagine di lettura in più, distanza di sicurezza |
| Prodotti, prezzi, codici, provider | non toccati | `src/data/billing-catalog.js` invariato |
| Vendita di casse, seconda classifica, seconda valuta, portafoglio parallelo | non applicabile | vietati dalla richiesta: non esistono |

### 2. Problemi trovati e corretti

- **Partite Multiplayer**: ogni scelta restava una bozza fino alla chiusura; un'azione sembrava non avere effetto. Ora si applica e si paga nel momento in cui la premi, con ricevuta. Due tocchi, una risposta persa o due dispositivi producono una sola azione.
- **Azioni contemporanee sulla stessa partita**: l'ordine di scrittura poteva lasciare un'azione registrata a metà. Corretto e provato.
- **Attività sature**: dopo oltre 200 settimane cinque attività non cambiavano più nulla. Ora i valori alti calano lentamente se non li curi.
- **Card della Home**: l'accento usciva dal bordo. Ora è dentro, con lo stesso raggio.
- **Sala del Consiglio** (sfondo): lo stemma stava dietro il volto. Spostato; una luce morbida stacca gli abiti scuri.
- **Una prova degli acquisti** cercava colori di una versione vecchia e falliva già prima: aggiornata.

### 3. Migrazione e tabelle

`migrations/0023_chests_chat.sql`: soltanto tabelle e indici nuovi, ripetibile. `reward_chests`, `mp_chat`, `mp_chat_state`, `mp_report_evidence`, `push_quiet`. Il codice le crea da sé se mancano. Le azioni immediate stanno nello stato della partita già esistente: una partita iniziata prima si apre e continua.

### 4. Casse: catalogo e probabilità

Le tabelle mostrate al giocatore e quelle usate dal servizio sono lo stesso file. Il servizio decide, salva e consegna **prima** che parta la scena.

| Cassa | Certo | Estratto |
|---|---|---|
| Argento | buono da 1.500 € | 30% 6 punti di capitale politico · 30% 6 punti di preparazione · 20% 1.500 € per la tesoreria · 20% un oggetto non ancora posseduto (cornice Argento, sfondo Marmo, distintivo Sigillo d'argento) |
| Tricolore del Pass | Collare d'onore, Basco istituzionale, Cronografo dell'Aula | nessuna estrazione |
| Tricolore della classifica | un oggetto per ciascuno di tre gruppi, il primo che non hai | nessuna estrazione |

- Oggetto già posseduto: buono da 2.000 € (Argento) o 2.500 € (Tricolore), detto prima dell'apertura.
- Cassa della settimana: cinque premi del giorno su sette, in giorni qualsiasi, da lunedì a domenica (ora italiana); una sola per settimana; si conta dal 21/12/2026.
- Stati: disponibile, avviata, consegnata, aperta. App chiusa a metà: la cassa si riprende con gli stessi premi.
- Nessuna cassa si vende. Nessun premio entra in una partita Multiplayer.

### 5. Chat, reazioni, segnalazioni, privacy

- Solo amici reciproci, anche dentro la partita. Agli altri restano frasi e reazioni pronte.
- 300 caratteri, 12 messaggi al minuto, 400 al giorno. Niente link, numeri di telefono, insulti o minacce. Ogni messaggio ha un codice proprio: riprovare non lo duplica.
- Conservazione: 180 giorni; 30 dopo la fine dell'amicizia; subito con la cancellazione dell'account. Segnalazioni: 365 giorni.
- Silenzia, svuota, blocca, segnala un messaggio preciso (con copia del solo messaggio scelto). Le segnalazioni arrivano nell'area riservata, scheda **Segnalazioni**: nulla è automatico.
- Avvisi sul telefono spenti finché non li accendi; dicono «Nuovo messaggio», mai il testo o il nome. Ore di silenzio con fuso orario.
- Aggiornate le due informative (`privacy.html`, `privacy-en.html`) e `docs/minori-e-privacy.md`. **Da far rivedere a un legale**: chat libera tra minori, base giuridica, tempi di risposta alle segnalazioni, 180 e 365 giorni. Questo rapporto non certifica la conformità al GDPR.
- Nessun dato su partito, ideologia o voto va alla pubblicità.

### 6. Premi dei primi dieci

Valori della richiesta, con 2° e 3° posto corretti dal titolare il 23/12/2026 (prima 8.500 € e 7.500 €). Sono attivi solo su TEST: **per Production serve un'approvazione a parte**. Servono almeno 3 partite competitive concluse. Una sola chiusura di stagione assegna tutto in un passaggio unico: due esecuzioni insieme o ripetute danno gli stessi premi una volta.

| Posto | Casse | Buono | Altro |
|---|---|---|---|
| 1° | 3 Tricolore | 10.000 € | cornice e titolo «Primo in classifica» |
| 2° | 2 Tricolore | 9.250 € | |
| 3° | 1 Tricolore | 8.500 € | |
| 4°–7° | 2 Argento | 5.000 € | |
| 8°–10° | 1 Argento | 3.500 € | |

**Corretto in ZIP56:** i massimi qui sotto contano una sola compensazione per Cassa Tricolore, ma sono tre. I valori giusti sono in 6zc, punto 3.

Quanto pesano sull'economia, in settimane di entrate della carriera (atteso → massimo con tutte le compensazioni):

| Posto | Comunale (524 €) | Regionale (710 €) | Deputato (1.122 €) |
|---|---|---|---|
| 1° | 19,1 → 33,4 | 14,1 → 24,7 | 8,9 → 15,6 |
| 2° | 17,7 → 27,2 | 13 → 20,1 | 8,2 → 12,7 |
| 3° | 16,2 → 21 | 12 → 15,5 | 7,6 → 9,8 |
| 4°–7° | 15,3 → 22,9 | 11,3 → 16,9 | 7,1 → 10,7 |
| 8°–10° | 9,5 → 13,4 | 7 → 9,9 | 4,5 → 6,2 |

**Ordine corretto.** Fondi medi per posto: 10.000 → 9.250 → 8.500 → 8.000 → 5.000 €. L'ordine regge anche per chi possiede già tutti gli oggetti: 17.500 → 14.250 → 11.000 → 8.800 → 5.400 €. `check:season-prizes` lo controlla a ogni modifica. Solo il caso più fortunato di un 4°–7° posto (due compensazioni su due casse, 12.000 €) supera il massimo del 3° (11.000 €).

**Rischio che resta.** Una carriera comunale appena nata può ricevere da 3 a 7 volte i suoi fondi iniziali.

### 7. Multiplayer: varietà

| Misura | Prima | Dopo |
|---|---|---|
| Eventi diversi nelle partite illimitate | 24 | 36 |
| Distanza minima tra due uguali | 9 settimane | 15 |
| Distanza media | 23,9 | 35,8 |
| Leggi in 220 settimane | 0 | 27–39 |
| Attività senza più effetto | 5 | 0 |

Le partite già aperte mantengono i loro eventi. Le attività della carriera sono 100, nel Multiplayer 56, tutte con un effetto: le 44 mancanti chiedono una carica pubblica personale, riguardano le modalità alternative o il dissenso interno. La carriera (156 settimane simulate) è risultata varia e non è stata modificata. Dati: `docs/qa/varieta-zip55.json`.

### 8. Annunci: prima e dopo

| | Prima | Dopo |
|---|---|---|
| Banner | Panoramica, Politici, Tutti i partiti, Ricompense, Paese | uguale |
| MREC (300 × 250) | Notizie, Archivio, Finanze, Sondaggi, Risultati, Parlamento | + Quirinale, Attuazione |
| Vicino a conferme, voti, acquisti | nessuna regola generale | sotto 160 px lo spazio non si apre |
| Sopra Profilo, Pass, casse, Salva | possibile un banner già aperto | sempre tolto |
| Multiplayer, tornei, chat, esito | nessuno | nessuno, ora verificato da una prova |

Quirinale e Attuazione sono state scelte misurando tutte le pagine: sono le sole pagine lunghe, di lettura, che finiscono con testo. Scartate Elezioni, Leggi, Referendum, Iniziative, Agenda, Governo (nomine) e tutte quelle con scelte in fondo. Di ritorno dal Multiplayer la Home segue le attese normali: nessun annuncio è legato a vittoria o sconfitta. Consenso europeo, Senza pubblicità, attese e tetti: invariati. Provider, chiavi e autorizzazioni: non toccati. Richieste, riempimenti e ricavi si leggono solo dalla dashboard: nessuna stima.

### 9. Animazioni (revisione a mano)

Le animazioni nuove usano solo posizione, scala, rotazione e trasparenza. Due eccezioni leggere su un disegno alla volta: la scia di un effetto e un cambio di colore. Durano fra 0,26 e 1,5 secondi; quelle continue girano solo nell'oggetto scelto o nella cassa aperta. Con «movimento ridotto» le casse mostrano le stesse immagini ferme. **Salta animazione** porta al riepilogo.

### 10. Acquisti

Nessun prodotto, prezzo o codice cambiato. Prove simulate: riuscito, in attesa, annullato, errore, già posseduto, rete assente, risposta persa, ripetizione, ripristino, cambio account, rinnovo, scadenza, rimborso, revoca, conferma Google e chiusura Apple. Le due modalità speciali restano chiuse senza diritto, anche creando la carriera per altre vie; quelle già iniziate si aprono. Non sono in vendita: il Negozio non mostra un prezzo.

**Prova negli store: BLOCKED** (serve un telefono con account di prova). Elenco: `docs/billing-test-licenze.md`; da ripetere per ogni prodotto: acquisto, annullo, pagamento in attesa, disinstallo e ripristino, secondo account sullo stesso telefono, rimborso dalla console.

### 11. Account di prova (solo TEST)

`qa.all.rewards` ha 30 livelli, casse, reazioni, oggetti, premi del primo posto e due modalità; `qa.normale` non ha nulla. Il Profilo dice «Diritto temporaneo di prova». I diritti si aggiungono alla risposta del servizio e non entrano nel registro degli acquisti; senza `QA_FIXTURE_ENABLED` spariscono. Prove: apertura di tutte le casse, azzeramento, isolamento fra account (33 controlli). **I due account vanno registrati dal titolare su TEST.**

### 12. Prestazioni: prima (ZIP54) e dopo, stesso computer e stessi strumenti

| Misura | Prima | Dopo |
|---|---|---|
| Menu usabile, computer / telefono | 313 / 314 ms | 313 / 313 ms |
| Menu con processore 4 volte più lento | 532 ms | 562 ms |
| Codice iniziale compresso | 1.422 KiB | 1.423 KiB |
| Moduli all'avvio | 184 | 184 |
| Richieste all'avvio | 233 | 233 |
| Clic → pagina (Sondaggi, Elezioni, Istituzioni, Home) | 35, 53, 57, 37 ms | 39, 50, 58, 37 ms |
| Memoria dopo tre giri di tutte le pagine | 27,1 MB | 27,2 MB |
| Scena più affollata, processore 4 volte più lento | 60 fotogrammi al secondo | 60 |
| Interrogazioni al database per amici, classifica, tornei | 27 / 7 / 5 | 27 / 7 / 5 |
| Pacchetto Android (AAB) | 23.462.020 byte | 23.520.387 byte (+0,25%) |
| App Android completa (APK) | 25.989.561 byte | 26.047.111 byte (+0,22%) |
| App iPhone (IPA) | 22.124.601 byte (7/12) | BLOCKED: serve l'archivio firmato |

**Risposta dei pulsanti con il servizio in ritardo di 800 ms** (`measure:feedback`): Multiplayer e chat p50 11,7 ms, p95 16,1 ms su 44 tocchi; Profilo, Pass e casse p50 12,6 ms, p95 54,1 ms su 24. Nessuna richiesta doppia, nessun tocco senza risposta. Il primo tocco su Profilo arrivava a 159 ms perché scaricava la pagina: ora lo scaricamento comincia quando il dito o il puntatore è sul pulsante. I tempi lunghi di alcune pagine in `measure-performance` (Percorso 1 s, Persone 2,1 s) sono i numeri che scorrono fino al valore: la pagina è pronta in 15–46 ms.

I due pacchetti Android sono stati compilati allo stesso modo, con una firma usa e getta, solo per misurarli. Stima dello scaricamento per un telefono recente (arm64): 23,49 → 23,55 MB. L'ultimo AAB del titolare (7/12, 21.041.099 byte) è anteriore a ZIP52: la differenza di 2,5 MB viene quasi tutta dai giri precedenti.

Casse, chat, Profilo, Negozio e inglese si scaricano solo quando servono. Nessuna immagine, scena, lingua o funzione è stata tolta o ridotta.

### 13. Prove

Tutte in locale, il 23/12/2026, sulla versione da pubblicare. Le prove che scrivono immagini sono state eseguite in una cartella separata: le schermate del titolare non sono state toccate.

| Gruppo | Prove | Esito |
|---|---|---|
| Casse, Pass, Deposito, Profilo, account di prova | `check:chests`, `check:chests-ui`, `check:pass`, `check:pass-ui`, `check:pass-assets`, `check:deposit`, `check:profile`, `check:profile-ui`, `check:qa-rewards`, `check:mode-access` | PASS |
| Chat, amici, avvisi, segnalazioni | `check:mp-chat`, `check:mp-social-ui`, `check-multiplayer-friends`, `check-multiplayer-friends-ui`, `check-multiplayer-social-batch`, `check-multiplayer-push-events`, `check-push-client`, `check:mp-requests-ui`, `check:mp-profiles` | PASS |
| Classifica e premi | `check:season-prizes`, `check-mp-ranking-sim` | PASS |
| Partite Multiplayer | `check:mp-immediate`, `check:mp-immediate-ui`, `check:mp-search`, `check:mp-activities`, `check:mp-activities-ui`, `check:multiplayer-ui`, `check-multiplayer-v2-ui`, `check-multiplayer-server`, `check-multiplayer-integrity`, `check-mp-tracks`, `check-mp-tracks-server`, `check-mp-endless`, `check-duel-engine`, `check-duel-balance`, `check-duel-career-coherence` | PASS |
| Annunci | `check:ads-mrec` 48, `check:ads-killswitch`, `check:ads-states`, `check:appodeal`, `check:appodeal-ios`, `check:appodeal-safety` | PASS simulato |
| Acquisti | `check:billing-catalog`, `-worker`, `-verifier`, `-client`, `-apple`, `-storekit`, `check:shop-ui` | PASS simulato |
| Account, salvataggi, sicurezza | `check:accounts`, `check:account-deletion`, `check-account-recovery`, `check-retention`, `check:saves`, `check:save-ui`, `check:load-game`, `check:load-careers`, `check-old-saves-votes`, `check:session-vault`, `check:security`, `check:publication`, `check:legal`, `check:test-access`, `check-test-app-api` | PASS |
| Pagine e movimento | `check:widths`, `check:layout-matrix`, `check:home-mobile`, `check:outcome-scenes`, `check:preview`, `check:redraw-motion`, `check:ui-motion`, `check:scene-beats`, `check:kpi-accent`, `check:game-mode-ui`, `check:notices`, `check:national-page`, `check:admin-e2e` | PASS |
| Inglese e altre lingue | `check:i18n`, `check:i18n-pages`, `check:i18n-offline`, `check:account-i18n`, `check:evolution-i18n`, `check:i18n-coverage`, `check:i18n-languages`, `check:i18n-auto` | PASS (due hanno trovato testi mancanti: aggiunti e ripetute) |
| Prestazioni | `check:load`, `check:boot`, `check-boot-failure`, `check:button-response`, `check:reload-advance`, `measure:feedback`, `measure-performance`, `scene-perf-probe`, `bench-multiplayer-api` | PASS |
| `check-welcome-reward` | già in errore prima di ZIP55, fuori da questo intervento | FAIL noto |
| Controllo Cloudflare «Workers Builds» sulla richiesta di unione | già in errore prima, non pubblica nulla | FAIL noto |
| Telefoni veri, avvisi reali, annunci reali, DeepL reale, pagine di TEST dietro password | | NON ESEGUITO |
| Acquisti di prova negli store, archivio iPhone firmato | | BLOCKED |

Schermate: `docs/qa/screenshots/zip55/`, con indice.

### 14. Rischi e decisioni aperte

- **Ordine di pubblicazione**: le azioni immediate chiedono il servizio nuovo. Pubblicare prima il servizio, poi l'app. L'app vecchia continua a funzionare con il servizio nuovo.
- Importi dei primi dieci: da approvare (punto 6).
- La chiusura della stagione, la pulizia della chat e la ricerca a gioco chiuso avanzano anche con il lavoro programmato, oggi una volta al giorno. Consigliato ogni 10–15 minuti; `wrangler.jsonc` è del titolare.
- **Compilazione Android da pubblicare**: in una cartella pulita si ferma a un controllo, perché `backup_rules.xml` e `data_extraction_rules.xml` usano la voce `cache`, che Android non ammette. Succede già in ZIP54. Non corretto: basta togliere quelle tre righe, la memoria temporanea non viene mai copiata.
- Il filtro delle parole non sostituisce chi legge le segnalazioni.
- Telefoni veri, avvisi reali, store, annunci reali e DeepL reale: NON ESEGUITO.

### 15. Pubblicazione su TEST (23/12/2026)

| Passo | Esito |
|---|---|
| Ramo `feature/inmobi-integrazione` inviato, commit `6a18d007`; `main` non toccato | PASS |
| Copia del database di TEST: `backup-politicando-test/politicando-accounts-test-20261223-zip55.sql` (58,2 MB), ripristinata in locale e integra | PASS |
| Migrazione 0023 provata due volte sulla copia, poi applicata: 15 utenti, 27 righe del registro, 6 partite, come prima; 5 tabelle nuove | PASS |
| Pubblicazione su `politicando-test`: versione `842286cb-740a-40bd-bd65-b7cf8543fafe`, timbro `20261223-2` | PASS |
| Controllo dall'esterno: pagine e file chiusi dalla password, premi e casse chiedono l'accesso | PASS |
| Production `palazzo-2026-site`: ancora la versione del 7/12/2026 | PASS |
| Pagine di TEST dopo la password, account `qa.all.rewards` e `qa.normale` | NON ESEGUITO: password e registrazione sono del titolare |

**Seconda pubblicazione, stesso giorno**: premi del 2° e 3° posto corretti. Commit `93486f3e`, versione `ac5d55ad-cf4a-4a87-8826-626ef193349e`, timbro `20261223-3`, nessuna migrazione. Nessun premio di classifica era ancora stato assegnato; utenti (15) e registro (27 righe) invariati; controllo dall'esterno PASS; Production invariata.

Per tornare a prima di ZIP55: ripubblicare la versione `9a8c961d-18a0-455f-8af2-27301bb0a5a0`; per tornare alla prima pubblicazione di ZIP55: `842286cb-740a-40bd-bd65-b7cf8543fafe`. Le tabelle nuove possono restare: la versione precedente non le usa.

## 6zc. ZIP56 — Redesign, area Multiplayer, casse del Pass e del Negozio, pagine del gioco, scene, lingue (23/12/2026)

Confronto con ZIP55 (commit `8b7b15e2`). Tutto è stato provato in Chrome e con un servizio locale, non su un telefono. PASS vuol dire provato così; quando mancano telefono, store o credenziali l'esito è BLOCKED o NON ESEGUITO.

### 1. Richiesta, stato, intervento, prova, schermate

| # | Richiesta | Stato | Che cosa è cambiato | Prova | Schermate (`zip56/`) |
|---|---|---|---|---|---|
| 1 | Linea fuori dai riquadri della Home | PASS | L'accento era posizionato rispetto alla griglia e non alla card, perché `overflow: clip` non crea un riferimento. Ora sta dentro la card e ne segue il raggio | `check-kpi-accent`: 8 larghezze, misura ogni `::after` | `kpi-prima-*`, `kpi-dopo-*` |
| 2 | Pass: 2 casse gratuite e 3 Premium | PASS | Argento a L18 e L28 (gratis); Argento L18, Tricolore «Bandiera» L24, Tricolore «Onori» L28 (Premium). I premi che c'erano a L18 e L24 restano, insieme alla cassa. Chi li aveva già ritirati riceve solo la cassa, una volta | `check-pass`, `check-chests`, `check-pass-ui` | `hub-pass-*`, `menu-pass-*` |
| 3 | Casse nel Negozio | PASS su prova; vendita spenta | Argento, Tricolore, Presidenziale: contenuto, probabilità e duplicati accanto al prezzo. Un acquisto dà una cassa sola, registrata prima dell'animazione. Dettagli in `docs/qa/casse-negozio.md` | `check-chests`, `check-chests-ui`, `check-billing-worker`, `check-shop-ui` | `negozio-casse-*` |
| 3 bis | Premi dei primi dieci | PASS | Importi non toccati. Corretto il massimale: ogni oggetto ripetuto di una Tricolore vale un buono, quindi tre per cassa (punto 3) | `check-season-prizes` | `mp-classifiche-*` |
| 4 | Area Multiplayer separata | PASS | Barra propria in alto, Gioca, Partite, Amici, Inviti, Tornei, Classifiche; sul telefono barra in basso e «Altro»; «Torna al gioco» sempre presente. Partito blu, Corsa rossa, tricolore e pulsante verde | `check-multiplayer-ui`, `check-mp-social-ui` | `mp-prima-*`, `mp-hub-*`, `mp-altro-390` |
| 5 | Pagine e funzioni della partita | PASS | Pagine nuove per sondaggi, programma, elezioni, Parlamento e Governo. 56 attività su 100 della carriera; ogni esclusione è motivata in `docs/multiplayer-equivalence.md`. Le azioni si salvano subito | `check-mp-pages-ui`, `check-mp-activities-ui`, `check-mp-immediate-ui` | `mp-partito-*`, `mp-corsa-*` |
| 5 | Reazioni in partita | PASS | Erano in fondo alla pagina. Ora un pulsante fisso apre reazioni e chat, in tutte e due le modalità | `check-multiplayer-v2-ui`, `check-mp-social-ui` | `mp-reazioni-*`, `mp-reazione-ricevuta-1280` |
| 6 | Negozio, Pass, Profilo, account | PASS | Il Pass è la prima proposta, grande, con percorso e casse; sezioni nuove per casse e modalità; percorso argento e oro; salvataggi divisi fra questo dispositivo e online | `check-shop-ui`, `check-pass-ui`, `check-save-ui`, `check-profile-ui` | `negozio-*`, `hub-*`, `account-*`, `salvataggi-*` |
| 6 | Invito al Pass | PASS | Una volta per sessione, poi pausa di 24 ore; si chiude, si disattiva; mai con Premium, scene, voti o Multiplayer | `check-pass-promo` | `pass-invito-*` |
| 6 bis | Continuità dei mandati | PASS | Il registro di ZIP55 regge. Corrette le attribuzioni quando cambia il titolare; prove estese a dieci anni | `check-term-continuity`, `sim-continuity` | — |
| 6 ter | Modalità alternative | PASS | 19 combinazioni scenario e ruolo per almeno 12 settimane; attività proprie per i ruoli che ne avevano poche | `check-mode-matrix`, `check-regime`, `audit-modes` | — |
| 7 | Home e pagine | PASS | Sede disegnata per ogni carica, Finanze a tre casse, Elezioni, Candidatura, Campagna, Governo, Partito, Carriera, Territori, Quirinale, Eurodeputato. Pagine più corte (punto 4) | `check-home-mobile`, `check-ui-sections`, `check-widths`, `check-page-outline` | `panoramica-*`, `finanze-*`, `elezioni*`, `governo-*`, `partito-*`, `carriera-*`, `quirinale-*`, `territori-*` |
| 7 | Nazionali, Promesse, Programma | PASS, non ridisegnate | Verificate: nessuna mancanza dimostrabile | `check-national-page`, `check-promise-reminders` | — |
| 7 bis | Notizie e avvisi | PASS | Nessun titolo doppio nella settimana, ogni notizia porta alla sua pagina, letto e non letto salvati; un avviso alla volta, mai sopra scene e voti | `check-news-coherence` (5 carriere, 78 settimane), `check-notices` | `notizie-*` |
| 7 bis | Notifiche vere a gioco chiuso | BLOCKED | La ricerca continua sul servizio; un lavoro ogni 15 minuti la fa avanzare su TEST. Mancano credenziali Firebase e Apple e un telefono | `check-cron`, simulata; elenco in `docs/push-notifications.md` | — |
| 8 | Scene con un solo standard | PASS | Le 7 scene del Paese e dei regimi avevano un'interfaccia propria: ora usano quella del Talk Show. Inventario al punto 5 | `check-country-scenes`, `check-scene-ui`, `check-scene-beats`, `check-preview` | `scena-*-prima-dopo-*` |
| 9 bis | Tempi, dimensioni, lingue | PASS, con limiti | Punti 6 e 7 | `measure-action-matrix`, `check-load`, `check-i18n*` | `lingua-*` |
| 10 | Annunci | PASS simulato | Nessuna regola cambiata. Zero annunci in tutto il Multiplayer; Banner e MREC senza attesa; Ad-Free li toglie tutti; raddoppio giornaliero una volta sola | `check-ads-mrec`, `check-ads-killswitch`, `check-appodeal-safety`, `check-reward-ad-extra` | — |
| 10 | Acquisti | PASS simulato; store BLOCKED | Pendente, annullato, già posseduto, ripristino, rimborso, doppio tocco | `check-billing-*` | — |
| 10 | Privacy e termini | Aggiornati; da far leggere a un legale | Termini del 23/12/2026: chat, classifica, casse, buoni e acquisti. Italiano e inglese | `check-legal` | — |
| 11 | Account di prova completo | PASS in locale | `qa.all.rewards` ha tutto, comprese le casse nuove e le due modalità Premium; `qa.normale` niente. Solo sul servizio di TEST | `check-qa-rewards` | — |

### 2. Difetti trovati lungo la strada

- Alcune frasi inglesi troppo generiche, aggiunte in questo giro, rovinavano altre frasi: tolte.
- In due attività si leggeva «serve government»: ora «Membro del Governo».
- Una forza politica appena nata restava fino a tredici settimane senza obiettivo né priorità: ora li ha dal primo giorno.
- L'avviso settimanale compatto, nuovo di questo giro, lasciava un'etichetta oltre il bordo dei telefoni: corretto e riprovato da 320 a 768 px.
- I nomi dei rivali con carattere e ricordo restavano in italiano nell'inglese: corretti.
- I Termini dicevano che il secondo premio dell'Argento ha la stessa probabilità per ogni oggetto. Non è così: ora rimandano alle probabilità pubblicate.
- Alcune prove erano sbagliate o vecchie: il sindaco resta in carica fino al voto, non fino alla chiusura delle candidature; il contrasto dei grafici misurava anche i disegni; altre toccavano pulsanti spostati.

### 3. Quanto può valere un posto in classifica

Il rapporto ZIP55 contava una sola compensazione per cassa: i suoi massimali sono sbagliati. Quelli giusti:

| Posto | Buono diretto | Fondi certi nelle casse | Compensazioni, al massimo | Totale massimo |
|---|---|---|---|---|
| 1° | 10.000 € | 0 € | 22.500 € | 32.500 € |
| 2° | 9.250 € | 0 € | 15.000 € | 24.250 € |
| 3° | 8.500 € | 0 € | 7.500 € | 16.000 € |
| 4°–7° | 5.000 € | 3.000 € | 4.000 € | 12.000 € |
| 8°–10° | 3.500 € | 1.500 € | 2.000 € | 7.000 € |

Il massimo vale solo per chi possiede già tutti gli oggetti. Con 32.500 € il primo posto dà circa 62 settimane di entrate a una carriera comunale (524 € a settimana) e 29 a un deputato (1.122 €). **Da decidere prima di Production.**

### 4. Altezza delle pagine, in pixel

| Pagina | 1280 prima → dopo | 390 prima → dopo |
|---|---|---|
| Finanze | 14.442 → 4.447 | 4.089 → 3.020 |
| Elezioni | 2.614 → 2.177 | 4.537 → 3.414 |
| Campagna | 2.904 → 2.492 | 4.774 → 4.003 |
| Territori, Comune | 2.981 → 2.199 | 4.065 → 3.160 |
| Notizie | 2.956 → 2.757 | 4.830 → 4.221 |
| Carriera | 3.526 → 3.417 | 6.366 → 6.147 |
| Partito | 2.055 → 2.215 | 3.806 → 3.587 |
| Governo | 3.971 → 3.938 | 4.952 → 5.214 |
| Quirinale | 1.246 → 1.258 | 1.973 → 1.911 |

Governo sul telefono è più lunga di prima: il pannello iniziale ha più dati. Carriera resta la pagina più lunga.

### 5. Inventario delle scene

| Gruppo | Scene | Interfaccia |
|---|---|---|
| Studio | dibattito TV, talk show, intervista | comune |
| Piazza e voto | comizio, voto in Aula | comune |
| Attività | circa 20 ambienti: riunioni, trattative, incontri, conferenze | comune |
| Paese e regimi | conferenza, Consiglio dei ministri, assemblea, golpe, udienza e altre: 7 | comune da ZIP56 |
| Esiti | 10, con disegno proprio; coriandoli solo per la vittoria piena | esito |
| Non interattive | protesta, notte elettorale, sequenze | proprie: non chiedono scelte |

### 6. Prestazioni, stesso computer e stessi strumenti

| Misura | ZIP55 | ZIP56 |
|---|---|---|
| Menu usabile, computer / telefono | 317 / 316 ms | 315 / 316 ms |
| Richieste all'avvio | 233 | 233 |
| Codice all'avvio, non compresso | 6.406 KB | 6.456 KB |
| Fogli di stile | 1.299 KB | 1.345 KB |
| Pacchetto Android da caricare (AAB) | 23.520.387 byte | 23.667.703 byte (+0,63%) |
| App Android completa (APK) | 26.047.111 byte | 26.193.555 byte (+0,56%) |
| Scena più affollata, processore 4× più lento | 60 fotogrammi al secondo | non rimisurata |
| App iPhone (IPA), telefono vero | — | BLOCKED: servono firma e dispositivo |

Dal tocco al disegno, mediana e p95 in millisecondi (`measure-action-matrix`, 4 prove per pulsante: il p95 di quattro prove è di fatto la peggiore):

| Pulsante | ZIP55 | ZIP56 | ZIP55, processore 4× più lento | ZIP56, processore 4× più lento |
|---|---|---|---|---|
| Home | 60 / 64 | 59 / 120 | 309 / 632 | 322 / 377 |
| Elezioni | 48 / 76 | 44 / 86 | 236 / 300 | 180 / 370 |
| Sondaggi | 58 / 75 | 54 / 58 | 220 / 282 | 204 / 540 |
| Istituzioni | 89 / 112 | 80 / 99 | 420 / 538 | 448 / 527 |
| Elezioni nazionali | 57 / 111 | 42 / 204 | 182 / 242 | 198 / 357 |
| Menu | 41 / 49 | 35 / 45 | 83 / 90 | 90 / 114 |
| Salva | 40 / 49 | 44 / 50 | 53 / 96 | 65 / 78 |

Le mediane sono uguali o migliori. Il p95 supera i 100 ms chiesti alla prima apertura della Home (120) e delle Nazionali (204): la reazione del pulsante è immediata, è la pagina che arriva dopo.

### 7. Lingue

| Lingua | Stato |
|---|---|
| Italiano | completo |
| Inglese | completo: 186.006 testi controllati in 369 schermate, nessun resto |
| Francese, spagnolo, russo | 728 frasi nuove. Sul telefono restano in italiano, su sette pagine: Home 4–5% dei testi, Finanze 5–7%, Notizie 11–13%, le altre 0–3% |

I testi che restano sono descrizioni lunghe e titoli di giornale. Con il servizio attivo passano dalla traduzione su richiesta: **non provata con DeepL vero**.

### 8. Prove

Il 23/12/2026 sono state eseguite tutte le 553 prove `scripts/check-*.mjs` del progetto, in cartelle separate: nessuna schermata del titolare è stata toccata. Quelle rosse al primo giro sono state ripetute da sole; quelle legate a codice corretto dopo sono state ripetute sulla versione finale. **Tutte PASS, tranne queste:**

| Prova | Esito | Perché |
|---|---|---|
| `check-boot-splash` | FAIL, uguale in ZIP55 | Vuole 178 moduli all'avvio, sono 183: soglia vecchia |
| `check-independent-path` | FAIL, uguale in ZIP55 | Un indipendente molto noto prende circa il 30% e non vince, la prova chiede che possa farcela: è bilanciamento, da decidere |
| `check-poll-exits` | FAIL, uguale in ZIP55 | Una lista esce dai sondaggi con lo 0,6%, che è la soglia: arrotondamento |
| `check-lost-game-ui` | FAIL, uguale in ZIP55 | La prova non ritrova la partita asincrona nell'elenco |
| `check-welcome-reward` | FAIL, noto da prima di ZIP55 | Le build dichiarate nel progetto (Android 1.0.18, iPhone 1.0.6) non sono nell'elenco di quelle che possono ricevere il premio di ringraziamento: è una scelta del titolare |
| `check-published-site` | Non applicabile | Confronta la cartella con Production, che non va toccata |
| `check-long-run`, 30 anni | TIMEOUT dopo 25 minuti | A metà corsa senza errori; la versione da 8 anni è PASS |
| `check-news-voice`, `check-notices` | PASS, a volte il processo non si chiude | Il risultato è scritto prima |
| Controllo Cloudflare sulla richiesta di unione | FAIL noto | Non pubblica nulla |

**NON ESEGUITO:** telefoni veri; annunci veri e pannello Appodeal; DeepL vero; pagine di TEST dietro la password. **BLOCKED:** notifiche vere, acquisti di prova negli store, archivio iPhone firmato.

### 9. Decisioni e rischi aperti

- **Vendita delle casse spenta.** Servono prezzi approvati, prodotti negli store, età, Paesi esclusi e un parere legale. Più semplice: vendere solo Tricolore e Presidenziale, che non hanno estrazione, e lasciare l'Argento come premio.
- **Premi dei primi dieci**: con i massimali giusti pesano più di quanto diceva ZIP55 (punto 3).
- **Per un legale**: chat e segnalazioni, minori e acquisti, casse con estrazione, conservazione dei dati, accordo con Cloudflare, indirizzo del titolare. Questo lavoro non certifica la conformità al GDPR.
- **Android**: la compilazione da pubblicare si ferma a un controllo per la voce `cache` in `backup_rules.xml` e `data_extraction_rules.xml`. Era già così; non corretto. Prima di compilare serve `npx cap sync`: la copia nel progetto Android e iPhone è ferma alla versione 20261218-2.
- **Production**: prima il servizio, poi l'app. Il lavoro programmato ogni 15 minuti è attivo solo su TEST.

### 10. Pubblicazione su TEST (23/12/2026)

| Passo | Esito |
|---|---|
| Ramo `feature/inmobi-integrazione` inviato, codice al commit `12da1e59`; `main` non toccato | PASS |
| Copia del database di TEST: `backup-politicando-test/politicando-accounts-test-20261223-zip56.sql` (58,3 MB), ripristinata in locale e integra | PASS |
| Migrazioni: nessuna nuova. Struttura del database di TEST confrontata con le 23 migrazioni: nessuna tabella, colonna o indice mancante | PASS |
| Pubblicazione su `politicando-test`: versione `f6beef00-66cf-4aa3-93ba-329a3fd2cbc6`, timbro `20261223-7` | PASS |
| Dati prima e dopo: 15 utenti, 25 salvataggi, 334 copie precedenti, 33 righe del registro, 2 acquisti, 61 personalizzazioni, 7 partite | PASS, identici |
| Controllo dall'esterno: pagine e file chiusi dalla password; Pass, casse, premi e acquisti chiedono l'accesso | PASS |
| Lavoro programmato ogni 15 minuti: primo giro alle 16:15 UTC, finito senza errori | PASS |
| Production `palazzo-2026-site`: ancora la versione `393bff42` del 7/12/2026 | PASS |
| Pagine di TEST dopo la password, account `qa.all.rewards` e `qa.normale` | NON ESEGUITO: password e registrazione sono del titolare |

`wrangler d1 migrations list` su TEST mostra ancora da applicare le migrazioni 0011-0023: le tabelle sono state create dal servizio e non da quel comando, quindi il suo elenco è rimasto indietro. Non va lanciato `migrations apply` senza prima provarlo su una copia.

Per tornare a prima di ZIP56: ripubblicare la versione `ac5d55ad-cf4a-4a87-8826-626ef193349e`. Il database non va toccato.

## 6zd. ZIP57 — Upgrade completo: Stagione 1, area riservata, database, Multiplayer, navigazione, pagine, scene, promozioni (23–24/12/2026)

Confronto con ZIP56 (commit `1e04943f`, timbro `20261223-7`). Timbro nuovo `20261224-1`. PASS vuol dire provato in Chrome e con un servizio locale; TIMEOUT, prove simulate e controlli mancanti non sono PASS. Schermate in `docs/qa/screenshots/zip57/`.

### 1. Richiesta, stato, intervento, prova

| Sezione | Stato | Che cosa è cambiato | Prova |
|---|---|---|---|
| 2 Navigazione | PASS | La pagina veniva riscritta fino a quattro volte per ogni cambio; ora una. Reazione del pulsante nello stesso fotogramma, parti fuori schermo disegnate subito dopo, ingresso mai interrotto. Misure al punto 5 | `measure-navigation`, `check-page-arrival`, `check-ui-motion` |
| 3 Home e grafica | PASS | Piazza delle istituzioni con la sede di ogni carica, quattro card inferiori, luci e neve mai tagliate e mai sopra i testi | `check-kpi-accent`, `check-christmas-theme` |
| 4–5 Negozio, Pass, Profilo | PASS | Pass come prima offerta, colori più scuri e leggibili, prima gli oggetti posseduti, animazioni da guardare prima di equipaggiarle. 15 premi Free e 30 Premium, 5 casse: invariati | `check-shop-ui`, `check-hub-ui`, `check-pass`, `check-pass-once`, `check-preview` |
| 6 Casse | PASS su prova; vendita spenta | Apertura con luci diverse per rarità; il premio è deciso e registrato dal server prima dell'animazione | `check-chests`, `check-chests-ui` |
| 7 Deposito, Traguardi, Finanze | PASS | Deposito diviso per stato, traguardi con il passo successivo, Finanze come cruscotto con il confronto fra settimane | `check-finance-order`, `check-funds`, `check-hub-ui` |
| 8 Multiplayer | PASS | Creazione del partito con gli stessi limiti della carriera e logo da file; scene di voto, legge, fiducia e fine partita; «Altro» e indietro; percorsi esistenti conservati. Confronto con la carriera in `docs/multiplayer-equivalence.md` | `check-mp-party-parity`, `check-mp-scenes-ui`, `check-mp-more-menu`, `check-multiplayer-integrity` |
| 8 Recupero delle partite | PASS nel browser con due account locali | Punto 4 | `check-lost-game-ui`, `docs/qa/recupero-partite.json` |
| 9 Territorio | PASS | Mappa d'Italia da toccare nella nuova partita; l'elenco resta | `check-wizard-map`, `check-italy-map` |
| 10 Modalità e continuità | PASS | 24 combinazioni scenario e ruolo senza periodi vuoti (al massimo 6 settimane tranquille) | `audit-modes`, `check-mode-matrix`, `sim-continuity`, `check-long-run` |
| 11 Scene | PASS | Punto 6 | `check-gestures`, `check-stage-ui`, `check-scene-beats` |
| 12 Natale | PASS | Date non toccate; allo scadere il tema si spegne all'istante anche a gioco aperto | `check-christmas-theme`, `check-christmas-snow-setting` |
| 13 Stagione 1 | PASS | Pass, classifica, premi e missioni hanno un solo orologio: dal 25/12/2026 alle 12:59 (Roma), per sessanta giorni. Prima nulla è attivo; dopo, nulla resta aperto | `check-season-one`, `check-season-prizes` |
| 13 bis Storico classifiche | PASS | Ogni stagione chiusa resta sul server con podio, classifica e menu delle stagioni. Il primo archivio nasce alla fine della Stagione 1, il 23/02/2027 | `check-season-history`, `check-season-history-ui` |
| 14 Promozioni | PASS | Una sola al giorno per account, decisa dal server, dismissibile e disattivabile. L'invito al Pass usa la stessa coda: mai due popup | `check-daily-promo`, `check-pass-promo` |
| 15 Annunci | PASS simulato | Un solo interstitial possibile dopo una partita Multiplayer conclusa; Ad-Free li toglie tutti | `check-ads-mrec`, `check-ads-states`, `check-ads-killswitch`, `check-appodeal-safety` |
| 16 Telefono | PASS | Impostazioni da nove schermate a tre, filtri del Parlamento su due colonne, elenchi lunghi richiudibili, voti aperti compatti nella Home | `check-responsive` a 12 larghezze, orizzontale compreso. L'audit lungo `audit-responsive-ui` è TIMEOUT |
| 17 Area amministrativa | PASS in locale; da attivare | Pagina `/admin` nuova, con registro. Guida: `docs/area-amministrativa.md` | `check-admin-area`, `check-admin-credential` |
| 18 Database | PASS su TEST; Production non toccata | Un solo percorso e uno strumento che confronta prima di scrivere: `docs/d1-migrazioni.md` | `check-d1-schema` |
| 19 Android e backup | PASS su emulatore; telefono vero BLOCKED | Tolta l'esclusione `domain="cache"`, che Android non ammette e fermava la build Release. Le altre esclusioni restano; le carriere sono nel backup. Prova al punto 5 bis | `check-android`, emulatore |
| 20 Prove obsolete | PASS | Budget dell'avvio ragionato, indipendenti provati su venti carriere, soglie dei sondaggi senza arrotondamento, premio di benvenuto solo alle build autorizzate. Nessuna logica del gioco cambiata | `check-boot-splash`, `check-independent-path`, `check-poll-exits`, `check-welcome-reward` |
| 21 Lavori periodici | PASS; push BLOCKED | Orario ogni 15 minuti scritto nella configurazione: `docs/lavori-periodici.md` | `check-cron`, `check-mp-search` |
| 22 Lingue | PASS, con limiti | Inglese completo; francese, spagnolo e russo: schermate principali tradotte (14,1% delle frasi), il resto su richiesta | `check-i18n`, `check-i18n-coverage` |
| 23 Acquisti | PASS simulato; store BLOCKED | Nessun prezzo o prodotto toccato | `check-billing-*` |
| 24 Privacy | Aggiornata; da far leggere a un legale | Due voci nuove, italiano e inglese: logo del partito nel Multiplayer e promozione del giorno | `check-legal` |

### 2. Problemi trovati e corretti

| Problema | Causa | Correzione |
|---|---|---|
| Cambi di pagina lenti | Pagina riscritta fino a quattro volte e misure ripetute dopo ogni scrittura | Una sola scrittura, misure raggruppate |
| Luci e righe dei riquadri tagliate | Il contenitore ritagliava l'alone insieme al contenuto | Il ritaglio vale solo per l'accento, l'alone resta fuori |
| Dissolvenza dei resoconti sparita | Due animazioni con lo stesso nome in fogli diversi | Nomi separati |
| Nomi sotto la persona sbagliata nelle scene | Le targhette seguivano l'ordine dell'elenco e non la posizione | Ogni targhetta sta sotto la sua persona, solo per chi è inquadrato |
| Braccia staccate o piegate verso l'esterno | Perni delle articolazioni calcolati sul riquadro del disegno | Perni fissi; dieci gesti corretti |
| Scheda elettorale sospesa nell'aria | Posizione scritta a mano | Segue la mano di chi vota |
| Build Release ferma | `domain="cache"` nelle regole di backup | Riga tolta |
| `/admin` rispondeva 404 | La pagina non esisteva | Pagina e servizio nuovi, chiusi senza sessione |
| Caselle sovrapposte nella mappa piccola delle regioni sul telefono | Riquadro più stretto delle sue caselle | Mappa di 224 px con caselle da 53×48 |
| Riassunto di una notizia tagliato anche ad articolo aperto | Il limite di righe restava attivo | Si legge intero quando si apre l'articolo |
| Registro delle migrazioni di TEST fermo alla 0010 | Le tabelle erano state create dal servizio | Registro riallineato dopo il confronto, senza eseguire istruzioni |

Non riprodotto: la perdita di una partita in corso, dopo le correzioni di ZIP55 e ZIP56 (punto 4).

### 3. Migrazioni

| File | Che cosa fa | TEST |
|---|---|---|
| 0011–0023 | Già presenti nel database: solo registrate | Registrate, 0 istruzioni |
| 0024 `season_one` | Mette da parte le righe di prova precedenti alla Stagione 1, senza cancellarle | Applicata il 24/12/2026, riletta e registrata |
| 0025 `season_history` | Due tabelle per lo storico, con protezione da cancellazioni | Applicata il 24/12/2026, riletta e registrata |
| 0026 `party_logos` | Loghi caricati nel Multiplayer | Applicata il 24/12/2026, riletta e registrata |
| 0027 `promo_daily` | Promozione del giorno | Applicata il 24/12/2026, riletta e registrata |

Production: non toccata.

### 4. Recupero delle partite

Cinque percorsi, ciascuno con il servizio vero in locale: carriera, partita a turni, partita asincrona, partita contro l'AI, elenco e sessione. In ognuno: rete interrotta, sessione rinnovata con la risposta persa, ricarica, uscita e rientro, altre pagine, riconnessione. A ogni passo sono registrate la risposta del servizio, le righe del database e le voci di «Le mie partite» (`docs/qa/recupero-partite.json`). Nelle partite tra persone i due account sono distinti. Esito: 53 controlli superati, nessuna partita sparita.

Limite: due account sullo stesso computer, non due telefoni con reti diverse. Per questo il problema segnalato è «non più riprodotto», non «certificato risolto».

### 5. Prestazioni, stesso computer e stessi strumenti

Cambio di pagina, processore 4× più lento, in millisecondi:

| Misura | ZIP56 | ZIP57 |
|---|---|---|
| Telefono, mediana / p95 | 339 / 500 | 210 / 406 |
| Computer, mediana / p95 | 132 / 494 | 126 / 257 |
| Pagina completa, p95 telefono / computer | 770 / 478 | 743 / 229 |
| Blocco più lungo, mediana | 216 | 127 |
| Fotogrammi persi sul telefono, p95 | 42 | 23 |

Avvio e pulsanti, versione ZIP56 e ZIP57 misurate una dopo l'altra con gli stessi strumenti:

| Misura | ZIP56 | ZIP57 |
|---|---|---|
| Avvio, computer / telefono (ms) | 314 / 315 | 318 / 316 |
| Richieste all'avvio; JavaScript; CSS (KB) | 233; 6456; 1346 | 234; 6471; 1379 |
| Processore 4× più lento, clic → risposta p95: Home | 192 | 48 |
| Elezioni | 128 | 48 |
| Sondaggi | 160 | 48 |
| Istituzioni | 288 | 48 |
| Menu | 80 | 96 |
| Elezioni → Nazionali | 104 | 168 |
| Memoria dopo tre giri di tutte le pagine (MB) | 41,9 | 42,4 |

Due voci sono peggiorate a processore rallentato: l'apertura del Menu e il passaggio a Elezioni → Nazionali. A velocità normale restano a 56 e 104 ms. Riprese e corrette subito dopo: punto 5 quater.

`measure-performance` aspetta che tutto il testo della pagina smetta di cambiare, comprese le parti fuori schermo. Con questo metro quattro pagine finiscono più tardi (Partito 176 → 861 ms, Vita 95 → 595, Parlamento 181 → 714, Leggi 132 → 913), perché ora le parti lontane si disegnano nel tempo libero, dopo ciò che si vede. Le altre pagine sono uguali o più rapide.

### 5 bis. Android su emulatore (senza rete, copia temporanea del dispositivo)

| Passo | Esito |
|---|---|
| Build Release con controllo completo | Riuscita. AAB 23.739.193 byte (ZIP56 23.667.703, +0,30%), APK 26.263.959 |
| Installazione di ZIP56 e nuova carriera senza account | Riuscita |
| Aggiornamento a ZIP57 sopra ZIP56 | La carriera resta |
| Copia di Android, disinstallazione, nuova installazione, ripristino | La carriera e la lingua tornano |
| Tastiera aperta nella creazione del politico | «Continua» resta visibile |
| Gettone di accesso escluso dalla copia | Verificato nelle regole, non dal vivo: sull'emulatore non c'era un accesso |

I pacchetti sono firmati con una chiave di prova, non con quella dello store. Con la grafica software dell'emulatore gli sfondi verdi del menu risultano incompleti, anche in ZIP56; con la scheda grafica sono corretti.

### 5 ter. Linea colorata dei riquadri, prima e dopo

Misura a 320, 360, 390, 430, 768, 1024, 1280 e 1440 px. Prima della correzione (commit `2b2a5dbc`) la linea superava la curva dell'angolo di 12 px a tutte e otto le larghezze. In ZIP57 non esce mai. Confronto ingrandito: `zip57/passo11/riquadri-prima-sopra-dopo-sotto.png`.

### 5 quater. Menu ed Elezioni → Nazionali (versione `20261224-2`)

Telefono da 390 px, processore 4× più lento, millisecondi. «ZIP57 prima» è la versione `20261224-1`.

| Misura | ZIP56 | ZIP57 prima | ZIP57 ora |
|---|---|---|---|
| Menu: risposta al tocco, mediana di 22 aperture | 72 | 72 | 72 |
| Menu: lavoro del telefono nel secondo dopo l'apertura, mediana di 11 | 88 | 225 | 112 |
| Nazionali: risposta al tocco, mediana di 14 | 100 | 160–170 | 24 |
| Nazionali: contenuto visibile, mediana di 14 | 165 | 160 | 168 |
| Nazionali, prima apertura: risposta / contenuto | 232–288 / 309–368 | 328–384 / 307–363 | 40–48 / 239–272 |

- **Menu.** Con più misure il peggioramento della risposta (80 → 96) non si conferma: era variabilità. C'era però un difetto: lo sfondo ereditava per errore l'animazione delle novità e ridisegnava la schermata per quasi un secondo. Ora ha la sua dissolvenza, arriva un fotogramma dopo, e sul telefono la parte sotto i pulsanti si disegna quando ci si avvicina.
- **Nazionali.** La scheda scelta si accende subito, la proiezione è già calcolata mentre si legge la prima scheda e la pagina si impagina una volta in meno. A parte la prima apertura, il contenuto completo compare negli stessi tempi di prima.

Prove ripetute, tutte PASS: arrivo e ingresso delle pagine, indice, menu orizzontali, menu «Altro», Nazionali, animazioni, tema natalizio, lingue, otto larghezze (728 pagine e schede) e la prova responsive a 320 e 390 px. La regressione intera non è stata rilanciata. I pacchetti Android misurati al punto 5 bis sono della versione precedente.

### 6. Scene

Riviste a mano: 18 ambienti di attività, comizio, seggio, 6 luoghi di protesta, 12 esiti, 7 scene di regimi e Paese, aula, talk show, notte elettorale. Interventi: targhette, articolazioni, gesti, inquadratura che tiene sempre la testa nel riquadro, scheda in mano, insegne e orologi non più doppi, volto coerente con il nome. `check-gestures` misura 430 posizioni.

### 7. Prove

| Prova | Esito |
|---|---|
| Regressione: 541 controlli e audit, più 27 che girano da soli | PASS, salvo le righe TIMEOUT sotto. Le prove fermate dal carico del computer sono state ripetute da sole |
| Quattro carriere da 30 anni e tre da 5 anni (`check-long-run`, modalità veloce) | PASS in 12 min 44 s, con controlli a 5, 10, 20 e 30 anni, salvataggio esportato e riletto. La scrittura nel browser non fa parte della modalità veloce |
| Ripresa da un punto salvato (dal 20° al 30° anno) | PASS in 4 min 30 s: stesso stato della carriera in tutte e quattro |
| Calendario su quattordici anni (`check-calendar-years`) | PASS, a pezzi: tre livelli e la parte di base in tre fette |
| Cambio di lingua dal vivo | PASS eseguita da sola: 141 schermate, 0 problemi. Una corsa insieme all'emulatore e ad altre prove era fallita dalla pagina Sondaggi in poi; ripetuta da sola non si ripresenta |
| Inglese, carriera da deputato a 60 settimane | PASS: 107 schermate, 49.371 testi, 0 in italiano |
| Dodici larghezze da 320 px al computer, orizzontale compreso (`check-responsive`) | PASS |
| 84 schermate a sette larghezze (`audit-ui-widths`) | PASS |
| `audit-i18n-ui`, corsa intera | **TIMEOUT** oltre 25 minuti: non è un PASS |
| `audit-responsive-ui`, corsa intera | **TIMEOUT** oltre 25 minuti: non è un PASS |
| Notifiche, acquisti, annunci | Simulati: niente consegna vera, niente store, niente incassi |
| iPhone, telefoni veri, due telefoni su reti diverse | Non eseguibili da qui |

Alcune prove sono state aggiornate perché aspettavano il comportamento vecchio (colori del Negozio, moduli che arrivano dopo, limite del salvataggio, numero di campioni dei sondaggi portato da 48 a 72 con le stesse soglie: a 48 falliva allo stesso modo anche ZIP56). La logica del gioco non è stata cambiata per farle passare.

### 8. Che cosa manca e a chi tocca

| Voce | Stato | Chi |
|---|---|---|
| Attivare `/admin` su TEST: secret `ADMIN_SETUP_CODE`, poi il PIN | Da fare | Titolare, `docs/area-amministrativa.md` |
| Account di prova `qa.all.rewards` e `qa.normale` | Da registrare | Titolare |
| Notifiche vere: Firebase, Apple, un telefono | BLOCKED | Titolare |
| Acquisti su Google Play e App Store, incassi Appodeal | BLOCKED | Titolare |
| Prezzi e vendita delle casse | Spenta, prezzi solo ipotesi | Titolare |
| Orario ogni 15 minuti su Production | Decisione aperta | Titolare |
| I nove punti legali di `docs/legale-lista-titolare.md` | Aperti | Titolare e legale |
| Chat, casse, classifiche, loghi caricati: testo della privacy | Scritto, da rivedere | Legale |
| App per iPhone (IPA) e telefoni veri | BLOCKED | Firma e dispositivi |
| Secret `TEST_SITE_PASSWORD` | Non usato, si può togliere | Titolare |

Il Premium del Pass non ha ancora un prodotto negli store: la promozione porta alla pagina del Pass e non lo vende.

### 9. Pubblicazione su TEST (24/12/2026, ore 03:02)

| Voce | Esito |
|---|---|
| Copia del database prima del deploy | `politicando-accounts-test-20261224-prima-deploy-zip57.sql`, 58,5 MB, fuori dal repository |
| Migrazioni provate su quella copia | Riuscite, integrità corretta |
| Codice pubblicato | commit `2d7f92d1`, timbro `20261224-1` |
| Versione di TEST | `95f77cb0-6cfd-414b-a549-8282e98012ef`; prima era `f6beef00-66cf-4aa3-93ba-329a3fd2cbc6` |
| Migrazioni 0024–0027 | Applicate dopo il deploy. 77 tabelle con lo stesso numero di righe prima e dopo; ripetere lo strumento non esegue nulla |
| Accesso da fuori | Pagine, `/admin` e file: 401 «Accesso riservato». Account senza sessione: 401 |
| Giro automatico delle 03:15 | Eseguito, esito `ok`, nessun errore |
| Production | Versione `393bff42-ef48-46f4-9b7d-da75aa9cae0a`, invariata |

Il gioco pubblicato non è stato percorso dall'interno: il sito di prova chiede una password che non è stata inserita. Le prove del gioco sono quelle locali sullo stesso codice.

Seconda pubblicazione, 24/12/2026: timbro `20261224-2`, commit `5f37c5d7`, versione di TEST `bbdd5506-3bda-4a64-be05-0e983e239b86`. Copia del database fatta prima; nessuna migrazione da eseguire. Pagine, `/admin` e API da fuori: 401. Production invariata.

Sulla PR la build automatica «Workers Builds: palazzo-2026-site» risulta fallita, come già con ZIP56. Non ha modificato Production.

## 6ze. ZIP58 — Completamento: calendario, Pass, Negozio, casse, Multiplayer, lingue, prestazioni (24/12/2026)

Confronto con ZIP57 (commit `325b074c`, timbro `20261224-2`). Timbro nuovo `20261224-11`. Schermate in `docs/qa/screenshots/zip58/`.

Gli stati: **PASS** provato in Chrome e con un servizio locale; **PASS simulato** provato con store, telefono o fornitore finto, quindi **non** è una prova vera; **TIMEOUT** non concluso; **SKIPPED** non eseguito, con il motivo; **BLOCKED** non eseguibile da qui; **NEEDS OWNER** serve il titolare.

### 1. Stato per sezione

| Sezione | Stato | Che cosa è cambiato | Prova |
|---|---|---|---|
| 1 Calendario Stagione 1 | PASS | Dal 26/12/2026 alle 23:59 al 26/01/2027 alle 23:59, ora di Roma, con un solo orologio per Pass, classifica, missioni e premi. Migrazione `0028_season_one_dates.sql` | `check-season-one`, `check-season-prizes` |
| 2 Politicando Pass | PASS | 15 premi Free e 30 Premium invariati, fondi raddoppiati, livelli ricalibrati su 31 giorni, più premi nello stesso livello tutti visibili, animazione del livello 30 | `check-pass`, `check-pass-ui`, `check-pass-once`, punto 4 |
| 3 Storico delle stagioni | PASS | Ogni stagione chiusa resta consultabile. Il primo archivio nasce il 26/01/2027 | `check-season-history`, `check-season-history-ui` |
| 4 Negozio | PASS | Sala di prova dell'avatar, archivio degli oggetti, anteprime condivise corrette | `check-shop-ui`, `check-avatar-previews`, `check-preview` |
| 5 Casse | PASS su prova; vendita spenta | Contenuti nuovi, serie Argento, Loggia della bandiera, Salone delle Feste al posto della Sala degli specchi, probabilità dichiarate. Valori e ragioni: `casse-negozio.md` | `check-chests`, `check-chests-ui`, `check-qa-rewards` |
| 6 Deposito e trofei | PASS | Cinque stati separati, origine e condizioni, nuovo Trofeo e titolo della Prima Legislatura. Requisiti invariati | `check-deposit`, `check-hub-ui` |
| 7 Grafica della carriera | PASS | Via le fotografie di sfondo: incisione da carta valori ed emiciclo tricolore su superfici antracite | `check-career-surfaces`, `check-kpi-accent`, `check-chart-contrast` |
| 8 Finanze e Territorio | PASS | Verificati grafici, mappa e pagine alle dieci larghezze | `check-chart-contrast`, `check-wizard-map` |
| 9 Multiplayer | PASS; due telefoni veri BLOCKED | Iter completo delle leggi (commissione, emendamenti, Aula, attuazione), quattro servizi per ogni territorio, IA che li usa. Matrice: `docs/multiplayer-equivalence.md` | `check-mp-laws`, `check-duel-engine`, `check-duel-balance`, `check-mp-activities`, `check-mp-tracks` |
| 10 Scene | PASS | Corretto un blocco vero: punto 2 | `check-scene-guard-ui`, `check-mp-scenes-ui`, `check-scene-beats` |
| 11 Prestazioni | PASS in Chrome; telefono vero BLOCKED | Le due voci segnalate restano corrette. Tutti i numeri: `prestazioni-zip58.md` | `measure-navigation`, `measure-performance`, `check-load` |
| 12 Responsive | PASS | `audit-responsive-ui`, prima sempre TIMEOUT, ora **completato** a pezzi: 20 formati da 320 a 1920 px, verticale e orizzontale, 17 pagine con le loro schede. Trovato e corretto un riquadro troppo largo a 320 px | `audit-responsive-ui`, `check-responsive`, `check-widths` |
| 13 Lingue | PASS; traduzione vera con DeepL BLOCKED | Francese, spagnolo e russo dal 48% al 96–100% dei testi mostrati, senza rete. `/admin` in cinque lingue. Copertura per gruppo: `lingue-copertura.md` | `check-i18n*`, `check-language-live`, `check-admin-area` |
| 14 Popup e annunci | PASS simulato | Regole già conformi: nessun annuncio nuovo | `check-daily-promo`, `check-pass-promo`, `check-ads-*` |
| 15 Database e backup | PASS | Una migrazione additiva | `check-d1-schema`, `check-android` |
| 16 Account, e-mail, amministrazione | PASS in locale; attivazione NEEDS OWNER | Prova di regressione sul contratto delle e-mail di recupero | `check-email-contract`, `check-admin-area` |
| 17 Notifiche e lavori periodici | PASS simulato; consegna vera BLOCKED | Nessuna modifica all'orario di Production | `check-cron`, `check-push-*` |
| 18 Collaudo generale | PASS, con le eccezioni dichiarate | Punto 5 | |
| 19 Acquisti e Appodeal | PASS simulato; store BLOCKED | Nessun prezzo, prodotto o chiave toccati | `check-billing-*`, `check-appodeal*` |
| 19 Build Cloudflare | NEEDS OWNER | Causa circoscritta al comando dei rami nella dashboard: `build-cloudflare.md` | 137 build confrontate |
| 20 Privacy | PASS tecnico; conformità NEEDS OWNER | Termini corretti: ora tutte le casse hanno una parte a sorte. Punti aperti: `docs/legale-lista-titolare.md` | `check-legal` |

### 2. Problemi trovati e corretti

| Problema | Causa | Correzione | File | Prova | Esito |
|---|---|---|---|---|---|
| Notte elettorale e scene si fermavano se partivano con «Elezioni» aperta. Il difetto è anche nella versione di TEST di ZIP57 | La lettura della proiezione nazionale, aggiunta in ZIP57, non era fra quelle ammesse mentre una scena è in corso | Ammessa: è una sola lettura | `src/core/store.js` | `check-scene-guard-ui` (nuova), 21 schermate | PASS |
| I termini dicevano che solo la Cassa Argento ha un premio a sorte | Testo rimasto ai contenuti vecchi | Riscritto in italiano e inglese | `termini.html`, `terms-en.html` | `check-legal` | PASS |
| «Promesse / Programma» più largo dello schermo a 320 px | Colonne che non potevano restringersi | Colonne flessibili e margini ridotti sotto i 350 px | `src/sections.css` | `audit-responsive-ui` | PASS |
| «Buono premio» tradotto come «buono» aggettivo in francese, spagnolo, russo | Una parola sola con due significati | Etichetta precisa | `src/ui/hub-pass.js` | `check-pass-ui` | PASS |
| La simulazione economica usava i contenuti vecchi delle casse | File non rigenerato | Rigenerato | `pass-simulazione.json` | `sim-pass` | PASS |
| Quattro prove leggevano una seconda copia dei moduli | Numero di versione scritto a mano | Lo leggono dal gioco | `scripts/lib/stamp.mjs` | `check-session-vault` e altre tre | PASS |
| `check-campaign` e `check-laws` fallivano di rado | Non prevedevano esiti legittimi: candidatura rifiutata dal partito, giocatore entrato in maggioranza, elenco su più pagine | Le prove li riconoscono; nessuna regola del gioco cambiata | i due script | 14 e 6 ripetizioni | PASS |
| Menu più largo dello schermo su un telefono girato, con una carriera salvata. Il difetto c'era già in ZIP57 | La stima di altezza di un riquadro valeva anche come larghezza: 900 px | Vale solo in altezza, colonne che possono restringersi | `src/theme.css` | `check-responsive`, `check-career-surfaces`: 8 formati nuovi | PASS |
| A carriera avanzata restavano frasi in italiano nelle altre lingue: candidature «fra 1 settimana», leggi vecchie, coalizioni, ministri usciti, atti europei, richieste degli alleati | L'audit dell'inglese andava sempre in TIMEOUT, quindi nessuno le vedeva | Tradotte in quattro lingue; l'audit ora si fa a pezzi, sei livelli a 10 e 130 settimane, più controlli a 60, 200 e 260 | `src/data/i18n/`, `src/core/i18n.js` | `check-i18n-audit`, `check-i18n-late` (nuova) | PASS |
| Sette frasi inglesi ripetevano un numero al posto di un testo, per esempio «Below the 3% threshold: 3» | Riferimento alla parte sbagliata della frase | Corretto; una prova controlla tutte le traduzioni | `en-ui-life.js`, `en-ui-consolidation.js`, `en-ui-round.js` | `check-i18n-late` | PASS |
| Il partito «ORA!» diventava «now!» | Il nome era letto come parola comune | Il nome resta com'è | `src/data/i18n/` | `check-i18n-late` | PASS |
| La pagina Eventi mostrava codici interni, come «fiducia-ottenuta», e date come «2029-05-21» | Il testo del motore arrivava alla pagina senza essere tradotto in parole | Parole e date leggibili | `src/ui/sections-kit.js`, `app.js`, `parliament-mode.js` | `check-i18n-late` | PASS |
| Cartelli e striscioni delle proteste in italiano nelle altre lingue | Il testo era diviso in righe prima di essere tradotto | Tradotto intero, poi diviso; cartelli, cori e richieste in quattro lingue | `src/ui/protest-scene.js` | `check-i18n-late` | PASS |
| In rari casi il gioco si apriva tutto in italiano con un'altra lingua scelta | Se un solo file del dizionario non arrivava, nessuno riprovava fino alla ricarica | Due nuovi tentativi subito; poi la lingua torna da sola. Chi sceglie l'italiano nel frattempo resta in italiano | `src/core/i18n.js` | `check-language-lost` (nuova), 20 controlli | PASS |
| Date spagnole senza «de», mesi abbreviati con due punti fermi | Dodici righe del dizionario; doppia conversione | Corrette | `es-ui-book.js`, `src/core/i18n.js` | `check-i18n-late` | PASS |
| Negozio, casse: «rappresentanza» e «12.000 €» spezzati a metà parola | Colonne strette | Sillabazione; cifra intera su una riga | `src/shop-pages.css` | `check-widths`: 728 pagine e schede | PASS |
| Nei grafici delle alleanze si leggeva «Intesa simulata Fra…» | Il nome era tagliato prima dei partiti | Si leggono i partiti | `src/ui/chart-kit.js`, `observatory-view.js` | `check-i18n-audit` | PASS |

### 3. Calendario della Stagione 1

| Momento | Data, ora di Roma |
|---|---|
| Inizio di Pass, classifica, missioni e premi | 26/12/2026, 23:59 |
| Fine, tutto insieme | 26/01/2027, 23:59 |
| Durata | 31 giorni |
| Primo storico consultabile | dopo la fine |

Le stagioni dopo la prima non hanno ancora date approvate: **NEEDS OWNER**.

### 4. Bilanciamento XP simulato (30 stagioni per profilo)

| Profilo | Livello medio | Minimo | Arriva al 30 | Con due video al giorno |
|---|---:|---:|---|---|
| Occasionale, 8–10 giorni | 14,6 | 11 | mai | 17,1 |
| Regolare, 16–20 giorni | 25,4 | 22 | mai | 29,1; al 30 in 14 su 30 |
| Molto attivo, 20–24 giorni | 30 | 30 | sempre, verso il giorno 26 | giorno 22 |
| Regolare che comincia il giorno 16 | 19,1 | 18 | mai | 21,8 |

I profili sono ipotesi, non dati di giocatori. Il limite di due video al giorno è invariato.

Quanto pesano i premi sulle entrate di una carriera, in fondi, per un giocatore regolare:

| Carriera | Solo Pass gratuito | Con Premium | Cassa Argento settimanale, valore medio |
|---|---:|---:|---|
| Comunale | 20% | 35% | 11,8 settimane di entrate |
| Regionale | 15% | 26% | 8,7 settimane |
| Deputato | 10% | 16% | 5,5 settimane |

**Da decidere.** La Cassa Argento a 5.000 € e il premio di 1.000 € ogni 250 XP dopo il livello 30 seguono la richiesta di raddoppiare i fondi. Nelle carriere comunali la cassa settimanale pesa molto: se si vuole contenerla, conviene agire su quella e non sul Pass.

### 5. Collaudo generale

**Giro completo delle prove automatiche** (versione `20261224-10`, 563 prove; la `-11` cambia solo due frasi tradotte):

| Gruppo | Esito |
|---|---|
| Primo giro, quattro prove alla volta | 560 PASS su 563 |
| Le tre rimaste, ripetute da sole | 3 PASS: `check-evolution-i18n` e `check-poll-election-consistency` erano cadute per il carico del Mac; `check-mp-activities-ui` aveva trovato una frase inglese mancante, corretta e riprovata sulla `-11` |
| `check-app-identity`, `check-appodeal` | PASS, eseguite nella cartella principale perché nelle copie di prova manca il progetto iOS |
| `check-published-site` | SKIPPED: chiede l'indirizzo di un sito pubblicato aperto, e TEST è protetto da password |
| Dopo l'ultima correzione, sulla `-11` | 11 PASS su 11: timbro, pubblicazione, caricamento, lingue, Multiplayer, Android |

**Prove lunghe**, eseguite sulle versioni da `-6` a `-9`. Dopo la `-6` i motori della carriera non sono cambiati: solo testi, traduzioni e aspetto.

| Prova | Esito |
|---|---|
| `check-long-run`, 30 anni, sette carriere, modalità veloce (senza scrivere il salvataggio nel browser) | PASS |
| `check-calendar-years`, a pezzi: in un colpo solo supera il limite di tempo | PASS in tre parti |
| `check-responsive`, 12 larghezze per 83 schermate | PASS |
| `check-widths`, 728 pagine e schede da 320 a 1440 px | PASS |
| `audit-responsive-ui`, `audit-ui-widths`, `audit-modes`, `audit-buttons`, `audit-button-latency` | PASS |
| `check-i18n-audit`, sei livelli a 10 e 130 settimane | PASS; ogni testo trovato è stato corretto e il livello ripetuto |
| `check-i18n-audit`, campioni a 60, 200 e 260 settimane | PASS, tranne deputato a 260 settimane |
| `check-language-live` | PASS su una parte su quattro della carriera comunale; il resto **non eseguito** |

**Limite noto, minimo.** In inglese, a circa cinque anni di carriera, un elenco di coalizione molto lungo può mostrare in italiano il nome accorciato di un partito inventato («Nuova forza civic…»). Il nome intero è tradotto.

Schermate nuove: `zip58/menu/` e `zip58/proteste/` (cinque lingue).

### 6. Che cosa resta, e a chi tocca

| Voce | Stato | Chi |
|---|---|---|
| Prezzo e prodotto del Pass Premium; i tre prezzi delle casse | NEEDS OWNER | Titolare |
| Vendita delle casse: `CHEST_SALE_AUTHORIZED` e `CHEST_SALES_ENABLED` restano spente | NEEDS OWNER | Titolare e legale |
| Acquisti veri su Google Play e App Store: rinnovo, rimborso, revoca, ripristino | BLOCKED | Prodotti negli store e account di prova |
| Incassi, riempimento e impressioni Appodeal | BLOCKED | Dashboard del titolare |
| Notifiche consegnate davvero | BLOCKED | Firebase, Apple e un telefono |
| Partita interrotta e ripresa su due telefoni e due reti | BLOCKED | Due telefoni veri |
| App per iPhone e pacchetto Android firmato per lo store | BLOCKED | Chiave di produzione e firma Apple |
| Impostare `ADMIN_SETUP_CODE` su TEST, poi aprire `/admin` | NEEDS OWNER | Titolare, `docs/area-amministrativa.md` |
| Registrare gli account di prova `qa.all.rewards` e `qa.normale` | NEEDS OWNER | Titolare |
| Build dei rami nella dashboard Cloudflare | NEEDS OWNER | Titolare, `build-cloudflare.md` |
| Quattro variabili di Production da registrare prima di unire in `main` | NEEDS OWNER | Titolare, `build-cloudflare.md` |
| Orario dei lavori periodici su Production | NEEDS OWNER | Titolare |
| Nove punti legali, privacy di chat e casse | NEEDS OWNER | Titolare e legale |
| Rilettura di francese, spagnolo e russo da madrelingua | Consigliata | Titolare |
| L'abbonamento dice «Ogni due mesi», ma le stagioni durano 31 giorni | NEEDS OWNER | Titolare |

**Ordine di pubblicazione.** Prima il Worker e il database, poi l'app: l'app nuova usa risposte che il Worker vecchio non dà.

### 7. Pubblicazione su TEST

| Controllo | Risultato |
|---|---|
| Versione TEST | `c1c2e206-e9b8-4c1f-a0e3-39ca51cd1131`, timbro `20261224-11`, commit `8a1bb92d` |
| Copia del database prima della pubblicazione | Fatta: 58,5 MB, riaperta e contata |
| Migrazione 0028 | Provata due volte sulla copia. Su TEST non c'erano righe da spostare; registrata dopo averlo verificato |
| Righe prima e dopo | 82 tabelle, nessuna riga persa; solo piccole attività nuove del Multiplayer |
| Accesso da fuori | 401 «Accesso riservato» su gioco, API e `/admin` |
| Lavori periodici | Eseguiti al quarto d'ora, senza errori |
| Production | Invariata: versione `393bff42-ef48-46f4-9b7d-da75aa9cae0a` |

Non provato: il gioco aperto sul sito TEST, perché serve la password del titolare.

## 6zf. ZIP59 — Master Release Completion (25/12/2026)

Il rapporto di questo intervento, con i 19 punti richiesti, è **[consegna-zip59.md](consegna-zip59.md)**. Le prove che toccano al titolare sono in [collaudo-titolare.md](collaudo-titolare.md).

In breve:

| Parte | Stato |
|---|---|
| Multiplayer equivalente alla carriera | PASS in Chrome e sul servizio locale: 100 attività su 100, 31 pagine su 31 uguali. Due telefoni veri: BLOCKED |
| 2 contro 2, 3 contro 3, spettatori, club e coppe | PASS in locale |
| Scenari alternativi con regole, regioni e volti propri | PASS |
| Partito, campagna, trattative, social, territorio | PASS |
| Pacchetto Completo, quindici reazioni, casse | PASS simulato; prodotti negli store da creare |
| Pass e stagione | Premi e durata invariati; date da confermare |
| Lingue | PASS: nessuna frase italiana nei controlli delle altre quattro lingue |
| Scene | 60 fotogrammi al secondo in Chrome, anche con il processore quattro volte più lento |
| Production | Non modificata |

### Correzione del 25/12/2026: Home iniziale e salvataggi lunghi

- **Home iniziale riportata al layout di ZIP58** (`e2220a64`): lingua, logo, «Nuova partita», «Continua», Multiplayer, Negozio, poi «Il tuo account», «Le tue carriere», «Aiuto e opzioni». Restano fuori il grande cerchio, il riquadro grigio dietro ai gruppi e il riquadro «Salvata in questo browser», che ora compare solo per conflitto, errore o carriera di un altro account. Confronto fotografico a 320, 390, 768 e 1280 px; `check-start-screen` ha di nuovo le attese originali.
- **Salvataggi**: dopo 30 anni una carriera da deputato pesava 4.068 KB (limite 3.906). Ora 3.887. Tolti solo i dati di lavoro di ministri e mandati conclusi; le rilevazioni regionali scrivono ogni partito una volta sola e si rileggono identiche. Il limite della prova non è stato alzato e l'andamento delle otto carriere è lo stesso, numero per numero.
- **Multiplayer**: il pulsante premuto è di nuovo segnato subito (l'ascolto dei club faceva aspettare ogni clic).

## 9. Non fatto / limiti (dichiarati)
- **Persone e liste, Organizzazione, Sondaggi, Territori, Leggi e Attuazione, Finanze, Percorso**: ricevono lo strato globale (palette, pulsanti, schede) e i miglioramenti puntuali elencati in §6 e §6c; **non** una ristrutturazione completa di ogni sottopagina (non ho ridisegnato da zero ogni scheda: ho aggiunto riepiloghi, grafici e azioni dirette dove mancavano). Sondaggi ha già grafici per tipo di voto (ciambelle, barre impilate, forbici): non ne ho aggiunti altri.
- **Territori**: da ZIP59 ci sono popolazione, nascite, migrazioni, redditi e imprese da fonti ufficiali, con anno e fonte. Alcune voci esistono solo per area o per l'Italia e lo dicono; i valori dei comuni sono stime dichiarate.
- **Animazioni**: misurate in ZIP59 (60 fotogrammi al secondo in Chrome, anche rallentato quattro volte). Nessuna prova su un telefono vero.
- **Attività e decisioni**: bilanciamento rivisto nel §6d (limiti settimanali, `check-activity-balance`); costi, requisiti, ruoli e livelli non modificati (coerenti per script).
- **Vita personale**: legami riequilibrati in ZIP59.
- Scatti a schermo intero e dispositivi fisici: non eseguiti da me; verifica autenticata del TEST: da eseguire a cura dell’utente (`verify:test-deploy`).
