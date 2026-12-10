// The scenes of the country (core/civic-scenes.js) on screen: the launcher on the Società and Regime pages, the scene itself as a dialog over the page (a stage drawn in SVG,
// with a crowd that moves when the scene motion is on), and the cinematics (coronation, succession, oath, inauguration) as a sequence of frames that appear one after the
// other by CSS alone — «Salta» closes it at any moment; with the motion off or prefers-reduced-motion every frame is simply there. Nothing here computes: it draws the views.
import { esc } from './charts.js?v=20261210-1';

const hash = text => { let h = 2166136261 >>> 0; for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const TOPS = ['#2f6f5a', '#8a3b3b', '#2d4a7a', '#c9a24a', '#5a4a7a', '#e8e2d0', '#3b3f46', '#b5563a', '#4a7a8a', '#6e8f4a'];
const SKIN = ['#f6d9c1', '#ebbf98', '#cf9c6c', '#a26b43', '#6d4429'];
const BACKDROP = {
  piazza: '<rect width="640" height="220" fill="#7fa9c4"/><rect y="70" width="640" height="150" fill="#c9b89a"/><g fill="#a8977a">' + Array.from({ length: 9 }, (_, i) => `<rect x="${30 + i * 68}" y="96" width="34" height="56" rx="17"/>`).join('') + '</g><rect x="250" y="40" width="140" height="40" fill="#b9a888"/><rect x="300" y="18" width="40" height="30" fill="#b9a888"/><rect y="220" width="640" height="140" fill="#8c8170"/>',
  sala: '<rect width="640" height="230" fill="#3b3a36"/><rect y="40" width="640" height="8" fill="#5b5448"/><g fill="#4a473f">' + Array.from({ length: 5 }, (_, i) => `<rect x="${40 + i * 124}" y="70" width="80" height="110" rx="4"/>`).join('') + '</g><rect y="230" width="640" height="130" fill="#5a4636"/><rect x="170" y="240" width="300" height="26" rx="6" fill="#7a5c3e"/>',
  commissione: '<rect width="640" height="230" fill="#2f3a34"/><path d="M40 210 Q320 90 600 210" fill="none" stroke="#6e5a3a" stroke-width="26"/><rect x="270" y="60" width="100" height="16" fill="#c9a24a" opacity=".6"/><rect y="230" width="640" height="130" fill="#4a3b2c"/>',
  palazzo: '<rect width="640" height="230" fill="#141b26"/><g fill="#d8d0bd" opacity=".85">' + Array.from({ length: 6 }, (_, i) => `<rect x="${70 + i * 96}" y="60" width="22" height="150"/>`).join('') + '</g><rect x="50" y="40" width="540" height="22" fill="#cfc6b0"/><rect y="230" width="640" height="130" fill="#2a2620"/><circle cx="560" cy="30" r="12" fill="#f3e9c6"/>'
};
function crowd(scene, n) {
  const people = [];
  for (let i = 0; i < n; i++) {
    const h = hash(`${scene.title}|${i}`);
    const row = i % 3, x = 20 + ((h % 600) + i * 37) % 600, y = 262 + row * 30 + (h % 9);
    const s = 0.8 + row * 0.15;
    people.push(`<g data-y="${y}" class="cs-person" style="--d:${(h % 900) / 1000}s" transform="translate(${x} ${y}) scale(${s.toFixed(2)})"><rect x="-9" y="0" width="18" height="34" rx="8" fill="${TOPS[h % TOPS.length]}"/><circle cx="0" cy="-8" r="8" fill="${SKIN[(h >> 4) % SKIN.length]}"/>${h % 5 === 0 ? `<rect x="6" y="-30" width="2" height="30" fill="#6a5a40"/><rect x="-10" y="-44" width="34" height="18" rx="2" fill="#fff6dc"/>` : ''}</g>`);
  }
  return people.sort((a, b) => Number(a.match(/data-y="(\d+)/)[1]) - Number(b.match(/data-y="(\d+)/)[1])).join('');
}
function stage(view) {
  const n = Math.max(3, view.crowd ?? 6);
  return `<svg class="cs-stage" viewBox="0 0 640 360" role="img" aria-label="${esc(view.title)}">${BACKDROP[view.setting] ?? BACKDROP.sala}<g class="cs-podium"><rect x="250" y="228" width="140" height="22" rx="3" fill="#5a4636"/><rect x="250" y="226" width="140" height="4" fill="#c9a24a"/></g><g class="cs-speaker"><rect x="309" y="190" width="22" height="38" rx="9" fill="#1f2a24"/><circle cx="320" cy="181" r="9" fill="#ebbf98"/><path d="M311 178 q9 -10 18 0" fill="#3a2a1e"/><rect x="314" y="204" width="12" height="20" fill="#c9a24a" opacity=".9"/></g><g class="cs-crowd">${crowd(view, n)}</g></svg>`;
}

export function renderCountrySceneLauncher(list, { kicker = 'SCENE', title = 'Vivi la scena' } = {}) {
  if (!list?.length) return '';
  return `<section class="cs-launch" aria-labelledby="cs-launch-t"><span class="section-kicker">${esc(kicker)}</span><h2 id="cs-launch-t">${esc(title)}</h2><p class="sx-note">Tre momenti, tre scelte ciascuno: ogni scelta cambia davvero i gruppi sociali, l’amministrazione, i media${list.some(item => item.family === 'regime') ? ' e gli equilibri del regime' : ''}. Puoi lasciare la scena a metà: resta quello che hai scelto.</p><div class="cs-launch-grid">${list.map(item => `<article class="cs-launch-card is-${esc(item.family)}"><strong>${esc(item.title)}</strong><small>${esc(item.intro)}</small><button type="button" class="${item.available ? 'secondary-button' : 'ghost-button'}" data-country-scene="${esc(item.id)}"${item.available ? '' : ` disabled title="${esc(item.reason)}"`}>Entra nella scena · ${esc(item.priceText)}</button>${item.reason ? `<small class="cs-why">${esc(item.reason)}</small>` : ''}</article>`).join('')}</div></section>`;
}

export function renderCountryScene(view) {
  if (!view) return '';
  const progress = `<ol class="cs-beats" aria-label="Momento ${Math.min(view.beat + 1, view.beats)} di ${view.beats}">${Array.from({ length: view.beats }, (_, i) => `<li class="${i < view.beat ? 'is-done' : i === view.beat && !view.done ? 'is-now' : ''}"></li>`).join('')}</ol>`;
  const body = view.done
    ? `<div class="cs-outcome"><span class="section-kicker">COM’È ANDATA</span><ul>${view.lines.map(line => `<li>${esc(line)}</li>`).join('')}</ul>${view.summary ? `<p class="cs-fx"><b>Effetti</b> ${esc(view.summary)}</p>` : ''}<button type="button" class="primary-button" data-country-scene-close="fine">Torna al gioco</button></div>`
    : `<p class="cs-q">${esc(view.question)}</p>${view.lines.length ? `<p class="cs-last">${esc(view.lines.at(-1))}</p>` : ''}<div class="cs-choices">${view.choices.map(choice => `<button type="button" class="cs-choice" data-country-scene-choice="${esc(choice.id)}">${esc(choice.label)}</button>`).join('')}</div><button type="button" class="ghost-button cs-leave" data-country-scene-close="lascia">Lascia la scena</button>`;
  return `<div class="cs-overlay" role="dialog" aria-modal="true" aria-labelledby="cs-title"><div class="cs-panel"><header><span class="section-kicker">${view.groupLabel ? `INCONTRO · ${esc(view.groupLabel.toUpperCase())}` : 'SCENA'}</span><h2 id="cs-title">${esc(view.title)}</h2>${progress}</header>${stage(view)}${view.beat === 0 && !view.done ? `<p class="cs-intro">${esc(view.intro)}</p>` : ''}${body}</div></div>`;
}

export function renderCinematic(shot) {
  if (!shot) return '';
  const n = shot.frames.length;
  return `<div class="cine-overlay" role="dialog" aria-modal="true" aria-labelledby="cine-title" style="--frames:${n}"><div class="cine-panel"><span class="section-kicker">CERIMONIA</span><h2 id="cine-title" class="cine-title">${esc(shot.title)}</h2><div class="cine-emblem" aria-hidden="true"><svg viewBox="0 0 120 120" width="120" height="120"><circle cx="60" cy="60" r="54" fill="none" stroke="#c9a24a" stroke-width="3"/><circle cx="60" cy="60" r="44" fill="none" stroke="#c9a24a" stroke-width="1" opacity=".5"/><path d="M34 74 L40 46 L52 62 L60 40 L68 62 L80 46 L86 74 Z" fill="#c9a24a"/><rect x="34" y="76" width="52" height="8" fill="#c9a24a"/></svg></div><ol class="cine-frames">${shot.frames.map((text, i) => `<li style="--i:${i}">${esc(text)}</li>`).join('')}</ol><div class="cine-actions"><button type="button" class="ghost-button" data-cinematic-done="salta">Salta</button><button type="button" class="primary-button cine-continue" data-cinematic-done="continua">Continua</button></div></div></div>`;
}
