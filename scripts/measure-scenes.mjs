// The animated scenes measured in real Chrome on a phone screen, one by one: time from the tap to the stage on screen, pictures and code downloaded for it, frames per second, frame time (median, 95th percentile,
// longest), main-thread rendering work, memory and DOM left after leaving, an interruption in the middle (page hidden, then left while it moves) and the three motion settings, at normal speed and with the CPU 4× slower.
// Nothing is switched off to look faster. Run: node scripts/measure-scenes.mjs [--out=<file.json>] [--check]   (the numbers are those of the computer that runs it: a slowed CPU is not a phone)
import assert from 'node:assert/strict'; import { writeFileSync } from 'node:fs';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Misura delle scene: Chrome non disponibile (SKIPPED).'); process.exit(0); }
const SCENES = { cittadini: "await store.startActivityScene('cittadini', {})", intervista: "await store.startActivityScene('intervista', {})", comizio: 'store.startRallyScene()' };
const only = process.argv.find(item => item.startsWith('--scene='))?.slice(8); if (only) for (const name of Object.keys(SCENES)) if (name !== only) delete SCENES[name];
const rows = [], leaks = [], cuts = [];
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, send, version }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', onboarding: true, extra: '' }); await openCareer({ evaluate, goto, waitFor: wait });
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await send('Performance.enable');
  const S = body => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${body} })()`);
  const metrics = async () => Object.fromEntries((await send('Performance.getMetrics')).metrics.map(item => [item.name, item.value]));
  const leave = () => S(`try { store.sceneAbandon(); } catch {} store.navigate('panoramica'); store.getState().game.week.ap = 6; store.getState().game.week.activityUses = {}; store.getState().game.resources.funds = 90000; if (store.getState().game.finance?.personal) store.getState().game.finance.personal.balance = 90000; return true;`);
  const motion = value => leave().then(() => pause(700)).then(() => evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', language: 'it', weeklyReport: 'off', sceneMotion: ${JSON.stringify(value)} })); true`)).then(() => openCareer({ evaluate, goto, waitFor: wait })).then(() => pause(500));   // (the page is opened again: the setting is read at the start, and the first entry downloads what it needs)
  const enter = call => S(`const before = performance.getEntriesByType('resource').length, from = performance.now(); try { ${call}; } catch (error) { return { error: error.message }; }
    const shown = await new Promise(done => { const look = () => document.querySelector('.scene .st-svg, .scene-stage') ? requestAnimationFrame(() => done(performance.now() - from)) : performance.now() - from > 9000 ? done(null) : requestAnimationFrame(look); look(); });
    await Promise.all([...document.images].filter(img => !img.complete).map(img => new Promise(done => { img.onload = img.onerror = done; setTimeout(done, 4000); })));
    const loaded = performance.getEntriesByType('resource').slice(before); return { shown, ready: performance.now() - from, files: loaded.length, kb: loaded.reduce((sum, item) => sum + (item.encodedBodySize || 0), 0) / 1024 };`);
  const frames = ms => evaluate(`new Promise(done => { const t = []; let last = performance.now(); const start = last; const tick = now => { t.push(now - last); last = now; if (now - start < ${ms}) requestAnimationFrame(tick); else { t.shift(); const s = [...t].sort((a, b) => a - b); done({ fps: t.length * 1000 / t.reduce((a, b) => a + b, 0), mid: s[s.length >> 1], p95: s[Math.floor(s.length * 0.95)], max: s.at(-1), long: t.filter(x => x > 50).length, moving: document.getAnimations().filter(a => a.playState === 'running' && a.effect?.target?.closest?.('.scene') && a.effect.getComputedTiming().iterations === Infinity).length }); } }; requestAnimationFrame(tick); })`);
  const heap = async () => { await send('HeapProfiler.collectGarbage'); const m = await metrics(); return { mb: m.JSHeapUsedSize / 1048576, nodes: m.Nodes, listeners: m.JSEventListeners }; };
  for (const [name, call] of Object.entries(SCENES)) {
    for (const mode of ['full', 'reduced', 'off']) { await motion(mode); for (const slow of [1, 4]) {
      await leave(); await pause(300); await send('Emulation.setCPUThrottlingRate', { rate: slow });
      const come = await enter(call); assert.ok(!come.error && come.shown !== null, `${name}: ${come.error ?? 'il palco non compare'}`); await pause(900);
      const a = await metrics(), f = await frames(3500), b = await metrics(); await send('Emulation.setCPUThrottlingRate', { rate: 1 });
      rows.push({ scena: name, movimento: mode, cpu: `${slow}×`, 'ingresso ms': Math.round(come.shown), 'pronta ms': Math.round(come.ready), file: come.files, KB: Math.round(come.kb), fps: +f.fps.toFixed(1), 'fotogramma ms': +f.mid.toFixed(1), 'p95 ms': +f.p95.toFixed(1), 'max ms': +f.max.toFixed(1), 'oltre 50 ms': f.long, 'animazioni': f.moving, 'lavoro ms/s': Math.round((b.TaskDuration - a.TaskDuration) * 1000 / 3.5), 'disegno ms/s': Math.round((b.LayoutDuration + b.RecalcStyleDuration - a.LayoutDuration - a.RecalcStyleDuration) * 1000 / 3.5) });
    } }
    // left while it moves: the page goes on, nothing keeps running for a stage that is gone
    const again = async () => { const come = await enter(call); assert.ok(!come.error && come.shown !== null, `${name}: ${come.error ?? 'il palco non compare'}`); };
    await motion('full'); await leave(); await again(); await pause(250); await evaluate(`Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); true`); await pause(400);
    await evaluate(`delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); true`); await pause(250); const back = await frames(800); await leave(); await pause(500);
    cuts.push({ scena: name, 'riprende': back.moving > 0, 'palco rimasto': await evaluate(`Boolean(document.querySelector('.scene .st-svg'))`), pagina: await evaluate(`Boolean(document.querySelector('.app-shell'))`) });
    // ten times in and out: the memory comes back
    const first = await heap(); for (let turn = 0; turn < 10; turn += 1) { await again(); await pause(120); await leave(); await pause(80); } const last = await heap();
    leaks.push({ scena: name, 'MB prima': +first.mb.toFixed(1), 'MB dopo 10 volte': +last.mb.toFixed(1), 'nodi prima': first.nodes, 'nodi dopo': last.nodes, 'ascoltatori prima': first.listeners, 'ascoltatori dopo': last.listeners });
  }
}, { language: 'it' });
console.table(rows); console.table(cuts); console.table(leaks);
const out = process.argv.find(item => item.startsWith('--out='))?.slice(6); if (out) writeFileSync(out, JSON.stringify({ at: new Date().toISOString(), rows, cuts, leaks }, null, 1));
if (process.argv.includes('--check')) {
  for (const row of rows) { assert.ok(row.fps >= (row.cpu === '1×' ? 50 : 24), `${row.scena}, ${row.movimento}, CPU ${row.cpu}: ${row.fps} fps`); if (row.movimento === 'off') assert.equal(row.animazioni, 0, `${row.scena}: con il movimento spento niente si muove`); }
  for (const cut of cuts) assert.ok(!cut['palco rimasto'] && cut.pagina, `${cut.scena}: uscita a metà`);
  for (const leak of leaks) assert.ok(leak['MB dopo 10 volte'] - leak['MB prima'] < 12, `${leak.scena}: memoria che cresce`);
  console.log('Scene misurate: fluidità, uscita a metà, memoria e movimento ridotto a posto.');
}
