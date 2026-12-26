# Pubblicazione su Google Play: legale, privacy, Data Safety (26/11/2026)

Documento di lavoro. Nessun dato è inventato: dove la fonte manca è scritto «da confermare». Nessun codice, configurazione pubblicitaria, versione o firma è stato toccato. Nessun commit, deploy o pubblicazione.

## 1. `check-legal --release`: le 9 informazioni mancanti

Il controllo fallisce con 9 voci `required: true`, `status: "mancante"` in `docs/legale-requisiti.json`. Per chiuderne una: inserire il dato nel testo pubblico indicato in «sezione», poi nel JSON mettere `status: "fornito"` e in `provided` una nota di almeno 10 caratteri con **data e fonte** (mai il dato personale, se non pubblico). Il controllo rifiuta `provided` con stato «mancante».

| # | Campo (`id`) | File / sezione | Che cosa serve, in che formato | Valore da fornire |
|---|---|---|---|---|
| 1 | `indirizzo-titolare` | `privacy.html` §1 e `termini.html` §1 (segnaposto `data-placeholder="indirizzo-titolare"`) | Indirizzo postale (via, civico, CAP, comune, Paese) del titolare, in testo semplice nelle due pagine (e nelle versioni inglesi) | Il vero domicilio o residenza del titolare. Va prima decisa con un professionista la necessità per un servizio gratuito gestito da una persona fisica (art. 7 D.Lgs. 70/2003, art. 13 GDPR) |
| 2 | `cloudflare-dpa` | `privacy.html` §5 | Una frase nel §5 sul ruolo giuridico di Cloudflare e sulle garanzie di trasferimento; e `provided` con la prova | Evidenze documentate: quali condizioni/DPA Cloudflare sono state accettate, da chi (un minore non può accettare validamente), ratifica del genitore o riapertura dell'account a nome del genitore, clausole contrattuali standard o Data Privacy Framework, giurisdizione di D1/KV |
| 3 | `minori` | `privacy.html` §10, `termini.html` §6, `docs/minori-e-privacy.md` | Elenco dei Paesi di distribuzione + decisione sull'età minima per Paese; testo di §10 aggiornato | Paesi in cui si distribuisce; soglie di età locali (art. 8 GDPR, Codice privacy 14 anni, altri Paesi UE, COPPA, UK) verificate da fonti ufficiali; decisione se limitare per Paese. Il testo di §10 non menziona la pubblicità: va aggiunta la posizione sulla pubblicità ai 14-17 anni |
| 4 | `diritti-asset` | `termini.html` §4-5 | Dichiarazione scritta di paternità di nome, marchio, illustrazioni, testata «LA POLITICA 24»; elenco di fonti, strumenti e licenze di terzi; esito della ricerca di anteriorità sul nome | Il testo firmato dal titolare (con i genitori, se il titolare è minorenne), l'elenco asset con licenza, la ricerca di anteriorità, chi concede la licenza di distribuzione allo store |
| 5 | `email-fornitore` | `privacy.html` §5-§6 | Frase sul ruolo di Google (Apps Script/Gmail) per l'invio e-mail | Condizioni di Google valide per l'account del gateway (regole sull'età dell'intestatario), ruolo (responsabile o titolare autonomo), oppure spostamento del gateway su un account di un adulto o su un servizio con accordo documentato |
| 6 | `trader-dsa` | Play Console › Dettagli dell'app › stato di operatore; App Store Connect | Scelta «trader / non trader» dell'UE nei due store | La decisione presa con un professionista dal soggetto che detiene l'account. Se «trader», nome, indirizzo e contatti diventano pubblici |
| 7 | `eta-pubblico-store` | Play Console › Pubblico di destinazione, IARC, Data safety; App Store Connect › classificazione e privacy label | Risposte ai questionari | Pubblico 14+ dichiarato in coerenza con i fatti (non si sceglie 14+ per superare i controlli né si chiede Famiglie/Kids); questionario IARC; Data safety (vedi §4). Per Play le firma il genitore intestatario |
| 8 | `rappresentanza-capacita` | `docs/audit-legale-conformita.md` §2; account Cloudflare, Gmail, Play, Apple, Appodeal | Prova scritta | Autorizzazione o subentro dei genitori per i contratti già conclusi (Cloudflare, Google) e per quelli futuri (Apple, Appodeal, altri); valutazione professionale della validità |
| 9 | `admob-futuro` (ora Appodeal) | `privacy.html` §5, `termini.html` §9, Play Console, `docs/appodeal.md`, `docs/google-play.md` | Vedi §2-§4 | (1) «L'app contiene annunci: sì» e dichiarazione ID pubblicitario; (2) scheda Data safety; (3) contratto e account Appodeal intestato a un adulto, con dati di pagamento e fiscali [non verificato]; (4) eventuale accordo sul trattamento dei dati con Appodeal; (5) quale framework di consenso usa il modulo (vedi §2, punto 3); (6) lettura dei permessi dell'AAB (fatta in §3). **`app-ads.txt` è già online** e verificato: questa parte è chiusa |

