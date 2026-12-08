import { useState, useEffect, useCallback } from 'react';

export const THEME_STORAGE_KEY = 'umaoptima_theme';
export const THEME_MODES = ['system', 'light', 'dark'];

function normalizeThemeMode(value) {
  if (value === 'dark' || value === 'light') return value;
  return 'system';
}

function readSavedThemeMode() {
  try {
    return normalizeThemeMode(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'system';
  }
}

function readSystemPrefersDark() {
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
  } catch {
    // matchMedia indisponível
  }
  return false;
}

export function useTheme() {
  const [themeMode, setThemeModeState] = useState(readSavedThemeMode);
  const [systemPrefersDark, setSystemPrefersDark] = useState(readSystemPrefersDark);

  const isDarkMode = themeMode === 'system' ? systemPrefersDark : themeMode === 'dark';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDarkMode);
    root.dataset.themeMode = themeMode;
    try {
      if (themeMode === 'system') {
        localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, themeMode);
      }
    } catch {
      // armazenamento indisponível
    }
  }, [themeMode, isDarkMode]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event) => setSystemPrefersDark(Boolean(event.matches));

    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    }
    if (typeof media.addListener === 'function') {
      media.addListener(onChange);
      return () => media.removeListener(onChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const syncFromStorage = () => {
      setThemeModeState(readSavedThemeMode());
      setSystemPrefersDark(readSystemPrefersDark());
    };
    window.addEventListener('carotlabs-theme-sync', syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener('carotlabs-theme-sync', syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  const setThemeMode = useCallback((nextMode) => {
    setThemeModeState(normalizeThemeMode(nextMode));
  }, []);

  const cycleTheme = useCallback(() => {
    setThemeModeState((prev) => {
      const idx = THEME_MODES.indexOf(prev);
      return THEME_MODES[(idx + 1) % THEME_MODES.length];
    });
  }, []);

  const setIsDarkMode = useCallback((nextDark) => {
    setThemeModeState(nextDark ? 'dark' : 'light');
  }, []);

  return {
    themeMode,
    setThemeMode,
    cycleTheme,
    isDarkMode,
    setIsDarkMode,
    toggleTheme: cycleTheme,
  };
}
