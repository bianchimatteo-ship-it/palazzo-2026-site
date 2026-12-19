// Poteri e impegni: la matrice dei 13 ruoli sul motore reale (core/powers.js), costruita da stati con gli incarichi veri.
// Ogni ruolo può prendere solo gli impegni che il suo incarico consente; gli altri vengono rifiutati dal motore (non dalla sola interfaccia) con il motivo e l’alternativa.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const load = path => import(new URL(`../src/${path}?v=${build}`, import.meta.url).href);
const { powerProfile, commitmentGate, commitmentMenu, commitmentVoice, COMMITMENT_TYPE_IDS } = await load('core/powers.js');
const P = await load('core/program-engine.js');
const { AREAS } = P;
const sanita = 'sanita', scuola = AREAS.find(item => !['sanita', 'trasporti'].includes(item.id) && !['economia', 'finanze', 'fisco'].includes(item.id)).id;

const party = { affiliation: 'member', rank: 0, rankTitle: 'Iscritto', currents: [] };
const base = (over = {}) => ({
  game: { party, flags: {}, status: 'active', week: { index: 10 }, promises: [], pending: [], requests: [] }, parliament: null, presidency: null,
  clock: { currentDate: '2027-03-01' }, dataset: { politicians: [] }, career: { playerId: 'p', gameMode: 'realistica' }, local: { institutions: [] }, ...over
});
const inst = (kind, over = {}) => ({ id: `${kind}-1`, kind, status: 'active', name: kind === 'comune' ? 'Comune di Siena' : kind === 'regione' ? 'Regione Toscana' : kind === 'europa' ? 'Parlamento europeo' : 'Provincia di Siena', executive: { leader: 'altro', members: [] }, place: {}, ...over });
const gov = (over = {}) => ({ player: { groupId: 'g1', chamber: 'camera' }, groups: [{ id: 'g1' }], government: { status: 'active', primeMinister: 'altro', coalitionGroupIds: [], supportingGroupIds: [], ministers: [], ...over } });
const roles = {
  cittadino: base({ game: { ...base().game, party: null } }),
  segretario: base({ game: { ...base().game, party: { affiliation: 'founder', rank: 4, rankTitle: 'Segretario', currents: [] } } }),
  consigliereOpposizione: base({ local: { institutions: [inst('comune', { playerSide: 'opposizione' })] } }),
  consigliereMaggioranza: base({ local: { institutions: [inst('comune', { playerInMajority: true })] } }),
  assessoreSenzaDelega: base({ local: { institutions: [inst('comune', { playerRole: 'assessore', playerInMajority: true })] } }),
  assessoreConDelega: base({ local: { institutions: [inst('comune', { playerRole: 'assessore', playerInMajority: true, playerDelega: { portfolio: 'Mobilità', areas: ['trasporti'] } })] } }),
  sindaco: base({ local: { institutions: [inst('comune', { executive: { leader: 'player', members: [] } })] } }),
  presidenteRegione: base({ local: { institutions: [inst('regione', { executive: { leader: 'player', members: [] } })] } }),
  eurodeputato: base({ local: { institutions: [inst('europa')] } }),
  parlamentareOpposizione: base({ parliament: gov({ coalitionGroupIds: ['altro'] }) }),
  parlamentareMaggioranza: base({ parliament: gov({ coalitionGroupIds: ['g1'] }) }),
  ministro: base({ parliament: gov({ coalitionGroupIds: ['g1'], ministers: [{ id: 'm1', portfolio: 'Salute', playerAppointed: true }] }) }),
  premier: base({ parliament: gov({ primeMinister: 'player', coalitionGroupIds: ['g1'] }) }),
  presidenteRepubblica: base({ game: { ...base().game, party: null, flags: { president: true } }, presidency: { incumbent: { kind: 'giocatore', since: '2025-01-01' } }, national: { legislature: { naturalEnd: '2029-01-01' } } })
};
const profile = Object.fromEntries(Object.entries(roles).map(([name, state]) => [name, powerProfile(state)]));
const can = (name, type, area = null) => commitmentGate(profile[name], type, { area }).allowed;

// levels
const levels = { cittadino: 'cittadino', segretario: 'segretario', consigliereOpposizione: 'opposizione-locale', consigliereMaggioranza: 'maggioranza-locale', assessoreSenzaDelega: 'assessore', assessoreConDelega: 'assessore-delega', sindaco: 'capo-esecutivo', presidenteRegione: 'capo-esecutivo', eurodeputato: 'eurodeputato', parlamentareOpposizione: 'parlamentare-opposizione', parlamentareMaggioranza: 'parlamentare-maggioranza', ministro: 'ministro', premier: 'premier', presidenteRepubblica: 'presidente-repubblica' };
for (const [name, level] of Object.entries(levels)) assert.equal(profile[name].level, level, `${name}: livello ${profile[name].level}`);

// who can decide, finance, announce
const decide = ['realizzazione', 'finanziamento', 'annuncio'];
for (const name of ['cittadino', 'segretario', 'consigliereOpposizione', 'consigliereMaggioranza', 'assessoreSenzaDelega', 'eurodeputato', 'parlamentareOpposizione', 'parlamentareMaggioranza', 'presidenteRepubblica'])
  for (const type of decide) assert.equal(can(name, type, scuola), false, `${name} non può prendere «${type}»`);
