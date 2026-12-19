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

