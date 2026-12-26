// The opening of the places named by the player (shop, profile, absolute monarchy, Multiplayer, wheel) filmed from the press to the still page, on an EMPTY cache and a slow network: the same script on two versions of the game gives the «before» and the «after».
// POLITICANDO_FILM=folder node scripts/film-transitions.mjs [--mode=normale|monarchia]      writes folder/steps.json: name, instant of the press, instant of the end
import { writeFileSync } from 'node:fs';
import { createCareerInPage, openCareer, pause, withBrowser } from './lib/browser.mjs';
const MODE = process.argv.find(item => item.startsWith('--mode='))?.slice(7) ?? 'normale', steps = [];
const PLACES = MODE === 'monarchia' ? [['monarchia', "location.hash = '#regime'"]] : [
  ['negozio', "[...document.querySelectorAll('.topbar button, .topbar a')].find(e => /negozio/i.test(e.textContent + (e.getAttribute('aria-label') ?? ''))).click()"], ['profilo', "location.hash = '#profilo'"], ['multiplayer', "location.hash = '#multiplayer'"]];
await withBrowser(async b => {
  await b.viewport(390, 844, true); await createCareerInPage(b, { weeks: 2, level: 'deputato', draft: MODE === 'monarchia' ? { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-assoluta', regimeRole: 'sovrano' } : {} }); await b.send('Network.enable');
  for (const [name, go] of PLACES) {
    await b.send('Network.clearBrowserCache'); await b.evaluate("caches.keys().then(k => Promise.all(k.map(x => caches.delete(x)))).then(() => navigator.serviceWorker?.getRegistrations?.()).then(r => Promise.all((r ?? []).map(x => x.unregister()))).then(() => true)");
    await openCareer(b); await b.evaluate("document.querySelectorAll('[data-outcome-dismiss],[data-news-popup-close],[data-report-close]').forEach(e => e.click()), true"); await pause(250);
    await b.send('Network.emulateNetworkConditions', { offline: false, latency: 140, downloadThroughput: 450_000, uploadThroughput: 200_000 });
    const from = Date.now(); await b.evaluate(`${go}, true`); await pause(4200); steps.push({ name, from, to: Date.now() });
    await b.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await b.goto();
  }
}, { language: 'it' });
if (process.env.POLITICANDO_FILM) writeFileSync(`${process.env.POLITICANDO_FILM}/steps.json`, JSON.stringify(steps)); console.log(steps.map(step => step.name).join(', '));
