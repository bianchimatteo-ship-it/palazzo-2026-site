# Consegna ZIP60 — Master Upgrade (25/12/2026)

Confronto con ZIP59 (commit `5df3072d`, timbro `20261225-3`). Timbro di questa consegna: `20261225-6`. Ramo `feature/inmobi-integrazione`, PR n. 8 aperta e **non unita**.

**Come leggere gli stati**

| Sigla | Stato |
|---|---|
| **A** | COMPLETATO E VERIFICATO (Chrome e servizio locale, con account e dati di prova) |
| **B** | IMPLEMENTATO, MA NON VERIFICATO SU DISPOSITIVO REALE |
| **C** | PREDISPOSTO, MA IN ATTESA DI CONFIGURAZIONE ESTERNA |
| **D** | NON COMPLETATO |

Acquisti reali, pubblicità, notifiche push e partite Live fra due telefoni **non sono stati provati**: non ho store, telefoni né chiavi.

## 1. Modifiche grafiche

| Parte | Che cosa è cambiato | Stato |
|---|---|---|
| Colori | Antracite originale (`--panel`, `--panel-2`, `--panel-3`), oro `#C4A66A`, verde istituzionale, tricolore. Tolti i fondi marroni e blu da ricompense, Pass, deposito, Negozio e Multiplayer | A |
| Pulsanti | Oro pieno per l'azione principale, verde con bordo oro e tricolore solo per l'azione di pagina (compreso «Apri il Pass») | A |
| Profilo e Premi | Identità in alto, livello, numeri, collegamenti; premi divisi per stato e per provenienza | A |
| Trattative | Numeri veri della settimana, a chi tocca muovere, conseguenze scritte prima di confermare | A |
| Organizzazione, Segreteria | Sezioni che si aprono su telefono, con un riassunto quando sono chiuse; su desktop restano aperte | A |
| Diplomazia | Nuova gerarchia, bandiere, conferme e risposte leggibili anche a 320 px | A |
| Carta del territorio | Due menu, argomento e tipo di dato, al posto della fila di filtri; stessi dati e stessi conteggi | A |
| Home | Invariata, con la sola scheda «Ruota e ricompense» in più | A |

Come chiesto il 25/12, il Negozio conserva struttura, schede e proporzioni di prima: sono stati corretti solo i difetti segnalati.

**Blender 5.3.1** è servito per le due cornici della ruota, il gettone e le quattro illustrazioni dei premi. Sorgenti: `art/blender/ruota.py`, `ruota-cornice.blend`, `ruota-cornice-argento.blend`; risultato: sette immagini `.webp` in `src/art/`. Il gioco non dipende da Blender. Medaglie, Frecce e reazioni sono rimaste in SVG: pesano meno e si leggono meglio in piccolo.

```
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P art/blender/ruota.py -- <cartella>
python3 scripts/build-ruota.py <cartella>
```

## 2. Negozio

| Voce | Stato |
|---|---|
| Descrizioni delle casse intere a ogni larghezza; Cassa Tricolore consigliata | A |
| Archivio, Fondi e Ad-Free con i fondi originali, il prodotto consigliato in evidenza e la durata | A |
| Prezzi solo dallo store; se il prodotto non esiste si legge «Non disponibile» | A |
| ID, acquisti già fatti, diritti, ripristino, verifica sul server: invariati | A |
| `CHEST_SALE_AUTHORIZED` e `MODES_SALE_AUTHORIZED`: spente come prima | A |
| Acquisto vero su telefono | C |

## 3. Ricompense

| Regola | Stato |
|---|---|
| Un giro gratuito al giorno per account, da mezzanotte a mezzanotte (Europe/Rome, ora legale compresa) | A |
| Giornata Premium: quattro giri in più nello stesso giorno; i non usati scadono a mezzanotte | A |
| L'esito lo decide il server; ripetere la richiesta restituisce lo stesso premio | A |
| Raddoppio con video: una volta, solo per il giro gratuito. I giri Premium non si raddoppiano mai | A per la regola, B per il video vero |
| Quattordici premi per ruota, probabilità uguali per tutti (tabelle in `docs/ruota-politicando.md`) | A |
| Vendita della giornata Premium (`politicando_wheel_day`) | C |

La pagina della ruota non mostra percentuali, come chiesto. Le probabilità compaiono prima dell'acquisto, perché gli store lo richiedono.

## 4. Mega Bundle «Compra tutto»

