# Politicando 2026 — consegna REV6 (26/12/2026)

**Verdetto: PRONTO CON RISERVE.** Il gioco è verificato e su TEST. Per pubblicarlo mancano decisioni, dati e prove che solo il titolare può dare: vedi [checklist-pubblicazione-rev6.md](checklist-pubblicazione-rev6.md).

## 1. Stato iniziale del repository

| Voce | Valore |
|---|---|
| Ramo | `feature/inmobi-integrazione`, HEAD `7f07fff6`, uguale al remoto |
| `main` | `7cfc6f67`, non toccato |
| PR | n. 8, aperta, non unita |
| TEST | Worker `politicando-test`, versione `fbca4319` |
| Production | versione del 7/12/2026, non toccata |
| Modifiche locali del titolare | progetto Xcode, `package.json`, `package-lock.json`, `wrangler.jsonc`, screenshot: lasciate come erano e fuori dai commit |

## 2. Cronologia da AAB 1.0.18

[cronologia-da-aab-1.0.18.md](cronologia-da-aab-1.0.18.md), generata da git con `node scripts/cronologia.mjs`. In breve: l'AAB 1.0.18 (codice 20) contiene il sito del commit `dec46506`. Da allora ci sono 23 migrazioni nuove (0013–0035), tutte già su TEST e non su Production.

## 3. Problemi scoperti autonomamente

| Area | Problema | Correzione |
|---|---|---|
| Politici, telefono | le righe dell'elenco si sovrapponevano | altezza delle righe corretta |
| Termini | «l'account è facoltativo» e «testo libero solo tra amici»: falsi | testi corretti in italiano e inglese |
| Privacy | mancavano profilo, presenza, club, Pass, Ruota e tempi di conservazione delle partite; diceva che dopo l'eliminazione non resta nulla | aggiunti; ora dice che restano, senza nome, risultati e posti in classifica |
| Statistiche Multiplayer | un pareggio valeva come sconfitta del primo posto; i totali si fermavano a 200 partite | pareggio a metà punti, totali veri |
| Classifiche | si fermavano a 50, 100 o 500 righe | nessun limite, 50 righe per volta |
| Partite Live | il confronto TV poteva non avere tempo con settimane più corte | l'orologio si allunga una volta, per tutti |
| Ricerca Live | due persone con tempi diversi potevano essere abbinate | il tempo fa parte dell'abbinamento |
| Veste natalizia | dava uno sfondo a riquadri senza margini | corretta |
| Social | nomi di stile in conflitto rompevano intestazioni e numeri | separati |
| Schermata iniziale | restava velata mentre il gioco si caricava | corretta |
| Pubblicità | commenti e documenti dicevano InMobi o «iOS senza pubblicità» | il fornitore attivo è Appodeal su Android e iOS; documenti segnati come storici |
| App Android | lampo bianco e fondo grigio chiaro prima della scena d'apertura | fondo scuro già nella schermata di sistema e sotto la pagina |
| Sondaggi, telefono | la riga evidenziata del tuo partito era tagliata ai lati nell'elenco ripiegato | l'elenco le lascia spazio |
| Home, telefono, senza veste natalizia | «Dettagli della settimana» aveva di nuovo uno sfondo senza margini | tolto |
| Inglese | una frase sui pareggi dei collegi restava per metà in italiano | completata |
| Traduzioni | sette frasi nuove incomplete in inglese, il russo dava del «lei» | corrette |
| Traduzioni | due testi nuovi delle casse senza inglese | aggiunti in inglese, francese, spagnolo, russo |

## 4. Problemi segnalati dal titolare

Sondaggi illeggibili o compressi, schermata iniziale, probabilità delle casse, valore dei premi, lampeggio all'apertura, Pass troppo lento, club piccoli penalizzati, progressi 2.0 mancanti, classifiche incomplete, partite Live troppo lunghe, card di Politigram e Facepolis con testi ai bordi.

## 5. Problemi confermati

Tutti quelli del punto 4. Misure prima della correzione:

