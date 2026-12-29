// D1 accepts numbered parameters (?1, ?2, the same one used twice). node:sqlite does not on every version: the older ones treat «?1» as a NAMED parameter, look for a free anonymous position after it and stop with
// «column index out of range». Every stand-in therefore turns a statement written with numbers into plain «?», repeating the values in the order they appear: the same meaning, and nothing about the Worker changes.
export function numberedToPlain(sql, params = []) {
  if (!/\?\d/.test(sql)) return [sql, params];
  const values = [];
  return [sql.replace(/\?(\d+)/g, (_, n) => { values.push(params[Number(n) - 1]); return '?'; }), values];
}
