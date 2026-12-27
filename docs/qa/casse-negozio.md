# Casse nel Negozio (stato al 27/12/2026)

**Il codice è completo, la vendita è spenta.** Per aprirla servono due cose che dipendono dal titolare: i prodotti attivi nei due store e `CHEST_SALES_ENABLED="1"` sul Worker di Production («Compra tutto» ha il suo: `MEGA_SALES_ENABLED`). Finché manca una delle due, nessun pagamento parte e nessuna ricevuta consegna qualcosa. Nessun prodotto è stato creato in Play Console o in App Store Connect. Su TEST si prova senza pagare.

## Che cosa contengono

Contenuti in `src/data/chests.js`. Estrazione e probabilità in `worker-chest-odds.js`: **una sola tabella serve sia a estrarre sia a dichiarare**, quindi le due cose non possono essere diverse.

| Cassa | Identificativo | Sempre | A sorte |
|---|---|---|---|
| Argento | `politicando_chest_argento` | 5.000 € di fondi; un oggetto Argento che non hai | quale oggetto (stessa probabilità per ognuno che manca); terzo premio: capitale +12 (28%), preparazione +12 (28%), tesoreria 5.000 € (24%), un secondo oggetto Argento (20%) |
| Tricolore | `politicando_chest_tricolore` | capitale 20–30, preparazione 15–25, fondi 12.000–18.000 €; un oggetto «Bandiera» che non hai | quale oggetto e la quantità negli intervalli |
| Presidenziale | `politicando_chest_presidenziale` | capitale 40–60, preparazione 30–50, tesoreria 15.000–25.000 €, fondi 30.000–50.000 €; **due** oggetti «Colle» diversi che non hai | quali due oggetti e la quantità negli intervalli |

Le percentuali valgono per chi non ha ancora nulla. Per ogni account sono ricalcolate sugli oggetti che possiede. Argento e Tricolore con meno oggetti mancanti, o a collezione completa, danno risorse al posto dell’oggetto.

**Collezione «Colle»**: quattro oggetti (stella, cornice «Torrino del Colle», luci del Colle, titolo). Quando è completa la Presidenziale aggiunge 10.000 € di fondi e 15 di capitale. I quattro oggetti «Palazzo» di prima non si trovano più: chi li ha li conserva e può usarli.

## Dal Negozio all’apertura

1. **Pulsante «Informazioni e probabilità»** su ogni cassa: apre il pannello con contenuto, probabilità per questo account, che cosa succede a collezione completa, premi certi e premi a sorte. Le percentuali non sono nella pagina, stanno solo qui. Le regole di Google e Apple le chiedono **prima** dell’acquisto: per questo il pannello compare da solo prima di ogni pagamento, e non si può saltare.
2. **Preventivo del server**: il client manda soltanto il nome del prodotto. Che cosa possiede l’account lo legge il server. Il preventivo vale 15 minuti. Se nel frattempo cambia qualcosa se ne fa uno nuovo, da confermare di nuovo.
3. **Pagamento** nello store e verifica della ricevuta sul server.
4. **Estrazione alla verifica**, scritta una volta sola (`chest_draws`): chiudere l’app, reinstallare o ripetere la richiesta non cambia il risultato e non lo raddoppia.
5. **Apertura**: si apre da sola dopo la consegna, oppure dal Deposito. Mostra il risultato già scritto.
6. **Rimborso**: la cassa chiusa viene ritirata; quello che era già stato consegnato segue le regole in [acquisti-in-app.md](../acquisti-in-app.md).

## Paesi dove le casse a pagamento restano chiuse

Il Worker non le propone, e non fa il preventivo, a chi si collega da **Brasile** e **Belgio** (`CHEST_CLOSED_COUNTRIES`, valore di partenza `BR,BE`). Vale anche per «Compra tutto», che contiene casse. Le casse vinte giocando restano per tutti.

Non basta da sola: il Paese della connessione si può cambiare. La protezione vera è la **disponibilità per Paese dei prodotti** nei due store, che imposta il titolare.

- Brasile: Google Play riporta che la legge «Digital ECA» vieta le casse nei giochi a cui possono accedere bambini e adolescenti ([requisiti per Paese](https://support.google.com/googleplay/android-developer/answer/6223646?hl=en)).
- Belgio: la pagina di Google letta non ne parla. L’esclusione è prudenziale (posizione dell’autorità belga sui giochi, 2018), da confermare con un professionista.

## Età

- **PEGI**: da ottobre 2026 i giochi già pubblicati solo in digitale con oggetti casuali a pagamento passano a **PEGI 16** ([PEGI](https://pegi.info/news/pegi-updates-age-ratings-existing-games-paid-random-items)); per i nuovi giochi vale da giugno 2026 (fonti di stampa e studi legali, da confermare sul questionario). Oggi il gioco si rivolge a chi ha **almeno 14 anni**: accendere la vendita cambia la classificazione.
- **Apple**: le casse portano la classificazione ad almeno 9+; in Australia 16+, in Brasile 18+ ([valori di Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/)).

Vincere casse giocando non è un «oggetto casuale a pagamento». Lo diventano le tre casse in vendita, «Compra tutto» e il Pass Premium a pagamento, che contiene una Cassa Argento.

## Prezzi

Nel codice non c’è nessun prezzo: arriva dallo store. Su TEST si legge dalla variabile `CHEST_TEST_PRICES`, con la scritta «prezzo di prova». I prezzi li decide il titolare e qui non sono stati toccati.

## Prima di accendere la vendita

- [ ] Prodotti creati e attivi nei due store con gli ID qui sopra, consumabili, con il prezzo del titolare
- [ ] Brasile e Belgio tolti dalla disponibilità di quei prodotti
- [ ] Questionari sull’età rifatti dichiarando gli oggetti casuali a pagamento
- [ ] Scelta del titolare sul pubblico: 14+ senza vendita, oppure 16+ con la vendita
- [ ] Acquisto, consegna, chiusura dell’app durante il pagamento, ripristino e rimborso provati con un account di prova di ogni store
- [ ] Termini aggiornati (oggi dicono, ed è vero, che le casse non sono in vendita) e riletti da un professionista
- [ ] `CHEST_SALES_ENABLED="1"` ed eventualmente `MEGA_SALES_ENABLED="1"` sul Worker di Production

Prove automatiche: `check-chests`, `check-odds-gate`, `check-sale-locks`, `check-chests-ui`, `check-casse-ui`, `check-chest-opening`, `sim-chests`.
