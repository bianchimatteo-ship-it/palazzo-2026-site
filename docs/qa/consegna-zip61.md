# Consegna ZIP61 — Audit, correzione e completamento (25/12/2026)

| | |
|---|---|
| Ramo | `feature/inmobi-integrazione`, PR n. 8 aperta e **non unita** |
| Commit iniziale | `74533906` (ZIP60) |
| Commit pubblicato su TEST | `36110cc1` |
| Versione del gioco | `20261225-8` |
| TEST | https://politicando-test.bianchimatteo657.workers.dev (con password), versione `207d1362-f35e-4d10-9b52-ac91886068ac` |
| Database di TEST | `politicando-accounts-test`, `cab5333f-c324-4818-98b1-a77dfed32306`, migrazioni fino alla 0033 |
| Production | **non modificata**: versione `393bff42-ef48-46f4-9b7d-da75aa9cae0a` del 07/12/2026, prima e dopo |

**Stati**: **A** fatto e verificato con Chrome e servizio locale; **B** fatto, non provato su telefoni o fra persone vere; **C** predisposto, dipende da qualcosa di esterno; **BLOCCATO** non eseguibile da qui.

I difetti del server, uno per uno con file, funzione, causa, correzione e prova, sono in `docs/audit-cumulativo.md`.

## 1. Che cosa è cambiato

| Parte | Risultato | Stato |
|---|---|---|
| Server | I nove punti del §7 erano tutti veri e sono corretti. Una settimana, un avvio e una fine di partita si scrivono in un colpo solo e si possono ripetere; i lavori periodici dicono quando finiscono e che errore hanno dato | A |
| Multiplayer | Due sole modalità; solo «Classica realistica»; partenza uguale per tutti; 7 giorni reali per settimana e 60 in tutto; sala con le ricerche vere | A; B fra due persone |
| Ruota | Gira davvero e si ferma sul premio del server; nessuna percentuale sulla pagina; probabilità prima del pagamento; premi Premium più alti del 10 % circa in fondi e tesoreria | A |
| Casse | Apertura in sette momenti, disegnata con Blender e guidata dal codice; pulsante verde come nella Home | A |
| Pass | Oro per Premium, argento per il gratuito; probabilità della cassa a sorpresa accanto all'offerta. Date, 30 livelli e premi invariati | A |
| «Compra tutto» | Pagina propria, undici contenuti, prezzo solo dallo store. Proposta 34,99 € in `docs/negozio-catalogo-prezzi.md`. Vendita spenta | A; C per la vendita |
| Società e istituzioni | Scene con persone e nomi, scelte con costi, rischi, pausa ed esito | A |
| Rivoluzione | Otto tappe, decisione finale, reazioni e strade diverse; mai una scena senza scelta | A |
| Social | Politigram (testi, verde) e Facepolis (clip, rosso): logo, flusso e contenuti propri. Follower e consenso restano separati | A |
| Organizzazione, Segreteria | Sezioni che si aprono, anche al computer: Segreteria da 6.657 a 2.629 px da chiusa, Organizzazione da 6.130 a 2.795 | A |
| Carta del territorio | Quattro menu; al computer la pagina di una regione passa da 1.480 a 993 px | A |
| Modalità alternative | 24 combinazioni percorse; 2.280 carriere simulate per 260 settimane, nessuna bloccata; tolto il Quirinale dove c'è un sovrano (`docs/audit-modalita-alternative.md`) | A |
| Icone | Fondi, capitale, preparazione e tesoreria hanno lo stesso oggetto in ogni pagina | A |
| Home | Invariata, salvo la scheda «Ruota e ricompense» | A |

## 2. Immagini Blender

61 immagini, 1.140 KB in tutto; ognuna si scarica solo quando serve. 36 sorgenti `.blend` e gli script sono in `art/blender/`; elenco completo con misure, pesi e comandi in `docs/catalogo-asset.md`.

| Gruppo | Che cosa |
|---|---|
| Risorse | quattro icone piccole e quattro grandi |
| Ruota | due cornici e il gettone |
| Casse | tre casse chiuse, aperte e in sette momenti |
| Modalità | Monarchia assoluta, Crisi di regime |
| Profilo | sfondi, stanze, ingressi, vittorie |
| Reazioni | otto |
| Scene | aula di commissione, piazza, salone, trattativa |
| Partito | nove rilievi per il logo, il palco della fondazione |
| Social | due marchi |

Il gioco non usa Blender mentre gira. Se un'immagine non arriva, torna il disegno. I sorgenti non vengono pubblicati sul sito.

## 3. Prove

Prove mirate, come richiesto: **non** è stata ripetuta la regressione completa di 599 suite.

| Giro | Suite | Passate al primo colpo | Tempo |
|---|---:|---:|---|
| Motore e server | 120 | 116 | 13 minuti, quattro alla volta |
| Interfaccia in Chrome | 75 | 67 | 20 minuti, quattro alla volta |

Le dodici non passate, tutte risolte e ripetute da sole:

