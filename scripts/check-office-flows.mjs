// The functions of each office, one full path each on the real store (the same calls the buttons make):
//   the office opens its action → a requirement that is not met is refused with a reason and nothing changes → the cost is taken (days, political capital, margin) → the data of the engine move →
//   the player is told (the toast) → the fact is written in a history → the figure of the page moves → everything is still there after the save goes out and comes back.
// And what belongs to another office is refused: an assessore outside the delega, a councillor on the Giunta or on the rates, a minister on another ministry, a deputy on the decrees, a member on the line of the party.
// Local offices: Comune, Provincia and Regione × who leads, assessore, councillor of the majority, councillor of the opposition. National: deputy, minister, Prime Minister, President of the Republic, European deputy.
// Party: secretary and plain member. The offices of the alternative careers have the same proof in check-alt-careers.mjs.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';

const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const module = path => import(new URL(`../${path}${build ? `?v=${build}` : ''}`, import.meta.url).href);
const E = await module('src/core/local-engine.js');
const L = await module('src/core/local-life-engine.js');
const { institutionOps } = await module('src/core/store.js');
const { formGovernment } = await module('src/core/parliament-engine.js');
const { PRESIDENT_ACTIVITIES } = await module('src/data/simulation/presidency-rules.js');
const { MINISTRIES } = await module('src/data/simulation/policy-rules.js');
const rows = [], failures = [];

let store;
const st = () => store.getState();
const edit = change => { const save = JSON.parse(store.exportSave()); change(save); store.loadGame(save); };
const rich = () => edit(save => { save.game.week.ap = 6; save.game.resources.politicalCapital = 60; if (save.parliament?.resources) save.parliament.resources.politicalCapital = 60; save.game.resources.funds = 90000; });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// One path. `probe` reads the data the action must move (it is compared before, after, and after the save); `history` counts the facts written; `days` and `capital` are the price that must be taken.
function flow(office, action, { act, probe, history, days = null, capital = null, refuse = [] }) {
  const name = `${office} · ${action}`;
  try {
    rich();
    for (const [what, attempt, pattern] of refuse) {
      const frozen = JSON.stringify([st().game, st().local, st().parliament]);
      assert.throws(attempt, error => pattern.test(error.message) || assert.fail(`${what}: il motivo del rifiuto è «${error.message}»`), `${what}: deve essere rifiutato`);
      assert.equal(JSON.stringify([st().game, st().local, st().parliament]), frozen, `${what}: un rifiuto non cambia niente`);
    }
    const ap = st().game.week.ap, points = st().game.resources.politicalCapital, seen = probe(), facts = history();
    act();
    const spentDays = ap - st().game.week.ap, spentPoints = points - st().game.resources.politicalCapital;
    if (days !== null) assert.equal(spentDays, days, 'giorni spesi');
    if (capital !== null) assert.ok(Math.abs(spentPoints - capital) < 0.06, `capitale speso ${spentPoints}, atteso ${capital}`);
    assert.ok(!same(probe(), seen), 'il dato della carica si muove');
    assert.ok(history() > facts, 'il fatto entra in uno storico');
    assert.ok(String(st().ui.toast ?? '').length > 3, 'il giocatore riceve una risposta');
    const kept = probe(), keptFacts = history();
    store.loadGame(JSON.parse(store.exportSave()));
    assert.ok(same(probe(), kept), 'il dato è lo stesso dopo salvataggio e caricamento');
    assert.equal(history(), keptFacts, 'lo storico è lo stesso dopo salvataggio e caricamento');
    rows.push({ office, action, days: spentDays, capital: Math.round(spentPoints * 10) / 10, refused: refuse.map(item => item[0]) });
  } catch (error) { failures.push(`${name}: ${error.message}`); }
}

