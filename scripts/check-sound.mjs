// The interface sounds (src/ui/sound.js) with a stand-in of the Web Audio API: a suspended context is resumed BEFORE the tones are scheduled (never queued on a frozen clock), a context that does not wake
// plays nothing and raises nothing, a failing resume() is caught (no unhandled rejection), a closed context is rebuilt, sound off is silent, and the optional vibration happens only when the player turned it on.
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, String(value)), removeItem: key => store.delete(key) };
const unhandled = []; process.on('unhandledRejection', error => unhandled.push(error));
let made = 0, state = 'suspended', resumeMode = 'wakes', started = 0, last = null;
class FakeContext {
  constructor() { made++; last = this; this.currentTime = 0; this.destination = {}; this.state = state; }
  resume() { if (resumeMode === 'fails') return Promise.reject(new Error('NotAllowedError')); if (resumeMode === 'wakes') this.state = 'running'; return Promise.resolve(); }
  createOscillator() { return { type: '', frequency: {}, connect: node => node, start: () => { started++; }, stop() {} }; }
  createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: node => node }; }
}
globalThis.AudioContext = FakeContext;
let vibrations = [];
Object.defineProperty(globalThis, 'navigator', { value: { vibrate: pattern => { vibrations.push(pattern); return true; } }, configurable: true });
const { saveSetting } = await import('../src/core/settings.js');
const { playSound, soundStatus } = await import('../src/ui/sound.js');
const tick = () => new Promise(resolve => setTimeout(resolve, 10));

saveSetting('sound', 'on'); saveSetting('volume', '60');
// 1. suspended → resumed → played (3 tones of «success»), and only after the resume
playSound('success'); assert.equal(started, 0, 'Su un contesto sospeso nulla è già programmato.'); await tick();
assert.equal(started, 3, 'Dopo il risveglio il suono viene suonato.'); assert.equal(soundStatus(), 'ok');
// 2. running: immediate
started = 0; playSound('click'); assert.equal(started, 1, 'A contesto attivo il suono parte subito.');
// 3. does not wake: nothing played, status says so
{ const fresh = made; state = 'suspended'; resumeMode = 'stays'; globalThis.AudioContext = class extends FakeContext {}; started = 0;
  // a new context is needed: simulate closing the previous one
  const { playSound: again } = await import('../src/ui/sound.js?fresh=1'); again('confirm'); await tick();
  assert.equal(started, 0, 'Un contesto che non si sveglia (nessun tocco) non suona e non accumula.'); assert.equal(made, fresh + 1); }
// 4. resume() fails: caught
{ resumeMode = 'fails'; state = 'suspended'; const { playSound: failing, soundStatus: status } = await import('../src/ui/sound.js?fresh=2'); failing('alert'); await tick(); await tick();
  assert.equal(unhandled.length, 0, 'Un resume() che fallisce non produce rejection non gestite.'); assert.match(status(), /^error: NotAllowedError/, 'Lo stato racconta l’errore.'); }
// 5. closed context: rebuilt
{ resumeMode = 'wakes'; state = 'suspended'; const mod = await import('../src/ui/sound.js?fresh=3'); mod.playSound('click'); await tick(); const before = made;
  last.state = 'closed'; mod.playSound('click'); await tick(); assert.equal(made, before + 1, 'Un contesto chiuso viene ricostruito al suono successivo.'); }
// 6. sound off: silent
saveSetting('sound', 'off'); started = 0; playSound('success'); await tick(); assert.equal(started, 0, 'Con gli effetti disattivati non suona nulla.');
// 7. vibration: only on request, only for confirm/failure/alert
saveSetting('haptics', 'off'); vibrations = []; playSound('failure'); assert.equal(vibrations.length, 0, 'Vibrazione spenta: nessuna vibrazione.');
saveSetting('haptics', 'on'); playSound('failure'); playSound('click'); playSound('alert');
assert.equal(vibrations.length, 2, 'Vibrazione accesa: solo errori e avvisi (non i click).');
assert.equal(unhandled.length, 0);
console.log('Suoni dell’interfaccia verificati con Web Audio simulato: nessun suono accodato su un contesto sospeso, risveglio prima di suonare, resume() fallito senza rejection, stato leggibile, effetti spenti muti, vibrazione solo su richiesta e solo per conferme, errori e avvisi.');
