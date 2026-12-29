// MEASUREMENT (not a pass/fail check): where the time of «Chiudi settimana» and of «Continua» of the weekly report goes, in real Chrome, with the CPU profiler of DevTools.
//   node scripts/measure-weekly-buttons.mjs [--weeks=30] [--runs=5] [--json]
// For each action it reports: ms from the click until the page answers (busy mark / notice, or the report gone), ms until the main thread is idle again, and the INCLUSIVE time (profiler) of
// the simulation (advanceTurnInner → advance), persistence (persist, storage.save, JSON/compress), emit (listeners) and rendering (render, renderFrame, innerHTML, layout/style).
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('measure-weekly-buttons: Chrome non trovato'); process.exit(0); }
const arg = (name, fallback) => Number(process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1] ?? fallback);
const WEEKS = arg('weeks', 30), RUNS = arg('runs', 5), THROTTLE = arg('throttle', 1), AS_JSON = process.argv.includes('--json');
const GROUPS = {
  simulation: ['advanceTurnInner', 'advance', 'advanceDays', 'advanceWeek', 'runWeek', 'simulateWeek'],
  persistence: ['persist', 'save', 'saveState', 'archiveHistory', 'compressText', 'compress', 'recordTimeline', 'jsonClone', 'deepCopy', 'JSON.stringify', 'stringify'],
  emit: ['emit'],
  rendering: ['render', 'renderFrame', 'renderWeeklyReport', 'renderWeeklyPaper', '(program)', 'Layout', 'UpdateLayoutTree', 'Paint']
};
const median = list => { const sorted = [...list].sort((a, b) => a - b); return sorted[Math.floor(sorted.length / 2)] ?? 0; };
await withBrowser(async browser => {
  const { evaluate, goto, waitFor: wait, pause, send, version } = browser;
  await createCareerInPage({ evaluate, version }, { weeks: WEEKS });
  await openCareer({ evaluate, goto, waitFor: wait });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', sceneMotion: 'off', language: 'it', weeklyReport: 'on', weeksPerTurn: 1 })); true`);
  await goto(); await wait(() => evaluate('Boolean(document.querySelector("[data-menu=continua]"))')); await evaluate('document.querySelector("[data-menu=continua]").click(), true'); await wait(() => evaluate('Boolean(document.querySelector("[data-action=advance]"))'));
  await send('Profiler.enable');
  if (THROTTLE > 1) await send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });   // a phone is several times slower than this computer
  const profileOf = async action => {
    await send('Profiler.setSamplingInterval', { interval: 200 });
    await send('Profiler.start');
    const result = await action();
    const { profile } = await send('Profiler.stop');
    return { result, ...summarise(profile) };
  };
  const summarise = profile => {
    const byId = new Map(profile.nodes.map(node => [node.id, node]));
    const parent = new Map(); for (const node of profile.nodes) for (const child of node.children ?? []) parent.set(child, node.id);
    const self = new Map(); const dt = profile.timeDeltas;
    profile.samples.forEach((id, index) => self.set(id, (self.get(id) ?? 0) + (dt[index] ?? 0)));
    const out = {}; let total = 0; for (const value of self.values()) total += value;
    for (const [group, names] of Object.entries(GROUPS)) {
      let sum = 0;
      for (const [id, time] of self) {
        // inclusive time: a sample counts once for the group if ANY ancestor (or itself) is in the group
        let node = id, hit = false;
        while (node !== undefined) { const name = byId.get(node)?.callFrame.functionName || '(anonymous)'; if (names.includes(name)) { hit = true; break; } node = parent.get(node); }
        if (hit) sum += time;
      }
      out[group] = sum / 1000;
    }
    const top = new Map(); for (const [id, time] of self) { const frame = byId.get(id).callFrame; const key = `${frame.functionName || '(anonymous)'} ${frame.url.split('/').slice(-2).join('/')}:${frame.lineNumber + 1}`; top.set(key, (top.get(key) ?? 0) + time); }
    out.total = total / 1000; out.top = [...top].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, time]) => `${(time / 1000).toFixed(1)} ms ${name}`);
    return out;
  };
  const idle = async () => { await evaluate('new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)))'); };
  const rows = { close: [], continua: [] };
  for (let run = 0; run < RUNS; run++) {
    // «Chiudi settimana»
    await evaluate(`document.querySelectorAll('[data-report-close]').forEach(b => b.click()); true`); await pause(600);
    const close = await profileOf(async () => {
      const t = await evaluate(`new Promise(resolve => { const button = document.querySelector('[data-action="advance"]'); const t0 = performance.now(); button.click(); const feedback = performance.now() - t0; const poll = () => { if (document.querySelector('.report-backdrop')) { requestAnimationFrame(() => resolve({ feedback, toReport: performance.now() - t0 })); } else if (performance.now() - t0 > 8000) resolve({ feedback, toReport: null }); else setTimeout(poll, 4); }; poll(); })`);
      return t;
    });
    rows.close.push({ ...close.result, ...close, result: undefined });
    await pause(500);
    // «Continua»
    const cont = await profileOf(async () => evaluate(`new Promise(resolve => { const button = document.querySelector('[data-report-close]'); if (!button) return resolve({ toGone: null }); const t0 = performance.now(); button.click(); const poll = () => { if (!document.querySelector('.report-backdrop')) { requestAnimationFrame(() => resolve({ toGone: performance.now() - t0 })); } else if (performance.now() - t0 > 8000) resolve({ toGone: null }); else setTimeout(poll, 2); }; poll(); })`));
    rows.continua.push({ ...cont.result, ...cont, result: undefined });
    await idle(); await pause(1700);   // the delayed prompts (review, reminder) run after 600 / 1500 ms: let them pass
  }
  const fmt = value => (value == null ? 'n/d' : `${value.toFixed(0)} ms`);
  const summary = {
    weeks: WEEKS, runs: RUNS,
    close: { feedbackMs: median(rows.close.map(r => r.feedback)), toReportMs: median(rows.close.map(r => r.toReport)), simulationMs: median(rows.close.map(r => r.simulation)), persistenceMs: median(rows.close.map(r => r.persistence)), emitMs: median(rows.close.map(r => r.emit)), renderingMs: median(rows.close.map(r => r.rendering)), cpuMs: median(rows.close.map(r => r.total)), top: rows.close.at(-1).top },
    continua: { toGoneMs: median(rows.continua.map(r => r.toGone)), persistenceMs: median(rows.continua.map(r => r.persistence)), emitMs: median(rows.continua.map(r => r.emit)), renderingMs: median(rows.continua.map(r => r.rendering)), cpuMs: median(rows.continua.map(r => r.total)), top: rows.continua.at(-1).top }
  };
  if (AS_JSON) console.log(JSON.stringify(summary, null, 1));
  else {
    console.log(`Carriera di ${WEEKS} settimane, ${RUNS} prove (mediana)${THROTTLE > 1 ? `, CPU rallentata ${THROTTLE}×` : ''}`);
    console.log(`«Chiudi settimana»: riscontro al click ${fmt(summary.close.feedbackMs)}; fino alla rassegna disegnata ${fmt(summary.close.toReportMs)}; CPU ${fmt(summary.close.cpuMs)} = simulazione ${fmt(summary.close.simulationMs)} · persistenza ${fmt(summary.close.persistenceMs)} · emit ${fmt(summary.close.emitMs)} · rendering ${fmt(summary.close.renderingMs)}`);
    console.log(`«Continua»: fino alla rassegna chiusa e disegnata ${fmt(summary.continua.toGoneMs)}; CPU ${fmt(summary.continua.cpuMs)} (persistenza ${fmt(summary.continua.persistenceMs)} · emit ${fmt(summary.continua.emitMs)} · rendering ${fmt(summary.continua.renderingMs)})`);
    console.log('Funzioni più costose in «Chiudi settimana»:\n  ' + summary.close.top.join('\n  '));
    console.log('Funzioni più costose in «Continua»:\n  ' + summary.continua.top.join('\n  '));
  }
});
process.exit(0);
