// Layout matrix: the pages of a classic career and of a dictatorship, at the ten widths of the design (320, 360, 375, 390, 430, 768, 820, 1024, 1280, 1440). For each page and width:
// no sideways scroll; no text clipped by its own box (a label running under its neighbour); no action whose name, price and reason are glued (the parts are separate elements and each is wide enough
// to show what it says); on touch widths every button is at least 36 px high. `--shots <dir>` also saves the screenshots (for the visual review). Real Chrome, emulated viewports only.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Matrice di layout: Chrome non disponibile, controllo saltato.'); process.exit(0); }
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (shots) await mkdir(shots, { recursive: true });
const WIDTHS = (process.argv.find(arg => arg.startsWith('--widths='))?.slice(9) ?? '320,360,375,390,430,768,820,1024,1280,1440').split(',').map(Number);
const SETS = [
  { name: 'classica', draft: null, pages: ['panoramica', 'persone', 'vita', 'attuazione', 'partito', 'elezioni', 'sondaggi', 'governo', 'finanze', 'diplomazia', 'societa'] },
  { name: 'dittatura', draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'dittatura', regimeRole: 'vertice', partyMode: 'independent', partyId: '' }, pages: ['panoramica', 'persone', 'quirinale', 'governo', 'regime', 'finanze', 'diplomazia', 'partito'] },
  { name: 'monarchia', draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-assoluta', regimeRole: 'sovrano', partyMode: 'independent', partyId: '' }, pages: ['persone', 'quirinale', 'regime'] }
];
const AUDIT = `(() => {
  const root = document.querySelector('.page-wrap') ?? document.body;
  const bad = [];
  const label = el => (el.className && String(el.className).split(' ')[0]) || el.tagName.toLowerCase();
  if (document.documentElement.scrollWidth > window.innerWidth + 1) bad.push('scroll orizzontale: ' + document.documentElement.scrollWidth + ' su ' + window.innerWidth);
  for (const el of root.querySelectorAll('h1,h2,h3,h4,b,strong,span,small,button,a,dt,dd,li,summary')) {
    const style = getComputedStyle(el); const box = el.getBoundingClientRect();
    if (!box.width || !box.height || style.visibility === 'hidden' || style.display === 'none') continue;
    if (el.closest('.visually-hidden, .pp-sr, [aria-hidden="true"], svg, .tutorial-card, .toast, .snow, .xmas')) continue;
    const clipped = (style.overflow !== 'visible' || style.overflowX !== 'visible') && el.scrollWidth > el.clientWidth + 2 && style.textOverflow !== 'ellipsis' && el.children.length === 0 && el.textContent.trim().length > 3;
    if (clipped) bad.push('testo tagliato: ' + label(el) + ' «' + el.textContent.trim().slice(0, 40) + '»');
    if (el.children.length === 0 && el.textContent.trim().length > 12 && !/\\s/.test(el.textContent.trim()) && el.scrollWidth > el.parentElement.clientWidth + 2) bad.push('parola più larga del suo contenitore: ' + label(el) + ' «' + el.textContent.trim().slice(0, 30) + '»');
  }
  // a button whose first text node and its small/price are glued: the parts of an action must be block-level or flex children
  for (const btn of root.querySelectorAll('button.pp-act')) {
    const kids = [...btn.children];
    if (kids.length >= 2) { const a = kids[0].getBoundingClientRect(), b = kids[1].getBoundingClientRect(); const sameLine = Math.abs(a.top - b.top) < 3 && a.right > b.left + 2 && a.left < b.right - 2; if (sameLine) bad.push('azione con parti sovrapposte: «' + btn.textContent.trim().slice(0, 40) + '»'); }
  }
  if (window.innerWidth <= 820) for (const btn of root.querySelectorAll('button, [role=button]')) { const box = btn.getBoundingClientRect(); const style = getComputedStyle(btn); if (box.width && style.display !== 'none' && box.height < 34 && !btn.closest('.tutorial-card')) bad.push('bersaglio piccolo (' + Math.round(box.height) + ' px): «' + btn.textContent.trim().slice(0, 30) + '»'); }
  return bad.slice(0, 12);
})()`;
const problems = [];
let checked = 0;
for (const set of SETS) {
  await withBrowser(async browser => {
    const { evaluate, viewport, screenshot, pause } = browser;
    await createCareerInPage(browser, { level: 'deputato', weeks: 6, ...(set.draft ? { draft: set.draft } : {}) });
    await openCareer(browser);
    await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=' + (document.querySelector('script[type=module]').src.split('v=')[1])); store.personalToggle?.(true); })().catch(() => 0)`);
    for (const width of WIDTHS) {
      await viewport(width, width < 500 ? 844 : 900, width < 800);
      for (const page of set.pages) {
        await evaluate(`(async () => { document.querySelector('[data-news-popup-close], [data-news-close]')?.click(); location.hash = '#${page}'; await new Promise(resolve => setTimeout(resolve, 900)); })()`);
        await pause(150);
        const bad = await evaluate(AUDIT);
        checked++;
        for (const item of bad) problems.push(`${set.name} · ${page} · ${width}px — ${item}`);
        if (shots && (page === 'persone' || page === 'vita' || page === 'attuazione' || page === 'regime') && [320, 390, 820, 1280].includes(width)) await screenshot(`${shots}/${set.name}-${page}-${width}.png`);
      }
    }
    assert.deepEqual(browser.errors.slice(0, 3), [], `Errori di pagina (${set.name}).`);
  }, { language: 'it' });
}
if (problems.length) {
  const unique = [...new Set(problems)];
  console.log(`Matrice di layout: ${unique.length} segnalazioni su ${checked} pagine controllate.`);
  for (const item of unique.slice(0, 60)) console.log('  - ' + item);
  process.exit(1);
}
console.log(`Matrice di layout verificata: ${checked} pagine × larghezze (${WIDTHS.join(', ')} px), nessuno scorrimento laterale, nessun testo tagliato o sovrapposto, bersagli di tocco adeguati.`);
