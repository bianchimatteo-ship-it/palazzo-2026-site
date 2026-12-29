// The prize of the day as the player sees it: ready and not taken («Riscatta», «Più tardi»), just taken, and the one video that can double it. Drawings only, from the snapshot of rewards-service.js; used by the
// window of ui/app.js, the page of the rewards and the deposit (hub). The button of the video stays wherever the prize is, until it is doubled.
import { RESOURCE } from '../data/rewards-center.js?v=20261228-2';
import { esc } from './charts.js?v=20261228-2';

const value = option => (option.type === 'funds' || option.type === 'treasury' ? `+${Number(option.amount).toLocaleString('it-IT')} €` : `+${option.amount}`);
export const prizeLine = option => `<b class="daily-value">${esc(value(option))}</b> <span>${esc(RESOURCE[option.type]?.label ?? '')}</span>`;
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
const dayName = day => (day === today() ? 'Premio di oggi' : 'Premio in attesa');
const videoOn = snapshot => Boolean(snapshot?.ads) && snapshot.ads.code !== 'not-configured';

// what a ready prize holds and the button (or, for «Scegli tu», the two buttons) that takes it
function claimButtons(prize, busy) {
  const off = busy ? ' disabled aria-busy="true"' : '';
  if (prize.choose) return `<p class="daily-hint">Scegli tu quale ricevere.</p><div class="daily-choices">${prize.options.map((option, index) => `<button type="button" class="daily-choice" data-daily-claim="${esc(prize.day)}" data-daily-option="${index}"${off}><span>${prizeLine(option)}</span><em>Riscatta</em></button>`).join('')}</div>`;
  return `<p class="daily-what">${prizeLine(prize.options[0])}</p>${prize.byRole ? '<p class="daily-hint">Cambia con il ruolo della carriera a cui lo assegni.</p>' : prize.alternative ? '<p class="daily-hint">Senza tesoreria, lo stesso valore va ai fondi personali.</p>' : ''}<button type="button" class="primary-button daily-claim" data-daily-claim="${esc(prize.day)}"${off}>Riscatta</button>`;
}
export const doubleButton = (ledgerId, snapshot) => `<button type="button" class="daily-double" data-daily-double="${esc(ledgerId)}"><span aria-hidden="true">×2</span><b>Raddoppia con un video</b></button>`;
// the answer of a video for doubling, in words: the prize already taken is never at risk
export function doubleMessage(out) {
  if (out?.status === 'completed') return 'Premio raddoppiato: il secondo è nel Deposito premi.';
  if (out?.status === 'dismissed') return 'Video interrotto: niente raddoppio. Il premio base resta tuo e puoi riprovare.';
  if (out?.status === 'unavailable') return 'Nessun video disponibile adesso. Il premio base resta tuo: riprova più tardi.';
  if (out?.status === 'duplicate') return 'Questo premio è già stato raddoppiato.';
  if (out?.status === 'busy') return '';
  return out?.reason === 'sospeso' ? 'Video completato: il raddoppio arriva appena torna la rete.' : 'Il video non è andato a buon fine. Il premio base resta tuo: puoi riprovare.';
}
// the ready prizes and the ones that can still be doubled, for a page (`skip`: the voucher the page already offers elsewhere)
export function dailySection(snapshot, { skip = null, message = '' } = {}) {
  const ready = snapshot?.ready ?? [], twice = videoOn(snapshot) ? (snapshot.doublable ?? []).filter(item => item.ledgerId !== skip) : [];
  if (!ready.length && !twice.length && !message) return '';
  return `<div class="daily-section" data-daily-section>${[...ready].reverse().map(prize => `<div class="daily-ready" data-daily-ready="${esc(prize.day)}"><h4>${dayName(prize.day)}: pronto da riscattare</h4>${claimButtons(prize)}</div>`).join('')}${twice.map(item => `<div class="daily-ready is-taken"><h4>Premio del giorno riscattato</h4><p class="daily-what">${prizeLine(item.option)}</p>${doubleButton(item.ledgerId, snapshot)}</div>`).join('')}${message ? `<p class="daily-message" role="status">${esc(message)}</p>` : ''}</div>`;
}
// the window: `popup` = { day, phase: 'ready' | 'done', taken: option, ledgerId, deposit, message, busy }
export function renderDailyPopup(popup, snapshot) {
  if (!popup) return '';
  const prize = snapshot?.ready?.find(item => item.day === popup.day), done = popup.phase === 'done';
  if (!done && !prize) return '';
  const doubled = done && popup.ledgerId && !(snapshot?.doublable ?? []).some(item => item.ledgerId === popup.ledgerId);
  const body = !done ? `<strong class="reward-popup-amount" id="daily-popup-title">${dayName(popup.day)}</strong><p class="reward-popup-reason">Hai giocato ${snapshot.daily.minutes} minuti: il premio ti aspetta.</p>${claimButtons(prize, popup.busy)}<button type="button" class="secondary-button" data-daily-later>Più tardi</button>`
    : `<strong class="reward-popup-amount" id="daily-popup-title">Premio riscattato</strong>${popup.taken ? `<p class="daily-what">${prizeLine(popup.taken)}</p>` : ''}<p class="reward-popup-reason">${popup.deposit ? 'È nel Deposito premi: scegli tu la carriera quando vuoi.' : 'È nella tua carriera.'}</p>
      ${popup.ledgerId && videoOn(snapshot) && !doubled ? `${doubleButton(popup.ledgerId, snapshot)}<p class="daily-hint">Facoltativo, una sola volta. Il premio base è già tuo.</p>` : !popup.deposit && snapshot.daily.guest && videoOn(snapshot) ? '<p class="daily-hint">Il raddoppio con un video è disponibile con un account, dove il server può verificarlo.</p>' : ''}
      ${popup.message ? `<p class="daily-message" role="status">${esc(popup.message)}</p>` : ''}
      ${popup.deposit ? '<button type="button" class="secondary-button" data-hub-open="premi">Apri il deposito</button>' : ''}<button type="button" class="secondary-button" data-daily-later>Chiudi</button>`;
  return `<div class="reward-overlay" data-daily-overlay><aside class="reward-popup daily-popup is-gold" role="dialog" aria-modal="true" aria-labelledby="daily-popup-title" data-daily-popup="${esc(popup.phase)}"><div class="reward-popup-mark" aria-hidden="true">★</div><span class="section-kicker">Ricompensa giornaliera</span>${body}</aside></div>`;
}
