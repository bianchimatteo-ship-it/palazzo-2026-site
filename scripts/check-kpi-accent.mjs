// The coloured accents of the cards stay inside their card: on the pages of a career, at desktop and phone width, no thin decorative line (a ::before or ::after of up to 5 px, or a border) goes past the box it belongs to or cuts across its
// rounded corners. The four boxes of the week (days, funds, political capital, consensus) are looked at one by one.      node scripts/check-kpi-accent.mjs [--shots=folder]
import { mkdirSync } from 'node:fs';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non trovato: verifica saltata.'); process.exit(0); }
const out = process.argv.find(a => a.startsWith('--shots='))?.slice(8) ?? null; if (out) mkdirSync(out, { recursive: true });
const PAGES = ['panoramica', 'agenda', 'partito', 'sondaggi', 'finanze', 'parlamento', 'paese', 'notizie', 'ricompense', 'calendario', 'elezioni', 'risultati'];
let checks = 0; const failures = [], is = (value, label) => { checks++; if (!value) { failures.push(label); console.error('FAIL', label); } };
await withBrowser(async ctx => {
  const { evaluate, viewport, pause, goto, base } = ctx; await createCareerInPage(ctx, {}); await openCareer(ctx);
  for (const width of [1280, 390]) {
    await viewport(width, 900); await pause(500);
    for (const page of PAGES) {
      await evaluate(`(document.querySelector('.sidebar [data-nav="${page}"], [data-nav="${page}"]') ?? document.body).click(), true`); await pause(900);
      const bad = await evaluate(`(() => { const out = []; for (const e of document.querySelectorAll('main *, .page-wrap *')) { const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; const radius = parseFloat(c.borderBottomLeftRadius) || 0;
        for (const w of ['::before', '::after']) { const a = getComputedStyle(e, w); if (a.content === 'none' || a.position !== 'absolute' || a.display === 'none') continue; const h = parseFloat(a.height), width = parseFloat(a.width); if (!(h > 0 && h <= 5 && width > 40)) continue;
          const clipped = c.overflowX !== 'visible', left = parseFloat(a.left), over = width > r.width + 1, corner = radius > 6 && left < 2 && width > r.width - 6 && !clipped && !(parseFloat(a.borderTopLeftRadius) >= 6 || parseFloat(a.borderBottomLeftRadius) >= 6);
          if (c.position === 'static' || (over && !clipped) || corner) out.push(e.className?.toString().slice(0, 60) + w); } } return [...new Set(out)]; })()`);
      is(!bad.length, `${page} ${width}: ${bad.join(', ')}`);
      if (page === 'panoramica') {
        const cards = await evaluate(`[...document.querySelectorAll('.hqc-resource-link')].map(e => { const c = getComputedStyle(e); return { clip: c.overflowX === 'hidden', radius: parseFloat(c.borderRadius), cut: [...e.children].some(x => x.getBoundingClientRect().bottom > e.getBoundingClientRect().bottom + 1 || x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline') }; })`);
        is(cards.length === 4 && cards.every(x => x.clip && x.radius >= 8 && !x.cut), `le quattro card a ${width}: accento dentro il bordo arrotondato, contenuto intero (${JSON.stringify(cards)})`);
        if (out) { await evaluate(`document.querySelector('.hqc-resources').scrollIntoView({ block: 'center' }), true`); await pause(200); await ctx.screenshot(`${out}/kpi-dopo-${width}.png`); }
      }
    }
  }
  // the Home at the eight widths: no pseudo-element, shadow or child of a card reaches past its box, no page wider than the screen, and the PIXELS of the space between the cards are the ones of the page with the cards hidden
  await evaluate(`(document.querySelector('[data-nav="panoramica"]') ?? document.body).click(), true`); await pause(900);
  await evaluate(`(() => { const s = document.createElement('style'); s.id = 'kpi-test'; s.textContent = '.season-scene,[class*="season"],[class*="snow"],.news-popup{visibility:hidden!important} *,*::before,*::after{animation:none!important;transition:none!important}'; document.head.append(s); })(), true`);
  for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440]) {
    await viewport(width, 900); await pause(450); await evaluate(`document.documentElement.removeAttribute('data-season'), document.querySelectorAll('[class*="xmas"]').forEach(e => e.remove()), true`); /* a snowflake of the Christmas background is not a line */ await evaluate(`document.querySelector('.hqc-resources').scrollIntoView({ block: 'center' }), true`); await pause(200);
    const seen = await evaluate(`(() => { const out = [], cards = [...document.querySelectorAll('.hqc-resource-link')];
      for (const card of cards) { const box = card.getBoundingClientRect(); for (const e of [card, ...card.querySelectorAll('*')]) { const own = e.getBoundingClientRect(); if (!own.width) continue; if (own.left < box.left - .5 || own.right > box.right + .5 || own.bottom > box.bottom + .5 || own.top < box.top - .5) out.push('figlio ' + (e.className || e.tagName));
        for (const w of ['::before', '::after']) { const a = getComputedStyle(e, w); if (a.content === 'none' || a.content === 'normal' || a.display === 'none') continue; const wide = parseFloat(a.width), left = parseFloat(a.left) || 0; if (a.position === 'fixed' || (a.position === 'absolute' && getComputedStyle(e).position === 'static') || own.left + left < box.left - .5 || own.left + left + wide > box.right + .5) out.push(w + ' di ' + (e.className || e.tagName)); } } }
      const boxes = cards.map(c => c.getBoundingClientRect()), all = document.querySelector('.hqc-resources').getBoundingClientRect(); return { out: [...new Set(out)], n: cards.length, wide: document.documentElement.scrollWidth - innerWidth, boxes: boxes.map(b => [b.left, b.top, b.right, b.bottom]), all: [all.left, all.top, all.right, all.bottom] }; })()`);
    is(seen.n === 4 && !seen.out.length, `Home ${width}: niente esce dalle quattro card (${seen.out.join(', ')})`); is(seen.wide <= 0, `Home ${width}: nessuno scorrimento orizzontale (${seen.wide})`);
    // the gap between two neighbours, away from the soft shadow: a coloured line would be far more saturated than the dark background
    const shot = await ctx.send('Page.captureScreenshot', { format: 'png' }); const line = await evaluate(`(async () => { const img = new Image(); img.src = 'data:image/png;base64,${shot.data}'; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const boxes = ${JSON.stringify(seen.boxes)}; let worst = 0; for (let i = 0; i < boxes.length; i++) for (let j = 0; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; if (i === j || Math.abs(a[1] - b[1]) > 2 || b[0] <= a[2] || b[0] - a[2] > 30) continue; for (let x = Math.ceil(a[2]) + 1; x < Math.floor(b[0]) - 1; x++) for (let y = Math.round(a[3]) - 14; y < a[3] + 3; y++) { const p = g.getImageData(x, y, 1, 1).data; worst = Math.max(worst, Math.max(p[0], p[1], p[2])); } } return worst; })()`);
    is(line < 60, `Home ${width}: fra una card e l’altra solo lo sfondo (massimo ${line}/255)`);
    if (out) await ctx.screenshot(`${out}/kpi-home-${width}.png`);
  }
});
console.log(`check-kpi-accent: ${checks} controlli, ${failures.length} falliti`); console.log(failures.length ? 'FAIL' : 'PASS'); process.exit(failures.length ? 1 : 0);
