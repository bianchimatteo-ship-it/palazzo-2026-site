// A screen that is already there is brought up to date in place: only what differs is touched. The nodes that stay keep their picture, their entrance already played, their scroll and the focus, so a redraw of the same
// screen never empties it and shows it again. (Used for the screens that are written whole, the menu and the creator of a career; the listeners of the interface are on the root, so reused nodes change nothing for them.)
const sameKind = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || (a.id === b.id && a.getAttribute('type') === b.getAttribute('type') && (a.nodeName !== 'IMG' || a.getAttribute('src') === b.getAttribute('src'))));   // (another picture is another element)
function patchElement(node, next) {
  const tag = node.tagName, writable = (tag === 'INPUT' || tag === 'TEXTAREA') && node.type !== 'file';
  // (a fold the player opened stays open; those of the creator of a career follow the screen, which remembers them)
  // read before anything is moved: patching the children takes them out of the new element, and a list would no longer know its choice
  const value = next.value, checked = next.checked, said = writable ? node.defaultValue : null, ticked = writable ? node.defaultChecked : null, spoken = writable ? next.defaultValue : null, marked = writable ? next.defaultChecked : null;
  for (const { name } of [...node.attributes]) if (!next.hasAttribute(name) && !(name === 'open' && tag === 'DETAILS' && !node.hasAttribute('data-wizard-more'))) node.removeAttribute(name);
  for (const { name, value: text } of [...next.attributes]) if (node.getAttribute(name) !== text) node.setAttribute(name, text);
  patchChildren(node, next);
  // what a control holds is what the new screen says; a field being written in keeps what the player is writing, unless the screen now says something else (a search emptied by a button)
  const writing = node === node.ownerDocument.activeElement;
  if (writable) {
    if ((!writing || said !== spoken) && node.value !== value) node.value = value;
    if ((!writing || ticked !== marked) && node.checked !== checked) node.checked = checked;
  }
  if (tag === 'SELECT' && !writing && node.value !== value) node.value = value;
}
function patchChildren(node, next) {
  const before = [...node.childNodes], after = [...next.childNodes];
  // (a node brought in is made again in this document: its picture starts to load at once, as with innerHTML)
  const made = wanted => node.ownerDocument.importNode(wanted, true);
  after.forEach((wanted, index) => {
    const current = before[index];
    if (!current) node.appendChild(made(wanted));
    else if (!sameKind(current, wanted)) node.replaceChild(made(wanted), current);
    else if (current.nodeType === 1) patchElement(current, wanted);
    else if (current.nodeValue !== wanted.nodeValue) current.nodeValue = wanted.nodeValue;
  });
  for (const extra of before.slice(after.length)) extra.remove();
}
export function patchDom(root, html) {
  const template = root.ownerDocument.createElement('template');
  template.innerHTML = html;
  patchChildren(root, template.content);
}
