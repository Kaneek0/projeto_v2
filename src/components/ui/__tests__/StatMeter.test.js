// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, afterEach } from 'vitest';
import { StatMeter, computeSegments } from '../StatMeter.jsx';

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

function renderMeter(props) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(React.createElement(StatMeter, props));
  });
  return container;
}

describe('computeSegments', () => {
  it('retorna cinco zeros quando o valor é 0', () => {
    expect(computeSegments(0, 1500)).toEqual([0, 0, 0, 0, 0]);
  });

  it('preenche segmentos completos e fração parcial para 43% do cap', () => {
    const segs = computeSegments(645, 1500);
    expect(segs).toHaveLength(5);
    expect(segs[0]).toBe(1);
    expect(segs[1]).toBe(1);
    expect(segs[2]).toBeCloseTo(0.15, 5);
    expect(segs[3]).toBe(0);
    expect(segs[4]).toBe(0);
  });

  it('preenche todos os segmentos em 100% do cap', () => {
    expect(computeSegments(1500, 1500)).toEqual([1, 1, 1, 1, 1]);
  });

  it('satura em 1 quando o valor ultrapassa o cap', () => {
    expect(computeSegments(2200, 1500)).toEqual([1, 1, 1, 1, 1]);
  });

  it('retorna zeros quando o cap é inválido ou negativo', () => {
    expect(computeSegments(800, 0)).toEqual([0, 0, 0, 0, 0]);
    expect(computeSegments(800, -100)).toEqual([0, 0, 0, 0, 0]);
    expect(computeSegments(800, Number.NaN)).toEqual([0, 0, 0, 0, 0]);
    expect(computeSegments(800, null)).toEqual([0, 0, 0, 0, 0]);
  });

  it('suporta contagem customizada de segmentos', () => {
    expect(computeSegments(500, 1000, 4)).toEqual([1, 1, 0, 0]);
  });
});

describe('StatMeter', () => {
  it('renderiza role=meter com atributos ARIA, 5 segmentos e legenda percentual', () => {
    const el = renderMeter({ label: 'STA', type: 'Stamina', value: 645, cap: 1500 });
    const meter = el.querySelector('[role="meter"]');
    expect(meter).not.toBeNull();
    expect(meter.getAttribute('aria-valuenow')).toBe('645');
    expect(meter.getAttribute('aria-valuemin')).toBe('0');
    expect(meter.getAttribute('aria-valuemax')).toBe('1500');
    expect(meter.getAttribute('aria-label')).toBe('Meta de Stamina: 645 de 1500');
    expect(meter.children).toHaveLength(5);
    expect(el.textContent).toContain('645');
    expect(el.textContent).toContain('43% de 1500');
    expect(el.textContent).not.toContain('no limite');
  });

  it('exibe legenda de limite e selo "no limite" quando value >= cap', () => {
    const el = renderMeter({ label: 'SPD', type: 'Speed', value: 1500, cap: 1500 });
    const meter = el.querySelector('[role="meter"]');
    expect(meter.getAttribute('aria-label')).toBe('Meta de Speed: 1500 de 1500');
    expect(el.textContent).toContain('limite 1500');
    expect(el.textContent).toContain('no limite');
  });

  it('usa cap padrão 1500 quando não informado e mapeia Wisdom para Wit (stat-wit)', () => {
    const el = renderMeter({ label: 'WIT', type: 'Wisdom', value: 1100 });
    const meter = el.querySelector('[role="meter"]');
    expect(meter.getAttribute('aria-valuemax')).toBe('1500');
    expect(meter.getAttribute('aria-label')).toBe('Meta de Wit: 1100 de 1500');
    expect(el.innerHTML).toContain('text-stat-wit-text');
    expect(el.innerHTML).toContain('bg-stat-wit-text');
  });
});
