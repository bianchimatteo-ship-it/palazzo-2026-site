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

Controllo dopo una pubblicazione: `npx wrangler tail politicando-test` al quarto d'ora successivo, oppure Dashboard → Workers → `politicando-test` → Settings → Triggers. Nella pagina `/admin` la riga «Ultimo giro del Multiplayer» mostra l'ora dell'ultimo.
