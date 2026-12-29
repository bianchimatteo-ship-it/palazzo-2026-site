// Screenshots of the Christmas theme (home and Settings) at several widths, for the QA folder: node scripts/shot-natale.mjs <dir>
import { withBrowser } from './lib/browser.mjs';
const dir = process.argv[2] ?? 'docs/qa/screenshots/rc-natale';
await withBrowser(async ({ evaluate, viewport, screenshot, waitFor: wait, goto }) => {
  for (const [w, h] of [[390, 800], [1280, 800]]) {
    await viewport(w, h, w < 600);
    await evaluate(`(async () => { const m = await import('/src/core/season.js'); m.applySeason(document.documentElement, new Date('2026-12-10T12:00:00Z')); document.querySelectorAll('[data-menu-close]').forEach(b => b.click()); })()`);
    await new Promise(r => setTimeout(r, 600));
    await screenshot(`${dir}/natale-home-${w}.png`);
  }
}, { language: 'it' });
