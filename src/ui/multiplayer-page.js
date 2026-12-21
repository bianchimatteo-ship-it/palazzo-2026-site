// MULTIPLAYER — «Partito contro partito». One element, <politicando-multiplayer>, that lives in the main menu and in the Carriera section. It keeps its own state (module level), talks to the Worker through
// core/mp-client.js and draws only what the server tells it: the browser never computes a result, a share or a seat. Plans are private until the player locks the turn.
import { mpCall, mpAvailable, mpLink, mpSignedIn, mpAccountKey, mpForget } from '../core/mp-client.js?v=20261219-5';
import { catalogIdentity, isCatalogParty } from '../data/mp-party-identity.js?v=20261219-5';
import { avatarSvg } from './avatar-svg.js?v=20261219-5';
import { randomAvatar } from '../core/avatar.js?v=20261219-5';
import { esc, euro, num, sectionHero, kpi, badge, empty } from './sections-kit.js?v=20261219-5';
import { localeOf } from '../core/i18n.js?v=20261219-5';
import { glyph } from './visuals.js?v=20261219-5';
import { LOGO_SECONDARY_PALETTE, LOGO_SHAPES, LOGO_SYMBOLS, partyLogoSvg } from './party-logo.js?v=20261219-5';
import { hasPendingRoute, takePendingRoute } from '../core/push-client.js?v=20261219-5';
import * as v2 from './multiplayer-v2.js?v=20261219-5';

const STAT = { consensus: 'Consenso', popularity: 'Popolarità', reputation: 'Reputazione', notoriety: 'Notorietà', influence: 'Influenza', experience: 'Esperienza' };
const CATEGORY = { territorio: 'Territorio', media: 'Media', partito: 'Partito', relazioni: 'Relazioni', risorse: 'Risorse', elezioni: 'Preparazione elettorale', parlamento: 'Istituzioni' };
const STATUS = { lobby: 'In attesa del secondo giocatore', ready: 'Da confermare', running: 'In corso', finished: 'Conclusa', abandoned: 'Annullata' };
const ORG = { members: 'iscritti', militants: 'militanti', cohesion: 'coesione', discipline: 'disciplina', communication: 'comunicazione', conflicts: 'tensioni', treasury: 'tesoreria', section: 'nuova sezione' };
const DEAL_STATUS = { proposta: 'In attesa', accettata: 'In vigore', rifiutata: 'Rifiutata', controproposta: 'Controproposta', ritirata: 'Ritirata', scaduta: 'Scaduta', revocata: 'Revocata', conclusa: 'Conclusa' };

const S = {
  view: 'home', rules: null, matches: [], open: [], match: null, tab: 'turno', busy: '', error: '', notice: '', plan: null, planKey: '', planErrors: [], saved: '',
  form: null, joinCode: '', waitSince: {}, waitChoice: {}, listAt: 0, deal: { type: 'alleanza', weeks: 4, give: [], take: [], reform: '', payment: 0 }, expanded: {}, chart: { mode: 'share' }, dealFilter: 'tutte',
  rkScope: 'season', placeHits: [], catHits: [], catQuery: '', catLoading: false, catFocus: false, friends: null, fsearch: { q: '', users: [], hint: '' }, profiles: {}, challengeId: null,
  epoch: 0, rulesError: '', hub: null, queue: null, stats: null, ranking: null, tournaments: null, tournament: null, settings: null, blocks: [], activity: [], quick: [], rematch: null, beatAt: 0, pollAt: 0, tform: { size: 4, name: '' }
};
// What the page keeps for ONE account (lists, friends, stats, the open match, the form…): at an account change (sign-out, another account) all of it is dropped, the in-flight requests are forgotten and the answers still
// travelling are ignored (S.epoch). Nothing of this is saved in localStorage or in the service worker.
const FRESH = { joinPreview: null, rules: null, rulesError: '', matches: [], open: [], match: null, plan: null, planKey: '', friends: null, hub: null, queue: null, stats: null, ranking: null, tournaments: null, tournament: null, settings: null, blocks: [], activity: [], quick: [], rematch: null, profiles: {}, listAt: 0, view: 'home', joinCode: '', pendingJoin: null, pendingChallenge: null, status: undefined };
let accountMark = null;
function syncAccount() {
  const mark = mpAccountKey();
  if (accountMark === null) { accountMark = mark; return; }
  if (mark === accountMark) return;
  accountMark = mark; S.epoch = (S.epoch ?? 0) + 1; mpForget(); loading = null;
  Object.assign(S, structuredClone(FRESH), { error: '', notice: '', busy: '', form: null });
}
let hosts = new Set(), timer = null, tick = null, saveTimer = null, loading = null, placeTimer = null;

const newForm = () => ({
  scenario: 'comunale', objective: 'vincere-elezioni', mode: 'deadline', weeks: 6, turnHours: 24, timeout: 'forfeit', reform: 'sanita-territoriale', opponent: 'ai', aiLevel: 'medio', waitSeconds: 45,
  game: 'partito', format: 'async', asyncHours: 72, liveSeconds: 90, existing: '', positions: { economia: 3, welfare: 3, ambiente: 3, europa: 3 }, partyMode: 'new', place: null, placeQuery: '',
  party: { name: '', abbr: '', color: '#2e6b3a', logo: { shape: 'cerchio', symbol: 'freccia', secondary: LOGO_SECONDARY_PALETTE[0] } }, leader: { firstName: '', lastName: '', gender: 'donna', avatar: randomAvatar(Math.random, { gender: 'femminile' }) }, profile: 'organizzatore', priorities: ['lavoro', 'sanita', 'economia'], staff: ['portavoce', 'tesoriere'], lean: 0
});
S.form = newForm();

