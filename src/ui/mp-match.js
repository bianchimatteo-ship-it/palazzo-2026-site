// MULTIPLAYER — the pages of a match (Turno, Il tuo partito, Trattative, Classifica / Il tuo percorso, Cronaca), the room before it and the final screen. They are pages of the game: the header with the politician
// and the main action, the resources of the week, the catalogue of the activities, the drawers, the section heroes and the cards are the markup of the career (game-mode.js, sections-kit.js), filled with what the
// server says of this match. Nothing here computes a result: every figure comes from the Worker, and what the engine does not have is not shown.
import { sectionHero, badge, card, empty, esc, euro, kpi, num } from './sections-kit.js?v=20261222-1';
import { CATEGORY_VISUALS, glyph } from './visuals.js?v=20261222-1';
import { localeOf } from '../core/i18n.js?v=20261222-1';
import { avatarFullSvg } from './stage-art.js?v=20261222-1';
import { avatarForGender } from '../core/avatar.js?v=20261222-1';
import * as v2 from './multiplayer-v2.js?v=20261222-1';
import { DEAL_STATUS, S, STAT, WEEK_DAYS, dealTerms, effectText, histOf, pct, planCost, planOver, scenarioLabel, timer, turnLabel } from './mp-state.js?v=20261222-1';
import { accountLine, arrow, faceOf, matchPages, monogram, partyEmblem } from './mp-shell.js?v=20261222-1';

const CATEGORY = { territorio: 'Territorio', media: 'Media', partito: 'Partito', relazioni: 'Relazioni', risorse: 'Risorse', elezioni: 'Preparazione elettorale', parlamento: 'Istituzioni' };
const ACTIVITY_ICON = { territorio: 'pin', media: 'mic', partito: 'flag', relazioni: 'link', risorse: 'money', elezioni: 'ballot', parlamento: 'dome' };
const HINTS = {
  'primo-partito': 'Si avanza con campagna nei territori pesanti, media e comunicazione: serve restare in testa nel sondaggio per due settimane di fila.',
  'vincere-elezioni': 'Contano il consenso e i seggi del giorno delle elezioni: campagna dove i seggi sono più pesanti, candidati forti, preparazione elettorale.',
  maggioranza: 'Si raggiunge con i seggi propri, gli accordi con l’avversario e gli avvicinamenti ai partiti già presenti, dopo le elezioni.',
  governo: 'Percorso reale: elezioni, consultazioni, incarico, programma, nomina dei ministri e voto di fiducia. I seggi da soli non bastano.',
  riforma: 'Dopo le elezioni: voti dei partiti vicini alla riforma, accordi sul voto e capitale politico per presentarla.'
};
const END_TEXT = { obiettivo: ['Obiettivo raggiunto', 'good'], scadenza: ['Vittoria ai punti alla scadenza', 'warn'], forfait: ['Vittoria a tavolino (forfait)', 'neutral'], abbandono: ['Vittoria per abbandono', 'neutral'] };

// ---------- who is who ----------
const foeOf = m => m.me === 'A' ? 'B' : 'A';
export const mineOf = m => m.players.find(p => p.seat === m.me) ?? null;
export const rivalOf = m => m.players.find(p => p.seat !== m.me) ?? null;
const isOver = m => ['finished', 'abandoned'].includes(m.status);
const bar = (value, max, color) => `<span class="mp-bar" role="img" aria-label="${num(value, 1)}"><i style="width:${Math.max(1, Math.min(100, value / max * 100))}%;background:${esc(color)}"></i></span>`;
// the blocks of the Home of the career: a band with its heading, and the drawers for what one opens when needed (their state is kept by the page)
const band = (kicker, title, lead, body, { className = '', extra = '', id = '' } = {}) => `<section class="hqc-band ${className}"${id ? ` id="${id}"` : ''}><header class="hqc-band-head"><div><span class="section-kicker">${esc(kicker)}</span><h2>${esc(title)}</h2>${lead ? `<p>${esc(lead)}</p>` : ''}</div>${extra}</header>${body}</section>`;
const drawer = (id, title, note, body, { open = false } = {}) => `<details class="hqc-drawer" data-mp-fold="${esc(id)}"${(S.expanded[id] ?? open) ? ' open' : ''}><summary><span class="hqc-drawer-title"><strong>${esc(title)}</strong>${note ? `<small>${esc(note)}</small>` : ''}</span><span class="hqc-drawer-toggle" aria-hidden="true">›</span></summary><div class="hqc-drawer-body">${body}</div></details>`;
const report = (rep, title) => rep ? `<div class="hq-report"><strong>${esc(title)}</strong>${rep.lines.map(l => `<span>${esc(l)}</span>`).join('')}</div>` : '';

