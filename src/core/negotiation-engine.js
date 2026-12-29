// The talks inside an alliance, as a negotiation: a proposal, the separate judgement of every partner that has to approve it, and for each one an answer — it accepts, it refuses with its own
// reason, or it puts a counter-proposal on the table (what it would accept instead, and what it asks in exchange). Pure functions on a context built by world-engine.js: no clock, no random draw.
// The same state gives the same answer, and every answer carries the factors that produced it (interest, weight, relations, cohesion, programme, distance, past accords, leadership, the stakes of the vote).
// Nothing here quotes a real politician: the parties answer as simulated actors, by the figures of the simulation.

export const NEGOTIATION_RULES = Object.freeze({
  acceptAt: 0.6,       // a partner whose disposition reaches this accepts
  counterAt: 0.38,     // between this and acceptAt it answers with a counter-proposal (when the kind admits one), below it refuses
  counterDays: 7,      // a counter-proposal stays on the table this many days of the game (never beyond the closing of the lists)
  logSize: 30          // the register of the negotiations keeps the latest entries of each alliance
});

// The kinds of request, with what they decide in the engine (never a narrative button): who asks, who benefits, who has to approve and what it changes.
export const TALK_KINDS = Object.freeze({
  guida: { label: 'Leader della coalizione e capolista', effect: 'Cambia il capofila dell’alleanza; alle politiche guida la coalizione registrata ed è verificato al voto.', approvers: 'gli altri partner (non il beneficiario)' },
  collegi: { label: 'Distribuzione delle candidature e dei collegi', effect: 'Alle politiche il beneficiario conta 1,25 volte nella ripartizione dei collegi della coalizione; verificato sulla quota reale.', approvers: 'gli altri partner (non il beneficiario)' },
  incarico: { label: 'Incarichi concordati', effect: 'L’incarico resta assegnato per quella elezione (non si dà due volte) ed è verificato al voto.', approvers: 'gli altri partner (non il beneficiario)' },
  'punto-comune': { label: 'Punto del programma comune', effect: 'Il tema diventa «concordato» nel programma comune; conta come compromesso fra tutti i membri.', approvers: 'tutti i partner' },
  coordinamento: { label: 'Coordinamento elettorale e territoriale', effect: 'Campagna comune per quella elezione: in campagna i voti degli alleati contano un quarto di più nel bonus d’apertura; più coesione.', approvers: 'tutti i partner' }
});

// How much a vote weighs for the forces: the higher the stakes, the harder they bargain on what they would concede (leadership, candidacies, offices).
export const ELECTION_STAKES = Object.freeze({ politiche: 1, europee: 0.85, regionali: 0.75, regionale: 0.75, provinciali: 0.55, provinciale: 0.55, comunali: 0.5, comunale: 0.5, amministrative: 0.5 });
export const stakesOf = type => ELECTION_STAKES[String(type ?? '').toLowerCase()] ?? 0.7;
const CONCEDING = new Set(['guida', 'collegi', 'incarico']);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const r2 = value => Math.round(value * 100) / 100;
const pctOf = (value, total) => Math.round(value * 100 / (total || 1));

// The interest of the partner in the request itself: the part of the answer that depends on WHAT is asked (who benefits, how much it costs to the one who answers).
function interest(ctx) {
  const { kind, partner, beneficiary, strongest, share, total, proposal, office, held = 0, slots = 1, row } = ctx;
  if (kind === 'guida') {
    const ratio = share(beneficiary) / Math.max(0.1, share(partner));
    if (partner.id === strongest.id && beneficiary.id !== strongest.id) return { value: ratio >= 0.75 ? 0.45 : ratio >= 0.5 ? 0.25 : 0.1, why: `${partner.label} è il partito più forte e rivendica la guida`, good: `${partner.label} riconosce il peso di ${beneficiary.label}` };
    return { value: ratio >= 1 ? 0.8 : ratio >= 0.6 ? 0.55 : 0.3, why: `${beneficiary.label} pesa meno di ${partner.label}: non lo accetta come capofila`, good: `${beneficiary.label} pesa abbastanza per guidare` };
  }
  if (kind === 'collegi') {
    const extra = proposal.extra;
    const own = share(partner) / (total || 1);
    return { value: 0.86 - extra * 0.045 - Math.max(0, own - 0.33) * 0.2, why: `cedere ${extra} punti di candidature a ${beneficiary.label} è troppo per ${partner.label}`, good: `${extra} punti di candidature sono una concessione sostenibile` };
  }
  if (kind === 'incarico') {
    const over = Math.max(0, held + 1 - slots);
    return { value: 0.92 - office.value * 0.12 - over * 0.3, why: over ? `${beneficiary.label} ha già più incarichi di quanti ne giustifichi il suo peso` : `${partner.label} vuole «${office.label}» per sé`, good: `«${office.label}» è proporzionato al peso di ${beneficiary.label}` };
  }
  if (kind === 'punto-comune') {
    if (row.state === 'in conflitto') return { value: 0.2, why: `su ${row.label.toLowerCase()} le posizioni distano ${row.gap} punti: è un tema che divide`, good: '' };
    return { value: 0.75 - row.gap * 0.1, why: `su ${row.label.toLowerCase()} le posizioni distano ${row.gap} punti`, good: `su ${row.label.toLowerCase()} la distanza (${row.gap}) si può colmare` };
  }
  if (kind === 'coordinamento') return { value: 0.72, why: `${partner.label} preferisce una campagna autonoma`, good: 'una campagna comune conviene a tutti i membri' };
  return { value: 0.5, why: 'la richiesta pesa troppo', good: '' };
}

