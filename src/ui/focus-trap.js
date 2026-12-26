// The keyboard and screen-reader behaviour every modal dialog of the game shares: the focus goes INTO the dialog when it opens (on the control named, or the first one), Tab and Shift+Tab stay inside it,
// Escape closes it, what is behind it is made inert while it is open (neither focus nor a screen reader reach it), and on closing the focus returns to the control that opened it (or, if the page was
// drawn again in the meantime, to the first control of the page).
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';
const usable = node => !node.disabled && node.tabIndex >= 0 && !node.closest('[hidden], [inert]') && !(node.type === 'hidden') && (node.offsetWidth || node.offsetHeight || node.getClientRects().length);
export const focusables = root => [...root.querySelectorAll(FOCUSABLE)].filter(usable);

// trapFocus(root, { onEscape, initial }) → release(). `initial` is a selector (or element) to focus first.
export function trapFocus(root, { onEscape = null, initial = null, doc = root.ownerDocument ?? globalThis.document } = {}) {
  const opener = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : null;
  const hidden = [];
  for (const sibling of [...doc.body.children]) {
    if (sibling === root || sibling.contains(root) || sibling.hasAttribute('inert')) continue;
    sibling.setAttribute('inert', ''); hidden.push(sibling);
  }
  const onKey = event => {
    if (event.key === 'Escape' && onEscape) { event.stopPropagation(); event.preventDefault(); onEscape(); return; }
    if (event.key !== 'Tab') return;
    const items = focusables(root);
    if (!items.length) { event.preventDefault(); root.focus?.(); return; }
    const first = items[0], last = items.at(-1), active = doc.activeElement;
    if (!root.contains(active)) { event.preventDefault(); first.focus(); return; }
    if (event.shiftKey && active === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
  };
  doc.addEventListener('keydown', onKey, true);
  const target = typeof initial === 'string' ? root.querySelector(initial) : initial;
  (target ?? focusables(root)[0] ?? root).focus?.({ preventScroll: true });
  return function release() {
    doc.removeEventListener('keydown', onKey, true);
    for (const node of hidden) node.removeAttribute('inert');
    const back = opener?.isConnected ? opener : null;
    try { (back ?? focusables(doc.body)[0])?.focus?.({ preventScroll: true }); } catch { /* gone */ }
  };
}
