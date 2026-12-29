// The match page on a phone, in real Chrome on the real server code: the activities with a target (choice, change, plan sent to the server), the reasons of the ones that cannot be done, the time of the week, the extension,
// the pages at 320…430 px and with the phone turned, the active tab always in sight, a week confirmed while the network falls (one turn, never two), the page reloaded, the English text.
// Usage: node scripts/check-mp-activities-ui.mjs [--no-shots]
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromeAvailable, pause, waitFor, withBrowser } from './lib/browser.mjs';
import { COLLECT } from './lib/i18n-tour.mjs';
import { createIndependentDetector } from './lib/i18n-independent.mjs';
if (!chromeAvailable) { console.log('Attività del Multiplayer nel browser: Chrome non trovato, saltato.'); process.exit(0); }
const shots = !process.argv.includes('--no-shots'), out = new URL('../docs/qa/screenshots/multiplayer-turno/', import.meta.url).pathname; if (shots) await mkdir(out, { recursive: true });
const port = 9100 + Math.floor(Math.random() * 90), server = spawn(process.execPath, ['--no-warnings', 'scripts/mp-dev-server.mjs', String(port)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
let passed = 0; const failures = []; const ok = (cond, label) => { if (cond) passed++; else { failures.push(label); console.log('- ' + label); } };
try {
  await waitFor(() => fetch(`http://127.0.0.1:${port}/api/mp/status`).then(r => r.ok));
  const api = (who, method, path, body) => fetch(`http://127.0.0.1:${port}/api/mp${path}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${who}`, 'idempotency-key': Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) }, body: body ? JSON.stringify(body) : undefined }).then(r => r.json());
  const player = (name, abbr, color) => ({ party: { name, abbr, color }, leader: { firstName: 'Prova', lastName: abbr, gender: 'donna', avatar: null }, profile: 'organizzatore', priorities: ['lavoro', 'sanita', 'ambiente'], staff: ['portavoce', 'tesoriere'], lean: 0 });
  const made = await api('giulia', 'POST', '/matches', { mode: 'human', config: { game: 'partito', format: 'async', weeks: 20, asyncHours: 168, scenario: 'nazionale' }, player: player('Orizzonte Prova', 'ORP', '#1f5f4a') });
  const joined = await api('marco', 'POST', '/join', { code: made.code, player: player('Lista Prova', 'LPR', '#8a3b2e') }); ok(made.id && joined.id, 'la partita di prova esiste');
  await api('giulia', 'POST', `/matches/${made.id}/confirm-start`, {}); await api('marco', 'POST', `/matches/${made.id}/confirm-start`, {});
  await withBrowser(async ({ evaluate, send, viewport, goto, screenshot, errors, version }) => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'giulia', token: 'giulia' })); } catch {}
      window.__cut = 0; window.__posts = 0; const real = window.fetch; window.fetch = async (url, options = {}) => { const turn = String(url).includes('/turn/confirm'); if (turn) window.__posts++; const answer = await real(url, options); if (turn && window.__cut) { window.__cut--; throw new TypeError('Failed to fetch'); } return answer; };` });
    const click = sel => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e?.click(); return !!e; })()`), has = sel => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`), text = () => evaluate(`document.querySelector('politicando-multiplayer')?.innerText ?? ''`);
    const shot = async name => { if (shots) await screenshot(`${out}${name}.png`); };
    const wide = () => evaluate(`Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)`);
    const activeSeen = () => evaluate(`[...document.querySelectorAll('.mp-shell .section-subnav, .mp-shell .sx-tabs, .mp-shell [role=tablist]')].filter(n => n.offsetWidth).every(n => { const a = n.querySelector('.active,[aria-current=page],[aria-selected=true]'); if (!a) return true; const r = a.getBoundingClientRect(), b = n.getBoundingClientRect(); return r.left >= b.left - 2 && r.right <= b.right + 2 && r.right <= innerWidth + 2; })`);
    const open = async () => { await goto(); await waitFor(() => has('[data-menu="multiplayer"]')); await click('[data-menu="multiplayer"]'); await waitFor(() => has(`[data-mp-open="${made.id}"]`)); await click(`[data-mp-open="${made.id}"]`); await waitFor(() => has('[data-mp-tab="turno"]')); await pause(400); };
    await viewport(390, 844, true); await open();

    // the time of the week, then the activities
    ok(/tempo per la settimana/i.test(await text()), 'la partita dice quanto tempo resta per la settimana'); ok(await has('[data-mp-ext],[data-mp-extension]') || /proroga/i.test(await text()), 'la proroga si può chiedere dalla pagina del turno');
    // every group of activities is opened: the rows are read wherever they are
    const groups = await evaluate(`[...document.querySelectorAll('.hq-planner [data-mp-group], .hq-planner [data-mp-cat]')].length`); void groups;
    const rows = await evaluate(`[...document.querySelectorAll('[data-mp-add]')].map(b => ({ id: b.dataset.mpAdd, off: b.disabled, target: b.dataset.target ?? null, why: b.parentElement.querySelector('em')?.textContent ?? '' }))`), row = id => rows.find(r => r.id === id);
    for (const id of ['corrente', 'incontro-parlamentare', 'corso-politiche']) ok(row(id)?.target && !row(id).off, `${id}: si sceglie il bersaglio e si può fare (${JSON.stringify(row(id))})`);
    ok(row('selezione-candidati')?.off && /12 settimane|si aprono/i.test(row('selezione-candidati').why), `selezione-candidati: dice quando si aprono le liste (${JSON.stringify(row('selezione-candidati'))})`); ok(row('replica-polemica')?.off && row('replica-polemica').why, 'replica-polemica: dice quale condizione manca');
    ok(row('assegnazione-responsabilita') && !row('assegnazione-responsabilita').off && row('pianificazione-campagna') && !row('pianificazione-campagna').off, 'incarichi e pianificazione disponibili');
    const aim = async (id, value) => evaluate(`(() => { const s = document.querySelector('[data-mp-aim="${id}"]'); s.closest('details')?.setAttribute('open', ''); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event('change', { bubbles: true })); return s.value; })()`);
    await aim('corrente', 'territori'); await pause(200); ok(await evaluate(`document.querySelector('[data-mp-add="corrente"]').dataset.target`) === 'territori', 'il bersaglio scelto arriva al pulsante');
    await click('[data-mp-add="corrente"]'); await pause(1200);
    const after = (await api('giulia', 'GET', `/matches/${made.id}`)).match; ok(after.game.me.done.plan.activities.some(x => x.id === 'corrente' && x.target === 'territori') && after.game.me.areas.territori > 50, 'l’attività è fatta subito, con il bersaglio scelto');
    await evaluate(`document.querySelector('[data-mp-aim="corrente"]').closest('.hq-activity').scrollIntoView({ block: 'center' }), true`); await pause(300); await shot('attivita-390');
    ok(await evaluate(`(() => { const a = document.querySelector('.hq-identity-row .mp-mono,.hq-identity-row .hero-avatar').getBoundingClientRect(), b = document.querySelector('.hq-identity-row h1').getBoundingClientRect(); return a.right <= b.left + 1; })()`), 'il ritratto non copre il nome');

    // widths, the phone turned, every tab
    for (const tab of ['turno', 'sondaggi', 'elezioni', 'partito', 'programma', 'parlamento', 'classifica', 'trattative', 'cronaca']) { await click(`[data-mp-tab="${tab}"]`); await pause(200);
      for (const [w, h] of [[320, 640], [360, 780], [390, 844], [430, 932], [844, 390], [390, 844]]) { await viewport(w, h, true); await pause(140); ok(await wide() <= 1, `${tab}: nessuno scorrimento laterale a ${w}×${h} (${await wide()})`); ok(await activeSeen(), `${tab}: scheda attiva in vista a ${w}×${h}`); } }
    await click('[data-mp-tab="partito"]'); await pause(300); ok(/Aree interne/i.test(await text()) && /Area dei territori/i.test(await text()), 'la pagina del partito mostra le aree interne'); await shot('partito-390');

    // the network falls after the server has taken the week: the retry is the same turn
    await click('[data-mp-tab="turno"]'); await pause(300); await evaluate(`window.__cut = 1, true`); await click('[data-mp-confirm]'); await pause(2500);
    let now = (await api('giulia', 'GET', `/matches/${made.id}`)).match; ok(now.race.mine.week === 1, `rete caduta dopo l’invio: la settimana è una sola (${now.race.mine.week})`);
    if (await has('.mp-error')) { await click('[data-mp-dismiss]'); await pause(200); }
    await open(); now = (await api('giulia', 'GET', `/matches/${made.id}`)).match; ok(now.race.mine.week === 1 && /Settimana 2 di 20/i.test(await text()), 'dopo aver ricaricato si riparte dalla settimana 2, senza turni doppi');
    ok(await evaluate(`JSON.parse(localStorage.getItem('politicando.account.v1')).username`) === 'giulia', 'l’account resta lo stesso');
    await Promise.all([evaluate(`document.querySelector('[data-mp-confirm]').click(), true`), evaluate(`document.querySelector('[data-mp-confirm]')?.click(), true`)]); await pause(2500);
    now = (await api('giulia', 'GET', `/matches/${made.id}`)).match; ok(now.race.mine.week === 2, `due tocchi insieme: una settimana sola (${now.race.mine.week})`);
    ok((await api('giulia', 'GET', '/matches')).matches.some(m => m.id === made.id), 'la partita resta nell’elenco');

    // English
    await click('[data-mp-tab="turno"]'); await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('en')).then(() => true)`); await pause(900);
    const names = /Orizzonte Prova|Lista Prova|Prova|ORP|LPR|Giulia|Marco|Patto Civico|Nuova Alleanza Civica|Primavera Italiana|Orizzonte Democratico|Patto per il Territorio|Italia Concreta|Rete dei Comuni|Aurora Civica|Alleanza Verde Nord/g, detector = createIndependentDetector();
    for (const tab of ['turno', 'partito', 'sondaggi', 'elezioni', 'programma', 'parlamento']) { await click(`[data-mp-tab="${tab}"]`); await pause(600); const left = []; for (const t of new Set(await evaluate(COLLECT))) { if (/^[A-Z]{1,2}$/.test(t)) continue; /* the initials of a person without a photo */ const why = detector.reasonOf(t.replace(names, 'Name')); if (why) left.push(`«${t}» ${why}`); } ok(!left.length, `inglese, ${tab}: ${left.slice(0, 5).join(' | ')}`); await shot(`${tab}-en-390`); }
    await viewport(1280, 900, false); await pause(300); await click('[data-mp-tab="turno"]'); await pause(400); await shot('turno-en-1280');
    ok(!errors.filter(e => !/Failed to fetch/.test(String(e?.text ?? e))).length, `nessun errore JavaScript (${JSON.stringify(errors).slice(0, 300)})`);
  }, { serverPort: port, language: 'it' });
} catch (error) { failures.push(`ERRORE: ${error?.stack ?? error}`); } finally { server.kill(); }
if (failures.length) { console.error('Attività del Multiplayer nel browser: FALLITO\n- ' + failures.join('\n- ')); process.exit(1); }
console.log(`Attività del Multiplayer nel browser: ${passed} controlli superati.`);
