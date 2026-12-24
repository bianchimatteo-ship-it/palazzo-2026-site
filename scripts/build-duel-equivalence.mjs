// Writes docs/multiplayer-duelli-rapidi.md: the matrix of functional equivalence between the classic career and the Multiplayer (duel engine).
// Every one of the weekly activities of the career is listed with where it stands in the Multiplayer and WHY, computed from the career catalog itself (nothing typed by hand).
// Usage: node scripts/build-duel-equivalence.mjs [--check]   (--check fails if the file is stale or an activity has no reason)
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { WEEKLY_ACTIVITIES, ACTIVITY_CATEGORIES } from '../src/data/simulation/career-rules.js';
import { DUEL_CATALOG } from '../duel/catalog.generated.js';
const inDuel = new Set(DUEL_CATALOG.map(a => a.id));
const EFFECTS = ['stats', 'funds', 'capital', 'org', 'prep', 'party', 'world', 'relations', 'fundsFrom'];
const COSTS = ['ap', 'funds', 'capital', 'treasury'];
const ROLE = /office|role\.|premier|seat|governing|president|minister|ministry|europarl|regional|provincial|comune|provincia/;
// Activities whose restriction is decided by the situation of the career outside `requires` (activityRelevant): read there, stated here.
const BY_SITUATION = {
  dissenso: 'è l’attività di un semplice iscritto in dissenso dal vertice: nel Multiplayer chi gioca guida il partito',
  'commissione-consiliare': 'serve un incarico locale (consigliere)', 'mozione-consiliare': 'serve un incarico locale (consigliere)',
  'controllo-servizi-comunali': 'serve un incarico locale (assessore o sindaco)', 'incontro-quartieri': 'serve un incarico locale (assessore o sindaco)',
  'consultazione-popolazione': 'serve un incarico locale (sindaco o assessore)',
  'seduta-consiglio-provinciale': 'serve un incarico provinciale', 'seduta-consiglio-regionale': 'serve un incarico regionale',
  'gestione-ministero': 'serve un incarico di ministro', 'incontro-dirigenti': 'serve un incarico di amministrazione (ministro o assessore)',
  'plenaria-europea': 'serve un incarico di europarlamentare'
};
// caps of the career that a leader of a party in a match never has: an alternative regime (monarchy, dictatorship) or a seat in Parliament (the duel has one assembly and no group work)
const CAP_REASON = { regime: 'è un’attività dei regimi alternativi (monarchia, regime autoritario): il Multiplayer si gioca nella Repubblica', parliament: 'serve un seggio in Parlamento (lavoro di gruppo e d’aula assente nel Multiplayer)' };
function reason(a) {
  if (BY_SITUATION[a.id]) return BY_SITUATION[a.id];
  const caps = a.meta?.caps ?? [];
  const req0 = typeof a.requires === 'function' ? a.requires.toString() : '';
  if (caps.some(cap => cap.startsWith('regime')) || /regimeForm/.test(req0)) return CAP_REASON.regime;
  if (caps.includes('parliament')) return CAP_REASON.parliament;
  const badE = Object.keys(a.effects ?? {}).filter(k => !EFFECTS.includes(k));
  const badC = Object.keys(a.cost ?? {}).filter(k => !COSTS.includes(k));
  const req = typeof a.requires === 'function' ? a.requires.toString() : String(a.requires ?? '');
  const parts = [];
  if (a.local || /office\??\.(comune|provincia|regione)|role\??\.(local|regional|provincial)/.test(req)) parts.push('serve un incarico locale (il capo partito del Multiplayer non ne ha)');
  else if (ROLE.test(req)) parts.push('serve un ruolo istituzionale personale (Europa, Quirinale) assente nel Multiplayer');
  if (badE.length) parts.push(`effetti non modellati dal duello: ${badE.join(', ')}`);
  if (badC.length) parts.push(`costi non modellati: ${badC.join(', ')}`);
  if (a.target && !parts.length) parts.push(`bersaglio «${a.target}» non presente nel duello`);
  if (/elections/.test(req) && !parts.length) parts.push('richiede una elezione in calendario (nel duello l’elezione è una sola, alla fine)');
  return parts.length ? parts.join('; ') : 'non ancora portata nel duello (nessun ostacolo di ruolo: candidata alla prossima estensione)';
}
// THE FIVE ANSWERS asked for every function of the career. The word already used in each table says HOW it is there; the class says WHERE IT STANDS.
export const CLASSES = Object.freeze({ completa: 'Presente e completa', scelta: 'Presente ma differente per scelta progettuale', incompleta: 'Presente ma incompleta', mancante: 'Mancante', fuori: 'Non applicabile al Multiplayer' });
const CLASS_OF = { Equivalente: 'completa', Condivisa: 'completa', Adattata: 'scelta', Parziale: 'incompleta', Mancante: 'mancante', 'Non pertinente': 'fuori', 'Non applicabile': 'fuori', 'Non ancora supportata': 'mancante' };
export const classOf = state => { const key = CLASS_OF[Object.keys(CLASS_OF).find(word => String(state).startsWith(word))]; if (!key) throw new Error(`Stato senza classe: ${state}`); return CLASSES[key]; };
// Making a match and what surrounds it: the same modules of the career, named, so that a reader can check.
const making = [
  ['Creazione del partito', 'Condivisa', 'Stesso modulo della carriera (`ui/career-wizard.js`): nome fino a 60 caratteri, sigla 8, descrizione 240, orientamento, colore, quattro priorità e quattro posizioni. Il server ricontrolla tutto con gli stessi limiti (`PARTY_LIMITS`).'],
  ['Sigla e nome già usati', 'Adattata', 'Il server rifiuta nome o sigla di un partito già in campo e accetta nella sigla solo lettere, numeri e «+»: due partiti confondibili falserebbero sondaggi e scheda.'],
  ['Logo con forme e simboli', 'Condivisa', 'Stesso costruttore e stessi colori (`ui/party-logo.js`).'],
  ['Logo da un file', 'Adattata', 'Stesso editor (ritaglio, zoom, trasparenza, colore dominante). Il server accetta solo PNG, JPEG o WebP fino a 24 KB; l’immagine la vede chi gioca in una partita privata, con gli sconosciuti compare il logo disegnato.'],
  ['Avatar del leader e avatar da foto', 'Condivisa', 'Stesso editor, stessi tratti; la foto resta sul dispositivo e viaggia solo l’avatar illustrato.'],
  ['Partiti reali', 'Condivisa', 'Stesso archivio, stessi filtri, stessi loghi; nessun vantaggio di partenza.'],
  ['Personalizzazioni', 'Condivisa', 'Cornici, sfondi, titoli ed effetto di vittoria indossati nel profilo compaiono anche in partita; solo aspetto.'],
  ['Schede, pulsanti, barra e menu «Altro»', 'Condivisa', 'Stessi componenti (`ui/sections-kit.js`, `ui/visuals.js`) e stessa barra in basso sul telefono, con «indietro» coerente.'],
  ['Scene', 'Adattata', 'Voto, legge in Aula, fiducia e fine della partita hanno i disegni della carriera con i numeri del server, una volta sola per fatto (`ui/mp-scene.js`). Talk show, comizi e vita privata restano alla carriera: in partita ogni attività vale subito, senza una scelta nascosta all’avversario.'],
  ['Chat e reazioni', 'Adattata', 'Solo nel Multiplayer: chat fra amici, quattro reazioni per tutti e altre quattro nel Pass (solo aspetto), blocco e segnalazione.'],
  ['Risultati', 'Adattata', 'Esito, confronto, andamento e momenti decisivi della partita, uguali per i due giocatori; niente bilancio di carriera.'],
  ['Salvataggi e recupero', 'Adattata', 'La partita vive sul server e si riapre da ogni dispositivo; non si caricano salvataggi, che permetterebbero di rigiocare una settimana.']
];
const systems = [
  ['Attività settimanali', 'Adattata', `${DUEL_CATALOG.length} di ${WEEKLY_ACTIVITIES.length}: quelle di un capo partito, del suo gruppo quando ha ottenuto seggi e del Governo quando lo guida, con costi, effetti, rischi e limiti identici (generate dal catalogo della carriera; \`check-duel-career-coherence\`). Le altre dipendono da un incarico personale o da effetti che il duello non ha: la tabella in fondo dà il motivo di ognuna.`],
  ['Ruoli e incarichi', 'Adattata', 'Scelta di progetto: i due giocatori guidano un partito per tutta la partita, così le mosse sono le stesse. I seggi ottenuti aprono il lavoro del gruppo, la fiducia apre quello del Governo; gli incarichi personali in Comuni, Province, Regioni ed Europa restano alla carriera, con le loro attività.'],
  ['Requisiti', 'Equivalente', 'Le soglie di statistica della carriera viaggiano con l’attività (`minStats`) e il generatore si ferma se la carriera le cambia.'],
  ['Istituzioni', 'Adattata', 'Un’assemblea unica con seggi ripartiti (D’Hondt, soglia, premio) per scenario comparabile; non Camera e Senato separati, perché due maggioranze diverse allungherebbero la partita senza aggiungere scelte.'],
  ['Candidature', 'Adattata', 'Liste e candidati per territorio, con costo e qualità; vale quanto nella carriera per l’effetto sul voto.'],
  ['Campagne', 'Adattata', 'Concentrazione su un territorio e un tema, liste per territorio, comizi, manifesti, volontari, contrasto all’avversario e servizi del territorio: ogni voce ha un costo e un effetto sul voto. La carriera ha in più la campagna della propria candidatura personale, che qui non esiste.'],
  ['Elezioni', 'Adattata', 'Nelle partite a durata fissa un’elezione finale, con risultato dai sondaggi e dai territori; nella durata illimitata politiche, regionali e comunali tornano secondo il calendario della partita. Europee e referendum restano alla carriera.'],
  ['Parlamento', 'Adattata', `Un’assemblea con seggi, gruppi da avvicinare e maggioranze. Nella durata illimitata ogni testo passa due settimane in commissione, dove chi lo propone accoglie emendamenti e l’avversario ne presenta uno, prima del voto dell’Aula (\`duel/duel-laws.js\`, \`check-mp-laws\`). Una sola Camera, per scelta.`],
  ['Governo', 'Equivalente (Corsa)', 'Consultazioni, incarico, programma, ministri e fiducia; vittoria solo con Governo e fiducia. Nella durata illimitata il Governo lavora ogni settimana, affronta verifiche di maggioranza e può cadere.'],
  ['Leggi', 'Adattata', 'Commissione, emendamenti, Aula, secondo passaggio quando mancano pochi voti e attuazione in quattro settimane, piena con un proprio Governo o se la si segue. Nelle partite a durata fissa resta la procedura d’urgenza: si vota alla chiusura della settimana, perché l’iter durerebbe più del tempo rimasto. Le pregiudiziali e il voto articolo per articolo restano alla carriera.'],
  ['Diplomazia', 'Non pertinente', 'Nessuna politica estera: gli accordi si fanno con l’altro giocatore e con i gruppi.'],
  ['Finanze', 'Equivalente', 'Fondi personali e tesoreria del partito, costi e rate come nella carriera.'],
  ['Territorio', 'Adattata', `Territori con sondaggi, candidati, campagna e quattro servizi ciascuno (trasporti, asili, rifiuti, assistenza) su cui proporre una soluzione o denunciare un disservizio, con effetti sul voto e sulle comunali (\`duel/duel-services.js\`). I singoli Comuni si amministrano solo nella carriera.`],
  ['Progressione', 'Adattata', 'Statistiche, competenze, capitale politico e collaboratori crescono dentro la partita e finiscono con essa: portarli da una partita all’altra darebbe un vantaggio a chi ha giocato di più. I premi della classifica arrivano a fine stagione e non cambiano nessuna partita.']
];
// The areas asked for with ZIP54, with where each one lives in a match; the ids are read from the catalogue, so a removed activity breaks the generation instead of leaving a false line.
const L = (...ids) => ids.map(id => { const a = DUEL_CATALOG.find(item => item.id === id); if (!a) throw new Error(`Attività assente dal duello: ${id}`); return a.label; }).join('; ');
const areas = [
  ['Correnti e rapporti interni', 'Adattata', `${L('corrente', 'mediazione-correnti', 'disciplina', 'riunione', 'riunione-direttivo', 'leadership')}. Tre aree interne con un valore proprio; nella durata illimitata un congresso ogni 26 settimane.`],
  ['Riunioni, incontri e negoziati', 'Condivisa e adattata', `${L('incontro', 'incontro-parlamentare', 'mediazione', 'negoziazione-alleati', 'diplomazia', 'incontro-vertici-parlamentari', 'tavolo-parti-sociali')}; contatti con gli altri partiti e accordi con l’avversario.`],
  ['Candidati e liste', 'Adattata', `${L('selezione-candidati', 'squadra', 'preparazione')}; un candidato per territorio, con costo e forza.`],
  ['Comitati e responsabili', 'Adattata', `${L('assegnazione-responsabilita', 'formazione', 'sezione')}; incarichi nel partito con nomina, costo, competenza e scadenza al congresso. I comitati di quartiere della carriera sono esclusi: dipendono da un Comune.`],
  ['Campagna, manifestazioni e comunicazione', 'Condivisa', `${L('pianificazione-campagna', 'comizio-piazza', 'tour-regione', 'social', 'campagna-partito', 'volontariato', 'ascolto')}; concentrazione su un territorio e su un tema.`],
  ['Strategie, dichiarazioni, repliche e conferenze stampa', 'Condivisa e adattata', `${L('conferenza', 'intervista', 'talk', 'diretta-domande', 'replica-polemica', 'conferenza-stampa-governo')}; risposta all’evento della settimana e campagna di contrasto.`],
  ['Programma e proposte', 'Adattata', `Priorità scelte all’inizio e rinnovate una volta per legislatura nella durata illimitata (1 giorno, 2 di capitale); riforma quando è l’obiettivo; ${L('verifica-programma', 'interrogazione', 'audizione-commissione')}. Le proposte di legge passano da commissione, Aula e attuazione.`],
  ['Alleanze e trattative', 'Adattata', 'Desistenza, alleanza, sostegno e accordo di Governo fra i due partiti, con scadenza e costo di rottura; vicinanza ai gruppi presenti.'],
  ['Priorità, responsabilità e reputazione', 'Condivisa', `Reputazione, influenza, esperienza e capitale politico con gli stessi effetti; ${L('dossier', 'corso-politiche', 'studio-bilancio', 'organizza-impegni')}.`],
  ['Iniziative sul territorio', 'Adattata', `${L('progetto', 'associazioni', 'visita-azienda', 'consultazione-territoriale')}; ogni settimana una soluzione o una denuncia su un servizio di un territorio. Le opere di un ente restano a chi lo amministra, nella carriera.`]
];
// The status of every activity (P3, matrice delle attività): condivisa = the same activity with identical numbers; adattata = in the Multiplayer with a condition stated in another way
// (a stat threshold of the career travels as `minStats`); non applicabile = the career keeps it for an office or a situation the leader of a party never has in a match;
// non ancora supportata = nothing of the role stops it, but the duel does not model one of its effects, costs or targets yet.
const DUEL = new Map(DUEL_CATALOG.map(a => [a.id, a]));
const ROLE_REASON = /incarico|ruolo istituzionale|semplice iscritto|regimi alternativi|seggio in Parlamento/;
export const STATUS_LABEL = { condivisa: 'Condivisa', adattata: 'Adattata', 'non-applicabile': 'Non applicabile', 'non-supportata': 'Non ancora supportata' };
export function activityStatus(a) {
  if (DUEL.has(a.id)) { const d = DUEL.get(a.id); return d.minStats || d.target || d.needs ? 'adattata' : 'condivisa'; }
  return ROLE_REASON.test(reason(a)) ? 'non-applicabile' : 'non-supportata';
}
const TARGET = { area: 'il bersaglio è una delle tre aree interne del proprio partito, che muovono coesione e tensioni', group: 'il bersaglio è un gruppo del Parlamento della partita: il rapporto personale diventa vicinanza del gruppo, che conta per la maggioranza', theme: 'il bersaglio è un settore: la competenza rende di più le risposte agli eventi e la campagna su quel tema' };
const NEEDS = { lists: 'condizione: le liste aperte, nelle ultime otto settimane prima del voto', controversy: 'condizione: un imprevisto che ha colpito la reputazione la settimana prima, una campagna di contrasto o sondaggi in netto calo', staff: 'condizione: almeno un incarico coperto nel partito', election: 'condizione: un’elezione ancora da tenere', seats: 'condizione: seggi ottenuti alle ultime elezioni politiche (il gruppo è quello del partito); l’appoggio del gruppo diventa coesione', opposition: 'condizione: seggi e un Governo in carica guidato da altri; la stabilità tolta al Governo diventa minore vicinanza dei gruppi che lo sostengono', government: 'condizione: guidare il Governo in carica; stabilità e coalizione diventano vicinanza dei gruppi che lo sostengono, contata alle verifiche di maggioranza' };
const how = a => { const st = activityStatus(a); if (st === 'condivisa') return 'costi, effetti, rischio e limite identici alla carriera'; if (st === 'adattata' && !DUEL.get(a.id).minStats) return `costi, effetti, rischio, limite e seguito della carriera; ${[TARGET[DUEL.get(a.id).target], NEEDS[DUEL.get(a.id).needs]].filter(Boolean).join('; ')}`; if (st === 'adattata') return `costi ed effetti identici; la condizione della carriera viaggia come soglia (${Object.entries(DUEL.get(a.id).minStats).map(([k, v]) => `${k} ${v}`).join(', ')})`; return reason(a); };
const row = a => `| ${a.id} | ${ACTIVITY_CATEGORIES[a.category] ?? a.category} | ${classOf(STATUS_LABEL[activityStatus(a)])} | ${STATUS_LABEL[activityStatus(a)]} | ${how(a)} |`;
const counts = Object.fromEntries(Object.keys(STATUS_LABEL).map(k => [k, WEEKLY_ACTIVITIES.filter(a => activityStatus(a) === k).length]));
// PAGE BY PAGE: every destination of the career menu (SECTIONS of src/ui/app.js) and what a match does with it. The list is checked against the menu, so a new page of the career cannot stay without an answer.
export const PAGES = Object.freeze([
  ['panoramica', 'Condivisa', 'Turno', 'Settimana, risorse, decisioni aperte e avversario: ciò che si può fare adesso, senza la scena della Home.'],
  ['carriera', 'Non pertinente', '—', 'In partita si guida un partito dall’inizio alla fine: non c’è un percorso di incarichi personali.'],
  ['calendario', 'Adattata', 'Turno', 'La settimana e i giorni disponibili sono nel turno; le date fisse della partita (voto, congresso, scadenza) stanno in Elezioni.'],
  ['eventi', 'Condivisa', 'Turno', 'Gli eventi arrivano nel turno come decisioni con scadenza ed effetti veri.'],
  ['vita', 'Non pertinente', '—', 'Affetti, casa e benessere appartengono a una carriera; in partita darebbero solo lavoro senza peso sul risultato.'],
  ['ricompense', 'Non pertinente', '—', 'Regola di equità: premi, casse, Pass e pubblicità non entrano mai in una partita competitiva.'],
  ['multiplayer', 'Condivisa', 'Area Multiplayer', 'È l’area stessa: Gioca, Amici, Partite, Classifica, Profilo.'],
  ['partito', 'Condivisa', 'Partito', 'Coesione, correnti, collaboratori, quote e decisioni interne.'],
  ['persone', 'Adattata', 'Elezioni · Partito', 'Liste e candidati per territorio nella pagina Elezioni, incarichi interni nella pagina Partito.'],
  ['finanze', 'Condivisa', 'Partito', 'Tesoreria e fondi, costi e rate come nella carriera; niente acquisti con denaro vero.'],
  ['partiti-lista', 'Adattata', 'Trattative', 'Gli altri partiti sono interlocutori: vicinanza, accordi e rotture, non schede enciclopediche.'],
  ['elezioni', 'Condivisa', 'Elezioni', 'Calendario, candidature, campagna, risultato.'],
  ['risultati', 'Adattata', 'Elezioni', 'Risultato per territorio della partita, non l’archivio storico.'],
  ['sondaggi', 'Condivisa', 'Sondaggi', 'Andamento settimanale dei partiti e dei territori della partita.'],
  ['parlamento', 'Adattata', 'Parlamento', 'Un’assemblea con emiciclo, gruppi e maggioranze; non due Camere.'],
  ['governo', 'Condivisa', 'Governo', 'Consultazioni, programma, ministri, fiducia e verifiche, quando la modalità li prevede.'],
  ['quirinale', 'Non pertinente', '—', 'Il Colle nella partita è arbitro: dà l’incarico secondo i numeri e non può essere conquistato da un giocatore.'],
  ['leggi', 'Adattata', 'Parlamento', 'Proposte di legge per settore, con commissione, emendamenti, voto dell’Aula e attuazione; la riforma quando è l’obiettivo.'],
  ['attuazione', 'Adattata', 'Parlamento', 'Una legge approvata si attua nei turni successivi e gli effetti arrivano a mano a mano; niente decreti attuativi separati.'],
  ['iniziative', 'Adattata', 'Programma', 'Punti di programma con priorità e consenso, al posto delle iniziative popolari.'],
  ['referendum', 'Non pertinente', '—', 'Raccolta firme e calendario referendario durano più di una partita e non hanno un avversario diretto.'],
  ['societa', 'Adattata', 'Programma · Sondaggi', 'Le priorità del Paese orientano il programma e il consenso; non ci sono pagine separate per ogni gruppo.'],
  ['territori', 'Adattata', 'Elezioni · Sondaggi', 'Territori con sondaggi, liste, campagna e quattro servizi ciascuno; niente amministrazioni locali.'],
  ['paese', 'Adattata', 'Sondaggi', 'Ogni territorio ha quattro servizi che si possono migliorare e che contano per il voto; le opere restano alla carriera.'],
  ['regime', 'Non pertinente', '—', 'Il Multiplayer si gioca nella Repubblica: i regimi alternativi hanno poteri diversi per ruolo e non sarebbero equi.'],
  ['rivoluzione', 'Non pertinente', '—', 'Come l’ordinamento: cambierebbe le regole a partita in corso.'],
  ['diplomazia', 'Non pertinente', '—', 'La politica estera richiede un governo stabile per anni; in partita non sposterebbe il confronto.'],
  ['notizie', 'Adattata', 'Cronaca', 'I fatti pubblici della partita e il diario privato del giocatore.'],
  ['archivio', 'Adattata', 'Cronaca', 'Lo storico della partita settimana per settimana; le partite finite stanno in Partite.'],
  ['politici', 'Non pertinente', '—', 'Le schede dei personaggi servono alla carriera; in partita contano candidati e collaboratori.'],
  ['lab', 'Non pertinente', '—', 'Strumento di prova, mai disponibile in partita.']
]);
const menu = [...(await readFile(new URL('../src/ui/app.js', import.meta.url), 'utf8')).match(/const SECTIONS = Object\.freeze\(\[([\s\S]*?)\n\]\);/)[1].matchAll(/\['([a-z-]+)', '([^']+)'/g)].map(([, id, label]) => [id, label]);
for (const [id] of menu) if (!PAGES.some(item => item[0] === id)) throw new Error(`La pagina «${id}» della carriera è senza risposta nella matrice del Multiplayer.`);
const line = ([name, state, text]) => `| ${name} | ${classOf(state)} | ${state} | ${text} |`;
const body = `<!-- GENERATED by scripts/build-duel-equivalence.mjs: do not edit by hand (node scripts/build-duel-equivalence.mjs). -->
# Duelli rapidi e carriera: che cosa c’è nella plancia breve

Questo documento riguarda solo i duelli rapidi (motore `duel/`). La carriera Multiplayer completa ha tutte le attività e le pagine: `docs/multiplayer-equivalence.md`.

Attività della settimana: ${WEEKLY_ACTIVITIES.length} nella carriera, ${DUEL_CATALOG.length} nel Multiplayer. La differenza non è un errore di esportazione: il Multiplayer mette il giocatore alla guida di un partito: il lavoro del gruppo in Parlamento e quello del Governo si aprono con i seggi e con la fiducia, mentre restano fuori le attività che la carriera riserva a un incarico personale (Comune, Provincia, Regione, Europa, Quirinale), ai regimi alternativi, o che toccano effetti che il duello non modella.

## Dove siamo, in cinque classi

| Classe | Creazione e contorno | Sistemi | Aree | Pagine | Attività |
|---|---|---|---|---|---|
${Object.values(CLASSES).map(name => `| ${name} | ${[making, systems, areas].map(list => list.filter(item => classOf(item[1]) === name).length).join(' | ')} | ${menu.filter(([id]) => classOf(PAGES.find(item => item[0] === id)[1]) === name).length} | ${WEEKLY_ACTIVITIES.filter(a => classOf(STATUS_LABEL[activityStatus(a)]) === name).length} |`).join('\n')}

«Presente ma incompleta» indica ciò che si può ancora ampliare senza cambiare le regole; «Mancante» ciò che servirebbe e non c’è. «Differente per scelta progettuale» non vuol dire uguale alla carriera: la colonna «Come» dice che cosa manca e perché.

## Creazione della partita e contorno

| Funzione | Classe | Stato | Come |
|---|---|---|---|
${making.map(line).join('\n')}

## Sistemi

| Sistema | Classe | Stato | Come |
|---|---|---|---|
${systems.map(line).join('\n')}

## Le funzioni richieste, area per area

| Area | Classe | Stato | Dove si trova nella partita |
|---|---|---|---|
${areas.map(line).join('\n')}

## Pagina per pagina

Condivisa: stesse regole. Adattata: stessa funzione, forma diversa. Non pertinente: resta alla carriera, con il motivo.

| Pagina della carriera | Classe | Stato | Pagina della partita | Motivo |
|---|---|---|---|---|
${menu.map(([id, label]) => { const [, state, where, why] = PAGES.find(item => item[0] === id); return `| ${label} | ${classOf(state)} | ${state} | ${where} | ${why} |`; }).join('\n')}

## Le ${WEEKLY_ACTIVITIES.length} attività

${Object.entries(STATUS_LABEL).map(([k, label]) => `${label}: ${counts[k]}`).join(' · ')}.

| Attività | Categoria | Classe | Stato nel Multiplayer | Motivo / equivalenza |
|---|---|---|---|---|
${WEEKLY_ACTIVITIES.map(row).join('\n')}
`;
const file = new URL('../docs/multiplayer-duelli-rapidi.md', import.meta.url);
if (Object.values(counts).reduce((x, y) => x + y, 0) !== WEEKLY_ACTIVITIES.length) throw new Error('Un’attività della carriera è senza stato nella matrice del Multiplayer.');
if (import.meta.url !== pathToFileURL(process.argv[1]).href) { /* imported: no file written */ } else if (process.argv.includes('--check')) {
  const current = await readFile(file, 'utf8').catch(() => '');
  if (current !== body) { console.error('docs/multiplayer-duelli-rapidi.md non è aggiornato: esegui node scripts/build-duel-equivalence.mjs.'); process.exit(1); }
  console.log(`Matrice di equivalenza aggiornata (${DUEL_CATALOG.length}/${WEEKLY_ACTIVITIES.length} attività nel Multiplayer).`);
} else { await writeFile(file, body); console.log('docs/multiplayer-duelli-rapidi.md scritto.'); }
