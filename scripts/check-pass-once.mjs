// ONE SAVE COUNTS ONCE for the Politicando Pass (worker-pass.js, passAfterSave): the same revision sent 2, 5, 10 times together, a retry after a lost answer, two devices, revisions out of order, a mission reached exactly at its threshold,
// claims made together, a failure in the middle of the write. XP, missions, prizes and the ladder of what was counted must be the same as with one quiet request; what is really new must always count.
//   node scripts/check-pass-once.mjs            PASS_MODULE=/path/worker-pass.js runs it on another version (the one before the fix fails here)
import assert from 'node:assert/strict';
import { createStandIns } from './lib/local-worker.mjs';
import { REWARDS_SCHEMA, LEDGER_COLUMNS, afterCareerSaved } from '../worker-rewards.js';
import { CHESTS_SCHEMA } from '../worker-chests.js';
import { BILLING_SCHEMA } from '../worker-billing.js';
import { METRICS } from '../src/data/achievements.js';
import * as D from '../src/data/pass-season.js';
const P = await import(process.env.PASS_MODULE ?? '../worker-pass.js');
let checks = 0; const eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; }, ok = (v, label) => { assert.ok(v, label); checks++; };
const env = { PASS_ENABLED: '1' }, NOW = Date.parse(D.SEASON.startsAt) + 20 * 86_400_000 + 12 * 3_600_000, S = D.SEASON.id;
const fresh = () => {
  const { sqlite, d1: db } = createStandIns({ publicNames: false });
  for (const sql of [...BILLING_SCHEMA, ...REWARDS_SCHEMA, ...CHESTS_SCHEMA, ...P.PASS_SCHEMA, 'CREATE TABLE IF NOT EXISTS reward_time (user_id TEXT NOT NULL, scope TEXT NOT NULL, spans TEXT NOT NULL DEFAULT \'[]\', total_ms INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, scope))', 'CREATE TABLE IF NOT EXISTS save_state (user_id TEXT, slot TEXT)', 'CREATE TABLE IF NOT EXISTS mp_ratings (user_id TEXT, completed INTEGER, won INTEGER)']) sqlite.exec(sql);
  for (const [table, columns] of Object.entries(LEDGER_COLUMNS)) for (const [name, ddl] of columns) try { sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${ddl}`); } catch { /* already there */ }
  return { sqlite, db };
};
const zero = Object.fromEntries(METRICS.map(key => [key, 0]));
// what worker-rewards.js hands to the Pass: what was known, what this save adds, the name of the save
const step = (from, gains, rev, slot = 'c-uno') => ({ facts: { careerId: 'c1', office: 'Sindaco' }, lineageKey: 'vita1', known: { ...zero, ...from }, deltas: { ...zero, ...gains }, saveRef: `${slot}:${rev}` });
const picture = sqlite => ({
  xp: sqlite.prepare('SELECT event_id AS id, xp FROM pass_xp_events ORDER BY event_id').all().map(r => `${r.id}=${r.xp}`),
  missions: sqlite.prepare("SELECT mission_key AS k, progress AS p, xp, completed_at IS NOT NULL AS d FROM pass_missions WHERE substr(mission_key, 1, 1) <> '_' ORDER BY mission_key").all().map(r => `${r.k}|${r.p}|${r.xp}|${r.d}`)
});
const send = (db, out, times = 1) => Promise.all(Array.from({ length: times }, () => P.passAfterSave(env, db, 'u1', out, NOW)));
const GAIN = { weeks: 2, decisions: 1, assemblyVotes: 1, works: 1, winsLocal: 1, proposals: 1 };
const once = fresh(); await send(once.db, step({}, GAIN, 1)); const single = picture(once.sqlite);
ok(single.missions.length > 3 && single.xp.length > 0, 'La prova ha davvero missioni e XP da contare.');
// ---- the same revision, together
for (const times of [2, 5, 10]) { const w = fresh(); await send(w.db, step({}, GAIN, 1), times); eq(picture(w.sqlite), single, `La stessa revisione inviata ${times} volte insieme conta una volta.`); }
// ---- a retry after a lost answer, a new login (nothing of the session is part of the key), a reload
{ const w = fresh(); await send(w.db, step({}, GAIN, 1)); await send(w.db, step({}, GAIN, 1)); await send(w.db, step({}, GAIN, 1), 3); eq(picture(w.sqlite), single, 'Risposta persa e nuovo tentativo: niente di più.'); }
// ---- two devices with copies of the same life of the career, in two slots
{ const w = fresh(); await Promise.all([send(w.db, step({}, GAIN, 1, 'c-uno')), send(w.db, step({}, GAIN, 1, 'c-due'))]); eq(picture(w.sqlite), single, 'Due dispositivi con lo stesso progresso: conta una volta.'); }
// ---- two decisions really different count both; in order, together or out of order
{
  const first = step({}, { weeks: 1, decisions: 1 }, 1), second = step({ weeks: 1, decisions: 1 }, { weeks: 1, decisions: 1 }, 2), a = fresh(), b = fresh(), c = fresh(), whole = fresh();
  await send(a.db, first); await send(a.db, second); await Promise.all([send(b.db, first), send(b.db, second), send(b.db, second), send(b.db, first)]);
  await send(whole.db, step({}, { weeks: 2, decisions: 2 }, 9)); const total = w => w.sqlite.prepare("SELECT mission_key AS k, progress AS p FROM pass_missions WHERE mission_key LIKE '%o-%' OR substr(mission_key, 1, 1) <> '_' ORDER BY mission_key").all().map(r => ({ ...r }));
  const near = (x, y, label) => { eq(x.map(r => r.k), y.map(r => r.k), label); ok(x.every((r, i) => Math.abs(r.p - y[i].p) <= 6), label); };   // (thousandths: two halves may differ from a whole by a rounding)
  near(total(a), total(whole), 'Due decisioni distinte, in ordine: contano entrambe.'); near(total(b), total(a), 'Le stesse due insieme e ripetute: contano una volta ciascuna.');
  await send(c.db, second); const after = picture(c.sqlite); await send(c.db, first); eq(picture(c.sqlite), after, 'La revisione vecchia arrivata dopo non aggiunge.');
}
// ---- exactly at the threshold, by ten together: completed once, paid once, the goal of the weekly challenges moved once
{
  const weekly = D.weeklyMissions(S, D.seasonNow(NOW, {}).week), target = weekly.find(m => !m.roles && m.metric === 'weeks') ?? weekly.find(m => D.conditionFor(m, 'sindaco').metric === 'decisions'), cond = D.conditionFor(target, 'sindaco'), w = fresh();
  await send(w.db, step({}, { [cond.metric]: cond.need - 1 }, 1)); const row = () => ({ ...w.sqlite.prepare('SELECT progress, xp, completed_at IS NOT NULL AS done FROM pass_missions WHERE mission_key = ?').get(target.key) });
  eq(row().done, 0, 'Uno sotto la soglia: ancora aperta.'); await send(w.db, step({ [cond.metric]: cond.need - 1 }, { [cond.metric]: 1 }, 2), 10); eq([row().done, row().progress], [1, 1000], 'Alla soglia: completata.');
  const m = w.sqlite.prepare("SELECT COUNT(*) AS n FROM pass_xp_events WHERE event_id LIKE '%' || ?").get(`:${target.id}`).n; ok(m <= 1 + 1, 'Un premio per la sua settimana (e al più uno per quella da recuperare).');
}
// ---- the caps of the day and of the week hold with many requests together
{ const w = fresh(); await Promise.all(Array.from({ length: 6 }, (_, k) => send(w.db, step({}, { weeks: 3 * (k + 1), decisions: 3 * (k + 1), assemblyVotes: 3 * (k + 1) }, k + 1)))); const paid = w.sqlite.prepare("SELECT source, COUNT(*) AS n, COUNT(DISTINCT substr(event_id, 1, length(event_id) - instr(event_id, ':'))) AS c FROM pass_xp_events WHERE source = 'giornaliera'").get(); ok(paid.n <= D.XP.dailyMax, 'Le tre missioni del giorno danno il premio una volta sola, anche insieme.');
  const life = w.sqlite.prepare('SELECT metrics FROM pass_save_events ORDER BY step DESC LIMIT 1').get(); eq(JSON.parse(life.metrics).weeks, 18, 'La scala arriva fino al salvataggio più avanti.'); }
// ---- a failure in the middle: nothing half written, the next save catches up
{
  const w = fresh(), broken = { ...w.db, batch: async list => { w.sqlite.exec('CREATE TRIGGER guasto BEFORE INSERT ON pass_missions WHEN NEW.mission_key NOT LIKE \'\\_%\' ESCAPE \'\\\' BEGIN SELECT RAISE(ABORT, \'guasto\'); END'); try { return await w.db.batch(list); } finally { w.sqlite.exec('DROP TRIGGER guasto'); } } };
  await assert.rejects(() => P.passAfterSave(env, broken, 'u1', step({}, GAIN, 1), NOW)); eq([picture(w.sqlite), w.sqlite.prepare('SELECT COUNT(*) AS n FROM pass_save_events').get().n], [{ xp: [], missions: [] }, 0], 'Un guasto a metà: non resta niente di scritto.');
  await send(w.db, step({}, GAIN, 1)); eq(picture(w.sqlite), single, 'Il tentativo dopo il guasto conta tutto, una volta.');
  const lost = step(GAIN, { weeks: 1 }, 2), next = step({ ...GAIN, weeks: 3 }, { weeks: 1 }, 3); void lost; await send(w.db, next); eq(JSON.parse(w.sqlite.prepare('SELECT metrics FROM pass_save_events ORDER BY step DESC LIMIT 1').get().metrics).weeks, 4, 'Un salvataggio mai contato è recuperato da quello dopo.');
}
// ---- the minutes played move the missions once, whoever asks
{ const w = fresh(), day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(NOW), cfg = D.configOf(null), season = P.currentSeason(env, NOW); w.sqlite.prepare('INSERT INTO reward_time (user_id, scope, total_ms) VALUES (?, ?, ?)').run('u1', `d:${day}`, 9 * 60_000);
  await P.syncPlay(w.db, 'u1', season, cfg, null, NOW); const one = picture(w.sqlite), z = fresh(); z.sqlite.prepare('INSERT INTO reward_time (user_id, scope, total_ms) VALUES (?, ?, ?)').run('u1', `d:${day}`, 9 * 60_000); await Promise.all(Array.from({ length: 8 }, () => P.syncPlay(z.db, 'u1', season, cfg, null, NOW))); eq(picture(z.sqlite), one, 'I minuti giocati contano una volta, anche con otto richieste insieme.');
  await Promise.all([P.syncPlay(z.db, 'u1', season, cfg, null, NOW), send(z.db, step({}, GAIN, 1), 3)]); ok(picture(z.sqlite).missions.length >= single.missions.length, 'Minuti e salvataggi insieme: nessuno cancella l’altro.'); }
// ---- claims: a level, a cycle of the bonus, everything: once, whoever asks
{
  const w = fresh(), give = xp => w.sqlite.prepare("INSERT INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, at) VALUES ('u1', ?, ?, 'prova', ?, '2027-01-01', '2027-01-20T00:00:00.000Z')").run(S, `x${Math.random()}`, xp), vouchers = source => ({ ...w.sqlite.prepare('SELECT COUNT(*) AS n, COUNT(DISTINCT cycle_index) AS c FROM credit_ledger WHERE source = ?').get(source) });
  give(D.xpAt(30) + 2 * D.XP.bonusEvery); const claim = body => P.claimPass(env, w.db, 'u1', body, NOW);
  const level = await Promise.all(Array.from({ length: 10 }, () => claim({ track: 'free', level: 2 }))); eq(level.filter(([, r]) => r.claimed.length).length, 1, 'Doppio clic e due dispositivi: un solo riscatto.'); eq(vouchers('pass').n, 1, 'Un solo premio nel deposito.');
  await Promise.all([claim({ all: true }), claim({ all: true }), claim({ track: 'free', level: 30 })]); await Promise.all([claim({ track: 'bonus', level: 1 }), claim({ track: 'bonus', level: 1 }), claim({ all: true })]); eq(vouchers('bonus'), { n: 2, c: 2 }, 'Due cicli del bonus: due premi, uno per ciclo.');
  eq((await claim({ track: 'bonus', level: 2 }))[1].repeated, true, 'Lo stesso ciclo non si riscatta due volte.'); give(D.XP.bonusEvery); await claim({ track: 'bonus', level: 3 }); eq(vouchers('bonus'), { n: 3, c: 3 }, 'Un ciclo nuovo dà di nuovo lo stesso premio.');
}
// ---- through afterCareerSaved, as the Worker calls it: the same save read by two requests at once
{
  const w = fresh(), state = (weeks, decisions) => ({ career: { id: 'c1', createdAt: '2027-01-01', playerId: 'p1', electionHistory: [] }, clock: { currentDate: '2027-01-08' }, game: { week: { index: weeks }, record: { decisions: { made: decisions } } } });
  const save = async (s, rev, times = 1) => Promise.all(Array.from({ length: times }, async () => { const out = await afterCareerSaved(w.db, 'u1', s, 'c-c1'); if (out) await P.passAfterSave(env, w.db, 'u1', { ...out, saveRef: `c-c1:${rev}` }, NOW); return out; }));
  const [probe] = await save(state(1, 0), 1); ok(probe, 'La carriera di prova si legge.'); await save(state(3, 2), 2, 5); const top = picture(w.sqlite), z = JSON.parse(w.sqlite.prepare('SELECT metrics FROM pass_save_events ORDER BY step DESC LIMIT 1').get().metrics); eq(z.weeks, 3, 'La scala segue il salvataggio.'); await save(state(3, 2), 2, 3); await save(state(1, 0), 3); eq(picture(w.sqlite), top, 'Ripetere o tornare indietro non aggiunge.');
}
console.log(`Un salvataggio conta una volta sola per il Pass: ${checks} controlli superati.`);
