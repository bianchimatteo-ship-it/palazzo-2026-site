// THE LOCAL POLLS TELL THE RACE THAT WILL BE FOUGHT. For a comune, a province and a region: only who stands there, no coalition that is not registered for that vote, the same people when the campaign opens,
// totals that add up, the last point of the chart equal to the list, the runoff and the council with the rules of the count. node scripts/check-local-race.mjs
import { STAMP } from './lib/stamp.mjs';
import assert from 'node:assert/strict';
import { startCareer, playWeek } from './lib/long-run.mjs';
let passed = 0; const check = (cond, label, extra = '') => { assert.ok(cond, `${label} ${extra}`); passed++; };
const TYPES = { comunale: 'comunali', provinciale: 'provinciali', regionale: 'regionali' };
const { voteTypeModel } = await import(`../src/core/vote-types.js${STAMP}`); const { observatoryReport } = await import(`../src/core/poll-observatory.js${STAMP}`).catch(() => ({}));
const { isElectoralFor, coalitionMembersFor } = await import(`../src/core/alliance-rules.js${STAMP}`); const elections = await import(`../src/core/election-engine.js${STAMP}`); const world = await import(`../src/core/world-engine.js${STAMP}`);
const report = observatoryReport ?? world.observatoryReport;
for (const seed of ['uno', 'due', 'tre']) {
  const run = await startCareer({ seed: `corsa-${seed}`, level: 'comunale', fast: true }), { store } = run; for (let i = 0; i < 5; i++) await playWeek({ ...run, approve: true });
  const catalog = run.db.parties;
  for (const [type, id] of Object.entries(TYPES)) {
    const s = store.getState(), race = store.localRaceView(type, catalog); check(race?.campaign, `${seed} ${type}: c’è una corsa`); check(!race.live, 'è un’ipotesi, non una campagna'); check(store.getState() === s, 'la lettura non cambia la partita');
    const model = voteTypeModel(id, { race, report: report(s.world), society: s.society, geography: null, history: [], elections: s.game.elections, undecided: s.world.undecided });
    const sum = model.rows.reduce((acc, row) => acc + row.share, 0); check(Math.abs(sum - 100) < 0.6, `${type}: le quote fanno 100`, sum);
    check(model.rows.every(row => Math.abs((model.series.at(-1).rows[row.id] ?? 0) - row.share) <= 0.06), `${type}: l’ultimo punto del grafico è il numero dell’elenco`);
    check(model.rows.filter(row => row.isPlayer).length === 1, `${type}: una sola candidatura di chi gioca`); check(new Set(model.rows.map(row => row.label)).size === model.rows.length, `${type}: nessun nome doppio`);
    const fielded = model.rows.flatMap(row => row.lists.map(list => list.id)); check(new Set(fielded).size === fielded.length, `${type}: una lista sostiene un solo candidato`);
    check(model.absent.every(item => !fielded.includes(item.id)), `${type}: chi non si presenta non ha una percentuale`);
    const pacts = s.world.alliances.filter(item => item.status === 'active' && isElectoralFor(item, race.election)).map(item => coalitionMembersFor(item, race.election));
    for (const row of model.rows.filter(row => row.lists.length > 1)) check(row.isPlayer || pacts.some(list => row.lists.every(item => list.includes(item.id))), `${type}: ogni coalizione è registrata per questo voto`, row.lists.map(item => item.label).join('+'));
    for (const row of model.rows.filter(row => row.incumbent && !row.isPlayer)) { const lead = race.council?.groups.filter(group => group.side === 'maggioranza').map(group => group.partyId); check(!lead || row.civic && lead.includes(null) || row.lists.some(list => lead.includes(list.id)), `${type}: l’uscente è di chi amministra`, `${row.party} / ${lead}`); }
    const p = model.projection, lead = model.rows[0];
    if (p.ballot) { check(type === 'comunale' && race.campaign.municipalityBand === 'oltre-15000' && lead.share <= 50 && p.seats === null, `${type}: ballottaggio solo dove esiste`); check(p.first.id === model.rows[0].id && p.second.id === model.rows[1].id, 'il ballottaggio è tra i primi due'); }
    else { const council = elections.localCouncil(race.campaign, model.rows.map(row => ({ id: row.id, share: row.share })), lead.id), total = council.reduce((acc, item) => acc + item.seats, 0); check(p.seats === total && p.rows.reduce((acc, row) => acc + (row.seats ?? 0), 0) === total, `${type}: i seggi sono quelli dello spoglio`); }
    check(model.provenance.kind === 'simulato' && model.sample > 0 && model.margin > 0, `${type}: è detto simulato, con campione e margine`);
    // the same race a week later: the people do not change every day
    const before = race.campaign.candidates.map(item => item.displayName).sort().join('|'); check(store.localRaceView(type, catalog).campaign === race.campaign, `${type}: stessa partita, stessa corsa`);
    race.names = before; (run.races ??= {})[type] = before;
  }
  for (let i = 0; i < 2; i++) await playWeek({ ...run, approve: true });
  for (const type of Object.keys(TYPES)) { const again = store.localRaceView(type, catalog)?.campaign.candidates.map(item => item.displayName).sort() ?? [], was = run.races[type].split('|'), kept = was.filter(name => again.includes(name)).length; check(kept >= was.length - 2, `${seed} ${type}: due settimane dopo la corsa è la stessa`, `${kept}/${was.length}`); }
}
console.log(`check-local-race: ${passed} superati, 0 falliti`); process.exit(0);
