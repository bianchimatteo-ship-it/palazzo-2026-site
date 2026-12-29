// The five languages in the browser: all selectable at first run, in the quick menu and in Settings; the choice stays after a restart; French, Spanish and Russian really change the menu and the settings; without network
// the texts that are missing stay in Italian (marked lang="it") and the game says so once, in the language in use; the service is asked only for what is on the screen and never twice for the same text.
import assert from 'node:assert/strict';
import { chromeAvailable, withBrowser } from './lib/browser.mjs';
const { AVAILABLE_LANGUAGES } = await import('../src/core/settings.js');
const ALL = ['it', 'en', 'fr', 'es', 'ru'];
assert.deepEqual([...AVAILABLE_LANGUAGES], ALL);
if (!chromeAvailable) { console.log('Menu lingue: parte Node superata; Chrome non trovato.'); process.exit(0); }
const TITLE = { it: 'Impostazioni', en: 'Settings', fr: 'Paramètres', es: 'Ajustes', ru: 'Настройки' }, NEW = { it: 'NUOVA PARTITA', en: 'NEW GAME', fr: 'NOUVELLE PARTIE', es: 'NUEVA PARTIDA', ru: 'НОВАЯ ИГРА' };
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, errors, send }) => {
  // the translation service, played by the page: `mode` says what it answers; every request is written down
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const real = window.fetch; window.__asked = []; window.fetch = async (url, options) => { if (!String(url).includes('/api/translate')) return real(url, options); if (/status$/.test(String(url).split('?')[0])) return new Response(JSON.stringify({ configured: true }), { headers: { 'content-type': 'application/json' } });
    const body = JSON.parse(options.body), mode = localStorage.getItem('prova.traduzione') ?? 'ok'; window.__asked.push(body); if (mode === 'rete') throw new TypeError('Failed to fetch'); if (mode === 'quota') return new Response(JSON.stringify({ configured: true, limit: 'day', error: 'limite' }), { status: 429, headers: { 'content-type': 'application/json' } });
    return new Response(JSON.stringify({ ok: true, configured: true, translations: Object.fromEntries(body.texts.map(text => [text, '[' + body.target + '] ' + text])) }), { headers: { 'content-type': 'application/json' } }); }; })();` });
  await viewport(390, 844, true); await goto();
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('.language-gate [data-language-choice]')].map(b => b.dataset.languageChoice + ':' + b.disabled)`), ALL.map(id => `${id}:false`), 'Il primo avvio offre le cinque lingue.');
  for (const lang of ALL) {
    await evaluate(`localStorage.clear(); true`); await goto(); await wait(() => evaluate('Boolean(document.querySelector(".language-gate"))'));
    await evaluate(`document.querySelector('.language-gate [data-language-choice="${lang}"]').click(); true`);
    await wait(() => evaluate(`document.documentElement.lang === '${lang}' && !document.querySelector('.language-gate')`), 30000);
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('politicando.settings.v1')).language`), lang, `${lang}: scelta salvata.`);
    await evaluate(`localStorage.setItem('politicando.onboarding.v1', JSON.stringify({ account: true, tour: 'done', localStart: true })), true`); await goto(); await wait(() => evaluate('Boolean(document.querySelector("[data-menu=nuova]"))'), 30000); await pause(500);
    assert.equal(await evaluate(`document.documentElement.lang`), lang, `${lang}: resta dopo il riavvio.`);
    assert.ok((await evaluate(`document.querySelector('[data-menu=nuova]').innerText`)).toUpperCase().includes(NEW[lang]), `${lang}: il menu è nella lingua.`);
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('.menu-lang-list button')].map(b => b.dataset.settingValue + ':' + b.disabled + ':' + b.getAttribute('aria-pressed'))`), ALL.map(id => `${id}:false:${id === lang}`), 'Menu rapido: cinque voci attive, una scelta.');
    await evaluate(`document.querySelector('[data-menu="impostazioni"]').click(); true`); await wait(() => evaluate('Boolean(document.querySelector(".lang-cards"))')); await pause(300);
    assert.equal(await evaluate(`document.querySelector('.menu-popup-body h2').textContent`), TITLE[lang]); assert.equal(await evaluate(`document.querySelectorAll('.lang-card.is-active').length + ':' + document.querySelectorAll('.lang-card[disabled]').length`), '1:0');
    // every control of the settings says its state and what it means, and its row does not overflow the phone
    const rows = await evaluate(`[...document.querySelectorAll('[data-setting-row]')].map(row => ({ key: row.dataset.settingRow, state: row.querySelector('[data-setting-state]')?.textContent.trim() ?? '', wide: row.scrollWidth > row.clientWidth + 1, low: [...row.querySelectorAll('button')].some(b => b.getBoundingClientRect().height < 43) }))`);
    assert.ok(rows.length >= 16, `Righe: ${rows.length}`); for (const row of rows) { assert.ok(row.state.length > 18, `${lang}/${row.key}: stato e significato`); assert.ok(!row.wide && !row.low, `${lang}/${row.key}: sta nello schermo e si tocca`); }
    // the index brings to its group
    await evaluate(`document.querySelector('[data-settings-jump="Simulazione"]').click(); true`); await wait(() => evaluate(`(() => { const g = document.querySelector('[data-settings-group="Simulazione"]').getBoundingClientRect(), b = document.querySelector('.menu-popup-body').getBoundingClientRect(); return g.top >= b.top - 60 && g.top < b.bottom - 60; })()`), 6000).catch(async error => { throw new Error(`${lang}: l’indice non porta al gruppo — ${await evaluate(`JSON.stringify([document.querySelector('[data-settings-group="Simulazione"]').getBoundingClientRect().top, document.querySelector('.menu-popup-body').scrollTop, document.querySelector('.menu-popup-body').scrollHeight, innerHeight])`)}`); });
  }
  // a text that the books do not have: asked once, only while it is visible, reused after a restart; then without network and over the limit it stays Italian and the game says so in French
  const put = (id, text, hidden = false) => evaluate(`(() => { const p = document.createElement('p'); p.id = '${id}'; p.textContent = ${JSON.stringify(text)}; ${hidden ? "p.style.display = 'none';" : ''} document.querySelector('.main-menu').prepend(p); return true; })()`);
  const start = async mode => { await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'fr' })), localStorage.setItem('prova.traduzione', '${mode}'), true`); await goto(); await wait(() => evaluate('Boolean(document.querySelector("[data-menu=nuova]"))')); await pause(2600); await evaluate(`window.__asked.length = 0; true`); };
  const asked = () => evaluate(`window.__asked.flatMap(body => body.texts)`);
  await start('ok'); await put('nascosta', 'La diga vecchia perde acqua da due inverni.', true); await put('visibile', 'La valle resta senza strada per tre mesi.'); await wait(() => evaluate(`document.querySelector('#visibile').textContent.startsWith('[fr]')`), 20000);
  assert.ok((await asked()).includes('La valle resta senza strada per tre mesi.') && !(await asked()).includes('La diga vecchia perde acqua da due inverni.'), 'Si chiede solo ciò che è sullo schermo.');
  await evaluate(`document.querySelector('#nascosta').style.display = '', document.querySelector('#nascosta').scrollIntoView(), window.dispatchEvent(new Event('scroll')), true`); await wait(() => evaluate(`document.querySelector('#nascosta').textContent.startsWith('[fr]')`), 20000);
  await start('ok'); await put('visibile', 'La valle resta senza strada per tre mesi.'); await pause(1500); assert.ok(await evaluate(`document.querySelector('#visibile').textContent.startsWith('[fr]')`), 'Dalla cache del dispositivo.'); assert.ok(!(await asked()).includes('La valle resta senza strada per tre mesi.'), 'Mai due volte lo stesso testo.');
  for (const [mode, code] of [['rete', 'offline'], ['quota', 'quota']]) {
    await start(mode); await put('nuova', 'Il molo nuovo aspetta ancora una nave.'); await wait(() => evaluate(`document.querySelector('.lang-notice')?.dataset.langNotice === 'fr:${code}'`), 25000);
    assert.equal(await evaluate(`document.querySelector('#nuova').textContent`), 'Il molo nuovo aspetta ancora una nave.', 'Il testo resta intero, in italiano.'); assert.equal(await evaluate(`document.querySelector('#nuova').lang`), 'it', 'E dichiara la sua lingua.');
    assert.ok(await evaluate(`(() => { const b = document.querySelector('.lang-notice').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; })()`)); assert.match(await evaluate(`document.querySelector('.lang-notice').textContent`), /italien/);
    await evaluate(`document.querySelector('[data-menu="impostazioni"]').click(), true`); await pause(700); assert.equal(await evaluate(`document.querySelector('[data-language-gap]')?.dataset.languageGap`), code, 'Le Impostazioni dicono lo stesso.');
    await evaluate(`document.querySelector('.lang-notice button').click(), true`); await pause(5200); assert.equal(await evaluate(`Boolean(document.querySelector('.lang-notice'))`), false, 'Chiuso una volta, non torna.');
  }
  assert.deepEqual(errors, [], 'Nessun errore in pagina.');
}, { language: false });
console.log('Lingue verificate in Chrome: cinque lingue scelte all’avvio, nel menu e nelle Impostazioni, menu e impostazioni davvero tradotti, scelta conservata; richiesta solo dei testi visibili, una volta sola; senza rete o a limite raggiunto resta l’italiano, con l’avviso nella lingua scelta.');
