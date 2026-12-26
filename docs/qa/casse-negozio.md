# Casse nel Negozio: identificativi, prezzi di prova e condizioni per la vendita

Stato: **vendita spenta**. `CHEST_SALE_AUTHORIZED` è `false` nel catalogo e il Worker rifiuta gli acquisti finché manca `CHEST_SALES_ENABLED`. Sul sito privato di TEST le casse si provano senza pagare (`CHEST_TEST_PURCHASES`). Nessun prodotto è stato creato in Google Play Console o in App Store Connect.

## Che cosa si compra (contenuti del 26/12/2026)

Che cosa può uscire è scritto in `src/data/chests.js` (gioco e Worker). **Quanto è probabile** ogni premio sta soltanto in `worker-chest-odds.js`: è un file del servizio, non finisce in nessuna versione del gioco e nessuna risposta lo dice. È una scelta del titolare del 26/12/2026.

| Cassa | Identificativo logico | Sempre | Scelto dal servizio |
|---|---|---|---|
| Argento | `politicando_chest_argento` | 5.000 € di fondi e, finché ne manca uno, un oggetto Argento che non hai | quale oggetto, e un terzo premio: capitale politico +12, preparazione +12, tesoreria 5.000 € o un secondo oggetto Argento |
| Tricolore | `politicando_chest_tricolore` | capitale politico 20–30, preparazione 15–25, fondi 12.000–18.000 € e, finché ne manca uno, un oggetto «Bandiera» che non hai | quale oggetto, e la quantità dentro gli intervalli |
| Presidenziale | `politicando_chest_presidenziale` | abito «Gran gala» completo, cornice «Alta carica» animata, ambiente «Salone delle Feste» animato, sfondo «Il Colle al tramonto», capitale +35, preparazione +30, tesoreria 10.000 €, fondi 20.000 € e, finché ne manca uno, un oggetto «Colle» che non hai | quale oggetto «Colle» |

Un acquisto verificato vale una sola cassa, scritta sul server prima dell’animazione. Le due casse Tricolore del Pass (livelli 24 e 28) non estraggono nulla: danno i tre oggetti dichiarati dal loro livello.

## Se l’oggetto è già tuo

Niente si ripete e niente si perde: finché la collezione non è completa esce un oggetto che manca; quando è completa arriva una risorsa, detta prima dell’apertura.

| Cassa | Al posto dell’oggetto |
|---|---|
| Argento, collezione completa | 4.000 € di fondi |
| Tricolore, collezione «Bandiera» completa | 5.000 € di fondi |
| Presidenziale, collezione «Colle» completa | 7.500 € di fondi |
| Presidenziale, per ogni pezzo «Palazzo» già tuo | abito: capitale +12 · cornice: preparazione +12 · ambiente: tesoreria 5.000 € · sfondo: 5.000 € di fondi |

Valore e simulazioni: `docs/qa/casse-valore-premi.md`.

## Da dove vengono i numeri

- **Capitale politico 20–30**: scelto dal titolare.
- **Preparazione 15–25**: un quinto in meno, perché giocando cresce a metà della velocità del capitale.
- **Fondi 12.000–18.000 €**: una Tricolore deve valere più di due Argento. Altrimenti il terzo posto della classifica renderebbe meno del quarto.
- **Oggetto sempre presente**: prima usciva tre volte su quattro; ora la collezione «Bandiera» si completa in sei casse, «Colle» in tre.

- **Presidenziale (REV5)**: prima, a chi possedeva già i quattro oggetti, dava soltanto fondi. Ora contiene sempre quattro risorse, ciascuna superiore al massimo della Tricolore (capitale 35 contro 30, preparazione 30 contro 25, fondi 20.000 contro 18.000 €, più la tesoreria): è la cassa più importante per tutti, anche alla seconda apertura.

Nella classifica di stagione, le quantità restano quelle decise dal titolare. In fondi, compreso il contenuto medio delle casse, un posto migliore dà sempre di più, nel minimo, nella media e nel massimo (`scripts/check-season-prizes.mjs`).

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
- [ ] **BLOCCO: probabilità di tutte e tre le casse visibili prima del pagamento.** Oggi non sono pubblicate per scelta del titolare. Google Play e Apple le chiedono per gli oggetti casuali a pagamento: finché `CHEST_ODDS_PUBLIC` è `false` il codice rende impossibile la vendita di casse, «Compra tutto» e Pass Premium a pagamento con la Cassa Argento
- [ ] Questionario sull’età aggiornato: dichiarare «oggetti casuali a pagamento»: ora vale per tutte e tre le casse
- [ ] Paesi esclusi decisi: Belgio e Brasile richiedono una scelta esplicita per tutte e tre le casse
- [ ] Pubblico di destinazione: nessuna fascia sotto i 13 anni, acquisti disattivati per i minori dove richiesto
- [ ] Testi e condizioni di vendita rivisti da un legale
- [ ] Rimborso e revoca provati nei due ambienti di prova

**Due strade, da decidere dal titolare** (nessuna è stata avviata):

1. pubblicare le probabilità soltanto nel riepilogo prima del pagamento (`CHEST_ODDS_PUBLIC = true`): il servizio e la pagina sono già pronti;
2. vendere solo contenuti fissi e dichiarati, senza estrazione, e lasciare le casse a sorte soltanto a chi gioca.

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
2. **Prima di pagare**: con `CHEST_ODDS_PUBLIC = false` lo store non si apre per nessun prodotto che contiene una cassa casuale. Le prove su TEST non fanno pagare nulla e non mostrano percentuali.
3. **Consegna**: la cassa si scrive nel Deposito del server solo dopo la verifica della ricevuta.
4. **Apertura automatica**: dopo la consegna confermata la cassa si apre da sola con la sua animazione (`src/ui/chest-scene.js`). Non c'è una seconda estrazione: la scena mostra l'esito già scritto.
5. **Interruzione**: se la pagina si chiude o la rete cade, la cassa resta nel Deposito e si apre da lì, con lo stesso contenuto.
6. **Movimento ridotto**: il contenuto compare subito, senza animazione.

Prove: `check-chests`, `check-odds-gate`, `check-chests-ui`.
