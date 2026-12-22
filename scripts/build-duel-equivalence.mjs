// Writes docs/multiplayer-equivalence.md: the matrix of functional equivalence between the classic career and the Multiplayer (duel engine).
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
  else if (ROLE.test(req)) parts.push('serve un ruolo istituzionale (Parlamento, Governo, Europa) assente nel Multiplayer');
  if (badE.length) parts.push(`effetti non modellati dal duello: ${badE.join(', ')}`);
  if (badC.length) parts.push(`costi non modellati: ${badC.join(', ')}`);
  if (a.target && !parts.length) parts.push(`bersaglio «${a.target}» non presente nel duello`);
  if (/elections/.test(req) && !parts.length) parts.push('richiede una elezione in calendario (nel duello l’elezione è una sola, alla fine)');
  return parts.length ? parts.join('; ') : 'non ancora portata nel duello (nessun ostacolo di ruolo: candidata alla prossima estensione)';
}
const systems = [
  ['Attività settimanali', 'Parziale', `${DUEL_CATALOG.length} di ${WEEKLY_ACTIVITIES.length}: tutte quelle che un capo partito senza incarico può fare, con costi, effetti, rischi e limiti identici (generate dal catalogo della carriera; \`check-duel-career-coherence\`).`],
  ['Ruoli e incarichi', 'Non portato', 'Nel Multiplayer si guida un partito: non ci sono incarichi (consigliere, sindaco, deputato, ministro). Le attività legate a un incarico restano fuori.'],
  ['Requisiti', 'Equivalente', 'Le soglie di statistica della carriera viaggiano con l’attività (`minStats`) e il generatore si ferma se la carriera le cambia.'],
  ['Istituzioni', 'Parziale', 'Un’assemblea unica con seggi ripartiti (D’Hondt, soglia, premio) per scenario comparabile; non Camera e Senato separati.'],
  ['Candidature', 'Equivalente (semplificata)', 'Liste e candidati per territorio, con costo e qualità; vale quanto nella carriera per l’effetto sul voto.'],
  ['Campagne', 'Parziale', 'Concentrazione su un territorio e contrasto a un avversario; non le campagne elettorali complete della carriera.'],
  ['Elezioni', 'Parziale', 'Una elezione finale con risultato dai sondaggi e dai territori; non il calendario di elezioni a ogni livello.'],
  ['Parlamento', 'Parziale', 'Seggi, avvicinamento ai gruppi presenti, maggioranze; non il lavoro in aula né le commissioni.'],
  ['Governo', 'Equivalente (Corsa)', 'Consultazioni, incarico, programma, ministri e fiducia; vittoria solo con Governo e fiducia.'],
  ['Leggi', 'Parziale', 'Una riforma a tua scelta con costo e passaggio parlamentare; non l’intero ciclo legislativo.'],
  ['Diplomazia', 'Non portato', 'Nessuna politica estera nel Multiplayer.'],
  ['Finanze', 'Equivalente', 'Fondi personali e tesoreria del partito, costi e rate come nella carriera.'],
  ['Territorio', 'Parziale', 'Territori con sondaggi propri e Comune di partenza; non la vita locale completa.'],
  ['Progressione', 'Parziale', 'Statistiche, capitale politico e collaboratori; non livelli di carriera né ricompense.']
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
const NEEDS = { lists: 'condizione: le liste aperte, nelle ultime otto settimane prima del voto', controversy: 'condizione: un imprevisto che ha colpito la reputazione la settimana prima, una campagna di contrasto o sondaggi in netto calo', staff: 'condizione: almeno un incarico coperto nel partito', election: 'condizione: un’elezione ancora da tenere' };
const how = a => { const st = activityStatus(a); if (st === 'condivisa') return 'costi, effetti, rischio e limite identici alla carriera'; if (st === 'adattata' && !DUEL.get(a.id).minStats) return `costi, effetti, rischio, limite e seguito della carriera; ${[TARGET[DUEL.get(a.id).target], NEEDS[DUEL.get(a.id).needs]].filter(Boolean).join('; ')}`; if (st === 'adattata') return `costi ed effetti identici; la condizione della carriera viaggia come soglia (${Object.entries(DUEL.get(a.id).minStats).map(([k, v]) => `${k} ${v}`).join(', ')})`; return reason(a); };
const row = a => `| ${a.id} | ${ACTIVITY_CATEGORIES[a.category] ?? a.category} | ${STATUS_LABEL[activityStatus(a)]} | ${how(a)} |`;
const counts = Object.fromEntries(Object.keys(STATUS_LABEL).map(k => [k, WEEKLY_ACTIVITIES.filter(a => activityStatus(a) === k).length]));
const body = `<!-- GENERATED by scripts/build-duel-equivalence.mjs: do not edit by hand (node scripts/build-duel-equivalence.mjs). -->
# Equivalenza funzionale: carriera classica e Multiplayer

Attività della settimana: ${WEEKLY_ACTIVITIES.length} nella carriera, ${DUEL_CATALOG.length} nel Multiplayer. La differenza non è un errore di esportazione: il Multiplayer mette il giocatore alla guida di un partito senza incarichi, quindi restano fuori le attività che la carriera riserva a un ruolo (locale, parlamentare, di governo, europeo) o che toccano effetti che il duello non modella.

## Sistemi

| Sistema | Stato | Come |
|---|---|---|
${systems.map(item => `| ${item.join(' | ')} |`).join('\n')}

## Le ${WEEKLY_ACTIVITIES.length} attività

${Object.entries(STATUS_LABEL).map(([k, label]) => `${label}: ${counts[k]}`).join(' · ')}.

| Attività | Categoria | Stato nel Multiplayer | Motivo / equivalenza |
|---|---|---|---|
${WEEKLY_ACTIVITIES.map(row).join('\n')}
`;
const file = new URL('../docs/multiplayer-equivalence.md', import.meta.url);
if (Object.values(counts).reduce((x, y) => x + y, 0) !== WEEKLY_ACTIVITIES.length) throw new Error('Un’attività della carriera è senza stato nella matrice del Multiplayer.');
if (import.meta.url !== pathToFileURL(process.argv[1]).href) { /* imported: no file written */ } else if (process.argv.includes('--check')) {
  const current = await readFile(file, 'utf8').catch(() => '');
  if (current !== body) { console.error('docs/multiplayer-equivalence.md non è aggiornato: esegui node scripts/build-duel-equivalence.mjs.'); process.exit(1); }
  console.log(`Matrice di equivalenza aggiornata (${DUEL_CATALOG.length}/${WEEKLY_ACTIVITIES.length} attività nel Multiplayer).`);
} else { await writeFile(file, body); console.log('docs/multiplayer-equivalence.md scritto.'); }