// ---------- charts, comparison, decisive moments ----------
const gapAt = (h, you, foe) => (h.shares[you] ?? 0) - (h.shares[foe] ?? 0);
function consensusChart(m) {
  const g = m.game; const you = m.me; const foe = you === 'A' ? 'B' : 'A'; const hist = histOf(m); const mode = S.chart.mode;
  if (hist.length < 2) return empty('Il grafico compare dopo la prima settimana giocata.');
  const W = 640, H = 230, L = 38, R = 14, T = 14, B = 28; const n = hist.length;
  const series = mode === 'gap' ? [{ id: 'gap', color: '#c4a66a', label: 'Distacco', get: h => gapAt(h, you, foe) }] : [{ id: you, color: g.parties[you].color, label: g.parties[you].name, get: h => h.shares[you] ?? 0 }, { id: foe, color: g.parties[foe].color, label: g.parties[foe].name, get: h => h.shares[foe] ?? 0 }];
  const values = series.flatMap(x => hist.map(x.get)); if (mode === 'gap') values.push(0);
  let lo = Math.floor(Math.min(...values) - 1), hi = Math.ceil(Math.max(...values) + 1); if (hi - lo < 4) { hi += 2; lo -= 2; }
  const X = i => L + (n === 1 ? 0 : i / (n - 1)) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const ticks = Array.from({ length: 5 }, (_, i) => lo + (hi - lo) * i / 4);
  const moments = momentsOf(m);
  const grid = ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="mp-grid"/><text x="${L - 6}" y="${Y(v) + 3.5}" text-anchor="end" class="mp-axis">${num(v, 0)}${mode === 'gap' ? '' : '%'}</text>`).join('');
  const weeksAxis = hist.map((h, i) => (i === 0 || i === n - 1 || n <= 8 || i % Math.ceil(n / 7) === 0) ? `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="mp-axis">${h.week === 0 ? 'Via' : h.week}</text>` : '').join('');
  const zero = mode === 'gap' ? `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" class="mp-zero"/>` : '';
  const lines = series.map(x => `<polyline class="mp-line" pathLength="1" fill="none" stroke="${esc(x.color)}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" points="${hist.map((h, i) => `${X(i).toFixed(1)},${Y(x.get(h)).toFixed(1)}`).join(' ')}"/>`).join('');
  const marks = moments.filter(mm => hist.some(h => h.week === mm.week)).map(mm => { const i = hist.findIndex(h => h.week === mm.week); const first = series[0]; return `<circle cx="${X(i).toFixed(1)}" cy="${Y(first.get(hist[i])).toFixed(1)}" r="5" class="mp-mark-ring"><title>${esc(mm.text)}</title></circle>`; }).join('');
  const geo = { L, R, T, B, W, H, lo, hi, n };
  const data = hist.map(h => ({ week: h.week, v: series.map(x => Number(x.get(h).toFixed(2))) }));
  const last = n - 1;
  return `<div class="mp-chart" data-mp-chart-box data-geo="${esc(JSON.stringify(geo))}" data-series="${esc(JSON.stringify(data))}" data-labels="${esc(JSON.stringify(series.map(x => [x.label, x.color])))}" data-mode="${mode}">
    <div class="mp-chart-tools" role="group" aria-label="Tipo di grafico"><button type="button" class="mp-chip-btn${mode === 'share' ? ' active' : ''}" data-mp-chart="share" aria-pressed="${mode === 'share'}">Consenso dei due partiti</button><button type="button" class="mp-chip-btn${mode === 'gap' ? ' active' : ''}" data-mp-chart="gap" aria-pressed="${mode === 'gap'}">Distacco (tu − avversario)</button></div>
    <svg class="mp-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Andamento del consenso nelle settimane" preserveAspectRatio="xMidYMid meet">${grid}${zero}${weeksAxis}${lines}${marks}<line class="mp-cursor" data-mp-cursor x1="${X(last)}" x2="${X(last)}" y1="${T}" y2="${H - B}"/>${series.map((x, k) => `<circle class="mp-dot" data-mp-dot="${k}" r="4.6" cx="${X(last).toFixed(1)}" cy="${Y(x.get(hist[last])).toFixed(1)}" fill="${esc(x.color)}"/>`).join('')}</svg>
    <div class="mp-readout" data-mp-readout aria-live="polite">${readoutText(data[last], series.map(x => [x.label, x.color]), mode)}</div>
    <label class="mp-scrub-wrap"><span class="visually-hidden">Scegli la settimana</span><input type="range" class="mp-scrub" min="0" max="${last}" value="${last}" step="1" data-mp-scrub aria-label="Settimana da esaminare" /></label>
  </div>`;
}
function readoutText(point, labels, mode) {
  if (!point) return '';
  const head = `<b>${point.week === 0 ? 'Partenza' : `Settimana ${point.week}`}</b>`;
  if (mode === 'gap') { const v = point.v[0]; return `${head}<span>${v > 0 ? 'Sei in vantaggio di' : v < 0 ? 'Sei indietro di' : 'Parità'} ${v === 0 ? '' : `${num(Math.abs(v), 1)} punti`}</span>`; }
  return `${head}${labels.map(([label, color], k) => `<span><i style="background:${esc(color)}"></i>${esc(label)} ${num(point.v[k], 1)}%</span>`).join('')}`;
}
export function scrubTo(box, index) {
  const geo = JSON.parse(box.dataset.geo); const data = JSON.parse(box.dataset.series); const labels = JSON.parse(box.dataset.labels);
  const i = Math.max(0, Math.min(data.length - 1, index)); const x = geo.L + (geo.n === 1 ? 0 : i / (geo.n - 1)) * (geo.W - geo.L - geo.R);
  const Y = v => geo.T + (geo.hi - v) / (geo.hi - geo.lo) * (geo.H - geo.T - geo.B);
  box.querySelector('[data-mp-cursor]')?.setAttribute('x1', x); box.querySelector('[data-mp-cursor]')?.setAttribute('x2', x);
  box.querySelectorAll('[data-mp-dot]').forEach((dot, k) => { dot.setAttribute('cx', x); dot.setAttribute('cy', Y(data[i].v[k])); });
  const readout = box.querySelector('[data-mp-readout]'); if (readout) readout.innerHTML = readoutText(data[i], labels, box.dataset.mode);
  const range = box.querySelector('[data-mp-scrub]'); if (range) range.value = i;
}
export function onPointer(event) {
  const svg = event.target.closest?.('.mp-chart-svg'); if (!svg) return; if (event.type === 'pointermove' && event.pointerType === 'touch') return;
  const box = svg.closest('[data-mp-chart-box]'); const geo = JSON.parse(box.dataset.geo); const rect = svg.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * geo.W; scrubTo(box, Math.round((x - geo.L) / (geo.W - geo.L - geo.R) * (geo.n - 1)));
}
// the decisive moments are derived only from what both players already see: the published polls, the signed agreements and the chronicle
function momentsOf(m) {
  const g = m.game; const you = m.me; const foe = you === 'A' ? 'B' : 'A'; const hist = histOf(m); const out = [];
  let prevLead = null, prevGap = null, best = null;
  hist.forEach((h, i) => {
    const gap = gapAt(h, you, foe); const lead = gap > 0 ? you : gap < 0 ? foe : null;
    if (i > 0) {
      const swing = gap - prevGap; if (!best || Math.abs(swing) > Math.abs(best.swing)) best = { week: h.week, swing };
      if (lead && prevLead && lead !== prevLead) out.push({ week: h.week, tone: lead === you ? 'good' : 'bad', text: `${g.parties[lead].name} supera ${g.parties[prevLead].name} nel sondaggio (${pct(h.shares[lead] ?? 0)} contro ${pct(h.shares[prevLead] ?? 0)}).` });
    }
    if (lead) prevLead = lead; prevGap = gap;
  });
  if (best && Math.abs(best.swing) >= 0.4) out.push({ week: best.week, tone: best.swing > 0 ? 'good' : 'bad', text: `Maggiore variazione in una settimana: il distacco ${best.swing > 0 ? 'si allarga a tuo favore' : 'cambia a tuo sfavore'} di ${num(Math.abs(best.swing), 1)} ${num(Math.abs(best.swing), 1) === '1' ? 'punto' : 'punti'}.` });
  for (const l of g.log) if (['accordo', 'evento', 'elezioni', 'fine'].includes(l.kind) && !/ risponde a /.test(l.text)) out.push({ week: l.week ?? 0, tone: 'neutral', text: l.text });
  return out.sort((a, b) => a.week - b.week).filter((x, i, all) => all.findIndex(y => y.text === x.text) === i).slice(0, 12);
}
function momentsList(m) {
  const list = momentsOf(m); if (!list.length) return empty('I momenti decisivi compaiono man mano che la sfida procede.');
  return `<ol class="mp-moments">${list.map(x => `<li class="tone-${x.tone}"><button type="button" data-mp-week="${x.week}"><b>${x.week === 0 ? 'Via' : `Sett. ${x.week}`}</b><span>${esc(x.text)}</span></button></li>`).join('')}</ol>`;
}
function comparisonTable(m) {
  const g = m.game; const you = m.me; const foe = you === 'A' ? 'B' : 'A'; const hist = histOf(m); const last = hist[hist.length - 1], prev = hist[hist.length - 2];
  const sA = g.status_by_seat[you], sB = g.status_by_seat[foe]; const d = id => prev ? (last.shares[id] ?? 0) - (prev.shares[id] ?? 0) : 0;
  const delta = v => `<span class="${v > 0.05 ? 'up' : v < -0.05 ? 'down' : ''}">${v > 0.05 ? '▲' : v < -0.05 ? '▼' : '='} ${num(Math.abs(v), 1)}</span>`;
  const rows = [
    ['Consenso', pct(last?.shares[you] ?? 0), pct(last?.shares[foe] ?? 0)],
    ['Variazione ultima settimana', delta(d(you)), delta(d(foe))],
    ['Seggi', `${g.seats[you] ?? 0}`, `${g.seats[foe] ?? 0}`],
    ['Obiettivo', sA.target ? `${num(sA.value, 1)} / ${num(sA.target, 0)}` : num(sA.value, 1), sB.target ? `${num(sB.value, 1)} / ${num(sB.target, 0)}` : num(sB.value, 1)],
    ['Reputazione', num(g.parties[you].stats?.reputation ?? 0, 1), num(g.parties[foe].stats?.reputation ?? 0, 1)],
    ['Iscritti (stima)', num(g.parties[you].org?.members ?? 0, 0), num(g.parties[foe].org?.members ?? 0, 0)]
  ];
  return `<div class="mp-compare" role="table" aria-label="Confronto tra i due partiti"><div class="mp-compare-head" role="row"><span></span><b style="--c:${esc(g.parties[you].color)}">${esc(g.parties[you].abbr)} (tu)</b><b style="--c:${esc(g.parties[foe].color)}">${esc(g.parties[foe].abbr)}</b></div>${rows.map(([k, a, b]) => `<div role="row"><span role="rowheader">${esc(k)}</span><span role="cell">${a}</span><span role="cell">${b}</span></div>`).join('')}</div>`;
}

