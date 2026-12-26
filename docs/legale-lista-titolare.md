# Lista per il titolare — requisiti legali e di pubblicazione ancora aperti

Aggiornata il 17/12/2026 (Master Upgrade, Prompt 4). Nessun dato è stato inventato: le pagine pubbliche (`privacy.html`, `termini.html`, `elimina-account.html`) conservano i segnaposto esplicativi e `check:legal` continua a verificare che ogni segnaposto corrisponda a un requisito mancante di `docs/legale-requisiti.json`. Finché i requisiti obbligatori sotto non sono forniti, `npm run check:legal -- --release` resta (correttamente) rosso.

## Obbligatori ancora mancanti (9)

| # | Requisito (`id`) | Cosa serve dal titolare | Cosa fa già il codice |
| --- | --- | --- | --- |
| 1 | Indirizzo del titolare (`indirizzo-titolare`) | Domicilio o residenza da pubblicare nell'informativa e nei termini. | Segnaposto esplicito nelle pagine; non compare alcun indirizzo inventato. |
| 2 | Accordo sul trattamento dei dati con Cloudflare (`cloudflare-dpa`) | Conferma dell'accettazione del DPA nell'account Cloudflare (e, se applicabile, delle clausole contrattuali standard). | L'informativa dichiara Cloudflare come fornitore (Workers, D1, KV, R2) senza affermare accordi non verificati. |
| 3 | Pubblico 14+, minori e norme dei Paesi (`minori`) | Decisione sul pubblico (soglia d'età per Paese), eventuale consenso dei genitori, Paesi di distribuzione. | Il gioco chiede un'età (14+) alla registrazione e non verifica l'età; l'informativa lo dice. |
| 4 | Titolarità e licenze di marchio, illustrazioni e testata; diritti sui loghi degli utenti (`diritti-asset`) | Prove di titolarità/licenze degli asset grafici, del marchio e della testata; regole sui loghi caricati dagli utenti. | `docs/audit-diritti-asset.md` elenca gli asset; nessuna dichiarazione di titolarità non verificata. |
| 5 | Google (Apps Script/Gmail) come fornitore dell'invio e-mail (`email-fornitore`) | Ruolo del fornitore e account che lo gestisce (responsabile del trattamento o altro). | L'informativa dichiara il flusso (solo indirizzo e testo del messaggio); nessun accordo affermato. |
| 6 | Dichiarazione di «trader» (DSA) su Google Play e App Store Connect (`trader-dsa`) | Decisione e dati di contatto da dichiarare negli store. | Nulla pubblicato al posto del titolare. |
| 7 | Pubblico di destinazione e classificazione per età, IARC/Apple, Famiglie/Kids (`eta-pubblico-store`) | Risposte ai questionari di classificazione e scelta del pubblico. | `docs/app-store-metadata.md` e `docs/google-play.md` riportano i campi da compilare. |
| 8 | Rappresentanza dei genitori e capacità contrattuale (`rappresentanza-capacita`) | Chiarire chi firma i contratti con fornitori e store. | Nessun testo che affermi una capacità non verificata. |
| 9 | Appodeal (Android): informativa, consenso, Data safety, account del fornitore (`admob-futuro`) | Account Appodeal, moduli «Sicurezza dei dati» di Google Play e consenso aggiornati. | Informativa e consenso (UMP/ATT) già descritti; `check-appodeal*` verifica che le regole pubblicitarie non cambino. |

## Nuovo con le notifiche push (da dichiarare negli store)

- **Google Play → Sicurezza dei dati**: aggiungere «ID dispositivo o altri ID» (token di notifica del dispositivo), raccolto, collegato all'account, finalità «Funzionalità dell'app», non usato per pubblicità né analisi, condiviso con Google (Firebase Cloud Messaging) come fornitore del servizio di consegna.
- **App Store Connect → Privacy dell'app**: «Identificativo dispositivo» / token push, collegato all'utente, finalità «Funzionalità dell'app», non usato per tracciamento; aggiornare `PrivacyInfo.xcprivacy` se la dichiarazione lo richiede (il file di progetto Xcode non è stato modificato da questo lavoro).
- Le informative `privacy.html` / `privacy-en.html` e le pagine di eliminazione dell'account sono già aggiornate (token push, destinatari FCM/APNs, cancellazione con l'account).
- Credenziali, chiavi e file di Firebase/APNs: vedi `docs/push-notifications.md` («Cosa deve fornire il titolare»). Nessuna è nel repository.

