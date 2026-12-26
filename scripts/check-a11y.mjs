// Accessibility measured on the real pages (Chrome, 390 px): every control has a name a screen reader can read; every picture that carries meaning has a text alternative; every dialog is a labelled,
// modal dialog; tab strips say which tab is selected (not by colour alone); the keyboard reaches controls and shows where it is (a visible focus mark); the text keeps a readable contrast; with a larger
// font the page does not scroll sideways. It prints what it measured and fails on what it can prove is wrong. A contrast below 3:1 fails, below 4.5:1 is counted and printed (large text excepted).
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Accessibilità: saltata (Chrome non disponibile).'); process.exit(0); }
const PAGES = (process.env.A11Y_PAGES ?? 'panoramica,partito,persone,carriera,sondaggi,parlamento,governo,leggi,attuazione,elezioni,diplomazia,iniziative,archivio,impostazioni,paese,societa').split(',');
const MEASURE = `(() => {
  const visible = el => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0 && !el.closest('[hidden], [inert], [aria-hidden="true"]'); };
  const label = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  const nameOf = el => (el.getAttribute('aria-label') || '').trim() || (el.getAttribute('aria-labelledby') ? [...el.getAttribute('aria-labelledby').split(' ')].map(id => document.getElementById(id)?.textContent ?? '').join(' ').trim() : '') || (el.labels ? [...el.labels].map(l => l.textContent).join(' ').trim() : '') || (el.textContent || '').trim() || (el.getAttribute('title') || '').trim() || (el.querySelector('img[alt]:not([alt=""])') ? 'img' : '') || (el.tagName === 'INPUT' ? (el.getAttribute('placeholder') || '').trim() : '');
  const unnamed = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=switch], [role=checkbox]')].filter(visible).filter(el => !nameOf(el)).map(label);
  const noAlt = [...document.querySelectorAll('img')].filter(visible).filter(img => !img.hasAttribute('alt') && !img.closest('[aria-hidden="true"]')).map(label);
  const badDialog = [...document.querySelectorAll('[role=dialog], dialog[open]')].filter(visible).filter(d => !(d.getAttribute('aria-label') || d.getAttribute('aria-labelledby')) || (d.getAttribute('role') === 'dialog' && d.getAttribute('aria-modal') !== 'true')).map(label);
  const tabs = [...document.querySelectorAll('[role=tablist]')].filter(visible).map(list => ({ list: label(list), selected: list.querySelectorAll('[role=tab][aria-selected="true"]').length, tabs: list.querySelectorAll('[role=tab]').length })).filter(item => item.tabs && item.selected !== 1);
  // contrast of the text against the nearest solid background (elements over images or gradients are skipped: not measurable here)
  const parse = c => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const over = (top, bottom) => ({ r: top.r * top.a + bottom.r * (1 - top.a), g: top.g * top.a + bottom.g * (1 - top.a), b: top.b * top.a + bottom.b * (1 - top.a), a: 1 });
  const backdrop = el => { const layers = []; for (let p = el; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.backgroundImage !== 'none') return null; const c = parse(s.backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } } let base = { r: 12, g: 20, b: 16, a: 1 }; if (!layers.length || layers.at(-1).a < 1) base = parse(getComputedStyle(document.body).backgroundColor) ?? base; if (base.a < 1) base = { r: 12, g: 20, b: 16, a: 1 }; for (const layer of layers.reverse()) base = over(layer, base); return base; };
  const low = []; let measured = 0;
  for (const el of document.querySelectorAll('.page-wrap p, .page-wrap span, .page-wrap li, .page-wrap h1, .page-wrap h2, .page-wrap h3, .page-wrap button, .page-wrap a, .page-wrap label, .page-wrap td, .page-wrap th, .mobile-tabbar *')) {
    if (!visible(el) || el.closest(':disabled, [aria-disabled="true"], fieldset:disabled') || !el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const s = getComputedStyle(el); const fg = parse(s.color); const bg = backdrop(el); if (!fg || !bg) continue;
    const text = over({ ...fg, a: fg.a * (Number(s.opacity) || 1) }, bg); const l1 = lum(text), l2 = lum(bg); const ratio = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
    const size = parseFloat(s.fontSize); const large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
    measured++; if (ratio < (large ? 3 : 4.5)) low.push({ el: label(el), ratio: Math.round(ratio * 100) / 100, size, text: el.textContent.trim().slice(0, 28) });
  }
  const sizes = [...document.querySelectorAll('.page-wrap p, .page-wrap li, .page-wrap button')].filter(visible).map(el => parseFloat(getComputedStyle(el).fontSize));
  return { unnamed, noAlt, badDialog, tabs, low, measured, minFont: Math.min(...sizes), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
})()`;
await withBrowser(async browser => {
  const { evaluate, send, pause } = browser;
  await createCareerInPage(browser, { weeks: 2 }); await openCareer(browser); await pause(1500);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 1, mobile: true });
  const dismiss = () => evaluate(`document.querySelectorAll('[data-news-popup-close],[data-outcome-dismiss],[data-report-close],[data-tutorial="close"]').forEach(e => e.click()), true`);
  const totals = { unnamed: 0, noAlt: 0, badDialog: 0, tabs: 0, measured: 0, below45: 0, below3: 0 }; const problems = []; const worst = [];
  for (const page of PAGES) {
    await evaluate(`location.hash = '#${page}'; true`); await pause(1800); await dismiss(); await pause(200);
    const m = await evaluate(MEASURE);
    totals.unnamed += m.unnamed.length; totals.noAlt += m.noAlt.length; totals.badDialog += m.badDialog.length; totals.tabs += m.tabs.length; totals.measured += m.measured; totals.below45 += m.low.length; totals.below3 += m.low.filter(item => item.ratio < 3).length;
    if (m.unnamed.length) problems.push(`${page}: controlli senza nome: ${[...new Set(m.unnamed)].slice(0, 5).join(', ')}`);
    if (m.noAlt.length) problems.push(`${page}: immagini senza alt: ${[...new Set(m.noAlt)].slice(0, 5).join(', ')}`);
    if (m.badDialog.length) problems.push(`${page}: dialoghi senza nome o non modali: ${m.badDialog.join(', ')}`);
    if (m.tabs.length) problems.push(`${page}: gruppi di schede senza una sola scheda selezionata: ${JSON.stringify(m.tabs)}`);
    for (const item of m.low.filter(item => item.ratio < 3)) problems.push(`${page}: contrasto ${item.ratio}:1 (${item.el} «${item.text}», ${item.size}px)`);
    for (const item of m.low) worst.push({ page, ...item });
    // keyboard: Tab moves through controls and every focused control shows a mark (outline or shadow)
    await evaluate(`document.activeElement?.blur?.(); scrollTo(0,0); true`);
    let hidden = 0, stops = 0; const seen = new Set();
    for (let i = 0; i < 25; i++) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      const f = await evaluate(`(() => { const el = document.activeElement; if (!el || el === document.body) return null; const s = getComputedStyle(el); const mark = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none'); return { id: el.tagName + (el.id || '') + (el.className || '') + el.textContent.trim().slice(0, 12), mark, tag: el.tagName }; })()`);
      if (!f) continue; if (seen.has(f.id)) continue; seen.add(f.id); stops++; if (!f.mark) { hidden++; problems.push(`${page}: focus senza segno visibile su ${f.id.slice(0, 50)}`); }
    }
    assert.ok(stops >= 3 || page === 'archivio', `${page}: la tastiera raggiunge almeno 3 controlli (${stops}).`);
  }
  // larger text: the whole page grows and must not scroll sideways
  await evaluate(`document.documentElement.style.fontSize = '125%'; true`);
  const big = [];
  for (const page of ['panoramica', 'sondaggi', 'parlamento', 'impostazioni']) { await evaluate(`location.hash = '#${page}'; true`); await pause(1500); await dismiss(); const { sw, cw } = await evaluate(`({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })`); if (sw > cw + 1) big.push(`${page} (${sw} su ${cw})`); }
  if (big.length) problems.push(`Testo ingrandito al 125%: scroll orizzontale in ${big.join(', ')}`);
  await evaluate(`document.documentElement.style.fontSize = ''; true`);
  worst.sort((a, b) => a.ratio - b.ratio);
  console.log(`Accessibilità misurata su ${PAGES.length} pagine (390 px): ${totals.measured} testi misurati, ${totals.below45} sotto 4,5:1 (${totals.below3} sotto 3:1); controlli senza nome ${totals.unnamed}; immagini senza alt ${totals.noAlt}; dialoghi non a norma ${totals.badDialog}.`);
  if (worst.length) {
    const groups = new Map(); for (const item of worst) { const key = `${item.el} (${item.size}px)`; const g = groups.get(key) ?? { n: 0, min: 99, pages: new Set(), sample: item.text }; g.n++; g.min = Math.min(g.min, item.ratio); g.pages.add(item.page); groups.set(key, g); }
    console.log('Contrasti sotto 4,5:1 per elemento:', [...groups].sort((a, b) => b[1].n - a[1].n).slice(0, 14).map(([key, g]) => `${key} ×${g.n}, min ${g.min}:1 [${[...g.pages].slice(0, 3).join(',')}] «${g.sample}»`).join(' | '));
  }
  if (problems.length) { console.log(problems.slice(0, 40).map(item => '- ' + item).join('\n')); assert.fail(`${problems.length} problemi di accessibilità dimostrati.`); }
});
process.exit(0);
