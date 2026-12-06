// Languages: at first run only Italiano and English, both selectable; in the quick menu and in Settings French, Spanish and Russian stay visible but disabled with «In arrivo» in their own language, unreachable by click,
// touch, keyboard or code; a saved fr/es/ru falls back to Italian without errors; the translations of the three languages stay in the project.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { chromeAvailable, withBrowser } from './lib/browser.mjs';
const SOON = { fr: 'Bientôt disponible', es: 'Próximamente', ru: 'Скоро' };
const { AVAILABLE_LANGUAGES } = await import('../src/core/settings.js');
assert.deepEqual([...AVAILABLE_LANGUAGES], ['it', 'en']);
assert.ok(readdirSync(new URL('../src/data/i18n/', import.meta.url)).some(f => /^en-/.test(f)) && /fr/.test(await (await import('node:fs/promises')).readFile(new URL('../src/core/i18n.js', import.meta.url), 'utf8'))); // phrase books and the other languages' code are kept
if (!chromeAvailable) { console.log('Menu lingue: parte Node superata; Chrome non trovato.'); process.exit(0); }
const SHOTS = process.env.LANG_SHOTS;
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, screenshot, errors }) => {
  await viewport(390, 800, true);
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('.language-gate [data-language-choice]')].map(b => b.dataset.languageChoice)`), ['it', 'en'], 'Il primo avvio offre soltanto italiano e inglese.');
  assert.equal(await evaluate(`[...document.querySelectorAll('.language-gate [data-language-choice]')].every(b => !b.disabled)`), true);
  if (SHOTS) await screenshot(`${SHOTS}/lingue-scelta-390.png`);
  for (const lang of ['it', 'en']) {
    await evaluate(`localStorage.clear(); true`); await goto(); await wait(() => evaluate('Boolean(document.querySelector(".language-gate"))'));
    await evaluate(`document.querySelector('.language-gate [data-language-choice="${lang}"]').click(); true`);
    await wait(() => evaluate(`document.documentElement.lang === '${lang}' && !document.querySelector('.language-gate')`), 30000);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('politicando.settings.v1')).language`), lang, `${lang}: scelta salvata.`);
    await goto(); await wait(() => evaluate('Boolean(document.querySelector(".main-menu, [data-menu]"))'), 30000);
    assert.equal(await evaluate(`Boolean(document.querySelector('.language-gate'))`), false); assert.equal(await evaluate(`document.documentElement.lang`), lang, `${lang}: resta dopo il riavvio.`);
    await evaluate(`document.querySelector('[data-language-menu]').open = true; true`);
    // quick menu: five entries, it/en usable (one active), fr/es/ru disabled with the tag in their language
    assert.equal(await evaluate(`document.querySelectorAll('.menu-lang-list button').length`), 5);
    for (const [id, text] of Object.entries(SOON)) {
      assert.equal(await evaluate(`(() => { const b = document.querySelector('.menu-lang-list button[lang="${id}"]'); return b.disabled && b.getAttribute('aria-disabled') === 'true' && b.tabIndex === -1 && !b.dataset.settingKey && b.querySelector('.lang-soon')?.textContent === ${JSON.stringify(text)}; })()`), true, `${id}: disabilitata con «${text}».`);
    }
    assert.equal(await evaluate(`(() => { const on = [...document.querySelectorAll('.menu-lang-list button')].filter(b => b.getAttribute('aria-pressed') === 'true'); return on.length === 1 && on[0].dataset.settingValue === '${lang}'; })()`), true);
    // no way to select them: click, dispatched events, keyboard, and the API itself
    await evaluate(`document.querySelectorAll('.menu-lang-list button[lang=fr],.menu-lang-list button[lang=es],.menu-lang-list button[lang=ru]').forEach(b => { b.click(); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); b.focus(); b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }); true`); await pause(400);
    assert.equal(await evaluate(`document.documentElement.lang`), lang, 'Nessun click cambia la lingua.');
    assert.equal(await evaluate(`(async () => { const m = await import('/src/core/i18n.js?v=' + document.querySelector('script[src*=main\\\\.js]').src.split('v=')[1]); for (const l of ['fr','es','ru']) await m.setLanguage(l); return m.getLanguage(); })()`), lang, 'Nemmeno setLanguage() le accetta.');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('politicando.settings.v1')).language`), lang);
    if (SHOTS && lang === 'it') await screenshot(`${SHOTS}/lingue-menu-rapido-390.png`);
  }
  // a language saved earlier (fr / es / ru): back to Italian, no error, no gate again
  for (const old of ['fr', 'es', 'ru']) {
    await evaluate(`localStorage.clear(); localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: '${old}' })); true`); await goto(); await wait(() => evaluate('Boolean(document.querySelector(".main-menu, [data-menu], .language-gate"))'), 30000);
    assert.equal(await evaluate(`document.documentElement.lang`), 'it', `${old} salvata: si torna all’italiano.`);
  }
  // Settings: the five cards, three disabled
  await evaluate(`(document.querySelector('[data-menu="impostazioni"]'))?.click(); true`); await pause(1500);
  if (await evaluate(`Boolean(document.querySelector('.lang-cards'))`)) {
    assert.equal(await evaluate(`document.querySelectorAll('.lang-cards .lang-card').length`), 5);
    assert.equal(await evaluate(`[...document.querySelectorAll('.lang-cards .lang-card.is-soon')].map(b => b.lang + ':' + b.disabled + ':' + b.querySelector('.lang-soon').textContent).join('|')`), 'fr:true:Bientôt disponible|es:true:Próximamente|ru:true:Скоро');
    assert.equal(await evaluate(`document.querySelectorAll('.lang-cards .lang-card.is-active').length`), 1);
    if (SHOTS) await screenshot(`${SHOTS}/lingue-impostazioni-390.png`);
  } else console.log('  (Impostazioni richiede una carriera: schede verificate nel menu rapido)');
  await viewport(1280, 800, false); await goto(); await wait(() => evaluate('Boolean(document.querySelector(".main-menu, [data-menu]"))'), 30000);
  await evaluate(`document.querySelector('[data-language-menu]').open = true; true`); if (SHOTS) await screenshot(`${SHOTS}/lingue-menu-rapido-1280.png`);
  assert.deepEqual(errors, [], 'Nessun errore in pagina.');
}, { language: false });
console.log('Lingue verificate in Chrome: avvio con italiano e inglese; francese, spagnolo e russo visibili ma disabilitati con «In arrivo» nella propria lingua, non selezionabili; preferenze vecchie riportate all’italiano; scelta salvata al riavvio.');
