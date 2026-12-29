# Audit dell'integrazione pubblicitaria — 1/12/2026 (aggiornato il 2/12/2026)

Metodo: lettura del codice, dei plugin nativi, del Worker e dei test (`check-appodeal`, `check-ads-states`, `check-ads-mrec`, tutti PASS). **Nessun traffico pubblicitario generato, nessuna configurazione di produzione modificata, nessun nuovo provider né nuove pubblicità attivate.** Quanto richiede dashboard dei provider o dispositivi reali è indicato a parte: non è stato verificato e nessun dato di guadagno è inventato.

## 1. Che cosa dimostra il codice

| Voce | Stato nel codice |
|---|---|
| Provider effettivamente collegato | **Appodeal** su Android (SDK 4.4.0) **e su iOS (SDK 4.4.1, `IOS_APPODEAL_ENABLED = true`)**. InMobi è legacy: il codice resta in `ads-config.js` come documentazione, `resolveAds('ios')` è chiuso e il percorso Android non lo usa. |
| Reti in mediazione | Solo gli adattatori dichiarati in `plugins/appodeal-ads/android/build.gradle`: AppLovin 13.6.3.0, Unity Ads 4.17.0.0, Vungle/Liftoff 7.7.9.0, IAB 1.8.1.1. AdMob escluso esplicitamente. |
| Modo | `APPODEAL_MODE = 'production'` con `APPODEAL_PRODUCTION_AUTHORIZED = true`; le build Debug sono forzate in test dal codice nativo. |
| Consenso | `ConsentManager` di Appodeal (GDPR/UMP): nessuna richiesta di annunci prima di `canShowAds()`; opzioni privacy esposte dal plugin. |
| Banner | Allowlist: `panoramica`, `politici`, `partiti-lista`, `ricompense`, `paese` (Cittadini e paese; la pagina «Le mie amministrazioni» è di gestione e non ha banner); attesa 10 s, intervallo minimo 75 s, sessione massima 60 s; bloccato nei momenti che interrompono (scene, voto, notte, report). |
| MREC 300×250 | Allowlist `notizie`, `archivio`, `finanze`; spazio aperto solo se il provider ha un annuncio; Android e iOS. |
| Interstitial | Solo alla chiusura settimana; soglia casuale 4–6 settimane (media 5), distanza minima 5 minuti, al massimo 4 al giorno. |
| Rewarded | Facoltativo; il premio è accreditato solo dopo `onRewardedVideoFinished`, una volta per visione; un video chiuso, fallito o scaduto non premia. |
| Ad-Free | `autoAdsSuppressed` spegne banner, MREC e interstitial; i rewarded restano volontari. |
| Test | `check-appodeal`, `check-ads-states`, `check-ads-mrec` PASS. |

## 2. Problemi individuati (da decidere, non modificati)

1. **Spegnimento d'emergenza remoto non funzionante per Appodeal.** `resolveAppodeal` accetta dal remoto soltanto un blocco `appodeal` (che può solo spegnere i formati), ma l'endpoint del Worker `/api/account/ads/config` serve solo la configurazione InMobi (`adsPublic`): **non esiste un blocco `appodeal`**. Quindi oggi non si può spegnere Appodeal da remoto senza rilasciare un'app nuova. Correzione proposta: far servire al Worker un blocco `appodeal` con soli interruttori (`enabled`, per formato) letti da variabili d'ambiente, mantenendo il vincolo «il remoto può solo spegnere».
2. **Documentazione e commenti obsoleti.** L'intestazione di `src/data/ads-config.js` dice che «InMobi è l'unico provider (Android e iOS)» e che iOS non ha pubblicità; il commento di `src/ui/app.js` (blocco «Advertising: InMobi only») e quello sulla configurazione remota («it is InMobi-only, for iOS») descrivono lo stato precedente. Il comportamento è Appodeal su entrambe le piattaforme. I commenti vanno aggiornati per non confondere i due percorsi; `docs/inmobi.md` va marcato come storico.
3. **Consenso sul pacchetto Debug.** In una prova su dispositivo l'inizializzazione si è fermata con «Internal error: null» sul pacchetto `.dbgtest`: il consenso funziona solo con il pacchetto originale registrato (richiede la build vera e un dispositivo, non verificato).
4. **Diagnostica.** Il codice scrive log diagnostici, ma non c'è un riepilogo remoto di fill rate o errori di caricamento: andrebbe aggiunta una telemetria minimale e anonima (conteggi di richiesta/caricato/mostrato/errore per formato), senza dati personali.

## 2-bis. Interventi del 2/12/2026 (verificati nel codice con test; nessun traffico, nessun nuovo provider)

