// The regime of the ALTERNATIVA family (core/game-modes.js): monarchies, authoritarian regimes and the crisis that ends in a coup (or in the restoration of the constitutional order).
// A classic career has NO regime (state.regime is never created for it): the two families stay apart. Pure functions of the state: week after week the meters drift with the society (trust,
// satisfaction, work, prices), a rare episode can happen (succession, coup, protests, elections run by the regime, the republican movement) and asks the player for a decision; a decision that
// is not taken is taken by the staff after a few weeks (the default option), so the game never stops. A form of State can change (a constitution is granted, a coup succeeds, the order
// is restored, a referendum ends the Crown): every change is written in `transitions` and in the log. Nothing here is decoration: every meter moves the society, the stability of the
// Government or the next episode.
import { SCENARIOS, FORMS, REGIME_ROLES, defaultRegimeRole, regimeRoleCaps } from './game-modes.js?v=20261217-10';
import { priceOf, priceProblem, priceText } from './price.js?v=20261217-10';

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round = value => Math.round(value * 10) / 10;
const pick = (list, rand) => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
export const REGIME_VERSION = 1;
export const DECISION_DEADLINE_WEEKS = 4;
const SOVEREIGNS = ['Vittorio', 'Umberto', 'Carlo Alberto', 'Emanuele', 'Amedeo', 'Ferdinando', 'Alberto', 'Ludovico'];
const HEIRS = ['Elena', 'Costanza', 'Filiberto', 'Aurelio', 'Beatrice', 'Leopoldo', 'Margherita', 'Tommaso'];
const DYNASTIES = ['Casa di Valtara', 'Casa dei Montereale', 'Casa di Aurisina', 'Casa dei Belmonte-Orsini'];
const LEADERS = ['Aldo Ferrante', 'Ruggero Savelli', 'Corrado Mancini', 'Ettore Bardi', 'Gaetano Orsolini', 'Silvio Ranieri'];
const TITLES = { dittatura: 'Capo del regime', 'regime-autoritario': 'Presidente del regime', 'giunta-militare': 'Capo della giunta', 'repubblica-in-crisi': 'Presidente della Repubblica' };

export const METERS = Object.freeze({
  legitimacy: { label: 'Legittimità', good: 'high', hint: 'Quanto il Paese riconosce il potere come giusto.' },
  stability: { label: 'Stabilità', good: 'high', hint: 'Quanto reggono le istituzioni; sotto 25 il Governo rischia la crisi.' },
  loyalty: { label: 'Fedeltà dell’apparato', good: 'high', hint: 'Forze armate, polizia e alta amministrazione.' },
  dissent: { label: 'Dissenso', good: 'low', hint: 'La rabbia diffusa nel Paese: alimenta opposizione e proteste.' },
  opposition: { label: 'Forza dell’opposizione', good: 'low', hint: 'Quanto l’opposizione è organizzata e capace di mobilitare.' },
  repression: { label: 'Repressione', good: 'neutral', hint: 'Quanto il potere usa la forza: calma il dissenso oggi, accumula risentimento domani.' },
  resentment: { label: 'Risentimento', good: 'low', hint: 'Il dissenso covato: non si vede, ma pesa sulla legittimità e prepara le svolte.' }
});

const emptyFx = () => ({ trust: 0, satisfaction: 0, stability: 0, governmentCrisis: false });
const addFx = (a, b) => ({ trust: (a.trust ?? 0) + (b.trust ?? 0), satisfaction: (a.satisfaction ?? 0) + (b.satisfaction ?? 0), stability: (a.stability ?? 0) + (b.stability ?? 0), governmentCrisis: Boolean(a.governmentCrisis || b.governmentCrisis) });
const monarchic = form => form === 'monarchia-costituzionale' || form === 'monarchia-assoluta';
const authoritarian = form => form === 'dittatura' || form === 'regime-autoritario' || form === 'giunta-militare';
const alive = regime => regime && !regime.ended;

export function createRegime({ scenario, date, week = 0, rand = Math.random, role = null, player = null } = {}) {
  const made = createRegimeBody({ scenario, date, week, rand });
  if (!made) return null;
  // the player's role: when the player wears the crown (or leads the regime, or is the head of State in the crisis) the head IS the player, never a separate character;
  // an heir player is the heir of the dynasty. The role lives in the regime (playerRole) so the engines read it from one place.
  const playerRole = REGIME_ROLES[role] ? role : defaultRegimeRole(scenario);
  const spec = REGIME_ROLES[playerRole];
  const name = player?.name || null;
  let next = { ...made, playerRole };
  if (spec?.head && name) next = { ...next, head: { ...next.head, name, player: true, age: player?.age ?? next.head.age, health: Math.max(next.head.health, 78) } };
  // a Sovereign played by the user has an heir of the next generation
  if (spec?.head && name && next.heir && player?.age) next = { ...next, heir: { ...next.heir, age: Math.max(4, Math.min(next.heir.age, player.age - 24)) } };
  if (spec?.heir && name && next.heir) next = { ...next, heir: { ...next.heir, name, player: true, age: player?.age ?? next.heir.age } };
  return next;
}
// what the player's role allows in the regime (capabilities: regime-head, regime-court...); a regime without a role (saved before the roles) allows everything as before
export const playerRoleOf = regime => regime?.playerRole ?? 'legacy';
export const roleCapsOf = regime => new Set(regimeRoleCaps(playerRoleOf(regime)));
function createRegimeBody({ scenario, date, week = 0, rand = Math.random } = {}) {
  const spec = SCENARIOS[scenario];
  if (!spec) return null;
  const form = spec.form;
  const base = { v: REGIME_VERSION, scenario: spec.id, form, startedOn: date ?? null, startWeek: week, ended: false, phase: form === 'repubblica-in-crisi' ? 'tensione' : 'ordinario', pending: null, lastScene: null, transitions: [], log: [], coup: { stage: 'none', week: null, support: 0, leader: null }, flags: {} };
  const common = (m = {}) => ({ legitimacy: 62, stability: 62, loyalty: 66, dissent: 30, opposition: 24, repression: 20, resentment: 12, ...m });
  if (monarchic(form)) {
    const absolute = form === 'monarchia-assoluta';
    return { ...base, house: pick(DYNASTIES, rand), head: { name: `${pick(SOVEREIGNS, rand)} ${['II', 'III', 'IV'][Math.floor(rand() * 3)]}`, title: 'Sovrano', age: 58 + Math.floor(rand() * 14), health: 66 - Math.floor(rand() * 20), approval: absolute ? 52 : 64 }, heir: { name: pick(HEIRS, rand), age: 28 + Math.floor(rand() * 12), approval: 48 + Math.floor(rand() * 28) },
      meters: common(absolute ? { legitimacy: 56, dissent: 38, opposition: 30, repression: 34, loyalty: 70 } : { legitimacy: 66, dissent: 24 }), republicanism: absolute ? 26 : 18, courtFactions: absolute ? 52 : 30 };
  }
  if (form === 'dittatura') return { ...base, head: { name: pick(LEADERS, rand), title: TITLES.dittatura, age: 52 + Math.floor(rand() * 14), health: 76, approval: 48 }, meters: common({ legitimacy: 50, stability: 56, loyalty: 62, dissent: 42, opposition: 20, repression: 58, resentment: 28 }) };
  if (form === 'regime-autoritario') return { ...base, head: { name: pick(LEADERS, rand), title: TITLES['regime-autoritario'], age: 50 + Math.floor(rand() * 12), health: 80, approval: 55 }, meters: common({ legitimacy: 58, stability: 60, loyalty: 64, dissent: 36, opposition: 34, repression: 40, resentment: 20 }), pressMedia: 48, courts: 44 };
  // repubblica in crisi: the coup is a dynamic that matures
  return { ...base, head: { name: pick(LEADERS, rand), title: TITLES['repubblica-in-crisi'], age: 62, health: 74, approval: 50 }, meters: common({ legitimacy: 48, stability: 42, loyalty: 52, dissent: 52, opposition: 46, repression: 14, resentment: 26 }), coup: { stage: 'plotting', week: week, support: 36, leader: `Generale ${pick(LEADERS, rand)}` } };
}

