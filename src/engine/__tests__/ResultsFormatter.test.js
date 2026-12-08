import { beforeEach, describe, expect, it } from 'vitest';
import { GameRepository } from '../GameRepository';
import { ResultsFormatter } from '../ResultsFormatter';

describe('ResultsFormatter.trainingTips', () => {
  let repo;
  let formatter;

  beforeEach(async () => {
    localStorage.clear();
    repo = new GameRepository();
    await repo.init();
    formatter = new ResultsFormatter(repo);
  });

  it('deriva dicas do teto de atributos e da carta de link do cenário', () => {
    const gmScenario = repo.getScenario('scenario_grandmasters');
    const linkCard = repo.getSupportCard(gmScenario.linkCardId);

    const reportWithLink = formatter.formatBuildReport({
      targetUmaId: 'uma_100101',
      scenarioId: 'scenario_grandmasters',
      targetDistance: 'Medium',
      targetStyle: 'PaceChaser',
      recommendedDeck: [{ cardId: gmScenario.linkCardId, isRental: true, reason: 'Link' }],
      targetStats: { Speed: 1450, Stamina: 850, Power: 1100, Guts: 650, Wisdom: 1100 },
      prioritySkills: [],
    });

    expect(reportWithLink.trainingTips).toHaveLength(3);
    expect(reportWithLink.trainingTips[0]).toContain('1500');
    expect(reportWithLink.trainingTips[1]).toContain('Carta de link ativa');
    expect(reportWithLink.trainingTips[1]).toContain(linkCard.name);
    expect(reportWithLink.trainingTips[2]).toContain('850');

    const reportUra = formatter.formatBuildReport({
      targetUmaId: 'uma_100101',
      scenarioId: 'scenario_ura',
      targetDistance: 'Sprint',
      targetStyle: 'FrontRunner',
      recommendedDeck: [{ cardId: 'card_30002', isRental: false, reason: 'Speed' }],
      targetStats: { Speed: 1200, Stamina: 500, Power: 1000, Guts: 500, Wisdom: 900 },
      prioritySkills: [],
    });

    expect(reportUra.trainingTips).toHaveLength(2);
    expect(reportUra.trainingTips[0]).toContain('1200');
  });
});
