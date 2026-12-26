// The operations room of the campaign (core/campaign-plan.js + store): the calendar runs by itself on its days, says why something was skipped, judges what was done, follows the goals, reads the risks, and leaves a
// campaign without a calendar exactly as it was.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const mem = new Map();
globalThis.localStorage = { getItem: key => mem.get(key) ?? null, setItem: (key, value) => mem.set(key, String(value)), removeItem: key => mem.delete(key) };
globalThis.sessionStorage = globalThis.localStorage;
globalThis.fetch = async url => { const body = await readFile(fileURLToPath(new URL(url)), 'utf8'); return { ok: true, status: 200, json: async () => JSON.parse(body) }; };
const v = `?v=${(await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)[1]}`;
const engine = await import(`../src/core/campaign-engine.js${v}`), plan = await import(`../src/core/campaign-plan.js${v}`), { makeDemoState } = await import(`../src/data/simulation/demo.js${v}`);
const parties = JSON.parse(await readFile(new URL('../src/data/real/parties.json', import.meta.url), 'utf8')), party = parties.find(item => item.id === 'party-registro-p1-2022-63-ir'), base = makeDemoState();
const player = { ...base.dataset.politicians[0], partyId: party.id, region: 'Lombardia', municipality: 'Milano' };
const make = id => { const c = engine.createCampaign({ career: { ...base.career, id, partyId: party.id }, player, statistics: base.dataset.statistics, partyCatalog: parties, currentDate: '2026-09-25', config: { electionType: 'comunale', role: 'sindaco', objective: 'win', strategy: 'territorio' } }); c.nomination.status = 'approved'; c.candidates.find(item => item.isPlayer).resources.money = 9000; return c; };
let count = 0; const ok = (value, text) => { assert.ok(value, text); count++; }, fails = (run, pattern, text) => { assert.throws(run, pattern, text); count++; };

const start = make('piano');
assert.deepEqual(plan.runDays(start, 10, engine.advanceCampaign), engine.advanceCampaign(start, 10)); count++;
let c = plan.addToPlan(start, { activityId: 'door_to_door', day: start.day + 2 });
ok(plan.planOf(c).items.length === 1 && !start.plan, 'Il calendario non tocca la campagna di partenza.');
fails(() => plan.addToPlan(c, { activityId: 'citizen_meeting', day: start.day + 3 }), /c’è già/, 'Due attività negli stessi giorni.');
fails(() => plan.addToPlan(c, { activityId: 'rally', day: c.totalDays - 1 }), /prima del voto/, 'Non finisce prima del voto.');
fails(() => plan.addToPlan(c, { activityId: 'crisis_response', day: c.day + 8 }), /sul momento/, 'La crisi non si pianifica.');
fails(() => plan.addToPlan(c, { activityId: 'citizen_meeting', day: c.day - 1 }), /da oggi/, 'Non nel passato.');
c = plan.addToPlan(c, { activityId: 'rally', day: start.day + 5 });
c = plan.addToPlan(c, { activityId: 'party_meeting', day: start.day + 9 });
const budget = plan.planBudget(c); ok(budget.committed === 650 + 4200 + 250 && budget.free === budget.money - budget.committed, 'I fondi impegnati sono la somma delle attività.');
const after = plan.runDays(c, 7, engine.advanceCampaign);
ok(after.day === start.day + 8, `Il comizio comincia dentro la settimana e finisce quando deve (giorno ${after.day}).`);
ok(plan.planOf(after).items.length === 1 && plan.planOf(after).review.length === 2 && plan.planOf(after).review.every(item => item.planned), 'Le due attività sono state svolte.');
ok(plan.planOf(after).review.every(item => ['buono', 'normale', 'negativo'].includes(item.verdict) && Number.isFinite(item.gained)), 'Ogni attività ha un giudizio.');
const broke = plan.addToPlan(start, { activityId: 'rally', day: start.day + 1 }); broke.candidates.find(item => item.isPlayer).resources.money = 0;
const skipped = plan.runDays(broke, 5, engine.advanceCampaign);
ok(plan.planOf(skipped).review.length === 0 && /saltata/.test(plan.planOf(skipped).log[0].text) && skipped.day === start.day + 5, 'Senza fondi l’attività salta e il motivo è scritto.');
ok(plan.risksOf(broke).some(item => /costa più/.test(item.title)), 'Il rischio di bilancio è segnalato.');
let g = plan.setGoal(start, 'volontari'); g = plan.setGoal(g, 'tema'); g = plan.setGoal(g, 'fondi');
fails(() => plan.setGoal(g, 'consenso'), /Al massimo/, 'Tre obiettivi al massimo.');
fails(() => plan.setGoal(g, 'tema'), /già/, 'Un obiettivo una volta sola.');
const quality = g.crew.quality;
let t = g; for (let i = 0; i < 4 && plan.planOf(t).goals.find(item => item.id === 'tema').status === 'aperto'; i++) { t.candidates.find(item => item.isPlayer).resources.money = 9000; t = plan.performTracked(t, 'debate_prep', {}); }
ok(plan.planOf(t).goals.find(item => item.id === 'tema').status === 'raggiunto' && t.crew.quality > quality, 'Un obiettivo raggiunto dà forza alla squadra.');
t = plan.runDays(t, t.totalDays - t.day - 1, engine.advanceCampaign);
ok(plan.planOf(t).goals.every(item => item.status !== 'aperto'), 'Alla scadenza ogni obiettivo è giudicato.');
const end = plan.runDays(plan.addToPlan(start, { activityId: 'citizen_meeting', day: start.day + 1 }), start.totalDays, engine.advanceCampaign);
ok(end.status !== 'active' || end.stage === 'ballottaggio', 'La campagna arriva al voto anche con un calendario.');
ok(plan.campaignRoom(end.status === 'active' ? { ...end, status: 'finished' } : end) === null, 'Finita la campagna la sala chiude.');
// determinism: same calendar, same result
const again = plan.runDays(c, 7, engine.advanceCampaign); assert.deepEqual({ ...again, campaign: 0 }, { ...after, campaign: 0 }); count++;
const { classOf } = await import(`../src/core/mp-commands.js${v}`);
ok(['planCampaignActivity', 'unplanCampaignActivity', 'setCampaignGoal'].every(name => /^play$/i.test(classOf(name))), 'I comandi valgono anche nel Multiplayer.');
console.log(`check-campaign-plan: ${count} superati`);
