# Ruota di Politicando

Le tabelle stanno in un solo posto, `src/data/wheel.js` (versione 2, quattordici premi per ruota): il Worker estrae da lì, la pagina disegna gli spicchi, le prove le sommano e le verificano su molte estrazioni.

## Regole

- **Giro gratuito**: uno al giorno per account, da mezzanotte a mezzanotte (Europe/Rome, ora legale compresa). Non si accumula.
- **Giornata Premium** (`politicando_wheel_day`): quattro giri in più nello stesso giorno, cinque in tutto. Una sola giornata al giorno. I giri non usati scadono a mezzanotte.
- Un acquisto arrivato quando la giornata è già attiva diventa un **gettone**: si attiva in un altro giorno, non si perde. Lo stesso gettone è quello del pacchetto «Compra tutto».
- Il **raddoppio con video** vale una volta sola e solo per il premio del giro gratuito. I giri Premium non si raddoppiano mai (lo rifiuta il server).
- I premi sono buoni del Deposito premi, come quelli del giorno. Le partite Multiplayer non li leggono: nessun vantaggio competitivo.

## Giro gratuito

| Premio | Probabilità |
|---|---:|
| 300 € Fondi personali | 20,0 % |
| +2 Capitale politico | 17,0 % |
| +2 Preparazione elettorale | 17,0 % |
| 400 € Tesoreria del partito | 12,0 % |
| 500 € Fondi personali | 8,0 % |
| +4 Preparazione elettorale | 6,0 % |
| +4 Capitale politico | 6,0 % |
| 750 € Fondi personali | 5,0 % |
| 800 € Tesoreria del partito | 4,0 % |
| 2.000 € Fondi personali | 1,5 % |
| +8 Capitale politico | 1,0 % |
| 2.000 € Tesoreria del partito | 1,0 % |
| +8 Preparazione elettorale | 1,0 % |
| 5.000 € Fondi personali | 0,5 % |
| **Totale** | **100,0 %** |

In media per giro: 192,5 € fondi, 100 € tesoreria, 0,66 capitale, 0,66 preparazione.

## Giro Premium

| Premio | Probabilità |
|---|---:|
| 1.000 € Fondi personali | 17,0 % |
| +4 Capitale politico | 15,0 % |
| +4 Preparazione elettorale | 15,0 % |
| 1.500 € Tesoreria del partito | 11,5 % |
| 1.500 € Fondi personali | 9,0 % |
| 3.000 € Fondi personali | 7,0 % |
| +7 Preparazione elettorale | 6,0 % |
| +7 Capitale politico | 6,0 % |
| 2.500 € Tesoreria del partito | 5,0 % |
| 6.000 € Fondi personali | 2,5 % |
| 5.000 € Tesoreria del partito | 2,0 % |
| +12 Capitale politico | 1,6 % |
| +12 Preparazione elettorale | 1,6 % |
| 15.000 € Fondi personali | 0,8 % |
| **Totale** | **100,0 %** |

In media per giro: 785 € fondi, 397,5 € tesoreria, 1,21 capitale, 1,21 preparazione.

## Perché questi valori

- Il premio del giorno vale 500 € o +4 punti; un video 1.000 €, 1.200 € di tesoreria o +4. Il giro gratuito rende in media meno del premio del giorno.
- Quattro giri Premium valgono in media circa 4.730 € fra fondi e tesoreria e 10 punti: meno del pacchetto di fondi più piccolo (6.000 €). La ruota non sostituisce il lavoro della carriera né i pacchetti.
- Il premio più alto (5.000 € e 15.000 €) resta sotto il pacchetto di fondi intermedio.

## Dove si leggono le probabilità

La pagina della ruota non mostra tabelle né percentuali. Google Play e App Store chiedono però che le probabilità di un premio casuale siano dette prima dell'acquisto e accanto a esso ([Google Play, pagamenti](https://support.google.com/googleplay/android-developer/answer/9858738); [App Store, 3.1.1](https://developer.apple.com/app-store/review/guidelines/)). Per questo:

- «Attiva la giornata Premium» apre prima un riepilogo (`src/ui/wheel-odds.js`): quattro giri, scadenza a mezzanotte, prezzo dello store, probabilità di ogni premio. Solo «Continua con lo store» avvia l'acquisto.
- «Compra tutto» contiene casse e una giornata di ruota: accanto al pulsante ci sono «Probabilità delle casse» e «Probabilità della Ruota».

Nei questionari sull'età delle due Console va dichiarata la presenza di acquisti con premi casuali.

## Chi decide

Il Worker (`worker-wheel.js`): numero casuale crittografico da 0 a 999, stessa tabella per tutti. Il giro e il buono si scrivono nello stesso gruppo di istruzioni D1. Ogni richiesta ha un numero: ripeterla restituisce lo stesso premio. La pagina riceve l'esito e poi muove la ruota fino a quello spicchio.

## Accensione

| Variabile | TEST | Production |
|---|---|---|
| `WHEEL_ENABLED` | 1 | assente: la ruota non compare |
| `WHEEL_TEST_PURCHASES` | 1: prova senza pagare | assente; e comunque ignorata fuori dal sito di TEST |

Non serve nessun lavoro programmato (cron): il giorno si calcola a ogni richiesta. Prezzo e vendita dipendono solo dallo store: finché `politicando_wheel_day` non esiste nelle Console, il pulsante resta «Non disponibile».

## Grafica

`art/blender/ruota.py` crea le due cornici (argento per il giro gratuito, oro per Premium), il gettone e le quattro illustrazioni dei premi; i `.blend` sono in `art/blender/`:

```
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P art/blender/ruota.py -- <cartella>
python3 scripts/build-ruota.py <cartella>
```

Il secondo comando scrive in `src/art/`: `ruota-cornice`, `ruota-cornice-argento`, `gettone-ruota`, `premio-fondi`, `premio-tesoreria`, `premio-capitale`, `premio-preparazione` (`.webp`). Gli spicchi, con i premi e le scritte, sono disegnati dalla pagina a partire dalle tabelle.
