// The texts that are still in Italian while the game is in another language, and why: said once, in the language in use, in a small notice that can be closed; the same sentence stays in Settings.
// Nothing is translated here (the sentences below are written in each language) and nothing is asked to the service: the reasons come from the translator (core/i18n-auto.js, `code`).
import { GAP_CLOSE as CLOSE, GAP_TEXT as TEXT } from '../data/i18n/gap-notice.js?v=20261224-11';
// the notice for a language and a state of the translator, or null when nothing is missing or it is simply being translated
export function gapNotice(lang, missing, code) {
  const text = lang !== 'it' && missing > 0 ? TEXT[code]?.[lang] : null;
  return text ? { id: code, title: text[0], body: text[1], text: `${text[0]} ${text[1]}` } : null;
}
const closed = new Set(); let box = null;
export function showGapNotice(lang, notice, doc = document) {
  const key = notice ? `${lang}:${notice.id}` : null;
  if (!notice || closed.has(key)) { box?.remove(); box = null; return; }
  if (box?.dataset.langNotice === key && box.isConnected) return;
  box?.remove(); box = doc.createElement('div');
  box.className = 'lang-notice'; box.dataset.langNotice = key; box.setAttribute('role', 'status'); box.setAttribute('data-no-translate', ''); box.lang = lang;
  const words = doc.createElement('span'), title = doc.createElement('b'), close = doc.createElement('button');
  title.textContent = notice.title; words.append(title, ` ${notice.body}`);
  close.type = 'button'; close.textContent = '×'; close.setAttribute('aria-label', CLOSE[lang] ?? 'Chiudi'); close.addEventListener('click', () => { closed.add(key); box?.remove(); box = null; });
  box.append(words, close); doc.body.append(box);
}
