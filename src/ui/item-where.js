// What an object of the account is and where the game shows it: the one place where these words are written (profile, Pass, shop, sheet of the object).
import { SLOTS, avatarItemOf, slotOf } from '../data/cosmetics.js?v=20261224-12';
import { AVATAR_LABELS, PREMIUM_LABELS, itemOf } from '../core/avatar.js?v=20261224-12';
import { itemInfo } from './profile-items.js?v=20261224-12';

export const WHERE = Object.freeze({
  cornice: 'Attorno al tuo ritratto: nel profilo, tra gli amici e nelle liste del Multiplayer.',
  sfondo: 'Dietro il tuo nome e il tuo ritratto, in testa al profilo.',
  ambiente: 'È la stanza in cui compare la tua figura intera, nel profilo.',
  titolo: 'Sotto il tuo nome: nel profilo, tra gli amici e nelle liste del Multiplayer.',
  distintivo: 'Accanto al tuo nome, in testa al profilo.',
  ingresso: 'Parte una volta quando qualcuno apre il tuo profilo.',
  vittoria: 'Parte una volta quando vinci una partita Multiplayer.',
  reazione: 'La usi nella chat con gli amici e nelle reazioni rapide delle partite Multiplayer.',
  avatar: 'Sul tuo avatar: lo scegli dall’editor, per il profilo e per ogni carriera.'
});
const FIELD = Object.freeze({ outfit: 'Abito', trousers: 'Pantaloni', shoes: 'Scarpe', accessory: 'Accessorio', wrist: 'Accessorio da polso', headwear: 'Copricapo', earring: 'Orecchini', piercing: 'Piercing' });
export const pieceName = id => { const piece = avatarItemOf(id); return piece ? itemOf(piece.field, piece.id)?.label ?? '' : itemInfo(id)?.name ?? ''; };
export const pieceKind = id => { const piece = avatarItemOf(id); return piece ? FIELD[piece.field] ?? PREMIUM_LABELS[piece.field] ?? AVATAR_LABELS[piece.field] ?? '' : slotOf(id) === 'reazione' ? 'Reazione' : SLOTS[slotOf(id)] ?? ''; };
export const dress = (avatar, items) => items.reduce((look, id) => { const piece = avatarItemOf(id); return piece ? { ...look, [piece.field]: piece.id } : look; }, avatar ?? {});