// ---------- the territory ----------
({ store } = await startCareer({ seed: 'flussi-locali', level: 'comunale', fast: true, territorial: true }));
const base = JSON.stringify(JSON.parse(store.exportSave()));
const KINDS = { comune: ['Comune', 'Siena'], provincia: ['Provincia', 'Siena'], regione: ['Regione', 'Toscana'] };
const HEAD = { comune: 'sindaco', provincia: 'presidente-provincia', regione: 'presidente' };
const POSTS = [['guida', 'maggioranza'], ['assessore', 'maggioranza'], ['consigliere', 'maggioranza'], ['consigliere', 'opposizione']];
for (const [kind, [kindLabel, place]] of Object.entries(KINDS)) for (const [post, side] of POSTS) {
  const office = `${kindLabel}, ${post === 'guida' ? 'chi guida l’esecutivo' : post === 'assessore' ? 'assessore con delega' : `consigliere di ${side}`}`;
  const save = JSON.parse(base), old = save.local.institutions.find(item => item.status === 'active');
  let inst = E.createInstitution({ kind, name: `${kindLabel} di ${place}`, place, region: 'Toscana', date: save.clock.currentDate, until: '2031-06-01', role: post === 'guida' ? HEAD[kind] : post, side, leaderIsPlayer: post === 'guida', groups: structuredClone(old.groups) });
  if (post === 'assessore') inst = { ...inst, playerRole: 'assessore', playerDelega: { portfolio: 'Scuola e giovani', areas: ['scuola'], since: save.clock.currentDate } };
  inst.budget = { ...inst.budget, margin: 60, localTax: 'media' };
  save.local = { institutions: [] };
  let next = institutionOps.withInstitution(save, inst);
  store.loadGame(next);
  const id = st().local.institutions.find(item => item.kind === kind && item.status === 'active').id;
  const now = () => st().local.institutions.find(item => item.id === id);
  const other = () => now().groups.find(group => group.side === 'maggioranza');
  const portfolio = () => now().executive.members?.[0]?.portfolio;
  const notHead = [
    ['nominare la Giunta', () => store.reshuffleLocalGiunta(id, portfolio(), other()?.id), /./],
    ['cambiare le aliquote', () => store.setLocalTaxLevel(id, 'bassa'), /Solo chi guida/]
  ];
  // the act of the office
  const area = 'scuola';
  flow(office, 'presenta un atto', {
    act: () => store.proposeLocalAct(id, area), days: 1,
    probe: () => now().acts.map(item => [item.area, item.stage, item.kind]), history: () => now().acts.filter(item => item.kind === 'player').length,
    refuse: post === 'guida' ? [] : post === 'assessore' ? [...notHead, ['un tema fuori delega', () => store.proposeLocalAct(id, 'casa'), /delega/]] : notHead
  });
  // the decision of the office, with its cost and its figures
  const open = () => L.decisionsFor(now(), { date: st().clock.currentDate, capital: st().game.resources.politicalCapital });
  const pick = open().find(item => item.available && !item.why);
  if (!pick) { failures.push(`${office}: nessuna decisione propria disponibile`); continue; }
  const foreign = L.decisionsFor({ ...now(), executive: { ...now().executive, leader: post === 'guida' ? 'npc' : 'player' }, playerDelega: null, playerSide: 'opposizione' }, { date: st().clock.currentDate, capital: 99 }).find(item => !open().some(mine => mine.id === item.id));
  flow(office, `decisione propria «${pick.label}»`, {
    act: () => store.doLocalDecision(id, pick.id), days: 1,
    probe: () => { const life = now().life ?? {}; return [life.sat, life.debt, life.outlays, life.income, now().budget?.margin, now().executive?.stability, now().pressure, life.cooldowns, life.counters]; }, history: () => (now().life?.decisions ?? []).length,
    refuse: foreign ? [[`la decisione di un’altra carica («${foreign.label}»)`, () => store.doLocalDecision(id, foreign.id), /non è tra i tuoi poteri/]] : []
  });
  if (post === 'guida') {
    if (kind === 'provincia') assert.throws(() => store.setLocalTaxLevel(id, 'bassa'), /Questo atto/, 'La Provincia non ha una leva sulle aliquote: il motore la rifiuta e la pagina non la mostra.');
    else flow(office, 'propone le aliquote al consiglio', { act: () => store.setLocalTaxLevel(id, 'bassa'), days: 1, probe: () => now().acts.map(item => [item.category, item.stage]), history: () => now().acts.length, refuse: [['le stesse aliquote', () => store.setLocalTaxLevel(id, 'media'), /già a questo livello/]] });
    const seat = portfolio(), group = now().groups.find(item => item.side === 'maggioranza' && item.id !== now().executive.members?.[0]?.groupId);
    if (seat && group) flow(office, 'rimpasto della Giunta', { act: () => store.reshuffleLocalGiunta(id, seat, group.id), days: 1, probe: () => now().executive.members.map(item => [item.portfolio, item.groupId]), history: () => now().history.length });
  }
  if (post === 'consigliere') flow(office, 'interroga la Giunta', { act: () => store.questionLocalExecutive(id, 'scuola'), days: 1, probe: () => [now().acts.length, now().pressure, now().executive?.stability, now().questions], history: () => now().acts.length + (now().history?.length ?? 0) });
}

