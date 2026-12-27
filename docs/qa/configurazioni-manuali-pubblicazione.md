# Configurazioni manuali prima della pubblicazione (27/12/2026)

Solo quello che deve fare il titolare, in ordine di priorità. In fondo c’è l’elenco di ciò che **è già a posto e non va rifatto**.

**Come è stato verificato.** Cloudflare: letti in sola lettura i **nomi** di variabili e segreti dei due Worker (mai i valori). Firma: letti i file del Mac. **Play Console e App Store Connect: nessun accesso da qui**, quindi il loro stato è «da controllare», non «mancante».

**Due Worker, da non confondere**

| Worker | Che cosa serve | Chi lo usa |
|---|---|---|
| `palazzo-2026-site` (**Production**) | il portale con le pagine legali **e tutte le API** (account, salvataggi, acquisti, Multiplayer) | le app degli store: Android e iOS chiamano solo questo |
| `politicando-test` (**TEST**) | il gioco completo nel browser, con password, e le sue API su dati separati | le prove del titolare |

Il codice in Production è fermo al **7/12/2026**. L’app nuova non può funzionare per intero finché quel Worker non viene aggiornato.

---

## Priorità 1 — Senza queste non si pubblica

### 1.1 Versione più alta su Google Play
- **Dove**: Play Console → la tua app → *Test e release* → *Ultime release e bundle* (Esplora app bundle), tutti i canali, comprese bozze e test interni.
- **Che cosa mi serve**: il `versionCode` più alto. Nel progetto c’è **20** (1.0.18). Lo stesso per iOS: App Store Connect → *TestFlight*, ultima build; nel progetto c’è **1.0.6 (8)**.
- **Perché**: un numero già usato viene rifiutato. **Stato**: da comunicare. Non l’ho cambiato.

### 1.2 Portare in Git i valori di Production che sono solo sul tuo Mac
- **Nomi**: `GOOGLE_PLAY_PACKAGE`, `PLAY_VERIFIER_URL`, `RTDN_AUDIENCE`, `RTDN_SERVICE_ACCOUNT` (variabili).
- **Dove**: file `wrangler.jsonc`. Nel tuo file locale ci sono, e ci sono anche nel Worker attivo; nel file salvato in Git no.
- **Conseguenza**: un deploy fatto da GitHub, o da un’altra copia, le **cancella** e gli acquisti Android smettono di essere verificati.
- **Che cosa fare**: confermarmi che posso salvarle nel branch (non sono segreti), oppure pubblicare sempre e solo da questa cartella.

### 1.3 Interruttori di Production
Tutti di tipo **variabile**, nel blocco `vars` di `wrangler.jsonc`. In Production oggi **non esistono**: quella parte del gioco risponde «non disponibile».

| Nome | Valore | Accende | Se manca |
|---|---|---|---|
| `MULTIPLAYER_ENABLED` | `1` | Multiplayer, amici, chat, club, tornei | nessuna partita online |
| `PASS_ENABLED` | `1` | Politicando Pass e Deposito premi | niente stagione né premi |
| `WHEEL_ENABLED` | `1` | Ruota della Fortuna | la Ruota non compare |
| `WEEKLY_CHEST_ENABLED` | `1` | Cassa Argento della settimana | nessuna cassa gratuita settimanale |
| `PUSH_ENABLED` | `1` | notifiche sul telefono | restano solo gli avvisi nel gioco (vedi 2.4) |
| `CHEST_SALES_ENABLED` | `1` | vendita delle tre casse | vendita chiusa: lasciala così fino alla priorità 3 |
| `MEGA_SALES_ENABLED` | `1` | vendita di «Compra tutto» | come sopra |

`BILLING_PURCHASES_ENABLED` è già `true`. **Non** vanno messe in Production: `GAME_WEB`, `ADMIN_PAGE`, `TEST_*`, `QA_*`, `*_TEST_PURCHASES`, `CHEST_TEST_PRICES`, `PASS_STARTS_AT`.

La Stagione 1 va dal 27/12/2026 alle 23:59 al 27/01/2027: decidi se aprirla in Production a stagione iniziata o dalla prossima.

### 1.4 Orari automatici di Production
- **Dove**: `wrangler.jsonc` → `triggers.crons`. Oggi solo `37 3 * * *`.
- **Che cosa serve**: aggiungere `*/15 * * * *` (ricerche, turni, premi di fine stagione, notifiche) e `* * * * *` (settimane delle partite Live).
- **Se mancano**: i premi della stagione e dei club non vengono assegnati da soli e una Live resta ferma finché qualcuno non riapre la partita.

### 1.5 Database di Production
- **Nome**: D1 `politicando-accounts`. Servono le migrazioni nuove fino a `0037_club_life.sql`.
- **Che cosa fare**, nell’ordine: backup (`wrangler d1 export`), confronto dello schema, solo le migrazioni mancanti, controllo dei conteggi. **Mai** `d1 migrations apply` alla cieca. La procedura provata su TEST è in [d1-migrazioni.md](../d1-migrazioni.md).
- **Stato**: non letto e non toccato. Posso guidarti o farlo io **solo** con la tua autorizzazione scritta per Production.

