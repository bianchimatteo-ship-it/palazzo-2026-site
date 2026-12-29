# Prestazioni, ZIP57 pubblicata e ZIP58 a confronto (24/12/2026)

Stesso Mac, stessi strumenti, le due versioni misurate una dopo l'altra. Telefono da 390 px, processore rallentato 4 volte, millisecondi. Sono misure in Chrome, non su un telefono vero.

## Cambio di pagina (`measure-navigation`, 12 cambi)

| Misura | ZIP57, mediana / p95 | ZIP58, mediana / p95 |
|---|---:|---:|
| Tocco → risposta visiva | 48 / 73 | 48 / 53 |
| Tocco → pagina | 241 / 440 | 225 / 455 |
| Contenuti completi | 221 / 871 | 226 / 865 |
| Fotogrammi persi nel primo secondo | 21 / 31 | 16 / 28 |
| Blocco più lungo | 155 / 265 | 140 / 335 |
| Attesa del server | 0 | 0 |

## Le due voci segnalate

| Voce | Prima (richiesta) | ZIP57 | ZIP58 |
|---|---:|---:|---:|
| Menu, clic → fotogramma, processore normale | — | 40 | 32 |
| «Altro», pressione → fotogramma, 4× | 96 | 15 | 15 |
| Elezioni → Nazionali, pressione → fotogramma, 4× | 168 | 12–15 | 15–16 |
| Elezioni → Nazionali, contenuto, 4× | — | 179–182 | 180–194 |
| Elezioni → Nazionali, prima apertura, 4× | — | 265–267 | 242–287 |

Le due voci erano già state corrette a fine ZIP57: la scheda scelta si accende subito e la proiezione si calcola prima. Qui si conferma che il guadagno c'è ancora. Le differenze fra le due versioni stanno dentro la variabilità delle misure.

La prima apertura delle Nazionali resta sopra i 200 ms a processore rallentato: è il disegno della pagina, non un calcolo ripetuto.

## Avvio e memoria

| Misura | ZIP57 | ZIP58 |
|---|---:|---:|
| Menu iniziale, 4×, cache vuota | 697 | 601 |
| Moduli all'avvio | 184 | 183 |
| JavaScript compresso (KiB) | 1.435 | 1.430 |
| Memoria dopo tre giri di tutte le pagine (MB) | 45,6 | 42,4 |
| Nodi della pagina dopo tre giri | 42.130 | 35.151 |

Le traduzioni nuove (circa 1 MB) non pesano sull'avvio: si caricano solo se la lingua scelta è francese, spagnolo o russo.

Partito (648 → 862) e Vita (360 → 961) finiscono più tardi se si conta anche la parte fuori schermo, che si disegna nel tempo libero. Ciò che si vede arriva negli stessi tempi.

## Server del Multiplayer (`bench-multiplayer-api`, in locale)

Con 200 amici il percorso più lento, l'attività degli amici, risponde in 2,25 ms (p95 3,11) con 17 interrogazioni; gli altri restano sotto i 2 ms. Non comprende la rete né il tempo di D1 in Cloudflare.
