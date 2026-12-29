// The catalogue of the weekly activities follows the offices the player holds: an activity of another office is NOT in his catalogue (and a forced call is refused with the reason), the ones of his offices are,
// several offices give the union, and the old saves (no canonical offices, only the plain role flags) keep working. Representative profiles: member, party secretary, councillor, mayor, assessor, provincial and
// regional offices, deputy, group leader, minister, Prime Minister, President of the Republic, MEP.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const v = build ? `?v=${build}` : '?';
const { WEEKLY_ACTIVITIES, ROLE_CAPABILITIES } = await import(`../src/data/simulation/career-rules.js${v}`);
const { capabilitiesOf, activityRelevant, activityProblem } = await import(`../src/core/career-engine.js${v}`);
const { OFFICES } = await import(`../src/data/simulation/office-rules.js${v}`);

// ---- the classification is complete and consistent
for (const id of Object.keys(OFFICES)) assert.ok(ROLE_CAPABILITIES[id], `${id}: ogni carica canonica ha le sue capacità.`);
assert.ok(WEEKLY_ACTIVITIES.every(item => item.meta && Array.isArray(item.meta.caps)), 'Ogni attività porta i suoi metadati (capacità, livelli).');
const everyone = WEEKLY_ACTIVITIES.filter(item => item.meta.common).map(item => item.id);
for (const id of ['ascolto', 'associazioni', 'cittadini', 'social', 'incontro', 'preparazione', 'organizza-impegni', 'volontariato']) assert.ok(everyone.includes(id), `${id}: attività comune.`);

const sit = (held, extra = {}) => ({ held, role: {}, party: true, member: true, founder: false, secretary: false, seat: false, premier: false, minister: false, president: false, game: { party: { rank: 0 } }, ...extra });
const catalog = s => WEEKLY_ACTIVITIES.filter(item => activityRelevant(item, s)).map(item => item.id);
const PM = ['consiglio-ministri', 'cabina-regia-opere', 'tavolo-parti-sociali', 'conferenza-stampa-governo', 'verifica-programma'];
const MEP = ['relazione-commissione-ue', 'intergruppo-europeo', 'bando-europeo-territorio', 'delegazione-bruxelles', 'plenaria-europea'];
const HEAD = ['riunione-giunta', 'gestione-servizi', 'consultazione-popolazione'];
const LOCALCOUNCIL = ['commissione-consiliare', 'mozione-consiliare', 'controllo-servizi-comunali', 'incontro-quartieri'];
const PARL = ['aula', 'interrogazione', 'audizione-commissione', 'riunione-gruppo', 'question-time', 'diplomazia'];
const MIN = ['gestione-ministero'];
const none = (list, ids, who) => { for (const id of ids) assert.ok(!list.includes(id), `${who}: «${id}» non è nel suo catalogo.`); };
const all = (list, ids, who) => { for (const id of ids) assert.ok(list.includes(id), `${who}: «${id}» è nel suo catalogo.`); };