- Pass: con 30 giorni e senza video un giocatore regolare arrivava in media al livello 25,4.
- Club di due persone: seconda e terza tappa impossibili (al massimo 6 partite, ne servivano 8 e 15).
- Le partite tra due partiti non facevano avanzare l'obiettivo del club.
- Cassa a collezione completa: rendeva meno di prima di completarla.

## 6. Problemi non riproducibili

Nessuno fra quelli segnalati. I prezzi degli store e lo stato dei prodotti non sono verificabili da qui: servono Play Console e App Store Connect.

## 7. Modifiche effettuate

| Sezione | Che cosa è cambiato |
|---|---|
| Sondaggi | grafici leggibili dai 320 ai 1440 px, etichette mai sovrapposte |
| Schermata iniziale | sala in 3D dietro al logo e quattro luci che si accendono; l'avvio non aspetta mai |
| Casse | contenuti senza percentuali, un oggetto che manca sempre garantito, più valore a collezione completa, apertura senza lampeggi |
| Pass | tre missioni al giorno, settimana a 45 XP, al massimo tre video |
| Club | tappe secondo la grandezza del club |
| Multiplayer | progressi individuali e di club anche dalle partite tra due partiti |
| Classifiche | complete, con la propria riga sempre visibile |
| Live | circa 15–20 minuti nelle partite da 8 e 12 settimane |
| Politigram, Facepolis, social del Multiplayer | card, margini, numeri e pulsanti rifatti |
| Legale e pubblicità | testi e documenti allineati al codice |

## 8. File modificati

| Parte | File |
|---|---|
| Regole e dati | `src/data/chests.js`, `pass-season.js`, `club-rules.js`, `match-rules.js`, `billing-catalog.js`, `assets.js`, `duel/duel-rules.js`, `duel/duel-engine.js` |
| Schermate | `src/ui/chest-scene.js`, `prize-view.js`, `shop-chests.js`, `shop-mega.js`, `wheel-odds.js`, `hub-pass.js`, `mp-board.js` (nuovo), `mp-career.js`, `mp-career-view.js`, `mp-clubs.js`, `mp-social.js`, `multiplayer-page.js`, `multiplayer-v2.js`, `social-page.js`, `src/boot-guard.js` |
| Stile | `polls.css`, `chest.css`, `hub.css`, `multiplayer.css`, `home.css`, `simulation.css` e altri nove |
| Server | `worker-chests.js`, `worker-chest-odds.js` (nuovo), `worker-mp-career.js`, `worker-mp-club-goal.js`, `worker-pass.js`, `worker-rewards.js`, `worker-bundle.js`, `worker-mp-social.js`, `worker-qa.js` |
| App | `android/app/src/main/res/values/styles.xml`, `capacitor.config.json` |
| Pagine legali | `privacy`, `privacy-en`, `termini`, `terms-en` |

I file toccati nei commit sono circa 880, ma la maggior parte cambia solo il numero di versione dei file del gioco o è la loro copia in `www/`.

## 9. Asset Blender nuovi

`art/blender/apertura.py`, `apertura-file.py`, `apertura.blend` e cinque immagini in `src/art/` (198 KB in tutto). Nessun `.blend` esistente è stato sovrascritto; nessuno finisce nell'app. Catalogo: [catalogo-asset.md](../catalogo-asset.md).

## 10. Bilanciamento

