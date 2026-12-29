// THE GOAL OF THE WEEK for clubs of 2, 3, 5, 10, 20 and 30 people who play: how often each step is reached, with the numbers that were the same for all (3, 8, 15) and with the ones that follow the size (data/club-rules.js). How many matches a
// person plays in a week is an assumption, three habits of them: it is printed with the result.     node scripts/sim-club-goal.mjs [--weeks=20000]
import { CLUB_GOAL, goalSteps } from '../src/data/club-rules.js';
const WEEKS = Number(process.argv.find(a => a.startsWith('--weeks='))?.split('=')[1] ?? 20_000), HABITS = { tranquillo: [.45, .3, .15, .1], normale: [.2, .3, .25, .25], intenso: [.05, .15, .25, .55] };   // chances of bringing 0, 1, 2, 3 matches
const bring = odds => { let r = Math.random(); for (let n = 0; n < 3; n++) { if (r < odds[n]) return n; r -= odds[n]; } return 3; }, pct = n => `${Math.round(n / WEEKS * 100)}%`;
console.log(`Partite portate a testa in una settimana (0, 1, 2, 3): ${Object.entries(HABITS).map(([k, v]) => `${k} ${v.map(x => `${x * 100}%`).join(', ')}`).join('; ')}\n`);
console.log('| Persone | Massimo possibile | Traguardi prima | Traguardi adesso | Abitudine | Prima: 1°, 2°, 3° | Adesso: 1°, 2°, 3° |\n| ---: | ---: | --- | --- | --- | --- | --- |');
for (const people of [2, 3, 5, 10, 20, 30]) for (const [habit, odds] of Object.entries(HABITS)) { const now = goalSteps('2027-01-04', people).map(s => s.at), was = CLUB_GOAL.steps.map(s => s.at), hit = [[0, 0, 0], [0, 0, 0]];
  for (let w = 0; w < WEEKS; w++) { const each = Array.from({ length: people }, () => bring(odds)), total = each.reduce((a, b) => a + b, 0), two = each.filter(Boolean).length >= CLUB_GOAL.people; [was, now].forEach((list, k) => list.forEach((at, i) => { if (two && total >= at) hit[k][i]++; })); }
  console.log(`| ${people} | ${people * CLUB_GOAL.each} | ${was.join(', ')} | ${now.join(', ')} | ${habit} | ${hit[0].map(pct).join(', ')} | ${hit[1].map(pct).join(', ')} |`); }
