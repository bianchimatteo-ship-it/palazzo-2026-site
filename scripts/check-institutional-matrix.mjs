// Matrice di coerenza istituzionale (Fase 2.10): ruolo × potere × evento × attività × dialogo × forma di Stato, letta dai motori veri (nessuna tabella scritta a mano da confrontare con sé stessa).
//   · ufficio → capacità (ROLE_CAPABILITIES) → attività della settimana (activityRelevant) ed eventi riservati (eventRelevant su EVENT_CAPS);
//   · ufficio → livello di potere e impegni che può prendere (powerProfile / commitmentGate, gli stessi stati di check-powers);
//   · ufficio → registro del dialogo atteso (governo / maggioranza / opposizione / nessuno: la verifica sulle carriere vere è check-dialogue-roles);
//   · forma di Stato → pagine assenti, eventi della competizione esclusi, ruoli del regime con capacità proprie (mode-matrix).
// Scrive docs/qa/institutional-matrix.md (generato). Con --check verifica soltanto, senza scrivere.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '';
const load = path => import(new URL(`../src/${path}${v}`, import.meta.url).href);
const { EVENT_CAPS, ROLE_CAPABILITIES, WEEKLY_ACTIVITIES, APPOINTMENTS, CAREER_EVENTS, EVENT_NOT_IN_FORMS } = await load('data/simulation/career-rules.js');
const { DAILY_EVENTS } = await load('data/simulation/daily-events.js');
const { eventRelevant, activityRelevant } = await load('core/career-engine.js');
const { powerProfile, commitmentGate } = await load('core/powers.js');
const { allMatrices } = await load('core/mode-matrix.js');
const CHECK = process.argv.includes('--check');
let checks = 0; const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const EVENTS = [...APPOINTMENTS, ...CAREER_EVENTS, ...DAILY_EVENTS];
const GATED = EVENTS.filter(item => EVENT_CAPS[item.id]);
const sit = held => ({ held, role: {}, party: false, member: false, founder: false, secretary: held.includes('segretario'), seat: ['deputato', 'senatore', 'capogruppo'].some(id => held.includes(id)), premier: held.includes('premier'), minister: ['ministro', 'vicepremier', 'premier'].some(id => held.includes(id)), president: held.includes('presidente-repubblica'), game: { party: { rank: 0 } } });
const specific = activity => (activity.meta?.caps ?? []).length > 0;

// the power profiles of check-powers (same constructed states)
const party = { affiliation: 'member', rank: 0, rankTitle: 'Iscritto', currents: [] };
const base = (over = {}) => ({ game: { party, flags: {}, status: 'active', week: { index: 10 }, promises: [], pending: [], requests: [] }, parliament: null, presidency: null, clock: { currentDate: '2027-03-01' }, dataset: { politicians: [] }, career: { playerId: 'p', gameMode: 'realistica' }, local: { institutions: [] }, ...over });
const inst = (kind, over = {}) => ({ id: `${kind}-1`, kind, status: 'active', name: kind, executive: { leader: 'altro', members: [] }, ...over });
const gov = (over = {}) => ({ player: { groupId: 'g1', chamber: 'camera' }, groups: [{ id: 'g1' }], government: { status: 'active', primeMinister: 'altro', coalitionGroupIds: [], supportingGroupIds: [], ministers: [], ...over } });
const STATES = {
  'consigliere-comunale': base({ local: { institutions: [inst('comune', { playerSide: 'opposizione' })] } }),
  'assessore-comunale': base({ local: { institutions: [inst('comune', { playerRole: 'assessore', playerInMajority: true, playerDelega: { portfolio: 'Mobilità', areas: ['trasporti'] } })] } }),
  sindaco: base({ local: { institutions: [inst('comune', { executive: { leader: 'player', members: [] } })] } }),
  'presidente-regione': base({ local: { institutions: [inst('regione', { executive: { leader: 'player', members: [] } })] } }),
  eurodeputato: base({ local: { institutions: [inst('europa')] } }),
  deputato: base({ parliament: gov({ coalitionGroupIds: ['altro'] }) }),
  ministro: base({ parliament: gov({ coalitionGroupIds: ['g1'], ministers: [{ id: 'm1', portfolio: 'Salute', playerAppointed: true }] }) }),
  premier: base({ parliament: gov({ primeMinister: 'player', coalitionGroupIds: ['g1'] }) }),
  segretario: base({ game: { ...base().game, party: { affiliation: 'founder', rank: 4, rankTitle: 'Segretario', currents: [] } } }),
  'presidente-repubblica': base({ game: { ...base().game, party: null, flags: { president: true } }, presidency: { incumbent: { kind: 'giocatore', since: '2025-01-01' } }, national: { legislature: { naturalEnd: '2029-01-01' } } })
};
const DIALOGUE = { sindaco: 'governo', 'assessore-comunale': 'governo', 'assessore-provinciale': 'governo', 'assessore-regionale': 'governo', 'presidente-provincia': 'governo', 'presidente-regione': 'governo', ministro: 'governo', vicepremier: 'governo', premier: 'governo', sottosegretario: 'governo',
  deputato: 'maggioranza / opposizione', senatore: 'maggioranza / opposizione', capogruppo: 'maggioranza / opposizione', 'consigliere-comunale': 'maggioranza / opposizione', 'capogruppo-consiliare': 'maggioranza / opposizione', 'consigliere-provinciale': 'maggioranza / opposizione', 'consigliere-regionale': 'maggioranza / opposizione',
  eurodeputato: 'nessuno (seggio europeo)', segretario: 'nessuno (ruolo di partito)', 'presidente-repubblica': 'nessuno (garanzia)' };

