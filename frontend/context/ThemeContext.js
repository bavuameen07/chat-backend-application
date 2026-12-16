'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'chit-chat-theme';
const ThemeContext = createContext(null);

export const THEME_OPTIONS = [
  { value: 'light', label: 'Light', icon: 'light_mode' },
  { value: 'dark', label: 'Dark', icon: 'dark_mode' },
  { value: 'system', label: 'System', icon: 'desktop_windows' },
];

function getSystemTheme() {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolveTheme(preference) {
  return preference === 'system' ? getSystemTheme() : preference;
}

export function applyTheme(preference) {
  if (typeof document === 'undefined') return 'light';
  const resolved = resolveTheme(preference);
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  return resolved;
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState('light');
  const [resolved, setResolved] = useState('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    const next = stored === 'dark' || stored === 'light' || stored === 'system' ? stored : 'light';
    setPreference(next);
    setResolved(applyTheme(next));
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    setResolved(applyTheme(preference));
    if (preference === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = () => setResolved(applyTheme('system'));
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    }
  }, [preference, mounted]);

  const setTheme = useCallback((next) => {
    const value = next === 'dark' || next === 'system' ? next : 'light';
    localStorage.setItem(STORAGE_KEY, value);
    setPreference(value);
    setResolved(applyTheme(value));
  }, []);

  const value = useMemo(() => ({ preference, resolved, setTheme, mounted }), [preference, resolved, setTheme, mounted]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
