// What an action costs, in one shape for every engine (activities, society, regime, people, personal life): { ap, funds, capital }.
// - ap: the player's days of the week (real time taken from other commitments)
// - funds: the personal funds of the career (a real expense: travel, events, staff)
// - capital: political capital (negotiations, concessions, appointments, the exercise of power)
// The party treasury and the public budget are separate resources and never paid from here. A price with nothing in it is FREE: the store charges nothing and the
// interface says «Gratuita», never «0 giorni» or «0 €». Engines keep their own legacy `cost` (a number = political capital) for old saves and tests: priceOf reads both.
import { book } from './finance-engine.js?v=20261217-10';

export const FREE = Object.freeze({ ap: 0, funds: 0, capital: 0 });
export function priceOf(item) {
  if (!item) return FREE;
  const legacy = typeof item.cost === 'number' ? { capital: item.cost } : (item.cost ?? {});
  return { ap: Math.max(0, item.ap ?? legacy.ap ?? 0), funds: Math.max(0, item.funds ?? legacy.funds ?? 0), capital: Math.max(0, legacy.capital ?? 0) };
}
export const isFree = price => !price.ap && !price.funds && !price.capital;
// why the player cannot pay (null = can pay)
export function priceProblem(price, { ap = Infinity, funds = Infinity, capital = Infinity } = {}) {
  if (price.ap && ap < price.ap) return price.ap === 1 ? 'Serve un giorno libero: questa settimana non ne restano.' : `Servono ${price.ap} giorni: questa settimana ne restano ${ap}.`;
  if (price.funds && funds < price.funds) return `Servono ${price.funds} € di fondi personali.`;
  if (price.capital && capital < price.capital) return 'Capitale politico insufficiente.';
  return null;
}
export function priceText(price) {
  const parts = [price.ap ? `${price.ap} ${price.ap === 1 ? 'giorno' : 'giorni'}` : '', price.funds ? `${price.funds} €` : '', price.capital ? `${price.capital} capitale politico` : ''].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Gratuita';
}
// charge the price on a COPY of the game (the caller owns it): days of the week, personal funds (in the ledger, with the category), political capital
export function chargePrice(game, price, { label = null, date = null, category = 'altro' } = {}) {
  const problem = priceProblem(price, { ap: game.week?.ap ?? 0, funds: game.resources?.funds ?? 0, capital: game.resources?.politicalCapital ?? 0 });
  if (problem) throw new Error(problem);
  if (price.ap) game.week = { ...game.week, ap: game.week.ap - price.ap };
  if (price.funds) book(game, -price.funds, category, label, date);
  if (price.capital) game.resources = { ...game.resources, politicalCapital: Math.max(0, game.resources.politicalCapital - price.capital) };
  return game;
}
