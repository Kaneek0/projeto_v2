import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';
import { analyzeUmaForRace } from '../SkillRecommender';
import BuildTab from '../../components/BuildTab';
import { formatUncapLabel } from '../../components/gameVisualHelpers';
import { computeCardVerdictBreakdown } from '../../components/compare/compareStyles';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('Regressão Fase 2 — Bugs de lógica (A1–A4)', () => {
  let repo;
  let engine;

  beforeEach(async () => {
    localStorage.clear();
    repo = new GameRepository();
    await repo.init();
    engine = new RecommendationEngine(repo);
  });

  it('A1: ordena os decks do simulador em ordem decrescente monotônica de deckScore com #1 RECOMENDADO', () => {
    const uma = repo.getUma('uma_100101') || repo.getAllUmas()[0];
    const ownedCards = repo
      .getAllSupportCards()
      .filter((c) => c.rarity === 'SSR')
      .slice(0, 12)
      .map((c) => ({ cardId: c.id, uncapLevel: 4 }));

    const bundle = engine.generateBestDecks(
      { ownedUmas: [{ umaId: uma.id, starUnlock: 3 }], ownedCards, ownedParents: [] },
      uma.id,
      'scenario_grandmasters',
      'Mile',
      'PaceChaser',
      'Turf',
      'career'
    );

    expect(bundle.decks.length).toBeGreaterThan(1);
    expect(bundle.rankingRule).toBeTruthy();
    expect(bundle.decks[0].badge).toBe('RECOMENDADO');
    for (let i = 1; i < bundle.decks.length; i += 1) {
      expect(bundle.decks[i - 1].deckScore).toBeGreaterThanOrEqual(bundle.decks[i].deckScore);
    }
  });

  it('A2: BuildTab renderiza sempre 6 baias (BAIA 1–6) com placeholders vazios quando faltam cartas próprias', () => {
    const uma = repo.getUma('uma_100201') || repo.getAllUmas()[0];
    const twoCards = repo
      .getAllSupportCards()
      .filter((c) => c.name !== uma.name)
      .slice(0, 2)
      .map((c) => ({ cardId: c.id, uncapLevel: 4 }));

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(
        <BuildTab
          repo={repo}
          engine={engine}
          analyzeUmaForRace={analyzeUmaForRace}
          ownedUmas={[{ umaId: uma.id, starUnlock: 3, potentialLevel: 5 }]}
          ownedCards={twoCards}
          ownedParents={[]}
          allMasterUmas={repo.getAllUmas()}
          allScenarios={repo.getAllScenarios()}
          buildParams={{
            umaId: uma.id,
            scenarioId: 'scenario_grandmasters',
            surface: 'Turf',
            distance: 'Mile',
            style: 'FrontRunner',
            sourceMode: 'owned',
            goalMode: 'career',
          }}
          setBuildParams={() => {}}
          buildDetailTab="deck"
          setBuildDetailTab={() => {}}
          selectedDeckIndex={0}
          setSelectedDeckIndex={() => {}}
          skillRoleFilter="ALL"
          setSkillRoleFilter={() => {}}
          handleSelectBuildUma={() => {}}
        />
      );
    });

    const initialText = container.textContent || '';
    for (let b = 1; b <= 6; b += 1) {
      expect(initialText).toContain(`BAIA ${b}`);
      expect(container.querySelector(`[data-testid="deck-slot-empty-${b}"]`)).not.toBeNull();
    }
    expect(container.querySelector('[data-testid="build-deck-bays-grid"]')?.className).toContain(
      'grid-flow-row-dense'
    );

    // Clicar em "Recomendar Melhor Build" preenche as baias com base no inventário
    const autoRecBtn = container.querySelector('[data-testid="btn-auto-recommend-deck"]');
    expect(autoRecBtn).not.toBeNull();
    act(() => {
      autoRecBtn.click();
    });

    const text = container.textContent || '';
    expect(container.querySelector('[data-testid="deck-slot-empty-3"]')).not.toBeNull();

    // Clicar em "Trocar" abre a gaveta em largura total (col-span-full) abaixo da fileira
    const swapBtn = container.querySelector('button[aria-label*="Abrir troca de carta na Baia"]');
    expect(swapBtn).not.toBeNull();
    act(() => {
      swapBtn.click();
    });
    const drawer = container.querySelector('[data-testid^="deck-swap-drawer-"]');
    expect(drawer).not.toBeNull();
    expect(drawer.className).toContain('col-span-full');
    expect(drawer.textContent).toContain('Trocar carta da Baia');
    expect(drawer.textContent).toContain('diferença em relação à carta atual');
    expect(drawer.textContent).toContain('pts vs atual');
    expect(drawer.querySelector('button[aria-label="Fechar painel de troca"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="deck-slot-empty-4"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="deck-slot-empty-5"]')).not.toBeNull();
    expect(text).toContain('EMPRÉSTIMO');

    act(() => root.unmount());
    container.remove();
  });

  it('A3: Team Trials prioriza a categoria de aptidão A (Mile) e não rouba Umas de Mile A para Sprint D/E', () => {
    const mileAUmas = repo
      .getAllUmas()
      .filter(
        (u) =>
          u.surfaceAptitude?.Turf === 'A' &&
          u.distanceAptitude?.Mile === 'A' &&
          ['D', 'E', 'F', 'G'].includes(u.distanceAptitude?.Sprint) &&
          ['D', 'E', 'F', 'G'].includes(u.surfaceAptitude?.Dirt)
      )
      .slice(0, 2);

    expect(mileAUmas).toHaveLength(2);

    const ownedCards = repo
      .getAllSupportCards()
      .slice(0, 8)
      .map((c) => ({ cardId: c.id, uncapLevel: 4 }));

    const result = engine.optimizeTeamTrials(
      {
        ownedUmas: mileAUmas.map((u) => ({ umaId: u.id, starUnlock: 3, potentialLevel: 5 })),
        ownedCards,
        ownedParents: [],
      },
      'scenario_grandmasters'
    );

    expect(result.divisions.turfMile.length).toBe(2);
    expect(result.divisions.turfShort.length).toBe(0);
    expect(result.divisions.dirt.length).toBe(0);
  });

  it('A4: unifica rótulo MLB/LB e reconcilia exatamente o delta ponderado do veredito de cartas', () => {
    expect(formatUncapLabel(4)).toBe('MLB');
    expect(formatUncapLabel(3)).toBe('3LB');
    expect(formatUncapLabel(0)).toBe('0LB');

    const breakdownA = computeCardVerdictBreakdown({
      card: { cardType: 'Speed' },
      evalData: { powerScore: 316, eventEval: { eventEnergyScore: 72 } },
      skillAnalysis: { bestSkill: { metaScore: 86 }, avgSkillScore: 68 },
    });
    const breakdownB = computeCardVerdictBreakdown({
      card: { cardType: 'Speed' },
      evalData: { powerScore: 200, eventEval: { eventEnergyScore: 64 } },
      skillAnalysis: { bestSkill: { metaScore: 76 }, avgSkillScore: 60 },
    });

    expect(breakdownA.totalScore).toBe(
      breakdownA.powerWeighted + breakdownA.skillsWeighted + breakdownA.eventsWeighted
    );
    expect(breakdownB.totalScore).toBe(
      breakdownB.powerWeighted + breakdownB.skillsWeighted + breakdownB.eventsWeighted
    );
    const deltaTotal = breakdownA.totalScore - breakdownB.totalScore;
    const sumOfDeltas =
      (breakdownA.powerWeighted - breakdownB.powerWeighted) +
      (breakdownA.skillsWeighted - breakdownB.skillsWeighted) +
      (breakdownA.eventsWeighted - breakdownB.eventsWeighted);
    expect(deltaTotal).toBe(sumOfDeltas);
  });
});
