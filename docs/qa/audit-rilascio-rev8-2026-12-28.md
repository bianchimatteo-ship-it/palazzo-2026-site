# Audit di rilascio REV8 (preparazione al 28 dicembre 2026)

Stati usati: **PASS** verificato concretamente · **FAIL** problema riprodotto · **BLOCKED** serve qualcosa di esterno · **NOT RUN** non eseguito.

## A. Riepilogo

- Branch: `feature/inmobi-integrazione`. Commit iniziale: `5d48add3`; commit delle correzioni: `d0fd733d`. `main` non toccata.
- Nessuna migrazione, nessuna modifica a database remoti, Secret, variabili, prezzi, SKU o catalogo. Nessun deploy di Production, del verificatore Google o di AAB/IPA.

### Controlli automatici

Tutti i 631 `scripts/check-*.mjs`, su una copia del progetto (così le schermate esistenti non vengono riscritte).

| Stato | Numero | Note |
|---|---|---|
| PASS | 630 | 25 non superati al primo giro in parallelo, poi rilanciati da soli |
| FAIL | 0 | |
| BLOCKED | 1 | `check-published-site`: confronta il sito pubblico, che non contiene queste modifiche |
| NOT RUN | — | prove fisiche e reali: vedi la sezione F |

Dei 25 del primo giro: carico, porte occupate o limite di 15 minuti (compresi `check-calendar-years` e `check-long-run`, superati senza limite); due controlli superati dalle modifiche volute (sotto); `check-appodeal` superato nel progetto vero (nella copia `node_modules` è un collegamento); `check-inmobi-native` superato con `POLITICANDO_PBX_COMMITTED=1` (la firma Xcode locale del titolare non viene committata); `check-app-identity` dopo `npm run cap:sync:ios`.

Nuovo: `scripts/check-pass-bar.mjs` (43 controlli). Build web `20261227-2`.

## B. Correzioni

| Problema | Causa | Soluzione | File | Verifica |
|---|---|---|---|---|
| Bandiera di riserva (piatta) al posto del tessuto su avvii veloci | il tessuto veniva richiesto dopo la sala e le cinque luci | richiesto insieme alla sala; se sta arrivando si attende al massimo 450 ms, dentro lo stesso limite di 2,3 s; tolto un doppio `?v=` | `src/boot-guard.js` | `check-opening-scene` (stoffa vera a 390 e 1280 px, shader falliti) |
| Percorso dei 30 livelli lontano dal titolo della stagione | era dopo le tappe principali | subito sotto «La vita delle Istituzioni» | `src/ui/hub-pass.js` | `check-pass-ui` |
| Mancava la progressione fra i livelli | solo un tratto color oro | barra piatta argento (Gratis) o oro (Premium); ogni tratto percorso è un terzo verde, un terzo bianco, un terzo rosso, fra un numero e l’altro; più spazio fra numeri e premi; stessa regola nella barra sopra | `src/ui/hub-pass.js`, `src/hub.css`, `src/shop-pages.css` | `check-pass-bar` (nuovo: iniziale, intermedio, completato, Gratis e Premium) |
| Date della stagione | 27/12 | dal 28/12/2026 alle 23:59 al 27/01/2027 alle 23:59 (Roma): 30 giorni; testi aggiornati nelle cinque lingue | `src/data/season-clock.js` e testi | `check-season-one`, `check-mp-tracks-server` |
| Voci del Multiplayer ravvicinate | regole che stringevano padding e spazi | 10 px fra le voci, riquadro per ciascuna, mai compresse: la striscia scorre con la freccia; telefono invariato | `src/multiplayer.css`, `src/topbar.css` | `check-mp-more-menu`, `check-mp-pages-ui` |
| Pulsanti principali nelle hero spenti o con bordo avorio | una regola scuriva i `primary-button` nelle hero; REV5 aveva il bordo avorio | stile di «Nuova partita» (verde, bordo oro, tricolore) per le azioni principali; «Avanza fino alle candidature» e «Cerca giocatori» lo adottano | `src/evolution.css`, `src/ui/elections-hub.js`, `src/multiplayer.css` | `check-button-palette`, `check-button-contrast` |
| Il tessuto e altri file cambiati con lo stesso numero di build già pubblicato | timbro `20261227-1` fermo | build `20261227-2` | file timbrati | `check-build-stamp` |
| Promozione del giorno e «Compra tutto»: due controlli rimasti indietro | stagione ora di 30 giorni; la scheda «Pass» aggiunta in REV7 | aspettative aggiornate (19–20 giorni; «Compra tutto» dopo Consigliato e Pass). Il secondo falliva già su `5d48add3` | `scripts/check-daily-promo.mjs`, `scripts/check-mega-ui.mjs` | entrambi superati |
| Avviso «Il multiplayer non è attivo» in italiano in FR, ES, RU | mancava nel dizionario essenziale | aggiunto | `src/data/i18n/essential-zip56.js` | `check-i18n-languages` |

