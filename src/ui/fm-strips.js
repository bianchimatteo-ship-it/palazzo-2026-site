// The management layer of the interface (the "Football Manager" feel): a strip of indicators at the head of a page, each with its value, the change since the last
// reading and a short note, built only from the state (pure: no store, no DOM). The pages place the strip under their title; the figures are the same the engines use.
import { kpiStrip } from './sections-kit.js?v=20261224-12';
import { CHAMBERS, governingGroupIds } from '../core/parliament-engine.js?v=20261224-12';
import { powerProfile } from '../core/powers.js?v=20261224-12';
import { nextEuropeanRole } from '../core/local-engine.js?v=20261224-12';
import { commitmentAgenda } from '../core/commitments.js?v=20261224-12';

const OPEN = law => !['approved', 'rejected', 'lapsed'].includes(law.stage);
const whole = value => Math.round(Number(value) || 0).toLocaleString('it-IT');
const pctOf = (part, total) => total ? Math.round(part / total * 100) : 0;
const last = list => (Array.isArray(list) && list.length ? list.at(-1) : null);
const before = list => (Array.isArray(list) && list.length > 1 ? list.at(-2) : null);

const seatsIn = (parliament, chamber, ids) => (parliament.chambers?.[chamber]?.groups ?? []).filter(group => !ids || ids.has(group.groupId)).reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0);
const approvalDelta = state => { const now = last(state.world?.polls)?.government?.approval, prev = before(state.world?.polls)?.government?.approval; return { now: Number.isFinite(now) ? now : null, delta: Number.isFinite(now) && Number.isFinite(prev) ? Math.round((now - prev) * 10) / 10 : null }; };

// The Chambers: seats, the majority and its margin, the player's group, the approval of the Government, the work on the table.
export function chambersStrip(state) {
  const parliament = state.parliament;
  if (!parliament?.chambers) return '';
  const chamber = parliament.player?.chamber ?? 'camera';
  const total = seatsIn(parliament, chamber), needed = Math.floor(total / 2) + 1;
  const governing = governingGroupIds(parliament);
  const majority = governing.size ? seatsIn(parliament, chamber, governing) : null;
  const own = parliament.player?.groupId ? seatsIn(parliament, chamber, new Set([parliament.player.groupId])) : null;
  const { now, delta } = approvalDelta(state);
  const open = (parliament.laws ?? []).filter(OPEN);
  const toVote = open.filter(law => law.currentChamber === chamber && ['amendments', 'final-vote'].includes(law.stage)).length;
  const margin = majority === null ? null : majority - needed;
  return kpiStrip([
    { label: CHAMBERS[chamber].shortLabel, value: whole(total), note: 'seggi complessivi', icon: 'building' },
    majority === null ? null : { label: 'Maggioranza', value: whole(majority), delta: margin, deltaLabel: 'sulla soglia', goodUp: true, tone: margin < 0 ? 'bad' : margin < 8 ? 'warn' : 'good', bar: pctOf(majority, total), note: margin < 0 ? 'sotto la soglia' : margin < 8 ? 'margine stretto' : 'margine ampio' },
    own === null ? null : { label: 'Il tuo gruppo', value: whole(own), note: 'seggi del gruppo', bar: pctOf(own, total), icon: 'users' },
    now === null ? null : { label: 'Gradimento del governo', value: `${String(now).replace('.', ',')}%`, delta, goodUp: true, ring: true, bar: now },
    { label: 'Proposte in discussione', value: whole(open.length), note: toVote ? 'alcune al voto nella tua Camera' : 'nessuna al voto adesso', tone: toVote ? 'warn' : '' },
    state.game ? { label: 'Giorni della settimana', value: `${state.game.week.ap}<i>/${state.game.week.maxAp}</i>`, bar: pctOf(state.game.week.ap, state.game.week.maxAp), note: 'ogni azione in Aula ne usa uno' } : null
  ], { label: 'Le Camere in numeri', className: 'fm-chambers' });
}