| Voce | Valore | Stato |
|---|---|---|
| Prodotto | `politicando_mega_bundle` | C |
| Contenuto | Pass Premium della Stagione 1, una giornata di Ruota Premium, 100.000 € di fondi personali, un anno di Ad-Free, Guardaroba e Accessori, Pacchetto Reazioni, una cassa Argento, una Tricolore, una Presidenziale, Archivio Plus, Monarchia assoluta, Crisi di regime | A |
| Consegna | Tutto o niente, una sola volta, anche se la verifica si ripete | A |
| Chi possiede già una parte | Non può comprarlo: non paga due volte | A |
| Vendita | Spenta: servono `MEGA_SALE_AUTHORIZED` nel catalogo e `MEGA_SALES_ENABLED` sul Worker. Non accende casse e modalità da sole | C |
| Prezzo | Nessuno: va deciso dal titolare. Nel gioco non compaiono sconti o prezzi barrati | C |

## 5. Stagione 1

Inizio `2026-12-27T22:59:00.000Z` (27/12/2026, 23:59 a Roma), fine `2027-01-27T22:59:00.000Z` (27/01/2027, 23:59). Le stesse date nel gioco (`src/data/season-clock.js`), sul server e nel database (`0030`). 31 giorni, 30 livelli Premium e 15 Free invariati. **A**

## 6. Social

Cinque aree: Piazza, Visione, Comunità, Profilo, Condividi. Quattro numeri della carriera, contenuti rimasti nella settimana, filtri per argomento, andamento dei propri contenuti, video che proseguono, gruppi. Follower, visualizzazioni e reazioni restano distinti dal consenso elettorale. Il gioco non pubblica niente fuori da solo. **A**; la condivisione dal telefono è **B**.

## 7. Animazioni

| Parte | Che cosa è cambiato | Stato |
|---|---|---|
| 23 reazioni | Si muovono in chat, partita, Negozio, profilo; dopo un aggiornamento della pagina riprendono da dov'erano; un tocco le fa rivedere | A |
| Medaglie | Simbolo più grande e in rilievo, contrasto minimo misurato 6,6 a 1. ID, requisiti e premi identici | A |
| Frecce Tricolori | Nove aerei, ogni scia legata al suo | A |
| Società e cerimonie | Le scene non ripartono dopo un aggiornamento, ognuno resta dal suo lato, le barre si riempiono quando si vedono | A |
| Movimento ridotto | Rispettato ovunque | A |
| Fluidità su un telefono vero | | B |

## 8. Multiplayer

| Regola | Stato |
|---|---|
| Una partita dura al massimo 60 giorni, pause comprese | A |
| Con i propri tempi: 7 giorni per ogni settimana, contati per ciascun giocatore. Poi la chiude lo staff, solo per chi è in ritardo | A |
| Pause: due per partita, da 12 a 72 ore, annunciate 6 ore prima. Le ore di assenza di più giocatori non si sommano | A |
| Live: la settimana si chiude da sola allo scadere, anche se nessuno guarda la pagina; chi si ricollega ritrova il punto | A in locale, B fra due telefoni |
| Il dibattito finisce sempre dentro la sua settimana | A |
| Scenari: serve la propria modalità, anche con un invito o una richiesta manipolata | A |
| Fine partita, risultati, classifiche separate per regole | A |
| Parità con la carriera | 100 attività su 100, 32 pagine. **A** |

**Dove è attivo**

| | Nel codice | TEST | Production |
|---|---|---|---|
| Il gioco sul web (`GAME_WEB`) | sì | acceso | spento: 404 |
| Multiplayer (`MULTIPLAYER_ENABLED`) | sì | acceso | spento |
| Ruota (`WHEEL_ENABLED`) | sì | acceso | spento |
| Lavori periodici | sì | ogni 15 minuti e ogni minuto (Live) | una volta al giorno |

Per aprire il Multiplayer in Production servono `MULTIPLAYER_ENABLED`, le migrazioni fino a `0032` e i due lavori periodici in più (`docs/lavori-periodici.md`). Senza quello ogni minuto una settimana Live scaduta si chiude solo quando un giocatore torna. Nulla di questo è stato attivato.

## 9. Mobile

| Pagine | Larghezze | Esito |
|---|---|---|
| Ruota, Ricompense, Deposito premi, Pass, Profilo, Traguardi, Negozio (ogni sezione) | 320, 360, 390, 430, 768, 1024, 1280 | nessun difetto |
| Social, Trattative, Partito, Diplomazia, Territori, Società, Panoramica in italiano, inglese, francese | le stesse | nessun difetto |
| Le stesse in russo | le stesse | 2 px di eccesso in due pagine a 320 px, corretti: nessun difetto |
| Multiplayer: accessi, regole, sfida, chat | 320, 390, 1280 | nessun difetto |

