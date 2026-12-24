// Sequences of scenes: the model of the DIRECTOR MODE and of the ceremonies of the regimes. A sequence is a list of BEATS on a room of the stage (core/stage-script.js 640 x 360 units): for every beat the
// position, posture and gesture of each character, the camera, the crowd, a caption, the length and the transition into the next. Nothing here decides a result: it describes what is SHOWN; the same sequence
// always draws the same poses (a pure function of the sequence: saved, reopened and repeated it is identical). It reuses the stage of the game (ui/stage-art.js, ui/stage-player.js): the figures are the
// ones of every other scene, the rooms are the ones of room-art.js plus four more (throne room, balcony, barracks, palace) drawn in ui/ceremony-art.js.
import { depthScale, registerStageScript, stagePose } from './stage-script.js?v=20261224-13';

export const SEQUENCE_VERSION = 1;
export const LIMITS = Object.freeze({ cast: 8, beats: 40, title: 80, caption: 220, name: 48, label: 60, durationMin: 1200, durationMax: 15000 });
export const ROOM_CHOICES = Object.freeze([
  ['aula-camera', 'Aula parlamentare'], ['sala-stampa', 'Sala stampa'], ['piazza-comizio', 'Piazza'], ['trattativa', 'Tavolo di trattativa'], ['consiglio', 'Consiglio dei ministri'], ['municipio', 'Municipio'],
  ['bruxelles', 'Vertice europeo'], ['sala', 'Sala civica'], ['sede', 'Sede di partito'], ['redazione', 'Redazione'],
  ['trono', 'Sala del trono'], ['balcone', 'Balcone del palazzo'], ['caserma', 'Caserma'], ['palazzo', 'Palazzo del potere']
]);
export const ROOM_IDS = Object.freeze(ROOM_CHOICES.map(([id]) => id));
export const CEREMONY_ROOMS = Object.freeze(['trono', 'balcone', 'caserma', 'palazzo']);
export const CAMERA_CHOICES = Object.freeze([['wide', 'Campo largo'], ['stage', 'Palcoscenico'], ['left', 'Sinistra'], ['right', 'Destra'], ['host', 'Centro'], ['player', 'Primo piano'], ['crowd', 'Pubblico'], ['panorama', 'Veduta d’insieme']]);
export const POSTURES = Object.freeze([['stand', 'In piedi'], ['sit', 'Seduto']]);
export const GESTURE_CHOICES = Object.freeze([['riposo', 'A riposo'], ['saluta', 'Saluta'], ['sottolinea', 'Sottolinea'], ['apre', 'Apre le braccia'], ['indica', 'Indica'], ['stretta', 'Stretta di mano'], ['applaude', 'Applaude'], ['dissenso', 'Dissente'], ['pensa', 'Riflette'], ['scrive', 'Firma'], ['petto', 'Mano sul petto'], ['porge', 'Porge']]);
export const CROWD_CHOICES = Object.freeze([['none', 'Nessuno'], ['quiet', 'Presente'], ['cheer', 'Acclama'], ['protest', 'Protesta']]);
export const TRANSITIONS = Object.freeze([['taglio', 'Taglio netto'], ['dissolvenza', 'Dissolvenza'], ['scorrimento', 'Movimento di camera']]);
export const SPEEDS = Object.freeze([0.5, 1, 1.5, 2]);
export const SPOTS = Object.freeze({
  'fuori-sinistra': { x: -80, y: 300, visible: false }, 'fuori-destra': { x: 720, y: 300, visible: false },
  sinistra: { x: 140, y: 300 }, 'centro-sinistra': { x: 240, y: 300 }, centro: { x: 320, y: 300 }, 'centro-destra': { x: 400, y: 300 }, destra: { x: 500, y: 300 },
  'fondo-sinistra': { x: 190, y: 262 }, fondo: { x: 320, y: 256 }, 'fondo-destra': { x: 450, y: 262 }, podio: { x: 320, y: 280 }, avanti: { x: 320, y: 326 }
});
export const SPOT_CHOICES = Object.freeze(Object.keys(SPOTS).map(id => [id, id.replace(/-/g, ' ')]));
const ROLES = new Set(['protagonista', 'personaggio', 'ospite', 'autorita', 'militare', 'giornalista', 'cittadino']);

