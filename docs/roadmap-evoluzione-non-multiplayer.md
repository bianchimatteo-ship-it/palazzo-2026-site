# Roadmap dell'evoluzione (esclusa ogni funzione multiplayer)

Documento di lavoro del «Master Evolution Project». **Esclusione assoluta:** nessuna stanza, invito, giocatore condiviso, WebSocket, Durable Object, partita online o modifica del database multiplayer.

Punto di partenza: commit `85fca0c0` (iOS 1.0.6 build 8), ramo `feature/inmobi-integrazione`. Il blocco è solo per il **sito di prova (TEST)**: nessuna modifica a produzione, segreti, acquisti o pubblicità.

Legenda: **Codice** = scritto e presente nel repository · **Test auto** = verificato da uno script (comando indicato) · **Browser** = verificato in Chrome con screenshot · **Dispositivo** = provato su telefono reale (nessuno è stato provato: non è stato possibile farlo qui).

## Stato per area

| Area | Codice | Test auto | Browser | Dispositivo |
|---|---|---|---|---|
| Famiglie Classica (Realistica / Libera) e Alternativa, registro in `src/core/game-modes.js`, schermata di scelta nel wizard | sì | `check:game-families`, `check-game-mode-ui` | sì | no |
| Compatibilità salvataggi (nessun `modeFamily` ⇒ Classica; realistica→Classica Realistica, sandbox→Classica Libera) | sì | `check:game-families`, `check-old-saves-votes` | sì | no |
| Alternativa: monarchia costituzionale, monarchia assoluta, regime autoritario (con la variante «Capo del regime»), crisi di regime / colpo di Stato come dinamica (`src/core/regime-engine.js`) | sì | `check:regime` (120 percorsi, determinismo, decisioni, esiti) | sì | no |
| Scene in sequenza e Director Mode (`src/core/director.js`, `src/ui/director-controller.js`): 16 modelli, timeline, anteprima, pausa, velocità, ripeti, modalità movimento pieno/ridotto/spento, salvataggio e importazione/esportazione di sequenze | sì | `check:director` (modello + player in Chrome) | sì | no |
| Politicando Test Lab (solo TEST, verificato dal server: `worker-testlab.js`, `src/core/test-lab.js`, `lab-access.js`, `lab-view.js`) | sì | `check:test-lab`, `check-test-lab-ui` | sì | no |
| Livello civico (`src/core/civic-engine.js`, `src/ui/civic-view.js`): 6 gruppi di pressione, pubblica amministrazione, media, giustizia e controlli, partecipazione civica, indice di benessere con 11 domini ispirati al BES, 5 tipi di decisione con costo e scelta dello staff alla scadenza | sì | `check:civic` | sì | no |
| «Cruscotto delle conseguenze» (pagina sotto Istituzioni: fiducia, soddisfazione, benessere, capitale politico, stabilità del Governo; variazione a 4 e 13 settimane; cause recenti) | sì | `check:civic` | sì | no |
| Inglese offline di tutte le schermate nuove (`en-ui-evolution.js`, `en-ui-civic.js`) | sì | `check:evolution-i18n` (nessun testo italiano residuo in ~14.600 testi analizzati) | – | no |

## Non realizzato (dichiarato apertamente)

- **Politici ricorrenti con memoria, ambizioni e liste candidati automatiche**: non implementato.
- **Ciclo di vita di leggi e politiche** (oltre ciò che il gioco già aveva): non esteso.
- **Diplomazia UE**: non ampliata oltre il motore esistente.
- **Vita personale** facoltativa: non implementata.
- **Miglioramenti a formazione del Governo, commissioni, campagne, finanza, proteste**: solo approssimati dal livello civico (gruppi, PA, media, giustizia), non riscritti.
- **Test Lab**: nessuno «sblocco di contenuti» e nessuna data di partenza libera (lo scenario reale fissa il 26 ottobre 2026: il laboratorio può solo far avanzare il tempo); le sequenze del Director si salvano e si cancellano sul server TEST, ma l'elenco delle sequenze salvate è locale.
- **Lingue FR/ES/RU**: **non abilitate**. `AVAILABLE_LANGUAGES` resta `['it','en']` e «In arrivo» rimane: le schermate nuove sono tradotte solo in inglese, quindi non si dichiara completa nessun'altra lingua.
- **Testo del tutorial** per le nuove modalità: non aggiornato.
- **Prove su telefono reale** e revisione visiva a 390 px di tutte le schermate nuove: eseguite solo le misure di scorrimento orizzontale a 1280/390/320 px; gli screenshot a 390 px sono salvati ma non rivisti uno a uno.

