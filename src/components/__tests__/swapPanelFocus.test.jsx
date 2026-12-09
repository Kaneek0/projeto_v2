// @vitest-environment jsdom
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';

import { GameRepository } from '../../engine/GameRepository';
import { RecommendationEngine } from '../../engine/RecommendationEngine';
import BuildDeckWorkspace from '../build/BuildDeckWorkspace';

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

function SwapWorkspaceHarness({ repo, engine, onSwapSpy }) {
  const uma = repo.getAllUmas()[0];
  const allCards = repo.getAllSupportCards();
  const ownedCards = allCards.slice(0, 10).map((c) => ({
    cardId: c.id,
    uncapLevel: 4,
    cardLevel: 50,
  }));

  const buildParams = {
    scenarioId: 'scenario_grandmasters',
    surface: 'Turf',
    distance: 'Mile',
    style: 'FrontRunner',
    goalMode: 'career',
  };

  const activeScenario = repo.getScenario(buildParams.scenarioId);
  const activeBuildBundle = engine.generateBestDecks(
    { ownedUmas: [{ umaId: uma.id, starUnlock: 4, potentialLevel: 5 }], ownedCards, ownedParents: [] },
    uma.id,
    buildParams.scenarioId,
    buildParams.distance,
    buildParams.style,
    buildParams.surface,
    buildParams.goalMode
  );

  const decks = activeBuildBundle?.decks || [];
  const [selectedDeckIndex, setSelectedDeckIndex] = useState(0);
  const [expandedSwapSlot, setExpandedSwapSlot] = useState(null);
  const [slotOverrides, setSlotOverrides] = useState({});

  const activeDeck = decks[selectedDeckIndex] || decks[0];
  const displayedDeck = (activeDeck?.recommendedDeck || []).map((origItem, idx) => {
    const overrideAlt = slotOverrides[idx];
    const baseItem = overrideAlt
      ? {
          ...origItem,
          ...overrideAlt,
          isRental: origItem.isRental,
          isSwapped: true,
          originalCardId: origItem.cardId,
          originalTrainingScore: origItem.trainingScore,
          alternatives: origItem.alternatives || [],
        }
      : origItem;
    return { ...baseItem, sourceIndex: idx };
  });

  const ownedDisplayedCards = displayedDeck.filter((c) => !c.isRental);
  const rentalDisplayedCard = displayedDeck.find((c) => c.isRental) || null;
  const sixDeckSlots = [
    ...Array.from({ length: 5 }, (_, slotIdx) => {
      const card = ownedDisplayedCards[slotIdx];
      return card
        ? { ...card, bayNumber: slotIdx + 1, isEmpty: false }
        : { isEmpty: true, isRental: false, bayNumber: slotIdx + 1 };
    }),
    rentalDisplayedCard
      ? { ...rentalDisplayedCard, bayNumber: 6, isEmpty: false }
      : { isEmpty: true, isRental: true, bayNumber: 6 },
  ];

  const displayedTotalTraining = displayedDeck.reduce((acc, c) => acc + (c.trainingScore || 0), 0);
  const displayedTotalSynergy = displayedDeck.reduce((acc, c) => acc + (c.synergyScore || 0), 0);
  const displayedDeckScore = Math.round(displayedTotalTraining + displayedTotalSynergy * 0.9);

  return (
    <BuildDeckWorkspace
      repo={repo}
      buildParams={buildParams}
      targetMaster={uma}
      activeScenario={activeScenario}
      activeBuildBundle={activeBuildBundle}
      decks={decks}
      activeDeck={activeDeck}
      selectedDeckIndex={selectedDeckIndex}
      setSelectedDeckIndex={setSelectedDeckIndex}
      sixDeckSlots={sixDeckSlots}
      displayedTotalTraining={displayedTotalTraining}
      displayedTotalSynergy={displayedTotalSynergy}
      displayedDeckScore={displayedDeckScore}
      hasSlotOverrides={Object.keys(slotOverrides).length > 0}
      activeDeckCardIdSet={new Set(displayedDeck.map((c) => c.cardId))}
      expandedSwapSlot={expandedSwapSlot}
      setExpandedSwapSlot={setExpandedSwapSlot}
      handleSwapSlotCard={(slotIndex, altCard) => {
        onSwapSpy?.(slotIndex, altCard);
        setSlotOverrides((prev) => ({ ...prev, [slotIndex]: altCard }));
        setExpandedSwapSlot(null);
      }}
      handleResetSlotCard={(slotIndex) => {
        setSlotOverrides((prev) => {
          const next = { ...prev };
          delete next[slotIndex];
          return next;
        });
      }}
      handleResetAllSlots={() => {
        setSlotOverrides({});
        setExpandedSwapSlot(null);
      }}
      metaReferenceDeck={null}
    />
  );
}

