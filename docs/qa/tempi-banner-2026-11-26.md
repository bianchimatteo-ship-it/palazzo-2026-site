# Tempi del Banner (26/11/2026), misurati sul telefono

Nessuna modifica al codice: la logica di caricamento è già corretta.

- **Primo caricamento:** parte con l'inizializzazione dell'SDK, prima di entrare in Home (cache automatica attiva). Dal log: avvio 02:23:04 → init 02:23:09 → `banner LOADED` 02:23:10.6 (1,2 s dopo l'init).
- **Visualizzazione:** il gioco chiede il banner a ogni ridisegno e ogni 5 s; quando lo chiede, `show` è invocato dopo 13 ms e `banner SHOWN` dopo 39 ms (02:25:06.744 → .757 → .783). Nessun timer artificiale tra richiesta e show; se l'annuncio non è ancora caricato il plugin mostra il banner nel momento di `onBannerLoaded` (attesa massima 6 s).
- **Cosa può ritardare il primo banner, per scelta di progetto:** la pausa di 120 s dopo l'ultima sessione di banner (salvata sul dispositivo, vale anche dopo la chiusura dell'app) e i momenti da non interrompere (campagna, menu, rapporti, scene). Il log lo dice con una riga (`js: banner: pausa di 120 s…` / `non richiesto … (motivo)`).
- **Retry 5/10/20/40 s:** sono i tentativi dell'SDK dopo un fallimento di caricamento (`Banner [Cache]` / `Request Failed` agli istanti +5, +10, +20, +40 s in produzione); l'app non fa richieste proprie. Dopo un tentativo di visualizzazione non riuscito il gioco aspetta 30 s prima di riprovare a mostrarlo.
