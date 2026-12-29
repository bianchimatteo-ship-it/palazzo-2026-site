// The regime of the ALTERNATIVA family (core/game-modes.js): monarchies, authoritarian regimes and the crisis that ends in a coup (or in the restoration of the constitutional order).
// A classic career has NO regime (state.regime is never created for it): the two families stay apart. Pure functions of the state: week after week the meters drift with the society (trust,
// satisfaction, work, prices), a rare episode can happen (succession, coup, protests, elections run by the regime, the republican movement) and asks the player for a decision; a decision that
// is not taken is taken by the staff after a few weeks (the default option), so the game never stops. A form of State can change (a constitution is granted, a coup succeeds, the order
// is restored, a referendum ends the Crown): every change is written in `transitions` and in the log. Nothing here is decoration: every meter moves the society, the stability of the
// Government or the next episode.
import { SCENARIOS, FORMS, REGIME_ROLES, defaultRegimeRole, regimeRoleCaps } from './game-modes.js?v=20261228-2';
import { BALLOT, HEAD_DECIDES_AFTER, PUSH_COST, advanceBallot, ballotStage, ensureBallot, goalsOf, headChoice, holdsConsultations, isHead, settleGoals } from './regime-course.js?v=20261228-2';
import { moveOwn, FORM_ACCESS, coupRoad, formActions, formMeter, formWeek, plotGuard } from './regime-forms.js?v=20261228-2';
import { EDICTS, PLOT_FACTIONS, SPECIAL_ACCESS, SUCCESSIONS, kingdomActions, plotActions, plotActive, plotChance, plotSupport, specialDecisions, specialWeek } from './regime-special.js?v=20261228-2';
export { actRise, advanceRise, createRise, riseView } from './regime-rise.js?v=20261228-2';
import { ensureLands, landsWeek } from './regime-lands.js?v=20261228-2';
import { priceOf, priceProblem, priceText } from './price.js?v=20261228-2';

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round = value => Math.round(value * 10) / 10;
const pick = (list, rand) => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
export { actOnLand, landsView } from './regime-lands.js?v=20261228-2';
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
  let next = { ...made, playerRole, flags: { ...made.flags, ...(name ? { playerName: name, playerAge: player?.age ?? null } : {}) } };
  if (spec?.head && name) next = { ...next, head: { ...next.head, name, player: true, age: player?.age ?? next.head.age, health: Math.max(next.head.health, 78) } };
  // a Sovereign played by the user has an heir of the next generation
  if (spec?.head && name && next.heir && player?.age) next = { ...next, heir: { ...next.heir, age: Math.max(4, Math.min(next.heir.age, player.age - 24)) } };
  if (spec?.heir && name && next.heir) next = { ...next, heir: { ...next.heir, name, player: true, age: player?.age ?? next.heir.age } };
  // the regions of the State, with the one the player comes from (regime-lands.js)
  return ensureLands(ensureBallot(next, week), { seed: `${date ?? ''}|${next.head?.name ?? ''}|${name ?? ''}`, home: player?.home ?? null });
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
  return { ...base, head: { name: pick(LEADERS, rand), title: TITLES['repubblica-in-crisi'], age: 62, health: 74, approval: 50 }, meters: common({ legitimacy: 48, stability: 42, loyalty: 52, dissent: 52, opposition: 46, repression: 14, resentment: 26 }), coup: { stage: 'plotting', week: week, support: 38 + Math.floor(rand() * 15), leader: `Generale ${pick(LEADERS, rand)}` } };
}

const log = (regime, date, text, kind = 'regime') => ({ ...regime, log: [{ date, text, kind }, ...(regime.log ?? [])].slice(0, 60) });
const withMeters = (regime, delta) => ({ ...regime, meters: Object.fromEntries(Object.entries(regime.meters).map(([key, value]) => [key, round(clamp(value + (delta[key] ?? 0)))])) });
// What an action moves is worth less the closer a meter is to its end: a loyal apparatus cannot be made loyal without limit, an exhausted opposition has little left to lose.
const temper = (before, after) => ({ ...after, meters: Object.fromEntries(Object.entries(after.meters).map(([key, value]) => { const from = before.meters[key] ?? value, delta = value - from; const room = delta > 0 ? clamp((100 - from) / 42, 0.12, 1) : clamp(from / 42, 0.12, 1); return [key, round(clamp(from + delta * room))]; })) });
// Nobody at the top is ever safe: a plot is rare with a loyal apparatus, likely with a disloyal one or with years of rancour.
const plotRisk = m => 0.0012 + Math.max(0, 55 - m.loyalty) * 0.0011 + Math.max(0, m.resentment - 50) * 0.0006;
const setForm = (regime, form, date, why) => ({ ...regime, form, transitions: [...(regime.transitions ?? []), { date, from: regime.form, to: form, why }] });
const restored = (regime, date, week, why) => ({ ...setForm(regime, 'ordine-ripristinato', date, why), coup: { stage: 'resolved', week, support: 0, leader: null }, phase: 'ordinario', restoredWeek: week });
const sceneOf = (regime, kind, date, title, extra = {}) => ({ ...regime, lastScene: { kind, date, title, ...extra } });

