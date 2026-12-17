// Sondaggi → «Per tipo di voto»: one reading for each kind of vote (politiche, europee, regionali, provinciali, comunali), each with its own numbers (src/core/vote-types.js) and
// never the national reading dressed as a local one. Every block says what it is: REALE (a published poll or a real result), SIMULATO (the institutes of the game), STIMA (the model
// reads a vote the institutes do not measure) or PROIEZIONE (what a count would give), and a block with no data says so instead of a zero.
import { localShares } from '../core/world-engine.js?v=20261217-10';
import { allocateSeats, VOTE_TYPE_ORDER, VOTE_TYPES, voteTypeModel } from '../core/vote-types.js?v=20261217-10';
import { formatDate } from '../core/time.js?v=20261217-10';
import { lineChart } from './charts.js?v=20261217-10';
import { donut, rangeChart, stackedBar } from './chart-kit.js?v=20261217-10';
import { bar, esc, kpi, num, signed } from './sections-kit.js?v=20261217-10';
import { heatmap, regionAbbreviation } from './territory-charts.js?v=20261217-10';
import { pollPanel } from './polls-mode.js?v=20261217-10';

const TAG = Object.freeze({ reale: 'REALE', simulato: 'SIMULATO', stima: 'STIMA', proiezione: 'PROIEZIONE', utente: 'TUO' });
const tag = kind => `<span class="obs-tag is-${esc(kind)}">${TAG[kind] ?? esc(kind)}</span>`;
const PERIODS = Object.freeze([['8', '8 settimane'], ['26', '26 settimane'], ['all', 'Tutto']]);
const bracket = (value, digits = 1) => Number.isFinite(value) ? `${num(value, digits)}%` : '—';
const toneOf = value => value > 0 ? 'good' : value < 0 ? 'bad' : 'neutral';

function selector(active, filters) {
  return `<div class="vt-tabs" role="tablist" aria-label="Tipo di voto">${VOTE_TYPE_ORDER.map(id => `<button type="button" role="tab" class="vt-tab ${id === active ? 'active' : ''}" data-view-filter="obsType" data-view-filter-value="${id}" aria-selected="${id === active}"><b>${esc(VOTE_TYPES[id].label)}</b><small>${esc(VOTE_TYPES[id].scope)}</small></button>`).join('')}</div>`;
}
function legend() {
  return `<ul class="vt-legend" aria-label="Come leggere le etichette">${[['reale', 'un sondaggio pubblicato o un risultato reale'], ['simulato', 'gli istituti del gioco'], ['stima', 'il modello legge un voto che gli istituti non misurano'], ['proiezione', 'che cosa darebbe un conteggio, non un risultato']].map(([kind, text]) => `<li>${tag(kind)}<span>${esc(text)}</span></li>`).join('')}</ul>`;
}

function readingBlock(model) {
  const rows = model.rows.slice(0, 10), max = Math.max(...rows.map(row => row.share), 1);
  const list = rows.map(row => `<li class="vt-row ${row.isPlayer ? 'is-player' : ''}"><span class="vt-name"><i style="background:${esc(row.color ?? '#999')}"></i><b>${esc(row.short)}</b><small>${esc(row.label)}</small></span><span class="vt-bar">${bar(row.share, row.isPlayer ? 'good' : '', Math.max(max * 1.1, 10))}</span><b class="vt-value">${bracket(row.share)}</b><span class="vt-delta tone-${toneOf(row.delta ?? 0)}">${Number.isFinite(row.delta) ? signed(row.delta, 2) : '—'}</span></li>`).join('');
  const margin = model.margin ? `margine ±${num(model.margin, 1)} punti su ${num(model.sample, 0)} interviste` : 'nessun campione: stima del modello';
  return `<ol class="vt-list">${list}</ol><p class="poll-footnote"><span>${esc(model.spec.rule)}.</span> <span>${esc(margin)}.</span> <span>Base:</span> <span>${esc(model.provenance.basis)}</span>.</p>`;
}

