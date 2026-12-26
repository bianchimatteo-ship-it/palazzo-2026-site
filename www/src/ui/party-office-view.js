// The working pages of the party: the numbers of the organisation with their direction, the studio of the membership card, the operations of the secretariat (meetings, tasks, deadlines, history). It draws what
// core/party-office.js decides: every figure is read from the career, every button calls a command of the store and says before what it costs and what it does.
import { cardPreview, cardOf, officeOf, CARD_COLORS, CARD_GROUPS, CARD_INKS } from '../core/party-office.js?v=20261226-3';
import { TASK_BY_ID } from '../data/simulation/party-office-rules.js?v=20261226-3';
import { POSITIONS } from '../core/people-engine.js?v=20261226-3';
import { officialsOf } from '../core/party-roles.js?v=20261226-3';
import { activeCampaigns } from '../core/membership-ops.js?v=20261226-3';
import { CAMPAIGN_BY_ID } from '../data/simulation/membership-campaigns.js?v=20261226-3';
import { partyOp } from '../data/simulation/party-ops-rules.js?v=20261226-3';
import { ITALIAN_REGIONS } from '../data/regions.js?v=20261226-3';
import { PROMISE_SETTLED, promisesOf } from '../core/program-engine.js?v=20261226-3';
import { partyIdentity } from './party-identity.js?v=20261226-3';
import { lineChart, sparkline } from './charts.js?v=20261226-3';
import { glyph } from './visuals.js?v=20261226-3';
import { arrow, esc, euro, num, foldTools, phoneFold, signed } from './sections-kit.js?v=20261226-3';

const weeksText = count => `${count} ${count === 1 ? 'settimana' : 'settimane'}`;
const costText = (cost = {}) => [cost.ap ? `${cost.ap} ${cost.ap === 1 ? 'giorno' : 'giorni'}` : '', cost.capital ? `${cost.capital} capitale` : '', cost.treasury ? `${euro(cost.treasury)} dalla tesoreria` : ''].filter(Boolean).join(' · ') || 'nessun costo';
const chanceTone = value => value >= 0.6 ? 'good' : value >= 0.4 ? 'warn' : 'bad';

