// La Rivoluzione come movimento di molte settimane: fondazione con requisiti, otto tappe, azioni con costi e rischi, decisioni, esiti non garantiti e variati,
// conseguenze permanenti, determinismo, salvataggi vecchi (senza movimento) e persistenza nel negozio. Motore puro + negozio reale.
import assert from 'node:assert/strict';
import { MANIFESTOS, STAGES, MOVEMENT_RULES } from '../src/data/simulation/movement-rules.js';
import { advanceMovement, createRadical, foundMovement, legacyEffects, movementAct, movementDecide, movementStartChecks, movementView } from '../src/core/radical-change.js';
import { seededRandom } from '../src/core/vote-engine.js';

const day = week => new Date(Date.parse('2027-01-04T12:00:00Z') + week * 7 * 86400000).toISOString().slice(0, 10);
const rich = { popularity: 55, capital: 40, funds: 50000, partySupport: 60, committeeStrength: 40, week: 0 };
const hot = week => ({ ...createRadical({ date: day(week), week }), pressure: 80, legitimacy: 40 });

// 1. requisiti: ogni controllo è visibile, e senza non si fonda
{
  const calm = { ...createRadical({ date: day(0), week: 0 }), pressure: 10 };
  const checks = movementStartChecks(calm, rich);
  assert.ok(checks.length >= 6 && checks.some(item => !item.ok && item.id === 'tensione'), 'Con un Paese tranquillo manca la tensione e lo dice.');
  assert.throws(() => foundMovement(calm, { manifesto: 'riforma' }, rich, { date: day(0), week: 0 }), /condizioni/, 'Senza tensione non si fonda.');
  assert.throws(() => foundMovement(hot(0), { manifesto: 'riforma' }, { ...rich, capital: 1 }, { date: day(0), week: 0 }), /condizioni/, 'Senza capitale politico non si fonda.');
  assert.throws(() => foundMovement(hot(0), { manifesto: 'inesistente' }, rich, { date: day(0), week: 0 }), /manifesto/i, 'Il manifesto va scelto.');
  assert.ok(movementView(calm, rich).active === false && movementView(calm, rich).canFound === false, 'La vista dice che non si può avviare, con il perché.');
}

// 2. fondazione: costo, metri, manifesti diversi partono diversi
const manifestos = Object.keys(MANIFESTOS);
assert.ok(manifestos.length >= 3, 'Più manifesti.');
const founded = manifestos.map(id => foundMovement(hot(0), { manifesto: id, name: 'Prova' }, rich, { date: day(0), week: 0 }));
assert.ok(founded.every(item => item.cost.capital === MOVEMENT_RULES.startCapital && item.radical.movement.stage === STAGES[0].id), 'Costa capitale e parte dalla prima tappa.');
assert.ok(new Set(founded.map(item => JSON.stringify(item.radical.movement.meters))).size === manifestos.length, 'I manifesti partono con metri diversi.');
assert.throws(() => foundMovement(founded[0].radical, { manifesto: 'riforma' }, rich, { date: day(0), week: 0 }), /condizioni/, 'Non se ne guidano due insieme.');

// 3. azioni: costo, cooldown, tetto settimanale, effetti reali sui metri
{
  const radical = founded[0].radical;
  const stage = STAGES[0];
  const [a, b, c] = stage.actions;
  const one = movementAct(radical, a.id, rich, { date: day(0), week: 0, rand: () => 0.99 });
  assert.ok(one.radical.movement.progress > radical.movement.progress, 'Un’azione fa avanzare la tappa.');
  assert.notDeepEqual(one.radical.movement.meters, radical.movement.meters, 'E sposta i metri.');
  assert.ok(one.cost.capital >= 0 && 'funds' in one.cost, 'Ha un costo dichiarato.');
  assert.throws(() => movementAct(one.radical, a.id, rich, { date: day(0), week: 0, rand: () => 0.99 }), /fra \d+ settimane/, 'La stessa azione ha un cooldown.');
  const two = movementAct(one.radical, b.id, rich, { date: day(0), week: 0, rand: () => 0.99 });
  if (c) assert.throws(() => movementAct(two.radical, c.id, rich, { date: day(0), week: 0, rand: () => 0.99 }), /Al massimo/, 'Tetto di azioni a settimana.');
  assert.throws(() => movementAct(radical, a.id, { ...rich, capital: 0, funds: 0 }, { date: day(0), week: 0, rand: () => 0.99 }), /Servono/, 'Senza risorse non si agisce.');
  assert.throws(() => movementAct(radical, 'azione-finta', rich, { date: day(0), week: 0 }), /non appartiene/, 'Solo le azioni della tappa.');
  const risky = movementAct(radical, a.id, rich, { date: day(0), week: 0, rand: () => 0 });
  assert.equal(risky.setback, true, 'Con i dadi sfavorevoli arriva un intoppo.');
  assert.ok(risky.radical.movement.progress < one.radical.movement.progress, 'E rende meno.');
}

