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

---

## 7. Multiplayer 2.0 (18/12/2026) — nota tecnica scritta PRIMA delle modifiche strutturali

### 7.1 Problema
Il motore di prima versione (`duel/`) tiene **un solo mondo** con due partiti: le due carriere non sono indipendenti (le azioni dell'uno cambiano i sondaggi dell'altro) e la partita avanza per **settimane comuni** (si chiude solo quando entrambi hanno consegnato il piano o scade il turno). Per «Corsa a Palazzo Chigi» (due carriere separate) e per il formato asincrono (nessuno aspetta l'altro, dati reali diversi tra tempo di gioco e settimane di gioco) serve un mondo **per giocatore**.

### 7.2 Soluzione adottata: percorsi personali («tracks»)
- Ogni partecipante ha il proprio mondo del motore in `mp_tracks(match_id, seat)` (stato, settimana, `revision`, storico delle metriche per settimana). Dentro quel mondo il partecipante è sempre il seggio interno `A`; l'altro partito è il **«campo»** (seggio `B`, IA di livello `base` – `GHOST_LEVEL`, identico per entrambi i percorsi, senza risorse nascoste: usa `redactedWorld`).
- **Scenario comparabile.** Stesso `seed` di partita, stessa configurazione normalizzata (stesso scenario, obiettivo, durata). Corsa: stesso partito di partenza (si copia il partito del posto A su B, ciascuno tiene il proprio leader), stessi numeri iniziali, **ma eventi e dadi diversi** per percorso (`world.seed = seed|corsa|posto`, riproducibile). Partito: stesso calendario degli eventi pubblici (`world.seed = seed`), il campo indossa l'identità pubblica (nome, sigla, colore, leader) del rivale, mai le sue scelte private.
- **Normalizzazione ranked, nessun vantaggio nascosto.** Risorse iniziali, costi, PA settimanali (6) e catalogo sono quelli del motore per entrambi; `normalizePlayer` valida il profilo; il partito esistente (`baselineId`) usa nome/sigla/colore/orientamento reali dal catalogo `DUEL_BASELINE` e viene tolto dal campo dei partiti automatici; nessun acquisto o video premiato agisce sulle partite.
- **Il server decide.** Il client invia solo piani. Il server valida, applica la settimana con `revision` come guardia di concorrenza (`UPDATE … WHERE revision = ?`), scrive lo storico e chiude la partita. Nessuna vittoria è dichiarabile dal client.
- **Versione e compatibilità.** `mp_matches.config.v = 2` + `game` (`corsa|partito`) + `format` (`async|live`) + `resolution` (`tracks|shared`) + `pace` (`free|lockstep|turns`). `mp_matches.mode` resta `ai|human` (non riusato). Una configurazione senza `v` è di prima versione e passa dal vecchio percorso, invariato: le partite in corso e quelle concluse non si toccano. L'allenamento contro l'IA resta di prima versione (mondo condiviso, mai classificato).
- **Migrazione additiva `0018_multiplayer_tracks.sql`**: `mp_tracks`, `mp_season_awards`, indice sulle scadenze. Identica allo schema nel codice (verificato da test), applicabile due volte, solo TEST dopo verifica dell'id del DB.

### 7.3 Formati
| | Partito contro partito | Corsa a Palazzo Chigi |
|---|---|---|
| **Asincrono** | percorsi liberi, scadenza del server (24/72/168 h) | percorsi liberi, scadenza del server |
| **Live** | mondo condiviso a turni brevi (`pace: turns`, 6 settimane, 60/90/120 s) | percorsi in «lockstep» (`pace: lockstep`, 12 settimane, il turno si chiude quando entrambi confermano o scade l'orologio) |

Asincrono: i tempi reali non sono le settimane di gioco (uno può giocarne 101 e l'altro 12: è solo un principio, non una regola). Live: sessione breve e sincronizzata, presenza con heartbeat (`LIVE_PRESENCE_SECONDS = 75`), lobby che scade in `LIVE_LOBBY_MINUTES = 10`, turno automatico/forfait dopo due turni saltati (regola di prima versione conservata), nessuna chat libera, audio o video. Durata tecnica proposta e misurata in §7.5.

### 7.4 Risoluzione MISTA (async e Corsa)
1. **Obiettivo raggiunto**: vince subito il primo percorso che raggiunge davvero l'obiettivo (Corsa: Governo formato **e** fiducia ottenuta; mai per numero di seggi). L'aggiornamento è atomico (revisione del percorso + stato `running` della partita).
2. **Scadenza** (o entrambi i percorsi conclusi): confronto alla **stessa settimana di riferimento** = la più avanzata che *entrambi* hanno giocato. Chi ha corso avanti non guadagna nulla, chi è indietro non perde per questo. Criteri, nell'ordine del motore: valore dell'obiettivo → voti (quota nazionale) → seggi → reputazione → sorteggio deterministico dal seed della partita, **pubblicato** nel risultato (`tiebreakDraw`).
3. Le settimane giocate **non** sono mai criterio (nemmeno automatico); eccezioni dichiarate: `inattivita` (uno non ha giocato nessuna settimana: vince chi ha giocato), `annullata` (nessuno ha giocato), `forfait`, `abbandono`.
4. Il risultato porta il **motivo specifico** (`obiettivo|punti|inattivita|annullata|forfait|abbandono`), il criterio che ha deciso, i valori di entrambi e lo storico di entrambi i percorsi.

### 7.5 Verifiche di equilibrio (simulazioni in `scripts/check-mp-tracks.mjs`)
Campo a livello `medio`: il campo vinceva troppo spesso la corsa al Governo → ridotto a `base`. Durate: il Governo in 6 settimane non è mai raggiunto (0 su 6 simulazioni), in 12 settimane solo con partiti ben impostati, in 20 quasi sempre → **Corsa ammessa solo a 12 e 20 settimane** (live: 12). Partito: tutti gli obiettivi hanno tassi di raggiungimento ragionevoli a 12/20 settimane.

### 7.6 Classifiche
- **Due classifiche**: *mondiale* (non si azzera) e *stagionale* (31 giorni: `S1`, `S2`…, dal 26/12/2026 alle 23:59 al 26/01/2027 alle 23:59, ora di Roma; lo stesso calendario del Politicando Pass, `src/data/season-clock.js`).
- **Punteggio combinato**: rating Elo (K 24, partenza 1000 – vittorie e **qualità degli avversari**) + **attività competitiva effettiva** (3 punti per partita classificata valida, tetto 45) + **affidabilità** (−0,4 punti per ogni punto percentuale sotto il 100 % di partite portate a termine). Una vittoria ai punti pesa il 75 % di una per obiettivo. Pubblicato nelle regole (`/api/mp/ranking` → `rules`).
- **Anti-farming**: contano solo le partite classificate valide: non amichevoli, non contro IA, non troppo brevi (`max(2, ⌈settimane/3⌉)` settimane giocate), coppia ripetuta (2 in 7 giorni), abbandoni subito senza punti; bonus di attività con tetto.
- **Premi**: i primi 3 della stagione ricevono un **distintivo solo estetico** (nessun vantaggio in partita, nessun acquisto).

### 7.7 Proposte non applicate (decisioni al proprietario)
- Pausa/assenza: lasciate com'erano (proroga 24 h una volta per giocatore; due turni saltati → forfait se previsto). Proposta separata: pausa programmata per partite asincrone di 168 h.
- Pareggi: catena di spareggio invariata; si propone di mostrare nel risultato anche i valori che hanno portato al sorteggio (già pubblicati).
- Pesi della classifica: sono una **proposta** valutata a simulazione; rivedibili con dati reali dopo la prima stagione.

## 8. Multiplayer 2.0: che cosa cambia per chi gioca, interfaccia, verifiche (18/12/2026)

### 8.1 Differenze rispetto alla versione precedente
| Prima | Ora |
|---|---|
| Un solo modo: i due partiti nello **stesso mondo**, un turno alla volta, la settimana si chiude quando entrambi confermano o scade il turno. | Due giochi: **«Partito contro partito»** e **«Corsa a Palazzo Chigi»**; due formati: **asincrono** (ognuno col proprio ritmo, il server tiene la scadenza reale) e **live** (sessione breve con orologio). Ognuno ha il **proprio percorso** (`mp_tracks`); i due si confrontano. |
| L'attesa dell'altro scandiva il ritmo. | Nell'asincrono non si aspetta mai l'altro: l'avversario può essere offline. Il tempo reale (24 ore / 3 giorni / 7 giorni) non coincide con le settimane di gioco. |
| Vittoria: obiettivo o scadenza. | **Risoluzione mista**: chi raggiunge per primo l'obiettivo vince subito (Corsa: Governo formato e fiducia ottenuta, non basta avere i seggi); altrimenti, alla scadenza, confronto alla stessa settimana con gli spareggi del motore. Le settimane giocate non decidono mai da sole. |
| Partito sempre inventato. | Si può scegliere un **partito esistente** (nome, sigla, colore e orientamento dal catalogo; forza uguale per tutti: nessun vantaggio dalla forza reale) o crearne uno; **Comune di partenza** facoltativo come ambientazione (etichetta scelta dall'elenco ISTAT, caricato solo quando si cerca). |
| Classifica trimestrale. | Classifica **mondiale** (permanente) e **stagionale** (31 giorni), punteggio combinato pubblicato, profilo competitivo (per gioco e formato, ultime partite con il motivo), titoli solo estetici ai primi tre. |

### 8.2 Interfaccia (`src/ui/multiplayer-v2.js` + `src/ui/multiplayer-page.js` + `src/multiplayer.css`)
- Ingressi rapidi invariati: **«Sfida un amico»**, **«Partita rapida»**, **«Allenamento»** (l'AI solo se scelta esplicitamente; l'allenamento resta di prima versione, mai in classifica). Nella creazione: gioco → formato → scenario/obiettivo (solo Partito) o scenario fisso (Corsa) → scadenza reale o orologio del turno → partito (esistente o nuovo) → programma e squadra. **Opzioni avanzate ripiegate** (come trovare l'avversario).
- **Pannello «le due carriere»**: avanzamento di entrambi (percentuale verso l'obiettivo, fase del Governo, settimane giocate, ultima attività), scadenza decisa dal server o orologio del turno, avversario collegato/assente (live). Dell'avversario si vede solo l'avanzamento, mai le decisioni.
- Pulsante **«Gioca la settimana»** (asincrono) al posto di «Blocca il turno» (live e prima versione); nessuna barra «in vantaggio» tra percorsi che non sono la stessa partita.
- **Schermata finale curata** per ogni motivo (`obiettivo`, `punti` con il criterio decisivo e i valori, sorteggio con il seme pubblico, `inattivita`, `forfait`, `abbandono`, `annullata`): i due giocatori affiancati, grafico dell'andamento dei due percorsi, statistiche, regole di decisione, rivincita con gli stessi gioco e formato, animazioni (solo con movimento ridotto non richiesto).
- Live: polling a 3 s (6 s altrove), orologio del turno, sala che scade dopo 10 minuti, nessuna proroga.
- Mobile: verificato a 320/360/390/430/768/1024/1280 px (nessuno scorrimento orizzontale, nessun contenuto tagliato, nessun errore JavaScript), italiano e inglese (rilevatore indipendente).

### 8.3 Proposta di durata del live
`Partito contro partito`: 6 settimane di gioco, orologio per turno 60/90/120 s → al massimo 12 minuti di orologio. `Corsa a Palazzo Chigi`: 12 settimane (meno non bastano per formare il Governo, vedi §7.5), orologio 60/90/120 s → al massimo 24 minuti. Valori già nel codice (`LIVE_WEEKS`, `LIVE_SECONDS`), non toccano la durata delle partite asincrone né delle partite di prima versione (6/12/20).

### 8.4 Notifiche push
Gli eventi esistenti valgono anche per le carriere personali (inizio, risultato, trattative, sfide): il promemoria di scadenza è **uno solo per giocatore** per partita asincrona e non parte per chi ha già concluso il proprio percorso (`worker-push.js`, passo 6). La consegna su telefono reale **non è verificata** (nessuna credenziale FCM/APNs, nessun dispositivo).

### 8.5 Verifiche eseguite (esiti reali, vedi `docs/qa/master-upgrade-2026-12.md` §6l)
Suite nuove: `check-mp-tracks` (motore e regole), `check-mp-tracks-server` (Worker su D1 di prova), `check-mp-ranking-sim` (pesi della classifica), `check-multiplayer-v2-ui` (browser). Suite esistenti rieseguite: integrity, server, friends, friends-ui, push-events, push-client, push-server, duel-engine, duel-balance, duel-career-coherence, multiplayer-ui. Comando unico: `npm run check:multiplayer`.

### 8.6 Limiti dichiarati
- Nessuna prova con due telefoni reali né con l'avversario realmente offline per ore: i tempi reali sono simulati con l'orologio di prova.
- Il modello elettorale della Corsa è una **semplificazione competitiva**, non la legge elettorale vigente.
- 2 contro 2, club e spettatori **non** sono stati realizzati (esclusi dalla richiesta). I video con ricompensa restano disattivati nel Multiplayer.
- Le traduzioni inglesi dell'area di pianificazione di una partita in corso erano assenti nella versione precedente (la scansione guardava solo le partite concluse): aggiunte ora in `src/data/i18n/en-ui-multiplayer-v2.js`.

## 9. ZIP54 (22/12/2026): durata illimitata, ricerca persistente, attività

### 9.1 Durata illimitata (`duel/duel-endless.js`)
- Una partita senza numero di settimane attraversa più legislature: elezioni ricorrenti, governi, congressi, programma da rinnovare. Finisce per accordo dei due giocatori, per abbandono o per inattività.
- Resta **fuori dalla classifica**: la classifica confronta partite con una fine. Durate, punteggi e bilanciamenti delle altre partite non cambiano.
- Simulazione su oltre 200 settimane e più semi: 11 votazioni, governi che cambiano, salvataggio intorno a 53–56 KB (`sim:mp-endless`, `check:mp-endless`, 101 controlli).

### 9.2 Ricerca di un avversario (`worker-mp-search.js`, `migrations/0022_multiplayer_searches.sql`)
- La richiesta vive sul server: chiudere il gioco non la annulla (tranne la partita in diretta, che richiede entrambi collegati). Una sola richiesta attiva per account; scadenza, annullamento e «riprova» con le stesse regole.
- L'abbinamento avviene quando un altro giocatore cerca e a ogni passaggio del cron. Quando riesce: avviso nel gioco e notifica `match_found`, una volta sola.
- Lo stato «in rete» non è mostrato come certezza: si dice da quanto tempo la ricerca è aperta.
- `check:mp-search`, 38 controlli con server e notifiche simulati. **Telefono reale: NON ESEGUITO.**

### 9.3 Attività e interfaccia
- 25 attività guidate, tra cui il lavoro del gruppo (si apre con i seggi) e del Governo (si apre con la fiducia). Confronto completo in `docs/multiplayer-equivalence.md`, generato dal codice.
- Percorso di creazione e pulsanti: il disegno riprende il commit `5a6eabf8`, con entrambi i pulsanti rossi come richiesto. Corrispondenza perfetta non dimostrata.

### 9.4 Carriera e Multiplayer a confronto

| | Carriera | Multiplayer |
|---|---|---|
| Chi sei | una persona con le proprie cariche | chi guida un partito |
| Attività | 100 | 56: partito, gruppo, Governo |
| Enti locali, Europa, vita personale | sì | no, per scelta |
| Tempo | a turni, senza scadenze reali | a turni con scadenza, in diretta o senza fine |
| Premi del Pass e oggetti | solo estetici | solo estetici |

## 10. ZIP59 (25/12/2026): la Carriera Multiplayer

Le righe sopra che dicono «2 contro 2, club e spettatori non realizzati» e «nessuna pausa» valgono per i duelli rapidi. Dalla ZIP59 esiste la **Carriera Multiplayer** (`worker-mp-career.js`, `worker-mp-clubs.js`, `src/core/mp-engine.js`): carriera intera sul server, squadre, spettatori, club, coppe, pause e sostituti. Matrice: [multiplayer-equivalence.md](multiplayer-equivalence.md). Rapporto: [qa/consegna-zip59.md](qa/consegna-zip59.md).

## 11. ZIP61 (25/12/2026): due modalità, partenza uguale, sala delle ricerche

**Che cosa sceglie chi gioca.** Solo «Partito contro partito» e «Corsa a Palazzo Chigi». Ognuna si gioca come *Partita completa* (tutte le pagine della carriera) o come *Duello rapido*. Lo scenario è sempre «Classica realistica»: una richiesta che ne nomina un altro riceve 422 (`newMatchConfig` in `duel/duel-engine.js`, `matchConfig` in `src/data/match-rules.js`), non viene trasformata in un'altra partita. Il motore della carriera (`game: 'carriera'`) resta per le coppe e per le partite già aperte: chi le ha le finisce, nessuno ne crea di nuove.

**Partenza uguale** (`matchTerms`, `matchPrint`, `equalStart` in `src/core/mp-engine.js`; `startRoom` in `worker-mp-career.js`). Il server assegna a tutti lo stesso seme, luogo, data, difficoltà, età, ruolo di segretario nazionale, consenso di partenza, risorse, statistiche, contatti, comitati, sondaggio. Restano personali nome, volto, partito, colore, logo e idee. Prima di cominciare si confrontano le impronte: se una differisce la partita non parte. La fotografia comune resta in `mp_room_snapshots`.

**Partite Live**: cominciano alla vigilia del voto. La vigilia si calcola per ogni giocatore; se in un Paese la legislatura finisce prima, quella vigilia si rigioca con un altro sorteggio del server, così tutti partono dallo stesso giorno; se le altre forze superano il 100 % insieme ai partiti dei giocatori, lo spazio si toglie a loro in proporzione. Prima di questa correzione circa una partenza Live su dieci veniva rifiutata.

**Tempi.** Con i propri tempi: 7 giorni reali per ogni settimana, contati per ciascun giocatore, 60 giorni per l'intera partita, pause comprese. Durate a scelta: 26, 52, 104 o 260 settimane, sempre dentro i 60 giorni; nelle Live 8, 12 o 20 settimane. Chi resta da solo e salta due settimane di fila chiude la partita.

**Sala delle ricerche** (`GET /api/mp/lobby`, `POST /api/mp/lobby/join`; `src/ui/mp-lobby.js`). Mostra le ricerche vere del server, rilette ogni sei secondi finché la pagina è aperta; senza rete tiene l'elenco e lo dice. Di chi cerca si leggono il nome pubblico, il formato, le regole e da quanto aspetta; chi nasconde la presenza compare come «Giocatore riservato». Due persone che entrano insieme nella stessa ricerca: ne entra una. Non esistono giocatori finti né contatori simulati. La coda è quella di prima: nessuna seconda fonte.

**Prove**: `check-mp-equal-start`, `check-mp-lobby`, `check-mp-lobby-ui` (due browser separati, due account del server locale), `check-mp-recovery`, `check-mp-timing`, `check-multiplayer-v2-contracts`. Restano da fare con persone vere: due account sul sito di TEST, due telefoni, due reti.

## 12. REV4 (25/12/2026): club, premi e regole più chiare

**Partenza**: sempre dal Consiglio comunale. Il comune lo estrae il server quando nasce la partita ed è uguale per tutti; non si sceglie, nemmeno mandando una richiesta a mano.

**Entrare e uscire da un club**

| Regola | Valore |
|---|---|
| Club per giocatore | uno |
| Come si entra | club aperto, invito (vale 14 giorni) o codice |
| Dopo essere usciti | 24 ore prima di entrare in un altro o di crearne uno; chi viene tolto non aspetta |
| Se esce il capitano | guida un vice, altrimenti chi è nel club da più tempo |

**Classifica**: 1.000 punti più quelli vinti e persi in tutte le sfide classificate fra club della stagione. A pari punti: più vittorie, meno sconfitte, chi ci è arrivato prima.

**Premi a fine stagione, per ogni membro in regola**

| Posto | Casse |
|---|---|
| 1° | 3 Tricolore |
| 2° | 2 Tricolore |
| 3° | 1 Tricolore |
| 4°-6° | 2 Argento |
| 7°-10° | 1 Argento |

**Chi è in regola**: era nel club quando la stagione è finita, e nella stagione ha giocato fino in fondo almeno una sfida classificata per quel club. Non ricevono premi gli account di prova e chi è entrato dopo la fine. Un club sciolto prima della fine esce dalla classifica.

Le casse arrivano chiuse nel Deposito e si aggiungono ai premi personali, che non cambiano. Nessuna cassa si apre da sola e nulla entra nelle partite.

**Prove**: `check-mp-clubs`, `check-club-season`, `check-clubs-ui`, `check-mp-equal-start`. Resta da fare con persone vere: una stagione con due club su TEST.

## Partite Live, statistiche e classifiche (26/12/2026)

**Durata.** L'obiettivo del titolare è una partita Live di circa 15–20 minuti. I tempi per settimana sono in `src/data/match-rules.js` e in `duel/`; le medie vengono da `scripts/sim-mp-live.mjs`, che gioca le decisioni con il motore vero. I tempi di riflessione dei giocatori sono **ipotesi**, non misure su persone.

| Partita Live | Tempo per settimana, prima → adesso | Durata massima | Coppia veloce / normale / lenta |
|---|---|---:|---:|
| Carriere, 8 settimane | 240 → 150 s | 21 min | 7,4 / 12,6 / 18,8 min |
| Carriere, 12 settimane | 180 → 105 s | 22 min | 10,4 / 17,9 / 22,3 min |
| Carriere, 20 settimane | 150 → 75 s | 26 min | 16,4 / 25,7 / 27,1 min |
| Tra due partiti, 12 settimane | 75, 90 o 120 s | 15–24 min | 9 / 14,6–17,1 / 15,2–23,5 min |

- La partita da 20 settimane supera ancora i 20 minuti: con meno tempo quasi tutte le settimane si chiuderebbero prima delle scelte.
- Un confronto TV accettato allunga l'orologio della settimana per tutti, una volta sola.
- Le partite e le coppe già aperte tengono i tempi scritti nelle loro regole.

**Statistiche.** I due motori restano due registri. «Le mie statistiche» mostra partite tra due partiti e carriere multiplayer con i totali veri, senza limite di partite; un pareggio è un pareggio.

**Classifiche.** Nessun limite di giocatori: la posizione la calcola il database su tutta la classifica e la pagina ne carica 50 per volta. La propria riga si vede sempre. Le classifiche delle carriere hanno la vista di stagione e quella generale. Nessun acquisto entra nel punteggio.

**Prove**: `check-mp-board` (640 giocatori sul server, 141 controlli nel browser), `check-mp-timing`, `check-mp-social-ui`, `check-club-membership`.
