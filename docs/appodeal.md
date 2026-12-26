# Appodeal — pubblicità delle app Android e iOS

Stato (aggiornato con l'aggiornamento generale): **integrazione completa; Debug SEMPRE in modalità test, Release in produzione solo con configurazione esplicita e coerente**. **Android e iOS usano Appodeal** (iOS 4.4.1, `IOS_APPODEAL_ENABLED = true`); **il sito non mostra nessuna pubblicità**. `docs/ios-senza-pubblicita.md` descrive la situazione precedente ed è superato.

## Cosa c'è
| Cosa | Dove |
|---|---|
| SDK | Appodeal Android **4.4.0** (stabile), `com.appodeal.ads.sdk:core`, Maven `https://artifactory.appodeal.com/appodeal` (`android/build.gradle`) |
| Bridge nativo | `plugins/appodeal-ads` (Kotlin e Swift, Capacitor 8), plugin `AppodealAds`, Android e iOS |
| Adapter JS | `src/data/repositories/appodeal-adapter.js` (stesso contratto dell'adapter InMobi) |
| Configurazione | `src/data/ads-config.js` (`APPODEAL`, `APPODEAL_MODE`, `resolveAppodeal`) |
| Test automatico | `npm run check:appodeal` (plugin finto: nessuna rete, nessun annuncio) |

Dashboard ID `790468` · App Key Android in `ads-config.js` (identificativo pubblico, non un segreto) · placement **`default`**.

## Reti: Autoconnection
Si mantiene l'autoconnessione di Appodeal: l'app dà **solo la App Key**, mai un id di rete. Adapter inclusi: `applovin` 13.6.3.0, `unity_ads` 4.17.0.0 e `vungle` 7.7.9.0 (aggiunto il 26/11/2026: era ON nella dashboard ma assente dall'app, quindi l'SDK non lo registrava; dipende solo dal core Appodeal [4.0.0,5.0.0) e da `play-services-ads-identifier`, non da Google Mobile Ads; il suo permesso `WRITE_EXTERNAL_STORAGE` e il `READ_EXTERNAL_STORAGE` implicito sono rimossi dal manifest del plugin).
**Non inclusi**: AdMob, Meta, InMobi (né standalone né adapter), e **BidMachine**, perché il suo adapter dipende da Google Ad Manager (`io.bidmachine:ads.networks.gam`), cioè dall'SDK Google Mobile Ads. Se negli annunci di test o reali servissero altre reti (le «starred» del Mediation Wizard), si aggiungono in `plugins/appodeal-ads/android/build.gradle` dopo aver controllato le loro dipendenze.

## Modalità (regole in vigore)
* **Debug (`FLAG_DEBUGGABLE` / `BuildConfig.DEBUG`)**: `Appodeal.setTesting(true)` è deciso dal codice nativo e **prevale su qualunque configurazione JavaScript, remota o di produzione**; una richiesta «production» in Debug viene rifiutata e annunciata nei log (`production requested in a DEBUG build: refused, test ads forced`). Nessun annuncio reale in sviluppo.
* **Release**: annunci reali solo se `APPODEAL_MODE = 'production'` **e** `APPODEAL_PRODUCTION_AUTHORIZED = true` (autorizzazione commerciale del titolare) **e** App Key ben formata. Il build Gradle di una Release **rifiuta** configurazioni incoerenti (copie `src`/`www`/Capacitor discordi, produzione non autorizzata, chiave malformata, modalità sconosciuta) — `android/app/build.gradle`.
* Banner: Promise serializzate che non restano mai rifiutate, operazioni con timeout, pausa di **75 s dopo la sessione precedente, persistente** (`politicando.ads.v1`), durata massima **60 s** con timer esatto, controllo al ritorno dal background (`ads-manager.js`).

## Modalità storiche
* `test` (**predefinita**): `Appodeal.setTesting(true)`, solo creatività di test, nessun incasso.
* `off`: nulla viene chiesto né mostrato.
* `production`: ammessa solo con `APPODEAL_PRODUCTION_AUTHORIZED = true` (vedi sopra); altrimenti degrada a `test`. Per attivarla serve l'autorizzazione commerciale del titolare e una modifica deliberata di quella costante (+ `APPODEAL_MODE = 'production'`). Un valore remoto non può mai attivarla; può solo **spegnere** (`remote.appodeal.mode = 'off'` o `enabled: false`, o un singolo formato).

## Formati
* **Banner**: solo sulle pagine dell'elenco `APPODEAL_BANNER_PAGES` (`src/data/ads-config.js`: panoramica, politici, partiti-lista, ricompense, paese), mai in scena, voto, notte elettorale, report, menu o primo avvio; sta sopra la barra (margine), non copre i contenuti. **Compare subito** (`delayMs: 0`); non ricompare prima di 75 s dalla sessione precedente e resta al massimo 60 s.
* **MREC (300 × 250)**: solo nello spazio proprio in fondo alle pagine di lettura **Notizie, Archivio, Finanze, Sondaggi, Risultati, Parlamento, Quirinale e Attuazione** (le ultime due aggiunte il 23/12/2026: finiscono con testo; lo spazio non si apre se entro 160 px dalla fine c’è un pulsante che conferma, vota, salva o compra) (`APPODEAL_MREC_PAGES`); **compare subito** (`delayMs: 0`), una pagina porta il banner **o** il MREC, mai entrambi; non ricompare prima di 90 s, al massimo 120 s a sessione, 20 richieste al giorno.
* **Interstitial**: solo alla chiusura di una settimana (pausa naturale), **ogni 5–7 settimane, 6 in media** (la soglia successiva si estrae a caso dopo ciascuno; `everyWeeks: 6, weeksMin: 5, weeksMax: 7`), mai a meno di 5 minuti dal precedente o da un rewarded, al massimo 4 al giorno; mai in notte/scena/voto/campagna/wizard; se non è disponibile non si blocca nulla. (Prima: ogni 2 settimane; sostituito in questo giro.)
* **Senza pubblicità (Ad-Free)**: spegne **banner, interstitial e MREC** (il catalogo `src/data/billing-catalog.js` elenca tutti e tre); non tocca i video con premio, che restano una scelta del giocatore.
* **Rewarded**: sempre facoltativo (pulsante della pagina Ricompense). Il premio nasce **solo** da `onRewardedVideoFinished` (completamento ufficiale); chiusura anticipata, errore o scadenza non danno nulla; un id di completamento nuovo per ogni video (`apd-…`), accettato dal Worker **una sola volta per tutte le categorie** (`/api/account/ads/reward`). Premi: `sondaggi` +0,15 punti per 3 sondaggi nazionali, `fondi` +1.000 €, `tesoreria` +1.200 €, `preparazione` +4 (tetto 100). **Nessun limite commerciale** ai video ordinari; restano un solo video alla volta, i tetti reali delle risorse e, per il Pass, 2 video XP al giorno per account (50 XP l'uno) e un solo video per raddoppiare ogni premio generale.

## Privacy
Consenso **tramite Appodeal** (`ConsentManager`): aggiornamento a ogni avvio, modulo mostrato solo quando richiesto (GDPR/SEE, Italia), nessuna richiesta di annunci senza `canShowAds()`, voce «opzioni privacy» nelle impostazioni (`showPrivacyOptionsForm`). Al SDK **non** si passa alcun dato del giocatore (niente id utente, posizione, età, genere, filtri o segmenti): le scelte politiche simulate non servono mai alla profilazione. I permessi di posizione che gli SDK possono dichiarare sono rimossi dal manifest. Aggiornare la scheda Data safety di Google Play secondo la guida Appodeal «App Privacy Details» prima della pubblicazione.

## Cosa NON è stato verificato (ambiente senza dispositivo)
La visualizzazione di banner, interstitial e rewarded su dispositivo, il modulo di consenso reale, i log `PolitAppodeal`/`Appodeal` e la **prima impression nel dashboard** richiedono un telefono Android: vedi «Prova su dispositivo».

## Prova su dispositivo
1. `npm run build:www && npx cap sync android`, poi `cd android && ./gradlew :app:installDebug` (o Android Studio → Run) con un telefono in debug USB.
2. `adb logcat -s PolitAppodeal Appodeal` per vedere: consenso, init, `interstitial loaded/shown/closed`, `rewarded finished`, `banner loaded/shown`.
3. Banner: apri la Home. Interstitial: chiudi due settimane. Rewarded: pagina Ricompense → video.
4. Dashboard Appodeal (app 790468): le richieste di test non contano come reali; serve almeno una richiesta reale per attivare le reti.


## Avvisi nei log (analisi)
* `IllegalArgumentException: Required value was null`: **causa NON confermata**. Ipotesi: eccezione interna all'SDK Appodeal 4.4.0 (un `requireNotNull` nel caso d'uso di rete / configurazione), non nel bridge dell'app (il bridge Kotlin non usa `requireNotNull` né `!!` su dati dell'SDK: verificato leggendo `AppodealAdsPlugin.kt`). Non ha impedito l'inizializzazione negli avvii osservati. Per chiuderla serve lo stack completo (`adb logcat`) da un dispositivo collegato: in questa sessione il Xiaomi non era raggiungibile.
* `bidmachine adapter not registered`: atteso. BidMachine **non** è incluso di proposito (dipenderebbe da Google Ad Manager / Google Mobile Ads, che non vogliamo). Non va aggiunto per far sparire l'avviso.

## Stato per piattaforma e per interruttore (5/12/2026)
* **Android**: Appodeal 4.4.0, formati banner, interstitial, rewarded e MREC; modalità `production` autorizzata dal titolare (`APPODEAL_PRODUCTION_AUTHORIZED = true`).
* **iOS**: stessa integrazione (Appodeal 4.4.1, `IOS_APPODEAL_ENABLED = true`, plugin Swift in `plugins/appodeal-ads/ios`, non modificato da me). La **compilazione iOS e la prova a schermo (banner, interstitial, MREC) non sono state eseguite in questo giro**: richiedono Xcode, rete e annunci di prova su un dispositivo o simulatore; vedi `docs/qa/verifica-plugin-swift-2026-12-04.md`. `IOS_ADS_ENABLED` (flag InMobi) resta `false`: InMobi non è più usato.
* **Interruttori**: generale (`remote.appodeal.enabled`/`mode: 'off'`), per piattaforma (`remote.android` / `remote.ios`) e per formato (`rewarded`, `banner`, `interstitial`, `mrec`); un valore remoto può solo spegnere, mai accendere. Verificati da `check:ads-killswitch`, `check:ads-states`, `check:ads-mrec`, `check:appodeal`, `check:appodeal-ios`, `check:appodeal-safety`.
* **InMobi** è **legacy**: il codice e `docs/inmobi.md` restano nel repository ma non sono usati (nessun annuncio InMobi in nessuna piattaforma).

## Metriche (22/12/2026)
Contatori di **eventi reali**, per formato e piattaforma: richieste, caricamenti riusciti (fill), impression confermate dal callback dell'SDK, no-fill, timeout, errori, chiusure. Un'impression non si conta mai dalla sola chiamata a `show()`.
* **Fill Rate** = fill / richieste. **Display Rate** = impression confermate / fill.
* **Ricavi ed eCPM** non sono calcolati né stimati dal gioco: si leggono solo nella dashboard Appodeal.

## Verifica dei video premiati e rischio residuo
Il progetto **non** usa la verifica server-to-server di Appodeal. Il premio si basa sul callback ufficiale di completamento dell'SDK e su un ID di completamento che il Worker accetta una volta sola, con autenticazione e limiti di frequenza. Rischio residuo: un dispositivo manomesso potrebbe fabbricare un callback; il danno è limitato a risorse di gioco e al tetto XP giornaliero. Per eliminarlo serve attivare la verifica S2S nella dashboard Appodeal.
