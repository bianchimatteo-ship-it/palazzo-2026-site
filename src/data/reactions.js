// THE REACTIONS of the Multiplayer: the only pictures that travel between two players, in a match (quick reactions) and in the chat between friends. An id, a name, a drawing with its gesture (ui/prize-art.js); four are for everybody, the
// others are objects of the account (`item`, given by the Pass in levels that were already cosmetic) and stay after the season. The Worker checks the right at every sending. No imports, no effect on a match.
const R = (id, name, extra = {}) => Object.freeze({ id, name, ...extra });
export const REACTIONS = Object.freeze([
  R('applauso', 'Applauso'), R('sorpreso', 'Sorpreso'), R('daccordo', 'D’accordo'), R('calma', 'Calma'),
  R('react-stretta', 'Stretta di mano', { item: 'react-stretta', track: 'free' }), R('react-idea', 'Buona idea', { item: 'react-idea', track: 'free' }),
  R('react-campanella', 'Campanella dell’Aula', { item: 'react-campanella', track: 'premium' }), R('react-ovazione', 'Ovazione', { item: 'react-ovazione', track: 'premium' })
]);
export const REACTION_BY_ID = Object.freeze(Object.fromEntries(REACTIONS.map(item => [item.id, item])));
