// «Deposito premi»: the prize of the day and its week, the vouchers waiting, the career that receives them with what it would really get, the history. A drawing from the snapshot of deposit-service.js.
import { REASONS, SOURCES, voucherFor } from '../data/rewards-center.js?v=20261223-5';
import { CHEST_KINDS, CHEST_SOURCES } from '../data/chests.js?v=20261223-5';
import { chestSvg } from './prize-art.js?v=20261223-5';
import { prizeName } from './prize-view.js?v=20261223-5';
import { amountOf, bar, chip, dateText, empty, esc, glyph, loading, notice, number, RESOURCE_GLYPH, resourceName } from './hub-kit.js?v=20261223-5';

const DAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const KIND = { emissione: 'Ricevuto', assegnazione: 'Assegnato', consegna: 'Accreditato', rifiuto: 'Non applicabile', rimborso: 'Rimborsato', trasferimento: 'Tornato nel deposito', scadenza: 'Scaduto' };
const ROLE = { nazionale: 'Incarico nazionale', partito: 'Guida del partito', locale: 'Amministrazione locale', altro: 'Senza incarico' };
const clock = ms => { const s = Math.floor(Math.max(0, ms) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

function todayCard(data, rewards) {
  const { today, week } = data, days = data.weekly?.days ?? [], dated = new Set(days.map(day => (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7)), spec = week.find(item => item.today) ?? week[0], daily = rewards?.daily, ready = today.claimed || daily?.state === 'claimed' || daily?.state === 'claimed-elsewhere';
  const video = rewards?.ads, canDouble = today.claimed && today.ledgerId && !today.doubled;
  const strip = week.map(item => `<li class="hb-day${item.today ? ' is-today' : ''}${(item.today && ready) || dated.has(item.day) ? ' is-done' : ''}"${item.today ? ' aria-current="date"' : ''}><b>${DAYS[item.day]}</b><span class="hb-day-art">${item.choose ? glyph('split', 18) : item.byRole ? glyph('briefcase', 18) : glyph(RESOURCE_GLYPH[item.options[0].type], 18)}</span><small>${esc(item.choose ? 'A scelta' : item.byRole ? 'Per ruolo' : amountOf(item.options[0]))}</small></li>`).join('');
  return `<section class="hb-panel hb-today" aria-labelledby="hb-today-h"><div class="hb-today-top"><div><span class="hb-kicker">PREMIO DEL GIORNO</span><h3 id="hb-today-h">${esc(today.title)}</h3><p>${spec.choose ? 'Oggi scegli tu quale dei due ricevere.' : spec.byRole ? 'Il premio cambia con il ruolo della carriera a cui lo assegni.' : spec.options.length > 1 ? 'Se la carriera non ha una tesoreria, lo stesso valore arriva ai fondi personali.' : 'Bastano cinque minuti di gioco vero. È gratuito, una volta al giorno.'}</p></div>
    <div class="hb-today-side">${ready ? chip(today.claimed ? 'Nel deposito' : 'Già riscosso oggi', 'ok') : `<span class="hb-today-clock" data-hub-daily>${esc(clock(daily?.ms ?? 0))} di ${daily?.minutes ?? 5}:00</span>${bar(daily?.ms ?? 0, (daily?.minutes ?? 5) * 60000, 'Minuti di gioco di oggi')}`}
      ${canDouble && video && video.code !== 'not-configured' ? `<button type="button" class="hb-button is-quiet" data-hub-double="${esc(today.ledgerId)}"${video.available ? '' : ' disabled aria-disabled="true"'}>${glyph('mic', 16)}<span>Raddoppia con un video</span></button><small>Facoltativo, una sola volta. Il premio base è già tuo.</small>` : today.doubled ? chip('Raddoppiato', 'gold') : ''}</div></div>
    <ol class="hb-week" aria-label="I premi della settimana">${strip}</ol></section>`;
}

// The chests: the ones to open, the way to the next silver one, and the ones already opened with what they gave (ui/chest-scene.js shows the opening).
function chestCard(chest, busy) {
  const kind = CHEST_KINDS[chest.kind], left = chest.state !== 'disponibile';
  return `<li class="hb-chest is-${esc(chest.kind)}">${chestSvg(chest.kind, { size: 176, open: left })}<h4>${esc(kind.name)}</h4><small>${esc(CHEST_SOURCES[chest.source] ?? '')} · ${esc(dateText(chest.createdAt))}</small><small>${left ? 'Aperta a metà: i premi sono già tuoi.' : chest.kind === 'argento' ? 'Un buono sicuro e un premio estratto' : chest.kind === 'presidenziale' ? 'Abito completo, cornice e ambiente animati' : 'Tre oggetti importanti, garantiti'}</small><button type="button" class="hb-button is-main" data-hub-chest="${esc(chest.id)}"${busy ? ' disabled' : ''}>${left ? 'Guarda i premi' : 'Apri'}</button></li>`;
}
function chestsBlock(data, busy) {
  const all = data.chests ?? [], waiting = all.filter(item => item.state !== 'aperta'), opened = all.filter(item => item.state === 'aperta'), w = data.weekly;
  if (!all.length && !w?.enabled) return '';
  const week = w?.enabled ? `<div class="hb-weekly">${chestSvg('argento', { size: 84 })}<div><b>${w.done ? 'Cassa Argento della settimana ottenuta' : `Prossima Cassa Argento: ${w.claims} di ${w.need} premi del giorno`}</b><ol class="hb-steps" aria-hidden="true">${Array.from({ length: w.need }, (_, k) => `<li${k < w.claims ? ' class="is-on"' : ''}></li>`).join('')}</ol><p>${w.done ? `La prossima si conta da lunedì ${esc(dateText(Date.parse(`${w.sunday}T12:00:00Z`) + 86_400_000))}.` : `Riscuoti il premio del giorno in cinque giorni qualsiasi, da lunedì a domenica ${esc(dateText(`${w.sunday}T12:00:00Z`))}. Saltarne uno non azzera nulla.`}</p></div></div>` : '';
  return `<section class="hb-panel hb-chests" aria-labelledby="hb-chests-h"><div class="hb-head"><h3 id="hb-chests-h">Casse${waiting.length ? ` <span class="hb-count">${waiting.length}</span>` : ''}</h3><small>Restano qui finché non le apri</small></div>${waiting.length ? `<ul class="hb-chest-list">${waiting.map(item => chestCard(item, busy)).join('')}</ul>` : ''}${week}
    ${opened.length ? `<details class="hb-more"><summary>${glyph('bag', 16)}<span>Casse già aperte (${opened.length})</span></summary><div class="hb-more-body"><ul class="hb-opened">${opened.map(item => `<li>${chestSvg(item.kind, { size: 54, open: true })}<span><b>${esc(CHEST_KINDS[item.kind].name)}</b><small>${esc(dateText(item.openedAt, true))}: ${item.contents.map(prize => esc(prizeName(prize))).join(', ')}</small></span><button type="button" class="hb-button is-quiet is-small" data-hub-chest="${esc(item.id)}">Rivedi</button></li>`).join('')}</ul></div></details>` : ''}</section>`;
}

const careerLine = facts => [facts.office ?? 'Senza incarico', facts.place].filter(Boolean).join(' · ');
// The career open now and not online yet: said, with the way to bring it online (a prize goes only to a career the account holds).
const localCareer = snap => (snap.openCareer && !snap.data.careers.some(item => item.careerId === snap.openCareer) ? `<div class="hb-local"><p>La carriera aperta è solo su questo dispositivo. Portala online per poterle assegnare i premi.</p><button type="button" class="hb-button is-small" data-hub-link${snap.busy ? ' disabled aria-busy="true"' : ''}>Porta online</button></div>` : '');
function careerPicker(careers, chosen, openCareer, local) {
  if (!careers.length) return `<section class="hb-panel hb-careers">${empty('briefcase', 'Nessuna carriera online', 'Per assegnare un premio serve una carriera salvata online con questo account. I premi restano qui, senza fretta.')}${local}</section>`;
  return `<section class="hb-panel hb-careers" aria-labelledby="hb-careers-h"><div class="hb-head"><h3 id="hb-careers-h">A chi li assegni</h3><small>Un premio va a una sola carriera</small></div><div class="hb-career-list" role="radiogroup" aria-label="Carriera che riceve i premi">${careers.map(item => {
    const on = item.careerId === chosen;
    return `<button type="button" role="radio" aria-checked="${on}" class="hb-career${on ? ' is-on' : ''}" data-hub-career="${esc(item.careerId)}"${item.ended ? ' disabled aria-disabled="true"' : ''}><span class="hb-career-dot" aria-hidden="true"></span><span class="hb-career-text"><strong>${esc(item.name)}</strong><small>${esc(careerLine(item))}</small><small class="hb-career-meta">${item.ended ? 'Conclusa' : `<span>Settimana ${esc(item.week)}</span><span>Capitale ${esc(item.capital)}</span><span>Preparazione ${esc(item.prep)}</span>`}</small></span>${item.careerId === openCareer ? chip('Aperta ora', 'ok') : item.ended ? '' : `<small class="hb-career-role">${esc(ROLE[item.role] ?? '')}</small>`}</button>`;
  }).join('')}</div>${local}</section>`;
}

// What this career would really receive: the number before and after for the resources with a limit.
const effect = (option, facts) => (option.type === 'capital' || option.type === 'prep' ? `${resourceName(option.type)} da ${facts[option.type]} a ${facts[option.type] + option.gain}${option.partial ? ' (il limite è 100)' : ''}` : resourceName(option.type));
function voucherRow(voucher, facts, view, busy) {
  const list = voucher.payload.options, seen = facts ? voucherFor(voucher.payload, facts) : null, choose = Boolean(voucher.payload.choose), picked = view.options?.[voucher.ledgerId] ?? null, confirm = view.confirm === voucher.ledgerId;
  const main = seen?.best ?? list[0], chosen = choose ? (picked != null ? seen?.options[picked] ?? null : null) : main;
  const title = choose ? 'Premio a scelta' : `${amountOf(main)}`;
  const options = choose ? `<div class="hb-options" role="radiogroup" aria-label="Scegli il premio">${(seen?.options ?? list.map((item, index) => ({ ...item, index, ok: true }))).map(item => `<button type="button" role="radio" aria-checked="${picked === item.index}" class="hb-option${picked === item.index ? ' is-on' : ''}" data-hub-option="${esc(voucher.ledgerId)}|${item.index}"${item.ok ? '' : ' disabled aria-disabled="true"'}>${glyph(RESOURCE_GLYPH[item.type], 16)}<b>${esc(amountOf(item))}</b><small>${esc(item.ok ? resourceName(item.type) : REASONS[item.reason])}</small></button>`).join('')}</div>` : '';
  const why = facts && !seen.ok ? REASONS[seen.reason] ?? REASONS['non-applicabile'] : null;
  const can = Boolean(facts && !facts.ended && (choose ? chosen?.ok : seen.ok));
  return `<li class="hb-voucher${why ? ' is-blocked' : ''}${confirm ? ' is-confirm' : ''}" data-voucher="${esc(voucher.ledgerId)}"><span class="hb-voucher-art is-${esc(main?.type ?? 'funds')}">${glyph(choose ? 'split' : RESOURCE_GLYPH[main?.type] ?? 'star', 22)}</span>
    <div class="hb-voucher-text"><strong>${esc(title)}</strong>${choose ? '' : `<span>${esc(resourceName(main.type))}</span>`}<small>${esc(SOURCES[voucher.source] ?? 'Premio')} · ${esc(dateText(voucher.createdAt))}${voucher.expiresAt ? ` · scade il ${esc(dateText(voucher.expiresAt))}` : ' · non scade'}</small>${why ? `<small class="hb-why">${glyph('alert', 14)}<span>${esc(why)}. Resta nel deposito: puoi assegnarlo a un’altra carriera o più avanti.</span></small>` : ''}${options}
      ${confirm && can ? `<div class="hb-confirm" role="group" aria-label="Conferma"><p><b>${esc(facts.name)}</b> riceve <b>${esc(amountOf({ ...chosen, amount: chosen.gain }))}</b> · <span>${esc(effect(chosen, facts))}</span>. <span>L’assegnazione è definitiva.</span></p><div><button type="button" class="hb-button" data-hub-claim="${esc(voucher.ledgerId)}"${busy ? ' disabled aria-busy="true"' : ''}>Conferma</button><button type="button" class="hb-button is-quiet" data-hub-cancel>Annulla</button></div></div>` : ''}</div>
    ${confirm && can ? '' : `<button type="button" class="hb-button is-small" data-hub-assign="${esc(voucher.ledgerId)}"${can && !busy ? '' : ' disabled aria-disabled="true"'}>Assegna</button>`}</li>`;
}
function historyBlock(snap, careers) {
  if (!snap.history) return `<details class="hb-more" data-hub-history><summary>${glyph('clock', 16)}<span>Storico dei premi</span></summary><div class="hb-more-body">${loading(2)}</div></details>`;
  const nameOf = id => careers.find(item => item.careerId === id)?.name ?? (id && id !== 'deposito' ? 'Altra carriera' : '');
  const rows = snap.history.map(row => `<li><time datetime="${esc(row.at)}">${esc(dateText(row.at, true))}</time><span><b>${esc(KIND[row.kind] ?? row.kind)}</b>${row.option ? ` · ${esc(amountOf(row.option))} ${esc(resourceName(row.option.type))}` : ''}</span><small>${esc(SOURCES[row.source] ?? '')}${nameOf(row.careerId) ? ` · ${esc(nameOf(row.careerId))}` : ''}</small></li>`).join('');
  return `<details class="hb-more" data-hub-history open><summary>${glyph('clock', 16)}<span>Storico dei premi</span></summary><div class="hb-more-body">${rows ? `<ol class="hb-history">${rows}</ol>` : '<p class="hb-quiet">Ancora nessun premio.</p>'}</div></details>`;
}
export function renderDeposit(snap, rewards, view) {
  if (!snap.data) return snap.error ? empty('alert', 'Deposito non raggiungibile', snap.error === 'offline' ? 'Sei offline o il servizio non risponde. I tuoi premi sono al sicuro sul tuo account.' : 'Riprova tra poco: i tuoi premi sono al sicuro sul tuo account.', '<button type="button" class="hb-button" data-hub-refresh>Riprova</button>') : loading(4);
  const { data } = snap, chosen = view.career ?? snap.openCareer ?? data.careers.find(item => !item.ended)?.careerId ?? null;
  const facts = data.careers.find(item => item.careerId === chosen) ? view.factsOf(chosen) : null;
  const pending = data.vouchers.filter(item => item.state === 'pending'), assigned = data.vouchers.filter(item => item.state === 'assigned'), ready = facts ? view.claimable(chosen).length : 0;
  const filters = [['tutti', 'Tutti'], ['funds', 'Fondi'], ['treasury', 'Tesoreria'], ['capital', 'Capitale'], ['prep', 'Preparazione']], filter = view.filter ?? 'tutti';
  const shown = pending.filter(item => filter === 'tutti' || item.payload.options.some(option => option.type === filter));
  const visible = shown.slice(0, view.limit ?? 24);
  return `${notice(snap.message)}${rewards?.pendingAds ? `<p class="hb-notice is-warn" role="status">${glyph('clock', 16)}<span>${rewards.pendingAds === 1 ? 'Un video completato aspetta la conferma del servizio: il premio arriverà qui da solo.' : `${rewards.pendingAds} video completati aspettano la conferma del servizio: i premi arriveranno qui da soli.`}</span></p>` : ''}
    ${chestsBlock(data, snap.busy)}${todayCard(data, rewards)}
    <div class="hb-two"><section class="hb-panel" aria-labelledby="hb-vouchers-h"><div class="hb-head"><h3 id="hb-vouchers-h">Da assegnare <span class="hb-count">${pending.length}</span></h3>${ready > 1 ? `<button type="button" class="hb-button is-small" data-hub-claim-all="${esc(chosen)}"${snap.busy ? ' disabled aria-busy="true"' : ''}>Assegna i ${ready} adatti</button>` : ''}</div>
      ${pending.length > 3 ? `<div class="hb-filters" role="group" aria-label="Filtra per risorsa">${filters.map(([id, label]) => `<button type="button" class="hb-filter${filter === id ? ' is-on' : ''}" aria-pressed="${filter === id}" data-hub-filter="${id}">${label}</button>`).join('')}</div>` : ''}
      ${visible.length ? `<ul class="hb-vouchers">${visible.map(item => voucherRow(item, facts, view, snap.busy)).join('')}</ul>` : empty('bag', pending.length ? 'Nessun premio di questo tipo' : 'Il deposito è vuoto', pending.length ? 'Scegli un altro filtro.' : 'I premi del giorno, dei video, dei traguardi, delle casse e del tempo di gioco arrivano qui e ci restano finché non li assegni.')}
      ${shown.length > visible.length ? `<button type="button" class="hb-button is-quiet" data-hub-limit>Mostra altri ${number(shown.length - visible.length)}</button>` : ''}
      ${assigned.length ? `<div class="hb-assigned"><h4>In arrivo</h4><ul>${assigned.map(item => { const career = data.careers.find(row => row.careerId === item.careerId); return `<li>${glyph(RESOURCE_GLYPH[item.chosen?.type] ?? 'star', 16)}<span><b>${esc(amountOf(item.chosen))}</b> ${esc(resourceName(item.chosen?.type))}<small>${career ? esc(`${career.name}: lo riceve quando la apri`) : 'La carriera non c’è più'}</small></span>${career ? '' : `<button type="button" class="hb-button is-small" data-hub-release="${esc(item.ledgerId)}">Riporta nel deposito</button>`}</li>`; }).join('')}</ul></div>` : ''}</section>
    ${careerPicker(data.careers.map(item => (item.careerId === snap.openCareer ? { ...item, ...view.factsOf(item.careerId) } : item)), chosen, snap.openCareer, localCareer(snap))}</div>
    ${historyBlock(snap, data.careers)}`;
}
