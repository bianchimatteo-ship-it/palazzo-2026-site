// The account profile in a real browser (local Worker, local Chrome): the public name, who sees it, the style, the avatar editor, and the same profile in the Multiplayer (portrait, title, read-only sheet, privacy).
//   node scripts/check-profile-ui.mjs [--no-shots]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { withBrowser } from './lib/browser.mjs';
import { startLocalWorker } from './lib/local-worker.mjs';
import { SEASON_ITEMS, slotOf } from '../src/data/cosmetics.js';
const SHOTS = !process.argv.includes('--no-shots'), OUT = new URL('../docs/qa/screenshots/monetizzazione/', import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const port = 8854, local = await startLocalWorker({ port, publicNames: false });
Object.assign(local.env, { PASS_ENABLED: '1', PASS_TEST_PURCHASES: '1', PASS_STARTS_AT: new Date(Date.now() - 20 * 864e5).toISOString(), MULTIPLAYER_ENABLED: '1' });
let checks = 0; const ok = (v, label) => { assert.ok(v, label); checks++; }, eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
try {
  await withBrowser(async ({ goto, evaluate, viewport, screenshot, errors }) => {
    const shot = async name => { if (SHOTS) await screenshot(`${OUT}${name}.png`); };
    const until = async (expression, label, tries = 150) => { for (let i = 0; i < tries; i++) { if (await evaluate(expression)) return true; await pause(100); } throw new Error(`Attesa scaduta: ${label}`); };
    const click = selector => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);
    const openHub = async () => { await until(`!!document.querySelector('[data-menu="profilo"]:not([data-hub-tab])')`, 'il menu'); for (let i = 0; i < 20; i++) { await click('[data-menu="profilo"]:not([data-hub-tab])'); for (let k = 0; k < 15; k++) { if (await evaluate(`!!document.querySelector('.hb-overlay:not([hidden]) .hb-sheet')`)) return; await pause(100); } } throw new Error('Il profilo non si apre'); };
    const text = selector => evaluate(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? ''`);
    const fill = (selector, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    const overflow = () => evaluate(`(() => { const body = document.querySelector('.hb-body'); const wide = [...body.querySelectorAll('*')].filter(el => el.offsetParent && !el.closest('svg, .hb-track, .hb-tabs, .hb-filters') && el.getBoundingClientRect().right > body.getBoundingClientRect().right + 1).slice(0, 3).map(el => el.className); return document.documentElement.scrollWidth - innerWidth > 0 || body.scrollWidth - body.clientWidth > 0 || wide.length ? JSON.stringify(wide) : ''; })()`);
    const small = () => evaluate(`[...document.querySelectorAll('.hb-overlay button')].filter(el => el.offsetParent && el.getBoundingClientRect().height < 43.5).map(el => el.className + el.textContent.trim().slice(0, 20))`);
    const account = `(await import('/src/data/repositories/account-sync.js?v=${stamp}'))`;
    const grant = (user, slot) => { const item = SEASON_ITEMS.find(x => slotOf(x.id) === slot); local.sqlite.prepare("INSERT OR IGNORE INTO cosmetic_grants (user_id, item_id, source, season_id, granted_at) VALUES (?, ?, 'pass', 's1-istituzioni', '2026-12-20T00:00:00.000Z')").run(user, item.id); return item.id; };
    await viewport(1280, 900); await goto('');
    // the other player: a public profile, a friend, a title of the season
    await evaluate(`(async () => { const a = ${account}; await a.register('accesso.altra', 'PasswordDiProva1'); await a.accountCall('/api/account/profile', { method: 'PUT', body: { baseRev: (await a.accountCall('/api/account/profile')).profile.rev, name: 'Aula Magna', bio: 'Gioco nelle pause.', privacy: 'pubblico' } }); await a.logout?.(); return true; })()`);
    await evaluate(`(async () => { const a = ${account}; await a.register('accesso.segreto', 'PasswordDiProva1'); return true; })()`);
    const id = login => local.sqlite.prepare('SELECT id FROM users WHERE username = ?').get(login).id, other = id('accesso.altra'), me = id('accesso.segreto');
    await goto(''); await pause(600); await openHub(); await until(`document.querySelector('.hb-id')`, 'il profilo si apre');
    ok(await evaluate(`document.querySelector('[data-hub-tab="profilo"]').getAttribute('aria-selected') === 'true'`), 'Il profilo è la prima sezione.');
    ok(/Scegli il tuo nome pubblico/.test(await text('.hb-first')), 'Senza un nome scelto, il profilo lo chiede.'); ok(!/accesso\.segreto/.test(await text('.hb-id')), 'Il nome di accesso non è il nome pubblico.'); await shot('profilo-nuovo-1280');
    // name, bio, privacy
    await click('[data-hub-edit]'); await until(`document.querySelector('[data-hub-profile-form]')`, 'il modulo'); await shot('profilo-modifica-1280');
    await fill('[data-hub-draft="name"]', 'Aula Magna'); await fill('[data-hub-draft="bio"]', 'Preferisco le leggi alle interviste.'); await click('[data-hub-profile-form] button[type="submit"]');
    await until(`document.querySelector('.hb-notice')`, 'risposta al nome già preso'); ok(await evaluate(`!!document.querySelector('[data-hub-profile-form]')`), 'Nome già usato: il modulo resta aperto.');
    eq(await evaluate(`document.querySelector('[data-hub-draft="bio"]').value`), 'Preferisco le leggi alle interviste.', 'Quello che si è scritto non si perde.');
    await fill('[data-hub-draft="name"]', 'Quorum Zero'); await click('[data-hub-profile-form] button[type="submit"]'); await until(`/Quorum Zero/.test(document.querySelector('.hb-id')?.innerText)`, 'il nome si aggiorna'); eq(await evaluate(`document.querySelector('.hb-top h2').textContent`), 'Quorum Zero', 'Il nome è anche in testata.'); ok(!(await evaluate(`!!document.querySelector('.hb-first')`)), 'L’invito a scegliere il nome sparisce.');
    // style: an item owned is worn, one of the Pass is only tried
    grant(me, 'cornice');
    await goto(''); await pause(500); await openHub(); await until(`document.querySelectorAll('.hb-item').length > 3`, 'gli oggetti'); await evaluate(`document.querySelector('.hb-items').scrollIntoView({ block: 'center' })`); await shot('profilo-stile-1280');
    const owned = await evaluate(`[...document.querySelectorAll('.hb-item:not(.is-locked):not(.is-on)')][0]?.dataset.hubItem ?? null`); ok(owned, 'Una cornice posseduta si può mettere.'); await click(`[data-hub-item="${owned}"]`); await click('[data-hub-wear]'); await until(`document.querySelector('[data-hub-item="${owned}"].is-on')`, 'la cornice è indossata'); eq(JSON.parse(local.sqlite.prepare('SELECT equipped FROM profiles WHERE user_id = ?').get(me).equipped).cornice, owned.split('|')[1], 'Il server la ricorda.');
    // owned first, then what is still to be had; a tap on a locked one opens its sheet (how it is got, price, animation), from which it can be tried but never worn
    const order = await evaluate(`[...document.querySelectorAll('.hb-shelf')].map(el => [el.querySelectorAll('.hb-item').length, el.querySelectorAll('.hb-item.is-locked').length])`); ok(order.length === 2 && order[0][1] === 0 && order[1][0] === order[1][1] && order[1][0] > 0, 'Prima gli oggetti posseduti, poi quelli da ottenere.');
    const locked = await evaluate(`document.querySelector('.hb-item.is-locked')?.dataset.hubSheet ?? null`); ok(locked, 'Le cornici del Pass si vedono.'); await click(`.hb-item.is-locked[data-hub-sheet="${locked}"]`); await until(`document.querySelector('.hb-item-sheet [data-is-action]')`, 'la scheda'); const said = await evaluate(`document.querySelector('.hb-item-sheet').innerText`); for (const word of ['Bloccato', 'Come si ottiene', 'Requisito', 'Prezzo', 'Dove lo vedrai']) ok(said.includes(word), `La scheda dice «${word}».`);
    await click('.hb-item-sheet [data-is-action^="try:"]'); await until(`document.querySelector('.hb-try')`, 'la prova'); ok(!(await evaluate(`!!document.querySelector('[data-hub-wear]')`)), 'Una cornice bloccata si prova, non si mette.');
    // each slot has something to show, at every width
    for (const slot of await evaluate(`[...document.querySelectorAll('[data-hub-slot]')].map(el => el.dataset.hubSlot)`)) { await click(`[data-hub-slot="${slot}"]`); ok(await evaluate(`document.querySelectorAll('.hb-item').length >= 1`), `Scheda ${slot}: ci sono oggetti.`); }
    for (const [w, h] of [[320, 640], [360, 740], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 800], [1440, 900]]) { await viewport(w, h); await pause(150); eq(await overflow(), '', `Profilo a ${w} px senza sbordare.`); eq(await small(), [], `Profilo a ${w} px: pulsanti di almeno 44 px.`); if (w === 390) await shot('profilo-390'); }
    // the avatar editor of the account: the season's clothes are there, locked
    await viewport(1280, 900); await click('[data-hub-avatar]'); await until(`document.querySelector('.avatar-studio, .avatar-editor, [data-avatar-field], .avatar-choice')`, 'l’editor'); await pause(500); await shot('profilo-editor-1280'); ok(await evaluate(`document.querySelectorAll('.avatar-choice.is-pass').length > 0`), 'I capi del Pass sono nell’editor, bloccati.');
    eq(await evaluate(`document.querySelectorAll('.avatar-choice.is-pass[data-avatar-value]').length`), 0, 'Un capo bloccato non si sceglie.');
    // Multiplayer: portrait, public name, the sheet of a friend, the privacy
    const [a, b] = [me, other].sort();
    await goto(''); await pause(500); await evaluate(`(async () => { await ${account}.accountCall('/api/mp/friends'); return true; })()`); local.sqlite.prepare("INSERT INTO mp_friends (user_a, user_b, since) VALUES (?, ?, '2026-12-01T00:00:00.000Z')").run(a, b);
    await click('.menu-multiplayer[data-menu="multiplayer"]'); await until(`document.querySelector('.mp-shell [data-mp-view="friends"]')`, 'il Multiplayer'); await click('.mp-shell [data-mp-view="friends"]'); await until(`document.querySelector('[data-mp-who="Aula Magna"] svg')`, 'il volto dell’altro giocatore'); await until(`/Quorum Zero/.test(document.querySelector('.mpn-who')?.getAttribute('aria-label') ?? '')`, 'il nome pubblico di chi gioca');
    ok(!/accesso\./.test(await evaluate(`document.body.innerText`)), 'Nessun nome di accesso nel Multiplayer.'); await shot('multiplayer-amici-volti-1280');
    await click('.mp-friend [data-mp-who="Aula Magna"]') || await click('[data-mp-who="Aula Magna"]'); await until(`document.querySelector('.hb-player .hb-id')`, 'la scheda del giocatore'); const sheet = await text('.hb-player'); ok(/Aula Magna/.test(sheet) && /Gioco nelle pause/.test(sheet) && /Sfida/.test(sheet) && /Segnala o blocca/.test(sheet), 'La scheda mostra profilo e azioni.'); ok(!/accesso\.|@/.test(sheet), 'La scheda non mostra dati di accesso.'); await pause(400); await shot('profilo-altro-1280');
    await viewport(390, 844); await pause(200); eq(await overflow(), '', 'Scheda a 390 px senza sbordare.'); eq(await small(), [], 'Scheda a 390 px: pulsanti di almeno 44 px.'); await shot('profilo-altro-390');
    await evaluate(`document.querySelector('.hb-player').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`); ok(!(await evaluate(`!!document.querySelector('.hb-player')`)), 'Esc chiude la scheda.');
    local.sqlite.prepare("UPDATE profiles SET privacy = 'privato' WHERE user_id = ?").run(other); await viewport(1280, 900); await goto(''); await pause(500); await click('.menu-multiplayer[data-menu="multiplayer"]'); await until(`document.querySelector('.mp-shell [data-mp-view="friends"]')`, 'di nuovo il Multiplayer'); await click('.mp-shell [data-mp-view="friends"]'); await until(`document.querySelector('[data-mp-who="Aula Magna"]')`, 'l’amico'); await pause(700);
    ok(await evaluate(`!!document.querySelector('[data-mp-who="Aula Magna"] .mp-mono')`), 'Profilo privato: iniziali, nessun volto.'); await click('[data-mp-who="Aula Magna"]'); await until(`/Profilo riservato/.test(document.querySelector('.hb-player')?.innerText ?? '')`, 'profilo riservato'); checks++; await shot('profilo-riservato-1280');
    eq(errors.filter(e => !/404/.test(JSON.stringify(e))), [], 'Nessun errore nella pagina.');
  }, { serverPort: port, language: 'it' });
} finally { await local.close?.(); }
console.log(`Profilo nel browser: ${checks} controlli superati (nome pubblico, privacy, stile, editor, volti e scheda nel Multiplayer).`);
process.exit(0);
