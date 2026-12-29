# Checklist di rilascio definitiva (27/12/2026)

Tutte le condizioni per passare all'AAB definitivo e poi alla pubblicazione. Istruzioni passo per passo in [configurazioni-manuali-pubblicazione.md](configurazioni-manuali-pubblicazione.md); prove in [test-finali-pubblicazione.md](test-finali-pubblicazione.md).

Sostituisce [checklist-pubblicazione-rev6.md](checklist-pubblicazione-rev6.md). **Chi**: T = titolare, C = Claude, su tua richiesta.

## 1. Prima di creare l'AAB definitivo

| | Condizione | Chi | Stato |
|---|---|---|---|
| [x] | Codice, prove e documenti sul ramo `feature/inmobi-integrazione` | C | fatto |
| [x] | Gioco aggiornato su TEST, Production non toccata | C | fatto |
| [ ] | Prova del gioco su TEST e «va bene» del titolare | T | da fare |
| [ ] | `versionCode` più alto su Google Play e ultima build Apple | T | da comunicare |
| [ ] | Numero della nuova versione, deciso con il dato qui sopra | T, poi C | bloccato dal punto sopra |
| [ ] | Valori di Production salvati anche in Git (`GOOGLE_PLAY_PACKAGE`, `PLAY_VERIFIER_URL`, `RTDN_AUDIENCE`, `RTDN_SERVICE_ACCOUNT`) | T autorizza | da fare |
| [ ] | Interruttori e orari automatici di Production decisi | T | da fare |
| [ ] | Backup e migrazioni del database di Production, fino a `0037_club_life.sql` | T autorizza | da fare |
| [ ] | Worker di Production pubblicato, con le app 1.0.18 ancora funzionanti | T autorizza | da fare |
| [ ] | Unione della PR n. 8 in `main` | T | da fare |
| [ ] | Nove requisiti legali completi: `npm run check:legal -- --release` senza errori | T | mancano tutti e nove |

## 2. Creazione dei pacchetti

| | Condizione | Chi | Stato |
|---|---|---|---|
| [x] | Chiave di caricamento Android presente sul Mac | T | c'è |
| [x] | Certificato e profilo iOS validi fino al 16/11/2027 | T | ci sono |
| [ ] | AAB firmato con la chiave vera, non con quella di prova | C | dopo il punto 1 |
| [ ] | Archivio iOS firmato per App Store | C | dopo il punto 1 |
| [ ] | Controllo del pacchetto: firma, versione, nessun file `.blend`, nessuna variabile `TEST_*` | C | dopo la creazione |

## 3. Store

| | Condizione | Chi | Stato |
|---|---|---|---|
| [ ] | Verificatore Google (Cloud Run) ripubblicato con i nuovi prodotti | T | da fare |
| [ ] | Prodotti creati con gli ID esatti; Pass Premium: ID da confermare | T | da fare |
| [ ] | Prezzi e stato dei prodotti già esistenti ricontrollati | T | da fare |
| [ ] | Classificazione per età, pubblico, Sicurezza dei dati, Privacy dell'app, contenuti degli utenti | T | da fare |
| [ ] | Note di rilascio incollate: [note-di-rilascio.md](note-di-rilascio.md). Le righe con ◆ solo se l'interruttore è acceso | T | testi pronti |

## 4. Vendita delle casse: si apre solo se sono vere tutte

- [ ] `politicando_chest_argento`, `politicando_chest_presidenziale` e `politicando_chest_tricolore` attivi nello store.
- [ ] Età e Paesi decisi: i premi casuali a pagamento portano la classificazione a 16 anni in molti Paesi. In Brasile e in Belgio il gioco le tiene già chiuse.
- [ ] Parere del professionista su premi casuali e minori.
- [ ] Un acquisto con account di prova riuscito, ripristinato e rimborsato.
- [ ] Solo allora: `CHEST_SALES_ENABLED=1` (e `MEGA_SALES_ENABLED=1` per «Compra tutto»).

Fino ad allora le casse si vincono giocando e la vendita resta chiusa: è lo stato attuale.

## 5. Prove a mano sui telefoni (nessuna fatta finora per questa versione)

- [ ] Primo avvio, carriera, salvataggio, chiusura e ripresa: un Android e un iPhone.
- [ ] Apertura con la bandiera su un telefono poco potente.
- [ ] Aggiornamento sopra la versione dello store, con una carriera già iniziata.
- [ ] Due persone, due reti: sfida, partita Live intera, chat, blocco, club, torneo di club.
- [ ] Acquisto, ripristino e rimborso con account di prova, per ogni tipo di prodotto.
- [ ] Un annuncio per formato; con Ad-Free solo i video volontari.
- [ ] Recupero della password con un'e-mail vera.
- [ ] Le cinque lingue, cambiate a gioco aperto.

## 6. Pubblicazione

- [ ] Canale di test interno per primo, almeno qualche giorno.
- [ ] Distribuzione graduale su Google Play (per esempio 10%, 50%, 100%) e rilascio graduale su App Store.
- [ ] Controllo di errori, acquisti e segnalazioni ogni giorno della prima settimana.
- [ ] Sapere come tornare indietro: versione precedente del Worker e copia del database.
