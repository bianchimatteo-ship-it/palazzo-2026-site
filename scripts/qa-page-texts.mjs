// QA aid: the first words of every page for a scenario (what a mode shows where it should not). Usage: node scripts/qa-page-texts.mjs <scenario> <role> [pages]
import { withBrowser, createCareerInPage, openCareer } from './lib/browser.mjs';
const [scenario = 'dittatura', role = '', list = 'panoramica,partito,persone,finanze,partiti-lista,elezioni,risultati,sondaggi,parlamento,governo,quirinale,leggi,attuazione,iniziative,referendum,societa,diplomazia,vita,regime,rivoluzione'] = process.argv.slice(2);
await withBrowser(async page => {
  await createCareerInPage(page, { level: 'deputato', weeks: 4, draft: scenario === 'classica' ? {} : { gameMode: 'sandbox', modeFamily: 'alternativa', scenario, regimeRole: role || undefined, partyMode: 'independent', partyId: '' } });
  await page.viewport(1280, 900);
  await openCareer(page);
  for (const id of list.split(',')) {
    await page.evaluate(`(async () => { document.querySelector('[data-news-close], .news-popup [data-close]')?.click(); location.hash = '#${id}'; await new Promise(r => setTimeout(r, 1500)); })()`);
    const text = await page.evaluate(`(document.querySelector('.page-wrap')?.innerText ?? '').replace(/\\s+/g, ' ').slice(0, 230)`);
    console.log(id.padEnd(13), '|', text);
  }
  const nav = await page.evaluate(`[...document.querySelectorAll('.nav-item, .subnav a, .section-subnav a')].map(a => a.textContent.trim().replace(/\\s+/g,' ')).slice(0, 40).join(' · ')`);
  console.log('NAV', nav);
  if (page.errors.length) console.log('ERRORS', page.errors.slice(0, 3));
}, { language: 'it' });
