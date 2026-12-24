// THE POLITICANDO PASS: one season (dates, levels, prizes), the missions, where the experience (XP) comes from and how much, the repeatable bonus after level 30. The dates are in season-clock.js; the game and the Worker read the same tables.
// The Worker decides everything (worker-pass.js); PASS_CONFIG (a JSON variable) can change the numbers of XP and of the bonus without a new version, never the prizes already given.
// The amounts were calibrated with scripts/sim-pass.mjs (docs/qa/pass-simulazione.json): they are parameters of TEST, not approved prices.
import { SEASON_ONE, phaseOf, romeInstant } from './season-clock.js?v=20261224-1';
export const LEVELS = 30;
export const SEASON = Object.freeze({ id: 's1-istituzioni', number: 1, title: 'La vita delle Istituzioni', text: 'Dall’apertura dell’anno politico al lavoro in Aula: sessanta giorni di cerimonie, territorio e servizio pubblico.', startsAt: SEASON_ONE.startsAt, days: SEASON_ONE.days });

const F = amount => ({ type: 'funds', amount }), T = amount => ({ type: 'treasury', amount }), C = amount => ({ type: 'capital', amount }), P = amount => ({ type: 'prep', amount });
const row = (level, name, extra) => Object.freeze({ level, name, ...extra });
// Free: 15 prizes at the even levels. `voucher`: goes to the deposit of the account; `items`: permanent, on the profile or in the wardrobe; `chest`: a chest of data/chests.js, opened from the
// deposit (`holds`: what is certainly inside).
export const FREE = Object.freeze([
  row(2, 'Fondi', { voucher: F(750) }), row(4, 'Capitale politico', { voucher: C(4) }), row(6, 'Preparazione elettorale', { voucher: P(4) }), row(8, 'Fondi', { voucher: F(1000) }), row(10, 'Fondi', { voucher: F(1500) }),
  row(12, 'Titolo «Impegno Civico» e reazione «Stretta di mano»', { items: ['title-impegno-civico', 'react-stretta'] }), row(14, 'Tesoreria del partito', { voucher: T(1250) }), row(16, 'Capitale politico', { voucher: C(6) }), row(18, 'Cassa Argento e preparazione elettorale', { voucher: P(6), chest: 'argento' }),
  row(20, 'Fondi', { voucher: F(1500) }), row(22, 'Cornice «Territorio» e reazione «Buona idea»', { items: ['frame-territorio', 'react-idea'] }), row(24, 'Tesoreria del partito', { voucher: T(1500) }), row(26, 'Preparazione elettorale', { voucher: P(8) }), row(28, 'Cassa Argento', { chest: 'argento' }),
  row(30, 'Trofeo e titolo «Prima Legislatura»', { items: ['trophy-prima-legislatura', 'title-prima-legislatura'], top: true })
]);
// Premium: 30 prizes, one for each level, on top of the free ones. The chests are two on the free track (levels 18 and 28, silver) and three on this one (level 18 silver, 24 and 28 Tricolore, with two different collections): a chest
// can share its level with the voucher or the object that was there before it.
export const PREMIUM = Object.freeze([
  row(1, 'Cornice animata «Aula»', { items: ['frame-aula'] }), row(2, 'Fondi', { voucher: F(1000) }),
  row(3, 'Completo «Rappresentanza»', { items: ['avatar-outfit-rappresentanza', 'avatar-trousers-rappresentanza', 'avatar-shoes-rappresentanza'] }), row(4, 'Capitale politico', { voucher: C(10) }),
  row(5, 'Distintivo e sfondo «Servizio Pubblico»', { items: ['badge-servizio-pubblico', 'card-servizio-pubblico'] }), row(6, 'Fondi', { voucher: F(3750) }),
  row(7, 'Ambiente «Sala del Consiglio»', { items: ['room-sala-consiglio'] }), row(8, 'Preparazione elettorale', { voucher: P(10) }),
  row(9, 'Accessori «Rappresentanza»', { items: ['avatar-accessory-fascia-rappresentanza', 'avatar-wrist-gemelli-rappresentanza'] }), row(10, 'Completo «Cerimoniale»', { items: ['avatar-outfit-cerimoniale', 'avatar-trousers-cerimoniale', 'avatar-shoes-cerimoniale'], top: true }),
  row(11, 'Animazione «Ingresso in Aula»', { items: ['intro-aula'] }), row(12, 'Sfondo «Palazzo»', { items: ['card-palazzo'] }), row(13, 'Capitale politico', { voucher: C(12) }), row(14, 'Cornice animata «Istituzioni» e reazione «Campanella»', { items: ['frame-istituzioni', 'react-campanella'] }),
  row(15, 'Completo «Alta Corte»', { items: ['avatar-outfit-alta-corte', 'avatar-trousers-alta-corte'] }), row(16, 'Copricapo «Tocco d’onore»', { items: ['avatar-headwear-tocco-onore'] }),
  row(17, 'Titolo e distintivo «Presidente di Commissione»', { items: ['title-presidente-commissione', 'badge-presidente-commissione'] }), row(18, 'Cassa Argento e preparazione elettorale', { voucher: P(15), chest: 'argento' }),
  row(19, 'Stile «Cerimoniale di notte»', { items: ['avatar-outfit-cerimoniale-notte'] }), row(20, 'Collezione «Sala delle Istituzioni»', { items: ['room-sala-istituzioni', 'card-sala-istituzioni', 'title-custode-istituzioni'], top: true }),
  row(21, 'Tesoreria del partito', { voucher: T(2000) }), row(22, 'Sfondo animato «Drappo tricolore» e reazione «Ovazione»', { items: ['card-tricolore', 'react-ovazione'] }), row(23, 'Capitale politico', { voucher: C(15) }), row(24, 'Cassa Tricolore «Picchetto d’onore» e vittoria «Notte elettorale»', { items: ['win-notte-elettorale'], chest: 'tricolore', edition: 'picchetto', holds: ['frame-cordone', 'room-cortile-onore', 'intro-picchetto'], top: true }),
  row(25, 'Completo «Abito di rappresentanza»', { items: ['avatar-outfit-abito-rappresentanza', 'avatar-trousers-abito-rappresentanza'] }), row(26, 'Fondi', { voucher: F(10000) }), row(27, 'Tesoreria del partito', { voucher: T(7500) }),
  row(28, 'Cassa Tricolore: collezione «Onori»', { chest: 'tricolore', edition: 'onori', holds: ['avatar-accessory-collare-onore', 'avatar-headwear-basco-istituzionale', 'avatar-wrist-cronografo-aula'], top: true }), row(29, 'Preparazione elettorale', { voucher: P(5) }),
  row(30, 'Look «Legislatura» con stile oro, festa e 30 giorni di Ad-Free', { items: ['avatar-outfit-legislatura', 'avatar-trousers-legislatura', 'avatar-shoes-legislatura', 'avatar-outfit-legislatura-oro', 'win-legislatura'], adFreeDays: 30, top: true })
]);
export const TRACKS = Object.freeze({ free: FREE, premium: PREMIUM });
export const rewardAt = (track, level) => TRACKS[track]?.find(item => item.level === level) ?? null;
// Everything the season can give, once each (what the shop must never sell and the free player must never find open).
export const chestLevels = track => TRACKS[track].filter(item => item.chest);
export const seasonItems = track => TRACKS[track].flatMap(item => [...(item.items ?? []), ...(item.holds ?? [])]);

