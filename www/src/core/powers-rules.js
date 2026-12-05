// POTERI E IMPEGNI — what the player may PROMISE, ANNOUNCE, FUND or ORDER, from the offices actually held (never from a label).
// One place, pure (no store, no UI, no imports: the activity scenes load it without the rest of the game): the activity scenes, the programme promises, the citizen requests, the agenda of commitments and the
// tests all ask it. The engines enforce it themselves, so a forbidden commitment fails even when it is asked through a direct call.
//
// Levels (the most powerful office decides; the others add areas of competence):
//   cittadino, militante, dirigente, segretario, opposizione-locale, maggioranza-locale, assessore, assessore-delega, capo-esecutivo,
//   parlamentare-opposizione, parlamentare-maggioranza, ministro, premier, presidente-repubblica, eurodeputato.
// What a commitment is. «ascolto» is not a commitment at all: listening, asking for papers or giving an opinion bind to nothing.
//   realizzazione   «lo farò»: decide and carry out an intervention (needs an executive competent on the area, or the Government)
//   finanziamento   «lo finanzio»: commit public money (needs the executive or a ministry on the area)
//   annuncio        «annuncio l’intervento»: announce a decision as taken (needs the executive on the area)
//   incarico        «lo affido a…»: appoint or delegate (needs an executive)
//   proposta        «presento una proposta»: a motion, a bill, an amendment, a request to the executive (needs a seat)
//   verifica        «chiedo una verifica»: a question, a request for documents, an audit (needs a seat; a citizen can ask the offices in writing)
//   sostegno        «sosterrò chi la porta avanti»: political support (anyone)
//   partito         «lo porto nel partito»: bring it to the party bodies (needs a party)
//   appuntamento    «fisso un incontro»: a meeting, a date (anyone)
//   coinvolgimento  «coinvolgo gli uffici»: ask the offices for an answer (anyone: it is a request, not an order)
export const COMMITMENT_TYPES = Object.freeze({
  realizzazione: { label: 'Realizzazione', needs: 'executive-area', detail: 'Decidi e realizzi l’intervento.' },
  finanziamento: { label: 'Finanziamento', needs: 'executive-area', detail: 'Impegni denaro pubblico.' },
  annuncio: { label: 'Annuncio di un intervento', needs: 'executive-area', detail: 'Annunci una decisione come presa.' },
  incarico: { label: 'Incarico', needs: 'executive', detail: 'Affidi un compito o una delega.' },
  proposta: { label: 'Proposta', needs: 'seat', detail: 'Presenti una mozione, un atto o un emendamento.' },
  verifica: { label: 'Richiesta di verifica', needs: 'voice', detail: 'Chiedi atti, dati o un controllo.' },
  sostegno: { label: 'Sostegno politico', needs: 'none', detail: 'Sostieni chi porta avanti la soluzione.' },
  partito: { label: 'Impegno verso il partito', needs: 'party', detail: 'Porti il tema negli organi del partito.' },
  appuntamento: { label: 'Appuntamento', needs: 'none', detail: 'Fissi un incontro o una data.' },
  coinvolgimento: { label: 'Coinvolgimento degli uffici', needs: 'none', detail: 'Chiedi una risposta agli uffici competenti.' }
});
export const COMMITMENT_TYPE_IDS = Object.freeze(Object.keys(COMMITMENT_TYPES));

// The kinds of commitment of the activity scenes (data/activity-scene-moves.js COMMITMENTS) mapped to the commitments above.
export const SCENE_COMMITMENT_TYPE = Object.freeze({ proposta: 'proposta', uffici: 'coinvolgimento', appuntamento: 'appuntamento', compromesso: 'sostegno', annuncio: 'annuncio', finanziamento: 'finanziamento', verifica: 'verifica', tavolo: 'appuntamento' });

export const LEVEL_LABELS = Object.freeze({
  cittadino: 'Cittadino senza incarichi', militante: 'Iscritto al partito', dirigente: 'Dirigente di partito', segretario: 'Segretario di partito',
  'opposizione-locale': 'Consigliere di opposizione', 'maggioranza-locale': 'Consigliere di maggioranza', assessore: 'Assessore senza delega', 'assessore-delega': 'Assessore con delega',
  'capo-esecutivo': 'Sindaco o presidente dell’ente', 'parlamentare-opposizione': 'Parlamentare di opposizione', 'parlamentare-maggioranza': 'Parlamentare di maggioranza',
  ministro: 'Ministro', premier: 'Presidente del Consiglio', 'presidente-repubblica': 'Presidente della Repubblica', eurodeputato: 'Deputato europeo'
});
export const LEVELS = Object.freeze(Object.keys(LEVEL_LABELS));

