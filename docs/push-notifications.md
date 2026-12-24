# Notifiche push native — Politicando 2026

Stato: **implementato e verificato con simulazioni** (Worker con D1 di prova, plugin Capacitor simulato, firme FCM/APNs verificate con chiavi generate al volo). **Nessuna consegna reale su un telefono è stata ancora verificata**: finché non c'è almeno una ricezione effettiva su Android e una su iPhone, il sistema non va dichiarato funzionante sui dispositivi reali (vedi «Prova di consegna su dispositivo reale»).

## Cosa c'è

| Parte | File | Ruolo |
| --- | --- | --- |
| Telefono | `src/core/push-client.js` | Permesso (solo quando il giocatore preme «Attiva le notifiche»), token, canali Android, rotta del tocco, deduplica. Esiste solo nell'app installata (Capacitor): il sito non ha push. |
| Impostazioni | `src/ui/menu.js` (`pushSettings`), `src/ui/app.js` | Sezione «Notifiche push sul telefono», distinta dai «messaggi nel gioco» (gruppo Notifiche). Stato, attiva/disattiva, categorie, prova, permesso negato. Il token non è mai mostrato. |
| Server | `worker-push.js`, `worker.js` | `/api/push/status|prefs|register|unregister|test`, coda (`push_outbox`), consegna FCM HTTP v1 (Android) e APNs HTTP/2 con chiave `.p8` (iPhone), rimozione dei token non validi, retry con backoff, limiti di frequenza, pulizia. |
| Dati | `migrations/0016_push_notifications.sql` | `push_devices`, `push_prefs`, `push_outbox`, `push_state`, `push_limits`. Lo schema viene creato anche dal Worker (`CREATE TABLE IF NOT EXISTS`) solo con `PUSH_ENABLED=1`. **La migrazione non è stata applicata a nessun database.** |
| Android | `AndroidManifest.xml`, `res/drawable-*/ic_stat_politicando.png`, `res/values/notification_colors.xml` | `POST_NOTIFICATIONS`, icona piccola bianca monocromatica su fondo trasparente (derivata meccanicamente dall'emblema ufficiale `icons/logo-politicando-640.webp`), accento oro `#C4A66A`, canale predefinito. |
| iPhone | `ios/App/App/AppDelegate.swift` | Inoltra il token APNs (o l'errore) al plugin. L'icona è quella dell'app. |
| Test | `scripts/check-push-server.mjs` (66 verifiche), `scripts/check-push-client.mjs` | Vedi sotto. |

## Categorie

`friend_request` (richieste di amicizia), `challenge` (sfide, inviti, sfida accettata o rifiutata, giocatore entrato, inviti ai tornei, rivincita), `turn_confirmed` (l'avversario ha confermato il turno), `turn_resolved` (turno risolto, partita iniziata), `negotiation` (proposta di trattativa e risposta: solo tra due persone, mai contro l'AI; canale Android `politicando_turns`), `deadline` (mancano poche ore alla scadenza), `match_result` (vittoria, sconfitta, fine partita), `game_news` (comunicazioni importanti: solo infrastruttura, nessuna sorgente automatica; mai promozioni).

Canali Android: `politicando_social`, `politicando_turns`, `politicando_results`, `politicando_news`.

Le notifiche sono **derivate da ciò che il Multiplayer già scrive** (eventi e istantanee): nessuna notifica viene inventata e nessuna cronologia passata viene riproposta (finestre di 48 ore, cursori). Ogni notifica ha una chiave di deduplicazione univoca.

## Comportamento voluto

- Il permesso di sistema **non** si chiede al primo avvio: solo alla pressione di «Attiva le notifiche».
- Permesso negato: la pagina spiega come consentirlo dalle impostazioni del telefono; non si registra nulla.
- Il token viaggia verso il Worker con la sessione dell'account (`Authorization: Bearer`), non è mai restituito dalle API, mostrato in pagina o scritto nei log.
- Più dispositivi per account (massimo 8). Cambio account sullo stesso telefono: il dispositivo passa all'account corrente.
- Disattivazione, uscita dall'account, eliminazione dell'account, scadenza della sessione e token dichiarato non valido dal provider: il token viene eliminato.
- Tocco su una notifica: si apre la pagina dell'evento (`multiplayer`, `multiplayer:friends`, `multiplayer:tournaments`, `multiplayer:match:<id>`, `impostazioni`); se la sessione è scaduta si passa dall'accesso e la rotta aspetta; la stessa notifica vale una volta sola; rotte estranee al gioco sono ignorate. App aperta: un avviso nel gioco (il sistema non mostra nulla); app in background o chiusa: la notifica di sistema.
- Con le credenziali assenti il servizio risponde onestamente (`delivered:false`, nessun finto invio).

## Cosa deve fornire il titolare (nessuna credenziale è nel repository né in questi documenti)

Segreti del Worker (`wrangler secret put <NOME>` nell'ambiente giusto: prima TEST, poi, a verifica fatta, Produzione):

| Nome | Contenuto |
| --- | --- |
| `PUSH_ENABLED` | `1` per accendere il servizio (variabile, non segreto). Senza, `/api/push/*` risponde «non attivo». |
| `FCM_SERVICE_ACCOUNT_JSON` | JSON del service account Firebase con ruolo «Firebase Cloud Messaging API Admin» (progetto Firebase dell'app Android `it.matteobianchi.politicando2026`). |
| `APNS_KEY_P8` | Contenuto della chiave APNs `.p8` (Apple Developer → Keys → Apple Push Notifications service). |
| `APNS_KEY_ID` | Key ID della chiave APNs. |
| `APNS_TEAM_ID` | Team ID Apple. |
| `APNS_TOPIC` | Bundle id iOS: `it.politicando2026.app`. |
| `APNS_ENV` | `development` per le build di prova, `production` per TestFlight/App Store. |

Altro lavoro che solo il titolare può fare:

1. **Android**: creare il progetto Firebase, registrare l'app, scaricare `google-services.json` e metterlo in `android/app/` (non va committato se il titolare preferisce tenerlo privato: il Gradle del progetto applica il plugin Google Services solo se il file c'è; senza, l'app compila ma le push non funzionano).
2. **iPhone**: abilitare la capability «Push Notifications» nel progetto Xcode (crea l'entitlement `aps-environment`) e rigenerare il provisioning profile. Il file di progetto Xcode non è stato modificato da questo lavoro.
3. **Pianificazione**: le notifiche di scadenza arrivano in tempo solo con un cron più frequente dell'attuale giornaliero (`37 3 * * *`): proposta `*/15 * * * *` (o `0 * * * *`) in `wrangler.jsonc`, da decidere dal titolare. Le altre categorie partono subito dopo l'azione che le genera (richiesta di amicizia, turno confermato, ecc.).
4. **Privacy e store**: dichiarare nelle schede degli store l'identificativo del dispositivo / token push (finalità «funzionalità dell'app», collegato all'account, non usato per tracciare); aggiornare `PrivacyInfo.xcprivacy` e il modulo «Sicurezza dei dati» di Google Play di conseguenza. Le informative `privacy.html` / `privacy-en.html` e le pagine di eliminazione account sono già aggiornate.
5. **Icona piccola Android**: la silhouette bianca è derivata dall'emblema ufficiale con una soglia di luminosità; a 24 dp resta una sagoma. Se si vuole una versione disegnata a mano, basta sostituire i cinque `ic_stat_politicando.png` (24/36/48/72/96 px, bianco su trasparente).

## Prova di consegna su dispositivo reale (da eseguire dal titolare)

Prerequisiti: ambiente **TEST** con `PUSH_ENABLED=1` e i segreti sopra, build di prova dell'app con `google-services.json` (Android) / capability Push (iPhone), due account di prova.

1. Installare l'app, accedere con l'account A. Verificare che **non** sia comparso alcun permesso al primo avvio.
2. Impostazioni → «Notifiche push sul telefono» → «Attiva le notifiche»: compare il permesso di sistema; concederlo. Lo stato diventa «Accese su questo telefono».
3. «Invia una notifica di prova»: con app aperta compare un avviso nel gioco; con app in background/chiusa la notifica di sistema con icona piccola bianca e accento oro (Android). **Registrare l'esito** per Android e per iPhone.
4. Dall'account B inviare una richiesta di amicizia ad A con l'app di A chiusa: arriva la notifica; il tocco apre Multiplayer → Amici.
5. Avviare una partita A–B, far confermare il turno a B: A riceve «turno confermato»; il tocco apre la partita.
6. Disattivare le notifiche, ripetere 4: **nessuna** notifica. Riattivarle, uscire dall'account: **nessuna** notifica (il token è stato rimosso).
7. Con sessione scaduta toccare una notifica: si apre l'accesso e, dopo l'accesso, la pagina dell'evento.
8. Ruotare il token (reinstallare l'app o cancellare i dati) e ripetere 3.

Solo dopo l'esito positivo di 3–5 su ciascuna piattaforma le notifiche possono essere dichiarate funzionanti su dispositivi reali.

## Prerequisiti esatti per provare FCM e APNs su telefoni fisici

**Cosa è già pronto nel repository** (verificato con prove simulate, mai con un telefono): plugin Capacitor sincronizzato su Android e iOS; client con permesso solo su richiesta; Worker con registrazione, preferenze, coda, deduplica, ritentativi, token non validi eliminati; migrazione `0016_push_notifications.sql` (identica allo schema del Worker, verificato da `check-push-server`); icona piccola e colore oro; canali Android; inoltro del token APNs in `AppDelegate.swift`; apertura della pagina giusta al tocco (verificata in Chrome con una rotta salvata, non con una vera notifica).

**Android (telefono fisico con Google Play Services, Android 8 o successivo; da Android 13 il permesso viene chiesto a runtime)**
1. Progetto Firebase con l'app Android `it.matteobianchi.politicando2026`; scaricare `google-services.json` in `android/app/`.
2. Account di servizio con ruolo «Firebase Cloud Messaging API Admin»: il suo JSON è il segreto `FCM_SERVICE_ACCOUNT_JSON` del Worker di **TEST**.
3. Build di debug o di prova installata sul telefono (`npx cap sync android`, poi Android Studio o `./gradlew assembleDebug`).

**iPhone (telefono fisico: il simulatore non riceve notifiche APNs reali)**
1. Iscrizione all'Apple Developer Program attiva e App ID `it.politicando2026.app` con la capability «Push Notifications».
2. Chiave APNs `.p8` (Key ID, Team ID): segreti `APNS_KEY_P8`, `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_TOPIC=it.politicando2026.app`, `APNS_ENV=development` per un'installazione da Xcode oppure `production` per TestFlight/App Store.
3. In Xcode: capability «Push Notifications» e «Background Modes → Remote notifications» (crea l'entitlement `aps-environment`), firma con il proprio Team, installazione sul telefono.

**Worker di TEST (mai Produzione per questa prova)**
1. Applicare la migrazione al database di TEST `politicando-accounts-test` (il Worker la crea comunque da solo alla prima richiesta con `PUSH_ENABLED=1`): `npx wrangler d1 execute politicando-accounts-test --remote --file migrations/0016_push_notifications.sql`, con la configurazione di TEST e dopo aver controllato che l'id del database non sia quello di Produzione.
2. Impostare `PUSH_ENABLED=1` e i segreti sopra con `wrangler secret put` nell'ambiente di TEST.
3. Verificare `GET /api/push/status`: `providers.android` e `providers.ios` devono essere `true` solo se i relativi segreti ci sono.
4. Due account di prova (A e B) e la procedura qui sopra («Prova di consegna su dispositivo reale»).

**Stato**: Android — non verificato su telefono; iPhone — non verificato su telefono. Finché i passi 3–5 della procedura non hanno esito positivo su ciascuna piattaforma, le notifiche non vanno dichiarate funzionanti su dispositivi reali.

## Verifiche automatiche

- `node scripts/check-push-server.mjs` — Worker con D1 simulata: stato e validazione, registrazione/rotazione/più dispositivi/cambio account, preferenze e categorie, notifiche derivate dal Multiplayer (amicizia, sfida, accettata, inizio, turno confermato, scadenza, risolto, fine), deduplicazione, firme FCM (RS256) e APNs (ES256) verificate con chiavi generate al volo, token non validi eliminati, retry e `dead` dopo 5 tentativi, logout/unregister/pulizia, prova con limite di frequenza, provider non configurati, nessun token nei log, eliminazione account. I provider sono simulati.
- `node scripts/check-push-client.mjs` — client con plugin simulato: permesso mai chiesto all'avvio, permesso negato, ordine permesso → registrazione, token con la sessione e ruotato senza comparire nei log, canali Android, categorie, rotta del tocco (una volta sola, solo pagine del gioco), disattivazione, nessun account.

## Aggiornamento del 22/12/2026: «Avversario trovato»

- Nuova notifica `match_found`, nella categoria delle sfide: parte quando la ricerca del Multiplayer trova un avversario a gioco chiuso. Chiave unica per partita, quindi arriva una volta sola.
- Il testo contiene soltanto il nome pubblico dell'avversario. Il tocco apre la partita; con la sessione scaduta passa prima dall'accesso.
- La ricerca avanza anche con il cron. Con quello giornaliero attuale la notifica può arrivare con ore di ritardo: consigliato `*/15 * * * *` in `wrangler.jsonc`, decisione del titolare.
- **Dal 23/12/2026 (ZIP56)** il lavoro programmato distingue i due ritmi: un cron che comincia con `*/` (per esempio `*/15 * * * *`) avanza soltanto ricerca, scadenze e notifiche del Multiplayer; pulizie, scadenze dei dati e chiusure restano al cron giornaliero. La pubblicazione su TEST usa `*/15 * * * *`; `wrangler.jsonc` (Production) non è stato toccato. Prova: `scripts/check-cron.mjs`.
- **Stato della prova reale: BLOCKED.** Mancano credenziali Firebase e Apple e un telefono: su TEST `PUSH_ENABLED` non è impostato e nessuna notifica parte. Le prove fatte sono simulate.
- Provato con provider simulati (`check:mp-search`, `check:push-server`, `check:push-client`). **Consegna su un telefono reale: NON ESEGUITO.** Servono credenziali, `PUSH_ENABLED=1` e un dispositivo registrato.


## Aggiornamento del 24/12/2026 (ZIP59): Carriera Multiplayer, club, cinque lingue

- **Eventi nuovi**: invito a una carriera (`career_invite`), ingresso di un giocatore (`career_found`), settimana confermata dall'avversario (`career_week`), proposta di accordo o di confronto (`career_talk`), carriera finita (`career_over`), scadenza vicina (`career_deadline`), invito in un club (`club_invite`). Ognuno appartiene a una categoria che il giocatore può spegnere e ha una chiave che lo fa arrivare una volta sola.
- **Difetto corretto**: `career_week` puntava a una categoria inesistente, quindi non entrava mai in coda. Ora è in `turn_confirmed`.
- **Lingue**: ogni testo esiste in italiano, inglese, francese, spagnolo e russo. Il telefono registra la lingua scelta nel gioco; una lingua sconosciuta torna all'italiano.
- **Tocco**: `multiplayer:career:<id>` apre quella partita; se la partita non c'è più, il gioco lo dice e resta nella Home del Multiplayer.
- **Promesse, leggi ed eventi della carriera da soli** restano messaggi dentro il gioco: la carriera sta sul telefono e il server non la legge, quindi non può avvisare a gioco chiuso.
- Provato con `scripts/check-mp-career-push.mjs`, `check-push-server.mjs` e `check-push-client.mjs`, tutti con provider simulati. **Consegna su un telefono reale: BLOCKED** (credenziali Firebase e Apple, `google-services.json`, capability di Xcode).
