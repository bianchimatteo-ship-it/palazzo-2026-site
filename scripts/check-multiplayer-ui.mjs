// The multiplayer screens in a real browser, against the REAL server code (scripts/mp-dev-server.mjs: worker-multiplayer.js on an in-memory D1 stand-in): a full match against the AI played through the buttons,
// a match between two accounts (the second one through the API, the first one through the screen), the privacy of the plan, the deal, the result, and the layout at 320/390/820/1280 px (no sideways overflow, no JS error).
// Screenshots go to docs/qa/screenshots/multiplayer/. Usage: node scripts/check-multiplayer-ui.mjs [--no-shots]
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromeAvailable, withBrowser, pause, waitFor } from './lib/browser.mjs';
import { wizardDriver } from './lib/mp-wizard-driver.mjs';
import { COLLECT } from './lib/i18n-tour.mjs';
import { createIndependentDetector } from './lib/i18n-independent.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: controllo dell’interfaccia multiplayer saltato.'); process.exit(0); }
const shots = !process.argv.includes('--no-shots');
const out = new URL('../docs/qa/screenshots/multiplayer/', import.meta.url).pathname;
if (shots) await mkdir(out, { recursive: true });
const port = 8800 + Math.floor(Math.random() * 90);
const server = spawn(process.execPath, ['--no-warnings', 'scripts/mp-dev-server.mjs', String(port)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
let passed = 0; const failures = [];
const ok = (cond, label) => { if (cond) passed++; else failures.push(label); };
try {
  await waitFor(() => fetch(`http://127.0.0.1:${port}/api/mp/status`).then(r => r.ok));
  await withBrowser(async ({ evaluate, send, viewport, goto, screenshot, errors, base, version }) => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'giulia', token: 'giulia' })); } catch {}` });
    const shot = async name => { if (shots) await screenshot(`${out}${name}.png`); };
    const widths = [1280, 1024, 820, 768, 430, 390, 360, 320];
    const overflow = () => evaluate(`(() => { const e = document.querySelector('.mp-root'); if (!e) return -1; return Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth, e.scrollWidth - e.clientWidth); })()`);
    const click = sel => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
    const text = () => evaluate(`document.querySelector('politicando-multiplayer')?.innerText ?? ''`);
    const set = (sel, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    const call = (who, method, path, body) => evaluate(`fetch('/api/mp${path}', { method: ${JSON.stringify(method)}, headers: { 'content-type': 'application/json', authorization: 'Bearer ${who}', 'idempotency-key': Math.random().toString(36) }, body: ${body ? JSON.stringify(JSON.stringify(body)) : 'undefined'} }).then(r => r.json())`);
    const W = wizardDriver(evaluate);
    const page = view => click(`.mp-shell [data-mp-view="${view}"]`);
    const measure = async (name, focus) => { for (const w of widths) { await viewport(w, 900, w < 800); await pause(250); const o = await overflow(); ok(o <= 1, `${name}: scorrimento orizzontale a ${w} px (${o})`); if (focus) { await evaluate(`document.querySelector(${JSON.stringify(focus)})?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -150); true`); await pause(350); } await shot(`${name}-${w}`); } await viewport(1280, 900, false); await pause(200); };
    const NAMES = /Alleanza Verde Nord|Lista Civica Padana|Patto Civico|Nuova Alleanza Civica|Primavera Italiana|Orizzonte Democratico|Patto per il Territorio|Italia Concreta|Rete dei Comuni|Marco|Giulia|Bruno|Anna|\bAI\b/g;
    const detectorEn = createIndependentDetector();
    const englishOnly = async name => { await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('en')).then(() => true)`); await pause(800); const left = []; for (const t of new Set(await evaluate(COLLECT))) { const why = detectorEn.reasonOf(t.replace(NAMES, 'Name')); if (why) left.push(`«${t}» ${why}`); } ok(left.length === 0, `${name} in inglese: nessun italiano residuo (${left.join(' | ')})`); await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('it')).then(() => true)`); await pause(500); };
    await goto(); await pause(1500);
    ok(await click('.menu-multiplayer[data-menu="multiplayer"]'), 'l’ingresso Multiplayer è sulla schermata iniziale, accanto a «Nuova partita»');
    ok(await evaluate(`!document.querySelector('.menu-group [data-menu="multiplayer"]')`), 'Multiplayer non è più nell’elenco secondario «Le tue carriere»');
    await waitFor(() => evaluate(`Boolean(document.querySelector('.mp-hub'))`)).catch(async e => { console.error('HUB:', (await text()).slice(0, 400), JSON.stringify(errors).slice(0, 800)); throw e; });
    // ZIP52: the Multiplayer is a place of the game: the shell of the career (sidebar, topbar, page container, bar of the phone), never a pop-up or a second application on top of it
    ok(await evaluate(`(() => { const e = document.querySelector('politicando-multiplayer'); return !e.closest('.menu-popup, .report-modal, .menu-popup-body') && !!e.querySelector('.mp-shell .mpn') && !e.querySelector('.sidebar, .nav-item, .topbar') && !!e.querySelector('.page-wrap') && getComputedStyle(e.querySelector('.app-shell')).position !== 'fixed'; })()`), 'Multiplayer usa la cornice della carriera: barra laterale, testata e pagina, senza finestre sovrapposte');
    ok(await evaluate(`document.querySelectorAll('.sidebar').length === 0 && document.querySelectorAll('.mpn').length === 1`), 'una navigazione sola, quella del Multiplayer');
    await waitFor(() => evaluate(`Boolean(document.querySelector('.mp-hub [data-mp-lobby]'))`)).catch(() => null);
    ok(await evaluate(`document.querySelectorAll('.mp-hub .mp-game').length === 2 && !document.querySelector('.mp-hub [data-mc-new]') && !/carriera multiplayer/i.test(document.querySelector('.mp-hub').innerText)`), 'hub: due modalità e nessun’altra');
    ok(await evaluate(`(() => { const c = id => getComputedStyle(document.querySelector('.mp-game.is-' + id)).getPropertyValue('--mpg').trim().toLowerCase(); return c('partito') === '#3d78c9' && c('corsa') === '#c8423b'; })()`), 'hub: Partito contro partito in blu istituzionale, la Corsa in rosso');
    ok(await evaluate(`['home','games','friends','invites','tournaments','stats','settings'].every(v => document.querySelector('.mpn [data-mp-view="' + v + '"]'))`), 'navigazione: Gioca, Le mie partite, Amici, Inviti e codici, Tornei, Classifiche, Privacy');
    ok(await evaluate(`Boolean(document.querySelector('.mp-shell [data-menu="multiplayer"]'))`), 'dalla cornice si torna al menu principale');
    await measure('hub');

    // --- the guided path and a full match against the AI, through the buttons
    await click('[data-mp-lobby="partito"]'); await waitFor(() => evaluate(`Boolean(document.querySelector('.mpl-ways [data-mp-game="partito"]'))`)); await click('.mpl-ways [data-mp-game="partito"]'); await W.opened();
    ok((await W.steps()).join('|') === 'avversario|regole|politico|partito|riepilogo', `percorso guidato: cinque passaggi (${(await W.steps()).join('|')})`);
    ok(!/comune di partenza|scenario/i.test(await W.body()), 'percorso guidato: nessuna scelta di scenario o Comune (avversario)');
    await measure('nuova-sfida-passo1'); await W.pick('opponent', 'ai'); await W.next();
    ok(await W.step() === 'regole' && !/scenario|comune/i.test(await W.body()) && await evaluate(`!document.querySelector('.career-wizard [name="mp_scenario"], .career-wizard [data-wizard-region], .career-wizard [data-municipality-code]')`), 'percorso guidato: le regole non chiedono né scenario né Comune');
    await W.next(); ok(await W.step() === 'politico' && await evaluate(`!!document.querySelector('.career-wizard [data-avatar-dialog-open], .career-wizard .avatar-editor, .career-wizard [class*="avatar"]')`), 'il politico si crea con l’editor della carriera');
    await W.next(); ok(await W.step() === 'politico' && /Inserisci il nome/.test(await W.body()), 'senza nome non si prosegue e il motivo è scritto');
    await W.leader('Giulia', 'Ferri'); await W.next(); ok(await W.step() === 'partito', 'con nome e cognome si passa al partito');
    await W.newParty('Patto Civico', 'PC');
    ok(await evaluate(`document.querySelectorAll('.career-wizard [name=partyLogoSymbol] option, .career-wizard [data-logo-symbol]').length >= 10`), 'nuovo partito: il costruttore del logo della carriera');
    await measure('nuova-sfida-partito'); await W.next();
    ok(await W.step() === 'riepilogo' && /Patto Civico/.test(await W.body()) && /Giulia Ferri/.test(await W.body()) && /Vincere le elezioni/.test(await W.body()), 'riepilogo: politico, partito e traguardo');
    await measure('nuova-sfida');
    const saves = () => evaluate(`Object.keys(localStorage).filter(k => /career|carriera|save|slot/i.test(k)).map(k => k + ':' + (localStorage.getItem(k) ?? '').length).sort().join('|')`);
    const savesBefore = await saves();
    await click('[data-mp-create]'); await waitFor(() => text().then(t => /conferma le regole/.test(t)), 12000).catch(async e => { console.log('FERMO:', (await W.body()).slice(-600), '|', (await text()).slice(0, 600)); throw e; });
    ok(await saves() === savesBefore, 'creare una partita non crea né tocca nessuna carriera');
    ok(/Partito contro partito · Asincrona/i.test(await text()) && /Vincere le elezioni/.test(await text()) && /non conta/.test(await text()), 'allenamento con l’AI: partita di seconda versione, asincrona, obiettivo deciso dal server e fuori classifica');
    await measure('regole-ai');
    await click('[data-mp-start]'); await waitFor(() => evaluate(`Boolean(document.querySelector('.hqc [data-mp-confirm], .mps [data-mp-confirm]'))`));
    ok(/Tempo per la settimana/i.test(await text()) && await evaluate(`!!document.querySelector('.hqc-head') && !!document.querySelector('.hqc-resources') && !!document.querySelector('.hq-planner .hq-activity')`), 'turno: testata, risorse e attività della Home della carriera');
    await measure('turno-ai-v2');
    ok(await evaluate(`!!document.querySelector('.mps .emblem') && /Collegato|Offline|connession/i.test(document.querySelector('[data-mp-sync]')?.textContent ?? '')`), 'cornice della partita: marchio del partito e stato della connessione');
    for (let week = 1; week <= 12; week++) { if (await evaluate(`!!document.querySelector('.mp-race-result')`) || !await click('[data-mp-confirm]')) break; await pause(900); if (await evaluate(`Boolean(document.querySelector('[data-confirm="ok"]'))`)) await click('[data-confirm="ok"]'); await waitFor(() => evaluate(`!!document.querySelector('.mp-race-result') || !!document.querySelector('[data-mp-confirm]:not([disabled])')`), 12000).catch(() => {}); }
    await waitFor(() => evaluate(`!!document.querySelector('.mp-race-result')`), 20000).catch(() => {});
    ok(await evaluate(`!!document.querySelector('.mp-race-result') && document.querySelectorAll('.mp-final-side').length === 2 && !!document.querySelector('[data-mp-new]')`), 'allenamento: arriva al risultato, con i due partiti e il ritorno alla creazione');
    await measure('risultato-ai-v2');
    // the first-version matches (made before Multiplayer 2.0) keep working: one against the AI is created through the API with the old rules and played through the screen
    await page('home'); await pause(700);
    const legacyAi = await call('giulia', 'POST', '/matches', { mode: 'ai', visibility: 'private', config: { scenario: 'comunale', objective: 'vincere-elezioni', mode: 'race', weeks: 6, turnHours: 24, timeout: 'forfeit', aiLevel: 'medio' }, player: { party: { name: 'Patto Civico', abbr: 'PC', color: '#2e6b3a' }, leader: { firstName: 'Giulia', lastName: 'Ferri', gender: 'donna', avatar: null }, profile: 'organizzatore', priorities: ['economia', 'ambiente', 'lavoro'], staff: ['portavoce', 'tesoriere'], lean: 0 } });
    ok(legacyAi.ok !== false && legacyAi.id && !legacyAi.config?.game, 'una partita contro l’AI con le regole della prima versione si crea e resta tale');
    await page('friends'); await pause(700); await page('games'); await waitFor(() => evaluate(`Boolean(document.querySelector('[data-mp-open="${legacyAi.id}"]'))`), 15000);
    await click(`[data-mp-open="${legacyAi.id}"]`); await waitFor(() => text().then(t => /conferma le regole/.test(t)), 20000);
    await click('[data-mp-start]'); await waitFor(() => text().then(t => /Chiudi settimana/.test(t)), 20000);
    ok(/Evento della settimana/i.test(await text()) && /Attività della settimana/i.test(await text()), 'turno: evento e attività');
    await measure('turno');
    // the start strip is always there
    const strip = await text();
    ok(/Settimana 1 di 6/i.test(strip) && /Scadenza|Tempo/i.test(strip) && /seggi/.test(strip) && /Prossima data/i.test(strip), 'il turno mostra settimana, tempo, quote, seggi e prossima data');
    for (let week = 1; week <= 6; week++) {
      await evaluate(`(async () => { const sleep = ms => new Promise(r => setTimeout(r, ms)); let n = 0; for (const b of document.querySelectorAll('[data-mp-add]:not([disabled])')) { if (n >= 2) break; b.click(); n++; await sleep(120); } })()`);
      await pause(1300);
      if (week === 1) { await click('[data-mp-tab="classifica"]'); await pause(300); await measure('classifica');
        await click('[data-mp-tab="partito"]'); await pause(300); await measure('partito'); await click('[data-mp-tab="trattative"]'); await pause(300); await measure('trattative'); await click('[data-mp-tab="turno"]'); await pause(300); }
      if (week === 3) { await click('[data-mp-tab="sondaggi"]'); await pause(400);
        ok(await evaluate(`(() => { const l = document.querySelector('.mp-chart-svg polyline.mp-line'); return !!l && l.getBoundingClientRect().width > 50; })() && !!document.querySelector('.mp-chart-svg polyline.mp-line') && !!document.querySelector('[data-mp-scrub]')`), 'classifica: grafico del consenso con selettore della settimana');
        ok(await evaluate(`(() => { const r = document.querySelector('[data-mp-scrub]'); const before = document.querySelector('[data-mp-readout]').innerText; r.value = 0; r.dispatchEvent(new Event('input', { bubbles: true })); return document.querySelector('[data-mp-readout]').innerText !== before && /Partenza/.test(document.querySelector('[data-mp-readout]').innerText); })()`), 'classifica: il grafico è interattivo (il selettore cambia la lettura)');
        await click('[data-mp-chart="gap"]'); await pause(250); ok(await evaluate(`document.querySelector('[data-mp-chart-box]').dataset.mode === 'gap' && /Distacco|vantaggio|indietro|Parità/.test(document.querySelector('[data-mp-readout]').innerText)`), 'classifica: vista del distacco');
        await click('[data-mp-chart="share"]'); await measure('classifica-grafico', '.mp-chart'); await click('[data-mp-tab="classifica"]'); await pause(300); ok(/I due partiti/.test(await text()) && await evaluate(`document.querySelectorAll('.mp-compare').length > 0`) && /Seggi/.test(await text()), 'classifica: confronto tra i due partiti');
        await click('[data-mp-tab="turno"]'); await pause(300); }
      const clicked = await click('[data-mp-confirm]'); ok(clicked, `settimana ${week}: pulsante Chiudi settimana`);
      if (!clicked) break;
      await pause(2200);
    }
    ok(await waitFor(() => text().then(t => /Rivincita contro l’AI/.test(t)), 15000).then(() => true, () => false), 'la partita contro l’AI arriva al risultato');
    ok(await evaluate(`!!document.querySelector('.mp-chart-svg') && !!document.querySelector('.mp-compare') && !!document.querySelector('.mp-final .mp-final-side')`), 'risultato: grafico, confronto e statistiche');
    ok(/Momenti decisivi/i.test(await text()) && /risultato è registrato e non cambia più/.test(await text()), 'risultato: momenti decisivi e registrazione non modificabile');
    ok(await evaluate(`!!document.querySelector('.mp-final [data-mp-rematch]') && !!document.querySelector('.mp-final [data-mp-new]') && !!document.querySelector('.mp-final [data-mp-view="home"]')`), 'risultato: rivincita, nuova sfida e ritorno all’hub');
    await measure('risultato-partiti', '.mp-final-sides');
    ok(await evaluate(`[...document.querySelectorAll('.mp-final-side')].every(side => side.querySelector('.mp-figure svg, .mp-figure.is-empty') && side.querySelector('strong')?.innerText.trim())`), 'fine partita: figura del leader e nome per entrambi');
    await measure('risultato'); 
    await click('[data-mp-rematch]'); await W.opened().catch(() => {}); await W.until('riepilogo');
    ok(await W.step() === 'riepilogo' && /Patto Civico/.test(await W.body()) && /Giulia Ferri/.test(await W.body()), `rivincita: si apre il percorso già compilato con lo stesso partito e lo stesso politico (${await W.step()})`);
    await click('[data-mpw-cancel]'); await pause(500);
    // the new screens of the social layer: no sideways scrolling at any width, and a picture of each
    for (const view of ['invites', 'stats', 'tournaments', 'settings']) { await page('home'); await pause(400); await page(view); await pause(900); ok(await evaluate(`!!document.querySelector('.mp-root')`), `schermata ${view}`); await measure(`sociale-${view}`); }
    await page('games'); await pause(800); await click('[data-mp-games="concluse"]'); await pause(200); await click(`[data-mp-open="${legacyAi.id}"]`); await pause(1200);
    // the same screens in English: no Italian left, judged by the independent detector (not by the phrase book)
    {
      const detector = createIndependentDetector(); const left = new Map();
      const scan = async name => { for (const t of new Set(await evaluate(COLLECT))) { const why = detector.reasonOf(t.replace(NAMES, 'Name')); if (why) left.set(t, `${name}: ${why}`); } };
      await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('en')).then(() => true)`); await pause(900);
      await scan('risultato');
      await page('home'); await pause(800); await scan('hub');
      for (const view of ['games', 'friends', 'invites', 'stats', 'tournaments', 'settings']) { await page(view); await pause(900); await scan(view); }
      await page('home'); await pause(400); await click('[data-mp-lobby="partito"]'); await waitFor(() => evaluate(`Boolean(document.querySelector('.mpl-ways [data-mp-game="partito"]'))`)); await click('.mpl-ways [data-mp-game="partito"]'); await W.opened(); await scan('creazione-avversario'); await W.next(); await scan('creazione-regole'); await W.next(); await W.leader('Giulia', 'Ferri'); await scan('creazione-politico'); await W.next(); await W.newParty('Patto Civico', 'PC'); await scan('creazione-partito'); await W.next(); await scan('creazione-riepilogo'); await click('[data-mpw-cancel]'); await pause(400);
      ok(left.size === 0, `Multiplayer in inglese: nessun italiano residuo (${[...left].map(([t, w]) => `«${t}» ${w}`).join(' | ')})`);
      await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('it')).then(() => true)`); await pause(700);
    }

    // --- match between two accounts: giulia through the screen, marco through the API
    await page('home'); await pause(1000);
    // the matches created before Multiplayer 2.0 (no game/format in the rules) keep working: giulia opens one made with the first-version rules, through the API, and plays it through the screen
    const made = await call('giulia', 'POST', '/matches', { mode: 'human', visibility: 'private', config: { scenario: 'regionale', objective: 'vincere-elezioni', mode: 'race', weeks: 6, turnHours: 24, timeout: 'forfeit' }, player: { party: { name: 'Alleanza Verde Nord', abbr: 'AVN', color: '#2e6b3a' }, leader: { firstName: 'Giulia', lastName: 'Ferri', gender: 'donna', avatar: null }, profile: 'organizzatore', priorities: ['lavoro', 'sanita', 'ambiente'], staff: ['portavoce', 'tesoriere'], lean: 0 } });
    ok(made.ok && made.code && !made.config?.game, 'una partita con le regole della prima versione si crea e resta tale');
    await page('friends'); await pause(900); await page('games'); await waitFor(() => evaluate(`Boolean(document.querySelector('[data-mp-open="${made.id}"]'))`), 15000);
    await click(`[data-mp-open="${made.id}"]`); await pause(1200);
    const code = made.code;
    ok(/^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(code), 'codice d’invito nel formato atteso'); await waitFor(() => text().then(t => /CODICE D’INVITO/i.test(t)), 20000).catch(async e => { console.error('LOBBY:', JSON.stringify(made).slice(0, 300), (await text()).slice(0, 500), JSON.stringify(errors).slice(0, 400)); throw e; });
    await measure('lobby');
    for (const w of [320, 390]) { await viewport(w, 900, true); await pause(250); ok(await evaluate(`[...document.querySelectorAll('.mp-face .sx-badge')].every(b => { if (b.scrollWidth > b.clientWidth + 1) return false; const r = document.createRange(); r.selectNodeContents(b); const lines = [...r.getClientRects()].length; return lines <= b.textContent.trim().split(/\\s+/).length; })`), `sala d’attesa a ${w} px: lo stato dei posti resta dentro la sua etichetta e va a capo solo tra le parole`); }
    await englishOnly('lobby');
    const bad = await call('marco', 'POST', '/join', { code: 'AAAAA-AAAAA', player: {} }); ok(bad.error, 'un codice sbagliato è rifiutato');
    const joined = await call('marco', 'POST', '/join', { code, player: { party: { name: 'Lista Civica Padana', abbr: 'LCP', color: '#8a3b2e' }, leader: { firstName: 'Marco', lastName: 'Rossi', gender: 'uomo', avatar: null }, profile: 'comunicatore', priorities: ['economia', 'sicurezza', 'fisco'], staff: ['portavoce', 'tesoriere'], lean: 0.4 } });
    ok(joined.ok && joined.id, 'il secondo giocatore entra con il codice');
    const reused = await call('ugo', 'POST', '/join', { code, player: {} }); ok(reused.error, 'il codice si usa una volta sola');
    await waitFor(() => text().then(t => /conferma le regole/.test(t)), 20000);
    await click('[data-mp-start]'); await pause(1200);
    await call('marco', 'POST', `/matches/${joined.id}/confirm-start`, {});
    await waitFor(() => text().then(t => /Chiudi settimana/.test(t)), 20000);
    const view = await call('marco', 'GET', `/matches/${joined.id}`);
    const act = view.match.options.activities.find(a => a.cost.ap === 1 && !a.cost.funds && !a.cost.capital && !a.cost.treasury);
    await call('marco', 'POST', `/matches/${joined.id}/turn/confirm`, { week: 1, decisions: { activities: [{ id: act.id }] } });
    // the plan of marco must never reach giulia
    const giuliaView = await call('giulia', 'GET', `/matches/${joined.id}`);
    ok(!JSON.stringify(giuliaView).includes(act.id + '"') || !JSON.stringify(giuliaView.match.game?.rival ?? {}).includes(act.id), 'il piano dell’avversario non è visibile prima della risoluzione');
    ok(giuliaView.match.turn.opponentConfirmed === true && !('seed' in giuliaView.match && giuliaView.match.seed), 'si sa solo che l’avversario ha confermato; il seme resta segreto');
    // a deal, accepted through the screen
    const terr = view.match.game.territories;
    const dp = await call('marco', 'POST', `/matches/${joined.id}/negotiations`, { type: 'alleanza', terms: { weeks: 4, give: [terr[0].id], take: [terr[1].id], payment: 0 } }); ok(dp.ok !== false && !dp.error, 'proposta di alleanza');
    await waitFor(() => click('[data-mp-tab="trattative"]').then(() => text()).then(t => /Accetta/.test(t)), 20000);
    await measure('trattative-proposta'); await measure('trattative-accordi'); await englishOnly('trattative');
    await click('[data-mp-deal][data-act="accetta"]'); await pause(1800);
    ok(/In vigore/.test(await text()), 'l’accordo accettato è in vigore');
    await click('[data-mp-tab="turno"]'); await pause(300);
    await click('[data-mp-add]:not([disabled])'); await pause(1300);
    await click('[data-mp-confirm]'); await waitFor(() => text().then(t => /Settimana 2 di 6/.test(t)), 20000).catch(() => {});
    ok(/Settimana 2 di 6/.test(await text()), 'la settimana si chiude una volta sola e si passa alla seconda');
    await measure('settimana-2');
    ok(errors.length === 0, `nessun errore JavaScript (${errors.slice(0, 2).join(' | ')})`);
  }, { serverPort: port, language: 'it' });
} finally { server.kill('SIGKILL'); }
if (failures.length) { console.error('Multiplayer (interfaccia): FALLITO\n- ' + failures.join('\n- ')); process.exit(1); }
console.log(`Multiplayer (interfaccia) verificato: ${passed} controlli superati.`);
