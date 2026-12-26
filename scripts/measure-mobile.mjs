// Mobile-like measurements in Chrome (NOT a physical device): a 390×844 viewport at device scale 2.75 (a mid-range Android phone), the CPU slowed 4× (Emulation.setCPUThrottlingRate) and a «slow 4G»
// network (1.6 Mbps, 150 ms) for the cold start. It measures: the cold start (to the menu, DOMContentLoaded, bytes), the time each page takes to settle, the smoothness of the animated scenes (frames per second, the 95th
// percentile of the frame time, frames over 33 ms, long tasks) in «Completo», «Ridotto» and «Spento», and the memory: the JS heap and the DOM nodes after a forced garbage collection, before and after three
// tours of every page (a leak shows as growth that survives the collection). A number from here is a laptop's model of a phone: it says "no regression and no obvious jank", not "smooth on your device".
//   node scripts/measure-mobile.mjs [--out=<file.json>] [--rate=4] [--runs=2]
import { writeFile } from 'node:fs/promises';
import { createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1];
const rate = Number(arg('rate') ?? 4), runs = Number(arg('runs') ?? 2);
const median = list => { const sorted = [...list].filter(Number.isFinite).sort((a, b) => a - b); return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null; };
const PAGES = ['panoramica', 'partito', 'persone', 'carriera', 'sondaggi', 'paese', 'finanze', 'parlamento', 'leggi', 'attuazione', 'elezioni', 'calendario'];
const out = { rate, runs, startup: [], pages: {}, frames: {}, heap: [], settle: [] };
for (let run = 0; run < runs; run++) {
  await withBrowser(async browser => {
    const { evaluate, send, pause, goto, waitFor } = browser;
    await send('Performance.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2.75, mobile: true });
    await send('Emulation.setCPUThrottlingRate', { rate });
    await send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    const t0 = Date.now();
    await goto('');
    await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu], .main-menu, .language-gate"))'), 300000);
    const ready = Date.now() - t0;
    const nav = await evaluate(`(() => { const n = performance.getEntriesByType('navigation')[0]; const r = performance.getEntriesByType('resource'); return { dcl: Math.round(n.domContentLoadedEventEnd), requests: r.length, kb: Math.round(r.reduce((s, x) => s + (x.transferSize || x.encodedBodySize || 0), 0) / 1024) }; })()`);
    out.startup.push({ ready, ...nav });
    // from here the network is the local one (the game is already loaded); the CPU stays slowed
    await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await createCareerInPage(browser, { weeks: 8 }); await openCareer(browser); await pause(2500);
    const dismiss = () => evaluate(`document.querySelectorAll('[data-news-popup-close],[data-outcome-dismiss],[data-report-close],[data-tutorial="close"]').forEach(e => e.click()), true`);
    const settle = page => evaluate(`(async () => { const t = performance.now(); location.hash = '#${page}'; let last = -1, stable = 0; for (let i = 0; i < 400; i++) { await new Promise(r => requestAnimationFrame(() => r())); const n = document.querySelectorAll('*').length; if (n === last) { if (++stable >= 3) break; } else { stable = 0; last = n; } } return Math.round(performance.now() - t); })()`);
    const heap = async () => { await send('HeapProfiler.enable'); await send('HeapProfiler.collectGarbage'); await pause(300); const m = await send('Performance.getMetrics'); const c = await send('Memory.getDOMCounters'); return { heapMB: Math.round((m.metrics.find(i => i.name === 'JSHeapUsedSize')?.value ?? 0) / 1048576 * 10) / 10, nodes: c.nodes, listeners: c.jsEventListeners }; };
    const tour = async record => { for (const page of PAGES) { await dismiss(); const ms = await settle(page); if (record) (out.pages[page] ??= []).push(ms); await pause(200); } };
    await tour(true);
    const before = await heap();
    await tour(false); await tour(false); await tour(false);
    const after = await heap();
    out.heap.push({ before, after });
    // frames: 4 s on an animated screen, in each motion setting (the long tasks come from a PerformanceObserver)
    for (const mode of ['full', 'reduced', 'off']) {
      await evaluate(`document.documentElement.dataset.sceneMotion = '${mode}'; document.documentElement.dataset.uiMotion = '${mode}'; true`);
      for (const page of ['calendario', 'panoramica', 'sondaggi']) {
        await dismiss(); await evaluate(`location.hash = '#${page}'; true`); await pause(900);
        const sample = await evaluate(`(async () => { const frames = []; let long = 0; let obs; try { obs = new PerformanceObserver(list => { long += list.getEntries().length; }); obs.observe({ entryTypes: ['longtask'] }); } catch {} let prev = performance.now(); const end = prev + 4000; await new Promise(res => { const tick = now => { frames.push(now - prev); prev = now; if (now < end) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); }); obs?.disconnect(); frames.shift(); const sorted = [...frames].sort((a, b) => a - b); const sum = frames.reduce((s, x) => s + x, 0); return { fps: Math.round(frames.length / sum * 10000) / 10, p95: Math.round(sorted[Math.floor(sorted.length * .95)] * 10) / 10, over33: frames.filter(x => x > 33.4).length, frames: frames.length, longTasks: long, animations: document.getAnimations().filter(a => a.playState === 'running').length }; })()`);
        ((out.frames[mode] ??= {})[page] ??= []).push(sample);
      }
    }
    await evaluate(`delete document.documentElement.dataset.sceneMotion; delete document.documentElement.dataset.uiMotion; true`);
  });
}
const summary = {
  condizioni: `390×844 @2.75, CPU rallentata ${rate}×, rete «4G lenta» (1,6 Mbps, 150 ms) solo per l'avvio, ${runs} avvii`,
  avvio: { prontoMs: median(out.startup.map(x => x.ready)), domContentLoadedMs: median(out.startup.map(x => x.dcl)), richieste: median(out.startup.map(x => x.requests)), kbTrasferiti: median(out.startup.map(x => x.kb)) },
  paginaStabileMs: Object.fromEntries(Object.entries(out.pages).map(([page, list]) => [page, median(list)])),
  memoria: { primaDopoGC: out.heap.map(x => x.before), dopo3GiriDopoGC: out.heap.map(x => x.after) },
  fotogrammi: Object.fromEntries(Object.entries(out.frames).map(([mode, pages]) => [mode, Object.fromEntries(Object.entries(pages).map(([page, list]) => [page, { fps: median(list.map(x => x.fps)), p95Ms: median(list.map(x => x.p95)), sopra33ms: median(list.map(x => x.over33)), taskLunghi: median(list.map(x => x.longTasks)), animazioniAttive: median(list.map(x => x.animations)) }]))]))
};
console.log(JSON.stringify(summary, null, 1));
if (arg('out')) await writeFile(arg('out'), JSON.stringify({ summary, raw: out }, null, 1));
