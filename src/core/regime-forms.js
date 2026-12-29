// What makes each form of State play differently from the others. Every form has ONE indicator of its own, which only exists there, its own weekly rule and its own moves:
//   · monarchia costituzionale — «Terzietà della Corona»: the Crown weighs as long as it does not take sides;
//   · monarchia assoluta       — «Cassa reale»: privileges, grants and the war of the houses are paid, and an empty purse sets the nobility against the throne;
//   · dittatura                — «Culto del Capo»: the power is one person; the cult covers the failures, but it burns out and every excess must be fed;
//   · regime autoritario       — «Facciata democratica»: votes, courts and papers must look real; when nobody believes it any more, the outside world closes and the opposition is united;
//   · repubblica in crisi      — «Tenuta costituzionale»: how many of those who should say no to a coup would really say it;
//   · giunta militare          — «Coesione della giunta»: the officers govern together only as long as they agree.
// The seven indicators of the regime (regime-engine.js METERS) stay what they were: this one moves them a little every week. Pure functions on the regime, no randomness of their own.
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round = value => Math.round(value * 10) / 10;

export const FORM_METERS = Object.freeze({
  'monarchia-costituzionale': { label: 'Terzietà della Corona', start: 68, low: 'Se la Corona prende parte, metà del Paese smette di riconoscerla.', hint: 'Quanto la Corona resta sopra le parti: sotto 35 cresce il fronte repubblicano.' },
  'monarchia-assoluta': { label: 'Cassa reale', start: 58, low: 'La cassa è vuota: le casate non ricevono più nulla e cominciano a contare le proprie forze.', hint: 'Denaro della Corona per privilegi, terre e guardia: sotto 25 la nobiltà si allontana.' },
  dittatura: { label: 'Culto del Capo', start: 56, low: 'Il ritratto è ovunque, ma nessuno lo guarda più: la paura resta da sola.', hint: 'Quanto il Capo è creduto infallibile: copre gli errori, ma si consuma e va alimentato.' },
  'regime-autoritario': { label: 'Facciata democratica', start: 60, low: 'Nessuno crede più alla facciata: capitali e governi stranieri si allontanano.', hint: 'Quanto voto, tribunali e stampa sembrano veri: sotto 30 arrivano isolamento e sanzioni.' },
  'repubblica-in-crisi': { label: 'Tenuta costituzionale', start: 46, low: 'Troppi, tra chi dovrebbe dire no, stanno aspettando di vedere chi vince.', hint: 'Quanti tra giudici, prefetti e ufficiali direbbero no a un ordine illegale.' },
  'giunta-militare': { label: 'Coesione della giunta', start: 62, low: 'I comandi non si parlano più: ognuno prepara la propria uscita.', hint: 'Quanto gli ufficiali governano d’accordo: sotto 30 la giunta si divide.' }
});
export const formMeter = regime => { const spec = FORM_METERS[regime?.form]; return spec ? { id: 'own', label: spec.label, hint: spec.hint, low: spec.low, value: Math.round(regime.own?.form === regime.form ? regime.own.value : spec.start) } : null; };
const ownOf = regime => regime.own?.form === regime.form ? regime.own : { form: regime.form, value: FORM_METERS[regime.form]?.start ?? 50, warned: null };
export const moveOwn = (regime, delta) => { if (!FORM_METERS[regime?.form]) return regime; const own = ownOf(regime); return { ...regime, own: { ...own, value: round(clamp(own.value + delta)) } }; };

