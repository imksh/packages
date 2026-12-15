import en from "./locales/en.json";
import hi from "./locales/hi.json";
import { useLanguageStore } from "../store/useLanguageStore";
const dictionaries = {
  en,
  hi,
};
function resolveKey(obj, path) {
  const parts = path.split(".");
  let current = obj;
  for (const part of parts) {
    if (!current || typeof current !== "object") return undefined;
    current = current[part];
  }
  return typeof current === "string" ? current : undefined;
}
function interpolate(template, params) {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, token) =>
    params[token] !== undefined ? String(params[token]) : `{{${token}}}`,
  );
}

/**
 * Translate a dot-separated key using the active language from `useLanguageStore`.
 * Supports both `translate(key, fallback)` and `translate(key, params, fallback)`.
 */
export function translate(key, paramsOrFallback, fallback) {
  const params =
    typeof paramsOrFallback === "object" && paramsOrFallback !== null
      ? paramsOrFallback
      : undefined;
  const fallbackText =
    typeof paramsOrFallback === "string" ? paramsOrFallback : fallback || key;
  const lang = useLanguageStore.getState().language;
  const dict = dictionaries[lang] || dictionaries.en;
  const resolved =
    resolveKey(dict, key) ?? resolveKey(dictionaries.en, key) ?? fallbackText;
  return interpolate(resolved, params);
}