// One partner judges one request. Returns the disposition (0..1), the stance (accetta | controproposta | rifiuta), the reason it gives and the factors, each with its sign.
export function judge(ctx) {
  const { kind, partner, player, ties = 0, relation = 0, grudge = 0, cohesion = 60, compatibility = null, distance = 0, record = { kept: 0, betrayed: 0 }, leaderId = null, stakes = 0.7 } = ctx;
  const own = interest(ctx);
  const factors = [{ id: 'interesse', label: 'Interesse sulla richiesta', delta: r2(own.value - 0.5) }];
  const push = (id, label, delta) => { if (Math.abs(delta) >= 0.005) factors.push({ id, label, delta: r2(delta) }); };
  push('rapporti', `Rapporti fra ${partner.label} e il tuo partito (${ties > 0 ? '+' : ''}${Math.round(ties)})`, ties / 300 + relation / 600);
  push('coesione', `Coesione dell’alleanza (${Math.round(cohesion)}/100)`, (cohesion - 60) / 250);
  if (compatibility !== null) push('programma', `Compatibilità programmatica (${Math.round(compatibility * 100)}%)`, (compatibility - 0.6) * 0.4);
  push('distanza', `Distanza ideologica (${distance} ${distance === 1 ? 'punto' : 'punti'} sull’asse)`, -Math.max(0, distance - 1) * 0.05);
  push('precedenti', `Accordi precedenti: ${record.kept} mantenuti, ${record.betrayed} traditi`, Math.min(0.12, record.kept * 0.04) - record.betrayed * 0.1);
  if (grudge > 0) push('rancore', 'Rancore per una rottura o un tradimento', -0.15);
  if (leaderId === player.id) push('leadership', 'Il tuo partito guida l’alleanza', 0.05);
  else if (leaderId === partner.id && (kind === 'guida' || kind === 'incarico')) push('leadership', `${partner.label} difende il suo ruolo di capofila`, -0.05);
  if (CONCEDING.has(kind)) push('posta', `Importanza dell’elezione (${Math.round(stakes * 100)}%)`, -(stakes - 0.5) * 0.12);
  const score = r2(clamp(0.5 + factors.reduce((sum, item) => sum + item.delta, 0), 0.02, 0.95));
  const stance = score >= NEGOTIATION_RULES.acceptAt ? 'accetta' : score >= NEGOTIATION_RULES.counterAt ? 'controproposta' : 'rifiuta';
  const worst = [...factors].sort((a, b) => a.delta - b.delta)[0];
  const why = stance === 'accetta' ? (own.good || 'la richiesta è accettabile') : worst && worst.id !== 'interesse' && worst.delta < own.value - 0.5 ? `${own.why}; pesa anche: ${worst.label.toLowerCase()}` : own.why;
  return { partyId: partner.id, label: partner.label, score, stance, why, factors: factors.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)) };
}

