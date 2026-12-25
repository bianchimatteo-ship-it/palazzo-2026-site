// THE THANK-YOU OF AN UPDATE: one window on the opening page, the first time an account comes in after the update, with two extra spins of the wheel. Which campaign it is, who has already seen it and who has claimed it is written by the
// Worker (worker-wheel.js, CAMPAIGN): this file draws the window and sends one request. Closed without claiming it does not come back: the card on the opening page (ui/menu.js) opens it again until midnight.
import { loadHubStyle, esc, glyph } from './hub-kit.js?v=20261225-9';
import { leftText, wheelArt } from './hub-rewards.js?v=20261225-9';
import { trapFocus } from './focus-trap.js?v=20261225-9';

const LATE = 'Il servizio non ha risposto. Riprova: i giri extra si riscattano una volta sola, non ne perdi e non ne ricevi il doppio.';
const body = (state, wheel, now) => {
  const clock = `<p class="pday-left">${glyph('clock', 16)}<span>Valgono solo oggi: mancano <b data-thanks-left data-no-translate>${leftText(wheel.resetAt - now())}</b></span></p>`;
  if (state.done) return `<p class="pday-name">Ruota di Politicando</p><h2 id="pday-h">I 2 giri extra sono tuoi</h2><p id="pday-t">Li trovi nella Ruota, insieme al giro gratuito di oggi. Quelli non usati scadono a mezzanotte.</p>${clock}<div class="pday-do is-one"><button type="button" class="primary-button is-hero" data-thanks="go">Vai alla Ruota</button></div>`;
  return `<p class="pday-name">Aggiornamento</p><h2 id="pday-h">Grazie per continuare a giocare a Politicando 2026!</h2><p>Questo aggiornamento porta tantissime nuove funzioni, miglioramenti e ricompense. Siamo solo all’inizio: grazie per il tuo supporto e per far parte della nostra community.</p>
    <p id="pday-t"><b>Per festeggiare hai due giri extra alla Ruota, in aggiunta al giro gratuito di oggi.</b></p>${clock}${state.error ? `<p class="pday-warn" role="alert">${esc(state.error)}</p>` : ''}
    <div class="pday-do"><button type="button" class="primary-button is-hero" data-thanks="claim"${state.busy ? ' disabled aria-busy="true"' : ''}>${state.busy ? 'Un momento…' : 'Riscatta i 2 giri extra'}</button><button type="button" class="hb-button is-quiet" data-thanks="close">Più tardi</button></div><p class="pday-fine">Fino a mezzanotte li ritrovi nella pagina iniziale.</p>`;
};
// `claim()` asks the Worker and gives { ok, wheel, error }. Resolves with 'ruota' when the player goes to the wheel, otherwise 'chiusa'.
export async function openThanks({ wheel, claim, now = Date.now, translate = () => {}, doc = document }) {
  await loadHubStyle(doc); if (doc.querySelector('[data-update-thanks]')) return 'chiusa';
  return new Promise(resolve => {
    const root = doc.createElement('div'), state = { busy: false, done: false, error: '' }; root.className = 'pday-overlay hb-scope'; root.dataset.updateThanks = wheel.campaign.id; let data = wheel, release = null;
    root.innerHTML = `<section class="pday-card is-thanks" role="dialog" aria-modal="true" aria-labelledby="pday-h" aria-describedby="pday-t"><button type="button" class="pday-x" data-thanks="close" aria-label="Chiudi"><span aria-hidden="true">×</span></button><div class="pday-art" aria-hidden="true">${wheelArt('free')}<b class="pday-plus" data-no-translate>+2</b></div><div class="pday-text"></div></section>`;
    const text = root.querySelector('.pday-text'), draw = focus => { text.innerHTML = body(state, data, now); translate(root); if (focus) text.querySelector('.primary-button')?.focus({ preventScroll: true }); };
    const clock = setInterval(() => { const left = data.resetAt - now(), el = text.querySelector('[data-thanks-left]'); if (left <= 0) return finish('chiusa'); if (el) el.textContent = leftText(left); }, 1000);
    const finish = answer => { if (!root.isConnected) return; clearInterval(clock); release?.(); root.remove(); resolve(answer); };
    root.addEventListener('click', async event => {
      const what = event.target.closest('[data-thanks]')?.dataset.thanks; if (event.target === root || what === 'close') return finish('chiusa'); if (what === 'go') return finish('ruota');
      if (what !== 'claim' || state.busy) return;
      state.busy = true; state.error = ''; draw(); const out = await claim(); state.busy = false; if (out.wheel) data = out.wheel; state.done = out.ok; state.error = out.ok ? '' : out.error || LATE; draw(true);
    });
    draw(); doc.body.append(root); release = trapFocus(root, { onEscape: () => finish('chiusa'), initial: '[data-thanks="claim"], [data-thanks="go"]', doc });
  });
}
