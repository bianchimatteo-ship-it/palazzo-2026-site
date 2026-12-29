// POLITICANDO 2026 — MULTIPLAYER: the way of a law, from the text to its effects. PURE like the engine: no clock, no network.
//   · in a match without a length a text goes first to the COMMITTEE: two weeks in which its author can take in an amendment of a group that would vote against (its votes are won, the text moves towards it, and somebody else may leave) and
//     the other player can bring an amendment of their own, voted by the committee;
//   · then the ASSEMBLY votes. A text that fails by a handful of seats goes back to the committee once: it is what the shuttle between two Chambers is in the career, for an assembly of one;
//   · a law is worth what it changes: its effects come in the four weeks of the IMPLEMENTATION, whole when one's own Government signs the decrees or when the author follows them, half otherwise.
// A match with a last week has no room for that: there the text is voted when the week closes (urgent procedure), as it always was.
import { BILLS, SCENARIOS } from './duel-rules.js';
import { ENDLESS, nationalWeek } from './duel-endless.js';

export const BILL_RULES = Object.freeze({ ap: 1, capital: 2, every: 5, again: 12, kept: 24 });
export const LAW_RULES = Object.freeze({ committee: 2, accept: Object.freeze({ ap: 1, capital: 1, max: 2, reach: 1.1, pull: 0.25 }), amend: Object.freeze({ ap: 1, capital: 2, pull: 0.2 }), again: 0.06, enact: 4, follow: Object.freeze({ ap: 1, capital: 0 }) });
export const LAW_OPS = Object.freeze({ accogli: LAW_RULES.accept, emenda: LAW_RULES.amend, segui: LAW_RULES.follow });
const SEATS = ['A', 'B'], other = seat => seat === 'A' ? 'B' : 'A';
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value)), r2 = value => Math.round(value * 100) / 100;
const billOf = id => BILLS.find(item => item.id === id) ?? null;
const seatsIn = (world, id) => world.election?.seats?.[id] ?? 0;

// Who would vote for a text today: the seats of who presents it, the other party when an agreement binds the two, and every group near enough to it. A group that has been met forgives some distance, one whose amendment is in the text
// votes for it. The same count is shown before presenting and made at the vote.
export function billSupport(world, seat, bill) {
  const seats = world.election?.seats ?? {}, total = SCENARIOS[world.config.scenario].seats, partner = other(seat), party = world.parties[seat];
  const tied = world.deals.some(item => item.status === 'accettata' && item.until >= world.week && [item.from, item.to].includes(seat) && [item.from, item.to].includes(partner) && ['alleanza', 'governo', 'sostegno'].includes(item.type) && (item.type !== 'sostegno' || item.from === partner));
  const groups = world.ai.map(item => ({ id: item.id, name: item.name, seats: seats[item.id] ?? 0, yes: Boolean(bill.won?.includes(item.id)) || Math.abs(item.lean - bill.lean) <= 0.32 + Math.min(0.55, (party.closeness[item.id] ?? 0) * 0.12) })).filter(item => item.seats > 0);
  const rival = world.parties[partner], near = tied || Math.abs((rival.lean ?? 0) - bill.lean) <= 0.12;
  return { votes: (seats[seat] ?? 0) + (near ? seats[partner] ?? 0 : 0) + groups.filter(item => item.yes).reduce((sum, item) => sum + item.seats, 0), total, groups: [...((seats[partner] ?? 0) ? [{ id: partner, name: rival.name, seats: seats[partner], yes: near }] : []), ...groups] };
}
export const billsOpen = world => world.config.v === 2 && Boolean(world.election);
export const committeeOpen = world => Boolean(world.endless);
// Why a bill cannot be presented now (null: it can). Without `id`: whether any can.
export function billBlock(world, seat, id = null) {
  if (!billsOpen(world)) return 'Le proposte di legge si presentano dopo le elezioni politiche.';
  if (!(seatsIn(world, seat) > 0)) return 'Alle ultime elezioni politiche non hai ottenuto seggi.';
  if ((world.bills ?? []).some(item => item.seat === seat)) return 'Un tuo testo è già in commissione: si vota quello, poi se ne presenta un altro.';
  if (committeeOpen(world) && nationalWeek(world.week) - world.week <= LAW_RULES.committee) return 'La legislatura finisce prima che il testo arrivi in Aula: se ne riparla dopo il voto.';
  const mine = (world.laws ?? []).filter(item => item.seat === seat), last = mine.at(-1);
  if (last && world.week - last.week < BILL_RULES.every) return `Il calendario dell’Assemblea riapre alla settimana ${last.week + BILL_RULES.every}.`;
  if (id === null) return null;
  if (!billOf(id)) return 'Proposta di legge non valida.';
  if ((world.bills ?? []).some(item => item.id === id)) return 'Lo stesso testo è già in commissione.';
  if ((world.laws ?? []).some(item => item.id === id && item.passed && world.week - item.week < ENDLESS.term * 2)) return 'È già legge: serve un altro testo.';
  if (mine.some(item => item.id === id && world.week - item.week < BILL_RULES.again)) return 'Respinta da poco: l’Assemblea non la riprende ancora.';
  return null;
}

