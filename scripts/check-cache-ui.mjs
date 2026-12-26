// The cache in a real Chrome, with the real service worker: from an OLD build to this one (its cache is emptied, no old file is ever shown), the network lost after a visit (the game opens whole, of one build only), pictures that never arrive (the drawing
// stands in their place, no broken picture, no error), a slow answer and many pages asked for one after the other (the last one asked for is the one that stays, once).
// node scripts/check-cache-ui.mjs [--old=folder of an older build]      without it the old build is an old cache written by hand, with a style and a page that must never be seen
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromeAvailable, createCareerInPage, openCareer, pause, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: NON ESEGUITO.'); process.exit(0); }
const HERE = fileURLToPath(new URL('..', import.meta.url)), OLD = process.argv.find(item => item.startsWith('--old='))?.slice(6), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
let root = OLD ?? HERE, down = false, checks = 0; const asked = []; const ok = (value, label) => { assert.ok(value, label); checks++; };
const server = createServer(async (request, response) => {
  if (down) { request.socket.destroy(); return; }
  const wanted = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)), path = wanted === '/' ? '/index.html' : wanted; asked.push(path);
  try { const body = await readFile(join(root, path)); response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': path.endsWith('.html') || path === '/sw.js' ? 'no-cache' : 'max-age=600' }); response.end(body); } catch { response.writeHead(404); response.end('no'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); const port = server.address().port;
try {
  await withBrowser(async b => {
    const { evaluate, send, goto, waitFor, errors } = b, stampOf = async folder => /main\.js\?v=([^"']+)/.exec(await readFile(join(folder, 'index.html'), 'utf8'))[1], now = await stampOf(HERE);
    const names = () => evaluate('caches.keys()'), stamps = () => evaluate("[...new Set([...document.querySelectorAll('script[src], link[rel=stylesheet]')].map(e => (e.src || e.href).split('v=')[1]).filter(Boolean))]");
    const warm = () => waitFor(() => evaluate("navigator.serviceWorker.getRegistration().then(r => Boolean(r?.active) && Boolean(navigator.serviceWorker.controller))"));
    await b.viewport(390, 844, true); await waitFor(() => evaluate("navigator.serviceWorker.ready.then(() => true)")); await goto(); await warm(); await pause(2500);
    if (!OLD) await evaluate(`(async () => { const c = await caches.open('politicando-offline-v4'); await c.put('/', new Response('<h1>VECCHIA PAGINA</h1>', { headers: { 'content-type': 'text/html' } })); await c.put('/src/styles.css?v=${now}', new Response('body{display:none!important}', { headers: { 'content-type': 'text/css' } })); const r = await navigator.serviceWorker.getRegistration(); await r.unregister(); return true; })()`);
    // from the old build to this one
    root = HERE; await goto(); await waitFor(() => evaluate("navigator.serviceWorker.ready.then(() => true)")); await pause(1500); await goto(); await pause(800);
    // (what is seen is new from the first opening; the new worker takes its place when the old one has finished what it was keeping)
    ok((await stamps()).every(stamp => stamp === now) && !/VECCHIA PAGINA/.test(await evaluate('document.body.innerText')), 'già alla prima apertura la pagina è quella nuova'); await waitFor(async () => !(await names()).includes('politicando-offline-v4'), 40_000).catch(() => {});
    const list = await names(); ok(list.filter(name => name.startsWith('politicando-offline')).length === 1 && !list.includes('politicando-offline-v4'), `resta una cache sola, quella nuova (${list})`);
    ok(!/VECCHIA PAGINA/.test(await evaluate('document.body.innerText')) && await evaluate("getComputedStyle(document.body).display !== 'none'"), 'nessun pezzo della versione vecchia'); const seen = await stamps(); ok(seen.length === 1 && seen[0] === now, `una versione sola nella pagina (${seen})`);
    // a career, the pages kept while one plays, then no network at all
    await createCareerInPage(b, { weeks: 1 }); await openCareer(b); for (const page of ['partito', 'sondaggi', 'panoramica']) { await evaluate(`location.hash = '#${page}'; true`); await pause(900); } await pause(6000);
    down = true; await goto(); await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu=continua]"))')); ok(true, 'senza rete il menu si apre'); await openCareer(b);
    for (const page of ['partito', 'sondaggi', 'panoramica']) { await evaluate(`location.hash = '#${page}'; true`); await waitFor(() => evaluate(`(document.querySelector('.page-wrap')?.innerText ?? '').length > 200`)); ok(await evaluate("getComputedStyle(document.querySelector('.page-wrap')).display !== 'inline'"), `senza rete: ${page} intera`); }
    ok((await stamps()).every(stamp => stamp === now), 'senza rete, una versione sola'); down = false;
    // pictures that do not arrive
    await send('Network.enable'); await send('Network.setBlockedURLs', { urls: ['*.webp*', '*.png*'] }); await send('Network.clearBrowserCache'); await evaluate("caches.keys().then(k => Promise.all(k.map(x => caches.delete(x)))).then(() => true)"); const before = errors.length; await openCareer(b);
    for (const page of ['profilo', 'paese', 'governo', 'parlamento']) { await evaluate(`location.hash = '#${page}'; true`); await pause(1100); const broken = await evaluate("[...document.querySelectorAll('.page-wrap img')].filter(i => i.complete && !i.naturalWidth && i.getClientRects().length && getComputedStyle(i).visibility !== 'hidden' && Number(getComputedStyle(i).opacity) > 0).map(i => i.src.split('/').pop())"); ok(broken.length === 0, `${page}: nessuna immagine rotta in vista (${broken})`); }
    await send('Network.setBlockedURLs', { urls: [] }); ok(errors.length === before, `immagini mancanti: nessun errore (${errors.slice(before)})`);
    // many pages in a hurry, on a slow network
    await send('Network.emulateNetworkConditions', { offline: false, latency: 250, downloadThroughput: 200_000, uploadThroughput: 100_000 }); await openCareer(b);
    for (const last of ['sondaggi', 'carriera', 'social']) { await evaluate(`(async () => { for (const p of ['partito','elezioni','paese','governo','parlamento','${last}']) { location.hash = '#' + p; await new Promise(r => setTimeout(r, 45)); } return true; })()`); await pause(200); await waitFor(() => evaluate("!document.querySelector('.page-wrap [data-lazy-loading]')")); await pause(500);
      const state = await evaluate("({ hash: location.hash, wraps: document.querySelectorAll('.page-wrap').length, titles: document.querySelectorAll('.page-wrap').length && document.querySelector('.topbar-title strong')?.textContent, chars: document.querySelector('.page-wrap').innerText.length })"); ok(state.hash === `#${last}` && state.wraps === 1 && state.chars > 200, `sei pagine in fretta: resta l’ultima (${JSON.stringify(state)})`); }
    ok(errors.length === before, `nessun errore JavaScript (${errors.slice(before)})`);
  }, { serverPort: port, language: 'it' });
} finally { server.closeAllConnections(); server.close(); }
console.log(`Cache nel browser: ${checks} controlli superati${OLD ? ' (da una versione vecchia vera)' : ''}.`);
