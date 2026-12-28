// MULTIPLAYER — the controller of the mode: one element, <politicando-multiplayer>, opened by the main menu and by the Carriera section. It talks to the Worker through core/mp-client.js, keeps the state (mp-state.js),
// answers the controls and asks for the drawing; what one sees is in the other modules: the frame of the game (mp-shell.js), the pages of the match (mp-match.js), the social pages (mp-social.js) and the guided path
// (mp-wizard.js, loaded when it is needed). The browser never computes a result, a share or a seat. Plans are private until the player closes the week.
import { keepNames } from '../core/i18n.js?v=20261228-1';
import { mpCall, mpAvailable, mpSignedIn, mpAccountKey, mpForget } from '../core/mp-client.js?v=20261228-1';
import { accountCall } from '../data/repositories/account-sync.js?v=20261228-1';
import { esc, sectionHero } from './sections-kit.js?v=20261228-1';
import { hasPendingRoute, takePendingRoute } from '../core/push-client.js?v=20261228-1';
import { FRESH, S, countdown, dealTerms, emptyPlan, histOf } from './mp-state.js?v=20261228-1';
import { watchBack } from './mp-back.js?v=20261228-1';
import { resumeScene } from './mp-scene.js?v=20261228-1';
import { resumeReactions, startReaction } from './reaction-play.js?v=20261228-1';
import { closeSheet, drawShell, matchPages, openSheet, playerFace, playing, wantedCards, wantedLogos } from './mp-shell.js?v=20261228-1';
import { onBoardDrawn, setBoard, settleBoards } from './mp-board.js?v=20261228-1';
import { PAGE_OF, matchPage, onPointer, scrubTo, talkButton, talkPanel } from './mp-match.js?v=20261228-1';
import * as social from './mp-social.js?v=20261228-1';
import * as chat from './mp-chat.js?v=20261228-1';

// the careers of the Multiplayer (ui/mp-career.js): a module of its own, asked once the service has answered
let career = null, clubs = null, lobby = null;
const lobbyModule = async () => (lobby ??= await import('./mp-lobby.js?v=20261228-1'));
// the lobby of a mode, and every fresh list after it: an opponent found while the page is open leads straight to the match
async function readLobby() { const id = await (await lobbyModule()).loadLobby(); if (id) await enterFound(id); }
const careerView = view => view === 'clubs' ? clubs?.clubsPage : ({ 'career-new': () => career.newPage(), 'career-room': () => career.roomPage(), 'career-preview': () => career.previewPage() })[view];
async function openCareers() {
  [career, clubs] = await Promise.all([import('./mp-career.js?v=20261228-1'), import('./mp-clubs.js?v=20261228-1')]);
  clubs.connectClubs({ draw: () => draw(), openRoom: (id, watch) => watch ? career.openRoom(id, { watch: true }) : career.openTie(id), openPage: () => goTo('clubs'), joinTour: id => { S.joinPreview = null; S.clubTour = id; return openSetup({ opponent: 'tjoin' }); } }); clubs.loadClubs().then(() => { if (['home', 'clubs', 'tournaments'].includes(S.view)) draw(); }).catch(() => {});
  await career.connect({ draw: () => draw(), show: view => { S.view = view; S.error = ''; draw(); } }); await career.load(true); career.loadLadder().then(() => { if (S.view === 'stats') draw(); }).catch(() => {}); draw();
}
let accountMark = null, wizard = null, photo = null, wizardTop = false;
const hosts = new Set(); let timer = null, tick = null, loading = null;

function syncAccount() {
  const mark = mpAccountKey();
  if (accountMark === null) { accountMark = mark; return; }
  if (mark === accountMark) return;
  accountMark = mark; S.epoch = (S.epoch ?? 0) + 1; mpForget(); loading = null;
  photo = null; Object.assign(S, structuredClone(FRESH), { error: '', notice: '', busy: '', draft: null });
  if (mark && hosts.size) setTimeout(boot, 0);   // the page of the account that is there now is loaded: it never stays on the empty shape
}

// a short note that goes away by itself
let noteTimer = null;
const flash = (text, ms = 2600) => { S.notice = text; clearTimeout(noteTimer); noteTimer = setTimeout(() => { S.notice = ''; draw(); }, ms); };

// ---------- loading ----------
async function loadRules() { if (!S.rules) S.rules = (await mpCall('GET', '/rules')).rules; return S.rules; }
// The lists of the hub, loaded TOGETHER. `/friends` already carries the counters, so `/hub` is asked only when `/friends` fails (one request less on every refresh). Each part has its own state: a failing
// part does not hide the others. A late answer of a former account / view is thrown away (S.epoch changes at every account change).
const readSearch = q => { S.searchNews = q.notices ?? []; S.queue = q.state === 'searching' ? q : null; };
async function refreshLists() {
  const epoch = S.epoch;
  const [m, o, f] = await Promise.all([mpCall('GET', '/matches'), mpCall('GET', '/open').catch(() => ({ matches: [] })), mpCall('GET', '/friends').catch(() => null)]);
  const h = f?.counters ? null : await mpCall('GET', '/hub').catch(() => null);
  if (epoch !== S.epoch) return;
  S.matches = m.matches; S.open = o.matches; S.friends = f; S.hub = f?.counters ?? h?.counters ?? null; S.listAt = Date.now();
  // the last word of each conversation, where it is shown
  if (['friends', 'chat'].includes(S.view) || (S.hub?.chatUnread ?? 0) !== (S.chats ?? []).filter(x => x.unread && !x.muted).length) { try { await chat.loadConversations(); } catch { /* the friends are there all the same */ } if (epoch !== S.epoch) return; }
  // the search kept by the server: read only when the counters say that there is one, or something to tell about the last one
  if (S.hub?.mySearch || S.hub?.searchFound || S.hub?.searchClosed) { try { const q = await mpCall('GET', '/queue'); if (epoch === S.epoch) readSearch(q); } catch { /* the next refresh asks again */ } } else { S.searchNews = []; if (S.view !== 'queue') S.queue = null; }
}
const loadQuick = async id => {
  try {
    const r = await mpCall('GET', `/matches/${id}/quick`), same = S.quickOf === id, seen = same ? S.quick.at(-1)?.id ?? 0 : null; S.quick = r.messages; S.quickOf = id; S.reactions = r.reactions ?? S.reactions;
    if (!same) { S.talk = ''; S.talkNews = 0; S.quickFresh = null; return; }
    const fresh = r.messages.filter(x => x.id > seen); if (!fresh.length) return; S.quickFresh = fresh.at(-1).id; for (const x of fresh) startReaction(`quick|${x.id}`);
    const theirs = fresh.filter(x => !x.mine).length; if (theirs && S.talk !== 'reazioni') { S.talkNews = (S.talkNews ?? 0) + theirs; S.talkAt = Date.now(); setTimeout(draw, 9100); }   // the small cloud beside the button goes away by itself
  } catch { if (S.quickOf !== id) { S.quick = []; S.quickOf = null; } }
};
// The diary of the player: what every closed week did to their own party. The server keeps it line by line and gives only the lines of who asks; it is read when the chronicle is opened, then only what is new.
const loadDiary = async m => {
  if (S.diary?.of !== m.id) S.diary = { of: m.id, last: 0, rows: [], ready: false }; const d = S.diary;
  try { for (let page = 0; page < 12; page++) { const { events } = await mpCall('GET', `/matches/${m.id}/events?since=${d.last}`); if (S.diary !== d) return; for (const e of events) if (e.id > d.last) { d.last = e.id; if (e.kind === 'privato') d.rows.push({ week: e.week, text: e.text }); } if (events.length < 200) break; } d.ready = true; d.week = m.game?.week; d.failed = false; } catch { d.failed = true; }
};
async function openMatch(id, { quiet = false } = {}) {
  const data = await mpCall('GET', `/matches/${id}`);
  adopt(data.match, quiet);
  if (!quiet && data.match.mode === 'human') loadQuick(data.match.id).then(() => draw());
  return data.match;
}
function adopt(match, quiet = false) {
  const sig = x => x ? `${x.id}|${x.revision}|${x.status}|${x.week}|${x.turn?.opponentConfirmed}|${x.turn?.confirmed}|${x.extension?.status}|${x.conclude?.status}${x.conclude?.seat ?? ''}|${x.game?.negotiations?.length}|${x.game?.negotiations?.map(n => n.status).join('')}|${x.players?.length}|${x.players?.map(p => p.startConfirmed).join('')}|${x.game?.me?.done?.count ?? 0}` : '';
  const changed = sig(S.match) !== sig(match);
  const weekChanged = !S.match || S.match.id !== match.id || S.match.week !== match.week;
  S.match = match;
  if (weekChanged || !S.plan) { S.plan = emptyPlan(); S.acted = null; }
  if (match.status === 'lobby' && !S.waitSince[match.id]) S.waitSince[match.id] = Date.now();
  if (!quiet || changed) draw();
}
// What changes something on the server goes ONE at a time, in the order of the clicks: nothing pressed is lost while the service answers. The same control pressed twice is one operation; the control stays marked as
// at work (aria-busy, `drawBusy`) until its answer. What only READS the page of a view is `load`, which never holds up a click.
const inLine = new Map(); let line = Promise.resolve(), pressed = '';
function guarded(label, fn) {
  const at = pressed, key = `${label}|${at}`, epoch = S.epoch;
  if (inLine.has(key)) return inLine.get(key).done;
  const done = line.then(async () => {
    if (epoch !== S.epoch) return;
    S.busy = label; S.error = ''; draw();
    try { await fn(); } catch (error) { S.error = error.message; if (error.code === 'login') S.view = 'home'; if (error.data?.errors?.length > 1) S.error = `${error.message} (${error.data.errors.slice(1, 3).join(' ')})`; }
  }).finally(() => { inLine.delete(key); S.busy = ''; draw(); });
  inLine.set(key, { at, done }); line = done.catch(() => {}); drawBusy();
  return done;
}
// The data of a page: the page is on screen at once, the last page asked for is the one that counts (an answer that comes late never takes the player back, an error of a page left behind is not shown).
let page = 0;
async function load(fn) {
  const mine = ++page, epoch = S.epoch, current = () => mine === page && epoch === S.epoch;
  S.loading = true; draw();
  try { await fn(); } catch (error) { if (current()) { S.error = error.message; if (error.code === 'login') S.view = 'home'; } } finally { if (current()) { S.loading = false; draw(); } }
}
// The mark of what is at work, on the controls themselves: written after every drawing, taken away when the answer is there.
function drawBusy() {
  const at = [...inLine.values()].map(item => item.at).filter(Boolean);
  for (const host of hosts) {
    host.toggleAttribute('data-working', at.length > 0 || Boolean(S.loading) || Boolean(S.busy));
    host.querySelectorAll('[data-mp-working]').forEach(el => { el.removeAttribute('data-mp-working'); el.removeAttribute('aria-busy'); });
    for (const sel of at) host.querySelectorAll(sel).forEach(el => { const target = el.matches('form') ? el.querySelector('[type=submit],button:not([type=button])') ?? el : el; target.setAttribute('data-mp-working', ''); target.setAttribute('aria-busy', 'true'); });
  }
}
const selectorOf = (el, name) => `[${name}="${CSS.escape(el.getAttribute(name))}"]${el.dataset.act ? `[data-act="${CSS.escape(el.dataset.act)}"]` : ''}`;

