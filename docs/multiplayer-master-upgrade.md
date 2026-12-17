# Multiplayer «Partito contro partito» — Master Upgrade (dicembre 2026)

Sito di prova (TEST). Il multiplayer esistente (1 contro 1, server autorevole) è stato migliorato, non rifatto. Nessuna modifica a acquisti, SKU, prezzi, annunci o monetizzazione: le ricompense con video restano **disattivate** in multiplayer.

## 1. Regole e motore (`duel/`)

| Voce | Stato |
| --- | --- |
| Scenari | Comunale 32 seggi, soglia 3%, premio di maggioranza astratto · Provinciale 24 seggi, senza premio · Regionale 50 seggi, premio · Nazionale 400 seggi, proporzionale. **Modelli competitivi semplificati**, non la legge elettorale italiana vigente (lo dice anche la schermata di creazione). |
| Durate | 6 / 12 / 20 settimane; turni asincroni da 1 ora a 7 giorni; stessi 6 punti azione e stessi costi di catalogo della carriera. |
| Distacco iniziale | `START_GAP` per durata (6 → 6,5; 12 → 11; 20 → 14) e fattori per scenario (`gapScale`, `flatten`), tarati con la matrice di bilanciamento. |
| Obiettivi | primo partito, vincere le elezioni, maggioranza, riforma, **Governo** (percorso reale: consultazioni → incarico → programma → nomina dei ministri → fiducia; massimo 2 tentativi; i seggi da soli non bastano). |
| Esito | obiettivo raggiunto · vittoria ai punti alla scadenza · forfait · abbandono. Il pareggio non esiste: a parità decide l’ordine degli spareggi (valore obiettivo → voti → seggi → reputazione → sorteggio deterministico dal seme pubblicato a fine partita). |
| Partiti NPC | Nomi e sigle dei giocatori non possono coincidere con quelli del quadro politico (confronto senza accenti, maiuscole, punteggiatura) né tra i due avversari (`party-clash`). |
| Sondaggio di partenza | Supermedia del 24/09/2026 (`poll-supermedia-youtrend-agi-2026-09-24`): la schermata mostra data e fonte e dice che **non è il sondaggio di oggi**. |

### AI
- Tutti i livelli hanno le stesse risorse e gli stessi 6 PA (prima «Base» ne usava 4): cambia solo la qualità delle decisioni.
- L’AI non vede i segreti dell’avversario (`redactedWorld`, seme oscurato).
- Test: parità di setup e risorse, forza ordinata (base > medio > difficile in AI contro AI), raggiungibilità degli obiettivi in ogni cella della matrice (4 scenari × obiettivi compatibili × 6/12/20 settimane × 3 livelli × strategie × semi riproducibili).

## 2. Livello sociale (`worker-mp-social.js`, migrazione `0017`)

- **Presenza lato server**: online / in partita / non disponibile / offline, battito ogni 45 s (valido 120 s), privacy (`presence: friends|nobody`, ultimo accesso opzionale). Chiusa la pagina il battito smette e la presenza scade da sola.
- **Contatori dell’hub**: turni da giocare, richieste e sfide, inviti a tornei, giocatori online e in ricerca — solo numeri reali.
- **Partita rapida (coda)**: stesse regole (chiave di abbinamento), voce fresca 90 s / massimo 30 min, attese 15/45/90/180 s a scelta dell’utente; l’AI subentra **solo** se l’utente lo sceglie (`/queue/ai`) e la partita non conta per la classifica.
- **Amici, sfide, notifiche**: sfida diretta (annulla/accetta in una sola scrittura atomica: una sfida annullata non risponde mai «accettata»), lobby `ready` non confermate scadono (36 h), lobby 72 h, codici d’invito monouso 48 h; pulizia indipendente dalla schermata Amici (cron + sweep opportunistico ≥ 5 minuti).
- **Rivincita diretta** (`/matches/:id/rematch`): sfida allo stesso amico con le regole modificabili; se non è possibile (account eliminato, blocco) lo dice e propone una nuova partita privata — non la chiama rivincita.
- **Messaggi rapidi e reazioni** (nessuna chat libera), **blocco e segnalazione**, **attività recente degli amici** (solo ciò che hanno scelto di mostrare).
- **Classifica stagionale** (trimestre): punteggio Elo (start 1000, K 24) solo per partite competitive tra due persone concluse; non contano partite iniziate e lasciate, partite troppo brevi (< 1/3 delle settimane), coppie ripetute (max 2 in 7 giorni), amichevoli; penalità per abbandono; affidabilità visibile. Niente si compra, nessun vantaggio a pagamento.
- **Tornei privati 4/8/16** a eliminazione diretta, iscrizione con invito o codice, tabellone collegato a partite vere, walkover dopo 48 h, spareggio automatico, massimo 3 tornei attivi per utente. Non c’è torneo con soldi o premi.
- **Documentati ma non implementati** (nessuna base nel codice): 2 contro 2, club/squadre, modalità spettatore.
- **Modalità assenza/pausa**: **non implementata** (PARZIALE). L’assenza è gestita solo da: proroga di 24 ore (una per partita, per giocatore), due turni mancati di fila = sconfitta a tavolino per abbandono, scadenza delle lobby e dei tornei (walkover 48 h). Non esiste una pausa dichiarata in anticipo.