## Non obbligatori (per completezza)

`conservazione-inattivi`, `verifica-identita-richieste`, `legge-foro`, `ricompense-social-policy`, `statistiche-aggregate`: restano «mancanti», senza effetto sul controllo di rilascio.

## Verifica del 19/12/2026 (Prompt 1 + Prompt 2)

Nessuna voce cambia stato: le informazioni riservate al titolare (indirizzo, DPA Cloudflare e fornitori, età minima e mercati, licenze di marchi/stemmi/foto, provider email, qualifica del trader e obblighi DSA, classificazione per età degli store, rappresentanza legale, scheda «Sicurezza dei dati»/App Privacy per Appodeal) restano **da fornire** e non bloccano gli interventi tecnici. Nessun dato è stato inventato. Dal punto di vista tecnico: la cancellazione dell'account (D1, R2, sessioni, push, Multiplayer) è verificata da `check:account-deletion` (PASS); il backup Android resta attivo per le carriere locali, con regole esplicite che escludono gli identificativi degli SDK pubblicitari (`android/app/src/main/res/xml/backup_rules.xml`, `data_extraction_rules.xml`): la scheda «Sicurezza dei dati» deve dichiarare che i dati dell'app possono essere inclusi nel backup di Google.

## Verifica del 24/12/2026 (ZIP58)

Le nove voci obbligatorie restano aperte: nessuna può essere chiusa senza il titolare o un legale. Le prove tecniche passate (`check:legal`, casse, chat, eliminazione dell'account) dicono che il gioco fa ciò che i testi dichiarano, **non** che i testi bastino per la legge.

| Tema | Verificato nel codice | Resta al titolare o a un legale |
|---|---|---|
| Casse casuali | Garanzie e premi possibili scritti prima dell'apertura, estrazione sul server, vendita spenta. Dal 26/12/2026 le probabilità non sono pubblicate: la vendita resta impossibile finché il titolare non decide (vedi `docs/qa/casse-negozio.md`). I termini sono stati corretti: ora tutte e tre le casse hanno una parte a sorte, non più solo l'Argento | Classificazione per età, Belgio e Brasile, prezzi. Vale per tutte e tre se si vendono |
| Chat e segnalazioni | Solo fra i due giocatori di una partita, si può bloccare e segnalare, le segnalazioni arrivano all'area amministrativa | Chi le legge, entro quanto tempo e il recapito per il DSA |
| Conservazione | Sessioni e limiti scaduti si cancellano da soli; l'account cancella insieme messaggi, amicizie, premi e loghi | Cancellazione degli account inattivi (`RETENTION_ENABLED`, spenta) |
| Acquisti | Verificati dal server, rimborso e revoca gestiti; prove solo simulate | Condizioni di vendita, recesso, venditore indicato negli store |
| Classifiche passate | Restano anche dopo l'eliminazione dell'account, senza nome | Confermare che un posto anonimo può restare |
| Traduzioni | Si inviano frasi del gioco senza nomi né numeri, mai i messaggi dei giocatori | Contratto con DeepL |

## Verifica del 26/12/2026 (REV6)

Riletti `privacy`, `termini`, eliminazione dell'account e le versioni inglesi accanto al codice. Corretto ciò che non corrispondeva:

- mancavano profilo pubblico, presenza online, club e messaggi del club, tempi di conservazione delle partite, Pass e Ruota;
- l'informativa diceva che dopo l'eliminazione non resta nulla: restano, senza nome, i risultati delle partite con altri e i posti nelle classifiche chiuse;
- i termini dicevano «l'account è facoltativo» (serve per iniziare una carriera) e «il testo libero è solo tra amici» (anche nel club).

**Da decidere dal titolare**: i messaggi del club non hanno una scadenza, quelli della chat tra amici sì (180 giorni). I testi lo dicono. Le nove voci obbligatorie restano aperte: `npm run check:legal -- --release` fallisce, come deve.
