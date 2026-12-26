# Build Android di prova (Internal Testing) collegata al Worker TEST

Serve per provare acquisti reali con i License Tester **senza toccare Produzione**. L'app dello store legge e scrive sempre Produzione; questa build legge e scrive solo `https://politicando-test.bianchimatteo657.workers.dev`.

## Come si riconosce
- package `it.matteobianchi.politicando2026` (necessario per Google Play Billing), stessa chiave di upload, permesso `com.android.vending.BILLING`;
- `versionName` `1.0.14-test`, `versionCode` scelto a mano (deve superare ogni versionCode già su Play: dopo una build TEST la prossima build di produzione deve avere un versionCode ancora più alto);
- nome dell'app «Politicando TEST» (icona e App info) e un'etichetta rossa «TEST · Worker di prova» sempre visibile nell'app;
- `index.html` dichiara `politicando-api-origin` (Worker TEST) e `politicando-build=test-internal`; la CSP ammette quel solo Worker in più.

## Perché non può finire in Produzione per errore
- `check-android --release` (la verifica delle build per lo store) **fallisce** se `www/index.html` dichiara un Worker di test; la build TEST passa solo con `--release --test-internal`, che richiede il Worker TEST esatto, il nome `-test`, un versionCode maggiore di quello del progetto e `--previous-version-code`.
- `android/app/build.gradle` rifiuta, in `bundleRelease`, sia una build TEST senza il tag sia una build di produzione con il tag.
- Il file prodotto va rinominato `politicando-TEST-internal-…aab`. Google Play non può impedire una promozione: la protezione è nel nome, nella versione e nell'etichetta visibile. **Non promuovere mai l'Internal Testing a Produzione.**

## Comandi (dalla cartella del progetto)
```bash
export POLITICANDO_API_ORIGIN=https://politicando-test.bianchimatteo657.workers.dev POLITICANDO_TEST_BUILD=1 POLITICANDO_TEST_VERSION_CODE=16
npm run build:www && npm run check:www && npx cap sync android
node scripts/check-android.mjs --release --test-internal --previous-version-code 15
(cd android && ./gradlew bundleRelease)
```
Poi **ricostruisci www senza le variabili** (`unset POLITICANDO_API_ORIGIN POLITICANDO_TEST_BUILD POLITICANDO_TEST_VERSION_CODE; npm run build:www && npx cap sync android`) prima di qualunque build di produzione.

## Rotte del Worker TEST senza password del sito (con `TEST_APP_API_OPEN="1"`)
Aperte (metodo e percorso esatti, ognuna con la propria autenticazione applicativa):
- `GET /api/account/status`, `POST /api/account/register`, `POST /api/account/login`, `POST /api/account/logout`, `GET /api/account/me`, `DELETE /api/account`
- `GET /api/saves`, `GET|PUT|DELETE /api/saves/{slot}`, `GET /api/saves/{slot}/history`, `GET /api/saves/{slot}/history/{n}`, `POST /api/saves/{slot}/restore` (`slot` = `[a-z0-9-]{1,40}`)
- `GET /api/billing/entitlements`, `POST /api/billing/verify`, `POST /api/billing/restore`, `POST /api/billing/credits/ack`
- premi (dal 22/12/2026): `POST /api/account/rewards/time`, `POST /api/account/rewards/blocks`, `POST /api/account/rewards/ad`, `GET|POST /api/account/rewards/daily`, `GET|POST /api/account/rewards/community/{instagram|benvenuto}`, `GET /api/account/deposit`, `GET /api/account/deposit/history`, `POST /api/account/deposit/claim|ack|release`, `GET /api/account/achievements`
- profilo e Pass (dal 22/12/2026): `GET|PUT /api/account/profile`, `GET /api/account/pass`, `POST /api/account/pass/claim`, `POST /api/account/pass/test` (acquisti simulati, solo con `PASS_TEST_PURCHASES="1"`)
- `OPTIONS` (preflight CORS, nessun dato) sui soli percorsi sopra
- sempre aperta, con verifica OIDC: `POST /api/billing/rtdn`

Restano dietro la password: `/api/admin*`, `/api/translate*`, `/api/logos*`, `/api/account/ads/*`, `/api/account/email*`, recupero e reset password, `/api/mp/*` (Multiplayer), `/api/push/*`, `/api/testlab/*`, `/api/billing/credits/reserve`, `/api/billing/apple/notifications`, ogni pagina e file del sito. Per chiudere tutto: togliere `TEST_APP_API_OPEN` e ridistribuire il solo Worker TEST.

Conseguenze nella build di prova: annunci spenti (la configurazione Appodeal non si legge), niente sincronizzazione dei loghi, recupero password e Multiplayer non disponibili.

Test: `npm run check:test-app-api` (19 controlli: elenco esatto, isolamento tra account, autenticazione delle rotte, limiti di login e registrazione, nessun credito senza risposta di Google) e `scripts/verify-test-verifier-link.mjs` (prova reale Worker TEST → Cloud Run → Google con token inventato).