Il codice può chiudere solo ciò che è testo delle pagine. Le voci 1, 3, 4, 5 e 9 richiedono anche il tuo testo o i tuoi dati nelle pagine; le voci 2, 6, 7, 8 sono atti o dichiarazioni esterni al codice.

## 2. Informativa (privacy.html / privacy-en.html): cosa è già detto e cosa va deciso
Già presente (aggiornato il 25-26/11): Appodeal solo su Android, iOS e sito senza pubblicità; AppLovin, Unity Ads e Vungle; il consenso prima di ogni richiesta; dati che l'SDK può raccogliere secondo l'informativa pubblica di Appodeal; nessun dato del giocatore all'SDK; posizione non richiesta; dati dell'ID video sul server; elenco dei destinatari; termini §9.

Da aggiornare o da decidere (nessuna base giuridica è stata scritta: non va inventata):
1. **§4 Finalità e basi giuridiche:** manca la riga della pubblicità (finalità, base giuridica del trattamento da parte del titolare, ruolo di Appodeal e delle reti: titolari autonomi o responsabili). Serve la decisione del titolare con un professionista.
2. **§5 Destinatari:** Vungle è citata senza il nome del titolare (Liftoff) e senza il rinvio alla sua informativa; mancano i nomi giuridici e l'indirizzo di Appodeal, AppLovin, Unity e Vungle (le pagine non possono avere collegamenti a host esterni: vanno scritti come testo).
3. **Consenso:** la pagina dice «modulo di consenso di Appodeal». L'AAB contiene però `com.google.android.ump:user-messaging-platform` (Google UMP) e l'attività TCF di AppLovin: va confermato dalla documentazione ufficiale di Appodeal se il modulo è il proprio, UMP o altro (IAB TCF), e allineare il testo.
4. **Identificativi e API di sistema** non nominati: ID pubblicitario (AD_ID), App Set ID (`play-services-appset`), indirizzo IP, statistiche d'uso, API AdServices (Topics e Attribution, permessi `ACCESS_ADSERVICES_*`).
5. **§7 Memoria del dispositivo:** non descrive i dati locali della pubblicità (frequenza di banner e interstitial, giornale degli ID di completamento dei video).
6. **§8 Conservazione:** nessuna durata per i dati pubblicitari (dipendono dalle reti) né per le righe `reward_ads` e `reward_ad_funds` del Worker: da allineare con la pulizia automatica.
7. **§9 Diritti:** manca come esercitarli verso Appodeal e le reti (opt-out `appodeal.com/sdk-opt-out`, impostazioni dell'ID pubblicitario di Android, riapertura delle scelte dalle Impostazioni dell'app dove prevista).
8. **§10 Minori:** non nomina la pubblicità; con pubblico 14+ vanno decise le regole per i 14-17 anni (personalizzazione) e, se mai si includessero minori sotto i 13, le Norme per le famiglie di Google Play (non verificate: l'elenco SDK ammessi non è stato letto).
9. **iOS:** le frasi su iOS («nessuna pubblicità, nessun SDK pubblicitario») sono corrette per 1.0.3 (4). L'etichetta privacy di App Store Connect per i dati dell'account è un'attività separata (account Apple non ancora esistente secondo `legale-requisiti.json`).

## 3. Manifest e dipendenze dell'AAB di release (letti, non supposti)
Fonte: manifest unito di release e `./gradlew :app:dependencies --configuration releaseRuntimeClasspath`, versione 1.0.6 (7) / 1.0.7 (8) (stesse dipendenze).

**3.1 SDK pubblicitari e correlati:** Appodeal core 4.4.0 (moduli `advertising`, `analytics`, `consent`, `network`, `ext`, `protobuf-models`); adapter AppLovin 13.6.3.0 con `applovin-sdk` 13.6.3; Unity Ads 4.17.0.0 con `unity-ads` 4.17.0; Vungle 7.7.9.0 con `vungle-ads` 7.7.9; renderer `iab` 1.8.1.1 (`com.explorestack:iab`, MRAID/VAST); `play-services-ads-identifier` 18.3.0; `play-services-appset` 16.0.0; `play-services-cronet`; **`com.google.android.ump:user-messaging-platform`**; ExoPlayer, OkHttp, protobuf. Non ci sono `play-services-ads` (Google Mobile Ads), AdMob, Meta, InMobi, BidMachine.

**3.2 Permessi (13):** `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`, `com.google.android.gms.permission.AD_ID`, `ACCESS_ADSERVICES_ATTRIBUTION`, `ACCESS_ADSERVICES_TOPICS`, `com.amazon.privacypass.ATTEST`, `WAKE_LOCK`, `RECEIVE_BOOT_COMPLETED`, `FOREGROUND_SERVICE`, `VIBRATE`, `com.android.vending.CHECK_LICENSE`, più il permesso interno `…DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`. Rimossi dal plugin: posizione (approssimata e precisa) e storage (lettura/scrittura). **Non determinato** quali librerie portino ciascun permesso, salvo `WRITE_EXTERNAL_STORAGE` (adapter Vungle, rimosso).
Altro: `allowBackup="true"`; provider `AppLovinInitProvider` e `VungleProvider`; attività MRAID/VAST, AppLovin, Unity, Vungle; i debugger di AppLovin MAX sono presenti nel pacchetto.

**3.3 Identificativi che l'integrazione rende possibili** (secondo i permessi e le librerie, non secondo il comportamento osservato): ID pubblicitario Android; App Set ID; indirizzo IP; identificativi del dispositivo e delle installazioni dell'SDK. Il gioco non passa alcun dato proprio all'SDK.

## 4. Prospetto Data Safety (Google Play)

### 4.1 Dati del servizio del gioco (account, salvataggi online) — provati dal codice e dall'informativa
Si raccolgono solo con un account (senza account il gioco non invia dati ai server). Dati criptati in transito (HTTPS; `check-security`). Cancellazione: in app e da `elimina-account.html`.

| Tipo Play | Dato | Raccolto | Condiviso | Finalità | Obbligatorio / opzionale |
|---|---|---|---|---|---|
| Informazioni personali › ID utente / Altre informazioni | Nome utente scelto, ID utente interno | Sì | No (fornitori che trattano per conto del titolare: Cloudflare) | Funzionalità dell'app, gestione dell'account | Obbligatorio per usare l'account (l'account è obbligatorio per avviare una carriera) |
| Informazioni personali › Indirizzo e-mail | E-mail | Sì, solo se inserita | No (Google Apps Script/Gmail per l'invio dei messaggi) | Funzionalità dell'app (verifica, recupero password) | Opzionale alla registrazione |
| Informazioni personali › Altro / identificativi | Impronta della password (non la password) e codice di sessione | Sì | No | Sicurezza, gestione dell'account | Obbligatorio con l'account |
| Attività nell'app / Contenuti generati | Salvataggi delle carriere (dati di gioco inventati) | Sì | No | Funzionalità dell'app | Opzionale (salvataggio online scelto dall'utente) |
| Foto e video › Foto | Loghi dei partiti caricati dall'utente (PNG, JPEG, WebP, fino a 300 KB, 150 per account); **le fotografie dell'avatar non vengono mai inviate** | Sì, solo con un account e dopo conferma | No | Funzionalità dell'app | Opzionale |
| ID dispositivo o altri ID | Identificativo casuale del dispositivo generato dal gioco (non l'ID pubblicitario) per le ricompense | Sì | No | Funzionalità dell'app, prevenzione degli abusi | Obbligatorio per le ricompense con account |
| Attività nell'app | Ricompense riscosse, giorni e tempo di gioco, ID del video completato | Sì | No | Funzionalità dell'app | Obbligatorio per riscuotere |
| Traduzioni (DeepL) | Solo modelli di frase anonimi, nessun dato dell'utente | Non è dato personale | — | — | — |

Da verificare prima di dichiarare: l'indirizzo IP conservato per pochi minuti per limitare le richieste (rate limit) e il contatore sul server: Google lo considera (IP → posizione approssimata/ID) secondo come lo si usa; va deciso se dichiararlo.

### 4.2 Dati raccolti dagli SDK pubblicitari (solo Android) — secondo le fonti
Fonti LETTE: informativa pubblica di Appodeal (appodeal.com/privacy-policy, aggiornata al 18/08/2025) e la pagina Data Safety di Unity Ads (docs.unity.com › grow › ads › privacy › google-data-safety). **NON lette:** pagina Data Safety di Appodeal (404), AppLovin MAX (404 dopo redirect), Vungle/Liftoff (403). Per AppLovin e Vungle non si compila nulla senza la loro fonte.

| Tipo Play | Appodeal (informativa) | Unity Ads (pagina ufficiale) | AppLovin | Vungle |
|---|---|---|---|---|
| Posizione approssimata | «GPS se il permesso è concesso» (qui rimosso); IP | Raccolta e condivisa, obbligatoria; finalità: pubblicità, analisi, funzionalità, antifrode, sicurezza, conformità | da confermare | da confermare |
| Posizione precisa | solo con permesso (rimosso) | No | da confermare | da confermare |
| ID dispositivo o altri ID (ID pubblicitario, identificativi) | Sì | Sì, finalità: pubblicità, analisi, funzionalità, antifrode, sicurezza, conformità | da confermare | da confermare |
| Attività nell'app (visualizzazioni e clic sugli annunci, tempi d'uso) | Sì | Sì, finalità: pubblicità, analisi, antifrode, sicurezza, conformità | da confermare | da confermare |
| Altro: identificativi personali | n.d. | «Personal identifiers», funzionalità dell'app | da confermare | da confermare |
| Cronologia acquisti | n.d. | Sì, pubblicità e analisi | da confermare | da confermare |
| Diagnostica dell'app | n.d. | Sì, funzionalità e analisi | da confermare | da confermare |
| Condivisione con terzi | Sì: fornitori di servizi e inserzionisti che forniscono contenuti tramite l'SDK; partner pubblicitari | Sì (raccolti e condivisi) | da confermare | da confermare |
| Crittografia in transito | informativa: «SSL» (non una dichiarazione SDK) | Sì | da confermare | da confermare |
| Eliminazione dei dati su richiesta | Sì (richiesta via e-mail, non SDK-specifica) | Sì | da confermare | da confermare |
| Obbligatorio o opzionale | Il consenso è a carico dell'editore (modulo di consenso); opt-out dalle impostazioni | Unity: «Required: Yes» nella tabella; consenso richiesto in alcuni regimi | da confermare | da confermare |

**Come compilarla in Play Console, secondo i fatti (decisioni a tuo carico):**
- «L'app raccoglie o condivide dati utente richiesti?» Sì.
- Tipi da dichiarare **come raccolti e condivisi, finalità Pubblicità o marketing (e Analisi, Prevenzione di frodi, Sicurezza)** — fonte Unity e Appodeal: ID dispositivo o altri ID; Attività nell'app (interazioni con gli annunci); Posizione approssimata (se le reti la ricavano dall'IP: confermare con le fonti; il permesso di posizione non c'è); Diagnostica.
- «Opzionale o obbligatorio»: il modulo di consenso chiede l'adesione solo dove la legge lo richiede; Play non permette una risposta per area geografica. Se si dichiara «obbligatorio» non si contraddice Unity; dichiarare «opzionale» richiede di poter dire che l'utente sceglie se i dati sono raccolti: **decisione da prendere con il professionista**.
- Dichiarare anche l'uso dell'**ID pubblicitario** (`AD_ID`) nel modulo apposito della Play Console e «L'app contiene annunci: Sì».
- Il Data safety deve coprire **anche** i dati dei punti 4.1 e quelli di Appodeal/Unity/AppLovin/Vungle; Google ritiene l'editore responsabile dell'esattezza.
- Ricordare che AppLovin e Vungle vanno compilati solo con le loro fonti ufficiali (da leggere da un browser con accesso).

## 5. Serve una nuova build AAB?
- **No** per: informativa e termini (sono sul Worker, `palazzo-2026-site`, cartella `portal`, aggiornabili con un deploy del Worker; l'app apre le pagine pubbliche dal sito e non le contiene), `app-ads.txt` (già online), dichiarazioni Play Console (Data safety, ID pubblicitario, annunci, IARC, pubblico), DSA e account.
- **Sì, solo se** si decidesse di cambiare il pacchetto: togliere permessi di sistema (per esempio `RECEIVE_BOOT_COMPLETED` o `ACCESS_ADSERVICES_*`), aggiungere o cambiare un collegamento alle opzioni privacy nell'app, cambiare consenso o impostazioni per i minori, o modificare reti. Nessuna di queste è richiesta dalle 9 voci.
- Se si pubblica con l'AAB già pronto, la Data safety va dichiarata sui permessi e sugli SDK elencati in §3.

## 6. Cosa devi fornire e cosa resta da fare
**Da fornire (tue informazioni):** indirizzo del titolare; prove e DPA Cloudflare; Paesi di distribuzione e decisione sull'età; dichiarazione di paternità e licenze degli asset; ruolo e account Gmail del gateway; scelta DSA; risposte IARC, pubblico e Data safety (con il genitore intestatario); autorizzazione dei genitori per gli account; contratto e account Appodeal di un adulto, con eventuale accordo sui dati; nomi giuridici e informative di Appodeal, AppLovin, Unity, Liftoff/Vungle; base giuridica della pubblicità.
**Da leggere con un browser con accesso (non raggiungibili da qui):** Appodeal «App Privacy Details»/Data safety, AppLovin MAX Data safety, Vungle/Liftoff Data safety, e la documentazione ufficiale del modulo di consenso.
**Operazioni da completare:** aggiornare `privacy.html`, `privacy-en.html`, `termini.html`, `terms-en.html` con i testi sopra (poi `build-portal`, `check:legal` e deploy del Worker, con tua conferma); portare i requisiti a «fornito» con data e fonte; compilare la Data safety; dichiarare ID pubblicitario e annunci; DSA; IARC; verifica del versionCode; caricare l'AAB (1.0.6 (7) o 1.0.7 (8)); nel dashboard Appodeal creare le unità Banner e collegare AppLovin.
