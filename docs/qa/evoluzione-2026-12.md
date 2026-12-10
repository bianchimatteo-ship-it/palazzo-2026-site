# QA — Evoluzione (non multiplayer), dicembre 2026

Screenshot in `docs/qa/screenshots/evolution/` (gate delle famiglie, Alternativa, Regime, scena di incoronazione, Società e istituzioni, Cruscotto delle conseguenze, Test Lab, studio del Director). Revisione visiva effettuata a 1280 px; a 390 px gli screenshot esistono ma sono stati controllati soltanto per lo scorrimento orizzontale (1280/390/320, `check-civic`).

Controlli (`npm run …`): `check:game-families`, `check:regime`, `check:director`, `check:test-lab`, `check-test-lab-ui` (script diretto), `check:civic`, `check:ui-motion`, `check:evolution-i18n`.

Verifica su dispositivo reale: **non eseguita**. Verifica FR/ES/RU: **non applicabile** (lingue non abilitate).

## Esito della regressione (10 dicembre 2026, codice finale)

- **Regressione completa: 56 controlli passati**; quattro sono falliti al primo giro e sono stati corretti e rilanciati, tutti passati: `responsive` (il test segnalava l'ellissi del titolo nella barra su computer, ora voluta), `i18n` (vedi sotto), `assets` (versione di `topbar.css` non uniforme alle altre), `simulation` (un solo fallimento, mentre giravano altri test in parallelo; non riproducibile: 3 esecuzioni successive passate e passa anche su Git; la causa non è stata individuata, quindi resta un'incognita dichiarata). `stage-ui` e `test-lab-ui` sono stati adeguati al nuovo predefinito dei movimenti e alla sidebar.
- **Bug trovato dalla regressione, presente nel commit precedente:** in inglese la voce del Director «Panoramica → Panorama» sovrascriveva «Panoramica → Overview» in tutto il gioco (la Home in inglese diventava «Panorama»). Risolto rinominando la voce di camera («Veduta d’insieme»). In `check-i18n` ho aggiunto «regime» alle parole che esistono anche in inglese.
- **`check-long-run` completo, sul codice finale** (7 carriere × 30 anni, modalità normale, export/import a ogni tappa, cartella di checkpoint nuova, senza riprese): **passato in 1603 s**. Dimensione massima dello stato **3593 KB** (`gamma/senatore` a 30 anni) con il limite di **4,0 MB** (la dichiarazione precedente a 4,5 MB è ritirata: la causa era l'accumulo dei mandati locali conclusi, ora compattati da `compactClosedInstitution`; stessa traiettoria 4108 → 3593 KB). Invarianti rispettate ogni trimestre, nessun `Math.random`, elezioni sempre in calendario, stato salvabile. Il civico resta a deriva zero in economia media.
- **Barra superiore e navigazione:** `check-navigation` (18 sottopagine raggiunte cliccando a 1280, 768, 390, 320 px; nessun duplicato; barra su una riga da 1100 px, comportamento di Git sotto). Confronto con Git a 320, 390, 768, 1024, 1366, 1440, 1920 px: 0 differenze fuori dalla fascia 1100–1360 px (dove l'originale andava a capo, per richiesta ora una riga).
- **Non eseguiti / non verificati:** prove su telefono reale; `build:www` (la copia Android `www` non è stata rigenerata di proposito, le novità sono solo per il sito di prova); lingue FR/ES/RU (non abilitate, coperture 0%); verifica visiva sul sito TEST (protetto da password: serve l'accesso dell'utente); screenshot a 320, 390 e 768 px della barra dopo l'ultima modifica (misure identiche a Git, ma non rivisti a occhio).

## Terzo ciclo (10 dicembre 2026)

Controlli nuovi: `check-role-events`, `check-mode-immersion`, `check-lab-commands`, `check-people-life` (persone, liste, ciclo delle leggi, vita personale, salvataggio) e il controllo dell'inglese esteso alle pagine nuove (`check-evolution-i18n`). Screenshot di verifica (Persone e liste, Attuazione, Vita personale, Test Lab, Home con fascia Regime) rivisti a 1280 px; a 390 px solo «Persone e liste».
Verifica su dispositivo reale: **non eseguita**. FR/ES/RU: **non applicabile** (non abilitate).

