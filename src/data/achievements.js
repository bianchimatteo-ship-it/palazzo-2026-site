// THE ACHIEVEMENTS («Traguardi») of the account: stable ids, a version, thresholds and tiers, and the FACTS of a career that prove them. Shared by the Worker (which decides, from the career kept online) and by the page.
// Every condition is a number read from what is written in the save (offices held, elections, acts, works, treaties…) or, for the Multiplayer, from the tables of the matches. None looks at the ideology, at which party
// or at how a vote was cast. A definition whose meaning changes gets a new `version`; an id is never used again for something else.
//   scope «carriera»: the best single career counts. scope «account»: the sum over all the careers of the account (or the matches).
export const ACHIEVEMENTS_VERSION = 1;
export const TIERS = Object.freeze(['Bronzo', 'Argento', 'Oro', 'Platino']);
export const CATEGORIES = Object.freeze([
  ['incarichi', 'Incarichi e ruoli', 'badge'], ['elezioni', 'Elezioni e candidature', 'ballot'], ['partito', 'Partito e organizzazione', 'flag'], ['governo', 'Governo e maggioranze', 'columns'], ['parlamento', 'Parlamento e consigli', 'hemicycle'],
  ['leggi', 'Leggi e riforme', 'book'], ['territorio', 'Territorio e amministrazioni', 'map'], ['diplomazia', 'Diplomazia', 'globe'], ['vita', 'Vita personale ed equilibrio', 'heart'], ['multiplayer', 'Multiplayer', 'duel']
]);
const A = (id, category, scope, metric, steps, name, text, title) => Object.freeze({ id, category, scope, metric, steps: Object.freeze(steps), name, text, title, version: 1 });
// `text` holds «#», the threshold of the tier. `title` is the title of the profile given by the silver tier.
export const ACHIEVEMENTS = Object.freeze([
  A('cursus', 'incarichi', 'account', 'offices', [1, 2, 4, 7], 'Cursus honorum', 'Ricopri # incarichi pubblici diversi', 'Servitore delle istituzioni'),
  A('servizio', 'incarichi', 'carriera', 'serviceWeeks', [26, 104, 260, 520], 'Anni di servizio', 'Resta in carica per # settimane in una sola carriera', 'Veterano delle istituzioni'),
  A('eletto', 'elezioni', 'account', 'wins', [1, 3, 6, 12], 'La fiducia degli elettori', 'Vinci # mandati nelle urne', 'Eletto dal popolo'),
  A('candidato', 'elezioni', 'account', 'campaigns', [1, 4, 9, 18], 'Sulla scheda', 'Porta a termine # campagne elettorali', 'Instancabile candidato'),
  A('dirigente', 'partito', 'carriera', 'partyRank', [1, 2, 4, 5], 'La scala del partito', 'Raggiungi il grado # nell’organizzazione di un partito', 'Dirigente di partito'),
  A('radicamento', 'partito', 'carriera', 'sections', [5, 15, 30, 50], 'Radicamento', 'Porta il partito a # sedi attive sul territorio', 'Costruttore di comunità'),
  A('esecutivo', 'governo', 'account', 'executiveWeeks', [12, 52, 156, 320], 'Responsabilità di governo', 'Governa per # settimane un ente o un ministero', 'Persona di governo'),
  A('maggioranza', 'governo', 'account', 'majorities', [1, 2, 4, 8], 'In maggioranza', 'Fai parte di # maggioranze', 'Tessitore di maggioranze'),
  A('aula', 'parlamento', 'account', 'assemblyVotes', [5, 25, 80, 200], 'Presente in Aula', 'Esprimi # voti in un consiglio o in Parlamento', 'Voce dell’Aula'),
  A('banchi', 'parlamento', 'account', 'seats', [1, 2, 4, 7], 'Sui banchi', 'Siedi in # legislature o consiliature', 'Decano dell’assemblea'),
  A('proposte', 'leggi', 'account', 'proposals', [1, 6, 18, 40], 'Penna del legislatore', 'Presenta # proposte di legge o atti locali', 'Penna del legislatore'),
  A('leggi', 'leggi', 'account', 'approved', [1, 4, 10, 24], 'Leggi che restano', 'Fai approvare # tue proposte', 'Riformatore'),
  A('opere', 'territorio', 'account', 'works', [1, 5, 12, 25], 'Cantieri conclusi', 'Vedi concluse # opere pubbliche nei tuoi enti', 'Costruttore'),
  A('promesse', 'territorio', 'account', 'promises', [1, 5, 12, 25], 'Parola mantenuta', 'Mantieni # impegni presi con i cittadini', 'Persona di parola'),
  A('trattati', 'diplomazia', 'account', 'treaties', [1, 3, 6, 10], 'Firma internazionale', 'Porta alla firma # trattati', 'Diplomatico'),
  A('relazioni', 'diplomazia', 'carriera', 'allies', [1, 3, 5, 8], 'Reti di fiducia', 'Tieni rapporti solidi con # Paesi', 'Ambasciatore'),
  A('equilibrio', 'vita', 'carriera', 'balanceWeeks', [8, 26, 78, 156], 'Vita in equilibrio', 'Tieni accesa la vita personale per # settimane con salute e famiglia in buono stato', 'Persona in equilibrio'),
  A('decisioni', 'vita', 'account', 'decisions', [25, 120, 400, 1000], 'Decidere ogni giorno', 'Prendi # decisioni di persona', 'Mente lucida'),
  A('partite', 'multiplayer', 'account', 'mpCompleted', [1, 10, 30, 80], 'Avversari leali', 'Concludi # partite Multiplayer', 'Avversario leale'),
  A('sfide', 'multiplayer', 'account', 'mpWon', [1, 5, 15, 40], 'Sfide vinte', 'Vinci # partite Multiplayer', 'Stratega')
]);
export const ACHIEVEMENT_BY_ID = Object.freeze(Object.fromEntries(ACHIEVEMENTS.map(item => [item.id, item])));
// What a tier gives. Bronze: the badge and a small voucher. Silver: the title. Gold: the gold badge and a voucher. Platinum: the frame of the category. Vouchers go to the Reward Center, never to a career by themselves.
export const TIER_VOUCHERS = Object.freeze({ 0: { options: [{ type: 'funds', amount: 250 }] }, 2: { choose: true, options: [{ type: 'funds', amount: 500 }, { type: 'capital', amount: 4 }, { type: 'prep', amount: 4 }] } });
export const badgeId = (id, tier) => `badge-${id}-${tier + 1}`;
export const titleId = id => `title-${id}`;
export const frameId = category => `frame-${category}`;
export function tierItems(def, tier) { return tier === 0 ? [badgeId(def.id, 0)] : tier === 1 ? [badgeId(def.id, 1), titleId(def.id)] : tier === 2 ? [badgeId(def.id, 2)] : [badgeId(def.id, 3), frameId(def.category)]; }

