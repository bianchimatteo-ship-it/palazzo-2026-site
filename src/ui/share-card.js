// The cards a player can take outside the game: an electoral poster of the career, drawn on a canvas in the size each place wants. Nothing is published by the game: the system sheet opens when the device has one, otherwise the picture is saved.
// The figures are those of the career at that moment; the footer says it is a simulation.
import { avatarSvg } from './avatar-svg.js?v=20261224-13';
import { esc, num } from './sections-kit.js?v=20261224-13';
import { careerFacts } from '../core/legacy-engine.js?v=20261224-13';
import { localeOf, translateText } from '../core/i18n.js?v=20261224-13';
import { trapFocus } from './focus-trap.js?v=20261224-13';

export const FORMATS = Object.freeze({
  storia: { label: 'Storia di Instagram', size: [1080, 1920], safe: [250, 300], name: 'storia' },
  post: { label: 'Post di Instagram', size: [1080, 1350], safe: [0, 0], name: 'post' },
  tiktok: { label: 'TikTok', size: [1080, 1920], safe: [180, 420], name: 'tiktok' },
  whatsapp: { label: 'WhatsApp', size: [1080, 1080], safe: [0, 0], name: 'whatsapp' },
  largo: { label: 'Orizzontale', size: [1600, 900], safe: [0, 0], name: 'orizzontale' }
});
const KINDS = { elezione: ['Vittoria elettorale', '#1f6b4a'], incarico: ['Nuovo incarico', '#7a5a24'], legge: ['Legge approvata', '#27506b'], congresso: ['Congresso vinto', '#8c3b2e'], trofeo: ['Trofeo', '#80621f'], partita: ['Partita Multiplayer', '#5b3d78'], classifica: ['Classifica', '#80621f'], traguardo: ['Traguardo', '#1f6b4a'], carriera: ['La mia carriera', '#2f4a3b'] };

// ---------- what can be told ----------
export function shareItems(state) {
  if (!state?.game) return [];
  const facts = careerFacts(state), out = [], party = state.world?.parties?.find(item => item.isPlayer) ?? null, record = state.dataset.parties?.find(item => item.id === state.career.partyId), player = state.dataset.politicians.find(item => item.id === state.career.playerId) ?? {};
  const base = { name: facts.name, avatar: player.avatar ?? null, party: facts.party?.label ?? null, color: record?.color ?? party?.color ?? null };
  const add = item => out.push({ ...base, ...item });
  for (const [index, vote] of (state.career.electionHistory ?? []).entries()) if (vote.personalMandate) add({ id: `elezione-${index}`, kind: 'elezione', headline: 'Eletti!', big: `${num(vote.percent ?? 0, 1)}%`, text: vote.electionLabel ?? `Elezioni: ${vote.electionType}`, detail: vote.seats ? `${vote.seats} seggi` : null, date: vote.date });
  for (const office of state.dataset.offices.filter(item => item.politicianId === state.career.playerId && item.level !== 'partito')) add({ id: `incarico-${office.id}`, kind: 'incarico', headline: office.title.replace(/\s*\([^)]*\)\s*$/, ''), text: office.institution ?? '', date: office.startDate });
  for (const law of [...(state.parliament?.laws ?? []), ...(state.parliament?.lawArchive ?? [])].filter(item => item.stage === 'approved' && (!item.sponsor || item.sponsor.kind === 'giocatore'))) { const vote = (law.votes ?? []).filter(item => item.passed).at(-1); add({ id: `legge-${law.id}`, kind: 'legge', headline: 'È legge', big: vote?.yes ? String(vote.yes) : null, bigNote: vote?.yes ? 'voti a favore' : null, text: law.title, date: law.closedAt ?? law.updatedAt ?? law.introducedAt }); }
  for (const item of state.game.timeline ?? []) if (item.tone === 'good' && /congresso|segretari|guida del partito|Nuovo ruolo nel partito/i.test(`${item.title} ${item.detail ?? ''}`)) add({ id: `congresso-${item.id}`, kind: 'congresso', headline: 'Il partito ha scelto', text: item.title, date: item.date });
  out.sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')));
  add({ id: 'carriera', kind: 'carriera', headline: facts.peak?.title ?? 'In cammino', big: null, text: '', rows: [['Settimane di carriera', String(facts.weeks)], ['Mandati vinti', String(facts.mandates)], ['Leggi approvate', String(facts.laws)], ['Obiettivi raggiunti', String(facts.objectives)]], date: state.clock.currentDate });
  return out;
}