// ---------- the header of the week: who I am, how the match stands, the one thing to do now ----------
const costChips = (cost = {}) => {
  const chip = (icon, text, label) => `<span title="${esc(label)}"><i aria-hidden="true">${glyph(icon, 13)}</i>${esc(text)}</span>`;
  return [cost.ap ? chip('clock', `${cost.ap} ${cost.ap === 1 ? 'giorno' : 'giorni'}`, 'Giorni della settimana') : '', cost.funds ? chip('money', euro(cost.funds), 'Fondi') : '', cost.capital ? chip('scales', `${cost.capital} cap.`, 'Capitale politico') : '', cost.treasury ? chip('flag', `${euro(cost.treasury)} dal partito`, 'Dalla cassa del partito') : ''].join('') || '<span class="is-free">Gratuita</span>';
};
function goalState(m) {
  const g = m.game, st = g.status_by_seat[m.me], ratio = m.race?.mine ? m.race.mine.pct : st.target ? Math.min(100, st.value / st.target * 100) : Math.max(0, Math.min(100, st.value));
  return { st, ratio, text: st.reached ? 'Traguardo raggiunto' : m.race?.mine ? `${num(ratio, 0)}% del percorso` : st.target ? `${num(st.value, 1)} su ${num(st.target, 0)}` : num(st.value, 1) };
}
const nextDate = g => g.electionWeek ? (g.week < g.electionWeek ? [`Fra ${g.electionWeek - g.week} ${g.electionWeek - g.week === 1 ? 'settimana' : 'settimane'}`, 'elezioni politiche'] : g.week === g.electionWeek ? ['Questa settimana', 'elezioni politiche'] : ['Elezioni svolte', `settimana ${g.electionWeek}`]) : g.nextEvent ? [g.nextEvent.label, `settimana ${g.nextEvent.week}`] : ['Nessuna scadenza', 'in calendario'];
function rivalState(m) {
  const rival = rivalOf(m), r = m.race;
  if (m.mode === 'ai') return 'gioca al tuo ritmo';
  if (r?.rival) return r.rival.status !== 'running' && r.rival.reached ? 'ha finito il percorso' : `settimana ${Math.min(r.rival.week, r.rival.weeks)} di ${r.rival.weeks}${r.rival.lastPlayAt ? ` · ha giocato ${v2.ago(r.rival.lastPlayAt)}` : ''}`;
  return m.turn?.opponentConfirmed ? 'ha confermato la settimana' : rival ? 'sta ancora decidendo' : 'da trovare';
}
function mainAction(m) {
  const o = m.options, g = m.game, plan = S.plan, close = () => `<button type="button" class="primary-button hq-close-week" data-mp-confirm${planOver(m) || S.busy ? ' disabled' : ''}${S.busy === 'turn' ? ' aria-busy="true"' : ''}>${S.busy === 'turn' ? 'Invio…' : 'Chiudi la settimana'} ${arrow(15)}</button>`;
  const go = (id, label) => `<button type="button" class="primary-button" data-mp-goto="${id}">${label} ${arrow(15)}</button>`, tab = (id, label) => `<button type="button" class="primary-button" data-mp-tab="${id}">${label} ${arrow(15)}</button>`;
  const gov = g.govt?.phase === 'incarico' && g.govt.holder === m.me, offer = g.negotiations.find(n => n.status === 'proposta' && n.to === m.me);
  let next;
  if (m.turn.confirmed) next = ['SETTIMANA CHIUSA', 'Aspetti l’avversario', 'Le tue decisioni sono sigillate e nessuno le vede. La settimana si risolve quando conferma anche l’altro.', ''];
  else if (!o) next = ['PERCORSO', 'Nessuna decisione da prendere', 'Il tuo percorso non ha altre settimane da giocare.', ''];
  else if (planOver(m)) next = ['PIANO DA RIVEDERE', 'Hai scelto più di quanto puoi spendere', 'Togli un’attività: giorni, fondi o capitale politico non bastano per tutto.', go('mp-activities', 'Rivedi le attività')];
  else if (gov && !(plan.govt?.program || plan.govt?.nominate)) next = ['HAI L’INCARICO', g.govt.program ? 'Nomina i ministri' : 'Presenta il programma di Governo', 'È il passo che manca al voto di fiducia.', go('mp-government', 'Vai al Governo')];
  else if (offer) next = ['PROPOSTA RICEVUTA', 'L’avversario vuole un accordo', 'Leggi che cosa offre e che cosa chiede prima che scada.', tab('trattative', 'Leggi la proposta')];
  else if (o.event && !plan.respond) next = ['DA DECIDERE', o.event.label, 'Se non rispondi, l’evento segue il suo corso.', go('mp-event', 'Decidi ora')];
  else if (planCost(m, plan).ap < WEEK_DAYS) { const left = WEEK_DAYS - planCost(m, plan).ap; next = ['GIORNI DA USARE', `Hai ancora ${left} ${left === 1 ? 'giorno' : 'giorni'} questa settimana`, 'Territorio, media, partito: ogni attività costa giorni e fondi e muove i tuoi numeri.', go('mp-activities', 'Scegli le attività')]; }
  else next = ['SETTIMANA PIENA', 'Hai usato tutti i giorni', 'Chiudi la settimana: sondaggi, eventi e conseguenze arrivano subito dopo.', close()];
  const [kicker, title, why, buttons] = next;
  return `<div class="hqc-action" data-mp-action><span class="section-kicker">${glyph('target', 14)} ${esc(kicker)}</span><strong>${esc(title)}</strong><p>${esc(why)}</p><div class="hqc-action-buttons">${buttons}</div></div>`;
}
function weekHeader(m) {
  const g = m.game, me = mineOf(m), rival = rivalOf(m), goal = goalState(m), date = nextDate(g), party = g.parties[m.me];
  const chip = text => `<span>${esc(text)}</span>`;
  // (in the race the two run inside the same party: what tells them apart is the person)
  const bar4 = [['flag', 'TRAGUARDO', g.objective.label, goal.text], ['users', 'AVVERSARIO', (m.config.game === 'corsa' ? rival?.leader : null) ?? rival?.party ?? 'Da trovare', rivalState(m)], ['ballot', 'PROSSIMA DATA', date[0], date[1]]];
  return `<section class="hqc-head" aria-label="La tua situazione"><div class="hqc-who"><div class="hq-identity"><span class="section-kicker">IL TUO POLITICO · SETTIMANA ${g.week}</span><div class="hq-identity-row">${faceOf(me, 64)}${partyEmblem(me, 'lg')}<div><h1>${esc(me?.leader ?? me?.name ?? 'Tu')}</h1><p class="hq-role">${m.config.game === 'corsa' ? 'In corsa per Palazzo Chigi' : 'Alla guida del partito'} <span>·</span> ${esc(party.name)}</p><div class="hq-chips"><div class="hq-chip-group hq-chip-career">${chip(`${pct(g.poll.latest[m.me] ?? 0)} nei sondaggi`)}${chip(`${g.seats[m.me] ?? 0} seggi stimati`)}</div></div></div></div></div>
    <section class="situation-bar">${bar4.map(([icon, k, t, n]) => `<div>${glyph(icon, 16)}<span><small>${k}</small><strong>${esc(t)}</strong><em>${esc(n)}</em></span></div>`).join('')}</section></div>${mainAction(m)}</section>`;
}
// The resources of the week: what is left once the choices already made are paid
function resourcesBar(m) {
  const res = m.game.me.res, cost = planCost(m, S.plan), days = WEEK_DAYS - cost.ap, open = m.options && !m.turn.confirmed;
  const tile = (key, label, value, note, extra = '', bad = false) => `<div class="hqc-resource${bad ? ' is-over' : ''}"><div class="hqc-resource-link"><small>${esc(label)}</small><strong data-mp-c="${key}">${value}</strong>${extra}<em>${note}</em></div></div>`;
  const spent = (key, text) => cost[key] ? `<b class="down">−${text}</b> con le scelte fatte` : 'niente ancora speso';
  return `<section class="hqc-resources" aria-label="Risorse della settimana">${tile('ap', 'Giorni disponibili', `${open ? Math.max(0, days) : 0}<i>/${WEEK_DAYS}</i>`, days < 0 ? `${-days} di troppo` : 'le attività ne usano', `<span class="hq-dots" aria-label="${Math.max(0, days)} giorni su ${WEEK_DAYS}">${Array.from({ length: WEEK_DAYS }, (_, i) => `<i class="${open && i < days ? 'on' : ''}"></i>`).join('')}</span>`, days < 0)}${tile('funds', 'Fondi', euro(res.funds - cost.funds), spent('funds', euro(cost.funds)), '', cost.funds > res.funds)}${tile('capital', 'Capitale politico', num(res.capital - cost.capital, 1), spent('capital', num(cost.capital, 1)), '', cost.capital > res.capital)}${tile('treasury', 'Cassa del partito', euro(res.treasury - cost.treasury), spent('treasury', euro(cost.treasury)), '', cost.treasury > res.treasury)}</section>`;
}
// The two sides of the match, one beside the other: who they are and how far they have come
function versusBand(m) {
  const g = m.game, r = m.race, foe = foeOf(m);
  const side = (p, seat, you) => {
    const track = r ? (you ? r.mine : r.rival) : null, st = g.status_by_seat[seat], ratio = track ? track.pct : st?.target ? Math.min(100, st.value / st.target * 100) : Math.min(100, st?.value ?? 0);
    const facts = track ? [['Settimane giocate', `${track.week}/${track.weeks}`], ['Traguardo', track.reached ? 'raggiunto' : `${num(track.pct, 0)}%`]] : r ? [['Stato', 'in arrivo']] : [['Sondaggi', pct(g.poll.latest[seat] ?? 0)], ['Seggi stimati', String(g.seats[seat] ?? 0)]];
    return `<div class="mp-duel-side mp-track${you ? ' you' : ''}" style="--c:${esc(p?.color ?? '#8c988b')}">${faceOf(p, 72)}<div class="mp-duel-copy"><strong>${esc(p?.leader ?? p?.name ?? 'Avversario')}</strong><span>${partyEmblem(p, 'sm')}<b>${esc(p?.party ?? '—')}</b></span><small>${you ? 'Tu' : m.mode === 'ai' ? esc(p?.name ?? 'AI') : esc(p?.name ?? '')}</small></div><div class="mp-duel-prog">${bar(ratio, 100, p?.color ?? '#8c988b')}<dl class="hqc-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></div>`;
  };
  const note = !r ? '' : m.config.game === 'partito' ? 'Ognuno gioca il proprio percorso: qui il partito avversario ha la sua identità pubblica, le sue scelte restano private.' : 'Stesso partito e stesse condizioni di partenza, eventi indipendenti: ognuno gioca la propria carriera.';
  return band('LA SFIDA', r ? 'I due percorsi' : 'I due partiti', note, `<div class="mp-duel mp-race">${side(mineOf(m), m.me, true)}<span class="mp-duel-vs" aria-hidden="true">VS</span>${side(rivalOf(m), foe, false)}</div>`, { extra: `<button type="button" class="text-link" data-mp-tab="classifica">${r ? 'Il tuo percorso' : 'Classifica'} →</button>` });
}
export function turnPage(m) {
  const g = m.game, o = m.options, foe = foeOf(m);
  const head = `<div class="hqc">${weekHeader(m)}${resourcesBar(m)}`;
  if (!o || m.turn.confirmed) return `${head}${band('SETTIMANA CHIUSA', o ? `Hai confermato la settimana ${m.week}` : 'Il tuo percorso è completo', o ? `La settimana si chiude quando anche ${g.parties[foe].name} conferma${m.race ? ' o finisce l’orologio del turno' : m.config.timeout === 'forfeit' ? '' : ' o scade il tempo'}.` : '', `${m.deadline && o ? `<div class="mp-wait"><span class="mp-spinner" aria-hidden="true"></span><div><strong>In attesa dell’avversario</strong><small>Tempo rimasto: ${timer(m.deadline)}</small></div></div>` : ''}${extensionBlock(m)}${report(g.myReport, `Il tuo rapporto della settimana ${g.myReport?.week}`)}`)}${versusBand(m)}${quickBlock(m)}${leaveRow(m)}</div>`;
  const plan = S.plan, territory = id => g.territories.find(t => t.id === id)?.label ?? '';
  // the event of the week: a decision, with the cards of the inbox of the career
  const event = o.event ? band('EVENTO DELLA SETTIMANA', o.event.label, `${o.event.detail} Colpisce: ${o.event.territories.map(territory).join(', ')}. È lo stesso per entrambi.`, `<div class="mp-choices">${[{ id: '', label: 'Non rispondere', text: 'L’evento segue il suo corso.', cost: null }, ...o.event.responses.map(r => ({ id: r.id, label: r.label, text: Object.keys(r.stats ?? {}).length ? effectText({ stats: r.stats }) : 'Nessun effetto diretto su di te.', cost: r.cost }))].map(r => `<button type="button" class="mp-choice${(plan.respond?.responseId ?? '') === r.id ? ' active' : ''}" data-mp-respond="${esc(r.id)}" aria-pressed="${(plan.respond?.responseId ?? '') === r.id}"><strong>${esc(r.label)}</strong><small>${esc(r.text)}</small>${r.cost ? `<span class="hq-cost">${costChips(r.cost)}</span>` : ''}</button>`).join('')}</div>`, { id: 'mp-event', className: 'hqc-decisions' }) : '';
  // the government, when the player holds the mandate; the reform, when the assembly can vote it
  const gov = g.govt?.phase === 'incarico' && g.govt.holder === m.me ? band('GOVERNO', 'Programma, ministri e fiducia', `Ogni passo costa ${g.govt.limits.program.ap} giorno e ${g.govt.limits.program.capital} di capitale. Il voto di fiducia arriva alla chiusura della settimana, se hai i numeri.`, govtSteps(m) + govtPlan(m, plan), { id: 'mp-government' }) : '';
  const reform = o.reformOpen ? band('RIFORMA', g.objective.reform?.label ?? 'La riforma', 'Presentarla costa 2 giorni e 3 di capitale. Passa se i voti favorevoli superano la metà dei seggi.', `<button type="button" class="${plan.reform ? 'primary-button' : 'secondary-button'}" data-mp-reform aria-pressed="${plan.reform}">${plan.reform ? 'Riforma nel piano' : 'Presenta la riforma'}</button>`) : '';
  // the activities: the catalogue of the career, with what is already in the plan counted on the row
  const byCat = {}; for (const a of o.activities) (byCat[a.category] ??= []).push(a);
  const uses = id => plan.activities.filter(x => x.id === id).length;
  const aimOf = a => plan.activities.findLast(x => x.id === a.id)?.target ?? S.aims?.[a.id] ?? a.targets[0].id;
  const row = a => { const u = uses(a.id), full = a.weekly && u >= a.weekly; return `<div class="hq-activity${u ? ' is-picked' : ''}"><div class="hq-activity-copy"><strong><span class="hq-act-icon" aria-hidden="true">${glyph(ACTIVITY_ICON[a.category] ?? 'target', 15)}</span>${esc(a.label)}</strong><small class="hq-effect-line">${esc(effectText(a.effects, a.target))}</small>${a.later ? `<small class="hq-effect-line">${esc(a.later.hint)}: ${a.later.weeks} settimane</small>` : ''}${a.targets && !a.blocked ? `<label class="mp-field mp-aim"><span>${esc(a.targetLabel)}</span><select data-mp-aim="${esc(a.id)}">${a.targets.map(t => `<option value="${esc(t.id)}"${aimOf(a) === t.id ? ' selected' : ''}>${esc(t.label)}: ${num(t.value, a.target === 'area' ? 0 : 1)}</option>`).join('')}</select></label>` : ''}</div><div class="hq-cost">${costChips(a.cost)}${a.risk ? `<i class="hq-chip-risk" title="${esc(a.risk.label)}">${glyph('alert', 12)} ${Math.round(a.risk.chance * 100)}%</i>` : ''}</div><div class="hq-activity-action mp-stepper-act">${u ? `<button type="button" class="secondary-button" data-mp-del="${esc(a.id)}" aria-label="Togli ${esc(a.label)}">−</button><b aria-live="polite">${u}</b>` : ''}<button type="button" class="secondary-button" data-mp-add="${esc(a.id)}"${a.targets ? ` data-target="${esc(aimOf(a))}"` : ''}${full || a.blocked ? ' disabled' : ''} aria-label="Aggiungi ${esc(a.label)}">${u ? '+' : 'Fai'}</button>${a.blocked ? `<em>${esc(a.blocked)}</em>` : full ? `<em>Massimo ${a.weekly} a settimana</em>` : ''}</div></div>`; };
  const planner = Object.entries(byCat).map(([cat, list], i) => { const v = CATEGORY_VISUALS[cat] ?? CATEGORY_VISUALS.partito, picked = list.reduce((sum, a) => sum + uses(a.id), 0), id = `c-${cat}`; return `<details class="hq-category" data-mp-fold="${id}" style="--cat:${v.color}"${(S.expanded[id] ?? i < 2) ? ' open' : ''}><summary><span class="cat-icon">${glyph(v.icon, 16)}</span><span class="cat-name"><strong>${esc(CATEGORY[cat] ?? cat)}</strong></span><small>${picked ? `${picked} nel piano · ` : ''}${list.length} attività</small></summary><div class="hq-rows">${list.map(row).join('')}</div></details>`; }).join('');
  const activities = band('ATTIVITÀ DELLA SETTIMANA', 'Che cosa fai questa settimana', 'Costi e limiti sono quelli della carriera. Il piano si salva da solo e l’avversario non lo vede.', `<div class="hq-planner">${planner}</div>`, { id: 'mp-activities', className: 'hqc-activities', extra: `<span class="hq-count">${plan.activities.length} nel piano</span>` });
  // what one touches now and then: closed drawers with the present choice on the title
  const zones = (sel, none) => `<option value="">${none}</option>${g.territories.map(t => `<option value="${t.id}"${sel === t.id ? ' selected' : ''}>${esc(t.label)}</option>`).join('')}`;
  const field = (label, control, note = '') => `<label class="mp-field"><span>${label}</span>${control}${note ? `<small class="mp-note">${note}</small>` : ''}</label>`;
  const drawers = [
    drawer('t-camp', 'Campagna sul territorio', plan.focus?.territory ? `Concentrata: ${territory(plan.focus.territory)}` : 'Distribuita in tutta Italia', `${field('Dove la concentri', `<select data-mp-focus="territory"><option value="">Nessuna zona in particolare</option>${g.territories.map(t => `<option value="${t.id}"${plan.focus?.territory === t.id ? ' selected' : ''}>${esc(t.label)}: tu ${pct(g.poll.territorial?.[t.id]?.[m.me] ?? 0)}, avversario ${pct(g.poll.territorial?.[t.id]?.[foe] ?? 0)}</option>`).join('')}</select>`)}${field('Tema', `<select data-mp-focus="theme"><option value="">Nessuno</option>${Object.entries(S.rules.themes).map(([id, label]) => `<option value="${id}"${plan.focus?.theme === id ? ' selected' : ''}>${esc(label)}${g.me.priorities.includes(id) ? ' (tua priorità)' : ''}</option>`).join('')}</select>`)}${field(`Campagna contro ${esc(g.parties[foe].name)}`, `<select data-mp-contrast>${zones(plan.contrast?.territory, 'Nessuna')}</select>`, `Costa 1 giorno e ${euro(o.contrastCost)} dalla cassa. Se l’avversario ha più reputazione può ritorcersi contro di te.`)}`),
    drawer('t-court', 'Rapporti con gli altri partiti', plan.court.length ? `${plan.court.length} contatti nel piano` : 'Nessun contatto questa settimana', `<p class="mp-note">Maggioranze e riforme passano anche da loro. Ogni contatto costa 1 giorno e 1 di capitale e si somma ai precedenti: fino a due a settimana.</p><ul class="mp-list">${o.courting.map(c => `<li><span><strong>${esc(c.name)}</strong><small>vicinanza ${num(c.closeness, 1)} · ${c.lean < -0.3 ? 'sinistra' : c.lean > 0.3 ? 'destra' : 'centro'}</small></span><button type="button" class="secondary-button${plan.court.includes(c.id) ? ' is-on' : ''}" data-mp-court="${esc(c.id)}" aria-pressed="${plan.court.includes(c.id)}">${plan.court.includes(c.id) ? 'Nel piano' : 'Incontra'}</button></li>`).join('')}</ul>`),
    drawer('t-list', 'Candidati nei territori', Object.keys(plan.slate).length ? `${Object.keys(plan.slate).length} cambi nel piano` : 'Le liste restano come sono', `<p class="mp-note">Un candidato forte rende di più nel suo territorio. Cambiarlo costa dalla cassa del partito.</p><div class="mp-two">${g.territories.map(t => field(esc(t.label), `<select data-mp-slate="${t.id}">${o.slate[t.id].map(c => `<option value="${c.id}"${(plan.slate[t.id] ?? g.me.slate[t.id].id) === c.id ? ' selected' : ''}>${esc(c.name)}: forza ${c.strength}, ${esc(c.type)}${c.cost && g.me.slate[t.id].id !== c.id ? `, ${euro(c.cost)}` : ''}</option>`).join('')}</select>`)).join('')}</div>`),
    drawer('t-staff', 'Incarichi nel partito', plan.appoint ? 'Una nomina nel piano' : `${Object.keys(g.me.staff).length} incarichi coperti`, `<p class="mp-note">Una nomina costa ${euro(o.staffCost.treasury)} dalla cassa e ${o.staffCost.capital} di capitale: l’effetto dipende dalla competenza della persona.</p><div class="mp-two">${S.rules.staff.map(s => field(esc(s.label), `<select data-mp-appoint="${s.id}"><option value="">${g.me.staff[s.id] ? `Resta ${esc(g.me.staff[s.id].name)} (${Math.round(g.me.staff[s.id].quality * 100)}%)` : 'Vacante'}</option>${o.staff[s.id].filter(c => c.id !== g.me.staff[s.id]?.id).map(c => `<option value="${c.id}"${plan.appoint?.candidateId === c.id ? ' selected' : ''}>${esc(c.name)}: competenza ${Math.round(c.quality * 100)}%</option>`).join('')}</select>`, esc(s.detail))).join('')}</div>`),
    drawer('t-fee', 'Quota di iscrizione', `${plan.fee ?? g.me.org.fee} € all’anno`, `<label class="mp-field"><span>Quota annua: <b data-mp-feeval>${plan.fee ?? g.me.org.fee} €</b></span><input type="range" min="10" max="100" step="5" value="${plan.fee ?? g.me.org.fee}" data-mp-fee /></label><p class="mp-note">Più alta porta più entrate ma allontana iscritti; più bassa ne attira.</p>`)
  ].join('');
  const note = S.planErrors[0] ?? S.saved;
  return `${head}${g.me.missed && m.config.timeout === 'forfeit' ? '<p class="mp-plan-note is-error">Hai saltato un turno: se ne salti un altro di fila la partita è persa per forfait.</p>' : ''}<p class="mp-plan-note${S.planErrors.length ? ' is-error' : ''}" data-mp-dock-note role="status">${esc(note)}</p>${event}${gov}${reform}${activities}<section class="hqc-drawers" aria-label="Altre decisioni">${drawers}</section>${versusBand(m)}${g.myReport ? band('BILANCIO', `Com’è andata la settimana ${g.myReport.week}`, 'Lo vedi solo tu.', report(g.myReport, 'Il tuo rapporto')) : ''}${m.race ? extensionBlock(m) : ''}${quickBlock(m)}${leaveRow(m)}</div>`;
}
const leaveRow = m => `<div class="mp-actions mp-leave"><button type="button" class="ghost-button danger" data-mp-abandon="${esc(m.id)}">Lascia la partita</button></div>`;
// the way to the Government, one step after the other
function govtSteps(m) {
  const g = m.game, gv = g.govt, you = m.me, steps = ['Consultazioni', 'Incarico', 'Programma', 'Nomina dei ministri', 'Voto di fiducia'];
  const at = gv.phase === 'consultazioni' ? 0 : gv.phase === 'incarico' ? (gv.nominated ? 4 : gv.program ? 3 : 2) : gv.phase === 'formato' ? 5 : -1, done = gv.phase === 'formato' ? 5 : Math.max(0, at);
  const text = gv.phase === 'fallito' ? 'Nessun Governo ha ottenuto la fiducia: il traguardo non è più raggiungibile.' : gv.phase === 'formato' ? (gv.formed === you ? 'Il Governo è il tuo.' : `Governo di ${g.parties[gv.formed]?.name ?? 'un altro partito'}.`) : gv.phase === 'consultazioni' ? 'Prima si vota, poi si fanno le consultazioni: i seggi da soli non bastano.' : `${gv.holder === you ? 'L’incarico è tuo.' : `Incarico a ${g.parties[gv.holder]?.name ?? '—'}.`} Per la fiducia servono ${gv.need} seggi su ${g.scenario.seats}.`;
  return `<ol class="mp-steps" aria-label="Percorso verso il Governo">${steps.map((x, i) => `<li class="${i < done ? 'done' : i === at ? 'current' : ''}"><b>${i + 1}</b><span>${x}</span></li>`).join('')}</ol><p class="mp-note">${esc(text)}</p>`;
}
function govtPlan(m, plan) {
  const gv = m.game.govt, prog = plan.govt?.program, nom = plan.govt?.nominate;
  return `<div class="mp-choices"><button type="button" class="mp-choice${gv.program ? ' done' : prog ? ' active' : ''}" data-mp-govt="program"${gv.program ? ' disabled' : ''} aria-pressed="${Boolean(prog)}"><strong>${gv.program ? 'Programma presentato' : 'Presenta il programma'}</strong></button><button type="button" class="mp-choice${gv.nominated ? ' done' : nom ? ' active' : ''}" data-mp-govt="nominate"${gv.nominated || !(gv.program || prog) ? ' disabled' : ''} aria-pressed="${Boolean(nom)}"><strong>${gv.nominated ? 'Ministri nominati' : 'Nomina i ministri'}</strong><small>${gv.program || prog ? '' : 'prima il programma'}</small></button></div>`;
}
// quick messages and reactions instead of a free chat: a short list, rate limited by the server, visible only to the two players
export function quickBlock(m) {
  if (m.mode !== 'human' || !['ready', 'running', 'finished'].includes(m.status) || (m.status === 'finished' && !S.quick.length)) return '';
  const cat = S.rules.social ?? {}, chips = list => Object.entries(list ?? {}).map(([id, text]) => `<button type="button" class="mp-chip-btn" data-mp-say="${esc(id)}">${esc(text)}</button>`).join('');
  const log = S.quick.slice(-4).map(x => `<li class="${x.mine ? 'mine' : ''}"><b>${x.mine ? 'Tu' : esc(x.from)}</b> <span>${esc(x.text)}</span></li>`).join('');
  return band('MESSAGGI RAPIDI', 'Parla con l’avversario', 'Solo frasi e reazioni già pronte: non c’è una chat libera.', `${log ? `<ul class="mp-talk">${log}</ul>` : ''}${m.status === 'finished' ? '' : `<div class="mp-chips" role="group" aria-label="Messaggi rapidi">${chips(cat.quick)}</div><div class="mp-chips" role="group" aria-label="Reazioni">${chips(cat.reactions)}</div>`}`, { className: 'mp-quick', extra: `<button type="button" class="text-link" data-mp-report="${esc(rivalOf(m)?.name ?? '')}">Segnala o blocca</button>` });
}
function extensionBlock(m) {
  if (m.race && m.config.format === 'live') return '';
  const e = m.extension, used = m.race ? m.race.extensionUsed : m.game.me.extensionUsed;
  if (e?.status === 'pending') return e.seat === m.me ? '<p class="mp-note">Hai chiesto una proroga: attendi la risposta.</p>' : `<div class="mp-offer"><strong>L’avversario chiede una proroga di 24 ore</strong><div class="mp-actions"><button type="button" class="primary-button" data-mp-ext="accept">Concedi</button><button type="button" class="secondary-button" data-mp-ext="decline">Rifiuta</button></div></div>`;
  return used || m.mode === 'ai' ? '' : `<div class="mp-actions"><button type="button" class="ghost-button" data-mp-ext="request">Chiedi una proroga di 24 ore</button></div>`;
}

