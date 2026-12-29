# Verifica degli acquisti Google Play senza chiavi (Cloud Run)

Stato: **solo TEST**. Produzione non è toccata e `BILLING_PURCHASES_ENABLED` non viene cambiato da questa procedura.
La policy `iam.disableServiceAccountKeyCreation` resta attiva: nessuna chiave JSON, nessuna policy disabilitata.

## Architettura
```
App ─► Worker (verify / restore / rtdn) ──HMAC──► Cloud Run "play-verifier-test" ──ADC──► Android Publisher API
                                                    (identità: politicando-billing)
Play ─► Pub/Sub (play-rtdn-test) ──push con token OIDC──► Worker /api/billing/rtdn
```
- Il **Worker** resta l'unico che accredita, assegna diritti, registra gli acquisti e gestisce restore e duplicati. Non ha più nessuna credenziale Google (`GOOGLE_PLAY_SERVICE_ACCOUNT` non serve più).
- Il **verificatore** (`billing-verifier/`) legge da Google lo stato di UN acquisto e risponde. Non scrive nulla, non accredita. Il package è quello della configurazione, il prodotto deve essere in `products.json` (generato dal catalogo: `node scripts/sync-verifier-products.mjs`).
- **Autenticazione Worker → verificatore**: HMAC-SHA256 su versione, timestamp (ms), nonce, metodo, path e SHA-256 del body (`billing-verifier/signature.js`, file unico usato dai due lati). Finestra ±60 s, nonce monouso, confronto a tempo costante, body max 4 KB, rate limit (120 richieste/min; oltre 10 autenticazioni fallite al minuto il servizio risponde 429 a tutto fino al minuto dopo). Ogni richiesta non valida riceve lo stesso `401`, comprese rotte e metodi sconosciuti.
- **Limite onesto**: il registro dei nonce è in memoria. Il servizio gira con **al massimo 1 istanza** e, quando va a zero, lo dimentica: nei 60 s della finestra un replay di una richiesta registrata resterebbe possibile solo dopo un riavvio. Le operazioni sono letture e acknowledge, idempotenti: un replay non può accreditare nulla (accredita solo il Worker, dopo la risposta positiva di Google).
- **Indisponibilità**: se il verificatore o Google non rispondono (timeout 10 s, un nuovo tentativo con nonce nuovo) il Worker risponde 502 e **non accredita né conferma** l'acquisto: resta non confermato su Google (rimborso automatico dopo 3 giorni se mai verificato) e l'app lo richiede al riavvio con il ripristino. Testato: nessun accredito durante il guasto, un solo accredito dopo.
- **Importo**: `subscriptionsv2` restituisce il prezzo ricorrente (passato al Worker); per i prodotti singoli l'API non lo dà. Non si confrontano importi con prezzi scritti a mano nel codice.

## Cosa crea la procedura e quanto costa
| Risorsa | Scopo | Costo atteso |
|---|---|---|
| Artifact Registry `verifier` (europe-west8) | immagine Docker (~150 MB) | sotto 0,5 GB: gratis |
| Bucket Cloud Build `politicando-billing_cloudbuild` | sorgenti della build | pochi MB: gratis |
| Secret Manager `play-verifier-secret` | segreto HMAC | 1 versione: gratis |
| Cloud Run `play-verifier-test` (min 0, max 1, 1 vCPU, 256 MiB, concorrenza 20, timeout 30 s) | verificatore | gratis nei livelli inclusi (2 M richieste/mese); 0 € a riposo |
| Pub/Sub topic `play-rtdn-test` + subscription push | RTDN | primi 10 GB/mese gratis |
| Service account `rtdn-push-test` | identità del push OIDC (senza chiavi) | gratis |
| Budget "Politicando 5 EUR" | avviso di spesa | gratis |

I prezzi sono quelli di listino che conosco: verifica nella pagina Billing. Il budget **avvisa** (50 %, 90 %, 100 %) ma **non blocca** la spesa: il tetto reale è `--max-instances 1`.

## Comandi Cloud Shell (https://shell.cloud.google.com), in ordine
Dai a ogni gruppo il suo turno; i comandi marcati **[CREA]** creano risorse.

### 0. Controlli di sola lettura (nessun costo)
```bash
gcloud config set project politicando-billing
PN=$(gcloud projects describe politicando-billing --format='value(projectNumber)'); echo "project number: $PN"
gcloud resource-manager org-policies describe iam.allowedPolicyMemberDomains --effective --project=politicando-billing
gcloud resource-manager org-policies describe run.requireInvokerIam --effective --project=politicando-billing
```
**Fermati** se la prima mostra un elenco di domini consentiti o la seconda `enforced: true`: l'accesso pubblico di Cloud Run sarebbe vietato, e si passa a WIF (B).

