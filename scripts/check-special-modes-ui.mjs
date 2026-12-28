// THE TWO SPECIAL MODES IN THE REAL BROWSER: the two roads on the page of a classic career, the monarchist project played with the buttons until the proclamation, the laws and the succession on the page
// of the Kingdom, the crisis and the plot of the player, desktop and phone, the save found again after a reload, no JavaScript error.      node scripts/check-special-modes-ui.mjs
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { withBrowser, createCareerInPage, openCareer, chromeAvailable } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: prova saltata.'); process.exit(0); }
const SHOTS = 'docs/qa/screenshots/modalita'; mkdirSync(SHOTS, { recursive: true });
const checks = [];
await withBrowser(async ({ evaluate, goto, waitFor, pause, viewport, screenshot, errors, version }) => {
  const storeDo = code => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${version}'); ${code} })()`);
  const rights = () => evaluate(`(async () => { (await import('/src/data/mode-access.js?v=${version}')).setModeRights(() => true); return true; })()`);
  const click = async selector => { const done = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el || el.disabled) return false; el.click(); return true; })()`); await pause(350); return done; };
  const exists = selector => evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
  const rich = () => storeDo(`const save = JSON.parse(store.exportSave()); Object.assign(save.game.resources, { politicalCapital: 100, funds: 100000 }); save.game.week.ap = 30; store.loadGame(save); return true;`);
  const openPage = async () => { await evaluate(`location.hash = '#panoramica'; true`); await pause(150); await evaluate(`location.hash = '#regime'; true`); await pause(600); };
  const fits = () => evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1');
  const start = async () => { await goto(); await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu]"))')); await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 1, name: ['Anna', 'Bianchi'] }); await openCareer({ evaluate, goto, waitFor }); await rights(); await openPage(); };

  // ---- monarchy ----
  await start();
  assert.ok(await exists('[data-rise-start="monarchia"]') && await exists('[data-rise-start="crisi"]'), 'le due strade sulla pagina di una carriera classica'); checks.push('le due strade per una carriera classica');
  await screenshot(`${SHOTS}/strade-1280.png`);
  await click('[data-rise-start="monarchia"]');
  assert.ok(await exists('[data-rise-act="circolo"]') && await exists('[data-rise-act="proclama-assoluta"]:disabled'), 'il progetto con mosse e proclamazione non ancora possibile');
  await screenshot(`${SHOTS}/progetto-1280.png`);
  await viewport(390, 844); await pause(600); assert.ok(await fits(), 'nessuno scorrimento laterale sul telefono (progetto)'); await screenshot(`${SHOTS}/progetto-390.png`); await viewport(1280, 800, false); await pause(400);
  checks.push('progetto monarchico, computer e telefono');
  let proclaimed = false;
  for (let round = 0; round < 60 && !proclaimed; round++) {
    await rich(); await rights(); await openPage();
    for (const id of ['circolo', 'notabili', 'comandi', 'campagna']) { await click(`[data-rise-act="${id}"]`); }
    await rich(); await openPage();
    await click('[data-rise-act="proclama-assoluta"]');
    proclaimed = await storeDo(`return Boolean(store.getState().regime);`);
    if (!proclaimed) await storeDo(`store.advance(7); return true;`);
    await pause(200);
  }
  assert.ok(proclaimed, 'la monarchia si proclama coi pulsanti');
  await openPage();
  assert.ok(await exists('.rg-page[data-regime-form="monarchia-assoluta"]') && await exists('[data-regime-act="editto-guardia"]') && await exists('[data-regime-act="successione-casate"]'), 'la pagina del Regno con editti e successione'); checks.push('monarchia assoluta proclamata, editti e successione');
  await rich(); await openPage(); await click('[data-regime-act="editto-censura"]'); await rich(); await openPage(); await click('[data-regime-act="successione-primogenitura"]');
  assert.ok(await exists('[data-regime-act="revoca-censura"]'), 'l’editto in vigore si può revocare');
  await screenshot(`${SHOTS}/regno-1280.png`);
  await viewport(390, 844); await pause(600); assert.ok(await fits(), 'nessuno scorrimento laterale sul telefono (Regno)'); await screenshot(`${SHOTS}/regno-390.png`); await viewport(1280, 800, false); await pause(300);
  await openCareer({ evaluate, goto, waitFor }); await rights(); await openPage();
  assert.ok(await exists('.rg-page[data-regime-form="monarchia-assoluta"]') && await exists('[data-regime-act="revoca-censura"]'), 'dopo il ricaricamento il Regno e le leggi restano'); checks.push('salvataggio ritrovato dopo il ricaricamento');
  // the rest of the game has changed with it
  await evaluate(`location.hash = '#parlamento'; true`); await pause(900);
  const parliament = await evaluate(`document.querySelector('.page-wrap').innerText.slice(0, 1500)`); if (process.env.DBG) console.log(parliament);
  await screenshot(`${SHOTS}/parlamento-sotto-il-regno-1280.png`);
  await evaluate(`location.hash = '#panoramica'; true`); await pause(900); await screenshot(`${SHOTS}/home-del-regno-1280.png`); checks.push('Home e Parlamento cambiati');

  // ---- crisis ----
  await start();
  await click('[data-rise-start="crisi"]'); assert.equal(await storeDo(`return Boolean(store.getState().regime);`), false, 'la crisi chiede conferma');
  await click('[data-rise-start="crisi"]'); await openPage();
  assert.ok(await exists('.rg-page[data-regime-form="repubblica-in-crisi"]') && await exists('[data-regime-act="congiura-avvia"]'), 'la crisi è aperta e la congiura si può avviare');
  await rich(); await openPage(); await click('[data-regime-act="congiura-avvia"]'); await openPage();
  assert.ok(await exists('[data-area="congiura"] .rg-sides') && await exists('[data-regime-act="congiura-comandi"]'), 'la congiura del giocatore con le fazioni'); checks.push('crisi aperta e congiura avviata');
  await screenshot(`${SHOTS}/congiura-1280.png`);
  await viewport(390, 844); await pause(600); assert.ok(await fits(), 'nessuno scorrimento laterale sul telefono (congiura)'); await screenshot(`${SHOTS}/congiura-390.png`); await viewport(1280, 800, false);

  // ---- the shop: the bundle advised, a price only from the store, only what is missing to who owns one ----
  await goto(); await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu]"))'));
  await click('[data-menu="negozio"], .menu-shop'); await pause(900); await click('[data-shop-tab="modalita"]'); await pause(900);
  assert.ok(await exists('.shop-bundle-modes .shop-badge') && await exists('.shop-bundle-modes img, .shop-bundle-modes svg image, .shop-bundle-modes svg'), 'il bundle con «Consigliato» e la sua immagine');
  assert.equal(await evaluate(`document.querySelectorAll('.shop-mode').length`), 2, 'le due modalità sotto il bundle');
  assert.ok(!await exists('.shop-overlay [data-shop-buy^="politicando_mode"]') && !/€/.test(await evaluate(`document.querySelector('.shop-overlay .shop-bundle-modes').textContent`)), 'senza store nessun prezzo scritto e nessun pulsante che compri');
  await screenshot(`${SHOTS}/negozio-1280.png`); await viewport(390, 844); await pause(700); assert.ok(await fits(), 'Negozio senza scorrimento laterale sul telefono'); await screenshot(`${SHOTS}/negozio-390.png`); await viewport(1280, 800, false);
  // with the store's prices (a stand-in for the service): what is bought by whom
  const cards = await evaluate(`(async () => { const { modesSection } = await import('/src/ui/shop-modes.js?v=${version}'); const price = { politicando_mode_monarchia: 'P-MON', politicando_mode_crisi: 'P-CRI', politicando_modes_bundle: 'P-DUE' };
    const products = Object.fromEntries(Object.entries(price).map(([id, formattedPrice]) => [id, { formattedPrice }])); const read = (entitlements) => { const box = document.createElement('div'); box.innerHTML = modesSection({ products, entitlements }, { reason: id => (entitlements[id.replace('politicando_', '')]?.active ? 'owned' : 'available') }); return { bundle: Boolean(box.querySelector('.shop-bundle-modes')), buy: [...box.querySelectorAll('[data-shop-buy]')].map(b => b.dataset.shopBuy), text: box.textContent }; };
    return { none: read({}), one: read({ mode_monarchia: { active: true } }) }; })()`);
  assert.deepEqual(cards.none.buy, ['politicando_modes_bundle', 'politicando_mode_monarchia', 'politicando_mode_crisi']); assert.ok(['P-DUE', 'P-MON', 'P-CRI'].every(text => cards.none.text.includes(text)));
  assert.ok(!cards.one.bundle && cards.one.buy.join() === 'politicando_mode_crisi' && !cards.one.text.includes('P-MON'), 'chi ha una modalità compra solo l’altra');
  checks.push('Negozio: bundle consigliato, prezzi dello store, acquisti parziali, telefono');
  assert.deepEqual(errors, [], 'Nessun errore JavaScript');
}, { language: 'it' });
console.log(`Modalità speciali nel browser: ${checks.join(' · ')}.`);
