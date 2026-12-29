// Visual QA of the main pages at 320/360/390/430/768/820/1024/1280: no horizontal overflow (the page, and no element past the right edge), screenshots in docs/qa/screenshots/pagine/.
// Usage: node scripts/measure-pages.mjs [page ...]  (page = hash of the app: home, partito, persone, finanze, diplomazia, paese, sondaggi, leggi, percorso, ...)
import { mkdirSync } from 'node:fs';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Pagine: Chrome non trovato, controllo saltato.'); process.exit(0); }
const out = new URL('../docs/qa/screenshots/pagine/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const pages = process.argv.slice(2).length ? process.argv.slice(2) : ['home', 'partito', 'persone', 'finanze', 'diplomazia', 'paese', 'sondaggi', 'leggi', 'percorso'];
const WIDTHS = [[1280, 900], [1024, 800], [820, 1000], [768, 1000], [430, 900], [390, 844], [360, 780], [320, 740]];
let bad = 0;
await withBrowser(async ({ evaluate, goto, waitFor, pause, screenshot, viewport, errors, version }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 70, onboarding: true });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'off' })); true`);
  await openCareer({ evaluate, goto, waitFor });
  const dismiss = async () => { for (let i = 0; i < 4; i++) { const closed = await evaluate(`(() => { const o = [...document.querySelectorAll('body *')].find(el => getComputedStyle(el).position === 'fixed' && el.querySelector('button') && /Chiudi|Continua|Ok|Inizia/i.test(el.innerText) && el.offsetHeight > 120); const b = o && [...o.querySelectorAll('button')].find(x => /Chiudi|Continua|Ok|Inizia/i.test(x.innerText)); if (b) { b.click(); return true; } return false; })()`); if (!closed) break; await pause(300); } };
  for (const page of pages) for (const [w, h] of WIDTHS) {
    await viewport(w, h);
    await evaluate(`location.hash = '#${page}'; true`); await pause(900); await dismiss();
    const r = await evaluate(`(() => { const W = document.documentElement.clientWidth; const inScroller = el => { for (let p = el.parentElement; p && !p.classList.contains('page-wrap'); p = p.parentElement) { const o = getComputedStyle(p).overflowX; if ((o === 'auto' || o === 'scroll') && p.getBoundingClientRect().right <= W + 2 && p.scrollWidth > p.clientWidth) return true; } return false; }; const wide = [...document.querySelectorAll('.page-wrap *')].filter(el => { const b = el.getBoundingClientRect(); return b.width > 0 && b.right > W + 2 && !inScroller(el) && !el.closest('[data-allow-scroll],.rh-wrap,.table-scroll,.tab-strip,[role=tablist]') && getComputedStyle(el).position !== 'fixed' && !(el.closest('.cd-tabs,.hq-tabs,.tabs,.sub-tabs')); }).slice(0, 3).map(el => (el.getAttribute('class') || el.tagName).slice(0, 40) + ' in ' + (el.parentElement?.getAttribute('class') || el.parentElement?.tagName || '').slice(0, 30) + ':' + Math.round(el.getBoundingClientRect().right)); return { over: document.documentElement.scrollWidth - W, wide }; })()`);
    if (r.over > 1 || r.wide.length) { bad++; console.log(`SBORDA ${page} ${w}: pagina +${r.over}, elementi ${r.wide.join(', ')}`); }
    await screenshot(`${out}${page}-${w}.png`);
  }
  if (errors.length) { bad++; console.log('Errori JS:', errors.slice(0, 3).join(' | ')); }
});
console.log(bad ? `Pagine: ${bad} problemi.` : `Pagine: nessun overflow orizzontale su ${pages.length} pagine × ${WIDTHS.length} larghezze.`);
process.exit(bad ? 1 : 0);
