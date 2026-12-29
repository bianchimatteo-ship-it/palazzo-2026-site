// WHAT THE TWO SPECIAL MODES ADD TO THE ENGINE OF THE REGIMES (regime-engine.js):
//   · Crisi di regime — the player's OWN conspiracy: four factions to win over, a cover that wears out, events that ask for a choice, and an attempt with three ends (the power taken, a compromise, the arrest);
//     a conflict between the powers of the State that comes back while the crisis lasts;
//   · Monarchia assoluta — the laws of the Kingdom (royal edicts that stay in force and move the country every week) and the law of succession.
// Plain functions on the regime: no store, no browser. The engine hands over its own helpers (`kit`) so that a change of form, a role and a goal go through one road only.
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));

export const PLOT_FACTIONS = Object.freeze({
  comandi: { label: 'Comandi militari', weight: 0.4 }, apparati: { label: 'Prefetture e polizia', weight: 0.25 }, palazzo: { label: 'Parlamento e palazzi', weight: 0.2 }, piazza: { label: 'Piazza', weight: 0.15 }
});
export const PLOT_MIN_SUPPORT = 40;
const CRISIS = ['repubblica-in-crisi'], KINGDOM = ['monarchia-assoluta'];
export const plotActive = regime => Boolean(regime?.plot?.stage === 'trama' && regime.form === 'repubblica-in-crisi' && !regime.ended);
export const plotSupport = plot => Math.round(Object.entries(PLOT_FACTIONS).reduce((sum, [id, spec]) => sum + (plot?.factions?.[id] ?? 0) * spec.weight, 0));
// The chance the attempt would have today (the page shows the same number the engine uses).
export const plotChance = regime => plotActive(regime) ? Math.round(clamp(plotSupport(regime.plot) * 0.85 + (100 - regime.meters.loyalty) * 0.25 - regime.meters.stability * 0.1 - regime.plot.exposure * 0.2 + 8, 3, 92)) : null;
const COMPROMISE_BAND = 18;
const leaderName = regime => regime.flags?.playerName ?? 'Il capo della congiura';
// the conspiracy of the engine (coup) follows the player's one, so that everything that reads it (page, meters, sides) stays true
const mirror = regime => plotActive(regime) ? { ...regime, coup: { stage: 'plotting', week: regime.plot.since, support: plotSupport(regime.plot), leader: leaderName(regime), player: true } } : regime;
const moved = (regime, faction, gain, noise) => mirror({ ...regime, plot: { ...regime.plot, factions: { ...regime.plot.factions, [faction]: clamp((regime.plot.factions[faction] ?? 0) + gain) }, exposure: clamp(regime.plot.exposure + noise) } });

// How an attempt, a discovery or a surrender ends. `kind`: 'riuscito' | 'compromesso' | 'fallito' | 'sciolto'.
function close(regime, kind, { date, week }, kit) {
  const { setForm, sceneOf, restored, withMeters, log } = kit;
  const done = { ...regime.plot, stage: 'chiusa', outcome: kind, endedWeek: week };
  const still = { ...regime, plot: done, pending: null, coup: { stage: 'resolved', week, support: 0, leader: null } };
  if (kind === 'sciolto') return log(still, date, 'La congiura si scioglie: nessuno saprà mai chi c’era.', 'azione');
  if (kind === 'riuscito') {
    const old = still.head;
    let next = setForm({ ...still, head: { name: leaderName(regime), title: 'Capo della giunta', age: regime.flags?.playerAge ?? 50, health: 82, approval: 46, player: true }, phase: 'transizione', juntaSince: week }, 'giunta-militare', date, 'Colpo di Stato riuscito');
    next = withMeters(next, { legitimacy: -14, stability: -8, loyalty: 12, repression: 16, dissent: 8, resentment: 8 });
    return sceneOf(next, 'colpo-di-stato', date, `Colpo di Stato: ${old?.name ?? 'il vertice'} è deposto`);
  }
  if (kind === 'compromesso') {
    let next = restored(still, date, week, 'La congiura si ferma a un passo dal colpo: nasce un governo di unità nazionale');
    next = withMeters(next, { legitimacy: 4, stability: 8, loyalty: 4, dissent: -6 });
    return sceneOf(next, 'ripristino', date, 'Un governo di unità nazionale');
  }
  let next = restored(still, date, week, 'Il colpo di Stato fallisce: ordine costituzionale ripristinato');
  next = withMeters(next, { legitimacy: 8, stability: 12, loyalty: 6, repression: 8 });
  return sceneOf(next, 'ripristino', date, 'La congiura è sventata');
}