// ---------- the party ----------
export function partyPage(m) {
  const me = m.game.me, o = me.org, p = mineOf(m), rules = S.rules, positions = [['economia', 'Economia'], ['welfare', 'Welfare'], ['ambiente', 'Ambiente'], ['europa', 'Europa']];
  const person = (icon, name, role, note, extra) => `<li><span class="mp-person">${monogram(name, 40)}<span><strong>${esc(name)}</strong><small>${esc(role)}</small>${note ? `<small>${esc(note)}</small>` : ''}</span></span>${extra}</li>`;
  return `${sectionHero({ kicker: `IL TUO PARTITO · ${me.abbr}`, title: me.name, lead: me.description || [me.orientation, `programma: ${me.priorities.map(id => rules.themes[id]).join(', ').toLowerCase()}`].filter(Boolean).join(' · '), icon: 'flag', aside: partyEmblem(p, 'lg'), kpis: [{ label: 'Iscritti', value: num(o.members, 0), note: `${num(o.militants, 0)} militanti` }, { label: 'Sezioni', value: String(o.sections), note: 'sul territorio' }, { label: 'Cassa', value: euro(me.res.treasury), note: `quota ${o.fee} €`, tone: me.res.treasury < 0 ? 'bad' : '' }, { label: 'Preparazione', value: `${num(me.res.prep, 0)}/100`, note: 'per le elezioni', bar: me.res.prep }] })}
  <div class="mp-cols">
  ${card({ kicker: 'IL LEADER', title: p?.leader ?? '', className: 'mp-leader-card', body: `<div class="mp-leader">${p?.avatar ? `<div class="mp-figure">${avatarFullSvg(avatarForGender(p.avatar, p.gender), { size: 230, label: `Figura intera di ${p.leader}` })}</div>` : ''}<div class="hq-meters mp-meters">${Object.entries(me.stats).map(([k, v]) => `<div class="hq-meter"><span>${esc(STAT[k] ?? k)}</span><strong>${num(v, 1)}</strong><b class="hq-bar"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></b></div>`).join('')}</div></div>` })}
  ${card({ kicker: 'ORGANIZZAZIONE', title: 'Come sta il partito', body: `<div class="sx-kpis">${[['Coesione', o.cohesion, 'unità interna'], ['Disciplina', o.discipline, 'rispetto della linea'], ['Comunicazione', o.communication, 'capacità di farsi sentire'], ['Tensioni', o.conflicts, 'meno è meglio']].map(([label, v, note]) => kpi({ label, value: num(v, 0), note, bar: v, tone: label === 'Tensioni' ? (v > 50 ? 'bad' : '') : v < 40 ? 'warn' : '' })).join('')}</div>${me.areas ? `<h4>Aree interne</h4><div class="hq-meters mp-meters">${Object.entries(rules.areas ?? {}).map(([id, label]) => `<div class="hq-meter"><span>${esc(label)}</span><strong>${num(me.areas[id] ?? 50, 0)}</strong><b class="hq-bar"><i style="width:${me.areas[id] ?? 50}%"></i></b></div>`).join('')}</div><p class="mp-note">Se si sentono ascoltate il partito resta unito; sotto 42 crescono le tensioni.</p>` : ''}${me.pending?.length ? `<h4>In arrivo</h4><ul class="mp-list">${me.pending.map(x => `<li><span><strong>${esc(x.hint)}</strong><small>Settimana ${x.due}</small></span></li>`).join('')}</ul>` : ''}<h4>Programma</h4><div class="mp-chips">${me.priorities.map(id => `<span class="mp-tag">${esc(rules.themes[id])}</span>`).join('')}</div>${Object.keys(me.expertise ?? {}).length ? `<h4>Competenze</h4><dl class="hqc-facts">${Object.entries(me.expertise).map(([id, v]) => `<div><dt>${esc(rules.themes[id])}</dt><dd>${num(v, 1)} su 6</dd></div>`).join('')}</dl>` : ''}${me.positions ? `<h4>Posizioni</h4><dl class="hqc-facts">${positions.map(([id, label]) => `<div><dt>${label}</dt><dd>${me.positions[id] ?? 3} su 5</dd></div>`).join('')}</dl>` : ''}` })}
  ${card({ kicker: 'INCARICHI', title: 'Dirigenti e collaboratori', action: '<button type="button" class="text-link" data-mp-goto="t-staff">Cambia un incarico →</button>', body: `<ul class="mp-list">${rules.staff.map(s => { const x = me.staff[s.id]; return x ? person('user', x.name, s.label, s.detail, badge(`${Math.round(x.quality * 100)}%`, x.quality >= 0.6 ? 'good' : 'neutral')) : `<li><span class="mp-person">${partyEmblem(null, 'md')}<span><strong>Vacante</strong><small>${esc(s.label)}</small></span></span></li>`; }).join('')}</ul>` })}
  ${card({ kicker: 'LISTE', title: 'Candidati nei territori', action: '<button type="button" class="text-link" data-mp-goto="t-list">Cambia un candidato →</button>', body: `<ul class="mp-list">${Object.entries(me.slate).map(([tid, c]) => person('user', c.name, m.game.territories.find(t => t.id === tid)?.label ?? '', c.type, `<b class="mp-strength" title="Forza">${c.strength}</b>`)).join('')}</ul>` })}
  </div>`;
}