// ---------- the numbers ----------
export const XP = Object.freeze({
  perLevel: 100, minutesPerXp: 2, playCapDay: 30,        // 1 XP every two valid minutes in the foreground, at most 60 minutes a day
  daily: 15, dailyMax: 2, weekly: 55, weeklyMax: 3, goal: 100, video: 50, videoMaxDay: 2, tier: 10, tierMax: 50,
  events: { winLocal: 40, winMid: 50, winNational: 60, majority: 25, law: 10, term: 30 }, eventsMax: 500,
  bonusEvery: 250, bonus: { type: 'funds', amount: 500 }
});
export function configOf(text) {
  let custom = null; try { custom = JSON.parse(text ?? 'null'); } catch { custom = null; }
  if (!custom || typeof custom !== 'object') return XP;
  const n = (key, min, max) => (Number.isFinite(custom[key]) && custom[key] >= min && custom[key] <= max ? custom[key] : XP[key]);
  return Object.freeze({ ...XP, perLevel: n('perLevel', 10, 1000), minutesPerXp: n('minutesPerXp', 1, 60), playCapDay: n('playCapDay', 0, 500), daily: n('daily', 0, 200), dailyMax: n('dailyMax', 0, 3), weekly: n('weekly', 0, 500), weeklyMax: n('weeklyMax', 0, 5), goal: n('goal', 0, 1000), video: n('video', 0, 200), videoMaxDay: n('videoMaxDay', 0, 2), tier: n('tier', 0, 100), tierMax: n('tierMax', 0, 1000), eventsMax: n('eventsMax', 0, 3000), bonusEvery: n('bonusEvery', 50, 5000) });
}
export const levelOf = (xp, perLevel = XP.perLevel) => Math.max(0, Math.min(LEVELS, Math.floor(xp / perLevel)));
// After level 30: every threshold is one more instance of the same prize; what is left over is kept, nothing passes to the next season.
export function bonusOf(xp, claimed = 0, cfg = XP) { const over = Math.max(0, xp - LEVELS * cfg.perLevel), reached = Math.floor(over / cfg.bonusEvery); return { over, reached, claimed, ready: Math.max(0, reached - claimed), into: over % cfg.bonusEvery, every: cfg.bonusEvery }; }

