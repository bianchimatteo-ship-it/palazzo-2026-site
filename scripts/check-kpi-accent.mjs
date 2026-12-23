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
});
console.log(`check-kpi-accent: ${checks} controlli, ${failures.length} falliti`); console.log(failures.length ? 'FAIL' : 'PASS'); process.exit(failures.length ? 1 : 0);