// ---------- helpers ----------
const pct = value => `${num(value, 1)}%`;
const scenarioLabel = id => S.rules?.scenarios.find(x => x.id === id)?.label ?? id;
const turnLabel = h => h === 1 ? '1 ora' : h < 24 ? `${h} ore` : h === 24 ? '1 giorno' : `${h / 24} giorni`;
const hoursLeft = iso => { if (!iso) return null; const ms = Date.parse(iso) - Date.now(); return ms; };
function countdown(iso) {
  const ms = hoursLeft(iso); if (ms === null) return '—';
  if (ms <= 0) return 'scaduto';
  const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000);
  return h >= 24 ? `${Math.floor(h / 24)} g ${h % 24} h` : h > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min ${String(s).padStart(2, '0')} s`;
}
function effectText(effects = {}) {
  const parts = [];
  for (const [k, v] of Object.entries(effects.stats ?? {})) parts.push(`${STAT[k] ?? k} ${v > 0 ? '+' : ''}${num(v, 1)}`);
  if (effects.prep) parts.push(`Preparazione +${num(effects.prep, 1)}`);
  if (effects.funds) parts.push(`Fondi +${euro(effects.funds)}`);
  if (effects.fundsFrom) parts.push('Fondi dalla popolarità');
  if (effects.capital) parts.push(`Capitale +${effects.capital}`);
  if (effects.party?.support) parts.push(`Quota +${num(effects.party.support * 0.3, 1)} pt`);
  for (const [k, v] of Object.entries(effects.org ?? {})) parts.push(typeof v === 'number' && v !== 1 ? `${ORG[k] ?? k} ${v > 0 ? '+' : ''}${num(v, 2)}` : (ORG[k] ?? k));
  if (effects.relations) parts.push('rete di contatti');
  if (effects.world) parts.push('clima nazionale');
  return parts.join(' · ') || '—';
}
const costChips = (cost, scaleNote = '') => [cost.ap ? `<span class="mp-chip" title="Punti azione">${cost.ap} PA</span>` : '', cost.funds ? `<span class="mp-chip" title="Fondi personali">${euro(cost.funds)}</span>` : '', cost.treasury ? `<span class="mp-chip" title="Tesoreria del partito">${euro(cost.treasury)} tes.</span>` : '', cost.capital ? `<span class="mp-chip" title="Capitale politico">${cost.capital} cap.</span>` : ''].join('') + scaleNote || '<span class="mp-chip">gratis</span>';
// the logo of a party of one's own: the shapes, symbols and second colours of the career (party-logo.js), with the same preview; the server keeps only ids it knows (duel-engine cleanLogo)
function logoPicker(f) {
  const logo = f.party.logo ?? (f.party.logo = { shape: 'cerchio', symbol: 'freccia', secondary: LOGO_SECONDARY_PALETTE[0] });
  const select = (key, items, label) => `<label class="mp-field"><span>${label}</span><select data-mp-field="party.logo.${key}">${Object.entries(items).map(([id, item]) => `<option value="${id}"${logo[key] === id ? ' selected' : ''}>${esc(item.label)}</option>`).join('')}</select></label>`;
  const inks = `<div class="mp-field"><span>Secondo colore</span><div class="mp-logo-inks" role="radiogroup" aria-label="Secondo colore del logo">${LOGO_SECONDARY_PALETTE.map(c => `<button type="button" class="mp-logo-ink${logo.secondary === c ? ' active' : ''}" role="radio" aria-checked="${logo.secondary === c}" aria-label="Colore ${c}" style="--ink:${c}" data-mp-logo-ink="${c}"></button>`).join('')}</div></div>`;
  return `<div class="mp-logo-pick"><div class="mp-logo-preview" aria-hidden="true">${partyLogoSvg({ ...logo, primary: f.party.color, text: f.party.abbr })}</div><div class="mp-logo-fields">${select('shape', LOGO_SHAPES, 'Forma del logo')}${select('symbol', LOGO_SYMBOLS, 'Simbolo')}${inks}<small class="mp-note">Lo stesso editor del logo della carriera: cambia solo l’aspetto, nessun effetto sui numeri della partita.</small></div></div>`;
}
const partyMark = (party, size = 40) => `<span class="mp-mark${party.logo ? ' has-logo' : ''}" style="--mp-color:${esc(party.color ?? '#2e6b3a')}">${party.logo ? partyLogoSvg({ ...party.logo, primary: party.color, text: party.abbr }) : party.leader?.avatar ? avatarSvg(party.leader.avatar, { size, label: '', focus: true, crop: '12 34 96 90' }) : `<b>${esc(party.abbr ?? '?')}</b>`}</span>`;
const bar = (value, max, color) => `<span class="mp-bar" role="img" aria-label="${num(value, 1)}"><i style="width:${Math.max(1, Math.min(100, value / max * 100))}%;background:${esc(color)}"></i></span>`;
const fold = (id, title, body, { open = false, meta = '' } = {}) => `<details class="mp-fold" data-mp-fold="${esc(id)}"${(S.expanded[id] ?? open) ? ' open' : ''}><summary><strong>${esc(title)}</strong>${meta ? `<small>${meta}</small>` : ''}</summary><div class="mp-fold-body">${body}</div></details>`;

const PRESENCE = { online: ['Online', 'good'], 'in-game': ['In partita', 'warn'], unavailable: ['Non disponibile', 'warn'], offline: ['Offline', 'neutral'] };
const presencePill = (info, name) => { const p = info ?? { state: 'offline' }; const [label, tone] = PRESENCE[p.state] ?? PRESENCE.offline; const seen = p.state === 'offline' && p.lastSeen ? ` · ultimo accesso ${esc(new Date(p.lastSeen).toLocaleString(localeOf(), { dateStyle: 'short', timeStyle: 'short' }))}` : ''; return `<small class="mp-presence tone-${tone}" data-mp-presence="${esc(name)}"><i aria-hidden="true"></i>${label}${seen}</small>`; };
const HINTS = {
  'primo-partito': 'Si avanza con campagna nei territori pesanti, media e comunicazione: serve restare in testa nel sondaggio per due settimane di fila.',
  'vincere-elezioni': 'Contano il consenso e i seggi del giorno delle elezioni: campagna dove i seggi sono più pesanti, candidati forti, preparazione elettorale.',
  maggioranza: 'Si raggiunge con i seggi propri, gli accordi con l’avversario e gli avvicinamenti ai partiti già presenti, dopo le elezioni.',
  governo: 'Percorso reale: elezioni, consultazioni, incarico, programma, nomina dei ministri e voto di fiducia. I seggi da soli non bastano.',
  riforma: 'Dopo le elezioni: voti dei partiti vicini alla riforma, accordi sul voto e capitale politico per presentarla.'
};
const END_TEXT = { obiettivo: ['Obiettivo raggiunto', 'good'], scadenza: ['Vittoria ai punti alla scadenza', 'warn'], forfait: ['Vittoria a tavolino (forfait)', 'neutral'], abbandono: ['Vittoria per abbandono', 'neutral'] };

// ---------- data ----------
async function loadRules() { if (!S.rules) S.rules = (await mpCall('GET', '/rules')).rules; return S.rules; }
// The lists of the hub, loaded TOGETHER. `/friends` already carries the counters, so `/hub` is asked only when `/friends` fails (one request less on every refresh). Each part has its own state: a failing
// part does not hide the others. A late answer of a former account / view is thrown away (S.epoch changes at every account change).
async function refreshLists() {
  const epoch = S.epoch;
  const [m, o, f] = await Promise.all([mpCall('GET', '/matches'), mpCall('GET', '/open').catch(() => ({ matches: [] })), mpCall('GET', '/friends').catch(() => null)]);
  const h = f?.counters ? null : await mpCall('GET', '/hub').catch(() => null);
  if (epoch !== S.epoch) return;
  S.matches = m.matches; S.open = o.matches; S.friends = f; S.hub = f?.counters ?? h?.counters ?? null; S.listAt = Date.now();
}
const loadQuick = async id => { try { S.quick = (await mpCall('GET', `/matches/${id}/quick`)).messages; } catch { S.quick = []; } };
async function openMatch(id, { quiet = false } = {}) {
  const data = await mpCall('GET', `/matches/${id}`);
  adopt(data.match, quiet);
  if (!quiet && data.match.mode === 'human') loadQuick(data.match.id).then(() => draw());
  return data.match;
}
function adopt(match, quiet = false) {
  const sig = x => x ? `${x.id}|${x.revision}|${x.status}|${x.week}|${x.turn?.opponentConfirmed}|${x.turn?.confirmed}|${x.extension?.status}|${x.game?.negotiations?.length}|${x.game?.negotiations?.map(n => n.status).join('')}|${x.players?.length}|${x.players?.map(p => p.startConfirmed).join('')}` : '';
  const changed = sig(S.match) !== sig(match);
  const weekChanged = !S.match || S.match.id !== match.id || S.match.week !== match.week;
  S.match = match;
  if (weekChanged || !S.plan) { S.plan = match.turn?.draft && match.turn.draft.activities ? match.turn.draft : emptyPlan(); S.planKey = `${match.id}:${match.week}`; S.planErrors = []; }
  if (match.status === 'lobby' && !S.waitSince[match.id]) S.waitSince[match.id] = Date.now();
  if (!quiet || changed) draw();
}
const emptyPlan = () => ({ activities: [], respond: null, focus: null, slate: {}, appoint: null, contrast: null, court: [], reform: false, fee: null, govt: null });
async function guarded(label, fn) {
  if (S.busy) return;
  S.busy = label; S.error = ''; draw();
  try { await fn(); } catch (error) { S.error = error.message; if (error.code === 'login') S.view = 'home'; if (error.data?.errors?.length > 1) S.error = `${error.message} (${error.data.errors.slice(1, 3).join(' ')})`; } finally { S.busy = ''; draw(); }
}

// ---------- the plan of the week (local cost; the server checks everything again) ----------
function planCost(match, plan) {
  const options = match.options; const total = { ap: 0, funds: 0, treasury: 0, capital: 0 };
  if (!options) return total;
  const add = c => { for (const k of Object.keys(total)) total[k] += c?.[k] ?? 0; };
  for (const item of plan.activities) add(options.activities.find(a => a.id === item.id)?.cost);
  if (plan.respond && options.event) add(options.event.responses.find(r => r.id === plan.respond.responseId)?.cost);
  for (const [tid, id] of Object.entries(plan.slate)) { const pick = options.slate[tid]?.find(c => c.id === id); if (pick && match.game.me.slate[tid]?.id !== pick.id) total.treasury += pick.cost; }
  if (plan.appoint && match.game.me.staff[plan.appoint.role]?.id !== plan.appoint.candidateId) { total.treasury += options.staffCost.treasury; total.capital += options.staffCost.capital; }
  if (plan.contrast) { total.ap += 1; total.treasury += options.contrastCost; }
  total.ap += plan.court.length; total.capital += plan.court.length;
  if (plan.reform) { total.ap += 2; total.capital += 3; }
  const gov = match.game.govt; if (plan.govt && gov) { if (plan.govt.program && !gov.program) { total.ap += gov.limits.program.ap; total.capital += gov.limits.program.capital; } if (plan.govt.nominate) { total.ap += gov.limits.nominate.ap; total.capital += gov.limits.nominate.capital; } }
  return total;
}
// The top bar of a match is the one of the classic career (same structure, same «Chiudi settimana» button): it closes the week of the player (confirms the plan).
function planOver(m) {
  if (!m.options || !m.game) return false;
  const cost = planCost(m, S.plan); const res = m.game.me.res;
  return cost.ap > 6 || cost.funds > res.funds || cost.treasury > res.treasury || cost.capital > res.capital;
}
// connection and synchronisation of the match, in the top bar (P3: the same information the career shows about its save): the link with the server and the state of the week
const LINK_TEXT = { online: ['Online', 'good'], unknown: ['Connessione…', 'neutral'], slow: ['Servizio lento', 'warn'], error: ['Servizio in errore', 'bad'], offline: ['Offline', 'bad'] };
function syncChips(m) {
  const link = typeof navigator !== 'undefined' && navigator.onLine === false ? { state: 'offline', at: mpLink().at } : mpLink();
  const [linkText, linkTone] = LINK_TEXT[link.state] ?? LINK_TEXT.unknown;
  const finished = m.status === 'finished' || m.status === 'abandoned';
  const [syncText, syncTone] = finished ? ['Partita conclusa', 'neutral'] : m.turn ? planState(m) : ['In attesa', 'neutral'];
  const at = link.at ? new Date(link.at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '';
  return `<span class="mp-sync" data-mp-sync role="status" aria-live="polite"><span class="mp-sync-link ${linkTone}" title="${at ? `Ultima risposta del server alle ${at}` : 'Nessuna risposta ancora'}"><i aria-hidden="true"></i>${esc(linkText)}</span><span class="mp-sync-state ${syncTone}">${esc(syncText)}</span>${m.deadline && !finished ? `<span class="mp-sync-due">Scadenza <span data-mp-countdown="${esc(m.deadline)}">${esc(countdown(m.deadline))}</span></span>` : ''}</span>`;
}
function matchTopbar(m, party) {
  const g = m.game; const playable = Boolean(m.options) && !m.turn?.confirmed && m.status !== 'finished' && m.status !== 'abandoned';
  const cost = playable ? planCost(m, S.plan) : { ap: 0 };
  const days = playable ? Math.max(0, 6 - cost.ap) : 0;
  const state = m.turn?.confirmed ? 'In attesa dell’avversario' : 'Chiudi settimana';
  const disabled = !playable || planOver(m) || S.busy;
  const brand = '<img class="topbar-brand" src="icons/logo-politicando-240.webp" srcset="icons/logo-politicando-240.webp 240w, icons/logo-politicando-640.webp 640w" sizes="96px" width="96" height="96" alt="POLITICANDO 2026" decoding="async" />';
  return `<header class="topbar mp-topbar"><div class="topbar-title"><span class="topbar-brands">${brand}${party ? partyMark(party, 36) : ''}</span><strong>Multiplayer</strong><span>${esc(v2.modeLine(m.config, S.rules))}</span></div><div class="top-actions"><div class="top-tools"><button class="icon-button menu-button" data-mp-view="home" aria-label="Torna al Multiplayer" title="Torna al Multiplayer">${glyph('flag', 17)}</button></div><div class="top-time"><span class="date-chip" aria-label="Settimana di gioco">${glyph('clock', 16)}<span>Settimana ${Math.min(g?.week ?? m.week, g?.weeks ?? m.week)} di ${g?.weeks ?? '—'}</span></span><span class="week-chip">${days}/6 giorni</span>${syncChips(m)}<button class="advance-button" data-mp-confirm${disabled ? ' disabled' : ''}>${S.busy === 'turn' ? 'Invio…' : esc(state)} ${glyph('route', 17)}</button></div></div></header>`;
}
function scheduleSave() {
  clearTimeout(saveTimer);
  S.saved = 'Salvataggio della bozza…';
  saveTimer = setTimeout(async () => {
    const match = S.match; if (!match || match.status !== 'running' || match.turn.confirmed) return;
    try { const data = await mpCall('PUT', `/matches/${match.id}/turn`, { week: match.week, decisions: S.plan }, { key: null }); S.planErrors = data.valid ? [] : data.errors; S.saved = 'Bozza salvata sul server: l’avversario non la vede.'; }
    catch (error) { S.saved = ''; S.planErrors = [error.message]; }
    updateDock();
  }, 900);
}
function mutatePlan(fn) { fn(S.plan); S.planErrors = []; scheduleSave(); draw(); }

// ---------- views ----------
function hubView() {
  const live = S.matches.filter(m => ['lobby', 'ready', 'running'].includes(m.status));
  const done = S.matches.filter(m => ['finished', 'abandoned'].includes(m.status));
  const versus = m => {
    const me = m.players.find(p => p.seat === m.seat); const rival = m.players.find(p => p.seat !== m.seat);
    const text = m.status === 'running' ? `Settimana ${m.week}/${m.config.weeks}` : STATUS[m.status];
    const result = m.status === 'finished' ? (m.winner === m.seat ? 'Vittoria' : 'Sconfitta') : '';
    const side = (p, you) => `<div class="mp-vs-side${you ? ' you' : ''}"><span class="mp-vs-badge" aria-hidden="true">${esc(String(p?.abbr ?? p?.party ?? p?.name ?? '?').slice(0, 3).toUpperCase())}</span><strong>${esc(p?.party ?? p?.name ?? 'In attesa…')}</strong><small>${esc(p?.leader ?? p?.name ?? (you ? 'Tu' : 'avversario'))}</small></div>`;
    return `<article class="mp-match mp-versus" data-status="${esc(m.status)}">${side(me, true)}<div class="mp-vs-mid"><b>VS</b><span class="mp-status s-${esc(m.status)}">${esc(result || text)}</span></div>${side(rival, false)}<div class="mp-vs-info"><small>${m.config.game ? `${esc(v2.modeLine(m.config, S.rules))} · ${m.config.weeks} settimane` : `${esc(S.rules.scenarios.find(x => x.id === m.config.scenario)?.label ?? m.config.scenario)} · ${esc(S.rules.objectives.find(x => x.id === m.config.objective)?.label ?? '')}`} · ${m.mode === 'ai' ? 'contro l’AI' : 'tra giocatori'}${result ? '' : ` · ${esc(text)}`}</small><button class="${m.status === 'finished' ? 'secondary-button' : 'primary-button'}" data-mp-open="${esc(m.id)}">${m.status === 'finished' ? 'Risultato' : m.status === 'running' ? 'Riprendi' : 'Apri'}</button></div></article>`;
  };
  const matchCard = versus;
  const toConfirm = live.filter(m => m.status === 'ready');
  const running = live.filter(m => m.status !== 'ready');
  const resume = live.find(m => m.status === 'running') ?? live[0];
  const resumeBox = resume ? `<section class="mp-resume" aria-label="Ripresa rapida"><div><span class="section-kicker">RIPRESA RAPIDA</span><strong>${esc(resume.players.find(p => p.seat === resume.seat)?.party ?? 'Il tuo partito')} vs ${esc(resume.players.find(p => p.seat !== resume.seat)?.party ?? 'in attesa…')}</strong><small>${resume.status === 'running' ? `Settimana ${resume.week}/${resume.config.weeks}` : STATUS[resume.status]}</small></div><button class="primary-button" data-mp-open="${esc(resume.id)}">Torna alla partita</button></section>` : '';
  const f = S.friends, inbox = (f?.incoming?.length ?? 0) + (f?.challenges?.incoming?.length ?? 0);
  const challengeCards = (f?.challenges?.incoming ?? []).map(c => `<article class="mp-invite-card" data-mp-challenge="${esc(c.id)}"><div><strong>${esc(c.from)} ti sfida</strong><small>${esc(c.config.game ? v2.modeLine(c.config, S.rules) : scenarioLabel(c.config.scenario))} · ${c.config.weeks} settimane · scade ${esc(countdown(c.expires))}</small></div><div class="mp-actions"><button class="primary-button" data-mp-ch-accept="${esc(c.id)}">Accetta</button><button class="secondary-button" data-mp-ch-decline="${esc(c.id)}">Rifiuta</button></div></article>`).join('');
  const requestCards = (f?.incoming ?? []).map(r => `<article class="mp-invite-card"><div><strong>${esc(r.username)}</strong><small>vuole aggiungerti agli amici</small></div><div class="mp-actions"><button class="primary-button" data-mp-fr-accept="${esc(r.username)}">Accetta</button><button class="secondary-button" data-mp-fr-decline="${esc(r.username)}">Rifiuta</button></div></article>`).join('');
  const inboxBox = inbox ? `<section class="sx-card mp-card mp-inbox" aria-label="Richieste ricevute"><span class="section-kicker">POSTA · ${inbox} ${inbox === 1 ? 'RICHIESTA' : 'RICHIESTE'}</span>${challengeCards}${requestCards}</section>` : '';
  const sentChallenges = (f?.challenges?.outgoing ?? []).map(c => `<article class="mp-invite-card"><div><strong>Sfida inviata a ${esc(c.to)}</strong><small>in attesa di risposta · scade ${esc(countdown(c.expires))}</small></div><div class="mp-actions"><button class="secondary-button" data-mp-open="${esc(c.matchId)}">Apri la lobby</button><button class="ghost-button" data-mp-ch-cancel="${esc(c.id)}">Annulla</button></div></article>`).join('');
  const c = S.hub, openN = S.open.length;
  const modes = `<div class="mp-modes" role="group" aria-label="Altre sezioni"><button class="mp-mode" data-mp-view="friends"><span class="mp-mode-ico">${glyph('users', 22)}</span><strong>Amici</strong><small>${f?.friends?.length ? `${f.friends.length} ${f.friends.length === 1 ? 'amico' : 'amici'} · sfide e inviti` : 'Aggiungi un amico e invitalo'}</small></button><button class="mp-mode" data-mp-new="ai"><span class="mp-mode-ico">${glyph('target', 22)}</span><strong>Allenamento con l’AI</strong><small>Contro l’intelligenza artificiale, senza classifica</small></button><button class="mp-mode" data-mp-open-fold="hub-more"><span class="mp-mode-ico">${glyph('link', 22)}</span><strong>Inviti e codici</strong><small>${openN ? `${openN} ${openN === 1 ? 'partita aperta' : 'partite aperte'} · ` : ''}codice d’invito, partita privata</small></button><button class="mp-mode" data-mp-view="tournaments"><span class="mp-mode-ico">${glyph('trophy', 22)}</span><strong>Tornei</strong><small>${c?.tournamentInvites ? `${c.tournamentInvites} ${c.tournamentInvites === 1 ? 'invito' : 'inviti'} in attesa` : 'Crea o iscriviti a un torneo'}</small></button><button class="mp-mode" data-mp-view="stats"><span class="mp-mode-ico">${glyph('chart', 22)}</span><strong>Classifiche e storico</strong><small>Rating, stagione e partite concluse</small></button></div>`;
  const counters = c ? `<ul class="mp-counters" aria-label="Novità">${[[c.turnsToPlay, 'turni da giocare'], [c.friendRequests + c.challenges, 'richieste e sfide'], [c.tournamentInvites, 'inviti a tornei']].filter(x => x[0] > 0).map(x => `<li><b>${x[0]}</b> ${x[1]}</li>`).join('')}${c.online > 1 ? `<li class="live"><i aria-hidden="true"></i><b>${c.online}</b> online ora</li>` : ''}${c.searching > 0 ? `<li class="live"><b>${c.searching}</b> in cerca di una partita</li>` : ''}</ul>` : '';
  const more = `<div class="mp-links" role="group" aria-label="Privacy"><button class="ghost-button" data-mp-view="settings">Privacy e blocchi</button></div>`;
  return `${resumeBox}${inboxBox}<section class="mp-games" aria-label="Le due modalità"><div class="mp-games-head"><span class="section-kicker">MULTIPLAYER · DUE PARTITI, UN SOLO TRAGUARDO</span><h2>Scegli come sfidarti</h2><p>Asincrono: avanzi quando vuoi entro la scadenza. Live: una sessione breve insieme. Le decisioni restano private e il server controlla tutto.</p></div><div class="mp-games-grid">
    <button class="mp-game is-partito" data-mp-new="queue" data-mp-game="partito"><span class="mp-game-ico">${glyph('scales', 30)}</span><span class="mp-game-body"><strong>Partito contro partito</strong><small>Due partiti, uno scenario comparabile, lo stesso traguardo: vince chi lo raggiunge meglio. Scegli un partito reale o crealo, e il tuo Comune.</small><span class="mp-game-tags"><i>${glyph('clock', 13)} Asincrono o live</i><i>${glyph('trophy', 13)} Classifica</i></span></span><span class="mp-game-go">Gioca ${glyph('route', 16)}</span></button>
    <button class="mp-game is-corsa" data-mp-new="queue" data-mp-game="corsa"><span class="mp-game-ico">${glyph('dome', 30)}</span><span class="mp-game-body"><strong>Corsa a Palazzo Chigi</strong><small>Stesso partito e stesse condizioni, due carriere indipendenti. Vince chi forma davvero il Governo e ottiene la fiducia.</small><span class="mp-game-tags"><i>${glyph('ministry', 13)} Governo e fiducia</i><i>${glyph('trophy', 13)} Classifica</i></span></span><span class="mp-game-go">Gioca ${glyph('route', 16)}</span></button>
  </div></section>
  ${counters}${modes}${more}${sentChallenges ? `<section class="sx-card mp-card"><span class="section-kicker">SFIDE INVIATE</span>${sentChallenges}</section>` : ''}
  <details class="sx-card mp-card mp-more-options" data-mp-fold="hub-more"${S.joinCode || S.expanded['hub-more'] ? ' open' : ''}><summary><span class="section-kicker">ALTRE OPZIONI</span><strong>Codice d’invito, partite aperte, partita privata</strong></summary>
  <div class="mp-grid">
    <section class="mp-card"><h3>Hai un codice d’invito?</h3><form class="mp-inline" data-mp-join-form><input name="code" inputmode="text" autocapitalize="characters" autocomplete="off" maxlength="14" placeholder="XXXXX-XXXXX" value="${esc(S.joinCode)}" aria-label="Codice d’invito" /><button class="primary-button" type="submit"${S.busy ? ' disabled' : ''}>Unisciti</button></form><small class="mp-note">Il codice vale 48 ore e si usa una volta sola.</small><button class="secondary-button" data-mp-new="human">Crea una partita privata con codice</button><button class="secondary-button" data-mp-new="open">Apri una partita visibile a tutti</button></section>
    <section class="mp-card"><h3>Partite aperte</h3>${S.open.length ? `<ul class="mp-list">${S.open.map(o => `<li><span><strong>${esc(o.party ?? o.owner)}</strong><small>${esc(scenarioLabel(o.config.scenario))} · ${o.config.weeks} settimane · ${esc(o.owner)}</small></span><button class="secondary-button" data-mp-join-open="${esc(o.id)}">Unisciti</button></li>`).join('')}</ul>` : '<p class="mp-note">Nessuna partita aperta in questo momento: usa «Partita rapida» per aprirne una.</p>'}</section>
  </div></details>
  <section class="sx-card mp-card"><span class="section-kicker">PARTITE IN CORSO</span><h3>Le tue sfide</h3>${running.length ? running.map(matchCard).join('') : empty('Nessuna partita in corso. Sfida l’AI per cominciare subito.')}</section>
  ${toConfirm.length ? `<section class="sx-card mp-card"><span class="section-kicker">DA CONFERMARE</span><h3>Regole in attesa di conferma</h3>${toConfirm.map(matchCard).join('')}</section>` : ''}
  <details class="sx-card mp-card mp-history"${done.length && done.length <= 2 ? ' open' : ''}><summary><span class="section-kicker">STORICO DELLE SFIDE</span><strong>Risultati recenti · ${done.length}</strong></summary>${done.length ? done.map(matchCard).join('') : empty('Le partite concluse compariranno qui.')}</details>
  <p class="mp-note">Le partite multiplayer hanno salvataggi separati dalla carriera: non toccano le tue partite. Le ricompense con video sono disattivate in ogni sfida, così nessuno parte avvantaggiato.</p>`;
}

const relationText = { friend: 'Già amici', sent: 'Richiesta inviata', received: 'Ti ha scritto: rispondi dalla posta' };
function friendsView() {
  const f = S.friends ?? { friends: [], incoming: [], outgoing: [], challenges: { incoming: [], outgoing: [] } };
  const q = S.fsearch;
  const results = q.users.map(u => `<li><span class="mp-friend-name">${esc(u.username)}</span>${u.relation === 'none' ? `<button class="secondary-button" data-mp-fr-send="${esc(u.username)}">Invia richiesta</button>` : `<small class="mp-note">${esc(relationText[u.relation])}</small>`}</li>`).join('');
  const searchBox = `<section class="sx-card mp-card"><span class="section-kicker">CERCA UN GIOCATORE</span><form class="mp-inline" data-mp-fsearch-form><input name="q" autocomplete="off" maxlength="32" placeholder="Nome utente (almeno 3 lettere)" value="${esc(q.q)}" aria-label="Cerca per nome utente" /><button class="primary-button" type="submit">Cerca</button></form>${q.q.length >= 3 ? (results ? `<ul class="mp-list mp-friend-list">${results}</ul>` : '<p class="mp-note">Nessun giocatore con questo nome.</p>') : (q.hint ? `<p class="mp-note">${esc(q.hint)}</p>` : '')}</section>`;
  // a friend is known to the server by the user name only: the badge is drawn from it (initials, a fixed colour), not from a party or an avatar the server does not hand out. The matches in progress with the friend come from the list of matches already loaded.
  const withFriend = name => S.matches.filter(m => ['lobby', 'ready', 'running'].includes(m.status) && m.players.some(p => p.seat !== m.seat && String(p?.name ?? '').toLowerCase() === name.toLowerCase())).length;
  const hue = name => [...name].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 360, 7);
  const list = f.friends.map(x => `<li class="mp-friend"><span class="mp-friend-id"><i class="mp-friend-badge" aria-hidden="true" style="--h:${hue(x.username)}">${esc(String(x.username).slice(0, 2).toUpperCase())}</i><span class="mp-friend-name"><strong>${esc(x.username)}</strong>${presencePill(f.presence?.[x.username], x.username)}${withFriend(x.username) ? `<small>${withFriend(x.username)} ${withFriend(x.username) === 1 ? 'partita in corso con te' : 'partite in corso con te'}</small>` : ''}${x.challengePending ? '<small>sfida in attesa</small>' : ''}</span></span><span class="mp-actions"><button class="primary-button" data-mp-challenge="${esc(x.username)}"${x.challengePending ? ' disabled' : ''}>Sfida</button><button class="secondary-button" data-mp-profile="${esc(x.username)}">Profilo</button><button class="ghost-button" data-mp-fr-remove="${esc(x.username)}" aria-label="Rimuovi ${esc(x.username)} dagli amici">Rimuovi</button><button class="ghost-button" data-mp-report="${esc(x.username)}" aria-label="Segnala o blocca ${esc(x.username)}">Segnala / blocca</button></span>${S.profiles[x.username] ? profileBox(S.profiles[x.username]) : ''}</li>`).join('');
  const pending = f.outgoing.length ? `<p class="mp-note">In attesa di risposta: ${f.outgoing.map(r => `${esc(r.username)} <button class="ghost-button" data-mp-fr-cancel="${esc(r.username)}">annulla</button>`).join(', ')}</p>` : '';
  return `<div class="mp-top"><button class="ghost-button" data-mp-view="home">‹ Hub Multiplayer</button></div>
  ${sectionHero({ kicker: 'SFIDA UN AMICO', title: 'I tuoi amici', lead: 'Cerca un giocatore per nome utente, invia la richiesta e, quando accetta, sfidalo: la partita comincia solo quando entrambi confermate le regole. Vedi chi è online solo se la persona lo consente e ha l’app aperta in questo momento.', icon: 'users', actions: '' })}
  ${searchBox}
  <section class="sx-card mp-card"><span class="section-kicker">AMICI · ${f.friends.length}</span>${list ? `<ul class="mp-list mp-friends">${list}</ul>` : empty('Nessun amico ancora: cerca un nome utente qui sopra.')}${pending}</section>
  ${S.activityState === 'loading' && !S.activity.length ? '<section class="sx-card mp-card" aria-busy="true"><span class="section-kicker">ATTIVITÀ RECENTE DEGLI AMICI</span><div class="mp-sk-row"></div><span class="visually-hidden">Carico l’attività degli amici…</span></section>' : ''}${S.activityState === 'error' && !S.activity.length ? '<p class="mp-note" role="status">Non riesco a caricare l’attività degli amici: riapri la sezione per riprovare.</p>' : ''}${S.activity.length ? `<section class="sx-card mp-card"><span class="section-kicker">ATTIVITÀ RECENTE DEGLI AMICI</span><ul class="mp-list">${S.activity.map(a => `<li><span><strong>${esc(a.username)}</strong><small>${a.result === 'vittoria' ? 'ha vinto una sfida' : 'ha perso una sfida'}</small>${a.scenario ? `<small>${esc(scenarioLabel(a.scenario))}</small>` : ''}${a.weeks ? `<small>${a.weeks} settimane</small>` : ''}</span></li>`).join('')}</ul><p class="mp-note">Vedi solo ciò che i tuoi amici hanno scelto di mostrare.</p></section>` : ''}`;
}
const profileBox = p => `<dl class="mp-profile"><div><dt>Partite tra giocatori</dt><dd>${p.played}</dd></div><div><dt>Vinte</dt><dd>${p.won}</dd></div><div><dt>Perse</dt><dd>${p.lost}</dd></div><div><dt>Giocate con te</dt><dd>${p.withYou}</dd></div></dl>`;

// ---------- the programme and the rules, as the career shows them ----------
// up to four priorities in a match of the second version (every new match, a tournament); three in a first-version match one is invited to (the server trims anyway)
const priorityLimit = f => f.opponent === 'join' ? (S.joinPreview?.config?.v === 2 ? 4 : S.joinPreview ? 3 : 4) : 4;
// The four positions of the career's party (economia, welfare, ambiente, Europa), 1-5: identity of the party, shown in the summary and to the rival; no effect on the numbers of the match.
const POSITIONS = [['economia', 'Economia', 'più intervento pubblico', 'più mercato'], ['welfare', 'Welfare', 'più selettivo', 'più universale'], ['ambiente', 'Ambiente', 'crescita prima', 'transizione prima'], ['europa', 'Europa', 'più sovranità nazionale', 'più integrazione']];
const positionsBlock = f => `<fieldset class="mp-positions"><legend>Le quattro posizioni del partito</legend>${POSITIONS.map(([key, label, low, high]) => `<label class="mp-field mp-position"><span><b>${label}</b><small><i>${low}</i> ← ${f.positions?.[key] ?? 3} → <i>${high}</i></small></span><input type="range" min="1" max="5" step="1" value="${f.positions?.[key] ?? 3}" data-mp-position="${key}" aria-label="${label}" /></label>`).join('')}</fieldset><label class="mp-field"><span>Descrizione del partito (facoltativa)</span><input data-mp-field="party.description" maxlength="160" value="${esc(f.party.description ?? '')}" placeholder="Una riga su che cosa vuole il partito" /></label>`;
// The objective of a new match is decided by the SERVER from the game and the scenario: the page shows it, read-only, with the reason (it is never sent back as a choice)
function objectiveOf(f, rules, config = null) {
  const id = config?.objective ?? (f.game === 'corsa' ? rules.v2.corsaObjective : rules.v2.objectiveByScenario?.[f.scenario]);
  return rules.objectives.find(o => o.id === id) ?? null;
}
function readOnlyObjective(f, rules, config = null) {
  const o = objectiveOf(f, rules, config);
  if (!o) return '';
  return `<div class="mp-readonly" data-mp-objective="${esc(o.id)}"><strong>${esc(o.label)}</strong><small>${esc(o.detail)}</small></div><p class="mp-note">L’obiettivo lo stabilisce il server in base alla modalità e al livello elettorale: è lo stesso per entrambi i giocatori e non si cambia.</p>`;
}
// the rules of the match the invited player is about to join: the same read-only summary for host and guest
function joinRulesHtml(preview, rules) {
  const c = preview.config, host = preview.host;
  const game = rules.v2.games.find(g => g.id === c.game)?.label ?? 'Partita a turni';
  const format = rules.v2.formats.find(x => x.id === c.format)?.label ?? 'A turni';
  const scenario = rules.scenarios.find(x => x.id === c.scenario)?.label ?? c.scenario;
  const length = c.format === 'live' ? `${rules.v2.liveWeeks?.[c.game] ?? c.weeks} settimane in diretta, ${c.liveSeconds ?? ''} s a turno` : c.asyncHours ? `${c.weeks} settimane, scadenza in ${hoursText(c.asyncHours)}` : `${c.weeks} settimane`;
  const rows = [['Partita', game], ['Formato', format], ['Scenario', scenario], ['Obiettivo', objectiveOf({}, rules, c)?.label ?? '—'], ['Durata', length], ['Classifica', c.rules?.ranked ? 'competitiva: conta per la classifica' : 'amichevole: non conta per la classifica']];
  const who = preview.inherits ? `<p class="mp-note">Nella Corsa a Palazzo Chigi si usa il partito di chi ti ha invitato: potrai scegliere solo il tuo leader e il tuo avatar.</p><p class="mp-note">Il partito dell’host: <strong>${esc(host?.party ?? '—')}</strong></p>` : `<p class="mp-note">Creerai il tuo partito.</p><p class="mp-note">Il partito dell’host: <strong>${esc(host?.party ?? '—')}</strong></p>${host?.leader ? `<p class="mp-note">Il leader dell’host: ${esc(host.leader)}</p>` : ''}`;
  return `<dl class="mp-rules-list">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${who}`;
}
const hoursText = h => h < 24 ? `${h} ore` : h === 24 ? '1 giorno' : `${h / 24} giorni`;

function setupView() {
  const rules = S.rules; const f = S.form;
  const steps = [];   // the steps of the wizard, built below as plain data (no render side effects)
  const objectives = rules.objectives.filter(o => o.scenarios.includes(f.scenario));
  if (!objectives.some(o => o.id === f.objective)) f.objective = objectives[0].id;
  const choice = (name, items, current, render) => `<div class="mp-choices" role="radiogroup">${items.map(item => `<button type="button" class="mp-choice${item.id === current || item === current ? ' active' : ''}" role="radio" aria-checked="${item.id === current || item === current}" data-mp-set="${name}" data-value="${esc(item.id ?? item)}">${render(item)}</button>`).join('')}</div>`;
  const scenario = rules.scenarios.find(s => s.id === f.scenario);
  const themeButtons = Object.entries(rules.themes).map(([id, label]) => `<button type="button" class="mp-chip-btn${f.priorities.includes(id) ? ' active' : ''}" data-mp-priority="${id}" aria-pressed="${f.priorities.includes(id)}">${esc(label)}</button>`).join('');
  const maxPriorities = priorityLimit(f);
  const staffButtons = rules.staff.map(s => `<button type="button" class="mp-chip-btn${f.staff.includes(s.id) ? ' active' : ''}" data-mp-staff="${s.id}" aria-pressed="${f.staff.includes(s.id)}" title="${esc(s.detail)}">${esc(s.label)}</button>`).join('');
  const opponent = f.opponent === 'friend' ? `<p class="mp-note">Sfida diretta a <strong>${esc(S.challengeTo)}</strong>: riceverà l’invito e la partita comincia quando accetta e conferma le regole.</p>` : `<div class="mp-choices">${[['ai', 'Sfida l’AI', 'Si comincia subito. Non conta per la classifica.'], ['queue', 'Partita rapida', 'Ti abbina a un altro giocatore con le stesse regole: partita competitiva.'], ['human', 'Partita privata', 'Invita un amico con un codice: amichevole, senza classifica.'], ['open', 'Partita aperta', 'Visibile agli altri giocatori nella lista: competitiva.']].map(([id, label, detail]) => `<button type="button" class="mp-choice${f.opponent === id ? ' active' : ''}" data-mp-set="opponent" data-value="${id}"><strong>${label}</strong><small>${detail}</small></button>`).join('')}</div>`;
  const ai = f.opponent === 'ai' ? `<div class="mp-field"><span>Livello dell’AI</span>${choice('aiLevel', rules.aiLevels, f.aiLevel, l => `<strong>${esc(l.label)}</strong><small>${esc(l.detail)}</small>`)}<small class="mp-note">I livelli cambiano la qualità delle decisioni, mai le risorse: l’AI ha gli stessi mezzi tuoi.</small></div>` : '';
  const wait = f.opponent === 'queue' ? `<label class="mp-field"><span>Quanto aspettare prima di valutare l’AI</span><select data-mp-field="waitSeconds">${[15, 45, 90, 180].map(v => `<option value="${v}"${f.waitSeconds === v ? ' selected' : ''}>${v} secondi</option>`).join('')}</select><small class="mp-note">Passato il tempo sceglierai tu: continuare ad aspettare o sfidare l’AI. Nessuna sostituzione automatica.</small></label>` : '';
  const joining = f.opponent === 'join' || f.opponent === 'tjoin';
  const v2on = !joining && ['queue', 'friend', 'human', 'open', 'ai', 'tournament'].includes(f.opponent);   // every NEW match has game and format (the training against the computer and the tournaments too: always at the players' own pace)
  if (v2on && (f.opponent === 'ai' || f.opponent === 'tournament')) { f.format = 'async'; if (f.opponent === 'tournament') f.game = 'partito'; if (f.weeks === 6 && f.game === 'corsa') f.weeks = 12; }
  const oppHtml = opponent + ai + wait;
  const scenHtml = choice('scenario', rules.scenarios, f.scenario, s => `<strong>${esc(s.label)}</strong><small>${esc(s.detail)}</small>`) + `<p class="mp-note">${scenario.seats} seggi · ${scenario.territories.length} ${esc(scenario.unit)} · soglia ${scenario.threshold}%${scenario.bonus ? ` · premio di maggioranza ${Math.round(scenario.bonus * 100)}%` : ''}</p><p class="mp-note"><b>Modello semplificato.</b> Gli scenari sono modelli competitivi pensati per il gioco: non riproducono la legge elettorale italiana vigente né i suoi dettagli (collegi, coalizioni, ballottaggi); il premio di maggioranza, dove c’è, è un modello astratto. Servono a rendere confrontabili due partiti con gli stessi mezzi.</p>`;
  const timeHtml = `<div class="mp-field"><span>Durata</span>${choice('weeks', rules.durations.map(d => ({ id: d, label: `${d} settimane` })), f.weeks, d => `<strong>${d.label}</strong>`)}</div><div class="mp-field"><span>Tempo per ogni turno</span>${choice('turnHours', rules.turnHours.map(h => ({ id: h, label: h === 1 ? '1 ora (partita lampo)' : turnLabel(h) })), f.turnHours, d => `<strong>${d.label}</strong>`)}</div><div class="mp-field"><span>Se il turno non viene confermato</span>${choice('timeout', rules.timeouts, f.timeout, t => `<strong>${esc(t.label)}</strong><small>${esc(t.detail)}</small>`)}</div><p class="mp-note">Una proroga di ${rules.extensionHours} ore a testa, da concordare con l’avversario.</p>`;
  const leaderHtml = `<div class="mp-two"><label class="mp-field"><span>Nome del leader</span><input data-mp-field="leader.firstName" maxlength="24" value="${esc(f.leader.firstName)}" /></label><label class="mp-field"><span>Cognome</span><input data-mp-field="leader.lastName" maxlength="24" value="${esc(f.leader.lastName)}" /></label><label class="mp-field"><span>Genere</span><select data-mp-field="leader.gender"><option value="donna"${f.leader.gender === 'donna' ? ' selected' : ''}>Donna</option><option value="uomo"${f.leader.gender === 'uomo' ? ' selected' : ''}>Uomo</option></select></label></div><div class="mp-avatar-pick">${avatarSvg(f.leader.avatar, { size: 132, label: 'Il tuo politico', className: 'mp-leader-full', preview: true })}<button type="button" class="secondary-button" data-mp-avatar>Volto casuale</button><button type="button" class="secondary-button" data-mp-avatar-edit>Personalizza l’avatar</button><button type="button" class="secondary-button" data-mp-avatar-photo>Da fotografia</button></div>`;
  const leaderOnlyHtml = `<p class="mp-note">Nella Corsa a Palazzo Chigi si usa il partito di chi ti ha invitato: scegli soltanto il tuo leader e il suo aspetto.</p>${leaderHtml}`;
  const partyHtml = `${f.game === 'corsa' && v2on ? '<p class="mp-note">Nella Corsa a Palazzo Chigi si parte dal partito di chi crea la partita: chi accetta l’invito sceglie soltanto il proprio leader.</p>' : ''}${joining ? '<p class="mp-note">Se la partita è la Corsa a Palazzo Chigi si usa il partito di chi ti ha invitato: per te conta solo il leader.</p>' : ''}${v2.partyChoice(f, rules, { hits: S.catHits, query: S.catQuery, loading: S.catLoading })}${f.existing ? '' : `<div class="mp-two"><label class="mp-field"><span>Nome del partito</span><input data-mp-field="party.name" maxlength="40" value="${esc(f.party.name)}" placeholder="Es. Patto Civico" /></label><label class="mp-field"><span>Sigla</span><input data-mp-field="party.abbr" maxlength="6" value="${esc(f.party.abbr)}" placeholder="PC" /></label><label class="mp-field"><span>Colore</span><input type="color" data-mp-field="party.color" value="${esc(f.party.color)}" /></label></div>${f.catalogParty ? '' : logoPicker(f)}`}${leaderHtml}`;
  const progHtml = `<div class="mp-field"><span>${maxPriorities === 4 ? `Priorità del programma: da tre a quattro (${f.priorities.length}/4)` : `Tre priorità del programma (${f.priorities.length}/3)`}</span><div class="mp-chips">${themeButtons}</div></div>${maxPriorities === 4 ? positionsBlock(f) : ''}<div class="mp-field"><span>Profilo del leader</span>${choice('profile', rules.profiles, f.profile, p => `<strong>${esc(p.label)}</strong><small>${esc(p.detail)}</small>`)}</div><div class="mp-field"><span>Due collaboratori iniziali (${f.staff.length}/${rules.staffFree})</span><div class="mp-chips">${staffButtons}</div></div>${f.existing ? '<p class="mp-note">L’orientamento politico è quello del partito scelto. Ogni partito parte alla pari: nessuno ha vantaggi per la forza che ha nella realtà.</p>' : `<label class="mp-field"><span>Posizione politica: ${f.lean < -0.3 ? 'sinistra' : f.lean > 0.3 ? 'destra' : 'centro'} (${num(f.lean, 1)})</span><input type="range" min="-1" max="1" step="0.1" value="${f.lean}" data-mp-field="lean" /></label><p class="mp-note">Conta nelle trattative con i partiti già presenti e nelle alleanze di governo.</p>`}`;
  // the guided set-up is plain data: the match (scenario and objective; the opponent, the length and the turn timing are folded under «Opzioni avanzate»), the party, the programme
  const objectiveBox = readOnlyObjective(f, rules, joining ? S.joinPreview?.config : null);
  const objectivesHtml = objectiveBox;
  const humanOpponent = f.opponent === 'friend' || f.opponent === 'ai' || f.opponent === 'tournament' ? oppHtml : `<div class="mp-choices">${[['queue', 'Partita rapida', 'Ti abbina a un altro giocatore con le stesse regole: partita competitiva.'], ['human', 'Partita privata', 'Invita un amico con un codice: amichevole, senza classifica.'], ['open', 'Partita aperta', 'Visibile agli altri giocatori nella lista: competitiva.']].map(([id, label, detail]) => `<button type="button" class="mp-choice${f.opponent === id ? ' active' : ''}" data-mp-set="opponent" data-value="${id}"><strong>${label}</strong><small>${detail}</small></button>`).join('')}</div>${wait}`;
  const advancedV2 = `<details class="mp-advanced" data-mp-fold="adv-setup"${S.expanded['adv-setup'] ? ' open' : ''}><summary><strong>Opzioni avanzate</strong><small>${f.opponent === 'ai' ? `livello dell’AI (${esc(rules.aiLevels.find(l => l.id === f.aiLevel)?.label ?? '')})` : `come trovare l’avversario${f.opponent === 'queue' ? `, attesa prima di valutare l’AI (${f.waitSeconds} s)` : ''}`}</small></summary><div class="mp-adv-body"><h4>Avversario</h4>${humanOpponent}</div></details>`;
  const corsaNote = `<p class="mp-note"><b>Scenario fisso.</b> La Corsa a Palazzo Chigi si gioca sullo scenario nazionale con l’obiettivo «Governo»: elezioni, consultazioni, incarico, programma, ministri e voto di fiducia. I seggi da soli non bastano. Il modello elettorale è una semplificazione competitiva, non la legge elettorale vigente.</p>`;
  const partitoBody = `<h4>Scenario</h4>${scenHtml}<h4>Obiettivo</h4>${objectivesHtml}${v2.placeBlock(f, S.placeHits, f.scenario)}`;
  const matchStep = ['s-match', 'Partita', `${v2.gameFormatBlock(f, rules, { fixedFormat: f.opponent === 'ai' || f.opponent === 'tournament', fixedGame: f.opponent === 'tournament' })}${f.game === 'corsa' ? corsaNote : partitoBody}${advancedV2}`];
  // who joins sees the rules of the match first, read-only, the same summary the host had
  const rulesStep = joining && S.joinPreview ? ['s-rules', 'Le regole della partita', joinRulesHtml(S.joinPreview, rules)] : null;
  const inherits = Boolean(joining && S.joinPreview?.inherits);
  steps.push(...(joining ? (rulesStep ? [rulesStep] : []) : [matchStep]), ['s-party', inherits ? 'Il tuo leader' : 'Il tuo partito e il tuo politico', inherits ? leaderOnlyHtml : partyHtml], ...(inherits ? [] : [['s-prog', 'Programma e squadra', progHtml]]));
  // the guided procedure: one step at a time, progress and the summary of the choices always visible; the AI challenge can start from the party step
  const last = steps.length - 1; const step = Math.max(0, Math.min(S.step ?? 0, last));
  const partyAt = steps.findIndex(item => item[0] === 's-party');
  // the summary is the same for the host and for the guest: the guest reads the rules of the match from the server (S.joinPreview), the host his own choices; the objective is always the server's
  const pv = joining ? S.joinPreview?.config : null;
  const game = pv ? pv.game : f.game, format = pv ? pv.format : f.format, weeksOf = pv ? pv.weeks : f.weeks, scenarioId = pv ? pv.scenario : f.scenario;
  const secondOn = v2on || pv?.v === 2;
  const positionsText = POSITIONS.map(([key, label]) => `${label} ${f.positions?.[key] ?? 3}/5`).join(' · ');
  const summary = [...(secondOn ? [['Partita', rules.v2.games.find(g => g.id === game)?.label], ['Formato', rules.v2.formats.find(x => x.id === format)?.label]] : []), ['Avversario', joining ? (S.joinPreview?.host?.party ? `Invito di ${S.joinPreview.host.party}` : 'Invito ricevuto') : ({ ai: 'Computer', human: 'Un amico (codice)', queue: 'Partita rapida (abbinamento)', open: 'Partita aperta', friend: `Amico: ${S.challengeTo}`, tournament: 'Torneo', tjoin: 'Torneo (iscrizione)' }[f.opponent])], ...(joining && !pv ? [] : [['Scenario', game === 'corsa' ? 'Nazionale' : rules.scenarios.find(x => x.id === scenarioId)?.label], ['Obiettivo', objectiveOf(f, rules, pv)?.label ?? objectives.find(o => o.id === f.objective)?.label], ['Durata', format === 'live' ? `${rules.v2.liveWeeks[game]} settimane (live)` : `${weeksOf} settimane`]]), ...(v2on && f.place ? [['Comune', f.place.name]] : []), ['Il tuo partito', S.joinPreview?.inherits ? `${S.joinPreview.host?.party ?? ''} (del host)` : f.existing ? (rules.v2.baseline.find(x => x.id === f.existing)?.name ?? '—') : (f.party.name || '—')], ...(S.joinPreview?.inherits ? [] : [['Priorità', f.priorities.length ? f.priorities.map(id => rules.themes[id]).join(', ') : '—'], ...(secondOn ? [['Posizioni', positionsText]] : [])])];
  const stepper = `<ol class="mp-stepper" aria-label="Avanzamento">${steps.map((item, i) => `<li class="${i === step ? 'current' : i < step ? 'done' : ''}"><button type="button" data-mp-step="${i}" aria-current="${i === step}"><b>${i + 1}</b><span>${esc(item[1])}</span></button></li>`).join('')}</ol><div class="mp-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${steps.length}" aria-valuenow="${step + 1}"><i style="width:${Math.round((step + 1) / steps.length * 100)}%"></i></div>`;
  const quick = f.opponent === 'ai' && partyAt > step ? `<button type="button" class="secondary-button" data-mp-step="${partyAt}">Avvio rapido: salta alla scelta del partito</button>` : '';
  const finalStep = step === last;
  return `<div class="mp-top"><button class="ghost-button" data-mp-view="home">‹ Hub Multiplayer</button></div>
  <header class="mp-wizard-head"><span class="section-kicker">NUOVA SFIDA · PASSAGGIO ${step + 1} DI ${steps.length}</span><h2>${esc(steps[step][1])}</h2><p class="mp-note">${joining ? 'Crea il tuo partito: le regole sono quelle scelte da chi ti ha invitato, le vedrai prima di confermare.' : 'Le scelte sono salvate mentre procedi; il riepilogo accanto mostra la partita che stai creando.'}</p></header>
  ${stepper}
  <div class="mp-wizard"><section class="sx-card mp-card mp-step-body">${steps[step][2]}${quick ? `<div class="mp-actions">${quick}</div>` : ''}</section>
  <aside class="sx-card mp-card mp-summary"><span class="section-kicker">RIEPILOGO</span><dl>${summary.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v ?? '—')}</dd></div>`).join('')}</dl><p class="mp-note mp-summary-rule" data-mp-summary-rule>${esc(joining ? 'Regole e obiettivo sono quelli di chi ti ha invitato: le rivedi prima di confermare.' : v2on && f.game === 'corsa' ? 'Obiettivo fisso, deciso dal server: formare il Governo e ottenere la fiducia. Il partito di partenza lo sceglie chi crea la partita; chi accetta sceglie soltanto il proprio leader.' : 'L’obiettivo è registrato dal server alla creazione e dopo la conferma delle regole non si cambia più.')}</p></aside></div>
  <div class="mp-dock mp-wizard-dock"><p class="mp-note">${esc(S.error)}</p><div class="mp-actions">${step > 0 ? `<button type="button" class="secondary-button" data-mp-step="${step - 1}">Indietro</button>` : ''}${finalStep ? `<button class="primary-button" data-mp-create${S.busy ? ' disabled' : ''}>${S.busy === 'create' ? 'Creazione…' : joining ? 'Entra nella partita' : f.opponent === 'ai' ? 'Crea e sfida l’AI' : f.opponent === 'friend' ? 'Invia la sfida' : f.opponent === 'queue' ? 'Cerca un avversario' : f.opponent === 'tournament' ? 'Crea il torneo' : f.opponent === 'tjoin' ? 'Iscrivimi al torneo' : 'Crea la partita'}</button>` : `<button type="button" class="primary-button" data-mp-step="${step + 1}">Avanti</button>`}</div></div>`;
}


