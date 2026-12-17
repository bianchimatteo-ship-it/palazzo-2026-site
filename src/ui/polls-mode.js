import { campaignScope } from '../core/campaign-engine.js?v=20261217-10';
import { allianceKind, allianceOf, isSurveyed, latestPoll, PRESENCE_LABELS, PRESENCE_RULES, presenceOverview, STRATEGIES } from '../core/world-engine.js?v=20261217-10';
import { formatDate } from '../core/time.js?v=20261217-10';
import { artTile, emblem, glyph, inkOn } from './visuals.js?v=20261217-10';
import { distinctSeries, sparkline } from './charts.js?v=20261217-10';
import { documentedProgramOf, programTexts } from '../data/party-program-values.js?v=20261217-10';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pctFormats = new Map();
export const pct = (value, digits = 1) => { if (value === null || value === undefined) return '—'; let nf = pctFormats.get(digits); if (!nf) { nf = new Intl.NumberFormat('it-IT', { minimumFractionDigits: digits, maximumFractionDigits: digits }); pctFormats.set(digits, nf); } return `${nf.format(Number(value))}%`; };
export const signed = value => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${Math.abs(Number(value) || 0).toLocaleString('it-IT', { maximumFractionDigits: 1 })}`;
export const shortDate = date => formatDate(date, { day: 'numeric', month: 'short' });
const decimal = value => Number(value).toLocaleString('it-IT', { maximumFractionDigits: 2 });
// Petrol sequential ramp (analysis), dark surface: near-zero recedes toward the background.
export const SEQUENTIAL = ['#143643', '#1b4a5c', '#245e75', '#2c728d', '#3585a5', '#3e99bd', '#56a6c6', '#70b3cd', '#89c0d5', '#a2ccdd', '#bad9e6', '#d3e6ee'];
const TONE_COLORS = { good: '#4C8F6B', bad: '#D9806C', neutral: 'var(--party-accent)' };
export const pollPanel = (kicker, title, body, extra = '') => `<section class="hq-panel poll-panel"><div class="home-section-heading"><div><span class="section-kicker">${kicker}</span><h2>${title}</h2></div>${extra}</div>${body}</section>`;
const SCOPE_LABELS = { nazionale: 'Nazionale', regionale: 'Regionale', locale: 'Locale' };

// The first poll of a career is real (with its source); every following one is simulated.
const isReal = poll => poll?.source === 'real' && poll.real;
// A career that chose a scenario opens with an invented picture over the same forces (never passed off as the source's): no sample, no margin, its own wording.
const isScenario = poll => Boolean(poll?.scenario) && poll.source !== 'real';
const scenarioName = poll => `scenario ${String(poll.scenario?.label ?? '').toLowerCase()}`;
// Three dates, never mixed: the day the Supermedia refers to, the window of the polls it averages and the day the source published it.
export const realPollDates = real => {
  const reference = real.referenceDate ?? real.publishedAt;
  const parts = [real.fieldworkFrom ? `sondaggi dal ${shortDate(real.fieldworkFrom)} al ${shortDate(real.fieldworkTo)}` : '', real.referenceDate && real.publishedAt && real.publishedAt !== real.referenceDate ? `pubblicata il ${formatDate(real.publishedAt)}` : ''].filter(Boolean);
  return `del ${formatDate(reference)}${parts.length ? ` (${parts.join(' · ')})` : ''}`;
};
function pollSourceLine(poll) {
  if (isScenario(poll)) return `<span class="poll-source-scenario">${esc(scenarioName(poll).toUpperCase())}</span> quadro iniziale simulato sulle forze della ${esc(poll.scenario.basedOn?.label ?? 'Supermedia reale')}${poll.scenario.mode === 'casuale' ? ` (seme «${esc(poll.scenario.seed)}»)` : ''} · non sono le percentuali della fonte · dalla prima settimana i sondaggi sono simulati`;
  if (isReal(poll)) return `<span class="poll-source-real">DATO REALE</span>${poll.real.verificationStatus === 'in-attesa-di-conferma' ? ' <span class="poll-source-pending" title="Valori trascritti da una fonte indicata dal committente, non ancora riletti sulla pagina originale">· in attesa di conferma sulla fonte</span>' : ''} ${esc(poll.real.label)} ${esc(realPollDates(poll.real))} · <a href="${esc(poll.real.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(poll.real.sourceName)} ↗</a> · dalla prima settimana i sondaggi sono simulati`;
  return `${esc(poll.institute)} · ${Number(poll.sample).toLocaleString('it-IT')} interviste · ${esc(formatDate(poll.date))} · istituto e sondaggio simulati`;
}
export const marginText = poll => poll?.margin ? `±${String(poll.margin).replace('.', ',')}` : isScenario(poll) ? 'scenario simulato' : 'dato reale';
export function partyIndex(world) { return Object.fromEntries(world.parties.map(party => [party.id, party])); }
export function deltaChip(value, emphasis = false) {
  const tone = !emphasis || !value ? 'flat' : value > 0 ? 'up' : 'down';
  return `<span class="delta delta-${tone}">${signed(value)}</span>`;
}

function statTile(label, value, delta, series, note = '', emphasis = true) {
  return `<div class="poll-stat"><span class="poll-stat-label">${esc(label)}</span><strong>${value}</strong>${delta === null ? '' : deltaChip(delta, emphasis)}${sparkline(series)}${note ? `<small>${esc(note)}</small>` : ''}</div>`;
}

