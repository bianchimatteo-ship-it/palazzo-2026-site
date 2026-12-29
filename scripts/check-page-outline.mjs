// The index of the long pages («In questa pagina»): on a phone the long pages (Parlamento, Governo, Sondaggi, Attuazione…) show a row of buttons that jump to their sections and a «Torna su» at the end;
// the buttons really bring the section on screen and give it the focus; nothing is added on a computer, on a short page or in a page with fewer than three sections; no page loses a section or scrolls sideways.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Indice delle pagine: saltato (Chrome non disponibile).'); process.exit(0); }
await withBrowser(async browser => {
  const { evaluate, send, pause } = browser;
  await createCareerInPage(browser, { weeks: 2 });
  await openCareer(browser); await pause(1500);
  const view = (w, h, mobile = true) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  const go = async page => { await evaluate(`location.hash = '#${page}'; true`); await pause(2200); };
  await view(390, 800);
  const found = {};
  for (const page of ['parlamento', 'governo', 'sondaggi', 'attuazione']) {
    await go(page);
    const info = await evaluate(`(() => { const nav = document.querySelector('[data-page-outline]'); return { has: Boolean(nav), chips: nav ? [...nav.querySelectorAll('[data-outline-target]')].map(b => b.dataset.outlineTarget) : [], label: nav?.getAttribute('aria-label'), top: Boolean(document.querySelector('[data-outline-top]')), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }; })()`);
    assert.ok(info.has, `${page}: l’indice è presente su una pagina lunga a 390 px.`);
    assert.ok(info.chips.length >= 3 && info.chips.length <= 8, `${page}: da 3 a 8 sezioni nell’indice (${info.chips.length}).`);
    assert.equal(info.label, 'In questa pagina', `${page}: l’indice ha un nome accessibile.`);
    assert.ok(info.top, `${page}: «Torna su» in fondo.`);
    assert.ok(info.sw <= info.cw + 1, `${page}: nessuno scroll orizzontale (${info.sw} su ${info.cw}).`);
    found[page] = info.chips;
  }
  // a chip brings its section to the top of the screen and moves the focus there
  await go('parlamento');
  const last = found.parlamento.at(-1);
  await evaluate(`document.querySelector('[data-outline-target="${last}"]').click(); true`); await pause(400);
  const after = await evaluate(`(() => { const el = document.getElementById(${JSON.stringify(last)}); const r = el.getBoundingClientRect(); return { top: Math.round(r.top), focused: document.activeElement === el, y: Math.round(scrollY) }; })()`);
  assert.ok(after.y > 400 && after.top >= -2 && after.top < 400, `Il pulsante porta la sezione in vista (scrollY ${after.y}, sezione a ${after.top}).`);
  assert.ok(after.focused, 'La sezione raggiunta riceve il focus (lettori di schermo e tastiera).');
  await evaluate(`document.querySelector('[data-outline-top]').click(); true`); await pause(300);
  assert.equal(await evaluate(`Math.round(scrollY)`), 0, '«Torna su» riporta in cima.');
  // nothing is added on a computer, nor on a short page
  await view(1280, 800, false); await go('parlamento');
  assert.equal(await evaluate(`[...document.querySelectorAll('[data-page-outline], .page-outline-top')].every(el => getComputedStyle(el).display === 'none')`), true, 'Su un computer largo l’indice non si vede.');
  await view(390, 800); await go('panoramica');
  const home = await evaluate(`({ has: Boolean(document.querySelector('[data-page-outline]')), h: document.documentElement.scrollHeight })`);
  assert.ok(!home.has || home.h > 800 * 1.6, 'Una pagina corta non riceve l’indice.');
  // the index never lists a section that is folded
  await go('governo');
  assert.equal(await evaluate(`[...document.querySelectorAll('[data-outline-target]')].every(b => { const el = document.getElementById(b.dataset.outlineTarget); return el && !el.closest('details:not([open])'); })`), true, 'Nessuna voce porta a una sezione ripiegata.');
  console.log('Indice delle pagine lunghe verificato in Chrome (390 e 1280 px): presente su Parlamento, Governo, Sondaggi e Attuazione, i pulsanti portano alla sezione e le danno il focus, «Torna su», niente su computer o pagine corte.');
});
process.exit(0);