// ---------- quick match (the queue), statistics, tournaments, privacy ----------
function queueView() {
  const q = S.queue; const waits = S.rules.social?.queueWaits ?? [15, 45, 90, 180];
  if (!q) return `<div class="mp-top"><button class="ghost-button" data-mp-view="home">‹ Hub Multiplayer</button></div>${empty('Nessuna ricerca in corso.')}`;
  const waited = q.waited ?? 0; const limit = S.form?.waitSeconds ?? 45; const offer = waited >= limit && !S.queueKeep;
  const fact = q.compatible > 0 ? `${q.compatible} ${q.compatible === 1 ? 'giocatore sta' : 'giocatori stanno'} cercando con le tue stesse regole.` : q.searching > 1 ? `${q.searching} giocatori cercano una partita, ma con regole diverse dalle tue.` : 'Per ora nessun altro cerca una partita con queste regole.';
  const cfg = q.config ?? {};
  return `<div class="mp-top"><button class="ghost-button" data-mp-view="home">‹ Hub Multiplayer</button></div>
  ${sectionHero({ kicker: 'PARTITA RAPIDA', title: 'Cerco un avversario…', lead: 'La ricerca resta attiva finché questa pagina è aperta. Quando un altro giocatore cerca le tue stesse regole, vi abbino e confermate le regole insieme.', icon: 'users' })}
  <section class="sx-card mp-card"><div class="mp-wait"><span class="mp-spinner" aria-hidden="true"></span><div><strong>In ricerca da ${waited} secondi</strong><small>${esc(fact)}</small></div></div>
  <ul class="mp-rules">${cfg.game ? `<li><b>Partita</b> <span>${esc(v2.modeLine(cfg, S.rules))}</span></li>` : ''}<li><b>Scenario</b> <span>${esc(cfg.game === 'corsa' ? 'Nazionale' : scenarioLabel(cfg.scenario))}</span></li><li><b>Obiettivo</b> <span>${esc(cfg.game === 'corsa' ? 'Governo' : S.rules.objectives.find(o => o.id === cfg.objective)?.label ?? '')}</span></li><li><b>Durata</b> <span>${cfg.format === 'live' ? `${cfg.weeks} settimane · ${esc(v2.secondsLabel(cfg.liveSeconds ?? 90))} per turno` : cfg.game ? `${cfg.weeks} settimane · scadenza ${esc(v2.hoursLabel(cfg.asyncHours ?? 72))}` : `${cfg.weeks} settimane · turno di ${turnLabel(cfg.turnHours ?? 24)}`}</span></li><li><b>Classifica</b> <span>conta (partita competitiva)</span></li></ul>
  <p class="mp-note">Attesa prima di valutare l’AI: ${waits.join(' / ')} secondi, a tua scelta. L’AI non subentra mai da sola.</p>
  ${offer ? `<div class="mp-offer" role="alert"><strong>Nessun avversario trovato per ora</strong><p>Puoi continuare ad aspettare un giocatore reale oppure giocare subito contro l’AI: una partita di allenamento che non conta per la classifica.</p><div class="mp-actions"><button class="secondary-button" data-mp-queue-wait>Continua ad aspettare</button><div class="mp-ai-pick"><select data-mp-ai-level aria-label="Livello dell’AI">${S.rules.aiLevels.map(l => `<option value="${l.id}"${l.id === 'medio' ? ' selected' : ''}>${esc(l.label)}</option>`).join('')}</select><button class="primary-button" data-mp-queue-ai>Gioca contro l’AI</button></div></div></div>` : ''}
  <div class="mp-actions"><button class="ghost-button danger" data-mp-queue-cancel>Annulla la ricerca</button></div></section>`;
}
function statsView() {
  const st = S.stats, rk = S.ranking;
  if (!st || !rk) return `<div class="mp-top"><button class="ghost-button" data-mp-view="home">‹ Hub Multiplayer</button></div>${empty('Carico statistiche e classifica…')}`;
  const you = rk.you; const rules = S.rules;
  const panels = v2.rankingPanels(st, rk, S.rkScope, rules);
  const pers = st.records.fastestWin ? `Vittoria più rapida: ${st.records.fastestWin.weeks} settimane.` : '';
  const wide = st.records.widestMargin ? ` Margine più ampio: ${num(st.records.widestMargin.gap, 1)} punti.` : '';
  const title = rk.scope === 'world' ? 'Classifica mondiale' : `Stagione ${String(rk.season).replace(/^S/, '')}`;
  const awards = panels.mine.length ? `<p class="mp-note"><b>I tuoi titoli:</b> ${panels.mine.map(a => `${esc(a.badge.replace('stagione-', ''))} (${esc(a.season)})`).join(', ')}. Sono solo estetici: non danno vantaggi in partita.</p>` : '';
  return `<div class="mp-top"><button class="ghost-button" data-mp-view="home">‹ Hub Multiplayer</button></div>
  ${sectionHero({ kicker: 'STATISTICHE E CLASSIFICA', title, lead: rk.rules.text, icon: 'trophy', kpis: [{ label: 'Punteggio', value: String(you.score), note: you.position ? `posizione ${you.position}` : `ancora ${you.needed} partite per entrare` }, { label: 'Vinte / perse', value: `${st.won} / ${st.lost}`, note: `${st.completed} concluse` }, { label: 'Completamento', value: st.completion == null ? '—' : `${st.completion}%`, note: `${st.started} iniziate` }, { label: 'Affidabilità', value: you.reliability == null ? '—' : `${you.reliability}%`, note: `${st.abandons} abbandoni` }] })}
  <section class="sx-card mp-card"><span class="section-kicker">CLASSIFICA</span><h3>${rk.scope === 'world' ? 'I migliori di sempre' : 'I migliori della stagione'}</h3>${panels.tabs}${panels.board}${rk.scope === 'season' && rk.range ? `<p class="mp-note">La stagione dura ${rk.rules.seasonDays} giorni${rk.daysLeft != null ? `: ne restano ${rk.daysLeft}` : ''}. Ai primi tre del bilancio finale va un titolo estetico.</p>` : '<p class="mp-note">La classifica mondiale non si azzera mai.</p>'}${panels.awards}</section>
  <section class="sx-card mp-card"><span class="section-kicker">COME SI CALCOLA</span><h3>Il tuo punteggio</h3>${panels.parts}<details class="mp-fold" data-mp-fold="rk-rules"><summary><strong>Criteri pubblici</strong></summary><div class="mp-fold-body">${v2.rankingRules(rk)}<p class="mp-note">Contano solo le partite competitive tra due persone concluse; le partite amichevoli e contro l’AI non contano. Chi gioca ripetutamente contro lo stesso avversario non guadagna oltre il limite. Niente si compra: nessun vantaggio acquistabile.</p></div></details></section>
  <section class="sx-card mp-card"><span class="section-kicker">PROFILO COMPETITIVO</span><h3>Come giochi</h3>${awards}<dl class="mp-final-stats"><div><dt>Serie di vittorie</dt><dd>${st.bestStreak}</dd></div><div><dt>Partite tra giocatori</dt><dd>${st.humanGames}</dd></div><div><dt>Partite competitive valide</dt><dd>${st.rankedGames}</dd></div><div><dt>Punteggio mondiale</dt><dd>${st.world?.score ?? '—'}</dd></div></dl><p class="mp-note">${esc(pers)}${esc(wide)} ${esc(st.note)}</p>
  <h4>Per tipo di partita</h4>${panels.byGame}${panels.recent ? `<h4>Ultime partite</h4>${panels.recent}` : ''}
  ${st.opponents.length ? `<h4>Avversari</h4><ul class="mp-list">${st.opponents.map(o => `<li><span><strong>${esc(o.username)}</strong><small>${o.won} vittorie tue · ${o.lost} sconfitte</small></span></li>`).join('')}</ul>` : ''}</section>`;
}
function tournamentsView() {
  const t = S.tournaments; const sizes = S.rules.social?.tournamentSizes ?? [4, 8, 16];
  const list = t?.tournaments ?? [];
  const card = x => `<article class="mp-invite-card"><div><strong>${esc(x.name)}</strong><small>${x.size} partecipanti · ${x.status === 'registration' ? `iscrizioni aperte (${x.players}/${x.size})` : x.status === 'running' ? `in corso, turno ${x.round}` : x.status === 'finished' ? `concluso${x.winner ? `: vince ${esc(x.winner)}` : ''}` : 'annullato'}${x.invited ? ' · invitato' : ''}${x.youOut ? ' · eliminato' : ''}</small></div><div class="mp-actions"><button class="${x.invited ? 'primary-button' : 'secondary-button'}" data-mp-tour="${esc(x.id)}">${x.invited ? 'Rispondi all’invito' : 'Apri'}</button></div></article>`;
  return `<div class="mp-top"><button class="ghost-button" data-mp-view="home">‹ Hub Multiplayer</button></div>
  ${sectionHero({ kicker: 'TORNEI PRIVATI', title: 'Coppe a eliminazione diretta', lead: `Tornei da ${sizes.join(', ')} partecipanti tra amici o con un codice: ogni sfida del tabellone è una partita 1 contro 1 vera, con le stesse regole. Chi non conferma l’inizio entro 48 ore perde a tavolino.`, icon: 'trophy', actions: '' })}
  <section class="sx-card mp-card"><span class="section-kicker">NUOVO TORNEO</span><div class="mp-choices" role="radiogroup" aria-label="Partecipanti">${sizes.map(n => `<button type="button" class="mp-choice${S.tform.size === n ? ' active' : ''}" role="radio" aria-checked="${S.tform.size === n}" data-mp-tsize="${n}"><strong>${n} partecipanti</strong><small>${Math.log2(n)} turni</small></button>`).join('')}</div><div class="mp-actions"><button class="primary-button" data-mp-new="tournament">Crea il torneo</button></div>
  <form class="mp-inline" data-mp-tjoin-form><input name="code" inputmode="text" autocapitalize="characters" autocomplete="off" maxlength="14" placeholder="Codice del torneo" aria-label="Codice del torneo" /><button class="secondary-button" type="submit">Iscriviti con un codice</button></form></section>
  <section class="sx-card mp-card"><span class="section-kicker">I TUOI TORNEI</span>${list.length ? list.map(card).join('') : empty('Nessun torneo ancora. Crea il primo o iscriviti con un codice.')}</section>`;
}
function tournamentView() {
  const t = S.tournament; if (!t) return `<div class="mp-top"><button class="ghost-button" data-mp-view="tournaments">‹ Tornei</button></div>${empty('Torneo non disponibile.')}`;
  const slot = x => x ? `<span class="${x.out ? 'out' : ''}"><strong>${esc(x.name)}</strong><small>${esc(x.party ?? '')}</small></span>` : '<span class="tbd"><small>da definire</small></span>';
  const bracket = `<div class="mp-bracket" role="list">${t.rounds.map(r => `<div class="mp-round" role="listitem"><h4>${esc(r.label)}</h4>${r.ties.map(x => `<div class="mp-tie${x.status === 'finished' ? ' done' : ''}">${slot(x.a)}<em>vs</em>${slot(x.b)}${x.winner ? `<small class="mp-note">Avanza ${esc((x.winner === x.a?.slot ? x.a : x.b)?.name ?? '')}</small>` : ''}${x.matchId ? `<button class="primary-button" data-mp-open="${esc(x.matchId)}">Gioca la sfida</button>` : ''}</div>`).join('')}</div>`).join('')}</div>`;
  const code = S.tournamentCode ? `<div class="mp-code"><span class="section-kicker">CODICE DEL TORNEO</span><strong>${esc(S.tournamentCode)}</strong><small>Mostrato adesso: chi lo ha può iscriversi finché ci sono posti.</small><div class="mp-actions"><button class="secondary-button" data-mp-copy="${esc(S.tournamentCode)}">Copia il codice</button></div></div>` : '';
  const invite = t.owner && t.status === 'registration' ? `<form class="mp-inline" data-mp-tinvite-form><input name="username" autocomplete="off" maxlength="32" placeholder="Nome utente di un amico" aria-label="Invita un amico" /><button class="secondary-button" type="submit">Invita</button></form>` : '';
  const join = t.invited && !t.youIn ? `<div class="mp-offer"><strong>Sei stato invitato</strong><p>Crea il tuo partito per iscriverti.</p><div class="mp-actions"><button class="primary-button" data-mp-new="tjoin" data-mp-tid="${esc(t.id)}">Iscriviti</button><button class="secondary-button" data-mp-tdecline="${esc(t.id)}">Rifiuta</button></div></div>` : '';
  return `<div class="mp-top"><button class="ghost-button" data-mp-view="tournaments">‹ Tornei</button></div>
  ${sectionHero({ kicker: `TORNEO · ${t.size} PARTECIPANTI`, title: t.name, lead: `${t.status === 'registration' ? `Iscrizioni aperte: ${t.players.length}/${t.size}. Il torneo comincia da solo quando i posti sono pieni.` : t.status === 'running' ? `In corso: turno ${t.round} di ${t.rounds.length}.` : t.status === 'finished' ? `Concluso: vince ${t.winner?.name ?? ''}.` : 'Annullato.'}`, icon: 'trophy', actions: '' })}
  <section class="sx-card mp-card">${join}${code}${invite}${t.status === 'registration' ? `<ul class="mp-list">${t.players.map(p => `<li><span><strong>${esc(p.name)}${p.you ? ' (tu)' : ''}</strong><small>${esc(p.party ?? '')}</small></span></li>`).join('')}</ul><div class="mp-actions"><button class="ghost-button danger" data-mp-twithdraw="${esc(t.id)}">${t.owner ? 'Annulla il torneo' : 'Ritirati'}</button></div>` : bracket}<p class="mp-note">${esc(t.rules)}</p></section>`;
}
function settingsView() {
  const st = S.settings ?? { presence: 'friends', lastSeen: true, activity: true, ranking: true };
  const toggle = (key, label, hint, on) => `<label class="mp-switch"><input type="checkbox" data-mp-setting="${key}"${on ? ' checked' : ''} /><span><strong>${esc(label)}</strong><small>${esc(hint)}</small></span></label>`;
  return `<div class="mp-top"><button class="ghost-button" data-mp-view="home">‹ Hub Multiplayer</button></div>
  ${sectionHero({ kicker: 'PRIVACY E BLOCCHI', title: 'Chi ti vede, chi può sfidarti', lead: 'Decidi che cosa vedono gli altri di te. Niente chat libera: solo messaggi rapidi predefiniti, che si possono sempre ignorare.', icon: 'shield', actions: '' })}
  <section class="sx-card mp-card"><span class="section-kicker">PRESENZA</span>${toggle('presence', 'Mostra agli amici se sono online', 'Spento: appari sempre offline, senza ultimo accesso.', st.presence === 'friends')}${toggle('lastSeen', 'Mostra l’ultimo accesso', 'Solo agli amici, solo se la presenza è visibile.', st.lastSeen)}${toggle('activity', 'Mostra agli amici i miei ultimi risultati', 'Vittoria o sconfitta e tipo di sfida; mai i dettagli.', st.activity)}${toggle('ranking', 'Compari nella classifica stagionale', 'Spento: giochi comunque, ma non compari nell’elenco.', st.ranking)}</section>
  <section class="sx-card mp-card"><span class="section-kicker">GIOCATORI BLOCCATI</span>${S.blocks.length ? `<ul class="mp-list">${S.blocks.map(b => `<li><span><strong>${esc(b.username)}</strong></span><button class="secondary-button" data-mp-unblock="${esc(b.username)}">Sblocca</button></li>`).join('')}</ul>` : empty('Nessun giocatore bloccato.')}<p class="mp-note">Un giocatore bloccato non può inviarti richieste, sfide o messaggi, e non vede la tua presenza.</p></section>`;
}
function reportView() {
  const who = S.reportTo; const reasons = S.rules.social?.reportReasons ?? {};
  return `<div class="mp-top"><button class="ghost-button" data-mp-view="${S.match ? 'match' : 'friends'}">‹ Indietro</button></div>
  ${sectionHero({ kicker: 'SEGNALA O BLOCCA', title: who, lead: 'Puoi bloccare il giocatore (smette di vederti e di scriverti) e, se serve, segnalarlo. La segnalazione resta riservata.', icon: 'shield', actions: '' })}
  <section class="sx-card mp-card"><form data-mp-report-form class="mp-form"><label class="mp-field"><span>Motivo</span><select name="reason">${Object.entries(reasons).map(([id, label]) => `<option value="${id}">${esc(label)}</option>`).join('')}</select></label><label class="mp-field"><span>Nota (facoltativa, 200 caratteri)</span><input name="note" maxlength="200" autocomplete="off" /></label><div class="mp-actions"><button class="primary-button" type="submit" name="act" value="report">Segnala e blocca</button><button class="secondary-button" type="submit" name="act" value="block">Solo blocca</button></div></form></section>`;
}
function rematchView() {
  const r = S.rematch; if (!r) return hubView();
  const cfg = r.config;
  const change = (name, label, options) => `<div class="mp-field"><span>${label}</span><div class="mp-choices">${options.map(([v, text]) => `<button type="button" class="mp-choice${cfg[name] === v ? ' active' : ''}" data-mp-rm="${name}" data-value="${v}"><strong>${esc(text)}</strong></button>`).join('')}</div></div>`;
  return `<div class="mp-top"><button class="ghost-button" data-mp-open="${esc(r.id)}">‹ Risultato</button></div>
  ${sectionHero({ kicker: 'RIVINCITA', title: `Sfida di nuovo ${r.to}`, lead: 'La sfida parte come invito diretto allo stesso giocatore, con le regole della partita appena conclusa. Puoi cambiarle prima di inviarla.', icon: 'flag', actions: '' })}
  <section class="sx-card mp-card">${cfg.game ? `<p class="mp-note"><b>${esc(v2.modeLine(cfg, S.rules))}</b></p>${cfg.format === 'live' ? change('liveSeconds', 'Tempo per turno', S.rules.v2.liveSeconds.map(x => [x, v2.secondsLabel(x)])) : `${change('weeks', 'Durata', (cfg.game === 'corsa' ? S.rules.v2.corsaDurations : S.rules.durations).map(d => [d, `${d} settimane`]))}${change('asyncHours', 'Scadenza della partita', S.rules.v2.asyncHours.map(h => [h, v2.hoursLabel(h)]))}`}` : `${change('weeks', 'Durata', S.rules.durations.map(d => [d, `${d} settimane`]))}${change('turnHours', 'Tempo per turno', S.rules.turnHours.map(h => [h, turnLabel(h)]))}`}<ul class="mp-rules"><li><b>Scenario</b> <span>${esc(scenarioLabel(cfg.scenario))}</span></li><li><b>Obiettivo</b> <span>${esc(S.rules.objectives.find(o => o.id === cfg.objective)?.label ?? '')}</span></li></ul>
  ${r.unavailable ? `<div class="mp-offer" role="alert"><strong>${esc(r.unavailable)}</strong><p>Non è più possibile giocare la rivincita con questo giocatore: puoi creare una nuova partita privata con le stesse regole.</p><div class="mp-actions"><button class="primary-button" data-mp-new="human">Crea una nuova partita privata</button></div></div>` : `<div class="mp-actions"><button class="primary-button" data-mp-rm-send${S.busy ? ' disabled' : ''}>Invia la sfida</button><button class="ghost-button" data-mp-open="${esc(r.id)}">Annulla</button></div>`}</section>`;
}

