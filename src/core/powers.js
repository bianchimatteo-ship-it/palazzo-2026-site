// POTERI E IMPEGNI — what the player may PROMISE, ANNOUNCE, FUND or ORDER, from the offices actually held (never from a label).
// One place, pure (no store, no UI): the activity scenes, the programme promises, the citizen requests, the agenda of commitments and the
// tests all ask it. The engines enforce it themselves, so a forbidden commitment fails even when it is asked through a direct call.
//
// Levels (the most powerful office decides; the others add areas of competence):
//   cittadino, militante, dirigente, segretario, opposizione-locale, maggioranza-locale, assessore, assessore-delega, capo-esecutivo,
//   parlamentare-opposizione, parlamentare-maggioranza, ministro, premier, presidente-repubblica, eurodeputato.
import { playerRoles } from './roles.js?v=20261224-12';
import { localAreas } from './local-engine.js?v=20261224-12';
import { playerInMajority, activeMinisters } from './parliament-engine.js?v=20261224-12';
import { POLICY_AREAS } from '../data/simulation/policy-rules.js?v=20261224-12';
import { LEVEL_LABELS } from './powers-rules.js?v=20261224-12';
export * from './powers-rules.js?v=20261224-12';

const AREA_IDS = Object.freeze(POLICY_AREAS.map(item => item.id));
const portfolioAreas = portfolio => POLICY_AREAS.filter(item => item.portfolio && item.portfolio === portfolio).map(item => item.id);
const unique = list => [...new Set(list)];
const governing = parliament => ['active', 'crisis'].includes(parliament?.government?.status);

// The profile of what the player can do. `areas` are the policy areas on which an executive of the player is competent:
// the whole of the competences of the entity for the head of an executive; the areas of the delegation for an assessore; the portfolio for a minister; every area for the Prime Minister.
export function powerProfile(state) {
  const roles = playerRoles(state);
  const ids = new Set(roles.roles.map(item => item[0]));
  const parliament = state.parliament ?? null;
  const institutions = (state.local?.institutions ?? []).filter(item => item.status === 'active');
  const national = governing(parliament);
  const heads = institutions.filter(item => item.kind !== 'europa' && item.executive?.leader === 'player');
  const delegated = institutions.filter(item => item.playerDelega && item.executive?.leader !== 'player');
  const seatNational = Boolean(parliament?.player?.groupId);
  const premier = ids.has('premier');
  const minister = ids.has('ministro') || ids.has('vicepremier');
  const sub = ids.has('sottosegretario');
  const majorityNational = seatNational && (playerInMajority(parliament) || premier);
  const localMajority = institutions.some(item => item.kind !== 'europa' && (item.playerInMajority === true || item.side === 'maggioranza' || item.playerSide === 'maggioranza'));
  const mep = institutions.some(item => item.kind === 'europa');
  const president = ids.has('presidente');
  const secretary = ids.has('segretario') || ids.has('fondatore');
  const party = Boolean(state.game?.party);
  const dirigente = ['direzione', 'dirigente'].some(id => ids.has(id));

  const portfolio = national ? activeMinisters(parliament.government).find(item => item.playerAppointed)?.portfolio ?? null : null;
  const ministerAreas = premier ? AREA_IDS : portfolio ? portfolioAreas(portfolio) : [];
  const headAreas = unique(heads.flatMap(item => localAreas(item.kind)));
  const delegAreas = unique(delegated.flatMap(item => (item.playerDelega?.areas ?? []).filter(area => localAreas(item.kind).includes(area))));
  const territories = institutions.map(item => ({ id: item.id, kind: item.kind, name: item.name, head: item.executive?.leader === 'player', delegation: item.playerDelega?.portfolio ?? null, areas: item.executive?.leader === 'player' ? localAreas(item.kind) : (item.playerDelega?.areas ?? []) }));

  let level = 'cittadino';
  if (president) level = 'presidente-repubblica';
  else if (premier) level = 'premier';
  else if (minister) level = 'ministro';
  else if (heads.length) level = 'capo-esecutivo';
  else if (delegated.length) level = 'assessore-delega';
  else if (ids.has('assessore')) level = 'assessore';
  else if (seatNational) level = majorityNational ? 'parlamentare-maggioranza' : 'parlamentare-opposizione';
  else if (mep) level = 'eurodeputato';
  else if (institutions.length) level = localMajority ? 'maggioranza-locale' : 'opposizione-locale';
  else if (secretary) level = 'segretario';
  else if (dirigente) level = 'dirigente';
  else if (party) level = 'militante';

  const executiveAreas = unique([...headAreas, ...delegAreas, ...ministerAreas]);
  const executive = Boolean(heads.length || delegated.length || ids.has('assessore') || minister || premier || sub);
  const seat = Boolean(seatNational || institutions.length);
  return {
    level, label: LEVEL_LABELS[level], executive, executiveAreas, seat, party, secretary, majority: Boolean(majorityNational || localMajority || heads.length),
    national, premier, minister, president, mep, territories,
    // an assessore without a delegation sits in the executive but has no area of its own: it cannot announce or order on its own
    voice: true
  };
}

