// Visual QA of the Home of the alternative careers (one screenshot per role, desktop and phone). Output folder: argv[2].
import { withBrowser, createCareerInPage, openCareer } from './lib/browser.mjs';
const out = process.argv[2] ?? '.';
const cases = [['monarchia-assoluta', 'sovrano'], ['monarchia-assoluta', 'corte'], ['dittatura', 'vertice'], ['dittatura', 'oppositore'], ['crisi-di-regime', 'capo-stato']];
await withBrowser(async page => {
  for (const [scenario, role] of cases) {
    await createCareerInPage(page, { level: 'deputato', draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario, regimeRole: role }, weeks: 2 });
    for (const [w, h] of [[1280, 900], [390, 844]]) {
      await page.viewport(w, h);
      await openCareer(page);
      const info = await page.evaluate(`(() => { const ph = document.querySelector('[data-power-home]'); if (!ph) return null; ph.scrollIntoView({ block: 'start' }); window.scrollBy(0, -8); return { kind: ph.dataset.powerHome, title: ph.querySelector('h2')?.innerText, actions: ph.querySelectorAll('[data-regime-act]').length, nav: [...document.querySelectorAll('.main-nav .nav-item span')].map(s => s.innerText).join('|') }; })()`);
      console.log(scenario, role, w, JSON.stringify(info));
      await page.pause(700);
      await page.screenshot(`${out}/home-${role}-${w}.png`);
    }
  }
  if (page.errors.length) console.log('ERRORS', page.errors.slice(0, 5));
}, { language: 'it' });
