// The photo behind a Multiplayer leader (ZIP50): the editor keeps the reduced photo and the framing on THIS device, under the key of the signed-in account, so the crop can be changed again; two accounts on the
// same device never see each other's photo; the key is not the token; and neither the photo nor its framing ever goes into what the page sends to the server (only the illustrated avatar does).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const build = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).match(/main\.js\?v=([^"']+)/)?.[1];
const memory = new Map();
globalThis.localStorage = { getItem: k => memory.has(k) ? memory.get(k) : null, setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k) };
globalThis.window = globalThis;
const store = await import(new URL(`../src/core/photo-avatar-store.js?v=${build}`, import.meta.url).href);
const client = await import(new URL(`../src/core/mp-client.js?v=${build}`, import.meta.url).href);
let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; };
const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ';
const as = token => { localStorage.setItem('politicando.account.v1', JSON.stringify({ username: token, token })); return `mp:${client.mpAccountKey()}`; };
const a = as('token-segreto-di-anna'), b = as('token-segreto-di-bruno');
ok(a !== b && !a.includes('anna') && !a.includes('segreto') && !b.includes('bruno'), 'la chiave dell’account è diversa per ogni account e non contiene il token');
store.savePhotoAvatar(a, { photo, settings: { zoom: 1.4, x: 2, y: -3, rotate: 0 }, readings: { hair: 'nero' }, manual: ['glasses'] });
ok(store.photoAvatarOf(a)?.settings.zoom === 1.4 && store.photoAvatarOf(a).manual[0] === 'glasses', 'la foto ridotta e l’inquadratura si conservano e si riaprono');
ok(store.photoAvatarOf(b) === null, 'un altro account sullo stesso dispositivo non vede la foto');
store.savePhotoAvatar(b, { photo, settings: { zoom: 1 } });
store.removePhotoAvatar(a);
ok(store.photoAvatarOf(a) === null && store.photoAvatarOf(b) !== null, '«Elimina la foto» toglie solo quella dell’account');
ok(!JSON.stringify([...memory.entries()].filter(([k]) => k !== store.PHOTO_AVATAR_KEY && k !== 'politicando.account.v1')).includes('base64'), 'la foto vive solo nella chiave locale dedicata');
// the page: the photo helper is the only place that touches the store, and the payload of a match carries the avatar only
const page = await readFile(new URL('../src/ui/multiplayer-page.js', import.meta.url), 'utf8');
const editor = page.slice(page.indexOf('async function editPhotoAvatar'), page.indexOf('\n}', page.indexOf('async function editPhotoAvatar')));
ok(/savePhotoAvatar/.test(editor) && !/savePhotoAvatar|removePhotoAvatar/.test(page.replace(editor, '')), 'solo l’editor dell’avatar scrive o cancella la foto locale');
const wizard = await readFile(new URL('../src/ui/mp-wizard.js', import.meta.url), 'utf8');
const player = wizard.slice(wizard.indexOf('export function playerOf'), wizard.indexOf('function problemsOf'));
ok(player.length > 200, 'il giocatore inviato al server si costruisce in un solo punto');
ok(!/photo|source|settings/i.test(player.replace(/\/\/.*$/gm, '')), 'quello che si invia al server non contiene foto, originale né inquadratura');
console.log(`Foto dell’avatar in Multiplayer verificata: ${passed} controlli superati.`);
