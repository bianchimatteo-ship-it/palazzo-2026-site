// Visual QA of the pages of a career (screenshots of the top of each page). Usage: node scripts/qa-pages.mjs <out> <page,page,...> [width] [scenario] [role]
import { withBrowser, createCareerInPage, openCareer } from './lib/browser.mjs';
const [out = '.', list = 'finanze', width = '1280', scenario = '', role = ''] = process.argv.slice(2);
await withBrowser(async page => {
  await createCareerInPage(page, { level: 'deputato', weeks: 6, draft: scenario ? { gameMode: 'sandbox', modeFamily: 'alternativa', scenario, regimeRole: role || undefined, partyMode: 'independent', partyId: '' } : {} });
  await page.viewport(Number(width), 900);
  await openCareer(page);
  for (const id of list.split(',')) {
    await page.evaluate(`(async () => { document.querySelector('[data-news-close], .news-popup [data-close]')?.click(); location.hash = '#${id}'; await new Promise(r => setTimeout(r, 1600)); window.scrollTo(0, ${Number(process.env.QA_SCROLL ?? 0)}); return true; })()`);
    await page.pause(600);
    await page.screenshot(`${out}/page-${id}-${width}${scenario ? '-' + scenario : ''}.png`);
    console.log(id, await page.evaluate(`document.querySelector('.page-wrap')?.innerText.length ?? 0`));
  }
  if (page.errors.length) console.log('ERRORS', page.errors.slice(0, 5));
}, { language: 'it' });
