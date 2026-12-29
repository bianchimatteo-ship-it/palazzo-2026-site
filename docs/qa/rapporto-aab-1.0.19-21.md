# AAB Android 1.0.19 (21): rapporto dei test (28/12/2026)

## Esito: crash corretto, AAB rigenerata

**Le notifiche push richiedono ancora la configurazione Firebase.** In questa AAB non funzionano: mancano `android/app/google-services.json` (progetto Firebase Production) e, sul Worker, `FCM_SERVICE_ACCOUNT_JSON` e `PUSH_ENABLED`. L'app lo riconosce e le salta.

| | |
|---|---|
| File | `android/release-out/politicando-1.0.19-21-PRODUCTION.aab` (stessa copia in `android/app/build/outputs/bundle/release/`) |
| Dimensione | 26.726.119 byte |
| SHA-256 | `3ca9dfc997acf178682b64a955f51ea6f3aac8ea6671792e78dc4ef1bc01a7b7` |
| Certificato di upload | `BC:E5:36:B3:6B:0E:CA:4D:13:73:74:34:8F:87:1D:5F:B5:F9:EC:77:5F:5D:1C:33:A3:5C:23:3A:05:A9:91:02` (invariato) |
| Versione | 21 / 1.0.19; il 21 libero è stato verificato da te in Play Console (non letta da me) |
| Codice | `feature/inmobi-integrazione`, commit `8e6cb29b` più le modifiche locali non in commit |

Da **non** usare: `…-superata-crash-logout.aab` (ha il crash) e `…-intermedia-ae351734.aab` (conservava ancora pulsanti di prova nel codice).

## La correzione

Il plugin push chiamava Firebase anche senza configurazione, e l'app si chiudeva alla disconnessione. Ora il nuovo plugin locale `PushConfigPlugin.java` dice se la build contiene la configurazione; `src/core/push-client.js` chiama Firebase solo in quel caso (in mancanza di risposta vale «non configurato»). Nessuna configurazione simulata o di TEST. Aggiungendo `google-services.json` le push tornano attive senza altre modifiche al codice dell'app.

## Strumenti di prova esclusi dalla build pubblica

`scripts/build-www.mjs`, quando non è indicato un Worker TEST o locale, toglie il codice tra `/*<test>*/` e `/*</test>*/`, svuota `lab-access.js` e `lab-view.js` e si ferma se resta una chiamata riservata ai tester. Nella AAB: nessuna chiamata `/api/testlab`, di prova del Pass, delle casse, del Mega Bundle o della ruota.

Restano il motore `core/test-lab.js` (serve alle situazioni iniziali delle nuove carriere) e alcune frasi nei dizionari di traduzione, senza pulsanti. In TEST le sorgenti sono complete: i tre controlli del Test Lab sono superati. Il sito TEST pubblicato non è stato riaperto.

## Prove

**Su emulatore (reali), senza rete, con un Worker locale al posto di Production, sulla versione debug del codice finale:**

| Prova | Esito |
|---|---|
| Registrazione, login, logout online | PASS |
| Logout offline (richiesta interrotta), revoca inviata al ritorno | PASS |
| Riavvio forzato con account, poi logout | PASS |
| Eliminazione account | PASS |
| Senza Firebase: notifiche dichiarate non attive, nessuna chiamata | PASS |
| Salvataggi e carriera dopo tutte le prove | nessuna chiave mancante o cambiata, salvo il deposito della sessione |
| Caricamento di 390 moduli, quattro schede del negozio | nessuna eccezione, nessun pulsante di prova |
| Errori fatali | 0 |

**Versione release (APK dagli stessi sorgenti):** si avvia e mostra la scelta della lingua, 0 errori fatali negli avvii controllati. Il primo tentativo su un emulatore appena acceso ha dato processo assente e 8 righe di errore fatale nel log, poi sovrascritto: l'origine non è accertata e non si è ripresentato. Login e logout non sono provabili sulla release (WebView non ispezionabile).

**Firebase configurato:** provato solo con un finto plugin (`check-push-client`), perché non esiste una configurazione. **Nessuna consegna push reale.**

**Regressione:** 633 controlli. Otto non superati al primo giro:

| Controllo | Causa ed esito finale |
|---|---|
| calendar-years, poll-election-consistency | tempo scaduto in parallelo; PASS da soli |
| long-run | tempo scaduto; PASS completo a 30 anni (modalità veloce) |
| initiatives-guided | instabile sotto carico; PASS da solo |
| publication | copia del portale non aggiornata; rigenerata, PASS |
| android | copia Android non sincronizzata; PASS dopo la sincronizzazione |
| build-stamp | atteso: prima di un deploy web serve `npm run version:build` |
| published-site | atteso: confronta con il sito pubblico, non aggiornato |

Dopo l'ultima modifica sono stati ripetuti 49 controlli (negozio, Pass, ruota, push, acquisti, Test Lab, navigazione, sicurezza): tutti superati.

## Controlli sulla AAB

Firma, package, 21 / 1.0.19, min 24, target e compile 36, Billing 9.1.0, asset identici a `www/` (più i due file Cordova), unico server di Production nella CSP (tolti anche `127.0.0.1:8791` e `localhost:8791`), 18 valori TEST o di firma cercati in 1.633 file e non trovati. AAB precedenti conservate, `clean` non usato.

`www/` è stata costruita con `POLITICANDO_RELEASE=1`: per ricontrollarla (`build-www --check`) serve la stessa variabile.

## Non fatto

Nessuna prova su telefono fisico, nessuna prova di acquisto. Nessun upload, deploy, commit, push o modifica a Production. Le funzioni online assenti su Production restano come nel piano (`piano-production-2026-12-28.md`).
