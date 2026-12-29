// The strict binding of the older node:sqlite (Node 22.5 and followers): a «?NNN» parameter has a name, so it is skipped when a positional value looks for its place, and the statement stops with «column index out of range».
// Importing this file makes every version behave like that: a stand-in that lets a numbered parameter through fails here, on any machine, instead of only on some. Used by check-mp-search.mjs.
import { StatementSync, DatabaseSync } from 'node:sqlite';
const prep = DatabaseSync.prototype.prepare;
DatabaseSync.prototype.prepare = function (sql) { const st = prep.call(this, sql); if (!/\?\d/.test(sql)) return st;
  const free = (sql.match(/\?(?!\d)/g) ?? []).length; const guard = name => (...a) => { if (a.length > free) { throw Object.assign(new Error('column index out of range'), { code: 'ERR_SQLITE_ERROR', errcode: 25 }); } return st[name](...a); };
  return { get: guard('get'), all: guard('all'), run: guard('run') }; };
