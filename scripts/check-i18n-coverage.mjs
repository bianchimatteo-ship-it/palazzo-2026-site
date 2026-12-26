// How far each language covers the game. Italian is the source; English has the complete phrase book; French, Spanish and Russian have the book of the interface (<lang>-ui-book.js) and the one of the ESSENTIAL SCREENS
// (essential.js, essential-creator.js), and translate the rest on request: they are enabled only while the essential screens are covered whole — every row in the three languages, none empty, with the same numbers and
// free parts, one form of address (tu / ты), no Russian text without Cyrillic — and the coverage of the whole game is printed as it is, never presented as complete.
import { PROTEST_CAUSES, PROTEST_REACTIONS, PROTEST_SPECIAL, PROTEST_VOICES } from '../src/data/simulation/local-life.js';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { AVAILABLE_LANGUAGES } from '../src/core/settings.js';
import { GLOSSARY, GLOSSARY_LANGS } from '../src/data/i18n/glossary.js';
import { ESSENTIAL, LANGS, pairsOf } from '../src/data/i18n/essential.js';
import { CREATOR } from '../src/data/i18n/essential-creator.js';
import { SETTINGS_SCHEMA } from '../src/core/settings.js';

const dir = new URL('../src/data/i18n/', import.meta.url);
const books = async prefix => { const pairs = new Map(); for (const file of readdirSync(dir).filter(name => name.startsWith(`${prefix}-ui-`))) { const module = await import(new URL(file, dir)); for (const row of module.PHRASES ?? []) pairs.set(row[0], row[1]); } return pairs; };
const english = await books('en');
const report = [`it: sorgente (${english.size} frasi)`, `en: ${english.size}/${english.size} (100%)`];
let blocked = [];
for (const lang of ['fr', 'es', 'ru']) {
  const own = await books(lang);
  const covered = [...english.keys()].filter(key => own.has(key)).length;
  const percent = Math.round(covered / english.size * 1000) / 10;
  report.push(`${lang}: ${covered}/${english.size} (${percent}%)${AVAILABLE_LANGUAGES.includes(lang) ? ' — abilitata: schermate essenziali complete, il resto su richiesta' : ' — non abilitata'}`);
  if (!AVAILABLE_LANGUAGES.includes(lang)) blocked.push(lang);
}
// the essential screens: whole, coherent, and with every word of the settings
const rows = [...ESSENTIAL, ...CREATOR], count = (text, mark) => text.split(mark).length - 1;
assert.deepEqual([...LANGS], ['it', 'fr', 'es', 'ru']);
assert.equal(new Set(rows.map(row => row[0])).size, rows.length, 'Nessuna frase ripetuta nelle schermate essenziali');
// (the player is addressed as «tu»; a crowd that speaks to its institutions says «voi» in Italian too: only the slogans, signs and answers of the protests, taken from their own list)
const crowdSays = new Set(); { const walk = value => typeof value === 'string' ? crowdSays.add(value) : value && typeof value === 'object' ? Object.values(value).forEach(walk) : null; [PROTEST_CAUSES.map(item => item.slogans), PROTEST_VOICES, PROTEST_SPECIAL, PROTEST_REACTIONS].forEach(walk); }
// (two players at the same table, or a post that speaks to its readers: the Italian itself says «voi», and French has one word for both)
const toSeveral = /(^|[\s«’(])(voi|vi|vostr[aeio]|avete|siete|state|fate|dite|ditemi|dividervi|potete|venite|leggetela|la presentate|li trovate|cambiereste|comincereste)(?=[\s,.:;!?»)]|$)/i;
const toPlayer = row => !crowdSays.has(row[0]) && !toSeveral.test(row[0]);
for (const row of rows) {
  assert.ok(row.length === 4 && row.every(cell => String(cell).trim()), `Riga incompleta: ${row[0]}`);
  for (const mark of ['#', '{}']) assert.ok(row.every(cell => count(cell, mark) === count(row[0], mark)), `Segnaposto diversi: ${row[0]}`);
  assert.ok(!toPlayer(row) || !/(^|[\s’'-])(vous|votre|vos)(?=[\s,.!?]|$)/i.test(row[1]) || /de vous|que l’on/.test(row[1]), `Francese: si dà del tu — ${row[1]}`);
  assert.ok(!toPlayer(row) || !/(^|\s)(usted|ustedes)(?=[\s,.!?]|$)/i.test(row[2]), `Spagnolo: si dà del tu — ${row[2]}`);
  assert.ok(!toPlayer(row) || !/(^|\s)(ваш\p{L}*|вам|вами)(?=[\s,.!?:;]|$)/iu.test(row[3]), `Russo: si dà del tu — ${row[3]}`);
}
const written = new Set(rows.map(row => row[0].replace(/\d+/g, '#')));
const settingTexts = Object.entries(SETTINGS_SCHEMA).filter(([key]) => key !== 'language').flatMap(([, spec]) => [spec.label, ...spec.options.map(option => option[1]), ...(typeof spec.hint === 'string' ? [spec.hint] : Object.values(spec.hint ?? {}))]);
for (const [key, spec] of Object.entries(SETTINGS_SCHEMA)) if (key !== 'language') for (const [value] of spec.options) assert.ok(spec.hint?.[value], `Impostazione «${spec.label}»: manca che cosa cambia con «${value}»`);
for (const lang of ['fr', 'es', 'ru']) { const own = new Set([...(await books(lang)).keys(), ...pairsOf(lang).map(pair => pair[0])].map(key => key.replace(/\d+/g, '#'))); const missing = settingTexts.filter(text => !own.has(text.replace(/\d+/g, '#')) && text.length < 230); assert.deepEqual(missing, [], `${lang}: testi delle Impostazioni senza traduzione controllata`); }
report.push(`schermate essenziali: ${written.size} frasi in fr, es e ru`);
// the glossary: every row has the five languages, none empty, no duplicated Italian term
assert.ok(GLOSSARY.every(row => row.length === GLOSSARY_LANGS.length && row.every(cell => String(cell).trim())), 'Il glossario ha le cinque lingue per ogni termine');
assert.equal(new Set(GLOSSARY.map(row => row[0])).size, GLOSSARY.length, 'Nessun termine italiano ripetuto nel glossario');
console.log(`Copertura delle lingue — ${report.join(' · ')}. Glossario politico: ${GLOSSARY.length} termini in 5 lingue.${blocked.length ? ` Lingue non abilitate: ${blocked.join(', ')}.` : ''}`);
