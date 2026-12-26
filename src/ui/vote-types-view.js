// Sondaggi → «Per tipo di voto»: one reading for each kind of vote (politiche, europee, regionali, provinciali, comunali), each with its own numbers (src/core/vote-types.js) and
// never the national reading dressed as a local one. Every block says what it is: REALE (a published poll or a real result), SIMULATO (the institutes of the game), STIMA (the model
// reads a vote the institutes do not measure) or PROIEZIONE (what a count would give), and a block with no data says so instead of a zero.
// A local vote (region, province, comune) shows its RACE: the candidates who stand there, the lists behind each of them, the coalitions registered for that vote, the runoff and the council. The parties
// that do not stand are named as such and have no percentage; nobody is put together because of where he stands on the axis.
import { coalitionMembersFor, isElectoralFor } from '../core/alliance-rules.js?v=20261226-2';
import { allocateSeats, VOTE_TYPE_ORDER, VOTE_TYPES, voteTypeModel } from '../core/vote-types.js?v=20261226-2';
import { formatDate } from '../core/time.js?v=20261226-2';
import { lineChart } from './charts.js?v=20261226-2';
import { donut, rangeChart, stackedBar } from './chart-kit.js?v=20261226-2';
import { bar, esc, kpi, num, signed } from './sections-kit.js?v=20261226-2';
import { heatmap, regionAbbreviation } from './territory-charts.js?v=20261226-2';
import { pollPanel } from './polls-mode.js?v=20261226-2';

const TAG = Object.freeze({ reale: 'REALE', simulato: 'SIMULATO', stima: 'STIMA', proiezione: 'PROIEZIONE', utente: 'TUO' });
const tag = kind => `<span class="obs-tag is-${esc(kind)}">${TAG[kind] ?? esc(kind)}</span>`;
const PERIODS = Object.freeze([['8', '8 settimane'], ['26', '26 settimane'], ['all', 'Tutto']]);
const bracket = (value, digits = 1) => Number.isFinite(value) ? `${num(value, digits)}%` : '—';
const BAR_COLORS = Object.freeze(['#8EC3D6', '#B86F52', '#6FAE8A', '#B5BDA9', '#A98BB8', '#8C8674', '#D08F5A']);
const toneOf = value => value > 0 ? 'good' : value < 0 ? 'bad' : 'neutral';

function selector(active, filters) {
  return `<div class="vt-tabs" role="tablist" aria-label="Tipo di voto">${VOTE_TYPE_ORDER.map(id => `<button type="button" role="tab" class="vt-tab ${id === active ? 'active' : ''}" data-view-filter="obsType" data-view-filter-value="${id}" aria-selected="${id === active}"><b>${esc(VOTE_TYPES[id].label)}</b><small>${esc(VOTE_TYPES[id].scope)}</small></button>`).join('')}</div>`;
}
function legend() {
  return `<ul class="vt-legend" aria-label="Come leggere le etichette">${[['reale', 'un sondaggio pubblicato o un risultato reale'], ['simulato', 'gli istituti del gioco'], ['stima', 'un calcolo del modello, non misurato dagli istituti'], ['proiezione', 'che cosa darebbe un conteggio, non un risultato']].map(([kind, text]) => `<li>${tag(kind)}<span>${esc(text)}</span></li>`).join('')}</ul>`;
}

