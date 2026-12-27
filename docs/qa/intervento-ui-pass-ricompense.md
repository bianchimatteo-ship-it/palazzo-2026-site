# Intervento mirato: interfaccia, avvio, Pass e ricompense (27/12/2026)

Base: REV7 (`3ef1a6bb`), branch `feature/inmobi-integrazione`. Nessun merge, `main` intatto, nessun deploy di Production, nessun AAB, nessun prezzo, ID o configurazione pubblicitaria cambiati.

## Che cosa è cambiato

| Punto | Prima | Dopo | File principali |
|---|---|---|---|
| Barra del Multiplayer | i pulsanti ereditavano un carattere diverso dal resto | stessi font, peso, altezza e raggio della navigazione del gioco; su telefono invariata | `src/multiplayer.css` |
| Bandiera all'avvio | saltata se restava in memoria una partita Multiplayer | a ogni vero avvio; senza tessuto/WebGL o con rete lenta una bandiera CSS; con movimento ridotto statica; non si ripete navigando nel gioco | `src/boot-guard.js`, `src/core/match-guest.js`, `src/styles.css` |
| Politicando Pass | dopo casse e abiti nel negozio; livelli stretti | subito dopo «In evidenza»; più spazio tra i livelli e nei riquadri | `src/ui/shop-view.js`, `src/hub.css`, `src/shop-pages.css` |
| Barra XP del Pass | un colore | base argento (gratuito) o oro (Premium), riempimento tricolore proporzionale, valori ARIA; le altre barre non cambiano | `src/ui/hub-pass.js`, `shop-pass.js`, `hub-profile.js`, `src/hub.css` |
| Riquadri e schede degli oggetti | testi e immagini vicini ai bordi | più margine interno, pulsanti a tutta larghezza su telefono | `src/hub.css` |
| Premio del giorno | riscattato da solo ai 5 minuti | «pronto»: finestra una sola volta, «Riscatta» (con la scelta nel giorno «Scegli tu»), «Più tardi»; resta disponibile 7 giorni; poi «Raddoppia con un video» in conferma, pagina Ricompense e Deposito | `src/ui/rewards-service.js`, `daily-prize.js` (nuovo), `rewards-page.js`, `hub-deposit.js`, `hub-controller.js`, `app.js`, `worker.js`, `worker-rewards.js` |
| Probabilità delle casse | il preventivo non era legato a un singolo pagamento | il numero del preventivo confermato accompagna l'acquisto; il server lo accetta solo se è dell'account e del prodotto e non già usato; un solo intento aperto per prodotto | `worker-chest-quotes.js`, `worker-billing.js`, `billing-service.js`, `wheel-odds.js` |
| Loghi (Club e partito) | controllati ma salvati come arrivavano | solo PNG, decodificato e riscritto dal server (via metadati); rifiutati SVG, APNG, file troncati o con dati in coda | `worker-image.js` (nuovo), `worker-mp-club-life.js`, `worker-mp-logos.js`, `src/ui/mp-logo.js` |

## Compatibilità e limiti

- Migrazioni: **nessuna nuova**. Salvataggi, premi già presi e buoni nel deposito restano validi.
- **Versioni installate precedenti**: inviano loghi WebP, che il server ora rifiuta con un messaggio che invita ad aggiornare. I loghi già salvati restano visibili. (Il Worker non può decodificare WebP o JPEG senza librerie o servizi esterni.)
- **Ospiti**: riscattano a mano, ma **non possono raddoppiare**: senza account il server non può verificare il raddoppio, e non viene simulato sul dispositivo.
- Il raddoppio esiste dove esistono i video premiati (app Android e iOS), non sul web.
- Casse: se tra conferma e pagamento l'account riceve altrove uno degli oggetti del preventivo, l'estrazione usa lo stato del momento e la riga lo registra (`aligned = 0`), come dice il pannello. Un'app senza il numero dell'intento (vecchia o ripristino) usa l'ultimo preventivo confermato entro 30 giorni.
- «Scegli tu»: il testo bianco su fondo bianco **non è stato riprodotto** in browser; l'unico riquadro chiaro in quel punto era l'etichetta «Premio del giorno, gratis», ora scura con testo chiaro.

## Configurazione di Production

In `wrangler.jsonc` sono ora versionate quattro variabili non segrete: `GOOGLE_PLAY_PACKAGE`, `PLAY_VERIFIER_URL`, `RTDN_AUDIENCE`, `RTDN_SERVICE_ACCOUNT` (solo l'indirizzo del service account). Da configurare a mano su Cloudflare come Secret, mai nel repository: `GOOGLE_PLAY_SERVICE_ACCOUNT`, `PLAY_VERIFIER_SECRET` e gli altri Secret già elencati in `docs/acquisti-in-app.md`.

## Test eseguiti (`node scripts/<nome>.mjs`, locali, nessun servizio reale)

check-rewards, check-rewards-sync, check-rewards-page, check-rewards-mobile (84 pagine a 320–430 px), check-deposit (74), check-reward-ad-extra (92), check-welcome-reward, check-welcome-reward-ui, check-wheel, check-wheel-ui (46), check-thanks-ui, check-chests (268), check-chests-ui (52), check-casse-ui (41), check-chest-opening (104), check-mega-bundle (77), check-billing-worker (55), check-billing-client (67), check-billing-apple (39), check-club-life (90), check-club-membership (82), check-club-season (72), check-mp-clubs (32), check-clubs-ui (110), check-mp-party-parity (37), check-mp-pages-ui (219), check-mp-more-menu (60), check-mp-page-parity, check-shop-ui (248), check-hub-ui (54), check-pass, check-pass-ui (47), check-pass-once, check-pass-promo (19), check-pass-assets, check-opening-scene, check-boot, check-boot-splash (65), check-boot-failure, check-campaign-opening, check-mobile-start, check-page-arrival (44), check-lazy-views, check-android, check-security, check-publication, check-test-access, check-i18n, check-i18n-coverage, check-i18n-languages, check-i18n-pages, check-i18n-release, check-i18n-audit.

Esito finale: tutti superati, nessuno saltato. Difetti trovati dai test e corretti durante il lavoro: errore di sintassi nel pannello delle probabilità, budget di avvio superato di poco, traduzioni francesi e russe non in seconda persona singolare, etichetta «2 premi» troppo piccola a 320 px.

Controllo visivo: finestra del premio a 320 e 1280 px, barra XP a 0/25/33/50/75/99/100 %, barra del Multiplayer a 390 e 1280 px.

**Non verificato**: dispositivi fisici Android e iPhone, video premiati reali di Appodeal, acquisti reali, e le prove visive a tutte le larghezze richieste per ogni schermata.

## Blocchi di pubblicazione

Restano le prove su dispositivi fisici e con acquisti/annunci reali e la configurazione manuale dei Secret.
