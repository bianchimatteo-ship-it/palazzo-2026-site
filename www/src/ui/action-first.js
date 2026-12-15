// ACTION FIRST: the eight main pages of the career (Partito, Elezioni and Campagna, Parlamento, Governo, Finanze, Territorio, Media) open, right under their hero, with a
// command bar: on the left what the player can do NOW from that page (two to four moves, each one a real destination of the game), on the right ONE chart that says
// something useful (the trend of the party, the calendar of the votes, the bills by phase, the promises of the Government, the money, the services of the region, the tone of
// the press). The heroes stay as they are. Every chart is an SVG with its own width and height (it reads well even without the stylesheet) and a text for screen readers.
// Identity: anthracite, dark green, gold, a thread of tricolour. Nothing here computes the game: it reads the state.
import { esc } from './charts.js?v=20261215-7';
import { INDICATORS } from '../data/simulation/society-rules.js?v=20261215-7';
import { formAllows } from '../core/game-modes.js?v=20261215-7';
import { promisesOf } from '../core/program-engine.js?v=20261215-7';

// the tracks and the baseline are structure (class grid / data-no-contrast: not marks for check-chart-contrast); the bars, the line, the dial and the points are the marks
const GOLD = '#C4A66A', GREEN = '#3f7a5a', RED = '#c0584c', INK = '#b9beb8', GRID = '#2b302d';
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
  return `<figure class="af-chart"><svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">${rows.map((r, i) => { const y = 4 + i * 34, bw = Math.max(2, Math.min(1, Math.abs(r.v) / max) * (w - 60)); return `<text x="0" y="${y + 11}" font-size="11" fill="${INK}">${esc(String(r.l))}</text><rect data-no-contrast x="0" y="${y + 16}" width="${w - 60}" height="12" rx="6" fill="${GRID}"/><rect x="0" y="${y + 16}" width="${bw.toFixed(1)}" height="12" rx="6" fill="${r.c ?? (tone ? tone(r.v) : GOLD)}"/><text x="${w}" y="${y + 26}" font-size="11" fill="#e9e4d6" text-anchor="end">${r.d ?? `${fmt(r.v)}${unit}`}</text>`; }).join('')}</svg><figcaption>${esc(label)}</figcaption></figure>`;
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
  // «adesso» is an operating summary, never a second copy of the dashboard: the Chamber by groups and the stability of the Government are drawn further down their pages (composition, majority, approval),
  // so here the Parliament shows the WORK waiting on the floor (the bills by phase, the votes still to decide) and the Government shows the PROMISES it has to keep (kept, in progress, late).
  if (pageId === 'parlamento') {
    const open = (state.parliament?.laws ?? []).filter(law => !['approved', 'rejected', 'lapsed'].includes(law.stage));
    const phase = (...ids) => open.filter(law => ids.includes(law.stage)).length;
    const waiting = open.filter(law => law.stage === 'final-vote' && !law.pendingPlayerVote).length;
    const rows = [{ l: 'In commissione', v: phase('proposal', 'commission'), c: INK }, { l: 'Emendamenti', v: phase('amendments'), c: GOLD }, { l: 'Voto finale', v: phase('final-vote', 'floor'), c: GREEN }, { l: 'Decreti in conversione', v: open.filter(law => law.kind === 'decreto').length, c: RED }];
    return { title: 'Il Parlamento, adesso', actions: [go('parlamento', waiting ? `${waiting} ${waiting === 1 ? 'voto' : 'voti'} da decidere` : 'Nessun voto in attesa', 'le leggi arrivano al voto finale'), go('attuazione', 'Segui le leggi dopo il voto', 'decreti, attuazione, risultati'), go('persone', 'Chi del tuo gruppo vota contro', 'il rancore si vede nei voti')], chart: bars(rows, { label: 'Leggi aperte per fase (numero)', max: Math.max(1, ...rows.map(r => r.v)) }) };
  }
  if (pageId === 'governo') {
    const promises = promisesOf(state.game), count = (...ids) => promises.filter(item => ids.includes(item.status)).length;
    const kept = count('mantenuta', 'parzialmente-mantenuta'), failed = count('non-mantenuta'), late = count('ritardata'), running = promises.length - kept - failed - count('modificata', 'ritirata');
    const rows = [{ l: 'Mantenute', v: kept, c: GREEN }, { l: 'In corso', v: Math.max(0, running - late), c: GOLD }, { l: 'In ritardo', v: late, c: RED }, { l: 'Non mantenute', v: failed, c: RED }];
    return { title: 'Il Governo, adesso', actions: [go('attuazione', 'Spingi le leggi del tuo Governo', 'ministeri, risorse, risultati'), go('diplomazia', 'Bruxelles: fondi, direttive, procedure', 'tranche e infrazioni'), go('finanze', 'Guarda i conti', 'deficit e spread')], chart: promises.length ? bars(rows, { label: `Promesse del programma (${promises.length})`, max: Math.max(1, ...rows.map(r => r.v)) }) : '<p class="af-empty">Nessuna promessa di programma da verificare.</p>' };
  }
  if (pageId === 'finanze') {
    const pf = state.society?.publicFinance ?? {}, res = state.game.resources ?? {};
    return { title: 'Le risorse, adesso', actions: [go('ricompense', 'Ricompense e sblocchi', 'cosa hai guadagnato'), go('diplomazia', 'Fondi europei', 'tranche e condizioni'), go('vita', 'Vita personale e costi', 'il tempo e il denaro di casa')], chart: bars([{ l: 'Capitale politico', v: res.politicalCapital ?? 0, c: GOLD }, { l: 'Margine di bilancio', v: pf.headroom ?? 0, c: GREEN }, { l: 'Spread (scala 0–500)', v: Math.min(100, (pf.spread ?? 0) / 5), d: `${fmt(pf.spread ?? 0)} pb`, c: (pf.spread ?? 0) > 250 ? RED : '#8fb0bb' }], { label: `Fondi ${new Intl.NumberFormat('it-IT').format(res.funds ?? 0)} € · capitale, margine dei conti, spread`, max: 100 }) };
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