// A decision of the week: sent as soon as it is taken, applied by the server to the track of the player, shown at once with what it changed. It never waits for the opponent. `n` says how many decisions this page had
// seen as done: if an answer was lost on the way the same request changes nothing twice, and the page reads the match again.
const act = (key, step) => guarded('act', async () => {
  const m = S.match, n = m.game.me.done.count;
  try {
    const r = await mpCall('POST', `/matches/${m.id}/turn/act`, { week: m.week, n, step }, { key: null });
    S.acted = { key, act: r.act }; S.plan = emptyPlan(); adopt(r.match);
  } catch (error) {
    if (error.status === 422) throw error;   // refused, with its reason: nothing has changed
    const now = await openMatch(m.id, { quiet: true }).catch(() => null), done = now?.game?.me?.done;
    if (!error.code && done && now.week === m.week && done.count > n) { S.acted = { key, act: done.items.at(-1) }; S.plan = emptyPlan(); return; }   // it had been done: only the answer was lost
    throw error;
  }
});
// a form being filled in (nothing is sent until its own button)
function stage(fn) { fn(S.plan); draw(); }

// ---------- the guided path (mp-wizard.js is loaded only here; the hub asks for it when the browser is idle) ----------
const wizardModule = async () => (wizard ??= await import('./mp-wizard.js?v=20261228-1'));
// `spec`: { opponent, game, friend }, or a draft already made (a rematch). The page underneath stays the one the player came from.
async function openSetup(spec, draft = null) {
  const from = S.view === 'setup' ? S.from : S.view;
  await guarded('rules', async () => {
    const [module] = await Promise.all([wizardModule(), loadRules()]);
    S.draft = draft ? await draft(module) : module.makeDraft(spec);
    S.from = ['match', 'report', 'queue'].includes(from) ? 'home' : from; S.view = 'setup'; wizardTop = true;
    const store = await import('../core/photo-avatar-store.js?v=20261228-1').catch(() => null); photo = store?.photoAvatarOf(photoKey())?.photo ?? null;
  });
  if (S.view === 'setup') focusWizard();
}
const focusWizard = () => { const title = [...hosts].map(host => host.querySelector('.career-wizard #wizard-title')).find(Boolean); if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); } };
function closeSetup() { wizard?.closeLogo(); S.view = S.from ?? 'home'; S.draft = null; S.error = ''; S.joinPreview = null; S.pendingJoin = null; S.pendingSearch = null; S.pendingChallenge = null; S.pendingTournamentCode = null; S.clubTour = null; draw(); }
const wizardContext = host => ({
  d: S.draft, rules: S.rules, preview: S.joinPreview ?? null, friends: S.friends, photo, busy: S.busy === 'create', error: S.error, root: host,
  tournamentFields: S.draft?.opponent === 'tournament' ? `<label class="mpw-field">Nome del torneo<input name="mp_tname" maxlength="40" autocomplete="off" value="${esc(S.tform.name)}" placeholder="Per esempio: Coppa d’autunno" /></label><p class="wizard-hint">Tabellone da ${S.tform.size} partecipanti. Ricevi un codice da dare a chi vuoi.</p>` : '',
  draw: ({ top = false } = {}) => { wizardTop = top; draw(); if (top) focusWizard(); }, cancel: closeSetup, create: () => guarded('create', createMatch), clearError: () => { S.error = ''; },
  editPhoto: remove => editPhotoAvatar(S.draft, remove), setTournamentName: value => { S.tform.name = value; }
});
// The photo behind the avatar of the leader, as in the career: the editor is opened WITH what this device kept (the reduced photo and its framing), so the crop can be changed again, and what it hands back is kept
// under the key of THIS account on THIS device (core/photo-avatar-store.js). Only the illustrated avatar (its structured choices) goes into the draft and to the server: neither the original nor the crop ever leave the device.
const photoKey = () => `mp:${mpAccountKey()}`;
async function editPhotoAvatar(d, remove = false) {
  const [{ openPhotoAvatar }, store] = await Promise.all([import('./photo-avatar.js?v=20261228-1'), import('../core/photo-avatar-store.js?v=20261228-1')]);
  if (remove) { store.removePhotoAvatar(photoKey()); photo = null; return; }
  const result = await openPhotoAvatar({ avatar: d.avatar, gender: d.gender, source: store.photoAvatarOf(photoKey()) });
  if (!result?.avatar) return;
  d.avatar = result.avatar;
  try { if (result.removeSource) store.removePhotoAvatar(photoKey()); else if (result.source) store.savePhotoAvatar(photoKey(), result.source); } catch (error) { S.error = error.message; }
  photo = store.photoAvatarOf(photoKey())?.photo ?? null;
}
const waitStore = () => JSON.parse(localStorage.getItem('politicando.mp.wait') || '{}');
const keepWait = (id, seconds) => localStorage.setItem('politicando.mp.wait', JSON.stringify({ ...waitStore(), [id]: seconds }));
const enter = async (id, notice = '') => { await openMatch(id); S.view = 'match'; S.tab = 'turno'; S.draft = null; if (notice) S.notice = notice; await refreshLists().catch(() => {}); };
// the match found by the server: opening it is also having read the notice about it
const enterFound = async id => { S.queue = null; S.searchNews = []; mpCall('POST', '/queue/seen', { id }).catch(() => {}); await enter(id, 'Avversario trovato: controlla le regole e conferma.'); };
// whether this phone will really be told (the website never is): only what the system and the account say, nothing is asked here
async function askPush() { try { const push = await import('../core/push-client.js?v=20261228-1'); if (!push.pushSupported()) { S.pushOn = null; return; } const state = await push.pushState(); S.pushOn = Boolean(state.permission === 'granted' && state.enabled && state.thisDevice); if (S.view === 'queue') draw(); } catch { S.pushOn = null; } }
async function openSearch() { const q = await mpCall('GET', '/queue'); if (q.state === 'matched') return enterFound(q.id); readSearch(q); S.view = S.queue ? 'queue' : 'home'; if (S.queue) askPush(); else await refreshLists(); }
async function createMatch() {
  const d = S.draft; await wizard.sendLogo(d);
  const player = wizard.playerOf(d, { preview: S.joinPreview, rules: S.rules });
  if (d.opponent === 'join' && S.pendingSearch) {
    const r = await mpCall('POST', '/lobby/join', { id: S.pendingSearch, player }); S.pendingSearch = null; S.joinPreview = null;
    if (r.state === 'matched') return enterFound(r.id);
    S.queue = r; S.searchNews = []; S.view = 'lobby'; S.draft = null; S.notice = 'Qualcuno è arrivato un attimo prima di te. La tua ricerca con le stesse regole resta aperta.'; return;
  }
  if (d.opponent === 'join') {
    const r = S.pendingChallenge ? await mpCall('POST', `/challenges/${S.pendingChallenge}/respond`, { accept: true, player }) : S.pendingJoin ? await mpCall('POST', `/matches/${S.pendingJoin}/join`, { player }) : await mpCall('POST', '/join', { code: S.joinCode, player });
    S.pendingChallenge = null; S.pendingJoin = null; S.joinCode = ''; return enter(r.id);
  }
  if (d.opponent === 'tjoin' && S.clubTour) { clubs.joinedTour(await mpCall('POST', `/clubs/tours/${S.clubTour}/join`, { player })); S.clubTour = null; S.view = 'clubs'; S.draft = null; return; }
  if (d.opponent === 'tjoin') {
    const r = S.pendingTournamentCode ? await mpCall('POST', '/tournaments/join', { code: S.pendingTournamentCode, player }) : await mpCall('POST', `/tournaments/${S.tournamentJoin}/accept`, { player });
    S.pendingTournamentCode = null; S.tournament = r.tournament; S.tournamentCode = null; S.view = 'tournament'; S.draft = null; return;
  }
  // every NEW match is of the second version: the goal and the scenario are NOT sent, the server gives both players the same ones
  const config = wizard.configOf(d);
  if (d.opponent === 'tournament') { const r = await mpCall('POST', '/tournaments', { size: S.tform.size, ...(S.tform.name.trim() ? { name: S.tform.name.trim() } : {}), config, player }); S.tournament = r.tournament; S.tournamentCode = r.code; S.view = 'tournament'; S.draft = null; return; }
  if (d.opponent === 'queue') {
    const r = await mpCall('POST', '/queue', { config, player, prefs: { days: d.searchDays, wait: d.waitSeconds } }); S.queueKeep = false; askPush(); S.waitSeconds = d.waitSeconds;
    if (r.state === 'matched') return enter(r.id);
    S.queue = r; S.searchNews = []; S.view = 'queue'; S.draft = null; return;
  }
  if (d.opponent === 'friend') { const r = await mpCall('POST', '/challenges', { username: d.friend, config, player }); return enter(r.id, `Sfida inviata a ${d.friend}: scade tra 48 ore.`); }
  const r = await mpCall('POST', '/matches', { config, player, mode: d.opponent === 'ai' ? 'ai' : 'human', visibility: d.opponent === 'open' ? 'open' : 'private', aiLevel: d.aiLevel });
  if (r.code) (S.codeInfo ??= {})[r.id] = r;   // shown once, kept only in this page
  keepWait(r.id, d.waitSeconds);
  await enter(r.id);
}
// The rematch is a direct challenge to the same player, with the rules of the match just played: the sender may change length and times before sending. When the opponent is not reachable any more the page says so and
// offers a new private match. Against the computer it opens the guided path on its summary, already filled in.
function rematch(m) {
  if (m.mode === 'ai') return openSetup({}, module => module.draftFromMatch(m, S.rules));
  const rival = m.players.find(p => p.seat !== m.me), c = m.config;
  S.rematch = { id: m.id, to: rival?.name ?? 'avversario', config: c.game ? { game: c.game, format: c.format, weeks: c.weeks, turnHours: c.turnHours, timeout: c.timeout, asyncHours: c.asyncHours, liveSeconds: !c.liveSeconds || S.rules?.v2?.liveSeconds.includes(c.liveSeconds) ? c.liveSeconds : S.rules?.v2?.liveSeconds[0] ?? c.liveSeconds } : { scenario: c.scenario, objective: c.objective, mode: c.mode, weeks: c.weeks, turnHours: c.turnHours, timeout: c.timeout, reform: c.reform ?? null }, unavailable: rival?.deleted ? 'L’avversario non è più raggiungibile.' : '' };
  S.view = 'rematch'; S.error = ''; draw();
}

