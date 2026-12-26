# Fiducia, affluenza, margine di bilancio ed evasione — valori e regole effettive (2/12/2026)

Tutti i numeri sono **della simulazione** (non dati reali). Questa pagina documenta i valori iniziali, le soglie e le conversioni **prima e dopo** l'intervento: dove una formula è stata cambiata lo dice espressamente; le altre sono rimaste identiche e sono state solo rese leggibili.

## 1. Fiducia nelle istituzioni (`society.trust`, 0–100, `core/society-engine.js`)

| Voce | Valore |
|---|---|
| Valore iniziale | 48 |
| Limiti | 5 – 95 (`TRUST_RULES.floor/ceiling`) |
| Deriva settimanale (invariata) | `0,3 × Δsoddisfazione` + `(stabilità governo − 50) / 400` + ritorno verso 48 + `−0,1` se c'è una procedura europea |
| Ritorno verso la media | prima `0,02 × (48 − fiducia)`; **ora** `0,035 ×` se la fiducia è sotto 40 (si risale un po' più in fretta dal fondo), `0,02` altrimenti |
| Colpi (scandali, bilancio provvisorio −3, deficit −1,5, revisione della spesa, eventi `trust` −0,5…−1,5, crisi) | prima: sottratti per intero, senza tetto; **ora** passano da `adjustTrust` |
| Resilienza ai colpi negativi | **nuova**: il colpo è moltiplicato per `(fiducia − 10)/38`, tra 0,35 e 1 (a 48 pesa per intero, a fiducia bassa pesa meno) |
| Tetto settimanale | **nuovo**: tutti i colpi negativi di una settimana insieme tolgono al massimo 6 punti |
| I guadagni | non si riducono mai |
| Spiegazione | **nuova**: `society.trustHistory` (ultime 16 settimane) con i motivi di ogni variazione (soddisfazione, stabilità, ritorno verso la media, procedura UE, ogni colpo per nome); i motivi sommano alla variazione. Visibile nella pagina «Il Paese» |

Perché: in una tempesta di eventi (tre colpi da −3 a settimana) il vecchio modello toglieva 9 punti a settimana e arrivava al minimo in cinque settimane; ora scende di non più di 6 a settimana, sempre più piano man mano che è bassa, e dopo 24 settimane è comunque bassa (le conseguenze restano). Senza colpi la deriva è invariata: in tre anni senza decisioni la fiducia perde 10–20 punti (misura su sei partite) con cadute massime di circa 2,5 punti a settimana. Test: `npm run check:trust-model` (tempesta, governi stabile/neutro/instabile da 26 e 104 settimane, determinismo).

## 2. Affluenza (`turnoutOf`, `core/campaign-engine.js`)

Prima: somma di base 58 + territorio `(partecipazione − 60) × 0,4` + clima `(umore − 50) × 0,08` + mobilitazione `propria × 1,5 + avversari × 0,8` + calo del ballottaggio −9, **tagliata a 32–82**: il 90% era impossibile.

Ora (`TURNOUT_RULES`): le stesse parti, più larghe nei punti utili, e una **curva** al posto del muro.

| Parte | Regola |
|---|---|
| base | 58 |
| territorio | `(partecipazione − 60) × 0,4` (× 0,5 sotto 60: un territorio poco partecipe pesa di più) |
| clima | `(umore − 50) × 0,08` (× 0,11 sotto 50) |
| mobilitazione | `propria × 1,8 + avversari × 1,1` (organizzazione, volontari, ultimi giorni) |
| apatia | `−(50 − umore)/50 × 10 × (1 − macchina)`: clima freddo e nessuno che mobilita |
| eccezionale | `16 ×` il minimo tra (mobilitazione propria, mobilitazione avversari ×1,4, clima sopra 58, territorio sopra 72), ciascuno normalizzato 0–1: **zero se anche uno solo manca** |
| ballottaggio | `−9 − 6 × (1 − media della mobilitazione)`: il calo è più forte con macchine deboli |

Somma = valore grezzo. Fino a 68 l'affluenza è la somma; oltre 68 ogni punto vale sempre meno (saturazione esponenziale, scala 12) verso il tetto **92** (primo turno) o **84** (ballottaggio). Minimi: 24 (primo turno), 18 (ballottaggio). Una buona giornata ordinaria finisce attorno al 65–75%; il 90% richiede territorio molto partecipe, clima caldo e macchine di tutti che mobilitano insieme. Il risultato elettorale mostra le parti («Perché questa affluenza»). Test: `npm run check:turnout-model`.

## 3. Margine di bilancio (`publicFinance.headroom`, 0–100)

**Non è** la tesoreria del partito né i fondi personali: è lo spazio del bilancio pubblico.

| Voce | Valore (invariato) |
|---|---|
| Iniziale | 60 |
| Margine «normale» | 55; si riavvicina del 2,5% della distanza ogni settimana |
| Crescita | `+0,1` per punto di crescita |
| Deficit | `−0,4` per ogni punto di deficit sopra il 4% |
| Spread | `−(spread − 170) / 450` quando lo spread supera 170 |
| Una misura | impegna `costo × quota`, con quota: deficit 100%, tagli 25%, fondi UE 30% (100% se l'Europa non è affidabile), recupero evasione 45%; è «coperta» solo se il margine è almeno quanto serve |
| Legge di bilancio | `−3 × spesa netta + 24 × gettito + 8` (nuovo anno) |
| Scelte di bilancio / revisione / tavolo sociale | +12 / +10 / +9; revisione `spec.headroom`; tavolo −4 |
| **Nuovo** | `publicFinance.ledger`: ultimi 40 movimenti con il motivo, che sommano alla variazione reale (un limite a 0/100 è una voce a sé). Pannello «Margine di bilancio · perché cambia» nella pagina «Il Paese» e, nell'anteprima della manovra, «Come si calcola il margine di questa manovra» |

Soglie: deficit europeo 3%; sotto 15 di margine nasce il tema «conti pubblici sotto pressione»; una misura finanziata in deficit con margine sotto 25 «eredita più debito». Test: `npm run check:margin-ledger`.

## 4. Lotta all'evasione

Nessuna formula è stata cambiata. La leva «Controlli e sanzioni» (livello 0–3) della legge di bilancio produce, per livello: gettito `0,10` punti di deficit in meno, margine `+2,4`, crescita `−0,015`, umore imprese `−0,6`, umore fragili `+0,3`, giustizia `+0,4` in otto settimane, tempo d'effetto 6 settimane, costo dei controlli 20% di una spesa ordinaria, **40% di probabilità** che il recupero arrivi in ritardo o a metà (allora il deficit sale di `0,03` per livello). Una legge finanziata con il recupero dell'evasione impegna il 45% del margine che servirebbe in deficit. Nell'anteprima della manovra compare ora la scheda «Lotta all'evasione» con questi numeri (`evasionReport`, verificata contro `budgetImpact`).

**Decisione legislativa organica:** valutata e **non** aggiunta come nuovo tipo di legge, perché duplicherebbe la leva «Controlli e sanzioni» e il finanziamento «Recupero dell'evasione», già collegati a margine, deficit, crescita e umori. I tributi locali dipendono dai comuni e non fanno parte di questa leva. Restano aperte, come possibile sviluppo: costi dei controlli espliciti in euro, tempi di riscossione per tributo, rapporti con le imprese come variabile propria.