// One week of the rule of the form: where the indicator goes, what it moves (at most a point), and the one line it says when it falls under its threshold (again only after it has recovered).
export function formWeek(regime, { week = 0, society = {} } = {}) {
  const spec = FORM_METERS[regime?.form];
  if (!spec || regime.ended) return { regime, delta: {}, line: null };
  const own = ownOf(regime), m = regime.meters, v = own.value, delta = {};
  let drift = 0, floor = 30;
  if (regime.form === 'monarchia-costituzionale') { drift = (62 - v) * 0.02; floor = 35; if (v < 35) { delta.legitimacy = -0.5; } else if (v > 70) delta.legitimacy = 0.25; }
  else if (regime.form === 'monarchia-assoluta') { drift = 0.35 + ((society.satisfaction ?? 50) - 50) * 0.02 - (m.repression - 30) * 0.02 - v * 0.012; floor = 25; if (v < 25) { delta.loyalty = -0.6; delta.stability = -0.3; } else if (v > 75) delta.loyalty = 0.2; }
  else if (regime.form === 'dittatura') { drift = -0.7 + (m.stability - 50) * 0.015 - Math.max(0, m.dissent - 45) * 0.02; floor = 28; if (v < 28) { delta.dissent = 0.6; delta.loyalty = -0.3; } else if (v > 65) { delta.dissent = -0.35; delta.resentment = 0.15; } }
  else if (regime.form === 'regime-autoritario') { drift = (52 - v) * 0.015 - Math.max(0, m.repression - 42) * 0.045; floor = 30; if (v < 30) { delta.legitimacy = -0.5; delta.stability = -0.4; delta.opposition = 0.3; } else if (v > 65) { delta.legitimacy = 0.25; delta.opposition = 0.2; } }
  else if (regime.form === 'repubblica-in-crisi') { drift = (m.legitimacy - 48) * 0.03 - (regime.coup?.stage === 'plotting' ? ((regime.coup.support ?? 0) - 40) * 0.02 : 0); floor = 28; if (v > 60) { delta.stability = 0.5; delta.loyalty = 0.3; } else if (v < 28) { delta.stability = -0.5; } }
  else { drift = -0.6 + (m.loyalty - 55) * 0.02; floor = 30; if (v < 30) { delta.stability = -0.7; delta.loyalty = -0.5; } }
  const value = round(clamp(v + clamp(drift, -2, 2))), under = value < floor;
  const line = under && !own.warned ? spec.low : null;
  return { regime: { ...regime, own: { ...own, form: regime.form, value, warned: under ? own.warned ?? week : value > floor + 8 ? null : own.warned } }, delta, line };
}

// The chances of a plot, read from the rule of the form: a guard that trusts nobody, a purse that pays, judges and officers who would say no.
export const plotGuard = regime => regime.form === 'repubblica-in-crisi' ? (50 - ownOf(regime).value) * 0.03 : 0;