// the two parties face to face: name and mark, leader, colours, confirmation (lobby) or consensus and seats (match)
function lobbyFace(m) {
  const me = m.players.find(p => p.seat === m.me); const rival = m.players.find(p => p.seat !== m.me); const cfg = m.config;
  const side = (p, you) => `<div class="mp-face${you ? ' you' : ''}"><span class="mp-vs-badge" ${p?.color ? `style="border-color:${esc(p.color)}"` : ''} aria-hidden="true">${esc(String(p?.abbr ?? p?.party ?? '?').slice(0, 3).toUpperCase())}</span><strong>${esc(p?.party ?? 'Avversario da trovare')}</strong><small>${esc(p?.leader ?? p?.name ?? (you ? 'Tu' : m.mode === 'ai' ? 'Intelligenza artificiale' : 'In attesa…'))}</small>${badge(p?.startConfirmed ? 'Regole confermate' : p ? 'Da confermare' : 'Posto libero', p?.startConfirmed ? 'good' : 'warn')}</div>`;
  return `<section class="mp-lobby-face" aria-label="I due partiti">${side(me, true)}<div class="mp-vs-mid"><b>VS</b><small>${esc(cfg.game ? v2.modeLine(cfg, S.rules) : scenarioLabel(cfg.scenario))} · ${cfg.weeks} settimane</small></div>${side(rival, false)}</section>`;
}
const leaderName = party => [party?.leader?.firstName, party?.leader?.lastName].filter(Boolean).join(' ') || party?.name || '';
function leadBar(m) {
  const g = m.game; const you = m.me; const foe = you === 'A' ? 'B' : 'A'; const p = g.poll.latest; const a = p[you] ?? 0, b = p[foe] ?? 0; const total = Math.max(1, a + b);
  const lead = a === b ? 'Parità' : a > b ? `In vantaggio ${g.parties[you].abbr} di ${(a - b).toFixed(1).replace('.', ',')} punti` : `In vantaggio ${g.parties[foe].abbr} di ${(b - a).toFixed(1).replace('.', ',')} punti`;
  return `<section class="mp-lead" aria-label="Chi è in vantaggio"><div class="mp-lead-names"><span><b>${esc(g.parties[you].abbr)}</b> ${esc(leaderName(g.parties[you]))}</span><span>${esc(leaderName(g.parties[foe]))} <b>${esc(g.parties[foe].abbr)}</b></span></div><div class="mp-lead-bar" role="img" aria-label="${esc(lead)}"><i style="width:${(a / total * 100).toFixed(1)}%"></i></div><div class="mp-lead-nums"><span>${pct(a)} · ${g.seats[you] ?? 0} seggi</span><strong>${esc(lead)}</strong><span>${g.seats[foe] ?? 0} seggi · ${pct(b)}</span></div><small class="mp-note">Obiettivo: ${esc(g.objective.label)} · ${m.status === 'finished' ? 'sfida conclusa' : `${g.weeks - g.week + 1} settimane alla fine`}</small></section>`;
}
function lobbyView(m) {
  const me = m.players.find(p => p.seat === m.me); const rival = m.players.find(p => p.seat !== m.me);
  const cfg = m.config;
  const since = S.waitSince[m.id] ?? Date.now(); const waited = Math.floor((Date.now() - since) / 1000);
  const limit = (JSON.parse(localStorage.getItem('politicando.mp.wait') || '{}')[m.id]) ?? 45;
  const searching = m.status === 'lobby' && m.visibility === 'open';
  const offerAi = m.status === 'lobby' && m.owner && waited >= limit && !S.waitChoice[m.id];
  const link = S.codeInfo?.[m.id];
  const liveNote = cfg.format === 'live' && ['lobby', 'ready'].includes(m.status) ? `<p class="mp-note"><b>Partita live:</b> comincia solo con entrambi collegati. La sala resta aperta ${S.rules.v2.liveLobbyMinutes} minuti, poi si chiude da sola.</p>` : '';
  const codeBlock = m.status === 'lobby' && m.owner ? `<div class="mp-code"><span class="section-kicker">CODICE D’INVITO</span>${link?.code ? `<strong data-mp-code>${esc(link.code)}</strong><small>Scade ${esc(new Date(link.codeExpires).toLocaleString(localeOf()))}. Si usa una volta sola.</small><div class="mp-actions"><button class="secondary-button" data-mp-copy="${esc(link.code)}">Copia il codice</button><button class="secondary-button" data-mp-copy="${esc(link.link)}">Copia il collegamento</button></div>` : `<small>Il codice si mostra una volta sola quando viene creato. Genera un nuovo invito per vederne un altro.</small>`}<button class="secondary-button" data-mp-invite>Genera un nuovo invito</button></div>` : '';
  const search = searching ? `<div class="mp-wait"><span class="mp-spinner" aria-hidden="true"></span><div><strong>Cerco un avversario…</strong><small>In attesa da ${waited} secondi.</small></div></div>` : (m.status === 'lobby' ? `<div class="mp-wait"><span class="mp-spinner" aria-hidden="true"></span><div><strong>In attesa del secondo giocatore</strong><small>Condividi il codice: la partita comincia quando entrambi confermate le regole.</small></div></div>` : '');
  const aiOffer = offerAi ? `<div class="mp-offer" role="alert"><strong>Nessun avversario è ancora entrato</strong><p>Puoi continuare ad aspettare un giocatore reale oppure iniziare subito contro l’intelligenza artificiale. La scelta è tua: non cambia nulla da solo.</p><div class="mp-actions"><button class="secondary-button" data-mp-keep-waiting="${esc(m.id)}">Continua ad aspettare</button><div class="mp-ai-pick"><select data-mp-ai-level aria-label="Livello dell’AI">${S.rules.aiLevels.map(l => `<option value="${l.id}"${l.id === 'medio' ? ' selected' : ''}>${esc(l.label)}</option>`).join('')}</select><button class="primary-button" data-mp-to-ai="${esc(m.id)}">Sfida l’AI</button></div></div></div>` : '';
  const ready = m.status === 'ready' ? `<div class="mp-confirm"><h3>Regole della partita</h3>${rulesSummary(m)}<p class="mp-note">${me.startConfirmed ? 'Hai confermato.' : 'Controlla le regole: ogni giocatore deve confermarle prima dell’inizio.'} ${rival?.startConfirmed ? `${esc(rival.name)} ha confermato.` : `${esc(rival?.name ?? 'L’avversario')} non ha ancora confermato.`}</p><button class="primary-button" data-mp-start="${esc(m.id)}"${me.startConfirmed || S.busy ? ' disabled' : ''}>${me.startConfirmed ? 'In attesa dell’avversario…' : 'Confermo le regole e comincio'}</button></div>` : '';
  return `<div class="mp-top"><button class="ghost-button" data-mp-view="home">‹ Multiplayer</button></div>
  ${sectionHero({ kicker: `MULTIPLAYER · ${cfg.game ? v2.modeLine(cfg, S.rules).toUpperCase() : scenarioLabel(cfg.scenario).toUpperCase()}`, title: m.status === 'ready' ? 'Si comincia: conferma le regole' : 'Sala d’attesa', lead: 'La partita comincia quando entrambi i giocatori hanno confermato le regole.', icon: 'users' })}
  ${lobbyFace(m)}
  <section class="sx-card mp-card">${search}${liveNote}${aiOffer}${codeBlock}${ready}${m.status === 'lobby' ? `<div class="mp-actions"><button class="ghost-button danger" data-mp-abandon="${esc(m.id)}">Annulla la partita</button></div>` : ''}</section>
  ${m.status === 'ready' ? '' : `<section class="sx-card mp-card"><h3>Regole</h3>${rulesSummary(m)}</section>`}`;
}
function rulesSummary(m) {
  const c = m.config; const r = S.rules;
  const sc = r.scenarios.find(s => s.id === c.scenario); const ob = r.objectives.find(o => o.id === c.objective); const mo = r.modes.find(x => x.id === c.mode);
  if (c.game) return `<ul class="mp-rules"><li><b>Partita</b> <span>${esc(v2.modeLine(c, r))}</span></li><li><b>Scenario</b> <span>${esc(c.game === 'corsa' ? 'Nazionale' : sc?.label)}</span></li><li><b>Obiettivo</b> <span>${esc(c.game === 'corsa' ? 'Governo e fiducia' : ob?.label)}</span>${c.reform && c.game !== 'corsa' ? ` («<span>${esc(r.reforms.find(x => x.id === c.reform)?.label ?? '')}</span>»)` : ''}</li><li><b>Durata</b> <span>${c.weeks} settimane di gioco</span>; <span>${c.format === 'live' ? `${esc(v2.secondsLabel(c.liveSeconds ?? 90))} per turno` : `scadenza della partita ${esc(v2.hoursLabel(c.asyncHours ?? 72))}`}</span></li>${c.place ? `<li><b>Comune</b> <span>${esc(c.place.name)}</span></li>` : ''}<li><b>Classifica</b> <span>${m.mode === 'ai' ? 'non conta' : c.rules?.ranked === false ? 'partita amichevole: non conta' : 'partita competitiva'}</span></li><li><b>Ricompense con video</b> <span>disattivate in questa sfida</span></li></ul>${v2.criteriaBlock(c)}`;
  return `<ul class="mp-rules"><li><b>Scenario</b> <span>${esc(sc?.label)}</span> — <span>${sc?.seats} seggi</span></li><li><b>Obiettivo</b> <span>${esc(ob?.label)}</span>${c.reform ? ` («<span>${esc(r.reforms.find(x => x.id === c.reform)?.label ?? '')}</span>»)` : ''}</li><li><b>Modalità</b> <span>${esc(mo?.label)}</span> — <span>${c.weeks} settimane</span></li><li><b>Turno</b> <span>${turnLabel(c.turnHours)}</span>; <span>${esc(r.timeouts.find(t => t.id === c.timeout)?.label ?? '')}</span></li><li><b>Spareggio</b> <span>${esc(S.match?.game?.tiebreaks?.join(' → ') ?? 'valore dell’obiettivo → voti → seggi → reputazione → sorteggio con seme pubblicato')}</span></li><li><b>Ricompense con video</b> <span>disattivate in questa sfida</span></li></ul>`;
}

// ---------- charts, comparison, decisive moments ----------
const histOf = m => m.game.poll.history.filter(h => h.week >= 0);
const gapAt = (h, you, foe) => (h.shares[you] ?? 0) - (h.shares[foe] ?? 0);
function consensusChart(m) {
  const g = m.game; const you = m.me; const foe = you === 'A' ? 'B' : 'A'; const hist = histOf(m); const mode = S.chart.mode;
  if (hist.length < 2) return empty('Il grafico compare dopo la prima settimana giocata.');
  const W = 640, H = 230, L = 38, R = 14, T = 14, B = 28; const n = hist.length;
  const series = mode === 'gap' ? [{ id: 'gap', color: '#c4a66a', label: 'Distacco', get: h => gapAt(h, you, foe) }] : [{ id: you, color: g.parties[you].color, label: g.parties[you].name, get: h => h.shares[you] ?? 0 }, { id: foe, color: g.parties[foe].color, label: g.parties[foe].name, get: h => h.shares[foe] ?? 0 }];
  const values = series.flatMap(x => hist.map(x.get)); if (mode === 'gap') values.push(0);
  let lo = Math.floor(Math.min(...values) - 1), hi = Math.ceil(Math.max(...values) + 1); if (hi - lo < 4) { hi += 2; lo -= 2; }
  const X = i => L + (n === 1 ? 0 : i / (n - 1)) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const ticks = Array.from({ length: 5 }, (_, i) => lo + (hi - lo) * i / 4);
  const moments = momentsOf(m);
  const grid = ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="mp-grid"/><text x="${L - 6}" y="${Y(v) + 3.5}" text-anchor="end" class="mp-axis">${num(v, 0)}${mode === 'gap' ? '' : '%'}</text>`).join('');
  const weeksAxis = hist.map((h, i) => (i === 0 || i === n - 1 || n <= 8 || i % Math.ceil(n / 7) === 0) ? `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="mp-axis">${h.week === 0 ? 'Via' : h.week}</text>` : '').join('');
  const zero = mode === 'gap' ? `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" class="mp-zero"/>` : '';
  const lines = series.map(x => `<polyline class="mp-line" pathLength="1" fill="none" stroke="${esc(x.color)}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" points="${hist.map((h, i) => `${X(i).toFixed(1)},${Y(x.get(h)).toFixed(1)}`).join(' ')}"/>`).join('');
  const marks = moments.filter(mm => hist.some(h => h.week === mm.week)).map(mm => { const i = hist.findIndex(h => h.week === mm.week); const first = series[0]; return `<circle cx="${X(i).toFixed(1)}" cy="${Y(first.get(hist[i])).toFixed(1)}" r="5" class="mp-mark-ring"><title>${esc(mm.text)}</title></circle>`; }).join('');
  const geo = { L, R, T, B, W, H, lo, hi, n };
  const data = hist.map(h => ({ week: h.week, v: series.map(x => Number(x.get(h).toFixed(2))) }));
  const last = n - 1;
  return `<div class="mp-chart" data-mp-chart-box data-geo="${esc(JSON.stringify(geo))}" data-series="${esc(JSON.stringify(data))}" data-labels="${esc(JSON.stringify(series.map(x => [x.label, x.color])))}" data-mode="${mode}">
    <div class="mp-chart-tools" role="group" aria-label="Tipo di grafico"><button type="button" class="mp-chip-btn${mode === 'share' ? ' active' : ''}" data-mp-chart="share" aria-pressed="${mode === 'share'}">Consenso dei due partiti</button><button type="button" class="mp-chip-btn${mode === 'gap' ? ' active' : ''}" data-mp-chart="gap" aria-pressed="${mode === 'gap'}">Distacco (tu − avversario)</button></div>
    <svg class="mp-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Andamento del consenso nelle settimane" preserveAspectRatio="xMidYMid meet">${grid}${zero}${weeksAxis}${lines}${marks}<line class="mp-cursor" data-mp-cursor x1="${X(last)}" x2="${X(last)}" y1="${T}" y2="${H - B}"/>${series.map((x, k) => `<circle class="mp-dot" data-mp-dot="${k}" r="4.6" cx="${X(last).toFixed(1)}" cy="${Y(x.get(hist[last])).toFixed(1)}" fill="${esc(x.color)}"/>`).join('')}</svg>
    <div class="mp-readout" data-mp-readout aria-live="polite">${readoutText(data[last], series.map(x => [x.label, x.color]), mode)}</div>
    <label class="mp-scrub-wrap"><span class="visually-hidden">Scegli la settimana</span><input type="range" class="mp-scrub" min="0" max="${last}" value="${last}" step="1" data-mp-scrub aria-label="Settimana da esaminare" /></label>
  </div>`;
}
function readoutText(point, labels, mode) {
  if (!point) return '';
  const head = `<b>${point.week === 0 ? 'Partenza' : `Settimana ${point.week}`}</b>`;
  if (mode === 'gap') { const v = point.v[0]; return `${head}<span>${v > 0 ? 'Sei in vantaggio di' : v < 0 ? 'Sei indietro di' : 'Parità'} ${v === 0 ? '' : `${num(Math.abs(v), 1)} punti`}</span>`; }
  return `${head}${labels.map(([label, color], k) => `<span><i style="background:${esc(color)}"></i>${esc(label)} ${num(point.v[k], 1)}%</span>`).join('')}`;
}
function scrubTo(box, index) {
  const geo = JSON.parse(box.dataset.geo); const data = JSON.parse(box.dataset.series); const labels = JSON.parse(box.dataset.labels);
  const i = Math.max(0, Math.min(data.length - 1, index)); const x = geo.L + (geo.n === 1 ? 0 : i / (geo.n - 1)) * (geo.W - geo.L - geo.R);
  const Y = v => geo.T + (geo.hi - v) / (geo.hi - geo.lo) * (geo.H - geo.T - geo.B);
  box.querySelector('[data-mp-cursor]')?.setAttribute('x1', x); box.querySelector('[data-mp-cursor]')?.setAttribute('x2', x);
  box.querySelectorAll('[data-mp-dot]').forEach((dot, k) => { dot.setAttribute('cx', x); dot.setAttribute('cy', Y(data[i].v[k])); });
  const readout = box.querySelector('[data-mp-readout]'); if (readout) readout.innerHTML = readoutText(data[i], labels, box.dataset.mode);
  const range = box.querySelector('[data-mp-scrub]'); if (range) range.value = i;
}
function onPointer(event) {
  const svg = event.target.closest?.('.mp-chart-svg'); if (!svg) return; if (event.type === 'pointermove' && event.pointerType === 'touch') return;
  const box = svg.closest('[data-mp-chart-box]'); const geo = JSON.parse(box.dataset.geo); const rect = svg.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * geo.W; scrubTo(box, Math.round((x - geo.L) / (geo.W - geo.L - geo.R) * (geo.n - 1)));
}
// the decisive moments are derived only from what both players already see: the published polls, the signed agreements and the chronicle
function momentsOf(m) {
  const g = m.game; const you = m.me; const foe = you === 'A' ? 'B' : 'A'; const hist = histOf(m); const out = [];
  let prevLead = null, prevGap = null, best = null;
  hist.forEach((h, i) => {
    const gap = gapAt(h, you, foe); const lead = gap > 0 ? you : gap < 0 ? foe : null;
    if (i > 0) {
      const swing = gap - prevGap; if (!best || Math.abs(swing) > Math.abs(best.swing)) best = { week: h.week, swing };
      if (lead && prevLead && lead !== prevLead) out.push({ week: h.week, tone: lead === you ? 'good' : 'bad', text: `${g.parties[lead].name} supera ${g.parties[prevLead].name} nel sondaggio (${pct(h.shares[lead] ?? 0)} contro ${pct(h.shares[prevLead] ?? 0)}).` });
    }
    if (lead) prevLead = lead; prevGap = gap;
  });
  if (best && Math.abs(best.swing) >= 0.4) out.push({ week: best.week, tone: best.swing > 0 ? 'good' : 'bad', text: `Maggiore variazione in una settimana: il distacco ${best.swing > 0 ? 'si allarga a tuo favore' : 'cambia a tuo sfavore'} di ${num(Math.abs(best.swing), 1)} punti.` });
  for (const l of g.log) if (['accordo', 'evento', 'elezioni', 'fine'].includes(l.kind) && !/ risponde a /.test(l.text)) out.push({ week: l.week ?? 0, tone: 'neutral', text: l.text });
  return out.sort((a, b) => a.week - b.week).filter((x, i, all) => all.findIndex(y => y.text === x.text) === i).slice(0, 12);
}
function momentsList(m) {
  const list = momentsOf(m); if (!list.length) return empty('I momenti decisivi compaiono man mano che la sfida procede.');
  return `<ol class="mp-moments">${list.map(x => `<li class="tone-${x.tone}"><button type="button" data-mp-week="${x.week}"><b>${x.week === 0 ? 'Via' : `Sett. ${x.week}`}</b><span>${esc(x.text)}</span></button></li>`).join('')}</ol>`;
}
function comparisonTable(m) {
  const g = m.game; const you = m.me; const foe = you === 'A' ? 'B' : 'A'; const hist = histOf(m); const last = hist[hist.length - 1], prev = hist[hist.length - 2];
  const sA = g.status_by_seat[you], sB = g.status_by_seat[foe]; const d = id => prev ? (last.shares[id] ?? 0) - (prev.shares[id] ?? 0) : 0;
  const delta = v => `<span class="${v > 0.05 ? 'up' : v < -0.05 ? 'down' : ''}">${v > 0.05 ? '▲' : v < -0.05 ? '▼' : '='} ${num(Math.abs(v), 1)}</span>`;
  const rows = [
    ['Consenso', pct(last?.shares[you] ?? 0), pct(last?.shares[foe] ?? 0)],
    ['Variazione ultima settimana', delta(d(you)), delta(d(foe))],
    ['Seggi', `${g.seats[you] ?? 0}`, `${g.seats[foe] ?? 0}`],
    ['Obiettivo', sA.target ? `${num(sA.value, 1)} / ${num(sA.target, 0)}` : num(sA.value, 1), sB.target ? `${num(sB.value, 1)} / ${num(sB.target, 0)}` : num(sB.value, 1)],
    ['Reputazione', num(g.parties[you].stats?.reputation ?? 0, 1), num(g.parties[foe].stats?.reputation ?? 0, 1)],
    ['Iscritti (stima)', num(g.parties[you].org?.members ?? 0, 0), num(g.parties[foe].org?.members ?? 0, 0)]
  ];
  return `<div class="mp-compare" role="table" aria-label="Confronto tra i due partiti"><div class="mp-compare-head" role="row"><span></span><b style="--c:${esc(g.parties[you].color)}">${esc(g.parties[you].abbr)} (tu)</b><b style="--c:${esc(g.parties[foe].color)}">${esc(g.parties[foe].abbr)}</b></div>${rows.map(([k, a, b]) => `<div role="row"><span role="rowheader">${esc(k)}</span><span role="cell">${a}</span><span role="cell">${b}</span></div>`).join('')}</div>`;
}


