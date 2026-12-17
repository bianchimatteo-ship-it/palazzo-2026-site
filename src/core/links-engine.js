// The links between the engines: what one system does to the others, every week, with the cause written down. The engines keep their own state; this module only
// reads what happened (a law judged, a rival with a grudge, a regime that loses its footing, a government in crisis) and returns the effects on the OTHER systems
// plus one line per chain («La legge X non ha funzionato → sondaggi del partito −0,5, stabilità del Governo −2»), kept in state.links so the player reads why a number
// moved. Pure function of the state: no randomness, nothing hidden; the store applies the patch.
import { INDICATORS } from '../data/simulation/society-rules.js?v=20261217-10';
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;
const signed = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${String(Math.abs(round1(value))).replace('.', ',')}`;
export const LINKS_KEPT = 40;

// state: the store state after the weekly engines; verdicts: the laws judged this week (law-cycle-engine); week, date: the closing week
export function weeklyLinks(state, { verdicts = [], week, date } = {}) {
  const chains = [];
  const fx = { partyPoll: 0, partySupport: 0, cohesion: 0, stability: 0, trust: 0, legitimacy: 0, regime: {}, bond: {}, grievance: {} };
  const gov = state.parliament?.government;
  const governing = gov && ['active', 'crisis'].includes(gov.status);
  const people = state.people?.people ?? [];
  const add = (source, target, text, tone = 'neutral') => chains.push({ week, date, source, target, text, tone });

  // 1. a law judged: the result reaches the party (polls), the Government (stability) and the people who backed or opposed it
  for (const law of verdicts) {
    const verdict = law.outcome?.verdict;
    if (!verdict) continue;
    const mine = Boolean(law.player);
    const sign = verdict === 'riuscita' ? 1 : verdict === 'fallita' ? -1 : 0;
    if (!sign) { add('leggi', 'paese', `«${law.title}»: risultati misti, nessun effetto politico netto.`); continue; }
    const poll = mine ? 0.5 * sign : 0.15 * sign, stability = governing ? 2 * sign : 0;
    fx.partyPoll += poll; fx.stability += stability;
    // the allies remember a law that worked, the rivals a law that failed
    for (const person of people) {
      if (sign > 0 && ['alleato', 'mentore'].includes(person.role)) fx.bond[person.id] = (fx.bond[person.id] ?? 0) + (mine ? 3 : 1);
      if (sign < 0 && person.role === 'rivale') fx.grievance[person.id] = (fx.grievance[person.id] ?? 0) - 2;
    }
    add('leggi', 'partito', `«${law.title}» ${sign > 0 ? 'ha funzionato' : 'non ha dato i risultati sperati'} → sondaggi del tuo partito ${signed(poll)}${stability ? `, stabilità del Governo ${signed(stability)}` : ''}${mine ? ', gli alleati lo ricordano' : ''}.`, sign > 0 ? 'good' : 'bad');
  }
  // 2. the people intervene: a rival with a strong grudge works against the majority, a close ally holds it together
  if (governing) {
    const rivals = people.filter(person => person.role === 'rivale' && (person.grievance ?? 0) >= 75 && person.status !== 'ritirato');
    const allies = people.filter(person => ['alleato', 'mentore'].includes(person.role) && (person.bond ?? 0) >= 72 && person.status !== 'ritirato');
    if (rivals.length) { const hit = -0.6 * Math.min(3, rivals.length); fx.stability += hit; add('persone', 'governo', `${rivals.map(person => person.name).slice(0, 2).join(' e ')} ${rivals.length > 1 ? 'lavorano' : 'lavora'} contro la maggioranza → stabilità del Governo ${signed(hit)}.`, 'bad'); }
    if (allies.length) { const help = 0.4 * Math.min(3, allies.length); fx.stability += help; add('persone', 'governo', `${allies.map(person => person.name).slice(0, 2).join(' e ')} ${allies.length > 1 ? 'tengono' : 'tiene'} unita la maggioranza → stabilità del Governo ${signed(help)}.`, 'good'); }
  }
  // the party: the bond of the party's people becomes cohesion, the grudges become friction
  if (state.game?.party?.org) {
    const bonded = people.filter(person => ['collega', 'dirigente', 'alleato'].includes(person.role) && (person.bond ?? 0) >= 70 && person.status !== 'ritirato').length;
    const angry = people.filter(person => ['collega', 'dirigente'].includes(person.role) && (person.grievance ?? 0) >= 65 && person.status !== 'ritirato').length;
    const delta = round1(0.3 * bonded - 0.5 * angry);
    if (Math.abs(delta) >= 0.3) { fx.cohesion += delta; add('persone', 'partito', `${delta > 0 ? `${bonded} dirigenti e colleghi vicini a te` : `${angry} dirigenti e colleghi con un conto aperto`} → coesione del partito ${signed(delta)}.`, delta > 0 ? 'good' : 'bad'); }
  }
  // 3. the regime: a regime that loses its footing drags the Government; repression costs trust in the society
  const regime = state.regime && !state.regime.ended ? state.regime : null;
  if (regime) {
    const m = regime.meters ?? {};
    if (governing && (m.stability ?? 50) < 30) { const hit = -1.5; fx.stability += hit; add('regime', 'governo', `Stabilità del regime a ${Math.round(m.stability)} → stabilità del Governo ${signed(hit)}.`, 'bad'); }
    if ((m.repression ?? 0) >= 60) { const hit = -0.4; fx.trust += hit; add('regime', 'societa', `Repressione a ${Math.round(m.repression)} → fiducia dei cittadini ${signed(hit)}: la calma di oggi prepara il risentimento.`, 'bad'); }
    if ((m.legitimacy ?? 50) >= 70 && (m.dissent ?? 50) <= 30) { const help = 0.3; fx.trust += help; add('regime', 'societa', `Un potere riconosciuto (legittimità ${Math.round(m.legitimacy)}) → fiducia dei cittadini ${signed(help)}.`, 'good'); }
  }
  // 4. a government crisis: the majority trembles, the party pays in the polls if it leads the Government
  if (gov?.status === 'crisis' && state.world?.playerPartyId) {
    const leads = gov.formedBy === 'player' || gov.premierPartyId === state.world.playerPartyId;
    if (leads) { fx.partyPoll -= 0.3; add('governo', 'partito', `Crisi di Governo aperta → sondaggi del tuo partito ${signed(-0.3)}.`, 'bad'); }
  }
  // 5. the parties and their politicians → the stability: the leader of a governing force who is hostile to a Government the player leads works against it; one who trusts the player holds it
  const leads = governing && (gov.formedBy === 'player' || gov.primeMinister === 'player');
  if (leads && state.world?.parties?.length && state.people?.figures?.length) {
    const governingParties = new Set((state.world.governing ?? state.world.parties.filter(item => item.governing).map(item => item.id)));
    for (const leader of state.people.figures.filter(item => item.status === 'attivo' && item.role === 'leader' && governingParties.has(item.partyId))) {
      const label = state.world.parties.find(item => item.id === leader.partyId)?.label ?? 'un partner';
      if (leader.bond <= 30 || leader.grievance >= 50) { fx.stability -= 1; add('partiti', 'governo', `${leader.name}, leader di ${label}, è ostile → stabilità del Governo ${signed(-1)}.`, 'bad'); }
      else if (leader.bond >= 70) { fx.stability += 0.5; add('partiti', 'governo', `${leader.name}, leader di ${label}, si fida di te → stabilità del Governo ${signed(0.5)}.`, 'good'); }
    }
  }
  // 6. the social groups → the public opinion: strong groups hostile to the player cost consent to the party, friendly ones bring it
  const groups = Object.entries(state.civic?.groups ?? {});
  if (groups.length && state.world?.playerPartyId) {
    const hostile = groups.filter(([, g]) => g.stance <= -30 && g.strength >= 55), friendly = groups.filter(([, g]) => g.stance >= 35 && g.strength >= 50);
    const delta = round1(0.06 * friendly.length - 0.08 * hostile.length);
    if (Math.abs(delta) >= 0.06) { fx.partyPoll += delta; add('societa', 'partito', `${hostile.length ? `${hostile.length} gruppi sociali ostili` : ''}${hostile.length && friendly.length ? ', ' : ''}${friendly.length ? `${friendly.length} gruppi vicini` : ''} → sondaggi del tuo partito ${signed(delta)}.`, delta > 0 ? 'good' : 'bad'); }
  }
  // 7. the media → the perception and the legitimacy: a press that is not free erodes the legitimacy of the institutions; a press that scrutinises a Government in trouble costs trust
  const media = state.civic?.media;
  if (media) {
    if ((media.freedom ?? 70) < 40) { fx.legitimacy -= 0.3; add('media', 'istituzioni', `Libertà di stampa a ${Math.round(media.freedom)} → legittimità delle istituzioni ${signed(-0.3)}.`, 'bad'); }
    if ((media.scrutiny ?? 50) >= 70 && governing && (gov.stability ?? 50) < 40) { fx.trust -= 0.2; add('media', 'societa', `Stampa molto attenta su un Governo fragile → fiducia dei cittadini ${signed(-0.2)}.`, 'bad'); }
  }
  // 8. the territory → the satisfaction: services in collapse in the player's region cost the party there (and in the national polls a little)
  const region = state.game?.place?.region, indicators = region ? state.society?.regions?.[region]?.indicators : null;
  if (indicators) {
    const worst = Object.entries(indicators).sort((a, b) => a[1] - b[1])[0];
    if (worst && worst[1] < 28) { fx.partyPoll -= 0.08; add('territorio', 'partito', `Servizi in crisi in ${region} (${(INDICATORS.find(item => item.id === worst[0])?.label ?? worst[0]).toLowerCase()} a ${Math.round(worst[1])}) → sondaggi del tuo partito ${signed(-0.08)}.`, 'bad'); }
  }
  // 9. the Government and its decisions → the budget, the services, the trust: a Government at the edge freezes the spending and the citizens notice
  if (governing && (gov.stability ?? 50) < 25) { fx.trust -= 0.25; add('governo', 'societa', `Governo sull’orlo della crisi (stabilità ${Math.round(gov.stability)}) → decisioni ferme, fiducia dei cittadini ${signed(-0.25)}.`, 'bad'); }
  // 10. the country → the regime: a discontented country feeds the dissent; the European money the Union suspended shrinks what pays the apparatus (its loyalty)
  const meters = state.regime?.meters;
  if (meters) {
    const satisfaction = state.society?.satisfaction ?? 50;
    if (satisfaction < 40) { fx.regime.dissent = (fx.regime.dissent ?? 0) + 0.4; add('societa', 'regime', `Paese scontento (soddisfazione ${Math.round(satisfaction)}) → dissenso ${signed(0.4)}.`, 'bad'); }
    if (Object.values(state.diplomacy?.eu?.programmes ?? {}).some(item => item.suspended)) { fx.regime.loyalty = (fx.regime.loyalty ?? 0) - 0.2; add('diplomazia', 'regime', `Fondi europei sospesi → meno risorse per l’apparato, fedeltà ${signed(-0.2)}.`, 'bad'); }
    if ((state.civic?.media?.freedom ?? 70) < 35) { fx.regime.legitimacy = (fx.regime.legitimacy ?? 0) - 0.2; add('media', 'regime', `Stampa imbavagliata → legittimità del regime ${signed(-0.2)} agli occhi del Paese.`, 'bad'); }
  }
  return { chains, fx };
}

// the patch on the other systems (applied by the store on a state it owns)
export function applyLinks(state, { chains, fx }, { addWorldEffects = null, date = null } = {}) {
  let next = state;
  if (fx.stability && next.parliament?.government && ['active', 'crisis'].includes(next.parliament.government.status)) next = { ...next, parliament: { ...next.parliament, government: { ...next.parliament.government, stability: clamp(Math.round((next.parliament.government.stability ?? 50) + fx.stability)) } } };
  if (fx.partyPoll && next.world?.playerPartyId && addWorldEffects) next = { ...next, world: addWorldEffects(next.world, [{ partyId: next.world.playerPartyId, delta: round1(fx.partyPoll), remaining: 4, cause: 'collegamenti', label: 'Conseguenze delle decisioni', unscaled: true }], date) };
  if (fx.cohesion && next.game?.party?.org) next = { ...next, game: { ...next.game, party: { ...next.game.party, org: { ...next.game.party.org, cohesion: clamp(round1((next.game.party.org.cohesion ?? 50) + fx.cohesion)) } } } };
  if (fx.trust && next.society) next = { ...next, society: { ...next.society, trust: clamp(round1((next.society.trust ?? 50) + fx.trust)) } };
  if (next.regime?.meters && Object.keys(fx.regime ?? {}).length) next = { ...next, regime: { ...next.regime, meters: Object.fromEntries(Object.entries(next.regime.meters).map(([key, value]) => [key, fx.regime[key] ? clamp(round1(value + fx.regime[key])) : value])) } };
  if (fx.legitimacy && next.radical) next = { ...next, radical: { ...next.radical, legitimacy: clamp(round1((next.radical.legitimacy ?? 60) + fx.legitimacy)) } };
  if ((Object.keys(fx.bond).length || Object.keys(fx.grievance).length) && next.people?.people) next = { ...next, people: { ...next.people, people: next.people.people.map(person => ({ ...person, bond: clamp(round1((person.bond ?? 50) + (fx.bond[person.id] ?? 0))), grievance: clamp(round1((person.grievance ?? 0) + (fx.grievance[person.id] ?? 0))) })) } };
  if (chains.length) next = { ...next, links: [...chains, ...(next.links ?? [])].slice(0, LINKS_KEPT) };
  return next;
}
