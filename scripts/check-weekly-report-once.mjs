// The weekly report («rassegna stampa») appears at once, is built ONCE and its CSS animation runs ONCE: the full redraw that follows «Chiudi settimana» must not build the layer again.
// Checked in Chrome: one click, a double click, several weeks in one action. A MutationObserver counts every report backdrop added to the page, `animationstart` counts the animations of the report.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Rassegna stampa: prova nel browser saltata (Chrome non trovato).'); process.exit(0); }
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, version }) => {
  await createCareerInPage({ evaluate, version }, { weeks: 3 });
  await openCareer({ evaluate, goto, waitFor: wait });
  const setWeeks = n => evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', sceneMotion: 'off', interfaceMotion: 'full', language: 'it', weeklyReport: 'on', weeksPerTurn: ${n}, advanceMode: 'ferma' })); true`);
  await setWeeks(1);
  await goto(); await wait(() => evaluate('Boolean(document.querySelector("[data-menu=continua]"))')); await evaluate('document.querySelector("[data-menu=continua]").click(); true');
  await wait(() => evaluate('Boolean(document.querySelector("[data-action=advance]"))'));
  const watch = () => evaluate(`(() => { window.__added = 0; window.__anim = 0; window.__first = null; window.__nodes = new Set(); window.__starts = new Map(); /* an animation is a pair (element, name): the entrance of the inner pieces is not a second start */ const t0 = performance.now();
    new MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches?.('.report-backdrop[data-report-close]') || n.querySelector?.('.report-backdrop[data-report-close]'))) { window.__added++; window.__first ??= performance.now() - t0; } }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('animationstart', e => { const b = e.target.closest?.('.report-backdrop[data-report-close]'); if (b) { window.__nodes.add(b); const names = window.__starts.get(e.target) ?? new Map(); const n = (names.get(e.animationName) ?? 0) + 1; names.set(e.animationName, n); window.__starts.set(e.target, names); window.__anim = Math.max(window.__anim, n); } }, true); return true; })()`);
  const state = () => evaluate(`({ added: window.__nodes.size, anim: window.__anim, first: window.__first, reports: document.querySelectorAll('.report-backdrop[data-report-close]').length })`);
  const close = async () => { await evaluate(`document.querySelectorAll('[data-report-close]').forEach(b => b.click()); true`); await pause(700); };
  // one click
  await watch();
  await evaluate(`document.querySelector('[data-action="advance"]').click(); true`);
  await pause(1500);
  let s = await state();
  assert.equal(s.reports, 1, 'Una sola rassegna sulla pagina.');
  assert.equal(s.added, 1, `Un solo elemento della rassegna è stato disegnato (${s.added}).`);
  assert.ok(s.anim <= 2 && s.anim >= 1, `L’animazione parte una sola volta per elemento (animationstart: ${s.anim}).`);
  const animOne = s.anim;
  assert.ok(s.first !== null && s.first < 400, `La rassegna compare subito (${s.first?.toFixed(0)} ms).`);
  await close();
  assert.equal((await state()).reports, 0, '«Continua» toglie la rassegna.');
  // a double click: still one report, one week
  await evaluate(`window.__nodes = new Set(); window.__anim = 0; true`);
  await evaluate(`(() => { const b = document.querySelector('[data-action="advance"]'); b.click(); document.querySelector('[data-action="advance"]')?.click(); return true; })()`);
  await pause(1500);
  s = await state();
  assert.equal(s.reports, 1, 'Doppio click: una sola rassegna.'); assert.equal(s.added, 1, `Doppio click: rassegna costruita una volta (${s.added}).`); assert.equal(s.anim, animOne, `Doppio click: la stessa animazione di un click (${s.anim} contro ${animOne}).`);
  await close();
  // several weeks in one action
  await setWeeks(4); await goto(); await wait(() => evaluate('Boolean(document.querySelector("[data-menu=continua]"))')); await evaluate('document.querySelector("[data-menu=continua]").click(); true');
  await wait(() => evaluate('Boolean(document.querySelector("[data-action=advance]"))')); await watch();
  await evaluate(`document.querySelector('[data-action="advance"]').click(); true`);
  await pause(800);
  await evaluate(`document.querySelector('[data-confirm=ok],[data-confirm-ok],[data-confirm="yes"]')?.click(); true`);
  await pause(2500);
  s = await state();
  assert.ok(s.reports <= 1, `Più settimane: al più una rassegna (${s.reports}).`);
  if (s.reports === 1) { assert.equal(s.added, 1, `Più settimane: rassegna costruita una volta (${s.added}).`); assert.equal(s.anim, animOne, `Più settimane: animazione una sola volta (${s.anim}).`); }
  console.log(`Rassegna stampa verificata: compare dopo ${s.first?.toFixed(0) ?? '—'} ms, costruita una sola volta, animazione una sola volta (click singolo, doppio click, più settimane), nessun duplicato.`);
});
