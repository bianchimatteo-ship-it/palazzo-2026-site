// The weekly report as a political newspaper: a front page whose headline depends on what really moved during the week, then the two areas of the game, «Il tuo partito e la tua carriera» and
// «Le istituzioni e i territori che amministri» (only the offices the player really holds). Everything is read from the state: the deltas and the lines of the week (game.lastReport), the polls, the
// organisation of the party and the entities of the player; a figure that the engine does not have is not shown and a headline never tells what did not happen. Pure (no store, no DOM).
import { esc, signed } from './charts.js?v=20261205-3';
import { kpiStrip } from './sections-kit.js?v=20261205-3';
import { STAT_LABELS } from '../data/simulation/career-rules.js?v=20261205-3';
import { powerProfile } from '../core/powers.js?v=20261205-3';
import { formatDate } from '../core/time.js?v=20261205-3';

const hash = text => { let n = 2166136261; for (const char of String(text)) { n ^= char.charCodeAt(0); n = Math.imul(n, 16777619) >>> 0; } return n >>> 0; };
const variant = (list, seed) => list[hash(seed) % list.length];
const finite = value => Number.isFinite(Number(value)) && value !== null && value !== '';
const dec = (value, digits = 1) => (Math.round(Number(value) * 10 ** digits) / 10 ** digits).toLocaleString('it-IT', { maximumFractionDigits: digits });
const last = list => (Array.isArray(list) && list.length ? list.at(-1) : null);
const before = list => (Array.isArray(list) && list.length > 1 ? list.at(-2) : null);
const seriesValue = item => (finite(item) ? Number(item) : finite(item?.value) ? Number(item.value) : finite(item?.members) ? Number(item.members) : null);

// What the week says about the player's party in the polls (the last survey, when it is the one of this week).
function pollOf(state, report) {
  const player = state.world?.parties?.find(item => item.isPlayer);
  const poll = state.world?.polls?.at(-1);
  const row = player && poll ? poll.results?.find(item => item.partyId === player.id) : null;
  return row && poll.week >= (report.week ?? 0) - 1 ? { party: player.label, share: Number(row.share), delta: Number(row.delta ?? 0), why: (poll.why ?? []).slice(0, 3) } : null;
}

// The headline of the front page: the strongest thing that really happened (a move of the party in the polls, a stat of the player, a decision that waits), else a calm week.
export function paperHeadline(state) {
  const report = state.game?.lastReport;
  if (!report) return null;
  const seed = `${report.week}|${state.game.party?.partyId ?? ''}`;
  const poll = pollOf(state, report);
  const metrics = Object.entries(report.deltas ?? {}).filter(([key, delta]) => STAT_LABELS[key] && Math.abs(delta) >= 0.3).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const reasons = state.game.whyLast?.entries ?? [];
  // each piece of a headline is its own text (a name or a label never glued to a sentence), so every language can translate the pieces
  if (poll && Math.abs(poll.delta) >= 0.4 && (!metrics.length || Math.abs(poll.delta) >= Math.abs(metrics[0][1]) * 0.6)) {
    const up = poll.delta > 0;
    const tail = up ? variant(['guadagna terreno nei sondaggi', `risale: ${signed(poll.delta)} punti in una settimana`, 'ottiene sondaggi favorevoli'], seed) : variant(['perde consensi nei sondaggi', `flette: ${signed(poll.delta)} punti in una settimana`, 'vive una settimana difficile nei sondaggi'], seed);
    return { tone: up ? 'up' : 'down', kicker: 'SONDAGGI', title: [poll.party, tail], deck: [poll.party, `è al ${dec(poll.share)}% nei sondaggi (${signed(poll.delta)} sull’ultima rilevazione)`], why: poll.why.map(entry => ({ label: entry.label, delta: entry.delta })) };
  }
  if (metrics.length) {
    const [key, delta] = metrics[0], label = STAT_LABELS[key], up = delta > 0;
    const why = reasons.filter(entry => entry.metric === key).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 3);
    const prefix = up ? variant(['Cresce', 'Sale', 'Passo avanti su'], seed) : variant(['Cala', 'Scende', 'Passo indietro su'], seed);
    return { tone: up ? 'up' : 'down', kicker: 'LA TUA CARRIERA', title: [prefix, label, `${signed(delta)} in una settimana`], deck: why.length ? ['Hanno inciso:'] : ['Effetto combinato degli eventi della settimana.'], why: why.map(entry => ({ label: entry.source, delta: entry.delta })) };
  }
  const ask = (report.lines ?? []).find(line => /^Nuova decisione|^Urgente/i.test(line));
  if (ask) return { tone: 'ask', kicker: 'IN AGENDA', title: [variant(['Una decisione attende il tuo parere', 'Si apre un tavolo che ti riguarda', 'Sul tuo tavolo una scelta da fare'], seed)], deck: [ask.replace(/^(Nuova decisione|Urgente): ?/i, '')], why: [] };
  return { tone: 'flat', kicker: 'LA SETTIMANA', title: [variant(['Settimana senza scosse', 'Calma apparente nel tuo partito', 'Nessun terremoto politico questa settimana'], seed)], deck: ['Nessun indicatore personale si è mosso in modo rilevante.'], why: [] };
}

