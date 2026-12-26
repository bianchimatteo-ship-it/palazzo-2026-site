// The inventory of what the game can do, read from the code and never written by hand: pages and sections, modes, API routes of the Worker, controls (data-* names a press answers to), and for each one the checks that name it.
// node scripts/inventory.mjs [--check]      writes docs/qa/inventario-funzioni.md; --check fails when the page is old or a route has no check
import { readFile, readdir, writeFile } from 'node:fs/promises';
const ROOT = new URL('../', import.meta.url), OUT = new URL('docs/qa/inventario-funzioni.md', ROOT), read = path => readFile(new URL(path, ROOT), 'utf8');
const names = async (folder, test) => (await readdir(new URL(folder, ROOT), { recursive: true })).filter(name => test.test(name)).map(name => `${folder}${name}`).sort();
const load = async list => Object.fromEntries(await Promise.all(list.map(async path => [path, await read(path)])));
const workers = await load((await readdir(ROOT)).filter(name => /^worker.*\.js$/.test(name)).sort()), ui = await load(await names('src/ui/', /\.js$/)), checks = await load(await names('scripts/', /^(check|audit)-[^/]*\.mjs$/));
const uses = needles => Object.entries(checks).filter(([, text]) => needles.some(needle => text.includes(needle))).map(([path]) => path.replace(/^scripts\/|\.mjs$/g, ''));
const some = list => (list.length ? `${list.slice(0, 3).map(name => `\`${name}\``).join(', ')}${list.length > 3 ? ` e altre ${list.length - 3}` : ''}` : '—');
// the routes of the Worker: a page of the game may reach one with the name without /api/mp or /api/account; an attribute of a button is accepted for the ones the browser checks press
const PRESSED = { '/api/mp/lobby/join': ['mp-lobby-join', 'mpLobbyJoin'], '/api/mp/cards': ['mp-portrait', 'mp-face', 'mpCards'], '/api/account/wheel/can-buy': ['can-buy'] };
const routes = new Map(); for (const [file, text] of Object.entries(workers)) for (const [, path] of text.matchAll(/['"`](\/api\/[a-zA-Z0-9/_-]+)/g)) { const key = path.replace(/\/$/, ''); routes.set(key, (routes.get(key) ?? new Set()).add(file)); }
const rows = [...routes].sort(([a], [b]) => a.localeCompare(b)).map(([path, files]) => ({ path, files: [...files], tests: uses([path, path.replace('/api', ''), path.replace(/^\/api\/(mp|account)/, ''), ...(PRESSED[path] ?? [])].filter(item => item.length > 6)) }));
const parity = await read('scripts/check-every-control.mjs'), pages = [...(parity.match(/ALL = \[([\s\S]*?)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map(item => item[1]);
const controls = new Map(); for (const [file, text] of Object.entries(ui)) for (const [, name] of text.matchAll(/<(?:button|a|select|input|summary)[^>]*?\s(data-[a-z][a-z-]*)/g)) controls.set(name, (controls.get(name) ?? new Set()).add(file.replace('src/ui/', '')));
const named = [...controls].sort(([a], [b]) => a.localeCompare(b)).map(([name, files]) => ({ name, files: [...files], tests: uses([name, name.slice(5).replace(/-(.)/g, (_, c) => c.toUpperCase())]) }));
const text = `# Inventario delle funzioni

Generato dal codice con \`npm run inventory\`: non si modifica a mano. Una prova elencata qui **nomina** la funzione; l'esito sta nel rapporto della consegna.

## Pagine della carriera (${pages.length})

${pages.map(page => `\`${page}\``).join(' · ')}

Ogni pagina è aperta e osservata da \`check-page-flash\` (cache fredda e calda) e ogni suo comando è premuto da \`check-every-control\`.

## Percorsi del server (${rows.length})

| Percorso | File | Prove |
|---|---|---|
${rows.map(row => `| \`${row.path}\` | ${row.files.map(file => `\`${file}\``).join(', ')} | ${some(row.tests)} |`).join('\n')}

## Comandi delle pagine (${named.length} famiglie)

Una famiglia è un attributo a cui un pulsante, un menu o un campo risponde. Dove non c'è una prova dedicata, il comando è comunque premuto da \`check-every-control\` se appartiene a una pagina della carriera.

| Comando | File | Prove dedicate |
|---|---|---|
${named.map(row => `| \`${row.name}\` | ${row.files.slice(0, 2).map(file => `\`${file}\``).join(', ')}${row.files.length > 2 ? '…' : ''} | ${some(row.tests)} |`).join('\n')}
`;
const bare = rows.filter(row => !row.tests.length).map(row => row.path), alone = named.filter(row => !row.tests.length);
if (process.argv.includes('--check')) { if (await read('docs/qa/inventario-funzioni.md').catch(() => '') !== text) { console.error('Inventario non aggiornato: lancia npm run inventory.'); process.exit(1); } if (bare.length) { console.error(`Percorsi senza prova: ${bare.join(', ')}`); process.exit(1); } } else await writeFile(OUT, text);
console.log(`Inventario: ${pages.length} pagine, ${rows.length} percorsi del server (${bare.length} senza prova${bare.length ? `: ${bare}` : ''}), ${named.length} famiglie di comandi (${alone.length} senza prova dedicata).`);
if (process.argv.includes('--elenco')) console.log(alone.map(row => `${row.name} ${row.files[0]}`).join('\n'));
