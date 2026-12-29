// MATRICE DELLE AZIONI (Fase 2.8, misura): tempo dalla pressione al thread libero e al frame disegnato, attività lunghe e latenza clic→frame (Event Timing), per categoria d'azione,
// in Chrome reale su telefono emulato (390×844), a CPU 1× e 4×, con una carriera di 30 settimane. Mediana e p95 di N prove. Ogni azione è preparata (pagina giusta) prima della prova.
// Categorie: navigazione, apertura di pannelli/dialoghi, filtri e ordinamento, azioni di gioco che scrivono nello store. Con --check: p95 del frame disegnato entro 600 ms a CPU 4× (soglia di
// percezione della reattività su telefono modesto) per navigazione, pannelli e filtri.
//   node scripts/measure-action-matrix.mjs [--runs=5] [--json] [--check] [--out=docs/qa/action-latency.json]
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('measure-action-matrix: Chrome non trovato: NON VERIFICATO'); process.exit(0); }
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const RUNS = Number(arg('runs', 5)), OUT = arg('out', null);
const pct = (list, p) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.ceil(s.length * p) - 1))] : 0; };
// [category, label, setup (JS in the page, before each run), selector of the control to press]
const CLOSE = `document.querySelectorAll('[data-menu="continua"],[data-menu-close],[data-dj-close],[data-report-close],[data-confirm-cancel]').forEach(b => { if (b.getBoundingClientRect().width) b.click(); });`;
const NAV = (page, tab = null) => `(async () => { ${CLOSE} const { store } = await import('/src/core/store.js?v=' + window.__v); store.navigate(${JSON.stringify(page)}); await new Promise(r => setTimeout(r, 250)); ${tab ? `document.querySelector('[data-section-tab="${page}"][data-section-tab-value="${tab}"]')?.click(); await new Promise(r => setTimeout(r, 500));` : ''} return true; })()`;
const ACTIONS = [
  ['navigazione', 'Tab Home', NAV('elezioni'), '.mobile-tabbar button:nth-child(1)'],
  ['navigazione', 'Tab Elezioni', NAV('panoramica'), '.mobile-tabbar button:nth-child(2)'],
  ['navigazione', 'Tab Sondaggi', NAV('panoramica'), '.mobile-tabbar button:nth-child(3)'],
  ['navigazione', 'Tab Istituzioni', NAV('panoramica'), '.mobile-tabbar button:nth-child(4)'],
  ['pannelli', 'Menu', NAV('panoramica'), '[data-action="menu"]'],
  ['pannelli', 'Calendario (data in alto)', NAV('panoramica'), '[data-action="date-picker"]'],
  ['navigazione', 'Elezioni → Nazionali', NAV('elezioni'), '[data-section-tab="elezioni"][data-section-tab-value="nazionali"]'],
  ['filtri', 'Nazionali: vincitori 2022', NAV('elezioni', 'nazionali'), '[data-view-filter="nazionali"][data-view-filter-value="2022"]'],
  ['filtri', 'Nazionali: proiezione', NAV('elezioni', 'nazionali'), '[data-view-filter="nazionali"][data-view-filter-value="proiezione"]'],
  ['gioco', 'Salva', NAV('panoramica'), '[data-action="save"]']
];
const report = {};
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, send, version }) => {
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await createCareerInPage({ evaluate, version }, { weeks: 30 });
  await openCareer({ evaluate, goto, waitFor: wait });
  await evaluate(`window.__v = ${JSON.stringify(version)}; localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', sceneMotion: 'off', language: 'it', weeklyReport: 'off' })); document.querySelectorAll('[data-report-close],[data-confirm-cancel]').forEach(b => b.click()); true`);
  const point = selector => evaluate(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }); if (!el) return null; el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const tap = async box => { await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 }); };
  const escape = async () => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); };
  for (const rate of [1, 4]) {
    await send('Emulation.setCPUThrottlingRate', { rate });
    for (const [category, label, setup, selector] of ACTIONS) {
      const first = [], idle = [], busy = [], inp = [];
      for (let run = 0; run < RUNS; run++) {
        await escape(); await evaluate(CLOSE + ' true'); await pause(300);
        await evaluate(setup); await pause(rate > 1 ? 700 : 400);
        await evaluate(`window.__first = 0; window.__idle = 0; window.__busy = 0; window.__inp = 0; window.__t0 = 0; if (!window.__observed) { window.__observed = true; try { new PerformanceObserver(list => { for (const e of list.getEntries()) if (window.__t0 && ['click', 'pointerup', 'mouseup'].includes(e.name)) window.__inp = Math.max(window.__inp, e.duration); }).observe({ type: 'event', durationThreshold: 16, buffered: false }); } catch {}
          try { new PerformanceObserver(list => { for (const e of list.getEntries()) if (window.__t0 && e.startTime >= window.__t0 - 5 && e.startTime <= window.__t0 + 1500) window.__busy += e.duration; }).observe({ type: 'longtask', buffered: false }); } catch {} }
          document.addEventListener('pointerup', () => { window.__t0 = performance.now(); setTimeout(() => { window.__first = performance.now() - window.__t0; requestAnimationFrame(() => requestAnimationFrame(() => { window.__idle = performance.now() - window.__t0; })); }, 0); }, { capture: true, once: true }); true`);
        const box = await point(selector); if (!box) { if (process.env.DBG) console.log('NON TROVATO', label, await evaluate(`JSON.stringify({ dialogs: [...document.querySelectorAll('[role=dialog],dialog[open],.menu-sheet,.menu-panel')].filter(e => e.getBoundingClientRect().width).map(e => e.className).slice(0,3), tab: document.querySelector('.mobile-tabbar') ? 'tabbar' : 'no-tabbar', page: document.querySelector('.page-wrap')?.firstElementChild?.className?.slice(0,60), hasDP: !!document.querySelector('[data-action="date-picker"]') })`)); break; }
        await tap(box); await pause(rate > 1 ? 1600 : 900);
        const t = await evaluate('({ first: window.__first, idle: window.__idle, busy: window.__busy, inp: window.__inp })');
        if (t.first) { first.push(t.first); idle.push(t.idle || t.first); busy.push(t.busy); inp.push(t.inp); }
      }
      const row = report[label] ??= { categoria: category };
      row[`${rate}x`] = first.length ? { prove: first.length, threadLibero_mediana: Math.round(pct(first, 0.5)), frame_mediana: Math.round(pct(idle, 0.5)), frame_p95: Math.round(pct(idle, 0.95)), attivitaLunghe_mediana: Math.round(pct(busy, 0.5)), clicFrame_p95: Math.round(pct(inp, 0.95)) } : 'NON VERIFICATO (controllo non trovato)';
    }
  }
  await send('Emulation.setCPUThrottlingRate', { rate: 1 });
}, { voter: true });
if (OUT) await writeFile(new URL(`../${OUT}`, import.meta.url), `${JSON.stringify(report, null, 1)}\n`);
if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 1));
else for (const [label, row] of Object.entries(report)) console.log(`${label.padEnd(28)} [${row.categoria}] ${['1x', '4x'].map(rate => typeof row[rate] === 'object' ? `${rate}: frame ${row[rate].frame_mediana}/${row[rate].frame_p95} ms (mediana/p95), attività lunghe ${row[rate].attivitaLunghe_mediana} ms` : `${rate}: ${row[rate]}`).join(' | ')}`);
if (process.argv.includes('--check')) for (const [label, row] of Object.entries(report)) if (row.categoria !== 'gioco' && typeof row['4x'] === 'object') assert.ok(row['4x'].frame_p95 <= 600, `${label}: p95 del frame a CPU 4× entro 600 ms (${row['4x'].frame_p95}).`);
process.exit(0);
