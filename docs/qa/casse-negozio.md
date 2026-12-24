# Casse nel Negozio: identificativi, prezzi di prova e condizioni per la vendita

Stato: **vendita spenta**. `CHEST_SALE_AUTHORIZED` è `false` nel catalogo e il Worker rifiuta gli acquisti finché manca `CHEST_SALES_ENABLED`. Sul sito privato di TEST le casse si provano senza pagare (`CHEST_TEST_PURCHASES`). Nessun prodotto è stato creato in Google Play Console o in App Store Connect.

## Che cosa si compra

| Cassa | Identificativo logico | Contenuto | Estrazione |
|---|---|---|---|
| Argento | `politicando_chest_argento` | 1.500 € di fondi e un secondo premio | Sì: 30% capitale politico +6 · 30% preparazione +6 · 20% tesoreria 1.500 € · 20% un oggetto raro non ancora posseduto |
| Tricolore | `politicando_chest_tricolore` | tre oggetti della collezione «Bandiera», i primi tre che mancano | No: i tre oggetti si vedono prima del pagamento |
| Presidenziale | `politicando_chest_presidenziale` | abito «Gran gala» completo, cornice «Alta carica» animata, ambiente «Salone degli specchi» animato | No: sempre questi tre |

Un acquisto verificato vale una sola cassa, scritta sul server prima dell’animazione. Un oggetto già posseduto diventa un buono di fondi (Argento 2.000 €, Tricolore 2.500 €, Presidenziale 4.000 €), detto prima dell’acquisto. Se all’account non resta più nulla da ottenere, l’acquisto non viene proposto.

## Prezzi: ipotesi solo per TEST

Nessun prezzo è scritto nel codice: in vendita arriverebbe dallo store, su TEST arriva dalla variabile `CHEST_TEST_PRICES` ed è etichettato come prova.

| Cassa | Ipotesi | Ragione |
|---|---|---|
| Argento | 0,99 € | è l’unica con un’estrazione e dà soprattutto risorse di carriera che si ottengono anche giocando: deve restare la spesa minima |
| Tricolore | 2,49 € | tre oggetti estetici certi: meno del Pass, che ne dà molti di più in trentuno giorni |
| Presidenziale | 4,99 € | un completo e due oggetti animati che non si trovano altrove: il prezzo più alto resta sotto quello di un Pass con molti più premi |

I tre prezzi vanno approvati dal titolare insieme a quello del Pass: se il Pass costasse meno della Presidenziale, l’offerta migliore andrebbe comunque mostrata per prima.

## Corrispondenza con gli store (da creare solo dopo l’autorizzazione)

| Identificativo logico | Google Play | Apple |
|---|---|---|
| `politicando_chest_argento` | prodotto in-app consumabile, stesso ID | consumabile, stesso ID con il prefisso dell’app se richiesto |
| `politicando_chest_tricolore` | come sopra | come sopra |
| `politicando_chest_presidenziale` | come sopra | come sopra |

## Prima di accendere la vendita

- [ ] Prezzi e prodotti approvati dal titolare
- [ ] Prodotti creati e in stato attivo nei due store, prova con account di test
- [ ] Probabilità della cassa Argento visibili accanto al prezzo nella versione inviata alla revisione (già presenti nella pagina)
- [ ] Questionario sull’età aggiornato: dichiarare «oggetti casuali a pagamento» per la cassa Argento
- [ ] Paesi esclusi decisi: Belgio e Brasile richiedono una scelta esplicita per la cassa Argento
- [ ] Pubblico di destinazione: nessuna fascia sotto i 13 anni, acquisti disattivati per i minori dove richiesto
- [ ] Testi e condizioni di vendita rivisti da un legale
- [ ] Rimborso e revoca provati nei due ambienti di prova

Alternativa più semplice: vendere solo Tricolore e Presidenziale, che non hanno estrazione, e lasciare l’Argento come premio di gioco. Toglie quasi tutte le voci su età e Paesi.

## Regole consultate

Letti soltanto i riassunti dei risultati di ricerca, non i testi integrali: da confermare prima della vendita.

- Google Play chiede di mostrare le probabilità degli oggetti casuali prima dell’acquisto (norme sui pagamenti).
- Apple chiede lo stesso (linea guida 3.1.1).
- PEGI, da giugno 2026: oggetti casuali a pagamento portano la classificazione ad almeno 16 anni.
- Belgio: vietati dal 2018 gli oggetti casuali a pagamento.
- Brasile: vietata la vendita ai minori di 18 anni da marzo 2026.
- Unione europea: proposta di Digital Fairness Act presentata a novembre 2026, non ancora adottata.
