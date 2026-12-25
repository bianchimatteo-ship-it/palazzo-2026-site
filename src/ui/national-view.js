// The national cycle in the electoral centre (tab "Nazionali"): the calendar of the legislature and of the European
// elections, coalitions and national campaign, the seats projected on the real map of 2022, the last votes, the new
// Chambers and the formation of the Government. The map, the seats and the results of 2022 are real data (Eligendo);
// polls, coalitions, votes, seats and Governments of the game are simulation, and every block says which is which.
import { crownText, formOf } from '../core/game-modes.js?v=20261225-9';
import { districtRows } from '../core/legislature-engine.js?v=20261225-9';
import { territoryResultsCard } from './territory-results-card.js?v=20261225-9';
import { formatDate } from '../core/time.js?v=20261225-9';
import { ALLIANCE_COLORS, NEUTRAL_COLOR, coalitionColor, forceColor } from './political-colors.js?v=20261225-9';
import { emblem, glyph } from './visuals.js?v=20261225-9';
import { arrow, badge, bar, card, esc, euro, kpi, kpiStrip, num, pct, table } from './sections-kit.js?v=20261225-9';
import { lineChart } from './charts.js?v=20261225-9';
import { toneEdge } from '../data/party-brand.js?v=20261225-9';
import { ABSENT_COLOR, MAP_SCOPES, NO_DATA_COLOR, PRESENCE_NOTE, PROVINCE_INDICATOR_NOTE, italyMapInfo, italyMapSvg, italyMapTable, territoryTallies } from './italy-map.js?v=20261225-9';

export const NATIONAL_MAP_VIEWS = Object.freeze([['proiezione', 'Proiezione di oggi'], ['2022', 'Vincitori 2022 (reale)'], ['voto', 'Ultimo voto della partita']]);
const NEUTRAL = NEUTRAL_COLOR;
const ALLIANCES_2022 = { cdx: ['Centrodestra', ALLIANCE_COLORS.cdx], csx: ['Centrosinistra', ALLIANCE_COLORS.csx], m5s: ['Movimento 5 Stelle', ALLIANCE_COLORS.m5s], 'azione-iv': ['Azione – Italia Viva', ALLIANCE_COLORS['azione-iv']],
  ADA: ['Alleanza Democratica per l’Autonomia', ALLIANCE_COLORS.ADA], DAF: ['Democrazia Ambiente Futuro', ALLIANCE_COLORS.DAF], 'SVP-PATT': ['SVP – PATT', ALLIANCE_COLORS['SVP-PATT']], SVP: ['Südtiroler Volkspartei (SVP)', ALLIANCE_COLORS.SVP], VDAAPF: ['Vallée d’Aoste – Autonomie Progrès Fédéralisme', ALLIANCE_COLORS.VDAAPF] };
// The official electoral group of a winner (kept apart from the map category used for the colour): its own name where the data has it, else the name of the category.
const groupOf = winner => winner?.electoralGroup ?? ALLIANCES_2022[winner?.alliance]?.[0] ?? winner?.alliance ?? '—';
const FORMATION_ORDER = ['insediamento', 'consultazioni', 'incarico', 'fiducia', 'completata'];
const day = date => date ? formatDate(date) : '—';
const shortDay = date => date ? formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const daysUntil = (from, to) => Math.round((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 86400000);

// Colours of the blocs, fixed by id (see political-colors.js): a force and the coalition it leads have their own colour in every view and every legislature; the territorial lists are neutral.
// Identity is never colour alone: every swatch has its label.
export function nationalPalette(overview, result = null) {
  const coalitions = new Map([...(overview.coalitions ?? []), ...(result?.coalitions ?? [])].map(item => [item.id, item]));
  return { of: id => !id ? NEUTRAL : String(id).startsWith('lista:') ? NEUTRAL : coalitions.has(id) ? coalitionColor(coalitions.get(id)) : forceColor(id) };
}
const palette = nationalPalette;
const labelOf = (overview, result = null) => id => {
  if (!id) return '—';
  return result?.coalitions?.find(item => item.id === id)?.label ?? overview.coalitions.find(item => item.id === id)?.label ?? result?.camera?.parties?.find(row => row.id === id)?.label ?? result?.national?.find(row => row.id === id)?.label ?? overview.forces.forces.find(force => force.id === id)?.label ?? String(id).replace(/^lista:/, '');
};
// What a district is coloured by in a SIMULATED reading: the winning bloc (row.w) or the winning party (row.p). The 2022 historical reading stays by alliance: its data names the alliance of the winner, not always a single party.
export const MAP_GROUPS = Object.freeze([['schieramenti', 'Schieramenti'], ['partiti', 'Partiti']]);
const winnerOf = (row, group) => group === 'partiti' ? (row?.p ?? row?.w ?? null) : (row?.w ?? null);
// The filter by party on the maps of the districts (simulated readings only): the districts a party wins are in its colour, all the others are muted. `party` is a party id (the winner row.p), '' = all.
export const MUTED_COLOR = '#c9cfcb';
export const OTHERS = 'altri';
const winnerFiltered = (row, group, party) => party ? ((row?.p ?? row?.w ?? null) === party ? party : OTHERS) : winnerOf(row, group);
function partyFilter(rowsByChamber, label, party, mode) {
  if (mode === '2022') return '<p class="sx-note nv-group-note" data-map-party-note>Il filtro per partito vale per le letture simulate: i vincitori del 2022 sono indicati per alleanza.</p>';
  const counts = new Map();
  for (const rows of rowsByChamber) for (const row of rows) { const id = row?.p ?? row?.w; if (id) counts.set(id, (counts.get(id) ?? 0) + 1); }
  const list = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const chips = [['', 'Tutti i partiti'], ...list.map(([id, n]) => [id, `${label(id)} (${n})`])].map(([id, text]) => `<button type="button" class="${(party ?? '') === id ? 'active' : ''}" data-view-filter="mapParty" data-view-filter-value="${esc(id)}" aria-pressed="${(party ?? '') === id}">${esc(text)}</button>`).join('');
  return `<details class="nv-party-filter" data-map-party${party ? ' open' : ''}><summary class="ghost-button">Filtra per partito${party ? `: ${esc(label(party))}` : ''}</summary><div class="nv-map-switch" role="group" aria-label="Partito da evidenziare">${chips}</div></details>`;
}
const groupSwitch = (group, mode) => mode === '2022'
  ? '<p class="sx-note nv-group-note" data-map-group-note>Per il 2022 il dato storico indica l’alleanza del vincitore, non sempre un singolo partito: la lettura resta per schieramenti.</p>'
  : `<div class="nv-map-switch" role="group" aria-label="Raggruppa i collegi per">${MAP_GROUPS.map(([id, text]) => `<button type="button" class="${group === id ? 'active' : ''}" data-view-filter="mapGroup" data-view-filter-value="${id}" aria-pressed="${group === id}">${esc(text)}</button>`).join('')}</div>`;
const edgeClass = color => { const edge = toneEdge(color); return edge ? ` edge-${edge}` : ''; };
const swatch = color => `<i class="nv-swatch${edgeClass(color)}" style="background:${esc(color)}"></i>`;
// The identity of a party on the page: its archived or official logo when there is one, otherwise its abbreviation on its colour (never colour alone). A coalition shows its leader's mark.
// `MARKS` is set by renderNationalView from the catalogue and the logo resolver of the app; without them every mark falls back to abbreviation and colour.
let MARKS = { logoFor: () => null, byId: new Map() };
const markOf = (id, { label = null, color = null, overview = null } = {}) => {
  const force = overview?.forces?.forces?.find(item => item.id === id) ?? null;
  const party = MARKS.byId.get(id) ?? force ?? { id, label: label ?? id };
  let logo = null; try { logo = MARKS.logoFor(party) ?? null; } catch { logo = null; }
  return `<span class="nv-mark" data-party-mark="${esc(id ?? '')}" data-mark-kind="${logo ? 'logo' : 'sigla'}">${emblem({ label: party.label ?? label ?? id, abbreviation: party.abbreviation ?? force?.abbreviation ?? null, color: color ?? party.color ?? force?.color ?? null, logo }, 'sm')}</span>`;
};
const coalitionLeader = (overview, id) => (overview?.coalitions ?? []).find(item => item.id === id)?.leaderId ?? null;
const blocMark = (overview, id, color) => { const leader = coalitionLeader(overview, id); return leader ? `${swatch(color)}${markOf(leader, { overview })}` : markOf(id, { color, overview }); };

// ---------- calendar ----------
function calendarCard(overview) {
  const { national, calendar, today, entries } = overview;
  const legislature = national.legislature;
  const politiche = entries.find(item => item.type === 'politiche');
  const europee = entries.find(item => item.type === 'europee');
  const formation = national.formation && !['completata'].includes(national.formation.phase) ? national.formation : null;
  const steps = [
    { date: legislature.firstSitting, label: `Prima seduta della ${legislature.label}`, note: legislature.reference === 'real' ? 'dato reale (13 ottobre 2022)' : 'legislatura simulata', done: legislature.firstSitting <= today },
    politiche ? { date: politiche.windowOpensAt, label: 'Si aprono le candidature per le politiche', note: `liste depositate entro il ${shortDay(politiche.windowClosesAt)}`, done: politiche.windowOpensAt <= today } : null,
    politiche ? { date: politiche.electionDate, label: politiche.early ? 'Elezioni politiche anticipate' : 'Elezioni politiche', note: politiche.early ? 'Camere sciolte prima della fine naturale' : `fine naturale della legislatura il ${shortDay(legislature.naturalEnd)}`, done: false, key: true } : null,
    europee ? { date: europee.electionDate, label: 'Elezioni europee', note: 'data da fissare: simulata la seconda domenica di giugno, poi ogni cinque anni', done: false, key: true } : null
  ].filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));
  const items = steps.map(item => `<li class="nv-step ${item.done ? 'is-done' : ''} ${item.key ? 'is-key' : ''}"><time>${esc(shortDay(item.date))}</time><span><strong>${esc(item.label)}</strong><small>${esc(item.note)}${!item.done && daysUntil(today, item.date) > 0 ? ` · tra ${num(Math.ceil(daysUntil(today, item.date) / 7), 0)} settimane` : ''}</small></span></li>`).join('');
  return card({ fold: { id: 'nv-calendario', icon: 'calendar', start: 'closed' }, kicker: 'CALENDARIO NAZIONALE', title: 'Le tappe del ciclo nazionale', body: `<ol class="nv-timeline">${items}</ol>${formation ? `<p class="sx-note">${glyph('dome', 14)} In corso: ${esc(overview.phases[formation.phase] ?? formation.phase)}.</p>` : ''}<p class="sx-note">Politiche ed europee seguono il calendario reale: la legislatura dura cinque anni dalla prima seduta e si vota poco prima della scadenza, salvo scioglimento anticipato. Comunali e regionali seguono il calendario reale di ogni comune e regione (ultimo voto da Eligendo, mandato di cinque anni): ogni anno si vota da qualche parte.</p>` });
}

