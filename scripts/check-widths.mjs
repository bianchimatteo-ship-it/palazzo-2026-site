// The main pages at the eight widths of the ZIP54 matrix (320, 360, 390, 430, 768, 1024, 1280, 1440), in Chrome, on a local Worker with the QA account (nothing real): the career pages with every internal tab, and the windows
// of the menu (load game, account, settings, shop, guide, new career, profile with its sections, Multiplayer). For each one: nothing scrolls sideways or sticks out of the screen, no text is cut by its own box, the chosen
// tab is in sight in its strip, and on a phone every control is at least 40 px high (44 with its margin). `--shots=<dir>` saves one screenshot per page and width; `--widths=` and `--only=career|menu` narrow it.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
import { startLocalWorker } from './lib/local-worker.mjs';
if (!chromeAvailable) { console.log('Larghezze: Chrome non trovato, controllo saltato.'); process.exit(0); }
const arg = (name, value) => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1] ?? value;
const WIDTHS = arg('widths', '320,360,390,430,768,1024,1280,1440').split(',').map(Number), SHOTS = arg('shots', ''), ONLY = arg('only', ''), LANG = arg('lang', 'it'); if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const port = 8890 + Math.floor(Math.random() * 60), local = await startLocalWorker({ port });
Object.assign(local.env, { PASS_ENABLED: '1', PASS_TEST_PURCHASES: '1', MULTIPLAYER_ENABLED: '1', PASS_STARTS_AT: new Date(Date.now() - 20 * 864e5).toISOString(), QA_FIXTURE_ENABLED: '1', QA_ALL_REWARDS_ACCOUNTS: 'qa.all.rewards', PUBLIC_BASE_URL: 'https://politicando-test.example.workers.dev' });
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const AUDIT = `(() => {
  const root = [...document.querySelectorAll('.menu-popup, .hb-sheet, .career-wizard, .shop-sheet, politicando-multiplayer, .page-wrap')].find(el => el.getBoundingClientRect().height > 50) ?? document.body, bad = [], W = innerWidth, phone = W < 700;
  const name = el => (el.tagName.toLowerCase() + '.' + String(el.className?.baseVal ?? el.className ?? '').split(' ').slice(0, 2).join('.')) + ' «' + (el.getAttribute('aria-label') ?? el.textContent).trim().replace(/\\s+/g, ' ').slice(0, 36) + '»';
  const scrolls = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) return p; if (s.overflowX === 'hidden' || s.overflowX === 'clip') return p; } return null; };
  if (document.documentElement.scrollWidth > W + 1) bad.push('la pagina scorre di lato: ' + document.documentElement.scrollWidth + ' su ' + W);
  for (const el of root.querySelectorAll('*')) {
    if (el.closest('svg') && el.tagName !== 'svg' || el.closest('[aria-hidden="true"], .visually-hidden, .sr-only, [inert]')) continue;
    const box = el.getBoundingClientRect(); if (box.width < 2 || box.height < 2) continue; const style = getComputedStyle(el); if (style.visibility === 'hidden' || style.opacity === '0') continue;
    if ((box.right > W + 2 || box.left < -2) && !scrolls(el)) bad.push('esce dallo schermo: ' + name(el));
    if (!el.children.length && el.textContent.trim().length > 3 && /hidden|clip/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 2 && style.whiteSpace !== 'pre') bad.push('testo tagliato: ' + name(el));
    // a label wider than its own box runs over the one beside it
    if (el.matches('li, small, dt, dd, th, td, strong') && !el.children.length && style.overflow === 'visible' && style.display !== 'inline' && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2) bad.push('testo fuori dal riquadro: ' + name(el));
    // a word broken in the middle: its letters are on two lines
    if (style.hyphens !== 'auto' && el.matches('button, button *, [role="tab"], th, td, h1, h2, h3, h4, strong, b, dt, dd') && !el.children.length && el.firstChild?.nodeType === 3) { const text = el.firstChild.data; for (const word of text.matchAll(/[\\p{L}\\d,.%]{4,}/gu)) { const range = document.createRange(); range.setStart(el.firstChild, word.index); range.setEnd(el.firstChild, word.index + word[0].length); if (new Set([...range.getClientRects()].map(r => Math.round(r.top / 4))).size > 1) { bad.push('parola spezzata: ' + name(el) + ' «' + word[0] + '»'); break; } } }
    if (phone && el.matches('button, select, summary, input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color]):not([type=hidden]), a.primary-button, a.ghost-button') && style.display !== 'inline' && box.height < 40 && !el.disabled) bad.push('controllo basso ' + Math.round(box.height) + ' px: ' + name(el));
  }
  for (const tab of root.querySelectorAll('[role="tab"][aria-selected="true"]')) { const box = tab.getBoundingClientRect(); if (box.width && (box.left < -2 || box.right > W + 2)) bad.push('la scheda scelta non si vede: ' + name(tab)); }
  return [...new Set(bad)].slice(0, 14);
})()`;
const problems = []; let looked = 0;
try {
  await withBrowser(async ({ goto, evaluate, viewport, screenshot, pause, waitFor, errors }) => {
    const click = selector => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el || el.disabled) return false; el.click(); return true; })()`);
    const until = async (expression, tries = 80) => { for (let i = 0; i < tries; i++) { if (await evaluate(expression)) return true; await pause(100); } return false; };
    const look = async (what, width, picture = true) => { looked++; for (const item of await evaluate(AUDIT)) problems.push(`${what} @${width}: ${item}`); if (SHOTS && picture) await screenshot(`${SHOTS}/${what.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${width}.png`); };
    await viewport(1280, 900); await goto('');
    await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: '${LANG}' })), localStorage.setItem('politicando.onboarding.v1', JSON.stringify({ account: true, tour: 'done', localStart: true })), true`);
    if (ONLY !== 'career') {
      await evaluate(`(async () => { const a = await import('/src/data/repositories/account-sync.js?v=${stamp}'); await a.register('qa.all.rewards', 'PasswordDiProva1'); return true; })()`);
      for (const width of WIDTHS) {
        await viewport(width, width < 700 ? 780 : 900); await goto(''); await until(`!!document.querySelector('[data-menu="nuova"]')`); await pause(700); await look('menu', width);
        for (const view of ['carica', 'account', 'impostazioni', 'guida', 'negozio', 'nuova']) {
          if (!await click(`[data-menu="${view}"]`)) { if (width === WIDTHS[0]) problems.push(`menu: manca la voce «${view}»`); continue; }
          await until(`!!document.querySelector('.menu-popup, .shop-sheet, .career-wizard, .wizard-mode-gate')`, 40); await pause(600); await look(`menu ${view}`, width);
          if (view === 'negozio') for (const tab of await evaluate(`[...document.querySelectorAll('[data-shop-tab]')].map(t => t.dataset.shopTab)`)) { await click(`[data-shop-tab="${tab}"]`); await pause(250); await look(`negozio ${tab}`, width); }
          await goto(''); await until(`!!document.querySelector('[data-menu="nuova"]')`); await pause(400);
        }
        await click('[data-menu="profilo"]:not([data-hub-tab])'); if (await until(`!!document.querySelector('.hb-sheet')`)) { await pause(900); for (const tab of await evaluate(`[...document.querySelectorAll('[data-hub-tab]')].map(t => t.dataset.hubTab)`)) { await click(`[data-hub-tab="${tab}"]`); await pause(700); await look(`profilo ${tab}`, width); } }
        await goto(''); await until(`!!document.querySelector('[data-menu="nuova"]')`); await pause(400); await click('[data-menu="multiplayer"]');
        if (await until(`!!document.querySelector('politicando-multiplayer [data-mp-view], politicando-multiplayer main, politicando-multiplayer section')`)) { await pause(1200); await look('multiplayer', width); for (const page of await evaluate(`[...new Set([...document.querySelectorAll('politicando-multiplayer [data-mp-view]')].map(t => t.dataset.mpView))]`)) { if (await click(`politicando-multiplayer [data-mp-view="${page}"]`)) { await pause(700); await look(`multiplayer ${page}`, width); } } }
      }
    }
    if (ONLY !== 'menu') {
      await viewport(1280, 900); await goto(''); await createCareerInPage({ evaluate, version: stamp }, { weeks: 6, name: ['Anna', 'Bianchi'] });
      for (const width of WIDTHS) {
        await viewport(width, width < 700 ? 780 : 900); await openCareer({ evaluate, goto, waitFor }); await pause(500); await evaluate(`document.querySelector('[data-news-popup-close]')?.click(), true`);
        for (const page of ['panoramica', 'carriera', 'calendario', 'partito', 'partiti-lista', 'elezioni', 'risultati', 'sondaggi', 'parlamento', 'governo', 'quirinale', 'leggi', 'iniziative', 'referendum', 'territori', 'paese', 'societa', 'finanze', 'diplomazia', 'persone', 'notizie', 'archivio', 'politici', 'impostazioni']) {
          await evaluate(`(async () => { const { store } = await import('/src/core/store.js?v=${stamp}'); store.navigate('${page}'); return true; })()`); await pause(500); await look(`carriera ${page}`, width);
          const tabs = await evaluate(`[...document.querySelectorAll('.page-wrap [role="tablist"]')].slice(0, 1).flatMap(list => [...list.querySelectorAll('[role="tab"]')].map(tab => tab.textContent.trim().replace(/\\s+/g, ' ')))`);
          for (let at = 1; at < tabs.length; at++) { await evaluate(`(document.querySelector('.page-wrap [role="tablist"]')?.querySelectorAll('[role="tab"]')[${at}]?.click(), true)`); await pause(350); await look(`carriera ${page} ${tabs[at]}`, width, ['elezioni', 'notizie'].includes(page)); }
        }
      }
    }
    if (errors.length) problems.push(`errori in pagina: ${errors.slice(0, 3).join(' | ')}`);
  }, { serverPort: port, language: LANG });
} finally { await local.close?.(); }
const grouped = new Map(); for (const line of problems) { const [, what, width, text] = line.match(/^(.*) @(\d+): (.*)$/) ?? [null, line, '', '']; const key = `${what} — ${text}`; grouped.set(key, [...(grouped.get(key) ?? []), width]); }
for (const [key, widths] of grouped) console.log(`- ${key} [${widths.join(', ')}]`);
assert.equal(grouped.size, 0, `${grouped.size} problemi di layout`);
console.log(`Larghezze ${WIDTHS.join(', ')}: ${looked} pagine e schede guardate, nessuno scorrimento laterale, nessun testo tagliato, scheda scelta in vista, controlli toccabili.`);
