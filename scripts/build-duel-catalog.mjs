// Generates duel/catalog.generated.js: the weekly activities a party leader can use in a Politicando duel, TAKEN FROM the single-player catalog (src/data/simulation/career-rules.js) with the same
// costs, effects, risks and weekly limits. The Worker cannot import the stamped modules of src/ (?v=), so the duel engine reads this frozen copy; `check-duel-catalog` fails if the copy drifts.
// Usage: node scripts/build-duel-catalog.mjs [--check]
import { writeFile, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { WEEKLY_ACTIVITIES } from '../src/data/simulation/career-rules.js';
export const DUEL_ACTIVITY_IDS = ['cittadini', 'social', 'raccolta', 'dossier', 'preparazione', 'comizio-piazza', 'organizza-impegni', 'riunione-direttivo', 'tesseramento', 'sezione', 'formazione', 'contributo', 'campagna-partito', 'mediazione-correnti', 'disciplina', 'leadership', 'incontro', 'volontariato', 'crowdfunding', 'intervista', 'talk', 'conferenza', 'diretta-domande', 'ascolto', 'associazioni', 'progetto', 'mediazione', 'visita-azienda', 'squadra', 'riunione', 'consultazione-territoriale'];
// The seven activities of the leader of a party that need somebody or something in front (P1): an area of the party, a parliamentary group, a subject. `target` is what the player picks, `needs` the condition of the career
// restated with what a match really has (the engine enforces both: duel-engine.js activityBlock), `later` the consequence that arrives weeks after, as in the career.
const GUIDED = {
  corrente: { target: 'area' }, 'incontro-parlamentare': { target: 'group' }, 'selezione-candidati': { target: 'area', needs: 'lists' }, 'replica-polemica': { needs: 'controversy' },
  'corso-politiche': { target: 'theme' }, 'assegnazione-responsabilita': { needs: 'staff' }, 'pianificazione-campagna': { needs: 'election' }
};
// What a party gains with the vote (ZIP54): the work of its group once it has seats, the questions to a Government led by others, the work of Palazzo Chigi while it holds it. The career asks a seat or the premiership of
// the person; a match has the party instead, so the condition is read from the last national election and from the Government in charge (activityBlock), and each one is checked here against the career's own rule.
const OFFICE = {
  seats: ['aula', 'riunione-gruppo', 'audizione-commissione', 'incontro-vertici-parlamentari', 'incontro-amministratori', 'studio-bilancio', 'diplomazia'],
  opposition: ['interrogazione', 'question-time'],
  government: ['consiglio-ministri', 'conferenza-stampa-governo', 'tavolo-parti-sociali', 'verifica-programma', 'cabina-di-crisi', 'vertice-maggioranza', 'cabina-regia-opere']
};
for (const [needs, ids] of Object.entries(OFFICE)) for (const id of ids) GUIDED[id] = { needs, ...(id === 'diplomazia' ? { target: 'group' } : {}) };
DUEL_ACTIVITY_IDS.push('tour-regione', 'negoziazione-alleati', ...Object.keys(GUIDED));
// `contacts` moves the closeness with a parliamentary group, `sector` the competence on a subject; `standing` (the reputation by circles of the career) and `permanent` (the lasting traces on a country) have no counterpart in a match and are not shown there. `group` is the cohesion of the party in Parliament,
// `groups` the closeness with the other groups, `government` the hold of the majority (duel-engine.js applyOffice).
const EFFECTS = ['stats', 'funds', 'capital', 'org', 'prep', 'party', 'world', 'relations', 'fundsFrom', 'contacts', 'sector', 'standing', 'group', 'groups', 'government', 'permanent'];
const COSTS = ['ap', 'funds', 'capital', 'treasury'];
// What the career asks of the person for an activity, seen from a duel: the leader of a party (founder, secretary, no public office, no seat). An activity whose condition this person cannot meet in the career
// (it needs an administration: «associazioni-imprese») is not in the duel; a condition on a stat (the live interview wants a notoriety of 10) travels with the activity as `minStats` and the engine enforces it.
// Both are CHECKED against the career's own `requires` here: when the career changes a condition, this file stops (npm run duel:catalog).
const LEADER = { party: true, member: true, founder: true, secretary: true, president: false, seat: false, governing: false, role: { party: true, 'party-exec': true, secretary: true }, game: { party: { affiliation: 'founder', rank: 3 }, elections: [{ status: 'open' }] }, office: {}, memory: { bad: 1 }, pollTrend: 0, pollDelta: 0, holds: () => false };
const MIN_STATS = { 'diretta-domande': { notoriety: 10 } };
const HELD = { seats: { seat: true }, opposition: { seat: true, governing: true, inMajority: false }, government: { seat: true, governing: true, inMajority: true, premier: true, minister: true, role: { ...LEADER.role, groupLeader: true } } };
const meets = (a, stats) => { const held = HELD[GUIDED[a.id]?.needs] ?? {}; if (a.requires === undefined) return true; if (typeof a.requires === 'string') return ['party', 'member', ...(held.seat ? ['seat'] : [])].includes(a.requires); try { return Boolean(a.requires({ ...LEADER, ...held, stats })); } catch { return false; } };
for (const id of DUEL_ACTIVITY_IDS) {
  const a = WEEKLY_ACTIVITIES.find(item => item.id === id);
  const need = MIN_STATS[id];
  if (!meets(a, { notoriety: 100, ...(need ?? {}) })) throw new Error(`«${id}»: la carriera chiede una condizione che il capo di un partito non soddisfa: non può stare nel duello.`);
  if (need && (!meets(a, { notoriety: need.notoriety }) || meets(a, { notoriety: need.notoriety - 1 }))) throw new Error(`«${id}»: la soglia di notorietà del duello (${need.notoriety}) non coincide con quella della carriera.`);
  if (!need && !meets(a, { notoriety: 0 })) throw new Error(`«${id}»: la carriera chiede una soglia di statistica che il duello non dichiara (minStats).`);
}
const pick = a => ({ id: a.id, category: a.category, label: a.label, detail: a.detail, cost: a.cost ?? {}, effects: a.effects ?? {}, risk: a.risk ?? null, weekly: a.weekly ?? null, minStats: MIN_STATS[a.id] ?? null, ...(GUIDED[a.id] ? { target: GUIDED[a.id].target ?? null, needs: GUIDED[a.id].needs ?? null, later: a.later ?? null } : {}) });
export const duelCatalog = () => DUEL_ACTIVITY_IDS.map(id => WEEKLY_ACTIVITIES.find(item => item.id === id)).filter(a => a && Object.keys(a.effects ?? {}).every(k => EFFECTS.includes(k)) && Object.keys(a.cost ?? {}).every(k => COSTS.includes(k))).map(pick);
// The AI parties start from the LAST real national poll of the data set (src/data/real/polls.json): real labels and shares, used as the starting point of a SIMULATION (the duel never presents them as a forecast).
const LEANS = { 'Fratelli d’Italia': 0.7, 'Partito Democratico': -0.5, 'Movimento 5 Stelle': -0.25, 'Futuro Nazionale': 0.85, 'Forza Italia': 0.4, 'Alleanza Verdi e Sinistra': -0.8, 'Lega': 0.75 };
const COLORS = { 'Fratelli d’Italia': '#1b3b8c', 'Partito Democratico': '#c8102e', 'Movimento 5 Stelle': '#e8b800', 'Futuro Nazionale': '#5b3a1e', 'Forza Italia': '#2c7be5', 'Alleanza Verdi e Sinistra': '#2e8b57', 'Lega': '#0b7a4b' };
const ABBR = { 'Fratelli d’Italia': 'FdI', 'Partito Democratico': 'PD', 'Movimento 5 Stelle': 'M5S', 'Futuro Nazionale': 'FN', 'Forza Italia': 'FI', 'Alleanza Verdi e Sinistra': 'AVS', 'Lega': 'Lega' };
const polls = createRequire(import.meta.url)('../src/data/real/polls.json');
const lastPoll = [...polls].sort((a, b) => String(a.referenceDate).localeCompare(String(b.referenceDate))).pop();
export const duelBaseline = () => ({ source: lastPoll.id, referenceDate: lastPoll.referenceDate, institute: lastPoll.institute, parties: lastPoll.results.filter(r => LEANS[r.label] !== undefined).map(r => ({ id: `ai-${ABBR[r.label].toLowerCase()}`, name: r.label, abbr: ABBR[r.label], color: COLORS[r.label], lean: LEANS[r.label], share: r.share })) });
const body = `// GENERATED by scripts/build-duel-catalog.mjs from src/data/simulation/career-rules.js: do not edit by hand (npm run duel:catalog).\nexport const DUEL_CATALOG = ${JSON.stringify(duelCatalog(), null, 1)};\n`;
const baselineBody = `// GENERATED by scripts/build-duel-catalog.mjs from src/data/real/polls.json (the last real national poll). Do not edit by hand.\nexport const DUEL_BASELINE = ${JSON.stringify(duelBaseline(), null, 1)};\n`;
const baselineFile = new URL('../duel/baseline.generated.js', import.meta.url);
const file = new URL('../duel/catalog.generated.js', import.meta.url);
if (process.argv.includes('--check')) {
  const current = await readFile(file, 'utf8').catch(() => '');
  const currentBaseline = await readFile(baselineFile, 'utf8').catch(() => '');
  if (current !== body || currentBaseline !== baselineBody) { console.error('duel/catalog.generated.js o duel/baseline.generated.js non coincidono con i dati del gioco: esegui npm run duel:catalog.'); process.exit(1); }
  console.log(`Catalogo del duello coerente con il catalogo della carriera (${duelCatalog().length} attività).`);
} else { await writeFile(file, body); await writeFile(baselineFile, baselineBody); console.log(`duel/catalog.generated.js scritto: ${duelCatalog().length} attività.`); }
