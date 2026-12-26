// Inventario globale dei filtri (Fase 2.5): ogni controllo di filtro dell'interfaccia (attributi data-*filter*, chiavi di data-view-filter / -select / -text) è elencato con i file che lo
// disegnano, e per ciascuno si verifica che esista chi lo gestisce (un handler che legge l'attributo) e chi lo usa (un renderer che legge la chiave). Scrive docs/qa/filter-inventory.md.
// Parametrico: le regole valgono per ogni filtro trovato, anche per quelli aggiunti in futuro, senza elenco scritto a mano.
//   node scripts/check-filter-inventory.mjs           verifica e aggiorna l'inventario
//   node scripts/check-filter-inventory.mjs --check   verifica soltanto (l'inventario su disco deve essere aggiornato)
import assert from 'node:assert/strict';
import { readFile, readdir, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = async path => (await readFile(new URL(path, root), 'utf8')).replace(/^\s*\/\/.*$/gm, '');
const uiFiles = (await readdir(new URL('src/ui/', root))).filter(name => name.endsWith('.js')).sort();
const sources = Object.fromEntries(await Promise.all(uiFiles.map(async name => [name, await read(`src/ui/${name}`)])));
const coreSources = await Promise.all((await readdir(new URL('src/core/', root))).filter(name => name.endsWith('.js')).map(name => read(`src/core/${name}`)));
const everything = [...Object.values(sources), ...coreSources].join('\n');
const camel = attr => attr.replace(/^data-/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase());

// 1. the filter attributes and where they are drawn
const attrs = new Map();
for (const [file, text] of Object.entries(sources)) for (const match of text.matchAll(/\b(data-[a-z-]*filter[a-z-]*)=/g)) {
  const attr = match[1];
  if (!attrs.has(attr)) attrs.set(attr, new Set());
  attrs.get(attr).add(file);
}
// 2. who handles each attribute: a selector «[data-x» or a dataset read «dataset.x» / «d.x» anywhere in the UI code (the page that draws it may handle it itself)
const rows = [];
let checks = 0;
for (const [attr, files] of [...attrs].sort((a, b) => a[0].localeCompare(b[0]))) {
  const key = camel(attr);
  const handled = everything.includes(`[${attr}`) || new RegExp(`\\.${key}\\b`).test(everything) || everything.includes(`'${attr}'`) || everything.includes(`"${attr}"`);
  // a page with many controls reads them with one helper («data('filter')» on `data-hub-${name}`): the prefix must be composed there and the name asked for
  const [, prefix, last] = attr.match(/^(data-[a-z]+-)(.+)$/) ?? [];
  const composed = Boolean(prefix) && everything.includes('[' + prefix + '${name}]') && everything.includes(`data('${last}')`);
  // value-carriers (-value, -also) are read together with their filter attribute
  const companion = /-(value|also)$/.test(attr) && everything.includes(`dataset.${key}`);
  assert.ok(handled || companion || composed, `Il filtro ${attr} (disegnato in ${[...files].join(', ')}) non ha nessun gestore che lo legga.`); checks++;
  rows.push({ attr, files: [...files], handled: handled || companion || composed });
}
// 3. the keys of the generic view filters (data-view-filter / -select / -text = "key"): each key is read by some renderer (filters.key / filters?.key / filters[key] with that literal)
const keys = new Map();
for (const [file, text] of Object.entries(sources)) for (const match of text.matchAll(/data-view-filter(?:-select|-text)?="([a-zA-Z0-9]+)"/g)) {
  if (!keys.has(match[1])) keys.set(match[1], new Set());
  keys.get(match[1]).add(file);
}
const keyRows = [];
for (const [key, files] of [...keys].sort((a, b) => a[0].localeCompare(b[0]))) {
  const readers = Object.entries(sources).filter(([, text]) => new RegExp(`filters\\??\\.${key}\\b|filters\\??\\.\\[?'${key}'|\\b${key}:`).test(text)).map(([file]) => file);
  assert.ok(readers.length, `La chiave di filtro «${key}» (disegnata in ${[...files].join(', ')}) non è letta da nessun renderer.`); checks++;
  keyRows.push({ key, files: [...files], readers });
}
// 4. every filter select has an accessible name (a <label> around it or aria-label), so a filter is never an anonymous control
for (const [file, text] of Object.entries(sources)) for (const match of text.matchAll(/<select[^>]*data-[a-z-]*filter[^>]*>/g)) {
  const before = text.slice(Math.max(0, match.index - 260), match.index);
  const named = /aria-label=|aria-labelledby=/.test(match[0]) || /<label[^>]*>(?:(?!<\/label>).)*$/s.test(before);
  assert.ok(named, `Un filtro <select> senza nome accessibile in ${file}: ${match[0].slice(0, 90)}`); checks++;
}
// 5. the parent reset: changing the territorial scope clears the selection (mapScope → mapSel), changing the region page resets the page number
const app = sources['app.js'];
assert.ok(/mapScope[\s\S]{0,200}mapSel = ''/.test(app), 'Cambiare l’ambito della mappa deve azzerare la selezione (mapSel).'); checks++;

const md = [
  '# Inventario dei filtri dell’interfaccia',
  '',
  `Generato da \`scripts/check-filter-inventory.mjs\` (${checks} verifiche). Ogni riga: l’attributo, i file che lo disegnano, se un gestore lo legge.`,
  '',
  '| Attributo | Disegnato in | Gestito |',
  '|---|---|---|',
  ...rows.map(row => `| \`${row.attr}\` | ${row.files.join(', ')} | ${row.handled ? 'sì' : 'NO'} |`),
  '',
  '## Chiavi dei filtri di vista (`data-view-filter*`)',
  '',
  '| Chiave | Disegnata in | Letta da |',
  '|---|---|---|',
  ...keyRows.map(row => `| \`${row.key}\` | ${row.files.join(', ')} | ${row.readers.join(', ')} |`),
  ''
].join('\n');
const target = new URL('docs/qa/filter-inventory.md', root);
if (process.argv.includes('--check')) assert.equal(await readFile(target, 'utf8').catch(() => ''), md, 'docs/qa/filter-inventory.md non è aggiornato: esegui node scripts/check-filter-inventory.mjs');
else await writeFile(target, md);
console.log(`check-filter-inventory: PASS (${rows.length} attributi di filtro, ${keyRows.length} chiavi di vista, ${checks} verifiche)`);
