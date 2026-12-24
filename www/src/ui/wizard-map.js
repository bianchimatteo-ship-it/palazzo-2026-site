// The map of the career wizard: Italy with its 20 regions (the same ISTAT boundaries of the national maps, src/data/real/italy-boundaries.json), then the region chosen, drawn large with its provinces. It only chooses: the region goes in the
// same field as the list beside it, the province in the same filter. One stop for the Tab key, then the arrows move to the nearest area in that direction; Enter or Space chooses. Every area says its name and how many comuni it has.
import { esc } from './charts.js?v=20261224-13';

const numbers = d => { const out = []; let x = 0, y = 0, sx = 0, sy = 0; for (const [, c, args] of d.matchAll(/([MlLzZ])([^MlLzZ]*)/g)) { if (c === 'z' || c === 'Z') { x = sx; y = sy; continue; } const n = args.trim().split(/[\s,]+|(?=-)/).filter(Boolean).map(Number); for (let i = 0; i + 1 < n.length; i += 2) { if (c === 'l') { x += n[i]; y += n[i + 1]; } else { x = n[i]; y = n[i + 1]; if (i === 0) { sx = x; sy = y; } } out.push([x, y]); } } return out; };
const boxes = new WeakMap();
export function areaBox(area) { if (!boxes.has(area)) { const pts = numbers(area.d), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); boxes.set(area, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]); } return boxes.get(area); }
const SMALL = new Set(['Valle d’Aosta', 'Molise', 'Umbria', 'Liguria', 'Friuli-Venezia Giulia', 'Basilicata']);
const num = n => Number(n).toLocaleString('it-IT');

// territory: { units, municipalities, boundaries } · d: the draft of the wizard (region, territorialUnit) · place: the comune chosen, if any
export function renderWizardMap(d, territory, place) {
  const map = territory?.boundaries;
  if (!map?.regions?.length) return '<div class="wz-map is-waiting" role="status">Caricamento della mappa…</div>';
  const units = territory.units ?? [], region = map.regions.find(item => item.name === d.region) ?? null;
  const countOf = list => num(list.reduce((sum, unit) => sum + (Number(unit.municipalities) || 0), 0));
  if (!region) {
    const [, , w, h] = map.viewBox, first = map.regions.find(item => item.name === 'Lazio') ?? map.regions[0];
    const areas = map.regions.map(item => `<path class="wz-area" d="${item.d}" data-map-region="${esc(item.name)}" data-map-c="${item.c.join(',')}" role="button" tabindex="${item === first ? 0 : -1}" aria-label="${esc(item.name)}, ${countOf(units.filter(unit => unit.gameRegion === item.name))} comuni"><title>${esc(item.name)}</title></path>`).join('');
    const names = map.regions.map(item => `<text x="${item.c[0]}" y="${item.c[1]}"${SMALL.has(item.name) ? ' class="is-small"' : ''}>${esc(item.name === 'Friuli-Venezia Giulia' ? 'Friuli-V. G.' : item.name === 'Trentino-Alto Adige' ? 'Trentino-A. A.' : item.name)}</text>`).join('');
    return `<figure class="wz-map" data-wizard-map="italia"><svg viewBox="-8 -8 ${w + 16} ${h + 16}" role="group" aria-label="Mappa d’Italia: scegli la regione">${areas}<g class="wz-names" aria-hidden="true">${names}</g></svg><figcaption>Tocca una regione. Con la tastiera: frecce per spostarti, Invio per scegliere.</figcaption></figure>`;
  }
  const [x0, y0, x1, y1] = areaBox(region), pad = Math.max(x1 - x0, y1 - y0) * 0.07, w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 2, unit = Math.max(w, h) / 100;
  const provinces = map.provinces.filter(item => item.region === region.code).map(item => ({ ...item, unit: units.find(u => u.regionCode === item.region && u.sigla === item.sigla) ?? null }));
  const current = place?.region === region.name ? place.unit.code : d.territorialUnit, chosen = provinces.find(item => item.unit?.code === current) ?? null, first = chosen ?? provinces[0];
  const around = map.regions.filter(item => item !== region).map(item => `<path d="${item.d}"/>`).join('');
  const areas = provinces.map(item => { const on = item.unit?.code === d.territorialUnit, here = item === chosen; return `<path class="wz-area is-province${here ? ' is-chosen' : ''}" d="${item.d}" ${item.unit ? `data-map-unit="${on ? '' : esc(item.unit.code)}"` : ''} data-map-c="${item.c.join(',')}" role="button" aria-pressed="${on}" tabindex="${item === first ? 0 : -1}" aria-label="${esc(item.name)}, ${num(item.unit?.municipalities ?? 0)} comuni"><title>${esc(item.name)}</title></path>`; }).join('');
  const names = provinces.map(item => `<text x="${item.c[0]}" y="${item.c[1]}" style="font-size:${(unit * 4.4).toFixed(1)}px;stroke-width:${(unit * 1.1).toFixed(1)}px">${esc(item.sigla)}</text>`).join('');
  return `<figure class="wz-map is-region" data-wizard-map="regione"><button type="button" class="wz-back" data-map-region="">Tutta Italia</button><svg viewBox="${(x0 - pad).toFixed(0)} ${(y0 - pad).toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" role="group" aria-label="${esc(region.name)}: scegli la provincia" style="--wz-line:${(unit * 0.5).toFixed(2)}"><g class="wz-around" aria-hidden="true">${around}</g>${areas}<g class="wz-names" aria-hidden="true">${names}</g></svg><figcaption>${provinces.length > 1 ? 'Tocca una provincia per filtrare i comuni; toccala di nuovo per vederli tutti.' : 'Scegli il comune dall’elenco.'}</figcaption></figure>`;
}
// The arrows on the map: the nearest area whose centre lies in that direction.
const WAY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
export function moveOnMap(area, key) {
  const way = WAY[key]; if (!way) return null;
  const at = el => el.dataset.mapC.split(',').map(Number), [x, y] = at(area); let best = null, score = Infinity;
  for (const el of area.ownerSVGElement.querySelectorAll('.wz-area')) { if (el === area) continue; const [ex, ey] = at(el), dx = ex - x, dy = ey - y, along = dx * way[0] + dy * way[1], off = Math.abs(dx * way[1]) + Math.abs(dy * way[0]); if (along <= 0 || off > along * 2.5) continue; const s = along + off * 1.6; if (s < score) { score = s; best = el; } }
  if (best) { area.setAttribute('tabindex', '-1'); best.setAttribute('tabindex', '0'); best.focus(); } return best;
}