// ---------- Parliament, Government, Quirinale ----------
({ store } = await startCareer({ seed: 'flussi-nazionali', level: 'deputato', fast: true }));
store.advance(7);
const seat = store.exportSave();
const laws = () => st().parliament.laws.length, notes = () => (st().game.timeline ?? []).length + (st().game.memory ?? []).length + (st().game.log ?? []).length;
flow('Deputato', 'deposita una proposta di legge', {
  act: () => store.proposeLaw({ title: 'Più scuole aperte', category: 'scuola', summary: 'Apre le scuole anche al pomeriggio, con personale dedicato.', policy: { area: 'scuola', instrument: 'servizi', intensity: 1 } }), probe: laws, history: laws,
  refuse: [['emanare un decreto', () => store.issueDecree({ policy: { area: 'scuola' } }), /Presidente del Consiglio/], ['un atto da ministro', () => store.ministryAction('priorita', { area: 'scuola' }), /ministero/], ['nominare un senatore a vita', () => store.presidentLifeSenator('scienza'), /Presidente della Repubblica/]]
});
const rival = () => st().parliament.laws.find(law => law.proposer !== 'player' && !['approvata', 'respinta', 'ritirata'].includes(law.status) && law.policy);
if (rival()) { const target = rival().id; flow('Deputato', 'prende posizione su una legge', { act: () => store.speakOnLaw(target, 'favorevole'), probe: () => JSON.stringify(st().parliament.laws.find(law => law.id === target)), history: () => JSON.stringify(st().parliament.laws.find(law => law.id === target)).length }); }