// ---------- coalitions and national campaign ----------
function coalitionsCard(overview) {
  const { national, coalitions, options, forces, secretary, playerPartyId } = overview;
  const colors = palette(overview);
  const byId = new Map(forces.forces.map(force => [force.id, force]));
  const campaign = national.campaign;
  const inCoalition = new Set(coalitions.flatMap(item => item.partyIds));
  const rows = coalitions.map(coalition => {
    const members = coalition.partyIds.map(id => byId.get(id)).filter(Boolean);
    const share = members.reduce((sum, force) => sum + force.share, 0);
    return `<li class="nv-coalition"><header>${swatch(colors.of(coalition.id))}<strong>${esc(coalition.label)}</strong><b>${pct(share)}</b></header>${bar(share, '', 60)}<p>${members.map(force => `<span class="${force.id === playerPartyId ? 'is-player' : ''}">${markOf(force.id, { overview })}${esc(force.abbreviation || force.label)} ${pct(force.share)}${force.id === coalition.leaderId ? ' · guida' : ''}</span>`).join('')}</p></li>`;
  }).join('');
  const alone = forces.forces.filter(force => !inCoalition.has(force.id)).map(force => `<span class="${force.id === playerPartyId ? 'is-player' : ''}">${markOf(force.id, { overview })}${esc(force.abbreviation || force.label)} ${pct(force.share)}</span>`).join('');
  const choice = campaign?.playerChoice === 'alone' ? 'Il tuo partito corre da solo.' : campaign?.playerChoice ? `Il tuo partito corre in ${esc(coalitions.find(item => item.id === campaign.playerChoice)?.label ?? 'coalizione')}.` : '';
  let controls = '';
  if (campaign && !campaign.fixed && secretary && playerPartyId) {
    const buttons = options.filter(item => item.compatible).map(item => `<button type="button" class="secondary-button" data-national-coalition="${esc(item.id)}">Entra in ${esc(item.label)} · ${pct(item.chance * 100, 0)} · 1 giorno · 3 cap.</button>`).join('');
    controls = `<div class="nv-actions">${buttons}<button type="button" class="secondary-button" data-national-coalition="alone">Corri da solo</button><button type="button" class="text-link" data-national-coalition="auto">Decide la direzione</button></div><p class="sx-note">Le liste si depositano entro il ${esc(shortDay(campaign.filingDate))}: fino ad allora le coalizioni possono cambiare. Il leader della coalizione può dire di no.</p>`;
  } else if (campaign?.fixed) controls = `<p class="sx-note">${glyph('trophy', 14)} Liste depositate: le coalizioni sono fissate fino al voto del ${esc(day(campaign.electionDate))}.</p>`;
  else if (!campaign) controls = `<p class="sx-note">Le coalizioni si decidono quando si aprono le candidature per le politiche${overview.entries.find(item => item.type === 'politiche') ? ` (dal ${esc(shortDay(overview.entries.find(item => item.type === 'politiche').windowOpensAt))})` : ''}: oggi sono una stima, in base a collocazione, rapporti e alleanze tra i partiti.</p>`;
  else if (!secretary) controls = '<p class="sx-note">Con chi correre lo decide il segretario del partito.</p>';
  return card({ fold: { id: 'nv-coalizioni', icon: 'users', start: 'closed' }, kicker: campaign ? `COALIZIONI PER LE POLITICHE · ${campaign.fixed ? 'LISTE DEPOSITATE' : 'IN TRATTATIVA'} · SIMULAZIONE` : 'COALIZIONI · STIMA DI OGGI · SIMULAZIONE', title: 'Chi corre con chi', body: `<ul class="nv-coalitions">${rows || '<li class="sx-empty">Nessuna coalizione: ogni forza corre da sola.</li>'}</ul>${alone ? `<p class="nv-alone"><small>DA SOLI</small>${alone}</p>` : ''}${choice ? `<p class="sx-note">${choice}</p>` : ''}${controls}` });
}
function campaignLineCard(overview, state) {
  const { national, lines, secretary } = overview;
  const campaign = national.campaign;
  if (!campaign) return '';
  const treasury = state.game?.party?.org?.treasury?.balance ?? 0;
  const capital = state.game?.resources?.politicalCapital ?? 0;
  const rows = Object.values(lines).map(line => {
    const active = campaign.line === line.id;
    const affordable = capital >= line.cost.capital && treasury >= line.cost.treasury;
    const button = secretary && !active ? `<button type="button" class="secondary-button" data-national-line="${esc(line.id)}" ${affordable ? '' : `disabled title="Servono ${line.cost.capital} di capitale e ${euro(line.cost.treasury)} in tesoreria"`}>Scegli · ${line.cost.capital} cap. · ${esc(euro(line.cost.treasury))}</button>` : active ? badge('Linea attuale', 'good') : '';
    return `<li class="${active ? 'is-active' : ''}"><span><strong>${esc(line.label)}</strong><small>${esc(line.detail)}</small></span>${button}</li>`;
  }).join('');
  return card({ fold: { id: 'nv-campagna', icon: 'megaphone', start: 'closed' }, kicker: 'CAMPAGNA NAZIONALE DEL PARTITO · SIMULAZIONE', title: campaign.line ? `Linea: ${lines[campaign.line]?.label ?? campaign.line}` : 'Scegli la linea della campagna', body: `<ul class="nv-lines">${rows}</ul><p class="sx-note">${secretary ? 'La linea pesa ogni settimana sui sondaggi fino al voto; il voto utile premia le coalizioni e penalizza le piccole liste che corrono da sole.' : 'La linea della campagna nazionale la sceglie il segretario del partito.'}</p>` });
}

