// THE SHEET of an object, the same from the profile, the Pass and the shop: what it is, where it will be seen (drawn with the very component of that page), how it is got, how long it lasts, and its preview. Trying is never owning: nothing is
// granted here; the choice made (use it, go to the Pass…) goes back to who opened the sheet.
import { avatarItemOf, slotOf } from '../data/cosmetics.js?v=20261224-2';
import { avatarFullSvg } from './stage-art.js?v=20261224-2';
import { cardSvg, effectSvg, inRoom, itemInfo, portrait, badgeSvg } from './profile-items.js?v=20261224-2';
import { profileHead } from './hub-profile.js?v=20261224-2';
import { chip, esc, glyph, loadHubStyle } from './hub-kit.js?v=20261224-2';
import { reactionSvg } from './prize-art.js?v=20261224-2';
import { mountPreview, previewMarkup } from './preview-player.js?v=20261224-2';
import { WHERE, dress, pieceKind, pieceName } from './item-where.js?v=20261224-2';
import { trapFocus } from './focus-trap.js?v=20261224-2';

const LOOPS = new Set(['cornice', 'sfondo', 'ambiente', 'distintivo']);
const MODELS = Object.freeze([['mio', 'Il tuo avatar'], ['maschile', 'Modello maschile'], ['femminile', 'Modello femminile']]);

