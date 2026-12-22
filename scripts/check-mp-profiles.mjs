// The three profiles of a leader (Organizzatore, Comunicatore, Negoziatore) must be a choice of style, not of strength: the same matches of «Partito contro partito» are played with each of them, by the same player, and no
// profile may beat another more than BOUND of the times. (In the Corsa the two players share party and profile.) Independent processes, one for each length and skill.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const BOUND = 0.68, SEEDS = 80, P = ['organizzatore', 'comunicatore', 'negoziatore'];
if (process.argv[2] === '--worker') {
  const { cfgOf, playTrack, setupsOf } = await import('./lib/track-sim.mjs'), { compareTracks } = await import('../duel/duel-tracks.js');
  const [weeks, skill] = process.argv[3].split(','), config = cfgOf('partito', 'async', { weeks: Number(weeks), scenario: undefined });
  const runs = Object.fromEntries(P.map(profile => [profile, Array.from({ length: SEEDS }, (_, i) => { const s = setupsOf(`profilo-${i}`); return playTrack({ seed: `profilo-${i}`, config, setups: { A: { ...s.A, profile }, B: s.B }, strategy: skill, negotiate: true }); })]));
  // a tie on every criterion goes to the draw of the seed: it counts as half
  const score = (i, a, b) => { const wa = a.end.state === 'reached' ? a.end.week : 99, wb = b.end.state === 'reached' ? b.end.week : 99; if (wa !== wb) return wa < wb ? 1 : 0; const out = compareTracks({ seed: `profilo-${i}`, tracks: { A: a, B: b } }); return out.deciding === 4 ? 0.5 : out.winner === 'A' ? 1 : 0; };
  const pairs = [[0, 1], [0, 2], [1, 2]].map(([x, y]) => [P[x], P[y], runs[P[x]].reduce((sum, run, i) => sum + score(i, run, runs[P[y]][i]), 0) / SEEDS]);
  process.stdout.write(JSON.stringify(pairs)); process.exit(0);
}
const jobs = [6, 12, 20].flatMap(weeks => ['casuale', 'medio'].map(skill => `${weeks},${skill}`));
const results = await Promise.all(jobs.map(job => new Promise((done, fail) => { let out = ''; const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--worker', job], { stdio: ['ignore', 'pipe', 'inherit'] }); child.stdout.on('data', chunk => { out += chunk; }); child.on('close', code => code ? fail(new Error(job)) : done([job, JSON.parse(out)])); })));
let bad = 0;
for (const [job, pairs] of results) for (const [a, b, rate] of pairs) { const wrong = rate > BOUND || rate < 1 - BOUND; if (wrong) bad++; console.log(`${wrong ? '✗' : '·'} ${job.replace(',', ' settimane, gioco ')}: ${a} batte ${b} nel ${Math.round(rate * 100)}% dei casi`); }
if (bad) { console.error(`${bad} coppie fuori dal limite del ${BOUND * 100}%.`); process.exit(1); }
console.log('Profili del leader equilibrati.');
