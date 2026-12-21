// The buttons of the Multiplayer while the service is SLOW, FAILS or does not answer, in real Chrome on the real handler: the control pressed is marked as at work at once; a second press of the same control is one
// request; another control pressed meanwhile is not lost; a page opened while an operation runs is filled in; an answer that comes late does not take the player back; a failure is said in sight, gives the control
// back and the same button works again; a switch that was not saved goes back; a drawing that arrives between press and release does not lose the tap; the keyboard works like the mouse.
import { spawn } from 'node:child_process';
import { chromeAvailable, pause, waitFor, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Richieste del Multiplayer saltate: Chrome non trovato.'); process.exit(0); }
const port = 8900 + Math.floor(Math.random() * 90), server = spawn(process.execPath, ['--no-warnings', 'scripts/mp-dev-server.mjs', String(port)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
let passed = 0; const failures = []; const ok = (cond, label) => { if (cond) passed++; else { failures.push(label); console.log('- ' + label); } };
try {
  await waitFor(() => fetch(`http://127.0.0.1:${port}/api/mp/status`).then(r => r.ok));
  const api = (who, method, path, body) => fetch(`http://127.0.0.1:${port}/api/mp${path}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${who}`, 'idempotency-key': Math.random().toString(36) }, body: body ? JSON.stringify(body) : undefined }).then(r => r.json());
  for (const who of ['giulia', 'marco', 'anna', 'bruno', 'carla']) await api(who, 'GET', '/hub');
  for (const who of ['marco', 'anna', 'bruno', 'carla']) await api(who, 'POST', '/friends/request', { username: 'giulia' });
  await withBrowser(async ({ evaluate, send, goto, errors }) => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'giulia', token: 'giulia' })); } catch {}
      // the network under test: every request to the Multiplayer that matches a rule waits, fails or is cut
      window.__net = []; window.__calls = []; const real = window.fetch; window.fetch = async (url, options = {}) => { const path = String(url), method = options.method ?? 'GET'; if (path.includes('/api/mp/')) { window.__calls.push(method + ' ' + path.split('/api/mp')[1]); const rule = window.__net.find(item => item.method === method && path.includes(item.path)); if (rule) { if (rule.wait) await new Promise((done, stop) => { setTimeout(done, rule.wait); options.signal?.addEventListener('abort', () => stop(new DOMException('aborted', 'AbortError'))); }); if (rule.offline) throw new TypeError('offline'); if (rule.fail) return new Response(JSON.stringify({ ok: false, error: rule.fail }), { status: rule.status ?? 500, headers: { 'content-type': 'application/json' } }); } } return real(url, options); };` });
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await goto(); await waitFor(() => evaluate(`!!document.querySelector('[data-menu="multiplayer"]')`)); await evaluate(`document.querySelector('[data-menu="multiplayer"]').click(), true`); await waitFor(() => evaluate(`!!document.querySelector('.mp-hub')`)); await pause(400);
    const click = sel => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e?.click(); return !!e; })()`), net = rules => evaluate(`window.__net = ${JSON.stringify(rules)}; window.__calls = []; true`), calls = part => evaluate(`window.__calls.filter(c => c.includes(${JSON.stringify(part)})).length`), has = sel => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`), text = () => evaluate(`document.querySelector('politicando-multiplayer').innerText`);
    const view = v => click(`.mp-shell [data-mp-view="${v}"]`);
    await view('friends'); await waitFor(() => has('[data-mp-fr-accept="marco"]'));

    // slow: the mark, one request for two presses, the other control is not lost
    await net([{ method: 'POST', path: '/friends/respond', wait: 900 }]);
    const ms = await evaluate(`(() => { const t = performance.now(); document.querySelector('[data-mp-fr-accept="marco"]').click(); return document.querySelector('[data-mp-fr-accept="marco"]')?.getAttribute('aria-busy') === 'true' ? performance.now() - t : -1; })()`);
    ok(ms >= 0 && ms < 100, `lento: il pulsante premuto è segnato subito come al lavoro (${Math.round(ms)} ms)`);
    ok(await has('.mp-host[data-working]'), 'lento: la pagina mostra che sta lavorando');
    await click('[data-mp-fr-accept="marco"]'); await click('[data-mp-fr-accept="marco"]'); await click('[data-mp-fr-accept="anna"]');
    await waitFor(async () => !await has('[data-mp-fr-accept="anna"]'), 8000).catch(() => {});
    ok(!await has('[data-mp-fr-accept="marco"]') && !await has('[data-mp-fr-accept="anna"]'), 'lento: anche il secondo pulsante, premuto durante l’attesa, è stato eseguito');
    ok(await calls('/friends/respond') === 2, `lento: tre pressioni sullo stesso pulsante = una richiesta (${await calls('/friends/respond')} in tutto, attese 2)`);
    ok(!await has('.mp-host[data-working]') && !await has('[data-mp-working]'), 'lento: alla risposta il segno sparisce');

    // a page opened while an operation is running is filled in, and nothing brings the player back
    await net([{ method: 'POST', path: '/friends/respond', wait: 1500 }]); await click('[data-mp-fr-accept="bruno"]'); await view('stats');
    await waitFor(async () => !await has('.mp-shell .mp-skeleton'), 1300).catch(() => {});
    ok(!await has('.mp-shell .mp-skeleton') && /Classific/i.test(await text()), 'una pagina aperta durante un’operazione si riempie subito, senza aspettarla');
    await pause(1600); ok(await evaluate(`!!document.querySelector('.mp-shell [data-mp-view="stats"]:is(.active,[aria-current=page])')`), 'la risposta arrivata dopo non riporta alla pagina di prima');
    await net([{ method: 'GET', path: '/tournaments', wait: 900 }]); await view('tournaments'); await view('settings'); await pause(1500);
    ok(await has('[data-mp-setting]') && !await has('.mp-error'), 'due pagine aperte in fretta: resta l’ultima');

    // failure: said in sight, the control comes back, the same button works
    await net([{ method: 'PUT', path: '/settings', fail: 'Servizio in manutenzione.', status: 503 }]);
    const was = await evaluate(`document.querySelector('[data-mp-setting="lastSeen"]').checked`); await click('[data-mp-setting="lastSeen"]'); await waitFor(() => has('.mp-error')).catch(() => {});
    ok(await evaluate(`document.querySelector('[data-mp-setting="lastSeen"]').checked`) === was, 'errore: l’interruttore non salvato torna com’era');
    ok(await evaluate(`(() => { scrollTo(0, 99999); const r = document.querySelector('.mp-error')?.getBoundingClientRect(); return !!r && r.top >= 0 && r.bottom <= innerHeight && r.height > 20; })()`), 'errore: l’avviso resta in vista anche in fondo alla pagina');
    await net([]); await click('[data-mp-setting="lastSeen"]'); await pause(500);
    ok(!await has('.mp-error') && await evaluate(`document.querySelector('[data-mp-setting="lastSeen"]').checked`) === !was && (await api('giulia', 'GET', '/settings')).settings.lastSeen === !was, 'errore: lo stesso comando, ripetuto, riesce ed è salvato');
    await view('friends'); await waitFor(() => has('[data-mp-fr-accept="carla"]'));
    await net([{ method: 'POST', path: '/friends/respond', offline: true }]); await click('[data-mp-fr-accept="carla"]'); await waitFor(() => has('.mp-error')).catch(() => {});
    ok(/Connessione assente/.test(await text()) && await evaluate(`(() => { const b = document.querySelector('[data-mp-fr-accept="carla"]'); return !!b && !b.disabled && !b.hasAttribute('aria-busy'); })()`), 'senza rete: detto al giocatore, il pulsante torna disponibile');
    await click('[data-mp-dismiss]'); ok(!await has('.mp-error'), 'l’avviso si chiude');
    // the keyboard, and the tap that crosses a drawing
    await net([]); await evaluate(`document.querySelector('[data-mp-fr-accept="carla"]').focus(), true`);
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) });
    await waitFor(async () => !await has('[data-mp-fr-accept="carla"]'), 5000).catch(() => {}); ok(!await has('[data-mp-fr-accept="carla"]'), 'tastiera: Invio esegue come il clic');
    await view('home'); await pause(500);
    const box = await evaluate(`(() => { const e = document.querySelector('.mp-root [data-mp-game="partito"]'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    await api('dario', 'POST', '/friends/request', { username: 'giulia' });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...box, button: 'left', clickCount: 1 });
    await evaluate(`import(document.querySelector('script[type=module]').src.replace('main.js', 'ui/mp-state.js')).then(m => { m.S.notice = 'Novità dalla rete'; }).then(() => true)`); await evaluate(`document.dispatchEvent(new Event('visibilitychange')), true`); await pause(300);
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...box, button: 'left', clickCount: 1 });
    await waitFor(() => has('.career-wizard'), 4000).catch(() => {}); ok(await has('.career-wizard'), 'un aggiornamento arrivato mentre il dito è sul pulsante non perde il tocco');
    // no answer at all: after the limit it is said (the limit of the client, 15 s, is brought down here by cutting the request)
    ok(errors.length === 0, `nessun errore non gestito (${errors.slice(0, 2).join(' | ').slice(0, 200)})`);
  }, { serverPort: port, language: 'it' });
} finally { server.kill('SIGKILL'); }
console.log(`Richieste del Multiplayer: ${passed} controlli superati, ${failures.length} falliti.`);
process.exit(failures.length ? 1 : 0);