const partyLine = row => row.lists.length > 1 ? `${row.party} + ${row.lists.length - 1} ${row.lists.length === 2 ? 'lista' : 'liste'}` : row.party;
const subtitle = (model, row) => model.local ? partyLine(row) : row.label !== row.short ? row.label : '';
function readingBlock(model) {
  const rows = model.rows.slice(0, 10), max = Math.max(...rows.map(row => row.share), 1);
  const list = rows.map(row => { const under = subtitle(model, row); return `<li class="vt-row ${row.isPlayer ? 'is-player' : ''}"><span class="vt-name"><i style="background:${esc(row.color ?? '#999')}"></i><b data-no-translate>${esc(row.short)}</b>${under ? `<small>${esc(under)}</small>` : ''}</span><span class="vt-bar">${bar(row.share, row.isPlayer ? 'good' : '', Math.max(max * 1.1, 10))}</span><b class="vt-value">${bracket(row.share)}</b><span class="vt-delta tone-${toneOf(row.delta ?? 0)}">${Number.isFinite(row.delta) ? signed(row.delta, 2) : '—'}</span></li>`; }).join('');
  const margin = model.margin ? `Margine ±${num(model.margin, 1)} punti su ${num(model.sample, 0)} interviste` : 'Nessun campione: stima del modello';
  const guess = model.local && !model.live ? '<p class="vt-note">La tua candidatura è un’ipotesi: vale se ti presenti. I candidati sono personaggi simulati.</p>' : model.local ? '<p class="vt-note">Sono le candidature della campagna in corso. I candidati sono personaggi simulati.</p>' : '';
  return `<ol class="vt-list">${list}</ol>${guess}<p class="poll-footnote"><span>${esc(model.spec.rule)}${model.spec.id === 'comunali' ? `<span>${model.big ? ', con ballottaggio se nessuno supera il 50%' : ', in un turno solo: il Comune ha meno di 15.000 abitanti'}</span>` : ''}.</span> <span>${esc(margin)}.</span> <span>Base:</span> <span>${esc(model.provenance.basis)}</span>.</p>`;
}

function trendBlock(model, filters) {
  const period = PERIODS.some(([id]) => id === filters.obsPeriod) ? filters.obsPeriod : '26';
  const points = period === 'all' ? model.series : model.series.slice(-Number(period));
  const lead = model.rows.slice(0, 4).map(row => row.id);
  const ids = [...new Set([...lead, ...(model.player ? [model.player.id] : [])])];
  const series = ids.map(id => { const row = model.rows.find(item => item.id === id); return { label: row.label, short: row.short, color: model.local && row.isPlayer ? '#C4A66A' : row.color, emphasis: row.isPlayer, values: points.map(point => point.rows[id] ?? null) }; });
  if (model.live && points.length < 2) return '<p class="quiet-copy">Il grafico si apre con il secondo sondaggio della campagna.</p>';
  const chips = model.live ? '' : `<div class="obs-chips" role="group" aria-label="Periodo del grafico">${PERIODS.map(([id, label]) => `<button type="button" class="obs-chip-btn ${id === period ? 'active' : ''}" data-view-filter="obsPeriod" data-view-filter-value="${id}" aria-pressed="${id === period}">${esc(label)}</button>`).join('')}</div>`;
  return `${chips}${lineChart({ series, labels: points.map(point => point.tag ?? `S${point.week}`), tips: points.map(point => `${model.spec.label} · ${model.live ? 'giorno' : 'settimana'} ${point.week}`), unit: '%', min: 0, height: 230, right: 190, ariaLabel: model.local ? 'Andamento delle candidature' : 'Andamento delle forze principali' })}<p class="poll-footnote">${model.live ? 'I sondaggi della campagna, giorno dopo giorno.' : model.local ? 'Come sarebbe andata questa corsa nelle settimane passate, con il peso che le liste avevano allora.' : model.spec.id === 'politiche' ? 'È la media nazionale degli istituti, settimana dopo settimana.' : 'È la media degli istituti letta con le regole del voto europeo, settimana dopo settimana.'}</p>`;
}

