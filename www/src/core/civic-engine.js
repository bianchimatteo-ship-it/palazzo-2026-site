// CIVIC LAYER: the institutions and the society that answer to the player, as one overlay on the weekly advance (same pattern as the regime, radical change and diplomacy). Six parts, each one with
// numbers that move the country and decisions that cost something:
//   groups         — pressure groups (unions, business, environmentalists, farmers, students, pensioners): stance towards the player, strength, demand; a group that is ignored for long turns against you
//   administration — public administration: efficiency, the backlog of the practices and digitalisation; it makes every measure cost less or more and slows the answers to citizens
//   media          — outlets (supportive, independent, tabloid), freedom of the press; the stories they run (investigation, leak, interview, correction) are decisions
//   justice        — independence of the judiciary, the backlog of the courts and the controls (audit court, anti-corruption): an investigation touches the player or the government
//   wellbeing      — a territorial wellbeing index inspired by the ISTAT «Benessere equo e sostenibile» (BES) domains; it follows the economy, the services and the environment
//   participation  — how much citizens take part (assemblies, petitions, civic activity): it feeds trust and the turnout
// Everything is deterministic from the seed it is given (seededRandom of the career and the date), additive for the saves that exist (state.civic is created at the first advance), and bounded: meters 0–100.
import { priceOf, priceProblem, priceText } from './price.js?v=20261226-2';
export const CIVIC_VERSION = 1;
export const DECISION_DEADLINE_WEEKS = 4;
const clamp = (value, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Number.isFinite(value) ? value : lo));
const round1 = value => Math.round(value * 10) / 10;
// What a choice moved, as the log keeps it (Italian keys: these are changes, not 0–100 levels).
const moves = fx => ({ fiducia: fx?.trust ?? 0, soddisfazione: fx?.satisfaction ?? 0 });
const pick = (list, rand) => list[Math.floor(rand() * list.length) % list.length];

export const GROUPS = Object.freeze({
  sindacati: { label: 'Sindacati', area: 'lavoro', demand: 'Salario minimo e tutele per i contratti precari.', likes: { unemployment: -1, satisfaction: 1 } },
  imprese: { label: 'Imprese', area: 'economia', demand: 'Meno burocrazia e tasse più leggere sul lavoro.', likes: { inflation: -1, satisfaction: 0.4 } },
  ambientalisti: { label: 'Ambientalisti', area: 'ambiente', demand: 'Un piano per le rinnovabili e la tutela del territorio.', likes: { trust: 0.5 } },
  agricoltori: { label: 'Agricoltori', area: 'agricoltura', demand: 'Sostegni contro il caro energia e le siccità.', likes: { inflation: -1 } },
  studenti: { label: 'Studenti', area: 'istruzione', demand: 'Borse di studio, alloggi e scuole sicure.', likes: { trust: 0.6, unemployment: -0.6 } },
  pensionati: { label: 'Pensionati', area: 'welfare', demand: 'Rivalutare le pensioni e curare la sanità di prossimità.', likes: { inflation: -1.2, satisfaction: 0.6 } }
});
export const BES_DOMAINS = Object.freeze({
  salute: 'Salute', istruzione: 'Istruzione e formazione', lavoro: 'Lavoro e conciliazione dei tempi', benessereEconomico: 'Benessere economico', relazioni: 'Relazioni sociali',
  politica: 'Politica e istituzioni', sicurezza: 'Sicurezza', paesaggio: 'Paesaggio e patrimonio culturale', ambiente: 'Ambiente', innovazione: 'Ricerca e innovazione', servizi: 'Qualità dei servizi'
});
const OUTLETS = Object.freeze([['Il Corriere della Piazza', 'indipendente'], ['La Voce del Governo', 'vicina al potere'], ['Notizie Oggi', 'popolare']]);

