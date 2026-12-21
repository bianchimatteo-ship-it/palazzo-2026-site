// The multiplayer screens in a real browser, against the REAL server code (scripts/mp-dev-server.mjs: worker-multiplayer.js on an in-memory D1 stand-in): a full match against the AI played through the buttons,
// a match between two accounts (the second one through the API, the first one through the screen), the privacy of the plan, the deal, the result, and the layout at 320/390/820/1280 px (no sideways overflow, no JS error).
// Screenshots go to docs/qa/screenshots/multiplayer/. Usage: node scripts/check-multiplayer-ui.mjs [--no-shots]
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromeAvailable, withBrowser, pause, waitFor } from './lib/browser.mjs';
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
    const overflow = () => evaluate(`(() => { const e = document.querySelector('.mp-root'); if (!e) return -1; const box = e.closest('.menu-popup-body, .menu-popup, .modal-body') ?? document.documentElement; return Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth, e.scrollWidth - e.clientWidth); })()`);
    const click = sel => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
    const text = () => evaluate(`document.querySelector('politicando-multiplayer')?.innerText ?? ''`);
    const set = (sel, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    const call = (who, method, path, body) => evaluate(`fetch('/api/mp${path}', { method: ${JSON.stringify(method)}, headers: { 'content-type': 'application/json', authorization: 'Bearer ${who}', 'idempotency-key': Math.random().toString(36) }, body: ${body ? JSON.stringify(JSON.stringify(body)) : 'undefined'} }).then(r => r.json())`);
    const measure = async (name, focus) => { for (const w of widths) { await viewport(w, 900, w < 800); await pause(250); const o = await overflow(); ok(o <= 1, `${name}: scorrimento orizzontale a ${w} px (${o})`); if (focus) { await evaluate(`document.querySelector(${JSON.stringify(focus)})?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -150); true`); await pause(350); } await shot(`${name}-${w}`); } await viewport(1280, 900, false); await pause(200); };
    const NAMES = /Patto Civico|Nuova Alleanza Civica|Primavera Italiana|Orizzonte Democratico|Patto per il Territorio|Italia Concreta|Rete dei Comuni|Marco|Giulia|Bruno|Anna/g;
    const detectorEn = createIndependentDetector();
    const englishOnly = async name => { await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('en')).then(() => true)`); await pause(800); const left = []; for (const t of new Set(await evaluate(COLLECT))) { const why = detectorEn.reasonOf(t.replace(NAMES, 'Name')); if (why) left.push(`«${t}» ${why}`); } ok(left.length === 0, `${name} in inglese: nessun italiano residuo (${left.join(' | ')})`); await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('it')).then(() => true)`); await pause(500); };
    await goto(); await pause(1500);
    ok(await click('.menu-multiplayer[data-menu="multiplayer"]'), 'l’ingresso Multiplayer è sulla schermata iniziale, accanto a «Nuova partita»');
    ok(await evaluate(`!document.querySelector('.menu-group [data-menu="multiplayer"]')`), 'Multiplayer non è più nell’elenco secondario «Le tue carriere»');
    await waitFor(() => text().then(t => /Due partiti/.test(t))).catch(async e => { console.error('HUB:', (await text()).slice(0, 400), JSON.stringify(errors).slice(0, 800), await evaluate('document.body.innerText.slice(0,300)')); throw e; });
    ok(await evaluate(`!!document.querySelector('.mp-screen politicando-multiplayer') && !document.querySelector('.menu-popup, .menu-popup-backdrop, .menu-popup-body, .report-modal, .menu-popup-foot') && !document.querySelector('politicando-multiplayer').closest('.menu-popup, .report-modal, .menu-popup-body')`), 'Multiplayer è una pagina a schermo intero, non contenuta in .menu-popup, .report-modal o .menu-popup-body');
    ok(await evaluate(`(() => { const r = document.querySelector('.mp-screen').getBoundingClientRect(); return r.width >= innerWidth - 1 && r.height >= innerHeight - 1 && !!document.querySelector('.mp-screen-head img') && !![...document.querySelectorAll('.mp-screen-head button')].find(b => /Menu/.test(b.innerText)); })()`), 'schermo intero con intestazione, logo e ritorno al menu');
    ok(!/Annulla/.test(await evaluate(`document.querySelector('.mp-screen').innerText`)), 'nessun «Annulla» modale');
    ok(await evaluate(`[...document.querySelectorAll('.mp-modes .mp-mode')].map(b => b.querySelector('strong').innerText).join('|')`) === 'Amici|Allenamento con l’AI|Inviti e codici|Tornei|Classifiche e storico', 'hub: cinque sezioni secondarie senza doppioni (amici, allenamento, inviti e codici, tornei, classifiche); la partita rapida è nelle due carte di gioco');
    ok(await evaluate(`!document.querySelector('.mp-more-options').open && /Hai un codice d’invito/.test(document.querySelector('.mp-more-options').textContent)`), 'hub: codice d’invito e partite aperte tra le opzioni ripiegate');
    await measure('hub');

    // --- full match against the AI, through the buttons
    await click('[data-mp-new="ai"]'); await pause(600);
    ok(/Passaggio 1 di 3|PASSAGGIO 1 DI 3/.test(await text()) || await evaluate(`/PASSAGGIO 1 DI 3/.test(document.querySelector('.mp-wizard-head').innerText)`), 'creazione a passaggi con avanzamento'); await measure('nuova-sfida-passo1'); await click('[data-mp-step="1"]'); await pause(250); await measure('nuova-sfida-partito');
    await set('[data-mp-field="party.name"]', 'Patto Civico'); await set('[data-mp-field="party.abbr"]', 'PC'); await set('[data-mp-field="leader.firstName"]', 'Giulia'); await set('[data-mp-field="leader.lastName"]', 'Ferri');
    // P3: the logo of the party is built with the career's shapes and symbols, with its preview
    await set('[data-mp-field="party.logo.shape"]', 'scudo'); await pause(200); await click('[data-mp-logo-ink="#ffffff"]'); await pause(200);
    ok(await evaluate(`(() => { const svg = document.querySelector('.mp-logo-preview svg'); return !!svg && /M60 6 106 22/.test(svg.innerHTML) && /#ffffff/i.test(svg.innerHTML) && document.querySelectorAll('[data-mp-field="party.logo.symbol"] option').length >= 10; })()`), 'logo del partito: forme, simboli e anteprima della carriera');
    await measure('nuova-sfida-logo', '.mp-logo-pick');
    await click('[data-mp-step="2"]'); await pause(250); await click('[data-mp-priority="economia"]'); await click('[data-mp-priority="ambiente"]');
    await measure('nuova-sfida');
    await click('[data-mp-create]'); await waitFor(() => text().then(t => /conferma le regole/.test(t)));
    // ZIP50: the training against the computer is a match of the SECOND version at the player's own pace: the objective is the server's (read-only), the rules are read before the start, the AI plays on the server
    ok(/Partito contro partito · Asincrona/.test(await text()) && /Vincere le elezioni/.test(await text()) && /non conta/.test(await text()), 'allenamento con l’AI: partita di seconda versione, asincrona, obiettivo deciso dal server e fuori classifica');
    await measure('regole-ai');
    await click('[data-mp-start]'); await waitFor(() => text().then(t => /Chiudi settimana/.test(t)));
    ok(/Come si decide la partita/.test(await text()) && /Scadenza/.test(await text()) && /Non si aspetta l’altro/.test(await text()) && /simulato dal sistema/.test(await text()), 'allenamento: scadenza, percorso proprio e avversario simulato dal sistema, senza attese');
    await measure('turno-ai-v2');
    ok(await evaluate(`!!document.querySelector('.mp-topbar .mp-mark.has-logo svg') && /Online/.test(document.querySelector('[data-mp-sync]')?.innerText ?? '') && /Nessuna decisione|Bozza/.test(document.querySelector('[data-mp-sync]')?.innerText ?? '')`), 'barra della partita: logo del partito, connessione e stato della settimana');
    for (let week = 1; week <= 6; week++) { if (!await click('[data-mp-confirm]')) break; await pause(1800); if (await evaluate(`!!document.querySelector('.mp-race-result')`)) break; }
    await waitFor(() => evaluate(`!!document.querySelector('.mp-race-result')`), 20000).catch(() => {});
    ok(await evaluate(`!!document.querySelector('.mp-race-result') && !!document.querySelector('.mp-final-side .mp-mark') && !!document.querySelector('[data-mp-new]')`), 'allenamento: arriva al risultato, con i due partiti e il ritorno alla creazione');
    await measure('risultato-ai-v2');
    // the first-version matches (made before Multiplayer 2.0) keep working: one against the AI is created through the API with the old rules and played through the screen
    await click('[data-mp-view="home"]'); await pause(900);
    const legacyAi = await call('giulia', 'POST', '/matches', { mode: 'ai', visibility: 'private', config: { scenario: 'comunale', objective: 'vincere-elezioni', mode: 'race', weeks: 6, turnHours: 24, timeout: 'forfeit', aiLevel: 'medio' }, player: { party: { name: 'Patto Civico', abbr: 'PC', color: '#2e6b3a' }, leader: { firstName: 'Giulia', lastName: 'Ferri', gender: 'donna', avatar: null }, profile: 'organizzatore', priorities: ['economia', 'ambiente', 'lavoro'], staff: ['portavoce', 'tesoriere'], lean: 0 } });
    ok(legacyAi.ok !== false && legacyAi.id && !legacyAi.config?.game, 'una partita contro l’AI con le regole della prima versione si crea e resta tale');
    await click('[data-mp-view="friends"]'); await pause(700); await click('[data-mp-view="home"]'); await pause(1200);
    await click(`[data-mp-open="${legacyAi.id}"]`); await waitFor(() => text().then(t => /conferma le regole/.test(t)), 20000);
    await click('[data-mp-start]'); await waitFor(() => text().then(t => /Chiudi settimana/.test(t)), 20000);
    ok(/Evento della settimana/.test(await text()) && /Attività della settimana/.test(await text()), 'turno: evento e attività');
    await measure('turno');
    // the start strip is always there
    const strip = await text();
    ok(/SETTIMANA/i.test(strip) && /TEMPO DEL TURNO/i.test(strip) && /seggi/.test(strip) && /Elezioni alla settimana/.test(strip), 'la barra di partenza mostra settimana, tempo, quote, seggi, prossimo evento');
    for (let week = 1; week <= 6; week++) {
      await evaluate(`(async () => { const sleep = ms => new Promise(r => setTimeout(r, ms)); let n = 0; for (const b of document.querySelectorAll('[data-mp-add]:not([disabled])')) { if (n >= 2) break; b.click(); n++; await sleep(120); } })()`);
      await pause(1300);
      if (week === 1) { await click('[data-mp-tab="classifica"]'); await pause(300); await measure('classifica');
        await click('[data-mp-tab="partito"]'); await pause(300); await measure('partito'); await click('[data-mp-tab="trattative"]'); await pause(300); await measure('trattative'); await click('[data-mp-tab="turno"]'); await pause(300); }
      if (week === 3) { await click('[data-mp-tab="classifica"]'); await pause(400);
        ok(await evaluate(`(() => { const l = document.querySelector('.mp-chart-svg polyline.mp-line'); return !!l && l.getBoundingClientRect().width > 50; })() && !!document.querySelector('.mp-chart-svg polyline.mp-line') && !!document.querySelector('[data-mp-scrub]')`), 'classifica: grafico del consenso con selettore della settimana');
        ok(await evaluate(`(() => { const r = document.querySelector('[data-mp-scrub]'); const before = document.querySelector('[data-mp-readout]').innerText; r.value = 0; r.dispatchEvent(new Event('input', { bubbles: true })); return document.querySelector('[data-mp-readout]').innerText !== before && /Partenza/.test(document.querySelector('[data-mp-readout]').innerText); })()`), 'classifica: il grafico è interattivo (il selettore cambia la lettura)');
        await click('[data-mp-chart="gap"]'); await pause(250); ok(await evaluate(`document.querySelector('[data-mp-chart-box]').dataset.mode === 'gap' && /Distacco|vantaggio|indietro|Parità/.test(document.querySelector('[data-mp-readout]').innerText)`), 'classifica: vista del distacco');
        await click('[data-mp-chart="share"]'); ok(/I due partiti a confronto/.test(await text()) && /Seggi/.test(await text()), 'classifica: confronto tra i due partiti');
        await measure('classifica-grafico', '.mp-chart'); await click('[data-mp-tab="turno"]'); await pause(300); }
      const clicked = await click('[data-mp-confirm]'); ok(clicked, `settimana ${week}: pulsante Chiudi settimana`);
      if (!clicked) break;
      await pause(2200);
    }
    ok(/Rivincita contro l’AI/.test(await text()), 'la partita contro l’AI arriva al risultato');
    ok(await evaluate(`!!document.querySelector('.mp-final .mp-chart-svg') && !!document.querySelector('.mp-final .mp-compare') && !!document.querySelector('.mp-final .mp-final-stats')`), 'risultato: grafico, confronto e statistiche');
    ok(/Momenti decisivi/.test(await text()) && /Risultato registrato/.test(await text()) && /non è più modificabile/.test(await text()), 'risultato: momenti decisivi e registrazione non modificabile');
    ok(await evaluate(`!!document.querySelector('.mp-final [data-mp-rematch]') && !!document.querySelector('.mp-final [data-mp-new]') && !!document.querySelector('.mp-final [data-mp-view="home"]')`), 'risultato: rivincita, nuova sfida e ritorno all’hub');
    await measure('risultato-partiti', '.mp-final-sides');
    for (const w of [390, 1280]) { await viewport(w, 900, w < 800); await pause(250); ok(await evaluate(`[...document.querySelectorAll('.mp-final-side')].every(side => { const mark = side.querySelector('.mp-mark').getBoundingClientRect(); const name = side.querySelector('strong').getBoundingClientRect(), leader = side.querySelector('small').getBoundingClientRect(); return mark.width <= 60 && Math.abs(mark.width - mark.height) < 2 && leader.top >= name.bottom - 1; })`), `fine partita a ${w} px: marchio quadrato e leader sotto il nome del partito`); }
    await measure('risultato'); await measure('risultato-grafico', '.mp-final .mp-chart'); await measure('risultato-confronto', '.mp-final .mp-compare'); await measure('risultato-azioni', '.mp-final [data-mp-rematch]');
    await click('[data-mp-rematch]'); await waitFor(() => text().then(t => /PASSAGGIO 3 DI 3/i.test(t))).catch(() => {});
    ok(await evaluate(`/PASSAGGIO 3 DI 3/i.test(document.querySelector('.mp-wizard-head')?.innerText ?? '') && document.querySelector('[data-mp-field="party.name"]') === null`) && /Patto Civico/.test(await evaluate(`document.querySelector('.mp-summary')?.innerText ?? ''`)), 'rivincita: si apre la creazione già compilata con lo stesso partito e le stesse regole');
    await click('[data-mp-view="home"]'); await pause(800); await click('[data-mp-open]'); await pause(1200);
    // the new screens of the social layer: no sideways scrolling at any width, and a picture of each
    for (const view of ['stats', 'tournaments', 'settings']) { await click('[data-mp-view="home"]'); await pause(600); await click(`[data-mp-view="${view}"]`); await pause(1100); ok(await evaluate(`!!document.querySelector('.mp-root')`), `schermata ${view}`); await measure(`sociale-${view}`); }
    await click('[data-mp-view="home"]'); await pause(800); await click('[data-mp-open]'); await pause(1200);
    // the same screens in English: no Italian left, judged by the independent detector (not by the phrase book)
    {
      const detector = createIndependentDetector(); const left = new Map();
      const scan = async name => { for (const t of new Set(await evaluate(COLLECT))) { const why = detector.reasonOf(t.replace(/Patto Civico|Nuova Alleanza Civica|Primavera Italiana|Orizzonte Democratico|Patto per il Territorio|Italia Concreta|Rete dei Comuni/g, 'Name')); if (why) left.set(t, `${name}: ${why}`); } };
      await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('en')).then(() => true)`); await pause(900);
      await scan('risultato');
      for (const tab of ['classifica', 'trattative', 'partito', 'cronaca', 'turno']) { await click(`[data-mp-tab="${tab}"]`); await pause(500); await scan(tab); }
      await click('[data-mp-view="home"]'); await pause(900); await scan('hub');
      for (const view of ['stats', 'tournaments', 'settings']) { await click(`[data-mp-view="${view}"]`); await pause(900); await scan(view); await click('[data-mp-view="home"]'); await pause(600); }
      await click('[data-mp-new="ai"]'); await pause(700); await scan('creazione-1'); await click('[data-mp-step="2"]'); await pause(400); await scan('creazione-6'); await click('[data-mp-view="home"]'); await pause(600);
      ok(left.size === 0, `Multiplayer in inglese: nessun italiano residuo (${[...left].map(([t, w]) => `«${t}» ${w}`).join(' | ')})`);
      await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('it')).then(() => true)`); await pause(700);
      await click('[data-mp-open]'); await pause(1200);
    }
    await click('[data-mp-tab="cronaca"]'); await pause(300);
    ok(/CRONACA PUBBLICA/i.test(await text()), 'cronaca pubblica');

    // --- match between two accounts: giulia through the screen, marco through the API
    await click('[data-mp-view="home"]'); await pause(1200);
    // the matches created before Multiplayer 2.0 (no game/format in the rules) keep working: giulia opens one made with the first-version rules, through the API, and plays it through the screen
    const made = await call('giulia', 'POST', '/matches', { mode: 'human', visibility: 'private', config: { scenario: 'regionale', objective: 'vincere-elezioni', mode: 'race', weeks: 6, turnHours: 24, timeout: 'forfeit' }, player: { party: { name: 'Alleanza Verde Nord', abbr: 'AVN', color: '#2e6b3a' }, leader: { firstName: 'Giulia', lastName: 'Ferri', gender: 'donna', avatar: null }, profile: 'organizzatore', priorities: ['lavoro', 'sanita', 'ambiente'], staff: ['portavoce', 'tesoriere'], lean: 0 } });
    ok(made.ok && made.code && !made.config?.game, 'una partita con le regole della prima versione si crea e resta tale');
    await click('[data-mp-view="friends"]'); await pause(900); await click('[data-mp-view="home"]'); await pause(1200);
    await click(`[data-mp-open="${made.id}"]`); await pause(1200);
    const code = made.code;
    ok(/^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(code), 'codice d’invito nel formato atteso'); await waitFor(() => text().then(t => /CODICE D’INVITO/.test(t)), 20000).catch(async e => { console.error('LOBBY:', JSON.stringify(made).slice(0, 300), (await text()).slice(0, 500), JSON.stringify(errors).slice(0, 400)); throw e; });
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
    await measure('trattative-proposta'); await measure('trattative-accordi', '.mp-deals'); await englishOnly('trattative');
    await click('[data-mp-deal][data-act="accetta"]'); await pause(1800);
    ok(/In vigore/.test(await text()), 'l’accordo accettato è in vigore');
    await click('[data-mp-tab="turno"]'); await pause(300);
    await click('[data-mp-add]:not([disabled])'); await pause(1300);
    await click('[data-mp-confirm]'); await waitFor(() => text().then(t => /2\/6/.test(t)), 20000);
    ok(/2\/6/.test(await text()), 'la settimana si chiude una volta sola e si passa alla seconda');
    await measure('settimana-2');
    ok(errors.length === 0, `nessun errore JavaScript (${errors.slice(0, 2).join(' | ')})`);
  }, { serverPort: port, language: 'it' });
} finally { server.kill('SIGKILL'); }
if (failures.length) { console.error('Multiplayer (interfaccia): FALLITO\n- ' + failures.join('\n- ')); process.exit(1); }
console.log(`Multiplayer (interfaccia) verificato: ${passed} controlli superati.`);
