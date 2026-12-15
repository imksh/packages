import { create } from "zustand";
import i18n from "i18next";
import { save } from "../utils/storage";
import { DEFAULT_LANGUAGE, SupportedLanguage } from "../i18n/locales";

interface LanguageState {
  language: SupportedLanguage | string;
  isReady: boolean;
  setLanguage: (lang: SupportedLanguage | string) => Promise<void>;
  setReady: (ready: boolean) => void;
}

export const useLanguageStore = create<LanguageState>((set) => ({
  language: DEFAULT_LANGUAGE,
  isReady: false,
  setLanguage: async (lang) => {
    await i18n.changeLanguage(lang);
    await save("@app_language", lang);
    set({ language: lang });
  },
  setReady: (ready) => set({ isReady: ready }),
}));

