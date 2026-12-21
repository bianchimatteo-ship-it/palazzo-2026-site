// MULTIPLAYER 2.0 — the screens of the second version, as plain builders used by multiplayer-page.js: the choice of game and format, the existing parties, the Comune, the race panel of a match of personal
// tracks (the two careers side by side), the final screen with the reason of the result, the rankings (world and season) and the competitive profile. The browser draws what the server says: progress,
// weeks, values and reasons all come from the Worker (worker-mp-tracks.js); nothing here computes a result.
import { esc, num, badge } from './sections-kit.js?v=20261219-5';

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

// ---------- creation: game, format, times, Comune ----------
const pick = (name, items, current, render) => `<div class="mp-choices" role="radiogroup">${items.map(item => `<button type="button" class="mp-choice${String(item.id) === String(current) ? ' active' : ''}" role="radio" aria-checked="${String(item.id) === String(current)}" data-mp-set="${name}" data-value="${esc(item.id)}">${render(item)}</button>`).join('')}</div>`;
export function gameFormatBlock(f, rules, { fixedFormat = false, fixedGame = false } = {}) {
  const v2 = rules.v2; const corsa = f.game === 'corsa'; const live = f.format === 'live' && !fixedFormat;
  const games = pick('game', v2.games, f.game, g => `<strong>${esc(g.label)}</strong><small>${esc(g.detail)}</small>`);
  const formats = pick('format', v2.formats, f.format, g => `<strong>${esc(g.label)}</strong><small>${esc(g.detail)}</small>`);
  const durations = corsa ? v2.corsaDurations : rules.durations;
  const length = live ? `<p class="mp-note">Sessione live: ${v2.liveWeeks[f.game]} settimane di gioco, un orologio per ogni turno. Resta aperta finché entrambi sono collegati: se uno dei due non dà segni di presenza per ${v2.livePresenceSeconds} secondi, il turno si chiude da solo.</p>`
    : `<div class="mp-field"><span>Durata in settimane di gioco</span>${pick('weeks', durations.map(d => ({ id: d })), f.weeks, d => `<strong>${d.id} settimane</strong>`)}</div>`;
  const clock = live
    ? `<div class="mp-field"><span>Tempo per ogni turno</span>${pick('liveSeconds', v2.liveSeconds.map(s => ({ id: s })), f.liveSeconds, s => `<strong>${esc(secondsLabel(s.id))}</strong>`)}</div>`
    : `<div class="mp-field"><span>Scadenza della partita (tempo reale)</span>${pick('asyncHours', v2.asyncHours.map(h => ({ id: h })), f.asyncHours, h => `<strong>${esc(hoursLabel(h.id))}</strong>`)}<small class="mp-note">Il tempo reale non coincide con le settimane di gioco: ognuno avanza quando vuole entro la scadenza, anche se l’altro è offline. Una proroga di 24 ore a testa, da concordare.</small></div>`;
  const rule = f.format === 'live' && corsa ? 'In diretta con la corsa al Governo servono 12 settimane: meno non bastano a formarlo.' : corsa ? 'La corsa al Governo si gioca in 12 o 20 settimane: in 6 il Governo non si raggiunge.' : '';
  const fixedGameNote = `<p class="mp-note"><b>Partito contro partito.</b> I tornei si giocano così: ogni turno del tabellone è una partita con la sua scadenza.</p>`;
  const fixedFormatNote = `<p class="mp-note">${f.opponent === 'ai' ? 'L’allenamento si gioca ai tuoi tempi: l’AI avanza una settimana ogni volta che ne chiudi una tu, sul server. Non conta per la classifica.' : 'Ogni partita del tabellone si gioca ai tempi dei giocatori, entro la scadenza scelta.'}</p>`;
  return `${fixedGame ? fixedGameNote : `<div class="mp-field"><span>Che partita vuoi giocare</span>${games}</div>`}${fixedFormat ? fixedFormatNote : `<div class="mp-field"><span>Formato</span>${formats}</div>`}${length}${clock}${rule ? `<p class="mp-note">${esc(rule)}</p>` : ''}`;
}
// how the winner is decided, in words (also shown at the end)
export function criteriaBlock(config) {
  const corsa = config.game === 'corsa';
  return `<ol class="mp-tie-order"><li>${corsa ? 'Vince subito chi forma davvero il Governo e ottiene la fiducia: i seggi da soli non bastano.' : 'Vince subito chi raggiunge per primo l’obiettivo scelto.'}</li><li>Se nessuno ci riesce entro la scadenza, il server confronta i due percorsi alla stessa settimana, la più avanzata che entrambi hanno giocato.</li><li>Criteri, nell’ordine: valore dell’obiettivo, voti, seggi, reputazione; a parità assoluta decide un sorteggio dal seme della partita, pubblicato a fine partita.</li><li>Le settimane giocate non decidono mai da sole: chi ha giocato più settimane non vince per questo.</li></ol>`;
}
// an existing party, or a new one
export function partyChoice(f, rules, cat = {}) {
  const list = rules.v2.baseline;
  const chosen = list.find(item => item.id === f.existing);
  const mode = f.existing ? 'baseline' : f.partyMode === 'catalog' ? 'catalog' : f.partyMode === 'existing' ? 'baseline' : 'new';
  const modes = pick('partyMode', [{ id: 'new' }, { id: 'catalog' }, { id: 'existing' }], mode, item => `<strong>${item.id === 'new' ? 'Un nuovo partito' : item.id === 'catalog' ? 'Tutti i partiti reali' : 'I sette maggiori'}</strong><small>${item.id === 'new' ? 'Nome, sigla, colore e orientamento li scegli tu.' : item.id === 'catalog' ? 'Partiti e movimenti registrati: cerca per nome.' : 'Partiti presenti oggi in Parlamento, con i loro valori.'}</small>`);
  const select = mode === 'baseline' ? `<label class="mp-field"><span>Partito</span><select data-mp-field="existing">${chosen ? '' : '<option value="">Scegli un partito…</option>'}${list.map(item => `<option value="${esc(item.id)}"${item.id === f.existing ? ' selected' : ''}>${esc(item.name)} (${esc(item.abbr)})</option>`).join('')}</select></label>${chosen ? `<p class="mp-note"><i class="mp-dot" style="background:${esc(chosen.color)}"></i> ${esc(chosen.name)}: l’orientamento è quello del partito reale. Il leader lo scegli tu.</p>` : ''}` : '';
  const hits = (cat.hits ?? []).map(item => `<li><span class="mp-cat-name"><i class="mp-dot" style="background:${esc(item.color)}"></i><span><strong>${esc(item.name)}</strong><small>${esc(item.position || 'orientamento non indicato')}</small></span></span><button type="button" class="secondary-button" data-mp-cat-pick="${esc(item.id)}">Scegli</button></li>`).join('');
  const picked = f.catalogParty ? `<p class="mp-note"><i class="mp-dot" style="background:${esc(f.party.color)}"></i> <b>${esc(f.party.name)}</b> (${esc(f.party.abbr)}) · ${esc(f.catalogParty.position || 'orientamento non indicato')}. Programma e priorità li scegli tu; il leader è il tuo.</p>` : '';
  const catalog = mode === 'catalog' ? `<div class="mp-field"><span>Cerca fra i partiti reali</span><input data-mp-cat-q maxlength="40" autocomplete="off" placeholder="Es. Partito, Movimento, Lista…" value="${esc(cat.query ?? '')}" aria-label="Cerca un partito reale" />${picked}<ul class="mp-list mp-cat-hits" data-mp-cat-hits>${hits || (cat.loading ? '<li class="mp-note">Carico il catalogo…</li>' : '')}</ul></div>` : '';
  return `<div class="mp-field"><span>Il partito</span>${modes}</div>${select}${catalog}`;
}
// the Comune of the match: a label chosen from the ISTAT list (loaded only when the field is used)
export function placeBlock(f, hits, scenario) {
  if (!['comunale', 'provinciale', 'regionale'].includes(scenario) || f.game === 'corsa') return '';
  const current = f.place ? `<p class="mp-note"><b>Comune di partenza:</b> ${esc(f.place.name)}${f.place.province ? ` (${esc(f.place.province)})` : ''} <button type="button" class="ghost-button" data-mp-place-clear>Cambia</button></p>` : '';
  const list = hits?.length ? `<ul class="mp-list mp-place-hits">${hits.map(item => `<li><span><strong>${esc(item.name)}</strong><small>${esc([item.province, item.region].filter(Boolean).join(' · '))}</small></span><button type="button" class="secondary-button" data-mp-place="${esc(item.code)}">Scegli</button></li>`).join('')}</ul>` : '';
  return `<div class="mp-field"><span>Comune di partenza (facoltativo)</span>${current}${f.place ? '' : `<input data-mp-place-q maxlength="40" autocomplete="off" placeholder="Cerca un Comune (almeno 3 lettere)" value="${esc(f.placeQuery ?? '')}" aria-label="Cerca un Comune" />${list}`}<small class="mp-note">È l’ambientazione della partita: per entrambi i giocatori lo scenario è lo stesso e nessuno parte avvantaggiato.</small></div>`;
}