// ---------- the decisions ----------
// Each decision: a kind, a text and options. `apply(regime, ctx)` returns { regime, fx, line, scene? }. `default` is taken by the staff when the player does not answer in time.
// The crown passes to the heir under the rules of the dynasty (death or abdication) and a new heir is born to the line.
const inherit = (r, { rand }) => { const successor = { name: `${r.heir.name}`, title: 'Sovrano', age: r.heir.age, health: 84 - Math.floor(rand() * 10), approval: clamp(r.heir.approval), ...(r.heir.player ? { player: true } : {}) }; return withMeters({ ...r, head: successor, heir: { name: pick(HEIRS.filter(name => name !== successor.name), rand), age: 8 + Math.floor(rand() * 20), approval: 52 + Math.floor(rand() * 20) } }, { legitimacy: (successor.approval - 50) * 0.25, stability: -3 }); };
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
const setBallot = (r, c, patch) => { const base = ensureBallot(r, c.week); return base.ballot ? { ...base, ballot: { ...base.ballot, ...patch } } : base; };
D.elezioni = {
  title: 'Le elezioni del regime', text: r => `Si vota${r.ballot?.admitted === false ? ' senza la lista dell’opposizione, esclusa dal consiglio di vigilanza' : r.ballot?.admitted ? ' e la lista dell’opposizione è ammessa' : ''}: il vertice può gestire il risultato o lasciare che le urne parlino.`, options: [
    opt('gestire', 'Gestisci il risultato', 'Vittoria sicura ma elezioni screditate.', 5, (r, c) => ({ regime: setBallot(withMeters(r, { legitimacy: -4, resentment: 8, opposition: -4, repression: 6 }), c, { mode: 'gestita' }), fx: { trust: -3 }, line: 'Il voto sarà controllato: il risultato è scritto prima delle urne, la credibilità cala.' })),
    opt('libere', 'Elezioni più libere', 'Si conta davvero: guadagni legittimità, ma il regime può perdere.', 7, (r, c) => ({ regime: setBallot(withMeters(r, { legitimacy: 5, opposition: 6, dissent: -4, repression: -6 }), c, { mode: 'libera' }), fx: { trust: 4 }, line: 'Il voto si conterà davvero: la legittimità cresce, l’opposizione prende fiato.' }), { default: true }),
    opt('rinviare', 'Rinvia il voto di sei mesi', 'Eviti il rischio oggi, accumuli risentimento.', 3, (r, c) => ({ regime: setBallot(withMeters(r, { legitimacy: -6, resentment: 7, dissent: 4 }), c, { week: c.week + 26, stage: 'calendario', mode: null, filed: false, admitted: null }), fx: { trust: -4 }, line: 'La consultazione è rinviata di sei mesi: il dissenso cresce.' }))
  ]
};
D['sconfitta-urne'] = {
  title: 'Il regime ha perso il voto', text: r => `Il partito del regime si ferma al ${String(r.ballots?.[0]?.regime ?? 0).replace('.', ',')}%. Riconoscere il risultato, dividere il potere o cancellare le urne?`, options: [
    opt('riconoscere', 'Riconosci la sconfitta', 'Fine del regime: transizione verso istituzioni libere.', 6, (r, c) => { let next = setForm({ ...r, ended: true, phase: 'transizione' }, 'transizione-democratica', c.date, 'Il regime riconosce la sconfitta elettorale'); next = sceneOf(next, 'transizione', c.date, 'Il regime cede il potere'); return { regime: log(next, c.date, 'Il regime riconosce la sconfitta: inizia la transizione democratica.', 'svolta'), fx: { trust: 6, satisfaction: 2 }, line: 'Il regime cede il potere: transizione democratica.' }; }),
    opt('condividere', 'Forma un governo con l’opposizione', 'Il vertice resta, ma l’opposizione entra nelle istituzioni.', 5, (r) => ({ regime: withMeters(r, { opposition: 6, legitimacy: 4, dissent: -6, repression: -10, loyalty: -5 }), fx: { trust: 3 }, line: 'L’opposizione entra nel governo: il regime si apre senza lasciare il comando.' }), { default: true }),
    opt('annullare', 'Annulla il voto', 'Le urne sono cancellate: il regime diventa una dittatura.', 5, (r, c) => { let next = setForm({ ...r, assembly: null }, 'dittatura', c.date, 'Il regime annulla il voto perso'); next = withMeters(next, { repression: 18, legitimacy: -12, resentment: 14, dissent: 8, loyalty: 3 }); return { regime: log(next, c.date, 'Il voto è annullato e l’assemblea sciolta: il regime diventa una dittatura.', 'svolta'), fx: { trust: -6, stability: -2 }, line: 'Il voto è annullato: nasce una dittatura.' }; })
  ]
};
D.trattativa = {
  title: 'L’opposizione chiede la fine del regime', text: r => `Scioperi e piazze in tutto il Paese: l’opposizione (${Math.round(r.meters.opposition)}%) chiede un tavolo per la transizione, l’apparato tentenna (fedeltà ${Math.round(r.meters.loyalty)}%).`, options: [
    opt('negoziare', 'Negozia una transizione', 'Il regime finisce con un accordo e garanzie per tutti.', 6, (r, c) => { if (r.form === 'monarchia-assoluta') { let crown = setForm(r, 'monarchia-costituzionale', c.date, 'Costituzione negoziata con l’opposizione'); crown = sceneOf(withMeters(crown, { legitimacy: 10, dissent: -16, opposition: -10, repression: -14 }), 'cerimonia', c.date, 'Il Sovrano giura sulla Costituzione'); return { regime: log(crown, c.date, 'Corona e opposizione firmano una Costituzione: nasce la monarchia costituzionale.', 'svolta'), fx: { trust: 5, stability: 2 }, line: 'La Costituzione è negoziata: la monarchia diventa costituzionale.' }; } let next = setForm({ ...r, ended: true, phase: 'transizione' }, 'transizione-democratica', c.date, 'Transizione negoziata con l’opposizione'); next = sceneOf(next, 'transizione', c.date, 'La firma dell’accordo di transizione'); return { regime: log(next, c.date, 'Regime e opposizione firmano la transizione democratica.', 'svolta'), fx: { trust: 6, satisfaction: 1 }, line: 'Accordo firmato: transizione democratica.' }; }),
    opt('concessioni', 'Offri concessioni', 'Liberazioni e stampa meno controllata: la piazza si calma per qualche mese.', 5, (r) => ({ regime: withMeters(r, { opposition: -12, dissent: -10, repression: -12, legitimacy: 3, loyalty: -2 }), fx: { trust: 2 }, line: 'Le concessioni calmano la piazza: l’opposizione si divide.' }), { default: true }),
    opt('resistere', 'Resisti con la forza', 'Se l’apparato non obbedisce, il regime cade.', 4, (r, c) => { if (c.rand() * 100 < 25 + r.meters.opposition * 0.5 - r.meters.loyalty * 0.5) { let next = setForm({ ...r, ended: true, phase: 'transizione' }, 'transizione-democratica', c.date, 'L’apparato non obbedisce: il regime cade'); next = sceneOf(next, 'proteste', c.date, 'Il regime cade nelle piazze'); return { regime: log(next, c.date, 'L’apparato si rifiuta di sparare: il regime cade.', 'svolta'), fx: { trust: 3, stability: -5 }, line: 'L’apparato non obbedisce: il regime cade.' }; } return { regime: withMeters(r, { opposition: -18, dissent: -8, repression: 16, resentment: 14, legitimacy: -6 }), fx: { trust: -5 }, line: 'La piazza è sgomberata con la forza: l’opposizione è decapitata, il rancore resta.' }; })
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
      if (ok) { let next = { ...r, coup: { ...r.coup, stage: 'resolved', support: 0 }, phase: 'ordinario' }; next = withMeters(next, { stability: 10, loyalty: 6, legitimacy: 4, repression: 6 }); if (r.form === 'repubblica-in-crisi') next = restored(next, c.date, c.week, 'La congiura è sventata: ordine costituzionale ripristinato'); next = sceneOf(next, 'ripristino', c.date, 'La congiura è sventata'); return { regime: log(next, c.date, 'I congiurati sono arrestati: il colpo di Stato è sventato.', 'svolta'), fx: { trust: 3, stability: 6 }, line: 'Il colpo di Stato è sventato.' }; }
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
    opt('controllata', 'Concedi consultazioni controllate', 'La dittatura diventa un regime autoritario con un’assemblea e un voto sorvegliato.', 6, (r, c) => { let next = setForm(r, 'regime-autoritario', c.date, 'Il regime concede consultazioni controllate'); next = withMeters(next, { repression: -14, legitimacy: 6, opposition: 8, dissent: -4 }); return { regime: log(next, c.date, 'Il regime istituisce un’assemblea e un voto sorvegliato.', 'svolta'), fx: { trust: 3 }, line: 'Nasce un regime autoritario con consultazioni controllate.' }; }, { when: r => r.form === 'dittatura' }),
    opt('mantenere', 'Mantieni la linea', 'Nulla cambia.', 0, (r) => ({ regime: withMeters(r, { legitimacy: 1 }), fx: {}, line: 'Il regime mantiene la linea.' }), { default: true })
  ]
};
const KIT = { setForm, sceneOf, withMeters, log, moveOwn, restored: (...args) => restored(...args) };
Object.assign(D, specialDecisions({ opt, withMeters, kit: KIT, everyRole: Object.keys(REGIME_ROLES) }));
// The ordinary matters of each form: they come every few months to whoever is at the top, and no option is free. (Without them a quiet Crown or a quiet regime asked nothing for years.)
D['governo-corona'] = {
  title: 'La Corona e il nuovo Governo', text: r => `I partiti non trovano un accordo e guardano a ${r.head.title.toLowerCase() === 'sovrano' ? 'chi porta la Corona' : r.head.name}: chi riceve l’incarico?`, options: [
    opt('maggioranza', 'Chi ha più seggi', 'La regola del Regno: legittimità, ma un Governo più fragile.', 1, (r) => ({ regime: withMeters(r, { legitimacy: 3, stability: -3 }), fx: { trust: 1, stability: -1 }, line: 'L’incarico va a chi ha più seggi: la regola è salva, i numeri sono stretti.' }), { default: true }),
    opt('tecnico', 'Una personalità sopra le parti', 'Più stabilità, ma i partiti accusano la Corona di scegliere.', 3, (r) => ({ regime: withMeters({ ...r, republicanism: clamp((r.republicanism ?? 20) + 5) }, { stability: 5, legitimacy: -2, opposition: 2 }), fx: { stability: 2 }, line: 'L’incarico a una personalità sopra le parti regge, ma i repubblicani hanno un argomento in più.' })),
    opt('attendere', 'Altre consultazioni', 'Nessuna scelta sbagliata, settimane di vuoto.', 0, (r) => ({ regime: withMeters(r, { stability: -4, dissent: 2 }), fx: { trust: -1 }, line: 'Le consultazioni continuano: il Paese aspetta un Governo.' }))
  ]
};
D['tributi-corona'] = {
  title: 'Il tesoro della Corona', text: () => 'Le casse reali sono vuote: qualcuno deve pagare i conti dello Stato.', options: [
    opt('nobilta', 'Tassa i patrimoni della corte', 'Il Paese approva, le fazioni no.', 4, (r) => ({ regime: withMeters({ ...r, courtFactions: clamp((r.courtFactions ?? 50) + 9) }, { dissent: -5, legitimacy: 3, loyalty: -5 }), fx: { satisfaction: 1 }, line: 'La corte paga: il Paese applaude, le fazioni si riuniscono di notte.' })),
    opt('popolo', 'Nuove imposte sui consumi', 'La corte resta fedele, le città protestano.', 1, (r) => ({ regime: withMeters(r, { dissent: 7, resentment: 4, loyalty: 3 }), fx: { satisfaction: -1.5, trust: -1 }, line: 'Le nuove imposte pesano sulle città: il dissenso sale.' })),
    opt('esercito', 'Riduci le spese dell’esercito', 'Conti in ordine, ufficiali scontenti.', 2, (r) => ({ regime: withMeters(r, { loyalty: -7, stability: 2 }), fx: {}, line: 'I conti tornano, ma nei reparti si mormora.' }), { default: true })
  ]
};
D.apparato = {
  title: 'Due uomini forti nell’apparato', text: r => `Il capo della polizia e lo stato maggiore si contendono gli stessi poteri: ${r.head.name} non può più rimandare.`, options: [
    opt('polizia', 'Rafforza la polizia', 'Più controllo sulle piazze, più risentimento.', 2, (r) => ({ regime: withMeters(r, { repression: 7, resentment: 5, loyalty: -3, dissent: -4 }), fx: { trust: -1 }, line: 'La polizia ottiene i poteri che chiedeva: lo stato maggiore incassa in silenzio.' })),
    opt('esercito', 'Rafforza lo stato maggiore', 'Fedeltà oggi, un esercito che pesa di più domani.', 2, (r) => ({ regime: withMeters(r, { loyalty: 6, legitimacy: -2, repression: -2 }), fx: {}, line: 'Lo stato maggiore vince la contesa e presenta il conto.' }), { default: true }),
    opt('dividere', 'Tieni tutti in equilibrio', 'Nessuno è abbastanza forte per tradire, nessuno è contento.', 4, (r) => ({ regime: withMeters(r, { loyalty: -2, stability: 4 }), fx: {}, line: 'Poteri divisi e controllati a vicenda: l’apparato si sorveglia da solo.' }))
  ]
};
D.pane = {
  title: 'Il prezzo del pane', text: () => 'I prezzi salgono e davanti ai negozi si formano le code: è la prima cosa di cui parla il Paese.', options: [
    opt('prezzi', 'Blocca i prezzi', 'Il Paese respira, il mercato nero cresce.', 3, (r) => ({ regime: withMeters(r, { dissent: -7, legitimacy: 2, stability: -2 }), fx: { satisfaction: 1 }, line: 'I prezzi sono bloccati: le code si accorciano, il mercato nero no.' }), { default: true }),
    opt('silenzio', 'Vieta di parlarne', 'Le code restano, i giornali tacciono.', 1, (r) => ({ regime: withMeters(r, { repression: 5, resentment: 6, dissent: -2 }), fx: { trust: -2 }, line: 'I giornali tacciono sulle code: chi le fa lo sa lo stesso.' })),
    opt('riserve', 'Apri le riserve dello Stato', 'Costa, ma il gesto si vede.', 5, (r) => ({ regime: withMeters(r, { dissent: -6, legitimacy: 5, loyalty: -2 }), fx: { satisfaction: 1.5, trust: 1 }, line: 'Le riserve dello Stato arrivano nei mercati: il gesto resta impresso.' }))
  ]
};
// More ordinary matters (ZIP56): a head of State or a head of a regime was asked almost nothing for months. Same rule: no option is free of consequences. `roles`: a matter that belongs to that role and not to the head (the opposition has its own nights).
const matter = (id, title, text, options, roles = null) => { D[id] = { title, text: () => text, ...(roles ? { roles } : {}), options: options.map(([key, label, detail, cost, meters, fx, line, usual]) => opt(key, label, detail, cost, r => ({ regime: withMeters(r, meters), fx, line }), usual ? { default: true } : {})) }; };
matter('grazia', 'Una domanda di grazia', 'La famiglia di un condannato politico scrive a chi comanda: la lettera è già nelle mani dei giornali stranieri.', [
  ['concedere', 'Concedi la grazia', 'Un gesto che il Paese ricorda; l’apparato lo legge come debolezza.', 2, { legitimacy: 4, resentment: -4, loyalty: -3 }, { trust: 1 }, 'La grazia è firmata: il Paese ringrazia, l’apparato mugugna.', 0],
  ['esilio', 'Commuta la pena in esilio', 'Nessun martire in patria, una voce in più all’estero.', 1, { opposition: 2, dissent: -2, resentment: -1 }, {}, 'Il condannato lascia il Paese: parlerà da lontano.', 1],
  ['rifiutare', 'Respingi la domanda', 'La linea resta dura, il risentimento anche.', 0, { loyalty: 3, resentment: 5, legitimacy: -2 }, { trust: -1 }, 'La domanda è respinta: la lettera fa il giro d’Europa.', 0]
]);
matter('universita', 'Gli studenti occupano l’università', 'Aule occupate, assemblee fino a notte: i professori chiedono di non far entrare nessuno in divisa.', [
  ['sgombero', 'Ordina lo sgombero', 'Le aule tornano vuote in una notte, le famiglie non dimenticano.', 2, { repression: 6, dissent: -4, resentment: 6 }, { trust: -1.5 }, 'L’università è sgomberata prima dell’alba: restano i cancelli chiusi.', 0],
  ['ascolto', 'Ricevi una delegazione', 'Gli studenti ottengono ascolto; altri vorranno lo stesso.', 3, { legitimacy: 3, dissent: -3, opposition: 3 }, { trust: 1.5 }, 'Una delegazione è ricevuta: l’occupazione finisce, le richieste restano sul tavolo.', 1],
  ['attesa', 'Aspetta gli esami', 'Non costa nulla, ma l’occupazione può allargarsi.', 0, { dissent: 4, stability: -2 }, {}, 'Nessuno interviene: le occupazioni diventano tre.', 0]
]);
matter('prestito', 'Un prestito dall’estero', 'Un Paese alleato offre denaro alle casse dello Stato. In cambio vuole una base e il silenzio.', [
  ['accettare', 'Accetta il prestito', 'Le casse respirano, la sovranità un po’ meno.', 1, { stability: 5, legitimacy: -4, dissent: -2 }, { satisfaction: 1 }, 'Il prestito è firmato: i conti tornano, sul porto sventola un’altra bandiera.', 0],
  ['trattare', 'Tratta sulle condizioni', 'Meno denaro, nessuna base.', 4, { stability: 2, legitimacy: 2 }, {}, 'La trattativa porta metà del denaro e nessuna base.', 1],
  ['rifiutare', 'Rifiuta', 'Un gesto d’orgoglio che qualcuno pagherà.', 0, { legitimacy: 4, stability: -4, dissent: 2 }, { satisfaction: -1 }, 'L’offerta è respinta: applausi in piazza, conti in rosso.', 0]
]);
matter('raccolto', 'Il raccolto è perduto', 'La siccità ha bruciato i campi: le province chiedono grano e meno imposte.', [
  ['grano', 'Compra grano all’estero', 'Costa caro, ma nessuno resta senza pane.', 5, { dissent: -7, legitimacy: 4 }, { satisfaction: 1.5 }, 'Le navi di grano entrano in porto: le province lo sapranno.', 0],
  ['imposte', 'Sospendi le imposte per un anno', 'Le campagne respirano, lo Stato rallenta.', 2, { dissent: -4, stability: -3 }, { satisfaction: 0.5 }, 'Le imposte sono sospese nelle province colpite: gli uffici tirano la cinghia.', 1],
  ['province', 'Lascia che ci pensino le province', 'Chi ha dà, chi non ha resta indietro.', 0, { dissent: 6, resentment: 3 }, { satisfaction: -1.5, trust: -1 }, 'Ogni provincia fa da sé: dalle più povere partono le famiglie.', 0]
]);
matter('parata', 'L’anniversario del potere', 'L’apparato vuole una parata grandiosa. Le città hanno altro per la testa.', [
  ['grande', 'Una parata grandiosa', 'L’apparato si specchia, il conto si vede.', 3, { loyalty: 6, dissent: 3 }, {}, 'Carri, bande e bandiere per tutto il giorno: l’apparato è fiero, le code sono rimaste.', 0],
  ['sobria', 'Una cerimonia sobria', 'Il risparmio va alle famiglie dei caduti.', 1, { legitimacy: 3, loyalty: -1, resentment: -2 }, { trust: 1 }, 'La cerimonia dura un’ora: il risparmio va alle famiglie dei caduti.', 1],
  ['annullare', 'Annulla la festa', 'Nessuna spesa, nessun palco. E molte domande.', 0, { loyalty: -5, dissent: -2 }, {}, 'Niente parata: nei comandi ci si chiede perché.', 0]
]);
matter('scandalo-corte', 'Uno scandalo a corte', 'Debiti di gioco, gioielli impegnati e un nome della famiglia: domani lo sapranno tutti.', [
  ['verita', 'Racconta tutto', 'La Corona ne esce ferita ma credibile.', 2, { legitimacy: 2, stability: -2, resentment: -3 }, { trust: 1.5 }, 'La Corona racconta tutto: due giorni di vergogna, poi il rispetto.', 1],
  ['pagare', 'Paga i debiti in silenzio', 'Se nessuno parla, è finita qui.', 4, { loyalty: 3, resentment: 2 }, {}, 'I debiti sono saldati, i testimoni ringraziano, per ora.', 0],
  ['allontanare', 'Allontana il parente', 'Un esempio per tutti, una frattura in famiglia.', 1, { legitimacy: 4, loyalty: -4 }, { trust: 1 }, 'Il parente lascia il palazzo: il Paese approva, un ramo della famiglia non si presenta a cena.', 0]
]);
matter('giornale', 'Un’inchiesta sul regime', 'Un giornale ha le carte sugli appalti di un ministro. Esce domattina, se esce.', [
  ['sequestro', 'Sequestra le copie', 'L’inchiesta non esce. Tutti sanno che c’era.', 1, { repression: 5, resentment: 5, legitimacy: -3, loyalty: 2 }, { trust: -1.5 }, 'Le copie sono sequestrate in tipografia: l’inchiesta circola a mano.', 0],
  ['ministro', 'Sacrifica il ministro', 'La stampa ha un trofeo, l’apparato un esempio.', 2, { legitimacy: 5, loyalty: -5 }, { trust: 2 }, 'Il ministro si dimette prima di colazione: l’apparato prende nota.', 0],
  ['smentire', 'Fai uscire una smentita', 'Due versioni, e ognuno crede alla sua.', 2, { legitimacy: -1, dissent: 1 }, {}, 'Inchiesta e smentita escono lo stesso giorno: il Paese si divide.', 1]
]);
matter('firma', 'Una legge divisiva da firmare', 'Il Parlamento ha approvato una legge per un voto. Le piazze chiedono alla Corona di non firmarla.', [
  ['firmare', 'Firma', 'La regola è salva: decide il Parlamento.', 0, { legitimacy: 2, stability: 2, dissent: 3 }, {}, 'La legge è firmata: la Corona resta al suo posto, le piazze protestano.', 1],
  ['rinviare', 'Rinvia con un messaggio alle Camere', 'È un potere della Corona, ma i partiti lo ricorderanno.', 3, { dissent: -4, opposition: 2, stability: -2 }, { trust: 1 }, 'La legge torna alle Camere con un messaggio della Corona.', 0],
  ['mediare', 'Convoca le parti a palazzo', 'Serve tempo e capitale, può uscirne un testo migliore.', 4, { legitimacy: 3, dissent: -2 }, { stability: 1 }, 'A palazzo si riscrive un articolo: la legge passa con meno rumore.', 0]
]);
matter('viaggio', 'Una regione si sente dimenticata', 'Fabbriche chiuse e strade interrotte: i sindaci invitano la Corona a venire a vedere.', [
  ['andare', 'Vai di persona', 'Il viaggio costa giorni, la presenza conta.', 2, { legitimacy: 4, dissent: -3 }, { trust: 1.5 }, 'La visita dura tre giorni: strette di mano, richieste e una promessa di tornare.', 1],
  ['governo', 'Chiedi al Governo di occuparsene', 'La strada giusta, la più lenta.', 0, { stability: 1, dissent: 1 }, {}, 'La richiesta passa al Governo: i sindaci aspettano una data.', 0],
  ['fondo', 'Dona dal patrimonio della Corona', 'Un aiuto vero, e una domanda: con che soldi?', 5, { legitimacy: 5, dissent: -5, opposition: 1 }, { satisfaction: 1 }, 'La donazione riapre una scuola e una fabbrica: i repubblicani chiedono i conti.', 0]
]);
matter('ministeri', 'I comandi chiedono i ministeri', 'I colonnelli vogliono Interno e Bilancio. I civili della giunta minacciano di andarsene.', [
  ['militari', 'Dai i ministeri ai militari', 'I reparti sono contenti, gli uffici si svuotano.', 1, { loyalty: 6, legitimacy: -5, stability: -2 }, { trust: -1.5 }, 'Due colonnelli giurano da ministri: i funzionari chiedono il congedo.', 0],
  ['civili', 'Tieni i civili', 'Il Paese funziona, i reparti mormorano.', 3, { loyalty: -5, legitimacy: 4, stability: 3 }, { trust: 1 }, 'I ministeri restano ai civili: nelle caserme si contano gli amici.', 1],
  ['dividere', 'Uno a testa', 'Nessuno ha vinto, nessuno ha perso.', 2, { stability: 2, resentment: 2 }, {}, 'Un ministero a testa: la giunta regge ancora un po’.', 0]
]);
matter('coprifuoco', 'Il coprifuoco pesa', 'Dopo mesi di sere vuote i commercianti chiedono di riaprire. La polizia dice che è presto.', [
  ['togliere', 'Togli il coprifuoco', 'Le città tornano a vivere, le piazze anche.', 2, { repression: -8, dissent: -4, opposition: 4, legitimacy: 3 }, { trust: 2, satisfaction: 1 }, 'Le luci si riaccendono: la prima sera è una festa.', 0],
  ['ridurre', 'Riducilo di due ore', 'Un passo che non scontenta nessuno fino in fondo.', 1, { repression: -3, dissent: -2 }, { satisfaction: 0.5 }, 'Due ore in più di vita: i commercianti ringraziano, a metà.', 1],
  ['tenere', 'Tienilo com’è', 'Ordine nelle strade, rabbia nelle case.', 0, { repression: 2, resentment: 4 }, { satisfaction: -1 }, 'Il coprifuoco resta: chi può parte, chi non può aspetta.', 0]
]);
matter('confine', 'Un incidente al confine', 'Una pattuglia ha sparato, dall’altra parte c’è un morto. L’ambasciatore aspetta una risposta entro sera.', [
  ['scuse', 'Presenta le scuse', 'Il confine torna quieto, i reparti si sentono traditi.', 1, { stability: 3, loyalty: -5, legitimacy: 1 }, {}, 'Le scuse partono prima di cena: il confine è quieto, le caserme no.', 0],
  ['inchiesta', 'Proponi un’inchiesta comune', 'Tempo guadagnato e una verità a metà.', 3, { stability: 2, legitimacy: 2, loyalty: -1 }, { trust: 0.5 }, 'Una commissione mista visita il posto di guardia: servirà un mese.', 1],
  ['reparti', 'Manda altri reparti', 'Il Paese si stringe, il conto e il rischio salgono.', 2, { loyalty: 6, legitimacy: 2, stability: -5 }, { satisfaction: -1 }, 'Due reggimenti salgono al confine: bandiere alle finestre e scaffali vuoti.', 0]
]);
matter('grande-opera', 'La grande opera', 'Un architetto presenta il plastico: una diga, tremila operai e un villaggio da spostare.', [
  ['costruire', 'Falla costruire', 'Lavoro e propaganda; il villaggio non dimentica.', 4, { legitimacy: 4, dissent: -2, resentment: 4 }, { satisfaction: 1 }, 'Il cantiere apre con la banda: il villaggio trasloca in silenzio.', 0],
  ['ridurre', 'Dimezza il progetto', 'Meno gloria, meno danni.', 2, { legitimacy: 2, stability: 1 }, { satisfaction: 0.5 }, 'La diga sarà più bassa: il villaggio resta dov’è, l’architetto se ne va.', 1],
  ['rinunciare', 'Lascia perdere', 'I soldi restano in cassa, i disoccupati in piazza.', 0, { stability: 2, dissent: 3 }, {}, 'Il plastico finisce in un corridoio: tremila uomini cercano altro.', 0]
]);
matter('delfino', 'Chi viene dopo', 'Nei corridoi si fa già il nome del successore. Il nome cambia secondo chi lo pronuncia.', [
  ['indicare', 'Indica un successore', 'L’apparato sa a chi guardare. Anche i rivali.', 2, { stability: 5, loyalty: -4 }, {}, 'Il nome è letto davanti ai vertici: qualcuno applaude in ritardo.', 0],
  ['tacere', 'Vieta di parlarne', 'La domanda resta, a voce più bassa.', 0, { loyalty: 1, resentment: 2, stability: -1 }, {}, 'Non se ne parla più in pubblico: si parla solo di quello in privato.', 1],
  ['collegio', 'Affida la scelta a un collegio', 'Regole al posto di un nome: il potere si vede meno solo.', 4, { legitimacy: 4, loyalty: -2, stability: 2 }, { trust: 1 }, 'Un collegio di nove sceglierà il successore: per la prima volta c’è una regola scritta.', 0]
]);
matter('ricercato', 'Un compagno è ricercato', 'Bussa di notte: ha con sé i nomi di tutta la rete e la polizia è a due strade.', [
  ['nascondere', 'Nascondilo da te', 'La rete si salva. Se ti trovano, cadi tu.', 0, { opposition: 4, repression: 2 }, {}, 'Resta tre settimane nel retro della libreria, poi passa il confine.', 0],
  ['confine', 'Fallo passare oltre confine', 'Costa contatti e favori, ma i nomi escono dal Paese.', 2, { opposition: 2, resentment: 1 }, {}, 'Un camion di frutta lo porta oltre confine: la rete tira il fiato.', 1],
  ['sciogliere', 'Sciogli la cellula', 'Nessuno sarà preso, si ricomincia da capo.', 0, { opposition: -5, repression: -1 }, {}, 'La cellula si scioglie nella notte: tutti salvi, tutto da rifare.', 0]
], ['oppositore']);
matter('offerta', 'Il potere ti offre un posto', 'Un invito cortese: un incarico, la fine dei controlli, una foto insieme.', [
  ['rifiutare', 'Rifiuta in pubblico', 'Resti fuori e lo sanno tutti: i sostenitori crescono, i controlli anche.', 0, { opposition: 5, repression: 3, legitimacy: -2 }, { trust: 0.5 }, 'Il rifiuto è scritto in tre righe: lo ricopiano sui muri.', 1],
  ['chiedere', 'Poni una condizione: liberi i detenuti', 'Se accettano hai vinto qualcosa, ma qualcuno dirà che hai trattato.', 3, { repression: -5, resentment: -3, opposition: -2 }, { trust: 1 }, 'Dodici detenuti tornano a casa: nella tua parte qualcuno non ti saluta più.', 0],
  ['tacere', 'Non rispondere', 'Nessuno può usare il tuo silenzio. Nemmeno tu.', 0, { dissent: 1 }, {}, 'L’invito resta senza risposta: i giornali scrivono quello che vogliono.', 0]
], ['oppositore']);
matter('unita', 'L’opposizione è divisa', 'Tre gruppi, tre volantini, tre piazze lo stesso giorno. Ti chiedono da che parte stai.', [
  ['unire', 'Proponi un comitato comune', 'Fatica e compromessi, poi una voce sola.', 3, { opposition: 7 }, { trust: 1 }, 'Il comitato comune nasce dopo dodici ore di riunione: da domani si parla con una voce.', 1],
  ['guidare', 'Vai avanti con i tuoi', 'Più veloci, più soli.', 0, { opposition: 2, dissent: 2, resentment: 1 }, {}, 'I tuoi scendono in piazza da soli: sono in tanti, non abbastanza.', 0],
  ['dialogo', 'Cerca chi, nel potere, vuole cambiare', 'Un canale coperto con i moderati del regime.', 2, { loyalty: -5, opposition: 1 }, {}, 'Un funzionario accetta di vederti in un caffè di provincia: anche lì dentro c’è chi è stanco.', 0]
], ['oppositore']);
const MATTERS = Object.freeze({
  'monarchia-costituzionale': ['governo-corona', 'pane', 'firma', 'viaggio', 'scandalo-corte', 'raccolto', 'grazia', 'confine', 'grande-opera'], 'monarchia-assoluta': ['tributi-corona', 'pane', 'apparato', 'scandalo-corte', 'raccolto', 'grazia', 'universita', 'prestito', 'confine', 'grande-opera'],
  dittatura: ['apparato', 'pane', 'grazia', 'universita', 'prestito', 'parata', 'giornale', 'confine', 'grande-opera', 'delfino'], 'regime-autoritario': ['apparato', 'pane', 'grazia', 'universita', 'prestito', 'parata', 'giornale', 'confine', 'grande-opera', 'delfino'], 'giunta-militare': ['ministeri', 'coprifuoco', 'pane', 'grazia', 'prestito']
});
const ROLE_MATTERS = Object.freeze({ oppositore: ['ricercato', 'offerta', 'unita'] });
// The matter that comes this week: after four quiet weeks it may come, after six it does; a matter comes back only when the others have been seen (the last six are left out).
export const MATTER_PACE = Object.freeze({ min: 4, max: 6, chance: 0.35, memory: 6 });
const mattersOf = regime => ROLE_MATTERS[playerRoleOf(regime)] && MATTERS[regime.form] ? [...ROLE_MATTERS[playerRoleOf(regime)], ...MATTERS[regime.form]] : MATTERS[regime.form] ?? [];
// who answers the open decision: the role it belongs to, otherwise the head of the regime
const decides = regime => { const roles = regime?.pending ? D[regime.pending.kind]?.roles : null; return roles ? roles.includes(playerRoleOf(regime)) : isHead(regime); };
export const DECISIONS = D;