// ---------- drawing ----------
// The shape of the hub that appears at once while the service answers, marked as busy for the screen readers. It is replaced as soon as the rules arrive.
const skeleton = () => '<div class="mp-skeleton" aria-busy="true" aria-live="polite"><span class="visually-hidden">Carico il multiplayer…</span><div class="mp-sk-bar"></div><div class="mp-games"><div class="mp-sk-tile"></div><div class="mp-sk-tile"></div></div><div class="mp-sk-row"></div><div class="mp-sk-row"></div></div>';
const stop = (title, text, action = '', alert = false) => `<div${alert ? ' role="alert"' : ''}>${sectionHero({ kicker: 'MULTIPLAYER', title, lead: text, icon: 'users', actions: action })}</div>`;
const RETRY = '<button type="button" class="primary-button" data-mp-retry>Riprova</button>';
const available = () => mpAvailable() && mpSignedIn() && S.rules && !['off', 'offline', 'timeout', 'error'].includes(S.status);
function body(host) {
  if (!mpAvailable()) return stop('Serve il sito pubblicato', 'Il multiplayer si gioca con un account, sul sito. Da questa copia locale non è raggiungibile.');
  if (!mpSignedIn()) return stop('Serve un account', 'Le sfide si giocano con il tuo account, così nessuno può muovere al posto tuo. Accedi o registrati dal menu principale.', host.dataset.from === 'menu' ? '<button type="button" class="primary-button" data-menu="account">Accedi o registrati</button>' : '');
  if (S.status === 'off') return stop('Non ancora attivo', 'Il multiplayer non è attivo su questo sito: è in prova sul sito di test.');
  if (S.status === 'offline') return stop('Connessione assente', 'Controlla la rete: le tue partite restano sul server.', RETRY, true);
  if (S.status === 'timeout') return stop('Il servizio non risponde', 'Le tue partite restano sul server: riprova tra poco.', RETRY, true);
  if (S.status === 'error') return stop('Il servizio ha avuto un problema', 'Le tue partite restano sul server: riprova tra poco.', RETRY, true);
  if (!S.rules) return S.rulesError ? stop('Non riesco a caricare le regole', S.rulesError, RETRY, true) : skeleton();
  const view = S.view === 'setup' ? S.from ?? 'home' : S.view;
  if (view === 'match' && S.match) return matchPage(S.match);
  if (career && careerView(view)) return careerView(view)();
  if (view === 'lobby' && lobby) return lobby.lobbyPage(career);
  const extra = career ? { games: career.gamesBlock, invites: career.invitesBlock, tournaments: clubs.cupsBlock }[view]?.() ?? '' : '';
  return extra + (({ games: () => social.gamesPage(Boolean(career)), chat: chat.chatPage, friends: social.friendsPage, invites: () => social.invitesPage(Boolean(career)), queue: social.queuePage, stats: () => social.statsPage({ ladders: career?.laddersBlock() ?? '' }), tournaments: social.tournamentsPage, tournament: social.tournamentPage, settings: social.settingsPage, report: social.reportPage, rematch: social.rematchPage })[view] ?? (() => social.hubPage(Boolean(career), career?.entry() ?? '', career?.C.data?.open?.length ?? 0)))();
}
const TITLE = { clubs: 'Club', lobby: 'Sfide aperte', 'career-new': 'Nuova partita', 'career-room': 'La partita', 'career-preview': 'Le regole', games: 'Le mie partite', chat: 'Chat', friends: 'Amici', invites: 'Inviti e codici', queue: 'Ricerca di un avversario', stats: 'Classifiche', tournaments: 'Tornei', tournament: 'Torneo', settings: 'Privacy', report: 'Segnala o blocca', rematch: 'Rivincita' };
const titleNow = () => { const m = S.view === 'match' ? S.match : null; if (!m) return TITLE[S.view] ?? 'Multiplayer'; const p = playing(); return p ? matchPages(p).find(([id]) => id === S.tab)?.[1] ?? 'Turno' : ['finished', 'abandoned'].includes(m.status) ? 'Risultato' : m.game ? 'Il tuo percorso' : 'Sala d’attesa'; };
const EXIT = { menu: { note: 'Torna al menu principale', attrs: 'data-menu="multiplayer"' }, career: { note: 'Torna alla carriera', attrs: 'data-nav="panoramica"' } };
// A finger already down on a button: a drawing that comes from the network waits for the finger to leave, or the button would be replaced under it and the tap would be lost.
let holding = 0, waiting = false;
const onHold = () => { holding = Date.now(); };
const onRelease = () => { holding = 0; if (waiting) setTimeout(() => { if (waiting && !holding) draw(); }, 0); };
function draw() {
  keepNames('match', S.match ? [...(S.match.players ?? []), ...Object.values(S.match.game?.parties ?? {})].flatMap(p => [p.party, p.name, p.leader]) : []);
  keepNames('giocatori', [S.me?.name, S.reportTo, S.chat?.with, ...Object.keys(S.cards ?? {}), ...wantedCards].filter(Boolean));
  if (holding && Date.now() - holding < 700) { if (!waiting) { waiting = true; setTimeout(() => { if (waiting) { holding = 0; draw(); } }, 720); } return; }
  waiting = false;
  syncAccount();
  for (const host of hosts) {
    const open = S.view === 'setup' && S.draft && wizard && available(), ctx = open ? wizardContext(host) : null;
    const notes = `${S.error && !open ? `<p class="mp-error" role="alert"><span>${esc(S.error)}</span><button type="button" data-mp-dismiss aria-label="Chiudi l’avviso">×</button></p>` : ''}${S.notice ? `<p class="mp-notice" role="status">${esc(S.notice)}</p>` : ''}`;
    drawShell(host, { ...(S.view === 'match' && S.match ? { talkButton: talkButton(S.match), talk: talkPanel(S.match) } : {}), title: titleNow(), body: notes + body(host), wizard: open ? wizard.wizardView(ctx) : '', exit: EXIT[host.dataset.from] ?? EXIT.career, user: mpSignedIn() ? S.me?.name ?? '' : '', page: `${S.view === 'setup' ? S.from ?? 'home' : S.view}|${S.view === 'chat' ? S.chat?.with ?? '' : S.view === 'report' ? S.reportDone ? 'done' : '' : S.view === 'match' ? `${S.match?.id}|${S.match?.status}|${S.tab}` : S.view === 'tournament' ? S.tournament?.id : ''}`, top: wizardTop });
    clubs?.paintClubs(host);
    // the final screen is announced with its entry animation ONCE per match; a later redraw of the same result does not replay it
    const result = host.querySelector('.mp-final');
    if (result && S.match?.id && S.animatedResult !== S.match.id) { S.animatedResult = S.match.id; result.classList.add('is-new'); if (result.classList.contains('tone-good') && S.me?.equipped?.vittoria) import('./profile-items.js?v=20261228-1').then(m => m.playEffect(S.me.equipped.vittoria, { host: result, caption: S.me.name })).catch(() => {}); }
  }
  wizardTop = false; drawBusy(); askCards(); askLogos(); for (const host of hosts) { chat.settleChat(host); settleBoards(host); resumeScene(host); resumeReactions(host); if (S.view === 'setup') wizard?.paintLogo(host, S.draft); }
}
// The portraits of the players named in what was just drawn: one request for all of them, once for each name (a name that does not answer stays a monogram).
// the uploaded logos of the parties on screen, asked once each (ui/mp-shell.js logoOf)
function askLogos() { for (const id of [...wantedLogos].slice(0, 4)) { wantedLogos.delete(id); S.logos[id] = null; const epoch = S.epoch; mpCall('GET', `/logos/${id}`).then(r => { if (S.epoch !== epoch) return; S.logos[id] = r.image; draw(); }).catch(() => {}); } }
let askingCards = false;
onBoardDrawn(() => { askCards(); });   // (the portraits of the rows that have just arrived)
async function askCards() {
  if (askingCards || !wantedCards.size || !mpSignedIn() || S.status !== 'on') return;
  askingCards = true; const names = [...wantedCards].slice(0, 60), epoch = S.epoch; names.forEach(name => wantedCards.delete(name));
  try { const { cards } = await mpCall('POST', '/cards', { names }); if (epoch === S.epoch) for (const name of names) S.cards[name] = cards?.[name] ?? null; }
  catch { if (epoch === S.epoch) for (const name of names) S.cards[name] = null; }
  askingCards = false; if (epoch === S.epoch && names.some(name => S.cards[name]?.open)) draw();
}
// Who the player is for the others: the public name (never the login), whether it was chosen, what is worn.
async function loadMe() { const epoch = S.epoch; try { const { profile } = await accountCall('/api/account/profile'); if (epoch === S.epoch) S.me = { name: profile.name, named: profile.named, equipped: profile.equipped }; } catch { /* without it the page only lacks the name */ } }
globalThis.addEventListener?.('politicando:profile', () => { if (!hosts.size || !mpSignedIn()) return; S.cards = {}; loadMe().then(() => draw()); });
const relationWith = name => { const f = S.friends, is = list => (list ?? []).some(item => item.username === name); return name === S.me?.name ? 'me' : is(f?.friends) ? 'friend' : is(f?.outgoing) ? 'sent' : is(f?.incoming) ? 'received' : 'none'; };
async function openWho(name) {
  const { openPlayerSheet } = await import('./player-sheet.js?v=20261228-1');
  const choice = await openPlayerSheet({ name, relation: relationWith(name), read: () => mpCall('GET', `/users/${encodeURIComponent(name)}/profile`, null, { fresh: true }) });
  if (choice === 'challenge') return ACTIONS.mpChallenge({ mpChallenge: name }); if (choice === 'report') return ACTIONS.mpReport({ mpReport: name });
  if (choice === 'add') return friendsCall('/friends/request', { username: name }, async () => { flash('Richiesta inviata.'); });
}

