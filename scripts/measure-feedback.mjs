// How soon a button answers, measured in Chrome while the server is SLOW (every answer of /api arrives 800 ms late): time from the press to the first visible change (a frame painted after a change of the page), p50 and p95 on several presses,
// and how many times the same thing is asked to the server at once. Local work and network are kept apart: nothing here waits for the answer.
//   node scripts/measure-feedback.mjs [--part=mp|account] [--reps=4] [--check]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromeAvailable, pause, waitFor, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: NON ESEGUITO.'); process.exit(0); }
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1] ?? fallback, PART = arg('part', 'mp'), REPS = Number(arg('reps', 4)), CHECK = process.argv.includes('--check');
const SLOW = `window.__late = 0; window.__asked = []; const real = window.fetch; window.fetch = async (u, o = {}) => { const path = String(u?.url ?? u).replace(/^https?:..[^/]+/, '').split('?')[0]; if (!path.startsWith('/api')) return real(u, o); window.__asked.push([performance.now(), (o.method ?? 'GET') + ' ' + path]); const r = await real(u, o); if (window.__late) await new Promise(s => setTimeout(s, window.__late)); return r; };`;
// the press and the first frame after a change of the page (nodes, attributes, text): a clock or an animation that was already running does not count (the watcher starts with the press and only looks at real changes)
const PRESS = sel => `(async () => { const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find(e => e.offsetParent && !e.disabled); if (!el) return null; el.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 120)); return await new Promise(done => { const t0 = performance.now(); let end = false; const finish = () => { if (end) return; end = true; watch.disconnect(); requestAnimationFrame(() => setTimeout(() => done(Math.round((performance.now() - t0) * 10) / 10), 0)); }; const watch = new MutationObserver(finish); watch.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true }); el.click(); setTimeout(() => { if (!end) { end = true; watch.disconnect(); done(-1); } }, 3000); }); })()`;
const rows = {}, pct = (list, p) => { const s = [...list].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(s.length * p) - 1)]; };
const twice = asked => { const seen = {}; let n = 0; for (const [at, what] of asked) { if (seen[what] !== undefined && at - seen[what] < 300) n++; seen[what] = at; } return n; };
async function flow(page, steps) {
  for (let r = 0; r < REPS; r++) for (const [name, sel, before] of steps) {
    if (before) await before(); await page.evaluate('window.__late = 800, window.__asked = [], true');
    const ms = await page.evaluate(PRESS(sel)); await pause(1100); const asked = await page.evaluate('window.__asked'); await page.evaluate('window.__late = 0, true'); await pause(150);
    const row = rows[name] ??= { ms: [], again: 0, none: 0 }; if (ms === null) row.none++; else row.ms.push(ms); row.again += twice(asked);
  }
}
if (PART === 'mp') {
  const port = 8600 + Math.floor(Math.random() * 60); process.argv[2] = String(port); await import('./mp-dev-server.mjs'); await waitFor(() => fetch(`http://127.0.0.1:${port}/api/mp/status`).then(r => r.ok));
  const api = (who, method, path, body) => fetch(`http://127.0.0.1:${port}/api/mp${path}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${who}`, 'idempotency-key': Math.random().toString(36).slice(2).padEnd(12, 'x') }, body: body ? JSON.stringify(body) : undefined }).then(r => r.json());
  for (const who of ['giulia', 'marco']) await api(who, 'GET', '/hub'); await api('marco', 'POST', '/friends/request', { username: 'giulia' }); await api('giulia', 'POST', '/friends/respond', { username: 'marco', accept: true });
  await withBrowser(async page => { const { evaluate, send, viewport, goto } = page;
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'giulia', token: 'giulia' })); } catch {}; ${SLOW}` });
    await viewport(1280, 900, false); await goto(); await waitFor(() => evaluate(`!!document.querySelector('[data-menu="multiplayer"]')`)); await pause(500); await evaluate(`document.querySelector('[data-menu="multiplayer"]').click(), true`); await waitFor(() => evaluate(`!!document.querySelector('.mp-hub')`)); await pause(900);
    const write = () => evaluate(`(() => { const a = document.querySelector('.mpc-form textarea'); a.value = 'Messaggio di prova ' + Math.floor(performance.now()); a.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    const go = view => ['.sidebar [data-mp-view="' + view + '"]'];
    await flow(page, [['Le mie partite', ...go('games')], ['Classifiche', ...go('stats')], ['Tornei', ...go('tournaments')], ['Amici', ...go('friends')], ['Apri chat', '.mp-friend [data-mp-chat="marco"]'], ['Invia messaggio', '.mpc-form [type="submit"]', write], ['Apri reazioni', '[data-mpc-tray]'], ['Invia reazione', '.mpc-react:not(.is-locked)'], ['Gioca', ...go('home')], ['Scegli modalità', '.mp-hub .mp-game .mp-game-go'], ['Torna a Gioca', ...go('home')]]);
  }, { serverPort: port, language: 'it' });
} else {
  const { startLocalWorker } = await import('./lib/local-worker.mjs'), local = await startLocalWorker({ port: 8890 }), stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
  Object.assign(local.env, { PASS_ENABLED: '1', PASS_TEST_PURCHASES: '1', WEEKLY_CHEST_ENABLED: '1', PASS_STARTS_AT: new Date(Date.now() - 20 * 864e5).toISOString() });
  await withBrowser(async page => { const { evaluate, send, viewport, goto } = page; await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] }); await send('Page.addScriptToEvaluateOnNewDocument', { source: SLOW }); await viewport(1280, 900); await goto('');
    await evaluate(`(async () => { const a = await import('/src/data/repositories/account-sync.js?v=${stamp}'); await a.register('misure.prova', 'PasswordDiProva1'); return true; })()`);
    const uid = local.sqlite.prepare("SELECT id FROM users WHERE username = 'misure.prova'").get().id; let n = 0;
    const chest = async () => { local.sqlite.prepare("INSERT INTO reward_chests (id, user_id, kind, source, source_id, created_at) VALUES (?, ?, 'argento', 'qa', ?, ?)").run(`cs-${(++n).toString(16).padStart(40, '0')}`, uid, `m${n}`, new Date(Date.now() + n * 1000).toISOString()); };
    await goto(''); await waitFor(() => evaluate(`!!document.querySelector('[data-menu="profilo"]:not([data-hub-tab])')`)); await pause(1200);
    const tab = name => `[data-hub-tab="${name}"]`, shut = () => evaluate(`(document.querySelector('[data-kx-skip]')?.click(), document.querySelector('.kx-foot [data-kx-close], [data-kx-close]')?.click(), document.querySelector('.hb-overlay:not([hidden]) [data-hub-close]')?.click(), true)`);
    await flow(page, [['Profilo (menu)', '[data-menu="profilo"]:not([data-hub-tab])', async () => { await shut(); await chest(); await pause(700); }], ['Pass', tab('pass')], ['Deposito premi', tab('premi')], ['Guarda la cassa', '[data-hub-chest]', () => pause(600)], ['Apri la cassa', '[data-kx-open]', () => pause(500)], ['Salta animazione', '[data-kx-skip]'], ['Chiudi la cassa', '.kx-foot [data-kx-close]'], ['Traguardi', tab('traguardi')]]);
  }, { serverPort: 8890, language: 'it' }); local.close?.();
}
const all = Object.values(rows).flatMap(r => r.ms.filter(ms => ms >= 0)); console.table(Object.fromEntries(Object.entries(rows).map(([name, r]) => [name, { prove: r.ms.length, 'p50 ms': pct(r.ms, .5), 'p95 ms': pct(r.ms, .95), 'senza risposta': r.ms.filter(ms => ms < 0).length, 'non trovato': r.none, 'richieste doppie': r.again }])));
console.log(`Tutte: p50 ${pct(all, .5)} ms · p95 ${pct(all, .95)} ms · ${all.length} tocchi, server in ritardo di 800 ms.`);
if (CHECK) { assert.ok(all.length >= 20, 'troppi pulsanti non trovati'); for (const [name, r] of Object.entries(rows)) { assert.ok(r.ms.every(ms => ms >= 0), `${name}: il tocco non ha risposta`); assert.ok(pct(r.ms, .5) <= 100, `${name}: risposta entro 100 ms (${pct(r.ms, .5)})`); assert.equal(r.again, 0, `${name}: la stessa richiesta parte due volte`); } console.log('Reattività con rete lenta: PASS'); }
process.exit(0);
