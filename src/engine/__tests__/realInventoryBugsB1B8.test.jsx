// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';
import { classifySkill, analyzeUmaForRace } from '../SkillRecommender';
import { normalizeWhiteSparksList, isValidWhiteSparkName } from '../UmaMoeParentHelper';
import { UmaAvatar, SupportCardThumb } from '../../components/GameVisuals';
import AppUI from '../../components/AppUI';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let repo;
let engine;
let largeInventory;
const activeRoots = [];

function mountElement(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(element);
  });
  activeRoots.push({ root, container });
  return { root, container };
}

beforeAll(async () => {
  repo = new GameRepository();
  await repo.init();
  engine = new RecommendationEngine(repo);

  const allUmas = repo.getAllUmas();
  const allCards = repo.getAllSupportCards();

  // Fixture mirroring a real account: 26 Umas + 199 Support Cards (including MLB meta SSRs)
  const ownedUmas = allUmas.slice(0, 26).map((u, idx) => ({
    umaId: u.id,
    starUnlock: Math.max(u.baseRarity || 1, idx % 3 === 0 ? 4 : 3),
    potentialLevel: (idx % 4) + 2,
  }));
  if (!ownedUmas.some((u) => u.umaId === 'uma_100701')) {
    ownedUmas[0] = { umaId: 'uma_100701', starUnlock: 4, potentialLevel: 2 };
  }

  const ownedCards = allCards.slice(0, 199).map((c, idx) => ({
    cardId: c.id,
    uncapLevel: idx % 2 === 0 ? 4 : idx % 4,
    cardLevel:
      (c.rarity === 'SSR' ? 30 : c.rarity === 'SR' ? 25 : 20) +
      (idx % 2 === 0 ? 4 : idx % 4) * 5,
  }));

  largeInventory = { ownedUmas, ownedCards, ownedParents: [] };
});

afterEach(() => {
  while (activeRoots.length > 0) {
    const { root, container } = activeRoots.pop();
    act(() => {
      root.unmount();
    });
    container.remove();
  }
  localStorage.clear();
});

