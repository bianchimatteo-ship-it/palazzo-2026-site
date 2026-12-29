// How long should a match last? Whole personal tracks of the Multiplayer simulated for every candidate length (weeks), game and skill, with PAIRED seeds: the same hundred matches for every option, so a
// difference between two lengths is the length and not the luck. It decides nothing: it prints the numbers the durations of duel-rules.js are chosen from (and the parity of the Corsa with independent or
// common public events). Usage: node scripts/sim-mp-durations.mjs [--seeds 100] [--jobs 8] [--json file]. It reads the engine only: no file of the game changes, no server, no database.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(part => { const [key, ...value] = part.trim().split(' '); return [key, value.join(' ') || true]; }));
const SEEDS = Number(args.seeds ?? 100), WEEKS = { corsa: [12, 20, 24, 26, 30], partito: [6, 12, 20, 24, 26, 30] }, SKILLS = ['casuale', 'medio', 'difficile'];
const mean = list => list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : 0;

if (args.worker) {
  const { cfgOf, playOf, setupsOf } = await import('./lib/track-sim.mjs');
  const { createTrack, fieldNegotiate, stepTrack, trackEnd, trackMetrics, weeksPlayed } = await import('../duel/duel-tracks.js');
  const { scheduleEvents } = await import('../duel/duel-engine.js');
  const { negotiateAs } = await import('./lib/track-sim.mjs');
  const [game, weeksText, skill, from, to, calendar] = String(args.worker).split(',');
  const weeks = Number(weeksText), rows = [];
  for (let i = Number(from); i < Number(to); i++) for (const seat of ['A', 'B']) {
    const seed = `durata-${i}`, config = { ...cfgOf(game, 'async', { weeks: 12, scenario: undefined }), weeks }, setups = setupsOf(seed, game);
    let world = createTrack({ seed, config, seat, setups });
    if (calendar === 'comune' && game === 'corsa') { const own = world.seed; world.seed = seed; world.events = scheduleEvents(world); world.seed = own; }   // the same public year, personal dice
    world = negotiateAs(fieldNegotiate(world, { own: true }), skill);
    const history = [], plans = [];
    for (let week = 0; week < 40 && world.status === 'running'; week++) {
      const plan = playOf(skill, world); plans.push(plan.activities.map(item => item.id).sort().join());
      world = stepTrack(world, plan).world;
      if (world.status === 'running') world = negotiateAs(fieldNegotiate(world, { own: true }), skill);
      history.push(trackMetrics(world));
    }
    const me = world.parties.A, end = trackEnd(world), repeated = plans.filter((plan, at) => at > 0 && plans.slice(Math.max(0, at - 3), at).includes(plan)).length / Math.max(1, plans.length - 1);
    rows.push({ i, seat, end: end.state, week: end.week, played: weeksPlayed(world), election: world.electionWeek, funds: Math.round(me.res.funds), treasury: Math.round(me.res.treasury), capital: me.res.capital, repeated, seedWorld: world.seed, history: history.map(({ week, value, share, seats, rep, reached }) => ({ week, value, share, seats, rep, reached })) });
  }
  await new Promise(done => process.stdout.write(JSON.stringify(rows), done)); process.exit(0);
}
const jobs = [], step = 25;
for (const game of Object.keys(WEEKS)) for (const weeks of WEEKS[game]) for (const skill of SKILLS) for (const calendar of game === 'corsa' ? ['indipendente', 'comune'] : ['comune']) {
  if (calendar === 'comune' && game === 'corsa' && ![12, 20, 24].includes(weeks)) continue;
  for (let from = 0; from < SEEDS; from += step) jobs.push([game, weeks, skill, from, Math.min(SEEDS, from + step), calendar]);
}
jobs.sort((a, b) => (b[2] === 'difficile') - (a[2] === 'difficile') || b[1] - a[1]);
const data = new Map(), size = Number(args.jobs ?? Math.max(1, availableParallelism() - 2));
await Promise.all(Array.from({ length: size }, async () => { for (let job; (job = jobs.shift());) {
  const rows = await new Promise((done, fail) => { let out = ''; const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--worker', job.join(',')], { stdio: ['ignore', 'pipe', 'inherit'] }); child.stdout.on('data', chunk => { out += chunk; }); child.on('exit', code => code ? fail(new Error(`simulazione ${job.join(' ')} fallita`)) : done(JSON.parse(out))); });
  const key = [job[0], job[1], job[2], job[5]].join('|'); data.set(key, [...(data.get(key) ?? []), ...rows]);
} }));
const { compareTracks } = await import('../duel/duel-tracks.js');
// who wins a match between two tracks: first to the goal (the sooner week), else the comparison of the server
const winnerOf = (seed, a, b) => { const wa = a.end === 'reached' ? a.week : Infinity, wb = b.end === 'reached' ? b.week : Infinity; if (wa !== wb) return wa < wb ? 'A' : 'B'; return compareTracks({ seed, tracks: { A: { played: a.played, history: a.history }, B: { played: b.played, history: b.history } } }).winner; };
const pct = value => `${Math.round(value * 1000) / 10}%`, summary = [];
for (const game of Object.keys(WEEKS)) for (const weeks of WEEKS[game]) for (const calendar of ['indipendente', 'comune']) {
  const of = skill => data.get([game, weeks, skill, calendar].join('|')); if (!of('medio')) continue;
  const at = (skill, i, seat) => of(skill).find(row => row.i === i && row.seat === seat);
  const versus = (strong, weak) => { let won = 0; for (let i = 0; i < SEEDS; i++) for (const [x, y] of [['A', 'B'], ['B', 'A']]) { const s = at(strong, i, x), w = at(weak, i, y); if ((x === 'A' ? winnerOf(`durata-${i}`, s, w) : winnerOf(`durata-${i}`, w, s)) === x) won++; } return won / SEEDS / 2; };
  const seatA = skill => { let won = 0; for (let i = 0; i < SEEDS; i++) if (winnerOf(`durata-${i}`, at(skill, i, 'A'), at(skill, i, 'B')) === 'A') won++; return won / SEEDS; };
  // comeback: who is behind at half of the match and wins it
  let behind = 0, back = 0, same = 0; for (let i = 0; i < SEEDS; i++) { const a = at('medio', i, 'A'), b = at('medio', i, 'B'), half = Math.floor(weeks / 2) - 1, x = a.history[Math.min(half, a.history.length - 1)], y = b.history[Math.min(half, b.history.length - 1)]; if (x.share !== y.share) { behind++; if (winnerOf(`durata-${i}`, a, b) !== (x.share > y.share ? 'A' : 'B')) back++; } if (JSON.stringify(a.history) === JSON.stringify(b.history)) same++; }
  const row = { game, weeks, calendar, election: of('medio')[0].election, after: weeks - of('medio')[0].election };
  for (const skill of SKILLS) { const rows = of(skill), reached = rows.filter(item => item.end === 'reached'); row[skill] = { reached: mean(rows.map(item => item.end === 'reached' ? 1 : 0)), week: mean(reached.map(item => item.week)), funds: mean(rows.map(item => item.funds)), treasury: mean(rows.map(item => item.treasury)), capital: mean(rows.map(item => item.capital)), repeated: mean(rows.map(item => item.repeated)), seatA: seatA(skill) }; }
  row.mediumBeatsCasual = versus('medio', 'casuale'); row.strongBeatsMedium = versus('difficile', 'medio'); row.comeback = behind ? back / behind : 0; row.identical = same / SEEDS;
  summary.push(row);
  console.log(`${game} ${weeks} sett · eventi ${calendar} · voto sett. ${row.election} (+${row.after}) · obiettivo ${SKILLS.map(skill => `${skill} ${pct(row[skill].reached)}${row[skill].week ? ` (sett. ${row[skill].week.toFixed(1)})` : ''}`).join(', ')} · medio>casuale ${pct(row.mediumBeatsCasual)} · forte>medio ${pct(row.strongBeatsMedium)} · posto A ${SKILLS.map(skill => pct(row[skill].seatA)).join('/')} · rimonte ${pct(row.comeback)} · uguali ${pct(row.identical)} · ripetute ${pct(row.medio.repeated)} · capitale ${SKILLS.map(skill => row[skill].capital.toFixed(0)).join('/')} · tesoreria ${SKILLS.map(skill => Math.round(row[skill].treasury / 1000)).join('/')}k`);
}
if (args.json) writeFileSync(String(args.json), JSON.stringify({ seeds: SEEDS, summary }, null, 1));
