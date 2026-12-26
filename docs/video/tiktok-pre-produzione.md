# Quattro video TikTok — copioni e produzione (25/12/2026)

> **Revisione 2 (26/12/2026):** aperture, scene e ordine di alcune inquadrature sono cambiati. Che cosa è diverso, video per video: [revisione-2.md](revisione-2.md). Questo documento descrive gli originali.

**Stato: copioni approvati dal titolare il 25/12/2026, con la richiesta di aperture più forti.** I quattro video sono prodotti con musica, effetti e sottotitoli. **La voce non c'è ancora** (§8). Il testo definitivo, fotogramma per fotogramma, è in `art/blender/video/copioni.py`.

| | Titolo di lavoro | Lingua | Tema | Durata | Idea in una riga |
|---|---|---|---|---:|---|
| V1 | Due sedie | italiano | Multiplayer | 41,4 s | Due persone, lo stesso comune, una sola poltrona a Palazzo Chigi |
| V2 | Una porta dopo l'altra | italiano | Gioco e aggiornamento | 44,7 s | Un'unica camminata: ogni porta è una pagina vera del gioco |
| V3 | Your move by Sunday | inglese | Multiplayer | 36,7 s | Una sfida che vive nei ritagli di tempo, raccontata come un duello di messaggi |
| V4 | The little republic | inglese | Gioco e aggiornamento | 43,4 s | Un plastico su una scrivania: ogni scelta lo cambia sotto i tuoi occhi |

**Formato comune**: 1080 × 1920, 30 fps, sottotitoli incorporati, una scritta breve già nel primo secondo.

| File (in `docs/video/finali/`, fuori da git perché pesanti) | Controllato |
|---|---|
| `politicando-multiplayer-it.mp4`, `politicando-presentazione-it.mp4`, `politicando-multiplayer-en.mp4`, `politicando-presentation-en.mp4` | 1080 × 1920, 30 fps, H.264, audio stereo 48 kHz; nessun fotogramma mancante o difettoso; colori uguali a quelli dei fotogrammi di partenza; volume misurato, **non ascoltato** |

### Le nuove aperture

Le prime versioni cominciavano con un'atmosfera. Queste cominciano con qualcosa che **succede**, già nel primo fotogramma, e con una frase grande in alto.

| | Che cosa succede | 0–1,7 s | Subito dopo |
|---|---|---|---|
| V1 | Una poltrona dorata cade dall'alto fra due amici; si guardano, poi l'afferrano insieme | **Una poltrona. Due amici.** | **Uno la perde.** |
| V2 | Qualcuno batte alla porta, sempre più forte; la porta si spalanca e arrivano i microfoni | **Non aprire.** | **Troppo tardi. Sei in politica.** |
| V3 | Marta si gode la poltrona, l'amico gliela sfila da sotto e si siede al suo posto | **Your friend wants your job.** | **Too late. Your seat's taken.** |
| V4 | Marta inciampa con un vassoio: sopra c'è un Paese in miniatura, e tutti gli edifici scivolano | **This is your country.** | **Don't drop it.** |

## 1. Regole comuni