// What a partner that hesitates puts on the table instead: concrete terms the engine can record (never a sentence alone). null when the kind admits no counter-proposal.
// ctx.freeOffice(maxValue, exclude) gives the best office still free up to that value; ctx.median(themeId) the median position of the members on a theme.
export function counterOf(ctx, answer) {
  const { kind, partner, beneficiary, strongest, proposal, office, row, share, total } = ctx;
  if (kind === 'guida') {
    const lead = partner.id === strongest.id ? partner : strongest;
    if (lead.id === beneficiary.id) return null;
    const compensation = ctx.freeOffice(2);
    const terms = [{ kind: 'guida', partyId: lead.id, text: `${lead.label} guida la lista comune` }];
    if (compensation) terms.push({ kind: 'incarico', partyId: beneficiary.id, office: compensation.id, text: `${beneficiary.label} ottiene: ${compensation.label}` });
    return { by: partner.id, byLabel: partner.label, terms, text: `${partner.label} propone che la guida resti a ${lead.label}${compensation ? `, con «${compensation.label}» a ${beneficiary.label} come compensazione` : ''}.`, concession: 'Rinunci alla guida richiesta.' };
  }
  if (kind === 'collegi') {
    const base = pctOf(share(beneficiary), total);
    if (proposal.extra > 3) {
      const lower = proposal.extra === 10 ? 6 : 3;
      return { by: partner.id, byLabel: partner.label, terms: [{ kind: 'collegi', partyId: beneficiary.id, extra: lower, text: `${beneficiary.label} ottiene il ${base + lower}% delle candidature (il suo peso è ${base}%)` }], text: `${partner.label} accetta solo +${lower} punti di candidature invece di +${proposal.extra}.`, concession: `Rinunci a ${proposal.extra - lower} punti di candidature.` };
    }
    const reward = ctx.freeOffice(2, beneficiary.id);
    if (!reward) return null;
    return { by: partner.id, byLabel: partner.label, terms: [{ kind: 'collegi', partyId: beneficiary.id, extra: 3, text: `${beneficiary.label} ottiene il ${base + 3}% delle candidature (il suo peso è ${base}%)` }, { kind: 'incarico', partyId: partner.id, office: reward.id, text: `${partner.label} ottiene: ${reward.label}` }], text: `${partner.label} concede +3 punti di candidature se in cambio ottiene «${reward.label}».`, concession: `Cedi «${reward.label}» a ${partner.label}.` };
  }
  if (kind === 'incarico') {
    const lower = ctx.freeOffice(Math.max(1, office.value - 1), null, office.id);
    if (!lower) return null;
    return { by: partner.id, byLabel: partner.label, terms: [{ kind: 'incarico', partyId: beneficiary.id, office: lower.id, text: `${beneficiary.label} ottiene: ${lower.label}` }], text: `${partner.label} non cede «${office.label}», ma accetta «${lower.label}» per ${beneficiary.label}.`, concession: `Rinunci a «${office.label}».` };
  }
  if (kind === 'punto-comune' && row && row.state !== 'in conflitto') {
    const median = ctx.median(row.id);
    if (!Number.isFinite(median)) return null;
    return { by: partner.id, byLabel: partner.label, terms: [{ kind: 'punto-comune', partyId: ctx.player.id, theme: row.id, text: `Punto comune su ${row.label.toLowerCase()} (posizione mediana dei membri)` }], move: { themeId: row.id, value: median }, text: `${partner.label} firma un punto comune su ${row.label.toLowerCase()} solo sulla posizione mediana dei membri (${median > 0 ? '+' : ''}${median}).`, concession: `Il tuo partito sposta la sua posizione su ${row.label.toLowerCase()} alla mediana: una parte dei tuoi elettori non segue (lieve calo nei sondaggi per tre settimane).` };
  }
  return null;
}

// The whole round: every approver judged separately, one counter-proposal per hesitating partner when nobody refuses (the most demanding first), and the outcome.
// outcome: accettata (all accept) | controproposta (nobody refuses, someone counter-proposes and has a counter) | respinta.
export function negotiate(ctxFor, approvers) {
  const answers = approvers.map(partner => { const ctx = ctxFor(partner); const answer = judge(ctx); if (answer.stance === 'controproposta') { const counter = counterOf(ctx, answer); if (counter) answer.counter = counter; else answer.stance = 'rifiuta'; } return answer; });
  const refusing = answers.filter(item => item.stance === 'rifiuta');
  const countering = answers.filter(item => item.stance === 'controproposta').sort((a, b) => a.score - b.score);
  const outcome = refusing.length ? 'respinta' : countering.length ? 'controproposta' : 'accettata';
  // every partner that counter-proposes keeps its own counter-proposal (terms, reason, concession, score): the player answers each one; none is accepted on behalf of another (P2-ALL-2)
  const counters = outcome === 'controproposta' ? countering.map(item => ({ ...item.counter, score: item.score, why: item.why ?? null, status: 'in-attesa' })) : [];
  return { answers, outcome, counter: counters[0] ?? null, counters, reasons: refusing.map(item => item.why) };
}

export const NEGOTIATION_STATUS = Object.freeze({ controproposta: 'Controproposta da valutare', accettata: 'Accettata', conclusa: 'Conclusa con controproposta', respinta: 'Respinta', scaduta: 'Scaduta' });
export const COUNTER_STATUS = Object.freeze({ 'in-attesa': 'Da valutare', accettata: 'Accettata', respinta: 'Respinta', decaduta: 'Decaduta', scaduta: 'Scaduta' });
export const TERM_STATUS = Object.freeze({ aperto: 'Accordo attivo · verifica al voto', 'nomina-attesa': 'Promesso · attende la nomina', mantenuto: 'Mantenuto', tradito: 'Non rispettato', decaduto: 'Decaduto', rinviato: 'Rinviato' });
// The states of an accord seen from the coalition of one election, kept apart (P2-ALL-4): a request waiting for answers, a counter-proposal to weigh, an accord accepted and active until the vote,
// refused, expired, kept, betrayed, lapsed.
export const ACCORD_STATES = Object.freeze({ 'proposta-in-attesa': ['Proposta in attesa', 'warn'], 'controproposta-da-valutare': ['Controproposta da valutare', 'warn'], 'accordo-attivo': ['Accordo accettato · impegno attivo', 'good'], respinto: ['Respinto', 'bad'], scaduto: ['Scaduto', 'off'], mantenuto: ['Mantenuto', 'good'], tradito: ['Tradito', 'bad'], decaduto: ['Decaduto', 'off'] });
