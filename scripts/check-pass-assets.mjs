// The prizes of the season really exist: every id has a drawing (bust AND full body for what is worn, without clipping of the box), an Italian and an English name, a place in the editor or in the profile, and it is neither free nor
// sold in the shop. The figures of the season: 15 free, 30 Premium, how many cosmetics are exclusive and how many are worn.   node scripts/check-pass-assets.mjs [--matrix]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const v = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/main\.js\?v=([^"']+)/)[1];
const { FREE, PREMIUM } = await import('../src/data/pass-season.js'), K = await import('../src/data/chests.js');
const { FREE_ITEMS, SEASON_ITEMS, PROFILE_ITEMS, REACTION_ITEMS, avatarItemOf, slotOf } = await import('../src/data/cosmetics.js');
const avatar = await import(`../src/core/avatar.js?v=${v}`), svg = await import(`../src/ui/avatar-svg.js?v=${v}`), stage = await import(`../src/ui/stage-art.js?v=${v}`), art = await import(`../src/ui/season-art.js?v=${v}`), items = await import(`../src/ui/profile-items.js?v=${v}`), i18n = await import(`../src/core/i18n.js?v=${v}`);
await svg.loadSeasonArt?.(); void art;
let checks = 0; const ok = (value, label) => { assert.ok(value, label); checks++; }, eq = (a, b, label) => { assert.deepEqual(a, b, label); checks++; };
eq([FREE.length, PREMIUM.length], [15, 30], 'Quindici ricompense gratuite e trenta Premium.'); eq(FREE.map(r => r.level), Array.from({ length: 15 }, (_, i) => (i + 1) * 2), 'Le gratuite ai livelli pari.');
const premium = [...new Set(PREMIUM.flatMap(row => row.items ?? row.holds ?? []))], free = [...new Set(FREE.flatMap(row => row.items ?? []))], worn = premium.filter(id => avatarItemOf(id));
ok(PREMIUM.filter(row => (row.items ?? row.holds)?.length).length >= 18, 'Almeno 18 ricompense Premium con cosmetici.'); ok(PREMIUM.filter(row => (row.items ?? row.holds)?.some(avatarItemOf)).length >= 8, 'Almeno 8 indossabili dall’avatar.'); eq(premium.filter(id => free.includes(id)), [], 'Nessun oggetto Premium è anche gratuito.');
const optionsOf = avatar.PREMIUM_OPTIONS, find = ({ field, id }) => optionsOf[field]?.find(option => option.id === id), used = new Set();
const base = avatar.normalizeAvatar({ outfit: 'completo-blu' });
const won = [...K.CHEST_ITEMS.filter(id => !premium.includes(id)), ...K.CHAMPION_ITEMS, ...K.RETIRED_ITEMS];
for (const id of [...premium, ...free, ...won]) {
  const wear = avatarItemOf(id);
  if (wear) {
    const option = find(wear); ok(option, `${id}: è un'opzione dell'avatar.`); eq(option.pass, 's1-istituzioni', `${id}: appartiene alla stagione.`); ok(!option.entitlement, `${id}: non si compra nel Negozio.`); used.add(`${wear.field}|${wear.id}`);
    for (const gender of ['uomo', 'donna']) {
      const plain = avatar.avatarForGender(base, gender), on = { ...plain, [wear.field]: wear.id };
      const full = [stage.avatarFullSvg(plain, { size: 200 }), stage.avatarFullSvg(on, { size: 200 })]; ok(full[0] !== full[1], `${id} (${gender}): si vede sulla figura intera.`); ok(!/NaN|undefined/.test(full[1]), `${id} (${gender}): disegno valido.`);
      if (!['trousers', 'shoes', 'wrist'].includes(wear.field)) { const bust = [svg.avatarSvg(plain, { size: 96 }), svg.avatarSvg(on, { size: 96 })]; ok(bust[0] !== bust[1] && !/NaN|undefined/.test(bust[1]), `${id} (${gender}): si vede sul busto.`); }
    }
    continue;
  }
  ok(slotOf(id), `${id}: ha un posto nel profilo.`); const drawn = items.itemArt(id, { avatar: base, size: 84 }); ok(drawn && !/NaN|undefined/.test(drawn), `${id}: disegno valido.`); ok(items.itemInfo(id)?.name, `${id}: ha un nome.`); ok(!FREE_ITEMS.some(item => item.id === id), `${id}: non è regalato a tutti.`);
}
eq(PROFILE_ITEMS.filter(item => !FREE_ITEMS.includes(item) && ![...premium, ...free, ...won].includes(item.id)).map(item => item.id), [], 'Ogni oggetto del profilo si ottiene davvero: Pass, casse o classifica.'); eq(REACTION_ITEMS.map(item => [free.includes(item.id), premium.includes(item.id)].join()), ['true,false', 'true,false', 'false,true', 'false,true'], 'Due reazioni nel percorso gratuito e due nel Premium.');
eq(new Set([...PROFILE_ITEMS].filter(item => item.slot !== 'titolo').map(item => items.itemArt(item.id, { avatar: base, size: 84 }).replace(/url\(#[a-z]+\d+\)|id="[a-z]+\d+"|data-(item|reaction)="[^"]*"/g, ''))).size, PROFILE_ITEMS.filter(item => item.slot !== 'titolo').length, 'Ogni oggetto ha un disegno suo.');
eq(SEASON_ITEMS.filter(item => ![...premium, ...free].includes(item.id)).map(item => item.id), [], 'Ogni oggetto di stagione si vince con il Pass.');
const seasonal = Object.entries(optionsOf).flatMap(([field, list]) => list.filter(option => option.pass).map(option => `${field}|${option.id}`)); eq(seasonal.filter(key => !used.has(key)), [], 'Ogni capo di stagione è un premio.');
// the lock: without the grant the piece is not worn, whatever is owned in the shop; with the grant it is, for ever
avatar.setPremiumGate(() => true); avatar.setGrantGate(() => false, () => true);
for (const id of worn) { const { field, id: piece } = avatarItemOf(id); ok(!avatar.premiumItemAllowed(field, piece), `${id}: i pacchetti del Negozio non lo aprono.`); }
avatar.setGrantGate((field, id) => `avatar-${field}-${id}` === 'avatar-outfit-rappresentanza', () => false); ok(avatar.premiumItemAllowed('outfit', 'rappresentanza') && !avatar.premiumItemAllowed('outfit', 'cerimoniale'), 'Un capo riscattato resta indossabile, anche finita la stagione; gli altri no.');
// the names, in English
await i18n.loadBook(); await i18n.setLanguage('en').catch(() => {});
const names = [...new Set([...FREE, ...PREMIUM].map(row => row.name).concat(PROFILE_ITEMS.map(item => items.itemInfo(item.id).name), Object.values(optionsOf).flat().filter(option => option.pass).map(option => option.label ?? option.name)))].filter(Boolean);
eq(names.filter(name => { const english = i18n.translateText(name); return /[a-z]{3}/i.test(name) && (i18n.residualItalian(english) || (english === name && !/^(Ad-Free|Aula|Toga)$/.test(name))); }), [], 'Ogni nome ha l’inglese.');
if (process.argv.includes('--matrix')) for (const row of PREMIUM) console.log(`| ${row.level} | ${row.name} | ${(row.items ?? []).join(', ') || row.voucher && JSON.stringify(row.voucher) || ''} |`);
console.log(`Oggetti del Pass: ${checks} controlli superati (${premium.length} cosmetici Premium, ${worn.length} indossati; ${free.length} gratuiti).`);
