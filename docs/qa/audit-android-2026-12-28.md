# Audit Android prima della nuova AAB (28/12/2026)

Branch `feature/inmobi-integrazione`, commit `8e6cb29b` (codice REV9 `bf234223`). Nessuna AAB generata; versione, codice, dipendenze e configurazioni non modificati; nessun commit, push o deploy. Le prove Gradle sono state eseguite in una copia temporanea del progetto.

## Esito: la build è pronta, il rilascio no

La parte Android è a posto. **Non caricare la AAB finché non è deciso il punto B1**: l'app userebbe il server di Production del 7/12, che non ha le funzioni nuove.

**Aggiornamento successivo:** la mancanza di `google-services.json` non è solo un avviso: l'app si chiude alla disconnessione (riprodotto su emulatore). Vedi `rapporto-aab-1.0.19-21.md`.

## Controlli

| # | Controllo | Esito | Dettaglio |
|---|---|---|---|
| 1 | SDK | **PASS** | min 24, compile 36, target 36 (richiesto 36 dal 31/8/2026) |
| 2 | Play Billing | **PASS** | 9.1.0 nel manifest unito, permesso BILLING presente; la versione 9 è ammessa fino al 31/8/2028 |
| 3 | Package, permessi, manifest, Capacitor | **PASS** | `it.matteobianchi.politicando2026`; lint release 0 errori, 17 avvisi (icone, risorse inutilizzate) |
| 4 | Firma | **PASS** | la chiave si apre (`validateSigningRelease`) e coincide con tutte le AAB locali |
| 5 | Ultimo versionCode su Play Console | **NON VERIFICATO** | la Console chiede l'accesso Google |
| 6 | Dipendenze, plugin, Java/Kotlin | **PASS** | Java 21, Gradle 9.6.0, AGP 9.4.1, Kotlin risolto 2.3.0, Appodeal 4.4.0, Firebase Messaging 25.0.1; librerie native allineate a 16 KB |
| 7 | Prodotti | **PASS** nel codice | catalogo e verificatore coincidono: 19 una tantum + `politicando_adfree` |
| 8 | Endpoint release | **PASS** come configurazione, **FAIL** come funzionamento | usa solo Production, nessun riferimento al Worker TEST nel pacchetto; vedi B1 |
| 9 | Segreti | **PASS** | nessuna chiave privata o file sensibile nei file versionati o negli asset (ricerca per schemi noti) |
| 10 | Compatibilità REV9 | **PASS** automatico, **non provata su dispositivo** | compilazione, DEX, classi duplicate, metadati AAR e controlli di apertura, Pass, modalità, Multiplayer superati |

Controlli eseguiti: `check-android --release`, capacitor, app-identity, security, publication, billing (catalogo, worker, verificatore, client), appodeal-safety, sale-locks, pass-seasons, pass-ui, special-modes, modes-pass-billing, opening-scene, boot-splash, qa-ui, navigation, multiplayer-ui, push-client, push-server; Gradle `processReleaseMainManifest`, `compileReleaseJavaWithJavac`, `mergeReleaseNativeLibs`, `checkReleaseAarMetadata`, `checkReleaseDuplicateClasses`, `mergeExtDexRelease`, `lintRelease`, `testDebugUnitTest` (contiene solo il test di esempio). Nessun test strumentale.

Impronta SHA-256 del certificato di upload:
`BC:E5:36:B3:6B:0E:CA:4D:13:73:74:34:8F:87:1D:5F:B5:F9:EC:77:5F:5D:1C:33:A3:5C:23:3A:05:A9:91:02`
Confrontarla in Play Console → Integrità dell'app → Firma dell'app → Certificato della chiave di caricamento.

## Blocchi

**B1. Production è indietro.** Il Worker di Production (deploy del 7/12) risponde 404 a `/api/push/status`, e al commit della 1.0.18 non esistevano Multiplayer, Pass sul server, ruota e casse; le migrazioni erano 12, oggi sono 37. Con la nuova AAB queste funzioni non andrebbero. Due strade:
- aggiornare Production prima del rilascio (backup, migrazioni D1, Worker, verificatore Google su Cloud Run, che è cambiato nel codice il 28/12), con autorizzazione a parte;
- rilasciare sapendo che non funzionano: in questo caso va prima provato che l'app le gestisca senza errori (non verificato).

Quali migrazioni siano già applicate a Production e quale versione del verificatore sia online non è stato controllato.

**B2. Versione.** Confermare in Play Console il codice più alto (anche nei canali di test), poi aggiornare.

## Avvisi

- Manca `android/app/google-services.json`: le notifiche push non possono funzionare su Android. Oggi il pulsante resta nascosto perché Production non ha il servizio; **prima di accendere le push va aggiunto il file**, altrimenti l'attivazione può far chiudere l'app.
- Permessi nuovi rispetto alla 1.0.18: `POST_NOTIFICATIONS` e `c2dm.permission.RECEIVE`. Restano quelli pubblicitari (`AD_ID`, AdServices).
- Pubblicità in modalità `production`: la release mostra annunci veri.
- Da rivedere in Console: Sicurezza dei dati e norme sui contenuti degli utenti (chat, profilo pubblico, Multiplayer).
- Modalità speciali, Pass, casse e Compra tutto risultano chiusi alla vendita; le modalità non esistevano nella 1.0.18.
- Gradle segnala funzioni deprecate che cadranno con Gradle 10 e AGP 10: non blocca ora.
- Non fare `./gradlew clean`: cancella `android/app/build`, dove sono conservate le AAB dalla 1.0.14 alla 1.0.18. Meglio copiarle altrove.

## File da modificare

- `android/app/build.gradle`: `versionCode 21` (provvisorio) e `versionName` (proposto `1.0.19`).
- `android/app/google-services.json`: solo se si attivano le push (non va in Git).

## Prossimo versionCode

**21**, provvisorio: l'ultima AAB locale di produzione è la 1.0.18 (20), la prova interna era la 16.

## Comando per la AAB (dopo B1 e B2)

```bash
cd "/Users/matteobianchi/Documents/Codex/2026-09-22/politicando-inmobi" && npm run build:www && npx cap sync android && npm run check:android -- --release --previous-version-code 20 && cd android && JAVA_HOME="$HOME/Library/Java/JavaVirtualMachines/jbr-21.0.11/Contents/Home" ./gradlew bundleRelease
```

Si ferma da solo se il versionCode non supera 20 (usare il valore letto in Console). Risultato: `android/app/build/outputs/bundle/release/app-release.aab`.
