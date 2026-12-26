// «PER TIPO DI VOTO» IN THE REAL PAGE: the five kinds of vote, in five languages and at every width, with the console clean and nothing out of the page.
// node scripts/check-vote-types-ui.mjs [--lang=it] [--shots=folder] [--level=comunale] [--widths=1280,390]
import { mkdirSync } from 'node:fs';
import { chromeAvailable, createCareerInPage, openCareer, pause, waitFor, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: NON ESEGUITO.'); process.exit(0); }
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback, OUT = arg('shots', null), LANG = arg('lang', 'it'), LEVEL = arg('level', 'comunale'), WIDTHS = arg('widths', '1280,1024,768,430,390,360,320').split(',').map(Number); if (OUT) mkdirSync(OUT, { recursive: true });
let passed = 0; const failures = [], ok = (cond, label, extra = '') => { if (cond) passed++; else { failures.push(label); console.log(`FAIL ${label} ${String(extra).slice(0, 700)}`); } };
await withBrowser(async b => {
  await b.viewport(1280, 900, false); await b.goto(); await createCareerInPage(b, { level: LEVEL, weeks: 6 }); await openCareer(b);
  await b.evaluate("location.hash = '#sondaggi'; true"); await pause(900);
  const open = async () => { await waitFor(() => b.evaluate("!!document.querySelector('[data-section-tab=\"osservatorio\"][data-section-tab-value=\"tipi\"]')"), 15000); await b.evaluate("document.querySelector('[data-section-tab=\"osservatorio\"][data-section-tab-value=\"tipi\"]').click()"); await waitFor(() => b.evaluate("!!document.querySelector('.vt-tabs')"), 9000); };
  await open();
  for (const type of ['politiche', 'europee', 'regionali', 'provinciali', 'comunali']) {
    await b.viewport(1280, 900, false); await b.evaluate(`document.querySelector('.vt-tab[data-view-filter-value="${type}"]').click()`); await pause(600); ok(await b.evaluate(`document.querySelector('.vt-tab[aria-selected="true"]')?.dataset.viewFilterValue === '${type}'`), `${type}: la scheda si apre`);
    for (const w of WIDTHS) {
      await b.viewport(w, w < 700 ? 844 : 900, w < 700); await pause(350);
      const bad = await b.evaluate(`(() => { const out = []; if (document.documentElement.scrollWidth > innerWidth + 1) out.push('pagina più larga di ' + (document.documentElement.scrollWidth - innerWidth)); const root = document.querySelector('.vt-tabs').closest('.page-wrap') ?? document.body;
        for (const e of root.querySelectorAll('.vt-head *, .vt-grid *, .poll-panel *')) { if (!e.childElementCount && e.textContent.trim()) { const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; let clip = e; while (clip && clip !== root && !/auto|scroll|hidden/.test(getComputedStyle(clip).overflowX)) clip = clip.parentElement; if ((r.right > innerWidth + 1 || r.left < -1) && (!clip || clip === root)) out.push('fuori: ' + e.textContent.trim().slice(0, 40)); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).textOverflow === 'ellipsis' && getComputedStyle(e).overflow === 'hidden' && e.clientWidth) out.push('tagliato: ' + e.textContent.trim().slice(0, 40)); } } return [...new Set(out)].slice(0, 12); })()`);
      ok(!bad.length, `${type} a ${w} px`, bad.join(' | '));
      if (OUT) { const h = await b.evaluate("Math.min(6000, document.documentElement.scrollHeight)"); await b.viewport(w, h, w < 700); await pause(350); await b.screenshot(`${OUT}/tipo-${type}-${w}-${LANG}.png`); }
    }
  }
  ok(!b.errors.length, 'nessun errore in console', b.errors.slice(0, 3).join(' | '));
}, { language: LANG }).catch(error => { failures.push(error.message); console.log(`FAIL interrotta: ${error.stack?.slice(0, 600)}`); });
console.log(`check-vote-types-ui (${LANG}, ${LEVEL}): ${passed} superati, ${failures.length} falliti`); process.exit(failures.length ? 1 : 0);
