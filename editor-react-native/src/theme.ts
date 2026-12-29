import type { EditorTheme } from './types';

export const LIGHT_THEME: EditorTheme = {
  background: '#ffffff',
  surface: '#f8fafc',
  border: '#e5e7eb',
  text: '#111827',
  primary: '#2563eb',
  primaryText: '#ffffff',
  secondary: '#64748b',
  accent: '#3b82f6',
  error: '#ef4444',
  success: '#16a34a',
  warning: '#d97706',
};

export const DARK_THEME: EditorTheme = {
  background: '#0f172a',
  surface: '#1e293b',
  border: '#334155',
  text: '#f1f5f9',
  primary: '#3b82f6',
  primaryText: '#ffffff',
  secondary: '#94a3b8',
  accent: '#60a5fa',
  error: '#f87171',
  success: '#4ade80',
  warning: '#fbbf24',
};

export function resolveTheme(
  isDark: boolean,
  overrides?: Partial<EditorTheme>,
): EditorTheme {
  const base = isDark ? DARK_THEME : LIGHT_THEME;
  return {
    ...base,
    ...overrides,
  };
}