// The rewarded video of the poll bonus, offered where the polls are (the same video and button as the page of the rewards: data-reward-video, kind 'sondaggi'; the rules are AD_REWARD's, unchanged).
// `ads`: the snapshot of rewards-service.js (available, code, reason). Nothing where the videos are not active (iOS, the web, ads off).
export function pollAdOffer(ads, points = null) {
  if (!ads || ads.code === 'not-configured') return '';
  const ready = ads.available === true;
  return `<section class="poll-ad-offer" data-poll-ad-offer data-ads-state="${esc(ready ? 'ready' : ads.code ?? 'no-ad')}"><div class="poll-ad-copy"><span class="section-kicker">VIDEO PREMIATO · SONDAGGI</span><strong>${points ? `+${esc(String(points).replace('.', ','))} punti nei prossimi sondaggi nazionali` : 'Bonus nei sondaggi nazionali'}</strong><small>Guarda un video fino alla fine: il vantaggio vale per i sondaggi delle prossime settimane.</small></div><button type="button" class="primary-button" data-reward-video ${ready ? '' : 'disabled aria-disabled="true"'}>GUARDA IL VIDEO</button>${ready ? '' : `<small class="quiet-copy">${esc(ads.reason ?? 'Nessun video disponibile in questo momento.')}</small>`}</section>`;
}
export function barometer(state, world, poll, parties) {
  // An executive exists in the simulation when the Government is in office or, outside Parliament, the scenario has one.
  const inOffice = ['active', 'crisis'].includes(state.parliament?.government?.status) || (!state.parliament?.government && Boolean(state.society?.executive));
  const executive = poll.government ?? poll.executive ?? null;
  const executiveOf = item => item?.government?.approval ?? item?.executive?.approval ?? null;
  const player = world.parties.find(item => item.isPlayer);
  const previous = world.polls.at(-2);
  const history = key => world.polls.slice(-12).map(item => key(item));
  const playerRow = player ? poll.results.find(row => row.partyId === player.id) : null;
  const headline = player
    ? `<h2><span>${esc(player.label)}</span> <span>al ${pct(playerRow?.share)}</span></h2><p>${deltaChip(playerRow?.delta ?? 0, true)} <span>rispetto al sondaggio precedente</span> · ${poll.margin ? `<span>margine d’errore ±${String(poll.margin).replace('.', ',')} punti</span>` : playerRow?.simulated ? '<span>il tuo partito non è nella fonte reale: stima iniziale simulata</span>' : '<span>media di più sondaggi reali</span>'}${playerRow?.internal ? ' · <span>non ancora rilevato dagli istituti: stima interna simulata</span>' : ''}</p>`
    : `<h2>Gradimento personale al ${pct(poll.personal.approval, 0)}</h2><p>Sei indipendente: il barometro misura te, non un partito.</p>`;
  const component = player && world.playerComponent?.label ? `<p class="poll-component-note">Il tuo partito, ${esc(world.playerComponent.label)}, è rilevato nei sondaggi dentro ${esc(player.label)}: una sola forza, una sola serie.</p>` : '';
  const region = world.place.region || 'Regione';
  const municipality = world.place.municipality || 'Comune';
  const tiles = player ? [
    statTile('Nazionale', pct(playerRow?.share), playerRow?.delta ?? 0, history(item => item.results.find(row => row.partyId === player.id)?.share)),
    statTile(region, pct(poll.regionalHome), previous ? Math.round(((poll.regionalHome ?? 0) - (previous.regionalHome ?? poll.regionalHome ?? 0)) * 10) / 10 : 0, history(item => item.regionalHome)),
    statTile(municipality, pct(poll.local), previous ? Math.round(((poll.local ?? 0) - (previous.local ?? poll.local ?? 0)) * 10) / 10 : 0, history(item => item.local), 'Territorio del tuo politico')
  ].join('') : '';
  const personal = [
    statTile('Gradimento personale', pct(poll.personal.approval, 0), previous ? Math.round((poll.personal.approval - previous.personal.approval) * 10) / 10 : 0, history(item => item.personal?.approval), 'Il tuo politico, separato dal partito'),
    statTile('Gradimento del governo', executive ? pct(executive.approval, 0) : inOffice ? 'Non rilevato' : 'Nessun governo', executive && Number.isFinite(executiveOf(previous)) ? Math.round((executive.approval - executiveOf(previous)) * 10) / 10 : null, history(executiveOf), poll.government ? 'Legato alla stabilità della maggioranza' : poll.executive ? `${poll.executive.label} · simulazione` : inOffice ? 'La fonte reale del primo sondaggio non lo misura: dal prossimo sondaggio (simulato)' : 'Si misura quando un governo è in carica', false),
    statTile('Indecisi', pct(poll.undecided, 0), previous ? Math.round((poll.undecided - previous.undecided) * 10) / 10 : 0, history(item => item.undecided), 'Fuori dal totale dei voti validi', false)
  ].join('');
  // The barometer is closed until the player opens it (what he decides is kept by the interface, `data-remember`, through every redraw): closed it is one line — the party, its share and the change since the
  // last poll — and open it holds everything: national and territorial figures, personal and government approval, the undecided, the source and the margin of error.
  const change = value => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${Math.abs(Number(value) || 0).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`;
  const summaryLine = player
    ? `<span>${esc(player.label)}</span> <span>al ${pct(playerRow?.share)}</span> <span>(${change(playerRow?.delta ?? 0)})</span>`
    : `<span>Gradimento personale</span> <span>al ${pct(poll.personal.approval, 0)}</span> <span>(${change(previous ? Math.round((poll.personal.approval - previous.personal.approval) * 10) / 10 : 0)})</span>`;
  const mark = player ? emblem({ label: player.label, abbreviation: player.abbreviation, color: player.color, logo: parties.logo?.(player.id) }, 'sm') : `<span class="poll-hero-icon poll-hero-icon-sm">${glyph('chart', 20)}</span>`;
  return `<details class="poll-hero poll-barometer" data-remember="polls-barometer" style="--hero-accent:${esc(player?.color ?? 'var(--party-accent)')}">
    <summary class="poll-barometer-summary">${mark}<span class="poll-sum-text"><span class="section-kicker">BAROMETRO POLITICO · SETTIMANA ${poll.week}</span><strong class="poll-sum-line">${summaryLine}</strong></span><span class="poll-sum-toggle"><span class="poll-sum-open">Apri il barometro</span><span class="poll-sum-close">Chiudi il barometro</span><i class="poll-sum-chevron" aria-hidden="true"></i></span></summary>
    <div class="poll-hero-body">
    <div class="poll-hero-main">${player ? emblem({ label: player.label, abbreviation: player.abbreviation, color: player.color, logo: parties.logo?.(player.id) }, 'lg') : `<span class="poll-hero-icon">${glyph('chart', 30)}</span>`}<div>${headline}${component}<small>${pollSourceLine(poll)}</small></div></div>
      ${tiles ? `<div class="poll-tiles">${tiles}</div>` : ''}
      <div class="poll-tiles secondary">${personal}</div>

    </div>
  </details>`;
}

// The poll as published: the forces it measures, then "Altri" as a separate row. In the first (real) poll the player's
// party, absent from the source, is shown apart as a marked simulated estimate, outside the real total. Below, the
// forces under observation (still inside "Altri") and who entered or left the survey this week.
const MOVE_LABELS = { rilevato: 'Entra nei sondaggi', consolidato: 'Si consolida', emergente: 'Emergente', 'non-rilevato': 'Esce dai sondaggi' };
function moveText(move) {
  if (move.to === 'rilevato' && move.from === 'consolidato') return 'Non più consolidato';
  if (move.to === 'non-rilevato' && move.from === 'emergente') return 'Non sfonda';
  return MOVE_LABELS[move.to] ?? PRESENCE_LABELS[move.to];
}
export function nationalBars(world, poll, index, logo) {
  const real = isReal(poll);
  const fixed = real || isScenario(poll);   // (a snapshot with no sample: the real Supermedia or the opening scenario)
  const rows = poll.results.filter(row => !row.outsideSource && index[row.partyId]).sort((a, b) => b.share - a.share);
  const estimates = poll.results.filter(row => row.outsideSource && index[row.partyId]);
  const others = Number.isFinite(poll.others) ? poll.others : Math.round((100 - rows.reduce((sum, row) => sum + row.share, 0)) * 10) / 10;
  const marginOf = row => poll.sample ? Math.round(1.96 * Math.sqrt(Math.max(0.0004, row.share / 100 * (1 - row.share / 100)) / poll.sample) * 1000) / 10 : 0;
  // The scale holds the whole margin of error of the first force, so its whisker stays inside the track.
  const max = Math.max(...rows.map(row => row.share + marginOf(row)), ...estimates.map(row => row.share), 10);
  const entered = new Set((poll.moves ?? []).filter(move => move.to === 'rilevato' && move.from === 'emergente').map(move => move.id));
  const bar = row => {
    const party = index[row.partyId];
    const margin = marginOf(row);
    const width = row.share / max * 100;
    const estimate = row.outsideSource || row.internal;
    const status = row.outsideSource ? 'stima simulata: il partito non è nella fonte reale' : row.internal ? 'non ancora rilevato dagli istituti: stima interna simulata' : null;
    const tip = poll.sample ? `${party.label}: ${pct(row.share)} (${signed(row.delta)} punti) · intervallo ${pct(Math.max(0, row.share - margin))}–${pct(row.share + margin)}${status ? ` · ${status}` : ''}` : `${party.label}: ${pct(row.share)} · ${status ?? (isScenario(poll) ? `${scenarioName(poll)}, percentuale simulata` : `dato reale, ${poll.real?.label ?? 'fonte reale'}`)}`;
    const note = row.outsideSource ? 'Stima simulata · non nella fonte reale' : row.internal ? 'Non ancora rilevato · stima interna' : party.isPlayer ? 'Il tuo partito' : `${party.position ? `${party.position} · ` : ''}${STRATEGIES[party.strategy]?.label ?? 'autonoma'}`;
    const change = entered.has(row.partyId) ? '<span class="delta delta-new">nuovo</span>' : deltaChip(row.delta, party.isPlayer);
    return `<div class="poll-bar-row ${party.isPlayer ? 'is-player' : ''} ${estimate ? 'is-estimate' : ''}" data-tip="${esc(tip)}" tabindex="0"><span class="poll-bar-name">${emblem({ label: party.label, abbreviation: party.abbreviation, color: party.color, logo: logo?.(party.id) }, 'sm')}<span><strong>${esc(party.label)}</strong><small>${esc(note)}</small></span></span><span class="poll-bar-track"><i class="poll-bar-fill" style="width:${width}%;background-color:${esc(party.color)}"></i>${margin ? `<i class="poll-bar-whisker" style="left:${Math.max(0, (row.share - margin) / max * 100)}%;width:${Math.min(100, 2 * margin / max * 100)}%"></i>` : ''}</span><span class="poll-bar-value">${pct(row.share)}</span>${change}</div>`;
  };
  const othersRow = `<div class="poll-bar-row is-others" data-tip="${esc(real ? `Altri: ${pct(others)} · come nella fonte reale (liste minori non indicate)` : fixed ? `Altri: ${pct(others)} · ${scenarioName(poll)}: quel che resta alle liste minori` : `Altri: ${pct(others)} · liste minori e forze non rilevate dagli istituti`)}" tabindex="0"><span class="poll-bar-name"><span class="emblem emblem-sm emblem-ghost" aria-hidden="true">…</span><span><strong>Altri</strong><small>${real ? 'Liste minori · dato della fonte' : fixed ? 'Liste minori · scenario simulato' : 'Liste minori e forze non rilevate'}</small></span></span><span class="poll-bar-track"><i class="poll-bar-fill" style="width:${others / max * 100}%;background-color:#4d5752"></i></span><span class="poll-bar-value">${pct(others)}</span><span></span></div>`;
  const outside = estimates.length ? `<div class="poll-bars-divider" role="separator"><span>${isScenario(poll) ? 'Fuori dallo scenario' : 'Fuori dalla fonte reale'}</span></div>${estimates.map(bar).join('')}` : '';
  const watch = (poll.emerging ?? []).length ? `<div class="poll-watch"><strong>In osservazione</strong>${poll.emerging.map(item => `<span class="poll-watch-item" data-tip="${esc(`${item.label}: forza emergente, circa ${pct(item.share)} (stima simulata, ancora dentro “Altri”)`)}" tabindex="0">${esc(item.abbreviation || item.label)} · ~${pct(item.share)}</span>`).join('')}</div>` : '';
  const moves = (poll.moves ?? []).length ? `<div class="poll-moves">${poll.moves.map(move => `<span class="poll-move poll-move-${esc(move.to)}">${esc(moveText(move))}: <strong>${esc(move.label)}</strong></span>`).join('')}</div>` : '';
  const footnote = isScenario(poll)
    ? `Scenario ${esc(poll.scenario.label.toLowerCase())}: quadro iniziale inventato sulle forze della ${esc(poll.scenario.basedOn?.label ?? 'Supermedia reale')}${poll.scenario.mode === 'casuale' ? `, estratto dal seme «${esc(poll.scenario.seed)}» (lo stesso seme dà sempre lo stesso quadro)` : ', con le percentuali scritte dal giocatore'}. Non sono i dati della fonte, che restano quelli pubblicati. “Altri” è quel che resta alle liste minori. Dalla prossima settimana i sondaggi sono simulati e reagiscono alla tua carriera.`
  : poll.sample
    ? 'Barre = stima del sondaggio; la linea sottile indica l’intervallo del margine d’errore al 95%. Percentuali sui voti validi. Barre tratteggiate = stima interna di una forza non ancora rilevata.'
    : `<span>Dato reale:</span> <span>${esc(poll.real?.label ?? 'fonte reale')}</span>, <span>${esc(poll.real ? realPollDates(poll.real) : formatDate(poll.date))}</span>, <span>media di più istituti (nessun margine d’errore unico).</span>${poll.real?.deltaNote ? ' <span>Le variazioni sono quelle pubblicate dalla fonte, rispetto alla sua Supermedia precedente.</span>' : ''} <span>Sono mostrate solo le forze presenti nella fonte, con “Altri” come nella fonte.</span>${estimates.length ? ' <span>La barra tratteggiata è una stima simulata del tuo partito, fuori dal totale reale.</span>' : ''} <span>Dalla prossima settimana i sondaggi sono simulati e reagiscono alla tua carriera.</span>`;
  return `<div class="poll-bars">${rows.map(bar).join('')}${othersRow}${outside}</div>${moves}${watch}<p class="poll-footnote">${footnote}</p>`;
}

const shortLabel = item => item.abbreviation || (String(item.label).length > 14 ? `${String(item.label).slice(0, 13)}…` : item.label);
export function trendChart(world, index) {
  const polls = world.polls.slice(-16);
  if (polls.length < 2) return '<p class="quiet-copy">Il trend compare dal secondo sondaggio: chiudi la settimana per la prossima rilevazione.</p>';
  const latest = polls.at(-1);
  const player = world.parties.find(item => item.isPlayer);
  const leaders = [...latest.results].filter(row => row.partyId !== player?.id).sort((a, b) => b.share - a.share).slice(0, player ? 3 : 4).map(row => row.partyId);
  const ids = [...(player ? [player.id] : []), ...leaders];
  const series = distinctSeries(ids.map(id => ({ id, label: index[id].label, abbreviation: index[id].abbreviation, color: index[id].color, player: id === player?.id, values: polls.map(poll => poll.results.find(row => row.partyId === id)?.share ?? null) })));
  const W = 660, H = 250, L = 34, R = 132, T = 14, B = 28;
  const plotW = W - L - R, plotH = H - T - B;
  const top = Math.max(...series.flatMap(item => item.values.filter(Number.isFinite)), 10);
  const step = top > 30 ? 10 : 5;
  const maxY = Math.ceil((top + 2) / step) * step;
  const x = i => L + (polls.length === 1 ? plotW / 2 : i * plotW / (polls.length - 1));
  const y = v => T + (1 - v / maxY) * plotH;
  const grid = Array.from({ length: maxY / step + 1 }, (_, i) => i * step).map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${L - 6}" y="${y(v) + 3.5}" text-anchor="end">${v}</text>`).join('');
  const every = Math.max(1, Math.ceil(polls.length / 6));
  const xTicks = polls.map((poll, i) => i % every === 0 || i === polls.length - 1 ? `<text class="tick" x="${x(i)}" y="${H - 8}" text-anchor="middle">S${poll.week}</text>` : '').join('');
  const lines = series.map(item => {
    // A force that entered (or left) the survey has gaps: every stretch starts with its own move.
    const d = item.values.map((v, i) => Number.isFinite(v) ? `${i === 0 || !Number.isFinite(item.values[i - 1]) ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}` : '').join(' ');
    return `<path class="series ${item.player ? 'is-player' : ''}" d="${d}" style="stroke:${esc(item.color)}"/>`;
  }).join('');
  // End labels sit in a column with leader lines instead of being nudged off their lines.
  const ends = series.filter(item => Number.isFinite(item.values.at(-1))).map(item => ({ ...item, endY: y(item.values.at(-1)) })).sort((a, b) => a.endY - b.endY);
  let cursor = T;
  for (const item of ends) { item.labelY = Math.max(item.endY, cursor); cursor = item.labelY + 16; }
  const overflow = cursor - 16 - (H - B);
  if (overflow > 0) for (const item of ends) item.labelY -= overflow;
  const labels = ends.map(item => `<circle class="end-dot" cx="${x(polls.length - 1)}" cy="${item.endY}" r="4" style="fill:${esc(item.color)}"/><line class="leader" x1="${x(polls.length - 1) + 6}" y1="${item.endY}" x2="${W - R + 10}" y2="${item.labelY}"/><text class="end-label ${item.player ? 'is-player' : ''}" x="${W - R + 14}" y="${item.labelY + 4}">${esc(shortLabel(item))} ${pct(item.values.at(-1))}</text>`).join('');
  const payload = { x: polls.map((_, i) => x(i) / W), weeks: polls.map(poll => `Settimana ${poll.week} · ${poll.institute}${isReal(poll) ? ' (dato reale)' : isScenario(poll) ? ' (scenario simulato)' : ''}`), series: series.map(item => ({ label: item.label, color: item.color, values: item.values })) };
  const legend = series.map(item => `<span class="legend-item ${item.player ? 'is-player' : ''}"><i style="background:${esc(item.color)}"></i>${esc(item.label)}</span>`).join('');
  return `<div class="trend-legend">${legend}</div><div class="trend-chart" data-trend="${esc(JSON.stringify(payload))}" tabindex="0" aria-label="Andamento dei sondaggi nelle ultime ${polls.length} settimane"><svg viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true">${grid}${xTicks}${lines}${labels}<line class="crosshair" x1="0" x2="0" y1="${T}" y2="${H - B}" visibility="hidden"/></svg></div>`;
}

