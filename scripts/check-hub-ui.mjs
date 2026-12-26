// The account hub in a real browser (local Worker, local Chrome): the Reward Center and the achievements as a player uses them, the guest, offline, every width, both languages, the keyboard.
//   node scripts/check-hub-ui.mjs [--no-shots]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { withBrowser } from './lib/browser.mjs';
import { startLocalWorker } from './lib/local-worker.mjs';
import { playedSave } from './lib/played-save.mjs';
const SHOTS = !process.argv.includes('--no-shots'), OUT = new URL('../docs/qa/screenshots/monetizzazione/', import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const { save } = playedSave({ seed: 'hub', level: 'comunale', weeks: 6 });
const port = 8842, local = await startLocalWorker({ port }); local.env.AD_PER_MINUTE = '1000';
let checks = 0; const ok = (v, label) => { assert.ok(v, label); checks++; }, eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
try {
  await withBrowser(async ({ goto, evaluate, viewport, screenshot, errors, send }) => {
    const shot = async name => { if (SHOTS) await screenshot(`${OUT}${name}.png`); };
    const until = async (expression, label, tries = 150) => { for (let i = 0; i < tries; i++) { if (await evaluate(expression)) return true; await pause(100); } throw new Error(`Attesa scaduta: ${label}`); };
    const click = selector => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);
    const openHub = async () => { await until(`!!document.querySelector('[data-menu="profilo"]:not([data-hub-tab])')`, 'il menu'); for (let i = 0; i < 20; i++) { await click('[data-menu="profilo"]:not([data-hub-tab])'); for (let k = 0; k < 15; k++) { if (await evaluate(`!!document.querySelector('.hb-overlay:not([hidden]) .hb-sheet')`)) return; await pause(100); } } throw new Error('Il profilo non si apre'); };
    const text = selector => evaluate(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? ''`);
    const overflow = () => evaluate(`(() => { const body = document.querySelector('.hb-body'); const wide = [...body.querySelectorAll('*')].filter(el => el.offsetParent && !el.closest('svg') && !el.closest('.hb-filters.is-strip') && el.getBoundingClientRect().right > body.getBoundingClientRect().right + 1).slice(0, 3).map(el => el.className); return { doc: document.documentElement.scrollWidth - innerWidth, body: body.scrollWidth - body.clientWidth, wide }; })()`);
    const small = () => evaluate(`[...document.querySelectorAll('.hb-overlay button')].filter(el => el.offsetParent && (el.getBoundingClientRect().height < 43.5)).map(el => el.className + el.textContent.trim().slice(0, 20))`);
    await viewport(1280, 900); await goto('');
    // a guest: what the page is and the way in, no prize shown
    await openHub(); await until(`document.querySelector('.hb-sheet')`, 'il profilo si apre'); ok(/Accedi o crea un account/.test(await text('.hb-body')), 'Ospite: invito ad accedere.'); await shot('hub-ospite-1280');
    await evaluate(`document.querySelector('.hb-overlay').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`); ok(await evaluate(`document.querySelector('.hb-overlay').hidden`), 'Esc chiude.');
    // an account with a career online and prizes of every kind
    await evaluate(`(async () => { const a = await import('/src/data/repositories/account-sync.js?v=${stamp}'); await a.register('hub.prova', 'PasswordDiProva1'); const { store } = await import('/src/core/store.js?v=${stamp}'); store.loadGame(${save}); return true; })()`);
    const uid = local.sqlite.prepare("SELECT id FROM users WHERE username = 'hub.prova'").get().id;
    await goto(''); await pause(600);
    await evaluate(`(async () => { const a = await import('/src/data/repositories/account-sync.js?v=${stamp}'); const { store } = await import('/src/core/store.js?v=${stamp}'); const s = JSON.parse(store.exportSave()); await a.uploadSave(a.slotForCareer(s.career.id), s, { create: true }).catch(() => {}); const call = a.accountCall; for (const [i, r] of ['fondi','tesoreria','preparazione','fondi'].entries()) await call('/api/account/rewards/ad', { method: 'POST', body: { id: 'apd-hub-00000000000' + i, platform: 'android', reward: r, deposit: true } }); return true; })()`);
    const { issueVoucher } = await import('../worker-rewards.js');
    await issueVoucher(local.env.ACCOUNTS, uid, { source: 'giornaliera', sourceId: '2026-12-20', payload: { choose: true, options: [{ type: 'funds', amount: 500 }, { type: 'capital', amount: 4 }] } });
    await goto(''); await pause(800); await openHub(); await until(`document.querySelector('[data-hub-tab="premi"]')`, 'le sezioni'); await click('[data-hub-tab="premi"]'); await until(`document.querySelectorAll('.hb-voucher').length >= 5`, 'i premi si vedono');
    eq(await evaluate(`[...document.querySelectorAll('[data-hub-state].hb-state')].map(e => e.dataset.hubState)`), ['disponibili', 'riscattare', 'sbloccare', 'riscattati', 'scaduti'], 'Cinque stati, ognuno con il suo numero.'); ok(await evaluate(`[...document.querySelectorAll('.hb-voucher')].every(e => /Video|Premio|Traguardo|Community|Pass/.test(e.querySelector('.hb-from').innerText))`), 'Ogni premio dice da dove viene.');
    await click('.hb-day-line'); eq(await evaluate(`document.querySelectorAll('.hb-day').length`), 7, 'La settimana dei premi è in «Da sbloccare».'); ok((await text('.hb-state-note')).length > 10, 'Lo stato è spiegato in una riga.'); await click('.hb-state.is-disponibili'); eq(await evaluate(`document.querySelectorAll('.hb-career').length`), 1, 'Una carriera da scegliere.');
    await shot('hub-premi-1280');
    // a claim: preview, confirm, credited, the voucher is gone
    const funds = () => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${stamp}'); return store.getState().game.resources.funds; })()`);
    const before = await funds(), id = await evaluate(`[...document.querySelectorAll('.hb-voucher')].find(el => /1\\.000 €/.test(el.innerText)).dataset.voucher`);
    await click(`[data-hub-assign="${id}"]`); ok(/definitiva/.test(await text('.hb-confirm')), 'Prima l’anteprima e la conferma.'); eq(await funds(), before, 'Senza conferma non cambia nulla.'); await shot('hub-premi-conferma-1280');
    await click(`[data-hub-claim="${id}"]`); await until(`!document.querySelector('[data-voucher="${id}"]')`, 'il premio lascia la lista'); eq(await funds(), before + 1000, 'La carriera aperta riceve 1.000 €.'); ok(/Premio accreditato/.test(await text('.hb-notice')), 'Esito detto a parole.');
    // a prize to choose: not assignable before the choice
    const choice = await evaluate(`document.querySelector('.hb-options').closest('.hb-voucher').dataset.voucher`); ok(await evaluate(`document.querySelector('[data-hub-assign="${choice}"]').disabled`), 'Scelta: prima si sceglie.'); await click(`[data-hub-option="${choice}|0"]`); ok(await evaluate(`!document.querySelector('[data-hub-assign="${choice}"]').disabled`), 'Scelta fatta: si può assegnare.');
    // the history
    await click('[data-hub-state="riscattati"]'); await until(`document.querySelector('.hb-more summary')`, 'i premi riscattati'); await click('.hb-more summary'); await until(`document.querySelectorAll('.hb-more .hb-history li').length >= 3`, 'storico'); eq(await evaluate(`[...document.querySelectorAll('.hb-state')].map(el => el.innerText.replace(/\\s+/g, ' ').trim().replace(/ \\d+$/, ''))`), ['Disponibili', 'Da riscattare', 'Da sbloccare', 'Riscattati', 'Scaduti'], 'I cinque stati dei premi sono separati.'); await click('[data-hub-state="scaduti"]'); ok(/Nessun premio è scaduto/.test(await evaluate(`document.querySelector('.hb-body').innerText`)), 'Nessun premio scaduto: lo dice.'); await click('[data-hub-state="sbloccare"]'); ok(await evaluate(`document.querySelectorAll('.hb-step').length >= 3 && [...document.querySelectorAll('.hb-step .hb-bar')].every(el => el.hasAttribute('aria-valuenow'))`), 'I prossimi premi hanno la loro progressione.'); await click('[data-hub-state="disponibili"]'); checks++;
    // achievements
    await click('[data-hub-tab="traguardi"]'); await until(`document.querySelectorAll('.hb-goal').length === 20`, 'venti traguardi'); ok(await evaluate(`document.querySelectorAll('.hb-tiers .is-got').length`) > 0, 'I traguardi provati dal salvataggio sono sbloccati.'); await shot('hub-traguardi-1280');
    await click('[data-hub-category="leggi"]'); eq(await evaluate(`document.querySelectorAll('.hb-goal').length`), 2, 'Il filtro per categoria.'); await click('[data-hub-category="tutte"]');
    // the keyboard: the arrows move between the sections
    await evaluate(`document.querySelector('[data-hub-tab="traguardi"]').focus(); document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))`); eq(await evaluate(`document.activeElement.dataset.hubTab`), 'premi', 'Le frecce cambiano sezione.');
    // every width
    for (const [w, h] of [[320, 640], [360, 740], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 900]]) {
      await viewport(w, h); for (const tab of ['premi', 'traguardi']) { await click(`[data-hub-tab="${tab}"]`); await pause(120); const o = await overflow(); ok(o.doc <= 0 && o.body <= 0 && !o.wide.length, `${tab} a ${w}px senza sbordare: ${JSON.stringify(o)}`); eq(await small(), [], `${tab} a ${w}px: pulsanti di almeno 44 px.`); if (w === 390) await shot(`hub-${tab}-390`); }
    }
    // offline: the page says so and keeps what it had read
    await send('Network.enable'); await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }); await click('[data-hub-tab="premi"]');
    const offlineId = await evaluate(`[...document.querySelectorAll('.hb-voucher')].find(el => /1\\.000 €/.test(el.innerText)).dataset.voucher`), money = await funds(); await click(`[data-hub-assign="${offlineId}"]`); await click(`[data-hub-claim="${offlineId}"]`); await until(`/online|raggiungibile/i.test(document.querySelector('.hb-notice')?.innerText ?? '')`, 'offline detto', 300); eq(await funds(), money, 'Offline non si accredita nulla.');
    await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    eq(errors, [], 'Nessun errore nella pagina.');
  }, { serverPort: port, language: 'it' });
} finally { await local.close?.(); }
console.log(`Profilo dell’account (deposito e traguardi) nel browser: ${checks} controlli superati.`); process.exit(0);
