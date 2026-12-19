# Piano economico delle traduzioni FR / ES / RU

Stato: **piano pronto, nessun lancio massivo**. Francese, spagnolo e russo restano **disattivati** (si abilitano solo quando `scripts/check-i18n-coverage.mjs` dice «completa»). Nessuna chiave letta, nessuna chiamata a servizi a pagamento in questo ciclo.

## 1. Stato reale (misurato sul repository, 14 dicembre 2026)

| Lingua | Frasi nel libro | Frasi canoniche | Mancanti | Caratteri italiani da tradurre |
|---|---|---|---|---|
| Francese | 5.470 (17,5 %) | 31.255 | 25.785 | ≈ 1,29 M (dato del 13 dicembre, +77 frasi non ricalcolate) |
| Spagnolo | 5.470 (17,5 %) | 31.255 | 25.785 | ≈ 1,29 M (idem) |
| Russo | 5.108 (16,3 %) | 31.255 | 26.147 | ≈ 1,31 M (idem) |

Fonte: `node scripts/i18n-batches.mjs status` e un conteggio sui libri `src/data/i18n/en-*.js` (le frasi canoniche sono quelle dei libri inglesi, ciascuna una sola volta; erano 30.779 a inizio ciclo e 31.178 il 13 dicembre; +476 in totale perché i nuovi testi di gioco hanno la loro coppia inglese).

**Discrepanza chiarita.** L’archivio precedente (FR 5.470, ES 5.470, RU 5.108) è esatto: sono le frasi già dentro `fr|es|ru-ui-book.js`. Il «310 per lingua su 30.471» dell’ultimo rapporto non corrisponde a nessun conteggio del repository: è compatibile con l’ultimo segmento lavorato, non con il totale. Le percentuali del sesto ciclo (17,8 / 17,8 / 16,6 %) erano su 30.779 frasi: storiche. L'inglese a zero mancanti (`census-i18n`) riguarda solo l'inglese e **non** significa FR/ES/RU completi. **Fa fede il repository**; i checkpoint (`scripts/i18n-work/<lingua>/`: ripresa FR/ES `batch-0049`, RU `batch-0046`, 1 frase russa da rifare in `rejected.json`) sono intatti e non sono stati toccati.

## 2. Dove si risparmia

1. **Memoria di traduzione e deduplicazione.** 31.178 frasi → 30.160 dopo aver ricondotto numeri e maiuscole a un modello (`#`, minuscole): **1.018 duplicati (3,3%)** che il libro già gestisce con i segnaposto `#` e `{}`. L’importatore scarta ciò che è già nel libro: non si ritraduce mai due volte la stessa frase.
2. **Solo il visibile.** Le frasi sono ordinate per frequenza d’uso (menu, pulsanti, pagine principali per prime; eventi rari per ultimi). Un cittadino francese ha una interfaccia utilizzabile molto prima del 100%.
3. **Lotti più grandi.** Mediana 37 caratteri, 90° percentile 97, 99° percentile 214 (media 49): lotti da 250–300 frasi (≈ 12–15.000 caratteri) invece di 120 riducono di oltre la metà il costo fisso del contesto (glossario e regole).
4. **Un solo glossario politico condiviso** (`src/data/i18n/glossary.js`, 5,7 KB) incluso una volta per lotto: Camera, Senato, Quirinale, ballottaggio, giunta, legge di bilancio… con il termine ufficiale in ogni lingua. Per il russo: caso grammaticale dopo i numeri, cirillico obbligatorio, nessun italiano residuo.
5. **Modello economico per il testo ordinario, modello forte solo per i casi ambigui.** Percorso proposto: modello economico per tutto (≈ 85–90% delle frasi: etichette, pulsanti, numeri); una seconda lettura con un modello più forte **solo** per le frasi scartate dal controllo automatico, quelle con genere/plurale/umorismo e quelle del russo con più segnaposto. Niente modello massimo per la traduzione di massa.
6. **DeepL come alternativa a tariffa fissa** solo se già configurato e autorizzato (vedi `docs/traduzione-automatica.md`: oggi serve la traduzione a richiesta IT→EN, con tetti giornalieri e mensili); per il caricamento massivo va verificata **prima** la quota residua (`GET /v2/usage`, a cura del proprietario, fuori dal repository) e va deciso se alzare i tetti: non lo si fa in automatico.