// the minister: his ministry and only that
{
  const save = JSON.parse(seat), government = save.parliament.government, minister = government.ministers.find(item => /Istruzione|Scuola/i.test(item.portfolio)) ?? government.ministers[0];
  minister.playerAppointed = true; minister.groupId = save.parliament.player.groupId;
  if (!government.coalitionGroupIds.includes(minister.groupId)) government.coalitionGroupIds.push(minister.groupId);
  store.loadGame(save);
  const view = store.ministryView();
  if (!view) failures.push('Ministro: la pagina del ministero non si apre');
  else {
    const mine = view.areas[0], foreignArea = ['sanita', 'scuola', 'sicurezza', 'trasporti', 'ambiente'].find(id => !view.areas.some(item => item.id === id));
    const record = () => st().game.ministry;
    flow(`Ministro (${view.ministry.portfolio})`, 'fissa la priorità del dicastero', { act: () => store.ministryAction('priorita', { area: mine.id }), days: 1, capital: 0, probe: () => record()?.priority, history: () => record()?.history?.length ?? 0, refuse: [['la priorità di un altro ministero', () => store.ministryAction('priorita', { area: foreignArea }), /./], ['un decreto-legge', () => store.issueDecree({ policy: { area: mine.id } }), /Presidente del Consiglio/]] });
    flow(`Ministro (${view.ministry.portfolio})`, 'prepara una proposta per il Consiglio dei ministri', { act: () => store.ministryAction('prepara', { area: mine.id, instrument: Object.keys(mine.instruments)[0], financing: 'tagli', intensity: 1 }), days: 1, capital: 1, probe: () => record()?.proposals, history: () => record()?.history?.length ?? 0, refuse: [['una proposta fuori dal dicastero', () => store.ministryAction('prepara', { area: foreignArea, instrument: 'servizi', financing: 'tagli', intensity: 1 }), /./]] });
  }
}
// the Prime Minister
{
  const save = JSON.parse(seat), group = save.parliament.player.groupId, allies = save.parliament.government.coalitionGroupIds.filter(id => id !== group);
  const parliament = formGovernment({ ...save.parliament, government: null, resources: { ...save.parliament.resources, politicalCapital: 90 } }, [group, ...allies], save.clock.currentDate);
  save.parliament = { ...parliament, government: { ...parliament.government, formedBy: 'player', premierGroupId: group } };
  save.game.resources.politicalCapital = 90;
  store.loadGame(save);
  const cabinet = () => st().parliament.government;
  const vacant = () => MINISTRIES.find(name => !cabinet().ministers.some(item => item.portfolio === name));
  flow('Presidente del Consiglio', 'assegna un ministero', { act: () => store.assignMinister(vacant(), group), probe: () => cabinet().ministers.map(item => [item.portfolio, item.groupId]), history: () => cabinet().ministers.length, refuse: [['un atto del Quirinale', () => store.presidentLifeSenator('scienza'), /Presidente della Repubblica/]] });
  for (let guard = 0; guard < 4 && cabinet().status !== 'active'; guard++) { rich(); try { store.voteGovernmentConfidence(); } catch { break; } }
  if (cabinet().status !== 'active') edit(state => { state.parliament.government.status = 'active'; });
  flow('Presidente del Consiglio', 'presenta un disegno di legge del Governo', { act: () => store.proposeGovernmentBill({ policy: { area: 'sanita', instrument: 'servizi', intensity: 1 } }), probe: laws, history: laws, refuse: [['un decreto senza urgenza', () => { const quiet = ['pa', 'cultura', 'ricerca'].find(Boolean); return store.issueDecree({ policy: { area: quiet, instrument: 'servizi', intensity: 1 } }); }, /urgenza|tema/]] });
}
// the President of the Republic
({ store } = await startCareer({ seed: 'flussi-quirinale', level: 'deputato', fast: true, draft: { startingOffice: 'presidenteRepubblica', partyMode: 'independent', partyId: null, birthDate: '1960-03-04', startingRole: null } }));
{
  const holder = () => st().presidency.incumbent, visit = PRESIDENT_ACTIVITIES.find(item => !item.target && !item.crisis && item.cost.ap);
  flow('Presidente della Repubblica', visit.label, { act: () => store.presidentActivity(visit.id), days: visit.cost.ap, probe: () => [holder().credit, holder().actions], history: () => (holder().creditLog ?? holder().log ?? holder().history ?? []).length || Object.keys(holder().actions ?? {}).length, refuse: [['un decreto-legge', () => store.issueDecree({ policy: { area: 'scuola' } }), /Presidente del Consiglio/], ['la linea di un partito', () => store.setPartyLine('dialogo'), /./]] });
  flow('Presidente della Repubblica', 'nomina un senatore a vita', { act: () => store.presidentLifeSenator('scienza'), days: 1, probe: () => holder().lifeSenators?.length ?? 0, history: () => holder().lifeSenators?.length ?? 0 });
}
// the European deputy
({ store } = await startCareer({ seed: 'flussi-europa', level: 'europeo', fast: true }));
{
  const seatEp = () => (st().local?.institutions ?? []).find(item => item.kind === 'europa' && item.status === 'active');
  if (!seatEp()) failures.push('Eurodeputato: nessun seggio al Parlamento europeo');
  else flow('Eurodeputato', 'presenta una relazione in commissione', { act: () => store.proposeLocalAct(seatEp().id, 'ambiente'), days: 1, probe: () => seatEp().acts.map(item => [item.area, item.stage, item.kind]), history: () => seatEp().acts.length, refuse: [['cambiare le aliquote', () => store.setLocalTaxLevel(seatEp().id, 'bassa'), /Solo chi guida/]] });
}
// ---------- the party ----------
({ store } = await startCareer({ seed: 'flussi-partito', level: 'comunale', fast: true }));
{
  const party = () => st().game.party;
  const { PARTY_LINES } = await module('src/data/simulation/career-rules.js');
  const wanted = Object.keys(PARTY_LINES).find(id => id !== party().line);
  edit(save => { save.game.party.rank = 1; });
  assert.throws(() => { rich(); store.setPartyLine(wanted); }, /./, 'Un iscritto non cambia la linea del partito.');
  edit(save => { save.game.party.rank = 5; save.game.party.rankTitle = 'Segretario'; });
  // becoming secretary is a milestone with its own reward: it is collected before the price of a decision is measured
  rich(); store.setCommunication('popolare');
  flow('Segretario di partito', 'cambia la linea', { act: () => store.setPartyLine(wanted), days: 1, capital: 3, probe: () => [party().line, (party().currents ?? []).map(item => item.relation ?? item.support)], history: () => (st().game.log ?? []).length + (st().game.timeline ?? []).length + (party().history?.length ?? 0) });
  flow('Segretario di partito', 'convoca il congresso anticipato', { act: () => store.callEarlyCongress(), capital: 4, probe: () => party().org.congress.nextWeek, history: () => (st().game.log ?? []).length + (st().game.timeline ?? []).length });
}

console.log(rows.map(item => `${item.office} — ${item.action}: ${item.days} ${item.days === 1 ? 'giorno' : 'giorni'}, ${item.capital} di capitale${item.refused.length ? `; rifiutato: ${item.refused.join(', ')}` : ''}`).join('\n'));
if (failures.length) { console.error(`\nFunzioni delle cariche — da correggere:\n- ${failures.join('\n- ')}`); process.exit(1); }
console.log(`\nFunzioni delle cariche verificate: ${rows.length} percorsi completi su ${new Set(rows.map(item => item.office)).size} cariche (requisito, costo, effetto, risposta, storico, dato aggiornato, salvataggio).`);