// ---------- the race panel ----------
const statusText = (row, ended) => row.reached ? ['Obiettivo raggiunto', 'good'] : row.status === 'lost-race' ? ['La corsa è stata persa', 'bad'] : row.status === 'completed' ? ['Percorso concluso', 'neutral'] : ended ? ['Percorso concluso', 'neutral'] : ['In corso', 'warn'];
const phaseText = { consultazioni: 'consultazioni', incarico: 'incarico e programma', formato: 'Governo formato', fallito: 'Governo non formato' };
function track(row, who, color, m, ended) {
  const [label, tone] = statusText(row, ended);
  const last = row.lastPlayAt ? `ha giocato ${ago(row.lastPlayAt)}` : 'non ha ancora giocato';
  return `<div class="mp-track"><header><strong>${esc(who)}</strong>${badge(label, tone)}</header><div class="mp-prog">${`<span class="mp-bar" role="img" aria-label="${num(row.pct, 0)}%"><i style="width:${Math.max(2, Math.min(100, row.pct))}%;background:${esc(color)}"></i></span>`}<small>${num(row.pct, 0)}% verso l’obiettivo${row.phase ? ` · ${esc(phaseText[row.phase] ?? row.phase)}` : ''}</small></div><dl class="mp-track-facts"><div><dt>Settimane giocate</dt><dd>${row.week}/${row.weeks}</dd></div><div><dt>Ultima attività</dt><dd>${esc(last)}</dd></div></dl></div>`;
}
export function racePanel(m, rules, countdown) {
  const r = m.race; const config = m.config; const ended = m.status !== 'running';
  const me = m.players.find(p => p.seat === 'A'); const rival = m.players.find(p => p.seat === 'B');
  const live = config.format === 'live';
  const color = me?.color ?? '#2e6b3a', rivalColor = rival?.color ?? '#c4a66a';
  const clock = ended ? '' : live
    ? `<p class="mp-race-clock"><span>Turno ${m.week}/${config.weeks}</span> <b data-mp-countdown="${esc(m.deadline ?? '')}">${esc(countdown(m.deadline))}</b>${r.rivalPresent ? ' · avversario collegato' : ' · avversario assente'}</p>`
    : `<p class="mp-race-clock"><span>Scadenza della partita (decisa dal server)</span> <b data-mp-countdown="${esc(m.deadline ?? '')}">${esc(countdown(m.deadline))}</b></p>`;
  const note = config.game === 'partito'
    ? `Nel tuo percorso il partito di ${esc(rival?.party ?? 'l’avversario')} è simulato dal sistema con la sua identità pubblica; le sue scelte vere restano private.`
    : 'Le due carriere partono dallo stesso partito e dalle stesse condizioni, ma gli eventi sono indipendenti: ognuno gioca la propria.';
  return `<section class="sx-card mp-card mp-race" aria-label="Le due carriere"><span class="section-kicker">${esc(modeLine(config, rules).toUpperCase())}</span><h3>${esc(me?.party ?? 'Tu')} vs ${esc(rival?.party ?? 'l’avversario')}</h3>${clock}
  <div class="mp-race-tracks">${track(r.mine, `${me?.party ?? 'Tu'} (tu)`, color, m, ended)}${r.rival ? track(r.rival, rival?.party ?? 'Avversario', rivalColor, m, ended) : ''}</div>
  <p class="mp-note">${esc(note)}</p>${live ? '' : '<p class="mp-note">Non si aspetta l’altro: gioca la tua settimana quando vuoi. Le settimane giocate non decidono il risultato.</p>'}
  <details class="mp-fold" data-mp-fold="race-how"><summary><strong>Come si decide la partita</strong></summary><div class="mp-fold-body">${criteriaBlock(config)}</div></details></section>`;
}

