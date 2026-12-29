// The account hub: one overlay for what belongs to the ACCOUNT and not to a career (the Pass, the Reward Center, the achievements, the profile). Loaded the first time it is opened, with its style sheet; it lives outside the
// render cycle of the game, like the shop, and asks the services for everything it shows.
import { renderDeposit } from './hub-deposit.js?v=20261228-2';
import { doubleMessage } from './daily-prize.js?v=20261228-2';
import { renderAchievements } from './hub-achievements.js?v=20261228-2';
import { renderProfile } from './hub-profile.js?v=20261228-2';
import { firstSelection, renderPass } from './hub-pass.js?v=20261228-2';
import { angleOf, leftText, renderRewards } from './hub-rewards.js?v=20261228-2';
import { createWheelService } from './wheel-service.js?v=20261228-2';
import { spinDisc } from './wheel-motion.js?v=20261228-2';
import { createProfileService, forgetProfile } from './profile-service.js?v=20261228-2';
import { stopPreview } from './preview-player.js?v=20261228-2';
import { SHOWCASE_MAX } from '../data/cosmetics.js?v=20261228-2';
import { empty, esc, glyph, loading, loadHubStyle } from './hub-kit.js?v=20261228-2';
import { seasonNowOf, seasonPhase, seasonWhen } from './season-text.js?v=20261228-2';
export { forgetProfile };

export const HUB_TABS = Object.freeze([['profilo', 'Profilo', 'user'], ['pass', 'Politicando Pass', 'route'], ['ricompense', 'Ricompense', 'star'], ['premi', 'Deposito premi', 'bag'], ['traguardi', 'Traguardi', 'trophy']]);
const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