## C. Multiplayer

- **Carriera Multiplayer** (server e client): PASS in simulazione locale. `check-mp-career-server` 79/0, `check-mp-career-ui` 105/0, `check-mp-page-parity` 315/0 (Repubblica, comunale), `check-multiplayer-integrity` 225, `check-multiplayer-v2-ui` 423, `check-mp-social-ui` 140/0, `check-mp-chat` 69/0.
- **Parità con la carriera**: `check-mp-parity` 100/100 attività e 32 pagine, ripetuto e non solo letto. Il confronto pagina per pagina copre i due scenari sopra; gli altri ruoli (deputato, Presidente del Consiglio, Quirinale, regimi) sono coperti dai controlli di attività e ruolo, non da un confronto visivo ruolo per ruolo: **NOT RUN**.
- **Duelli rapidi** (`duel/`): 56 attività; partite brevi, non sostituiscono la carriera (differenza voluta).
- **Più dispositivi e persone reali**: **NOT RUN** (serve il collaudo su TEST con più account).

## D. Negozio e acquisti

Nessun prodotto, ID, prezzo o configurazione di vendita è stato modificato. Elenco completo: [catalogo e prezzi](../negozio-catalogo-prezzi.md).

| Famiglia | Google Play | App Store | Controllo automatico / simulato | Prova reale | Blocco |
|---|---|---|---|---|---|
| Guardaroba, Accessori, Avatar, Archivio Plus | codice completo | codice completo | PASS (`billing-worker`, `billing-client`, `billing-apple`, `shop-ui`) | NOT RUN | dispositivo e account di prova |
| Pacchetto Completo, Reazioni, Ruota Premium | codice completo | codice completo | PASS | NOT RUN | **BLOCKED**: prodotti da creare nelle Console |
| Fondi (4 tagli) | codice completo | codice completo | PASS, niente doppio accredito | NOT RUN | dispositivo |
| Ad-Free (4 piani) | codice completo | codice completo | PASS, ripristino e revoca | NOT RUN | dispositivo |
| Casse (3), Compra tutto | pronte, **vendita spenta** | pronte, vendita spenta | PASS (`chests` 268, `chests-ui` 52, `mega-bundle` 77, `sale-locks` 42) | NOT RUN | decisione e prodotti del titolare |
| Pass Premium | nessun ID di acquisto | nessun ID | PASS solo con acquisto di prova | NOT RUN | **BLOCKED**: tipo e ID da decidere |

Probabilità prima del pagamento: **PASS** (`check-odds-gate` 97: premendo «Acquista» il pannello si apre una volta, chiusura, errore o rete assente non aprono lo store). Verificatore Google (`check-billing-verifier` 42): PASS in locale, **non distribuito**.

## E. Grafica e gameplay

- Bandiera: PASS in Chrome e nei casi di riserva (senza WebGL, shader rotti, risorsa mancante, movimento ridotto). Dispositivi fisici: NOT RUN.
- Pass: PASS (`pass` 72, `pass-once` 29, `pass-ui` 47, `pass-bar` 43, `season-one` 79). Date: 28/12 23:59 → 27/01 23:59.
- Hero, barra Multiplayer, telefono: PASS. `check-widths`: 808 pagine e schede da 320 a 1440 px; `check-responsive`: 996 schermate.
- Account e salvataggi: PASS in locale (`account-recovery`, `account-deletion`, `saves`, `rewards-sync`).
- Modalità di gioco, XP, ricompense, deposito: PASS in locale.
- Lingue: PASS (`i18n-languages`, `i18n-audit`, `i18n-offline`, `account-i18n`, `evolution-i18n`). FR, ES e RU: non rilette da madrelingua.
- Pubblicità: PASS solo con plugin finto (`appodeal`, `ads-states`, `ads-mrec`). Annunci e consenso reali: NOT RUN.

Schermate: `docs/qa/screenshots/rev8/`.

## F. Prontezza alla pubblicazione

**Il codice è verificato in locale; il progetto non è dichiarabile pronto alla pubblicazione** finché restano le prove che questo ambiente non può fare.

- **Bloccanti**: acquisto, ripristino e rimborso reali su Android e iPhone; prodotti mancanti nelle Console; verificatore Google distribuito e sue chiavi (nomi presenti in `wrangler.jsonc` per `GOOGLE_PLAY_PACKAGE`, `PLAY_VERIFIER_URL`, `RTDN_AUDIENCE`, `RTDN_SERVICE_ACCOUNT`; i Secret non sono stati letti); annunci e consenso reali; prove su dispositivi; AAB e IPA nuovi; decisioni su testi legali e classificazione d'età.
- **Decisioni del titolare**: ID del Pass Premium; se e quando aprire la vendita delle casse.
- **Non bloccanti**: notifiche push e multiplayer con molte persone, da collaudare.

Vedi anche [prove finali](test-finali-pubblicazione.md) e [collaudo del titolare](collaudo-titolare.md).
