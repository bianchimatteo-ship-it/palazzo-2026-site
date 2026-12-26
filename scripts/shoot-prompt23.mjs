// Screenshots of the areas touched by ZIP52 (Multiplayer as a native mode, Persone e liste, Vita del partito), taken from a REAL browser on the local game with synthetic data and the real server code
// (scripts/mp-dev-server.mjs). The same script takes the «prima» and the «dopo», so the pairs are comparable. Usage: node scripts/shoot-prompt23.mjs <prima|dopo> [career,wizard,mpwizard,hub,social,match,people]
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomAvatar } from '../src/core/avatar.js';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser, pause, waitFor } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile.'); process.exit(1); }
const phase = process.argv[2] ?? 'dopo'; const only = (process.argv[3] ?? 'career,wizard,mpwizard,hub,social,match,people').split(',');
const root = new URL('..', import.meta.url).pathname; const out = process.env.SHOTS_OUT ?? `${root}docs/qa/screenshots/prompt23-visual/${phase}/`;
await mkdir(out, { recursive: true });
const manifestFile = `${out}manifest${process.argv[3] ? '-' + process.argv[3].replace(/,/g, '-') : ''}.json`; const manifest = existsSync(manifestFile) ? JSON.parse(await readFile(manifestFile, 'utf8')) : {};
const port = 8700 + Math.floor(Math.random() * 90);
const server = spawn(process.execPath, ['--no-warnings', 'scripts/mp-dev-server.mjs', String(port)], { cwd: root, stdio: 'ignore' });
const SIZES = { 1280: 900, 390: 844, 320: 700, 430: 932, 768: 1024, 1440: 900, 1600: 956 };
const seeded = text => { let n = [...text].reduce((sum, ch) => sum * 33 + ch.charCodeAt(0) >>> 0, 7); return () => (n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32; };   // the same faces at every run
const has = name => only.includes(name);
try {
  await waitFor(() => fetch(`http://127.0.0.1:${port}/api/mp/status`).then(r => r.ok));
  await withBrowser(async b => {
    const { evaluate, send, viewport, goto, screenshot, errors, version } = b;
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: 'giulia', token: 'giulia' })); } catch {}` });
    let lang = 'it', width = 1280, route = '', data = '';
    const shot = async (name, { full = false } = {}) => {
      const id = `${name}-${width}${lang === 'en' ? '-en' : ''}`; const png = `${out}${id}.png`;
      if (full) { const h = await evaluate(`Math.max(document.documentElement.scrollHeight, ...[...document.querySelectorAll('.wizard-main, .wizard-body')].map(e => e.scrollHeight + 160))`); await viewport(width, Math.min(4200, Math.max(SIZES[width], h)), width < 800); await pause(180); }
      await screenshot(png); if (full) { await viewport(width, SIZES[width], width < 800); await pause(60); }
      execFileSync('cwebp', ['-quiet', '-q', '82', png, '-o', `${out}${id}.webp`]); await rm(png);
      manifest[id] = { route, viewport: `${width}×${SIZES[width]}${full ? ' (pagina intera)' : ''}`, lang, data, date: new Date().toISOString().slice(0, 10) };
    };
    const size = async w => { width = w; await viewport(w, SIZES[w], w < 800); await pause(150); };
    const click = sel => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
    const set = (sel, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    let mp = null; const language = async l => { lang = l; await evaluate(`import('/src/core/i18n.js?v=${version}').then(m => m.setLanguage('${l}')).then(() => { document.querySelectorAll('[data-r]').forEach(e => { e.__html = null; }); return true; })`); if (await evaluate(`Boolean(document.querySelector('.mp-shell'))`)) await mp(''); await pause(700); };
    const call = (who, method, path, body) => evaluate(`fetch('/api/mp${path}', { method: ${JSON.stringify(method)}, headers: { 'content-type': 'application/json', authorization: 'Bearer ${who}', 'idempotency-key': Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) }, body: ${body ? JSON.stringify(JSON.stringify(body)) : 'undefined'} }).then(r => r.json())`);
    mp = js => evaluate(`import('/src/ui/multiplayer-page.js?v=${version}').then(async m => { const S = m.__mpState; ${js}; m.__mpDraw(); return true; })`);
    const top = () => evaluate(`(() => { scrollTo(0, 0); document.querySelectorAll('.wizard-main, .wizard-body').forEach(e => { e.scrollTop = 0; }); return true; })()`);
    const settle = async () => { for (let i = 0; i < 6; i++) { const hit = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.offsetParent && /^(Chiudi|Continua|Ho capito)$/.test(b.innerText.trim())); b?.click(); return Boolean(b); })()`); await pause(hit ? 350 : 60); if (!hit) break; } };
    // (a phone draws its own page: the shell is drawn again at the new width, it is not the computer's page made narrower)
    const redraw = () => evaluate(`Boolean(document.querySelector('.mp-shell'))`).then(on => on ? evaluate(`document.querySelectorAll('.mp-shell [data-r="page"]').forEach(e => { e.__html = null; }), true`).then(() => mp('')) : null);
    const both = async (name, opts) => { for (const w of [1280, 390]) { await size(w); await redraw(); await top(); await pause(80); await shot(name, opts); } await size(1280); };
    const wide = async name => { await both(name); await size(390); await shot(`${name}-intero`, { full: true }); await size(1280); };
    const player = (party, first, last, extra = {}) => ({ party, leader: { firstName: first, lastName: last, gender: first === 'Marco' ? 'uomo' : 'donna', avatar: randomAvatar(seeded(first), { gender: first === 'Marco' ? 'uomo' : 'donna' }) }, profile: 'organizzatore', priorities: ['lavoro', 'sanita', 'ambiente'], staff: ['portavoce', 'tesoriere'], lean: 0, ...extra });
    const enterMp = async () => { await goto(); await pause(1200); await click('.menu-multiplayer[data-menu="multiplayer"]'); await waitFor(() => evaluate(`Boolean(document.querySelector('.mp-hub'))`)); await pause(500); };
    await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it', newsPopup: 'off', sceneMotion: 'off', interfaceMotion: 'off' })); localStorage.setItem('politicando.onboarding.v1', JSON.stringify({ account: true, tour: 'done', localStart: true })); true`);

    if (has('wizard')) {
      data = 'nuova carriera sintetica'; route = 'menu › Nuova partita';
      for (const w of [1280, 390]) {
        await size(w); await goto(); await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu=nuova]"))')); await pause(900);
        await click('[data-menu=nuova]'); await waitFor(() => evaluate('Boolean(document.querySelector("[data-wizard-mode=realistica]"))')); await click('[data-wizard-mode="realistica"]'); await click('[data-wizard-begin]');
        await waitFor(() => evaluate('Boolean(document.querySelector("[name=birthDay]"))')); await pause(400);
        for (const [s, v] of [['[name=firstName]', 'Anna'], ['[name=lastName]', 'Bianchi'], ['[name=birthDay]', '12'], ['[name=birthMonth]', '5'], ['[name=birthYear]', '1985']]) await set(s, v);
        await evaluate(`(() => { const s = document.querySelector('select[name=professionChoice], select[name=previousProfession]'); if (s) { s.selectedIndex = 1; s.dispatchEvent(new Event('change', { bubbles: true })); } return true; })()`);
        await shot('carriera-wizard-identita');
        const next = async () => { await click('[data-wizard-action="next"]'); await pause(800); };
        await next(); await set('[data-wizard-region]', 'Toscana'); await pause(700); await set('[data-wizard-municipality-search]', 'Sie'); await pause(700);
        await evaluate(`[...document.querySelectorAll('[data-municipality-code]')].find(e => e.textContent.includes('Siena'))?.click(); true`); await pause(700); await next();
        await click('.level-card'); await pause(400); await next();
        for (let i = 0; i < 3 && !(await evaluate('Boolean(document.querySelector("[data-party-mode]"))')); i++) await next();
        await click('[data-party-mode="existing"]'); await pause(500); await shot('carriera-wizard-partito'); await shot('carriera-wizard-partito-intero', { full: true });
        await click('[data-party-mode="new"]'); await pause(500); await shot('carriera-wizard-nuovo-partito-intero', { full: true });
        await evaluate(`document.querySelector('[data-wizard-action="cancel"]')?.click(); true`);
      }
    }
    if (has('career') || has('people')) {
      await size(1280); await createCareerInPage({ evaluate, version }, { level: 'deputato', weeks: 20, onboarding: true });
      await openCareer({ evaluate, goto, waitFor }); await settle();
      const page = async hash => { await evaluate(`location.hash = '#${hash}'; true`); await pause(1400); await settle(); route = `#${hash}`; };
      if (has('career')) { data = 'carriera sintetica: deputata, 20 settimane'; for (const p of ['panoramica', 'agenda', 'partito', 'elezioni']) { await page(p); await both(`carriera-${p}`); } }
      if (has('people')) {
        data = 'carriera sintetica: deputata, 20 settimane';
        const tab = async (section, id) => { await evaluate(`document.querySelector('[data-section-tab="${section}"][data-section-tab-value="${id}"]')?.click(); true`); await pause(900); };
        const two = async name => { for (const w of [1280, 390]) { await size(w); await top(); await shot(name); await shot(`${name}-intero`, { full: true }); } await size(1280); };
        await page('persone'); await evaluate(`document.querySelector('[data-section-tab-value="liste"]')?.click(); true`); await pause(900); await evaluate(`document.querySelector('[data-list-compose]')?.click(); true`); await pause(900);
        for (const id of ['politici', 'incarichi', 'liste', 'altri']) { await tab('persone', id); await two(id === 'politici' ? 'persone' : `persone-${id}`); }
        await tab('persone', 'incarichi'); await evaluate(`document.querySelector('.ro-choose')?.setAttribute('open', ''); true`); await pause(300); await two('persone-incarico-scelta');
        await evaluate(`document.querySelector('.pp-slot [data-appoint-from]')?.click(); true`); await pause(1200); await two('persone-incarico-nominato');
        await tab('persone', 'politici'); for (const w of [320, 430, 768, 1440, 1600]) { await size(w); await top(); await shot('persone'); }
        await size(1280); await page('partito'); await evaluate(`[...document.querySelectorAll('[data-section-tab]')].find(b => /vita/i.test(b.innerText))?.click(); true`); await pause(900); await two('vita-partito');
        await page('persone');
        await size(1280); await language('en'); for (const id of ['politici', 'incarichi', 'liste', 'altri']) { await tab('persone', id); await both(id === 'politici' ? 'persone' : `persone-${id}`, { full: true }); } await language('it');
      }
    }
    if (has('hub') || has('mpwizard') || has('social') || has('match')) {
      await size(1280); await enterMp(); data = 'account di prova giulia, server locale vuoto'; route = 'menu › Multiplayer';
      if (has('hub')) { await both('mp-hub', { full: true }); await language('en'); await both('mp-hub', { full: true }); await language('it'); for (const w of [320, 430, 768, 1440]) { await size(w); await top(); await shot('mp-hub'); } await size(1280); }
      if (has('mpwizard')) {
        route = 'Multiplayer › Nuova sfida';
        for (const [game, tag] of [['partito', 'pvp'], ['corsa', 'corsa']]) {
          await mp(`S.view = 'home'; S.match = null`); await pause(200); await click(`[data-mp-game="${game}"]`); await waitFor(() => evaluate(`Boolean(document.querySelector('.career-wizard .wizard-chips'))`)); await pause(500);
          const steps = await evaluate(`document.querySelectorAll('.career-wizard .wizard-chips li').length`); data = 'bozza di partita con dati sintetici';
          for (let i = 1; i <= steps; i++) {
            const name = await evaluate(`document.querySelector('.career-wizard .wizard-chips .current b').textContent.toLowerCase()`);
            if (name === 'politico') { await set('[name=firstName]', 'Giulia'); await set('[name=lastName]', 'Ferri'); }
            if (name === 'partito') { await waitFor(() => evaluate(`Boolean(document.querySelector('.career-wizard [data-party-id]'))`)); await pause(400); await wide(`mp-wizard-${tag}-${i}-${name}`);
              await click('[data-party-mode="new"]'); await pause(300); await set('[name=partyName]', 'Aurora Civica'); await set('[name=partyAbbreviation]', 'AUR'); await set('[name=partyDescription]', 'Un movimento civico per scuola, lavoro e trasporti.'); await evaluate(`(() => { const all = [...document.querySelectorAll('.career-wizard [name=partyProgram]')]; for (const box of all) if (document.querySelectorAll('.career-wizard [name=partyProgram]:checked').length < 4 && !box.checked) box.click(); return true; })()`); await pause(200); await wide(`mp-wizard-${tag}-${i}-nuovo-partito`); }
            else { await wide(`mp-wizard-${tag}-${i}-${name}`); }
            if (i < steps) { await click('[data-mpw-next]'); await pause(450); }
          }
          if (game === 'partito') { await language('en'); await both('mp-wizard-pvp-riepilogo'); await click('[data-mp-step="0"]'); await pause(300); await both('mp-wizard-pvp-1-avversario'); await language('it'); }
          await click('[data-mpw-cancel]'); await pause(200);
        }
      }
      if (has('social')) {
        route = 'Multiplayer › Amici'; data = 'nessun amico'; await mp(`S.view = 'friends'`); await pause(900); await both('mp-amici-vuoto', { full: true });
        for (const name of ['marco', 'lucia.verdi', 'pietro']) { await call(name, 'GET', '/hub'); }
        for (const name of ['marco', 'lucia.verdi']) { await call('giulia', 'POST', '/friends/request', { username: name }); await call(name, 'POST', '/friends/respond', { username: 'giulia', accept: true }); }
        await call('pietro', 'POST', '/friends/request', { username: 'giulia' }); await call('marco', 'POST', '/presence', { state: 'online' });
        await mp(`S.view = 'home'`); await click('[data-mp-view="friends"]'); await pause(1500); data = 'due amici, una richiesta ricevuta'; await both('mp-amici', { full: true }); await language('en'); await both('mp-amici', { full: true }); await language('it');
        for (const w of [320, 430, 768, 1440]) { await size(w); await top(); await shot('mp-amici'); } await size(1280);
        for (const [view, name] of [['invites', 'mp-inviti'], ['stats', 'mp-classifiche'], ['tournaments', 'mp-tornei'], ['settings', 'mp-privacy']]) {
          await mp(`S.view = 'home'`); await pause(200); route = `Multiplayer › ${name.slice(3)}`;
          if (view === 'invites') { await click('[data-mp-view="invites"]'); } else await click(`[data-mp-view="${view}"]`);
          await pause(1500); await both(name, { full: true });
          if (view === 'invites' || view === 'stats') { await language('en'); await both(name, { full: true }); await language('it'); }
        }
        const t = await call('giulia', 'POST', '/tournaments', { size: 4, config: { game: 'partito', format: 'async', weeks: 6, asyncHours: 72 }, player: player({ name: 'Aurora Civica', abbr: 'AUR', color: '#2e6b3a' }, 'Giulia', 'Ferri') });
        for (const [who, party] of [['marco', 'Lista Civica Padana'], ['lucia.verdi', 'Alleanza Verde Nord'], ['pietro', 'Patto Civico']]) if (t.code) await call(who, 'POST', '/tournaments/join', { code: t.code, player: player({ name: party, abbr: party.split(' ').map(x => x[0]).join(''), color: '#8a3b2e' }, 'Marco', 'Rossi') });
        await mp(`S.view = 'home'`); await click('[data-mp-view="tournaments"]'); await pause(1200); await click('[data-mp-tour]'); await pause(1200); data = 'torneo a 4, tabellone completo'; await both('mp-torneo-tabellone', { full: true });
      }
      if (has('match')) {
        for (const [game, tag] of [['partito', 'pvp'], ['corsa', 'corsa']]) {
          route = `Multiplayer › partita ${game}`; data = 'partita asincrona fra due account di prova';
          await mp(`S.view = 'home'; S.match = null; S.tab = 'turno'`);
          const made = await call('giulia', 'POST', '/matches', { mode: 'human', visibility: 'private', config: { game, format: 'async', weeks: 12, asyncHours: 72 }, player: player({ name: 'Aurora Civica', abbr: 'AUR', color: '#2e6b3a', logo: { shape: 'cerchio', symbol: 'freccia', secondary: '#ffffff' } }, 'Giulia', 'Ferri') });
          await mp(`S.view = 'match'; S.match = (await (await fetch('/api/mp/matches/${made.id}', { headers: { authorization: 'Bearer giulia' } })).json()).match`); await pause(500); await both(`mp-${tag}-sala`, { full: true });
          await call('marco', 'POST', '/join', { code: made.code, player: player({ name: 'Lista Civica Padana', abbr: 'LCP', color: '#8a3b2e' }, 'Marco', 'Rossi') });
          const load = () => mp(`S.view = 'match'; S.match = (await (await fetch('/api/mp/matches/${made.id}', { headers: { authorization: 'Bearer giulia' } })).json()).match; S.plan = { activities: [], respond: null, focus: null, slate: {}, appoint: null, contrast: null, court: [], reform: false, fee: null, govt: null }`);
          await load(); await pause(400); await both(`mp-${tag}-regole`, { full: true });
          for (const who of ['giulia', 'marco']) await call(who, 'POST', `/matches/${made.id}/confirm-start`, {});
          for (const who of ['giulia', 'marco']) for (let w = 1; w <= (who === 'giulia' ? 3 : 2); w++) { const v = await call(who, 'GET', `/matches/${made.id}`); const acts = (v.match.options?.activities ?? []).slice(w, w + 2).map(a => ({ id: a.id })); await call(who, 'POST', `/matches/${made.id}/turn/confirm`, { week: v.match.week, decisions: { activities: acts, respond: null, focus: null, slate: {}, appoint: null, contrast: null, court: [], reform: false, fee: null, govt: null } }); }
          await load(); await pause(500);
          for (const tab of ['turno', 'classifica', 'trattative', 'partito', 'cronaca']) { await mp(`S.tab = '${tab}'`); await pause(300); await both(`mp-${tag}-${tab}`); await both(`mp-${tag}-${tab}-intero`, { full: true }); }
          await mp(`S.tab = 'turno'`); for (const w of [320, 768, 1440]) { await size(w); await top(); await shot(`mp-${tag}-turno`); } await size(1280);
          if (tag === 'pvp') { await click('[data-mp-abandon]'); await pause(500); await both('mp-dialogo-uscita'); await click('[data-confirm="cancel"]'); await pause(300); }
          await call('marco', 'POST', `/matches/${made.id}/abandon`, {}); await load(); await pause(600); await both(`mp-${tag}-risultato`, { full: true });
        }
      }
    }
    if (errors.length) console.log('ERRORI JS:', errors.slice(0, 5));
  }, { serverPort: port });
} finally { server.kill('SIGKILL'); await writeFile(manifestFile, JSON.stringify(manifest, null, 1)); }
console.log(`${phase}: ${Object.keys(manifest).length} immagini in ${out}`);
