# Audit cumulativo

Difetti confermati sul codice, dal più recente. Per ognuno: dove, perché, come è stato corretto, quale prova lo copre. Le consegne complete sono in `docs/qa/consegna-zip*.md`.

## ZIP61 (25/12/2026)

### Difetti del server segnalati nella richiesta (§7): tutti confermati

| N. | File e funzione | Causa | Correzione | Prova |
|---|---|---|---|---|
| 7.1 | `worker-mp-career.js`, `sweepCareers` | leggeva le prime 12 partite per scadenza senza contare le pause: dodici partite in pausa bloccavano quelle davvero scadute | tabella `mp_room_due` con il prossimo istante utile di ogni partita (`nextDue`, `noteDue`); attesa crescente per chi dà errore | `check-mp-recovery`: sedici partite in pausa davanti a una scaduta |
| 7.2 | `worker-mp-career.js`, `turnOf`; `0032` | le partite aperte prima della 0032 non avevano righe in `mp_room_turns`: il turno ripartiva a ogni mossa | la riga si crea alla prima lettura; la migrazione 0033 la aggiunge dove manca | `check-mp-recovery`, `check-d1-schema` |
| 7.3 | `worker-mp-career.js`, `startRoom` e `runSeat` | due gruppi di scritture: fermandosi in mezzo restava una partita cominciata a metà o una settimana chiusa due volte | un solo gruppo, con una condizione sulla revisione in ogni istruzione | `check-mp-recovery`: interruzione fra le scritture, tre richieste insieme |
| 7.4 | `conclude`, `rate` (`worker-mp-career.js`), `advanceCup` (`worker-mp-clubs.js`), `afterMatchFinished` (`worker-mp-social.js`) | risultato scritto, classifica o coppa no; ripetere assegnava punti due volte | `mp_room_endings` e `finalise`: conti calcolati prima, scritti insieme, ripetibili | `check-mp-recovery`, `check-mp-clubs`, `check-multiplayer-integrity` |
| 7.5 | `worker.js`, `scheduled`; `worker-admin.js` | si registrava l'inizio come se fosse la fine; errori ignorati | `worker-jobs.js`, `runJob`: inizio, fine, durata, errore; tabella in `/admin` | `check-cron`, `check-admin-area` |
| 7.6 | `worker-wheel.js`, `activateWheelDay` | l'attivazione ignorava il numero della richiesta: due richieste, due gettoni consumati | `activateForRequest` e `wheel_activations` | `check-wheel` |
| 7.7 | `worker-wheel.js` | nessun limite di un acquisto al giorno | `wheel_purchase_days`, chiave unica account e giorno | `check-wheel` |
| 7.8 | `worker-mp-career.js`, pausa Live | la pausa si contava per giocatore, non per partita: due richieste insieme allungavano due volte | una pausa per partita, assegnata con una condizione sull'orologio | `check-mp-recovery`: due richieste insieme, una passa |
| 7.9 | `scripts/lib/browser.mjs` | porte già diverse da ZIP60, ma nessun limite di tempo su risposta, pagina e durata della prova | limiti per avvio, risposta, pagina e prova intera; allo scadere codice 124 e parola TIMEOUT | `check-browser-limits` |

### Altri difetti trovati durante il lavoro

| Dove | Difetto | Correzione | Prova |
|---|---|---|---|
| `src/core/mp-engine.js`, `reachElection`, `equalStart` | circa una partenza Live su dieci era rifiutata («partenza non uguale»): in un solo Paese il governo cadeva durante la vigilia, oppure i partiti superavano il 100 % e il sondaggio cambiava di 0,1 | vigilia rigiocata con un altro sorteggio; consensi sempre a 100 | `check-mp-equal-start`: otto partenze di fila. A parte, 128 partenze di fila senza rifiuti |
| `worker-mp-social.js`, `afterMatchFinished` | punti dei duelli e avanzamento dei tornei interrotti a metà | un solo gruppo di scritture; il giro periodico riprende | `check-mp-recovery` |
| `worker-mp-clubs.js` | un accoppiamento di coppa interrotto restava fermo | passi ripetibili | `check-mp-clubs` |
| `/api/mp/open` | mostrava anche le partite di giocatori bloccati | filtro sul server | `check-mp-lobby` |
| Negozio, Pass Premium | il percorso contiene una cassa a sorpresa (livello 18) e le probabilità non erano dette prima del pagamento | «Vedi le probabilità» accanto alle offerte del Premium (`hub-pass.js`) | `check-pass-ui` |
| Modalità con la Corona | pagina, percorso, elezioni, agenda e poteri del Quirinale presenti in un regno | tolti dove c'è un sovrano (`game-modes.js`, `roles.js`, `store.js`, `agenda-engine.js`) | `check-alternative-modes` |
| Uscita dal Multiplayer | si tornava a una pagina diversa da quella scelta | si va alla pagina scelta | `check-mp-pages-ui` |
| Creazione del partito | pannello stretto in un terzo della pagina; forma «goccia» del logo tagliata | impaginazione e tracciato corretti | `check-party-logo`, `check-party-founding-career` |
| `scripts/census-i18n.mjs` | il lettore dei testi perdeva il filo sulle espressioni regolari dentro i modelli e non vedeva tre testi | lettore corretto, testi tradotti | `check-i18n-coverage` |
| Diplomazia, incarichi | icone in mezzo alle frasi e una nota fra parentesi impedivano la traduzione | testi composti a parti intere | `check-i18n-audit`, `check-evolution-i18n` |
| Negozio, menu | l'icona «Fondi» aveva perso il suo riquadro | stesso riquadro delle altre | `check-shop-ui`, immagine |

### Segnalazioni non confermate

| Segnalazione | Che cosa si è visto |
|---|---|
| segnaposto `@@DEPLOY@@` nella consegna ZIP60 | già sostituito prima di questo lavoro: nessun `@@` nei documenti |
| «Parlamento entra tre volte» (`check-page-entry`) | la pagina ridisegnata riprende dallo stesso istante: la prova contava gli eventi, ora conta i riavvii veri |

## Consegne precedenti

| Consegna | Rapporto |
|---|---|
| ZIP60 (25/12/2026) | `docs/qa/consegna-zip60.md` |
| ZIP59 (25/12/2026) | `docs/qa/consegna-zip59.md` |
| Fino al 24/12/2026 | `docs/qa/master-upgrade-2026-12.md`, `docs/audit-finale.md` |
