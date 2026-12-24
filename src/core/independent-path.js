// The road of who has no party, read from the state (nothing is decided here): what can be done now, what opens later and why, the preparation in progress and a few optional goals. One model for the
// Home, the Career page and the Party page. The rules are the ones of candidacy-routes.js (how one stands), career-engine.js (the calendar) and party-ops-engine.js (the price of founding a party).
import { ROUTES, missingOf, requirementsOf, routesFor } from './candidacy-routes.js?v=20261224-11';
import { upcomingElections } from './career-engine.js?v=20261224-11';
import { OP_COSTS } from './party-ops-engine.js?v=20261224-11';
import { electoralModeOf, formOf, partyRoleBlock } from './game-modes.js?v=20261224-11';

const weeksBetween = (from, to) => Math.max(0, Math.ceil((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 6048e5));
const share = (have, need) => need > 0 ? Math.min(1, have / need) : 1;
// How far the preparation is, 0–100: every requirement weighs the same.
export function prepProgress(prep) {
  const need = prep ? requirementsOf(prep.route, prep.electionType, prep.band) : null;
  if (!need) return 0;
  const parts = [...(need.committee ? [prep.committee ? 1 : 0] : []), share(prep.volunteers, need.volunteers), ...(need.signatures ? [share(prep.signatures, need.signatures)] : []), share(prep.raised, need.funds), ...(need.deal ? [prep.deal?.status === 'accettato' ? 1 : 0] : [])];
  return Math.round(parts.reduce((sum, value) => sum + value, 0) / parts.length * (prep.filed ? 100 : 95));
}
export function independentPath(state) {
  const game = state?.game;
  if (!game || game.party || game.status === 'ended' || game.flags?.president || state.career?.status === 'demo' || partyRoleBlock(state) || electoralModeOf(formOf(state)) !== 'libere') return null;
  const today = state.clock.currentDate;
  const votes = upcomingElections(game).filter(item => item.status !== 'missed').slice(0, 5).map(item => {
    const routes = routesFor({ electionType: item.type, band: 'any' });
    return { id: item.id, type: item.type, label: item.label, status: item.status, opensIn: item.status === 'upcoming' ? weeksBetween(today, item.windowOpensAt) : 0, windowOpensAt: item.windowOpensAt, electionDate: item.electionDate, open: routes.filter(route => route.available).map(route => route.id), closed: routes.filter(route => !route.available).map(route => ({ id: route.id, reason: route.reason })) };
  });
  const prep = game.candidacyPrep ?? null, target = prep ? votes.find(item => item.id === prep.electionId) ?? votes.find(item => item.type === prep.electionType) ?? null : null;
  const work = prep ? { route: prep.route, label: ROUTES[prep.route].label, type: prep.electionType, election: target?.label ?? null, electionId: target?.id ?? null, opensIn: target?.opensIn ?? null, isOpen: target?.status === 'open', progress: prepProgress(prep), missing: missingOf(prep), filed: Boolean(prep.filed), volunteers: prep.volunteers, supporters: prep.supporters, signatures: prep.signatures, raised: prep.raised } : null;
  const nearest = ids => votes.find(item => item.open.some(id => ids.includes(id))) ?? null;
  const funds = Math.round(game.resources?.funds ?? 0), capital = Math.round(game.resources?.politicalCapital ?? 0);
  const foundOk = funds >= (OP_COSTS.found.funds ?? 0) && capital >= (OP_COSTS.found.capital ?? 0);
  const road = (id, vote) => ({ id, vote: vote ? { id: vote.id, type: vote.type, label: vote.label, opensIn: vote.opensIn, isOpen: vote.status === 'open' } : null, chosen: Boolean(work) && (id === 'persona' ? work.route === 'indipendente' : id === 'lista' ? ['lista-civica', 'movimento', 'alleanza'].includes(work.route) : false) });
  const mandates = (state.career?.electionHistory ?? []).filter(item => item.personalMandate).length;
  const base = game.candidacyBase ?? {};
  return {
    work, votes, base,
    roads: [road('persona', nearest(['indipendente'])), road('lista', nearest(['lista-civica', 'movimento', 'alleanza'])), { id: 'partito', vote: null, chosen: false, found: { ok: foundOk, funds: OP_COSTS.found.funds ?? 0, capital: OP_COSTS.found.capital ?? 0, haveFunds: funds, haveCapital: capital } }],
    goals: [
      { id: 'comitato', label: 'Costituisci un comitato attorno a te', done: Boolean(prep?.committee) || mandates > 0 },
      { id: 'rete', label: 'Trova 20 sostenitori sul territorio', done: Math.max(prep?.supporters ?? 0, base.supporters ?? 0) >= 20 || mandates > 0 },
      { id: 'candidatura', label: 'Presenta una candidatura senza tessera', done: Boolean(prep?.filed) || Boolean(game.flags?.stoodAlone) },
      { id: 'mandato', label: 'Ottieni un mandato da indipendente o con una tua lista', done: Boolean(game.flags?.wonAlone) }
    ]
  };
}
