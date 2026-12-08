// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';

import { GameRepository } from '../../engine/GameRepository';
import { RecommendationEngine } from '../../engine/RecommendationEngine';
import ArenaTab from '../ArenaTab';
import InventoryTab from '../InventoryTab';
import SectionDrawer from '../SectionDrawer';
import ScenarioGuideTab from '../ScenarioGuideTab';
import InfoTab from '../InfoTab';
import { SakuraPetals } from '../ui/SakuraPetals';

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

function getAccessibleName(el) {
  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const labelEl = document.getElementById(labelledBy);
    if (labelEl?.textContent?.trim()) return labelEl.textContent.trim();
  }
  if (el.id) {
    const htmlLabel = document.querySelector(`label[for="${el.id}"]`);
    if (htmlLabel?.textContent?.trim()) return htmlLabel.textContent.trim();
  }
  return '';
}

describe('Fase 3 — Acessibilidade (A5, ARIA, labels e reduced motion)', () => {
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

  it('A5: nenhum <select> fica aninhado dentro de <button> ou [role="button"] no ArenaTab', () => {
    const ownedUmas = repo.getAllUmas().slice(0, 6).map((u) => ({
      umaId: u.id,
      starUnlock: u.baseRarity || 3,
      potentialLevel: 3,
    }));
    const ownedCards = repo.getAllSupportCards().slice(0, 12).map((c) => ({
      cardId: c.id,
      uncapLevel: 2,
      cardLevel: 40,
    }));
    const arenaTeam = engine.optimizeTeamTrials(
      { ownedUmas, ownedCards, ownedParents: [] },
      'scenario_grandmasters',
      {}
    );

    const { container, unmount } = mount(
      <ArenaTab
        repo={repo}
        engine={engine}
        ownedUmas={ownedUmas}
        ownedCards={ownedCards}
        allScenarios={repo.getAllScenarios()}
        arenaScenarioId="scenario_grandmasters"
        setArenaScenarioId={() => {}}
        arenaSubTab="lineup"
        setArenaSubTab={() => {}}
        arenaSelectedUmaId={null}
        setArenaSelectedUmaId={() => {}}
        arenaSkillDivFilter="ALL"
        setArenaSkillDivFilter={() => {}}
        arenaMetaDivKey={null}
        setArenaMetaDivKey={() => {}}
        arenaStyleOverrides={{}}
        arenaTeam={arenaTeam}
        arenaDetailRef={{ current: null }}
        handleSetArenaUmaStyle={() => {}}
        handleApplyAllArenaStyles={() => {}}
        runArenaOptimization={() => {}}
        setBuildParams={() => {}}
        setSelectedDeckIndex={() => {}}
        setActiveTab={() => {}}
      />
    );

    const selects = Array.from(container.querySelectorAll('select'));
    expect(selects.length).toBeGreaterThan(1);
    for (const sel of selects) {
      expect(sel.closest('button, [role="button"]')).toBeNull();
      expect(getAccessibleName(sel).length).toBeGreaterThan(0);
    }
    unmount();
  });

  it('InventoryTab expõe aria-label nos botões +, aria-expanded nas bandejas, role="checkbox" e labels nos selects', () => {
    const ownedUmas = repo.getAllUmas().slice(0, 2).map((u) => ({
      umaId: u.id,
      starUnlock: u.baseRarity || 3,
      potentialLevel: 3,
    }));
    const ownedCards = repo.getAllSupportCards().slice(0, 2).map((c) => ({
      cardId: c.id,
      uncapLevel: 4,
      cardLevel: 50,
    }));
    const ownedParents = [
      {
        id: 'parent_1',
        umaId: ownedUmas[0].umaId,
        source: 'owned',
        blueStat: 'Speed',
        blueStars: 3,
        pinkAptitude: 'Mile',
        pinkStars: 2,
        uniqueStars: 3,
        whiteSparks: [],
        grandparents: [],
      },
    ];

    const { container, unmount } = mount(
      <InventoryTab
        repo={repo}
        engine={engine}
        ownedUmas={ownedUmas}
        ownedCards={ownedCards}
        ownedParents={ownedParents}
        filteredOwnedUmas={ownedUmas}
        filteredOwnedCards={ownedCards}
        filteredOwnedParents={ownedParents}
        normalizedUmaSearch=""
        normalizedCardSearch=""
        normalizedParentSearch=""
        inventoryUmaSearch=""
        setInventoryUmaSearch={() => {}}
        inventoryUmaStarFilter="ALL"
        setInventoryUmaStarFilter={() => {}}
        inventoryCardSearch=""
        setInventoryCardSearch={() => {}}
        inventoryCardRarityFilter="ALL"
        setInventoryCardRarityFilter={() => {}}
        inventoryCardTypeFilter="ALL"
        setInventoryCardTypeFilter={() => {}}
        inventoryParentSearch=""
        setInventoryParentSearch={() => {}}
        inventoryParentBlueFilter="ALL"
        setInventoryParentBlueFilter={() => {}}
        inventoryParentSourceFilter="ALL"
        setInventoryParentSourceFilter={() => {}}
        isUmasTrayOpen={true}
        setIsUmasTrayOpen={() => {}}
        umasTrayCompact={false}
        setUmasTrayCompact={() => {}}
        isCardsTrayOpen={true}
        setIsCardsTrayOpen={() => {}}
        cardsTrayCompact={false}
        setCardsTrayCompact={() => {}}
        isParentsTrayOpen={true}
        setIsParentsTrayOpen={() => {}}
        parentsTrayCompact={false}
        setParentsTrayCompact={() => {}}
        selectedDeleteUmaIds={[ownedUmas[0].umaId]}
        setSelectedDeleteUmaIds={() => {}}
        selectedDeleteCardIds={[]}
        setSelectedDeleteCardIds={() => {}}
        selectedDeleteParentIds={[]}
        setSelectedDeleteParentIds={() => {}}
        selectedUmaSet={new Set([ownedUmas[0].umaId])}
        selectedCardSet={new Set()}
        selectedParentSet={new Set()}
        toggleDeleteUmaSelection={() => {}}
        toggleDeleteCardSelection={() => {}}
        toggleDeleteParentSelection={() => {}}
        handleBulkDeleteUmas={() => {}}
        handleBulkDeleteCards={() => {}}
        handleBulkDeleteParents={() => {}}
        handleRemoveUma={() => {}}
        handleRemoveCard={() => {}}
        handleRemoveParent={() => {}}
        setEditingUma={() => {}}
        openEditCardModal={() => {}}
        openBulkEditCardsModal={() => {}}
        openAddModal={() => {}}
        openAddParentModal={() => {}}
        openEditParentModal={() => {}}
        openTransferModal={() => {}}
        openClearInventoryModal={() => {}}
        handleSelectBuildUma={() => {}}
        setActiveTab={() => {}}
        onOpenScenarioGuide={() => {}}
      />
    );

    expect(container.querySelector('button[aria-label="Adicionar Umas"]')).not.toBeNull();
    expect(container.querySelector('button[aria-label="Adicionar Cartas"]')).not.toBeNull();
    expect(container.querySelector('button[aria-label="Adicionar Parentes"]')).not.toBeNull();

    const checkboxes = Array.from(container.querySelectorAll('[role="checkbox"]'));
    expect(checkboxes.length).toBeGreaterThanOrEqual(5);
    expect(checkboxes[0].getAttribute('aria-checked')).toBe('true');
    expect(checkboxes[1].getAttribute('aria-checked')).toBe('false');

    const selects = Array.from(container.querySelectorAll('select'));
    expect(selects.length).toBeGreaterThan(0);
    for (const sel of selects) {
      expect(getAccessibleName(sel).length).toBeGreaterThan(0);
    }

    const expandedButtons = container.querySelectorAll('button[aria-expanded="true"]');
    expect(expandedButtons.length).toBeGreaterThanOrEqual(6);
    unmount();
  });

  it('SectionDrawer expõe aria-expanded e aria-label contextual no botão Abrir/Recolher', () => {
    const { container, unmount } = mount(
      <SectionDrawer title="Status Base & Aptidões" defaultOpen={false}>
        <div>Conteúdo</div>
      </SectionDrawer>
    );

    const toggleBtn = container.querySelector('button[aria-label="Abrir Status Base & Aptidões"]');
    expect(toggleBtn).not.toBeNull();
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');

    act(() => {
      toggleBtn.click();
    });

    const collapseBtn = container.querySelector(
      'button[aria-label="Recolher Status Base & Aptidões"]'
    );
    expect(collapseBtn).not.toBeNull();
    expect(collapseBtn.getAttribute('aria-expanded')).toBe('true');
    unmount();
  });

  it('ScenarioGuideTab e InfoTab usam aria-pressed e aria-labels contextuais', () => {
    const { container: scnContainer, unmount: unmountScn } = mount(
      <ScenarioGuideTab
        repo={repo}
        allScenarios={repo.getAllScenarios()}
        allMasterCards={repo.getAllSupportCards()}
        ownedCards={[]}
        selectedScenarioId="scenario_grandmasters"
        setSelectedScenarioId={() => {}}
        setBuildParams={() => {}}
        setSelectedDeckIndex={() => {}}
        setActiveTab={() => {}}
        onInspectCardInCompare={() => {}}
      />
    );

    const scenarioBtns = Array.from(scnContainer.querySelectorAll('button[data-scenario]'));
    expect(scenarioBtns.length).toBe(5);
    expect(scenarioBtns.filter((b) => b.getAttribute('aria-pressed') === 'true').length).toBe(1);
    unmountScn();

    const { container: infoContainer, unmount: unmountInfo } = mount(
      <InfoTab
        dbMeta={{}}
        allMasterUmas={repo.getAllUmas()}
        allMasterCards={repo.getAllSupportCards()}
        allScenarios={repo.getAllScenarios()}
        ownedUmas={[]}
        ownedCards={[]}
        ownedParents={[]}
        isSyncing={false}
        handleSyncRemote={() => {}}
        setActiveTab={() => {}}
      />
    );

    const siteLinks = Array.from(infoContainer.querySelectorAll('a[aria-label^="Acessar site "]'));
    expect(siteLinks.length).toBeGreaterThan(0);
    const tabBtns = Array.from(infoContainer.querySelectorAll('button[aria-label^="Abrir aba "]'));
    expect(tabBtns.length).toBeGreaterThan(0);
    unmountInfo();
  });

  it('SakuraPetals respeita prefers-reduced-motion com motion-reduce:hidden e aria-hidden', () => {
    const { container, unmount } = mount(<SakuraPetals />);
    const el = container.firstElementChild;
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.className).toContain('motion-reduce:hidden');
    unmount();
  });
});
