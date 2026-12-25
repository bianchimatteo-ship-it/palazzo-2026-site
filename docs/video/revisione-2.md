# Quattro video TikTok — revisione mirata (25/12/2026)

Partenza: i quattro video consegnati al commit `d67ff22e`. **Gli originali restano** in `docs/video/finali/`; le versioni modificate sono in `docs/video/finali/revisione-2/`, con lo stesso nome. I video non sono in git (sono pesanti); ci sono tutti i sorgenti, in `art/blender/video/`. La versione originale dei sorgenti si riprende da quel commit.

Non toccati: codice del gioco, `main`, TEST, Production.

## Che cosa cambia, video per video

### 1. `politicando-multiplayer-it` — 41,4 s (come prima)

| Punto | Prima | Adesso |
|---|---|---|
| Apertura | «Una poltrona. Due amici.» / «Uno la perde.» | «Sfida i tuoi amici in Politicando 2026:» / «il tuo partito contro il loro!», con l'etichetta «Il videogioco di politica» |
| Scena della poltrona | Stanza tutta verde, due bandiere | Stessa scena e stessa poltrona che cade. La stanza è divisa in due, verde e granata: un partito per parte. Dietro ai due ci sono schermi grandi con il gioco vero e i sostenitori con le bandierine |
| Scena del tiro alla poltrona | Volti fermi | Stessa animazione, stanza dei due partiti, espressioni che cambiano a ogni strattone |
| Ordine | «Partito contro partito» al quinto posto | Subito dopo l'apertura: la schermata vera conferma la promessa del titolo |
| Il resto | — | Uguale |

### 2. `politicando-presentazione-it` — 44,7 s (come prima)

| Punto | Prima | Adesso |
|---|---|---|
| Apertura | «Non aprire.» / «Troppo tardi. Sei in politica.» | «È arrivato il più grande aggiornamento» / «di sempre di Politicando 2026!», con «Il videogioco di politica» |
| Scena della porta | Cinque colpi, si apre a 1,7 s, entrano i microfoni | Stessa porta e stessi personaggi: due colpi, si apre a 0,4 s, entrano festeggiando con un telefono gigante su cui gira la Ruota vera |
| Ruota, Pass, profilo | Verso la fine, 5 s in tutto | Subito dopo l'apertura, 7 s in tutto, con frasi più chiare, stella e coriandoli dietro al telefono |
| Novità già presenti | Senza indicazione | Etichette «Novità: Politigram» e «Novità: la rivoluzione» |
| Durate | — | Consiglio −0,5 s, chiusura della settimana −0,5 s, commissione −1 s, per restare sotto i 45 s |
| Il resto | — | Uguale |

### 3. `politicando-multiplayer-en` — 37,7 s (era 36,7)

| Punto | Prima | Adesso |
|---|---|---|
| Apertura | “Your friend wants your job.” / “Too late. Your seat's taken.” | “Challenge your friends in Politicando 2026.” / “Party vs. party!”, con “The political video game” |
| Gag della sedia | — | **Conservata**, stessi movimenti. In più: due schermi con il gioco vero alle spalle, sorpresa e broncio di Marta, sorriso di chi le ruba il posto |
| Nuova schermata | — | 2,5 s sulla vera scheda “Party versus party”, con la frase “Your friend wants your seat.” |
| Etichetta | “Race to Palazzo Chigi” | “To Palazzo Chigi”, per non coprire i volti |
| Ritmo | — | Tre schermate accorciate di mezzo secondo |
| Confronto fra i giocatori | Si leggeva “377 a 377”, con la «a» italiana | La registrazione parte dopo lo scorrimento e inquadra volti e punti: quella riga resta fuori. Sotto lo schermo ci sono i due sfidanti, Elia e Marta, che reagiscono. Nel gioco il testo è ancora da correggere |

### 4. `politicando-presentation-en` — 44,4 s (era 43,4)

| Punto | Prima | Adesso |
|---|---|---|
| Apertura | “This is your country.” / “Don't drop it.” | “Politicando 2026 just got” / “its biggest update yet!”, con “The political video game” |
| Marta, vassoio, modellino | — | **Conservati**, stessi movimenti. Alle spalle due schermi veri: la Ruota che gira e il Pass. Inquadratura un poco più larga, per lasciare libero il volto |
| Ruota, Pass, profilo | 5 s | 7 s, frasi più chiare, stella e coriandoli |
| Novità già presenti | Senza indicazione | Etichette “New: Politigram”, “New: Facepolis”, “New: revolution” |
| Durate | — | Modellino e rassegna −0,5 s ciascuno |

## In tutti e quattro

- **Musica ed effetti:** stesse melodie e stessi strumenti. Aggiunti un accento sul secondo titolo, i sostenitori, i colpi della porta nei tempi nuovi e un suono breve quando arriva una novità. Volume portato allo stesso livello in tutti (−14,5 LUFS, picco −1,5 dB), con un limitatore al posto della saturazione.
- **Titoli:** un velo scuro dietro le parole dell'apertura, per leggerle anche sopra gli schermi.
- **Schermi grandi nelle scene:** sono le stesse registrazioni del gioco, mai disegni.
- **Voce:** nessuna, come richiesto.
- **«Novità»** è scritto solo su funzioni che non esistono nel ramo `main`: Politigram, Facepolis, rivoluzione, Ruota e Pass.

## Controlli fatti

| Video | Durata | Formato | Audio |
|---|---|---|---|
| Multiplayer, italiano | 41,4 s | 1080 × 1920, 30 fps, H.264 | stereo 48 kHz, −14,5 LUFS |
| Aggiornamento, italiano | 44,7 s | uguale | uguale |
| Multiplayer, inglese | 37,7 s | uguale | uguale |
| Aggiornamento, inglese | 44,4 s | uguale | uguale |

- Due fotogrammi guardati per ogni inquadratura; ricerca automatica dei fotogrammi difettosi su tutte: nessuno. I salti trovati sono scorrimenti della pagina o l'apertura di una schermata.
- Quattro fotogrammi per video estratti dal file finito e confrontati con quelli di partenza: uguali.
- Audio controllato solo con misure (livello di ogni inquadratura, picchi, nessuna distorsione): **nessuno l'ha ancora ascoltato**.
- Le copie leggere per il telefono sono in `docs/video/finali/revisione-2/da-telefono/`.
