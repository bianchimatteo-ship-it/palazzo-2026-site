# Acquisti in-app (Google Play Billing) — stato e configurazione

## Negozio visibile e flag acceso, pagamenti reali da attivare
Il negozio (home: card «Negozio Politicando»; topbar: «Negozio» e «Ad-Free») è sempre esplorabile, anche nell'anteprima web e nell'ambiente di test. Stati mostrati: prezzo di Google Play se il prodotto è restituito; «Stai guardando l'anteprima: prezzi e acquisti sono disponibili nell'app Android» senza Billing nativo; «Acquisti non ancora attivi» quando il server li tiene chiusi; «Disponibile prossimamente» per un prodotto non configurato. Nessun prezzo è scritto nel codice. Lo stile usa solo i token del gioco (`styles.css`) e i suoi tre font; il verde profondo è un accento (Ad-Free, pulsante principale).
I rettangoli traslucidi verdi/rossi visti negli screenshot precedenti non corrispondono a elementi del DOM: la scansione di home e negozio (elementi grandi, posizionati, con sfondo semitrasparente) non ne trova; erano artefatti di acquisizione/compositing. Il negozio non usa più `backdrop-filter`.

Il flag del Worker `BILLING_PURCHASES_ENABLED` è `"true"` in `wrangler.jsonc` (per istruzione del titolare, 2/12/2026: il negozio resta aperto e non viene sospeso). Resta **fail closed dove conta**: senza le credenziali Google Play (segreto `GOOGLE_PLAY_SERVICE_ACCOUNT`) nessun acquisto viene verificato e nulla viene accreditato; il client non può cambiare il flag. Solo il testo esatto `"true"` apre gli acquisti. **Non significa che il negozio sia pronto per transazioni reali**: prima servono prodotti su Play Console, credenziali, notifiche RTDN e attivazione commerciale (vedi sotto); finché un prodotto non è configurato il negozio mostra «Disponibile prossimamente» per quel prodotto.
Gli acquisti di prova si fanno solo nell'ambiente di test (Worker TEST con proprie variabili; acquisti di test di Google Play con i tester di licenza).

