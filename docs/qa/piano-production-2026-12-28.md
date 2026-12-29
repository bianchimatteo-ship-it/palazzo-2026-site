# Piano di aggiornamento di Production (solo analisi, 28/12/2026)

Nulla è stato modificato. Su Production sono stati letti: nomi dei segreti, elenco dei deploy, nomi delle tabelle, migrazioni registrate, nomi dei bucket.

## Situazione

| Risorsa | Oggi | Serve |
|---|---|---|
| Worker `palazzo-2026-site` | versione `393bff42` del 7/12 | codice del branch |
| D1 `politicando-accounts` | tabelle di account, salvataggi, ricompense, acquisti; nessuna di Multiplayer, Pass, ruota, casse, push | schema fino alla 0037 |
| Registro migrazioni | solo 0001–0005 | vedi passo 3 |
| R2 `politicando-logos` | esiste | nessun bucket nuovo |
| KV `ADMIN_ARCHIVE` | esiste | invariato |
| Cron | `37 3 * * *` | più `*/15 * * * *` e `* * * * *` |
| Segreti | `ADMIN_SETUP_CODE`, `APPLE_IAP_ISSUER_ID`, `APPLE_IAP_KEY_ID`, `APPLE_IAP_PRIVATE_KEY`, `EMAIL_GATEWAY_SECRET`, `PLAY_VERIFIER_SECRET`, `TRANSLATE_API_KEY` | vedi passo 5 |
| Verificatore Google (Cloud Run) | **revisione non controllata** (`gcloud` non è installato) | `products.json` del branch |

## Passi, in ordine

**1. Decisioni prima di partire (tue).** Quali funzioni accendere (Multiplayer, Pass gratuito, ruota, cassa settimanale, push); vendite: tutte chiuse; chi modera chat e profili; testi di privacy aggiornati.

**2. Backup.** Esportazione completa di D1 (`wrangler d1 export`) conservata fuori da Git, con verifica che si reimporti; annotare il punto di Time Travel e la versione Worker `393bff42`.

**3. Database. Non usare `wrangler d1 migrations apply`.** Il registro si ferma alla 0005 ma le tabelle di ricompense, acquisti e traduzioni esistono già (create dal Worker): l'applicazione alla cieca ripeterebbe migrazioni e la 0020 aggiunge colonne che possono già esserci.
- Importare il backup in un D1 di prova nuovo, far girare lì il Worker nuovo e controllare schema e dati.
- Il Worker crea da sé le tabelle mancanti al primo uso; decidere se affidarsi a questo o applicare file per file ciò che manca. In entrambi i casi confrontare lo schema finale con quello di TEST.
- Le 0024, 0028 e 0030 aggiornano righe di stagione: su Production le tabelle non esistono ancora, quindi non dovrebbero toccare dati; verificarlo sulla copia.

**4. Verificatore Google, prima del Worker.** Ridistribuire `billing-verifier/` su Cloud Run con gli stessi `VERIFIER_SECRET`, `PLAY_PACKAGE` e account di servizio. Il nuovo elenco ha 19 prodotti più `politicando_adfree`. Controllare prima quale revisione è online e conservarla per il ritorno indietro.

**5. Segreti.** Gli attuali restano, senza leggerli né sostituirli. Solo se si attivano le push: `FCM_SERVICE_ACCOUNT_JSON` (Android), `APNS_KEY_P8`, `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_TOPIC` (iOS).

**6. Variabili in `wrangler.jsonc`.**
- Da aggiungere secondo le decisioni: `MULTIPLAYER_ENABLED`, `PASS_ENABLED`, `WHEEL_ENABLED`, `WEEKLY_CHEST_ENABLED`, `PUSH_ENABLED` (tutte `"1"` per accendere).
- Da lasciare assenti (vendite): `PASS_SALES_ENABLED`, `MODES_SALES_ENABLED`, `CHEST_SALES_ENABLED`, `MEGA_SALES_ENABLED`.
- **Mai in Production:** `PASS_TEST_PURCHASES`, `CHEST_TEST_PURCHASES`, `WHEEL_TEST_PURCHASES`, `MEGA_TEST_PURCHASES`, `CHEST_TEST_PRICES`, `TEST_LAB_ENABLED`, `TEST_LAB_ACCOUNTS`, `TEST_ACCESS_ENABLED`, `TEST_ACCESS_PASSWORD`, `TEST_APP_API_OPEN`, `QA_FIXTURE_ENABLED`, `QA_ALL_REWARDS_ACCOUNTS`, `QA_NO_ENTITLEMENTS_ACCOUNTS`, `GAME_WEB`.
- `BILLING_PURCHASES_ENABLED` è già `"true"`. Pacchetto Completo e Pacchetto Reazioni **non hanno un interruttore proprio**: diventano acquistabili appena creati e attivati in Console.

**7. Prova generale.** `wrangler deploy --dry-run`; provare il Worker nuovo contro la copia del database con l'app **1.0.18** (è quella in mano ai giocatori) e con la 1.0.19.

**8. Deploy**, con autorizzazione esplicita: verificatore, poi Worker (`portal/` resta l'unico contenuto pubblico).

**9. Verifiche.** Registrazione e accesso, salvataggi online, loghi, acquisti esistenti riconosciuti, Ad-Free, email, Multiplayer, Pass; rotte `/api/testlab` non disponibili; vendite nuove chiuse; log dei cron.

**10. Ritorno indietro.** Worker: `wrangler rollback` a `393bff42`. Le modifiche allo schema sono in gran parte aggiunte, quindi il Worker vecchio dovrebbe continuare a funzionare (da provare al passo 7). Time Travel del database solo come ultima risorsa, perché cancella i dati scritti dopo. Verificatore: traffico alla revisione precedente.

## Aperto

Revisione del verificatore online; prodotti presenti nelle Console; comportamento dell'app nuova contro il Worker vecchio se la si pubblicasse prima.
