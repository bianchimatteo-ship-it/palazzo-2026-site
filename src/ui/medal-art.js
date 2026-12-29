// The medals of the achievements (24/12/2026): struck metal, one relief for each of the twenty achievements and one build for each tier, so that rarity is read from the SHAPE and not only from the colour:
//   Bronzo   a round coin with a beaded rim, on a plain ribbon;
//   Argento  the coin inside a laurel wreath, ribbon with two edges;
//   Oro      an eight-pointed star with rays behind the coin, the tricolour and a clasp;
//   Platino  a double star with an enamel ring in the colour of the category, four stones, and a light that crosses it.
// The symbol at the centre is polished metal raised on a deep field (burnished for bronze and silver, enamel in the colour of the category for gold and platinum), with a cut edge and its shadow: it is read before everything else, at every size.
// Under 44 px the fine work (beads, rays, leaves) gives way to a bigger relief. Ids, thresholds and rewards live in data/achievements.js: nothing of them is here. Movement is CSS (src/hub.css), off with «reduced motion».
export const METAL = Object.freeze([
  { name: 'Bronzo', light: '#f0c39a', mid: '#b5774a', dark: '#5a3317', ink: '#3a200e', field: ['#24130b', '#5b3520'] },
  { name: 'Argento', light: '#ffffff', mid: '#b4b8b8', dark: '#565b5e', ink: '#34393c', field: ['#1c2022', '#4b5255'] },
  { name: 'Oro', light: '#fff1bd', mid: '#d6ab4b', dark: '#7a5717', ink: '#4d350b', field: null },
  { name: 'Platino', light: '#ffffff', mid: '#c5dcd6', dark: '#49716a', ink: '#1d3b38', field: null }
]);
// The enamel of each category (deep, so that the metal stands out)
const ENAMEL = Object.freeze({ incarichi: '#7a2f2a', elezioni: '#1f5b43', partito: '#8a3a24', governo: '#5b2c4a', parlamento: '#2f4f3a', leggi: '#6b4a1c', territorio: '#3c5a2a', diplomazia: '#1f5560', vita: '#8a2f45', multiplayer: '#4a3a6b' });
const OF_CATEGORY = Object.freeze({ incarichi: 'cursus', elezioni: 'eletto', partito: 'dirigente', governo: 'esecutivo', parlamento: 'aula', leggi: 'leggi', territorio: 'opere', diplomazia: 'trattati', vita: 'equilibrio', multiplayer: 'sfide' });
// The reliefs: solid shapes in a 40 x 40 field (the centre is 20,20). A hole is the field of the coin seen through (evenodd).
const RELIEF = Object.freeze({
  // the steps of the offices, and the column at the top
  cursus: 'M4 35h32v-4H29v-5h-7v-5h-7v5H9v5H4zM15 19h13v-2.600h-1.800V8.200H28V5H15v3.200h1.800v8.200H15zM19 8.200h1.500v8.200H19zM22.500 8.200H24v8.200h-1.500z',
  // the hourglass of the years
  servizio: 'M9 4h22v4h-2.500c0 6-3 9-6 12 3 3 6 6 6 12H31v4H9v-4h2.500c0-6 3-9 6-12-3-3-6-6-6-12H9zM14.500 8c.2 3 1.200 5.200 2.700 7h5.600c1.500-1.800 2.500-4 2.700-7zM20 22.500c-3 2.600-5 5.200-5.400 9.500h10.800C25 27.700 23 25.100 20 22.500z',
  // the ballot that goes into the box, marked
  eletto: 'M13 3h14v14h-3.500v-3H16.500v3H13zM16 9.200l3.200 3.300 5.300-6-1.700-1.500-3.700 4.200-1.500-1.500zM5 18h6v2.500h18V18h6v18H5zM11 25h18v2.500H11z',
  // the voice of the campaign
  candidato: 'M4 15h7L27 6v26l-16-8H4zM29 14c4 1.500 4 9 0 10.500zM9 26h6l3 10h-6zM30.500 9.500l5-4 1.500 2-5 4zM33 18h5v2.600h-5zM30.500 29l1.500-2 5 4-1.500 2z',
  // the flag on the top of the ladder of the party
  dirigente: 'M7 3h3.200v34H7zM12 5c5-3 9 3 14 1 3-1.200 5-1.500 7-1v15c-6-1.500-8 2.500-13 1.500-3-.6-5-1.800-8-.5zM13 31l10-6 10 6v4.200l-10-6-10 6z',
  // the tree and its roots
  radicamento: 'M20 3c6 0 9 4 8.500 7.500C33 11 35 15 33 18.500 31 22 26 22.500 22 21v6c3 0 5 2 8 2s4 1.500 6 4.500c-5-1-8 .5-11-1.500l-1.500 4.500L22 32l-2 5.500L18 32l-1.500 4.500L15 32c-3 2-6 .5-11 1.500C6 30.500 7 29 10 29s5-2 8-2v-6c-4 1.500-9 1-11-2.500S7 11 11.500 10.500C11 7 14 3 20 3z',
  // the palace of the government
  esecutivo: 'M20 3l16 9v3H4v-3zM20 7.500a2.300 2.300 0 100 4.600 2.300 2.300 0 000-4.600zM6 17h5v12H6zM13.500 17h4v12h-4zM22.500 17h4v12h-4zM29 17h5v12h-5zM4 31h32v5H4z',
  // three rings that hold each other
  maggioranza: 'M20 3a9.500 9.500 0 019.300 11.400A9.500 9.500 0 1120 29.700 9.500 9.500 0 1110.700 14.400 9.500 9.500 0 0120 3zM20 6.500a6 6 0 00-5.700 7.700 9.500 9.500 0 015.700 3.100 9.500 9.500 0 015.700-3.100A6 6 0 0020 6.500zM12.500 17.500a6 6 0 105.500 8.300 9.500 9.500 0 01-.1-6 6 6 0 00-5.400-2.300zM27.500 17.500a6 6 0 00-5.400 2.300 9.500 9.500 0 01-.1 6 6 6 0 105.500-8.300z',
  // the hemicycle seen from the bench of the presidency
  aula: 'M2.500 29a17.500 17.500 0 0135 0h-4.200a13.300 13.300 0 00-26.600 0zM9 29a11 11 0 0122 0h-4a7 7 0 00-14 0zM15.500 29a4.500 4.500 0 019 0zM6 31.500h28V36H6zM19 4h2v5h-2z',
  // the bench, with its high back
  banchi: 'M11 4h18c1.500 6 1.500 11 0 16H11c-1.500-5-1.500-10 0-16zM14 7c-.8 4-.8 7 0 10h12c.8-3 .8-6 0-10zM5 15h4l1.500 8h19L31 15h4l-1 16H6zM8 33h4v4H8zM28 33h4v4h-4z',
  // the pen and the line it leaves
  proposte: 'M35 3C22 4 13 11 10.500 24L7 32l2.500 1 2.300-5.500C24 27 29 19 29.500 15H26l5-3C33 9 34.500 6 35 3zM28 8C22 12 17 17 14 23.500l-1-.5C16 16 21 11 27.500 7.300zM5 35h26v2.500H5z',
  // the law with its seal
  leggi: 'M8 4h21v4h4v18a6 6 0 01-3 5.200V37l-3-2-3 2v-3H8zM12 9v2.500h13V9zM12 14v2.500h13V14zM12 19v2.500h8V19zM27 21.500a4 4 0 100 8 4 4 0 000-8z',
  // the bridge that was built
  opere: 'M2.500 24h35v4.200h-35zM5 24C7 5 33 5 35 24h-3.600C29 11 11 11 8.600 24zM12 17h2.200v7H12zM18.900 15h2.200v9h-2.200zM25.800 17H28v7h-2.200zM5 28.200h5V36H5zM30 28.200h5V36h-5zM12 33c3-1.800 5 1.500 8 0s5 1.500 8 0v3c-3 1.500-5-1.500-8 0s-5-1.500-8 0z',
  // the word given: the hand on the pact
  promesse: 'M20 3l14 5v11c0 9-6 14.500-14 18C12 33.500 6 28 6 19V8zM20 7L9.500 10.700V19c0 7 4.500 11 10.500 14 6-3 10.500-7 10.500-14v-8.300zM12.500 20l3-3 3.700 3.700 7-8 3.100 2.700-9.900 11.300z',
  // the world under the treaty
  trattati: 'M20 3a15 15 0 110 30 15 15 0 010-30zM18.500 6.500c-3 1.500-5 5-5.500 10h5.500zM21.500 6.500v10H27c-.5-5-2.500-8.500-5.500-10zM10 16.500c.3-3 1.200-5.700 2.500-8a12 12 0 00-4.300 8zM30 16.500h1.800a12 12 0 00-4.300-8c1.300 2.300 2.200 5 2.500 8zM8.200 19.500a12 12 0 004.300 8c-1.300-2.300-2.200-5-2.500-8zM13 19.500c.5 5 2.500 8.500 5.500 10v-10zM21.500 19.500v10c3-1.500 5-5 5.500-10zM30 19.500c-.3 3-1.200 5.700-2.500 8a12 12 0 004.300-8zM10 35h20v2.500H10z',
  // the olive branch of the friends
  relazioni: 'M19 37c0-12 3-22 13-32l1.800 1.600C25 16 22 25 22 37zM29 5c3-3 7-2 8-1-1 3-4 5-8 4zM21 14c-4-2-5-6-4-9 4 1 6 4 6 8zM26 15c4-3 8-2 10 0-2 3-6 4-10 3zM18 22c-5 0-8-3-9-7 5-.5 8 1.500 10 5zM23 24c4-3 8-2 10 0-2 3-6 4-10 3zM17 31c-5 1-9-1-11-5 5-1.500 9 0 11.500 3z',
  // the scales of a life
  equilibrio: 'M18.500 3h3v3.500L33 8v2.500l-2-.2L36 22c0 4-3 6-6.500 6S23 26 23 22l4.800-12.100-6.300-.8V32H28v4H12v-4h6.500V9.100l-6.300.8L17 22c0 4-3 6-6.500 6S4 26 4 22L9 10.300l-2 .2V8l11.500-1.500zM10.500 13L7.200 21.500h6.600zM29.500 13l-3.300 8.500h6.600z',
  // the compass of who decides
  decisioni: 'M20 3a17 17 0 110 34 17 17 0 010-34zM20 7a13 13 0 100 26 13 13 0 000-26zM27.500 12.500L23 23l-10.500 4.500L17 17zM20 18a2 2 0 100 4 2 2 0 000-4z',
  // two shields that meet
  partite: 'M4 6l10-2 8 3.200V18c0 7-4 11-9 14-5-3-9-7-9-14zM8 9.200V18c0 4.500 2 7.200 5 9.300V7.600zM24 9.500L30 12l6-1.200V20c0 7-4 11-9 14-2.200-1.300-4.200-2.900-5.700-4.800C23.500 26 25 22.500 25 18V9.800z',
  // the cup
  sfide: 'M10 4h20v4h6c0 7-3 10.500-8 11-1.500 3-3.500 4.500-6 5v5h4l2 4v3H12v-3l2-4h4v-5c-2.500-.5-4.500-2-6-5-5-.5-8-4-8-11h6zM7 11c.4 2.600 1.500 4 3.700 4.700L10 11zM33 11h-3l-.7 4.700C31.500 15 32.600 13.600 33 11z'
});
// The enamel at the centre: the colour of the category, brought down until the metal stands out on it, with the light on one side
const shade = (hex, k) => `#${[1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`, enamelled = color => [shade(color, .42), shade(color, .98)];
export const MEDAL_RELIEFS = Object.freeze(Object.keys(RELIEF));
let serial = 0;
const f = n => Number(n.toFixed(2)), at = (r, deg, cx = 48, cy = 57) => [f(cx + Math.cos((deg - 90) * Math.PI / 180) * r), f(cy + Math.sin((deg - 90) * Math.PI / 180) * r)];
const star = (points, outer, inner, turn = 0) => `M${Array.from({ length: points * 2 }, (_, i) => at(i % 2 ? inner : outer, i * 180 / points + turn).join(' ')).join('L')}Z`;
const leaf = (r, deg, size, lean) => { const [x, y] = at(r, deg); return `<path transform="translate(${x} ${y}) rotate(${f(deg + lean)}) scale(${size})" d="M0 5C-3.600 2-3.600-3 0-7 3.600-3 3.600 2 0 5Z"/>`; };
// The wreath: two branches that rise from the bottom, leaf by leaf, inside and outside
const wreath = r => [1, -1].map(side => Array.from({ length: 8 }, (_, i) => { const deg = 180 - side * (12 + i * 19); return leaf(r + 1.8, deg, .8, side > 0 ? 14 : -14) + leaf(r - 2.4, deg - side * 7, .66, side > 0 ? -24 : 24); }).join('')).join('');
const ribbon = (tier, enamel) => {
  const left = 'M27 0h15l8 27-9 4z', right = 'M54 0h15L55 31l-9-4z';
  if (tier === 0) return `<path d="${left}" fill="${enamel}"/><path d="${right}" fill="${enamel}"/><path d="${right}" fill="#000" opacity=".22"/>`;
  if (tier === 1) return `<path d="${left}" fill="${enamel}"/><path d="${right}" fill="${enamel}"/><path d="${right}" fill="#000" opacity=".22"/><path d="M29 0h3.200l9.300 30-1.200.6zM37 0h3.200l8 26.500-2 1zM56 0h3.200l-8 27.800-2-1zM64 0h3.200L54.500 30.600l-1.200-.5z" fill="#eef0ee"/>`;
  return `<path d="${left}" fill="#efe8d6"/><path d="M27 0h5l11.800 29.500L41 31z" fill="#1f7a4f"/><path d="M37 0h5l8 27-3 1.400z" fill="#b8392f"/><path d="${right}" fill="#dcd4c0"/><path d="M54 0h5l-8.800 28.700L46 27z" fill="#1a6643"/><path d="M64 0h5L55 31l-2.700-1.300z" fill="#9c2f27"/>`;
};
export function medal(category, tier = null, { size = 64, label = '', id = null } = {}) {
  const u = `md${++serial}`, closed = tier == null, m = METAL[tier] ?? METAL[1], enamel = ENAMEL[category] ?? '#2f4f3a', small = size < 44, shape = RELIEF[id] ?? RELIEF[OF_CATEGORY[category]] ?? RELIEF.sfide, name = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  const scale = small ? 1.12 : closed ? .98 : tier === 3 ? .88 : tier === 1 ? .92 : tier === 2 ? .95 : 1.08, relief = (dx, dy, paint, cut = 0) => `<path transform="translate(${f(48 - 20 * scale + dx)} ${f(57 - 20 * scale + dy)}) scale(${scale})" d="${shape}" fill="${paint}" fill-rule="evenodd"${cut ? ` stroke="${paint}" stroke-width="${f(cut / scale)}" stroke-linejoin="round"` : ''}/>`;
  const open = `<svg class="pa-medal${closed ? ' is-closed' : ` is-tier-${tier}`}" viewBox="0 0 96 96" width="${size}" height="${size}" data-medal="${id ?? category}" ${name}>`;
  // not won yet: the mould, with its relief barely visible (what it will be, without its metal)
  if (closed) return `${open}<path d="M27 0h15l8 27-9 4zM54 0h15L55 31l-9-4z" fill="#2b2923"/><circle cx="48" cy="57" r="33" fill="#24221d" stroke="#4d493d" stroke-width="1.6"/><circle cx="48" cy="57" r="27" fill="#1d1b17" stroke="#3b382f"/>${relief(.4, 1.1, '#0b0a08', 1)}${relief(0, 0, '#8f8872')}</svg>`;
  const [deep, lit] = m.field ?? enamelled(enamel), face = tier === 0 ? 27.5 : tier === 1 ? 22.5 : tier === 2 ? 23.5 : 21, metal = `url(#${u}m)`;
  const beads = (r, n, w) => Array.from({ length: n }, (_, i) => { const [x, y] = at(r, i * 360 / n); return `<circle cx="${x}" cy="${y}" r="${w}"/>`; }).join('');
  const back = tier === 0 ? `<circle cx="48" cy="57" r="33.500" fill="${metal}" stroke="${m.dark}" stroke-width="1.2"/>${small ? '' : `<g fill="${m.light}" opacity=".85">${beads(30.6, 40, 1.15)}</g>`}`
    : tier === 1 ? `<circle cx="48" cy="57" r="34.500" fill="${metal}" stroke="${m.dark}" stroke-width="1.2"/><circle cx="48" cy="57" r="31.800" fill="#454b4d" opacity=".5"/>${small ? '' : `<g fill="${m.light}" stroke="${m.dark}" stroke-width=".6">${wreath(27.4)}</g>`}`
      : tier === 2 ? `<path d="${star(8, 38, 27, 22.5)}" fill="${m.dark}"/><path d="${star(8, 37, 26)}" fill="${metal}" stroke="${m.dark}" stroke-width=".9"/>${small ? '' : `<g stroke="${m.light}" stroke-width=".9" opacity=".7">${Array.from({ length: 24 }, (_, i) => { const [a, b] = at(26, i * 15), [c, d] = at(i % 3 ? 30 : 35, i * 15); return `<path d="M${a} ${b}L${c} ${d}"/>`; }).join('')}</g>`}`
        : `<path d="${star(16, 38.5, 30)}" fill="${m.dark}"/><path d="${star(8, 38, 25)}" fill="${metal}" stroke="${m.dark}" stroke-width=".8"/><circle cx="48" cy="57" r="29.500" fill="${metal}" stroke="${m.dark}" stroke-width=".8"/><circle cx="48" cy="57" r="25.600" fill="none" stroke="${enamel}" stroke-width="5"/><circle cx="48" cy="57" r="28.300" fill="none" stroke="${m.light}" stroke-width=".8"/>${small ? '' : [45, 135, 225, 315].map(deg => { const [x, y] = at(25.6, deg); return `<path d="M${x} ${f(y - 3.1)}l3.100 3.100-3.100 3.100-3.100-3.100z" fill="#f7ffff" stroke="${m.dark}" stroke-width=".6"/><path d="M${x} ${f(y - 3.1)}l3.100 3.100h-6.200z" fill="#9fd6cf"/>`; }).join('')}`;
  const clasp = tier >= 2 ? `<path d="M40 19h16l2 6-4 4H42l-4-4z" fill="${metal}" stroke="${m.dark}" stroke-width=".9"/><circle cx="48" cy="24" r="2.100" fill="${tier === 3 ? '#9fd6cf' : enamel}"/>` : `<rect x="42.500" y="21" width="11" height="4.500" rx="2" fill="${metal}" stroke="${m.dark}" stroke-width=".9"/>`;
  return `${open}<defs><linearGradient id="${u}m" x1=".12" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${m.light}"/><stop offset=".34" stop-color="${m.mid}"/><stop offset=".58" stop-color="${m.dark}"/><stop offset=".78" stop-color="${m.mid}"/><stop offset="1" stop-color="${m.dark}"/></linearGradient><radialGradient id="${u}f" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="${lit}"/><stop offset="1" stop-color="${deep}"/></radialGradient><linearGradient id="${u}r" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="${m.light}"/><stop offset=".55" stop-color="${m.light}"/><stop offset="1" stop-color="${m.mid}"/></linearGradient></defs>
    ${ribbon(tier, enamel)}${back}${clasp}
    <circle cx="48" cy="57" r="${small ? 26 : face + 1.6}" fill="${m.dark}"/><circle cx="48" cy="57" r="${small ? 25 : face}" fill="url(#${u}f)"/><circle cx="48" cy="57" r="${small ? 24 : face - 1.4}" fill="none" stroke="${m.light}" stroke-width=".7" opacity=".6"/>
    ${relief(.7, 1.7, '#000000', small ? 1 : .8)}${relief(.1, .2, m.ink, small ? 2.2 : 1.8)}${relief(.35, .5, m.dark)}${relief(-.15, -.2, `url(#${u}r)`, small ? .5 : 0)}
    ${tier === 3 ? '<path class="pa-glint" d="M26 52l9-13" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".8"/>' : ''}</svg>`;
}
