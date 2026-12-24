// Every piece of the avatar with every piece it touches (hat × hair, suit × accessory, beard × moustache, glasses × ears and piercings), on both faces and all the skins: the drawing has no broken value, the hair never
// comes out of a hat, there is one tie at most, what an outfit has on the chest gives way to the accessory, the bust and the body are the same garment, and the same avatar is the same drawing in the editor, in the
// portrait and in the full figure, also after a save. No browser.
import { STAMP } from './lib/stamp.mjs';
import assert from 'node:assert/strict';
const v = STAMP;
const core = await import(`../src/core/avatar.js${v}`), art = await import(`../src/ui/avatar-svg.js${v}`), stage = await import(`../src/ui/stage-art.js${v}`), wizard = await import(`../src/ui/career-wizard.js${v}`);
await art.loadSeasonArt();
const { AVATAR_OPTIONS, PREMIUM_OPTIONS, PREMIUM_FIELDS, DEFAULT_AVATAR, accessoryShows, normalizeAvatar } = core;
const ids = field => (AVATAR_OPTIONS[field] ?? PREMIUM_OPTIONS[field]).map(item => item.id);
let drawings = 0, checks = 0; const ok = (value, message) => { assert.ok(value, message); checks += 1; };
const draw = look => { const a = { ...DEFAULT_AVATAR, ...look }, bust = art.avatarSvg(a, { preview: true, size: 96 }), full = stage.avatarFullSvg(a, { preview: true, size: 200 }); drawings += 2; for (const svg of [bust, full]) { assert.ok(!/undefined|NaN|\[object|null/.test(svg), `Disegno con un valore mancante: ${JSON.stringify(look)}`); const open = (svg.match(/<g[ >]/g) ?? []).length, shut = (svg.match(/<\/g>/g) ?? []).length; assert.equal(open, shut, `Gruppi non chiusi: ${JSON.stringify(look)}`); for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(svg.includes(`id="${id}"`), `Riferimento mancante #${id}: ${JSON.stringify(look)}`); } return { bust, full }; };
const PAIRS = [['headwear', 'hairstyle'], ['headwear', 'glasses'], ['headwear', 'earring'], ['headwear', 'beard'], ['outfit', 'accessory'], ['outfit', 'trousers'], ['outfit', 'wrist'], ['outfit', 'beard'], ['outfit', 'jacket'], ['trousers', 'shoes'], ['beard', 'moustache'], ['beard', 'piercing'], ['moustache', 'piercing'], ['moustache', 'expression'], ['glasses', 'earring'], ['glasses', 'piercing'], ['glasses', 'eyes'], ['hairstyle', 'earring'], ['hairstyle', 'hair'], ['earring', 'piercing'], ['skin', 'hair'], ['skin', 'piercing'], ['skin', 'expression']];
for (const face of ids('face')) for (const [one, two] of PAIRS) for (const x of ids(one)) for (const y of ids(two)) draw({ face, [one]: x, [two]: y });
ok(drawings > 2000, 'La matrice delle coppie è completa.');
const COVERS = ids('headwear').filter(id => !['nessuno', 'diadema'].includes(id));
for (const headwear of COVERS) for (const hairstyle of ids('hairstyle')) { const { bust } = draw({ headwear, hairstyle }); ok((bust.match(/clip-path="url\(#[^)]*-h\)"/g) ?? []).length >= 1, `${headwear} con ${hairstyle}: i capelli restano sotto il copricapo.`); }
ok(!/-h\)"/.test(draw({ headwear: 'diadema', hairstyle: 'raccolto' }).bust), 'Il diadema poggia sui capelli e non li taglia.');
const KNOT = /M57\.8 95\.2L62\.2 95\.2L63 98L57 98Z/g, BOW = 'M60 96.4L54 93';
for (const outfit of ids('outfit')) for (const accessory of ids('accessory')) {
  const { bust } = draw({ outfit, accessory }), tie = accessory.startsWith('cravatta');
  ok((bust.match(KNOT) ?? []).length <= 1 && !(tie && bust.includes(BOW)), `${outfit} con ${accessory}: una sola cravatta.`);
  if (outfit === 'alta-uniforme' && /^(medaglia|pochette)/.test(accessory)) ok(!bust.includes('fill="#2f6fb4"'), `${outfit} con ${accessory}: i nastrini lasciano il posto.`);
  if (['fascia', 'abito-di-corte'].includes(outfit) && /^(spilla|distintivo|ordine)/.test(accessory)) ok(bust.includes('translate(31 0)'), `${outfit} con ${accessory}: la spilla sta sul lato libero dalla fascia.`);
  if (!accessoryShows(outfit, accessory)) { const html = wizard.avatarEditor({ avatar: { ...DEFAULT_AVATAR, outfit, accessory }, person: {} }); ok(/data-avatar-fit/.test(html), `${outfit} con ${accessory}: l’editor dice che la scelta non si vede.`); }
}
// the same slope and the same width in the bust and in the body: the sashes are one band
for (const outfit of ['fascia', 'abito-di-corte']) ok(/translate\(-60 -291\)/.test(draw({ outfit }).full), `${outfit}: la fascia continua dal busto al corpo.`);
// one avatar, one drawing: editor = portrait = scene, before and after a save
for (const field of PREMIUM_FIELDS) for (const id of ids(field)) { const a = normalizeAvatar({ ...DEFAULT_AVATAR, [field]: id }), again = normalizeAvatar(JSON.parse(JSON.stringify(a))); ok(art.avatarSignature(a) === art.avatarSignature(again) && art.avatarSvg(a) === art.avatarSvg(again) && stage.avatarFullSvg(a) === stage.avatarFullSvg(again), `${field} ${id}: identico dopo il salvataggio.`); ok(art.avatarSvg(a).includes(art.avatarSignature(a)) && stage.avatarFullSvg(a).includes(art.avatarSignature(a)), `${field} ${id}: stessa firma in ritratto e figura intera.`); }
console.log(`check-avatar-combinations: PASS (${drawings} disegni, ${checks} verifiche)`);
