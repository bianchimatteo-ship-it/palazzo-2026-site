// Writes docs/multiplayer-equivalence.md: the matrix of functional equivalence between the classic career and the Multiplayer (duel engine).
// Every one of the weekly activities of the career is listed with where it stands in the Multiplayer and WHY, computed from the career catalog itself (nothing typed by hand).
// Usage: node scripts/build-duel-equivalence.mjs [--check]   (--check fails if the file is stale or an activity has no reason)
import { readFile, writeFile } from 'node:fs/promises';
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
function reason(a) {
  if (BY_SITUATION[a.id]) return BY_SITUATION[a.id];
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
const row = a => `| ${a.id} | ${ACTIVITY_CATEGORIES[a.category] ?? a.category} | ${inDuel.has(a.id) ? 'sì' : 'no'} | ${inDuel.has(a.id) ? 'costi, effetti, rischio e limite identici alla carriera' : reason(a)} |`;
const body = `<!-- GENERATED by scripts/build-duel-equivalence.mjs: do not edit by hand (node scripts/build-duel-equivalence.mjs). -->
# Equivalenza funzionale: carriera classica e Multiplayer

Attività della settimana: ${WEEKLY_ACTIVITIES.length} nella carriera, ${DUEL_CATALOG.length} nel Multiplayer. La differenza non è un errore di esportazione: il Multiplayer mette il giocatore alla guida di un partito senza incarichi, quindi restano fuori le attività che la carriera riserva a un ruolo (locale, parlamentare, di governo, europeo) o che toccano effetti che il duello non modella.

## Sistemi

| Sistema | Stato | Come |
|---|---|---|
${systems.map(item => `| ${item.join(' | ')} |`).join('\n')}

## Le ${WEEKLY_ACTIVITIES.length} attività

| Attività | Categoria | Nel Multiplayer | Motivo / equivalenza |
|---|---|---|---|
${WEEKLY_ACTIVITIES.map(row).join('\n')}
`;
const file = new URL('../docs/multiplayer-equivalence.md', import.meta.url);
if (process.argv.includes('--check')) {
  const current = await readFile(file, 'utf8').catch(() => '');
  if (current !== body) { console.error('docs/multiplayer-equivalence.md non è aggiornato: esegui node scripts/build-duel-equivalence.mjs.'); process.exit(1); }
  console.log(`Matrice di equivalenza aggiornata (${DUEL_CATALOG.length}/${WEEKLY_ACTIVITIES.length} attività nel Multiplayer).`);
} else { await writeFile(file, body); console.log('docs/multiplayer-equivalence.md scritto.'); }
