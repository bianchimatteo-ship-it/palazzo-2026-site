// The entrances of the interface belong to what appears: a redraw of the same page plays nothing again, another page or another week does; no light that never stops; «Ridotte» and «Disattivate» stay still. Every page of a career.
import assert from 'node:assert/strict';
import { createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
let checks = 0; const report = [];
await withBrowser(async ({ evaluate, goto, waitFor, pause, viewport, version, errors }) => {
  await viewport(1280, 900); await createCareerInPage({ evaluate, version }, { level: 'deputato', onboarding: true, extra: 'store.advance(7);' });
  await evaluate(`import('/src/core/settings.js?v=${version}').then(m => { m.saveSetting('interfaceMotion', 'full'); return true; })`); await openCareer({ evaluate, goto, waitFor });
  assert.equal(await evaluate('document.documentElement.dataset.uiMotion'), 'full', 'Animazioni complete.');
  const running = `document.getAnimations().filter(a => a.animationName && a.playState === 'running' && !/^xmas/.test(a.animationName)).map(a => a.animationName + (a.effect.getComputedTiming().iterations === Infinity ? '∞' : ''))`;
  const redraw = () => evaluate(`(async () => { dispatchEvent(new Event('politicando:season-art')); await new Promise(r => requestAnimationFrame(() => r())); return ${running}; })()`);
  const pages = await evaluate(`[...new Set([...document.querySelectorAll('[data-nav]')].map(e => e.dataset.nav))].filter(p => p !== 'multiplayer')`); let entered = 0;
  for (const page of pages) {
    await evaluate(`document.querySelectorAll('[data-news-popup-close],[data-outcome-dismiss],[data-report-close]').forEach(e => e.click()); location.hash = '#${page}'; true`); await pause(120); if ((await evaluate(running)).length) entered++; await pause(1000);
    assert.deepEqual((await evaluate(running)).filter(name => name.includes('∞')), [], `${page}: nessuna luce senza fine.`); const again = await redraw(); assert.deepEqual(again, [], `${page}: un ridisegno non ripete le entrate.`); checks += 2;
  }
  assert.ok(entered > pages.length / 2, `Le pagine nuove entrano con un movimento (${entered} su ${pages.length}).`);
  // a panel opened by hand still moves
  await evaluate(`location.hash = '#finanze'; true`); await pause(1200); assert.ok(await evaluate(`(async () => { const d = [...document.querySelectorAll('.page-wrap details:not([open])')].find(e => e.offsetParent); if (!d) return true; d.open = true; await new Promise(r => requestAnimationFrame(() => r())); return d.getAnimations({ subtree: true }).some(a => a.playState === 'running'); })()`), 'Un pannello aperto a mano si apre con garbo.');
  assert.deepEqual(errors, [], 'Nessun errore.'); checks += 3;
}, { language: 'it' });
console.log(`Ridisegni senza ripetizioni: ${checks} controlli superati.`); process.exit(0);