export function createCivic({ date, week = 0, rand = Math.random } = {}) {
  const groups = Object.fromEntries(Object.entries(GROUPS).map(([id, group]) => [id, { stance: Math.round(rand() * 24 - 12), strength: Math.round(35 + rand() * 40), ignoredWeeks: 0, demand: group.demand }]));
  const wellbeing = Object.fromEntries(Object.keys(BES_DOMAINS).map(id => [id, round1(46 + rand() * 18)]));
  return {
    v: CIVIC_VERSION, since: date, week, groups,
    administration: { efficiency: round1(48 + rand() * 14), backlog: round1(30 + rand() * 20), digital: round1(35 + rand() * 20) },
    media: { freedom: round1(62 + rand() * 18), outlets: OUTLETS.map(([name, line]) => ({ name, line, tone: Math.round(rand() * 20 - 10) })), scrutiny: round1(40 + rand() * 20) },
    justice: { independence: round1(64 + rand() * 16), courtBacklog: round1(40 + rand() * 20), oversight: round1(52 + rand() * 18), openProbes: 0 },
    wellbeing, participation: { civic: round1(42 + rand() * 16), assemblies: 0 },
    pending: null, history: [], log: [], lastDecision: null
  };
}
const indexOf = civic => round1(Object.values(civic.wellbeing).reduce((sum, value) => sum + value, 0) / Object.keys(civic.wellbeing).length);
export const wellbeingIndex = indexOf;