// `items`: the ids of the object (more than one for a set). `person`: { name, avatar, equipped, bio, level }. `facts`: [[title, text]]. `actions`: [{ id, label, quiet }]. Resolves with the id of the action chosen, or null.
export async function openItemSheet({ items, title = '', kicker = '', person = {}, status = null, facts = [], actions = [], extras = '', art = '', play = false, translate = () => {}, doc = globalThis.document }) {
  await loadHubStyle(doc); doc.querySelector('.hb-item-sheet')?.remove();
  const clothes = items.filter(avatarItemOf), others = items.filter(id => !avatarItemOf(id)), main = others.find(id => slotOf(id) !== 'titolo') ?? others[0] ?? null, slot = clothes.length ? 'avatar' : main ? slotOf(main) : null, animated = !clothes.length && Boolean(main) && (['reazione', 'ingresso', 'vittoria'].includes(slot) || (LOOPS.has(slot) && itemInfo(main)?.animated));
  const me = { name: person.name ?? 'Il tuo nome', avatar: person.avatar ?? {}, bio: person.bio ?? '', level: person.level ?? null, equipped: { cornice: 'frame-semplice', sfondo: 'card-antracite', ambiente: 'room-studio', titolo: 'title-cittadino', ...(person.equipped ?? {}) } };
  // a set with clothes AND something that moves (level 30: the look and the party of the victory): the figure first, then the animation with its own player
  const moving = clothes.length ? others.find(id => ['ingresso', 'vittoria'].includes(slotOf(id))) ?? null : null;
  const view = { model: 'mio', after: true, close: false }, worn = { ...me, equipped: { ...me.equipped, ...Object.fromEntries(others.map(id => [slotOf(id), id])) } };
  const body = () => (view.model === 'mio' ? me.avatar : { ...me.avatar, face: view.model, beard: view.model === 'femminile' ? 'nessuna' : me.avatar.beard, moustache: view.model === 'femminile' ? 'nessuno' : me.avatar.moustache });
  // the very surfaces of the game: the head of the profile, the room of the figure, the row of a list
  const row = () => `<div class="is-row">${portrait(worn.avatar, worn.equipped.cornice, { size: 64, preview: true })}<span><b data-no-translate>${esc(worn.name)}</b><small>${esc(itemInfo(worn.equipped.titolo)?.name ?? '')}</small></span></div>`;
  const scene = ({ still = false } = {}) => {
    if (slot === 'ingresso' || slot === 'vittoria') return `${effectSvg(main, { still })}<strong data-no-translate>${esc(me.name)}</strong>`;
    if (slot === 'reazione') return `<div class="is-pair is-reaction">${reactionSvg(main, 170, { still, label: esc(itemInfo(main)?.name ?? '') })}</div>`;
    if (slot === 'ambiente') return inRoom(me.avatar, main, { size: 300, preview: true });
    if (slot === 'cornice') return `<div class="is-pair">${portrait(me.avatar, main, { size: 200, preview: true })}${row()}</div>`;
    if (slot === 'distintivo') return `<div class="is-pair">${badgeSvg(main, 150)}</div>${profileHead(worn, { scene: false })}`;
    if (slot === 'titolo') return `<div class="is-pair">${row()}</div>${profileHead(worn, { scene: false })}`;
    return slot === 'sfondo' ? profileHead(worn, { scene: false }) + `<div class="is-swatch">${cardSvg(main)}</div>` : '';
  };
  const CROP = { outfit: '-62 -232 124 118', trousers: '-62 -128 124 132', shoes: '-62 -30 124 38', accessory: '-52 -232 104 92', wrist: '-78 -140 72 56', headwear: '-42 -314 84 84', earring: '-42 -300 84 72', piercing: '-42 -300 84 72' };
  const figure = () => { const avatar = body(), look = view.after ? dress(avatar, items) : avatar, one = clothes.length === 1 ? avatarItemOf(clothes[0]).field : null;
    return `<div class="is-clothes">${view.close && one ? avatarFullSvg(look, { size: 330, preview: true, label: '', crop: CROP[one] }) : inRoom(look, me.equipped.ambiente, { size: 330, preview: true })}</div>`; };
  const group = (name, label, list, on) => `<div class="is-choice" role="group" aria-label="${esc(label)}">${list.map(([id, text]) => `<button type="button" class="hb-filter${on === id ? ' is-on' : ''}" aria-pressed="${on === id}" data-is-${name}="${id}">${esc(text)}</button>`).join('')}</div>`;
  const controls = () => `${group('model', 'Su chi provarlo', MODELS, view.model)}${group('after', 'Confronto', [['0', 'Prima'], ['1', 'Dopo']], view.after ? '1' : '0')}${clothes.length === 1 ? group('zoom', 'Inquadratura', [['0', 'Figura intera'], ['1', 'Dettaglio']], view.close ? '1' : '0') : ''}`;
  const root = doc.createElement('div'); root.className = 'hb-overlay hb-item-sheet'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'is-title');
  const parts = extras ? `<section><h4>Che cosa comprende</h4>${extras}</section>` : items.length > 1 ? `<section><h4>Che cosa comprende</h4><ul class="hb-gets">${items.map(id => `<li><b>${esc(pieceName(id))}</b><small>${esc(pieceKind(id))}</small></li>`).join('')}</ul></section>` : '';
  const name = title || pieceName(items[0]), what = !items.length ? 'Premio per le tue carriere' : items.length > 1 ? 'Set completo' : pieceKind(items[0]);
  root.innerHTML = `<div class="hb-sheet is-item" tabindex="-1"><header class="hb-top"><div class="hb-top-text"><span class="hb-kicker">${esc(kicker || (items.length > 1 ? 'SET' : what))}</span><h2 id="is-title">${esc(name)}</h2></div><button type="button" class="hb-close" data-is-close aria-label="Chiudi"><span aria-hidden="true">×</span></button></header>
    <div class="hb-body"><div class="is-view">${clothes.length ? `<div data-is-figure>${figure()}</div><div class="is-controls" data-is-controls>${controls()}</div>${moving ? `<section class="is-moving"><h4>${esc(pieceKind(moving))}: ${esc(pieceName(moving))}</h4>${previewMarkup('', { wide: true })}<p>${esc(WHERE[slotOf(moving)])}</p></section>` : ''}` : animated ? previewMarkup('', { wide: ['ingresso', 'vittoria'].includes(slot) }) : `<div class="pv is-fixed"><div class="pv-stage${main ? '' : ' is-coin'}">${main ? scene() : art}</div></div>`}</div>
      <div class="is-text">${status ? chip(status[0], status[1]) : ''}${slot ? `<section class="is-where"><h4>${glyph('target', 16)}<span>Dove lo vedrai</span></h4><p>${esc(WHERE[slot] ?? '')}</p></section>` : ''}${parts}
        <dl class="is-facts">${[['Che cos’è', what], ...(clothes.length ? [['Compatibilità', 'Volto maschile e femminile; si combina con ogni altro capo']] : []), ...facts, ['Effetto sul gioco', items.length ? 'Nessuno: cambia solo l’aspetto' : 'Un aiuto nelle carriere, mai nel Multiplayer']].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        ${actions.length ? `<div class="hb-form-foot">${actions.map(item => `<button type="button" class="hb-button${item.quiet ? ' is-quiet' : ''}" data-is-action="${esc(item.id)}"${item.disabled ? ' disabled' : ''}>${esc(item.label)}</button>`).join('')}</div>` : ''}</div></div></div>`;
  doc.body.append(root); translate(root);
  let player = null;
  if (animated) player = mountPreview(root.querySelector('[data-pv]'), { draw: ({ still }) => (still ? `<div class="pi-frozen">${scene({ still: true })}</div>` : scene()), duration: ['ingresso', 'vittoria'].includes(slot) ? 3000 : slot === 'reazione' ? 2200 : 6000, doc, translate });
  if (moving) player = mountPreview(root.querySelector('[data-pv]'), { draw: ({ still }) => { const picture = `${effectSvg(moving, { still })}<strong data-no-translate>${esc(me.name)}</strong>`; return still ? `<div class="pi-frozen">${picture}</div>` : picture; }, duration: 3000, doc, translate });
  return new Promise(resolve => {
    let open = true, release = () => {};
    const finish = value => { if (!open) return; open = false; player?.destroy(); root.remove(); release(); resolve(value); };
    const redraw = attribute => { root.querySelector('[data-is-figure]').innerHTML = figure(); root.querySelector('[data-is-controls]').innerHTML = controls(); translate(root); root.querySelector(attribute)?.focus({ preventScroll: true }); };
    root.addEventListener('click', event => {
      event.stopPropagation(); const t = event.target, value = key => t.closest(`[data-is-${key}]`)?.getAttribute(`data-is-${key}`); let next;
      if (t === root || t.closest('[data-is-close]')) return finish(null);
      if ((next = value('action')) != null) return finish(next);
      if ((next = value('model')) != null) { view.model = next; return redraw(`[data-is-model="${next}"]`); }
      if ((next = value('after')) != null) { view.after = next === '1'; return redraw(`[data-is-after="${next}"]`); }
      if ((next = value('zoom')) != null) { view.close = next === '1'; redraw(`[data-is-zoom="${next}"]`); }
    });
    release = trapFocus(root, { onEscape: () => finish(null), initial: animated ? '[data-pv-toggle]' : '[data-is-close]', doc });
    // «Guarda l’animazione» is already the choice to see it: it starts at once, unless the device asks for less motion
    if (play && player?.state === 'pronta') { if (moving) root.querySelector('.is-moving').scrollIntoView({ block: 'nearest' }); player.play(); }
  });
}
