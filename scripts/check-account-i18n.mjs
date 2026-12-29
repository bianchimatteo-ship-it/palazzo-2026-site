// The English of the pages of the account: runs the browser suites of the deposit, the shop and the saves collecting every text they show (POLITICANDO_TEXTS, scripts/lib/browser.mjs) and asks the
// dictionary for each: nothing Italian may be left.   node scripts/check-account-i18n.mjs [suite…]   (the suites run three at a time, without screenshots)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const named = process.argv.slice(2).filter(arg => !arg.startsWith('--')), SUITES = named.length ? named : ['check-hub-ui', 'check-shop-ui', 'check-save-ui', 'check-profile-ui', 'check-pass-ui'];
const dir = mkdtempSync(join(tmpdir(), 'politicando-texts-')), here = fileURLToPath(new URL('.', import.meta.url)), texts = new Set(), running = new Set();
try {
  // three browsers at a time: five together starve each other and the pages miss their times
  const queue = [...SUITES], run = name => new Promise((resolve, reject) => { const child = spawn(process.execPath, [join(here, `${name}.mjs`), '--no-shots'], { env: { ...process.env, POLITICANDO_TEXTS: join(dir, `${name}.json`) }, stdio: ['ignore', 'pipe', 'pipe'] }); running.add(child); let out = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; }); child.on('close', code => (running.delete(child), code ? reject(new Error(`${name}: ${out.slice(-1500)}`)) : (console.log(out.trim().split('\n').at(-1)), resolve()))); });
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await run(queue.shift()); }));
  for (const name of SUITES) for (const text of JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'))) texts.add(text);
} finally { for (const child of running) child.kill();   // (one failed: the others are not left behind)
  rmSync(dir, { recursive: true, force: true }); }
const v = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const i18n = await import(`../src/core/i18n.js?v=${v}`); await i18n.loadBook(); await i18n.setLanguage('en').catch(() => {});
// names typed by the tests, addresses and words that are the same in both languages
const SAME = /^(Pass|Facepalm|Rating|Politicando Pass Premium|Quorum Zero|Aula Magna|pass\.prova|Gioco nelle pause\.|Preferisco le leggi alle interviste\.|Palazzo [A-Z0-9]{5}|hub\.prova|salva\.prova|profilo\.\w+|Provahub Lunga|Provasalva Lunga|Siena|[A-Z]{1,5}|Multiplayer|Cursus honorum|Online|Password|Avatar|Ad-Free|Beige|POLITICANDO 2026|Instagram|TikTok|Premium|Politicando Pass|\S+@\S+)$/, TYPED = /pass\.prova|hub\.prova|Quorum Zero|Aula Magna|Palazzo [A-Z0-9]{5}|Backup di prova|backup di prova|Vecchia · settimana|Vecchia · week|Altro dispositivo|Giunta nuova|Senza rete/g;
const left = [...texts].filter(text => /[a-zà-ù]{3}/i.test(text) && !SAME.test(text)).map(text => [text, i18n.translateText(text)]).filter(([text, english]) => { const rest = english.replace(TYPED, 'X'); return (english === text && !TYPED.test(text)) || i18n.residualItalian(rest); });
assert.deepEqual(left, [], `Testi senza inglese: ${JSON.stringify(left, null, 1)}`);
console.log(`Inglese delle pagine dell’account: ${texts.size} testi verificati.`);