### 1. Abilita l'API dei budget (gratis)
```bash
gcloud services enable billingbudgets.googleapis.com
```

### 2. [CREA] Repository delle immagini
```bash
gcloud artifacts repositories create verifier --repository-format=docker --location=europe-west8 --description="Politicando billing verifier"
```

### 3. Carica il codice
Sul Mac, dalla cartella del progetto:
```bash
cd ~/Documents/Codex/2026-09-22/politicando-inmobi && rm -f ~/Desktop/billing-verifier.zip && (cd billing-verifier && zip -qr ~/Desktop/billing-verifier.zip . -x "node_modules/*" "*.md")
```
In Cloud Shell: menu ⋮ → **Upload** → `billing-verifier.zip`, poi:
```bash
rm -rf ~/bv && mkdir ~/bv && unzip -q ~/billing-verifier.zip -d ~/bv && ls ~/bv
```

### 4. [CREA] Segreto HMAC (il valore non viene mai mostrato)
Sul Mac: genera e copia negli appunti, poi mettilo nel Worker TEST (due comandi, il secondo legge dagli appunti):
```bash
openssl rand -hex 32 | pbcopy
```
```bash
pbpaste | npx wrangler secret put PLAY_VERIFIER_SECRET -c wrangler.test.local.jsonc
```
In Cloud Shell: incolla lo stesso valore al prompt nascosto (appunti del Mac):
```bash
read -rs S && printf %s "$S" | gcloud secrets create play-verifier-secret --replication-policy=automatic --data-file=- && unset S
```
Poi svuota gli appunti (`pbcopy < /dev/null` sul Mac) e dai al solo account runtime il permesso di leggerlo:
```bash
gcloud secrets add-iam-policy-binding play-verifier-secret --member="serviceAccount:politicando-billing@politicando-billing.iam.gserviceaccount.com" --role="roles/secretmanager.secretAccessor"
```

### 5. [CREA] Build dell'immagine (Cloud Build, ~2 minuti, nel gratuito)
```bash
cd ~/bv && gcloud builds submit --tag europe-west8-docker.pkg.dev/politicando-billing/verifier/play-verifier:v1 .
```

### 6. [CREA] Servizio Cloud Run (privato finché non fai il passo 7)
```bash
gcloud run deploy play-verifier-test --image europe-west8-docker.pkg.dev/politicando-billing/verifier/play-verifier:v1 --region europe-west8 --service-account politicando-billing@politicando-billing.iam.gserviceaccount.com --min-instances 0 --max-instances 1 --cpu 1 --memory 256Mi --concurrency 20 --timeout 30 --no-allow-unauthenticated --set-env-vars PLAY_PACKAGE=it.matteobianchi.politicando2026 --set-secrets VERIFIER_SECRET=play-verifier-secret:latest
```

### 7. Accesso pubblico (protetto dall'HMAC): il punto che può essere vietato
```bash
gcloud run services add-iam-policy-binding play-verifier-test --region europe-west8 --member=allUsers --role=roles/run.invoker
```
Se risponde con un errore di policy: **fermati** e non aggirarlo.

### 8. Prova del servizio (nessun acquisto)
```bash
URL=$(gcloud run services describe play-verifier-test --region europe-west8 --format='value(status.url)'); echo "$URL"
cd ~/bv && VERIFIER_SECRET=$(gcloud secrets versions access latest --secret=play-verifier-secret) node smoke.mjs "$URL"
```
Atteso: `unsigned request → 401` e `signed, fake token → 404 {"error":"not-found"}`.
- `502 google-auth`: Google rifiuta l'identità. Controlla in Play Console → Utenti e autorizzazioni che `politicando-billing@…` abbia "Visualizza dati finanziari" e "Gestisci ordini e abbonamenti". Se i permessi ci sono, è lo scope del token (vedi 8b).
- 8b, solo se serve: il token ADC di Cloud Run ha scope `cloud-platform`; si passa alla modalità con impersonificazione di sé stesso (ancora nessuna chiave):
```bash
SA=politicando-billing@politicando-billing.iam.gserviceaccount.com
gcloud iam service-accounts add-iam-policy-binding $SA --member="serviceAccount:$SA" --role="roles/iam.serviceAccountTokenCreator"
gcloud run services update play-verifier-test --region europe-west8 --update-env-vars PLAY_SCOPE_MODE=impersonate,PLAY_SERVICE_ACCOUNT=$SA
```
Poi ripeti il punto 8. Serve abilitare `iamcredentials.googleapis.com` (gratis): `gcloud services enable iamcredentials.googleapis.com`.

