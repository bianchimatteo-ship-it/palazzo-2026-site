// What one really SEES while a page opens, frame by frame, in Chrome: the first frame after the press, every change of the page until it is still, how much it jumps. For each page of the game, on a cold cache and a slow network and then again
// with everything already here. It fails when a page shows the page before it, an empty screen, a drawing that a picture then replaces, two headings one after the other, or when it is still moving after its time.
// node scripts/check-page-flash.mjs [--pages=a,b] [--mode=normale|monarchia] [--cold|--warm] [--film=folder] [--json=file]
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromeAvailable, createCareerInPage, openCareer, pause, waitFor, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: NON ESEGUITO.'); process.exit(0); }
const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1], FILM = arg('film'), MODE = arg('mode') ?? 'normale';
const ALL = ['panoramica', 'carriera', 'calendario', 'eventi', 'vita', 'partito', 'persone', 'finanze', 'partiti-lista', 'elezioni', 'risultati', 'sondaggi', 'parlamento', 'governo', 'quirinale', 'leggi', 'attuazione', 'iniziative', 'referendum', 'territori', 'paese', 'societa', 'diplomazia', 'notizie', 'politici', 'archivio', 'cruscotto', 'profilo', 'impostazioni', 'trattative', 'social', 'ricompense', 'multiplayer', 'rivoluzione', ...(MODE === 'monarchia' ? ['regime'] : [])];
const pages = arg('pages')?.split(',') ?? ALL, passes = process.argv.includes('--warm') ? ['calda'] : process.argv.includes('--cold') ? ['fredda'] : ['fredda', 'calda'], rows = [], failures = [];
const RECORDER = `(() => { const S = window.__flash = { on: false, frames: [], shifts: 0 };
  new PerformanceObserver(list => { if (S.on) for (const e of list.getEntries()) if (!e.hadRecentInput) S.shifts += e.value; }).observe({ type: 'layout-shift', buffered: false });
  const seen = el => { const r = el.getBoundingClientRect(); return r.width > 24 && r.height > 24 && r.bottom > 0 && r.top < innerHeight; };
  const look = () => { if (!S.on) return; const now = performance.now(), wrap = document.querySelector('.page-wrap'), root = wrap ?? document.querySelector('#app'), text = wrap?.innerText ?? '', head = (document.querySelector('.topbar-title strong')?.textContent ?? '') + '|' + (wrap?.querySelector('h1, h2')?.textContent ?? '').trim();
    const drawn = [...root.querySelectorAll('svg')].filter(s => s.querySelector('image[data-asset]') && seen(s)).filter(s => { const im = s.querySelector('image[data-asset]'), near = im.closest('[data-photo]'); return !near && im.previousElementSibling && !im.closest('.kc'); }).length;
    // what stands in the first screen: the blocks of the page with their place; a block that moves or changes size there is something one sees
    const box = {}; if (wrap) for (const el of wrap.querySelectorAll(':scope > *, :scope > * > *, :scope > * > * > *')) { const r = el.getBoundingClientRect(); if (r.width > 40 && r.height > 24 && r.bottom > 60 && r.top < innerHeight - 70) { const name = el.tagName + '.' + String(el.className?.baseVal ?? el.className).replace(/ ?(is-[a-z-]+|mu-[a-z-]+|amb-fresh)/g, '').slice(0, 60); box[name + '#' + Object.keys(box).filter(k => k.startsWith(name + '#')).length] = [Math.round(r.top / 4), Math.round(r.width / 4)]; } }
    const key = [head, root.getElementsByTagName('*').length, Math.round(root.scrollHeight / 8), Boolean(wrap?.querySelector('[data-lazy-loading]')), text.length].join('~');
    const last = S.frames.at(-1); if (!last || last.key !== key) S.frames.push({ key, t: Math.round(now - S.at), head, loading: Boolean(wrap?.querySelector('[data-lazy-loading], .catalog-spinner')), empty: text.trim().length < 8 && (root.textContent ?? '').trim().length < 8, chars: text.length, height: root.scrollHeight, box, drawn, hash: location.hash });
    requestAnimationFrame(look); };
  window.__flashStart = go => { S.frames = []; S.shifts = 0; S.on = true; S.at = performance.now(); go(); requestAnimationFrame(look); };
  window.__flashEnd = () => { S.on = false; return { frames: S.frames, shifts: Math.round(S.shifts * 1000) / 1000 }; }; })()`;
