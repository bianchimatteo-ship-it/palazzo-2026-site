// Drives the wizard of the Multiplayer (src/ui/mp-wizard.js) through its real controls: the same radios, fields, cards and buttons a player uses. Shared by the browser suites of the Multiplayer.
import { pause, waitFor } from './browser.mjs';
export function wizardDriver(evaluate) {
  const click = sel => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el || el.disabled) return false; el.click(); return true; })()`);
  const set = (sel, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  const step = () => evaluate(`document.querySelector('.career-wizard .wizard-chips .current b')?.textContent.trim().toLowerCase() ?? ''`);
  const steps = () => evaluate(`[...document.querySelectorAll('.career-wizard .wizard-chips li b')].map(b => b.textContent.trim().toLowerCase())`);
  const body = () => evaluate(`document.querySelector('.career-wizard')?.innerText ?? ''`);
  const opened = () => waitFor(() => evaluate(`Boolean(document.querySelector('.career-wizard .wizard-chips'))`), 15000).then(() => pause(200));
  const next = async () => { const before = await step(); await click('[data-mpw-next]'); await pause(300); return await step() !== before; };
  const pick = async (name, value) => { const done = await click(`.career-wizard input[name="mp_${name}"][value="${value}"]`); await pause(250); return done; };
  const leader = async (first, last) => { await set('.career-wizard [name=firstName]', first); await set('.career-wizard [name=lastName]', last); };
  const program = ids => evaluate(`(async () => { const sleep = ms => new Promise(r => setTimeout(r, ms)); const on = id => document.querySelector('.career-wizard [name=partyProgram][value="' + id + '"]'); for (const b of [...document.querySelectorAll('.career-wizard [name=partyProgram]:checked')].map(b => b.value)) { on(b)?.click(); await sleep(40); } for (const id of ${JSON.stringify(ids)}) { const b = on(id); if (b && !b.disabled) b.click(); await sleep(40); } return document.querySelectorAll('.career-wizard [name=partyProgram]:checked').length; })()`);
  const newParty = async (name, abbr, ids = ['economia', 'ambiente', 'lavoro']) => { await click('.career-wizard [data-party-mode="new"]'); await pause(250); await set('.career-wizard [name=partyName]', name); await set('.career-wizard [name=partyAbbreviation]', abbr); await program(ids); await pause(150); };
  // from the step on screen to `name`, filling in nothing: the caller has already done what each step needs
  const until = async name => { for (let i = 0; i < 6 && await step() !== name; i++) if (!await next()) break; return await step() === name; };
  return { click, set, step, steps, body, opened, next, pick, leader, program, newParty, until };
}
