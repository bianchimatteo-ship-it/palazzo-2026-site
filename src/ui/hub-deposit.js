// «Deposito premi»: the prize of the day and its week, the vouchers waiting, the career that receives them with what it would really get, the prizes by state (to take, to unlock, taken, expired). A drawing from the snapshot of deposit-service.js.
import { REASONS, SOURCES, voucherFor } from '../data/rewards-center.js?v=20261224-2';
import { CHEST_KINDS, CHEST_SOURCES } from '../data/chests.js?v=20261224-2';
import { chestSvg } from './prize-art.js?v=20261224-2';
import { natureOf, prizeName } from './prize-view.js?v=20261224-2';
import { FREE } from '../data/pass-season.js?v=20261224-2';
import { levelTotal } from './hub-pass.js?v=20261224-2';
import { ACHIEVEMENTS, TIERS } from '../data/achievements.js?v=20261224-2';
import { medal } from './profile-art.js?v=20261224-2';
import { tierPrize } from './hub-achievements.js?v=20261224-2';
import { amountOf, bar, chip, dateText, empty, esc, glyph, loading, notice, number, RESOURCE_GLYPH, resourceName } from './hub-kit.js?v=20261224-2';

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
    <ol class="hb-week" aria-label="I premi della settimana">${strip}</ol>${weekChest(data.weekly)}</section>`;
}

// The chests: the ones to open, the way to the next silver one, and the ones already opened with what they gave (ui/chest-scene.js shows the opening).
function chestCard(chest, busy) {
  const kind = CHEST_KINDS[chest.kind], left = chest.state !== 'disponibile';
  return `<li class="hb-chest is-${esc(chest.kind)}">${chestSvg(chest.kind, { size: 176, open: left })}<div class="hb-chest-text"><h4>${esc(kind.name)}</h4><small>${esc(CHEST_SOURCES[chest.source] ?? '')} · ${esc(dateText(chest.createdAt))}</small><small>${left ? 'Aperta a metà: i premi sono già tuoi.' : natureOf(chest.kind, chest.edition)}</small></div><button type="button" class="hb-button is-main" data-hub-chest="${esc(chest.id)}"${busy ? ' disabled' : ''}>${left ? 'Guarda i premi' : 'Apri'}</button></li>`;
}
// the way to the silver chest of the week, under the prizes of the days that fill it
function weekChest(w) {
  if (!w?.enabled) return '';
  return `<div class="hb-weekly">${chestSvg('argento', { size: 64 })}<div><b>${w.done ? 'Cassa Argento della settimana ottenuta' : `Prossima Cassa Argento: ${w.claims} di ${w.need} premi del giorno`}</b><ol class="hb-steps" aria-hidden="true">${Array.from({ length: w.need }, (_, k) => `<li${k < w.claims ? ' class="is-on"' : ''}></li>`).join('')}</ol><small>${w.done ? `La prossima si conta da lunedì ${esc(dateText(Date.parse(`${w.sunday}T12:00:00Z`) + 86_400_000))}.` : `Cinque giorni qualsiasi entro domenica ${esc(dateText(`${w.sunday}T12:00:00Z`))}.`}</small></div></div>`;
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
// ---------- the four states of a prize: one page at a time, each with its number. Nothing is counted here: the vouchers, the chests, the week and the history are the answers of the Worker ----------
const stepRow = ({ art, title, text, value, max, gives, action = '' }) => `<li class="hb-step"><span class="hb-step-art">${art}</span><div><b>${esc(title)}</b>${bar(value, max, title)}<small>${esc(text)}</small></div><span class="hb-step-gives">${glyph('trophy', 14)}<span>${esc(gives)}</span></span>${action}</li>`;
// what comes next, the nearest first: the prize of the day, the chest of the week, the next free level of the Pass, the achievements already begun
export function nextPrizes(snap, rewards, pass) {
  const rows = [], { data } = snap, daily = rewards?.daily, w = data?.weekly, taken = data?.today?.claimed || ['claimed', 'claimed-elsewhere'].includes(daily?.state);
  if (data?.today && !taken) { const max = (daily?.minutes ?? 5) * 60000, value = Math.min(daily?.ms ?? 0, max); rows.push({ part: value / max, art: glyph('clock', 24), title: 'Premio del giorno', value, max, text: `${clock(value)} di ${daily?.minutes ?? 5}:00 minuti di gioco`, gives: data.today.title }); }
  if (w?.enabled && !w.done) rows.push({ part: w.claims / w.need, art: chestSvg('argento', { size: 52 }), title: 'Cassa Argento della settimana', value: w.claims, max: w.need, text: `${w.claims} di ${w.need} premi del giorno`, gives: 'Cassa Argento' });
  if (pass?.season?.state === 'in-corso') { const row = FREE.find(item => item.level > pass.level); if (row) { const max = levelTotal(pass, row.level); rows.push({ part: pass.xp / max, art: glyph('route', 24), title: `Politicando Pass, livello ${row.level}`, value: pass.xp, max, text: `${number(pass.xp)} di ${number(max)} XP`, gives: row.voucher && !row.chest ? `${amountOf(row.voucher)} ${resourceName(row.voucher.type)}` : row.name, action: '<button type="button" class="hb-button is-quiet is-small" data-hub-tab="pass">Apri il Pass</button>' }); } }
  const known = snap.achievements;
  if (known) for (const def of ACHIEVEMENTS) { const tier = known.unlocked.filter(item => item.id === def.id).length, value = known.values[def.id] ?? 0; if (tier > 3 || !value) continue; const max = def.steps[tier]; rows.push({ part: value / max, art: medal(def.category, tier, { size: 44 }), title: `${def.name}, ${TIERS[tier]}`, value, max, text: `${number(Math.min(value, max))} di ${number(max)}`, gives: tierPrize(tier), goal: true }); }
  rows.sort((a, b) => Number(Boolean(a.goal)) - Number(Boolean(b.goal)) || b.part - a.part);
  return rows;
}
const HISTORY_PAGE = 30;
const historyRows = (rows, careers) => { const nameOf = id => careers.find(item => item.careerId === id)?.name ?? (id && id !== 'deposito' ? 'Altra carriera' : ''); return `<ol class="hb-history">${rows.map(row => `<li><time datetime="${esc(row.at)}">${esc(dateText(row.at, true))}</time><span><b>${esc(KIND[row.kind] ?? row.kind)}</b>${row.option ? ` · ${esc(amountOf(row.option))} ${esc(resourceName(row.option.type))}` : ''}</span><small>${esc(SOURCES[row.source] ?? '')}${nameOf(row.careerId) ? ` · ${esc(nameOf(row.careerId))}` : ''}</small></li>`).join('')}</ol>`; };
const openedList = opened => (opened.length ? `<section class="hb-panel" aria-labelledby="hb-opened-h"><div class="hb-head"><h3 id="hb-opened-h">Casse già aperte <span class="hb-count">${opened.length}</span></h3></div><ul class="hb-opened">${opened.map(item => `<li>${chestSvg(item.kind, { size: 54, open: true })}<span><b>${esc(CHEST_KINDS[item.kind].name)}</b><small>${esc(dateText(item.openedAt, true))}: ${item.contents.map(prize => esc(prizeName(prize))).join(', ')}</small></span><button type="button" class="hb-button is-quiet is-small" data-hub-chest="${esc(item.id)}">Rivedi</button></li>`).join('')}</ul></section>` : '');
const quiet = (icon, title, text) => `<div class="hb-quiet-empty"><span>${glyph(icon, 22)}</span><div><b>${esc(title)}</b><p>${esc(text)}</p></div></div>`;

export function renderDeposit(snap, rewards, view, pass = null) {
  if (!snap.data) return snap.error ? empty('alert', 'Deposito non raggiungibile', snap.error === 'offline' ? 'Sei offline o il servizio non risponde. I tuoi premi sono al sicuro sul tuo account.' : 'Riprova tra poco: i tuoi premi sono al sicuro sul tuo account.', '<button type="button" class="hb-button" data-hub-refresh>Riprova</button>') : loading(4);
  const { data } = snap, chosen = view.career ?? snap.openCareer ?? data.careers.find(item => !item.ended)?.careerId ?? null;
  const facts = data.careers.find(item => item.careerId === chosen) ? view.factsOf(chosen) : null;
  const pending = data.vouchers.filter(item => item.state === 'pending'), assigned = data.vouchers.filter(item => item.state === 'assigned'), ready = facts ? view.claimable(chosen).length : 0;
  const chests = data.chests ?? [], waiting = chests.filter(item => item.state !== 'aperta'), opened = chests.filter(item => item.state === 'aperta'), next = nextPrizes(snap, rewards, pass);
  const history = snap.history, expired = history?.filter(row => row.kind === 'scadenza') ?? [], taken = history?.filter(row => ['consegna', 'rimborso'].includes(row.kind)) ?? [];
  const counts = { disponibili: waiting.length + pending.length + assigned.length, sbloccare: next.length, riscattati: history ? taken.length + opened.length : null, scaduti: history ? expired.length : null };
  const state = view.state ?? 'disponibili';
  const states = `<div class="hb-states" role="group" aria-label="Stato dei premi">${[['disponibili', 'Disponibili', 'bag'], ['sbloccare', 'Da sbloccare', 'route'], ['riscattati', 'Riscattati', 'shield'], ['scaduti', 'Scaduti', 'clock']].map(([id, label, icon]) => `<button type="button" class="hb-state is-${id}${state === id ? ' is-on' : ''}" aria-pressed="${state === id}" data-hub-state="${id}">${glyph(icon, 18)}<span>${label}</span><b>${counts[id] == null ? '…' : number(counts[id])}</b></button>`).join('')}</div>`;
  const filters = [['tutti', 'Tutti'], ['funds', 'Fondi'], ['treasury', 'Tesoreria'], ['capital', 'Capitale'], ['prep', 'Preparazione']], filter = view.filter ?? 'tutti';
  const shown = pending.filter(item => filter === 'tutti' || item.payload.options.some(option => option.type === filter)), visible = shown.slice(0, view.limit ?? 24);
  const pages = {
    disponibili: () => `${waiting.length ? `<section class="hb-panel hb-chests" aria-labelledby="hb-chests-h"><div class="hb-head"><h3 id="hb-chests-h">Casse da aprire <span class="hb-count">${waiting.length}</span></h3><small>Restano qui finché non le apri</small></div><ul class="hb-chest-list">${waiting.map(item => chestCard(item, snap.busy)).join('')}</ul></section>` : ''}
    ${pending.length || assigned.length ? `<div class="hb-two"><section class="hb-panel" aria-labelledby="hb-vouchers-h"><div class="hb-head"><h3 id="hb-vouchers-h">Da assegnare <span class="hb-count">${pending.length}</span></h3>${ready > 1 ? `<button type="button" class="hb-button is-small" data-hub-claim-all="${esc(chosen)}"${snap.busy ? ' disabled aria-busy="true"' : ''}>Assegna i ${ready} adatti</button>` : ''}</div>
      ${pending.length > 3 ? `<div class="hb-filters is-strip" role="group" aria-label="Filtra per risorsa">${filters.map(([id, label]) => `<button type="button" class="hb-filter${filter === id ? ' is-on' : ''}" aria-pressed="${filter === id}" data-hub-filter="${id}">${label}</button>`).join('')}</div>` : ''}
      ${visible.length ? `<ul class="hb-vouchers">${visible.map(item => voucherRow(item, facts, view, snap.busy)).join('')}</ul>` : pending.length ? quiet('bag', 'Nessun premio di questo tipo', 'Scegli un altro filtro.') : quiet('shield', 'Tutto assegnato', 'I premi qui sotto arrivano alla loro carriera appena la apri.')}
      ${shown.length > visible.length ? `<button type="button" class="hb-button is-quiet" data-hub-limit>Mostra altri ${number(shown.length - visible.length)}</button>` : ''}
      ${assigned.length ? `<div class="hb-assigned"><h4>In arrivo</h4><ul>${assigned.map(item => { const career = data.careers.find(row => row.careerId === item.careerId); return `<li>${glyph(RESOURCE_GLYPH[item.chosen?.type] ?? 'star', 16)}<span><b>${esc(amountOf(item.chosen))}</b> ${esc(resourceName(item.chosen?.type))}<small>${career ? esc(`${career.name}: lo riceve quando la apri`) : 'La carriera non c’è più'}</small></span>${career ? '' : `<button type="button" class="hb-button is-small" data-hub-release="${esc(item.ledgerId)}">Riporta nel deposito</button>`}</li>`; }).join('')}</ul></div>` : ''}</section>
    ${careerPicker(data.careers.map(item => (item.careerId === snap.openCareer ? { ...item, ...view.factsOf(item.careerId) } : item)), chosen, snap.openCareer, localCareer(snap))}</div>` : ''}
    ${counts.disponibili ? '' : quiet('bag', 'Nessun premio da ritirare adesso', 'Quando ne vinci uno lo trovi qui e ci resta finché non lo assegni. I prossimi sono in «Da sbloccare».')}`,
    sbloccare: () => `<section class="hb-panel" aria-labelledby="hb-next-h"><div class="hb-head"><h3 id="hb-next-h">I prossimi premi</h3><small>Dal più vicino</small></div>${next.length ? `<ol class="hb-steps-list">${next.slice(0, view.allNext ? 99 : 7).map(stepRow).join('')}</ol>${next.length > 7 && !view.allNext ? `<button type="button" class="hb-button is-quiet is-small" data-hub-next>Mostra altri ${number(next.length - 7)}</button>` : ''}` : quiet('route', 'Nessun premio in corso', 'Domani c’è un nuovo premio del giorno.')}<div class="hb-form-foot"><button type="button" class="hb-button is-quiet is-small" data-hub-tab="traguardi">Vedi tutti i traguardi</button></div></section>`,
    riscattati: () => (!history ? loading(3) : `${openedList(opened)}<section class="hb-panel" aria-labelledby="hb-taken-h"><div class="hb-head"><h3 id="hb-taken-h">Premi accreditati <span class="hb-count">${number(taken.length)}</span></h3></div>${taken.length ? historyRows(taken.slice(0, view.taken ?? HISTORY_PAGE), data.careers) : quiet('shield', 'Ancora nessun premio accreditato', 'Qui resta l’elenco di quello che le tue carriere hanno ricevuto.')}${taken.length > (view.taken ?? HISTORY_PAGE) ? `<button type="button" class="hb-button is-quiet is-small" data-hub-taken>Mostra i precedenti</button>` : ''}</section>
      <details class="hb-more" data-hub-history><summary>${glyph('clock', 16)}<span>Tutti i movimenti</span></summary><div class="hb-more-body">${history.length ? historyRows(history, data.careers) : '<p class="hb-quiet">Ancora nessun premio.</p>'}</div></details>`),
    scaduti: () => (!history ? loading(2) : `<section class="hb-panel" aria-labelledby="hb-expired-h"><div class="hb-head"><h3 id="hb-expired-h">Premi scaduti <span class="hb-count">${number(expired.length)}</span></h3></div>${expired.length ? historyRows(expired, data.careers) : quiet('shield', 'Nessun premio è scaduto', 'I premi e le casse del deposito non hanno scadenza, tranne quelli che la riportano sulla scheda.')}</section>`)
  };
  return `${notice(snap.message)}${rewards?.pendingAds ? `<p class="hb-notice is-warn" role="status">${glyph('clock', 16)}<span>${rewards.pendingAds === 1 ? 'Un video completato aspetta la conferma del servizio: il premio arriverà qui da solo.' : `${rewards.pendingAds} video completati aspettano la conferma del servizio: i premi arriveranno qui da soli.`}</span></p>` : ''}
    ${states}${state === 'sbloccare' ? todayCard(data, rewards) : ''}${pages[state]()}${state === 'disponibili' ? todayCard(data, rewards) : ''}`;
}