## 3. Stima dei costi (ordine di grandezza, da verificare con i listini del momento)

Ipotesi: 1 token ≈ 3,5 caratteri in italiano; uscita ≈ ingresso; contesto di 1.500 token per lotto da 280 frasi.

| Voce | FR | ES | RU | Totale |
|---|---|---|---|---|
| Caratteri da tradurre | 1,29 M | 1,29 M | 1,31 M | 3,89 M |
| Token di testo (ingresso + uscita) | ≈ 0,74 M | ≈ 0,74 M | ≈ 0,75 M (uscita cirillica più lunga: ≈ 1,0 M) | ≈ 2,5 M |
| Lotti da 280 frasi | ≈ 92 | ≈ 92 | ≈ 94 | ≈ 278 |
| Seconda lettura (≈ 12% delle frasi) | ≈ 3.100 frasi | ≈ 3.100 | ≈ 3.100 | ≈ 9.300 |
| DeepL (alternativa) a ≈ 20 € per milione di caratteri | ≈ 26 € | ≈ 26 € | ≈ 26 € | ≈ 78 € |

Il costo con modello economico cade, a listino pubblico attuale, nell’ordine di **poche decine di euro in totale** (ingresso/uscita di ≈ 2,5 M token) più la seconda lettura mirata; la cifra esatta dipende dal modello scelto e dal listino alla data di lancio e **non è stata verificata con una chiamata**. Nessuna spesa viene fatta finché il proprietario non approva il lancio.

## 4. Pipeline (già nel repository, da riprendere senza riscrivere)

1. `node scripts/i18n-batches.mjs export <lingua> --size 280 --count N` → `scripts/i18n-work/<lingua>/batch-NNNN.json` (solo frasi mancanti, mai due volte).
2. Traduzione del lotto (sessione di lavoro o servizio approvato) → `batch-NNNN.out.json`.
3. `node scripts/i18n-batches.mjs import <lingua>` valida **ogni coppia**: stessi `#` e `{}`, glossario, tag/HTML, parole italiane residue, cirillico per il russo, numeri e date; accetta nel libro, scarta in `rejected.json` con il motivo, sposta il lotto in `done/`.
4. Checkpoint per lingua a ogni lotto: il lavoro riprende da dove si è fermato; un lotto interrotto non perde nulla.
5. Controlli automatici da aggiungere al lancio (non ancora necessari oggi): plurali e genere (femminile/maschile nelle forme di carica), formati di data e numero per lingua, lunghezza massima rispetto all’italiano (≤ 1,6× per non rompere i pulsanti), parole del glossario sempre uguali.
6. Abilitazione: **solo** quando `scripts/check-i18n-coverage.mjs` segna la lingua completa e `check-i18n-languages` / `check-i18n-release` passano; fino ad allora il selettore lingua non le offre.

## 5. Privacy e sicurezza

- Si inviano **solo modelli anonimi** (come già per IT→EN): nomi di persone, partiti, luoghi, numeri e date sostituiti da segnaposto; nessun dato di carriera o dell’utente. L’informativa privacy resta quella attuale; se si usasse un servizio esterno diverso da DeepL va aggiornata **prima** del lancio.
- Nessuna chiave nel repository né nel client; nessuna SDK a pagamento nel gioco; il caricamento dei libri è statico e offline.

## 6. Decisione richiesta per il lancio

Scelta del motore (modello economico + seconda lettura mirata, oppure DeepL con quota verificata), ordine delle lingue (proposta: francese e spagnolo insieme, russo a parte per il controllo dei casi), tetto di spesa approvato. Fino ad allora il lavoro **non** parte.
