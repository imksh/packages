import i18n from "i18next";
import { resources, DEFAULT_LANGUAGE } from "./locales";
import { get } from "../utils/storage";
import { useLanguageStore } from "../store/useLanguageStore";

if (!i18n.isInitialized) {
  i18n.init({
    resources,
    lng: DEFAULT_LANGUAGE,
    fallbackLng: DEFAULT_LANGUAGE,
    interpolation: {
      escapeValue: false,
    },
    compatibilityJSON: "v4",
    react: {
      useSuspense: false,
    },
  });
}

/**
 * Initialize i18n system on app boot.
 * Hydrates stored language from AsyncStorage before screens render.
 */
export async function initI18n(): Promise<void> {
  try {
    const saved = await get("@app_language");
    if (saved && typeof saved === "string") {
      await i18n.changeLanguage(saved);
      useLanguageStore.setState({ language: saved, isReady: true });
      return;
    }
  } catch (err) {
    console.warn("[i18n] Failed to load saved language:", err);
  }
  useLanguageStore.setState({ isReady: true });
}

export default i18n;
export { translate } from "./translate";
export * from "./types";
export * from "./locales";

