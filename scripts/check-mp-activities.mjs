// The seven activities of the leader of a party that need somebody or something in front (corrente, incontro-parlamentare, selezione-candidati, replica-polemica, corso-politiche, assegnazione-responsabilita,
// pianificazione-campagna) in the engine of the Multiplayer: condition, target, cost, effect, risk, weekly limit, what arrives weeks later, what the other player sees, the texts in English, and the matches created
// before them. No PASS unless every assertion held.
import assert from 'node:assert/strict';
import { WEEKLY_ACTIVITIES } from '../src/data/simulation/career-rules.js';
import { CATALOG, activityBlock, activityTargets, createDuel, jsonClone, optionsFor, resolveWeek, validateDecisions, viewFor } from '../duel/duel-engine.js';
import { AREAS, LISTS_WEEKS, THEMES } from '../duel/duel-rules.js';
import { aiDecide, aiPlayerSetup, redactedWorld } from '../duel/duel-ai.js';
import { cfgOf } from './lib/track-sim.mjs';
import * as I18N from '../src/core/i18n.js';
import { createIndependentDetector } from './lib/i18n-independent.mjs';
let count = 0; const ok = (value, text) => { assert.ok(value, text); count++; };
const SEVEN = ['corrente', 'incontro-parlamentare', 'selezione-candidati', 'replica-polemica', 'corso-politiche', 'assegnazione-responsabilita', 'pianificazione-campagna'];
const world = (seed = 'sette', game = 'corsa', weeks = 20) => { const w = createDuel({ seed, config: cfgOf(game, 'async', { weeks, scenario: undefined }), players: { A: aiPlayerSetup(`${seed}a`, 'medio'), B: aiPlayerSetup(`${seed}b`, 'medio') } }); w.parties.A.res.funds = 90000; w.parties.A.res.capital = 18; return w; };
const targetOf = (w, id) => activityTargets(w, 'A', CATALOG[id])?.[0].id;
const pick = (w, id, target = targetOf(w, id)) => ({ activities: [target ? { id, target } : { id }] });
const play = (w, plan) => resolveWeek(w, { A: plan, B: { activities: [] } });
const open = id => { const w = world(); if (id === 'selezione-candidati') w.week = w.electionWeek - 3; if (id === 'replica-polemica') w.parties.A.setback = w.week; return w; };

