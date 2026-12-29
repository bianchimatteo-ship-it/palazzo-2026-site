// Screenshots della Fase 2 (primarie, congresso, alleanze, Nazionali, Territorio, guida in 14 capitoli, calendario) a 320/360/390/430/768/1024/1280/1920 px, in italiano e in inglese.
// node scripts/capture-fase2.mjs [cartella] — le immagini restano locali (docs/qa/screenshots/* non si committa). Le primarie sono il pannello vero (renderOrganizationPanel) di una carriera
// che le ha aperte, montato nella pagina con gli stili del gioco: raggiungerle cliccando richiederebbe decine di settimane giocate.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { startCareer, playWeek, seeded } from './lib/long-run.mjs';
import { createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
const out = resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'docs/qa/screenshots/fase2');
const ONLY = process.argv.find(arg => arg.startsWith('--only='))?.slice(7).split(',') ?? null;
const WIDTHS = process.argv.find(arg => arg.startsWith('--widths='))?.slice(9).split(',').map(Number) ?? [320, 360, 390, 430, 768, 1024, 1280, 1920];
const LANGS = process.argv.find(arg => arg.startsWith('--langs='))?.slice(8).split(',') ?? ['it', 'en'];
await mkdir(out, { recursive: true });
// a career with open primaries (same search as check-primaries)
let primariesHtml = '';
const realFetch = globalThis.fetch;   // the long-run harness replaces fetch with a file reader: withBrowser needs the real one back
for (const seed of [3, 5, 8, 13, 21]) {
  const { store, db } = await startCareer({ seed, level: 'comunale', fast: true, territorial: true });
  const decide = seeded(seed + 1);
  for (let week = 0; week < 90; week++) {
    const item = (store.getState().game.inbox ?? []).find(entry => entry.templateId === 'selezione-candidati');
    if (item && item.choices.some(choice => choice.id === 'primarie')) { try { store.resolveAgendaItem(item.id, 'primarie'); } catch {} if (Object.keys(store.getState().game.party?.org?.primaries ?? {}).length) break; }
    playWeek({ store, db, decide });
  }
  if (Object.keys(store.getState().game.party?.org?.primaries ?? {}).length) { const { renderOrganizationPanel } = await import('../src/ui/organization-mode.js'); const state = store.getState(); state.ui = { ...(state.ui ?? {}), orgTab: 'congresso' }; primariesHtml = renderOrganizationPanel(state); break; }
}
globalThis.fetch = realFetch;
const report = [];
for (const language of LANGS) {
  await withBrowser(async browser => {
    const { evaluate, send, pause } = browser;
    console.log('lingua', language, 'primarie', Boolean(primariesHtml)); await createCareerInPage(browser, { weeks: 8 }); console.log('carriera creata');
    await openCareer(browser); await pause(2500); console.log('carriera aperta');
    const dismiss = () => evaluate(`document.querySelectorAll('[data-news-popup-close],[data-outcome-dismiss],[data-report-close],[data-tutorial="close"],[data-dj-close]').forEach(e => e.click()); document.querySelectorAll('[data-menu="continua"]').forEach(e => e.click()); true`);
    const VIEWS = [
      ['congresso', async () => { await evaluate(`location.hash = '#partito'; true`); await pause(900); await evaluate(`document.querySelector('.page-wrap [data-section-tab-value="vita"]')?.click(), true`); await pause(700); await evaluate(`document.querySelector('.pl-congress')?.scrollIntoView({ block: 'start' }), true`); }],
      ['primarie', async () => { if (!primariesHtml) return false; await evaluate(`location.hash = '#partito'; true`); await pause(900); await evaluate(`(async () => { const wrap = document.querySelector('.page-wrap'); wrap.innerHTML = ${JSON.stringify(primariesHtml)}; if (document.documentElement.lang === 'en') { const { translateTree } = await import('/src/core/i18n.js?v=' + ${JSON.stringify(browser.version)}); translateTree(wrap); } document.querySelector('[data-primaries-timeline]')?.scrollIntoView({ block: 'start' }); return true; })()`); await pause(400); }],
      ['alleanze', async () => { await evaluate(`location.hash = '#sondaggi'; true`); await pause(900); await evaluate(`document.querySelector('.page-wrap [data-section-tab-value="alleanze"]')?.click(), true`); await pause(800); }],
      ['nazionali', async () => { await evaluate(`location.hash = '#elezioni'; true`); await pause(900); for (let i = 0; i < 12 && !(await evaluate(`Boolean(document.querySelector('[data-seat-system]'))`)); i++) { await evaluate(`document.querySelector('[data-section-tab="elezioni"][data-section-tab-value="nazionali"]')?.click(), true`); await pause(700); } await pause(800); await evaluate(`(() => { const d = document.querySelector('[data-seat-system]'); if (d) { d.open = true; const y = d.getBoundingClientRect().top + window.scrollY - 80; window.scrollTo(0, y); document.scrollingElement.scrollTop = y; } return true; })()`); await pause(400); }],
      ['territorio', async () => { await evaluate(`location.hash = '#risultati'; true`); await pause(1500); }],
      ['guida', async () => { await evaluate(`document.querySelector('[data-action="menu"]')?.click(), true`); await pause(600); await evaluate(`document.querySelector('[data-menu="guida"]')?.click(), true`); await pause(1500); await evaluate(`document.querySelector('[data-guide-chapters]')?.scrollIntoView({ block: 'start' }), true`); }],
      ['calendario', async () => { await evaluate(`location.hash = '#panoramica'; true`); await pause(700); await evaluate(`document.querySelector('[data-action="date-picker"]')?.click(), true`); await pause(700); }]
    ];
    for (const width of WIDTHS) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: width < 800 ? 820 : 900, deviceScaleFactor: width <= 430 ? 2 : 1, mobile: width < 768 }); await pause(300); await dismiss();
      for (const [name, open] of VIEWS) {
        if (ONLY && !ONLY.includes(name)) continue;
        await dismiss(); await pause(150);
        if ((await open()) === false) { report.push({ view: name, width, language, skipped: true }); continue; }
        const m = await evaluate(`(() => { const cw = document.documentElement.clientWidth; const wide = [...document.querySelectorAll('.page-wrap *, .menu-panel *')].filter(el => { const r = el.getBoundingClientRect(); return r.width && r.right > cw + 1; }).slice(0, 4).map(el => el.tagName.toLowerCase() + '.' + String(el.className).split(' ').slice(0, 2).join('.')); return { sw: document.documentElement.scrollWidth, cw, wide }; })()`);
        const { data } = await send('Page.captureScreenshot', { format: 'png' });
        await writeFile(`${out}/${name}-${width}-${language}.png`, Buffer.from(data, 'base64'));
        report.push({ view: name, width, language, overflowX: m.sw > m.cw + 1, wide: m.sw > m.cw + 1 ? m.wide : undefined });
      }
    }
  }, { language });
}
await writeFile(`${out}/report.json`, JSON.stringify(report, null, 1));
const over = report.filter(r => r.overflowX).map(r => `${r.view}@${r.width}/${r.language} [${(r.wide ?? []).join(' ')}]`);
console.log(`Screenshot: ${report.filter(r => !r.skipped).length} in ${out}; saltati: ${report.filter(r => r.skipped).length}; con scroll orizzontale: ${over.join(', ') || 'nessuno'}`);
