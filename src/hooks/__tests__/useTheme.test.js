import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { useTheme, THEME_STORAGE_KEY } from '../useTheme';

function createMatchMediaMock(initialMatches = false) {
  let matches = initialMatches;
  const listeners = new Set();

  const mql = {
    media: '(prefers-color-scheme: dark)',
    get matches() {
      return matches;
    },
    addEventListener(type, fn) {
      if (type === 'change') listeners.add(fn);
    },
    removeEventListener(type, fn) {
      if (type === 'change') listeners.delete(fn);
    },
    dispatch(nextMatches) {
      matches = nextMatches;
      for (const fn of listeners) {
        fn({ matches: nextMatches, media: mql.media });
      }
    },
  };

  return mql;
}

describe('useTheme (3 estados: system / light / dark)', () => {
  let container;
  let root;
  let latest;
  let mql;

  function Harness() {
    latest = useTheme();
    return null;
  }

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    delete document.documentElement.dataset.themeMode;
    mql = createMatchMediaMock(false);
    window.matchMedia = () => mql;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    latest = null;
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('inicia em system quando umaoptima_theme está ausente e reage ao prefers-color-scheme', () => {
    mql = createMatchMediaMock(true);
    window.matchMedia = () => mql;

    act(() => {
      root.render(React.createElement(Harness));
    });

    expect(latest.themeMode).toBe('system');
    expect(latest.isDarkMode).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    act(() => {
      mql.dispatch(false);
    });
    expect(latest.isDarkMode).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('mantém compatibilidade com dark e light já salvos em umaoptima_theme', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    act(() => {
      root.render(React.createElement(Harness));
    });

    expect(latest.themeMode).toBe('dark');
    expect(latest.isDarkMode).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // Mudanças do sistema não sobrescrevem escolha explícita
    act(() => {
      mql.dispatch(false);
    });
    expect(latest.themeMode).toBe('dark');
    expect(latest.isDarkMode).toBe(true);
  });

  it('alterna system -> light -> dark -> system removendo a chave ao voltar para system', () => {
    act(() => {
      root.render(React.createElement(Harness));
    });

    expect(latest.themeMode).toBe('system');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    act(() => {
      latest.cycleTheme();
    });
    expect(latest.themeMode).toBe('light');
    expect(latest.isDarkMode).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    act(() => {
      latest.cycleTheme();
    });
    expect(latest.themeMode).toBe('dark');
    expect(latest.isDarkMode).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    act(() => {
      latest.cycleTheme();
    });
    expect(latest.themeMode).toBe('system');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(latest.isDarkMode).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
