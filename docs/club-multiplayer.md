# Club del Multiplayer (REV5, 26/12/2026)

Le regole lette da pagina e server stanno in `src/data/club-rules.js`. Il server è `worker-mp-clubs.js` (appartenenza, inviti, coppe), `worker-mp-club-goal.js` (obiettivo della settimana) e `worker-mp-club-season.js` (premi di stagione). La pagina è `src/ui/mp-clubs.js`. Nessuna migrazione nuova: si usano le colonne che c'erano.

## Entrare

| Accesso del club | Che cosa fa chi vuole entrare |
|---|---|
| Aperto a tutti | entra subito |
| Su richiesta | manda una richiesta; risponde chi guida il club o un consigliere. Dura 14 giorni, se ne possono avere cinque insieme, si può ritirare |
| Solo su invito | serve l'invito o il codice |

Un club ha al massimo 30 membri. Un giocatore sta in un club solo. Dopo l'uscita passano 24 ore prima di entrare in un altro.

## Incarichi

| Incarico | Quanti | Che cosa può fare |
|---|---:|---|
| Presidente | 1 | tutto, compresi scioglimento e passaggio della presidenza |
| Vicepresidente | fino a 4 | guida il club e lo iscrive alle coppe |
| Consigliere | fino a 6 | invita e risponde alle richieste |
| Membro | — | gioca, scrive nel club, invita gli amici alla partita |

Se il presidente esce, il club passa al membro con l'incarico più alto da più tempo. Ogni permesso è controllato dal server, non dal pulsante.

## Obiettivo della settimana

Da lunedì a domenica, ora di Roma. Contano le partite classificate davvero giocate dai membri; una persona ne porta al massimo tre e devono averne giocate almeno due persone.

Quante partite servono dipende da **quanto era grande il club all’inizio della settimana** (dal 28/12/2026; prima 3, 8 e 15 per tutti: un club di due persone poteva portarne al massimo sei e non arrivava mai alla seconda tappa).

| Persone che contano | 1ª tappa · 300 € | 2ª tappa · 600 € | 3ª tappa · 1.000 € |
|---|---:|---:|---:|
| fino a 2 | 2 | 4 | 5 |
| 3–4 | 3 | 5 | 7 |
| 5–7 | 3 | 7 | 11 |
| 8–14 | 4 | 9 | 16 |
| 15–24 | 6 | 14 | 24 |
| 25–30 | 8 | 18 | 32 |

- Le «persone che contano» sono i membri del lunedì che hanno portato almeno una partita nelle due settimane prima, mai meno di due né di un terzo dei membri. Chi entra o esce durante la settimana non sposta le tappe.
- Contano le carriere multiplayer **e** le partite tra due partiti (Multiplayer 2.0). Ogni partita sta in un solo registro: non è mai contata due volte. Il progresso si aggiorna quando la partita finisce.
- Simulazione delle tappe raggiunte per dimensione: `scripts/sim-club-goal.mjs`.
- Il premio va nel Deposito premi, solo a chi ha portato almeno una partita, una volta per tappa e per settimana anche cambiando club.
- Non contano amichevoli, partite non giocate, partite abbandonate e ripetizioni contro lo stesso avversario oltre la seconda.
- Il progresso è quello registrato dal server a fine partita: nessuno può dichiararlo. La pagina non mostra presenze o numeri stimati.
- È gratuito, uguale per tutti e non dà vantaggi in partita.

## Premi di stagione

Restano quelli di REV4: vedi [lavori-periodici.md](lavori-periodici.md).

## Prove

`check-club-membership` (79), `check-mp-clubs` (32), `check-club-season` (63), `check-clubs-ui` (37). Da provare con persone vere: due account in due club, in [collaudo-titolare.md](qa/collaudo-titolare.md).
