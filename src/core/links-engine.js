// The links between the engines: what one system does to the others, every week, with the cause written down. The engines keep their own state; this module only
// reads what happened (a law judged, a rival with a grudge, a regime that loses its footing, a government in crisis) and returns the effects on the OTHER systems
// plus one line per chain («La legge X non ha funzionato → sondaggi del partito −0,5, stabilità del Governo −2»), kept in state.links so the player reads why a number
// moved. Pure function of the state: no randomness, nothing hidden; the store applies the patch.
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;
const signed = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${String(Math.abs(round1(value))).replace('.', ',')}`;
export const LINKS_KEPT = 40;

// state: the store state after the weekly engines; verdicts: the laws judged this week (law-cycle-engine); week, date: the closing week
export function weeklyLinks(state, { verdicts = [], week, date } = {}) {
  const chains = [];
  const fx = { partyPoll: 0, partySupport: 0, cohesion: 0, stability: 0, trust: 0, legitimacy: 0, bond: {}, grievance: {} };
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
  return { chains, fx };
}

// the patch on the other systems (applied by the store on a state it owns)
export function applyLinks(state, { chains, fx }, { addWorldEffects = null, date = null } = {}) {
  let next = state;
  if (fx.stability && next.parliament?.government && ['active', 'crisis'].includes(next.parliament.government.status)) next = { ...next, parliament: { ...next.parliament, government: { ...next.parliament.government, stability: clamp(Math.round((next.parliament.government.stability ?? 50) + fx.stability)) } } };
  if (fx.partyPoll && next.world?.playerPartyId && addWorldEffects) next = { ...next, world: addWorldEffects(next.world, [{ partyId: next.world.playerPartyId, delta: round1(fx.partyPoll), remaining: 4, cause: 'collegamenti', label: 'Conseguenze delle decisioni', unscaled: true }], date) };
  if (fx.cohesion && next.game?.party?.org) next = { ...next, game: { ...next.game, party: { ...next.game.party, org: { ...next.game.party.org, cohesion: clamp(round1((next.game.party.org.cohesion ?? 50) + fx.cohesion)) } } } };
  if (fx.trust && next.society) next = { ...next, society: { ...next.society, trust: clamp(round1((next.society.trust ?? 50) + fx.trust)) } };
  if ((Object.keys(fx.bond).length || Object.keys(fx.grievance).length) && next.people?.people) next = { ...next, people: { ...next.people, people: next.people.people.map(person => ({ ...person, bond: clamp(round1((person.bond ?? 50) + (fx.bond[person.id] ?? 0))), grievance: clamp(round1((person.grievance ?? 0) + (fx.grievance[person.id] ?? 0))) })) } };
  if (chains.length) next = { ...next, links: [...chains, ...(next.links ?? [])].slice(0, LINKS_KEPT) };
  return next;
}
