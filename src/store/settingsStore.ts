import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { AppLanguage } from '@/src/i18n/translations';

interface SettingsStoreState {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
}

const DEFAULT_LANGUAGE: AppLanguage = 'ar';

export const useSettingsStore = create<SettingsStoreState>()(
  persist(
    (set) => ({
      language: DEFAULT_LANGUAGE,
      setLanguage(language) {
        set({ language });
      },
    }),
    {
      name: 'super3000-settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        language: state.language,
      }),
    },
  ),
);
