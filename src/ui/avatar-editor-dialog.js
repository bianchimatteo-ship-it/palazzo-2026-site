// The full editor of the avatar from the Profile («Modifica avatar»): the SAME editor of the career creator (ui/career-wizard.js avatarEditor: face and traits, hair, beard, jackets, trousers, shoes, sash and
// accessories, watches and bracelets, earrings, piercings, proportions) in a dialog, with the whole figure updating at every choice. The pieces the player does not own are shown locked and lead to the shop (they
// are never applied); the face follows the gender of the character. The photo stays an ALTERNATIVE: a button opens the photo editor on the current choices. Loaded only when the dialog is opened.
import { avatarEditor } from './career-wizard.js?v=20261224-11';
import { trapFocus } from './focus-trap.js?v=20261224-11';
import { avatarFullSvg } from './stage-art.js?v=20261224-11';
import { avatarForGender, normalizeAvatar, randomAvatar, SHAPE_LIMIT } from '../core/avatar.js?v=20261224-11';

// Resolves with { avatar } (saved), { photo: avatar } (the player asks for the photo editor), { shop: tab } or null (cancelled).
export function openAvatarEditorDialog({ avatar, gender = null, title = 'Modifica avatar', photo = true, doc = globalThis.document } = {}) {
  return new Promise(resolve => {
    doc.querySelector('.avatar-dialog')?.remove();
    let current = avatarForGender(normalizeAvatar(avatar), gender);
    const root = doc.createElement('div');
    root.className = 'avatar-dialog'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', title);
    const body = () => avatarEditor({ avatar: current, gender }, null, { photo });
    const draw = () => { const scroll = root.querySelector('.avatar-dialog-body')?.scrollTop ?? 0; root.querySelector('.avatar-dialog-body').innerHTML = body(); root.querySelector('.avatar-dialog-body').scrollTop = scroll; };
    root.innerHTML = `<div class="avatar-dialog-sheet"><header><h2>${title}</h2><button type="button" class="ghost-button" data-avatar-dialog-close aria-label="Chiudi senza salvare">×</button></header><div class="avatar-dialog-body">${body()}</div><footer><button type="button" class="ghost-button" data-avatar-dialog-close>Annulla</button><button type="button" class="primary-button" data-avatar-dialog-save>Salva avatar</button></footer></div>`;
    let release = () => {};
    const finish = value => { root.remove(); release(); resolve(value); };
    root.addEventListener('click', event => {
      const t = event.target;
      if (t === root || t.closest('[data-avatar-dialog-close]')) return finish(null);
      if (t.closest('[data-avatar-dialog-save]')) return finish({ avatar: current });
      const shop = t.closest('[data-shop-open]'); if (shop) return finish({ shop: shop.dataset.shopOpen, product: shop.dataset.shopProduct ?? null });
      if (t.closest('[data-avatar-photo]')) return finish({ photo: current });
      if (t.closest('[data-avatar-random]')) { current = randomAvatar(Math.random, { gender }); return draw(); }
      if (t.closest('[data-avatar-shape-reset]')) { const { shape, ...rest } = current; current = normalizeAvatar(rest); return draw(); }
      const choice = t.closest('[data-avatar-field]');
      if (choice) { const { avatarField: field, avatarValue: value } = choice.dataset; current = avatarForGender({ ...current, [field]: value }, gender); draw(); root.querySelector(`[data-avatar-field="${field}"][data-avatar-value="${value}"]`)?.focus({ preventScroll: true }); }
    });
    root.addEventListener('input', event => {
      const slider = event.target.closest?.('[data-avatar-shape]'); if (!slider) return;
      const field = slider.dataset.avatarShape, value = Math.max(-SHAPE_LIMIT, Math.min(SHAPE_LIMIT, Math.round(Number(slider.value) || 0)));
      current = normalizeAvatar({ ...current, shape: { ...(current.shape ?? {}), [field]: value } });
      const out = root.querySelector(`[data-avatar-shape-out="${field}"]`); if (out) out.textContent = `${value > 0 ? '+' : ''}${value}`;
      const preview = root.querySelector('[data-avatar-preview]'); if (preview) preview.innerHTML = avatarFullSvg(current, { size: 300, label: 'Anteprima dell’avatar' });
      const reset = root.querySelector('[data-avatar-shape-reset]'); if (reset) reset.disabled = !current.shape;
    });
    doc.body.append(root);
    // focus inside (on «Salva avatar»), Tab kept inside, Escape = cancel, the page behind inert, focus back to «Modifica avatar» when it closes
    release = trapFocus(root, { onEscape: () => finish(null), initial: '[data-avatar-dialog-save]', doc });
  });
}
