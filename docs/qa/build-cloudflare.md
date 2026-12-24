# Il controllo «Workers Builds: palazzo-2026-site» sulla richiesta di unione (ZIP58, 24/12/2026)

**Stato: causa circoscritta, correzione NEEDS OWNER.** Il controllo fallisce sui rami diversi da `main` e non dipende dal codice.

## I numeri

Sono stati letti gli esiti di tutte le build della storia del repository.

| Dove stava il commit | Riuscite | Fallite |
|---|---:|---:|
| Punta di `main` quando è stato pubblicato | 39 | 1 |
| Commit che non sono mai entrati in `main` (altri rami) | **0** | **136** |

I commit `9eb2ca8a` (altro ramo, fallito) e `85b9e03f` (`main`, riuscito) hanno `wrangler.jsonc`, `package-lock.json` e `.assetsignore` identici.

## Che cosa è stato escluso, con una prova

| Passo della build | Prova | Esito |
|---|---|---|
| Installazione | `npm ci --dry-run` su una copia pulita del commit pubblicato, con npm 10.9.2, 10.9.8, 10.9.9 e 11 | passa |
| Pacchetto del Worker | `wrangler deploy --dry-run` e `wrangler versions upload --dry-run` | passano: 926 KiB, 23 file |
| Comando dei rami | `wrangler versions upload` **vero** sul Worker di TEST: versione `e8045f6f`, caricata e mai attivata | passa |

Resta l'impostazione della build per i rami nella dashboard: il comando scritto lì, oppure il token che usa. GitHub riceve solo «failure», senza testo, e Wrangler non legge i log delle build.

## Che cosa deve fare il titolare

1. Dashboard Cloudflare → Workers → `palazzo-2026-site` → **Settings → Build**.
2. **Non-production branch deploy command**: deve essere `npx wrangler versions upload`. Quel comando carica una versione senza pubblicarla.
3. **API token**: se è stato creato a mano, deve poter modificare Workers Scripts, KV, R2 e D1. Il pulsante per crearne uno nuovo li include.
4. Aprire l'ultima build fallita: le ultime righe del log dicono quale dei due casi è.

Nessun controllo è stato spento o reso facoltativo.

## Attenzione prima di unire in `main`

Un commit su `main` fa partire `wrangler deploy` su **Production**. Il file `wrangler.jsonc` del repository non contiene quattro variabili che ci sono solo nella copia di lavoro del titolare: `PLAY_VERIFIER_URL`, `RTDN_AUDIENCE`, `RTDN_SERVICE_ACCOUNT` e `GOOGLE_PLAY_PACKAGE`. Wrangler sostituisce le variabili con quelle del file: se in Production sono attive, unendo così si perdono e la verifica degli acquisti Google si ferma. Vanno registrate nel repository, da chi le ha scritte, prima dell'unione.