// ---------- the numbers of the organisation ----------
function running(state) {
  const { game } = state, org = game.party.org, week = game.week.index;
  return [
    ...activeCampaigns(org, week).map(item => ({ icon: 'users', label: CAMPAIGN_BY_ID[item.id]?.label ?? item.id, kind: 'Tesseramento', left: item.untilWeek - week + 1 })),
    ...(org.treasury?.ops ?? []).filter(item => item.status === 'in-corso' && item.dueWeek >= week).map(item => ({ icon: 'res:treasury', label: partyOp(item.opId)?.label ?? 'Operazione della tesoreria', kind: 'Tesoreria', left: item.dueWeek - week })),
    ...officeOf(org).tasks.map(item => ({ icon: TASK_BY_ID[item.id].icon, label: TASK_BY_ID[item.id].label, kind: item.name === 'Tu' ? 'Incarico tuo' : `Incarico di ${item.name}`, left: item.dueWeek - week }))
  ].sort((a, b) => a.left - b.left);
}
export function renderOrgDashboard(state) {
  const { game } = state, party = game.party, org = party.org, weekly = org.membership?.weekly ?? null;
  const history = (org.membersHistory ?? []).slice(-26), full = history.filter(item => Number.isFinite(item.joins)), last = history.at(-1), prior = history.at(-2);
  const tile = (tone, icon, label, value, delta, note, series) => `<article class="fd-tile is-${tone}"><header>${glyph(icon, 18)}<small>${label}</small></header><strong>${value}</strong><p class="fd-delta ${delta > 0 ? 'is-good' : delta < 0 ? 'is-bad' : ''}">${delta ? `<b>${delta > 0 ? '▲' : '▼'} ${signed(delta, 0)}</b> ` : ''}<span>${note}</span></p>${series.length > 1 ? sparkline(series, { iscritti: '#C4A66A', tessere: '#7fd0a5', nuovi: '#7fd0a5', entrate: '#C4A66A' }[tone]) : ''}</article>`;
  const lastTwo = key => full.length > 1 ? full.at(-1)[key] - full.at(-2)[key] : 0;
  const payers = weekly?.payers ?? 0, month = full.slice(-4), monthJoins = month.reduce((sum, item) => sum + item.joins, 0);
  const tiles = `<div class="fd-tiles">
    ${tile('iscritti', 'users', 'Iscritti', num(org.members, 0), prior ? org.members - prior.members : 0, prior ? 'sulla settimana prima' : 'prima settimana', history.map(item => item.members))}
    ${tile('tessere', 'shield', 'Tessere in regola', num(payers, 0), lastTwo('payers'), weekly ? `${num(org.members ? payers / org.members * 100 : 0, 0)}% ha versato la quota` : 'dalla prima chiusura', full.map(item => item.payers))}
    ${tile('nuovi', 'trendUp', 'Nuovi tesserati', num(weekly?.joins ?? 0, 0), lastTwo('joins'), month.length > 1 ? `${num(monthJoins, 0)} nelle ultime ${month.length} settimane` : `${num(weekly?.leaves ?? 0, 0)} abbandoni`, full.map(item => item.joins))}
    ${tile('entrate', 'money', 'Entrate dalle tessere', euro(weekly?.income ?? 0), lastTwo('fees'), 'nell’ultima settimana', full.map(item => item.fees))}</div>`;
  const here = new Map(org.sections.map(item => [item.region, item])), covered = ITALIAN_REGIONS.filter(region => here.has(region)).length;
  const presence = `<ul class="od-regions" aria-label="Presenza nelle regioni">${ITALIAN_REGIONS.map(region => { const section = here.get(region); return `<li class="${!section ? 'is-off' : section.vitality >= 60 ? 'is-live' : section.vitality < 40 ? 'is-weak' : 'is-mid'}" title="${esc(section ? `${region}: ${num(section.members, 0)} iscritti, vitalità ${Math.round(section.vitality)}` : `${region}: nessuna sezione`)}"><span>${esc(region)}</span><b>${section ? num(section.members, 0) : '—'}</b></li>`; }).join('')}</ul><p class="od-key"><span class="is-live">viva</span><span class="is-mid">in affanno</span><span class="is-weak">spenta</span><span class="is-off">assente</span></p>`;
  const committees = (org.committees ?? []).filter(item => item.status !== 'dissoluzione'), troubled = committees.filter(item => ['crisi', 'perdita-controllo'].includes(item.status)).length;
  const posts = POSITIONS.filter(item => game.appointments?.[item.id]).length, officials = Object.values(officialsOf(org)).filter(Boolean).length, currents = [...(party.currents ?? [])].sort((a, b) => b.strength - a.strength);
  const alive = org.sections.filter(item => item.vitality >= 60).length, works = running(state), requests = (party.life?.requests ?? []).filter(item => ['aperta', 'trattativa'].includes(item.stage)).length;
  const cell = (icon, label, value, note, target, tone = '') => `<button type="button" class="od-cell ${tone}" ${target}>${glyph(icon, 18)}<span><small>${label}</small><strong>${value}</strong><em>${note}</em></span></button>`;
  const tab = id => `data-section-tab="partito" data-section-tab-value="${id}"`;
  const cells = `<div class="od-cells">
    ${cell('pin', 'Sezioni', `${alive}/${org.sections.length}`, 'vive oggi', tab('territorio'), alive * 2 < org.sections.length ? 'is-warn' : '')}
    ${cell('map', 'Comitati', num(committees.length, 0), troubled ? `${troubled} in difficoltà` : committees.length ? 'nessuno in crisi' : 'ancora nessuno', tab('territorio'), troubled ? 'is-bad' : '')}
    ${cell('star', 'Responsabili', num(officials, 0), 'nominati nelle sezioni', 'data-org-tab="dirigenti"')}
    ${cell('briefcase', 'Incarichi nazionali', `${posts}/${POSITIONS.length}`, posts < POSITIONS.length ? `${POSITIONS.length - posts} da assegnare` : 'tutti coperti', 'data-nav="persone"', posts < 4 ? 'is-warn' : '')}
    ${cell('split', 'Correnti', num(currents.length, 0), currents[0] ? `${esc(currents[0].label)} al ${num(currents[0].strength, 0)}%` : 'nessuna area organizzata', tab('ruoli'))}
    ${cell('crown', 'Organi', org.founder ? 'Fondatore' : weeksText(Math.max(0, org.congress.nextWeek - game.week.index)), org.founder ? 'nessun congresso ordinario' : 'al prossimo congresso', 'data-org-tab="congresso"')}
    ${cell('link', 'Richieste interne', num(requests, 0), requests ? 'aspettano una risposta' : 'nessuna in attesa', tab('vita'), requests ? 'is-warn' : '')}
    ${cell('clock', 'Attività in corso', num(works.length, 0), works[0] ? `la prima finisce tra ${weeksText(Math.max(0, works[0].left))}` : 'nessuna', tab(tabsHaveDesk(state) ? 'segreteria' : 'organizzazione'))}</div>`;
  const flow = full.length > 1 ? lineChart({ series: [{ label: 'Adesioni', color: '#7fd0a5', values: full.map(item => item.joins), emphasis: true }, { label: 'Abbandoni', color: '#e58d7d', values: full.map(item => item.leaves) }], labels: full.map(item => `S${item.week}`), tips: full.map(item => `Settimana ${item.week}`), digits: 0, min: 0, height: 190, ariaLabel: 'Adesioni e abbandoni per settimana' }) : '<p class="quiet-copy">Adesioni e abbandoni si confrontano dalla seconda settimana.</p>';
  return `<div class="od" data-org-dashboard>${tiles}<div class="fd-more od-more"><section>${phoneFold('org-flusso', { title: 'Chi entra e chi esce', hint: weekly ? `${num(weekly.joins, 0)} adesioni e ${num(weekly.leaves, 0)} abbandoni nell’ultima settimana` : 'dalla prima chiusura', icon: 'users', lead: '<h3>Chi entra e chi esce</h3>' }, flow)}</section><section>${phoneFold('org-presenza', { title: 'Presenza nel Paese', hint: `${covered === 1 ? 'una regione' : `${covered} regioni`} su ${ITALIAN_REGIONS.length}`, icon: 'map', lead: `<h3>Presenza nel Paese: ${covered === 1 ? 'una regione' : `${covered} regioni`} su ${ITALIAN_REGIONS.length}</h3>` }, presence)}</section></div>${phoneFold('org-numeri', { title: 'Sezioni, comitati e incarichi', hint: troubled ? `${troubled} ${troubled === 1 ? 'comitato' : 'comitati'} in difficoltà` : `${posts} incarichi nazionali su ${POSITIONS.length}`, icon: 'briefcase', start: troubled ? 'open' : 'closed' }, cells)}
    ${works.length ? `<ul class="od-works" aria-label="Attività in corso">${works.map(item => `<li>${glyph(item.icon, 16)}<span><strong>${esc(item.label)}</strong><small>${esc(item.kind)}</small></span><b>${item.left > 0 ? `tra ${weeksText(item.left)}` : 'si chiude ora'}</b></li>`).join('')}</ul>` : ''}</div>`;
}
const tabsHaveDesk = state => state.game.party.affiliation === 'founder' || (state.game.party.rank ?? 0) >= 5;