// The balance of the Chamber: the majority and the opposition side by side on one bar, the threshold marked, the player's group lit (the interactive hemicycle stays below).
export function chamberBalance(state) {
  const parliament = state.parliament;
  if (!parliament?.chambers) return '';
  const chamber = parliament.player?.chamber ?? 'camera';
  const total = seatsIn(parliament, chamber);
  if (!total) return '';
  const governing = governingGroupIds(parliament);
  const gov = governing.size ? seatsIn(parliament, chamber, governing) : 0;
  const own = parliament.player?.groupId ? seatsIn(parliament, chamber, new Set([parliament.player.groupId])) : 0;
  const ownIn = parliament.player?.groupId && governing.has(parliament.player.groupId);
  const mark = pctOf(Math.floor(total / 2) + 1, total);
  const side = (seats, kind) => `<i class="fm-balance-${kind}" style="width:${pctOf(seats, total)}%"></i>`;
  const left = governing.size ? side(gov, 'gov') : '';
  const rest = governing.size ? side(total - gov, 'opp') : side(total, 'opp');
  return `<section class="fm-balance" aria-label="Maggioranza e opposizione"><div class="fm-balance-head"><strong>Maggioranza e opposizione</strong><small>${governing.size ? 'il segno marca la soglia dei seggi' : 'nessun governo in carica'}</small></div><div class="fm-balance-bar" role="img" aria-label="${governing.size ? Math.round(gov / total * 100) : 0}%">${left}${rest}<b class="fm-balance-mark" style="left:${mark}%"></b></div><div class="fm-balance-legend"><span class="gov"><b>${whole(gov)}</b> <span>maggioranza</span></span><span class="opp"><b>${whole(total - gov)}</b> <span>opposizione</span></span>${own ? `<span class="own"><b>${whole(own)}</b> <span>${ownIn ? 'il tuo gruppo, in maggioranza' : 'il tuo gruppo, all’opposizione'}</span></span>` : ''}</div></section>`;
}

// The laws: the traffic of the Parliament, what is in force, what the budget allows.
export function lawsStrip(state) {
  const parliament = state.parliament;
  if (!parliament) return '';
  const chamber = parliament.player?.chamber ?? 'camera';
  const all = parliament.laws ?? [];
  const open = all.filter(OPEN);
  const year = String(state.clock?.currentDate ?? '').slice(0, 4);
  const archive = parliament.lawArchive ?? [];
  const approvedYear = [...all, ...archive].filter(law => law.stage === 'approved' && String(law.updatedAt ?? law.closedAt ?? '').startsWith(year)).length;
  const inForce = (parliament.statutes ?? []).filter(item => item.status === 'vigente').length;
  const toVote = open.filter(law => law.currentChamber === chamber && ['amendments', 'final-vote'].includes(law.stage)).length;
  const mine = all.filter(law => !law.auto && OPEN(law)).length;
  const headroom = state.society?.publicFinance?.headroom;
  const decrees = open.filter(law => law.kind === 'decreto').length;
  return kpiStrip([
    { label: 'In discussione', value: whole(open.length), note: 'nelle due Camere', icon: 'law' },
    { label: 'Al voto', value: whole(toVote), tone: toVote ? 'warn' : '', note: toVote ? 'nella tua Camera' : 'nessun voto aperto' },
    { label: 'Approvate quest’anno', value: whole(approvedYear), icon: 'check' },
    { label: 'Leggi in vigore', value: whole(inForce), note: 'registro dell’ordinamento' },
    parliament.player?.groupId ? { label: 'Le tue proposte', value: whole(mine), note: mine ? 'in corso' : 'scrivine una sotto' } : null,
    Number.isFinite(headroom) ? { label: 'Margine di bilancio', value: whole(headroom), tone: headroom < 5 ? 'bad' : headroom < 15 ? 'warn' : 'good', bar: Math.max(0, Math.min(100, headroom)), note: decrees ? 'ci sono decreti da convertire' : 'punti disponibili per nuove leggi' } : null
  ], { label: 'L’attività legislativa in numeri', className: 'fm-laws' });
}

// The initiatives: signatures, requests, deposits.
export function initiativesStrip(state) {
  const items = state.game?.initiatives ?? [];
  const open = items.filter(item => item.status === 'raccolta');
  const signatures = items.reduce((sum, item) => sum + (Number(item.signatures?.total) || 0), 0);
  const deposited = items.filter(item => ['verifica', 'depositata', 'in-parlamento', 'approvata'].includes(item.status)).length;
  const referendums = items.filter(item => item.kind === 'referendum').length;
  const best = open.map(item => Math.round((Number(item.signatures?.total) || 0) / (item.required || 1) * 100)).sort((a, b) => b - a)[0];
  return kpiStrip([
    { label: 'Iniziative tue', value: whole(items.length), note: 'aperte e concluse', icon: 'scroll' },
    { label: 'Raccolte aperte', value: whole(open.length), note: 'firme in corso' },
    { label: 'Firme raccolte', value: whole(signatures), note: 'somma di tutte le raccolte' },
    best === undefined ? { label: 'Raccolta più avanti', value: '—', note: 'nessuna raccolta aperta' } : { label: 'Raccolta più avanti', value: `${best}%`, bar: Math.min(100, best), tone: best >= 100 ? 'good' : '', note: 'della soglia di firme' },
    { label: 'Depositate', value: whole(deposited), note: 'in verifica o in Parlamento' },
    { label: 'Richieste referendarie', value: whole(referendums), note: 'servono 500.000 firme' }
  ], { label: 'Le iniziative in numeri', className: 'fm-initiatives' });
}

