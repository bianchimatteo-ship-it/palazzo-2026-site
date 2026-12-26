# Plugin Swift iOS di Appodeal — copia di sicurezza e verifica (4/12/2026)

## Copia di sicurezza
Prima di qualunque intervento è stata salvata una copia identica del plugin Swift in
`docs/qa/backup-swift/AppodealAdsPlugin.swift.20261203-2300.bak` (612 righe). Il file di lavoro
`plugins/appodeal-ads/ios/Sources/AppodealAdsPlugin/AppodealAdsPlugin.swift` è **identico** alla copia (`diff` senza differenze): in questo giro non è stato modificato nessun file Swift, quindi nessuna modifica del proprietario è andata persa. La cartella `plugins/appodeal-ads/ios/` e `Package.swift` risultano non tracciati da Git: sono del proprietario e **non sono stati inclusi in nessun commit**.

## Confronto precedente / attuale
Non esiste una versione precedente in Git (la cartella iOS del plugin non è mai stata committata), quindi il confronto è con la copia di sicurezza: nessuna differenza. Il documento `docs/qa/appodeal-ios-2026-11-26.md` (del proprietario) descrive il progetto del banner e le prove sui simulatori.

## Integrazione verificata (statica, senza SDK a pagamento)
| Voce | Esito |
|---|---|
| Metodi del plugin | `prepareMrec`, `showMrec`, `moveMrec`, `hideMrec` presenti (righe 29–32), accanto a banner, interstitial e rewarded |
| Tipi inizializzati | `[.interstitial, .rewardedVideo, .banner, .MREC]` (riga 214); `setAutocache(false, types: .MREC)`: la vista MREC si carica solo quando una pagina di lettura la chiede |
| Rewarded | resta volontario (il credito lo decide il Worker; Ad-Free non lo spegne) |
| Capacitor | `capacitor.config.json`: `ios.includePlugins` = `politicando-appodeal-ads` + `politicando-billing`; `CapApp-SPM/Package.swift` espone `PoliticandoAppodealAds` e `PoliticandoBilling` |
| Kill switch | generale, per piattaforma (`android`/`ios`) e per formato, anche dentro il blocco della piattaforma: `appodealKillSwitch` / `resolveAppodeal`, testato da `scripts/check-ads-killswitch.mjs` |
| Test | `check-appodeal-ios`, `check-ads-mrec`, `check-appodeal-safety`, `check-appodeal`, `check-inmobi-native` (aggiornato a iOS 1.0.4 (6) con i due plugin) |

## Che cosa non è verificabile qui
La compilazione e la prova sui simulatori richiedono Xcode, la risoluzione dei pacchetti Swift (rete) e gli annunci di prova dell'SDK: sono già documentate dal proprietario per i formati banner, interstitial e rewarded; la prova a schermo dell'MREC iOS non è stata ripetuta in questo giro. Nessun annuncio reale è stato mostrato e nessun traffico è stato generato.