// ---------- the ranking of the match, or the personal track ----------
function standingBody(m) {
  const g = m.game; const poll = g.poll.latest; const seats = g.seats;
  const rows = [{ id: 'A', name: g.parties.A.name, color: g.parties.A.color, you: m.me === 'A' }, { id: 'B', name: g.parties.B.name, color: g.parties.B.color, you: m.me === 'B' }, ...g.ai.map(a => ({ id: a.id, name: a.name, color: a.color }))].sort((a, b) => (poll[b.id] ?? 0) - (poll[a.id] ?? 0));
  const max = Math.max(...rows.map(r => poll[r.id] ?? 0), 1);
  const hist = g.poll.history.filter(h => h.week >= 0);
  const spark = id => { const pts = hist.map(h => h.shares[id] ?? 0); if (pts.length < 2) return ''; const lo = Math.min(...pts), hi = Math.max(...pts, lo + 0.5); return `<svg class="mp-spark" viewBox="0 0 60 18" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.6" points="${pts.map((v, i) => `${i / (pts.length - 1) * 58 + 1},${16 - (v - lo) / (hi - lo) * 14}`).join(' ')}"/></svg>`; };
  const src = g.election ? 'Risultato delle elezioni' : 'Sondaggio pubblicato (con margine d’errore di circa ±1,5 punti) e proiezione in seggi';
  return `<p class="mp-note">${esc(src)}.</p><p class="mp-note">I partiti già presenti partono dalla supermedia dei sondaggi: è la fotografia di un giorno, non il sondaggio di oggi. Da lì la partita è una simulazione.</p>${g.baseline?.dateLabel ? `<p class="mp-note">Data della fotografia: ${esc(g.baseline.dateLabel)}</p><p class="mp-note">Fonte: ${esc(g.baseline.label)}</p>` : ''}<ul class="mp-table">${rows.map(r => `<li class="${r.you ? 'you' : ''}"><span class="mp-name"><i style="background:${esc(r.color)}"></i>${esc(r.name)}${r.you ? ' (tu)' : ''}</span>${bar(poll[r.id] ?? 0, max, r.color)}<b>${pct(poll[r.id] ?? 0)}</b><span class="mp-seats">${seats[r.id] ?? 0} seggi</span><span class="mp-spark-wrap">${spark(r.id)}</span></li>`).join('')}</ul>`;
}
const goalCard = m => {
  const g = m.game, me = g.status_by_seat[m.me], goal = goalState(m), tie = (g.tiebreaks ?? []).map(x => `<li>${esc(x)}</li>`).join('');
  return card({ kicker: 'IL TRAGUARDO', title: g.objective.label, className: 'mp-objective', body: `<p>${esc(g.objective.detail)}</p><div class="mp-prog"><strong>${esc(goal.text)}</strong>${bar(goal.ratio, 100, g.parties[m.me].color)}<small>${esc(me.detail)}</small></div><p class="mp-note"><b>Che cosa lo muove.</b> ${esc(HINTS[g.objective.id ?? m.config.objective] ?? '')}</p>${g.govt ? `<h4>Percorso verso il Governo</h4>${govtSteps(m)}` : ''}<details class="mp-fold" data-mp-fold="race-how"${S.expanded['race-how'] ? ' open' : ''}><summary><strong>Se nessuno lo raggiunge</strong></summary><div class="mp-fold-body">${m.config.game ? v2.criteriaBlock(m.config) : `<p class="mp-note">Vince chi alla scadenza ha il risultato migliore. Spareggi, nell’ordine:</p><ol class="mp-tie-order">${tie}</ol>`}</div></details>` });
};
export function standingPage(m) {
  const g = m.game, foe = foeOf(m), poll = g.poll.latest, r = m.race, weeksLeft = Math.max(0, g.weeks - g.week + 1), hist = histOf(m), last = hist.at(-1), prev = hist.at(-2), move = prev ? (last.shares[m.me] ?? 0) - (prev.shares[m.me] ?? 0) : null;
  const hero = sectionHero({ kicker: r ? 'IL TUO PERCORSO' : 'CLASSIFICA', title: r ? g.parties[m.me].name : `${g.parties[m.me].name} contro ${g.parties[foe].name}`, lead: r ? (m.config.game === 'partito' ? 'Il confronto con l’altro giocatore si fa alla fine, alla stessa settimana: qui vedi come vai tu.' : 'La tua carriera ha eventi suoi: l’altra corre in parallelo e si confronta alla fine.') : `${g.objective.label}. ${weeksLeft} settimane alla fine.`, icon: 'chart', kpis: [{ label: 'Settimana', value: `${Math.min(g.week, g.weeks)}/${g.weeks}`, note: `${weeksLeft} da giocare`, bar: Math.min(100, g.week / g.weeks * 100) }, { label: 'Sondaggi', value: pct(poll[m.me] ?? 0), note: move === null ? 'prima rilevazione' : `${move >= 0 ? '+' : '−'}${num(Math.abs(move), 1)} in una settimana`, tone: move > 0.05 ? 'good' : move < -0.05 ? 'bad' : '' }, { label: 'Seggi stimati', value: String(g.seats[m.me] ?? 0), note: `su ${g.scenario.seats}` }, r ? { label: 'Avversario', value: r.rival ? `${num(r.rival.pct, 0)}%` : '—', note: 'verso il traguardo' } : { label: g.parties[foe].abbr, value: pct(poll[foe] ?? 0), note: `${g.seats[foe] ?? 0} seggi stimati` }] });
  const territory = g.territories.map(t => { const row = g.poll.territorial?.[t.id] ?? {}, a = row[m.me] ?? 0, b = row[foe] ?? 0; return `<li><span>${esc(t.label)}</span><span class="mp-heat"><i class="a" style="background:${esc(g.parties[m.me].color)}">${pct(a)}</i><i class="b" style="background:${esc(g.parties[foe].color)}">${pct(b)}</i></span><small>${t.seats} seggi</small></li>`; }).join('');
  const moments = momentsOf(m);
  return `${hero}<div class="mp-cols">${goalCard(m)}${card({ kicker: 'ANDAMENTO', title: 'Il consenso, settimana per settimana', body: `${consensusChart(m)}${hist.length > 1 ? '<p class="mp-note">Muovi il selettore per leggere ogni settimana. I cerchi dorati segnano i momenti decisivi.</p>' : ''}` })}</div>
  ${card({ kicker: 'CONSENSO E SEGGI', title: g.election ? 'Risultato delle elezioni' : 'Sondaggio nazionale', body: standingBody(m) })}
  <div class="mp-cols">${r ? '' : card({ kicker: 'CONFRONTO', title: 'I due partiti', body: comparisonTable(m) })}${moments.length ? card({ kicker: 'MOMENTI DECISIVI', title: 'Che cosa ha spostato la partita', body: momentsList(m) }) : ''}${card({ kicker: 'TERRITORI', title: 'Dove sei forte', body: `<ul class="mp-terr">${territory}</ul><p class="mp-note">A sinistra il tuo partito, a destra l’avversario.</p>` })}</div>`;
}
export function chroniclePage(m) {
  const g = m.game, tone = { accordo: 'good', elezioni: 'warn', fine: 'warn' };
  return `${sectionHero({ kicker: 'CRONACA', title: 'Che cosa è successo', lead: 'I fatti pubblici della partita: li leggete entrambi.', icon: 'news', kpis: [{ label: 'Notizie', value: String(g.log.length) }, { label: 'Accordi', value: String(g.negotiations.filter(n => ['accettata', 'conclusa', 'revocata'].includes(n.status)).length), note: 'firmati' }, { label: 'Ultima settimana', value: String(Math.max(0, g.week - 1)), note: `di ${g.weeks}` }] })}${g.myReport ? card({ kicker: 'SOLO PER TE', title: `Il tuo rapporto della settimana ${g.myReport.week}`, body: report(g.myReport, 'Effetti delle tue scelte') }) : ''}${card({ kicker: 'IN PUBBLICO', title: 'Settimana per settimana', body: `<div class="hq-log-list">${[...g.log].reverse().map(l => `<article class="hq-log tone-${tone[l.kind] ?? 'neutral'}"><time>${l.week ? `S${l.week}` : 'Via'}</time><div><strong>${esc(localeOf().startsWith('it') ? l.text.replace(/(\d)\.(\d+)%/g, '$1,$2%') : l.text)}</strong></div></article>`).join('') || '<p class="quiet-copy">La cronaca comincia con la prima settimana.</p>'}</div>` })}`;
}

