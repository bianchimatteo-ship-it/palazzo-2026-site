// Screenshots of EVERY page and tab of the navigation, at 320, 390, 820 and 1280 px, with the checks that matter while looking: horizontal scroll, JS errors, empty pages, the page and
// tab that were really captured (the name of the file is the route that was asked for and the report records what the page really showed).
//   node scripts/capture-all-pages.mjs <output-dir> [--root=<checkout>] [--widths=1280,390] [--only=persone,sondaggi]
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1];
const out = resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'docs/qa/master-upgrade-2026-12/dopo');
const root = arg('root');
const only = arg('only')?.split(',');
const DEFAULT = { 320: [320, 700, 2], 390: [390, 844, 2], 820: [820, 1100, 1], 1280: [1280, 800, 1] };
const SIZES = (arg('widths')?.split(',') ?? Object.keys(DEFAULT)).map(width => DEFAULT[width]);
// every page of the navigation; the tabs are read from the page itself (so a tab added later is captured too)
const PAGES = ['panoramica', 'partito', 'carriera', 'calendario', 'persone', 'vita', 'elezioni', 'sondaggi', 'partiti-lista', 'risultati', 'territori', 'paese', 'societa', 'finanze', 'parlamento', 'governo', 'leggi', 'attuazione', 'iniziative', 'referendum', 'diplomazia', 'quirinale', 'notizie', 'eventi', 'ricompense', 'rivoluzione', 'archivio', 'politici', 'profilo', 'impostazioni'];
await mkdir(out, { recursive: true });
const report = [];
const slug = text => String(text).replace(/[^a-z0-9-]+/gi, '-');
await withBrowser(async browser => {
  const { evaluate, send, pause, errors } = browser;
  await createCareerInPage(browser, { weeks: 8 });
  await openCareer(browser); await pause(2500);
  await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${browser.version}'); try { store.personalToggle(true); } catch {} return true; })()`); await pause(600);
  const dismiss = () => evaluate(`document.querySelectorAll('[data-news-popup-close],[data-outcome-dismiss],[data-report-close],[data-tutorial="close"]').forEach(e => e.click()), true`);
  const settle = async () => { let last = -1; for (let i = 0; i < 30; i++) { const size = await evaluate(`(() => { const w = document.querySelector('.page-wrap'); return w && !/^\\s*Carico la pagina/.test(w.innerText) ? w.innerHTML.length : 0; })()`); if (size === last && size > 0) break; last = size; await pause(180); } };
  const shot = async (page, tab, w) => {
    await dismiss();
    const m = await evaluate(`({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, hash: location.hash, activeTab: document.querySelector('.page-wrap [data-section-tab-value].is-active, .page-wrap [data-section-tab-value][aria-selected="true"], .page-wrap [data-section-tab-value][aria-current="true"]')?.dataset.sectionTabValue ?? null, title: document.querySelector('.page-wrap h1, .page-wrap h2')?.textContent?.trim().slice(0, 70) ?? '', text: (document.querySelector('.page-wrap')?.innerText ?? '').length, charts: document.querySelectorAll('.page-wrap svg').length })`);
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 72, captureBeyondViewport: false });
    const file = `${slug(page)}${tab ? `--${slug(tab)}` : ''}-${w}.jpg`;
    await writeFile(`${out}/${file}`, Buffer.from(data, 'base64'));
    report.push({ page, tab: tab ?? null, width: w, file, shownTab: m.activeTab, title: m.title, overflowX: m.sw > m.cw + 1, textLength: m.text, svgs: m.charts });
  };
  for (const [w, h, dpr] of SIZES) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: w < 800 }); await pause(350);
    for (const page of PAGES.filter(item => !only || only.includes(item))) {
      await evaluate(`location.hash = '#${page}'; true`); await pause(500); await settle(); await dismiss();
      const tabs = await evaluate(`[...new Set([...document.querySelectorAll('.page-wrap [data-section-tab-value]')].map(e => e.dataset.sectionTabValue))]`);
      await shot(page, null, w);
      for (const tab of tabs) {
        await evaluate(`document.querySelector('.page-wrap [data-section-tab-value="${tab}"]')?.click(), true`); await pause(450); await settle();
        await shot(page, tab, w);
      }
    }
  }
  report.push({ jsErrors: (errors ?? []).slice(0, 8) });
}, root ? { root: resolve(root) } : {});
await writeFile(`${out}/report.json`, JSON.stringify(report, null, 1));
const rows = report.filter(r => r.file);
console.log(`Screenshot in ${out}: ${rows.length}; scroll orizzontale: ${rows.filter(r => r.overflowX).map(r => `${r.page}${r.tab ? `/${r.tab}` : ''}@${r.width}`).join(', ') || 'nessuno'}; pagine quasi vuote: ${rows.filter(r => r.textLength < 80).map(r => `${r.page}${r.tab ? `/${r.tab}` : ''}@${r.width}`).join(', ') || 'nessuna'}; errori JS: ${JSON.stringify(report.at(-1).jsErrors)}`);