function trendBlock(model, filters) {
  const period = PERIODS.some(([id]) => id === filters.obsPeriod) ? filters.obsPeriod : '26';
  const points = period === 'all' ? model.series : model.series.slice(-Number(period));
  const lead = model.rows.slice(0, 4).map(row => row.id);
  const ids = [...new Set([...lead, ...(model.player ? [model.player.id] : [])])];
  const series = ids.map(id => { const row = model.rows.find(item => item.id === id); return { label: row.label, short: row.short, color: row.color, emphasis: row.isPlayer, values: points.map(point => point.rows[id] ?? null) }; });
  const chips = `<div class="obs-chips" role="group" aria-label="Periodo del grafico">${PERIODS.map(([id, label]) => `<button type="button" class="obs-chip-btn ${id === period ? 'active' : ''}" data-view-filter="obsPeriod" data-view-filter-value="${id}" aria-pressed="${id === period}">${esc(label)}</button>`).join('')}</div>`;
  return `${chips}${lineChart({ series, labels: points.map(point => `S${point.week}`), tips: points.map(point => `${model.spec.label} · settimana ${point.week}`), unit: '%', min: 0, height: 230, right: 190, ariaLabel: 'Andamento delle forze principali' })}<p class="poll-footnote"><span>La serie segue il Paese settimana dopo settimana e mantiene il livello proprio di questo voto:</span> <span>${model.spec.id === 'politiche' ? 'è la media nazionale degli istituti' : 'non è il sondaggio nazionale'}</span>.</p>`;
}

function institutesBlock(model) {
  if (!model.institutes.length) return '<p class="quiet-copy">Nessun istituto ha ancora letto questo voto.</p>';
  const rows = model.rows.slice(0, 7).map(row => { const s = model.spread[row.id]; return s ? { label: row.short, low: s.low, high: s.high, mid: s.mid, color: row.color } : null; }).filter(Boolean);
  const cols = model.institutes.map(item => `<th scope="col">${esc(item.name.replace('Rilevazione simulata ', ''))}</th>`).join('');
  const body = model.rows.slice(0, 5).map(row => `<tr><th scope="row">${esc(row.short)}</th>${model.institutes.map(item => `<td class="num">${bracket(item.rows[row.id])}</td>`).join('')}</tr>`).join('');
  return `${rangeChart(rows, { label: 'Forbice tra gli istituti', unit: '%', min: 0 })}<div class="vt-table-wrap"><table class="vt-table"><thead><tr><th scope="col">Forza</th>${cols}</tr></thead><tbody>${body}</tbody></table></div><p class="poll-footnote">${model.margin ? `Ogni istituto interroga un campione ridotto per questo voto (circa ${num(model.sample, 0)} interviste): il margine è ±${num(model.margin, 1)} punti.` : 'Questo voto non ha un campione proprio.'}</p>`;
}

function turnoutBlock(model) {
  const voters = model.turnout.value, undecided = Math.min(model.undecided, voters), decided = Math.max(0, voters - undecided);
  const compare = Number.isFinite(model.turnout.previous) ? `<li><span>Affluenza di riferimento</span><b>${num(model.turnout.previous, 1)}%</b>${tag('reale')}</li>` : '';
  return `<div class="vt-two">${donut([{ label: 'Voterebbe e sa chi', value: decided, color: '#6FAE8A' }, { label: 'Voterebbe ma indeciso', value: undecided, color: '#C4A66A' }, { label: 'Non voterebbe', value: model.turnout.abstention, color: '#5C584E' }], { size: 176, label: 'Partecipazione, indecisi e astensione', center: { value: `${num(voters, 0)}%`, label: 'affluenza' } })}<ul class="vt-facts"><li><span>Affluenza stimata</span><b>${num(voters, 1)}%</b>${tag(model.spec.kind === 'stima' ? 'stima' : 'simulato')}</li><li><span>Indecisi</span><b>${num(model.undecided, 0)}%</b>${tag('simulato')}</li><li><span>Astensione</span><b>${num(model.turnout.abstention, 1)}%</b></li>${compare}</ul></div><p class="poll-footnote">${esc(model.turnout.note)}</p>`;
}

