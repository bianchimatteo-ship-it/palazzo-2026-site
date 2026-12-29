// Screenshots of the pages touched by the Master Upgrade, at 320, 390, 820 and 1280 px: node scripts/capture-master-upgrade.mjs <output-dir> [--root=<checkout>]
// The same script runs on an older checkout (--root) to produce the «before» images.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
const out = resolve(process.argv[2] ?? 'docs/qa/master-upgrade-2026-12');
const root = process.argv.find(item => item.startsWith('--root='))?.split('=')[1];
const SIZES = [[320, 700, 2], [390, 844, 2], [820, 1100, 1], [1280, 800, 1]];
const VIEWS = [
  ['percorso', 'carriera', null], ['attivita', 'calendario', 'attivita'], ['persone', 'persone', null], ['organizzazione', 'partito', 'vita'],
  ['attuazione', 'attuazione', null], ['camere', 'parlamento', null], ['governo', 'governo', null], ['leggi', 'leggi', null],
  ['sondaggi-tipi', 'sondaggi', 'tipi'], ['vita-personale', 'vita', null], ['territori', 'territori', null]
];
await mkdir(out, { recursive: true });
const report = [];
await withBrowser(async browser => {
  const { evaluate, send, pause, errors } = browser;
  await createCareerInPage(browser, { weeks: 8 });
  await openCareer(browser); await pause(2500);
  await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${browser.version}'); try { store.personalToggle(true); } catch {} return true; })()`); await pause(600);
  const dismiss = () => evaluate(`document.querySelectorAll('[data-news-popup-close],[data-outcome-dismiss],[data-report-close],[data-tutorial="close"]').forEach(e => e.click()), true`);
  for (const [w, h, dpr] of SIZES) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: w < 800 }); await pause(350); await dismiss();
    for (const [name, page, tab] of VIEWS) {
      await evaluate(`location.hash = '#${page}'; true`); await pause(900); await dismiss();
      if (tab) { await evaluate(`document.querySelector('.page-wrap [data-section-tab-value="${tab}"]')?.click(), true`); await pause(500); await dismiss(); }
      const m = await evaluate(`({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h: document.querySelector('.page-wrap')?.scrollHeight ?? 0, text: (document.querySelector('.page-wrap')?.innerText ?? '').length })`);
      const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      await writeFile(`${out}/${name}-${w}.png`, Buffer.from(data, 'base64'));
      report.push({ view: name, width: w, overflowX: m.sw > m.cw + 1, textLength: m.text });
    }
  }
  report.push({ jsErrors: (errors ?? []).slice(0, 5) });
}, root ? { root: resolve(root) } : {});
await writeFile(`${out}/report.json`, JSON.stringify(report, null, 1));
console.log(`Screenshot scritti in ${out}: ${report.filter(r => r.view).length}; con scroll orizzontale: ${report.filter(r => r.overflowX).map(r => `${r.view}@${r.width}`).join(', ') || 'nessuno'}; errori JS: ${JSON.stringify(report.at(-1).jsErrors)}`);