Controllati: scorrimento di lato, testi tagliati, pulsanti sotto 44 px, elementi sovrapposti, fondi blu o marroni. Tutto in Chrome con dimensioni da telefono: **B** sui dispositivi veri.

## 10. Test

Regressione completa: 599 comandi, uno per suite, ognuno con i suoi controlli (219 nel browser, quattro alla volta; 380 di solo codice, due alla volta). Durata del lavoro utile: 72 minuti, dalle 09:51 alle 11:03 del 25/12/2026; dominano due simulazioni di anni di carriera (33 e 31 minuti).

| Esito del primo giro | Suite |
|---|---|
| Passate | 584 |
| Non passate | 15 |

Le 15 suite, una per una:

| Suite | Motivo | Ora |
|---|---|---|
| check-lost-game-ui | bloccata: due browser di prova sulla stessa porta; chiusa a mano dopo 65 minuti | passa, 53 controlli |
| check-logo-catalog | porta già occupata da un'altra prova | passa |
| check-weekly-report-safe-area | tempo scaduto due volte con il computer carico | passa |
| check-simulation | in un giro è mancato un evento atteso; causa non accertata | passa in tutte le sette ripetizioni |
| check-government-layout | difetto vero: quattro scritte da 11 px a 320 px | corretto, passa |
| check-dashboards-english, check-language-live, check-i18n-audit | difetto vero: tre testi rimasti in italiano | corretti, passano |
| check-start-screen, check-first-run, check-membership-ops, check-season-history | la prova descriveva regole precedenti (voce Ricompense, ruota, schede del Partito, date della Stagione 1) | aspettativa aggiornata, passano |
| check-app-identity, check-appodeal | valgono solo nella cartella principale | passano lì |
| check-published-site | richiede la password del sito | SKIPPED |

Per evitare altri blocchi, ogni browser di prova sceglie ora una porta propria e una prova che perde il suo browser si ferma con un errore.

Riverifica sul codice finale, versione 20261225-6: le 34 suite toccate dalle correzioni sono state ripetute. Due non sono passate al primo colpo:

- `check-widths` ha trovato un difetto introdotto da una correzione (numeri della legenda del Partito a capo a 320 px): corretto nella versione 20261225-6, poi 4 × 198 pagine e schede da 320 a 1440 px senza difetti;
- `check-lost-game-ui` perde un controllo quando il computer è carico; da sola passa, tre volte su tre.

Dopo l'ultima correzione sono state ripetute le suite di impaginazione, larghezze, risposta agli schermi, Partito, cruscotti in inglese, schermata iniziale e partita persa, più i controlli di pubblicazione: tutte passate. Le altre non sono state ripetute sulla versione 20261225-6, che cambia solo una regola di stile e il numero di versione.

## 11. File modificati

| Gruppo | File principali |
|---|---|
| Ruota | `src/data/wheel.js`, `worker-wheel.js`, `src/ui/hub-rewards.js`, `wheel-odds.js`, `wheel-service.js` |
| Mega Bundle | `worker-bundle.js`, `src/ui/shop-mega.js`, `src/data/billing-catalog.js`, `worker-billing.js` |
| Account e premi | `src/ui/hub-controller.js`, `hub-deposit.js`, `hub-profile.js`, `src/hub.css` |
| Negozio | `src/ui/shop-controller.js`, `src/shop.css`, `src/shop-pages.css` |
| Carriera | `social-page.js`, `talks-view.js`, `organization-mode.js`, `party-office-view.js`, `diplomacy-view.js`, `src/sections.css` |
| Animazioni | `reaction-play.js`, `motion-kit.js`, `medal-art.js`, `prize-art.js` |
| Multiplayer | `worker-mp-career.js`, `src/data/match-rules.js`, `mp-career.js`, `mp-chat.js`, `match-talk.js`, `src/multiplayer.css` |
| Lingue | `src/data/i18n/en-ui-zip55.js`, `essential-zip56.js`: circa 290 testi nuovi in quattro lingue |
| Database | `0030_season_one_final_dates.sql`, `0031_wheel_and_bundle.sql`, `0032_multiplayer_turns.sql` |
| Prove nuove | `check-wheel`, `check-wheel-ui`, `check-mega-bundle`, `check-mega-ui`, `check-rewards-mobile`, `check-management-ui`, `check-country-motion-ui`, `check-reactions-ui`, `check-medals`, `check-mp-timing`, `check-mp-locks-ui` |