// ---------- seats ----------
function seatsBlock(result, chamber, overview, colors) {
  const data = result?.[chamber];
  if (!data) return '';
  const label = labelOf(overview, result);
  const blocs = [...data.coalitions.map(row => ({ id: row.id, seats: row.seats, uni: row.uni, prop: row.prop, estero: row.estero, share: row.share })), ...data.parties.filter(row => !row.coalitionId).map(row => ({ id: row.id, seats: row.seats, uni: row.uni, prop: row.prop, estero: row.estero, share: row.share }))].filter(row => row.seats > 0).sort((a, b) => b.seats - a.seats);
  const total = data.total || 1;
  const strip = `<div class="nv-seatbar" role="img" aria-label="${esc(`${chamber === 'camera' ? 'Camera' : 'Senato'}: ${blocs.map(row => `${label(row.id)} ${row.seats}`).join(', ')}; maggioranza ${data.majority}`)}">${blocs.map(row => `<i class="${edgeClass(colors.of(row.id)).trim()}" style="width:${row.seats / total * 100}%;background:${colors.of(row.id)}" title="${esc(`${label(row.id)}: ${row.seats}`)}"></i>`).join('')}<b style="left:${data.majority / total * 100}%" title="Maggioranza ${data.majority}"></b></div>`;
  // votes and seats side by side: how far the system rewards or penalises each bloc (seat share minus vote share)
  const rows = blocs.map(row => `<li class="${row.seats >= data.majority ? 'is-majority' : ''}" data-seat-row="${esc(row.id)}"><span>${blocMark(overview, row.id, colors.of(row.id))}<strong>${esc(label(row.id))}</strong><small>${pct(row.share)} · collegi ${num(row.uni, 0)} · proporzionale ${num(row.prop, 0)}${row.estero ? ` · estero ${num(row.estero, 0)}` : ''}${row.seats >= data.majority ? ' · maggioranza' : ''}</small></span><b>${num(row.seats, 0)}</b></li>`).join('');
  const votesSeats = blocs.filter(row => row.share >= 1 || row.seats > 0).map(row => { const seatPct = row.seats * 100 / total; const gap = seatPct - row.share; return `<li><span>${esc(label(row.id))}</span><span class="nv-vs-bars" role="img" aria-label="${esc(`Voti ${pct(row.share)}, seggi ${pct(seatPct)}`)}"><i class="nv-vs-votes" style="width:${Math.min(100, row.share).toFixed(1)}%"></i><i class="nv-vs-seats" style="width:${Math.min(100, seatPct).toFixed(1)}%;background:${esc(colors.of(row.id))}"></i></span><b class="${gap >= 0 ? 'is-up' : 'is-down'}">${gap >= 0 ? '+' : '−'}${num(Math.abs(gap), 1)}</b></li>`; }).join('');
  const vs = votesSeats ? `<details class="nv-votes-seats" data-votes-seats="${chamber}"><summary>Voti e seggi a confronto</summary><p class="sx-note">Barra chiara: quota di voti · barra colorata: quota di seggi · numero: punti di seggi in più o in meno rispetto ai voti (collegi e soglie).</p><ul>${votesSeats}</ul></details>` : '';
  return `<div class="nv-chamber"><h4>${chamber === 'camera' ? 'Camera dei deputati' : 'Senato della Repubblica'} <small>${num(total, 0)} seggi · maggioranza ${num(data.majority, 0)}</small></h4>${strip}<ul class="nv-seats">${rows}</ul>${vs}</div>`;
}
// How votes become seats in the game (the rules of the mixed system the projection applies), short with the detail on demand.
function seatSystem(overview) {
  const cam = overview.geography?.camera?.collegi ?? 147, sen = overview.geography?.senato?.collegi ?? 74;
  return `<details class="nv-system" data-seat-system><summary>Come i voti diventano seggi</summary><ol>
    <li><b>Collegi uninominali</b> <span>${num(cam, 0)} alla Camera e ${num(sen, 0)} al Senato. In ciascuno vince il candidato più votato (della coalizione o della lista che lo sostiene).</span></li>
    <li><b>Quota proporzionale</b> <span>Gli altri seggi (esclusi quelli dell’estero) si ripartiscono tra le liste in proporzione ai voti, su base nazionale per la Camera e regionale per il Senato.</span></li>
    <li><b>Soglie</b> <span>Una lista entra nel riparto con almeno il 3 per cento dei voti validi; una coalizione con almeno il 10 per cento. I voti delle liste in coalizione sotto l’1 per cento non vengono contati per la coalizione.</span></li>
    <li><b>Nessun premio di maggioranza</b> <span>La maggioranza nasce dai collegi vinti più la quota proporzionale. Per questo una coalizione può avere più seggi che voti (vedi «Voti e seggi a confronto»).</span></li>
  </ol><p class="sx-note">Regole del gioco ispirate alla legge elettorale in vigore; la proiezione è una simulazione sui sondaggi della partita.</p></details>`;
}
function projectionCard(overview) {
  const projection = overview.projection;
  if (!projection) return card({ kicker: 'PROIEZIONE DEI SEGGI', title: 'Nessuna proiezione', body: '<p class="sx-empty">Servono i sondaggi del mondo politico per proiettare i seggi.</p>' });
  const colors = palette(overview, projection);
  const label = labelOf(overview, projection);
  const outcome = projection.winner ? `${label(projection.winner)} avrebbe la maggioranza in entrambe le Camere` : `Nessuna maggioranza: primo ${label(projection.largest)}`;
  const model = projection.model === 'geografia-2022' ? `Proiezione dai sondaggi simulati di oggi sui ${num(overview.geography.camera?.collegi ?? 147, 0)} + ${num(overview.geography.senato?.collegi ?? 74, 0)} collegi uninominali reali del 2022, con le soglie e il riparto proporzionale.` : 'Mappa elettorale del 2022 non ancora caricata: proiezione semplificata (stesse soglie, seggi in proporzione).';
  return card({ fold: { id: 'nv-proiezione', icon: 'chart', start: 'closed' }, kicker: 'SE SI VOTASSE OGGI · PROIEZIONE SIMULATA', title: outcome, body: `${seatsBlock(projection, 'camera', overview, colors)}${seatsBlock(projection, 'senato', overview, colors)}<p class="sx-note">${esc(model)} Il giorno del voto indecisi, affluenza e sorprese locali spostano il risultato.</p>${seatSystem(overview)}` });
}
function homeCard(overview) {
  const projection = overview.projection;
  const home = projection?.homeDistricts;
  if (!home?.camera && !home?.senato) return '';
  const label = labelOf(overview, projection);
  const colors = palette(overview, projection);
  const row = (chamber, district) => {
    if (!district) return '';
    const race = districtRows(projection, chamber).find(item => item.id === district.id);
    const alliance = groupOf(district.winner);
    return `<li><span class="nv-home-kind">${chamber === 'camera' ? 'Camera' : 'Senato'}</span><div><strong>${esc(district.name)}</strong><small>${esc(district.code)} · ${esc(district.region)} · ${num(district.electors, 0)} elettori (2022)</small><small>${district.winner ? `Nel 2022: ${esc(district.winner.name)} (${esc(alliance)}), ${num(district.winner.votes, 0)} voti, ${pct(district.winner.share)}${district.baseline ? '. Voti di lista del collegio: base della Camera 2022, non risultato del Senato' : ''}` : esc(district.baselineNote ?? 'Risultato 2022 non disponibile')}</small>${race ? `<small>Oggi: ${swatch(colors.of(race.w))} ${esc(label(race.w))} avanti di ${num(race.m)} punti${race.t?.[1] ? ` su ${esc(label(race.t[1][0]))}` : ''}</small>` : ''}</div></li>`;
  };
  return card({ fold: { id: 'nv-collegi-tuoi', icon: 'pin', start: 'closed' }, kicker: 'I TUOI COLLEGI · MAPPA REALE 2022', title: 'Dove voti tu', body: `<ul class="nv-home">${row('camera', home.camera)}${row('senato', home.senato)}</ul><p class="sx-note">${home.approximate ? 'Il tuo comune non è stato ricondotto con certezza a un collegio: è indicato un collegio della tua provincia o regione.' : 'Collegi del comune scelto nella creazione del politico (codice ISTAT 2026).'} Candidandoti nell’uninominale corri qui come candidato della tua coalizione.</p>` });
}

