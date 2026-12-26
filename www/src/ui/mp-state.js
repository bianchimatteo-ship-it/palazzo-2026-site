// MULTIPLAYER — the state of the page and the small things every screen of the mode needs (money, times, costs of the plan of the week). One object, `S`, at module level: the element can be taken off the page and
// put back (the menu, the career) without losing a match. Nothing here is saved in localStorage; the browser never computes a result, a share or a seat: it shows what the server says.
import { esc, euro, num } from './sections-kit.js?v=20261226-2';

export const STAT = { consensus: 'Consenso', popularity: 'Popolarità', reputation: 'Reputazione', notoriety: 'Notorietà', influence: 'Influenza', experience: 'Esperienza' };
export const STATUS = { lobby: 'In attesa del secondo giocatore', ready: 'Da confermare', running: 'In corso', finished: 'Conclusa', abandoned: 'Annullata' };
const ORG = { members: 'iscritti', militants: 'militanti', cohesion: 'coesione', discipline: 'disciplina', communication: 'comunicazione', conflicts: 'tensioni', treasury: 'tesoreria', section: 'nuova sezione' };
export const DEAL_STATUS = { proposta: 'In attesa', accettata: 'In vigore', rifiutata: 'Rifiutata', controproposta: 'Controproposta', ritirata: 'Ritirata', scaduta: 'Scaduta', revocata: 'Revocata', conclusa: 'Conclusa' };

export const S = {
  view: 'home', rules: null, matches: [], open: [], match: null, tab: 'turno', busy: '', error: '', notice: '', plan: null, acted: null,
  draft: null, joinCode: '', waitSince: {}, waitChoice: {}, listAt: 0, deal: { type: 'alleanza', weeks: 4, give: [], take: [], reform: '', payment: 0 }, expanded: {}, chart: { mode: 'share' }, dealFilter: 'tutte',
  rkScope: 'season', history: null, friends: null, fsearch: { q: '', users: [], hint: '' }, profiles: {}, cards: {}, logos: {}, me: null, challengeId: null,
  aims: {}, epoch: 0, rulesError: '', hub: null, queue: null, searchNews: [], pushOn: null, stats: null, ranking: null, tournaments: null, tournament: null, settings: null, blocks: [], activity: [], quick: [], quickOf: null, quickFresh: null, talk: '', talkNews: 0, talkAt: 0, chat: null, chats: null, reactions: null, gamesTab: 'aperte', gamesAll: false, reportDone: null, reportMessage: null, reportDraft: null, rematch: null, beatAt: 0, pollAt: 0, tform: { size: 4, name: '' }, waitSeconds: 45
};
// What the page keeps for ONE account (lists, friends, stats, the open match, the draft…): at an account change (sign-out, another account) all of it is dropped, the in-flight requests are forgotten and the answers
// still travelling are ignored (S.epoch).
export const FRESH = { loading: false, lobby: null, pendingSearch: null, joinPreview: null, rules: null, rulesError: '', matches: [], open: [], match: null, plan: null, acted: null, friends: null, hub: null, queue: null, searchNews: [], pushOn: null, stats: null, ranking: null, tournaments: null, tournament: null, tournamentCode: null, settings: null, blocks: [], activity: [], quick: [], quickOf: null, quickFresh: null, talk: '', talkNews: 0, talkAt: 0, chat: null, chats: null, reactions: null, gamesTab: 'aperte', gamesAll: false, reportTo: '', reportDone: null, reportMessage: null, reportDraft: null, rematch: null, profiles: {}, cards: {}, logos: {}, me: null, codeInfo: null, listAt: 0, view: 'home', joinCode: '', pendingJoin: null, pendingChallenge: null, status: undefined };
export const emptyPlan = () => ({ activities: [], respond: null, focus: null, slate: {}, appoint: null, contrast: null, court: [], reform: false, fee: null, govt: null, program: null, bill: null, law: null, service: null });

