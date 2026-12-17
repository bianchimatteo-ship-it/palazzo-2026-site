// The player and the studio of the sequences (core/director.js). Two uses: the PLAYER (the episodes of the regimes — a coronation, a coup — that any career of the alternative family can watch again;
// play, pause, speed, repeat, skip, close) and the STUDIO (Director Mode of the private TEST site: edit the cast and the beats, save, reopen, repeat, clean view for screen recording).
// It keeps its own host outside the render cycle of the game, so a redraw never closes it, and it leaves nothing behind: closing stops the animations, the timers and the listeners.
import { SPEEDS, CAMERA_CHOICES, CROWD_CHOICES, GESTURE_CHOICES, POSTURES, ROOM_CHOICES, SPOT_CHOICES, TEMPLATE_CHOICES, TEMPLATE_GROUPS, groupOfTemplate, TRANSITIONS, beatBefore, beatScene, normalizeSequence, sequenceDuration, sequenceFromTemplate, sequenceProblems } from '../core/director.js?v=20261217-10';
import { stageOf } from '../core/stage-script.js?v=20261217-10';
import { renderStageSvg } from './stage-art.js?v=20261217-10';
import './ceremony-art.js?v=20261217-10';
import { playStage, stageRate, stageStop, stagePause, stageResume, motionAllows } from './stage-player.js?v=20261217-10';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const options = (list, current) => list.map(([id, label]) => `<option value="${esc(id)}"${String(id) === String(current) ? ' selected' : ''}>${esc(label)}</option>`).join('');
const STORE_KEY = 'politicando.director.v1';

