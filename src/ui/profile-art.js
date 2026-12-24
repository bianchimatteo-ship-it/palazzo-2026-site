// The art of the account: medals of the achievements, frames of the profile, banners, animated badges. Plain SVG drawn here (no image file, no icon used in place of a missing drawing): every id of data/achievements.js and
// data/cosmetics.js has its own drawing, and scripts/check-pass-assets.mjs draws them all. Movement is CSS (src/hub.css) and stops with «reduced motion».
import { glyph } from './visuals.js?v=20261224-10';
import { ACHIEVEMENT_BY_ID, CATEGORIES, TIERS } from '../data/achievements.js?v=20261224-10';

export const METAL = Object.freeze([
  { name: 'Bronzo', light: '#d9a679', mid: '#a9713f', dark: '#5f3a1c', ink: '#2c1a0c' },
  { name: 'Argento', light: '#e8e6df', mid: '#a9aaa6', dark: '#5d605f', ink: '#232524' },
  { name: 'Oro', light: '#ecd9a6', mid: '#c4a66a', dark: '#77602f', ink: '#2b2210' },
  { name: 'Platino', light: '#f4f7f5', mid: '#b9cdc4', dark: '#4f6f62', ink: '#142a21' }
]);
export const CATEGORY_GLYPH = Object.freeze({ incarichi: 'briefcase', elezioni: 'ballot', partito: 'flag', governo: 'ministry', parlamento: 'dome', leggi: 'law', territorio: 'town', diplomazia: 'globe', vita: 'heart', multiplayer: 'users' });
let serial = 0;
const inner = (name, size, stroke = 1.6) => glyph(name, size, stroke).replace(/^<svg[^>]*>|<\/svg>$/g, '');
// A medal: a ribbon with the three colours, a milled rim of the metal of the tier and the mark of the category. `tier` null = still closed (outline only).
export function medal(category, tier = null, { size = 64, label = '' } = {}) {
  const uid = `md${++serial}`, m = METAL[tier] ?? { light: '#4a463c', mid: '#38352d', dark: '#26241e', ink: '#8b8472' }, closed = tier == null;
  const teeth = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 20.4 : 22; return `${(32 + Math.cos(a) * r).toFixed(1)},${(38 + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
  return `<svg class="pa-medal${closed ? ' is-closed' : ''}" viewBox="0 0 64 64" width="${size}" height="${size}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m.light}"/><stop offset=".55" stop-color="${m.mid}"/><stop offset="1" stop-color="${m.dark}"/></linearGradient></defs>
    ${closed ? '<path d="M20 2h24l-5 18H25z" fill="none" stroke="#4a463c" stroke-width="1.4" stroke-dasharray="3 3"/>' : '<path d="M19 1h9l4 19-6 2z" fill="#2f7a55"/><path d="M28 1h8l-2 21h-4z" fill="#efe9da"/><path d="M36 1h9l-7 21-6-2z" fill="#b8473a"/>'}
    <polygon points="${teeth}" fill="${closed ? 'none' : `url(#${uid})`}" stroke="${m.dark}" stroke-width="1"/><circle cx="32" cy="38" r="16.6" fill="${closed ? 'none' : `url(#${uid})`}" stroke="${closed ? m.light : m.light}" stroke-width="1.2" ${closed ? 'stroke-dasharray="3 3"' : ''}/>
    <g transform="translate(20.6 26.6) scale(.95)" fill="none" stroke="${m.ink}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${inner(CATEGORY_GLYPH[category] ?? 'star', 24, 1.9)}</g>
    ${tier === 3 ? '<path class="pa-glint" d="M22 27l8-6" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>' : ''}</svg>`;
}
export const achievementName = (id, tier) => `${ACHIEVEMENT_BY_ID[id]?.name ?? id} · ${TIERS[tier] ?? ''}`;
export const categoryName = id => CATEGORIES.find(([key]) => key === id)?.[1] ?? id;

// The stage behind a character: a hall of the palace, seen from the front (an arch, two pilasters, the floor). One drawing for the shop, the editor and the profile.
export function niche({ tone = '#c4a66a', wide = false } = {}) {
  const uid = `nc${++serial}`;
  return `<svg class="pa-niche" viewBox="${wide ? '-76 8 392 312' : '0 0 240 320'}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="${uid}" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#4a4339"/><stop offset="1" stop-color="#26221d"/></radialGradient></defs>
    <path d="M-200 0h640v320h-640z" fill="#1d1a16"/><path d="M36 288V118a84 84 0 0 1 168 0v170z" fill="url(#${uid})"/>
    <g fill="none" stroke="${tone}"><path d="M36 288V118a84 84 0 0 1 168 0v170" stroke-width="1.6" opacity=".7"/><path d="M46 288V118a74 74 0 0 1 148 0v170" stroke-width=".7" opacity=".45"/><path d="M-200 288h640" stroke-width="1.2" opacity=".55"/><path d="M12 288V96M24 288V96M216 288V96M228 288V96M6 96h24M210 96h24M6 90h24M210 90h24" stroke-width="1" opacity=".28"/></g>
    <path d="M112 34h16l3 22h-22z" fill="#2f2a23" stroke="${tone}" stroke-width="1" opacity=".9"/><path d="M-200 288h640v32h-640z" fill="#17140f"/>${wide ? `<g fill="none" stroke="${tone}" opacity=".28"><path d="M-66 288V128a30 30 0 0 1 60 0v160M246 288V128a30 30 0 0 1 60 0v160M-58 288V128a22 22 0 0 1 44 0v160M254 288V128a22 22 0 0 1 44 0v160"/></g>` : ''}<path d="M60 288 34 320M100 288l-10 32M140 288l10 32M180 288l26 32" stroke="${tone}" stroke-width=".6" opacity=".22"/></svg>`;
}