describe('Painel de troca — teclado, foco e nomes sem duplicação', () => {
  let repo;
  let engine;

  beforeAll(async () => {
    repo = new GameRepository();
    await repo.init();
    engine = new RecommendationEngine(repo);
  });

  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('move foco para o título ao abrir, fecha com Esc com foco no botão Trocar ou dentro do painel e devolve foco ao botão', () => {
    const onSwapSpy = vi.fn();
    const { container, unmount } = mount(
      <SwapWorkspaceHarness repo={repo} engine={engine} onSwapSpy={onSwapSpy} />
    );

    const swapButtons = Array.from(
      container.querySelectorAll('button[aria-label*="troca de carta"]')
    );
    expect(swapButtons.length).toBeGreaterThan(0);

    const triggerBtn = swapButtons[0];
    expect(triggerBtn.getAttribute('aria-controls')).toBeNull();
    expect(triggerBtn.getAttribute('aria-expanded')).toBe('false');

    // 1. Abrir painel -> foco vai para o título (tabIndex=-1) e aria-controls aponta para swap-panel
    act(() => {
      triggerBtn.click();
    });

    const panel = container.querySelector('#swap-panel');
    expect(panel).not.toBeNull();
    expect(triggerBtn.getAttribute('aria-controls')).toBe('swap-panel');
    expect(triggerBtn.getAttribute('aria-expanded')).toBe('true');

    const panelTitle = panel.querySelector('h4');
    expect(panelTitle).not.toBeNull();
    expect(panelTitle.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(panelTitle);

    // 2. Pressionar Esc com foco no botão "Trocar" fecha e mantém/devolve o foco ao botão
    act(() => {
      triggerBtn.focus();
    });
    expect(document.activeElement).toBe(triggerBtn);

    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    expect(container.querySelector('#swap-panel')).toBeNull();
    expect(triggerBtn.getAttribute('aria-controls')).toBeNull();
    expect(triggerBtn.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(triggerBtn);

    // 3. Reabrir, focar botão interno do painel e pressionar Esc -> fecha e devolve foco ao botão "Trocar"
    act(() => {
      triggerBtn.click();
    });
    const reopenedPanel = container.querySelector('#swap-panel');
    expect(reopenedPanel).not.toBeNull();

    const closeBtn = reopenedPanel.querySelector('button[aria-label="Fechar painel de troca"]');
    expect(closeBtn).not.toBeNull();

    act(() => {
      closeBtn.focus();
    });
    expect(document.activeElement).toBe(closeBtn);

    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    expect(container.querySelector('#swap-panel')).toBeNull();
    expect(triggerBtn.getAttribute('aria-controls')).toBeNull();
    expect(document.activeElement).toBe(triggerBtn);

    // 4. Fechar clicando no botão ícone "Fechar painel de troca" devolve o foco ao botão "Trocar"
    act(() => {
      triggerBtn.click();
    });
    const closeBtn2 = container.querySelector('button[aria-label="Fechar painel de troca"]');
    act(() => {
      closeBtn2.click();
    });
    expect(container.querySelector('#swap-panel')).toBeNull();
    expect(document.activeElement).toBe(triggerBtn);

    // 5. Verificar ausência de raridade duplicada "(SSR) (SSR)" / "(SR) (SR)" e devolução de foco ao clicar "Usar"
    act(() => {
      triggerBtn.click();
    });
    const panelForUse = container.querySelector('#swap-panel');
    const altTitleEls = Array.from(panelForUse.querySelectorAll('[title]')).filter((el) =>
      el.className.includes('line-clamp-2')
    );
    expect(altTitleEls.length).toBeGreaterThan(0);
    for (const el of altTitleEls) {
      expect(el.textContent).not.toMatch(/\((?:SSR|SR|R)\)\s*\((?:SSR|SR|R)\)/);
      expect(el.getAttribute('title')).not.toMatch(/\((?:SSR|SR|R)\)\s*\((?:SSR|SR|R)\)/);
    }

    const useBtn = Array.from(panelForUse.querySelectorAll('button')).find(
      (b) => (b.textContent || '').trim() === 'Usar'
    );
    expect(useBtn).toBeDefined();

    act(() => {
      useBtn.click();
    });

    expect(onSwapSpy).toHaveBeenCalledTimes(1);
    expect(container.querySelector('#swap-panel')).toBeNull();
    expect(triggerBtn.getAttribute('aria-controls')).toBeNull();
    expect(document.activeElement).toBe(triggerBtn);

    unmount();
  });
});
