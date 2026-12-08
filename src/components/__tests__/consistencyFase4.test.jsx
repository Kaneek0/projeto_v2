// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';

import { GameRepository } from '../../engine/GameRepository';
import { RecommendationEngine } from '../../engine/RecommendationEngine';
import { SCENARIO_DECK_RATIOS, formatDeckRatio } from '../../data/deckRatios';
import { SCENARIO_GUIDES_BY_ID } from '../../data/scenarioGuidesData';
import { analyzeCardBestSkills, compareMetaSkills, compareTwoSkills } from '../../engine/SkillRecommender';
import ScenarioGuideTab from '../ScenarioGuideTab';
import CompareCardsPanel from '../compare/CompareCardsPanel';
import MetaSkillsPanel from '../compare/MetaSkillsPanel';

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

describe('Fase 4 — Consistência, copy pt-BR, pluralização e proporções de deck', () => {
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

  it('alinha proporções de deck dos guias com game_master.json via SCENARIO_DECK_RATIOS', () => {
    for (const sc of repo.getAllScenarios()) {
      const canonical = SCENARIO_DECK_RATIOS[sc.id];
      expect(canonical).toBeDefined();
      const shortExpected = formatDeckRatio(sc.recommendedDeckRatios[0].ratios, { separator: ' · ' });
      const longExpected = formatDeckRatio(sc.recommendedDeckRatios[1].ratios, { separator: ' · ' });
      expect(SCENARIO_GUIDES_BY_ID[sc.id].deckAdvice[0].ratio).toContain(shortExpected);
      expect(SCENARIO_GUIDES_BY_ID[sc.id].deckAdvice[1].ratio).toContain(longExpected);
    }
  });

  it('pluraliza corretamente "1 carta Link" para Grandmasters no ScenarioGuideTab', () => {
    const { container, unmount } = mount(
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

    expect(container.textContent).toContain('1 carta Link');
    expect(container.textContent).not.toContain('1 cartas Link');
    unmount();
  });

  it('exibe Power (Geral) quando distância é ALL, Power (Mile) quando Mile e "Pôr em A/B" acentuado', () => {
    const cards = repo.getAllSupportCards();
    const { container, unmount } = mount(
      <CompareCardsPanel
        repo={repo}
        engine={engine}
        analyzeCardBestSkills={analyzeCardBestSkills}
        ownedCards={[]}
        allMasterCards={cards}
        compareCard1={cards[0].id}
        setCompareCard1={() => {}}
        compareCard2={cards[1].id}
        setCompareCard2={() => {}}
        compareDistance="ALL"
        compareStyle="ALL"
        setCompareSkillA={() => {}}
        setCompareMode={() => {}}
        onOpenScenarioGuide={() => {}}
      />
    );

    expect(container.textContent).toContain('Power (Geral)');
    expect(container.textContent).not.toContain('Power (Mile)');
    expect(container.textContent).toContain('Pôr em A');
    expect(container.textContent).toContain('Pôr em B');
    expect(container.textContent).not.toContain('Por em A');
    unmount();

    const { container: mileContainer, unmount: unmountMile } = mount(
      <CompareCardsPanel
        repo={repo}
        engine={engine}
        analyzeCardBestSkills={analyzeCardBestSkills}
        ownedCards={[]}
        allMasterCards={cards}
        compareCard1={cards[0].id}
        setCompareCard1={() => {}}
        compareCard2={cards[1].id}
        setCompareCard2={() => {}}
        compareDistance="Mile"
        compareStyle="ALL"
        setCompareSkillA={() => {}}
        setCompareMode={() => {}}
        onOpenScenarioGuide={() => {}}
      />
    );
    expect(mileContainer.textContent).toContain('Power (Mile)');
    unmountMile();
  });

  it('remove prefixo repetido "Versão Aprimorada (Rosa) de" nos cards do MetaSkillsPanel', () => {
    const { container, unmount } = mount(
      <MetaSkillsPanel
        compareMetaSkills={compareMetaSkills}
        compareTwoSkills={compareTwoSkills}
        ownedCardIdSet={new Set()}
        allMasterCards={repo.getAllSupportCards()}
        compareDistance="ALL"
        compareStyle="ALL"
        metaRarityFilter="EVOLVED"
        setMetaRarityFilter={() => {}}
        metaRoleFilter="ALL"
        setMetaRoleFilter={() => {}}
        metaSkillSearch=""
        setMetaSkillSearch={() => {}}
        compareSkillA="Professor of Curvature"
        setCompareSkillA={() => {}}
        compareSkillB="Tail Held High"
        setCompareSkillB={() => {}}
      />
    );

    expect(container.textContent).toContain('Evolved from');
    expect(container.textContent).toContain('Evolved (Pink)');
    expect(container.textContent).not.toContain('Versão Aprimorada (Rosa) de');
    unmount();
  });
});
