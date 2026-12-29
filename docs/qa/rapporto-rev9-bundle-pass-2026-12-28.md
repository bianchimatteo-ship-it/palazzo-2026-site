# Rapporto REV9: bundle modalità, apertura, Pass Stagione 2, catalogo (28/12/2026)

Branch `feature/inmobi-integrazione`, base `fa247c56`, codice nel commit `bf234223`. `main`, Production e database remoti non toccati.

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
- Intermittente: `check-floor-i18n` (superato al secondo giro senza modifiche).
- `check-pass-promo` era intermittente per un difetto del gioco: l'invito si creava dopo l'ultimo disegno di una pagina ferma e il primo controllo non partiva. Corretto in `src/ui/app.js`; riprodotto ritardando la creazione (fallisce senza la correzione, passa con), poi 8 passaggi su 8.
- Dopo le ultime tre righe di traduzione ripetuti: copertura i18n, i18n offline, lingue dal vivo, Pass (interfaccia e barra). La suite intera non è stata ripetuta dopo quelle righe.

## Non verificato

- Acquisti, ripristini e rimborsi: solo simulati; nessun acquisto reale in Google Play o App Store.
- Console non aperte: «Già in Console» viene dalla tabella del 6/12.
- Dispositivi fisici non provati.
- Caso di contorno non corretto: se una finestra si apre mentre il server sta annotando l'invito, l'invito del giorno è consumato senza essere mostrato.

## Da fare per vendere

- Creare nelle Console i prodotti segnati «no» nel documento; per Google creare `politicando_adfree` con i quattro base plan.
- Gli interruttori di vendita restano chiusi (Pass, modalità, casse, ruota, Compra tutto) e `MODES_SALE_AUTHORIZED = false`.
- Definire i 30 premi della Stagione 2.

## Osservazioni su «Compra tutto» (non modificato)

A 768 px «Vedi che cosa contiene» va su due righe; intorno a 1024 px la colonna sinistra ha spazio vuoto.

## Deploy TEST (28/12/2026)

- Worker `politicando-test`, D1 `politicando-accounts-test`, R2 `politicando-logos-test`; nessuna migrazione.
- Versione `248ef10e-b493-4444-b322-0d7254b6e059` (prima `2840ea14`), https://politicando-test.bianchimatteo657.workers.dev
- Production invariata: `393bff42-ef48-46f4-9b7d-da75aa9cae0a` del 7/12.
- Senza password il sito risponde 401 su pagine e API: le prove sul sito online richiedono l'accesso.
- Sul commit distribuito, in locale: 14 controlli superati su 14 (bundle, modalità speciali, Pass e stagioni precedenti, invito, apertura, catalogo, blocchi di vendita, navigazione, carriera).
- Vendite: interruttori di Pass, modalità, casse e Compra tutto assenti (chiusi); su TEST restano attivi gli acquisti simulati di prova e `BILLING_PURCHASES_ENABLED` com'era già.
