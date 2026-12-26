# Consegna REV4 — Audit, correzioni e completamento (25/12/2026)

| | |
|---|---|
| Ramo | `feature/inmobi-integrazione`, PR n. 8 aperta e **non unita** |
| Commit iniziale | `f450d7f9` (ZIP61) |
| Commit pubblicato su TEST | `b6991777` |
| Versione del gioco | `20261225-9` |
| TEST | https://politicando-test.bianchimatteo657.workers.dev (con password), versione `f7059db2-020c-46bb-9c9d-88f4472ba883` |
| Database di TEST | `politicando-accounts-test`, `cab5333f-c324-4818-98b1-a77dfed32306`, migrazioni fino alla 0035 |
| Production e `main` | **non modificati**: Production è alla versione `393bff42-ef48-46f4-9b7d-da75aa9cae0a` del 07/12/2026; `main` a `7cfc6f67` |

**Stati**: **PASS** provato con Chrome e servizio locale; **BLOCKED** non eseguibile da qui; **DA DECIDERE** spetta al titolare.

Alla richiesta non erano allegate immagini: le schermate segnalate sono state riprodotte sul gioco. Difetti, file, cause e prove sono in `docs/audit-cumulativo.md`.

## 1. Che cosa è cambiato

| Parte | Risultato | Stato |
|---|---|---|
| Casse e Pass | Le pagine dicono che cosa può uscire, senza percentuali. Le probabilità complete compaiono subito prima del pagamento; se non arrivano, lo store non si apre. Importi della Presidenziale interi | PASS |
| «Compra tutto» | Voce propria del Negozio e pagina raggiungibile. Lo store riceve la conferma solo dopo la rilettura di tutti i contenuti. Vendita spenta | PASS; prezzo DA DECIDERE |
| Ruota | Parte subito, rallenta e si ferma sul premio già deciso dal server, con una sola richiesta | PASS |
| Finestra «Grazie» | Una volta per account, due giri extra riscattabili una volta sola e solo in quel giorno | PASS |
| Multiplayer | Si parte sempre dal Consiglio comunale, comune estratto dal server; sfide aperte in testa; menu che si aprono sul telefono | PASS; due persone vere BLOCKED |
| Club | «Crea un club o unisciti a un club», ricerca, inviti, codice, regole, membri in regola; premi di stagione una sola volta | PASS |
| Classifiche | Prima la stagione, poi i club, poi il resto | PASS |
| Logo del partito | Ogni forma ha la sua area sicura: 30 combinazioni senza sbordi | PASS |
| Dirigenti e incarichi | Mandato di due anni, una conferma, proroga, due incarichi al massimo, costo ed effetti prima di confermare | PASS |
| Social | Previsione, risultato e motivo di ogni contenuto; credibilità per tema; critiche senza risposta che diventano un caso | PASS |
| Sfondi del profilo | Ogni immagine ha il suo soggetto, sempre dentro il ritaglio | PASS |
| Immagini Blender | 27 immagini rifatte o nuove con lo stesso schema di luci | PASS |
| Lingue | 288 frasi nuove in inglese, francese, spagnolo e russo | PASS; revisione di madrelingua ancora da fare |
| Video TikTok | Solo pre-produzione: `docs/video/tiktok-pre-produzione.md` | In attesa di approvazione |

Home, struttura del Negozio, premi, livelli del Pass e classifiche personali sono rimasti com'erano.

## 2. Immagini

| Immagine | Difetto | Ora |
|---|---|---|
| Salone delle feste | bandiera europea con sette punti e pieghe sbagliate | dodici stelle in cerchio; il resto della stanza è identico |
| Picchetto d'onore, Cortile d'onore | guardie disegnate a mano, sproporzionate | portone, cortile e guardia in Blender; i movimenti restano guidati dal codice |
| Ingresso dell'aula | ante rettangolari dentro un arco | due mezze ante ad arco che si toccano al centro |
| Reazioni | dita uguali e senza nocche, polso staccato dalla manica | dita affusolate, unghie, polso dentro il polsino; maniche antracite, vino e verde |
| Stanze e aule | bandiere piantate nel muro, quadri vuoti, finestre nere | aste con la base a terra, paesaggi, finestre illuminate |
| Crisi di regime | fasci di luce duri, bandiera tagliata | fasci morbidi, scena intera |
| Sfondi | cupola, frontone e bandiere tagliati | inquadrature e luci rifatte |

Le immagini del registro sono 64, per 1.172 KB in tutto. Ognuna si scarica quando serve; se manca, torna il disegno. Il gioco non usa Blender mentre gira. Sorgenti, script e comandi: `docs/catalogo-asset.md`.

Prima e dopo: `docs/qa/screenshots/rev4/immagini/`. Le altre cartelle di `rev4/` contengono casse, «Compra tutto», finestra e Ruota, Multiplayer, club, lobby, logo, organizzazione e social.

## 3. Prove

Prove mirate, come richiesto. La regressione di 599 suite **non** è stata ripetuta.

