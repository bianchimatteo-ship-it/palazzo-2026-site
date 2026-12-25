// One coherent path between the three places that describe the database of the accounts: the files of migrations/ (and wrangler's register `d1_migrations`), the tables the Worker creates by itself (ensureSchema and the
// *_SCHEMA lists) and the columns it adds (migrateRewards, register `schema_migrations`).
// A migration counts as applied ONLY when everything it describes is really in the database: each table with each of its columns (type, NOT NULL, default, primary key) and each index with its text. Then, and only then,
// its name is written in `d1_migrations`. What is missing is added statement by statement, so an ALTER TABLE ... ADD COLUMN never runs on a column that is already there.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
export const REGISTER_SQL = 'CREATE TABLE IF NOT EXISTS d1_migrations(\n\t\tid         INTEGER PRIMARY KEY AUTOINCREMENT,\n\t\tname       TEXT UNIQUE,\n\t\tapplied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL\n)';
export const migrationFiles = (dir = join(root, 'migrations')) => readdirSync(dir).filter(name => /^\d{4}_.+\.sql$/.test(name)).sort();
export const statementsOf = sql => sql.split('\n').map(line => line.replace(/^\s*--.*$/, '')).join('\n').split(';').reduce((out, part) => { const open = out.at(-1); if (open && /^\s*CREATE TRIGGER/i.test(open) && !/\bEND\s*$/i.test(open)) out[out.length - 1] = `${open};${part}`; else out.push(part); return out; }, []).map(part => part.trim()).filter(Boolean);   // (a trigger holds statements of its own, up to END)
// A statement that changes or adds rows (UPDATE, INSERT) leaves nothing in the schema: the file says how to see that it was done, with a line «-- @verify SELECT COUNT(*) AS n …» before it, whose answer must be 0.
export const readMigrations = (dir = join(root, 'migrations')) => migrationFiles(dir).map(name => { const text = readFileSync(join(dir, name), 'utf8'); return { name, statements: statementsOf(text), verify: [...text.matchAll(/^-- @verify (.+)$/gm)].map(match => match[1].trim()) }; });

