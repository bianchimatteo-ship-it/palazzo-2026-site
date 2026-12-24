// The weekly report as a political newspaper: a front page whose headline depends on what really moved during the week, then the two areas of the game, «Il tuo partito e la tua carriera» and
// «Le istituzioni e i territori che amministri» (only the offices the player really holds). Everything is read from the state: the deltas and the lines of the week (game.lastReport), the polls, the
// organisation of the party and the entities of the player; a figure that the engine does not have is not shown and a headline never tells what did not happen. Pure (no store, no DOM).
import { esc, signed } from './charts.js?v=20261224-13';
import { kpiStrip } from './sections-kit.js?v=20261224-13';
import { STAT_LABELS } from '../data/simulation/career-rules.js?v=20261224-13';
import { powerProfile } from '../core/powers.js?v=20261224-13';
import { formatDate } from '../core/time.js?v=20261224-13';
import { committeeSummary } from '../core/committee-engine.js?v=20261224-13';
import { promisesOf, PROMISE_SETTLED, PROMISE_STATES } from '../core/program-engine.js?v=20261224-13';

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


// The edition of the paper: what the front page and the sections stress depends on the office the player really holds (powers.js), never on a label.
const EDITIONS = Object.freeze({
  governo: { label: 'Edizione del governo', lead: 'Governo, risultati nazionali, economia, cittadini e territori.' },
  locale: { label: 'Edizione dell’amministratore locale', lead: 'I cittadini e i servizi del tuo territorio, i risultati dell’amministrazione e le promesse.' },
  parlamento: { label: 'Edizione del Parlamento', lead: 'Attività istituzionale, leggi, maggioranza e situazione del Paese.' },
  partito: { label: 'Edizione del partito', lead: 'Risultati del partito, comitati, territorio di riferimento e quadro nazionale.' }
});
export function editionOf(power) {
  if (power.premier || power.minister || power.president) return 'governo';
  if (['capo-esecutivo', 'assessore-delega', 'assessore', 'maggioranza-locale', 'opposizione-locale'].includes(power.level)) return 'locale';
  if (['parlamentare-maggioranza', 'parlamentare-opposizione', 'eurodeputato'].includes(power.level)) return 'parlamento';
  return 'partito';
}
const moveOf = (history, key) => (last(history) && before(history) && finite(last(history)[key]) && finite(before(history)[key]) ? Number(last(history)[key]) - Number(before(history)[key]) : null);

