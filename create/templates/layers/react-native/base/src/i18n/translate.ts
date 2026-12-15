import i18n from "i18next";
import { TxKeyPath, TranslationParams } from "./types";

/**
 * Synchronous non-hook translation helper for use outside React components
 * (e.g. Alerts, Toasts, Zod validation schemas, Notification titles).
 */
export function translate(
  key: TxKeyPath,
  params?: TranslationParams,
  fallback?: string
): string {
  if (!key) return fallback || "";
  return i18n.t(key, { ...params, defaultValue: fallback });
}

