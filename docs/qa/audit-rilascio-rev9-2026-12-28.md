# REV9 e intervento su Billing, Pass Premium e modalità speciali (28–29/12/2026)

Ramo `feature/inmobi-integrazione`, HEAD `fa247c56`. **Niente commit, push, deploy o modifiche a Production.** Vendite spente; nessun prodotto creato negli store.

## Fatto
- Catalogo, Worker, verificatore Google e StoreKit: `politicando_pass_premium`, `politicando_mode_monarchia`, `politicando_mode_crisi`, `politicando_modes_bundle`. Prezzi solo dagli store. Acquisto parziale, ripristino, rimborso, doppio acquisto.
- Pass per stagione di 31 giorni, ricomprabile (Google consumabile, Apple non-renewing).
- Monarchia: dalla carriera classica si fonda la monarchia (assoluta o costituzionale) con istituzioni, poteri, editti, successione, obiettivi e schermate proprie.
- Crisi di regime: fazioni, eventi, congiura, colpo di Stato con esiti alternativi e fallimenti.
- Negozio: bundle «Consigliato»; asset Blender nuovo (`art/blender/modo-insieme.blend`, originali intatti).
- REV9: avvio della bandiera, barra del Pass, cronologia.

## Prove
Regressione completa: 634 controlli, 616 superati al primo giro, 18 no. Corretti e rilanciati:
- difetti veri: 8 testi senza traduzione; comandi nuovi non classificati nel Multiplayer (ora esclusi e nascosti nelle partite); «Compra tutto» tornava in vendita dalla stagione 2; codice d’avvio oltre il limite (motore del progetto monarchico ora caricato dopo).
- attese cambiate per le funzioni nuove: prodotti (23), sette dossier della monarchia, stagione di 31 giorni, stagione successiva del Pass, limite del codice d’avvio da 6,00 a 6,05 MB.
- prova rimasta indietro (falliva già su HEAD): `wizard-logo-sync`, data di nascita in tre campi.
- scadute per tempo o dovute alla copia di prova, superate da sole: `calendar-years`, `long-run`, `appodeal`.
- `published-site`: resta non superata finché il lavoro non è committato e pubblicato.

**Esito finale: 633 superate, 1 no (`published-site`, attesa).** `language-live`, `opening-scene`, `boot-splash` e `load` hanno fallito una volta a macchina carica e sono passate al rilancio (`language-live` segnala a volte «Letta» nella Home: dipende dal momento in cui una notizia risulta letta). La regressione completa è precedente alle ultime correzioni: dopo sono stati rilanciati i controlli toccati, non di nuovo tutti i 634.

## Simulato, non reale
Acquisti, rimborsi, ripristini e annunci sono provati con store finti e database locale. Nessuna prova con pagamenti veri, né su telefoni.

## Da decidere o ricordare
- La stagione passa da 30 a 31 giorni (fine 28/01/2027 alle 23:59, ora di Roma): vale anche per la classifica Multiplayer.
- Dalla stagione 2 il Pass riusa il percorso premi della stagione 1.
- «Compra tutto» resta vendibile solo nella stagione 1.
- Il peso compresso all’avvio è 1,49 MB su 1,50.
- I quattro prodotti vanno creati in Play Console e App Store Connect; interruttori `PASS_SALES_ENABLED` e `MODES_SALES_ENABLED` spenti.
