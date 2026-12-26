// The change of page, measured in Chrome with a processor four times slower and real presses of the mouse or of the finger (not synthetic clicks), ten times and more on the main routes. Five numbers, kept apart:
//   1 «risposta»: from the press to the first frame painted after it (the pressed button changes at once);
//   2 «pagina»: from the release to the first frame with the new page;
//   3 «completa»: from the release to the last change of the document (lazy modules, late data, folds);
//   4 «fluidità»: frames lost and longest block of the main thread in the first second after the release;
//   5 «server»: time spent waiting for /api in the same second (the career is local: it must be zero).
//   node scripts/measure-navigation.mjs [--view=mobile|desktop] [--rounds=3] [--cpu=4] [--lang=it] [--json=file] [--check]
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: NON ESEGUITO.'); process.exit(0); }
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1] ?? fallback;
const VIEW = arg('view', 'mobile'), ROUNDS = Number(arg('rounds', 3)), CPU = Number(arg('cpu', 4)), LANG = arg('lang', 'it'), CHECK = process.argv.includes('--check');
const pct = (list, p) => { const s = [...list].sort((a, b) => a - b); return Math.round(s[Math.min(s.length - 1, Math.ceil(s.length * p) - 1)]); };
const PROBE = `(() => { if (window.__nav) return true; const N = window.__nav = { run: null, long: [] };
  new PerformanceObserver(list => { for (const e of list.getEntries()) N.long.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
  const painted = done => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => done(performance.now()); c.port2.postMessage(0); });
  addEventListener('pointerdown', e => { const r = N.run; if (!r) return; r.down = e.timeStamp; painted(t => { r.press = t - r.down; r.felt = Boolean(document.querySelector('button:active, a:active, .is-pressed')); }); }, true);
  addEventListener('pointerup', e => { const r = N.run; if (!r) return; r.up = e.timeStamp; r.old = document.querySelector('.page-wrap'); r.oldText = r.old?.textContent.slice(0, 400); let last = performance.now();
    const step = () => { const now = performance.now(); if (now - r.up < 1000) r.frames.push(now - last); last = now;
      if (r.page === null) { const w = document.querySelector('.page-wrap'); if (w && (w !== r.old || w.textContent.slice(0, 400) !== r.oldText) && w.childElementCount && !/^\\s*Caricamento/.test(w.textContent)) { r.page = -1; const c = new MessageChannel(); c.port1.onmessage = () => { if (r.page === -1) r.page = performance.now() - r.up; }; c.port2.postMessage(0); } else if (r.page === -1) r.page = now - r.up; if (r.page > 0) { /* shown: the frame that holds it is over (the next one has begun, or the browser is free again) */ } else if (w && !w.textContent.trim()) r.blank++; }
      if (now - r.up < 2400) requestAnimationFrame(step); }; requestAnimationFrame(step); }, true);
  new MutationObserver(list => { const r = N.run; if (r?.up && list.some(m => [...m.addedNodes, ...m.removedNodes].some(n => n.nodeType === 1))) { r.last = performance.now() - r.up; r.muts++; } }).observe(document.body, { childList: true, subtree: true });
  return true; })()`;
