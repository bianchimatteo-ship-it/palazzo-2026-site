# Casse nel Negozio: identificativi, prezzi di prova e condizioni per la vendita

Stato: **vendita spenta**. `CHEST_SALE_AUTHORIZED` è `false` nel catalogo e il Worker rifiuta gli acquisti finché manca `CHEST_SALES_ENABLED`. Sul sito privato di TEST le casse si provano senza pagare (`CHEST_TEST_PURCHASES`). Nessun prodotto è stato creato in Google Play Console o in App Store Connect.

## Che cosa si compra (contenuti del 26/12/2026)

La tabella vera è `src/data/chests.js`: la legge la pagina prima dell’apertura e la usa il Worker per estrarre. Qui se ne spiega il perché.

| Cassa | Identificativo logico | Sempre | A sorte |
|---|---|---|---|
| Argento | `politicando_chest_argento` | 5.000 € di fondi e, finché ne manca uno, un oggetto Argento che non hai (sei in tutto, stessa probabilità) | un terzo premio: 28% capitale politico +12 · 28% preparazione +12 · 24% tesoreria 5.000 € · 20% un secondo oggetto Argento |
| Tricolore | `politicando_chest_tricolore` | capitale politico 20–30, preparazione 15–25, fondi 12.000–18.000 € | 75% un oggetto bonus della collezione «Bandiera», al massimo uno · 25% nessun bonus |
| Presidenziale | `politicando_chest_presidenziale` | abito «Gran gala» completo, cornice «Alta carica» animata, ambiente «Salone delle Feste» animato, sfondo «Il Colle al tramonto» **e quattro risorse**: capitale +35, preparazione +30, tesoreria 10.000 €, fondi 20.000 € | 75% un oggetto bonus della collezione «Colle», al massimo uno · 25% nessun bonus |

Un acquisto verificato vale una sola cassa, scritta sul server prima dell’animazione. Le due casse Tricolore del Pass (livelli 24 e 28) non estraggono nulla: danno i tre oggetti dichiarati dal loro livello.

Quando all’Argento mancano meno di due oggetti, il 20% dell’oggetto passa alle risorse: 35% capitale, 35% preparazione, 30% tesoreria. Se una famiglia di bonus è completa, la sua quota va alle altre: il totale resta 75%.

## Se l’oggetto è già tuo

Niente si ripete e niente si perde: al suo posto arriva un buono, detto prima dell’apertura e mostrato nel risultato.

| Cassa | Buono | Perché questo valore |
|---|---:|---|
| Argento, collezione completa | 2.500 € | metà della parte garantita: la cassa resta conveniente, ma non più di quando dava un oggetto |
| Tricolore, tutti i bonus presi | 2.500 € | è solo il bonus a mancare: le tre risorse arrivano comunque |
| Presidenziale, per ogni pezzo | abito: capitale +12 · cornice: preparazione +12 · ambiente: tesoreria 5.000 € · sfondo: 5.000 € di fondi | mai quattro buoni di fondi: ogni pezzo già tuo diventa una risorsa diversa, oltre alle quattro sempre garantite |

## Da dove vengono i numeri

- **Capitale politico 20–30**: scelto dal titolare.
- **Preparazione 15–25**: un quinto in meno, perché giocando cresce a metà della velocità del capitale.
- **Fondi 12.000–18.000 €**: una Tricolore deve valere più di due Argento. Altrimenti il terzo posto della classifica renderebbe meno del quarto.
- **Bonus al 75%**: con sei oggetti divisi in tre famiglie, bastano in media otto casse per averli tutti.

- **Presidenziale (REV5)**: prima, a chi possedeva già i quattro oggetti, dava soltanto fondi. Ora contiene sempre quattro risorse, ciascuna superiore al massimo della Tricolore (capitale 35 contro 30, preparazione 30 contro 25, fondi 20.000 contro 18.000 €, più la tesoreria): è la cassa più importante per tutti, anche alla seconda apertura.

Nella classifica di stagione, le quantità restano quelle decise dal titolare. In fondi, compreso il contenuto medio delle casse, un posto vale circa 55.000 € (1°), 39.250 € (2°), 23.500 € (3°), 17.400 € (4°–7°) e 9.700 € (8°–10°): un posto migliore dà sempre di più.

**Da tenere d’occhio.** L’Argento settimanale ora porta 5.000 €, cioè 9–10 settimane di entrate lorde di chi fa politica in un Comune. È la quantità chiesta dal titolare. All’inizio della carriera pesa molto, dal Parlamento in su poco.

