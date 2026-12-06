// Start-up measure (Chrome, local server): first paint, first contentful paint, time until the home is usable (the "Nuova partita" button exists), JS and CSS bytes loaded and number of requests,
// on a desktop viewport and on a phone one. Prints JSON; used to compare before/after a change: node scripts/measure-startup.mjs [label]
import { withBrowser } from './lib/browser.mjs';
const label = process.argv[2] ?? 'run';
const out = { label, runs: [] };
await withBrowser(async ({ evaluate, viewport, goto, waitFor: wait }) => {
  for (const [name, w, h, mobile] of [['desktop', 1280, 800, false], ['phone', 390, 800, true]]) {
    await viewport(w, h, mobile);
    const times = [];
    for (let i = 0; i < 3; i++) {
      await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it' })); true`);
      await goto();
      await wait(() => evaluate('Boolean(document.querySelector("[data-menu=nuova], .menu-new, [data-menu=continua]"))'));
      times.push(await evaluate(`(() => { const nav = performance.getEntriesByType('navigation')[0]; const paint = Object.fromEntries(performance.getEntriesByType('paint').map(p => [p.name, Math.round(p.startTime)])); const res = performance.getEntriesByType('resource'); const bytes = kind => Math.round(res.filter(r => r.name.includes(kind)).reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0) / 1024); return { fcp: paint['first-contentful-paint'] ?? null, dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), usable: Math.round(performance.now()), requests: res.length, jsKB: bytes('.js'), cssKB: bytes('.css'), imgKB: bytes('.webp') + bytes('.png') + bytes('.svg') }; })()`));
    }
    times.sort((a, b) => a.usable - b.usable);
    out.runs.push({ viewport: name, median: times[1], all: times.map(t => t.usable) });
  }
});
console.log(JSON.stringify(out));
