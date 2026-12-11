// Development tool (never part of the game, never run by the app): the LOCAL pipeline of the French, Spanish and Russian phrase books, with no API and no SDK.
// The translations are written by hand (or in a Claude Code session) into batch files kept on disk; this script only cuts the batches, validates the answers and keeps the good ones.
//   node scripts/i18n-batches.mjs status
//   node scripts/i18n-batches.mjs export fr|es|ru [--size 150] [--count 1]   → scripts/i18n-work/<lang>/batch-NNNN.json  ([{ it, en }], the missing phrases, never twice)
//   node scripts/i18n-batches.mjs import fr|es|ru                              ← scripts/i18n-work/<lang>/batch-NNNN.out.json  ({ "<italiano>": "<traduzione>" }) and fixes.out.json (rejected pairs redone)
// import validates every pair with the rules of scripts/i18n-translate.mjs (same `#` and `{}`, glossary, Cyrillic for Russian, no Italian left), appends the accepted ones to
// src/data/i18n/<lang>-ui-book.js and writes the rejected ones, with the reason, to scripts/i18n-work/<lang>/rejected.json (kept, to be redone). A batch fully imported is moved to done/.
// The pipeline resumes where it stopped: the book and the open batches say what is done. A language is enabled ONLY when scripts/check-i18n-coverage.mjs reports it complete.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, renameSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GLOSSARY, GLOSSARY_LANGS } from '../src/data/i18n/glossary.js';

const LANGS = { fr: 'French (France)', es: 'Spanish (Spain)', ru: 'Russian' };
const dir = new URL('../src/data/i18n/', import.meta.url);
const work = lang => fileURLToPath(new URL(`./i18n-work/${lang}/`, import.meta.url));
const bookFile = lang => fileURLToPath(new URL(`${lang}-ui-book.js`, dir));