// Which lines of the week belong to which area of the newspaper (by what they talk about; the text is always the engine's, never invented).
const PARTY_LINE = /\b(partito|iscritti|corrent[ei]|area interna|congresso|comitat[oi]|segretari[oa]|sondagg|consens|militanti|sezion[ei]|candidatur|lista)\b/i;
const OFFICE_LINE = /\b(comune|provincia|regione|giunta|consiglio|governo|parlament|camera|senato|ministr|legge|bilancio|impegno|opera|opere|cittadin|amministraz|assessor|sindac)\b/i;
export function paperLines(report) {
  const lines = (report?.lines ?? []).slice(0, 12);
  const party = [], office = [], other = [];
  for (const line of lines) (PARTY_LINE.test(line) ? party : OFFICE_LINE.test(line) ? office : other).push(line);
  return { party, office, other };
}

const lineItem = line => { const tagged = /^(Senza una tua decisione|Nuova decisione): (.*)$/s.exec(line); const kind = /^(Entrate|Bilancio|Spesa|Fondi)/i.test(line) ? 'money' : tagged?.[1] === 'Senza una tua decisione' ? 'auto' : /^Nuova decisione|^Urgente/i.test(line) ? 'ask' : 'plain'; return `<li class="weekly-line weekly-${kind}">${tagged ? `<span class="weekly-tag">${esc(tagged[1])}</span> <span>${esc(tagged[2])}</span>` : esc(line)}</li>`; };
const brief = lines => (lines.length ? `<ul class="report-lines weekly-lines paper-briefs">${lines.map(lineItem).join('')}</ul>` : '');

// The party and the career: only figures that exist.
export function partyKpis(state) {
  const game = state.game, report = game.lastReport ?? {}, org = game.party?.org ?? {};
  const poll = pollOf(state, report);
  const memberSeries = (org.membersHistory ?? []).map(seriesValue).filter(finite);
  const members = finite(org.members) ? Number(org.members) : memberSeries.at(-1) ?? null;
  const memberDelta = memberSeries.length > 1 ? memberSeries.at(-1) - memberSeries.at(-2) : null;
  const relations = Object.fromEntries((game.relations ?? []).map(item => [item.id, item]));
  return [
    poll ? { label: 'Consenso', value: `${dec(poll.share)}%`, delta: poll.delta, goodUp: true, bar: Math.min(100, poll.share * 2), note: poll.party } : null,
    finite(members) ? { label: 'Iscritti', value: Math.round(members).toLocaleString('it-IT'), delta: memberDelta, goodUp: true } : null,
    finite(game.resources?.funds) ? { label: 'Fondi personali', value: `${Math.round(game.resources.funds).toLocaleString('it-IT')} €`, note: 'a tua disposizione' } : null,
    finite(game.resources?.politicalCapital) ? { label: 'Capitale politico', value: dec(game.resources.politicalCapital, 0), bar: Math.min(100, game.resources.politicalCapital) } : null,
    finite(org.cohesion) ? { label: 'Coesione interna', value: dec(org.cohesion, 0), ring: true, bar: Math.min(100, org.cohesion), tone: org.cohesion < 40 ? 'bad' : org.cohesion < 55 ? 'warn' : '' } : null,
    relations.leadership && finite(relations.leadership.value) ? { label: 'Rapporti con la dirigenza', value: dec(relations.leadership.value, 0), ring: true, bar: Math.min(100, relations.leadership.value) } : null,
    relations.rival && finite(relations.rival.value) ? { label: String(relations.rival.label ?? 'Rivale').split(' · ')[0], value: dec(relations.rival.value, 0), note: 'rapporti col rivale interno', bar: Math.min(100, relations.rival.value) } : null
  ].filter(Boolean);
}

