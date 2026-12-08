import { beforeEach, describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import {
  RecommendationEngine,
  cardConflictsWithUsedChars,
} from '../RecommendationEngine';

describe('assembleDeckFromStrategy e cardConflictsWithUsedChars (caracterização)', () => {
  let repo;
  let engine;

  beforeEach(async () => {
    localStorage.clear();
    repo = new GameRepository();
    await repo.init();
    engine = new RecommendationEngine(repo);
  });

  it('detecta conflitos de personagem incluindo cartas de grupo', () => {
    const used = new Set(['special week', 'symboli rudolf']);

    expect(
      cardConflictsWithUsedChars({ id: 'card_30001', name: 'Special Week (SSR)' }, used)
    ).toBe(true);
    expect(
      cardConflictsWithUsedChars({ id: 'card_30002', name: 'Silence Suzuka (SSR)' }, used)
    ).toBe(false);
    // Carta de grupo contendo Symboli Rudolf
    expect(
      cardConflictsWithUsedChars(
        { id: 'card_30067', name: "The Throne's Assemblage (SSR)" },
        used
      )
    ).toBe(true);
  });

  it('monta deck com 6 cartas e sem personagem repetido', () => {
    const uma = repo.getUma('uma_100101'); // Special Week
    const scenario = repo.getScenario('scenario_grandmasters');
    const distance = 'Medium';
    const style = 'PaceChaser';
    const surface = 'Turf';

    const ownedCards = [
      { cardId: 'card_30001', uncapLevel: 4 }, // Special Week (deve ser bloqueada pois é a Uma treinada)
      { cardId: 'card_30002', uncapLevel: 4 }, // Silence Suzuka (Speed)
      { cardId: 'card_30004', uncapLevel: 4 }, // Gold Ship (Stamina)
      { cardId: 'card_30005', uncapLevel: 4 }, // Vodka (Power)
      { cardId: 'card_30010', uncapLevel: 4 }, // Fine Motion (Wisdom)
      { cardId: 'card_30021', uncapLevel: 4 }, // Tazuna (Friend)
      { cardId: 'card_30003', uncapLevel: 4 }, // Tokai Teio
      { cardId: 'card_30006', uncapLevel: 4 }, // Oguri Cap
    ].filter((c) => repo.getSupportCard(c.cardId));

    const scoredUserCards = ownedCards.map((oc) =>
      engine.scoreCardForBuild(oc, repo.getSupportCard(oc.cardId), {
        distance,
        style,
        surface,
        uma,
        goalMode: 'career',
        scenarioId: scenario.id,
      })
    );

    const result = engine.assembleDeckFromStrategy({
      id: 'balanced',
      title: 'Equilibrado',
      badge: 'Teste',
      description: 'Caracterização',
      scoredUserCards,
      ratio: { Speed: 2, Stamina: 1, Power: 1, Wisdom: 1, Friend: 1 },
      scenario,
      uma,
      umaInstance: { umaId: uma.id, starLevel: 3 },
      distance,
      style,
      surface,
      rentalMode: 'auto',
      prioritizeSkills: false,
      inventory: { ownedCards },
      goalMode: 'career',
    });

    expect(result.recommendedDeck).toHaveLength(6);

    const usedChars = new Set(['special week']);
    const seenCardIds = new Set();

    for (const slot of result.recommendedDeck) {
      const master = repo.getSupportCard(slot.cardId);
      expect(master).toBeDefined();
      expect(seenCardIds.has(slot.cardId)).toBe(false);
      seenCardIds.add(slot.cardId);
      expect(cardConflictsWithUsedChars(master, usedChars)).toBe(false);
      const baseName = String(master.name || '')
        .replace(/\s*\((SSR|SR|R)\)\s*$/i, '')
        .replace(/[.']/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
      usedChars.add(baseName);
    }

    expect({
      cardIds: result.recommendedDeck.map((d) => ({
        cardId: d.cardId,
        cardType: d.cardType,
        isRental: Boolean(d.isRental),
      })),
      deckScore: result.deckScore,
      trainingScore: result.trainingScore,
      skillSynergyScore: result.skillSynergyScore,
    }).toMatchSnapshot();
  });
});
