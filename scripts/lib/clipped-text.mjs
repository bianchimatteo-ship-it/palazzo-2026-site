// Text that is REALLY clipped, measured in the page. Shared by scripts/audit-responsive-ui.mjs and the Multiplayer UI checks. `CLIPPED_TEXT` is a JavaScript expression evaluated in the browser; it returns
// { clipped: [...], ellipsized: n }.
//   CLIPPED = a box that hides (overflow hidden/clip, on either axis) a fragment of its own text: the position of every text fragment is measured (Range rects), not only the width of the box.
//   NOT a failure: an intentional ellipsis (text-overflow / line-clamp) whose full text stays in the DOM; a box with no height (a closed panel); a decorative box (aria-hidden, svg, canvas); a list folded behind its
//   visible «Mostra tutto» button (mobile-fold.js); a scroller (overflow auto/scroll is a navigation, not a cut). It never hides a problem with overflow-x or a tiny font: it reports it.
export const CLIPPED_TEXT = `(() => {
  const label = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0, 3).join('.') : '');
  const clipped = [], ellipsized = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('[hidden], [aria-hidden="true"], svg, canvas, .sr-only, .pp-sr, .visually-hidden')) continue;
    const s = getComputedStyle(el); const box = el.getBoundingClientRect();
    if (s.display === 'none' || s.visibility === 'hidden' || box.width < 2 || box.height < 2) continue;
    const cx = /(hidden|clip)/.test(s.overflowX), cy = /(hidden|clip)/.test(s.overflowY);
    if (!cx && !cy) continue;
    if (!(el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)) continue;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let cut = null;
    for (let node = walker.nextNode(); node && !cut; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue;
      const parent = node.parentElement; if (!parent || parent.closest('[hidden], [aria-hidden="true"], svg, option, script, style')) continue;
      const ps = getComputedStyle(parent); if (ps.display === 'none' || ps.visibility === 'hidden') continue;
      const range = document.createRange(); range.selectNodeContents(node);
      for (const q of range.getClientRects()) {
        if (q.width < 1 || q.height < 1) continue;
        if ((cx && (q.right > box.right + 1.5 || q.left < box.left - 1.5)) || (cy && (q.bottom > box.bottom + 1.5 || q.top < box.top - 1.5))) { cut = node.textContent.trim().slice(0, 30); break; }
      }
    }
    if (!cut) continue;
    const clamp = s.webkitLineClamp && s.webkitLineClamp !== 'none';
    const toggle = el.nextElementSibling; const folded = toggle?.matches?.('[data-fold-list]') && getComputedStyle(toggle).display !== 'none';
    if (s.textOverflow === 'ellipsis' || clamp || folded) { ellipsized.push({ el: label(el), text: cut }); continue; }
    clipped.push({ el: label(el), sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight, text: cut });
  }
  return { clipped, ellipsized: ellipsized.length };
})()`;
// A positive control: a fixture the probe MUST flag (and one it must not), injected and removed by the caller, so that a green run proves the detector works.
export const CLIP_FIXTURE = `(() => { const host = document.createElement('div'); host.id = '__clip-fixture'; host.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#fff;color:#000;font:16px sans-serif';
  host.innerHTML = '<div id="cf-cut" style="width:60px;overflow:hidden;white-space:nowrap">Un testo molto lungo che esce</div><div id="cf-cut-y" style="width:90px;height:20px;overflow:hidden">Un testo che va a capo su più righe e viene tagliato in altezza</div><div id="cf-ellipsis" style="width:60px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Un testo molto lungo che esce</div><div id="cf-scroll" style="width:60px;overflow-x:auto;white-space:nowrap">Un testo molto lungo che esce</div><div id="cf-fits" style="width:300px;overflow:hidden">Corto</div>';
  document.body.append(host); return true; })()`;
export const CLIP_FIXTURE_REMOVE = `(document.getElementById('__clip-fixture')?.remove(), true)`;
