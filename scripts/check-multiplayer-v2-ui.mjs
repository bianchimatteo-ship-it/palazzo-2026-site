// Multiplayer 2.0 in a real browser, against the REAL server code (scripts/mp-dev-server.mjs): the choice of game and format, the existing party and the Comune, the match of two personal careers (the
// race panel, a week played through the button, the privacy of the rival), the final screens for every reason of the result, the live clock, the rankings, the layout at 320…1280 px, the English text
// (judged by the independent detector) and no JavaScript error. Usage: node scripts/check-multiplayer-v2-ui.mjs [--no-shots]
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromeAvailable, withBrowser, pause, waitFor } from './lib/browser.mjs';
import { wizardDriver } from './lib/mp-wizard-driver.mjs';
import { COLLECT } from './lib/i18n-tour.mjs';
import { createIndependentDetector } from './lib/i18n-independent.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: controllo dell’interfaccia Multiplayer 2.0 saltato.'); process.exit(0); }
const shots = !process.argv.includes('--no-shots');
const out = new URL('../docs/qa/screenshots/multiplayer-v2/', import.meta.url).pathname;
if (shots) await mkdir(out, { recursive: true });
const port = 8900 + Math.floor(Math.random() * 90);
const server = spawn(process.execPath, ['--no-warnings', 'scripts/mp-dev-server.mjs', String(port)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
let passed = 0; const failures = [];
const ok = (cond, label) => { if (cond) passed++; else failures.push(label); };
try {
  await waitFor(() => fetch(`http://127.0.0.1:${port}/api/mp/status`).then(r => r.ok));
  await withBrowser(async ({ evaluate, send, viewport, goto, screenshot, errors, version }) => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'giulia', token: 'giulia' })); } catch {}` });
    const shot = async name => { if (shots) await screenshot(`${out}${name}.png`); };
    const widths = [1280, 1024, 768, 430, 390, 360, 320];
    const overflow = () => evaluate(`(() => { const e = document.querySelector('.mp-root'); if (!e) return -1; return Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth, e.scrollWidth - e.clientWidth); })()`);
    const clipped = () => evaluate(`[...document.querySelectorAll('.mp-root h3, .mp-root h4, .mp-root button, .mp-root .mp-track strong')].filter(el => !el.closest('.section-subnav, .wizard-chips, .sx-tabs, .mp-bracket') && (() => true)()).filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1; }).map(el => el.textContent.trim().slice(0, 40))`);
    const click = sel => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
    const text = () => evaluate(`document.querySelector('politicando-multiplayer')?.innerText ?? ''`);
    const set = (sel, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    const call = (who, method, path, body) => evaluate(`fetch('/api/mp${path}', { method: ${JSON.stringify(method)}, headers: { 'content-type': 'application/json', authorization: 'Bearer ${who}', 'idempotency-key': Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) }, body: ${body ? JSON.stringify(JSON.stringify(body)) : 'undefined'} }).then(r => r.json())`);
    const W = wizardDriver(evaluate);
    const page = view => click(`.mp-shell [data-mp-view="${view}"]`);
    const measure = async (name, focus) => { for (const w of widths) { await viewport(w, 900, w < 800); await pause(250); const o = await overflow(); ok(o <= 1, `${name}: scorrimento orizzontale a ${w} px (${o})`); const c = await clipped(); ok(c.length === 0, `${name}: contenuto tagliato a ${w} px (${c.join(', ')})`); if (focus) { await evaluate(`document.querySelector(${JSON.stringify(focus)})?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -150); true`); await pause(300); } await shot(`${name}-${w}`); } await viewport(1280, 900, false); await pause(200); };
    const NAMES = /seme-di-prova|Patto Civico|Nuova Alleanza Civica|Primavera Italiana|Orizzonte Democratico|Patto per il Territorio|Italia Concreta|Rete dei Comuni|Aurora Civica|Alleanza Verde Nord|Lista Civica Padana|Giulia|Marco|Ferri|Rossi|\bAI\b/g;
    const detector = createIndependentDetector();
    const english = async name => { await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('en')).then(() => true)`); await pause(800); const left = []; for (const t of new Set(await evaluate(COLLECT))) { const why = detector.reasonOf(t.replace(NAMES, 'Name')); if (why) left.push(`«${t}» ${why}`); } ok(left.length === 0, `${name} in inglese: nessun italiano residuo (${left.join(' | ')})`); await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('it')).then(() => true)`); await pause(500); };
    const player = (party, first, last, extra = {}) => ({ party, leader: { firstName: first, lastName: last, gender: 'donna', avatar: null }, profile: 'organizzatore', priorities: ['lavoro', 'sanita', 'ambiente'], staff: ['portavoce', 'tesoriere'], lean: 0, ...extra });
    const pass = async (user, id) => { const v = await call(user, 'GET', `/matches/${id}`); return v.match; };

    await goto(); await pause(1500);
    ok(await click('.menu-multiplayer[data-menu="multiplayer"]'), 'ingresso Multiplayer');
    await waitFor(() => evaluate(`Boolean(document.querySelector('.mp-hub'))`));
    ok(await evaluate(`[...document.querySelectorAll('.mp-hub .mp-game strong')].map(b => b.innerText).join('|')`) === 'Partito contro partito|Corsa a Palazzo Chigi', 'hub: presenta le due modalità');
    await measure('v2-hub');

    // --- the creation: opponent, rules, politician, party, summary. Nothing is the AI unless chosen; the scenario and the Comune are the server's and are never asked
    const NOPLACE = `!document.querySelector('.career-wizard [name=mp_scenario], .career-wizard [data-wizard-region], .career-wizard [data-wizard-municipality-search], .career-wizard [data-municipality-code]')`;
    await page('home'); await waitFor(() => evaluate(`Boolean(document.querySelector('[data-mp-lobby]'))`)); await click('[data-mp-lobby="partito"]'); await waitFor(() => evaluate(`Boolean(document.querySelector('.mpl-ways [data-mp-game="partito"]'))`)); await click('.mpl-ways [data-mp-game="partito"]'); await W.opened();
    ok(await evaluate(`document.querySelector('.career-wizard input[name="mp_opponent"]:checked')?.value === 'queue' && document.querySelectorAll('.career-wizard input[name="mp_opponent"]').length === 5`), 'avversario: ricerca rapida già scelta, altre quattro vie, l’AI è una scelta a parte');
    await measure('v2-creazione-avversario'); await W.next();
    ok(await evaluate(`document.querySelectorAll('.career-wizard input[name="mp_format"]').length === 2 && document.querySelector('.career-wizard input[name="mp_format"][value="async"]').checked && !document.querySelector('.career-wizard input[name="mp_game"]')`), 'regole: due formati, si parte dall’asincrona, e la modalità già scelta non si richiede');
    ok(await evaluate(`document.querySelectorAll('.career-wizard input[name="mp_asyncHours"]').length === 3 && ${NOPLACE}`), 'async: scadenze 24 ore / 3 giorni / 7 giorni; nessuno scenario e nessun Comune');
    ok(await evaluate(`Boolean(document.querySelector('.career-wizard [data-mp-objective="vincere-elezioni"]')) && !document.querySelector('.career-wizard [name="mp_objective"]')`), 'regole: il traguardo è deciso dal server e si legge soltanto');
    await measure('v2-creazione-partito');
    await W.pick('format', 'live');
    ok(await evaluate(`document.querySelectorAll('.career-wizard input[name="mp_liveSeconds"]').length === 3 && document.querySelectorAll('.career-wizard input[name="mp_weeks"]').length === 0`), 'live: tre orologi (60/90/120 s) e durata fissa');
    await measure('v2-creazione-live'); await click('[data-mpw-cancel]'); await pause(400);
    await page('home'); await waitFor(() => evaluate(`Boolean(document.querySelector('[data-mp-lobby]'))`)); await click('[data-mp-lobby="corsa"]'); await waitFor(() => evaluate(`Boolean(document.querySelector('.mpl-ways [data-mp-game="corsa"]'))`)); await click('.mpl-ways [data-mp-game="corsa"]'); await W.opened(); await W.next();
    ok(await evaluate(`[...document.querySelectorAll('.career-wizard input[name="mp_weeks"]')].map(b => b.value).join(',') === '12,20,0' && ${NOPLACE}`), 'Corsa: durate 12, 20 e illimitata, nessuno scenario e nessun Comune');
    ok(/Governo/i.test(await W.body()), 'Corsa: il traguardo è il Governo');
    await measure('v2-creazione-corsa'); await english('creazione-corsa'); await click('[data-mpw-cancel]'); await pause(400);
    // a real party and then the match itself: «Partito contro partito», asynchronous, private
    await page('home'); await waitFor(() => evaluate(`Boolean(document.querySelector('[data-mp-lobby]'))`)); await click('[data-mp-lobby="partito"]'); await waitFor(() => evaluate(`Boolean(document.querySelector('.mpl-ways [data-mp-game="partito"]'))`)); await click('.mpl-ways [data-mp-game="partito"]'); await W.opened(); await W.pick('opponent', 'human'); await W.next(); await W.pick('weeks', '6'); await W.next(); await W.leader('Giulia', 'Ferri');
    // the editors of the career: the complete avatar editor (and the photo one) and the whole catalog of real parties
    ok(await evaluate(`document.querySelectorAll('.career-wizard [data-wizard-avatar], .career-wizard [data-avatar-key], .career-wizard [data-avatar-edit], .career-wizard [class*=avatar] button').length > 0`), 'avatar: l’editor della carriera è nel passaggio');
    await measure('v2-politico'); await W.next();
    await waitFor(() => evaluate(`document.querySelectorAll('.career-wizard [data-party-id]').length > 5`), 20000);
    ok(await evaluate(`Boolean(document.querySelector('.career-wizard [data-wizard-party-search], .career-wizard input[type=search]'))`), 'catalogo: ricerca e filtri della carriera');
    await click('.career-wizard [data-party-id]'); await pause(400);
    ok(await evaluate(`Boolean(document.querySelector('.career-wizard .mpw-chosen strong')?.innerText.trim())`), 'catalogo: il partito reale scelto è mostrato in testa, senza campi da compilare');
    await W.program(['economia', 'ambiente', 'lavoro']); await measure('v2-partito-esistente'); await W.next();
    ok(await W.step() === 'riepilogo' && /6 settimane/.test(await W.body()) && /Vincere le elezioni/.test(await W.body()) && await evaluate(NOPLACE), 'riepilogo: durata, traguardo e nessuno scenario');
    await measure('v2-riepilogo');
    await click('[data-mp-create]'); await waitFor(() => text().then(t => /CODICE D’INVITO/i.test(t)), 20000).catch(async e => { console.error('CREA:', (await W.body()).slice(0, 700), JSON.stringify(errors).slice(0, 300)); throw e; });
    const code = await evaluate(`document.querySelector('[data-mp-code]').innerText`);
    ok(/^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(code), 'partita privata creata con un codice');
    ok(/Partito contro partito · Asincrona/i.test(await text()), 'lobby: mostra gioco e formato');
    await measure('v2-lobby'); await english('lobby');
    const rules = (await call('giulia', 'GET', '/rules')).rules ?? {};
    void rules;
    const joined = await call('marco', 'POST', '/join', { code, player: player({ name: 'Lista Civica Padana', abbr: 'LCP', color: '#8a3b2e' }, 'Marco', 'Rossi') });
    ok(joined.ok && joined.id, 'il secondo giocatore entra con il codice');
    await waitFor(() => text().then(t => /conferma le regole/.test(t)), 20000);
    ok(/Partito contro partito/.test(await text()) && /settimane di gioco/i.test(await text()) && /tempo massimo per turno/i.test(await text()) && /durata reale massima/i.test(await text()), 'regole: gioco, settimane di gioco, tempo massimo per turno e durata reale massima');
    await click('[data-mp-start]'); await pause(1000); await call('marco', 'POST', `/matches/${joined.id}/confirm-start`, {});
    await waitFor(() => text().then(t => /Chiudi settimana/.test(t)), 25000).catch(async e => { console.error('PARTITA:', (await text()).slice(0, 700), JSON.stringify(errors).slice(0, 300)); throw e; });
    ok(await evaluate(`!!document.querySelector('.mp-race') && document.querySelectorAll('.mp-track').length === 2`), 'partita: pannello delle due carriere');
    ok(!/Blocca il turno/.test(await text()), 'asincrona: nessun «Blocca il turno», si gioca la settimana');
    ok(await evaluate(`!document.querySelector('.mp-lead')`), 'asincrona: nessuna barra «in vantaggio» fra partiti che non giocano la stessa partita');
    await measure('v2-partita');
    // one week played through the button; the rival does not wait, the rival's plan is not visible
    await evaluate(`(async () => { const sleep = ms => new Promise(r => setTimeout(r, ms)); let n = 0; for (const b of document.querySelectorAll('[data-mp-add]:not([disabled])')) { if (n >= 2) break; b.click(); n++; await sleep(150); } })()`); await pause(1400);
    await click('[data-mp-confirm]'); await waitFor(() => evaluate(`/Settimana 2 di 6/.test(document.querySelector('politicando-multiplayer').innerText)`), 20000).catch(() => {});
    const mineAfter = await pass('giulia', joined.id); const marcoView = await pass('marco', joined.id);
    ok(mineAfter.race.mine.week === 1 && marcoView.race.rival.week === 1 && marcoView.race.mine.week === 0, `una settimana giocata: avanza solo il suo percorso, l’altro non aspetta (${mineAfter.race?.mine?.week}/${marcoView.race?.rival?.week}/${marcoView.race?.mine?.week} ${mineAfter.error ?? ''})`);
    ok(!JSON.stringify(marcoView).includes('"decisions"') && marcoView.race.rival.lastPlayAt, 'dell’avversario si vede solo l’avanzamento, non le decisioni');
    await english('partita');
    for (const tab of ['sondaggi', 'elezioni', 'programma', 'parlamento', 'classifica', 'trattative', 'partito', 'cronaca']) { await click(`[data-mp-tab="${tab}"]`); await pause(400); await measure(`v2-${tab}`).catch(() => {}); }
    await click('[data-mp-tab="turno"]'); await pause(300);
    // the end: marco leaves → the result with the reason, both players' figures and the evolution
    const left = await call('marco', 'POST', `/matches/${joined.id}/abandon`, {});
    ok(left.ok !== false && !left.error, 'l’avversario lascia la partita');
    await page('games'); await pause(800); await click('[data-mp-games="concluse"]'); await pause(200); await click(`[data-mp-open="${joined.id}"]`); await waitFor(() => text().then(t => /VITTORIA|SCONFITTA/.test(t)), 20000);
    ok(/ha lasciato la partita/.test(await text()), 'risultato: motivo specifico (abbandono)');
    ok(await evaluate(`document.querySelectorAll('.mp-race-result .mp-final-side').length === 2 && !!document.querySelector('.mp-race-result .mp-final-side dl') && !!document.querySelector('.mp-race-result [data-mp-rematch]')`), 'risultato: i due giocatori, le statistiche e la rivincita');
    await measure('v2-risultato'); await english('risultato');
    // the rematch keeps game and format: a direct challenge with the same rules
    await click('[data-mp-rematch]'); await waitFor(() => text().then(t => /RIVINCITA/i.test(t)), 15000).catch(() => {});
    ok(/Partito contro partito · Asincrona/.test(await text()) && await evaluate(`document.querySelectorAll('[data-mp-rm="asyncHours"]').length === 3`), 'rivincita: stesso gioco e stesso formato, scadenza modificabile');
    await measure('v2-rivincita'); await english('rivincita');
    await click('[data-mp-rm-send]'); await waitFor(() => text().then(t => /Sfida inviata|scade tra 48 ore/.test(t)), 15000).catch(() => {});
    const sent = await call('marco', 'GET', '/friends');
    ok(JSON.stringify(sent).includes('"game":"partito"') && JSON.stringify(sent).includes('"format":"async"'), `rivincita: il server riceve una sfida con gioco e formato (${JSON.stringify(sent.challenges?.incoming?.[0]?.config)})`);
    await page('home'); await pause(400);

    // --- every reason of the result, drawn from a prepared match (the server tests cover how they arise)
    const fixture = (winner, reason, extra = {}) => ({ id: 'fx', mode: 'human', status: reason === 'annullata' ? 'abandoned' : 'finished', config: { v: 2, game: 'partito', format: 'async', weeks: 6, asyncHours: 72, scenario: 'nazionale', objective: 'vincere-elezioni' }, me: 'A', owner: true, week: 4, serverTime: new Date().toISOString(), players: [{ seat: 'A', party: 'Aurora Civica', leader: 'Giulia Ferri', abbr: 'AUR', color: '#2e6b3a', name: 'giulia' }, { seat: 'B', party: 'Lista Civica Padana', leader: 'Marco Rossi', abbr: 'LCP', color: '#8a3b2e', name: 'marco' }], started: new Date(Date.now() - 86400000).toISOString(), finished: new Date().toISOString(), winner, seed: 'seme-di-prova',
      result: { v: 2, kind: 'tracks', game: 'partito', format: 'async', winner: { seat: winner, reason, week: 4, objective: 'Obiettivo raggiunto' }, weeks: 6, minWeeks: 3, compare: reason === 'punti' ? { referenceWeek: 4, deciding: extra.deciding ?? 0, drawnFrom: extra.deciding === 4 ? 'seme-di-prova' : null, metrics: { A: { value: 31.2, share: 31.2, seats: 120, rep: 52 }, B: { value: 28.9, share: 28.9, seats: 110, rep: 49 } } } : null,
        tracks: { A: { played: 4, status: 'reached', history: [1, 2, 3, 4].map(w => ({ week: w, share: 20 + w * 2.5, seats: 90 + w })) }, B: { played: reason === 'inattivita' ? 0 : 3, status: 'running', history: [1, 2, 3].map(w => ({ week: w, share: 22 + w })) } } },
      game: null, options: null, turn: { week: 4, confirmed: false, opponentConfirmed: false }, race: { game: 'partito', format: 'async', mine: { pct: 100, week: 4, weeks: 6, reached: true, status: 'completed', phase: null }, rival: { pct: 40, week: 3, weeks: 6, reached: false, status: 'running', phase: null }, rivalPresent: true, extensionUsed: false } });
    const show = m => evaluate(`import('/src/ui/multiplayer-page.js?v=${version}').then(mod => { mod.__mpState.match = ${JSON.stringify(m)}; mod.__mpState.view = 'match'; mod.__mpDraw(); return true; })`);
    const cases = [['obiettivo', 'A', 'ha raggiunto l’obiettivo per primo', {}], ['punti', 'A', 'Ha deciso il valore dell’obiettivo', { deciding: 0 }], ['punti', 'B', 'Ha deciso i voti', { deciding: 1 }], ['punti', 'A', 'sorteggio deterministico', { deciding: 4 }], ['inattivita', 'A', 'non ha giocato nessuna settimana', {}], ['forfait', 'B', 'ha saltato due turni', {}], ['abbandono', 'A', 'ha lasciato la partita', {}], ['annullata', null, 'Nessuno dei due ha giocato', {}]];
    for (const [reason, winner, expected, extra] of cases) {
      await show(fixture(winner, reason, extra)); await pause(300);
      if (process.env.V2_DEBUG) console.error('FIX', reason, (await text()).slice(0, 500), JSON.stringify(errors).slice(0, 400));
      ok(new RegExp(expected, 'i').test(await text()), `risultato «${reason}${extra.deciding !== undefined ? ' ' + extra.deciding : ''}»: spiega il motivo specifico`);
      ok(await evaluate(`document.querySelectorAll('.mp-race-result .mp-final-side').length === 2`), `risultato «${reason}»: entrambi i giocatori`);
      if (reason === 'punti' && extra.deciding === 4) await measure('v2-risultato-sorteggio');
      if (reason === 'obiettivo') { ok(await evaluate(`!!document.querySelector('.mp-evo svg polyline')`), 'risultato: grafico dell’andamento dei due percorsi'); await english('risultato-obiettivo'); }
      if (reason === 'annullata') await english('risultato-annullata');
    }

    // --- the live session: both present, the clock, no extension
    const lm = await call('giulia', 'POST', '/matches', { mode: 'human', visibility: 'private', config: { game: 'corsa', format: 'live', liveSeconds: 90, weeks: 12 }, player: player({ name: 'Aurora Civica', abbr: 'AUR', color: '#2e6b3a' }, 'Giulia', 'Ferri') });
    ok(lm.ok && lm.id, 'live: partita creata');
    await call('marco', 'POST', '/join', { code: lm.code, player: player({ name: 'Lista Civica Padana', abbr: 'LCP', color: '#8a3b2e' }, 'Marco', 'Rossi') });
    await call('giulia', 'POST', `/matches/${lm.id}/confirm-start`, {}); await call('marco', 'POST', `/matches/${lm.id}/confirm-start`, {});
    await page('friends'); await pause(800); await page('games'); await pause(1200);
    await click(`[data-mp-open="${lm.id}"]`); await waitFor(() => text().then(t => /Race to|Corsa a Palazzo Chigi/i.test(t) && /di gioco|Settimana 1 di/.test(t)), 25000).catch(async e => { console.error('LIVE:', (await text()).slice(0, 600), JSON.stringify(errors).slice(0, 300)); throw e; });
    await waitFor(() => evaluate(`!!document.querySelector('.mps [data-mp-countdown]')`), 10000).catch(() => {});
    ok(await evaluate(`!!document.querySelector('.mps [data-mp-countdown]')`), 'live: orologio del turno visibile');
    ok(!/Chiedi una proroga/.test(await text()), 'live: nessuna proroga');
    ok(/Corsa a Palazzo Chigi|Race to/.test(await text()) && !/Scadenza della partita \(decisa/.test(await text()), 'live: Corsa a Palazzo Chigi con orologio e non con scadenza reale');
    await measure('v2-live'); await english('live');
    await call('marco', 'POST', `/matches/${lm.id}/abandon`, {});

    // --- the rankings: season and world
    await page('home'); await pause(600); await page('stats'); await waitFor(() => text().then(t => /Il tuo punteggio/i.test(t)), 15000);
    ok(await evaluate(`!!document.querySelector('[data-mp-rk="season"]') && !!document.querySelector('[data-mp-rk="world"]')`), 'classifica: stagione e mondiale');
    await click('[data-mp-rk="world"]'); await waitFor(() => evaluate(`import('/src/ui/multiplayer-page.js?v=${version}').then(m => m.__mpState.ranking?.scope === 'world')`), 15000); await pause(300);
    const rkTitle = await evaluate(`document.querySelector('politicando-multiplayer .sx-hero h2, politicando-multiplayer h1, politicando-multiplayer h2')?.innerText ?? ''`); ok(/mondiale/i.test(await text()) && await evaluate(`import('/src/ui/multiplayer-page.js?v=${version}').then(m => m.__mpState.ranking.scope)`) === 'world', `classifica mondiale (${rkTitle})`);
    ok(await evaluate(`/I criteri/.test(document.body.textContent)`), 'classifica: criteri pubblici');
    await measure('v2-classifica'); await english('classifica');
    // --- ZIP50: the objective is the server's, the programme has up to 4 priorities and 4 positions, the rules are read BEFORE joining
    await page('home'); await pause(600);
    await page('invites'); await pause(700); await click('[data-mp-new="human"]'); await W.opened();
    ok(await W.step() === 'regole' && await evaluate(`Boolean(document.querySelector('.career-wizard [name="mp_game"]'))`), 'da «Inviti e codici»: l’avversario è già detto, si comincia dalle regole');
    await W.next(); await W.leader('Zita', 'Rossi'); await W.next(); await W.newParty('Lista Zeta', 'LZ', ['economia', 'ambiente', 'lavoro', 'sanita', 'scuola']);
    ok(await evaluate(`document.querySelectorAll('.career-wizard [name=partyProgram]:checked').length === 4 && ['economia', 'welfare', 'ambiente', 'europa'].every(k => document.querySelector('.career-wizard [data-policy-position="' + k + '"], .career-wizard [name="policy_' + k + '"], .career-wizard [name="' + k + '"], .career-wizard input[type=range][name*="' + k + '"]'))`), 'programma: fino a quattro priorità (la quinta non entra) e le quattro posizioni');
    await set('.career-wizard [name=partyDescription]', 'Un partito di prova'); await W.next();
    await click('[data-mp-create]'); await waitFor(() => text().then(t => /CODICE D’INVITO/i.test(t)), 20000).catch(async e => { console.error('ZCREA:', JSON.stringify((await W.body()).slice(0, 500)), JSON.stringify(errors).slice(0, 300)); throw e; });
    const zcode = await evaluate(`document.querySelector('[data-mp-code]').innerText`);
    const zpreview = await call('marco', 'POST', '/join/preview', { code: zcode });
    ok(zpreview.preview?.config?.objective === 'vincere-elezioni' && zpreview.preview.host?.party === 'Lista Zeta', 'anteprima del server: obiettivo e partito dell’host, prima di entrare');
    const zjoin = await call('marco', 'POST', '/join', { code: zcode, player: player({ name: 'Lista Beta', abbr: 'LBX', color: '#8a3b2e' }, 'Marco', 'Rossi', { priorities: ['lavoro', 'sanita', 'ambiente', 'europa'], positions: { economia: 2, welfare: 4, ambiente: 5, europa: 1 } }) });
    ok(zjoin.ok && zjoin.id, 'il secondo giocatore entra con quattro priorità e le quattro posizioni');
    const zv = await pass('giulia', zjoin.id);
    ok(zv.players?.length === 2 && zv.players.some(p => p.party === 'Lista Zeta'), 'creazione: la partita con quattro priorità e quattro posizioni nasce e il secondo giocatore ci entra (il programma sul server è nelle prove dei contratti)');
    await page('home'); await pause(500);
    // a guest reads the rules BEFORE the wizard: through the code of an invitation made by marco
    const mm = await call('marco', 'POST', '/matches', { mode: 'human', visibility: 'private', config: { game: 'partito', format: 'async', scenario: 'regionale', weeks: 12, asyncHours: 72 }, player: player({ name: 'Partito Marco', abbr: 'PMX', color: '#8a3b2e' }, 'Marco', 'Rossi', { priorities: ['lavoro', 'sanita', 'ambiente', 'europa'], positions: { economia: 2, welfare: 4, ambiente: 5, europa: 1 } }) });
    const join = async code => { await page('invites'); await pause(500); await set('[data-mp-join-form] input[name="code"]', code); await evaluate(`document.querySelector('[data-mp-join-form]').requestSubmit(); true`); await W.opened(); };
    await join(mm.code);
    ok(await W.step() === 'regole' && /Partito Marco/.test(await W.body()) && /Vincere le elezioni/.test(await W.body()) && await evaluate(NOPLACE), 'ingresso: prima del partito si leggono le regole, il traguardo del server e il partito di chi invita');
    await measure('v2-ingresso-regole'); await W.next(); await W.leader('Giulia', 'Ferri'); await W.next();
    ok(await W.step() === 'partito', 'partito contro partito: chi entra sceglie il proprio partito'); await click('[data-mpw-cancel]'); await pause(400);
    // the race: the party is the host's, only the leader is the guest's
    const cm = await call('marco', 'POST', '/matches', { mode: 'human', visibility: 'private', config: { game: 'corsa', format: 'async', weeks: 12, asyncHours: 72 }, player: player({ name: 'Aurora Civica', abbr: 'AUC', color: '#2e6b3a' }, 'Marco', 'Rossi') });
    await join(cm.code);
    ok(/Aurora Civica/.test(await W.body()) && /governo/i.test(await W.body()), 'Corsa, ingresso: si vede il partito dell’host e il traguardo del Governo');
    ok(!(await W.steps()).includes('partito'), `Corsa, ingresso: nessun passaggio del partito, solo il proprio politico (${(await W.steps()).join('|')})`);
    await W.next(); await measure('v2-ingresso-corsa'); await W.leader('Giulia', 'Ferri'); await W.next();
    ok(await W.step() === 'riepilogo' && /Aurora Civica/.test(await W.body()), 'Corsa, ingresso: il riepilogo ha il partito dell’host');
    ok(await click('[data-mp-create]'), 'Corsa, ingresso: si conferma dal riepilogo'); await waitFor(() => evaluate(`!document.querySelector('.career-wizard')`), 15000).catch(() => {}); await pause(600);
    const cv = await pass('giulia', cm.id);
    ok(cv?.players?.length === 2 && cv.players.filter(p => p.party === 'Aurora Civica').length === 2, `Corsa, ingresso: entrambi i giocatori hanno il partito dell’host (${JSON.stringify(cv?.players?.map(p => p.party))})`);
    await page('home'); await pause(300);
    ok(errors.length === 0, `nessun errore JavaScript (${errors.slice(0, 2).join(' | ')})`);
  }, { serverPort: port, language: 'it' });
} finally { server.kill('SIGKILL'); }
if (failures.length) { console.error('Multiplayer 2.0 (interfaccia): FALLITO\n- ' + failures.join('\n- ')); process.exit(1); }
console.log(`Multiplayer 2.0 (interfaccia) verificato: ${passed} controlli superati.`);