// ---------- the week ----------
// ctx: { date, week, rand, society: { satisfaction, trust, unemployment, inflation } } -> { regime, fx, lines, event }
// ---------- the player's role through the transitions ----------
// A role exists only in some forms of State. When the form changes (a coup, a constitution, the end of the Crown, a transition) or the crown passes, the role follows the
// facts and the history of the career keeps the change: the heir who inherits becomes Sovereign, a deposed head goes to the opposition, an officer of a successful coup
// sits in the junta. Free institutions give nobody a seat by right: who comes out of a regime is a politician like the others and runs for it.
const ROLE_FORMS = Object.freeze({
  sovrano: ['monarchia-costituzionale', 'monarchia-assoluta'], erede: ['monarchia-costituzionale', 'monarchia-assoluta'], corte: ['monarchia-costituzionale', 'monarchia-assoluta'],
  dirigente: ['monarchia-costituzionale', 'repubblica', 'ordine-ripristinato', 'transizione-democratica', 'repubblica-in-crisi'],
  vertice: ['dittatura', 'regime-autoritario', 'giunta-militare'], gerarca: ['dittatura', 'regime-autoritario', 'giunta-militare'], 'dirigente-regime': ['dittatura', 'regime-autoritario'],
  'capo-stato': ['repubblica-in-crisi', 'ordine-ripristinato', 'transizione-democratica', 'repubblica'], parlamentare: ['repubblica-in-crisi', 'ordine-ripristinato', 'transizione-democratica', 'repubblica', 'monarchia-costituzionale'],
  ufficiale: ['repubblica-in-crisi', 'ordine-ripristinato'], privato: ['repubblica-in-crisi', 'ordine-ripristinato', 'transizione-democratica', 'repubblica', 'monarchia-costituzionale'], oppositore: null
});
const REPUBLICS = ['ordine-ripristinato', 'transizione-democratica', 'repubblica'];
const ROLE_WORDS = { sovrano: 'Sovrano', erede: 'erede al trono', corte: 'consigliere della Corona', dirigente: 'dirigente di partito', vertice: 'vertice del potere', gerarca: 'membro dell’apparato', 'dirigente-regime': 'dirigente del partito di regime', 'capo-stato': 'Presidente della Repubblica', parlamentare: 'parlamentare', ufficiale: 'ufficiale dei comandi', oppositore: 'oppositore', privato: 'esponente politico' };
export function settleRole(before, after, date) {
  const role = after?.playerRole;
  if (!role || !REGIME_ROLES[role]) return after;
  let next = after, changed = null;
  // the crown (or the command of the regime) passed to the player
  if (after.plot?.outcome === 'riuscito' && before?.plot?.outcome !== 'riuscito') changed = 'vertice';   // the conspiracy of the player took the power
  else if (after.plot?.outcome === 'fallito' && before?.plot?.outcome !== 'fallito') changed = 'oppositore';
  else if (role === 'erede' && after.head?.player && monarchic(after.form)) changed = 'sovrano';
  else if (['gerarca', 'dirigente-regime'].includes(role) && after.head?.player && !before?.head?.player) changed = 'vertice';
  // the player lost the head (a coup or a purge replaced them)
  else if (REGIME_ROLES[role].head && before?.head?.player && !after.head?.player) changed = 'oppositore';
  // the officers: who backed the coup sits in the junta or answers for it, who defended the institutions is removed by the junta
  else if (role === 'ufficiale' && before?.form !== after.form) changed = after.form === 'giunta-militare' ? (before.flags?.backedCoup ? 'gerarca' : 'oppositore') : before.flags?.backedCoup ? 'privato' : null;
  // a purge the player's own faction paid for
  else if (after.flags?.purged && !before?.flags?.purged) changed = 'oppositore';
  else if (role !== 'oppositore' && ROLE_FORMS[role] && !ROLE_FORMS[role].includes(after.form)) changed = REPUBLICS.includes(after.form) ? 'privato' : 'oppositore';
  // the opposition of a fallen regime is a political force like the others: seats and offices come from the vote
  if (role === 'oppositore' && REPUBLICS.includes(after.form) && before?.form !== after.form) changed = 'privato';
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
  // the day of the vote and its deadlines go on also while a decision waits
  const ballotLines = [];
  next = advanceBallot(next, { week, date, rand, emit: text => ballotLines.push(text) });
  for (const text of ballotLines) { lines.push(text); next = log(next, date, text, 'consultazione'); }
  // a decision that is the player's is answered by the staff after the deadline; the decision of another head is taken by that head, who listens to who pushed
  if (next.pending) {
    const spec = D[next.pending.kind], mine = decides(next), wait = mine ? DECISION_DEADLINE_WEEKS : HEAD_DECIDES_AFTER;
    if (!spec) next = { ...next, pending: null };
    else if (week - (next.pending.week ?? week) >= wait) {
      const options = optionsOf(spec, next), push = next.pending.push ?? null;
      const chosen = mine ? options.find(o => o.default) ?? options[0] : headChoice(next, options, rand);
      const res = decideRegime(next, chosen.id, { date, week, rand, auto: true });
      const won = !mine && push && push === chosen.id;
      next = push && !mine ? { ...res.regime, flags: { ...(res.regime.flags ?? {}), pushesWon: (res.regime.flags?.pushesWon ?? 0) + (won ? 1 : 0) } } : res.regime;
      fx = addFx(fx, res.fx);
      lines.push(mine ? `Lo staff decide per te: ${res.line}` : `${next.head?.name ?? 'Il vertice'} decide: ${res.line}${push ? (won ? ' La tua linea è prevalsa.' : ' La tua linea non è passata.') : ''}`);
      if (next.ended) { const done = settleGoals(regime, next, date, { weekly: true }); return { regime: done.regime, fx, lines: [...lines, ...done.lines], event: null }; }
    } else return { regime: next, fx, lines, event: null };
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
  d.opposition = (clamp(14 + (m().dissent - 30) * 0.9 + m().resentment * 0.3 - m().repression * 0.14, 4, 80) - m().opposition) * 0.028 + noise() * 0.5;
  d.loyalty = (m().legitimacy - 50) * 0.02 + (62 - m().loyalty) * 0.012 + (m().repression > 60 ? 0.25 : 0) - (sat < 35 ? 0.35 : 0) + noise() * 0.4;
  d.stability = (0.4 * m().legitimacy + 0.3 * m().loyalty + 0.3 * (100 - m().dissent) - m().stability) * 0.12;
  // the rule of this form of State and the regions: each one moves the indicators a little and says one line when something changes
  const own = formWeek(next, { week, society }), lands = landsWeek(ensureLands(own.regime, { seed: `${next.startedOn ?? ''}|${next.head?.name ?? ''}` }), { week });
  next = lands.regime;
  for (const extra of [own.delta, lands.delta]) for (const [key, value] of Object.entries(extra)) d[key] = (d[key] ?? 0) + value;
  for (const text of [own.line, ...lands.lines].filter(Boolean)) { lines.push(text); next = log(next, date, text, 'territorio'); }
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
      const old = next.head;
      next = inherit(next, { rand });
      const successor = next.head;
      next = sceneOf(next, died ? 'successione' : 'incoronazione', date, died ? `Successione: sale al trono ${successor.name}` : `${old.name} abdica: ${successor.name} è Sovrano`, { from: old.name, to: successor.name });
      emit(died ? `Muore ${old.name}: sale al trono ${successor.name}.` : `${old.name} abdica in favore di ${successor.name}.`, next.lastScene);
      if (successor.approval < 38) next = { ...next, pending: { kind: 'successione', week } };
    } else if (!next.pending && next.republicanism > 62 && (m().dissent > 50 || m().opposition > 62) && rand() < 0.05) { next = { ...next, pending: { kind: 'referendum', week } }; emit('Il movimento repubblicano chiede un referendum istituzionale.'); }
    else if (form === 'monarchia-assoluta' && !next.pending && m().opposition > 66 && m().dissent > 50 && week - (next.talksWeek ?? -99) >= 16 && rand() < 0.06) { next = { ...next, talksWeek: week, pending: { kind: 'trattativa', week } }; emit('Scioperi e piazze: l’opposizione chiede una Costituzione e un tavolo con la Corona.'); }
    else if (form === 'monarchia-assoluta' && m().dissent > 62 && rand() < 0.08) { next = { ...next, pending: { kind: 'costituzione', week } }; emit('La corte discute se concedere una Costituzione.'); }
    else if (week % 52 === 0 && rand() < 0.9) { next = withMeters({ ...next, head: { ...next.head, approval: clamp(next.head.approval + 2) } }, { legitimacy: 1.2 }); next = sceneOf(next, 'discorso', date, 'Il discorso del Sovrano alla Nazione'); emit('Il Sovrano pronuncia il discorso di fine anno alla Nazione.', next.lastScene); }
  }
  // ---- a plot against the Crown: in the absolute monarchy it is born from a disloyal army (as in the authoritarian forms); in both monarchies a plot already in motion (a starting
  // situation, a Test Lab preset) is resolved after five weeks: the generals take power (junta, the Sovereign deposed, the heir out of the line) or fail (the Crown comes out stronger,
  // and in the absolute monarchy harder). Before this a plot in a monarchy stayed «in corso» for ever.
  if (monarchic(form) && !event && next.coup) {
    if (form === 'monarchia-assoluta' && next.coup.stage !== 'plotting' && rand() < plotRisk(m())) { next = { ...next, coup: { stage: 'plotting', week, support: 30 + rand() * 12, leader: `Generale ${pick(LEADERS, rand)}` } }; emit('Nell’esercito si parla di una congiura contro la Corona.'); }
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
    else if (next.coup.stage !== 'plotting' && rand() < plotRisk(m())) { next = { ...next, coup: { stage: 'plotting', week, support: 30 + rand() * 12, leader: `Generale ${pick(LEADERS, rand)}` } }; emit('Si diffondono voci di una congiura di palazzo.'); }
    else if (next.coup.stage === 'plotting' && week - (next.coup.week ?? week) >= 5 && form !== 'giunta-militare') {
      const success = rand() * 100 < next.coup.support * 0.6 + (100 - m().loyalty) * 0.3;
      if (success) { const oldHead = next.head; next = setForm({ ...next, head: { name: next.coup.leader.replace('Gen. ', ''), title: 'Capo della giunta', age: 55, health: 80, approval: 44 }, coup: { stage: 'resolved', week, support: 0, leader: null }, phase: 'transizione', juntaSince: week }, 'giunta-militare', date, 'Colpo di Stato di palazzo'); next = withMeters(next, { legitimacy: -10, stability: -8, loyalty: 8, repression: 8 }); next = sceneOf(next, 'colpo-di-stato', date, `Colpo di Stato: ${oldHead.name} è deposto`); emit(`Colpo di Stato di palazzo: ${oldHead.name} è deposto.`, next.lastScene); fx = addFx(fx, { trust: -3, stability: -4, governmentCrisis: true }); }
      else { next = withMeters({ ...next, coup: { stage: 'resolved', week, support: 0, leader: null } }, { loyalty: -6, repression: 10, resentment: 5 }); next = sceneOf(next, 'ripristino', date, 'La congiura di palazzo è fallita'); emit('Una congiura di palazzo fallisce: il regime si irrigidisce.', next.lastScene); }
    }
    else if (!next.pending && m().opposition > 68 && m().dissent > 52 && week - (next.talksWeek ?? -99) >= 16 && rand() < 0.06) { next = { ...next, talksWeek: week, pending: { kind: 'trattativa', week } }; next = sceneOf(next, 'proteste', date, 'L’opposizione chiede la fine del regime'); emit('Scioperi e piazze: l’opposizione chiede un tavolo per la fine del regime.', next.lastScene); }
    else if (!next.head?.player && next.head && next.head.age > 66 && rand() < 0.0025 * (next.head.age - 64)) {
      // the head of a regime does not last for ever: the apparatus chooses, and a faction ready for the day takes it
      const old = next.head, mine = ['gerarca', 'dirigente-regime'].includes(playerRoleOf(next)) && rand() * 100 < (next.flags?.faction ?? 0) * 16;
      const player = next.flags?.playerName ?? null;
      next = { ...next, head: { name: mine && player ? player : pick(LEADERS.filter(name => name !== old.name), rand), title: TITLES[form] ?? old.title, age: mine ? old.age - 14 : 50 + Math.floor(rand() * 10), health: 82, approval: 46, ...(mine && player ? { player: true } : {}) } };
      next = withMeters(next, { stability: -8, loyalty: -5, legitimacy: -3 }); next = sceneOf(next, 'successione', date, `${old.name} muore: il regime sceglie il successore`); emit(`Muore ${old.name}: l’apparato sceglie ${next.head.name} come nuovo vertice.`, next.lastScene);
    }
    else if (m().dissent > 68 && rand() < 0.09) { next = { ...next, pending: { kind: 'protesta', week } }; next = sceneOf(next, 'proteste', date, 'Proteste di massa contro il regime'); emit('Proteste di massa in tutte le città.', next.lastScene); fx = addFx(fx, { trust: -1 }); }
    else if (m().dissent > 55 && week % 8 === 0 && rand() < 0.6) { next = { ...next, pending: { kind: 'stretta', week } }; emit('Il regime deve scegliere la propria linea.'); }
    else if (form !== 'giunta-militare' && m().legitimacy > 70 && m().dissent < 28 && week % 26 === 0 && rand() < 0.5) { next = { ...next, pending: { kind: 'riordino', week } }; emit('Il Paese è calmo: si può discutere di apertura.'); }
  }
  // ---- the crisis scenario: the coup matures; it is a dynamic, not a form of State
  if (form === 'repubblica-in-crisi' && !event) {
    const c = next.coup;
    if (c.stage === 'plotting' && !c.player) {
      const support = clamp(c.support + 0.9 + plotGuard(next) + (60 - m().stability) * 0.07 + (55 - m().loyalty) * 0.06 + noise() * 1.6);
      next = { ...next, coup: { ...c, support } };
      if (support < 9) { next = restored(next, date, week, 'La congiura si dissolve: ordine costituzionale ripristinato'); next = withMeters(next, { legitimacy: 6, stability: 10 }); next = sceneOf(next, 'ripristino', date, 'La congiura si dissolve'); emit('I congiurati restano senza appoggi: l’ordine costituzionale è ripristinato.', next.lastScene); } else
      if (!next.pending && week - (c.week ?? week) >= 3 && week % 3 === 0) { const alarm = (next.flags?.alarms ?? 0); next = { ...next, flags: { ...(next.flags ?? {}), alarms: alarm + 1 }, pending: { kind: 'golpe', week } }; emit(['Gli ufficiali congiurati si muovono: serve una risposta.', 'Due reggimenti non rispondono agli ordini: la congiura non si è fermata.', 'Nei comandi si parla di una data: resta poco tempo per una risposta.'][alarm % 3]); }
      else if (week - (c.week ?? week) >= 12) {
        // the attempt: nobody stopped it
        const success = rand() * 100 < support * 0.7 + (100 - m().loyalty) * 0.3 - m().stability * 0.15;
        if (success) { const old = next.head; next = setForm({ ...next, head: { name: c.leader.replace('Gen. ', ''), title: 'Capo della giunta', age: 57, health: 80, approval: 42 }, coup: { stage: 'resolved', week, support: 0, leader: null }, phase: 'transizione', juntaSince: week }, 'giunta-militare', date, 'Colpo di Stato riuscito'); next = withMeters(next, { legitimacy: -12, stability: -10, loyalty: 10, repression: 14, dissent: 6 }); next = sceneOf(next, 'colpo-di-stato', date, `Colpo di Stato: ${old.name} è deposto`); emit(`Colpo di Stato riuscito: ${old.name} lascia il potere.`, next.lastScene); fx = addFx(fx, { trust: -5, stability: -6, governmentCrisis: true }); }
        else { next = restored(next, date, week, 'Il colpo di Stato fallisce: ordine costituzionale ripristinato'); next = withMeters(next, { legitimacy: 8, stability: 12, loyalty: 6, repression: 6 }); next = sceneOf(next, 'ripristino', date, 'L’ordine costituzionale è ripristinato'); emit('Il colpo di Stato fallisce: l’ordine costituzionale è ripristinato.', next.lastScene); fx = addFx(fx, { trust: 4, stability: 6 }); }
      }
    }
  }
  // the ordinary matters of the form, never two of the same kind in a row
  const quiet = week - Math.max(next.matterWeek ?? -99, next.startWeek ?? 0);
  if (!event && !next.pending && !next.ended && next.form === form && mattersOf(next).length && quiet >= MATTER_PACE.min && (quiet >= MATTER_PACE.max || rand() < MATTER_PACE.chance)) {
    const recent = next.recentMatters ?? (next.lastMatter ? [next.lastMatter] : []), all = mattersOf(next), fresh = all.filter(id => !recent.includes(id)), kind = pick(fresh.length ? fresh : all.filter(id => id !== recent.at(-1)), rand);
    next = { ...next, matterWeek: week, lastMatter: kind, recentMatters: [...recent, kind].slice(-MATTER_PACE.memory), pending: { kind, week } }; emit(D[kind].roles ? `${D[kind].title}: tocca a te decidere.` : `${D[kind].title}: il vertice deve decidere.`);
  }
  // the constitutional order is back: half a year of solid institutions closes the crisis for good, a new collapse opens it again
  if (form === 'ordine-ripristinato' && !event) {
    const since = week - (next.restoredWeek ?? week);
    if (since >= 26 && m().stability >= 52 && m().legitimacy >= 48) { next = setForm({ ...next, ended: true }, 'repubblica', date, 'La crisi è chiusa: la Repubblica torna alla vita ordinaria'); emit('La crisi è chiusa: la Repubblica torna alla vita ordinaria.'); }
    else if (since >= 12 && m().stability < 28 && m().loyalty < 40 && rand() < 0.06) { next = setForm({ ...next, coup: { stage: 'plotting', week, support: 30 + rand() * 10, leader: `Generale ${pick(LEADERS, rand)}` }, phase: 'tensione' }, 'repubblica-in-crisi', date, 'Le istituzioni cedono di nuovo'); emit('Le istituzioni cedono di nuovo: nei comandi si torna a parlare di una svolta.'); }
  }
  { const special = specialWeek(next, { week, date, rand }, KIT); next = special.regime; fx = addFx(fx, special.fx); for (const line of special.lines) { lines.push(line); next = log(next, date, line); } }
  if (m().stability < 25 && rand() < 0.04) fx = addFx(fx, { governmentCrisis: true, stability: -2 });
  next = ensureBallot(settleRole(regime, next, date), week);
  const done = settleGoals(regime, next, date, { weekly: true });
  return { regime: done.regime, fx, lines: [...lines, ...done.lines], event };
}

