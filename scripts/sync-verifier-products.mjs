// Writes billing-verifier/products.json from the catalogue (the verifier is a separate container: it cannot import the game). `--check` only compares (used by the tests).
import { readFile, writeFile } from 'node:fs/promises';
import { PRODUCTS, KIND } from '../src/data/billing-catalog.js';
const target = new URL('../billing-verifier/products.json', import.meta.url);
const data = { products: PRODUCTS.filter(item => item.kind !== KIND.SUBSCRIPTION).map(item => item.id).sort(), subscriptions: PRODUCTS.filter(item => item.kind === KIND.SUBSCRIPTION).map(item => item.id).sort() };
const text = `${JSON.stringify(data, null, 2)}\n`;
if (process.argv.includes('--check')) { const current = await readFile(target, 'utf8').catch(() => ''); if (current !== text) { console.error('billing-verifier/products.json is out of date: run node scripts/sync-verifier-products.mjs'); process.exit(1); } console.log('verifier products in sync'); }
else { await writeFile(target, text); console.log('written', target.pathname); }
