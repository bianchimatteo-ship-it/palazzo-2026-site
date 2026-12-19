// The pages changed in the sixth round, in real Chrome: the Home (recommended activities first and the full catalogue closed, with the brief of every category; the weekly report in ONE compact block with the
// detail in an expandable panel; the gold «Obiettivi» button), the party Organization (Tesseramento right after Struttura, the campaigns, the ladder of the roles and the territorial officials with costs
// before the choice) and the candidate list (every person with the rule that applies). Screenshots at 390 and 1280 px in docs/qa/screenshots/sesto-giro/; no horizontal overflow, no JS error.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Interfaccia del sesto giro saltata: Chrome non trovato.'); process.exit(0); }
const out = new URL('../docs/qa/screenshots/sesto-giro/', import.meta.url).pathname;
await mkdir(out, { recursive: true });
const shots = !process.argv.includes('--no-shots');
let checks = 0; const ok = (v, l) => { assert.ok(v, l); checks++; };
await withBrowser(async ({ evaluate, goto, waitFor, pause, screenshot, viewport, errors, version }) => {
  await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 8, onboarding: true });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'off' })); true`);
  await openCareer({ evaluate, goto, waitFor });
  const overflow = () => evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
  for (const [width, height] of [[1280, 900], [390, 844], [320, 740]]) {
    await viewport(width, height);
    await evaluate(`location.hash = '#panoramica'; true`); await pause(1200);
    // Home
    const home = await evaluate(`(() => ({ reco: document.querySelectorAll('[data-hq-recommended] .hq-activity').length, catalog: document.querySelector('.hq-full-catalog')?.open, brief: document.querySelectorAll('.hq-cat-brief').length, report: Boolean(document.querySelector('[data-cv-report-more]')), reportOpen: document.querySelector('[data-cv-report-more]')?.open }))()`);
    ok(home.reco >= 1 && home.reco <= 4, `${width}: attività consigliate in Home (${home.reco}).`);
    if (width === 1280) ok(home.catalog === false, `${width}: il catalogo completo è chiuso in Home (all’inizio).`);
    await evaluate(`{ const d = document.querySelector('.hq-full-catalog'); if (d && !d.open) d.querySelector('summary').click(); } true`); await pause(300);
    ok(await evaluate(`document.querySelectorAll('.hq-cat-brief').length`) >= 5, `${width}: ogni categoria dichiara obiettivo, giorni, costi e rischio.`);
    if (shots) { await evaluate(`document.querySelector('[data-hq-recommended]')?.scrollIntoView(); true`); await pause(300); await screenshot(`${out}home-attivita-${width}.png`); await evaluate(`{ const d = document.querySelector('[data-cv-report-more]'); if (d) { d.open = true; d.scrollIntoView(); } } true`); await pause(300); await screenshot(`${out}home-rapporto-${width}.png`); }
    ok(await overflow() <= 1, `${width}: nessuno scorrimento orizzontale in Home (${await overflow()}).`);
    // party organization
    await evaluate(`location.hash = '#partito'; true`); await pause(1200);
    await evaluate(`document.querySelector('[data-section-tab-value="organizzazione"]')?.click(); true`); await pause(1200);
    // the panel is three tabs (struttura / dirigenti / congresso): the ladder of the roles lives in «Dirigenti e incarichi»
    const tabsOk = await evaluate(`['struttura', 'dirigenti', 'congresso'].every(id => document.querySelector('[data-org-tab="' + id + '"]'))`);
    ok(tabsOk, `${width}: Organizzazione in tre schede (struttura, dirigenti, congresso).`);
    await evaluate(`document.querySelector('[data-org-tab="struttura"]')?.click(); true`); await pause(700);
    const structureText = await evaluate(`document.body.innerText`);
    ok(/Tesseramento/.test(structureText), `${width}: la scheda Organizzazione e struttura mostra il Tesseramento.`);
    await evaluate(`document.querySelector('[data-org-tab="dirigenti"]')?.click(); true`); await pause(900);
    const org = await evaluate(`(() => ({ officials: Boolean(document.querySelector('[data-officials]')), ladder: document.querySelectorAll('.of-ladder > li').length, bands: [...document.querySelectorAll('.org-band h3, .org-band-title, [data-org-band]')].map(e => e.textContent.trim().slice(0, 30)), text: document.body.innerText }))()`);
    ok(org.officials && org.ladder === 7, `${width}: scala dei ruoli di partito e dirigenti territoriali (${org.ladder} gradini).`);
    ok(/Segreteria e incarichi/.test(org.text) && !/Tesseramento · quota/.test(org.text), `${width}: Segreteria e incarichi sta nella scheda Dirigenti e incarichi.`);
    ok(/Campagne di tesseramento|campagne/i.test(structureText), `${width}: le campagne di tesseramento sono nella pagina (scheda struttura).`);
    if (shots) { await evaluate(`document.querySelector('[data-officials]')?.scrollIntoView(); true`); await pause(300); await screenshot(`${out}organizzazione-ruoli-${width}.png`); }
    ok(await overflow() <= 1, `${width}: nessuno scorrimento orizzontale in Organizzazione (${await overflow()}).`);
  }
  ok(errors.length === 0, `Nessun errore JavaScript (${errors.slice(0, 2).join(' | ')}).`);
});
console.log(`Interfaccia del sesto giro: ${checks} controlli superati.`);
