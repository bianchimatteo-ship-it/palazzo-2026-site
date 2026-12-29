// Screenshots of the account pages for the ZIP54 review, on a local Worker with the QA account (nothing real): the profile, the Pass, the deposit, the sheets with their previews, the shop.
//   node scripts/shots-zip54.mjs [--tag=prima|dopo] [--out=directory] [--only=hub|negozio|account]
import { mkdirSync, readFileSync } from 'node:fs';
import { withBrowser } from './lib/browser.mjs';
import { startLocalWorker } from './lib/local-worker.mjs';
const arg = (name, value) => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1] ?? value;
const TAG = arg('tag', 'dopo'), ONLY = arg('only', ''), OUT = arg('out', new URL('../docs/qa/screenshots/zip54/', import.meta.url).pathname); mkdirSync(OUT, { recursive: true });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms)), port = 8871 + (TAG === 'prima' ? 1 : 0) + (ONLY === 'negozio' ? 2 : ONLY === 'account' ? 4 : 0), local = await startLocalWorker({ port });
Object.assign(local.env, { PASS_ENABLED: '1', PASS_TEST_PURCHASES: '1', PASS_STARTS_AT: new Date(Date.now() - 20 * 864e5).toISOString(), QA_FIXTURE_ENABLED: '1', QA_ALL_REWARDS_ACCOUNTS: 'qa.all.rewards', PUBLIC_BASE_URL: 'https://politicando-test.example.workers.dev' });
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
try {
  await withBrowser(async ({ goto, evaluate, viewport, screenshot, errors }) => {
    const shot = name => screenshot(`${OUT}${name}-${TAG}.png`), until = async (expression, label, tries = 120) => { for (let i = 0; i < tries; i++) { if (await evaluate(expression)) return true; await pause(100); } console.log('manca', label); return false; };
    const click = selector => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el || el.disabled) return false; el.click(); return true; })()`);
    const show = (selector, block = 'start') => evaluate(`(document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({ block: '${block}', behavior: 'instant' }), true)`);
    await viewport(1280, 900); await goto('');
    await evaluate(`(async () => { const a = await import('/src/data/repositories/account-sync.js?v=${stamp}'); await a.register('qa.all.rewards', 'PasswordDiProva1'); return true; })()`);
    const uid = local.sqlite.prepare("SELECT id FROM users WHERE username = 'qa.all.rewards'").get().id;
    local.sqlite.prepare("INSERT INTO pass_xp_events (user_id, season_id, event_id, source, xp, day, career_id, at) VALUES (?, 's1-istituzioni', 'foto', 'settimanale', 1240, '2026-12-20', NULL, ?)").run(uid, new Date().toISOString());
    const hub = async tab => { await goto(''); await until(`!!document.querySelector('[data-menu="profilo"]:not([data-hub-tab])')`, 'menu'); await pause(700); for (let i = 0; i < 12 && !(await evaluate(`!!document.querySelector('.hb-overlay:not([hidden]) .hb-sheet')`)); i++) { await click('[data-menu="profilo"]:not([data-hub-tab])'); await pause(600); } await until(`document.querySelector('.hb-id')`, 'profilo'); await click(`[data-hub-tab="${tab}"]`); await pause(900); };
    for (const [w, h] of [[1280, 900], [390, 844]]) {
      await viewport(w, h);
      if (!['negozio', 'account'].includes(ONLY)) {
        await hub('profilo'); if (await click('[data-hub-qa="grant"]')) { await pause(1500); } await show('.hb-id'); await shot(`profilo-${w}`); await show('.hb-wear'); await shot(`profilo-stile-${w}`);
        await click('[data-hub-tab="pass"]'); await pause(900); await show('.hb-pass'); await shot(`pass-${w}`); await click('[data-hub-cell="premium|30"]'); await pause(300); await show('.hb-prize'); await shot(`pass-premio-${w}`); await click('[data-hub-tab="premi"]'); await pause(900); await shot(`deposito-${w}`);
        if (TAG !== 'prima') {
          await click('[data-hub-tab="profilo"]'); await pause(400);
          for (const [slot, id] of [['cornice', 'frame-aula'], ['sfondo', 'card-tricolore'], ['ambiente', 'room-sala-consiglio'], ['distintivo', 'badge-servizio-pubblico'], ['vittoria', 'win-notte-elettorale']]) { await click(`[data-hub-slot="${slot}"]`); await pause(120); await click(`[data-hub-item="${slot}|${id}"]`); await pause(120); await click('.hb-chosen button'); await until(`document.querySelector('.hb-item-sheet')`, slot); await pause(slot === 'vittoria' ? 1300 : 500); await shot(`scheda-${slot}-${w}`); await click('.hb-item-sheet [data-is-close]'); await pause(150); }
          await click('[data-hub-tab="pass"]'); await pause(500); await click('[data-hub-cell="premium|30"]'); await pause(200); await click('.hb-prize [data-hub-sheet], .hb-prize [data-hub-play]'); await until(`document.querySelector('.hb-item-sheet')`, 'look'); await pause(500); await shot(`scheda-look-${w}`); await click('.hb-item-sheet [data-is-close]');
        }
      }
      if (!ONLY || ONLY === 'account') {
        await goto(''); await until(`!!document.querySelector('[data-menu="account"]')`, 'voce account'); await pause(900); await click('[data-menu="account"]'); await until(`!!document.querySelector('[data-acct="sync"], .account-forms')`, 'account'); await pause(900); await show('.menu-panel h2, .menu-popup h2'); await shot(`account-${w}`);
        await show('[data-acct="email"]'); await shot(`account-recupero-${w}`);
        await click('[data-menu-close]'); await pause(300); await click('[data-menu="carica"]'); await pause(900); await shot(`carica-${w}`);
        await hub('pass'); await click('[data-hub-tab="pass"]'); await pause(700); await click('[data-hub-pass-claim="all"]'); await pause(1500); await click('[data-hub-tab="premi"]'); await pause(1200); await shot(`deposito-premi-${w}`);
      }
      if (!['hub', 'account'].includes(ONLY)) {
        await goto(''); await pause(900); for (let i = 0; i < 12 && !(await evaluate(`!!document.querySelector('.shop-sheet')`)); i++) { await click('[data-menu="negozio"]'); await pause(500); } await pause(500); await shot(`negozio-${w}`);
        await click('[data-shop-tab="personalizzazione"]'); await pause(300); await shot(`negozio-avatar-${w}`); await click('[data-shop-detail="wardrobe_presidential"]'); await pause(400); await shot(`negozio-guardaroba-${w}`); await click('[data-shop-tab="modalita"]'); await pause(300); await shot(`negozio-modalita-${w}`);
        if (TAG !== 'prima') { await click('[data-shop-tab="personalizzazione"]'); await pause(200); await click('[data-shop-detail="wardrobe_presidential"]'); await pause(300); await click('.shop-trying [data-shop-sheet]'); await until(`document.querySelector('.hb-item-sheet')`, 'scheda negozio'); await pause(500); await shot(`negozio-scheda-${w}`); await click('.hb-item-sheet [data-is-close]'); await click('[data-shop-detail=""]'); await pause(200); await click('[data-shop-detail="bundle"]'); await pause(300); await evaluate(`(document.querySelectorAll('.shop-contents').forEach(d => { d.open = true; }), true)`); await show('.shop-contents'); await shot(`negozio-pacchetto-${w}`); }
      }
    }
    console.log(TAG, ONLY || 'tutto', 'errori:', errors.slice(0, 3));
  }, { serverPort: port, language: 'it' });
} finally { await local.close?.(); }
process.exit(0);