function territoryBlock(model, state) {
  const homeRegion = state.game?.place?.region;
  if (model.spec.id === 'comunali' || model.spec.id === 'provinciali') {
    const where = model.spec.id === 'comunali' ? state.game?.place?.municipality ?? 'il tuo comune' : state.game?.place?.province ?? 'la tua provincia';
    const rows = model.territoryColumns.slice(0, 5).map(col => { const home = model.territories.find(item => item.region === homeRegion)?.cells[col.id]; return `<tr><th scope="row">${esc(col.short)}</th><td class="num">${bracket(col.share)}</td><td class="num">${bracket(home)}</td></tr>`; }).join('');
    return `<div class="vt-table-wrap"><table class="vt-table"><thead><tr><th scope="col">Forza</th><th scope="col">${esc(where)}</th><th scope="col">${esc(homeRegion ?? 'Regione')}</th></tr></thead><tbody>${rows}</tbody></table></div><p class="poll-footnote">Il modello non ha letture per gli altri ${model.spec.id === 'comunali' ? 'comuni' : 'territori provinciali'}: confronta solo il tuo territorio con la regione. ${tag('stima')}</p>`;
  }
  const columns = model.territories.map(item => ({ label: item.region, short: regionAbbreviation(item.region), home: item.region === homeRegion }));
  const rows = model.territoryColumns.map(col => ({ label: col.label, mark: col.short, color: col.color, isPlayer: col.isPlayer, national: col.share, cells: model.territories.map(item => { const share = item.cells[col.id]; return { region: item.region, share: Number.isFinite(share) ? share : null, gap: Number.isFinite(share) ? share - col.share : null }; }) }));
  return heatmap({ columns, rows });
}

function previousBlock(model) {
  const prev = model.previousVote;
  if (!prev) return `<p class="quiet-copy">Nessun dato reale di un voto precedente è caricato per le ${esc(model.spec.label.toLowerCase())}, e il tuo partito non ha ancora un risultato di questo tipo: nessuna cifra è stata inventata.</p>`;
  const rows = model.rows.slice(0, 8).map(row => { const old = prev.rows.find(item => item.id === row.id)?.share; return { row, old }; }).filter(item => Number.isFinite(item.old));
  if (!rows.length) return `<p class="quiet-copy">${esc(prev.label)}: le forze di oggi non hanno un risultato confrontabile (per esempio partiti nati dopo).</p>`;
  return `<div class="vt-table-wrap"><table class="vt-table"><thead><tr><th scope="col">Forza</th><th scope="col">Oggi</th><th scope="col">${esc(prev.label)}</th><th scope="col">Differenza</th></tr></thead><tbody>${rows.map(({ row, old }) => `<tr class="${row.isPlayer ? 'is-player' : ''}"><th scope="row">${esc(row.short)}</th><td class="num">${bracket(row.share)}</td><td class="num">${bracket(old)}</td><td class="num tone-${toneOf(row.share - old)}">${signed(row.share - old, 1)}</td></tr>`).join('')}</tbody></table></div><p class="poll-footnote">${tag(prev.kind)} <span>${esc(prev.source)}.</span></p>`;
}

function projectionBlock(model) {
  const p = model.projection;
  if (p.seats) {
    const parts = p.rows.filter(row => row.seats > 0).map(row => ({ label: row.short, value: row.seats, color: row.color }));
    const premium = p.premium ? `<p class="vt-note">Il premio di maggioranza porterebbe lo schieramento in testa (${esc(p.premium.label)}) ad almeno ${p.premium.floor} seggi su ${p.seats}.</p>` : '';
    const below = p.belowThreshold?.length ? `<p class="vt-note">Sotto la soglia del ${p.threshold}%: ${p.belowThreshold.map(row => `${esc(row.short)} (${bracket(row.share)})`).join(', ')}.</p>` : '';
    return `${tag('proiezione')}${stackedBar(parts, { label: 'Seggi per forza', unit: ' seggi', height: 20 })}${premium}${below}<p class="poll-footnote"><span>${esc(p.label)}:</span> <b>${p.seats}</b> <span>${esc(model.spec.seatsLabel)}</span>. <span>È una proiezione delle intenzioni di voto con ripartizione dei resti più alti: non è un risultato e non tiene conto dei collegi uninominali.</span></p>`;
  }
  const blocs = p.blocs.map(item => ({ label: item.label, value: item.share, color: item.bloc === 'sinistra' ? '#B86F52' : item.bloc === 'destra' ? '#8EC3D6' : item.bloc === 'player' ? '#C4A66A' : '#B5BDA9' }));
  return `${tag('proiezione')}${stackedBar(blocs, { label: p.label, unit: '%', height: 20 })}<p class="vt-note">${esc(p.note)}</p>`;
}

