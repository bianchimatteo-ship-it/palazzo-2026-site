// The shop in a real browser, with the real module and style sheet and a FAKE store (prices are samples, never shown to a player): new account, one pack owned, everything owned, offline, purchases closed, web page, restore.
// It checks every width, both languages, the buttons allowed in each state, the pages of the packs and the pieces tried on. `--shots` writes the images in docs/qa/screenshots/monetizzazione.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { withBrowser, waitFor as ready } from './lib/browser.mjs';

const SHOTS = process.argv.includes('--shots'), DIR = 'docs/qa/screenshots/monetizzazione';
const SHOT56 = process.argv.includes('--zip56') ? 'docs/qa/screenshots/zip56' : null;
if (SHOTS) await mkdir(DIR, { recursive: true });
const version = (await readFile('index.html', 'utf8')).match(/main\.js\?v=([^"']+)/)[1], pause = ms => new Promise(resolve => setTimeout(resolve, ms));
let checks = 0; const ok = (value, text) => { assert.ok(value, text); checks += 1; };
await withBrowser(async ({ evaluate, viewport, goto, screenshot, errors }) => {
  const shot = async (name, w) => { if (SHOTS) await screenshot(`${DIR}/${name}-${w}.png`); };
  await viewport(1280, 900); await goto(); const waitFor = sel => ready(() => evaluate(sel)); await waitFor(`Boolean(document.querySelector('[data-menu="negozio"]'))`);
  await evaluate(`(async () => {
    const v = '?v=${version}';
    const { createShop } = await import('./src/ui/shop-controller.js' + v), catalog = await import('./src/data/billing-catalog.js' + v);
    const price = { politicando_funds_6000: '1,11 €', politicando_funds_15000: '2,22 €', politicando_funds_40000: '3,33 €', politicando_funds_100000: '4,44 €', politicando_archive_plus: '5,55 €', politicando_wardrobe_presidential: '6,66 €', politicando_accessories: '7,77 €', politicando_presidential_bundle: '2,49 €' };
    const products = Object.fromEntries(Object.entries(price).map(([id, formattedPrice]) => [id, { id, formattedPrice }]));
    products.politicando_adfree = { id: 'politicando_adfree', offers: catalog.AD_FREE.basePlans.map((p, i) => ({ basePlanId: p.id, offerToken: 'o' + i, formattedPrice: ['0,11 €', '2,49 €', '9,11 €', '15,11 €'][i] })) };
    window.T = { calls: [], subs: [], state: null, products };
    const service = {
      snapshot: () => T.state, subscribe: fn => T.subs.push(fn), refresh: async () => {}, start: async () => {},
      reason: id => { const s = T.state, p = catalog.getProduct(id), keys = catalog.entitlementsOfProduct(p); if (p.kind === 'permanent' && keys.length && keys.every(k => s.entitlements[k]?.active)) return 'owned'; if (p.kind === 'permanent' && catalog.missingInstead(p, k => Boolean(s.entitlements[k]?.active))) return 'partial'; if (!s.native) return 'web'; if (!s.loggedIn) return 'login'; if (!s.purchasesEnabled) return 'closed'; return s.products[id] ? 'available' : 'soon'; },
      buy: (...a) => T.calls.push(['buy', ...a]), deliver: id => T.calls.push(['deliver', id]), restore: async () => { T.calls.push(['restore']); T.set({ message: { kind: 'ok', text: 'Acquisti ripristinati.' } }); }, manageSubscription: () => T.calls.push(['manage'])
    };
    T.set = patch => { T.state = { ...T.state, ...patch }; T.subs.forEach(fn => fn()); };
    T.reset = patch => { T.calls.length = 0; T.state = { store: 'google', native: true, loggedIn: true, purchasesEnabled: true, products, entitlements: {}, credits: [], purchases: [], message: null, busy: null, ...patch }; T.subs.forEach(fn => fn()); };
    T.reset(); T.shop = createShop({ service, careerLabel: () => 'Prova Rossi', openAccount: () => T.calls.push(['account']), openHub: tab => T.calls.push(['hub', tab]) });
    T.shop.open('evidenza'); return true; })()`);
  await waitFor(`Boolean(document.querySelector('.shop-sheet .shop-hero'))`); await pause(250);
  const tab = async id => { await evaluate(`document.querySelector('[data-shop-tab="${id}"]').click()`); await pause(60); };
  const text = () => evaluate(`document.querySelector('.shop-body').innerText`), count = sel => evaluate(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
  const TABS = ['evidenza', 'personalizzazione', 'adfree', 'fondi', 'archivio', 'modalita', 'acquisti'];
  const flat = async where => { const wide = await evaluate(`(() => { const b = document.querySelector('.shop-body'), lim = b.getBoundingClientRect().right + 1; const bad = [...b.querySelectorAll('*')].filter(e => !e.closest('.shop-thumbs, svg, .sf-chips') && e.getBoundingClientRect().right > lim).map(e => e.className); return b.scrollWidth > b.clientWidth + 1 ? ['scroll', ...bad] : bad; })()`); ok(!wide.length, `${where}: niente fuori dai bordi (${wide.slice(0, 3)})`); };

  // ---- new account: everything can be bought, prices of the store, one type for each product ----
  ok(await count('.shop-stage .avatar-full') >= 1, 'Il personaggio è in vetrina.'); ok(/2,49 €/.test(await text()), 'Prezzo dello store.'); ok(await count('[data-shop-buy="politicando_presidential_bundle"]') === 1, 'Pacchetto acquistabile.');
  await shot('dopo-negozio-evidenza', 1280);
  // ---- the reactions: each of the twenty-three plays on the stage, again with «Riproduci», and a redraw of the shop does not cut it ----
  { await evaluate(`(document.documentElement.dataset.uiMotion = 'full', true)`); await tab('reazioni'); const stage = () => evaluate(`(() => { const s = document.querySelector('[data-shop-reaction-stage] svg'), list = s.getAnimations({ subtree: true }); return { id: s.dataset.reaction, running: list.filter(a => a.playState === 'running').length, at: Math.max(0, ...list.map(a => Number(a.currentTime) || 0)), box: document.querySelector('[data-shop-reaction-stage]').offsetHeight }; })()`);
    const ids = await evaluate(`[...document.querySelectorAll('.sr-card')].map(e => e.dataset.shopReaction)`), tall = new Set(), still = []; ok(ids.length === 23, 'Ventitré reazioni da provare.');
    for (const id of ids) { await evaluate(`document.querySelector('.sr-card[data-shop-reaction="${id}"]').click()`); await waitFor(`document.querySelector('[data-shop-reaction-stage] svg')?.dataset.reaction === '${id}'`); await pause(50); const now = await stage(); tall.add(Math.round(now.box)); if (!now.running) still.push(id); }
    ok(!still.length, `Tutte si muovono quando si provano (${still.join()}).`); ok(Math.max(...tall) - Math.min(...tall) <= 1, `Il riquadro resta alto uguale (${[...tall].join()}).`);
    await evaluate(`document.querySelector('.sr-card[data-shop-reaction="react-silenzio"]').click()`); await pause(700); await evaluate(`window.T.set({}), true`); await pause(60); const kept = await stage(); ok(kept.id === 'react-silenzio' && kept.at >= 600, `Un ridisegno del negozio non la interrompe (${Math.round(kept.at)} ms).`);
    await pause(2600); await evaluate(`document.querySelector('[data-shop-reaction-stage] [data-shop-reaction]').click()`); await pause(150); ok((await stage()).running > 0, '«Riproduci» la fa rivedere.'); await evaluate(`(document.documentElement.dataset.uiMotion = 'off', true)`); await pause(120); }
  for (const id of TABS.slice(1)) { await tab(id); await shot(`dopo-negozio-${id}`, 1280); ok(await count('.shop-tab.is-on') === 1, id); }
  // ---- a pack: what one buys, what the picture shows, the whole figure without and with it ----
  for (const pack of ['wardrobe_presidential', 'accessories']) {
    await tab('personalizzazione'); await evaluate(`document.querySelector('[data-shop-detail="${pack}"]').click()`); await pause(120); const body = await text(); ok(/Che cosa compri/.test(body) && (pack === 'accessories' ? /niente abiti/ : /non un solo completo/).test(body), `${pack}: dice che cosa si compra`);
    const worn = await evaluate(`[...document.querySelectorAll('.shop-wearing span')].map(e => e.innerText)`); ok(worn.length >= 2, `${pack}: l’immagine è spiegata pezzo per pezzo (${worn})`); ok(pack !== 'accessories' || !/Doppiopetto/.test(worn.join()), 'gli accessori non mostrano un abito dell’altro pacchetto');
    const figure = () => evaluate(`document.querySelector('.shop-fitting .avatar-full').outerHTML`), after = await figure(); if (SHOT56) await screenshot(`${SHOT56}/negozio-${pack}-1280.png`);
    await evaluate(`document.querySelector('[data-shop-mode="prima"]').click()`); await pause(80); ok(await figure() !== after && !await count('.shop-wearing') && await evaluate(`document.querySelector('[data-shop-mode="prima"]').getAttribute('aria-pressed')`) === 'true', `${pack}: «Prima» mostra la figura senza il pacchetto`); if (SHOT56 && pack !== 'accessories') await screenshot(`${SHOT56}/negozio-prima-1280.png`);
    await evaluate(`document.querySelector('[data-shop-mode="dopo"]').click()`); await pause(80); ok(await figure() === after, `${pack}: «Dopo» torna com’era`);
    await viewport(390, 844); await pause(200); ok(!(await evaluate(`document.querySelector('.shop-body').scrollWidth > document.querySelector('.shop-body').clientWidth + 1`)), `${pack}: 390 px senza scorrimento laterale`); if (SHOT56) await screenshot(`${SHOT56}/negozio-${pack}-390.png`); await viewport(1280, 900); await pause(120);
  }
  if (SHOT56) { await tab('evidenza'); await pause(150); await screenshot(`${SHOT56}/negozio-evidenza-1280.png`); await tab('personalizzazione'); await pause(150); await screenshot(`${SHOT56}/negozio-avatar-1280.png`); }
  await tab('fondi'); ok(await count('[data-shop-buy]') === 4, 'Quattro importi.'); await evaluate(`document.querySelector('[data-shop-buy="politicando_funds_15000"]').click()`); ok((await evaluate(`T.calls[0].join()`)).startsWith('buy,politicando_funds_15000'), 'Il pulsante compra il prodotto giusto.');
  await tab('adfree'); await evaluate(`document.querySelector('[data-shop-plan="monthly"] [data-shop-buy]').click()`); ok(await evaluate(`T.calls.at(-1).join()`) === 'buy,politicando_adfree,o1', 'Il piano mensile usa la sua offerta.');
  await tab('modalita'); ok(await count('[data-shop-buy]') === 0, 'Le modalità non si vendono.'); ok(!/€/.test(await text()), 'Nessun prezzo inventato per le modalità.');
  await tab('evidenza'); await evaluate(`document.querySelector('[data-shop-hub]').click()`); ok(await evaluate(`T.calls.at(-1).join()`) === 'hub,premi', 'Dai premi gratuiti si apre il deposito.'); await evaluate(`T.shop.open('evidenza')`);

  // ---- the page of a pack: pieces tried on the character, back ----
  for (const pack of ['wardrobe_presidential', 'accessories', 'bundle']) {
    await tab('personalizzazione'); await evaluate(`document.querySelector('[data-shop-detail="${pack}"]').click()`); await pause(60); ok(await count('.shop-detail') === 1, `Dettaglio ${pack}`); await shot(`dopo-negozio-dettaglio-${pack === 'bundle' ? 'completo' : pack === 'accessories' ? 'accessori' : 'guardaroba'}`, 1280);
    if (pack !== 'bundle') { const before = await evaluate(`document.querySelector('.shop-fitting .avatar-full').dataset.avatar`); await evaluate(`[...document.querySelectorAll('.shop-thumb.is-pack:not(.is-on)')].at(-1).click()`); ok(before !== await evaluate(`document.querySelector('.shop-fitting .avatar-full').dataset.avatar`), 'Il pezzo si vede indosso.'); }
    await evaluate(`document.querySelector('.shop-back').click()`); ok(await count('.shop-looks') === 1, 'Si torna alla categoria.');
  }
  await evaluate(`T.shop.open('personalizzazione', { product: 'politicando_accessories' })`); ok(await count('.shop-detail') === 1 && await count('.is-target') === 1, 'Dal pezzo dell’editor si apre il suo pacchetto.');

  // ---- the fitting room: every piece is tried in place. The page keeps its scroll and the catalogue its elements, the figure stays in view beside the catalogue (above it on a phone) and never over the piece chosen ----
  await evaluate(`T.reset()`);
  for (const [w, h] of [[1280, 900], [768, 1024], [390, 844], [320, 640], [844, 390]]) {
    await viewport(w, h); await pause(120); await tab('personalizzazione'); await pause(80); await evaluate(`document.querySelector('[data-shop-cat="outfit"]').click()`); await pause(60);
    ok(await evaluate(`(() => { const g = [...document.querySelectorAll('.sf-group h4')].map(e => e.innerText); return g.length === 2 && /^Già tuoi/.test(g[0]) && /^Da ottenere/.test(g[1]) && !document.querySelector('.sf-group:last-child .is-free, .sf-group:first-child .is-pack'); })()`), `${w}: prima gli oggetti posseduti, poi gli altri`);
    const out = await evaluate(`(async () => { const body = document.querySelector('.shop-body'), list = document.querySelector('.sf-list'), all = [...list.querySelectorAll('.shop-thumb')], piece = all.at(-2); piece.scrollIntoView({ block: 'end' }); await new Promise(r => setTimeout(r, 90)); const at = body.scrollTop, was = document.querySelector('.shop-fitting .avatar-full').dataset.avatar; piece.click(); await new Promise(r => setTimeout(r, 90)); const f = document.querySelector('.sf-stage').getBoundingClientRect(), b = body.getBoundingClientRect(), t = piece.getBoundingClientRect(), whole = document.querySelector('.shop-fitting').getBoundingClientRect();
      return { at, top: body.scrollTop, same: piece.isConnected && piece.classList.contains('is-on'), changed: document.querySelector('.shop-fitting .avatar-full').dataset.avatar !== was, box: [f.top, f.bottom, b.top, b.bottom, t.top, t.bottom, whole.left, whole.right, t.left].map(Math.round), seen: f.top >= b.top - 6 && f.bottom <= b.bottom + 6, share: whole.width > b.width * .8 ? whole.height / b.height : 0, over: !(t.right <= whole.left || t.left >= whole.right || t.bottom <= whole.top || t.top >= whole.bottom) }; })()`);
    ok(out.at > 0 && Math.abs(out.top - out.at) < 2, `${w}: provare un oggetto non sposta la pagina (${out.at} → ${out.top})`); ok(out.same && out.changed, `${w}: la figura cambia subito e l’elenco resta com’è`); ok(out.seen && !out.over, `${w}: l’anteprima resta in vista e non copre l’oggetto scelto (${out.box})`); ok(out.share < .42, `${w}: il catalogo tiene la maggior parte dello schermo (${out.share.toFixed(2)})`);
    await evaluate(`document.querySelector('[data-shop-pin]').click(); [...document.querySelectorAll('.sf-list .shop-thumb')].at(-3).click(); document.querySelector('[data-shop-mode="affianca"]').click()`); await pause(80); ok(await count('.sf-stage.is-two .avatar-full') === 2, `${w}: due oggetti uno accanto all’altro`);
    for (const [cat, id] of [['headwear', 'corona'], ['sfondo', 'card-tricolore'], ['ambiente', 'room-loggia'], ['vittoria', 'win-frecce'], ['titolo', 'title-prima-legislatura']]) { await evaluate(`document.querySelector('[data-shop-cat="${cat}"]').click()`); await pause(70); const has = await evaluate(`(() => { const e = document.querySelector('[data-shop-look="${cat}:${id}"]') ?? [...document.querySelectorAll('.sf-group:last-child .shop-thumb')].at(-1); e.click(); return e.dataset.shopLook; })()`); await pause(90); ok(await count('.sf-stage svg, .sf-object svg, .sf-object .pi-title') > 0 && (await evaluate(`document.querySelector('.sf-now b').innerText.trim().length`)) > 2, `${w}: ${has} si vede prima di averlo`); await flat(`${w} ${cat}`); }
    await evaluate(`document.querySelector('[data-shop-cat="vittoria"]').click()`); await pause(60); await evaluate(`document.querySelector('[data-shop-look="vittoria:win-frecce"]').click()`); await pause(80); await evaluate(`document.querySelector('.shop-fitting [data-pv-toggle]').click()`); await pause(120); ok(await count('.shop-fitting .pv-live') === 1, `${w}: l’animazione parte dove la si guarda`);
    await evaluate(`[...document.querySelectorAll('.sf-do button')].find(e => /Come si ottiene/.test(e.innerText)).click()`); await waitFor(`Boolean(document.querySelector('.hb-item-sheet'))`); ok(/Cassa Tricolore/.test(await evaluate(`document.body.innerText`)), `${w}: la scheda dice come si ottiene`); await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); T.shop.open('personalizzazione')`);
  }
  await viewport(1280, 900); await pause(100);

  // ---- one pack owned: the other is offered, the pair is not ----
  await evaluate(`T.reset({ entitlements: { wardrobe_presidential: { active: true } } })`); await tab('personalizzazione');
  ok(await count('[data-shop-buy="politicando_presidential_bundle"]') === 0, 'Chi ha già un pacchetto non ricompra la coppia.'); ok(await count('[data-shop-buy="politicando_accessories"]') === 1, 'L’altro pacchetto resta acquistabile.'); ok(await count('.shop-owned') === 1, 'Quello posseduto lo dice.'); await shot('dopo-negozio-parziale', 1280);
  // ---- everything owned ----
  await evaluate(`T.reset({ entitlements: { wardrobe_presidential: { active: true }, accessories: { active: true }, archive_plus: { active: true }, adfree: { active: true, expiresAt: Date.now() + 9e8 } }, purchases: [{ productId: 'politicando_funds_6000', kind: 'consumable', state: 'PURCHASED' }] })`);
  await tab('personalizzazione'); ok(await count('[data-shop-buy]') === 0 && await count('.shop-owned') === 3, 'Tutto posseduto: niente da ricomprare.'); await tab('archivio'); ok(await count('[data-shop-buy]') === 0, 'Archivio posseduto.'); await tab('acquisti'); ok(await count('.shop-owned-list li') >= 4, 'L’elenco degli acquisti.'); await shot('dopo-negozio-acquisti-pieno', 1280);
  await evaluate(`document.querySelector('[data-shop-restore]').click()`); await pause(60); ok(/ripristinati/.test(await text()), 'Il ripristino risponde.');
  // ---- offline (no price from the store), closed, signed out, web ----
  for (const [name, patch, why] of [['offline', { products: {} }, /non è ancora disponibile/], ['chiuso', { purchasesEnabled: false }, /non ancora attivi/], ['web', { native: false, products: {} }, /app per Android e iPhone|disponibili nell’app/]]) {
    await evaluate(`T.reset(${JSON.stringify(patch)})`); for (const id of TABS) { await tab(id); ok(await count('[data-shop-buy]') === 0, `${name}: nessun acquisto in ${id}`); } await tab('fondi'); ok(why.test(await text()), `${name}: dice perché`); ok(await count('.shop-buy:disabled') === 4, `${name}: Non disponibile`);
  }
  await evaluate(`T.reset({ loggedIn: false })`); await tab('fondi'); ok(await count('.shop-grid [data-shop-login]') === 4, 'Senza account si accede prima.');
  // a funds purchase waiting for its career
  await evaluate(`T.reset({ credits: [{ ledgerId: 'L1', amount: 15000 }] })`); await tab('fondi'); await evaluate(`document.querySelector('[data-shop-deliver]').click()`); ok(await evaluate(`T.calls.at(-1).join()`) === 'deliver,L1', 'L’accredito parte dalla scheda.');

  // ---- every width, both languages ----
  await evaluate(`T.reset()`);
  for (const w of [320, 360, 390, 430, 768, 1024, 1280, 1440]) {
    await viewport(w, w < 700 ? 844 : 900); await pause(80);
    for (const id of TABS) { await tab(id); await flat(`${w} ${id}`); if (w === 390) await shot(`dopo-negozio-${id}`, 390); }
    const small = await evaluate(`[...document.querySelectorAll('.shop-tab, .shop-buy, .shop-close')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).length`); ok(small === 0, `${w}: bersagli da 44 px`);
    for (const pack of ['wardrobe_presidential', 'bundle']) { await tab('personalizzazione'); await evaluate(`document.querySelector('[data-shop-detail="${pack}"]').click()`); await pause(40); await flat(`${w} ${pack}`); if (w === 390) await shot(`dopo-negozio-dettaglio-${pack === 'bundle' ? 'completo' : 'guardaroba'}`, 390); }
  }
  assert.deepEqual(errors.filter(e => !/favicon|manifest/i.test(String(e))), []); checks += 1;
}, { language: 'it' });
console.log(`Negozio nel browser (store simulato): ${checks} controlli superati.`);
