// ACTION FIRST: the eight main pages of the career (Partito, Elezioni and Campagna, Parlamento, Governo, Finanze, Territorio, Media) open, right under their hero, with a
// command bar: on the left what the player can do NOW from that page (two to four moves, each one a real destination of the game), on the right ONE chart that says
// something useful (the trend of the party, the calendar of the votes, the Chamber by groups, the stability of the Government, the money, the services of the region, the tone of
// the press). The heroes stay as they are. Every chart is an SVG with its own width and height (it reads well even without the stylesheet) and a text for screen readers.
// Identity: anthracite, dark green, gold, a thread of tricolour. Nothing here computes the game: it reads the state.
import { esc } from './charts.js?v=20261213-1';
import { governingGroupIds } from '../core/parliament-engine.js?v=20261213-1';
import { INDICATORS } from '../data/simulation/society-rules.js?v=20261213-1';
import { formAllows } from '../core/game-modes.js?v=20261213-1';

// the tracks and the baseline are structure (class grid / data-no-contrast: not marks for check-chart-contrast); the bars, the line, the dial and the points are the marks
const GOLD = '#c9a24a', GREEN = '#3f7a5a', RED = '#c0584c', INK = '#b9beb8', GRID = '#2b302d';
const fmt = value => String(Math.round(value * 10) / 10).replace('.', ',');
const go = (nav, label, note) => ({ nav, label, note });

