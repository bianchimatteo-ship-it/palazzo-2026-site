# Catalogo degli asset e delle icone

Scritto da `node scripts/check-assets.mjs --write` dal registro `src/data/assets.js`: non modificarlo a mano. 76 voci, 1631 KB in tutto (ognuna si scarica solo quando serve); sorgenti Blender 25,3 MB, nel repository e non pubblicate col gioco.

Per rifare un'immagine (Blender 5.3): `Blender -b --factory-startup -P art/blender/<script> -- <cartella> <scena>`, poi il comando di esportazione del gruppo (serve Pillow, solo qui). I pezzi comuni sono in `art/blender/comune.py` e `art/blender/pezzi.py`. Il gioco non dipende da Blender.

Regole: un ID stabile per immagine; la stessa risorsa ha lo stesso oggetto in ogni pagina; se il file non arriva torna il disegno (`src/ui/visuals.js`, ascolto degli errori); nessun ciclo continuo; con movimento ridotto le immagini sono ferme e complete.

## Risorse: icona piccola

Sorgente: `art/blender/ruota.py`. Dove si vede: accanto a valori, etichette, costi e azioni: Home, Attività, Finanze, Partito, Elezioni, Negozio, Ricompense, Multiplayer. Componenti: `src/ui/visuals.js`, `src/ui/sections-kit.js`, `src/ui/hub-kit.js`. Senza il file: il disegno a tratto della stessa risorsa. Movimento: ferma. Esportazione: `python3 scripts/build-asset.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `risorsa-fondi` | Fondi personali | `premio-fondi` (`premio-fondi.blend`) | `src/art/icona-fondi.webp` | 72×72 | 2,7 KB |
| `risorsa-capitale` | Capitale politico | `premio-capitale` (`premio-capitale.blend`) | `src/art/icona-capitale.webp` | 72×72 | 3,5 KB |
| `risorsa-preparazione` | Preparazione elettorale | `premio-preparazione` (`premio-preparazione.blend`) | `src/art/icona-preparazione.webp` | 72×72 | 2,5 KB |
| `risorsa-tesoreria` | Tesoreria del partito | `premio-tesoreria` (`premio-tesoreria.blend`) | `src/art/icona-tesoreria.webp` | 72×72 | 2,9 KB |

## Risorse: premio grande

Sorgente: `art/blender/ruota.py`. Dove si vede: Ruota, premi, depositi. Componenti: `src/ui/hub-rewards.js`, `src/ui/hub-kit.js`. Senza il file: il disegno a tratto. Movimento: ferma. Esportazione: `python3 scripts/build-ruota.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `premio-fondi` | Fondi personali | `premio-fondi` (`premio-fondi.blend`) | `src/art/premio-fondi.webp` | 260×166 | 13,8 KB |
| `premio-capitale` | Capitale politico | `premio-capitale` (`premio-capitale.blend`) | `src/art/premio-capitale.webp` | 260×194 | 15,3 KB |
| `premio-preparazione` | Preparazione elettorale | `premio-preparazione` (`premio-preparazione.blend`) | `src/art/premio-preparazione.webp` | 260×248 | 9,5 KB |
| `premio-tesoreria` | Tesoreria del partito | `premio-tesoreria` (`premio-tesoreria.blend`) | `src/art/premio-tesoreria.webp` | 241×260 | 10,5 KB |

## Pacchetti di fondi del Negozio

