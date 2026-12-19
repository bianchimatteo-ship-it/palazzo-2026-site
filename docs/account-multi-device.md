# Account e carriere su più dispositivi

Stato verificato con `npm run check:two-devices` (due profili Chrome indipendenti contro un Worker locale).

## Regole
- Una carriera creata **dopo l'accesso** all'account viene collegata all'account e va online alla prima copia salvata (il giocatore può sempre scegliere «solo su questo dispositivo»).
- Una carriera creata **senza account** resta locale: va online solo con «Salva ora online» (scelta esplicita), mai da sola.
- All'accesso su un dispositivo che non ha le carriere online, il menu si apre su **Account e salvataggi** con l'elenco delle carriere online e il messaggio «Hai N carriere online: premi “Carica”». La partita in corso viene salvata in uno slot prima del caricamento e non viene mai sovrascritta da una copia online senza una scelta.
- I conflitti (copia online più recente o diversa) non vengono mai risolti in automatico: il giocatore sceglie quale versione tenere.

## Perché due dispositivi risultavano «separati»
Le carriere create su un dispositivo non erano collegate all'account se non con un'azione manuale; sul secondo dispositivo, dopo l'accesso, il gioco atterrava sulla home senza mostrare l'elenco online. Entrambi i punti sono corretti sopra.

## Export/import JSON
- Browser: download del file. Android (WebView) e Google Play Games per PC: foglio di condivisione di sistema se disponibile, altrimenti testo da copiare in una finestra (nessun fallimento silenzioso).
- Import: file vuoto, illeggibile o non valido → messaggio chiaro e «La partita in corso non è stata toccata»; la partita in corso viene salvata prima di essere sostituita.

## Verifiche automatiche (`npm run check:two-devices`)
1. A crea e porta online, B accede, trova e carica la carriera, avanza e sincronizza, A la riceve solo su scelta.
2. Creazione **dal wizard dopo il login** su A: la carriera va online da sola; B la trova, la carica, avanza e A la rilegge (sincronizzazione nei due sensi).
3. **Nessuna carriera locale sovrascritta:** B ha una carriera propria; con l'accesso e il caricamento di quella online la locale resta sul dispositivo, intatta, e non finisce online da sola.

I test usano due profili Chrome e un Worker locale (nulla di reale). Non sostituiscono la prova su due telefoni/PC veri.

## Export/import (`npm run check:export-import`)
Piattaforma nativa **emulata** (non un telefono Android né Google Play Games per PC reali). Un file più vecchio della carriera in corso entra come carriera separata (un salvataggio non torna indietro) e il gioco lo dice.

## Limiti noti
- Acquisti reali (Billing Production): flag `BILLING_PURCHASES_ENABLED="false"` e nessuna credenziale Play sul Worker di Produzione. Attività separata, non verificata.
- Il versionCode su Play va controllato in Play Console prima del caricamento.

## Collegamento veritiero e backup (19/12/2026)
- **Archivio pieno o bloccato.** Il collegamento di una carriera all'account (`setLink()` in `src/data/repositories/account-sync.js`) vale solo se il browser lo ha davvero scritto e riletto. Prima un errore di quota veniva ignorato e l'app dichiarava un collegamento che non esisteva; ora `uploadSave`, `restoreSave`, `downloadSave` e la coda mostrano un errore con la causa («Salvato online, ma questo dispositivo non ha potuto registrare il collegamento…») e non segnano «sincronizzato». Test: `npm run check:account-link-quota` (13 controlli).
- **Android.** `allowBackup` resta attivo (le carriere locali devono sopravvivere al ripristino) con regole esplicite (`backup_rules.xml` per Android 6–11, `data_extraction_rules.xml` per Android 12+) che escludono identificativi e dati degli SDK pubblicitari. **Limite dichiarato:** il token di sessione vive nell'archivio del WebView, insieme alle carriere locali: non si può escludere da solo senza perdere le carriere. La mitigazione è la scadenza delle sessioni (30 giorni) e la chiusura delle sessioni al cambio password. Un token migrato in un backup non è provato come sfruttabile né escluso: **NON VERIFICATO** senza un ripristino su dispositivo fisico. Keystore Android e Keychain iOS non sono usati per i token (il gioco non ha un archivio sicuro nativo): lavoro futuro, da approvare.


