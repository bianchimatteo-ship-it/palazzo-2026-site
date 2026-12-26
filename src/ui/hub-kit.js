// Small pieces shared by the pages of the account hub (the Reward Center, the achievements, the profile, the Pass): numbers, dates, amounts, states. Pure functions, no state.
import { glyph } from './visuals.js?v=20261226-3';
import { esc } from './charts.js?v=20261226-3';
import { RESOURCE } from '../data/rewards-center.js?v=20261226-3';
export { glyph, esc };

export const english = () => /^en/i.test(globalThis.document?.documentElement?.lang ?? '');
export const number = value => String(Math.round(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, english() ? ',' : '.');
export const money = value => (english() ? `€${number(value)}` : `${number(value)} €`);
export const dateText = (at, withTime = false) => { const date = new Date(at); return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(english() ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}), timeZone: 'Europe/Rome' }).format(date) : ''; };
export const RESOURCE_GLYPH = Object.freeze({ funds: 'res:funds', treasury: 'res:treasury', capital: 'res:capital', prep: 'res:prep', adfree: 'shield', cosmetic: 'user' });
// The picture of a resource (art/blender/ruota.py): the same on the wheel, in the deposit, in the prize of the day. Decorative: the name is always written beside it.
export const artUrl = name => new URL(`../art/${name}.webp?v=20261226-3`, import.meta.url).href;
const ART = Object.freeze({ funds: 'premio-fondi', treasury: 'premio-tesoreria', capital: 'premio-capitale', prep: 'premio-preparazione', choice: 'gettone-ruota' });
export const resourceArt = (type, size = 64) => `<img class="hb-ill" src="${artUrl(ART[type] ?? ART.funds)}" width="${size}" height="${size}" alt="" decoding="async">`;
// a prize whose amount is drawn says its range until it is opened
export const amountOf = option => { const euro = RESOURCE[option?.type]?.unit === 'euro'; return option?.min !== undefined ? (euro ? `${money(option.min)} – ${money(option.max)}` : `+${number(option.min)}–${number(option.max)}`) : euro ? money(option.amount) : `+${number(option?.amount)}`; };
export const resourceName = type => RESOURCE[type]?.label ?? '';
export const bar = (value, max, label = '') => { const part = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0; return `<span class="hb-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${esc(max)}" aria-valuenow="${esc(Math.min(value, max))}"${label ? ` aria-label="${esc(label)}"` : ''}><i style="width:${(part * 100).toFixed(1)}%"></i></span>`; };
export const chip = (text, tone = '') => `<span class="hb-chip${tone ? ` is-${tone}` : ''}">${esc(text)}</span>`;
export const empty = (icon, title, text, action = '') => `<div class="hb-empty"><span class="hb-empty-mark">${glyph(icon, 28)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;
export const loading = (rows = 3) => `<div class="hb-skel" role="status" aria-label="Caricamento in corso">${'<i></i>'.repeat(rows)}</div>`;
export const notice = message => (message ? `<p class="hb-notice is-${message.tone === 'ok' ? 'ok' : 'warn'}" role="status">${glyph(message.tone === 'ok' ? 'shield' : 'alert', 16)}<span>${esc(message.text)}</span></p>` : '');
export const loadHubStyle = doc => { if (doc.querySelector('link[data-hub-css]')) return Promise.resolve(); return new Promise(resolve => { const link = doc.createElement('link'); link.rel = 'stylesheet'; link.href = new URL('../hub.css?v=20261226-3', import.meta.url).href; link.dataset.hubCss = '1'; link.onload = resolve; link.onerror = resolve; doc.head.append(link); }); };
