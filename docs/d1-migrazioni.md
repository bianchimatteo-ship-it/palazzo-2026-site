# Database D1: un solo percorso per le migrazioni

Tre cose raccontavano lo stesso database e potevano contraddirsi:

| Che cosa | Chi la scrive | A che cosa serve oggi |
| --- | --- | --- |
| `migrations/*.sql` e tabella `d1_migrations` | `wrangler d1 migrations apply` o `scripts/d1-reconcile.mjs` | **il registro ufficiale**: quali file sono stati applicati |
| `SCHEMA` in `worker.js` e gli `*_SCHEMA` dei moduli | il Worker, alla prima richiesta | rete di sicurezza: crea solo ciò che manca (`IF NOT EXISTS`), così un database nuovo o locale parte da solo |
| `schema_migrations` | `migrateRewards()` | un solo segno (`0006-rewards`) per la conversione dei vecchi premi; non è un elenco delle migrazioni |

`npm run check:d1-schema` esegue tutti i file su un database vuoto, poi il codice del Worker su un altro, e pretende le stesse tabelle, colonne, chiavi e indici.

## Perché non si usa `wrangler d1 migrations apply` alla cieca

Il Worker aveva già creato le tabelle delle migrazioni 0011–0023, ma il registro si fermava alla 0010. `0020_reward_center_pass.sql` contiene `ALTER TABLE … ADD COLUMN`, che SQLite non sa ripetere: `apply` si sarebbe fermato a metà.

## Il percorso

1. **Copia**: `npx wrangler d1 export politicando-accounts-test --remote -c wrangler.test.local.jsonc --output copia.sql`
2. **Confronto sulla copia**: `node scripts/d1-reconcile.mjs --file copia.sql`. Per ogni file dice «applicata», «parziale» o «assente» guardando tabelle, colonne con tipo, valore predefinito e chiave, e indici. Per le istruzioni che cambiano righe il file porta una domanda `-- @verify`, che deve rispondere 0.
3. **Confronto sul database vero, senza scrivere**: `node scripts/d1-reconcile.mjs --remote -c wrangler.test.local.jsonc`
4. **Applicazione**: lo stesso comando con `--apply`. Esegue soltanto le istruzioni che mancano e registra un file solo quando tutti i suoi effetti si vedono nel database.
5. **Prova di ripetizione**: di nuovo il comando del punto 4. Deve dire che non c'è nulla da fare, come `npx wrangler d1 migrations list`.

Lo strumento rifiuta di scrivere su un database il cui nome non finisce in `-test`, a meno di `--confirm <nome>`. **Production non è stata toccata**: quando servirà, i passi sono gli stessi, con la sua copia e la tua conferma.

## Che cosa è stato fatto su TEST (23/12/2026)

