// THE CONFETTI, in Chrome and on the real server of the matches: they fall for a real victory and for nothing else. The first activities of a match and the ordinary ones never bring them; an office taken does, once the server has confirmed it; a result card
// that is a victory does, a defeat and a half result do not; the same victory never rains twice, not after a redraw, a reload or on a match already over; a tournament rains for who won it and for nobody else; another page stops them, nothing is left
// on the page, reduced motion shows no canvas.   node scripts/check-confetti.mjs [--part=match|career|unit] [--film=folder]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createCareerInPage, openCareer, pause, waitFor, withBrowser } from './lib/browser.mjs';
const arg = name => process.argv.find(item => item.startsWith(`--${name}=`))?.split('=')[1], PART = arg('part'), FILM = arg('film'); if (FILM) mkdirSync(FILM, { recursive: true });
let checks = 0; const ok = (value, label) => { assert.ok(value, label); checks++; }, eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
const WATCH = `window.__rain = []; new MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) if (n.classList?.contains('confetti-rain') && !n.__seen) { n.__seen = true; window.__rain.push(location.hash); } }).observe(document, { childList: true, subtree: true });`;
const V = `document.querySelector('script[type=module]').src.split('v=')[1]`;

if (!PART || PART === 'match') {
  const port = 8300 + Math.floor(Math.random() * 90); process.argv[2] = String(port); await import('./mp-dev-server.mjs');
  const P = '/careers', api = (who, method, path, body) => fetch(`http://127.0.0.1:${port}/api/mp${path}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${who}`, 'idempotency-key': Math.random().toString(36).slice(2).padEnd(12, 'x') }, body: body ? JSON.stringify(body) : undefined }).then(r => r.json());
  const draftOf = (firstName, region, municipality, code, province) => ({ firstName, lastName: 'Prova', birthDate: '1980-05-05', gender: 'donna', region, municipality, municipalityCode: code, provinceCode: province, provinceName: municipality, provinceType: 'Provincia', previousProfession: 'Insegnante', partyMode: 'existing', partyId: 'party-registro-p1-2017-41-ir', policyPositions: { economia: 3, welfare: 3, ambiente: 3, diritti: 3, europa: 3, giustizia: 3 } });
  await waitFor(() => fetch(`http://127.0.0.1:${port}/api/mp/status`).then(r => r.ok));
  const game = arg('game') ?? 'partito', made = await api('marco', 'POST', P, { config: { game, weeks: 26 }, draft: draftOf('Marco', 'Lombardia', 'Bergamo', '016024', '016') }), joined = await api('giulia', 'POST', `${P}/join`, { code: made.room.code, draft: draftOf('Giulia', 'Toscana', 'Siena', '052032', '052') }), id = joined.room.id;
  await withBrowser(async ({ evaluate, send, viewport, goto, screenshot }) => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'giulia', token: 'giulia' })); sessionStorage.setItem('politicando.match.v1', JSON.stringify({ room: '${id}', watch: false })); } catch {}; ${WATCH}` });
    await viewport(1280, 900, false); await goto(); await waitFor(() => evaluate(`!!document.querySelector('.mc-bar')`)); await pause(1500);
    const act = code => evaluate(`(async () => { const v = ${V}, { store } = await import('/src/core/store.js?v=' + v); ${code} })()`), rain = () => evaluate('window.__rain.length');
    for (const name of ['ascolto', 'territorio', 'ascolto']) { await act(`try { store.performWeeklyActivity('${name}'); } catch {}`); await pause(1300); }
    if (FILM) await screenshot(`${FILM}/multiplayer-prima-attivita-${game}.png`);
    eq(await rain(), 0, `${game}: le prime attività di una partita non fanno festa.`);
    for (let k = 0; k < 2; k++) { await evaluate(`document.querySelector('[data-action="advance"]')?.click()`); await pause(3200); await evaluate(`document.querySelector('[data-report-close]')?.click?.()`); } eq(await rain(), 0, `${game}: nemmeno due settimane chiuse.`);
    // an office that the server has not confirmed is not celebrated; confirmed, it is, once
    await waitFor(() => act(`return !(await import('/src/core/match-guest.js?v=' + v)).waiting.server;`), 30_000);   // (the last week closed is still on its way to the server when the computer is busy)
    const told = await act(`const { waiting } = await import('/src/core/match-guest.js?v=' + v), c = await import('/src/ui/confetti.js?v=' + v); const s = store.getState(), more = { ...s, dataset: { ...s.dataset, offices: [...s.dataset.offices, { id: 'x', politicianId: s.career.playerId, title: 'Sindaco', institution: 'Comune di Siena', level: 'comunale' }] } }; c.cheerOffices(s); const first = c.confettiState().running; c.cheerOffices(more); const second = c.confettiState().running; c.stopConfetti(); c.cheerOffices(more); return [first, second, c.confettiState().running, document.querySelectorAll('.confetti-rain').length, waiting.server];`);
    eq(told, [false, true, false, 0, false], `${game}: una carica nuova confermata fa festa una volta sola e non lascia nulla.`);
  }, { serverPort: port, language: 'it', voter: false, night: true });
  if (PART === 'match') { console.log(`check-confetti (partita): ${checks} controlli superati.`); process.exit(0); }
}

if (!PART || PART === 'career') await withBrowser(async browser => {
  const { evaluate, viewport, send, screenshot } = browser; await send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH });
  await viewport(390, 844, true); await createCareerInPage(browser, { weeks: 1, level: 'deputato' }); await pause(600); await openCareer(browser); await pause(500); await evaluate('window.__rain = [], true');
  const run = code => evaluate(`(async () => { const v = ${V}, { store } = await import('/src/core/store.js?v=' + v); const c = await import('/src/ui/confetti.js?v=' + v); ${code} })()`);
  const card = (id, tone) => run(`const s = JSON.parse(store.exportSave()); s.game.celebrations = { pending: null, seen: s.game.celebrations?.seen ?? [], outcome: { id: '${id}', kind: 'elezione', tone: '${tone}', title: 'Elezione di prova', headline: 'Esito di prova', lines: ['Riga di prova'], date: s.clock?.currentDate ?? null, celebrationId: null, verdict: null, data: null } }; store.loadGame(s, 'Prova', { exact: true }); return true;`);
  await run(`for (const k of ['ascolto', 'territorio']) { try { store.performWeeklyActivity(k); } catch {} } return 1;`); await pause(900); eq(await evaluate('window.__rain.length'), 0, 'Carriera: le attività ordinarie non fanno festa.');
  for (const [id, tone, want] of [['p-sconfitta', 'loss', 0], ['p-parziale', 'partial', 0], ['p-vittoria', 'win', 1]]) {
    await evaluate('window.__rain = [], true'); await card(id, tone); await waitFor(() => evaluate(`!!document.querySelector('.outcome-popup')`), 60).catch(() => {}); await pause(700);
    ok(await evaluate(`!!document.querySelector('.outcome-popup')`), `${tone}: la scheda del risultato è aperta.`); eq(await evaluate('window.__rain.length'), want, `${tone}: ${want ? 'coriandoli' : 'nessun coriandolo'}.`); if (FILM) await screenshot(`${FILM}/esito-${tone}.png`);
    if (want) { await run(`store.save(); dispatchEvent(new Event('resize')); store.setUi?.({}); return 1;`); await pause(400); eq(await evaluate('window.__rain.length'), 1, 'Una pagina ridisegnata non ricomincia.'); }
    await evaluate(`(document.querySelector('[data-outcome-dismiss]')?.click(), true)`); await pause(300); eq(await evaluate(`document.querySelectorAll('.confetti-rain').length`), 0, 'Chiusa la scheda non resta nulla.');
  }
  // the same victory after a reload
  await openCareer(browser); await pause(500); await evaluate('window.__rain = [], true'); await card('p-vittoria', 'win'); await pause(900); eq(await evaluate('window.__rain.length'), 0, 'La stessa vittoria, dopo un ricaricamento, non fa festa di nuovo.'); await evaluate(`(document.querySelector('[data-outcome-dismiss]')?.click(), true)`);
  // every other victory asks with a key of its own: rains once, stops on another page, nothing with less motion
  const ask = (key, once = true) => run(`const el = document.createElement('p'); el.dataset.confetti = '${key}'; ${once ? "el.dataset.confettiOnce = '';" : ''} document.body.append(el); c.cheer(document.body); const on = c.confettiState().running; el.remove(); return on;`);
  for (const key of ['partita-x', 'torneo-x', 'coppa-x']) { eq(await ask(key), true, `${key}: festa.`); await run('c.stopConfetti(); return 1'); eq(await ask(key), false, `${key}: una volta sola.`); }
  eq(await ask('partita-y'), true, 'Una seconda vittoria ha la sua festa.'); await evaluate(`(location.hash = 'carriera', true)`); await pause(400); eq(await evaluate(`document.querySelectorAll('.confetti-rain').length`), 0, 'Un’altra pagina la ferma.');
  eq(await ask('partita-z'), true, 'Festa.'); await pause(5200); eq(await run(`return [c.confettiState().running, document.querySelectorAll('.confetti-rain').length]`), [false, 0], 'Dopo cinque secondi non resta nulla.');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); eq(await ask('partita-calma'), false, 'Con il movimento ridotto nessuna tela.');
}, { language: 'it' });

if (!PART || PART === 'unit') {
  // who won a tournament or a cup, and only they
  const { readFileSync } = await import('node:fs'), social = readFileSync(new URL('../src/ui/mp-social.js', import.meta.url), 'utf8'), clubs = readFileSync(new URL('../src/ui/mp-clubs.js', import.meta.url), 'utf8');
  ok(/t\.status === 'finished' && t\.winner && t\.players\.find\(p => p\.you\)\?\.name === t\.winner\.name \? `<div class="mp-offer" data-confetti="torneo-/.test(social), 'Torneo: solo chi lo ha vinto.'); ok(/K\.data\?\.club\?\.id === c\.winner\.id \? ` data-confetti="coppa-/.test(clubs), 'Coppa dei club: solo il club che l’ha vinta.');
}
console.log(`check-confetti: ${checks} controlli superati.`); process.exit(0);
