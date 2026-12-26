// THE RULES OF A CLUB THAT THE PAGES AND THE WORKER SHARE. No price and no power: what a club gives never enters a match.
// Three ways in: 0 only with an invitation or the code, 1 anybody, 2 anybody may ask and the guide of the club answers. (the column `open` of mp_clubs, that already held 0 and 1)
export const CLUB_ACCESS = Object.freeze({ invito: 0, aperto: 1, richiesta: 2 });
export const accessName = open => (Number(open) === 1 ? 'aperto' : Number(open) === 2 ? 'richiesta' : 'invito');
// The offices, from the first to the last. The ids are the ones already written on the server: «capitano» is the president of the club, «vice» the vice-president.
export const CLUB_ROLES = Object.freeze(['capitano', 'vice', 'consigliere', 'membro']);
// THE GOAL OF THE WEEK: the ranked matches of the whole Multiplayer that the members really played, from Monday to Sunday in Rome. A member brings three at most, so nobody does it alone and nobody has to play without end; two members at
// least must have played. Each step is worth something only to who has brought a match, and the same person is paid once a week for each step, whatever club they are in. Free, equal for everybody, never for sale.
export const CLUB_GOAL = Object.freeze({ each: 3, people: 2, steps: Object.freeze([Object.freeze({ at: 3, funds: 300 }), Object.freeze({ at: 8, funds: 600 }), Object.freeze({ at: 15, funds: 1000 })]) });
