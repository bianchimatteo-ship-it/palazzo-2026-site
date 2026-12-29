# Appodeal su iOS — integrazione, prove e dichiarazioni (26/11/2026)

Bundle ID `it.politicando2026.app` · Apple ID app `6835582269` · Team `29HKABRSNK` · Appodeal iOS App Key `821f290f…6ae` (identificatore pubblico, in `src/data/ads-config.js`).
Versione preparata: **1.0.4 (5)** (la 1.0.3 (4) è quella pubblicata: Apple non accetta un'altra build per una versione già in vendita). Nulla è stato caricato su App Store Connect, inviato in revisione, né committato.

## 1. Che cosa è stato fatto

| Area | Esito |
|---|---|
| SDK | Appodeal **4.4.1** per Swift Package Manager (`plugins/appodeal-ads/Package.swift`), versione esatta |
| Reti | adapter ufficiali Appodeal **AppLovin 13.6.4 (13060401.0.0)**, **Unity Ads 4.20.0 (4200001.0.0)**, **Vungle 7.7.4 (7070401.0.0)** e **IAB (4040101.0.0)**: sono le versioni pubblicate insieme all'SDK 4.4.1 (21/10/2026) |
| Non integrati | AdMob, Meta, InMobi, BidMachine, CocoaPods |
| Linker | `-ObjC` in Debug e Release |
| Plugin | Swift, stessa API JS di Android (`requestConsent`, `initialize`, `loadAd`, `showAd`, `showBanner`, `hideBanner`, `showPrivacyOptions`, `requestTracking`, `diagnostic`, `resetConsentDebug`, `buildInfo`); evento `bannerHeight` |
| Consenso | Stack Consent Manager di Appodeal (GDPR / TCF v2), un solo modulo; poi **una** richiesta ATT, con testo italiano |
| Info.plist | `NSUserTrackingUsageDescription`; **256 SKAdNetwork** e **7 AdAttributionKit** presi dall'API ufficiale della documentazione Appodeal (`neo-mw-backend.appodeal.com/v4/skadn/ids` e `/aak/ids`, uguali alle liste mostrate da docs.appodeal.com/ios/get-started), copie in `ios/ads-config/`; `NSAllowsArbitraryLoads` come richiede la documentazione; nessun permesso di posizione né calendario; nessun `GADApplicationIdentifier` |
| Privacy manifest | `NSPrivacyTracking` = true; Device ID, Advertising Data, Product Interaction, Performance Data, Other Data Types (la tabella ufficiale di Appodeal per l'app senza posizione, senza user ID e senza acquisti); nessun dominio di tracciamento (nessuno dei framework ne dichiara) |
| Gioco | stessa logica di Android: banner solo in `panoramica` (60 s per sessione, pausa 120 s, mai in campagna, voto, scene, report, menu, conferme); interstitial ogni 2 settimane, 180 s, 12 al giorno; rewarded con il sistema di ricompense esistente |
| iPad | nuove regole CSS (`html.platform-ios.has-ad-banner`): la barra laterale finisce sopra il banner e la pagina lascia il suo spazio |
| Worker | il credito del video segue Appodeal anche per iOS (prima era solo Android); i fondi personali sul video valgono anche su iOS (stesso importo di Android) |
| Pagine legali | privacy e termini (IT/EN) aggiornati: Appodeal anche su iOS dalla 1.0.4, ATT, IDFA |

### Banner (progetto)
- Contenitore nativo `UIView` verde **#0a1410** (come la barra del gioco e Android) attaccato ai lati e al **bordo inferiore dello schermo**: il verde copre anche l'area sotto l'Home Indicator. Dentro, centrato in alto, il `AppodealBannerView` dell'SDK (la creatività non viene toccata): **320×50** sugli iPhone e sugli iPad più stretti di 728 pt, **728×90** sugli iPad abbastanza larghi.
- `bannerHeight` = altezza dell'annuncio + safe area inferiore, contata una volta sola (84 su iPhone Face ID, 110 su iPad con indicatore).
- Finché l'annuncio carica il contenitore è sullo schermo ma **trasparente e non toccabile** (l'SDK non carica un banner la cui vista è nascosta o fuori schermo: provato). Nessuna striscia vuota, nessuno spazio tolto al gioco, nessun tocco intercettato. Se non arriva nulla entro 6 secondi la vista sparisce e lo spazio resta 0.
- Larghezza o safe area cambiano (rotazione, Split View, Stage Manager): il contenitore lo vede in `layoutSubviews` / `safeAreaInsetsDidChange` e ricostruisce il banner alla misura giusta.
- Modalità test: `Appodeal.setTestingEnabled(true)` prima dell'init in **ogni** build Debug e **sempre sul simulatore**; una build Release su dispositivo è in test solo se lo chiede il gioco (oggi no: `APPODEAL_MODE = production`). Log `.verbose` solo in Debug, `.error` in Release.

## 2. Prove (simulatori iOS 27.2, annunci di prova dell'SDK)

Gli annunci sono quelli di prova di Appodeal («TEST AD»): nessun annuncio reale mostrato, nessun clic, nessun traffico artificiale. Gli screenshot sono in `docs/qa/ios-appodeal/`.

| Simulatore | Prova | Esito |
|---|---|---|
| iPhone 17 (402×874) | consenso, ATT, init, 3 formati caricati, banner, probe layout | superata: banner 50 + 34 = **84 pt**, barra a 790 = 874 − 84 |
| iPhone 18 Pro (402×874) | consenso, ATT, banner, layout | superata (84 pt) |
| iPhone 18 Pro Max (440×956) | consenso, ATT, banner, **interstitial** (mostrato, chiuso → `shown: true`), **rewarded** (mostrato, completato → `completionId`, `rewarded: true`), **pulsanti della barra con il banner** (Elezioni raggiunto, banner tolto, spazio tornato a 0) | superata |
| iPad Pro 13" (1032×1376) | banner 728×90 in verticale e **orizzontale**, probe | superata: **110 pt**, barra laterale 1266 = 1376 − 110, margine della pagina 110 |
| iPad Pro 11" (834×1210) | banner 728×90, probe | superata (110; laterale 1100) |
| iPad Air 11" (820×1180) | banner 728×90, probe | superata (110; laterale 1070) |
| iPad mini (756×1158) | banner 728×90, probe | superata (110; laterale 1048) |
| iPad Pro 13", larghezza simulata di 500 pt | ricostruzione 320×50, spazio **70 pt** | superata (vedi limiti) |
| iPhone 18 Pro Max, build **Release** per simulatore | plugin registrato e funzionante con l'ottimizzazione di release (consenso, init, interstitial e rewarded caricati) | superata |

Banner su iPad con la creatività di prova: l'SDK disegna il test 320×50 ingrandito dentro la vista 728×90 (sul Pro 11" e in orizzontale appare intero): è la creatività di prova, non il layout.

## 3. Archivio e IPA

- Archivio: `ios/build-release/Politicando-1.0.4-5-20261126.xcarchive`
- IPA firmata: `ios/build-release/export-20261126/App.ipa` (21,7 MB)
- Versione **1.0.4**, build **5**, Bundle ID `it.politicando2026.app`, MinimumOSVersion 15.0
- Firma: *Apple Distribution: RAMONA BIANCHI (29HKABRSNK)*, profilo «Politicando 2026 App Store» (scade 16/11/2027); `codesign --verify --deep --strict` superato
- Nessun codice di collaudo nel binario; 256 + 7 identificativi nell'Info.plist; nessuna porta locale nella CSP; framework: Appodeal, StackConsentManager, UserMessagingPlatform (di Appodeal), AppLovin, Unity Ads, Vungle, adapter e IAB

Come: build web con `POLITICANDO_RELEASE=1 npm run build:www`, `node scripts/cap-sync-ios.mjs`, archivio **non firmato** (`CODE_SIGNING_ALLOWED=NO`) e firma all'esportazione con `ios/build-release/ExportOptions.plist`. La firma manuale passata all'archivio (come per la 1.0.2) ora fallisce perché il pacchetto Swift di Unity Ad Quality contiene un bundle di risorse che non ammette profili di provisioning.

## 4. Non verificabile da qui / da fare

1. **Dispositivo fisico**: annunci reali (la configurazione di produzione dell'app Appodeal iOS e i suoi waterfall non sono stati visti), consenso GDPR su un iPhone in UE, ATT con «Non tracciarmi», banner su un iPhone senza Face ID (nessun simulatore con tasto Home installato).
2. **Split View e Stage Manager**: il simulatore non si pilota da script; il percorso di ridimensionamento è stato provato iniettando una larghezza (500 pt), non con la finestra reale.
3. **Video chiuso prima della fine**: l'annuncio di prova non ha la X prima del completamento; la regola «nessun premio senza `rewardedVideoDidFinish`» è verificata sul codice (`scripts/check-appodeal-ios.mjs`), non con un annuncio chiuso in anticipo.
4. **Worker**: il credito dei video iOS e i fondi su iOS richiedono il deploy del Worker (`worker.js`); finché non è pubblicato, i video premiati iOS non accreditano nulla.
5. **Premio di benvenuto**: la 1.0.4 (5) non è tra le build autorizzate (guardia esplicita in `src/core/welcome-reward.js` e `scripts/check-welcome-reward.mjs`, volutamente non toccata): chi aggiorna alla 1.0.4 senza averlo già ritirato non lo riceverebbe più. Il test `check-welcome-reward` segnala proprio questo. Decisione del titolare.
6. **App Store Connect**: aggiornare l'etichetta privacy (sotto) e le note per la revisione (ATT).
7. **Dashboard Appodeal**: verificare gli identificativi SKAdNetwork segnalati, le unità Banner/Interstitial/Rewarded dell'app iOS e il collegamento delle reti (AppLovin, Unity Ads, Vungle).

## 5. App Store Connect — App Privacy

Dichiarazioni da fare (Appodeal: «App Privacy Details on the App Store», solo l'SDK; le reti collegate dichiarano a parte):

| Tipo | Raccolto | Collegato all'utente | Tracciamento | Finalità |
|---|---|---|---|---|
| Identificatori › ID dispositivo (IDFA/IDFV) | sì | sì | **sì** | pubblicità di terzi, analisi, funzionalità |
| Utilizzo › Interazione con il prodotto (impression, clic) | sì | sì | sì | pubblicità di terzi, analisi, funzionalità |
| Utilizzo › Dati pubblicitari | sì | no | sì | pubblicità di terzi |
| Diagnostica › Dati sulle prestazioni | sì | no | sì | pubblicità di terzi |
| Altri dati (tipo di dispositivo, sistema, rete, operatore) | sì | sì | sì | pubblicità di terzi, analisi, funzionalità, pubblicità dello sviluppatore |
| Posizione | no (nessun permesso richiesto) | | | |
| Acquisti, ID utente impostato dall'app | no | | | |

Restano le dichiarazioni già presenti (e-mail, ID utente, ID dispositivo casuale, contenuto di gioco, foto o video dei loghi). Il modulo di consenso mostra il testo «210 fornitori TCF e 742 partner» di Google UMP/Appodeal. Per la revisione: «La richiesta ATT compare solo su iOS 14.5 o successivo, una volta, dopo il modulo di consenso». I dati delle reti (AppLovin, Unity Ads, Vungle) vanno confrontati con le loro dichiarazioni ufficiali prima dell'invio.

## 6. Come ripetere le prove

```
scripts/ios-qa/launch-device.sh <udid> <file di log>      # installa la build Debug e la avvia con la console
scripts/ios-qa/create-career.js, probe.js, tabs.js, show-interstitial.js, show-rewarded.js
```
Gli script `.js` si copiano in `Documents/qa-script.js` dell'app (solo Debug su simulatore, `DebugScriptRunner.swift`): il risultato è in `Documents/qa-result.json`. `Documents/qa-width.txt` con un numero simula una larghezza della finestra.