function sparkline(points, { label, unit = '%', w = 320, h = 120 } = {}) {
  if (points.length < 2) return `<p class="af-empty">${esc(label)}: servono almeno due rilevazioni.</p>`;
  const values = points.map(p => p.v), min = Math.min(...values) - 1, max = Math.max(...values) + 1;
  const x = i => 10 + (i / (points.length - 1)) * (w - 20), y = v => h - 18 - ((v - min) / Math.max(0.1, max - min)) * (h - 34);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
  const last = points.at(-1), first = points[0], delta = last.v - first.v;
  return `<figure class="af-chart"><svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}: da ${fmt(first.v)}${unit} a ${fmt(last.v)}${unit}"><line class="grid" x1="10" x2="${w - 10}" y1="${h - 18}" y2="${h - 18}" stroke="${GRID}"/><path d="${path} L${x(points.length - 1).toFixed(1)} ${h - 18} L10 ${h - 18} Z" fill="rgba(201,162,74,.12)"/><path d="${path}" fill="none" stroke="${GOLD}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${x(points.length - 1).toFixed(1)}" cy="${y(last.v).toFixed(1)}" r="4" fill="${GOLD}"/><text x="${w - 10}" y="14" text-anchor="end" font-size="13" fill="#f2e4b8" font-weight="700">${fmt(last.v)}${unit}</text><text x="10" y="14" font-size="11" fill="${delta >= 0 ? GREEN : RED}">${delta >= 0 ? '+' : '−'}${fmt(Math.abs(delta))} in ${points.length} rilevazioni</text><text x="10" y="${h - 4}" font-size="10" fill="${INK}">${esc(first.l ?? '')}</text><text x="${w - 10}" y="${h - 4}" font-size="10" fill="${INK}" text-anchor="end">${esc(last.l ?? '')}</text></svg><figcaption>${esc(label)}</figcaption></figure>`;
}
function bars(rows, { label, max = 100, w = 320, unit = '', tone = null } = {}) {
  if (!rows.length) return '';
  const h = 10 + rows.length * 34;
  return `<figure class="af-chart"><svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">${rows.map((r, i) => { const y = 4 + i * 34, bw = Math.max(2, (Math.abs(r.v) / max) * (w - 60)); return `<text x="0" y="${y + 11}" font-size="11" fill="${INK}">${esc(String(r.l))}</text><rect data-no-contrast x="0" y="${y + 16}" width="${w - 60}" height="12" rx="6" fill="${GRID}"/><rect x="0" y="${y + 16}" width="${bw.toFixed(1)}" height="12" rx="6" fill="${r.c ?? (tone ? tone(r.v) : GOLD)}"/><text x="${w}" y="${y + 26}" font-size="11" fill="#e9e4d6" text-anchor="end">${fmt(r.v)}${unit}</text>`; }).join('')}</svg><figcaption>${esc(label)}</figcaption></figure>`;
}
function seatBar(groups, { label, governing = new Set(), w = 320 } = {}) {
  const total = groups.reduce((s, g) => s + g.seats, 0);
  if (!total) return '';
  let x = 0;
  const palette = ['#6fa8dc', '#b07fd0', '#5fae7e', '#d98b5f', '#8fb0bb', '#d0c36f', '#9a8f7a'];
  const parts = groups.map((g, i) => { const width = (g.seats / total) * w; const part = `<rect x="${x.toFixed(1)}" y="20" width="${Math.max(0.5, width - 1).toFixed(1)}" height="34" fill="${governing.has(g.id) ? GOLD : palette[i % palette.length]}" opacity="${governing.has(g.id) ? 1 : 0.75}"><title>${esc(g.name)}: ${g.seats}</title></rect>`; x += width; return part; }).join('');
  const gov = groups.filter(g => governing.has(g.id)).reduce((s, g) => s + g.seats, 0), need = Math.floor(total / 2) + 1;
  return `<figure class="af-chart"><svg viewBox="0 0 ${w} 84" width="${w}" height="84" role="img" aria-label="${esc(label)}: maggioranza ${gov} seggi su ${total}, ne servono ${need}"><text x="0" y="13" font-size="12" fill="#f2e4b8" font-weight="700">Maggioranza ${gov} / ${total}</text><text x="${w}" y="13" font-size="11" fill="${gov >= need ? GREEN : RED}" text-anchor="end">${gov >= need ? `+${gov - need} sopra la soglia` : `${need - gov} sotto la soglia`}</text>${parts}<line x1="${(need / total * w).toFixed(1)}" x2="${(need / total * w).toFixed(1)}" y1="16" y2="58" stroke="#fff" stroke-dasharray="3 2"/><text x="${(need / total * w).toFixed(1)}" y="72" font-size="10" fill="${INK}" text-anchor="middle">soglia ${need}</text></svg><figcaption>${esc(label)} (oro: gruppi di governo)</figcaption></figure>`;
}
function gauge(value, { label, w = 220 } = {}) {
  const v = Math.max(0, Math.min(100, value ?? 0)), a = Math.PI * (1 - v / 100), cx = w / 2, r = 80;
  const color = v < 30 ? RED : v < 55 ? GOLD : GREEN;
  return `<figure class="af-chart is-gauge"><svg viewBox="0 0 ${w} 108" width="${w}" height="108" role="img" aria-label="${esc(label)}: ${Math.round(v)} su 100"><path d="M${cx - r} 100 A${r} ${r} 0 0 1 ${cx + r} 100" data-no-contrast fill="none" stroke="${GRID}" stroke-width="14" stroke-linecap="round"/><path d="M${cx - r} 100 A${r} ${r} 0 0 1 ${(cx + r * Math.cos(a)).toFixed(1)} ${(100 - r * Math.sin(a)).toFixed(1)}" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round"/><text x="${cx}" y="92" text-anchor="middle" font-size="26" font-weight="700" fill="#f2e4b8">${Math.round(v)}</text></svg><figcaption>${esc(label)}</figcaption></figure>`;
}

