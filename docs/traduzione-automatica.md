# Traduzione automatica IT → EN (DeepL API)

## Come funziona

| Livello | Dove | Cosa fa |
|---|---|---|
| Dizionario rivisto | `src/data/i18n/en-ui-*.js`, `keys.js` | Frasi esatte, modelli con `#` (numeri) e `{}` (parti libere). Vince sempre. Copre il 100% delle stringhe del codice (`npm run check:i18n-census`) e delle schermate (`npm run check:i18n`). |
| Cache del dispositivo | `src/core/i18n-auto.js` (`localStorage`, chiave `politicando.i18n.auto.v2`) | Ciò che il dizionario non conosce (contenuti dinamici, testi di aggiornamenti futuri) viene chiesto al server **una volta**, poi riusato anche offline. |
| Server | `worker-translate.js`, `POST /api/translate` | Cache KV (`tr:v2:deepl:…`), contatore atomico su D1, un'unica chiamata accorpata a DeepL per i soli testi mancanti. |

**Cosa parte verso DeepL.** Solo *modelli anonimi*. La pagina sostituisce nomi (persone, partiti, luoghi: parole maiuscole a metà frase, sigle, nomi che il gioco conosce), numeri, date e variabili con `⟦0⟧, ⟦1⟧…` **prima** di parlare con il Worker: «Hai ottenuto 1.234 voti a Siena» viaggia come «Hai ottenuto ⟦1⟧ voti a ⟦0⟧» e i valori tornano al loro posto sul dispositivo. Il Worker rifiuta qualsiasi modello che contenga ancora una cifra, un indirizzo e-mail o un indirizzo web, sostituisce il glossario politico e ciò che riconosce ancora come nome con `<x i="k"/>` e manda a DeepL (`tag_handling: xml`, `ignore_tags: ["x"]`) solo quei tag anonimi e le parole italiane attorno. Mai: testi scritti dal giocatore, account, salvataggi, dati di carriera. Una risposta che perde o altera un segnaposto viene scartata (resta l'italiano).

**Italiano come ripiego.** Provider non configurato, limite raggiunto, rete assente, risposta scartata: il testo resta in italiano; `autoStatus()` / `GET /api/translate/status` dicono perché.

**Nessuna traduzione massiva.** Né la build né l'apertura dell'app traducono in blocco: si traduce a richiesta, un modello alla volta, con cache. `npm run build:www` non chiama DeepL.

## Configurazione (Worker `palazzo-2026-site`)

- `TRANSLATE_PROVIDER=deepl` (variabile, in `wrangler.jsonc`) — unico provider; nessun ripiego verso altri servizi.
- `TRANSLATE_API_KEY` (secret del Worker, già caricata; il repository non la contiene, il client non la vede).
- Endpoint: chiave che finisce con `:fx` → `https://api-free.deepl.com` (piano Free); qualsiasi altra chiave → `https://api.deepl.com` (piano a pagamento/Developer). È la regola di DeepL per i due host.
- Limiti (variabili, predefiniti tra parentesi): `TRANSLATE_DAILY_CHARS` (10000), `TRANSLATE_MONTHLY_CHARS` (100000), `TRANSLATE_REQUEST_CHARS` (2000 per richiesta), `TRANSLATE_MAX_TEXTS` (20 per richiesta), `TRANSLATE_RATE_PER_MIN` (20 richieste al minuto per indirizzo).

## Come si contano e si bloccano i consumi

- Il contatore è **globale e atomico**: una sola riga D1 (`translate_budget`) aggiornata con un'unica istruzione `INSERT … ON CONFLICT DO UPDATE … WHERE` che somma e controlla insieme tetto giornaliero e mensile. Due richieste simultanee non possono superare l'ultimo carattere disponibile. Non usa KV per contare.
- Si **prenotano** prima della chiamata i caratteri del payload realmente inviato (tag compresi). La prenotazione non viene mai restituita, nemmeno se la chiamata fallisce.
- Raggiunto un tetto: 429, nessuna chiamata a DeepL, nessun tentativo ripetuto. Contatore guasto: 503 e nessuna chiamata (*fail closed*).
- Errore di DeepL: 456/403/401 bloccano il servizio per 6 ore, 429/5xx e rete per 30 minuti (`blocked_until`), senza nuovi tentativi.
- Cache prima di tutto: cache del dispositivo → cache KV → solo dopo prenotazione e chiamata. Stesso testo in richieste simultanee: una sola chiamata (`translate_claims`). Una traduzione già disponibile non fa chiamate né addebiti.

## Monitoraggio

- `npm run i18n:auto` (o `GET /api/translate/status`): configurazione, limiti, **caratteri usati oggi e nel mese**, eventuale blocco. Non chiama DeepL e non consuma nulla.
- Da D1: `npx wrangler d1 execute politicando-accounts --remote --command "SELECT * FROM translate_budget"`.
- Quota effettiva presso DeepL: area account DeepL o `GET https://api.deepl.com/v2/usage` (o `api-free`), con la tua chiave, da fuori dal repository.
- Per fermare tutto subito: rimuovi `TRANSLATE_PROVIDER` (o mettilo a un altro valore) e distribuisci; oppure `UPDATE translate_budget SET blocked_until = 9999999999999`.

## Controlli

`npm run check:i18n-auto` (provider simulato: payload HTTP reale senza alcun dato, ripristino locale, cache, offline, limiti giornaliero/mensile/per richiesta/per indirizzo, 30 richieste simultanee, duplicati, errori e blocco, contatore guasto, origini Android, pagina in Chrome con profilo desktop e Android), `npm run check:i18n` (ogni schermata, popup, passaggio, tooltip e ARIA), `npm run check:i18n-census` (ogni stringa italiana del codice). Nessun controllo chiama DeepL.

## Le cinque lingue (it, en, fr, es, ru) — aggiornamento del 5/12/2026

* **Lingua di partenza: italiano.** Lingue di arrivo: `en`, `fr`, `es`, `ru`. Il Worker accetta solo queste (`target` nel corpo di `POST /api/translate`; senza `target` è inglese, per compatibilità). Codici DeepL: `EN-GB`, `FR`, `ES`, `RU`. Una lingua diversa: 400, nessuna chiamata. `GET /api/translate/status` elenca le lingue e la versione del glossario.
* **Inglese**: dizionario rivisto (`src/data/i18n/en-ui-*.js`) + traduzione automatica per ciò che manca, come prima. Le chiavi di cache storiche non cambiano.
* **Francese, spagnolo, russo** (stato al 5/12, superato dalla sezione del 22/12/2026 qui sotto): **nessun dizionario rivisto**. Le schermate si traducono solo a richiesta con DeepL (modelli anonimi, come per l’inglese), una cache per lingua sul dispositivo (`politicando.i18n.auto.v2.<lingua>`) e una cache KV per lingua nel Worker; ciò che non è ancora tradotto, o quando il servizio è spento, senza rete o oltre il limite, resta in **italiano**. Con i limiti di 10.000 caratteri al giorno e 100.000 al mese la copertura di queste lingue cresce nel tempo, non subito: va dichiarata come tale.
* **Cache e glossario**: la chiave KV delle lingue diverse dall’inglese contiene la lingua e la versione del glossario (`g1`): un glossario nuovo non serve traduzioni vecchie. Il glossario di DeepL (oggetto sull’account) **non è stato creato**: richiede l’account del titolare; fino ad allora i nomi propri, i partiti, i luoghi, le sigle e i numeri restano sul dispositivo e non vengono tradotti.
* **Cosa non parte mai**: nomi di persone, partiti e luoghi, numeri, date, domande libere e qualsiasi dato personale (invariato: `anonymize`/`sendable`). «Chiedi al gioco» non usa DeepL: risponde in locale (oggi in italiano e inglese; le altre lingue ricevono la risposta italiana finché non c’è un dizionario rivisto).
* **Configurazione TEST** (`wrangler.test.jsonc`): `TRANSLATE_PROVIDER=deepl` e gli stessi limiti di produzione come variabili non segrete; la chiave `TRANSLATE_API_KEY` resta un secret del Worker (non nel repository).
* **Controlli**: `npm run check:i18n-languages` (provider finto: codici, cache per lingua, limiti invariati, nessun dato personale, passaggio tra le lingue con ripiego in italiano) oltre a `check:i18n-auto`.
* **Prova reale con una frase controllata**: non eseguita in questo giro — richiede la sessione autorizzata del Worker TEST e la chiave DeepL già caricata, che non si leggono né si stampano qui. Procedura per il titolare: da una sessione autorizzata sul Worker TEST, `POST /api/translate` con `{"texts":["Il governo è caduto"],"target":"fr"}` (poi `es`, `ru`, `en`): 4 richieste, circa 80 caratteri in tutto.

## Francese, spagnolo e russo attivi — aggiornamento del 22/12/2026

Le tre lingue si scelgono al primo avvio, nel menu e in Impostazioni. Che cosa vede chi le sceglie:

| Livello | Dove | Contenuto |
|---|---|---|
| Schermate essenziali | `src/data/i18n/essential.js`, `essential-creator.js` | Circa 830 frasi per lingua, scritte e controllate a mano: menu, Impostazioni, account, Negozio, Carica partita, creazione della carriera (passaggi, scelte, guardaroba dell'avatar), Home, Elezioni, Informazione, Partito, Carriera. Registro unico: tu / tú / ты. In russo «игра» è la partita, «партия» solo il partito. |
| Dizionario dell'interfaccia | `src/data/i18n/{fr,es,ru}-ui-book.js` | Circa 5.100–5.470 frasi per lingua. Non copre tutto il gioco: `npm run check:i18n-coverage` stampa la percentuale reale (circa 14–15% delle frasi inglesi). |
| Glossario | `src/data/i18n/glossary.js` | 53 termini politici nelle cinque lingue. |
| Su richiesta | `src/core/i18n-auto.js` → `POST /api/translate` | Tutto il resto, frase per frase, come modello anonimo. |

**Che cosa si chiede.** Solo i testi visibili o a poco più di mezza schermata di distanza: ciò che è nascosto aspetta di essere aperto. Le richieste si raggruppano (fino a 20 testi), partono al massimo una ogni 3,2 secondi e una alla volta; la risposta resta sul dispositivo, per lingua, e vale per ogni pagina. I limiti del server non sono cambiati (10.000 caratteri al giorno, 100.000 al mese, 2.000 per richiesta, 20 testi, 20 richieste al minuto).

**Che cosa non si mescola mai.** Una frase è tutta nella lingua scelta o tutta in italiano. Un testo rimasto in italiano porta `lang="it"`, così lo screen reader lo legge con la voce giusta.

**Senza rete o a limite raggiunto.** Restano il dizionario e ciò che è già tradotto; il resto è in italiano e un avviso lo dice una volta, nella lingua scelta (`src/ui/lang-notice.js`, `src/data/i18n/gap-notice.js`); lo stesso avviso è in Impostazioni.

**Numeri e date** seguono la lingua («1er avril 2027», «1 de abril de 2027», «1 апреля 2027»; separatore delle migliaia locale). Nomi di persone, partiti, comuni, testate e il nome utente non si traducono e non partono.

**Limite dichiarato.** Le descrizioni lunghe (scenari, guide, notizie, leggi) non hanno un testo scritto a mano in queste tre lingue: dipendono dal servizio su richiesta e dalla sua quota.

**Controlli.** `check:i18n-coverage` (le schermate essenziali complete in tre lingue, stessi segnaposto, un solo registro, ogni testo delle Impostazioni), `check:i18n-languages` (motore, date, numeri, frasi intere), `node scripts/check-language-menu.mjs` (Chrome: cinque lingue, richiesta dei soli testi visibili e una volta sola, avviso senza rete e a quota esaurita; il servizio è simulato).

## Inglese con DeepL per primo (opzionale, `TRANSLATE_EN_PRIMARY`)
Per impostazione predefinita l'inglese usa il dizionario rivisto (offline, gratuito) e chiede a DeepL solo ciò che il dizionario non conosce. Con la variabile **non segreta** `TRANSLATE_EN_PRIMARY="1"` sul Worker, il Worker lo dichiara in `GET /api/translate/status` (`englishPrimary: true`, solo se il servizio è configurato) e la pagina:
* chiede a DeepL **ogni** testo italiano (sempre come modello anonimo: nessun nome, numero o dato di carriera);
* mostra la risposta di DeepL appena arriva (cache sul dispositivo e in KV: ogni modello costa una sola volta);
* finché DeepL non risponde, o se è spento, offline, non configurato o a quota esaurita, mostra l'inglese del dizionario: la schermata non resta mai in italiano e non c'è mai un errore visibile.

**Costo**: tradurre tutto il gioco consuma molti più caratteri dei limiti predefiniti (10.000 al giorno, 100.000 al mese, 20 richieste al minuto per indirizzo): a quota esaurita il servizio si ferma e subentra il dizionario, quindi l'inglese sarebbe un misto. Prima di attivarla alza `TRANSLATE_DAILY_CHARS`, `TRANSLATE_MONTHLY_CHARS` e `TRANSLATE_RATE_PER_MIN` in funzione del tuo piano DeepL. La variabile non è impostata né in `wrangler.jsonc` né in `wrangler.test.jsonc`: l'attivazione è una tua decisione.
Prova: `scripts/check-i18n-offline.mjs` (4b: DeepL mostrato quando è primario, dizionario finché non risponde) e `scripts/check-i18n-auto.mjs` (stato del Worker e client).
