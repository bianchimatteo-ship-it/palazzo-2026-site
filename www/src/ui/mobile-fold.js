// Less scrolling on a phone: the long lists of cards (people of the party, deputies' groups, ministers, institutes, countries, laws, the catalogue of politicians…) are one column of cards each, and a page of them is ten or
// fourteen screens high. On a phone (≤600px) a list taller than a screen and a fifth is shown for most of a screen, with a «Mostra tutto» button under it that opens it for good (remembered while the
// page stays the same); the whole list is always in the page (a search, a check or a screen reader finds every card), only the height of the box is limited. On a computer nothing changes.
// It runs after every drawing of the page, from app.js, and only on a phone: the module is not part of the first screen.
const LISTS = '.pp-grid, .catalog-list, .obs-bars, .cabinet-grid, .contact-grid, .parliament-group-list, .dp-countries, .eu-grid, .law-board, .minister-list';
const open = new Set();   // lists the player has opened, by page and place in the page
let wired = false;
const label = (list, count) => `Mostra tutto (${count})`;
export const isPhone = () => typeof matchMedia === 'function' && matchMedia('(max-width: 600px)').matches;

// Reading and writing are apart (ui/page-arrival.js reads the whole page once): `skip` says which lists are not looked at now.
export function foldPlans(root, page = '', skip = () => false) {
  if (!isPhone() || !root?.querySelectorAll) return [];
  const view = globalThis.innerHeight || 800, limit = Math.round(view * .85), threshold = Math.round(view * 1.2), plans = [];
  if (!wired) {
    wired = true;
    root.addEventListener('click', event => {
      const button = event.target.closest?.('[data-fold-list]');
      if (!button) return;
      const list = button.previousElementSibling;
      const now = list.classList.toggle('is-capped');
      if (now) open.delete(button.dataset.foldList); else open.add(button.dataset.foldList);
      button.textContent = now ? button.dataset.foldAll : 'Mostra meno';
      button.setAttribute('aria-expanded', String(!now));
      if (now) list.scrollIntoView?.({ block: 'start', behavior: 'auto' });
    });
  }
  root.querySelectorAll('.page-wrap').forEach(wrap => {
    [...wrap.querySelectorAll(LISTS)].forEach((list, index) => {
      if (skip(list) || list.closest('[data-fold-list-host]') || list.nextElementSibling?.matches?.('[data-fold-list]')) return;
      if (list.children.length < 6) return;
      const height = list.getBoundingClientRect().height; if (height < threshold) return;
      const key = `${page}|${index}|${list.className}`; plans.push({ list, limit, height, key, capped: !open.has(key) });
    });
  });
  return plans;
}
export function applyFolds(plans) {
  for (const { list, limit, key, capped } of plans) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'fold-list-button'; button.dataset.foldList = key; button.dataset.foldAll = label(list, list.children.length);
      list.classList.add('fold-list'); list.style.setProperty('--fold-limit', `${limit}px`);
      list.classList.toggle('is-capped', capped);
      button.textContent = capped ? button.dataset.foldAll : 'Mostra meno'; button.setAttribute('aria-expanded', String(!capped));
      list.after(button);
  }
  return plans.length;
}
export const foldLongLists = (root, page = '') => applyFolds(foldPlans(root, page));