function trustBlock(model, ctx) {
  const approval = ctx.report.approval?.at(-1) ?? null, themes = ctx.report.themes?.national ?? [], society = ctx.state.society;
  const loyalty = model.player ? ctx.report.loyalty?.[model.player.id] : null;
  const meters = [['Fiducia nelle istituzioni', society?.trust], ['Soddisfazione per il Governo', approval?.government], ['Fiducia nel tuo leader', approval?.leader], ['Fedeltà del tuo elettorato', Number.isFinite(loyalty) ? loyalty : null]].filter(([, value]) => Number.isFinite(value));
  const m = meters.length ? `<ul class="vt-meters">${meters.map(([label, value]) => `<li><span>${esc(label)}</span>${bar(value, value >= 55 ? 'good' : value < 40 ? 'bad' : '', 100)}<b>${num(value, 0)}</b></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessuna lettura di fiducia disponibile.</p>';
  const t = themes.length ? `<div class="vt-themes"><h4>Le priorità dei cittadini</h4><ol>${themes.slice(0, 5).map(theme => `<li><span>${esc(theme.label ?? theme.id)}</span>${bar(theme.weight ?? 0, '', Math.max(...themes.map(item => item.weight ?? 1), 1))}</li>`).join('')}</ol></div>` : '';
  const note = model.spec.id === 'comunali' || model.spec.id === 'provinciali' ? '<p class="poll-footnote">Fiducia e priorità sono nazionali: gli istituti non le misurano per il singolo comune o la singola provincia.</p>' : '';
  return `<div class="vt-two">${m}${t}</div>${note}`;
}

function flowsBlock(model, ctx) {
  if (model.spec.id !== 'politiche' && model.spec.id !== 'europee') return '<p class="quiet-copy">I travasi tra le forze sono misurati sul voto nazionale: per un voto locale o di secondo livello il modello non ha dati e non li inventa.</p>';
  const flows = (ctx.report.flows ?? []).slice(0, 6);
  if (!flows.length) return '<p class="quiet-copy">I travasi compaiono quando gli istituti hanno letto almeno due settimane.</p>';
  const name = id => ctx.byId[id]?.abbreviation ?? ctx.byId[id]?.label ?? id;
  return `<ul class="vt-flows">${flows.map(flow => `<li><b>${esc(name(flow.from))}</b><span class="vt-arrow" aria-hidden="true">→</span><b>${esc(name(flow.to))}</b>${bar(flow.points ?? 0, '', Math.max(...flows.map(item => item.points ?? 0.1), 0.1))}<small>${num(flow.points, 2)} punti</small></li>`).join('')}</ul><p class="poll-footnote">${tag('simulato')} Chi cambierebbe voto e verso chi, dalle seconde scelte del modello.</p>`;
}

function coalitionBlock(model) {
  const blocs = {};
  for (const row of model.rows) { const bloc = row.isPlayer ? 'player' : (row.axis ?? 0) <= -1 ? 'sinistra' : (row.axis ?? 0) >= 1 ? 'destra' : 'centro'; (blocs[bloc] ??= []).push(row); }
  const names = { sinistra: 'Centrosinistra e sinistra', centro: 'Centro e civici', destra: 'Centrodestra e destra', player: 'Il tuo partito' };
  const cards = Object.entries(blocs).map(([bloc, list]) => ({ bloc, total: list.reduce((sum, row) => sum + row.share, 0), list })).sort((a, b) => b.total - a.total).map(item => `<article class="vt-bloc"><header><b>${esc(names[item.bloc])}</b><strong>${bracket(item.total)}</strong></header><p>${item.list.slice(0, 4).map(row => `${esc(row.short)} ${bracket(row.share)}`).join(' · ')}</p></article>`).join('');
  return `<div class="vt-blocs">${cards}</div><p class="poll-footnote">${tag('stima')} Gli schieramenti sono raggruppati dall’asse politico delle forze, non da accordi dichiarati: le coalizioni vere si guardano in Alleanze.</p>`;
}

