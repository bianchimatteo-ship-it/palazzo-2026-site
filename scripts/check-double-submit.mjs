// Doppio invio (Fase 2.8): le azioni con effetti economici o politici sono protette dal doppio tocco nel gestore centrale (app.js, EFFECT_TAP: un secondo tocco con gli stessi attributi
// entro 700 ms è ignorato, anche se il pulsante è stato ridisegnato), e ogni selettore protetto corrisponde a un controllo che l'interfaccia disegna davvero (nessuna voce morta).
// Le pagine con mosse costose aggiungono la loro guardia (aria-busy) dove l'azione attende: primarie. La prova in Chrome del meccanismo è check-button-response (Chiudi settimana).
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
const app = await readFile(new URL('../src/ui/app.js', import.meta.url), 'utf8');
const list = app.match(/const EFFECT_TAP = '([^']+)'/)?.[1];
assert.ok(list, 'EFFECT_TAP definito nel gestore centrale.');
const selectors = list.split(',');
const ui = (await Promise.all((await readdir(new URL('../src/ui/', import.meta.url))).filter(name => name.endsWith('.js') && name !== 'app.js').map(name => readFile(new URL(`../src/ui/${name}`, import.meta.url), 'utf8')))).join('\n') + app.replace(/const EFFECT_TAP = '[^']+'/, '');
let checks = 1;
for (const selector of selectors) {
  const [, attr, value] = selector.match(/^\[(data-[a-z-]+)(?:="([^"]+)")?\]$/) ?? [];
  assert.ok(attr, `Selettore non riconosciuto: ${selector}`);
  assert.ok(value ? ui.includes(`${attr}="${value}"`) : new RegExp(`${attr}[\\s=>]`).test(ui), `Il selettore protetto ${selector} non corrisponde a nessun controllo disegnato.`); checks++;
}
assert.ok(/SINGLE_TAP = `[^`]*\$\{EFFECT_TAP\}`/.test(app) && /stopImmediatePropagation/.test(app), 'Le azioni con effetti passano dalla stessa guardia del doppio tocco.'); checks++;
assert.ok(/typeof key === 'string' && key !== 'advance' \? 700 : 450/.test(app), 'Finestra di 700 ms per le azioni con effetti.'); checks++;
assert.ok(/\[data-primaries-action\][\s\S]{0,400}aria-busy/.test(app), 'Le mosse delle primarie hanno anche la guardia aria-busy mentre l’azione è in corso.'); checks++;
console.log(`check-double-submit: PASS (${selectors.length} azioni protette, ${checks} verifiche)`);
