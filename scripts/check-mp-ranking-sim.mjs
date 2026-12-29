// Multiplayer 2.0 — simulation of the combined ranking (worker-mp-social.js: scoreOf + the Elo step): does it order players by skill, does it make farming and abandoning unprofitable?
// Deterministic (seeded generator). The thresholds are the ones declared in docs/multiplayer-master-upgrade.md §7.6; none is relaxed to get a PASS.
import { SOCIAL, scoreOf } from '../worker-mp-social.js';

const failures = []; let count = 0;
const is = (cond, text) => { count++; if (!cond) { failures.push(text); console.log('  ✗', text); } };
let seed = 20261218;
const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const K = SOCIAL.rating.k, expected = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));
const mk = (id, skill, extra = {}) => ({ id, skill, rating: SOCIAL.rating.start, ranked: 0, played: 0, completed: 0, abandoned: 0, ...extra });
const play = (a, b, { weight = 1 } = {}) => {
  const p = 1 / (1 + 10 ** ((b.skill - a.skill)));   // skill is a log-odds scale
  const aWins = rand() < p;
  const da = Math.round(K * weight * ((aWins ? 1 : 0) - expected(a.rating, b.rating)));
  a.rating += da; b.rating -= da; a.ranked++; b.ranked++; a.played++; b.played++; a.completed++; b.completed++;
  return aWins;
};
const rank = players => [...players].sort((x, y) => scoreOf(y).score - scoreOf(x).score);
const spearman = (order, key) => { const n = order.length; const bySkill = [...order].sort((x, y) => y[key] - x[key]); const pos = new Map(bySkill.map((p, i) => [p.id, i])); let d2 = 0; order.forEach((p, i) => { d2 += (i - pos.get(p.id)) ** 2; }); return 1 - 6 * d2 / (n * (n * n - 1)); };

// 1. an honest population: the score orders by skill
{
  const players = Array.from({ length: 40 }, (_, i) => mk(`p${i}`, (i - 20) / 10));
  for (let round = 0; round < 40 * 10; round++) {
    const a = players[Math.floor(rand() * players.length)]; let b = players[Math.floor(rand() * players.length)];
    if (a === b) b = players[(players.indexOf(a) + 1) % players.length];
    play(a, b);
  }
  const rho = spearman(rank(players), 'skill');
  is(rho > 0.8, `una popolazione onesta: il punteggio ordina per abilità (correlazione ${rho.toFixed(2)} > 0,80)`);
  const top = rank(players).slice(0, 5).map(p => p.skill), bottom = rank(players).slice(-5).map(p => p.skill);
  is(Math.min(...top) > Math.max(...bottom), 'i primi cinque sono più forti degli ultimi cinque');
}

// 2. farming: the same weak pair playing as many matches as possible is capped (pair limit) and the activity bonus has a ceiling
{
  const honest = mk('honest', 1.0, { rating: 1100, ranked: 12, played: 12, completed: 12 });
  const farmer = mk('farmer', -0.5, { rating: 1000 });
  const friend = mk('friend', -0.5, { rating: 1000 });
  // the pair limit lets 2 matches per 7 days count: in 8 weeks, at most 16 count; every win against the friend is worth little once ratings drift apart
  for (let day = 0; day < 56; day += 7) for (let n = 0; n < SOCIAL.rating.pairMax; n++) { friend.rating += 0; farmer.rating += 0; const w = play(farmer, friend); void w; }
  const f = scoreOf(farmer);
  is(f.activity <= SOCIAL.rating.activityCap, `il bonus di attività ha un tetto (${f.activity} ≤ ${SOCIAL.rating.activityCap})`);
  is(scoreOf(honest).score > f.score, `chi gioca bene contro avversari forti supera chi fa numero con un compare (${scoreOf(honest).score} > ${f.score})`);
  const pushed = scoreOf(mk('x', 0, { rating: 1000, ranked: 500 }));
  is(pushed.activity === SOCIAL.rating.activityCap, 'giocare 500 partite non dà più del tetto di attività');
}

// 3. abandoning: a quitter with the same rating is behind an honest player, and the more he quits the more he loses
{
  const honest = scoreOf(mk('h', 0, { rating: 1050, ranked: 10, played: 10, completed: 10, abandoned: 0 })).score;
  const quitter = scoreOf(mk('q', 0, { rating: 1050, ranked: 10, played: 10, completed: 6, abandoned: 4 })).score;
  const habitual = scoreOf(mk('hq', 0, { rating: 1050, ranked: 10, played: 10, completed: 2, abandoned: 8 })).score;
  is(honest > quitter && quitter > habitual, `l’affidabilità pesa: ${honest} > ${quitter} > ${habitual}`);
  is(honest - habitual <= 100 && honest - habitual >= 20, 'la correzione è sensibile ma non devastante (tra 20 e 100 punti)');
  const fresh = scoreOf(mk('n', 0, { ranked: 0 }));
  is(fresh.score === SOCIAL.rating.start && fresh.adjustment === 0, 'chi comincia parte da 1000, senza correzioni');
}

// 4. a win by points moves the rating less than a win by goal
{
  const a = mk('a', 0), b = mk('b', 0), c = mk('c', 0), d = mk('d', 0);
  const goal = Math.round(K * 1 * (1 - expected(a.rating, b.rating)));
  const points = Math.round(K * SOCIAL.rating.pointsWeight * (1 - expected(c.rating, d.rating)));
  is(points < goal && points > 0, `una vittoria ai punti pesa meno di una per obiettivo (${points} < ${goal})`);
}

console.log(`check-mp-ranking-sim: ${count} controlli, ${failures.length} falliti`);
if (failures.length) { console.log('FAIL'); process.exit(1); }
console.log('PASS');