// The committees and the territorial presence of the party: the figures of the network (committee-engine), only when the party has one.
export function committeeKpis(state) {
  const org = state.game?.party?.org;
  if (!org?.committees?.length) return [];
  const sum = committeeSummary(org);
  return [
    { label: 'Comitati attivi', value: `${sum.active} / ${sum.total}`, note: 'attivi su totale' },
    { label: 'Forza media', value: String(sum.strength), ring: true, bar: sum.strength, tone: sum.strength < 40 ? 'bad' : sum.strength < 55 ? 'warn' : '' },
    sum.strong ? { label: 'Comitati forti', value: String(sum.strong), tone: '' } : null,
    sum.fragile ? { label: 'Comitati fragili', value: String(sum.fragile), tone: 'warn' } : null,
    sum.growing || sum.declining ? { label: 'In crescita · in calo', value: `${sum.growing} · ${sum.declining}`, tone: sum.declining > sum.growing ? 'warn' : '' } : null,
    finite(sum.members) && sum.members ? { label: 'Iscritti nei comitati', value: Math.round(sum.members).toLocaleString('it-IT') } : null
  ].filter(Boolean);
}
// The citizens and the country: satisfaction, trust, the economy, with the move since the last week, and the worst problems the simulation has detected (none invented).
export function countryKpis(state) {
  const society = state.society;
  if (!society) return [];
  const history = society.history ?? [];
  const economy = society.economy ?? {};
  return [
    finite(society.satisfaction) ? { label: 'Soddisfazione', value: `${dec(society.satisfaction)}%`, delta: moveOf(history, 'satisfaction'), goodUp: true, ring: true, bar: society.satisfaction } : null,
    finite(society.trust) ? { label: 'Fiducia nelle istituzioni', value: `${dec(society.trust)}%`, delta: moveOf(history, 'trust'), goodUp: true, ring: true, bar: society.trust } : null,
    finite(economy.unemployment) ? { label: 'Disoccupazione', value: `${dec(economy.unemployment)}%`, delta: moveOf(history, 'unemployment'), goodUp: false } : null,
    finite(economy.inflation) ? { label: 'Inflazione', value: `${dec(economy.inflation)}%`, delta: moveOf(history, 'inflation'), goodUp: false } : null,
    finite(economy.growth) ? { label: 'Crescita del PIL', value: `${dec(economy.growth)}%`, delta: moveOf(history, 'growth'), goodUp: true } : null,
    finite(economy.deficit) ? { label: 'Deficit pubblico', value: `${dec(economy.deficit)}%`, delta: moveOf(history, 'deficit'), goodUp: false, note: 'in % del PIL' } : null
  ].filter(Boolean);
}
const REGION_TEXT = (name, value) => `${name}: soddisfazione ${dec(value, 0)}%`;
export function territoryStories(state, edition) {
  const society = state.society;
  if (!society?.regions) return [];
  const regions = Object.values(society.regions).filter(item => finite(item?.satisfaction));
  const out = [];
  const home = state.game?.place?.region;
  const own = (state.local?.institutions ?? []).filter(item => item.status === 'active' && item.kind !== 'europa').map(item => item.region ?? item.regionName ?? null).filter(Boolean);
  const focus = edition === 'locale' ? [...new Set([...own, home].filter(Boolean))] : [];
  for (const name of focus) { const region = society.regions[name]; if (region && finite(region.satisfaction)) out.push({ title: name, text: `${REGION_TEXT(name, region.satisfaction)}${finite(region.trust) ? `, fiducia ${dec(region.trust, 0)}%` : ''}.` }); }
  if (regions.length > 2) {
    const sorted = [...regions].sort((a, b) => a.satisfaction - b.satisfaction);
    out.push({ title: 'Dove si sta peggio', text: sorted.slice(0, 3).map(item => REGION_TEXT(item.name, item.satisfaction)).join(' · ') + '.' });
    out.push({ title: 'Dove si sta meglio', text: sorted.slice(-3).reverse().map(item => REGION_TEXT(item.name, item.satisfaction)).join(' · ') + '.' });
  }
  const issues = (society.issues ?? []).filter(item => finite(item.severity)).slice(0, 3);
  if (issues.length) out.push({ title: 'Problemi principali', text: issues.map(item => `${item.topic ?? 'Problema'}${item.region ? ` (${item.region})` : item.scope === 'nazionale' ? ' (nazionale)' : ''}`).join(' · ') + '.' });
  return out;
}
// The promises of the player (the programme: program-engine.js): open ones by deadline with their real progress, the ones late, the ones settled this week. Nothing is shown when there are none.
export function promiseStories(state, report) {
  const game = state.game;
  const list = promisesOf(game);
  if (!list.length) return null;
  const week = report?.week ?? game.week?.index ?? 0;
  const open = list.filter(item => !PROMISE_SETTLED.includes(item.status));
  const late = open.filter(item => item.status === 'ritardata');
  const settled = list.filter(item => PROMISE_SETTLED.includes(item.status) && (item.settledWeek ?? -1) >= week - 1);
  const rows = [...open].sort((a, b) => a.dueWeek - b.dueWeek).slice(0, 4).map(item => ({ label: item.label, status: PROMISE_STATES[item.status]?.label ?? item.status, progress: Math.round(item.progress ?? 0), left: item.dueWeek - week, late: item.status === 'ritardata' }));
  return { open: open.length, late: late.length, settled: settled.map(item => ({ label: item.label, status: PROMISE_STATES[item.status]?.label ?? item.status })), rows };
}
const storyList = stories => stories.length ? `<ul class="paper-stories">${stories.map(item => `<li><b>${esc(item.title)}</b> <span>${esc(item.text)}</span></li>`).join('')}</ul>` : '';
const promiseBlock = promises => {
  if (!promises) return '';
  const head = `<p class="paper-deck">${promises.open ? `${promises.open} ${promises.open === 1 ? 'promessa aperta' : 'promesse aperte'}${promises.late ? `, ${promises.late} in ritardo` : ''}.` : 'Nessuna promessa aperta.'}${promises.settled.length ? ` Chiuse questa settimana: ${promises.settled.map(item => `${item.label} (${item.status.toLowerCase()})`).join(', ')}.` : ''}</p>`;
  const rows = promises.rows.length ? `<ul class="paper-promises">${promises.rows.map(item => `<li class="${item.late ? 'is-late' : ''}"><span><b>${esc(item.label)}</b><small>${esc(item.status)} · ${item.late ? `scaduta da ${Math.abs(item.left)} sett.` : `${Math.max(0, item.left)} sett. alla scadenza`}</small></span><span class="paper-bar" role="img" aria-label="${item.progress}%"><i style="width:${Math.max(0, Math.min(100, item.progress))}%"></i></span><em>${item.progress}%</em></li>`).join('')}</ul>` : '';
  return head + rows;
};