const NATIONAL_ONLY = Object.entries(EVENT_CAPS).filter(([, caps]) => caps.every(cap => ['parliament', 'government', 'minister', 'premier', 'europarl', 'party-national', 'secretary'].includes(cap))).map(([id]) => id);
const LOCAL_ONLY = Object.entries(EVENT_CAPS).filter(([, caps]) => caps.every(cap => ['council', 'municipal', 'mayor', 'assessor', 'head', 'regional', 'provincial'].includes(cap))).map(([id]) => id);
const LOCAL_OFFICES = Object.entries(ROLE_CAPABILITIES).filter(([, caps]) => caps.some(cap => ['municipal', 'provincial', 'regional'].includes(cap))).map(([id]) => id);
const NATIONAL_OFFICES = ['deputato', 'senatore', 'capogruppo', 'eurodeputato', 'sottosegretario', 'ministro', 'vicepremier', 'premier'];

const rows = [];
for (const [office, caps] of Object.entries(ROLE_CAPABILITIES)) {
  const s = sit([office]);
  const activities = WEEKLY_ACTIVITIES.filter(activity => specific(activity) && activityRelevant(activity, s)).map(activity => activity.id);
  const events = GATED.filter(item => eventRelevant(item, s)).map(item => item.id);
  const state = STATES[office];
  const profile = state ? powerProfile(state) : null;
  const decides = profile ? ['realizzazione', 'finanziamento', 'annuncio'].some(type => commitmentGate(profile, type, { area: office === 'assessore-comunale' ? 'trasporti' : office === 'ministro' ? 'sanita' : office === 'sindaco' ? 'trasporti' : 'sanita' }).allowed) : null;
  rows.push({ office, caps, activities, events, level: profile?.level ?? '—', decides, dialogue: DIALOGUE[office] ?? '—' });
  // coherence rules
  ok(activities.length >= 1, `${office}: almeno un’attività propria del suo incarico.`);
  if (LOCAL_OFFICES.includes(office)) for (const id of NATIONAL_ONLY) ok(!events.includes(id), `${office}: non riceve l’evento nazionale «${id}».`);
  if (NATIONAL_OFFICES.includes(office)) for (const id of LOCAL_ONLY) ok(!events.includes(id), `${office}: non riceve l’evento locale «${id}».`);
  if (office === 'presidente-repubblica') { ok(!events.some(id => EVENT_CAPS[id].some(cap => cap.startsWith('party') || cap === 'secretary')), 'Il Presidente della Repubblica non riceve eventi di partito.'); ok(!activities.some(id => ['consiglio-ministri', 'aula', 'riunione'].includes(id)), 'Il Presidente della Repubblica non ha attività di Governo, d’Aula o di partito.'); }
}
// powers: who decides
const decidesOf = office => rows.find(row => row.office === office).decides;
for (const office of ['sindaco', 'presidente-regione', 'ministro', 'premier', 'assessore-comunale']) ok(decidesOf(office) === true, `${office}: può prendere impegni decisionali nel suo ambito.`);
for (const office of ['consigliere-comunale', 'deputato', 'eurodeputato', 'segretario', 'presidente-repubblica']) ok(decidesOf(office) === false, `${office}: non può prendere impegni decisionali.`);
// the premier's own activities belong to the premier only
const premierOnly = WEEKLY_ACTIVITIES.filter(activity => (activity.meta?.caps ?? []).length === 1 && activity.meta.caps[0] === 'premier').map(activity => activity.id);
ok(premierOnly.length >= 3, 'Attività riservate al Presidente del Consiglio.');
for (const row of rows) if (row.office !== 'premier') ok(!premierOnly.some(id => row.activities.includes(id)), `${row.office}: nessuna attività riservata al Presidente del Consiglio.`);
// every capability that gates an event or an activity is granted by some office or standing
const granted = new Set([...Object.values(ROLE_CAPABILITIES).flat(), 'party', 'party-exec', 'party-regional', 'party-national', 'secretary', 'regime-monarchy', 'regime-authoritarian', 'regime-crisis', 'council-lead']);
for (const caps of [...Object.values(EVENT_CAPS), ...WEEKLY_ACTIVITIES.map(activity => activity.meta?.caps ?? [])]) for (const cap of caps) ok(granted.has(cap), `La capacità «${cap}» è concessa da un incarico o da una posizione.`);
// forms of State
const competition = Object.keys(EVENT_NOT_IN_FORMS);
const forms = allMatrices();
for (const matrix of forms) {
  const noElections = matrix.pagesMissing.includes('elezioni');
  if (noElections) { ok(matrix.pagesMissing.includes('risultati'), `${matrix.scenario}: senza elezioni manca anche la pagina dei risultati.`); ok(competition.every(id => EVENT_NOT_IN_FORMS[id].includes(matrix.form)) || !['monarchia-assoluta', 'dittatura', 'regime-autoritario', 'giunta-militare'].includes(matrix.form), `${matrix.scenario}: gli eventi della competizione elettorale non si estraggono.`); }
  ok(matrix.roles.every(role => Array.isArray(role.caps)), `${matrix.scenario}: ogni ruolo del regime ha le sue capacità.`);
}

