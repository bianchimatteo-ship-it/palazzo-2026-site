// Start-up guard (a classic script, loaded before the game): if the game cannot start, the screen says so instead of staying on «Caricamento…» for ever. It watches three things and nothing else:
//  · a script of the game that fails to load (the main module or one of the modules it imports: a dropped request, a stale cache between two builds, the connection gone);
//  · a rejected promise of the loader (a dynamic import that fails) while the game has not started;
//  · a time limit (the game did not start within BOOT_LIMIT_MS: the network is too slow or something hangs).
// On failure it shows a localized message (in the five languages, from the saved one, else the browser's), the technical detail, a «Riprova» button and writes one diagnostic line to the console and to
// localStorage (`politicando.bootDiagnostics`, last five). It never retries by itself except ONE automatic reload per session when the connection comes back; saved games are never touched. The game marks itself as
// started (`window.__politicandoBooted`, set by main.js once the screen is mounted): from then on the guard does nothing.
(function () {
  'use strict';
  var BOOT_LIMIT_MS = 30000;
  var shown = false;
  var failedFiles = [];   // files announced with modulepreload that did not arrive: they name the module that is missing when the main one reports the failure
  var build = '';
  try { build = new URL(document.currentScript.src).searchParams.get('v') || ''; } catch (e) { /* no build stamp */ }
  var TEXT = {
    it: { title: 'Il gioco non è riuscito a caricarsi', body: 'Un file necessario non è stato scaricato: la connessione può essere assente o instabile. Le tue partite salvate non sono state toccate.', slow: 'Il caricamento sta impiegando troppo tempo. Le tue partite salvate non sono state toccate.', retry: 'Riprova', offline: 'Sei senza connessione: riproverò una volta appena torna disponibile.', back: 'Connessione ripristinata: riprovo…', detail: 'Dettaglio tecnico' },
    en: { title: 'The game could not load', body: 'A required file was not downloaded: the connection may be missing or unstable. Your saved games have not been touched.', slow: 'Loading is taking too long. Your saved games have not been touched.', retry: 'Retry', offline: 'You are offline: I will try once more as soon as the connection is back.', back: 'Connection restored: retrying…', detail: 'Technical detail' },
    fr: { title: 'Le jeu n’a pas pu se charger', body: 'Un fichier nécessaire n’a pas été téléchargé : la connexion est peut-être absente ou instable. Tes parties sauvegardées n’ont pas été touchées.', slow: 'Le chargement prend trop de temps. Tes parties sauvegardées n’ont pas été touchées.', retry: 'Réessayer', offline: 'Tu es hors connexion : je réessaierai une fois dès qu’elle reviendra.', back: 'Connexion rétablie : nouvel essai…', detail: 'Détail technique' },
    es: { title: 'El juego no ha podido cargarse', body: 'No se ha descargado un archivo necesario: puede que no haya conexión o que sea inestable. Tus partidas guardadas no se han tocado.', slow: 'La carga está tardando demasiado. Tus partidas guardadas no se han tocado.', retry: 'Reintentar', offline: 'Estás sin conexión: lo intentaré una vez más en cuanto vuelva.', back: 'Conexión restablecida: reintentando…', detail: 'Detalle técnico' },
    ru: { title: 'Не удалось загрузить игру', body: 'Нужный файл не загрузился: возможно, нет соединения или оно нестабильно. Твои сохранения не затронуты.', slow: 'Загрузка идёт слишком долго. Твои сохранения не затронуты.', retry: 'Повторить', offline: 'Нет соединения: я попробую ещё раз, как только оно появится.', back: 'Соединение восстановлено: пробую снова…', detail: 'Технические сведения' }
  };
  // ---- the splash (index.html): localised from the SAVED language (Italian when there is none: never both languages), with the saved motion preference applied before the first paint, and the phases of the
  // real start-up announced by main.js (window.__bootPhase): no invented percentages, no waits added for show.
  var SPLASH = {
    it: { files: 'Caricamento…', session: 'Apro la sessione…', career: 'Carico la tua carriera…', menu: 'Preparo il menu…', ui: 'Preparo l’interfaccia…' },
    en: { files: 'Loading…', session: 'Opening the session…', career: 'Loading your career…', menu: 'Preparing the menu…', ui: 'Preparing the interface…' },
    fr: { files: 'Chargement…', session: 'J’ouvre la session…', career: 'Je charge ta carrière…', menu: 'Je prépare le menu…', ui: 'Je prépare l’interface…' },
    es: { files: 'Cargando…', session: 'Abro la sesión…', career: 'Cargo tu carrera…', menu: 'Preparo el menú…', ui: 'Preparo la interfaz…' },
    ru: { files: 'Загрузка…', session: 'Открываю сеанс…', career: 'Загружаю твою карьеру…', menu: 'Готовлю меню…', ui: 'Готовлю интерфейс…' }
  };
  function savedSettings() { try { return JSON.parse(localStorage.getItem('politicando.settings.v1') || '{}') || {}; } catch (e) { return {}; } }
  var saved = savedSettings();
  var splashLang = Object.prototype.hasOwnProperty.call(SPLASH, saved.language) ? saved.language : 'it';
  try {
    document.documentElement.lang = splashLang;
    var reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var motion = saved.interfaceMotion === 'off' || saved.interfaceMotion === 'reduced' ? saved.interfaceMotion : (reduce ? 'reduced' : 'full');
    if (reduce && motion === 'full') motion = 'reduced';
    document.documentElement.setAttribute('data-ui-motion', motion); document.documentElement.setAttribute('data-opening', motion);
  } catch (e) { /* the attributes are an improvement, never a requirement */ }
  window.__bootPhase = function (key) {
    var note = document.querySelector('.boot-splash [data-boot-note]');
    var text = SPLASH[splashLang][key];
    if (note && text) note.textContent = text;
  };
  window.__bootPhase('files');
  // ---- the hall behind the logo and its four lamps (src/art/apertura*.webp, made by art/blender/apertura.py): asked for with the lowest priority, shown only when every pixel is ready, never waited for. The hall and the logo are on two planes and
  // the eye comes slowly closer. Not asked at all when the visitor is saving data or the connection is slow: the logo of index.html is the whole screen then, as it is when a picture does not arrive. With the motion reduced or off nothing moves and the
  // lamps are simply on. After the hall comes the flag that will uncover the Home (boot-flag.js): only with the full motion, and only if there is time for it.
  var HALL_MS = 800, CLOTH_MS = 450, seenAt = 0, coming = false, moving = function () { return motion === 'full'; };
  // (the choice of the player or of the system read at the start: who had the game before the preference existed and never touched it has the interface still, not the opening)
  // THE OPENING IS OF EVERY REAL START. The only page load that is not one is the reload the game itself asks for, between the menu and a match (core/match-guest.js): it writes the time right before, read and
  // erased here, and worth a few seconds. Nothing else kept in the browser can take the flag away: not an old match, not an old mark.
  var inside = window.__noOpening === true;
  try { var mark = Number(sessionStorage.getItem('politicando.nav.internal')); sessionStorage.removeItem('politicando.nav.internal'); inside = inside || (mark > 0 && Date.now() - mark >= 0 && Date.now() - mark < 20000); } catch (e) { /* no storage: an opening */ }
  try {
    var stage = document.querySelector('.boot-splash .boot-stage'), line = navigator.connection || {}, stamp = build ? '?v=' + build : '';
    if (stage && !line.saveData && !/^(slow-)?[23]g$/.test(line.effectiveType || '')) {
      coming = !inside && moving();
      var picture = function (name, kind) {
        return new Promise(function (resolve, reject) {
          var img = new Image(); img.alt = ''; img.className = kind; img.decoding = 'async'; img.fetchPriority = 'low';
          img.onload = function () { (img.decode ? img.decode() : Promise.resolve()).then(function () { resolve(img); }, function () { resolve(img); }); }; img.onerror = reject; img.src = './src/art/' + name + '.webp' + stamp;
        });
      };
      // the cloth is asked for together with the hall, not after it: with the lamps before it, a fast start found it not ready and drew the flat flag instead
      var cloth = function () { if (moving() && !inside && stage.isConnected) import('./boot-flag.js?v=20261227-2').catch(function () { coming = false; }); else coming = false; };
      picture('apertura', 'boot-hall').then(function (hall) {
        if (!stage.isConnected) return null;
        stage.appendChild(hall); hall.getBoundingClientRect(); hall.classList.add('is-on'); stage.classList.add('is-near'); seenAt = performance.now();   // (the box is read so that the fade starts from nothing)
        cloth();
        return Promise.all(['verde', 'bianca', 'rossa', 'oro', 'logo'].map(function (lamp) { return picture('apertura-' + lamp, 'boot-lamp is-' + lamp); })).then(function (lamps) { if (!stage.isConnected) return; lamps.forEach(function (img) { stage.appendChild(img); }); stage.classList.add('is-lit'); stage.litAt = performance.now(); });
      }).catch(function () { cloth(); /* the logo stays by itself */ });
    }
  } catch (e) { /* an ornament never stops the start */ }
  // the way out: main.js gives back the screen it has just replaced. The game is already there, whole and working, under it, and the Italian flag uncovers it. When the cloth of boot-flag.js is there, or can
  // still arrive in that time, the hall stays for what is missing to HALL_MS (0.8 s from when it appeared), then it crosses in 1.4 s. In every other case (slow or saving line, weak device, no WebGL, a picture
  // that does not arrive) a flag drawn by the style sheet does the same; with the motion reduced or off it stands still for a moment. Never more than 2.3 s together; a touch or a key ends it at once.
  function plainFlag(kind, options) {
    var el = document.createElement('div'), over = false, covered = false, timers = [];
    el.className = 'boot-flag is-plain is-' + kind; el.setAttribute('aria-hidden', 'true');
    var cover = function () { if (!covered) { covered = true; options.covered(); } };
    var end = function () { if (over) return; over = true; timers.forEach(clearTimeout); cover(); el.remove(); options.done(true); };
    var later = function (ms, task) { timers.push(setTimeout(task, ms)); };
    document.body.appendChild(el);
    if (kind === 'sweep') { later(650, cover); later(1300, end); }
    else { later(kind === 'still' ? 200 : 0, cover); if (kind === 'still') later(620, function () { el.classList.add('is-going'); }); later(880, end); }
    return end;
  }
  window.__bootLeave = function (splash) {
    try {
      if (!splash || (inside && !moving())) return; var part = splash.querySelector('.boot-stage'); if (!part) return;
      var out = document.createElement('div'), now = performance.now(), until = now + Math.max(0, seenAt ? HALL_MS - (now - seenAt) : (coming ? HALL_MS : 0)), stop = null, gone = false;
      out.className = 'boot-out'; out.setAttribute('aria-hidden', 'true'); out.style.setProperty('--near', (seenAt ? seenAt - now : 0) + 'ms'); out.style.setProperty('--lit', (part.litAt ? part.litAt - now : 0) + 'ms');   // (the movements go on from where they were)
      while (splash.firstChild) out.appendChild(splash.firstChild); document.body.appendChild(out);
      var fade = function () { if (gone) return; gone = true; free(); out.classList.add('is-going'); setTimeout(function () { out.remove(); }, 300); };
      var skip = function (event) { event.preventDefault(); event.stopPropagation(); if (stop) stop(true); fade(); };
      var free = function () { removeEventListener('pointerdown', skip, true); removeEventListener('keydown', skip, true); document.documentElement.classList.remove('is-opening'); };
      if (inside) return fade();
      document.documentElement.classList.add('is-opening'); addEventListener('pointerdown', skip, true); addEventListener('keydown', skip, true);
      var reveal = function () { gone = true; out.remove(); };
      var plain = function () { stop = plainFlag(moving() ? 'sweep' : (motion === 'off' ? 'fixed' : 'still'), { covered: reveal, done: free }); };
      var turn = function () {
        if (gone) return;
        if (document.hidden) return void document.addEventListener('visibilitychange', turn, { once: true });   // (nobody is looking yet: the flag waits for them)
        if (moving() && performance.now() < until - 8) return void setTimeout(turn, Math.min(50, until - performance.now()));
        var flag = window.__bootFlag;
        if (moving() && coming && !(flag && (flag.ready() || flag.failed())) && performance.now() < now + CLOTH_MS) return void setTimeout(turn, 40);   // (it is arriving: a moment more, inside the same 2.3 s)
        if (!moving() || !flag || !flag.ready()) return plain();
        var fell = false, end = flag.play({ covered: reveal, done: function (ok) { if (!ok && !gone) { fell = true; return plain(); } free(); } });
        if (!fell) stop = end;
      };
      turn();
    } catch (e) { try { document.querySelectorAll('.boot-out, .boot-flag').forEach(function (x) { x.remove(); }); document.documentElement.classList.remove('is-opening'); } catch (x) { /* nothing to do: the game is on the screen */ } }
  };
  function language() {
    try { var saved = JSON.parse(localStorage.getItem('politicando.settings.v1') || '{}'); if (Object.prototype.hasOwnProperty.call(TEXT, saved.language)) return saved.language; } catch (e) { /* no settings */ }
    var mine = String(navigator.language || '').slice(0, 2).toLowerCase(); return Object.prototype.hasOwnProperty.call(TEXT, mine) ? mine : 'en';
  }
  function notDone() { return !window.__politicandoBooted && Boolean(document.querySelector('.boot-splash')); }
  function escape(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function remember(entry) {
    try { var list = JSON.parse(localStorage.getItem('politicando.bootDiagnostics') || '[]'); list.push(entry); localStorage.setItem('politicando.bootDiagnostics', JSON.stringify(list.slice(-5))); } catch (e) { /* storage unavailable: the console line is enough */ }
  }
  // the files of the game the browser asked for and did not receive (status 0 in the resource timing): the one that is missing, when the browser reports it
  function missingFiles() {
    try { return performance.getEntriesByType('resource').filter(function (e) { return /\.js(\?|$)/.test(e.name) && e.responseStatus === 0 && e.decodedBodySize === 0 && e.transferSize === 0 && e.duration < 15000; }).map(function (e) { return e.name.replace(location.origin, ''); }).slice(0, 5); } catch (e) { return []; }
  }
  function fail(kind, detail) {
    if (shown || !notDone()) return;
    var lost = failedFiles.concat(missingFiles()).filter(function (name, index, all) { return all.indexOf(name) === index && detail.indexOf(name) < 0; });
    if (lost.length) detail = lost.join(', ') + ' · ' + detail;
    shown = true;
    var entry = { kind: kind, detail: String(detail || ''), build: build, online: navigator.onLine !== false, at: new Date().toISOString(), url: location.pathname };
    try { console.error('[POLITICANDO] avvio non riuscito', entry); } catch (e) { /* no console */ }
    remember(entry);
    var text = TEXT[language()];
    var app = document.getElementById('app');
    if (!app) return;
    app.innerHTML = '<main class="boot-error" role="alert" style="max-width:640px;margin:12vh auto;padding:28px;font:16px/1.6 system-ui,sans-serif;color:#f1eee4;text-align:left">'
      + '<h1 style="font-size:22px;margin:0 0 12px">' + escape(text.title) + '</h1><p>' + escape(kind === 'timeout' ? text.slow : text.body) + '</p>'
      + '<p data-boot-state style="color:#b9c2b4">' + (navigator.onLine === false ? escape(text.offline) : '') + '</p>'
      + '<p><button type="button" data-boot-retry style="font:inherit;font-weight:700;padding:10px 18px;border-radius:10px;border:1px solid #C4A66A;background:#C4A66A;color:#1a1507;cursor:pointer">' + escape(text.retry) + '</button></p>'
      + '<details><summary>' + escape(text.detail) + '</summary><pre style="white-space:pre-wrap;word-break:break-all;color:#b9c2b4">' + escape(kind + ': ' + entry.detail + (build ? ' · build ' + build : '')) + '</pre></details></main>';
    var button = app.querySelector('[data-boot-retry]');
    if (button) button.addEventListener('click', function () { location.reload(); });
    // the connection comes back: ONE automatic reload per session (never a loop)
    window.addEventListener('online', function () {
      var state = app.querySelector('[data-boot-state]');
      var done = false; try { done = sessionStorage.getItem('politicando.bootAutoRetry') === '1'; sessionStorage.setItem('politicando.bootAutoRetry', '1'); } catch (e) { done = false; }
      if (done) return;
      if (state) state.textContent = text.back;
      location.reload();
    });
  }
  // a script of the game that does not load (the error of a resource does not bubble: it is caught in the capture phase)
  window.addEventListener('error', function (event) {
    var target = event.target;
    if (target && target.tagName === 'LINK' && /modulepreload/.test(target.rel || '') && target.href) failedFiles.push(target.href.replace(location.origin, ''));
    if (target && target.tagName === 'SCRIPT' && target.src) fail('script', (failedFiles.length ? failedFiles.slice(0, 5).join(', ') + ' · ' : '') + target.src.replace(location.origin, ''));
  }, true);
  window.addEventListener('unhandledrejection', function (event) {
    var reason = event.reason, message = String(reason && reason.message || reason || '');
    if (notDone() && /import|module|fetch|load|network/i.test(message)) fail('promessa', message);
  });
  setTimeout(function () { fail('timeout', 'avvio non completato entro ' + BOOT_LIMIT_MS / 1000 + ' s'); }, BOOT_LIMIT_MS);
})();