## Sicurezza del Test Lab

- Il Worker espone `/api/testlab/*` solo se `TEST_LAB_ENABLED="1"`, variabile presente **soltanto** in `wrangler.test.jsonc`; in produzione le rotte rispondono come se non esistessero. Opzionale `TEST_LAB_ACCOUNTS` (elenco di account ammessi).
- Dati separati: chiavi KV `lab:<utente>:<tipo>:<id>` (scenari e sequenze, limiti di numero e dimensione), mai nelle tabelle dei salvataggi.
- I salvataggi di produzione (PUT e ripristino) **rifiutano** qualsiasi stato con un oggetto `lab` (codice `lab-save`) quando il laboratorio non è abilitato: una partita alterata col laboratorio non può entrare nell'archivio di produzione.
- Limite noto: il flag lato client `__politicandoLab.allowed` serve solo a disegnare i pannelli; alterarlo nel client pubblico può modificare soltanto una carriera locale a giocatore singolo, che il server di produzione non accetta più nell'archivio.
- `worker-testlab.js` non è pubblicato tra gli asset (`.assetsignore`, `check-assets`).

## Identità visiva e movimento (richiesta finale)

Stessa identità (colori, tipografia, componenti del design system) ma composizioni diverse per funzione. Realizzato **solo per le pagine nuove di questo ciclo**; le pagine già esistenti (Partito, Elezioni, Parlamento, Territorio, Finanze, Diplomazia, Media…) non sono state ridisegnate in questo ciclo e restano com'erano.

| Pagina | Composizione | Stato |
|---|---|---|
| Società e istituzioni | «Sala del consiglio»: dispaccio con sigillo e settimane rimaste, mappa dei gruppi (rapporto ostile↔alleato, forza come dimensione del segno), radar del benessere a 11 domini, tre dossier diversi (sportello della PA con pile di pratiche, «prima pagina» dei media, bilancia della giustizia), registro | codice + browser 1280/390 |
| Cruscotto delle conseguenze | «Terminale»: grafico unico con le tre serie (riuso di `lineChart`), colonna di indicatori con variazione a 4 e 13 settimane, registro delle cause | codice + browser 1280/390 |
| Regime | «Palazzo»: stemma e forma di Stato, bilancia dei poteri (legittimità↔dissenso, apparato↔opposizione, stabilità↔risentimento), organigramma delle istituzioni, decisione come dispaccio, allarme del colpo di Stato | codice + browser 1280/390 |
| Test Lab | «Centrale di controllo»: pannelli tecnici a spia, carattere monospazio, campi scuri | codice + browser 1280 |
| Director Mode | Interfaccia da regia già presente: anteprima 16:9, timeline a momenti, pausa/velocità/ripeti, vista pulita per registrare lo schermo | codice + test (`check:director`) |

Movimento (gerarchia: leggero e veloce nell'interfaccia, articolato negli eventi importanti):
- **Interfaccia** (`src/ui/motion-kit.js`, un solo modulo, nessun duplicato): anelli che si riempiono, numeri che contano, barre che crescono, una volta per pagina e settimana, ~0,7 s; entrate dei pannelli con l'animazione `rise` già esistente; feedback alla pressione dei pulsanti; barre della bilancia e radar con animazione CSS. Solo con «Animazioni dell'interfaccia: Complete»; con «Ridotte», «Disattivate» o `prefers-reduced-motion` non si muove nulla e il markup ha già i valori finali. Verificato da `check:ui-motion` (parziale a metà, valori esatti alla fine, nessun frame residuo, cambio pagina, i tre modi). Nota: il valore predefinito di «Animazioni dell'interfaccia» nel gioco è **Disattivate**, già prima di questo ciclo: l'utente deve attivare «Complete».
- **Scene** (esistenti, riusate): comizi, proteste, dibattiti, conferenze stampa, votazioni in Aula, crisi di Governo, notte elettorale; **nuove** per l'Alternativa: incoronazione, successione, discorso dal balcone, colpo di Stato, ripristino dell'ordine, transizione (Director Mode e pulsante «Rivedi la scena»). Per le nuove meccaniche civiche il pulsante «Anteprima della scena» apre le scene di protesta o dibattito esistenti.
- **Non fatto:** transizioni animate tra pagine oltre a `rise`; animazioni di sondaggi/elezioni/risultati oltre a quelle già presenti (notte elettorale) e agli anelli/numeri animati; nessuna scena dedicata al livello civico (si riusano modelli esistenti).