// ---------- the moves that exist only here ----------
// Same shape as the actions of regime-engine.js (id, area, forms, label, detail, cost, cooldown, apply); `kit` brings the helpers of that engine so that nothing is written twice. `access` says who can make them.
export const formActions = ({ act, withMeters }) => [
  act('arbitrato-corona', 'parlamento', ['monarchia-costituzionale'], 'Offri la mediazione della Corona', 'Maggioranza e opposizione nella stessa sala, senza dichiarazioni: chi ascolta tutti torna sopra le parti.', 2, r => ({ regime: withMeters(moveOwn(r, 8), { stability: 2, opposition: -1 }), fx: { stability: 1, trust: 0.5 }, line: 'La Corona media tra maggioranza e opposizione senza prendere parte.' })),
  act('opinione-pubblica-corona', 'corona', ['monarchia-costituzionale'], 'Prendi posizione su una legge', 'La Corona dice la sua: chi è d’accordo applaude, chi non lo è comincia a chiedersi a che serve un Sovrano.', 0, r => ({ regime: withMeters({ ...moveOwn(r, -14), republicanism: clamp((r.republicanism ?? 20) + 3), head: { ...r.head, approval: clamp(r.head.approval + 4) } }, { dissent: -2, opposition: 2 }), fx: { satisfaction: 0.6 }, line: 'La Corona prende posizione su una legge: applausi e polemiche.' }), { cooldown: 8 }),
  act('trasparenza-corona', 'consenso', ['monarchia-costituzionale'], 'Pubblica i conti della Casa reale', 'Spese, donazioni, residenze: meno privilegi e meno sospetti.', 1, r => ({ regime: withMeters({ ...moveOwn(r, 5), republicanism: clamp((r.republicanism ?? 20) - 3) }, { legitimacy: 2, resentment: -1 }), fx: { trust: 1.2 }, line: 'I conti della Casa reale sono pubblici.' }), { cooldown: 12 }),

  act('concedi-privilegi', 'corte', ['monarchia-assoluta'], 'Concedi terre e privilegi alle casate', 'La nobiltà ringrazia e la Guardia dorme tranquilla. La cassa no.', 1, r => ({ regime: withMeters({ ...moveOwn(r, -16), courtFactions: clamp((r.courtFactions ?? 40) - 8) }, { loyalty: 6, resentment: 2 }), fx: { satisfaction: -0.5 }, line: 'Terre e privilegi alle casate: la nobiltà ringrazia.' }), { cooldown: 6, needs: r => ownOf(r).value >= 20, needsLabel: 'La cassa reale è troppo vuota.' }),
  act('tassa-corona', 'corona', ['monarchia-assoluta'], 'Imponi una tassa della Corona', 'La cassa si riempie, le piazze si svuotano di simpatia.', 1, r => ({ regime: withMeters(moveOwn(r, 18), { dissent: 6, legitimacy: -3 }), fx: { satisfaction: -1.6 }, line: 'Una nuova tassa riempie la cassa reale e scontenta il Paese.' }), { cooldown: 8 }),
  act('prestito-casate', 'corte', ['monarchia-assoluta'], 'Chiedi un prestito alle grandi casate', 'Soldi subito, favori dopo: le casate non dimenticano un debito.', 0, r => ({ regime: withMeters({ ...moveOwn(r, 14), courtFactions: clamp((r.courtFactions ?? 40) + 9) }, { stability: -1 }), fx: {}, line: 'Le grandi casate prestano denaro alla Corona e ne ricordano il prezzo.' }), { cooldown: 10 }),

  act('culto-capo', 'capo', ['dittatura'], 'Organizza una celebrazione del Capo', 'Piazze piene per ordine, ritratti, canti: il mito copre gli errori, chi c’era per forza lo ricorda.', 1, r => ({ regime: withMeters(moveOwn(r, 13), { dissent: -3, resentment: 3 }), fx: { trust: -0.4 }, line: 'Le piazze celebrano il Capo.' }), { cooldown: 5 }),
  act('piano-nazionale', 'apparati', ['dittatura'], 'Lancia un piano nazionale', 'Obiettivi scritti dall’alto: se l’apparato regge arrivano strade e pane, altrimenti arrivano solo i manifesti.', 3, (r, c) => { const ok = (c.rand ?? Math.random)() * 100 < 20 + r.meters.loyalty * 0.6; return ok ? { regime: withMeters(moveOwn(r, 9), { legitimacy: 5, stability: 3 }), fx: { satisfaction: 2 }, line: 'Il piano nazionale raggiunge gli obiettivi.' } : { regime: withMeters(moveOwn(r, -10), { legitimacy: -3, loyalty: -2 }), fx: { satisfaction: -1 }, line: 'Il piano nazionale fallisce: i numeri dei manifesti non tornano.' }; }, { cooldown: 12 }),
  act('milizia', 'apparati', ['dittatura'], 'Arma una milizia fedele solo al Capo', 'Una congiura ha più paura. L’esercito, invece, si offende.', 3, r => ({ regime: withMeters({ ...moveOwn(r, 4), coup: r.coup?.stage === 'plotting' ? { ...r.coup, support: clamp(r.coup.support - 14) } : r.coup }, { loyalty: -4, repression: 6 }), fx: { trust: -0.8 }, line: 'Nasce una milizia che risponde soltanto al Capo.' }), { cooldown: 14 }),

  act('rimpasto-facciata', 'istituzioni', ['regime-autoritario'], 'Nomina un giudice indipendente', 'Una nomina vera, in mezzo a molte finte: fuori la notano, dentro qualcuno trema.', 2, r => ({ regime: withMeters({ ...moveOwn(r, 11), courts: clamp((r.courts ?? 44) + 6) }, { legitimacy: 2, loyalty: -2 }), fx: { trust: 1.2 }, line: 'Un giudice indipendente entra nella Corte.' }), { cooldown: 7 }),
  act('compra-stampa', 'istituzioni', ['regime-autoritario'], 'Fai comprare un’emittente da un amico', 'Nessuna censura: cambia solo il proprietario, poi il direttore, poi le notizie.', 2, r => ({ regime: withMeters({ ...moveOwn(r, -6), pressMedia: clamp((r.pressMedia ?? 48) - 8) }, { legitimacy: 3, dissent: -2, opposition: -2 }), fx: { trust: -0.8 }, line: 'Un’emittente cambia proprietario, e tono.' }), { cooldown: 7 }),
  act('processo-rivale', 'opposizione', ['regime-autoritario'], 'Apri un processo contro un rivale', 'Un fascicolo al momento giusto toglie un nome dalla scheda. Fuori lo leggono tutti per quello che è.', 1, r => ({ regime: withMeters(moveOwn(r, -15), { opposition: -6, resentment: 4, repression: 3 }), fx: { trust: -1.6 }, line: 'Un rivale finisce sotto processo.' }), { cooldown: 9 }),

  act('giuramento', 'attori', ['repubblica-in-crisi'], 'Chiedi un giuramento pubblico sulla Costituzione', 'Prefetti, giudici e comandanti davanti a tutti: chi giura si impegna, chi manca si nota.', 2, r => ({ regime: withMeters({ ...moveOwn(r, 12), coup: r.coup?.stage === 'plotting' ? { ...r.coup, support: clamp(r.coup.support - 4) } : r.coup }, { legitimacy: 2, loyalty: 2 }), fx: { trust: 1.5 }, line: 'Prefetti, giudici e comandanti giurano di nuovo sulla Costituzione.' }), { cooldown: 6 }),
  act('presidio-istituzioni', 'esiti', ['repubblica-in-crisi'], 'Porta i cittadini davanti alle istituzioni', 'Una catena di persone, nessuna bandiera: un colpo di Stato ha bisogno di strade vuote.', 0, r => ({ regime: withMeters(moveOwn(r, 8), { dissent: 1, legitimacy: 3 }), fx: { trust: 1 }, line: 'Migliaia di cittadini presidiano le istituzioni.' }), { cooldown: 5 }),

  act('vertice-giunta', 'apparati', ['giunta-militare'], 'Riunisci i comandi della giunta', 'Divisione dei compiti e dei ministeri: finché tutti hanno qualcosa, nessuno si muove.', 1, r => ({ regime: withMeters(moveOwn(r, 12), { loyalty: 2 }), fx: {}, line: 'I comandi della giunta si dividono i compiti.' }), { cooldown: 5 }),
  act('calendario-civile', 'istituzioni', ['giunta-militare'], 'Annuncia un calendario per il ritorno ai civili', 'Una data calma il Paese e divide gli ufficiali.', 2, r => ({ regime: withMeters(moveOwn(r, -9), { dissent: -5, legitimacy: 5 }), fx: { trust: 1.4 }, line: 'La giunta annuncia una data per il ritorno ai civili.' }), { cooldown: 10 })
];
export const FORM_ACCESS = Object.freeze({
  'arbitrato-corona': { caps: ['regime-head', 'regime-court'] }, 'opinione-pubblica-corona': { caps: ['regime-head', 'regime-heir'] }, 'trasparenza-corona': { caps: ['regime-head', 'regime-heir', 'regime-party'] },
  'concedi-privilegi': { caps: ['regime-head', 'regime-court'] }, 'tassa-corona': { caps: ['regime-head'] }, 'prestito-casate': { caps: ['regime-head', 'regime-court', 'regime-heir'] },
  'culto-capo': { caps: ['regime-head', 'regime-apparatus'] }, 'piano-nazionale': { caps: ['regime-head'] }, milizia: { caps: ['regime-head'] },
  'rimpasto-facciata': { caps: ['regime-head'] }, 'compra-stampa': { caps: ['regime-head', 'regime-party'] }, 'processo-rivale': { caps: ['regime-head'] },
  giuramento: { caps: ['regime-head', 'regime-institutions'] }, 'presidio-istituzioni': { caps: ['regime-institutions', 'regime-opposition', 'regime-party', 'regime-head'], cost: 0, ap: 1 },
  'vertice-giunta': { caps: ['regime-head', 'regime-apparatus'] }, 'calendario-civile': { caps: ['regime-head'] }
});

