// MULTIPLAYER — the decisive facts of a match told with the scenes of the career (ui/outcome-scene.js): the vote, the law in the assembly, the confidence, the end. The figures are the ones of the server; a scene plays once for each fact on this
// device and then stays still (a redraw, another page or a new visit never start it again), and follows «Animazioni delle scene».
import { outcomeArt } from './outcome-scene.js?v=20261224-11';
import { esc } from './sections-kit.js?v=20261224-11';
const KEY = 'politicando.mp.scene';
// the scene on its way: a redraw in the meantime (a portrait that arrives, the clock) goes on from the same instant instead of cutting it or starting again
const LENGTH = 2200; let playing = null;
function fresh(id) {
  if (playing?.id === id) return performance.now() - playing.at < LENGTH;
  try { const seen = JSON.parse(localStorage.getItem(KEY) || '[]'); if (seen.includes(id)) return false; localStorage.setItem(KEY, JSON.stringify([...seen, id].slice(-40))); } catch { return false; }
  playing = { id, at: performance.now() }; return true;
}
export function resumeScene(root) { const at = playing ? performance.now() - playing.at : 0; if (at > 60 && at < LENGTH) for (const a of root.querySelector('.mp-moment-art.is-fresh')?.getAnimations?.({ subtree: true }) ?? []) a.currentTime = at; }
const pct = value => `${String(Math.round(value * 10) / 10).replace('.', ',')}%`;
const nameOf = (g, id) => g.parties[id]?.abbr ?? g.ai.find(item => item.id === id)?.abbr ?? id;
const votes = (g, me, national) => ({ unit: '%', rows: Object.entries(national).sort((a, b) => b[1] - a[1]).filter(([id], at) => at < 4 || id === me).slice(0, 5).map(([id, value]) => ({ label: nameOf(g, id), value, mine: id === me })).filter((row, at, all) => all.length < 5 || row.mine || at < 3) });
function factOf(m) {
  const g = m.game, last = g.week - 1, e = g.election, f = g.govt?.formed, law = (g.laws ?? []).filter(item => item.seat === m.me && item.week === last).at(-1);
  if (f?.week === last && f.total) { const mine = f.seat === m.me; return { id: `fiducia-${last}`, tone: mine ? 'win' : 'loss', verdict: 'fiducia', kicker: 'VOTO DI FIDUCIA', title: mine ? 'Il Governo è il tuo' : `Nasce il Governo di ${g.parties[f.seat]?.name ?? 'un altro partito'}`, text: `${f.votes} voti a favore su ${f.total}.`, data: { yes: f.votes, no: f.total - f.votes, total: f.total, needed: g.govt.need } }; }
  if (e?.week === last) { const order = Object.entries(e.national).sort((a, b) => b[1] - a[1]), at = order.findIndex(([id]) => id === m.me) + 1; return { id: `voto-${last}`, tone: at === 1 ? 'win' : 'partial', verdict: at === 1 ? 'vittoria-piena' : 'risultato', kicker: 'IL VOTO', title: at === 1 ? 'Sei il primo partito' : `Sei il ${at}° partito`, text: `${pct(e.national[m.me] ?? 0)} dei voti e ${e.seats[m.me] ?? 0} seggi.`, data: votes(g, m.me, e.national) }; }
  if (law) return { id: `legge-${last}-${law.id}`, tone: law.passed ? 'win' : 'loss', verdict: law.passed ? 'approvazione' : 'bocciatura', kicker: 'IN AULA', title: law.passed ? 'La tua proposta è legge' : 'La tua proposta è respinta', text: `«${law.label}»: ${law.votes} voti a favore su ${law.total}.`, data: { yes: law.votes, no: law.total - law.votes, total: law.total, needed: Math.floor(law.total / 2) + 1 } };
  return null;
}
const figure = (fact, isNew) => `<div class="mp-moment-art${isNew ? ' is-fresh' : ''}"><div class="oc-scene">${outcomeArt({ kind: 'partita', ...fact })}</div></div>`;
// at the head of the week that follows the fact
export function momentScene(m) {
  const fact = m.game && m.status === 'running' ? factOf(m) : null; if (!fact) return '';
  return `<section class="sx-card mp-moment tone-${fact.tone === 'win' ? 'good' : fact.tone === 'loss' ? 'bad' : 'neutral'}" data-mp-moment="${esc(fact.verdict)}">${figure(fact, fresh(`${m.id}-${fact.id}`))}<div><span class="section-kicker">${esc(fact.kicker)}</span><h3>${esc(fact.title)}</h3><p>${esc(fact.text)}</p></div></section>`;
}
// the last picture of the match: the vote when there was one, otherwise the two paths side by side
export function finalScene(m, won) {
  const g = m.game, r = m.result, two = r?.compare?.metrics ?? null, draw = r?.winner && !r.winner.seat; if (r?.winner?.reason === 'annullata') return '';
  const share = seat => two?.[seat]?.share ?? r?.tracks?.[seat]?.history?.at(-1)?.share;
  const data = r?.kind === 'tracks' ? (share('A') == null || share('B') == null ? null : { unit: '%', rows: ['A', 'B'].map(seat => ({ label: m.players.find(p => p.seat === seat)?.abbr ?? seat, value: share(seat), mine: seat === 'A' })) }) : g?.election ? votes(g, m.me, g.election.national) : null;
  if (!data) return ''; if (r?.kind === 'tracks' && m.config.game === 'corsa') { data.rows[0].label = 'Tu'; data.rows[1].label = 'Avversario'; }
  return figure({ tone: draw ? 'partial' : won ? 'win' : 'loss', verdict: draw ? 'pareggio' : won ? 'vittoria-piena' : 'sconfitta', data }, fresh(`${m.id}-fine`));
}
