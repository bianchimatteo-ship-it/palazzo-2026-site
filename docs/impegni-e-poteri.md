# Impegni, promesse e poteri del ruolo (3/12/2026)

## Principio
Il giocatore può prendere solo gli impegni che il suo incarico gli permette di mantenere. La regola sta nel **motore**, non nell'interfaccia: una scena, una promessa di programma o una chiamata diretta allo store che chiedano un impegno non consentito vengono abbassate o rifiutate dal motore stesso.

## Moduli
- `src/core/powers-rules.js` (puro, senza dipendenze): i dieci tipi di impegno (`realizzazione`, `finanziamento`, `annuncio`, `incarico`, `proposta`, `verifica`, `sostegno`, `partito`, `appuntamento`, `coinvolgimento`), `commitmentGate(profilo, tipo, {area})` → `{allowed, reason, alternative}`, `commitmentVoice` (la stessa intenzione detta con la voce del ruolo, mai un risultato che il ruolo non può dare).
- `src/core/powers.js`: `powerProfile(state)`: dagli incarichi veri (`playerRoles`, istituzioni locali, governo) ricava il livello (cittadino, iscritto, dirigente, segretario, consigliere di opposizione o di maggioranza, assessore con o senza delega, sindaco/presidente di ente, parlamentare di maggioranza o di opposizione, ministro, Presidente del Consiglio, Presidente della Repubblica, eurodeputato) e le aree su cui un esecutivo è competente (competenze dell'ente, delega, dicastero, tutte per il Presidente del Consiglio).
- `src/core/commitments.js`: registro unico **derivato** (nessun dato copiato, nessuna migrazione, nessun effetto di reputazione contato due volte): promesse di programma, impegni presi negli incontri (`game.pending` con `commitment`), storico (`game.commitmentLog`), richieste dei cittadini in carico, impegni degli enti locali; `commitmentAgenda`; `verifyCommitment` sui fatti.

## Matrice (verificata da `npm run check:powers`)
| Ruolo | Decide / finanzia / annuncia | Presenta atti | Chiede verifiche | Affida incarichi |
|---|---|---|---|---|
| Cittadino senza incarichi | no | no | sì (per iscritto) | no |
| Iscritto / dirigente / segretario di partito | no | no | sì | no (il partito sì) |
| Consigliere di opposizione o di maggioranza | no | sì | sì | no |
| Assessore senza delega | no | sì | sì | sì (compiti, non decisioni sui temi) |
| Assessore con delega | solo sui temi della delega | sì | sì | sì |
| Sindaco, presidente di Provincia o Regione | sui temi di competenza dell'ente (la sanità è della Regione) | sì | sì | sì |
| Parlamentare di maggioranza o di opposizione | no | sì | sì | no |
| Ministro | sul proprio dicastero | sì | sì | sì |
| Presidente del Consiglio | su tutti i temi | sì | sì | sì |
| Presidente della Repubblica | no (nomina e promulga, non realizza) | no | sì | no |
| Eurodeputato | no | sì | sì | no |

Un membro della maggioranza può promettere di «portarla a termine con la maggioranza» (la pagina dice che non decide da solo); non promette la realizzazione diretta se è all'opposizione.

## Scene delle attività
Le mosse che implicano potere (`annuncio`, `finanziamento`, tavolo tecnico, affidare l'istruttoria a un ministro) hanno la condizione `govern`; per chi non governa ci sono mosse alternative (`!govern`: annunciare una proposta con una data di deposito, chiedere per iscritto agli uffici). Anche a scena finita `allowedCommitment` abbassa l'impegno (annuncio/finanziamento → proposta → verifica → appuntamento) se il ruolo non lo regge (scene salvate prima, chiamate dirette, ruolo perso nel frattempo).

## Verifica reale
Gli impegni che il giocatore mantiene con un'azione sua sono verificati sui fatti (`verifyCommitment`): un atto presentato sul tema dopo la data dell'impegno (proposta, verifica), una decisione dell'esecutivo (annuncio, finanziamento, realizzazione), un nuovo incontro sul tema (appuntamento). Senza prova scatta **una** proroga di due settimane («in ritardo»), poi «non mantenuto». Il sostegno politico, la richiesta agli uffici e l'impegno verso il partito non hanno un fatto verificabile: restano l'esito probabilistico di prima (`keptChance`).

## Agenda
Carriera › Impegni (e un pulsante nella pagina Programma): aperti con scadenza e prossimo passo (con il pulsante che porta alla schermata giusta), «In ritardo», «In scadenza», storico con l'esito e il motivo, e che cosa il ruolo consente di promettere (con il motivo di ogni rifiuto e l'alternativa).

## Aggiunto il 3/12 (secondo giro)
- **Impegni degli alleati nel registro** (`source: 'alleato'`): le condizioni elettorali delle alleanze del tuo partito (`alliance.terms`) compaiono nell'agenda con la direzione (`verso-di-te`: te lo deve un alleato; `tuo`: lo devi tu), la scadenza, lo stato (aperto, in ritardo, mantenuto, non mantenuto, decaduto) e il prossimo passo. Nessun dato copiato.
- **Promemoria settimanali** (`weeklyCommitmentItems`, `dueReminders(..., { commitments })`): gli impegni degli incontri e degli alleati che scadono entro due settimane o sono in ritardo tornano ogni settimana (una volta per settimana, chiave `id|sett|settimana`, ritmo proprio `reminderLog.lastWeekly`), nella stessa scheda dei promemoria; il pulsante porta a Carriera › Impegni.
- **Verifica per territorio**: un impegno con `territoryId` è mantenuto solo da un atto presentato in quell'ente; senza ente nominato conta l'area, come prima. Le scene lo scrivono quando conoscono l'ente (`scene.territoryId`).
- Test: `npm run check:commitments` (sezioni 4 e 5), `check:promise-reminders`.

## Ancora aperto
Riscrittura di tutti i testi delle scene per ruolo oltre quelle già condizionate (`govern`, `!govern`); gli enti di una scena non sono ancora un dato strutturato in ogni scena, quindi `territoryId` oggi è valorizzato solo dove la scena lo conosce.
