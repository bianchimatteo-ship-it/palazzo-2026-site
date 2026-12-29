// The strips of tabs that go on beyond the edge of the screen: the side that hides something fades and shows a small arrow (a real press moves the strip by most of its width). No bar, no extra height.
// `data-more` says which side hides something: "l", "r" or "l r". One listener for the page; a strip is measured again when it is scrolled, resized or redrawn.
const STRIPS = '.section-subnav, .mpn-places, .sx-tabs';
const measure = el => {
  const room = el.scrollWidth - el.clientWidth, more = room < 6 ? '' : `${el.scrollLeft > 6 ? 'l ' : ''}${el.scrollLeft < room - 6 ? 'r' : ''}`.trim();
  if ((el.dataset.more ?? '') !== more) { if (more) el.dataset.more = more; else delete el.dataset.more; }
};
let queued = 0; const all = () => { queued = 0; for (const el of document.querySelectorAll(STRIPS)) measure(el); };
const later = () => { queued ||= (globalThis.requestAnimationFrame ?? (run => setTimeout(run, 16)))(all); };
let on = false;
export function watchStrips() {
  if (!on && typeof document !== 'undefined') {
    on = true;
    document.addEventListener('scroll', event => { if (event.target.matches?.(STRIPS)) measure(event.target); }, { capture: true, passive: true });
    window.addEventListener('resize', later);
    // a press on the faded edge moves the strip: the arrow is drawn there
    document.addEventListener('click', event => {
      const el = event.target.closest?.('[data-more]'); if (!el || !el.matches(STRIPS)) return;
      const box = el.getBoundingClientRect(), more = el.dataset.more.split(' '), way = more.includes('r') && event.clientX > box.right - 30 ? 1 : more.includes('l') && event.clientX < box.left + 30 && event.clientX > 0 ? -1 : 0;
      if (!way) return; event.preventDefault(); event.stopPropagation(); el.scrollBy({ left: way * el.clientWidth * .7, behavior: document.documentElement.dataset.uiMotion === 'off' ? 'auto' : 'smooth' });
    }, true);
  }
  later();
}