export function createDirector({ doc = globalThis.document, getMotion = () => 'off', studioAllowed = () => false, remote = null, onToggle = () => {} } = {}) {
  let host = null, seq = null, index = 0, playing = false, loop = false, clean = false, timer = null, startedAt = 0, remaining = 0, mode = 'player', rate = 1, lastFocus = null, message = '', saved = [];
  const win = doc?.defaultView ?? globalThis;

  const readLocal = () => { try { const value = JSON.parse(globalThis.localStorage?.getItem(STORE_KEY) ?? '[]'); return Array.isArray(value) ? value.map(normalizeSequence) : []; } catch { return []; } };
  const writeLocal = list => { try { globalThis.localStorage?.setItem(STORE_KEY, JSON.stringify(list)); return true; } catch { return false; } };

  // ---- the stage ----
  function stageHtml() {
    const scene = beatScene(seq, index), stage = stageOf(scene, null), beat = seq.beats[index];
    const before = beat?.transition === 'taglio' ? null : beatBefore(seq, index);
    return renderStageSvg(scene, stage, null, { before, label: seq.title });
  }
  function showBeat(next, { animate = true } = {}) {
    index = Math.max(0, Math.min(next, seq.beats.length - 1));
    const stageEl = host.querySelector('[data-dir-stage]');
    stageEl.innerHTML = stageHtml();
    stageEl.dataset.transition = seq.beats[index].transition;
    const caption = host.querySelector('[data-dir-caption]');
    if (caption) { const speaker = seq.cast.find(item => item.id === seq.beats[index].speaker); caption.innerHTML = `${speaker ? `<b>${esc(speaker.name)}</b> ` : ''}${esc(seq.beats[index].caption)}`; }
    host.querySelectorAll('[data-dir-go]').forEach(button => { const on = Number(button.dataset.dirGo) === index; button.classList.toggle('is-on', on); button.setAttribute('aria-current', on ? 'step' : 'false'); });
    const meter = host.querySelector('[data-dir-progress]'); if (meter) meter.style.width = `${Math.round(((index + 1) / seq.beats.length) * 100)}%`;
    const motion = getMotion();
    const still = !animate || !motionAllows(motion) || seq.beats[index].transition === 'taglio';
    playStage(stageEl, { motion, seen: still });
    if (!still) stageRate(rate);
  }
  function clearTimer() { if (timer) { clearTimeout(timer); timer = null; } }
  function schedule(ms) {
    clearTimer();
    if (!playing) return;
    remaining = ms; startedAt = Date.now();
    timer = setTimeout(() => {
      timer = null;
      if (!playing || !host) return;
      if (index < seq.beats.length - 1) { showBeat(index + 1); schedule(seq.beats[index].durationMs / rate); }
      else if (loop) { showBeat(0); schedule(seq.beats[0].durationMs / rate); }
      else { playing = false; syncControls(); }
    }, ms);
  }
  function play() { if (!seq?.beats.length) return; if (!playing && index >= seq.beats.length - 1 && !loop) showBeat(0); playing = true; stageResume(); schedule(remaining > 0 && remaining < seq.beats[index].durationMs / rate ? remaining : seq.beats[index].durationMs / rate); syncControls(); }
  function pause() { if (playing) remaining = Math.max(200, remaining - (Date.now() - startedAt)); playing = false; clearTimer(); stagePause(); syncControls(); }
  function syncControls() {
    if (!host) return;
    const toggle = host.querySelector('[data-dir-toggle]'); if (toggle) { toggle.textContent = playing ? 'Pausa' : (index >= seq.beats.length - 1 ? 'Rivedi' : 'Riproduci'); toggle.setAttribute('aria-pressed', playing ? 'true' : 'false'); }
    const repeat = host.querySelector('[data-dir-loop]'); if (repeat) repeat.checked = loop;
    const speed = host.querySelector('[data-dir-speed]'); if (speed) speed.value = String(rate);
    host.dataset.clean = clean ? '1' : '0';
  }

  // ---- the page ----
  const timeline = () => `<ol class="dir-timeline" aria-label="Momenti della sequenza">${seq.beats.map((beat, i) => `<li><button type="button" class="dir-step${i === index ? ' is-on' : ''}" data-dir-go="${i}" aria-current="${i === index ? 'step' : 'false'}"><span>${i + 1}</span><small>${esc(beat.caption || 'Momento')}</small></button></li>`).join('')}</ol>`;
  const controls = () => `<div class="dir-controls" role="group" aria-label="Controlli della sequenza"><button type="button" class="dir-btn" data-dir-prev>Indietro</button><button type="button" class="dir-btn dir-primary" data-dir-toggle aria-pressed="false">Riproduci</button><button type="button" class="dir-btn" data-dir-next>Avanti</button><button type="button" class="dir-btn" data-dir-restart>Dall’inizio</button><label class="dir-field">Velocità <select data-dir-speed>${SPEEDS.map(item => `<option value="${item}"${item === rate ? ' selected' : ''}>${item}×</option>`).join('')}</select></label><label class="dir-check"><input type="checkbox" data-dir-loop${loop ? ' checked' : ''}/> Ripeti</label>${mode === 'studio' ? '<button type="button" class="dir-btn" data-dir-clean>Vista pulita</button>' : ''}</div>`;
  function studioPanel() {
    const beat = seq.beats[index];
    const castRows = seq.cast.map((member, i) => `<div class="dir-row" data-cast="${i}"><input aria-label="Nome del personaggio ${i + 1}" data-cast-field="name" value="${esc(member.name)}" maxlength="48"/><input aria-label="Ruolo del personaggio ${i + 1}" data-cast-field="label" value="${esc(member.label)}" maxlength="60" placeholder="Ruolo"/><select aria-label="Genere" data-cast-field="gender"><option value="uomo"${member.gender === 'uomo' ? ' selected' : ''}>Uomo</option><option value="donna"${member.gender === 'donna' ? ' selected' : ''}>Donna</option></select><button type="button" class="dir-btn dir-small" data-cast-remove="${i}" aria-label="Rimuovi ${esc(member.name)}">×</button></div>`).join('');
    const poseRows = seq.cast.map(member => { const pose = beat?.poses[member.id]; return `<div class="dir-row" data-pose="${esc(member.id)}"><strong>${esc(member.name)}</strong><select aria-label="Posizione di ${esc(member.name)}" data-pose-field="spot">${options(SPOT_CHOICES, pose?.spot ?? '')}${pose ? '' : '<option value="" selected>— resta dov’è —</option>'}</select><select aria-label="Postura" data-pose-field="posture">${options(POSTURES, pose?.posture ?? 'stand')}</select><select aria-label="Gesto" data-pose-field="gesture">${options(GESTURE_CHOICES, pose?.gesture ?? 'riposo')}</select></div>`; }).join('');
    return `<div class="dir-studio">
      <div class="dir-block"><h3>Sequenza</h3><div class="dir-row"><input aria-label="Titolo" data-seq-field="title" value="${esc(seq.title)}" maxlength="80"/><select aria-label="Ambientazione" data-seq-field="room">${options(ROOM_CHOICES, seq.room)}</select></div>
        <div class="dir-row"><select data-template aria-label="Modello"><option value="">Nuova da un modello…</option>${TEMPLATE_GROUPS.map(([group, label]) => `<optgroup label="${esc(label)}">${TEMPLATE_CHOICES.filter(([id]) => groupOfTemplate(id) === group).map(([id, name]) => `<option value="${esc(id)}">${esc(name)}</option>`).join('')}</optgroup>`).join('')}</select><button type="button" class="dir-btn" data-template-go>Crea</button><button type="button" class="dir-btn" data-seq-save>Salva</button><button type="button" class="dir-btn" data-seq-export>Esporta</button><label class="dir-btn dir-file">Importa<input type="file" accept="application/json" data-seq-import hidden/></label></div>
        <div class="dir-row">${saved.length ? `<select data-saved aria-label="Sequenze salvate">${options([['', 'Sequenze salvate…'], ...saved.map(item => [item.id, item.title])], '')}</select><button type="button" class="dir-btn" data-saved-open>Apri</button><button type="button" class="dir-btn" data-saved-delete>Elimina</button>` : '<small>Nessuna sequenza salvata.</small>'}</div></div>
      <div class="dir-block"><h3>Personaggi</h3>${castRows}<button type="button" class="dir-btn" data-cast-add${seq.cast.length >= 8 ? ' disabled' : ''}>Aggiungi personaggio</button></div>
      <div class="dir-block"><h3>Momento ${index + 1} di ${seq.beats.length}</h3>
        <textarea aria-label="Didascalia" data-beat-field="caption" rows="2" maxlength="220">${esc(beat?.caption ?? '')}</textarea>
        <div class="dir-row"><select aria-label="Chi parla" data-beat-field="speaker">${options([['', 'Nessuno parla'], ...seq.cast.map(item => [item.id, item.name])], beat?.speaker ?? '')}</select><select aria-label="Inquadratura" data-beat-field="camera">${options(CAMERA_CHOICES, beat?.camera)}</select><select aria-label="Pubblico" data-beat-field="crowd">${options(CROWD_CHOICES, beat?.crowd)}</select><select aria-label="Transizione" data-beat-field="transition">${options(TRANSITIONS, beat?.transition)}</select><input type="number" aria-label="Durata in millisecondi" data-beat-field="durationMs" min="1200" max="15000" step="100" value="${beat?.durationMs ?? 3500}"/></div>
        ${poseRows}
        <div class="dir-row"><button type="button" class="dir-btn" data-beat-add>Aggiungi momento</button><button type="button" class="dir-btn" data-beat-dup>Duplica</button><button type="button" class="dir-btn" data-beat-left${index === 0 ? ' disabled' : ''}>Sposta prima</button><button type="button" class="dir-btn" data-beat-right${index >= seq.beats.length - 1 ? ' disabled' : ''}>Sposta dopo</button><button type="button" class="dir-btn" data-beat-remove${seq.beats.length <= 1 ? ' disabled' : ''}>Elimina momento</button></div></div></div>`;
  }
  function draw() {
    const total = Math.round(sequenceDuration(seq, rate) / 100) / 10;
    host.innerHTML = `<div class="dir-shell" role="dialog" aria-modal="true" aria-labelledby="dir-title"><header class="dir-head"><div><span class="dir-kicker">${mode === 'studio' ? 'DIRECTOR MODE · TEST' : 'SCENA · RIVEDI'}</span><h2 id="dir-title">${esc(seq.title)}</h2></div><div class="dir-head-actions"><span class="dir-total">${total}s</span><button type="button" class="dir-btn" data-dir-skip>Salta</button><button type="button" class="dir-btn" data-dir-close>Chiudi</button></div></header>
      <div class="dir-main"><div class="dir-screen"><div class="dir-stage scene-stage" data-dir-stage></div><p class="dir-caption" data-dir-caption aria-live="polite"></p><div class="dir-bar" aria-hidden="true"><i data-dir-progress></i></div></div>${controls()}${timeline()}${message ? `<p class="dir-message" role="status">${esc(message)}</p>` : ''}${mode === 'studio' ? studioPanel() : ''}</div></div>`;
    showBeat(index, { animate: false }); syncControls();
  }

  // ---- the editing ----
  const mutate = fn => { pause(); seq = normalizeSequence(fn(JSON.parse(JSON.stringify(seq)))); index = Math.min(index, seq.beats.length - 1); message = ''; draw(); };
  async function save() {
    const problems = sequenceProblems(seq);
    if (problems.length) { message = problems[0]; draw(); return; }
    const list = readLocal().filter(item => item.id !== seq.id); list.unshift(seq);
    const local = writeLocal(list.slice(0, 40)); saved = list.slice(0, 40);
    let remoteOk = false;
    if (remote) { try { remoteOk = await remote.save(seq); } catch { remoteOk = false; } }
    message = remoteOk ? 'Sequenza salvata su questo dispositivo e sul server TEST.' : local ? 'Sequenza salvata su questo dispositivo.' : 'Salvataggio non riuscito: spazio insufficiente.';
    draw();
  }
  async function onClick(event) {
    const t = event.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-dir-close')) { close(); return; }
    if (t.hasAttribute('data-dir-skip')) { pause(); showBeat(seq.beats.length - 1, { animate: false }); syncControls(); return; }
    if (t.hasAttribute('data-dir-toggle')) { playing ? pause() : play(); return; }
    if (t.hasAttribute('data-dir-prev')) { pause(); remaining = 0; showBeat(index - 1); return; }
    if (t.hasAttribute('data-dir-next')) { pause(); remaining = 0; showBeat(index + 1); return; }
    if (t.hasAttribute('data-dir-restart')) { remaining = 0; showBeat(0); if (playing) schedule(seq.beats[0].durationMs / rate); return; }
    if (t.dataset.dirGo !== undefined) { pause(); remaining = 0; showBeat(Number(t.dataset.dirGo)); if (mode === 'studio') draw(); return; }
    if (t.hasAttribute('data-dir-clean')) { clean = !clean; host.dataset.clean = clean ? '1' : '0'; try { if (clean) await host.requestFullscreen?.(); else if (doc.fullscreenElement) await doc.exitFullscreen?.(); } catch { /* optional */ } return; }
    if (mode !== 'studio') return;
    if (t.hasAttribute('data-template-go')) { const id = host.querySelector('[data-template]').value; if (!id) return; pause(); seq = sequenceFromTemplate(id, {}, { id: `${id}-${Date.now().toString(36)}`, seed: `${id}${Date.now()}` }); index = 0; message = ''; draw(); return; }
    if (t.hasAttribute('data-seq-save')) { await save(); return; }
    if (t.hasAttribute('data-seq-export')) { const blob = new Blob([JSON.stringify(seq, null, 2)], { type: 'application/json' }); const link = doc.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `${seq.id}.json`; doc.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 4000); return; }
    if (t.hasAttribute('data-saved-open')) { const id = host.querySelector('[data-saved]').value; const found = saved.find(item => item.id === id); if (found) { pause(); seq = normalizeSequence(found); index = 0; message = ''; draw(); } return; }
    if (t.hasAttribute('data-saved-delete')) { const id = host.querySelector('[data-saved]').value; if (!id) return; saved = readLocal().filter(item => item.id !== id); writeLocal(saved); try { await remote?.remove?.(id); } catch { /* local only */ } message = 'Sequenza eliminata.'; draw(); return; }
    if (t.hasAttribute('data-cast-add')) { mutate(s => { s.cast.push({ id: `p${s.cast.length + 1}-${Date.now().toString(36)}`, name: `Personaggio ${s.cast.length + 1}`, role: 'personaggio', label: '', gender: 'uomo' }); return s; }); return; }
    if (t.dataset.castRemove !== undefined) { const i = Number(t.dataset.castRemove); mutate(s => { const [gone] = s.cast.splice(i, 1); for (const beat of s.beats) { delete beat.poses[gone.id]; if (beat.speaker === gone.id) beat.speaker = null; } return s; }); return; }
    if (t.hasAttribute('data-beat-add')) { mutate(s => { s.beats.splice(index + 1, 0, { caption: '', camera: 'wide', crowd: 'none', transition: 'taglio', durationMs: 3500, poses: {} }); return s; }); index += 1; draw(); return; }
    if (t.hasAttribute('data-beat-dup')) { mutate(s => { s.beats.splice(index + 1, 0, JSON.parse(JSON.stringify(s.beats[index]))); return s; }); index += 1; draw(); return; }
    if (t.hasAttribute('data-beat-remove')) { mutate(s => { s.beats.splice(index, 1); return s; }); return; }
    if (t.hasAttribute('data-beat-left')) { mutate(s => { [s.beats[index - 1], s.beats[index]] = [s.beats[index], s.beats[index - 1]]; return s; }); index -= 1; draw(); return; }
    if (t.hasAttribute('data-beat-right')) { mutate(s => { [s.beats[index + 1], s.beats[index]] = [s.beats[index], s.beats[index + 1]]; return s; }); index += 1; draw(); }
  }
  function onChange(event) {
    const el = event.target;
    if (el.matches('[data-dir-speed]')) { rate = Number(el.value) || 1; stageRate(rate); if (playing) schedule(seq.beats[index].durationMs / rate); return; }
    if (el.matches('[data-dir-loop]')) { loop = el.checked; return; }
    if (mode !== 'studio') return;
    if (el.matches('[data-seq-import]')) { const file = el.files?.[0]; if (!file || file.size > 400000) { message = 'File non valido o troppo grande.'; draw(); return; } file.text().then(textValue => { try { pause(); seq = normalizeSequence(JSON.parse(textValue)); index = 0; message = 'Sequenza importata.'; } catch { message = 'Il file non contiene una sequenza valida.'; } draw(); }); return; }
    const seqField = el.dataset.seqField, castRow = el.closest('[data-cast]'), poseRow = el.closest('[data-pose]');
    if (seqField) return mutate(s => { s[seqField] = el.value; return s; });
    if (castRow) { const i = Number(castRow.dataset.cast), field = el.dataset.castField; return mutate(s => { s.cast[i][field] = el.value; return s; }); }
    if (poseRow) { const id = poseRow.dataset.pose, field = el.dataset.poseField; return mutate(s => { const beat = s.beats[index]; if (!el.value && field === 'spot') { delete beat.poses[id]; return s; } beat.poses[id] = { spot: 'centro', posture: 'stand', gesture: 'riposo', facing: 1, ...(beat.poses[id] ?? {}), [field]: el.value }; return s; }); }
    if (el.dataset.beatField) return mutate(s => { s.beats[index][el.dataset.beatField] = el.dataset.beatField === 'durationMs' ? Number(el.value) : (el.value || null); return s; });
  }
  function onKey(event) {
    if (!host) return;
    if (event.key === 'Escape') { event.preventDefault(); if (clean && doc.fullscreenElement) { clean = false; doc.exitFullscreen?.().catch(() => {}); syncControls(); } else close(); }
    else if (event.key === ' ' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target?.tagName ?? '')) { event.preventDefault(); playing ? pause() : play(); }
  }
  function onHidden() { if (doc.hidden && playing) pause(); }

  function open(sequence, { studio = false, autoplay = true } = {}) {
    if (host) close();
    mode = studio && studioAllowed() ? 'studio' : 'player';
    seq = normalizeSequence(sequence); index = 0; playing = false; remaining = 0; message = ''; loop = false; rate = 1; clean = false;
    saved = mode === 'studio' ? readLocal() : [];
    lastFocus = doc.activeElement;
    host = doc.createElement('div'); host.className = 'dir-host'; host.dataset.mode = mode;
    doc.body.append(host); doc.body.classList.add('dir-open');
    host.addEventListener('click', onClick); host.addEventListener('change', onChange);
    doc.addEventListener('keydown', onKey); doc.addEventListener('visibilitychange', onHidden);
    draw(); onToggle(true);
    host.querySelector('[data-dir-toggle]')?.focus?.();
    if (autoplay && mode === 'player') play();
  }
  function close() {
    if (!host) return;
    playing = false; clearTimer(); stageStop();
    doc.removeEventListener('keydown', onKey); doc.removeEventListener('visibilitychange', onHidden);
    host.removeEventListener('click', onClick); host.removeEventListener('change', onChange);
    try { if (doc.fullscreenElement) doc.exitFullscreen?.().catch(() => {}); } catch { /* optional */ }
    host.remove(); host = null; doc.body.classList.remove('dir-open');
    try { lastFocus?.focus?.(); } catch { /* gone */ }
    onToggle(false);
  }
  return { open, close, isOpen: () => Boolean(host), stats: () => ({ open: Boolean(host), playing, timer: Boolean(timer), index }), win };
}