## Sessione nel deposito sicuro, archivio completo e scollegamento verificato (20/12/2026)

**Sessione (token).** `src/data/repositories/session-vault.js` è l'unica fonte di verità della sessione.
- App installata con il plugin `politicando-secure-session` (`plugins/secure-session`): il token sta solo nel deposito nativo.
  - iOS: Keychain, `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`, quindi niente iCloud Keychain e nessun ripristino su un altro iPhone.
  - Android: chiave AES-256-GCM nell'Android Keystore; il testo cifrato sta in `politicando_secure_session.xml`, escluso da Auto Backup e dal trasferimento tra dispositivi.
  - Il WebView conserva solo `{ username, since, vault: 'secure' }`.
- Web/PWA: il browser non offre uno spazio della piattaforma raggiungibile dalla pagina, quindi il token resta nel record del browser (`vault: 'local'`). È un limite dichiarato, non risolto.
- Migrazione: un token trovato nel WebView viene spostato nel deposito, riletto, e solo dopo tolto dal WebView. Se il deposito rifiuta, resta dov'era con `vault: 'local-fallback'` e viene migrato all'avvio successivo.
- Rotazione: con `POST /api/account/session/renew`, una sessione più vecchia di 7 giorni riceve un token nuovo valido 30 giorni. Il vecchio smette subito di valere e le notifiche push seguono la nuova sessione.
- Ripristino su un altro telefono (WebView sì, deposito no): nessuna sessione; il nome resta per il modulo e viene detto «accedi di nuovo».
- Reinstallazione (iOS conserva il Keychain): la vecchia sessione viene dimenticata.
- Logout senza rete: i token da revocare stanno nel deposito.
- Test: `npm run check:session-vault`.

**Archivio completo della carriera.** `src/data/repositories/career-archive.js` produce un `.zip` con:
- `manifest.json`: formato `politicando-carriera` v1, schema del salvataggio, elenco dei file con dimensione e SHA-256;
- `carriera.json`;
- `loghi.zip`: un archivio di loghi standard, solo quelli dei partiti presenti nella carriera;
- `foto-avatar.json`: la foto ridotta, solo se presente.

Prima di sostituire qualsiasi cosa, l'importazione verifica tutto e mostra un'anteprima. Rifiuta:
- file mancanti, estranei, duplicati o alterati;
- versioni future;
- archivi di loghi scambiati per carriere;
- manifest incoerenti.

Il `.json` legacy resta accettato. Test: `npm run check:career-archive`, con roundtrip export → import → confronto dello stato.

**Scollegamento.** `unlinkCareer()` e `stopUsingLocally()` lanciano un errore se il browser non ha registrato la modifica. L'eliminazione online dice separatamente «eliminata online» e «collegamento locale non rimosso». Test: `check:account-link-quota`, sezione 6.

### Checklist dispositivi fisici (da eseguire; oggi NON VERIFICATO)
1. Android con build TEST e una sessione aperta da una versione precedente. Aggiorna l'app. Atteso: sessione ancora valida e, in Impostazioni → Account, nessun nuovo accesso richiesto. (Verificabile con `adb shell run-as`: `politicando_secure_session.xml` esiste e il WebView non contiene il token.)
2. Android: backup con `adb shell bmgr backupnow`, disinstallazione e ripristino. Atteso: carriere locali presenti, sessione assente, messaggio «accedi di nuovo».
3. iPhone: accedi, elimina l'app e reinstallala. Atteso: nessuna sessione ripresa dal Keychain.
4. iPhone: ripristino da backup iCloud su un altro dispositivo. Atteso: carriere presenti, sessione assente.
5. Sessione con più di 7 giorni (data del dispositivo o riga `sessions.created_at` sul DB di TEST). Atteso: rotazione al primo avvio online e vecchio token rifiutato (401).
6. Logout in modalità aereo, poi rete di nuovo attiva. Atteso: sessione revocata sul server.
7. Archivio completo: esporta su Android, condividi su iPhone, importa. Atteso: anteprima corretta, loghi e foto presenti.
8. Archivio alterato o troncato. Atteso: rifiutato, partita in corso intatta.
9. Cambio account sullo stesso telefono. Atteso: il deposito contiene solo il nuovo account.
10. Spazio del telefono quasi pieno durante scollegamento o importazione. Atteso: errore chiaro, nessun «scollegato» falso.
