// The sentences of the notice «some texts are still in Italian» (ui/lang-notice.js), written in each language: they must be there exactly when the translator is not.
export const GAP_TEXT = {
  offline: {
    en: ['Offline.', 'New texts stay in Italian until the connection is back; those already translated remain.'],
    fr: ['Hors ligne.', 'Les nouveaux textes restent provisoirement en italien jusqu’au retour de la connexion ; ceux déjà traduits sont conservés.'],
    es: ['Sin conexión.', 'Los textos nuevos quedan de momento en italiano hasta que vuelva la conexión; los ya traducidos se conservan.'],
    ru: ['Нет сети.', 'Новые тексты временно остаются на итальянском, пока не вернётся соединение; уже переведённые сохранены.']
  },
  quota: {
    en: ['Daily translation limit reached.', 'New texts stay in Italian for now; those already translated remain.'],
    fr: ['Limite de traduction atteinte.', 'Les nouveaux textes restent provisoirement en italien ; ceux déjà traduits sont conservés.'],
    es: ['Límite de traducción alcanzado.', 'Los textos nuevos quedan de momento en italiano; los ya traducidos se conservan.'],
    ru: ['Лимит перевода исчерпан.', 'Новые тексты временно остаются на итальянском; уже переведённые сохранены.']
  },
  service: {
    en: ['Translation is not available right now.', 'Some longer texts stay in Italian.'],
    fr: ['La traduction n’est pas disponible pour le moment.', 'Certains textes plus longs restent provisoirement en italien.'],
    es: ['La traducción no está disponible en este momento.', 'Algunos textos más largos quedan de momento en italiano.'],
    ru: ['Перевод сейчас недоступен.', 'Некоторые длинные тексты временно остаются на итальянском.']
  }
};
export const GAP_CLOSE = { en: 'Close', fr: 'Fermer', es: 'Cerrar', ru: 'Закрыть' };
