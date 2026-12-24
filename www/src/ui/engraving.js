// The engraving of the game: the rosette and the waves of security paper (certificates, state stamps) in thin lines of gold. One drawing for every heading: the shop writes it in the page, the pages of the career take it as a picture
// (ui/ambience.js). It says nothing and moves nothing.
const polar = (r, a) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
const rosette = (radius, depth, petals, turn, points = petals * 12) => `M${Array.from({ length: points + 1 }, (_, k) => { const a = (k / points) * Math.PI * 2; return polar(radius + depth * Math.cos(petals * a + turn), a); }).join('L')}`;
const ring = (radius, depth, petals, lines) => Array.from({ length: lines }, (_, k) => `<path d="${rosette(radius, depth, petals, (k / lines) * Math.PI * 2)}"/>`).join('');
let drawn = '';
export function engravingLines() {
  if (!drawn) drawn = `<g opacity=".5">${Array.from({ length: 9 }, (_, k) => `<path d="M-900 ${-72 + k * 18}${Array.from({ length: 26 }, (_, i) => `q17.500 ${i % 2 ? 11 - k : k - 11} 35 0`).join('')}"/>`).join('')}</g>${ring(76, 15, 9, 8)}${ring(43, 11, 7, 6)}<circle r="26"/><circle r="22"/>${ring(12, 6, 5, 4)}`;
  return drawn;
}
export const engraving = () => `<svg class="shop-engraving" viewBox="-560 -100 680 200" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".8">${engravingLines()}</g></svg>`;
// the same drawing as a picture of its own (a background), in the gold of the game
export const engravingPicture = () => `<svg xmlns="http://www.w3.org/2000/svg" width="1360" height="400" viewBox="-560 -100 680 200"><g fill="none" stroke="#c4a66a" stroke-width=".7">${engravingLines()}</g></svg>`;