const TITLE = { panoramica: 'Home', carriera: 'Carriera' };
const draft = MODE === 'monarchia' ? { gameMode: 'sandbox', modeFamily: 'alternativa', scenario: 'monarchia-assoluta', regimeRole: 'sovrano' } : {};
await withBrowser(async browser => {
  const { evaluate, viewport, send, goto, errors } = browser;
  await viewport(390, 844, true); await createCareerInPage(browser, { weeks: 2, draft, level: 'deputato' });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: RECORDER.replace('(() => {', "document.addEventListener('DOMContentLoaded', () => {").replace(/\}\)\(\)$/, '});') }); await send('Network.enable');
  const slow = on => send('Network.emulateNetworkConditions', { offline: false, latency: on ? 140 : 0, downloadThroughput: on ? 450_000 : -1, uploadThroughput: on ? 200_000 : -1 });
  const close = () => evaluate(`(() => { for (const s of ['[data-outcome-dismiss]', '[data-news-popup-close]', '[data-report-close]', '[data-protest-later]']) document.querySelector(s)?.click(); return true; })()`);
  for (const pass of passes) for (const page of pages) {
    const from = page === 'panoramica' ? 'carriera' : 'panoramica';
    if (pass === 'fredda') { await send('Network.clearBrowserCache'); await send('Network.setCacheDisabled', { cacheDisabled: true }); await evaluate(`navigator.serviceWorker?.getRegistrations?.().then(l => Promise.all(l.map(r => r.unregister()))).then(() => caches.keys()).then(k => Promise.all(k.map(n => caches.delete(n)))).then(() => true)`); await openCareer(browser); await close(); await evaluate(`location.hash = '${from}', true`); await waitFor(() => evaluate(`!document.querySelector('[data-lazy-loading]')`)).catch(() => {}); await slow(true); }
    else { await evaluate(`location.hash = '${from}', true`); await pause(500); }
    let film = null; if (FILM && pass === 'fredda') { mkdirSync(FILM, { recursive: true }); film = []; send.onEvent = data => { if (data.method !== 'Page.screencastFrame') return false; film.push(data.params); send('Page.screencastFrameAck', { sessionId: data.params.sessionId }).catch(() => {}); return true; }; await send('Page.startScreencast', { format: 'jpeg', quality: 70, everyNthFrame: 1 }); }
    await evaluate(`(window.__flashStart(() => { const b = [...document.querySelectorAll('[data-nav="${page}"]')].find(x => x.getClientRects().length); if (b) b.click(); else location.hash = '${page}'; }), true)`); await pause(pass === 'fredda' ? 2600 : 900);
    const { frames, shifts } = await evaluate('window.__flashEnd()'); if (film) { await send('Page.stopScreencast'); send.onEvent = null; const keep = film.length > 8 ? Array.from({ length: 8 }, (_, k) => film[Math.round(k * (film.length - 1) / 7)]) : film; keep.forEach((f, k) => writeFileSync(`${FILM}/${MODE}-${page}-${k}.jpg`, Buffer.from(f.data, 'base64'))); }
    await slow(false); await send('Network.setCacheDisabled', { cacheDisabled: false });
    // (the frame of the press itself still holds the page one comes from: it is a fault only if it lasts)
    const next = frames.findIndex(f => !f.head.startsWith(TITLE[from])); if (next > 0 && frames[next].t < 70) frames.splice(0, next);
    const real = frames.filter(f => !f.loading), heads = [...new Set(real.map(f => f.head))], jumps = frames.slice(1).filter((f, k) => { const was = frames[k]; if (f.loading || was.loading) return false; const names = Object.keys(was.box), gone = names.filter(n => !f.box[n]).length, moved = names.filter(n => f.box[n] && (Math.abs(f.box[n][0] - was.box[n][0]) > 2 || Math.abs(f.box[n][1] - was.box[n][1]) > 2)).length; return gone + moved > 0; }).length;
    const row = { pass, page, first: frames[0]?.t ?? null, stages: frames.length, wait: frames.filter(f => f.loading).length ? real[0]?.t ?? 'mai' : 0, still: frames.at(-1)?.t, heads: heads.length, jumps, shifts, empty: frames.some(f => f.empty), drawn: Math.max(0, ...frames.map(f => f.drawn)) }; rows.push({ ...row, frames });
    const bad = []; if (row.empty) bad.push('schermata vuota'); if (row.wait === 'mai') bad.push('resta «Carico la pagina…»'); if (heads.length > 1) bad.push(`due titoli: ${heads.join(' → ')}`); if (row.drawn) bad.push('un disegno sotto una immagine'); if (shifts > .1) bad.push(`salto ${shifts}`); if (jumps) bad.push(`la prima schermata si muove ${jumps} volte`);
    console.log(`${bad.length ? 'FAIL' : 'ok  '} ${pass} ${page.padEnd(14)} primo ${row.first} ms, pronto ${row.wait} ms, fermo ${row.still} ms, fasi ${row.stages}, salto ${shifts}${bad.length ? ` · ${bad.join('; ')}` : ''}`); if (bad.length) failures.push(`${pass} ${page}: ${bad.join('; ')}`);
  }
  if (errors.length) failures.push(`errori: ${errors.slice(0, 3).join(' | ').slice(0, 400)}`);
}, { language: 'it' });
if (arg('json')) writeFileSync(arg('json'), JSON.stringify(rows));
console.log(failures.length ? `check-page-flash: ${failures.length} problemi su ${rows.length} aperture.` : `check-page-flash: ${rows.length} aperture osservate fotogramma per fotogramma, nessun problema.`); process.exit(failures.length ? 1 : 0);
