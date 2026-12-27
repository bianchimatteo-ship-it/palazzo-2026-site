# Copertura delle cinque lingue (ZIP58, 24/12/2026)

L'inglese è completo: ogni frase del dizionario ha la sua traduzione e le prove non trovano italiano nelle pagine. Per francese, spagnolo e russo la misura si fa sui testi **davvero mostrati**: si gioca (cinque livelli di carriera, due esiti ciascuno, Multiplayer, account, Negozio, casse, Pass, salvataggi, nuova partita), si raccolgono i testi a schermo e si chiede la traduzione al solo libro locale, **senza DeepL**.

| Gruppo | Testi diversi | Francese | Spagnolo | Russo |
|---|---|---|---|---|
| Carriera (comunale, provinciale, regionale, deputato, europeo) | 6.148 | 98,2% | 96,0% | 98,9% |
| Multiplayer, chat, amici, sfide | 2.566 | 98,2% | 96,6% | 98,6% |
| Nuova partita e modalità | 2.090 | 98,8% | 97,8% | 99,4% |
| Pass, storico delle stagioni, premi di benvenuto | 2.162 | 99,3% | 98,1% | 99,7% |
| Profilo e deposito premi | 844 | 98,8% | 97,0% | 99,8% |
| Salvataggi | 1.711 | 99,6% | 98,7% | 99,9% |
| Negozio | 400 | 98,8% | 97,5% | 99,5% |
| Casse | 371 | 98,7% | 97,3% | 100% |
| Area amministrativa (`/admin`) | tutti | 100% | 100% | 100% |

Che cosa resta: nomi propri (partiti, giornali, persone, sigle delle regioni), parole uguali nelle due lingue («Parlamento», «Calendario», «Candidatura» in spagnolo) e i titoli ufficiali degli atti, che non si traducono. La percentuale li conta come non tradotti perché il testo non cambia: per questo lo spagnolo sembra più basso.

Prima di questo intervento le frasi tradotte sul posto erano circa il 48%. Sono state scritte a mano circa 4.600 frasi per lingua. Si dà del «tu» in tutte le lingue.

`check-i18n-coverage` stampa anche una seconda misura, molto più bassa (14%): confronta il libro con **tutte** le 38.930 frasi del dizionario italiano, comprese quelle di notizie e cronache generate, che restano tradotte su richiesta.

## Che cosa resta su richiesta

I testi lunghi generati giocando (articoli, cronache, dichiarazioni) che il libro non conosce si chiedono al servizio di traduzione, frase per frase, senza nomi né numeri. Senza rete, senza chiave o a limite raggiunto la frase resta in italiano intera, mai a metà.

## Prove

| Prova | Che cosa dimostra | Esito |
|---|---|---|
| `check-language-live` in otto parti (comunale e deputato) | cambio lingua durante la partita, 143 schermate, andata e ritorno | PASS |
| `check-language-flow`, `check-language-menu` | scelta iniziale, menu, scelta conservata, richiesta una volta sola, senza rete | PASS |
| `check-i18n-offline` | dizionario completo senza rete, quota esaurita, riavvio | PASS |
| `check-i18n-auto` | servizio di traduzione con un provider finto: modelli anonimi, limiti, cache | PASS (simulata) |
| traduzione vera con DeepL sul sito di prova | — | BLOCKED: il sito è protetto da password e la prova consuma la quota del titolare |
| `check-admin-area` | area amministrativa in cinque lingue | PASS |

## REV5 (26/12/2026)

Aggiunte circa 300 frasi in inglese, francese, spagnolo e russo: Ruota, casse, club, obiettivo della settimana, sondaggi per tipo di voto, ballottaggi, testi social, pagine vuote del Multiplayer, iniziative del partito. `check-i18n-offline` non trova frasi mancanti né inglese con parole italiane dentro.

**Da far rileggere a un madrelingua** (francese, spagnolo, russo):

| Gruppo | File |
|---|---|
| Testi social pronti: aperture, fatti e chiusure per tipo e tono | `src/data/i18n/essential-zip56.js`, frasi di `MY_DRAFTS`, `DRAFT_FACTS`, `DRAFT_ENDS` in `social-rules.js` |
| Sondaggi e ballottaggi: «turno unico», «lista collegata», «apparentamento» | stesse righe di `vote-types-view.js` e `campaign-engine.js` |
| Club: richieste, tappe, regole dei premi | frasi di `mp-clubs.js` |
| Probabilità e condizioni delle casse, che gli store leggono | frasi di `shop-chests.js` e `prize-view.js` |

Restano su richiesta circa 110 frasi rare della carriera giocata dentro il Multiplayer: senza rete si leggono intere in italiano.

## REV7 (27/12/2026)

- Nuova passata sulle pagine che la misura precedente non apriva: vita personale (accesa), attuazione delle leggi, organizzazione del partito, iniziative, campagna, guida, Comune, Provincia, Regione, ufficio del sindaco.
- Aggiunte a mano circa 1.800 frasi per lingua in `src/data/i18n/essential-zip56.js`; inglese completo (42.711 su 42.711).
- Dopo la passata, su 8.333 testi raccolti a video restano in italiano solo nomi propri, testate e titoli ufficiali delle leggi, in francese, spagnolo e russo.
- Non coperto: le combinazioni generate giocando a lungo e mai incontrate. Restano su richiesta al servizio di traduzione, e in italiano senza rete.
- Nessuna rilettura di madrelingua: consigliata prima di pubblicare le schede degli store nelle lingue straniere.