const log = (regime, date, text, kind = 'regime') => ({ ...regime, log: [{ date, text, kind }, ...(regime.log ?? [])].slice(0, 60) });
const withMeters = (regime, delta) => ({ ...regime, meters: Object.fromEntries(Object.entries(regime.meters).map(([key, value]) => [key, round(clamp(value + (delta[key] ?? 0)))])) });
const setForm = (regime, form, date, why) => ({ ...regime, form, transitions: [...(regime.transitions ?? []), { date, from: regime.form, to: form, why }] });
const sceneOf = (regime, kind, date, title, extra = {}) => ({ ...regime, lastScene: { kind, date, title, ...extra } });

// ---------- the decisions ----------
// Each decision: a kind, a text and options. `apply(regime, ctx)` returns { regime, fx, line, scene? }. `default` is taken by the staff when the player does not answer in time.
const D = {};
const opt = (id, label, detail, cost, apply, extra = {}) => ({ id, label, detail, cost, apply, ...extra });
D.successione = {
  title: 'La successione è contestata', text: r => `${r.heir?.name ?? "L’erede"}, erede della ${r.house ?? "dinastia"}, non convince il Paese: la Corte e il Parlamento si dividono.`, options: [
    opt('sostenere', 'Sostieni l’erede', 'Costa capitale politico, difende la continuità dinastica.', 6, (r, c) => ({ regime: withMeters(r, { legitimacy: 4, stability: 5, dissent: 3 }), fx: { stability: 2 }, line: `Sostieni ${r.head.name}: la linea dinastica regge, il dissenso cresce.` }), { default: true }),
    opt('reggenza', 'Proponi un consiglio di reggenza', 'Rallenta il passaggio: più stabile ma meno legittimo il Sovrano.', 8, (r) => ({ regime: withMeters({ ...r, head: { ...r.head, approval: clamp(r.head.approval - 6) } }, { stability: 7, legitimacy: -2 }), fx: { stability: 3 }, line: 'Un consiglio di reggenza accompagna il giovane Sovrano.' })),
    opt('parlamento', 'Rimetti la scelta al Parlamento', 'Più legittimità democratica, meno potere alla Corona.', 4, (r) => ({ regime: withMeters({ ...r, republicanism: clamp((r.republicanism ?? 20) + 8) }, { legitimacy: 6, stability: 2 }), fx: { trust: 2 }, line: 'Il Parlamento conferma la successione: la Corona perde potere, il Paese si fida di più.' }))
  ]
};
D.referendum = {
  title: 'Referendum istituzionale', text: r => `Il movimento repubblicano chiede di decidere tra Corona e Repubblica (consenso repubblicano ${Math.round(r.republicanism ?? 0)}%).`, options: [
    opt('indire', 'Indici il referendum', 'Si vota tra monarchia e repubblica: l’esito dipende dal Paese.', 10, (r, c) => {
      const republic = c.rand() * 100 < (r.republicanism * 0.7 + r.meters.dissent * 0.3);
      if (republic) { let next = setForm({ ...r, ended: true }, 'transizione-democratica', c.date, 'Referendum istituzionale: vince la Repubblica'); next = sceneOf(next, 'transizione', c.date, 'Nasce la Repubblica'); return { regime: log(next, c.date, 'Il referendum istituzionale sceglie la Repubblica: finisce la monarchia.', 'svolta'), fx: { trust: 4, stability: -3 }, line: 'Vince la Repubblica: la monarchia finisce.' }; }
      return { regime: log(withMeters({ ...r, republicanism: clamp(r.republicanism - 22) }, { legitimacy: 10, dissent: -8 }), c.date, 'Il referendum conferma la monarchia.', 'svolta'), fx: { trust: 3, stability: 4 }, line: 'La monarchia vince il referendum.' };
    }),
    opt('riforme', 'Offri riforme alla Corona', 'Riduce il potere del Sovrano per disinnescare il movimento.', 7, (r) => ({ regime: withMeters({ ...r, republicanism: clamp(r.republicanism - 14) }, { legitimacy: 3, dissent: -5 }), fx: { trust: 2 }, line: 'Le riforme della Corona calmano il movimento repubblicano.' }), { default: true }),
    opt('reprimere', 'Reprimi il movimento', 'Rinvia il problema: più repressione, più risentimento.', 3, (r) => ({ regime: withMeters({ ...r, republicanism: clamp(r.republicanism - 6) }, { repression: 14, resentment: 10, dissent: -4 }), fx: { trust: -3 }, line: 'Il movimento viene represso: il risentimento cresce.' }))
  ]
};
D.costituzione = {
  title: 'La concessione di una Costituzione', text: () => 'Il dissenso è alto e la corte è divisa: una Costituzione può salvare la Corona.', options: [
    opt('concedere', 'Concedi la Costituzione', 'La monarchia diventa costituzionale: perde potere, guadagna legittimità.', 9, (r, c) => { let next = setForm(r, 'monarchia-costituzionale', c.date, 'Costituzione concessa dal Sovrano'); next = withMeters(next, { legitimacy: 12, dissent: -14, opposition: -6 }); next = sceneOf(next, 'cerimonia', c.date, 'Il Sovrano giura sulla Costituzione'); return { regime: log(next, c.date, 'Il Sovrano concede la Costituzione: nasce la monarchia costituzionale.', 'svolta'), fx: { trust: 5, satisfaction: 2, stability: 3 }, line: 'La Costituzione è concessa: la monarchia diventa costituzionale.' }; }),
    opt('reprimere', 'Reprimi il dissenso', 'Mantieni il potere assoluto con la forza.', 4, (r) => ({ regime: withMeters(r, { repression: 16, resentment: 12, dissent: -6, loyalty: 3 }), fx: { trust: -4 }, line: 'Il dissenso viene represso: la corte esulta, il Paese ribolle.' })),
    opt('temporeggiare', 'Prendi tempo', 'Nessun effetto subito; il problema resta.', 0, (r) => ({ regime: withMeters(r, { dissent: 2, resentment: 3 }), fx: {}, line: 'La Corona prende tempo: nulla cambia.' }), { default: true })
  ]
};
D.stretta = {
  title: 'La linea del regime', text: r => `Il dissenso sale (${Math.round(r.meters.dissent)}%): quale linea tiene il regime?`, options: [
    opt('stretta', 'Stretta repressiva', 'Calma il dissenso subito, ma alimenta risentimento.', 5, (r) => ({ regime: withMeters(r, { repression: 14, dissent: -10, resentment: 8, legitimacy: -3, loyalty: 2 }), fx: { trust: -3, satisfaction: -1 }, line: 'La stretta calma le piazze: il risentimento cresce.' })),
    opt('dialogo', 'Apertura al dialogo', 'Meno repressione, più legittimità, più spazio all’opposizione.', 6, (r) => ({ regime: withMeters(r, { repression: -10, legitimacy: 5, opposition: 5, dissent: -3, loyalty: -2 }), fx: { trust: 3 }, line: 'Il regime apre un tavolo con l’opposizione.' }), { default: true }),
    opt('propaganda', 'Campagna di propaganda', 'Paga in capitale: aumenta la legittimità senza cambiare i fatti.', 7, (r) => ({ regime: withMeters(r, { legitimacy: 6, dissent: -4, resentment: 3 }), fx: { trust: 1 }, line: 'Una campagna di propaganda rassicura il Paese.' }))
  ]
};
D.elezioni = {
  title: 'Le elezioni del regime', text: () => 'Si vota: il regime può gestire il risultato o lasciare che le urne parlino.', options: [
    opt('gestire', 'Gestisci il risultato', 'Vittoria sicura ma elezioni screditate.', 5, (r) => ({ regime: withMeters(r, { legitimacy: -4, resentment: 8, opposition: -4, repression: 6 }), fx: { trust: -3 }, line: 'Le elezioni sono controllate: il regime vince, la credibilità cala.' })),
    opt('libere', 'Elezioni più libere', 'Rischi di perdere terreno, ma guadagni legittimità.', 7, (r) => ({ regime: withMeters(r, { legitimacy: 8, opposition: 8, dissent: -6, repression: -8 }), fx: { trust: 4 }, line: 'Elezioni più libere: la legittimità cresce, l’opposizione prende fiato.' }), { default: true }),
    opt('rinviare', 'Rinvia il voto', 'Eviti il rischio oggi, accumuli risentimento.', 3, (r) => ({ regime: withMeters(r, { legitimacy: -6, resentment: 7, dissent: 4 }), fx: { trust: -4 }, line: 'Le elezioni sono rinviate: il dissenso cresce.' }))
  ]
};
D.protesta = {
  title: 'Proteste di massa', text: r => `Le piazze si riempiono (dissenso ${Math.round(r.meters.dissent)}%, opposizione ${Math.round(r.meters.opposition)}%).`, options: [
    opt('disperdere', 'Disperdi le manifestazioni', 'Ripristina l’ordine, ma lascia una ferita.', 5, (r) => ({ regime: withMeters(r, { repression: 12, dissent: -9, resentment: 9, legitimacy: -4, loyalty: 1 }), fx: { trust: -4, stability: 1 }, line: 'Le piazze vengono sgomberate: il risentimento cresce.' })),
    opt('trattare', 'Apri una trattativa', 'Concedi qualcosa, calmi le piazze.', 6, (r) => ({ regime: withMeters(r, { dissent: -8, legitimacy: 4, opposition: 4, repression: -6 }), fx: { trust: 3, satisfaction: 1 }, line: 'La trattativa con i manifestanti ottiene una tregua.' }), { default: true }),
    opt('ignorare', 'Lascia correre', 'Non spendi nulla; la situazione può peggiorare.', 0, (r) => ({ regime: withMeters(r, { dissent: 5, opposition: 3 }), fx: { trust: -1 }, line: 'Le proteste continuano senza risposta.' }))
  ]
};
D.golpe = {
  title: 'Il colpo di Stato sta maturando', text: r => `${r.coup.leader ?? 'Un gruppo di ufficiali'} prepara una svolta (appoggi ${Math.round(r.coup.support)}%). Come rispondi?`, options: [
    opt('neutralizzare', 'Neutralizza i congiurati', 'Arresti e destituzioni: rischioso ma può chiudere la minaccia.', 10, (r, c) => {
      const ok = c.rand() * 100 < 38 + r.meters.loyalty * 0.45 - r.coup.support * 0.25;
      if (ok) { let next = { ...r, coup: { ...r.coup, stage: 'resolved', support: 0 }, phase: 'ordinario' }; next = withMeters(next, { stability: 10, loyalty: 6, legitimacy: 4, repression: 6 }); next = sceneOf(next, 'ripristino', c.date, 'La congiura è sventata'); return { regime: log(next, c.date, 'I congiurati sono arrestati: il colpo di Stato è sventato.', 'svolta'), fx: { trust: 3, stability: 6 }, line: 'Il colpo di Stato è sventato.' }; }
      return { regime: withMeters({ ...r, coup: { ...r.coup, support: clamp(r.coup.support + 12) } }, { stability: -8, loyalty: -8 }), fx: { stability: -4 }, line: 'L’operazione fallisce: i congiurati si compattano.' };
    }),
    opt('negoziare', 'Negozia con i vertici militari', 'Concessioni in cambio di tempo.', 7, (r) => ({ regime: withMeters({ ...r, coup: { ...r.coup, support: clamp(r.coup.support - 10) } }, { loyalty: 4, legitimacy: -3, repression: 4 }), fx: { stability: 2 }, line: 'Le concessioni ai vertici militari rallentano la congiura.' }), { default: true }),
    opt('rafforzare', 'Rafforza la sicurezza dei palazzi', 'Alza la guardia: non elimini la minaccia.', 4, (r) => ({ regime: withMeters({ ...r, coup: { ...r.coup, support: clamp(r.coup.support - 4) } }, { stability: 3, dissent: 2 }), fx: {}, line: 'I palazzi del potere sono blindati.' })),
    opt('ignorare', 'Ignora le voci', 'Nessun costo oggi.', 0, (r) => ({ regime: withMeters({ ...r, coup: { ...r.coup, support: clamp(r.coup.support + 6) } }, { stability: -3 }), fx: { stability: -1 }, line: 'Nessuna risposta: i congiurati prendono coraggio.' }))
  ]
};
D.transizione = {
  title: 'La giunta e il futuro', text: () => 'La giunta al potere deve scegliere: restituire il Paese ai civili o consolidare il comando.', options: [
    opt('elezioni', 'Convoca elezioni e restituisci il potere', 'Transizione democratica: il Paese riparte con regole nuove.', 8, (r, c) => { let next = setForm({ ...r, ended: true, phase: 'transizione' }, 'transizione-democratica', c.date, 'La giunta restituisce il potere ai civili'); next = sceneOf(next, 'transizione', c.date, 'Si torna alle urne'); return { regime: log(next, c.date, 'La giunta convoca le elezioni: inizia la transizione democratica.', 'svolta'), fx: { trust: 6, satisfaction: 2, stability: 3 }, line: 'Si torna alle urne: transizione democratica.' }; }),
    opt('consolidare', 'Consolida il potere', 'Il regime diventa una dittatura.', 8, (r, c) => { let next = setForm(r, 'dittatura', c.date, 'La giunta consolida il potere'); next = withMeters({ ...next, phase: 'ordinario' }, { repression: 18, legitimacy: -8, dissent: 6, resentment: 8 }); return { regime: log(next, c.date, 'La giunta si trasforma in un regime dittatoriale.', 'svolta'), fx: { trust: -5, stability: 1 }, line: 'La giunta consolida il comando: nasce una dittatura.' }; }, { default: true })
  ]
};
D.riordino = {
  title: 'Il regime può aprirsi', text: () => 'La legittimità è alta e il dissenso basso: è il momento di scegliere se aprire.', options: [
    opt('aprire', 'Avvia l’apertura democratica', 'Fine del regime: transizione verso istituzioni libere.', 9, (r, c) => { let next = setForm({ ...r, ended: true }, 'transizione-democratica', c.date, 'Apertura democratica del regime'); next = sceneOf(next, 'transizione', c.date, 'L’apertura democratica'); return { regime: log(next, c.date, 'Il regime si apre: inizia la transizione democratica.', 'svolta'), fx: { trust: 6, satisfaction: 2 }, line: 'Il regime si apre: transizione democratica.' }; }),
    opt('mantenere', 'Mantieni la linea', 'Nulla cambia.', 0, (r) => ({ regime: withMeters(r, { legitimacy: 1 }), fx: {}, line: 'Il regime mantiene la linea.' }), { default: true })
  ]
};
export const DECISIONS = D;