### 1.6 Pubblicare il Worker di Production
- **Quando**: dopo 1.2–1.5 e **prima** di caricare l’app negli store. Le app 1.0.18 già installate devono continuare a funzionare: le API vecchie sono rimaste.
- **Attenzione a «Workers Builds»** su Cloudflare: Dashboard → *Workers & Pages* → `palazzo-2026-site` → *Settings* → *Build*. Il controllo fallisce sulla PR perché il comando configurato lì non è quello giusto: vedi [build-cloudflare.md](build-cloudflare.md).

### 1.7 Dati legali del titolare
Nove voci di `docs/legale-requisiti.json` risultano ancora **mancanti**. Finché lo sono, le pagine legali restano fuori dai motori di ricerca e `npm run check:legal -- --release` fallisce, ed è giusto così.

| Voce | Che cosa serve | Tipo |
|---|---|---|
| `indirizzo-titolare` | l’indirizzo da scrivere in privacy e termini | dato del titolare |
| `rappresentanza-capacita` | chi firma per un minorenne, con quale atto | professionista |
| `cloudflare-dpa` | quale accordo sui dati è stato accettato e da chi | contratto |
| `email-fornitore` | condizioni valide per l’account Google che spedisce le e-mail | contratto |
| `minori` | elenco dei Paesi e regole sull’età in ognuno | professionista |
| `diritti-asset` | dichiarazione su nome, marchio, illustrazioni e testata | documento |
| `trader-dsa` | dichiarazione di «trader» nei due store | store |
| `eta-pubblico-store` | pubblico di destinazione e questionari sull’età | store |
| `admob-futuro` | consenso agli annunci, «Sicurezza dei dati», «Privacy dell’app» per Appodeal | store |

### 1.8 Questionari degli store
- **Play Console** → *Norme* → *Contenuti dell’app*: Classificazione dei contenuti, Pubblico di destinazione (14+), Sicurezza dei dati (messaggi, club, immagini dei club, notifiche, identificativi pubblicitari), Contenuti generati dagli utenti, Annunci: sì, Eliminazione dell’account (`elimina-account.html`).
- **App Store Connect** → *Informazioni sull’app* → *Classificazione per età* (contenuti degli utenti, messaggi, pubblicità) e *Privacy dell’app*.
- **Conseguenza**: senza, la revisione si ferma.

---

## Priorità 2 — Acquisti, e-mail e notifiche

### 2.1 Verificatore Google da ripubblicare
- **Che cosa**: il servizio Cloud Run di `billing-verifier/`. L’elenco dei prodotti (`products.json`) ora comprende Pacchetto Completo, Reazioni, Ruota, casse e «Compra tutto».
- **Dove**: Google Cloud Console → *Cloud Run* → il servizio del verificatore → nuova revisione. Passi in [billing-verifier-cloud-run.md](../billing-verifier-cloud-run.md).
- **Se manca**: un acquisto di quei prodotti viene pagato ma rifiutato dal server; Google poi lo rimborsa.

### 2.2 Prodotti
Stato secondo le ultime informazioni del titolare; da controllare nelle Console. Percorsi: Play Console → *Monetizza* → *Prodotti*; App Store Connect → *Monetizzazione* → *Acquisti in-app* / *Abbonamenti*.

**Già creati (controllare solo prezzo e stato «attivo»)**: `politicando_funds_6000`, `politicando_funds_15000`, `politicando_funds_40000`, `politicando_funds_100000`, `politicando_archive_plus`, `politicando_wardrobe_presidential`, `politicando_accessories`, `politicando_presidential_bundle`, Ad-Free (`politicando_adfree` con quattro piani su Google; `politicando_adfree_weekly`, `_monthly`, `_six_months`, `_yearly` su Apple).

**Da creare**

| ID esatto | Tipo Google | Tipo Apple | Prezzo |
|---|---|---|---|
| `politicando_complete_bundle` | prodotto singolo | non consumabile | quello del tuo listino |
| `politicando_reactions_pack` | prodotto singolo | non consumabile | quello del tuo listino |
| `politicando_wheel_day` | prodotto singolo, consumabile | consumabile | quello del tuo listino |

**Pass Premium**: nel codice non c’è un ID, perché non l’hai ancora confermato. Proposto: `politicando_pass_premium`. Finché non lo confermi il Premium non si può comprare; il percorso gratuito funziona.

Il listino e le differenze di prezzo sono in [negozio-catalogo-prezzi.md](../negozio-catalogo-prezzi.md). Nel codice non c’è nessun prezzo.