// ---------- the map ----------
function mapCard(overview, geography, view, group = 'schieramenti', party = '') {
  if (!geography) return card({ kicker: 'MAPPA ELETTORALE 2022 · DATO REALE', title: 'Mappa in caricamento', body: '<p class="sx-empty">La mappa dei collegi (Eligendo) si carica in background: torna tra poco.</p>' });
  const last = overview.national.lastPolitiche;
  const mode = view === 'voto' && last ? 'voto' : view === '2022' ? '2022' : overview.projection ? 'proiezione' : '2022';
  const result = mode === 'voto' ? last : mode === 'proiezione' ? overview.projection : null;
  const colors = palette(overview, result);
  const label = labelOf(overview, result);
  const legend = new Map();
  const chambers = ['camera', 'senato'].map(chamber => {
    const rows = result ? districtRows(result, chamber, geography) : [];
    const byId = new Map(rows.map(row => [row.id, row]));
    const regions = new Map();
    for (const district of geography[chamber].collegi) {
      const list = regions.get(district.region) ?? [];
      list.push(district);
      regions.set(district.region, list);
    }
    const lines = [...regions.entries()].map(([region, districts]) => {
      const cells = districts.map(district => {
        const race = byId.get(district.id);
        let id, color, text;
        if (mode === '2022') {
          const [name, tone] = ALLIANCES_2022[district.winner?.alliance] ?? [district.winner?.alliance ?? 'Non disponibile', NEUTRAL];
          id = district.winner?.alliance ?? 'nd'; color = district.winner ? tone : '#d7dcd9'; text = `${district.name} (${district.code}) · 2022: ${district.winner ? `${district.winner.name}, ${groupOf(district.winner)}, ${num(district.winner.votes, 0)} voti, ${num(district.winner.share)}%` : 'risultato non disponibile'}`;
          legend.set(id, [name, color]);
        } else {
          const winner = winnerFiltered(race, group, party);
          const muted = winner === OTHERS;
          id = winner ?? 'nd'; color = race ? (muted ? MUTED_COLOR : colors.of(winner)) : '#d7dcd9'; text = `${district.name} (${district.code}) · ${race ? `${muted ? `vinto da ${label(winnerOf(race, 'partiti'))}` : `${label(winner)}, margine ${num(race.m)} punti`}` : 'nessun dato'}`;
          if (race) legend.set(id, [muted ? 'Altri partiti' : label(winner), color]);
        }
        return `<i class="nv-cell${edgeClass(color)} ${race && race.m < 4 && mode !== '2022' ? 'is-close' : ''}" style="background:${esc(color)}" title="${esc(text)}"></i>`;
      }).join('');
      return `<li><span>${esc(region)}</span><div class="nv-cells">${cells}</div><b>${districts.length}</b></li>`;
    }).join('');
    return `<div class="nv-map-chamber"><h4>${chamber === 'camera' ? 'Camera · 147 collegi uninominali' : 'Senato · 74 collegi uninominali'}</h4><ul class="nv-map">${lines}</ul></div>`;
  }).join('');
  const filterRows = result ? ['camera', 'senato'].map(chamber => districtRows(result, chamber, geography)) : [];
  const partyBox = result ? partyFilter(filterRows, label, party, mode) : '';
  const switcher = `<div class="nv-map-switch" role="group" aria-label="Cosa mostra la mappa">${NATIONAL_MAP_VIEWS.filter(([id]) => id !== 'voto' || last).filter(([id]) => id !== 'proiezione' || overview.projection).map(([id, text]) => `<button type="button" class="${mode === id ? 'active' : ''}" data-view-filter="nazionali" data-view-filter-value="${id}" aria-pressed="${mode === id}">${esc(text)}</button>`).join('')}</div>`;
  const modeNote = `<p class="nv-map-mode" data-map-mode="${esc(mode)}">${badge(mode === '2022' ? 'DATO REALE' : 'SIMULAZIONE', mode === '2022' ? 'good' : 'warn')} Stai guardando: <b>${esc(NATIONAL_MAP_VIEWS.find(([id]) => id === mode)?.[1] ?? mode)}</b>${mode === 'voto' && last ? ` del ${esc(shortDay(last.date))}` : ''}.</p>`;
  const legendHtml = `${modeNote}<ul class="nv-legend">${[...legend.values()].map(([name, color]) => `<li>${swatch(color)}<span>${esc(name)}</span></li>`).join('')}${mode !== '2022' ? '<li><i class="nv-swatch is-close"></i><span>Margine sotto 4 punti</span></li>' : ''}</ul>`;
  const kicker = mode === '2022' ? 'MAPPA DEI COLLEGI · VINCITORI 2022 · DATO REALE' : mode === 'voto' ? `MAPPA DEI COLLEGI · VOTO DEL ${shortDay(last.date).toUpperCase()} · SIMULAZIONE` : 'MAPPA DEI COLLEGI · PROIEZIONE · SIMULAZIONE';
  return card({ fold: { id: 'nv-mappa-collegi', icon: 'map', start: 'closed' }, kicker, title: 'I collegi uninominali regione per regione', body: `${switcher}${groupSwitch(group, mode)}${partyBox}${legendHtml}<div class="nv-map-grid">${chambers}</div><p class="sx-note">Ogni quadrato è un collegio uninominale reale del 2022, nell’ordine ufficiale per regione (non è una carta geografica). Passa il puntatore per il nome del collegio. ${mode === '2022' ? 'Vincitori e alleanze: dati ufficiali Eligendo; in Trentino-Alto Adige il Senato 2022 non è nella copia dei dati.' : 'Vincitori simulati dal gioco.'}</p>` });
}
// The geographic map beside the squares: the same three readings (2022, projection, last vote), drawn on the real boundaries of regions and provinces. The squares map below stays as it is.
export function geoMapCard(overview, geography, view, map) {
  const group = map?.group === 'partiti' ? 'partiti' : 'schieramenti';
  const party = map?.party ?? '';
  const boundaries = map?.boundaries;
  const status = map?.status?.status ?? (boundaries ? 'ready' : 'loading');
  const retry = '<button type="button" class="text-link" data-action="retry-data">Riprova</button>';
  const kicker = 'MAPPA GEOGRAFICA · REGIONI E PROVINCE';
  if (!boundaries) {
    // four different states, never a screen that waits for ever: the request ends (it has a time limit) in "ready", "missing" or "error"
    if (status === 'loading' || status === 'idle') return card({ fold: { id: 'nv-mappa-geo', icon: 'map', start: 'closed' }, kicker, title: 'Mappa geografica in caricamento', body: '<p class="sx-empty" role="status" aria-busy="true" data-geo-state="loading">Sto caricando i confini di regioni e province. Se non arrivano entro pochi secondi comparirà un avviso con il pulsante «Riprova»; intanto resta la mappa dei collegi qui sotto.</p>' });
    if (status === 'missing') return card({ fold: { id: 'nv-mappa-geo', icon: 'map', start: 'closed' }, kicker, title: 'Mappa geografica non disponibile', body: `<p class="sx-empty" role="status" data-geo-state="missing">${esc(map?.status?.reason ?? 'I confini di regioni e province non sono compresi nei dati di questa versione.')} Resta disponibile la mappa dei collegi qui sotto.</p>` });
    return card({ fold: { id: 'nv-mappa-geo', icon: 'map', start: 'closed' }, kicker, title: 'Mappa geografica non caricata', body: `<p class="sx-empty" role="alert" data-geo-state="error">Non è stato possibile caricare i confini${map?.status?.reason ? ` (${esc(map.status.reason)})` : ''}. Controlla la connessione e riprova. ${retry} La mappa dei collegi qui sotto funziona comunque.</p>` });
  }
  if (!geography) return card({ fold: { id: 'nv-mappa-geo', icon: 'map', start: 'closed' }, kicker, title: 'Dati elettorali mancanti', body: `<p class="sx-empty" role="alert" data-geo-state="no-results">I confini ci sono, ma la mappa elettorale del 2022 (collegi e vincitori) non è stata caricata, quindi non c’è nulla da colorare. ${retry}</p>` });
  const last = overview.national.lastPolitiche;
  const mode = view === 'voto' && last ? 'voto' : view === '2022' ? '2022' : overview.projection ? 'proiezione' : '2022';
  const result = mode === 'voto' ? last : mode === 'proiezione' ? overview.projection : null;
  const colors = palette(overview, result);
  const label = labelOf(overview, result);
  const byId = { camera: new Map(), senato: new Map() };
  if (result) for (const chamber of ['camera', 'senato']) byId[chamber] = new Map(districtRows(result, chamber, geography).map(row => [row.id, row]));
  const outcome = (chamber, district) => {
    if (mode === '2022') return district.winner?.alliance ? { id: district.winner.alliance } : null;
    const row = byId[chamber].get(district.id);
    const winner = winnerFiltered(row, mode === '2022' ? 'schieramenti' : group, mode === '2022' ? '' : party);
    return winner ? { id: winner, close: row.m < 4 } : null;
  };
  const colorOf = id => mode === '2022' ? (ALLIANCES_2022[id]?.[1] ?? NEUTRAL) : id === OTHERS ? MUTED_COLOR : colors.of(id);
  const nameOf = id => mode === '2022' ? (ALLIANCES_2022[id]?.[0] ?? String(id)) : id === OTHERS ? 'Altri partiti' : label(id);
  const scope = MAP_SCOPES.some(([id]) => id === map.scope) ? map.scope : 'regioni';
  const tallies = territoryTallies(geography, boundaries, outcome);
  const selected = String(map.selected ?? '');
  const dataClassBase = mode === '2022' ? 'DATO STORICO REALE · politiche 2022 (Eligendo)' : mode === 'voto' ? `RISULTATO SIMULATO · voto del ${shortDay(last.date)}` : 'PROIEZIONE SIMULATA · sondaggi simulati di oggi';
  const dataClass = scope === 'province' ? `INDICATORE DESCRITTIVO SUI COMUNI · ${dataClassBase}` : dataClassBase;
  const used = new Map();
  for (const tally of [...tallies.regions.values(), ...(scope === 'province' ? tallies.provinces.values() : [])]) if (tally.leader) used.set(tally.leader, [nameOf(tally.leader), colorOf(tally.leader)]);
  const presence = party && mode !== '2022' ? party : null;
  const legend = presence ? `<ul class="nv-legend" data-presence-legend><li>${swatch(colorOf(presence))}<span>${esc(label(presence))}: prevale (oltre metà)</span></li><li><i class="nv-swatch" style="background:${esc(colorOf(presence))};opacity:.5"></i><span>Presenza parziale (più chiaro = meno)</span></li><li>${swatch(ABSENT_COLOR)}<span>Assente (0%)</span></li><li>${swatch(NO_DATA_COLOR)}<span>Nessun dato</span></li></ul><p class="sx-note it-indicator-note" data-presence-note>${esc(PRESENCE_NOTE)}</p>${scope === 'province' ? `<p class="sx-note it-indicator-note" data-province-note>${esc(PROVINCE_INDICATOR_NOTE)}</p>` : ''}` : `<ul class="nv-legend">${[...used.values()].map(([name, color]) => `<li>${swatch(color)}<span>${esc(name)}</span></li>`).join('')}<li>${swatch(NO_DATA_COLOR)}<span>Pari o nessun dato</span></li></ul>${scope === 'province' ? `<p class="sx-note it-indicator-note" data-province-note>${esc(PROVINCE_INDICATOR_NOTE)}</p>` : ''}`;
  const modes = NATIONAL_MAP_VIEWS.filter(([id]) => id !== 'voto' || last).filter(([id]) => id !== 'proiezione' || overview.projection);
  const switcher = `<div class="nv-map-switch" role="group" aria-label="Cosa mostra la mappa geografica">${modes.map(([id, text]) => `<button type="button" class="${mode === id ? 'active' : ''}" data-view-filter="nazionali" data-view-filter-value="${id}" aria-pressed="${mode === id}">${esc(text)}</button>`).join('')}</div>`;
  const scopes = `<div class="nv-map-switch" role="group" aria-label="Livello territoriale">${MAP_SCOPES.map(([id, text]) => `<button type="button" class="${scope === id ? 'active' : ''}" data-view-filter="mapScope" data-view-filter-value="${id}" aria-pressed="${scope === id}">${esc(text)}</button>`).join('')}</div>`;
  const common = { boundaries, tallies, labelOf: nameOf, colorOf, scope, presence };
  const note = `<p class="sx-note">Confini: ISTAT, al 1 gennaio 2026, elaborati da Openpolis (CC BY 4.0), semplificati per lo schermo. ${mode === '2022' ? 'Vincitori dei collegi: dati ufficiali Eligendo.' : 'Vincitori dei collegi: simulazione della partita, non dato reale.'} Le regioni sommano i collegi uninominali di Camera e Senato. Le province non hanno un vincitore: mostrano un indicatore descrittivo sui comuni (nota sotto la legenda). In Trentino-Alto Adige il Senato 2022 è una lacuna dei dati: quei collegi non sono colorati nel dato reale. ${esc(boundaries.attribution ?? '')}</p>`;
  return card({ fold: { id: 'nv-mappa-geo', icon: 'map', start: 'closed' }, kicker: `MAPPA GEOGRAFICA · ${scope === 'province' ? 'PROVINCE' : 'REGIONI'} · ${dataClass.split(' · ')[0]}`, title: 'Dove vince ogni schieramento', body: `<div class="it-controls">${switcher}${scopes}${groupSwitch(group, mode)}${result ? partyFilter([districtRows(result, 'camera', geography), districtRows(result, 'senato', geography)], label, party, mode) : ''}</div><p class="it-class-line"><span class="it-class">${esc(dataClass)}</span></p>${legend}<div class="it-layout"><div class="it-stage">${italyMapSvg({ ...common, selected })}</div><div class="it-side" aria-live="polite">${italyMapInfo({ ...common, selected, dataClass })}</div></div>${italyMapTable(common)}${note}` });
}
function contestedCard(overview, geography) {
  const projection = overview.projection;
  if (!projection || !geography) return '';
  const label = labelOf(overview, projection);
  const colors = palette(overview, projection);
  const names = new Map(['camera', 'senato'].flatMap(chamber => geography[chamber].collegi.map(item => [item.id, item])));
  const rows = [...(projection.contested?.camera ?? []).map(row => ({ ...row, chamber: 'Camera' })), ...(projection.contested?.senato ?? []).map(row => ({ ...row, chamber: 'Senato' }))].sort((a, b) => a.m - b.m).slice(0, 12).map(row => {
    const district = names.get(row.id);
    const second = row.t?.[1] ? `${swatch(colors.of(row.t[1][0]))}${esc(label(row.t[1][0]))}` : '—';
    return `<li><span><strong>${esc(district?.name ?? row.id)}</strong><small>${esc(row.chamber)} · ${esc(district?.code ?? '')} · nel 2022 ${esc(ALLIANCES_2022[row.f]?.[0] ?? row.f ?? 'risultato non disponibile')}</small><small class="nv-race">${swatch(colors.of(row.w))}<span>${esc(label(row.w))}</span> <span>davanti a</span> ${second}</small></span><b>${num(row.m)}<small>punti</small></b></li>`;
  }).join('');
  const count = (projection.contested?.camera?.length ?? 0) + (projection.contested?.senato?.length ?? 0);
  return card({ fold: { id: 'nv-bilico', icon: 'scales', start: 'closed' }, kicker: 'COLLEGI IN BILICO · PROIEZIONE SIMULATA', title: `${num(count, 0)} collegi sotto i 4 punti`, body: rows ? `<ul class="nv-contested">${rows}</ul>${count > 12 ? `<p class="sx-note">I 12 più incerti; tutti i collegi sono nella mappa qui sotto (bordo chiaro).</p>` : ''}` : '<p class="sx-empty">Nessun collegio in bilico: i margini sono tutti sopra i 4 punti.</p>' });
}

