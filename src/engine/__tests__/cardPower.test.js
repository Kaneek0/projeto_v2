import { beforeEach, describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { RecommendationEngine } from '../RecommendationEngine';

const SAMPLE_CARDS = [
  { cardId: 'card_30002', uncapLevel: 4 }, // Silence Suzuka (SSR) Speed
  { cardId: 'card_30004', uncapLevel: 4 }, // Gold Ship (SSR) Stamina
  { cardId: 'card_30005', uncapLevel: 3 }, // Vodka (SSR) Power
  { cardId: 'card_30001', uncapLevel: 2 }, // Special Week (SSR) Guts
  { cardId: 'card_30010', uncapLevel: 4 }, // Fine Motion (SSR) Wisdom
];

const DISTANCES = ['Sprint', 'Mile', 'Medium', 'Long'];

describe('getCardPowerBreakdown e calculateCardPowerScore (caracterização)', () => {
  let repo;
  let engine;

  beforeEach(async () => {
    localStorage.clear();
    repo = new GameRepository();
    await repo.init();
    engine = new RecommendationEngine(repo);
  });

  it('mantém linha de base estável para 5 cartas × 4 distâncias', () => {
    const matrix = {};

    for (const card of SAMPLE_CARDS) {
      matrix[card.cardId] = {};
      for (const distance of DISTANCES) {
        const breakdown = engine.getCardPowerBreakdown(card, distance);
        const score = engine.calculateCardPowerScore(card, distance);

        expect(score).toBe(breakdown.powerScore);
        expect(score).toBeGreaterThan(0);

        matrix[card.cardId][distance] = {
          powerScore: breakdown.powerScore,
          effectiveLB: breakdown.effectiveLB,
          level: breakdown.level,
          contributions: breakdown.contributions,
          multipliers: breakdown.multipliers,
        };
      }
    }

    expect(matrix).toMatchSnapshot();
  });
});
