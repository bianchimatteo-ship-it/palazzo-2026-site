# Acquisti in-app (Google Play Billing) — stato e configurazione

## Negozio visibile, pagamenti spenti
Il negozio (home: card «Negozio Politicando»; topbar: «Negozio» e «Ad-Free») è sempre esplorabile, anche nell'anteprima web e nell'ambiente di test. Stati mostrati: prezzo di Google Play se il prodotto è restituito; «Stai guardando l'anteprima: prezzi e acquisti sono disponibili nell'app Android» senza Billing nativo; «Acquisti non ancora attivi» quando il server li tiene chiusi; «Disponibile prossimamente» per un prodotto non configurato. Nessun prezzo è scritto nel codice. Lo stile usa solo i token del gioco (`styles.css`) e i suoi tre font; il verde profondo è un accento (Ad-Free, pulsante principale).
I rettangoli traslucidi verdi/rossi visti negli screenshot precedenti non corrispondono a elementi del DOM: la scansione di home e negozio (elementi grandi, posizionati, con sfondo semitrasparente) non ne trova; erano artefatti di acquisizione/compositing. Il negozio non usa più `backdrop-filter`.

Gli acquisti reali sono **spenti**: il flag del Worker `BILLING_PURCHASES_ENABLED` è `"false"` in `wrangler.jsonc` (fail closed: solo il testo esatto `"true"` li apre; il client non può cambiarlo). Il negozio e i pulsanti nella topbar sono nel codice; finché il flag è spento, o un prodotto non è configurato su Play Console, il negozio mostra «Disponibile prossimamente» e disabilita l'acquisto.

## Prodotti (catalogo `src/data/billing-catalog.js`)
- Abbonamento `politicando_adfree`, base plan `weekly` (P1W), `monthly` (P1M), `six-months` (P6M), `yearly` (P1Y). Prezzi desiderati: 0,69 / 1,49 / 4,99 / 8,99 € (impostati su Play Console, mai nel codice: il gioco legge i prezzi da Google Play).
- Consumabili `politicando_funds_6000` (0,99 €), `_15000` (1,99 €), `_40000` (3,99 €), `_100000` (6,99 €): fondi personali, senza scadenza, trasferibili alla tesoreria con le funzioni già presenti.
- Permanenti `politicando_archive_plus` (+5 slot manuali locali), `politicando_wardrobe_presidential` (5 completi), `politicando_accessories` (6 accessori).

## Flusso dei fondi (nessuna perdita, nessun doppio accredito)
1. `POST /api/billing/verify`: il Worker verifica il token con la Google Play Developer API e scrive il credito in `credit_ledger` (`pending`, un solo record per token).
2. Il giocatore sceglie «Accredita a …» (carriera aperta).
3. `store.claimPurchasedFunds` → `creditFundsPurchase` (`book()`, categoria «ricompense»), id salvato nel salvataggio (`game.rewards.purchases`) e nel diario del dispositivo.
4. `POST /api/billing/credits/ack`: il credito diventa `delivered`.
5. Solo allora l'app chiama `consume`. Un'interruzione in qualunque punto riprende dal passo raggiunto. Una carriera ripristinata riceve di nuovo i crediti che il Worker le ha consegnato (`deliveries`).
Rimborso: un credito non consegnato viene annullato; uno già consegnato non viene sottratto (i fondi possono essere spesi o trasferiti), è solo marcato (`refunded_at`).

## Da configurare (non fatto, richiede il proprietario)
- Play Console: creare i prodotti e il base plan sopra, attivarli; abilitare le prove con tester di licenza.
- Service account con accesso alla Google Play Developer API (permessi «Visualizza informazioni finanziarie» e «Gestisci ordini»): `npx wrangler secret put GOOGLE_PLAY_SERVICE_ACCOUNT` (JSON della chiave).
- Pub/Sub per le notifiche RTDN: sottoscrizione push verso `https://<worker>/api/billing/rtdn` con token OIDC; variabili `RTDN_AUDIENCE` (l'audience della sottoscrizione) e `RTDN_SERVICE_ACCOUNT` (l'e-mail del service account della sottoscrizione) in `wrangler.jsonc`. `GOOGLE_PLAY_PACKAGE` (default `it.matteobianchi.politicando2026`, l'`applicationId` Android di `android/app/build.gradle`: l'ID `it.politicando2026.app` è quello iOS).
- Profilo commerciante e conto bancario (blocco all'attivazione commerciale), poi `BILLING_PURCHASES_ENABLED` = `"true"` e nuovo deploy.
- Privacy e termini: acquisti in-app (account, token di acquisto verificato da Google Play) prima dell'attivazione.

## Limiti noti
- Salvataggi **online**: invariati (12 per account, uno slot per carriera, senza distinzione manuale/automatico). Archivio Plus oggi vale solo per gli slot manuali locali.
- Testi del menu «fino a 5 salvataggi» non cambiano con Archivio Plus (sono coppie di traduzione IT/EN).
- Billing Library 9.1.0 (ultima stabile su Google Maven al 29/11/2026, minSdk 23, Kotlin 2.2.10).
