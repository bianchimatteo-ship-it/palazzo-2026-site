// Multiplayer · amici e sfide dirette nel browser, contro il VERO codice del Worker (scripts/mp-dev-server.mjs): hub con tre ingressi, ricerca e richiesta, posta in arrivo (richiesta e sfida),
// accettazione dal bottone, «Sfida» che crea una lobby privata indirizzata, creazione guidata in 3 passi, nessun overflow a 320/390/820/1280, nessun errore JavaScript.
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromeAvailable, withBrowser, pause, waitFor } from './lib/browser.mjs';
import { wizardDriver } from './lib/mp-wizard-driver.mjs';
import { CLIPPED_TEXT } from './lib/clipped-text.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: controllo amici saltato.'); process.exit(0); }
const out = new URL('../docs/qa/screenshots/multiplayer/', import.meta.url).pathname; await mkdir(out, { recursive: true });
const port = 8800 + Math.floor(Math.random() * 90);
const server = spawn(process.execPath, ['--no-warnings', 'scripts/mp-dev-server.mjs', String(port)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
let passed = 0; const failures = [];
const ok = (cond, label) => { if (cond) passed++; else failures.push(label); };
try {
  await waitFor(() => fetch(`http://127.0.0.1:${port}/api/mp/status`).then(r => r.ok));
  await withBrowser(async ({ evaluate, send, viewport, goto, screenshot, errors }) => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'giulia', token: 'giulia' })); } catch {}` });
    const click = sel => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
    const text = () => evaluate(`document.querySelector('politicando-multiplayer')?.innerText ?? ''`);
    const set = (sel, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    const call = (who, method, path, body) => evaluate(`fetch('/api/mp${path}', { method: ${JSON.stringify(method)}, headers: { 'content-type': 'application/json', authorization: 'Bearer ${who}', 'idempotency-key': Math.random().toString(36) }, body: ${body ? JSON.stringify(JSON.stringify(body)) : 'undefined'} }).then(async r => ({ status: r.status, data: await r.json().catch(() => ({})) }))`);
    const overflow = () => evaluate(`Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)`);
    const CLIPPED_TEXT_EXPR = `(${CLIPPED_TEXT})`;   // the real-clipping detector, the same of the responsive audit
    const widths = [1280, 820, 390, 320];
    const W = wizardDriver(evaluate);
    const page = view => click(`.mp-shell [data-mp-view="${view}"]`);
    const measure = async name => { for (const w of widths) { await viewport(w, 900, w < 800); await pause(250); const o = await overflow(); ok(o <= 1, `${name}: scorrimento orizzontale a ${w} px (${o})`); const cut = await evaluate(CLIPPED_TEXT_EXPR); ok(cut.clipped.length === 0, `${name}: testo tagliato a ${w} px (${JSON.stringify(cut.clipped.slice(0, 2))})`); if (w === 1280 || w === 390) await screenshot(`${out}${name}-${w}.png`); } await viewport(1280, 900, false); await pause(200); };
    const player = { party: { name: 'Alleanza Marco', abbr: 'AMA', color: '#2e6b3a' }, leader: { firstName: 'Marco', lastName: 'Neri', gender: 'uomo', avatar: { skin: 2 } }, profile: 'organizzatore', priorities: ['sanita', 'lavoro', 'scuola'], staff: ['portavoce', 'tesoriere'], lean: 0 };
    await goto(); await pause(1500);
    ok(await click('.menu-multiplayer[data-menu="multiplayer"]'), 'apertura del Multiplayer'); await pause(1500);
    // marco exists as an account (the dev server registers a token on its first request) and writes to giulia
    ok((await call('marco', 'GET', '/friends')).status === 200, 'marco ha un account');
    ok((await call('marco', 'POST', '/friends/request', { username: 'giulia' })).status === 201, 'marco chiede l’amicizia a giulia');
    await page('home'); await pause(200); await goto(); await pause(1500); await click('.menu-multiplayer[data-menu="multiplayer"]'); await pause(1500);
    ok(await evaluate(`document.querySelectorAll('.mp-game.is-partito, .mp-game.is-corsa').length === 2 && document.querySelectorAll('.mp-game').length === 2 && !!document.querySelector('.mpn [data-mp-view="friends"]')`), 'hub: due sole modalità in primo piano, le sezioni sono nella navigazione');
    ok(await evaluate(`/1/.test(document.querySelector('.mp-way[data-mp-view="friends"] .mp-count')?.innerText ?? '')`), 'hub: la richiesta ricevuta è segnalata dove si legge');
    await measure('amici-hub-posta');
    await page('friends'); await waitFor(() => evaluate(`!!document.querySelector('[data-mp-fr-accept="marco"]')`)); await click('[data-mp-fr-accept="marco"]'); await pause(1200);
    ok(!/vuole aggiungerti/.test(await text()), 'accettata: esce dalla posta');
    await page('friends'); await pause(900);
    ok(/1 amico/.test(await text()) && /marco/.test(await text()), 'marco è nella lista amici');
    ok(/Offline/.test(await evaluate(`document.querySelector('[data-mp-presence="marco"]')?.innerText ?? ''`)), 'senza battito recente marco risulta offline (presenza reale, non inventata)');
    ok((await call('marco', 'POST', '/presence', {})).status === 200, 'marco invia il battito di presenza');
    await page('home'); await pause(300); await page('friends'); await pause(900);
    ok(/Online/.test(await evaluate(`document.querySelector('[data-mp-presence="marco"]')?.innerText ?? ''`)), 'dopo il battito marco compare online agli amici');
    ok((await call('marco', 'PUT', '/settings', { presence: 'nobody', lastSeen: false, activity: true, ranking: true })).status === 200, 'marco nasconde la presenza');
    await page('home'); await pause(300); await page('friends'); await pause(900);
    ok(/Offline/.test(await evaluate(`document.querySelector('[data-mp-presence="marco"]')?.innerText ?? ''`)), 'con la presenza nascosta marco risulta offline anche se è connesso');
    await call('marco', 'PUT', '/settings', { presence: 'friends', lastSeen: true, activity: true, ranking: true });
    // the mailbox updates by itself (light polling), with the page left alone on the friends screen
    await page('home'); await pause(900);
    ok((await call('paolo', 'GET', '/friends')).status === 200, 'paolo ha un account');
    ok((await call('paolo', 'POST', '/friends/request', { username: 'giulia' })).status === 201, 'paolo chiede l’amicizia a giulia mentre giulia guarda l’hub');
    const arrived = await waitFor(() => evaluate(`!!document.querySelector('.mp-way.has-news[data-mp-view="friends"]')`), 40000).then(() => true, () => false);
    ok(arrived && await evaluate(`/1/.test(document.querySelector('.mpn [data-mp-view="friends"]').innerText)`), 'la posta e il contatore dell’hub si aggiornano da soli entro 40 secondi, senza toccare nulla');
    await page('friends'); await waitFor(() => evaluate(`!!document.querySelector('[data-mp-fr-decline="paolo"]')`)); await click('[data-mp-fr-decline="paolo"]'); await pause(800); await page('friends'); await pause(900);
    // search + request to a second user
    ok((await call('lucia', 'GET', '/friends')).status === 200, 'lucia ha un account');
    await set('[data-mp-fsearch-form] input', 'luc'); await click('[data-mp-fsearch-form] button'); await pause(900);
    ok(await evaluate(`!!document.querySelector('[data-mp-fr-send="lucia"]')`), 'ricerca per nome utente: trova lucia');
    await click('[data-mp-fr-send="lucia"]'); await pause(900);
    await evaluate(`(document.querySelectorAll('politicando-multiplayer details').forEach(e => { if (/Richieste inviate/.test(e.querySelector('summary')?.textContent ?? '')) e.querySelector('summary').click(); }), true)`); await pause(300);   // the requests sent are in a panel that opens
    ok(/Richiesta inviata/.test(await text()) && /lucia[\s\S]*non ha ancora risposto/.test(await text()), 'richiesta inviata e visibile come in attesa');
    await measure('amici-lista');
    // profile
    await click('[data-mp-profile="marco"]'); await pause(700);
    ok(/Partite tra giocatori/.test(await text()), 'profilo dell’amico: statistiche di gioco');
    // challenge: wizard of 3 steps ending in a private lobby addressed to marco
    await click('[data-mp-challenge="marco"]'); await pause(900);
    await W.opened(); ok((await W.steps()).join('|') === 'regole|politico|partito|riepilogo', `sfida diretta: l’avversario è già scelto, il percorso parte dalle regole (${(await W.steps()).join('|')})`);
    await measure('amici-creazione'); await W.next(); await W.leader('Giulia', 'Ferri'); await W.next(); await W.newParty('Patto Giulia', 'PG'); await W.next();
    ok(await W.step() === 'riepilogo' && /marco/.test(await W.body()), 'il riepilogo indica l’amico sfidato');
    await click('[data-mp-create]'); await pause(1800);
    const marcoInbox = await call('marco', 'GET', '/friends');
    ok(marcoInbox.data.challenges.incoming.length === 1 && marcoInbox.data.challenges.incoming[0].from === 'giulia', 'marco riceve la sfida (server)');
    ok(/In attesa|attesa/i.test(await text()), 'giulia è nella lobby in attesa dell’amico');
    // marco accepts through the API: both confirm and the match starts
    const accepted = await call('marco', 'POST', `/challenges/${marcoInbox.data.challenges.incoming[0].id}/respond`, { accept: true, player });
    ok(accepted.status === 200 && accepted.data.state === 'accepted', 'marco accetta: lobby diretta (server)');
    await page('home'); await pause(1200);
    ok(/Regole in attesa di conferma|da confermare/i.test(await text()), 'giulia vede la partita da confermare');
    // decline path from the screen: marco challenges giulia, giulia declines with the button
    const ch = await call('marco', 'POST', '/challenges', { username: 'giulia', config: { scenario: 'comunale', objective: 'vincere-elezioni', mode: 'deadline', weeks: 6, turnHours: 24, timeout: 'forfeit' }, player });
    ok(ch.status === 201, 'marco sfida giulia (server)');
    await goto(); await pause(1500); await click('.menu-multiplayer[data-menu="multiplayer"]'); await pause(1500);
    ok(await evaluate(`!!document.querySelector('.mp-way.has-news[data-mp-view="invites"]')`), 'la sfida ricevuta è segnalata nella pagina Gioca'); await page('invites'); await pause(900); ok(/ti sfida/.test(await text()), 'e si legge in Inviti e codici');
    await measure('amici-posta-sfida');
    await click(`[data-mp-ch-decline="${ch.data.challengeId}"]`); await pause(1200);
    ok(!/ti sfida/.test(await text()), 'rifiutata: esce dalla posta');
    // a tap on a notification: the route kept by the app leads to the right page of the Multiplayer (here the friends), once, and an unknown route does nothing
    await page('home'); await pause(300);
    await evaluate(`sessionStorage.setItem('politicando.push.route.v1', 'multiplayer:friends'); true`);
    await goto(); await pause(1500); await click('.menu-multiplayer[data-menu="multiplayer"]'); await pause(2000);
    ok(await evaluate(`Boolean(document.querySelector('.mp-friends, [data-mp-fsearch-form]'))`), 'dalla notifica: si apre la pagina degli amici');
    ok(await evaluate(`sessionStorage.getItem('politicando.push.route.v1') === null`), 'dalla notifica: la rotta è consumata una volta sola');
    await page('home'); await pause(300);
    await evaluate(`sessionStorage.setItem('politicando.push.route.v1', 'multiplayer:match:0000000000000000'); true`);
    await goto(); await pause(1500); await click('.menu-multiplayer[data-menu="multiplayer"]'); await pause(2200);
    ok(/non è più disponibile/.test(await text()), 'dalla notifica: una partita che non esiste dà un messaggio chiaro e non resta bloccata');
    ok(errors.length === 0, `nessun errore JavaScript (${errors.slice(0, 2).join(' | ')})`);
  }, { serverPort: port, language: 'it' });
} finally { server.kill('SIGKILL'); }
if (failures.length) { console.error('Multiplayer amici (interfaccia): FALLITO\n- ' + failures.join('\n- ')); process.exit(1); }
console.log(`Multiplayer amici (interfaccia) verificato: ${passed} controlli superati.`);
