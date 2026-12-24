// THE PUBLIC CARD OF A CAREER IN A MATCH: what the other players may read of it. Everything here is something the country of the simulation would know (offices, polls, votes, laws): never the money, the diary, the
// plans, the talks, the notes or the private life. Built by the server from its own copy of the career.
import { careerFacts } from './legacy-engine.js?v=20261224-13';
import { nationalShares } from './world-engine.js?v=20261224-13';
import { promisesOf } from './program-engine.js?v=20261224-13';
import { late } from './late-engines.js?v=20261224-13';
import { powerProfile } from './powers.js?v=20261224-13';
const r1 = value => Math.round(Number(value) * 10) / 10;
export function publicCard(state) {
  const facts = careerFacts(state), game = state.game, power = powerProfile(state), own = state.world?.parties?.find(item => item.isPlayer) ?? null, shares = state.world ? nationalShares(state.world) : null;
  const player = state.dataset.politicians.find(item => item.id === state.career.playerId) ?? {}, held = state.dataset.offices.filter(item => item.politicianId === state.career.playerId && !item.endDate);
  const share = own && shares ? shares.find(item => item.partyId === own.id)?.share : null;
  const promises = promisesOf(game), record = state.dataset.parties.find(item => item.id === state.career.partyId), history = state.career.electionHistory ?? [], mandates = state.game?.record ?? {};
  return {
    week: facts.weeks, date: state.clock.currentDate, ended: game?.status === 'ended' ? game.endReason ?? 'conclusa' : null,
    leader: { name: facts.name, gender: player.gender ?? null, avatar: player.avatar ?? null }, role: held.filter(item => item.level !== 'partito').at(-1)?.title ?? facts.party?.rankTitle ?? 'Cittadino', power: power.level, powerLabel: power.label,
    office: facts.peak, offices: facts.distinctOffices, held: held.map(item => ({ title: item.title, institution: item.institution ?? null, since: item.startDate ?? null })).slice(-6),
    party: game?.party && own ? { id: own.id, name: own.officialName ?? own.label, abbr: own.abbreviation ?? null, color: own.color, position: own.position ?? null, governing: Boolean(own.governing) } : null,
    poll: Number.isFinite(share) ? r1(share) : 0, partyRank: facts.party?.rank ?? 0, partySupport: r1(game?.party?.support ?? 0), committees: game?.party?.org?.committees?.length ?? 0,
    stats: Object.fromEntries(['popularity', 'reputation', 'influence', 'notoriety', 'experience'].map(key => [key, r1(facts.stats[key])])),
    wins: facts.mandates, campaigns: facts.campaigns, laws: facts.laws, objectives: facts.objectives, promises: promises.filter(item => item.status === 'mantenuta').length + (mandates.ambitions?.kept ?? 0), broken: facts.ambitions.broken + promises.filter(item => item.status === 'non-mantenuta').length,
    program: [...new Set([...(record?.program ?? []), ...promises.map(item => item.area).filter(Boolean)])].slice(0, 10), scandals: facts.scandals, setbacks: facts.setbacks, premier: Boolean(power.premier), president: Boolean(power.president),
    lastVote: history.length ? { label: history.at(-1).electionType, percent: r1(history.at(-1).percent ?? 0), won: Boolean(history.at(-1).personalMandate) } : null,
    social: late.social().publicSocial(state, { mate: true }),
    regime: state.regime ? { form: state.regime.form ?? null, ended: Boolean(state.regime.ended) } : null
  };
}