// the areas of the audit (elections, confidence, Government, laws, crises, diplomacy, alternative regimes) and the suite that verifies each one on the real engine
const AREAS = [
  ['Elezioni e candidature', 'check-candidacy-eligible, check-coalition-elections, check-primaries-rules'], ['Fiducia e formazione del Governo', 'check-government-formation, check-government'], ['Governo e ministeri', 'check-powers, check-role-activities, check-offices'],
  ['Leggi e attuazione', 'check-laws'], ['Crisi di governo e istituzionali', 'check-quirinale-page, check-role-events'], ['Diplomazia e UE', 'check-diplomacy'], ['Regimi alternativi', 'check-mode-matrix, check-regime'], ['Dialoghi per ruolo', 'check-dialogue-roles, check-dialogue-coherence']
];
const { readdir } = await import('node:fs/promises');
const scripts = new Set(await readdir(new URL('./', import.meta.url)));
const pkg = await readFile(new URL('../package.json', import.meta.url), 'utf8');
const areaRows = AREAS.map(([area, suites]) => [area, suites.split(', ').map(name => `${name}${scripts.has(`${name}.mjs`) ? (pkg.includes(`${name}.mjs`) ? '' : ' (fuori da check:all)') : ' (assente)'}`).join(', ')]);
for (const [area, suites] of areaRows) ok(!suites.includes('(assente)'), `${area}: la suite di verifica esiste (${suites}).`);

const md = ['# Matrice di coerenza istituzionale', '', 'Generata da `scripts/check-institutional-matrix.mjs` dai motori del gioco (career-rules, career-engine, powers, mode-matrix). Non modificare a mano.', '',
  '## Incarico × capacità × potere × attività × eventi × dialogo', '', '| Incarico | Capacità | Livello di potere | Decide (impegni) | Attività proprie | Eventi riservati | Registro del dialogo |', '|---|---|---|---|---|---|---|',
  ...rows.map(row => `| ${row.office} | ${row.caps.join(', ')} | ${row.level} | ${row.decides === null ? 'non misurato' : row.decides ? 'sì' : 'no'} | ${row.activities.length} | ${row.events.length ? row.events.join(', ') : '—'} | ${row.dialogue} |`), '',
  '## Forme di Stato', '', '| Scenario | Forma | Pagine assenti | Ruoli |', '|---|---|---|---|', ...forms.map(m => `| ${m.label} | ${m.form} | ${m.pagesMissing.join(', ') || '—'} | ${m.roles.map(role => role.label).join(', ') || '—'} |`), '',
  '## Aree e suite di verifica', '', '| Area | Suite |', '|---|---|', ...areaRows.map(([a, s]) => `| ${a} | ${s} |`), '',
  `Regole verificate: ${checks}. Eventi solo nazionali: ${NATIONAL_ONLY.length}; solo locali: ${LOCAL_ONLY.length}; eventi della competizione esclusi nei regimi: ${competition.length}.`, ''].join('\n');
if (!CHECK) await writeFile(new URL('../docs/qa/institutional-matrix.md', import.meta.url), md);
console.log(`check-institutional-matrix: PASS (${rows.length} incarichi, ${forms.length} scenari, ${checks} verifiche)`);