// ---------- after the vote ----------
function lastVoteCard(overview, state) {
  const last = overview.national.lastPolitiche;
  if (!last) return '';
  const colors = palette(overview, last);
  const label = labelOf(overview, last);
  const lists = last.national.filter(row => row.share >= 1 || row.isPlayer).map(row => ({ _class: row.isPlayer ? 'is-player' : '', name: `${swatch(colors.of(row.coalitionId ?? row.id))}${markOf(row.id, { label: row.label, overview })} <strong>${esc(row.label)}</strong>${row.coalitionId ? `<small>${esc(label(row.coalitionId))}</small>` : '<small>da sola</small>'}`, share: pct(row.share), camera: num(last.camera.parties.find(item => item.id === row.id)?.seats ?? 0, 0), senato: num(last.senato.parties.find(item => item.id === row.id)?.seats ?? 0, 0) }));
  const player = last.player;
  const own = player ? `<p class="sx-note">${glyph(player.mandate ? 'trophy' : 'alert', 14)} La tua candidatura (${player.chamber === 'senato' ? 'Senato' : 'Camera'}): ${esc(player.mandate ? 'eletto' : 'non eletto')}${player.district ? ` · collegio ${esc(player.district.name)}, ${num(player.district.share)}%` : ''}${player.constituency?.name ? ` · lista in ${esc(player.constituency.name)}: ${num(player.constituency.seats, 0)} seggi` : ''}.</p>` : '';
  const outcome = last.winner ? `Vince ${label(last.winner)}` : `Nessuna maggioranza · primo ${label(last.largest)}`;
  return card({ fold: { id: 'nv-ultimo-voto', icon: 'ballot', start: 'closed' }, kicker: `ELEZIONI POLITICHE DEL ${shortDay(last.date).toUpperCase()} · RISULTATO SIMULATO`, title: `${outcome} · affluenza ${pct(last.turnout)}`, body: `${seatsBlock(last, 'camera', overview, colors)}${seatsBlock(last, 'senato', overview, colors)}${table([['name', 'Lista'], ['share', '%', 'num'], ['camera', 'Camera', 'num'], ['senato', 'Senato', 'num']], lists)}${own}<p class="sx-note">Voto ${last.model === 'geografia-2022' ? 'contato sulla mappa reale del 2022 (collegi, circoscrizioni e seggi)' : 'contato con il modello semplificato'}: percentuali, seggi e coalizioni sono della partita.</p>` });
}
function formationCard(overview, state) {
  const formation = overview.national.formation;
  if (!formation) return '';
  const current = FORMATION_ORDER.indexOf(formation.phase);
  const stepper = FORMATION_ORDER.map((phase, index) => `<li class="${formation.phase === 'fallita' ? (index <= Math.max(0, current) ? 'is-done' : '') : index < current ? 'is-done' : index === current ? 'is-current' : ''}"><span>${esc(crownText(overview.phases[phase] ?? phase, formOf(state)))}</span></li>`).join('');
  const TONE = { sostegno: 'good', esterno: 'good', opposizione: 'bad', astensione: 'warn', condizionato: 'warn' };
  const talks = (formation.consultations ?? []).length ? `<div class="nv-consultations" data-formation-consultations><h4>${crownText('Le consultazioni al Quirinale (simulazione)', formOf(state))}</h4><ul>${formation.consultations.map(item => `<li data-consultation="${esc(item.partyId)}" data-orientation="${esc(item.orientation)}">${badge(item.orientation === 'sostegno' ? 'Sostegno' : item.orientation === 'esterno' ? 'Sostegno esterno' : item.orientation === 'opposizione' ? 'Opposizione' : item.orientation === 'astensione' ? 'Astensione' : 'Condizione', TONE[item.orientation] ?? 'warn')} <span>${esc(item.text)}</span></li>`).join('')}</ul><small class="sx-note">Dichiarazioni di partiti simulati. ${crownText('Il Presidente della Repubblica', formOf(state))} non esprime preferenze personali: sente i partiti, verifica chi può avere la fiducia delle Camere e, se serve, conferisce un mandato esplorativo.</small></div>` : '';
  const steps = [...(formation.steps ?? [])].reverse().slice(0, 8).map(item => `<li><time>${esc(shortDay(item.date))}</time><span>${esc(item.text)}</span></li>`).join('');
  const government = state.parliament?.government;
  // The consent the secretary was asked for (coalition, outside support, refusal, no answer) and what the Government finally counts on.
  const CONSENT_TEXT = { pending: 'in attesa della tua risposta', coalizione: 'sei entrato nella coalizione di governo', esterno: 'dai un sostegno esterno, senza ministri', rifiutato: 'hai scelto l’opposizione', rinviato: 'nessun consenso: il partito resta fuori dalla maggioranza' };
  const consent = (formation.consentRequests ?? []).length ? `<ul class="nv-consent" data-formation-consent>${formation.consentRequests.map(item => `<li data-consent-status="${esc(item.status)}"><strong>Consenso del tuo partito</strong> · ${esc(CONSENT_TEXT[item.status] ?? item.status)}${item.majority ? ` (${esc(item.majority)})` : ''}</li>`).join('')}</ul>` : '';
  const status = formation.phase === 'fallita' ? badge('Camere sciolte', 'bad') : formation.phase === 'completata' ? badge('Governo in carica', 'good') : badge(crownText(overview.phases[formation.phase] ?? formation.phase, formOf(state)), 'warn');
  const chambers = state.parliament?.legislature?.reference === 'simulation' ? ['camera', 'senato'].map(chamber => `<div><h4>${chamber === 'camera' ? 'Camera' : 'Senato'} · gruppi</h4><p class="nv-groups">${(state.parliament.chambers?.[chamber]?.groups ?? []).map(group => `<span class="${group.groupId === state.parliament.player?.groupId ? 'is-player' : ''}">${esc(group.officialName)} <b>${num(group.simulatedSeats, 0)}</b></span>`).join('')}</p></div>`).join('') : '';
  return card({ fold: { id: 'nv-formazione', icon: 'dome', start: 'closed' }, kicker: `${formation.crisis ? 'CRISI DI GOVERNO' : 'DOPO IL VOTO'} · FORMAZIONE DEL GOVERNO · SIMULAZIONE`, title: government && formation.phase === 'completata' ? government.name : 'Verso il nuovo governo', action: status, body: `<ol class="nv-stepper">${stepper}</ol>${formation.majority ? `<p class="sx-note">Maggioranza: <b>${esc(formation.majority.label ?? 'nuova maggioranza')}</b> (${esc(formation.majority.partyIds.map(labelOf(overview, overview.national.lastPolitiche)).join(', '))}).</p>` : ''}${talks}<ol class="nv-log">${consent}${steps}</ol>${chambers ? `<div class="nv-chambers">${chambers}</div>` : ''}<div class="sx-actions"><button class="text-link" data-nav="governo">Palazzo Chigi ${arrow}</button><button class="text-link" data-nav="parlamento">Le nuove Camere ${arrow}</button></div>` });
}
function europeanCard(overview) {
  const last = overview.national.lastEuropee;
  if (!last) return '';
  const rows = last.national.filter(row => row.share >= 1 || row.isPlayer).map(row => `<li class="${row.isPlayer ? 'is-majority' : ''}"><span>${markOf(row.id, { label: row.label, overview })}<strong>${esc(row.label)}</strong><small>${pct(row.share)} · ${row.share >= last.threshold ? 'sopra la soglia' : 'sotto la soglia: nessun seggio'}${row.isPlayer ? ' · il tuo partito' : ''}</small></span><b>${num(row.seats, 0)}</b></li>`).join('');
  return card({ fold: { id: 'nv-europee', icon: 'globe', start: 'closed' }, kicker: `ELEZIONI EUROPEE DEL ${shortDay(last.date).toUpperCase()} · RISULTATO SIMULATO`, title: `${num(last.seats, 0)} seggi · affluenza ${pct(last.turnout)}`, body: `<ul class="nv-seats">${rows}</ul><p class="sx-note">Soglia nazionale del 4% (dato reale); riparto nazionale e circoscrizioni simulati.</p>` });
}
function historyCard(overview) {
  const votes = overview.national.votes ?? [];
  const log = (overview.national.history ?? []).slice(0, 12);
  if (!votes.length && !log.length) return '';
  const rows = votes.map(vote => `<li><time>${esc(shortDay(vote.date))}</time><span><b>${vote.type === 'europee' ? 'Europee' : 'Politiche'}</b> · ${esc(vote.type === 'europee' ? vote.lists.slice(0, 3).map(item => `${item.label} ${num(item.seats, 0)}`).join(' · ') : vote.winnerLabel ? `vince ${vote.winnerLabel}` : 'nessuna maggioranza')} · affluenza ${pct(vote.turnout)}</span></li>`).join('');
  // the comparison between general elections of this game: only the votes really held (never an invented series); with fewer than two, it says so
  const politiche = votes.filter(vote => vote.type === 'politiche').slice(0, 4);
  const playerId = overview.playerPartyId;
  const tracked = [...new Set([playerId, ...politiche.flatMap(vote => (vote.lists ?? []).slice(0, 3).map(item => item.id))].filter(Boolean))].slice(0, 5);
  const compare = politiche.length >= 2 ? `<div class="nv-compare" data-national-compare><h4>Confronto tra le politiche della partita</h4><div class="nv-compare-scroll"><table class="nv-compare-table"><thead><tr><th scope="col">Lista</th>${politiche.map(vote => `<th scope="col">${esc(shortDay(vote.date))}</th>`).join('')}</tr></thead><tbody>
    <tr><th scope="row">Affluenza</th>${politiche.map(vote => `<td>${pct(vote.turnout)}</td>`).join('')}</tr>
    ${tracked.map(id => { const name = politiche.flatMap(vote => vote.lists ?? []).find(item => item.id === id)?.label ?? id; return `<tr class="${id === playerId ? 'is-player' : ''}"><th scope="row">${markOf(id, { label: name, overview })}${esc(name)}</th>${politiche.map(vote => { const row = (vote.lists ?? []).find(item => item.id === id); return `<td>${row ? `${pct(row.share)}<small>${num(row.seats, 0)} seggi</small>` : '—'}</td>`; }).join('')}</tr>`; }).join('')}
    </tbody></table></div><p class="sx-note">Colonne dalla più recente; «—»: lista non tra le prime dodici di quel voto. Solo voti simulati di questa partita.</p></div>` : `<p class="sx-note" data-national-compare-none>Storico non disponibile: il confronto tra elezioni compare dopo almeno due elezioni politiche giocate in questa partita (nessuna serie inventata).</p>`;
  return card({ fold: { id: 'nv-storia', icon: 'book', start: 'closed' }, kicker: 'STORIA NAZIONALE DELLA PARTITA · SIMULAZIONE', title: votes.length ? `${num(votes.length, 0)} ${votes.length === 1 ? 'voto nazionale' : 'voti nazionali'}` : 'Ancora nessun voto nazionale', body: `${rows ? `<ol class="nv-log">${rows}</ol>` : ''}${compare}${log.length ? `<details class="nv-more"><summary>Cronaca del ciclo nazionale</summary><ol class="nv-log">${log.map(item => `<li><time>${esc(shortDay(item.date))}</time><span>${esc(item.text)}</span></li>`).join('')}</ol></details>` : ''}` });
}
function sourcesCard(overview) {
  const geography = overview.geography;
  const notes = overview.rules.notes.map(note => `<li>${esc(note)}</li>`).join('');
  const real = geography.loaded ? `<p>${badge('DATO REALE', 'good')} Mappa elettorale delle politiche del ${esc(day(geography.electionDate))}: ${num(geography.camera.collegi, 0)} collegi uninominali della Camera e ${num(geography.senato.collegi, 0)} del Senato, circoscrizioni, seggi e voti di lista. Fonte: <a href="${esc(geography.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(geography.sourceName)} ↗</a>${geography.mirror?.url ? ` · copia dei file ufficiali: <a href="${esc(geography.mirror.url)}" target="_blank" rel="noopener noreferrer">${esc(geography.mirror.name ?? 'mirror')} ↗</a>` : ''} · verificata il ${esc(day(geography.verifiedAt))}.</p>` : '<p class="sx-note">Mappa elettorale 2022 non ancora caricata.</p>';
  return card({ fold: { id: 'nv-fonti', icon: 'shield', start: 'closed' }, kicker: 'FONTI E REGOLE', title: 'Cosa è reale e cosa è simulato', body: `${real}<ul class="nv-notes">${notes}</ul>` });
}

