// THE BOARD OF A RANKING: every player who is in it can be reached. On opening the first EIGHT are on screen and, right below them, the row of who is looking, wherever they are («Tu, 42° posto»). It stays there while the list scrolls and goes
// away when their real row comes into view, so the same person is never on screen twice. The places are the ones the server works out, a page at a time (worker-mp-social.js boardPage, worker-mp-career.js ladder); nothing is computed here.
// People come and go while the pages arrive: each page is asked with the last row already here on top (one row in common). If that row is no longer the same, the places have moved, and what is on screen is read again as a whole.
import { esc, num } from './sections-kit.js?v=20261226-3';
const VISIBLE = 8, PAGE = 50, MOST = 100, FAR = 150;
const boards = new Map(), DRAWN = new Set();
export const onBoardDrawn = fn => DRAWN.add(fn);
const print = row => `${row.name}|${row.score}|${row.played}`;
// `fetchPage(from, limit)` → { rows, total, own }; a row: { position, name, me, score, note, face } — `face(row, { still })` draws the portrait (`still`: without its own link, inside the strip that is already a button). `first`: what the page has already read.
export function setBoard(id, { fetchPage, face, unit = 'punti', first = null, key = '' }) {
  const had = boards.get(id); if (had && had.key === key && had.first === first) return had;
  const board = { id, key, first, fetchPage, face, unit, rows: first?.rows ?? [], total: first?.total ?? 0, own: first?.own ?? null, busy: false, error: '', top: 0 }; boards.set(id, board); return board;
}
export const dropBoards = () => boards.clear();

const line = (b, row, own = false) => `<${own ? 'div' : 'li'} class="rk-row${row.me ? ' is-me' : ''}${row.position <= 3 ? ` is-${row.position}` : ''}"${own ? '' : ` data-rk-pos="${row.position}"`}><b class="rk-pos">${num(row.position, 0)}</b><span class="rk-face">${b.face(row)}</span><span class="rk-who"><strong${row.reserved ? '' : ' data-no-translate'}>${esc(row.name ?? 'Giocatore')}</strong><small>${row.me ? '<em>Tu</em> ' : ''}${esc(row.note)}</small></span><span class="rk-score"><b>${num(row.score, 0)}</b><small>${esc(b.unit)}</small></span></${own ? 'div' : 'li'}>`;
const ownStrip = b => (b.own ? `<button type="button" class="rk-own" data-rk-go="${esc(b.id)}" aria-label="Vai alla tua posizione: ${b.own.position}° posto"><b class="rk-pos">${num(b.own.position, 0)}°</b><span class="rk-face">${b.face(b.own, { still: true })}</span><span class="rk-who"><strong>Tu, ${num(b.own.position, 0)}° posto</strong><small>${esc(b.own.note)}</small></span><span class="rk-score"><b>${num(b.own.score, 0)}</b><small>${esc(b.unit)}</small></span></button>` : '');
const listOf = b => { const start = b.rows[0]?.position ?? 1, end = b.rows.at(-1)?.position ?? 0;
  return `${start > 1 ? `<li class="rk-more"><button type="button" class="text-link" data-rk-prev="${esc(b.id)}">Posti precedenti</button><button type="button" class="text-link" data-rk-first="${esc(b.id)}">Torna al primo posto</button></li>` : ''}${b.rows.map(row => line(b, row)).join('')}${end < b.total ? `<li class="rk-more"><button type="button" class="text-link" data-rk-next="${esc(b.id)}">${b.busy ? 'Carico altri posti…' : b.error ? 'Riprova a caricare' : 'Mostra altri'}</button></li>` : ''}`; };
// Is the strip needed at the first drawing, before anything can be measured? Not when the real row is among the ones that fit.
const far = b => Boolean(b.own) && !b.rows.slice(0, VISIBLE + 1).some(row => row.me);
export function boardHtml(id, { label = 'Classifica', outside = '' } = {}) {
  const b = boards.get(id); if (!b?.rows.length) return '';
  const few = b.total <= VISIBLE + 1;
  return `<div class="rk-board${few ? ' is-short' : ''}${far(b) ? ' has-own' : ''}${outside && !b.own ? ' has-note' : ''}" data-rk="${esc(id)}"><ol class="rk-list" data-rk-list tabindex="0" aria-label="${esc(label)}">${listOf(b)}</ol>${ownStrip(b)}${outside && !b.own ? `<p class="rk-own rk-outside">${outside}</p>` : ''}</div><p class="rk-total" role="status">${b.total === 1 ? 'Un giocatore in classifica' : `${num(b.total, 0)} giocatori in classifica`}</p>`;
}
const hostsOf = b => (typeof document === 'undefined' ? [] : [...document.querySelectorAll(`[data-rk="${CSS.escape(b.id)}"]`)]);
// The strip shows as long as the real row is still further down, or its page has not come yet.
function measure(host, b) {
  const list = host.querySelector('[data-rk-list]'); if (!list) return; const real = list.querySelector('.is-me'), box = list.getBoundingClientRect(); if (!box.height) return;
  const start = b.rows[0]?.position ?? 1, waiting = b.own && (real ? real.getBoundingClientRect().top + 12 > box.bottom : b.own.position > (b.rows.at(-1)?.position ?? 0) || b.own.position < start);
  host.classList.toggle('has-own', Boolean(waiting)); const strip = host.querySelector('button.rk-own'); if (strip) { strip.inert = !waiting; strip.setAttribute('aria-hidden', String(!waiting)); }
}
function paint(b, { keep = null } = {}) {
  for (const host of hostsOf(b)) { const list = host.querySelector('[data-rk-list]'), mark = keep && list.querySelector(`[data-rk-pos="${keep}"]`), before = mark?.getBoundingClientRect().top; const top = list.scrollTop; list.innerHTML = listOf(b); list.scrollTop = top; if (keep) { const now = list.querySelector(`[data-rk-pos="${keep}"]`); if (now && before !== undefined) list.scrollTop += now.getBoundingClientRect().top - before; } b.top = list.scrollTop;
    const strip = host.querySelector('button.rk-own'), fresh = ownStrip(b); if (strip && fresh) strip.outerHTML = fresh; else if (strip) strip.remove(); else if (fresh) list.insertAdjacentHTML('afterend', fresh); const total = host.nextElementSibling; if (total?.matches('.rk-total')) total.textContent = `${num(b.total, 0)} giocatori in classifica`; measure(host, b); }
  DRAWN.forEach(fn => fn(hostsOf(b)));
}
// After a redraw of the page: the list goes back where it was.
export function settleBoards(root) { for (const host of root.querySelectorAll('[data-rk]')) { const b = boards.get(host.dataset.rk), list = host.querySelector('[data-rk-list]'); if (!b || !list) continue; list.scrollTop = b.top; measure(host, b); } }

