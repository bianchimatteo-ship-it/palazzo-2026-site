// Who may start «Monarchia assoluta» and «Crisi di regime» (src/data/mode-access.js): free today (the sale is not authorised); once authorised a NEW career asks for the entitlement, one already started never does; the
// bundle only for who owns neither; no price, no store id, no discount worked out here.   node scripts/check-mode-access.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODE_BUNDLE, MODE_PRODUCTS, MODES_SALE_AUTHORIZED, modeAccess, modeOffer } from '../src/data/mode-access.js';
let checks = 0; const eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
eq(MODES_SALE_AUTHORIZED, false, 'La vendita non è autorizzata.'); eq([...MODE_PRODUCTS.map(item => item.sku), MODE_BUNDLE.sku], [null, null, null], 'Nessun codice dello store.');
for (const mode of ['monarchia', 'crisi', 'monarchia-assoluta', 'crisi-di-regime', 'monarchia-costituzionale', 'semipresidenziale', null, undefined]) eq(modeAccess(mode), { ok: true }, `Oggi libera: ${mode}`);
const on = { authorized: true };
eq(modeAccess('monarchia-assoluta', on), { ok: false, reason: 'modalita-da-sbloccare', product: 'monarchia' }, 'Autorizzata la vendita: serve il diritto.'); eq(modeAccess('crisi-di-regime', on).ok, false, 'Anche per la crisi.');
eq(modeAccess('monarchia-assoluta', { ...on, legacy: true }).ok, true, 'Una carriera già iniziata si apre sempre.'); eq(modeAccess('monarchia-costituzionale', on).ok, true, 'Le altre forme restano libere.'); eq(modeAccess(null, on).ok, true, 'La carriera classica resta libera.');
eq(modeAccess('monarchia-assoluta', { ...on, entitlements: { mode_monarchia: true } }).ok, true, 'Con il diritto si gioca.'); eq(modeAccess('crisi-di-regime', { ...on, entitlements: { mode_monarchia: true } }).ok, false, 'Un diritto non ne porta un altro.'); eq(modeAccess('monarchia', { ...on, entitlements: { mode_monarchia: { active: false } } }).ok, false, 'Un diritto non più valido non basta.');
eq(modeOffer(on), { gated: true, owned: [], single: ['monarchia', 'crisi'], bundle: true }, 'Chi non ha nulla: anche il pacchetto.'); eq(modeOffer({ ...on, entitlements: { mode_crisi: { active: true } } }), { gated: true, owned: ['crisi'], single: ['monarchia'], bundle: false }, 'Chi ne ha una: solo l’altra.'); eq(modeOffer().bundle, false, 'Oggi nessun pacchetto in vendita.');
const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8'), shop = readFileSync(new URL('../src/ui/shop-view.js', import.meta.url), 'utf8');
eq(/modeAccess\(fields\.scenario/.test(app), true, 'La creazione della carriera chiede qui.'); eq((app.match(/modeAccess\(/g) ?? []).length, 1, 'Solo la creazione: aprire un salvataggio non passa di qui.'); eq(/\d+ ?%|sconto/i.test(shop.slice(shop.indexOf('modalita'))), false, 'Nessuno sconto scritto a mano.');
console.log(`Accesso alle modalità alternative: ${checks} controlli superati.`);
