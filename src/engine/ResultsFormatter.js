export class ResultsFormatter {
  constructor(repo) {
    this.repo = repo;
  }

  formatBuildReport(result) {
    const uma = this.repo.getUma(result.targetUmaId);
    const scenario = this.repo.getScenario(result.scenarioId);

    const deckOverview = result.recommendedDeck.map((item, index) => {
      const card = this.repo.getSupportCard(item.cardId);
      return {
        slot: index + 1,
        cardName: card ? card.name : 'Desconhecida',
        cardType: card ? card.cardType : 'N/A',
        rarity: card ? card.rarity : 'SSR',
        isRental: item.isRental,
        reasoning: item.reason
      };
    });

    return {
      summary: {
        umaName: uma ? `${uma.name} (${uma.title})` : 'Cavalinha',
        scenarioName: scenario ? scenario.name : 'Cenário Padrão',
        distance: result.targetDistance,
        style: result.targetStyle,
      },
      deckOverview,
      targetStats: result.targetStats,
      skillPriorityList: result.prioritySkills.map((s) => ({
        rank: s.priorityRank,
        skillName: s.skillName || s.skillId,
        role: s.role || 'Geral',
        source:
          s.sourceLabel ||
          (s.sourceCardId ? this.repo.getSupportCard(s.sourceCardId)?.name || 'Carta' : 'Nativa/Awakening'),
      })),
      trainingTips: this.buildTrainingTips(scenario, result),
    };
  }

  buildTrainingTips(scenario, result) {
    const tips = [];
    const scenarioName = scenario?.name || 'Cenário Padrão';
    const statCap = scenario?.statCap || null;

    if (statCap) {
      const capEntries = Object.entries(statCap).filter(([, value]) => Number(value) > 0);
      const maxCap = capEntries.reduce((max, [, value]) => Math.max(max, Number(value)), 0);
      const topCapStats = capEntries
        .filter(([, value]) => Number(value) === maxCap)
        .map(([stat]) => stat);

      if (maxCap > 1200 && topCapStats.length > 0) {
        tips.push(
          `Em ${scenarioName}, aproveite o teto estendido de ${topCapStats.join('/')} (até ${maxCap}) priorizando treinos Rainbow após completar a barra de amizade.`
        );
      } else {
        tips.push(
          `Em ${scenarioName}, todos os atributos têm teto em ${maxCap || 1200}; evite desperdiçar turnos em treinos já próximos do limite.`
        );
      }
    } else {
      tips.push(`Em ${scenarioName}, foque no treino de amizade (Rainbow) precocemente.`);
    }

    if (scenario?.linkCardId) {
      const linkCard = this.repo.getSupportCard(scenario.linkCardId);
      const linkName = linkCard?.name || scenario.linkCardId;
      const deckHasLink = (result.recommendedDeck || []).some(
        (slot) => slot.cardId === scenario.linkCardId
      );
      if (deckHasLink) {
        tips.push(
          `Carta de link ativa (${linkName}): priorize os eventos dela logo no início para destravar o bônus da mecânica do cenário.`
        );
      } else {
        tips.push(
          `Considere incluir ou alugar a carta de link do cenário (${linkName}) para ampliar consistência e ganhos de atributo.`
        );
      }
    }

    const targetStamina = result?.targetStats?.Stamina;
    if (targetStamina) {
      const staminaCap = statCap?.Stamina ? ` (teto ${statCap.Stamina})` : '';
      tips.push(
        `Alcance a meta de Stamina (${targetStamina}${staminaCap}) antes do término do Classic Year para evitar quedas na reta final.`
      );
    }

    return tips;
  }

  formatArenaReport(result) {
    const divisionMap = [
      { key: 'turfShort', title: 'Turf - Short (Sprints)' },
      { key: 'turfMile', title: 'Turf - Mile' },
      { key: 'turfMedium', title: 'Turf - Medium' },
      { key: 'turfLong', title: 'Turf - Long' },
      { key: 'dirt', title: 'Dirt (Superfície de Terra)' }
    ];

    const divisionSummaries = {};

    divisionMap.forEach(div => {
      const slots = result.divisions[div.key].map(slot => {
        const uma = this.repo.getUma(slot.umaInstance.umaId);
        return {
          position: slot.slotIndex,
          umaName: uma ? uma.name : 'Uma',
          assignedStyle: slot.assignedStyle,
          suitabilityScore: slot.suitabilityScore,
          starUnlock: slot.umaInstance.starUnlock,
          awakeningLevel: slot.umaInstance.potentialLevel
        };
      });

      divisionSummaries[div.key] = {
        title: div.title,
        slots
      };
    });

    let classEstimate = 'Class 1 ~ 3';
    if (result.totalTeamScore > 500000) classEstimate = 'Class 6 (Permanência Segura)';
    else if (result.totalTeamScore > 400000) classEstimate = 'Class 5 -> Class 6 (Zona de Promoção)';
    else if (result.totalTeamScore > 250000) classEstimate = 'Class 4 -> Class 5';

    return {
      totalTeamScore: result.totalTeamScore,
      classEstimate,
      divisionSummaries,
      criticalUpgradesNeeded: result.recommendations
    };
  }
}