- Copia prima dell'intervento: `politicando-accounts-test-20261223-zip57.sql` (58.488.960 byte, integrità verificata), nella cartella `backup-politicando-test` accanto al progetto.
- Lo schema era già identico ai 23 file: **0 istruzioni eseguite, 13 nomi registrati** (0011–0023). Seconda esecuzione: nessuna modifica.
- `0024_season_one.sql` (inizio comune della Stagione 1) rinomina le righe di prova precedenti al 25/12/2026 ore 12:59; non cancella nulla.
- `0028_season_one_dates.sql` fa lo stesso con le date decise il 24/12/2026: la Stagione 1 comincia il 26/12/2026 alle 23:59 (Roma). Le righe di prova precedenti prendono il nome della prova; nessuna riga, premio o acquisto viene cancellato.
- `0025_season_history.sql` aggiunge due tabelle nuove per lo storico delle classifiche (`mp_season_archive`, `mp_season_standings`), un indice e quattro trigger che rifiutano di cancellare una riga o di cambiare un punteggio. Non tocca ciò che esiste.
- `0026_party_logos.sql` aggiunge una tabella nuova (`mp_logos`) per i loghi caricati nel Multiplayer: al massimo 24 KB l’uno e dodici per account, cancellati con l’account.
- `0029_multiplayer_career.sql` (ZIP59) aggiunge soltanto tabelle e indici nuovi della Carriera Multiplayer, dei club e delle coppe (`mp_room*`, `mp_club*`): 34 istruzioni, tutte `CREATE … IF NOT EXISTS`. Nessuna riga e nessuna tabella esistente viene toccata.
- `0030_season_one_final_dates.sql` (ZIP60) fa lo stesso di 0028 con le date definitive: Stagione 1 dal 27/12/2026 al 27/01/2027, ore 23:59 di Roma. Nessuna riga eliminata. Per tornare indietro basta rinominare `s1-istituzioni:prova` e `S0`, ma sono solo prove.
- `0031_wheel_and_bundle.sql` (ZIP60) crea `wheel_spins`, `wheel_days` e `bundle_deliveries` con i loro indici: solo `CREATE … IF NOT EXISTS`, nessuna riga o colonna esistente toccata. Il Worker crea le stesse tabelle da sé se mancano. Per tornare indietro: pubblicare la versione precedente del Worker e lasciare le tabelle dove sono (nessun altro le legge); si eliminano solo dopo un'esportazione, perché contengono giri e consegne degli account.
- `0032_multiplayer_turns.sql` (ZIP60) crea `mp_room_turns` (da quando ogni giocatore è sulla sua settimana, per i 7 giorni del turno) con il suo indice: solo `CREATE … IF NOT EXISTS`. Una partita già in corso senza una riga qui conta dall'ultima mossa. Per tornare indietro: pubblicare la versione precedente del Worker e, se si vuole, `DROP TABLE mp_room_turns` (non contiene altro che orari).
- `0033_recovery_and_jobs.sql` (ZIP61) crea sei tabelle: `mp_room_due` (quando guardare ogni partita), `mp_room_endings` (partite finite i cui conti sono da scrivere), `mp_room_snapshots` (la partenza comune), `job_runs` (l'esito dei lavori periodici), `wheel_activations` e `wheel_purchase_days`. Poi aggiunge righe **solo dove mancano**: il turno delle partite aperte prima della 0032 e la chiusura delle partite finite senza una riga in classifica. Nessuna riga esistente viene cambiata. **Applicata su TEST** il 25/12/2026 alle 15:09 UTC (`cab5333f-c324-4818-98b1-a77dfed32306`): 10 istruzioni, poi ripetuta senza nulla da fare. Conteggi uguali prima e dopo, tranne le tabelle nuove, il registro (32 → 33) e `mp_room_turns` (2 → 4). Copia precedente: `backup-politicando-test/politicando-accounts-test-20261225-prima-zip61.sql`, integra. Production: non applicata.
- `0034_campaigns.sql` (REV4) crea `campaign_claims`: una riga per account e per campagna di ringraziamento, con il giorno in cui i due giri extra valgono e il momento del riscatto. Solo `CREATE … IF NOT EXISTS`. Per tornare indietro: versione precedente del Worker, poi eventualmente `DROP TABLE campaign_claims`.
- `0035_club_seasons.sql` (REV4) crea cinque tabelle per la stagione dei club (`mp_club_history`, `mp_club_plays`, `mp_club_seasons`, `mp_club_season_standings`, `mp_club_season_members`) e copia nella storia i membri di oggi, con la data in cui sono entrati (`INSERT OR IGNORE`). Club, membri e classifiche esistenti non cambiano. Per tornare indietro: versione precedente del Worker; le tabelle nuove possono restare.

## Tornare indietro

- Registro: `DELETE FROM d1_migrations WHERE name >= '0011' AND name < '0024'` riporta il registro com'era; le tabelle non cambiano.
- 0024: `UPDATE pass_xp_events SET season_id = 's1-istituzioni' WHERE season_id = 's1-istituzioni:prova'`, lo stesso per `pass_missions` e `pass_save_events`; `UPDATE mp_ratings SET season = 'S1' WHERE season = 'S0'`, lo stesso per `mp_rating_log`.
- 0029: riportando il Worker alla versione precedente le tabelle nuove restano inutilizzate e non danno fastidio. Si possono togliere con `DROP TABLE` solo se nessuno ha partite, club o coppe da conservare; poi `DELETE FROM d1_migrations WHERE name = '0029_multiplayer_career.sql'`.
- 0033: pubblicare la versione precedente del Worker; le sei tabelle possono restare. Per toglierle: `DROP TABLE` di ciascuna e `DELETE FROM d1_migrations WHERE name = '0033_recovery_and_jobs.sql'`. Le righe aggiunte a `mp_room_turns` sono solo orari.
- Tutto il database: si importa la copia in un D1 nuovo e si cambia l'id in `wrangler.test.local.jsonc`.
