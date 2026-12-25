// The shop and every page of the prizes on a phone (320, 360, 390, 430 px), with an account that owns something and prizes from every source: nothing outside the page, no text cut by its box, no button under 44 px or under another one, no blue or brown surface.
//   node scripts/check-rewards-mobile.mjs [--widths=320,390] [--shots=<folder>]      (one long picture for each page)
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { withBrowser } from './lib/browser.mjs';
import { startLocalWorker } from './lib/local-worker.mjs';
const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3), OUT = arg('shots'), WIDTHS = (arg('widths') ?? '320,360,390,430').split(',').map(Number); if (OUT) mkdirSync(OUT, { recursive: true });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms)), port = 8700 + WIDTHS[0] % 97, local = await startLocalWorker({ port }), found = []; let checks = 0;
Object.assign(local.env, { WHEEL_ENABLED: '1', PASS_ENABLED: '1', WEEKLY_CHEST_ENABLED: '1', PASS_STARTS_AT: new Date(Date.now() - 12 * 86_400_000).toISOString() }); const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const LOOK = root => `(() => {
  const body = document.querySelector('${root}'), box = body.getBoundingClientRect(), out = [], name = el => (el.className?.baseVal ?? el.className ?? el.tagName).toString().split(' ').slice(0, 2).join('.') + ' «' + (el.textContent ?? '').trim().slice(0, 28) + '»', strip = el => { for (let p = el.parentElement; p && p !== body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (['auto', 'scroll'].includes(o)) return true; } return false; };
  if (document.documentElement.scrollWidth > innerWidth) out.push('la pagina scorre di lato'); if (body.scrollWidth > body.clientWidth + 1) out.push('il contenuto scorre di lato');
  for (const el of body.querySelectorAll('*')) { if (el.closest('svg') || !el.getClientRects().length || el.closest('[aria-hidden="true"], .visually-hidden')) continue; const r = el.getBoundingClientRect(), s = getComputedStyle(el); if (s.visibility === 'hidden') continue;
    if ((r.right > box.right + 1 || r.left < box.left - 1) && !strip(el)) out.push('fuori: ' + name(el));
    if (el.children.length === 0 && (el.textContent ?? '').trim() && s.overflow === 'hidden' && el.scrollWidth > el.clientWidth + 2) out.push('testo tagliato: ' + name(el));
    { const p = el.closest('li, section, article, .sc-tile, .sc-panel, .shop-card')?.parentElement?.closest('section, article, li, .sc-tile, .sc-panel, .shop-card'); if (p && body.contains(p) && !strip(el)) { const q = p.getBoundingClientRect(); if (r.right > q.right + 1 || r.left < q.left - 1) out.push('esce dal riquadro: ' + name(el)); } }
    if (el.matches('.pi-title')) { const p = el.closest('button, li, figure')?.getBoundingClientRect(); if (p && (r.left < p.left - 1 || r.right > p.right + 1)) out.push('targhetta tagliata: ' + name(el)); }
    if (el.matches('button, summary, input, select') && !el.closest('.hb-cell, .hb-track-wrap') && (r.height < 43.5 || r.width < 40)) out.push('piccolo ' + Math.round(r.width) + '×' + Math.round(r.height) + ': ' + name(el));
    if (el.children.length === 0 && (el.textContent ?? '').trim() && parseFloat(s.fontSize) < 11) out.push('testo di ' + s.fontSize + ': ' + name(el));
    if (r.width > 60 && r.height > 30 && !el.closest('.pi-scene, .pi-room, .pi-card, .pi-effect, .hb-id-card, .hb-id-room')) for (const c of [s.backgroundColor, ...(s.backgroundImage.match(/rgba?\\([^)]*\\)/g) ?? [])]) { const [R, G, B, A = 1] = (c.match(/[\\d.]+/g) ?? []).map(Number); if (A < .2 || R === undefined) continue; if (B > R + 8 && B > G + 3) out.push('superficie blu ' + c + ': ' + name(el)); if (R > B + 34 && G > B && R > G + 14 && R < 130) out.push('superficie marrone ' + c + ': ' + name(el)); } }
  const kids = [...body.querySelectorAll('button')].filter(b => b.getClientRects().length && !strip(b)); for (let i = 0; i < kids.length; i++) for (let k = i + 1; k < kids.length; k++) { if (kids[i].contains(kids[k])) continue; const a = kids[i].getBoundingClientRect(), b = kids[k].getBoundingClientRect(); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) out.push('sovrapposti: ' + name(kids[i]) + ' e ' + name(kids[k])); }
  return [...new Set(out)].slice(0, 12);
})()`;
try {
  await withBrowser(async ({ goto, evaluate, viewport, screenshot, errors, send }) => {
    const until = async (x, label) => { for (let i = 0; i < 150; i++) { if (await evaluate(x)) return; await pause(100); } throw new Error(`Attesa scaduta: ${label}`); }, click = s => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(s)}); e?.click(); return !!e; })()`);
    const look = async (label, root, w) => { await pause(130); const seen = await evaluate(LOOK(root)); checks++; for (const item of seen) found.push(`${w}px ${label}: ${item}`); if (!OUT) return; const tall = await evaluate(`Math.min(6000, document.querySelector('${root}').scrollHeight + 190)`); await viewport(w, tall); await pause(200); await screenshot(`${OUT}/${label}-${w}.png`); await viewport(w, 780); };
    await viewport(WIDTHS[0], 780); await goto(''); await evaluate(`(async () => { const a = await import('/src/data/repositories/account-sync.js?v=${stamp}'); await a.register('telefono.prova', 'PasswordDiProva1'); return true; })()`);
    const uid = local.sqlite.prepare("SELECT id FROM users WHERE username = 'telefono.prova'").get().id, R = await import('../worker-rewards.js'), C = await import('../worker-chests.js'), at = new Date().toISOString(), db = local.env.ACCOUNTS;
    for (const [source, option] of [['giornaliera', { type: 'funds', amount: 500 }], ['pass', { type: 'capital', amount: 4 }], ['ruota', { type: 'prep', amount: 4 }], ['classifica', { type: 'funds', amount: 1000 }], ['traguardo', { type: 'treasury', amount: 1000 }]]) await R.issueVoucher(db, uid, { source, sourceId: `prova-${source}`, payload: { options: [option] } }, { at });
    for (const item of ['frame-aula', 'trophy-prima-legislatura']) await R.grantStatement(db, uid, item, 'pass', 's1', at).run(); void C; await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    for (const w of WIDTHS) {
      await viewport(w, 780); await goto(''); await until(`!!document.querySelector('.menu-rewards')`, 'il menu'); for (let i = 0; i < 25; i++) { await click('.menu-rewards'); await pause(300); if (await evaluate(`!!document.querySelector('.hb-overlay:not([hidden]) .wh-stage')`)) break; } await until(`document.querySelector('.wh-frame')?.naturalWidth > 0`, 'la ruota');
      await look('ruota-gratis', '.hb-body', w); await click('[data-hub-wheel="premium"]'); await look('ruota-premium', '.hb-body', w);
      for (const tab of ['premi', 'pass', 'profilo', 'traguardi']) { await click(`[data-hub-tab="${tab}"]`); await until(`document.querySelector('.hb-body')?.dataset.tab === '${tab}' && !document.querySelector('.hb-body .hb-skel')`, tab); await look(tab, '.hb-body', w); }
      await click('[data-hub-tab="premi"]'); await until(`!!document.querySelector('.hb-states')`, 'gli stati'); for (const state of ['riscattare', 'sbloccare', 'riscattati', 'scaduti']) { await click(`[data-hub-state="${state}"].hb-state`); await until(`!document.querySelector('.hb-body .hb-skel')`, state); await look(`premi-${state}`, '.hb-body', w); }
      await click('[data-hub-close]'); await pause(200); for (let i = 0; i < 25; i++) { await click('.menu-shop'); await pause(300); if (await evaluate(`!!document.querySelector('.shop-overlay:not([hidden]) .shop-body')`)) break; } await pause(700);
      for (const tab of await evaluate(`[...document.querySelectorAll('.shop-tab')].map(el => el.dataset.shopTab)`)) { await click(`.shop-tab[data-shop-tab="${tab}"]`); await pause(250); await look(`negozio-${tab}`, '.shop-body', w); }
    }
    assert.deepEqual(errors, [], 'Nessun errore nella pagina.');
  }, { serverPort: port, language: 'it' });
} finally { await local.close?.(); }
console.log(found.join('\n')); assert.equal(found.length, 0, `${found.length} difetti sul telefono.`); console.log(`check-rewards-mobile: ${checks} pagine a ${WIDTHS.join(', ')} px, nessun difetto.`); process.exit(0);