export function createHub({ rewards, api = null, billing = () => null, onItems = () => {}, onRights = () => {}, username = () => null, openAccount = () => {}, openShop = () => {}, linkCareer = async () => {}, onToggle = () => {}, translate = () => {}, doc = globalThis.document }) {
  let host = null, opened = false, tab = 'profilo', lastFocus = null, deposit = null, scrolls = {}, problem = null;
  const view = { options: {}, confirm: null, filter: null, career: null, limit: 8, category: null, factsOf: id => deposit?.factsOf(id) ?? null, claimable: id => deposit?.claimable(id) ?? [] };
  const me = createProfileService({ api, username, onItems, onRights, onChange: () => { if (opened && tab !== 'traguardi') draw(); } });
  const wheel = createWheelService({ api, username, billing, onChange: () => { if (opened && tab === 'ricompense') draw(); }, onPrize: () => { void deposit?.refresh?.().then(draw); } }), spinView = { kind: 'free', angle: 0, result: null };
  const freeSpin = () => ['free', 'bonus', 'premium'].reduce((sum, kind) => sum + Number(wheel.snapshot().data?.[kind]?.left ?? 0), 0);
  const tabs = () => HUB_TABS.filter(([id]) => id !== 'pass' || me.snapshot().passOn !== false);
  const waiting = () => deposit?.waiting() ?? 0;
  const guest = () => empty('users', 'Accedi per aprire il tuo profilo', 'Premi, traguardi e oggetti appartengono al tuo account: li ritrovi su ogni dispositivo e in ogni carriera. Senza account i premi vanno subito alla carriera aperta.', '<button type="button" class="hb-button" data-hub-login>Accedi o crea un account</button>');
  // TEST only: the account of the owner's list opens or closes everything (the Worker decides who and where: worker-qa.js)
  const qaBox = mine => (/*<test>*/mine.qa ? `<section class="hb-panel hb-qa"><div><b>Account di prova · ${mine.qa.profile === 'QA_ALL_REWARDS' ? 'tutti i premi' : 'senza diritti'}</b><p>${mine.qa.profile !== 'QA_ALL_REWARDS' ? 'Questo account resta senza sblocchi: serve a controllare che Pass, modalità e oggetti a pagamento siano davvero chiusi.' : mine.qa.active ? 'Diritto temporaneo di prova: 30 livelli, casse, reazioni, oggetti, premi del primo in classifica e le due modalità sono aperti. Non sono acquisti e valgono solo su questo sito di TEST.' : 'Puoi aprire i 30 livelli, le casse, le reazioni, tutti gli oggetti e le due modalità, senza acquisti e solo su questo sito di TEST.'}</p></div>${mine.qa.profile === 'QA_ALL_REWARDS' ? `<button type="button" class="hb-button is-small${mine.qa.active ? ' is-quiet' : ''}" data-hub-qa="${mine.qa.active ? 'revoke' : 'grant'}"${mine.busy ? ' disabled' : ''}>${mine.qa.active ? 'Togli tutto' : 'Apri tutto'}</button>` : ''}</section>` : /*</test>*/'');
  const body = () => {
    if (!username()) return guest();
    if (tab === 'profilo' || tab === 'pass') {
      const mine = me.snapshot();
      if (tab === 'profilo' ? mine.profile : mine.pass || mine.passOn === false) return qaBox(mine) + (tab === 'profilo' ? renderProfile(mine, view, { spins: freeSpin(), waiting: waiting() }) : renderPass(mine, rewards()?.snapshot?.() ?? null, view));
      return mine.error ? empty('alert', 'Servizio non disponibile', 'Non è stato possibile aprire questa pagina: riprova quando torna la rete.', '<button type="button" class="hb-button" data-hub-refresh>Riprova</button>') : loading(4);
    }
    if (problem) return empty('alert', 'Servizio non disponibile', 'Non è stato possibile aprire questa pagina. I tuoi premi sono al sicuro sul tuo account.', '<button type="button" class="hb-button" data-hub-refresh>Riprova</button>');
    if (!deposit) return loading(4);
    const snap = deposit.snapshot();
    if (tab === 'ricompense') { const now = wheel.snapshot(), last = lastOf(now.data); if (!now.busy && !spinView.result && last && spinView.kind === 'free') { spinView.result = last; spinView.angle = angleOf(last); } else if (spinView.result) spinView.result = now.data?.today.find(item => item.id === spinView.result.id) ?? spinView.result; return renderRewards(now, snap, rewards()?.snapshot?.() ?? null, { ...spinView, now: wheel.now() }, wheel.offer(), me.snapshot().pass, me.snapshot().passOn !== false); }
    return tab === 'traguardi' ? renderAchievements(snap, view) : renderDeposit(snap, rewards()?.snapshot?.() ?? null, view, me.snapshot().pass, me.snapshot().profile);
  };
  const lastOf = data => data?.today.find(item => item.kind !== 'premium') ?? null;   // the last spin of the free wheel: the one of the day or an extra one
  let turning = null, late = false;
  function draw() {
    if (!host || !opened) return;
    if (turning) { late = true; return; }   // the wheel is moving: the page is drawn again when it stops
    const old = host.querySelector('.hb-body'); if (old) scrolls[old.dataset.tab] = old.scrollTop;
    const lane = host.querySelector('[data-hub-track]'); if (lane) view.lane = lane.scrollLeft;
    const folds = [...host.querySelectorAll('details[open] > summary')].map(item => item.textContent);
    const active = doc.activeElement, caret = active?.dataset?.hubDraft ? active.selectionStart : null, key = active && host.contains(active) ? [...active.attributes].find(item => item.name.startsWith('data-hub')) : null;
    host.innerHTML = `<div class="hb-sheet" role="dialog" aria-modal="true" aria-labelledby="hb-title" tabindex="-1"><header class="hb-top"><div class="hb-top-text"><span class="hb-kicker">IL TUO ACCOUNT</span><h2 id="hb-title">${username() ? `<span data-no-translate>${esc(me.snapshot().profile?.name ?? username())}</span>` : 'Profilo'}</h2></div><button type="button" class="hb-close" data-hub-close aria-label="Chiudi"><span aria-hidden="true">×</span></button></header>
      <nav class="hb-tabs" role="tablist" aria-label="Sezioni dell’account">${tabs().map(([id, label, icon]) => `<button type="button" role="tab" id="hb-tab-${id}" class="hb-tab${id === tab ? ' is-on' : ''}" aria-selected="${id === tab}" aria-controls="hb-panel" data-hub-tab="${id}">${glyph(icon, 18)}<span>${label}</span>${id === 'premi' && waiting() ? `<b class="hb-tab-n" aria-label="${waiting()} da aprire o assegnare">${waiting() > 99 ? '99+' : waiting()}</b>` : id === 'ricompense' && freeSpin() ? `<b class="hb-tab-n" aria-label="${freeSpin()} giri della ruota">${freeSpin()}</b>` : id === 'pass' && me.snapshot().pass?.claimable.length ? `<b class="hb-tab-n" aria-label="${me.snapshot().pass.claimable.length} da riscattare">${me.snapshot().pass.claimable.length}</b>` : ''}</button>`).join('')}</nav>
      <div class="hb-body" id="hb-panel" role="tabpanel" aria-labelledby="hb-tab-${tab}" data-tab="${tab}">${body()}</div></div>`;
    host.querySelector('.hb-body').scrollTop = scrolls[tab] ?? 0;
    const showTab = () => host.querySelector('.hb-tab.is-on')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); showTab(); globalThis.requestAnimationFrame?.(() => requestAnimationFrame(showTab)); setTimeout(showTab, 300);   // (again once the words are in the language of the player: they can be longer)
    for (const item of host.querySelectorAll('details > summary')) if (folds.includes(item.textContent)) item.parentElement.open = true;
    const track = host.querySelector('[data-hub-track]');
    if (track) { if (view.lane == null) { const col = track.querySelector(`[data-level="${view.cell?.level ?? 1}"]`); track.scrollLeft = col ? col.offsetLeft - track.clientWidth / 2 + col.offsetWidth / 2 : 0; } else track.scrollLeft = view.lane; }
    translate(host);
    if (key) host.querySelector(`[${key.name}="${CSS.escape(key.value)}"]`)?.focus({ preventScroll: true });
    if (caret != null) try { doc.activeElement.setSelectionRange(caret, caret); } catch { /* a radio has no caret */ }
  }
  // what the open page needs besides the deposit: the achievements, and the history for the counts of the prizes taken and expired
  const readMore = () => (tab === 'traguardi' ? deposit?.loadAchievements() : tab === 'premi' ? Promise.all([deposit?.loadHistory(), deposit?.snapshot().achievements ? null : deposit?.loadAchievements()]) : null);
  async function refresh() {
    if (!username()) { draw(); return; }
    problem = null; void me.refresh(); void wheel.refresh();
    try { deposit = await rewards()?.openDeposit?.(); if (!deposit) problem = 'assente'; else if (deposit.snapshot().known === false) problem = 'assente'; } catch { problem = 'offline'; }
    await readMore();
    draw();
  }
  function onClick(event) {
    const t = event.target, data = name => t.closest(`[data-hub-${name}]`)?.getAttribute(`data-hub-${name}`);
    if (t === host || t.closest('[data-hub-close]')) return close();
    if (t.closest('[data-hub-login]')) { close(); return openAccount(); }
    if (t.closest('[data-hub-refresh]')) return void refresh();
    let value;
    if ((value = data('tab')) != null) { stopTurn(); tab = value; me.clearMessage(); wheel.clear(); if (tab === 'ricompense') void wheel.refresh(); draw(); if (tab === 'traguardi' || tab === 'premi') void Promise.resolve(readMore()).then(draw); return; }
    if ((value = data('career')) != null) { view.career = value; view.confirm = null; return draw(); }
    if ((value = data('filter')) != null) { view.filter = value; view.limit = 8; return draw(); }
    if ((value = data('state')) != null) { view.state = value; view.confirm = null; return draw(); }
    if (t.closest('[data-hub-next]')) { view.allNext = true; return draw(); }
    if (t.closest('[data-hub-taken]')) { view.taken = (view.taken ?? 30) + 60; return draw(); }
    if ((value = data('category')) != null) { view.category = value; return draw(); }
    if (t.closest('[data-hub-limit]')) { view.limit += 40; return draw(); }
    if ((value = data('option')) != null) { const [id, index] = value.split('|'); view.options[id] = Number(index); return draw(); }
    if ((value = data('assign')) != null) { view.confirm = value; draw(); host.querySelector('.hb-confirm .hb-button')?.focus({ preventScroll: true }); return; }
    if (t.closest('[data-hub-cancel]')) { const id = view.confirm; view.confirm = null; draw(); host.querySelector(`[data-hub-assign="${CSS.escape(id ?? '')}"]`)?.focus({ preventScroll: true }); return; }
    if ((value = data('claim')) != null) { const career = currentCareer(); if (career) deposit.claim({ ledgerId: value, careerId: career, option: view.options[value] ?? null }).then(() => { view.confirm = null; draw(); }); return; }
    if ((value = data('claim-all')) != null) return void deposit.claimAll(value).then(draw);
    if ((value = data('chest')) != null) return void openChest(value);
    if ((value = data('reaction')) != null) { const art = t.closest('button')?.querySelector('.rx,.rxp'); art?.classList.remove('is-still'); setTimeout(() => art?.classList.add('is-still'), 1800); return; }
    if ((value = data('release')) != null) return void deposit.release(value).then(draw);
    if ((value = data('double')) != null || (value = t.closest('[data-daily-double]')?.dataset.dailyDouble) != null) return void rewards()?.double?.(value).then(out => { view.dailyMessage = doubleMessage(out); if (tab === 'ricompense') wheel.say(out?.status === 'completed' ? 'ok' : 'warn', view.dailyMessage); draw(); });
    if (t.closest('[data-daily-claim]')) { const button = t.closest('[data-daily-claim]'); button.disabled = true; return void rewards()?.claimDailyPrize?.({ day: button.dataset.dailyClaim, option: button.dataset.dailyOption == null ? null : Number(button.dataset.dailyOption) }).then(out => { view.dailyMessage = out.ok ? '' : 'Il premio non è stato riscattato: resta disponibile, riprova tra poco.'; draw(); }); }
    if ((value = data('wheel')) != null) { if (wheel.snapshot().busy) return; const premium = wheel.snapshot().data; spinView.kind = value; const last = value === 'free' ? lastOf(premium) : premium?.today.find(item => item.kind === 'premium'); spinView.result = last ?? null; spinView.angle = last ? angleOf(last) : 0; return draw(); }
    if ((value = data('spin')) != null) return void turn(value);
    if ((value = data('wheel-day')) != null) return void (value === 'activate' ? wheel.activate() : askDay(/*<test>*/value === 'ask-test' || /*</test>*/false));
    if (t.closest('[data-hub-edit]')) { view.editing = !view.editing; if (!view.editing) view.draft = null; draw(); if (view.editing) { const form = host.querySelector('.hb-form'); form?.scrollIntoView({ block: 'nearest' }); form?.querySelector('input:not([readonly]), textarea')?.focus({ preventScroll: true }); } return; }
    if ((value = data('slot')) != null) { view.slot = value; return draw(); }
    if ((value = data('item')) != null) { const [slot, id] = value.split('|'); view.tryOn = { ...(view.tryOn ?? {}), [slot]: id || null }; return draw(); }
    if (t.closest('[data-hub-unwear]')) { view.tryOn = null; return draw(); }
    if (t.closest('[data-hub-wear]')) return void me.save({ equipped: { ...me.snapshot().profile.equipped, ...view.tryOn } }, 'Stile aggiornato.').then(out => { if (out.ok) { view.tryOn = null; draw(); } });
    if ((value = data('show')) != null) { const now = view.showcase ?? me.snapshot().profile.showcase; view.showcase = now.includes(value) ? now.filter(id => id !== value) : [...now, value].slice(0, SHOWCASE_MAX); return draw(); }
    if (t.closest('[data-hub-show-save]')) return void me.save({ showcase: view.showcase }, 'Traguardi in vista aggiornati.').then(out => { if (out.ok) { view.showcase = null; draw(); } });
    if ((value = data('sheet') ?? data('play')) != null) return void openSheet(value, Boolean(data('play')));
    if (t.closest('[data-hub-avatar]')) return void editAvatar();
    if ((value = data('cell')) != null) { const [track, level] = value.split('|'); view.cell = { track, level: Number(level) }; draw(); host.querySelector('.hb-prize')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if ((value = data('quest')) != null) { view.quest = value; return draw(); }
    if ((value = data('past')) != null) { view.pastOpen = view.pastOpen === Number(value) ? null : Number(value); return draw(); }
    if ((value = data('stop')) != null) { const [track, level] = value.split('|'); view.cell = { track, level: Number(level) }; view.lane = null; const old = host.querySelector('[data-hub-track]'); old?.removeAttribute('data-hub-track'); draw(); host.querySelector('.hb-track-wrap')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if ((value = data('pass-claim')) != null) { const parts = value.split('|'); if (parts[0] === 'all' && parts[1] === 'all') return void me.claim({ season: 'all', all: true }); if (/^\d+$/.test(parts[0])) return void me.claim(parts[1] === 'all' ? { season: Number(parts[0]), all: true } : { season: Number(parts[0]), track: parts[1], level: Number(parts[2]) }); const pending = (me.snapshot().pass?.claimable ?? []).filter(item => item.track !== 'bonus').map(item => `${item.track}|${item.level}`); const [track, level] = value.split('|'); if (value !== 'all' && track !== 'bonus') view.cell = { track, level: Number(level) }; return void me.claim(value === 'all' ? { all: true } : { track, level: Number(level) }).then(out => { if (!out.ok) return; view.just = new Set(value === 'all' ? pending : [value]); draw(); setTimeout(() => { view.just = null; for (const el of host?.querySelectorAll('.is-just') ?? []) el.classList.remove('is-just'); }, 1700); deposit?.refresh?.().then(draw); }); }
    if ((value = data('scroll')) != null) { const lane = host.querySelector('[data-hub-track]'); lane?.scrollBy({ left: Number(value) * lane.clientWidth * .8, behavior: 'smooth' }); return; }
    if (t.closest('[data-hub-premium]')) { const box = host.querySelector('#hb-premium'); box?.scrollIntoView({ block: 'center', behavior: 'smooth' }); box?.focus?.({ preventScroll: true }); return; }
/*<test>*/    if ((value = data('qa')) != null) return void me.qaAction(value).then(() => { view.cell = null; view.lane = null; void deposit?.refresh?.(); draw(); });/*</test>*/
/*<test>*/    if ((value = data('test')) != null) return void askPass(value);/*</test>*/
    if (t.closest('[data-hub-xp]')) return void rewards()?.passVideo?.().then(out => { me.say(out?.status === 'completed' ? 'ok' : 'warn', out?.status === 'completed' ? 'Video completato: XP aggiunti al Pass.' : out?.reason === 'limite' ? 'Per oggi hai già ricevuto gli XP dei video.' : out?.reason === 'sospeso' ? 'Video completato: gli XP arrivano appena torna la rete.' : 'Il video non è stato completato: nessun XP assegnato.'); return me.refresh(); });
    const link = t.closest('[data-hub-link]'); if (link) { link.disabled = true; link.setAttribute('aria-busy', 'true'); return void linkCareer().then(refresh); }
    if ((value = data('shop')) != null) { close(); openShop(value || undefined); }
  }
  // One spin: the wheel starts at the touch, the Worker decides and writes, and the wheel stops on what it answered (wheel-motion.js). One request, however long the wheel turns. Leaving the page, closing it or losing it half way changes
  // nothing: the prize is already in the deposit.
  async function turn(kind) {
    if (turning || wheel.snapshot().busy || !wheel.snapshot().data) return;
    const from = ((spinView.angle % 360) + 360) % 360, plain = ['reduced', 'off'].includes(doc.documentElement.dataset.sceneMotion) || Boolean(doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches), before = spinView.result;
    spinView.result = null; spinView.angle = from; const asked = wheel.spin(kind); draw();
    const disc = host?.querySelector('[data-hub-disc]'), moving = !plain && disc?.animate ? spinDisc(disc, from) : null; let answer, left = false;
    const show = () => { turning = null; late = false; const spin = answer; spinView.result = spin ?? before; spinView.angle = spin ? angleOf(spin) : from; };
    if (moving) { turning = () => { left = true; moving.drop(answer ? angleOf(answer) : from); show(); if (answer) wheel.settle(); }; host.querySelector('.wh-stage')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }
    answer = await asked;
    if (left) { if (answer) { if (opened && tab === 'ricompense') show(); wheel.settle(); } return draw(); }   // the page was left while the Worker was answering
    if (moving) { await (answer ? moving.stopOn(angleOf(answer)) : moving.giveUp()); if (left) return; }
    show(); if (answer) wheel.settle(); draw(); if (answer) host?.querySelector('.wh-won')?.scrollIntoView?.({ block: 'nearest', behavior: plain ? 'auto' : 'smooth' });
  }
  const stopTurn = () => { if (turning) turning(); };
  // the opening of a chest (ui/chest-scene.js); its objects are of the account at once, in the profile and in the wardrobe
  async function openChest(id) {
    const chest = deposit?.snapshot().data?.chests?.find(item => item.id === id); if (!chest) return;
    const { openChestScene } = await import('./chest-scene.js?v=20261228-2'); if (!opened) return;
    const out = await openChestScene({ chest, avatar: me.snapshot().profile?.avatar ?? {}, open: deposit.openChest, seen: deposit.seenChest, translate, doc });
    if (out.opened) { void me.refresh(); await deposit.refresh(); } if (opened && out.item) { await me.refresh(); draw(); return void openSheet(out.item); } if (opened) { draw(); host.querySelector('.hb-chests [data-hub-chest], .hb-state.is-on')?.focus({ preventScroll: true }); }
  }
  // what holds random prizes is asked for only after their odds were on screen (ui/wheel-odds.js). A real purchase passes from the same panel inside billing-service.js buy(): it is not asked twice here
  async function odds(product) { const { discloseOdds } = await import('./wheel-odds.js?v=20261228-2'); return opened ? discloseOdds(product, { api, test: true, translate, doc }) : false; }
  async function askDay(test) {
    if (!test) return void await wheel.buy();
/*<test>*/    if (await odds({ effect: { type: 'wheel-day' } })) await wheel.tryDay();/*</test>*/
  }
/*<test>*/  async function askPass(kind) {
    if (kind !== 'fine-abbonamento') { const seen = await odds({ effect: { type: 'pass' } }); if (seen === null) me.say('warn', 'Il servizio non risponde. Riprova quando sei online.'); if (seen !== true) return; }
    const out = await me.test(kind); if (out.ok) { view.cell = firstSelection(me.snapshot().pass); view.lane = null; draw(); }
  }/*</test>*/

  // the sheet of an object (ui/item-sheet.js): `id`, or «pass|track|level» for a reward of the track with everything it holds
  async function openSheet(value, play = false) {
    const [{ openItemSheet }, { itemFacts }] = await Promise.all([import('./item-sheet.js?v=20261228-2'), import('./item-facts.js?v=20261228-2')]); if (!opened) return;
    const answer = await openItemSheet({ ...itemFacts(value, me.snapshot()), play, translate, doc });
    if (answer === 'pass') { tab = 'pass'; draw(); } else if (answer === 'profilo') { tab = 'profilo'; draw(); } else if (answer === 'avatar') { tab = 'profilo'; draw(); void editAvatar(); } else if (answer?.startsWith('shop:')) { close(); openShop(answer.slice(5)); } else if (answer?.startsWith('try:')) { const [slot, id] = answer.slice(4).split('|'); tab = 'profilo'; view.slot = slot; view.tryOn = { ...(view.tryOn ?? {}), [slot]: id }; draw(); host.querySelector('.hb-try')?.scrollIntoView({ block: 'nearest' }); }
    else if (answer?.startsWith('claim:')) { const [track, level] = answer.slice(6).split('|'); void me.claim({ track, level: Number(level) }).then(out => { if (out.ok) void deposit?.refresh?.().then(draw); }); }
    else if (answer?.startsWith('wear:')) { const [slot, id] = answer.slice(5).split('|'); void me.save({ equipped: { ...me.snapshot().profile.equipped, [slot]: id } }, 'Stile aggiornato.').then(out => { if (out.ok) { view.tryOn = null; draw(); } }); }
  }
  // the portrait of the profile, in the editor of the game: another avatar, kept with the account, that never touches the one of a career
  async function editAvatar() {
    const mine = me.snapshot().profile; if (!mine) return;
    const { openAvatarEditorDialog } = await import('./avatar-editor-dialog.js?v=20261228-2');
    const answer = await openAvatarEditorDialog({ avatar: mine.avatar, title: 'Avatar del profilo', photo: false, doc });
    if (answer?.avatar) await me.save({ avatar: answer.avatar }, 'Avatar del profilo aggiornato. Quelli delle carriere non cambiano.');
    else if (answer?.shop === 'pass') { tab = 'pass'; draw(); } else if (answer?.shop) { close(); openShop(answer.shop); }
  }
  function onInput(event) {
    const field = event.target.closest?.('[data-hub-draft]'); if (!field) return;
    view.draft = { ...(view.draft ?? {}), [field.dataset.hubDraft]: field.value };
    if (field.type === 'radio') for (const item of host.querySelectorAll('.hb-radio')) item.classList.toggle('is-on', item.contains(field));
  }
  function onSubmit(event) {
    if (!event.target.matches?.('[data-hub-profile-form]')) return;
    event.preventDefault(); const mine = me.snapshot().profile, draft = view.draft ?? {}, changes = {};
    if (draft.name != null && draft.name.trim() !== mine.name) changes.name = draft.name; if (draft.bio != null && draft.bio !== mine.bio) changes.bio = draft.bio; if (draft.privacy && draft.privacy !== mine.privacy) changes.privacy = draft.privacy;
    if (!Object.keys(changes).length) { view.editing = false; view.draft = null; return draw(); }
    me.save(changes).then(out => { if (out.ok) { view.editing = false; view.draft = null; draw(); } host.querySelector('.hb-notice')?.scrollIntoView({ block: 'nearest' }); });
  }
  const currentCareer = () => { const snap = deposit?.snapshot(); return view.career ?? snap?.openCareer ?? snap?.data?.careers.find(item => !item.ended)?.careerId ?? null; };
  function ensureHost() {
    if (host) return;
    host = doc.createElement('div'); host.className = 'hb-overlay'; host.hidden = true;
    host.addEventListener('click', onClick); host.addEventListener('input', onInput); host.addEventListener('submit', onSubmit);
    host.addEventListener('toggle', event => { if (event.target?.dataset?.hubHistory != null && event.target.open && !deposit?.snapshot().history) deposit?.loadHistory(); }, true);
    host.addEventListener('keydown', event => {
      const on = event.target.closest?.('[role="tab"]');
      if (on && ['ArrowLeft', 'ArrowRight'].includes(event.key)) { const all = tabs().map(([id]) => id), next = all[(all.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length]; event.preventDefault(); host.querySelector(`[data-hub-tab="${next}"]`)?.click(); host.querySelector(`[data-hub-tab="${next}"]`)?.focus(); return; }
      if (event.key === 'Escape') { event.stopPropagation(); return close(); }
      if (event.key !== 'Tab') return;
      const items = [...host.querySelectorAll(FOCUSABLE)].filter(item => item.offsetParent !== null); if (!items.length) return;
      if (event.shiftKey && doc.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); } else if (!event.shiftKey && doc.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
    });
    doc.defaultView?.addEventListener('politicando:season-art', () => { if (tab === 'profilo' || tab === 'pass') draw(); });
    doc.body.append(host);
  }
  async function open(next = null) {
    if (next && HUB_TABS.some(([id]) => id === next)) tab = next;
    await loadHubStyle(doc); ensureHost();
    if (!opened) lastFocus = doc.activeElement;
    if (!opened) { host.classList.add('is-entering'); setTimeout(() => host?.classList.remove('is-entering'), 260); } opened = true; host.hidden = false; clock ??= setInterval(tick, 1000); doc.documentElement.classList.add('shop-open'); try { onToggle(true); } catch { /* the ads follow the overlay: never a reason to fail */ }
    draw(); host.querySelector('.hb-tab.is-on')?.focus({ preventScroll: true });
    await refresh();
  }
  // The countdown of the season moves while the page is open; when it reaches one of its two instants the server is asked again (it alone opens and closes the season).
  let clock = null, asked = '';
  // the wheel: the countdown to midnight in Italy, once a second; at midnight the new day is asked to the Worker
  function midnight() { const data = wheel.snapshot().data, el = host.querySelector('[data-hub-midnight]'); if (!data) return; const left = data.resetAt - wheel.now(); if (el) el.textContent = leftText(left); if (left <= 0 && !turning && !wheel.snapshot().loading) { spinView.result = null; spinView.angle = 0; void wheel.refresh(); } }
  function tick() {
    if (opened && tab === 'ricompense') return void midnight();
    const pass = me.snapshot().pass; if (!opened || tab !== 'pass' || !pass?.season) return;
    const now = seasonNowOf(pass.season.now, pass.receivedAt), phase = seasonPhase(pass.season, now), text = host.querySelector('[data-hub-season]'), said = seasonWhen(pass.season, now);
    if (text && text.dataset.said !== said) { text.dataset.said = said; text.textContent = said; translate(text); }
    if (phase !== pass.season.state && asked !== phase) { asked = phase; void me.refresh(); }
  }
  function close() {
    if (!opened) return; stopTurn(); spinView.result = null; spinView.angle = 0; spinView.kind = 'free'; wheel.clear(); stopPreview(); clearInterval(clock); clock = null; asked = '';
    opened = false; host.hidden = true; host.innerHTML = ''; view.confirm = null; view.tryOn = null; view.showcase = null; view.editing = false; view.draft = null; view.lane = null; view.cell = null; doc.documentElement.classList.remove('shop-open'); try { onToggle(false); } catch { /* as above */ }
    try { lastFocus?.focus?.({ preventScroll: true }); } catch { /* the opener may be gone */ }
  }
  // called at every change of the rewards service: once a second only the clock of the day moves, anything else is drawn again
  let seen = '';
  function sync() {
    if (!opened || !deposit || tab === 'profilo' || tab === 'pass') return;
    const daily = rewards()?.snapshot?.()?.daily, clockEl = host.querySelector('[data-hub-daily]'), snap = deposit.snapshot(), now = [daily?.state, rewards()?.readyDays?.().join(), snap.data?.doublable?.length, snap.loading, snap.busy, snap.message?.at, snap.data?.vouchers.length, snap.data?.chests?.map(item => item.state).join(), snap.data?.weekly?.claims, snap.data?.today.claimed, snap.data?.today.doubled, snap.history?.length, Boolean(snap.achievements), snap.error, tab === 'ricompense' ? rewards()?.snapshot?.()?.ads?.available : ''].join('|');
    if (now !== seen) { seen = now; return draw(); }
    if (clockEl && daily) { const s = Math.floor(Math.max(0, daily.ms) / 1000); clockEl.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} di ${daily.minutes}:00`; const fill = clockEl.parentElement.querySelector('.hb-bar i'); if (fill) fill.style.width = `${Math.min(100, daily.ms / (daily.minutes * 600))}%`; }
  }
  return { open, close, sync, isOpen: () => opened, profile: me };
}
