// The art of the account: medals of the achievements, frames of the profile, banners, animated badges. Plain SVG drawn here (no image file, no icon used in place of a missing drawing): every id of data/achievements.js and
// data/cosmetics.js has its own drawing, and scripts/check-pass-assets.mjs draws them all. Movement is CSS (src/hub.css) and stops with «reduced motion».
import { glyph } from './visuals.js?v=20261224-13';
import { METAL, medal } from './medal-art.js?v=20261224-13';
export { METAL, medal };
import { ACHIEVEMENT_BY_ID, CATEGORIES, TIERS } from '../data/achievements.js?v=20261224-13';

export const CATEGORY_GLYPH = Object.freeze({ incarichi: 'briefcase', elezioni: 'ballot', partito: 'flag', governo: 'ministry', parlamento: 'dome', leggi: 'law', territorio: 'town', diplomazia: 'globe', vita: 'heart', multiplayer: 'users' });
let serial = 0;
const inner = (name, size, stroke = 1.6) => glyph(name, size, stroke).replace(/^<svg[^>]*>|<\/svg>$/g, '');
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
