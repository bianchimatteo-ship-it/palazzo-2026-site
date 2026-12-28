# Rapporto REV9: bundle modalità, apertura, Pass Stagione 2, catalogo (28/12/2026)

Branch `feature/inmobi-integrazione`, base `fa247c56`. Nessun commit, push o deploy; `main`, Production e database remoti non toccati.

## Cosa è cambiato

- **Bundle modalità**: la versione pubblicata (`fa247c56`) non ha la scheda e ha gli SKU vuoti; la correzione era solo nel lavoro non committato. Ora è in «Consigliato» e in Modalità, visibile anche senza risposta dello store (acquisto disabilitato); con una sola modalità posseduta propone quella mancante; con entrambe non compare.
- **Apertura**: bandiera rimossa, logo più leggibile, monumento animato (camera, colonne in primo piano, raggi, polvere).
- **Politicando Pass**: la Stagione 2 ha la struttura a 30 livelli ma nessun premio e non è in vendita. «Stagioni precedenti» con riscatto singolo o di tutto, verificato dal server e idempotente.
- **Negozio**: la scheda «Compra tutto» è quella attuale (nuova grafica scartata su tua richiesta). La Ruota Premium è sempre visibile.
- **Documenti**: `docs/negozio-console-2026-12-28.md` (ID, prezzi, tipi, stato, nomi e descrizioni in IT/EN/FR/ES/RU) e `docs/negozio-traduzioni-2026-12-28.md` (185 testi nuovi in cinque lingue).

## Comportamenti che cambiano

- A fine stagione i premi non vengono più depositati in automatico: si riscattano da «Stagioni precedenti».
- Un secondo pagamento del Pass nella Stagione 1 viene rifiutato (`pass-closed`, rimborso dello store) finché la Stagione 2 non ha premi.
- Il job pianificato `pass` non esiste più.

## Regressione: 636 controlli, tutti eseguiti

| Esito | Controlli |
|---|---:|
| Superati | 635 |
| Falliti (atteso: `check-published-site`, il lavoro non è pubblicato) | 1 |
| Non eseguiti | 0 |

- 631 eseguiti in parallelo su una copia; a parte i 3 Appodeal (cartella vera), anni del calendario e partita lunga (superati).
- Falliti al primo giro e poi superati: `check-cron` (elenco dei job aggiornato), `check-i18n-offline` (messaggi interni e una frase del Pass), `check-responsive` (tempo scaduto in parallelo; da solo: 996 schermate).
- Intermittenti: `check-floor-i18n` (superato al secondo giro senza modifiche) e `check-pass-promo` (l'invito a volte non compare entro l'attesa; 2 fallimenti e poi 4 passaggi, causa non accertata).
- Dopo le ultime tre righe di traduzione ripetuti: copertura i18n, i18n offline, lingue dal vivo, Pass (interfaccia e barra). La suite intera non è stata ripetuta dopo quelle righe.

## Non verificato

- Acquisti, ripristini e rimborsi: solo simulati; nessun acquisto reale in Google Play o App Store.
- Console non aperte: «Già in Console» viene dalla tabella del 6/12.
- Dispositivi fisici non provati.
- La cronologia (`cronologia.mjs`) si basa sui commit: va rigenerata dopo il commit.

## Da fare per vendere

- Creare nelle Console i prodotti segnati «no» nel documento; per Google creare `politicando_adfree` con i quattro base plan.
- Gli interruttori di vendita restano chiusi (Pass, modalità, casse, ruota, Compra tutto) e `MODES_SALE_AUTHORIZED = false`.
- Definire i 30 premi della Stagione 2.

## Osservazioni su «Compra tutto» (non modificato)

A 768 px «Vedi che cosa contiene» va su due righe; intorno a 1024 px la colonna sinistra ha spazio vuoto.
