// A MULTIPLAYER CAREER in a real browser, on the REAL handler and engine: the page is entered from the Multiplayer, every page of the career opens inside the match, what one does is accepted by the server without a
// correction (the career of the browser and the one of the server are the same), the week is closed by the server, a reload finds everything, the rival sees only public facts. [--shots=folder]
import { chromeAvailable, pause, waitFor, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: NON ESEGUITO.'); process.exit(0); }
const OUT = process.argv.find(item => item.startsWith('--shots='))?.slice(8), port = 8300 + Math.floor(Math.random() * 90);
process.argv[2] = String(port); await import('./mp-dev-server.mjs');
let passed = 0; const failures = [], ok = (cond, label, extra = '') => { if (cond) passed++; else { failures.push(label); console.log(`FAIL ${label} ${extra}`); } };
const P = '/careers', api = (who, method, path, body) => fetch(`http://127.0.0.1:${port}/api/mp${path}`, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${who}`, 'idempotency-key': Math.random().toString(36).slice(2).padEnd(12, 'x') }, body: body ? JSON.stringify(body) : undefined }).then(r => r.json());
const draftOf = (firstName, region, municipality, code, province) => ({ firstName, lastName: 'Prova', birthDate: '1980-05-05', gender: 'donna', region, municipality, municipalityCode: code, provinceCode: province, provinceName: municipality, provinceType: 'Provincia', previousProfession: 'Insegnante', partyMode: 'existing', partyId: 'party-registro-p1-2017-41-ir', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 }, initialLevel: 'comunale' });
await waitFor(() => fetch(`http://127.0.0.1:${port}/api/mp/status`).then(r => r.ok));
const made = await api('marco', 'POST', P, { config: { game: 'carriera', weeks: 26 }, draft: draftOf('Marco', 'Lombardia', 'Bergamo', '016024', '016') }), code = made.room.code;
const joined = await api('giulia', 'POST', `${P}/join`, { code, draft: draftOf('Giulia', 'Toscana', 'Siena', '052032', '052') }), id = joined.room.id; ok(joined.room.status === 'running', 'la partita comincia');
const PAGES = ['panoramica', 'carriera', 'calendario', 'eventi', 'vita', 'multiplayer', 'partito', 'persone', 'finanze', 'partiti-lista', 'elezioni', 'risultati', 'sondaggi', 'parlamento', 'governo', 'quirinale', 'leggi', 'attuazione', 'iniziative', 'referendum', 'territori', 'paese', 'societa', 'diplomazia', 'notizie', 'politici', 'archivio', 'cruscotto', 'profilo', 'impostazioni', 'trattative', 'social'];
try {
  await withBrowser(async ({ evaluate, send, viewport, goto, screenshot, errors }) => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'giulia', token: 'giulia' })); } catch {}; window.__fix = []; const real = window.fetch; window.fetch = async (u, o = {}) => { const r = await real(u, o); if (String(u).includes('/commands')) { const a = await r.clone().json().catch(() => ({})); let diff = []; if (a.save && !a.weeks) { const v = document.querySelector('script[type=module]').src.split('v=')[1], [m, d] = await Promise.all([import('/src/core/store.js?v=' + v), import('/src/core/sealed-run.js?v=' + v)]); diff = d.differences(m.store.getState(), a.save).slice(0, 12); } window.__fix.push({ diff, s: r.status, c: a.code ?? null, w: a.weeks ?? 0, save: Boolean(a.save), bad: (a.results ?? []).filter(x => !x.ok), n: JSON.parse(o.body).commands.map(x => x.name).join() }); } return r; };` });
    const has = sel => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`), click = sel => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`), shot = async name => { if (OUT) await screenshot(`${OUT}/${name}.png`); };
    const calls = () => evaluate('window.__fix'), wait = (test, ms = 9000) => waitFor(test, ms).then(() => true, () => false);
    await viewport(1280, 900, false); await goto(); await waitFor(() => has('[data-menu="multiplayer"]')); await click('[data-menu="multiplayer"]');
    ok(await wait(() => has(`[data-mc-enter="${id}"]`)), 'la partita è nella pagina del Multiplayer'); await pause(500); await shot('mp-hub-1280');
    await evaluate(`localStorage.setItem('politicando.prova', 'resta')`); await click(`[data-mc-enter="${id}"]`);
    ok(await wait(() => has('.mc-bar'), 20000) && await wait(() => has('.hqc, .home-section-heading')), 'la carriera della partita si apre'); await pause(900); await shot('mp-home-1280');
    // ---- every page
    for (const page of PAGES) {
      const before = errors.length; await evaluate(`location.hash = ${JSON.stringify(page)}`); await wait(() => evaluate(`document.querySelector('.page-wrap')?.innerText.length > 60 && !/Carico la pagina/.test(document.querySelector('.page-wrap').innerText)`), 6000); await pause(120);
      const text = await evaluate(`document.querySelector('.page-wrap')?.innerText ?? ''`); ok(text.length > 60 && errors.length === before, `pagina ${page}`, `${text.length} ${errors.at(-1)?.slice(0, 200) ?? ''}`);
      ok(!/undefined|\[object|NaN/.test(text), `pagina ${page}: nessun dato rotto`); if (['multiplayer', 'partito', 'elezioni'].includes(page)) await shot(`mp-${page}-1280`);
    }
    await pause(900); let log = await calls(); ok(log.every(x => x.s === 200 && !x.save), 'aprire le pagine non sposta la carriera dal server', JSON.stringify(log).slice(0, 600));
    // ---- actions, then the week
    await evaluate(`location.hash = 'panoramica'`); await pause(500);
    const did = await evaluate(`(async () => { const v = document.querySelector('script[type=module]').src.split('v=')[1], { store } = await import('/src/core/store.js?v=' + v), out = []; const go = (n, ...a) => { try { store[n](...a); out.push(n); } catch (e) { out.push(n + ': ' + e.message); } }; go('performWeeklyActivity', 'ascolto'); go('performWeeklyActivity', 'associazioni'); go('declareAmbition', 'sindaco'); go('performWeeklyActivity', 'social'); const a = store.getState().game.inbox?.find(x => x.choices?.length && !x.resolved); if (a) go('resolveAgendaItem', a.id, a.choices[0].id); return out; })()`);
    await pause(1500); log = await calls(); ok(log.length && log.every(x => x.s === 200 && !x.save && !x.bad.length), 'ciò che si fa è uguale nel browser e sul server', JSON.stringify([did, log]).slice(0, 900));
    const money = await evaluate(`document.querySelector('.page-wrap').innerText.slice(0, 1200)`);
    await click('[data-action="advance"]'); ok(await wait(async () => (await calls()).some(x => x.w === 1), 9000), 'il server chiude la settimana', JSON.stringify((await calls()).slice(-2))); await pause(900); await shot('mp-settimana-1280');
    ok(await evaluate(`/Settimana 2 di 26/.test(document.querySelector('.mc-bar').innerText)`), 'la barra segna la nuova settimana', await evaluate(`document.querySelector('.mc-bar').innerText`));
    await goto(); ok(await wait(() => evaluate(`/Settimana 2 di 26/.test(document.querySelector('.mc-bar')?.innerText ?? '')`), 20000), 'dopo aver ricaricato la partita è al suo posto');
    // ---- the rival
    await api('marco', 'POST', `${P}/${id}/pact`, { kind: 'agenda-comune' }); await api('marco', 'POST', `${P}/${id}/debate`, { topic: 'lavoro' });
    await evaluate(`import('/src/core/mp-career-client.js?v=' + document.querySelector('script[type=module]').src.split('v=')[1]).then(m => m.refresh())`); await evaluate(`location.hash = 'multiplayer'`); await wait(() => has('politicando-match .mc-tabs')); await click('[data-mc-tab="rapporti"]'); await pause(300);
    ok(await click('[data-mc-answer="accetta"]'), 'la proposta si può accettare'); await pause(700); ok(await evaluate(`/In corso/.test(document.querySelector('politicando-match').innerText)`), 'l’accordo è in corso');
    await click('[data-mc-tab="dibattito"]'); await pause(200); await click('[data-mc-debate-answer="si"]'); ok(await wait(() => has('[data-mc-say]')), 'il dibattito si apre'); await shot('mp-dibattito-1280'); await click('[data-mc-say]'); await pause(600); ok(await evaluate(`/resta coperta/.test(document.querySelector('politicando-match').innerText)`), 'la risposta resta coperta');
    ok(await evaluate(`localStorage.getItem('politicando.prova') === 'resta' && !Object.keys(localStorage).some(k => /politicando\\.(save|career)/.test(k) && /mc-/.test(localStorage.getItem(k) ?? ''))`), 'niente della partita resta nei salvataggi del dispositivo');
    // ---- widths
    for (const w of [320, 390, 768, 1920]) { await viewport(w, w < 800 ? 780 : 1000, w < 800); for (const tab of ['confronto', 'dibattito', 'regole']) { await click(`[data-mc-tab="${tab}"]`); await pause(200); const over = await evaluate('document.documentElement.scrollWidth - innerWidth'); ok(over <= 1, `${w}: ${tab} senza scorrimento laterale`, String(over)); } await click('[data-mc-tab="confronto"]'); await evaluate('scrollTo(0,0)'); await pause(250); await shot(`mp-sfida-${w}`); }
    await viewport(1280, 900, false); await click('[data-mc-go="exit"]'); ok(await wait(() => has('.mp-host, politicando-multiplayer'), 15000) && !await has('.mc-bar'), 'uscendo si torna al Multiplayer');
    ok(errors.length === 0, 'nessun errore nella pagina', errors.slice(0, 3).join(' | ').slice(0, 600));
  }, { serverPort: port, language: 'it', voter: false, night: true });
} catch (error) { failures.push(error.message); console.log('ERR', error.stack?.slice(0, 500)); }
console.log(`check-mp-career-ui: ${passed} superati, ${failures.length} falliti`); process.exit(failures.length ? 1 : 0);
