import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { useTheme, THEME_STORAGE_KEY } from '../useTheme';

describe('useTheme (3 temas dark: tracen / midnight / obsidian)', () => {
  let container;
  let root;
  let latest;

  function Harness() {
    latest = useTheme();
    return null;
  }

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.themeMode;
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

  it('inicia em tracen por padrão e mantém html.dark sempre ativo', () => {
    act(() => {
      root.render(React.createElement(Harness));
    });

    expect(latest.themeMode).toBe('tracen');
    expect(latest.isDarkMode).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('tracen');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('tracen');
  });

  it('migra valores legados (light / system / dark) para tracen e preserva temas dark salvos', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');

    act(() => {
      root.render(React.createElement(Harness));
    });

    expect(latest.themeMode).toBe('tracen');
    expect(latest.isDarkMode).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('tracen');

    act(() => {
      latest.setThemeMode('midnight');
    });
    expect(latest.themeMode).toBe('midnight');
    expect(document.documentElement.dataset.theme).toBe('midnight');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('midnight');
  });

  it('alterna tracen -> midnight -> obsidian -> abyss -> tracen mantendo modo dark', () => {
    act(() => {
      root.render(React.createElement(Harness));
    });

    expect(latest.themeMode).toBe('tracen');

    act(() => {
      latest.cycleTheme();
    });
    expect(latest.themeMode).toBe('midnight');
    expect(latest.isDarkMode).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('midnight');

    act(() => {
      latest.cycleTheme();
    });
    expect(latest.themeMode).toBe('obsidian');
    expect(latest.isDarkMode).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('obsidian');

    act(() => {
      latest.cycleTheme();
    });
    expect(latest.themeMode).toBe('abyss');
    expect(latest.isDarkMode).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('abyss');

    act(() => {
      latest.cycleTheme();
    });
    expect(latest.themeMode).toBe('tracen');
    expect(document.documentElement.dataset.theme).toBe('tracen');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
