// Chart interaction (one delegated listener for the whole page, no timers): pointing at, focusing or tapping a slice of a ring, a segment of a stacked bar or its legend line
// lights that category up in the chart and in its legend and dims the others; a tap pins it, a second tap releases it. Nothing here changes the data or draws anything:
// it only toggles classes on markup that chart-kit.js already produced.
const FIGURES = '.kit-donut, .kit-stack';
const PARTS = '.kit-arc, .kit-seg, .kit-legend li';
const partsOf = figure => ({ shapes: [...figure.querySelectorAll('.kit-arc, .kit-seg')], legend: [...figure.querySelectorAll('.kit-legend li')] });
function indexOfPart(figure, node) {
  const { shapes, legend } = partsOf(figure);
  const shape = shapes.indexOf(node), line = legend.indexOf(node);
  return shape >= 0 ? shape : line;
}
function paint(figure, index) {
  const { shapes, legend } = partsOf(figure);
  const on = Number.isInteger(index) && index >= 0;
  figure.classList.toggle('has-highlight', on);
  shapes.forEach((node, i) => node.classList.toggle('is-lit', on && i === index));
  legend.forEach((node, i) => node.classList.toggle('is-lit', on && i === index));
}
let installed = false;
export function installChartInteraction(root = document) {
  if (installed || !root?.addEventListener) return;
  installed = true;
  const resolve = event => { const node = event.target?.closest?.(PARTS); const figure = node?.closest?.(FIGURES); return node && figure ? { node, figure } : null; };
  const hold = new WeakMap();   // figure → pinned index
  root.addEventListener('pointerover', event => { const hit = resolve(event); if (hit && !hold.has(hit.figure)) paint(hit.figure, indexOfPart(hit.figure, hit.node)); });
  root.addEventListener('pointerout', event => { const figure = event.target?.closest?.(FIGURES); if (figure && !hold.has(figure)) paint(figure, -1); });
  root.addEventListener('focusin', event => { const hit = resolve(event); if (hit && !hold.has(hit.figure)) paint(hit.figure, indexOfPart(hit.figure, hit.node)); });
  root.addEventListener('focusout', event => { const figure = event.target?.closest?.(FIGURES); if (figure && !hold.has(figure)) paint(figure, -1); });
  root.addEventListener('click', event => {
    const hit = resolve(event);
    if (!hit) return;
    const index = indexOfPart(hit.figure, hit.node);
    if (hold.get(hit.figure) === index) { hold.delete(hit.figure); paint(hit.figure, -1); } else { hold.set(hit.figure, index); paint(hit.figure, index); }
    hit.figure.classList.remove('is-tapped'); void hit.figure.offsetWidth; hit.figure.classList.add('is-tapped');
  });
}
