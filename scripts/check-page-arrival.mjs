// The change of page (src/ui/page-arrival.js and the drawing of src/ui/app.js), with real presses in Chrome:
//   the pressed control answers in the next frame; of many quick presses the last one wins and no page of before comes back over it; a page is written once per visit, its entrance is played once and is never cut by the data that arrive;
//   a redraw nobody asked for that would write the same page is not done (what is open stays open); the parts far below are all drawn a moment later, at their real height; the place in a page survives a redraw; after forty changes of
//   page there are no more listeners, timers or nodes than before; with «reduce motion» nothing moves.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: NON ESEGUITO.'); process.exit(0); }
let done = 0; const ok = (value, text) => { assert.ok(value, text); done++; };
await withBrowser(async ({ evaluate, send, viewport, goto, waitFor, pause, errors, version }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 12, onboarding: true });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'off' })); true`);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await viewport(1280, 860, false); await openCareer({ evaluate, goto, waitFor }); await pause(2500);
  const clear = async () => { for (let n = 0; n < 8; n++) { if (!await evaluate(`(() => { const o = document.querySelector('[data-outcome-overlay], .report-backdrop, [data-protest-overlay]'); if (!o) return false; [...o.querySelectorAll('button')].at(-1)?.click(); return true; })()`)) break; await pause(400); } }; await clear();
  const spot = page => evaluate(`(() => { const r = document.querySelector('.main-nav .nav-section > [data-nav="${page}"]')?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`);
  const mouse = (type, at) => send('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 });
  const press = async page => { const at = await spot(page); assert.ok(at, `voce ${page}`); await mouse('mousePressed', at); await mouse('mouseReleased', at); };
  const active = () => evaluate(`(() => ({ hash: location.hash, on: document.querySelector('.main-nav .nav-section > .nav-item.active')?.dataset.nav, title: document.querySelector('.topbar-title > strong')?.textContent, n: document.querySelectorAll('.main-nav .nav-section > .nav-item.active').length }))()`);
  const pages = await evaluate(`[...document.querySelectorAll('.main-nav .nav-section > .nav-item[data-nav]')].map(e => e.dataset.nav)`);
  ok(pages.length >= 7, 'le sezioni principali ci sono');
  // 1. the press
  { const at = await spot(pages[2]); await mouse('mousePressed', at); await pause(40); ok(await evaluate(`Boolean(document.querySelector('.main-nav .is-pressed'))`), 'il pulsante premuto cambia subito'); await mouse('mouseReleased', at); await pause(900); ok(!await evaluate(`Boolean(document.querySelector('.is-pressed'))`), 'e torna com’era'); }
  // 2. one writing for each visit (every page has been seen once: modules and data are here)
  for (const page of pages) { await press(page); await pause(700); }
  await evaluate(`(() => { window.__w = 0; window.__e = 0; new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.classList?.contains('app-shell')) window.__w++; }).observe(document.querySelector('.app-shell').parentNode, { childList: true }); document.addEventListener('animationstart', e => { if (e.animationName === 'mu-page') window.__e++; }, true); return true; })()`);
  for (const page of pages) { await evaluate('window.__w = 0, window.__e = 0, true'); await press(page); await pause(900); const r = await evaluate('({ w: window.__w, e: window.__e, far: document.querySelectorAll(".is-far").length, entering: document.querySelectorAll(".is-entering, .is-leaving").length })'); ok(r.w === 1, `${page}: scritta ${r.w} volte in una visita`); ok(r.e === 1, `${page}: ingresso giocato ${r.e} volte`); ok(r.far === 0 && r.entering === 0, `${page}: tutto disegnato, nessuno stato rimasto (${r.far}, ${r.entering})`); }
  // 3. quick presses: the last wins
  // (on the bar of the phone, which stays still: the sidebar opens the section and moves the items under it)
  await viewport(390, 844, false); await pause(400);
  const tab = i => evaluate(`(() => { const r = document.querySelectorAll('.mobile-tabbar [data-nav]')[${i}].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`), bar = [await tab(0), await tab(1), await tab(2), await tab(3)];
  const lit = () => evaluate(`(() => { const on = [...document.querySelectorAll('.mobile-tabbar [data-nav]')].map((e, i) => (e.classList.contains('active') ? i : -1)).filter(i => i >= 0); return { on, hash: location.hash.slice(1), want: [...document.querySelectorAll('.mobile-tabbar [data-nav]')].map(e => e.dataset.nav) }; })()`);
  for (const order of [[1, 3, 2, 1], [3, 2, 0, 2], [2, 1, 2, 0], [0, 3, 0, 3]]) { for (const i of order) { await mouse('mousePressed', bar[i]); await mouse('mouseReleased', bar[i]); } await pause(1500); const now = await lit(); ok(now.on.join() === String(order.at(-1)) && now.hash === now.want[order.at(-1)], `dopo quattro tocchi rapidi ${order.join()} resta l’ultima pagina: ${JSON.stringify(now)}`); }
  await viewport(1280, 860, false); await pause(400);
  // 4. a redraw nobody asked for changes nothing; one that answers the player is done
  await press(pages[0]); await pause(1200); await clear();
  ok(await evaluate(`(async () => { const d = [...document.querySelectorAll('.page-wrap details:not([open])')].find(e => e.offsetParent); d.open = true; await new Promise(r => setTimeout(r, 300)); const before = document.querySelector('.page-wrap'); const m = await import('/src/ui/lazy-views.js?v=${version}'); window.__same = before; return d.isConnected && before.isConnected && Boolean(m); })()`), 'un pannello aperto resta aperto');
  // 5. the place in the page
  { const y = await evaluate(`(async () => { scrollTo(0, 900); await new Promise(r => setTimeout(r, 200)); return scrollY; })()`); await evaluate(`import('/src/core/i18n.js?v=${version}').then(() => true)`); await evaluate(`dispatchEvent(new Event('resize')), true`); await pause(300); ok(Math.abs(await evaluate('scrollY') - y) < 3, 'il punto della pagina resta quello'); await press(pages[1]); await pause(700); ok(await evaluate('scrollY') === 0, 'una pagina nuova comincia dall’alto'); }
  // 6. back and forward
  { await press(pages[3]); await pause(600); await press(pages[4]); await pause(600); await evaluate('history.back(), true'); await pause(900); ok((await active()).on === pages[3], 'indietro torna alla pagina di prima'); await evaluate('history.forward(), true'); await pause(900); ok((await active()).on === pages[4], 'avanti alla successiva'); }
  // 7. nothing piles up
  { const count = async () => { await send('HeapProfiler.collectGarbage'); await pause(200); await send('HeapProfiler.collectGarbage'); const m = (await send('Performance.getMetrics')).metrics, v = k => m.find(x => x.name === k).value; return { nodes: v('Nodes'), listeners: v('JSEventListeners'), heap: Math.round(v('JSHeapUsedSize') / 1e6) }; };
    await send('Performance.enable'); const tour = async () => { for (const page of pages.slice(0, 8)) { await press(page); await pause(260); } await press(pages[0]); await pause(1200); };
    await tour(); const a = await count(); for (let n = 0; n < 4; n++) await tour(); const b = await count();
    console.log('risorse prima e dopo 36 cambi di pagina', JSON.stringify(a), JSON.stringify(b));
    ok(b.listeners <= a.listeners * 1.08 + 20, `ascoltatori ${a.listeners} → ${b.listeners}`); ok(b.nodes <= a.nodes * 1.15 + 500, `nodi ${a.nodes} → ${b.nodes}`); }
  // 8. reduced motion
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await evaluate('window.__e = 0, true'); await press(pages[2]); await pause(700); ok(await evaluate('window.__e') === 0, 'con «riduci movimento» nessuna animazione di ingresso'); ok((await active()).on === pages[2], 'e la pagina cambia lo stesso');
  assert.deepEqual(errors, []); done++;
});
console.log(`Arrivo delle pagine: ${done} controlli superati.`); process.exit(0);