const squash = sql => String(sql ?? '').replace(/["`\[\]]/g, '').replace(/IF NOT EXISTS/gi, '').replace(/\s+/g, ' ').replace(/\s*([(),])\s*/g, '$1').trim().toLowerCase();
const columnFacts = row => `${String(row.type).toUpperCase()}|${row.notnull}|${row.dflt_value ?? ''}|${row.pk}`;
export function readSchema(db) {
  const tables = new Map(), indexes = new Map(), triggers = new Map();
  for (const row of db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'").all()) {
    if (row.type === 'table') tables.set(row.name, new Map(db.prepare(`PRAGMA table_info("${row.name}")`).all().map(column => [column.name, columnFacts(column)])));
    else if (row.type === 'index' && row.sql) indexes.set(row.name, squash(row.sql));
    else if (row.type === 'trigger') triggers.set(row.name, squash(row.sql));
  }
  return { tables, indexes, triggers };
}
// The schema of a remote database, rebuilt in memory from the text of its own tables (one read-only query, no rows).
export function schemaFromMaster(rows) {
  const db = new DatabaseSync(':memory:');
  for (const row of [...rows.filter(item => item.type === 'table'), ...rows.filter(item => item.type === 'index'), ...rows.filter(item => item.type === 'trigger')]) if (row.sql && !/^(sqlite_|_cf_)/.test(row.name)) db.exec(row.sql);
  const schema = readSchema(db); db.close(); return schema;
}

const KINDS = [
  [/^CREATE TABLE (?:IF NOT EXISTS )?["`]?(\w+)["`]?/i, 'table'],
  [/^CREATE (?:UNIQUE )?INDEX (?:IF NOT EXISTS )?["`]?(\w+)["`]?/i, 'index'],
  [/^CREATE TRIGGER (?:IF NOT EXISTS )?["`]?(\w+)["`]?/i, 'trigger'],
  [/^ALTER TABLE ["`]?(\w+)["`]? ADD (?:COLUMN )?["`]?(\w+)["`]?/i, 'column']
];
export function effectOf(sql) {
  for (const [pattern, kind] of KINDS) { const match = pattern.exec(sql); if (match) return { kind, name: match[1], column: match[2] ?? null, sql }; }
  return { kind: 'unknown', name: null, sql };
}
// What each migration should have left behind, read by running the files one after the other on an empty database. A statement this tool cannot verify (anything but the three above) is reported, never assumed done.
export function expectedEffects(migrations = readMigrations()) {
  const db = new DatabaseSync(':memory:');
  const out = [];
  for (const migration of migrations) {
    const effects = [], questions = [...(migration.verify ?? [])];
    for (const sql of migration.statements) {
      db.exec(sql);
      const effect = effectOf(sql), now = readSchema(db);
      if (effect.kind === 'table') effect.columns = now.tables.get(effect.name);
      if (effect.kind === 'column') effect.facts = now.tables.get(effect.name).get(effect.column);
      if (effect.kind === 'index') effect.text = now.indexes.get(effect.name);
      if (effect.kind === 'trigger') effect.text = now.triggers.get(effect.name);
      if (/^(UPDATE|INSERT) /i.test(sql) && questions.length) { effect.kind = 'rows'; effect.verify = questions.shift(); }
      effects.push(effect);
    }
    out.push({ name: migration.name, effects });
  }
  db.close();
  return out;
}
// A question can be asked only when EVERY table it names is there (a question on a table the same migration has still to create is an error of the database, not an answer).
export const askable = (schema, sql) => [...String(sql).matchAll(/\b(?:FROM|JOIN)\s+(\w+)/gi)].every(match => schema.tables.has(match[1]));
// state: 'applicata' (everything there), 'parziale', 'assente', 'diversa' (something is there but not as described: a person has to look), 'non verificabile'.
// `ask(sql)` answers a @verify question with a number (only for the migrations whose tables are all there).
export function compare(schema, expected = expectedEffects(), registered = [], ask = () => null) {
  const tableOf = sql => /(?:^\s*INSERT (?:OR \w+ )?INTO |UPDATE (?:OR \w+ )?|FROM )(\w+)/i.exec(sql)?.[1];
  return expected.map(({ name, effects }) => {
    const missing = [], different = [];
    for (const effect of effects) {
      if (effect.kind === 'table') {
        const have = schema.tables.get(effect.name);
        if (!have) { missing.push(effect); continue; }
        for (const [column, facts] of effect.columns) if (!have.has(column)) different.push(`${effect.name}.${column} manca`); else if (have.get(column) !== facts) different.push(`${effect.name}.${column}: ${have.get(column)} invece di ${facts}`);
      } else if (effect.kind === 'column') {
        const have = schema.tables.get(effect.name)?.get(effect.column);
        if (have === undefined) missing.push(effect); else if (have !== effect.facts) different.push(`${effect.name}.${effect.column}: ${have} invece di ${effect.facts}`);
      } else if (effect.kind === 'index') {
        const have = schema.indexes.get(effect.name);
        if (have === undefined) missing.push(effect); else if (have !== effect.text) different.push(`indice ${effect.name} con un testo diverso`);
      } else if (effect.kind === 'trigger') {
        const have = schema.triggers.get(effect.name);
        if (have === undefined) missing.push(effect); else if (have !== effect.text) different.push(`trigger ${effect.name} con un testo diverso`);
      } else if (effect.kind === 'rows') { if (!schema.tables.has(tableOf(effect.sql)) || ask(effect.verify) !== 0) missing.push(effect);
      } else different.push(`istruzione non verificabile: ${effect.sql.slice(0, 60)}`);
    }
    const state = different.length ? 'diversa' : !missing.length ? 'applicata' : missing.length === effects.length ? 'assente' : 'parziale';
    return { name, state, total: effects.length, missing, different, registered: registered.includes(name) };
  });
}
// The statements that bring the database to the files: only what is missing; then the names of the migrations whose effects are all there (or are about to be). Stops when something is different.
export function planOf(report) {
  const blocked = report.filter(item => item.state === 'diversa');
  if (blocked.length) return { blocked, statements: [], register: [] };
  return { blocked, statements: report.flatMap(item => item.missing.map(effect => effect.sql)), register: report.filter(item => !item.registered).map(item => item.name) };
}
export const registerSql = names => [REGISTER_SQL, ...names.map(name => `INSERT INTO d1_migrations (name) SELECT '${name}' WHERE NOT EXISTS (SELECT 1 FROM d1_migrations WHERE name = '${name}')`)];