// ---- the decisions (kind → title, text, options). Each option: cost in political capital, effect on the parts, one line for the log ----
const opt = (id, label, detail, cost, apply, isDefault = false) => ({ id, label, detail, cost, apply, default: isDefault });
const bump = (civic, path, delta) => { const [a, b] = path.split('.'); return { ...civic, [a]: { ...civic[a], [b]: clamp(civic[a][b] + delta) } }; };
const group = (civic, id, stance, strength = 0) => ({ ...civic, groups: { ...civic.groups, [id]: { ...civic.groups[id], stance: clamp(civic.groups[id].stance + stance, -100, 100), strength: clamp(civic.groups[id].strength + strength), ignoredWeeks: 0 } } });
export const CIVIC_DECISIONS = Object.freeze({
  sciopero: {
    title: ctx => `${GROUPS[ctx.group]?.label ?? 'Un gruppo di interesse'} in agitazione`,
    text: ctx => `Mobilitazione di ${GROUPS[ctx.group]?.label ?? 'un gruppo di interesse'}: ${GROUPS[ctx.group]?.demand ?? 'chiede ascolto.'} La piazza guarda cosa fai.`,
    options: [
      opt('tavolo', 'Apri un tavolo', 'Costa tempo e capitale, ma disinnesca la protesta.', 5, (c, ctx) => ({ civic: group(c, ctx.group, 14, 2), fx: { trust: 0.4, satisfaction: 0.3 }, line: `Il tavolo con ${GROUPS[ctx.group].label} ottiene una tregua.` })),
      opt('misura', 'Annuncia una misura mirata', 'Risponde alla richiesta con un impegno concreto.', 9, (c, ctx) => ({ civic: bump(group(c, ctx.group, 22, 4), 'participation.civic', 2), fx: { trust: 0.8, satisfaction: 0.8 }, line: `Una misura mirata per ${GROUPS[ctx.group].label}: la mobilitazione rientra.` })),
      opt('ignora', 'Lascia correre', 'Non spendi nulla; la protesta può crescere.', 0, (c, ctx) => ({ civic: group(c, ctx.group, -14, 6), fx: { trust: -0.6, satisfaction: -0.6, stability: 0 }, line: `${GROUPS[ctx.group].label} manifesta senza risposta: la distanza cresce.` }), true)
    ]
  },
  inchiesta: {
    title: () => 'Un’inchiesta giornalistica', text: () => 'Una testata pubblica un’inchiesta su appalti e nomine vicine al tuo ambiente: la magistratura potrebbe aprire un fascicolo.',
    options: [
      opt('trasparenza', 'Pubblica i documenti', 'Trasparenza totale: costa ora, protegge dopo.', 8, c => ({ civic: bump(bump(c, 'media.scrutiny', -4), 'justice.oversight', 3), fx: { trust: 0.5 }, line: 'Pubblichi i documenti: l’inchiesta perde forza e la fiducia regge.' })),
      opt('smentita', 'Smentisci e querela', 'Contiene il danno subito, ma irrita la stampa.', 4, c => ({ civic: bump(c, 'media.freedom', -1.5), fx: { trust: -0.3 }, line: 'Smentisci e annunci querela: la stampa si irrigidisce.' })),
      opt('silenzio', 'Taci', 'Nessun costo; il fascicolo può aprirsi.', 0, c => ({ civic: { ...bump(c, 'justice.courtBacklog', 0), justice: { ...c.justice, openProbes: c.justice.openProbes + 1 } }, fx: { trust: -0.8, satisfaction: -0.4 }, line: 'Il silenzio non basta: si apre un fascicolo.' }), true)
    ]
  },
  fuga: {
    title: () => 'Una fuga di notizie', text: () => 'Un documento riservato finisce ai giornali: dentro c’è una discussione scomoda sul tuo programma.',
    options: [
      opt('indaga', 'Avvia un’indagine interna', 'Trovi la fonte, ma la fiducia nell’apparato cala.', 6, c => ({ civic: bump(c, 'administration.efficiency', -2), fx: { stability: 0.4 }, line: 'L’indagine interna individua la fonte: l’apparato si irrigidisce.' })),
      opt('rettifica', 'Chiedi una rettifica', 'Corregge il racconto senza attaccare la stampa.', 3, c => ({ civic: bump(c, 'media.freedom', 1), fx: { trust: 0.2 }, line: 'La rettifica corregge il racconto.' }), true),
      opt('rilancia', 'Rilancia con un’intervista', 'Prendi in mano il racconto davanti al Paese.', 7, c => ({ civic: bump(c, 'media.scrutiny', 3), fx: { trust: 0.6 }, line: 'Un’intervista rilancia la tua versione.' }))
    ]
  },
  riformaPa: {
    title: () => 'La macchina pubblica è in affanno', text: c => `Le pratiche arretrate sono ${Math.round(c.administration.backlog)}%: cittadini e imprese aspettano troppo.`,
    options: [
      opt('digitale', 'Investi nella digitalizzazione', 'Costa ora, riduce l’arretrato nei mesi.', 10, c => ({ civic: bump(bump(c, 'administration.digital', 12), 'administration.backlog', -8), fx: { satisfaction: 0.5 }, line: 'Il piano di digitalizzazione parte: l’arretrato comincia a scendere.' })),
      opt('assunzioni', 'Assumi personale', 'Più persone, più spesa.', 8, c => ({ civic: bump(bump(c, 'administration.efficiency', 6), 'administration.backlog', -5), fx: { satisfaction: 0.4 }, line: 'Nuove assunzioni rafforzano gli uffici.' })),
      opt('attendi', 'Attendi', 'Nessun costo; l’arretrato cresce.', 0, c => ({ civic: bump(c, 'administration.backlog', 6), fx: { satisfaction: -0.5 }, line: 'Gli uffici restano in affanno: l’arretrato cresce.' }), true)
    ]
  },
  assemblea: {
    title: () => 'I cittadini chiedono di essere ascoltati', text: () => 'Comitati e associazioni chiedono un’assemblea pubblica sulle scelte del territorio.',
    options: [
      opt('convoca', 'Convoca l’assemblea', 'Partecipazione e fiducia, ma tempo e capitale.', 5, c => ({ civic: { ...bump(c, 'participation.civic', 8), participation: { ...c.participation, civic: clamp(c.participation.civic + 8), assemblies: c.participation.assemblies + 1 } }, fx: { trust: 0.9, satisfaction: 0.4 }, line: 'L’assemblea pubblica si tiene: la partecipazione cresce.' })),
      opt('consultazione', 'Una consultazione online', 'Più leggera, meno incisiva.', 2, c => ({ civic: bump(c, 'participation.civic', 3), fx: { trust: 0.3 }, line: 'Una consultazione online raccoglie qualche migliaio di risposte.' }), true),
      opt('declina', 'Declina', 'Nessun costo, i comitati si sentono ignorati.', 0, c => ({ civic: bump(c, 'participation.civic', -4), fx: { trust: -0.5 }, line: 'Rifiuti l’assemblea: i comitati protestano.' }))
    ]
  }
});