// ---------- the drawing ----------
const tr = text => translateText(String(text ?? ''));
const hex = value => /^#[0-9a-f]{6}$/i.test(value ?? '') ? value : null;
const mix = (color, other, part) => { const a = parseInt(color.slice(1), 16), b = parseInt(other.slice(1), 16), at = shift => Math.round(((a >> shift) & 255) * (1 - part) + ((b >> shift) & 255) * part); return `rgb(${at(16)},${at(8)},${at(0)})`; };
const loadImage = url => new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error('Immagine non disponibile.')); image.src = url; });
function wrap(ctx, text, width, lines) {
  const words = String(text).split(/\s+/), out = []; let line = '';
  for (const word of words) { const next = line ? `${line} ${word}` : word; if (ctx.measureText(next).width <= width || !line) line = next; else { out.push(line); line = word; } }
  if (line) out.push(line); if (out.length <= lines) return out;
  const kept = out.slice(0, lines); while (kept[lines - 1].length > 1 && ctx.measureText(`${kept[lines - 1]}…`).width > width) kept[lines - 1] = kept[lines - 1].slice(0, -1); kept[lines - 1] += '…'; return kept;
}
// the largest size at which the words fit the box
function fit(ctx, text, { width, lines, max, min, weight = 800, family = 'Manrope' }) { for (let size = max; size >= min; size -= 4) { ctx.font = `${weight} ${size}px ${family}, sans-serif`; const rows = wrap(ctx, text, width, 99); if (rows.length <= lines && rows.every(row => ctx.measureText(row).width <= width)) return { size, rows }; } ctx.font = `${weight} ${min}px ${family}, sans-serif`; return { size: min, rows: wrap(ctx, text, width, lines) }; }
export async function drawCard(item, formatId = 'storia') {
  const format = FORMATS[formatId] ?? FORMATS.storia, [W, H] = format.size, wide = W > H, [topSafe, bottomSafe] = format.safe, canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = canvas.getContext('2d');
  await Promise.all(['800 60px Manrope', '700 40px "DM Sans"', '500 40px "DM Sans"'].map(font => document.fonts?.load?.(font).catch(() => null)));
  const [label, tone] = KINDS[item.kind] ?? KINDS.traguardo, base = hex(item.color) ?? tone, deep = mix(base, '#0c0f0b', 0.62), field = mix(base, '#14130f', 0.22), paper = '#f3ead7', ink = '#1c1a14', M = wide ? 76 : 72;
  // the poster: a field of the party's colour, and the ballot paper it is printed on
  ctx.fillStyle = deep; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.beginPath(); if (wide) { ctx.moveTo(W * 0.52, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * 0.4, H); } else { ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H * 0.5); ctx.lineTo(0, H * 0.58); } ctx.closePath(); ctx.fillStyle = field; ctx.fill(); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 3; for (let x = -H; x < W; x += 46) { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); ctx.stroke(); } ctx.restore();
  const top = topSafe + 64, foot = H - bottomSafe - 58;
  // who: the portrait, large, standing on the paper
  const side = wide ? Math.min(W * 0.4, H * 0.62) : Math.min(W * 0.66, (H - topSafe - bottomSafe) * (item.rows ? 0.27 : 0.33)), px = wide ? W * 0.72 : W / 2, py = wide ? H * 0.43 : top + 110 + side / 2;
  if (item.avatar) try { const svg = avatarSvg(item.avatar, { size: 640, label: '' }), image = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18; ctx.beginPath(); ctx.arc(px, py, side / 2, 0, Math.PI * 2); ctx.fillStyle = deep; ctx.fill(); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.arc(px, py, side / 2 - 2, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(image, px - side / 2, py - side / 2, side, side); ctx.restore(); } catch { /* a card without a portrait is still a card */ }
  ctx.lineWidth = 12; ctx.strokeStyle = paper; ctx.beginPath(); ctx.arc(px, py, side / 2 + 4, 0, Math.PI * 2); ctx.stroke();
  // the name of the game, small, where a printer signs
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = paper; ctx.font = '800 34px Manrope, sans-serif'; ctx.fillText('POLITICANDO 2026', M, top + 12); ctx.textAlign = 'right'; ctx.font = '600 30px "DM Sans", sans-serif'; if (item.date) ctx.fillText(new Intl.DateTimeFormat(localeOf(), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${String(item.date).slice(0, 10)}T12:00:00Z`)), W - M, top + 12); ctx.textAlign = 'left';
  // the ballot: what happened
  const bx = wide ? M : M - 12, by = wide ? top + 60 : py + side / 2 - 34, bw = wide ? W * 0.44 : W - 2 * bx, bh = foot - 74 - by;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14; ctx.fillStyle = paper; ctx.fillRect(bx, by, bw, bh); ctx.restore(); ctx.strokeStyle = 'rgba(28,26,20,.35)'; ctx.lineWidth = 2; ctx.strokeRect(bx + 16, by + 16, bw - 32, bh - 32);
  const x = bx + 52, width = bw - 104, small = bh < 420, k = small ? 0.78 : 1; let y = by + 52 + 34 * k;
  ctx.fillStyle = mix(base, '#1c1a14', 0.25); ctx.fillRect(x, y - 26 * k, 26 * k, 26 * k); ctx.strokeStyle = paper; ctx.lineWidth = 5 * k; ctx.beginPath(); ctx.moveTo(x + 5 * k, y - 21 * k); ctx.lineTo(x + 21 * k, y - 5 * k); ctx.moveTo(x + 21 * k, y - 21 * k); ctx.lineTo(x + 5 * k, y - 5 * k); ctx.stroke();
  ctx.fillStyle = ink; ctx.font = `700 ${Math.round(32 * k)}px "DM Sans", sans-serif`; ctx.fillText(tr(item.label ?? label), x + 42 * k, y - 1);
  const floor = by + bh - 58, nameRoom = 92 * k, room = floor - nameRoom - y, rows = item.rows ?? null, big = item.big ? 1 : 0;
  const head = fit(ctx, tr(item.headline), { width, lines: 2, max: Math.round(Math.min(118, room * (rows ? 0.17 : big ? 0.26 : 0.42))), min: 34 }); y += 34 + head.size * 0.92; ctx.fillStyle = ink; for (const row of head.rows) { ctx.fillText(row, x, y); y += head.size * 1.06; } y -= head.size * 0.4;
  if (item.big) { const size = Math.round(Math.min(210, Math.max(76, (floor - nameRoom - y) * (item.detail || String(item.text ?? '').length > 44 ? 0.38 : 0.5)))); ctx.font = `800 ${size}px Manrope, sans-serif`; ctx.fillStyle = mix(base, '#1c1a14', 0.12); y += size * 0.86; ctx.fillText(item.big, x - size * 0.03, y); if (item.bigNote) { const at = x + ctx.measureText(item.big).width + 22; ctx.font = `600 ${Math.round(36 * k)}px "DM Sans", sans-serif`; ctx.fillStyle = ink; ctx.fillText(tr(item.bigNote), at, y); } y += 22; }
  if (item.text) { const left = floor - nameRoom - y, size = Math.round(Math.min(46, Math.max(30, left / 3.4))); ctx.font = `600 ${size}px "DM Sans", sans-serif`; ctx.fillStyle = 'rgba(28,26,20,.86)'; for (const row of wrap(ctx, tr(item.text), width, Math.max(1, Math.min(3, Math.floor(left / (size * 1.3)))))) { y += size * 1.24; ctx.fillText(row, x, y); } y += 8; }
  if (item.detail && floor - nameRoom - y > 44) { ctx.font = `500 ${Math.round(34 * k)}px "DM Sans", sans-serif`; y += 42 * k; ctx.fillText(tr(item.detail), x, y); }
  if (rows) { const lines = Math.ceil(rows.length / 2), step = (floor - nameRoom - y) / lines, half = width / 2, size = Math.round(Math.min(34, step * 0.3)); rows.forEach(([name, value], index) => { const cx = x + (index % 2) * half, cy = y + (Math.floor(index / 2) + 1) * step - step * 0.18; ctx.font = `800 ${Math.round(size * 1.9)}px Manrope, sans-serif`; ctx.fillStyle = mix(base, '#1c1a14', 0.12); ctx.fillText(String(value), cx, cy - size * 1.25); ctx.font = `600 ${size}px "DM Sans", sans-serif`; ctx.fillStyle = 'rgba(28,26,20,.82)'; ctx.fillText(wrap(ctx, tr(name), half - 20, 1)[0], cx, cy); }); }
  // the signature
  ctx.fillStyle = ink; ctx.fillRect(x, floor - 66 * k, width, 3); const who = fit(ctx, item.name, { width: width * (item.party ? 0.56 : 1), lines: 1, max: Math.round(44 * k), min: 24 }); ctx.fillText(who.rows[0], x, floor - 10 * k); if (item.party) { ctx.textAlign = 'right'; const force = fit(ctx, item.party, { width: width * 0.42, lines: 1, max: Math.round(30 * k), min: 18, weight: 600, family: '"DM Sans"' }); ctx.fillStyle = 'rgba(28,26,20,.8)'; ctx.fillText(force.rows[0], x + width, floor - 12 * k); ctx.textAlign = 'left'; }
  const third = W / 3; [['#2e8b57', 0], [paper, 1], ['#b8372c', 2]].forEach(([color, index]) => { ctx.fillStyle = color; ctx.fillRect(index * third, H - 14, third + 1, 14); });
  ctx.fillStyle = 'rgba(243,234,215,.82)'; ctx.font = '500 27px "DM Sans", sans-serif'; ctx.fillText(tr('Simulazione politica. Fatti e risultati appartengono al gioco.'), bx, foot + 4);
  return canvas;
}

// ---------- the window ----------
const blobOf = canvas => new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Immagine non disponibile.')), 'image/png'));
export async function openShare(item) {
  document.querySelector('.sh-back')?.remove();
  const before = document.activeElement, box = document.createElement('div'); box.className = 'sh-back report-backdrop'; let format = 'storia', canvas = null, turn = 0;
  const [label] = KINDS[item.kind] ?? KINDS.traguardo;
  box.innerHTML = `<div class="sh-box" role="dialog" aria-modal="true" aria-label="Condividi"><header><div><h2>Condividi</h2><p>${esc(label)}</p></div><button type="button" class="icon-button" data-sh-close aria-label="Chiudi">×</button></header><div class="sh-stage" aria-live="polite"></div><div class="sh-formats" role="radiogroup" aria-label="Formato">${Object.entries(FORMATS).map(([id, spec]) => `<button type="button" role="radio" aria-checked="${id === format}" data-sh-format="${id}"><i style="--r:${spec.size[0]}/${spec.size[1]}"></i><span>${spec.label}</span></button>`).join('')}</div><p class="sh-note">Il gioco non pubblica niente da solo: scegli tu dove mandare l’immagine.</p><footer><button type="button" class="primary-button" data-sh-send>Condividi</button><button type="button" class="secondary-button" data-sh-save>Salva immagine</button></footer><p class="sh-status" role="status"></p></div>`;
  document.body.append(box); const stage = box.querySelector('.sh-stage'), status = box.querySelector('.sh-status'), release = trapFocus?.(box.querySelector('.sh-box'));
  const close = () => { box.remove(); if (typeof release === 'function') release(); before?.focus?.(); };
  const draw = async () => { const mine = ++turn, made = await drawCard(item, format); if (mine !== turn) return; canvas = made; made.setAttribute('role', 'img'); made.setAttribute('aria-label', `${tr(label)}: ${tr(item.headline)}`); stage.replaceChildren(made); stage.dataset.format = format; };
  const fileOf = async () => new File([await blobOf(canvas)], `politicando-${item.kind}-${FORMATS[format].name}.png`, { type: 'image/png' });
  const save = file => { const href = URL.createObjectURL(file), link = document.createElement('a'); link.href = href; link.download = file.name; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(href), 4000); status.textContent = 'Immagine salvata.'; };
  if (!navigator.canShare) box.querySelector('[data-sh-send]').hidden = true;
  box.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } });
  box.addEventListener('click', async event => {
    if (event.target === box || event.target.closest('[data-sh-close]')) return close();
    const pick = event.target.closest('[data-sh-format]'); if (pick) { format = pick.dataset.shFormat; box.querySelectorAll('[data-sh-format]').forEach(node => node.setAttribute('aria-checked', String(node === pick))); return draw(); }
    if (!canvas) return;
    if (event.target.closest('[data-sh-save]')) { const file = await fileOf(); if (globalThis.Capacitor?.isNativePlatform?.() && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* closed by the person */ } return; } return save(file); }
    if (event.target.closest('[data-sh-send]')) { const file = await fileOf(); if (!navigator.canShare?.({ files: [file] })) { status.textContent = 'Questo dispositivo non condivide immagini: salvala e inviala da lì.'; return; } try { await navigator.share({ files: [file], title: 'Politicando 2026' }); status.textContent = 'Fatto.'; } catch (error) { if (error?.name !== 'AbortError') status.textContent = 'La condivisione non è riuscita: prova a salvare l’immagine.'; } }
  });
  box.querySelector('[data-sh-close]').focus(); await draw();
}
// a button that tells something of the career (data-share-card) or something a page already shows, such as a trophy or a match (data-share-json)
export function shareFrom(button, state) {
  const items = shareItems(state), who = items.at(-1);
  if (button.dataset.shareJson) { const given = JSON.parse(button.dataset.shareJson); return openShare({ name: who?.name ?? 'Politicando 2026', avatar: given.name ? null : who?.avatar ?? null, party: given.name ? null : who?.party ?? null, color: given.name ? null : who?.color ?? null, date: new Date().toISOString(), ...given }); }
  const id = button.dataset.shareCard, item = id.startsWith('ultima:') ? items.find(entry => entry.kind === id.slice(7)) : items.find(entry => entry.id === id); if (!item) throw new Error('Questo momento non è più disponibile.'); return openShare(item);
}
