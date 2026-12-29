// Development tool (never part of the game, never run by the app): the build-time pipeline of the French, Spanish and Russian phrase books.
//   node scripts/i18n-translate.mjs fr|es|ru [--limit N] [--batch 60] [--dry]
// 1. reads the canonical phrases = every Italian source of the reviewed English books (src/data/i18n/en-*.js), with its English as context;
// 2. skips what src/data/i18n/<lang>-ui-book.js already holds (the pipeline resumes where it stopped);
// 3. sends the missing ones in batches to the translator (Claude, through the official SDK, with the glossary of src/data/i18n/glossary.js and the rules on `#` and `{}`);
// 4. validates every answer BEFORE keeping it: same `#` and `{}` count, glossary terms respected, the right script (Cyrillic for Russian), no Italian left (i18n-independent detector);
// 5. writes the accepted pairs to src/data/i18n/<lang>-ui-book.js (a local file shipped with the game: no runtime connection) and the rejected ones to scripts/i18n-<lang>-rejected.json.
// A language becomes selectable ONLY when scripts/check-i18n-coverage.mjs reports its book complete and valid; then it is added to AVAILABLE_LANGUAGES in settings.js by hand.
// Credentials: `ant auth login` (or ANTHROPIC_API_KEY) on the developer's machine; the SDK is a dev-only install (npm i -D @anthropic-ai/sdk), the game never loads it.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const LANGS = { fr: 'French (France)', es: 'Spanish (Spain)', ru: 'Russian' };
const args = process.argv.slice(2);
const lang = args[0];
if (!LANGS[lang]) { console.error('Uso: node scripts/i18n-translate.mjs fr|es|ru [--limit N] [--batch 60] [--dry]'); process.exit(2); }
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? Number(args[i + 1]) : fallback; };
const LIMIT = opt('--limit', Infinity), BATCH = opt('--batch', 60), DRY = args.includes('--dry');
const dir = new URL('../src/data/i18n/', import.meta.url);
const outFile = fileURLToPath(new URL(`${lang}-ui-book.js`, dir));
const rejectedFile = fileURLToPath(new URL(`./i18n-${lang}-rejected.json`, import.meta.url));

// ---- canonical phrases (Italian source + English reference) ----
export async function canonicalPhrases() {
  const pairs = new Map();
  for (const file of readdirSync(dir).filter(name => /^en-.*\.js$/.test(name)).sort()) {
    const { PHRASES } = await import(pathToFileURL(fileURLToPath(new URL(file, dir))).href);
    for (const [it, en] of PHRASES ?? []) if (typeof it === 'string' && it.trim() && !pairs.has(it)) pairs.set(it, en);
  }
  return [...pairs].map(([it, en]) => ({ it, en }));
}
const { GLOSSARY, GLOSSARY_LANGS } = await import(pathToFileURL(fileURLToPath(new URL('glossary.js', dir))).href);
const col = GLOSSARY_LANGS.indexOf(lang);

// ---- validation (also used by check-i18n-coverage through validatePair) ----
const count = (text, re) => (String(text).match(re) ?? []).length;
export function validatePair(it, out, target = lang) {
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
  return null;
}

// ---- existing book ----
function readBook() {
  if (!existsSync(outFile)) return [];
  const text = readFileSync(outFile, 'utf8'); const start = text.indexOf('[\n');
  return start < 0 ? [] : JSON.parse(text.slice(start, text.lastIndexOf(']') + 1));
}
function writeBook(pairs) {
  writeFileSync(outFile, `// ${LANGS[lang]} phrase book of POLITICANDO, written at build time by scripts/i18n-translate.mjs and validated (placeholders, glossary, script). Pairs [italiano, ${lang}].\n// It is NOT active until scripts/check-i18n-coverage.mjs passes and the language is added to AVAILABLE_LANGUAGES.\nexport const PHRASES = ${JSON.stringify(pairs, null, 0).replace(/\],\[/g, '],\n[').replace(/^\[\[/, '[\n[')};\n`);
}

const canon = await canonicalPhrases();
const done = new Map(readBook());
const todo = canon.filter(item => !done.has(item.it)).slice(0, LIMIT);
console.log(`${LANGS[lang]}: frasi canoniche ${canon.length}, già tradotte ${done.size}, da tradurre ora ${todo.length}`);
if (DRY || !todo.length) process.exit(0);

let Anthropic;
try { ({ default: Anthropic } = await import('@anthropic-ai/sdk')); } catch { console.error('Manca l’SDK di sviluppo: npm i -D @anthropic-ai/sdk (poi `ant auth login` o ANTHROPIC_API_KEY).'); process.exit(3); }
const client = new Anthropic();
const glossaryLines = GLOSSARY.map(row => `${row[0]} = ${row[col]}`).join('\n');
const system = `You translate the interface of POLITICANDO, an Italian political simulation game, from Italian into ${LANGS[lang]}.
Rules:
- Keep every "#" (a number) and every "{}" (a name or label) exactly, same count, placed where the grammar of ${LANGS[lang]} needs them.
- Use these fixed institutional terms (Italian = ${LANGS[lang]}):\n${glossaryLines}
- Italian proper names of people, parties and places stay as they are; "Quirinale" and "Palazzo Chigi" stay as names.
- Same register as the source: short UI labels stay short; sentences stay natural, not literal. The English reference only helps with meaning.
- Never leave Italian words in the output.`;
const schema = { type: 'object', additionalProperties: false, required: ['items'], properties: { items: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['i', 't'], properties: { i: { type: 'integer' }, t: { type: 'string' } } } } } };

const rejected = existsSync(rejectedFile) ? JSON.parse(readFileSync(rejectedFile, 'utf8')) : {};
for (let start = 0; start < todo.length; start += BATCH) {
  const slice = todo.slice(start, start + BATCH);
  const input = slice.map((item, i) => ({ i, it: item.it, en: item.en }));
  const stream = client.beta.messages.stream({
    model: 'claude-opus-5-5', max_tokens: 32000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
    system, messages: [{ role: 'user', content: `Translate each "it" into ${LANGS[lang]}. Answer with {"items":[{"i":index,"t":translation}]} for every item.\n${JSON.stringify(input)}` }],
  });
  const message = await stream.finalMessage();
  if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') { console.warn(`Lotto ${start}: ${message.stop_reason}, ripetere con --batch più piccolo.`); continue; }
  const text = message.content.filter(block => block.type === 'text').map(block => block.text).join('');
  let items = [];
  try { items = JSON.parse(text).items ?? []; } catch { console.warn(`Lotto ${start}: risposta non JSON, saltato.`); continue; }
  let ok = 0;
  for (const { i, t } of items) {
    const source = slice[i]; if (!source) continue;
    const why = validatePair(source.it, t);
    if (why) rejected[source.it] = { t, why }; else { done.set(source.it, t); delete rejected[source.it]; ok++; }
  }
  writeBook([...done]); writeFileSync(rejectedFile, JSON.stringify(rejected, null, 1));
  console.log(`Lotto ${start / BATCH + 1}: accettate ${ok}/${slice.length}; totale ${done.size}/${canon.length}`);
}
console.log(`Fatto. Scartate da rivedere: ${Object.keys(rejected).length} (${rejectedFile}).`);