for (const id of SEVEN) {
  const a = CATALOG[id], real = WEEKLY_ACTIVITIES.find(item => item.id === id), w = open(id);
  ok(a && JSON.stringify([a.cost, a.effects, a.risk, a.weekly, a.later]) === JSON.stringify([real.cost ?? {}, real.effects, real.risk ?? null, real.weekly, real.later ?? null]), `${id}: costi, effetti, rischio, limite e seguito della carriera`);
  const check = validateDecisions(w, 'A', pick(w, id)); ok(check.ok, `${id}: si può fare quando le condizioni ci sono (${check.errors.join(' ')})`);
  const scale = 8; ok(check.cost.ap === (a.cost.ap ?? 0) && check.cost.capital === (a.cost.capital ?? 0) && check.cost.funds === (a.cost.funds ?? 0) * scale, `${id}: il costo è quello dichiarato`);
  const many = { activities: Array.from({ length: a.weekly + 1 }, () => pick(w, id).activities[0]) }; ok(!validateDecisions(w, 'A', many).ok, `${id}: il limite settimanale vale`);
  if (a.target) {
    ok(!validateDecisions(w, 'A', { activities: [{ id }] }).ok && !validateDecisions(w, 'A', { activities: [{ id, target: 'inventato' }] }).ok, `${id}: senza un bersaglio vero il piano è rifiutato`);
    ok(activityTargets(w, 'A', a).length === { area: Object.keys(AREAS).length, group: w.ai.length, theme: Object.keys(THEMES).length }[a.target], `${id}: i bersagli sono quelli della partita`);
  }
  const shown = optionsFor(w, 'A').activities.find(item => item.id === id); ok(shown && shown.blocked === null && Boolean(shown.targets) === Boolean(a.target), `${id}: la pagina riceve condizione e bersagli`);
  const none = play(w, { activities: [] }), done = play(w, pick(w, id)); ok(done.report.private.A.some(line => line.includes(a.label)), `${id}: compare nel rapporto della settimana`);
  ok(JSON.stringify(done.world.parties.A) !== JSON.stringify(none.world.parties.A), `${id}: cambia davvero lo stato del partito`);
  ok(!JSON.stringify(viewFor(done.world, 'B').parties.A).includes('expertise') && !JSON.stringify(viewFor(done.world, 'B').parties.A).includes('areas'), `${id}: l’avversario non vede le scelte interne`);
  ok(Boolean(done.world.parties.A.pending?.length) === Boolean(a.later), `${id}: ${a.later ? 'resta in arrivo il suo seguito' : 'nessun seguito dichiarato'}`);
}
// the effects, one by one
{ const w = open('corrente'), p = play(w, pick(w, 'corrente', 'territori')).world.parties.A; ok(p.areas.territori > 55 && p.areas.riformisti < 50 && p.areas.movimento < 50, 'corrente: un’area si avvicina e le altre si allontanano'); }
{ const w = world(); let lost = 0, kept = 0; for (let i = 0; i < 6; i++) { w.parties.A.areas = { riformisti: 20, territori: 20, movimento: 20 }; lost += play(w, { activities: [] }).world.parties.A.org.conflicts; w.parties.A.areas = { riformisti: 70, territori: 70, movimento: 70 }; kept += play(w, { activities: [] }).world.parties.A.org.cohesion - 60; } ok(lost / 6 > 21 && kept > 0, 'le aree contano: trascurate portano tensioni, ascoltate portano unità'); }
{ const w = open('incontro-parlamentare'), near = [...w.ai].sort((a, b) => Math.abs(a.lean - w.parties.A.lean) - Math.abs(b.lean - w.parties.A.lean)), gain = id => play(w, pick(w, 'incontro-parlamentare', id)).world.parties.A.closeness[id] ?? 0; ok(gain(near[0].id) > 0.2 && gain(near[0].id) >= gain(near.at(-1).id), 'incontro-parlamentare: avvicina il gruppo scelto, di più se la pensa allo stesso modo'); }
{ const w = world(); ok(/si aprono/.test(activityBlock(w, 'A', CATALOG['selezione-candidati']) ?? '') && w.electionWeek - w.week >= LISTS_WEEKS, 'selezione-candidati: prima dell’apertura delle liste non si può'); w.week = w.electionWeek - 2; const later = play(w, pick(w, 'selezione-candidati')).world.parties.A.pending[0]; ok(later.due === w.electionWeek, 'selezione-candidati: il seguito arriva alla chiusura delle liste, non dopo il voto'); }
{ const w = world(); w.poll.history = [{ week: 0, shares: { A: 15 } }, { week: 1, shares: { A: 15 } }]; const block = () => activityBlock(w, 'A', CATALOG['replica-polemica']); ok(block(), 'replica-polemica: senza polemica non si può'); w.poll.history[1].shares.A = 14; ok(!block(), 'replica-polemica: sondaggi in netto calo'); w.poll.history[1].shares.A = 15; w.parties.A.afflictions.push({ territory: 'sud', factor: 0.95, until: 3, from: 'B' }); ok(!block(), 'replica-polemica: campagna contro di te'); w.parties.A.afflictions = []; w.parties.A.setback = w.week; ok(!block(), 'replica-polemica: imprevisto recente'); }
{ const w = world(), theme = w.parties.A.priorities[0], after = play(w, pick(w, 'corso-politiche', theme)).world; ok(after.parties.A.expertise[theme] > 1, 'corso-politiche: la competenza sul settore cresce'); const focus = { activities: [], focus: { territory: 'sud', theme } }, sure = jsonClone(after), plain = jsonClone(after); plain.parties.A.expertise = {}; sure.parties.A.expertise[theme] = 6; ok(play(sure, focus).world.latent.sud.A > play(plain, focus).world.latent.sud.A, 'corso-politiche: la competenza rende di più la campagna su quel tema'); }
{ const w = world(); w.parties.A.staff = {}; ok(!validateDecisions(w, 'A', pick(w, 'assegnazione-responsabilita')).ok, 'assegnazione-responsabilita: serve qualcuno a cui affidare i compiti'); }
{ const w = world(); const p = play(w, pick(w, 'pianificazione-campagna')).world.parties.A; ok(p.res.prep > 11, 'pianificazione-campagna: la preparazione sale'); w.election = { week: 1 }; ok(!validateDecisions(w, 'A', pick(w, 'pianificazione-campagna')).ok, 'pianificazione-campagna: dopo il voto non ha senso'); }
// what was left behind arrives once, on its week
{ let w = play(open('replica-polemica'), { activities: [{ id: 'replica-polemica' }] }).world, seen = 0; const due = w.parties.A.pending[0].due; for (let i = 0; i < 6; i++) { const week = w.week, step = play(w, { activities: [] }); if (step.report.private.A.some(line => line.startsWith('Sviluppo di «Replica'))) { seen++; ok(week === due, 'il seguito arriva nella settimana prevista'); } w = step.world; } ok(seen === 1 && !w.parties.A.pending.length, 'il seguito arriva una volta sola'); }
// a match born before: no new field, same rules, nothing breaks; and the automatic player never reads them
{ const w = world('vecchia'); for (const seat of ['A', 'B']) for (const key of ['areas', 'expertise', 'pending', 'setback']) delete w.parties[seat][key]; const step = play(JSON.parse(JSON.stringify(w)), { activities: [{ id: 'cittadini' }] }); ok(step.world.week === 2 && viewFor(step.world, 'A').me.areas.territori === 50, 'una partita già iniziata continua, con le aree neutre'); }
{ const w = world(); w.parties.B.areas = { riformisti: 1 }; w.parties.B.expertise = { sanita: 5 }; w.parties.B.pending = [{ id: 'corrente', since: 1, due: 4 }]; w.parties.B.setback = 1; const seen = redactedWorld(w, 'A').parties.B; ok(['areas', 'expertise', 'pending', 'setback'].every(key => seen[key] === undefined), 'l’IA non legge la vita interna dell’avversario'); }
{ const used = new Set(); for (let i = 0; i < 6; i++) { let w = world(`ia-${i}`); while (w.status === 'running') { const plan = aiDecide(w, 'A', 'medio'); ok(validateDecisions(w, 'A', plan).ok, 'l’IA gioca piani validi'); plan.activities.forEach(item => used.add(item.id)); w = resolveWeek(w, { A: plan, B: aiDecide(w, 'B', 'base') }).world; } } ok(used.has('incontro-parlamentare') && used.has('replica-polemica'), 'l’IA usa anche le attività nuove'); }
// every text in English
{ await I18N.setLanguage?.('en'); const detect = createIndependentDetector(), texts = new Set(SEVEN.flatMap(id => { const a = CATALOG[id]; return [a.label, a.detail, a.risk?.label, a.later?.hint, a.later?.label, ...(a.later?.outcomes ?? []).map(item => item.label)]; }).filter(Boolean));
  const w = world(); w.parties.A.staff = {}; for (const id of SEVEN) { texts.add(activityBlock(w, 'A', CATALOG[id])); } w.election = { week: 1 }; texts.add(activityBlock(w, 'A', CATALOG['pianificazione-campagna'])); Object.values(AREAS).forEach(label => texts.add(label));
  texts.add('Sviluppo di «Replica a una polemica»: La polemica si spegne: i giornali passano ad altro.'); texts.add('Lavora con una corrente (Area dei territori): eseguita.');
  const left = [...texts].filter(Boolean).filter(text => { const out = I18N.translateText(text); return detect.reasonOf(out === text ? text : out); }); ok(!left.length, `testi non tradotti: ${left.join(' | ')}`); }
console.log(`Sette attività del Multiplayer: ${count} controlli superati.`);