// ---------- the week ----------
// ctx: { date, week, rand, society: { satisfaction, trust, unemployment, inflation } } -> { regime, fx, lines, event }
// ---------- the player's role through the transitions ----------
// A role exists only in some forms of State. When the form changes (a coup, a constitution, the end of the Crown, a transition) or the crown passes, the role follows the
// facts and the history of the career keeps the change: the heir who inherits becomes Sovereign, a deposed head goes to the opposition, an officer of a successful coup
// sits in the junta, the opponents of a fallen regime enter the Parliament of the transition.
const ROLE_FORMS = Object.freeze({
  sovrano: ['monarchia-costituzionale', 'monarchia-assoluta'], erede: ['monarchia-costituzionale', 'monarchia-assoluta'], corte: ['monarchia-costituzionale', 'monarchia-assoluta'],
  dirigente: ['monarchia-costituzionale', 'repubblica', 'ordine-ripristinato', 'transizione-democratica', 'repubblica-in-crisi'],
  vertice: ['dittatura', 'regime-autoritario', 'giunta-militare'], gerarca: ['dittatura', 'regime-autoritario', 'giunta-militare'], 'dirigente-regime': ['dittatura', 'regime-autoritario'],
  'capo-stato': ['repubblica-in-crisi', 'ordine-ripristinato', 'transizione-democratica', 'repubblica'], parlamentare: ['repubblica-in-crisi', 'ordine-ripristinato', 'transizione-democratica', 'repubblica', 'monarchia-costituzionale'],
  ufficiale: ['repubblica-in-crisi', 'ordine-ripristinato', 'giunta-militare'], oppositore: null
});
const NEXT_ROLE = Object.freeze({
  sovrano: 'oppositore', erede: 'oppositore', corte: 'oppositore', dirigente: 'oppositore', vertice: 'oppositore', 'capo-stato': 'oppositore', parlamentare: 'oppositore',
  gerarca: 'parlamentare', 'dirigente-regime': 'parlamentare', ufficiale: 'gerarca', oppositore: 'parlamentare'
});
const ROLE_WORDS = { sovrano: 'Sovrano', erede: 'erede al trono', corte: 'consigliere della Corona', dirigente: 'dirigente di partito', vertice: 'vertice del potere', gerarca: 'membro dell’apparato', 'dirigente-regime': 'dirigente del partito di regime', 'capo-stato': 'Presidente della Repubblica', parlamentare: 'parlamentare', ufficiale: 'ufficiale dei comandi', oppositore: 'oppositore' };
export function settleRole(before, after, date) {
  const role = after?.playerRole;
  if (!role || !REGIME_ROLES[role]) return after;
  let next = after, changed = null;
  // the crown passed to the player (the heir inherits)
  if (role === 'erede' && after.head?.player && monarchic(after.form)) changed = 'sovrano';
  // the player lost the head (a coup replaced them)
  else if (REGIME_ROLES[role].head && before?.head?.player && !after.head?.player) changed = 'oppositore';
  else if (ROLE_FORMS[role] && !ROLE_FORMS[role].includes(after.form)) {
    changed = NEXT_ROLE[role] ?? 'oppositore';
    // an opponent in a democratic transition sits in Parliament; in another regime stays an opponent
    if (role === 'oppositore') changed = null;
    if (changed && ROLE_FORMS[changed] && !ROLE_FORMS[changed].includes(after.form)) changed = 'oppositore';
  }
  if (role === 'oppositore' && ['transizione-democratica', 'ordine-ripristinato', 'repubblica'].includes(after.form) && before?.form !== after.form) changed = 'parlamentare';
  if (!changed || changed === role) return next;
  next = { ...next, playerRole: changed, roleHistory: [...(next.roleHistory ?? []), { date, from: role, to: changed, form: next.form }] };
  return log(next, date, `La tua posizione cambia: da ${ROLE_WORDS[role]} a ${ROLE_WORDS[changed]}.`, 'svolta');
}
export function advanceRegime(regime, { date, week, rand, society = {} } = {}) {
  if (!alive(regime)) return { regime, fx: emptyFx(), lines: [], event: null };
  let next = { ...regime, week, meters: { ...regime.meters } };
  let fx = emptyFx();
  const lines = [];
  const m = () => next.meters;
  const sat = society.satisfaction ?? 50, trust = society.trust ?? 50;
  const hardship = clamp(((society.unemployment ?? 8) - 6) * 2 + ((society.inflation ?? 2) - 2) * 3, -10, 25);
  // an unanswered decision is answered by the staff after the deadline
  if (next.pending) {
    const spec = D[next.pending.kind];
    if (spec && week - (next.pending.week ?? week) >= DECISION_DEADLINE_WEEKS) { const res = decideRegime(next, spec.options.find(o => o.default)?.id ?? spec.options[0].id, { date, week, rand, auto: true }); next = res.regime; fx = addFx(fx, res.fx); if (res.line) lines.push(`Lo staff decide per te: ${res.line}`); }
    else return { regime: next, fx, lines, event: null };
  }
  // the drift of the meters
  const form = next.form;
  const target = form === 'monarchia-costituzionale' ? 0.5 * trust + 0.5 * sat
    : form === 'monarchia-assoluta' ? 0.45 * (next.head?.approval ?? 50) + 0.3 * sat + 0.25 * m().loyalty
      : 0.3 * sat + 0.25 * m().loyalty + 0.25 * (100 - m().dissent) + 0.2 * trust;
  const noise = () => (rand() - 0.5) * 2;
  const d = {};
  d.legitimacy = (target - m().legitimacy) * 0.07 - m().resentment * 0.012 + noise() * 0.6;
  d.dissent = ((100 - sat) * 0.7 + hardship + m().resentment * 0.25 - m().repression * 0.32 + (authoritarian(form) ? (60 - m().legitimacy) * 0.2 : 0) - m().dissent) * 0.09 + noise();
  d.resentment = (m().repression - 28) * 0.03 - 0.12;
  d.opposition = (m().dissent - 46) * 0.035 - m().repression * 0.012 + noise() * 0.3;
  d.loyalty = (m().legitimacy - 50) * 0.02 + (62 - m().loyalty) * 0.012 + (m().repression > 60 ? 0.25 : 0) - (sat < 35 ? 0.35 : 0) + noise() * 0.4;
  d.stability = (0.4 * m().legitimacy + 0.3 * m().loyalty + 0.3 * (100 - m().dissent) - m().stability) * 0.12;
  next = withMeters(next, d);
  fx = addFx(fx, { trust: round((m().legitimacy - 55) * 0.012), satisfaction: round(-(m().repression - 40) * 0.004), stability: round((m().stability - 50) * 0.01) });
  let event = null;
  const emit = (text, scene = null) => { lines.push(text); event = { text, scene }; next = log(next, date, text); };
  // ---- monarchy
  if (monarchic(form)) {
    const head = { ...next.head, age: round(next.head.age + 1 / 52), health: round(clamp(next.head.health - (0.05 + Math.max(0, next.head.age - 60) * 0.012) + noise() * 0.08)) };
    head.approval = round(clamp(head.approval + (m().legitimacy - head.approval) * 0.05 + noise() * 0.4));
    next = { ...next, head, heir: { ...next.heir, age: round(next.heir.age + 1 / 52), approval: round(clamp(next.heir.approval + noise() * 0.5)) }, republicanism: round(clamp((next.republicanism ?? 20) + (50 - head.approval) * 0.025 + (m().dissent - 40) * 0.018 - 0.05)), courtFactions: round(clamp((next.courtFactions ?? 40) + noise() * 0.8 + (form === 'monarchia-assoluta' ? 0.06 : -0.02))) };
    // a Sovereign played by the user does not die or abdicate by a roll of the dice: the crown passes only by a decision or a transition
    if (head.player) head.health = Math.max(head.health, 30);
    const farewell = !head.player && (head.health < 14 && rand() < 0.09 || (head.health < 28 && head.approval < 36 && rand() < 0.012));
    if (farewell) {
      const died = head.health < 14;
      const old = next.head, successor = { name: `${next.heir.name}`, title: 'Sovrano', age: next.heir.age, health: 84 - Math.floor(rand() * 10), approval: clamp(next.heir.approval), ...(next.heir.player ? { player: true } : {}) };
      next = { ...next, head: successor, heir: { name: pick(HEIRS, rand), age: 8 + Math.floor(rand() * 20), approval: 52 + Math.floor(rand() * 20) } };
      next = withMeters(next, { legitimacy: (successor.approval - 50) * 0.25, stability: -3 });
      next = sceneOf(next, died ? 'successione' : 'incoronazione', date, died ? `Successione: sale al trono ${successor.name}` : `${old.name} abdica: ${successor.name} è Sovrano`, { from: old.name, to: successor.name });
      emit(died ? `Muore ${old.name}: sale al trono ${successor.name}.` : `${old.name} abdica in favore di ${successor.name}.`, next.lastScene);
      if (successor.approval < 38) next = { ...next, pending: { kind: 'successione', week } };
    } else if (next.republicanism > 74 && m().dissent > 52 && rand() < 0.1) { next = { ...next, pending: { kind: 'referendum', week } }; emit('Il movimento repubblicano chiede un referendum istituzionale.'); }
    else if (form === 'monarchia-assoluta' && m().dissent > 62 && rand() < 0.08) { next = { ...next, pending: { kind: 'costituzione', week } }; emit('La corte discute se concedere una Costituzione.'); }
    else if (week % 52 === 0 && rand() < 0.9) { next = withMeters({ ...next, head: { ...next.head, approval: clamp(next.head.approval + 2) } }, { legitimacy: 1.2 }); next = sceneOf(next, 'discorso', date, 'Il discorso del Sovrano alla Nazione'); emit('Il Sovrano pronuncia il discorso di fine anno alla Nazione.', next.lastScene); }
  }
  // ---- a plot against the Crown: in the absolute monarchy it is born from a disloyal army (as in the authoritarian forms); in both monarchies a plot already in motion (a starting
  // situation, a Test Lab preset) is resolved after five weeks: the generals take power (junta, the Sovereign deposed, the heir out of the line) or fail (the Crown comes out stronger,
  // and in the absolute monarchy harder). Before this a plot in a monarchy stayed «in corso» for ever.
  if (monarchic(form) && !event && next.coup) {
    if (form === 'monarchia-assoluta' && m().loyalty < 32 && next.coup.stage !== 'plotting' && rand() < 0.03) { next = { ...next, coup: { stage: 'plotting', week, support: 30 + rand() * 12, leader: `Generale ${pick(LEADERS, rand)}` } }; emit('Nell’esercito si parla di una congiura contro la Corona.'); }
    else if (next.coup.stage === 'plotting' && week - (next.coup.week ?? week) >= 5 && !next.pending) {
      const success = rand() * 100 < next.coup.support * (form === 'monarchia-assoluta' ? 0.6 : 0.45) + (100 - m().loyalty) * 0.3;
      if (success) { const old = next.head; next = setForm({ ...next, head: { name: String(next.coup.leader ?? 'Generale').replace('Gen. ', ''), title: 'Capo della giunta', age: 55, health: 80, approval: 40 }, heir: null, coup: { stage: 'resolved', week, support: 0, leader: null }, phase: 'transizione', juntaSince: week }, 'giunta-militare', date, 'Colpo di Stato contro la Corona'); next = withMeters(next, { legitimacy: -14, stability: -10, loyalty: 8, repression: 12, dissent: 8 }); next = sceneOf(next, 'colpo-di-stato', date, `Colpo di Stato: ${old.name} è deposto`); emit(`Colpo di Stato contro la Corona: ${old.name} è deposto, governa una giunta militare.`, next.lastScene); fx = addFx(fx, { trust: -5, stability: -6, governmentCrisis: true }); }
      else { next = withMeters({ ...next, coup: { stage: 'resolved', week, support: 0, leader: null } }, form === 'monarchia-assoluta' ? { loyalty: 6, repression: 10, resentment: 5, stability: 4 } : { legitimacy: 6, stability: 8, loyalty: 6 }); next = sceneOf(next, 'ripristino', date, 'La congiura contro la Corona è fallita'); emit(form === 'monarchia-assoluta' ? 'La congiura contro la Corona fallisce: arresti a corte e nell’esercito.' : 'La congiura fallisce: Corona, Parlamento e Governo restano al loro posto.', next.lastScene); }
    }
  }
  // ---- authoritarian forms (also the junta)
  if (authoritarian(form) && !event) {
    if (form === 'giunta-militare' && next.juntaSince == null) next = { ...next, juntaSince: week };
    if (form === 'giunta-militare' && week - (next.juntaSince ?? week) >= 12 && !next.pending) { next = { ...next, pending: { kind: 'transizione', week } }; emit('La giunta deve decidere il futuro del Paese.'); }
    else if (m().loyalty < 32 && next.coup.stage !== 'plotting' && rand() < 0.03) { next = { ...next, coup: { stage: 'plotting', week, support: 30 + rand() * 12, leader: `Generale ${pick(LEADERS, rand)}` } }; emit('Si diffondono voci di una congiura di palazzo.'); }
    else if (next.coup.stage === 'plotting' && week - (next.coup.week ?? week) >= 5 && form !== 'giunta-militare') {
      const success = rand() * 100 < next.coup.support * 0.6 + (100 - m().loyalty) * 0.3;
      if (success) { const oldHead = next.head; next = setForm({ ...next, head: { name: next.coup.leader.replace('Gen. ', ''), title: 'Capo della giunta', age: 55, health: 80, approval: 44 }, coup: { stage: 'resolved', week, support: 0, leader: null }, phase: 'transizione', juntaSince: week }, 'giunta-militare', date, 'Colpo di Stato di palazzo'); next = withMeters(next, { legitimacy: -10, stability: -8, loyalty: 8, repression: 8 }); next = sceneOf(next, 'colpo-di-stato', date, `Colpo di Stato: ${oldHead.name} è deposto`); emit(`Colpo di Stato di palazzo: ${oldHead.name} è deposto.`, next.lastScene); fx = addFx(fx, { trust: -3, stability: -4, governmentCrisis: true }); }
      else { next = withMeters({ ...next, coup: { stage: 'resolved', week, support: 0, leader: null } }, { loyalty: -6, repression: 10, resentment: 5 }); next = sceneOf(next, 'ripristino', date, 'La congiura di palazzo è fallita'); emit('Una congiura di palazzo fallisce: il regime si irrigidisce.', next.lastScene); }
    }
    else if (m().dissent > 68 && rand() < 0.09) { next = { ...next, pending: { kind: 'protesta', week } }; next = sceneOf(next, 'proteste', date, 'Proteste di massa contro il regime'); emit('Proteste di massa in tutte le città.', next.lastScene); fx = addFx(fx, { trust: -1 }); }
    else if (m().dissent > 55 && week % 8 === 0 && rand() < 0.6) { next = { ...next, pending: { kind: 'stretta', week } }; emit('Il regime deve scegliere la propria linea.'); }
    else if (form === 'regime-autoritario' && week % 52 === 0) { next = { ...next, pending: { kind: 'elezioni', week } }; emit('Si avvicinano le elezioni del regime.'); }
    else if (form !== 'giunta-militare' && m().legitimacy > 70 && m().dissent < 28 && week % 26 === 0 && rand() < 0.5) { next = { ...next, pending: { kind: 'riordino', week } }; emit('Il Paese è calmo: si può discutere di apertura.'); }
  }
  // ---- the crisis scenario: the coup matures; it is a dynamic, not a form of State
  if (form === 'repubblica-in-crisi' && !event) {
    const c = next.coup;
    if (c.stage === 'plotting') {
      const support = clamp(c.support + (60 - m().stability) * 0.06 + (50 - m().loyalty) * 0.05 + noise() * 1.2);
      next = { ...next, coup: { ...c, support } };
      if (!next.pending && week - (c.week ?? week) >= 3 && week % 3 === 0) { next = { ...next, pending: { kind: 'golpe', week } }; emit('Gli ufficiali congiurati si muovono: serve una risposta.'); }
      else if (week - (c.week ?? week) >= 12) {
        // the attempt: nobody stopped it
        const success = rand() * 100 < support * 0.7 + (100 - m().loyalty) * 0.3 - m().stability * 0.15;
        if (success) { const old = next.head; next = setForm({ ...next, head: { name: c.leader.replace('Gen. ', ''), title: 'Capo della giunta', age: 57, health: 80, approval: 42 }, coup: { stage: 'resolved', week, support: 0, leader: null }, phase: 'transizione', juntaSince: week }, 'giunta-militare', date, 'Colpo di Stato riuscito'); next = withMeters(next, { legitimacy: -12, stability: -10, loyalty: 10, repression: 14, dissent: 6 }); next = sceneOf(next, 'colpo-di-stato', date, `Colpo di Stato: ${old.name} è deposto`); emit(`Colpo di Stato riuscito: ${old.name} lascia il potere.`, next.lastScene); fx = addFx(fx, { trust: -5, stability: -6, governmentCrisis: true }); }
        else { next = setForm({ ...next, coup: { stage: 'resolved', week, support: 0, leader: null }, phase: 'ordinario' }, 'ordine-ripristinato', date, 'Il colpo di Stato fallisce: ordine costituzionale ripristinato'); next = withMeters(next, { legitimacy: 8, stability: 12, loyalty: 6, repression: 6 }); next = sceneOf(next, 'ripristino', date, 'L’ordine costituzionale è ripristinato'); emit('Il colpo di Stato fallisce: l’ordine costituzionale è ripristinato.', next.lastScene); fx = addFx(fx, { trust: 4, stability: 6 }); }
      }
    }
  }
  if (form === 'ordine-ripristinato' || next.form === 'ordine-ripristinato') { /* the constitutional order is back: the engine goes on with the meters only */ }
  if (m().stability < 25 && rand() < 0.04) fx = addFx(fx, { governmentCrisis: true, stability: -2 });
  next = settleRole(regime, next, date);
  return { regime: next, fx, lines, event };
}