- **Schermate**: solo registrazioni vere della build di TEST, inserite su un telefono o su una superficie della scena Blender. Nessuna interfaccia ricostruita.
- **Persone e partiti**: solo avatar, nomi e partiti di fantasia creati per la registrazione. Nessun politico, partito o account reale.
- **Niente numeri vantati**: né download, né recensioni, né giocatori collegati, né posizioni in classifica.
- **Casse e Ruota**: compaiono per poco, senza mostrare acquisti, prezzi o promesse di vincita.
- **Zona sicura** (misura prudente, da ricontrollare nell'anteprima di TikTok Ads): testo fra 150 e 1.400 px dall'alto, 80 px liberi a sinistra e 160 a destra. Il marchio e la chiusura stanno al centro.
- **Sottotitoli**: due righe al massimo, 5-7 parole per riga, 64 px, avorio `#F2ECDC` su fascia antracite al 92 % con un filo d'oro: al 78 % il testo del gioco si leggeva sotto. Una sola parola per frase in oro `#C4A66A`.
- **Colori**: verde notte, antracite, oro opaco, avorio, tricolore solo nei dettagli. Per il Multiplayer il blu resta sul solo «Partito contro partito», il rosso sulla «Corsa a Palazzo Chigi», come nel gioco.
- **Movimento**: un solo movimento di camera per scena, con partenza e arrivo morbidi. Tagli sul gesto (una porta, un timbro, una mano). Niente zoom improvvisi, bagliori o vibrazioni.

## 2. V1 — «Due sedie» (italiano, Multiplayer, 40 s)

**Tono**: teso e ironico, come l'inizio di un giallo di provincia.

| # | Tempo | Immagine | Voce | Scritta |
|---:|---|---|---|---|
| 1 | 0–3,4 s | *Blender*: la poltrona cade fra i due amici, che la afferrano nello stesso momento | Una poltrona, due amici. Uno la perde. | **Una poltrona. Due amici.** · **Uno la perde.** |
| 2 | 3,4–8 s | *Blender*: tirano la poltrona ognuno dalla sua parte, con la stessa forza | Stesso giorno, stesse risorse, stesso Consiglio comunale. Nessuno parte avanti. | Si parte alla pari |
| 3 | 7–12 s | *Gioco*: riepilogo di «Nuova partita», riga «Consiglio comunale, stesso comune, stesse risorse» | Il comune lo sceglie il server. Il resto lo decidete voi. | Registrazione dal gioco |
| 4 | 12–18 s | *Gioco*: lobby con le sfide aperte, si tocca «Leggi le regole» | Apri una sfida, oppure rispondi a chi ti sta già aspettando. | Sfide aperte |
| 5 | 18–24 s | *Gioco*: le due modalità. Si tocca «Partito contro partito», poi «Corsa a Palazzo Chigi» | Partito contro partito: vince il più forte. Corsa a Palazzo Chigi: vince chi arriva per primo. | Due modi di vincere |
| 6 | 24–31 s | *Blender* e *gioco* alternati a ogni battuta: un comizio in piazza, la pagina della settimana, una stretta di mano, le elezioni | Una settimana alla volta: comizi, leggi, alleanze. E qualche critica al momento giusto. | Ogni settimana conta |
| 7 | 31–36 s | *Blender*: il portone del palazzo si apre. I due avatar si guardano, uno solo fa un passo. Taglio prima di vedere chi | Alla fine la porta si apre per uno solo. | — |
| 8 | 36–40 s | *Blender*: marchio su verde notte, un filo tricolore | Politicando 2026. Chi sfidi? | **Politicando 2026** · Sfida un amico |

**Aperture alternative**: «Conosci qualcuno che direbbe: io farei meglio?» · «Lui ha una sedia. Tu hai la stessa.»
**Chiusure alternative**: «Politicando 2026. La prima mossa è tua.» · «Scegli l'avversario, al resto pensa il server.»

## 3. V2 — «Una porta dopo l'altra» (italiano, gioco e aggiornamento, 42 s)

**Tono**: caldo e curioso. Un'unica camminata in avanti: ogni taglio è nascosto da una porta.

| # | Tempo | Immagine | Voce | Scritta |
|---:|---|---|---|---|
| 1 | 0–4,2 s | *Blender*: colpi alla porta, poi la porta si spalanca su tre persone con i microfoni e i flash | Non aprire. Troppo tardi: sei in politica. | **Non aprire.** · **Troppo tardi. Sei in politica.** |
| 2 | 2–8 s | *Blender*: si apre sulla sala di un consiglio comunale. L'avatar entra e posa la borsa | Un consiglio comunale, pochi fondi, un'idea. | — |
| 3 | 8–14 s | *Gioco*: una settimana di carriera, si sceglie un'attività e si chiude la settimana | Ogni settimana scegli che cosa fare, e che cosa lasciare. | Registrazione dal gioco |
| 4 | 14–20 s | *Blender*: seconda porta, la piazza con il palazzo. Poi *gioco*: Politigram e Facepolis, il riquadro «Che cosa ha lasciato» | Quello che scrivi lascia un segno. Se non rispondi alle critiche, anche. | Politigram e Facepolis |
| 5 | 20–27 s | *Gioco*: una scena di «Società e istituzioni», una scelta con il suo costo, l'esito | Aule, commissioni, trattative: ogni scelta ha un costo e una conseguenza. | Nuove scene |
| 6 | 27–32 s | *Blender*: terza porta, la notte della crisi di regime. Poi *gioco*: una decisione della Rivoluzione | E se le regole non ti bastano, puoi provare a cambiarle. | Rivoluzione |
| 7 | 32–37 s | *Gioco*, tre tagli rapidi: la Ruota che si ferma, il Pass, un nuovo sfondo del profilo | Nell'aggiornamento: Ruota, Pass e tante novità per il tuo profilo. | Il nuovo aggiornamento |
| 8 | 37–42 s | *Blender*: ultimo portone, si apre sull'aula piena. Marchio | Politicando 2026. La prossima porta è la tua. | **Politicando 2026** · Comincia la carriera |

**Aperture alternative**: «Da qui a Palazzo Chigi ci sono parecchie porte.» · «Tre persone in sala. Una sei tu.»
**Chiusure alternative**: «Entra.» · «Politicando 2026. Apri tu.»

## 4. V3 — "Your move by Sunday" (inglese, Multiplayer, 38 s)

**Tono**: asciutto e complice. Chi guarda non deve conoscere la politica italiana: conta la rivalità fra due amici.

| # | Time | Picture | Voice | On screen |
|---:|---|---|---|---|
| 1 | 0–3,2 s | *Blender*: the chair is pulled away from under Marta; her friend sits down in it, her head comes up behind the desk | Your best friend just took your seat. | **Your friend wants your job.** · **Too late. Your seat's taken.** |
| 2 | 2–7 s | *Blender*: two desks, two cities at night, one avatar at each | This is a rivalry you play in spare minutes. | — |
| 3 | 7–13 s | *Game, English*: the summary of a new match | Same Italian town. Same money. Same seat on the council. | Real gameplay |
| 4 | 13–19 s | *Game, English*: a week of the match; an activity is chosen, the week is closed | Pick your moves, close your week, get on with your day. | Play when you want |
| 5 | 19–25 s | *Blender*: a rally in the square; cut to the *game*: polls and party page | They hold a rally. You sign a deal. The polls notice. | Party against party |
| 6 | 25–31 s | *Game, English*: "Race to Palazzo Chigi", the two progress lines | Or race to the top: first one to become Prime Minister wins. | Race to Palazzo Chigi |
| 7 | 31–34 s | *Blender*: the phone lights up again; the avatar smiles and turns it face up | Oh. They've moved. It's your turn. | — |
| 8 | 34–38 s | *Blender*: logo on dark green | Politicando 2026. Who are you running against? | **Politicando 2026** · Challenge a friend |

**Alternative openings**: "Some friends play chess. Yours wants your seat." · "Friendly match, they said."
**Alternative endings**: "Your move." · "Politicando 2026. Bring a rival."

Precisazione: nel formato «Con i propri tempi» ogni turno ha una scadenza di 7 giorni reali. «By Sunday» resta un titolo di lavoro e non compare nel video, perché la scadenza dipende da quando comincia il turno.

## 5. V4 — "The little republic" (inglese, gioco e aggiornamento, 42 s)

**Tono**: meraviglia, poi un sorriso. Un plastico dell'Italia politica su una scrivania: gli edifici si muovono come un orologio.

| # | Time | Picture | Voice | On screen |
|---:|---|---|---|---|
| 1 | 0–3,4 s | *Blender*: Marta stumbles with a tray; the tiny country on it slides from one edge to the other | This is your country. Don't drop it. | **This is your country.** · **Don't drop it.** |
| 2 | 2–8 s | *Blender*: the camera rises: town hall, parliament, palace, all on one desk | You begin here, in a town council nobody has heard of. | — |
| 3 | 8–14 s | *Game, English*: a career week, one choice with its cost | You get one week, a few resources and too many problems. | Real gameplay |
| 4 | 14–20 s | *Blender*: a stamp comes down, tiny lights spread across the model; *game*: a law and its vote | Pass a law, and something changes. Break a promise, and people remember. | Every choice leaves a mark |
| 5 | 20–26 s | *Game, English*: Politigram and Facepolis, then a scene of the institutions | Win over the feed, the committee room and your own party. | Politigram · Facepolis |
| 6 | 26–32 s | *Blender*: the model goes dark, two searchlights cross the palace; *game*: a Revolution decision | Or tear up the rulebook altogether. | Alternative histories |
| 7 | 32–37 s | *Game, English*: the Wheel stops, the Pass, a profile background | New update: a prize wheel, a season pass and new looks for your profile. | The new update |
| 8 | 37–42 s | *Blender*: the avatar places the last piece, the flag goes up; logo | Politicando 2026. It's a small republic. Somebody has to run it. | **Politicando 2026** · Start your career |

**Alternative openings**: "This country fits on a desk. Running it doesn't." · "One town council. One very bad idea."
**Alternative endings**: "Politicando 2026. You break it, you govern it." · "Somebody has to run it."

## 6. Blender: le scene fatte

Le diciannove scene sono in `art/blender/video/scene.py`; i personaggi, con le articolazioni e le espressioni, in `art/blender/video/attori.py`. Riprendono i pezzi già modellati per il gioco (palazzo, piazza, portone, banchi, bandiere, stanza della trattativa) e gli avatar del gioco, senza marrone.

| Video | Scene |
|---|---|
| V1 | la poltrona che cade, il tiro alla poltrona, il comizio, la stretta di mano, il portone |
| V2 | i colpi alla porta, il consiglio comunale, la piazza, la notte della crisi, l'aula |
| V3 | la sedia sottratta, le due scrivanie di notte, il comizio, la stretta di mano, il telefono che si accende |
| V4 | il vassoio, il plastico, il timbro e le luci, il plastico al buio, la bandiera |
| tutti | il telefono con la registrazione vera dentro, la chiusura con il marchio |

**Per rifare un video**: `scripts/registra-video.mjs` (schermate vere) → `copioni.py` (scaletta e testi) → `scene.py` (fotogrammi) → `suono.py` (musica ed effetti) → `montaggio.py` (scritte e codifica). Ogni passo riprende da dove si era fermato. EEVEE chiede 1,5-3 secondi per fotogramma su questo Mac.

## 7. Schermate e registrazioni

Le registrazioni sono **vere**: la build locale del gioco, con carriere, partiti e avversari inventati per l'occasione, filmata a 1170 × 2532 e 30 fotogrammi al secondo. Le due partite Multiplayer sono state giocate da due account di prova locali. Nessuna schermata è ricostruita. L'unico avviso chiuso prima di filmare è quello del traduttore, che sul server locale non è collegato.

| Schermata | Video | Già in archivio | Registrata per i video |
|---|---|---|---|
| Riepilogo di una nuova partita | V1, V3 | `rev4/multiplayer/`, italiano | italiano e inglese, 6 s |
| Lobby e regole di una sfida | V1 | `zip61/multiplayer/mp-lobby-390.png` | italiano, 6 s |
| Le due modalità | V1, V3 | `zip61/multiplayer/mp-due-modalita-1280.png` | italiano e inglese, 6 s |
| Settimana di partita e avanzamento della Corsa | V1, V3 | `zip59/carriera-mp-sfida-390.png`, `zip61/multiplayer/mp-corsa-1280.png` | italiano e inglese, 8 s, con due account di prova locali |
| Settimana di carriera | V2, V4 | `zip61/dopo/riepilogo-390.png` | italiano e inglese, 6 s |
| Politigram, Facepolis, «Che cosa ha lasciato» | V2, V4 | `rev4/social/` | italiano e inglese, 6 s |
| Scena di «Società e istituzioni» | V2, V4 | `zip61/dopo/scena-1-390.png` … `scena-4-390.png` | italiano e inglese, 7 s |
| Rivoluzione, una decisione | V2, V4 | `zip61/dopo/movimento-decisione-390.png` | italiano e inglese, 5 s |
| Ruota che si ferma | V2, V4 | `rev4/popup-ruota/` | italiano e inglese, 4 s |
| Pass e sfondo del profilo | V2, V4 | `zip61/dopo/pass-390.png`, `rev4/immagini/` | italiano e inglese, 4 s |
| Rassegna stampa della settimana | V4 | — | inglese, 4 s (al posto del voto di una legge) |

## 8. Voce, suono, montaggio

- **Voce: da decidere.** I video si capiscono già senza, perché tutto il testo è nei sottotitoli. Le voci del Mac non si possono usare in pubblicità: la licenza le riserva all'uso personale. Restano tre strade: attori con licenza per la pubblicità, una voce sintetica con licenza commerciale, oppure la voce di TikTok aggiunta al momento della campagna. Le indicazioni di voce restano: V1 donna 30-40 anni, bassa e ironica; V2 uomo 35-45, calda; V3 donna 25-35, inglese britannico; V4 uomo 40-50, da narratore. Con una voce sintetica serve l'etichetta «AI» dove TikTok la chiede.
- **Parole**: circa 80-90 per video, cioè un ritmo tranquillo che lascia respirare le immagini.
- **Musica ed effetti: originali.** Li calcola nota per nota `art/blender/video/suono.py`, senza campioni né registrazioni di altri: non c'è nulla da licenziare. V1 pizzicato e contrabbasso; V2 pianoforte e archi; V3 ritmo leggero con ticchettio; V4 carillon che diventa orchestra. Le ultime quattro note sono uguali in tutti i video.
- **Transizioni**: il gesto che apre la scena dopo (porta, timbro, telefono girato). Niente effetti pronti.
- **CTA**: scritta ferma per almeno 3 secondi, voce e scritta insieme. Il pulsante vero è quello di TikTok Ads.

## 9. Ogni funzione mostrata esiste nella build di TEST

| Funzione | Dove | Prova |
|---|---|---|
| Partenza uguale per tutti: Consiglio comunale, comune scelto dal server | `src/data/match-rules.js`, `worker-mp-career.js` | `check-mp-equal-start` |
| Lobby delle sfide aperte e regole | `src/ui/mp-lobby.js` | `check-mp-lobby-ui` |
| «Partito contro partito» e «Corsa a Palazzo Chigi» | `src/data/match-rules.js` | `check-mp-lobby-ui`, `check-mp-career-ui` |
| Un turno ogni 7 giorni reali, 60 giorni in tutto | `src/data/match-rules.js` | `check-mp-timing` |
| Comizi, leggi, alleanze e critiche nella partita | `src/core/mp-engine.js`, `src/ui/mp-career.js` | `check-mp-parity` (100 attività su 100, comizio in piazza compreso), `check-mp-career-ui`, `check-mp-laws-ui` |
| Politigram e Facepolis con cause ed effetti | `src/core/social-engine.js` | `check-social`, `check-social-ui` |
| Scene di «Società e istituzioni» | `src/ui/country-scene-view.js` | `check-country-scenes` |
| Rivoluzione, monarchie e regimi | `src/core/` e `docs/audit-modalita-alternative.md` | `check-country-motion-ui` |
| Ruota, Pass, sfondi del profilo | `src/ui/hub-rewards.js`, `hub-pass.js`, `profile-items.js` | `check-wheel-ui`, `check-pass-ui`, `check-profile-focus` |

La frase «Kingdoms and coups included» è stata tolta: rimandava a modalità che in parte si sbloccano nel Negozio.

## 10. Da controllare prima di spendere in pubblicità

- **Regole di TikTok sulla politica**: la piattaforma non accetta pubblicità politica a pagamento. Un gioco di fantasia non è propaganda, ma il tema può far scattare un controllo. Per questo non compaiono partiti, simboli o persone reali. Va comunque chiesta conferma a TikTok Ads prima di avviare la campagna.
- **Casse e Ruota**: contengono premi casuali. Il pubblico della campagna va impostato in base alla classificazione d'età del gioco.
- **Store**: la chiusura «Scarica» si può usare solo se il gioco è già scaricabile nel Paese della campagna. Per ora le chiusure dicono «Sfida un amico» e «Comincia la carriera».

## 11. Che cosa serve ancora da te

1. **Voce**: attori, voce sintetica con licenza commerciale, oppure nessuna.
2. **CTA**: «Scarica» o «Gioca»? Con quale link, e in quali Paesi? Oggi i video dicono «Sfida un amico» e «Comincia la carriera».
3. **Conferma di TikTok Ads** sul tema politico (§10).
