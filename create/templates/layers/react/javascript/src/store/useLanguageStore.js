import { create } from "zustand";
const STORAGE_KEY = "app_language";
const getInitialLanguage = () => {
  if (typeof window === "undefined") return "en";
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === "hi" ? "hi" : "en";
};
export const useLanguageStore = create((set, get) => ({
  language: getInitialLanguage(),
  setLanguage: (language) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, language);
      document.documentElement.lang = language;
    }
    set({
      language,
    });
  },
  toggleLanguage: () => {
    const next = get().language === "en" ? "hi" : "en";
    get().setLanguage(next);
  },
}));
