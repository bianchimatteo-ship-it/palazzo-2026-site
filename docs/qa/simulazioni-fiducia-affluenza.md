# Simulazioni multi-seme di fiducia e affluenza

Generato da `node scripts/simulate-trust-turnout.mjs --write` (semi fissi: stesso comando, stessi numeri). Tutti i valori sono **della simulazione**.

## Fiducia nelle istituzioni (60 semi × 208 settimane per riga)

| governo | colpi | finale media | p5 | p50 | p95 | max | min | sett. ≥80 | sett. ≥90 | calo max a sett. | semi sotto 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| stabile (80) | senza colpi | 50.9 | 50.6 | 50.9 | 51.2 | 51.5 | 47.3 | 0.0% | 0.0% | -0.2 | 0.0% |
| stabile (80) | ordinari | 42.0 | 39.0 | 42.3 | 44.6 | 49.9 | 34.6 | 0.0% | 0.0% | -2.8 | 0.0% |
| stabile (80) | tempesta (12 sett.) | 50.3 | 49.8 | 50.3 | 50.8 | 50.9 | 11.2 | 0.0% | 0.0% | -5.9 | 100.0% |
| stabile (80) | crisi lunga | 26.1 | 23.1 | 26.1 | 30.1 | 48.3 | 17.2 | 0.0% | 0.0% | -5.7 | 0.0% |
| stabile (80) | buona stagione | 74.7 | 70.0 | 74.4 | 79.8 | 86.2 | 47.9 | 2.7% | 0.0% | -0.8 | 0.0% |
| stabile (80) | stagione eccezionale | 56.1 | 55.7 | 56.1 | 56.6 | 94.3 | 48.0 | 53.3% | 44.1% | -1.0 | 0.0% |
| neutro (50) | senza colpi | 47.1 | 46.9 | 47.1 | 47.4 | 48.7 | 44.5 | 0.0% | 0.0% | -0.3 | 0.0% |
| neutro (50) | ordinari | 39.9 | 37.3 | 40.1 | 42.0 | 48.6 | 33.5 | 0.0% | 0.0% | -3.0 | 0.0% |
| neutro (50) | tempesta (12 sett.) | 46.8 | 46.3 | 46.8 | 47.2 | 48.0 | 10.7 | 0.0% | 0.0% | -6.0 | 100.0% |
| neutro (50) | crisi lunga | 24.7 | 20.7 | 25.1 | 28.2 | 48.1 | 15.2 | 0.0% | 0.0% | -5.9 | 0.0% |
| neutro (50) | buona stagione | 70.5 | 63.6 | 70.0 | 77.3 | 80.8 | 47.7 | 0.1% | 0.0% | -0.8 | 0.0% |
| neutro (50) | stagione eccezionale | 52.8 | 52.4 | 52.8 | 53.3 | 94.2 | 48.0 | 52.1% | 43.7% | -1.1 | 0.0% |
| instabile (20) | senza colpi | 43.4 | 43.1 | 43.3 | 43.7 | 48.0 | 40.5 | 0.0% | 0.0% | -0.3 | 0.0% |
| instabile (20) | ordinari | 38.8 | 35.9 | 39.2 | 40.5 | 48.0 | 31.3 | 0.0% | 0.0% | -3.1 | 0.0% |
| instabile (20) | tempesta (12 sett.) | 43.1 | 42.6 | 43.2 | 43.5 | 48.0 | 10.0 | 0.0% | 0.0% | -6.1 | 100.0% |
| instabile (20) | crisi lunga | 24.5 | 21.0 | 24.4 | 28.5 | 48.0 | 15.3 | 0.0% | 0.0% | -5.9 | 0.0% |
| instabile (20) | buona stagione | 67.3 | 61.2 | 67.3 | 74.0 | 81.0 | 46.8 | 0.0% | 0.0% | -0.8 | 0.0% |
| instabile (20) | stagione eccezionale | 49.4 | 49.1 | 49.4 | 49.7 | 94.1 | 48.0 | 51.2% | 43.3% | -1.1 | 0.0% |
| nessun governo | senza colpi | 47.1 | 46.9 | 47.1 | 47.4 | 48.7 | 44.5 | 0.0% | 0.0% | -0.3 | 0.0% |
| nessun governo | ordinari | 40.1 | 38.2 | 40.2 | 42.0 | 48.3 | 33.2 | 0.0% | 0.0% | -2.9 | 0.0% |
| nessun governo | tempesta (12 sett.) | 46.8 | 46.3 | 46.8 | 47.2 | 48.0 | 10.7 | 0.0% | 0.0% | -6.0 | 100.0% |
| nessun governo | crisi lunga | 25.1 | 20.8 | 24.9 | 29.3 | 48.1 | 18.5 | 0.0% | 0.0% | -5.8 | 0.0% |
| nessun governo | buona stagione | 71.1 | 64.6 | 70.9 | 76.0 | 83.4 | 47.6 | 0.4% | 0.0% | -0.8 | 0.0% |
| nessun governo | stagione eccezionale | 52.8 | 52.4 | 52.8 | 53.3 | 94.2 | 48.0 | 52.2% | 43.7% | -1.1 | 0.0% |

Lettura: con colpi ordinari la fiducia scende piano (da 48 a circa 40 in tre anni) e non collassa; una tempesta di tre colpi a settimana lascia il segno (minimo intorno a 10) e poi si recupera; una buona stagione continua porta a 70–80 al massimo; i valori da 90 in su compaiono solo in una stagione eccezionale (due anni di buone notizie ogni settimana), mai in condizioni ordinarie. Nessuna settimana toglie più del tetto settimanale (6 punti).

## Affluenza (20000 estrazioni per riga)

| voto | turno | media | p5 | p50 | p95 | p99 | max | min | ≥85% | ≥90% |
|---|---|---|---|---|---|---|---|---|---|---|
| comunali | primo-turno | 60.6 | 53.2 | 60.7 | 67.4 | 73.9 | 87.0 | 43.1 | 0.0% | 0.0% |
| comunali | ballottaggio | 48.3 | 40.4 | 48.4 | 55.9 | 60.0 | 73.8 | 30.1 | 0.0% | 0.0% |
| regionali | primo-turno | 59.5 | 52.9 | 59.7 | 65.5 | 69.6 | 82.5 | 42.6 | 0.0% | 0.0% |
| regionali | ballottaggio | 47.1 | 39.9 | 47.3 | 53.8 | 57.1 | 71.4 | 27.6 | 0.0% | 0.0% |
| politiche | primo-turno | 62.0 | 56.2 | 62.0 | 67.7 | 74.8 | 88.1 | 47.2 | 0.0% | 0.0% |
| politiche | ballottaggio | 50.1 | 43.4 | 50.1 | 56.7 | 61.5 | 75.5 | 30.4 | 0.0% | 0.0% |
| referendum | primo-turno | 57.1 | 50.2 | 57.3 | 63.3 | 65.6 | 80.9 | 39.7 | 0.0% | 0.0% |

Lettura: la giornata ordinaria sta tra il 55% e il 72%; il 90% richiede che tutto si allinei insieme (territorio partecipe, clima caldo, mobilitazione di tutti) e quasi non compare; il ballottaggio è sempre più basso del primo turno. Le formule sono documentate in `docs/economia-fiducia-affluenza.md`.
