// THE PERSONAL LIFE (optional): a politician is also a person. When the player turns it on, the career carries a family (partner, children), health, stress and friends. Stress rises with the pressure of the job
// and falls with rest; neglected family and exhausted health cost reputation and influence week after week; life events arrive (a birth, a relative who is ill, an anniversary, a health scare) and ask for a
// choice. Time for the family costs days of the week. It is OFF by default, can be switched on and off at any time, changes nothing while off, is saved with the career and never touches the real persons: it is
// all simulated. No multiplayer.
import { priceText } from './price.js?v=20261224-13';
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const round1 = value => Math.round(value * 10) / 10;

export const createPersonal = ({ week = 1, date = null, rand = Math.random } = {}) => ({
  version: 1, source: 'simulation', enabled: false, since: null,
  partner: { has: rand() < 0.7, bond: 70 }, children: rand() < 0.45 ? 1 + Math.floor(rand() * 2) : 0,
  health: 78, stress: 28, family: 68, friends: 55, pending: null, log: [], lastEvent: -99, week, date
});
export const normalizePersonal = value => value && typeof value === 'object' && 'health' in value ? value : null;
// the deeper life (version 2): friends with a name and a place in the world (one of them works in the press, one in business: they can help the career or put it at risk),
// the children growing (a school play, the first day), a chronic condition that comes from months of bad health and needs regular check-ups, and the burnout when the stress
// stays at the top for weeks. A save from before gets them the first time it is read.
const FRIEND_KINDS = Object.freeze([['giornalista', 'scrive per un quotidiano'], ['imprenditore', 'guida un’azienda della tua città'], ['scuola', 'amicizia dai tempi della scuola, fuori dalla politica']]);
const FRIEND_NAMES = ['Paolo', 'Giulia', 'Marco', 'Elena', 'Luca', 'Sara', 'Davide', 'Chiara', 'Andrea', 'Francesca'];
export function deepenPersonal(p, seed = null) {
  if (!p) return p;
  if (p.version < 2) p = deepenV2(p, seed);
  return p.version >= 3 ? p : deepenV3(p, seed);
}
const PARTNER_NAMES = ['Laura', 'Matteo', 'Giovanna', 'Stefano', 'Anna', 'Riccardo'];
const CHILD_NAMES = ['Sofia', 'Leonardo', 'Aurora', 'Tommaso', 'Ginevra', 'Edoardo'];
const PARENT_NAMES = ['Franca', 'Gianni', 'Rosa', 'Mario'];
const seedOf = (p, seed) => { let h = 7; for (const ch of String(seed ?? p.since ?? 'vita')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
// The week moves a bond by fractions of a point: they are kept (rounding every week turned −0.6 into −1 and +0.4 into 0: bonds fell twice as fast as written and never came back). The page shows whole numbers.
const fine = value => Math.round(value * 100) / 100;
// What time alone does to a bond. Every relationship has a depth of its own (`ROOT`): silence takes away what was built above it, quickly at first and then less and less, and never goes below it. Below it goes only who gave a reason
// (an anniversary missed, a choice against that person, a home emptied by the work), and from there time heals a little by itself. So a bond has causes, a pace and a way back, and a quiet year does not cancel a parent or a child.
const ROOT = Object.freeze({ partner: 30, figlio: 42, genitore: 46, scuola: 40, amico: 28, family: 34, friends: 30 });
const HEAL = 0.12;
export const ageBond = (bond, root, loss) => (bond >= root ? Math.max(root, bond - loss * Math.min(1, (bond - root) / 24)) : Math.min(root, bond + HEAL));
// The closer two people already are, the less one more evening adds: nobody reaches the top with a phone call a week.
const warm = (bond, gain) => clamp(bond + gain * (bond >= 92 ? 0.2 : bond >= 80 ? 0.45 : 1));
const moodOf = bond => bond >= 75 ? 'vicino' : bond >= 55 ? 'sereno' : bond >= 35 ? 'teso' : 'distante';
export const MOOD_LABELS = Object.freeze({ vicino: 'Vicino', sereno: 'Sereno', teso: 'Teso', distante: 'Distante' });
// version 3: every person of the personal life has a profile (name, relationship, age, bond, mood, a history of the bond, the last time the player was there), the life has a calendar of
// personal commitments (a birthday, the school play, the anniversary, a medical check) and the choices can leave consequences that arrive later. A save from before gets them the first time it is read.
function deepenV3(p, seed) {
  const h = seedOf(p, seed), week = p.week ?? 0;
  const people = [];
  if (p.partner?.has) people.push({ id: 'partner', name: PARTNER_NAMES[h % PARTNER_NAMES.length], role: 'partner', label: 'Partner', bond: Math.round(p.partner.bond ?? 70), since: week, last: week, history: [Math.round(p.partner.bond ?? 70)] });
  (p.childrenAges ?? []).forEach((age, i) => people.push({ id: `figlio-${i + 1}`, name: CHILD_NAMES[(h + i * 2) % CHILD_NAMES.length], role: 'figlio', label: age < 12 ? 'Figlio' : 'Figlio adolescente', age: Math.abs(age), bond: Math.round(clamp(p.family ?? 60)), since: week, last: week, history: [Math.round(clamp(p.family ?? 60))] }));
  people.push({ id: 'genitore', name: PARENT_NAMES[(h >> 3) % PARENT_NAMES.length], role: 'genitore', label: 'Genitore', age: 62 + (h % 18), bond: Math.round(clamp((p.family ?? 60) + 4)), since: week, last: week, history: [Math.round(clamp((p.family ?? 60) + 4))] });
  for (const f of p.friendsList ?? []) people.push({ id: `amico-${f.id}`, name: f.name, role: 'amico', label: 'Amico', note: f.label, kind: f.kind, bond: Math.round(f.bond), since: week, last: week, history: [Math.round(f.bond)] });
  return { ...p, version: 3, people, calendar: [], later: [], seedKey: h };
}
function deepenV2(p, seed = null) {
  if (!p || p.version >= 2) return p;
  seed = seed ?? p.since ?? 'vita';
  let h = 7; for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const friendsList = FRIEND_KINDS.map(([kind, label], i) => ({ id: kind, name: FRIEND_NAMES[(h + i * 3) % FRIEND_NAMES.length], kind, label, bond: 55 + ((h >> (i * 3)) % 20) }));
  return { ...p, version: 2, friendsList, childrenAges: Array.from({ length: p.children ?? 0 }, (_, i) => 4 + ((h >>> i) % 12)), condition: null, lowHealthWeeks: 0, burnoutWeeks: 0 };
}

// The cost review: an evening, a phone call or a walk do not take a working day (free, once a week: the week has one evening like that); a real day off, a short holiday
// and a medical check take time or money. A free gesture still matters: it moves the personal meters, and the meters move the career.
export const PERSONAL_ACTIONS = Object.freeze([
  { id: 'telefonata', label: 'Una telefonata a casa', ap: 0, weekly: 1, text: 'Hai chiamato casa e ascoltato davvero.', apply: p => ({ ...p, family: p.family + 4, stress: p.stress - 2, partner: { ...p.partner, bond: p.partner.has ? clamp(p.partner.bond + 2) : p.partner.bond } }) },
  { id: 'passeggiata', label: 'Una passeggiata senza telefono', ap: 0, weekly: 1, text: 'Un’ora a piedi, senza telefono.', apply: p => ({ ...p, stress: p.stress - 4, health: p.health + 1 }) },
  { id: 'famiglia', label: 'Una serata con la famiglia', ap: 0, weekly: 1, text: 'Hai passato la serata con la famiglia.', apply: p => ({ ...p, family: p.family + 8, stress: p.stress - 4, partner: { ...p.partner, bond: p.partner.has ? clamp(p.partner.bond + 4) : p.partner.bond } }), needs: p => p.partner.has || p.children ? null : 'Non hai una famiglia stretta con cui passare la serata.' },
  { id: 'amici', label: 'Una cena con gli amici di sempre', ap: 0, weekly: 1, funds: 40, text: 'Hai rivisto gli amici di sempre.', apply: p => ({ ...p, friends: p.friends + 8, stress: p.stress - 4 }) },
  { id: 'riposo', label: 'Un giorno di riposo vero', ap: 1, text: 'Hai staccato per un giorno intero.', apply: p => ({ ...p, health: p.health + 8, stress: p.stress - 12 }) },
  { id: 'visita', label: 'Un controllo medico', ap: 0, funds: 60, pause: 4, text: 'Hai fatto un controllo medico.', apply: p => ({ ...p, health: p.health + 5, stress: p.stress - 2 }) },
  { id: 'figli', label: 'La recita a scuola dei figli', ap: 0, weekly: 1, pause: 6, text: 'Eri in prima fila alla recita: se lo ricorderanno.', apply: p => ({ ...p, family: p.family + 10, stress: p.stress - 3 }), needs: p => p.children ? null : 'Non hai figli.' },
  { id: 'amico-stampa', label: 'Un caffè con chi scrive per il giornale', ap: 0, weekly: 1, pause: 4, text: 'Un caffè fuori dai taccuini con chi scrive per il giornale.', apply: p => ({ ...p, friends: p.friends + 4, friendsList: (p.friendsList ?? []).map(f => f.kind === 'giornalista' ? { ...f, bond: clamp(f.bond + 8) } : f) }), career: { notoriety: 0.2 }, needs: p => (p.friendsList ?? []).some(f => f.kind === 'giornalista') ? null : 'Nessun amico nella stampa.' },
  { id: 'cura', label: 'Le cure per la pressione', ap: 0, funds: 80, pause: 4, text: 'Hai seguito le cure: i valori migliorano.', apply: p => ({ ...p, health: p.health + 6, condition: p.condition ? { ...p.condition, treated: (p.condition.treated ?? 0) + 1 } : null }), needs: p => p.condition ? null : 'Nessuna condizione da curare.' },
  { id: 'terapia', label: 'Un colloquio con una psicologa', ap: 0, funds: 90, pause: 3, text: 'Hai parlato con una psicologa: la testa è più leggera.', apply: p => ({ ...p, stress: p.stress - 11, health: p.health + 2 }), needs: p => p.stress >= 35 ? null : 'Non ne hai bisogno adesso: lo stress è basso.' },
  { id: 'corsa', label: 'Una corsa all’alba', ap: 0, weekly: 1, text: 'Una corsa prima che il telefono suoni.', apply: p => ({ ...p, health: p.health + 3, stress: p.stress - 5 }) },
  { id: 'genitori', label: 'Una domenica dai genitori', ap: 0, weekly: 1, pause: 2, text: 'Una domenica a tavola con i tuoi genitori.', apply: p => ({ ...p, family: p.family + 7, stress: p.stress - 3 }) },
  { id: 'coppia', label: 'Una cena in due', ap: 0, weekly: 1, funds: 70, pause: 2, text: 'Una cena in due, senza telefoni sul tavolo.', apply: p => ({ ...p, family: p.family + 4, stress: p.stress - 5, partner: { ...p.partner, bond: p.partner.has ? clamp(p.partner.bond + 7) : p.partner.bond } }), needs: p => p.partner.has ? null : 'Non hai un partner.' },
  { id: 'calcetto', label: 'Una partita a calcetto con gli amici', ap: 0, weekly: 1, text: 'Una partita a calcetto: sudati, stanchi e leggeri.', apply: p => ({ ...p, friends: p.friends + 6, health: p.health + 2, stress: p.stress - 3 }) },
  { id: 'vacanza', label: 'Tre giorni di vacanza', ap: 2, funds: 400, pause: 8, text: 'Tre giorni lontano da tutto.', apply: p => ({ ...p, health: p.health + 6, stress: p.stress - 25, family: p.family + 8, partner: { ...p.partner, bond: p.partner.has ? clamp(p.partner.bond + 6) : p.partner.bond } }) }
]);

// the life events: each asks for a choice; `effects` move the personal meters and, small, the career
const EVENTS = Object.freeze([
  { id: 'nascita', when: p => p.partner.has && p.children < 3, title: 'Arriva un figlio', body: 'In casa si aspetta un bambino: i mesi che vengono saranno bellissimi e faticosi.', choices: [
    { id: 'presente', label: 'Resti vicino alla famiglia', apply: p => ({ ...p, children: p.children + 1, family: p.family + 10, stress: p.stress + 4 }), career: { reputation: 0.2, influence: -0.3 } },
    { id: 'lavoro', label: 'Il lavoro non si ferma', apply: p => ({ ...p, children: p.children + 1, family: p.family - 6, stress: p.stress + 10 }), career: { influence: 0.4 }, later: { weeks: 6, text: 'In casa pesano le notti senza di te: la stanchezza si accumula.', meters: { family: -5, stress: 6 }, who: 'partner', bond: -4 } }] },
  { id: 'parente-malato', when: p => p.family > 0, title: 'Un parente sta male', body: 'Una persona cara ha bisogno di te: gli impegni non aspettano, ma neppure lei.', choices: [
    { id: 'assisti', label: 'Te ne occupi tu', apply: p => ({ ...p, family: p.family + 8, stress: p.stress + 8, health: p.health - 3 }), career: { influence: -0.4, popularity: -0.2 } },
    { id: 'aiuto', label: 'Paghi un’assistenza', apply: p => ({ ...p, family: p.family + 3, stress: p.stress + 3 }), career: {}, funds: -1500 },
    { id: 'rinvia', label: 'Rimandi', apply: p => ({ ...p, family: p.family - 10, stress: p.stress + 6 }), career: {}, later: { weeks: 3, text: 'Il tuo parente sta peggio: in famiglia ti rimproverano di non esserci stato.', meters: { family: -8, stress: 6 }, who: 'genitore' } }] },
  { id: 'malore', when: p => p.stress >= 60 || p.health <= 50, title: 'Un malore ti ferma', body: 'Il corpo presenta il conto: stanchezza, pressione alta, il medico dice basta con i ritmi di queste settimane.', choices: [
    { id: 'curi', label: 'Ti fermi e ti curi', apply: p => ({ ...p, health: p.health + 14, stress: p.stress - 18 }), career: { influence: -0.8, notoriety: -0.3 } },
    { id: 'avanti', label: 'Vai avanti lo stesso', apply: p => ({ ...p, health: p.health - 10, stress: p.stress + 6 }), career: { reputation: 0.2 }, later: { weeks: 4, text: 'Il malore ritorna, più forte: stavolta ti fermano per qualche giorno.', meters: { health: -7 }, career: { influence: -0.4 } } }] },
  { id: 'anniversario', when: p => p.partner.has, title: 'L’anniversario', body: 'Cade in una settimana piena di riunioni: la persona che ti sta accanto se lo ricorda bene.', choices: [
    { id: 'festeggi', label: 'Ti ritagli la serata', apply: p => ({ ...p, partner: { ...p.partner, bond: clamp(p.partner.bond + 8) }, family: p.family + 6, stress: p.stress - 4 }), career: {} },
    { id: 'dimentichi', label: 'Lo lasci passare', apply: p => ({ ...p, partner: { ...p.partner, bond: clamp(p.partner.bond - 12) }, family: p.family - 6 }), career: { reputation: 0.1 }, later: { weeks: 5, text: 'Una sera in cui parlate davvero: la serata dimenticata viene fuori.', meters: { family: -4, stress: 5 }, who: 'partner', bond: -5 } }] },
  { id: 'amico-vecchio', when: p => p.friends < 70, title: 'Un vecchio amico ti cerca', body: 'Non vi sentivate da mesi: ha bisogno di parlare, e anche tu forse.', choices: [
    { id: 'incontri', label: 'Ti vedi con lui', apply: p => ({ ...p, friends: p.friends + 12, stress: p.stress - 4 }), career: {} },
    { id: 'rimandi', label: 'Gli scrivi più avanti', apply: p => ({ ...p, friends: p.friends - 5 }), career: {} }] }
  ,{ id: 'favore', when: p => (p.friendsList ?? []).some(f => f.kind === 'imprenditore' && f.bond >= 50), title: 'Un’amicizia d’affari chiede un favore', body: 'Chi guida un’azienda in città ti chiede una parola con un assessore per un appalto. Dice che è solo una presentazione: tu sai che non è mai solo una presentazione.', choices: [
    { id: 'aiuti', label: 'Fai la telefonata', apply: p => ({ ...p, friendsList: p.friendsList.map(f => f.kind === 'imprenditore' ? { ...f, bond: clamp(f.bond + 12), owed: true } : f), stress: p.stress + 3 }), career: { influence: 0.5, reputation: -0.6 } },
    { id: 'rifiuti', label: 'Dici di no', apply: p => ({ ...p, friendsList: p.friendsList.map(f => f.kind === 'imprenditore' ? { ...f, bond: clamp(f.bond - 18) } : f), friends: p.friends - 4 }), career: { reputation: 0.3 } }] },
  { id: 'soffiata', when: p => (p.friendsList ?? []).some(f => f.kind === 'giornalista' && f.bond >= 65), title: 'Una soffiata dal giornale', body: 'Chi scrive per il quotidiano ti avvisa: domani esce un pezzo sul tuo partito. Puoi prepararti, o chiedergli di aspettare.', choices: [
    { id: 'preparati', label: 'Ti prepari e rispondi per primo', apply: p => ({ ...p, stress: p.stress + 2 }), career: { reputation: 0.4, notoriety: 0.3 } },
    { id: 'blocca', label: 'Chiedi di non pubblicare', apply: p => ({ ...p, friendsList: p.friendsList.map(f => f.kind === 'giornalista' ? { ...f, bond: clamp(f.bond - 25) } : f), friends: p.friends - 6 }), career: { reputation: -0.3 } }] },
  { id: 'maestra', when: p => (p.children ?? 0) > 0, title: 'Il colloquio con la maestra', body: 'La maestra chiede di parlarti: tuo figlio è distratto da qualche settimana. Il colloquio cade in una giornata piena.', choices: [
    { id: 'vai', label: 'Ci vai di persona', apply: p => ({ ...p, family: p.family + 6, stress: p.stress + 2 }), career: { influence: -0.1 } },
    { id: 'delega', label: 'Mandi l’altro genitore', apply: p => ({ ...p, family: p.family - 4 }), career: {}, later: { weeks: 4, text: 'A scuola tuo figlio è ancora giù: avrebbe voluto te al colloquio.', meters: { family: -5 }, who: 'figlio-1', bond: -5 } }] },
  { id: 'insonnia', when: p => p.stress >= 50, title: 'Notti in bianco', body: 'Da giorni dormi poco: alle tre del mattino rileggi le carte della settimana. Così non può durare.', choices: [
    { id: 'medico', label: 'Ne parli con il medico', apply: p => ({ ...p, health: p.health + 3, stress: p.stress - 8 }), career: {}, funds: -90 },
    { id: 'caffe', label: 'Un altro caffè e avanti', apply: p => ({ ...p, health: p.health - 4, stress: p.stress + 4 }), career: { influence: 0.2 }, later: { weeks: 3, text: 'La stanchezza si presenta tutta insieme: una giornata persa.', meters: { health: -4 }, career: { influence: -0.3 } } }] },
  { id: 'amico-difficolta', when: p => (p.friendsList ?? []).some(f => f.bond >= 40), title: 'Un amico è in difficoltà', body: 'Chi ti conosce da una vita ha perso il lavoro e non sa a chi dirlo: lo dice a te.', choices: [
    { id: 'aiuti', label: 'Gli dai una mano', apply: p => ({ ...p, friends: p.friends + 8, stress: p.stress + 3, friendsList: (p.friendsList ?? []).map(f => f.kind === 'scuola' ? { ...f, bond: clamp(f.bond + 10) } : f) }), career: { reputation: 0.2 }, funds: -300 },
    { id: 'non-puoi', label: 'Non è il momento', apply: p => ({ ...p, friends: p.friends - 6, friendsList: (p.friendsList ?? []).map(f => f.kind === 'scuola' ? { ...f, bond: clamp(f.bond - 12) } : f) }), career: {} }] },
  { id: 'litigio', when: p => p.partner.has && p.partner.bond < 55, title: 'Una sera di tensioni', body: 'Le assenze di queste settimane vengono fuori: la discussione parte da una sciocchezza e arriva al punto.', choices: [
    { id: 'parli', label: 'Ne parli fino in fondo', apply: p => ({ ...p, partner: { ...p.partner, bond: clamp(p.partner.bond + 9) }, stress: p.stress - 3 }), career: {} },
    { id: 'eviti', label: 'Eviti il discorso', apply: p => ({ ...p, partner: { ...p.partner, bond: clamp(p.partner.bond - 8) }, family: p.family - 4 }), career: {}, later: { weeks: 5, text: 'Il silenzio in casa pesa: nessuno dei due riapre il discorso.', meters: { family: -4, stress: 4 }, who: 'partner', bond: -4 } }] },
  { id: 'famiglia-stampa', when: p => p.partner.has || (p.children ?? 0) > 0, title: 'I giornali cercano la tua famiglia', body: 'Un settimanale chiede una foto di famiglia per un servizio sulla tua vita fuori dal Palazzo.', choices: [
    { id: 'proteggi', label: 'Dici di no, la famiglia resta fuori', apply: p => ({ ...p, family: p.family + 5 }), career: { notoriety: -0.2 } },
    { id: 'mostri', label: 'Accetti il servizio', apply: p => ({ ...p, family: p.family - 6, stress: p.stress + 3 }), career: { notoriety: 0.6, popularity: 0.3 }, later: { weeks: 6, text: 'La foto di famiglia torna nei commenti: a casa non l’hanno presa bene.', meters: { family: -3 }, career: { reputation: -0.2 } } }] },
  { id: 'corsa-amici', when: p => p.health < 75, title: 'Un invito a correre', body: 'Un gruppo di amici corre ogni sabato mattina al parco e ti chiede di unirti: ti farebbe bene, ma il sabato è l’unico giorno libero.', choices: [
    { id: 'accetti', label: 'Ci vai', apply: p => ({ ...p, health: p.health + 5, friends: p.friends + 5, stress: p.stress - 4 }), career: {} },
    { id: 'rifiuti', label: 'Il sabato è per le carte', apply: p => ({ ...p, friends: p.friends - 3 }), career: { influence: 0.2 } }] },
  { id: 'esaurimento', when: p => (p.burnoutWeeks ?? 0) >= 3, title: 'Sei allo stremo', body: 'Da settimane dormi poco e male; chi ti sta vicino te lo dice chiaramente. Il medico parla di esaurimento.', choices: [
    { id: 'fermati', label: 'Due settimane di stop', apply: p => ({ ...p, stress: p.stress - 35, health: p.health + 8, burnoutWeeks: 0, family: p.family + 6 }), career: { influence: -1, notoriety: -0.5 } },
    { id: 'stringi', label: 'Stringi i denti', apply: p => ({ ...p, health: p.health - 12, burnoutWeeks: 0 }), career: { reputation: -0.3 } }] }
]);
export const PERSONAL_EVENTS = EVENTS;

export function advancePersonal(state, { week, date, rand = Math.random, pressure = 0 } = {}) {
  if (!state?.enabled) return { personal: state, lines: [], fx: {}, event: null };
  const lines = []; const fx = {};
  let p = deepenPersonal({ ...state, partner: { ...state.partner } });
  // the job presses: the pressure of the week (0–100) raises stress; neglect lowers the family and the friends; a high stress eats health
  p.stress = clamp(p.stress + pressure / 40 - 0.6 + (p.family < 35 ? 0.4 : 0));
  p.family = clamp(ageBond(p.family, ROOT.family, 0.7)); p.friends = clamp(ageBond(p.friends, ROOT.friends, 0.4));
  if (p.stress > 70) p.health = clamp(p.health - 0.9); else if (p.stress < 40) p.health = clamp(p.health + 0.3);
  // the partner feels first a home left behind: with an exhausted life on top (stress) the depth of the bond does not hold any more
  if (p.partner.has) p.partner.bond = clamp(p.family < 40 && p.stress >= 65 ? p.partner.bond - 0.5 : ageBond(p.partner.bond, ROOT.partner, p.family < 45 ? 0.6 : 0.15));
  // months of bad health leave a chronic condition (it doubles the decline until it is treated); the stress at the top for weeks is a burnout (an event asks for a choice)
  p.lowHealthWeeks = p.health <= 45 ? (p.lowHealthWeeks ?? 0) + 1 : 0;
  if (!p.condition && p.lowHealthWeeks >= 8) { p.condition = { id: 'ipertensione', label: 'Pressione alta', since: week, treated: 0 }; lines.push('Il medico ti diagnostica la pressione alta: serviranno cure regolari.'); }
  if (p.condition && (p.condition.treated ?? 0) < 3) p.health = clamp(p.health - 0.5);
  if (p.condition && (p.condition.treated ?? 0) >= 3 && p.health >= 70) { p.condition = null; lines.push('Le cure hanno funzionato: la pressione è tornata a posto.'); }
  p.burnoutWeeks = p.stress >= 85 ? (p.burnoutWeeks ?? 0) + 1 : 0;
  // the friends drift away when neglected; the children grow a year every 52 weeks
  p.friendsList = (p.friendsList ?? []).map(f => ({ ...f, bond: clamp(ageBond(f.bond, ROOT[f.kind] ?? ROOT.amico, 0.3)) }));
  if (week % 52 === 0) p.childrenAges = (p.childrenAges ?? []).map(age => age + 1);
  if ((p.childrenAges ?? []).some(age => age < 0)) p.childrenAges = p.childrenAges.map(age => Math.abs(age));
  if ((p.childrenAges ?? []).length < (p.children ?? 0)) p.childrenAges = [...(p.childrenAges ?? []), 0];
  // the favour done to the businessman can come back as a scandal
  if ((p.friendsList ?? []).some(f => f.owed) && rand() < 0.02) { p.friendsList = p.friendsList.map(f => ({ ...f, owed: false })); fx.reputation = (fx.reputation ?? 0) - 2; fx.notoriety = 0.5; lines.push('Esce sui giornali la telefonata fatta per l’amicizia d’affari: la tua reputazione ne soffre.'); }
  // what the personal life does to the career: weekly, small
  if (p.stress >= 75 || p.health <= 40) { fx.reputation = -0.15; fx.influence = -0.2; }
  if (p.family >= 80 && p.stress <= 40) fx.reputation = (fx.reputation ?? 0) + 0.1;
  if (p.partner.has && p.partner.bond <= 15) { p.partner = { has: false, bond: 0 }; lines.push('La tua relazione è finita: il lavoro ha lasciato troppo poco spazio.'); p.family = clamp(p.family - 14); }
  p = advanceLife(p, { week, lines, fx });
  // an event, at most one at a time, not too often
  let event = null;
  if (!p.pending && ((p.burnoutWeeks ?? 0) >= 3 || (week - (p.lastEvent ?? -99) >= 12 && rand() < 0.18))) {
    const pool = EVENTS.filter(item => item.when(p));
    const urgent = pool.find(item => item.id === 'esaurimento');
    if (urgent) { p.pending = { id: urgent.id, week }; p.lastEvent = week; event = urgent; lines.push('Vita personale: sei allo stremo.'); }
    else if (pool.length) { const pick = pool[Math.floor(rand() * pool.length)]; event = pick; p.pending = { id: pick.id, week }; p.lastEvent = week; lines.push(`Vita personale: ${pick.title.toLowerCase()}.`); }
  }
  return { personal: { ...p, week, date }, lines: lines.slice(0, 2), fx, event };
}


// ---------- the people, the calendar and the consequences that arrive later (version 3) ----------
const COMMITMENTS = Object.freeze({
  anniversario: { label: 'Anniversario', who: 'partner', penalty: 9, text: 'Hai mancato l’anniversario: il silenzio a tavola dice tutto.' },
  compleanno: { label: 'Compleanno', penalty: 6, text: 'Hai mancato un compleanno: se n’è accorto.' },
  recita: { label: 'Recita a scuola', who: 'figlio-1', penalty: 8, text: 'Hai perso la recita: tuo figlio ti ha cercato in sala.' },
  controllo: { label: 'Controllo medico del genitore', who: 'genitore', penalty: 7, text: 'Il controllo medico è saltato: in famiglia ti rimproverano.' }
});
export const COMMITMENT_LABELS = Object.freeze(Object.fromEntries(Object.entries(COMMITMENTS).map(([id, item]) => [id, item.label])));
// the schedule of the personal life: each commitment recurs on a fixed week of the year of the person, derived from the seed (the same life always has the same dates)
function scheduled(p, week) {
  const h = p.seedKey ?? 7, list = [];
  for (let w = week; w <= week + 10; w++) {
    const slot = w % 52;
    for (const person of p.people ?? []) {
      const at = (offset, kind, extra = {}) => { if (slot === offset % 52) list.push({ id: `${kind}-${person.id}-${w}`, kind, who: person.id, due: w, title: `${COMMITMENTS[kind].label}${kind === 'compleanno' ? ` di ${person.name}` : ''}`, ...extra }); };
      if (person.role === 'partner') at(h % 52, 'anniversario');
      if (person.role === 'figlio') { at((h >> 2) + person.id.length * 11, 'compleanno'); if (person.id === 'figlio-1' && person.age < 15) at(((h >> 4) % 20) + 8, 'recita'); }
      if (person.role === 'genitore') { at((h >> 3) % 52 + 5, 'compleanno'); at(((h >> 3) % 52 + 26), 'controllo'); }
      if (person.role === 'amico') at((h >> 5) + (person.id.charCodeAt(6) ?? 3) * 7, 'compleanno');
    }
  }
  return list;
}
// a child and a parent breathe the air of the house, but that alone never pulls them below the depth of the bond
const follow = (bond, family, root, pace) => bond + (Math.max(family, Math.min(root, bond)) - bond) * pace;
function advanceLife(p, { week, lines, fx }) {
  p = { ...p, people: (p.people ?? []).map(person => ({ ...person })), calendar: (p.calendar ?? []).map(item => ({ ...item })), later: [...(p.later ?? [])] };
  const by = id => p.people.find(person => person.id === id);
  // the bonds follow the meters of the life, with the person's own pace; the partner and the friends are the ones of the engine
  for (const person of p.people) {
    if (person.role === 'partner') person.bond = Math.round(p.partner?.has ? p.partner.bond : 0);
    else if (person.role === 'amico') person.bond = Math.round(p.friendsList?.find(f => `amico-${f.id}` === person.id)?.bond ?? person.bond);
    else if (person.role === 'figlio') person.bond = fine(clamp(follow(ageBond(person.bond, ROOT.figlio, 0.2), p.family, ROOT.figlio, 0.04)));
    else if (person.role === 'genitore') person.bond = fine(clamp(follow(ageBond(person.bond, ROOT.genitore, 0.15), p.family, ROOT.genitore, 0.03)));
    person.mood = moodOf(person.bond);
    if (week % 2 === 0) person.history = [...(person.history ?? []), Math.round(person.bond)].slice(-14);
  }
  if (!p.partner?.has) p.people = p.people.filter(person => person.role !== 'partner');
  // new commitments of the next ten weeks
  const known = new Set(p.calendar.map(item => item.id));
  for (const item of scheduled(p, week)) if (!known.has(item.id) && by(item.who)) p.calendar.push(item);
  // the ones that passed unattended cost a part of the bond, once
  for (const item of p.calendar) {
    if (item.done || item.missed || item.due >= week) continue;
    item.missed = true;
    const person = by(item.who), rule = COMMITMENTS[item.kind];
    if (person) { person.bond = Math.round(clamp(person.bond - rule.penalty)); person.mood = moodOf(person.bond); if (person.role === 'partner' && p.partner) p.partner = { ...p.partner, bond: clamp(p.partner.bond - rule.penalty) }; if (person.role === 'amico') p.friendsList = (p.friendsList ?? []).map(f => `amico-${f.id}` === person.id ? { ...f, bond: clamp(f.bond - rule.penalty) } : f); }
    p.family = clamp(p.family - 2);
    lines.push(rule.text);
  }
  p.calendar = p.calendar.filter(item => item.due >= week - 6).sort((a, b) => a.due - b.due).slice(-16);
  // consequences chosen weeks ago arrive now
  const due = p.later.filter(item => item.due <= week);
  p.later = p.later.filter(item => item.due > week);
  for (const item of due) {
    for (const [key, value] of Object.entries(item.meters ?? {})) p[key] = clamp((p[key] ?? 50) + value);
    if (item.who && item.bond) { const person = by(item.who); if (person) person.bond = Math.round(clamp(person.bond + item.bond)); if (item.who === 'partner' && p.partner) p.partner = { ...p.partner, bond: clamp(p.partner.bond + item.bond) }; }
    for (const [key, value] of Object.entries(item.career ?? {})) fx[key] = (fx[key] ?? 0) + value;
    lines.push(item.text);
  }
  return p;
}
// what an action does to the people it touches, and the commitments it satisfies
const TOUCHES = Object.freeze({
  telefonata: { who: ['partner', 'genitore'], bond: 3 }, famiglia: { who: ['partner', 'figlio'], bond: 5, kinds: ['anniversario'] }, figli: { who: ['figlio'], bond: 8, kinds: ['recita', 'compleanno'] },
  amici: { who: ['amico'], bond: 5, kinds: ['compleanno'] }, vacanza: { who: ['partner', 'figlio'], bond: 6, kinds: ['anniversario'] }, visita: { who: ['genitore'], bond: 2, kinds: ['controllo'] },
  genitori: { who: ['genitore'], bond: 7, kinds: ['compleanno', 'controllo'] }, coppia: { who: ['partner'], bond: 5, kinds: ['anniversario'] }, calcetto: { who: ['amico'], bond: 4 }
});
function touch(p, actionId, week) {
  const rule = TOUCHES[actionId];
  if (!rule) return p;
  const roles = new Set(rule.who);
  // (the friends' bond lives in friendsList and the partner's in `partner`: the gain is written there too, or the next week would read the old value and the evening together would leave no trace)
  const friendsList = roles.has('amico') ? (p.friendsList ?? []).map(friend => ({ ...friend, bond: warm(friend.bond, rule.bond) })) : p.friendsList;
  const bondOf = person => person.role === 'partner' && p.partner?.has ? Math.max(person.bond, Math.round(p.partner.bond)) : warm(person.bond, rule.bond);
  const people = (p.people ?? []).map(person => roles.has(person.role) || roles.has(person.id) ? { ...person, bond: bondOf(person), last: week, mood: moodOf(bondOf(person)) } : person);
  const calendar = (p.calendar ?? []).map(item => !item.done && !item.missed && rule.kinds?.includes(item.kind) && Math.abs(item.due - week) <= 2 && (roles.has(people.find(person => person.id === item.who)?.role) || roles.has(item.who)) ? { ...item, done: true } : item);
  return { ...p, people, calendar, ...(friendsList ? { friendsList } : {}) };
}

// when an action can be done again: `weekly` (once per week), `pause` (weeks between two); the uses live in state.uses (id → week of the last one)
const waitOf = (state, action, week) => { const last = state?.uses?.[action.id]; if (last == null || week == null) return 0; if (action.weekly && last === week) return 1; return action.pause ? Math.max(0, action.pause - (week - last)) : 0; };
export function personalActions(state, { ap = 0, funds = Infinity, week = state?.week ?? null } = {}) {
  state = deepenPersonal(state);
  return PERSONAL_ACTIONS.map(action => {
    const price = { ap: action.ap ?? 0, funds: action.funds ?? 0, capital: 0 };
    const wait = waitOf(state, action, week);
    const reason = !state?.enabled ? 'La vita personale è spenta.' : wait > 0 ? (action.weekly && wait === 1 && !action.pause ? 'Già fatto questa settimana.' : `Di nuovo possibile tra ${wait} ${wait === 1 ? 'settimana' : 'settimane'}.`) : ap < price.ap ? 'Non hai giorni a sufficienza.' : funds < price.funds ? 'Fondi personali insufficienti.' : action.needs?.(state) ?? null;
    return { id: action.id, label: action.label, ap: price.ap, price, priceText: priceText(price), available: !reason, reason };
  });
}
export function doPersonal(state, actionId, { week, date, ap = 0, funds = Infinity } = {}) {
  const action = PERSONAL_ACTIONS.find(item => item.id === actionId);
  if (!action) throw new Error('Azione sconosciuta.');
  const view = personalActions(state, { ap, funds, week }).find(item => item.id === actionId);
  if (!view.available) throw new Error(view.reason);
  const next = touch(action.apply(deepenPersonal(state)), actionId, week);
  const p = { ...next, health: clamp(next.health), stress: clamp(next.stress), family: clamp(next.family), friends: clamp(next.friends), uses: { ...(state.uses ?? {}), [action.id]: week }, log: [{ week, date, text: action.text }, ...(state.log ?? [])].slice(0, 12) };
  return { personal: p, ap: view.price.ap, price: view.price, line: action.text, career: action.career ?? {} };
}
export function decidePersonal(state, choiceId, { week, date } = {}) {
  const event = EVENTS.find(item => item.id === state?.pending?.id);
  const choice = event?.choices.find(item => item.id === choiceId);
  if (!event || !choice) throw new Error('Nessuna scelta di vita personale in attesa.');
  const applied = choice.apply(deepenPersonal(state));
  const next = choice.later ? { ...applied, later: [...(applied.later ?? []), { id: `${event.id}-${week}`, due: (week ?? 0) + choice.later.weeks, text: choice.later.text, meters: choice.later.meters, career: choice.later.career, who: choice.later.who, bond: choice.later.bond, from: event.title }] } : applied;
  return { personal: { ...next, health: clamp(next.health), stress: clamp(next.stress), family: clamp(next.family), friends: clamp(next.friends), pending: null, log: [{ week, date, text: `${event.title}: ${choice.label.toLowerCase()}.` }, ...(state.log ?? [])].slice(0, 12) }, career: choice.career ?? {}, funds: choice.funds ?? 0, line: `${event.title}: ${choice.label}.` };
}
export function personalView(state, { ap = 0, funds = Infinity, week = state?.week ?? null } = {}) {
  if (!state) return null;
  state = deepenPersonal(state);
  const event = EVENTS.find(item => item.id === state.pending?.id);
  return {
    enabled: state.enabled, partner: state.partner, children: state.children, meters: [['health', 'Salute', round1(state.health), 'high'], ['stress', 'Stress', round1(state.stress), 'low'], ['family', 'Famiglia', round1(state.family), 'high'], ['friends', 'Amici', round1(state.friends), 'high']].map(([id, label, value, good]) => ({ id, label, value: Math.round(value), good })),
    pending: event ? { id: event.id, title: event.title, body: event.body, choices: event.choices.map(item => ({ id: item.id, label: item.label })) } : null,
    friendsList: (state.friendsList ?? []).map(f => ({ name: f.name, label: f.label, bond: Math.round(f.bond) })), childrenAges: (state.childrenAges ?? []).map(age => Math.abs(age)), condition: state.condition ?? null, burnout: (state.burnoutWeeks ?? 0) > 0,
    people: (state.people ?? []).map(person => ({ id: person.id, name: person.name, role: person.role, label: person.label, note: person.note ?? null, age: person.age ?? null, bond: Math.round(person.bond), mood: person.mood ?? moodOf(person.bond), moodLabel: MOOD_LABELS[person.mood ?? moodOf(person.bond)], history: person.history ?? [person.bond], trend: (person.history?.length ?? 0) >= 3 ? round1(person.bond - person.history[Math.max(0, person.history.length - 4)]) : 0, lastWeeks: week != null && person.last != null ? Math.max(0, week - person.last) : null })),
    calendar: (state.calendar ?? []).filter(item => !item.done && !item.missed && (week == null || item.due >= week)).slice(0, 6).map(item => ({ id: item.id, kind: item.kind, title: item.title, who: item.who, whoName: (state.people ?? []).find(person => person.id === item.who)?.name ?? '', weeksLeft: week != null ? item.due - week : null, penalty: COMMITMENTS[item.kind]?.penalty ?? 0 })),
    incoming: (state.later ?? []).map(item => ({ id: item.id, text: item.text, weeksLeft: week != null ? Math.max(0, item.due - week) : null, from: item.from ?? null })).sort((a, b) => (a.weeksLeft ?? 0) - (b.weeksLeft ?? 0)),
    actions: personalActions(state, { ap, funds, week }), log: (state.log ?? []).slice(0, 5)
  };
}
