# Sondaggi «Per tipo di voto» (REV5, 26/12/2026)

Pagina: `src/ui/vote-types-view.js`. Calcolo: `src/core/vote-types.js`, `src/core/campaign-engine.js`, `src/core/election-engine.js`.

## Che cosa era sbagliato

Il voto locale (Comune, Provincia, Regione) era la copia ridotta del sondaggio nazionale. Non c'erano candidati, coalizioni né ballottaggio, e i numeri non coincidevano con quelli della campagna.

## Come funziona ora

| Voto | Da dove viene la lettura |
|---|---|
| Politiche, europee | media degli istituti; dove gli istituti non misurano quel voto è scritto «stima», con un margine più largo |
| Regionali, provinciali, comunali | la campagna di quel voto in quel territorio: quella in corso oppure quella che si aprirebbe oggi |

- **Stessi avversari** prima e durante la campagna: il sondaggio di oggi e la gara nominano le stesse candidature.
- **Coalizioni**: le liste di una coalizione registrata stanno dietro **un** candidato. La coalizione pesa quanto le sue liste insieme; il risultato si divide poi fra le liste. Dieci liste piccole non valgono dieci candidature.
- **Ballottaggio**: nei Comuni sopra i 15.000 abitanti, se nessuno supera la metà dei voti passano i primi due. Altrove vince il primo.
- **Provinciali**: votano sindaci e consiglieri, quindi non c'è un'affluenza dei cittadini.
- **Affluenza e indecisi** sono stime del modello e sono indicate come tali.
- Tutto è una simulazione, scritta nella pagina. Il solo dato reale è la supermedia di partenza.

## Prove

`check-vote-types-ui` (quattro larghezze, cinque lingue), `check-campaign-start`, `check-poll-election-consistency` (cento semi per ogni tipo di voto), `check-local-race`.