// the objective of the match, always in front of the player: what it is, where I stand, how far, until when, and which actions move it
function objectiveBlock(m) {
  const g = m.game; const you = m.me; const foe = you === 'A' ? 'B' : 'A'; const me = g.status_by_seat[you], rival = g.status_by_seat[foe];
  const weeksLeft = Math.max(0, g.weeks - g.week + 1);
  const elect = g.electionWeek && g.week <= g.electionWeek ? `Elezioni alla settimana ${g.electionWeek}` : null;
  const distance = me.reached ? 'Obiettivo raggiunto.' : me.target ? `Ti mancano ${num(Math.max(0, me.target - me.value), 1)} su ${num(me.target, 0)}.` : 'Il valore si confronta con quello dell’avversario.';
  const ratio = me.target ? Math.min(100, me.value / me.target * 100) : Math.min(100, Math.max(0, me.value));
  const gov = g.govt ? govtPath(m) : '';
  const tie = (g.tiebreaks ?? []).map(x => `<li>${esc(x)}</li>`).join('');
  return `<section class="sx-card mp-card mp-objective" aria-label="Obiettivo della sfida"><span class="section-kicker">OBIETTIVO DELLA SFIDA</span><h3>${esc(g.objective.label)}</h3><p class="mp-note">${esc(g.objective.detail)}</p>
  <div class="mp-prog"><strong>${esc(g.parties[you].name)} (tu)</strong>${bar(me.target ? Math.min(me.value, me.target) : me.value, me.target ?? 100, g.parties[you].color)}<small>${esc(me.detail)}</small></div>
  <ul class="mp-rules"><li><b>Stato</b> <span>${esc(distance)}</span></li><li><b>Avversario</b> <span>${rival.reached ? 'ha raggiunto l’obiettivo' : rival.target ? `${num(rival.value, 1)} su ${num(rival.target, 0)}` : esc(rival.detail ?? '')}</span></li><li><b>Scadenza</b> <span>${m.status === 'finished' ? 'sfida conclusa' : `${weeksLeft} settimane alla fine`}</span>${elect ? ` <span>${esc(elect)}</span>` : ''}</li><li><b>Cosa lo muove</b> <span>${esc(HINTS[g.objective.id ?? m.config.objective] ?? '')}</span></li><li><b>Se nessuno lo raggiunge</b> <span>vince chi alla scadenza ha il risultato migliore. Spareggi, nell’ordine:</span><ol class="mp-tie-order">${tie}</ol></li></ul>${gov}</section>`;
}
function govtPath(m) {
  const g = m.game; const gv = g.govt; const you = m.me;
  const steps = [['consultazioni', 'Consultazioni'], ['incarico', 'Incarico'], ['programma', 'Programma'], ['nomina', 'Nomina dei ministri'], ['fiducia', 'Voto di fiducia']];
  const at = gv.phase === 'consultazioni' ? 0 : gv.phase === 'incarico' ? (gv.nominated ? 4 : gv.program ? 3 : 2) : gv.phase === 'formato' ? 5 : -1;
  const holder = gv.holder ? (gv.holder === you ? 'Tu' : g.parties[gv.holder].name) : null;
  const done = gv.phase === 'formato' ? 5 : Math.max(0, at);
  const list = `<ol class="mp-steps" aria-label="Percorso verso il Governo">${steps.map((x, i) => `<li class="${i < done ? 'done' : i === at ? 'current' : ''}"><b>${i + 1}</b><span>${x[1]}</span></li>`).join('')}</ol>`;
  const text = gv.phase === 'fallito' ? '<p class="mp-note">Nessun Governo ha ottenuto la fiducia: l’obiettivo non è raggiungibile.</p>' : gv.phase === 'formato' ? `<p class="mp-note">Governo in carica.</p>${gv.formed ? `<p class="mp-note">${gv.formed === you ? 'Il Governo è il tuo.' : `Governo di ${esc(g.parties[gv.formed]?.name ?? '')}`}</p>` : ''}` : gv.phase === 'consultazioni' ? '<p class="mp-note">Prima si vota e si fanno le consultazioni: i seggi da soli non bastano.</p>' : `<p class="mp-note">Incarico a ${esc(holder ?? '—')}</p><ul class="mp-lines"><li>${gv.program ? 'programma presentato' : 'programma da presentare'}</li><li>${gv.nominated ? 'ministri nominati' : 'ministri da nominare'}</li><li>Per la fiducia servono ${gv.need} seggi su ${g.scenario.seats}.</li></ul>`;
  return `<h4>Percorso verso il Governo</h4>${list}${text}`;
}
const govtPlanBlock = (m, plan) => {
  const g = m.game; const gv = g.govt; if (!gv || gv.phase !== 'incarico' || gv.holder !== m.me) return '';
  const lim = gv.limits; const prog = plan.govt?.program, nom = plan.govt?.nominate;
  return `<p>Hai l’incarico. Ogni passo costa ${lim.program.ap} punto azione e ${lim.program.capital} di capitale; il voto di fiducia arriva alla chiusura della settimana, se hai i numeri.</p><div class="mp-choices"><button type="button" class="mp-choice${gv.program ? ' done' : prog ? ' active' : ''}" data-mp-govt="program"${gv.program ? ' disabled' : ''} aria-pressed="${Boolean(prog)}"><strong>${gv.program ? 'Programma presentato' : 'Presenta il programma'}</strong></button><button type="button" class="mp-choice${gv.nominated ? ' done' : nom ? ' active' : ''}" data-mp-govt="nominate"${gv.nominated || !(gv.program || prog) ? ' disabled' : ''} aria-pressed="${Boolean(nom)}"><strong>${gv.nominated ? 'Ministri nominati' : 'Nomina i ministri'}</strong><small>${gv.program || prog ? '' : 'prima il programma'}</small></button></div>`;
};
// quick messages and reactions instead of a free chat: a short list, rate limited by the server, visible only to the two players
function quickBlock(m) {
  if (m.mode !== 'human' || !['ready', 'running'].includes(m.status)) return '';
  const cat = S.rules.social ?? {}; const msgs = Object.entries(cat.quick ?? {}); const reacts = Object.entries(cat.reactions ?? {});
  const log = S.quick.slice(-4).map(x => `<li class="${x.mine ? 'mine' : ''}"><b>${x.mine ? 'Tu' : esc(x.from)}</b> ${esc(x.text)}</li>`).join('');
  return `<section class="sx-card mp-card mp-quick"><span class="section-kicker">MESSAGGI RAPIDI</span>${log ? `<ul class="mp-lines">${log}</ul>` : '<p class="mp-note">Nessun messaggio ancora. Non c’è una chat libera: solo frasi predefinite e reazioni.</p>'}<div class="mp-chips" role="group" aria-label="Messaggi rapidi">${msgs.map(([id, text]) => `<button type="button" class="mp-chip-btn" data-mp-say="${esc(id)}">${esc(text)}</button>`).join('')}</div><div class="mp-chips" role="group" aria-label="Reazioni">${reacts.map(([id, text]) => `<button type="button" class="mp-chip-btn" data-mp-say="${esc(id)}" aria-label="${esc(text)}">${esc(text)}</button>`).join('')}</div><div class="mp-actions"><button class="ghost-button" data-mp-report="${esc(m.players.find(p => p.seat !== m.me)?.name ?? '')}">Segnala o blocca il giocatore</button></div></section>`;
}
const planState = m => {
  if (m.turn.confirmed) return m.turn.opponentConfirmed ? ['Entrambi confermati: la settimana si risolve', 'good'] : ['Confermato · in attesa dell’avversario', 'good'];
  if (/^Salvataggio/.test(S.saved ?? '')) return ['Bozza in salvataggio…', 'warn'];
  return S.plan && (S.plan.activities.length || S.plan.respond || S.plan.focus || S.plan.court.length || S.plan.reform || S.plan.govt) ? ['Bozza salvata · non ancora confermata', 'warn'] : ['Nessuna decisione ancora', 'neutral'];
};

// ---------- the match of two personal tracks (Multiplayer 2.0) ----------
function raceMatchView(m) {
  const g = m.game; const finished = m.status === 'finished' || m.status === 'abandoned'; const r = m.race; const rules = S.rules;
  const me = m.players.find(p => p.seat === 'A'), rival = m.players.find(p => p.seat === 'B');
  const tabs = [['turno', 'Turno'], ['classifica', 'Il tuo percorso'], ['trattative', `Trattative${g?.negotiations?.some(n => n.status === 'proposta' && n.to === 'A') ? ' •' : ''}`], ['partito', 'Il tuo partito'], ['cronaca', 'Cronaca']];
  const live = m.config.format === 'live';
  const over = r?.mine && r.mine.status !== 'running';
  const hero = sectionHero({ kicker: `${v2.modeLine(m.config, rules).toUpperCase()}`, title: `${me?.party ?? 'Tu'} vs ${rival?.party ?? 'avversario'}`, lead: `${m.config.game === 'corsa' || !g ? 'Governo e fiducia' : g.objective.label}. ${finished ? 'Partita conclusa.' : live ? `Sessione live: ${m.config.weeks} settimane.` : `${m.config.weeks} settimane da giocare con i tuoi tempi.`}`, icon: 'flag', kpis: g ? [
    { label: 'Settimana', value: `${Math.min(g.week, g.weeks)}/${g.weeks}`, note: finished ? 'conclusa' : over ? 'percorso concluso' : `${g.weeks - g.week + 1} da giocare`, bar: Math.min(100, g.week / g.weeks * 100) },
    { label: live ? 'Tempo del turno' : 'Scadenza', value: `<span data-mp-countdown="${esc(m.deadline ?? '')}">${esc(countdown(m.deadline))}</span>`, note: live ? (m.turn.confirmed ? 'turno bloccato' : 'tempo del turno') : 'tempo reale' },
    { label: g.parties.A.abbr, value: pct(g.poll.latest.A), note: `${g.seats.A ?? 0} seggi (proiezione)`, tone: 'good' },
    { label: 'Obiettivo', value: `${num(r?.mine?.pct ?? 0, 0)}%`, note: r?.mine?.reached ? 'raggiunto' : 'verso l’obiettivo' }
  ] : [] });
  const body = finished && m.result?.kind === 'tracks' ? v2.raceResult(m, rules) : `${v2.racePanel(m, rules, countdown)}${over || !g ? '' : objectiveBlock(m)}${over ? `<section class="sx-card mp-card"><span class="section-kicker">PERCORSO CONCLUSO</span><h3>${r.mine.reached ? 'Hai raggiunto l’obiettivo' : 'Il tuo percorso è finito'}</h3><p>${r.mine.reached ? 'Aspettiamo la verifica del server: la partita si chiude da sola.' : 'Hai giocato tutte le settimane: il risultato si decide alla scadenza, confrontando i due percorsi alla stessa settimana.'}</p></section>` : ''}`;
  const planner = finished || over || !m.options ? '' : `<nav class="sx-tabs mp-tabs" role="tablist" aria-label="Sezioni della partita">${tabs.map(([id, label]) => `<button type="button" role="tab" class="sx-tab${S.tab === id ? ' active' : ''}" data-mp-tab="${id}" aria-selected="${S.tab === id}">${esc(label)}</button>`).join('')}</nav>${S.tab === 'turno' ? turnView(m) + quickBlock(m) : S.tab === 'classifica' ? raceStanding(m) : S.tab === 'trattative' ? dealsView(m) : S.tab === 'partito' ? partyView(m) : chronicleView(m)}`;
  const after = finished ? quickBlock(m) : over ? `${S.tab === 'cronaca' ? '' : ''}${quickBlock(m)}` : '';
  return `<div class="mp-wrap">${finished ? '' : matchTopbar(m, g?.parties?.[m.me])}</div><div class="mp-top"><button class="ghost-button" data-mp-view="home">‹ Multiplayer</button></div>${hero}${body}${planner}${after}${finished ? '' : `<div class="mp-actions"><button class="ghost-button danger" data-mp-abandon="${esc(m.id)}">Lascia la partita</button></div>`}`;
}
// the personal track: the consensus of the participant only (the rival is a simulated field in this view and is not compared)
function raceStanding(m) {
  const g = m.game; const hist = histOf(m);
  const mine = hist.map(h => h.shares.A ?? 0);
  const note = m.config.game === 'partito' ? 'Nel tuo percorso il partito avversario è simulato con la sua identità pubblica: il confronto vero con l’altro giocatore avviene nel pannello delle due carriere.' : 'Questo è solo il tuo percorso: l’altra carriera ha eventi propri.';
  return `<section class="sx-card mp-card"><span class="section-kicker">IL TUO PERCORSO</span><h3>${esc(g.parties.A.name)}</h3>${mine.length > 1 ? consensusChart(m) : empty('Il grafico compare dopo la prima settimana giocata.')}<p class="mp-note">${esc(note)}</p>${standingBody(m)}</section>`;
}
function matchView(m) {
  if (m.race || m.result?.kind === 'tracks') return raceMatchView(m);
  const g = m.game; const you = m.me; const foe = you === 'A' ? 'B' : 'A';
  const mine = g.parties[you], theirs = g.parties[foe];
  const poll = g.poll.latest; const me = g.status_by_seat[you], rival = g.status_by_seat[foe];
  const weeksLeft = g.weeks - g.week + 1;
  const next = g.electionWeek ? (g.week <= g.electionWeek ? `Elezioni alla settimana ${g.electionWeek}` : 'Elezioni svolte') : (g.nextEvent ? `Settimana ${g.nextEvent.week}: ${g.nextEvent.label}` : 'Nessun evento in vista');
  const tabs = [['turno', 'Turno'], ['classifica', 'Classifica'], ['trattative', `Trattative${m.game.negotiations.some(n => n.status === 'proposta' && n.to === you) ? ' •' : ''}`], ['partito', 'Il tuo partito'], ['cronaca', 'Cronaca']];
  const finished = m.status === 'finished';
  return `<div class="mp-wrap">${m.status === 'finished' || m.status === 'abandoned' ? '' : matchTopbar(m, mine)}</div><div class="mp-top"><button class="ghost-button" data-mp-view="home">‹ Multiplayer</button></div>
  ${sectionHero({ kicker: `MULTIPLAYER · ${g.scenario.label.toUpperCase()}`, title: `${mine.name} vs ${theirs.name}`, lead: `${g.objective.label}. ${g.mode.label}: ${g.config.weeks} settimane.`, icon: 'flag', kpis: [
    { label: 'Settimana', value: `${Math.min(g.week, g.weeks)}/${g.weeks}`, note: finished ? 'conclusa' : `${weeksLeft} da giocare`, bar: Math.min(100, g.week / g.weeks * 100) },
    { label: 'Tempo del turno', value: `<span data-mp-countdown="${esc(m.deadline ?? '')}">${esc(countdown(m.deadline))}</span>`, note: m.turn.confirmed ? 'turno bloccato' : 'scadenza' },
    { label: mine.abbr, value: pct(poll[you]), note: `${g.seats[you] ?? 0} seggi (proiezione)`, tone: poll[you] >= poll[foe] ? 'good' : 'warn' },
    { label: theirs.abbr, value: pct(poll[foe]), note: `${g.seats[foe] ?? 0} seggi (proiezione)`, tone: poll[foe] > poll[you] ? 'bad' : '' }
  ] })}
  ${leadBar(m)}
  ${finished ? resultView(m) : `${objectiveBlock(m)}<div class="mp-next"><span>${badge(...planState(m))}</span><span>${esc(next)}</span><span>${m.turn.opponentConfirmed ? `${esc(theirs.name)} ha confermato` : `${esc(theirs.name)} sta ancora decidendo`}</span><span class="mp-deadline">Scadenza del turno: <b data-mp-countdown="${esc(m.deadline ?? '')}">${esc(countdown(m.deadline))}</b></span></div>`}
  <nav class="sx-tabs mp-tabs" role="tablist" aria-label="Sezioni della partita">${tabs.map(([id, label]) => `<button type="button" role="tab" class="sx-tab${S.tab === id ? ' active' : ''}" data-mp-tab="${id}" aria-selected="${S.tab === id}">${esc(label)}</button>`).join('')}</nav>
  ${S.tab === 'turno' ? turnView(m) + quickBlock(m) : S.tab === 'classifica' ? standingView(m, me, rival) : S.tab === 'trattative' ? dealsView(m) : S.tab === 'partito' ? partyView(m) : chronicleView(m)}`;
}

function resultView(m) {
  const g = m.game; const w = g.winner; const won = w.seat === m.me; const you = m.me; const foe = you === 'A' ? 'B' : 'A'; const hist = histOf(m); const last = hist[hist.length - 1];
  const reasons = { obiettivo: 'Ha raggiunto l’obiettivo per primo.', scadenza: 'Nessuno ha raggiunto l’obiettivo: alla scadenza ha il risultato migliore.', forfait: 'L’avversario ha perso per forfait (turni non giocati).', abbandono: 'L’avversario ha lasciato la partita.' };
  const kind = END_TEXT[w.reason] ?? ['Sfida conclusa', 'neutral'];
  const side = seat => { const p = g.parties[seat]; const st = g.status_by_seat[seat]; const final = g.election ? g.election.national[seat] : last?.shares[seat]; return `<div class="mp-final-side${w.seat === seat ? ' winner' : ''}" style="--c:${esc(p.color)}">${partyMark(p, 52)}<div><strong>${esc(p.name)}${seat === you ? ' (tu)' : ''}</strong><small>${esc(p.leader?.firstName ?? '')} ${esc(p.leader?.lastName ?? '')}</small></div>${w.seat === seat ? badge('Vincitore', 'good') : ''}<dl><div><dt>${g.election ? 'Voti' : 'Consenso'}</dt><dd>${pct(final ?? 0)}</dd></div><div><dt>Seggi</dt><dd>${(g.election ? g.election.seats[seat] : g.seats[seat]) ?? 0}</dd></div><div><dt>Obiettivo</dt><dd>${st.reached ? 'raggiunto' : st.target ? `${num(st.value, 1)} / ${num(st.target, 0)}` : num(st.value, 1)}</dd></div></dl></div>`; };
  const deals = g.negotiations; const signed = deals.filter(n => ['accettata', 'conclusa', 'revocata'].includes(n.status));
  const stats = [['Settimane giocate', `${Math.min(g.week, g.weeks)}/${g.weeks}`], ['Trattative aperte', String(deals.length)], ['Accordi firmati', String(signed.length)], ['Accordi revocati', String(deals.filter(n => n.status === 'revocata').length)], ['Eventi in cronaca', String(g.log.length)]];
  const at = m.finished ? new Date(m.finished).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  const newCfg = m.mode === 'ai' ? 'Rivincita contro l’AI' : 'Rivincita: invita di nuovo';
  return `<section class="sx-card mp-result mp-final tone-${won ? 'good' : 'bad'}"><span class="section-kicker">${won ? 'VITTORIA' : 'SCONFITTA'} · SFIDA CONCLUSA</span><h3>${esc(g.parties[w.seat].name)} vince la sfida</h3><p>${badge(kind[0], kind[1])}</p><p>${esc(reasons[w.reason] ?? '')}</p>${w.objective ? `<p>${esc(w.objective)}</p>` : ''}${w.tiebreak ? `<p>Criterio decisivo: ${esc(w.tiebreak.toLowerCase())}.</p>` : ''}${w.reason === 'scadenza' && !w.tiebreak ? '<p class="mp-note">La sfida non prevede il pareggio: a parità decide l’ordine degli spareggi.</p>' : ''}
    <div class="mp-final-sides">${side(you)}<span class="mp-vs-badge" aria-hidden="true">VS</span>${side(foe)}</div>
    <p class="mp-note"><b>Obiettivo della sfida:</b> ${esc(g.objective.label)}. ${esc(g.objective.detail)}</p>
    <h4>Come si è arrivati qui</h4>${consensusChart(m)}
    <h4>Momenti decisivi</h4>${momentsList(m)}
    <h4>Confronto finale</h4>${comparisonTable(m)}
    <h4>Accordi</h4>${signed.length ? `<ul class="mp-lines">${signed.map(n => `<li><b>${esc(DEAL_STATUS[n.status])}</b> ${esc(S.rules.dealTypes.find(d => d.id === n.type)?.label ?? n.type)}: ${esc(g.parties[n.from].name)} → ${esc(g.parties[n.to].name)}${n.terms.weeks ? `, ${n.terms.weeks} settimane` : ''}</li>`).join('')}</ul>` : '<p class="mp-note">Nessun accordo è stato firmato in questa sfida.</p>'}
    <h4>Statistiche</h4><dl class="mp-final-stats">${stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <p class="mp-note">${at ? `Risultato registrato il ${esc(at)}: non è più modificabile. ` : 'Risultato registrato: non è più modificabile. '}Seme della partita (ora pubblico): ${esc(m.seed ?? '')}. Con il seme e i piani registrati la partita si può ricostruire.</p>
    <div class="mp-actions"><button class="primary-button" data-mp-rematch>${esc(newCfg)}</button><button class="secondary-button" data-mp-new="${m.mode === 'ai' ? 'ai' : 'human'}">Nuova sfida</button><button class="ghost-button" data-mp-view="home">Torna all’hub</button></div></section>`;
}

