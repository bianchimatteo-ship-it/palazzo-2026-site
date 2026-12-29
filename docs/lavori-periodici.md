# Lavori periodici del Worker

`scheduled()` in `worker.js` distingue tre giri dal testo dell'orario:

| Orario | Che cosa fa |
| --- | --- |
| `* * * * *` (ogni minuto) | solo le settimane delle partite **Live**: chiude quelle scadute anche se nessuno ha il gioco aperto (`tickLive` in `worker-mp-career.js`). Una lettura quando nessuno gioca in diretta; nessuna pulizia, nessuna notifica, nessuno schema |
| comincia con `*/` (per esempio `*/15 * * * *`) | ricerche di avversario e turni scaduti del Multiplayer, premi delle stagioni concluse, notifiche da spedire e da ritentare |
| qualunque altro (per esempio `37 3 * * *`) | tutto quanto sopra più le pulizie del giorno: sessioni scadute, conservazione dei dati |

- **TEST**: `*/15 * * * *` e `* * * * *`, scritti in `wrangler.test.jsonc` (modello) e in `wrangler.test.local.jsonc` (quello usato per pubblicare).
- **Production**: `37 3 * * *` in `wrangler.jsonc` (invariato). Per le partite Live servono anche `*/15 * * * *` e `* * * * *`: senza il giro ogni minuto una settimana Live scaduta si chiude solo quando un giocatore riapre la partita, cioè alla prima richiesta. È una decisione del titolare: `"crons": ["37 3 * * *", "*/15 * * * *", "* * * * *"]`. Con questo solo orario una ricerca di avversario a gioco chiuso avanza una volta al giorno: aggiungere il giro frequente è una decisione del titolare.

## Dove vale la configurazione

La fonte è il file. Quando `triggers.crons` è presente, ogni `wrangler deploy` imposta esattamente quell'elenco, anche se dalla Dashboard era stato cambiato. Quando la proprietà manca, gli orari già attivi restano come sono: ometterla non li cancella. Per spegnerli serve un elenco vuoto, `"crons": []`.

Controllo dopo una pubblicazione: `npx wrangler tail politicando-test` al quarto d'ora successivo, oppure Dashboard → Workers → `politicando-test` → Settings → Triggers, oppure la pagina `/admin`.

## Come si sa se un lavoro è finito (ZIP61)

Prima si scriveva l'ora in cui il giro **cominciava**, e quella compariva come «ultimo giro»; un errore restava nascosto. Ora ogni lavoro ha una riga in `job_runs` (`worker-jobs.js`, `runJob`), scritta all'inizio e di nuovo alla fine:

| Stato in `/admin` | Significato |
| --- | --- |
| completato | finito senza errori: ora, durata, partite guardate, partite mosse |
| errore | finito, ma almeno una partita ha dato errore: il testo dell'errore resta anche dopo i giri riusciti, con la sua ora |
| in corso | cominciato da meno di dieci minuti |
| interrotto | cominciato da più di dieci minuti e mai finito |
| in ritardo | il giro successivo doveva essere già partito |
| mai | nessun giro registrato |

I lavori sono otto: partite in diretta, turni e fine delle partite, ricerche e inviti, club e coppe, duelli con i propri tempi, stagione del Pass, notifiche, pulizie del giorno. Un errore in uno non ferma gli altri.

## Premi dei club a fine stagione (REV4)

Lo stesso giro che assegna i premi personali chiude anche la stagione dei club (`worker-mp-club-season.js`). È un solo gruppo di scritture: la riga della stagione viene presa per prima e da un giro solo; ripetuto, o eseguito due volte insieme, non assegna nulla di doppio. Con il solo orario `37 3 * * *` di Production i premi arriverebbero la notte dopo la fine della stagione.

## Obiettivo della settimana dei club (REV5)

Non ha un lavoro proprio. I premi si assegnano quando finisce una partita di un membro, e di nuovo quando qualcuno apre la pagina del club: se una scrittura si interrompe, la visita successiva la completa. Ogni premio ha una chiave unica, quindi non può arrivare due volte (`worker-mp-club-goal.js`).

## Quali partite guarda il giro di un quarto d'ora

`sweepCareers` legge `mp_room_due`: per ogni partita il prossimo istante in cui deve succedere qualcosa, pause comprese (`nextDue`). Prima ordinava per scadenza e si fermava a dodici: dodici partite in pausa in testa alla fila bloccavano quelle davvero scadute. Una partita che dà errore si riprova dopo un'attesa crescente e non trattiene le altre.

La fine di una partita passa da `mp_room_endings`: classifica, club e coppa si scrivono da lì (`finalise`). Se il server si ferma a metà, il giro dopo riprende; ripeterla non assegna punti due volte.
