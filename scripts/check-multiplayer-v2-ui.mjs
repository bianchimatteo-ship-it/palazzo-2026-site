// Multiplayer 2.0 in a real browser, against the REAL server code (scripts/mp-dev-server.mjs): the choice of game and format, the existing party and the Comune, the match of two personal careers (the
// race panel, a week played through the button, the privacy of the rival), the final screens for every reason of the result, the live clock, the rankings, the layout at 320…1280 px, the English text
// (judged by the independent detector) and no JavaScript error. Usage: node scripts/check-multiplayer-v2-ui.mjs [--no-shots]
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromeAvailable, withBrowser, pause, waitFor } from './lib/browser.mjs';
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
    const clipped = () => evaluate(`[...document.querySelectorAll('.mp-root h3, .mp-root h4, .mp-root button, .mp-root .mp-track strong')].filter(el => !el.closest('.mp-tabs, .mp-stepper, .sx-tabs') && (() => true)()).filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1; }).map(el => el.textContent.trim().slice(0, 40))`);
    const click = sel => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
    const text = () => evaluate(`document.querySelector('politicando-multiplayer')?.innerText ?? ''`);
    const set = (sel, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    const call = (who, method, path, body) => evaluate(`fetch('/api/mp${path}', { method: ${JSON.stringify(method)}, headers: { 'content-type': 'application/json', authorization: 'Bearer ${who}', 'idempotency-key': Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) }, body: ${body ? JSON.stringify(JSON.stringify(body)) : 'undefined'} }).then(r => r.json())`);
    const measure = async (name, focus) => { for (const w of widths) { await viewport(w, 900, w < 800); await pause(250); const o = await overflow(); ok(o <= 1, `${name}: scorrimento orizzontale a ${w} px (${o})`); const c = await clipped(); ok(c.length === 0, `${name}: contenuto tagliato a ${w} px (${c.join(', ')})`); if (focus) { await evaluate(`document.querySelector(${JSON.stringify(focus)})?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -150); true`); await pause(300); } await shot(`${name}-${w}`); } await viewport(1280, 900, false); await pause(200); };
    const NAMES = /Patto Civico|Nuova Alleanza Civica|Primavera Italiana|Orizzonte Democratico|Patto per il Territorio|Italia Concreta|Rete dei Comuni|Aurora Civica|Alleanza Verde Nord|Lista Civica Padana|Giulia|Marco|Ferri|Rossi/g;
    const detector = createIndependentDetector();
    const english = async name => { await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('en')).then(() => true)`); await pause(800); const left = []; for (const t of new Set(await evaluate(COLLECT))) { const why = detector.reasonOf(t.replace(NAMES, 'Name')); if (why) left.push(`«${t}» ${why}`); } ok(left.length === 0, `${name} in inglese: nessun italiano residuo (${left.join(' | ')})`); await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('it')).then(() => true)`); await pause(500); };
    const player = (party, first, last, extra = {}) => ({ party, leader: { firstName: first, lastName: last, gender: 'donna', avatar: null }, profile: 'organizzatore', priorities: ['lavoro', 'sanita', 'ambiente'], staff: ['portavoce', 'tesoriere'], lean: 0, ...extra });
    const pass = async (user, id) => { const v = await call(user, 'GET', `/matches/${id}`); return v.match; };

    await goto(); await pause(1500);
    ok(await click('.menu-multiplayer[data-menu="multiplayer"]'), 'ingresso Multiplayer');
    await waitFor(() => text().then(t => /Due partiti/.test(t)));
    ok(/Corsa a Palazzo Chigi/.test(await text()), 'hub: presenta i due modi di giocare');
    ok(await evaluate(`[...document.querySelectorAll('.mp-modes .mp-mode strong')].map(b => b.innerText).join('|')`) === 'Amici|Allenamento con l’AI|Inviti e codici|Tornei|Classifiche e storico', 'hub: sezioni secondarie senza doppioni; l’abbinamento rapido resta nelle due carte di gioco');
    await measure('v2-hub');

    // --- the creation: game, format, times, existing party, Comune. Nothing is the AI unless chosen.
    await click('[data-mp-new="queue"]'); await pause(700);
    ok(await evaluate(`document.querySelectorAll('[data-mp-set="game"]').length === 2 && document.querySelectorAll('[data-mp-set="format"]').length === 2`), 'creazione: due giochi e due formati');
    ok(await evaluate(`document.querySelector('[data-mp-set="game"][data-value="partito"]').classList.contains('active') && document.querySelector('[data-mp-set="format"][data-value="async"]').classList.contains('active')`), 'creazione: partenza da «Partito contro partito» asincrona');
    ok(await evaluate(`!document.querySelector('.mp-advanced').open`), 'creazione: opzioni avanzate ripiegate');
    ok(!/Sfida l’AI/.test(await text()) || await evaluate(`!document.querySelector('[data-mp-set="opponent"][data-value="ai"]')`), 'creazione: l’AI non è proposta come avversario di una partita tra giocatori');
    ok(await evaluate(`document.querySelectorAll('[data-mp-set="asyncHours"]').length === 3`), 'async: scadenze 24 ore / 3 giorni / 7 giorni');
    await measure('v2-creazione-partito');
    // the Comune of the match
    await set('[data-mp-place-q]', 'Bolog'); await waitFor(() => evaluate(`document.querySelectorAll('[data-mp-place]').length > 0`), 15000).catch(() => {});
    ok(await evaluate(`document.querySelectorAll('[data-mp-place]').length > 0`), 'Comune: la ricerca propone i Comuni dell’elenco ISTAT');
    await click('[data-mp-place]'); await pause(300);
    ok(/Comune di partenza:/.test(await text()), 'Comune: scelto e mostrato con il pulsante «Cambia»');
    // live: no weeks choice, a clock
    await click('[data-mp-set="format"][data-value="live"]'); await pause(300);
    ok(await evaluate(`document.querySelectorAll('[data-mp-set="liveSeconds"]').length === 3 && document.querySelectorAll('[data-mp-set="weeks"]').length === 0`), 'live: tre orologi (60/90/120 s) e durata fissa');
    await measure('v2-creazione-live');
    // the race: fixed scenario, 12 or 20 weeks
    await click('[data-mp-set="game"][data-value="corsa"]'); await click('[data-mp-set="format"][data-value="async"]'); await pause(300);
    ok(await evaluate(`[...document.querySelectorAll('[data-mp-set="weeks"]')].map(b => b.dataset.value).join(',') === '12,20' && !document.querySelector('[data-mp-place-q]') && !document.querySelector('[data-mp-set="scenario"]')`), 'Corsa: durate 12 e 20, scenario fisso, nessun Comune');
    ok(/Scenario fisso/.test(await text()), 'Corsa: spiega lo scenario fisso e il Governo');
    await measure('v2-creazione-corsa');
    await english('creazione-corsa');
    // an existing party and then the match itself: «Partito contro partito», asynchronous, private
    await click('[data-mp-set="game"][data-value="partito"]'); await click('[data-mp-set="opponent"][data-value="human"]').catch(() => {});
    await click('.mp-advanced > summary'); await pause(200); await click('[data-mp-set="opponent"][data-value="human"]'); await pause(300);
    await click('[data-mp-step="1"]'); await pause(300);
    // the editors of the career: the complete avatar editor (and the photo one) and the whole catalog of real parties
    ok(await evaluate(`!!document.querySelector('[data-mp-avatar-edit]') && !!document.querySelector('[data-mp-avatar-photo]')`), 'avatar: i pulsanti dell’editor completo e della fotografia ci sono');
    await click('[data-mp-avatar-edit]'); await waitFor(() => evaluate(`!!document.querySelector('.avatar-dialog [data-avatar-dialog-save]')`), 15000);
    ok(await evaluate(`document.querySelectorAll('.avatar-dialog .avatar-dialog-body *').length > 40`), 'avatar: si apre l’editor completo della carriera');
    await click('[data-avatar-dialog-close]'); await pause(300);
    await click('[data-mp-set="partyMode"][data-value="catalog"]'); await pause(300);
    await set('[data-mp-cat-q]', 'partito'); await waitFor(() => evaluate(`document.querySelectorAll('[data-mp-cat-pick]').length > 0`), 20000);
    const picked = await evaluate(`(() => { const b = document.querySelector('[data-mp-cat-pick]'); const name = b.closest('li').querySelector('strong').innerText; b.click(); return name; })()`); await pause(400);
    ok(await evaluate(`(document.querySelector('[data-mp-field="party.name"]')?.value ?? '') === ${JSON.stringify(picked)}`), 'catalogo: scegliere un partito reale ne compila nome, sigla e colore');
    await click('[data-mp-set="partyMode"][data-value="existing"]'); await pause(300);
    const baseline = await evaluate(`import('/src/ui/multiplayer-page.js?v=${version}').then(m => m.__mpState.rules.v2.baseline[0].id)`);
    await set('[data-mp-field="existing"]', baseline); await pause(300);
    ok(await evaluate(`!document.querySelector('[data-mp-field="party.name"]') && /orientamento/.test(document.querySelector('.mp-step-body').innerText)`), 'partito esistente: nome e sigla reali, nessun campo da compilare');
    await set('[data-mp-field="leader.firstName"]', 'Giulia'); await set('[data-mp-field="leader.lastName"]', 'Ferri');
    await measure('v2-partito-esistente');
    await click('[data-mp-step="2"]'); await pause(300); await click('[data-mp-priority="economia"]'); await click('[data-mp-priority="ambiente"]');
    await click('[data-mp-create]'); await waitFor(() => text().then(t => /CODICE D’INVITO/.test(t)), 20000).catch(async e => { console.error('CREA:', (await text()).slice(0, 500), JSON.stringify(errors).slice(0, 300)); throw e; });
    const code = await evaluate(`document.querySelector('[data-mp-code]').innerText`);
    ok(/^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(code), 'partita privata creata con un codice');
    ok(/Partito contro partito · Asincrona/i.test(await text()), 'lobby: mostra gioco e formato');
    await measure('v2-lobby'); await english('lobby');
    const rules = (await call('giulia', 'GET', '/rules')).rules ?? {};
    void rules;
    const joined = await call('marco', 'POST', '/join', { code, player: player({ name: 'Lista Civica Padana', abbr: 'LCP', color: '#8a3b2e' }, 'Marco', 'Rossi') });
    ok(joined.ok && joined.id, 'il secondo giocatore entra con il codice');
    await waitFor(() => text().then(t => /conferma le regole/.test(t)), 20000);
    ok(/Partito contro partito/.test(await text()) && /scadenza della partita/i.test(await text()), 'regole: gioco, formato e scadenza reale');
    await click('[data-mp-start]'); await pause(1000); await call('marco', 'POST', `/matches/${joined.id}/confirm-start`, {});
    await waitFor(() => text().then(t => /Chiudi settimana/.test(t)), 25000).catch(async e => { console.error('PARTITA:', (await text()).slice(0, 700), JSON.stringify(errors).slice(0, 300)); throw e; });
    ok(await evaluate(`!!document.querySelector('.mp-race') && document.querySelectorAll('.mp-track').length === 2`), 'partita: pannello delle due carriere');
    ok(!/Blocca il turno/.test(await text()), 'asincrona: nessun «Blocca il turno», si gioca la settimana');
    ok(await evaluate(`!document.querySelector('.mp-lead')`), 'asincrona: nessuna barra «in vantaggio» fra partiti che non giocano la stessa partita');
    await measure('v2-partita');
    // one week played through the button; the rival does not wait, the rival's plan is not visible
    await evaluate(`(async () => { const sleep = ms => new Promise(r => setTimeout(r, ms)); let n = 0; for (const b of document.querySelectorAll('[data-mp-add]:not([disabled])')) { if (n >= 2) break; b.click(); n++; await sleep(150); } })()`); await pause(1400);
    await click('[data-mp-confirm]'); await waitFor(() => evaluate(`/2\\/6/.test(document.querySelector('politicando-multiplayer').innerText)`), 20000).catch(() => {});
    const mineAfter = await pass('giulia', joined.id); const marcoView = await pass('marco', joined.id);
    ok(mineAfter.race.mine.week === 1 && marcoView.race.rival.week === 1 && marcoView.race.mine.week === 0, `una settimana giocata: avanza solo il suo percorso, l’altro non aspetta (${mineAfter.race?.mine?.week}/${marcoView.race?.rival?.week}/${marcoView.race?.mine?.week} ${mineAfter.error ?? ''})`);
    ok(!JSON.stringify(marcoView).includes('"decisions"') && marcoView.race.rival.lastPlayAt, 'dell’avversario si vede solo l’avanzamento, non le decisioni');
    await english('partita');
    for (const tab of ['classifica', 'trattative', 'partito', 'cronaca']) { await click(`[data-mp-tab="${tab}"]`); await pause(400); await measure(`v2-${tab}`).catch(() => {}); }
    await click('[data-mp-tab="turno"]'); await pause(300);
    // the end: marco leaves → the result with the reason, both players' figures and the evolution
    const left = await call('marco', 'POST', `/matches/${joined.id}/abandon`, {});
    ok(left.ok !== false && !left.error, 'l’avversario lascia la partita');
    await click('[data-mp-view="home"]'); await pause(800); await click(`[data-mp-open="${joined.id}"]`); await waitFor(() => text().then(t => /VITTORIA|SCONFITTA/.test(t)), 20000);
    ok(/ha lasciato la partita/.test(await text()), 'risultato: motivo specifico (abbandono)');
    ok(await evaluate(`document.querySelectorAll('.mp-race-result .mp-final-side').length === 2 && !!document.querySelector('.mp-race-result .mp-final-stats') && !!document.querySelector('.mp-race-result [data-mp-rematch]')`), 'risultato: i due giocatori, le statistiche e la rivincita');
    await measure('v2-risultato'); await english('risultato');
    // the rematch keeps game and format: a direct challenge with the same rules
    await click('[data-mp-rematch]'); await waitFor(() => text().then(t => /RIVINCITA/i.test(t)), 15000).catch(() => {});
    ok(/Partito contro partito · Asincrona/.test(await text()) && await evaluate(`document.querySelectorAll('[data-mp-rm="asyncHours"]').length === 3`), 'rivincita: stesso gioco e stesso formato, scadenza modificabile');
    await measure('v2-rivincita'); await english('rivincita');
    await click('[data-mp-rm-send]'); await waitFor(() => text().then(t => /Sfida inviata|scade tra 48 ore/.test(t)), 15000).catch(() => {});
    const sent = await call('marco', 'GET', '/friends');
    ok(JSON.stringify(sent).includes('"game":"partito"') && JSON.stringify(sent).includes('"format":"async"'), `rivincita: il server riceve una sfida con gioco e formato (${JSON.stringify(sent.challenges?.incoming?.[0]?.config)})`);
    await click('[data-mp-view="home"]').catch(() => {}); await pause(400);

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
    await click('[data-mp-view="home"]').catch(() => {}); await click('[data-mp-view="friends"]'); await pause(800); await click('[data-mp-view="home"]'); await pause(1200);
    await click(`[data-mp-open="${lm.id}"]`); await waitFor(() => text().then(t => /Race to|Corsa a Palazzo Chigi/i.test(t) && /collegato|assente/.test(t)), 25000).catch(async e => { console.error('LIVE:', (await text()).slice(0, 600), JSON.stringify(errors).slice(0, 300)); throw e; });
    ok(await evaluate(`!!document.querySelector('.mp-race-clock [data-mp-countdown]')`), 'live: orologio del turno visibile');
    ok(!/Chiedi una proroga/.test(await text()), 'live: nessuna proroga');
    ok(/Governo/.test(await text()) && !/Scadenza della partita \(decisa/.test(await text()), 'live: Corsa al Governo con orologio e non con scadenza reale');
    await measure('v2-live'); await english('live');
    await call('marco', 'POST', `/matches/${lm.id}/abandon`, {});

    // --- the rankings: season and world
    await click('[data-mp-view="home"]').catch(() => {}); await pause(600); await click('[data-mp-view="stats"]'); await waitFor(() => text().then(t => /PROFILO COMPETITIVO/.test(t)), 15000);
    ok(await evaluate(`!!document.querySelector('[data-mp-rk="season"]') && !!document.querySelector('[data-mp-rk="world"]')`), 'classifica: stagione e mondiale');
    await click('[data-mp-rk="world"]'); await waitFor(() => evaluate(`import('/src/ui/multiplayer-page.js?v=${version}').then(m => m.__mpState.ranking?.scope === 'world')`), 15000); await pause(300);
    const rkTitle = await evaluate(`document.querySelector('politicando-multiplayer .sx-hero h2, politicando-multiplayer h1, politicando-multiplayer h2')?.innerText ?? ''`); ok(/mondiale/i.test(await text()) && await evaluate(`import('/src/ui/multiplayer-page.js?v=${version}').then(m => m.__mpState.ranking.scope)`) === 'world', `classifica mondiale (${rkTitle})`);
    ok(/Criteri pubblici/.test(await text()), 'classifica: criteri pubblici');
    await measure('v2-classifica'); await english('classifica');
    // --- ZIP50: the objective is the server's, the programme has up to 4 priorities and 4 positions, the rules are read BEFORE joining
    await click('[data-mp-view="home"]').catch(() => {}); await pause(600);
    await click('[data-mp-new="human"]'); await pause(700);
    ok(await evaluate(`!!document.querySelector('.mp-readonly[data-mp-objective]') && !document.querySelector('[data-mp-set="objective"]')`), 'creazione: l’obiettivo è deciso dal server e non è un campo da scegliere');
    await click('[data-mp-step="1"]'); await set('[data-mp-field="party.name"]', 'Lista Zeta'); await set('[data-mp-field="party.abbr"]', 'LZ'); await set('[data-mp-field="leader.firstName"]', 'Zita'); await set('[data-mp-field="leader.lastName"]', 'Rossi');
    await click('[data-mp-step="2"]'); await pause(300);
    for (let i = 0; i < 6; i++) await evaluate(`document.querySelector('[data-mp-priority].active')?.click(); true`); await pause(200);
    for (const id of ['economia', 'ambiente', 'lavoro', 'sanita', 'scuola']) await click(`[data-mp-priority="${id}"]`);
    ok(await evaluate(`document.querySelectorAll('[data-mp-priority].active').length === 4 && document.querySelectorAll('[data-mp-position]').length === 4`), 'programma: fino a quattro priorità (la quinta non entra) e le quattro posizioni');
    await set('[data-mp-position="europa"]', '5'); await set('[data-mp-position="economia"]', '1'); await set('[data-mp-field="party.description"]', 'Un partito di prova');
    await click('[data-mp-create]'); await waitFor(() => text().then(t => /CODICE D’INVITO/.test(t)), 20000).catch(async e => { console.error('ZCREA:', JSON.stringify((await text()).slice(0, 300)), await evaluate(`import('/src/ui/multiplayer-page.js?v=${version}').then(m => JSON.stringify([m.__mpState.form.priorities, Object.keys(m.__mpState.rules.themes), m.__mpState.form.leader.firstName]))`), JSON.stringify(errors).slice(0, 300)); throw e; });
    const zcode = await evaluate(`document.querySelector('[data-mp-code]').innerText`);
    const zpreview = await call('marco', 'POST', '/join/preview', { code: zcode });
    ok(zpreview.preview?.config?.objective === 'vincere-elezioni' && zpreview.preview.host?.party === 'Lista Zeta', 'anteprima del server: obiettivo e partito dell’host, prima di entrare');
    const zjoin = await call('marco', 'POST', '/join', { code: zcode, player: player({ name: 'Lista Beta', abbr: 'LBX', color: '#8a3b2e' }, 'Marco', 'Rossi', { priorities: ['lavoro', 'sanita', 'ambiente', 'europa'], positions: { economia: 2, welfare: 4, ambiente: 5, europa: 1 } }) });
    ok(zjoin.ok && zjoin.id, 'il secondo giocatore entra con quattro priorità e le quattro posizioni');
    const zv = await pass('giulia', zjoin.id);
    ok(zv.players?.length === 2 && zv.players.some(p => p.party === 'Lista Zeta'), 'creazione: la partita con quattro priorità e quattro posizioni nasce e il secondo giocatore ci entra (il programma sul server è nelle prove dei contratti)');
    await click('[data-mp-view="home"]').catch(() => {}); await pause(500);
    // a guest reads the rules BEFORE the wizard: through the code of an invitation made by marco
    const mm = await call('marco', 'POST', '/matches', { mode: 'human', visibility: 'private', config: { game: 'partito', format: 'async', scenario: 'regionale', weeks: 12, asyncHours: 72 }, player: player({ name: 'Partito Marco', abbr: 'PMX', color: '#8a3b2e' }, 'Marco', 'Rossi', { priorities: ['lavoro', 'sanita', 'ambiente', 'europa'], positions: { economia: 2, welfare: 4, ambiente: 5, europa: 1 } }) });
    await evaluate(`(() => { const d = document.querySelector('.mp-more-options'); if (d) d.open = true; return true; })()`);
    await set('[data-mp-join-form] input[name="code"]', mm.code); await evaluate(`document.querySelector('[data-mp-join-form]').requestSubmit(); true`); await pause(1500);
    ok(await evaluate(`!!document.querySelector('.mp-rules-list') && /regionali/i.test(document.querySelector('.mp-rules-list').innerText) && /governo/i.test(document.querySelector('.mp-rules-list').innerText) && /Partito Marco/.test(document.querySelector('politicando-multiplayer').innerText)`), 'ingresso: prima del partito si leggono le regole, l’obiettivo del server e il partito di chi invita');
    if (process.env.V2_DEBUG) console.error('INGRESSO', JSON.stringify((await text()).slice(0, 1200)));
    await measure('v2-ingresso-regole');
    await click('[data-mp-step="1"]').catch(() => {}); await pause(300);
    ok(await evaluate(`!!document.querySelector('[data-mp-field="party.name"]')`), 'partito contro partito: chi entra configura il proprio partito');
    await click('[data-mp-view="home"]').catch(() => {}); await pause(500);
    // the race: the party is the host's, only the leader is the guest's
    const cm = await call('marco', 'POST', '/matches', { mode: 'human', visibility: 'private', config: { game: 'corsa', format: 'async', weeks: 12, asyncHours: 72 }, player: player({ name: 'Aurora Civica', abbr: 'AUC', color: '#2e6b3a' }, 'Marco', 'Rossi') });
    await click('[data-mp-view="home"]').catch(() => {}); await pause(300);
    await evaluate(`(() => { const d = document.querySelector('.mp-more-options'); if (d) d.open = true; return true; })()`);
    await set('[data-mp-join-form] input[name="code"]', cm.code); await evaluate(`document.querySelector('[data-mp-join-form]').requestSubmit(); true`); await pause(1500);
    ok(await evaluate(`/Aurora Civica/.test(document.querySelector('politicando-multiplayer').innerText) && /governo/i.test(document.querySelector('.mp-rules-list').innerText)`), 'Corsa, ingresso: si vede il partito dell’host e l’obiettivo Governo');
    await click('[data-mp-step="1"]').catch(() => {}); await pause(300);
    ok(await evaluate(`!document.querySelector('[data-mp-field="party.name"]') && !!document.querySelector('[data-mp-field="leader.firstName"]') && !document.querySelector('[data-mp-position]')`), 'Corsa, ingresso: nessun campo del partito e nessun programma, solo il proprio leader');
    await measure('v2-ingresso-corsa');
    await set('[data-mp-field="leader.firstName"]', 'Giulia'); await set('[data-mp-field="leader.lastName"]', 'Ferri');
    ok(await click('[data-mp-create]'), 'Corsa, ingresso: si conferma dall’ultimo passaggio, senza programma da compilare'); await waitFor(() => evaluate(`!/Il tuo leader/.test(document.querySelector('.mp-wizard-head')?.innerText ?? 'x')`), 15000).catch(() => {}); await pause(1200);
    const cv = await pass('giulia', cm.id);
    ok(cv?.players?.length === 2 && cv.players.filter(p => p.party === 'Aurora Civica').length === 2, `Corsa, ingresso: entrambi i giocatori hanno il partito dell’host (${JSON.stringify(cv?.players?.map(p => p.party))})`);
    await click('[data-mp-view="home"]').catch(() => {}); await pause(300);
    ok(errors.length === 0, `nessun errore JavaScript (${errors.slice(0, 2).join(' | ')})`);
  }, { serverPort: port, language: 'it' });
} finally { server.kill('SIGKILL'); }
if (failures.length) { console.error('Multiplayer 2.0 (interfaccia): FALLITO\n- ' + failures.join('\n- ')); process.exit(1); }
console.log(`Multiplayer 2.0 (interfaccia) verificato: ${passed} controlli superati.`);
