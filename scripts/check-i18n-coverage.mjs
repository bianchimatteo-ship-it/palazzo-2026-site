// How far each language is from covering the game. Italian is the source; English has a phrase book of pairs [Italian, English]; French, Spanish and Russian are NOT enabled until their books cover the same
// phrases (and the glossary of src/data/i18n/glossary.js is used). The check fails only for an ENABLED language with gaps: it never lets a language be switched on half done, and it prints the real coverage of the
// others instead of pretending.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { AVAILABLE_LANGUAGES } from '../src/core/settings.js';
import { GLOSSARY, GLOSSARY_LANGS } from '../src/data/i18n/glossary.js';

const dir = new URL('../src/data/i18n/', import.meta.url);
const books = async prefix => { const pairs = new Map(); for (const file of readdirSync(dir).filter(name => name.startsWith(`${prefix}-ui-`))) { const module = await import(new URL(file, dir)); for (const row of module.PHRASES ?? []) pairs.set(row[0], row[1]); } return pairs; };
const english = await books('en');
const report = [`it: sorgente (${english.size} frasi)`, `en: ${english.size}/${english.size} (100%)`];
let blocked = [];
for (const lang of ['fr', 'es', 'ru']) {
  const own = await books(lang);
  const covered = [...english.keys()].filter(key => own.has(key)).length;
  const percent = Math.round(covered / english.size * 1000) / 10;
  report.push(`${lang}: ${covered}/${english.size} (${percent}%)${AVAILABLE_LANGUAGES.includes(lang) ? ' — ABILITATA' : ' — non abilitata'}`);
  if (AVAILABLE_LANGUAGES.includes(lang)) assert.equal(covered, english.size, `${lang} è abilitata ma copre solo ${percent}% delle frasi: non si abilita una lingua a metà`);
  else if (covered < english.size) blocked.push(lang);
}
// the glossary: every row has the five languages, none empty, no duplicated Italian term
assert.ok(GLOSSARY.every(row => row.length === GLOSSARY_LANGS.length && row.every(cell => String(cell).trim())), 'Il glossario ha le cinque lingue per ogni termine');
assert.equal(new Set(GLOSSARY.map(row => row[0])).size, GLOSSARY.length, 'Nessun termine italiano ripetuto nel glossario');
console.log(`Copertura delle lingue — ${report.join(' · ')}. Glossario politico: ${GLOSSARY.length} termini in 5 lingue.${blocked.length ? ` Lingue ancora da completare (non abilitate): ${blocked.join(', ')}.` : ''}`);