// The regions as a grid of tiles: the shade says how strong the force is there (entries: [[region, share]]), the gold border marks the home region.
export function regionTiles(entries, { home = null, note = '', digits = 1 } = {}) {
  if (!entries.length) return '<p class="quiet-copy">Il dettaglio regionale non è disponibile.</p>';
  const values = entries.map(([, value]) => value);
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const tiles = entries.map(([region, value]) => {
    const fill = SEQUENTIAL[Math.min(SEQUENTIAL.length - 1, Math.floor((value - min) / span * (SEQUENTIAL.length - 1)))];
    return `<span class="region-tile ${region === home ? 'is-home' : ''}" style="background:${fill};color:${inkOn(fill)}" data-tip="${esc(`${region}: ${pct(value, digits)}`)}" tabindex="0"><small>${esc(region)}</small><strong>${pct(value, digits)}</strong></span>`;
  }).join('');
  return `<div class="region-grid">${tiles}</div><div class="region-scale"><span>${pct(min, digits)}</span><i style="background:linear-gradient(90deg,${SEQUENTIAL.join(',')})"></i><span>${pct(max, digits)}</span></div>${note ? `<p class="poll-footnote">${note}</p>` : ''}`;
}
export function regionalMap(world, poll) {
  const entries = Object.entries(poll.regional ?? {});
  if (!entries.length) return '<p class="quiet-copy">Il dettaglio regionale riguarda il partito del giocatore.</p>';
  return regionTiles(entries, { home: world.place.region, note: 'Bordo dorato: la tua regione. Le differenze regionali sono simulate e cambiano con eventi territoriali e con la tua popolarità.' });
}

const euro = value => Number(value).toLocaleString('it-IT', { maximumFractionDigits: 0 });
// Relation with the player's party, -100..100: a word for it, never only a colour.
const relationLabel = value => value >= 30 ? 'Alleato naturale' : value >= 10 ? 'Disponibile' : value > -10 ? 'Neutrale' : value > -30 ? 'Freddo' : 'Ostile';
// Before proposing: how likely the force is to accept, and why (collocazione, programmes, memory, interests, majorities).
function oddsBlock(odds, merge = null) {
  if (!odds) return '';
  const reasons = odds.reasons.slice(0, 4).map(item => `<li class="${item.delta >= 0 ? 'good' : 'bad'}"><span>${esc(item.label)}</span><b>${item.delta >= 0 ? '+' : '−'}${Math.round(Math.abs(item.delta) * 100)}</b></li>`).join('');
  return `<details class="alliance-odds"${odds.blocked ? ' open' : ''}><summary>Probabilità che accetti: <strong>${Math.round(odds.chance * 100)}%</strong>${odds.blocked ? ' · incompatibilità da negoziare' : odds.exception ? ' · accordo incoerente' : ''}</summary>${odds.blocked ? `<p class="parliament-note" data-odds-blocked>${esc(odds.blocked)}</p>` : ''}<ul>${reasons}</ul>${odds.exception ? '<small>Forze troppo lontane: un accordo sarebbe possibile solo come eccezione (entrambe piccole o in crisi).</small>' : ''}${merge ? `<small data-invite-merge>${merge.partners.length ? `Fa già parte di ${esc(merge.label)}: se accetta, l’accordo confluisce nella tua coalizione con i suoi impegni e con ${esc(merge.partners.join(', '))}.` : `Fa già parte di ${esc(merge.label)}: se accetta, l’accordo confluisce nella tua coalizione con i suoi impegni.`}</small>` : ''}</details>`;
}
// The outcome of the last invitation to the coalition: what was asked, the odds with the reasons, what the talks asked and what came of it (also a refusal).
function inviteReport(report) {
  if (!report || report.kind !== 'invito') return '';
  const reasons = (report.reasons ?? []).map(item => `<li class="${item.delta >= 0 ? 'good' : 'bad'}"><span>${esc(item.label)}</span><b>${item.delta >= 0 ? '+' : '−'}${Math.round(Math.abs(item.delta) * 100)}</b></li>`).join('');
  const title = report.success ? `${report.partyLabel} entra nella coalizione` : report.stage === 'trattativa' ? `Trattativa fallita con ${report.partyLabel}` : `${report.partyLabel} respinge l’invito`;
  const details = report.success
    ? [report.term ? `Condizione concessa: ${report.term}.` : '', report.merged ? `${report.merged} confluisce nella tua coalizione con i suoi impegni.` : 'L’adesione è registrata nella cronaca e nei rapporti tra i membri.']
    : report.stage === 'trattativa' ? [`${report.term ?? 'Le condizioni'}: l’invito non si conclude e nessun membro viene escluso.`] : ['Gli alleati hanno detto no: il rapporto con loro ne risente.'];
  return `<aside class="alliance-report ${report.success ? 'is-good' : 'is-bad'}" data-alliance-report role="status"><div><strong>${esc(title)}</strong><small>${details.filter(Boolean).map(text => `<span>${esc(text)}</span>`).join(' ')} <span>Probabilità di successo: ${Math.round((report.chance ?? 0) * 100)}%.</span></small>${reasons ? `<details><summary>Perché</summary><ul class="alliance-odds-reasons">${reasons}</ul></details>` : ''}</div><button type="button" class="text-link" data-alliance-report-dismiss>Chiudi</button></aside>`;
}
// The report of the last move on the accord: an invitation (outcome, odds, reasons) or an exit (what it did and what stays as it was).
function exitReport(report) {
  const lines = (report.lines ?? []).map(text => `<li>${esc(text)}</li>`).join('');
  const title = report.success === false ? `Il tuo partito non è più in «${report.label}»` : `Sei uscito da «${report.label}»`;
  return `<aside class="alliance-report is-bad" data-alliance-report="uscita" role="status"><div><strong>${esc(title)}</strong>${report.cause === 'crisi' ? '<small><span>Crisi di coesione: gli altri membri non reggono più la distanza dal tuo partito.</span></small>' : ''}<ul class="alliance-odds-reasons">${lines}</ul></div><button type="button" class="text-link" data-alliance-report-dismiss>Chiudi</button></aside>`;
}
// The programme of the player's party against each partner, theme by theme: positions, gap and level, the hard conflicts (conditions to negotiate), and a compromise button for each conflict.
const LEVEL_LABEL = { accordo: 'in accordo', differenza: 'differenza', conflitto: 'conflitto', incompatibile: 'incompatibile', compromesso: 'compromesso', 'non-rilevato': 'dato non disponibile' };
// Concrete activities with the allies: a meeting, a programme table, a territorial initiative, a press conference, a mobilisation. Each has cost, duration and odds that depend on the allies.
const ACTIVITY_STATUS = { 'in-corso': ['In corso', 'warn'], riuscita: ['Riuscita', 'good'], parziale: ['A metà', 'neutral'], fallita: ['Fallita', 'bad'], annullata: ['Annullata', 'neutral'] };
function activitiesPanel(alliance, members, options, secretary) {
  const kinds = options.allyKinds?.();
  if (!kinds) return '';
  const partners = members.filter(member => !member.isPlayer);
  const mine = (options.allyActivities?.() ?? []).filter(item => item.allianceId === alliance.id);
  const open = mine.filter(item => item.status === 'in-corso');
  const funds = options.funds ?? 0, capital = options.capital ?? 0;
  const rows = Object.values(kinds).map(kind => {
    const partner = kind.target === 'partner' ? `<select data-ally-partner="${esc(kind.id)}" aria-label="Alleato">${partners.map(member => `<option value="${esc(member.id)}">${esc(member.label)}</option>`).join('')}</select>` : `<small>con tutti gli alleati</small>`;
    const odds = options.allyOdds?.(kind.id, kind.target === 'partner' ? partners[0]?.id ?? null : null);
    const cost = [kind.cost.funds ? `${kind.cost.funds.toLocaleString('it-IT')} €` : '', kind.cost.capital ? `${kind.cost.capital} capitale politico` : '', `${kind.cost.days} ${kind.cost.days === 1 ? 'giorno' : 'giorni'}`].filter(Boolean).join(' · ');
    const blocked = !secretary || funds < kind.cost.funds || capital < kind.cost.capital || open.length >= 2 || open.some(item => item.kind === kind.id);
    const why = !secretary ? 'Solo il segretario può farlo.' : open.length >= 2 ? 'Due attività sono già in corso.' : open.some(item => item.kind === kind.id) ? 'Già in corso.' : funds < kind.cost.funds ? 'Fondi insufficienti.' : capital < kind.cost.capital ? 'Capitale politico insufficiente.' : '';
    return `<li class="ally-activity" data-ally-kind="${esc(kind.id)}"><div><strong>${esc(kind.label)}</strong><small>${esc(kind.hint)}</small><small>${esc(cost)} · dura ${kind.weeks} ${kind.weeks === 1 ? 'settimana' : 'settimane'}${odds ? ` · probabilità di riuscita circa ${Math.round(odds.chance * 100)}%` : ''}</small>${why ? `<small class="force-strategy">${esc(why)}</small>` : ''}</div><div class="ally-activity-do">${partner}<button type="button" class="primary-button compact" data-ally-start="${esc(kind.id)}"${blocked ? ' disabled aria-disabled="true"' : ''}>Avvia</button></div></li>`;
  }).join('');
  const history = mine.slice(0, 6).map(item => { const [label, tone] = ACTIVITY_STATUS[item.status] ?? [item.status, 'neutral']; return `<li class="ally-run tone-${tone}" data-ally-run="${esc(item.status)}"><span class="badge">${esc(label)}</span> <strong>${esc(item.label)}</strong> ${item.status === 'in-corso' ? `<small>fino alla settimana ${item.endsWeek}</small>` : `<small>${esc(item.text ?? '')}</small>`}</li>`; }).join('');
  return `<details class="ally-activities" data-ally-activities><summary>Attività con gli alleati${open.length ? ` · ${open.length} in corso` : ''}</summary><p class="quiet-copy">Fare cose insieme tiene unita l’alleanza: quando va bene salgono coesione e rapporti, quando va male le tensioni crescono. L’esito dipende dalla coesione, dai rapporti con gli alleati e dai programmi.</p><ul class="ally-activity-list">${rows}</ul>${history ? `<h4>Ultime attività</h4><ul class="ally-run-list">${history}</ul>` : ''}</details>`;
}
// How a force that already belongs to another accord can be invited: ONLY that party (the default: its partners stay where they are, with the original accord intact) or the merge of the whole accords (each partner
// has to agree; what the accords hold goes with them). The preview comes from the engine (inviteImpact): who is involved, what changes, which agreements and registrations are concerned.
function invitePanel(party, options) {
  const impact = options.inviteImpact?.(party.id) ?? null;
  const cost = '· 1 giorno · 4 cap.';
  const until = options.refusedUntil?.(party.id);
  const retry = until ? `<small class="force-strategy" data-invite-retry>Invito respinto: potrai ripeterlo dal ${esc(formatDate(until))}.</small>` : '';
  if (!impact) return `<button class="secondary-button" data-world-invite="${esc(party.id)}" data-invite-mode="individual">Invita nella coalizione ${cost}</button>${retry}`;
  const names = list => list.map(item => esc(item.label)).join(', ');
  const plural = impact.partners.length > 1;
  const counted = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const agreements = [impact.terms ? counted(impact.terms, 'condizione concordata', 'condizioni concordate') : '', impact.registrations.total ? counted(impact.registrations.total, 'registrazione elettorale', 'registrazioni elettorali') : ''].filter(Boolean).join(' · ');
  const partners = impact.partners.length ? `<li data-invite-partners><b>Partiti coinvolti nell’accordo «${esc(impact.alliance)}»:</b> ${impact.partners.map(item => `${esc(item.label)} <i>${item.compatible ? '(compatibile con la tua coalizione)' : '(non compatibile)'}</i>`).join(', ')}.</li>` : '';
  const stays = impact.partners.length ? `<li><b>Invita soltanto ${esc(party.label)}:</b> passa solo questo partito. ${names(impact.partners)} ${plural ? 'restano' : 'resta'} nell’accordo «${esc(impact.alliance)}», che resta com’è.${agreements ? ` <span>Restano con l’accordo:</span> <em>${agreements}</em>.` : ''} La compatibilità con la tua coalizione è valutata da sola.</li>` : `<li><b>Invita soltanto ${esc(party.label)}:</b> nessun altro partner.</li>`;
  const merge = impact.partners.length ? (impact.mergeBlock ? `<li data-invite-merge-block><b>Fusione delle intere alleanze:</b> non disponibile. ${esc(impact.mergeBlock)}</li>` : `<li><b>Proponi la fusione delle intere alleanze:</b> ${names(impact.partners)} ${plural ? 'devono acconsentire uno per uno; chi rifiuta resta nell’accordo originale.' : 'deve acconsentire; se rifiuta resta nell’accordo originale.'} Con la fusione passano composizione, leadership, rapporti, condizioni, storico e registrazioni dell’accordo. Le elezioni concluse non cambiano; le approvazioni per elezioni ancora aperte vanno riverificate.</li>`) : '';
  return `<div class="invite-choice" data-invite-choice><p class="quiet-copy"><b>${esc(party.label)}</b> fa già parte di un altro accordo. Come vuoi invitarlo?</p><ul class="invite-preview">${partners}${stays}${merge}</ul><div class="setting-actions"><button class="secondary-button" data-world-invite="${esc(party.id)}" data-invite-mode="individual">Invita soltanto questo partito ${cost}</button>${impact.partners.length ? `<button class="secondary-button" data-world-invite="${esc(party.id)}" data-invite-mode="merge"${impact.mergeBlock ? ' disabled aria-disabled="true"' : ''}>Proponi la fusione delle intere alleanze ${cost}</button>` : ''}</div>${retry}</div>`;
}
// Where a position comes from and the documents of a party: drawn by ui/program-provenance.js, which arrives with the alliances page (observatory-view.js) — nothing before the texts are loaded.
const provenanceUi = () => programTexts()?.ui ?? null;
const provenance = (source, value) => provenanceUi()?.provenance(source, value) ?? '';
function programPanel(members, options, secretary) {
  if (!options.programAnalysis) return '';
  const partners = members.filter(member => !member.isPlayer);
  const blocks = partners.map(member => {
    const analysis = options.programAnalysis(member.id);
    if (!analysis) return '';
    const rows = analysis.rows.map(row => `<tr class="level-${esc(row.level)}" data-program-theme="${esc(row.id)}"><th scope="row">${esc(row.label)}</th><td>${esc(row.aText)}</td><td>${esc(row.bText)}${provenance(row.bSource, row.b)}</td><td><span class="badge ${row.level === 'incompatibile' ? 'badge-bad' : ''}">${esc(LEVEL_LABEL[row.level] ?? row.level)}</span>${secretary && !options.windowClosed && (row.level === 'incompatibile' || row.level === 'conflitto') ? ` <button type="button" class="secondary-button compact" data-world-compromise="${esc(member.id)}|${esc(row.id)}">Cerca un compromesso · 1 giorno · 3 cap.</button>` : ''}</td></tr>`).join('');
    const documented = documentedProgramOf(member);
    const english = typeof document !== 'undefined' && document.documentElement.lang === 'en';
    // what the party's documents are: their status (documented, partly, being drafted, no positions), the documents with kind and date, and the topics beyond the ten themes
    const docNote = provenanceUi()?.docNote(member, documented) ?? '';
    return `<details class="coalition-program" data-coalition-program="${esc(member.id)}"${analysis.hard.length ? ' open' : ''}><summary>Programma con ${esc(member.label)} · compatibilità ${Math.round(analysis.score * 100)}%${analysis.hard.length ? ` · <b class="bad-ink">${analysis.hard.length} incompatibilità da negoziare</b>` : ''}</summary>
      <div class="table-scroll"><table class="program-table"><thead><tr><th>Tema</th><th>Tu</th><th>${esc(member.label)}</th><th>Esito</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${provenanceUi()?.coverage(analysis.documented ?? 0) ?? ''}${docNote}</details>`;
  }).join('');
  return blocks ? `<h4>Programma comune</h4>${blocks}` : '';
}
// The elections the alliance can be registered as a coalition for: explicit approval, one election at a time, until the lists are filed.
function registrationPanel(alliance, options, secretary) {
  const list = options.coalitionElections?.() ?? [];
  if (!list.length) return '';
  const items = list.map(item => {
    const reg = item.registered;
    const state = reg?.status === 'approvata' ? '<span class="badge badge-good" data-coalition-state="registrata">Coalizione registrata</span>' : reg?.status === 'respinta' ? `<span class="badge badge-bad">Non approvata: ${esc(reg.reasons?.[0] ?? '')}</span>` : '';
    const action = reg?.status === 'approvata' ? '' : item.block ? `<small class="force-strategy" data-coalition-closed>${esc(item.block)}</small>` : secretary ? `<button type="button" class="secondary-button compact" data-world-register="${esc(item.id)}">Presenta come coalizione · 1 giorno · 4 cap.</button>` : `<small class="force-strategy">${esc(ROLE_REASON)}</small>`;
    return `<li data-coalition-election="${esc(item.id)}"><strong>${esc(item.label)}</strong> <small>voto del ${esc(formatDate(item.electionDate))} · adesioni fino al ${esc(item.deadline ? formatDate(item.deadline) : '—')}</small> ${state} ${action}</li>`;
  }).join('');
  return `<h4>Coalizioni per le elezioni</h4><p class="quiet-copy">L’alleanza è un accordo politico. Diventa coalizione per una elezione solo con una approvazione esplicita e fino al deposito delle liste: dopo, nessuna modifica.</p><ul class="coalition-elections">${items}</ul>`;
}