// ---------- the committee ----------
// The text with the amendment of a group in it: nearer to that group, whose votes are won. Somebody on the other side may no longer recognise it.
const withAmendment = (world, bill, groupId) => { const group = world.ai.find(item => item.id === groupId); return { ...bill, lean: r2(bill.lean + (group.lean - bill.lean) * LAW_RULES.accept.pull), won: [...(bill.won ?? []), groupId] }; };
const openToAmend = (world, bill) => (bill.won?.length ?? 0) < LAW_RULES.accept.max ? billSupport(world, bill.seat, bill).groups.filter(item => !SEATS.includes(item.id) && !item.yes && Math.abs(world.ai.find(x => x.id === item.id).lean - bill.lean) <= LAW_RULES.accept.reach) : [];
// How the committee would vote an amendment of `seat` to a text of the other: every group stands with the one of the two it is nearer to, counting the people met.
export function amendSupport(world, seat, bill) {
  const me = world.parties[seat], author = world.parties[bill.seat], total = SCENARIOS[world.config.scenario].seats;
  const side = item => Math.abs(item.lean - (me.lean ?? 0)) - Math.min(0.55, (me.closeness[item.id] ?? 0) * 0.12) < Math.abs(item.lean - (author.lean ?? 0)) - Math.min(0.55, (author.closeness[item.id] ?? 0) * 0.12) && !bill.won?.includes(item.id);
  const groups = world.ai.map(item => ({ id: item.id, name: item.name, seats: seatsIn(world, item.id), yes: side(item) })).filter(item => item.seats > 0);
  return { votes: seatsIn(world, seat) + groups.filter(item => item.yes).reduce((sum, item) => sum + item.seats, 0), total, groups };
}
export const enacting = world => (world.laws ?? []).filter(item => item.act && item.act.done < LAW_RULES.enact);
const governs = (world, seat) => (world.endless?.executive?.seat ?? world.govt?.formed?.seat ?? null) === seat;
// Why a move on a law cannot be made now (null: it can)
export function lawBlock(world, seat, step) {
  if (!LAW_OPS[step?.op]) return 'Intervento sulla legge non valido.';
  if (step.op === 'segui') { const law = enacting(world).find(item => item.id === step.id && item.seat === seat); return !law ? 'Questa legge non è in attuazione.' : law.act.followed ? 'Ne segui già l’attuazione.' : null; }
  const bill = (world.bills ?? []).find(item => item.id === step.id); if (!bill) return 'Il testo non è più in commissione.';
  if (step.op === 'accogli') return bill.seat !== seat ? 'Solo chi ha presentato il testo può accogliere un emendamento.' : openToAmend(world, bill).some(item => item.id === step.group) ? null : 'Questo gruppo non ha un emendamento da accogliere.';
  if (bill.seat === seat) return 'Il testo è tuo: puoi accogliere gli emendamenti degli altri.';
  if (!(seatsIn(world, seat) > 0)) return 'Senza seggi non si presentano emendamenti.';
  return bill.foe ? 'Hai già presentato un emendamento a questo testo.' : null;
}

