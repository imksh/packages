import { create } from "zustand";

export type SupportedLanguage = "en" | "hi";

const STORAGE_KEY = "app_language";

const getInitialLanguage = (): SupportedLanguage => {
  if (typeof window === "undefined") return "en";
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === "hi" ? "hi" : "en";
};

export interface LanguageState {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  toggleLanguage: () => void;
}

export const useLanguageStore = create<LanguageState>((set, get) => ({
  language: getInitialLanguage(),

  setLanguage: (language) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, language);
      document.documentElement.lang = language;
    }
    set({ language });
  },

  toggleLanguage: () => {
    const next: SupportedLanguage = get().language === "en" ? "hi" : "en";
    get().setLanguage(next);
  },
}));