// The answer to the pending decision. `auto` is true when the staff answered.
const optionsOf = (spec, regime) => spec.options.filter(item => !item.when || item.when(regime));
export const HEAD_ONLY = 'La decisione spetta al vertice del regime: tu puoi solo spingere per una linea.';
export function decideRegime(regime, optionId, { date, week, rand, auto = false } = {}) {
  const spec = regime?.pending ? D[regime.pending.kind] : null;
  const option = spec ? optionsOf(spec, regime).find(item => item.id === optionId) : null;
  if (!spec || !option) throw new Error('Nessuna decisione da prendere.');
  if (!auto && !decides(regime)) throw new Error(HEAD_ONLY);
  const result = option.apply({ ...regime, pending: null }, { date, week, rand });
  const settled = ensureBallot(settleRole(regime, log({ ...result.regime, pending: null }, date, result.line, auto ? 'staff' : 'decisione'), date), week);
  const done = auto ? { regime: settled, lines: [] } : settleGoals(regime, settled, date);
  return { regime: done.regime, fx: { ...emptyFx(), ...result.fx }, line: result.line, cost: auto ? 0 : option.cost, goals: done.lines };
}
// Who is not the head pushes for one of the choices, once for each decision: it weighs in the head's answer, it never replaces it.
export function pushRegime(regime, optionId, { date } = {}) {
  const spec = regime?.pending ? D[regime.pending.kind] : null;
  const option = spec ? optionsOf(spec, regime).find(item => item.id === optionId) : null;
  if (!spec || !option || regime.ended) throw new Error('Nessuna decisione da prendere.');
  if (decides(regime)) throw new Error('La decisione è tua: scegli una delle opzioni.');
  if (regime.pending.push) throw new Error('Hai già fatto sapere la tua linea su questa decisione.');
  const line = `Spingi per una linea: «${option.label}». La decisione resta a ${regime.head?.name ?? 'chi comanda'}.`;
  return { regime: log({ ...regime, pending: { ...regime.pending, push: optionId } }, date, line, 'azione'), line, cost: PUSH_COST };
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
  act('epurazione', 'apparati', AUTH, 'Epura i funzionari dubbi', 'Più fedeltà e meno congiure, ma più risentimento e meno legittimità.', 4, (r) => ({ regime: withMeters({ ...r, coup: r.coup?.stage === 'plotting' ? { ...r.coup, support: clamp(r.coup.support - 2 - r.coup.support * 0.12) } : r.coup }, { loyalty: 6, resentment: 4, legitimacy: -2, repression: 4 }), fx: { trust: -1 }, line: 'Le epurazioni rafforzano il comando e alimentano il risentimento.' })),
  act('tavolo-opposizione', 'opposizione', AUTH, 'Apri un tavolo con l’opposizione', 'Concessioni limitate in cambio di una tregua: meno dissenso e repressione, più spazio agli oppositori.', 4, (r) => ({ regime: withMeters(r, { opposition: 2, dissent: -4, repression: -3, legitimacy: 2 }), fx: { trust: 1.5 }, line: 'Il tavolo con l’opposizione ottiene una tregua.' })),
  act('controllo-informazione', 'istituzioni', ['dittatura', 'regime-autoritario'], 'Stringi il controllo dell’informazione', 'La stampa è guidata: più legittimità apparente, più risentimento sommerso.', 3, (r) => ({ regime: withMeters(r, { legitimacy: 3, resentment: 3, dissent: -2, repression: 3 }), fx: { trust: -0.5 }, line: 'Il controllo sull’informazione calma le piazze, non i rancori.' })),
  act('rapporti-internazionali', 'istituzioni', AUTH, 'Cerca riconoscimento internazionale', 'Missioni e accordi con altri Paesi: più legittimità e stabilità, qualche concessione in cambio.', 3, (r) => ({ regime: withMeters(r, { legitimacy: 3, stability: 2, loyalty: -1 }), fx: { stability: 1 }, line: 'Gli accordi internazionali danno al regime un po’ di respiro.' })),
  // the crisis: the coup is something the player can play
  act('tavolo-istituzionale', 'attori', CRISIS, 'Convoca il tavolo delle istituzioni', 'Governo, Parlamento, Quirinale e vertici militari: si ricompone la fiducia tra gli attori.', 3, (r) => ({ regime: withMeters(r, { stability: 4, legitimacy: 2, loyalty: 1 }), fx: { stability: 1.5 }, line: 'Il tavolo tra le istituzioni ricompone la fiducia tra gli attori della crisi.' })),
  act('sorveglianza-ufficiali', 'tentativi', CRISIS, 'Fai sorvegliare gli ufficiali sospetti', 'Intelligence e controlli: riduce l’appoggio ai congiurati, ma aumenta la tensione con l’esercito.', 4, (r) => ({ regime: withMeters({ ...r, coup: r.coup?.stage === 'plotting' ? { ...r.coup, support: clamp(r.coup.support - 2 - r.coup.support * 0.12) } : r.coup }, { loyalty: -1, repression: 3 }), fx: {}, line: r.coup?.stage === 'plotting' ? 'La sorveglianza sugli ufficiali sospetti riduce gli appoggi ai congiurati.' : 'La sorveglianza non trova congiurati attivi.' }), { needs: r => r.coup?.stage === 'plotting' && !r.coup.player, needsLabel: 'Serve una congiura in corso.' }),
  act('dialogo-militari', 'tentativi', CRISIS, 'Tratta con i vertici militari', 'Concessioni e garanzie ai comandi: la congiura perde terreno, i comandi pesano di più.', 4, (r) => ({ regime: withMeters({ ...r, coup: r.coup?.stage === 'plotting' ? { ...r.coup, support: clamp(r.coup.support - 2 - r.coup.support * 0.08) } : r.coup }, { loyalty: 4, legitimacy: -2 }), flag: { backedCoup: false }, fx: { stability: 1 }, line: 'La trattativa con i vertici militari rallenta la congiura.' }), { needs: r => r.coup?.stage === 'plotting' && !r.coup.player, needsLabel: 'Serve una congiura in corso.' }),
  act('sostieni-congiura', 'tentativi', CRISIS, 'Sostieni la congiura', 'Scegli la svolta: gli appoggi dei congiurati crescono e la stabilità precipita. Il colpo può riuscire o fallire.', 4, (r) => ({ regime: withMeters({ ...r, coup: r.coup?.stage === 'plotting' ? { ...r.coup, support: clamp(r.coup.support + 12) } : r.coup }, { stability: -4, legitimacy: -3, loyalty: -2 }), flag: { backedCoup: true }, fx: { stability: -2 }, line: 'Dai il tuo appoggio ai congiurati: la svolta è più vicina.' }), { needs: r => r.coup?.stage === 'plotting' && !r.coup.player, needsLabel: 'Serve una congiura in corso.' }),
  act('appello-nazione', 'esiti', CRISIS, 'Lancia un appello alla Nazione', 'Un discorso di unità: più legittimità, meno dissenso.', 3, (r) => ({ regime: withMeters(r, { legitimacy: 4, dissent: -3, resentment: -1 }), fx: { trust: 1.5 }, line: 'L’appello alla Nazione ricompatta una parte dell’opinione pubblica.' })),
  // the actions of the roles that are not the head: the court proposes, the heir builds a following, the apparatus reports, the opposition organises and denounces
  act('proponi-nomina', 'nomine', ['monarchia-assoluta', 'monarchia-costituzionale'], 'Proponi una nomina al Sovrano', 'Suggerisci un nome fedele per un incarico: se il Sovrano accetta, la tua fazione cresce a corte.', 1, (r, c) => { const ok = (c.rand ?? Math.random)() < 0.6; return { regime: withMeters({ ...r, courtFactions: clamp((r.courtFactions ?? 30) + (ok ? 2 : -1)) }, ok ? { loyalty: 2 } : { resentment: 1 }), fx: {}, line: ok ? 'Il Sovrano accoglie la tua proposta: un tuo uomo entra nell’amministrazione.' : 'Il Sovrano respinge la proposta: a corte se ne parla.' }; }),
  act('seguito-erede', 'dinastia', MONARCHY, 'Costruisci il tuo seguito', 'Visite, patronati e amicizie a corte: l’erede diventa una figura con un proprio consenso.', 0, (r) => ({ regime: withMeters({ ...r, heir: r.heir ? { ...r.heir, approval: clamp(r.heir.approval + 5) } : r.heir }, { legitimacy: 1 }), fx: { trust: 0.3 }, line: 'L’erede raccoglie un seguito proprio: il Paese comincia a conoscerlo.' }), { ap: 1, funds: 150 }),
  act('rapporto-vertice', 'apparati', AUTH, 'Fai rapporto al vertice', 'Riferisci su uomini e umori del tuo settore: guadagni fiducia, ma qualcuno finisce nel mirino.', 0, (r) => ({ regime: withMeters(r, { loyalty: 2, resentment: 1 }), fx: {}, line: 'Il tuo rapporto arriva al vertice: la tua posizione si rafforza.' }), { ap: 1 }),
  act('rete-opposizione', 'opposizione', [...MONARCHY, ...AUTH, ...CRISIS], 'Organizza la rete dell’opposizione', 'Riunioni, contatti, una struttura che regge alla repressione: l’opposizione cresce, il rischio anche.', 0, (r, c) => { const caught = (c.rand ?? Math.random)() < r.meters.repression / 260; return { regime: withMeters(r, caught ? { opposition: -2, repression: 3, resentment: 3 } : { opposition: 5, dissent: 2 }), fx: caught ? { trust: -0.5 } : {}, line: caught ? 'Una riunione viene scoperta: arresti e perquisizioni, ma il risentimento cresce.' : 'La rete dell’opposizione si allarga: nuove sedi, nuovi contatti.' }; }, { ap: 2 }),
  act('denuncia-pubblica', 'opposizione', [...MONARCHY, ...AUTH, ...CRISIS], 'Denuncia pubblicamente il potere', 'Un appello, un articolo, una piazza: la legittimità del potere cala, la tua esposizione cresce.', 0, (r) => ({ regime: withMeters({ ...r, republicanism: monarchic(r.form) ? clamp((r.republicanism ?? 20) + 3) : r.republicanism }, { legitimacy: -3, dissent: 3, opposition: 2 }), fx: { trust: -0.6 }, line: 'La tua denuncia circola nel Paese: il potere perde credito.' }), { ap: 1 }),
  // the underground: what an opposition can do where there are no seats, no lists and no free press. Three different ways, three different risks.
  act('stampa-clandestina', 'opposizione', ['monarchia-assoluta', ...AUTH], 'Fai uscire un giornale clandestino', 'Quattro pagine stampate di notte: il Paese sa, la censura pesa di meno. Se trovano la tipografia si ricomincia.', 0, (r, c) => { const caught = (c.rand ?? Math.random)() < 0.06 + r.meters.repression / 330; return { regime: withMeters(r, caught ? { opposition: -4, repression: 2, resentment: 4 } : { legitimacy: -4, dissent: 4, resentment: 1 }), fx: caught ? { trust: -0.3 } : { trust: 0.3 }, line: caught ? 'Trovano la tipografia: macchine sequestrate, due arresti, la rete perde una voce.' : 'Il giornale clandestino passa di mano in mano: la versione ufficiale convince un po’ meno.' }; }, { ap: 2 }),
  act('soccorso-detenuti', 'opposizione', ['monarchia-assoluta', ...AUTH], 'Aiuta le famiglie dei detenuti', 'Pacchi, avvocati e un elenco dei nomi: niente clamore, ma chi è stato aiutato non dimentica.', 0, (r) => ({ regime: withMeters(r, { opposition: 3, resentment: -2, legitimacy: -1 }), fx: { trust: 0.6, satisfaction: 0.3 }, line: 'I pacchi arrivano a trenta famiglie: l’elenco dei detenuti adesso esiste.' }), { ap: 1, cooldown: 4 }),
  act('osservatori-estero', 'opposizione', ['monarchia-assoluta', ...AUTH], 'Porta il caso all’estero', 'Dossier a governi e giornali stranieri: la pressione frena la repressione, il potere ti accusa di tradimento.', 3, (r) => ({ regime: withMeters(r, { repression: -5, legitimacy: -2, loyalty: 2 }), fx: { stability: -0.5 }, line: 'Il dossier esce su tre giornali stranieri: le retate rallentano, la propaganda ti chiama traditore.' }), { cooldown: 6 }),
  // the consultations of a «regime autoritario»: lists, eligibility, campaign and boycott (core/regime-course.js)
  act('prepara-liste', 'consultazioni', ['regime-autoritario'], 'Prepara le liste del partito di regime', 'Nomi credibili e sezioni attive: ogni settimana di lavoro porta voti veri al regime.', 0, (r) => ({ regime: withMeters({ ...r, ballot: { ...r.ballot, push: Math.min(4, r.ballot.push + 1) } }, { loyalty: 1 }), fx: {}, line: 'Le liste del partito di regime prendono forma, sezione per sezione.' }), { ap: 1, funds: 200, cooldown: 2, needs: r => ['liste', 'verdetto'].includes(ballotStage(r.ballot, r.week)) && r.ballot.push < 4, needsLabel: 'Le liste si preparano nelle dodici settimane prima del voto.' }),
  act('deposita-lista', 'consultazioni', ['regime-autoritario'], 'Deposita una lista dell’opposizione', 'Firme, garanti e osservatori: il consiglio di vigilanza decide se ammetterla.', 0, (r) => ({ regime: withMeters({ ...r, ballot: { ...r.ballot, filed: true } }, { opposition: 2 }), fx: { trust: 0.5 }, line: 'La lista dell’opposizione è depositata: ora tocca al consiglio di vigilanza.' }), { ap: 2, funds: 250, needs: r => ballotStage(r.ballot, r.week) === 'liste' && !r.ballot.filed && r.ballot.admitted == null, needsLabel: 'Serve il deposito delle liste aperto (da dodici a sei settimane prima del voto).' }),
  act('campagna-opposizione', 'consultazioni', ['regime-autoritario'], 'Fai campagna per la lista dell’opposizione', 'Comizi autorizzati a fatica e porta a porta: voti veri contro il regime.', 0, (r) => ({ regime: withMeters({ ...r, ballot: { ...r.ballot, against: Math.min(4, r.ballot.against + 1) } }, { opposition: 2, dissent: 1 }), fx: {}, line: 'La campagna dell’opposizione arriva in nuove città.' }), { ap: 2, cooldown: 1, needs: r => r.ballot?.admitted === true && r.ballot.against < 4, needsLabel: 'Serve una lista dell’opposizione ammessa al voto.' }),
  act('boicottaggio', 'consultazioni', ['regime-autoritario'], 'Invita a disertare le urne', 'Senza una lista ammessa resta l’astensione: un voto vuoto toglie legittimità.', 0, (r) => ({ regime: withMeters({ ...r, ballot: { ...r.ballot, boycott: Math.min(4, r.ballot.boycott + 1) } }, { opposition: 1, repression: 1 }), fx: {}, line: 'L’appello a disertare le urne passa di mano in mano.' }), { ap: 1, cooldown: 1, needs: r => r.ballot?.admitted === false && r.ballot.boycott < 4, needsLabel: 'Ha senso quando la lista dell’opposizione è esclusa.' }),
  // the ambition of the apparatus and of the heir
  act('cordata', 'apparati', AUTH, 'Costruisci la tua cordata', 'Uomini fidati nei posti giusti: serve per il giorno in cui il vertice cade, ma se ti scoprono paghi.', 0, (r, c) => { const caught = (c.rand ?? Math.random)() < 0.04 + r.meters.loyalty / 900 + (r.flags?.faction ?? 0) * 0.015; return { regime: withMeters(r, caught ? { loyalty: 2, repression: 2 } : { loyalty: -2 }), flag: { faction: caught ? Math.max(0, (r.flags?.faction ?? 0) - 2) : Math.min(6, (r.flags?.faction ?? 0) + 1) }, fx: {}, line: caught ? 'Il vertice si accorge delle tue manovre: due dei tuoi vengono trasferiti.' : 'Un altro posto chiave è in mano a un tuo uomo fidato.' }; }, { ap: 2, funds: 200, cooldown: 2, needs: r => (r.flags?.faction ?? 0) < 6, needsLabel: 'La tua cordata è già al completo.' }),
  act('mossa-palazzo', 'apparati', AUTH, 'Tenta la scalata al vertice', 'La cordata si muove: se riesce il comando è tuo, se fallisce perdi la carica.', 6, (r, c) => { const ok = (c.rand ?? Math.random)() * 100 < 18 + (r.flags?.faction ?? 0) * 11 - (r.meters.loyalty - 50) * 0.6 + (50 - (r.head?.approval ?? 50)) * 0.3; if (ok) { const old = r.head; let next = { ...r, head: { name: r.flags?.playerName ?? 'Il nuovo vertice', title: r.head?.title ?? 'Capo del regime', age: r.flags?.playerAge ?? 50, health: 82, approval: 45, player: true } }; next = withMeters(next, { stability: -10, loyalty: -4, legitimacy: -4 }); next = sceneOf(next, 'successione', c.date, `${old?.name ?? 'Il vertice'} è costretto a lasciare`); return { regime: log(next, c.date, `${old?.name ?? 'Il vertice'} è costretto a lasciare: il comando passa a te.`, 'svolta'), flag: { faction: 0 }, fx: { stability: -3 }, line: 'La scalata riesce: sei il nuovo vertice del regime.' }; } return { regime: withMeters(r, { loyalty: 5, repression: 8, stability: -3 }), flag: { faction: 0, purged: true }, fx: { trust: -1 }, line: 'La scalata fallisce: la tua cordata è smantellata e perdi la carica.' }; }, { ap: 2, needs: r => (r.flags?.faction ?? 0) >= 4, needsLabel: 'Serve una cordata di almeno quattro posti chiave.' }),
  act('chiedi-abdicazione', 'dinastia', MONARCHY, 'Proponi al Sovrano l’abdicazione', 'Con un erede amato e un Sovrano anziano la Corona può passare di mano secondo le regole.', 4, (r, c) => { const ok = (c.rand ?? Math.random)() * 100 < (r.heir.approval - 50) * 1.2 + (r.head.age - 60) * 2 + (50 - r.head.approval) * 0.4; if (!ok) return { regime: withMeters({ ...r, courtFactions: clamp((r.courtFactions ?? 40) + 4), heir: { ...r.heir, approval: clamp(r.heir.approval - 5) } }, { stability: -2 }), fx: {}, line: 'Il Sovrano non lascia: la proposta divide la corte.' }; let next = inherit(r, c); next = sceneOf(next, 'successione', c.date, `${r.head.name} abdica in favore dell’erede`); return { regime: log(next, c.date, `${r.head.name} abdica: la Corona passa a ${next.head.name}.`, 'svolta'), fx: { trust: 2, stability: 1 }, line: 'Il Sovrano abdica secondo le regole della dinastia: la Corona è tua.' }; }, { cooldown: 12, needs: r => (r.heir?.approval ?? 0) >= 65 && (r.head?.age ?? 0) >= 62, needsLabel: 'Servono un gradimento dell’erede di almeno 65 e un Sovrano di almeno 62 anni.' }),
  // the officers: between the plot and the institutions
  act('ispezione-reparti', 'attori', ['repubblica-in-crisi', 'ordine-ripristinato'], 'Visita i reparti', 'Parli con chi comanda davvero: la catena di comando resta unita e tu sai che aria tira.', 0, (r) => ({ regime: withMeters(r, { loyalty: 3, stability: 1 }), fx: {}, line: 'La visita ai reparti rinsalda la catena di comando.' }), { ap: 1, cooldown: 2 }),
  act('informa-istituzioni', 'tentativi', CRISIS, 'Informa le istituzioni della congiura', 'Nomi e luoghi a chi può fermarla: i congiurati perdono appoggi, ma nei comandi qualcuno non te lo perdona.', 0, (r) => ({ regime: withMeters({ ...r, coup: { ...r.coup, support: clamp(r.coup.support - 2 - r.coup.support * 0.12) } }, { resentment: 2, loyalty: -1 }), flag: { backedCoup: false }, fx: { stability: 1 }, line: 'Il tuo rapporto riservato toglie appoggi ai congiurati.' }), { ap: 2, cooldown: 2, needs: r => r.coup?.stage === 'plotting' && !r.coup.player, needsLabel: 'Serve una congiura in corso.' }),
  // the republic after the crisis
  act('patto-istituzionale', 'esiti', ['ordine-ripristinato'], 'Lavora a un patto tra le istituzioni', 'Regole comuni tra Governo, Parlamento e Quirinale: la fiducia torna un pezzo alla volta.', 0, (r) => ({ regime: withMeters(r, { legitimacy: 2, dissent: -2 }), fx: { trust: 0.8 }, line: 'Il patto tra le istituzioni raccoglie nuove firme.' }), { ap: 1, cooldown: 2 }),
  ...formActions({ act, withMeters }),
  ...plotActions({ act, withMeters, kit: KIT }),
  ...kingdomActions({ act, withMeters, moveOwn }),
  act('riforma-comandi', 'esiti', ['ordine-ripristinato'], 'Sostieni la riforma dei comandi', 'Controllo civile, nomine trasparenti, responsabilità: la crisi non deve ripetersi.', 3, (r) => ({ regime: withMeters(r, { loyalty: 3, stability: 3, legitimacy: 2 }), fx: { stability: 1 }, line: 'La riforma dei comandi rafforza il controllo delle istituzioni civili.' }))
]);
// WHO can do each action (the capabilities of the player's role, game-modes REGIME_ROLES) and the cost review: days for what takes time, capital only for the exercise of power.
// An action of the head (decrees, purges, the Council of the Crown) is not in the list of a court councillor; asking the Sovereign for an audience is not in the list of the Sovereign.
const ACCESS = Object.freeze({
  ...FORM_ACCESS,
  ...SPECIAL_ACCESS,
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
  'rapporto-vertice': { roles: ['gerarca', 'dirigente-regime'] },
  'rete-opposizione': { caps: ['regime-opposition'] },
  'stampa-clandestina': { roles: ['oppositore'] },
  'soccorso-detenuti': { roles: ['oppositore'] },
  'osservatori-estero': { roles: ['oppositore'] },
  'denuncia-pubblica': { caps: ['regime-opposition', 'regime-party'] },
  'prepara-liste': { caps: ['regime-head', 'regime-party'] },
  'deposita-lista': { caps: ['regime-opposition'] },
  'campagna-opposizione': { caps: ['regime-opposition'] },
  boicottaggio: { caps: ['regime-opposition'] },
  cordata: { roles: ['gerarca', 'dirigente-regime'] },
  'mossa-palazzo': { roles: ['gerarca', 'dirigente-regime'] },
  'chiedi-abdicazione': { roles: ['erede'] },
  'ispezione-reparti': { roles: ['ufficiale'] },
  'informa-istituzioni': { roles: ['ufficiale'] },
  'patto-istituzionale': { caps: ['regime-head', 'regime-institutions', 'regime-party'] },
  'riforma-comandi': { caps: ['regime-head', 'regime-institutions', 'regime-party', 'regime-officer'] }
});
const accessOf = item => { const rule = ACCESS[item.id] ?? {}; return { ...item, caps: rule.caps ?? [], cost: rule.cost ?? item.cost, ap: rule.ap ?? item.ap ?? 0, funds: item.funds ?? 0 }; };
export const actionAllowed = (regime, item) => { const rule = ACCESS[item.id]; if (rule?.roles) return rule.roles.includes(playerRoleOf(regime)); const caps = roleCapsOf(regime); return (ACCESS[item.id]?.caps ?? []).some(cap => caps.has(cap)); };
export const REGIME_ACTION_COOLDOWN_WEEKS = 3;
// the actions of the area open now, with whether they can be paid and when they are available again
export function regimeActionsView(regime, { capital = 0, ap = Infinity, funds = Infinity, week = regime?.week ?? 0 } = {}) {
  if (!regime || regime.ended) return [];
  return ACTIONS.filter(item => item.forms.includes(regime.form) && actionAllowed(regime, item) && !(item.hideWhenBlocked && item.needs && !item.needs(regime))).map(accessOf).map(item => {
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
  const moved = log({ ...(result.regime.form === regime.form ? temper(regime, result.regime) : result.regime), flags: { ...(result.regime.flags ?? {}), ...(result.flag ?? {}), acts: { ...(result.regime.flags?.acts ?? {}), [item.id]: week } } }, date, result.line, 'azione');
  const done = settleGoals(regime, settleRole(regime, moved, date), date);
  return { regime: done.regime, fx: { ...emptyFx(), ...result.fx }, line: result.line, cost: view.cost, price: view.price, goals: done.lines };
}

// ---------- what the screen shows ----------
export function regimeView(regime, { capital = 0, ap = Infinity, funds = Infinity } = {}) {
  if (!regime) return null;
  const spec = SCENARIOS[regime.scenario];
  const form = FORMS[regime.form]?.label ?? regime.form;
  const meters = Object.entries(METERS).map(([id, info]) => ({ id, label: info.label, hint: info.hint, good: info.good, value: Math.round(regime.meters[id] ?? 0) }));
  const decision = regime.pending && D[regime.pending.kind] ? { kind: regime.pending.kind, title: D[regime.pending.kind].title, text: D[regime.pending.kind].text(regime), canDecide: decides(regime), push: regime.pending.push ?? null, pushCost: PUSH_COST, canPush: !decides(regime) && !regime.pending.push && capital >= PUSH_COST, weeksLeft: Math.max(0, (isHead(regime) ? DECISION_DEADLINE_WEEKS : HEAD_DECIDES_AFTER) - ((regime.week ?? regime.pending.week) - regime.pending.week)), options: optionsOf(D[regime.pending.kind], regime).map(o => ({ id: o.id, label: o.label, detail: o.detail, cost: o.cost, affordable: capital >= o.cost, default: Boolean(o.default) })) } : null;
  const institutions = [];
  if (monarchic(regime.form)) institutions.push({ id: 'corona', label: `La Corona · ${regime.house}`, value: Math.round(regime.head.approval), note: `${regime.head.title} ${regime.head.name}, ${Math.floor(regime.head.age)} anni, salute ${Math.round(regime.head.health)}%` }, { id: 'erede', label: 'L’erede', value: Math.round(regime.heir.approval), note: `${regime.heir.name}, ${Math.floor(regime.heir.age)} anni` }, { id: 'repubblicani', label: 'Movimento repubblicano', value: Math.round(regime.republicanism ?? 0), note: 'Consenso a una Repubblica' }, { id: 'corte', label: regime.form === 'monarchia-assoluta' ? 'Fazioni di corte' : 'Consiglio della Corona', value: Math.round(regime.courtFactions ?? 0), note: regime.form === 'monarchia-assoluta' ? 'Il potere è nella Corona' : 'Il Sovrano consulta e nomina il Governo' });
  else institutions.push({ id: 'capo', label: regime.head.title, value: Math.round(regime.head.approval), note: regime.head.name });
  institutions.push({ id: 'apparato', label: 'Forze armate e apparato', value: Math.round(regime.meters.loyalty), note: 'Fedeltà al potere in carica' }, { id: 'opposizione', label: 'Opposizione', value: Math.round(regime.meters.opposition), note: 'Organizzazione e capacità di mobilitare' });
  // the bodies of power that the scenario lenses of the page need (the court, the Government and Parliament, the information)
  institutions.push({ id: 'governo', label: regime.form === 'monarchia-costituzionale' ? 'Parlamento e Governo' : regime.form === 'repubblica-in-crisi' ? 'Governo e Parlamento' : 'Governo e amministrazione', value: Math.round(regime.meters.stability), note: 'Tenuta delle istituzioni' });
  if (regime.form === 'dittatura' || regime.form === 'regime-autoritario') institutions.push({ id: 'stampa', label: 'Stampa e informazione', value: Math.round(100 - regime.meters.repression), note: 'Libertà di informazione' });
  const coup = regime.coup?.stage === 'plotting' ? { support: Math.round(regime.coup.support), leader: regime.coup.leader } : null;
  const ballot = regime.ballot && holdsConsultations(regime) ? { ...regime.ballot, stage: ballotStage(regime.ballot, regime.week ?? 0), weeksLeft: Math.max(0, regime.ballot.week - (regime.week ?? 0)), filingLeft: Math.max(0, regime.ballot.week - BALLOT.filing - (regime.week ?? 0)) } : null;
  const laws = !regime.ended && regime.form === 'monarchia-assoluta' ? { edicts: Object.keys(regime.edicts ?? {}).filter(id => EDICTS[id]).map(id => ({ id, label: EDICTS[id].label, detail: EDICTS[id].detail })), succession: SUCCESSIONS[regime.succession] ? { id: regime.succession, label: SUCCESSIONS[regime.succession].label, detail: SUCCESSIONS[regime.succession].detail } : null } : null;
  const plot = plotActive(regime) ? { factions: Object.entries(PLOT_FACTIONS).map(([id, spec]) => ({ id, label: spec.label, value: Math.round(regime.plot.factions[id] ?? 0) })), support: plotSupport(regime.plot), chance: plotChance(regime), exposure: Math.round(regime.plot.exposure) } : null;
  return { laws, plot, own: regime.ended ? null : formMeter(regime), road: regime.ended || !regime.coup || regime.coup.player ? null : coupRoad(regime), ballot, ballots: regime.ballots ?? [], assembly: regime.assembly ?? null, goals: goalsOf(regime), outcomes: regime.outcomes ?? [], faction: regime.flags?.faction ?? 0, scenario: spec?.label, formId: regime.form, actions: regimeActionsView(regime, { capital, ap, funds }), playerRole: playerRoleOf(regime), roleLabel: REGIME_ROLES[playerRoleOf(regime)] ? (REGIME_ROLES[playerRoleOf(regime)].head ? regime.head?.title : REGIME_ROLES[playerRoleOf(regime)].label) : null, heir: regime.heir ?? null, house: regime.house ?? null, republicanism: regime.republicanism ?? null, courtFactions: regime.courtFactions ?? null, scenarioId: regime.scenario, form, ended: regime.ended, phase: regime.phase, head: regime.head, meters, decision, institutions, coup, log: (regime.log ?? []).slice(0, 12), transitions: regime.transitions ?? [], lastScene: regime.lastScene };
}
