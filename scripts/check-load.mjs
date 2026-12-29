// What the first screen costs, measured: the modules the game imports at start (count, raw and compressed bytes, depth of the import chain), kept inside a budget, and announced up front
// in index.html (<link rel="modulepreload">, written by `npm run version:build`) so that the browser fetches them in parallel instead of one import level at a time (the chain is 16 levels deep).
//   - the preload list is exactly the static graph of src/main.js, with the build stamp of main.js; the budget (module count, raw bytes, compressed bytes, depth) leaves room for growth but not
//     for a silent doubling; heavy data is not part of the code (the real collections are fetched on demand by real-data.js, never imported);
//   - in Chrome with a 4x slower CPU, the game as served and the same page without the announcements: the menu appears within a generous bound, no request fails, nothing more than the graph is
//     downloaded, and the requests of all the modules leave together (at least twice as fast as in the import-by-import chain); the numbers are printed. Skipped without Chrome (the static part always runs).
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromeAvailable, withBrowser } from './lib/browser.mjs';
import { moduleGraph } from './lib/module-graph.mjs';

// modules 150 → 160 (16/11/2026): the budget was already exceeded (153) by the AdMob / review / diagnostics modules added for the Android release; they are small, load with the first screen
// and are announced by modulepreload with the rest. Bytes, compressed bytes compressed bytes 1.20 → 1.25 MB (the same additions, +~15 KB); raw bytes and depth keep their limits.
// raw bytes 4.90 → 5.00 MB (16/11/2026): the alliance rules module (ten-theme programme, compromises, registrations: ~15 KB), the vote absences and the new texts of the page of the alliances (+~30 KB in all); the budget was
// reached, not designed away: the page loads the same graph, compressed size and depth are unchanged in their limits.
// modules 160 → 170, raw 5.00 → 5.15 MB, compressed 1.25 → 1.30 MB (17/11/2026): the QA completion work added the resignations module, the guide manual (functions and scenarios), the alliance/territory
// helpers and their texts (+4 modules, +~100 KB raw, +~13 KB compressed); announced by modulepreload with the rest, depth (14) and the 4x-CPU timings are unchanged.
// raw 5.15 → 5.30 MB (17/11/2026; modules 167 of 170 and compressed 1.29 of 1.30 MB are inside the old limits): the improvement work added the referendum engine (abrogative and constitutional, ~32 KB), the statutes register and the weekly steps of
// referendums, the activities with allies and the initiative bills in the store (+~35 KB), the alliance-activities and birth-date modules and the English texts of all of it (+~85 KB of dictionary); the pages
// (referendums, results by territory) are lazy chunks and are not counted. Announced by modulepreload with the rest; depth and the 4x-CPU timings are unchanged.
// raw 5.80 → 5.95 MB (22/12/2026; modules 184 of 185, compressed 1.46 of 1.50 MB and depth are inside the old limits): the register of the mandates and the continuity of the acts of a body, the QA accounts, the notices and the
// phrase engine of five languages (+~90 KB raw). The scenes, sheets, previews, the books of the languages and the pages stay lazy chunks and are not counted.
// raw 5.95 → 6.00 MB (25/12/2026; modules 184 of 185, compressed 1.48 of 1.50 MB and depth are inside the old limits): the scenes of society with their decisions, the movements of the radical change, the start that is the same for
// everybody in a match and the register of the pictures (+~60 KB raw). Shop, wheel, chests, social networks and lobby stay lazy chunks and are not counted.
// raw 6.00 → 6.05 MB (28/12/2026; modules and compressed bytes are inside the old limits): the two special modes reached from a classic career, and the Pass and the modes in the billing catalogue. The engine of
// the monarchist project is loaded with the other career engines, not at start; the old limit had less than 1 KB left.
const BUDGET = { modules: 185, raw: 6_050_000, compressed: 1_500_000, depth: 18 };
const graph = await moduleGraph();
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const stamp = html.match(/main\.js\?v=([^"']+)/)?.[1];
assert.ok(stamp, 'index.html ha il timbro della versione.');

assert.ok(graph.list.length <= BUDGET.modules, `Moduli all’avvio: ${graph.list.length} (massimo ${BUDGET.modules}).`);
assert.ok(graph.total <= BUDGET.raw, `Codice all’avvio: ${graph.total} byte (massimo ${BUDGET.raw}).`);
assert.ok(graph.compressed <= BUDGET.compressed, `Codice compresso (brotli) all’avvio: ${graph.compressed} byte (massimo ${BUDGET.compressed}).`);
assert.ok(graph.depth <= BUDGET.depth, `Catena di import: ${graph.depth} livelli (massimo ${BUDGET.depth}).`);
assert.ok(graph.list.every(item => !/\.json['"`]/.test(item.code.replace(/\/\/.*$/gm, '')) || !/import\s[^;]*from\s*['"][^'"]+\.json/.test(item.code)), 'Nessun modulo importa un JSON: i dati reali si scaricano su richiesta.');

// the announced modules are the static graph, nothing more, nothing less, at the build stamp
const preloaded = [...html.matchAll(/<link rel="modulepreload" href="\.\/([^"?]+)\?v=([^"]+)"/g)].map(item => ({ path: item[1], stamp: item[2] }));
assert.ok(preloaded.every(item => item.stamp === stamp), 'Ogni modulo annunciato porta il timbro della versione.');
const expected = graph.list.filter(item => item.path !== 'src/main.js').map(item => item.path).sort();
assert.deepEqual(preloaded.map(item => item.path).sort(), expected, 'I moduli annunciati sono esattamente quelli del grafo statico (lancia npm run version:build se cambia).');
assert.equal(new Set(preloaded.map(item => item.path)).size, preloaded.length, 'Nessun doppione.');
assert.ok(html.indexOf('modulepreload:start') < html.indexOf('<script type="module"'), 'Gli annunci vengono prima dello script.');

let summary = '';
if (!chromeAvailable) console.log('Parte nel browser saltata: Chrome non trovato (imposta CHROME_PATH per eseguirla).');
else {
  // The game served as it is (`/index.html`) and the same page without the announcements (`/nopreload.html`, made on the fly): everything else is identical.
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
  const root = fileURLToPath(new URL('..', import.meta.url));
  const server = createServer(async (request, response) => {
    try {
      const asked = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      const path = asked === '/' ? '/index.html' : asked;
      const body = path === '/nopreload.html' ? html.replace(/ *<link rel="modulepreload"[^>]*>\n/g, '') : await readFile(join(root, path));
      response.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); response.end(body);
    } catch { response.writeHead(404); response.end('Not found'); }
  });
  await new Promise(resolve => server.listen(8796, '127.0.0.1', resolve));
  try {
    const measure = page => withBrowser(async browser => {
      const { evaluate, send, waitFor, goto, errors, pause } = browser;
      await send('Network.enable');
      await send('Network.setCacheDisabled', { cacheDisabled: true });
      await send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await evaluate('localStorage.clear(), sessionStorage.clear(), true');
      // a clean browser has no IndexedDB copy of the saves either
      await evaluate(`new Promise(resolve => { const done = () => resolve(true); const request = indexedDB.deleteDatabase('politicando-vault'); request.onsuccess = request.onerror = request.onblocked = done; })`);
      const start = Date.now();
      await goto(page);
      await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu], .main-menu, .language-gate"))'), 60000);
      const menuMs = Date.now() - start;
      await pause(500);
      const stats = await evaluate(`(() => {
        const entries = performance.getEntriesByType('resource');
        const modules = entries.filter(item => /^\\/src\\/.*\\.js$/.test(new URL(item.name).pathname));
        const failed = entries.filter(item => item.responseStatus >= 400 && !new URL(item.name).pathname.startsWith('/api/')).map(item => item.name + ' ' + item.responseStatus);
        return { modules: modules.length, paths: [...new Set(modules.map(item => new URL(item.name).pathname.slice(1)))], failed, requests: entries.length, transfer: entries.reduce((sum, item) => sum + (item.encodedBodySize || 0), 0),
          starts: modules.map(item => [new URL(item.name).pathname.slice(1), item.startTime]), lastEnd: Math.round(Math.max(...modules.map(item => item.responseEnd))) };
      })()`);
      await send('Emulation.setCPUThrottlingRate', { rate: 1 });
      assert.deepEqual(errors, [], 'Nessun errore in pagina.');
      // (the account service probe answers 404 on the plain static server of the tests: the game then plays offline, as designed)
      assert.deepEqual(stats.failed, [], 'Nessuna richiesta fallita.');
      // the gap is that of the modules the page announces (the static graph without main.js, which the script tag asks for on both pages): the engines asked on purpose after the menu leave later by design, on both pages
      const starts = stats.starts.filter(([path]) => path !== 'src/main.js' && graph.list.some(item => item.path === path)).map(([, at]) => at);
      return { page, menuMs, ...stats, spread: Math.round(Math.max(...starts) - Math.min(...starts)) };
    }, { serverPort: 8796, language: 'it' });
    // The timings depend on how busy the machine is (other processes, a test suite running beside): every page is measured three times and the best run of each is compared, so that a busy moment of the CPU does not decide the result.
    const best = async page => { let top = null; for (let run = 0; run < 3; run++) { const r = await measure(page); if (!top || r.spread < top.spread) top = r; } return top; };
    const withPreload = await best('index.html');
    const without = await best('nopreload.html');
    // what is downloaded on purpose after the menu (core/late-engines.js, asked by main.js) and the guard of the start: named one by one, so that anything else in excess is still a failure
    const inGraph = new Set(graph.list.map(item => item.path)), late = new Set(['src/boot-guard.js', 'src/ui/ambience.js', 'src/ui/strips.js']); // ambience and its engraving: the drawing behind the opening screen, asked after the first paint
    for (const entry of [...(await readFile(join(root, 'src/core/late-engines.js'), 'utf8')).matchAll(/import\('\.\/([\w-]+\.js)/g)].map(item => `src/core/${item[1]}`)) for (const item of (await moduleGraph(entry)).list) if (!inGraph.has(item.path)) late.add(item.path);
    for (const result of [withPreload, without]) {
      const extra = result.paths.filter(path => !inGraph.has(path) && !late.has(path)), missing = [...inGraph].filter(path => !result.paths.includes(path));
      assert.deepEqual(extra, [], `${result.page}: niente scaricato oltre al grafo e ai motori rimandati.`);
      assert.ok(missing.length <= 2, `${result.page}: moduli del grafo non scaricati: ${missing.join(', ')}.`);
    }
    assert.ok(withPreload.menuMs < 30000, `Il menu compare in ${withPreload.menuMs} ms (limite 30 s con la CPU 4 volte più lenta).`);
    // the point of the announcements: the requests of all the modules leave together instead of one import level after the other (the gap is what a network round trip multiplies by the levels)
    assert.ok(withPreload.spread * 2 <= without.spread, `Con modulepreload le richieste dei moduli partono entro ${withPreload.spread} ms, senza entro ${without.spread} ms: almeno la metà in meno.`);
    summary = ` In Chrome (CPU 4 volte più lenta): menu in ${withPreload.menuMs} ms con modulepreload e ${without.menuMs} ms senza; le richieste dei ${graph.list.length - 1} moduli annunciati partono tutte entro ${withPreload.spread} ms con l’annuncio, entro ${without.spread} ms senza (un livello di import dopo l’altro: a ogni livello si aggiunge un giro di rete); ${withPreload.requests} richieste, ${(withPreload.transfer / 1024).toFixed(0)} KiB non compressi dal server di prova, nessuna fallita.`;
  } finally { await new Promise(resolve => { server.closeAllConnections?.(); server.close(resolve); }); }
}
console.log(`Caricamento verificato: ${graph.list.length} moduli all’avvio, ${(graph.total / 1024 / 1024).toFixed(2)} MiB di codice (${(graph.compressed / 1024).toFixed(0)} KiB compressi), catena di import di ${graph.depth + 1} livelli annunciata in blocco con modulepreload (${preloaded.length} link, timbro ${stamp}), dentro il budget (${BUDGET.modules} moduli, ${(BUDGET.raw / 1024 / 1024).toFixed(1)} MiB, ${(BUDGET.compressed / 1024).toFixed(0)} KiB compressi, ${BUDGET.depth + 1} livelli).${summary}`);
process.exit(0);
