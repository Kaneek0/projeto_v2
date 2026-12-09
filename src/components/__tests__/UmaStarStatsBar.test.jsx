// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { UmaStarStatsBar } from '../visuals/UmaVisuals';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function mount(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(element);
  });
  return {
    container,
    unmount() {
      act(() => {
        root.unmount();
      });
      container.remove();
    },
  };
}

const SAMPLE_MASTER = {
  id: 'uma_sample_oguri',
  name: 'Oguri Cap',
  baseRarity: 3,
  baseStatsByStar: {
    3: { Speed: 101, Stamina: 66, Power: 106, Guts: 84, Wisdom: 93 },
    4: { Speed: 112, Stamina: 73, Power: 118, Guts: 93, Wisdom: 103 },
  },
  statGains: {
    Speed: 20,
    Stamina: 0,
    Power: 10,
    Guts: 0,
    Wisdom: 0,
  },
};

describe('UmaStarStatsBar', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('renderiza 5 linhas no layout padrão "rows" sem grid-cols-5, com rótulos, valores e bônus', () => {
    const { container, unmount } = mount(
      <UmaStarStatsBar master={SAMPLE_MASTER} starLevel={3} />
    );

    const list = container.querySelector('[role="list"]');
    expect(list).not.toBeNull();
    expect(list.className).not.toContain('grid-cols-5');
    expect(container.querySelector('.grid-cols-5')).toBeNull();

    const items = Array.from(list.querySelectorAll('[role="listitem"]'));
    expect(items).toHaveLength(5);

    const expected = [
      { label: 'SPD', val: '101', bonus: '+20%', aria: 'Velocidade 101, bônus +20%' },
      { label: 'STA', val: '66', bonus: '—', aria: 'Stamina 66, sem bônus' },
      { label: 'PWR', val: '106', bonus: '+10%', aria: 'Força 106, bônus +10%' },
      { label: 'GUTS', val: '84', bonus: '—', aria: 'Garra 84, sem bônus' },
      { label: 'WIT', val: '93', bonus: '—', aria: 'Inteligência 93, sem bônus' },
    ];

    items.forEach((item, idx) => {
      const exp = expected[idx];
      expect(item.getAttribute('aria-label')).toBe(exp.aria);
      expect(item.textContent).toContain(exp.label);
      expect(item.textContent).toContain(exp.val);
      expect(item.textContent).toContain(exp.bonus);

      const barTrack = item.querySelector('div[aria-hidden="true"]');
      expect(barTrack).not.toBeNull();
      const barFill = barTrack.firstElementChild;
      expect(barFill.className).toContain('motion-safe:transition-[width]');
    });

    unmount();
  });

  it('suporta layout="tiles" empilhando ícone acima do rótulo para evitar estouro', () => {
    const { container, unmount } = mount(
      <UmaStarStatsBar master={SAMPLE_MASTER} starLevel={4} layout="tiles" />
    );

    expect(container.firstElementChild.className).toContain('sm:grid-cols-5');
    expect(container.querySelector('.flex-col')).not.toBeNull();
    expect(container.textContent).toContain('112');
    expect(container.textContent).toContain('+20%');
    expect(container.textContent).toContain('—');

    unmount();
  });
});