## Prezzi: ipotesi solo per TEST

Nessun prezzo è scritto nel codice: in vendita arriverebbe dallo store, su TEST arriva dalla variabile `CHEST_TEST_PRICES` ed è etichettato come prova.

| Cassa | Ipotesi | Che cosa valutare prima di approvarla |
|---|---|---|
| Argento | 0,99 € | dà almeno 5.000 € di fondi: va confrontata con il pacchetto da 6.000 €, che è già in vendita |
| Tricolore | 1,99 € | dà 12.000–18.000 € più altre due risorse: va confrontata con il pacchetto da 15.000 € |
| Presidenziale | 3,49 € | quattro oggetti che non si trovano altrove e quattro risorse: costa meno del Pass (3,99 €), che ha molti più premi |

Prezzi del listino indicato dal titolare il 26/12/2026. **Da valutare prima di vendere**: la Tricolore costa quanto il pacchetto da 15.000 € e contiene di solito gli stessi fondi più altre due risorse; la Presidenziale costa meno del pacchetto da 40.000 €. I due pacchetti di fondi restano utili solo a chi vuole una quantità certa.

## Corrispondenza con gli store (da creare solo dopo l’autorizzazione)

| Identificativo logico | Google Play | Apple |
|---|---|---|
| `politicando_chest_argento` | prodotto in-app consumabile, stesso ID | consumabile, stesso ID con il prefisso dell’app se richiesto |
| `politicando_chest_tricolore` | come sopra | come sopra |
| `politicando_chest_presidenziale` | come sopra | come sopra |

## Prima di accendere la vendita

- [ ] Prezzi e prodotti approvati dal titolare
- [ ] Prodotti creati e in stato attivo nei due store, prova con account di test
- [ ] Probabilità di tutte e tre le casse visibili prima del pagamento nella versione inviata alla revisione (già presenti nella pagina)
- [ ] Questionario sull’età aggiornato: dichiarare «oggetti casuali a pagamento»: ora vale per tutte e tre le casse
- [ ] Paesi esclusi decisi: Belgio e Brasile richiedono una scelta esplicita per tutte e tre le casse
- [ ] Pubblico di destinazione: nessuna fascia sotto i 13 anni, acquisti disattivati per i minori dove richiesto
- [ ] Testi e condizioni di vendita rivisti da un legale
- [ ] Rimborso e revoca provati nei due ambienti di prova

Alternativa più semplice: vendere le casse senza estrazione, con un contenuto fisso dichiarato, e lasciare a sorte solo quelle che si vincono giocando. Oggi non è più possibile per Tricolore e Presidenziale così come sono, perché il bonus è a sorte. È una scelta del titolare.

## Regole consultate

Letti soltanto i riassunti dei risultati di ricerca, non i testi integrali: da confermare prima della vendita.

- Google Play chiede di mostrare le probabilità degli oggetti casuali prima dell’acquisto (norme sui pagamenti).
- Apple chiede lo stesso (linea guida 3.1.1).
- PEGI, da giugno 2026: oggetti casuali a pagamento portano la classificazione ad almeno 16 anni.
- Belgio: vietati dal 2018 gli oggetti casuali a pagamento.
- Brasile: vietata la vendita ai minori di 18 anni da marzo 2026.
- Unione europea: proposta di Digital Fairness Act presentata a novembre 2026, non ancora adottata.

## Dal negozio all'apertura (REV5)

1. **Scheda della cassa**: categorie di premi, esempi con immagine, contenuto sempre garantito. Nessuna percentuale.
2. **Riepilogo prima di pagare** (`src/ui/wheel-odds.js`): tutte le probabilità, lette dal server. Senza riepilogo l'acquisto non parte.
3. **Consegna**: la cassa si scrive nel Deposito del server solo dopo la verifica della ricevuta.
4. **Apertura automatica**: dopo la consegna confermata la cassa si apre da sola con la sua animazione (`src/ui/chest-scene.js`). Non c'è una seconda estrazione: la scena mostra l'esito già scritto.
5. **Interruzione**: se la pagina si chiude o la rete cade, la cassa resta nel Deposito e si apre da lì, con lo stesso contenuto.
6. **Movimento ridotto**: il contenuto compare subito, senza animazione.

Prove: `check-chests`, `check-odds-gate`, `check-chests-ui`.