// 4. una partita intera: tappe, decisioni, esiti non garantiti e variati, deterministica
const play = (seed, manifesto = 'riforma', { diligent = true, popularity = 55, last = seed.charCodeAt(0) % 4 } = {}) => {
  const rand = seededRandom(seed);
  let radical = foundMovement(hot(0), { manifesto }, { ...rich, popularity }, { date: day(0), week: 0 }).radical;
  const stagesSeen = new Set([radical.movement.stage]); const decisions = []; let outcome = null, weeks = 0, lines = 0;
  for (let week = 1; week <= MOVEMENT_RULES.maxWeeks + 4 && !outcome; week++) {
    const ctx = { ...rich, popularity, week };
    if (radical.movement.pending) { const view = movementView(radical, ctx); const option = view.pending.options[view.pending.id === 'resa-dei-conti' ? last : 0]; radical = movementDecide(radical, option.id, ctx, { date: day(week), week }).radical; decisions.push(option.id); }
    if (diligent && radical.movement.stage !== 'esito') {
      for (const item of movementView(radical, ctx).actions.filter(entry => entry.available).slice(0, 2)) {
        try { radical = movementAct(radical, item.id, ctx, { date: day(week), week, rand }).radical; } catch { /* costo o cooldown */ }
      }
    }
    const step = advanceMovement({ ...radical, pressure: 80 }, ctx, { date: day(week), week, rand });
    radical = step.radical; stagesSeen.add(radical.movement.stage); lines += step.lines.length; weeks = week; outcome = step.outcome;
  }
  return { radical, stagesSeen, decisions, outcome, weeks, lines };
};
const games = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'l', 'm', 'n'].map(seed => play(seed));
assert.ok(games.every(game => game.outcome), 'Ogni movimento arriva a un esito (anche lo scioglimento).');
assert.ok(games.every(game => game.weeks >= 12), `Dura molte settimane (min ${Math.min(...games.map(game => game.weeks))}).`);
assert.ok(games.some(game => game.stagesSeen.size >= 6), 'Le tappe si attraversano davvero.');
const outcomes = new Set(games.map(game => game.outcome));
assert.ok(outcomes.size >= 2, `Gli esiti non sono garantiti né tutti uguali (${[...outcomes].join(', ')}).`);
assert.ok(games.some(game => game.outcome !== games[0].outcome), 'Semi diversi, esiti diversi.');
assert.ok(games.every(game => game.radical.movement.log.length >= 5), 'Il diario racconta la strada.');
assert.ok(games.every(game => game.radical.legacy?.length >= 1), 'Ogni esito lascia una conseguenza permanente.');
assert.ok(games.some(game => movementAct && game.decisions.length >= 1), 'Capitano decisioni con scelte.');
// ZIP61: l'ultima tappa non si guarda, si decide. La scelta pesa sull'esito ma non lo compra; se nessuno risponde il movimento non cambia
{
  const finals = [0, 1, 2, 3].map(last => ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(seed => play(seed, 'costituente', { last }))), ends = finals.map(list => list.map(game => game.outcome).join());
  assert.ok(finals.flat().filter(game => game.stagesSeen.has('esito')).every(game => game.decisions.some(id => ['accordo', 'voto', 'oltranza', 'attendere'].includes(id))), 'Chi arriva alla resa dei conti riceve sempre l’ultima decisione.');
  assert.ok(new Set(ends).size >= 2, 'La stessa partita, chiusa in modi diversi, può finire diversamente.');
  const base = { ...hot(0), movement: { id: 'x', name: 'X', manifesto: 'costituente', startedWeek: 0, stage: 'esito', stageSince: 10, progress: 0, meters: { support: 70, organisation: 60, territory: 55, alliances: 55, institutions: 55, cohesion: 60, heat: 10 }, pending: { eventId: 'resa-dei-conti', since: 10 }, log: [] } };
  const left = advanceMovement(base, { ...rich, popularity: 55 }, { date: day(12), week: 12, rand: () => .5 }); assert.ok(left.outcome && left.radical.movement.pending === null, 'Senza risposta si chiude da sola, senza restare aperta.');
  const vote = movementDecide(base, 'voto', rich, { date: day(11), week: 11 }).radical; assert.equal(advanceMovement(vote, { ...rich, popularity: 55 }, { date: day(12), week: 12, rand: () => .5 }).outcome, 'elezioni-anticipate', 'Chi chiede il voto, se il movimento regge, porta il Paese alle urne.');
  assert.throws(() => movementDecide(vote, 'voto', rich, { date: day(11), week: 11 }), /nessuna decisione/, 'Si decide una volta sola.');
  const act = movementAct({ ...base, movement: { ...base.movement, stage: 'mobilitazione', pending: null } }, 'sciopero-civico', rich, { date: day(11), week: 11, rand: () => .9 }); assert.deepEqual(act.groups, { sindacati: 3, imprese: -4 }, 'Le azioni muovono anche i gruppi sociali.');
  assert.equal(movementView(base, rich).reactions.length, 6, 'Istituzioni e gruppi reagiscono.');
}
// il giocatore che non fa nulla ha meno successo di chi lavora (le scelte contano)
{
  const score = diligent => ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(seed => play(seed, 'riforma', { diligent })).filter(game => ['transizione-costituzionale', 'riforma-concordata', 'elezioni-anticipate', 'cambio-di-regime'].includes(game.outcome)).length;
  assert.ok(score(true) > score(false), 'Chi lavora il movimento ottiene più di chi lo lascia fermo.');
}
// determinismo
assert.deepEqual(JSON.stringify(play('zeta').radical.movement), JSON.stringify(play('zeta').radical.movement), 'Stesso seme, stessa storia.');
// le conseguenze permanenti pesano nel tempo
assert.ok(Object.values(legacyEffects(games.find(game => game.radical.legacy?.length).radical)).some(value => value !== 0), 'Le conseguenze permanenti incidono ogni settimana.');
// nuova fondazione dopo la fine solo dopo il cooldown se è fallito
{
  const failed = games.find(game => ['mobilitazione-fallita', 'movimento-dissolto', 'movimento-diviso'].includes(game.outcome));
  if (failed) assert.ok(movementStartChecks(failed.radical, { ...rich, week: failed.weeks }).some(item => item.id === 'tempo' && !item.ok), 'Dopo un fallimento serve aspettare.');
}

