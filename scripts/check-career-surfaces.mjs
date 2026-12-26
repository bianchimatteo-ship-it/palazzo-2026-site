// No photograph and no building as a general background: opening screen, its pop-ups, Home of the career and every heading stand on plain surfaces, with no circle, rosette or other drawing behind; a building appears, at 15%, only where the page IS that place
// (Parlamento, Leggi, Governo, Quirinale, Elezioni, the institution open in «Le mie amministrazioni»). The Home says in words where you work and what waits.      node scripts/check-career-surfaces.mjs
import { readFile } from 'node:fs/promises';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non trovato: verifica saltata.'); process.exit(0); }
let checks = 0; const failures = [], is = (value, label) => { checks++; if (!value) { failures.push(label); console.error('FAIL', label); } };
const read = file => readFile(new URL(`../src/${file}`, import.meta.url), 'utf8');
is(!/seat-art/.test(await read('ui/menu.js')) && !/seat-art/.test(await read('ui/game-mode.js')), 'menu e Home non caricano i disegni degli edifici');
const css = (await Promise.all(['home.css', 'theme.css', 'sections.css', 'saves.css', 'evolution.css'].map(read))).join('\n').replace(/\.avatar-editor::before \{[^}]*\}/, '');   // (the room of the avatar editor is a preview: an environment with a function)
is(!/url\([^)]*\.(jpe?g|png|webp|avif)/i.test(css), 'nessuna fotografia come sfondo nei fogli di stile della carriera');
is(!/contain-intrinsic-size:\s*(auto\s+)?\d+px\s*[;}]/.test(css), 'nessuna stima di altezza che valga anche come larghezza (allargava il menu di un telefono girato)');
for (const file of ['ui/ambience.js', 'ui/shop-kit.js', 'ui/shop-view.js', 'ui/shop-chests.js', 'ui/shop-modes.js', 'ui/shop-avatar.js', 'ui/menu.js']) is(!/engrav|rosette|incisione/i.test(await read(file)), `${file}: nessun cerchio decorativo`);
const PLACES = { parlamento: ['camera', 'senato'], leggi: ['camera', 'senato'], governo: ['governo'], quirinale: ['quirinale'], elezioni: ['camera'], risultati: ['camera'] };
const PAGES = ['panoramica', 'carriera', 'calendario', 'partito', 'partiti-lista', 'finanze', 'elezioni', 'risultati', 'sondaggi', 'parlamento', 'governo', 'quirinale', 'leggi', 'iniziative', 'referendum', 'territori', 'paese', 'societa', 'diplomazia', 'persone', 'notizie', 'archivio', 'politici', 'profilo', 'impostazioni', 'trattative', 'social'];
await withBrowser(async ctx => {
  const { evaluate, viewport, pause, goto, version, waitFor } = ctx;
  const scan = `(() => { const el = document.querySelector('.amb'); return { kinds: [...document.querySelectorAll('.amb')].map(e => e.dataset.amb), scenes: document.querySelectorAll('.main-menu .seat-scene, .hqc .seat-scene, .menu-popup .seat-scene').length, wide: document.documentElement.scrollWidth - innerWidth, loading: /Carico la pagina/.test(document.querySelector('.page-wrap')?.textContent ?? ''), hidden: !el || el.getAttribute('aria-hidden') === 'true' }; })()`;
  await createCareerInPage(ctx, {}); await viewport(1280, 860); await goto(''); await waitFor(() => evaluate(`document.documentElement.dataset.place === 'menu'`));
  let seen = await evaluate(scan); is(!seen.kinds.length && !seen.scenes, `schermata iniziale: ${JSON.stringify(seen)}`);
  is(await evaluate(`document.querySelectorAll('.menu-hemi path').length === 4 && document.querySelector('.menu-hemi').getAttribute('aria-hidden') === 'true'`), 'la presentazione apre con l’emiciclo a tre colori');
  is(await evaluate(`[...document.querySelectorAll('.menu-hemi g path')].reduce((n, p) => n + (p.getAttribute('d').match(/M/g) ?? []).length, 0)`) === 400, 'l’emiciclo ha i 400 seggi della Camera');
  for (const [width, height] of [[320, 640], [390, 844], [568, 320], [667, 375], [812, 375], [932, 430], [768, 1024], [1280, 860]]) {
    await viewport(width, height, width < 1000); await pause(350);
    const wide = await evaluate(`[...document.querySelectorAll('.main-menu, .main-menu *')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.className || e.tagName).slice(0, 5)`);
    is(!wide.length, `schermata iniziale ${width}x${height}: tutto dentro lo schermo (${wide})`);
  }
  await viewport(1280, 860);
  for (const view of ['account', 'carica', 'guida', 'loghi']) {
    await goto(''); await waitFor(() => evaluate(`!!document.querySelector('[data-menu="${view}"]')`)); await evaluate(`document.querySelector('[data-menu="${view}"]').click(), true`); await waitFor(() => evaluate(`!!document.querySelector('.menu-popup')`)); await pause(300);
    seen = await evaluate(scan); is(!seen.kinds.length && !seen.scenes, `${view}: ${JSON.stringify(seen)}`);
  }
  await goto(''); await openCareer(ctx);
  for (const width of [1280, 390]) {
    await viewport(width, 860, width < 700); await pause(300);
    for (const page of PAGES) {
      await evaluate(`import('/src/core/store.js?v=${version}').then(m => (m.store.navigate('${page}'), true))`); await waitFor(async () => !(await evaluate(scan)).loading); await pause(260);
      seen = await evaluate(scan); const allowed = PLACES[page] ?? [];
      is(seen.kinds.every(k => allowed.includes(k)) && (!allowed.length || seen.kinds.length === 1) && !seen.scenes && seen.hidden, `${page} ${width}: ${JSON.stringify(seen)}`); is(seen.wide <= 0, `${page} ${width}: nessuno scorrimento orizzontale (${seen.wide})`);
      if (page === 'panoramica') {
        const home = await evaluate(`(() => { const a = document.querySelector('.hqc-action'), r = a.getBoundingClientRect(), last = a.lastElementChild.getBoundingClientRect(), first = a.firstElementChild.getBoundingClientRect(); return { place: !!a.querySelector('.hqc-place')?.textContent.trim(), waiting: a.querySelectorAll('.hqc-waiting li').length, shown: getComputedStyle(a.querySelector('.hqc-waiting') ?? a).display, top: first.top - r.top, bottom: r.bottom - last.bottom }; })()`);
        is(home.place && home.top >= 10 && home.bottom >= 10, `Home ${width}: la sede in parole, dentro il riquadro (${JSON.stringify(home)})`);
        is(home.waiting > 0 && (width < 700 ? home.shown === 'none' : home.shown === 'grid'), `Home ${width}: le decisioni in attesa per nome (${JSON.stringify(home)})`);
      }
    }
  }
});
console.log(`check-career-surfaces: ${checks} controlli, ${failures.length} falliti`); console.log(failures.length ? 'FAIL' : 'PASS'); process.exit(failures.length ? 1 : 0);
