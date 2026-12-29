// Two quick taps on a slow network never open two copies of a page: shop, account pages, archive, guide, settings, multiplayer. The code of each page arrives late here on purpose (every module of a page waits 900 ms).
//     node scripts/check-double-open.mjs
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, pause, withBrowser } from './lib/browser.mjs';
import { startLocalWorker } from './lib/local-worker.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: NON ESEGUITO.'); process.exit(0); }
const local = await startLocalWorker({ port: 8956 }); let checks = 0; const ok = (value, label) => { assert.ok(value, label); checks++; };
try {
  await withBrowser(async ({ goto, evaluate, waitFor, viewport, send, errors }) => {
    await viewport(390, 844, true); await send('Network.enable'); await send('Network.setBypassServiceWorker', { bypass: true });
    const layers = "[...document.body.children].filter(e => !e.hidden && e.getClientRects().length && ['fixed', 'absolute'].includes(getComputedStyle(e).position)).map(e => e.className || e.tagName).filter(c => /overlay|hub|dialog|MULTIPLAYER/i.test(c))";
    const places = await evaluate("[...document.querySelectorAll('[data-menu]')].filter(e => e.offsetParent && !e.disabled).map(e => e.dataset.menu)"); ok(places.length >= 5, `voci del menu: ${places}`);
    for (const place of [...new Set(places)].filter(item => !/^(continua|nuova|lingua|suoni|esci)$/.test(item))) {
      await send('Network.setCacheDisabled', { cacheDisabled: true }); await goto(''); await waitFor(() => evaluate("!!document.querySelector('[data-menu]')")); await send('Network.emulateNetworkConditions', { offline: false, latency: 900, downloadThroughput: 4e6, uploadThroughput: 1e6 });
      for (let i = 0; i < 3; i++) { await evaluate(`document.querySelector('[data-menu="${place}"]')?.click(), true`); await pause(90); }
      await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await pause(3600); const open = await evaluate(layers), twice = open.filter((name, i) => open.indexOf(name) !== i);
      ok(twice.length === 0, `${place}: una pagina sola dopo tre tocchi (${open})`); ok(await evaluate("[...new Set([...document.querySelectorAll('[id]')].map(e => e.id))].length === document.querySelectorAll('[id]').length"), `${place}: nessun identificativo doppio`);
    }
    // the newspaper of the first week closed right after the start, with its code still on the way: never an empty window, and the whole newspaper as soon as it arrives
    await send('Network.setBlockedURLs', { urls: ['*weekly-paper.js*'] }); await goto(''); await createCareerInPage({ evaluate, version: await evaluate("document.querySelector('script[type=module]').src.split('v=')[1]") }, { weeks: 1 }); await openCareer({ evaluate, goto, waitFor }); await evaluate("document.querySelector('[data-action=advance]').click(), true");
    await waitFor(() => evaluate("!!document.querySelector('.weekly-report .weekly-head')"), 12_000); ok(await evaluate("document.querySelector('.weekly-report').innerText.length > 40 && !!document.querySelector('.weekly-foot [data-report-close]')"), 'senza il codice del giornale il resoconto dice comunque che cosa è cambiato'); const before = errors.length;
    await send('Network.setBlockedURLs', { urls: [] }); await waitFor(() => evaluate("!!document.querySelector('.weekly-report .paper-masthead')"), 20_000).then(() => ok(true, 'arrivato il codice, il giornale intero'), () => ok(false, 'il giornale intero non arriva')); errors.length = Math.min(errors.length, before);
    ok(errors.length === 0, `nessun errore (${errors})`);
  }, { serverPort: 8956, language: 'it' });
  console.log(`Tocchi ripetuti a rete lenta: ${checks} controlli superati.`);
} catch (error) { console.error(error?.stack ?? error); process.exitCode = 1; } finally { await local.close?.(); process.exit(process.exitCode ?? 0); }