const weeksTo = (date, today) => Math.round((Date.parse(date) - Date.parse(today)) / (7 * 864e5));
export function actionFirstModel(state, pageId, { campaign = false } = {}) {
  if (!state?.game) return null;
  const world = state.world, today = state.clock?.currentDate ?? '';
  const playerParty = world?.playerPartyId ?? state.game.party?.partyId;
  if (pageId === 'partito') {
    const points = (world?.polls ?? []).slice(-12).map(p => ({ v: p.results?.find(r => r.partyId === playerParty)?.share ?? null, l: p.date?.slice(5) })).filter(p => p.v != null);
    return { title: 'Il partito, adesso', actions: [go('persone', 'Componi le liste e cura le persone', 'chi sale, chi scende, chi porta rancore'), go('elezioni', 'Prepara la prossima elezione', 'campagna, alleanze, programma'), go('notizie', 'Controlla cosa dicono di voi', 'notizie e tono della stampa')], chart: sparkline(points, { label: `Sondaggi di ${state.game.party?.label ?? 'il tuo partito'}` }) };
  }
  if (pageId === 'elezioni') {
    const next = (state.game.elections ?? []).filter(e => ['upcoming', 'open'].includes(e.status) && e.electionDate).sort((a, b) => a.electionDate.localeCompare(b.electionDate)).slice(0, 5);
    const rows = next.map(e => ({ l: e.label ?? e.type, v: Math.max(0, weeksTo(e.electionDate, today)) }));
    const c = state.campaign?.status === 'active' ? state.campaign : null;
    const chart = c ? bars([{ l: 'Giorni passati', v: c.day ?? 0, c: GREEN }, { l: 'Giorni rimasti', v: Math.max(0, (c.totalDays ?? 0) - (c.day ?? 0)), c: GOLD }], { label: 'La campagna in corso', max: Math.max(1, c.totalDays ?? 1), unit: ' gg' }) : bars(rows, { label: 'Settimane al voto', max: Math.max(1, ...rows.map(r => r.v)), unit: ' sett.', tone: v => v <= 8 ? RED : v <= 26 ? GOLD : GREEN });
    return { title: c ? 'La campagna, adesso' : 'Le elezioni, adesso', actions: [c ? go('elezioni', 'Scegli la mossa di campagna di oggi', `giorno ${c.day} di ${c.totalDays}`) : go('elezioni', 'Scegli dove candidarti', next[0] ? `${next[0].label ?? next[0].type}: tra ${Math.max(0, weeksTo(next[0].electionDate, today))} settimane` : 'nessun voto in calendario'), go('persone', 'Componi la lista', 'l’ordine dei nomi pesa sul risultato'), go('notizie', 'Misura il clima', 'sondaggi e notizie')], chart };
  }
  // A form of State without the Parliament or the Government of a republic has its own «now»: the balance of the regime and the pages that really exist there.
  const form = state.regime && !state.regime.ended ? state.regime.form : null;
  const meters = state.regime?.meters ?? {};
  const regimeChart = label => bars([{ l: 'Legittimità', v: meters.legitimacy ?? 0, c: GREEN }, { l: 'Stabilità', v: meters.stability ?? 0, c: GREEN }, { l: 'Fedeltà dell’apparato', v: meters.loyalty ?? 0, c: GOLD }, { l: 'Dissenso', v: meters.dissent ?? 0, c: RED }], { label, max: 100 });
  if (pageId === 'parlamento' && form && !formAllows(form, 'parliament')) return { title: 'Il regime, adesso', actions: [go('regime', 'Leggi l’equilibrio dei poteri', 'legittimità, dissenso e apparati'), go('persone', 'Le organizzazioni del regime', 'fedeltà, ambizioni e rancori'), go('governo', 'Governo e apparati', 'chi esegue e chi rallenta')], chart: regimeChart('Chi regge il regime, adesso') };
  if (pageId === 'governo' && form && !formAllows(form, 'government')) return { title: 'Il governo del regime, adesso', actions: [go('regime', 'Decidi sul regime', 'decisioni, repressione e aperture'), go('persone', 'Chi guida gli apparati', 'sorveglianza, promozioni, allontanamenti'), go('diplomazia', 'Rapporti con l’estero', 'riconoscimento, sanzioni e isolamento')], chart: regimeChart('La tenuta del regime') };
  if (pageId === 'parlamento') {
    const groups = (state.parliament?.chambers?.camera?.groups ?? []).map(g => ({ id: g.groupId, name: g.officialName ?? g.groupId, seats: g.simulatedSeats ?? 0 })).sort((a, b) => b.seats - a.seats);
    const governing = new Set(state.parliament ? [...governingGroupIds(state.parliament)] : []);
    return { title: 'Il Parlamento, adesso', actions: [go('attuazione', 'Segui le leggi dopo il voto', 'decreti, attuazione, risultati'), go('governo', 'Guarda il Governo e la sua maggioranza', 'stabilità e ministri'), go('persone', 'Chi del tuo gruppo vota contro', 'il rancore si vede nei voti')], chart: seatBar(groups, { label: 'La Camera per gruppi', governing }) };
  }
  if (pageId === 'governo') {
    const gov = state.parliament?.government;
    return { title: 'Il Governo, adesso', actions: [go('attuazione', 'Spingi le leggi del tuo Governo', 'ministeri, risorse, risultati'), go('diplomazia', 'Bruxelles: fondi, direttive, procedure', 'tranche e infrazioni'), go('finanze', 'Guarda i conti', 'deficit e spread')], chart: gov ? gauge(gov.stability ?? 50, { label: `Stabilità del Governo${gov.name ? ` · ${gov.name}` : ''}` }) : '<p class="af-empty">Nessun Governo in carica.</p>' };
  }
  if (pageId === 'finanze') {
    const pf = state.society?.publicFinance ?? {}, res = state.game.resources ?? {};
    return { title: 'Le risorse, adesso', actions: [go('ricompense', 'Ricompense e sblocchi', 'cosa hai guadagnato'), go('diplomazia', 'Fondi europei', 'tranche e condizioni'), go('vita', 'Vita personale e costi', 'il tempo e il denaro di casa')], chart: bars([{ l: 'Capitale politico', v: res.politicalCapital ?? 0, c: GOLD }, { l: 'Margine di bilancio', v: pf.headroom ?? 0, c: GREEN }, { l: 'Spread (÷4)', v: (pf.spread ?? 0) / 4, c: (pf.spread ?? 0) > 250 ? RED : '#8fb0bb' }], { label: `Fondi ${new Intl.NumberFormat('it-IT').format(res.funds ?? 0)} € · capitale, margine dei conti, spread`, max: 100 }) };
  }
  if (pageId === 'risultati') {
    const region = state.game.place?.region, ind = region ? state.society?.regions?.[region]?.indicators : null;
    const rows = ind ? Object.entries(ind).sort((a, b) => a[1] - b[1]).slice(0, 6).map(([id, v]) => ({ l: INDICATORS.find(item => item.id === id)?.label ?? id, v })) : [];
    return { title: 'Il territorio, adesso', actions: [go('societa', 'Convoca un’assemblea pubblica', 'la piazza cambia i servizi e la fiducia'), go('amministrazione', 'Guarda l’amministrazione locale', 'cantieri, bilancio, servizi'), go('notizie', 'Le notizie del territorio', 'cosa preoccupa i cittadini')], chart: bars(rows, { label: 'I servizi più in difficoltà nella tua regione (più basso è peggio)', tone: v => v < 35 ? RED : v < 55 ? GOLD : GREEN }) };
  }
  if (pageId === 'notizie') {
    const outlets = (state.civic?.media?.outlets ?? []).map(o => ({ l: o.name, v: o.tone + 50, c: o.tone >= 0 ? GREEN : RED }));
    return { title: 'I media, adesso', actions: [go('societa', 'Incontra la stampa e i gruppi', 'scene civiche'), go('persone', 'L’amico giornalista', 'vita personale'), go('elezioni', 'Usa i media in campagna', 'interviste e talk')], chart: bars(outlets, { label: `Tono delle testate verso di te (50 = neutro) · libertà di stampa ${Math.round(state.civic?.media?.freedom ?? 0)}`, max: 100 }) };
  }
  return null;
}
export const ACTION_FIRST_PAGES = Object.freeze(['partito', 'elezioni', 'parlamento', 'governo', 'finanze', 'risultati', 'notizie']);
export function renderActionFirst(state, pageId) {
  const model = ACTION_FIRST_PAGES.includes(pageId) ? actionFirstModel(state, pageId) : null;
  if (!model) return '';
  return `<section class="af-bar" aria-label="${esc(model.title)}"><div class="af-do"><span class="section-kicker">${esc(model.title.toUpperCase())}</span><ul>${model.actions.map(a => `<li><button type="button" class="af-go" data-nav="${esc(a.nav)}"><b>${esc(a.label)}</b><small>${esc(a.note)}</small><span aria-hidden="true">→</span></button></li>`).join('')}</ul></div><div class="af-viz">${model.chart}</div></section>`;
}
