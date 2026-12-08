// @vitest-environment jsdom
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { ChoiceGroup } from '../ChoiceGroup.jsx';
import { getChoiceAptitudeBadgeClass, getNextChoiceIndex } from '../uiConfig.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container = null;
let root = null;

afterEach(() => {
  if (root) {
    act(() => {
      root.unmount();
    });
    root = null;
  }
  if (container) {
    container.remove();
    container = null;
  }
});

const SAMPLE_OPTIONS = [
  { value: 'Sprint', label: 'Sprint', grade: 'D', recommended: false },
  { value: 'Mile', label: 'Mile', grade: 'A', recommended: true },
  { value: 'Medium', label: 'Medium', grade: 'B', recommended: false },
  { value: 'Long', label: 'Long', grade: 'G', recommended: false },
];

function renderChoiceGroup(props) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(React.createElement(ChoiceGroup, props));
  });
  return container;
}

describe('getNextChoiceIndex', () => {
  it('navega com setas fazendo wrap-around e suporta Home/End', () => {
    expect(getNextChoiceIndex(0, 'ArrowRight', 4)).toBe(1);
    expect(getNextChoiceIndex(3, 'ArrowRight', 4)).toBe(0);
    expect(getNextChoiceIndex(1, 'ArrowDown', 4)).toBe(2);
    expect(getNextChoiceIndex(0, 'ArrowLeft', 4)).toBe(3);
    expect(getNextChoiceIndex(2, 'ArrowUp', 4)).toBe(1);
    expect(getNextChoiceIndex(2, 'Home', 4)).toBe(0);
    expect(getNextChoiceIndex(0, 'End', 4)).toBe(3);
    expect(getNextChoiceIndex(1, 'Enter', 4)).toBe(-1);
  });
});

describe('getChoiceAptitudeBadgeClass', () => {
  it('classifica em 3 níveis quando não selecionado e usa turf-on/ink quando selecionado', () => {
    expect(getChoiceAptitudeBadgeClass('S', false)).toContain('bg-turf-bg');
    expect(getChoiceAptitudeBadgeClass('A', false)).toContain('bg-turf-bg');
    expect(getChoiceAptitudeBadgeClass('B', false)).toContain('border-line-strong');
    expect(getChoiceAptitudeBadgeClass('C', false)).toContain('border-line-strong');
    expect(getChoiceAptitudeBadgeClass('D', false)).toContain('text-ink-muted');
    expect(getChoiceAptitudeBadgeClass('G', false)).toContain('text-ink-muted');
    expect(getChoiceAptitudeBadgeClass('', false)).toContain('text-ink-muted');
    expect(getChoiceAptitudeBadgeClass('A', true)).toBe('bg-turf-on border-turf-on text-ink');
  });
});

describe('ChoiceGroup', () => {
  it('renderiza radiogroup com aria-labelledby, aria-checked, roving tabIndex e marcador melhor fit', () => {
    const onChange = vi.fn();
    const el = renderChoiceGroup({
      label: 'Distância Alvo',
      options: SAMPLE_OPTIONS,
      value: 'Mile',
      onChange,
    });

    const group = el.querySelector('[role="radiogroup"]');
    expect(group).not.toBeNull();
    const labelledBy = group.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy)?.textContent).toBe('Distância Alvo');

    const radios = Array.from(el.querySelectorAll('[role="radio"]'));
    expect(radios).toHaveLength(4);
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual([
      'false',
      'true',
      'false',
      'false',
    ]);
    expect(radios.map((r) => r.tabIndex)).toEqual([-1, 0, -1, -1]);
    expect(radios[1].textContent).toContain('★');
    expect(radios[1].querySelector('.sr-only')?.textContent).toBe('melhor fit');
  });

  it('seleciona ao clicar e atualiza via setas, Home e End com foco móvel', () => {
    const onSpy = vi.fn();
    function Harness() {
      const [val, setVal] = useState('Mile');
      return React.createElement(ChoiceGroup, {
        label: 'Distância Alvo',
        options: SAMPLE_OPTIONS,
        value: val,
        onChange: (next) => {
          onSpy(next);
          setVal(next);
        },
      });
    }

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root.render(React.createElement(Harness));
    });

    const getRadios = () => Array.from(container.querySelectorAll('[role="radio"]'));

    act(() => {
      getRadios()[2].click();
    });
    expect(onSpy).toHaveBeenLastCalledWith('Medium');
    expect(getRadios()[2].getAttribute('aria-checked')).toBe('true');

    act(() => {
      getRadios()[2].dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
      );
    });
    expect(onSpy).toHaveBeenLastCalledWith('Long');
    expect(getRadios()[3].getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(getRadios()[3]);

    act(() => {
      getRadios()[3].dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true })
      );
    });
    expect(onSpy).toHaveBeenLastCalledWith('Sprint');
    expect(getRadios()[0].getAttribute('aria-checked')).toBe('true');

    act(() => {
      getRadios()[0].dispatchEvent(
        new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true })
      );
    });
    expect(onSpy).toHaveBeenLastCalledWith('Long');
    expect(getRadios()[3].getAttribute('aria-checked')).toBe('true');

    act(() => {
      getRadios()[3].dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })
      );
    });
    expect(onSpy).toHaveBeenLastCalledWith('Medium');
    expect(getRadios()[2].getAttribute('aria-checked')).toBe('true');
  });
});