function turnView(m) {
  const g = m.game; const o = m.options;
  if (m.status === 'finished') return `<section class="sx-card mp-card"><h3>Partita conclusa</h3>${standingBody(m)}</section>`;
  if (!o) return `<section class="sx-card mp-card"><h3>Nessuna decisione da prendere</h3><p class="mp-note">Il tuo percorso non ha altre settimane da giocare.</p></section>`;
  if (m.turn.confirmed) return `<section class="sx-card mp-card"><span class="section-kicker">TURNO BLOCCATO</span><h3>Hai confermato la settimana ${m.week}</h3><p>Le tue mosse sono sigillate: l’avversario non le vede. La settimana si chiude quando anche ${esc(g.parties[m.me === 'A' ? 'B' : 'A'].name)} conferma${m.race ? ' o finisce l’orologio del turno' : m.config.timeout === 'forfeit' ? '' : ' o scade il tempo'}.</p><div class="mp-wait"><span class="mp-spinner" aria-hidden="true"></span><div><strong>In attesa dell’avversario</strong><small>Tempo rimasto: <span data-mp-countdown="${esc(m.deadline ?? '')}">${esc(countdown(m.deadline))}</span></small></div></div>${extensionBlock(m)}${g.myReport ? `<h4>Il tuo rapporto della settimana ${g.myReport.week}</h4><ul class="mp-lines">${g.myReport.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}</section>`;
  const plan = S.plan; const cost = planCost(m, plan); const res = g.me.res;
  const over = cost.ap > 6 || cost.funds > res.funds || cost.treasury > res.treasury || cost.capital > res.capital;
  const sections = [];
  if (o.event) sections.push(fold('t-event', `Evento della settimana: ${o.event.label}`, `<p>${esc(o.event.detail)}</p><p class="mp-note">Colpisce: ${esc(o.event.territories.map(id => g.territories.find(t => t.id === id)?.label).join(', '))}. È lo stesso per entrambi i partiti.</p><div class="mp-choices"><button type="button" class="mp-choice${!plan.respond ? ' active' : ''}" data-mp-respond=""><strong>Non rispondere</strong><small>Nessun costo.</small></button>${o.event.responses.map(r => `<button type="button" class="mp-choice${plan.respond?.responseId === r.id ? ' active' : ''}" data-mp-respond="${esc(r.id)}"><strong>${esc(r.label)}</strong><small>${effectText({ stats: r.stats })}</small><span class="mp-costs">${costChips(r.cost)}</span></button>`).join('')}</div>`, { open: true, meta: plan.respond ? 'risposta scelta' : 'da decidere' }));
  const byCat = {}; for (const a of o.activities) (byCat[a.category] ??= []).push(a);
  const uses = id => plan.activities.filter(x => x.id === id).length;
  const actRow = a => { const u = uses(a.id); const full = a.weekly && u >= a.weekly; return `<li class="mp-act${u ? ' picked' : ''}"><div><strong>${esc(a.label)}</strong><small>${esc(effectText(a.effects))}</small>${a.risk ? `<small class="mp-risk">Rischio ${Math.round(a.risk.chance * 100)}%: ${esc(a.risk.label)}</small>` : ''}<span class="mp-costs">${costChips(a.cost)}${a.weekly ? `<span class="mp-chip dim">max ${a.weekly}/sett.</span>` : ''}</span></div><div class="mp-act-btns">${u ? `<button class="ghost-button" data-mp-del="${esc(a.id)}" aria-label="Togli ${esc(a.label)}">−</button><b>${u}</b>` : ''}<button class="secondary-button" data-mp-add="${esc(a.id)}"${full ? ' disabled' : ''} aria-label="Aggiungi ${esc(a.label)}">+</button></div></li>`; };
  sections.push(fold('t-act', 'Attività della settimana', `<p class="mp-note">Hai 6 punti azione. Costi e limiti sono quelli della carriera.</p>${Object.entries(byCat).map(([cat, list]) => fold(`c-${cat}`, CATEGORY[cat] ?? cat, `<ul class="mp-acts">${list.map(actRow).join('')}</ul>`, { meta: `${list.length} attività${list.some(a => uses(a.id)) ? ` · ${list.reduce((s, a) => s + uses(a.id), 0)} scelte` : ''}` })).join('')}`, { open: true, meta: `${plan.activities.length} scelte` }));
  sections.push(fold('t-camp', 'Campagna e territori', `<label class="mp-field"><span>Dove concentri la campagna</span><select data-mp-focus="territory"><option value="">Nessuna zona in particolare</option>${g.territories.map(t => `<option value="${t.id}"${plan.focus?.territory === t.id ? ' selected' : ''}>${esc(t.label)} — tuo ${pct(g.poll.territorial?.[t.id]?.[m.me] ?? 0)}, avversario ${pct(g.poll.territorial?.[t.id]?.[m.me === 'A' ? 'B' : 'A'] ?? 0)}</option>`).join('')}</select></label><label class="mp-field"><span>Tema</span><select data-mp-focus="theme"><option value="">Nessuno</option>${Object.entries(S.rules.themes).map(([id, label]) => `<option value="${id}"${plan.focus?.theme === id ? ' selected' : ''}>${esc(label)}${g.me.priorities.includes(id) ? ' (tua priorità)' : ''}</option>`).join('')}</select></label><label class="mp-field"><span>Campagna di contrasto contro ${esc(g.parties[m.me === 'A' ? 'B' : 'A'].name)}</span><select data-mp-contrast><option value="">Nessuna</option>${g.territories.map(t => `<option value="${t.id}"${plan.contrast?.territory === t.id ? ' selected' : ''}>${esc(t.label)}</option>`).join('')}</select><small class="mp-note">1 punto azione e ${euro(o.contrastCost)} dalla tesoreria. Se l’avversario ha più reputazione può ritorcersi contro di te. Si saprà a fine settimana.</small></label>`, { meta: plan.focus?.territory ? 'mirata' : 'generale' }));
  sections.push(fold('t-court', 'Partiti presenti: avvicinamenti', `<p class="mp-note">Maggioranze e riforme dipendono anche dai partiti già in Parlamento. Ogni contatto costa 1 punto azione e 1 di capitale e si somma ai contatti precedenti: vince chi è più vicino.</p><ul class="mp-list">${o.courting.map(c => `<li><span><strong>${esc(c.name)}</strong><small>vicinanza tua ${num(c.closeness, 1)} · ${c.lean < -0.3 ? 'sinistra' : c.lean > 0.3 ? 'destra' : 'centro'}</small></span><button type="button" class="${plan.court.includes(c.id) ? 'primary-button' : 'secondary-button'}" data-mp-court="${esc(c.id)}" aria-pressed="${plan.court.includes(c.id)}">${plan.court.includes(c.id) ? 'Contatto scelto' : 'Avvicina'}</button></li>`).join('')}</ul>`, { meta: plan.court.length ? `${plan.court.length} scelti` : '' }));
  sections.push(fold('t-list', 'Candidati e liste', `<p class="mp-note">Un candidato forte rende di più nel suo territorio. Cambiarlo costa dalla tesoreria.</p>${g.territories.map(t => `<label class="mp-field"><span>${esc(t.label)}</span><select data-mp-slate="${t.id}">${o.slate[t.id].map(c => { const cur = (plan.slate[t.id] ?? g.me.slate[t.id].id) === c.id; return `<option value="${c.id}"${cur ? ' selected' : ''}>${esc(c.name)} — forza ${c.strength}, ${esc(c.type)}${c.cost && g.me.slate[t.id].id !== c.id ? ` — ${euro(c.cost)}` : ''}</option>`; }).join('')}</select></label>`).join('')}`, {}));
  sections.push(fold('t-staff', 'Dirigenti e collaboratori', `<p class="mp-note">Una nomina costa ${euro(o.staffCost.treasury)} dalla tesoreria e ${o.staffCost.capital} di capitale; l’effetto dipende dalla competenza della persona.</p>${S.rules.staff.map(s => `<label class="mp-field"><span>${esc(s.label)} — ${esc(s.detail)}</span><select data-mp-appoint="${s.id}"><option value="">${g.me.staff[s.id] ? `Resta ${esc(g.me.staff[s.id].name)} (${Math.round(g.me.staff[s.id].quality * 100)}%)` : 'Vacante'}</option>${o.staff[s.id].filter(c => c.id !== g.me.staff[s.id]?.id).map(c => `<option value="${c.id}"${plan.appoint?.candidateId === c.id ? ' selected' : ''}>${esc(c.name)} — competenza ${Math.round(c.quality * 100)}%</option>`).join('')}</select></label>`).join('')}`, { meta: Object.keys(g.me.staff).length + ' incarichi' }));
  sections.push(fold('t-fee', 'Quota di iscrizione', `<label class="mp-field"><span>Quota annua: <b data-mp-feeval>${plan.fee ?? g.me.org.fee} €</b></span><input type="range" min="10" max="100" step="5" value="${plan.fee ?? g.me.org.fee}" data-mp-fee /></label><p class="mp-note">Una quota più alta porta più entrate ma allontana iscritti; una più bassa ne attira.</p>`, {}));
  if (g.govt && g.govt.phase === 'incarico' && g.govt.holder === m.me) sections.push(fold('t-gov', 'Governo: programma e ministri', govtPlanBlock(m, plan), { open: true, meta: plan.govt?.program || plan.govt?.nominate ? 'in programma' : 'da fare' }));
  if (o.reformOpen) sections.push(fold('t-ref', 'Riforma', `<p>Presenta «${esc(g.objective.reform?.label ?? '')}» in assemblea (2 punti azione, 3 di capitale). Passa se i voti favorevoli superano la metà dei seggi.</p><button type="button" class="${plan.reform ? 'primary-button' : 'secondary-button'}" data-mp-reform aria-pressed="${plan.reform}">${plan.reform ? 'Riforma in programma' : 'Presenta la riforma'}</button>`, { open: true }));
  return `<section class="sx-card mp-card mp-planner">${sections.join('')}</section>
  <div class="mp-dock" data-mp-dock><div class="mp-dock-sum"><span class="${cost.ap > 6 ? 'bad' : ''}"><b data-mp-c="ap">${cost.ap}</b>/6 PA</span><span class="${cost.funds > res.funds ? 'bad' : ''}"><b>${euro(cost.funds)}</b> / ${euro(res.funds)}</span><span class="${cost.treasury > res.treasury ? 'bad' : ''}"><b>${euro(cost.treasury)}</b> tes. / ${euro(res.treasury)}</span><span class="${cost.capital > res.capital ? 'bad' : ''}"><b>${cost.capital}</b>/${num(res.capital, 1)} cap.</span></div><small class="mp-note" data-mp-dock-note>${esc(S.planErrors[0] ?? S.saved)}</small></div>`;
}
function updateDock() { for (const host of hosts) { const sync = host.querySelector('[data-mp-sync]'); if (sync && S.match) sync.outerHTML = syncChips(S.match); const note = host.querySelector('[data-mp-dock-note]'); if (note) note.textContent = S.planErrors[0] ?? S.saved; } }
function extensionBlock(m) {
  if (m.race && m.config.format === 'live') return '';
  const e = m.extension; const used = m.race ? m.race.extensionUsed : m.game.me.extensionUsed;
  if (e?.status === 'pending') return e.seat === m.me ? '<p class="mp-note">Hai chiesto una proroga: attendi la risposta.</p>' : `<div class="mp-offer"><strong>L’avversario chiede una proroga di 24 ore</strong><div class="mp-actions"><button class="primary-button" data-mp-ext="accept">Concedi</button><button class="secondary-button" data-mp-ext="decline">Rifiuta</button></div></div>`;
  return used ? '' : `<div class="mp-actions"><button class="ghost-button" data-mp-ext="request">Chiedi una proroga di 24 ore</button></div>`;
}

function standingBody(m) {
  const g = m.game; const poll = g.poll.latest; const seats = g.seats;
  const rows = [{ id: 'A', name: g.parties.A.name, color: g.parties.A.color, you: m.me === 'A' }, { id: 'B', name: g.parties.B.name, color: g.parties.B.color, you: m.me === 'B' }, ...g.ai.map(a => ({ id: a.id, name: a.name, color: a.color }))].sort((a, b) => (poll[b.id] ?? 0) - (poll[a.id] ?? 0));
  const max = Math.max(...rows.map(r => poll[r.id] ?? 0), 1);
  const hist = g.poll.history.filter(h => h.week >= 0);
  const spark = id => { const pts = hist.map(h => h.shares[id] ?? 0); if (pts.length < 2) return ''; const lo = Math.min(...pts), hi = Math.max(...pts, lo + 0.5); return `<svg class="mp-spark" viewBox="0 0 60 18" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.6" points="${pts.map((v, i) => `${i / (pts.length - 1) * 58 + 1},${16 - (v - lo) / (hi - lo) * 14}`).join(' ')}"/></svg>`; };
  const src = g.election ? 'Risultato delle elezioni' : 'Sondaggio pubblicato (con margine d’errore di circa ±1,5 punti) e proiezione in seggi';
  return `<p class="mp-note">${esc(src)}.</p><p class="mp-note">I partiti già presenti partono dalla supermedia dei sondaggi: è la fotografia di un giorno, non il sondaggio di oggi. Da lì la partita è una simulazione.</p>${g.baseline?.dateLabel ? `<p class="mp-note">Data della fotografia: ${esc(g.baseline.dateLabel)}</p><p class="mp-note">Fonte: ${esc(g.baseline.label)}</p>` : ''}<ul class="mp-table">${rows.map(r => `<li class="${r.you ? 'you' : ''}"><span class="mp-name"><i style="background:${esc(r.color)}"></i>${esc(r.name)}${r.you ? ' (tu)' : ''}</span>${bar(poll[r.id] ?? 0, max, r.color)}<b>${pct(poll[r.id] ?? 0)}</b><span class="mp-seats">${seats[r.id] ?? 0} seggi</span><span class="mp-spark-wrap">${spark(r.id)}</span></li>`).join('')}</ul>`;
}
function standingView(m, me, rival) {
  const g = m.game; const foe = m.me === 'A' ? 'B' : 'A';
  const prog = (s, party) => `<div class="mp-prog"><strong>${esc(party.name)}</strong>${bar(s.target ? Math.min(s.value, s.target) : s.value, s.target ?? 100, party.color)}<small>${esc(s.detail)}</small>${s.reached ? badge('Obiettivo raggiunto', 'good') : ''}</div>`;
  const territory = g.territories.map(t => { const row = g.poll.territorial?.[t.id] ?? {}; const a = row[m.me] ?? 0, b = row[foe] ?? 0; return `<li><span>${esc(t.label)}</span><span class="mp-heat" style="--a:${Math.min(1, a / 20)};--b:${Math.min(1, b / 20)}"><i class="a" style="background:${esc(g.parties[m.me].color)}">${pct(a)}</i><i class="b" style="background:${esc(g.parties[foe].color)}">${pct(b)}</i></span><small>${g.territories.find(x => x.id === t.id).seats} seggi</small></li>`; }).join('');
  return `<section class="sx-card mp-card"><span class="section-kicker">STATO DELLA COMPETIZIONE</span><h3>${esc(g.objective.label)}</h3>${prog(me, g.parties[m.me])}${prog(rival, g.parties[foe])}<p class="mp-note">${esc(g.objective.detail)}</p></section>
  <section class="sx-card mp-card"><span class="section-kicker">ANDAMENTO</span><h3>Consenso nelle settimane</h3>${consensusChart(m)}<p class="mp-note">Passa il cursore o muovi il selettore per leggere ogni settimana. I cerchi dorati segnano i momenti decisivi.</p></section>
  <section class="sx-card mp-card"><span class="section-kicker">CONFRONTO</span><h3>I due partiti a confronto</h3>${comparisonTable(m)}</section>
  ${fold('k-mom', 'Momenti decisivi', momentsList(m), { open: false, meta: `${momentsOf(m).length}` })}
  <section class="sx-card mp-card"><span class="section-kicker">CONSENSO E SEGGI</span><h3>Sondaggio nazionale</h3>${standingBody(m)}</section>
  ${fold('k-ter', `Sondaggi per ${g.scenario.unit}`, `<ul class="mp-terr">${territory}</ul><p class="mp-note">Colonna a sinistra: il tuo partito; a destra: l’avversario. Il peso di ogni territorio è nei seggi.</p>`, { open: false })}
  ${g.election ? fold('k-el', 'Risultato delle elezioni', `<p>Elezioni alla settimana ${g.election.week}.</p><ul class="mp-table">${Object.entries(g.election.seats).sort((a, b) => b[1] - a[1]).map(([id, seats]) => `<li><span class="mp-name">${esc(id === 'A' || id === 'B' ? g.parties[id].name : g.ai.find(a => a.id === id)?.name ?? id)}</span><b>${seats} seggi</b><span>${pct(g.election.national[id] ?? 0)}</span></li>`).join('')}</ul>`, { open: true }) : ''}`;
}

function dealSides(m, n) {
  const g = m.game; const t = n.terms; const lab = ids => (ids ?? []).map(id => g.territories.find(x => x.id === id)?.label).filter(Boolean).join(', ');
  const from = g.parties[n.from].name, to = g.parties[n.to].name; const offers = [], asks = [];
  if (t.give?.length) offers.push(`${from} lascia la lista in ${lab(t.give)}`);
  if (t.take?.length) asks.push(`${to} lascia la lista in ${lab(t.take)}`);
  if (t.payment) offers.push(`un compenso di ${euro(t.payment)} dalla tesoreria di ${from}`);
  if (['sostegno', 'governo', 'alleanza'].includes(n.type)) offers.push(`i seggi di ${from} contano con quelli di ${to} in assemblea`);
  if (n.type === 'voto') offers.push(`i voti di ${from} sulla riforma «${S.rules.reforms.find(r => r.id === t.reform)?.label ?? ''}»`);
  if (n.type === 'voto' || n.type === 'sostegno') asks.push(`${to} accetta l’accordo e ne risponde fino alla scadenza`);
  return { offers, asks };
}
function dealCard(m, n) {
  const g = m.game; const rules = S.rules; const foe = m.me === 'A' ? 'B' : 'A'; const mineP = n.from === m.me; const spec = rules.dealTypes.find(d => d.id === n.type);
  const { offers, asks } = dealSides(m, n); const live = n.status === 'proposta'; const deal = g.deals.find(x => x.id === n.id);
  const who = a => a === m.me ? 'Tu' : g.parties[a].name;
  const acts = live && !mineP ? `<button class="primary-button" data-mp-deal="${n.id}" data-act="accetta">Accetta</button><button class="secondary-button" data-mp-deal="${n.id}" data-act="rifiuta">Rifiuta</button><button class="ghost-button" data-mp-deal="${n.id}" data-act="controproposta">Controproponi con i termini del modulo</button>` : live ? `<button class="ghost-button" data-mp-deal="${n.id}" data-act="ritira">Ritira</button>` : n.status === 'accettata' ? `<button class="secondary-button danger" data-mp-revoke="${n.id}">Ritira il sostegno</button>` : '';
  const left = deal && n.status === 'accettata' && deal.until != null ? Math.max(0, deal.until - g.week + 1) : null;
  return `<li class="mp-deal" data-status="${esc(n.status)}"><div><strong>${mineP ? 'Tu → ' + esc(g.parties[foe].name) : esc(g.parties[n.from].name) + ' → te'} · ${esc(spec?.label ?? n.type)}</strong>${badge(DEAL_STATUS[n.status] ?? n.status, n.status === 'accettata' ? 'good' : n.status === 'proposta' ? 'warn' : 'neutral')}
    <div class="mp-deal-terms"><div><span>Offre</span><ul>${(offers.length ? offers : ['nessuna contropartita materiale']).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><span>Chiede</span><ul>${(asks.length ? asks : ['nessuna contropartita materiale']).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
    <small>${n.terms.weeks ? `<span>Durata: ${n.terms.weeks} settimane</span>${left != null ? ` <span>(restano ${left})</span>` : ''}. ` : ''}${live ? `<span>Scade alla settimana ${n.expires}</span>. ` : ''}<b>Conseguenza:</b> <span>${esc(spec?.detail ?? '')}</span></small>
    <ol class="mp-timeline">${n.history.map(h => `<li><b>Sett. ${h.week}</b> ${h.seat ? esc(who(h.seat)) : 'Il sistema'}: ${esc(h.action)}</li>`).join('')}</ol></div><div class="mp-actions">${acts}</div></li>`;
}
function dealsView(m) {
  const g = m.game; const foe = m.me === 'A' ? 'B' : 'A'; const D = S.deal; const rules = S.rules;
  const spec = rules.dealTypes.find(d => d.id === D.type);
  const filters = [['tutte', 'Tutte', () => true], ['attive', 'In vigore', n => n.status === 'accettata'], ['attesa', 'In attesa', n => n.status === 'proposta'], ['chiuse', 'Chiuse', n => !['accettata', 'proposta'].includes(n.status)]];
  const cur = filters.find(f => f[0] === S.dealFilter) ?? filters[0];
  const list = [...g.negotiations].reverse().filter(cur[2]).map(n => dealCard(m, n)).join('');
  const counts = filters.map(f => g.negotiations.filter(f[2]).length);
  const territories = (key) => g.territories.map(t => `<label class="mp-check"><input type="checkbox" data-mp-deal-t="${key}" value="${t.id}"${D[key].includes(t.id) ? ' checked' : ''} />${esc(t.label)}</label>`).join('');
  const preview = (() => { const n = { type: D.type, from: m.me, to: foe, terms: dealTerms() }; const { offers, asks } = dealSides(m, n); return `<div class="mp-deal-terms mp-deal-preview" aria-label="Riepilogo della proposta"><div><span>Offri</span><ul>${(offers.length ? offers : ['nessuna contropartita materiale']).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><span>Chiedi</span><ul>${(asks.length ? asks : ['nessuna contropartita materiale']).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`; })();
  const form = `<section class="sx-card mp-card"><span class="section-kicker">NUOVA PROPOSTA A ${esc(g.parties[foe].name.toUpperCase())}</span><h3>Trattativa</h3><label class="mp-field"><span>Tipo di accordo</span><select data-mp-deal-type>${rules.dealTypes.map(d => `<option value="${d.id}"${D.type === d.id ? ' selected' : ''}>${esc(d.label)}</option>`).join('')}</select></label><p class="mp-note">${esc(spec.detail)}</p>${spec.needsWeeks ? `<label class="mp-field"><span>Durata: <b>${D.weeks}</b> settimane</span><input type="range" min="1" max="${Math.min(20, g.weeks)}" value="${D.weeks}" data-mp-deal-weeks /></label>` : ''}${spec.needsTerritories ? `<div class="mp-field"><span>Tu lasci la lista in:</span><div class="mp-checks">${territories('give')}</div></div><div class="mp-field"><span>L’avversario lascia la lista in:</span><div class="mp-checks">${territories('take')}</div></div>` : ''}${spec.needsReform ? `<label class="mp-field"><span>Riforma</span><select data-mp-deal-reform>${rules.reforms.map(r => `<option value="${r.id}"${(D.reform || g.objective.reform?.id) === r.id ? ' selected' : ''}>${esc(r.label)}</option>`).join('')}</select></label>` : ''}<label class="mp-field"><span>Compenso dalla tua tesoreria (€)</span><input type="number" min="0" step="100" value="${D.payment}" data-mp-deal-pay /></label>${preview}<p class="mp-note">Costo in capitale politico: ${({ alleanza: 1, sostegno: 2, governo: 2, voto: 1 })[D.type]} (1 anche per chi accetta). Un accordo si ritira in qualsiasi momento, ma costa reputazione (−${rules.dealLimits.breakReputation}) e capitale (−${rules.dealLimits.breakCapital}).</p><button class="primary-button" data-mp-deal-send${S.busy ? ' disabled' : ''}>Invia la proposta</button></section>`;
  return `${m.status === 'running' ? form : ''}<section class="sx-card mp-card"><span class="section-kicker">STORICO</span><h3>Trattative e accordi</h3><div class="mp-chips" role="group" aria-label="Filtro">${filters.map((f, i) => `<button type="button" class="mp-chip-btn${f[0] === cur[0] ? ' active' : ''}" data-mp-dealfilter="${f[0]}" aria-pressed="${f[0] === cur[0]}">${f[1]} (${counts[i]})</button>`).join('')}</div>${list ? `<ul class="mp-deals">${list}</ul>` : empty('Nessuna trattativa in questa categoria.')}</section>`;
}

