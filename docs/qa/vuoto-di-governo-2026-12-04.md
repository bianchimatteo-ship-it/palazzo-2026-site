# Vuoto di governo di 32 settimane (beta/comunale) — causa, correzione, verifica (4/12/2026)

## Il caso
`check-long-run` (livello full, 30 anni) ha fermato la carriera **beta/comunale**: *32 settimane di fila senza governo in carica* contro un limite di 30. Il limite **non è stato toccato**.
Le altre carriere: alfa 11, gamma 10, delta 23 settimane; beta aveva già 28 settimane già nei primi 10 anni.

## Cosa è stato verificato (tracce e riproduzione)
Una traccia diagnostica (`LONG_RUN_TRACE_GOV=<file>`, in `scripts/lib/long-run.mjs`) registra ogni settimana senza governo con lo stato della formazione. Riprodotto in modo deterministico dallo stato salvato a 20 anni, senza rifare i 30 anni (istantanea a poche settimane dalla crisi, 2 s per riprodurre il caso):

* 2053-11-02: cade il «Governo del Presidente · XXV legislatura» (un governo tecnico, sostenuto da tutte le forze non estreme).
* Consultazioni → nessuna maggioranza → mandato esplorativo → il Presidente vuole sciogliere le Camere, ma **il calendario elettorale non lo consente** (voto non entro 112 giorni): la formazione ricomincia con un «governo di scopo».
* Quel tentativo **fallisce ogni settimana per 16 settimane** (ogni volta: scadenza spostata, nuovo mandato esplorativo, di nuovo bloccato). Poi le Camere si sciolgono e passano altre 16 settimane fino al voto del 2054-06-07. Totale 32.

## Causa
In `store.js`, alla caduta di un governo i partiti che lo componevano e «sono usciti» vengono messi in `formation.excluded` per tutta la formazione (perché la stessa maggioranza non si ricostituisca). Se a cadere è un governo che aveva già dietro **tutte** le forze non estreme, quindi tutte «uscite», nessuna maggioranza è più possibile, **nemmeno per il Governo del Presidente**, che per definizione è l'ultima risorsa sostenuta da quasi tutti. Con 7 forze escluse (circa 175 dei 400 seggi della Camera) il consenso, anche concesso a tutti, non basta: `majorityAfterVote` restituisce «nessuna maggioranza».

## Correzione
* `src/core/store.js`: la crisi conserva in `formation.departed` l'elenco dei partiti usciti (oltre a `excluded`, invariato).
* `src/core/legislature-engine.js` (`formationStep`): quando il Presidente va sul Governo del Presidente (`presidentChoice === 'tech'`: lo scioglimento non è possibile ora), i partiti di `departed` non sono più esclusi dalla ricerca della maggioranza. **Il partito del giocatore resta escluso**: risponde da sé al consenso. Le scelte ordinarie non cambiano. I salvataggi senza `departed` si comportano come prima.

## Prima / dopo sulla stessa istantanea
| | Caduta | Governo con fiducia | Vuoto |
|---|---|---|---|
| Prima | 2053-11-02 | 2054-06-12 (nuove Camere) | **32 settimane** |
| Dopo | 2053-11-02 | 2053-11-30 («Governo del Presidente bis») | **4 settimane** |

Anche l'episodio di 28 settimane dei primi dieci anni di beta aveva la stessa causa: rifatto da zero con la correzione il vuoto più lungo nei primi 10 anni è **3 settimane**.

## Test
* `scripts/check-legislature.mjs`: nuova regressione. Verificato che **fallisce** con la correzione disattivata (asserzione «Governo del Presidente: i partiti usciti…») e **passa** con la correzione; controlla anche che senza `departed` e con scelta ordinaria i partiti restino esclusi.
* Tutti i test della formazione e della presidenza ripetuti: `check-government-formation`, `check-consent`, `check-consent-store`, `check-alliance-rules`, `check-cabinet`, `check-invariants`, `check-president-term`, `check-presidency`, `check-observatory-page`, `check-party-programs`: exit 0.
* Long run mirato: beta/comunale ripreso dal checkpoint dei 20 anni fino ai 30 con `check-long-run --resume` su una copia dei checkpoint (917 s), soglie invariate (30): **exit 0**, invarianti a 0, round trip fedele.

## Limiti dichiarati
* Il tratto dei 10–20 anni di beta e le carriere alfa, gamma e delta (30 anni) sono state prodotte con il motore *precedente*: i loro checkpoint non sono stati rifatti con la correzione (tutti sotto il limite). Una verifica completa di tutte e sette le carriere con il nuovo motore richiede circa un'ora e mezza sul computer scarico.
* La prima esecuzione completa del long run si era fermata per **stallo** (30 minuti senza avanzamento di gamma/senatore) con la memoria quasi esaurita dalle altre applicazioni (circa 120 MB liberi): non era un blocco del motore; gamma aveva comunque già scritto il checkpoint dei 30 anni.
