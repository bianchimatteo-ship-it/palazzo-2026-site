// Export / import of the JSON save in Chrome, as on the three places the game runs: a browser (file download), the Android app and Google Play Games for PC (a WebView/Chromium without a file
// download: the export is offered to the system share sheet or shown as text to copy, never silently lost) — the native platform is emulated here (window.Capacitor), it is NOT a real Android phone
// or a real Google Play Games for PC window. Errors (empty file, not JSON, JSON that is not a save) must say so and leave the career in progress untouched; a good import first keeps the career
// in progress in a slot. Skipped without Chrome.
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';

if (!chromeAvailable) { console.log('Export/import JSON saltato: Chrome non trovato (imposta CHROME_PATH per eseguirlo).'); process.exit(0); }
await withBrowser(async browser => {
  const { evaluate, pause, version, errors } = browser;
  const wait = (check, timeout = 60000) => browser.waitFor(check, timeout);
  const has = selector => evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  const click = selector => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error('manca ${selector.replace(/'/g, '')}'); el.click(); return true; })()`);
  const week = () => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); return store.getState().game.week.index; })()`);
  const advance = () => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); const w = store.getState().game.week.index; for (let i = 0; i < 8 && store.getState().game.week.index <= w; i++) store.advance(14); await new Promise(resolve => setTimeout(resolve, 800)); return store.getState().game.week.index; })()`);
  const menuView = async view => { if (!(await has(`[data-menu="${view}"]`))) { await click('[data-action="menu"]'); await wait(() => has(`[data-menu="${view}"]`)); } await click(`[data-menu="${view}"]`); await pause(300); };
  const importFile = (name, content) => evaluate(`(() => { const input = document.querySelector('[data-menu-import]'); const dt = new DataTransfer(); dt.items.add(new File([${JSON.stringify(content)}], ${JSON.stringify(name)}, { type: 'application/json' })); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  const menuError = () => evaluate(`document.querySelector('.menu-error, .form-error, [role="alert"]')?.textContent ?? document.body.innerText`);

  await createCareerInPage(browser, { weeks: 2 });
  await openCareer(browser); await pause(2500);
  await evaluate(`document.querySelectorAll('[data-news-popup-close],[data-outcome-dismiss],[data-report-close]').forEach(e => e.click()), true`);

  // ---------- 1. export in the Android app / Google Play Games for PC (native, no file download) ----------
  await evaluate(`window.Capacitor = { isNativePlatform: () => true }; window.__downloads = []; HTMLAnchorElement.prototype.click = function () { window.__downloads.push(this.download); }; true`);
  await menuView('impostazioni');
  await click('[data-menu-action="export"]');
  await wait(() => has('.export-fallback textarea'));
  const exported = await evaluate(`document.querySelector('.export-fallback textarea').value`);
  const payload = JSON.parse(exported);
  assert.ok(payload.career && payload.game, 'Android: il testo esportato è la partita completa (carriera e gioco).');
  assert.equal(await evaluate('window.__downloads.length'), 0, 'Android: nessun download da link (non funzionerebbe nella WebView).');
  await click('[data-export-copy]'); await pause(400);
  assert.ok((await evaluate(`document.querySelector('[data-export-status]').textContent`)).length > 5, 'Android: il giocatore è avvisato della copia (o di come copiare a mano).');
  await click('[data-export-close]'); assert.ok(!(await has('.export-fallback')), 'La finestra si chiude.');
  // the share sheet, when the device has it
  await evaluate(`navigator.canShare = () => true; navigator.share = async data => { window.__shared = data.files.map(file => file.name); }; true`);
  await click('[data-menu-action="export"]'); await pause(300);
  assert.ok((await evaluate('window.__shared?.length')) === 1 && /politicando-partita-.*\.json$/.test(await evaluate('window.__shared[0]')), 'Android con condivisione: il file passa al foglio di condivisione.');
  await evaluate(`navigator.share = async () => { throw new DOMException('no', 'NotAllowedError'); }; true`);
  await click('[data-menu-action="export"]');
  await wait(() => has('.export-fallback textarea'));
  await click('[data-export-close]');
  // browser: download
  await evaluate(`window.Capacitor = undefined; delete navigator.canShare; window.__downloads.length = 0; true`);
  await click('[data-menu-action="export"]'); await pause(300);
  assert.ok((await evaluate('window.__downloads.length')) === 1 && /\.json$/.test(await evaluate('window.__downloads[0]')), 'Browser: il file viene scaricato.');

  // ---------- 2. import errors leave the game as it is ----------
  const weekBefore = await week();
  await menuView('carica');
  for (const [label, name, content, pattern] of [
    ['file vuoto', 'vuoto.json', '', /vuoto/i],
    ['non JSON', 'rotto.json', '{ questo non è json', /non è un salvataggio leggibile/i],
    ['JSON che non è una partita', 'altro.json', '{"a":1,"b":[2,3]}', /./]
  ]) {
    await importFile(name, content); await pause(500);
    if (await has('[data-confirm="ok"]')) await click('[data-confirm="ok"]');
    await wait(async () => pattern.test(await menuError()), 15000);
    assert.equal(await week(), weekBefore, `${label}: la partita in corso non è stata toccata.`);
    assert.ok(/non è stata toccata|vuoto|leggibile|salvataggio|non valid/i.test(await menuError()), `${label}: il messaggio spiega che cosa non va.`);
    if (!(await has('[data-menu-import]'))) await menuView('carica');
  }

  // ---------- 3. a good import keeps the game in progress in a slot first ----------
  const weekNow = await advance();
  await evaluate(`document.querySelectorAll('[data-news-popup-close],[data-outcome-dismiss],[data-report-close]').forEach(e => e.click()), true`); await pause(500);
  assert.ok(weekNow > weekBefore, 'Prima dell’importazione la partita in corso è più avanti del file.');
  await menuView('carica');
  await wait(async () => { if (await has('[data-menu-import]')) return true; await click('[data-menu="carica"]').catch(() => {}); await pause(400); return has('[data-menu-import]'); }).catch(async error => { console.log('DBG', await evaluate(`JSON.stringify({ n: document.querySelectorAll('[data-menu=carica]').length, popups: document.querySelectorAll('.menu-popup').length, text: document.body.innerText.slice(-300) })`)); throw error; });
  await importFile('partita.json', exported); await pause(500);
  await wait(() => has('[data-confirm="ok"]'));
  assert.ok(/sostituirà quella in corso/.test(await evaluate(`document.body.innerText`)), 'L’importazione chiede conferma e dice che sostituisce la partita in corso.');
  await click('[data-confirm="ok"]');
  await wait(async () => (await week()) === weekBefore);
  const career = await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); return { id: store.getState().career.id, from: store.getState().career.restoredFromCareerId ?? null }; })()`);
  assert.equal(career.from, payload.career.id, 'Un file più vecchio della carriera in corso entra come carriera separata (un salvataggio non torna mai indietro).');
  const kept = await evaluate(`Object.keys(localStorage).filter(key => key.startsWith('politicando.slot.')).map(key => { try { return JSON.parse(localStorage.getItem(key))?.game?.week?.index ?? JSON.parse(localStorage.getItem(key))?.state?.game?.week?.index; } catch { return null; } })`);
  assert.ok(kept.includes(weekNow), `La partita che stava giocando (settimana ${weekNow}) è rimasta in uno slot (${kept}).`);
  assert.deepEqual(errors, [], 'Nessun errore di pagina.');
});
console.log('Export/import JSON verificati (browser, Android e Google Play Games per PC emulati): download o condivisione o testo da copiare, errori chiari senza toccare la partita, partita in corso conservata in uno slot prima dell’importazione.');
process.exit(0);
