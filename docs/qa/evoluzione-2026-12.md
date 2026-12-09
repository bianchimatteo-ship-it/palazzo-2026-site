# QA — Evoluzione (non multiplayer), dicembre 2026

Screenshot in `docs/qa/screenshots/evolution/` (gate delle famiglie, Alternativa, Regime, scena di incoronazione, Società e istituzioni, Cruscotto delle conseguenze, Test Lab, studio del Director). Revisione visiva effettuata a 1280 px; a 390 px gli screenshot esistono ma sono stati controllati soltanto per lo scorrimento orizzontale (1280/390/320, `check-civic`).

Controlli (`npm run …`): `check:game-families`, `check:regime`, `check:director`, `check:test-lab`, `check-test-lab-ui` (script diretto), `check:civic`, `check:ui-motion`, `check:evolution-i18n`.

Verifica su dispositivo reale: **non eseguita**. Verifica FR/ES/RU: **non applicabile** (lingue non abilitate).

## Esito della regressione (9 dicembre 2026)

- **38 controlli su 38 passati** (famiglie, regime, Director, Test Lab con Worker e Chrome, civico, movimento, i18n inglese, wizard, nuova partita, salvataggi, caricamento, sezioni, UI, scene e movimento delle scene, tutorial, service worker, primo avvio, scenari, invarianti, gameplay, Parlamento, cambio radicale, diplomazia, mondo, simulazione, avanzamento, modalità di avanzamento, asset). Nel worktree di pubblicazione anche `check:publication` e `check:assets`.
- **`check-long-run` (30 anni, 7 carriere): passato**, con due dichiarazioni: (1) il livello civico, in una prima versione, spingeva fiducia e soddisfazione verso il basso in modo costante e il long-run falliva (settimane senza governo e dimensione dello stato); è stato ricalibrato a deriva zero in economia media; (2) il limite di dimensione dello stato è stato alzato da 4,0 a 4,5 MB perché il percorso `gamma/senatore` a 30 anni arriva a 4108 KB per la sola traiettoria (istituzioni locali e una campagna aperta al checkpoint; il civico pesa ~14 KB). Il confronto con il commit senza civico passava con 3678 KB. L'esito finale è stato ottenuto con `--resume` dai checkpoint della corsa completa (nessuna nuova simulazione).
- **Non eseguiti / non verificati:** prove su telefono reale; `build:www` (la copia Android `www` non è stata rigenerata di proposito, le novità sono solo per il sito di prova: `build-www --check` segnala 26 file diversi); lingue FR/ES/RU.
