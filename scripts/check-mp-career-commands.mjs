// Every command of the store has one class for the Multiplayer career (src/core/mp-commands.js): a new one that changes the game must be classified before it ships.
import { readFileSync } from 'node:fs';
const stamp = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const memory = new Map(); globalThis.localStorage ??= { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k) };
const { PLAY, WEEK, WORLD, SCREEN, BARRED, argsProblem, classOf, weekOptions } = await import(`../src/core/mp-commands.js?v=${stamp}`);
const { store } = await import(`../src/core/store.js?v=${stamp}`);
let passed = 0; const failures = [];
const check = (label, ok) => { if (ok) passed++; else failures.push(label); };
const text = readFileSync(new URL('../src/core/store.js', import.meta.url), 'utf8'), body = text.slice(text.indexOf('export const store = {'));
const names = Object.keys(store), at = [...body.matchAll(/^ {2}(?:async )?([a-zA-Z]+)(?:\(|:)/gm)].filter(m => names.includes(m[1]));
const all = [...PLAY, ...WEEK, ...WORLD, ...SCREEN, ...BARRED];
check('nessun comando in due classi', new Set(all).size === all.length);
for (const name of all) check(`«${name}» esiste nello store`, typeof store[name] === 'function');
at.forEach((m, i) => {
  const code = body.slice(m.index, at[i + 1]?.index ?? body.length);
  const writes = /\bstate = |\bemit\(\)|\bpersist\(|commit[A-Z]\w*\(|storage\.(save|delete|clear)/.test(code);
  if (writes) check(`«${m[1]}» cambia la partita e ha una classe`, classOf(m[1]) !== null);
});
check('un comando sconosciuto non ha classe', classOf('hasOwnProperty') === null && classOf('__proto__') === null);
check('argomenti normali accettati', argsProblem(['a', 1, { b: [1, 2, null] }]) === null);
check('funzioni rifiutate', argsProblem([() => 1]) !== null);
check('numeri non finiti rifiutati', argsProblem([Infinity]) !== null);
check('chiavi pericolose rifiutate', argsProblem([JSON.parse('{"__proto__":{"x":1}}')]) !== null);
check('testi enormi rifiutati', argsProblem(['x'.repeat(50_000)]) !== null);
check('le settimane non si chiedono dal browser', !('weeks' in weekOptions({ weeks: 40 })));
for (const f of failures) console.log(`FAIL ${f}`);
console.log(`check-mp-career-commands: ${passed} superati, ${failures.length} falliti`);
process.exit(failures.length ? 1 : 0);
