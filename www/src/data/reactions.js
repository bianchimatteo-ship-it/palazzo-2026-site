// THE REACTIONS of the Multiplayer: the only pictures that travel between two players, in a match (quick reactions) and in the chat between friends. An id, a name, a drawing with its gesture (ui/prize-art.js); four are for everybody, the
// others are objects of the account (`item`, given by the Pass in levels that were already cosmetic) and stay after the season. The Worker checks the right at every sending. No imports, no effect on a match.
const R = (id, name, extra = {}) => Object.freeze({ id, name, ...extra });
export const REACTIONS = Object.freeze([
  R('applauso', 'Applauso'), R('sorpreso', 'Sorpreso'), R('daccordo', 'D’accordo'), R('calma', 'Calma'),
  R('react-stretta', 'Stretta di mano', { item: 'react-stretta', track: 'free' }), R('react-idea', 'Buona idea', { item: 'react-idea', track: 'free' }),
  R('react-campanella', 'Campanella dell’Aula', { item: 'react-campanella', track: 'premium' }), R('react-ovazione', 'Ovazione', { item: 'react-ovazione', track: 'premium' }),
  // the fifteen of the pack «politicando_reactions_pack» (data/billing-catalog.js): one right of the account, asked by the Worker at every sending; the drawings are in ui/reaction-art.js
  ...[['dibattito', [['obiezione', 'Obiezione'], ['replica', 'Replica'], ['parola', 'Prendo la parola']]], ['diplomazia', [['compromesso', 'Compromesso'], ['tavolo', 'Tavolo aperto'], ['intesa', 'Intesa raggiunta']]],
    ['campagna', [['saluto', 'Saluto alla folla'], ['comizio', 'Comizio'], ['carica', 'Carica!']]], ['vittoria', [['esultanza', 'Esultanza'], ['trionfo', 'Trionfo'], ['festa', 'Festa del partito']]],
    ['ironiche', [['facepalm', 'Facepalm'], ['ops', 'Ops!'], ['silenzio', 'Silenzio imbarazzante']]]].flatMap(([collection, list]) => list.map(([id, name]) => R(`react-${id}`, name, { pack: 'reactions_pack', collection })))
]);
export const REACTION_COLLECTIONS = Object.freeze({ dibattito: 'Dibattito', diplomazia: 'Diplomazia', campagna: 'Campagna', vittoria: 'Vittoria', ironiche: 'Ironiche' });
// May this account send it? `items`: the objects it owns, `rights`: its entitlements (the pack is one). The same rule in the Worker (which decides) and in the pages (which only show).
export const reactionAllowed = (item, items, rights) => (item.pack ? rights.has(item.pack) : !item.item || items.has(item.item));
export const REACTION_BY_ID = Object.freeze(Object.fromEntries(REACTIONS.map(item => [item.id, item])));

// the ready-made sentences of a match: valid with anybody, friends or not
export const QUICK_MESSAGES = Object.freeze({
  'buona-partita': 'Buona partita!', 'ben-giocata': 'Ben giocata.', 'serve-tempo': 'Mi serve ancora un po’ di tempo.', 'proposta-in-arrivo': 'Sto preparando una proposta.',
  'disposto-a-trattare': 'Sono disposto a trattare.', 'rivincita': 'Giochiamo la rivincita?', 'grazie': 'Grazie, partita corretta.'
});