// ---------- the membership card ----------
const hashOf = text => [...String(text)].reduce((n, char) => (Math.imul(n, 31) + char.charCodeAt(0)) >>> 0, 2166136261);
const initialsOf = text => String(text ?? '').split(/\s+/).map(word => word[0] ?? '').join('').slice(0, 3).toUpperCase();
// The card itself, drawn: the same drawing in the studio, in the profile of the party and (small) wherever it is shown.
export function cardSvg(design, { color, party = '', abbreviation = '', logo = null, holder = 'Nome e cognome', place = '', year = '', number = 1, edition = 1, congress = '' } = {}) {
  const ink = design.ink, tall = design.model === 'verticale', phone = design.model === 'digitale', book = design.model === 'libretto';
  const W = tall ? 230 : 360, H = tall ? 350 : 224, id = `tc${hashOf(JSON.stringify([design, color, holder, tall])).toString(36)}`, r = phone ? 26 : book ? 6 : 14;
  const heading = { tessera: 'TESSERA DI ISCRIZIONE', carta: 'CARTA DEGLI ISCRITTI', aderente: 'IO CI SONO' }[design.heading];
  const mark = (x, y, size, opacity = 1) => logo ? `<image href="${esc(logo)}" x="${x}" y="${y}" width="${size}" height="${size}" opacity="${opacity}" preserveAspectRatio="xMidYMid meet"/>` : `<g opacity="${opacity}"><circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size / 2}" fill="${ink}" fill-opacity=".16" stroke="${ink}" stroke-width="2"/><text x="${x + size / 2}" y="${y + size / 2 + size * 0.12}" text-anchor="middle" font-size="${size * 0.34}" font-weight="800" fill="${ink}">${esc(abbreviation.slice(0, 4) || initialsOf(party))}</text></g>`;
  const big = design.symbol === 'grande', water = design.symbol === 'filigrana';
  const symbol = water ? mark(tall ? 25 : W - 214, tall ? 90 : 12, tall ? 180 : 200, 0.17) : tall ? mark(big ? 55 : 20, big ? 58 : 20, big ? 120 : 44) : mark(big ? W - 150 : W - 66, big ? 44 : 18, big ? 130 : 46);
  const style = design.style === 'giovane' ? `<path d="M${W * 0.52} 0H${W}V${H}H${W * 0.3}z" fill="${ink}" fill-opacity=".09"/><path d="M${W * 0.62} 0h16L${W * 0.4 + 16} ${H}h-16z" fill="${ink}" fill-opacity=".2"/>`
    : design.style === 'popolare' ? `<rect y="${H - 58}" width="${W}" height="58" fill="${ink}" fill-opacity=".14"/><circle cx="${W}" cy="0" r="${W * 0.34}" fill="${ink}" fill-opacity=".08"/>`
    : design.style === 'militante' ? `<rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="${Math.max(2, r - 4)}" fill="none" stroke="${ink}" stroke-width="5" stroke-opacity=".75"/>`
    : `<rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="${Math.max(2, r - 5)}" fill="none" stroke="${ink}" stroke-opacity=".32"/>`;
  const decor = design.decor === 'tricolore' ? `<g>${['#2f8f5b', '#f6f3ea', '#c8372d'].map((c, i) => `<rect x="${i * W / 3}" y="${H - 7}" width="${W / 3 + 1}" height="7" fill="${c}"/>`).join('')}</g>`
    : design.decor === 'trama' ? `<g fill="none" stroke="${ink}" stroke-opacity=".13">${Array.from({ length: 13 }, (_, i) => `<path d="M0 ${i * H / 12}q${W / 8} ${i % 2 ? 22 : -22} ${W / 4} 0t${W / 4} 0t${W / 4} 0t${W / 4} 0"/>`).join('')}</g>`
    : design.decor === 'territorio' ? `<path d="M0 ${H - 34}q${W * 0.12} -26 ${W * 0.24} -8t${W * 0.2} -6l8-16h10l2 12h12v-20h12v22q${W * 0.2} -20 ${W * 0.42} 6V${H}H0z" fill="${ink}" fill-opacity=".15"/>` : '';
  const left = tall ? 20 : 24, base = tall ? (big ? 214 : 152) : 78, wide = big && !tall ? 15 : 19;
  const memory = design.memory === 'anno' ? `<text x="${W - 22}" y="${H - 22}" text-anchor="end" font-size="${tall ? 30 : 34}" font-weight="800" fill="${ink}" fill-opacity=".34">${esc(year)}</text>` : design.memory === 'fondatori' ? `<text x="${W - 22}" y="${H - 24}" text-anchor="end" font-size="13" font-weight="700" fill="${ink}">N. ${String(number).padStart(6, '0')}</text>` : design.memory === 'congresso' ? `<text x="${W - 22}" y="${H - 24}" text-anchor="end" font-size="11" fill="${ink}">Congresso ${esc(congress || year)}</text>` : '';
  const code = phone ? `<g fill="${ink}" transform="translate(${W - 62} ${H - 62})">${Array.from({ length: 36 }, (_, i) => (hashOf(`${holder}${i}`) >> 3) % 5 < 3 ? `<rect x="${i % 6 * 7}" y="${Math.floor(i / 6) * 7}" width="6" height="6"/>` : '').join('')}</g>` : '';
  const fold = book ? `<path d="M${W / 2} 0V${H}" stroke="${ink}" stroke-opacity=".35" stroke-dasharray="3 4"/><g fill="none" stroke="${ink}" stroke-opacity=".5">${Array.from({ length: 4 }, (_, i) => `<rect x="${24 + i * 34}" y="${H - 50}" width="28" height="28" rx="3"/>`).join('')}</g>` : '';
  const hole = tall ? `<rect x="${W / 2 - 22}" y="9" width="44" height="9" rx="4.5" fill="#000" fill-opacity=".45"/>` : '';
  const name = party.length > 30 ? `${party.slice(0, 29).trimEnd()}…` : party, who = holder.length > 24 ? `${holder.slice(0, 23).trimEnd()}…` : holder;
  return `<svg class="tc-svg${tall ? ' is-tall' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`Tessera di ${party} intestata a ${holder}`)}"><defs><clipPath id="${id}"><rect width="${W}" height="${H}" rx="${r}"/></clipPath></defs><g clip-path="url(#${id})" font-family="Manrope, Arial, sans-serif"><rect width="${W}" height="${H}" fill="${esc(color)}"/>${style}${design.decor === 'trama' ? decor : ''}${symbol}${design.decor !== 'trama' ? decor : ''}${fold}${hole}
    <text x="${left}" y="${tall ? (big ? base - 18 : 100) : 38}" font-size="${tall ? 10 : 11}" font-weight="700" letter-spacing="1.2" fill="${ink}" fill-opacity=".85">${heading}</text>
    <text x="${left}" y="${tall ? base + 4 : 60}" font-size="${tall ? 14 : 15}" font-weight="800" fill="${ink}">${esc(tall && name.length > 24 ? `${name.slice(0, 23)}…` : name)}</text>
    <text x="${left}" y="${base + (tall ? 44 : 40)}" font-size="${wide}" font-weight="800" fill="${ink}">${esc(who)}</text>
    <text x="${left}" y="${base + (tall ? 62 : 58)}" font-size="12" fill="${ink}" fill-opacity=".85">${esc(place)}</text>
    ${book ? '' : `<text x="${left}" y="${H - 24}" font-size="11" fill="${ink}" fill-opacity=".85">Anno ${esc(year)} · ed. ${edition}</text>`}${phone ? code : memory}</g></svg>`;
}
function cardFacts(state, record, logoFor) {
  const { game } = state, party = game.party, player = state.dataset.politicians.find(item => item.id === state.career.playerId), force = state.world?.parties?.find(item => item.isPlayer) ?? null;
  const identity = partyIdentity({ party: { id: party.partyId, color: party.color ?? null }, force });
  const year = String(state.clock.currentDate).slice(0, 4), last = party.org.congress?.lastWeek;
  return { partyColor: identity.colors?.primary ?? identity.accent ?? party.color, party: record?.officialName ?? record?.name ?? party.label, abbreviation: record?.abbreviation ?? party.label, logo: record ? logoFor?.(record) ?? null : null, holder: player?.displayName ?? 'Nome e cognome', place: [game.place?.municipality, game.place?.region].filter(Boolean).join(', '), year, number: 1 + hashOf(player?.id ?? '') % Math.max(20, party.org.members), congress: Number.isFinite(last) ? `settimana ${last}` : year };
}
const draftOf = (filters, design) => Object.fromEntries([...CARD_GROUPS.map(group => [group.id, filters[`tessera-${group.id}`] ?? design[group.id]]), ['color', filters['tessera-color'] === 'partito' ? null : filters['tessera-color'] ?? design.color], ['ink', filters['tessera-ink'] ?? design.ink]]);
const effectRow = (label, value, note) => `<li class="${value > 0 ? 'is-up' : value < 0 ? 'is-down' : ''}"><span>${label}</span><b>${value ? `${signed(Math.round(value * 1000) / 10, 1)}%` : 'nessun effetto'}</b><small>${note}</small></li>`;
export function renderCardStudio(state, { filters = {}, record = null, logoFor = null, canDecide = false } = {}) {
  const { game } = state, party = game.party, org = party.org, week = game.week.index, facts = cardFacts(state, record, logoFor);
  const inUse = org.card ?? null, asked = draftOf(filters, cardOf(org)), preview = cardPreview({ ...party, color: facts.partyColor }, asked, { week });
  const draw = (design, edition) => cardSvg(design, { ...facts, color: design.color ?? facts.partyColor, edition });
  const swatch = (key, value, color, label, on) => `<button type="button" class="tc-swatch${on ? ' is-on' : ''}" style="--sw:${esc(color)}" data-view-filter="tessera-${key}" data-view-filter-value="${esc(value)}" aria-pressed="${on}" aria-label="${esc(label)}" title="${esc(label)}"></button>`;
  const colors = `<fieldset class="tc-group"><legend>Colore</legend><div class="tc-swatches">${swatch('color', 'partito', facts.partyColor, 'Il colore del partito', preview.design.color === null)}${CARD_COLORS.map(color => swatch('color', color, color, `Colore della tessera: ${color}`, preview.design.color === color)).join('')}</div></fieldset>
    <fieldset class="tc-group"><legend>Colore del testo</legend><div class="tc-swatches">${CARD_INKS.map(color => swatch('ink', color, color, `Colore delle parole: ${color}`, preview.design.ink === color)).join('')}</div></fieldset>`;
  const groups = CARD_GROUPS.map(group => `<fieldset class="tc-group"><legend>${group.label}</legend><div class="tc-options">${group.options.map(item => { const on = preview.design[group.id] === item.id; return `<button type="button" class="tc-option${on ? ' is-on' : ''}" data-view-filter="tessera-${group.id}" data-view-filter-value="${item.id}" aria-pressed="${on}"><strong>${item.label}</strong><small>${item.detail}</small></button>`; }).join('')}</div></fieldset>`).join('');
  const blocked = canDecide ? preview.blocked : 'La tessera la decide la direzione nazionale: tu non ne fai parte.';
  return `<section class="tc" data-card-studio>
    <div class="tc-show"><figure class="tc-figure is-${preview.design.model}">${draw(preview.design, (inUse?.edition ?? 0) + 1)}<figcaption>${inUse ? 'La nuova tessera, prima di stamparla' : 'La prima tessera del partito, prima di stamparla'}</figcaption></figure>
      <div class="tc-verdict"><h3>Che cosa cambia</h3><ul class="tc-effects">${effectRow('Nuove adesioni', preview.effects.join, `all’inizio, poi si riduce in ${preview.weeks.novelty} settimane`)}${effectRow('Abbandoni', -preview.effects.stay, 'finché resta questa tessera')}${effectRow('Resa delle campagne di tesseramento', preview.effects.known, 'finché si riconosce')}${preview.notoriety ? `<li class="is-up"><span>Notorietà</span><b>+${num(preview.notoriety, 2)}</b><small>a settimana, per ${preview.weeks.known} settimane</small></li>` : ''}</ul>
        ${preview.reasons.length ? `<ul class="tc-reasons">${preview.reasons.map(([tone, text]) => `<li class="is-${tone}">${esc(text)}</li>`).join('')}</ul>` : ''}
        <p class="tc-cost"><span>Stampa e spedizione</span><strong>${euro(preview.cost)}</strong><small>dalla tesoreria, che ha ${euro(org.treasury.balance)}</small></p>
        <button type="button" class="primary-button" data-office="card" data-office-value="${esc(JSON.stringify(preview.design))}" ${blocked ? 'disabled' : ''}>Stampa la nuova tessera</button>${blocked ? `<p class="tc-why" role="status">${esc(blocked)}</p>` : ''}</div></div>
    <div class="tc-choices">${colors}${groups}</div>
    ${inUse ? `<div class="tc-now"><figure>${draw(cardOf(org), inUse.edition)}</figure><div><h3>La tessera in uso</h3><p>Edizione ${inUse.edition}, dalla settimana ${inUse.week}: ${num(inUse.printed, 0)} copie, ${euro(inUse.cost)}. Oggi porta ${inUse.effects.join ? `${signed(Math.round(inUse.effects.join * 1000) / 10, 1)}% di adesioni` : 'nessuna adesione in più'} e ${inUse.effects.stay ? `${signed(-Math.round(inUse.effects.stay * 1000) / 10, 1)}% di abbandoni` : 'nessun effetto sugli abbandoni'}.</p></div></div>` : '<p class="sx-note">Finora il partito usa un modello senza personalizzazione: non aiuta e non danneggia.</p>'}
    <p class="sx-note">La tessera è una simulazione di gioco: non è un documento e non riproduce la tessera di nessun partito reale.</p></section>`;
}