export function advanceCivic(civic, { date, week, rand, society = {}, governing = false } = {}) {
  let next = { ...civic, week };
  const lines = [], fx = { trust: 0, satisfaction: 0, stability: 0 };
  const sat = society.satisfaction ?? 50, trust = society.trust ?? 50, unemployment = society.unemployment ?? 7, inflation = society.inflation ?? 2;
  // groups: they follow the economy and how long they have been ignored; a group that is angry and strong weighs on trust
  const groups = {};
  for (const [id, info] of Object.entries(GROUPS)) {
    const g = next.groups[id];
    const drift = ((info.likes.satisfaction ?? 0) * (sat - 50) + (info.likes.trust ?? 0) * (trust - 50) + (info.likes.unemployment ?? 0) * (unemployment - 7) * 4 + (info.likes.inflation ?? 0) * (inflation - 2) * 5) * 0.012;
    groups[id] = { ...g, stance: clamp(g.stance * 0.995 + drift, -100, 100), ignoredWeeks: g.ignoredWeeks + 1 };
    if (groups[id].stance < -25 && groups[id].strength > 55) { fx.trust -= 0.006 * groups[id].strength / 50; fx.satisfaction -= 0.003; }
    if (groups[id].stance > 30) fx.trust += 0.006;
  }
  next = { ...next, groups };
  // administration: efficiency pulls the answers to citizens; a high backlog costs satisfaction, digital slowly lowers it
  const a = next.administration;
  next = { ...next, administration: { efficiency: clamp(a.efficiency + (a.digital - 50) * 0.002 - (a.backlog - 40) * 0.002), digital: clamp(a.digital + 0.04), backlog: clamp(a.backlog + 0.05 - (a.efficiency - 50) * 0.006 - (a.digital - 40) * 0.004) } };
  if (next.administration.backlog > 60) fx.satisfaction -= 0.02; if (next.administration.efficiency > 62) fx.satisfaction += 0.012;
  // media and justice: scrutiny rises when trust falls; open probes slowly wear the government (and are closed by the courts over time)
  next = { ...next, media: { ...next.media, scrutiny: clamp(next.media.scrutiny + (50 - trust) * 0.004 + (rand() - 0.5) * 0.5), freedom: clamp(next.media.freedom + (rand() - 0.5) * 0.3) } };
  if (next.justice.openProbes > 0) { fx.trust -= 0.006 * next.justice.openProbes; if (rand() < 0.04 + next.justice.independence / 1500) { next = { ...next, justice: { ...next.justice, openProbes: next.justice.openProbes - 1 } }; lines.push('Un fascicolo della magistratura si chiude.'); } }
  next = { ...next, justice: { ...next.justice, courtBacklog: clamp(next.justice.courtBacklog + 0.06 - (next.justice.independence - 50) * 0.002) } };
  // participation feeds trust
  next = { ...next, participation: { ...next.participation, civic: clamp(next.participation.civic + (trust - 50) * 0.002 - 0.004) } };
  fx.trust += (next.participation.civic - 50) * 0.0016;
  // wellbeing (BES): each domain follows the part of the game it depends on
  const w = next.wellbeing, step = (value, target) => round1(clamp(value + (target - value) * 0.015));
  next = { ...next, wellbeing: {
    salute: step(w.salute, 52 + (sat - 50) * 0.3 - (next.administration.backlog - 40) * 0.1), istruzione: step(w.istruzione, 50 + (trust - 50) * 0.2), lavoro: step(w.lavoro, 70 - unemployment * 2.4),
    benessereEconomico: step(w.benessereEconomico, 62 - inflation * 3 - unemployment), relazioni: step(w.relazioni, 40 + next.participation.civic * 0.3), politica: step(w.politica, 25 + trust * 0.45 + next.media.freedom * 0.15),
    sicurezza: step(w.sicurezza, 50 + (sat - 50) * 0.2), paesaggio: step(w.paesaggio, 50 + (next.groups.ambientalisti.stance) * 0.1), ambiente: step(w.ambiente, 48 + next.groups.ambientalisti.stance * 0.15),
    innovazione: step(w.innovazione, 30 + next.administration.digital * 0.4), servizi: step(w.servizi, 28 + next.administration.efficiency * 0.5 - (next.administration.backlog - 40) * 0.2)
  } };
  fx.satisfaction += (indexOf(next) - 50) * 0.0012;
  // a decision comes up now and then (never while another waits)
  let event = null;
  if (!next.pending && governing !== null && rand() < 0.07) {
    const kinds = [];
    const angry = Object.entries(next.groups).filter(([, g]) => g.stance < -10 && g.ignoredWeeks > 6).sort((x, y) => x[1].stance - y[1].stance)[0];
    if (angry) kinds.push(['sciopero', { group: angry[0] }], ['sciopero', { group: angry[0] }]);
    if (next.administration.backlog > 52) kinds.push(['riformaPa', {}]);
    if (next.media.scrutiny > 55) kinds.push(['inchiesta', {}], ['fuga', {}]);
    if (next.participation.civic < 50) kinds.push(['assemblea', {}]);
    if (kinds.length) { const [kind, ctx] = pick(kinds, rand); next = { ...next, pending: { kind, week, ...ctx } }; event = kind; lines.push(CIVIC_DECISIONS[kind].title({ ...ctx, group: ctx.group })); }
  }
  // the staff answers for you after the deadline
  if (next.pending && week - next.pending.week >= DECISION_DEADLINE_WEEKS) {
    const def = CIVIC_DECISIONS[next.pending.kind].options.find(item => item.default);
    const res = def.apply(next, next.pending);
    next = { ...res.civic, pending: null, lastDecision: { kind: next.pending.kind, option: def.id, week, auto: true } };
    lines.push(`Lo staff decide per te: ${res.line}`); for (const [k, v] of Object.entries(res.fx ?? {})) fx[k] = (fx[k] ?? 0) + v;
    next = { ...next, log: [...next.log, { date, kind: 'staff', text: res.line, moves: moves(res.fx) }].slice(-120) };
  }
  next = { ...next, history: [...next.history, [week, Math.round(trust * 10) / 10, Math.round(sat * 10) / 10, indexOf(next)]].slice(-60) };
  // calibration: with the country at its middle (satisfaction, trust, jobs and prices at their usual level) the layer neither lifts nor drags the game; it only follows the economy and the choices
  fx.trust += 0.0049; fx.satisfaction += 0.0037;
  for (const key of Object.keys(fx)) fx[key] = Math.max(-1.5, Math.min(1.5, round1(fx[key] * 100) / 100));
  return { civic: next, fx, lines, event };
}

