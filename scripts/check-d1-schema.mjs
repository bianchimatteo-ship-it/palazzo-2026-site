// The three descriptions of the database say the same thing, and the tool that puts them together is safe to run twice (scripts/lib/d1-schema.mjs, scripts/d1-reconcile.mjs). Local SQLite only.
import { RECOVERY_SCHEMA } from '../worker-constants.js';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { ARCHIVE_GUARDS } from '../worker-mp-archive.js';
import { askable, compare, expectedEffects, planOf, readMigrations, readSchema, registerSql } from './lib/d1-schema.mjs';
import { startLocalWorker } from './lib/local-worker.mjs';
import { MULTIPLAYER_SCHEMA } from '../worker-multiplayer.js';
import { SOCIAL_SCHEMA } from '../worker-mp-social.js';
import { TRACK_SCHEMA } from '../worker-mp-tracks.js';
import { SEARCH_SCHEMA } from '../worker-mp-search.js';
import { CHAT_SCHEMA } from '../worker-mp-chat.js';
import { CAREER_SCHEMA } from '../worker-mp-career.js';
import { CLUB_SCHEMA } from '../worker-mp-clubs.js';
import { PUSH_SCHEMA, PUSH_QUIET_SCHEMA } from '../worker-push.js';

let checks = 0; const ok = (condition, text) => { assert.ok(condition, text); checks++; };
const migrations = readMigrations(), expected = expectedEffects(migrations);
ok(migrations.length >= 24 && migrations.every((item, index) => item.name.startsWith(String(index + 1).padStart(4, '0'))), 'le migrazioni sono in fila, senza buchi');
ok(expected.every(item => item.effects.every(effect => effect.kind !== 'unknown')), 'ogni istruzione delle migrazioni si può verificare sul database');
const registeredIn = db => db.prepare("SELECT 1 AS yes FROM sqlite_master WHERE name = 'd1_migrations'").get() ? db.prepare('SELECT name FROM d1_migrations').all().map(row => row.name) : [];
const look = db => compare(readSchema(db), expected, registeredIn(db), sql => db.prepare(sql).get().n);
// what `d1-reconcile --apply` does, on a local database
const reconcile = db => {
  const first = planOf(look(db)); if (first.blocked.length) return { ...first, wrote: 0 };
  for (const sql of first.statements) db.exec(sql);
  const after = look(db); assert.ok(after.every(item => item.state === 'applicata'));
  const names = after.filter(item => !item.registered).map(item => item.name);
  if (names.length) for (const sql of registerSql(names)) db.exec(sql);
  return { ...first, wrote: first.statements.length + names.length };
};
const dump = db => JSON.stringify(db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name").all());

// 1. a database made only by the Worker (what TEST is from 0011 on): nothing is missing, the register alone is behind
const local = await startLocalWorker({ port: 8799 });
await local.worker.fetch(new Request(`${local.origin}/api/account/status`), local.env);
const made = local.sqlite;
await made.exec([...MULTIPLAYER_SCHEMA, ...SOCIAL_SCHEMA, ...TRACK_SCHEMA, ...SEARCH_SCHEMA, ...CHAT_SCHEMA, ...CAREER_SCHEMA, ...CLUB_SCHEMA, ...PUSH_SCHEMA, ...PUSH_QUIET_SCHEMA, ...ARCHIVE_GUARDS, ...RECOVERY_SCHEMA].join(';\n'));
const report = look(made);
assert.deepEqual(report.filter(item => item.state !== 'applicata').map(item => [item.name, item.state, item.missing.map(effect => effect.column ?? effect.name), item.different]), [], 'il Worker crea le stesse tabelle, colonne e indici dei file'); checks++;
ok(report.every(item => !item.registered), 'un database nato dal Worker non ha nulla nel registro di wrangler');
made.exec("INSERT INTO pass_claims (user_id, season_id, track, level, claimed_at) VALUES ('u1', 's1', 'free', 3, '2026-12-23')");
const one = reconcile(made); ok(one.statements.length === 0 && one.wrote === migrations.length, 'prima esecuzione: nessuna istruzione, solo il registro');
const before = dump(made), two = reconcile(made); ok(two.wrote === 0 && dump(made) === before, 'seconda esecuzione: nessuna modifica');
ok(made.prepare('SELECT level AS n FROM pass_claims').get().n === 3 && made.prepare('SELECT COUNT(*) AS n FROM d1_migrations').get().n === migrations.length, 'le righe restano, ogni migrazione è registrata una volta');

// 2. an empty database, and the files run one after the other as wrangler does: the Worker then finds everything in place
const empty = new DatabaseSync(':memory:'); reconcile(empty); ok(look(empty).every(item => item.state === 'applicata' && item.registered), 'da zero si arriva allo stesso schema');
{ const before = new DatabaseSync(':memory:'); for (const item of migrations.filter(m => m.name < '0033')) for (const sql of item.statements) before.exec(sql); const schema = readSchema(before), asks = expected.flatMap(item => item.effects).filter(effect => effect.kind === 'rows');
  const open = asks.filter(effect => askable(schema, effect.verify)); for (const effect of open) before.prepare(effect.verify).get(); ok(open.length < asks.length && open.length > 0, 'prima della 0033: si fanno solo le domande sulle tabelle che esistono, e nessuna dà errore'); }
const files = new DatabaseSync(':memory:'); for (const item of migrations) for (const sql of item.statements) files.exec(sql);
ok(look(files).every(item => item.state === 'applicata'), 'i file da soli danno lo stesso schema');
assert.throws(() => { for (const sql of migrations.find(item => item.name.startsWith('0020')).statements) files.exec(sql); }, /duplicate column/, 'la 0020 ripetuta a mano si ferma: per questo si passa dallo strumento'); checks++;

// 3. a database left halfway by an interrupted 0020: only the missing columns are added, the values already there stay
const half = new DatabaseSync(':memory:');
for (const item of migrations.filter(entry => entry.name < '0020')) for (const sql of item.statements) half.exec(sql);
for (const sql of migrations.find(item => item.name.startsWith('0020')).statements.slice(0, 4)) half.exec(sql);
const state = look(half).find(item => item.name.startsWith('0020')); ok(state.state === 'parziale' && !planOf(look(half)).statements.some(sql => /ADD COLUMN source TEXT/.test(sql)), 'una 0020 a metà si riconosce e non si ripete');
reconcile(half); ok(look(half).every(item => item.state === 'applicata' && item.registered), 'e si completa');

// 3 bis. the rehearsal before Season 1 (0024, then 0028 and 0030 with the dates of the owner): the rows change name once, nothing is deleted, what comes after the start is not touched
const season = new DatabaseSync(':memory:'); for (const item of migrations.filter(entry => entry.name < '0024')) for (const sql of item.statements) season.exec(sql);
const xp = (id, source, at) => season.exec(`INSERT INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, at) VALUES ('u1', 's1-istituzioni', '${id}', '${source}', 5, 'x', '${at}')`);
xp('play:1', 'gioco', '2026-12-23T10:00:00.000Z'); xp('play:2', 'gioco', '2026-12-28T22:59:00.000Z'); xp('qa', 'qa', '2026-12-23T10:00:00.000Z');
season.exec("INSERT INTO mp_ratings (user_id, season, updated_at) VALUES ('u1', 'S1', '2026-12-19T00:00:00.000Z'), ('u1', 'world', '2026-12-19T00:00:00.000Z'), ('u2', 'S1', '2026-12-28T22:59:00.000Z')");
ok(look(season).find(item => item.name.startsWith('0024')).state === 'parziale', 'righe da rinominare: la 0024 non risulta applicata');
reconcile(season); reconcile(season);
assert.deepEqual(season.prepare('SELECT event_id AS id, season_id AS s FROM pass_xp_events ORDER BY event_id').all().map(row => `${row.id} ${row.s}`), ['play:1 s1-istituzioni:prova', 'play:2 s1-istituzioni', 'qa s1-istituzioni']); checks++;
assert.deepEqual(season.prepare('SELECT user_id AS u, season AS s FROM mp_ratings ORDER BY u, s').all().map(row => `${row.u} ${row.s}`), ['u1 S0', 'u1 world', 'u2 S1']); checks++;
ok(look(season).every(item => item.state === 'applicata' && item.registered), 'e poi sì');

// 4. a marker is never written without evidence, and a database that differs stops everything
const missing = new DatabaseSync(':memory:'); reconcile(missing); missing.exec('DROP TABLE mp_chat'); missing.exec("DELETE FROM d1_migrations WHERE name LIKE '0023%'");
ok(look(missing).find(item => item.name.startsWith('0023')).state === 'parziale', 'una tabella che manca non passa per applicata');
const odd = new DatabaseSync(':memory:'); odd.exec('CREATE TABLE users (id INTEGER PRIMARY KEY)');
const blocked = reconcile(odd); ok(blocked.blocked.length > 0 && blocked.wrote === 0 && registeredIn(odd).length === 0, 'una tabella diversa dal previsto ferma tutto e non scrive nulla');
await local.close?.();
console.log(`Schema D1: ${checks} controlli — ${migrations.length} migrazioni, tabelle create dal servizio e registro di wrangler raccontano lo stesso database; ripeterlo non cambia nulla.`);
process.exit(0);
