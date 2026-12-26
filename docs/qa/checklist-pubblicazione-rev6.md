# Checklist di pubblicazione REV6 (26/12/2026)

Che cosa manca fra il gioco che è su TEST e gli store. Le voci **obbligatorie** fermano la pubblicazione.

## A. Cose che devo fare io (titolare)

### Dati e documenti (obbligatori)

| # | Che cosa | Requisito | Chi lo convalida |
|---|---|---|---|
| 1 | Indirizzo di chi offre il servizio, da scrivere in privacy e termini | `indirizzo-titolare` | professionista |
| 2 | Accordo sui dati con Cloudflare e chi lo ha firmato | `cloudflare-dpa` | professionista |
| 3 | Paesi di distribuzione e regole sull'età in ciascuno | `minori` | professionista |
| 4 | Dichiarazione su marchio, illustrazioni, testata e licenze | `diritti-asset` | professionista |
| 5 | Account Google che spedisce le e-mail: condizioni valide e intestazione | `email-fornitore` | professionista |
| 6 | Dichiarazione di «trader» nei due store | `trader-dsa` | titolari degli account |
| 7 | Pubblico, classificazione per età (IARC e Apple) | `eta-pubblico-store` | titolari degli account |
| 8 | Chi firma i contratti al posto di un minorenne | `rappresentanza-capacita` | professionista e genitori |
| 9 | Appodeal: consenso, «Sicurezza dei dati» e «Privacy dell'app» | `admob-futuro` | titolari degli account |

Quando hai un dato, scrivilo in `docs/legale-requisiti.json` e nelle pagine, poi lancia:

```bash
npm run check:legal -- --release
```

### Decisioni

1. **Probabilità delle casse.** Non sono mostrate, come hai chiesto. Google Play e Apple le chiedono prima di vendere premi casuali. Finché non decidi, casse e «Compra tutto» non si possono vendere; vincerle giocando va bene. Strade possibili in [casse-negozio.md](casse-negozio.md).
2. **Pass Premium.** Confermare l'ID proposto, `politicando_pass_premium`, prima di crearlo. Contiene una Cassa Argento: dipende anche dal punto 1.
3. **Messaggi dei club.** Tenerli finché non vengono tolti, come oggi, o cancellarli dopo un certo tempo.
4. **Interruttori di Production.** Oggi la configurazione di Production **non accende** `MULTIPLAYER_ENABLED`, `PASS_ENABLED`, `WHEEL_ENABLED` e `WEEKLY_CHEST_ENABLED`, e ha un solo orario automatico. Senza, chi aggiorna l'app non trova queste parti. Decidere quali aprire e quando.

### Play Console

- Leggere il `versionCode` più alto mai caricato, in tutti i canali (anche bozze e test interni).
- Controllare prezzi e stato dei prodotti: le differenze sono in [negozio-catalogo-prezzi.md](../negozio-catalogo-prezzi.md).
- Creare, se li vuoi vendere: `politicando_complete_bundle`, `politicando_reactions_pack`, `politicando_wheel_day`.
- Aggiornare «Sicurezza dei dati»: messaggi tra giocatori e di club, token delle notifiche, identificativi pubblicitari di Appodeal.
- Contenuti degli utenti: dichiarare chat, club, blocco e segnalazione.

### App Store Connect

- Controllare l'ultima versione e build caricate. Nel progetto ci sono 1.0.6 (8).
- Stessi prodotti e stessi ID, con testo e immagine per la revisione.
- Etichette sulla privacy e tracciamento per Appodeal.

### Firme e credenziali

- Android: `android/keystore.properties` con la chiave di caricamento.
- iOS: profilo «Politicando 2026 App Store» del team.
- Notifiche: chiave Firebase e chiave Apple come segreti del Worker.

### Prove a mano

