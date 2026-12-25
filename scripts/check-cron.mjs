// The timetables of the Worker (scheduled() in worker.js) on a local database: the frequent one ("*/15 * * * *", used on TEST) moves only the Multiplayer and the notifications on; the daily one also does the housekeeping.
import assert from 'node:assert/strict';
import { startLocalWorker } from './lib/local-worker.mjs';
const local = await startLocalWorker({ port: 8874 }); local.env.MULTIPLAYER_ENABLED = '1';
const run = async cron => { const jobs = []; await local.worker.scheduled({ cron }, local.env, { waitUntil: job => jobs.push(job) }); await Promise.all(jobs); };
try {
  await run('*/15 * * * *');   // (makes the tables)
  const old = 1, cols = local.sqlite.prepare('PRAGMA table_info(sessions)').all().map(c => c.name);
  local.sqlite.exec('PRAGMA foreign_keys = OFF');
  local.sqlite.prepare(`INSERT INTO sessions (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(...cols.map(c => /at$|expires/.test(c) ? old : 'vecchia'));
  const left = () => local.sqlite.prepare("SELECT COUNT(*) n FROM sessions WHERE token_hash = 'vecchia'").get().n;
  await run('*/15 * * * *'); assert.equal(left(), 1, 'Il giro frequente non fa le pulizie.');
  await run('37 3 * * *'); assert.equal(left(), 0, 'Il giro del giorno toglie le sessioni scadute.');
  assert.ok(local.sqlite.prepare("SELECT 1 FROM sqlite_master WHERE name = 'mp_queue' OR name LIKE 'mp_search%'").get(), 'Il Multiplayer è pronto senza richieste.');
  // every job of the timetable leaves its heartbeat, and one that fails does not stop the others
  const job = id => local.sqlite.prepare('SELECT * FROM job_runs WHERE job = ?').get(id), names = () => local.sqlite.prepare('SELECT job FROM job_runs ORDER BY job').all().map(r => r.job).join();
  assert.equal(names(), 'club,duelli,pass,pulizie,ricerche,turni', 'Ogni lavoro ha la sua riga.'); for (const id of names().split(',')) { const r = job(id); assert.ok(r.status === 'completato' && r.completed_at >= r.started_at && r.last_ok_at === r.completed_at, `${id}: ${JSON.stringify(r)}`); }
  await run('* * * * *'); assert.deepEqual([job('live').status, job('turni').runs], ['completato', 3], 'Il giro di ogni minuto muove solo le partite live.');
  const real = console.error; console.error = () => {}; const good = job('club').last_ok_at; local.sqlite.exec('ALTER TABLE mp_club_cup_ties RENAME TO mp_club_cup_ties_via'); await run('*/15 * * * *'); console.error = real;
  assert.ok(job('club').status === 'errore' && job('club').error && job('club').last_ok_at === good, `Un errore resta scritto: ${JSON.stringify(job('club'))}`); assert.deepEqual([job('duelli').status, job('ricerche').status], ['completato', 'completato'], 'Gli altri lavori arrivano in fondo.');
  console.log('Giri periodici del Worker: PASS');
} finally { await local.close?.(); } process.exit(0);