| Voce | Prima | Adesso |
|---|---|---|
| Missioni del giorno pagate | 2 | 3 |
| Missione della settimana | 35 XP | 45 XP |
| Video per XP | 2 al giorno | 3 al giorno (15 XP l'uno, invariati) |
| Carriera Live da 8 / 12 / 20 settimane | 240 / 180 / 150 s | 150 / 105 / 75 s |
| Tappe del club | 3 / 8 / 15 per tutti | da 2 / 4 / 5 a 8 / 18 / 32 |

Nessun prezzo è stato toccato.

## 11. Casse, Pass, XP e ricompense

- Casse: [casse-valore-premi.md](casse-valore-premi.md) e [casse-negozio.md](casse-negozio.md).
- Pass, livello medio in 30 giorni senza video / con tre video (`scripts/sim-pass.mjs`; le abitudini dei giocatori sono ipotesi):

| Giocatore | Prima | Adesso |
|---|---|---|
| Occasionale | — | 17,5 / 20,8 |
| Regolare | 25,4 | 29,1 / 30 |
| Attivo | — | 30 al giorno 24 |
| Molto attivo | — | 30 al giorno 17 / 15 |
| Arrivato tardi | — | 22,6 / 26,4 |

## 12. Club e Multiplayer

[club-multiplayer.md](../club-multiplayer.md) e [multiplayer-master-upgrade.md](../multiplayer-master-upgrade.md). Le partite già aperte tengono le regole con cui sono nate. Una partita Live da 20 settimane dura in media 25,7 minuti: sopra l'obiettivo, perché con meno tempo le settimane si chiuderebbero prima delle scelte.

## 13. Classifiche

La posizione è calcolata dal database su tutti i giocatori, con lo stesso ordine dei premi di fine stagione. Provate con 640 giocatori. Chi non è in classifica legge perché.

## 14. Grafica

Nuovi controlli che misurano ogni riquadro nel browser: distanza dei testi dai bordi, sovrapposizioni, parole spezzate, elementi fuori schermo.

| Controllo | Misurato |
|---|---|
| Riquadri della carriera | 25 pagine a 320, 360, 390, 430, 768, 1024 e 1440 px, con la veste di Natale e senza |
| Grafici dei sondaggi | 231 viste a sette larghezze, 734 grafici |
| Social | 77 viste a sette larghezze |
| Tutte le pagine del gioco | 996 schermate, dal telefono da 320 px al computer da 1920 px |
| Larghezze di pagina | 800 pagine e schede, otto larghezze |

Screenshot: `docs/qa/screenshots/rev6/` (apertura, casse, classifiche, social, sondaggi).

## 15. Legale e documenti

Corrette `privacy`, `termini` e le versioni inglesi. `npm run check:legal -- --release` **fallisce, come deve**: nove informazioni obbligatorie mancano ancora (punto 20). Il controllo tecnico non è un parere legale.

## 16. Migrazioni

Nessuna migrazione nuova: l'ultima resta la 0035. Production ha bisogno delle migrazioni 0013–0035 quando si pubblicherà.

## 17. Test superati

Tutto è automatico, su questo Mac. Il browser delle prove è Chrome.

| Insieme | Esito finale |
|---|---|
| Regole, dati, server e database (401 prove) | 399 superate, 1 superata su un orizzonte ridotto, 1 non eseguita |
| Browser (225 prove) | 225 superate |
| Prove nuove di REV6 (grafici, riquadri, social, casse, classifica, apertura, cache, tocchi ripetuti, ogni comando del Multiplayer) | tutte superate |

- Orizzonte ridotto: `check-long-run` è passata con carriere da 5 e 10 anni. Quella completa da 30 anni non è stata rifatta in REV6.
- Non eseguita: `check-published-site`, che controlla il sito pubblico.
- Le prove lunghe (calendario su 14 anni, coerenza fra sondaggi e voto, inglese pagina per pagina) sono state ripetute senza limite stretto o divise in parti.
- Coperti anche i regimi alternativi: monarchie, autoritari, dittatura e crisi di regime (`audit-modes`).
- Gli ultimi ritocchi (stile, un testo inglese, sfondo dell'app) sono arrivati dopo le due serie complete: dopo di essi sono state ripetute le prove interessate, non tutte le 626.

## 18. Test falliti

Nessuna prova resta fallita, salvo quelle che devono fallire. Nel primo giro ne sono cadute 15:

| Prove | Causa | Esito |
|---|---|---|
| `check-responsive`, `check-assets`, `check-account-i18n`, `check-i18n-coverage`, `check-i18n-offline`, `audit-i18n-ui` | difetti veri: elenco tagliato, registro delle immagini, testi | corretti, prove ripetute e superate |
| `check-publication` | copia delle pagine legali non rigenerata | rigenerata, superata |
| `check-mega-ui` | la prova cercava le percentuali delle casse, tolte per tua decisione | prova aggiornata alla nuova regola, superata |
| `check-calendar-years`, `check-poll-election-consistency`, `check-long-run`, `check-i18n-audit` | tempo scaduto | ripetute e superate (`check-long-run` fino a 10 anni) |
| `check-app-identity`, `check-appodeal` | mancavano file generati nella copia di lavoro | superate nella cartella principale |
| `check-published-site` | chiede un indirizzo pubblico | non eseguita |

Falliscono ancora, giustamente: `check:legal -- --release` (punto 15) e il controllo Cloudflare della PR n. 8 (punto 20). `check-inmobi-native` segnala la firma locale nel tuo progetto Xcode, che non è nel repository.

## 19. Test non eseguiti

| Prova | Perché |
|---|---|
| Acquisti e rimborsi veri | denaro reale e prodotti negli store |
| Annunci veri | telefono e pannello Appodeal |
| Due persone sul sito TEST | la password del sito e due account veri |
| Telefoni e reti vere, Android e iPhone | nessun dispositivo collegato |
| Notifiche push vere | credenziali Firebase e Apple |
| Premi dei club a fine stagione | la Stagione 1 finisce il 27/01/2027 |
| E-mail di recupero vera | invia messaggi a un indirizzo reale |

## 20. Problemi ancora aperti

1. **Nove requisiti legali**: `indirizzo-titolare`, `cloudflare-dpa`, `minori`, `diritti-asset`, `email-fornitore`, `trader-dsa`, `eta-pubblico-store`, `rappresentanza-capacita`, `admob-futuro` (consenso e «Sicurezza dei dati» per Appodeal).
2. **Probabilità delle casse**: non mostrate per decisione del titolare. Google Play e Apple le chiedono prima di vendere premi casuali. Il codice tiene bloccata la vendita di casse e «Compra tutto». Vincerle giocando non è toccato.
3. **Pass Premium**: non è un prodotto degli store e non ha un ID approvato. Contiene una Cassa Argento, quindi vale anche il punto 2.
4. **Messaggi dei club**: non hanno una scadenza; quelli tra amici sì (180 giorni).
5. **Interruttori di Production**: Multiplayer, Pass, Ruota e cassa settimanale non sono accesi nella configurazione di Production, e quattro variabili per gli acquisti sono solo nella copia locale di `wrangler.jsonc`.
6. **Francese, spagnolo e russo**: coprono circa il 13 % dei testi.
7. **PR n. 8**: il controllo «Workers Builds» fallisce per la configurazione nel pannello Cloudflare.

## 21. Rischi residui

- Tempi delle partite Live e ritmo del Pass vengono da simulazioni: vanno rivisti con i dati dei primi giocatori.
- Production è ferma al 7/12: il prossimo passaggio porta 23 migrazioni insieme. Serve una copia del database prima.
- L'assenza assoluta di errori non si può garantire.

## 22. Compilazione Android e iOS

| Sistema | Esito |
|---|---|
| Android, pacchetto di rilascio | compilato con una **chiave usa e getta**: 26,2 MB, codice 20 / 1.0.18, nessun file Blender, nessuna tabella delle estrazioni, nessun indirizzo di TEST. Non è caricabile sugli store |
| Android, emulatore | installato e avviato; avvio ripreso in video, nessun lampo; arriva al modulo di consenso degli annunci |
| iOS, simulatore | compilato e avviato su iPhone 17 simulato: arriva alla schermata di benvenuto |

**Non è una prova su un telefono vero.** Emulatore e simulatore usavano una versione collegata a TEST. Il numero di versione non è stato cambiato.

## 23. Preparazione alla pubblicazione

| Voce | Valore |
|---|---|
| Commit pubblicato | `3e88cfeb` su `feature/inmobi-integrazione` |
| Copia del database TEST | `politicando-accounts-test-20261226-rev6.sql`, 63 MB, riletta e integra (fuori dal repository) |
| Versione su TEST | `a190f2ef-557c-4f0e-b662-c52f08449691` |
| Sito | https://politicando-test.bianchimatteo657.workers.dev, chiuso da password (risponde 401 senza) |
| Production | sempre `393bff42` del 7/12/2026 |
| `main` | sempre `7cfc6f67` |

Il gioco pubblicato non è stato aperto dietro la password: la password è tua.

Tornare indietro: ripubblicare su TEST la versione `fbca4319-93fa-4a94-85a0-0788d864f588`. Il database non cambia struttura.
