// While a scene or the election night is open the store refuses everything that is not a read (store.js, NIGHT_ALLOWED). The page behind keeps being drawn: a read of the page that is not on that list stops the drawing
// half way, and the player sees an error at the start of the night (seen with «Elezioni» open). Here a scene is open while EVERY page and tab is drawn, in Chrome: no drawing may stop.
import assert from 'node:assert/strict';
import { withBrowser, createCareerInPage, openCareer, chromeAvailable } from './lib/browser.mjs';
import { PAGES } from './lib/i18n-tour.mjs';

if (!chromeAvailable) { console.log('Scene aperte da ogni pagina: saltato, Chrome non trovato (imposta CHROME_PATH).'); process.exit(0); }
const problems = []; let screens = 0;
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, viewport, version }) => {
  await viewport(1280, 900, false);
  await createCareerInPage({ evaluate, version }, { level: 'deputato', onboarding: true, extra: '' });
  await openCareer({ evaluate, goto, waitFor: wait });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', sceneMotion: 'off' })); true`);
  const S = body => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${body} })()`);
  await evaluate(`globalThis.__stops = []; addEventListener('error', event => __stops.push(String(event.message))); addEventListener('unhandledrejection', event => __stops.push(String(event.reason?.message ?? event.reason))); true`);
  // the night and the scenes start from «Elezioni» most of the time: that page first, with the scene really opened from it
  await S(`store.navigate('elezioni'); return true;`); await pause(900);
  const opened = await S(`try { await store.startActivityScene('riunione', { quick: false }); return store.getState().scene ? 'aperta' : 'nessuna scena'; } catch (error) { return String(error.message); }`);
  if (opened !== 'aperta') problems.push(`elezioni: ${opened}`);
  await pause(400); assert.ok(await evaluate(`Boolean(document.querySelector('.scene'))`), 'la scena si vede');
  for (const page of PAGES) {
    screens++;
    const said = await S(`try { store.navigate('${page}'); return 'ok'; } catch (error) { return String(error.message); }`); await pause(350);
    if (said !== 'ok') problems.push(`${page}: ${said}`);
    for (const stop of await evaluate(`__stops.splice(0)`)) problems.push(`${page}: ${stop}`);
    const tabs = await evaluate(`[...document.querySelectorAll('.page-wrap [data-section-tab]')].map(b => [b.dataset.sectionTab, b.dataset.sectionTabValue])`);
    for (const [name, value] of tabs) {
      if (!(await evaluate(`(() => { const b = [...document.querySelectorAll('.page-wrap [data-section-tab]')].find(x => x.dataset.sectionTab === ${JSON.stringify(name)} && x.dataset.sectionTabValue === ${JSON.stringify(value)}); if (!b) return false; b.click(); return true; })()`))) continue;
      screens++; await pause(150); for (const stop of await evaluate(`__stops.splice(0)`)) problems.push(`${page}/${value}: ${stop}`);
    }
  }
  assert.equal(await S(`return Boolean(store.getState().scene);`), true, 'la scena è rimasta aperta per tutta la prova');
}, {});
console.log(`Schermate disegnate con una scena aperta: ${screens}, ${problems.length} problemi.`); for (const problem of problems) console.log(' -', problem);
assert.ok(screens > 20, 'le pagine sono state aperte davvero'); assert.equal(problems.length, 0, 'una pagina si ferma quando si apre una scena');
console.log('PASS'); process.exit(0);
