// How the bonds of the personal life move over the years, reproducible: four ways of living (nobody is ever called, one call a week, an evening with the family and one with the friends every two weeks, regular care), several
// lives each, on the real engine. Prints the average bond of every person after 13/26/52/104/156 weeks and the week in which it becomes «Distante». Usage: node scripts/simulate-personal-bonds.mjs
import { createPersonal, deepenPersonal, advancePersonal, doPersonal, decidePersonal, personalView, PERSONAL_EVENTS } from '../src/core/personal-engine.js';
const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const STYLES = { 'mai nessuno': () => [], 'una telefonata a settimana': () => ['telefonata'], 'famiglia e amici ogni due settimane': w => w % 2 ? ['famiglia'] : ['amici'], 'cura regolare': w => [['famiglia', 'figli'], ['genitori', 'coppia'], ['famiglia', 'amici'], ['telefonata', 'visita']][w % 4] };
const LIVES = 24, MARKS = [13, 26, 52, 104, 156];
export function simulate(style, { lives = LIVES, weeks = 156 } = {}) {
  const sums = {}, first = {};
  for (let life = 0; life < lives; life++) {
    const rand = seeded(1000 + life * 77); let p = deepenPersonal({ ...createPersonal({ week: 1, rand }), enabled: true }, `vita-${life}`);
    for (let week = 2; week <= weeks + 1; week++) {
      p = advancePersonal(p, { week, date: null, rand, pressure: 40 }).personal;
      if (p.pending) { const choices = PERSONAL_EVENTS.find(item => item.id === p.pending.id).choices; try { const out = decidePersonal(p, choices[Math.floor(rand() * choices.length)].id, { week }); p = out.personal ?? out; } catch { /* the event expires by itself */ } }
      for (const id of STYLES[style](week)) { try { const out = doPersonal(p, id, { week, ap: 6, funds: 1e6 }); p = out.personal ?? out; } catch { /* a pause between two of the same */ } }
      for (const person of personalView(p, { week, ap: 6 }).people) { const role = person.role; if (MARKS.includes(week - 1)) { const s = ((sums[role] ??= {})[week - 1] ??= [0, 0]); s[0] += person.bond; s[1] += 1; } if (person.mood === 'distante') ((first[role] ??= {})[`${life}|${person.id}`] ??= week); }
    }
  }
  return Object.fromEntries(Object.entries(sums).map(([role, marks]) => { const weeksTo = Object.values(first[role] ?? {}).sort((a, b) => a - b); return [role, { bond: Object.fromEntries(Object.entries(marks).map(([w, [sum, n]]) => [w, Math.round(sum / n)])), distant: weeksTo.length, median: weeksTo[Math.floor(weeksTo.length / 2)] ?? null, earliest: weeksTo[0] ?? null }]; }));
}
if (process.argv[1]?.endsWith('simulate-personal-bonds.mjs')) for (const style of Object.keys(STYLES)) { console.log(`— ${style}`); for (const [role, row] of Object.entries(simulate(style))) console.log(`  ${role.padEnd(9)} legame medio ${MARKS.map(w => `${w}ª ${row.bond[w] ?? '—'}`).join(' · ')} | «Distante»: ${row.distant ? `${row.distant} persone, dalla ${row.earliest}ª, a metà ${row.median}ª` : 'mai'}`); }