Sorgente: `art/blender/fondi.py`. Dove si vede: Negozio, Fondi: una moneta ogni 1.000 €. Componenti: `src/ui/shop-view.js`, `src/shop.css`. Senza il file: il disegno a tratto dei fondi. Movimento: ferma. Esportazione: `python3 scripts/build-fondi.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `fondi-6000` | Fondi personali | `fondi-6000` (`fondi-6000.blend`) | `src/art/fondi-6000.webp` | 420×265 | 6,5 KB |
| `fondi-15000` | Fondi personali | `fondi-15000` (`fondi-15000.blend`) | `src/art/fondi-15000.webp` | 420×265 | 11,7 KB |
| `fondi-40000` | Fondi personali | `fondi-40000` (`fondi-40000.blend`) | `src/art/fondi-40000.webp` | 420×265 | 26,3 KB |
| `fondi-100000` | Fondi personali | `fondi-100000` (`fondi-100000.blend`) | `src/art/fondi-100000.webp` | 420×265 | 40,6 KB |

## Ruota: cornici e gettone

Sorgente: `art/blender/ruota.py`. Dove si vede: Ricompense, Ruota. Componenti: `src/ui/hub-rewards.js`, `src/ui/hub-kit.js`, `src/hub.css`. Senza il file: la cornice disegnata. Movimento: la gira il gioco sul risultato del server; con movimento ridotto appare già ferma sul premio. Esportazione: `python3 scripts/build-ruota.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `gettone-ruota` | Gettone della ruota | `gettone-ruota` (`gettone-ruota.blend`) | `src/art/gettone-ruota.webp` | 240×240 | 9,6 KB |
| `ruota-cornice` | Cornice della ruota Premium | `ruota-cornice` (`ruota-cornice.blend`) | `src/art/ruota-cornice.webp` | 760×760 | 92,2 KB |
| `ruota-cornice-argento` | Cornice della ruota gratuita | `ruota-cornice-argento` (`ruota-cornice-argento.blend`) | `src/art/ruota-cornice-argento.webp` | 760×760 | 82,7 KB |

## Casse

Sorgente: `art/blender/casse.py`. Dove si vede: Negozio, Pass, Ricompense, inventario, apertura. Componenti: `src/ui/prize-art.js`, `src/ui/chest-scene.js`, `src/chest.css`. Senza il file: la cassa disegnata (chestDrawn). Movimento: «-apre»: sette momenti affiancati, 0,66 s, partono solo dopo la risposta del server; con movimento ridotto si vede subito la cassa aperta. Esportazione: `python3 scripts/build-asset.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `cassa-argento` | Cassa Argento | `cassa-argento` (`cassa-argento.blend`) | `src/art/cassa-argento.webp` | 480×400 | 16,6 KB |
| `cassa-argento-aperta` | Cassa Argento aperta | `cassa-argento` (`cassa-argento.blend`) | `src/art/cassa-argento-aperta.webp` | 480×400 | 17,0 KB |
| `cassa-argento-apre` | Cassa Argento: i sette momenti dell’apertura | `cassa-argento` (`cassa-argento.blend`) | `src/art/cassa-argento-apre.webp` | 3360×400 | 99,4 KB |
| `cassa-tricolore` | Cassa Tricolore | `cassa-tricolore` (`cassa-tricolore.blend`) | `src/art/cassa-tricolore.webp` | 480×400 | 19,9 KB |
| `cassa-tricolore-aperta` | Cassa Tricolore aperta | `cassa-tricolore` (`cassa-tricolore.blend`) | `src/art/cassa-tricolore-aperta.webp` | 480×400 | 19,7 KB |
| `cassa-tricolore-apre` | Cassa Tricolore: i sette momenti dell’apertura | `cassa-tricolore` (`cassa-tricolore.blend`) | `src/art/cassa-tricolore-apre.webp` | 3360×400 | 115,6 KB |
| `cassa-presidenziale` | Cassa Presidenziale | `cassa-presidenziale` (`cassa-presidenziale.blend`) | `src/art/cassa-presidenziale.webp` | 480×400 | 23,5 KB |
| `cassa-presidenziale-aperta` | Cassa Presidenziale aperta | `cassa-presidenziale` (`cassa-presidenziale.blend`) | `src/art/cassa-presidenziale-aperta.webp` | 480×400 | 21,1 KB |
| `cassa-presidenziale-apre` | Cassa Presidenziale: i sette momenti dell’apertura | `cassa-presidenziale` (`cassa-presidenziale.blend`) | `src/art/cassa-presidenziale-apre.webp` | 3360×400 | 125,4 KB |

## Modalità speciali

Sorgente: `art/blender/modi.py`. Dove si vede: Negozio, Modalità speciali. Componenti: `src/ui/shop-modes.js`. Senza il file: la scena disegnata. Movimento: ferma. Esportazione: `python3 scripts/build-asset.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `modo-monarchia` | La sala del trono di un regno, di giorno | `modo-monarchia` (`modo-monarchia.blend`) | `src/art/modo-monarchia.webp` | 960×531 | 31,0 KB |
| `modo-insieme` | La corona e la barriera sullo stesso palco, con il tricolore | `modo-insieme` (`modo-insieme.blend`) | `src/art/modo-insieme.webp` | 960×531 | 23,0 KB |
| `modo-crisi` | Il palazzo nella notte in cui le istituzioni vacillano | `modo-crisi` (`modo-crisi.blend`) | `src/art/modo-crisi.webp` | 960×531 | 20,8 KB |