// A GROUP that opens and closes: a native <details>, so keyboard, touch and screen readers work by themselves; whether it is open is kept in S.expanded (multiplayer-page.js onToggle), so a new drawing of the page never closes it.
// `note` is what must be known without opening; `open` is only the state of the first time.
export const group = ({ id, title, note = '', body, open = false, className = '' }) => `<details class="mp-group ${className}" data-mp-fold="${esc(id)}"${(S.expanded[id] ?? open) ? ' open' : ''}><summary><span><strong>${esc(title)}</strong>${note ? `<small>${note}</small>` : ''}</span></summary><div class="mp-group-body">${body}</div></details>`;
export const pct = value => `${num(value, 1)}%`;
export const scenarioLabel = id => S.rules?.scenarios.find(x => x.id === id)?.label ?? id;
export const turnLabel = h => h === 1 ? '1 ora' : h < 24 ? `${h} ore` : h === 24 ? '1 giorno' : `${h / 24} giorni`;
export function countdown(iso) {
  if (!iso) return '—';
  const ms = Date.parse(iso) - Date.now();
  if (ms <= 0) return 'scaduto';
  const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000);
  return h >= 24 ? `${Math.floor(h / 24)} g ${h % 24} h` : h > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min ${String(s).padStart(2, '0')} s`;
}
export const timer = iso => `<span data-mp-countdown="${esc(iso ?? '')}">${esc(countdown(iso))}</span>`;
export function effectText(effects = {}, target = null) {
  const parts = [];
  for (const [k, v] of Object.entries(effects.stats ?? {})) parts.push(`${STAT[k] ?? k} ${v > 0 ? '+' : ''}${num(v, 1)}`);
  if (effects.prep) parts.push(`Preparazione +${num(effects.prep, 1)}`);
  if (effects.funds) parts.push(`Fondi +${euro(effects.funds)}`);
  if (effects.fundsFrom) parts.push('Fondi dalla popolarità');
  if (effects.capital) parts.push(`Capitale +${effects.capital}`);
  if (effects.party?.support) parts.push(`Quota +${num(effects.party.support * 0.3, 1)} pt`);
  for (const [k, v] of Object.entries(effects.org ?? {})) parts.push(typeof v === 'number' && v !== 1 ? `${ORG[k] ?? k} ${v > 0 ? '+' : ''}${num(v, 2)}` : (ORG[k] ?? k));
  if (target === 'area') parts.push(`area scelta +${effects.relations?.target ?? 0}, altre ${num(effects.relations?.otherCurrents ?? 0, 0)}`);
  else if (effects.relations) parts.push('rete di contatti');
  if (target === 'group') parts.push('vicinanza del gruppo');
  if (target === 'theme') parts.push('competenza sul settore');
  if (effects.group?.support) parts.push('coesione del gruppo');
  if (effects.groups?.coalition || effects.government?.stability > 0) parts.push('tenuta della maggioranza');
  if (effects.government?.stability < 0) parts.push('mette in difficoltà il Governo');
  if (effects.world) parts.push('clima nazionale');
  return parts.join(' · ') || '—';
}

// ---------- the week ----------
// Every decision is applied by the server the moment it is taken: what is left (days, money) is what the match says, never a sum made here. `S.plan` holds only a form being filled in (a candidate picked and not yet
// put on the list, a new fee), until its own button sends it.
export const WEEK_DAYS = 6;
export const doneWeek = m => m.game?.me?.done ?? { ap: 0, left: WEEK_DAYS, count: 0, items: [], plan: emptyPlan() };
export const daysLeft = m => !m.options || m.turn?.confirmed ? 0 : Math.max(0, doneWeek(m).left);
export const canPay = (m, cost = {}) => (cost.ap ?? 0) <= daysLeft(m) && (cost.funds ?? 0) <= m.game.me.res.funds && (cost.treasury ?? 0) <= m.game.me.res.treasury && (cost.capital ?? 0) <= m.game.me.res.capital;
// why a decision cannot be paid now, in the words of the game (null: it can)
export const cannotPay = (m, cost = {}) => canPay(m, cost) ? null : (cost.ap ?? 0) > daysLeft(m) ? (daysLeft(m) ? `Servono ${cost.ap} giorni` : 'Giorni finiti') : (cost.funds ?? 0) > m.game.me.res.funds ? 'Fondi insufficienti' : (cost.treasury ?? 0) > m.game.me.res.treasury ? 'Cassa insufficiente' : 'Capitale insufficiente';
export const planState = m => {
  if (m.turn.confirmed) return m.turn.opponentConfirmed ? ['Entrambi confermati: la settimana si risolve', 'good'] : ['Settimana chiusa, in attesa dell’avversario', 'good'];
  const n = doneWeek(m).items.length;
  return n ? [`${n} ${n === 1 ? 'azione fatta' : 'azioni fatte'} questa settimana`, 'good'] : ['Nessuna azione ancora', 'neutral'];
};
export const dealTerms = () => { const D = S.deal; return { weeks: D.weeks, give: D.give, take: D.take, reform: D.reform || S.match?.game?.objective?.reform?.id || S.rules.reforms[0].id, payment: Number(D.payment) || 0 }; };
export const histOf = m => m.game.poll.history.filter(h => h.week >= 0);
