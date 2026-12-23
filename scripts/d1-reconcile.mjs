// Compares the migrations of the project with what a D1 database really contains, and (only with --apply) adds what is missing and brings wrangler's register up to date. See docs/d1-migrazioni.md.
//   node scripts/d1-reconcile.mjs --file copia.sql                          a copy exported with `wrangler d1 export` (nothing is written)
//   node scripts/d1-reconcile.mjs --remote -c wrangler.test.local.jsonc     the TEST database, read only
//   node scripts/d1-reconcile.mjs --remote -c wrangler.test.local.jsonc --apply     writes: missing tables, columns and indexes, then the register, each name only after its effects have been read back
// The production database is refused with --apply unless the exact name is typed: --confirm politicando-accounts.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { compare, expectedEffects, planOf, readSchema, registerSql, schemaFromMaster } from './lib/d1-schema.mjs';

const args = process.argv.slice(2);
const value = flag => { const at = args.indexOf(flag); return at < 0 ? null : args[at + 1]; };
const apply = args.includes('--apply');
const print = report => { for (const item of report) console.log(`${item.registered ? '●' : '○'} ${item.name.padEnd(32)} ${item.state}${item.missing.length ? ` · mancano ${item.missing.length} di ${item.total}` : ''}${item.different.length ? ` · ${item.different.slice(0, 3).join('; ')}` : ''}`); console.log('● nel registro di wrangler   ○ non registrata'); };

if (value('--file')) {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(value('--file'), 'utf8'));
  const registered = db.prepare("SELECT 1 AS yes FROM sqlite_master WHERE name = 'd1_migrations'").get() ? db.prepare('SELECT name FROM d1_migrations').all().map(row => row.name) : [];
  const report = compare(readSchema(db), undefined, registered, sql => db.prepare(sql).get().n); print(report);
  const plan = planOf(report);
  console.log(plan.blocked.length ? 'FERMO: ci sono differenze da guardare a mano.' : `Da eseguire: ${plan.statements.length} istruzioni; da registrare: ${plan.register.length}.`);
  process.exit(plan.blocked.length ? 1 : 0);
}
if (!args.includes('--remote')) { console.error('Indica --file <copia.sql> oppure --remote -c <configurazione>.'); process.exit(2); }
const config = value('-c') ?? value('--config');
if (!config) { console.error('Con --remote serve la configurazione: -c wrangler.test.local.jsonc'); process.exit(2); }
const text = readFileSync(config, 'utf8');
const database = /"database_name":\s*"([^"]+)"/.exec(text)?.[1];
if (!database) { console.error('Nessun database D1 nella configurazione.'); process.exit(2); }
if (apply && database !== 'politicando-accounts-test' && value('--confirm') !== database) { console.error(`«${database}» non è il database di TEST: --apply rifiutato.`); process.exit(2); }
const wrangler = extra => JSON.parse(execFileSync('npx', ['--yes', 'wrangler@4', 'd1', 'execute', database, '--remote', '-c', config, '--json', ...extra], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }).replace(/^[^[{]*/, ''));
const read = () => {
  const master = wrangler(['--command', "SELECT type, name, sql FROM sqlite_master WHERE type IN ('table', 'index', 'trigger')"])[0].results;
  const registered = master.some(row => row.name === 'd1_migrations') ? wrangler(['--command', 'SELECT name FROM d1_migrations'])[0].results.map(row => row.name) : [];
  const schema = schemaFromMaster(master), questions = expectedEffects().flatMap(item => item.effects).filter(effect => effect.kind === 'rows' && schema.tables.has(/FROM (\w+)/i.exec(effect.verify)?.[1])).map(effect => effect.verify);
  const answers = new Map(questions.length ? wrangler(['--command', questions.join('; ')]).map((answer, index) => [questions[index], Number(answer.results[0].n)]) : []);
  return compare(schema, undefined, registered, sql => answers.get(sql) ?? null);
};
const run = statements => {
  const dir = mkdtempSync(join(tmpdir(), 'd1-')); const file = join(dir, 'plan.sql');
  try { writeFileSync(file, `${statements.join(';\n')};\n`); wrangler(['--yes', '--file', file]); } finally { rmSync(dir, { recursive: true }); }
};
console.log(`Database: ${database}`);
let report = read(); print(report);
let plan = planOf(report);
if (plan.blocked.length) { console.log('FERMO: ci sono differenze da guardare a mano. Nulla è stato scritto.'); process.exit(1); }
console.log(`Da eseguire: ${plan.statements.length} istruzioni; da registrare: ${plan.register.length}.`);
if (!apply) process.exit(0);
if (plan.statements.length) { run(plan.statements); report = read(); }
const verified = report.filter(item => item.state === 'applicata' && !item.registered).map(item => item.name);
if (report.some(item => item.state !== 'applicata')) { print(report); console.log('FERMO: dopo le istruzioni manca ancora qualcosa. Il registro non è stato toccato.'); process.exit(1); }
if (verified.length) { run(registerSql(verified)); report = read(); }
print(report);
const done = report.every(item => item.state === 'applicata' && item.registered);
console.log(done ? 'Fatto: schema e registro coincidono con le migrazioni.' : 'NON completo.');
process.exit(done ? 0 : 1);
