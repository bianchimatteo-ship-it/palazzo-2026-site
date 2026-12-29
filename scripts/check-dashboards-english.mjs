// The six dashboards of «Cittadini e territori» (and the summary) in English, read screen by screen with the INDEPENDENT detector (scripts/lib/i18n-independent.mjs, which judges the shape of the text and
// does not rely on the phrase book): every text a person can read or hear (text, tooltips, accessible names, placeholders) must be English. Run in real Chrome on a career of 70 weeks, wide (1280) and
// phone (390), with the detail blocks open and every filter used once. Exit 1 when Italian is left.
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
import { COLLECT } from './lib/i18n-tour.mjs';
import { createIndependentDetector } from './lib/i18n-independent.mjs';
if (!chromeAvailable) { console.log('Cruscotti in inglese saltati: Chrome non trovato.'); process.exit(0); }
const detector = createIndependentDetector();
const found = new Map(); let analysed = 0;
await withBrowser(async ({ evaluate, goto, waitFor, pause, viewport, version }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 70, onboarding: true });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'en', newsPopup: 'off', sceneMotion: 'off' })); true`);
  await openCareer({ evaluate, goto, waitFor });
  await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('en')).then(() => true)`); await pause(1200);
  const scan = async screen => { for (const text of new Set(await evaluate(COLLECT))) { analysed++; const reason = detector.reasonOf(text); if (reason) { const item = found.get(text) ?? { reason, screens: new Set() }; item.screens.add(screen); found.set(text, item); } } };
  const dismiss = async () => { for (let i = 0; i < 4; i++) { const closed = await evaluate(`(() => { const overlay = [...document.querySelectorAll('body *')].find(el => getComputedStyle(el).position === 'fixed' && el.querySelector('button') && /Close|Continue|Chiudi|Continu/i.test(el.innerText)); const b = overlay && [...overlay.querySelectorAll('button')].find(x => /Close|Continue|Chiudi|Continu/i.test(x.innerText)); if (!b) return false; b.click(); return true; })()`); if (!closed) break; await pause(400); } };
  for (const [width, height] of [[1280, 900], [390, 844]]) {
    await viewport(width, height); await evaluate(`location.hash = '#paese'; true`); await pause(1200); await dismiss();
    await evaluate(`document.querySelector('[data-territory-level="nazionale"]')?.click(); true`); await pause(700); await dismiss();
    for (const id of ['sintesi', 'conti', 'sicurezza', 'temi', 'popolazione', 'media', 'fiducia']) {
      await evaluate(`document.querySelector('[data-dash-set="dashView|${id}"].cd-tab')?.click(); true`); await pause(500); await dismiss();
      await evaluate(`document.querySelectorAll('[data-country-dashboards] details:not([open])').forEach(d => d.setAttribute('open', '')); true`); await pause(150);
      await scan(`${width}/${id}`);
      for (const period of [13, 26, 52]) { await evaluate(`document.querySelector('[data-dash-set="dashPeriod|${period}"]')?.click(); true`); await pause(250); await scan(`${width}/${id}/period${period}`); }
    }
  }
});
console.log(`Cruscotti in inglese: ${analysed} testi analizzati, ${found.size} con italiano residuo.`);
for (const [text, item] of [...found]) console.log(`  - «${text}» (${item.reason}) in ${[...item.screens][0]}`);
process.exit(found.size ? 1 : 0);
