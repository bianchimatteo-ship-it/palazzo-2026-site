// THE RULES OF A CLUB THAT THE PAGES AND THE WORKER SHARE. No price and no power: what a club gives never enters a match.
// Three ways in: 0 only with an invitation or the code, 1 anybody, 2 anybody may ask and the guide of the club answers. (the column `open` of mp_clubs, that already held 0 and 1)
export const CLUB_ACCESS = Object.freeze({ invito: 0, aperto: 1, richiesta: 2 });
export const accessName = open => (Number(open) === 1 ? 'aperto' : Number(open) === 2 ? 'richiesta' : 'invito');
// The offices, from the first to the last. The ids are the ones already written on the server: «capitano» is the president of the club, «vice» the vice-president.
export const CLUB_ROLES = Object.freeze(['capitano', 'vice', 'consigliere', 'membro']);
// THE GOAL OF THE WEEK: the ranked matches of the whole Multiplayer that the members really played, from Monday to Sunday in Rome. A member brings three at most, so nobody does it alone and nobody has to play without end; two members at
// least must have played. Each step is worth something only to who has brought a match, and the same person is paid once a week for each step, whatever club they are in. Free, equal for everybody, never for sale.
// HOW MANY MATCHES each step asks depends on how big the club was when the week began (goalSize): with the same numbers for all, a club of two could bring six matches and never reach eight. The prizes are the same for every size.
const prizes = [300, 600, 1000], steps = (...at) => Object.freeze(at.map((n, i) => Object.freeze({ at: n, funds: prizes[i] })));
export const CLUB_GOAL = Object.freeze({ each: 3, people: 2, steps: steps(3, 8, 15), since: '2026-12-28', bands: Object.freeze([
  Object.freeze({ upTo: 2, steps: steps(2, 4, 5) }), Object.freeze({ upTo: 4, steps: steps(3, 5, 7) }), Object.freeze({ upTo: 7, steps: steps(3, 7, 11) }),
  Object.freeze({ upTo: 14, steps: steps(4, 9, 16) }), Object.freeze({ upTo: 24, steps: steps(6, 14, 24) }), Object.freeze({ upTo: 30, steps: steps(8, 18, 32) })]) });
// The size that counts: who of the members at the first instant of the week had brought a match in the two weeks before, and never less than a third of those members (a club that stops for two weeks does not come back with the goal of a club of two).
export const goalSize = (members, active) => Math.min(30, Math.max(2, active, Math.ceil(members / 3)));
// The steps of a week (`week`: its Monday). The weeks before the rule keep the numbers they began with.
export const goalSteps = (week, size) => (week < CLUB_GOAL.since ? CLUB_GOAL.steps : (CLUB_GOAL.bands.find(band => size <= band.upTo) ?? CLUB_GOAL.bands.at(-1)).steps);
// THE PRIZE OF THE SEASON: who receives it (the prizes themselves: CLUB_PRIZES in src/data/chests.js). Three valid matches finished in the season; who left another club must have come in fourteen days before the end.
export const CLUB_SEASON_RULES = Object.freeze({ matches: 3, transferDays: 14 });
// THE TOURNAMENTS INSIDE A CLUB: brackets of real matches of two. No prize: the name on the wall of the club.
export const CLUB_TOUR = Object.freeze({ sizes: Object.freeze([4, 8, 16]), min: 3, open: 3, name: 40, about: 240, roundDays: Object.freeze([3, 5, 7, 10, 14]), aheadDays: 60, organisers: 6 });
export const CLUB_TEXT = Object.freeze({ about: 300, rules: 3000, revisions: 10 });