| Gruppo | Prove | Esito finale | Tempo dell'ultimo giro |
|---|---|---|---|
| Acquisti e casse | `check-sale-locks` 28, `check-mega-bundle` 77, `check-billing-worker` 55, `check-billing-apple` 38, `check-billing-catalog` 23, `check-billing-client` 67, `check-billing-storekit` 23, `check-odds-gate` 93, `check-chests` 136, `check-pass` 72 | PASS | circa 1 minuto |
| Pagine del Negozio e del Pass | `check-shop-ui` 248, `check-casse-ui` 40, `check-chests-ui` 26, `check-mega-ui` 13, `check-pass-ui` 46, `check-pass-promo` 19, `check-pass-assets` 413 | PASS | circa 4 minuti |
| Ruota e finestra «Grazie» | `check-wheel` 143, `check-wheel-ui` 46, `check-thanks-ui` 38, `check-daily-promo` 53 | PASS | circa 2 minuti |
| Multiplayer, server | `check-mp-timing`, `check-mp-equal-start` 92, `check-mp-career-server` 79, `check-mp-clubs` 32, `check-club-season` 63, `check-mp-lobby` 44, `check-mp-search` 41, `check-season-prizes` 24, `check-mp-profiles`, `check-mp-parity`, `check-mp-page-parity` 315 | PASS | circa 4 minuti |
| Multiplayer, pagine | `check-multiplayer-ui` 236 (149 s), `check-multiplayer-v2-ui` 423 (111 s), `check-mp-social-ui` 117, `check-mp-career-ui` 105, `check-mp-rooms-ui` 40, `check-clubs-ui` 24, `check-mp-lobby-ui`, `check-mp-locks-ui` 18, `check-mp-laws-ui` 26, `check-mp-more-menu` 60 | PASS | circa 10 minuti |
| Partito, staff, persone | `check-party-roles` 53, `check-posts-ui` 26, `check-people-appointments-ui` 12, `check-party-office` 45, `check-party-life`, `check-staff`, `check-staff-audit`, `check-staff-votes`, `check-logo-matrix` 30, `check-sixth-round-ui` 29 | PASS | circa 3 minuti |
| Social, programma, promesse | `check-social` 43, `check-social-ui` 59, `check-program`, `check-promise-tools`, `check-promise-verdict`, `check-promise-feasibility` | PASS | circa 1 minuto |
| Immagini e profilo | `check-profile-focus` 75, `check-assets` 64 immagini, `check-profile-ui` 53, `check-hub-ui` 54, `check-preview` 72, `check-reactions-ui` 61, `check-country-scenes` | PASS | circa 2 minuti |
| Lingue | `check-i18n`, `check-i18n-coverage` (inglese 100 %), `check-i18n-offline`, `check-i18n-languages`, `check-i18n-release`, `check-i18n-late`, `check-i18n-wizard`, audit dell'inglese su due carriere intere (deputato 218 s, comunale 212 s) | PASS | circa 9 minuti |
| Salvataggi e modalità | `check-saves`, `check-save-resilience`, `check-alternative-modes` 126 | PASS | mezzo minuto |
| Pubblicazione | `check-publication`, `check-build-stamp`, `check-d1-schema` 19, `check-load` (184 moduli, 1.451 KB compressi), `check-app-identity`, `check-appodeal`, `check-android` | PASS | 1 minuto |

**Non passate al primo colpo, poi corrette e ripetute da sole**

| Prova | Motivo |
|---|---|
| `check-multiplayer-ui`, `check-multiplayer-v2-ui`, `check-i18n-offline`, `check-i18n-coverage` | testi nuovi senza traduzione, o con il «voi» in francese: tradotti e corretti |
| `check-social` | instabile per colpa della prova: dipendeva dalle notizie della settimana |
| `check-thanks-ui` | contava anche i giri di un altro account di prova |
| `check-sixth-round-ui`, `check-people-appointments-ui` | cercavano un titolo rinominato, o non premevano la conferma nuova |

Nessuna prova saltata (SKIPPED) o scaduta (TIMEOUT) nell'ultimo giro. La regressione completa di 599 suite è quella di ZIP60 e non è stata rifatta.

**Dopo la pubblicazione su TEST**: le tabelle esistenti hanno le stesse righe di prima, salvo le due migrazioni registrate; senza password il sito e le API rispondono 401; Production ha la stessa versione di prima. I sei lavori periodici sono partiti alle 18:30 UTC con la versione nuova e sono finiti senza errori (premi dei club, duelli, partite live, Pass, ricerche, turni).

## 4. BLOCKED: che cosa non si può provare da qui

| Prova | Che cosa serve |
|---|---|
| Due persone sul sito di TEST | la password del sito e due account |
| Due telefoni e due reti | telefoni veri |
| Acquisti, rimborsi e ripristini | prodotti nelle Console e account di prova degli store |
| Premi dei club su una stagione vera | la fine della Stagione 1, il 27/01/2027 |
| AAB e IPA firmati | le firme del titolare |

Le procedure sono in `docs/qa/collaudo-titolare.md`.

## 5. Decisioni aperte

1. **Prezzo di «Compra tutto»**: 29,99 € o 34,99 €. Nessuno dei due è approvato.
2. **Pacchetto Reazioni**: nei documenti compare a 1,49 € e a 2,99 €.
3. **Finestra «Grazie»**: non ha una data di fine, quindi la vede anche chi si registra più avanti.
4. **Regole dei club scelte da me**: 24 ore di attesa dopo l'uscita, inviti validi 14 giorni, ordine a pari punti.
5. **Regole degli incarichi scelte da me**: due per persona, due anni con una conferma, sei mesi di proroga.
6. **Peso dei social scelto da me**: la credibilità per tema sposta quella del programma di 4 punti al massimo.
7. **Orari dei lavori in Production**: con il solo giro notturno i premi arrivano la notte dopo.
8. **Video**: approvazione di concept e testi.

## 6. Tornare indietro

- **Sito**: ripubblicare la versione `207d1362-f35e-4d10-9b52-ac91886068ac` (ZIP61).
- **Database**: le due migrazioni aggiungono solo tabelle, che la versione precedente ignora. Copia completa prima del lavoro: `politicando-accounts-test-20261225-prima-rev4.sql`, 60.681.863 byte, integrità verificata, 109 tabelle uguali a quelle di TEST.
