// Responsive audit in a real browser (headless Chrome over the DevTools protocol): every section and internal tab at
// phone, tablet and desktop width. A page must never scroll sideways, no element may stick out of the screen (unless
// it lives in a container that scrolls on purpose), no content may be hidden by overflow:hidden and no text may be cut
// with an ellipsis. When Chrome is not installed the audit is skipped with a message.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(path => path && existsSync(path));
if (!CHROME) { console.log('Controllo responsive saltato: Chrome non trovato (imposta CHROME_PATH per eseguirlo).'); process.exit(0); }
const PORT = 4187 + Math.floor(Math.random() * 400);
const DEBUG = 9300 + Math.floor(Math.random() * 400);
const root = fileURLToPath(new URL('..', import.meta.url));
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const waitFor = async (check, timeout = 20000) => { const start = Date.now(); for (;;) { try { const value = await check(); if (value) return value; } catch { /* not yet */ } if (Date.now() - start > timeout) throw new Error('Tempo scaduto'); await pause(150); } };

const server = spawn(process.execPath, ['server.mjs'], { cwd: root, env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const profile = await mkdtemp(join(tmpdir(), 'politicando-responsive-'));
// Chrome refuses to start its sandbox as root (containers, CI): there it runs without it.
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--mute-audio', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
const cleanup = async () => { chrome.kill('SIGKILL'); server.kill('SIGKILL'); await pause(200); await rm(profile, { recursive: true, force: true }).catch(() => {}); };

let exitCode = 0;
try {
  await waitFor(() => fetch(`http://127.0.0.1:${PORT}/index.html`).then(response => response.ok));
  const target = await waitFor(async () => (await (await fetch(`http://127.0.0.1:${DEBUG}/json/list`)).json()).find(item => item.type === 'page'));
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = message => { const data = JSON.parse(message.data); if (data.id && pending.has(data.id)) { const { resolve, reject } = pending.get(data.id); pending.delete(data.id); data.error ? reject(new Error(data.error.message)) : resolve(data.result); } };
  const send = (method, params = {}) => new Promise((resolve, reject) => { const key = ++id; pending.set(key, { resolve, reject }); socket.send(JSON.stringify({ id: key, method, params })); });
  const evaluate = async expression => { const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text); return result.result.value; };
  const viewport = (width, height, mobile) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  const base = `http://127.0.0.1:${PORT}/`;
  await send('Page.enable');
  await send('Runtime.enable');
  // (a vote of an assembly where the player sits waits for the player's own ballot: the tour that closes weeks through the store has a test voter, as the other browser tests do)
  await send('Page.addScriptToEvaluateOnNewDocument', { source: 'globalThis.__testVoter = true;' });
  await viewport(1280, 800, false);
  await send('Page.navigate', { url: base });
  await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu], .main-menu, .language-gate"))'));
  // A parliamentary career created through the game's own store (no account, nothing leaves the browser).
  const version = await evaluate('document.querySelector("script[type=module]").src.split("v=")[1]');
  await evaluate(`(async () => {
    localStorage.setItem('politicando.settings.v1', JSON.stringify({ language: 'it' }));
    localStorage.setItem('politicando.onboarding.v1', JSON.stringify({ account: true, tour: 'done', localStart: true }));
    const { store } = await import('/src/core/store.js?v=${version}');
    const real = await import('/src/data/repositories/real-data.js?v=${version}');
    await real.loadRealDatabase();
    await real.loadRealCollections(['parties', 'politicalMovements', 'parliamentaryGroups']);
    const party = real.realDatabase.parties.find(item => item.id === 'party-registro-p1-2017-41-ir');
    store.createCareer({ firstName: 'Prova', lastName: 'Responsive', birthDate: '1980-05-05', gender: 'donna', region: 'Toscana', municipality: 'Siena', municipalityCode: '052032', provinceCode: '052', provinceName: 'Siena', provinceType: 'Provincia', previousProfession: 'Insegnante', initialLevel: 'deputato', partyMode: 'existing', partyId: party.id, parliamentStartMode: 'real-context', parliamentaryGroupId: 'cam-xix-03', policyPositions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 } }, real.realDatabase.parties, real.realDatabase.parliamentaryGroups);
    return true;
  })()`);
  await send('Page.navigate', { url: base });
  await waitFor(() => evaluate('Boolean(document.querySelector("[data-menu=continua]"))'));
  await evaluate('document.querySelector("[data-menu=continua]").click(), true');
  await waitFor(() => evaluate('Boolean(document.querySelector(".page-wrap"))'));

  // What is audited: every section, and every internal tab of the redesigned ones.
  const views = [
    ['panoramica'], ['profilo'], ['territori'], ['finanze'], ['governo'], ['leggi'], ['notizie'], ['archivio'], ['impostazioni'],
    // Sondaggi e media is the observatory: every one of its views, and the institutes, are audited too.
    ['sondaggi'], ...[['osservatorio', 'quadro'], ['osservatorio', 'istituti'], ['osservatorio-istituto', 'b'], ['osservatorio-istituto', 'confronto'], ['osservatorio', 'segmenti'], ['osservatorio', 'territori'], ['osservatorio', 'forze'], ['osservatorio', 'candidati'], ['osservatorio', 'flussi']].map(([section, tab]) => ['sondaggi', section, tab]),
    ...['panoramica', 'nazionali', 'quirinale', 'candidatura', 'campagna', 'avversari', 'risultati', 'storico'].map(tab => ['elezioni', 'elezioni', tab]),
    ...['percorso', 'progressione', 'incarichi', 'cronologia', 'obiettivi'].map(tab => ['carriera', 'carriera', tab]),
    ...['panoramica', 'ruoli', 'organizzazione', 'vita', 'territorio', 'storico'].map(tab => ['partito', 'partito', tab]),
    ...['settimana', 'calendario', 'attivita', 'registro'].map(tab => ['calendario', 'agenda', tab]),
    ['parlamento'], ['parlamento', 'hemi', 'commissione'], ['parlamento', 'hemi', 'senato'],
    // The newsroom (paper, radio, the rest), the Government desk with the projects, the Laws page with its folds open, and the Admin area.
    ...['giornale', 'radio', 'tutto', 'testate', 'diario'].map(tab => ['notizie', 'news', tab]),
    ['leggi', 'leggi-aperte'], ['amministrazione', 'hash']
  ];
  const audit = `(() => {
    const vw = document.documentElement.clientWidth;
    const issues = [];
    const over = document.documentElement.scrollWidth - vw;
    if (over > 1) issues.push({ kind: 'pagina', el: 'html', detail: 'scorrimento orizzontale di ' + over + ' px' });
    const describe = el => el.tagName.toLowerCase() + [...el.classList].slice(0, 3).map(name => '.' + name).join('');
    const scrolls = el => { for (let node = el.parentElement; node; node = node.parentElement) { const style = getComputedStyle(node); if (/(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth + 1) return true; } return false; };
    const decorative = el => Boolean(el.closest('[aria-hidden="true"], svg, .illustration, canvas, .visually-hidden, .viz-tip'));
    for (const el of document.querySelectorAll('.app-shell *')) {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || decorative(el)) continue;
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      if ((box.right > vw + 1 || box.left < -1) && style.position !== 'fixed' && !scrolls(el)) issues.push({ kind: 'fuori schermo', el: describe(el), detail: Math.round(box.left) + '…' + Math.round(box.right) + ' su ' + vw });
      if (el.matches('.topbar-title > strong, .topbar-title > span:not(.topbar-brands)') && vw >= 1100) continue;   // on a computer the bar is one row and a long title is cut with an ellipsis on purpose
      const text = el.textContent.trim();
      if (!text || el.tagName === 'SELECT' || el.tagName === 'OPTION') continue;
      if (el.offsetWidth <= 1 && el.offsetHeight <= 1 && style.clipPath !== 'none') continue;   // written only for screen readers (the title above already says it)
      if (/(hidden|clip)/.test(style.overflowX + style.overflowY) && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)) {
        // A long list folded on a phone (ui/mobile-fold.js) is cut on purpose, but only under a contract: the command that opens it follows it, is on the page and says how many items it hides (the real count of the list),
        // it is a real button that reports its state, and nothing sideways is cut. A list that breaks the contract is still reported.
        if (el.matches('.fold-list.is-capped')) {
          const button = el.nextElementSibling;
          const count = Number(button?.textContent?.match(/[(]([0-9]+)[)]/)?.[1]);
          const ok = button?.matches('button[data-fold-list]') && button.getBoundingClientRect().height > 0 && getComputedStyle(button).display !== 'none' && button.getAttribute('aria-expanded') === 'false' && count === el.children.length && el.scrollWidth <= el.clientWidth + 2;
          if (ok) continue;
          issues.push({ kind: 'lista ripiegata senza comando valido', el: describe(el), detail: text.slice(0, 50) }); continue;
        }
        // The summary of an article on a phone is two lines on purpose (the whole text is one tap away): accepted only with the ellipsis of the clamp and the button that opens the article in the same card
        if (el.matches('.news-summary') && Number(style.webkitLineClamp) >= 2 && el.closest('.news-card')?.querySelector('button, [data-article], summary, a')) continue;
        issues.push({ kind: 'nascosto', el: describe(el), detail: text.slice(0, 50) });
      }
      if (style.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) issues.push({ kind: 'troncato', el: describe(el), detail: text.slice(0, 50) });
    }
    const seen = new Set();
    return issues.filter(item => { const key = item.kind + item.el; if (seen.has(key)) return false; seen.add(key); return true; });
  })()`;
  const open = async ([page, section, tab]) => {
    await evaluate(`(async () => {
      const go = document.querySelector('[data-nav="${page}"]');
      if (go && !location.hash.endsWith('${page}')) { go.click(); await new Promise(resolve => setTimeout(resolve, 700)); }
      ${section === 'hemi' ? `
      ${tab === 'senato' ? 'document.querySelector("[data-hemi-chamber=senato]")?.click();' : ''}
      ${tab === 'commissione' ? 'const select = document.querySelector("[data-hemi-filter=committee]"); if (select && select.options.length > 1) { select.value = select.options[1].value; select.dispatchEvent(new Event("change", { bubbles: true })); } await new Promise(resolve => setTimeout(resolve, 300)); document.querySelector(".hemi-members button")?.click();' : ''}` : section ? `document.querySelector('[data-section-tab="${section}"][data-section-tab-value="${tab}"]')?.click();` : ''}
      ${section === 'news' ? `document.querySelector('[data-news-filter="${tab}"]')?.click();` : ''}
      ${section === 'leggi-aperte' ? `for (const fold of document.querySelectorAll('.law-fold, .bill-archive')) fold.open = true;` : ''}
      ${section === 'hash' ? `location.hash = '${page}'; await new Promise(resolve => setTimeout(resolve, 900));` : ''}
      await new Promise(resolve => setTimeout(resolve, 450));
      // The Home keeps its details folded: they are opened here so that their content is audited too.
      if ('${page}' === 'panoramica') { for (const drawer of document.querySelectorAll('.hqc-drawer')) drawer.open = true; await new Promise(resolve => setTimeout(resolve, 250)); }
      return true;
    })()`);
  };
  const overlays = [
    ['menu principale', 'document.querySelector("[data-action=menu]")?.click()', 'document.querySelector("[data-menu=continua]")?.click()', '.main-menu'],
    ['conferma', 'document.querySelector("[data-nav=elezioni]")?.click(); await new Promise(resolve => setTimeout(resolve, 700)); document.querySelector("[data-section-tab=elezioni][data-section-tab-value=panoramica]")?.click(); await new Promise(resolve => setTimeout(resolve, 400)); document.querySelector("[data-game-fastforward]")?.click()', 'document.querySelector("[data-confirm=cancel]")?.click()', '.confirm-dialog'],
    ['hall of fame', 'document.querySelector("[data-action=menu]")?.click(); await new Promise(resolve => setTimeout(resolve, 500)); document.querySelector("[data-menu=hall]")?.click()', 'document.querySelector("[data-menu=continua]")?.click()', '.hall-howto'],
    ['resoconto settimanale', 'document.querySelector(".topbar [data-action=advance], [data-action=advance]")?.click(); await new Promise(resolve => setTimeout(resolve, 500)); document.querySelector("[data-confirm=ok]")?.click()', 'document.querySelector("[data-report-close]")?.click()', '.report-modal'],
    ['nuova carriera', 'document.querySelector("[data-nav=impostazioni]")?.click(); await new Promise(resolve => setTimeout(resolve, 600)); document.querySelector("[data-action=new-career]")?.click(); await new Promise(resolve => setTimeout(resolve, 600)); document.querySelector("[data-menu-action=start-local]")?.click()', 'document.querySelector("[data-wizard-action=cancel]")?.click(); await new Promise(resolve => setTimeout(resolve, 400)); document.querySelector("[data-menu=continua]")?.click()', '.career-wizard']
  ];
  const widths = [[320, 640, true, 'telefono 320'], [360, 800, true, 'telefono 360'], [375, 812, true, 'telefono'], [390, 844, true, 'telefono 390'], [412, 915, true, 'telefono 412'], [430, 932, true, 'telefono 430'], [768, 1024, true, 'tablet'], [1024, 768, false, 'desktop 1024'], [1280, 800, false, 'desktop'], [1440, 900, false, 'desktop 1440'], [1920, 1080, false, 'desktop 1920'], [812, 375, true, 'telefono in orizzontale']];
  const report = [];
  const opened = new Set();
  const missing = new Set();
  let checked = 0;
  for (const [width, height, mobile, label] of widths.filter(item => !process.env.RESPONSIVE_ONLY || item[3] === process.env.RESPONSIVE_ONLY)) {
    await viewport(width, height, mobile);
    await pause(250);
    for (const view of views) {
      await open(view);
      const issues = await evaluate(audit);
      checked++;
      for (const issue of issues) report.push(`${label} · ${view.filter(Boolean).join(' › ')} · ${issue.kind}: ${issue.el} (${issue.detail})`);
      if (view[1]?.startsWith('osservatorio') && !(await evaluate('Boolean(document.querySelector(".polls-page.observatory"))'))) report.push(`${label} · ${view.join(' › ')} · l’osservatorio non si apre`);
      // The Home as a command centre: who you are and the main action on the first screen, the resources right after.
      if (view[0] === 'panoramica') {
        const home = await evaluate(`(() => { const top = selector => { const el = document.querySelector(selector); return el ? el.getBoundingClientRect().top + scrollY : null; }; return { action: top('.hqc-action'), resources: top('.hqc-resources'), priorities: top('.hqc-priorities'), decisions: top('.hqc-decisions'), activities: top('.hqc-activities'), deadlines: top('.hqc-deadline-band'), screen: innerHeight, tabs: [...document.querySelectorAll('.mobile-tab')].filter(tab => getComputedStyle(tab).display !== 'none').length }; })()`);
        if (home.action === null || home.action > home.screen * 1.05) report.push(`${label} · Home: l’azione principale non è nella prima schermata (${home.action} px su ${home.screen})`);
        if (!(home.resources > home.action && home.priorities > home.resources && home.decisions > home.priorities && home.activities > home.decisions - 1 && home.deadlines > home.decisions)) report.push(`${label} · Home: ordine dei blocchi non rispettato (${JSON.stringify(home)})`);
        if (width <= 600 && home.tabs !== 5) report.push(`${label} · barra inferiore con ${home.tabs} tasti invece di 5`);
      }
    }
    // Leave the hemicycle on the Camera and without filters for the next width.
    await evaluate('document.querySelector("[data-hemi-chamber=camera]")?.click(), document.querySelector("[data-hemi-reset]")?.click(), true').catch(() => {});
    // Dialogs and overlays: main menu, a confirmation, the weekly report, the new-career wizard.
    for (const [name, openScript, closeScript, selector] of overlays) {
      const shown = await evaluate(`(async () => { ${openScript}; await new Promise(resolve => setTimeout(resolve, 600)); return Boolean(document.querySelector('${selector}')); })()`).catch(() => false);
      if (!shown) { missing.add(name); continue; }
      opened.add(name);
      const issues = await evaluate(audit);
      checked++;
      for (const issue of issues) report.push(`${label} · ${name} · ${issue.kind}: ${issue.el} (${issue.detail})`);
      await evaluate(`(async () => { ${closeScript}; await new Promise(resolve => setTimeout(resolve, 500)); return true; })()`).catch(() => {});
    }
  }
  // The councils where the player holds a mandate (a giunta led by the player, a seat in the European Parliament) with a
  // few weeks of acts: their cards in Territori, with forms and folded details open, and the Home links to them.
  await evaluate(`(async () => {
    const { store } = await import('/src/core/store.js?v=${version}');
    const L = await import('/src/core/local-engine.js?v=${version}');
    const s = store.getState();
    const date = s.clock.currentDate;
    let seed = 11;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const groups = [
      { id: 'pd', label: 'Partito Democratico', axis: -1, seats: 9, side: 'maggioranza' },
      { id: 'civica', label: 'Lista civica · Centrosinistra per la città', axis: -1, seats: 4, side: 'maggioranza' },
      { id: 'avs', label: 'Alleanza Verdi e Sinistra', axis: -2, seats: 2, side: 'maggioranza' },
      { id: 'fdi', label: 'Fratelli d’Italia', axis: 2, seats: 6, side: 'opposizione' },
      { id: 'm5s', label: 'Movimento 5 Stelle', axis: 0, seats: 3, side: 'opposizione' }
    ];
    let comune = L.createInstitution({ kind: 'comune', name: 'Comune di Siena', date, role: 'sindaco', side: 'maggioranza', playerGroupId: 'pd', leaderGroupId: 'pd', leaderIsPlayer: true, groups });
    let europa = L.createInstitution({ kind: 'europa', name: 'Parlamento europeo', date, role: 'eurodeputato', side: 'maggioranza', playerGroupId: 'sd', committee: 'envi', groups: L.EP_GROUPS_2024.groups.map(group => ({ ...group, side: ['epp', 'sd', 'renew'].includes(group.id) ? 'maggioranza' : 'opposizione' })) });
    for (let week = 0; week < 5; week++) { comune = L.advanceInstitutionWeek(comune, { voter: (act, line) => line, date, rand }).inst; europa = L.advanceInstitutionWeek(europa, { voter: (act, line) => line, date, rand }).inst; }
    // Their seats have people (one dot each): made here as the store makes them at the next week.
    const R = await import('/src/core/seat-roster.js?v=${version}');
    const seat = inst => { const out = R.syncRoster({ assembly: inst.id, kind: inst.kind, label: inst.name, groups: inst.groups.map(group => ({ id: group.id, label: group.label, partyId: group.partyId ?? null, seats: group.seats })), player: inst.playerGroupId ? { personId: s.career.playerId, groupId: inst.playerGroupId, partyId: s.career.partyId ?? null } : null, date: inst.since, place: { name: inst.name, region: inst.region ?? null, municipality: 'Siena' } }); s.dataset.politicians.push(...out.created); return { ...inst, roster: out.roster }; };
    comune = seat(comune); europa = seat(europa);
    s.local = { ...(s.local ?? {}), institutions: [...(s.local?.institutions ?? []).filter(item => !['comune', 'europa'].includes(item.kind)), comune, europa] };
    store.save();
    return true;
  })()`);
  const institutionViews = [['panoramica'], ['territori'], ['paese']];
  for (const [width, height, mobile, label] of widths.filter(item => !process.env.RESPONSIVE_ONLY || item[3] === process.env.RESPONSIVE_ONLY)) {
    await viewport(width, height, mobile);
    await pause(250);
    for (const view of institutionViews) {
      await open(view);
      const openDrawers = () => evaluate(`(async () => { for (const drawer of document.querySelectorAll('.local-giunta, .bill-archive, .local-roster-list')) drawer.open = true; await new Promise(resolve => setTimeout(resolve, 250)); return true; })()`);
      if (view[0] === 'paese') {
        // «Cittadini e paese»: the four levels of the data of the citizens, each audited (no mandate management here).
        const levels = await evaluate(`[...document.querySelectorAll('.terr-levels [data-territory-level]')].map(button => button.dataset.territoryLevel)`);
        if (levels.join() !== 'comune,provincia,regione,nazionale') report.push(`${label} · paese: i livelli mostrati sono ${levels.join(', ') || 'nessuno'} invece di Comune, Provincia, Regione e Quadro nazionale`);
        for (const level of levels) {
          await evaluate(`document.querySelector('.terr-levels [data-territory-level="${level}"]')?.click(), true`); await pause(400);
          for (const issue of await evaluate(audit)) report.push(`${label} · paese · ${level} · ${issue.kind}: ${issue.el} (${issue.detail})`);
          checked++;
        }
        continue;
      }
      if (view[0] === 'territori') {
        // «Le mie amministrazioni» has one tab for each mandate held (the Comune, Europa): each is picked and audited, and so is each of its sections.
        const pick = async selector => { await evaluate(`document.querySelector(${JSON.stringify(selector)})?.click(), true`); await pause(300); };
        const levels = await evaluate(`[...document.querySelectorAll('.terr-levels [data-territory-level]')].map(button => button.dataset.territoryLevel)`);
        if (!levels.includes('comune') || !levels.includes('europa') || levels.some(level => !['comune', 'provincia', 'regione', 'europa'].includes(level))) report.push(`${label} · territori: il selettore dei mandati mostra ${levels.join(', ') || 'nessun mandato'} invece di Comune ed Europa`);
        for (const level of levels) {
          await pick(`.terr-levels [data-territory-level="${level}"]`);
          // (the institutions of a level are drawn by a view that loads a moment after the click)
          for (let wait = 0; wait < 25 && !(await evaluate('Boolean(document.querySelector(".local-institutions"))')); wait++) await pause(200);
          await openDrawers();
          for (const issue of await evaluate(audit)) report.push(`${label} · territori · ${level} · ${issue.kind}: ${issue.el} (${issue.detail})`);
          checked++;
          // (one institution in the level: its card is there with no selector; two or more: the selector buttons carry their ids)
          const kinds = await evaluate(`[...new Set([...[...document.querySelectorAll('.local-institutions [data-local-inst]')].map(button => button.dataset.localInst), ...[...document.querySelectorAll('[id^=istituzione-]')].map(card => card.dataset.institutionId ?? card.id.replace(/^istituzione-/, ''))])].filter(Boolean)`);
          if (level === 'comune' && !kinds.some(id => id.startsWith('comune'))) report.push(`${label} · territori · comune: manca il Comune tra i mandati (${kinds.join(', ') || 'nessuno'})`);
          if (level === 'europa' && !kinds.some(id => id.startsWith('europa'))) report.push(`${label} · territori · europa: manca Europa tra i mandati (${kinds.join(', ') || 'nessuno'})`);
          for (const kind of kinds) {
            if (await evaluate(`Boolean(document.querySelector('.local-institutions [data-local-inst="${kind}"]'))`)) await pick(`.local-institutions [data-local-inst="${kind}"]`);
            const sections = await evaluate(`[...document.querySelectorAll('.local-institutions .local-tabs [data-local-section]')].map(button => button.dataset.localSection)`);
            if (!sections.includes('panoramica') || sections.length < 3) report.push(`${label} · territori · ${kind}: sezioni mostrate: ${sections.join(', ') || 'nessuna'}`);
            for (const section of sections) {
              await pick(`.local-institutions [data-local-section="${section}"]`);
              const where = `${label} · territori · ${kind} · ${section}`;
              const cards = await evaluate(`[...document.querySelectorAll('.local-institutions [id^=istituzione-]')].map(card => ({ id: card.id, level: card.dataset.level, own: card.dataset.institutionId }))`);
              if (cards.length !== 1 || (cards[0].level !== kind && cards[0].own !== kind) || cards[0].id !== `istituzione-${cards[0].own}`) report.push(`${where}: schede mostrate ${cards.map(card => card.id).join(', ') || 'nessuna'} invece dell’istituzione ${kind} (con il proprio id)`);
              if (section === 'panoramica') {
                // The seats of this institution are drawn, and a seat picked (its card is drawn and audited too).
                if ((await evaluate('document.querySelectorAll(".local-institutions .hemi-svg").length')) !== 1) report.push(`${where}: i seggi dell'istituzione non sono disegnati`);
                await evaluate(`(async () => { if (!document.querySelector('.local-seat-card')) document.querySelector('.local-institutions [data-local-seat]')?.dispatchEvent(new MouseEvent('click', { bubbles: true })); await new Promise(resolve => setTimeout(resolve, 300)); return true; })()`);
                if (!(await evaluate('Boolean(document.querySelector(".local-seat-card"))'))) report.push(`${where}: la scheda del seggio non si apre`);
              }
              await openDrawers();
              const issues = await evaluate(audit);
              checked++;
              for (const issue of issues) report.push(`${where} · ${issue.kind}: ${issue.el} (${issue.detail})`);
            }
          }
        }
        continue;
      }
      await openDrawers();
      const shown = await evaluate(`document.querySelectorAll('.hq-institutions button').length`);
      if (shown !== 2) report.push(`${label} · ${view[0]} con le istituzioni del giocatore: ${shown} istituzioni mostrate invece di 2`);
      const issues = await evaluate(audit);
      checked++;
      for (const issue of issues) report.push(`${label} · ${view[0]} con le istituzioni del giocatore · ${issue.kind}: ${issue.el} (${issue.detail})`);
    }
  }
  // The leader of the party at the territorial votes: Elezioni → Candidatura with the races of the round and a candidate chosen in a few of them.
  const raced = await evaluate(`(async () => {
    const { store } = await import('/src/core/store.js?v=${version}');
    const real = await import('/src/data/repositories/real-data.js?v=${version}');
    await real.loadRealCollections(['territorialUnits', 'municipalities', 'politicians', 'parliamentaryGroups', 'parties', 'politicalMovements']);
    const db = real.realDatabase;
    store.getState().game.party.affiliation = 'founder';
    store.getState().game.party.rank = 5;
    store.initializeCommittees(db.territorialUnits);
    store.setTerritorialData({ units: db.territorialUnits, municipalities: db.municipalities, parties: [...db.parties, ...db.politicalMovements] });
    const people = { politicians: db.politicians, groups: db.parliamentaryGroups };
    const races = store.races();
    const first = level => races.filter(race => race.level === level);
    if (first('comunale').length) store.chooseRaceCandidate(first('comunale')[0].id, { kind: 'player' }, people);
    if (first('provinciale').length) store.chooseRaceCandidate(first('provinciale')[0].id, { kind: 'simulation' }, people);
    const pick = store.raceCandidates(first('regionale')[0]?.id, people)?.politicians?.find(item => item.available);
    if (pick) store.chooseRaceCandidate(first('regionale')[0].id, { kind: 'politician', id: pick.id }, people);
    store.save();
    return races.length;
  })()`);
  if (!(raced > 0)) report.push('Candidatura: nessuna corsa territoriale in calendario per il segretario');
  for (const [width, height, mobile, label] of widths.filter(item => !process.env.RESPONSIVE_ONLY || item[3] === process.env.RESPONSIVE_ONLY)) {
    await viewport(width, height, mobile);
    await pause(250);
    await open(['elezioni', 'elezioni', 'candidatura']);
    const shown = await evaluate('document.querySelectorAll(".eh-races .eh-race").length');
    if (!(shown > 0) || !(await evaluate('Boolean(document.querySelector("[data-race-pick]"))'))) report.push(`${label} · Candidatura: le corse territoriali non si mostrano (${shown})`);
    const issues = await evaluate(audit);
    checked++;
    for (const issue of issues) report.push(`${label} · Candidatura con le corse territoriali · ${issue.kind}: ${issue.el} (${issue.detail})`);
  }
  if (missing.size) report.push(`finestre non aperte durante il controllo: ${[...missing].join(', ')}`);
  // The public pages (privacy, terms, account deletion): readable and without horizontal scroll at every width.
  for (const [width, height, mobile, label] of widths.filter(item => !process.env.RESPONSIVE_ONLY || item[3] === process.env.RESPONSIVE_ONLY)) {
    await viewport(width, height, mobile);
    for (const path of ['privacy.html', 'termini.html', 'elimina-account.html', 'privacy-en.html', 'terms-en.html', 'delete-account-en.html']) {
      await send('Page.navigate', { url: base + path });
      await pause(500);
      const page = await evaluate(`(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, small: [...document.querySelectorAll('.legal p, .legal li, .legal td, .legal label, .legal button')].filter(el => parseFloat(getComputedStyle(el).fontSize) < 14).length, form: Boolean(document.querySelector('#delete-form')), title: document.title }))()`);
      checked++;
      if (page.over > 1) report.push(`${label} · ${path} · scorrimento orizzontale di ${page.over} px`);
      if (page.small) report.push(`${label} · ${path} · ${page.small} testi sotto 14 px`);
      if (/(elimina-account|delete-account-en)\.html/.test(path) && !page.form) report.push(`${label} · ${path} · modulo mancante`);
      if (!/POLITICANDO 2026/.test(page.title)) report.push(`${label} · ${path} · titolo inatteso (${page.title})`);
    }
  }
  if (report.length) {
    exitCode = 1;
    console.error(`Controllo responsive: ${report.length} problemi su ${checked} schermate.\n- ${report.slice(0, process.env.RESPONSIVE_ALL ? report.length : 80).join('\n- ')}${!process.env.RESPONSIVE_ALL && report.length > 80 ? `\n… e altri ${report.length - 80} (RESPONSIVE_ALL=1 li elenca tutti)` : ''}`);
  } else console.log(`Responsive verificato con Chrome: ${checked} schermate (${views.length} viste, Home e Territori con Comune e Parlamento europeo del giocatore (a Territori un mandato alla volta, con tutte le sue sezioni), Candidatura da segretario con le corse territoriali, seggi di Comune e Parlamento europeo con un punto per persona e ${opened.size} finestre: ${[...opened].join(', ')} × telefono 320, 375, 390 e 430 px, tablet 768 px, desktop 1024 e 1280 px; Home con approfondimenti aperti, azione principale nella prima schermata) senza scorrimento orizzontale, elementi fuori schermo, contenuti nascosti da overflow o testi troncati.`);
  socket.close();
} catch (error) {
  exitCode = 1;
  console.error(`Controllo responsive non riuscito: ${error.message}`);
} finally {
  await cleanup();
}
process.exit(exitCode);