// 5. nel gioco: il negozio fonda, agisce, decide; il salvataggio tiene il movimento; un salvataggio vecchio parte senza
{
  const { readFile } = await import('node:fs/promises');
  const { makeDemoState } = await import('../src/data/simulation/demo.js');
  const memory = new Map(); globalThis.localStorage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key) };
  const read = async name => JSON.parse(await readFile(new URL('../src/data/real/' + name + '.json', import.meta.url), 'utf8'));
  const groups = await read('parliamentary-groups'); const party = (await read('parties')).find(item => item.id === 'party-futuro-nazionale'); const demo = makeDemoState();
  const { store } = await import('../src/core/store.js?movement=' + Date.now());
  store.reset();
  store.createCareer({ firstName: 'Alessia', lastName: 'Verdi', birthDate: '1988-04-20', gender: 'donna', region: 'Lombardia', municipality: 'Milano', previousProfession: 'Ricercatrice', initialLevel: 'deputato', partyMode: 'new', partyId: '', partyName: 'Lista di prova', partyAbbreviation: 'LDP', partyDescription: 'Partito di prova.', partyOrientation: 'Altro', partyColor: '#285c42', currentDate: demo.clock.currentDate, parliamentaryGroupId: 'cam-xix-01', parliamentStartMode: 'real-context', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } }, [party], groups);
  const view = store.movementView();
  assert.equal(view.active, false, 'All’inizio non c’è nessun movimento.');
  assert.ok(view.checks.length >= 6, 'Ma i requisiti si vedono.');
  assert.throws(() => store.radicalFound({ manifesto: 'riforma' }), /condizioni/, 'Con il Paese tranquillo il negozio rifiuta.');
  // salvataggio vecchio: nessun movimento, nessun crash
  const old = JSON.parse(store.exportSave()); delete old.radical; store.loadGame(old);
  for (let i = 0; i < 2; i++) store.advance(7);
  assert.equal(store.getState().radical.movement ?? null, null, 'Un salvataggio vecchio non ha movimento.');
  // Paese in tensione: lo stato lo permette, il capitale e i fondi si pagano davvero
  const state = JSON.parse(store.exportSave()); state.radical.pressure = 85; state.game.resources.politicalCapital = 40; state.game.resources.funds = 30000; store.loadGame(state);
  const before = store.getState();
  const capital0 = before.game.resources.politicalCapital;
  store.radicalFound({ manifesto: 'riforma', name: 'Italia Nuova' });
  assert.ok(store.getState().radical.movement?.name === 'Italia Nuova', 'Il movimento nasce con il nome scelto.');
  assert.ok(store.getState().game.resources.politicalCapital < capital0, 'Il capitale politico si paga.');
  const first = store.movementView().actions.find(item => item.available);
  const progress0 = store.getState().radical.movement.progress;
  store.radicalMovementAct(first.id);
  assert.ok(store.getState().radical.movement.progress > progress0 || store.getState().radical.movement.log.some(item => item.kind === 'intoppo'), 'L’azione cambia davvero lo stato (avanza o inciampa).');
  const saved = JSON.parse(store.exportSave());
  assert.ok(saved.radical.movement?.name === 'Italia Nuova', 'Il salvataggio contiene il movimento.');
  store.loadGame(JSON.parse(JSON.stringify(saved)));
  assert.equal(store.getState().radical.movement.name, 'Italia Nuova', 'E sopravvive alla ricarica.');
  for (let i = 0; i < 6; i++) store.advance(7);
  const later = store.getState().radical.movement;
  assert.ok(later.log.length >= 2 && (later.progress > 0 || later.stage !== 'manifesto' || later.result), 'Le settimane fanno andare avanti il movimento.');
}
console.log('check-radical-movement: tutto in ordine.');
