// THE DEBATE BETWEEN TWO PLAYERS. PURE: the server holds the state and calls these functions; the page only draws them. Five phases, each answered by both without seeing the other's choice; what one says
// is weighed on what he really is in his career (position of the party, programme, record, reputation, promises kept or betrayed) and on what the other one said. A good debate moves credibility, coverage
// and popularity a little: it never decides a match.
import { DEBATE_TOPICS } from './simulation/campaign-rules.js?v=20261224-12';
export { DEBATE_TOPICS };
const AREA = Object.freeze({ lavoro: ['economia', 'lavoro', 'impresa'], servizi: ['welfare', 'sociale', 'territorio'], ambiente: ['ambiente', 'energia'], istituzioni: ['istituzioni', 'riforme', 'giustizia'], sanita: ['sanita', 'welfare'], sicurezza: ['sicurezza', 'giustizia'], scuola: ['scuola', 'istruzione', 'sapere'], casa: ['casa', 'welfare'], europa: ['europa', 'esteri'], tasse: ['fisco', 'economia', 'conti'], immigrazione: ['immigrazione', 'sicurezza'] });
const choice = (id, label, text, fit) => Object.freeze({ id, label, text, fit });
// `fit`: what the choice leans on. dati = record, programma = programme, esperienza = offices, valori = party, coraggio = popularity, onesta = promises
export const PHASES = Object.freeze([
  { id: 'presentazione', label: 'Presentazione', ask: 'Come apri il confronto?', choices: [
    choice('risultati', 'Parto dai risultati', 'Racconti quello che hai già fatto su questo tema.', 'dati'), choice('visione', 'Parto dalla visione', 'Spieghi il Paese che vuoi, senza numeri.', 'valori'),
    choice('proposta', 'Parto da una proposta', 'Presenti subito una misura del tuo programma.', 'programma'), choice('persone', 'Parto dalle persone', 'Apri con una storia raccolta sul territorio.', 'coraggio')] },
  { id: 'argomentazione', label: 'Argomentazione', ask: 'Su che cosa reggi la tua posizione?', choices: [
    choice('dati', 'I dati', 'Porti cifre e fonti: funziona se hai risultati da mostrare.', 'dati'), choice('programma', 'Il programma', 'Colleghi il tema agli impegni presi.', 'programma'),
    choice('esperienza', 'L’esperienza', 'Citi quello che hai imparato negli incarichi.', 'esperienza'), choice('principi', 'I principi', 'Difendi la linea del partito.', 'valori')] },
  { id: 'domanda', label: 'Domanda', ask: 'Che cosa chiedi all’avversario?', choices: [
    choice('coerenza', 'Una sua contraddizione', 'Chiedi conto di una promessa non mantenuta.', 'onesta'), choice('coperture', 'Le coperture', 'Chiedi dove trova i soldi.', 'programma'),
    choice('bilancio', 'Il suo bilancio', 'Chiedi che cosa ha ottenuto davvero.', 'dati'), choice('impegno', 'Un impegno preciso', 'Chiedi una data e una firma.', 'esperienza')] },
  { id: 'replica', label: 'Replica', ask: 'Come rispondi alla domanda?', choices: [
    choice('fatti', 'Rispondo con i fatti', 'Entri nel merito, punto per punto.', 'dati'), choice('ammetto', 'Ammetto e correggo', 'Riconosci un limite e dici come rimedi.', 'onesta'),
    choice('rilancio', 'Rilancio', 'Rispondi e porti il discorso sul tuo terreno.', 'coraggio'), choice('evito', 'Cambio argomento', 'Eviti la domanda: rischioso davanti al pubblico.', 'niente')] },
  { id: 'conclusione', label: 'Conclusione', ask: 'Come chiudi?', choices: [
    choice('appello', 'Un appello al voto', 'Parli a chi è ancora indeciso.', 'coraggio'), choice('sintesi', 'Una sintesi', 'Rimetti in fila gli argomenti.', 'programma'),
    choice('impegno', 'Un impegno', 'Prendi un impegno verificabile.', 'onesta'), choice('mano', 'Una mano tesa', 'Riconosci un punto all’avversario.', 'esperienza')] }
]);
export const choiceOf = (phase, id) => PHASES[phase]?.choices.find(item => item.id === id) ?? null;
// what each reply is worth against each question
const AGAINST = Object.freeze({ coerenza: { fatti: 0, ammetto: 5, rilancio: -2, evito: -7 }, coperture: { fatti: 4, ammetto: 1, rilancio: 0, evito: -6 }, bilancio: { fatti: 4, ammetto: 2, rilancio: 1, evito: -6 }, impegno: { fatti: 2, ammetto: 1, rilancio: 2, evito: -5 } });
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const bend = value => (Number(value) || 0) / 100;
export function strengthOf(card, topic) {
  const areas = AREA[topic] ?? [topic], s = card.stats ?? {}, covered = (card.program ?? []).some(item => areas.some(area => String(item).toLowerCase().includes(area)));
  return {
    dati: clamp(2 + (card.laws ?? 0) * 1.2 + (card.objectives ?? 0) * 0.35 + (card.wins ?? 0), 0, 10), programma: clamp((covered ? 7 : 3) + (card.promises ?? 0) * 0.6, 0, 10), esperienza: clamp((card.office?.value ?? 0) / 14 + bend(s.experience) * 4, 0, 10),
    valori: clamp(3 + (card.poll ?? 0) / 6 + (card.partyRank ?? 0) * 0.6, 0, 10), coraggio: clamp(bend(s.popularity) * 10, 0, 10), onesta: clamp(5 + (card.promises ?? 0) * 0.8 - (card.broken ?? 0) * 1.8 - (card.scandals ?? 0) * 1.5, 0, 10), niente: 0, covered
  };
}
// The points of one phase for both: { A: { points, why }, B: … }. A missing answer is silence: it is worth little, never a disaster (the network may have failed).
export function judgePhase({ phase, topic, cards, answers, past = [], roll }) {
  const out = {}, seats = Object.keys(cards);
  for (const seat of seats) {
    const other = seats.find(item => item !== seat), pick = choiceOf(phase, answers[seat]), power = strengthOf(cards[seat], topic), why = [];
    if (!pick) { out[seat] = { points: 3, why: ['Nessuna risposta in tempo: ha parlato il conduttore.'], choice: null }; continue; }
    let points = 4 + power[pick.fit] * 0.9 + bend(cards[seat].stats?.reputation) * 3;
    why.push(power[pick.fit] >= 6 ? 'Argomento sostenuto dalla tua carriera.' : power[pick.fit] <= 3 ? 'Argomento con poche basi nella tua carriera.' : 'Argomento credibile.');
    if (past.filter(item => choiceOf(item.phase, item.answers?.[seat])?.fit === pick.fit).length >= 2) { points -= 2.5; why.push('Hai insistito troppo sullo stesso tasto.'); }
    if (PHASES[phase].id === 'domanda') { const theirs = strengthOf(cards[other], topic); const hit = 10 - theirs[pick.fit]; points += hit * 0.35; if (hit >= 7) why.push('La domanda tocca un punto debole.'); }
    if (PHASES[phase].id === 'replica') { const asked = past.find(item => PHASES[item.phase].id === 'domanda')?.answers?.[other], swing = AGAINST[asked]?.[pick.id] ?? 0; points += swing; if (swing >= 4) why.push('Replica giusta per quella domanda.'); if (swing <= -4) why.push('Il pubblico ha notato che non hai risposto.'); }
    points += (roll() - 0.5) * 2;
    out[seat] = { points: Math.round(clamp(points, 0, 18) * 10) / 10, why, choice: pick.id };
  }
  return out;
}
export function concludeDebate(rounds, seats) {
  const totals = Object.fromEntries(seats.map(seat => [seat, Math.round(rounds.reduce((sum, item) => sum + (item.result[seat]?.points ?? 0), 0) * 10) / 10]));
  const gap = totals[seats[0]] - totals[seats[1]], winner = Math.abs(gap) < 3 ? null : gap > 0 ? seats[0] : seats[1], size = clamp(Math.abs(gap) / 20, 0, 1);
  const effects = Object.fromEntries(seats.map(seat => {
    const won = winner === seat, lost = winner && !won, silent = rounds.filter(item => !item.result[seat]?.choice).length;
    return [seat, { stats: { notoriety: silent >= 4 ? 0 : 0.8, reputation: won ? 0.6 + size * 1.2 : lost ? -(0.3 + size * 0.7) : 0.3, popularity: won ? 0.4 + size : lost ? -(0.2 + size * 0.5) : 0.2 }, support: won ? 0.2 : 0, title: won ? 'Dibattito vinto' : lost ? 'Dibattito perso' : 'Dibattito in equilibrio', tone: won ? 'good' : lost ? 'bad' : 'neutral' }];
  }));
  return { totals, winner, effects };
}
