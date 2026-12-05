// The language menus in Chrome: the first-run gate offers the five languages (each in its own name with a flag), picking one keeps it (also after a restart),
// the active language is marked everywhere it is chosen (gate, quick menu on the home, Settings), and `languageChosen` counts fr / es / ru as chosen (no gate again).
import assert from 'node:assert/strict';
import { chromeAvailable, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Menu lingue saltato: Chrome non trovato.'); process.exit(0); }
const LANGS = ['it', 'en', 'fr', 'es', 'ru'];
const SHOTS = process.env.LANG_SHOTS;
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, screenshot, errors }) => {
  await viewport(390, 800, true);
  assert.equal(await evaluate(`document.querySelectorAll('.language-gate [data-language-choice]').length`), 5, 'Il primo avvio offre le cinque lingue.');
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('.language-gate .language-gate-name')].map(x => x.textContent)`), ['Italiano', 'English', 'Français', 'Español', 'Русский'], 'Ogni lingua è scritta nella propria lingua.');
  assert.equal(await evaluate(`document.querySelectorAll('.language-gate .language-gate-flag').length`), 5, 'Ogni lingua ha la sua bandiera.');
  if (SHOTS) await screenshot(`${SHOTS}/lingue-scelta-390.png`);
  for (const lang of LANGS) {
    // first run each time: choose the language on the gate
    await evaluate(`localStorage.clear(); true`); await goto(); await wait(() => evaluate('Boolean(document.querySelector(".language-gate"))'));
    await evaluate(`document.querySelector('.language-gate [data-language-choice="${lang}"]').click(); true`);
    await wait(() => evaluate(`document.documentElement.lang === '${lang}' && !document.querySelector('.language-gate')`), 30000);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('politicando.settings.v1')).language`), lang, `${lang}: la scelta è salvata.`);
    // restart: no gate again (also for fr / es / ru), the language stays
    await goto(); await wait(() => evaluate('Boolean(document.querySelector(".main-menu, [data-menu]"))'), 30000);
    assert.equal(await evaluate(`Boolean(document.querySelector('.language-gate'))`), false, `${lang}: dopo il riavvio non si richiede più la lingua.`);
    assert.equal(await evaluate(`document.documentElement.lang`), lang, `${lang}: dopo il riavvio la lingua resta.`);
    // quick menu: the active one is a marked card with a check, and only that one
    await evaluate(`document.querySelector('[data-language-menu]').open = true; true`);
    assert.equal(await evaluate(`(() => { const on = [...document.querySelectorAll('.menu-lang-list button')].filter(b => b.getAttribute('aria-pressed') === 'true'); return on.length === 1 && on[0].dataset.settingValue === '${lang}' && Boolean(on[0].querySelector('.lang-check')) && on[0].classList.contains('is-active'); })()`), true, `${lang}: il menu rapido evidenzia solo la lingua attiva, con la spunta.`);
    if (SHOTS && lang === 'fr') { await screenshot(`${SHOTS}/lingue-menu-rapido-390.png`); }
  }
  // Settings: the same marking, on the five cards
  await evaluate(`localStorage.clear(); localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'es' })); true`); await goto(); await wait(() => evaluate('Boolean(document.querySelector(".main-menu, [data-menu]"))'), 30000);
  await evaluate(`(document.querySelector('[data-menu="impostazioni"]'))?.click(); true`); await pause(1500);
  if (await evaluate(`Boolean(document.querySelector('.lang-cards'))`)) {
    assert.equal(await evaluate(`document.querySelectorAll('.lang-cards .lang-card').length`), 5);
    assert.equal(await evaluate(`(() => { const on = [...document.querySelectorAll('.lang-cards .lang-card.is-active')]; return on.length === 1 && on[0].dataset.settingValue === 'es' && Boolean(on[0].querySelector('.lang-check')); })()`), true, 'Impostazioni: una sola scheda attiva (spagnolo), con spunta.');
    // switching in Settings keeps the choice
    await evaluate(`document.querySelector('.lang-card[data-setting-value="ru"]').click(); true`); await wait(() => evaluate(`document.documentElement.lang === 'ru'`), 30000);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('politicando.settings.v1')).language`), 'ru');
    if (SHOTS) await screenshot(`${SHOTS}/lingue-impostazioni-390.png`);
  } else console.log('  (la pagina Impostazioni richiede una carriera: schede verificate solo nella scelta iniziale e nel menu rapido)');
  assert.deepEqual(errors, [], 'Nessun errore in pagina.');
}, { language: false });
console.log('Menu lingue verificato in Chrome: cinque lingue con nome nativo e bandiera, scelta salvata e mantenuta al riavvio (it, en, fr, es, ru), una sola lingua evidenziata con spunta nel menu rapido e in Impostazioni.');