// The same profile from facts already at hand (the scenes carry them): { executive, areas, seat, party, level }.
export function profileFromFlags(flags = {}) {
  return {
    level: flags.level ?? (flags.govern ? 'capo-esecutivo' : flags.seat ? (flags.opp || flags.oppNational ? 'opposizione-locale' : 'maggioranza-locale') : flags.party ? 'militante' : 'cittadino'),
    executive: Boolean(flags.govern), executiveAreas: flags.areas ?? null, seat: Boolean(flags.seat || flags.govern), party: Boolean(flags.party), voice: true
  };
}

const ALTERNATIVE = Object.freeze({
  realizzazione: 'proposta', finanziamento: 'proposta', annuncio: 'proposta', incarico: 'proposta',
  proposta: 'verifica', partito: 'sostegno', verifica: 'sostegno', sostegno: 'sostegno', appuntamento: 'appuntamento', coinvolgimento: 'coinvolgimento'
});

// May the player take this commitment? { allowed, reason, alternative } — `area` (optional) is the policy area: an executive must be competent on it.
export function commitmentGate(profile, type, { area = null } = {}) {
  const spec = COMMITMENT_TYPES[type];
  if (!spec) return { allowed: false, reason: 'Impegno sconosciuto.', alternative: 'sostegno' };
  if (!profile) return { allowed: true, reason: null, alternative: null, unknown: true };
  const need = spec.needs;
  const ok = (reason = null) => ({ allowed: true, reason, alternative: null });
  const no = reason => {
    let alternative = ALTERNATIVE[type];
    if (alternative === 'proposta' && !profile.seat) alternative = 'verifica';
    if (alternative === 'sostegno' && type === 'partito') alternative = 'sostegno';
    return { allowed: false, reason, alternative };
  };
  if (need === 'none' || need === 'voice') return ok();
  if (need === 'party') return profile.party ? ok() : no('Senza un partito non puoi portare il tema negli organi.');
  if (need === 'seat') return profile.seat || profile.executive ? ok() : no('Senza un seggio non puoi presentare atti: puoi chiedere a chi lo ha di farlo.');
  if (need === 'executive') return profile.executive ? ok() : no('Solo chi sta in un esecutivo può affidare incarichi.');
  if (need === 'executive-area') {
    if (!profile.executive) return no(profile.seat ? 'Sei in un’assemblea, non nell’esecutivo: puoi proporre l’intervento, non deciderlo.' : 'Senza un incarico di governo non puoi decidere né finanziare interventi.');
    if (Array.isArray(profile.executiveAreas) && !profile.executiveAreas.length) return no('Sei nell’esecutivo ma senza una delega propria: la decisione spetta a chi guida l’ente.');
    if (area && Array.isArray(profile.executiveAreas) && !profile.executiveAreas.includes(area)) return no('Questo tema non rientra nelle tue competenze o nella tua delega: puoi proporlo a chi lo governa.');
    return ok();
  }
  return ok();
}

// The commitment types a role can take, strongest first, with the reason for the ones it cannot (for the pages and the tests).
export function commitmentMenu(profile, { area = null } = {}) {
  return COMMITMENT_TYPE_IDS.map(type => ({ type, label: COMMITMENT_TYPES[type].label, ...commitmentGate(profile, type, { area }) }));
}

// How a commitment is worded for this role: the same intention, said with the voice the role has. Never promises a result the role cannot deliver.
export function commitmentVoice(profile, type, { subject = 'la questione' } = {}) {
  const gate = commitmentGate(profile, type);
  const use = gate.allowed ? type : gate.alternative;
  const lines = {
    realizzazione: `Mi impegno a realizzare ${subject}.`,
    finanziamento: `Metto a bilancio le risorse per ${subject}.`,
    annuncio: `Annuncio l’intervento su ${subject}.`,
    incarico: `Affido a un responsabile ${subject}.`,
    proposta: profile?.executive ? `Porto in giunta una proposta su ${subject}.` : `Presenterò una proposta su ${subject}: non posso decidere da solo, ma la porto all’assemblea.`,
    verifica: profile?.seat ? `Chiederò atti e dati su ${subject} e ne riferirò.` : `Chiederò per iscritto agli uffici competenti chiarimenti su ${subject}.`,
    sostegno: `Sosterrò chi porta avanti ${subject}.`,
    partito: `Porterò ${subject} negli organi del partito.`,
    appuntamento: `Fisso un incontro su ${subject}.`,
    coinvolgimento: `Coinvolgo gli uffici competenti su ${subject} e chiedo una risposta.`
  };
  return { type: use, requested: type, downgraded: use !== type, text: lines[use], reason: gate.reason };
}