| Problema | Esito | Verifica |
|---|---|---|
| MREC | **Ripristinato il 3/12/2026** (richiesta del titolare: i quattro formati su Android e iOS). Configurazione `APPODEAL_MREC*` e formato `mrec`, manager, adattatore, pagine `data-mrec-slot` (Notizie, Archivio, Finanze), stili, tipi e plugin Android (`Appodeal.MREC`, `MrecView`) e iOS (`AppodealMRECView`; vista tenuta quasi trasparente finché l'SDK la carica, perché Appodeal carica solo viste in schermo) con `Appodeal.initialize` che include `MREC`; interruttore remoto globale e per formato anche per `mrec`. Il file Swift locale non tracciato è stato **riscritto da zero** nella parte MREC (la versione precedente non aveva copia di backup: da rivedere) e compila sul simulatore iOS (BUILD SUCCEEDED, 3/12/2026). | `check:ads-mrec`, `check:ads-killswitch`, `check:appodeal`, `check:appodeal-ios` |
| `resolveAds()` e `out.mrec` non definito | Corretto: il resolver legacy InMobi non legge più un campo mai inizializzato; una risposta remota completa si risolve senza errore | `check:ads-mrec` |
| Schema Worker ≠ `resolveAppodeal` / kill switch | **Allineati**. Il Worker serve ora un blocco `appodeal` (variabile `APPODEAL_CONFIG`, oppure chiave `appodeal` di `ADS_CONFIG`) nella risposta di `GET /api/account/ads/config`; il blocco può solo **spegnere** (master `mode: "off"` / `enabled: false`, singoli formati `rewarded`, `banner`, `interstitial`) o abbassare il premio. Una variabile mancante o malformata non spegne nulla; da remoto non si accende mai nulla. | `npm run check:ads-killswitch` (Worker locale + `resolveAppodeal`) |
| Kill switch sui Rewarded | Il Worker rifiuta i crediti dei video con premio quando il formato è spento (`403 disabled`); l'app li spegne con lo stesso blocco | `check:ads-killswitch` |
| Offline | L'app conserva l'**ultima risposta** ricevuta per 7 giorni (`politicando.ads-kill.v1`): un formato spento resta spento anche aprendo l'app senza rete. Senza alcuna risposta mai ricevuta valgono i default locali (modalità produzione). Un banner già a schermo si toglie quando il suo formato viene spento. | `check:ads-killswitch` (codice dell'app) |
| Frequenze e documentazione | Banner: pagine in allowlist, attesa 10 s, minimo 75 s tra due visualizzazioni, massimo 60 s; interstitial: solo a chiusura settimana, soglia casuale 4–6 settimane, almeno 5 minuti dal precedente o da un rewarded, al massimo 4 al giorno; rewarded: solo su scelta del giocatore. Commenti di `ads-config.js` e `app.js` aggiornati (Appodeal attivo, InMobi legacy). | `check:ads-mrec`, `check:appodeal` |
| Ad-Free | Spegne banner, MREC e interstitial; i rewarded restano volontari | `check:ads-mrec` |

Per spegnere da remoto senza una nuova versione dell'app: nel dashboard Cloudflare, variabile del Worker `APPODEAL_CONFIG`, per esempio `{"mode":"off"}` (tutto), `{"banner":{"enabled":false}}` (solo il banner) o `{"rewarded":{"enabled":false}}`. Si propaga alla prossima lettura dell'app (all'avvio e ogni 30 minuti) e ai crediti sul server subito.

**iOS.** Il flag `IOS_APPODEAL_ENABLED` presente nella copia di lavoro è una modifica già esistente non committata e non è stato toccato; il codice committato non mostra pubblicità su iOS. La rimozione dell'MREC è stata applicata anche ai sorgenti iOS non ancora committati.

**Ancora aperti (richiedono dispositivi reali o dashboard):** consenso sul pacchetto `.dbgtest` (Android reale), fill rate/eCPM/ricavi per rete, line item e soglie di mediazione, esito reale del modulo di consenso UE e dell'ATT, riconoscimento di `app-ads.txt` da parte delle reti, compilazione del plugin Android dopo la rimozione dell'MREC (modifica sorgente verificata solo staticamente: nessun build Android in questa fase). Telemetria anonima di fill rate/errori: non implementata.

## 3. Che cosa richiede le dashboard o i dispositivi (NON verificato)

- fill rate, eCPM, ricavi e impressioni per formato e rete (dashboard Appodeal, AppLovin, Unity, Liftoff);
- stato dei line item, delle soglie (floor) e dell'ordine delle reti nella cascata di mediazione;
- visualizzazione reale su dispositivo (Android e iPhone/iPad fisici) di banner, MREC, interstitial e rewarded, comprese le dimensioni e le sovrapposizioni;
- esito reale del modulo di consenso nei Paesi UE e dell'ATT su iOS;
- app-ads.txt effettivamente servito e riconosciuto dalle reti.

## 4. Raccomandazioni per il rendimento (da validare con i dati reali)

- verificare in dashboard che per ogni formato ci sia almeno un line item reale per rete (gli avvisi «ADAPTER NOT FOUND» indicano formati senza linea configurata);
- confrontare per paese eCPM e fill rate prima di cambiare le frequenze: le soglie attuali (banner 75 s, interstitial 4–6 settimane, 4 al giorno) sono prudenti e non vanno aumentate senza misure;
- tenere MREC solo nelle pagine di lettura, dove non coprono azioni;
- mantenere Ad-Free coerente: nessun annuncio automatico, rewarded solo su richiesta.