// ---------- negotiations ----------
function dealSides(m, n) {
  const g = m.game; const t = n.terms; const lab = ids => (ids ?? []).map(id => g.territories.find(x => x.id === id)?.label).filter(Boolean).join(', ');
  const from = g.parties[n.from].name, to = g.parties[n.to].name; const offers = [], asks = [];
  if (t.give?.length) offers.push(`${from} lascia la lista in ${lab(t.give)}`);
  if (t.take?.length) asks.push(`${to} lascia la lista in ${lab(t.take)}`);
  if (t.payment) offers.push(`un compenso di ${euro(t.payment)} dalla tesoreria di ${from}`);
  if (['sostegno', 'governo', 'alleanza'].includes(n.type)) offers.push(`i seggi di ${from} contano con quelli di ${to} in assemblea`);
  if (n.type === 'voto') offers.push(`i voti di ${from} sulla riforma «${S.rules.reforms.find(r => r.id === t.reform)?.label ?? ''}»`);
  if (n.type === 'voto' || n.type === 'sostegno') asks.push(`${to} accetta l’accordo e ne risponde fino alla scadenza`);
  return { offers, asks };
}
const sides = (offers, asks, give, take) => { const list = x => (x.length ? x : ['nessuna contropartita materiale']).map(t => `<li>${esc(t)}</li>`).join(''); return `<div class="mp-deal-terms"><div><span>${give}</span><ul>${list(offers)}</ul></div><div><span>${take}</span><ul>${list(asks)}</ul></div></div>`; };
function dealCard(m, n) {
  const g = m.game, mine = n.from === m.me, spec = S.rules.dealTypes.find(d => d.id === n.type), { offers, asks } = dealSides(m, n), live = n.status === 'proposta', deal = g.deals.find(x => x.id === n.id);
  const acts = live && !mine ? `<button type="button" class="primary-button" data-mp-deal="${n.id}" data-act="accetta">Accetta</button><button type="button" class="secondary-button" data-mp-deal="${n.id}" data-act="rifiuta">Rifiuta</button><button type="button" class="ghost-button" data-mp-deal="${n.id}" data-act="controproposta">Rispondi con i termini del modulo</button>` : live ? `<button type="button" class="ghost-button" data-mp-deal="${n.id}" data-act="ritira">Ritira la proposta</button>` : n.status === 'accettata' ? `<button type="button" class="ghost-button danger" data-mp-revoke="${n.id}">Ritira il sostegno</button>` : '';
  const left = deal && n.status === 'accettata' && deal.until != null ? Math.max(0, deal.until - g.week + 1) : null;
  const terms = [n.terms.weeks ? `Durata: ${n.terms.weeks} settimane${left != null ? `, ne restano ${left}` : ''}` : '', live ? `Scade alla settimana ${n.expires}` : ''].filter(Boolean).join(' · ');
  return `<li class="mp-deal" data-status="${esc(n.status)}"><header><span class="mp-person">${partyEmblem(mine ? mineOf(m) : rivalOf(m), 'md')}<span><strong>${esc(spec?.label ?? n.type)}</strong><small>${mine ? 'Proposta tua' : `Proposta di ${esc(g.parties[n.from].name)}`}</small></span></span>${badge(DEAL_STATUS[n.status] ?? n.status, n.status === 'accettata' ? 'good' : live ? 'warn' : 'neutral')}</header>${sides(offers, asks, 'Offre', 'Chiede')}<small>${esc(terms)}</small>${spec?.detail ? `<small>${esc(spec.detail)}</small>` : ''}<details class="mp-fold" data-mp-fold="deal-${n.id}"${S.expanded[`deal-${n.id}`] ? ' open' : ''}><summary><strong>Come è andata</strong><small>${n.history.length} passaggi</small></summary><ol class="mp-timeline">${n.history.map(h => `<li><b>Settimana ${h.week}</b> ${h.seat ? esc(h.seat === m.me ? 'Tu' : g.parties[h.seat].name) : 'Il sistema'}: ${esc(h.action)}</li>`).join('')}</ol></details>${acts ? `<div class="mp-actions">${acts}</div>` : ''}</li>`;
}
export function dealsPage(m) {
  const g = m.game, foe = foeOf(m), D = S.deal, rules = S.rules, spec = rules.dealTypes.find(d => d.id === D.type);
  const filters = [['tutte', 'Tutte', () => true], ['attive', 'In vigore', n => n.status === 'accettata'], ['attesa', 'In attesa', n => n.status === 'proposta'], ['chiuse', 'Chiuse', n => !['accettata', 'proposta'].includes(n.status)]];
  const cur = filters.find(f => f[0] === S.dealFilter) ?? filters[0], list = [...g.negotiations].reverse().filter(cur[2]).map(n => dealCard(m, n)).join('');
  const zones = key => g.territories.map(t => `<label class="mp-check"><input type="checkbox" data-mp-deal-t="${key}" value="${t.id}"${D[key].includes(t.id) ? ' checked' : ''} />${esc(t.label)}</label>`).join('');
  const { offers, asks } = dealSides(m, { type: D.type, from: m.me, to: foe, terms: dealTerms() });
  const form = m.status === 'running' ? card({ kicker: 'NUOVA PROPOSTA', title: `Destinatario: ${g.parties[foe].name}`, body: `<label class="mp-field"><span>Tipo di accordo</span><select data-mp-deal-type>${rules.dealTypes.map(d => `<option value="${d.id}"${D.type === d.id ? ' selected' : ''}>${esc(d.label)}</option>`).join('')}</select><small class="mp-note">${esc(spec.detail)}</small></label>${spec.needsWeeks ? `<label class="mp-field"><span>Durata: <b>${D.weeks}</b> settimane</span><input type="range" min="1" max="${Math.min(20, g.weeks)}" value="${D.weeks}" data-mp-deal-weeks /></label>` : ''}${spec.needsTerritories ? `<div class="mp-field"><span>Tu lasci la lista in</span><div class="mp-checks">${zones('give')}</div></div><div class="mp-field"><span>L’avversario lascia la lista in</span><div class="mp-checks">${zones('take')}</div></div>` : ''}${spec.needsReform ? `<label class="mp-field"><span>Riforma</span><select data-mp-deal-reform>${rules.reforms.map(x => `<option value="${x.id}"${(D.reform || g.objective.reform?.id) === x.id ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}</select></label>` : ''}<label class="mp-field"><span>Compenso dalla tua cassa (€)</span><input type="number" min="0" step="100" value="${D.payment}" data-mp-deal-pay /></label>${sides(offers, asks, 'Offri', 'Chiedi')}<p class="mp-note">Costa ${({ alleanza: 1, sostegno: 2, governo: 2, voto: 1 })[D.type]} di capitale politico (1 a chi accetta). Romperlo dopo costa ${rules.dealLimits.breakReputation} di reputazione e ${rules.dealLimits.breakCapital} di capitale.</p><div class="mp-actions"><button type="button" class="primary-button" data-mp-deal-send${S.busy ? ' disabled' : ''}>Invia la proposta ${arrow(15)}</button></div>` }) : '';
  const active = g.negotiations.filter(filters[1][2]).length, wait = g.negotiations.filter(filters[2][2]);
  return `${sectionHero({ kicker: 'TRATTATIVE', title: active ? `${active} ${active === 1 ? 'accordo in vigore' : 'accordi in vigore'}` : 'Nessun accordo in vigore', lead: m.race && m.config.game === 'partito' ? 'Nel tuo percorso l’avversario è rappresentato dal suo partito pubblico: risponde il sistema, non il giocatore.' : 'Alleanze, sostegni e voti: ogni accordo ha un prezzo e una scadenza.', icon: 'link', kpis: [{ label: 'Da leggere', value: String(wait.filter(n => n.to === m.me).length), note: 'proposte ricevute' }, { label: 'In attesa', value: String(wait.filter(n => n.from === m.me).length), note: 'proposte inviate' }, { label: 'Capitale politico', value: num(g.me.res.capital, 1), note: 'per trattare' }, { label: 'Cassa', value: euro(g.me.res.treasury), note: 'per i compensi' }] })}<div class="mp-cols">${form}${card({ kicker: 'STORICO', title: 'Proposte e accordi', body: `<div class="mp-chips" role="group" aria-label="Filtro">${filters.map(f => `<button type="button" class="mp-chip-btn${f[0] === cur[0] ? ' active' : ''}" data-mp-dealfilter="${f[0]}" aria-pressed="${f[0] === cur[0]}">${f[1]} (${g.negotiations.filter(f[2]).length})</button>`).join('')}</div>${list ? `<ul class="mp-deals">${list}</ul>` : empty('Nessuna trattativa in questa categoria.')}` })}</div>`;
}

// ---------- the room before the match ----------
// The rules in words. A match of the second version uses the same function as the wizard; an older one shows its own terms (scenario, mode, turn), exactly as it was created.
export function rulesFacts(m) {
  const c = m.config, r = S.rules, reform = c.reform ? r.reforms.find(x => x.id === c.reform)?.label : null;
  if (c.game) return v2.facts([...v2.termsOf(c, r), c.scenario !== 'nazionale' ? ['Livello', scenarioLabel(c.scenario)] : null, c.place ? ['Comune', c.place.name] : null, ['Ricompense con video', 'disattivate in questa sfida']]);
  const sc = r.scenarios.find(s => s.id === c.scenario);
  return v2.facts([['Livello', `${sc?.label ?? c.scenario}, ${sc?.seats} seggi`], ['Traguardo', `${r.objectives.find(o => o.id === c.objective)?.label ?? ''}${reform ? ` («${reform}»)` : ''}`], ['Modalità', r.modes.find(x => x.id === c.mode)?.label], ['Durata', `${c.weeks} settimane`], ['Tempo per ogni turno', turnLabel(c.turnHours)], ['Turno non confermato', r.timeouts.find(t => t.id === c.timeout)?.label], ['Ricompense con video', 'disattivate in questa sfida']]);
}
function facesCard(m) {
  const side = (p, you) => `<div class="mp-face${you ? ' you' : ''}" style="--c:${esc(p?.color ?? '#8c988b')}">${p?.avatar ? `<div class="mp-figure">${avatarFullSvg(avatarForGender(p.avatar, p.gender), { size: 220, label: `Figura intera di ${p.leader ?? p.name}` })}</div>` : `<div class="mp-figure is-empty">${p ? monogram(p.leader ?? p.name, 96) : partyEmblem(null, 'lg')}</div>`}<div class="mp-face-copy"><strong>${esc(p?.leader ?? (p ? p.name : 'Posto libero'))}</strong><span>${p ? partyEmblem(p, 'sm') : ''}<b>${esc(p?.party ?? 'Avversario da trovare')}</b></span><small>${esc(you ? 'Tu' : p?.name ?? 'In attesa…')}</small>${badge(p?.startConfirmed ? 'Regole confermate' : p ? 'Deve confermare' : 'In attesa', p?.startConfirmed ? 'good' : 'warn')}${accountLine(p)}</div></div>`;
  return `<section class="mp-faces" aria-label="I due sfidanti">${side(mineOf(m), true)}<span class="mp-duel-vs" aria-hidden="true">VS</span>${side(rivalOf(m), false)}</section>`;
}
const aiPick = attrs => `<div class="mp-ai-pick"><select data-mp-ai-level aria-label="Livello dell’AI">${S.rules.aiLevels.map(l => `<option value="${l.id}"${l.id === 'medio' ? ' selected' : ''}>${esc(l.label)}</option>`).join('')}</select><button type="button" class="primary-button" ${attrs}>Gioca contro l’AI</button></div>`;
export { aiPick };
export function lobbyPage(m) {
  const me = mineOf(m), rival = rivalOf(m), cfg = m.config, waited = Math.floor((Date.now() - (S.waitSince[m.id] ?? Date.now())) / 1000), limit = JSON.parse(localStorage.getItem('politicando.mp.wait') || '{}')[m.id] ?? 45;
  const lobby = m.status === 'lobby', gone = m.status === 'abandoned', code = S.codeInfo?.[m.id];
  const wait = lobby ? `<div class="mp-wait"><span class="mp-spinner" aria-hidden="true"></span><div><strong>${m.visibility === 'open' ? 'La partita è fra quelle aperte' : 'Aspettiamo il secondo giocatore'}</strong><small>${m.visibility === 'open' ? `In attesa da ${waited} secondi: chiunque può accettarla.` : 'Quando entra, confermate le regole e si comincia.'}</small></div></div>` : '';
  const invite = lobby && m.owner ? `<div class="mp-code"><span class="section-kicker">CODICE D’INVITO</span>${code?.code ? `<strong data-mp-code>${esc(code.code)}</strong><small>Vale fino al ${esc(new Date(code.codeExpires).toLocaleString(localeOf(), { dateStyle: 'medium', timeStyle: 'short' }))} e si usa una volta sola.</small><div class="mp-actions"><button type="button" class="primary-button" data-mp-share="${esc(code.link)}">Condividi l’invito</button><button type="button" class="secondary-button" data-mp-copy="${esc(code.code)}">Copia il codice</button><button type="button" class="secondary-button" data-mp-copy="${esc(code.link)}">Copia il collegamento</button></div>` : '<small>Il codice si vede una volta sola, quando lo crei. Se l’hai perso, creane un altro: il vecchio smette di valere.</small>'}<div class="mp-actions"><button type="button" class="${code?.code ? 'ghost-button' : 'secondary-button'}" data-mp-invite>Crea un nuovo codice</button></div></div>` : '';
  const offer = lobby && m.owner && waited >= limit && !S.waitChoice[m.id] ? `<div class="mp-offer" role="alert"><strong>Non è ancora entrato nessuno</strong><p>Puoi continuare ad aspettare oppure cominciare subito contro l’AI: in quel caso la partita non conta per la classifica.</p><div class="mp-actions"><button type="button" class="secondary-button" data-mp-keep-waiting="${esc(m.id)}">Continua ad aspettare</button>${aiPick(`data-mp-to-ai="${esc(m.id)}"`)}</div></div>` : '';
  const ready = m.status === 'ready' ? `<div class="mp-confirm"><p class="mp-note">${me?.startConfirmed ? 'Hai confermato.' : 'Leggi le regole e conferma: dopo non cambiano più.'} ${rival?.startConfirmed ? `${esc(rival.name)} ha già confermato.` : `${esc(rival?.name ?? 'L’avversario')} non ha ancora confermato.`}</p><div class="mp-actions"><button type="button" class="primary-button" data-mp-start="${esc(m.id)}"${me?.startConfirmed || S.busy ? ' disabled' : ''}${S.busy === 'start' ? ' aria-busy="true"' : ''}>${me?.startConfirmed ? 'In attesa dell’avversario…' : `Confermo e comincio ${arrow(15)}`}</button></div></div>` : '';
  const live = cfg.format === 'live' && !gone ? `<p class="mp-note"><b>Partita in diretta:</b> comincia solo con entrambi collegati. La sala resta aperta ${S.rules.v2.liveLobbyMinutes} minuti.</p>` : '';
  return `${sectionHero({ kicker: cfg.game ? v2.modeLine(cfg, S.rules).toUpperCase() : `PRIMA VERSIONE · ${scenarioLabel(cfg.scenario).toUpperCase()}`, title: gone ? 'Partita annullata' : m.status === 'ready' ? 'Tutto pronto: conferma le regole' : 'Sala d’attesa', lead: gone ? 'Non è mai cominciata: non lascia tracce in classifica.' : 'Si comincia quando tutti e due avete confermato le regole.', icon: 'users' })}${facesCard(m)}<div class="mp-cols">${card({ kicker: 'LE REGOLE', title: S.rules.objectives.find(o => o.id === cfg.objective)?.label ?? 'La partita', body: `${rulesFacts(m)}${cfg.game ? `<details class="mp-fold" data-mp-fold="lobby-how"${S.expanded['lobby-how'] ? ' open' : ''}><summary><strong>Come si decide chi vince</strong></summary><div class="mp-fold-body">${v2.criteriaBlock(cfg)}</div></details>` : ''}` })}${gone ? card({ kicker: 'E ADESSO', title: 'Un’altra partita', body: '<div class="mp-actions"><button type="button" class="primary-button" data-mp-view="home">Torna al Multiplayer</button></div>' }) : card({ kicker: m.status === 'ready' ? 'CONFERMA' : 'IN ATTESA', title: m.status === 'ready' ? 'Si parte insieme' : 'Invita e aspetta', body: `${wait}${live}${offer}${ready}${invite}<div class="mp-actions"><button type="button" class="ghost-button danger" data-mp-abandon="${esc(m.id)}">Annulla la partita</button></div>` })}</div>${quickBlock(m)}`;
}

// ---------- the end ----------
const resultActions = m => `<div class="mp-actions"><button type="button" class="primary-button" data-mp-rematch>${m.mode === 'ai' ? 'Rivincita contro l’AI' : 'Chiedi la rivincita'} ${arrow(15)}</button><button type="button" class="secondary-button" data-mp-new="">Nuova partita</button><button type="button" class="ghost-button" data-mp-view="home">Torna al Multiplayer</button></div>`;
export const finalSide = ({ p, you, winner, rows }) => `<div class="mp-final-side${winner ? ' winner' : ''}" style="--c:${esc(p?.color ?? '#8c988b')}">${p?.avatar ? `<div class="mp-figure">${avatarFullSvg(avatarForGender(p.avatar, p.gender), { size: 200, label: `Figura intera di ${p.leader}` })}</div>` : `<div class="mp-figure is-empty">${monogram(p?.leader ?? p?.name ?? '?', 88)}</div>`}<div class="mp-face-copy">${winner ? badge('Vincitore', 'good') : ''}<strong>${esc(p?.leader ?? p?.name ?? 'Giocatore')}</strong><span>${partyEmblem(p, 'sm')}<b>${esc(p?.party ?? '')}</b></span>${you ? '<small>Tu</small>' : ''}${accountLine(p)}</div><dl class="hqc-facts">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>`;
export function resultPage(m) {
  if (m.result?.kind === 'tracks') return `${v2.raceResult(m, S.rules, finalSide, resultActions(m))}${m.game?.myReport ? card({ kicker: 'SOLO PER TE', title: 'Il tuo ultimo rapporto', body: report(m.game.myReport, `Settimana ${m.game.myReport.week}`) }) : ''}${quickBlock(m)}`;
  const g = m.game, w = g.winner, won = w.seat === m.me, foe = foeOf(m), last = histOf(m).at(-1), [end, tone] = END_TEXT[w.reason] ?? ['Sfida conclusa', 'neutral'];
  const reasons = { obiettivo: 'Ha raggiunto il traguardo per primo.', scadenza: 'Nessuno ha raggiunto il traguardo: alla scadenza ha il risultato migliore.', forfait: 'L’avversario ha perso per forfait (turni non giocati).', abbandono: 'L’avversario ha lasciato la partita.' };
  const side = (p, seat) => { const st = g.status_by_seat[seat]; return finalSide({ p, you: seat === m.me, winner: w.seat === seat, rows: [[g.election ? 'Voti' : 'Consenso', pct((g.election ? g.election.national[seat] : last?.shares[seat]) ?? 0)], ['Seggi', String((g.election ? g.election.seats[seat] : g.seats[seat]) ?? 0)], ['Traguardo', st.reached ? 'raggiunto' : st.target ? `${num(st.value, 1)} su ${num(st.target, 0)}` : num(st.value, 1)]] }); };
  const deals = g.negotiations, signed = deals.filter(n => ['accettata', 'conclusa', 'revocata'].includes(n.status));
  return `<section class="sx-card mp-final tone-${won ? 'good' : 'bad'}"><span class="section-kicker">${won ? 'VITTORIA' : 'SCONFITTA'} · PARTITA CONCLUSA</span><h2>${esc(g.parties[w.seat].name)} vince la partita</h2><p>${badge(end, tone)} ${esc(reasons[w.reason] ?? '')}</p>${w.objective ? `<p>${esc(w.objective)}</p>` : ''}${w.tiebreak ? `<p>Criterio decisivo: ${esc(w.tiebreak.toLowerCase())}.</p>` : ''}<div class="mp-final-sides">${side(mineOf(m), m.me)}<span class="mp-duel-vs" aria-hidden="true">VS</span>${side(rivalOf(m), foe)}</div>${resultActions(m)}</section>
  <div class="mp-cols">${card({ kicker: 'ANDAMENTO', title: 'Come si è arrivati qui', body: consensusChart(m) })}${card({ kicker: 'CONFRONTO FINALE', title: 'I due partiti', body: comparisonTable(m) })}${card({ kicker: 'MOMENTI DECISIVI', title: 'Che cosa ha spostato la partita', body: momentsList(m) })}${card({ kicker: 'ACCORDI E NUMERI', title: 'La partita in breve', body: `${signed.length ? `<ul class="mp-lines">${signed.map(n => `<li><b>${esc(DEAL_STATUS[n.status])}</b> ${esc(S.rules.dealTypes.find(d => d.id === n.type)?.label ?? n.type)}: ${esc(g.parties[n.from].name)} e ${esc(g.parties[n.to].name)}</li>`).join('')}</ul>` : '<p class="mp-note">Nessun accordo è stato firmato.</p>'}${v2.facts([['Settimane giocate', `${Math.min(g.week, g.weeks)} di ${g.weeks}`], ['Trattative aperte', String(deals.length)], ['Accordi firmati', String(signed.length)], ['Seme della partita', m.seed ?? '']])}<p class="mp-note">Il risultato è registrato e non cambia più. Con il seme, ora pubblico, la partita si può ricostruire.</p>` })}</div>${quickBlock(m)}`;
}

// ---------- which page ----------
export function matchPage(m) {
  if (m.result?.kind === 'tracks' || (m.game && m.status === 'finished')) return resultPage(m);
  if (!m.game || !['running', 'finished'].includes(m.status)) return lobbyPage(m);
  // the personal track is over but the match is not: the result comes with the comparison
  if (m.race?.mine && m.race.mine.status !== 'running') return `${sectionHero({ kicker: v2.modeLine(m.config, S.rules).toUpperCase(), title: m.race.mine.reached ? 'Hai raggiunto il traguardo' : 'Hai giocato tutte le settimane', lead: m.race.mine.reached ? 'Il server sta verificando: la partita si chiude da sola.' : m.race.clock === 'turn' ? 'Il risultato arriva quando anche l’avversario ha finito, confrontando i due percorsi alla stessa settimana.' : 'Il risultato arriva alla scadenza, confrontando i due percorsi alla stessa settimana.', icon: 'flag', kpis: [{ label: 'Il tuo percorso', value: `${num(m.race.mine.pct, 0)}%`, note: 'verso il traguardo' }, { label: m.race.clock === 'turn' ? 'Turno dell’avversario' : 'Scadenza', value: timer(m.deadline), note: 'tempo reale' }] })}${versusBand(m)}${goalCard(m)}${quickBlock(m)}${leaveRow(m)}`;
  const page = matchPages(m).some(([id]) => id === S.tab) ? S.tab : 'turno';
  return ({ turno: turnPage, partito: partyPage, trattative: dealsPage, classifica: standingPage, cronaca: chroniclePage })[page](m);
}
