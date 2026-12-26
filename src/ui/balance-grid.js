// The rows of figures (KPI) are drawn with as many columns as fit: with 6 figures and room for 5 the last one was left alone on a row of its own, under an empty strip. Here each strip is
// drawn again on rows as equal as possible (5+1 becomes 3+3, 4+1 becomes 3+2 with the last row as wide as the first): the order never changes, nothing is hidden, and a strip that already
// fills its rows is left as the stylesheet draws it. It runs after every drawing of the page and when the window changes width.
const STRIPS = '.sx-kpis, .fm-kpis, .night-kpis, .life-kpis, .life-verdict, .cd-kpis, .al-kpis, .sc-kpis, .cm-kpis, .cm-tiles, .margin-tiles, .rev-kpis, .pp-kpis, .pp-dash-kpis, .security-kpis, .preview-kpis, .ac-facts, .economy-strip, .hqc-resources, .cp-facts, .gov-glance-grid, .fin-tiles';
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// The sizes of the rows for `count` figures when at most `columns` fit on one: [5, 1] is never an answer, [3, 3] is.
export function rowsFor(count, columns) {
  const rows = Math.ceil(count / Math.max(1, columns)), base = Math.floor(count / rows), extra = count % rows;
  return Array.from({ length: rows }, (_, index) => base + (index < extra ? 1 : 0));
}
// Reading and writing are apart (ui/page-arrival.js reads the whole page once): `skip` says which strips are not looked at now.
const measured = new WeakSet();   // the strips already looked at while they were on the page
export function gridPlans(root, skip = () => false) {
  if (!root?.querySelectorAll || typeof getComputedStyle !== 'function') return [];
  const grids = [...root.querySelectorAll(STRIPS)].filter(grid => grid.closest('.page-wrap') && !grid.matches('.paper-scroll') && !skip(grid));
  for (const grid of grids) if (grid.dataset.balanced) { grid.style.gridTemplateColumns = ''; for (const item of grid.children) item.style.gridColumn = ''; delete grid.dataset.balanced; }
  // every reading first, every writing after: one single layout for the whole page
  return grids.map(grid => {
    const items = [...grid.children].filter(item => item.getClientRects().length), style = getComputedStyle(grid);
    if (items.length) measured.add(grid);
    if (items.length < 3 || style.display !== 'grid' || items.some(item => getComputedStyle(item).gridColumnEnd !== 'auto')) return null;
    const columns = style.gridTemplateColumns.split(' ').filter(size => parseFloat(size) > 1).length;
    return columns > 1 && items.length > columns && items.length % columns ? { grid, items, rows: rowsFor(items.length, columns) } : null;
  }).filter(Boolean);
}
export function applyGrids(plans) {
  for (const { grid, items, rows } of plans) {
    const units = rows.reduce((lcm, size) => lcm * size / gcd(lcm, size), 1);
    grid.style.gridTemplateColumns = `repeat(${units}, minmax(0, 1fr))`;
    grid.dataset.balanced = rows.join('+');
    let index = 0;
    for (const size of rows) for (let i = 0; i < size; i++) items[index++].style.gridColumn = `span ${units / size}`;
  }
  return plans.length;
}
export const balanceGrids = root => applyGrids(gridPlans(root));
let watching = false;
export function watchGrids(root) {
  if (watching || typeof addEventListener !== 'function') return;
  watching = true;
  let timer = 0, width = innerWidth;
  addEventListener('resize', () => { if (innerWidth === width) return; width = innerWidth; clearTimeout(timer); timer = setTimeout(() => balanceGrids(root), 80); });
  // a block that opens shows its strips for the first time: they are measured then
  // (a page just drawn sends one of these events for every block that is born open: its strips are already done)
  root.addEventListener('toggle', event => { const block = event.target; if (block?.open && [...block.querySelectorAll(STRIPS)].some(grid => !measured.has(grid))) balanceGrids(block); }, true);
}
