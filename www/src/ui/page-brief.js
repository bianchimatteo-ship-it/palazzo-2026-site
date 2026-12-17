// «In breve»: the four lines that open the long pages (Parlamento, Governo, Diplomazia, Sondaggi, Attuazione, Archivio, Iniziative): the situation, the aim, the main decision and the result so far.
// Every figure is read from the state or from the view the page already has: nothing is invented, and a page without data says so in the same four lines instead of staying empty.
import { esc } from './charts.js?v=20261217-10';
import { CHAMBERS, governingGroupIds } from '../core/parliament-engine.js?v=20261217-10';
import { latestPoll } from '../core/world-engine.js?v=20261217-10';

const OPEN = law => !['approved', 'rejected', 'lapsed'].includes(law.stage);
const num = value => Math.round(Number(value) || 0).toLocaleString('it-IT');
const dec = value => String(Math.round(Number(value) * 10) / 10).replace('.', ',');
const signed = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${dec(Math.abs(value))}`;

function parliamentRows(state) {
  const parliament = state.parliament;
  if (!parliament?.chambers) return null;
  const chamber = parliament.player?.chamber ?? 'camera';
  const groups = parliament.chambers[chamber]?.groups ?? [];
  const total = groups.reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0);
  if (!total) return null;
  const needed = Math.floor(total / 2) + 1;
  const governing = governingGroupIds(parliament);
  const gov = groups.filter(group => governing.has(group.groupId)).reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0);
  const own = parliament.player?.groupId ? groups.filter(group => group.groupId === parliament.player.groupId).reduce((sum, group) => sum + (group.simulatedSeats ?? 0), 0) : null;
  const open = (parliament.laws ?? []).filter(OPEN);
  const toVote = open.filter(law => law.currentChamber === chamber && ['amendments', 'final-vote'].includes(law.stage)).length;
  const year = String(state.clock?.currentDate ?? '').slice(0, 4);
  const approved = [...(parliament.laws ?? []), ...(parliament.lawArchive ?? [])].filter(law => law.stage === 'approved' && String(law.updatedAt ?? law.closedAt ?? '').startsWith(year)).length;
  const inForce = (parliament.statutes ?? []).filter(item => item.status === 'vigente').length;
  const side = !parliament.player?.groupId ? null : governing.has(parliament.player.groupId) ? 'maggioranza' : governing.size ? 'opposizione' : 'nessuno';
  return { label: CHAMBERS[chamber].shortLabel, total, needed, gov, governingSize: governing.size, own, open: open.length, toVote, approved, inForce, side, year };
}

function parliamentBrief(state) {
  const r = parliamentRows(state);
  if (!r) return { situation: 'Le Camere si stanno caricando.', aim: 'Seguire i lavori di Camera e Senato.', decision: 'Nessuna scelta da fare finché i dati non sono pronti.', result: 'Nessun risultato ancora.' };
  const hold = r.governingSize ? `La maggioranza ha ${num(r.gov)} seggi, ${r.gov >= r.needed ? 'sopra' : 'sotto'} la soglia di ${num(r.needed)}.` : 'Nessun governo in carica: non c’è una maggioranza.';
  return {
    situation: `${r.label}: ${num(r.total)} seggi. ${hold}`,
    aim: r.side === 'maggioranza' ? `Tenere la maggioranza sopra i ${num(r.needed)} seggi e portare in aula le leggi del Governo.` : r.side === 'opposizione' ? 'Costruire i numeri per fermare o cambiare le leggi della maggioranza.' : r.side === 'nessuno' ? `Cercare ${num(r.needed)} seggi per formare una maggioranza.` : 'Seguire i lavori delle Camere e capire dove si decide.',
    decision: r.toVote ? `Proposte al voto nella tua Camera: ${num(r.toVote)}. Leggi gli emendamenti e vota.` : r.open ? `Nessun voto adesso. Proposte in discussione da seguire: ${num(r.open)}.` : 'Nessuna proposta aperta: puoi presentarne una.',
    result: `${r.year ? `Leggi approvate nel ${r.year}` : 'Leggi approvate quest’anno'}: ${num(r.approved)}. Norme in vigore: ${num(r.inForce)}.`
  };
}

function governmentBrief(state) {
  const parliament = state.parliament, government = parliament?.government;
  const polls = state.world?.polls ?? [];
  const approval = polls.at(-1)?.government?.approval ?? polls.at(-1)?.executive?.approval ?? null;
  const before = polls.at(-2)?.government?.approval ?? polls.at(-2)?.executive?.approval ?? null;
  if (!government || !['active', 'crisis', 'awaiting-confidence'].includes(government.status)) {
    return { situation: 'Nessun governo in carica.', aim: 'Formare un governo con una maggioranza che regga alla fiducia.', decision: 'Le consultazioni e il voto di fiducia decidono chi governa.', result: approval === null ? 'Nessun gradimento ancora rilevato.' : `Ultimo gradimento del governo: ${dec(approval)}%.` };
  }
  const premier = government.primeMinister === 'player';
  const stability = Number(government.stability ?? 0);
  const kind = government.status === 'crisis' || stability < 35 ? `Stabilità del Governo: ${num(stability)}/100, in crisi.` : stability < 50 ? `Stabilità del Governo: ${num(stability)}/100, a rischio.` : `Stabilità del Governo: ${num(stability)}/100, stabile.`;
  const commitments = government.accord?.commitments ?? [];
  const done = commitments.filter(item => item.status === 'rispettato').length;
  const late = commitments.filter(item => ['rinviato', 'disatteso'].includes(item.status)).length;
  const decrees = (parliament.laws ?? []).filter(law => law.kind === 'decreto' && OPEN(law)).length;
  return {
    situation: premier ? `${kind} Il Presidente del Consiglio sei tu.` : kind,
    aim: commitments.length ? `Rispettare gli impegni dell’accordo: ${num(done)} su ${num(commitments.length)} già mantenuti.` : 'Tenere unita la maggioranza e portare a casa i provvedimenti.',
    decision: late ? `Impegni in ritardo o disattesi: ${num(late)}. Decidi come recuperarli.` : decrees ? `Decreti in conversione: ${num(decrees)}. La scadenza corre.` : 'Nessuna scadenza urgente: tieni d’occhio la stabilità.',
    result: approval === null ? 'Il primo gradimento del governo arriva con il prossimo sondaggio.' : `Gradimento del governo: ${dec(approval)}%.${before === null ? '' : ` Variazione dall’ultimo sondaggio: ${signed(approval - before)}.`}`
  };
}

function diplomacyBrief(state, view) {
  if (!view) return { situation: 'La diplomazia si apre con la prima settimana di gioco.', aim: 'Costruire rapporti con gli altri Paesi e con l’Unione europea.', decision: 'Nessuna scelta finché non passa la prima settimana.', result: 'Nessun trattato ancora.' };
  const standing = Math.round(view.eu?.standing ?? 0);
  const crises = view.crises?.length ?? 0;
  const treaties = (view.treaties ?? []).filter(item => item.status === 'ratificato').length;
  const pending = (view.treaties ?? []).filter(item => item.status === 'firmato').length;
  return {
    situation: `Peso nell’Unione: ${num(standing)}/100. Crisi aperte: ${num(crises)}.`,
    aim: 'Tenere alto il peso in Europa e i rapporti con i Paesi senza accumulare tensioni.',
    decision: crises ? `Crisi aperte da affrontare: ${num(crises)}.` : view.summit ? `Vertice in arrivo: ${view.summit.topic}. Scegli la linea.` : view.negotiation ? 'Un negoziato è aperto: scegli come proseguire.' : pending ? `Trattati in attesa di ratifica: ${num(pending)}.` : 'Nessuna decisione urgente: puoi aprire un negoziato.',
    result: pending ? `Trattati in vigore: ${num(treaties)}. In attesa di ratifica: ${num(pending)}.` : `Trattati in vigore: ${num(treaties)}.`
  };
}

function pollsBrief(state) {
  const world = state.world, poll = latestPoll(world);
  if (!poll) return { situation: 'Il primo sondaggio arriva a fine settimana.', aim: 'Capire dove ti collochi nelle intenzioni di voto.', decision: 'Nessuna scelta finché non c’è un sondaggio.', result: 'Nessun dato ancora.' };
  const results = [...(poll.results ?? [])].sort((a, b) => b.share - a.share);
  const player = (world.parties ?? []).find(item => item.isPlayer);
  const row = player ? results.find(item => item.partyId === player.id) : null;
  const rank = row ? results.indexOf(row) + 1 : null;
  const first = results[0], second = results[1];
  const lead = row && rank === 1 && second ? row.share - second.share : row && first ? first.share - row.share : null;
  const trend = player ? (world.polls ?? []).slice(-4).map(item => item.results?.find(entry => entry.partyId === player.id)?.share).filter(Number.isFinite) : [];
  const next = (state.game?.elections ?? []).filter(item => ['upcoming', 'open'].includes(item.status) && item.electionDate).sort((a, b) => a.electionDate.localeCompare(b.electionDate))[0];
  const weeks = next ? Math.max(0, Math.round((Date.parse(next.electionDate) - Date.parse(state.clock?.currentDate)) / (7 * 864e5))) : null;
  return {
    situation: row ? `${player.label}: ${dec(row.share)}%, posto ${num(rank)} su ${num(results.length)} partiti.` : `Primo partito: ${first ? `${dec(first.share)}%` : '—'}. Il tuo politico non guida un partito.`,
    aim: next ? `Prossimo voto: ${next.label ?? next.type}. Settimane mancanti: ${num(weeks)}. Arrivaci nella posizione migliore possibile.` : 'Salire nelle intenzioni di voto e consolidare il consenso.',
    decision: lead === null ? 'Leggi le intenzioni di voto e scegli dove concentrare l’attenzione.' : rank === 1 ? `Difendere il vantaggio sul secondo: ${dec(lead)} punti. Guarda i territori più deboli.` : `Ridurre il distacco dal primo: ${dec(lead)} punti. Guarda i territori e le alleanze.`,
    result: trend.length >= 2 ? `Il tuo partito nelle ultime ${num(trend.length)} rilevazioni: da ${dec(trend[0])}% a ${dec(trend.at(-1))}%. Variazione: ${signed(trend.at(-1) - trend[0])}.` : 'Servono almeno due rilevazioni per vedere un andamento.'
  };
}

function lawCycleBrief(state, view) {
  const items = view?.items ?? [], done = view?.done ?? [];
  const mine = items.filter(item => item.player).length;
  const stuck = items.filter(item => item.issue).length;
  const worked = done.filter(item => item.outcome?.verdict === 'riuscita').length;
  const failed = done.filter(item => ['fallita', 'non-riuscita'].includes(item.outcome?.verdict)).length;
  return {
    situation: items.length ? `Leggi in attuazione: ${num(items.length)}. Tue o del tuo Governo: ${num(mine)}.` : 'Nessuna legge è ancora in attuazione.',
    aim: 'Portare le leggi approvate dai decreti attuativi ai risultati sul territorio.',
    decision: stuck ? `Leggi con un ostacolo: ${num(stuck)}. Sblocca o rinvia.` : items.length ? 'Nessun ostacolo: scegli quali leggi spingere con le tue risorse.' : 'Quando una legge è promulgata, qui scegli come attuarla.',
    result: done.length ? `Leggi concluse: ${num(done.length)}. Riuscite: ${num(worked)}.${failed ? ` Non riuscite: ${num(failed)}.` : ''}` : 'Nessuna legge ha ancora concluso il percorso.'
  };
}

function archiveBrief(state, ctx) {
  const manifest = ctx?.manifest ?? {};
  const c = manifest.collections ?? {};
  return {
    situation: manifest.snapshotDate ? `Dati reali verificati, istantanea del ${manifest.snapshotDate}: ${num(c.politicians ?? 0)} parlamentari.` : `Dati reali verificati: ${num(c.politicians ?? 0)} parlamentari.`,
    aim: 'Consultare partiti, parlamentari, gruppi, governo e leggi reali senza uscire dal gioco.',
    decision: 'Scegli una sezione con le schede qui sotto.',
    result: 'Cerca o filtra per vedere le schede.'
  };
}

function initiativesBrief(state, ctx) {
  const items = state.game?.initiatives ?? [];
  const open = items.filter(item => item.status === 'raccolta');
  const ready = ctx?.ready ?? 0;
  const signatures = items.reduce((sum, item) => sum + (Number(item.signatures?.total) || 0), 0);
  const deposited = items.filter(item => ['verifica', 'depositata', 'in-parlamento', 'approvata'].includes(item.status)).length;
  const best = open.map(item => ({ item, pct: Math.round((Number(item.signatures?.total) || 0) / (item.required || 1) * 100) })).sort((a, b) => b.pct - a.pct)[0];
  return {
    situation: items.length ? `Iniziative: ${num(items.length)}. Raccolte aperte: ${num(open.length)}.` : 'Non hai ancora promosso iniziative.',
    aim: best ? `Raggiungere la soglia di firme entro la scadenza. La più avanti è al ${num(best.pct)}%.` : 'Promuovere una proposta di legge popolare (50.000 firme) o una richiesta referendaria.',
    decision: ready ? `Iniziative pronte da depositare: ${num(ready)}.` : open.length ? 'Organizza la raccolta: banchetti, rete e comunicazione.' : 'Scegli un tema e apri una nuova iniziativa.',
    result: items.length ? `Firme raccolte: ${num(signatures)}. Iniziative depositate: ${num(deposited)}.` : 'Nessun risultato ancora.'
  };
}

const BRIEFS = { parlamento: parliamentBrief, governo: governmentBrief, diplomazia: diplomacyBrief, sondaggi: pollsBrief, attuazione: lawCycleBrief, archivio: archiveBrief, iniziative: initiativesBrief };
export const BRIEF_PAGES = Object.freeze(Object.keys(BRIEFS));

export function pageBriefModel(page, state, ctx = null) {
  const make = BRIEFS[page];
  if (!make || !state) return null;
  return make(state, ctx);
}

export function renderPageBrief(page, state, ctx = null) {
  const model = pageBriefModel(page, state, ctx);
  if (!model) return '';
  const row = (label, text) => `<div><dt>${label}</dt><dd>${text}</dd></div>`;
  return `<section class="pb-brief" data-page-brief="${esc(page)}" aria-label="In breve"><span class="section-kicker">IN BREVE</span><dl>${row('Situazione', esc(model.situation))}${row('Obiettivo', esc(model.aim))}${row('Decisione principale', esc(model.decision))}${row('Risultato', esc(model.result))}</dl></section>`;
}
