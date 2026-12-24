// Interface sounds synthesised with the Web Audio API: no audio file is downloaded.
import { loadSettings } from '../core/settings.js?v=20261224-11';

let context = null;
const TONES = Object.freeze({
  click: [[660, 0.05]],
  confirm: [[520, 0.07], [780, 0.09]],
  week: [[392, 0.09], [523, 0.09], [659, 0.14]],
  success: [[523, 0.08], [659, 0.08], [784, 0.16]],
  failure: [[330, 0.12], [247, 0.2]],
  alert: [[880, 0.08], [660, 0.08], [880, 0.12]],
  // The jingle of the radio of LA POLITICA 24 and the sting of a breaking news: two short phrases, no file.
  radio: [[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.22]],
  breaking: [[988, 0.07], [988, 0.07], [740, 0.12], [988, 0.16]]
});

// What the audio did last (for the diagnostic log and the checks): 'ok', 'suspended' (the browser or the phone keeps it asleep until a touch), 'unavailable', or the error of the last attempt.
let status = 'idle';
export const soundStatus = () => status;
// A short vibration (optional, off by default): only confirmations, failures and alerts, and only where the phone can vibrate.
const VIBRATION = Object.freeze({ confirm: 18, success: 18, failure: [30, 40, 30], alert: [20, 30, 20] });
function haptic(kind, settings) {
  if (settings.haptics !== 'on' || !VIBRATION[kind]) return;
  try { globalThis.navigator?.vibrate?.(VIBRATION[kind]); } catch { /* no vibration */ }
}
// The tones are scheduled only on a RUNNING context: on a context that is still suspended they would pile up on a frozen clock and all play at once when the context wakes (a burst of old sounds).
// So a suspended context is resumed first (the promise is awaited, its failure is caught) and the sound is played after — or dropped if the context does not wake (no touch yet): never an unhandled rejection.
function schedule(kind, settings) {
  const volume = Number(settings.volume) / 100 * 0.12;
  let at = context.currentTime;
  for (const [frequency, duration] of TONES[kind]) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.02);
    at += duration * 0.85;
  }
  status = 'ok';
}
export function playSound(kind) {
  const settings = loadSettings();
  if (!TONES[kind]) return;
  haptic(kind, settings);
  if (settings.sound !== 'on') return;
  try {
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) { status = 'unavailable'; return; }
    if (context && context.state === 'closed') context = null;
    context ??= new Context();
    if (context.state === 'running') { schedule(kind, settings); return; }
    // suspended (or «interrupted» on iPhone after a call or a lock): wake it, then play
    Promise.resolve(context.resume?.()).then(() => { if (context.state === 'running') schedule(kind, settings); else status = 'suspended'; }).catch(error => { status = `error: ${error?.message ?? error}`; });
  } catch (error) { status = `error: ${error?.message ?? error}`; /* audio unavailable: the game stays silent */ }
}
