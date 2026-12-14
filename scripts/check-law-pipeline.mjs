// The pipeline of «Attuazione»: for each law the measure and its owner, the stage and its deadline, the territorial coverage, the cost, the obstacles, the effects observed and the promise it keeps.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const module = path => import(new URL(`../${path}${build ? `?v=${build}` : ''}`, import.meta.url).href);
const E = await module('src/core/law-cycle-engine.js');
const V = await module('src/ui/people-view.js');

const law = { id: 'legge-sanita-1', title: 'Più medici nei pronto soccorso', category: 'Sanità', area: 'sanita', origin: 'governo', stage: 'approved', updatedAt: '2026-11-03' };
const society = { trust: 50, satisfaction: 50, economy: { unemployment: 8 }, publicFinance: { headroom: 50 } };
let cycle = E.createLawCycle();
const promise = { id: 'promessa-1', label: 'Sanità', area: 'sanita', status: 'in-corso', progress: 40 };
const rand = (() => { let n = 7; return () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; })();
let seen = new Set();
for (let week = 1; week <= 60; week++) {
  const step = E.advanceLawCycle(cycle, { week, date: '2026-11-03', laws: [law], society, rand, playerPremier: true });
  cycle = step.cycle;
  const view = E.lawCycleView(cycle, { week, capital: 5, promises: [promise] });
  const row = [...view.items, ...view.done][0];
  assert.ok(row, 'La legge entra nel ciclo.');
  assert.ok(Array.isArray(row.obstacles) && row.coverage >= 0 && row.coverage <= 100 && Number.isFinite(row.cost), `Settimana ${week}: ostacoli, copertura e costo sono numeri veri.`);
  assert.equal(row.promise?.id, 'promessa-1', 'La promessa sulla stessa area è collegata.');
  if (!row.outcome) assert.ok(Number.isInteger(row.weeksLeft) && row.weeksLeft >= 0, 'Una legge in corso ha una scadenza in settimane.');
  if (row.stage === 'attuazione') seen.add('attuazione');
  if (row.stage === 'attuazione') assert.ok(row.coverage < 100 || row.weeksLeft === 0, 'In attuazione la copertura cresce ma non è completa prima della fine.');
  if (row.stage === 'risultati') { assert.equal(row.coverage, 100); assert.ok(row.effects && ['riuscita', 'mista', 'fallita'].includes(row.effects.verdict) && row.weeksLeft === null, 'Ai risultati: effetti osservati e nessuna scadenza.'); seen.add('risultati'); }
  if (row.stage !== 'attuazione' && row.stage !== 'risultati') assert.equal(row.coverage, 0, 'Prima dell’attuazione nessuna copertura.');
}
assert.ok(seen.has('attuazione') && seen.has('risultati'), 'In 60 settimane la legge arriva ai risultati.');
// no promise on another area → none linked
const other = E.lawCycleView(cycle, { week: 61, promises: [{ ...promise, area: 'scuola' }] });
assert.equal([...other.items, ...other.done][0].promise, null, 'Nessuna promessa sullo stesso tema, nessun collegamento.');
// a stalled decree is an obstacle
const stalled = E.pipelineOf({ stage: 'decreti', issue: 'decreti-fermi', efficacy: 0.6, stageSince: 3, due: 8, spent: 0 }, { week: 5 });
assert.ok(stalled.obstacles.some(text => /fermi/.test(text)) && stalled.weeksLeft === 3, 'Decreti fermi: ostacolo dichiarato, tre settimane alla scadenza.');
assert.ok(E.pipelineOf({ stage: 'attuazione', efficacy: 0.3, stageSince: 3, due: 8, spent: 0 }, { week: 4 }).obstacles.some(text => /efficacia/i.test(text)), 'Efficacia bassa: ostacolo dichiarato.');
// the page draws all of it
const html = V.renderLawCyclePage({}, E.lawCycleView(cycle, { week: 30, promises: [promise] }));
const html2 = V.renderLawCyclePage({}, E.lawCycleView({ ...cycle, items: cycle.items.map(item => ({ ...item, outcome: null, stage: 'attuazione', stageSince: 20, due: 28 })) }, { week: 24, promises: [promise] }));
for (const word of ['Copertura sul territorio', 'Costo finora', 'Ostacoli', 'Effetti osservati', 'Promessa collegata', 'prossimo passo entro']) assert.ok(html2.includes(word), `La pagina mostra «${word}».`);
assert.ok(/Copertura sul territorio[\s\S]*50%/.test(html2), 'Copertura a metà dell’attuazione: 50%.');
console.log('Pipeline di attuazione verificata: scadenza in settimane, copertura 0 → 100 per fase, costo, ostacoli (decreti fermi, efficacia bassa), effetti e verdetto alla fine, promessa collegata per tema, pagina completa.');