// A tap on a phone notification leads here (core/push-client.js keeps the route until the page is ready): the friends, or the match of the event. A match that is not there any more (finished, left) is
// not an error: the page stays on the home, with a note.
async function applyPendingRoute() {
  if (!hasPendingRoute() || S.status !== 'on' || !mpSignedIn()) return;
  const target = takePendingRoute();
  if (!target) return;
  if (target.view === 'chat') { await load(refreshLists); const next = S.chats?.find(x => x.unread) ?? S.chats?.[0]; if (next) return openChat(next.with); return goTo('friends'); }
  if (target.view === 'tournaments') return goTo('tournaments');
  if (['friends', 'invites'].includes(target.view)) { S.view = target.view; S.error = ''; await load(refreshLists); return; }
  if (target.view === 'search') { await guarded('queue', openSearch); draw(); return; }
  if (target.view === 'career') { 
    try { if (!career) await openCareers(); await career.openTie(target.room); } catch { S.view = 'home'; S.notice = 'La partita della notifica non è più disponibile.'; }
    draw(); return;
  }
  if (target.view === 'match') {
    await guarded('open', async () => { await openMatch(target.match); S.view = 'match'; S.tab = 'turno'; });
    if (S.error) { S.view = 'home'; S.match = null; S.notice = 'La partita della notifica non è più disponibile.'; S.error = ''; }
    draw();
  }
}
// The start: the SHELL (the page, the tabs, the skeleton) is drawn at once by connectedCallback; here the service is checked (with a timeout, the four states told apart) and then the rules and the lists load
// in PARALLEL. A failure of the rules shows the error and a Retry button, never an endless «loading».
async function boot() {
  if (loading) return loading;
  const epoch = S.epoch;
  loading = (async () => {
    try {
      const { mpStatus } = await import('../core/mp-client.js?v=20261228-1');
      const status = await mpStatus();
      if (epoch !== S.epoch) return;
      S.status = status.enabled ? 'on' : 'off'; S.link = status.state ?? (status.enabled ? 'on' : 'disabled');
      if (status.enabled && mpSignedIn()) {
        draw();
        const [rules] = await Promise.allSettled([loadRules(), refreshLists().catch(error => { S.error = error.message; }), loadMe(), openCareers()]);
        if (rules.status === 'rejected') S.rulesError = rules.reason?.message || 'Non riesco a caricare le regole del multiplayer.';
        else S.rulesError = '';
      } else if (!status.enabled && status.state && status.state !== 'disabled') S.status = status.state;   // offline / timeout / error: not «not active»
    } catch (error) { S.error = error.message; S.rulesError = error.message; }
    loading = null; draw(); applyPendingRoute(); (globalThis.requestIdleCallback ?? (fn => setTimeout(fn, 800)))(() => { if (S.rules) wizardModule().then(module => module.prefetch?.()).catch(() => {}); });
  })();
  return loading;
}
// The light polling of the page. Everything is paused while the page is hidden (a slow beat of a few minutes keeps the counters fresh), and the presence heartbeat is sent only while the page is open, signed in
// and on: closing the page lets the presence expire by itself on the server.
const beat = async () => {
  if (S.status !== 'on' || !mpSignedIn()) return;
  const gap = document.hidden ? 180000 : (S.rules?.social?.heartbeatSeconds ?? 45) * 1000;
  if (Date.now() - S.beatAt < gap - 1000) return;
  S.beatAt = Date.now();
  try { const r = await mpCall('POST', '/presence', { state: 'online', matchId: S.view === 'match' && S.match?.status === 'running' ? S.match.id : undefined }, { key: null }); if (r.counters) { S.hub = r.counters; if (S.view === 'home') draw(); } } catch { /* offline: the presence expires, nothing else to do */ }
};
function poll() {
  clearInterval(timer);
  timer = setInterval(async () => {
    if (!hosts.size || S.busy) return;
    const fast = S.view === 'match' && S.match?.config?.format === 'live' && ['ready', 'running'].includes(S.match.status);   // a live session is polled every 3 s, everything else every 6
    if (!fast && Date.now() - (S.tickAt ?? 0) < 5500) return;
    S.tickAt = Date.now();
    await beat();
    if (document.hidden) return;
    try {
      if (S.view === 'match' && S.match && ['lobby', 'ready', 'running'].includes(S.match.status)) { const before = S.match; const m = await openMatch(S.match.id, { quiet: true }); if (m.status === 'lobby' && S.match.id === before.id) draw(); if (m.mode === 'human' && Date.now() - S.pollAt > (S.talk ? 6000 : 11000)) { S.pollAt = Date.now(); await loadQuick(m.id); draw(); } if (m.chat && (S.talk === 'chat' || S.expanded['match-chat']) && S.chat?.with === rivalName(m) && await chat.pollThread()) draw(); }
      else if (S.view === 'queue') {
        const q = await mpCall('GET', '/queue');
        if (q.state === 'matched') { await enterFound(q.id); draw(); }
        else if (q.state === 'searching') { S.queue = q; draw(); }
        else { readSearch(q); S.view = 'home'; await refreshLists(); draw(); }
      }
      else if (S.view === 'lobby') { const before = S.view; if (Date.now() - S.listAt > 20000) await Promise.all([refreshLists(), career?.load(true).catch(() => {})]).catch(() => {}); await readLobby(); if (S.view === before || S.view === 'match') draw(); }
      else if (S.view === 'chat') { if (await chat.pollThread()) draw(); if (Date.now() - S.listAt > 20000) { await refreshLists(); draw(); } }
      else if (['friends', 'invites', 'games'].includes(S.view) && Date.now() - S.listAt > 20000 && mpSignedIn() && S.status === 'on') { await refreshLists(); draw(); }
      else if (S.view === 'home' && Date.now() - S.listAt > 12000 && mpSignedIn() && S.status === 'on') { await refreshLists(); draw(); }
    } catch { /* offline: try again at the next beat */ }
  }, 3000);
  clearInterval(tick);
  tick = setInterval(() => { for (const host of hosts) { host.querySelectorAll('[data-mp-countdown]').forEach(node => { node.textContent = countdown(node.dataset.mpCountdown); }); } if (S.match?.status === 'lobby') { const limit = JSON.parse(localStorage.getItem('politicando.mp.wait') || '{}')[S.match.id] ?? 45; if (Math.floor((Date.now() - (S.waitSince[S.match.id] ?? Date.now())) / 1000) === limit) draw(); } }, 1000);
  document.removeEventListener('visibilitychange', onVisible); document.addEventListener('visibilitychange', onVisible);
}
function onVisible() { if (!document.hidden && hosts.size && S.status === 'on' && mpSignedIn() && !S.busy) { S.beatAt = 0; beat(); if (S.view === 'lobby') readLobby().then(draw).catch(() => {}); if (['friends', 'invites', 'home', 'games', 'chat'].includes(S.view)) refreshLists().then(draw).catch(() => {}); } }

