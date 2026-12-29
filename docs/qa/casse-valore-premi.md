# Casse: valore dei premi, prima e dopo

> **Aggiornamento del 27/12/2026 (REV7).** Argento e Tricolore sono rimaste uguali. È cambiata solo la **Presidenziale**, come chiesto dal titolare:
>
> | Premio | 26/12 | 27/12 |
> | --- | ---: | ---: |
> | Capitale politico | 35 | 40–60 |
> | Preparazione | 30 | 30–50 |
> | Tesoreria | 10.000 € | 15.000–25.000 € |
> | Fondi | 20.000 € | 30.000–50.000 € |
> | Oggetti | quattro «Palazzo» fissi e un «Colle» | due «Colle» diversi fra quelli che mancano |
> | A collezione completa | 7.500 € | 10.000 € e 15 di capitale |
>
> Ogni risorsa minima della Presidenziale supera il massimo della Tricolore. Due casse completano la collezione «Colle». Le simulazioni qui sotto sono quelle del 26/12 e riguardano solo le casse gratuite (Argento e Tricolore del Pass), che non sono cambiate.

Quello che segue è del 26/12/2026.

Nessun prezzo è stato toccato o discusso. Le vendite restano spente. Tutto quello che segue riguarda soltanto **che cosa c'è dentro** una cassa.

## Che cosa non andava

1. Chi apriva più casse riceveva meno. A collezione completa l'oggetto diventava 2.500 € (4.000 € nella Presidenziale): meno di una settimana di premi del giorno.
2. Tricolore e Presidenziale davano l'oggetto della collezione solo tre volte su quattro. Una cassa «prestigiosa» poteva quindi non dare nessun oggetto anche a chi non ne aveva.
3. Il resto è adeguato: i premi garantiti valgono già molte settimane di entrate, soprattutto per una carriera comunale. Aumentarli porterebbe solo inflazione.

## Che cosa è cambiato

| Cassa | Premio | Prima | Adesso | Motivo |
| --- | --- | ---: | ---: | --- |
| Argento | Fondi garantiti | 5.000 € | 5.000 € | Già adeguati |
| Argento | Al posto dell'oggetto, a collezione completa | 2.500 € | 4.000 € | Resta sotto il valore di una Tricolore, ma non è più un premio di scarto |
| Argento | Terzo premio (capitale 12, preparazione 12, tesoreria 5.000 €) | uguale | uguale | Già adeguato |
| Tricolore | Capitale 20–30, preparazione 15–25, fondi 12.000–18.000 € | uguale | uguale | Decisi dal titolare |
| Tricolore | Oggetto «Bandiera», finché ne manca uno | 3 volte su 4 | sempre | Una cassa prestigiosa dà sempre un oggetto nuovo |
| Tricolore | Al posto dell'oggetto, a collezione completa | 2.500 €, 3 volte su 4 | 5.000 €, sempre | Come sopra |
| Presidenziale | Quattro oggetti «Palazzo» e quattro risorse | uguale | uguale | Già la più ricca |
| Presidenziale | Oggetto «Colle», finché ne manca uno | 3 volte su 4 | sempre | Come la Tricolore |
| Presidenziale | Al posto dell'oggetto «Colle», a collezione completa | 4.000 €, 3 volte su 4 | 7.500 €, sempre | Resta la prima delle tre anche per chi ha tutto |
| Pass (Onori, Picchetto) | Tre oggetti dichiarati | uguale | uguale | Contenuto fisso |

## Simulazione: sei stagioni, solo casse gratuite

Prova: `node scripts/sim-chests.mjs --before=<versione precedente>`, 2.000 giocatori simulati per riga, con l'estrazione vera del servizio. Le abitudini dei giocatori sono ipotesi (le stesse di `pass-simulazione.json`), non dati reali. Le casse contate sono quelle della settimana e del Pass gratuito (livelli 18 e 28); l'occasionale raggiunge il livello 18 circa una stagione su due, qui ne riceve una in ogni stagione. I premi di classifica non sono compresi.

| Giocatore | Regole | Casse Argento a stagione | Oggetti in sei stagioni | Doppioni | Collezione completa alla cassa n. | Fondi in sei stagioni | Fondi nell’ultima stagione | Sulle entrate di una carriera comunale | di un deputato |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Occasionale | prima | 1 | 6 | 0 | 5,1 | 32.150 € | 6681 € | 18,6% | 8,7% |
| Occasionale | adesso | 1 | 6 | 0 | 5,2 | 33.382 € | 7664 € | 19,3% | 9% |
| Regolare | prima | 4 | 6 | 0 | 5,1 | 167.188 € | 30.000 € | 42,5% | 19,9% |
| Regolare | adesso | 4 | 6 | 0 | 5,1 | 195.528 € | 36.000 € | 49,8% | 23,2% |
| Molto attivo | prima | 6 | 6 | 0 | 5,2 | 257.053 € | 45.000 € | 15,9% | 7,4% |
| Molto attivo | adesso | 6 | 6 | 0 | 5,1 | 303.490 € | 54.000 € | 18,8% | 8,8% |

## Una cassa alla volta

| Cassa | Regole | Oggetti nella prima | Fondi medi, collezione da finire | Collezione completa alla cassa n. (media) | Fondi medi, collezione completa |
| --- | --- | ---: | ---: | ---: | ---: |
| argento | prima | 1,2 | 5000 € | 5,1 | 7500 € |
| argento | adesso | 1,2 | 5000 € | 5,1 | 9000 € |
| tricolore | prima | 0,8 | 14.991 € | 8 | 16.866 € |
| tricolore | adesso | 1 | 14.992 € | 6 | 20.017 € |
| presidenziale | prima | 4,8 | 20.000 € | 4 | 28.014 € |
| presidenziale | adesso | 5 | 20.000 € | 3 | 32.500 € |


## Lettura

- **Inflazione.** L'aumento arriva solo a collezione completa e vale pochi punti percentuali delle entrate di una carriera. Un buono va a una sola carriera, quindi non si moltiplica fra i salvataggi.
- **Gratis e a pagamento.** Una cassa vinta e una comprata hanno la stessa estrazione e gli stessi premi: nessun vantaggio riservato a chi paga. La vendita oggi non è attiva.
- **Progressione.** I fondi personali non cambiano voti, sondaggi o elezioni da soli. Nulla di quello che c'è nelle casse entra nelle partite Multiplayer, nel punteggio o nelle classifiche.
- **Ordine dei premi di stagione.** Con i nuovi valori un posto migliore continua a valere di più in ogni caso: minimo, media e massimo (`scripts/check-season-prizes.mjs`).

## Probabilità

Restano nel solo servizio (`worker-chest-odds.js`) e non compaiono in nessuna pagina, animazione, descrizione o risposta al gioco. Google Play e App Store chiedono però di dichiararle **prima dell'acquisto** di premi casuali: finché non sono pubblicate, la vendita di casse e «Compra tutto» è impossibile anche per errore (`CHEST_ODDS_PUBLIC`). È un blocco da sciogliere con una decisione del titolare, non una soluzione tecnica.
