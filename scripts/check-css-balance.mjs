// The stylesheets are whole: every brace opened is closed, in order, in each file of src. One missing brace switches off every rule after it without any error in the browser, so it is checked here.
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
const dir = new URL('../src/', import.meta.url); let files = 0, rules = 0;
for (const name of (await readdir(dir)).filter(item => item.endsWith('.css'))) {
  const text = (await readFile(new URL(name, dir), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, m => ' '.repeat(m.length));
  let depth = 0, line = 1, opened = 0; const at = [];
  for (const c of text) { if (c === '\n') line++; else if (c === '{') { depth++; opened++; at.push(line); } else if (c === '}') { depth--; at.pop(); assert.ok(depth >= 0, `${name}:${line}: una graffa chiusa di troppo.`); } }
  assert.equal(depth, 0, `${name}: la graffa aperta alla riga ${at.at(-1)} non è chiusa.`);
  for (const [i, row] of text.split('\n').entries()) assert.ok(!/@media[^{]*\{\s*@media/.test(row), `${name}:${i + 1}: due @media annidati sulla stessa riga.`);
  files++; rules += opened;
}
console.log(`Fogli di stile interi: ${files} file, ${rules} regole, ogni graffa aperta è chiusa.`);
