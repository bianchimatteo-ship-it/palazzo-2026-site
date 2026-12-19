// La pagina «Rivoluzione» con il movimento, in un vero browser: requisiti visibili quando non si può partire, fondazione con manifesto e nome, azioni che cambiano lo stato,
// decisione, nessuno scorrimento orizzontale a 320–1440 e, in inglese, nessuna parola italiana nel blocco del movimento. SHOTS=1 salva le immagini in docs/qa/screenshots/rc-finale.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';

if (!chromeAvailable) { console.log('check-radical-movement-ui: Chrome non disponibile, salto.'); process.exit(0); }
const shots = process.env.SHOTS === '1'; const out = new URL('../docs/qa/screenshots/rc-finale/', import.meta.url).pathname;
if (shots) await mkdir(out, { recursive: true });
const ITALIAN = /\b(Agisci|Prospettiva|Rischio|TAPPA|Sostegno|Coesione|Tensione|Radicamento|Alleanze|Nasce|il|della|delle|degli|nel|nella|che|per|con|sono|non|più|dei|alle|dalla|questa|tappa|movimento|azione|azioni|settimana|settimane|Paese)\b/;

await withBrowser(async browser => {
  const { evaluate, goto, pause, send, viewport, waitFor } = browser;
  await createCareerInPage(browser, { level: 'deputato', weeks: 4 });
  const reload = async (w = 1280) => { await viewport(w, w < 700 ? 844 : 900, w < 800); await openCareer(browser); await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ ...JSON.parse(localStorage.getItem('politicando.settings.v1') || '{}'), newsPopup: 'off', sceneMotion: 'off' })); location.hash = '#rivoluzione'; true`); await waitFor(() => evaluate('Boolean(document.querySelector("[data-movement-section]"))')); await pause(500); };
  const text = () => evaluate('document.querySelector("[data-movement-section]")?.innerText ?? ""');
  const shot = async (name, w) => { if (!shots) return; const info = await evaluate('({ h: Math.ceil(document.documentElement.scrollHeight) })'); const clip = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: info.h, scale: 1 } }); await writeFile(`${out}${name}-${w}.png`, Buffer.from(clip.data, 'base64')); };
  const overflow = async label => assert.equal(await evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth + 1'), false, `${label}: nessuno scorrimento orizzontale.`);

  // 1. Paese tranquillo: si vede il perché non si può partire, il pulsante è spento
  await reload();
  assert.equal(await evaluate('document.querySelector("[data-movement-found]")?.disabled'), true, 'Con il Paese tranquillo non si fonda.');
  assert.match(await text(), /Non puoi ancora fondare il movimento/, 'La pagina dice che cosa manca.');
  await shot('rivoluzione-requisiti', 1280);

  // 2. Paese in tensione: si fonda dalla pagina
  await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=' + (document.querySelector('script[src*="main.js"]')?.src.split('v=')[1] ?? '')); true; })()`).catch(() => {});
  await evaluate(`(async () => {
    const mod = performance.getEntriesByType('resource').map(item => item.name).find(name => /\\/src\\/core\\/store\\.js/.test(name));
    const { store } = await import(mod);
    const save = JSON.parse(store.exportSave()); save.radical = { ...(save.radical ?? {}), version: 1, pressure: 85 }; save.game.resources.politicalCapital = 40; save.game.resources.funds = 30000; store.loadGame(save); return true;
  })()`);
  await reload();
  assert.equal(await evaluate('document.querySelector("[data-movement-found]")?.disabled'), false, 'Con il Paese in tensione e le risorse, si può fondare.');
  assert.equal(await evaluate('document.querySelectorAll("input[name=mv-manifesto]").length'), 4, 'Quattro manifesti.');
  assert.equal(await evaluate('document.querySelector("input[name=mv-manifesto]:checked")?.value'), 'riforma', 'Uno è già scelto.');
  await shot('rivoluzione-fondazione', 1280);
  assert.match(await evaluate('document.querySelector("[data-movement-found]").textContent'), /Avvia la Rivoluzione/, 'Il comando principale è quello del movimento.');
  assert.equal(await evaluate('[...document.querySelectorAll("button")].filter(b => /Avvia la Rivoluzione/.test(b.textContent)).every(b => b.hasAttribute("data-movement-found"))'), true, 'Nessun altro pulsante si chiama «Avvia la Rivoluzione».');
  assert.equal(await evaluate('document.querySelector("[data-radical-promote]") ? /Tentativo diretto/.test(document.querySelector("[data-radical-promote]").textContent) : true'), true, 'La vecchia scorciatoia è chiaramente un’altra azione.');
  // a double click founds the movement once, with the manifesto and the name chosen
  await evaluate('document.querySelector("[data-movement-name]").value = "Italia Nuova"; const b = document.querySelector("[data-movement-found]"); b.click(); b.click(); true');
  await waitFor(() => evaluate('Boolean(document.querySelector(".mv-run"))'));
  await pause(400);
  let body = await text();
  assert.match(body, /Italia Nuova/, 'Il movimento ha il nome scelto.');
  assert.equal(await evaluate('document.querySelectorAll(".mv-ladder li").length'), 8, 'Otto tappe visibili.');
  assert.equal(await evaluate('document.querySelectorAll(".mv-action").length'), 3, 'Tre azioni nella tappa.');
  assert.ok(await evaluate('document.querySelectorAll(".mv-run .rg").length >= 6'), 'Gli indicatori sono anelli.');

  // 3. un’azione cambia davvero lo stato: l’avanzamento sale e il diario si allunga, il capitale scende
  const before = await evaluate('({ log: document.querySelectorAll(".mv-run .rev-history li").length, pct: document.querySelector(".mv-progress > b:last-child")?.textContent })');
  await evaluate('document.querySelector("[data-movement-act]:not([disabled])").click(); true');
  await pause(500);
  const after = await evaluate('({ log: document.querySelectorAll(".mv-run .rev-history li").length, pct: document.querySelector(".mv-progress > b:last-child")?.textContent })');
  assert.ok(after.log > before.log, 'Il diario si allunga.'); assert.notEqual(after.pct, before.pct, 'E l’avanzamento cambia.');
  assert.ok(await evaluate('document.querySelectorAll("[data-movement-act]:not([disabled])").length <= 2'), 'Le azioni già fatte si bloccano.');
  await shot('rivoluzione-movimento', 1280);

  // 4. larghezze: nessuno scorrimento orizzontale, le immagini
  for (const w of [320, 375, 390, 768, 1440]) { await reload(w); await overflow(`Rivoluzione a ${w}`); if (w === 390 || w === 768 || w === 320) await shot('rivoluzione-movimento', w); }

  // 5. inglese: nessuna parola italiana nel blocco del movimento
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'en', newsPopup: 'off', sceneMotion: 'off' })); true`);
  await reload(1280); await pause(1200);
  body = await text();
  const found = body.split('\n').filter(line => ITALIAN.test(line));
  assert.deepEqual(found, [], `Il blocco del movimento in inglese non deve avere frasi italiane:\n${found.join('\n')}`);
  await shot('rivoluzione-movimento-en', 1280);
  console.log('check-radical-movement-ui: tutto in ordine.');
}, { root: new URL('../', import.meta.url).pathname });