## Prodotti (catalogo `src/data/billing-catalog.js`)
- Abbonamento `politicando_adfree`, base plan `weekly` (P1W), `monthly` (P1M), `six-months` (P6M), `yearly` (P1Y). Prezzi desiderati: 0,69 / 1,49 / 4,99 / 8,99 € (impostati su Play Console, mai nel codice: il gioco legge i prezzi da Google Play).
- Consumabili `politicando_funds_6000` (0,99 €), `_15000` (1,99 €), `_40000` (3,99 €), `_100000` (6,99 €): fondi personali, senza scadenza, trasferibili alla tesoreria con le funzioni già presenti.
- Permanenti `politicando_archive_plus` (+5 slot manuali locali), `politicando_wardrobe_presidential` (5 completi), `politicando_accessories` (6 accessori) e, dal 2/12/2026, **`politicando_presidential_bundle`** (Guardaroba Presidenziale + Accessori Politici in un solo acquisto: concede **entrambi** i diritti `wardrobe_presidential` e `accessories`). Gli ID esistenti non sono cambiati; i due pacchetti singoli restano in vendita.
- **Diritti per acquisto (Worker):** un diritto è attivo finché **almeno un acquisto valido** lo concede (`syncEntitlements` in `worker-billing.js`, che lavora sulla tabella `purchases`, nessuna migrazione). Rimborso o revoca di un acquisto spegne solo i diritti non più coperti da altri acquisti validi (es. rimborso del bundle con il Guardaroba singolo ancora valido: il Guardaroba resta, gli Accessori no); la stessa verifica due volte non cambia nulla (idempotente); il ripristino riconcilia da Google/Apple come per gli altri prodotti, anche per le notifiche Apple/Google (stessa funzione `applyPurchase`). Il prezzo non è nel catalogo né nel codice: sarà quello definito negli store. **Nessun prodotto è stato creato negli store; `BILLING_PURCHASES_ENABLED` resta `false`.** Il nuovo ID va creato in Play Console e App Store Connect solo quando si decide di venderlo (struttura tecnica pronta, mappatura in `STORE_PRODUCT_IDS` per Google e Apple).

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
- Profilo commerciante e conto bancario (blocco all'attivazione commerciale). Il flag `BILLING_PURCHASES_ENABLED` è già `"true"`: finché mancano prodotti e credenziali nessun acquisto reale viene accreditato.
- Privacy e termini: acquisti in-app (account, token di acquisto verificato da Google Play) prima dell'attivazione.

## Limiti noti
- Salvataggi **online**: invariati (12 per account, uno slot per carriera, senza distinzione manuale/automatico). Archivio Plus oggi vale solo per gli slot manuali locali.
- Testi del menu «fino a 5 salvataggi» non cambiano con Archivio Plus (sono coppie di traduzione IT/EN).
- Billing Library 9.1.0 (ultima stabile su Google Maven al 29/11/2026, minSdk 23, Kotlin 2.2.10).


## Apple (StoreKit 2) — aggiunto il 30/11/2026
- **App iOS:** plugin Capacitor `plugins/politicando-billing/ios` (Swift, StoreKit 2, iOS 15+, nessuna dipendenza esterna): `Product.products`, `displayPrice`, `purchase` con `appAccountToken`, `Transaction.updates/currentEntitlements/unfinished`, `AppStore.sync()`, `showManageSubscriptions`, `finish()` solo dopo la conferma del Worker. Una transazione non verificata non viene mai restituita come acquisto. Compilato con `xcodebuild` (simulatore, senza firma).
- **Mappatura degli ID** (`src/data/billing-catalog.js`): i sette acquisti singoli hanno lo stesso ID su Apple e Google. Ad-Free: Google = `politicando_adfree` con i base plan `weekly|monthly|six-months|yearly`; Apple = quattro prodotti del gruppo «Politicando Ad-Free» (`politicando_adfree_weekly|_monthly|_six_months|_yearly`), tutti con l'entitlement `adfree`. I prezzi sono sempre quelli restituiti dallo store.
- **Bundle su Apple:** `politicando_presidential_bundle` va creato su App Store Connect come prodotto **Non-Consumable** (stesso tipo dei due pacchetti singoli); la verifica del Worker concede entrambi i diritti (`wardrobe_presidential` e `accessories`) dalla stessa transazione. Rimborso o revoca ritirano solo i diritti che nessun altro acquisto valido (pacchetto singolo o bundle) concede ancora: acquistare bundle e pacchetto singolo non duplica nulla.
- **Worker** (`worker-billing-apple.js`, integrato in `worker-billing.js`): verifica del JWS con catena di certificati fino ad Apple Root CA - G3 (ancorata, SHA-256 `63343ABF…3E9179`), controllo di bundle ID `it.politicando2026.app`, prodotto, ambiente (Sandbox e Production; mai Xcode), `appAccountToken`; stato autorevole dalla App Store Server API; `POST /api/billing/apple/notifications` (App Store Server Notifications V2: firma, deduplica per `notificationUUID`, eventi fuori ordine ignorati, rinnovi, grace, scadenze, rimborsi, revoche). Migrazione additiva `migrations/0012_billing_apple.sql` (`purchase_apple`).
- **Segreti Cloudflare (non nel repository):** `APPLE_IAP_ISSUER_ID`, `APPLE_IAP_KEY_ID`, `APPLE_IAP_PRIVATE_KEY` (testo del file .p8). Senza di essi la verifica Apple risponde 502 e non concede nulla (fail closed).
- **Fondi Apple:** ledger identico a Google con ID per store (`iap-funds-` + hash di `apple|<transactionId>`); i consumabili Apple non si ripristinano da soli: i fondi già verificati si recuperano dal ledger dell'account.

### Da configurare ancora (non verificabile da qui)
**App Store Connect** (gli 11 prodotti risultano già creati dal titolare: ID attesi sopra, non verificati da questo ambiente):
- URL delle notifiche Server V2 (Sandbox e Production): `https://<worker>/api/billing/apple/notifications`.
- Chiave In-App Purchase (Issuer ID, Key ID, file .p8) da caricare come Cloudflare Secrets.
- Accordo «Paid Applications», dati fiscali e bancari; capability In-App Purchase sull'App ID; prodotti allegati alla versione per la revisione.
**Google Play Console:** prodotto in abbonamento `politicando_adfree` con base plan `weekly` 0,69 €, `monthly` 1,49 €, `six-months` 4,99 €, `yearly` 8,99 €; prodotti singoli `politicando_funds_6000` 0,99 €, `_15000` 1,99 €, `_40000` 3,99 €, `_100000` 6,99 €, `politicando_archive_plus` 1,49 €, `politicando_wardrobe_presidential` 1,99 €, `politicando_accessories` 0,99 €; service account, Pub/Sub RTDN, profilo commerciante. Nulla di questo è stato verificato né creato.
**Legale/commerciale (bloccante per attivare i pagamenti):** titolarità commerciale, profilo commerciante, contratti, informazioni fiscali e coordinate bancarie; Privacy Policy e Termini con gli acquisti in-app. `BILLING_PURCHASES_ENABLED` resta `false`.

## Il flag `BILLING_PURCHASES_ENABLED`: tre valori che non coincidono (5/12/2026)
| Dove | Valore | Fonte |
|---|---|---|
| `wrangler.jsonc` (Worker di produzione, nel repository) | `"true"` | file; istruzione del titolare del 2/12/2026 |
| Cruscotto Cloudflare, Worker di **produzione** | `false` | riferito dal titolare; **non verificabile da qui** (nessun accesso al cruscotto) |
| Worker **TEST** (`wrangler.test.jsonc`) | `"true"` (dal 5/12/2026, dopo questo ciclo) | il percorso acquisti è aperto sul TEST; la verifica server resta fail-closed (nessun accredito senza ricevuta verificata dallo store) e si compra solo con License Tester / Sandbox |

Come si legge: una distribuzione di produzione riscrive le variabili dichiarate nel file (quindi porterebbe il flag a `"true"`); `--keep-vars` conserva soltanto quelle del cruscotto che il file non dichiara. Il valore realmente attivo oggi va letto dal cruscotto, che da qui non è consultabile. **Non è stata fatta nessuna modifica alla produzione.** Per allinearli decide il titolare: o si corregge il file a `"false"` (negozio chiuso ai pagamenti, coerente con il cruscotto) o si accende il cruscotto dopo aver creato i prodotti su Play Console. Finché mancano prodotti e credenziali, in ogni caso nessun acquisto viene verificato né accreditato (fail closed). Il TEST non ha la variabile: gli acquisti di prova richiedono di aggiungerla **solo** a `wrangler.test.jsonc` (`"BILLING_PURCHASES_ENABLED": "true"`) quando il titolare lo decide.

## Prezzi, ripristino e diritti: cosa è verificato (5/12/2026)
* **Prezzi**: mai nel codice. Android legge `ProductDetails` di Google Play; iOS legge `displayPrice` di StoreKit 2; senza prezzo il negozio scrive «Prezzo non disponibile» (`check:billing-client`, `check:billing-storekit`, `check:billing-catalog`). I prezzi «desiderati» scritti qui sopra sono solo l'impostazione da fare su Play Console / App Store Connect.
* **Catalogo e identificativi**: invariati, nessun prodotto duplicato. Il bundle presidenziale concede `wardrobe_presidential` e `accessories`; Ad-Free concede `adfree` e disattiva banner, interstitial e MREC.
* **Acquisto, verifica server, ripristino, diritti, rimborso e sovrapposizioni** (acquisto singolo + abbonamento + bundle): `check:billing-worker` e `check:billing-apple` (verifica lato server con credenziali simulate, diritto attivo finché almeno un acquisto valido lo concede, revoca al rimborso). **Nessun acquisto reale** è stato fatto e nessun prodotto è stato creato negli store.

## Release 1.0.10 (versionCode 11): permesso BILLING e operazioni manuali (5/12/2026)
**Permesso.** `android/app/src/main/AndroidManifest.xml` dichiara direttamente sotto `<manifest>` `com.android.vending.BILLING` (oltre a `INTERNET`); Billing Library 9.1.0 e plugin Capacitor `politicando-billing` invariati. Manifest unito (`processReleaseManifest`) e manifest dentro l'AAB firmato contengono il permesso (prova: `android/release-out/politicando-1.0.10-11-release.aab`, `base/manifest/AndroidManifest.xml`). `check-android` e `check-inmobi-native` attendono ora i due permessi (INTERNET + BILLING). Firma: chiave di upload esistente, impronta SHA-256 identica a quella degli AAB 1.0.6–1.0.8.

**Catalogo e prezzi (impostazione da fare negli store; mai nel codice, l'app mostra solo il prezzo restituito dallo store).**
| Prodotto (ID logico) | Google Play | App Store | Prezzo |
|---|---|---|---|
| `politicando_funds_6000` | prodotto singolo consumabile | consumabile | 0,99 € |
| `politicando_funds_15000` | idem | idem | 1,99 € |
| `politicando_funds_40000` | idem | idem | 3,99 € |
| `politicando_funds_100000` | idem | idem | 6,99 € |
| `politicando_archive_plus` | non consumabile | non consumabile | 1,49 € |
| `politicando_wardrobe_presidential` | non consumabile | non consumabile | 1,99 € |
| `politicando_accessories` | non consumabile | non consumabile | 0,99 € |
| `politicando_presidential_bundle` (guardaroba + accessori) | non consumabile | non consumabile | 2,49 € |
| `politicando_adfree` | UN abbonamento, 4 base plan: `weekly` 0,69 · `monthly` 1,49 · `six-months` 4,99 · `yearly` 8,99 | — | — |
| `politicando_adfree_weekly` / `_monthly` / `_six_months` / `_yearly` | — | 4 abbonamenti nello stesso gruppo | 0,69 · 1,49 · 4,99 · 8,99 |

**Regole del client (verificate dai test, non dagli store):** un prodotto è acquistabile solo se lo store lo restituisce con un prezzo formattato valido (gli abbonamenti Google anche con base plan e `offerToken`); altrimenti «Acquista» è spento con «Disponibile prossimamente» / «Prezzo non disponibile». Nessun prezzo inventato.

**Non verificabile da qui (nessun accesso alle console né a un dispositivo con Play Store/Sandbox):** esistenza e prezzi reali dei prodotti su Play Console e App Store Connect; `GOOGLE_PLAY_SERVICE_ACCOUNT`, RTDN/Pub/Sub, credenziali Apple e notifiche server V2 sul Worker TEST (il codice è fail-closed e testato con credenziali simulate: `check-billing-worker`, `check-billing-apple`). Operazioni manuali del titolare, senza toccare disponibilità pubblica, revisione o pubblicazione: (1) Play Console → Monetizzazione → creare/controllare i prodotti e i prezzi della tabella (un solo abbonamento con 4 base plan); (2) caricare l'AAB 1.0.10 (11) su un test interno e provare con un License Tester; (3) App Store Connect → verificare i 12 prodotti (già configurati, da non ricreare) e provare con Sandbox/TestFlight; (4) sul Worker TEST controllare i segreti `GOOGLE_PLAY_SERVICE_ACCOUNT` e le credenziali Apple; (5) lasciare invariate le variabili del Worker di produzione.

## Release 1.0.11 (versionCode 12): piano settimanale `weekly-vs` e collegamento al Worker (6/12/2026)
- **Piano settimanale.** In Google Play Console il vecchio base plan `weekly` è disattivato e quello attivo si chiama `weekly-vs`. Nel gioco, nel registro acquisti e nel Worker l'ID logico resta `weekly`: `src/data/billing-catalog.js` espone `GOOGLE_BASE_PLAN_ALIASES` / `logicalBasePlan()`; il client (`billing-service.js`) normalizza l'ID dei piani che Google restituisce (e se arrivassero entrambi, vince `weekly-vs`); il Worker (`worker-billing.js`) normalizza il `basePlanId` letto dalla verifica Google, così il registro riporta sempre `weekly`. Prezzo e `offerToken` arrivano da Google Play, mai dal codice. Test: `check-billing-catalog`, `check-billing-client`, `check-billing-worker`.
- **«Acquisti non ancora attivi» nell'app installata da Google Play.** Non è un difetto del client: un'app per lo store legge e scrive SEMPRE il Worker di Produzione (`nativeApiOrigin()`; `check-android --release` rifiuta qualunque indirizzo di Test) e quel banner compare quando il Worker risponde `purchasesEnabled: false`, cioè quando la variabile `BILLING_PURCHASES_ENABLED` del Worker di Produzione non vale esattamente `"true"` nel Dashboard (il valore in `wrangler.jsonc` non basta: il Dashboard prevale se le variabili sono gestite lì). **Operazione del proprietario:** impostare `BILLING_PURCHASES_ENABLED="true"` nel Worker di Produzione solo quando prodotti, prezzi e License Tester sono pronti; io non tocco le variabili di Produzione. Il Worker di Test (`politicando-test`) è dietro Cloudflare Access (risponde 401 a un'app senza token) e non ha il segreto `GOOGLE_PLAY_SERVICE_ACCOUNT`: sul Test gli acquisti restano fail-closed e non accreditano nulla.
- **Prezzi «diversi da quelli configurati».** Il gioco mostra soltanto `formattedPrice` restituito da Google Play per il Paese e la valuta dell'account tester: se in Play Console il prezzo base è in EUR ma l'account tester è in un altro Paese, Google converte nella valuta locale. Controllare in Play Console → Monetizzazione → Prodotti i prezzi per Paese. Nessun prezzo è scritto nel codice.

### Collegare l'app al Worker TEST: cosa manca (6/12/2026)
- Il plugin nativo Android (`PoliticandoBillingPlugin.kt`) non rimappa nulla: restituisce `basePlanId` come lo dà Google; la normalizzazione `weekly-vs` → `weekly` è nel client JS e nel Worker (verificata da test, non su Google Play reale).
- Un'app per lo store non può puntare al TEST (`check-android --release` lo vieta, giustamente). Per una build di prova esiste `POLITICANDO_API_ORIGIN=https://politicando-test.<account>.workers.dev npm run build:www` (nessun segreto nell'APK), ma il Worker TEST risponde 401 perché è dietro Cloudflare Access, e non ha `GOOGLE_PLAY_SERVICE_ACCOUNT`.
- Per verificare un acquisto vero servono, a cura del proprietario: (1) in Cloudflare Access una policy «Bypass» limitata a `/api/*` del solo Worker TEST (mai password nell'APK); (2) il segreto `GOOGLE_PLAY_SERVICE_ACCOUNT` sul TEST (`wrangler secret put -c wrangler.test.local.jsonc`) con accesso a Play Developer API; (3) un account License Tester e una build di prova installabile (applicationId o firma diversi dalla versione Play) con il tag del TEST. Finché mancano, gli acquisti restano non verificati.

## Audit finale del Billing (6/12/2026)

**Corretto nel codice**
- Notifiche Google (RTDN) e Apple (Server Notifications V2): la deduplicazione per `message_id` ora non blocca più i tentativi falliti. Un evento finito in errore (`result` che inizia con `error:`) o rimasto «received» da oltre due minuti viene rielaborato alla riconsegna; un evento già elaborato resta un duplicato (`claimEvent` in `worker-billing.js`).
- «Ripristina acquisti»: «Acquisti ripristinati.» compare solo se il Worker conferma ogni acquisto (HTTP 200 e stato non rifiutato). Errore di rete, risposta incompleta o acquisto rifiutato → «Ripristino non riuscito»; esito parziale → avviso dedicato; lettura dello store fallita ≠ «nessun acquisto».
- StoreKit `purchasesUpdated` (Ask to Buy approvato dopo, rinnovi, altri dispositivi) è collegato al servizio JavaScript: stessa verifica di un acquisto, una sola volta per transazione, ignorato mentre un acquisto o un ripristino è in corso; un fallimento si ritenta all'evento successivo. Il Worker resta idempotente (nessun doppio accredito).
- Catalogo: 9 prodotti Google, 12 Apple (bundle `politicando_presidential_bundle`, quattro Ad-Free Apple), senza duplicati (test automatico).

**Test automatici**: catalogo 20, client 65, Worker 35, Apple 37, StoreKit 23.

**Configurazione Cloudflare**: sul Worker TEST risultano solo `TEST_ACCESS_PASSWORD`, `TEST_SITE_PASSWORD`, `TRANSLATE_API_KEY` (nessun segreto Google/RTDN/Apple: gli acquisti reali non sono provabili su TEST). L'elenco dei segreti di Production non è stato letto (operazione non autorizzata in questa sessione): da verificare a mano i nomi `GOOGLE_PLAY_SERVICE_ACCOUNT`, `GOOGLE_PLAY_PACKAGE`, `RTDN_AUDIENCE`, `RTDN_SERVICE_ACCOUNT`, `APPLE_IAP_ISSUER_ID`, `APPLE_IAP_KEY_ID`, `APPLE_IAP_PRIVATE_KEY` e `BILLING_PURCHASES_ENABLED`.

**Prove reali ancora mancanti**: acquisto, rinnovo, rimborso, Ask to Buy e RTDN/notifiche Apple con account di prova su Play Console e App Store Connect.

## Prezzi del Negozio: controllo e IVA (6/12/2026)

**Cosa fa il client.** Il Negozio mostra soltanto `formattedPrice` restituito da Google Play (`ProductDetails`, per i piani Ad-Free quello della fase di prezzo del piano base). Nessuna IVA, conversione o maggiorazione viene aggiunta nel codice (`src/ui/shop-view.js`, `priceBlock`: stampa la stringa dello store o niente). Senza prezzo valido il prodotto non è acquistabile. Il plugin passa anche `priceMicros` e la valuta (`priceCurrencyCode`), solo per verifica.

**Prezzi attesi** (da confrontare con ciò che Google Play restituisce a un tester italiano: ID, `formattedPrice`, valuta `EUR`, `priceMicros`):

| Prodotto | ID | Prezzo atteso | `priceMicros` atteso |
|---|---|---|---|
| Ad-Free settimanale | `politicando_adfree` / base plan `weekly` (`weekly-vs` in Console) | 0,69 € | 690000 |
| Ad-Free mensile | `politicando_adfree` / `monthly` | 1,49 € | 1490000 |
| Ad-Free 6 mesi | `politicando_adfree` / `six-months` | 4,99 € | 4990000 |
| Ad-Free annuale | `politicando_adfree` / `yearly` | 8,99 € | 8990000 |
| Fondi 6.000 | `politicando_funds_6000` | 0,99 € | 990000 |
| Fondi 15.000 | `politicando_funds_15000` | 1,99 € | 1990000 |
| Fondi 40.000 | `politicando_funds_40000` | 3,99 € | 3990000 |
| Fondi 100.000 | `politicando_funds_100000` | 6,99 € | 6990000 |
| Archivio Plus | `politicando_archive_plus` | 1,49 € | 1490000 |
| Guardaroba presidenziale | `politicando_wardrobe_presidential` | 1,99 € | 1990000 |
| Accessori | `politicando_accessories` | 0,99 € | 990000 |
| Pacchetto presidenziale | `politicando_presidential_bundle` | 2,49 € | 2490000 |

**Non verificabile da qui:** i prezzi realmente restituiti da Google Play e le impostazioni fiscali di Play Console (nessun accesso alla Console né a un dispositivo con Play Store). Se un prezzo italiano risulta più alto di quello atteso, **la correzione va fatta in Play Console, mai nel codice**: Monetizza → Prodotti → Prodotti in-app (o Abbonamenti → piano base) → «Gestisci prezzi» → «Modifica i prezzi locali»; per l'Italia controllare il prezzo locale impostato e, nella finestra «Imposta prezzo», l'opzione «Il prezzo predefinito include le imposte» (Italia: i prezzi al pubblico sono IVA inclusa). Se l'opzione non è attiva, Google aggiunge l'IVA al prezzo base e il cliente italiano vede un importo superiore (per esempio 1,21 € invece di 0,99 €): va attivata, oppure vanno impostati a mano i prezzi locali. Sono modifiche del proprietario; il gioco continuerà a mostrare quel che Google restituisce.

## Annunci Appodeal: caricamento anticipato (6/12/2026)

- **Prima:** l'SDK partiva (consenso → init) solo alla prima richiesta di banner, che aspettava al massimo 6 s (timeout nativo) e, se falliva, riprovava dopo 30 s.
- **Ora:** subito dopo il consenso GDPR e l'inizializzazione (`adapter.warmUp`, avviato all'apertura dell'app e a ogni nuova configurazione) vengono richiesti banner, MREC, interstitial e rewarded, una sola richiesta per formato (il plugin Android ha il nuovo `preload`; per l'MREC una sola richiesta in volo). Con Ad-Free attivo non si richiede nessun formato automatico (resta il rewarded, scelto dal giocatore). Quando un annuncio arriva in ritardo, l'evento nativo `adLoaded` toglie la pausa del tentativo e il gioco lo mostra subito; la pausa dopo un tentativo fallito scende da 30 a 12 s.
- **MREC:** oltre a Notizie, Archivio e Finanze, anche Sondaggi, Risultati e Parlamento (pagine di sola lettura; una pagina ha il banner O l'MREC, mai entrambi; nessuno spazio vuoto: lo spazio si apre solo se l'annuncio è pronto).
- **Log (logcat `PolitAppodeal`):** consenso mancante, SDK non inizializzato, errore di rete (dispositivo offline), no-fill, nessuna risposta in tempo, pronto. Appodeal non espone un errore di rete separato dal no-fill: la distinzione usa lo stato online del dispositivo.
- **Invariati:** banner solo nelle pagine autorizzate, interstitial ogni 5–7 settimane, rewarded solo volontari, Ad-Free spegne tutto l'automatico. Su iOS il plugin non ha ancora `preload` (la chiamata fallisce senza effetti e l'MREC resta a richiesta).
- **Non garantito:** il caricamento dipende dall'inventario di Appodeal; senza inventario non si mostra nulla e non si simula nulla. Verifica su dispositivo e impression nel dashboard: non fatte.

## «Chiudi settimana»: dove andava il tempo (6/12/2026)

Misure in Chrome (headless, stessa carriera, 6 chiusure ripetute dallo stesso salvataggio; la prima di ogni sessione e le altre):

| Carriera | Prima (media) | Dopo (media) |
|---|---|---|
| 60 settimane giocate | 198,9 ms (86,5 la prima, ~221 le altre) | 80,2 ms (112,8 la prima, ~74 le altre) |
| 12 settimane giocate | ~67 ms | ~61 ms |

- **Collo di bottiglia reale:** ogni circa 90 secondi il salvataggio scriveva la cronologia di recupero (centinaia di KB compressi con un compressore JavaScript: ~128 ms su 216 nel profilo, a 60 settimane, e cresce con la carriera) dentro il click. Ora la scrittura avviene dopo il click (1,2 s dopo, e subito se la pagina viene nascosta o chiusa: `flushArchives`); senza scheduler (test, script) è sincrona come prima. Il backup e il salvataggio principale restano nel click.
- **Copie profonde:** le copie del mondo, della società, della carriera e dello stato (`JSON.parse(JSON.stringify())` più volte a settimana) usano `jsonClone` (`src/core/json-clone.js`), identico per risultato e ordine delle chiavi, circa 3 volte più veloce.
- **Altro:** la situazione del giocatore non è più ricalcolata per ogni attività nella Home (−7 ms nel disegno); la rilettura dei salvataggi candidati è condivisa.
- **Invariato** (verificato): lo stato dopo 40–120 settimane con stesso seed e stesse scelte è byte per byte lo stesso prima e dopo (impronte SHA-256 su tre carriere), casualità, eventi, calendario e salvataggi inclusi. Test: `scripts/check-close-week-speed.mjs`.