export async function canonicalPhrases() {
  const pairs = new Map();
  for (const file of readdirSync(dir).filter(name => /^en-.*\.js$/.test(name)).sort()) {
    const { PHRASES } = await import(pathToFileURL(fileURLToPath(new URL(file, dir))).href);
    for (const [it, en] of PHRASES ?? []) if (typeof it === 'string' && it.trim() && !pairs.has(it)) pairs.set(it, en);
  }
  return [...pairs].map(([it, en]) => ({ it, en }));
}
// the same rules as scripts/i18n-translate.mjs validatePair (kept identical; that script cannot be imported without starting its SDK run)
const count = (text, re) => (String(text).match(re) ?? []).length;
// a few very common Italian words that must not survive in a translation (whole words, not inside other words)
const ITALIAN = /(^|[^\p{L}])(il|della|delle|degli|nella|nelle|perché|anche|sono|questo|questa|quando|però|già|più|così)([^\p{L}]|$)/iu;
export function validatePair(it, out, target) {
  if (typeof out !== 'string' || !out.trim()) return 'vuota';
  if (count(it, /#/g) !== count(out, /#/g)) return 'segnaposto # diversi';
  if (count(it, /\{\}/g) !== count(out, /\{\}/g)) return 'segnaposto {} diversi';
  if (target === 'ru' && /[a-zà-ÿ]{4,}/i.test(out.replace(/\{\}|#/g, '')) && !/[а-яё]/i.test(out)) return 'non in cirillico';
  const c = GLOSSARY_LANGS.indexOf(target);
  for (const row of GLOSSARY) {
    const term = row[0];
    if (new RegExp(`(^|[^\\p{L}])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'u').test(it) && out.length > 12
      && !out.toLowerCase().includes(row[c].toLowerCase().slice(0, Math.max(4, row[c].length - 2)))) return `glossario: «${term}» → «${row[c]}»`;
  }
  if (out !== it && out.split(/\s+/).length > 3 && ITALIAN.test(out) && target !== 'ru') {
    // Spanish and French share some short words with Italian only by accident: flag only the clearly Italian ones
    const hits = (out.match(new RegExp(ITALIAN.source, 'giu')) ?? []).length;
    if (hits >= 2) return 'italiano rimasto';
  }
  return null;
}
function readBook(lang) {
  const file = bookFile(lang);
  if (!existsSync(file)) return [];
  const text = readFileSync(file, 'utf8'); const start = text.indexOf('[\n');
  return start < 0 ? [] : JSON.parse(text.slice(start, text.lastIndexOf(']') + 1));
}
function writeBook(lang, pairs) {
  writeFileSync(bookFile(lang), `// ${LANGS[lang]} phrase book of POLITICANDO, written at build time (scripts/i18n-batches.mjs, local batches) and validated (placeholders, glossary, script). Pairs [italiano, ${lang}].\n// It is NOT active until scripts/check-i18n-coverage.mjs passes and the language is added to AVAILABLE_LANGUAGES.\nexport const PHRASES = ${JSON.stringify(pairs, null, 0).replace(/\],\[/g, '],\n[').replace(/^\[\[/, '[\n[')};\n`);
}
const batches = lang => existsSync(work(lang)) ? readdirSync(work(lang)).filter(name => /^batch-\d+\.json$/.test(name)).sort() : [];

const [cmd, lang] = process.argv.slice(2);
const opt = (name, fallback) => { const i = process.argv.indexOf(name); return i >= 0 ? Number(process.argv[i + 1]) : fallback; };
const canon = await canonicalPhrases();
if (cmd === 'status') {
  for (const code of Object.keys(LANGS)) {
    const done = new Set(readBook(code).map(([it]) => it));
    const covered = canon.filter(item => done.has(item.it)).length;
    console.log(`${code}: ${covered}/${canon.length} (${(covered / canon.length * 100).toFixed(1)}%) · lotti aperti ${batches(code).length}`);
  }
  process.exit(0);
}
if (!LANGS[lang] || !['export', 'import'].includes(cmd)) { console.error('Uso: node scripts/i18n-batches.mjs status | export fr|es|ru [--size 150] [--count 1] | import fr|es|ru'); process.exit(2); }
mkdirSync(work(lang), { recursive: true }); mkdirSync(`${work(lang)}done/`, { recursive: true });
if (cmd === 'export') {
  const done = new Set(readBook(lang).map(([it]) => it));
  const open = new Set(batches(lang).flatMap(name => JSON.parse(readFileSync(`${work(lang)}${name}`, 'utf8')).map(item => item.it)));
  const todo = canon.filter(item => !done.has(item.it) && !open.has(item.it));
  const size = opt('--size', 150), howMany = opt('--count', 1);
  const all = [...batches(lang), ...readdirSync(`${work(lang)}done/`).filter(name => /^batch-\d+\.json$/.test(name))];
  let next = Math.max(0, ...all.map(name => Number(name.match(/\d+/)[0]))) + 1;
  for (let i = 0; i < howMany && todo.length; i++) {
    const slice = todo.splice(0, size);
    const name = `batch-${String(next++).padStart(4, '0')}.json`;
    writeFileSync(`${work(lang)}${name}`, JSON.stringify(slice, null, 1));
    console.log(`${lang}: ${name} · ${slice.length} frasi`);
  }
  console.log(`${lang}: restano da esportare ${todo.length}`);
}
if (cmd === 'import') {
  const book = new Map(readBook(lang));
  const rejectedFile = `${work(lang)}rejected.json`;
  const rejected = existsSync(rejectedFile) ? JSON.parse(readFileSync(rejectedFile, 'utf8')) : {};
  let accepted = 0, refused = 0;
  for (const name of batches(lang)) {
    const outName = name.replace('.json', '.out.json');
    if (!existsSync(`${work(lang)}${outName}`)) continue;
    const items = JSON.parse(readFileSync(`${work(lang)}${name}`, 'utf8'));
    const answers = JSON.parse(readFileSync(`${work(lang)}${outName}`, 'utf8'));
    let missing = 0;
    for (const { it } of items) {
      if (!(it in answers)) { missing++; continue; }
      const reason = validatePair(it, answers[it], lang);
      if (reason) { rejected[it] = { out: answers[it], reason, batch: name }; refused++; continue; }
      book.set(it, answers[it]); delete rejected[it]; accepted++;
    }
    if (!missing) { renameSync(`${work(lang)}${name}`, `${work(lang)}done/${name}`); renameSync(`${work(lang)}${outName}`, `${work(lang)}done/${outName}`); }
    console.log(`${lang}: ${name} importato${missing ? ` (mancano ${missing} risposte: il lotto resta aperto)` : ''}`);
  }
  // the rejected pairs redone: scripts/i18n-work/<lang>/fixes.out.json ({ "<italiano>": "<nuova traduzione>" }), validated the same way, then emptied
  const fixFile = `${work(lang)}fixes.out.json`;
  if (existsSync(fixFile)) {
    const fixes = JSON.parse(readFileSync(fixFile, 'utf8')); const left = {};
    for (const [it, out] of Object.entries(fixes)) { const reason = validatePair(it, out, lang); if (reason) { rejected[it] = { ...(rejected[it] ?? {}), out, reason }; left[it] = out; refused++; } else { book.set(it, out); delete rejected[it]; accepted++; } }
    writeFileSync(fixFile, JSON.stringify(left, null, 1));
  }
  writeBook(lang, [...book]);
  writeFileSync(rejectedFile, JSON.stringify(rejected, null, 1));
  console.log(`${lang}: accettate ${accepted}, rifiutate ${refused} (in ${rejectedFile}), nel libro ${book.size}/${canon.length}`);
}
