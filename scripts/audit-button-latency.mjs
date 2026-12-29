// AUDIT of every interactive control, by CATEGORY (what the control does: its data attribute, or its class), in real Chrome with real mouse events on a phone-sized screen, in the career and in the Multiplayer (real
// server handler, local). For each category, once per kind: is it reachable (not covered), does a press answer (pressed style, first frame), when does the page change, when has everything stopped, does anything happen
// at all (a control that changes nothing is reported as dead), any uncaught error. MEASUREMENT with a verdict: exit 1 for dead or covered controls and for uncaught errors; the times are printed (p50/p95) with the slowest.
//   node scripts/audit-button-latency.mjs [--area=career|mp] [--rate=1] [--pages=a,b] [--json=file]
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { chromeAvailable, createCareerInPage, openCareer, pause, waitFor, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Audit dei controlli saltato: Chrome non trovato.'); process.exit(0); }
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? fallback;
const AREA = arg('area', 'career'), RATE = Number(arg('rate', 1)), OUT = arg('json', '');
const CAREER = ['panoramica', 'profilo', 'carriera', 'partito', 'persone', 'calendario', 'elezioni', 'sondaggi', 'territori', 'paese', 'finanze', 'parlamento', 'governo', 'diplomazia', 'quirinale', 'leggi', 'iniziative', 'risultati', 'societa', 'cruscotto', 'attuazione', 'vita', 'regime', 'rivoluzione', 'referendum', 'eventi', 'ricompense', 'notizie', 'politici', 'partiti-lista', 'archivio', 'impostazioni'];
const PAGES = arg('pages', '')?.split(',').filter(Boolean);
// not pressed on purpose: files, links that leave the site, purchases, the weekly advance (measured by measure-weekly-buttons.mjs), sign-out
const SKIP = `(el => el.matches('input[type=file],a[target=_blank],[data-action="advance"],[data-action="fullscreen"]') || /buy|purchase|shop|restore|logout|delete-account/i.test([...el.attributes].map(a => a.name + '=' + a.value).join(' ')) || /Esci dall|Elimina l’account/.test(el.innerText ?? ''))`;
const PAGE_CODE = `(() => {
  const skip = ${SKIP};
  const top = () => { const open = [...document.querySelectorAll('[role=dialog],dialog[open],.modal-backdrop')].filter(e => e.getBoundingClientRect().width && getComputedStyle(e).visibility !== 'hidden'); return open.at(-1) ?? document; };
  const keyOf = el => { const names = [...el.attributes].map(a => a.name).filter(n => n.startsWith('data-') && !/^data-(tip|text|tone|state|label|icon|aud|mp-working|no-|kind|size|index|ui-|motion)/.test(n)).sort(); const main = names[0]; const value = ['data-action', 'data-menu-action', 'data-act', 'data-mp-new'].includes(main) ? '=' + el.getAttribute(main) : ''; return el.tagName.toLowerCase() + (el.type && el.tagName === 'INPUT' ? ':' + el.type : '') + ' ' + (main ? '[' + main + value + ']' : '.' + (String(el.className).split(' ')[0] || '-')); };
  const all = () => [...top().querySelectorAll('button,a[href],summary,select,input:not([type=hidden]),[role=button],[role=tab]')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && (el.checkVisibility?.({ visibilityProperty: true, contentVisibilityAuto: true }) ?? true) && !el.disabled && el.getAttribute('aria-disabled') !== 'true' && !el.closest('[inert],[hidden]') && getComputedStyle(el).visibility !== 'hidden' && !skip(el); });
  const idle = el => el.matches('[aria-current]:not([aria-current=false]),[aria-selected=true],.active,.is-active,.current,input[type=radio]:checked') || (el.matches('[aria-pressed=true]') && el.closest('[role=group],.sx-tabs,.segmented')) ;
  window.__aud = { keyOf, list: () => { const out = {}; for (const el of all()) { if (idle(el)) continue; const k = keyOf(el); (out[k] ??= []).push((el.innerText || el.getAttribute('aria-label') || el.name || '').trim().replace(/\\s+/g, ' ').slice(0, 40)); } return Object.entries(out).map(([k, t]) => [k, t.length, t[0]]); },
    async aim(key) { const el = all().find(e => !idle(e) && keyOf(e) === key); if (!el) return null; el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); await new Promise(r => requestAnimationFrame(() => setTimeout(r, 60)));
      const r = el.getBoundingClientRect(), spots = [[.5, .5], [.5, .2], [.12, .5], [.88, .5]].map(([a, b]) => [r.left + r.width * a, r.top + r.height * b]); let hit = null; for (const [x, y] of spots) { const e = document.elementFromPoint(x, y); if (e && (e === el || el.contains(e) || e.contains(el) && e.tagName === 'LABEL' || e.closest('label')?.control === el)) { hit = [x, y]; break; } }
      const over = hit ? '' : (e => e ? e.tagName + '.' + String(e.className?.baseVal ?? e.className).slice(0, 40) : 'fuori schermo')(document.elementFromPoint(...spots[0]));
      const face = el.matches('input,select') ? el.closest('label') ?? el : el; const look = () => { const c = getComputedStyle(face); return [c.transform, c.filter, c.opacity, c.backgroundColor, c.boxShadow, c.borderColor, c.backgroundImage].join('|'); };
      const M = { t0: 0, feedback: null, first: null, last: null, effect: '', pressed: false }; window.__m = M; const before = look(), value = el.value + '|' + el.checked, hash = location.hash, open = el.closest('details')?.open, y = scrollY; M.stop?.();
      const stamp = what => { if (!M.up) return; const t = performance.now(); M.first ??= t - M.t1; M.last = t - M.t1; M.effect ||= what; };
      const ob = new MutationObserver(records => { if (records.some(q => { const n = q.target.nodeType === 1 ? q.target : q.target.parentElement; return !n?.closest?.('[data-mp-countdown],.xmas-snow,.ticker,.toast-progress'); })) stamp('pagina'); }); ob.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'aria-expanded', 'aria-pressed', 'aria-selected', 'aria-busy', 'aria-current', 'inert', 'value', 'disabled', 'data-state'] });
      const down = e => { M.t0 = e.timeStamp; requestAnimationFrame(() => { M.pressed = look() !== before || M.pressed; const c = new MessageChannel(); c.port1.onmessage = () => { M.feedback = performance.now() - M.t0; }; c.port2.postMessage(0); }); };
      const up = e => { M.up = true; M.t1 = e.timeStamp; M.pressed = look() !== before || M.pressed; }; const sc = () => stamp('scorrimento'), ch = () => stamp('valore');
      addEventListener('pointerdown', down, { capture: true, once: true }); addEventListener('pointerup', up, { capture: true, once: true }); addEventListener('scroll', sc, { capture: true }); addEventListener('hashchange', sc); addEventListener('input', ch, true); addEventListener('change', ch, true);
      M.stop = () => { ob.disconnect(); removeEventListener('pointerdown', down, true); removeEventListener('pointerup', up, true); removeEventListener('scroll', sc, true); removeEventListener('hashchange', sc); removeEventListener('input', ch, true); removeEventListener('change', ch, true); if (!M.effect) { if (el.isConnected && el.matches('input,select') && document.activeElement === el) M.effect = 'campo'; else if (value !== el.value + '|' + el.checked) M.effect = 'valore'; else if (hash !== location.hash || Math.abs(y - scrollY) > 4) M.effect = 'spostamento'; } return { feedback: M.feedback, first: M.first, last: M.last, effect: M.effect, pressed: M.pressed }; };
      return { hit, over, text: (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\\s+/g, ' ').slice(0, 50) }; } };
})()`;
const rows = [], dead = [], covered = [], seen = new Map();
const q = (list, p) => { const s = [...list].sort((a, b) => a - b); return s.length ? Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))]) : null; };
const audit = async ({ evaluate, send, errors }, where, { back, repeat = 1, only = null }) => {
  await evaluate(PAGE_CODE);
  const list = await evaluate('__aud.list()');
  for (const [key, count, sample] of list) {
    if (only && !only.test(key)) continue;
    const done = seen.get(key) ?? 0; if (done >= repeat) { continue; }
    await back(); await evaluate('window.__aud ? true : false').then(has => has ? null : evaluate(PAGE_CODE));
    const target = await evaluate(`__aud.aim(${JSON.stringify(key)})`); if (!target) continue;
    seen.set(key, done + 1);
    if (!target.hit) { covered.push({ where, key, sample, over: target.over }); continue; }
    const [x, y] = target.hit, had = errors.length;
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await pause(70);
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    // finished = nothing has changed for 250 ms (the ones that change nothing are waited for 900 ms)
    const t = Date.now(); let last = -1, m = null; while (Date.now() - t < 4000) { await pause(250); m = await evaluate('window.__m ? { last: __m.last, first: __m.first } : null'); if (!m) break; if (m.last !== null && m.last === last) break; if (m.last === null && Date.now() - t > 900) break; last = m.last; }
    const result = await evaluate('window.__m?.stop?.() ?? null');
    const row = { where, key, count, text: target.text || sample, ...(result ?? { effect: 'pagina nuova' }), error: errors.slice(had).join(' · ').slice(0, 200) };
    rows.push(row); if (result && !result.effect) dead.push(row);
  }
};
const career = async () => withBrowser(async browser => {
  const { evaluate, send, goto, version } = browser;
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await createCareerInPage({ evaluate, version }, { weeks: 24 });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'off', weeklyReport: 'off' })); true`);
  const open = () => openCareer({ evaluate, goto, waitFor }); await open();
  // a control that started a scene (or left the career): a new career, the same as the first one
  const again = async () => { await send('Emulation.setCPUThrottlingRate', { rate: 1 }); await goto(); await evaluate(`localStorage.clear(); true`); await goto(); await createCareerInPage({ evaluate, version }, { weeks: 24 }); await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'off', weeklyReport: 'off' })); true`); await open(); await send('Emulation.setCPUThrottlingRate', { rate: RATE }); }; await send('Emulation.setCPUThrottlingRate', { rate: RATE });
  for (const page of PAGES.length ? PAGES : CAREER) {
    let tab = null;
    const back = async () => {
      if (!await evaluate(`!!document.querySelector('.page-wrap')`)) await again();
      for (let i = 0; i < 4; i++) { const shut = await evaluate(`(() => { const b = [...document.querySelectorAll('[role=dialog] button,dialog[open] button,.modal-backdrop button,.menu-popup button,.report-modal button')].filter(e => e.getBoundingClientRect().width).find(e => /^(Annulla|Chiudi|Non ora|Più tardi|Continua|Torna|×|✕|Ho capito)/.test((e.innerText || e.getAttribute('aria-label') || '').trim())); b?.click(); return !!b; })()`); if (!shut) break; await pause(250); }
      await evaluate(`document.querySelectorAll('.toast').forEach(t => { t.hidden = true; }), true`);   // a short notice goes away by itself: it is not what is being measured
      for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      if (await evaluate(`location.hash`) !== `#${page}`) { await evaluate(`location.hash = '#${page}'; true`); await pause(500 * Math.min(2, RATE)); } else await pause(100);
      if (tab) { const moved = await evaluate(`(() => { const t = [...document.querySelectorAll('.page-wrap .sx-tab')].find(b => b.innerText.trim() === ${JSON.stringify(tab)}); if (!t || t.matches('.active,[aria-selected=true]')) return false; t.click(); return true; })()`); if (moved) await pause(250 * Math.min(2, RATE)); }
      await evaluate(`document.querySelectorAll('.page-wrap details:not([open])').forEach(d => { d.open = true; }), true`);
    };
    await back(); await pause(500); if (await evaluate(`location.hash`) !== `#${page}`) continue;
    await audit(browser, page, { back });
    const tabs = await evaluate(`[...document.querySelectorAll('.page-wrap .sx-tab:not(.active)')].map(b => b.innerText.trim())`);
    for (const name of tabs) { tab = name; await back(); await audit(browser, `${page}/${name.replace(/\s+/g, ' ')}`, { back }); }
  }
});
const mp = async () => {
  const port = 8800 + Math.floor(Math.random() * 90), server = spawn(process.execPath, ['--no-warnings', 'scripts/mp-dev-server.mjs', String(port)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
  try {
    await waitFor(() => fetch(`http://127.0.0.1:${port}/api/mp/status`).then(r => r.ok));
    const api = (who, method, path, body) => fetch(`http://127.0.0.1:${port}/api/mp${path}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${who}`, 'idempotency-key': Math.random().toString(36) }, body: body ? JSON.stringify(body) : undefined }).then(r => r.json());
    for (const who of ['giulia', 'marco', 'anna', 'bruno', 'carla', 'dario']) await api(who, 'GET', '/hub');
    for (const who of ['marco', 'anna']) { await api(who, 'POST', '/friends/request', { username: 'giulia' }); await api('giulia', 'POST', '/friends/respond', { username: who, accept: true }); }
    await api('bruno', 'POST', '/friends/request', { username: 'giulia' }); await api('carla', 'POST', '/friends/request', { username: 'giulia' }); await api('giulia', 'POST', '/friends/request', { username: 'dario' });
    await withBrowser(async browser => {
      const { evaluate, send, goto, version } = browser;
      await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'giulia', token: 'giulia' })); } catch {}` });
      await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      const player = await evaluate(`import('/src/core/duel-engine.js?v=${version}').then(() => null).catch(() => null)`); void player;
      const open = async () => { await goto(); await waitFor(() => evaluate(`!!document.querySelector('[data-menu="multiplayer"]')`)); await evaluate(`document.querySelector('[data-menu="multiplayer"]').click(), true`); await waitFor(() => evaluate(`!!document.querySelector('.mp-hub')`)); await pause(600); };
      await open(); await send('Emulation.setCPUThrottlingRate', { rate: RATE });
      const { wizardDriver } = await import('./lib/mp-wizard-driver.mjs'); const W = wizardDriver(evaluate);
      const settle = async () => { for (let i = 0; i < 3; i++) { const shut = await evaluate(`(() => { const b = [...document.querySelectorAll('[role=dialog] button,.modal-backdrop button')].filter(e => e.getBoundingClientRect().width && !e.closest('.career-wizard')).find(e => /^(Annulla|Chiudi)/.test((e.innerText || e.getAttribute('aria-label') || '').trim())); b?.click(); return !!b; })()`); if (!shut) break; await pause(250); } };
      const onView = view => async () => { await settle(); if (!await evaluate(`!!document.querySelector('.mp-shell')`)) await open(); if (await evaluate(`!!document.querySelector('.mp-shell.wizard-open')`)) { await evaluate(`document.querySelector('.career-wizard [data-mpw-cancel]')?.click(), true`); await pause(300); await settle(); } if (!await evaluate(`!!document.querySelector('.mp-shell [data-mp-view="${view}"][aria-current=page],.mp-shell [data-mp-view="${view}"].active')`)) { await evaluate(`document.querySelector('.mp-shell [data-mp-view="${view}"]')?.click(), true`); await pause(450); } };
      for (const view of ['home', 'friends', 'invites', 'tournaments', 'stats', 'settings']) { if (PAGES.length && !PAGES.includes(view)) continue; await onView(view)(); await audit(browser, `mp:${view}`, { back: onView(view) }); }
      // the wizard, one step after the other: what is pressed on a step stays on it, or is brought back
      const steps = ['avversario', 'regole', 'politico', 'partito', 'riepilogo'];
      if (!PAGES.length || PAGES.includes('wizard')) {
        const start = async () => { await onView('home')(); await evaluate(`document.querySelector('[data-mp-lobby="partito"]')?.click(), true`); await pause(900); await evaluate(`document.querySelector('.mpl-ways [data-mp-game="partito"]')?.click(), true`); await W.opened(); await W.pick('opponent', 'ai').catch(() => {}); };
        for (let at = 0; at < steps.length; at++) {
          const reach = async () => { if (await evaluate(`!!document.querySelector('.mp-shell.wizard-open')`) && await evaluate('window.__audStep') === at && await evaluate(`[...document.querySelectorAll('.career-wizard .wizard-chips li')].findIndex(l => l.classList.contains('current'))`) === at) { await settle(); return; } await start(); for (let i = 0; i < at; i++) { if (i === 2) await W.leader('Giulia', 'Ferri'); if (i === 3) await W.newParty('Patto Civico', 'PC'); await W.next(); } await evaluate(`window.__audStep = ${at}; true`); };
          await reach(); await audit(browser, `mp:wizard-${steps[at]}`, { back: reach });
        }
        // the match against the computer, created through the wizard
        await start(); await W.next(); await W.next(); await W.leader('Giulia', 'Ferri'); await W.next(); await W.newParty('Patto Civico', 'PC'); await W.next(); await evaluate(`document.querySelector('.career-wizard [data-mp-create]')?.click(), true`); await pause(1800 * Math.min(2, RATE));
      }
      if (!PAGES.length || PAGES.includes('match')) {
        const id = await evaluate(`fetch('/api/mp/matches', { headers: { authorization: 'Bearer giulia' } }).then(r => r.json()).then(r => r.matches.find(m => ['running', 'ready'].includes(m.status))?.id ?? null)`);
        if (id) {
          const at = tab => async () => { await settle(); if (!await evaluate(`!!document.querySelector('.mp-shell [data-mp-tab]')`)) { await onView('home')(); await evaluate(`document.querySelector('[data-mp-open="${id}"]')?.click(), true`); await pause(700); } await evaluate(`(() => { const b = document.querySelector('.mp-shell [data-mp-tab="${tab}"]'); if (b && !b.matches('.active,[aria-current=page]')) b.click(); return true; })()`); await pause(250); };
          await at('turno')(); await evaluate(`document.querySelector('[data-mp-start]')?.click(), true`); await pause(900);
          const tabs = await evaluate(`[...new Set([...document.querySelectorAll('.mp-shell [data-mp-tab]')].map(b => b.dataset.mpTab))]`);
          for (const tab of tabs) { await at(tab)(); await audit(browser, `mp:partita-${tab}`, { back: at(tab) }); }
        } else console.log('Partita di prova non creata: schede della partita non verificate.');
      }
    }, { serverPort: port, language: 'it' });
  } finally { server.kill('SIGKILL'); }
};
await (AREA === 'mp' ? mp() : career());
const good = rows.filter(row => row.feedback !== null), n = key => good.map(row => row[key]).filter(v => v !== null && v !== undefined);
console.log(`Controlli (${AREA}, 390 px, CPU ${RATE}×): ${rows.length} categorie premute, ${rows.reduce((sum, row) => sum + row.count, 0)} controlli · pressione → primo riscontro p50 ${q(n('feedback'), .5)} / p95 ${q(n('feedback'), .95)} ms · rilascio → pagina aggiornata p50 ${q(n('first'), .5)} / p95 ${q(n('first'), .95)} ms · rilascio → operazione finita p50 ${q(n('last'), .5)} / p95 ${q(n('last'), .95)} ms`);
const noStyle = rows.filter(row => row.effect && !row.pressed && !/^(input|select)/.test(row.key));
console.log(`Senza stato premuto visibile: ${noStyle.length}${noStyle.length ? ` · ${noStyle.map(row => row.key).slice(0, 30).join(', ')}` : ''}`);
console.log('Più lenti (pagina aggiornata):\n' + [...good].sort((a, b) => (b.first ?? 0) - (a.first ?? 0)).slice(0, 12).map(row => `  ${Math.round(row.first ?? 0)} ms (fine ${Math.round(row.last ?? 0)}) ${row.where} ${row.key} «${row.text}»`).join('\n'));
for (const row of dead) console.log(`SENZA EFFETTO ${row.where} ${row.key} «${row.text}»`);
for (const row of covered) console.log(`COPERTO ${row.where} ${row.key} «${row.sample}» sotto ${row.over}`);
const wrong = rows.filter(row => row.error); for (const row of wrong) console.log(`ERRORE ${row.where} ${row.key}: ${row.error}`);
if (OUT) writeFileSync(OUT, JSON.stringify({ area: AREA, rate: RATE, rows, dead, covered }, null, 1));
process.exit(dead.length + covered.length + wrong.length ? 1 : 0);