function partyView(m) {
  const me = m.game.me; const o = me.org;
  return `<section class="sx-card mp-card"><div class="mp-party-head">${partyMark(me, 56)}<div><span class="section-kicker">${esc(me.abbr)}</span><h3>${esc(me.name)}</h3><small>${esc(me.leader.firstName)} ${esc(me.leader.lastName)} · programma: ${me.priorities.map(p => esc(S.rules.themes[p])).join(', ')}</small></div></div>
  <div class="sx-kpis mp-kpis">${[kpi({ label: 'Fondi personali', value: euro(me.res.funds) }), kpi({ label: 'Tesoreria', value: euro(me.res.treasury), tone: me.res.treasury < 0 ? 'bad' : '' }), kpi({ label: 'Capitale politico', value: num(me.res.capital, 1) }), kpi({ label: 'Preparazione', value: `${num(me.res.prep, 0)}/100`, bar: me.res.prep }), kpi({ label: 'Iscritti', value: num(o.members, 0) }), kpi({ label: 'Militanti', value: num(o.militants, 0) }), kpi({ label: 'Sezioni', value: String(o.sections) }), kpi({ label: 'Coesione', value: `${num(o.cohesion, 0)}`, bar: o.cohesion }), kpi({ label: 'Disciplina', value: `${num(o.discipline, 0)}`, bar: o.discipline }), kpi({ label: 'Comunicazione', value: `${num(o.communication, 0)}`, bar: o.communication })].join('')}</div></section>
  ${fold('p-stats', 'Il leader', `<ul class="mp-table">${Object.entries(me.stats).map(([k, v]) => `<li><span class="mp-name">${esc(STAT[k])}</span>${bar(v, 100, '#c4a66a')}<b>${num(v, 1)}</b></li>`).join('')}</ul>`, { open: true })}
  ${fold('p-staff', 'Dirigenti e collaboratori', `<ul class="mp-list">${Object.entries(me.staff).map(([role, p]) => `<li><span><strong>${esc(p.name)}</strong><small>${esc(S.rules.staff.find(s => s.id === role)?.label)} · competenza ${Math.round(p.quality * 100)}%</small></span></li>`).join('') || '<li>Nessun incarico assegnato.</li>'}</ul>`)}
  ${fold('p-slate', 'Candidati e liste', `<ul class="mp-list">${Object.entries(me.slate).map(([tid, c]) => `<li><span><strong>${esc(c.name)}</strong><small>${esc(m.game.territories.find(t => t.id === tid)?.label)} · forza ${c.strength} · ${esc(c.type)}</small></span></li>`).join('')}</ul>`)}`;
}
function chronicleView(m) {
  const g = m.game;
  const my = g.myReport ? `<h4>Il tuo rapporto (settimana ${g.myReport.week}) — privato</h4><ul class="mp-lines">${g.myReport.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : '';
  return `<section class="sx-card mp-card"><span class="section-kicker">CRONACA PUBBLICA</span><h3>Che cosa è successo</h3>${my}<ul class="mp-lines public">${[...g.log].reverse().map(l => `<li><b>${l.week ? `Sett. ${l.week}` : 'Inizio'}</b> ${esc(l.text)}</li>`).join('')}</ul></section>`;
}

// ---------- the element ----------
// The shell that appears at once while the service answers: the shape of the hub (two modes, the tiles), marked as busy for the screen readers. It is replaced as soon as the rules arrive.
const skeleton = () => `<div class="mp-skeleton" aria-busy="true" aria-live="polite"><span class="visually-hidden">Carico il multiplayer…</span><div class="mp-sk-bar"></div><div class="mp-modes">${'<div class="mp-sk-tile"></div>'.repeat(2)}</div><div class="mp-sk-row"></div><div class="mp-sk-row"></div></div>`;
function body() {
  if (!mpAvailable()) return `<section class="sx-card mp-card"><h3>Multiplayer</h3><p>Il multiplayer funziona sul sito pubblicato, con un account. Da questa copia locale non è raggiungibile.</p></section>`;
  if (!mpSignedIn()) return `<section class="sx-card mp-card"><span class="section-kicker">MULTIPLAYER</span><h3>Serve un account</h3><p>Le sfide si giocano con il tuo account, così nessuno può muovere al posto tuo. Accedi o registrati dal menu «Account e salvataggi online».</p></section>`;
  if (S.status === 'off') return `<section class="sx-card mp-card"><span class="section-kicker">MULTIPLAYER</span><h3>Non ancora attivo</h3><p>Il multiplayer non è attivo su questo sito: è in prova sul sito di test.</p></section>`;
  if (['offline', 'timeout', 'error'].includes(S.status)) return `<section class="sx-card mp-card" role="alert"><span class="section-kicker">MULTIPLAYER</span><h3>${S.status === 'offline' ? 'Connessione assente' : S.status === 'timeout' ? 'Il servizio non risponde' : 'Il servizio ha avuto un problema'}</h3><p>${S.status === 'offline' ? 'Controlla la rete: le tue partite restano sul server.' : 'Le tue partite restano sul server: riprova tra poco.'}</p><button class="primary-button" data-mp-retry>Riprova</button></section>`;
  if (!S.rules && S.rulesError) return `<section class="sx-card mp-card" role="alert"><span class="section-kicker">MULTIPLAYER</span><h3>Non riesco a caricare le regole</h3><p>${esc(S.rulesError)}</p><button class="primary-button" data-mp-retry>Riprova</button></section>`;
  if (!S.rules) return skeleton();
  const m = S.match;
  if (S.view === 'friends') return friendsView();
  if (S.view === 'queue') return queueView();
  if (S.view === 'stats') return statsView();
  if (S.view === 'tournaments') return tournamentsView();
  if (S.view === 'tournament') return tournamentView();
  if (S.view === 'settings') return settingsView();
  if (S.view === 'report') return reportView();
  if (S.view === 'rematch') return rematchView();
  if (S.view === 'setup') return setupView();
  if (S.view === 'match' && m) return m.result?.kind === 'tracks' || (m.game && ['running', 'finished'].includes(m.status)) ? matchView(m) : lobbyView(m);
  return hubView();
}
// The element that really scrolls: the screen of the Multiplayer (`.mp-screen-body`), or the menu popup / the page when the page lives in the Carriera section.
const scroller = host => host.closest('.mp-screen-body, .menu-popup-body, .page-wrap');
function draw() {
  syncAccount();
  const html = `<div class="mp-root">${S.error ? `<p class="mp-error" role="alert">${esc(S.error)}</p>` : ''}${S.notice ? `<p class="mp-notice" role="status">${esc(S.notice)}</p>` : ''}${body()}</div>`;
  for (const host of hosts) {
    if (host.__html === html) continue;
    const box = scroller(host); const y = box?.scrollTop ?? 0;
    host.innerHTML = html; host.__html = html;
    if (box && y) box.scrollTop = y;   // a redraw (a poll, a note) never throws the reader back to the top
    // the final screen is announced with its entry animation ONCE per match; a later redraw of the same result does not replay it
    const result = host.querySelector('.mp-race-result');
    if (result && S.match?.id && S.animatedResult !== S.match.id) { S.animatedResult = S.match.id; result.classList.add('is-new'); }
  }
}
// A tap on a phone notification leads here (core/push-client.js keeps the route until the page is ready): the friends, or the match of the event. A match that is not there any more (finished, left) is
// not an error: the page stays on the home, with a note.
async function applyPendingRoute() {
  if (!hasPendingRoute() || S.status !== 'on' || !mpSignedIn()) return;
  const target = takePendingRoute();
  if (!target) return;
  if (target.view === 'friends') { S.view = 'friends'; S.error = ''; await guarded('', refreshLists); draw(); return; }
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
      const { mpStatus } = await import('../core/mp-client.js?v=20261219-5');
      const status = await mpStatus();
      if (epoch !== S.epoch) return;
      S.status = status.enabled ? 'on' : 'off'; S.link = status.state ?? (status.enabled ? 'on' : 'disabled');
      if (status.enabled && mpSignedIn()) {
        draw();
        const [rules] = await Promise.allSettled([loadRules(), refreshLists().catch(error => { S.error = error.message; })]);
        if (rules.status === 'rejected') S.rulesError = rules.reason?.message || 'Non riesco a caricare le regole del multiplayer.';
        else S.rulesError = '';
      } else if (!status.enabled && status.state && status.state !== 'disabled') S.status = status.state;   // offline / timeout / error: not «not active»
    } catch (error) { S.error = error.message; S.rulesError = error.message; }
    loading = null; draw(); applyPendingRoute();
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
  try { const r = await mpCall('POST', '/presence', { state: S.view === 'match' && S.match?.status === 'running' ? 'online' : 'online', matchId: S.view === 'match' && S.match?.status === 'running' ? S.match.id : undefined }, { key: null }); if (r.counters) { S.hub = r.counters; if (S.view === 'home') draw(); } } catch { /* offline: the presence expires, nothing else to do */ }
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
      if (S.view === 'match' && S.match && ['lobby', 'ready', 'running'].includes(S.match.status)) { const before = S.match; const m = await openMatch(S.match.id, { quiet: true }); if (m.status === 'lobby' && S.match.id === before.id) draw(); if (m.mode === 'human' && Date.now() - S.pollAt > 20000) { S.pollAt = Date.now(); await loadQuick(m.id); draw(); } }
      else if (S.view === 'queue') {
        const q = await mpCall('GET', '/queue');
        if (q.state === 'matched') { S.queue = null; await openMatch(q.id); S.view = 'match'; S.tab = 'turno'; await refreshLists(); S.notice = 'Avversario trovato: controlla le regole e conferma.'; draw(); }
        else if (q.state === 'searching') { S.queue = q; draw(); }
        else { S.queue = null; S.view = 'home'; S.notice = q.state === 'expired' ? 'La ricerca è scaduta: nessun avversario è arrivato.' : ''; await refreshLists(); draw(); }
      }
      else if (S.view === 'friends' && Date.now() - S.listAt > 20000 && mpSignedIn() && S.status === 'on') { await refreshLists(); draw(); }
      else if (S.view === 'home' && Date.now() - S.listAt > 12000 && mpSignedIn() && S.status === 'on') { await refreshLists(); draw(); }
    } catch { /* offline: try again at the next beat */ }
  }, 3000);
  clearInterval(tick);
  tick = setInterval(() => { for (const host of hosts) { host.querySelectorAll('[data-mp-countdown]').forEach(node => { node.textContent = countdown(node.dataset.mpCountdown); }); } if (S.match?.status === 'lobby') { const limit = JSON.parse(localStorage.getItem('politicando.mp.wait') || '{}')[S.match.id] ?? 45; if (Math.floor((Date.now() - (S.waitSince[S.match.id] ?? Date.now())) / 1000) === limit) draw(); } }, 1000);
  document.removeEventListener('visibilitychange', onVisible); document.addEventListener('visibilitychange', onVisible);
}
function onVisible() { if (!document.hidden && hosts.size && S.status === 'on' && mpSignedIn() && !S.busy) { S.beatAt = 0; beat(); if (S.view === 'friends' || S.view === 'home') refreshLists().then(draw).catch(() => {}); } }
const setPath = (obj, path, value) => { const keys = path.split('.'); let o = obj; while (keys.length > 1) o = o[keys.shift()]; o[keys[0]] = value; };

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
// the attributes of every control of the page (the click handler finds the nearest one)
const CLICK_ATTRS = ['mp-view', 'mp-challenge', 'mp-profile', 'mp-fr-send', 'mp-fr-accept', 'mp-fr-decline', 'mp-fr-remove', 'mp-fr-cancel', 'mp-ch-accept', 'mp-ch-decline', 'mp-ch-cancel', 'mp-new', 'mp-game', 'mp-open-fold', 'mp-open', 'mp-set', 'mp-priority', 'mp-staff', 'mp-avatar', 'mp-avatar-edit', 'mp-avatar-photo', 'mp-logo-ink', 'mp-cat-pick', 'mp-create', 'mp-step', 'mp-tab', 'mp-add', 'mp-del', 'mp-respond', 'mp-court', 'mp-confirm', 'mp-reform', 'mp-start', 'mp-abandon', 'mp-invite', 'mp-copy', 'mp-keep-waiting', 'mp-to-ai', 'mp-join-open', 'mp-ext', 'mp-deal', 'mp-revoke', 'mp-deal-send', 'mp-chart', 'mp-week', 'mp-rematch', 'mp-dealfilter', 'mp-queue-wait', 'mp-queue-ai', 'mp-queue-cancel', 'mp-tour', 'mp-tsize', 'mp-tdecline', 'mp-twithdraw', 'mp-report', 'mp-unblock', 'mp-rm', 'mp-rm-send', 'mp-say', 'mp-govt', 'mp-tcode', 'mp-rk', 'mp-place', 'mp-place-clear'];
const CLICK_TARGETS = CLICK_ATTRS.map(name => `[data-${name}]`).join(',');
function host_scroll(id) { for (const host of hosts) { const el = host.querySelector(`[data-mp-fold="${id}"]`); if (el) { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); el.querySelector('input')?.focus?.({ preventScroll: true }); return; } } }
async function onClick(event) {
  const t = event.target.closest(CLICK_TARGETS);
  if (!t) return;
  const d = t.dataset; const m = S.match;
  if (d.mpOpenFold) { S.expanded[d.mpOpenFold] = true; draw(); host_scroll(d.mpOpenFold); return; }
  if (d.mpChart) { S.chart.mode = d.mpChart; draw(); return; }
  if (d.mpWeek !== undefined) { const hist = histOf(m); const i = hist.findIndex(h => h.week === Number(d.mpWeek)); const box = t.closest('.mp-card, .mp-final')?.querySelector('[data-mp-chart-box]'); if (box && i >= 0) { scrubTo(box, i); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } return; }
  if (d.mpChallenge) { await guarded('rules', loadRules); S.form = newForm(); S.form.opponent = 'friend'; S.challengeTo = d.mpChallenge; S.step = 0; S.view = 'setup'; draw(); return; }
  if (d.mpProfile) return guarded('profile', async () => { if (S.profiles[d.mpProfile]) delete S.profiles[d.mpProfile]; else S.profiles[d.mpProfile] = (await mpCall('GET', `/users/${encodeURIComponent(d.mpProfile)}/profile`)).profile; });
  const social = (path, body, after) => guarded('social', async () => { await mpCall('POST', path, body); S.friends = await mpCall('GET', '/friends'); if (after) await after(); });
  if (d.mpFrSend) return social('/friends/request', { username: d.mpFrSend }, async () => { S.fsearch.users = (await mpCall('GET', `/users?q=${encodeURIComponent(S.fsearch.q)}`)).users; });
  if (d.mpFrAccept) return social('/friends/respond', { username: d.mpFrAccept, accept: true });
  if (d.mpFrDecline) return social('/friends/respond', { username: d.mpFrDecline, accept: false });
  if (d.mpFrCancel) return social('/friends/cancel', { username: d.mpFrCancel });
  if (d.mpFrRemove) { if (!await confirmAction(t, { kicker: 'AMICI', title: `Rimuovere ${d.mpFrRemove} dagli amici?`, body: 'Le sfide in attesa tra voi vengono annullate. Potrete sempre inviare una nuova richiesta.', confirmLabel: 'Rimuovi amico', tone: 'danger' })) return; return social('/friends/remove', { username: d.mpFrRemove }); }
  if (d.mpChAccept) return guarded('rules', async () => { await loadRules(); S.joinPreview = (await mpCall('POST', '/join/preview', { challengeId: d.mpChAccept })).preview; S.form = newForm(); S.form.opponent = 'join'; S.step = 0; S.pendingChallenge = d.mpChAccept; S.pendingJoin = null; S.view = 'setup'; });
  if (d.mpChDecline) return social(`/challenges/${d.mpChDecline}/respond`, { accept: false });
  if (d.mpChCancel) return social(`/challenges/${d.mpChCancel}/cancel`, {});
  if (d.mpSay) return guarded('say', async () => { await mpCall('POST', `/matches/${m.id}/say`, { code: d.mpSay }); await loadQuick(m.id); S.notice = 'Messaggio inviato.'; setTimeout(() => { S.notice = ''; draw(); }, 1800); });
  if (d.mpGovt) return mutatePlan(p => { p.govt = { ...(p.govt ?? {}) }; p.govt[d.mpGovt] = !p.govt[d.mpGovt]; if (d.mpGovt === 'program' && !p.govt.program) p.govt.nominate = false; if (!p.govt.program && !p.govt.nominate) p.govt = null; });
  if (d.mpQueueWait !== undefined) { S.queueKeep = true; draw(); return; }
  if (d.mpQueueCancel !== undefined) return guarded('queue', async () => { await mpCall('DELETE', '/queue'); S.queue = null; S.view = 'home'; await refreshLists(); });
  if (d.mpQueueAi !== undefined) return guarded('queue', async () => { const level = event.target.closest('.mp-ai-pick')?.querySelector('[data-mp-ai-level]')?.value ?? 'medio'; const r = await mpCall('POST', '/queue/ai', { level }); S.queue = null; await openMatch(r.id); S.view = 'match'; S.tab = 'turno'; await refreshLists(); });
  if (d.mpReport !== undefined) { S.reportTo = d.mpReport; S.view = 'report'; S.error = ''; draw(); return; }
  if (d.mpUnblock) return guarded('block', async () => { await mpCall('DELETE', `/blocks/${encodeURIComponent(d.mpUnblock)}`); S.blocks = (await mpCall('GET', '/blocks')).blocks ?? []; });
  if (d.mpTsize) { S.tform.size = Number(d.mpTsize); draw(); return; }
  if (d.mpTour) return guarded('tour', async () => { S.tournament = (await mpCall('GET', `/tournaments/${d.mpTour}`)).tournament; S.tournamentCode = null; S.view = 'tournament'; });
  if (d.mpTdecline) return guarded('tour', async () => { await mpCall('POST', `/tournaments/${d.mpTdecline}/decline`, {}); S.tournaments = await mpCall('GET', '/tournaments'); S.view = 'tournaments'; });
  if (d.mpTwithdraw) { const owner = S.tournament?.owner; if (!await confirmAction(t, { kicker: 'TORNEO', title: owner ? 'Annullare il torneo?' : 'Ritirarti dal torneo?', body: owner ? 'Il torneo viene annullato per tutti i partecipanti e le sfide non iniziate si chiudono.' : 'Se il torneo è in corso perdi la sfida del turno e vieni eliminato.', confirmLabel: owner ? 'Annulla il torneo' : 'Ritirati', tone: 'danger' })) return; return guarded('tour', async () => { await mpCall('POST', `/tournaments/${d.mpTwithdraw}/withdraw`, {}); S.tournaments = await mpCall('GET', '/tournaments'); S.view = 'tournaments'; }); }
  if (d.mpRm) { const key = d.mpRm; S.rematch.config[key] = Number(d.value); draw(); return; }
  if (d.mpRmSend !== undefined) return guarded('rematch', async () => {
    const r = S.rematch;
    try { const out = await mpCall('POST', `/matches/${r.id}/rematch`, { config: r.config }); await openMatch(out.id); S.view = 'match'; S.tab = 'turno'; S.rematch = null; S.notice = `Sfida inviata a ${out.to}: scade tra 48 ore.`; await refreshLists(); }
    catch (error) { if (error.code === 'unavailable') { r.unavailable = error.message; } else throw error; }
  });
  if (d.mpDealfilter) { S.dealFilter = d.mpDealfilter; draw(); return; }
  if (d.mpRematch !== undefined) return guarded('rules', async () => { await loadRules(); rematchForm(m); });
  if (d.mpRetry !== undefined) { S.status = undefined; S.rulesError = ''; S.error = ''; draw(); return boot(); }
  if (d.mpView) {
    S.view = d.mpView; S.error = '';
    if (d.mpView === 'friends') {
      // the structure is drawn at ONCE (with what this account already has: stale-while-revalidate, never another account's data); the lists and the activity of the friends load independently of each other
      const epoch = S.epoch; S.activityState = 'loading'; draw();
      mpCall('GET', '/friends/activity').then(r => { if (S.epoch === epoch) { S.activity = r.activity ?? []; S.activityState = 'ready'; draw(); } }).catch(() => { if (S.epoch === epoch) { S.activityState = 'error'; draw(); } });
      await guarded('', refreshLists);
    }
    if (d.mpView === 'home') { S.match = null; S.queue = null; await guarded('', refreshLists); }
    if (d.mpView === 'stats') { S.stats = null; S.ranking = null; draw(); await guarded('', async () => { [S.stats, S.ranking] = await Promise.all([mpCall('GET', '/stats').then(r => r.stats), mpCall('GET', `/ranking${S.rkScope === 'world' ? '?season=world' : ''}`).then(r => r.ranking)]); }); }
    if (d.mpView === 'tournaments') await guarded('', async () => { S.tournaments = await mpCall('GET', '/tournaments'); });
    if (d.mpView === 'settings') await guarded('', async () => { [S.settings, S.blocks] = await Promise.all([mpCall('GET', '/settings').then(r => r.settings), mpCall('GET', '/blocks').then(r => r.blocks ?? [])]); });
    if (d.mpView === 'match' && S.match) { /* back from the report page */ }
    draw(); return;
  }
  if (d.mpNew !== undefined) { S.joinPreview = null; await guarded('rules', loadRules); S.pendingChallenge = null; S.form = newForm(); S.form.opponent = d.mpNew; if (d.mpGame) { S.form.game = d.mpGame; if (d.mpGame === 'corsa') { S.form.weeks = 12; S.form.scenario = 'nazionale'; S.form.objective = 'governo'; } } S.tournamentJoin = d.mpTid ?? null; S.step = 0; S.view = 'setup'; draw(); return; }
  if (d.mpOpen) { await guarded('open', async () => { await openMatch(d.mpOpen); S.view = 'match'; S.tab = 'turno'; }); return; }
  if (d.mpSet) {
    const v = d.value; const f = S.form;
    if (d.mpSet === 'partyMode') { f.partyMode = v; if (v !== 'existing') f.existing = ''; if (v === 'new') f.catalogParty = null; if (v === 'catalog') searchCatalog(); }
    else f[d.mpSet] = ['weeks', 'turnHours', 'asyncHours', 'liveSeconds'].includes(d.mpSet) ? Number(v) : v;
    if (f.game === 'corsa' && ![12, 20].includes(f.weeks)) f.weeks = 12;
    if (d.mpSet === 'game' && f.game === 'partito' && f.format === 'live') f.weeks = 6;
    S.expanded = { ...S.expanded }; draw(); return;
  }
  if (d.mpRk) return guarded('ranking', async () => { S.rkScope = d.mpRk; S.ranking = (await mpCall('GET', `/ranking${d.mpRk === 'world' ? '?season=world' : ''}`)).ranking; });
  if (d.mpPlaceClear !== undefined) { S.form.place = null; S.form.placeQuery = ''; S.placeHits = []; draw(); return; }
  if (d.mpPlace) { const hit = S.placeHits.find(item => item.code === d.mpPlace); if (hit) { S.form.place = { name: hit.name, province: hit.province, region: hit.region, code: hit.code }; S.placeHits = []; S.form.placeQuery = ''; draw(); } return; }
  if (d.mpPriority) { const list = S.form.priorities; const i = list.indexOf(d.mpPriority); if (i >= 0) list.splice(i, 1); else if (list.length < priorityLimit(S.form)) list.push(d.mpPriority); draw(); return; }
  if (d.mpStaff) { const list = S.form.staff; const i = list.indexOf(d.mpStaff); if (i >= 0) list.splice(i, 1); else if (list.length < S.rules.staffFree) list.push(d.mpStaff); draw(); return; }
  if (d.mpLogoInk) { const f = S.form; f.party.logo = { ...(f.party.logo ?? {}), secondary: d.mpLogoInk }; draw(); return; }
  if (d.mpAvatarEdit !== undefined) {
    const f = S.form; const gender = f.leader.gender === 'uomo' ? 'maschile' : 'femminile';
    const { openAvatarEditorDialog } = await import('./avatar-editor-dialog.js?v=20261219-5');
    const answer = await openAvatarEditorDialog({ avatar: f.leader.avatar, gender });
    if (answer?.photo) await editPhotoAvatar(f, answer.photo, gender);
    else if (answer?.avatar) f.leader.avatar = answer.avatar;
    draw(); return;
  }
  if (d.mpAvatarPhoto !== undefined) {
    const f = S.form; const gender = f.leader.gender === 'uomo' ? 'maschile' : 'femminile';
    await editPhotoAvatar(f, f.leader.avatar, gender);
    draw(); return;
  }
  if (d.mpCatPick) { const item = S.catHits.find(x => x.id === d.mpCatPick); if (item) { const f = S.form; f.existing = ''; f.partyMode = 'catalog'; f.party = { name: item.name, abbr: item.abbr, color: item.color }; f.lean = item.lean; f.catalogParty = { id: item.id, position: item.position }; draw(); } return; }
  if (d.mpAvatar !== undefined) { S.form.leader.avatar = randomAvatar(Math.random, { gender: S.form.leader.gender === 'uomo' ? 'maschile' : 'femminile' }); draw(); return; }
  if (d.mpStep !== undefined) { S.step = Number(d.mpStep); S.error = ''; draw(); return; }
  if (d.mpCreate !== undefined) return guarded('create', createMatch);
  if (d.mpTab) { S.tab = d.mpTab; draw(); return; }
  if (d.mpAdd) return mutatePlan(p => { p.activities.push({ id: d.mpAdd }); });
  if (d.mpDel) return mutatePlan(p => { const i = p.activities.map(x => x.id).lastIndexOf(d.mpDel); if (i >= 0) p.activities.splice(i, 1); });
  if (d.mpRespond !== undefined) return mutatePlan(p => { p.respond = d.mpRespond ? { eventId: m.options.event.id, responseId: d.mpRespond } : null; });
  if (d.mpCourt) return mutatePlan(p => { const i = p.court.indexOf(d.mpCourt); if (i >= 0) p.court.splice(i, 1); else if (p.court.length < 2) p.court.push(d.mpCourt); });
  if (d.mpReform !== undefined) return mutatePlan(p => { p.reform = !p.reform; });
  if (d.mpConfirm !== undefined) return guarded('turn', async () => { clearTimeout(saveTimer); const r = await mpCall('POST', `/matches/${m.id}/turn/confirm`, { week: m.week, decisions: S.plan }, { key: `turn-${m.id}-${m.week}` }); S.plan = null; adopt(r.match); S.notice = ''; });
  if (d.mpStart) return guarded('start', async () => { adopt((await mpCall('POST', `/matches/${d.mpStart}/confirm-start`, {})).match); });
  if (d.mpAbandon) { if (!await confirmAction(t, { kicker: 'PARTITA', title: 'Lasciare questa partita?', body: 'Se la partita è in corso la perdi, e l’avversario vince a tavolino. La scelta non si può annullare.', confirmLabel: 'Lascia la partita', tone: 'danger' })) return; return guarded('abandon', async () => { adopt((await mpCall('POST', `/matches/${d.mpAbandon}/abandon`, {})).match); }); }
  if (d.mpInvite !== undefined) return guarded('invite', async () => { const r = await mpCall('POST', `/matches/${m.id}/invite`, {}); (S.codeInfo ??= {})[m.id] = r; });
  if (d.mpCopy) { try { await navigator.clipboard.writeText(d.mpCopy); S.notice = 'Copiato negli appunti.'; } catch { S.notice = 'Copia non riuscita: selezionalo e copialo a mano.'; } draw(); setTimeout(() => { S.notice = ''; draw(); }, 2500); return; }
  if (d.mpKeepWaiting) { S.waitChoice[d.mpKeepWaiting] = 'wait'; const store = JSON.parse(localStorage.getItem('politicando.mp.wait') || '{}'); store[d.mpKeepWaiting] = 99999; localStorage.setItem('politicando.mp.wait', JSON.stringify(store)); draw(); return; }
  if (d.mpToAi) return guarded('ai', async () => { const level = event.target.closest('.mp-ai-pick')?.querySelector('[data-mp-ai-level]')?.value ?? 'medio'; adopt((await mpCall('POST', `/matches/${d.mpToAi}/ai`, { level })).match); });
  if (d.mpJoinOpen) { await guarded('rules', async () => { await loadRules(); S.joinPreview = (await mpCall('POST', '/join/preview', { matchId: d.mpJoinOpen })).preview; }); if (!S.joinPreview) return; S.form = newForm(); S.pendingJoin = d.mpJoinOpen; S.step = 0; S.view = 'joinsetup'; return openJoinSetup(); }
  if (d.mpExt) return guarded('ext', async () => { adopt((await mpCall('POST', `/matches/${m.id}/extension`, { action: d.mpExt })).match); });
  if (d.mpDeal) return guarded('deal', async () => { const D = S.deal; const counter = d.act === 'controproposta' ? { type: D.type, terms: dealTerms() } : undefined; adopt((await mpCall('POST', `/matches/${m.id}/negotiations/${d.mpDeal}`, { action: d.act, counter })).match); });
  if (d.mpRevoke) { if (!await confirmAction(t, { kicker: 'TRATTATIVA', title: 'Ritirare il sostegno?', body: 'Ritirare il sostegno costa reputazione e capitale politico, e l’accordo si scioglie.', confirmLabel: 'Ritira il sostegno', tone: 'danger' })) return; return guarded('deal', async () => { adopt((await mpCall('POST', `/matches/${m.id}/deals/${d.mpRevoke}/revoke`, {})).match); }); }
  if (d.mpDealSend !== undefined) return guarded('deal', async () => { adopt((await mpCall('POST', `/matches/${m.id}/negotiations`, { type: S.deal.type, terms: dealTerms() })).match); S.notice = 'Proposta inviata.'; setTimeout(() => { S.notice = ''; draw(); }, 2500); });
}
const dealTerms = () => { const D = S.deal; return { weeks: D.weeks, give: D.give, take: D.take, reform: D.reform || S.match?.game?.objective?.reform?.id || S.rules.reforms[0].id, payment: Number(D.payment) || 0 }; };
// The rematch is a direct challenge to the same player, with the rules of the match just played: the sender may change length and turn time before sending. When the opponent is not reachable any more
// the page says so and offers a new private match (which is not called a rematch).
function rematchForm(m) {
  const rival = m.players.find(p => p.seat !== m.me);
  if (m.mode === 'ai') { const f = newForm(); const c = m.config; const me = m.game.me; Object.assign(f, { scenario: c.scenario, game: c.game ?? 'partito', format: 'async', mode: c.mode, weeks: c.weeks, asyncHours: c.asyncHours ?? f.asyncHours, turnHours: c.turnHours, timeout: c.timeout, aiLevel: c.aiLevel ?? 'medio', opponent: 'ai' }); f.party = { name: me.name, abbr: me.abbr, color: me.color, description: me.description ?? '' }; f.positions = { ...f.positions, ...(me.positions ?? {}) }; f.leader = { ...f.leader, ...me.leader }; f.profile = me.profile; f.priorities = [...me.priorities]; f.lean = me.lean ?? f.lean; S.form = f; S.step = 2; S.error = ''; S.view = 'setup'; draw(); return; }
  const c = m.config;
  S.rematch = { id: m.id, to: rival?.name ?? 'avversario', config: { scenario: c.scenario, objective: c.objective, mode: c.mode, weeks: c.weeks, turnHours: c.turnHours, timeout: c.timeout, reform: c.reform ?? null, ...(c.game ? { game: c.game, format: c.format, asyncHours: c.asyncHours, liveSeconds: c.liveSeconds, ...(c.place ? { place: c.place } : {}) } : {}) }, unavailable: rival?.deleted ? 'L’avversario non è più raggiungibile.' : '' };
  S.view = 'rematch'; S.error = ''; draw();
}
// The photo behind the avatar of the leader, as in the career: the editor is opened WITH what this device kept (the reduced photo and its framing), so the crop can be changed again, and what it hands back is kept
// under the key of THIS account on THIS device (core/photo-avatar-store.js). Only the illustrated avatar (its structured choices) goes into the form and to the server: neither the original nor the crop ever leave the device.
const photoKey = () => `mp:${mpAccountKey()}`;
async function editPhotoAvatar(f, avatar, gender) {
  const [{ openPhotoAvatar }, store] = await Promise.all([import('./photo-avatar.js?v=20261219-5'), import('../core/photo-avatar-store.js?v=20261219-5')]);
  const result = await openPhotoAvatar({ avatar, gender, source: store.photoAvatarOf(photoKey()) });
  if (!result?.avatar) return;
  f.leader.avatar = result.avatar;
  try { if (result.removeSource) store.removePhotoAvatar(photoKey()); else if (result.source) store.savePhotoAvatar(photoKey(), result.source); } catch (error) { S.error = error.message; }
}
function openJoinSetup() { S.view = 'setup'; S.form.opponent = 'join'; draw(); }
// The party of the player as the server wants it. Joining the race to Palazzo Chigi, the party is the host's (his public identity is replayed, the server overwrites the setup with the host's anyway): only the leader is
// the joiner's own. In every other case the party is the one built in the wizard, with the career's programme (up to four priorities, the four positions, the description) in a match of the second version.
function playerOf(f) {
  const preview = f.opponent === 'join' ? S.joinPreview : null;
  const second = !preview || preview.config?.v === 2;
  if (preview?.inherits && preview.host) {
    const h = preview.host;
    const party = h.identity?.catalogId ? { name: h.party, abbr: h.abbr, color: h.color, catalogId: h.identity.catalogId } : h.identity?.baselineId ? { baselineId: h.identity.baselineId } : { name: h.party, abbr: h.abbr, color: h.color, ...(h.logo ? { logo: h.logo } : {}) };
    return { party, leader: f.leader, profile: f.profile, priorities: f.priorities, staff: f.staff, lean: f.lean, positions: f.positions };
  }
  const base = f.existing ? { baselineId: f.existing } : f.catalogParty ? { ...f.party, catalogId: f.catalogParty.id } : f.party;
  const party = second && !f.existing && !f.catalogParty && f.party.description ? { ...base, description: f.party.description } : base;
  return { party, leader: f.leader, profile: f.profile, priorities: f.priorities.slice(0, second ? 4 : 3), staff: f.staff, lean: f.lean, ...(second ? { positions: f.positions } : {}) };
}
async function createMatch() {
  const f = S.form;
  const player = playerOf(f);
  if (f.opponent === 'join' && S.pendingChallenge) {
    const r = await mpCall('POST', `/challenges/${S.pendingChallenge}/respond`, { accept: true, player }); S.pendingChallenge = null;
    S.friends = await mpCall('GET', '/friends').catch(() => S.friends); await openMatch(r.id); S.view = 'match'; return;
  }
  if (f.opponent === 'join') {
    const body = { player };
    const r = S.pendingJoin ? await mpCall('POST', `/matches/${S.pendingJoin}/join`, body) : await mpCall('POST', '/join', { code: S.joinCode, ...body });
    await openMatch(r.id); S.view = 'match'; return;
  }
  if (f.opponent === 'tjoin') {
    const r = S.pendingTournamentCode ? await mpCall('POST', '/tournaments/join', { code: S.pendingTournamentCode, player }) : await mpCall('POST', `/tournaments/${S.tournamentJoin}/accept`, { player }); S.pendingTournamentCode = null; S.tournament = r.tournament; S.tournamentCode = null; S.view = 'tournament'; return;
  }
  // every NEW match is of the second version: the objective is NOT sent (the server decides it from the game and the scenario); the training against the computer and the tournaments are always at the players' own pace
  const solo = f.opponent === 'ai' || f.opponent === 'tournament';
  const config = { game: f.opponent === 'tournament' ? 'partito' : f.game, format: solo ? 'async' : f.format, scenario: f.scenario, weeks: f.weeks, asyncHours: f.asyncHours, liveSeconds: f.liveSeconds, timeout: f.timeout, turnHours: f.turnHours, ...(f.opponent === 'ai' ? { aiLevel: f.aiLevel } : {}), ...(f.place ? { place: f.place } : {}) };
  if (f.opponent === 'tournament') {
    const r = await mpCall('POST', '/tournaments', { size: S.tform.size, config, player }); S.tournament = r.tournament; S.tournamentCode = r.code; S.view = 'tournament'; return;
  }
  if (f.opponent === 'queue') {
    const r = await mpCall('POST', '/queue', { config, player }); S.queueKeep = false; S.form.waitSeconds = f.waitSeconds;
    if (r.state === 'matched') { await openMatch(r.id); S.view = 'match'; S.tab = 'turno'; await refreshLists(); return; }
    S.queue = r; S.view = 'queue'; return;
  }
  if (f.opponent === 'friend') {
    const r = await mpCall('POST', '/challenges', { username: S.challengeTo, config, player });
    S.friends = await mpCall('GET', '/friends').catch(() => S.friends); await openMatch(r.id); S.view = 'match'; S.tab = 'turno'; await refreshLists(); S.notice = `Sfida inviata a ${S.challengeTo}: scade tra 48 ore.`; return;
  }
  const r = await mpCall('POST', '/matches', { config, player, mode: f.opponent === 'ai' ? 'ai' : 'human', visibility: f.opponent === 'open' ? 'open' : 'private', aiLevel: f.aiLevel });
  if (r.code) (S.codeInfo ??= {})[r.id] = r;
  const store = JSON.parse(localStorage.getItem('politicando.mp.wait') || '{}'); store[r.id] = f.waitSeconds; localStorage.setItem('politicando.mp.wait', JSON.stringify(store));
  await openMatch(r.id); S.view = 'match'; S.tab = 'turno'; await refreshLists();
}
// the Comune of the match: the ISTAT list is loaded only when somebody searches (never with the page); a Comune is only a label of the match, the server does not validate it against any list
const foldText = text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// all the real parties and movements of the archive of the career (the same list), searched by name
async function searchCatalog() {
  const q = foldText(S.catQuery).trim();
  S.catLoading = true;
  try {
    const data = await import('../data/repositories/real-data.js?v=20261219-5');
    await data.loadRealCollections(['parties', 'politicalMovements']);
    const rows = [...(data.realDatabase.parties ?? []), ...(data.realDatabase.politicalMovements ?? [])].filter(isCatalogParty);
    S.catHits = rows.filter(item => !q || foldText(item.officialName).includes(q)).slice(0, 12).map(catalogIdentity);
  } catch { S.catHits = []; }
  S.catLoading = false;
  draw();
  const input = [...hosts][0]?.querySelector('[data-mp-cat-q]'); if (input && S.catFocus) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
}
let catTimer = null;
async function searchPlaces() {
  const q = foldText(S.form.placeQuery).trim();
  if (q.length < 3) { S.placeHits = []; draw(); return; }
  try {
    const data = await import('../data/repositories/real-data.js?v=20261219-5');
    await data.loadRealCollections(['municipalities', 'territorialUnits']);
    const realDatabase = data.realDatabase;   // a live binding: read after the load
    const units = new Map((realDatabase.territorialUnits ?? []).map(item => [item.code, item]));
    S.placeHits = (realDatabase.municipalities ?? []).filter(item => foldText(item.name).startsWith(q) || (q.length > 3 && foldText(item.name).includes(q))).slice(0, 8).map(item => { const unit = units.get(item.unit); return { code: item.code, name: item.name, province: unit?.sigla ?? '', region: unit?.region ?? '' }; });
  } catch { S.placeHits = []; }
  draw();
  const input = [...hosts][0]?.querySelector('[data-mp-place-q]'); if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
}
function onInput(event) {
  const t = event.target;
  if (t.matches('[data-mp-cat-q]')) { S.catQuery = t.value; S.catFocus = true; clearTimeout(catTimer); catTimer = setTimeout(searchCatalog, 250); return; }
  if (t.matches('[data-mp-place-q]')) { S.form.placeQuery = t.value; clearTimeout(placeTimer); placeTimer = setTimeout(searchPlaces, 250); return; }
  if (t.matches('[data-mp-position]')) { (S.form.positions ??= { economia: 3, welfare: 3, ambiente: 3, europa: 3 })[t.dataset.mpPosition] = Math.min(5, Math.max(1, Math.round(Number(t.value)) || 3)); if (event.type === 'change') draw(); return; }
  if (t.matches('[data-mp-field]')) { const path = t.dataset.mpField; let v = t.type === 'range' ? Number(t.value) : t.value; if (path === 'lean') { S.form.lean = v; return; } if (path === 'weeks') v = Number(v); if (path === 'waitSeconds') v = Number(v); if (/^party\.(name|abbr|color)$/.test(path) && S.form.catalogParty && String(v) !== String(S.form.party?.[path.slice(6)] ?? '')) { S.form.catalogParty = null; S.form.partyMode = 'new'; } if (path.includes('.')) setPath(S.form, path, v); else S.form[path] = v; if (event.type === 'change' && (['leader.gender', 'existing', 'party.color', 'party.abbr'].includes(path) || path.startsWith('party.logo.'))) draw(); return; }
  if (t.matches('[data-mp-focus]')) return mutatePlan(p => { p.focus = { ...(p.focus ?? { territory: '', theme: '' }), [t.dataset.mpFocus]: t.value }; if (!p.focus.territory) p.focus = null; });
  if (t.matches('[data-mp-contrast]')) return mutatePlan(p => { p.contrast = t.value ? { territory: t.value } : null; });
  if (t.matches('[data-mp-slate]')) return mutatePlan(p => { if (t.value === S.match.game.me.slate[t.dataset.mpSlate].id) delete p.slate[t.dataset.mpSlate]; else p.slate[t.dataset.mpSlate] = t.value; });
  if (t.matches('[data-mp-appoint]')) return mutatePlan(p => { p.appoint = t.value ? { role: t.dataset.mpAppoint, candidateId: t.value } : null; });
  if (t.matches('[data-mp-scrub]')) { scrubTo(t.closest('[data-mp-chart-box]'), Number(t.value)); return; }
  if (t.matches('[data-mp-fee]')) { S.plan.fee = Number(t.value); const label = t.closest('.mp-field')?.querySelector('[data-mp-feeval]'); if (label) label.textContent = `${t.value} €`; if (event.type === 'change') { scheduleSave(); } return; }
  if (t.matches('[data-mp-deal-type]')) { S.deal.type = t.value; draw(); return; }
  if (t.matches('[data-mp-deal-weeks]')) { S.deal.weeks = Number(t.value); t.closest('.mp-field').querySelector('b').textContent = t.value; return; }
  if (t.matches('[data-mp-deal-pay]')) { S.deal.payment = t.value; return; }
  if (t.matches('[data-mp-deal-reform]')) { S.deal.reform = t.value; return; }
  if (t.matches('[data-mp-deal-t]')) { const key = t.dataset.mpDealT; const list = S.deal[key]; const i = list.indexOf(t.value); if (t.checked && i < 0) list.push(t.value); if (!t.checked && i >= 0) list.splice(i, 1); const other = key === 'give' ? 'take' : 'give'; S.deal[other] = S.deal[other].filter(x => !S.deal[key].includes(x)); draw(); return; }
  if (t.matches('[data-mp-setting]') && event.type === 'change') {
    const key = t.dataset.mpSetting; const next = { ...(S.settings ?? { presence: 'friends', lastSeen: true, activity: true, ranking: true }) };
    if (key === 'presence') next.presence = t.checked ? 'friends' : 'nobody'; else next[key] = t.checked;
    S.settings = next; return guarded('settings', async () => { S.settings = (await mpCall('PUT', '/settings', next)).settings; });
  }
  if (t.matches('[data-mp-fold-none]')) return;
}
async function onSubmit(event) {
  const search = event.target.closest('[data-mp-fsearch-form]');
  if (search) { event.preventDefault(); S.fsearch.q = String(new FormData(search).get('q') ?? '').trim(); return guarded('search', async () => { const r = await mpCall('GET', `/users?q=${encodeURIComponent(S.fsearch.q)}`); S.fsearch.users = r.users; S.fsearch.hint = r.hint ?? ''; }); }
  const tj = event.target.closest('[data-mp-tjoin-form]');
  if (tj) { event.preventDefault(); const code = String(new FormData(tj).get('code') ?? '').trim(); if (!code) return; return guarded('tour', async () => { await loadRules(); S.form = newForm(); S.form.opponent = 'tjoin'; S.pendingTournamentCode = code; S.step = 0; S.view = 'setup'; }); }
  const ti = event.target.closest('[data-mp-tinvite-form]');
  if (ti) { event.preventDefault(); const username = String(new FormData(ti).get('username') ?? '').trim(); if (!username) return; return guarded('tour', async () => { await mpCall('POST', `/tournaments/${S.tournament.id}/invite`, { username }); S.notice = `Invito inviato a ${username}.`; setTimeout(() => { S.notice = ''; draw(); }, 2500); }); }
  const rf = event.target.closest('[data-mp-report-form]');
  if (rf) { event.preventDefault(); const data = new FormData(rf); const act = event.submitter?.value ?? 'report'; return guarded('report', async () => { if (act === 'report') await mpCall('POST', '/reports', { username: S.reportTo, reason: data.get('reason'), note: String(data.get('note') ?? ''), block: true, matchId: S.match?.id }); else await mpCall('POST', '/blocks', { username: S.reportTo }); S.notice = act === 'report' ? 'Segnalazione inviata e giocatore bloccato.' : 'Giocatore bloccato.'; S.view = 'home'; S.match = null; await refreshLists(); setTimeout(() => { S.notice = ''; draw(); }, 3500); }); }
  const form = event.target.closest('[data-mp-join-form]'); if (!form) return;
  event.preventDefault(); S.joinCode = String(new FormData(form).get('code') ?? '').toUpperCase();
  await guarded('join', async () => { await loadRules(); S.joinPreview = (await mpCall('POST', '/join/preview', { code: S.joinCode })).preview; S.form = newForm(); S.form.opponent = 'join'; S.step = 0; S.pendingJoin = null; S.pendingChallenge = null; S.view = 'setup'; });
}
function onToggle(event) { const d = event.target.closest?.('[data-mp-fold]'); if (d) S.expanded[d.dataset.mpFold] = d.open; }

class PoliticandoMultiplayer extends HTMLElement {
  connectedCallback() {
    hosts.add(this); this.classList.add('mp-host');
    this.addEventListener('click', onClick); this.addEventListener('input', onInput); this.addEventListener('change', onInput); this.addEventListener('submit', onSubmit); this.addEventListener('toggle', onToggle, true); this.addEventListener('pointermove', onPointer); this.addEventListener('click', onPointer);
    this.__html = null; draw(); poll(); if (!S.rules || S.status === undefined) boot(); else if (mpSignedIn() && S.status === 'on' && Date.now() - S.listAt > 5000) refreshLists().then(() => { draw(); return applyPendingRoute(); }).catch(() => {}); else applyPendingRoute();
    const link = new URLSearchParams(location.search).get('multiplayer'); if (link && !S.joinCode) { S.joinCode = link.toUpperCase(); draw(); }
  }
  disconnectedCallback() { hosts.delete(this); this.removeEventListener('click', onClick); this.removeEventListener('input', onInput); this.removeEventListener('change', onInput); this.removeEventListener('submit', onSubmit); this.removeEventListener('toggle', onToggle, true); this.removeEventListener('pointermove', onPointer); this.removeEventListener('click', onPointer); if (!hosts.size) { clearInterval(timer); clearInterval(tick); document.removeEventListener('visibilitychange', onVisible); if (S.status === 'on' && mpSignedIn()) mpCall('DELETE', '/presence', null, { key: null }).catch(() => {}); } }
}
if (!customElements.get('politicando-multiplayer')) customElements.define('politicando-multiplayer', PoliticandoMultiplayer);
export const multiplayerHtml = () => '<politicando-multiplayer></politicando-multiplayer>';
export const __mpState = S;
export const __mpDraw = () => draw();   // hook of the checks: draws a state prepared by the test