// My administrations: the level of power, the areas on which the player can decide, the commitments that wait.
const EP_ROLE_NAMES = Object.freeze({ coordinatore: 'Coordinatore di gruppo', vicepresidente: 'Vicepresidente di commissione', presidente: 'Presidente di commissione' });
export function administrationsStrip(state) {
  if (!state.game) return '';
  const power = powerProfile(state);
  const agenda = commitmentAgenda(state);
  const institutions = (state.local?.institutions ?? []).filter(item => item.status === 'active');
  const heads = institutions.filter(item => item.executive?.leader === 'player').length;
  // A single seat in the European Parliament governs no territory: its numbers are those of the work in the committees (src/core/local-engine.js).
  const ep = institutions.length === 1 && institutions[0].kind === 'europa' ? institutions[0].ep : null;
  if (ep) {
    const role = nextEuropeanRole(institutions[0]);
    const open = (institutions[0].acts ?? []).filter(act => !act.closedAt).length;
    return kpiStrip([
      { label: 'Il tuo ruolo', value: EP_ROLE_NAMES[ep.role] ?? 'Membro di commissione', note: 'voti, emendi, scrivi relazioni', icon: 'user' },
      { label: 'Lavoro in commissione', value: role ? `${whole(ep.merit)}/${whole(role.merit)}` : whole(ep.merit), bar: role ? Math.min(100, ep.merit / role.merit * 100) : 100, note: role ? 'punti per il prossimo incarico' : 'guidi già la commissione' },
      { label: 'Relazioni approvate', value: whole(ep.reports), note: 'dall’inizio del mandato' },
      { label: 'Emendamenti approvati', value: `${whole(ep.amendments.carried)}/${whole(ep.amendments.tabled)}`, note: 'sui presentati' },
      { label: 'Dossier aperti', value: whole(open), note: open ? 'in discussione ora' : 'nessuno in discussione' }
    ], { label: 'Il tuo mandato europeo in numeri', className: 'fm-administrations' });
  }
  return kpiStrip([
    { label: 'Il tuo livello', value: power.label, note: power.executive ? 'hai potere esecutivo' : 'non decidi da solo', icon: 'user' },
    { label: 'Enti in cui hai un mandato', value: whole(institutions.length), note: 'Comune, Provincia, Regione, Europa' },
    { label: 'Enti che guidi', value: whole(heads), tone: heads ? 'good' : '', note: heads ? 'sei a capo dell’esecutivo' : 'nessuno guidato da te' },
    { label: 'Aree di competenza', value: whole(power.executiveAreas.length), note: power.executiveAreas.length ? 'su cui puoi decidere' : 'nessuna decisione diretta' },
    { label: 'Impegni aperti', value: whole(agenda.open.length), tone: agenda.late ? 'warn' : '', note: agenda.late ? 'alcuni in ritardo' : 'nessun ritardo' }
  ], { label: 'I tuoi incarichi in numeri', className: 'fm-administrations' });
}

// Citizens and country: the mood, the trust, the participation, the economy; each with its change since the previous reading of the simulation.
export function countryStrip(state) {
  const society = state.society;
  if (!society) return '';
  const history = society.history ?? [];
  const now = last(history), prev = before(history);
  const change = key => (now && prev && Number.isFinite(now[key]) && Number.isFinite(prev[key]) ? Math.round((now[key] - prev[key]) * 10) / 10 : null);
  const text = value => String(Math.round((Number(value) || 0) * 10) / 10).replace('.', ',');
  const economy = society.economy ?? {};
  return kpiStrip([
    { label: 'Soddisfazione', value: `${text(society.satisfaction)}%`, delta: change('satisfaction'), goodUp: true, ring: true, bar: society.satisfaction, icon: 'users' },
    { label: 'Fiducia', value: `${text(society.trust)}%`, delta: change('trust'), goodUp: true, ring: true, bar: society.trust },
    { label: 'Affluenza', value: `${text(society.participation)}%`, delta: change('participation'), goodUp: true, ring: true, bar: society.participation },
    Number.isFinite(economy.growth) ? { label: 'Crescita del PIL', value: `${text(economy.growth)}%`, delta: change('growth'), goodUp: true } : null,
    Number.isFinite(economy.unemployment) ? { label: 'Disoccupazione', value: `${text(economy.unemployment)}%`, delta: change('unemployment'), goodUp: false } : null,
    Number.isFinite(economy.deficit) ? { label: 'Deficit pubblico', value: `${text(economy.deficit)}%`, delta: change('deficit'), goodUp: false, tone: economy.deficit > 4.6 ? 'bad' : economy.deficit > 3.5 ? 'warn' : 'good', note: 'in % del PIL' } : null,
    Number.isFinite(economy.debt) ? { label: 'Debito pubblico', value: `${text(economy.debt)}%`, delta: change('debt'), goodUp: false, note: 'in % del PIL' } : null
  ], { label: 'Il Paese in numeri', className: 'fm-country' });
}

// The queue of the week (events, news, archive): a count of what waits and what is new.
export function listStrip(items, label) {
  return kpiStrip(items, { label, className: 'fm-list' });
}
