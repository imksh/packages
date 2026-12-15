import en from "./locales/en.json";
import hi from "./locales/hi.json";
import { useLanguageStore, type SupportedLanguage } from "../store/useLanguageStore";

const dictionaries: Record<SupportedLanguage, Record<string, unknown>> = {
  en,
  hi,
};

function resolveKey(
  obj: Record<string, unknown>,
  path: string,
): string | undefined {
  const parts = path.split(".");
  let current: unknown = obj;

  for (const part of parts) {
    if (!current || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }

  return typeof current === "string" ? current : undefined;
}

function interpolate(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, token: string) =>
    params[token] !== undefined ? String(params[token]) : `{{${token}}}`,
  );
}

/**
 * Translate a dot-separated key using the active language from `useLanguageStore`.
 * Supports both `translate(key, fallback)` and `translate(key, params, fallback)`.
 */
export function translate(
  key: string,
  paramsOrFallback?: Record<string, string | number> | string,
  fallback?: string,
): string {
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
