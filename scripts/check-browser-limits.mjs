// THE CHECKS NEVER WAIT FOR EVER: a check that hangs ends by itself with the word TIMEOUT and a code that is not a pass (124 for the whole check, 1 for an answer that does not come); two browsers opened together have a port, a server and a
// profile of their own, on 127.0.0.1 (never «localhost», which on some machines is ::1); nothing is left running.          node scripts/check-browser-limits.mjs
import { spawn } from 'node:child_process';
import { chromeAvailable, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Chrome non disponibile: NON ESEGUITO.'); process.exit(0); }
if (process.argv[2] === 'appesa') { await withBrowser(async () => new Promise(() => {}), { limit: 6000 }); process.exit(0); }
if (process.argv[2] === 'muta') { await withBrowser(async b => b.evaluate('new Promise(() => {})')); process.exit(0); }
let passed = 0; const failures = [], check = (label, ok, extra = '') => { if (ok) passed++; else failures.push(`${label} ${extra}`); };
const run = (mode, env = {}) => new Promise(done => { const t0 = Date.now(), child = spawn(process.execPath, [new URL(import.meta.url).pathname, mode], { env: { ...process.env, ...env } }); let text = ''; child.stdout.on('data', d => { text += d; }); child.stderr.on('data', d => { text += d; }); child.on('exit', code => done({ code, text, ms: Date.now() - t0 })); });
const hung = await run('appesa'); check('una prova che non finisce si chiude da sola', hung.code === 124 && /TIMEOUT/.test(hung.text) && hung.ms < 40_000, `${hung.code} ${hung.ms} ${hung.text.slice(0, 200)}`);
const mute = await run('muta', { POLITICANDO_LIMITE_RISPOSTA: '4' }); check('una risposta che non arriva è un fallimento, non un’attesa', mute.code !== 0 && /TIMEOUT: il browser non risponde/.test(mute.text) && mute.ms < 60_000, `${mute.code} ${mute.ms} ${mute.text.slice(0, 200)}`);
const seen = await Promise.all([1, 2].map(n => withBrowser(async b => { await b.goto(); await b.evaluate(`localStorage.setItem('prova-isolamento', '${n}')`); await b.pause(1500); return b.evaluate(`({ host: location.hostname, port: location.port, mine: localStorage.getItem('prova-isolamento') })`); })));
check('due browser insieme: porte diverse', seen[0].port !== seen[1].port, JSON.stringify(seen)); check('stesso indirizzo per server e browser', seen.every(s => s.host === '127.0.0.1')); check('niente in comune', seen[0].mine === '1' && seen[1].mine === '2', JSON.stringify(seen));
for (const f of failures) console.log('FAIL', f); console.log(`check-browser-limits: ${passed} superati, ${failures.length} falliti`); process.exit(failures.length ? 1 : 0);