## Sfondi del profilo

Sorgente: `art/blender/profilo.py`. Dove si vede: Profilo, anteprime, inventario, Pass. Componenti: `src/ui/profile-items.js`, `src/ui/prize-art.js`, `src/ui/prize-rooms.js`. Senza il file: lo sfondo disegnato. Movimento: il drappo ondeggia, i fuochi della Notte si aprono; con movimento ridotto restano fermi e completi. Esportazione: `python3 scripts/build-asset.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `card-palazzo` | Palazzo | `card-palazzo` (`card-palazzo.blend`) | `src/art/card-palazzo.webp` | 960×360 | 10,1 KB |
| `card-servizio-pubblico` | Servizio Pubblico | `card-servizio-pubblico` (`card-servizio-pubblico.blend`) | `src/art/card-servizio-pubblico.webp` | 960×360 | 10,2 KB |
| `card-sala-istituzioni` | Sala delle Istituzioni | `card-sala-istituzioni` (`card-sala-istituzioni.blend`) | `src/art/card-sala-istituzioni.webp` | 960×360 | 27,7 KB |
| `card-quirinale` | Colle al crepuscolo | `card-quirinale` (`card-quirinale.blend`) | `src/art/card-quirinale.webp` | 960×360 | 11,8 KB |
| `card-tricolore` | Drappo tricolore | `card-tricolore` (`card-tricolore.blend`) | `src/art/card-tricolore.webp` | 960×360 | 3,7 KB |
| `card-marmo` | Marmo | `card-marmo` (`card-marmo.blend`) | `src/art/card-marmo.webp` | 960×360 | 5,2 KB |
| `card-notte-repubblica` | Notte della Repubblica | `card-notte-repubblica` (`card-notte-repubblica.blend`) | `src/art/card-notte-repubblica.webp` | 960×360 | 8,1 KB |

## Stanze del profilo

Sorgente: `art/blender/profilo.py`. Dove si vede: Profilo, dietro alla figura. Componenti: `src/ui/profile-items.js`, `src/ui/prize-art.js`. Senza il file: la stanza disegnata. Movimento: ferma. Esportazione: `python3 scripts/build-asset.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `room-studio` | Studio | `room-studio` (`room-studio.blend`) | `src/art/room-studio.webp` | 800×680 | 11,7 KB |
| `room-sala-consiglio` | Sala del Consiglio | `room-sala-consiglio` (`room-sala-consiglio.blend`) | `src/art/room-sala-consiglio.webp` | 800×680 | 17,2 KB |
| `room-sala-istituzioni` | Sala delle Istituzioni | `room-sala-istituzioni` (`room-sala-istituzioni.blend`) | `src/art/room-sala-istituzioni.webp` | 800×680 | 18,4 KB |
| `room-cortile-onore` | Cortile d’onore | `room-cortile-onore` (`room-cortile-onore.blend`) | `src/art/room-cortile-onore.webp` | 800×680 | 12,4 KB |

