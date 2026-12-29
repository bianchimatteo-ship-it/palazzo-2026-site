// «Le mie amministrazioni» and «Cittadini e paese» are two real destinations of Territori: both open from the menu (computer and phone), and «Le mie amministrazioni» answers even when a shortcut
// (Comune, Provincia, Regione) has left an institution open or the page is already the current one.
import assert from 'node:assert/strict';
import { createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
await withBrowser(async browser => {
  const { evaluate, pause, viewport } = browser;
  await createCareerInPage(browser, { level: 'comunale', weeks: 3 });
  const call = (sel, wait = 900) => evaluate(`(async () => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return { missing: ${JSON.stringify(sel)} }; b.click(); await new Promise(r => setTimeout(r, ${wait})); return { hash: location.hash, title: document.querySelector('h1')?.textContent ?? '', active: [...document.querySelectorAll('.nav-sub-item.active')].map(x => x.textContent.trim()) }; })()`);
  await viewport(1280, 900, false); await openCareer(browser); await pause(900);
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', sceneMotion: 'off' })); true`);
  // since 1f398caa the territories live in the section «Paese» of the menu (its entry opens Società; the sub-pages are Territori e amministrazioni and Cittadini e territori)
  await call('.nav-item[data-nav="societa"]');
  const MENU_LABEL = 'Territori e amministrazioni';   // the menu entry of the page (its title stays «Le mie amministrazioni»)
  let r = await call('.nav-sub-item[data-nav="paese"]');
  assert.equal(r.hash, '#paese'); assert.match(r.title, /Cittadini e paese/);
  r = await call('.nav-sub-item[data-nav="territori"]:not([data-scroll])');
  assert.equal(r.hash, '#territori'); assert.match(r.title, /Le mie amministrazioni/); assert.deepEqual(r.active, [MENU_LABEL]);
  r = await call('.nav-sub-item[data-scroll^="istituzione-"]');
  assert.equal(r.hash, '#territori'); assert.equal(r.active.length, 1); assert.notEqual(r.active[0], MENU_LABEL, 'La scorciatoia apre l’ente, non la panoramica.');
  r = await call('.nav-sub-item[data-nav="territori"]:not([data-scroll])');
  assert.deepEqual(r.active, [MENU_LABEL], 'Un clic su «Territori e amministrazioni» chiude l’ente aperto anche se la pagina è già quella.');
  r = await call('.nav-sub-item[data-nav="paese"]'); assert.equal(r.hash, '#paese');
  r = await call('.nav-sub-item[data-nav="territori"]:not([data-scroll])'); assert.equal(r.hash, '#territori'); assert.match(r.title, /Le mie amministrazioni/);
  // phone: the sheet «Altro»
  await viewport(390, 844, true); await openCareer(browser); await pause(900);
  for (const target of ['paese', 'territori']) {
    const phone = await evaluate(`(async () => { document.querySelector('[data-mobile-more]')?.click(); await new Promise(r => setTimeout(r, 300)); document.querySelectorAll('details.sheet-group').forEach(d => d.open = true); const b = document.querySelector('.sheet-item[data-nav="${target}"]:not([data-scroll^="istituzione-"])'); if (!b) return { missing: true }; b.click(); await new Promise(r => setTimeout(r, 1000)); return { hash: location.hash, title: document.querySelector('h1')?.textContent ?? '' }; })()`);
    assert.equal(phone.hash, `#${target}`, `Telefono: «${target}» si apre.`);
  }
  console.log('Territori verificati: «Le mie amministrazioni» e «Cittadini e paese» si aprono davvero (computer e telefono), la panoramica risponde anche con un ente aperto da una scorciatoia.');
}, { root: new URL('..', import.meta.url).pathname });
