// «Profilo»: who the player is for the others — the public name, the portrait, the title, what is worn, the numbers and the achievements shown — apart from the leader of any career. Drawn from GET /api/account/profile.
import { ACHIEVEMENT_BY_ID, TIERS } from '../data/achievements.js?v=20261223-1';
import { BIO_MAX, FREE_ITEMS, ITEM_BY_ID, NAME_MAX, NAME_MIN, PRIVACY, PROFILE_ITEMS, SHOWCASE_MAX, SLOTS } from '../data/cosmetics.js?v=20261223-1';
import { medal } from './profile-art.js?v=20261223-1';
import { badgeSvg, cardSvg, inRoom, itemArt, itemInfo, portrait } from './profile-items.js?v=20261223-1';
import { WHERE } from './item-where.js?v=20261223-1';
import { originOf } from './prize-view.js?v=20261223-1';
import { reactionSvg } from './prize-art.js?v=20261223-1';
import { REACTIONS } from '../data/reactions.js?v=20261223-1';
import { dateText, esc, glyph, notice, number } from './hub-kit.js?v=20261223-1';

export const titleOf = equipped => itemInfo(equipped?.titolo)?.name || 'Cittadinanza attiva';
const stat = (label, value) => `<li><b>${esc(value)}</b><small>${esc(label)}</small></li>`;
const goals = (list, size = 56) => `<ul class="hb-showcase">${list.map(item => { const def = ACHIEVEMENT_BY_ID[item.id]; return def ? `<li>${medal(def.category, item.tier, { size })}<b>${esc(def.name)}</b><small>${esc(TIERS[item.tier])}</small></li>` : ''; }).join('')}</ul>`;
// The head of a profile: the same for the owner and for whoever looks at it. `p`: { name, bio, avatar, equipped, level }
export function profileHead(p, { action = '', season = '', scene = true } = {}) {
  const badge = p.equipped.distintivo ? badgeSvg(p.equipped.distintivo, 52) : '';
  return `<section class="hb-id" aria-label="Profilo pubblico"><div class="hb-id-card">${cardSvg(p.equipped.sfondo)}</div><div class="hb-id-body"><div class="hb-id-face">${portrait(p.avatar, p.equipped.cornice, { size: 128, preview: true, label: `Ritratto di ${p.name}` })}${p.level != null ? `<span class="hb-id-level"><small>Livello</small><b>${esc(p.level)}</b></span>` : ''}</div>
    <div class="hb-id-text"><h3 data-no-translate>${esc(p.name)}</h3><span class="pi-title">${esc(titleOf(p.equipped))}</span>${p.bio ? `<p data-no-translate>${esc(p.bio)}</p>` : ''}${season}${action}</div>${badge}</div>${scene ? `<div class="hb-id-room">${inRoom(p.avatar, p.equipped.ambiente, { size: 250, preview: true })}</div>` : ''}</section>`;
}
// what the others see (ui/player-sheet.js and «Come ti vedono gli altri»)
export function publicBody(p, extra = '') {
  return `${profileHead(p)}${extra}<section class="hb-panel"><div class="hb-head"><h3>Traguardi in vista</h3><small class="hb-count">${number(p.unlocked)} raggiunti</small></div>${p.showcase.length ? goals(p.showcase) : '<p>Nessun traguardo in vista per ora.</p>'}</section>`;
}
const PRIVACY_TEXT = Object.freeze({ privato: 'Gli altri vedono soltanto il tuo nome pubblico.', amici: 'I tuoi amici vedono il profilo completo; gli altri soltanto il nome.', pubblico: 'Chi ti incontra nel Multiplayer può aprire il tuo profilo.' });

