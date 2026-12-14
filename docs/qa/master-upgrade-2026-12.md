# Master Upgrade — 14 dicembre 2026 (nota di lavoro)

Stato: **modifiche nel working tree, NON committate, NON pubblicate** (il messaggio di richiesta conteneva «push e deploy su TEST» nell'intestazione e «non effettuare commit, push o deploy» al punto 0: scelta prudente, nessuna azione remota). Produzione e TEST non toccati.

## Fatto (con verifica)
- **Avatar/guardaroba**: i dettagli premium (gessato, polsini oro) sulle maniche non si disegnano senza possesso; test `check-avatar-ownership` (8 campi premium validati, busto e figura intera, anteprima = render posseduto).
- **Camere/Governo «adesso»**: tolti i grafici duplicati (maggioranza/stabilità); ora leggi per fase e promesse del programma.
- **Proponi modifica/abrogazione**: modulo con parte da modificare, portata e descrizione; una modifica approvata sostituisce la policy della stessa riga (niente duplicati) e registra storico prima/dopo; l'abrogazione conserva la riga come «abrogata». Test `check-statute-change`.
- **Persone e liste**: 7 competenze, compatibilità persona↔incarico, 7 incarichi con nomina (1 capitale politico), effetto sullo staff, formazione settimanale limitata dal potenziale, ordinamento, confronto candidati, peso nelle liste. Test `check-people-stats`. Pannello «Incarichi del partito» anche in Organizzazione.
- **Attività settimanali**: 12 nuove (88 → 100), legate a incarichi reali, con scena animata (contesto) e traduzione inglese. `check-activity-audit`: 100/100 con scena.
- **Decisioni dalla situazione**: 6 nuove con conseguenze ritardate (nomina interna, ultimatum alleato, petizione, testo fermo, dossier in ritardo, sondaggi in calo).
- **Attività: filtri** per disponibilità, incarico, obiettivo (calcolato dagli effetti).
- **Percorso**: scheda «Prossimo traguardo» con fattori più deboli e ostacoli. **Attuazione**: riepilogo per fase/ritardi/proprie leggi.
- **Pulsanti/movimento**: strato unico in `evolution.css` (disabilitato visibile, pericolo, focus, micro-movimenti solo transform/opacity; rispetta Complete/Ridotte/Disattivate e `prefers-reduced-motion`).
- **Performance**: moduli annunciati con modulepreload 215 → 215 (nessun nuovo modulo: le frasi inglesi sono nel libro esistente).

## Secondo passaggio (stesso giorno)
- **Sondaggi → «Per tipo di voto»** (nuova vista): per politiche, europee, regionali, provinciali e comunali quattro livelli sempre separati — *reale* / *simulato* (istituto, campione, margine, indecisi, partecipazione stimata), *proiezione* (solo se la corsa di quel voto è in atto) e *risultato* (ultimo voto della carriera). Un voto senza lettura propria lo dichiara (provinciali: secondo livello) e non prende in prestito il dato nazionale. Test `check-observatory` e `check-observatory-page` aggiornati (12 viste).
- **Vita personale**: scheda «Equilibrio tra lavoro e vita» (anello con punteggio, punto più fragile, scelte che aiutano adesso) e scelte raggruppate per scopo.
- **Cittadini e Territori**: nel dettaglio regione «Come si colloca rispetto al Paese» (punto di forza/debole, posizione tra le regioni e scarto sulla media per ogni indicatore), dagli stessi valori simulati. La sezione Sicurezza (criminalità simulata separata dalla percepita) era già presente.
- **Animazioni**: barre e indicatori che si riempiono, entrata di schede e anelli (solo transform/opacity, solo in modalità Complete, nessun timer; `prefers-reduced-motion` rispettato).
- **Percorso**: «Ultime tappe» dalla stessa cronologia del tab Cronologia. **Organizzazione**: due nuovi incarichi (coordinatore regionale → coesione, capo della segreteria → disciplina, ±0,35 a settimana al massimo, in base alla compatibilità).
- **Coerenza dei dati** (nuovo `check-data-coherence`): incarichi (stato = vista = pagina Persone), somme dei sondaggi, seggi delle Camere, ciclo delle leggi, media nazionale dentro l'intervallo regionale.

## Non fatto / limiti
- Nessuna nuova struttura di scena, nessun nuovo grafico condiviso (nessuna necessità emersa); i grafici esistenti sono riusati.
- Il confronto tra persone nelle liste è limitato al confronto dei candidati per incarico.
- Verifica su dispositivo fisico: non eseguita.

## Screenshot
`docs/qa/master-upgrade-2026-12/prima` (HEAD cc767623) e `.../dopo`, 8 viste × 320/390/820/1280. Scroll orizzontale: solo «Leggi» a 320 px, presente anche prima (preesistente). Errori JS: nessuno.

## Test (una passata finale, 49 script mirati)
- **Passati: 48** — salvataggi (vecchi inclusi), persone/staff, leggi e statuti, economia, simulazione, carriera, gameplay, eventi/attività/ruoli, avatar (anche proprietà), Camere/Governo, partito, osservatorio/sondaggi, territorio, contrasto grafici, matrice layout, movimento UI, navigazione, modalità di gioco, i18n (3 test), build stamp.
- **Falliti: 1** — `check-weekly-variety` («comunale-a»: `richiesta-partito` ripetuta due settimane di fila). **Preesistente**: identico su un checkout pulito di HEAD cc767623; le richieste di partito aperte tornano per progetto ogni settimana (`surfaceRequests`). Non toccato, soglia invariata.
- Non eseguiti: i restanti ~400 script `check-*`, `audit-responsive-ui` completo, verifica autenticata TEST, dispositivi fisici.