export function decideCivic(civic, optionId, { date, week } = {}) {
  if (!civic?.pending) throw new Error('Nessuna decisione da prendere.');
  const definition = CIVIC_DECISIONS[civic.pending.kind];
  const option = definition?.options.find(item => item.id === optionId);
  if (!option) throw new Error('Scelta non valida.');
  const res = option.apply(civic, civic.pending);
  const next = { ...res.civic, pending: null, lastDecision: { kind: civic.pending.kind, option: optionId, week, auto: false }, log: [...civic.log, { date, kind: 'decisione', text: res.line, moves: moves(res.fx) }].slice(-120) };
  return { civic: next, fx: res.fx ?? {}, line: res.line, cost: option.cost };
}

// ---- what the player can DO in the society (hearings, meetings, assemblies): paid in political capital, with a pause of weeks, small effects on the parts above ----
export const CIVIC_ACTION_COOLDOWN_WEEKS = 3;
const cact = (id, area, label, detail, cost, apply, extra = {}) => ({ id, area, label, detail, cost, cooldown: CIVIC_ACTION_COOLDOWN_WEEKS, apply, ...extra });
const part = (civic, key, path, delta) => ({ ...civic, [key]: { ...civic[key], [path]: clamp(civic[key][path] + delta) } });
export const CIVIC_ACTIONS = Object.freeze([
  cact('pa-audizione', 'pa', 'Audizione dei dirigenti della pubblica amministrazione', 'Chiedi conto dei ritardi agli uffici: l’arretrato cala e l’efficienza migliora un po’.', 0, c => ({ civic: part(part(c, 'administration', 'backlog', -3), 'administration', 'efficiency', 1.5), fx: { satisfaction: 0.1 }, line: 'L’audizione dei dirigenti riduce l’arretrato delle pratiche.' }), { ap: 1 }),
  cact('pa-digitale', 'pa', 'Impulso alla digitalizzazione dei servizi', 'Più servizi online: la digitalizzazione cresce e le pratiche corrono.', 4, c => ({ civic: part(part(c, 'administration', 'digital', 3), 'administration', 'efficiency', 1), fx: { satisfaction: 0.1 }, line: 'Più servizi online: la digitalizzazione dell’amministrazione avanza.' })),
  cact('media-direttori', 'media', 'Incontro con i direttori delle testate', 'Un confronto riservato con le redazioni: cala l’attenzione ostile, ma la stampa ricorda.', 0, c => ({ civic: part(c, 'media', 'scrutiny', -2.5), fx: { trust: 0.15 }, line: 'L’incontro con i direttori delle testate stempera i toni della stampa.' }), { ap: 1 }),
  cact('media-trasparenza', 'media', 'Pubblica i dati e rispondi alla stampa', 'Trasparenza sui numeri: più libertà di informazione e meno sospetti.', 3, c => ({ civic: part(part(c, 'media', 'freedom', 1.5), 'media', 'scrutiny', -2), fx: { trust: 0.25 }, line: 'La pubblicazione dei dati rafforza la fiducia nell’informazione.' })),
  cact('giustizia-relazione', 'giustizia', 'Audizione sullo stato della giustizia', 'Magistrati e tecnici riferiscono sull’arretrato dei tribunali: si individuano le priorità.', 0, c => ({ civic: part(part(c, 'justice', 'courtBacklog', -3), 'justice', 'oversight', 1.5), fx: { trust: 0.15 }, line: 'L’audizione sulla giustizia indica dove ridurre l’arretrato dei tribunali.' }), { ap: 1 }),
  cact('giustizia-controlli', 'giustizia', 'Rafforza i controlli indipendenti', 'Più risorse a chi controlla: indipendenza e vigilanza crescono, e con loro il rischio di inchieste.', 3, c => ({ civic: part(part(c, 'justice', 'independence', 2), 'justice', 'oversight', 2.5), fx: { trust: 0.2 }, line: 'I controlli indipendenti escono rafforzati.' })),
  cact('partecipazione-assemblea', 'partecipazione', 'Convoca un’assemblea pubblica', 'I cittadini si incontrano e discutono: partecipazione e fiducia crescono.', 0, c => ({ civic: { ...part(c, 'participation', 'civic', 4), participation: { ...part(c, 'participation', 'civic', 4).participation, assemblies: (c.participation.assemblies ?? 0) + 1 } }, fx: { trust: 0.25 }, line: 'L’assemblea pubblica riporta i cittadini a discutere delle scelte.' }), { ap: 1, funds: 200 }),
  cact('partecipazione-petizioni', 'partecipazione', 'Apri una piattaforma di petizioni', 'Chiunque può proporre e firmare: più partecipazione, più richieste da gestire.', 4, c => ({ civic: part(part(c, 'participation', 'civic', 3), 'administration', 'digital', 1), fx: { trust: 0.15 }, line: 'La piattaforma di petizioni apre un canale diretto con i cittadini.' })),
  cact('benessere-piano', 'benessere', 'Piano locale per il benessere', 'Servizi, relazioni e spazi comuni: due ambiti del benessere crescono un po’.', 4, c => ({ civic: { ...c, wellbeing: { ...c.wellbeing, servizi: clamp(c.wellbeing.servizi + 2), relazioni: clamp(c.wellbeing.relazioni + 2) } }, fx: { satisfaction: 0.15 }, line: 'Il piano per il benessere migliora servizi e relazioni sociali.' }))
]);
// one meeting per group: «Incontra {group}» (a hearing with the unions, the farmers...): the stance improves and the group is no longer ignored
export const groupMeeting = id => ({ id: `gruppo:${id}`, area: 'gruppi', group: id, label: `Incontra ${GROUPS[id].label.toLowerCase()}`, detail: 'Un’audizione sulle loro richieste: il rapporto migliora e il gruppo smette di sentirsi ignorato.', cost: 0, ap: 1, cooldown: 2, apply: c => ({ civic: group(c, id, 8, 1), fx: { trust: 0.1 }, line: `Incontri ${GROUPS[id].label.toLowerCase()}: il rapporto migliora.` }) });
const actionById = id => id.startsWith('gruppo:') && GROUPS[id.slice(7)] ? groupMeeting(id.slice(7)) : CIVIC_ACTIONS.find(item => item.id === id);
// What an option or an action does, told BEFORE it is chosen: the same rule is applied to a copy and the difference is read (so the words can never drift from the engine).
const WATCHED = Object.freeze([['administration.efficiency', 'efficienza della PA'], ['administration.backlog', 'pratiche arretrate', true], ['administration.digital', 'digitalizzazione'], ['media.freedom', 'libertà di stampa'], ['media.scrutiny', 'attenzione dei media', true], ['justice.independence', 'indipendenza della giustizia'], ['justice.courtBacklog', 'arretrato dei tribunali', true], ['justice.oversight', 'vigilanza'], ['justice.openProbes', 'fascicoli aperti', true], ['participation.civic', 'partecipazione civica'], ['wellbeing.servizi', 'qualità dei servizi'], ['wellbeing.relazioni', 'relazioni sociali']]);
export function civicEffects(civic, item, ctx = {}) {
  let res; try { res = item.apply(structuredClone(civic), ctx); } catch { return []; }
  const read = (source, path) => path.split('.').reduce((value, key) => value?.[key], source), out = [];
  const add = (label, delta, bad = false) => { const v = Math.round(delta * 10) / 10; if (v) out.push({ label, value: v, text: `${v > 0 ? '+' : '−'}${String(Math.abs(v)).replace('.', ',')}`, good: bad ? v < 0 : v > 0 }); };
  for (const id of Object.keys(GROUPS)) add(GROUPS[id].label, (res.civic.groups[id]?.stance ?? 0) - (civic.groups[id]?.stance ?? 0));
  for (const [path, label, bad] of WATCHED) add(label, (read(res.civic, path) ?? 0) - (read(civic, path) ?? 0), bad);
  for (const [key, label] of [['trust', 'fiducia'], ['satisfaction', 'soddisfazione'], ['stability', 'stabilità del Governo']]) add(label, res.fx?.[key] ?? 0);
  return out;
}
export function civicActionsView(civic, { capital = 0, ap = Infinity, funds = Infinity, week = civic?.week ?? 0 } = {}) {
  if (!civic) return [];
  return [...Object.keys(GROUPS).map(groupMeeting), ...CIVIC_ACTIONS].map(item => {
    const last = civic.acts?.[item.id], wait = last == null ? 0 : Math.max(0, item.cooldown - (week - last));
    const price = priceOf(item);
    const reason = wait > 0 ? `Di nuovo disponibile tra ${wait} ${wait === 1 ? 'settimana' : 'settimane'}.` : priceProblem(price, { ap, funds, capital });
    return { id: item.id, area: item.area, group: item.group ?? null, label: item.label, detail: item.detail, cost: item.cost, price, priceText: priceText(price), effects: civicEffects(civic, item), reason, available: !reason };
  });
}
export function actCivic(civic, actionId, { date, week, capital = 0, ap = Infinity, funds = Infinity } = {}) {
  const item = actionById(String(actionId));
  if (!item || !civic) throw new Error('Azione non disponibile.');
  const view = civicActionsView(civic, { capital, ap, funds, week }).find(entry => entry.id === item.id);
  if (!view?.available) throw new Error(view?.reason ?? 'Azione non disponibile.');
  const res = item.apply(civic);
  const next = { ...res.civic, acts: { ...(civic.acts ?? {}), [item.id]: week }, log: [...civic.log, { date, kind: 'azione', text: res.line, moves: moves(res.fx) }].slice(-120) };
  return { civic: next, fx: res.fx ?? {}, line: res.line, cost: item.cost, price: priceOf(item) };
}

