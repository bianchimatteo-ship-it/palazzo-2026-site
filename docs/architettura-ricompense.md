# Ricompense, annunci premiati e operazioni sul partito: note di architettura

Testo spostato dalle intestazioni dei moduli (24/11/2026) per restare nel budget di caricamento iniziale (`check-load`: 167 moduli, 1.264 KiB compressi): i moduli conservano un rimando a questo file. Nessuna regola è cambiata.

## `src/ui/rewards-service.js`

```text
Wires the rewards to the page: the play clock (visibility, foreground, one tab at a time, the career that is open), the journal of the device, the time of an account (kept by the Worker, merged across devices),
the daily reward and the one-off community reward (the Worker decides for an account, the device for a guest), the notices the player is shown and the rewarded videos. The rules are in core/rewards-engine.js and the store;
this file only decides WHEN time is counted, what is sent to the Worker and who may claim what.
```

## `src/data/repositories/appodeal-adapter.js`

```text
The adapter of the Appodeal bridge (the Capacitor plugin `AppodealAds`, plugins/appodeal-ads: Kotlin, Android only). It is the advertising provider of the ANDROID app (iOS keeps inmobi-adapter.js). It knows nothing about
polls, saves or accounts: it asks for the consent (Appodeal's consent manager, GDPR) BEFORE anything else, initialises the SDK only with the Android app key of data/ads-config.js (Appodeal's automatic connection of the
networks is kept: no network id is ever given), and offers a banner, an interstitial and the rewarded video of data/repositories/ads-rewarded.js ({ kind: 'appodeal', isReady(), show() }). Placement: `default`.
The reward is counted ONLY when the native side reports the SDK's own completion (`onRewardedVideoFinished`, turned into `rewarded: true` by the plugin); a video closed early, a failed show, a missing plugin or any
error gives nothing, and one completion id is made natively for each video (so it can never be credited twice).
No data of the player (position, birth date, gender, career, simulated political choices) is ever passed to the SDK: the only things sent to the plugin are the app key, the format and the test flag.
```

## `src/core/rewards-engine.js`

```text
Rewards of the game for time played and for rewarded videos (the rules are in data/simulation/reward-rules.js). Pure functions on the game state: the store gives them the game and the journal of the device
and keeps what they return. Nothing here has rules of its own about politics: the funds go through book() of the finance engine (the personal funds of the career, never the treasury of the party), the political
capital and the preparation are the resources the game already has (game.resources.politicalCapital, game.prep) with the limits it already has.
```
## `src/core/party-ops-engine.js`

```text
Founding, splitting, merging and renaming the player's party, in the career state (game.party): what an area takes
with it when it leaves — sections, committees, members, volunteers, money — what a merger adds, what a new name costs.
The functions work on a copy of the game owned by the caller and return a description of what the store still has to
apply to the political world, the Parliament and the records of the user's party. Simulated: no real party changes.
```

## Premi social: verifica delle regole di Meta (22/12/2026)

Fonte: Centro sulla trasparenza di Meta, Standard della community, sezione «Spam» (https://transparency.meta.com/policies/community-standards/spam/), letta il 22/12/2026. Tra i comportamenti vietati c'è lo scambio di contenuti o beni in cambio di interazioni
come Mi piace, follower e clic, compreso l'offrire qualcosa di valore a chi interagisce. Un premio in fondi di gioco (che si possono anche comprare) in cambio di un follow ricade in questo caso.

* `COMMUNITY_REWARD.instagram.enabled` è ora `false` su tutte le piattaforme, come era già su iOS e come TikTok: la carta tiene il collegamento al profilo, senza premio.
* Chi l'ha già riscosso conserva tutto; una riscossione già avviata si completa ancora. Il Worker accetta ancora la richiesta delle versioni dell'app già pubblicate.
* Per riaccenderlo servono un'autorizzazione scritta della piattaforma e la decisione del titolare.

## Deposito premi, traguardi e Pass (dicembre 2026)

* **Deposito** (`worker-rewards.js`, `src/data/rewards-center.js`, `src/data/repositories/account-sync.js`): i premi generici stanno sull'account finché il giocatore sceglie la carriera che li riceve. Ogni accredito ha una ricevuta unica: due dispositivi o un nuovo tentativo non accreditano due volte. Un premio non applicabile resta in deposito.
* **Fondi acquistati**: riservati alla carriera scelta all'acquisto o, se non c'era, alla prima che li riceve; mai divisi fra carriere.
* **Traguardi**: riconosciuti anche retroattivamente dai fatti della carriera; ogni traguardo si paga una volta per account.
* **Politicando Pass** (`worker-pass.js`, `src/data/pass-season.js`): 31 giorni, dal 26/12/2026 alle 23:59 al 26/01/2027 alle 23:59 (ora di Roma, `src/data/season-clock.js`); 30 livelli, il primo da 60 XP e ognuno 3 XP più del precedente (3.105 XP in tutto), percorso gratuito (15 premi) e Premium (30), un buono da 1.000 € ogni 250 XP dopo il livello 30 (i 500 € del primo progetto, raddoppiati con tutti i Fondi personali del Pass il 24/12/2026). Un livello può dare più premi: la pagina li dice tutti (`partsOf` in `src/ui/hub-pass.js`). XP, missioni, diritti e riscossioni sono decisi dal Worker; il dispositivo non può scriverli.
* **Profilo pubblico** (`worker-profile.js`): il nome pubblico è separato dal nome di accesso, che gli altri giocatori non vedono mai.
* **Cosmetici** (`src/data/cosmetics.js`): 57 capi e accessori storici a pagamento più 40 oggetti di stagione. La matrice si stampa con `node scripts/check-pass-assets.mjs --matrix`.
* **Casse** (`src/data/chests.js`, `worker-chests.js`): Argento, Tricolore e Presidenziale. La stessa tabella dice alla pagina che cosa è certo e che cosa può uscire; il Worker estrae con i pesi di `worker-chest-odds.js`, che il gioco non ha, e scrive il risultato prima dell’animazione. Un oggetto posseduto non esce più; a collezione completa arriva una risorsa dichiarata. Una ripetizione della richiesta restituisce lo stesso contenuto. Valori e ragioni in `docs/qa/casse-negozio.md`.
