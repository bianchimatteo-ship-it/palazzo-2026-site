// Visual QA of the Home of the alternative careers: the seven desks (one role each), desktop, tablet and phone. Output folder: argv[2].
// QA_STALE=1 reproduces the defect of a stale stylesheet (the rules of the desks missing, as with an old evolution.css served by the cache): the "before" pictures.
import { withBrowser, createCareerInPage, openCareer } from './lib/browser.mjs';
const out = process.argv[2] ?? '.';
const stale = process.env.QA_STALE === '1';
const widths = (process.env.QA_WIDTHS ?? '1280,390').split(',').map(Number);
const cases = [['monarchia-assoluta', 'sovrano'], ['monarchia-assoluta', 'corte'], ['monarchia-costituzionale', 'dirigente'], ['dittatura', 'vertice'], ['dittatura', 'gerarca'], ['crisi-di-regime', 'capo-stato'], ['dittatura', 'oppositore']];
const only = process.env.QA_ROLES ? process.env.QA_ROLES.split(',') : null;
const heights = { 1280: 900, 820: 1180, 390: 844 };
await withBrowser(async page => {
  for (const [scenario, role] of cases) {
    if (only && !only.includes(role)) continue;
    await createCareerInPage(page, { level: 'deputato', draft: { gameMode: 'sandbox', modeFamily: 'alternativa', scenario, regimeRole: role }, weeks: 2 });
    for (const w of widths) {
      await page.viewport(w, heights[w] ?? 900);
      await openCareer(page);
      if (stale) await page.evaluate(`(() => { for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch { continue; } for (let i = rules.length - 1; i >= 0; i--) if (/\\.ph[-{ :,.]|\\.ph$/.test(rules[i].selectorText ?? rules[i].cssText.slice(0, 200))) sheet.deleteRule(i); } })()`);
      const info = await page.evaluate(`(() => { const ph = document.querySelector('[data-power-home]'); if (!ph) return null; ph.scrollIntoView({ block: 'start' }); window.scrollBy(0, -8);
        const box = el => el ? Math.round(el.getBoundingClientRect().width) + 'x' + Math.round(el.getBoundingClientRect().height) : null;
        return { kind: ph.dataset.powerHome, actions: ph.querySelectorAll('[data-regime-act]').length, radar: box(ph.querySelector('.ph-radar svg')), gauge: box(ph.querySelector('.ph-gauge svg')), clock: box(ph.querySelector('.ph-clock')), overflow: document.documentElement.scrollWidth > innerWidth }; })()`);
      console.log(scenario, role, w, JSON.stringify(info));
      await page.pause(700);
      await page.screenshot(`${out}/home-${role}-${w}${stale ? '-prima' : ''}.png`);
    }
  }
  if (page.errors.length) console.log('ERRORS', page.errors.slice(0, 5));
}, { language: 'it' });