## Ingressi e vittorie

Sorgente: `art/blender/profilo.py`. Dove si vede: ingresso nel Multiplayer, schermata di vittoria, anteprime. Componenti: `src/ui/profile-items.js`, `src/ui/prize-rooms.js`, `src/ui/prize-art.js`. Senza il file: lo stesso elemento disegnato. Movimento: ante, guardie e cupola mosse dal codice (src/profile-items.css); con movimento ridotto si vede la posizione finale. Esportazione: `python3 scripts/build-asset.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `intro-picchetto` | Picchetto d’onore: il portone | `intro-picchetto` (`intro-picchetto.blend`) | `src/art/intro-picchetto.webp` | 960×540 | 15,1 KB |
| `picchetto-guardia` | Picchetto d’onore: una guardia | `picchetto-guardia` (`picchetto-guardia.blend`) | `src/art/picchetto-guardia.webp` | 280×640 | 18,3 KB |
| `intro-aula` | Ingresso in Aula | `intro-aula` (`intro-aula.blend`) | `src/art/intro-aula.webp` | 960×540 | 20,7 KB |
| `intro-aula-anta` | Ingresso in Aula: un’anta della porta | `intro-aula-anta` (`intro-aula-anta.blend`) | `src/art/intro-aula-anta.webp` | 196×600 | 11,4 KB |
| `intro-argento-anta` | Portone d’argento: un’anta | `intro-argento-anta` (`intro-argento-anta.blend`) | `src/art/intro-argento-anta.webp` | 200×480 | 6,8 KB |
| `win-legislatura-cupola` | Festa della Legislatura: la cupola | `win-legislatura-cupola` (`win-legislatura-cupola.blend`) | `src/art/win-legislatura-cupola.webp` | 420×420 | 13,5 KB |
| `win-argento-alloro` | Alloro d’argento | `win-argento-alloro` (`win-argento-alloro.blend`) | `src/art/win-argento-alloro.webp` | 420×420 | 30,4 KB |

## Ambienti delle scene

Sorgente: `art/blender/ambienti.py`. Dove si vede: Società e istituzioni, Rivoluzione: scene. Componenti: `src/ui/country-scene-view.js`. Senza il file: la stanza disegnata (ui/room-art.js). Movimento: fermi: persone, gesti e voti sono disegnati e mossi dal gioco. Esportazione: `python3 scripts/build-asset.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `ambiente-commissione` | Aula di una commissione | `ambiente-commissione` (`ambiente-commissione.blend`) | `src/art/ambiente-commissione.webp` | 960×540 | 15,2 KB |
| `ambiente-piazza` | Piazza davanti al palazzo | `ambiente-piazza` (`ambiente-piazza.blend`) | `src/art/ambiente-piazza.webp` | 960×540 | 18,3 KB |
| `ambiente-palazzo` | Salone di un palazzo delle istituzioni | `ambiente-palazzo` (`ambiente-palazzo.blend`) | `src/art/ambiente-palazzo.webp` | 960×540 | 19,8 KB |
| `ambiente-trattativa` | Stanza di una trattativa riservata | `ambiente-trattativa` (`ambiente-trattativa.blend`) | `src/art/ambiente-trattativa.webp` | 960×540 | 14,0 KB |

## Reazioni

