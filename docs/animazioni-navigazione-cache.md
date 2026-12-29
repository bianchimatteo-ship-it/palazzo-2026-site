# Animazioni, navigazione e cache (REV5, 26/12/2026)

## Il lampo della vecchia grafica: le cause

| Causa | Dove | Correzione |
|---|---|---|
| Gli stili di Negozio, area account, casse e partita arrivavano **dopo** la pagina: per un istante si vedeva la versione spoglia | `src/ui/lazy-views.js`, `src/ui/profile-items.js` | la pagina si mostra quando il suo stile è pronto; `src/ui/warm-up.js` li prepara nei momenti liberi |
| Le immagini comparivano prima come disegno di riserva e poi come fotografia | `src/data/assets.js`, `prize-art.js`, `prize-rooms.js`, `shop-modes.js`, `country-scene-view.js` | spazio neutro della stessa misura; la riserva compare solo se l'immagine manca davvero |
| Con la rete persa a metà di un aggiornamento la cache poteva unire file di due versioni | `sw.js` | cache `politicando-offline-v5`: la versione conservata si sostituisce solo quando quella nuova è completa |
| Il motivo di un cambio di pagina ripeteva l'ingresso | `src/ui/app.js` | un ingresso per ogni cambio di pagina, nessuna ripetizione quando la pagina si ridisegna |

## Regole

- Una pagina risponde subito. L'ingresso dura 150–250 ms e non trattiene i contenuti.
- Con «movimento ridotto», del dispositivo o del gioco, il risultato compare senza movimento e resta leggibile.
- Con risparmio dati o rete 2G non si scarica nulla in anticipo.
- Un'animazione mostra solo un esito già deciso dal motore di gioco o dal server.

## Cache

- **Rete prima di tutto**: con la rete si usa sempre la versione nuova. La copia conservata serve solo senza rete.
- Ogni file ha il numero di versione nell'indirizzo (`npm run version:build`); un file vecchio non può prendere il posto di uno nuovo.
- API, account e salvataggi online non entrano mai nella cache.

## Coriandoli

`src/ui/confetti.js`. Comparivano già alla prima attività di una partita Multiplayer: erano legati al messaggio «fatto» e non a una vittoria. Ora partono solo da un risultato confermato:

| Sì | No |
|---|---|
| partita, duello o torneo vinti; elezione vinta; carica ottenuta; grande traguardo | attività, settimane che passano, pareggi, sconfitte, risultati a metà |

Una volta sola per evento, anche dopo un ricaricamento; durano meno di cinque secondi; cambiando pagina si fermano; con movimento ridotto non ci sono.

## Come si osserva il movimento

- `check-page-flash`: apre ogni pagina a cache vuota e piena e guarda **ogni fotogramma**. Segnala pagine vuote, stili mancanti, salti e contenuti sostituiti.
- `POLITICANDO_FILM=cartella node scripts/<prova>.mjs`: conserva i fotogrammi che Chrome ha mostrato davvero. `python3 scripts/film-sheet.py` ne fa tavole con i tempi e filmati.
- `scene-perf-probe`: fotogrammi al secondo, anche con il processore rallentato quattro volte.

Le raccolte sono in `docs/qa/screenshots/rev5/`.
