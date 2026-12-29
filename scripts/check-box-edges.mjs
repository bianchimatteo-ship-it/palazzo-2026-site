// Every page of the career measured with the same rule as the social pages (lib/box-audit.mjs): no word against the edge of its card, over a picture or another word, broken in the middle, or out of the screen; each tab of each page is opened.
//   node scripts/check-box-edges.mjs [--widths=320,390] [--pages=a,b] [--lang=it] [--theme=standard]        (the pages are shared out between three browsers)
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
import { boxAudit } from './lib/box-audit.mjs';
if (!chromeAvailable) { console.error('SKIPPED: Chrome non trovato.'); process.exit(process.env.REQUIRE_CHROME ? 1 : 0); }
const arg = (name, value) => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1] ?? value, WIDTHS = arg('widths', '390,1440').split(',').map(Number), language = arg('lang', 'it');
const PAGES = arg('pages', 'panoramica,attivita,partito,organizzazione,persone,carriera,finanze,elezioni,sondaggi,programma,leggi,governo,parlamento,istituzioni,territorio,paese,societa,diplomazia,notizie,archivio,politici,trattative,profilo,impostazioni,guida').split(',');
const STANDARD = arg('theme', '') === 'standard';
const problems = []; let views = 0, lines = 0, boxes = 0; const skipped = new Set();
await Promise.all([0, 1, 2].map(part => PAGES.filter((_, i) => i % 3 === part)).filter(list => list.length).map(list => withBrowser(async ({ evaluate, goto, waitFor, pause, viewport, errors, version }) => {
  await createCareerInPage({ evaluate, version }, { weeks: 4, name: ['Anna', 'Bianchi'] }); await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', sceneMotion: 'off', language: '${language}', weeklyReport: 'off' })), true`); await viewport(1440, 900); await openCareer({ evaluate, goto, waitFor });
  for (const page of list) { await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); store.navigate('${page}'); return true; })()`); await pause(600); if (!await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const s = store.getState(); return s.ui.activePage === '${page}'; })()`)) { skipped.add(page); continue; }
    if (STANDARD) await evaluate(`(delete document.documentElement.dataset.season, true)`);   // the look of the rest of the year
    for (const width of WIDTHS) { await viewport(width, width < 700 ? 844 : 900); await pause(260); const tabs = Math.min(10, await evaluate(`document.querySelectorAll('.page-wrap .sx-tabs [role=tab], .page-wrap .sx-tabs button').length`));
      for (let i = 0; i < Math.max(1, tabs); i++) { if (tabs) { await evaluate(`(document.querySelectorAll('.page-wrap .sx-tabs [role=tab], .page-wrap .sx-tabs button')[${i}]?.click(), true)`); await pause(330); } const out = await evaluate(boxAudit('.page-wrap', { card: 9, top: 6 })); views++; lines += out.lines; boxes += out.boxes; for (const item of out.bad) problems.push(`${width} px · ${page}${tabs ? ` ${i + 1}` : ''}: ${item}`); } } }
  if (errors.length) problems.push(`errori in pagina: ${errors.slice(0, 2).join(' | ')}`);
}, { limit: 400_000, language })));
if (skipped.size) console.log(`Pagine che questa carriera non apre: ${[...skipped].join(', ')}.`);
if (problems.length || boxes < views * 3) { console.error(`Riquadri: ${problems.length} problemi in ${views} viste (${boxes} riquadri, ${lines} righe)\n${problems.join('\n')}`); process.exit(1); }
console.log(`Riquadri della carriera verificati in Chrome${STANDARD ? ' (senza veste di stagione)' : ''}: ${views} viste a ${WIDTHS.join(', ')} px, ${boxes} riquadri e ${lines} righe misurati.`);
