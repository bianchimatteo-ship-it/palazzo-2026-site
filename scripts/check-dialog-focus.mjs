// The dialogs of the avatar (the full editor and the photo editor) behave as modal dialogs: the focus goes inside when they open, Tab and Shift+Tab never leave them, what is behind is inert, Escape closes
// them and the focus returns to the button that opened them; on a phone the action bar of the editor is entirely on screen (real Chrome, emulated 390 px).
import assert from 'node:assert/strict';
import { chromeAvailable, createCareerInPage, openCareer, withBrowser } from './lib/browser.mjs';
if (!chromeAvailable) { console.log('Dialoghi avatar: saltato (Chrome non disponibile).'); process.exit(0); }
await withBrowser(async ({ evaluate, goto, waitFor: wait, pause, send, version }) => {
  await createCareerInPage({ evaluate, version }, { weeks: 1 });
  await openCareer({ evaluate, goto, waitFor: wait });
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 1, mobile: true });
  await evaluate(`localStorage.setItem('politicando.settings.v1', JSON.stringify({ newsPopup: 'off', sceneMotion: 'off', language: 'it', weeklyReport: 'off' })); true`);
  const key = async (name, code, vk, modifiers = 0) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code, windowsVirtualKeyCode: vk, modifiers }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code, windowsVirtualKeyCode: vk, modifiers }); await pause(25); };
  const inside = selector => evaluate(`Boolean(document.activeElement?.closest(${JSON.stringify(selector)}))`);
  for (const [name, selector, open, firstFocus] of [
    ['editor dell’avatar', '.avatar-dialog', `import('/src/ui/avatar-editor-dialog.js?v=${version}').then(m => { window.__result = null; m.openAvatarEditorDialog({ avatar: null, gender: null }).then(value => { window.__result = { value }; }); })`, '[data-avatar-dialog-save]'],
    ['editor della foto', '.photo-avatar', `import('/src/ui/photo-avatar.js?v=${version}').then(m => { window.__result = null; m.openPhotoAvatar({ avatar: null, gender: null }).then(value => { window.__result = { value }; }); })`, '.pa-panel']
  ]) {
    await evaluate(`(() => { document.getElementById('test-opener')?.remove(); const button = document.createElement('button'); button.id = 'test-opener'; button.textContent = 'Modifica avatar'; document.body.prepend(button); button.focus(); return true; })()`);
    await evaluate(open + '; true'); await wait(() => evaluate(`Boolean(document.querySelector('${selector}'))`), 8000); await pause(250);
    assert.ok(await inside(selector), `${name}: il focus entra nel dialogo.`);
    assert.equal(await evaluate(`document.activeElement?.matches(${JSON.stringify(firstFocus)})`), true, `${name}: il focus iniziale è sul controllo previsto (${firstFocus}).`);
    const behind = await evaluate(`[...document.body.children].filter(node => !node.matches('${selector}') && !node.contains(document.querySelector('${selector}')) && node.tagName !== 'SCRIPT' && node.tagName !== 'STYLE').every(node => node.hasAttribute('inert'))`);
    assert.ok(behind, `${name}: quello che sta dietro è inerte.`);
    for (let i = 0; i < 70; i++) { await key('Tab', 'Tab', 9); assert.ok(await inside(selector), `${name}: Tab non esce dal dialogo (passo ${i + 1}).`); }
    for (let i = 0; i < 70; i++) { await key('Tab', 'Tab', 9, 8); assert.ok(await inside(selector), `${name}: Maiusc+Tab non esce dal dialogo (passo ${i + 1}).`); }
    if (name.includes('avatar') && !name.includes('foto')) {
      const bar = await evaluate(`(() => { const f = document.querySelector('.avatar-dialog-sheet footer').getBoundingClientRect(); const save = document.querySelector('[data-avatar-dialog-save]').getBoundingClientRect(); return { bottom: f.bottom, top: f.top, height: innerHeight, saveH: save.height, saveW: save.width }; })()`);
      assert.ok(bar.bottom <= bar.height + 1 && bar.top > 0, `Barra delle azioni dell’editor tutta in vista (${Math.round(bar.top)}–${Math.round(bar.bottom)} su ${bar.height}).`);
      assert.ok(bar.saveH >= 44, `«Salva avatar» è alto almeno 44 px (${Math.round(bar.saveH)}).`);
    }
    await key('Escape', 'Escape', 27); await pause(200);
    assert.equal(await evaluate(`Boolean(document.querySelector('${selector}'))`), false, `${name}: Escape chiude il dialogo.`);
    assert.equal(await evaluate(`document.activeElement?.id`), 'test-opener', `${name}: il focus torna al pulsante che l’ha aperto.`);
    assert.equal(await evaluate(`[...document.body.children].some(node => node.hasAttribute('inert'))`), false, `${name}: chiuso, nulla resta inerte.`);
    assert.equal(await evaluate(`window.__result?.value === null`), true, `${name}: Escape annulla (nessun salvataggio).`);
  }
  console.log('Dialoghi dell’avatar verificati in Chrome (390 px): focus iniziale dentro, Tab e Maiusc+Tab trattenuti, sfondo inerte, Escape annulla, focus restituito al pulsante, barra delle azioni dell’editor tutta in vista con pulsanti da 44 px.');
});