const KIND_LABEL = { comune: 'Comune', provincia: 'Provincia', regione: 'Regione', europa: 'Parlamento europeo' };
// The entities of the player: ONLY the active ones (a Comune or a Region the player does not hold is never shown as his or hers).
export function officeCards(state, report) {
  const power = powerProfile(state);
  const cards = [];
  for (const inst of (state.local?.institutions ?? []).filter(item => item.status === 'active')) {
    const sat = finite(inst.life?.sat) ? Number(inst.life.sat) : null;
    const prevSat = (inst.life?.snaps ?? []).length > 1 ? Number(inst.life.snaps.at(-2)?.sat) : finite(inst.life?.satStart) ? Number(inst.life.satStart) : null;
    const works = (inst.works ?? []).length;
    const open = (inst.commitments ?? []).filter(item => !item.done && !['done', 'rispettato', 'rispettata'].includes(item.status)).length;
    const since = report?.date ? new Date(Date.parse(`${report.date}T12:00:00Z`) - 7 * 86400000).toISOString().slice(0, 10) : null;
    const news = (inst.history ?? []).filter(item => !since || item.date > since).slice(-2).map(item => item.text);
    const head = inst.executive?.leader === 'player';
    cards.push({
      title: inst.name, kicker: KIND_LABEL[inst.kind] ?? 'Ente', role: head ? (inst.kind === 'comune' ? 'Sindaco' : 'Alla guida') : (inst.playerRole ? String(inst.playerRole).replace(/^./, c => c.toUpperCase()) : power.label),
      kpis: [
        sat !== null ? { label: 'Soddisfazione', value: `${dec(sat, 0)}%`, delta: prevSat !== null && prevSat !== sat ? sat - prevSat : null, goodUp: true, ring: true, bar: sat } : null,
        finite(inst.budget?.margin) ? { label: 'Margine di bilancio', value: `${dec(inst.budget.margin, 0)}%`, tone: inst.budget.margin < 20 ? 'bad' : '', ring: true, bar: Math.max(0, Math.min(100, inst.budget.margin)) } : null,
        works ? { label: 'Opere', value: String(works), note: 'in programma o in corso' } : null,
        open ? { label: 'Impegni aperti', value: String(open), tone: open > 4 ? 'warn' : '' } : null,
        finite(inst.pressure) ? { label: 'Pressione sociale', value: dec(inst.pressure, 0), goodUp: false, bar: Math.min(100, inst.pressure), tone: inst.pressure > 60 ? 'warn' : '' } : null
      ].filter(Boolean),
      news
    });
  }
  // The national seat: the Chambers and, only for who sits in the Government, the Government.
  const seat = state.parliament?.player;
  if (seat?.chamber && power.national) {
    const gov = state.parliament?.government;
    const society = state.society;
    const history = society?.history ?? [];
    const moved = key => (last(history) && before(history) && finite(last(history)[key]) && finite(before(history)[key]) ? Number(last(history)[key]) - Number(before(history)[key]) : null);
    cards.push({
      title: seat.chamber === 'senato' ? 'Senato della Repubblica' : 'Camera dei deputati', kicker: 'Parlamento', role: power.premier ? 'Presidente del Consiglio' : power.minister ? 'Ministro' : power.label,
      kpis: [
        gov && finite(gov.stability) ? { label: 'Stabilità del governo', value: `${dec(gov.stability, 0)}%`, ring: true, bar: gov.stability, tone: gov.stability < 40 ? 'bad' : '', note: gov.status === 'active' ? 'in carica' : String(gov.status ?? '') } : null,
        finite(society?.satisfaction) ? { label: 'Soddisfazione dei cittadini', value: `${dec(society.satisfaction)}%`, delta: moved('satisfaction'), goodUp: true, ring: true, bar: society.satisfaction } : null,
        finite(society?.trust) ? { label: 'Fiducia nelle istituzioni', value: `${dec(society.trust)}%`, delta: moved('trust'), goodUp: true, ring: true, bar: society.trust } : null,
        finite(society?.economy?.deficit) ? { label: 'Deficit pubblico', value: `${dec(society.economy.deficit)}%`, delta: moved('deficit'), goodUp: false, note: 'in % del PIL' } : null
      ].filter(Boolean),
      news: []
    });
  }
  return cards;
}