// member with no office: only the common activities and the party's
let c = catalog(sit([]));
all(c, everyone, 'iscritto'); all(c, ['riunione', 'tesseramento'], 'iscritto'); none(c, [...PM, ...MEP, ...HEAD, ...LOCALCOUNCIL, ...PARL, ...MIN, 'sezione', 'disciplina', 'selezione-candidati'], 'iscritto');
// party executive / secretary
c = catalog(sit(['segretario'], { secretary: true, game: { party: { rank: 4 } } })); all(c, ['sezione', 'campagna-partito', 'disciplina', 'selezione-candidati'], 'segretario'); none(c, [...PM, ...HEAD, ...PARL], 'segretario');
// municipal councillor: council and municipal work, NOT the Prime Minister's, the mayor's, the deputy's, the MEP's
c = catalog(sit(['consigliere-comunale'])); all(c, [...LOCALCOUNCIL, 'ispezione-cantiere', 'proposta-alternativa', ...everyone], 'consigliere comunale'); none(c, [...PM, ...MEP, ...HEAD, ...PARL, ...MIN, 'controllo-delega', 'tavolo-regionale', 'incontro-sindaci'], 'consigliere comunale');
// mayor
c = catalog(sit(['sindaco'])); all(c, [...HEAD, 'controllo-servizi-comunali', 'incontro-quartieri'], 'sindaco'); none(c, [...PM, ...MEP, ...PARL, ...MIN, 'controllo-delega'], 'sindaco');
// assessor
c = catalog(sit(['assessore-comunale'])); all(c, ['controllo-delega', 'coordina-progetti', 'controllo-servizi-comunali'], 'assessore'); none(c, [...PM, ...MEP, ...PARL, 'consultazione-popolazione', 'riunione-giunta'], 'assessore');
// province and region
c = catalog(sit(['presidente-provincia'])); all(c, ['incontro-sindaci', 'verifica-strade-scuole', 'seduta-consiglio-provinciale', 'riunione-giunta'], 'presidente di Provincia'); none(c, [...PM, ...MEP, 'tavolo-regionale', ...LOCALCOUNCIL.slice(2)], 'presidente di Provincia');
c = catalog(sit(['consigliere-provinciale'])); all(c, ['seduta-consiglio-provinciale', 'incontro-sindaci'], 'consigliere provinciale'); none(c, ['riunione-giunta', 'tavolo-regionale', ...PM], 'consigliere provinciale');
c = catalog(sit(['presidente-regione'])); all(c, ['tavolo-regionale', 'confronto-territori', 'seduta-consiglio-regionale', 'riunione-giunta'], 'presidente di Regione'); none(c, [...PM, ...MEP, 'incontro-sindaci'], 'presidente di Regione');
c = catalog(sit(['assessore-regionale'])); all(c, ['tavolo-regionale', 'controllo-delega'], 'assessore regionale'); none(c, [...PM, 'riunione-giunta'], 'assessore regionale');
// deputy, group leader
c = catalog(sit(['deputato'], { seat: true, role: { parliamentarian: true } })); all(c, [...PARL.filter(id => id !== 'question-time'), 'studio-bilancio', 'incontro-amministratori'], 'deputato'); none(c, [...PM, ...MEP, ...HEAD, ...MIN], 'deputato');
c = catalog(sit(['deputato', 'capogruppo'], { seat: true })); all(c, ['vertice-maggioranza', 'riunione-gruppo'], 'capogruppo'); none(c, PM, 'capogruppo');
// minister
c = catalog(sit(['deputato', 'ministro'], { seat: true, minister: true })); all(c, [...MIN, 'incontro-dirigenti', ...PARL.slice(0, 3)], 'ministro'); none(c, [...PM, ...MEP, ...HEAD], 'ministro');
// Prime Minister: his own plus those of the minister and the parliamentarian when he also sits
c = catalog(sit(['deputato', 'premier'], { seat: true, premier: true })); all(c, [...PM, ...MIN, ...PARL.slice(0, 3)], 'Presidente del Consiglio'); none(c, [...MEP, ...HEAD, ...LOCALCOUNCIL.slice(0, 2)], 'Presidente del Consiglio');
// MEP
c = catalog(sit(['eurodeputato'], { role: { europarl: true } })); all(c, MEP, 'eurodeputato'); none(c, [...PM, ...HEAD, ...PARL, ...MIN], 'eurodeputato');
// several offices: the union (a mayor who is also a deputy has both catalogues, still nothing of the Government)
c = catalog(sit(['sindaco', 'deputato'], { seat: true })); all(c, [...HEAD, ...PARL.slice(0, 3)], 'sindaco e deputato'); none(c, [...PM, ...MEP], 'sindaco e deputato');
// an old save: no canonical offices, only the plain flags of the role
c = catalog(sit([], { role: { local: true, mayor: true, head: true } })); all(c, [...HEAD], 'vecchio salvataggio (sindaco)'); none(c, [...PM, ...MEP], 'vecchio salvataggio (sindaco)');
c = catalog(sit([], { premier: true, seat: true, minister: true })); all(c, PM, 'vecchio salvataggio (premier)');
// the President of the Republic keeps his own system: no party activity, and none of the others
assert.ok(capabilitiesOf(sit(['presidente-repubblica'], { president: true })).has('president'), 'Presidente della Repubblica riconosciuto.');

// ---- real careers: a forced call of an activity of another office is refused with the reason
for (const [level, label, refused] of [['comunale', 'consigliere comunale', [...PM, ...MEP, 'aula']], ['europeo', 'eurodeputato', [...PM, 'riunione-giunta', 'aula']], ['deputato', 'deputato', [...PM, ...MEP, 'riunione-giunta']]]) {
  const run = await startCareer({ seed: `catalogo-${level}`, level });
  const { store } = run; store.advance(1);
  for (const id of refused) {
    let reason = null; try { store.performWeeklyActivity(id); } catch (error) { reason = error.message; }
    assert.ok(reason, `${label}: «${id}» rifiutata (${reason}).`);
  }
}
console.log('Catalogo per ruolo verificato: iscritto, segretario, consigliere comunale, sindaco, assessore, Provincia, Regione, deputato, capogruppo, ministro, Presidente del Consiglio, Presidente della Repubblica, eurodeputato, più cariche e vecchi salvataggi.');
