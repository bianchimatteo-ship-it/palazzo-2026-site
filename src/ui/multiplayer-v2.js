// MULTIPLAYER 2.0 — what every screen of the second version says in the same words: the terms of a match, how the winner is decided, the final screen with the reason of the result, the rankings (season and world)
// and the competitive profile. The browser draws what the server says: progress, weeks, values and reasons all come from the Worker (worker-mp-tracks.js); nothing here computes a result.
import { esc, euro, num, badge, shareButton } from './sections-kit.js?v=20261225-3';
import { finalScene } from './mp-scene.js?v=20261225-3';
import { chestSvg } from './prize-art.js?v=20261225-3';
import { seasonFunds } from '../data/chests.js?v=20261225-3';
import { localeOf } from '../core/i18n.js?v=20261225-3';

const DECIDING = ['il valore dell’obiettivo', 'i voti (quota nazionale)', 'i seggi', 'la reputazione', 'il sorteggio deterministico'];
export const isRace = m => Boolean(m?.race);
export const gameOf = (config, rules) => rules?.v2?.games?.find(item => item.id === config?.game) ?? null;
export const formatOf = (config, rules) => rules?.v2?.formats?.find(item => item.id === config?.format) ?? null;
// «Partito contro partito · Asincrona»
export const modeLine = (config, rules) => config?.game ? `${gameOf(config, rules)?.label ?? ''} · ${formatOf(config, rules)?.label ?? ''}` : '';
export const modeChips = (config, rules) => config?.game ? `<span class="mp-chip dim">${esc(gameOf(config, rules)?.label ?? '')}</span><span class="mp-chip dim">${esc(formatOf(config, rules)?.label ?? '')}</span>` : '';
export const hoursLabel = h => h < 24 ? `${h} ore` : h === 24 ? '1 giorno' : `${h / 24} giorni`;
export const secondsLabel = s => s < 60 ? `${s} secondi` : s % 60 === 0 ? `${s / 60} ${s === 60 ? 'minuto' : 'minuti'}` : `${Math.floor(s / 60)} min ${s % 60} s`;
// the time since an ISO date, in plain words
export function ago(iso, now = Date.now()) {
  if (!iso) return null;
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 90) return 'pochi secondi fa';
  const m = Math.round(s / 60); if (m < 60) return `${m} minuti fa`;
  const h = Math.round(m / 60); if (h < 36) return h === 1 ? '1 ora fa' : `${h} ore fa`;
  const d = Math.round(h / 24); return d === 1 ? '1 giorno fa' : `${d} giorni fa`;
}

