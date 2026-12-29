// MEASUREMENT (not a pass/fail check): response time of the main buttons of a phone-sized screen in real Chrome, at 1× and with the CPU slowed down (a phone is several times slower):
// ms from the pointer press to the first change of the page (feedback) and to the main thread being idle again (page drawn). node scripts/measure-main-buttons.mjs [--runs=5] [--throttle=4] [--json]
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('measure-main-buttons: Chrome non trovato'); process.exit(0); }
const arg = (name, fallback) => Number(process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1] ?? fallback);
const RUNS = arg('runs', 5), THROTTLE = arg('throttle', 4), AS_JSON = process.argv.includes('--json');
const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;
const BUTTONS = [
  ['Tab Home', '.mobile-tabbar button:nth-child(1)'], ['Tab Elezioni', '.mobile-tabbar button:nth-child(2)'], ['Tab Sondaggi', '.mobile-tabbar button:nth-child(3)'],
  ['Tab Istituzioni', '.mobile-tabbar button:nth-child(4)'], ['Tab Altro', '.mobile-tabbar button:nth-child(5)'],
  ['Menu', '[data-action="menu"]'], ['Salva', '[data-action="save"], [data-menu-action="save-slot"]']
];
const ONLY = process.argv.find(item => item.startsWith('--only='))?.split('=')[1];
const report = {};
await withBrowser(async browser => {
  const { evaluate, goto, waitFor: wait, pause, send, version } = browser;
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await createCareerInPage({ evaluate, version }, { weeks: 30 });
  await openCareer({ evaluate, goto, waitFor: wait });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', sceneMotion: 'off', language: 'it', weeklyReport: 'on' })); document.querySelectorAll('[data-report-close],[data-confirm=cancel]').forEach(b => b.click()); true`);
  const point = selector => evaluate(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(e => e.getBoundingClientRect().width > 0); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  const tap = async box => { await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 }); };
  const settle = async () => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); return evaluate(`document.querySelectorAll('[data-outcome-dismiss],[data-news-popup-close],[data-report-close],[data-confirm=cancel],[data-menu-close],.menu-popup-x').forEach(b => b.click()), true`); };
  for (const rate of [1, THROTTLE]) {
    await send('Emulation.setCPUThrottlingRate', { rate });
    for (const [label, selector] of BUTTONS.filter(([name]) => !ONLY || name === ONLY)) {
      const first = [], idle = [], busy = [], inp = [];
      for (let run = 0; run < RUNS; run++) {
        await settle(); await pause(700);
        await evaluate(`window.__first = 0; window.__idle = 0; window.__busy = 0; window.__inp = 0; try { new PerformanceObserver(list => { for (const e of list.getEntries()) if (['click', 'pointerup', 'mouseup'].includes(e.name)) window.__inp = Math.max(window.__inp, e.duration); }).observe({ type: 'event', durationThreshold: 16, buffered: false }); } catch {}
          try { new PerformanceObserver(list => { for (const e of list.getEntries()) if (window.__t0 && e.startTime >= window.__t0 - 5) window.__busy += e.duration; }).observe({ type: 'longtask', buffered: false }); } catch {}
          document.addEventListener('pointerup', () => { window.__t0 = performance.now(); setTimeout(() => { window.__first = performance.now() - window.__t0; requestAnimationFrame(() => requestAnimationFrame(() => { window.__idle = performance.now() - window.__t0; })); }, 0); }, { capture: true, once: true }); true`);
        const box = await point(selector); if (!box) break;
        await tap(box); await pause(rate > 1 ? 1500 : 900);
        const t = await evaluate('({ first: window.__first, idle: window.__idle, busy: window.__busy, inp: window.__inp })');
        if (process.env.DBG) console.log(label, JSON.stringify(box), await evaluate(`(() => { const e = document.elementFromPoint(${box.x}, ${box.y}); return e ? e.tagName + '.' + String(e.className).slice(0,40) + ' ' + location.hash : 'none'; })()`));
        if (t.first) { first.push(t.first); idle.push(t.idle || t.first); busy.push(t.busy); inp.push(t.inp); }
      }
      if (first.length) (report[label] ??= {})[`${rate}x`] = { feedbackMs: Math.round(median(first)), drawnMs: Math.round(median(idle)), longTaskMs: Math.round(median(busy)), inpMs: Math.round(median(inp)) };
    }
  }
}, { voter: true });
if (AS_JSON) console.log(JSON.stringify(report, null, 1));
else for (const [label, rates] of Object.entries(report)) console.log(`${label.padEnd(16)} ${Object.entries(rates).map(([rate, v]) => `${rate}: thread libero dopo ${v.feedbackMs} ms, frame ${v.drawnMs} ms, attività lunghe ${v.longTaskMs} ms, latenza clic→frame ${v.inpMs} ms`).join(' | ')}`);
process.exit(0);