// ---------- the final screen ----------
function evolution(result, meColor, rivalColor) {
  const a = result.tracks?.A?.history ?? [], b = result.tracks?.B?.history ?? [];
  const weeks = Math.max(a.length, b.length); if (weeks < 2) return '';
  const all = [...a, ...b].map(item => item.share); const lo = Math.min(...all), hi = Math.max(...all, lo + 1);
  const x = i => 8 + i / (weeks - 1) * 284, y = v => 6 + (1 - (v - lo) / (hi - lo)) * 78;
  const line = (list, color) => list.length > 1 ? `<polyline fill="none" stroke="${esc(color)}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${list.map((item, i) => `${x(i).toFixed(1)},${y(item.share).toFixed(1)}`).join(' ')}"/>` : '';
  return `<figure class="mp-evo"><svg viewBox="0 0 300 90" role="img" aria-label="Come è cambiata la quota nazionale dei due percorsi, settimana per settimana"><line x1="8" y1="84" x2="292" y2="84" stroke="currentColor" stroke-opacity=".25"/>${line(a, meColor)}${line(b, rivalColor)}</svg><figcaption><span><i style="background:${esc(meColor)}"></i>Tu</span><span><i style="background:${esc(rivalColor)}"></i>Avversario</span><small>quota nazionale per settimana giocata (${num(lo, 1)}% – ${num(hi, 1)}%)</small></figcaption></figure>`;
}
function reasonLines(m, rules, won, me, rival) {
  const r = m.result; const w = r.winner; const c = r.compare; const lines = [];
  const winnerName = w.seat === 'A' ? me?.party : rival?.party; const loserName = w.seat === 'A' ? rival?.party : me?.party;
  if (w.reason === 'obiettivo') lines.push(`${winnerName} ha raggiunto l’obiettivo per primo, alla settimana ${w.week}${r.game === 'corsa' ? ': Governo formato e fiducia ottenuta' : ''}.`);
  else if (w.reason === 'punti') {
    lines.push(`Alla scadenza nessuno aveva raggiunto l’obiettivo: i due percorsi sono stati confrontati alla settimana ${c.referenceWeek}, la più avanzata giocata da entrambi.`);
    lines.push(c.deciding < 4 ? `Ha deciso ${DECIDING[c.deciding]}: ${num(c.deciding === 0 ? c.metrics[w.seat].value : c.deciding === 1 ? c.metrics[w.seat].share : c.deciding === 2 ? c.metrics[w.seat].seats : c.metrics[w.seat].rep, 1)} contro ${num(c.deciding === 0 ? c.metrics[w.seat === 'A' ? 'B' : 'A'].value : c.deciding === 1 ? c.metrics[w.seat === 'A' ? 'B' : 'A'].share : c.deciding === 2 ? c.metrics[w.seat === 'A' ? 'B' : 'A'].seats : c.metrics[w.seat === 'A' ? 'B' : 'A'].rep, 1)}.` : 'Parità assoluta su tutti i criteri: ha deciso il sorteggio deterministico dal seme della partita, che è pubblico e si può ricalcolare.');
    lines.push('Le settimane giocate non hanno pesato sul risultato.');
  } else if (w.reason === 'inattivita') lines.push(`${loserName} non ha giocato nessuna settimana entro la scadenza: vince ${winnerName}.`);
  else if (w.reason === 'forfait') lines.push(`${loserName} ha saltato due turni di seguito e perde per forfait.`);
  else if (w.reason === 'abbandono') lines.push(`${loserName} ha lasciato la partita.`);
  else if (w.reason === 'annullata') lines.push('Nessuno dei due ha giocato: la partita è annullata, senza vincitore e senza effetti sulla classifica.');
  void won; void rules;
  return lines;
}
export function raceResult(m, rules) {
  const r = m.result; const w = r.winner; const cancelled = w.reason === 'annullata';
  const won = !cancelled && w.seat === 'A';
  const me = m.players.find(p => p.seat === 'A'), rival = m.players.find(p => p.seat === 'B');
  const color = me?.color ?? '#2e6b3a', rivalColor = rival?.color ?? '#c4a66a';
  const metric = seat => { const t = r.tracks[seat]; const last = t.history.at(-1); const ref = r.compare?.metrics?.[seat]; return { played: t.played, status: t.status, last, ref }; };
  const side = (seat, p, you, tone) => { const mt = metric(seat); const shown = mt.ref ?? mt.last; return `<div class="mp-final-side${!cancelled && w.seat === seat ? ' winner' : ''}" style="--c:${esc(tone)}"><span class="mp-mark" style="--mp-color:${esc(tone)};width:52px;height:52px" aria-hidden="true"><b>${esc(p?.abbr ?? '?')}</b></span><div><strong>${esc(p?.party ?? 'Giocatore')}${you ? ' (tu)' : ''}</strong><small>${esc(p?.leader ?? '')}</small></div>${!cancelled && w.seat === seat ? badge('Vincitore', 'good') : ''}<dl><div><dt>Settimane giocate</dt><dd>${mt.played}</dd></div><div><dt>Quota nazionale</dt><dd>${shown ? `${num(shown.share, 1)}%` : '—'}</dd></div><div><dt>Seggi</dt><dd>${shown ? shown.seats : '—'}</dd></div><div><dt>Obiettivo</dt><dd>${mt.status === 'reached' ? 'raggiunto' : shown ? num(shown.value, 1) : '—'}</dd></div></dl></div>`; };
  const started = m.started ? Date.parse(m.started) : null, ended = m.finished ? Date.parse(m.finished) : null;
  const real = started && ended ? Math.max(1, Math.round((ended - started) / 3600000)) : null;
  const stats = [['Settimane giocate (tu)', String(r.tracks.A.played)], ['Settimane giocate (avversario)', String(r.tracks.B.played)], ['Tempo reale', real === null ? '—' : real < 48 ? `${real} ore` : `${Math.round(real / 24)} giorni`], ['Formato', formatOf(m.config, rules)?.label ?? '']];
  const reasons = reasonLines(m, rules, won, me, rival);
  return `<section class="sx-card mp-result mp-final mp-race-result tone-${cancelled ? 'neutral' : won ? 'good' : 'bad'}" aria-live="polite"><span class="section-kicker">${cancelled ? 'PARTITA ANNULLATA' : won ? 'VITTORIA' : 'SCONFITTA'} · ${esc(gameOf(m.config, rules)?.label.toUpperCase() ?? '')}</span>
  <h3>${cancelled ? 'Nessun vincitore' : `${esc(won ? me?.party : rival?.party)} vince la partita`}</h3>
  <ul class="mp-lines mp-reasons">${reasons.map(line => `<li>${esc(line)}</li>`).join('')}</ul>
  <div class="mp-final-sides">${side('A', me, true, color)}<span class="mp-vs-badge" aria-hidden="true">VS</span>${side('B', rival, false, rivalColor)}</div>
  <h4>Come sono andati i due percorsi</h4>${evolution(r, color, rivalColor) || '<p class="mp-note">Troppe poche settimane giocate per disegnare l’andamento.</p>'}
  <h4>Statistiche</h4><dl class="mp-final-stats">${stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  <details class="mp-fold" data-mp-fold="race-how-end"><summary><strong>Come si decide la partita</strong></summary><div class="mp-fold-body">${criteriaBlock(m.config)}</div></details>
  <p class="mp-note">Risultato registrato dal server: non è più modificabile.${m.seed ? ` Seme della partita (ora pubblico): ${esc(m.seed)}.` : ''}</p>
  <div class="mp-actions"><button class="primary-button" data-mp-rematch>Rivincita: invita di nuovo</button><button class="secondary-button" data-mp-new="human">Nuova sfida</button><button class="ghost-button" data-mp-view="home">Torna all’hub</button></div></section>`;
}