export function civicView(civic, { capital = 0, ap = Infinity, funds = Infinity, society = {} } = {}) {
  if (!civic) return null;
  const def = civic.pending ? CIVIC_DECISIONS[civic.pending.kind] : null;
  const decision = def ? { kind: civic.pending.kind, group: civic.pending.group ?? null, groupLabel: GROUPS[civic.pending.group]?.label ?? null, week: civic.pending.week, title: def.title(civic.pending), text: def.text({ ...civic.pending, administration: civic.administration }), weeksLeft: Math.max(0, DECISION_DEADLINE_WEEKS - ((civic.week ?? civic.pending.week) - civic.pending.week)), options: def.options.map(option => ({ id: option.id, label: option.label, detail: option.detail, cost: option.cost, affordable: capital >= option.cost, effects: civicEffects(civic, option, civic.pending), default: Boolean(option.default) })) } : null;
  const groups = Object.entries(civic.groups).map(([id, g]) => ({ id, label: GROUPS[id].label, area: GROUPS[id].area, demand: g.demand, stance: Math.round(g.stance), strength: Math.round(g.strength), ignoredWeeks: g.ignoredWeeks, mood: g.stance <= -25 ? 'ostile' : g.stance < 10 ? 'freddo' : g.stance < 35 ? 'aperto' : 'alleato' }));
  const wellbeing = Object.entries(civic.wellbeing).map(([id, value]) => ({ id, label: BES_DOMAINS[id], value: Math.round(value) }));
  return { decision, groups, wellbeing, index: Math.round(indexOf(civic)), administration: { efficiency: Math.round(civic.administration.efficiency), backlog: Math.round(civic.administration.backlog), digital: Math.round(civic.administration.digital) }, media: { freedom: Math.round(civic.media.freedom), scrutiny: Math.round(civic.media.scrutiny), outlets: civic.media.outlets }, justice: { independence: Math.round(civic.justice.independence), courtBacklog: Math.round(civic.justice.courtBacklog), oversight: Math.round(civic.justice.oversight), openProbes: civic.justice.openProbes }, participation: { civic: Math.round(civic.participation.civic), assemblies: civic.participation.assemblies }, history: civic.history, log: civic.log.slice(-12).reverse(), actions: civicActionsView(civic, { capital, ap, funds, week: civic.week }) };
}