### 9. [CREA] RTDN con Pub/Sub e OIDC
Sostituisci `TEST_WORKER` con l'indirizzo del Worker di TEST (es. `politicando-test.<account>.workers.dev`).
```bash
TEST_WORKER=politicando-test.REPLACE.workers.dev
PN=$(gcloud projects describe politicando-billing --format='value(projectNumber)')
gcloud pubsub topics create play-rtdn-test
gcloud pubsub topics add-iam-policy-binding play-rtdn-test --member="serviceAccount:google-play-developer-notifications@system.gserviceaccount.com" --role="roles/pubsub.publisher"
gcloud iam service-accounts create rtdn-push-test --display-name="RTDN push (TEST)"
gcloud iam service-accounts add-iam-policy-binding rtdn-push-test@politicando-billing.iam.gserviceaccount.com --member="serviceAccount:service-${PN}@gcp-sa-pubsub.iam.gserviceaccount.com" --role="roles/iam.serviceAccountTokenCreator"
gcloud pubsub subscriptions create play-rtdn-test-push --topic=play-rtdn-test --push-endpoint="https://${TEST_WORKER}/api/billing/rtdn" --push-auth-service-account=rtdn-push-test@politicando-billing.iam.gserviceaccount.com --push-auth-token-audience="https://${TEST_WORKER}/api/billing/rtdn" --ack-deadline=30 --min-retry-delay=10s --max-retry-delay=600s --message-retention-duration=1d --expiration-period=never
```
Se uno dei `add-iam-policy-binding` è bloccato da una policy di condivisione per dominio: **fermati**.

### 10. [CREA] Avviso di spesa da 5 € al mese
```bash
gcloud billing projects describe politicando-billing --format='value(billingAccountName)'
```
Copia l'ID dopo `billingAccounts/` e usalo qui (la valuta del budget deve essere quella dell'account di fatturazione; se non è EUR, cambia `5EUR`):
```bash
gcloud billing budgets create --billing-account=BILLING_ACCOUNT_ID --display-name="Politicando billing 5 EUR" --budget-amount=5EUR --filter-projects=projects/politicando-billing --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0
```
Le email vanno agli amministratori dell'account di fatturazione.

## Sul Mac: Worker TEST (dopo il passo 8)
1. In `wrangler.test.local.jsonc` (non versionato) metti `PLAY_VERIFIER_URL` = l'URL del passo 8, `RTDN_AUDIENCE` = `https://<TEST_WORKER>/api/billing/rtdn`, `RTDN_SERVICE_ACCOUNT` = `rtdn-push-test@politicando-billing.iam.gserviceaccount.com`. Il segreto `PLAY_VERIFIER_SECRET` è già stato messo al passo 4.
2. `npx wrangler deploy -c wrangler.test.local.jsonc` (solo TEST).
3. **Play Console → Monetizzazione → Notifiche in tempo reale per gli sviluppatori**: topic `projects/politicando-billing/topics/play-rtdn-test`, "Invia notifica di prova". Il topic è per app: finché Produzione non ha la sua subscription non riceve nulla, ed è voluto (acquisti non attivi).

## Checklist minima
- [ ] 0: nessuna policy blocca `allUsers` né `run.requireInvokerIam`
- [ ] 2–6: repository, segreto, immagine, servizio creati (min 0, max 1)
- [ ] 7: invoker pubblico concesso
- [ ] 8: `smoke.mjs` → 401 / 404
- [ ] 9: topic, subscription push OIDC, ruoli concessi
- [ ] 10: budget 5 € creato
- [ ] Worker TEST con `PLAY_VERIFIER_URL`, `PLAY_VERIFIER_SECRET`, `RTDN_AUDIENCE`, `RTDN_SERVICE_ACCOUNT`
- [ ] Play Console: topic RTDN impostato, notifica di prova ricevuta (log del Worker TEST)
- [ ] Prove reali con License Tester sull'Internal Test: acquisto, duplicato (secondo tap/ripristino), rimborso dalla Play Console, rinnovo di un abbonamento di prova (cicli brevi), verificatore spento (`gcloud run services update play-verifier-test --region europe-west8 --max-instances 0`, poi di nuovo `1`)
- [ ] Produzione e `BILLING_PURCHASES_ENABLED` invariati

## Prove automatiche
`npm run check:billing-verifier` (42 controlli: firma, replay, finestra, rate limit, allow-list, mappatura delle risposte Google, guasti, timeout, nessuna chiave nel codice) e `npm run check:billing-worker` (40, con gli stessi flussi attraverso il verificatore: guasto → nessun accredito → un solo accredito dopo, duplicato, rimborso, rinnovo).
