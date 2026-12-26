// Misura delle API sociali del Multiplayer su una D1 di prova (node:sqlite), con dati SINTETICI (nessun dato reale): un giocatore con 0 / 10 / 50 / 200 amici, richieste e sfide in attesa, presenze,
// impostazioni di privacy e partite concluse. Per ogni percorso: numero di query D1 e durata (p50 / p95 su più ripetizioni). Non è un benchmark di produzione: dice quante query fa il Worker e quanto
// pesa sul disco in memoria, per confrontare PRIMA e DOPO sullo stesso ambiente. `--json` stampa i numeri; senza opzioni il test controlla soltanto i limiti di query (non i millisecondi).
//   node scripts/bench-multiplayer-api.mjs [--json] [--reps=15]
import { createHarness } from './lib/mp-harness.mjs';
const JSON_OUT = process.argv.includes('--json');
const REPS = Number((process.argv.find(a => a.startsWith('--reps=')) ?? '--reps=15').split('=')[1]);
const quiet = process.emitWarning; process.emitWarning = () => {};
const SIZES = [0, 10, 50, 200];
const PATHS = ['/api/mp/rules', '/api/mp/matches', '/api/mp/open', '/api/mp/friends', '/api/mp/friends/activity', '/api/mp/hub', '/api/mp/stats', '/api/mp/ranking', '/api/mp/tournaments'];
const percentile = (list, p) => { const sorted = [...list].sort((a, b) => a - b); return sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)]; };

async function fixture(friends) {
  const h = createHarness();
  const db = h.db.sqlite;
  const at = h.now();
  h.addUsers('io');
  await h.call('io', 'GET', '/api/mp/matches');   // the Worker creates its tables on the first call
  const names = Array.from({ length: friends + 14 }, (_, i) => `amico${String(i).padStart(3, '0')}`);
  h.addUsers(...names);
  const id = name => `u-${name}`;
  const pair = (a, b) => (a < b ? [a, b] : [b, a]);
  // friends, with presence (a third online), privacy (one in five hides the activity) and two finished matches each
  names.slice(0, friends).forEach((name, i) => {
    const [x, y] = pair(id('io'), id(name));
    db.prepare('INSERT INTO mp_friends (user_a, user_b, since) VALUES (?, ?, ?)').run(x, y, at);
    if (i % 3 === 0) db.prepare('INSERT INTO mp_presence (user_id, state, match_id, seen_at) VALUES (?, ?, ?, ?)').run(id(name), 'online', null, at);
    if (i % 5 === 0) db.prepare('INSERT INTO mp_settings (user_id, presence, last_seen, activity, ranking, updated_at) VALUES (?, ?, 1, 0, 1, ?)').run(id(name), 'friends', at);
    for (let k = 0; k < 2; k++) {
      const match = `bench${String(i).padStart(4, '0')}x${k}aaaaaaaaaaaa`;
      db.prepare("INSERT INTO mp_matches (id, owner_id, mode, status, visibility, config, seed, created_at, updated_at, finished_at, winner_seat) VALUES (?, ?, 'human', 'finished', 'private', ?, 's', ?, ?, ?, 'a')").run(match, id(name), JSON.stringify({ scenario: 'comunale', weeks: 6 }), at, at, new Date(Date.parse(at) - (i * 2 + k) * 60000).toISOString());
      db.prepare("INSERT INTO mp_players (match_id, seat, user_id, kind, name, setup, joined_at) VALUES (?, 'a', ?, 'human', ?, '{}', ?)").run(match, id(name), name, at);
    }
  });
  // pending requests (10 received, 4 sent) and pending challenges
  names.slice(friends, friends + 10).forEach(name => db.prepare("INSERT INTO mp_friend_requests (from_user, to_user, status, created_at, updated_at) VALUES (?, ?, 'pending', ?, ?)").run(id(name), id('io'), at, at));
  names.slice(friends + 10, friends + 14).forEach(name => db.prepare("INSERT INTO mp_friend_requests (from_user, to_user, status, created_at, updated_at) VALUES (?, ?, 'pending', ?, ?)").run(id('io'), id(name), at, at));
  const expires = new Date(Date.parse(at) + 48 * 3600000).toISOString();
  names.slice(friends, friends + 3).forEach((name, i) => {
    const match = `benchch${i}aaaaaaaaaaaaaa`;
    db.prepare("INSERT INTO mp_matches (id, owner_id, mode, status, visibility, config, seed, created_at, updated_at) VALUES (?, ?, 'human', 'lobby', 'private', ?, 's', ?, ?)").run(match, id(name), JSON.stringify({ scenario: 'comunale', weeks: 6, objective: 'vincere-elezioni' }), at, at);
    db.prepare("INSERT INTO mp_challenges (id, match_id, from_user, to_user, status, created_at, expires_at, updated_at) VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)").run(`chal${i}aaaaaaaa`, match, id(name), id('io'), at, expires, at);
  });
  return h;
}

const report = {};
const failures = [];
for (const friends of SIZES) {
  const h = await fixture(friends);
  // counting every statement the Worker prepares
  let queries = 0; const prepare = h.db.prepare; h.db.prepare = sql => { queries++; return prepare(sql); };
  report[friends] = {};
  for (const path of PATHS) {
    const times = []; let counted = 0, status = 0;
    for (let i = 0; i < REPS; i++) {
      queries = 0; const t0 = performance.now();
      const r = await h.call('io', 'GET', path); status = r.status;
      times.push(performance.now() - t0); if (i === REPS - 1) counted = queries;
    }
    report[friends][path] = { status, queries: counted, p50: +percentile(times, 0.5).toFixed(2), p95: +percentile(times, 0.95).toFixed(2) };
  }
  if (friends === 200) { const q = report[200]; if (q['/api/mp/friends'].queries > 40 || q['/api/mp/friends/activity'].queries > 20) failures.push(`troppe query con 200 amici: /friends ${q['/api/mp/friends'].queries}, /friends/activity ${q['/api/mp/friends/activity'].queries}`); }
}
process.emitWarning = quiet;
if (JSON_OUT) console.log(JSON.stringify(report, null, 1));
else for (const friends of SIZES) { console.log(`— ${friends} amici`); for (const path of PATHS) { const r = report[friends][path]; console.log(`  ${path.padEnd(28)} HTTP ${r.status} · query ${String(r.queries).padStart(4)} · p50 ${String(r.p50).padStart(7)} ms · p95 ${String(r.p95).padStart(7)} ms`); } }
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
console.log(`Misura API Multiplayer: ${SIZES.length} fixture × ${PATHS.length} percorsi × ${REPS} ripetizioni; limiti di query rispettati.`);
