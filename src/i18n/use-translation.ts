import { useCallback } from 'react';

import { useSettingsStore } from '@/src/store/settingsStore';
import { interpolate, TranslationKey, translations } from '@/src/i18n/translations';

type TranslationValues = Record<string, string | number | null | undefined>;

export function useTranslation() {
  const language = useSettingsStore((state) => state.language);
  const setLanguage = useSettingsStore((state) => state.setLanguage);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationValues) => {
      return interpolate(translations[language][key], params);
    },
    [language],
  );

  return {
    language,
    setLanguage,
    isArabic: language === 'ar',
    t,
  };
}