function institutesBlock(model) {
  if (!model.institutes.length) return '<p class="quiet-copy">Nessun istituto ha ancora letto questo voto.</p>';
  const rows = model.rows.slice(0, 7).map(row => { const s = model.spread[row.id]; return s ? { label: row.short, low: s.low, high: s.high, mid: s.mid, color: row.color } : null; }).filter(Boolean);
  const cols = model.institutes.map(item => `<th scope="col" class="num">${esc(item.name.replace('Rilevazione simulata ', ''))}</th>`).join('');
  const body = model.rows.slice(0, 5).map(row => `<tr><th scope="row">${esc(row.short)}</th>${model.institutes.map(item => `<td class="num">${bracket(item.rows[row.id])}</td>`).join('')}</tr>`).join('');
  return `<div class="${model.local ? 'vt-pair' : ''}">${rangeChart(rows, { label: 'Forbice tra gli istituti', unit: '%', min: 0 })}<div class="vt-table-wrap"><table class="vt-table"><thead><tr><th scope="col">${model.local ? 'Candidato' : 'Forza'}</th>${cols}</tr></thead><tbody>${body}</tbody></table></div></div><p class="poll-footnote">${model.margin ? model.local ? `Quattro istituti simulati, ${num(model.sample, 0)} interviste in tutto: insieme il margine è ±${num(model.margin, 1)} punti, per il singolo istituto è più largo.` : `Ogni istituto interroga un campione ridotto per questo voto (circa ${num(model.sample, 0)} interviste): il margine è ±${num(model.margin, 1)} punti.` : 'Questo voto non ha un campione proprio.'}</p>`;
}

function turnoutBlock(model) {
  const voters = model.turnout.value, undecided = Math.min(model.undecided, voters), decided = Math.max(0, voters - undecided);
  const compare = Number.isFinite(model.turnout.previous) ? `<li><span>Affluenza di riferimento</span><b>${num(model.turnout.previous, 1)}%</b>${tag('reale')}</li>` : '';
  return `<div class="vt-two">${donut([{ label: 'Voterebbe e sa chi', value: decided, color: '#6FAE8A' }, { label: 'Voterebbe ma indeciso', value: undecided, color: '#C4A66A' }, { label: 'Non voterebbe', value: model.turnout.abstention, color: '#5C584E' }], { size: 176, label: 'Partecipazione, indecisi e astensione', center: { value: `${num(voters, 0)}%`, label: 'affluenza' } })}<ul class="vt-facts"><li><span>Affluenza stimata</span><b>${num(voters, 1)}%</b>${tag(model.local || model.spec.kind === 'stima' ? 'stima' : 'simulato')}</li><li><span>Indecisi</span><b>${num(model.undecided, 0)}%</b>${tag(model.local ? 'stima' : 'simulato')}</li><li><span>Astensione</span><b>${num(model.turnout.abstention, 1)}%</b></li>${compare}</ul></div><p class="poll-footnote">${esc(model.turnout.note)}</p>`;
}

