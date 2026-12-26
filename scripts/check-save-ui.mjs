// «Salva», «Carica partita» and «Account e salvataggi online» in a real browser with a local Worker: name and note, a copy apart, the same name twice, a copy replaced (asked first, the old one kept aside), the limit, a write that
// fails, offline, a conflict between two devices, an old save without the new data, every width.   node scripts/check-save-ui.mjs [--no-shots]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { withBrowser } from './lib/browser.mjs';
import { startLocalWorker } from './lib/local-worker.mjs';
import { playedSave } from './lib/played-save.mjs';
const SHOTS = !process.argv.includes('--no-shots'), OUT = new URL(`../docs/qa/screenshots/${process.argv.find(a => a.startsWith('--out='))?.slice(6) ?? 'monetizzazione'}/`, import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const { save } = playedSave({ seed: 'salva', level: 'comunale', weeks: 5 });
const local = await startLocalWorker({ port: 8844 });
let checks = 0; const ok = (v, label) => { assert.ok(v, label); checks++; }, eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const v = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
try {
  await withBrowser(async ({ goto, evaluate, viewport, screenshot, errors }) => {
    const shot = async name => { if (SHOTS) await screenshot(`${OUT}${name}.png`); };
    const until = async (expression, label, tries = 90) => { for (let i = 0; i < tries; i++) { if (await evaluate(expression)) return true; await pause(100); } throw new Error(`Attesa scaduta: ${label} — ${errors.slice(-2).join(' | ').slice(0, 600)} — ${await evaluate('document.querySelector(".menu-error, .toast")?.innerText')}`); };
    const click = selector => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);
    const text = selector => evaluate(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? ''`), count = selector => evaluate(`document.querySelectorAll(${JSON.stringify(selector)}).length`);
    const type = (name, value) => evaluate(`(() => { const el = document.querySelector('.sv-form [name="${name}"]'); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    const inStore = body => evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${v}'); ${body} })()`);
    const play = async () => { await goto(''); await until(`document.querySelector('[data-menu="continua"], .page-wrap')`, 'il menu'); if (await count('[data-menu="continua"]')) await click('[data-menu="continua"]'); await until(`document.querySelector('.topbar [data-action="save"]') && !document.querySelector('[data-menu="continua"]')`, 'la partita'); await pause(150); };
    const openSave = async () => { await click('.topbar [data-action="save"]'); await until(`document.querySelector('.sv-form')`, 'la finestra Salva'); };
    const submit = () => evaluate(`document.querySelector('.sv-form').requestSubmit()`), closed = () => evaluate(`document.querySelector('.sv-overlay')?.hidden !== false`);
    const menuPage = async name => { await goto(''); await until(`document.querySelector('[data-menu="${name}"]')`, 'il menu'); await click(`[data-menu="${name}"]`); await pause(350); };
    const fits = async (selector, where) => { const r = await evaluate(`(() => { const b = document.querySelector('${selector}'), lim = b.getBoundingClientRect().right + 1; return { doc: document.documentElement.scrollWidth - innerWidth, wide: [...b.querySelectorAll('*')].filter(e => e.offsetParent && !e.closest('svg, .emblem') && e.getBoundingClientRect().right > lim).slice(0, 3).map(e => e.className || e.tagName) }; })()`); ok(r.doc <= 0 && !r.wide.length, `${where}: niente fuori dai bordi ${JSON.stringify(r)}`); };

    await viewport(1280, 900); await goto(''); await inStore(`store.loadGame(${save}); store.save(); return true;`);
    // ---- the button is the one it was; the dialog, cancelled, changes nothing ----
    await play(); const button = await evaluate(`(() => { const b = document.querySelector('.topbar [data-action="save"]'); return [b.className, b.getAttribute('aria-label')]; })()`); eq(button, ['icon-button', 'Salva carriera'], 'Il pulsante Salva è lo stesso.');
    const revision = () => inStore(`return store.getState().saveMeta.revision;`), at = await revision();
    await openSave(); const suggested = await evaluate(`document.querySelector('.sv-form [name="name"]').value`); ok(/settimana \d+/.test(suggested), 'Nome proposto.'); ok(/Territorio/.test(await text('.sv-summary')) && /Nel gioco/.test(await text('.sv-summary')) && /Oggi/.test(await text('.sv-summary')), 'Riepilogo.'); await shot('salva-dialogo-1280');
    await click('.sv-form [data-save-close]'); ok(await closed(), 'Annulla chiude.'); eq(await revision(), at, 'Annullare non salva.'); ok(await count('.topbar'), 'La partita è ancora aperta.');
    await openSave(); await evaluate(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`); ok(await closed(), 'Esc chiude.');
    // ---- the running game with a name and a note ----
    await openSave(); await type('name', '   '); await submit(); ok(/Scrivi un nome/.test(await text('.sv-error')), 'Il nome serve.');
    await type('name', 'Verso le comunali'); await type('note', 'Prima del voto sul bilancio'); await submit(); await until(`document.querySelector('.sv-results')`, 'esito'); ok(/Salvata/.test(await text('.sv-step')) && /Su questo dispositivo/.test(await text('.sv-results')) && !/Copia aggiornata/.test(await text('.sv-results')), 'Esito vero: qui sì, online no.'); ok(await revision() > at, 'La partita è stata scritta.'); await shot('salva-esito-1280');
    await until(`document.querySelector('.sv-overlay').hidden`, 'si chiude da sola'); await goto(''); eq(await inStore(`return store.getState().saveMeta.label;`), { name: 'Verso le comunali', note: 'Prima del voto sul bilancio' }, 'Nome e nota restano dopo la riapertura.');
    // ---- the automatic saves never open it ----
    await play(); await inStore(`store.save(); store.navigate('partito'); return true;`); await pause(250); ok(await closed(), 'Il salvataggio automatico non apre la finestra.');
    // ---- copies: new, same name, replaced ----
    const copy = async (name, note = '') => { await openSave(); await click('.sv-form input[value="new"]'); await type('name', name); await type('note', note); await submit(); };
    await copy('Backup di prova', 'Nota <b>lunga</b>'); await until(`document.querySelector('.sv-results')`, 'copia'); await click('.sv-step [data-save-close]'); eq(await inStore(`return store.listSlots().filter(s => !s.autoPreserve).length;`), 1, 'Una copia.');
    await copy('backup di prova'); eq(await evaluate(`document.querySelector('.sv-form [name="name"]').value`), 'backup di prova (2)', 'Nome doppio: ne propone un altro.'); await submit(); await until(`document.querySelector('.sv-results')`, 'seconda copia'); await click('.sv-step [data-save-close]');
    await openSave(); const slot = await inStore(`return store.listSlots().find(s => s.name === 'Backup di prova').id;`); await click(`.sv-form input[value="${slot}"]`); eq(await evaluate(`document.querySelector('.sv-form [name="name"]').value`), 'Backup di prova', 'Scegliendo una copia compare il suo nome.');
    const versions = await inStore(`return store.localVersions().length;`); await submit(); ok(/Sostituire/.test(await text('.sv-step')), 'La sostituzione si chiede.'); await shot('salva-sostituisci-1280'); await click('[data-save-back]'); ok(await count('.sv-form'), 'Si torna indietro.'); await submit(); await click('[data-save-replace]'); await until(`document.querySelector('.sv-results')`, 'sostituita'); eq(await inStore(`return store.listSlots().filter(s => !s.autoPreserve).length;`), 2, 'Nessuna copia in più.'); ok(await inStore(`return store.localVersions().length;`) >= versions, 'La copia di prima è tra quelle di sicurezza.'); await click('.sv-step [data-save-close]');
    // ---- the limit ----
    for (const n of [3, 4, 5]) { await copy(`Copia ${n}`); await until(`document.querySelector('.sv-results')`, `copia ${n}`); await click('.sv-step [data-save-close]'); }
    await openSave(); ok(await evaluate(`document.querySelector('.sv-form input[value="new"]').disabled`), 'Con cinque copie non se ne crea una sesta.'); ok(/tutti i 5 posti/.test(await text('.sv-where')), 'E dice perché.'); await click('.sv-form [data-save-close]');
    // ---- a write that fails: no success, the form with what was typed ----
    await inStore(`globalThis.__save = store.save; store.save = () => ({ ok: false, error: 'spazio esaurito' }); const status = store.saveStatus; globalThis.__status = status; store.saveStatus = () => ({ ...status(), ok: false, error: 'spazio esaurito' }); return true;`);
    await openSave(); await type('name', 'Tentativo'); await submit(); await until(`document.querySelector('.sv-alert')`, 'errore'); ok(/non riuscito: spazio esaurito/.test(await text('.sv-alert')) && await evaluate(`document.querySelector('.sv-form [name="name"]').value`) === 'Tentativo', 'L’errore è detto e il testo resta.'); await shot('salva-errore-1280'); await inStore(`store.save = globalThis.__save; store.saveStatus = globalThis.__status; return true;`); await click('.sv-form [data-save-close]');

    // ---- «Carica partita» as a guest ----
    await menuPage('carica'); eq(await count('[data-load-section="slots"] > .slot-list [data-slot-row]'), 5, 'Cinque copie.'); eq(await count('.sv-latest'), 2, 'Partita in corso e ultimo salvataggio.'); ok(/Copia 5/.test(await text('.sv-card.is-latest')), 'L’ultimo è il più recente.'); ok(/Nota <b>lunga<\/b>/.test(await text('.menu-popup')) && !await count('.sv-note b'), 'La nota è testo, mai codice.'); ok(await count('.sv-card .sv-face svg') >= 6, 'Con il volto della carriera.');
    ok(await evaluate(`[...document.querySelectorAll('[data-slot-row]')].every(r => r.querySelector('.primary-button').textContent.trim() === 'Carica')`), 'Carica è l’azione principale.'); ok(/Accedi per vedere/.test(await text('[data-load-section="cloud"]')), 'Online: serve l’accesso.');
    await click(`[data-slot-load="${slot}"]`); await until(`document.querySelector('.topbar')`, 'caricata'); eq(await inStore(`return [store.getState().saveMeta.label?.name, store.listSlots().filter(s => !s.autoPreserve).length];`), ['Backup di prova', 5], 'Caricare porta il nome della copia e non cancella niente.');
    // an old copy, without name chosen, note, place or face
    await evaluate(`(() => { const key = 'politicando.slots.v1', list = JSON.parse(localStorage.getItem(key)); const s = list.find(x => x.name === 'Copia 3'); for (const k of ['named', 'note', 'territory', 'avatar', 'title']) delete s[k]; s.name = 'Vecchia · settimana 5'; localStorage.setItem(key, JSON.stringify(list)); return true; })()`);
    await menuPage('carica'); ok(/Vecchia · settimana 5/.test(await text('.menu-popup')), 'Un salvataggio di prima si vede ancora.');

    // ---- the account ----
    await evaluate(`(async () => { const a = await import('/src/data/repositories/account-sync.js?v=${v}'); await a.register('salva.prova', 'PasswordDiProva1'); return true; })()`);
    await menuPage('account'); ok(/Connesso come/.test(await text('[data-acct="account"]')) && /Mai/.test(await text('.ac-facts')), 'Account senza copie: ultima sincronizzazione mai.'); ok(!await count('[data-cloud-load]'), 'Non è un secondo elenco di partite.'); ok(await count('[data-acct-state="none"]') === 1, 'Lo stato detto in una frase: ancora nulla online.');
    await click('[data-account-action="link"]'); await until(`document.querySelector('[data-sync-status="synced"]')`, 'sincronizzata'); ok(/Raggiungibile/.test(await text('.ac-facts')) && !/Mai/.test(await text('.ac-facts')), 'Ora l’ultima sincronizzazione c’è.'); ok(/Tutto salvato online/.test(await text('[data-acct-state="ok"]')), 'Stato verde: tutto salvato online.'); await shot('dopo-account-1280');
    await play(); await openSave(); await type('name', 'Giunta nuova'); await type('note', 'Con la nota online'); await submit(); await until(`/Copia aggiornata sul tuo account/.test(document.querySelector('.sv-results')?.innerText ?? '')`, 'online confermato', 120); await shot('salva-online-1280');
    const cloud = local.sqlite.prepare('SELECT name, meta, revision, slot FROM saves').get(), meta = JSON.parse(cloud.meta); eq([cloud.name, meta.note, Boolean(meta.avatar?.face)], ['Giunta nuova', 'Con la nota online', true], 'Nome, nota e volto sono online.');
    await menuPage('carica'); await until(`document.querySelector('[data-cloud-row]')`, 'copie online'); ok(/Sincronizzata/.test(await text('[data-cloud-row]')) && /Con la nota online/.test(await text('[data-cloud-row]')), 'La scheda online.'); await shot('dopo-carica-1280');
    // ---- offline: kept here, waiting, nothing claimed ----
    await play(); await evaluate(`globalThis.__fetch = fetch; globalThis.fetch = (u, o) => /\\/api\\//.test(String(u?.url ?? u)) ? Promise.reject(new TypeError('Failed to fetch')) : __fetch(u, o); true`);
    await openSave(); await type('name', 'Senza rete'); await submit(); await until(`document.querySelector('.sv-results') && !/Invio in corso/.test(document.querySelector('.sv-results').innerText)`, 'esito senza rete', 130); const off = await text('.sv-results'); ok(/Su questo dispositivo/.test(off) && /in attesa/i.test(off) && !/Copia aggiornata/.test(off), `Senza rete: qui sì, online in attesa (${off})`); await shot('salva-offline-1280'); await pause(3000); ok(!await closed(), 'L’avviso resta finché non lo chiudi.'); await click('.sv-step [data-save-close]');
    await click('[data-action="menu"]'); await until(`document.querySelector('[data-menu="carica"]')`, 'menu'); await click('[data-menu="carica"]'); await until(`document.querySelector('[data-cloud-state="offline"]')`, 'offline detto'); ok(/In attesa/.test(await text('[data-cloud-row]')) || await count('.sv-empty[data-cloud-state]') > 0, 'La copia online risulta in attesa.');
    // ---- the network is back, and another device has gone ahead: a conflict, both kept ----
    await evaluate(`globalThis.fetch = globalThis.__fetch; true`);
    await evaluate(`(async () => { const a = await import('/src/data/repositories/account-sync.js?v=${v}'); const now = (await a.listCloudSaves())[0], got = await a.downloadSave(now.slot, { commit: false }); const s = got.state; s.game.week.index += 3; s.game.week.number += 3; s.clock.currentDate = new Date(Date.parse(s.clock.currentDate) + 21 * 864e5).toISOString().slice(0, 10); await a.accountCall('/api/saves/' + now.slot, { method: 'PUT', body: { data: JSON.stringify(s), encoding: 'json', baseRevision: now.revision, name: 'Altro dispositivo', meta: { ...now.meta, week: s.game.week.index, gameDate: s.clock.currentDate } } }); return true; })()`);
    await menuPage('account'); await click('[data-account-action="sync"]'); await until(`document.querySelector('[data-conflict-kind]')`, 'conflitto'); ok(/online è più avanti/.test(await text('.account-conflict')), 'Dice quale è più avanti.'); ok(/Devi scegliere una copia/.test(await text('[data-acct-state="bad"]')), 'Il conflitto viene prima di tutto.'); await shot('dopo-account-conflitto-1280');
    await menuPage('carica'); await until(`document.querySelector('[data-save-cloud="conflict"]')`, 'conflitto nella scheda'); ok(/Restano entrambe/.test(await text('[data-cloud-row]')), 'Le due copie restano.'); await shot('dopo-carica-conflitto-1280');
    const week = await inStore(`return store.getState().game.week.index;`); await click('[data-cloud-load]'); await until(`document.querySelector('.topbar')`, 'caricata da online'); eq(await inStore(`return [store.getState().game.week.index, store.listSlots().some(s => s.autoPreserve)];`), [week + 3, true], 'Caricare quella online conserva l’altra.'); await menuPage('account'); ok(!await count('[data-conflict-kind]'), 'Scelta fatta: nessun conflitto rimasto.');
    // ---- every width ----
    for (const w of [320, 360, 390, 430, 768, 1024, 1440]) {
      await viewport(w, w < 700 ? 844 : 900); await menuPage('carica'); await until(`document.querySelector('[data-cloud-row]')`, 'copie'); await fits('.menu-popup-body', `carica ${w}`); if (w === 390) await shot('dopo-carica-390');
      await menuPage('account'); await until(`document.querySelector('.ac-facts')`, 'account'); await fits('.menu-popup-body', `account ${w}`); if (w === 390) await shot('dopo-account-390');
      await play(); await openSave(); await fits('.sv-dialog', `salva ${w}`); if (w === 390) await shot('salva-dialogo-390'); eq(await evaluate(`[...document.querySelectorAll('.sv-dialog button, .sv-choice, .sv-field input')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).length`), 0, `${w}: bersagli`); await click('.sv-form [data-save-close]');
    }
    // ---- logout: nothing of the account stays on screen ----
    await viewport(1280, 900); await menuPage('account'); await click('[data-account-action="logout"]'); await pause(300); if (await count('[data-confirm="ok"]')) await click('[data-confirm="ok"]'); await until(`document.querySelector('[data-account-form="login"]')`, 'uscita'); await menuPage('carica'); eq(await count('[data-cloud-row]'), 0, 'Dopo l’uscita nessuna copia online.'); eq(await count('[data-slot-load]'), 0, 'Le carriere dell’account non si vedono.');
    eq(errors.filter(e => !/favicon|manifest|Failed to fetch/i.test(String(e))), [], 'Nessun errore.');
  }, { serverPort: 8844, language: 'it' });
  console.log(`Salva, Carica partita e Account nel browser: ${checks} controlli superati.`);
} finally { await local.close(); }