describe('Regressão Fase 2B — Bugs B1 a B8 (inventário real 26 Umas, 199 Cartas)', () => {
  it('B1: generateBestDecks + generateMetaReferenceDeck executam abaixo de 1s mesmo com 26 Umas e 199 Cartas', () => {
    const start = performance.now();
    const umaId = largeInventory.ownedUmas[0].umaId;
    const bundle = engine.generateBestDecks(
      largeInventory,
      umaId,
      'scenario_grandmasters',
      'Mile',
      'FrontRunner',
      'Turf',
      'career'
    );
    const meta = engine.generateMetaReferenceDeck(
      umaId,
      'scenario_grandmasters',
      'Mile',
      'FrontRunner',
      'Turf',
      'career',
      largeInventory.ownedCards
    );
    const elapsed = performance.now() - start;

    expect(bundle.decks.length).toBeGreaterThan(0);
    expect(meta?.cards?.length).toBe(6);
    expect(elapsed).toBeLessThan(1000);
  });

  it('B2: generateMetaReferenceDeck reconhece cartas possuídas pelo usuário (não zera ownedCount)', () => {
    const allCards = repo.getAllSupportCards();
    const allMlbOwned = allCards.map((c) => ({
      cardId: c.id,
      uncapLevel: 4,
      cardLevel: c.rarity === 'SSR' ? 50 : c.rarity === 'SR' ? 45 : 40,
    }));

    const meta = engine.generateMetaReferenceDeck(
      'uma_100201',
      'scenario_grandmasters',
      'Mile',
      'FrontRunner',
      'Turf',
      'career',
      allMlbOwned
    );

    expect(meta).toBeTruthy();
    expect(meta.cards.length).toBe(6);
    expect(meta.ownedCount).toBe(6);
    meta.cards.forEach((c) => {
      expect(c.ownedInstance).toBeTruthy();
      expect(c.ownedInstance.uncapLevel).toBe(4);
    });
  });

  it('B3: bestSkillsRanking tem ordenação monotônica por arenaScore e nunca inclui Awakening LvX em Suas Cartas', () => {
    const team = engine.optimizeTeamTrials(largeInventory, 'scenario_grandmasters');
    const ranking = team.bestSkillsRanking || [];
    expect(ranking.length).toBeGreaterThan(0);

    for (let i = 1; i < ranking.length; i += 1) {
      expect(ranking[i - 1].arenaScore).toBeGreaterThanOrEqual(ranking[i].arenaScore);
    }

    ranking.forEach((sk) => {
      (sk.cardSources || []).forEach((src) => {
        expect(src).not.toMatch(/^Awakening\s+Lv\d+/i);
        expect(src).not.toMatch(/^Nativa\s+da\s+Uma/i);
        expect(src).not.toMatch(/^Skill\s+Única/i);
      });
    });
  });

  it('B4: mesma carta no mesmo LB (MLB Lv Max) recebe a mesma pontuação em Sua Carta e Meta MLB na Arena', () => {
    const team = engine.optimizeTeamTrials(largeInventory, 'scenario_grandmasters');
    let checkedMatches = 0;

    Object.values(team.divisions).forEach((slots) => {
      slots.forEach((slot) => {
        const pairs = slot.metaComparison?.slotBySlot || [];
        pairs.forEach((pair) => {
          if (
            pair.myCard &&
            pair.metaCard &&
            pair.myCard.cardId === pair.metaCard.cardId &&
            (pair.myCard.isRental || Number(pair.myCard.uncapLevel) === 4)
          ) {
            expect(pair.myCard.trainingScore).toBe(pair.metaCard.trainingScore);
            checkedMatches += 1;
          }
        });
      });
    });

    expect(checkedMatches).toBeGreaterThan(0);
  });

  it('B5: The Coast Is Clear! (Gold Ship) não é classificada como passiva verde / Groundwork e mantém descrição coerente', () => {
    const meta = classifySkill('The Coast Is Clear!', true);
    expect(meta.role).not.toBe('Passiva (Verde)');
    expect(meta.reason.toLowerCase()).not.toContain('groundwork');

    const guide = engine.generateUpgradeGuide(
      {
        ownedUmas: [{ umaId: 'uma_100701', starUnlock: 4, potentialLevel: 2 }],
        ownedCards: largeInventory.ownedCards.slice(0, 10),
      },
      null,
      'scenario_grandmasters'
    );
    const goldShip = guide.umaAwakeningUpgrades.find((u) => u.umaId === 'uma_100701');
    expect(goldShip).toBeTruthy();
    const coastSkill = goldShip.analyzedSkills.find(
      (sk) => sk.skillName === 'The Coast Is Clear!'
    );
    expect(coastSkill).toBeTruthy();
    expect(meta.role).toBe('Largada / Posição');
    expect(coastSkill.role).not.toBe('Passiva (Verde)');
    expect(coastSkill.focusNote.toLowerCase()).not.toContain('passiva barata');
    expect(coastSkill.focusNote.toLowerCase()).not.toContain('ativar groundwork');
    expect(coastSkill.focusNote.toLowerCase()).toContain('visão');
  });

  it('B6: UmaAvatar e SupportCardThumb fazem fallback limpo quando imagem falha ou carrega com naturalWidth=0', () => {
    const brokenUma = {
      id: 'uma_test_broken',
      name: 'Broken Uma',
      baseRarity: 3,
      image: 'https://example.invalid/broken-uma.png',
    };
    const { container: umaContainer } = mountElement(<UmaAvatar master={brokenUma} size="md" />);
    const umaImg = umaContainer.querySelector('img');
    expect(umaImg).toBeTruthy();
    expect(umaImg.getAttribute('loading')).toBe('lazy');
    expect(umaImg.getAttribute('decoding')).toBe('async');

    Object.defineProperty(umaImg, 'naturalWidth', { value: 0, configurable: true });
    act(() => {
      umaImg.dispatchEvent(new Event('load'));
    });
    expect(umaContainer.querySelector('img')).toBeNull();
    expect(umaContainer.querySelector('svg')).toBeTruthy();

    const brokenCard = {
      id: 'card_test_broken',
      name: 'Broken Card',
      rarity: 'SSR',
      image: 'https://example.invalid/broken-card.png',
    };
    const { container: cardContainer } = mountElement(
      <SupportCardThumb master={brokenCard} size="md" uncapLevel={4} />
    );
    const cardImg = cardContainer.querySelector('img');
    expect(cardImg).toBeTruthy();
    act(() => {
      cardImg.dispatchEvent(new Event('error'));
    });
    expect(cardContainer.querySelector('img')).toBeNull();
    expect(cardContainer.querySelector('svg')).toBeTruthy();
  });

  it('B7: Simulador inicia no alvo recomendado (bestFit) da primeira Uma do inventário (Gold Ship em Long/EndRunner, sem NÃO RECOMENDADA)', async () => {
    localStorage.setItem(
      'umaoptima_owned_umas',
      JSON.stringify([{ umaId: 'uma_100701', starUnlock: 4, potentialLevel: 5 }])
    );
    localStorage.setItem(
      'umaoptima_owned_cards',
      JSON.stringify(largeInventory.ownedCards.slice(0, 6))
    );

    const goldShipMaster = repo.getUma('uma_100701');
    const expectedFit = analyzeUmaForRace({
      uma: goldShipMaster,
      umaInstance: { umaId: 'uma_100701', starUnlock: 4, potentialLevel: 5 },
      surface: 'Turf',
      distance: 'Mile',
      style: 'FrontRunner',
    }).verdict.bestFit;
    expect(['Medium', 'Long']).toContain(expectedFit.distance);
    expect(expectedFit.style).toBe('EndRunner');

    const { container } = mountElement(<AppUI />);
    // Wait for repo init + lazy tab load
    for (let i = 0; i < 15; i += 1) {
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
      const simBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Simulador')
      );
      if (simBtn) {
        act(() => {
          simBtn.click();
        });
        break;
      }
    }

    for (let i = 0; i < 20; i += 1) {
      await act(async () => {
        await new Promise((r) => setTimeout(r, 25));
      });
      if (container.textContent?.includes('Configuração da Build')) break;
    }

    expect(container.textContent).toContain('Configuração da Build');
    expect(container.textContent).not.toContain('NÃO RECOMENDADA');
  });

  it('B8: normalizeWhiteSparksList descarta fragmentos soltos como "as" e mantém sparks válidas', () => {
    expect(isValidWhiteSparkName('as')).toBe(false);
    expect(isValidWhiteSparkName('a')).toBe(false);
    expect(isValidWhiteSparkName('--')).toBe(false);
    expect(isValidWhiteSparkName('Groundwork')).toBe(true);

    const cleaned = normalizeWhiteSparksList([
      { name: 'as', stars: 2 },
      'as',
      { name: 'Groundwork', stars: 3 },
      { name: 'URA Finale', stars: 2 },
    ]);
    expect(cleaned.map((w) => w.name)).toEqual(['Groundwork', 'URA Finale']);
  });
});