const rows = [], started = Date.now();
await withBrowser(async ({ evaluate, send, viewport, goto, waitFor, pause, errors, version }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 30, onboarding: true });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: '${LANG}', newsPopup: 'off', sceneMotion: 'off' })); true`);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  if (VIEW === 'mobile') { await viewport(390, 844); await send('Emulation.setTouchEmulationEnabled', { enabled: true }); } else await viewport(1280, 860, false);
  await openCareer({ evaluate, goto, waitFor }); await pause(2500);
  await evaluate(`(() => { for (const s of ['[data-tutorial-skip]', '[data-notice-close]', '.toast-close']) document.querySelector(s)?.click(); return true; })()`); await evaluate(PROBE);
  // the windows the career opens by itself (the outcome of a vote, a report) are closed: they are not the subject here
  for (let n = 0; n < 8; n++) { const open = await evaluate(`(() => { const o = document.querySelector('[data-outcome-overlay], .report-backdrop, [data-protest-overlay]'); if (!o) return false; [...o.querySelectorAll('button')].at(-1)?.click(); return true; })()`); if (!open) break; await pause(500); }
  await send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const bar = VIEW === 'mobile' ? '.mobile-tabbar [data-nav]' : '.main-nav .nav-section > .nav-item[data-nav]';
  if (arg('trace')) {   // the work of the browser for one press, in order: what, when it starts, how long, on how many elements
    const events = []; let done; const over = new Promise(r => { done = r; }); send.onEvent = d => { if (d.method === 'Tracing.dataCollected') { events.push(...d.params.value); return true; } if (d.method === 'Tracing.tracingComplete') { done(); return true; } return false; };
    await evaluate(`(() => { [...document.querySelectorAll('${bar}')].find(e => e.textContent.trim() === '${arg('from', 'Elezioni')}').click(); return true; })()`); await pause(3000);
    await send('Tracing.start', { categories: `devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.stack${arg('why') ? ',disabled-by-default-devtools.timeline.invalidationTracking' : ''}`, transferMode: 'ReportEvents' });
    const at = await evaluate(`(() => { const r = [...document.querySelectorAll('${bar}')].find(e => e.textContent.trim() === '${arg('trace')}').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    if (VIEW === 'mobile') { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); await pause(70); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else for (const type of ['mousePressed', 'mouseReleased']) { await send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 }); await pause(70); }
    await pause(1500); await send('Tracing.end'); await over;
    const t0 = events.find(e => e.name === 'EventDispatch' && /up|end/.test(e.args?.data?.type ?? ''))?.ts ?? 0;
    for (const e of events.filter(e => e.ph === 'X' && (e.dur > 4000 || e.name === 'Commit') && e.ts >= t0 - 1000 && !/^(RunTask|v8\.)/.test(e.name)).sort((a, b) => a.ts - b.ts).slice(0, 46)) console.log(String(Math.round((e.ts - t0) / 1000)).padStart(5), String(Math.round(e.dur / 1000)).padStart(4), e.name, e.args?.elementCount ?? e.args?.beginData?.dirtyObjects ?? e.args?.data?.type ?? '', e.args?.beginData?.totalObjects ?? '', (e.args?.beginData?.stackTrace ?? e.args?.data?.stackTrace ?? []).slice(0, 2).map(f => `${f.functionName}:${f.lineNumber}`).join('<'));
    if (arg('why')) { const seen = {}; for (const e of events.filter(e => /Invalidat|ScheduleStyle/.test(e.name) && e.ts > t0 + Number(arg('why')) * 1000)) { const d = e.args?.data ?? {}, k = `${Math.round((e.ts - t0) / 1000)} ${e.name} ${d.reason ?? ''} ${d.extraData ?? ''} ${d.nodeName ?? ''} ${d.changedClass ?? d.changedAttribute ?? d.changedId ?? ''} ${(d.stackTrace ?? []).slice(0, 3).map(f => f.functionName + ':' + f.lineNumber).join('<')}`; seen[k] = (seen[k] ?? 0) + 1; } console.log(Object.entries(seen).slice(0, 24).map(([k, n]) => `${n}× ${k}`).join('\n')); }
    process.exit(0);
  }
  if (arg('profile')) {   // where the time goes: functions of the game (own time) and the phases of the browser, for one press on the tab with that name
    const at = await evaluate(`(() => { const el = [...document.querySelectorAll('${bar}')].find(e => e.textContent.trim() === '${arg('from', 'Elezioni')}'); el.click(); return true; })()`); await pause(3000);
    await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 500 }); const before = await send('Performance.enable').then(() => send('Performance.getMetrics')); await send('Profiler.start');
    await evaluate(`(() => { [...document.querySelectorAll('${bar}')].find(e => e.textContent.trim() === '${arg('profile')}').click(); return true; })()`); await pause(2000);
    const { profile } = await send('Profiler.stop'), after = await send('Performance.getMetrics'); const val = (m, k) => m.metrics.find(x => x.name === k).value;
    for (const k of ['ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration', 'TaskDuration', 'LayoutCount', 'RecalcStyleCount']) console.log(k, Math.round((val(after, k) - val(before, k)) * (/Count/.test(k) ? 1 : 1000)));
    const byId = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    const own = {}, total = {}; profile.samples.forEach((id, i) => { const ms = profile.timeDeltas[i] / 1000, seen = new Set(); let first = true; for (let n = id; n; n = parent.get(n)) { const f = byId.get(n).callFrame, k = `${f.functionName || '·'} ${f.url.split('/').pop().split('?')[0]}:${f.lineNumber + 1}`; if (first) { own[k] = (own[k] ?? 0) + ms; first = false; } if (!seen.has(k)) { seen.add(k); total[k] = (total[k] ?? 0) + ms; } } });
    const top = (o, n) => Object.entries(o).filter(([k]) => !/^\((idle|program|root)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0)} ${k}`).join('\n'); console.log('— tempo proprio\n' + top(own, 16) + '\n— tempo totale\n' + top(total, 45)); process.exit(0);
  }
  const routes = await evaluate(`[...document.querySelectorAll('${bar}')].map((el, i) => i)`);
  for (let round = 0; round < ROUNDS; round++) for (const i of [...routes.slice(1), 0]) {
    const at = await evaluate(`(() => { const el = document.querySelectorAll('${bar}')[${i}]; if (!el) return null; const r = el.getBoundingClientRect(); window.__nav.long = []; window.__nav.run = { frames: [], page: null, last: 0, muts: 0, blank: 0 }; return { x: r.x + r.width / 2, y: r.y + r.height / 2, name: el.textContent.trim() }; })()`);
    if (!at) continue;
    if (VIEW === 'mobile') { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y }] }); await pause(70); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) { await send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); if (type === 'mousePressed') await pause(70); }
    await pause(2500);
    const r = await evaluate(`(() => { const r = window.__nav.run; const api = performance.getEntriesByType('resource').filter(e => /\\/api\\//.test(e.name) && e.startTime >= r.up && e.startTime < r.up + 1000); return { press: r.press, felt: r.felt, page: r.page, last: r.last, muts: r.muts, blank: r.blank, lost: r.frames.reduce((n, d) => n + Math.max(0, Math.round(d / 16.7) - 1), 0), block: Math.max(0, ...window.__nav.long.filter(l => l[0] >= r.down - 5).map(l => l[1])), api: api.reduce((n, e) => n + e.duration, 0), nodes: document.querySelectorAll('*').length }; })()`);
    rows.push({ name: at.name, round, ...r });
  }
  assert.deepEqual(errors, [], 'nessun errore JavaScript');
});
const out = {}; for (const name of [...new Set(rows.map(r => r.name))]) { const mine = rows.filter(r => r.name === name); out[name] = { n: mine.length, risposta: pct(mine.map(r => r.press ?? 0), .5), pagina: pct(mine.map(r => r.page ?? 9999), .5), completa: pct(mine.map(r => r.last), .5), persi: pct(mine.map(r => r.lost), .5), blocco: pct(mine.map(r => r.block), .5), nodi: mine.at(-1).nodes }; }
console.table(out);
const all = key => rows.map(r => r[key] ?? 9999), total = { navigazioni: rows.length, risposta: [pct(all('press'), .5), pct(all('press'), .95)], pagina: [pct(all('page'), .5), pct(all('page'), .95)], completa: [pct(all('last'), .5), pct(all('last'), .95)], persi: [pct(all('lost'), .5), pct(all('lost'), .95)], blocco: [pct(all('block'), .5), pct(all('block'), .95)], server: pct(all('api'), .95), vuote: rows.reduce((n, r) => n + r.blank, 0), sentita: rows.filter(r => r.felt).length };
console.log(`${VIEW}, CPU ${CPU}×, ${LANG} — p50/p95 in ms: ${JSON.stringify(total)}`);
if (arg('json')) writeFileSync(arg('json'), JSON.stringify({ rows, out, total, tookMs: Date.now() - started }));
if (CHECK) { assert.ok(rows.length >= 10, 'almeno dieci navigazioni'); assert.equal(total.vuote, 0, 'nessuna schermata vuota'); assert.equal(total.server, 0, 'la carriera non aspetta il server'); assert.ok(total.risposta[1] <= 120, `risposta al tocco p95 ${total.risposta[1]} ms`); assert.ok(total.pagina[1] <= 700, `pagina p95 ${total.pagina[1]} ms`); }
process.exit(0);