// The answer to the pending decision. `auto` is true when the staff answered.
export function decideRegime(regime, optionId, { date, week, rand, auto = false } = {}) {
  const spec = regime?.pending ? D[regime.pending.kind] : null;
  const option = spec?.options.find(item => item.id === optionId);
  if (!spec || !option) throw new Error('Nessuna decisione da prendere.');
  const result = option.apply({ ...regime, pending: null }, { date, week, rand });
  return { regime: settleRole(regime, log({ ...result.regime, pending: null }, date, result.line, auto ? 'staff' : 'decisione'), date), fx: { ...emptyFx(), ...result.fx }, line: result.line, cost: auto ? 0 : option.cost };
}

// ---------- what the player can DO in the regime ----------
// Actions that the player starts himself (not only the answers to the decisions): each one belongs to an area of the page and to the forms of State it makes sense for, costs political capital, has a pause of
// weeks and changes the regime's meters, its head, its court or the coup that matures. `apply(regime, ctx)` returns { regime, fx, line }.
const act = (id, area, forms, label, detail, cost, apply, extra = {}) => ({ id, area, forms, label, detail, cost, cooldown: 3, apply, ...extra });
const MONARCHY = ['monarchia-costituzionale', 'monarchia-assoluta'];
const AUTH = ['dittatura', 'regime-autoritario', 'giunta-militare'];
const CRISIS = ['repubblica-in-crisi'];
export const ACTIONS = Object.freeze([
  // monarchies
  act('udienza-sovrano', 'corona', MONARCHY, 'Chiedi udienza al Sovrano', 'Un colloquio riservato: rafforza il rapporto con la Corona e il consenso al Sovrano.', 2, (r) => ({ regime: withMeters({ ...r, head: { ...r.head, approval: clamp(r.head.approval + 3) } }, { legitimacy: 1.5, stability: 1 }), fx: { trust: 1 }, line: `Sei ricevuto da ${r.head.name}: il consenso al Sovrano sale.` })),
  act('discorso-corona', 'corona', MONARCHY, 'Prepara un discorso del Sovrano alla Nazione', 'Un messaggio alle famiglie: più legittimità, un po’ di risentimento in meno.', 3, (r) => ({ regime: withMeters({ ...r, head: { ...r.head, approval: clamp(r.head.approval + 2) } }, { legitimacy: 3, resentment: -2, dissent: -2 }), fx: { trust: 1.5 }, line: 'Il discorso del Sovrano alla Nazione ricompatta una parte del Paese.' })),
  act('presenta-erede', 'dinastia', MONARCHY, 'Presenta l’erede al Paese', 'Cerimonie e visite pubbliche: l’erede diventa più conosciuto e la successione più sicura.', 3, (r) => ({ regime: withMeters({ ...r, heir: { ...r.heir, approval: clamp(r.heir.approval + 5) } }, { stability: 1.5 }), fx: { trust: 1 }, line: `${r.heir?.name ?? 'L’erede'} incontra il Paese: il gradimento sale.` })),
  act('accordo-dinastico', 'dinastia', MONARCHY, 'Mediare tra i rami della dinastia', 'Un accordo di famiglia riduce le fazioni di corte e mette al riparo la successione.', 3, (r) => ({ regime: withMeters({ ...r, courtFactions: clamp((r.courtFactions ?? 40) - 7) }, { stability: 2 }), fx: { stability: 1 }, line: 'Un accordo tra i rami della dinastia riduce le tensioni a corte.' })),
  act('raccordo-governo', 'parlamento', ['monarchia-costituzionale'], 'Raccordo tra Corona, Governo e Parlamento', 'Il Sovrano riceve il Presidente del Consiglio: il Governo regge meglio, la Corona resta sopra le parti.', 2, (r) => ({ regime: withMeters(r, { stability: 3, legitimacy: 1 }), fx: { stability: 1.5 }, line: 'Il raccordo tra Corona, Governo e Parlamento rafforza la stabilità.' })),
  act('consiglio-corona', 'consiglio', MONARCHY, 'Convoca il Consiglio della Corona', 'I consiglieri riuniti ricompongono le fazioni di corte e fanno scelte comuni.', 3, (r) => ({ regime: withMeters({ ...r, courtFactions: clamp((r.courtFactions ?? 40) - 5) }, { stability: 3, loyalty: 1 }), fx: { stability: 1 }, line: 'Il Consiglio della Corona si riunisce: le fazioni di corte si ricompongono.' })),
  act('dialogo-repubblicano', 'rapporti', MONARCHY, 'Apri un dialogo con i repubblicani', 'Ascolti il movimento repubblicano: cala il consenso alla repubblica e il dissenso, ma l’autorità della Corona si discute.', 4, (r) => ({ regime: withMeters({ ...r, republicanism: clamp((r.republicanism ?? 20) - 5) }, { dissent: -3, legitimacy: 1, loyalty: -1 }), fx: { trust: 1.5 }, line: 'Il dialogo con i repubblicani abbassa la tensione sull’istituzione.' })),
  act('incontro-partiti', 'rapporti', ['monarchia-costituzionale'], 'Incontra i partiti e i cittadini a nome della Corona', 'Un giro di colloqui tra forze politiche e cittadini: la Corona ascolta, la legittimità cresce.', 3, (r) => ({ regime: withMeters(r, { legitimacy: 3, dissent: -2, opposition: 1 }), fx: { trust: 2, satisfaction: 0.5 }, line: 'I colloqui con partiti e cittadini rafforzano il ruolo della Corona.' })),
  act('decreti-nomine', 'nomine', ['monarchia-assoluta'], 'Firma decreti e nomine', 'Il Sovrano firma e nomina: l’apparato resta fedele, il dissenso non scende.', 3, (r) => ({ regime: withMeters(r, { loyalty: 4, stability: 2, repression: 2 }), fx: { stability: 1 }, line: 'Decreti e nomine reali rafforzano la fedeltà dell’apparato.' })),
  act('allenta-corte', 'fazioni', ['monarchia-assoluta'], 'Metti a tacere le fazioni di corte', 'La Corona impone la linea: la corte tace, ma resta il risentimento.', 3, (r) => ({ regime: withMeters({ ...r, courtFactions: clamp((r.courtFactions ?? 40) - 9) }, { stability: 2, resentment: 2 }), fx: {}, line: 'Le fazioni di corte vengono ridotte al silenzio.' })),
  // authoritarian forms
  act('riunione-apparato', 'apparati', AUTH, 'Riunisci i vertici dell’apparato', 'Forze armate, polizia e alta amministrazione: fedeltà e coesione.', 3, (r) => ({ regime: withMeters(r, { loyalty: 4, stability: 2 }), fx: { stability: 1 }, line: 'Il vertice con l’apparato rafforza la fedeltà dei vertici.' })),
  act('epurazione', 'apparati', AUTH, 'Epura i funzionari dubbi', 'Più fedeltà e meno congiure, ma più risentimento e meno legittimità.', 4, (r) => ({ regime: withMeters({ ...r, coup: r.coup?.stage === 'plotting' ? { ...r.coup, support: clamp(r.coup.support - 8) } : r.coup }, { loyalty: 6, resentment: 4, legitimacy: -2, repression: 4 }), fx: { trust: -1 }, line: 'Le epurazioni rafforzano il comando e alimentano il risentimento.' })),
  act('tavolo-opposizione', 'opposizione', AUTH, 'Apri un tavolo con l’opposizione', 'Concessioni limitate in cambio di una tregua: meno dissenso e repressione, più spazio agli oppositori.', 4, (r) => ({ regime: withMeters(r, { opposition: 2, dissent: -4, repression: -3, legitimacy: 2 }), fx: { trust: 1.5 }, line: 'Il tavolo con l’opposizione ottiene una tregua.' })),
  act('controllo-informazione', 'istituzioni', ['dittatura', 'regime-autoritario'], 'Stringi il controllo dell’informazione', 'La stampa è guidata: più legittimità apparente, più risentimento sommerso.', 3, (r) => ({ regime: withMeters(r, { legitimacy: 3, resentment: 3, dissent: -2, repression: 3 }), fx: { trust: -0.5 }, line: 'Il controllo sull’informazione calma le piazze, non i rancori.' })),
  act('rapporti-internazionali', 'istituzioni', AUTH, 'Cerca riconoscimento internazionale', 'Missioni e accordi con altri Paesi: più legittimità e stabilità, qualche concessione in cambio.', 3, (r) => ({ regime: withMeters(r, { legitimacy: 3, stability: 2, loyalty: -1 }), fx: { stability: 1 }, line: 'Gli accordi internazionali danno al regime un po’ di respiro.' })),
  // the crisis: the coup is something the player can play
  act('tavolo-istituzionale', 'attori', CRISIS, 'Convoca il tavolo delle istituzioni', 'Governo, Parlamento, Quirinale e vertici militari: si ricompone la fiducia tra gli attori.', 3, (r) => ({ regime: withMeters(r, { stability: 4, legitimacy: 2, loyalty: 1 }), fx: { stability: 1.5 }, line: 'Il tavolo tra le istituzioni ricompone la fiducia tra gli attori della crisi.' })),
  act('sorveglianza-ufficiali', 'tentativi', CRISIS, 'Fai sorvegliare gli ufficiali sospetti', 'Intelligence e controlli: riduce l’appoggio ai congiurati, ma aumenta la tensione con l’esercito.', 4, (r) => ({ regime: withMeters({ ...r, coup: r.coup?.stage === 'plotting' ? { ...r.coup, support: clamp(r.coup.support - 8) } : r.coup }, { loyalty: -1, repression: 3 }), fx: {}, line: r.coup?.stage === 'plotting' ? 'La sorveglianza sugli ufficiali sospetti riduce gli appoggi ai congiurati.' : 'La sorveglianza non trova congiurati attivi.' }), { needs: r => r.coup?.stage === 'plotting', needsLabel: 'Serve una congiura in corso.' }),
  act('dialogo-militari', 'tentativi', CRISIS, 'Tratta con i vertici militari', 'Concessioni e garanzie ai comandi: la congiura perde terreno, i comandi pesano di più.', 4, (r) => ({ regime: withMeters({ ...r, coup: r.coup?.stage === 'plotting' ? { ...r.coup, support: clamp(r.coup.support - 6) } : r.coup }, { loyalty: 4, legitimacy: -2 }), fx: { stability: 1 }, line: 'La trattativa con i vertici militari rallenta la congiura.' }), { needs: r => r.coup?.stage === 'plotting', needsLabel: 'Serve una congiura in corso.' }),
  act('sostieni-congiura', 'tentativi', CRISIS, 'Sostieni la congiura', 'Scegli la svolta: gli appoggi dei congiurati crescono e la stabilità precipita. Il colpo può riuscire o fallire.', 4, (r) => ({ regime: withMeters({ ...r, coup: r.coup?.stage === 'plotting' ? { ...r.coup, support: clamp(r.coup.support + 12) } : r.coup }, { stability: -4, legitimacy: -3, loyalty: -2 }), fx: { stability: -2 }, line: 'Dai il tuo appoggio ai congiurati: la svolta è più vicina.' }), { needs: r => r.coup?.stage === 'plotting', needsLabel: 'Serve una congiura in corso.' }),
  act('appello-nazione', 'esiti', CRISIS, 'Lancia un appello alla Nazione', 'Un discorso di unità: più legittimità, meno dissenso.', 3, (r) => ({ regime: withMeters(r, { legitimacy: 4, dissent: -3, resentment: -1 }), fx: { trust: 1.5 }, line: 'L’appello alla Nazione ricompatta una parte dell’opinione pubblica.' })),
  // the actions of the roles that are not the head: the court proposes, the heir builds a following, the apparatus reports, the opposition organises and denounces
  act('proponi-nomina', 'nomine', ['monarchia-assoluta', 'monarchia-costituzionale'], 'Proponi una nomina al Sovrano', 'Suggerisci un nome fedele per un incarico: se il Sovrano accetta, la tua fazione cresce a corte.', 1, (r, c) => { const ok = (c.rand ?? Math.random)() < 0.6; return { regime: withMeters({ ...r, courtFactions: clamp((r.courtFactions ?? 30) + (ok ? 2 : -1)) }, ok ? { loyalty: 2 } : { resentment: 1 }), fx: {}, line: ok ? 'Il Sovrano accoglie la tua proposta: un tuo uomo entra nell’amministrazione.' : 'Il Sovrano respinge la proposta: a corte se ne parla.' }; }),
  act('seguito-erede', 'dinastia', MONARCHY, 'Costruisci il tuo seguito', 'Visite, patronati e amicizie a corte: l’erede diventa una figura con un proprio consenso.', 0, (r) => ({ regime: withMeters({ ...r, heir: r.heir ? { ...r.heir, approval: clamp(r.heir.approval + 5) } : r.heir }, { legitimacy: 1 }), fx: { trust: 0.3 }, line: 'L’erede raccoglie un seguito proprio: il Paese comincia a conoscerlo.' }), { ap: 1, funds: 150 }),
  act('rapporto-vertice', 'apparati', AUTH, 'Fai rapporto al vertice', 'Riferisci su uomini e umori del tuo settore: guadagni fiducia, ma qualcuno finisce nel mirino.', 0, (r) => ({ regime: withMeters(r, { loyalty: 2, resentment: 1 }), fx: {}, line: 'Il tuo rapporto arriva al vertice: la tua posizione si rafforza.' }), { ap: 1 }),
  act('rete-opposizione', 'opposizione', [...MONARCHY, ...AUTH, ...CRISIS], 'Organizza la rete dell’opposizione', 'Riunioni, contatti, una struttura che regge alla repressione: l’opposizione cresce, il rischio anche.', 0, (r, c) => { const caught = (c.rand ?? Math.random)() < r.meters.repression / 260; return { regime: withMeters(r, caught ? { opposition: -2, repression: 3, resentment: 3 } : { opposition: 5, dissent: 2 }), fx: caught ? { trust: -0.5 } : {}, line: caught ? 'Una riunione viene scoperta: arresti e perquisizioni, ma il risentimento cresce.' : 'La rete dell’opposizione si allarga: nuove sedi, nuovi contatti.' }; }, { ap: 2 }),
  act('denuncia-pubblica', 'opposizione', [...MONARCHY, ...AUTH, ...CRISIS], 'Denuncia pubblicamente il potere', 'Un appello, un articolo, una piazza: la legittimità del potere cala, la tua esposizione cresce.', 0, (r) => ({ regime: withMeters({ ...r, republicanism: monarchic(r.form) ? clamp((r.republicanism ?? 20) + 3) : r.republicanism }, { legitimacy: -3, dissent: 3, opposition: 2 }), fx: { trust: -0.6 }, line: 'La tua denuncia circola nel Paese: il potere perde credito.' }), { ap: 1 })
]);
// WHO can do each action (the capabilities of the player's role, game-modes REGIME_ROLES) and the cost review: days for what takes time, capital only for the exercise of power.
// An action of the head (decrees, purges, the Council of the Crown) is not in the list of a court councillor; asking the Sovereign for an audience is not in the list of the Sovereign.
const ACCESS = Object.freeze({
  'udienza-sovrano': { caps: ['regime-heir', 'regime-court', 'regime-party', 'regime-opposition'], cost: 0, ap: 1 },
  'discorso-corona': { caps: ['regime-head', 'regime-court', 'regime-heir'] },
  'presenta-erede': { caps: ['regime-head', 'regime-heir'] },
  'accordo-dinastico': { caps: ['regime-head', 'regime-heir', 'regime-court'] },
  'raccordo-governo': { caps: ['regime-head', 'regime-court', 'regime-party'] },
  'consiglio-corona': { caps: ['regime-head'] },
  'dialogo-repubblicano': { caps: ['regime-head', 'regime-court', 'regime-heir', 'regime-party'] },
  'incontro-partiti': { caps: ['regime-head', 'regime-heir', 'regime-court'], cost: 0, ap: 1 },
  'decreti-nomine': { caps: ['regime-head'] },
  'allenta-corte': { caps: ['regime-head'] },
  'riunione-apparato': { caps: ['regime-head', 'regime-apparatus'], cost: 0, ap: 1 },
  epurazione: { caps: ['regime-head'] },
  'tavolo-opposizione': { caps: ['regime-head', 'regime-party'] },
  'controllo-informazione': { caps: ['regime-head', 'regime-apparatus'] },
  'rapporti-internazionali': { caps: ['regime-head', 'regime-party'] },
  'tavolo-istituzionale': { caps: ['regime-head', 'regime-institutions'], cost: 0, ap: 1 },
  'sorveglianza-ufficiali': { caps: ['regime-head'] },
  'dialogo-militari': { caps: ['regime-head', 'regime-institutions', 'regime-officer'] },
  'sostieni-congiura': { caps: ['regime-officer', 'regime-opposition', 'regime-party'] },
  'appello-nazione': { caps: ['regime-head', 'regime-institutions', 'regime-opposition'] },
  'proponi-nomina': { caps: ['regime-court'] },
  'seguito-erede': { caps: ['regime-heir'] },
  'rapporto-vertice': { caps: ['regime-apparatus'] },
  'rete-opposizione': { caps: ['regime-opposition'] },
  'denuncia-pubblica': { caps: ['regime-opposition', 'regime-party'] }
});
const accessOf = item => { const rule = ACCESS[item.id] ?? {}; return { ...item, caps: rule.caps ?? [], cost: rule.cost ?? item.cost, ap: rule.ap ?? item.ap ?? 0, funds: item.funds ?? 0 }; };
export const actionAllowed = (regime, item) => { const caps = roleCapsOf(regime); return (ACCESS[item.id]?.caps ?? []).some(cap => caps.has(cap)); };
export const REGIME_ACTION_COOLDOWN_WEEKS = 3;
// the actions of the area open now, with whether they can be paid and when they are available again
export function regimeActionsView(regime, { capital = 0, ap = Infinity, funds = Infinity, week = regime?.week ?? 0 } = {}) {
  if (!regime || regime.ended) return [];
  return ACTIONS.filter(item => item.forms.includes(regime.form) && actionAllowed(regime, item)).map(accessOf).map(item => {
    const last = regime.flags?.acts?.[item.id];
    const wait = last == null ? 0 : Math.max(0, item.cooldown - (week - last));
    const missing = item.needs && !item.needs(regime) ? item.needsLabel : null;
    const price = priceOf(item);
    const reason = missing ?? (wait > 0 ? `Di nuovo disponibile tra ${wait} ${wait === 1 ? 'settimana' : 'settimane'}.` : priceProblem(price, { ap, funds, capital }));
    return { id: item.id, area: item.area, label: item.label, detail: item.detail, cost: item.cost, price, priceText: priceText(price), reason, available: !reason };
  });
}
export function actRegime(regime, actionId, { date, week, rand = Math.random, capital = 0, ap = Infinity, funds = Infinity } = {}) {
  const item = ACTIONS.find(entry => entry.id === actionId && entry.forms.includes(regime?.form));
  if (!item || regime?.ended) throw new Error('Azione non disponibile in questo regime.');
  if (!actionAllowed(regime, item)) throw new Error('La tua carica non ti dà questo potere.');
  const view = regimeActionsView({ ...regime, week }, { capital, ap, funds, week }).find(entry => entry.id === actionId);
  if (!view?.available) throw new Error(view?.reason ?? 'Azione non disponibile.');
  const result = item.apply({ ...regime }, { date, week, rand });
  const next = log({ ...result.regime, flags: { ...(result.regime.flags ?? {}), acts: { ...(result.regime.flags?.acts ?? {}), [item.id]: week } } }, date, result.line, 'azione');
  return { regime: next, fx: { ...emptyFx(), ...result.fx }, line: result.line, cost: view.cost, price: view.price };
}