const card = item => `<article class="paper-office"><header><span class="paper-kicker">${esc(item.kicker)}</span><h4>${esc(item.title)}</h4><small>${esc(item.role)}</small></header>${kpiStrip(item.kpis, { label: item.title, className: 'paper-kpis' })}${item.news.length ? `<ul class="paper-news">${item.news.map(text => `<li>${esc(text)}</li>`).join('')}</ul>` : ''}</article>`;

export function renderWeeklyPaper(state, { metricsHtml = '' } = {}) {
  const game = state.game, report = game.lastReport;
  const lead = paperHeadline(state);
  const lines = paperLines(report);
  const kpis = partyKpis(state);
  const offices = officeCards(state, report);
  return `
    <header class="weekly-head paper-masthead"><span class="section-kicker">RASSEGNA STAMPA · SETTIMANA ${report.week}</span>${report.date ? ` <time class="paper-date" datetime="${esc(report.date)}">${esc(formatDate(report.date))}</time>` : ''}<h2 id="report-title">La rassegna della settimana</h2></header>
    <div class="weekly-body paper" tabindex="0">
      <section class="paper-lead tone-${esc(lead.tone)}" aria-label="Prima pagina"><span class="paper-kicker">${esc(lead.kicker)}</span><h3>${lead.title.map(part => `<span>${esc(part)}</span>`).join(' ')}</h3><p>${lead.deck.map(part => `<span>${esc(part)}</span>`).join(' ')}</p>${lead.why.length ? `<ul class="paper-why">${lead.why.map(entry => `<li><span>${esc(entry.label)}</span> <b>${signed(entry.delta)}</b></li>`).join('')}</ul>` : ''}</section>
      <section class="paper-section" aria-labelledby="paper-a"><h3 id="paper-a" class="paper-section-title"><span>A</span> Il tuo partito e la tua carriera</h3>
        ${kpiStrip(kpis, { label: 'Il tuo partito in numeri', className: 'paper-kpis paper-scroll' })}
        ${metricsHtml ? `<div class="report-metrics paper-metrics">${metricsHtml}</div>` : ''}
        ${brief(lines.party)}
      </section>
      <section class="paper-section" aria-labelledby="paper-b"><h3 id="paper-b" class="paper-section-title"><span>B</span> Le istituzioni e i territori che amministri</h3>
        ${offices.length ? offices.map(card).join('') : '<p class="quiet-copy paper-empty">Non ricopri incarichi in un ente: questa pagina si riempie quando ottieni un mandato.</p>'}
        ${brief(lines.office)}
      </section>
      ${lines.other.length ? `<section class="paper-section"><h3 class="paper-section-title"><span>•</span> Altre notizie della settimana</h3>${brief(lines.other)}</section>` : ''}
    </div>`;
}
