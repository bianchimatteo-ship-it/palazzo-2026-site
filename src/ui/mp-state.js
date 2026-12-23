// MULTIPLAYER — the state of the page and the small things every screen of the mode needs (money, times, costs of the plan of the week). One object, `S`, at module level: the element can be taken off the page and
// put back (the menu, the career) without losing a match. Nothing here is saved in localStorage; the browser never computes a result, a share or a seat: it shows what the server says.
import { esc, euro, num } from './sections-kit.js?v=20261222-7';

export const STAT = { consensus: 'Consenso', popularity: 'Popolarità', reputation: 'Reputazione', notoriety: 'Notorietà', influence: 'Influenza', experience: 'Esperienza' };
export const STATUS = { lobby: 'In attesa del secondo giocatore', ready: 'Da confermare', running: 'In corso', finished: 'Conclusa', abandoned: 'Annullata' };
const ORG = { members: 'iscritti', militants: 'militanti', cohesion: 'coesione', discipline: 'disciplina', communication: 'comunicazione', conflicts: 'tensioni', treasury: 'tesoreria', section: 'nuova sezione' };
export const DEAL_STATUS = { proposta: 'In attesa', accettata: 'In vigore', rifiutata: 'Rifiutata', controproposta: 'Controproposta', ritirata: 'Ritirata', scaduta: 'Scaduta', revocata: 'Revocata', conclusa: 'Conclusa' };

export const S = {
  view: 'home', rules: null, matches: [], open: [], match: null, tab: 'turno', busy: '', error: '', notice: '', plan: null, planKey: '', planErrors: [], saved: '',
  draft: null, joinCode: '', waitSince: {}, waitChoice: {}, listAt: 0, deal: { type: 'alleanza', weeks: 4, give: [], take: [], reform: '', payment: 0 }, expanded: {}, chart: { mode: 'share' }, dealFilter: 'tutte',
  rkScope: 'season', friends: null, fsearch: { q: '', users: [], hint: '' }, profiles: {}, cards: {}, me: null, challengeId: null,
  aims: {}, epoch: 0, rulesError: '', hub: null, queue: null, searchNews: [], pushOn: null, stats: null, ranking: null, tournaments: null, tournament: null, settings: null, blocks: [], activity: [], quick: [], quickFresh: null, chat: null, chats: null, reactions: null, gamesTab: 'aperte', gamesAll: false, reportDone: null, reportMessage: null, reportDraft: null, rematch: null, beatAt: 0, pollAt: 0, tform: { size: 4, name: '' }, waitSeconds: 45
};
// What the page keeps for ONE account (lists, friends, stats, the open match, the draft…): at an account change (sign-out, another account) all of it is dropped, the in-flight requests are forgotten and the answers
// still travelling are ignored (S.epoch).
export const FRESH = { loading: false, joinPreview: null, rules: null, rulesError: '', matches: [], open: [], match: null, plan: null, planKey: '', friends: null, hub: null, queue: null, searchNews: [], pushOn: null, stats: null, ranking: null, tournaments: null, tournament: null, tournamentCode: null, settings: null, blocks: [], activity: [], quick: [], quickFresh: null, chat: null, chats: null, reactions: null, gamesTab: 'aperte', gamesAll: false, reportTo: '', reportDone: null, reportMessage: null, reportDraft: null, rematch: null, profiles: {}, cards: {}, me: null, codeInfo: null, listAt: 0, view: 'home', joinCode: '', pendingJoin: null, pendingChallenge: null, status: undefined };
export const emptyPlan = () => ({ activities: [], respond: null, focus: null, slate: {}, appoint: null, contrast: null, court: [], reform: false, fee: null, govt: null, program: null });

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

// ---------- the plan of the week (local cost; the server checks everything again) ----------
export const WEEK_DAYS = 6;
export function planCost(match, plan) {
  const options = match.options, total = { ap: 0, funds: 0, treasury: 0, capital: 0 };
  if (!options || !plan) return total;
  const add = c => { for (const k of Object.keys(total)) total[k] += c?.[k] ?? 0; };
  for (const item of plan.activities) add(options.activities.find(a => a.id === item.id)?.cost);
  if (plan.respond && options.event) add(options.event.responses.find(r => r.id === plan.respond.responseId)?.cost);
  for (const [tid, id] of Object.entries(plan.slate)) { const pick = options.slate[tid]?.find(c => c.id === id); if (pick && match.game.me.slate[tid]?.id !== pick.id) total.treasury += pick.cost; }
  if (plan.program && options.program) add(options.program.cost);
  if (plan.appoint && match.game.me.staff[plan.appoint.role]?.id !== plan.appoint.candidateId) { total.treasury += options.staffCost.treasury; total.capital += options.staffCost.capital; }
  if (plan.contrast) { total.ap += 1; total.treasury += options.contrastCost; }
  total.ap += plan.court.length; total.capital += plan.court.length;
  if (plan.reform) { total.ap += 2; total.capital += 3; }
  const gov = match.game.govt; if (plan.govt && gov) { if (plan.govt.program && !gov.program) { total.ap += gov.limits.program.ap; total.capital += gov.limits.program.capital; } if (plan.govt.nominate) { total.ap += gov.limits.nominate.ap; total.capital += gov.limits.nominate.capital; } }
  return total;
}
export function planOver(m) {
  if (!m.options || !m.game) return false;
  const cost = planCost(m, S.plan), res = m.game.me.res;
  return cost.ap > WEEK_DAYS || cost.funds > res.funds || cost.treasury > res.treasury || cost.capital > res.capital;
}
export const planCount = plan => !plan ? 0 : plan.activities.length + (plan.respond ? 1 : 0) + (plan.focus ? 1 : 0) + plan.court.length + (plan.reform ? 1 : 0) + (plan.contrast ? 1 : 0) + (plan.appoint ? 1 : 0) + Object.keys(plan.slate ?? {}).length + (plan.govt?.program ? 1 : 0) + (plan.govt?.nominate ? 1 : 0) + (plan.fee != null ? 1 : 0) + (plan.program ? 1 : 0);
export const planState = m => {
  if (m.turn.confirmed) return m.turn.opponentConfirmed ? ['Entrambi confermati: la settimana si risolve', 'good'] : ['Confermato · in attesa dell’avversario', 'good'];
  if (/^Salvataggio/.test(S.saved ?? '')) return ['Bozza in salvataggio…', 'warn'];
  return planCount(S.plan) ? ['Bozza salvata · non ancora confermata', 'warn'] : ['Nessuna decisione ancora', 'neutral'];
};
export const dealTerms = () => { const D = S.deal; return { weeks: D.weeks, give: D.give, take: D.take, reform: D.reform || S.match?.game?.objective?.reform?.id || S.rules.reforms[0].id, payment: Number(D.payment) || 0 }; };
export const histOf = m => m.game.poll.history.filter(h => h.week >= 0);