// ---------- the facts of a career ----------
const list = value => (Array.isArray(value) ? value : []);
const num = value => (Number.isFinite(Number(value)) ? Number(value) : 0);
const DAY = 86_400_000;
const stamp = date => { const n = Date.parse(`${String(date ?? '').slice(0, 10)}T12:00:00Z`); return Number.isFinite(n) ? n : null; };
// weeks covered by a set of intervals, once (two offices held together do not count twice)
function coveredWeeks(spans) {
  let total = 0, end = -Infinity;
  for (const [from, to] of spans.filter(([a, b]) => a != null && b != null && b > a).sort((a, b) => a[0] - b[0])) { const start = Math.max(from, end); if (to > start) { total += to - start; end = to; } }
  return Math.floor(total / (7 * DAY));
}
const EXECUTIVE = /ministro|ministra|presidente del consiglio|sindac|assessor|presidente (di|della|del) (regione|provincia|municipio)|sottosegretari/i;
const baseTitle = title => String(title ?? '').replace(/\s*\([^)]*\)\s*$/g, '').replace(/\s*·.*$/, '').trim().toLowerCase();
export const METRICS = Object.freeze(['offices', 'serviceWeeks', 'wins', 'campaigns', 'partyRank', 'sections', 'executiveWeeks', 'majorities', 'assemblyVotes', 'seats', 'proposals', 'approved', 'works', 'promises', 'treaties', 'allies', 'balanceWeeks', 'decisions', 'weeks', 'winsLocal', 'winsMid', 'winsNational', 'terms']);
// Everything is counted from what the save proves; lists the game keeps short can only undercount (the stored value never goes down: mergeMetrics keeps the highest).
export function careerMetrics(state) {
  const game = state?.game, career = state?.career;
  if (!game || !career?.id) return null;
  const now = stamp(state.clock?.currentDate), mine = list(state.dataset?.offices).filter(item => item.politicianId === career.playerId && item.level !== 'partito');
  const spans = items => items.map(item => [stamp(item.startDate), item.endDate ? stamp(item.endDate) : now]);
  const institutions = list(state.local?.institutions), parliament = state.parliament ?? {};
  const localActs = institutions.flatMap(inst => [...list(inst.acts), ...list(inst.archive)]);
  const votedLocal = localActs.filter(act => act.vote?.playerChoice || list(act.votes).some(vote => vote.playerChoice)).length;
  const laws = [...list(parliament.laws), ...list(parliament.lawArchive)];
  const unique = new Map(laws.map(law => [law.lawId ?? law.id, law]));
  const votedLaws = laws.filter(law => law.playerVote || law.votes?.playerChoice || list(law.votes).some(vote => vote?.playerChoice || vote?.playerVote)).length;
  const ownLocal = localActs.filter(act => act.sponsor?.kind === 'player' || act.kind === 'player' || act.byPlayer === true);
  const ownLaws = [...unique.values()].filter(law => !law.sponsor);
  const history = list(career.parliamentHistory);
  const proposed = Math.max(ownLaws.length, history.filter(item => item.type === 'legge-proposta').length);
  const won = level => list(career.electionHistory).filter(item => item.personalMandate === true && level.test(String(item.electionType ?? '').toLowerCase())).length;
  const org = game.party?.org ?? null, diplomacy = state.diplomacy ?? null, personal = state.personal ?? null;
  const rank = game.party ? (game.party.affiliation === 'founder' ? 5 : Math.min(5, num(game.party.rank))) : 0;
  const healthy = personal?.enabled && num(personal.health) >= 55 && num(personal.family) >= 50 && num(personal.stress) <= 60;
  return {
    lineage: [career.createdAt, career.playerId].filter(Boolean).join('|').slice(0, 160) || career.id,
    weeks: num(game.week?.index), offices: new Set(mine.map(item => baseTitle(item.title)).filter(Boolean)).size, serviceWeeks: coveredWeeks(spans(mine)),
    wins: list(career.electionHistory).filter(item => item.personalMandate === true).length, campaigns: list(career.electionHistory).length,
    partyRank: rank, sections: org ? list(org.committees).filter(item => !['chiuso', 'chiusa', 'inattivo'].includes(item.status)).length || list(org.sections).length : 0,
    executiveWeeks: coveredWeeks(spans(mine.filter(item => EXECUTIVE.test(item.title)))),
    majorities: institutions.filter(inst => inst.playerSide === 'maggioranza').length + mine.filter(item => /ministr|presidente del consiglio/i.test(item.title)).length,
    assemblyVotes: votedLocal + votedLaws, seats: institutions.filter(inst => inst.playerRole).length + list(parliament.pastMandates).length + (mine.some(item => !item.endDate && /deputat|senator/i.test(item.title)) ? 1 : 0),
    proposals: proposed + ownLocal.length, approved: ownLaws.filter(law => law.stage === 'approved' || law.status === 'approvata').length + ownLocal.filter(act => act.stage === 'approvato').length,
    works: institutions.reduce((sum, inst) => sum + num(inst.worksRecord?.completed), 0), promises: list(game.promises).filter(item => item.status === 'kept').length,
    treaties: list(diplomacy?.treaties).filter(item => ['firmato', 'ratificato', 'scaduto'].includes(item.status)).length,
    allies: diplomacy?.countries ? Object.values(diplomacy.countries).filter(item => num(item?.trust ?? item?.relation) >= 65).length : 0,
    balanceWeeks: healthy && stamp(personal.since) != null && now != null ? Math.max(0, Math.floor((now - stamp(personal.since)) / (7 * DAY))) : 0,
    decisions: num(game.record?.decisions?.made),
    // for the Pass: the mandates won at the polls by level, and the public offices held to the end (half a year at least)
    winsLocal: won(/comunal|municip/), winsMid: won(/provincial|regional/), winsNational: won(/politich|europee|nazional/), terms: mine.filter(item => item.endDate && coveredWeeks(spans([item])) >= 26).length
  };
}
export const mergeMetrics = (a, b) => ({ ...Object.fromEntries(METRICS.map(key => [key, Math.max(num(a?.[key]), num(b?.[key]))])), ...(b?.lineage ?? a?.lineage ? { lineage: b?.lineage ?? a.lineage } : {}) });
// Copies of ONE career (a safety copy restored as a new career, a file imported twice) have another id and the same birth: they count once, with the best value of each fact.
export function distinctCareers(careers) {
  const byBirth = new Map();
  careers.filter(Boolean).forEach((item, index) => { const key = item.lineage ?? `#${index}`; byBirth.set(key, byBirth.has(key) ? mergeMetrics(byBirth.get(key), item) : item); });
  return [...byBirth.values()];
}
// The value of each achievement for an account: `careers` the metrics of its careers, `mp` { completed, won }.
export function achievementValues(careers, mp = {}) {
  const out = {}; careers = distinctCareers(careers);
  for (const def of ACHIEVEMENTS) {
    if (def.metric === 'mpCompleted') out[def.id] = num(mp.completed); else if (def.metric === 'mpWon') out[def.id] = num(mp.won);
    else { const values = careers.map(item => num(item?.[def.metric])); out[def.id] = def.scope === 'account' ? values.reduce((sum, value) => sum + value, 0) : Math.max(0, ...values); }
  }
  return out;
}
export const reachedTiers = (def, value) => def.steps.map((step, tier) => (value >= step ? tier : -1)).filter(tier => tier >= 0);

