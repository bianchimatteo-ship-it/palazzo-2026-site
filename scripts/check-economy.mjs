// The economy of the career after the cost review (December 2026): every operation pays with the resource it really uses, the price the interface shows is the price the
// store charges, free operations are really free (in the store, not only on screen) and limited where the world has a limit, the career can do something meaningful even
// with the days used up, and the engines are linked (a law judged reaches the polls and the Government, the people intervene in the majority, the regime reaches the
// society), each chain with its cause. Then a year of play per role to measure how much the essential activities cost and whether the player gets stuck.
import assert from 'node:assert/strict';
import { startCareer } from './lib/long-run.mjs';
import { WEEKLY_ACTIVITIES, COST_REVIEW } from '../src/data/simulation/career-rules.js';
import { activityRelevant } from '../src/core/career-engine.js';
import { priceOf, priceText, chargePrice } from '../src/core/price.js';
import { weeklyLinks, applyLinks } from '../src/core/links-engine.js';

const checks = [];
const read = store => { const s = store.getState(); return { ap: s.game.week.ap, funds: s.game.resources.funds, capital: s.game.resources.politicalCapital }; };

// ---- 1. the catalogue: capital only where there is power to exercise; representation and information are not taxed
{
  const REPRESENTATION = ['ascolto', 'associazioni', 'cittadini', 'intervista', 'interrogazione', 'incontro-parlamentare', 'incontro-amministratori', 'question-time', 'audizione-commissione', 'replica-polemica', 'intergruppo-europeo', 'udienza-sovrano', 'garanti-costituzione', 'diretta-domande', 'dossier', 'organizza-impegni'];
  for (const id of REPRESENTATION) { const activity = WEEKLY_ACTIVITIES.find(item => item.id === id); assert.ok(activity, id); assert.ok(!activity.cost.capital, `«${activity.label}» non costa capitale politico`); }
  const free = WEEKLY_ACTIVITIES.filter(item => item.meta.costClass[0] === 'gratuita');
  assert.ok(free.length >= 6 && free.every(item => item.weekly === 1 || item.id === 'replica-polemica'), 'Le attività gratuite hanno un limite settimanale');
  assert.ok(WEEKLY_ACTIVITIES.filter(item => item.cost.capital).length <= 24, 'Il capitale politico resta per negoziati, nomine ed esercizio del potere');
  assert.equal(priceText(priceOf({ cost: 0 })), 'Gratuita');
  assert.equal(priceText(priceOf({ cost: 2, ap: 1, funds: 100 })), '1 giorno · 100 € · 2 capitale politico');
  assert.ok(Object.keys(COST_REVIEW).every(id => WEEKLY_ACTIVITIES.some(item => item.id === id)), 'La revisione dei costi riguarda attività esistenti');
  checks.push(`catalogo: ${WEEKLY_ACTIVITIES.length} attività, ${free.length} gratuite (una volta a settimana), ${WEEKLY_ACTIVITIES.filter(item => item.cost.capital).length} con capitale politico`);
}