for (const type of decide) {
  assert.equal(can('sindaco', type, 'trasporti'), true, `il sindaco prende «${type}» su un tema del Comune`);
  assert.equal(can('premier', type, scuola), true, `il Presidente del Consiglio prende «${type}»`);
  assert.equal(can('assessoreConDelega', type, 'trasporti'), true, `l’assessore con delega decide sulla sua delega («${type}»)`);
  assert.equal(can('assessoreConDelega', type, scuola), false, `…ma non su un tema fuori delega («${type}»)`);
  assert.equal(can('ministro', type, sanita), true, `il ministro decide sul suo dicastero («${type}»)`);
  assert.equal(can('ministro', type, scuola), false, `…non su quello di un altro ministro («${type}»)`);
}
assert.equal(can('sindaco', 'finanziamento', sanita), false, 'la sanità è della Regione: il sindaco non la finanzia');
assert.equal(can('presidenteRegione', 'finanziamento', sanita), true, 'il presidente della Regione sì');
// who can present acts, ask checks, assign
for (const name of ['consigliereOpposizione', 'consigliereMaggioranza', 'assessoreConDelega', 'sindaco', 'eurodeputato', 'parlamentareOpposizione', 'parlamentareMaggioranza', 'ministro', 'premier']) assert.equal(can(name, 'proposta'), true, `${name} può presentare un atto`);
assert.equal(can('cittadino', 'proposta'), false, 'un cittadino non presenta atti');
assert.equal(can('cittadino', 'verifica'), true, 'ma può chiedere per iscritto una verifica');
assert.equal(can('cittadino', 'sostegno'), true); assert.equal(can('cittadino', 'appuntamento'), true); assert.equal(can('cittadino', 'coinvolgimento'), true);
assert.equal(can('cittadino', 'partito'), false, 'senza partito non si porta nulla negli organi');
assert.equal(can('segretario', 'partito'), true);
assert.equal(can('segretario', 'incarico'), false, 'il segretario di partito non affida incarichi pubblici');
for (const name of ['sindaco', 'presidenteRegione', 'assessoreConDelega', 'ministro', 'premier']) assert.equal(can(name, 'incarico'), true, `${name} affida incarichi`);
assert.equal(can('assessoreSenzaDelega', 'incarico'), true, 'un assessore sta nell’esecutivo: affida compiti, ma non decide da solo sui temi');
// the President of the Republic names and promulgates, he does not run interventions
assert.equal(profile.presidenteRepubblica.executive, false);

// refusal explains itself and offers an alternative the role can take
for (const name of ['consigliereOpposizione', 'parlamentareOpposizione', 'cittadino', 'eurodeputato', 'assessoreSenzaDelega']) {
  const gate = commitmentGate(profile[name], 'annuncio', { area: scuola });
  assert.ok(gate.reason && gate.alternative, `${name}: motivo e alternativa`);
  assert.equal(commitmentGate(profile[name], gate.alternative, { area: scuola }).allowed, true, `${name}: l’alternativa «${gate.alternative}» è consentita`);
  const voice = commitmentVoice(profile[name], 'annuncio', { subject: 'la scuola' });
  assert.equal(voice.downgraded, true); assert.ok(!/annuncio l’intervento/i.test(voice.text), `${name}: il testo non annuncia un intervento`);
}
assert.ok(/non posso decidere/.test(commitmentVoice(profile.consigliereOpposizione, 'proposta', { subject: 'x' }).text), 'chi propone dice che non decide da solo');
assert.ok(!/autorizzer/i.test(commitmentVoice(profile.cittadino, 'realizzazione', { subject: 'x' }).text));
// the menu lists every commitment with the answer for the role
for (const name of Object.keys(roles)) assert.equal(commitmentMenu(profile[name], { area: scuola }).length, COMMITMENT_TYPE_IDS.length);

// engine level: the programme promises are refused by the engine itself (not only hidden by the page)
const power = name => ({ executive: profile[name].executive && (profile[name].premier || profile[name].executiveAreas.length > 0), areas: profile[name].executiveAreas, seat: profile[name].seat, majority: profile[name].majority, independent: !roles[name].game.party, allies: false });
const make = (name, extra = {}) => P.makePromise({ promises: [] }, { area: scuola, ...extra }, { week: 10, date: '2027-03-01', power: power(name) }).promise;
for (const name of ['consigliereOpposizione', 'parlamentareOpposizione', 'cittadino', 'eurodeputato', 'presidenteRepubblica']) assert.throws(() => make(name, { commitment: 'realizzazione' }), /non puoi prometterne/i, `${name}: la realizzazione è rifiutata dal motore`);
assert.equal(make('sindaco', { area: 'trasporti', commitment: 'realizzazione' }).commitment, 'realizzazione');
assert.equal(make('assessoreConDelega').commitment, 'proposta', 'fuori delega l’assessore, senza scelta, promette una proposta e non la realizzazione');
assert.equal(make('assessoreConDelega', { area: 'trasporti', commitment: 'realizzazione' }).commitment, 'realizzazione');
assert.equal(make('ministro', { area: sanita, commitment: 'realizzazione' }).commitment, 'realizzazione');
assert.equal(make('ministro').commitment, 'proposta', 'il ministro, sul dicastero di un altro, promette una proposta e non la realizzazione');
assert.equal(make('ministro', { area: sanita }).commitment, 'realizzazione', 'sul proprio dicastero promette la realizzazione');
// a member of the majority (an assessore with no delegation, a councillor, an MP) may promise to see it through with the majority: the page says that he does not decide alone
assert.equal(P.promiseFeasibility(power('assessoreSenzaDelega')).label, 'Puoi proporla e votarla con la maggioranza');
assert.equal(make('premier', { commitment: 'realizzazione' }).commitment, 'realizzazione');
console.log('Poteri e impegni verificati su 14 ruoli (13 livelli): decidere, finanziare e annunciare solo con l’esecutivo competente sul tema; atti solo con un seggio; verifiche per tutti; rifiuto spiegato con alternativa; il motore rifiuta le promesse senza potere.');