// ---------- the terms of a match, in words ----------
export const facts = rows => `<dl class="hqc-facts mp-facts">${rows.filter(Boolean).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v ?? '—')}</dd></div>`).join('')}</dl>`;
export const goalOf = (config, rules) => rules.objectives.find(item => item.id === (config.objective ?? (config.game === 'corsa' ? rules.v2.corsaObjective : rules.v2.partitoObjective))) ?? null;
// Two different times, never mixed: the GAME weeks and the REAL time each of them may take. `clock` says what the server counts: a clock for every week (the rule of today) or one date for the whole match (the
// matches created before it). A choice still in the wizard has no `clock`: it is the rule of today.
export const turnClock = config => config.format === 'async' && (config.clock ?? (config.v ? 'match' : 'turn')) === 'turn';
// A match without a last week: the config of the server carries `endless`, a choice still in the wizard only `weeks: 0`. The word is one everywhere.
export const isEndless = config => Boolean(config && config.format !== 'live' && (config.endless || (config.game && Number(config.weeks) === 0)));
export const lengthOf = (config, rules) => isEndless(config) ? 'illimitata' : `${rules ? weeksOf(config, rules) : config.weeks} settimane`;
export const weeksOf = (config, rules) => config.format === 'live' ? rules.v2.liveWeeks?.[config.game] ?? config.weeks : config.weeks;
// sixty days of real time at most for a match between two people; the matches created before this rule carry no `maxDays` and keep theirs (duel-rules.js, MATCH_MAX_DAYS)
const MATCH_DAYS = 60, capped = config => config.format !== 'live' && Boolean(config.maxDays || !config.v);
export function longestOf(config, rules) {
  if (isEndless(config)) return capped(config) ? `${MATCH_DAYS} giorni: prima, quando lo decidete insieme` : 'nessuna: finisce quando lo decidete insieme';
  const weeks = weeksOf(config, rules);
  if (config.format === 'live') return `${Math.ceil(weeks * (config.liveSeconds ?? 90) / 60)} minuti (${weeks} × ${config.liveSeconds ?? 90} secondi)`;
  const days = (config.asyncHours ?? 72) / 24;
  return capped(config) && weeks * days > MATCH_DAYS ? `${MATCH_DAYS} giorni in tutto, anche se restano settimane` : `${weeks * days} giorni (${weeks} × ${days})`;
}
// ONE function for the host (his choices), the guest (what the server says), the room, the search and the rematch: everybody always reads the same thing
export function termsOf(config, rules) {
  const live = config.format === 'live', endless = isEndless(config);
  return [
    ['Modalità', gameOf(config, rules)?.label ?? 'Partita a turni'],
    ['Traguardo', endless ? 'Il bilancio migliore quando vi fermate' : goalOf(config, rules)?.label ?? '—'],
    ['Formato', formatOf(config, rules)?.label ?? 'A turni'],
    ['Settimane di gioco', endless ? 'Illimitate: nessuna settimana finale' : `${weeksOf(config, rules)} settimane`],
    endless ? ['Elezioni politiche', `ogni ${rules.v2.endless?.term ?? 20} settimane di gioco`] : null,
    live ? ['Tempo massimo per turno', secondsLabel(config.liveSeconds ?? 90)] : turnClock(config) ? ['Tempo massimo per turno', `${hoursLabel(config.asyncHours ?? 72)} per ogni settimana`] : config.asyncHours ? ['Scadenza della partita', hoursLabel(config.asyncHours)] : ['Tempo massimo per turno', hoursLabel(config.turnHours ?? 24)],
    endless ? ['Come finisce', capped(config) ? 'Di comune accordo, o dopo 60 giorni di tempo reale, con il bilancio delle due carriere' : 'Di comune accordo, con il bilancio delle due carriere'] : live || turnClock(config) ? ['Durata reale massima', longestOf(config, rules)] : null,
    ['Classifica', config.rules?.ranked ?? config.ranked ? 'Competitiva: conta per la classifica' : 'Amichevole: non conta per la classifica']
  ].filter(Boolean);
}
// how the winner is decided, in words (also shown at the end)
export function criteriaBlock(config, rules = null) {
  if (isEndless(config)) return `<ol class="mp-tie-order"><li>Non c’è una settimana finale e nessuno vince per il calendario: raggiungere un traguardo entra nel bilancio, non chiude la partita.</li><li>Si chiude quando uno di voi lo propone e l’altro accetta. Chi salta due turni di fila, o lascia, perde come nelle altre partite.</li><li>Il bilancio confronta, nell’ordine: ${(rules?.v2?.endless?.criteria ?? []).map(text => esc(text.toLowerCase())).join(', ')}. A parità su tutto è pareggio.</li><li>Non conta per la classifica: la classifica confronta partite che finiscono.</li></ol>`;
  const corsa = config.game === 'corsa';
  return `<ol class="mp-tie-order"><li>${corsa ? 'Vince subito chi forma davvero il Governo e ottiene la fiducia: i seggi da soli non bastano.' : 'Vince subito chi raggiunge per primo il traguardo: più seggi di tutti alle elezioni.'}</li><li>Se nessuno ci riesce entro la fine, si confrontano i due percorsi alla stessa settimana, la più avanzata che entrambi hanno giocato.</li><li>Criteri, nell’ordine: valore del traguardo, voti, seggi, reputazione; a parità assoluta decide un sorteggio dal seme della partita, pubblicato alla fine.</li><li>Le settimane giocate non decidono mai da sole: chi ha giocato più settimane non vince per questo.</li></ol>`;
}
// ---------- the final screen ----------
function evolution(result, meColor, rivalColor) {
  const a = result.tracks?.A?.history ?? [], b = result.tracks?.B?.history ?? [];
  const weeks = Math.max(a.length, b.length); if (weeks < 2) return '';
  const all = [...a, ...b].map(item => item.share); const lo = Math.min(...all), hi = Math.max(...all, lo + 1);
  const x = i => 8 + i / (weeks - 1) * 284, y = v => 6 + (1 - (v - lo) / (hi - lo)) * 78;
  const line = (list, color, dash = '') => list.length > 1 ? `<polyline fill="none"${dash} stroke="${esc(color)}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${list.map((item, i) => `${x(i).toFixed(1)},${y(item.share).toFixed(1)}`).join(' ')}"/>` : '';
  return `<figure class="mp-evo"><svg viewBox="0 0 300 90" role="img" aria-label="Come è cambiata la quota nazionale dei due percorsi, settimana per settimana"><line x1="8" y1="84" x2="292" y2="84" stroke="currentColor" stroke-opacity=".25"/>${line(a, meColor)}${line(b, rivalColor, ' stroke-dasharray="5 4"')}</svg><figcaption><span><i style="background:${esc(meColor)}"></i>Tu</span><span><i style="background:${esc(rivalColor)}"></i>Avversario</span><small>quota nazionale per settimana giocata (${num(lo, 1)}% – ${num(hi, 1)}%)</small></figcaption></figure>`;
}
// the measures of the balance of a long match, in the order the server compares them (duel-endless.js ENDLESS_KEYS)
// in the race to Palazzo Chigi the two play the SAME party: only the politician tells them apart
const calledOf = p => p?.leader || p?.party;
const LONG_KEYS = ['nationals', 'weeksInGovernment', 'regions', 'share', 'seats', 'rep'];
function reasonLines(m, rules, won, me, rival) {
  const r = m.result; const w = r.winner; const c = r.compare; const lines = [];
  const name = p => r.game === 'corsa' ? calledOf(p) : p?.party, winnerName = name(w.seat === 'A' ? me : rival), loserName = name(w.seat === 'A' ? rival : me);
  if (w.reason === 'obiettivo') lines.push(`${winnerName} ha raggiunto l’obiettivo per primo, alla settimana ${w.week}${r.game === 'corsa' ? ': Governo formato e fiducia ottenuta' : ''}.`);
  else if (w.reason === 'punti') {
    lines.push(`Alla fine nessuno aveva raggiunto l’obiettivo: i due percorsi sono stati confrontati alla settimana ${c.referenceWeek}, la più avanzata giocata da entrambi.`);
    lines.push(c.deciding < 4 ? `Ha deciso ${DECIDING[c.deciding]}: ${num(c.deciding === 0 ? c.metrics[w.seat].value : c.deciding === 1 ? c.metrics[w.seat].share : c.deciding === 2 ? c.metrics[w.seat].seats : c.metrics[w.seat].rep, 1)} contro ${num(c.deciding === 0 ? c.metrics[w.seat === 'A' ? 'B' : 'A'].value : c.deciding === 1 ? c.metrics[w.seat === 'A' ? 'B' : 'A'].share : c.deciding === 2 ? c.metrics[w.seat === 'A' ? 'B' : 'A'].seats : c.metrics[w.seat === 'A' ? 'B' : 'A'].rep, 1)}.` : 'Parità assoluta su tutti i criteri: ha deciso il sorteggio deterministico dal seme della partita, che è pubblico e si può ricalcolare.');
    lines.push('Le settimane giocate non hanno pesato sul risultato.');
  } else if (w.reason === 'accordo' || w.reason === 'durata') {
    lines.push(`${w.reason === 'durata' ? 'Sono passati i 60 giorni di tempo reale di ogni partita.' : m.mode === 'ai' ? 'Hai chiuso tu la partita.' : 'Avete deciso insieme di fermarvi.'} Le due carriere sono state confrontate alla settimana ${c?.referenceWeek ?? w.week}, la più avanzata giocata da entrambi.`);
    const at = c?.deciding ?? null, value = seat => num(c.metrics[seat]?.[LONG_KEYS[at]] ?? 0, at === 3 || at === 5 ? 1 : 0);
    lines.push(at === null ? 'Il bilancio è identico su ogni voce: la partita finisce in pareggio.' : `Ha deciso: ${(rules?.v2?.endless?.criteria?.[at] ?? '').toLowerCase()}, ${value(w.seat)} contro ${value(w.seat === 'A' ? 'B' : 'A')}.`);
  } else if (w.reason === 'inattivita') lines.push(`${loserName} non ha giocato nessuna settimana entro la scadenza: vince ${winnerName}.`);
  else if (w.reason === 'forfait') lines.push(`${loserName} ha saltato due turni di seguito e perde per forfait.`);
  else if (w.reason === 'abbandono') lines.push(`${loserName} ha lasciato la partita.`);
  else if (w.reason === 'annullata') lines.push('Nessuno dei due ha giocato: la partita è annullata, senza vincitore e senza effetti sulla classifica.');
  void won; void rules;
  return lines;
}
// the balance of a career in a match without a length, and everything that happened in it
const longRows = (sum, mt) => [['Settimane giocate', String(mt.played)], ['Legislature', String(sum?.term ?? 1)], ['Elezioni politiche vinte', String(sum?.tally?.nationals ?? 0)], ['Governi formati', String(sum?.tally?.governments ?? 0)], ['Settimane al Governo', String(sum?.tally?.weeksInGovernment ?? 0)], ['Regioni conquistate', String(sum?.tally?.regions ?? 0)]];
const longStory = (sum, me) => {
  if (!sum) return '';
  const list = sum.archive ?? [], row = item => `<li><b>Settimana ${item.week}</b> <span>${esc(item.text)}</span></li>`;
  return `<section class="sx-card mp-long-story"><header class="sx-card-head"><div><span class="section-kicker">LA STORIA</span><h3>${esc(me?.party ?? 'La tua carriera')}, dall’inizio alla fine</h3></div></header>${sum.elections?.length ? `<div class="sx-table-wrap"><table class="sx-table"><thead><tr><th scope="col">Elezioni politiche</th><th scope="col">Quota</th><th scope="col">Seggi</th><th scope="col">Esito</th></tr></thead><tbody>${sum.elections.map(item => `<tr><td data-label="Elezioni politiche">Settimana ${item.week}</td><td data-label="Quota">${num(item.share?.A ?? 0, 1)}%</td><td data-label="Seggi">${num(item.seats?.A ?? 0, 0)}</td><td data-label="Esito">${item.winner === 'A' ? 'Primo partito' : 'Non primo'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mp-note">Vi siete fermati prima delle prime elezioni politiche.</p>'}<details class="mp-fold" data-mp-fold="long-story"><summary><strong>Tutti i fatti</strong><small>${list.length}</small></summary><ol class="mp-timeline mp-fold-body">${list.map(row).join('')}</ol></details></section>`;
};
// `side` draws one of the two (leader, party, figures), `actions` are the buttons of the end: both are the ones of every other final screen (mp-match.js)
export function raceResult(m, rules, sideOf, actions) {
  const r = m.result; const w = r.winner; const cancelled = w.reason === 'annullata', draw = !w.seat && !cancelled;
  const won = !cancelled && w.seat === 'A', long = r.endless ?? null;
  const me = m.players.find(p => p.seat === 'A'), rival = m.players.find(p => p.seat === 'B');
  const color = me?.color ?? '#2e6b3a', rivalColor = !rival?.color || rival.color === color ? '#c4a66a' : rival.color;
  const metric = seat => { const t = r.tracks[seat]; const last = t.history.at(-1); const ref = r.compare?.metrics?.[seat]; return { played: t.played, status: t.status, last, ref }; };
  const side = (seat, p, you) => { const mt = metric(seat), shown = mt.ref ?? mt.last; return sideOf({ p, you, winner: !cancelled && w.seat === seat, rows: long ? longRows(long[seat], mt) : [['Settimane giocate', String(mt.played)], ['Quota nazionale', shown ? `${num(shown.share, 1)}%` : '—'], ['Seggi', shown ? String(shown.seats) : '—'], ['Traguardo', mt.status === 'reached' ? 'raggiunto' : shown ? num(shown.value, 1) : '—']] }); };
  const started = m.started ? Date.parse(m.started) : null, ended = m.finished ? Date.parse(m.finished) : null;
  const real = started && ended ? Math.max(1, Math.round((ended - started) / 3600000)) : null;
  const stats = [['Settimane giocate (tu)', String(r.tracks.A.played)], ['Settimane giocate (avversario)', String(r.tracks.B.played)], ['Tempo reale', real === null ? '—' : real === 1 ? '1 ora' : real < 48 ? `${real} ore` : `${Math.round(real / 24)} giorni`], ['Formato', formatOf(m.config, rules)?.label ?? '']];
  const reasons = reasonLines(m, rules, won, me, rival);
  return `<section class="sx-card mp-final mp-race-result tone-${cancelled || draw ? 'neutral' : won ? 'good' : 'bad'}"${won && !draw ? ` data-confetti="partita-${esc(String(m.id ?? ''))}" data-confetti-once` : ''} aria-live="polite"><span class="section-kicker">${cancelled ? 'PARTITA ANNULLATA' : draw ? 'PAREGGIO' : won ? 'VITTORIA' : 'SCONFITTA'} · ${esc(gameOf(m.config, rules)?.label.toUpperCase() ?? '')}</span>
  <h2>${cancelled ? 'Nessun vincitore' : draw ? 'Due carriere alla pari' : `${esc(m.config.game === 'corsa' ? calledOf(won ? me : rival) : won ? me?.party : rival?.party)} vince la partita`}</h2>
  <ul class="mp-lines mp-reasons">${reasons.map(line => `<li>${esc(line)}</li>`).join('')}</ul>
  ${finalScene(m, won)}<div class="mp-final-sides">${side('A', me, true)}<span class="mp-duel-vs" aria-hidden="true">VS</span>${side('B', rival, false)}</div>${cancelled ? '' : `<p class="mp-share">${shareButton({ kind: 'partita', name: me?.leader ?? me?.party ?? 'Politicando 2026', avatar: me?.avatar ?? null, party: me?.party ?? null, color, headline: draw ? 'Pareggio' : won ? 'Vittoria' : 'Sconfitta', text: gameOf(m.config, rules)?.label ?? '', detail: `Contro ${calledOf(rival) ?? 'un avversario'}`, date: m.finished ?? null })}</p>`}${actions}</section>
  <div class="mp-cols"><section class="sx-card"><header class="sx-card-head"><div><span class="section-kicker">ANDAMENTO</span><h3>Come sono andati i due percorsi</h3></div></header>${evolution(r, color, rivalColor) || '<p class="mp-note">Troppe poche settimane giocate per disegnare l’andamento.</p>'}</section>
  <section class="sx-card"><header class="sx-card-head"><div><span class="section-kicker">LA PARTITA IN BREVE</span><h3>Numeri e regole</h3></div></header>${facts(stats)}<details class="mp-fold" data-mp-fold="race-how-end"><summary><strong>Come si decide la partita</strong></summary><div class="mp-fold-body">${criteriaBlock(m.config, rules)}</div></details>
  <p class="mp-note">Risultato registrato dal server: non è più modificabile.${m.seed ? ` Seme della partita (ora pubblico): ${esc(m.seed)}.` : ''}</p></section></div>${long ? longStory(long.A, me) : ''}`;
}

// ---------- rankings and the competitive profile ----------
const BADGE = { 'stagione-oro': 'Oro', 'stagione-argento': 'Argento', 'stagione-bronzo': 'Bronzo', 'stagione-dieci': 'Primi dieci' };
// the money of a place, ceiling included, comes from one function only (data/chests.js)
const CHEST_NAME = { argento: ['Cassa Argento', 'Casse Argento'], tricolore: ['Cassa Tricolore', 'Casse Tricolore'] };
const REASON = { obiettivo: 'traguardo raggiunto', punti: 'confronto alla scadenza', inattivita: 'avversario inattivo', forfait: 'forfait', abbandono: 'abbandono', accordo: 'chiusa di comune accordo', durata: 'finiti i 60 giorni', scadenza: 'scadenza' };
// `face(name, size)`: the monogram of an account (the ranking carries no avatar). The first three on the podium, everybody in the table; the row of the player only when the server says his position.
export function rankingPanels(st, rk, scope, rules, face) {
  const line = r => `${r.won} vinte · ${r.lost} perse${r.reliability != null ? ` · affidabilità ${r.reliability}%` : ''}`;
  const tabs = `<nav class="sx-tabs" role="tablist" aria-label="Quale classifica">${[['season', rk.range && scope === 'season' && rk.daysLeft != null ? `Stagione · ${rk.daysLeft} giorni` : 'Stagione'], ['world', 'Mondiale'], ['history', 'Storico classifiche']].map(([id, label]) => `<button type="button" role="tab" class="sx-tab${scope === id ? ' active' : ''}" data-mp-rk="${id}" aria-selected="${scope === id}">${label}</button>`).join('')}</nav>`;
  const top = rk.board.slice(0, 3);
  const podium = top.length === 3 ? `<ol class="mp-podium">${top.map(r => `<li class="p${r.position}${r.you ? ' you' : ''}">${face(r.username, 56)}<b>${r.position}</b><strong>${esc(r.username)}</strong><em>${r.score}</em><small>${line(r)}</small></li>`).join('')}</ol>` : '';
  const board = rk.board.length ? `${podium}<div class="sx-table-wrap"><table class="sx-table mp-board"><thead><tr><th scope="col">Posto</th><th scope="col">Giocatore</th><th scope="col">Vinte e perse</th><th scope="col">Affidabilità</th><th scope="col">Punteggio</th></tr></thead><tbody>${rk.board.map(r => `<tr class="${r.you ? 'you' : ''}"><td data-label="Posto"><b>${r.position}</b></td><td data-label="Giocatore"><span class="mp-person">${face(r.username, 32)}<strong>${esc(r.username)}${r.you ? ' (tu)' : ''}</strong></span></td><td data-label="Vinte e perse">${r.won} / ${r.lost}</td><td data-label="Affidabilità">${r.reliability != null ? `${r.reliability}%` : '—'}</td><td data-label="Punteggio"><b>${r.score}</b></td></tr>`).join('')}</tbody></table></div>` : `<div class="sx-empty-block"><p>${rk.state === 'futura' ? 'La classifica si apre con la Stagione.' : 'Ancora nessuno in classifica.'} Si entra dopo ${rk.rules.minGames} partite competitive concluse e valide.</p></div>`;
  const you = rk.you, parts = facts([['Rating', String(you.rating)], ['Attività', `+${you.activity}`], ['Affidabilità', String(you.adjustment || 0)], ['Punteggio', String(you.score)]]);
  const prizes = (rk.awards ?? []).filter(a => a.position > 0), awards = prizes.length ? `<ul class="mp-lines">${prizes.map(a => `<li><b>${esc(BADGE[a.badge] ?? a.badge)}</b> <span>${esc(a.username ?? '')}</span></li>`).join('')}</ul>` : '';
  const mine = (st.awards ?? []).filter(a => a.position > 0).map(a => `${BADGE[a.badge] ?? a.badge} (${a.season})`);
  const byGame = (st.byGame ?? []).length ? `<ul class="mp-list">${st.byGame.map(row => `<li><span><strong>${esc(row.game ? (rules.v2.games.find(g => g.id === row.game)?.label ?? row.game) : 'Prima versione')}</strong><small>${esc(row.format ? (rules.v2.formats.find(f => f.id === row.format)?.label ?? row.format) : 'a turni')}</small></span><b>${row.won} su ${row.played}</b></li>`).join('')}</ul>` : '<p class="mp-note">Nessuna partita conclusa ancora.</p>';
  const recent = (st.recent ?? []).length ? `<ul class="mp-list">${st.recent.map(row => `<li><span><strong>${esc(row.game ? (rules.v2.games.find(g => g.id === row.game)?.label ?? '') : 'Prima versione')}</strong><small>${esc([row.reason ? REASON[row.reason] ?? row.reason : '', new Date(row.at).toLocaleDateString(localeOf())].filter(Boolean).join(' · '))}</small></span>${badge(row.won ? 'Vittoria' : 'Sconfitta', row.won ? 'good' : 'bad')}</li>`).join('')}</ul>` : '';
  // the prizes of the season, with the band the player would be in today; who is out sees how many points are missing to the tenth
  const here = r => you.position >= r.from && you.position <= r.to;
  const giving = (rk.prizes ?? []).length ? `<ol class="mp-prize-list">${rk.prizes.map(r => `<li class="${here(r) ? 'is-you' : ''}"><b>${r.from === r.to ? `${r.from}°` : `${r.from}°–${r.to}°`}</b><span class="mp-prize-chest">${chestSvg(r.chest, { size: 74 })}<em>×${r.count}</em></span><span><strong>${r.count} ${CHEST_NAME[r.chest][r.count === 1 ? 0 : 1]}</strong><small>e un buono da ${euro(r.funds)} per la carriera che scegli${r.items?.length ? '. In più cornice e titolo «Primo in classifica», solo per chi vince' : ''}</small></span>${here(r) ? badge('Sei qui', 'good') : ''}</li>`).join('')}</ol><p class="mp-note">I premi arrivano nel Deposito quando la stagione è finita, una volta sola. Servono almeno ${rk.rules.minGames} partite competitive concluse. Non cambiano punteggi, abbinamenti o partite.</p><details class="mp-ceiling"><summary>Quanto può valere al massimo</summary><p class="mp-note">Il massimale vale per chi possiede già tutti gli oggetti delle casse: ogni oggetto ripetuto diventa un buono di fondi, tre per ogni Cassa Tricolore.</p><ul>${rk.prizes.map(r => { const f = seasonFunds(r); return `<li><b>${r.from === r.to ? `${r.from}°` : `${r.from}°–${r.to}°`}</b><span><small>Buono diretto</small>${euro(f.direct)}</span><span><small>Fondi certi nelle casse</small>${euro(f.certain)}</span><span><small>Compensazioni, al massimo</small>${euro(f.compensation)}</span><span><small>Totale massimo</small><strong>${euro(f.most)}</strong></span></li>`; }).join('')}</ul></details>` : '';
  const tenth = rk.board[9], chase = !you.position || !tenth || scope === 'world' ? '' : you.position > 10 ? `<p class="mp-chase">Sei ${you.position}° su chi è in classifica: ti mancano <b>${num(Math.max(1, tenth.score - you.score))}</b> punti per i primi dieci.</p>` : `<p class="mp-chase is-in">Sei ${you.position}°: oggi saresti tra i premiati.</p>`, told = you.position ? shareButton({ kind: 'classifica', headline: `${you.position}° posto`, big: String(you.score), bigNote: 'punti', text: scope === 'world' ? 'Classifica mondiale' : 'Classifica della Stagione' }) : '';
  return { tabs, board, parts, awards, mine, byGame, recent, prizes: giving, chase: `${chase}${told}` };
}
export const rankingRules = rk => `<ul class="mp-rules"><li><b>Rating</b> <span>parte da ${rk.rules.start}, passo ${rk.rules.k}: conta il risultato e la forza dell’avversario battuto</span></li><li><b>Attività</b> <span>+${rk.rules.activityPerMatch} a partita valida, fino a +${rk.rules.activityCap}</span></li><li><b>Affidabilità</b> <span>−${String(rk.rules.reliabilityWeight).replace('.', ',')} punti per ogni punto percentuale di partite lasciate</span></li><li><b>Vittoria ai punti</b> <span>pesa il ${Math.round(rk.rules.pointsWeight * 100)}% di una per obiettivo</span></li><li><b>Stagione</b> <span>${rk.rules.seasonDays} giorni; la classifica mondiale non si azzera</span></li></ul>`;