Sorgente: `art/blender/reazioni.py`. Dove si vede: Multiplayer, profilo, casse. Componenti: `src/ui/prize-art.js`. Senza il file: la reazione disegnata. Movimento: un gesto breve (src/profile-items.css); con movimento ridotto ferme. Esportazione: `python3 scripts/build-asset.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `reazione-applauso` | Applauso | `reazione-applauso` (`reazione-applauso.blend`) | `src/art/reazione-applauso.webp` | 160×160 | 5,6 KB |
| `reazione-sorpreso` | Sorpreso | `reazione-sorpreso` (`reazione-sorpreso.blend`) | `src/art/reazione-sorpreso.webp` | 160×160 | 5,4 KB |
| `reazione-daccordo` | D’accordo | `reazione-daccordo` (`reazione-daccordo.blend`) | `src/art/reazione-daccordo.webp` | 160×160 | 4,3 KB |
| `reazione-calma` | Calma | `reazione-calma` (`reazione-calma.blend`) | `src/art/reazione-calma.webp` | 160×160 | 3,8 KB |
| `reazione-react-stretta` | Stretta di mano | `reazione-react-stretta` (`reazione-react-stretta.blend`) | `src/art/reazione-react-stretta.webp` | 160×160 | 3,4 KB |
| `reazione-react-idea` | Idea | `reazione-react-idea` (`reazione-react-idea.blend`) | `src/art/reazione-react-idea.webp` | 160×160 | 5,6 KB |
| `reazione-react-campanella` | Campanella | `reazione-react-campanella` (`reazione-react-campanella.blend`) | `src/art/reazione-react-campanella.webp` | 160×160 | 6,9 KB |
| `reazione-react-ovazione` | Ovazione | `reazione-react-ovazione` (`reazione-react-ovazione.blend`) | `src/art/reazione-react-ovazione.webp` | 160×160 | 7,2 KB |

## Logo del partito: rilievi

Sorgente: `art/blender/partito.py`. Dove si vede: creazione del partito, in carriera e nel Multiplayer. Componenti: `src/ui/career-wizard.js`. Senza il file: il logo piatto. Movimento: ferma. Esportazione: `python3 scripts/build-asset.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `rilievo-cerchio` | Rilievo del logo: cerchio | `partito-rilievi` (`partito-rilievi.blend`) | `src/art/rilievo-cerchio.webp` | 180×180 | 5,2 KB |
| `rilievo-scudo` | Rilievo del logo: scudo | `partito-rilievi` (`partito-rilievi.blend`) | `src/art/rilievo-scudo.webp` | 180×180 | 4,3 KB |
| `rilievo-quadrato` | Rilievo del logo: quadrato | `partito-rilievi` (`partito-rilievi.blend`) | `src/art/rilievo-quadrato.webp` | 180×180 | 3,6 KB |
| `rilievo-esagono` | Rilievo del logo: esagono | `partito-rilievi` (`partito-rilievi.blend`) | `src/art/rilievo-esagono.webp` | 180×180 | 4,2 KB |
| `rilievo-goccia` | Rilievo del logo: goccia | `partito-rilievi` (`partito-rilievi.blend`) | `src/art/rilievo-goccia.webp` | 180×180 | 4,0 KB |
| `rilievo-rombo` | Rilievo del logo: rombo | `partito-rilievi` (`partito-rilievi.blend`) | `src/art/rilievo-rombo.webp` | 180×180 | 3,7 KB |
| `rilievo-ottagono` | Rilievo del logo: ottagono | `partito-rilievi` (`partito-rilievi.blend`) | `src/art/rilievo-ottagono.webp` | 180×180 | 3,8 KB |
| `rilievo-arco` | Rilievo del logo: arco | `partito-rilievi` (`partito-rilievi.blend`) | `src/art/rilievo-arco.webp` | 180×180 | 3,2 KB |
| `rilievo-pentagono` | Rilievo del logo: pentagono | `partito-rilievi` (`partito-rilievi.blend`) | `src/art/rilievo-pentagono.webp` | 180×180 | 4,4 KB |

## Palco della prima assemblea