## 3. Sicurezza e dati

- Server autorevole, risoluzione simultanea, piani privati, validazione, idempotenza (`Idempotency-Key`), revisioni, rate limit (anche per rivincita, coda, tornei, segnalazioni, messaggi rapidi), salvataggio automatico delle bozze.
- **Cancellazione account** (`purgeMultiplayerUser`, chiamata da `deleteAccountData`): rimuove AI/solo, chiude le partite condivise con vittoria a tavolino all’altro giocatore, anonimizza il giocatore («Giocatore eliminato») e ripulisce nome partito/sigla/leader da stato, risultato ed eventi; la storia dell’altro partecipante resta; elimina amicizie, richieste, sfide, blocchi, segnalazioni, impostazioni, presenza, coda, classifica, messaggi rapidi, snapshot; i tornei vengono annullati o anonimizzati.
- **Retention** (`SOCIAL.retention`): snapshot 30 g, eventi 120 g, partite concluse 540 g, richieste 3 g, sfide 60 g, segnalazioni 365 g.
- **Migrazione `0017_multiplayer_social.sql`**: solo `CREATE … IF NOT EXISTS mp_*`, identica a `SOCIAL_SCHEMA` (controllata da test). Il Worker crea comunque le tabelle in modo pigro quando `MULTIPLAYER_ENABLED=1`. Va applicata **solo** al database di TEST dopo aver verificato l’id.

## 4. Notifiche push dal multiplayer

Categorie: richiesta di amicizia, sfida (ricevuta / accettata / rifiutata / torneo), nuovo turno, avversario ha confermato, scadenza vicina, **trattative** (proposta e risposta, solo tra due persone), risultato. Dedupe per evento, preferenze per categoria. La consegna **reale** su telefono non è provata: mancano le credenziali FCM/APNs (vedi `docs/push-notifications.md`).

## 5. Interfaccia

Struttura invariata (hub, riprendi, sfida un amico, partita rapida, allenamento, codice, storico, creazione in 3 passi, sala d’attesa, schede Turno / Classifica / Trattative / Il tuo partito / Cronaca, risultato). Aggiunte: contatori e sezioni nell’hub, presenza accanto agli amici, blocco «Obiettivo della sfida» (progresso, distanza, scadenza, cosa lo muove, spareggi, percorso del Governo), stato della bozza, messaggi rapidi, schermate Statistiche e classifica / Tornei / Privacy e blocchi / Segnala o blocca / Rivincita / Ricerca; testi della durata dinamici (non più «6 turni» fisso); schede orizzontali scorrevoli su telefono (5ª scheda Cronaca raggiungibile) e barra inferiore che non copre il contenuto. Stile: antracite, oro `#C4A66A`, verde istituzionale.

## 6. Test (esiti reali nel rapporto finale)

`check-multiplayer-integrity` (223 controlli: corsa annulla/accetta, scadenze, cancellazione account su tutte le tabelle, presenza e privacy, coda, rivincita, anti-farming, tornei 4/8/16, migrazione 0017) · `check-duel-balance` (200) · `check-multiplayer-push-events` (15) · `check-multiplayer-server`, `check-multiplayer-friends`, `check-multiplayer-ui`, `check-multiplayer-friends-ui` (incl. aggiornamento automatico dell’hub e presenza), `check-push-server`, `check-duel-engine`, `check-duel-career-coherence`.

Limiti noti: nessun pareggio; a 20 settimane alcuni obiettivi (comunale, riforma in assemblee grandi) sono raggiunti quasi sempre in AI contro AI; nessuna prova su dispositivo fisico.