export function renderProfile(snap, view) {
  const p = snap.profile, busy = Boolean(snap.busy), draft = view.draft ?? {}, owned = new Set(p.items.map(item => item.id));
  const editing = view.editing, equipped = { ...p.equipped, ...(view.tryOn ?? {}) }, shown = { ...p, equipped };
  const head = profileHead(shown, { action: `<div class="hb-id-actions"><button type="button" class="hb-button is-small" data-hub-avatar>${glyph('user', 16)}<span>Modifica avatar</span></button><button type="button" class="hb-button is-quiet is-small" data-hub-edit aria-expanded="${editing}">${editing ? 'Chiudi modifica' : 'Modifica profilo'}</button></div>` });
  const first = p.named || view.editing ? '' : `<section class="hb-panel hb-first"><h3>Scegli il tuo nome pubblico</h3><p>È il nome che gli altri vedono in amici, inviti, tornei e classifiche. Il nome con cui accedi resta privato.</p><button type="button" class="hb-button is-small" data-hub-edit>Scegli il nome</button></section>`;
  const locked = Boolean(p.nameFrom), name = draft.name ?? (p.named ? p.name : ''), bio = draft.bio ?? p.bio, privacy = draft.privacy ?? p.privacy;
  const form = editing ? `<form class="hb-panel hb-form" data-hub-profile-form><h3>Modifica profilo</h3>
    <label class="hb-field"><span>Nome pubblico</span><input name="name" data-hub-draft="name" value="${esc(name)}" minlength="${NAME_MIN}" maxlength="${NAME_MAX}" autocomplete="off" spellcheck="false"${locked ? ' readonly aria-describedby="hb-name-note"' : ' aria-describedby="hb-name-note"'}><small id="hb-name-note">${locked ? `Potrai cambiarlo dal ${esc(dateText(p.nameFrom))}.` : 'Da 3 a 24 caratteri. Diverso dal nome con cui accedi; si può cambiare una volta ogni 7 giorni.'}</small></label>
    <label class="hb-field"><span>Presentazione, facoltativa</span><textarea name="bio" data-hub-draft="bio" rows="2" maxlength="${BIO_MAX}">${esc(bio)}</textarea><small>Al massimo 160 caratteri, senza contatti o siti.</small></label>
    <fieldset class="hb-field"><legend>Chi vede il tuo profilo</legend><div class="hb-radios">${Object.entries(PRIVACY).map(([id, label]) => `<label class="hb-radio${privacy === id ? ' is-on' : ''}"><input type="radio" name="privacy" value="${id}" data-hub-draft="privacy"${privacy === id ? ' checked' : ''}><span><b>${label}</b><small>${PRIVACY_TEXT[id]}</small></span></label>`).join('')}</div></fieldset>
    <div class="hb-form-foot"><button type="submit" class="hb-button is-main"${busy ? ' disabled aria-busy="true"' : ''}>${busy ? 'Salvo…' : 'Salva profilo'}</button><button type="button" class="hb-button is-quiet" data-hub-edit>Annulla</button></div></form>` : '';
  const s = p.stats, stats = `<section class="hb-panel"><div class="hb-head"><h3>I tuoi numeri</h3><small>Tutte le carriere salvate online</small></div><ul class="hb-stats">${stat('Carriere', number(s.careers))}${stat('Settimane giocate', number(s.weeks))}${stat('Elezioni vinte', number(s.wins))}${stat('Proposte approvate', number(s.approved))}${stat('Partite Multiplayer', number(s.completed))}${stat('Vinte', number(s.won))}${stat('Rating', s.rating ?? '—')}${stat('Traguardi', `${number(p.unlocked)} su ${number(p.total)}`)}</ul></section>`;
  const inView = view.showcase ?? p.showcase, changed = view.showcase && view.showcase.join() !== p.showcase.join();
  const showcase = `<section class="hb-panel"><div class="hb-head"><h3>Traguardi in vista</h3><small class="hb-count">${inView.length} di ${SHOWCASE_MAX}</small></div>${p.tiers.length ? `<div class="hb-pick" role="group" aria-label="Scegli i traguardi da mostrare">${p.tiers.map(item => { const def = ACHIEVEMENT_BY_ID[item.id], on = inView.includes(item.id); return def ? `<button type="button" class="hb-pick-item${on ? ' is-on' : ''}" aria-pressed="${on}" data-hub-show="${esc(item.id)}"${!on && inView.length >= SHOWCASE_MAX ? ' disabled' : ''}>${medal(def.category, item.tier, { size: 46 })}<span><b>${esc(def.name)}</b><small>${esc(TIERS[item.tier])}</small></span></button>` : ''; }).join('')}</div>${changed ? `<div class="hb-form-foot"><button type="button" class="hb-button is-small" data-hub-show-save${busy ? ' disabled' : ''}>Salva i traguardi scelti</button></div>` : ''}` : '<p>Quando raggiungi un traguardo puoi metterlo in vista qui.</p>'}</section>`;
  const slot = view.slot ?? 'cornice', all = PROFILE_ITEMS.filter(item => item.slot === slot), gained = p.items.filter(item => !ITEM_BY_ID[item.id]).map(item => itemInfo(item.id)).filter(item => item?.slot === slot);
  const where = WHERE[slot];
  const optional = ['distintivo', 'ingresso', 'vittoria'].includes(slot);
  const cards = [...(optional ? [{ id: '', name: 'Nessuno' }] : []), ...all, ...gained].map(item => {
    const free = FREE_ITEMS.some(f => f.id === item.id) || !item.id, has = free || owned.has(item.id), on = (equipped[slot] ?? '') === item.id, worn = (p.equipped[slot] ?? '') === item.id;
    return `<button type="button" class="hb-item is-${slot}${on ? ' is-on' : ''}${has ? '' : ' is-locked'}" data-hub-item="${slot}|${esc(item.id)}" aria-pressed="${on}"><span class="hb-item-art">${item.id ? itemArt(item.id, { avatar: p.avatar, size: 84 }) : '<i class="hb-none"></i>'}</span><b>${esc(item.name)}</b><small>${item.note ? `${esc(item.note)} · ` : ''}${worn ? 'In uso' : free ? 'Gratis' : has ? 'Tuo' : esc(originOf(item.id).short)}</small></button>`;
  }).join('');
  // the reactions are not worn: they are said in the Multiplayer; touched here, they play their gesture
  const reactions = slot !== 'reazione' ? '' : REACTIONS.map(item => { const has = !item.item || owned.has(item.item); return `<button type="button" class="hb-item is-reazione${has ? '' : ' is-locked'}" data-hub-reaction="${esc(item.id)}"><span class="hb-item-art">${reactionSvg(item.id, 70)}</span><b>${esc(item.name)}</b><small>${!item.item ? 'Gratis' : has ? 'Tua' : esc(originOf(item.item).short)}</small></button>`; }).join('');
  const trying = view.tryOn ? Object.entries(view.tryOn).filter(([key, id]) => (p.equipped[key] ?? '') !== (id ?? '')) : [], blocked = trying.some(([, id]) => id && !owned.has(id) && !FREE_ITEMS.some(f => f.id === id));
  const missing = blocked ? originOf(trying.find(([, id]) => id && !owned.has(id) && !FREE_ITEMS.some(f => f.id === id))[1]) : null;
  const effect = slot === 'ingresso' || slot === 'vittoria', chosen = equipped[slot];
  const wardrobe = `<section class="hb-panel hb-wear"><div class="hb-head"><h3>Il tuo stile</h3><small>Tocca un oggetto per provarlo</small></div><div class="hb-filters" role="group" aria-label="Che cosa cambiare">${[...Object.entries(SLOTS), ['reazione', 'Reazioni']].map(([id, label]) => `<button type="button" class="hb-filter${slot === id ? ' is-on' : ''}" aria-pressed="${slot === id}" data-hub-slot="${id}">${esc(label)}</button>`).join('')}</div>${where ? `<p class="hb-where">${where}</p>` : ''}<div class="hb-items">${slot === 'reazione' ? reactions : cards}</div>
    ${chosen ? `<div class="hb-form-foot hb-chosen"><span><b>${esc(itemInfo(chosen)?.name ?? '')}</b><small>${esc(SLOTS[slot])}</small></span><button type="button" class="hb-button is-quiet is-small" data-hub-${effect ? 'play' : 'sheet'}="${esc(chosen)}">${effect ? 'Guarda l’animazione' : 'Vedi la scheda'}</button></div>` : ''}${trying.length ? `<div class="hb-form-foot hb-try">${blocked ? `<span>Lo stai provando, ma non è ancora tuo. ${esc(missing.long)}.</span>${missing.pass ? '<button type="button" class="hb-button is-small" data-hub-tab="pass">Vai al Pass</button>' : ''}` : `<button type="button" class="hb-button is-main is-small" data-hub-wear${busy ? ' disabled' : ''}>Usa questo stile</button>`}<button type="button" class="hb-button is-quiet is-small" data-hub-unwear>Annulla</button></div>` : ''}</section>`;
  return `${notice(snap.message)}${snap.stale || snap.error === 'offline' ? notice({ tone: 'warn', text: 'Dati dell’ultimo collegamento: per modificare il profilo serve la rete.' }) : ''}${head}${first}${form}${wardrobe}<div class="hb-two hb-half">${stats}${showcase}</div>
    <p class="hb-fine">${glyph('shield', 14)}<span>L’avatar del profilo è diverso da quello delle tue carriere: cambiarlo qui non cambia i tuoi politici. Email, nome di accesso, partito e voti non compaiono mai.</span></p>`;
}