export function plotActions({ act, withMeters, kit }) {
  const on = { needs: r => plotActive(r), needsLabel: 'Serve una congiura tua in corso.' };
  const recruit = (id, faction, label, detail, price, gain, risk, line, after = r => r) => act(id, 'congiura', CRISIS, label, detail, price, (r, c) => {
    const lucky = (c.rand ?? Math.random)();
    const got = lucky < 0.2 ? Math.round(gain * 0.4) : gain + Math.round(lucky * 6);
    return { regime: after(moved(r, faction, got, lucky < 0.2 ? risk * 2 : risk)), fx: {}, line: lucky < 0.2 ? 'Il contatto esita: poco appoggio e qualche voce di troppo.' : line };
  }, { ap: 1, cooldown: 1, ...on });
  return [
    act('congiura-avvia', 'congiura', CRISIS, 'Organizza la tua congiura', 'La svolta la guidi tu: quattro ambienti da conquistare, una copertura che si consuma, e un solo tentativo.', 6, (r, c) => ({
      regime: mirror({ ...r, pending: r.pending?.kind === 'golpe' ? null : r.pending, plot: { stage: 'trama', since: c.week, factions: { comandi: r.coup?.stage === 'plotting' ? Math.round(clamp(r.coup.support * 0.4)) : 8, apparati: 6, palazzo: 6, piazza: Math.round(clamp(r.meters.dissent * 0.2)) }, exposure: 10, outcome: null } }),
      fx: { stability: -1 }, line: 'La congiura è tua: da oggi ogni passo conta.'
    }), { cooldown: 12, needs: r => !plotActive(r), needsLabel: 'La tua congiura è già in corso.' }),
    recruit('congiura-comandi', 'comandi', 'Avvicina i comandi', 'Ufficiali, caserme e ordini: il peso più grande, e il rischio più alto.', 4, 16, 9, 'Due comandanti dicono di sì, a condizione di restare al loro posto.'),
    recruit('congiura-apparati', 'apparati', 'Lavora su prefetture e polizia', 'Chi controlla le strade e i telefoni il giorno decisivo.', 3, 15, 7, 'Un prefetto e due questori guarderanno altrove.'),
    recruit('congiura-palazzo', 'palazzo', 'Cerca alleati in Parlamento', 'Una copertura politica: deputati, consiglieri, finanziatori.', 3, 15, 6, 'Un gruppo di parlamentari è pronto a votare i poteri straordinari.'),
    recruit('congiura-piazza', 'piazza', 'Accendi la piazza', 'Comizi, giornali amici, disordini: la scusa per intervenire.', 2, 14, 5, 'Le piazze si scaldano: c’è chi chiede ordine a qualunque costo.', r => withMeters(r, { dissent: 4, stability: -3 })),
    act('congiura-copertura', 'congiura', CRISIS, 'Copri le tracce', 'Riunioni sospese, messaggeri cambiati: meno esposizione, qualche alleato si raffredda.', 2, r => ({ regime: mirror({ ...r, plot: { ...r.plot, exposure: clamp(r.plot.exposure - 22), factions: Object.fromEntries(Object.entries(r.plot.factions).map(([key, value]) => [key, clamp(value - 3)])) } }), fx: {}, line: 'Le tracce vengono cancellate: per un po’ nessuno fa domande.' }), { ap: 1, cooldown: 3, ...on }),
    act('congiura-agisci', 'congiura', CRISIS, 'Fissa la data e agisci', 'Il tentativo è uno solo: potere, compromesso o arresto. L’appoggio deve essere già largo.', 8, (r, c) => {
      const chance = plotChance(r), roll = (c.rand ?? Math.random)() * 100;
      const kind = roll < chance ? 'riuscito' : roll < chance + COMPROMISE_BAND ? 'compromesso' : 'fallito';
      const line = kind === 'riuscito' ? 'Colpo di Stato riuscito: il potere è nelle tue mani.' : kind === 'compromesso' ? 'Il colpo si ferma a metà: tratti la tua uscita in un governo di unità nazionale.' : 'Il colpo di Stato fallisce: i tuoi vengono arrestati.';
      return { regime: close(r, kind, c, kit), fx: kind === 'riuscito' ? { trust: -6, stability: -6, governmentCrisis: true } : kind === 'compromesso' ? { stability: 2 } : { trust: -3, stability: 4 }, line };
    }, { ap: 2, cooldown: 1, needs: r => plotActive(r) && plotSupport(r.plot) >= PLOT_MIN_SUPPORT, needsLabel: 'Alla tua congiura manca ancora appoggio.' }),
    act('congiura-sciogli', 'congiura', CRISIS, 'Sciogli la congiura', 'Ti fermi prima che sia tardi: nessun arresto, ma i comandi non dimenticano.', 0, (r, c) => ({ regime: withMeters(close(r, 'sciolto', c, kit), { loyalty: -2 }), fx: {}, line: 'La congiura si scioglie in silenzio.' }), on)
  ];
}

