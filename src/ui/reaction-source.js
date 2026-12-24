// Where a reaction comes from, in the words of the tray: the Pass (track and level) or the pack of the shop. One place for the chat, the duels and the careers.
import { REACTIONS } from '../data/reactions.js?v=20261224-13';
import { TRACKS } from '../data/pass-season.js?v=20261224-13';
export const sourceOf = item => { if (!item) return 'Pacchetto Reazioni'; for (const [track, list] of Object.entries(TRACKS)) { const row = list.find(r => r.items?.includes(item)); if (row) return `Pass ${track === 'premium' ? 'Premium' : 'gratuito'}, livello ${row.level}`; } return 'Politicando Pass'; };
export const lockedNote = id => { const r = REACTIONS.find(x => x.id === id); return r ? `«${r.name}» ${r.pack ? 'fa parte del Pacchetto Reazioni: la provi nel Negozio, alla voce Reazioni.' : `si sblocca con ${sourceOf(r.item)}. Poi resta tua anche a stagione finita.`}` : ''; };
export const freeReactions = () => REACTIONS.filter(r => !r.item && !r.pack).map(r => r.id);