function territoryBlock(model, state) {
  const homeRegion = state.game?.place?.region;
  if (model.local) {
    const where = model.spec.id === 'comunali' ? model.place.municipality ?? 'il tuo Comune' : null;
    const areas = model.areas.length ? `<div class="vt-table-wrap"><table class="vt-table"><thead><tr><th scope="col">Zona</th>${model.rows.slice(0, 5).map(row => `<th scope="col" class="num" data-no-translate>${esc(row.short)}</th>`).join('')}</tr></thead><tbody>${model.areas.map(area => `<tr><th scope="row">${esc(area.name)}</th>${model.rows.slice(0, 5).map(row => `<td class="num">${bracket(area.cells[row.id])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    const strength = `<div class="vt-table-wrap"><table class="vt-table"><thead><tr><th scope="col">Liste a sostegno</th>${where ? `<th scope="col" class="num" data-no-translate>${esc(where)}</th>` : ''}<th scope="col" class="num" data-no-translate>${esc(homeRegion ?? 'Regione')}</th><th scope="col" class="num">Paese</th></tr></thead><tbody>${model.strength.map(({ row, here, region, country }) => { const none = !row.lists.some(list => list.surveyed); return `<tr class="${row.isPlayer ? 'is-player' : ''}"><th scope="row"><span data-no-translate>${esc(row.short)}</span> <small>${esc(row.lists.map(list => list.short).join(', '))}</small></th>${(where ? [here, region, country] : [region, country]).map(value => `<td class="num">${none ? '—' : bracket(value)}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>`;
    return `${areas}${areas ? '<h3 class="vt-sub">Quanto pesano le liste nei sondaggi sui partiti</h3>' : ''}${strength}<p class="poll-footnote">Il peso dei partiti è solo il punto di partenza: contano anche il candidato, il radicamento e la campagna. «—» indica una lista che gli istituti non misurano.</p>`;
  }
  const columns = model.territories.map(item => ({ label: item.region, short: regionAbbreviation(item.region), home: item.region === homeRegion }));
  const rows = model.territoryColumns.map(col => ({ label: col.label, mark: col.short, color: col.color, isPlayer: col.isPlayer, national: col.share, cells: model.territories.map(item => { const share = item.cells[col.id]; return { region: item.region, share: Number.isFinite(share) ? share : null, gap: Number.isFinite(share) ? share - col.share : null }; }) }));
  return heatmap({ columns, rows });
}

function councilBlock(model) {
  const { council, previousVote: mine } = model;
  const result = mine ? `<p class="vt-note">${esc(mine.label)}: <b>${bracket(mine.percent)}</b>${Number.isFinite(mine.seats) ? `, <span>${mine.seats} ${mine.seats === 1 ? 'seggio' : 'seggi'}</span>` : ''}. ${model.player ? `<span>Oggi saresti al ${bracket(model.player.share)}.</span>` : ''}</p>` : '';
  const groups = council ? [...council.groups].filter(group => group.seats > 0).sort((a, b) => (a.side === b.side ? 0 : a.side === 'maggioranza' ? -1 : 1) || b.seats - a.seats) : [];
  const table = council ? `<div class="vt-table-wrap"><table class="vt-table"><thead><tr><th scope="col">Consiglio in carica</th><th scope="col" class="num">Seggi</th><th scope="col">Posizione</th></tr></thead><tbody>${groups.map(group => `<tr><th scope="row">${esc(group.label)}</th><td class="num">${group.seats}</td><td>${group.side === 'maggioranza' ? 'Maggioranza' : 'Opposizione'}</td></tr>`).join('')}</tbody></table></div><p class="poll-footnote">${tag('simulato')} <span data-no-translate>${esc(council.name)}</span></p>` : '';
  return result || table ? `${result}${table}` : '<p class="quiet-copy">Non c’è ancora un risultato precedente di questo voto nella tua carriera, e nessun dato reale è caricato: nessuna cifra è stata inventata.</p>';
}
function previousBlock(model) {
  if (model.local) return councilBlock(model);
  const prev = model.previousVote;
  if (!prev) return `<p class="quiet-copy">Nessun dato reale di un voto precedente è caricato per le ${esc(model.spec.label.toLowerCase())}, e il tuo partito non ha ancora un risultato di questo tipo: nessuna cifra è stata inventata.</p>`;
  const rows = model.rows.slice(0, 8).map(row => { const old = prev.rows.find(item => item.id === row.id)?.share; return { row, old }; }).filter(item => Number.isFinite(item.old));
  if (!rows.length) return `<p class="quiet-copy">${esc(prev.label)}: le forze di oggi non hanno un risultato confrontabile (per esempio partiti nati dopo).</p>`;
  return `<div class="vt-table-wrap"><table class="vt-table"><thead><tr><th scope="col">Forza</th><th scope="col" class="num">Oggi</th><th scope="col" class="num">Prima</th><th scope="col" class="num">Scarto</th></tr></thead><tbody>${rows.map(({ row, old }) => `<tr class="${row.isPlayer ? 'is-player' : ''}"><th scope="row">${esc(row.short)}</th><td class="num">${bracket(row.share)}</td><td class="num">${bracket(old)}</td><td class="num tone-${toneOf(row.share - old)}">${signed(row.share - old, 1)}</td></tr>`).join('')}</tbody></table></div><p class="poll-footnote">${tag(prev.kind)} <span>${esc(prev.label)}.</span> <span>${esc(prev.source)}.</span></p>`;
}

function projectionBlock(model) {
  const p = model.projection;
  if (p.local) {
    const bars = stackedBar(p.rows.map((row, index) => ({ label: row.short, value: p.seats ? row.seats : row.share, color: row.isPlayer ? '#C4A66A' : BAR_COLORS[index % BAR_COLORS.length] })).filter(item => item.value > 0), { label: p.seats ? 'Seggi per candidatura' : 'Voti per candidatura', unit: p.seats ? ' seggi' : '%', height: 20 });
    const chief = model.spec.id === 'comunali' ? 'Sindaco' : 'Presidente';
    const text = p.ballot ? `<p class="vt-note"><b>Ballottaggio</b> <span>tra</span> <span data-no-translate>${esc(p.first.short)}</span> <span>e</span> <span data-no-translate>${esc(p.second.short)}</span>: <span>nessuno supera il 50%.</span></p><p class="vt-note">I seggi del consiglio si assegnano solo dopo il secondo turno.</p>` : `<p class="vt-note"><b>${chief}</b>: <span data-no-translate>${esc(p.first.short)}</span> (<span>${esc(partyLine(p.first))}</span>), <span>${p.rows[0].seats ?? 0} seggi su ${p.seats}</span>.</p>`;
    return `${tag('proiezione')}${bars}${text}<p class="poll-footnote">Usa le stesse regole dello spoglio. È una fotografia dei sondaggi di oggi, non un risultato.</p>`;
  }
  if (p.seats) {
    const parts = p.rows.filter(row => row.seats > 0).map(row => ({ label: row.short, value: row.seats, color: row.color }));
    const below = p.belowThreshold?.length ? `<p class="vt-note">Sotto la soglia del ${p.threshold}%: ${p.belowThreshold.map(row => `${esc(row.short)} (${bracket(row.share)})`).join(', ')}.</p>` : '';
    return `${tag('proiezione')}${stackedBar(parts, { label: 'Seggi per forza', unit: ' seggi', height: 20 })}${below}<p class="poll-footnote"><span>${esc(p.label)}:</span> <b>${p.seats}</b> <span>${esc(model.spec.seatsLabel)}</span>. <span>È una proiezione delle intenzioni di voto con ripartizione dei resti più alti: non è un risultato e non tiene conto dei collegi uninominali.</span></p>`;
  }
  return '';
}

function trustBlock(model, ctx) {
  const approval = ctx.report.approval?.at(-1) ?? null, themes = ctx.report.themes?.national ?? [], society = ctx.state.society;
  const loyalty = model.player ? ctx.report.loyalty?.[model.player.id] : null;
  const meters = [['Fiducia nelle istituzioni', society?.trust], ['Soddisfazione per il Governo', approval?.government], ['Fiducia nel tuo leader', approval?.leader], ['Fedeltà del tuo elettorato', Number.isFinite(loyalty) ? loyalty : null]].filter(([, value]) => Number.isFinite(value));
  const m = meters.length ? `<ul class="vt-meters">${meters.map(([label, value]) => `<li><span>${esc(label)}</span>${bar(value, value >= 55 ? 'good' : value < 40 ? 'bad' : '', 100)}<b>${num(value, 0)}</b></li>`).join('')}</ul>` : '<p class="quiet-copy">Nessuna lettura di fiducia disponibile.</p>';
  const t = themes.length ? `<div class="vt-themes"><h4>Le priorità dei cittadini</h4><ol>${themes.slice(0, 5).map(theme => `<li><span>${esc(theme.label ?? theme.id)}</span>${bar(theme.weight ?? 0, '', Math.max(...themes.map(item => item.weight ?? 1), 1))}</li>`).join('')}</ol></div>` : '';
  const note = model.local ? '<p class="poll-footnote">Fiducia e priorità sono nazionali: gli istituti non le misurano per il singolo territorio.</p>' : '';
  return `<div class="vt-two">${m}${t}</div>${note}`;
}

function flowsBlock(model, ctx) {
  const flows = (ctx.report.flows ?? []).slice(0, 6);
  if (!flows.length) return '<p class="quiet-copy">I travasi compaiono quando gli istituti hanno letto almeno due settimane.</p>';
  const name = id => ctx.byId[id]?.abbreviation ?? ctx.byId[id]?.label ?? id;
  return `<ul class="vt-flows">${flows.map(flow => `<li><b>${esc(name(flow.from))}</b><span class="vt-arrow" aria-hidden="true">→</span><b>${esc(name(flow.to))}</b>${bar(flow.points ?? 0, '', Math.max(...flows.map(item => item.points ?? 0.1), 0.1))}<small>${num(flow.points, 2)} punti</small></li>`).join('')}</ul><p class="poll-footnote">${tag('simulato')} Chi cambierebbe voto e verso chi, dalle seconde scelte del modello.</p>`;
}

const card = ({ name, share, lists, player, note }) => `<article class="vt-bloc ${player ? 'is-player' : ''}"><header><b data-no-translate>${esc(name)}</b><strong>${bracket(share)}</strong></header>${note ? `<small>${esc(note)}</small>` : ''}<ul class="vt-lists">${lists.map(item => `<li><i style="background:${esc(item.color ?? '#B5BDA9')}"></i><span>${esc(item.label)}</span>${Number.isFinite(item.share) ? `<b>${bracket(item.share)}</b>` : ''}</li>`).join('')}</ul></article>`;
function coalitionBlock(model, world) {
  if (model.local) {
    const role = model.spec.id === 'comunali' ? 'Candidatura a sindaco' : 'Candidatura a presidente';
    const cards = model.rows.map(row => card({ name: row.short, share: row.share, lists: row.lists, player: row.isPlayer, note: row.isPlayer && !model.live ? 'La tua candidatura (ipotesi)' : row.incumbent ? `${role} · uscente` : role })).join('');
    const out = model.absent.length ? `<p class="vt-note"><b>Senza un proprio candidato qui:</b> ${model.absent.map(item => `<span>${esc(item.short)}</span>`).join(', ')}.</p>` : '';
    return `<div class="vt-blocs">${cards}</div>${out}<p class="poll-footnote">Due liste stanno insieme solo se la loro coalizione è registrata per questo voto. Gli accordi si guardano e si propongono in Alleanze.</p>`;
  }
  const election = model.election, by = new Map(model.rows.map(row => [row.id, row])), used = new Set();
  const groups = (world?.alliances ?? []).filter(item => item.status === 'active' && isElectoralFor(item, election ?? { type: model.type })).map(item => ({ label: item.label, rows: coalitionMembersFor(item, election).map(id => by.get(id)).filter(row => row && !used.has(row.id) && used.add(row.id)) })).filter(item => item.rows.length > 1).map(item => ({ ...item, total: item.rows.reduce((sum, row) => sum + row.share, 0) })).sort((a, b) => b.total - a.total);
  const alone = model.rows.filter(row => !used.has(row.id) && row.share >= 1);
  return `${groups.length ? `<div class="vt-blocs">${groups.map(item => card({ name: item.label, share: item.total, player: item.rows.some(row => row.isPlayer), lists: item.rows.sort((a, b) => b.share - a.share).map(row => ({ label: row.short, color: row.color, share: row.share })) })).join('')}</div>` : '<p class="quiet-copy">Nessuna coalizione è registrata per questo voto.</p>'}${alone.length ? `<p class="vt-note"><b>Da soli:</b> ${alone.map(row => `<span>${esc(row.short)}</span> ${bracket(row.share)}`).join(', ')}.</p>` : ''}<p class="poll-footnote">Sono le coalizioni registrate per questo voto. La somma delle liste non è un risultato: una parte degli elettori non segue l’alleanza.</p>`;
}

export function renderVoteTypes(ctx) {
  const { state, world, report, options } = ctx;
  const filters = options.filters ?? {};
  const type = VOTE_TYPE_ORDER.includes(filters.obsType) ? filters.obsType : 'politiche';
  const geography = typeof options.geography === 'function' ? options.geography() : options.geography ?? null;
  const place = state.game?.place ?? {};
  const model = voteTypeModel(type, { race: VOTE_TYPES[type].local ? options.localRace?.(VOTE_TYPES[type].local) ?? null : null, report, world, society: state.society, geography, home: { region: place.region, municipality: place.municipality }, history: (state.career?.electionHistory ?? []).filter(item => !item.excluded), elections: state.game?.elections ?? [], real: Boolean(ctx.poll?.real) || ctx.poll?.source === 'real', undecided: world?.undecided });
  if (!model) return `<section class="hq-panel poll-panel vt-head"><div class="home-section-heading"><div><span class="section-kicker">PER TIPO DI VOTO</span><h2>${esc(VOTE_TYPES[type].full)}</h2></div></div>${selector(type, filters)}<p class="quiet-copy">Nessun voto di questo tipo è in calendario nel tuo territorio: non c’è una corsa da misurare.</p></section>`;
  const lead = model.rows[0], player = model.player;
  const kpis = `<div class="sx-kpis vt-kpis">${kpi({ label: model.spec.full, value: model.election ? formatDate(model.election.electionDate) : 'non in calendario', note: model.election?.label ?? model.spec.rule })}${kpi({ label: 'In testa', value: lead ? `${lead.short} ${bracket(lead.share)}` : '—', note: lead ? subtitle(model, lead) : '' })}${kpi({ label: model.local ? 'La tua candidatura' : 'Il tuo partito', value: player ? bracket(player.share, 2) : 'non in lista', note: player && Number.isFinite(player.delta) ? `${signed(player.delta, 2)} nell’ultima settimana` : '' })}${kpi({ label: 'Affluenza stimata', value: `${num(model.turnout.value, 0)}%`, note: `indecisi ${num(model.undecided, 0)}%` })}</div>`;
  const head = `<section class="hq-panel poll-panel vt-head"><div class="home-section-heading"><div><span class="section-kicker">PER TIPO DI VOTO</span><h2>${esc(model.spec.full)}</h2>${model.local ? `<p class="vt-where" data-no-translate>${esc(model.spec.id === 'comunali' ? model.place.municipality ?? '' : model.spec.id === 'provinciali' ? model.place.province ?? '' : model.place.region ?? '')}</p>` : ''}</div><span class="vt-prov">${tag(model.provenance.kind)}<small>${esc(model.provenance.basis)}</small></span></div>${selector(type, filters)}${kpis}${legend()}</section>`;
  const before = pollPanel('VOTO PRECEDENTE', model.local && model.council ? 'Chi amministra oggi' : 'Rispetto all’ultima volta', previousBlock(model));
  const side = `<div class="vt-stack">${pollPanel('PROIEZIONE', model.local ? 'Chi vincerebbe oggi' : 'Seggi, se si votasse oggi', projectionBlock(model))}${pollPanel('AFFLUENZA E INDECISI', 'Chi vota e chi no', turnoutBlock(model))}</div>`;
  return `${head}
    <div class="vt-grid">
      <div class="vt-stack">${pollPanel('INTENZIONI DI VOTO', model.local ? 'Chi è in corsa' : 'Quanto vale ogni lista', readingBlock(model), tag(model.provenance.kind))}${model.local ? before : ''}</div>
      ${side}
    </div>
    ${pollPanel(model.local ? 'CANDIDATI E LISTE' : 'COALIZIONI', model.local ? 'Chi sostiene chi' : 'Chi corre insieme', coalitionBlock(model, world))}
    ${pollPanel('EVOLUZIONE NEL TEMPO', model.live ? 'Giorno dopo giorno' : 'Settimana dopo settimana', trendBlock(model, filters), tag(model.provenance.kind))}
    ${model.local ? pollPanel('CONFRONTO TRA ISTITUTI', 'Quanto sono d’accordo', institutesBlock(model)) : `<div class="vt-grid">
      ${pollPanel('CONFRONTO TRA ISTITUTI', 'Quanto sono d’accordo', institutesBlock(model))}
      ${before}
    </div>`}
    ${pollPanel('TERRITORIO', model.local ? 'Dove sono forti i candidati' : 'Dove vanno le forze, regione per regione', territoryBlock(model, state), tag('stima'))}
    ${model.local ? pollPanel('FIDUCIA, PRIORITÀ, FEDELTÀ', 'Che aria tira', trustBlock(model, ctx)) : `<div class="vt-grid">
      ${pollPanel('FIDUCIA, PRIORITÀ, FEDELTÀ', 'Che aria tira', trustBlock(model, ctx))}
      ${pollPanel('FLUSSI E SECONDE SCELTE', 'Chi cambierebbe voto', flowsBlock(model, ctx))}
    </div>`}`;
}
export { allocateSeats };