// The laws of the Kingdom: in force until revoked. `week` is what each one moves every week.
export const EDICTS = Object.freeze({
  guardia: { label: 'Editto della Guardia reale', detail: 'Una guardia fedele solo al Sovrano: l’apparato resta saldo, la cassa si svuota.', week: { loyalty: 0.35, resentment: 0.05 }, purse: -0.6 },
  censura: { label: 'Editto sulla stampa', detail: 'Ogni foglio passa dalla Corte: il dissenso si nasconde, la legittimità si consuma.', week: { dissent: -0.4, repression: 0.3, legitimacy: -0.15 }, purse: 0 },
  ordini: { label: 'Consiglio dei tre ordini', detail: 'Nobiltà, clero e città consigliano il Re: più legittimità, più fazioni a corte.', week: { legitimacy: 0.25, dissent: -0.2 }, purse: 0, court: 0.4 },
  catasto: { label: 'Riforma del catasto', detail: 'Le terre pagano secondo quello che rendono: cassa piena, grandi casate scontente.', week: { dissent: 0.1, resentment: 0.1, loyalty: -0.15 }, purse: 0.9 }
});
export const SUCCESSIONS = Object.freeze({
  primogenitura: { label: 'Primogenitura', detail: 'La Corona passa al primo nato della casa: nessuna sorpresa.', week: { stability: 0.12 }, court: -0.1 },
  designazione: { label: 'Designazione del Sovrano', detail: 'Il Re sceglie il proprio erede: apparato attento, corte in gara.', week: { loyalty: 0.15 }, court: 0.4 },
  casate: { label: 'Elezione delle grandi casate', detail: 'Le casate votano tra i principi: corte placata, Corona meno forte.', week: { resentment: -0.1, loyalty: -0.08 }, court: -0.45 }
});

export function kingdomActions({ act, withMeters, moveOwn }) {
  const edicts = Object.entries(EDICTS).flatMap(([id, spec]) => [
    act(`editto-${id}`, 'leggi', KINGDOM, spec.label, spec.detail, 4, (r, c) => ({ regime: { ...r, edicts: { ...(r.edicts ?? {}), [id]: c.week } }, fx: {}, line: `È legge del Regno: ${spec.label}.` }), { ap: 1, cooldown: 8, needs: r => r.edicts?.[id] == null, needsLabel: 'L’editto è già in vigore.' }),
    act(`revoca-${id}`, 'leggi', KINGDOM, `Revoca: ${spec.label}`, 'La legge decade: finiscono i suoi effetti, nel bene e nel male.', 2, r => { const { [id]: _gone, ...rest } = r.edicts ?? {}; return { regime: withMeters({ ...r, edicts: rest }, { stability: -2 }), fx: {}, line: `Revocato: ${spec.label}.` }; }, { cooldown: 8, needs: r => r.edicts?.[id] != null, needsLabel: 'L’editto non è in vigore.', hideWhenBlocked: true })
  ]);
  const succession = Object.entries(SUCCESSIONS).map(([id, spec]) => act(`successione-${id}`, 'successione', KINGDOM, `Legge di successione: ${spec.label}`, spec.detail, 5, r => ({
    regime: withMeters({ ...r, succession: id, heir: r.heir && id !== 'primogenitura' ? { ...r.heir, approval: clamp(r.heir.approval + (id === 'casate' ? 4 : 2)) } : r.heir }, { stability: r.succession ? -4 : -1 }), fx: {}, line: `La successione segue ora una nuova regola: ${spec.label}.`
  }), { cooldown: 26, needs: r => r.succession !== id, needsLabel: 'È la regola in vigore.' }));
  return [...edicts, ...succession];
}

export const SPECIAL_ACCESS = Object.freeze({
  ...Object.fromEntries(['congiura-avvia', 'congiura-comandi', 'congiura-apparati', 'congiura-palazzo', 'congiura-piazza', 'congiura-copertura', 'congiura-agisci', 'congiura-sciogli'].map(id => [id, { caps: ['regime-head', 'regime-institutions', 'regime-officer', 'regime-opposition', 'regime-party'] }])),
  ...Object.fromEntries([...Object.keys(EDICTS).flatMap(id => [`editto-${id}`, `revoca-${id}`]), ...Object.keys(SUCCESSIONS).map(id => `successione-${id}`)].map(id => [id, { caps: ['regime-head'] }]))
});