// The confirmation is the game's own dialog (app.js: title, description, «Annulla» always there, focus on the safe button, Escape = cancel, keyboard trap): never the native browser dialog. After it the
// focus returns to the button that asked, or to the page when the page was drawn again.
async function confirmAction(opener, spec) {
  const ask = globalThis.__politicandoConfirm;
  const key = opener ? Object.keys(opener.dataset)[0] : null, value = key ? opener.dataset[key] : null;
  if (typeof ask !== 'function') return false;   // no dialog available: nothing destructive happens
  const answer = await ask({ cancelLabel: 'Annulla', ...spec });
  const back = () => { const sel = key ? `[data-${key.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}="${CSS.escape(value)}"]` : null; const target = (sel && [...hosts].map(host => host.querySelector(sel)).find(Boolean)) || [...hosts][0]?.querySelector('button, [href]'); target?.focus?.({ preventScroll: true }); };
  setTimeout(back, 0);
  return Boolean(answer?.ok);
}
// ---------- the controls ----------
const post = (path, data = {}) => mpCall('POST', path, data);
const friendsCall = (path, data, after) => guarded('social', async () => { await post(path, data); S.friends = await mpCall('GET', '/friends'); if (after) await after(); });
const levelOf = t => t.closest('.mp-ai-pick')?.querySelector('[data-mp-ai-level]')?.value ?? 'medio';
const joinWith = (ask, keep) => guarded('join', async () => { await loadRules(); S.joinPreview = (await post('/join/preview', ask)).preview; S.pendingJoin = null; S.pendingSearch = null; S.pendingChallenge = null; Object.assign(S, keep); }).then(() => S.joinPreview && !S.error ? openSetup({ opponent: 'join' }) : null);
const rivalName = m => m?.players?.find(p => p.seat !== m.me)?.name ?? '';
async function openChat(name) { S.view = 'chat'; S.error = ''; S.chatFrom = null; await chat.openThread(name); if (!S.friends) await load(refreshLists); }
// The result of a finished match was on screen and the player leaves it for the home (of the Multiplayer or of the game): said once for each match. The page only says it.
const leftResult = m => { if (!m || !['finished', 'abandoned'].includes(m.status) || S.animatedResult !== m.id || S.closedResult === m.id) return; S.closedResult = m.id; setTimeout(() => globalThis.dispatchEvent?.(new CustomEvent('politicando:match-closed', { detail: { id: m.id } })), 350); };
async function goTo(view) {
  if (view === 'home' && S.view === 'match') leftResult(S.match);
  S.view = view; S.error = '';
  const epoch = S.epoch;
  if (view === 'games') { S.gamesTab = 'aperte'; S.gamesAll = false; }
  if (view === 'friends') {
    // the structure is drawn at ONCE (with what this account already has: stale-while-revalidate, never another account's data); the lists and the activity of the friends load independently of each other
    S.activityState = 'loading'; draw();
    mpCall('GET', '/friends/activity').then(r => { if (S.epoch === epoch) { S.activity = r.activity ?? []; S.activityState = 'ready'; draw(); } }).catch(() => { if (S.epoch === epoch) { S.activityState = 'error'; draw(); } });
    await load(refreshLists);
  }
  if (['invites', 'games'].includes(view)) await load(refreshLists);
  if (view === 'chat') { await load(refreshLists); if (S.chat?.with) return openChat(S.chat.with); }
  if (view === 'home') { S.match = null; await load(refreshLists); }
  if (view === 'lobby') { await lobbyModule(); draw(); await Promise.all([readLobby(), career?.load(true).catch(() => {}), S.listAt ? null : refreshLists().catch(() => {})]); }
  if (view === 'stats') { S.stats = null; S.ranking = null; await load(async () => { [S.stats] = await Promise.all([mpCall('GET', '/stats').then(r => r.stats), loadRanking(S.rkScope)]); }); }
  if (['clubs', 'tournaments'].includes(view)) clubs?.loadClubs().then(() => { if (S.view === view) draw(); }).catch(() => {});   // (what is already here is shown at once)
  if (view === 'tournaments') await load(async () => { S.tournaments = await mpCall('GET', '/tournaments'); });
  if (view === 'settings') await load(async () => { [S.settings, S.blocks] = await Promise.all([mpCall('GET', '/settings').then(r => r.settings), mpCall('GET', '/blocks').then(r => r.blocks ?? [])]); });
  draw();
}
// the ranking in progress and the permanent one come from one route, the seasons that are over from another: two archives that never mix
const seasonBoard = async (season, page = 1) => (await mpCall('GET', `/ranking/history?season=${encodeURIComponent(season)}&page=${page}`)).history;
const boardRow = r => ({ position: r.position, name: r.username, me: r.you, score: r.score, played: r.played, note: `${r.won} vinte, ${r.lost} perse${r.reliability != null ? `, affidabilità ${r.reliability}%` : ''}` });
async function loadRanking(scope) {
  if (scope !== 'history') {
    const ask = scope === 'world' ? '?season=world' : '', page = rk => ({ rows: rk.board.map(boardRow), total: rk.total ?? rk.board.length, own: rk.own ? boardRow(rk.own) : null });
    S.ranking = (await mpCall('GET', `/ranking${ask}`)).ranking; const season = S.ranking.season;
    setBoard('stagione', { key: season, first: page(S.ranking), face: (row, how) => playerFace(row.name, 32, how), fetchPage: async (from, limit) => page((await mpCall('GET', `/ranking?season=${encodeURIComponent(season)}&from=${from}&limit=${limit}`)).ranking) }); return;
  }
  const list = (await mpCall('GET', '/ranking/seasons')).history, wanted = list.seasons.find(item => item.season === S.history?.board?.season) ?? list.seasons[0];
  S.history = { ...list, board: wanted ? await seasonBoard(wanted.season) : null };
  S.ranking ??= (await mpCall('GET', '/ranking')).ranking;
}
const LEAVE = m => m?.game ? ['Lasciare questa partita?', 'Se la partita è in corso la perdi, e l’avversario vince a tavolino. La scelta non si può annullare.', 'Lascia la partita'] : ['Annullare questa partita?', 'Non è ancora cominciata: si chiude per entrambi e non conta per la classifica.', 'Annulla la partita'];
// One entry for each control: the first attribute of the list found on the control is what it does. `d` is its dataset, `t` the control, `m` the match on screen.
const ACTIONS = {
  mpMore: (d, t, m, host) => openSheet(host), mpLess: (d, t, m, host) => { closeSheet(host); host.querySelector('[data-mp-more]')?.focus(); },
  mpZone: d => { S.pollZone = d.mpZone || null; draw(); },
  mpGoto: (d, t, m, host) => { S.expanded[d.mpGoto] = true; S.tab = PAGE_OF[d.mpGoto] ?? 'turno'; draw(); const box = host.querySelector(`#${CSS.escape(d.mpGoto)}, [data-mp-fold="${CSS.escape(d.mpGoto)}"]`); box?.scrollIntoView({ block: 'start', behavior: 'smooth' }); box?.querySelector('summary, button:not([disabled]), select')?.focus({ preventScroll: true }); },
  mpView: (d, t, m, host) => { closeSheet(host); return goTo(d.mpView); },
  mpTab: (d, t, m, host) => { closeSheet(host); S.tab = d.mpTab; if (S.match) S.view = 'match'; draw(); if (S.tab === 'cronaca' && m?.game && (S.diary?.of !== m.id || S.diary.week !== m.game.week)) loadDiary(m).then(draw); },
  // play
  mpLobby: async d => { (await lobbyModule()).openLobby(d.mpLobby); return goTo('lobby'); },
  mpLobbyFormat: d => { S.lobby.format = d.mpLobbyFormat; draw(); },
  mpLobbyGame: async d => { (await lobbyModule()).openLobby(d.mpLobbyGame); draw(); return guarded('lobby', readLobby); },
  mpLobbyRetry: () => guarded('lobby', readLobby),
  // a search picked in the list: its rules first, then my character; the server pairs the two only if it is still open
  mpLobbyJoin: d => { const row = S.lobby?.data?.searches.find(q => q.id === d.mpLobbyJoin); return guarded('join', async () => { await loadRules(); const { preview } = await post('/lobby/join', { id: d.mpLobbyJoin, preview: true }); S.joinPreview = { ...preview, lobby: true, host: { name: row?.name ?? null } }; S.pendingSearch = d.mpLobbyJoin; S.pendingJoin = null; S.pendingChallenge = null; }).then(async () => { if (S.joinPreview && !S.error) return openSetup({ opponent: 'join' }); await readLobby(); draw(); }); },
  mpNew: d => { S.joinPreview = null; S.pendingSearch = null; S.pendingChallenge = null; S.tournamentJoin = d.mpTid ?? null; S.clubTour = null; return openSetup({ opponent: d.mpNew || null, game: d.mpGame ?? null }); },
  mpChallenge: d => { S.joinPreview = null; S.pendingChallenge = null; return openSetup({ opponent: 'friend', friend: d.mpChallenge }); },
  mpOpen: d => { const mine = page; return guarded('open', async () => { await openMatch(d.mpOpen); if (mine !== page) { if (S.view !== 'match') S.match = null; return; } S.view = 'match'; S.tab = 'turno'; }); },
  mpJoinOpen: d => joinWith({ matchId: d.mpJoinOpen }, { pendingJoin: d.mpJoinOpen }),
  mpChAccept: d => joinWith({ challengeId: d.mpChAccept }, { pendingChallenge: d.mpChAccept }),
  mpChDecline: d => friendsCall(`/challenges/${d.mpChDecline}/respond`, { accept: false }),
  mpChCancel: d => friendsCall(`/challenges/${d.mpChCancel}/cancel`, {}, refreshLists),
  mpDismiss: () => { S.error = ''; draw(); },
  mpRetry: () => { S.status = undefined; S.rulesError = ''; S.error = ''; draw(); return boot(); },
  // friends
  mpWho: d => openWho(d.mpWho),
  mpProfile: d => guarded('profile', async () => { if (S.profiles[d.mpProfile]) delete S.profiles[d.mpProfile]; else S.profiles[d.mpProfile] = (await mpCall('GET', `/users/${encodeURIComponent(d.mpProfile)}/profile`)).profile; }),
  mpFrSend: d => friendsCall('/friends/request', { username: d.mpFrSend }, async () => { if (S.fsearch.q) S.fsearch.users = (await mpCall('GET', `/users?q=${encodeURIComponent(S.fsearch.q)}`)).users; }),
  mpFrAccept: d => friendsCall('/friends/respond', { username: d.mpFrAccept, accept: true }),
  mpFrDecline: d => friendsCall('/friends/respond', { username: d.mpFrDecline, accept: false }),
  mpFrCancel: d => friendsCall('/friends/cancel', { username: d.mpFrCancel }),
  mpFrRemove: async (d, t) => { if (await confirmAction(t, { kicker: 'AMICI', title: `Rimuovere ${d.mpFrRemove} dagli amici?`, body: 'Le sfide in attesa tra voi vengono annullate. Potrete sempre inviare una nuova richiesta.', confirmLabel: 'Rimuovi amico', tone: 'danger' })) return friendsCall('/friends/remove', { username: d.mpFrRemove }); },
  mpReport: d => { S.reportTo = d.mpReport; S.reportFrom = S.view; S.reportDone = null; S.reportMessage = d.mpReportMessage ? S.chat?.messages.find(x => x.seq === Number(d.mpReportMessage)) ?? null : null; S.view = 'report'; S.error = ''; draw(); },
  mpBlock: async (d, t) => { const name = d.mpBlock; if (await confirmAction(t, { kicker: 'BLOCCO', title: `Bloccare ${name}?`, body: 'Finisce l’amicizia, la chat si chiude e le sfide in attesa si annullano. Le partite cominciate continuano. Puoi sbloccare quando vuoi da Privacy.', confirmLabel: 'Blocca', tone: 'danger' })) return guarded('block', async () => { await post('/blocks', { username: name }); S.reportDone = { ...(S.reportDone ?? {}), blocked: true }; if (S.chat?.with === name) S.chat = null; S.view = 'report'; await refreshLists(); }); },
  // the chat between friends
  mpChat: (d, t, m, host) => { closeSheet(host); return openChat(d.mpChat); },
  mpcOlder: () => chat.loadOlder(),
  mpcTray: () => { const c = chat.chatNow(); c.tray = !c.tray; draw(); },
  mpcReact: d => { chat.sendReaction(d.mpcReact); },
  mpcRetry: d => chat.retry(d.mpcRetry), mpcBack: d => chat.takeBack(d.mpcBack),
  mpcMute: d => guarded('chat', async () => { S.expanded['chat-menu'] = false; await chat.setMuted(d.mpcMute, d.value === '1'); flash(d.value === '1' ? 'Chat silenziata: niente avvisi per i suoi messaggi.' : 'Avvisi riattivati.'); }),
  mpcClear: async (d, t) => { if (await confirmAction(t, { kicker: 'CHAT', title: 'Svuotare la chat?', body: 'I messaggi spariscono dalla tua lista. L’altra persona continua a vedere i suoi.', confirmLabel: 'Svuota', tone: 'danger' })) return guarded('chat', async () => { S.expanded['chat-menu'] = false; await chat.clearThread(d.mpcClear); }); },
  mpReactLocked: d => { flash(chat.lockedNote(d.mpReactLocked), 4200); draw(); },
  mpGames: d => { S.gamesTab = d.mpGames; draw(); }, mpGamesAll: () => { S.gamesAll = true; draw(); },
  mpUnblock: d => guarded('block', async () => { await mpCall('DELETE', `/blocks/${encodeURIComponent(d.mpUnblock)}`); S.blocks = (await mpCall('GET', '/blocks')).blocks ?? []; }),
  // the search of an opponent
  mpQueueWait: () => { S.queueKeep = true; draw(); },
  mpQueueCancel: () => guarded('queue', async () => { const r = await mpCall('DELETE', '/queue'); S.queue = null; if (r.state === 'matched') return enterFound(r.id); if (S.view === 'lobby') await readLobby(); else S.view = 'home'; await refreshLists(); flash('Ricerca annullata.'); }),
  mpQueueOpen: () => guarded('queue', openSearch),
  mpQueueRetry: d => guarded('queue', async () => { const r = await post('/queue/retry', { id: d.mpQueueRetry }); S.queueKeep = false; askPush(); if (r.state === 'matched') return enterFound(r.id); S.queue = r; S.searchNews = []; S.view = 'queue'; }),
  mpQueueSeen: d => guarded('queue', async () => { S.searchNews = (await post('/queue/seen', { id: d.mpQueueSeen })).notices ?? []; }),
  mpQueueAi: (d, t) => guarded('queue', async () => { const r = await post('/queue/ai', { level: levelOf(t) }); S.queue = null; await enter(r.id); }),
  // tournaments
  mpTsize: d => { S.tform.size = Number(d.mpTsize); draw(); },
  mpTour: d => guarded('tour', async () => { S.tournament = (await mpCall('GET', `/tournaments/${d.mpTour}`)).tournament; S.tournamentCode = null; S.view = 'tournament'; }),
  mpTdecline: d => guarded('tour', async () => { await post(`/tournaments/${d.mpTdecline}/decline`); S.tournaments = await mpCall('GET', '/tournaments'); S.view = 'tournaments'; }),
  mpTwithdraw: async (d, t) => { const owner = S.tournament?.owner; if (await confirmAction(t, { kicker: 'TORNEO', title: owner ? 'Annullare il torneo?' : 'Ritirarti dal torneo?', body: owner ? 'Il torneo viene annullato per tutti i partecipanti e le sfide non iniziate si chiudono.' : 'Se il torneo è in corso perdi la sfida del turno e vieni eliminato.', confirmLabel: owner ? 'Annulla il torneo' : 'Ritirati', tone: 'danger' })) return guarded('tour', async () => { await post(`/tournaments/${d.mpTwithdraw}/withdraw`); S.tournaments = await mpCall('GET', '/tournaments'); S.view = 'tournaments'; }); },
  mpRk: d => guarded('ranking', async () => { await loadRanking(d.mpRk); S.rkScope = d.mpRk; }),
  mpSeasonMore: () => guarded('ranking', async () => { const h = S.history.board, next = await seasonBoard(h.season, h.page + 1); if (S.history.board === h) S.history.board = { ...next, rows: [...h.rows, ...next.rows] }; }),
  // the room, the end, the rematch
  mpStart: d => guarded('start', async () => { adopt((await post(`/matches/${d.mpStart}/confirm-start`)).match); }),
  mpAbandon: async (d, t, m) => { const [title, text, label] = LEAVE(m); if (await confirmAction(t, { kicker: 'PARTITA', title, body: text, confirmLabel: label, tone: 'danger' })) return guarded('abandon', async () => { adopt((await post(`/matches/${d.mpAbandon}/abandon`)).match); }); },
  mpInvite: (d, t, m) => guarded('invite', async () => { (S.codeInfo ??= {})[m.id] = await post(`/matches/${m.id}/invite`); }),
  mpCopy: async d => { try { await navigator.clipboard.writeText(d.mpCopy); flash('Copiato negli appunti.'); } catch { flash('Copia non riuscita: selezionalo e copialo a mano.'); } draw(); },
  mpShare: async d => { if (!navigator.share) return ACTIONS.mpCopy({ mpCopy: d.mpShare }); try { await navigator.share({ title: 'Politicando 2026', text: 'Ti sfido a Politicando 2026.', url: d.mpShare }); } catch { /* the player closed the sheet of the system */ } },
  mpKeepWaiting: d => { S.waitChoice[d.mpKeepWaiting] = 'wait'; keepWait(d.mpKeepWaiting, 99999); draw(); },
  mpToAi: (d, t) => guarded('ai', async () => { adopt((await post(`/matches/${d.mpToAi}/ai`, { level: levelOf(t) })).match); }),
  mpRematch: (d, t, m) => rematch(m),
  mpRm: d => { S.rematch.config[d.mpRm] = Number(d.value); draw(); },
  mpRmSend: () => guarded('rematch', async () => {
    const r = S.rematch;
    try { const out = await post(`/matches/${r.id}/rematch`, { config: r.config }); S.rematch = null; await enter(out.id, `Sfida inviata a ${out.to}: scade tra 48 ore.`); }
    catch (error) { if (error.code === 'unavailable') r.unavailable = error.message; else throw error; }
  }),
  mpSay: (d, t, m) => guarded('say', async () => { await post(`/matches/${m.id}/say`, { code: d.mpSay }); await loadQuick(m.id); }),
  // the panel of the reactions and of the chat: opened and closed from the scoreboard, the same place on every page of the match
  mpTalk: (d, t, m) => { const was = S.talk; S.talk = d.mpTalk; if (S.talk === 'reazioni') S.talkNews = 0; if (S.talk === 'chat' && m?.chat) { const name = rivalName(m); if (S.chat?.with !== name || S.chat.state === 'error') chat.openThread(name); } draw(); for (const host of hosts) { if (S.talk && !was) host.querySelector('.mpt [role="tab"].is-on')?.focus({ preventScroll: true }); if (!S.talk) host.querySelector('.mpt-open')?.focus({ preventScroll: true }); } },
  mpConclude: async (d, t, m) => {
    const ask = { propose: m.mode === 'ai' ? ['Concludere la partita?', 'Si fa il bilancio delle due carriere e la partita non riprende. I risultati restano nello storico.', 'Fai il bilancio'] : ['Proporre di chiudere?', 'Se l’altro accetta si fa il bilancio delle due carriere e la partita non riprende. Fino ad allora si continua a giocare.', 'Invia la proposta'], accept: ['Chiudere qui la partita?', 'Si confrontano le due carriere e la partita non riprende. I risultati restano nello storico.', 'Accetta e chiudi'] }[d.mpConclude];
    if (ask && !await confirmAction(t, { kicker: 'PARTITA', title: ask[0], body: ask[1], confirmLabel: ask[2] })) return;
    return guarded('conclude', async () => { adopt((await post(`/matches/${m.id}/conclude`, { action: d.mpConclude })).match); });
  },
  mpExt: (d, t, m) => guarded('ext', async () => { adopt((await post(`/matches/${m.id}/extension`, { action: d.mpExt })).match); }),
  // the week
  mpConfirm: (d, t, m) => guarded('turn', async () => { const r = await mpCall('POST', `/matches/${m.id}/turn/confirm`, { week: m.week, decisions: emptyPlan() }, { key: `turn-${m.id}-${m.week}` }); S.plan = null; S.tab = 'turno'; adopt(r.match); S.notice = ''; }),
  mpAdd: d => act(`a:${d.mpAdd}`, { activities: [{ id: d.mpAdd, ...(d.target ? { target: d.target } : {}) }] }),
  mpRespond: (d, t, m) => act('respond', { respond: { eventId: m.options.event.id, responseId: d.mpRespond } }),
  mpCourt: d => act('court', { court: [d.mpCourt] }),
  mpContrastGo: () => act('focus', { contrast: S.plan.contrast }),
  mpSlateGo: d => act('slate', { slate: { [d.mpSlateGo]: S.plan.slate[d.mpSlateGo] } }),
  mpAppointGo: () => act('staff', { appoint: S.plan.appoint }),
  mpBill: d => stage(p => { p.bill = p.bill === d.mpBill ? null : d.mpBill; }),
  mpBillGo: () => act('bill', { bill: S.plan.bill }),
  mpLaw: d => { const [op, id, group] = d.mpLaw.split('|'); return act('law', { law: { op, id, ...(group ? { group } : {}) } }); },
  mpService: d => stage(p => { const [territory, service] = d.mpService.split('|'); p.service = p.service?.service === service && p.service?.territory === territory ? null : { territory, service }; }),
  mpServiceGo: d => act('service', { service: { op: d.mpServiceGo, ...S.plan.service } }),
  mpFeeGo: () => act('fee', { fee: S.plan.fee }),
  mpProgramSet: d => stage(p => { p.program = d.mpProgramSet === 'on' ? [...S.match.game.me.priorities].slice(0, 4) : null; }),
  mpProgramGo: () => act('program', { program: S.plan.program }),
  mpReform: () => act('reform', { reform: true }),
  mpGovt: d => act('govt', { govt: { [d.mpGovt]: true } }),
  mpDraftGo: (d, t, m) => act('draft', m.turn.draft),
  // negotiations
  mpDealfilter: d => { S.dealFilter = d.mpDealfilter; draw(); },
  mpDeal: (d, t, m) => guarded('deal', async () => { adopt((await post(`/matches/${m.id}/negotiations/${d.mpDeal}`, { action: d.act, counter: d.act === 'controproposta' ? { type: S.deal.type, terms: dealTerms() } : undefined })).match); }),
  mpRevoke: async (d, t, m) => { if (await confirmAction(t, { kicker: 'TRATTATIVA', title: 'Ritirare il sostegno?', body: 'Ritirare il sostegno costa reputazione e capitale politico, e l’accordo si scioglie.', confirmLabel: 'Ritira il sostegno', tone: 'danger' })) return guarded('deal', async () => { adopt((await post(`/matches/${m.id}/deals/${d.mpRevoke}/revoke`)).match); }); },
  mpDealSend: (d, t, m) => guarded('deal', async () => { adopt((await post(`/matches/${m.id}/negotiations`, { type: S.deal.type, terms: dealTerms() })).match); flash('Proposta inviata.'); }),
  // the chart
  mpChart: d => { S.chart.mode = d.mpChart; draw(); },
  mpWeek: (d, t, m, host) => { const i = histOf(m).findIndex(h => h.week === Number(d.mpWeek)), box = host.querySelector('[data-mp-chart-box]'); if (box && i >= 0) { scrubTo(box, i); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
};
const attr = key => `data-${key.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`;
const KEYS = Object.keys(ACTIONS), CONTROLS = KEYS.map(key => `[${attr(key)}]`).join(',');
async function onClick(event) {
  const host = event.currentTarget;
  if (S.view === 'setup' && S.draft && wizard && event.target.closest('.career-wizard')) { await wizard.handleClick(event, wizardContext(host)); return; }
  if (clubs && event.target.closest(clubs.CLUB_CONTROLS) && await clubs.clickClubs(event)) return;
  if (career && event.target.closest('[data-mc-new],[data-mc-join],[data-mc-room],.mc-root,.mc-list,.mc-actions') && await career.click(event)) return;
  if (event.target.matches('[data-r="sheet"]')) { closeSheet(host); return; }   // a tap outside the panel of «Altro»
  const t = event.target.closest(CONTROLS); if (!t) return;
  const key = KEYS.find(name => t.hasAttribute(attr(name))); pressed = selectorOf(t, attr(key));
  return ACTIONS[key](t.dataset, t, S.match, host);
}
function onKey(event) {
  const host = event.currentTarget; if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.target.matches?.('[data-mp-chat-form] textarea') && !matchMedia('(pointer:coarse)').matches) { event.preventDefault(); return event.target.form.requestSubmit(); }
  if (event.key !== 'Escape' || event.defaultPrevented) return;
  if (host.querySelector('[data-r="sheet"]:not([hidden])')) ACTIONS.mpLess(null, null, null, host);
  else if (S.talk && event.target.closest?.('.mpt')) ACTIONS.mpTalk({ mpTalk: '' });
  else { const menu = event.target.closest('.mp-menu[open]'); if (menu) { menu.open = false; menu.querySelector('summary').focus(); } }
}
function onInput(event) {
  const t = event.target;
  if (clubs?.changeClubs(event)) return;
  if (career && [...t.attributes ?? []].some(item => item.name.startsWith('data-mc-'))) { career.change(event); return; }
  if (t.matches('[data-mp-chat-form] textarea')) return chat.onType(t);
  if (S.view === 'setup' && S.draft && wizard && wizard.handleInput(event, wizardContext(event.currentTarget))) return;
  // where the campaign of the week goes: free, and the last choice before the close is the one that counts
  if (t.matches('[data-mp-town]')) { if (event.type !== 'change') return; S.townZone = t.value; return stage(p => { p.service = null; }); }
  if (t.matches('[data-mp-focus]')) { if (event.type !== 'change') return; pressed = `[data-mp-focus="${t.dataset.mpFocus}"]`; const now = S.match.game.me.done.plan.focus ?? { territory: '', theme: '' }; return act('focus', { focus: { ...now, [t.dataset.mpFocus]: t.value } }); }
  if (t.matches('[data-mp-contrast]')) return stage(p => { p.contrast = t.value ? { territory: t.value } : null; });
  if (t.matches('[data-mp-aim]')) { S.aims[t.dataset.mpAim] = t.value; return draw(); }
  if (t.matches('[data-mp-program]')) return stage(p => { p.program = t.checked ? [...(p.program ?? []), t.value].slice(0, 4) : (p.program ?? []).filter(id => id !== t.value); });
  if (t.matches('[data-mp-slate]')) return stage(p => { if (t.value === S.match.game.me.slate[t.dataset.mpSlate].id) delete p.slate[t.dataset.mpSlate]; else p.slate[t.dataset.mpSlate] = t.value; });
  if (t.matches('[data-mp-appoint]')) return stage(p => { p.appoint = t.value ? { role: t.dataset.mpAppoint, candidateId: t.value } : null; });
  if (t.matches('[data-mp-scrub]')) { scrubTo(t.closest('[data-mp-chart-box]'), Number(t.value)); return; }
  if (t.matches('[data-mp-fee]')) { S.plan.fee = Number(t.value); const label = t.closest('.mp-field')?.querySelector('[data-mp-feeval]'); if (label) label.textContent = `${t.value} €`; if (event.type === 'change') draw(); return; }
  if (t.matches('[data-mp-deal-type]')) { S.deal.type = t.value; draw(); return; }
  if (t.matches('[data-mp-deal-weeks]')) { S.deal.weeks = Number(t.value); t.closest('.mp-field').querySelector('b').textContent = t.value; return; }
  if (t.matches('[data-mp-deal-pay]')) { S.deal.payment = t.value; return; }
  if (t.matches('[data-mp-deal-reform]')) { S.deal.reform = t.value; return; }
  if (t.matches('[data-mp-deal-t]')) { const key = t.dataset.mpDealT; const list = S.deal[key]; const i = list.indexOf(t.value); if (t.checked && i < 0) list.push(t.value); if (!t.checked && i >= 0) list.splice(i, 1); const other = key === 'give' ? 'take' : 'give'; S.deal[other] = S.deal[other].filter(x => !S.deal[key].includes(x)); draw(); return; }
  if (t.matches('[data-mp-season]')) { if (event.type !== 'change') return; const season = t.value; pressed = '[data-mp-season]'; return guarded('ranking', async () => { S.history.board = await seasonBoard(season); }); }
  if (t.matches('[data-mp-setting]') && event.type === 'change') {
    const key = t.dataset.mpSetting; const next = { ...(S.settings ?? { presence: 'friends', lastSeen: true, activity: true, ranking: true }) };
    if (key === 'presence') next.presence = t.checked ? 'friends' : 'nobody'; else next[key] = t.checked;
    const before = S.settings; S.settings = next; pressed = `[data-mp-setting="${key}"]`;
    // a switch that could not be saved goes back to what the server has
    return guarded(`settings-${JSON.stringify(next)}`, async () => { try { const saved = (await mpCall('PUT', '/settings', next)).settings; if (S.settings === next) S.settings = saved; } catch (error) { if (S.settings === next) S.settings = before; throw error; } });
  }
}
async function onSubmit(event) {
  event.preventDefault();   // every form of the mode is handled here: at once, before anything is awaited, or the browser sends the page away
  if (clubs && event.target.closest('[data-cl-form]') && await clubs.submitClubs(event)) return;
  if (career && event.target.closest('[data-mc-hub],[data-mc-form]')) { event.preventDefault(); await career.submit(event); return; }
  if (event.target.matches('[data-mp-chat-form]')) { event.preventDefault(); const area = event.target.elements.text; if (chat.sendText(area.value)) area.focus(); return; }
  const form0 = event.target, name = [...form0.attributes].find(item => /^data-mp-.*form$/.test(item.name))?.name; pressed = name ? `[${name}]` : '';
  const search = event.target.closest('[data-mp-fsearch-form]');
  if (search) { event.preventDefault(); S.fsearch.q = String(new FormData(search).get('q') ?? '').trim(); return guarded('search', async () => { const r = await mpCall('GET', `/users?q=${encodeURIComponent(S.fsearch.q)}`); S.fsearch.users = r.users; S.fsearch.hint = r.hint ?? ''; }); }
  const tj = event.target.closest('[data-mp-tjoin-form]');
  if (tj) { event.preventDefault(); const code = String(new FormData(tj).get('code') ?? '').trim(); if (!code) return; S.pendingTournamentCode = code; S.clubTour = null; return openSetup({ opponent: 'tjoin' }); }
  const ti = event.target.closest('[data-mp-tinvite-form]');
  if (ti) { event.preventDefault(); const username = String(new FormData(ti).get('username') ?? '').trim(); if (!username) return; return guarded('tour', async () => { await mpCall('POST', `/tournaments/${S.tournament.id}/invite`, { username }); flash(`Invito inviato a ${username}.`); }); }
  const rf = event.target.closest('[data-mp-report-form]');
  if (rf) {
    event.preventDefault(); const data = new FormData(rf), note = String(data.get('note') ?? '').trim(), block = Boolean(data.get('block')), reason = String(data.get('reason') ?? '');
    S.reportDraft = { reason, block, note };
    return guarded('report', async () => { const r = await mpCall('POST', '/reports', { username: S.reportTo, reason, note, block, matchId: S.reportFrom === 'match' ? S.match?.id : undefined, ...(S.reportMessage ? { message: S.reportMessage.seq } : {}) }); S.reportDraft = null; S.reportDone = { reported: true, blocked: Boolean(r.blocked), withNote: Boolean(note), withMessage: Boolean(r.withMessage) }; if (r.blocked && S.chat?.with === S.reportTo) S.chat = null; if (r.blocked) await refreshLists().catch(() => {}); });
  }
  const form = event.target.closest('[data-mp-join-form]'); if (!form) return;
  event.preventDefault(); S.joinCode = String(new FormData(form).get('code') ?? '').toUpperCase();
  return joinWith({ code: S.joinCode }, {});
}
function onToggle(event) {
  const d = event.target.closest?.('[data-mp-fold]'); if (!d) return; const was = S.expanded[d.dataset.mpFold]; S.expanded[d.dataset.mpFold] = d.open;
  if (d.dataset.mpFold === 'match-chat' && d.open && !was && S.match) { const name = rivalName(S.match); if (S.chat?.with !== name || S.chat.state === 'error') chat.openThread(name); else draw(); }   // the conversation is read when it is opened
}

const onLogoPointer = function (event) { if (S.view === 'setup' && S.draft) wizard?.logoPointer(event, this, S.draft); else if (S.view === 'clubs') clubs?.pointClubs(event, this); };   // the frame of an uploaded logo is dragged as in the career
const LISTEN = [['click', onClick], ['keydown', onKey], ['input', onInput], ['change', onInput], ['submit', onSubmit], ['toggle', onToggle, true], ['pointermove', onPointer], ['pointerdown', onHold], ['pointerup', onRelease], ['pointercancel', onRelease], ['click', onPointer], ...['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].map(name => [name, onLogoPointer])];
class PoliticandoMultiplayer extends HTMLElement {
  connectedCallback() {
    hosts.add(this); this.classList.add('mp-host');
    for (const [name, handler, capture] of LISTEN) this.addEventListener(name, handler, capture);
    const link = new URLSearchParams(location.search).get('multiplayer'); if (link && !S.linkSeen) { S.linkSeen = true; S.joinCode = link.toUpperCase(); S.view = 'invites'; }   // a shared invite opens the section of the codes, already filled in
    draw(); poll(); this.unwatch = watchBack(this, (key, value) => ACTIONS[key]({ [key]: value }, this, S.match, this));
    if (!S.rules || S.status === undefined) boot();
    else if (mpSignedIn() && S.status === 'on' && Date.now() - S.listAt > 5000) refreshLists().then(() => { draw(); return applyPendingRoute(); }).catch(() => {}); else applyPendingRoute();
  }
  disconnectedCallback() {
    hosts.delete(this); this.unwatch?.(); for (const [name, handler, capture] of LISTEN) this.removeEventListener(name, handler, capture);
    if (!hosts.size && S.view === 'match') setTimeout(() => { if (!hosts.size && S.view === 'match') leftResult(S.match); }, 0);   // out of the Multiplayer, back to the game
    if (!hosts.size) { clearInterval(timer); clearInterval(tick); document.removeEventListener('visibilitychange', onVisible); if (S.status === 'on' && mpSignedIn()) mpCall('DELETE', '/presence', null, { key: null }).catch(() => {}); }
  }
}
if (!customElements.get('politicando-multiplayer')) customElements.define('politicando-multiplayer', PoliticandoMultiplayer);
export const multiplayerHtml = (from = 'career') => `<politicando-multiplayer data-from="${from}"></politicando-multiplayer>`;
chat.wireChat(() => draw());
export const __mpState = S;
export const __mpDraw = () => draw();   // hook of the checks: draws a state prepared by the test
