// A played career for the browser checks, made in ANOTHER process (the long-run harness replaces fetch, storage and other globals of the process that uses it).
//   playedSave({ seed, level, weeks }) → { save (JSON text), careerId }
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
export function playedSave({ seed = 'prova', level = 'comunale', weeks = 6 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'politicando-save-')), file = join(dir, 'save.json');
  try { execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--make', seed, level, String(weeks), file], { stdio: ['ignore', 'ignore', 'inherit'] }); const save = readFileSync(file, 'utf8'); return { save, careerId: JSON.parse(save).career.id }; }
  finally { rmSync(dir, { recursive: true, force: true }); }
}
if (process.argv[2] === '--make') {
  const [, , , seed, level, weeks, file] = process.argv, { startCareer, playWeek } = await import('./long-run.mjs');
  const run = await startCareer({ seed, level, fast: true }); for (let n = 0; n < Number(weeks); n++) await playWeek({ ...run, approve: true });
  writeFileSync(file, run.store.exportSave()); process.exit(0);
}
