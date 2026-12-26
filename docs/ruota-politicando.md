# Ruota di Politicando

Le tabelle stanno in un solo posto, `src/data/wheel.js` (`WHEEL_VERSION` 4, quattordici premi per ruota): il Worker estrae da lì, la pagina disegna gli spicchi, le prove le sommano e le verificano su molte estrazioni.

## Regole

- **Giro gratuito**: uno al giorno per account, da mezzanotte a mezzanotte (Europe/Rome, ora legale compresa). Non si accumula.
- **Giornata Premium** (`politicando_wheel_day`): quattro giri in più nello stesso giorno, cinque in tutto. Una sola giornata al giorno. I giri non usati scadono a mezzanotte.
- Un acquisto arrivato quando la giornata è già attiva diventa un **gettone**: si attiva in un altro giorno, non si perde. Lo stesso gettone è quello del pacchetto «Compra tutto».
- Il **raddoppio con video** vale una volta sola e solo per il premio del giro gratuito. I giri Premium non si raddoppiano mai (lo rifiuta il server).
- I premi sono buoni del Deposito premi, come quelli del giorno. Le partite Multiplayer non li leggono: nessun vantaggio competitivo.

## Giro gratuito

| Premio | Probabilità |
|---|---:|
| 300 € Fondi personali | 22,0 % |
| +2 Capitale politico | 19,0 % |
| 400 € Tesoreria del partito | 13,0 % |
| 500 € Fondi personali | 10,0 % |
| +2 Preparazione elettorale | 8,0 % |
| 750 € Fondi personali | 6,0 % |
| +4 Preparazione elettorale | 6,0 % |
| +4 Capitale politico | 6,0 % |
| 800 € Tesoreria del partito | 5,0 % |
| 2.000 € Fondi personali | 1,5 % |
| +8 Capitale politico | 1,0 % |
| 2.000 € Tesoreria del partito | 1,0 % |
| +8 Preparazione elettorale | 1,0 % |
| 5.000 € Fondi personali | 0,5 % |
| **Totale** | **100,0 %** |

In media per giro: 216 € fondi, 112 € tesoreria, 0,70 capitale, 0,48 preparazione.

## Giro Premium

| Premio | Probabilità |
|---|---:|
| 1.100 € Fondi personali | 17,0 % |
| +4 Capitale politico | 15,0 % |
| +4 Preparazione elettorale | 15,0 % |
| 1.650 € Tesoreria del partito | 11,5 % |
| 1.650 € Fondi personali | 9,0 % |
| 3.300 € Fondi personali | 7,0 % |
| +9 Preparazione elettorale | 6,0 % |
| +9 Capitale politico | 6,0 % |
| 2.750 € Tesoreria del partito | 5,0 % |
| 6.600 € Fondi personali | 2,5 % |
| 5.500 € Tesoreria del partito | 2,0 % |
| +12 Capitale politico | 1,6 % |
| +12 Preparazione elettorale | 1,6 % |
| 16.500 € Fondi personali | 0,8 % |
| **Totale** | **100,0 %** |

In media per giro: 863,5 € fondi, 437,25 € tesoreria, 1,33 capitale, 1,33 preparazione.

**Che cosa è cambiato con la versione 3 (ZIP61)**: le probabilità sono le stesse; crescono del 10 % circa gli importi in fondi e tesoreria (per esempio 1.000 → 1.100 €, 15.000 → 16.500 €) e i premi da +7 diventano +9. Gli identificativi dei premi non cambiano: i giri già registrati conservano il premio vinto allora. Il giro gratuito, il premio del giorno e il suo raddoppio con video sono identici a prima.

**Che cosa è cambiato con la versione 4 (REV5)**: nel giro gratuito «+2 Preparazione elettorale» usciva troppo spesso. Scende dal 17 % all'8 %; i nove punti liberati vanno ai premi comuni delle altre risorse, in proporzione semplice:

| Premio del giro gratuito | Prima | Ora |
|---|---:|---:|
| +2 Preparazione elettorale | 17 % | 8 % |
| 300 € Fondi | 20 % | 22 % |
| +2 Capitale politico | 17 % | 19 % |
| 500 € Fondi | 8 % | 10 % |
| 750 € Fondi | 5 % | 6 % |
| 400 € Tesoreria | 12 % | 13 % |
| 800 € Tesoreria | 4 % | 5 % |

Tutta la preparazione insieme passa dal 24 % al 15 %. I premi rari (dal +4 in su per i punti, da 2.000 € in su) restano identici, così come **l'intera tabella Premium**. Il server estrae prima, la ruota si ferma dopo sullo spicchio estratto: `check-wheel` lo verifica su grandi serie di estrazioni.