// ---------- what the screen shows ----------
export function regimeView(regime, { capital = 0, ap = Infinity, funds = Infinity } = {}) {
  if (!regime) return null;
  const spec = SCENARIOS[regime.scenario];
  const form = FORMS[regime.form]?.label ?? regime.form;
  const meters = Object.entries(METERS).map(([id, info]) => ({ id, label: info.label, hint: info.hint, good: info.good, value: Math.round(regime.meters[id] ?? 0) }));
  const decision = regime.pending && D[regime.pending.kind] ? { kind: regime.pending.kind, title: D[regime.pending.kind].title, text: D[regime.pending.kind].text(regime), weeksLeft: Math.max(0, DECISION_DEADLINE_WEEKS - ((regime.week ?? regime.pending.week) - regime.pending.week)), options: D[regime.pending.kind].options.map(o => ({ id: o.id, label: o.label, detail: o.detail, cost: o.cost, affordable: capital >= o.cost, default: Boolean(o.default) })) } : null;
  const institutions = [];
  if (monarchic(regime.form)) institutions.push({ id: 'corona', label: `La Corona · ${regime.house}`, value: Math.round(regime.head.approval), note: `${regime.head.title} ${regime.head.name}, ${Math.floor(regime.head.age)} anni, salute ${Math.round(regime.head.health)}%` }, { id: 'erede', label: 'L’erede', value: Math.round(regime.heir.approval), note: `${regime.heir.name}, ${Math.floor(regime.heir.age)} anni` }, { id: 'repubblicani', label: 'Movimento repubblicano', value: Math.round(regime.republicanism ?? 0), note: 'Consenso a una Repubblica' }, { id: 'corte', label: regime.form === 'monarchia-assoluta' ? 'Fazioni di corte' : 'Consiglio della Corona', value: Math.round(regime.courtFactions ?? 0), note: regime.form === 'monarchia-assoluta' ? 'Il potere è nella Corona' : 'Il Sovrano consulta e nomina il Governo' });
  else institutions.push({ id: 'capo', label: regime.head.title, value: Math.round(regime.head.approval), note: regime.head.name });
  institutions.push({ id: 'apparato', label: 'Forze armate e apparato', value: Math.round(regime.meters.loyalty), note: 'Fedeltà al potere in carica' }, { id: 'opposizione', label: 'Opposizione', value: Math.round(regime.meters.opposition), note: 'Organizzazione e capacità di mobilitare' });
  // the bodies of power that the scenario lenses of the page need (the court, the Government and Parliament, the information)
  institutions.push({ id: 'governo', label: regime.form === 'monarchia-costituzionale' ? 'Parlamento e Governo' : regime.form === 'repubblica-in-crisi' ? 'Governo e Parlamento' : 'Governo e amministrazione', value: Math.round(regime.meters.stability), note: 'Tenuta delle istituzioni' });
  if (regime.form === 'dittatura' || regime.form === 'regime-autoritario') institutions.push({ id: 'stampa', label: 'Stampa e informazione', value: Math.round(100 - regime.meters.repression), note: 'Libertà di informazione' });
  const coup = regime.coup?.stage === 'plotting' ? { support: Math.round(regime.coup.support), leader: regime.coup.leader } : null;
  return { scenario: spec?.label, formId: regime.form, actions: regimeActionsView(regime, { capital, ap, funds }), playerRole: playerRoleOf(regime), roleLabel: REGIME_ROLES[playerRoleOf(regime)] ? (REGIME_ROLES[playerRoleOf(regime)].head ? regime.head?.title : REGIME_ROLES[playerRoleOf(regime)].label) : null, heir: regime.heir ?? null, house: regime.house ?? null, republicanism: regime.republicanism ?? null, courtFactions: regime.courtFactions ?? null, scenarioId: regime.scenario, form, ended: regime.ended, phase: regime.phase, head: regime.head, meters, decision, institutions, coup, log: (regime.log ?? []).slice(0, 12), transitions: regime.transitions ?? [], lastScene: regime.lastScene };
}
