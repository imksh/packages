import en from "./locales/en";

/**
 * Type representing default locale dictionary structure
 */
export type DefaultLocale = typeof en;

/**
 * Utility type to recursively flatten nested JSON objects into dot-separated paths
 * e.g. { common: { save: "Save" } } -> "common.save"
 */
export type RecursiveKeyOf<T> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends object
        ? `${K}.${RecursiveKeyOf<T[K]>}` | K
        : K;
    }[keyof T & string]
  : never;

/**
 * Type-safe translation key path with autocompletion and open fallback for dynamic keys
 */
export type TxKeyPath = RecursiveKeyOf<DefaultLocale> | (string & {});

/**
 * Parameters for interpolation and pluralization
 */
export interface TranslationParams {
  count?: number;
  [key: string]: any;
}

