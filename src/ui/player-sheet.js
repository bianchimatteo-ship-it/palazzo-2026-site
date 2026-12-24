// The profile of ANOTHER player, read only (GET /api/mp/users/<public name>/profile): what its owner lets this person see, the matches between players, and what can be done — challenge, add, report or block. Loaded the first time it is opened.
import { publicBody } from './hub-profile.js?v=20261224-13';
import { playEffect } from './profile-items.js?v=20261224-13';
import { empty, esc, glyph, loading, loadHubStyle, number } from './hub-kit.js?v=20261224-13';
import { trapFocus } from './focus-trap.js?v=20261224-13';

// `read` → { profile } or throws; `relation`: 'friend' | 'sent' | 'received' | 'none' | 'me'. Resolves with what the player chose: 'challenge', 'add', 'report' or null.
export async function openPlayerSheet({ name, read, relation = 'none', translate = () => {}, doc = globalThis.document }) {
  await loadHubStyle(doc); doc.querySelector('.hb-player')?.remove();
  const root = doc.createElement('div'); root.className = 'hb-overlay hb-player'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', `Profilo di ${name}`);
  const actions = relation === 'me' ? '' : `<div class="hb-form-foot">${relation === 'friend' ? `<button type="button" class="hb-button is-small" data-sheet="challenge">${glyph('duel', 16)}<span>Sfida</span></button>` : relation === 'none' ? '<button type="button" class="hb-button is-small" data-sheet="add">Aggiungi agli amici</button>' : `<span class="hb-chip">${relation === 'sent' ? 'Richiesta inviata' : 'Ti ha scritto: rispondi in Amici'}</span>`}<button type="button" class="hb-button is-quiet is-small" data-sheet="report">Segnala o blocca</button></div>`;
  const draw = body => { root.innerHTML = `<div class="hb-sheet is-player" tabindex="-1"><header class="hb-top"><div class="hb-top-text"><span class="hb-kicker">${relation === 'me' ? 'COME TI VEDONO GLI ALTRI' : 'GIOCATORE'}</span><h2 data-no-translate>${esc(name)}</h2></div><button type="button" class="hb-close" data-sheet="close" aria-label="Chiudi"><span aria-hidden="true">×</span></button></header><div class="hb-body">${body}</div></div>`; translate(root); };
  draw(loading(3)); doc.body.append(root);
  return new Promise(resolve => {
    let release = () => {}, open = true;
    const finish = value => { if (!open) return; open = false; root.remove(); release(); resolve(value); };
    root.addEventListener('click', event => { const choice = event.target.closest('[data-sheet]')?.dataset.sheet; if (event.target === root || choice === 'close') return finish(null); if (choice) finish(choice); });
    release = trapFocus(root, { onEscape: () => finish(null), initial: '[data-sheet="close"]', doc });
    read().then(({ profile: p }) => {
      if (!open) return;
      const numbers = `<section class="hb-panel"><div class="hb-head"><h3>Partite Multiplayer</h3></div><ul class="hb-stats is-row"><li><b>${number(p.played)}</b><small>Tra giocatori</small></li><li><b>${number(p.won)}</b><small>Vinte</small></li><li><b>${number(p.lost)}</b><small>Perse</small></li><li><b>${number(p.withYou)}</b><small>Giocate con te</small></li></ul></section>`;
      draw(publicBody(p, `${actions}${numbers}`)); root.querySelector('[data-sheet="close"]')?.focus({ preventScroll: true });
      if (p.equipped.ingresso) playEffect(p.equipped.ingresso, { host: root.querySelector('.hb-sheet'), caption: p.name, doc });
    }).catch(error => { if (!open) return; draw(`${error?.status === 404 || error?.code === 'no-profile' ? empty('shield', 'Profilo riservato', 'Questo giocatore mostra il profilo soltanto ai suoi amici, oppure a nessuno.') : empty('alert', 'Profilo non raggiungibile', 'Sei offline o il servizio non risponde: riprova fra poco.')}${actions}`); root.querySelector('[data-sheet="close"]')?.focus({ preventScroll: true }); });
  });
}
