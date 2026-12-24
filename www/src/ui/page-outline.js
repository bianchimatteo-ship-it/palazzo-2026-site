// A long page on a phone or a tablet gets a small index under its title («In questa pagina»: the sections of the page as buttons that jump to them) and a «Torna su» at its end. Nothing is removed
// or moved: the index is added after the page is drawn, from the headings that are really on the page, and only when the page is long and has at least three sections; folded parts (<details>) and
// anything inside a dialog are never listed (nor a page with its own tabs that says `data-no-outline`: its headings are the names of the cards). A page that is short, or one with few sections, is left exactly as it was. On a computer (wider than 1100 px) nothing is added.
const MAX_CHIPS = 8;
const MIN_SECTIONS = 3;
let wired = false;
export const outlineApplies = () => typeof matchMedia === 'function' && matchMedia('(max-width: 1100px)').matches;
const clean = text => String(text ?? '').replace(/\s+/g, ' ').trim();
const shorten = text => (text.length > 26 ? `${text.slice(0, 25).trimEnd()}…` : text);

export function sectionsOf(content) {
  const visible = el => (el.closest('.is-far') || el.getClientRects().length > 0) && !el.closest('details:not([open]), [hidden], [aria-hidden="true"], dialog, [role="dialog"], .page-outline, [data-no-outline]');
  const heads = [...content.querySelectorAll('h2, h3')].filter(visible).map(el => ({ el, tag: el.tagName, text: clean(el.textContent) })).filter(item => item.text.length >= 3);
  const main = heads.filter(item => item.tag === 'H2');
  const pick = (main.length >= MIN_SECTIONS ? main : heads);
  const seen = new Set();
  return pick.filter(item => { if (seen.has(item.text)) return false; seen.add(item.text); return true; }).slice(0, MAX_CHIPS);
}

// (the parts of the page not drawn yet are listed on trust: once everything is drawn a heading that is not shown leaves the list, which is still closed)
export function pruneOutline(root) {
  const nav = root?.querySelector?.('[data-page-outline]'); if (!nav) return;
  const gone = [...nav.querySelectorAll('[data-outline-target]')].filter(chip => !root.querySelector(`#${CSS.escape(chip.dataset.outlineTarget)}`)?.getClientRects().length);
  if (!gone.length) return;
  for (const chip of gone) chip.remove();
  const count = nav.querySelector('summary b'); if (count) count.textContent = String(nav.querySelectorAll('[data-outline-target]').length);
}
// Reading and writing are apart: `planOutline` only reads (with the rest of the page, before anything is written), `addPageOutline` only writes. `saved`: the height taken away by the long lists folded in between.
export function planOutline(root) {
  const wrap = root?.querySelector?.('.page-wrap');
  const content = wrap?.querySelector(':scope > .subpage-content');
  if (!content || content.querySelector('[data-page-outline]') || !outlineApplies()) return null;
  const sections = sectionsOf(content);
  return sections.length < MIN_SECTIONS ? null : { wrap, content, sections, height: content.scrollHeight };
}
export function addPageOutline(root, plan = planOutline(root), saved = 0, { minScreens = 1.6 } = {}) {
  if (!plan || plan.height - saved < (globalThis.innerHeight || 800) * minScreens) return 0;
  const { wrap, content, sections } = plan;
  const page = wrap.dataset?.page ?? 'pagina';
  sections.forEach((item, index) => { if (!item.el.id) item.el.id = `po-${page}-${index}`; item.el.setAttribute('tabindex', '-1'); item.el.classList.add('po-target'); });
  const nav = document.createElement('nav');
  nav.className = 'page-outline'; nav.dataset.pageOutline = ''; nav.setAttribute('aria-label', 'In questa pagina');
  // one line, closed: the names of the sections open under it (a strip to scroll sideways under the tabs of the page was a third row of tabs)
  nav.innerHTML = `<details class="po-menu"><summary><span class="po-label">In questa pagina</span><b>${sections.length}</b><span class="fold-chevron" aria-hidden="true"></span></summary><div class="po-chips">${sections.map(item => `<button type="button" class="po-chip" data-outline-target="${item.el.id}" title="${clean(item.text).replace(/"/g, '&quot;')}">${shorten(item.text).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</button>`).join('')}</div></details>`;
  // under the page's own tabs when they are the first thing of the page (a strip that is a direct child), otherwise first
  const strip = content.querySelector(':scope > .gov-nav, :scope > .section-tabs, :scope > .sx-tabs');
  if (strip) strip.after(nav); else content.prepend(nav);
  const top = document.createElement('p');
  top.className = 'page-outline-top'; top.innerHTML = '<button type="button" class="ghost-button" data-outline-top>Torna su</button>';
  content.append(top);
  if (!wired) {
    wired = true;
    root.addEventListener('click', event => {
      const chip = event.target.closest?.('[data-outline-target]');
      if (chip) { chip.closest('details')?.removeAttribute('open'); const target = root.querySelector(`#${CSS.escape(chip.dataset.outlineTarget)}`); if (target) { target.scrollIntoView({ block: 'start', behavior: 'auto' }); target.focus({ preventScroll: true }); } return; }
      if (event.target.closest?.('[data-outline-top]')) { globalThis.scrollTo?.({ top: 0, behavior: 'auto' }); root.querySelector('.page-wrap h1')?.focus?.({ preventScroll: true }); }
    });
  }
  return sections.length;
}