Le altre differenze sono quasi tutte il numero di versione nelle righe di importazione.

## 12. Dipendenze esterne

1. **Prodotti da creare negli store**: `politicando_wheel_day`, `politicando_mega_bundle`, `politicando_complete_bundle`, `politicando_reactions_pack`, Pass Premium. Poi va ripubblicato il verificatore di Google.
2. **Prezzi**: giornata della ruota, Mega Bundle, Pass, reazioni (1,49 € o 2,99 €).
3. **Questionari sull'età**: dichiarare gli acquisti con premi casuali (casse, ruota, Mega Bundle).
4. **Vendita** di casse, modalità e Mega Bundle: decisione e verifica legale.
5. **Prima di unire in `main`**: le quattro variabili di Google Play e il comando delle build dei rami su Cloudflare (`docs/qa/build-cloudflare.md`).
6. **Production**: lavori periodici per il Multiplayer.
7. **TEST**: `ADMIN_SETUP_CODE` e i due account di prova.
8. Chiavi per notifiche e firme delle app; punti legali aperti (`docs/legale-lista-titolare.md`).

## 13. Rischi residui

| Rischio | Stato |
|---|---|
| Nessuna partita Live fra due telefoni e due reti | B: da fare prima del lancio |
| Tempo di calcolo del server per una settimana di carriera non misurato sul server vero; col piano gratuito di Cloudflare il limite è basso | B |
| Acquisti, ripristino, rimborsi, annunci e notifiche mai provati dal vero | C |
| Francese, spagnolo e russo non riletti da madrelingua | B |
| AAB e IPA firmati non generati in questa consegna | D |
| Le date delle stagioni dopo la prima vanno decise; l'abbonamento dice «Ogni due mesi», la stagione dura 31 giorni | C |

## Stato di TEST e Production

| | TEST | Production |
|---|---|---|
| Versione del server | `9e593684-2cd6-4c3f-854c-9ba3a2cfc36d`, codice `de083c03` | `393bff42-ef48-46f4-9b7d-da75aa9cae0a` del 07/12/2026: invariata |
| Versione del gioco | 20261225-6 | invariata |
| Database | migrazioni fino alla 0032 | non toccato |

**Prima del deploy**: copia del database in `backup-politicando-test/politicando-accounts-test-20261225-prima-zip60.sql`; righe identiche fra copia e database in tutte le 99 tabelle; migrazioni provate due volte sulla copia.

**Migrazioni**: 0031 e 0032 creano quattro tabelle vuote (`wheel_days`, `wheel_spins`, `bundle_deliveries`, `mp_room_turns`). La 0030 non aveva righe da spostare ed è stata solo registrata. Secondo controllo: nessuna istruzione mancante.

**Dati**: dopo il deploy il numero di righe è uguale in tutte le tabelle che esistevano; cambia solo il registro delle migrazioni, da 29 a 32.

**Accesso**: senza password il sito risponde 401 su pagine, codice e servizi. Le pagine dietro la password non sono state aperte sul sito: vanno viste da chi la possiede.

**Lavori periodici sul server**: osservati il 25/12/2026 dalle 12:15 alle 12:21. Giro ogni quarto d'ora: riuscito, 20 ms di calcolo. Giro ogni minuto: cinque su cinque riusciti, da 0 a 4 ms di calcolo. Nessun errore. Il costo con molte partite Live aperte non è misurato.

**Per tornare indietro**: `npx wrangler@4 rollback e53a5ee1-62c0-4c76-9586-8d2a80a069b0 --name politicando-test`. Le tabelle nuove possono restare: la versione precedente non le usa.

## Nota di coerenza (ZIP61, 25/12/2026)

- Il primo giro ha dato 584 suite passate su 599. Le altre 15 sono spiegate una per una; `check-published-site` resta **SKIPPED** perché serve la password.
- Sul codice corretto sono state ripetute 34 suite, sulla versione `20261225-5`; sulla `20261225-6` solo quelle di impaginazione e pubblicazione. Le 599 suite **non** sono state ripetute sulla versione finale.
- Il segnaposto del deploy era già stato sostituito con i dati veri: TEST `9e593684-2cd6-4c3f-854c-9ba3a2cfc36d`, Production invariata.
- Questa consegna è superata da `docs/qa/consegna-zip61.md`.