// ---- 2. the store charges exactly the declared price (activities, people, personal life, society, regime)
{
  const { store } = await startCareer({ seed: 'economia-prezzi', level: 'deputato' });
  store.advanceTurn(1);
  const state = store.getState();
  const env = { sit: null };
  let tried = 0;
  for (const activity of WEEKLY_ACTIVITIES.filter(item => !item.target && !item.scene)) {
    const before = read(store);
    let result;
    try { result = store.performWeeklyActivity(activity.id); } catch { continue; }
    const after = read(store);
    tried++;
    assert.equal(before.ap - after.ap, activity.cost.ap ?? 0, `«${activity.label}»: giorni addebitati = giorni dichiarati`);
    if (result.report.tone !== 'bad' && !activity.effects?.capital) assert.equal(Math.round(before.capital - after.capital), activity.cost.capital ?? 0, `«${activity.label}»: capitale addebitato = capitale dichiarato`);
    if (!(activity.cost.ap ?? 0) && activity.weekly === 1) assert.throws(() => store.performWeeklyActivity(activity.id), /Già fatto/, `«${activity.label}»: gratuita ma una volta a settimana`);
    if (after.ap === 0) break;
  }
  assert.ok(tried >= 4, `attività provate (${tried})`);
  // with the days used up, there is still something meaningful to do for free
  while (store.getState().game.week.ap > 0) { const any = WEEKLY_ACTIVITIES.find(item => !item.target && !item.scene && (item.cost.ap ?? 0) === 1 && !item.cost.capital); try { store.performWeeklyActivity(any.id); } catch { break; } }
  const people = store.peopleView();
  const listen = people.people.flatMap(person => person.actions.map(action => ({ person, action }))).find(item => item.action.id === 'ascolta' && item.action.available);
  assert.ok(listen, 'Con zero giorni si può ancora ascoltare una persona');
  const beforeListen = read(store);
  store.personAct(listen.person.id, 'ascolta');
  assert.deepEqual(read(store), beforeListen, 'Ascoltare è davvero gratuito anche nel motore');
  // personal life: free gestures once a week, a day off costs a day
  store.personalToggle(true);
  const life = store.personalView();
  const call = life.actions.find(item => item.id === 'telefonata');
  assert.ok(call.available && call.priceText === 'Gratuita', 'La telefonata a casa è gratuita e possibile a giorni finiti');
  const beforeCall = read(store); store.personalAct('telefonata'); assert.deepEqual(read(store), beforeCall, 'La telefonata non consuma nulla');
  assert.throws(() => store.personalAct('telefonata'), /Già fatto/, 'La telefonata è una volta a settimana');
  assert.ok(!store.personalView().actions.find(item => item.id === 'riposo').available, 'Il giorno di riposo richiede un giorno libero');
  // society: a group meeting costs a day, not capital
  const civic = store.civicView();
  if (civic) { const meet = civic.actions.find(item => item.id.startsWith('gruppo:')); assert.ok(meet.price.capital === 0 && meet.price.ap === 1, 'Un incontro con un gruppo costa un giorno, non capitale politico'); }
  checks.push(`prezzi: ${tried} attività con addebito uguale al dichiarato; a giorni finiti restano ascolto delle persone e gesti personali gratuiti`);
}

