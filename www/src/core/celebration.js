// A real win (an election that gives the player a seat or an office, a party congress won) is marked once, discreetly, and never twice. The mark waits in the game
// (`game.celebrations.pending`) until the player sees it; seeing it (or dismissing it) moves it to `seen`, so a redraw, a reload or a saved game never brings it back.
// A defeat, a seat lost or a result that is not a win never creates one. Nothing here moves any number of the simulation.
const SEEN_LIMIT = 60;

export function celebrate(game, { id, kind, title, body = '', date = null }) {
  if (!game || !id) return false;
  const box = game.celebrations ??= { pending: null, seen: [] };
  if (!Array.isArray(box.seen)) box.seen = [];
  if (box.seen.includes(id) || box.pending?.id === id) return false;
  box.pending = { id, kind, title, body, date };
  return true;
}
export function dismissCelebration(game, id) {
  const box = game?.celebrations;
  if (!box?.pending || (id && box.pending.id !== id)) return false;
  box.seen = [...(box.seen ?? []), box.pending.id].slice(-SEEN_LIMIT);
  box.pending = null;
  return true;
}
export const pendingCelebration = game => game?.celebrations?.pending ?? null;

// An election that is a real win for the player: elected (a seat or an office) with an outcome that is good, not a defeat softened by a consolation seat.
export function electionWin(result, outcome) {
  return Boolean(result?.personalMandate) && outcome?.tone === 'good';
}

// ---------- the official outcome of a vote or of a congress ----------
// Besides the discreet mark of a win, every official result — an election, a party congress — is told once in a card at the centre of the page: what happened, the percentage, the position, the mandate won
// or missed (election) or the winning line, the share of the delegates and the margin (congress). It does not block the game, it is closed by the player (or Escape), and it is never shown twice: its id joins
// the same `seen` list of the celebrations, so a redraw, a save or a reload does not bring it back. Nothing here moves any number of the simulation.
// `verdict` says WHICH result it was (VERDICTS below: the scene of ui/outcome-scene.js depends on it) and `data` holds the figures of the scene, the ones of the engine: { rows: [{ label, value, mine }], unit } or { yes, no, needed, total, quorum }.
// kind 'elezione' | 'congresso' | 'primarie' | 'parlamento' | 'governo' | 'referendum' | 'territorio' | 'sfida'; tone 'win' (a real victory) | 'partial' (a seat that is not a victory, a result in between) | 'loss'.
export function announceOutcome(game, { id, kind, tone, title, headline, lines = [], date = null, celebrationId = null, verdict = null, data = null }) {
  if (!game || !id) return false;
  const box = game.celebrations ??= { pending: null, seen: [] };
  if (!Array.isArray(box.seen)) box.seen = [];
  const queue = box.outcomeQueue ??= [];
  if (box.seen.includes(id) || box.outcome?.id === id || queue.some(item => item.id === id)) return false;
  const card = { id, kind, tone, title, headline, lines, date, celebrationId, verdict: VERDICTS[verdict] ? verdict : TONE_VERDICT[tone] ?? 'vittoria-parziale', data };
  // one card at a time: a second result (a congress the same week as a vote) waits its turn instead of replacing the first
  if (box.outcome) queue.push(card); else box.outcome = card;
  // who lets months pass without looking does not find a pile: the oldest of the queue count as seen (the diary keeps every result)
  while (queue.length > QUEUE_LIMIT) box.seen = [...box.seen, queue.shift().id].slice(-SEEN_LIMIT);
  return true;
}
export function dismissOutcome(game, id) {
  const box = game?.celebrations;
  if (!box?.outcome || (id && box.outcome.id !== id)) return false;
  box.seen = [...(box.seen ?? []), box.outcome.id].slice(-SEEN_LIMIT);
  // the discreet mark of the same result goes with it: one result, one notice
  if (box.outcome.celebrationId && box.pending?.id === box.outcome.celebrationId) { box.seen = [...box.seen, box.pending.id].slice(-SEEN_LIMIT); box.pending = null; }
  box.outcome = (box.outcomeQueue ?? []).shift() ?? null;
  return true;
}
export const pendingOutcome = game => game?.celebrations?.outcome ?? null;
// The kind of result of an election, told without exaggeration: a win is a win only when the mandate comes with a good outcome.
export function electionTone(result, outcome) {
  if (electionWin(result, outcome)) return 'win';
  return result?.personalMandate ? 'partial' : 'loss';
}
// The results the game tells apart, with the word written on the card.
export const VERDICTS = Object.freeze({ 'vittoria-piena': 'Vittoria', 'vittoria-parziale': 'Vittoria parziale', pareggio: 'Parità', sconfitta: 'Sconfitta', 'mancata-elezione': 'Mancata elezione', 'perdita-maggioranza': 'Maggioranza persa', sfiducia: 'Sfiducia', fiducia: 'Fiducia ottenuta', approvazione: 'Approvazione', bocciatura: 'Bocciatura', neutro: 'Esito' });
const TONE_VERDICT = Object.freeze({ win: 'vittoria-piena', partial: 'vittoria-parziale', loss: 'sconfitta' }), QUEUE_LIMIT = 3;
// a seat missed on a list that did win some is not the defeat of the list; two first places with the same share are a draw
const MISSED = new Set(['primo-non-eletto', 'non-eletto', 'posizione-lista']);
export function electionVerdict(result, outcome, rows = []) {
  const tone = electionTone(result, outcome);
  const own = rows.find(row => row.mine), first = Math.max(0, ...rows.filter(row => !row.mine).map(row => row.value));
  // a seat taken with the list behind others is a success, not the victory of the vote
  if (tone === 'win') return own && first > own.value && !/^(vittoria|ballottaggio-vinto)/.test(outcome?.code ?? '') ? 'vittoria-parziale' : 'vittoria-piena'; if (tone === 'partial') return 'vittoria-parziale';
  if (MISSED.has(outcome?.code)) return 'mancata-elezione';
  const mine = rows.find(row => row.mine), best = Math.max(0, ...rows.filter(row => !row.mine).map(row => row.value));
  return mine && best > 0 && mine.value === best && outcome?.code !== 'escluso' ? 'pareggio' : 'sconfitta';
}
// a vote of an assembly: who won, by how much, and what a tie means (the proposal does not pass)
export const voteVerdict = ({ confidence = false, passed, yes, no }) => (confidence ? (passed ? 'fiducia' : 'sfiducia') : passed ? 'approvazione' : Number.isFinite(no) && yes === no ? 'pareggio' : 'bocciatura');