const card = item => `<article class="paper-office"><header><span class="paper-kicker">${esc(item.kicker)}</span><h4>${esc(item.title)}</h4><small>${esc(item.role)}</small></header>${kpiStrip(item.kpis, { label: item.title, className: 'paper-kpis' })}${item.news.length ? `<ul class="paper-news">${item.news.map(text => `<li>${esc(text)}</li>`).join('')}</ul>` : ''}</article>`;

export function renderWeeklyPaper(state, { metricsHtml = '' } = {}) {
  const game = state.game, report = game.lastReport;
  const lead = paperHeadline(state);
  const lines = paperLines(report);
  const kpis = partyKpis(state);
  const offices = officeCards(state, report);
  const edition = editionOf(powerProfile(state));
  const committees = committeeKpis(state);
  const country = countryKpis(state);
  const territory = territoryStories(state, edition);
  const promises = promiseStories(state, report);
  const sectionC = country.length || territory.length;
  const partySection = `<section class="paper-section" aria-labelledby="paper-a"><h3 id="paper-a" class="paper-section-title"><span>A</span> Il tuo partito e la tua carriera</h3>
        ${kpiStrip(kpis, { label: 'Il tuo partito in numeri', className: 'paper-kpis paper-scroll' })}
        ${committees.length ? `<h4 class="paper-sub">I comitati e la presenza sul territorio</h4>${kpiStrip(committees, { label: 'I comitati del partito', className: 'paper-kpis paper-scroll' })}` : ''}
        ${metricsHtml ? `<div class="report-metrics paper-metrics">${metricsHtml}</div>` : ''}
        ${brief(lines.party)}
      </section>`;
  const officeSection = `<section class="paper-section" aria-labelledby="paper-b"><h3 id="paper-b" class="paper-section-title"><span>B</span> Le istituzioni e i territori che amministri</h3>
        ${offices.length ? offices.map(card).join('') : '<p class="quiet-copy paper-empty">Non ricopri incarichi in un ente: questa pagina si riempie quando ottieni un mandato.</p>'}
        ${brief(lines.office)}
      </section>`;
  const countrySection = sectionC ? `<section class="paper-section" aria-labelledby="paper-c"><h3 id="paper-c" class="paper-section-title"><span>C</span> I cittadini, l’economia e i territori</h3>
        ${country.length ? kpiStrip(country, { label: 'Il Paese in numeri', className: 'paper-kpis paper-scroll' }) : ''}${storyList(territory)}</section>` : '';
  const promiseSection = promises ? `<section class="paper-section" aria-labelledby="paper-d"><h3 id="paper-d" class="paper-section-title"><span>D</span> Le promesse</h3>${promiseBlock(promises)}</section>` : '';
  // the edition decides which area opens the paper: who administers reads the institutions first, who leads a party reads the party first
  const body = edition === 'partito' || edition === 'parlamento' ? [partySection, officeSection] : [officeSection, partySection];
  return `
    <header class="weekly-head paper-masthead"><span class="section-kicker">RASSEGNA STAMPA · SETTIMANA ${report.week}</span>${report.date ? ` <time class="paper-date" datetime="${esc(report.date)}">${esc(formatDate(report.date))}</time>` : ''}<h2 id="report-title">La rassegna della settimana</h2><p class="paper-edition" data-paper-edition="${edition}"><b>${esc(EDITIONS[edition].label)}</b> · ${esc(EDITIONS[edition].lead)}</p></header>
    <div class="weekly-body paper" tabindex="0">
      <section class="paper-lead tone-${esc(lead.tone)}" aria-label="Prima pagina"><span class="paper-kicker">${esc(lead.kicker)}</span><h3>${lead.title.map(part => `<span>${esc(part)}</span>`).join(' ')}</h3><p>${lead.deck.map(part => `<span>${esc(part)}</span>`).join(' ')}</p>${lead.why.length ? `<ul class="paper-why">${lead.why.map(entry => `<li><span>${esc(entry.label)}</span> <b>${signed(entry.delta)}</b></li>`).join('')}</ul>` : ''}</section>
      ${body.join('')}
      ${countrySection}
      ${promiseSection}
      ${lines.other.length ? `<section class="paper-section"><h3 class="paper-section-title"><span>•</span> Altre notizie della settimana</h3>${brief(lines.other)}</section>` : ''}
    </div>`;
}