// ---- 3. an alternative career: the store charges the regime's price on the right resource; the role decides the powers
{
  const { store } = await startCareer({ seed: 'economia-corte', level: 'deputato', draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-assoluta', regimeRole: 'corte' } });
  store.advanceTurn(1);
  const view = store.regimeView();
  assert.equal(store.getState().regime.playerRole, 'corte', 'La carica scelta è salvata nel regime');
  assert.ok(!store.getState().regime.head.player, 'Il Sovrano non è il giocatore consigliere');
  assert.ok(!view.actions.some(item => item.id === 'decreti-nomine'), 'Il consigliere non firma decreti');
  const audience = view.actions.find(item => item.id === 'udienza-sovrano');
  const before = read(store); store.regimeAct('udienza-sovrano'); const after = read(store);
  assert.ok(before.ap - after.ap === audience.price.ap && before.capital === after.capital, 'L’udienza consuma un giorno, non capitale');
  const { store: king } = await startCareer({ seed: 'economia-re', level: 'deputato', draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-assoluta', regimeRole: 'sovrano' } });
  assert.ok(king.getState().regime.head.player && king.getState().career.regimeRole === 'sovrano', 'Il Sovrano scelto è il giocatore');
  king.advanceTurn(30);
  assert.ok(!king.getState().regime.log.some(item => /congresso/i.test(item.text)) && !(king.getState().game.party?.life?.congress), 'Nessun congresso di partito nella monarchia assoluta');
  checks.push('carriera alternativa: carica salvata, poteri per carica, prezzi del regime addebitati sulla risorsa giusta, nessun congresso nella monarchia assoluta');
}

// ---- 4. the links between the engines, with their causes
{
  const state = {
    parliament: { government: { status: 'active', stability: 50, formedBy: 'player' } }, world: { playerPartyId: 'p1' },
    people: { people: [{ id: 'r1', name: 'Rita Rossi', role: 'rivale', grievance: 80, bond: 20, status: 'attivo' }, { id: 'a1', name: 'Aldo Bianchi', role: 'alleato', grievance: 0, bond: 80, status: 'attivo' }] },
    game: { party: { org: { cohesion: 50 } } }, society: { trust: 50 }, regime: { ended: false, meters: { stability: 20, repression: 70, legitimacy: 40, dissent: 50 } }
  };
  const step = weeklyLinks(state, { verdicts: [{ title: 'Legge sugli asili', player: true, outcome: { verdict: 'fallita' } }], week: 10, date: '2027-03-01' });
  const sources = new Set(step.chains.map(item => item.source));
  assert.ok(['leggi', 'persone', 'regime'].every(id => sources.has(id)), `catene da leggi, persone e regime (${[...sources].join(', ')})`);
  assert.ok(step.chains.every(item => item.text.includes('→')), 'Ogni catena dice causa ed effetto');
  const applied = applyLinks(state, step, { addWorldEffects: (world, effects) => ({ ...world, effects }), date: '2027-03-01' });
  assert.ok(applied.parliament.government.stability < 50 && applied.world.effects[0].delta < 0 && applied.society.trust < 50 && applied.links.length === step.chains.length, 'Gli effetti arrivano a Governo, sondaggi e società e restano registrati');
  const good = weeklyLinks({ ...state, regime: null, people: { people: [] } }, { verdicts: [{ title: 'Legge sul lavoro', player: true, outcome: { verdict: 'riuscita' } }], week: 10, date: 'd' });
  assert.ok(good.fx.partyPoll > 0 && good.fx.stability > 0, 'Una legge riuscita premia partito e Governo');
  checks.push(`collegamenti: ${step.chains.length} catene (leggi → partito/Governo, persone → maggioranza, regime → Governo/società), applicate e registrate`);
}

// ---- 5. a year of play per role: the essential activities are affordable, the player is not stuck, free operations do not grow without limit
{
  const rows = [];
  for (const [label, level, draft] of [['consigliere comunale', 'comunale', {}], ['deputato', 'deputato', {}], ['Sovrano', 'deputato', { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-assoluta', regimeRole: 'sovrano' }], ['oppositore in dittatura', 'deputato', { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'dittatura', regimeRole: 'oppositore' }]]) {
    const { store } = await startCareer({ seed: `economia-anno-${label}`, level, draft });
    let done = 0, freeDone = 0, blockedWeeks = 0, regimeActs = 0;
    for (let week = 0; week < 52; week++) {
      let did = 0;
      for (const activity of WEEKLY_ACTIVITIES.filter(item => !item.target && !item.scene)) {
        try { store.performWeeklyActivity(activity.id); did++; done++; if (!(activity.cost.ap ?? 0)) freeDone++; } catch { /* not for this role, not affordable or already done */ }
        if (did >= 6) break;
      }
      if (store.getState().regime) { const act = store.regimeView()?.actions.find(item => item.available); if (act) { try { store.regimeAct(act.id); regimeActs++; } catch { /* paused */ } } }
      if (!did) blockedWeeks++;
      store.advanceTurn(1);
    }
    const s = store.getState();
    rows.push(`${label}: ${done} attività (${freeDone} gratuite), ${regimeActs} mosse di regime, ${blockedWeeks} settimane senza nulla da fare, fondi ${Math.round(s.game.resources.funds)} €, capitale ${Math.round(s.game.resources.politicalCapital)}`);
    assert.ok(blockedWeeks <= 4, `${label}: il giocatore non resta bloccato (${blockedWeeks} settimane vuote)`);
    assert.ok(freeDone <= 52 * 8, `${label}: le gratuite non si ripetono senza limite`);
    assert.ok(s.game.resources.politicalCapital <= 100, `${label}: il capitale resta nei limiti`);
  }
  checks.push(`un anno per ruolo — ${rows.join('; ')}`);
}

console.log(`Economia della carriera verificata:\n - ${checks.join('\n - ')}`);
