// Real measurements in Chrome (not a count of modules): the cost of starting the game, of opening each page, of the heaviest charts, of the scenes, and what is left behind (heap, DOM nodes, listeners,
// timers) after walking every page twice. The same script runs on any checkout (--root=<dir>), so «before» and «after» are measured the same way.
//   node scripts/measure-performance.mjs [--root=<checkout>] [--out=<file.json>] [--runs=3]
import { writeFile } from 'node:fs/promises';
import { createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1];
const root = arg('root') ? (await import('node:path')).resolve(arg('root')) : undefined;
const runs = Number(arg('runs') ?? 3);
const median = list => { const sorted = [...list].sort((a, b) => a - b); return sorted[Math.floor(sorted.length / 2)]; };
const PAGES = ['panoramica', 'partito', 'carriera', 'persone', 'vita', 'sondaggi', 'territori', 'paese', 'finanze', 'parlamento', 'governo', 'leggi', 'attuazione', 'elezioni'];
const result = { root: root ?? 'corrente', runs, startup: [], pages: {}, scene: null, leaks: null };
for (let run = 0; run < runs; run++) {
  await withBrowser(async browser => {
    const { evaluate, send, pause, goto, waitFor } = browser;
    await send('Performance.enable');
    // cold start: from navigation to the menu on screen, with what was loaded
    await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
    const started = Date.now();
    await goto('');
    await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu], .main-menu, .language-gate"))'));
    const ready = Date.now() - started;
    const net = await evaluate(`(() => { const e = performance.getEntriesByType('resource'); const nav = performance.getEntriesByType('navigation')[0]; return { requests: e.length, modules: e.filter(x => /\\.js(\\?|$)/.test(x.name)).length, js: Math.round(e.filter(x => /\\.js(\\?|$)/.test(x.name)).reduce((s, x) => s + (x.encodedBodySize || x.transferSize || 0), 0) / 1024), css: Math.round(e.filter(x => /\\.css(\\?|$)/.test(x.name)).reduce((s, x) => s + (x.encodedBodySize || x.transferSize || 0), 0) / 1024), dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd) }; })()`);
    result.startup.push({ ready, ...net });
    await createCareerInPage(browser, { weeks: 8 }); await openCareer(browser); await pause(2000);
    await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${browser.version}'); try { store.personalToggle(true); } catch {} return true; })()`);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    const dismiss = () => evaluate(`document.querySelectorAll('[data-news-popup-close],[data-outcome-dismiss],[data-report-close],[data-tutorial="close"]').forEach(e => e.click()), true`);
    const counters = async () => { const c = await send('Memory.getDOMCounters'); const m = await send('Performance.getMetrics'); const heap = m.metrics.find(item => item.name === 'JSHeapUsedSize')?.value ?? 0; return { nodes: c.nodes, listeners: c.jsEventListeners, heapMB: Math.round(heap / 1048576 * 10) / 10 }; };
    // each page: time from the change of the route until the page has drawn (content stable), and its long tasks
    const tour = async (record) => {
      for (const page of PAGES) {
        await dismiss();
        const ms = await evaluate(`(async () => { const t0 = performance.now(); location.hash = '#${page}'; let last = -1, stable = 0; for (let i = 0; i < 200; i++) { await new Promise(r => requestAnimationFrame(() => r())); const size = document.querySelector('.page-wrap')?.innerHTML.length ?? 0; if (size === last && size > 0 && !/Carico la pagina/.test(document.querySelector('.page-wrap')?.innerText ?? '')) { if (++stable >= 3) break; } else { stable = 0; last = size; } } return Math.round(performance.now() - t0); })()`);
        if (record) (result.pages[page] ??= []).push(ms);
        await pause(150);
      }
    };
    await tour(true);
    const first = await counters();
    await tour(false); await tour(false);
    await evaluate('location.hash = "#panoramica"; true'); await pause(1200);
    const after = await counters();
    result.leaks = { afterFirstTour: first, afterThreeTours: after };
    // charts: the heaviest views drawn from nothing
    const chartMs = await evaluate(`(async () => { const out = {}; for (const [page, tab] of [['sondaggi', 'tipi'], ['sondaggi', 'quadro'], ['finanze', null]]) { location.hash = '#' + page; await new Promise(r => setTimeout(r, 600)); const t0 = performance.now(); if (tab) document.querySelector('.page-wrap [data-section-tab-value="' + tab + '"]')?.click(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); out[page + (tab ? '/' + tab : '')] = { ms: Math.round(performance.now() - t0), svgs: document.querySelectorAll('.page-wrap svg').length }; } return out; })()`);
    (result.charts ??= []).push(chartMs);
    // scene: time to draw the first frame of a scene and how many animations stay running
    const scene = await evaluate(`(async () => { const t0 = performance.now(); const { store } = await import('/src/core/store.js?v=${browser.version}'); location.hash = '#calendario'; await new Promise(r => setTimeout(r, 800)); const svg = document.querySelector('.st-svg'); return { drawn: Boolean(svg), ms: Math.round(performance.now() - t0), running: document.getAnimations().filter(a => a.playState === 'running').length }; })()`);
    (result.scenes ??= []).push(scene);
    const longtasks = await send('Performance.getMetrics');
    result.taskDurationS = longtasks.metrics.find(item => item.name === 'TaskDuration')?.value;
  }, root ? { root } : {});
}
const summary = {
  root: result.root,
  avvio: { prontoMs: median(result.startup.map(x => x.ready)), moduli: median(result.startup.map(x => x.modules)), jsKB: median(result.startup.map(x => x.js)), cssKB: median(result.startup.map(x => x.css)), domContentLoadedMs: median(result.startup.map(x => x.dcl)) },
  pagineMs: Object.fromEntries(Object.entries(result.pages).map(([page, list]) => [page, median(list)])),
  grafici: result.charts?.at(-1),
  scene: result.scenes?.at(-1),
  fuoriPerdite: result.leaks,
};
console.log(JSON.stringify(summary, null, 1));
if (arg('out')) await writeFile(arg('out'), JSON.stringify({ summary, raw: result }, null, 1));
