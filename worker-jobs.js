// THE HEARTBEAT OF THE PERIODIC JOBS (worker.js, scheduled). One row for each job: when it started, when it ended, how long it took, how much it looked at and how much it changed, how it went, the last time it went well and the last
// error. A job is «done» only when its work has really come to its end: a row that says «in-corso» and does not move any more is a job that was cut half way, and the admin area says so.
// An error is never swallowed: it is written here and in the log of the Worker, and it does not stop the jobs that come after it.
export const JOBS_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS job_runs (job TEXT PRIMARY KEY, cron TEXT, status TEXT NOT NULL, started_at TEXT NOT NULL, completed_at TEXT, ms INTEGER, seen INTEGER NOT NULL DEFAULT 0, moved INTEGER NOT NULL DEFAULT 0, error TEXT, error_at TEXT, last_ok_at TEXT, runs INTEGER NOT NULL DEFAULT 0, failures INTEGER NOT NULL DEFAULT 0)"
];
export const JOBS = Object.freeze({
  live: 'Partite in diretta', turni: 'Turni e fine delle partite', ricerche: 'Ricerche di avversari e inviti', club: 'Club e coppe', duelli: 'Duelli con i propri tempi', pass: 'Stagione del Pass', notifiche: 'Notifiche', pulizie: 'Pulizie del giorno'
});
const text = error => String(error?.message ?? error ?? 'errore').replace(/\s+/g, ' ').slice(0, 240);
// The seconds between two runs, from the timetable that started the job.
export const everyOf = cron => { const c = String(cron ?? ''); if (c.startsWith('* ')) return 60; const m = /^\*\/(\d+) /.exec(c); return m ? Number(m[1]) * 60 : 86400; };
// `work` answers { seen, moved, errors } (all optional). Its result comes back; if it throws, null.
export async function runJob(db, job, work, { cron = null, now = () => Date.now() } = {}) {
  const began = now(), at = new Date(began).toISOString();
  const write = statement => statement.run().catch(error => { console.error('job_runs', job, text(error)); return null; });   // (the table may not exist yet: the job runs all the same)
  await write(db.prepare("INSERT INTO job_runs (job, cron, status, started_at, runs) VALUES (?, ?, 'in-corso', ?, 1) ON CONFLICT(job) DO UPDATE SET cron = excluded.cron, status = 'in-corso', started_at = excluded.started_at, runs = runs + 1").bind(job, cron, at));
  let out = null, errors = [];
  try { out = await work(); errors = (out?.errors ?? []).map(text); } catch (error) { errors = [text(error)]; }
  const ended = now(), end = new Date(ended).toISOString(), bad = errors.length > 0;
  if (bad) console.error('job', job, errors.slice(0, 3).join(' | '));
  await write(db.prepare('UPDATE job_runs SET status = ?, completed_at = ?, ms = ?, seen = ?, moved = ?, error = CASE WHEN ? = 1 THEN ? ELSE error END, error_at = CASE WHEN ? = 1 THEN ? ELSE error_at END, last_ok_at = CASE WHEN ? = 1 THEN last_ok_at ELSE ? END, failures = failures + ? WHERE job = ? AND started_at = ?')
    .bind(bad ? 'errore' : 'completato', end, Math.max(0, ended - began), Number(out?.seen ?? 0), Number(out?.moved ?? 0), bad ? 1 : 0, bad ? `${errors.length > 1 ? `${errors.length} errori. ` : ''}${errors[0]}` : null, bad ? 1 : 0, end, bad ? 1 : 0, end, bad ? 1 : 0, job, at));
  return out;
}
// What the admin area reads. `state`: completato, errore, in-corso, interrotto (started long ago and never ended), in-ritardo (the next run should already have started), mai.
export async function jobsState(db, now = Date.now()) {
  const rows = new Map(((await db.prepare('SELECT * FROM job_runs').all().catch(() => ({ results: [] }))).results ?? []).map(row => [row.job, row]));
  return Object.entries(JOBS).map(([job, label]) => {
    const row = rows.get(job); if (!row) return { job, label, state: 'mai' };
    const every = everyOf(row.cron), age = (now - Date.parse(row.started_at)) / 1000;
    const state = row.status === 'in-corso' ? (age > 600 ? 'interrotto' : 'in-corso') : age > every * 2 + 120 ? 'in-ritardo' : row.status;
    return { job, label, state, started: row.started_at, completed: row.completed_at, ms: row.ms, seen: row.seen, moved: row.moved, error: row.error, errorAt: row.error_at, lastOk: row.last_ok_at, runs: row.runs, failures: row.failures, every };
  });
}