Sorgente: `art/blender/partito.py`. Dove si vede: creazione del partito. Componenti: `src/ui/career-wizard.js`. Senza il file: il riquadro non compare. Movimento: ferma; i colori sono quelli scelti. Esportazione: `python3 scripts/build-asset.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `partito-palco` | Il palco della prima assemblea | `partito-palco` (`partito-palco.blend`) | `src/art/partito-palco.webp` | 1120×560 | 7,0 KB |

## Marchi dei social

Sorgente: `art/blender/social.py`. Dove si vede: testata di Politigram e di Facepolis (nelle misure piccole resta il disegno). Componenti: `src/ui/social-brands.js`. Senza il file: il marchio disegnato. Movimento: ferma. Esportazione: `python3 scripts/build-asset.py <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `social-politigram` | Marchio di Politigram | `social-politigram` (`social-politigram.blend`) | `src/art/social-politigram.webp` | 192×192 | 5,3 KB |
| `social-facepolis` | Marchio di Facepolis | `social-facepolis` (`social-facepolis.blend`) | `src/art/social-facepolis.webp` | 192×192 | 6,0 KB |

## Schermata iniziale: il primo piano

Sorgente: `art/blender/apertura-primo.py`. Dove si vede: apertura, le due colonne in primo piano. Componenti: `src/boot-guard.js`, `src/styles.css`. Senza il file: la sola sala. Movimento: un lento avanzare della camera; fermo con movimento ridotto. Esportazione: `Blender --background --python art/blender/apertura-primo.py -- <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `apertura-primo` | Schermata iniziale: la colonna in primo piano | `apertura-primo` (`apertura-primo.blend`) | `src/art/apertura-primo.webp` | 240×960 | 7,7 KB |

## Schermata iniziale

Sorgente: `art/blender/apertura.py`. Dove si vede: i primi istanti, mentre il gioco si carica. Componenti: `src/boot-guard.js`, `src/styles.css`. Senza il file: logo, nome e riga di avanzamento restano da soli. Movimento: le quattro luci si accendono una dopo l’altra (src/boot-guard.js, src/styles.css), senza far aspettare l’avvio; con movimento ridotto la scena è ferma. Esportazione: `Blender --background --python art/blender/apertura-file.py -- <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `apertura` | Schermata iniziale: la sala dietro al logo, a luci spente | `apertura-2` (`apertura-2.blend`) | `src/art/apertura.webp` | 1080×1080 | 26,5 KB |
| `apertura-verde` | Schermata iniziale: la luce verde | `apertura-2` (`apertura-2.blend`) | `src/art/apertura-verde.webp` | 540×540 | 53,6 KB |
| `apertura-bianca` | Schermata iniziale: la luce bianca | `apertura-2` (`apertura-2.blend`) | `src/art/apertura-bianca.webp` | 540×540 | 53,8 KB |
| `apertura-rossa` | Schermata iniziale: la luce rossa | `apertura-2` (`apertura-2.blend`) | `src/art/apertura-rossa.webp` | 540×540 | 60,1 KB |
| `apertura-oro` | Schermata iniziale: la luce oro | `apertura-2` (`apertura-2.blend`) | `src/art/apertura-oro.webp` | 540×540 | 56,9 KB |

## Schermata iniziale: la luce sul logo

Sorgente: `art/blender/apertura.py`. Dove si vede: i primi istanti, mentre il gioco si carica. Componenti: `src/boot-guard.js`, `src/styles.css`. Senza il file: logo, nome e riga di avanzamento restano da soli. Movimento: le quattro luci si accendono una dopo l’altra (src/boot-guard.js, src/styles.css), senza far aspettare l’avvio; con movimento ridotto la scena è ferma. Esportazione: `Blender --background --python art/blender/apertura-file.py -- <cartella dei PNG>`.

| ID | Nome | Scena e sorgente | File | Misure | Peso |
| --- | --- | --- | --- | --- | --- |
| `apertura-logo` | Schermata iniziale: la luce delle quattro lampade sul logo | `apertura-2` (`apertura-2.blend`) | `src/art/apertura-logo.webp` | 580×578 | 92,8 KB |
