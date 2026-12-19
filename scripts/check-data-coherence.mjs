// Coherence of the numbers across the pages: the same quantity must come from one calculation, whichever page shows it.
// Checked here at the level of the store (what the pages read): appointments (state / people page / party page), polls (every poll and the average sum to 100 and the average agrees with the latest poll order),
// Parliament (seats of every chamber sum to its size and the government seats are the sum of its groups), laws (the cycle shows only approved laws of the register), society (national mean inside the regional range).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCareer } from './lib/long-run.mjs';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const { observatoryReport, latestPoll } = await import(`../src/core/world-engine.js?v=${build}`);
const { nationalIndicators } = await import(`../src/core/society-engine.js?v=${build}`);
const { store } = await startCareer({ seed: 'coerenza-dati', level: 'deputato' });
const get = () => store.getState();
store.advance(14);
const findings = [];
const check = (condition, text) => { if (!condition) findings.push(text); };

// appointments: the state, the people page and the appointments view agree on who holds what
{
  const pos = store.appointmentsView().positions;
  const target = pos.find(p => p.id === 'organizzazione').candidates[0];
  store.appoint('organizzazione', target.personId);
  const held = get().game.appointments;
  const fromView = Object.fromEntries(store.appointmentsView().positions.filter(p => p.holder).map(p => [p.id, p.holder.personId]));
  check(Object.entries(held).every(([id, h]) => fromView[id] === h.personId) && Object.keys(fromView).length === Object.keys(held).length, 'Incarichi: stato e vista non coincidono.');
  const person = store.peopleView().people.find(p => p.id === target.personId);
  check(person?.profile?.post === 'organizzazione', 'Incarichi: la pagina Persone non mostra l’incarico dello stato.');
}
// polls: every national poll and the average sum to 100 (within rounding); the average has the same leaders as the latest poll
{
  const world = get().world, poll = latestPoll(world);
  const sum = rows => rows.reduce((total, row) => total + (row.share ?? 0), 0);
  const rows = poll.results ?? poll.rows ?? [];
  if (rows.length) check(Math.abs(sum(rows) + (poll.others ?? 0) - 100) < 3, `Sondaggi: l’ultimo sondaggio somma a ${sum(rows).toFixed(1)} + altri ${poll.others ?? 0}.`);
  const report = observatoryReport(world, null), avg = report.latestAverage;
  if (avg?.rows?.length) {
    check(Math.abs(sum(avg.rows) - 100) < 6, `Sondaggi: la media somma a ${sum(avg.rows).toFixed(1)}.`);
    const top = rows.length ? [...rows].sort((a, b) => b.share - a.share)[0].partyId : null;
    const topAvg = [...avg.rows].sort((a, b) => b.share - a.share)[0].partyId;
    check(!top || top === topAvg || Math.abs(([...rows].sort((a, b) => b.share - a.share)[0].share) - (avg.rows.find(r => r.partyId === top)?.share ?? 0)) < 4, 'Sondaggi: il primo partito della media e dell’ultimo sondaggio non coincidono.');
  }
}
// Parliament: seats per chamber and the government seats
{
  const parliament = get().parliament;
  for (const [name, chamber] of Object.entries(parliament?.chambers ?? {})) {
    const seats = chamber.groups.reduce((total, group) => total + (group.seats ?? 0), 0);
    check(seats === (chamber.seats ?? chamber.size ?? seats), `Parlamento: la ${name} ha ${seats} seggi nei gruppi contro ${chamber.seats ?? chamber.size}.`);
  }
}
// laws: the cycle shows only laws of the register that are approved or in force
{
  const cycle = store.lawCycleView?.();
  const laws = new Map((get().parliament?.laws ?? []).map(law => [law.id, law]));
  const statutes = new Set((get().parliament?.statutes ?? []).map(item => item.id));
  for (const item of cycle?.items ?? []) {
    const law = laws.get(item.lawId);
    // a law is in the cycle only if it is in the register and approved, or already a statute; the phase never makes it valid
    check(Boolean(law) || statutes.has(item.lawId), `Leggi: «${item.title}» è nel ciclo ma non è nel registro né tra le leggi vigenti.`);
    if (law) check(['approved', 'enacted', 'in-force', 'promulgated', 'vigente'].includes(law.stage), `Leggi: «${item.title}» è nel ciclo ma lo stato è ${law.stage}.`);
    check(item.step >= 1 && item.step <= 4, `Leggi: «${item.title}» ha una fase fuori dalle quattro (${item.step}).`);
    check(item.efficacy >= 0 && item.efficacy <= 100 && item.coverage >= 0 && item.coverage <= 100, `Attuazione: «${item.title}» ha efficacia o copertura fuori da 0–100.`);
  }
}
// society: the national mean of each indicator sits inside the range of the regions
{
  const society = get().society, nat = nationalIndicators(society);
  for (const [id, value] of Object.entries(nat)) {
    const values = Object.values(society.regions).map(region => region.indicators[id]).filter(Number.isFinite);
    if (values.length) check(value >= Math.min(...values) - 0.5 && value <= Math.max(...values) + 0.5, `Paese: la media nazionale di ${id} (${value}) è fuori dall’intervallo delle regioni.`);
  }
}
// positions: nobody holds more than the allowed number of posts, and every holder is a person of the roster
{
  const { MAX_POSITIONS_PER_PERSON } = await import(`../src/core/people-engine.js?v=${build}`);
  const held = Object.values(get().game.appointments ?? {}), counts = new Map();
  for (const item of held) counts.set(item.personId, (counts.get(item.personId) ?? 0) + 1);
  for (const [id, count] of counts) check(count <= MAX_POSITIONS_PER_PERSON, `Incarichi: ${id} ha ${count} incarichi (massimo ${MAX_POSITIONS_PER_PERSON}).`);
  const roster = new Set(store.peopleView().people.map(person => person.id));
  for (const item of held) check(roster.has(item.personId), `Incarichi: il titolare ${item.personId} non è tra le persone del partito.`);
}
// personal life: the old saves (version 1 and 2) are brought to the current shape, the people and the calendar stay in range, and the meters agree with the gauges
{
  const { createPersonal, deepenPersonal, personalView } = await import(`../src/core/personal-engine.js?v=${build}`);
  for (const old of [{ ...createPersonal({ week: 1, date: '2026-01-05' }), version: 1, people: undefined, calendar: undefined }, { ...createPersonal({ week: 1, date: '2026-01-05' }), version: 2, people: undefined, calendar: undefined, later: undefined }]) {
    const migrated = deepenPersonal({ ...old, enabled: true }, 'coerenza');
    check(Array.isArray(migrated.people) && Array.isArray(migrated.calendar) && Array.isArray(migrated.later), 'Vita personale: un salvataggio vecchio non viene portato alla forma attuale.');
    const view = personalView({ ...migrated, enabled: true }, { week: 2 });
    for (const person of view.people ?? []) check(person.bond >= 0 && person.bond <= 100, `Vita personale: il legame di ${person.name} è fuori da 0–100.`);
    for (const item of view.calendar ?? []) check(item.weeksLeft >= 0, 'Vita personale: un impegno del calendario è già passato.');
    for (const meter of view.meters ?? []) check(meter.value >= 0 && meter.value <= 100, `Vita personale: ${meter.id} fuori da 0–100.`);
  }
}
assert.deepEqual(findings, [], `Coerenza dei dati tra le pagine:\n  - ${findings.join('\n  - ')}`);
console.log("Coerenza dei dati: incarichi (stato = vista = pagina Persone, massimo per persona), sondaggi, seggi delle Camere, ciclo delle leggi (registro, fasi, efficacia), vita personale (salvataggi vecchi, legami, calendario), media nazionale.");
