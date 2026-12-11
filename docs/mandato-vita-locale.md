# La vita del mandato (Comune, Provincia, Regione)

Tutto ciò che segue è simulazione (regole del gioco, non fatti). Il codice è in `src/core/local-life-engine.js` (motore puro), `src/data/simulation/local-life.js` (regole e cataloghi), `src/ui/local-life-view.js` e `src/ui/protest-scene.js` (schermate e scena animata), `src/protest.css`.

## Cosa registra ogni istituzione (`inst.life`, additivo)
Soddisfazione dei cittadini (variabile propria, parte dai servizi), debito, entrate per fonte, uscite per decisioni, fotografia del territorio ogni quattro settimane (grafici e «perché»), storico delle decisioni, cause dei cambiamenti, proteste, iniziative dell'opposizione, obiettivi, contatori. Un salvataggio senza `life` viene completato alla prima settimana; il Parlamento europeo non ne ha una.

## Proteste territoriali
- Nascono solo da una causa verificabile: indicatore sotto soglia (sanità solo per la Regione; strade, scuole, trasporti, ambiente, lavoro per i tre livelli; sicurezza e tributi solo per Comune e Regione), cantiere in ritardo oltre otto settimane, impegno non rispettato, aliquote al massimo da settimane, decisione impopolare appena presa.
- Frequenza: soglia di gravità, probabilità variabile (gravità × responsabilità del giocatore), 14 settimane di attesa per causa, 6 settimane tra due proteste, al massimo due aperte, memoria (una protesta ignorata o inasprita rende più probabile la prossima).
- Ogni protesta dice chi protesta, cosa chiede, dove, contro chi, quale indicatore o decisione l'ha provocata, perché proprio ora.
- Sei ambientazioni (piazza e municipio, ospedale, scuola, strada e cantiere, area industriale, nodo dei trasporti), folla da 6 a 48 persone, cartelli, striscione con lo slogan, megafono, ombrelli, meteo, inquadratura diversa. La scena parte dopo la chiusura della settimana (dopo il riepilogo e il pop-up della redazione) e rispetta le animazioni complete / ridotte / disattivate.
- Sette risposte (incontra, ascolta, tavolo, intervento, difendi, prometti, ignora) con costi, esiti e conseguenze su soddisfazione, bilancio, servizi, impegni, reputazione, popolarità, stabilità. Senza risposta in tre settimane la protesta conta come ignorata.

## Decisioni per ruolo
Sindaco / presidente (entrate: tariffe, parcheggi, concessioni, patrimonio, bandi, recupero evasione, mutuo e rientro; servizi; territorio), assessore (azioni sulla delega), consigliere di maggioranza e di opposizione (assemblee, ispezioni, controllo, dossier, accesso agli atti, iniziative di piazza, proposte alternative, trattative). Le competenze restano distinte: una Provincia non ha tributi di peso, un Comune non ha la sanità, una Regione non ha le tariffe comunali.

## Obiettivi del mandato
Tre aperti per volta, diversi per ruolo e livello, misurati sui dati reali (soddisfazione, servizi, opere concluse, debito, entrate, impegni, atti approvati, contatori), con scadenza; premio o penalità su reputazione e giudizio del mandato (`mandateRecord`).

## Opposizione
I gruppi non giocanti depositano interrogazioni urgenti, richieste di verifica, contestazioni, iniziative di piazza, dossier ed emendamenti, in base a problemi reali, peso e coesione dei gruppi, pressione, andamento del mandato, con un «umore» che varia frequenza e intensità. Chi governa risponde (rispondi, trattativa, difendi, compromesso, ignora); chi è all'opposizione può unirsi o prendere l'iniziativa.

## Cruscotto delle conseguenze
KPI (soddisfazione, servizi, disponibilità, entrate, uscite, debito, opere, impegni), tabella inizio/oggi/variazione con il perché, grafici temporali, storico delle decisioni con gli effetti, suggerimenti dai dati reali.

## Finanze
Ventidue attività di tesoreria in sette famiglie (tesseramento e rinnovi, eventi sul territorio, sostenitori, pubblicazioni e formazione, comunicazione e digitale, contributi simulati, lavoro), con costo, tempi, requisiti (notorietà, beni, partito), probabilità, esito economico e politico, rischi; nuovi investimenti (sedi e strutture, strumenti, personale, organizzazione), nuove spese ricorrenti e straordinarie; pagina con riepilogo colorato (entrate, uscite, investimenti, debiti, riserve), storico e previsione a 12 settimane, consigli dai numeri reali.

## Coalizioni
Una scheda per ogni tipo di elezione (comunali, provinciali, regionali, politiche, europee) nella pagina dell'alleanza: stato della registrazione, partiti che approvano, peso e coesione, quote di candidature, programma comune, storico, rotture. Le alleanze generali non sono coalizioni elettorali: si registrano e si approvano per la singola elezione (`check-coalition-elections`).

## Controlli
`check-local-life`, `check-local-life-ui` (store + browser), `check-finance-activities`, oltre a quelli esistenti (`check-local*`, `check-mandates`, `check-protests`, `check-alliance-*`, `check-finance*`).
