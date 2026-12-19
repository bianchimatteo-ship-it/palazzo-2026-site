# Acquisti Production: prova con License Tester e attivazione

Stato al 7/12/2026: Worker Production con `BILLING_PURCHASES_ENABLED="false"`, verificatore Cloud Run e RTDN già configurati. Questa procedura **non crea né modifica infrastrutture**: serve solo a provare la catena con acquisti di prova e ad aprire il Billing senza esporre gli utenti reali.

## Perché non basta mettere il flag a `true`
Il flag è globale. Il client (di ogni versione con negozio, 1.0.10 in poi) abilita i pulsanti di acquisto solo se `GET /api/billing/entitlements` risponde `purchasesEnabled: true`. Con `true` per tutti, **anche le versioni già distribuite** permetterebbero acquisti reali prima della prova.

## Fase tester (nel codice, spenta finché non la configuri)
`BILLING_TESTER_ACCOUNTS` = nomi utente (separati da virgola) degli account del gioco usati nella prova.
- Non vuota: la risposta del server apre gli acquisti **solo a quegli account** (tutti gli altri, di qualunque versione, vedono «Acquisti non ancora attivi» e `verify`/`restore` rispondono 503).
- Anche per gli account elencati si accettano **solo acquisti di prova**: prodotto con `purchaseType = 0`, abbonamento con `testPurchase` presente. Un acquisto a pagamento è rifiutato (`403 test-only`) prima di accreditare o fare acknowledge (Google lo rimborsa da sé se non confermato).
- Vuota o assente: aperto a tutti (stato finale).
- Con `BILLING_PURCHASES_ENABLED` diverso da `"true"` tutto resta chiuso, elenco o no.
La risposta di `verify` contiene `test: true` quando Google segnala un acquisto di prova.

## Cosa serve in produzione (richiede il tuo ok, non fatto)
1. Ridistribuire il Worker con questo codice e il verificatore Cloud Run con `billing-verifier/` aggiornato (aggiunge `testPurchase` alla risposta; vedi `docs/billing-verifier-cloud-run.md`). Nessun segreto cambia.
2. Impostare sul Worker `BILLING_TESTER_ACCOUNTS=<il tuo account>` **e poi** `BILLING_PURCHASES_ENABLED="true"` (in questo ordine: con l'elenco già presente nessun utente reale vede gli acquisti).
3. Verificare con `GET /api/billing/entitlements` con un account NON in elenco: deve dire `purchasesEnabled:false`.

## Play Console
1. **Impostazioni → Test della licenza**: aggiungi come License Tester l'account Google del telefono di prova.
2. **Test → Test interni**: crea/usa la traccia, aggiungi lo stesso account tra i tester, carica `politicando-1.0.17-19-PRODUCTION.aab` (prima controlla che il versionCode 19 non sia già usato in Release → Dashboard dell'app → App bundle explorer).
3. Sul telefono: apri il link di opt-in della traccia interna, installa **da Google Play** (non da APK), accedi nel gioco con l'account elencato.
4. Verifica che i prodotti e gli abbonamenti siano **Attivi** in Monetizzazione → Prodotti e che i prezzi compaiano nel negozio.

## Prove da fare (account tester, build installata dal canale interno)
| Prova | Esito atteso |
|---|---|
| Un pacchetto fondi (consumabile) | accredito una sola volta; compare «da accreditare», poi consegnato; il consumo/acknowledge risulta fatto |
| Lo stesso acquisto, «Ripristina» | nessun secondo accredito |
| Uno sblocco permanente | vantaggio attivo, resta dopo riavvio e dopo disinstallazione/reinstallazione + accesso (ripristino) |
| Abbonamento Ad-Free | annunci automatici spenti; rewarded ancora disponibili |
| Rinnovo/annullamento (le sottoscrizioni di prova si rinnovano in pochi minuti) | scadenza aggiornata; dopo l'annullamento il vantaggio finisce alla scadenza |
| Rimborso/revoca dalla Play Console (Ordini) | arriva la notifica RTDN; il credito risulta «rimborsato», nessun doppio effetto |
| Un secondo account non in elenco | pulsanti disattivati: «Acquisti non ancora attivi» |
Ogni risposta di `verify` deve avere `test:true`.

## Quando è sicuro attivare
Solo se TUTTE le righe sopra hanno l'esito atteso (in particolare: accredito singolo, ripristino, abbonamento Ad-Free, un RTDN ricevuto e applicato). Allora: svuota `BILLING_TESTER_ACCOUNTS`, verifica che `GET /api/billing/entitlements` con un account qualunque dica `purchasesEnabled:true`, e fai un primo acquisto reale piccolo tu stesso per confermare la fine della catena (Google non rende «di prova» gli acquisti di chi non è tester). Per richiudere: `BILLING_PURCHASES_ENABLED="false"`.