// The choices that only these modes ask. `roles: null` = whoever plays decides (it is the player's own business).
export function specialDecisions({ opt, withMeters, kit, everyRole }) {
  const hide = (r, exposure, faction = null, gain = 0) => mirror({ ...r, plot: { ...r.plot, exposure: clamp(r.plot.exposure + exposure), factions: faction ? { ...r.plot.factions, [faction]: clamp(r.plot.factions[faction] + gain) } : r.plot.factions } });
  return {
    'congiura-sospetti': {
      title: 'Qualcuno fa domande sulla congiura', roles: everyRole, text: () => 'Un magistrato ha due nomi. Se arriva al terzo, arriva a te.', options: [
        opt('sparire', 'Sospendi tutto per un po’', 'La pista si raffredda, gli alleati anche.', 3, r => ({ regime: hide(r, -30, 'comandi', -8), fx: {}, line: 'La congiura tace: il magistrato resta con due nomi.' })),
        opt('comprare', 'Compra il silenzio', 'Costa capitale politico; se la voce gira, peggio.', 8, (r, c) => { const ok = (c.rand ?? Math.random)() < 0.65; return { regime: hide(r, ok ? -38 : 18), fx: {}, line: ok ? 'Il fascicolo finisce in fondo a un cassetto.' : 'Il tentativo di comprare il silenzio viene annotato.' }; }),
        opt('accelerare', 'Accelera i preparativi', 'Più appoggi subito, molta più esposizione.', 0, r => ({ regime: withMeters(hide(r, 16, 'comandi', 10), { stability: -3 }), fx: { stability: -1 }, line: 'Si accelera: non c’è più tempo da perdere.' }), { default: true })
      ]
    },
    'conflitto-poteri': {
      title: 'Scontro tra i poteri dello Stato', roles: null, text: () => 'Il Governo vuole poteri straordinari, le Camere li negano, la Corte è chiamata a decidere. Da che parte sta il vertice?', options: [
        opt('camere', 'Stai con il Parlamento', 'Legittimità in più, il Governo si indebolisce.', 3, r => ({ regime: withMeters(r, { legitimacy: 5, stability: -3, opposition: -2 }), fx: { trust: 1 }, line: 'Il Parlamento vince il braccio di ferro.' })),
        opt('governo', 'Stai con il Governo', 'Si decide in fretta, l’opposizione grida al sopruso.', 3, r => ({ regime: withMeters(r, { stability: 5, legitimacy: -5, dissent: 4, opposition: 3 }), fx: { trust: -1 }, line: 'Il Governo ottiene i poteri straordinari.' })),
        opt('corte', 'Aspetta la Corte', 'Nessuno vince oggi: il Paese resta sospeso.', 0, r => ({ regime: withMeters(r, { stability: -1 }), fx: {}, line: 'Tutto resta fermo in attesa della sentenza.' }), { default: true })
      ]
    }
  };
}

// One week of what these modes add: the laws in force, the cover of the plot that wears out, its discovery, the conflict between powers.
export function specialWeek(regime, { week, date, rand }, kit) {
  let next = regime;
  const lines = [], fx = {};
  if (next.ended) return { regime: next, lines, fx };
  if (next.form === 'monarchia-assoluta') {
    for (const id of Object.keys(next.edicts ?? {})) { const law = EDICTS[id]; if (!law) continue; next = kit.withMeters(kit.moveOwn(next, law.purse), law.week); if (law.court) next = { ...next, courtFactions: clamp((next.courtFactions ?? 40) + law.court) }; }
    const rule = SUCCESSIONS[next.succession];
    if (rule) next = { ...kit.withMeters(next, rule.week), courtFactions: clamp((next.courtFactions ?? 40) + rule.court) };
  }
  if (plotActive(next)) {
    const exposure = clamp(next.plot.exposure + 1.5 + rand() * 2.5 + Math.max(0, next.meters.repression - 30) * 0.05);
    next = mirror({ ...next, plot: { ...next.plot, exposure } });
    if (exposure >= 100) { next = kit.log(close(next, 'fallito', { date, week }, kit), date, 'La congiura è scoperta: arresti nella notte.', 'svolta'); lines.push('La congiura è scoperta: arresti nella notte.'); fx.stability = 4; }
    else if (exposure >= 55 && !next.pending && week - (next.plot.asked ?? -99) >= 5) { next = { ...next, plot: { ...next.plot, asked: week }, pending: { kind: 'congiura-sospetti', week } }; lines.push('Qualcuno fa domande sulla congiura: tocca a te decidere.'); }
  }
  if (next.form === 'repubblica-in-crisi' && !next.pending && week - (next.conflictWeek ?? next.startWeek ?? 0) >= 11) { next = { ...next, conflictWeek: week, pending: { kind: 'conflitto-poteri', week } }; lines.push('Governo, Camere e Corte si scontrano sui poteri straordinari.'); }
  return { regime: next, lines, fx };
}
