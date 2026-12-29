// The game in progress on the screen, in real Chrome against the REAL Worker (accounts, careers and matches of this file, SQLite in memory): network cut, renewal of the session with its answer lost, refresh,
// page left and opened again, other pages, reconnection. Five independent parts, run together (--part=<name> for one); the evidence of each step — the answer of /api/mp/matches, mp_matches, mp_players, S.matches, the
// entries of «Le mie partite» with their data-mp-open — is written in docs/qa/recupero-partite.json (--save).
// The match (first and second version, against the AI) and the career stay on the screen, in the lists and in the database, with the turns already played.
import { chromeAvailable, createCareerInPage, pause, waitFor as waitLong, withBrowser } from './lib/browser.mjs';
const waitFor = (check, timeout = 9000) => waitLong(check, timeout);
if (!chromeAvailable) { console.log('Partita persa nel browser saltata: Chrome non trovato.'); process.exit(0); }
const PARTS = ['carriera', 'V1 a turni', 'V2 asincrona', 'V2 contro l’AI', 'elenco e sessione'], part = process.argv.find(a => a.startsWith('--part='))?.slice(7) ?? null;
if (!part) {
  const { spawn } = await import('node:child_process'), { writeFileSync } = await import('node:fs');
  const all = await Promise.all(PARTS.map((name, i) => new Promise(done => { let out = ''; const child = spawn(process.execPath, ['--no-warnings', process.argv[1], `--part=${name}`, `--port=${8620 + i * 12 + Math.floor(Math.random() * 11)}`]); child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; }); child.on('close', code => done({ name, code, out })); })));
  const proof = {}; let bad = 0, good = 0; for (const { name, code, out } of all) { const lines = out.split('\n'), e = lines.find(l => l.startsWith('PROVE ')); if (e) proof[name] = JSON.parse(e.slice(6)); good += Number(/: (\d+) controlli superati/.exec(out)?.[1] ?? 0); if (code) bad++; console.log(lines.filter(l => l && !l.startsWith('PROVE ')).slice(code ? 0 : -1).join('\n')); }
  if (process.argv.includes('--save') && !bad) writeFileSync(new URL('../docs/qa/recupero-partite.json', import.meta.url), `${JSON.stringify(proof, null, 1)}\n`);
  console.log(`Partita persa nel browser, in tutto: ${good} controlli superati, ${bad} parti fallite.`); process.exit(bad ? 1 : 0);
}
const port = Number(process.argv.find(a => a.startsWith('--port='))?.slice(7) ?? 8620);
globalThis.location = new URL(`http://127.0.0.1:${port}/`);
const client = await import('../src/data/repositories/account-sync.js');
const { startLocalWorker } = await import('./lib/local-worker.mjs');
const { samplePlayer, sampleConfig } = await import('./lib/mp-harness.mjs');
const local = await startLocalWorker({ port }); local.env.MULTIPLAYER_ENABLED = '1';
let passed = 0; const failures = []; const ok = (cond, label) => { if (cond) passed++; else { failures.push(label); console.log('- ' + label); } };
const api = async (method, path, { token = null, body = null } = {}) => { const r = await local.worker.fetch(new Request(local.origin + path, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }), local.env); return { status: r.status, data: await r.json() }; };
const register = async name => (await api('POST', '/api/account/register', { body: { username: name, proof: await client.passwordProof(name, 'password-di-prova') } })).data.token;
const anna = await register('persa.anna'), bruno = await register('persa.bruno');
const v2 = { game: 'partito', format: 'async', weeks: 12, asyncHours: 72 };
async function begin(config, mode) {
  const made = (await api('POST', '/api/mp/matches', { token: anna, body: { config, player: samplePlayer('Partito Anna'), mode, aiLevel: 'medio' } })).data;
  if (mode === 'human') await api('POST', '/api/mp/join', { token: bruno, body: { code: made.code, player: samplePlayer('Partito Bruno', { profile: 'comunicatore', lean: 0.3 }) } });
  await api('POST', `/api/mp/matches/${made.id}/confirm-start`, { token: anna, body: {} }); if (mode === 'human') await api('POST', `/api/mp/matches/${made.id}/confirm-start`, { token: bruno, body: {} });
  return made.id;
}
const matches = { 'V1 a turni': await begin(sampleConfig(), 'human'), 'V2 asincrona': await begin(v2, 'human'), 'V2 contro l’AI': await begin(v2, 'ai') }, proof = [];
const db = (sql, ...args) => local.sqlite.prepare(sql).all(...args);
const saved = id => JSON.stringify([db('SELECT status, week, winner_seat FROM mp_matches WHERE id = ?', id), db('SELECT seat, week, played, history FROM mp_tracks WHERE match_id = ? ORDER BY seat', id), db("SELECT week, seat, decisions FROM mp_turns WHERE match_id = ? AND status = 'confirmed' ORDER BY week, seat", id)]);
try {
  await withBrowser(async ({ evaluate, send, goto, errors, version }) => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__cut = ''; { const real = window.fetch; window.fetch = async (url, options = {}) => { const path = String(url); if (window.__cut === 'all' && path.includes('/api/')) throw new TypeError('offline'); const answer = await real(url, options); if (window.__cut === 'renew' && path.endsWith('/session/renew')) { window.__lost = (window.__lost ?? 0) + 1; throw new TypeError('network lost'); } return answer; }; }
      try { if (sessionStorage.getItem('cut')) window.__cut = sessionStorage.getItem('cut'); } catch {}` });
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    const has = sel => evaluate(`!!document.querySelector(${JSON.stringify(sel)})`), click = sel => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e?.click(); return !!e; })()`), text = sel => evaluate(`document.querySelector(${JSON.stringify(sel)})?.innerText ?? ''`);
    const signed = () => evaluate(`JSON.parse(localStorage.getItem('politicando.account.v1') || 'null')?.username ?? null`), cut = value => evaluate(`(window.__cut = ${JSON.stringify(value)}, sessionStorage.setItem('cut', ${JSON.stringify(value)}), true)`);
    const age = async () => { const old = new Date(Date.now() - 8 * 86_400_000).toISOString(); local.sqlite.prepare('UPDATE sessions SET created_at = ?').run(old); await evaluate(`(() => { const r = JSON.parse(localStorage.getItem('politicando.account.v1')); r.since = ${JSON.stringify(old)}; localStorage.setItem('politicando.account.v1', JSON.stringify(r)); return true; })()`); };
    const hub = async () => { await waitFor(() => has('[data-menu="multiplayer"]')); await click('[data-menu="multiplayer"]'); await waitFor(() => has('.mp-hub')); await click('.mp-shell [data-mp-view="games"]'); await waitFor(() => has('[data-mp-games]')); };
    const inHub = id => waitFor(() => has(`.mp-match [data-mp-open="${id}"]`), 9000).then(() => true, () => false);
    const openIt = async id => { await waitFor(() => has(`[data-mp-open="${id}"]`)); await click(`[data-mp-open="${id}"]`); await waitFor(() => has('[data-mp-confirm]')); };
    const state = expression => evaluate(`import('/src/ui/mp-state.js?v=${version}').then(({ S }) => (${expression}))`);
    // what the server answers, what is in the database, what the page holds and what it shows, at one moment
    const record = async (when, id) => { const answer = await api('GET', '/api/mp/matches', { token: (await evaluate(`JSON.parse(localStorage.getItem('politicando.account.v1') || 'null')?.token ?? null`)) ?? anna }), row = db('SELECT id, status, week, revision FROM mp_matches WHERE id = ?', id)[0], mine = (answer.data.matches ?? []).find(m => m.id === id);
      const step = { quando: when, match: id, api: { http: answer.status, partite: (answer.data.matches ?? []).map(m => m.id), stato: mine?.status ?? null, settimana: mine?.week ?? null }, mp_matches: row, mp_players: db('SELECT seat, kind, user_id IS NOT NULL AS collegato, start_confirmed FROM mp_players WHERE match_id = ? ORDER BY seat', id), S_matches: await state('S.matches.map(m => ({ id: m.id, status: m.status, week: m.week }))'), pagina: await evaluate(`[...document.querySelectorAll('.mp-root .mp-match[data-status]')].map(e => ({ stato: e.dataset.status, apri: e.querySelector('[data-mp-open]')?.dataset.mpOpen ?? null, testo: e.querySelector('strong')?.innerText }))`) };
      proof.push(step); ok(step.api.http === 200 && step.api.partite.includes(id) && step.mp_players.length === 2 && step.S_matches.some(m => m.id === id && m.status === row.status) && step.pagina.some(p => p.apri === id), `${when}: server, database, stato della pagina ed elenco dicono la stessa partita`); };
    const weekOf = id => Number(JSON.parse(saved(id))[1].find(t => t.seat === 'A')?.week ?? JSON.parse(saved(id))[0][0].week);

    const career = () => evaluate(`import('/src/core/store.js?v=${version}').then(({ store }) => { const s = store.getState(); return store.hasCareer() ? s.career.id + ':' + s.game.week.index : null; })`);
    // ---------- the career, played while signed in ----------
    await evaluate(`(localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'persa.anna', token: ${JSON.stringify(anna)}, since: new Date().toISOString(), vault: 'local' })), true)`);
    if (part === 'carriera') { await goto(); await createCareerInPage({ evaluate, version }, { weeks: 2, name: ['Anna', 'Prova'] });
    const playing = await career();
    await age(); await evaluate(`(sessionStorage.setItem('cut', 'renew'), true)`); await goto(); await waitFor(() => evaluate('window.__lost > 0'), 15000);
    ok(true, 'carriera: il rinnovo della sessione è partito e la sua risposta è andata persa');
    await waitFor(() => has('[data-menu="continua"]')); await click('[data-menu="continua"]'); await waitFor(() => has('.page-wrap')).catch(async e => { console.log('DBG', await evaluate(`document.body.innerText.slice(0,900) + '|' + [...document.querySelectorAll('#app > *, [role=dialog]')].map(x => x.className)`)); throw e; }); await cut('');
    await evaluate(`import('/src/data/repositories/account-sync.js?v=${version}').then(m => m.listCloudSaves()).then(() => true, () => false)`); await pause(500);
    ok(await career() === playing && await has('.page-wrap') && await signed() === 'persa.anna', `carriera: la partita resta sullo schermo e il giocatore collegato (${playing})`);
    await cut('all'); await evaluate(`import('/src/core/store.js?v=${version}').then(({ store }) => { store.advanceTurn(1); return store.save(); }).then(() => true)`); const later = await career();
    await goto(); await waitFor(() => has('[data-menu="continua"]')); ok(await career() === later && later !== playing, `carriera: senza rete la settimana giocata è salvata e si ritrova dopo il ricaricamento (${later})`); await cut(''); } else await goto();

    // ---------- the matches ----------
    for (const [name, id] of Object.entries(matches).filter(([name]) => name === part)) {
      await goto(); await hub(); ok(await inHub(id), `${name}: la partita è nell’elenco`); await record('all’apertura', id);
      await openIt(id); const at = weekOf(id);
      // the turn is confirmed, the answer is lost, the same button is pressed again
      await evaluate(`(() => { const real = window.fetch; let first = true; window.fetch = async (url, options) => { const r = await real(url, options); if (first && String(url).endsWith('/turn/confirm')) { first = false; throw new TypeError('network lost'); } return r; }; return true; })()`);
      await click('[data-mp-confirm]'); await waitFor(() => has('.mp-error, [role="alertdialog"], .confirm-dialog'), 4000).catch(() => {}); if (await has('[data-confirm="ok"]')) { await click('[data-confirm="ok"]'); await waitFor(() => has('.mp-error'), 4000).catch(() => {}); }
      const once = saved(id); ok(db("SELECT 1 FROM mp_turns WHERE match_id = ? AND seat = 'A' AND week = ? AND status = 'confirmed'", id, at).length === 1, `${name}: il turno confermato è sul server anche se la risposta è andata persa`);
      await evaluate(`import('/src/core/mp-client.js?v=${version}').then(m => m.mpCall('POST', '/matches/${id}/turn/confirm', { week: ${at}, decisions: { activities: [] } }, { key: 'turn-${id}-${at}' })).then(() => true, () => false)`);
      ok(saved(id) === once, `${name}: ripetere la conferma non gioca un altro turno`);
      await pause(3500); await waitFor(async () => await state(`S.match?.id === '${id}' && S.match.week`) === weekOf(id), 9000).catch(() => {});
      ok(await state(`S.match?.id === '${id}' && S.match.week`) === weekOf(id), `${name}: la pagina si riallinea da sola alla settimana del server (${weekOf(id)})`);
      // the network goes away while the match is open: other pages, then back
      await cut('all'); await click('.mp-shell [data-mp-view="friends"]'); await pause(300); await click('.mp-shell [data-mp-view="games"]'); await pause(700);
      ok(await has(`.mp-match [data-mp-open="${id}"]`) && !/Nessuna partita in corso/.test(await text('.mp-root')), `${name}: senza rete, cambiando schermata, la partita resta nell’elenco`); await record('senza rete, cambiando pagina', id);
      await cut(''); await openIt(id).catch(() => {}); ok(await state(`S.match?.id`) === id, `${name}: tornata la rete si riapre`);
      // the session is renewed while the match is open
      await age(); const renewed = await evaluate(`import('/src/data/repositories/account-sync.js?v=${version}').then(m => m.renewSession()).then(r => r.renewed === true)`); await pause(4000);
      ok(renewed && await state(`S.match?.id`) === id && await has('.mp-shell') && !await has('.mp-skeleton'), `${name}: il rinnovo della sessione non chiude la partita aperta`);
      const before = saved(id);
      await goto(); await hub(); ok(await inHub(id), `${name}: dopo il ricaricamento è nell’elenco`); await record('dopo il rinnovo della sessione e il ricaricamento', id);
      await send('Page.navigate', { url: 'about:blank' }); await pause(400); await goto(); await hub(); await inHub(id); await record('chiusa la pagina e riaperta', id); await openIt(id);
      ok(saved(id) === before && await state(`S.match?.week`) === weekOf(id), `${name}: chiusa la pagina e riaperta, turni e settimana sono quelli salvati`);
    }
    if (part === 'elenco e sessione') {
    // the lists never read: it is said, not «no match»
    await goto(); await createCareerInPage({ evaluate, version }, { weeks: 2, name: ['Anna', 'Prova'] }); const later = await career();
    await evaluate(`(sessionStorage.setItem('cut', ''), true)`); await goto();
    await evaluate(`(() => { const real = window.fetch; window.__fail = true; window.fetch = (url, options) => window.__fail && String(url).endsWith('/api/mp/matches') ? Promise.reject(new TypeError('offline')) : real(url, options); return true; })()`);
    await hub(); await waitFor(async () => /Non riesco a leggere le tue partite/.test(await text('.mp-root')), 9000).catch(() => {});
    ok(/nulla è andato perso/.test(await text('.mp-root')) && !/Nessuna partita in corso/.test(await text('.mp-root')), 'elenco non letto: è detto, non «Nessuna partita in corso»');
    await evaluate('(window.__fail = false, true)'); await click('[data-mp-retry]'); ok(await inHub(matches['V2 asincrona']), 'elenco non letto: con «Riprova» le partite tornano');
    // a session that is really over: the career is put away, and the start says where it is
    local.sqlite.prepare('DELETE FROM sessions').run(); await evaluate(`import('/src/data/repositories/account-sync.js?v=${version}').then(m => m.listCloudSaves()).then(() => true, () => false)`); await pause(1200); await goto(); await waitFor(() => has('[data-menu="account"]'));
    ok(await has('[data-protected-home]') && /al sicuro/.test(await text('[data-protected-home]')), 'sessione finita davvero: il menu dice che le carriere sono al sicuro e come ritrovarle');
    const again = await evaluate(`import('/src/data/repositories/account-sync.js?v=${version}').then(m => m.login('persa.anna', 'password-di-prova')).then(() => true, e => e.message)`); await goto(); await waitFor(() => has('[data-menu="continua"]'), 9000).catch(() => {});
    ok(again === true && await career() === later, `sessione finita davvero: dopo l’accesso la carriera è quella di prima (${await career()})`); await hub(); ok(await inHub(matches['V2 asincrona']), 'e anche le partite'); await record('dopo un nuovo accesso', matches['V2 asincrona']);
    }
    ok(errors.length === 0, `nessun errore non gestito (${errors.slice(0, 2).join(' | ').slice(0, 200)})`);
  }, { serverPort: port, language: 'it' });
} finally { await local.close(); }
console.log(`PROVE ${JSON.stringify(proof)}`); console.log(`Partita persa nel browser, ${part}: ${passed} controlli superati, ${failures.length} falliti.`);
process.exit(failures.length ? 1 : 0);