// ---------- the close of the week ----------
const passed = count => count.votes > count.total / 2;
function vote(world, week, report, gain, bill) {
  const seat = bill.seat, party = world.parties[seat], count = billSupport(world, seat, bill), ok = passed(count), own = party.priorities.includes(bill.theme), missing = Math.floor(count.total / 2) + 1 - count.votes, slow = committeeOpen(world);
  if (!ok && slow && !bill.back && missing <= Math.ceil(count.total * LAW_RULES.again) && nationalWeek(week) - week > LAW_RULES.committee) {
    bill.back = true; bill.vote = week + LAW_RULES.committee;
    report.public.push({ kind: 'legge', seat, text: `«${bill.label}» non passa per ${missing} voti e torna in commissione: nuovo voto alla settimana ${bill.vote}.` });
    report.private[seat].push(`«${bill.label}» torna in commissione: mancavano ${missing} voti. Accogli un emendamento o incontra un gruppo prima della settimana ${bill.vote}.`); return false;
  }
  const worth = bill.weak ? 0.5 : 1;
  if (ok) {
    gain(party, 'reputation', (own ? 2 : 1.4) * worth); gain(party, 'influence', 1);
    if (!slow) { gain(party, 'consensus', 0.8); party.heat.push({ territories: world.territories.map(item => item.id), bonus: own ? 0.03 : 0.02, until: week + 4 }); }
  } else { party.stats.reputation = clamp(party.stats.reputation - 0.8); if (own) gain(party, 'notoriety', 0.4); }
  world.laws = [...(world.laws ?? []), { seat, id: bill.id, label: bill.label, theme: bill.theme, week, votes: count.votes, total: count.total, passed: ok, ...(bill.won?.length ? { won: bill.won } : {}), ...(bill.weak ? { weak: true } : {}), ...(ok && slow ? { act: { done: 0, whole: 0, followed: false } } : {}) }].slice(-BILL_RULES.kept);
  report.public.push({ kind: 'legge', seat, text: `${party.name} porta in Assemblea «${bill.label}»: ${count.votes} voti favorevoli su ${count.total}, ${ok ? 'è legge' : 'respinta'}.` });
  report.private[seat].push(`Proposta di legge «${bill.label}»: ${ok ? `approvata con ${count.votes} voti. Crescono reputazione e influenza.${slow ? ' Gli effetti arrivano con l’attuazione, in quattro settimane.' : ''}` : `respinta, ${count.votes} voti su ${count.total}. ${count.groups.filter(item => !item.yes).sort((a, b) => b.seats - a.seats)[0]?.name ?? 'L’opposizione'} ha votato contro.`}`);
  return true;
}
// `applied`: what is left to pay, `whole`: the week as it was lived; `gain(party, stat, amount)`: how the engine moves a statistic
export function settleLaws(world, week, applied, whole, report, gain) {
  if (world.bills?.length && world.electionWeek === week) { for (const item of world.bills) report.public.push({ kind: 'legge', seat: item.seat, text: `«${item.label}» decade: la legislatura è finita prima del voto.` }); world.bills = []; }
  // the moves on the texts already there, before the new ones: nobody amends what they have not read
  for (const seat of SEATS) {
    const step = whole[seat].law; if (!step) continue;
    if (applied[seat].law) world.parties[seat].res.capital -= LAW_OPS[step.op].capital;
    if (lawBlock(world, seat, step)) continue;
    const party = world.parties[seat], bill = (world.bills ?? []).find(item => item.id === step.id);
    if (step.op === 'segui') { enacting(world).find(item => item.id === step.id && item.seat === seat).act.followed = true; report.private[seat].push('Segui l’attuazione della legge: i decreti non restano fermi.'); continue; }
    if (step.op === 'accogli') { const name = world.ai.find(item => item.id === step.group).name; Object.assign(bill, withAmendment(world, bill, step.group)); report.public.push({ kind: 'legge', seat, text: `Commissione: «${bill.label}» accoglie un emendamento di ${name}.` }); continue; }
    const count = amendSupport(world, seat, bill), ok = passed(count); bill.foe = { week, votes: count.votes, total: count.total, passed: ok };
    if (ok) { bill.weak = true; bill.lean = r2(bill.lean + ((party.lean ?? 0) - bill.lean) * LAW_RULES.amend.pull); gain(party, 'influence', 0.8); gain(party, 'notoriety', 0.5); } else gain(party, 'notoriety', 0.3);
    report.public.push({ kind: 'legge', seat, text: `Commissione: l’emendamento di ${party.name} a «${bill.label}» ${ok ? 'passa e ne riduce la portata' : 'è respinto'} (${count.votes} voti su ${count.total}).` });
  }
  if (world.bills?.length) world.bills = world.bills.filter(item => item.vote > week || !vote(world, week, report, gain, item));
  for (const seat of [...SEATS].sort((a, b) => seatsIn(world, b) - seatsIn(world, a))) {   // (the same text from both in the same week: the larger group comes first)
    const text = billOf(whole[seat].bill); if (!text || !billsOpen(world)) continue;
    const party = world.parties[seat];
    if (applied[seat].bill) party.res.capital -= BILL_RULES.capital;
    if (!committeeOpen(world)) { vote(world, week, report, gain, { ...text, seat }); continue; }
    if ((world.bills ?? []).some(item => item.id === text.id)) { party.res.capital += BILL_RULES.capital; report.private[seat].push(`«${text.label}»: l’altro partito ha depositato lo stesso testo per primo. Il capitale speso ti è restituito.`); continue; }
    world.bills = [...(world.bills ?? []), { id: text.id, seat, label: text.label, theme: text.theme, lean: text.lean, since: week, vote: week + LAW_RULES.committee, won: [], back: false }];
    report.public.push({ kind: 'legge', seat, text: `${party.name} deposita «${text.label}»: il testo va in commissione, in Aula alla settimana ${week + LAW_RULES.committee}.` });
  }
  // the implementation: a quarter of the effects every week, the first one after the vote
  for (const law of enacting(world)) {
    if (law.week === week) continue;
    const party = world.parties[law.seat], own = party.priorities.includes(law.theme), share = (law.act.followed || governs(world, law.seat) ? 1 : 0.5) * (law.weak ? 0.5 : 1);
    gain(party, 'consensus', 0.2 * share); party.heat.push({ territories: world.territories.map(item => item.id), bonus: r2((own ? 0.03 : 0.02) * share * 100) / 100, until: week + 1 });
    law.act.done++; law.act.whole = r2(law.act.whole + share / LAW_RULES.enact);
    if (law.act.done < LAW_RULES.enact) continue;
    const full = law.act.whole >= 0.75; if (full && own) gain(party, 'reputation', 0.6);
    report.public.push({ kind: 'legge', seat: law.seat, text: `«${law.label}» è ${full ? 'attuata' : 'attuata solo in parte'}.` });
    report.private[law.seat].push(`Attuazione di «${law.label}» conclusa al ${Math.round(law.act.whole * 100)}%.${full && own ? ' Era una tua priorità: promessa mantenuta.' : full ? '' : ' Senza seguirla, o senza un tuo Governo, i decreti sono rimasti indietro.'}`);
  }
}
// ---------- what a player reads and can do ----------
const PASSAGE = item => ({ id: item.id, seat: item.seat, label: item.label, theme: item.theme, since: item.since, vote: item.vote, back: item.back, weak: Boolean(item.weak), won: item.won ?? [], foe: item.foe ?? null });
export const lawsView = world => ({ ...(world.laws?.length ? { laws: world.laws } : {}), ...(world.bills?.length ? { bills: world.bills.map(item => ({ ...PASSAGE(item), support: billSupport(world, item.seat, item) })) } : {}) });
export function billOptions(world, seat) {
  const closed = billBlock(world, seat);
  return { blocked: closed, cost: { ap: BILL_RULES.ap, capital: BILL_RULES.capital }, committee: committeeOpen(world) ? LAW_RULES.committee : 0, list: closed ? [] : BILLS.map(item => { const blocked = billBlock(world, seat, item.id); return { id: item.id, label: item.label, theme: item.theme, blocked, ...(blocked ? {} : billSupport(world, seat, item)) }; }),
    moves: committeeOpen(world) ? [
      ...(world.bills ?? []).flatMap(bill => bill.seat === seat
        ? openToAmend(world, bill).map(group => { const next = billSupport(world, seat, withAmendment(world, bill, group.id)); return { op: 'accogli', id: bill.id, group: group.id, name: group.name, votes: next.votes, total: next.total, cost: { ap: LAW_RULES.accept.ap, capital: LAW_RULES.accept.capital } }; }).sort((a, b) => b.votes - a.votes)
        : lawBlock(world, seat, { op: 'emenda', id: bill.id }) ? [] : [{ op: 'emenda', id: bill.id, ...(({ votes, total }) => ({ votes, total }))(amendSupport(world, seat, bill)), cost: { ap: LAW_RULES.amend.ap, capital: LAW_RULES.amend.capital } }]),
      ...enacting(world).filter(law => law.seat === seat && !law.act.followed && !governs(world, seat)).map(law => ({ op: 'segui', id: law.id, cost: { ap: LAW_RULES.follow.ap } }))
    ] : [], enacting: enacting(world).map(law => ({ id: law.id, seat: law.seat, label: law.label, theme: law.theme, done: law.act.done, of: LAW_RULES.enact, whole: law.act.whole, followed: law.act.followed, governed: governs(world, law.seat) })) };
}