// What the territory page needs to paint the lists of the last simulated vote: swatch, colour and label of every list.
export const territoryPaint = overview => ({ swatch, colorOf: id => palette(overview, overview.national.lastPolitiche).of(id), labelOf: labelOf(overview, overview.national.lastPolitiche) });
// ---------- the frame at the top ----------
// Every figure says what it is: a real fact, a simulated poll (with its day), a projection, or an official result of the game. Nothing here is computed for the page: each value is read where the game keeps it.
const KIND = { reale: ['Dato reale', 'is-real'], sondaggio: ['Sondaggio simulato', 'is-poll'], proiezione: ['Proiezione', 'is-projection'], risultato: ['Risultato della partita', 'is-result'], partita: ['Nella tua partita', ''] };
function frameCard(overview, state) {
  const { national, calendar, today, entries, projection, coalitions, forces, playerPartyId } = overview, politiche = entries.find(item => item.type === 'politiche'), campaign = national.campaign, formation = national.formation;
  const date = politiche?.electionDate ?? calendar.politiche.naturalEnd, days = Math.max(0, daysUntil(today, date)), weeks = Math.ceil(days / 7);
  const running = state.campaign?.status === 'active' && state.campaign.electionType === 'politiche';
  const forming = formation && !['completata', 'fallita'].includes(formation.phase);
  const phases = [['Prima della campagna', !campaign && !running && politiche?.status !== 'open'], ['Candidature', (politiche?.status === 'open' || (campaign && !campaign.fixed)) && !running], ['Campagna', running || Boolean(campaign?.fixed)], ['Dopo il voto', Boolean(forming)]];
  const at = forming ? 3 : Math.max(0, phases.findIndex(([, on]) => on));
  const stage = `<ol class="nv-phases" aria-label="Fase del ciclo nazionale">${phases.map(([label], index) => `<li class="${index < at ? 'is-done' : index === at ? 'is-now' : ''}"${index === at ? ' aria-current="step"' : ''}>${label}</li>`).join('')}</ol>`;
  const poll = state.world?.polls?.at(-1) ?? null, mine = poll?.results?.find(item => item.partyId === playerPartyId) ?? null, pollDay = poll?.date ?? poll?.publishedAt ?? null;
  const shares = coalitions.map(item => ({ item, share: item.partyIds.reduce((sum, id) => sum + (forces.forces.find(force => force.id === id)?.share ?? 0), 0) })).sort((a, b) => b.share - a.share), [first, second] = shares;
  const label = projection ? labelOf(overview, projection) : id => id, top = projection?.winner ?? projection?.largest ?? null;
  const seatsOf = chamber => { const data = projection?.[chamber]; const row = data ? data.coalitions.find(item => item.id === top) ?? data.parties.find(item => item.id === top) : null; return row ? `${num(row.seats, 0)}/${num(data.total, 0)}` : '—'; };
  const last = national.lastPolitiche;
  const tile = (name, value, note, kind, { tone = '', bar: level = null } = {}) => `<div class="nv-tile ${tone ? `tone-${tone}` : ''}"><small>${name}</small><strong>${value}</strong>${level === null ? '' : bar(level, tone)}<span>${note}</span><em class="${KIND[kind][1]}">${KIND[kind][0]}</em></div>`;
  return `<section class="nv-frame" data-national-frame aria-label="Le politiche in sintesi">
    <header><div><span class="section-kicker">${politiche?.early ? 'ELEZIONI POLITICHE ANTICIPATE' : 'PROSSIME ELEZIONI POLITICHE'}</span><h3>${esc(day(date))}</h3><p>${weeks === 0 ? 'Si vota questa settimana' : `<b>${num(weeks, 0)}</b> ${weeks === 1 ? 'settimana' : 'settimane'} al voto`}${politiche && politiche.windowOpensAt > today ? ` · candidature dal ${esc(shortDay(politiche.windowOpensAt))}` : politiche?.windowClosesAt >= today ? ` · candidature fino al ${esc(shortDay(politiche.windowClosesAt))}` : ''}</p></div>${stage}</header>
    <div class="nv-tiles">
      ${tile('Il tuo partito', mine ? pct(mine.share) : playerPartyId ? 'Non rilevato' : 'Nessun partito', mine ? `${mine.delta > 0 ? '+' : mine.delta < 0 ? '−' : '±'}${num(Math.abs(mine.delta ?? 0), 1)} punti · ${esc(pollDay ? shortDay(pollDay) : 'ultima rilevazione')}` : playerPartyId ? 'sotto le liste dell’ultimo sondaggio' : 'entra in un partito o fondane uno', poll?.source === 'real' ? 'reale' : 'sondaggio', { tone: mine?.delta > 0 ? 'good' : mine?.delta < 0 ? 'bad' : '' })}
      ${first ? tile('Coalizioni', `${pct(first.share)}${second ? ` <i>a</i> ${pct(second.share)}` : ''}`, `${esc(first.item.label)}${second ? ` avanti di ${num(first.share - second.share, 1)} su ${esc(second.item.label)}` : ''}${campaign?.fixed ? ' · liste depositate' : ' · intese non ancora chiuse'}`, 'sondaggio') : tile('Coalizioni', 'Nessuna', 'ogni forza corre da sola', 'partita')}
      ${projection ? tile('Seggi, se si votasse oggi', `${seatsOf('camera')} <i>e</i> ${seatsOf('senato')}`, `${esc(label(top))}, Camera e Senato · ${projection.winner ? 'maggioranza in entrambe' : 'nessuna maggioranza'}`, 'proiezione', { tone: projection.winner ? 'good' : 'warn' }) : tile('Seggi, se si votasse oggi', '—', 'servono i sondaggi della partita', 'proiezione')}
      ${last ? tile('Ultime politiche', last.winner ? esc(labelOf(overview, last)(last.winner)) : 'Nessuna maggioranza', `${esc(shortDay(last.date))} · affluenza ${pct(last.turnout)}`, 'risultato') : tile('Ultime politiche', '25 settembre 2022', 'nella partita non si è ancora votato', 'reale')}
      ${tile('La tua preparazione', `${num(state.game.prep, 0)}%`, state.game.prep >= 40 ? 'buona base per partire' : 'cresce con le attività sul territorio', 'partita', { bar: state.game.prep, tone: state.game.prep >= 40 ? 'good' : '' })}
      ${tile('Fondo elettorale', euro(state.game.finance?.electionFund ?? 0), 'accantonato finora per la campagna', 'partita')}
    </div></section>`;
}
// How the coalitions of today moved in the simulated polls of this career (their lists, added up, poll by poll); a chart only from the third poll.
function trendCard(overview, state) {
  const polls = (state.world?.polls ?? []).slice(-26), colors = palette(overview); if (polls.length < 3 || !overview.coalitions.length) return '';
  const values = ids => polls.map(poll => { const rows = (poll.results ?? []).filter(item => ids.includes(item.partyId)); return rows.length ? Math.round(rows.reduce((sum, item) => sum + item.share, 0) * 10) / 10 : null; });
  const series = overview.coalitions.slice(0, 3).map(item => ({ label: item.label, color: colors.of(item.id), values: values(item.partyIds), emphasis: item.partyIds.includes(overview.playerPartyId) }));
  const dayOf = poll => poll.date ?? poll.publishedAt ?? null, from = dayOf(polls[0]), to = dayOf(polls.at(-1));
  return card({ fold: { id: 'nv-andamento', icon: 'chart', start: 'open' }, kicker: 'ANDAMENTO · SONDAGGI SIMULATI', title: 'Le coalizioni di oggi, rilevazione dopo rilevazione', body: `${lineChart({ series, labels: polls.map(poll => dayOf(poll) ? formatDate(dayOf(poll), { day: 'numeric', month: 'short' }) : ''), unit: '%', height: 190, ariaLabel: 'Andamento delle coalizioni nei sondaggi simulati' })}<p class="sx-note">${polls.length} rilevazioni${from && to ? `, dal ${esc(shortDay(from))} al ${esc(shortDay(to))}` : ''}: somma dei partiti che oggi correrebbero insieme. Un sondaggio ha un margine di errore, non è un risultato.</p><button type="button" class="text-link" data-nav="sondaggi">Tutti i sondaggi ${arrow}</button>` });
}
const chapter = (title, body) => body.trim() ? `<section class="nv-chapter"><h3>${title}</h3>${body}</section>` : '';
export function renderNationalView(state, overview, { geography = null, view = null, map = null, logoFor = null, parties = [] } = {}) {
  if (!overview) return '<p class="sx-empty">Ciclo nazionale non disponibile.</p>';
  MARKS = { logoFor: typeof logoFor === 'function' ? logoFor : () => null, byId: new Map([...(parties ?? []), ...(state?.world?.parties ?? [])].filter(item => item?.id).map(item => [item.id, item])) };
  const formationActive = overview.national.formation && !['completata'].includes(overview.national.formation.phase);
  const standing = overview.national.lastPolitiche;
  return `<div class="national-view">
    ${frameCard(overview, state)}
    ${formationActive ? formationCard(overview, state) : ''}
    ${chapter('Quadro nazionale e sondaggi', `<div class="sx-grid two">${coalitionsCard(overview)}${trendCard(overview, state)}</div>${campaignLineCard(overview, state)}`)}
    ${chapter('Camera e Senato', projectionCard(overview))}
    ${chapter('Collegi e territori', `${homeCard(overview)}${contestedCard(overview, geography)}${geoMapCard(overview, geography, view, map)}${mapCard(overview, geography, view, map?.group === 'partiti' ? 'partiti' : 'schieramenti', map?.party ?? '')}`)}
    ${chapter('Calendario e tappe', calendarCard(overview))}
    ${chapter('Risultati e storia', `${lastVoteCard(overview, state)}${standing ? territoryResultsCard({ overview, state, last: standing, geography, terr: map?.terr ?? '', municipalities: map?.municipalities ?? [], swatch, colorOf: id => palette(overview, standing).of(id), labelOf: labelOf(overview, standing) }) : ''}${!formationActive ? formationCard(overview, state) : ''}<div class="sx-grid two">${europeanCard(overview)}${historyCard(overview)}</div>${sourcesCard(overview)}`)}
  </div>`;
}