// ---------- the missions ----------
// `need` of `metric` (the facts of data/achievements.js, measured by the Worker on the careers saved online; `minutes` = valid minutes of play, `mp` = finished Multiplayer matches). `roles`: another condition for who holds that office,
// worth the same; nobody is asked for an office, a party, an ideology or a paid mode. What a career does counts for the condition of ITS role.
const M = (id, metric, need, text, roles = null) => Object.freeze({ id, metric, need, text, roles });
const alt = (metric, need, text) => Object.freeze({ metric, need, text });
export const DAILY_POOL = Object.freeze([
  M('d-tempo', 'minutes', 12, 'Gioca per # minuti'),
  M('d-settimane', 'weeks', 2, 'Porta avanti la carriera di # settimane'),
  M('d-decisioni', 'decisions', 2, 'Prendi # decisioni di persona', { ministro: alt('decisions', 2, 'Prendi # decisioni per il tuo ministero') }),
  M('d-equilibrio', 'weeks', 3, 'Chiudi # settimane di gioco', { sindaco: alt('weeks', 3, 'Amministra per # settimane la tua città') }),
  M('d-lavoro', 'decisions', 1, 'Prendi una decisione su un fatto del giorno', { consigliere: alt('assemblyVotes', 1, 'Esprimi un voto in consiglio'), parlamentare: alt('assemblyVotes', 1, 'Esprimi un voto in Aula'), sindaco: alt('assemblyVotes', 1, 'Esprimi un voto in consiglio') })
]);
export const WEEKLY_POOL = Object.freeze([
  M('s-settimane', 'weeks', 8, 'Porta avanti la carriera di # settimane'),
  M('s-tempo', 'minutes', 60, 'Gioca per # minuti'),
  M('s-decisioni', 'decisions', 6, 'Prendi # decisioni di persona'),
  M('s-atti', 'weeks', 10, 'Completa # settimane di gioco', { consigliere: alt('proposals', 1, 'Presenta una proposta in consiglio'), sindaco: alt('works', 1, 'Porta a termine un’opera pubblica'), parlamentare: alt('proposals', 1, 'Presenta una proposta di legge'), ministro: alt('approved', 1, 'Fai approvare una tua proposta'), amministratore: alt('approved', 1, 'Fai approvare un atto del tuo ente'), segretario: alt('sections', 1, 'Apri una nuova sede del partito') }),
  M('s-aula', 'decisions', 5, 'Prendi # decisioni sui fatti della settimana', { consigliere: alt('assemblyVotes', 4, 'Esprimi # voti in consiglio'), parlamentare: alt('assemblyVotes', 5, 'Esprimi # voti in Aula'), sindaco: alt('assemblyVotes', 3, 'Esprimi # voti in consiglio'), ministro: alt('executiveWeeks', 6, 'Guida il ministero per # settimane'), amministratore: alt('executiveWeeks', 6, 'Governa l’ente per # settimane') }),
  M('s-sfida', 'weeks', 9, 'Avanza di # settimane in una carriera'),
  M('s-territorio', 'decisions', 7, 'Prendi # decisioni nel corso della carriera', { segretario: alt('weeks', 8, 'Guida il partito per # settimane') })
]);
export const GOALS = Object.freeze([
  M('g-cammino', 'weeks', 60, 'Porta avanti le tue carriere di # settimane'),
  M('g-urne', 'campaigns', 2, 'Affronta # campagne elettorali'),
  M('g-istituzioni', 'decisions', 40, 'Prendi # decisioni di persona', { consigliere: alt('assemblyVotes', 25, 'Esprimi # voti in consiglio'), parlamentare: alt('assemblyVotes', 25, 'Esprimi # voti in Aula'), sindaco: alt('executiveWeeks', 40, 'Amministra per # settimane'), ministro: alt('executiveWeeks', 40, 'Governa per # settimane') }),
  M('g-costanza', 'missions', 12, 'Completa # missioni settimanali')
]);
export const ROLES = Object.freeze({ sindaco: 'Sindaco', consigliere: 'Consigliere', parlamentare: 'Parlamentare', ministro: 'Ministro', segretario: 'Segretario di partito', amministratore: 'Amministratore locale' });
// The family of an office for the missions, from its title (data/rewards-center.js careerFactsOf) and the lead of a party.
export function roleFamily(facts) {
  const title = String(facts?.office ?? '').toLowerCase();
  if (/ministr|presidente del consiglio|sottosegretari/.test(title)) return 'ministro';
  if (/deputat|senator|eurodeputat|parlament/.test(title)) return 'parlamentare';
  if (/sindac/.test(title)) return 'sindaco';
  if (/assessor|presidente (di|della|del) (regione|provincia|municipio)|commissari/.test(title)) return 'amministratore';
  if (/consiglier/.test(title)) return 'consigliere';
  return facts?.role === 'partito' ? 'segretario' : null;
}
export const conditionFor = (mission, family) => mission.roles?.[family] ?? mission;
// The missions of a day or a week: the same for everybody, never the same three two days in a row. The first two are common, so that nobody waits for an office.
const seedOf = text => [...String(text)].reduce((n, c) => (Math.imul(n, 33) + c.charCodeAt(0)) >>> 0, 5381);
export function dailyMissions(seasonId, day) {
  const seed = seedOf(`${seasonId}|${day}`), rest = DAILY_POOL.slice(2);
  return [DAILY_POOL[seed % 2], rest[seed % rest.length], rest[(seed + 1) % rest.length]].map(item => ({ ...item, key: `${day}:${item.id}`, kind: 'giornaliera', scope: day }));
}
export function weeklyMissions(seasonId, week) {
  const start = week % 2, extra = WEEKLY_POOL.slice(5);
  return [...WEEKLY_POOL.slice(0, 3 + 1), start ? WEEKLY_POOL[4] : extra[(week >> 1) % extra.length]].map(item => ({ ...item, key: `w${week}:${item.id}`, kind: 'settimanale', scope: `w${week}` }));
}
export const seasonGoals = () => GOALS.map(item => ({ ...item, key: `g:${item.id}`, kind: 'stagionale', scope: 'g' }));

// ---------- the calendar (UTC inside, Europe/Rome for whoever reads) ----------
const DAY = 86_400_000;
export function seasonNow(now = Date.now(), { startsAt = SEASON.startsAt, days = SEASON.days } = {}) {
  // the last day is counted on the calendar of Rome, so that the season closes at the hour it opened at even across the change of the clocks
  const start = Date.parse(startsAt), end = startsAt === SEASON.startsAt ? romeInstant(SEASON_ONE.year, SEASON_ONE.month, SEASON_ONE.day + days) : start + days * DAY;
  return { id: SEASON.id, number: SEASON.number, title: SEASON.title, startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(), days, state: phaseOf(now, { startsAt: start, endsAt: end }), day: Math.max(0, Math.min(days - 1, Math.floor((now - start) / DAY))), week: Math.max(0, Math.min(Math.ceil(days / 7) - 1, Math.floor((now - start) / (7 * DAY)))) };
}
