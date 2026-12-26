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

| Tappa | Partite del club | Premio a testa |
|---|---:|---:|
| 1 | 3 | 300 € |
| 2 | 8 | 600 € |
| 3 | 15 | 1.000 € |

- Il premio va nel Deposito premi, solo a chi ha portato almeno una partita, una volta per tappa e per settimana anche cambiando club.
- Non contano amichevoli, partite non giocate, partite abbandonate e ripetizioni contro lo stesso avversario oltre la seconda.
- Il progresso è quello registrato dal server a fine partita: nessuno può dichiararlo. La pagina non mostra presenze o numeri stimati.
- È gratuito, uguale per tutti e non dà vantaggi in partita.

## Premi di stagione

Restano quelli di REV4: vedi [lavori-periodici.md](lavori-periodici.md).

## Prove

`check-club-membership` (56), `check-mp-clubs` (32), `check-club-season` (63), `check-clubs-ui` (37). Da provare con persone vere: due account in due club, in [collaudo-titolare.md](qa/collaudo-titolare.md).