- [ ] Un telefono Android e un iPhone: primo avvio, carriera, salvataggio, chiusura e ripresa.
- [ ] Aggiornamento sopra la versione dello store, con una carriera già iniziata.
- [ ] Due persone, due reti: sfida, partita Live, chat, blocco, rivincita.
- [ ] Una partita Live intera, con l'orologio: quanto dura davvero?
- [ ] Acquisto, ripristino e rimborso con un account di prova dello store.
- [ ] Un annuncio per formato; con Ad-Free nessun annuncio automatico.
- [ ] Recupero della password con un'e-mail vera.
- [ ] Notifica ricevuta a gioco chiuso.

Passo per passo: [collaudo-titolare.md](collaudo-titolare.md).

## B. Cose già completate da Claude

- [x] Audit e correzioni di REV6, con prove automatiche: [consegna-rev6.md](consegna-rev6.md), punti 17 e 18.
- [x] Privacy e termini, in italiano e inglese, allineati a quello che il gioco fa davvero.
- [x] Verifica di pubblicità, acquisti, ripristino, blocchi di vendita e Ad-Free nel codice.
- [x] Copia del database TEST, invio sul ramo di lavoro e pubblicazione su TEST.
- [x] Pacchetto Android di rilascio compilato con una chiave di prova; app avviata su emulatore Android e simulatore iPhone.
- [x] Cronologia di tutto ciò che è cambiato dall'AAB 1.0.18.
- [x] Production, `main`, prezzi e prodotti non toccati.

## C. Cose ancora bloccate

| Che cosa | Perché | Che cosa serve |
|---|---|---|
| Controllo legale di rilascio | nove informazioni mancano | punti 1–9 |
| Vendita di casse e «Compra tutto» | le probabilità non sono pubblicate | decisione 1 |
| Vendita del Pass Premium | nessun prodotto negli store, nessun ID approvato | decisioni 1 e 2 |
| Prove su telefoni, acquisti e annunci | nessun dispositivo né accesso agli store | prove a mano |
| Controllo Cloudflare della PR n. 8 | configurazione nel pannello, non nel codice | vedi [build-cloudflare.md](build-cloudflare.md) |

## D. Procedura per il prossimo AAB

1. Chiudere i punti obbligatori di A. `npm run check:legal -- --release` deve passare.
2. **Database di Production**: copia, poi le migrazioni 0013–0035 con `scripts/d1-reconcile.mjs`, mai con `migrations apply`. Passi in [d1-migrazioni.md](../d1-migrazioni.md).
3. **Worker di Production**:
   - la copia locale di `wrangler.jsonc` ha quattro variabili che nel repository mancano (`PLAY_VERIFIER_URL`, `RTDN_AUDIENCE`, `RTDN_SERVICE_ACCOUNT`, `GOOGLE_PLAY_PACKAGE`). **Pubblicando dal repository si perderebbe la verifica degli acquisti**: vanno unite prima;
   - aggiungere gli interruttori scelti e gli orari `*/15 * * * *` e `* * * * *`.
4. Leggere in Play Console il `versionCode` più alto. Nel progetto c'è **20** con nome **1.0.18**: il nuovo deve essere più alto di tutti quelli già usati. Aggiornare anche `versionName` in `android/app/build.gradle`.
5. Preparare i file del gioco:

```bash
npm run version:build
```
```bash
POLITICANDO_RELEASE=1 npm run build:www
```
```bash
npx cap sync android
```

6. Creare il pacchetto firmato:

```bash
cd android && ./gradlew :app:bundleRelease
```

7. Controllare il file `android/app/build/outputs/bundle/release/app-release.aab`: firma, versione, peso. Quello precedente pesava 21,0 MB; quello di prova di REV6 26,2 MB.
8. Caricarlo nel **test interno**, installarlo dallo store e rifare le prove a mano.
9. Pubblicare a scaglioni (per esempio 10 %, 50 %, 100 %) e guardare arresti ed errori fra uno e l'altro.
10. iOS: stessi file del gioco, `node scripts/cap-sync-ios.mjs`, archivio in Xcode, TestFlight, poi revisione.
