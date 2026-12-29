// The first screen (ZIP50): the splash of index.html shows the logo, the title and ONE line in the SAVED language (never both languages), the line follows the real phases of the start-up announced by
// main.js through window.__bootPhase (no percentages, no waiting added), the gold is the game's #C4A66A, the motion follows the saved preference (and the system's), nothing overflows from 320 to 1280 px and the
// logo is square and whole. The splash markup is read from the real index.html and drawn over the mounted page, so the real stylesheet and the real guard script are the ones judged.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Schermata di caricamento: Chrome non trovato, controllo saltato.'); process.exit(0); }
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
ok(/<div id="app"><div class="boot-splash" role="status" aria-busy="true"/.test(html) && /<img class="boot-logo"[^>]*width="240" height="240"/.test(html) && /data-boot-note/.test(html), 'il markup del caricamento ha stato, logo con dimensioni e riga di fase');
ok(!/Loading… ·|· Loading/.test(html) && !/Caricamento… · /.test(html), 'una sola lingua nella riga iniziale (non «Caricamento… · Loading…»)');
// What the first screen waits for has a budget, not a fixed number: the modules announced are exactly the ones the start needs (nothing missing, nothing extra) and together they stay under the limits of check-load.mjs, which also
// measures in the browser what they cost. A new module of the start is fine as long as it fits; a lazy page announced by mistake is not.
const { moduleGraph } = await import('./lib/module-graph.mjs').catch(() => ({})), limits = (await readFile(new URL('./check-load.mjs', import.meta.url), 'utf8')).match(/const BUDGET = \{ modules: (\d+), raw: ([\d_]+), compressed: ([\d_]+)/), graph = await moduleGraph();
const announced = [...html.matchAll(/<link rel="modulepreload" href="\.\/([^"?]+)\?v=/g)].map(item => item[1]).sort(), needed = graph.list.map(item => item.path).filter(path => path !== 'src/main.js').sort(), [, most, raw, packed] = limits.map(item => Number(String(item).replaceAll('_', '')));
assert.deepEqual(announced, needed, 'precaricamenti e moduli dell’avvio coincidono'); n++;
ok(graph.list.length <= most && graph.total <= raw && graph.compressed <= packed, `l’avvio sta nel suo budget: ${graph.list.length} moduli su ${most}, ${Math.round(graph.compressed / 1000)} KB compressi su ${packed / 1000}`);
const css = await readFile(new URL('../src/styles.css', import.meta.url), 'utf8');
const splashCss = css.slice(css.indexOf('/* the first screen'), css.indexOf('/* Fonts served'));
ok(!/#f0cf85|240,\s*207,\s*133/i.test(splashCss) && /#C4A66A/i.test(splashCss), 'l’oro della schermata è #C4A66A, non un secondo oro');
for (const [language, phases] of [['it', { career: 'Carico la tua carriera…', menu: 'Preparo il menu…', ui: 'Preparo l’interfaccia…' }], ['en', { career: 'Loading your career…', menu: 'Preparing the menu…', ui: 'Preparing the interface…' }], ['fr', { career: 'Je charge ta carrière…', menu: 'Je prépare le menu…', ui: 'Je prépare l’interface…' }], ['es', { career: 'Cargo tu carrera…', menu: 'Preparo el menú…', ui: 'Preparo la interfaz…' }], ['ru', { career: 'Загружаю твою карьеру…', menu: 'Готовлю меню…', ui: 'Готовлю интерфейс…' }]]) {
  await withBrowser(async ({ evaluate, goto, waitFor, pause, viewport, errors, version }) => {
    await createCareerInPage({ evaluate, version }, { weeks: 2 });
    await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: '${language}', newsPopup: 'off', sceneMotion: 'off', interfaceMotion: 'reduced' })); true`);
    await openCareer({ evaluate, goto, waitFor });
    await evaluate(`(async () => { const html = await (await fetch('/index.html')).text(); const doc = new DOMParser().parseFromString(html, 'text/html'); const splash = doc.querySelector('.boot-splash'); const box = document.createElement('div'); box.id = 'splash-test'; box.style.cssText = 'position:fixed;inset:0;z-index:99999'; box.append(document.importNode(splash, true)); document.body.prepend(box); return true; })()`);
    for (const [phase, text] of Object.entries(phases)) { await evaluate(`window.__bootPhase(${JSON.stringify(phase)}); true`); ok(await evaluate(`document.querySelector('#splash-test [data-boot-note]').textContent`) === text, `${language}: la fase «${phase}» dice «${text}»`); }
    const lang = await evaluate(`document.documentElement.lang`); ok(lang === language, `${language}: la lingua della pagina è quella salvata`);
    ok(await evaluate(`document.documentElement.getAttribute('data-ui-motion')`) === 'reduced', `${language}: il movimento salvato è applicato prima della prima schermata`);
    ok(await evaluate(`getComputedStyle(document.querySelector('#splash-test .boot-splash-ring')).animationName`) === 'none', `${language}: con movimento ridotto l’anello non gira`);
    ok(await evaluate(`getComputedStyle(document.querySelector('#splash-test .boot-splash-ring')).borderTopColor`) === 'rgb(196, 166, 106)', `${language}: l’anello è dell’oro del gioco`);
    for (const w of [320, 390, 820, 1280]) {
      await viewport(w, w < 500 ? 700 : 800, w < 500); await pause(250);
      const m = await evaluate(`(() => { const s = document.querySelector('#splash-test .boot-splash'), l = s.querySelector('.boot-logo').getBoundingClientRect(), t = s.querySelector('strong').getBoundingClientRect(), note = s.querySelector('[data-boot-note]').getBoundingClientRect(); const parts = [s.querySelector('.boot-logo'), s.querySelector('.boot-line')].map(e => e.getBoundingClientRect()); const top = Math.min(...parts.map(r => r.top)), bottom = Math.max(...parts.map(r => r.bottom)); return { sw: document.documentElement.scrollWidth - innerWidth, sh: bottom > innerHeight || top < 0 ? 1 : 0, square: Math.abs(l.width / l.height - 1) < 0.01, inside: l.left >= 0 && l.right <= innerWidth && t.right <= innerWidth && note.right <= innerWidth && note.left >= 0, logoW: l.width, titleFits: t.width <= innerWidth - 24 }; })()`);
      ok(m.sw <= 1 && m.sh <= 1 && m.square && m.inside && m.titleFits && m.logoW >= 80, `${language} a ${w} px: logo quadrato e intero, titolo e riga dentro lo schermo, nessun elemento fuori schermo (${JSON.stringify(m)})`);
    }
    ok(errors.length === 0, `${language}: nessun errore JavaScript (${errors.slice(0, 2).join(' | ')})`);
  });
}
console.log(`Schermata di caricamento verificata: ${n} controlli superati.`);