## Perché questi valori

- Il premio del giorno vale 500 € o +4 punti; un video 1.000 €, 1.200 € di tesoreria o +4. Il giro gratuito rende in media circa 330 € fra fondi e tesoreria e 1,2 punti: meno del premio del giorno.
- Quattro giri Premium valgono in media circa 5.200 € fra fondi e tesoreria e 10,7 punti (prima 4.730 € e 9,7 punti): meno del pacchetto di fondi più piccolo (6.000 €). La ruota non sostituisce il lavoro della carriera né i pacchetti.
- Il premio più alto (5.000 € e 16.500 €) resta sotto il pacchetto di fondi intermedio.

## Dove si leggono le probabilità

La pagina della ruota non mostra tabelle né percentuali. Google Play e App Store chiedono però che le probabilità di un premio casuale siano dette prima dell'acquisto e accanto a esso ([Google Play, pagamenti](https://support.google.com/googleplay/android-developer/answer/9858738); [App Store, 3.1.1](https://developer.apple.com/app-store/review/guidelines/)). Per questo:

- «Attiva la giornata Premium» apre prima un riepilogo (`src/ui/wheel-odds.js`): quattro giri, scadenza a mezzanotte, prezzo dello store, probabilità di ogni premio. Solo «Continua con lo store» avvia l'acquisto.
- «Compra tutto» contiene casse e una giornata di ruota: accanto al pulsante ci sono «Probabilità delle casse» e «Probabilità della Ruota».

Nei questionari sull'età delle due Console va dichiarata la presenza di acquisti con premi casuali.

## Giri extra di un aggiornamento (REV4)

Dopo un aggiornamento una finestra ringrazia e offre due giri extra. Valgono per il giorno in cui la finestra compare la prima volta a quell'account (ora di Roma), si riscattano una volta sola e quelli non usati scadono a mezzanotte. Usano gli stessi premi e le stesse probabilità del giro gratuito e si aggiungono al giro del giorno; il raddoppio con video non vale per loro. Chi non ha un account vede solo l'invito ad accedere.

- Regole: `CAMPAIGN` in `src/data/wheel.js`; server: `worker-wheel.js`; tabella `campaign_claims` (migrazione 0034); finestra: `src/ui/update-thanks.js`.
- La campagna non ha una data di fine: la vede anche chi si registra più avanti. Per chiuderla o farne un'altra si cambia `CAMPAIGN`.

## Chi decide

Il Worker (`worker-wheel.js`): numero casuale crittografico da 0 a 999, stessa tabella per tutti. Il giro e il buono si scrivono nello stesso gruppo di istruzioni D1. Ogni richiesta ha un numero: ripeterla restituisce lo stesso premio. Dalla migrazione 0033 anche l'attivazione di un gettone ricorda la sua richiesta (`wheel_activations`: ripeterla non consuma un secondo gettone) e l'acquisto ricorda il giorno (`wheel_purchase_days`: una giornata Premium comprata al giorno per account). La pagina riceve l'esito e poi muove la ruota fino a quello spicchio.

## Accensione

| Variabile | TEST | Production |
|---|---|---|
| `WHEEL_ENABLED` | 1 | assente: la ruota non compare |
| `WHEEL_TEST_PURCHASES` | 1: prova senza pagare | assente; e comunque ignorata fuori dal sito di TEST |

Non serve nessun lavoro programmato (cron): il giorno si calcola a ogni richiesta. Prezzo e vendita dipendono solo dallo store: finché `politicando_wheel_day` non esiste nelle Console, il pulsante resta «Non disponibile».

## Grafica

La pagina mostra la ruota che gira davvero: parte al tocco, prende velocità e si ferma sullo spicchio deciso dal server; con «movimento ridotto» lo spicchio compare senza rotazione. Un secondo tocco durante il giro non chiede un altro giro (`check-wheel-ui`).

`art/blender/ruota.py` crea le due cornici (argento per il giro gratuito, oro per Premium), il gettone e le quattro illustrazioni dei premi; i `.blend` sono in `art/blender/`:

```
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P art/blender/ruota.py -- <cartella>
python3 scripts/build-ruota.py <cartella>
```

Il secondo comando scrive in `src/art/`: `ruota-cornice`, `ruota-cornice-argento`, `gettone-ruota`, `premio-fondi`, `premio-tesoreria`, `premio-capitale`, `premio-preparazione` (`.webp`). Gli spicchi, con i premi e le scritte, sono disegnati dalla pagina a partire dalle tabelle.
