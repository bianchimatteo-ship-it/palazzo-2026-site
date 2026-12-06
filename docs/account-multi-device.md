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