// ---------- the road of a coup ----------
// Where a plot has arrived: each step has its requirement, read from the state (who backs it, how loyal the commands are, how firm the institutions). It decides nothing: it explains what the engine is weighing.
export function coupRoad(regime) {
  const c = regime?.coup, support = Math.round(c?.support ?? 0), weeks = c?.stage === 'plotting' ? Math.max(0, (regime.week ?? 0) - (c.week ?? regime.week ?? 0)) : 0, plotting = c?.stage === 'plotting';
  const steps = [
    { id: 'contatti', label: 'Contatti', need: 'Fedeltà dei comandi sotto 60', ok: plotting || regime.meters.loyalty < 60 },
    { id: 'congiura', label: 'Congiura', need: 'Un comandante che ci mette la faccia', ok: plotting },
    { id: 'appoggi', label: 'Appoggi', need: 'Almeno 45 su 100 tra reparti, denaro e politica', ok: plotting && support >= 45 },
    { id: 'momento', label: 'Il momento', need: 'Stabilità sotto 45', ok: plotting && support >= 45 && regime.meters.stability < 45 },
    { id: 'tentativo', label: 'Tentativo', need: regime.form === 'repubblica-in-crisi' ? 'Dodici settimane senza che nessuno li fermi' : 'Cinque settimane senza che nessuno li fermi', ok: plotting && weeks >= (regime.form === 'repubblica-in-crisi' ? 12 : 5) }
  ];
  const chance = plotting ? Math.round(clamp(support * (regime.form === 'repubblica-in-crisi' ? 0.7 : 0.6) + (100 - regime.meters.loyalty) * 0.3 - (regime.form === 'repubblica-in-crisi' ? regime.meters.stability * 0.15 : 0))) : null;
  const sides = [
    { id: 'congiurati', label: 'Congiurati', value: support, note: plotting ? `Li guida ${c.leader ?? 'un ufficiale'}` : 'Nessuna congiura in corso' },
    { id: 'comandi', label: 'Comandi leali', value: Math.round(regime.meters.loyalty), note: 'Ufficiali che obbedirebbero solo a ordini legittimi' },
    { id: 'istituzioni', label: regime.form === 'repubblica-in-crisi' ? 'Istituzioni' : 'Chi è al potere', value: Math.round(regime.form === 'repubblica-in-crisi' ? ownOf(regime).value : regime.meters.stability), note: regime.form === 'repubblica-in-crisi' ? 'Giudici, prefetti e Camere che direbbero no' : 'Tenuta di chi governa' },
    { id: 'piazza', label: 'Piazza', value: Math.round(regime.meters.dissent), note: 'Rabbia che i congiurati possono usare come scusa' }
  ];
  return { plotting, weeks, support, chance, steps, sides };
}