| Suite | Motivo | Ora |
|---|---|---|
| `check-mp-equal-start` | **difetto vero**: circa una partenza Live su dieci rifiutata | corretto: 79 controlli; a parte, 128 partenze di fila senza rifiuti |
| `check-boot-splash` | elenco dei moduli da rifare con la nuova versione; codice dell'avvio 11 KB oltre il limite | elenco rifatto; limite da 5,95 a 6,00 MB (compresso 1,48 su 1,50) |
| `check-multiplayer-v2-contracts`, `check-mp-page-parity`, `check-multiplayer-friends-ui` | descrivevano le modalità di prima | aspettativa aggiornata, passano |
| `check-rewards-page`, `check-finance-order` | la prima vietava ogni immagine, la seconda leggeva un registro ancora vuoto | aggiornate, passano |
| `check-mp-lobby-ui`, `check-page-entry` | la prova non chiudeva davvero la scheda; contava i ridisegni come nuovi ingressi | prova corretta, passano |
| `check-mp-social-ui`, `check-country-motion-ui`, `check-button-contrast` | computer carico | passano da sole |

**Ripetute sul codice finale** (`20261225-8`): 18 suite trasversali (account, Home, schermata iniziale, casse, ruota, pacchetto, Pass, social, scene, gestione, sala, Multiplayer, modalità, lingue, limiti di tempo) e l'audit dell'inglese su circa 186.000 testi: tutte passate. Undici suite Multiplayer sono state ripetute sulla versione `-7`, identica nel motore.

**Larghezze**: 792 pagine e schede a 320, 360, 390, 430, 768, 1024, 1280 e 1440 px senza difetti; 80 pagine di premi a 320, 360, 390, 430. Francese, spagnolo e russo sulle pagine cambiate: nessun difetto a pagina ferma.

**Nessuna prova può più restare appesa**: avvio, risposta, pagina e durata hanno un limite; allo scadere la prova fallisce (`check-browser-limits`).

### Non eseguite

| Prova | Esito | Perché |
|---|---|---|
| `check-published-site` e pagine dietro la password | SKIPPED | la password del sito non è mia |
| Due account veri sul sito di TEST | **BLOCCATO** | stessa ragione. In locale: due browser separati, due account, sala, ingresso e avvio, 28 controlli passati |
| Due telefoni, due reti | BLOCCATO | servono i dispositivi (`docs/qa/collaudo-titolare.md`) |
| Acquisti, notifiche, annunci veri | BLOCCATO | servono prodotti negli store e chiavi |
| Regressione completa di 599 suite | non eseguita | esclusa dalla richiesta |

## 4. Pubblicazione su TEST

| Passo | Esito |
|---|---|
| Copia del database | `backup-politicando-test/politicando-accounts-test-20261225-prima-zip61.sql`: integra, 103 tabelle con gli stessi conteggi del database |
| Prova della migrazione 0033 sulla copia | due volte: la seconda non cambia nulla |
| Applicazione | 10 istruzioni, una migrazione registrata; ripetuta, nulla da fare |
| Conteggi dopo | tutte le tabelle uguali, tranne quelle previste: sei tabelle nuove, registro da 32 a 33, `mp_room_turns` da 2 a 4 |
| Accesso senza password | 401 su pagine, codice, immagini e servizi |
| Tornare indietro | `npx wrangler@4 rollback 9e593684-2cd6-4c3f-854c-9ba3a2cfc36d --name politicando-test`; le tabelle nuove possono restare |

**Lavori periodici osservati sul server** (UTC, 25/12/2026):

| Lavoro | Ultimo completamento | Esito |
|---|---|---|
| Ogni minuto, partite Live | 15:16:24 | 6 giri su 6 riusciti, da 3 a 11 ms di calcolo |
| Ogni quarto d'ora: Pass, ricerche, turni, club, duelli | 15:15:49 | tutti completati, zero errori, 31 ms di calcolo |

**Uso reale osservato**: alle 15:15 UTC una persona con la password ha aperto una partita contro il computer. È cominciata, i due posti hanno gli stessi valori di partenza, l'avvio ha richiesto 0,8 secondi di calcolo. Nessun errore del server nelle richieste osservate. Questo non sostituisce la prova fra due persone.

Due partite di prova aperte prima di ZIP60 conservano le scadenze di allora (1 e 8 gennaio 2027): le regole di una partita cominciata non cambiano.

## 5. Immagini prima e dopo

In `docs/qa/screenshots/zip61/`: `prima/`, `dopo/`, `multiplayer/`, `modalita/`, `casse/` (156 immagini).

## 6. Dipendenze esterne

1. **Store**: creare `politicando_mega_bundle` (34,99 € proposti), `politicando_wheel_day`, `politicando_complete_bundle`, `politicando_reactions_pack`, Pass Premium; poi ripubblicare il verificatore di Google.
2. **Questionari sull'età**: dichiarare gli acquisti con premi casuali.
3. **Vendita** di casse, modalità e «Compra tutto»: decisione del titolare e verifica legale. Restano spente.
4. **Prima di unire in `main`**: le quattro variabili di Google Play e il comando delle build dei rami su Cloudflare (`docs/qa/build-cloudflare.md`). Unire in `main` pubblica in Production.
5. **Production per il Multiplayer**: migrazioni fino alla 0033 e i due lavori periodici in più.
6. **TEST**: `ADMIN_SETUP_CODE` e i due account di prova.
7. Chiavi per notifiche e firme delle app; rilettura di francese, spagnolo e russo; punti legali (`docs/legale-lista-titolare.md`).

## 7. Rischi residui

| Rischio | Stato |
|---|---|
| Partite fra due persone, telefoni e reti diverse | B |
| Avvio di una partita Live a squadre: calcola la vigilia di ogni giocatore, circa un secondo o due ciascuno sul computer di prova; non misurato sul server | B |
| Stagioni dopo la prima da decidere; l'abbonamento dice «Ogni due mesi», la stagione dura 31 giorni | C |
| AAB e IPA firmati non generati | non richiesto qui |