// ---------- rankings and the competitive profile ----------
const BADGE = { 'stagione-oro': 'Oro', 'stagione-argento': 'Argento', 'stagione-bronzo': 'Bronzo' };
export function rankingPanels(st, rk, scope, rules) {
  const you = rk.you;
  const tabs = `<div class="mp-chips" role="group" aria-label="Quale classifica"><button type="button" class="mp-chip-btn${scope === 'season' ? ' active' : ''}" data-mp-rk="season" aria-pressed="${scope === 'season'}">Stagione${rk.range && scope === 'season' && rk.daysLeft != null ? ` · ${rk.daysLeft} giorni` : ''}</button><button type="button" class="mp-chip-btn${scope === 'world' ? ' active' : ''}" data-mp-rk="world" aria-pressed="${scope === 'world'}">Mondiale</button></div>`;
  const board = rk.board.length ? `<ol class="mp-board">${rk.board.map(r => `<li class="${r.you ? 'you' : ''}"><b>${r.position}</b><span><strong>${esc(r.username)}</strong><small>${r.won} vinte · ${r.lost} perse${r.reliability != null ? ` · affidabilità ${r.reliability}%` : ''}</small></span><em>${r.score}</em></li>`).join('')}</ol>` : `<p class="mp-note">La classifica si apre dopo ${rk.rules.minGames} partite competitive concluse e valide: chi non ne ha ancora, non compare.</p>`;
  const parts = `<dl class="mp-final-stats mp-score-parts"><div><dt>Rating</dt><dd>${you.rating}</dd></div><div><dt>Attività</dt><dd>+${you.activity}</dd></div><div><dt>Affidabilità</dt><dd>${you.adjustment ? you.adjustment : '0'}</dd></div><div><dt>Punteggio</dt><dd>${you.score}</dd></div></dl>`;
  const awards = rk.awards?.filter(a => a.position > 0).length ? `<ul class="mp-lines">${rk.awards.filter(a => a.position > 0).map(a => `<li><b>${esc(BADGE[a.badge] ?? a.badge)}</b> ${esc(a.username ?? '')}</li>`).join('')}</ul>` : '';
  const mine = (st.awards ?? []).filter(a => a.position > 0);
  const byGame = (st.byGame ?? []).length ? `<ul class="mp-list">${st.byGame.map(row => `<li><span><strong>${esc(row.game ? (rules.v2.games.find(g => g.id === row.game)?.label ?? row.game) : 'Prima versione')}</strong><small>${esc(row.format ? (rules.v2.formats.find(f => f.id === row.format)?.label ?? row.format) : 'a turni')}</small></span><b>${row.won}/${row.played}</b></li>`).join('')}</ul>` : '<p class="mp-note">Nessuna partita conclusa ancora.</p>';
  const REASON = { obiettivo: 'obiettivo raggiunto', punti: 'confronto alla scadenza', inattivita: 'avversario inattivo', forfait: 'forfait', abbandono: 'abbandono', scadenza: 'scadenza' };
  const recent = (st.recent ?? []).length ? `<ul class="mp-list">${st.recent.map(row => `<li><span><strong>${row.won ? 'Vittoria' : 'Sconfitta'}</strong><small>${esc(row.game ? (rules.v2.games.find(g => g.id === row.game)?.label ?? '') : 'Prima versione')}${row.reason ? ` · ${esc(REASON[row.reason] ?? row.reason)}` : ''}</small></span><small>${esc(new Date(row.at).toLocaleDateString())}</small></li>`).join('')}</ul>` : '';
  return { tabs, board, parts, awards, mine, byGame, recent, text: rk.rules.text };
}
export const rankingRules = rk => `<ul class="mp-rules"><li><b>Rating</b> <span>parte da ${rk.rules.start}, passo ${rk.rules.k}: conta il risultato e la forza dell’avversario battuto</span></li><li><b>Attività</b> <span>+${rk.rules.activityPerMatch} a partita valida, fino a +${rk.rules.activityCap}</span></li><li><b>Affidabilità</b> <span>−${String(rk.rules.reliabilityWeight).replace('.', ',')} punti per ogni punto percentuale di partite lasciate</span></li><li><b>Vittoria ai punti</b> <span>pesa il ${Math.round(rk.rules.pointsWeight * 100)}% di una per obiettivo</span></li><li><b>Stagione</b> <span>${rk.rules.seasonDays} giorni; la classifica mondiale non si azzera</span></li></ul>`;