// The talks inside the alliance, one block for each election that is still open: leadership, candidacies, offices and the common programme, each with its own button (store.proposeAllianceTerm).
function talksPanel(alliance, options, secretary) {
  const elections = (options.coalitionElections?.() ?? []).filter(item => !item.block);
  if (!elections.length || !options.allianceTalkOptions || alliance.partyIds.length < 2) return '';
  const blocks = elections.map(election => {
    const talk = options.allianceTalkOptions(election.id);
    if (!talk) return '';
    const member = talk.members.map(item => `<option value="${esc(item.id)}">${esc(item.label)} · ${item.fair}% del peso</option>`).join('');
    const office = talk.offices.filter(item => !item.taken).map(item => `<option value="${esc(item.id)}">${esc(item.label)}</option>`).join('');
    const btn = (kind, label) => secretary ? `<button type="button" class="secondary-button compact" data-world-term="${kind}" data-term-election="${esc(election.id)}">${label} · 1 giorno · 2 cap.</button>` : '';
    const rows = talk.themes.map(row => `<tr data-talk-theme="${esc(row.id)}"><td>${esc(row.label)}</td><td>${esc(row.state)}</td><td>${row.state === 'concordato' ? '' : secretary ? `<button type="button" class="ghost-button compact" data-world-term="punto-comune" data-term-election="${esc(election.id)}" data-term-theme="${esc(row.id)}">Proponi punto comune</button>` : ''}</td></tr>`).join('');
    const open = talk.open.length ? `<ul class="talk-terms">${talk.open.map(term => `<li>${esc(term.text)}</li>`).join('')}</ul>` : '<p class="quiet-copy">Nessun accordo ancora concordato per questa elezione.</p>';
    return `<details class="alliance-talk" data-alliance-talk="${esc(election.id)}"><summary><strong>${esc(election.label)}</strong> <small>trattative fino al ${esc(formatDate(election.deadline))}</small></summary>
      <div class="talk-open"><h5>Concordato</h5>${open}</div>
      <div class="talk-form" data-term-form><h5>Capolista</h5><label>Chi guida la lista comune<select data-term-party>${member}</select></label>${btn('guida', 'Proponi come capolista')}</div>
      <div class="talk-form" data-term-form><h5>Candidature</h5><label>Per quale partito<select data-term-party>${member}</select></label><label>Punti di candidature oltre il suo peso<select data-term-extra><option value="3">+3 punti</option><option value="6">+6 punti</option><option value="10">+10 punti</option></select></label>${btn('collegi', 'Chiedi più candidature')}</div>
      <div class="talk-form" data-term-form><h5>Incarichi</h5><label>Per quale partito<select data-term-party>${member}</select></label><label>Incarico<select data-term-office>${office}</select></label>${btn('incarico', 'Chiedi l’incarico')}</div>
      <div class="talk-form"><h5>Programma comune</h5><table class="program-table"><thead><tr><th>Tema</th><th>Stato</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
  }).join('');
  return `<h4>Trattative nell’alleanza</h4><p class="quiet-copy">Chiedi ai partner capolista, candidature, incarichi e punti del programma: ognuno risponde secondo il suo peso e i rapporti. Gli accordi diventano impegni, verificati al voto. Dopo il deposito delle liste non si tratta più.</p>${blocks}`;
}
// What was asked and how it ended: the requests received (the ones waiting first), those sent, and the history.
function requestsPanel(options) {
  const view = options.allianceRequests?.();
  if (!view || (!view.sent.length && !view.received.length)) return '';
  const STATUS = { accettata: 'accettata', respinta: 'respinta', 'in-attesa': 'in attesa di risposta', scaduta: 'scaduta' };
  const KIND = { alleanza: 'alleanza', invito: 'invito alla coalizione', adesione: 'richiesta di adesione', coalizione: 'proposta di coalizione' };
  const row = item => `<li data-request="${esc(item.id)}" data-request-status="${esc(item.status)}"><strong>${esc(item.label)}</strong> <small>${esc(KIND[item.kind] ?? item.kind)} · ${esc(formatDate(item.date))}</small> <span class="badge ${item.status === 'accettata' ? 'badge-good' : item.status === 'respinta' ? 'badge-bad' : ''}">${esc(STATUS[item.status] ?? item.status)}</span>${item.reason ? `<small class="force-strategy">${esc(item.reason)}</small>` : ''}</li>`;
  const group = (title, items) => items.length ? `<h5>${title}</h5><ul class="request-list">${items.slice(0, 8).map(row).join('')}</ul>` : '';
  return `<section class="alliance-requests" data-alliance-requests><h4>Richieste</h4>${group('Ricevute', view.received)}${group('Inviate', view.sent)}</section>`;
}
const ROLE_REASON = 'Solo il segretario del partito decide intese e coalizioni: si diventa segretari fondando un partito o vincendo un congresso.';
// An accordion of the alliance page: icon, title and a one-line summary on the head; the state is remembered by the interface (data-remember), `open` says whether it starts open.
const allianceFold = (id, icon, title, summary, body, open = false) => body ? `<details class="alliance-fold" data-alliance-fold="${esc(id)}" data-remember="alliance-${esc(id)}"${open ? ' open' : ''}><summary><span class="fold-icon">${glyph(icon, 16)}</span><span class="alliance-fold-title"><strong>${esc(title)}</strong>${summary ? `<small>${summary}</small>` : ''}</span><span class="fold-chevron" aria-hidden="true"></span></summary><div class="alliance-fold-body">${body}</div></details>` : '';
// The weight of the members of an alliance, from the latest survey: the sum is made only of the readings that exist, and says which are missing (nothing is estimated).
export function allianceWeight(alliance, index, poll) {
  const members = alliance.partyIds.map(id => index[id]).filter(Boolean);
  const shareOf = id => poll?.results?.find(row => row.partyId === id)?.share ?? null;
  const measured = members.filter(member => shareOf(member.id) !== null);
  const missing = members.filter(member => shareOf(member.id) === null);
  const total = measured.reduce((sum, member) => sum + shareOf(member.id), 0);
  return { members, shareOf, measured, missing, total: measured.length ? total : null, complete: members.length > 0 && !missing.length };
}
const weightLine = w => w.total === null ? 'Nessuna rilevazione dei componenti nell’ultimo sondaggio: il peso non si calcola.' : `Insieme ${pct(w.total)} (somma delle rilevazioni dei componenti)${w.complete ? '' : `; mancano le rilevazioni di ${w.missing.map(member => member.label).join(', ')}: il totale è parziale`}.`;
const weightBar = (w, index) => w.measured.length ? `<div class="alliance-weight" role="img" aria-label="Peso dei partiti dell’alleanza">${w.measured.map(member => `<i style="flex:${Math.max(0.5, w.shareOf(member.id))};background:${esc(member.color ?? '#7f8c86')}" title="${esc(member.label)} ${esc(pct(w.shareOf(member.id)))}"></i>`).join('')}</div>` : '';
// «La mia coalizione»: the one place of the accord of the player's party. It reads world.alliances (never the poll: the party may be missing from the last survey) and holds who is in, who leads,
// what the coalition weighs, its cohesion, the conditions, the history, what is registered for the vote, and the commands (invite, leave).
// ---------- one card for each kind of election: municipal, provincial, regional, general, European ----------
// The alliance is a political accord; it becomes a coalition for ONE election only by an explicit approval (registerCoalition). Here every kind of vote has its own card with the elections still open: the
// state of the registration (and why it was refused), the members who approved it, the weight and the cohesion, the shares of candidacies the partners would claim, the common programme and what was agreed,
// the history of the accords and of the breaks. Everything is read from what the alliance and its talks already keep: nothing is decided here.
const ELECTION_KINDS = Object.freeze([['comunali', 'Elezioni comunali', ['comunali', 'comunale', 'amministrative']], ['provinciali', 'Elezioni provinciali', ['provinciali', 'provinciale']], ['regionali', 'Elezioni regionali', ['regionali', 'regionale']], ['politiche', 'Elezioni politiche', ['politiche', 'politica']], ['europee', 'Elezioni europee', ['europee', 'europea']]]);
const kindOfElection = item => (ELECTION_KINDS.find(([, , types]) => types.includes(String(item.type ?? '').toLowerCase())) ?? ELECTION_KINDS.find(([, , types]) => types.some(type => String(item.label ?? '').toLowerCase().includes(type.slice(0, 6)))))?.[0] ?? null;
// Who stands in the coalition of THIS election: the parties of the alliance are ticked at first, the others can be added; each one answers by its programme and its relation with the player (the engine decides at the approval).
function coalitionPicker(item, options) {
  const list = options.coalitionCandidates?.(item.id) ?? [];
  if (!list.length) return `<button type="button" class="secondary-button compact" data-world-register="${esc(item.id)}">Presenta come coalizione · 1 giorno · 4 cap.</button>`;
  const rows = list.slice(0, 14).map(party => `<li><label><input type="checkbox" data-coalition-pick="${esc(item.id)}" value="${esc(party.id)}"${party.chosen ? ' checked' : ''}> <b>${esc(party.abbreviation)}</b> <small>${party.share === null ? '' : `${Number(party.share).toFixed(1).replace('.', ',')}% · `}${party.inAlliance ? 'nell’alleanza' : 'fuori dall’alleanza'} · rapporti ${party.relation > 0 ? '+' : ''}${party.relation}${party.clash ? ` · distanza su ${esc(String(party.clash).toLowerCase())}` : ''}</small></label></li>`).join('');
  return `<h5>Scegli i partiti di questa coalizione</h5><ul class="coal-pick">${rows}</ul><button type="button" class="secondary-button compact" data-world-register="${esc(item.id)}">Presenta questa coalizione · 1 giorno · 4 cap.</button><small class="force-strategy">Ogni elezione ha la sua composizione: puoi presentare partner diversi alle comunali, alle provinciali e alle altre. Ogni partito risponde in base al programma e ai rapporti.</small>`;
}
function electionBoard(alliance, options, { members, weight, cohesion, secretary }) {
  const list = options.coalitionElections?.() ?? [];
  const labelOf = id => members.find(member => member.id === id)?.label ?? id;
  const history = alliance.history ?? [];
  const cards = ELECTION_KINDS.map(([id, title]) => {
    const items = list.filter(item => kindOfElection(item) === id);
    const state = items.some(item => item.registered?.status === 'approvata') ? ['Coalizione registrata', 'good'] : items.some(item => !item.block) ? ['Da registrare', 'warn'] : items.length ? ['Liste depositate', 'bad'] : ['Nessuna elezione in vista', 'off'];
    const body = items.length ? items.map(item => {
      const reg = item.registered;
      const talk = options.allianceTalkOptions?.(item.id) ?? null;
      const agreed = talk ? talk.themes.filter(row => row.state === 'concordato').length : 0, total = talk?.themes?.length ?? 0;
      const open = talk?.open ?? [];
      const approving = reg?.status === 'approvata' ? (reg.members ?? alliance.partyIds).map(labelOf) : [];
      const shares = talk?.members?.length ? `<ul class="coal-shares" aria-label="Quota di candidature in base al peso">${talk.members.map(member => `<li><span>${esc(member.label)}</span><b class="hq-bar"><i style="width:${Math.max(4, Math.min(100, member.fair))}%"></i></b><small>${member.fair}%</small></li>`).join('')}</ul>` : '';
      const past = history.filter(entry => entry.text.includes(item.label)).slice(-3).map(entry => `<li>${esc(entry.text)}</li>`).join('');
      return `<article class="coal-election" data-coal-election="${esc(item.id)}"><header><strong>${esc(item.label)}</strong><small>voto del ${esc(formatDate(item.electionDate))} · adesioni fino al ${esc(item.deadline ? formatDate(item.deadline) : '—')}</small></header>
        <p class="coal-state tone-${reg?.status === 'approvata' ? 'good' : reg?.status === 'respinta' ? 'bad' : item.block ? 'off' : 'warn'}">${reg?.status === 'approvata' ? 'Coalizione registrata: i partiti hanno approvato per questa elezione.' : reg?.status === 'respinta' ? `Non approvata: ${esc(reg.reasons?.[0] ?? '')}.` : item.block ? esc(item.block) : 'Ancora da registrare: l’alleanza non è automaticamente una coalizione elettorale.'}</p>
        <dl class="hq-facts"><div><dt>Partiti che approvano</dt><dd>${approving.length ? approving.map(esc).join(', ') : 'nessuna approvazione ancora'}</dd></div><div><dt>Peso elettorale</dt><dd>${esc(weightLine(weight))}</dd></div><div><dt>Coesione</dt><dd>${cohesion}/100</dd></div><div><dt>Programma comune</dt><dd>${total ? `${agreed} temi su ${total} concordati` : 'non ancora rilevato'}${open.length ? ` · ${open.length} ${open.length === 1 ? 'accordo' : 'accordi'} aperti` : ''}</dd></div></dl>
        ${shares ? `<h5>Distribuzione di candidati e liste (quota in base al peso)</h5>${shares}` : ''}
        ${open.length ? `<h5>Accordi e compromessi per questa elezione</h5><ul class="talk-terms">${open.map(term => `<li>${esc(term.text)}</li>`).join('')}</ul>` : ''}
        ${past ? `<h5>Storico di questa elezione</h5><ul class="coalition-history">${past}</ul>` : ''}
        ${reg?.status === 'approvata' ? `<h5>Composizione registrata</h5><ul class="coal-members">${(reg.approvals ?? (reg.members ?? []).map(id => ({ id, label: labelOf(id), approved: true }))).map(entry => `<li class="${entry.approved === false ? 'is-no' : 'is-ok'}"><b>${esc(entry.label ?? labelOf(entry.id))}</b> <small>${entry.approved === false ? 'non approva' : 'approva'}${reg.custom ? (entry.inAlliance === false ? ' · fuori dall’alleanza' : '') : ''}</small></li>`).join('')}</ul>${item.block ? '<small class="force-strategy">Liste depositate: la composizione resta congelata fino al voto.</small>' : secretary ? `<button type="button" class="ghost-button compact" data-world-withdraw="${esc(item.id)}">Ritira la coalizione per questa elezione</button>` : ''}`
          : item.block ? '' : secretary ? coalitionPicker(item, options) : `<small class="force-strategy">${esc(ROLE_REASON)}</small>`}</article>`;
    }).join('') : '<p class="quiet-copy">Nessuna elezione di questo tipo ancora in calendario: le coalizioni si formano solo per una elezione precisa.</p>';
    return `<details class="coal-kind" data-coal-kind="${esc(id)}"${items.some(item => !item.block) ? ' open' : ''}><summary><strong>${esc(title)}</strong><span class="coal-chip tone-${state[1]}">${esc(state[0])}</span><small>${items.length} ${items.length === 1 ? 'elezione' : 'elezioni'}</small></summary><div class="coal-kind-body">${body}</div></details>`;
  }).join('');
  const rotture = history.filter(entry => /lascia|esce|rott|confluisc|sciolt|non approvata/i.test(entry.text)).slice(-4).map(entry => `<li>${esc(entry.text)}</li>`).join('');
  return `<div class="coal-board" data-coal-board><p class="quiet-copy">Una scheda per ogni tipo di elezione. Le alleanze generali non sono coalizioni elettorali: ogni coalizione si registra e si approva per la singola elezione, fino al deposito delle liste.</p>${cards}${rotture ? `<h4>Rotture e conseguenze</h4><ul class="coalition-history">${rotture}</ul>` : ''}</div>`;
}
export function myCoalitionPanel(state, world, index, poll, options = {}) {
  const player = world.parties.find(item => item.isPlayer);
  if (!player) return '';
  const alliance = allianceOf(world, player.id);
  const secretary = Boolean(options.secretary);
  const report = state.ui?.allianceReport;
  const reportHtml = report?.kind === 'invito' ? inviteReport(report) : report?.kind === 'uscita' ? exitReport(report) : '';
  if (!alliance) return `<section class="my-coalition" data-my-coalition="none"><header><strong>La mia coalizione</strong> <span class="badge">Autonomo</span></header>${reportHtml}<p class="quiet-copy">Il tuo partito non fa parte di nessuna intesa o coalizione: ${secretary ? (options.windowClosed ? 'le liste sono depositate: le intese riprendono dopo il voto.' : 'per cercarne una usa «Crea alleanza» (1 giorno, 4 punti di capitale politico) sulla scheda di un partito: l’altra forza può rifiutare. Dopo la prima alleanza potrai invitare altri partiti e ampliarla.') : esc(ROLE_REASON)}</p></section>`;
  const members = alliance.partyIds.map(id => index[id]).filter(Boolean);
  const kindInfo = allianceKind(world, alliance);
  const coalition = kindInfo.kind === 'coalizione';
  const leader = index[alliance.leaderId] ?? [...members].sort((a, b) => (b.baseline ?? 0) - (a.baseline ?? 0))[0] ?? null;
  const shareOf = id => poll?.results?.find(row => row.partyId === id)?.share ?? null;
  const measured = members.filter(member => shareOf(member.id) !== null);
  const total = measured.reduce((sum, member) => sum + shareOf(member.id), 0);
  const rows = members.map(member => `<li data-coalition-member="${esc(member.id)}"><strong>${esc(member.label)}</strong>${member.id === leader?.id ? ' <span class="badge badge-kind">Capofila</span>' : ''}${member.isPlayer ? ' <span class="badge">Tu</span>' : ''}<small>${shareOf(member.id) === null ? '<span>non nell’ultima rilevazione</span>' : pct(shareOf(member.id))}${member.position ? ` · ${esc(member.position)}` : ''}</small>${member.isPlayer || !Number.isFinite(Number(member.playerRelation)) ? '' : ` <span class="relation-chip ${member.playerRelation >= 10 ? 'good' : member.playerRelation <= -10 ? 'bad' : ''}" data-coalition-relation>Rapporto con te: ${esc(relationLabel(member.playerRelation))} · ${member.playerRelation > 0 ? '+' : ''}${Math.round(member.playerRelation)}</span>`}</li>`).join('');
  const terms = (alliance.terms ?? []).slice(-6).map(term => `<li><span>${esc(term.text)}</span>${term.status ? ` <span>— ${esc({ aperto: 'in sospeso fino al voto', mantenuto: 'mantenuto', tradito: 'non rispettato', decaduto: 'decaduto' }[term.status] ?? term.status)}</span>` : ''}</li>`).join('');
  const history = (alliance.history ?? []).slice(-5).map(item => `<li>${esc(item.text)}</li>`).join('');
  const cohesion = Math.max(0, Math.min(100, Math.round(alliance.cohesion)));
  const state_ = cohesion < 25 ? 'in crisi' : cohesion < 40 ? 'fragile' : 'solida';
  // what is registered for a specific election (the lists filed) may differ from the political accord
  const registered = state.national?.campaign?.coalitions?.find(item => item.partyIds.includes(player.id)) ?? null;
  const filed = Boolean(state.national?.campaign?.fixed);
  const sameAsPolitical = registered && registered.partyIds.length === alliance.partyIds.length && registered.partyIds.every(id => alliance.partyIds.includes(id));
  const registeredHtml = registered ? `<div class="coalition-registered" data-coalition-registered><h4>Coalizione registrata per le politiche del ${esc(formatDate(state.national.campaign.electionDate))}</h4><p><span>${esc(registered.label)}: ${esc(registered.partyIds.map(id => index[id]?.label ?? id).join(', '))}.</span> <span>${filed ? 'Liste depositate: la composizione non cambia fino al voto.' : 'Composizione provvisoria: si fissa al deposito delle liste.'}</span>${filed && !sameAsPolitical ? ' <span>L’accordo politico oggi è diverso, ma per il voto vale la composizione registrata.</span>' : ''}</p></div>` : '';
  const free = state.game?.status !== 'ended' ? [...Object.values(index)].filter(party => !party.isPlayer && party.active !== false && !alliance.partyIds.includes(party.id) && poll?.results?.some(row => row.partyId === party.id) && !options.inviteBlock?.(party.id)) : [];
  const choices = free.map(party => ({ party, chance: options.inviteOdds?.(party.id)?.chance ?? null })).sort((a, b) => (b.chance ?? 0) - (a.chance ?? 0));
  let invite = options.windowClosed ? '<small class="force-strategy" data-invite-closed>Intese ferme fino al voto: gli inviti riprendono dopo.</small>'
    : !secretary ? `<small class="force-strategy" data-invite-closed>${esc(ROLE_REASON)}</small>`
      : choices.length ? `<div class="coalition-invite"><label><span>Invita un partito</span><select data-invite-select>${choices.map(item => `<option value="${esc(item.party.id)}">${esc(item.party.label)}${item.chance === null ? '' : ` · ${Math.round(item.chance * 100)}%`}</option>`).join('')}</select></label><button type="button" class="secondary-button" data-world-invite-selected>Invita soltanto il partito scelto · 1 giorno · 4 cap.</button></div>${choices.filter(item => options.inviteImpact?.(item.party.id)).map(item => `<div class="invite-choice-host" data-invite-for="${esc(item.party.id)}"${item.party.id === choices[0].party.id ? '' : ' hidden'}>${invitePanel(item.party, options)}</div>`).join('')}` : '<small class="force-strategy">Nessun altro partito invitabile in questo momento.</small>';
  // Why an invitation cannot be sent is said BEFORE the click (not only as a toast after it): the political capital it costs is checked here, and the buttons stay off until there is enough.
  if (secretary && !options.windowClosed && Number.isFinite(Number(options.capital)) && Number(options.capital) < 4) {
    invite = `<small class="force-strategy" data-invite-capital>Per invitare un partito servono 4 punti di capitale politico: ne hai ${Math.floor(Number(options.capital))}. Si guadagna con le attività del partito, i successi e le riunioni; poi l’invito torna disponibile.</small>${invite.replace(/<button([^>]*data-world-invite)/g, '<button disabled aria-disabled="true"$1')}`;
  }
  const leave = secretary
    ? `<button type="button" class="secondary-button" data-world-break="${esc(alliance.id)}">Esci dall’accordo${alliance.partyIds.length >= 3 ? ' (gli altri restano insieme)' : ''}</button>${options.windowClosed ? '<small class="force-strategy">Le liste sono depositate: puoi uscire, ma la composizione registrata per il voto resta quella.</small>' : ''}`
    : `<button type="button" class="secondary-button" disabled aria-disabled="true" data-world-break-disabled title="${esc(ROLE_REASON)}">Esci dall’accordo</button><small class="force-strategy" data-leave-reason>${esc(ROLE_REASON)}</small>`;
  const weight = allianceWeight(alliance, index, poll);
  const kindBadge = `<span class="badge badge-kind" data-coalition-kind="${esc(kindInfo.kind)}">${coalition ? 'Coalizione elettorale' : 'Alleanza politica'}</span>`;
  const memberFold = allianceFold('composizione', 'users', 'Composizione e peso', `${members.length} partiti · ${weight.total === null ? 'peso non rilevato' : `insieme ${pct(weight.total)}`}`, `${weightBar(weight, index)}<ul class="coalition-members">${rows}</ul><p class="quiet-copy">${esc(weightLine(weight))}</p>`, true);
  const cohesionFold = allianceFold('coesione', 'heart', 'Coesione e rapporti', `${cohesion}/100 · ${esc(state_)}`, `<p><span>Coesione:</span> <b class="hq-bar ${cohesion < 30 ? 'danger' : ''}"><i style="width:${cohesion}%"></i></b> <small><span>${cohesion}/100 (sim.) ·</span> <span data-coalition-state>${esc(state_)}</span></small></p>${cohesion < 40 ? '<p class="parliament-note" data-coalition-crisis>La coesione è bassa: se scende sotto 25 la coalizione perde il membro più distante (anche il tuo partito, che esce da solo) o, se siete in due, l’intesa si rompe.</p>' : ''}`, cohesion < 40);
  const programHtml = programPanel(members, options, secretary);
  const programFold = allianceFold('programma', 'book', 'Compatibilità programmatica', 'tema per tema, con ogni partner', programHtml);
  const talksHtml = `${talksPanel(alliance, options, secretary)}${requestsPanel(options)}${terms ? `<h4>Condizioni e accordi</h4><ul class="coalition-terms">${terms}</ul>` : '<p class="quiet-copy">Nessuna condizione particolare è stata concordata.</p>'}`;
  const talksFold = allianceFold('trattative', 'law', 'Trattative e accordi', terms ? 'condizioni concordate e trattative aperte' : 'nessuna condizione concordata', talksHtml);
  const activitiesHtml = activitiesPanel(alliance, members, options, secretary);
  const activitiesFold = allianceFold('attivita', 'flag', 'Attività comuni', 'cose da fare insieme agli alleati', activitiesHtml);
  const electionsFold = allianceFold('elezioni', 'sections', 'Elezioni, una per una', 'comunali, provinciali, regionali, politiche, europee', electionBoard(alliance, options, { members, weight, cohesion, secretary }));
  const registrationHtml = `${registeredHtml}${registrationPanel(alliance, options, secretary)}`;
  const registrationFold = allianceFold('registrazione', 'ballot', 'Registrazione per le elezioni', registered ? 'coalizione registrata' : 'alleanza politica: non ancora registrata', registrationHtml);
  const ruptureFold = allianceFold('rotture', 'alert', 'Cronologia e rotture', 'cosa è successo e cosa succede se ci si lascia', `${history ? `<ul class="coalition-history">${history}</ul>` : '<p class="quiet-copy">Nessun evento registrato.</p>'}<p class="quiet-copy">Uscire dall’accordo peggiora i rapporti con gli alleati; se la coesione scende sotto 25 la coalizione perde il membro più distante. Dopo il deposito delle liste la composizione registrata per il voto non cambia.</p>`);
  const canText = options.windowClosed ? 'le intese sono ferme fino al voto (inviti e uscite riprendono dopo).' : !secretary ? 'solo il segretario del partito invita o esce dall’accordo; tu puoi migliorare i rapporti con le tue attività.' : `${choices.length ? `invitare uno dei ${choices.length} partiti liberi` : 'nessun partito libero da invitare'} · uscire dall’accordo${alliance.partyIds.length >= 3 ? ' (gli altri restano insieme)' : ' (l’intesa si scioglie)'}.`;
  // A summary card first (name, kind, the three numbers that matter), then the commands one under the other; everything else is a closed fold.
  const tile = (label, value, tone = '') => `<div class="alliance-tile ${tone}"><small>${esc(label)}</small><strong>${value}</strong></div>`;
  const summary = `<div class="alliance-summary" data-alliance-summary>
      <div class="alliance-summary-head"><div class="alliance-summary-title"><span class="section-kicker alliance-kicker">${coalition ? 'La mia coalizione' : 'La mia alleanza'}</span><h3>${esc(alliance.label)}</h3></div>${kindBadge}</div>
      <div class="alliance-tiles">${tile('Partiti', String(members.length))}${tile('Peso nei sondaggi', weight.total === null ? '—' : esc(pct(weight.total)))}${tile('Coesione', `${cohesion}<small>/100</small>`, cohesion < 25 ? 'is-bad' : cohesion < 40 ? 'is-warn' : 'is-good')}${leader ? tile('Guida', esc(leader.abbreviation ?? leader.label)) : ''}</div>
      ${weight.measured.length && !weight.complete ? '<p class="quiet-copy">Peso calcolato solo sui partiti rilevati.</p>' : ''}
      <p class="quiet-copy" data-kind-note>${esc(kindInfo.label)}${coalition ? '' : '. Diventa una coalizione solo se tutti la approvano per una elezione precisa, prima del deposito delle liste.'}</p>
    </div>`;
  return `<section class="my-coalition" data-my-coalition="${esc(alliance.id)}">
    ${reportHtml}
    ${summary}
    <p class="coalition-can" data-coalition-can><strong>Cosa puoi fare ora:</strong> ${esc(canText)}</p>
    <div class="coalition-actions">${invite}${leave}</div>
    <div class="alliance-folds">${memberFold}${cohesionFold}${programFold}${talksFold}${activitiesFold}${electionsFold}${registrationFold}${ruptureFold}</div></section>`;
}


// The picture of ALL the alliances of the world: one card each, with the weight of the members read from their own surveys (the sum says when a reading is missing), the cohesion, the agreements and the breaks.
export function alliancesOverview(state, world, index, poll, options = {}) {
  const list = world.alliances.filter(item => item.status === 'active' && item.partyIds.length >= 2);
  const player = world.parties.find(item => item.isPlayer);
  const mine = player ? allianceOf(world, player.id) : null;
  const coalitions = list.filter(item => allianceKind(world, item).kind === 'coalizione');
  const registered = state.national?.campaign?.coalitions ?? [];
  const autonomous = world.parties.filter(item => item.active !== false && (item.isPlayer || isSurveyed(item)) && !list.some(entry => entry.partyIds.includes(item.id))).length;
  const kpis = `<div class="sx-kpis"><div class="sx-kpi"><span>Alleanze attive</span><b>${list.length}</b></div><div class="sx-kpi"><span>Coalizioni (3+ forze)</span><b>${coalitions.length}</b></div><div class="sx-kpi"><span>Registrate per il voto</span><b>${registered.length}</b></div><div class="sx-kpi"><span>Partiti autonomi</span><b>${autonomous}</b></div></div>`;
  const cards = list.map(alliance => {
    const kind = allianceKind(world, alliance);
    const w = allianceWeight(alliance, index, poll);
    const leader = index[alliance.leaderId] ?? null;
    const cohesion = Math.max(0, Math.min(100, Math.round(alliance.cohesion)));
    const tone = cohesion < 25 ? 'in crisi' : cohesion < 40 ? 'fragile' : 'solida';
    const members = `<ul class="coalition-members">${w.members.map(member => `<li><strong>${esc(member.label)}</strong>${member.id === leader?.id ? ' <span class="badge badge-kind">Capofila</span>' : ''}${member.isPlayer ? ' <span class="badge">Tu</span>' : ''}<small>${w.shareOf(member.id) === null ? 'non nell’ultima rilevazione' : pct(w.shareOf(member.id))}</small></li>`).join('')}</ul>`;
    const terms = (alliance.terms ?? []).slice(-5).map(term => `<li>${esc(term.text)}${term.status ? ` — ${esc({ aperto: 'in sospeso fino al voto', mantenuto: 'mantenuto', tradito: 'non rispettato', decaduto: 'decaduto' }[term.status] ?? term.status)}` : ''}</li>`).join('');
    const breaks = (alliance.history ?? []).filter(item => /lascia|esce|rott|confluisc|sciolt/i.test(item.text)).slice(-4).map(item => `<li>${esc(item.text)}</li>`).join('');
    const reg = registered.find(item => item.partyIds.length === alliance.partyIds.length && item.partyIds.every(id => alliance.partyIds.includes(id)));
    const programme = alliance.id === mine?.id ? 'Compatibilità programmatica tema per tema nella scheda «La mia alleanza».' : 'La compatibilità programmatica si calcola solo per i partiti con cui tratti: non è disponibile per le intese degli altri.';
    return `<article class="alliance-card${alliance.id === mine?.id ? ' is-mine' : ''}" data-alliance-card="${esc(alliance.id)}"><header><div><strong>${esc(alliance.label)}</strong> <span class="badge badge-kind">${esc(kind.label)}</span>${alliance.id === mine?.id ? ' <span class="badge">La tua</span>' : ''}${reg ? ' <span class="badge badge-good">Registrata per il voto</span>' : ''}</div><small>${w.members.length} partiti${leader ? ` · guida: ${esc(leader.label)}` : ''} · dal ${esc(shortDate(alliance.since))}</small></header>
      ${weightBar(w, index)}<p data-alliance-weight>${esc(weightLine(w))}</p>
      <p class="alliance-cohesion"><span>Coesione</span> <b class="hq-bar ${cohesion < 30 ? 'danger' : ''}"><i style="width:${cohesion}%"></i></b> <small>${cohesion}/100 (sim.) · ${esc(tone)}</small></p>
      ${allianceFold(`c-${alliance.id}-composizione`, 'users', 'Composizione e peso', `${w.members.length} partiti`, members)}
      ${allianceFold(`c-${alliance.id}-accordi`, 'law', 'Trattative e accordi', terms ? 'condizioni concordate' : 'nessuna condizione', terms ? `<ul class="coalition-terms">${terms}</ul>` : '<p class="quiet-copy">Nessuna condizione particolare è stata concordata.</p>')}
      ${allianceFold(`c-${alliance.id}-programma`, 'book', 'Compatibilità programmatica', '', `<p class="quiet-copy">${esc(programme)}</p>`)}
      ${allianceFold(`c-${alliance.id}-rotture`, 'alert', 'Rotture e conseguenze', breaks ? 'ci sono stati addii' : 'nessuna rottura', breaks ? `<ul class="coalition-history">${breaks}</ul><p class="quiet-copy">Chi lascia un’alleanza ne indebolisce la coesione; sotto 25 la coalizione perde il membro più distante.</p>` : '<p class="quiet-copy">Nessuna rottura registrata: se la coesione scende sotto 25 la coalizione perde il membro più distante.</p>')}</article>`;
  }).join('') || '<p class="quiet-copy">Nessuna alleanza attiva: i partiti sono tutti autonomi.</p>';
  return `<div class="alliances-overview" data-alliances-overview>${kpis}<div class="alliance-cards">${cards}</div><p class="poll-footnote">Il peso di un’alleanza è la somma delle rilevazioni dei suoi partiti nell’ultimo sondaggio simulato: se ne manca una, il totale è parziale e lo dice. Nessuna stima è aggiunta.</p></div>`;
}
export function forcesGrid(state, world, poll, index, logo, realLeader, secretary, options = {}) {
  const player = world.parties.find(item => item.isPlayer);
  const playerAlliance = player ? allianceOf(world, player.id) : null;
  const rows = [...poll.results].sort((a, b) => b.share - a.share).map(row => {
    const party = index[row.partyId];
    const alliance = allianceOf(world, party.id);
    const strategy = STRATEGIES[party.strategy] ?? STRATEGIES.autonoma;
    const kind = options.kindOf?.(party.id) ?? null;
    const open = secretary && player && !party.isPlayer && state.game?.status !== 'ended' && !options.windowClosed;
    const proposeBlock = open && !playerAlliance ? options.allianceBlock?.(party.id) ?? null : null;
    const canPropose = open && !playerAlliance && !proposeBlock;
    const canInvite = open && playerAlliance && !playerAlliance.partyIds.includes(party.id);
    const inviteBlockText = canInvite ? options.inviteBlock?.(party.id) ?? null : null;

    // The alliance and coalition commands of a force: ONE closed fold per card («Alleanza e coalizione», with the odds of acceptance as a badge on its head), so that every card keeps its size and the
    // long explanations (who is involved, what stays, the merge) open to the full width of the grid instead of a narrow column. A card with nothing to offer has no fold.
    const proposeOdds = canPropose ? options.allianceOdds?.(party.id) ?? null : null, inviteOddsOf = canInvite && !inviteBlockText ? options.inviteOdds?.(party.id) ?? null : null;
    const chance = (proposeOdds ?? inviteOddsOf)?.chance ?? null;
    const forceBody = [
      canPropose ? oddsBlock(proposeOdds) : '',
      canPropose && options.refusedUntil?.(party.id) ? `<small class="force-strategy" data-alliance-retry>Richiesta respinta: potrai ripresentarla dal ${esc(formatDate(options.refusedUntil(party.id)))}.</small>` : canPropose ? `<button class="secondary-button" data-world-alliance="${esc(party.id)}">Crea alleanza · 1 giorno · 4 cap.</button>` : '',
      proposeBlock ? `<small class="force-strategy" data-alliance-block>${esc(proposeBlock)}</small>` : '',
      inviteOddsOf ? oddsBlock(inviteOddsOf, inviteOddsOf.merge) : '',
      canInvite && !inviteBlockText ? invitePanel(party, options) : '',
      inviteBlockText ? `<small class="force-strategy" data-invite-block>${esc(inviteBlockText)}</small>` : '',
      secretary && player && !party.isPlayer && !playerAlliance && options.windowClosed ? '<small class="force-strategy">Intese ferme fino al voto.</small>' : ''
    ].filter(Boolean).join('');
    const compat = chance === null ? '' : `<b class="force-compat ${chance >= 0.6 ? 'is-good' : chance >= 0.35 ? 'is-warn' : 'is-bad'}" data-force-compat>${Math.round(chance * 100)}% di accettare</b>`;
    const forceActions = forceBody ? `<details class="force-more" data-force-more="${esc(party.id)}"><summary><span>${canInvite ? 'Invito alla coalizione' : canPropose ? 'Nuova alleanza' : 'Intese'}</span>${compat}</summary><div class="force-more-body">${forceBody}</div></details>` : '';
    const relation = Number(party.playerRelation ?? 0);
    const leader = party.refSource === 'real' ? realLeader?.(party.id) : null;
    return `<article class="force-card ${party.isPlayer ? 'is-player' : ''}" style="--force:${esc(party.color)}">
      <header>${emblem({ label: party.label, abbreviation: party.abbreviation, color: party.color, logo: logo?.(party.id) }, 'md')}<div><strong>${esc(party.label)}</strong><small>${party.isPlayer ? 'Il tuo partito' : `${esc(strategy.label)} da S${party.strategySince ?? 1}`}</small></div><b>${pct(row.share)}</b></header>
      <dl>
        <div><dt>Vertici (dato reale)</dt><dd>${esc(party.refSource === 'real' ? (leader ?? 'Non documentati nel dataset') : party.isPlayer ? 'Il tuo gruppo dirigente' : 'Forza simulata')}</dd></div>
        ${kind?.components?.length ? `<div><dt>Componenti (partiti)</dt><dd>${esc(kind.components.join(' + '))}</dd></div>` : ''}
        ${party.position ? `<div><dt>Collocazione${party.refSource === 'real' ? ' (documento 24/09/2026)' : ''}</dt><dd>${esc(party.position)}</dd></div>` : ''}
        ${party.pollReference ? `<div><dt>Punto di partenza (reale)</dt><dd>${pct(party.pollReference.share)} · ${esc(party.pollReference.label)}</dd></div>` : ''}
        ${party.enteredWeek ? `<div><dt>Nei sondaggi (sim.)</dt><dd>Dalla settimana ${party.enteredWeek}</dd></div>` : ''}
        ${party.governing ? '<div><dt>Maggioranza reale</dt><dd>Nel governo in carica all’avvio</dd></div>' : ''}
        ${party.life?.congresses ? `<div><dt>Congressi (sim.)</dt><dd>${party.life.congresses} · leadership ${esc(party.life.leadership)}</dd></div>` : ''}
        ${party.reference ? `<div><dt>2×1000 ${esc(party.reference.year)} (reale)</dt><dd>${pct(party.reference.shareOfChoices, 2)} · ${euro(party.reference.validChoices)} scelte</dd></div>` : ''}
        <div><dt>Coesione (sim.)</dt><dd><b class="hq-bar ${party.cohesion < 30 ? 'danger' : ''}"><i style="width:${party.cohesion}%"></i></b></dd></div>
        ${player && !party.isPlayer ? `<div><dt>Rapporto con te (sim.)</dt><dd><span class="relation-chip ${relation >= 10 ? 'good' : relation <= -10 ? 'bad' : ''}">${esc(relationLabel(relation))} · ${relation > 0 ? '+' : ''}${Math.round(relation)}</span></dd></div>` : ''}
      </dl>
      ${party.isPlayer ? '' : `<p class="force-strategy">${esc(strategy.detail)}</p>`}
      <div class="force-badges">${kind ? `<span class="badge badge-kind">${esc(kind.label)}</span>` : ''}${party.presence?.status ? `<span class="badge badge-presence presence-${esc(party.presence.status)}">${esc(PRESENCE_LABELS[party.presence.status])}</span>` : ''}${party.crisis ? '<span class="badge badge-bad">Crisi interna</span>' : ''}${alliance ? `<span class="badge">${glyph('link', 13)} ${esc(alliance.label)} · ${esc(allianceKind(world, alliance).label.toLowerCase())}</span>` : ''}</div>
      ${forceActions}
    </article>`;
  }).join('');
  const note = player && !secretary ? '<p class="parliament-note">Alleanze e rotture le decide il segretario del partito: da iscritto o dirigente puoi solo influenzare i rapporti con le tue attività.</p>' : '';
  return `${note}${player && !options.withoutCoalition ? myCoalitionPanel(state, world, index, poll, { secretary, windowClosed: options.windowClosed, allyKinds: options.allyKinds, allyActivities: options.allyActivities, allyOdds: options.allyOdds, funds: options.funds, capital: options.capital, inviteOdds: options.inviteOdds, programAnalysis: options.programAnalysis, allianceTalkOptions: options.allianceTalkOptions, allianceRequests: options.allianceRequests, coalitionElections: options.coalitionElections, coalitionCandidates: options.coalitionCandidates, refusedUntil: options.refusedUntil, inviteBlock: options.inviteBlock, inviteImpact: options.inviteImpact }) : ''}<div class="force-grid">${rows}</div>`;
}

// The reason of a way out of the polls, with the figures that decided it: the SIMULATED consensus (what the thresholds read), the weeks it was held, the state it was in and for how long, and
// the figure the latest poll PUBLISHED (one institute's measure, with its margin: it is not the consensus the rules use).
export function evidenceParts(evidence) {
  if (!evidence) return [];
  const published = evidence.published ? `Ultimo sondaggio pubblicato: ${pct(evidence.published.share)}${evidence.published.institute ? ` (${evidence.published.institute})` : ''}: misura di un singolo istituto, diversa dal consenso simulato.` : 'Nessun dato pubblicato nell’ultimo sondaggio.';
  const was = `Stato precedente: ${PRESENCE_LABELS[evidence.from] ?? evidence.from}${Number.isFinite(evidence.weeksIn) ? ` da ${evidence.weeksIn} settimane (minimo ${evidence.minWeeks}).` : '.'}`;
  const cooldown = Number.isFinite(evidence.cooldownUntil) ? [`Non può rientrare prima della settimana ${evidence.cooldownUntil} (cooldown).`] : [];
  if (evidence.rule === 'fusione') return [`Confluita in ${evidence.intoLabel}.`, `Consenso simulato ${pct(evidence.share, 2)}, sotto la soglia di consolidamento (${pct(evidence.maxShare, 1)}).`, was, published];
  if (evidence.rule === 'osservazione') return [`Osservazione conclusa dopo ${evidence.weeksIn} settimane (massimo ${evidence.maxWeeks}).`, `Consenso simulato ${pct(evidence.share, 2)}, sotto la soglia d’ingresso (${pct(evidence.threshold, 2)}).`, published, ...cooldown];
  return [`Consenso simulato ${pct(evidence.share, 2)}, sotto la soglia di ${pct(evidence.threshold, 2)} per ${evidence.weeksBelow} settimane consecutive (ne servivano ${evidence.weeksRequired}).`, was, published, ...cooldown];
}
export const evidenceLine = evidence => evidenceParts(evidence).join(' ');
// Presence in the polls: who is consolidated, surveyed, emerging or outside, the latest moves and the rules.
export function presencePanel(world) {
  const overview = presenceOverview(world);
  if (!overview) return '';
  const chip = item => `<span class="presence-chip ${item.isPlayer ? 'is-player' : ''}" data-tip="${esc(`${item.label}${item.since ? ` · in questo stato dalla settimana ${item.since}` : ''}`)}" tabindex="0">${esc(item.abbreviation || item.label)}</span>`;
  const group = (id, label, items, note, body = items.map(chip).join('') || '<em>nessuna forza</em>') => `<div class="presence-group presence-${id}"><div><strong>${esc(label)} · ${items.length ?? items}</strong><small>${esc(note)}</small></div><div class="presence-chips">${body}</div></div>`;
  const emerging = overview.emerging.map(item => `<span class="presence-chip is-emerging" data-tip="${esc(`${item.label}: circa ${pct(item.share)} (stima simulata, ancora dentro “Altri”)`)}" tabindex="0">${esc(item.abbreviation || item.label)} · ~${pct(item.share)}</span>`).join('') || '<em>nessuna forza</em>';
  const exited = overview.exited.map(item => `<span class="presence-chip is-out" data-tip="${esc(`${item.label}: uscita dalla rilevazione nella settimana ${item.week}; la sua storia nei sondaggi resta. ${evidenceLine(item.evidence)}`)}" tabindex="0">${esc(item.abbreviation || item.label)} · uscita S${item.week}</span>`).join('');
  const merged = overview.merged.map(item => `<span class="presence-chip is-out" data-tip="${esc(`${item.label}: ${evidenceLine(item.evidence)}`)}" tabindex="0">${esc(item.abbreviation || item.label)} · fusa S${item.week}</span>`).join('');
  const rules = PRESENCE_RULES;
  const moves = overview.moves.length ? `<ul class="presence-moves">${overview.moves.map(move => `<li><span>S${move.week}</span><b>${esc(move.label)}</b><em>${esc(PRESENCE_LABELS[move.from])} → ${esc(move.merged ? 'Fusa' : PRESENCE_LABELS[move.to])}</em>${move.evidence ? `<small class="presence-why">${evidenceParts(move.evidence).map(part => `<span>${esc(part)}</span>`).join(' ')}</small>` : ''}</li>`).join('')}</ul>` : '<p class="quiet-copy">Nessun ingresso o uscita finora.</p>';
  return `<div class="presence-grid">
      ${group('consolidato', 'Consolidati', overview.consolidated, `Almeno ${decimal(rules.consolidate.share)}% da ${rules.consolidate.weeks} settimane`)}
      ${group('rilevato', 'Rilevati', overview.surveyed, 'Con una propria voce nei sondaggi')}
      ${group('emergente', 'Emergenti', overview.emerging, 'Osservati, ancora dentro “Altri”', emerging)}
      <div class="presence-group presence-non-rilevato"><div><strong>Non rilevati · ${overview.outside}</strong><small>Forze del database fuori dai sondaggi: nessuna stima pubblicata</small></div>${exited || merged ? `<div class="presence-chips">${exited}${merged}</div>` : ''}</div>
    </div>
    <h3 class="presence-subtitle">Ultimi ingressi e uscite</h3>${moves}
    <details class="presence-rules"><summary>Come si entra e si esce dai sondaggi</summary><ul>
      <li><strong>Emergente</strong>: almeno ${decimal(rules.emerge.share)}% per ${rules.emerge.weeks} settimane, se in crescita, molto visibile o già oltre ${decimal(rules.emerge.size)}%.</li>
      <li><strong>Rilevato</strong>: da emergente, almeno ${decimal(rules.enter.share)}% per ${rules.enter.weeks} settimane, dopo almeno ${rules.enter.minWeeks} settimane di osservazione e con abbastanza visibilità.</li>
      <li><strong>Consolidato</strong>: almeno ${decimal(rules.consolidate.share)}% per ${rules.consolidate.weeks} settimane; torna rilevato sotto ${decimal(rules.weaken.share)}% per ${rules.weaken.weeks} settimane.</li>
      <li><strong>Uscita</strong>: sotto ${decimal(rules.exit.share)}% per ${rules.exit.weeks} settimane, dopo almeno ${rules.exit.minWeeks} settimane nei sondaggi; poi ${rules.exit.cooldown} settimane prima di poter riemergere. Un’emergente che non sfonda in ${rules.fade.maxWeeks} settimane torna fuori per ${rules.fade.cooldown} settimane.</li>
      <li>Una forza fuori dai sondaggi cresce solo se c’è una ragione: un partito vicino in crisi o in calo, la sfiducia nelle istituzioni, la campagna per le europee, l’attenzione dei media, le elezioni. Nessun ingresso casuale.</li>
    </ul></details>`;
}

export function chronicle(world, limit = 10) {
  return `<div class="chronicle">${world.events.slice(0, limit).map(event => `<article class="chronicle-item tone-${esc(event.tone)}">${artTile(event.icon ?? 'globe', TONE_COLORS[event.tone] ?? TONE_COLORS.neutral, 'sm')}<div><span class="chronicle-meta">${esc(SCOPE_LABELS[event.scope] ?? 'Scenario')} · S${event.week} · ${esc(shortDate(event.date))}</span><strong>${esc(event.title)}</strong><small>${esc(event.body)}</small>${event.lines?.length ? `<em>${esc(event.lines.join(' · '))}</em>` : ''}</div></article>`).join('') || '<p class="quiet-copy">La cronaca si riempirà settimana dopo settimana.</p>'}</div>`;
}

export function dataTable(world, index) {
  const polls = world.polls.slice(-12);
  const ids = [...new Set(polls.flatMap(poll => poll.results.map(row => row.partyId)))];
  return `<details class="poll-table"><summary>Tabella dei dati (ultimi ${polls.length} sondaggi)</summary><div class="poll-table-scroll"><table><thead><tr><th>Forza</th>${polls.map(poll => `<th>S${poll.week}</th>`).join('')}</tr></thead><tbody>${ids.map(id => `<tr><th>${esc(index[id]?.label ?? id)}</th>${polls.map(poll => `<td>${pct(poll.results.find(row => row.partyId === id)?.share ?? null)}</td>`).join('')}</tr>`).join('')}<tr><th>Gradimento personale</th>${polls.map(poll => `<td>${pct(poll.personal?.approval, 0)}</td>`).join('')}</tr><tr><th>Indecisi</th>${polls.map(poll => `<td>${pct(poll.undecided, 0)}</td>`).join('')}</tr></tbody></table></div></details>`;
}

// Coalitions of several forces show what was conceded to get in (collegi, programme, leadership, vetoes); each says what kind of agreement it is.
export function alliancesList(world, index) {
  return world.alliances.filter(item => item.status === 'active' && item.partyIds.length >= 2).map(item => {
    const kind = allianceKind(world, item);
    return `<div class="alliance-row">${glyph('link', 18)}<div><strong>${esc(item.label)}</strong> <span class="badge badge-kind">${esc(kind.label)}</span><small>${item.partyIds.map(id => esc(index[id]?.label ?? id)).join(' + ')} · dal ${esc(shortDate(item.since))}</small>${kind.government ? `<small>${esc(kind.governmentLabel)}</small>` : ''}${(item.terms ?? []).length ? `<small class="alliance-terms">Impegni elettorali: ${item.terms.slice(-3).map(term => `${esc(term.text)}${term.status ? ` — ${esc({ aperto: term.due ? `da verificare al voto del ${shortDate(term.due)}` : 'da verificare al voto', mantenuto: 'mantenuto', tradito: 'non rispettato', decaduto: 'decaduto' }[term.status] ?? term.status)}` : ''}`).join(' · ')}</small>` : ''}</div><b class="hq-bar ${item.cohesion < 30 ? 'danger' : 'good'}"><i style="width:${item.cohesion}%"></i></b></div>`;
  }).join('') || '<p class="quiet-copy">Nessuna alleanza attiva.</p>';
}
// Which strategy each force follows, and the simulated figures that came out of the world (never real people).
export function strategyList(world) {
  const rows = Object.entries(STRATEGIES).map(([id, item]) => { const members = world.parties.filter(party => party.active && (party.isPlayer || isSurveyed(party)) && party.strategy === id); return `<div class="figure-row">${glyph(id === 'governista' ? 'dome' : id === 'opposizione' ? 'megaphone' : id === 'coalizione' ? 'link' : 'route', 18)}<div><strong>${esc(item.label)} · ${members.length}</strong><small>${members.map(party => esc(party.abbreviation || party.label)).join(', ') || 'nessuna forza'}</small></div></div>`; }).join('');
  const figures = world.figures.filter(item => item.simulated).slice(-4).reverse().map(figure => `<div class="figure-row">${glyph('user', 18)}<div><strong>${esc(figure.name)}</strong><small>${esc(figure.role)} · figura simulata, non una persona reale</small></div></div>`).join('');
  return rows + figures;
}

export function renderPollsPage(state, options = {}) {
  const world = state.world;
  const poll = latestPoll(world);
  if (!poll) return '<p class="quiet-copy">Il primo sondaggio arriverà a fine settimana.</p>';
  const index = partyIndex(world);
  const logo = options.logoFor;
  const panel = pollPanel;
  const alliances = alliancesList(world, index);
  const strategyRows = strategyList(world);
  // With a campaign under way this page is the general picture of the country: the race has a poll of its own, on its own question (the lists of the vote, or one territory), and says so.
  const scope = state.campaign?.status === 'active' ? campaignScope(state.campaign) : null;
  const scopeNote = scope ? `<p class="poll-footnote poll-scope" data-poll-scope="${scope.kind}"><strong>${scope.kind === 'liste' ? 'Questa pagina è il sondaggio generale del Paese.' : 'Questa pagina è il sondaggio nazionale dei partiti, non quello della tua corsa.'}</strong> <span>${esc(scope.poll)}</span></p>` : '';
  return `<div class="polls-page">
    ${barometer(state, world, poll, { logo })}
    ${scopeNote}
    <div class="poll-grid">
      ${panel('SONDAGGIO DELLA SETTIMANA', 'Intenzioni di voto', nationalBars(world, poll, index, logo), `<span class="hq-count">${marginText(poll)}</span>`)}
      ${panel('TREND', 'Come cambiano i consensi', trendChart(world, index))}
    </div>
    <div class="poll-grid">
      ${panel('TERRITORIO', 'Il tuo partito regione per regione', regionalMap(world, poll))}
      ${panel('CRONACA POLITICA', 'Cosa muove i sondaggi', chronicle(world, 6))}
    </div>
    ${panel('PARTITI REALI · COMPORTAMENTI SIMULATI', 'Le forze in campo', forcesGrid(state, world, poll, index, logo, options.realLeader, options.secretary, { allianceOdds: options.allianceOdds, inviteOdds: options.inviteOdds, programAnalysis: options.programAnalysis, allianceTalkOptions: options.allianceTalkOptions, allianceRequests: options.allianceRequests, coalitionElections: options.coalitionElections, coalitionCandidates: options.coalitionCandidates, refusedUntil: options.refusedUntil, inviteBlock: options.inviteBlock, inviteImpact: options.inviteImpact, allianceBlock: options.allianceBlock, allyKinds: options.allyKinds, allyActivities: options.allyActivities, allyOdds: options.allyOdds, funds: options.funds, capital: options.capital }))}
    ${panel('PRESENZA NEI SONDAGGI · SIMULAZIONE', 'Chi entra e chi esce', presencePanel(world))}
    <div class="poll-grid">
      ${panel('ALLEANZE · SIMULATE', 'Intese e rotture', alliances)}
      ${panel('STRATEGIE · SIMULATE', 'Chi sta dove', strategyRows)}
    </div>
    ${dataTable(world, index)}
    <p class="poll-footnote">I partiti sono reali. Il primo sondaggio della carriera è la fotografia della fonte reale indicata: solo le forze che misura, con “Altri” come nella fonte. Da lì istituti, percentuali settimanali, ingressi e uscite dai sondaggi, strategie, alleanze, rapporti ed eventi sono simulati e non attribuiscono a partiti o persone reali decisioni mai prese. Le forze del database fuori dai sondaggi non hanno stime pubblicate finché non emergono.</p>
  </div>`;
}

// Compact barometer for the Home side column.
export function renderBarometerPanel(state) {
  const world = state.world;
  const poll = latestPoll(world);
  if (!poll) return '';
  const player = world.parties.find(item => item.isPlayer);
  const row = player ? poll.results.find(item => item.partyId === player.id) : null;
  const series = world.polls.slice(-12).map(item => player ? item.results.find(entry => entry.partyId === player.id)?.share : item.personal?.approval);
  return `<div class="barometer"><div class="barometer-main"><div><small>${player ? esc(player.label) : 'Gradimento personale'}</small><strong>${player ? pct(row?.share) : pct(poll.personal.approval, 0)}</strong>${player ? deltaChip(row?.delta ?? 0, true) : ''}</div>${sparkline(series, player?.color ?? 'var(--party-accent)')}</div><dl class="hq-facts"><div><dt>Gradimento personale</dt><dd>${pct(poll.personal.approval, 0)}</dd></div>${player ? `<div><dt>${esc(world.place.municipality || 'Territorio')}</dt><dd>${pct(poll.local)}</dd></div>` : ''}${poll.government ?? poll.executive ? `<div><dt>Governo</dt><dd>${pct((poll.government ?? poll.executive).approval, 0)}</dd></div>` : ''}<div><dt>${isReal(poll) ? 'Fonte' : 'Istituto'}</dt><dd>${esc(poll.institute)} · ${marginText(poll)}</dd></div></dl></div>${chronicle(world, 3)}`;
}

// the tooltips of the charts live in chart-tips.js (loaded with the first screen); re-exported here for the pages and tests that import them from this module
export { attachChartInteractions, hideChartTip, isChartTipVisible } from './chart-tips.js?v=20261217-10';