// ---------- the operations of the secretariat ----------
function deadlines(state) {
  const { game } = state, party = game.party, org = party.org, week = game.week.index, today = state.clock.currentDate, out = [];
  const add = (weeks, icon, title, note, go, label) => { if (weeks >= 0) out.push({ weeks, icon, title, note, go, label }); };
  const weeksTo = date => Math.round((Date.parse(date) - Date.parse(today)) / 604800000), tab = (page, id) => `data-section-tab="${page}" data-section-tab-value="${id}"`;
  if (!org.founder) add(org.congress.nextWeek - week, 'crown', 'Congresso ordinario', 'si vota la guida del partito', tab('partito', 'vita'), 'Preparalo');
  for (const item of (party.life?.requests ?? []).filter(entry => ['aperta', 'trattativa'].includes(entry.stage))) add(item.dueWeek - week, 'link', item.title, 'una parte del partito aspetta la tua risposta', tab('partito', 'vita'), 'Rispondi');
  for (const item of (party.life?.pacts ?? []).filter(entry => entry.status === 'attivo')) add(item.until - week, 'scales', item.title, 'l’intesa scade', tab('partito', 'vita'), 'Apri l’intesa');
  for (const item of officeOf(org).tasks) add(item.dueWeek - week, TASK_BY_ID[item.id].icon, TASK_BY_ID[item.id].label, item.name === 'Tu' ? 'te ne occupi tu' : `se ne occupa ${item.name}`, '', '');
  for (const item of promisesOf(game).filter(entry => !PROMISE_SETTLED.includes(entry.status))) add(Math.max(0, item.dueWeek - week), 'target', `Promessa su ${item.label.toLowerCase()}`, `avanzamento ${num(item.progress ?? 0, 0)}%`, tab('elezioni', 'programma'), 'Portala avanti');
  for (const item of (game.elections ?? []).filter(entry => ['upcoming', 'open'].includes(entry.status))) { const opens = weeksTo(item.windowOpensAt), closes = weeksTo(item.windowClosesAt); if (closes >= 0) add(Math.max(0, opens), 'ballot', `Candidature: ${item.label}`, opens > 0 ? 'si aprono le liste' : 'le liste sono aperte', tab('elezioni', 'candidatura'), 'Prepara le liste'); }
  return out.sort((a, b) => a.weeks - b.weeks).slice(0, 7);
}
export function renderOperations(state, view) {
  if (!view) return '';
  const { game } = state, party = game.party, org = party.org, week = view.week, tasks = view.office.tasks;
  const due = deadlines(state), soon = due.filter(item => item.weeks <= 4).length;
  const soonText = soon ? `${soon} entro un mese` : due[0] ? `nulla di urgente, la prima tra ${weeksText(due[0].weeks)}` : 'nulla di urgente';
  const block = (id, icon, title, hint, body, { start = 'closed', wide = start, className = '', action = '' } = {}) => `<section class="so-block ${className}">${phoneFold(`segreteria-${id}`, { title, hint, icon, start, wide, lead: `<header><h3>${glyph(icon, 18)} ${title}</h3>${action || `<small>${hint}</small>`}</header>` }, body)}</section>`;
  const agenda = block('scadenze', 'clock', 'Scadenze', soonText, `${due.length ? `<ol>${due.map(item => `<li class="${item.weeks <= 2 ? 'is-hot' : item.weeks <= 6 ? 'is-near' : ''}"><b>${item.weeks === 0 ? 'ora' : `${item.weeks} sett.`}</b>${glyph(item.icon, 16)}<span><strong>${esc(item.title)}</strong><small>${esc(item.note)}</small></span>${item.go ? `<button type="button" class="text-link" ${item.go}>${item.label} ${arrow}</button>` : ''}</li>`).join('')}</ol>` : '<p class="sx-empty">Nessuna scadenza nei prossimi mesi.</p>'}`, { start: soon ? 'open' : 'closed', className: 'so-agenda' });
  const nextMeeting = view.office.meetings[0], yieldNow = view.meetings[0]?.yield ?? 1, shared = view.meetings.length && view.meetings.every(item => item.blocked && item.blocked === view.meetings[0].blocked) ? view.meetings[0].blocked : null;
  const meetings = block('riunione', 'users', 'Riunione della segreteria', nextMeeting ? `l’ultima alla settimana ${nextMeeting.week}` : 'non si è ancora riunita', `<p class="so-lead">Scegli l’ordine del giorno. Con ${view.meetings[0]?.filled ?? 0} responsabili nominati e la coesione a ${num(org.cohesion, 0)}, una riunione rende il ${num(yieldNow * 100, 0)}%.</p>${shared ? `<p class="so-wait" role="status">${glyph('clock', 16)} ${esc(shared)}</p>` : ''}
    <div class="so-cards${shared ? ' is-waiting' : ''}">${view.meetings.map(item => `<article class="so-card${item.ok ? '' : ' is-closed'}"><header>${glyph(item.spec.icon, 18)}<strong>${item.spec.label}</strong></header><p>${item.spec.detail}</p><ul>${item.spec.gives.map(text => `<li>${text}</li>`).join('')}</ul><footer><small>${costText(item.spec.cost)}</small><button type="button" class="secondary-button" data-office="meeting" data-office-value="${item.id}" ${item.ok ? '' : 'disabled'}>Riunisci</button></footer>${item.ok || shared ? '' : `<em>${esc(item.blocked)}</em>`}</article>`).join('')}</div>`, { className: 'so-wide', wide: shared ? 'closed' : 'open' });
  const runningTasks = tasks.length ? `<ul class="so-running">${tasks.map(task => { const spec = TASK_BY_ID[task.id], span = Math.max(1, task.dueWeek - task.startWeek), done = Math.min(100, Math.round((week - task.startWeek) / span * 100)), gone = task.postId !== 'segretario' && game.appointments?.[task.postId]?.name !== task.name, odds = gone ? task.chance * 0.5 : task.chance; return `<li>${glyph(spec.icon, 20)}<div><strong>${spec.label}</strong><small>${task.name === 'Tu' ? 'Te ne occupi tu' : esc(task.name)} · esito tra ${weeksText(Math.max(0, task.dueWeek - week))}</small>${gone ? '<small class="so-gone">Non ha più l’incarico: probabilità dimezzate. Puoi ritirarlo e affidarlo ad altri.</small>' : ''}<i class="so-bar"><i style="width:${Math.max(4, done)}%"></i></i></div><span class="so-odds tone-${chanceTone(odds)}"><b>${Math.round(odds * 100)}%</b><small>di riuscita</small></span><span class="so-acts"><button type="button" class="secondary-button" data-office="push" data-office-value="${task.id}" ${task.pushed ? 'disabled' : ''}>${task.pushed ? 'Sollecitato' : 'Sollecita (1 capitale)'}</button><button type="button" class="ghost-button" data-office="drop" data-office-value="${task.id}">Ritira</button></span></li>`; }).join('')}</ul>` : '<p class="sx-empty">Nessun incarico in corso: affidane uno qui sotto.</p>';
  const assign = view.tasks.filter(item => !tasks.some(task => task.id === item.id)).map(item => {
    const people = [...item.officers.filter(officer => !officer.busy).map(officer => officer.postId), 'segretario'].map(postId => view.preview(item.id, postId)).filter(entry => entry?.officer && !entry.officer.busy);
    const first = people[0], blocked = people.length ? first.blocked : 'Tutti hanno già un incarico.';
    return `<li class="${blocked ? 'is-closed' : ''}">${glyph(item.icon, 18)}<div><strong>${item.label}</strong><small>${item.detail} Porta: ${item.gives}. ${costText(item.cost)}, ${weeksText(item.weeks)}.</small>${blocked ? `<em>${esc(blocked)}</em>` : ''}</div><label><span>Chi se ne occupa</span><select data-office-who="${item.id}" ${blocked ? 'disabled' : ''}>${people.map(entry => `<option value="${esc(entry.officer.postId)}">${entry.officer.name === 'Tu' ? 'Tu, in prima persona' : esc(entry.officer.name)}: ${Math.round(entry.chance * 100)}%</option>`).join('')}</select></label><button type="button" class="secondary-button" data-office="task" data-office-value="${item.id}" ${blocked ? 'disabled' : ''}>Affida</button></li>`;
  }).join('');
  const posts = POSITIONS.map(item => { const holder = game.appointments?.[item.id]; return `<li class="${holder ? '' : 'is-empty'}"><small>${item.label}</small><strong>${holder ? esc(holder.name) : 'Vacante'}</strong>${holder ? `<span class="so-fit tone-${holder.fit >= 60 ? 'good' : holder.fit >= 45 ? 'warn' : 'bad'}">${holder.fit}</span>` : ''}</li>`; }).join('');
  const nominate = (cls = '') => `<button type="button" class="text-link ${cls}" data-nav="persone">Nomina i responsabili ${arrow}</button>`;
  const DECIDED = { line: 'Linea politica', organs: 'Organi e incarichi', candidacy: 'Regola delle candidature', discipline: 'Disciplina dei parlamentari', expel: 'Espulsione dei dissidenti', program: 'Programma del partito', communication: 'Stile di comunicazione' };
  const story = [...view.office.log.map(item => ({ week: item.week, kind: { riunione: 'Riunione', incarico: 'Incarico', tessera: 'Tessera' }[item.kind] ?? 'Segreteria', text: item.text, tone: item.tone })), ...Object.entries(party.decisions ?? {}).filter(([key]) => DECIDED[key]).map(([key, at]) => ({ week: at, kind: 'Decisione', text: DECIDED[key], tone: 'neutral' })), ...(party.life?.history ?? []).map(item => ({ week: item.week, kind: 'Vita interna', text: item.text, tone: 'neutral' }))].sort((a, b) => b.week - a.week).slice(0, 14);
  return `<div class="so" data-secretariat data-fold-group>${foldTools('Lavoro della segreteria')}${agenda}${meetings}
    ${block('incarichi', 'briefcase', 'Incarichi con una scadenza', `${tasks.length} su 3 in corso`, `${runningTasks}<ul class="so-assign">${assign}</ul>`, { start: tasks.length ? 'open' : 'closed', className: 'so-wide' })}
    ${block('squadra', 'star', 'Squadra nazionale', `${POSITIONS.filter(item => game.appointments?.[item.id]).length} su ${POSITIONS.length} nominati`, `<ul class="so-posts">${posts}</ul>${nominate('so-nominate')}`, { action: nominate() })}
    ${block('storico', 'book', 'Che cosa è stato deciso', story.length ? `${story.length === 1 ? 'una voce' : `${story.length} voci`}, l’ultima alla settimana ${story[0].week}` : 'ancora nulla', `${story.length ? `<ul class="so-story">${story.map(item => `<li class="tone-${esc(item.tone)}"><time>S${item.week}</time><small>${item.kind}</small><span>${esc(item.text)}</span></li>`).join('')}</ul>` : '<p class="sx-empty">Riunioni, incarichi e decisioni compariranno qui.</p>'}`)}</div>`;
}

// ---------- the buttons of these pages (ui/app.js hands them over) ----------
export function officeAct(button, { store, root }) {
  const kind = button.dataset.office, value = button.dataset.officeValue;
  if (kind === 'card') return store.issuePartyCard(JSON.parse(value));
  if (kind === 'meeting') return store.holdSecretariatMeeting(value);
  if (kind === 'task') return store.assignSecretariatTask(value, root.querySelector(`[data-office-who="${value}"]`)?.value ?? 'segretario');
  if (kind === 'push') return store.pushSecretariatTask(value);
  if (kind === 'drop') return store.dropSecretariatTask(value);
  if (kind === 'promise-bill') return store.promiseToBill(value);
  if (kind === 'proposal-promise') return store.proposalToPromise(value);
  return null;
}