### 2.3 Notifiche degli store
- **Google (RTDN)**: Play Console → *Monetizza* → *Configurazione della monetizzazione* → *Notifiche in tempo reale per gli sviluppatori*. Le variabili sono già nel Worker; controllare che l’argomento Pub/Sub sia inserito e premere «Invia notifica di prova».
- **Apple**: App Store Connect → *Informazioni sull’app* → *Notifiche del server dell’App Store*, Versione 2, sia Production sia Sandbox: `https://palazzo-2026-site.bianchimatteo657.workers.dev/api/billing/apple/notifications`.
- **Se mancano**: rimborsi e rinnovi arrivano in ritardo, alla riapertura dell’app.

### 2.4 Notifiche sul telefono (facoltative)
Oggi non configurate in nessun ambiente. Il gioco funziona senza.

| Nome | Tipo | Dove si prende |
|---|---|---|
| `FCM_SERVICE_ACCOUNT_JSON` | segreto | Firebase → Impostazioni progetto → Account di servizio |
| `android/app/google-services.json` | file | Firebase → app Android `it.matteobianchi.politicando2026` |
| `APNS_KEY_P8` | segreto | Apple Developer → Keys → Apple Push Notifications service |
| `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_TOPIC`, `APNS_ENV` | variabili | stessa pagina; topic `it.politicando2026.app`, ambiente `production` |

Su iOS serve anche la capability *Push Notifications* e un profilo rigenerato. Passi in [push-notifications.md](../push-notifications.md).

### 2.5 Appodeal
SDK, chiavi e adapter **non vanno rifatti**. Restano: messaggio di consenso attivo nel pannello di Appodeal, `app-ads.txt` sul sito indicato nella scheda dello store, dichiarazioni della priorità 1.8, prova su un telefono vero. Passi in [appodeal.md](../appodeal.md).

---

## Priorità 3 — Solo se vuoi vendere le casse

1. **Decidere l’età.** PEGI porta a **16** i giochi con oggetti casuali a pagamento. Oggi il gioco è per 14+. O la vendita, o il 14+.
2. **Creare** `politicando_chest_argento`, `politicando_chest_tricolore`, `politicando_chest_presidenziale` (consumabili) e, se vuoi, `politicando_mega_bundle` (non consumabile), con i tuoi prezzi.
3. **Escludere Brasile e Belgio** dalla disponibilità di quei quattro prodotti, in tutti e due gli store. Il Worker li esclude già.
4. **Rifare i questionari** dichiarando gli oggetti casuali a pagamento.
5. **Far rileggere** i termini a un professionista: oggi dicono che le casse non sono in vendita.
6. **Provare** acquisto, chiusura dell’app durante il pagamento, ripristino e rimborso con un account di prova.
7. **Per ultimo**: `CHEST_SALES_ENABLED="1"` (e `MEGA_SALES_ENABLED="1"`).

Dettagli in [casse-negozio.md](casse-negozio.md).

---

## Priorità 4 — Prove che posso solo preparare

- Un telefono Android e un iPhone veri: primo avvio con la nuova apertura, carriera, chiusura e ripresa.
- Aggiornamento **sopra** la 1.0.18 con una carriera già iniziata.
- Due persone su due reti: sfida, Live, club, chat, blocco, segnalazione.
- Acquisto, ripristino e rimborso di prova in tutti e due gli store.
- Un annuncio per ogni formato e nessuno con Ad-Free.

---

## Già a posto: non rifare

| Che cosa | Verifica |
|---|---|
| Segreti di Production: `PLAY_VERIFIER_SECRET`, `APPLE_IAP_PRIVATE_KEY`, `APPLE_IAP_KEY_ID`, `APPLE_IAP_ISSUER_ID`, `EMAIL_GATEWAY_SECRET`, `TRANSLATE_API_KEY`, `ADMIN_SETUP_CODE` | presenti; il valore non è leggibile |
| Variabili di Production: acquisti, verificatore, RTDN, e-mail, traduzioni, conservazione | presenti nella versione attiva |
| Segreti di TEST: `TEST_ACCESS_PASSWORD`, `TEST_SITE_PASSWORD`, `PLAY_VERIFIER_SECRET`, `TRANSLATE_API_KEY` | presenti. Le chiavi Apple su TEST mancano: servono solo per provare la Sandbox lì |
| Archivi R2 e KV, database D1 dei due ambienti | collegati e separati |
| Chiave di caricamento Android | `android/keystore.properties` punta a `politicando-upload-v2.jks`, alias `uploadv2`. **Fanne una copia fuori dal Mac.** Nel Mac ci sono anche altre chiavi (v1, v3): non usarle |
| Android | `it.matteobianchi.politicando2026`, SDK 36, minimo 24 |
| iOS | `it.politicando2026.app`, team `29HKABRSNK`, certificato e profilo «Politicando 2026 App Store» validi fino al 16/11/2027 |
| Titolarità degli account sviluppatore | registrata come fornita |

`APPLE_BUNDLE_ID` e `APPLE_APP_ID` non servono: il codice ha già i valori giusti. `GOOGLE_PLAY_SERVICE_ACCOUNT` non serve: lo sostituisce il verificatore.