export function renderVoteTypes(ctx) {
  const { state, world, report, options } = ctx;
  const filters = options.filters ?? {};
  const type = VOTE_TYPE_ORDER.includes(filters.obsType) ? filters.obsType : 'politiche';
  const geography = typeof options.geography === 'function' ? options.geography() : options.geography ?? null;
  const place = state.game?.place ?? {};
  const model = voteTypeModel(type, { report, world, society: state.society, geography, home: { region: place.region, municipality: place.municipality }, history: (state.career?.electionHistory ?? []).filter(item => !item.excluded), elections: state.game?.elections ?? [], real: Boolean(ctx.poll?.real) || ctx.poll?.source === 'real', undecided: world?.undecided, localRows: world ? localShares(world) : null });
  if (!model) return '<p class="quiet-copy">La lettura per tipo di voto si apre con il primo sondaggio.</p>';
  const lead = model.rows[0], player = model.player;
  const kpis = `<div class="sx-kpis vt-kpis">${kpi({ label: model.spec.full, value: model.election ? formatDate(model.election.electionDate) : 'non in calendario', note: model.election?.label ?? model.spec.rule })}${kpi({ label: 'In testa', value: lead ? `${lead.short} ${bracket(lead.share)}` : '—', note: lead?.label ?? '' })}${kpi({ label: 'Il tuo partito', value: player ? bracket(player.share, 2) : 'non in lista', note: player && Number.isFinite(player.delta) ? `${signed(player.delta, 2)} nell’ultima settimana` : '' })}${kpi({ label: 'Affluenza stimata', value: `${num(model.turnout.value, 0)}%`, note: `indecisi ${num(model.undecided, 0)}%` })}</div>`;
  const head = `<section class="hq-panel poll-panel vt-head"><div class="home-section-heading"><div><span class="section-kicker">PER TIPO DI VOTO</span><h2>${esc(model.spec.full)}</h2></div><span class="vt-prov">${tag(model.provenance.kind)}<small>${esc(model.provenance.basis)}</small></span></div>${selector(type, filters)}${kpis}${legend()}</section>`;
  return `${head}
    <div class="vt-grid">
      ${pollPanel('INTENZIONI DI VOTO', 'Chi si vota in questo voto', readingBlock(model), tag(model.provenance.kind))}
      ${pollPanel('PROIEZIONE', model.spec.seats ? 'Seggi, se si votasse oggi' : 'Come finirebbe, se si votasse oggi', projectionBlock(model))}
    </div>
    ${pollPanel('EVOLUZIONE NEL TEMPO', 'Come cambia, settimana dopo settimana', trendBlock(model, filters), tag(model.provenance.kind))}
    <div class="vt-grid">
      ${pollPanel('CONFRONTO TRA ISTITUTI', 'Quanto sono d’accordo', institutesBlock(model))}
      ${pollPanel('AFFLUENZA E INDECISI', 'Chi vota e chi no', turnoutBlock(model))}
    </div>
    ${pollPanel('DISTRIBUZIONE TERRITORIALE', model.spec.scope === 'Paese' ? 'Dove vanno le forze, regione per regione' : 'Il tuo territorio e il resto del Paese', territoryBlock(model, state), tag('stima'))}
    <div class="vt-grid">
      ${pollPanel('SCHIERAMENTI', 'Candidati e coalizioni', coalitionBlock(model))}
      ${pollPanel('CONFRONTO CON IL VOTO PRECEDENTE', 'Rispetto all’ultima volta', previousBlock(model))}
    </div>
    <div class="vt-grid">
      ${pollPanel('FIDUCIA, PRIORITÀ, FEDELTÀ', 'Che aria tira', trustBlock(model, ctx))}
      ${pollPanel('FLUSSI E SECONDE SCELTE', 'Chi cambierebbe voto', flowsBlock(model, ctx))}
    </div>`;
}
export { allocateSeats };