async function range(b, from, to) { const parts = []; for (let at = from; at <= to; at += MOST) parts.push(b.fetchPage(at, Math.min(MOST, to - at + 1))); const pages = await Promise.all(parts), seen = new Set(), rows = []; for (const page of pages) for (const row of page.rows) if (!seen.has(row.position)) { seen.add(row.position); rows.push(row); } return { rows, total: pages.at(-1).total, own: pages.at(-1).own }; }
const take = (b, page) => { b.total = page.total; b.own = page.own; };
async function work(b, job) {
  if (b.busy) return false; b.busy = true; b.error = ''; for (const host of hostsOf(b)) host.setAttribute('aria-busy', 'true');
  let keep = null; try { keep = await job(); } catch { b.error = 'rete'; } finally { b.busy = false; for (const host of hostsOf(b)) host.removeAttribute('aria-busy'); }
  if (boards.get(b.id) === b) paint(b, { keep: typeof keep === 'number' ? keep : null }); return !b.error;
}
export const loadNext = id => { const b = boards.get(id), last = b?.rows.at(-1); if (!last || last.position >= b.total) return false; return work(b, async () => {
  const page = await b.fetchPage(last.position, PAGE + 1), common = page.rows[0];
  if (common && common.position === last.position && print(common) === print(last)) { b.rows = [...b.rows, ...page.rows.slice(1)]; take(b, page); return; }
  const start = b.rows[0].position, all = await range(b, start, last.position + PAGE); b.rows = all.rows; take(b, all);
}); };
const loadPrev = id => { const b = boards.get(id), first = b?.rows[0]; if (!first || first.position <= 1) return false; return work(b, async () => {
  const from = Math.max(1, first.position - PAGE), page = await range(b, from, first.position), common = page.rows.at(-1);
  if (common && common.position === first.position && print(common) === print(first)) b.rows = [...page.rows.slice(0, -1), ...b.rows]; else { const all = await range(b, from, b.rows.at(-1).position); b.rows = all.rows; } take(b, page); return first.position;
}); };
async function toFirst(id) { const b = boards.get(id); if (!b) return; await work(b, async () => { const page = await b.fetchPage(1, PAGE); b.rows = page.rows; take(b, page); }); for (const host of hostsOf(b)) { host.querySelector('[data-rk-list]').scrollTop = 0; measure(host, b); } }
// To the row of who is looking. Near: the pages in between are read. Far: a window around the place, from which the list goes on both ways.
export async function goToOwn(id) {
  const b = boards.get(id); if (!b?.own) return; const at = b.own.position, inside = () => b.rows.some(row => row.me);
  if (!inside()) await work(b, async () => { const last = b.rows.at(-1)?.position ?? 0, near = at > last && at - last <= FAR, all = await range(b, near ? b.rows[0].position : Math.max(1, at - 15), at + 20); b.rows = all.rows; take(b, all); });
  for (const host of hostsOf(b)) { const list = host.querySelector('[data-rk-list]'), row = list.querySelector('.is-me'); if (!row) continue; list.scrollTop += row.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientHeight / 2 + row.offsetHeight / 2; b.top = list.scrollTop; measure(host, b); list.focus({ preventScroll: true }); }
}
if (typeof document !== 'undefined') {
  document.addEventListener('scroll', event => { const list = event.target; if (!list?.matches?.('[data-rk-list]')) return; const host = list.closest('[data-rk]'), b = boards.get(host.dataset.rk); if (!b) return; b.top = list.scrollTop; measure(host, b); if (!b.busy && !b.error && b.rows.at(-1)?.position < b.total && list.scrollHeight - list.scrollTop - list.clientHeight < 400) loadNext(b.id); }, { capture: true, passive: true });
  document.addEventListener('toggle', event => { if (event.target?.open) settleBoards(event.target); }, true);   // (a board inside a closed section has no height to measure)
  document.addEventListener('click', event => { const t = event.target.closest?.('[data-rk-go],[data-rk-next],[data-rk-prev],[data-rk-first]'); if (!t) return; const d = t.dataset; if (d.rkGo) goToOwn(d.rkGo); else if (d.rkNext) loadNext(d.rkNext); else if (d.rkPrev) loadPrev(d.rkPrev); else toFirst(d.rkFirst); });
}
