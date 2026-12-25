// The Politicando Pass in a real browser (local Worker, local Chrome): the path of 30 levels, free and Premium prizes, claims, the try-on, missions, the bonus after level 30, Premium bought half way, the end of the season, every width.
//   node scripts/check-pass-ui.mjs [--no-shots]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { withBrowser } from './lib/browser.mjs';
import { startLocalWorker } from './lib/local-worker.mjs';
const SHOTS = !process.argv.includes('--no-shots'), OUT = new URL('../docs/qa/screenshots/monetizzazione/', import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const port = 8856, local = await startLocalWorker({ port }), startedAgo = days => new Date(Date.now() - days * 864e5).toISOString();
Object.assign(local.env, { PASS_ENABLED: '1', PASS_TEST_PURCHASES: '1', PASS_STARTS_AT: startedAgo(20) });
import { xpAt } from '../src/data/pass-season.js';
let checks = 0; const ok = (v, label) => { assert.ok(v, label); checks++; }, eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
try {
  await withBrowser(async ({ goto, evaluate, viewport, screenshot, errors }) => {
    const shot = async name => { if (SHOTS) await screenshot(`${OUT}${name}.png`); };
    const until = async (expression, label, tries = 150) => { for (let i = 0; i < tries; i++) { if (await evaluate(expression)) return true; await pause(100); } throw new Error(`Attesa scaduta: ${label}`); };
    const click = selector => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el || el.disabled) return false; el.click(); return true; })()`);
    const openHub = async () => { await until(`!!document.querySelector('[data-menu="profilo"]:not([data-hub-tab])')`, 'il menu'); for (let i = 0; i < 20; i++) { await click('[data-menu="profilo"]:not([data-hub-tab])'); for (let k = 0; k < 15; k++) { if (await evaluate(`!!document.querySelector('.hb-overlay:not([hidden]) .hb-sheet')`)) return; await pause(100); } } throw new Error('Il profilo non si apre'); };
    const text = selector => evaluate(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? ''`);
    const overflow = () => evaluate(`(() => { const body = document.querySelector('.hb-body'); const wide = [...body.querySelectorAll('*')].filter(el => el.offsetParent && !el.closest('svg, .hb-track, .hb-road') && el.getBoundingClientRect().right > body.getBoundingClientRect().right + 1).slice(0, 3).map(el => el.className); return document.documentElement.scrollWidth - innerWidth > 0 || body.scrollWidth - body.clientWidth > 0 || wide.length ? JSON.stringify(wide) : ''; })()`);
    const small = () => evaluate(`[...document.querySelectorAll('.hb-overlay button')].filter(el => el.offsetParent && el.getBoundingClientRect().height < 43.5).map(el => el.className + el.textContent.trim().slice(0, 20))`);
    const show = selector => evaluate(`(() => { document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); return true; })()`);
    await viewport(1280, 900); await goto('');
    await evaluate(`(async () => { const a = await import('/src/data/repositories/account-sync.js?v=${stamp}'); await a.register('pass.prova', 'PasswordDiProva1'); return true; })()`);
    const uid = local.sqlite.prepare("SELECT id FROM users WHERE username = 'pass.prova'").get().id;
    let n = 0; const xp = amount => local.sqlite.prepare("INSERT INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, career_id, at) VALUES (?, 's1-istituzioni', ?, 'settimanale', ?, '2026-12-20', NULL, ?)").run(uid, `prova:${++n}`, amount, new Date().toISOString());
    const open = async () => { await goto(''); await pause(500); await openHub(); await until(`document.querySelector('[data-hub-tab="pass"]')`, 'la scheda del Pass'); await click('[data-hub-tab="pass"]'); await until(`document.querySelector('.hb-track')`, 'il percorso'); await pause(200); };
    const owned = () => local.sqlite.prepare('SELECT item_id FROM cosmetic_grants WHERE user_id = ?').all(uid).map(row => row.item_id);
    // level 0: what there is to win, nothing to claim
    await open(); eq(await evaluate(`[document.querySelectorAll('.hb-col').length, document.querySelectorAll('.hb-cell.is-premium').length, document.querySelectorAll('.hb-cell.is-free').length, document.querySelectorAll('.hb-cell.is-ready').length]`), [30, 30, 15, 0], 'Trenta livelli, trenta ricompense Premium, quindici gratuite, nulla da riscattare all’inizio.');
    ok(/Finisce fra/.test(await text('.hb-pass-when')) && /ora italiana/.test(await text('.hb-pass-when')), 'La fine della stagione, in ora italiana.'); const quests = []; for (const id of await evaluate(`[...document.querySelectorAll('[data-hub-quest]')].map(e => e.dataset.hubQuest)`)) { await click(`[data-hub-quest="${id}"]`); await pause(200); quests.push(await evaluate(`document.querySelectorAll('.hb-mission').length`)); if (quests.length === 1) ok(/Cambiano fra/.test(await text('.hb-body')), 'La scadenza delle missioni del giorno.'); } ok(quests.length >= 3 && quests.every(n => n > 0) && quests.reduce((a, n) => a + n, 0) >= 8, `Le missioni con requisito, progresso e XP, una scheda per gruppo (${quests}).`); await click('[data-hub-quest]');
    // the shop shows it too, on the figure, without a price or a buy button, and leads here
    await goto(''); await pause(700); await click('.menu-shop, [data-shop-open]'); await until(`document.querySelector('[data-shop-tab="pass"]')`, 'il Pass nel Negozio'); await click('.shop-tabs [data-shop-tab="pass"]'); await until(`document.querySelector('[data-shop-hub="pass"]')`, 'la pagina del Pass nel Negozio'); await pause(700); const sold = await text('.shop-sheet'); ok(/non è ancora in vendita/.test(sold) && await evaluate(`document.querySelectorAll('.shop-section .shop-price, .shop-section [data-shop-buy]').length`) === 0, 'Negozio: Premium non è in vendita, nessun prezzo.'); await shot('negozio-pass-1280');
    await viewport(390, 844); await pause(200); ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.shop-section *')].every(el => el.closest('svg') || el.getBoundingClientRect().right <= innerWidth + 1)`), 'Negozio, Pass a 390 px senza sbordare.'); await viewport(1280, 900);
    await click('[data-shop-hub="pass"]'); await until(`document.querySelector('.hb-track')`, 'dal Negozio al Pass'); checks++;
    // the middle: free prizes claimed one by one and all together, Premium closed
    xp(xpAt(12) + 10); await open(); eq(await text('.hb-level-n b'), '12', 'Il livello raggiunto.'); eq(await evaluate(`document.querySelectorAll('.hb-cell.is-free.is-ready').length`), 6, 'Sei gratuite da riscattare.'); await shot('pass-percorso-1280');
    await click('[data-hub-cell="free|2"]'); await click('[data-hub-pass-claim="free|2"]'); await until(`document.querySelector('[data-hub-cell="free|2"].is-got')`, 'la prima riscattata'); ok(/deposito/.test(await text('.hb-prize')), 'Un buono va nel deposito premi.');
    await click('[data-hub-pass-claim="all"]'); await until(`document.querySelectorAll('.hb-cell.is-free.is-got').length === 6`, 'tutte le gratuite'); eq(await evaluate(`document.querySelectorAll('.hb-cell.is-ready').length`), 0, 'Nulla resta da riscattare.');
    await click('[data-hub-cell="premium|3"]'); await until(`document.querySelector('.hb-prize-art.is-figure svg')`, 'l’anteprima sulla figura'); await show('.hb-prize'); ok(!(await evaluate(`!!document.querySelector('[data-hub-pass-claim="premium|3"]')`)), 'Una ricompensa Premium non si riscatta senza Premium.'); await shot('pass-anteprima-bloccata-1280');
    await click('[data-hub-cell="premium|30"]'); await show('.hb-prize'); await pause(300); await shot('pass-livello-30-1280');
    // Premium in the test environment: no payment, no price invented; the levels already reached open at once
    await click('[data-hub-premium]'); await until(`document.querySelector('.hb-premium')`, 'le vie del Premium'); await show('.hb-premium'); const offers = await text('.hb-premium'); ok(/30 giorni completi di Ad-Free/.test(offers) && /nessun pagamento/.test(offers) && !/€/.test(offers), 'Le tre vie e il loro stato, senza prezzi non approvati.'); await shot('pass-premium-1280');
    // the paid path holds a chest whose content is drawn: its odds are one tap away, before any payment
    ok(await evaluate(`!!document.querySelector('.hb-premium [data-hub-odds]')`), 'Accanto alle offerte del Premium: le probabilità della cassa a sorpresa.'); await click('.hb-premium [data-hub-odds]'); await until(`document.querySelector('dialog.wo[open]')`, 'le probabilità della cassa');
    ok(/28\s?%/.test(await text('dialog.wo[open]')), 'La finestra dice la probabilità di ogni premio della Cassa Argento.'); await evaluate(`(() => { document.querySelector('dialog.wo[open]').close(); return true; })()`); await pause(300);
    const kind = await evaluate(`document.querySelector('[data-hub-test]').dataset.hubTest`); await click(`[data-hub-test="${kind}"]`); await until(`document.querySelectorAll('.hb-cell.is-premium.is-ready').length === 12`, 'dodici Premium già aperte'); checks++;
    await click('[data-hub-pass-claim="all"]'); await until(`document.querySelectorAll('.hb-cell.is-premium.is-got').length === 12`, 'riscattate'); ok(owned().includes('avatar-outfit-rappresentanza'), 'Il completo è dell’account.');
    // the piece just won is worn by the avatar of the account
    await click('[data-hub-tab="profilo"]'); await until(`document.querySelector('.hb-id')`, 'il profilo'); await click('[data-hub-avatar]'); await until(`document.querySelector('.avatar-choice')`, 'l’editor'); await pause(300);
    const outfit = `document.querySelector('[data-avatar-field="outfit"][data-avatar-value="rappresentanza"]')`; ok(await evaluate(`!!${outfit} && !${outfit}.disabled`), 'Il completo riscattato si sceglie nell’editor.'); await evaluate(`(() => { const el = ${outfit}; el.click(); ${outfit}.scrollIntoView({ block: 'center' }); return true; })()`); await pause(500); await shot('pass-capo-indossato-1280');
    await evaluate(`[...document.querySelectorAll('button')].find(el => /Salva avatar/.test(el.textContent)).click()`); for (let i = 0; i < 60 && JSON.parse(local.sqlite.prepare('SELECT avatar FROM profiles WHERE user_id = ?').get(uid).avatar ?? '{}').outfit !== 'rappresentanza'; i++) await pause(100); eq(JSON.parse(local.sqlite.prepare('SELECT avatar FROM profiles WHERE user_id = ?').get(uid).avatar).outfit, 'rappresentanza', 'L’avatar dell’account lo indossa.');
    // after level 30: the bonus bar fills again and again, each prize by hand; level 30 once
    xp(xpAt(30) - xpAt(12) + 760); await open(); eq(await text('.hb-level-n b'), '30', 'Livello massimo.'); ok(/Riscatta il premio del livello 30/.test(await text('.hb-bonus')) && !(await evaluate(`!!document.querySelector('[data-hub-pass-claim="bonus|1"]')`)), 'Il bonus si apre con il premio del livello 30.');
    for (const track of ['premium', 'free']) { await click(`[data-hub-cell="${track}|30"]`); await until(`!!document.querySelector('.hb-prize [data-hub-pass-claim="${track}|30"]:not([disabled])')`, `pulsante del livello 30 ${track}`); await click(`.hb-prize [data-hub-pass-claim="${track}|30"]`); await until(`document.querySelector('[data-hub-cell="${track}|30"].is-got')`, `livello 30 ${track}`); }
    await show('.hb-bonus'); await shot('pass-bonus-1280'); ok(await click('[data-hub-pass-claim="bonus|1"]'), 'La ricompensa bonus si riscatta.'); await until(`/Una già riscattata/.test(document.querySelector('.hb-bonus').innerText)`, 'la prima bonus'); ok(await evaluate(`!!document.querySelector('[data-hub-pass-claim="bonus|2"]')`), 'Dopo la prima c’è la seconda.');
    await click('[data-hub-pass-claim="all"]'); await until(`document.querySelectorAll('.hb-cell.is-got').length === 45`, 'tutto riscattato'); eq(owned().filter(id => id === 'avatar-outfit-legislatura').length, 1, 'Il premio del livello 30 una volta sola.'); eq(local.sqlite.prepare('SELECT COUNT(*) AS n FROM adfree_grants WHERE user_id = ?').get(uid).n, 1, 'I 30 giorni di Ad-Free una volta sola.');
    // every width
    for (const [w, h] of [[320, 640], [360, 740], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 900]]) { await viewport(w, h); await pause(150); eq(await overflow(), '', `Pass a ${w} px senza sbordare.`); eq(await small(), [], `Pass a ${w} px: pulsanti di almeno 44 px.`); if ([390, 768].includes(w)) { await show('.hb-pass'); await shot(`pass-${w}`); await show('.hb-missions'); await shot(`pass-missioni-${w}`); } }
    // the season is over: no more XP, what was won stays
    await viewport(1280, 900); local.env.PASS_STARTS_AT = startedAgo(32); await open(); ok(/conclusa|finita|terminata/i.test(await text('.hb-pass')), 'La stagione finita lo dice.'); await shot('pass-stagione-finita-1280'); ok(owned().includes('avatar-outfit-legislatura'), 'Quello che si è vinto resta.');
    // before it starts
    local.env.PASS_STARTS_AT = startedAgo(-5); await open(); ok(/Comincia|Inizia/i.test(await text('.hb-pass')), 'La stagione che deve cominciare lo dice.'); await shot('pass-prima-1280');
    // switched off: the tab is not there
    local.env.PASS_ENABLED = '0'; await goto(''); await pause(500); await openHub(); await until(`document.querySelector('.hb-id')`, 'il profilo senza Pass'); await pause(600); ok(!(await evaluate(`!!document.querySelector('[data-hub-tab="pass"]')`)), 'Pass spento: nessuna scheda vuota.');
    eq(errors, [], 'Nessun errore nella pagina.');
  }, { serverPort: port, language: 'it' });
} finally { await local.close?.(); }
console.log(`Politicando Pass nel browser: ${checks} controlli superati (percorso, riscatti, anteprime, Premium in prova, bonus, stagione finita, tutte le larghezze).`);
process.exit(0);
