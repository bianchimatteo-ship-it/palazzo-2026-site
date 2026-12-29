# Club del Multiplayer (REV5, 26/12/2026; rivisto in REV7, 27/12/2026)

Le regole lette da pagina e server stanno in `src/data/club-rules.js`. Il server è `worker-mp-clubs.js` (appartenenza, inviti, coppe), `worker-mp-club-goal.js` (obiettivo della settimana) e `worker-mp-club-season.js` (premi di stagione). Da REV7: `worker-mp-plays.js` (registro delle partite valide), `worker-mp-club-life.js` (logo, regolamento, organizzatori, sfide, chiusura), `worker-mp-club-tours.js` (tornei interni), migrazione `0037_club_life.sql` (solo tabelle nuove). Le pagine sono `src/ui/mp-clubs.js` (stato, elenco, classifica, coppe) e `src/ui/mp-club-page.js` (il proprio club); lo stemma si disegna in `src/ui/club-crest.js` con i dati di `src/data/club-logo.js`.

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
| Presidente | 1 | tutto: logo, dati, regolamento, organizzatori, passaggio della presidenza, chiusura del club |
| Vicepresidente | fino a 4 | guida il club e lo iscrive alle coppe |
| Organizzatore | fino a 6 | crea e gestisce i tornei interni; lo nomina il presidente, qualunque incarico abbia |
| Consigliere | fino a 6 | invita e risponde alle richieste |
| Membro | — | gioca, scrive nel club, invita gli amici alla partita |

Se il presidente esce sceglie chi guida dopo; se non sceglie, il club passa al membro con l'incarico più alto da più tempo. Ogni permesso è controllato dal server, non dal pulsante.

## Obiettivo della settimana

Da lunedì a domenica, ora di Roma. Contano tutte le partite valide dei membri (vedi «Partite valide»); una persona ne porta al massimo tre e devono averne giocate almeno due persone.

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
- Non contano le partite non giocate, chi abbandona e le ripetizioni contro lo stesso avversario oltre la seconda in sette giorni.
- Il progresso è quello registrato dal server a fine partita: nessuno può dichiararlo. La pagina non mostra presenze o numeri stimati.
- È gratuito, uguale per tutti e non dà vantaggi in partita.

## Una sola strada per arrivarci

Il Club è una destinazione propria del Multiplayer (sul telefono sotto «Altro»). Non compare più in «Amici e chat» né nelle «Classifiche»: la classifica dei club è la scheda «Classifica» della pagina del Club.

## Partite valide

Il pulsante «Gioca per il club» non c'è più. Ogni partita valida del Multiplayer, in ogni modalità, vale da sola **una volta** per i progressi personali e **una volta** per il club in cui si è quando la partita finisce. Il registro è `mp_valid_matches` / `mp_valid_plays`, con chiave partita (e partita + account): una seconda scrittura è ignorata.

- Punti del club: 3 vittoria, 2 pareggio, 1 sconfitta. Fra due membri dello stesso club, 1 a testa chiunque vinca.
- Non valgono: partite contro il computer, a tavolino, troppo brevi, oltre la seconda in sette giorni fra le stesse persone. Chi abbandona non porta nulla.

## Logo

- Disegnato nel gioco: 6 forme, 6 fondi, 16 simboli originali, tre colori. È vettoriale, si salvano solo le scelte.
- Caricato: PNG, JPEG o WebP; si ritaglia nel gioco e sul server arriva un quadrato piccolo (al massimo 40 KB, da 48 a 512 px). Il server controlla i primi byte e le misure reali; gli SVG sono rifiutati.
- Si segnala dalla pagina del club: tre segnalazioni di account diversi lo nascondono e quella stessa immagine non si può ricaricare.

## Regolamento

Testo libero del presidente, fino a 3.000 caratteri, senza link, telefoni, offese. Chi guida vede le ultime dieci versioni. Due salvataggi insieme non si sovrascrivono: il secondo riceve un avviso.

## Sfide e tornei interni

- **Sfide**: partita vera del Multiplayer fra due membri, anche se non sono amici; 48 ore per rispondere; un punto a testa al club.
- **Tornei**: 4, 8 o 16 posti, eliminazione diretta, 6/12/20 settimane di gioco, 3–14 giorni per turno. Partono alla data scelta con almeno 3 iscritti, altrimenti si annullano. Chi non conferma entro 48 ore perde a tavolino; al termine del turno la partita aperta si chiude con i risultati raggiunti; in parità passa chi si è iscritto prima. Nessun premio economico. Al massimo 3 tornei aperti insieme.

## Chiusura

Solo il presidente, scrivendo il nome del club. Escono tutti i membri senza le 24 ore di attesa, si annullano inviti, richieste, tornei aperti e sfide non cominciate. Restano stagioni concluse e premi già consegnati; il club non compare più nella classifica in corso.

## Premi di stagione

Ai membri in regola dei **primi dieci club**: 1° 3 casse Tricolore, 2° 2, 3° 1, dal 4° al 6° 2 casse Argento, dal 7° al 10° 1 cassa Argento. In regola: nel club alla fine della stagione, almeno 3 partite valide nella stagione, e almeno 14 giorni nel club per chi arriva da un altro club. L'accredito è uno per account e stagione. Vedi anche [lavori-periodici.md](lavori-periodici.md).

## Prove

`check-club-season`, `check-club-membership`, `check-club-life`, `check-mp-clubs`, `sim-club-goal` (server); `check-clubs-ui` (browser, due metà: `--only=azioni` e `--only=viste`, sette pagine a sei larghezze e cinque lingue). Schermate in `docs/qa/screenshots/rev7/club`. Da provare con persone vere: due account in due club, in [collaudo-titolare.md](qa/collaudo-titolare.md).