const text = (value, max) => String(value ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const pickFrom = (list, value, fallback) => list.some(([id]) => id === value) ? value : fallback;
const slug = (value, fallback) => (String(value ?? '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || fallback);

// A sequence read from anywhere (a save, a file, the server) is cleaned and bounded: unknown rooms, cameras, gestures and spots become the safe default, the text is stripped of markup.
export function normalizeSequence(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const castIds = new Set();
  const cast = (Array.isArray(source.cast) ? source.cast : []).slice(0, LIMITS.cast).map((member, index) => {
    let id = slug(member?.id, `p${index + 1}`);
    while (castIds.has(id)) id = `${id}-${index + 1}`;
    castIds.add(id);
    return { id, name: text(member?.name, LIMITS.name) || `Personaggio ${index + 1}`, label: text(member?.label, LIMITS.label), role: ROLES.has(member?.role) ? member.role : 'personaggio', gender: member?.gender === 'donna' ? 'donna' : 'uomo' };
  });
  const beats = (Array.isArray(source.beats) ? source.beats : []).slice(0, LIMITS.beats).map((beat, index) => {
    const poses = {};
    for (const member of cast) {
      const given = beat?.poses?.[member.id];
      if (!given || typeof given !== 'object') continue;
      poses[member.id] = { spot: SPOTS[given.spot] ? given.spot : 'centro', posture: pickFrom(POSTURES, given.posture, 'stand'), gesture: pickFrom(GESTURE_CHOICES, given.gesture, 'riposo'), facing: given.facing === -1 ? -1 : 1 };
    }
    const duration = Math.max(LIMITS.durationMin, Math.min(LIMITS.durationMax, Math.round(Number(beat?.durationMs) || 3500)));
    return { id: `b${index + 1}`, caption: text(beat?.caption, LIMITS.caption), speaker: castIds.has(beat?.speaker) ? beat.speaker : null, camera: pickFrom(CAMERA_CHOICES, beat?.camera, 'wide'), crowd: pickFrom(CROWD_CHOICES, beat?.crowd, 'none'), transition: pickFrom(TRANSITIONS, beat?.transition, 'taglio'), durationMs: duration, poses };
  });
  return { v: SEQUENCE_VERSION, id: slug(source.id, 'sequenza'), title: text(source.title, LIMITS.title) || 'Sequenza senza titolo', room: ROOM_IDS.includes(source.room) ? source.room : 'sala', seed: slug(source.seed, slug(source.id, 'sequenza')), speed: SPEEDS.includes(Number(source.speed)) ? Number(source.speed) : 1, cast, beats };
}
export function sequenceProblems(seq) {
  const problems = [];
  if (!seq?.cast?.length) problems.push('Aggiungi almeno un personaggio.');
  if (!seq?.beats?.length) problems.push('Aggiungi almeno un momento alla sequenza.');
  for (const beat of seq?.beats ?? []) if (!Object.keys(beat.poses).length && beat === seq.beats[0]) problems.push('Il primo momento deve collocare almeno un personaggio.');
  return problems;
}
export const sequenceDuration = (seq, speed = seq?.speed ?? 1) => Math.round((seq?.beats ?? []).reduce((sum, beat) => sum + beat.durationMs, 0) / (speed || 1));

// The poses of every character at a beat: what the beat says, or where the character already was (a character that nobody moves stays where it is; one never placed is offstage).
export function posesAt(seq, index) {
  const out = {};
  for (const member of seq.cast) out[member.id] = { ...SPOTS['fuori-destra'], posture: 'stand', gesture: 'riposo', facing: -1, visible: false };
  for (let i = 0; i <= Math.min(index, seq.beats.length - 1); i++) {
    for (const [id, given] of Object.entries(seq.beats[i].poses)) {
      const spot = SPOTS[given.spot] ?? SPOTS.centro;
      out[id] = { x: spot.x, y: spot.y, visible: spot.visible !== false, posture: given.posture, gesture: given.gesture, facing: given.facing };
    }
  }
  return out;
}
const stagePoses = (seq, index) => Object.fromEntries(Object.entries(posesAt(seq, index)).map(([id, p]) => [id, stagePose(p.x, p.y, { s: depthScale(p.y), facing: p.facing, posture: p.posture, gesture: p.gesture === 'riposo' ? null : p.gesture, visible: p.visible })]));
// The stage of a beat, in the form the stage of the game plays (poses, camera, crowd, props). `scene.nodeId` is the beat id.
registerStageScript('regia', scene => {
  const seq = scene.sequence, index = Math.max(0, seq.beats.findIndex(beat => beat.id === scene.nodeId));
  const beat = seq.beats[index] ?? { camera: 'wide', crowd: 'none' };
  return { setting: 'regia', poses: stagePoses(seq, index), camera: beat.camera, crowd: beat.crowd === 'none' ? 'quiet' : beat.crowd, props: { room: seq.room, crowd: beat.crowd, speaker: beat.speaker ?? null } };
});
// The scene object the stage renders for a beat of a sequence (and the `before` of the passage from the beat before).
export function beatScene(seq, index) {
  const beat = seq.beats[Math.max(0, Math.min(index, seq.beats.length - 1))];
  return { id: `regia-${seq.id}`, kind: 'regia', setting: 'regia', seed: seq.seed, room: seq.room, sequence: seq, nodeId: beat?.id ?? 'b1', cast: seq.cast.map(member => ({ id: member.id, name: member.name, role: member.role === 'protagonista' ? 'giocatore' : member.role, label: member.label, gender: member.gender, body: member.label })), extras: [] };
}
export function beatBefore(seq, index) {
  if (index <= 0) return null;
  const scene = { ...beatScene(seq, index - 1) };
  const poses = stagePoses(seq, index - 1), beat = seq.beats[index - 1];
  return { camera: beat.camera, crowd: beat.crowd === 'none' ? 'quiet' : beat.crowd, props: { room: seq.room, crowd: beat.crowd }, protest: false, poses: scene ? poses : poses };
}

// ---------- ready-made sequences (templates) ----------
const member = (id, name, role = 'personaggio', label = '', gender = 'uomo') => ({ id, name, role, label, gender });
const at = (spot, extra = {}) => ({ spot, posture: 'stand', gesture: 'riposo', facing: 1, ...extra });
const beat = (caption, poses, extra = {}) => ({ caption, poses, durationMs: 3800, camera: 'wide', crowd: 'none', transition: 'taglio', ...extra });
const names = (n = {}) => ({ head: n.head ?? 'Carlo Alberto', other: n.other ?? 'Elena Marchi', heir: n.heir ?? 'Beatrice', leader: n.leader ?? 'Generale Marchetti', ...Object.fromEntries(Object.entries(n).filter(([, value]) => value != null)) });
export const TEMPLATES = Object.freeze({
  incoronazione: { label: 'Incoronazione', room: 'trono', build: n => ({ title: `Incoronazione di ${n.head}`, cast: [member('sovrano', n.head, 'protagonista', 'Sovrano'), member('ministro', n.other, 'autorita', 'Primo ministro'), member('cerimoniere', 'Il Cerimoniere', 'autorita', 'Cerimoniere')],
    beats: [beat('Il cerimoniere annuncia l’ingresso del nuovo Sovrano.', { cerimoniere: at('fondo-sinistra', { gesture: 'apre' }), ministro: at('destra'), sovrano: at('fuori-sinistra') }, { camera: 'wide' }), beat('Il Sovrano attraversa la sala del trono.', { sovrano: at('centro-sinistra') }, { camera: 'stage', transition: 'scorrimento' }), beat('Il giuramento davanti alla Nazione.', { sovrano: at('podio', { gesture: 'petto' }) }, { camera: 'player', crowd: 'quiet', speaker: 'sovrano' }), beat('La corona viene posta sul capo del Sovrano.', { cerimoniere: at('centro-destra', { gesture: 'porge' }), sovrano: at('podio', { gesture: 'riposo' }) }, { camera: 'stage', durationMs: 4200 }), beat('Acclamazione: il Primo ministro rende omaggio.', { ministro: at('centro-sinistra', { gesture: 'saluta' }), sovrano: at('podio', { gesture: 'saluta' }) }, { camera: 'wide', crowd: 'cheer', transition: 'dissolvenza' })] }) },
  successione: { label: 'Successione', room: 'trono', build: n => ({ title: `Successione: sale al trono ${n.heir}`, cast: [member('erede', n.heir, 'protagonista', 'Nuovo Sovrano', 'donna'), member('ministro', n.other, 'autorita', 'Primo ministro'), member('consigliere', 'Il Consigliere della Corona', 'autorita', 'Consiglio della Corona')],
    beats: [beat('Il Consiglio della Corona prende atto della scomparsa del Sovrano.', { consigliere: at('fondo', { gesture: 'pensa' }), ministro: at('fondo-destra', { gesture: 'ascolta' }) }, { camera: 'wide' }), beat(`${n.heir} entra nella sala.`, { erede: at('centro-sinistra') }, { camera: 'stage', transition: 'scorrimento' }), beat('Il Primo ministro annuncia la successione.', { ministro: at('centro-destra', { gesture: 'sottolinea' }) }, { camera: 'right', speaker: 'ministro' }), beat('Il nuovo Sovrano riceve il giuramento di fedeltà.', { erede: at('podio', { gesture: 'petto' }), consigliere: at('centro-destra', { gesture: 'saluta' }) }, { camera: 'player', crowd: 'quiet', transition: 'dissolvenza' })] }) },
  discorso: { label: 'Discorso dal balcone', room: 'balcone', build: n => ({ title: 'Discorso alla Nazione', cast: [member('capo', n.head, 'protagonista', 'Capo dello Stato'), member('consigliere', 'Un consigliere', 'autorita', 'Consigliere')],
    beats: [beat('Il Capo si affaccia sul balcone.', { capo: at('fuori-destra'), consigliere: at('fondo-sinistra') }, { camera: 'wide', crowd: 'quiet' }), beat('Il Capo prende la parola.', { capo: at('centro', { gesture: 'apre' }) }, { camera: 'player', crowd: 'quiet', speaker: 'capo', transition: 'scorrimento' }), beat('La folla risponde.', { capo: at('centro', { gesture: 'saluta' }) }, { camera: 'crowd', crowd: 'cheer', transition: 'dissolvenza' })] }) },
  'colpo-di-stato': { label: 'Colpo di Stato', room: 'caserma', build: n => ({ title: 'Il colpo di Stato', cast: [member('golpista', n.leader, 'militare', 'Capo dei congiurati'), member('ufficiale1', 'Colonnello Greco', 'militare', 'Ufficiale'), member('ufficiale2', 'Maggiore Ferri', 'militare', 'Ufficiale'), member('capo', n.head, 'protagonista', 'Capo deposto')],
    beats: [beat('Notte: gli ufficiali si riuniscono in caserma.', { golpista: at('centro', { gesture: 'indica' }), ufficiale1: at('centro-sinistra'), ufficiale2: at('centro-destra') }, { camera: 'stage' }), beat('Il piano scatta: i reparti occupano i palazzi.', { golpista: at('centro', { gesture: 'sottolinea' }), ufficiale1: at('sinistra', { gesture: 'saluta' }), ufficiale2: at('destra', { gesture: 'saluta' }) }, { camera: 'wide', transition: 'scorrimento' }), beat(`${n.head} viene dichiarato decaduto.`, { capo: at('fuori-destra'), golpista: at('centro', { gesture: 'apre' }) }, { camera: 'player', speaker: 'golpista', transition: 'dissolvenza', durationMs: 4400 })] }) },
  ripristino: { label: 'Ripristino dell’ordine', room: 'palazzo', build: n => ({ title: 'L’ordine costituzionale è ripristinato', cast: [member('presidente', n.head, 'protagonista', 'Presidente'), member('ministro', n.other, 'autorita', 'Primo ministro'), member('generale', n.leader, 'militare', 'Capo di Stato maggiore')],
    beats: [beat('Il Presidente incontra i vertici delle forze armate.', { presidente: at('centro-sinistra', { gesture: 'sottolinea' }), generale: at('centro-destra', { gesture: 'saluta' }), ministro: at('fondo-destra') }, { camera: 'wide' }), beat('Le forze armate confermano la fedeltà alla Costituzione.', { generale: at('centro-destra', { gesture: 'petto' }) }, { camera: 'right', speaker: 'generale' }), beat('Il Presidente annuncia il ritorno alla normalità.', { presidente: at('podio', { gesture: 'apre' }) }, { camera: 'player', crowd: 'quiet', speaker: 'presidente', transition: 'dissolvenza' })] }) },
  transizione: { label: 'Transizione democratica', room: 'aula-camera', build: n => ({ title: 'La transizione democratica', cast: [member('capo', n.head, 'protagonista', 'Capo uscente'), member('ministro', n.other, 'autorita', 'Presidente del Governo di transizione')],
    beats: [beat('Il Capo uscente annuncia le elezioni.', { capo: at('podio', { gesture: 'apre' }), ministro: at('destra') }, { camera: 'stage', speaker: 'capo' }), beat('Passaggio di consegne al Governo di transizione.', { capo: at('centro-sinistra', { gesture: 'stretta' }), ministro: at('centro-destra', { gesture: 'stretta' }) }, { camera: 'host', transition: 'scorrimento' }), beat('L’Aula applaude.', { capo: at('centro-sinistra', { gesture: 'saluta' }), ministro: at('centro-destra', { gesture: 'saluta' }) }, { camera: 'wide', crowd: 'cheer', transition: 'dissolvenza' })] }) },
  proteste: { label: 'Proteste di massa', room: 'piazza-comizio', build: n => ({ title: 'Proteste in piazza', cast: [member('portavoce', 'La portavoce del movimento', 'cittadino', 'Portavoce', 'donna'), member('cittadino', 'Un manifestante', 'cittadino', 'Manifestante')],
    beats: [beat('La piazza si riempie di manifestanti.', { portavoce: at('fuori-sinistra'), cittadino: at('destra') }, { camera: 'panorama', crowd: 'quiet' }), beat('La portavoce prende il megafono.', { portavoce: at('centro', { gesture: 'indica' }) }, { camera: 'player', crowd: 'protest', speaker: 'portavoce', transition: 'scorrimento' }), beat('Il corteo avanza verso il palazzo.', { portavoce: at('centro-destra', { gesture: 'sottolinea' }) }, { camera: 'crowd', crowd: 'protest', transition: 'dissolvenza' })] }) },
  cerimonia: { label: 'Cerimonia istituzionale', room: 'palazzo', build: n => ({ title: 'Cerimonia istituzionale', cast: [member('capo', n.head, 'protagonista', 'Capo dello Stato'), member('ministro', n.other, 'autorita', 'Autorità')],
    beats: [beat('Il Capo giunge al palazzo.', { capo: at('fuori-sinistra'), ministro: at('destra') }, { camera: 'wide' }), beat('Il giuramento sulla Costituzione.', { capo: at('podio', { gesture: 'petto' }) }, { camera: 'player', crowd: 'quiet', speaker: 'capo' }), beat('La firma dell’atto.', { capo: at('centro', { gesture: 'scrive' }), ministro: at('centro-destra', { gesture: 'saluta' }) }, { camera: 'stage', transition: 'dissolvenza' })] }) },
  // the situations of the game that a promotional video usually needs
  elezioni: { label: 'Notte elettorale', room: 'sede', build: n => ({ title: 'Notte elettorale', cast: [member('candidato', n.head, 'protagonista', 'Candidato'), member('portavoce', 'Il portavoce', 'ospite', 'Portavoce'), member('giornalista', 'Una giornalista', 'giornalista', 'Giornalista', 'donna')],
    beats: [beat('Arrivano le prime proiezioni.', { candidato: at('centro-sinistra', { gesture: 'pensa' }), portavoce: at('destra'), giornalista: at('fuori-destra') }, { camera: 'wide' }), beat('La giornalista chiede un commento.', { giornalista: at('centro-destra', { gesture: 'porge' }) }, { camera: 'right', speaker: 'giornalista' }), beat('Il candidato parla ai suoi sostenitori.', { candidato: at('podio', { gesture: 'apre' }) }, { camera: 'player', crowd: 'cheer', speaker: 'candidato', transition: 'dissolvenza' })] }) },
  'crisi-governo': { label: 'Crisi di Governo', room: 'trattativa', build: n => ({ title: 'Crisi di Governo', cast: [member('premier', n.head, 'protagonista', 'Presidente del Consiglio'), member('alleato', 'Il leader dell’alleato', 'ospite', 'Alleato'), member('mediatore', 'Il mediatore', 'autorita', 'Mediatore')],
    beats: [beat('Il Governo perde la maggioranza.', { premier: at('sinistra', { posture: 'sit' }), alleato: at('destra', { posture: 'sit', facing: -1, gesture: 'dissenso' }), mediatore: at('centro', { posture: 'sit' }) }, { camera: 'wide' }), beat('Trattativa a oltranza.', { premier: at('sinistra', { posture: 'sit', gesture: 'sottolinea' }), mediatore: at('centro', { posture: 'sit', gesture: 'apre' }) }, { camera: 'stage', transition: 'scorrimento' }), beat('Si trova l’accordo.', { premier: at('sinistra', { posture: 'sit', gesture: 'stretta' }), alleato: at('destra', { posture: 'sit', facing: -1, gesture: 'stretta' }) }, { camera: 'host', transition: 'dissolvenza' })] }) },
  votazione: { label: 'Votazione in Aula', room: 'aula-camera', build: n => ({ title: 'La votazione', cast: [member('relatore', n.head, 'protagonista', 'Relatore'), member('presidente', 'Il Presidente dell’Aula', 'autorita', 'Presidente'), member('deputato', 'Una deputata', 'ospite', 'Deputata', 'donna')],
    beats: [beat('Il Presidente apre la votazione.', { presidente: at('fondo', { gesture: 'sottolinea' }), relatore: at('sinistra', { posture: 'sit' }), deputato: at('destra', { posture: 'sit', facing: -1 }) }, { camera: 'wide' }), beat('Dichiarazioni di voto.', { relatore: at('centro-sinistra', { gesture: 'apre' }) }, { camera: 'left', speaker: 'relatore' }), beat('La legge è approvata.', { presidente: at('fondo', { gesture: 'saluta' }), relatore: at('sinistra', { gesture: 'applaude' }), deputato: at('destra', { facing: -1, gesture: 'applaude' }) }, { camera: 'wide', crowd: 'cheer', transition: 'dissolvenza' })] }) },
  dibattito: { label: 'Dibattito', room: 'sala', build: n => ({ title: 'Il dibattito', cast: [member('a', n.head, 'protagonista', 'Candidato'), member('b', n.other, 'ospite', 'Avversario'), member('conduttore', 'Il conduttore', 'autorita', 'Conduttore')],
    beats: [beat('Il conduttore introduce il tema.', { conduttore: at('fondo', { gesture: 'apre' }), a: at('sinistra'), b: at('destra', { facing: -1 }) }, { camera: 'wide' }), beat('Il primo candidato risponde.', { a: at('centro-sinistra', { gesture: 'sottolinea' }) }, { camera: 'left', speaker: 'a' }), beat('L’avversario replica.', { b: at('centro-destra', { facing: -1, gesture: 'interrompe' }) }, { camera: 'right', speaker: 'b', transition: 'scorrimento' })] }) },
  manifestazione: { label: 'Manifestazione', room: 'piazza-comizio', build: n => ({ title: 'La manifestazione', cast: [member('oratore', n.head, 'protagonista', 'Oratore'), member('sostenitore', 'Un sostenitore', 'cittadino', 'Sostenitore')],
    beats: [beat('La piazza si anima.', { oratore: at('fuori-sinistra'), sostenitore: at('destra') }, { camera: 'panorama', crowd: 'quiet' }), beat('L’oratore sale sul palco.', { oratore: at('centro', { gesture: 'saluta' }) }, { camera: 'stage', crowd: 'cheer', transition: 'scorrimento' }), beat('Il discorso.', { oratore: at('centro', { gesture: 'apre' }) }, { camera: 'player', crowd: 'cheer', speaker: 'oratore' })] }) },
  insediamento: { label: 'Insediamento', room: 'municipio', build: n => ({ title: 'L’insediamento', cast: [member('eletto', n.head, 'protagonista', 'Eletto'), member('uscente', n.other, 'autorita', 'Uscente')],
    beats: [beat('L’eletto entra nel palazzo.', { eletto: at('fuori-sinistra'), uscente: at('destra', { facing: -1 }) }, { camera: 'wide' }), beat('Il passaggio della fascia.', { eletto: at('centro-sinistra', { gesture: 'stretta' }), uscente: at('centro-destra', { facing: -1, gesture: 'stretta' }) }, { camera: 'host' }), beat('Primo discorso del nuovo incarico.', { eletto: at('podio', { gesture: 'apre' }) }, { camera: 'player', crowd: 'cheer', speaker: 'eletto', transition: 'dissolvenza' })] }) },
  'conferenza-stampa': { label: 'Conferenza stampa', room: 'sala-stampa', build: n => ({ title: 'Conferenza stampa', cast: [member('oratore', n.head, 'protagonista', 'Portavoce'), member('g1', 'Una giornalista', 'giornalista', 'Giornalista', 'donna'), member('g2', 'Un giornalista', 'giornalista', 'Giornalista')],
    beats: [beat('Il portavoce si presenta ai giornalisti.', { oratore: at('sinistra', { gesture: 'saluta' }), g1: at('centro-destra', { posture: 'sit', facing: -1 }), g2: at('destra', { posture: 'sit', facing: -1 }) }, { camera: 'wide' }), beat('Una domanda scomoda.', { g1: at('centro-destra', { posture: 'sit', facing: -1, gesture: 'porge' }) }, { camera: 'right', speaker: 'g1' }), beat('La risposta.', { oratore: at('sinistra', { gesture: 'sottolinea' }) }, { camera: 'left', speaker: 'oratore', transition: 'scorrimento' })] }) },
  vertice: { label: 'Vertice europeo', room: 'bruxelles', build: n => ({ title: 'Vertice europeo', cast: [member('premier', n.head, 'protagonista', 'Presidente del Consiglio'), member('altro', 'Il Cancelliere', 'ospite', 'Capo di Governo'), member('presidente', 'La Presidente del Consiglio europeo', 'autorita', 'Presidente', 'donna')],
    beats: [beat('Apertura del vertice.', { presidente: at('centro', { posture: 'sit', gesture: 'apre' }), premier: at('sinistra', { posture: 'sit' }), altro: at('destra', { posture: 'sit', facing: -1 }) }, { camera: 'wide' }), beat('Il confronto sui fondi.', { premier: at('sinistra', { posture: 'sit', gesture: 'sottolinea' }) }, { camera: 'left', speaker: 'premier' }), beat('Accordo raggiunto.', { premier: at('sinistra', { posture: 'sit', gesture: 'stretta' }), altro: at('destra', { posture: 'sit', facing: -1, gesture: 'stretta' }) }, { camera: 'host', transition: 'dissolvenza' })] }) },
  // more situations of the game: rallies, party life, interviews, government formation, resignations, public assemblies and administrative events
  comizio: { label: 'Comizio elettorale', group: 'campagna', room: 'piazza-comizio', build: n => ({ title: 'Il comizio', cast: [member('candidato', n.head, 'protagonista', 'Candidato'), member('presentatore', 'Il presentatore', 'autorita', 'Presentatore'), member('militante', 'Una militante', 'cittadino', 'Militante', 'donna')],
    beats: [beat('La piazza si riempie di bandiere.', { presentatore: at('sinistra', { gesture: 'apre' }), militante: at('destra', { facing: -1 }), candidato: at('fuori-sinistra') }, { camera: 'panorama', crowd: 'quiet' }), beat('Il candidato sale sul palco.', { candidato: at('centro-sinistra', { gesture: 'saluta' }) }, { camera: 'stage', crowd: 'cheer', transition: 'scorrimento' }), beat('Il discorso: le tre promesse.', { candidato: at('podio', { gesture: 'sottolinea' }) }, { camera: 'player', crowd: 'cheer', speaker: 'candidato' }), beat('La piazza risponde.', { candidato: at('podio', { gesture: 'apre' }), militante: at('destra', { facing: -1, gesture: 'saluta' }) }, { camera: 'crowd', crowd: 'cheer' })] }) },
  'riunione-partito': { label: 'Riunione di partito', group: 'partito', room: 'sede', build: n => ({ title: 'La direzione del partito', cast: [member('segretario', n.head, 'protagonista', 'Segretario'), member('corrente', n.other, 'ospite', 'Leader di corrente'), member('tesoriere', 'Il tesoriere', 'autorita', 'Tesoriere')],
    beats: [beat('La direzione si riunisce in sede.', { segretario: at('centro', { posture: 'sit' }), corrente: at('destra', { posture: 'sit', facing: -1 }), tesoriere: at('sinistra', { posture: 'sit' }) }, { camera: 'wide' }), beat('Il segretario illustra la linea.', { segretario: at('centro', { posture: 'sit', gesture: 'sottolinea' }) }, { camera: 'host', speaker: 'segretario' }), beat('La corrente solleva un dissenso.', { corrente: at('destra', { posture: 'sit', facing: -1, gesture: 'dissenso' }) }, { camera: 'right', speaker: 'corrente' }), beat('Si vota: la linea passa.', { segretario: at('centro', { posture: 'sit', gesture: 'stretta' }), tesoriere: at('sinistra', { posture: 'sit', gesture: 'saluta' }) }, { camera: 'wide' })] }) },
  intervista: { label: 'Intervista televisiva', group: 'media', room: 'redazione', build: n => ({ title: 'L’intervista', cast: [member('ospite', n.head, 'protagonista', 'Ospite'), member('conduttrice', 'La conduttrice', 'giornalista', 'Conduttrice', 'donna')],
    beats: [beat('La conduttrice introduce l’ospite.', { conduttrice: at('sinistra', { posture: 'sit', gesture: 'apre' }), ospite: at('destra', { posture: 'sit', facing: -1 }) }, { camera: 'wide' }), beat('La domanda sul programma.', { conduttrice: at('sinistra', { posture: 'sit', gesture: 'porge' }) }, { camera: 'left', speaker: 'conduttrice' }), beat('La risposta.', { ospite: at('destra', { posture: 'sit', facing: -1, gesture: 'sottolinea' }) }, { camera: 'right', speaker: 'ospite' }), beat('L’ultima domanda, a sorpresa.', { conduttrice: at('sinistra', { posture: 'sit', gesture: 'indica' }), ospite: at('destra', { posture: 'sit', facing: -1, gesture: 'pensa' }) }, { camera: 'wide' })] }) },
  'formazione-governo': { label: 'Formazione del Governo', group: 'istituzioni', room: 'palazzo', build: n => ({ title: 'La formazione del Governo', cast: [member('incaricato', n.head, 'protagonista', 'Presidente incaricato'), member('presidente', n.other, 'autorita', 'Presidente della Repubblica'), member('alleato', 'Il leader dell’alleato', 'ospite', 'Alleato')],
    beats: [beat('Il Presidente della Repubblica conferisce l’incarico.', { presidente: at('centro-destra', { facing: -1, gesture: 'porge' }), incaricato: at('centro-sinistra', { gesture: 'stretta' }) }, { camera: 'host' }), beat('Le consultazioni con i partiti.', { incaricato: at('sinistra', { posture: 'sit' }), alleato: at('destra', { posture: 'sit', facing: -1, gesture: 'apre' }) }, { camera: 'wide', transition: 'scorrimento' }), beat('La lista dei ministri.', { incaricato: at('podio', { gesture: 'scrive' }) }, { camera: 'player', speaker: 'incaricato' }), beat('Il giuramento del nuovo Governo.', { incaricato: at('centro', { gesture: 'petto' }), presidente: at('fondo', { gesture: 'saluta' }) }, { camera: 'stage', crowd: 'quiet' })] }) },
  dimissioni: { label: 'Dimissioni', group: 'istituzioni', room: 'palazzo', build: n => ({ title: `Le dimissioni di ${n.head}`, cast: [member('dimissionario', n.head, 'protagonista', 'Dimissionario'), member('presidente', n.other, 'autorita', 'Presidente della Repubblica'), member('giornalista', 'Una giornalista', 'giornalista', 'Giornalista', 'donna')],
    beats: [beat('Il capo del Governo sale al Colle.', { dimissionario: at('fuori-sinistra'), presidente: at('destra', { facing: -1 }) }, { camera: 'wide' }), beat('Presenta le dimissioni.', { dimissionario: at('centro-sinistra', { gesture: 'porge' }), presidente: at('centro-destra', { facing: -1, gesture: 'ascolta' }) }, { camera: 'host', transition: 'scorrimento' }), beat('Il comunicato alla stampa.', { dimissionario: at('podio', { gesture: 'apre' }), giornalista: at('destra', { facing: -1, gesture: 'scrive' }) }, { camera: 'player', speaker: 'dimissionario', crowd: 'quiet' })] }) },
  'assemblea-pubblica': { label: 'Assemblea pubblica', group: 'territorio', room: 'sala', build: n => ({ title: 'L’assemblea pubblica', cast: [member('amministratore', n.head, 'protagonista', 'Amministratore'), member('cittadina', 'Una cittadina', 'cittadino', 'Cittadina', 'donna'), member('comitato', 'Il portavoce del comitato', 'cittadino', 'Comitato')],
    beats: [beat('La sala civica si riempie di cittadini.', { amministratore: at('sinistra'), cittadina: at('destra', { facing: -1 }), comitato: at('centro-destra', { facing: -1 }) }, { camera: 'wide', crowd: 'quiet' }), beat('Il comitato espone il problema.', { comitato: at('centro-destra', { facing: -1, gesture: 'indica' }) }, { camera: 'right', speaker: 'comitato', crowd: 'protest' }), beat('L’amministratore risponde.', { amministratore: at('centro-sinistra', { gesture: 'apre' }) }, { camera: 'left', speaker: 'amministratore', crowd: 'quiet' }), beat('Un impegno scritto.', { amministratore: at('centro', { gesture: 'scrive' }), cittadina: at('destra', { facing: -1, gesture: 'saluta' }) }, { camera: 'stage', crowd: 'cheer' })] }) },
  'evento-amministrativo': { label: 'Evento amministrativo', group: 'territorio', room: 'municipio', build: n => ({ title: 'Il taglio del nastro', cast: [member('sindaco', n.head, 'protagonista', 'Sindaco'), member('tecnico', 'Il responsabile dei lavori', 'autorita', 'Responsabile'), member('cittadino', 'Un cittadino', 'cittadino', 'Cittadino')],
    beats: [beat('Davanti all’opera conclusa.', { sindaco: at('sinistra'), tecnico: at('centro-sinistra'), cittadino: at('destra', { facing: -1 }) }, { camera: 'wide', crowd: 'quiet' }), beat('Il responsabile consegna i lavori.', { tecnico: at('centro', { gesture: 'porge' }), sindaco: at('centro-sinistra', { gesture: 'stretta' }) }, { camera: 'host', speaker: 'tecnico' }), beat('Il sindaco taglia il nastro.', { sindaco: at('centro', { gesture: 'saluta' }) }, { camera: 'player', crowd: 'cheer', speaker: 'sindaco' })] }) },
});
export const TEMPLATE_CHOICES = Object.freeze(Object.entries(TEMPLATES).map(([id, item]) => [id, item.label]));
// The catalogue by kind of scene (the studio shows it in groups).
export const TEMPLATE_GROUPS = Object.freeze([['campagna', 'Campagna e piazza'], ['partito', 'Partito'], ['media', 'Media'], ['istituzioni', 'Istituzioni'], ['territorio', 'Territorio e amministrazione'], ['diplomazia', 'Diplomazia'], ['alternativa', 'Alternativa: corona, regime, colpo di Stato']]);
const GROUP_OF = Object.freeze({ incoronazione: 'alternativa', successione: 'alternativa', discorso: 'alternativa', 'colpo-di-stato': 'alternativa', ripristino: 'alternativa', transizione: 'alternativa', proteste: 'campagna', cerimonia: 'istituzioni', elezioni: 'campagna', 'crisi-governo': 'istituzioni', votazione: 'istituzioni', dibattito: 'media', manifestazione: 'campagna', insediamento: 'territorio', 'conferenza-stampa': 'media', vertice: 'diplomazia' });
export const groupOfTemplate = id => TEMPLATES[id]?.group ?? GROUP_OF[id] ?? 'istituzioni';
export function sequenceFromTemplate(templateId, nameMap = {}, { id = null, seed = null } = {}) {
  const template = TEMPLATES[templateId];
  if (!template) throw new Error('Modello di scena sconosciuto.');
  const built = template.build(names(nameMap));
  return normalizeSequence({ ...built, room: template.room, id: id ?? `${templateId}-${slug(seed ?? 'modello', 'x')}`, seed: seed ?? templateId });
}
// The sequence that shows an episode of a regime (core/regime-engine.js `lastScene`): the same episode always gives the same sequence.
export function sequenceForRegimeScene(scene, { head = null, other = null, heir = null, leader = null } = {}) {
  const kind = TEMPLATES[scene?.kind] ? scene.kind : 'cerimonia';
  return sequenceFromTemplate(kind, { head: scene?.to ?? head ?? undefined, other: other ?? undefined, heir: heir ?? scene?.to ?? undefined, leader: leader ?? undefined }, { id: `regime-${kind}-${slug(scene?.date, 'x')}`, seed: `${kind}|${scene?.date ?? ''}` });
}
