# Matrice di coerenza istituzionale

Generata da `scripts/check-institutional-matrix.mjs` dai motori del gioco (career-rules, career-engine, powers, mode-matrix). Non modificare a mano.

## Incarico × capacità × potere × attività × eventi × dialogo

| Incarico | Capacità | Livello di potere | Decide (impegni) | Attività proprie | Eventi riservati | Registro del dialogo |
|---|---|---|---|---|---|---|
| consigliere-comunale | municipal, council | opposizione-locale | no | 12 | bilancio-comunale, costo-vita, consiglio-turbolento, ambulanti-protesta, festa-patronale | maggioranza / opposizione |
| capogruppo-consiliare | municipal, council, council-lead | — | non misurato | 12 | bilancio-comunale, costo-vita, consiglio-turbolento, ambulanti-protesta, festa-patronale | maggioranza / opposizione |
| assessore-comunale | municipal, assessor | assessore-delega | sì | 9 | bilancio-comunale, banca-territorio, costo-vita, ambulanti-protesta, festa-patronale, delega-sotto-attacco, delega-risultato | governo |
| sindaco | municipal, mayor, head | capo-esecutivo | sì | 12 | crisi-energetica, ondata-sbarchi, attacco-informatico, bilancio-comunale, banca-territorio, inchiesta-appalti, costo-vita, ambulanti-protesta, giunta-spaccata, ordinanza-tar, festa-patronale | governo |
| consigliere-provinciale | provincial, council | — | non misurato | 14 | crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, costo-vita, consiglio-turbolento | maggioranza / opposizione |
| assessore-provinciale | provincial, assessor | — | non misurato | 11 | crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, costo-vita, delega-sotto-attacco, delega-risultato | governo |
| presidente-provincia | provincial, head | — | non misurato | 12 | crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, inchiesta-appalti, costo-vita | governo |
| consigliere-regionale | regional, council | — | non misurato | 17 | crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, inchiesta-appalti, costo-vita, consiglio-turbolento | maggioranza / opposizione |
| assessore-regionale | regional, assessor | — | non misurato | 14 | crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, inchiesta-appalti, costo-vita, delega-sotto-attacco, delega-risultato | governo |
| presidente-regione | regional, head | capo-esecutivo | sì | 15 | crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, inchiesta-appalti, costo-vita | governo |
| deputato | parliament | parlamentare-opposizione | no | 11 | tensione-maggioranza, franchi-tiratori, crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, costo-vita, testo-fermo-in-commissione, tiratore-sospetto, vertice-maggioranza, governo-cala, rimpasto-voci, decreto-contestato, lettera-europa | maggioranza / opposizione |
| senatore | parliament | — | non misurato | 11 | tensione-maggioranza, franchi-tiratori, crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, costo-vita, testo-fermo-in-commissione, tiratore-sospetto, vertice-maggioranza, governo-cala, rimpasto-voci, decreto-contestato, lettera-europa | maggioranza / opposizione |
| capogruppo | parliament, group-leader | — | non misurato | 11 | tensione-maggioranza, franchi-tiratori, crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, costo-vita, testo-fermo-in-commissione, tiratore-sospetto, vertice-maggioranza, governo-cala, rimpasto-voci, decreto-contestato, lettera-europa | maggioranza / opposizione |
| eurodeputato | europarl | eurodeputato | no | 7 | tensione-maggioranza, franchi-tiratori, crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, costo-vita, tiratore-sospetto, vertice-maggioranza, governo-cala, rimpasto-voci, decreto-contestato, lettera-europa | nessuno (seggio europeo) |
| sottosegretario | government | — | non misurato | 2 | tensione-maggioranza, franchi-tiratori, crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, costo-vita, tiratore-sospetto, vertice-maggioranza, governo-cala, rimpasto-voci, decreto-contestato, lettera-europa | governo |
| ministro | government, minister | ministro | sì | 5 | tensione-maggioranza, franchi-tiratori, crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, costo-vita, dossier-ministero-in-ritardo, tiratore-sospetto, vertice-maggioranza, governo-cala, rimpasto-voci, decreto-contestato, lettera-europa | governo |
| vicepremier | government, minister, deputy-premier | — | non misurato | 5 | tensione-maggioranza, franchi-tiratori, crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, costo-vita, dossier-ministero-in-ritardo, tiratore-sospetto, vertice-maggioranza, governo-cala, rimpasto-voci, decreto-contestato, lettera-europa | governo |
| premier | government, minister, premier | premier | sì | 11 | tensione-maggioranza, franchi-tiratori, crisi-energetica, ondata-sbarchi, attacco-informatico, banca-territorio, costo-vita, dossier-ministero-in-ritardo, tiratore-sospetto, vertice-maggioranza, governo-cala, rimpasto-voci, decreto-contestato, lettera-europa | governo |
| segretario | party, party-exec, party-regional, party-national, secretary | segretario | no | 18 | tensione-maggioranza, fronda-parlamentari, sfiducia-interna, franchi-tiratori, crisi-energetica, ondata-sbarchi, attacco-informatico, corteggiamento-poli, banca-territorio, costo-vita, scontro-nomina-interna, ultimatum-alleato, direzione-convocata, donatore-partito, scuola-quadri, tiratore-sospetto, vertice-maggioranza, governo-cala, rimpasto-voci, decreto-contestato, lettera-europa, responsabili-liste, tavolo-coalizione | nessuno (ruolo di partito) |
| presidente-repubblica | president | presidente-repubblica | no | 1 | — | nessuno (garanzia) |

## Forme di Stato

| Scenario | Forma | Pagine assenti | Ruoli |
|---|---|---|---|
| Monarchia costituzionale | monarchia-costituzionale | — | Dirigente di partito, Sovrano, Erede al trono, Consigliere della Corona, Oppositore |
| Monarchia assoluta | monarchia-assoluta | partito, trattative, partiti-lista, sondaggi, elezioni, risultati, leggi, attuazione, iniziative, referendum | Sovrano, Erede al trono, Consigliere della Corona, Oppositore |
| Dittatura | dittatura | partito, trattative, partiti-lista, sondaggi, elezioni, risultati, leggi, attuazione, iniziative, referendum | Vertice del regime, Gerarca dell’apparato, Oppositore |
| Regime autoritario | regime-autoritario | partito, trattative, partiti-lista, sondaggi, leggi, attuazione, iniziative, referendum | Vertice del regime, Dirigente del partito di regime, Oppositore |
| Crisi di regime e colpo di Stato | repubblica-in-crisi | — | Parlamentare, Presidente della Repubblica, Ufficiale dei comandi, Oppositore |

## Aree e suite di verifica

| Area | Suite |
|---|---|
| Elezioni e candidature | check-candidacy-eligible (fuori da check:all), check-coalition-elections, check-primaries-rules |
| Fiducia e formazione del Governo | check-government-formation, check-government |
| Governo e ministeri | check-powers, check-role-activities, check-offices |
| Leggi e attuazione | check-laws |
| Crisi di governo e istituzionali | check-quirinale-page, check-role-events (fuori da check:all) |
| Diplomazia e UE | check-diplomacy |
| Regimi alternativi | check-mode-matrix, check-regime |
| Dialoghi per ruolo | check-dialogue-roles, check-dialogue-coherence |

Regole verificate: 551. Eventi solo nazionali: 17; solo locali: 9; eventi della competizione esclusi nei regimi: 38.