// The same condition when one is enough («Vinci un mandato», never «Vinci 1 mandati»).
const ONE = Object.freeze({
  'Ricopri # incarichi pubblici diversi': 'Ricopri un incarico pubblico',
  'Vinci # mandati nelle urne': 'Vinci un mandato nelle urne',
  'Porta a termine # campagne elettorali': 'Porta a termine una campagna elettorale',
  'Fai parte di # maggioranze': 'Fai parte di una maggioranza',
  'Siedi in # legislature o consiliature': 'Siedi in una legislatura o consiliatura',
  'Presenta # proposte di legge o atti locali': 'Presenta una proposta di legge o un atto locale',
  'Fai approvare # tue proposte': 'Fai approvare una tua proposta',
  'Vedi concluse # opere pubbliche nei tuoi enti': 'Vedi conclusa un’opera pubblica nei tuoi enti',
  'Mantieni # impegni presi con i cittadini': 'Mantieni un impegno preso con i cittadini',
  'Porta alla firma # trattati': 'Porta alla firma un trattato',
  'Tieni rapporti solidi con # Paesi': 'Tieni rapporti solidi con un Paese',
  'Concludi # partite Multiplayer': 'Concludi una partita Multiplayer',
  'Vinci # partite Multiplayer': 'Vinci una partita Multiplayer'
});
export const conditionText = (def, step, shown = String(step)) => (step === 1 && ONE[def.text]) || def.text.replace('#', shown);
