// Measures (and, on request, photographs) the pages of a career at many widths — the careful version of the old captures: node scripts/capture-views.mjs <output-dir> [--widths=320,390,...] [--pages=elezioni,leggi]
//   [--shots] [--tabs=all|first] [--landscape] [--root=<checkout>]
// For every page, tab and width it writes in report.json what the screenshot shows, so that a picture can never be mistaken for another view:
//   · the view that was asked for (page, tab) and the one that is on screen (hash, activePage of the game, tab selected, the title of the page, the first heading);
//   · the scroll before the capture (always brought back to the top: window, the page and every scrollable box) and the scroll metrics: scrollY, scrollHeight, scrollWidth, clientWidth, scrollLeft of the
//     horizontal strips, whether the selected tab is entirely visible and whether the strip shows there is more (the fade);
//   · horizontal overflow (an element that goes past the width of the screen: its selector), JS errors.
// With --shots it saves the first viewport and, for pages taller than the screen, the whole page. A view whose requested page is not the one on screen is an error of the capture (exit 1), never a quiet picture.
// Real Chrome, emulated viewports only; nothing is sent anywhere.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';

const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1];
const out = resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'docs/qa/capture-views');
const root = arg('root');
const shots = process.argv.includes('--shots');
const tabsMode = arg('tabs') ?? 'first';
const WIDTHS = (arg('widths') ?? '320,360,375,390,412,430,768,820,1024,1280,1440,1920').split(',').map(Number);
const LANDSCAPE = process.argv.includes('--landscape') ? [[667, 375], [844, 390], [915, 412]] : [];
const PAGES = arg('pages')?.split(',') ?? null;
const TAB_WIDTHS = new Set([320, 390, 820]);   // every tab of a page only at the widths where a strip is most likely to need scrolling, the first tab elsewhere
await mkdir(out, { recursive: true });
const report = [];
let wrong = 0;
await withBrowser(async browser => {
  const { evaluate, send, pause, errors, version } = browser;
  await createCareerInPage(browser, { weeks: 8 });
  await openCareer(browser); await pause(2500);
  await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); try { store.personalToggle(true); } catch {} return true; })()`); await pause(600);
  const dismiss = () => evaluate(`document.querySelectorAll('[data-news-popup-close],[data-outcome-dismiss],[data-report-close],[data-tutorial="close"]').forEach(e => e.click()), true`);
  const resetScroll = () => evaluate(`(() => { window.scrollTo(0, 0); document.scrollingElement && (document.scrollingElement.scrollTop = 0); for (const node of document.querySelectorAll('.page-wrap, .menu-popup-body, main, .app-shell')) { node.scrollTop = 0; } return true; })()`);
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); await pause(400); await dismiss();
  const pages = PAGES ?? await evaluate(`[...new Set([...document.querySelectorAll('[data-nav]')].map(node => node.dataset.nav).filter(Boolean))]`);
  const sizes = [...WIDTHS.map(width => [width, width < 600 ? 820 : width < 1000 ? 1100 : 900, false]), ...LANDSCAPE.map(([w, h]) => [w, h, true])];
  for (const [width, height, landscape] of sizes) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 800 || landscape }); await pause(350); await dismiss();
    for (const page of pages) {
      await evaluate(`location.hash = '#${page}'; true`); await pause(800); await dismiss(); await resetScroll();
      const tabs = (tabsMode === 'all' || TAB_WIDTHS.has(width)) && tabsMode !== 'none'
        ? await evaluate(`[...new Set([...document.querySelectorAll('.page-wrap [data-section-tab-value]')].filter(node => node.closest('.sx-tabs')).map(node => node.dataset.sectionTabValue))]`) : [];
      for (const tab of [null, ...(tabsMode === 'first' && !TAB_WIDTHS.has(width) ? [] : tabs)]) {
        if (tab) { await evaluate(`document.querySelector('.page-wrap [data-section-tab-value="${tab}"]')?.click(), true`); await pause(450); await dismiss(); }
        await resetScroll(); await pause(120);
        const m = await evaluate(`(() => {
          const wrap = document.querySelector('.page-wrap');
          const strips = [...document.querySelectorAll('.sx-tabs, .gov-nav, .section-tabs')].map(strip => { const sel = strip.querySelector('[aria-selected="true"], .active'); const a = sel?.getBoundingClientRect(), n = strip.getBoundingClientRect(); return { scrollable: strip.scrollWidth > strip.clientWidth + 2, scrollLeft: Math.round(strip.scrollLeft), selected: sel?.textContent?.trim().slice(0, 40) ?? null, selectedVisible: a ? a.left >= n.left - 1 && a.right <= n.right + 1 : null, hint: strip.classList.contains('has-more-right') || strip.classList.contains('has-more-left') }; });
          const wide = []; for (const node of document.querySelectorAll('.page-wrap *')) { const r = node.getBoundingClientRect(); if (r.width && r.right > document.documentElement.clientWidth + 1 && getComputedStyle(node).position !== 'fixed' && !node.closest('.sx-tabs, .gov-nav, .section-tabs, [data-scroll-x], .table-scroll, pre, svg')) { wide.push((node.tagName + '.' + String(node.className?.baseVal ?? node.className).split(' ')[0]).slice(0, 60)); if (wide.length > 3) break; } }
          return { hash: location.hash, title: document.title, heading: (document.querySelector('.page-wrap h1, .page-wrap h2, .page-head h1')?.textContent ?? '').trim().slice(0, 60), scrollY: Math.round(scrollY), scrollHeight: document.documentElement.scrollHeight, scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, wrapScrollTop: wrap?.scrollTop ?? 0, strips, wide, text: (wrap?.innerText ?? '').length };
        })()`);
        const active = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); return store.getState().ui.activePage; })()`);
        const entry = { requested: { page, tab }, onScreen: { hash: m.hash, activePage: active, heading: m.heading, selectedTab: m.strips.find(strip => strip.selected)?.selected ?? null }, width, height, landscape, scrollYBeforeCapture: m.scrollY, scrollHeight: m.scrollHeight, scrollWidth: m.scrollWidth, clientWidth: m.clientWidth, overflowX: m.scrollWidth > m.clientWidth + 1, overflowing: m.wide, strips: m.strips, textLength: m.text };
        entry.matches = m.hash === `#${page}` && (active === page || page === 'panoramica');
        if (!entry.matches) wrong++;
        if (shots) {
          const name = `${page}${tab ? `-${tab}` : ''}-${width}${landscape ? 'x' + height : ''}`;
          const first = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); await writeFile(`${out}/${name}-first.png`, Buffer.from(first.data, 'base64'));
          if (m.scrollHeight > height + 40) { const full = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: m.clientWidth, height: Math.min(m.scrollHeight, 6000), scale: 1 } }); await writeFile(`${out}/${name}-full.png`, Buffer.from(full.data, 'base64')); }
          entry.shot = name;
        }
        report.push(entry);
      }
    }
  }
  report.push({ jsErrors: (errors ?? []).slice(0, 8) });
}, root ? { root: resolve(root) } : {});
await writeFile(`${out}/report.json`, JSON.stringify(report, null, 1));
const views = report.filter(item => item.requested);
const overflow = views.filter(item => item.overflowX);
const hiddenTab = views.filter(item => item.strips.some(strip => strip.scrollable && strip.selectedVisible === false));
const noHint = views.filter(item => item.strips.some(strip => strip.scrollable && !strip.hint));
console.log(`Viste misurate: ${views.length} (${WIDTHS.length} larghezze${LANDSCAPE.length ? ` + ${LANDSCAPE.length} orizzontali` : ''}); viste diverse da quella richiesta: ${wrong}; con scroll orizzontale: ${overflow.length}${overflow.length ? ` (${[...new Set(overflow.map(item => `${item.requested.page}${item.requested.tab ? '›' + item.requested.tab : ''}@${item.width}`))].slice(0, 12).join(', ')})` : ''}; schede scorrevoli senza indicatore: ${noHint.length}; scheda selezionata non visibile: ${hiddenTab.length}; errori JS: ${JSON.stringify(report.at(-1).jsErrors)}`);
if (wrong) process.exit(1);
