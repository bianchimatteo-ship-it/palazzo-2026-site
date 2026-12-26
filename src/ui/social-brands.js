// The two social networks of the game: Politigram (short posts, declarations, questions) and Facepolis (clips to watch). Each has its own mark and its own colour, so one always knows on which of the two one is.
// The marks are drawn here (they stay sharp at any size); the large one of the page is the same shape made in Blender (art/blender/social.py), and the drawing stays behind it if the picture does not arrive.
import { photoOr } from '../data/assets.js?v=20261226-1';
const MARKS = Object.freeze({
  // a speech balloon that holds a column: the word that becomes a public matter
  politigram: '<path d="M10 7h28a6 6 0 0 1 6 6v17a6 6 0 0 1-6 6H24l-9 7v-7h-5a6 6 0 0 1-6-6V13a6 6 0 0 1 6-6Z" fill="#f1ead8"/><path d="M15.5 14h17M15.5 29.5h17" stroke="#1c5a3e" stroke-width="3" stroke-linecap="round"/><path d="M19 17v9.5M24 17v9.5M29 17v9.5" stroke="#1c5a3e" stroke-width="3" stroke-linecap="round"/><path d="M4 30.5V30a6 6 0 0 0 6 6h28a6 6 0 0 0 6-6v.5a6 6 0 0 1-6 6H24l-9 7v-7h-5a6 6 0 0 1-6-6Z" fill="#c4a66a"/>',
  // a palace that is also a face: two windows, a gate that is the key to press to watch
  facepolis: '<path d="M24 4 42 14v4H6v-4Z" fill="#c4a66a"/><path d="M8 19h32v18a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5Z" fill="#f1ead8"/><circle cx="16.5" cy="25" r="2.7" fill="#8f2f28"/><circle cx="31.5" cy="25" r="2.7" fill="#8f2f28"/><path d="M20.2 28.2v10.2a1 1 0 0 0 1.5.9l8.3-5.1a1 1 0 0 0 0-1.7l-8.3-5.2a1 1 0 0 0-1.5.9Z" fill="#8f2f28"/>'
});
export const BRANDS = Object.freeze({
  piazza: { mark: 'politigram', name: 'Politigram', say: 'La politica scritta, una frase alla volta.', about: 'Post, prese di posizione, domande ai cittadini. Qui si discute.' },
  visione: { mark: 'facepolis', name: 'Facepolis', say: 'La politica che si guarda in faccia.', about: 'Clip brevi: persone, luoghi, risultati. Qui si guarda.' }
});
export const brandMark = (net, size = 28) => { const brand = BRANDS[net]; if (!brand) return ''; const id = `social-${brand.mark}`, drawn = MARKS[brand.mark]; return `<svg class="so2-brand is-${brand.mark}" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${size >= 44 ? photoOr(id, 0, 0, 48, 48, drawn) : drawn}</svg>`; };
