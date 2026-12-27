// MULTIPLAYER — the logo of one's own party from a file, with the SAME editor of the new career (ui/logo-editor-view.js, core/logo-editor.js): crop, zoom, transparency, dominant colour. What leaves the device is only the
// finished picture, reduced to at most 192 pixels and 24 KB; the original file stays here. Loaded when the player chooses «Carica un file».
import { paintPartyLogo } from './career-wizard.js?v=20261227-1';
import { drawLogoEditor, exportLogo, measureBackground, panFromDrag, renderLogoEditor } from './logo-editor-view.js?v=20261227-1';
import { createEditorState } from '../core/logo-editor.js?v=20261227-1';
import { prepareLogo } from '../data/repositories/personal-logos.js?v=20261227-1';
import { mpCall } from '../core/mp-client.js?v=20261227-1';

const SIDE = 192, BYTES = 24 * 1024;
let editor = null, image = null, original = null, drag = null;
export function closeLogo() { if (image?.src?.startsWith('blob:')) URL.revokeObjectURL(image.src); editor = image = original = drag = null; }
export async function openLogo(file, d) {
  try {
    const { blob } = await prepareLogo(file), url = URL.createObjectURL(blob), picture = new Image(); picture.src = url; await picture.decode();
    closeLogo(); image = picture; original = blob;
    editor = { ...createEditorState({ width: picture.naturalWidth || 512, height: picture.naturalHeight || 512, name: file.name, type: blob.type }), context: 'wizard' }; editor.background = measureBackground(editor, picture);
    d.partyLogoError = ''; d.partyLogoImage = null;
  } catch (error) { d.partyLogoError = error.message || 'Il file non si legge come immagine.'; }
}
// After every drawing of the wizard: the editor is put back in its place and painted.
export function paintLogo(root, d) {
  const slot = root.querySelector('[data-logo-editor-slot]'); if (!editor || !slot) return;
  if (!slot.querySelector('[data-logo-editor]')) slot.innerHTML = renderLogoEditor(editor, { context: d.logoContext ?? 'wizard' });
  drawLogoEditor(root, editor, image); showResult(root, d);
}
function showResult(root, d) {
  const canvas = root.querySelector('[data-logo-result]'); if (!canvas?.toDataURL) return;
  d.partyLogoPreview = canvas.toDataURL('image/png'); if (d.logoContext) return; paintPartyLogo(root, { src: d.partyLogoPreview, primary: d.partyColor, secondary: d.partyLogoSecondaryColor, builder: false });
}
// true when the event belonged to the editor
export function logoInput(event, root, d) {
  const field = event.target; if (!editor || !field.matches?.('[data-logo-edit]')) return false;
  const key = field.dataset.logoEdit; editor[key] = key === 'ratio' ? field.value : key === 'transparent' ? field.checked : Number(field.value); d.partyLogoImage = null;
  if (key === 'ratio' || key === 'transparent') root.querySelector('[data-logo-editor-slot]').innerHTML = '';
  paintLogo(root, d); return true;
}
export function logoClick(event, root, d) {
  if (!editor) return false;
  if (event.target.closest('[data-logo-edit-reset]')) { editor = { ...createEditorState({ width: editor.width, height: editor.height, name: editor.name, type: editor.type }), context: 'wizard', background: editor.background }; d.partyLogoImage = null; root.querySelector('[data-logo-editor-slot]').innerHTML = ''; paintLogo(root, d); return true; }
  if (event.target.closest('[data-logo-edit-color]')) { if (editor.dominant) { d.partyColor = editor.dominant; d.partyLogoError = ''; } else d.partyLogoError = 'Nessun colore dominante: l’immagine è trasparente o in scala di grigi.'; return 'draw'; }
  return false;
}
export function logoPointer(event, root, d) {
  if (!editor) return;
  if (event.type === 'pointerdown') { const stage = event.target.closest?.('[data-logo-stage]'); if (!stage) return; drag = { x: event.clientX, y: event.clientY, panX: editor.panX, panY: editor.panY, ratio: stage.width / Math.max(1, stage.getBoundingClientRect().width), scale: Number(stage.dataset.scale) || 1 }; stage.setPointerCapture?.(event.pointerId); event.preventDefault(); return; }
  if (!drag) return;
  if (event.type === 'pointermove') { Object.assign(editor, panFromDrag({ ...editor, panX: drag.panX, panY: drag.panY }, (event.clientX - drag.x) * drag.ratio, (event.clientY - drag.y) * drag.ratio, drag.scale)); for (const key of ['panX', 'panY']) { const input = root.querySelector(`input[data-logo-edit="${key}"]`); if (input) input.value = String(editor[key]); } drawLogoEditor(root, editor, image); return; }
  drag = null; d.partyLogoImage = null; showResult(root, d);
}
async function small(blob) {
  const bitmap = await createImageBitmap(blob);
  try {
    for (const [side, type, quality] of [[SIDE, 'image/webp', 0.9], [SIDE, 'image/webp', 0.75], [SIDE, 'image/png'], [128, 'image/webp', 0.7], [128, 'image/png'], [96, 'image/png']]) {
      const k = Math.min(1, side / Math.max(bitmap.width, bitmap.height)), canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(bitmap.width * k)), height: Math.max(1, Math.round(bitmap.height * k)) }), context = canvas.getContext('2d');
      context.imageSmoothingQuality = 'high'; context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); const url = canvas.toDataURL(type, quality); if (url.startsWith(`data:${type}`) && (url.length - url.indexOf(',')) * 0.75 <= BYTES) return url;
    }
  } finally { bitmap.close?.(); }
  throw new Error('L’immagine è troppo complessa per un logo: scegline una più semplice.');
}
// The finished picture itself, for who sends it elsewhere (the logo of a club: ui/mp-clubs.js).
export const finishedLogo = async () => { if (!editor) throw new Error('Scegli un’immagine.'); return small((await exportLogo(editor, image, original)).blob); };
// The picture goes to the server when the match is made (not before): the same picture is never sent twice.
export async function sendLogo(d) {
  if (d.partyLogoImage || !editor) return d.partyLogoImage ?? null;
  const image64 = await small((await exportLogo(editor, image, original)).blob); d.partyLogoImage = (await mpCall('POST', '/logos', { image: image64 })).id; d.partyLogoPreview = image64;
  return d.partyLogoImage;
}
